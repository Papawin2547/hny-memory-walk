import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface GlassesBoyNPCProps {
  position: [number, number, number];
  rotationY?: number;
  isFinaleActive?: boolean;
  staticPose?: boolean;
  showWaveInStatic?: boolean;
}

const C = {
  skin: '#FFE4CE',
  blush: '#FFA19B',
  eye: '#2A2326',
  hair: '#3A3230',
  hairDeep: '#2E2826',
  glassesFrame: '#332C2A',
  sweater: '#2C2A32',
  sweaterRib: '#232128',
  pants: '#F4F2EC',
  pantsCuff: '#E7E4DC',
  sneakerDark: '#2F2D35',
  sneakerWhite: '#F7F6F3',
  heartPink: '#FF9AA6',
} as const;

const MATTE = { roughness: 0.86, metalness: 0.02 } as const;
const HAIR_MAT = { roughness: 0.68, metalness: 0.04 } as const;

export function GlassesBoyNPC({
  position,
  rotationY = -0.55,
  isFinaleActive = false,
  staticPose = false,
  showWaveInStatic = false,
}: GlassesBoyNPCProps) {
  const bodyRef = useRef<THREE.Group>(null);
  const waveArmRef = useRef<THREE.Group>(null);
  const heartRef = useRef<THREE.Group>(null);

  const heartGeometry = useMemo(() => {
    // Classic upright heart: twin rounded lobes on top (+Y), pointed tip at bottom (-Y)
    const shape = new THREE.Shape();
    shape.moveTo(0, -0.14);
    shape.bezierCurveTo(-0.15, -0.02, -0.17, 0.12, -0.075, 0.14);
    shape.bezierCurveTo(-0.025, 0.15, 0, 0.11, 0, 0.08);
    shape.bezierCurveTo(0, 0.11, 0.025, 0.15, 0.075, 0.14);
    shape.bezierCurveTo(0.17, 0.12, 0.15, -0.02, 0, -0.14);

    const geom = new THREE.ExtrudeGeometry(shape, {
      depth: 0.055,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.026,
      bevelSegments: 8,
      curveSegments: 22,
    });
    geom.center();
    return geom;
  }, []);

  // Sculpted S-curve Korean middle-part comma curtain bang (mirrored left & right)
  const commaBangGeometry = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.02, 0.275, 0.24),
      new THREE.Vector3(0.125, 0.27, 0.33),
      new THREE.Vector3(0.245, 0.175, 0.335),
      new THREE.Vector3(0.34, 0.06, 0.235),
      new THREE.Vector3(0.385, 0.005, 0.1),
    ]);
    return new THREE.TubeGeometry(curve, 24, 0.082, 16, false);
  }, []);

  const secondaryCurtainGeometry = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.045, 0.34, 0.16),
      new THREE.Vector3(0.185, 0.3, 0.25),
      new THREE.Vector3(0.315, 0.19, 0.2),
      new THREE.Vector3(0.395, 0.055, 0.05),
    ]);
    return new THREE.TubeGeometry(curve, 20, 0.095, 16, false);
  }, []);

  useFrame((state) => {
    if (staticPose) return;
    const t = state.clock.elapsedTime;

    if (bodyRef.current) {
      const bounceAmp = isFinaleActive ? 0.042 : 0.014;
      const bounceSpeed = isFinaleActive ? 5.2 : 2.4;
      bodyRef.current.position.y = Math.abs(Math.sin(t * bounceSpeed)) * bounceAmp;
      bodyRef.current.rotation.z = Math.sin(t * 2.2) * (isFinaleActive ? 0.036 : 0.014);
    }

    if (waveArmRef.current) {
      const waveSpeed = isFinaleActive ? 7.4 : 3.3;
      const waveAmp = isFinaleActive ? 0.32 : 0.16;
      waveArmRef.current.rotation.z = 2.28 + Math.sin(t * waveSpeed) * waveAmp;
    }

    if (heartRef.current) {
      heartRef.current.position.y = 1.72 + Math.sin(t * 2.8) * 0.07;
      heartRef.current.rotation.y = Math.sin(t * 1.4) * 0.25;
      const heartScale = isFinaleActive ? 1.18 + Math.sin(t * 4.5) * 0.08 : 0.92;
      heartRef.current.scale.setScalar(heartScale);
    }
  });

  const waveBaseAngle = staticPose ? (showWaveInStatic ? 2.28 : 0.44) : 2.28;

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Floating Pastel Pink 3D Heart */}
      {(!staticPose || showWaveInStatic) && (
        <group
          ref={heartRef}
          position={staticPose ? [0.64, 1.08, 0.14] : [0, 1.72, 0]}
        >
          <mesh geometry={heartGeometry} castShadow>
            <meshStandardMaterial
              color={C.heartPink}
              emissive={C.heartPink}
              emissiveIntensity={isFinaleActive ? 0.2 : 0.08}
              roughness={0.5}
            />
          </mesh>
        </group>
      )}

      <group ref={bodyRef}>
        {/* Left Leg (Crisp Off-White Straight Pants + Black-and-White Sneaker) */}
        <group position={[-0.115, 0.24, 0]}>
          <mesh position={[0, -0.082, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.098, 0.095, 0.175, 22]} />
            <meshStandardMaterial color={C.pants} {...MATTE} />
          </mesh>
          <mesh position={[0, -0.165, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.093, 0.014, 8, 20]} />
            <meshStandardMaterial color={C.pantsCuff} {...MATTE} />
          </mesh>
          <group position={[0, -0.205, 0.028]}>
            <mesh scale={[0.92, 0.64, 1.24]} castShadow receiveShadow>
              <sphereGeometry args={[0.096, 18, 16]} />
              <meshStandardMaterial color={C.sneakerDark} {...MATTE} />
            </mesh>
            <mesh position={[0, -0.008, 0.082]} scale={[0.76, 0.52, 0.56]}>
              <sphereGeometry args={[0.078, 14, 14]} />
              <meshStandardMaterial color={C.sneakerWhite} {...MATTE} />
            </mesh>
            <mesh position={[0, -0.036, 0]} scale={[0.96, 0.34, 1.28]} castShadow>
              <cylinderGeometry args={[0.095, 0.098, 0.09, 20]} />
              <meshStandardMaterial color={C.sneakerWhite} {...MATTE} />
            </mesh>
            <mesh position={[0, 0.038, 0.024]} rotation={[0.3, 0, 0]}>
              <boxGeometry args={[0.06, 0.013, 0.044]} />
              <meshStandardMaterial color={C.sneakerWhite} {...MATTE} />
            </mesh>
          </group>
        </group>

        {/* Right Leg (Off-White Straight Pants + Black-and-White Sneaker) */}
        <group position={[0.115, 0.24, 0]}>
          <mesh position={[0, -0.082, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.098, 0.095, 0.175, 22]} />
            <meshStandardMaterial color={C.pants} {...MATTE} />
          </mesh>
          <mesh position={[0, -0.165, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.093, 0.014, 8, 20]} />
            <meshStandardMaterial color={C.pantsCuff} {...MATTE} />
          </mesh>
          <group position={[0, -0.205, 0.028]}>
            <mesh scale={[0.92, 0.64, 1.24]} castShadow receiveShadow>
              <sphereGeometry args={[0.096, 18, 16]} />
              <meshStandardMaterial color={C.sneakerDark} {...MATTE} />
            </mesh>
            <mesh position={[0, -0.008, 0.082]} scale={[0.76, 0.52, 0.56]}>
              <sphereGeometry args={[0.078, 14, 14]} />
              <meshStandardMaterial color={C.sneakerWhite} {...MATTE} />
            </mesh>
            <mesh position={[0, -0.036, 0]} scale={[0.96, 0.34, 1.28]} castShadow>
              <cylinderGeometry args={[0.095, 0.098, 0.09, 20]} />
              <meshStandardMaterial color={C.sneakerWhite} {...MATTE} />
            </mesh>
            <mesh position={[0, 0.038, 0.024]} rotation={[0.3, 0, 0]}>
              <boxGeometry args={[0.06, 0.013, 0.044]} />
              <meshStandardMaterial color={C.sneakerWhite} {...MATTE} />
            </mesh>
          </group>
        </group>

        {/* Off-White Pants Upper Waist */}
        <mesh position={[0, 0.255, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.218, 0.224, 0.1, 24]} />
          <meshStandardMaterial color={C.pants} {...MATTE} />
        </mesh>

        {/* Oversized Matte Black Pullover Sweater */}
        <mesh position={[0, 0.445, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.21, 0.258, 0.33, 28]} />
          <meshStandardMaterial color={C.sweater} {...MATTE} />
        </mesh>
        <mesh position={[0, 0.292, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.236, 0.034, 12, 28]} />
          <meshStandardMaterial color={C.sweaterRib} {...MATTE} />
        </mesh>
        <mesh position={[0, 0.57, 0]} scale={[1.08, 0.54, 0.98]} castShadow>
          <sphereGeometry args={[0.218, 24, 18]} />
          <meshStandardMaterial color={C.sweater} {...MATTE} />
        </mesh>
        <mesh position={[0, 0.595, 0.01]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.145, 0.032, 10, 24]} />
          <meshStandardMaterial color={C.sweaterRib} {...MATTE} />
        </mesh>

        {/* Right Side Arm (Waving Arm when greeting) */}
        <group
          ref={waveArmRef}
          position={[0.258, 0.515, 0.01]}
          rotation={[0, 0, waveBaseAngle]}
        >
          <mesh position={[0, -0.095, 0]} castShadow>
            <capsuleGeometry args={[0.072, 0.125, 10, 18]} />
            <meshStandardMaterial color={C.sweater} {...MATTE} />
          </mesh>
          <mesh position={[0, -0.17, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.06, 0.019, 10, 18]} />
            <meshStandardMaterial color={C.sweaterRib} {...MATTE} />
          </mesh>
          <mesh position={[0, -0.22, 0.008]} castShadow>
            <sphereGeometry args={[0.062, 14, 14]} />
            <meshStandardMaterial color={C.skin} {...MATTE} />
          </mesh>
        </group>

        {/* Left Arm (Resting Cozy Sleeve) */}
        <group position={[-0.258, 0.515, 0.01]} rotation={[0, 0, -0.44]}>
          <mesh position={[0, -0.095, 0]} castShadow>
            <capsuleGeometry args={[0.072, 0.125, 10, 18]} />
            <meshStandardMaterial color={C.sweater} {...MATTE} />
          </mesh>
          <mesh position={[0, -0.17, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.06, 0.019, 10, 18]} />
            <meshStandardMaterial color={C.sweaterRib} {...MATTE} />
          </mesh>
          <mesh position={[0, -0.22, 0.008]} castShadow>
            <sphereGeometry args={[0.062, 14, 14]} />
            <meshStandardMaterial color={C.skin} {...MATTE} />
          </mesh>
        </group>

        {/* Head Assembly */}
        <group position={[0, 0.96, 0]}>
          <mesh scale={[1.08, 0.97, 1.0]} castShadow receiveShadow>
            <sphereGeometry args={[0.39, 36, 36]} />
            <meshStandardMaterial color={C.skin} {...MATTE} />
          </mesh>

          {/* Cute Little Round Ears */}
          <mesh position={[-0.415, -0.025, 0.02]} scale={[0.72, 1.0, 0.8]} castShadow>
            <sphereGeometry args={[0.082, 16, 16]} />
            <meshStandardMaterial color={C.skin} {...MATTE} />
          </mesh>
          <mesh position={[0.415, -0.025, 0.02]} scale={[0.72, 1.0, 0.8]} castShadow>
            <sphereGeometry args={[0.082, 16, 16]} />
            <meshStandardMaterial color={C.skin} {...MATTE} />
          </mesh>

          {/* Happy Smiling Curved Eyes (^ ^) */}
          <mesh position={[-0.142, -0.032, 0.365]}>
            <torusGeometry args={[0.048, 0.0115, 8, 18, Math.PI]} />
            <meshStandardMaterial color={C.eye} roughness={0.4} />
          </mesh>
          <mesh position={[0.142, -0.032, 0.365]}>
            <torusGeometry args={[0.048, 0.0115, 8, 18, Math.PI]} />
            <meshStandardMaterial color={C.eye} roughness={0.4} />
          </mesh>

          {/* Friendly Curved Eyebrows */}
          <mesh position={[-0.142, 0.088, 0.362]} rotation={[0, -0.15, 0.08]}>
            <torusGeometry args={[0.042, 0.009, 8, 14, Math.PI * 0.78]} />
            <meshStandardMaterial color={C.hair} roughness={0.6} />
          </mesh>
          <mesh position={[0.142, 0.088, 0.362]} rotation={[0, 0.15, -0.08]}>
            <torusGeometry args={[0.042, 0.009, 8, 14, Math.PI * 0.78]} />
            <meshStandardMaterial color={C.hair} roughness={0.6} />
          </mesh>

          {/* Rosy Oval Blush Cheeks */}
          <mesh position={[-0.225, -0.105, 0.335]} scale={[1.32, 0.72, 0.45]}>
            <sphereGeometry args={[0.05, 14, 14]} />
            <meshStandardMaterial color={C.blush} transparent opacity={0.62} roughness={0.95} />
          </mesh>
          <mesh position={[0.225, -0.105, 0.335]} scale={[1.32, 0.72, 0.45]}>
            <sphereGeometry args={[0.05, 14, 14]} />
            <meshStandardMaterial color={C.blush} transparent opacity={0.62} roughness={0.95} />
          </mesh>

          {/* Warm Smile */}
          <mesh position={[0, -0.088, 0.376]} rotation={[0, 0, Math.PI]}>
            <torusGeometry args={[0.04, 0.0095, 8, 18, Math.PI]} />
            <meshStandardMaterial color="#513F42" roughness={0.55} />
          </mesh>

          {/* Signature Thin Round Metal Glasses with Ear-Resting Temples */}
          <group position={[0, -0.018, 0.398]}>
            <group position={[-0.145, 0, -0.012]} rotation={[0, -0.16, 0]}>
              <mesh castShadow>
                <torusGeometry args={[0.116, 0.0125, 12, 34]} />
                <meshStandardMaterial color={C.glassesFrame} roughness={0.32} metalness={0.42} />
              </mesh>
              <mesh>
                <circleGeometry args={[0.108, 24]} />
                <meshStandardMaterial
                  color="#FFFFFF"
                  transparent
                  opacity={0.2}
                  roughness={0.08}
                  side={THREE.DoubleSide}
                />
              </mesh>
            </group>

            <group position={[0.145, 0, -0.012]} rotation={[0, 0.16, 0]}>
              <mesh castShadow>
                <torusGeometry args={[0.116, 0.0125, 12, 34]} />
                <meshStandardMaterial color={C.glassesFrame} roughness={0.32} metalness={0.42} />
              </mesh>
              <mesh>
                <circleGeometry args={[0.108, 24]} />
                <meshStandardMaterial
                  color="#FFFFFF"
                  transparent
                  opacity={0.2}
                  roughness={0.08}
                  side={THREE.DoubleSide}
                />
              </mesh>
            </group>

            <mesh position={[0, 0.015, 0.005]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.01, 0.01, 0.068, 10]} />
              <meshStandardMaterial color={C.glassesFrame} roughness={0.32} metalness={0.42} />
            </mesh>
            <mesh position={[-0.33, 0.012, -0.185]} rotation={[Math.PI / 2, 0, -0.34]}>
              <cylinderGeometry args={[0.009, 0.009, 0.4, 8]} />
              <meshStandardMaterial color={C.glassesFrame} roughness={0.32} metalness={0.42} />
            </mesh>
            <mesh position={[0.33, 0.012, -0.185]} rotation={[Math.PI / 2, 0, 0.34]}>
              <cylinderGeometry args={[0.009, 0.009, 0.4, 8]} />
              <meshStandardMaterial color={C.glassesFrame} roughness={0.32} metalness={0.42} />
            </mesh>
          </group>

          {/* Korean Middle-Part Curtain Hair */}
          <group position={[0, 0.025, 0]}>
            <mesh position={[0, 0.03, -0.105]} scale={[1.07, 1.0, 0.96]} castShadow receiveShadow>
              <sphereGeometry args={[0.4, 32, 28]} />
              <meshStandardMaterial color={C.hair} {...HAIR_MAT} />
            </mesh>
            <mesh position={[0, -0.15, -0.25]} scale={[1.05, 0.72, 0.65]} castShadow>
              <sphereGeometry args={[0.3, 24, 20]} />
              <meshStandardMaterial color={C.hairDeep} {...HAIR_MAT} />
            </mesh>
            <mesh position={[-0.175, 0.195, -0.01]} rotation={[0.08, 0.1, 0.24]} scale={[0.92, 0.78, 1.02]} castShadow>
              <sphereGeometry args={[0.295, 28, 24]} />
              <meshStandardMaterial color={C.hair} {...HAIR_MAT} />
            </mesh>
            <mesh position={[0.175, 0.195, -0.01]} rotation={[0.08, -0.1, -0.24]} scale={[0.92, 0.78, 1.02]} castShadow>
              <sphereGeometry args={[0.295, 28, 24]} />
              <meshStandardMaterial color={C.hair} {...HAIR_MAT} />
            </mesh>

            <mesh geometry={commaBangGeometry} castShadow>
              <meshStandardMaterial color={C.hair} {...HAIR_MAT} />
            </mesh>
            <mesh geometry={secondaryCurtainGeometry} castShadow>
              <meshStandardMaterial color={C.hair} {...HAIR_MAT} />
            </mesh>
            <mesh position={[0.38, 0.02, 0.09]} rotation={[0.2, 0.3, -0.75]} scale={[0.78, 1.12, 0.72]} castShadow>
              <sphereGeometry args={[0.075, 16, 14]} />
              <meshStandardMaterial color={C.hair} {...HAIR_MAT} />
            </mesh>

            <group scale={[-1, 1, 1]}>
              <mesh geometry={commaBangGeometry} castShadow>
                <meshStandardMaterial color={C.hair} {...HAIR_MAT} />
              </mesh>
              <mesh geometry={secondaryCurtainGeometry} castShadow>
                <meshStandardMaterial color={C.hair} {...HAIR_MAT} />
              </mesh>
              <mesh position={[0.38, 0.02, 0.09]} rotation={[0.2, 0.3, -0.75]} scale={[0.78, 1.12, 0.72]} castShadow>
                <sphereGeometry args={[0.075, 16, 14]} />
                <meshStandardMaterial color={C.hair} {...HAIR_MAT} />
              </mesh>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}
