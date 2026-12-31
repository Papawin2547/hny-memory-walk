import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import type { PlacedChapter } from '../world/pathMath';
import { PATH_CONFIG } from '../world/pathMath';
import { MATTE_CLAY, PALETTE } from './materials';

interface WorldPathProps {
  curve: THREE.CatmullRomCurve3;
  placedChapters: readonly PlacedChapter[];
  activeChapterId: string | null;
  visitedIds: ReadonlySet<string>;
  walkTarget: [number, number] | null;
  onWalkTarget: (x: number, z: number) => void;
}

function buildRibbonGeometry(
  curve: THREE.CatmullRomCurve3,
  halfWidth: number,
  thickness: number,
  segments = 160
): THREE.BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  const bevel = 0.045;
  const topY = thickness;
  const bevelY = thickness - bevel;

  // Cross-section profile per station (6 verts across):
  // 0: left bottom, 1: left bevel, 2: left top, 3: right top, 4: right bevel, 5: right bottom
  const profile: ReadonlyArray<[number, number]> = [
    [-halfWidth, 0],
    [-halfWidth, bevelY],
    [-(halfWidth - bevel), topY],
    [halfWidth - bevel, topY],
    [halfWidth, bevelY],
    [halfWidth, 0],
  ];
  const ringLen = profile.length;

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const p = curve.getPoint(t);
    const tan = curve.getTangent(t);
    const len = Math.hypot(tan.x, tan.z) || 1;
    const rx = -tan.z / len;
    const rz = tan.x / len;

    for (const [offset, y] of profile) {
      positions.push(p.x + rx * offset, y, p.z + rz * offset);
    }
  }

  for (let i = 0; i < segments; i++) {
    const rowA = i * ringLen;
    const rowB = (i + 1) * ringLen;

    for (let j = 0; j < ringLen - 1; j++) {
      const a = rowA + j;
      const b = rowA + j + 1;
      const c = rowB + j + 1;
      const d = rowB + j;
      // Winding facing outward/upward
      indices.push(a, c, b);
      indices.push(a, d, c);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

const MOTE_COLORS = [
  PALETTE.peach,
  PALETTE.butter,
  PALETTE.sky,
  PALETTE.mint,
  PALETTE.lavender,
] as const;

export function WorldPath({
  curve,
  placedChapters,
  activeChapterId,
  visitedIds,
  walkTarget,
  onWalkTarget,
}: WorldPathProps) {
  const ribbonGeometry = useMemo(
    () => buildRibbonGeometry(curve, PATH_CONFIG.ribbonHalfWidth, 0.16, 170),
    [curve]
  );

  const motes = useMemo(() => {
    const list: Array<{
      x: number;
      y: number;
      z: number;
      radius: number;
      color: string;
      speed: number;
      phase: number;
    }> = [];
    for (let i = 0; i < 58; i++) {
      const t = (i + 0.5) / 58;
      const pt = curve.getPoint(t);
      const spreadX = ((i * 73) % 100) / 100 - 0.5;
      const spreadY = ((i * 41) % 100) / 100;
      list.push({
        x: pt.x + spreadX * 11,
        y: 0.7 + spreadY * 3.1,
        z: pt.z + (((i * 29) % 100) / 100 - 0.5) * 4,
        radius: 0.032 + ((i * 17) % 10) * 0.004,
        color: MOTE_COLORS[i % MOTE_COLORS.length],
        speed: 0.7 + ((i * 13) % 10) * 0.08,
        phase: i * 1.13,
      });
    }
    return list;
  }, [curve]);

  const motesGroupRef = useRef<THREE.Group>(null);
  const targetRingRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (motesGroupRef.current) {
      motesGroupRef.current.children.forEach((child, idx) => {
        const mote = motes[idx];
        if (!mote) return;
        child.position.y = mote.y + Math.sin(t * mote.speed + mote.phase) * 0.24;
      });
    }
    if (targetRingRef.current && walkTarget) {
      const pulse = 0.85 + Math.sin(t * 7) * 0.14;
      targetRingRef.current.scale.set(pulse, pulse, 1);
    }
  });

  const handleSurfaceClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onWalkTarget(e.point.x, e.point.z);
  };

  return (
    <group>
      {/* Seamless bright-white ground plane receiving ultra-soft shadows */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.005, -26]} receiveShadow>
        <planeGeometry args={[140, 160]} />
        <shadowMaterial transparent opacity={0.09} color="#7A768C" />
      </mesh>

      {/* Rounded Start Cap */}
      <mesh
        position={[PATH_CONFIG.startPoint[0], 0.08, PATH_CONFIG.startPoint[1]]}
        receiveShadow
        castShadow
        onClick={handleSurfaceClick}
      >
        <cylinderGeometry args={[PATH_CONFIG.ribbonHalfWidth, PATH_CONFIG.ribbonHalfWidth, 0.16, 36]} />
        <meshStandardMaterial color={PALETTE.pathCream} {...MATTE_CLAY} />
      </mesh>

      {/* Winding Warm-Cream Ribbon Path */}
      <mesh
        geometry={ribbonGeometry}
        receiveShadow
        castShadow
        onClick={handleSurfaceClick}
      >
        <meshStandardMaterial color={PALETTE.pathCream} {...MATTE_CLAY} />
      </mesh>

      {/* Circular Finale Plaza */}
      <mesh
        position={[PATH_CONFIG.plazaCenter[0], 0.08, PATH_CONFIG.plazaCenter[1]]}
        receiveShadow
        castShadow
        onClick={handleSurfaceClick}
      >
        <cylinderGeometry args={[PATH_CONFIG.plazaRadius, PATH_CONFIG.plazaRadius, 0.16, 64]} />
        <meshStandardMaterial color={PALETTE.pathCream} {...MATTE_CLAY} />
      </mesh>

      {/* Delicate decorative ring on Finale Plaza */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[PATH_CONFIG.plazaCenter[0], 0.165, PATH_CONFIG.plazaCenter[1]]}
      >
        <ringGeometry args={[PATH_CONFIG.plazaRadius - 0.42, PATH_CONFIG.plazaRadius - 0.34, 64]} />
        <meshBasicMaterial color="#FFFFFF" transparent opacity={0.65} />
      </mesh>

      {/* Chapter Milestone Stepping Rings */}
      {placedChapters.map((item) => {
        const isActive = activeChapterId === item.chapter.id;
        const isVisited = visitedIds.has(item.chapter.id);
        return (
          <group
            key={item.chapter.id}
            position={[item.anchor[0], 0.166, item.anchor[1]]}
          >
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.56, 0.72, 32]} />
              <meshBasicMaterial
                color={item.chapter.accentColor}
                transparent
                opacity={isActive ? 0.92 : isVisited ? 0.55 : 0.36}
              />
            </mesh>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]}>
              <circleGeometry args={[0.16, 20]} />
              <meshBasicMaterial
                color={item.chapter.accentColor}
                transparent
                opacity={isActive ? 0.85 : 0.42}
              />
            </mesh>
          </group>
        );
      })}

      {/* Tap-to-walk subtle destination indicator */}
      {walkTarget && (
        <mesh
          ref={targetRingRef}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[walkTarget[0], 0.172, walkTarget[1]]}
        >
          <ringGeometry args={[0.26, 0.36, 28]} />
          <meshBasicMaterial color={PALETTE.peach} transparent opacity={0.75} />
        </mesh>
      )}

      {/* Ambient Floating Pastel Dust Motes */}
      <group ref={motesGroupRef}>
        {motes.map((m, idx) => (
          <mesh key={idx} position={[m.x, m.y, m.z]}>
            <sphereGeometry args={[m.radius, 10, 10]} />
            <meshBasicMaterial color={m.color} transparent opacity={0.62} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
