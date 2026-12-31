import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { PATH_CONFIG } from '../world/pathMath';
import { PALETTE } from './materials';

interface FinaleEffectsProps {
  active: boolean;
  speechBubble: string;
}

interface BurstSpec {
  offset: [number, number, number];
  color: string;
  secondaryColor: string;
  rays: number;
  size: number;
  phaseOffset: number;
}

const BURSTS: readonly BurstSpec[] = [
  { offset: [-1.55, 2.85, -0.6], color: PALETTE.peach, secondaryColor: PALETTE.butter, rays: 12, size: 0.72, phaseOffset: 0 },
  { offset: [1.75, 2.95, -0.8], color: PALETTE.lavender, secondaryColor: PALETTE.sky, rays: 10, size: 0.68, phaseOffset: 1.1 },
  { offset: [2.75, 2.05, -0.2], color: PALETTE.mint, secondaryColor: PALETTE.sky, rays: 10, size: 0.56, phaseOffset: 2.2 },
  { offset: [-2.65, 2.0, 0.1], color: PALETTE.butter, secondaryColor: PALETTE.peach, rays: 8, size: 0.52, phaseOffset: 3.1 },
  { offset: [0.15, 3.35, -1.1], color: PALETTE.butter, secondaryColor: PALETTE.peach, rays: 12, size: 0.62, phaseOffset: 0.65 },
];

function PastelBurst({ spec, active }: { spec: BurstSpec; active: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const rayRefs = useRef<Array<THREE.Mesh | null>>([]);

  const angles = useMemo(
    () => Array.from({ length: spec.rays }, (_, i) => (i / spec.rays) * Math.PI * 2),
    [spec.rays]
  );

  useFrame((state) => {
    if (!groupRef.current) return;
    if (!active) {
      groupRef.current.visible = false;
      return;
    }
    groupRef.current.visible = true;

    const cycle = ((state.clock.elapsedTime * 0.55 + spec.phaseOffset) % 2.2) / 2.2;
    const bloom = 0.25 + Math.sin(Math.min(1, cycle * 1.35) * (Math.PI / 2)) * 0.9;
    const opacity = cycle < 0.7 ? 0.92 : Math.max(0, 1 - (cycle - 0.7) / 0.3);

    groupRef.current.scale.setScalar(bloom);
    groupRef.current.rotation.z = cycle * 0.18;

    rayRefs.current.forEach((mesh) => {
      if (!mesh) return;
      const mat = mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = opacity;
    });
  });

  return (
    <group ref={groupRef} position={spec.offset}>
      {angles.map((angle, idx) => {
        const len = idx % 2 === 0 ? spec.size : spec.size * 0.66;
        const dist = len * 0.62;
        return (
          <mesh
            key={idx}
            ref={(el) => {
              rayRefs.current[idx] = el;
            }}
            position={[Math.cos(angle) * dist, Math.sin(angle) * dist, 0]}
            rotation={[0, 0, angle - Math.PI / 2]}
          >
            <capsuleGeometry args={[0.022, len * 0.55, 4, 8]} />
            <meshBasicMaterial
              color={idx % 2 === 0 ? spec.color : spec.secondaryColor}
              transparent
              opacity={0.85}
            />
          </mesh>
        );
      })}
    </group>
  );
}

const STAR_OFFSETS: ReadonlyArray<[number, number, number]> = [
  [-0.9, 2.35, 0.3],
  [0.85, 2.65, 0.1],
  [2.1, 1.55, 0.3],
  [-2.1, 1.45, 0.3],
  [0.0, 2.85, -0.4],
  [1.35, 2.1, -0.5],
  [-1.35, 2.95, -0.3],
];

export function FinaleEffects({ active, speechBubble }: FinaleEffectsProps) {
  const starsRef = useRef<THREE.Group>(null);
  const [px, pz] = PATH_CONFIG.plazaCenter;
  const [npcX, npcZ] = PATH_CONFIG.npcPosition;

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (starsRef.current) {
      starsRef.current.children.forEach((star, idx) => {
        const pulse = active
          ? 0.8 + Math.sin(t * 3.4 + idx * 1.1) * 0.35
          : 0.45 + Math.sin(t * 1.8 + idx) * 0.12;
        star.scale.setScalar(pulse);
        star.rotation.y = t * 0.9 + idx;
      });
    }
  });

  return (
    <group>
      {/* Pastel Line Fireworks above the Finale Plaza */}
      <group position={[px, 0.2, pz]}>
        {BURSTS.map((spec, idx) => (
          <PastelBurst key={idx} spec={spec} active={active} />
        ))}

        {/* Twinkling Pastel-Gold Stars */}
        <group ref={starsRef}>
          {STAR_OFFSETS.map((pos, idx) => (
            <mesh key={idx} position={pos}>
              <octahedronGeometry args={[0.09, 0]} />
              <meshStandardMaterial
                color={PALETTE.butter}
                emissive={PALETTE.butter}
                emissiveIntensity={active ? 0.55 : 0.2}
                roughness={0.35}
              />
            </mesh>
          ))}
        </group>
      </group>

      {/* Cute Speech Bubble above Glasses Boy when Finale activates */}
      {active && (
        <Html position={[npcX, 2.42, npcZ]} center distanceFactor={10} zIndexRange={[15, 0]}>
          <div className="glass-pill animate-float-gentle whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold text-[#322E3B]">
            {speechBubble}
          </div>
        </Html>
      )}
    </group>
  );
}
