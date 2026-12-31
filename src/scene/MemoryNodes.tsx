import { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { getPlaceholderSvg } from '../data/placeholderArt';
import type { PlacedChapter } from '../world/pathMath';
import { PALETTE } from './materials';

interface MemoryNodesProps {
  placedChapters: readonly PlacedChapter[];
  activeChapterId: string | null;
  visitedIds: ReadonlySet<string>;
  currentProgress: number;
  showLabels: boolean;
  onOpenChapter: (id: string) => void;
}

function useSafePhotoTexture(url: string, fallbackUrl: string): THREE.CanvasTexture | null {
  const [texture, setTexture] = useState<THREE.CanvasTexture | null>(null);

  useEffect(() => {
    let active = true;
    let createdTexture: THREE.CanvasTexture | null = null;

    const rasterizeToTexture = (img: HTMLImageElement) => {
      const size = 512;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;

      ctx.fillStyle = '#FAF8F5';
      ctx.fillRect(0, 0, size, size);

      const srcW = img.naturalWidth || img.width || size;
      const srcH = img.naturalHeight || img.height || size;
      // Center-crop (object-cover) so any aspect ratio fits the square Polaroid cleanly
      const scale = Math.max(size / srcW, size / srcH);
      const drawW = srcW * scale;
      const drawH = srcH * scale;
      const offsetX = (size - drawW) / 2;
      const offsetY = (size - drawH) / 2;
      ctx.drawImage(img, offsetX, offsetY, drawW, drawH);

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = false;
      tex.needsUpdate = true;
      return tex;
    };

    const loadSrc = (src: string, allowFallback: boolean) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (!active) return;
        const tex = rasterizeToTexture(img);
        if (tex) {
          createdTexture = tex;
          setTexture(tex);
        }
      };
      img.onerror = () => {
        if (!active) return;
        if (allowFallback && fallbackUrl && fallbackUrl !== src) {
          loadSrc(fallbackUrl, false);
        }
      };
      img.src = src;
    };

    loadSrc(url, true);

    return () => {
      active = false;
      if (createdTexture) {
        createdTexture.dispose();
      }
    };
  }, [url, fallbackUrl]);

  return texture;
}

interface PolaroidNodeProps {
  item: PlacedChapter;
  index: number;
  isActive: boolean;
  isVisited: boolean;
  showLabels: boolean;
  onOpenChapter: (id: string) => void;
}

function PolaroidNode({
  item,
  index,
  isActive,
  isVisited,
  showLabels,
  onOpenChapter,
}: PolaroidNodeProps) {
  const cardRef = useRef<THREE.Group>(null);
  const sparklesRef = useRef<THREE.Group>(null);

  const primaryPhoto = item.chapter.photos[0];
  const fallbackSvg = primaryPhoto?.fallbackSvg ?? getPlaceholderSvg(index);
  const texture = useSafePhotoTexture(primaryPhoto?.url ?? fallbackSvg, fallbackSvg);

  const baseTiltZ = item.side === 'right' ? -0.07 : 0.07;

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    if (cardRef.current) {
      const bobY = Math.sin(t * 1.9 + index * 1.2) * 0.09;
      const liftY = isActive ? 0.22 : 0;
      const targetY = item.polaroidPosition[1] + bobY + liftY;
      cardRef.current.position.y = THREE.MathUtils.lerp(cardRef.current.position.y, targetY, dt * 6);

      const targetScale = isActive ? 1.11 : 0.98;
      const s = THREE.MathUtils.lerp(cardRef.current.scale.x, targetScale, dt * 7);
      cardRef.current.scale.setScalar(s);

      cardRef.current.rotation.z =
        baseTiltZ + Math.sin(t * 1.3 + index) * 0.025;
    }

    if (sparklesRef.current) {
      sparklesRef.current.rotation.z = Math.sin(t * 1.4 + index) * 0.14;
    }
  });

  const handleOpen = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    onOpenChapter(item.chapter.id);
  };

  return (
    <group
      ref={cardRef}
      position={item.polaroidPosition}
      rotation={[0.04, item.facingYaw, baseTiltZ]}
    >
      {/* Floating White Polaroid Frame */}
      <mesh castShadow receiveShadow onClick={handleOpen}>
        <boxGeometry args={[1.64, 1.98, 0.065]} />
        <meshStandardMaterial
          color="#FFFFFF"
          roughness={0.76}
          metalness={0.02}
          emissive={item.chapter.accentColor}
          emissiveIntensity={isActive ? 0.09 : 0.01}
        />
      </mesh>

      {/* Photo Artwork Surface */}
      <mesh position={[0, 0.13, 0.036]} onClick={handleOpen}>
        <planeGeometry args={[1.4, 1.4]} />
        {texture ? (
          <meshBasicMaterial map={texture} toneMapped={false} />
        ) : (
          <meshStandardMaterial color={item.chapter.accentColor} roughness={0.85} />
        )}
      </mesh>

      {/* Subtle Pastel Sparkles Orbiting Polaroid */}
      <group ref={sparklesRef}>
        <mesh position={[0.98, 0.72, 0.05]}>
          <octahedronGeometry args={[0.095, 0]} />
          <meshStandardMaterial
            color={PALETTE.butter}
            emissive={PALETTE.butter}
            emissiveIntensity={0.35}
            roughness={0.4}
          />
        </mesh>
        <mesh position={[-0.95, -0.35, 0.06]}>
          <sphereGeometry args={[0.065, 12, 12]} />
          <meshStandardMaterial
            color={item.chapter.accentColor}
            emissive={item.chapter.accentColor}
            emissiveIntensity={0.25}
            roughness={0.5}
          />
        </mesh>
        <mesh position={[0.92, 0.96, -0.02]}>
          <sphereGeometry args={[0.045, 12, 12]} />
          <meshStandardMaterial color={PALETTE.peach} roughness={0.5} />
        </mesh>
      </group>

      {/* Floating Minimal Frosted Caption Tag */}
      {showLabels && (
        <Html
          position={[item.side === 'right' ? 0.35 : -0.35, -0.78, 0.08]}
          center
          distanceFactor={11}
          zIndexRange={[10, 0]}
        >
          <button
            type="button"
            onClick={handleOpen}
            className={`glass-pill cursor-pointer whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium text-[#322E3B] transition-transform duration-200 hover:scale-105 active:scale-95 ${
              isActive ? 'ring-2 ring-[#FFB8B1]/70 scale-105' : 'opacity-90'
            }`}
          >
            <span className="inline-flex items-center gap-1.5">
              <span
                className="inline-block h-2 w-2 rounded-full"
                style={{ backgroundColor: item.chapter.accentColor }}
              />
              <span>{item.chapter.floatingLabel}</span>
              {isVisited && <span className="text-[10px] text-[#766F82]">✓</span>}
            </span>
          </button>
        </Html>
      )}
    </group>
  );
}

export function MemoryNodes({
  placedChapters,
  activeChapterId,
  visitedIds,
  currentProgress,
  showLabels,
  onOpenChapter,
}: MemoryNodesProps) {
  return (
    <group>
      {placedChapters.map((item, idx) => {
        const isActive = activeChapterId === item.chapter.id;
        const isNearby = isActive || Math.abs(item.t - currentProgress) < 0.22;
        return (
          <PolaroidNode
            key={item.chapter.id}
            item={item}
            index={idx}
            isActive={isActive}
            isVisited={visitedIds.has(item.chapter.id)}
            showLabels={showLabels && isNearby}
            onOpenChapter={onOpenChapter}
          />
        );
      })}
    </group>
  );
}
