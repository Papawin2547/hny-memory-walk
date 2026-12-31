import { useEffect } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { GlassesBoyNPC } from './GlassesBoyNPC';
import { PlayerCharacter } from './PlayerCharacter';

const ANGLES: ReadonlyArray<{ label: string; yaw: number }> = [
  { label: 'FRONT', yaw: 0 },
  { label: '3/4 FRONT', yaw: -0.58 },
  { label: 'SIDE', yaw: -Math.PI / 2 },
  { label: 'BACK', yaw: Math.PI },
];

function PreviewCameraRig() {
  const { camera } = useThree();
  useEffect(() => {
    camera.position.set(0, 1.95, 11.4);
    camera.lookAt(0, 1.72, 0);
    camera.updateProjectionMatrix();
  }, [camera]);
  return null;
}

export function CharacterPreviewStage() {
  return (
    <div className="relative h-screen w-screen bg-[#FBFBFD]">
      <div className="pointer-events-none fixed inset-x-0 top-3 z-10 flex justify-center">
        <div className="glass-pill rounded-full px-5 py-1.5 text-xs font-semibold text-[#322E3B]">
          3D Model Preview (Real Three.js Render) — ตรวจก่อนนำไปใส่แทนโมเดลเดิม
        </div>
      </div>

      {/* Subtle Angle Labels along the bottom */}
      <div className="pointer-events-none fixed inset-x-0 bottom-3 z-10 mx-auto grid max-w-4xl grid-cols-4 px-8 text-center text-[11px] font-semibold tracking-wider text-[#8C849A]">
        {ANGLES.map((a) => (
          <span key={a.label}>{a.label}</span>
        ))}
      </div>

      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0, 1.95, 11.4], fov: 25 }}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
        }}
      >
        <PreviewCameraRig />
        <color attach="background" args={['#FBFBFD']} />
        <hemisphereLight args={['#FFFDF9', '#EAE4F0', 1.5]} />
        <directionalLight
          position={[4, 10, 9]}
          intensity={1.08}
          color="#FFF7EE"
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-camera-left={-7}
          shadow-camera-right={7}
          shadow-camera-top={7}
          shadow-camera-bottom={-7}
          shadow-bias={-0.0004}
        />
        <directionalLight position={[-6, 5, -6]} intensity={0.45} color="#EEF5FF" />

        {/* Top Row: Female Player Character V2 — 4 Turnaround Angles */}
        <group position={[0, 1.92, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
            <planeGeometry args={[14, 2.6]} />
            <shadowMaterial transparent opacity={0.1} color="#6D687D" />
          </mesh>
          {ANGLES.map((a, idx) => {
            const x = (idx - 1.5) * 1.92;
            return (
              <PlayerCharacter
                key={`f-${a.label}`}
                position={[x, 0, 0]}
                rotationY={a.yaw}
                staticPose
              />
            );
          })}
        </group>

        {/* Bottom Row: Male Glasses Character V2 — 4 Turnaround Angles */}
        <group position={[0, 0.05, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
            <planeGeometry args={[14, 2.6]} />
            <shadowMaterial transparent opacity={0.1} color="#6D687D" />
          </mesh>
          {ANGLES.map((a, idx) => {
            const x = (idx - 1.5) * 1.92;
            return (
              <GlassesBoyNPC
                key={`m-${a.label}`}
                position={[x, 0, 0]}
                rotationY={a.yaw}
                staticPose
                showWaveInStatic={idx === 1}
              />
            );
          })}
        </group>
      </Canvas>
    </div>
  );
}
