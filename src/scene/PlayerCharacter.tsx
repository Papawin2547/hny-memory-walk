import { useMemo, useRef } from 'react';
import type { MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export interface PlayerMotionState {
  x: number;
  z: number;
  yaw: number;
  speed: number;
  isWalking: boolean;
}

interface PlayerCharacterProps {
  stateRef?: MutableRefObject<PlayerMotionState>;
  position?: [number, number, number];
  rotationY?: number;
  staticPose?: boolean;
}

const C = {
  skin: '#FFE4CE',
  blush: '#FFA19B',
  eye: '#241F24',
  brow: '#2E282F',
  hair: '#28252D',
  hairInner: '#211E26',
  cap: '#312F39',
  capDetail: '#23212A',
  sunglassesFrame: '#45424F',
  sunglassesLens: '#14141C',
  shirt: '#2F2D36',
  denim: '#757E8B',
  denimCuff: '#8D96A4',
  sneaker: '#F7F6F3',
  sneakerSole: '#DFDDE3',
  sneakerAccent: '#CFD2DA',
} as const;

const MATTE = { roughness: 0.85, metalness: 0.02 } as const;
const HAIR_MAT = { roughness: 0.62, metalness: 0.05 } as const;

export function PlayerCharacter({
  stateRef,
  position = [0, 0.16, 0],
  rotationY = 0,
  staticPose = false,
}: PlayerCharacterProps) {
  const rootRef = useRef<THREE.Group>(null);
  const bodyBounceRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const backHairRef = useRef<THREE.Group>(null);
  const leftEyeRef = useRef<THREE.Group>(null);
  const rightEyeRef = useRef<THREE.Group>(null);
  const rippleRef = useRef<THREE.Mesh>(null);
  const walkPhaseRef = useRef(0);

  // Generously proportioned curved baseball cap visor
  const visorGeometry = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-0.37, 0);
    shape.quadraticCurveTo(-0.35, 0.36, 0, 0.41);
    shape.quadraticCurveTo(0.35, 0.36, 0.37, 0);
    shape.quadraticCurveTo(0, 0.1, -0.37, 0);

    const geom = new THREE.ExtrudeGeometry(shape, {
      depth: 0.03,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 5,
      curveSegments: 28,
    });

    const pos = geom.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const archDrop = -(vx * vx) * 0.36 - vy * 0.11;
      pos.setXYZ(i, vx, vz + archDrop, vy);
    }
    geom.computeVertexNormals();
    return geom;
  }, []);

  // Smooth straight-curved front bangs curtain with soft rounded lower fringe edge
  const smoothBangsGeometry = useMemo(() => {
    const points = [
      new THREE.Vector2(0.415, 0.22),
      new THREE.Vector2(0.422, 0.14),
      new THREE.Vector2(0.414, 0.078),
      new THREE.Vector2(0.4, 0.052),
      new THREE.Vector2(0.376, 0.056),
    ];
    const geom = new THREE.LatheGeometry(points, 36, -Math.PI * 0.36, Math.PI * 0.72);
    geom.computeVertexNormals();
    return geom;
  }, []);

  // Unified lush flowing back + side hair curtain tucked cleanly inside the cap rim
  const backHairCapeGeometry = useMemo(() => {
    const points = [
      new THREE.Vector2(0.415, 0.15),
      new THREE.Vector2(0.435, 0.02),
      new THREE.Vector2(0.445, -0.14),
      new THREE.Vector2(0.458, -0.32),
      new THREE.Vector2(0.478, -0.49),
      new THREE.Vector2(0.455, -0.59),
      new THREE.Vector2(0.38, -0.62),
    ];
    const geom = new THREE.LatheGeometry(points, 40, Math.PI * 0.37, Math.PI * 1.26);
    geom.computeVertexNormals();
    return geom;
  }, []);

  // Sleek tapered cheek-framing side locks emerging smoothly from inside the cap brim
  const sideLockGeometry = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.36, 0.16, 0.18),
      new THREE.Vector3(0.385, -0.02, 0.19),
      new THREE.Vector3(0.39, -0.22, 0.15),
      new THREE.Vector3(0.375, -0.41, 0.12),
      new THREE.Vector3(0.34, -0.52, 0.11),
    ]);
    return new THREE.TubeGeometry(curve, 22, 0.072, 16, false);
  }, []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const elapsed = state.clock.elapsedTime;

    if (staticPose) {
      if (rootRef.current) {
        rootRef.current.position.set(position[0], position[1], position[2]);
        rootRef.current.rotation.y = rotationY;
      }
      return;
    }

    const motion = stateRef?.current;
    if (!motion) return;

    if (rootRef.current) {
      rootRef.current.position.set(motion.x, 0.16, motion.z);
      const currentYaw = rootRef.current.rotation.y;
      let diff = motion.yaw - currentYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      rootRef.current.rotation.y = currentYaw + diff * Math.min(1, dt * 11);
    }

    if (motion.isWalking) {
      walkPhaseRef.current += dt * (8.5 + motion.speed * 1.4);
    } else {
      walkPhaseRef.current += dt * 1.5;
    }

    const phase = walkPhaseRef.current;
    const walkWeight = motion.isWalking ? 1 : 0;

    if (bodyBounceRef.current) {
      const idleBreath = Math.sin(elapsed * 2.5) * 0.012;
      const walkBob = Math.abs(Math.sin(phase)) * 0.062 * walkWeight;
      bodyBounceRef.current.position.y = THREE.MathUtils.lerp(
        bodyBounceRef.current.position.y,
        walkBob + idleBreath,
        Math.min(1, dt * 14)
      );
      bodyBounceRef.current.rotation.z = THREE.MathUtils.lerp(
        bodyBounceRef.current.rotation.z,
        Math.sin(phase) * 0.058 * walkWeight,
        Math.min(1, dt * 12)
      );
    }

    const swing = Math.sin(phase) * 0.56 * walkWeight;
    if (leftLegRef.current) {
      leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, swing, dt * 14);
    }
    if (rightLegRef.current) {
      rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, -swing, dt * 14);
    }
    if (leftArmRef.current) {
      leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, -swing * 0.72, dt * 14);
    }
    if (rightArmRef.current) {
      rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, swing * 0.72, dt * 14);
    }

    if (backHairRef.current) {
      const hairLift = walkWeight * (0.11 + Math.abs(Math.sin(phase)) * 0.055) + Math.sin(elapsed * 1.9) * 0.014;
      const hairSway = Math.sin(phase) * 0.05 * walkWeight + Math.cos(elapsed * 1.5) * 0.012;
      backHairRef.current.rotation.x = THREE.MathUtils.lerp(backHairRef.current.rotation.x, hairLift, dt * 8);
      backHairRef.current.rotation.z = THREE.MathUtils.lerp(backHairRef.current.rotation.z, hairSway, dt * 8);
    }

    const blinkCycle = elapsed % 3.8;
    const eyeScaleY = blinkCycle > 3.66 ? 0.14 : 1.0;
    if (leftEyeRef.current && rightEyeRef.current) {
      leftEyeRef.current.scale.y = THREE.MathUtils.lerp(leftEyeRef.current.scale.y, eyeScaleY, dt * 28);
      rightEyeRef.current.scale.y = THREE.MathUtils.lerp(rightEyeRef.current.scale.y, eyeScaleY, dt * 28);
    }

    if (rippleRef.current) {
      const mat = rippleRef.current.material as THREE.MeshBasicMaterial;
      if (motion.isWalking) {
        const pulse = (phase * 0.35) % 1;
        const s = 0.75 + pulse * 0.85;
        rippleRef.current.scale.set(s, s, 1);
        mat.opacity = (1 - pulse) * 0.32;
      } else {
        mat.opacity = THREE.MathUtils.lerp(mat.opacity, 0, dt * 8);
      }
    }
  });

  return (
    <group ref={rootRef} position={position} rotation={[0, rotationY, 0]}>
      {!staticPose && (
        <mesh ref={rippleRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
          <ringGeometry args={[0.24, 0.33, 28]} />
          <meshBasicMaterial color="#FFFFFF" transparent opacity={0} depthWrite={false} />
        </mesh>
      )}

      <group ref={bodyBounceRef}>
        {/* Left Leg (Gray Denim + Cuff + White Sneaker) */}
        <group ref={leftLegRef} position={[-0.115, 0.24, 0]}>
          <mesh position={[0, -0.075, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.092, 0.088, 0.16, 20]} />
            <meshStandardMaterial color={C.denim} {...MATTE} />
          </mesh>
          <mesh position={[0, -0.155, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[0.088, 0.022, 10, 20]} />
            <meshStandardMaterial color={C.denimCuff} {...MATTE} />
          </mesh>
          <group position={[0, -0.205, 0.028]}>
            <mesh scale={[0.92, 0.65, 1.25]} castShadow receiveShadow>
              <sphereGeometry args={[0.096, 18, 16]} />
              <meshStandardMaterial color={C.sneaker} {...MATTE} />
            </mesh>
            <mesh position={[0, -0.036, 0]} scale={[0.95, 0.32, 1.28]} castShadow>
              <cylinderGeometry args={[0.095, 0.098, 0.09, 20]} />
              <meshStandardMaterial color={C.sneakerSole} {...MATTE} />
            </mesh>
            <mesh position={[0, 0.038, 0.025]} rotation={[0.3, 0, 0]}>
              <boxGeometry args={[0.068, 0.014, 0.05]} />
              <meshStandardMaterial color={C.sneakerAccent} {...MATTE} />
            </mesh>
          </group>
        </group>

        {/* Right Leg (Gray Denim + Cuff + White Sneaker) */}
        <group ref={rightLegRef} position={[0.115, 0.24, 0]}>
          <mesh position={[0, -0.075, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.092, 0.088, 0.16, 20]} />
            <meshStandardMaterial color={C.denim} {...MATTE} />
          </mesh>
          <mesh position={[0, -0.155, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[0.088, 0.022, 10, 20]} />
            <meshStandardMaterial color={C.denimCuff} {...MATTE} />
          </mesh>
          <group position={[0, -0.205, 0.028]}>
            <mesh scale={[0.92, 0.65, 1.25]} castShadow receiveShadow>
              <sphereGeometry args={[0.096, 18, 16]} />
              <meshStandardMaterial color={C.sneaker} {...MATTE} />
            </mesh>
            <mesh position={[0, -0.036, 0]} scale={[0.95, 0.32, 1.28]} castShadow>
              <cylinderGeometry args={[0.095, 0.098, 0.09, 20]} />
              <meshStandardMaterial color={C.sneakerSole} {...MATTE} />
            </mesh>
            <mesh position={[0, 0.038, 0.025]} rotation={[0.3, 0, 0]}>
              <boxGeometry args={[0.068, 0.014, 0.05]} />
              <meshStandardMaterial color={C.sneakerAccent} {...MATTE} />
            </mesh>
          </group>
        </group>

        {/* Gray Denim Jeans Hip / Pelvis + Back Pockets */}
        <mesh position={[0, 0.265, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.215, 0.222, 0.12, 24]} />
          <meshStandardMaterial color={C.denim} {...MATTE} />
        </mesh>
        <mesh position={[-0.088, 0.255, -0.202]} rotation={[0.08, 0, 0]}>
          <boxGeometry args={[0.095, 0.085, 0.022]} />
          <meshStandardMaterial color={C.denimCuff} {...MATTE} />
        </mesh>
        <mesh position={[0.088, 0.255, -0.202]} rotation={[0.08, 0, 0]}>
          <boxGeometry args={[0.095, 0.085, 0.022]} />
          <meshStandardMaterial color={C.denimCuff} {...MATTE} />
        </mesh>

        {/* Relaxed Matte Black Short-Sleeve T-Shirt */}
        <mesh position={[0, 0.445, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.195, 0.238, 0.31, 28]} />
          <meshStandardMaterial color={C.shirt} {...MATTE} />
        </mesh>
        <mesh position={[0, 0.295, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.224, 0.026, 10, 28]} />
          <meshStandardMaterial color={C.shirt} {...MATTE} />
        </mesh>
        <mesh position={[0, 0.565, 0]} scale={[1.05, 0.52, 0.96]} castShadow>
          <sphereGeometry args={[0.205, 24, 18]} />
          <meshStandardMaterial color={C.shirt} {...MATTE} />
        </mesh>
        <mesh position={[0, 0.59, 0.01]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.132, 0.026, 10, 24]} />
          <meshStandardMaterial color={C.capDetail} {...MATTE} />
        </mesh>

        {/* Left Arm (Short Black Sleeve + Skin Arm & Hand) */}
        <group ref={leftArmRef} position={[-0.242, 0.52, 0.005]} rotation={[0, 0, -0.44]}>
          <mesh position={[0, -0.05, 0]} castShadow>
            <cylinderGeometry args={[0.068, 0.09, 0.125, 18]} />
            <meshStandardMaterial color={C.shirt} {...MATTE} />
          </mesh>
          <mesh position={[0, -0.145, 0]} castShadow>
            <capsuleGeometry args={[0.056, 0.1, 10, 16]} />
            <meshStandardMaterial color={C.skin} {...MATTE} />
          </mesh>
          <mesh position={[0, -0.215, 0.008]} castShadow>
            <sphereGeometry args={[0.06, 14, 14]} />
            <meshStandardMaterial color={C.skin} {...MATTE} />
          </mesh>
        </group>

        {/* Right Arm (Short Black Sleeve + Skin Arm & Hand) */}
        <group ref={rightArmRef} position={[0.242, 0.52, 0.005]} rotation={[0, 0, 0.44]}>
          <mesh position={[0, -0.05, 0]} castShadow>
            <cylinderGeometry args={[0.068, 0.09, 0.125, 18]} />
            <meshStandardMaterial color={C.shirt} {...MATTE} />
          </mesh>
          <mesh position={[0, -0.145, 0]} castShadow>
            <capsuleGeometry args={[0.056, 0.1, 10, 16]} />
            <meshStandardMaterial color={C.skin} {...MATTE} />
          </mesh>
          <mesh position={[0, -0.215, 0.008]} castShadow>
            <sphereGeometry args={[0.06, 14, 14]} />
            <meshStandardMaterial color={C.skin} {...MATTE} />
          </mesh>
        </group>

        {/* Head Assembly (2-Head Chibi Proportion — no ears) */}
        <group position={[0, 0.96, 0]}>
          <mesh scale={[1.07, 0.97, 1.0]} castShadow receiveShadow>
            <sphereGeometry args={[0.39, 36, 36]} />
            <meshStandardMaterial color={C.skin} {...MATTE} />
          </mesh>

          {/* Glossy Dot Eyes + Crisp White Catchlights */}
          <group ref={leftEyeRef} position={[-0.138, -0.072, 0.365]}>
            <mesh scale={[0.96, 1.18, 0.56]}>
              <sphereGeometry args={[0.044, 18, 18]} />
              <meshStandardMaterial color={C.eye} roughness={0.2} />
            </mesh>
            <mesh position={[-0.013, 0.018, 0.021]}>
              <sphereGeometry args={[0.014, 10, 10]} />
              <meshBasicMaterial color="#FFFFFF" />
            </mesh>
          </group>
          <group ref={rightEyeRef} position={[0.138, -0.072, 0.365]}>
            <mesh scale={[0.96, 1.18, 0.56]}>
              <sphereGeometry args={[0.044, 18, 18]} />
              <meshStandardMaterial color={C.eye} roughness={0.2} />
            </mesh>
            <mesh position={[-0.013, 0.018, 0.021]}>
              <sphereGeometry args={[0.014, 10, 10]} />
              <meshBasicMaterial color="#FFFFFF" />
            </mesh>
          </group>

          {/* Clearly Visible Cute Eyebrows */}
          <mesh position={[-0.138, 0.002, 0.392]} rotation={[0, -0.16, 0.08]}>
            <torusGeometry args={[0.036, 0.0105, 10, 16, Math.PI * 0.8]} />
            <meshStandardMaterial color={C.brow} roughness={0.45} />
          </mesh>
          <mesh position={[0.138, 0.002, 0.392]} rotation={[0, 0.16, -0.08]}>
            <torusGeometry args={[0.036, 0.0105, 10, 16, Math.PI * 0.8]} />
            <meshStandardMaterial color={C.brow} roughness={0.45} />
          </mesh>

          {/* Rosy Oval Blush Cheeks */}
          <mesh position={[-0.222, -0.125, 0.33]} scale={[1.38, 0.72, 0.45]}>
            <sphereGeometry args={[0.05, 14, 14]} />
            <meshStandardMaterial color={C.blush} transparent opacity={0.65} roughness={0.95} />
          </mesh>
          <mesh position={[0.222, -0.125, 0.33]} scale={[1.38, 0.72, 0.45]}>
            <sphereGeometry args={[0.05, 14, 14]} />
            <meshStandardMaterial color={C.blush} transparent opacity={0.65} roughness={0.95} />
          </mesh>

          {/* Gentle Smile */}
          <mesh position={[0, -0.105, 0.372]} rotation={[0, 0, Math.PI]}>
            <torusGeometry args={[0.038, 0.009, 8, 18, Math.PI]} />
            <meshStandardMaterial color="#513F42" roughness={0.55} />
          </mesh>

          {/* Smooth Front Bangs Fringe Curtain */}
          <mesh geometry={smoothBangsGeometry} position={[0, 0.012, -0.015]} castShadow>
            <meshStandardMaterial color={C.hair} {...HAIR_MAT} side={THREE.DoubleSide} />
          </mesh>

          {/* Sleek Cheek-Framing Side Locks */}
          <mesh geometry={sideLockGeometry} castShadow>
            <meshStandardMaterial color={C.hair} {...HAIR_MAT} />
          </mesh>
          <group scale={[-1, 1, 1]}>
            <mesh geometry={sideLockGeometry} castShadow>
              <meshStandardMaterial color={C.hair} {...HAIR_MAT} />
            </mesh>
          </group>

          {/* Unified Plush Flowing Long Black Back Hair */}
          <group ref={backHairRef} position={[0, 0.02, -0.02]}>
            <mesh geometry={backHairCapeGeometry} castShadow receiveShadow>
              <meshStandardMaterial color={C.hair} {...HAIR_MAT} side={THREE.DoubleSide} />
            </mesh>
            <mesh position={[0, -0.3, -0.13]} scale={[1.08, 1.06, 0.72]} castShadow>
              <cylinderGeometry args={[0.37, 0.4, 0.52, 32]} />
              <meshStandardMaterial color={C.hairInner} {...HAIR_MAT} />
            </mesh>
            <mesh position={[0, -0.56, -0.12]} rotation={[Math.PI / 2, 0, 0]} scale={[1.06, 0.78, 1]} castShadow>
              <torusGeometry args={[0.38, 0.064, 14, 36]} />
              <meshStandardMaterial color={C.hair} {...HAIR_MAT} />
            </mesh>
          </group>

          {/* Generously Sized Matte Black Baseball Cap + Perched Sunglasses */}
          <group position={[0, 0.125, -0.02]} rotation={[-0.14, 0, 0]}>
            <mesh scale={[1.09, 0.98, 1.08]} castShadow receiveShadow>
              <sphereGeometry args={[0.455, 40, 26, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
              <meshStandardMaterial color={C.cap} roughness={0.82} metalness={0.04} />
            </mesh>
            <mesh position={[0, -0.045, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1.09, 1.07, 1]}>
              <torusGeometry args={[0.445, 0.024, 10, 40]} />
              <meshStandardMaterial color={C.capDetail} roughness={0.86} />
            </mesh>
            <mesh position={[0, 0.448, 0]} scale={[1.15, 0.55, 1.15]} castShadow>
              <sphereGeometry args={[0.038, 14, 12]} />
              <meshStandardMaterial color={C.capDetail} roughness={0.8} />
            </mesh>
            <mesh position={[0, 0.035, -0.472]} rotation={[0.14, 0, 0]}>
              <boxGeometry args={[0.25, 0.055, 0.032]} />
              <meshStandardMaterial color={C.capDetail} roughness={0.88} />
            </mesh>
            <mesh
              geometry={visorGeometry}
              position={[0, 0.008, 0.34]}
              rotation={[0.2, 0, 0]}
              castShadow
              receiveShadow
            >
              <meshStandardMaterial color={C.cap} roughness={0.82} metalness={0.04} />
            </mesh>

            {/* Dark Rounded Sunglasses Perched Cleanly on Front Crown of Cap */}
            <group position={[0, 0.255, 0.392]} rotation={[-0.45, 0, 0]} scale={1.06}>
              <group position={[-0.145, 0, -0.014]} rotation={[0, -0.22, 0]}>
                <mesh scale={[1.12, 0.9, 1]} castShadow>
                  <torusGeometry args={[0.11, 0.02, 12, 28]} />
                  <meshStandardMaterial color={C.sunglassesFrame} roughness={0.34} metalness={0.28} />
                </mesh>
                <mesh scale={[1.1, 0.88, 1]}>
                  <circleGeometry args={[0.102, 24]} />
                  <meshStandardMaterial
                    color={C.sunglassesLens}
                    roughness={0.08}
                    metalness={0.55}
                    side={THREE.DoubleSide}
                  />
                </mesh>
                <mesh position={[-0.03, 0.026, 0.004]} rotation={[0, 0, -0.55]}>
                  <capsuleGeometry args={[0.012, 0.05, 6, 8]} />
                  <meshBasicMaterial color="#FFFFFF" transparent opacity={0.36} />
                </mesh>
              </group>

              <group position={[0.145, 0, -0.014]} rotation={[0, 0.22, 0]}>
                <mesh scale={[1.12, 0.9, 1]} castShadow>
                  <torusGeometry args={[0.11, 0.02, 12, 28]} />
                  <meshStandardMaterial color={C.sunglassesFrame} roughness={0.34} metalness={0.28} />
                </mesh>
                <mesh scale={[1.1, 0.88, 1]}>
                  <circleGeometry args={[0.102, 24]} />
                  <meshStandardMaterial
                    color={C.sunglassesLens}
                    roughness={0.08}
                    metalness={0.55}
                    side={THREE.DoubleSide}
                  />
                </mesh>
                <mesh position={[-0.03, 0.026, 0.004]} rotation={[0, 0, -0.55]}>
                  <capsuleGeometry args={[0.012, 0.05, 6, 8]} />
                  <meshBasicMaterial color="#FFFFFF" transparent opacity={0.36} />
                </mesh>
              </group>

              <mesh position={[0, 0.022, 0.008]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.015, 0.015, 0.084, 10]} />
                <meshStandardMaterial color={C.sunglassesFrame} roughness={0.34} metalness={0.28} />
              </mesh>
              <mesh position={[-0.32, -0.012, -0.22]} rotation={[Math.PI / 2 - 0.12, 0, -0.32]} castShadow>
                <cylinderGeometry args={[0.014, 0.012, 0.42, 10]} />
                <meshStandardMaterial color={C.sunglassesFrame} roughness={0.34} metalness={0.28} />
              </mesh>
              <mesh position={[0.32, -0.012, -0.22]} rotation={[Math.PI / 2 - 0.12, 0, 0.32]} castShadow>
                <cylinderGeometry args={[0.014, 0.012, 0.42, 10]} />
                <meshStandardMaterial color={C.sunglassesFrame} roughness={0.34} metalness={0.28} />
              </mesh>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}
