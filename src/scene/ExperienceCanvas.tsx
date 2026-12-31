import { Component, useEffect, useMemo, useRef, useState } from 'react';
import type { MutableRefObject, ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { AppPhase, FinaleConfig, MemoryChapter } from '../data/types';
import {
  clampToWalkableArea,
  createPathCurve,
  findActiveChapter,
  isInFinaleZone,
  PATH_CONFIG,
  placeChaptersOnPath,
} from '../world/pathMath';
import { FinaleEffects } from './FinaleEffects';
import { GlassesBoyNPC } from './GlassesBoyNPC';
import { PALETTE } from './materials';
import { MemoryNodes } from './MemoryNodes';
import { PlayerCharacter } from './PlayerCharacter';
import type { PlayerMotionState } from './PlayerCharacter';
import { WorldPath } from './WorldPath';

export interface JoystickVector {
  x: number;
  y: number;
}

export interface ExperienceCanvasProps {
  chapters: readonly MemoryChapter[];
  finale: FinaleConfig;
  phase: AppPhase;
  progress: number;
  controlsLocked: boolean;
  activeChapterId: string | null;
  visitedIds: ReadonlySet<string>;
  joystickRef: MutableRefObject<JoystickVector>;
  resetSignal: number;
  onProgressChange: (progress: number) => void;
  onActiveChapterChange: (chapterId: string | null) => void;
  onOpenChapter: (chapterId: string) => void;
  onReachFinale: () => void;
  onStepSound: () => void;
  onTapTargetSound: () => void;
}

class WebGLErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full items-center justify-center bg-[#FBFBFD] p-6 text-center">
          <div className="glass-card max-w-sm rounded-3xl p-6">
            <h2 className="text-lg font-semibold text-[#322E3B]">
              เบราว์เซอร์นี้ไม่รองรับภาพ 3D (WebGL)
            </h2>
            <p className="mt-2 text-sm text-[#766F82]">
              ลองเปิดลิงก์นี้ผ่าน Chrome, Safari หรือ Edge เวอร์ชันล่าสุด เพื่อเดินชมโลกความทรงจำแบบ 3D นะครับ
            </p>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

interface SceneControllerProps {
  curve: THREE.CatmullRomCurve3;
  placedChapters: ReturnType<typeof placeChaptersOnPath>;
  finale: FinaleConfig;
  phase: AppPhase;
  progress: number;
  controlsLocked: boolean;
  activeChapterId: string | null;
  visitedIds: ReadonlySet<string>;
  joystickRef: MutableRefObject<JoystickVector>;
  resetSignal: number;
  onProgressChange: (progress: number) => void;
  onActiveChapterChange: (chapterId: string | null) => void;
  onOpenChapter: (chapterId: string) => void;
  onReachFinale: () => void;
  onStepSound: () => void;
  onTapTargetSound: () => void;
}

function SceneController({
  curve,
  placedChapters,
  finale,
  phase,
  progress,
  controlsLocked,
  activeChapterId,
  visitedIds,
  joystickRef,
  resetSignal,
  onProgressChange,
  onActiveChapterChange,
  onOpenChapter,
  onReachFinale,
  onStepSound,
  onTapTargetSound,
}: SceneControllerProps) {
  const { camera, size } = useThree();
  const dirLightRef = useRef<THREE.DirectionalLight>(null);
  const lightTarget = useMemo(() => new THREE.Object3D(), []);

  const playerStateRef = useRef<PlayerMotionState>({
    x: PATH_CONFIG.startPoint[0],
    z: PATH_CONFIG.startPoint[1],
    yaw: 0.28,
    speed: 0,
    isWalking: false,
  });

  const keysRef = useRef<Set<string>>(new Set());
  const walkTargetRef = useRef<[number, number] | null>(null);
  const [walkTargetVisual, setWalkTargetVisual] = useState<[number, number] | null>(null);

  const lastProgressRef = useRef(0);
  const lastChapterRef = useRef<string | null>(null);
  const finaleNotifiedRef = useRef(false);
  const camLookAtRef = useRef(new THREE.Vector3(0, 0.8, 0));

  // Reusable math vectors (zero allocations inside useFrame)
  const desiredCamPos = useMemo(() => new THREE.Vector3(), []);
  const desiredLookAt = useMemo(() => new THREE.Vector3(), []);
  const camForward = useMemo(() => new THREE.Vector3(), []);
  const camRight = useMemo(() => new THREE.Vector3(), []);
  const upAxis = useMemo(() => new THREE.Vector3(0, 1, 0), []);

  // Reset player position when Replay is clicked
  useEffect(() => {
    playerStateRef.current = {
      x: PATH_CONFIG.startPoint[0],
      z: PATH_CONFIG.startPoint[1],
      yaw: 0.28,
      speed: 0,
      isWalking: false,
    };
    walkTargetRef.current = null;
    setWalkTargetVisual(null);
    lastProgressRef.current = 0;
    lastChapterRef.current = null;
    finaleNotifiedRef.current = false;
    onProgressChange(0);
    onActiveChapterChange(null);
  }, [resetSignal, onProgressChange, onActiveChapterChange]);

  // Keyboard listeners
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) {
        keysRef.current.add(e.code);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };
    const onBlur = () => {
      keysRef.current.clear();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  // Clear movement inputs when modal opens
  useEffect(() => {
    if (controlsLocked) {
      keysRef.current.clear();
      walkTargetRef.current = null;
      setWalkTargetVisual(null);
    }
  }, [controlsLocked]);

  const handleWalkTarget = (x: number, z: number) => {
    if (phase === 'start' || controlsLocked) return;
    const clamped = clampToWalkableArea(x, z, curve);
    walkTargetRef.current = [clamped.x, clamped.z];
    setWalkTargetVisual([clamped.x, clamped.z]);
    onTapTargetSound();
  };

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const motion = playerStateRef.current;
    const elapsed = state.clock.elapsedTime;
    const aspect = size.width / Math.max(1, size.height);
    const portraitScale = aspect < 0.85 ? 1.28 : aspect < 1.15 ? 1.12 : 1.0;

    // 1. Gather directional movement input
    let inputX = 0;
    let inputY = 0; // +1 = screen up (forward along path)

    if (phase !== 'start' && !controlsLocked) {
      const keys = keysRef.current;
      if (keys.has('KeyW') || keys.has('ArrowUp')) inputY += 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) inputY -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) inputX += 1;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) inputX -= 1;

      const joy = joystickRef.current;
      if (Math.hypot(joy.x, joy.y) > 0.08) {
        inputX += joy.x;
        inputY += joy.y;
      }

      // Manual input cancels tap-to-walk target
      if (Math.hypot(inputX, inputY) > 0.08 && walkTargetRef.current) {
        walkTargetRef.current = null;
        setWalkTargetVisual(null);
      }
    }

    let moveWorldX = 0;
    let moveWorldZ = 0;
    const walkSpeed = 4.6;

    if (Math.hypot(inputX, inputY) > 0.08) {
      const len = Math.hypot(inputX, inputY);
      const nx = inputX / Math.max(1, len);
      const ny = inputY / Math.max(1, len);

      // Map screen-space input onto XZ plane relative to camera look direction
      camera.getWorldDirection(camForward);
      camForward.y = 0;
      if (camForward.lengthSq() < 1e-4) camForward.set(0, 0, -1);
      camForward.normalize();
      camRight.crossVectors(camForward, upAxis).normalize();

      moveWorldX = (camRight.x * nx + camForward.x * ny) * walkSpeed;
      moveWorldZ = (camRight.z * nx + camForward.z * ny) * walkSpeed;
    } else if (walkTargetRef.current && phase !== 'start' && !controlsLocked) {
      const [tx, tz] = walkTargetRef.current;
      const dx = tx - motion.x;
      const dz = tz - motion.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.24) {
        const stepSpeed = Math.min(walkSpeed, dist * 5);
        moveWorldX = (dx / dist) * stepSpeed;
        moveWorldZ = (dz / dist) * stepSpeed;
      } else {
        walkTargetRef.current = null;
        setWalkTargetVisual(null);
      }
    }

    const speed = Math.hypot(moveWorldX, moveWorldZ);
    if (speed > 0.06) {
      const nextX = motion.x + moveWorldX * dt;
      const nextZ = motion.z + moveWorldZ * dt;
      const clamped = clampToWalkableArea(nextX, nextZ, curve);
      motion.x = clamped.x;
      motion.z = clamped.z;
      motion.yaw = Math.atan2(moveWorldX, moveWorldZ);
      motion.speed = speed;
      motion.isWalking = true;
      onStepSound();

      if (Math.abs(clamped.progress - lastProgressRef.current) >= 0.008) {
        lastProgressRef.current = clamped.progress;
        onProgressChange(clamped.progress);
      }

      const active = findActiveChapter(motion.x, motion.z, placedChapters);
      const nextChapterId = active ? active.chapter.id : null;
      if (nextChapterId !== lastChapterRef.current) {
        lastChapterRef.current = nextChapterId;
        onActiveChapterChange(nextChapterId);
      }

      if (!finaleNotifiedRef.current && isInFinaleZone(motion.x, motion.z)) {
        finaleNotifiedRef.current = true;
        walkTargetRef.current = null;
        setWalkTargetVisual(null);
        onProgressChange(1);
        onReachFinale();
      }
    } else {
      motion.speed = 0;
      motion.isWalking = false;

      // Gently turn toward the Glasses Boy during the finale pose
      if (phase === 'finale') {
        const [npcX, npcZ] = PATH_CONFIG.npcPosition;
        motion.yaw = Math.atan2(npcX - motion.x, npcZ - motion.z);
      }
    }

    // 2. Smooth 2.5D Camera Framing
    if (phase === 'start') {
      const drift = Math.sin(elapsed * 0.45) * 0.45;
      desiredCamPos.set(
        (2.4 + drift) * portraitScale,
        3.5 * portraitScale,
        5.1 * portraitScale
      );
      desiredLookAt.set(0, 0.85, -0.4);
    } else if (phase === 'finale') {
      const [npcX, npcZ] = PATH_CONFIG.npcPosition;
      const midX = (motion.x + npcX) * 0.5;
      const midZ = (motion.z + npcZ) * 0.5;
      desiredCamPos.set(
        midX + 0.35 * portraitScale,
        3.55 * portraitScale,
        midZ + 8.3 * portraitScale
      );
      desiredLookAt.set(midX, 0.9, midZ - 0.15);
    } else {
      desiredCamPos.set(
        motion.x + 4.4 * portraitScale,
        5.9 * portraitScale,
        motion.z + 7.4 * portraitScale
      );
      desiredLookAt.set(motion.x, 0.85, motion.z - 1.35);
    }

    camera.position.lerp(desiredCamPos, Math.min(1, dt * 4.2));
    camLookAtRef.current.lerp(desiredLookAt, Math.min(1, dt * 5.0));
    camera.lookAt(camLookAtRef.current);

    // 3. Keep crisp soft directional shadow frustum centered on player
    if (dirLightRef.current) {
      dirLightRef.current.position.set(motion.x + 7.5, 13.5, motion.z + 8.5);
      lightTarget.position.set(motion.x, 0, motion.z);
      lightTarget.updateMatrixWorld();
    }
  });

  const isFinaleActive = phase === 'finale' || isInFinaleZone(playerStateRef.current.x, playerStateRef.current.z);

  return (
    <>
      <color attach="background" args={[PALETTE.voidWhite]} />
      <fog attach="fog" args={[PALETTE.voidWhite, 17, 46]} />

      {/* Soft Studio Bright-White Lighting */}
      <hemisphereLight args={['#FFFFFF', '#EBE7F4', 1.34]} />
      <primitive object={lightTarget} />
      <directionalLight
        ref={dirLightRef}
        target={lightTarget}
        position={[7.5, 13.5, 8.5]}
        intensity={0.92}
        color="#FFFBF6"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={1}
        shadow-camera-far={34}
        shadow-camera-left={-11}
        shadow-camera-right={11}
        shadow-camera-top={11}
        shadow-camera-bottom={-11}
        shadow-bias={-0.0004}
        shadow-radius={4}
      />
      <directionalLight position={[-7, 6, -8]} intensity={0.28} color="#EDF4FF" />

      <WorldPath
        curve={curve}
        placedChapters={placedChapters}
        activeChapterId={activeChapterId}
        visitedIds={visitedIds}
        walkTarget={walkTargetVisual}
        onWalkTarget={handleWalkTarget}
      />

      <MemoryNodes
        placedChapters={placedChapters}
        activeChapterId={activeChapterId}
        visitedIds={visitedIds}
        currentProgress={progress}
        showLabels={phase === 'walking' && !controlsLocked}
        onOpenChapter={onOpenChapter}
      />

      <PlayerCharacter stateRef={playerStateRef} />

      <GlassesBoyNPC
        position={[PATH_CONFIG.npcPosition[0], 0.16, PATH_CONFIG.npcPosition[1]]}
        isFinaleActive={isFinaleActive}
      />

      <FinaleEffects active={phase === 'finale'} speechBubble={finale.speechBubble} />
    </>
  );
}

export function ExperienceCanvas(props: ExperienceCanvasProps) {
  const curve = useMemo(() => createPathCurve(), []);
  const placedChapters = useMemo(
    () => placeChaptersOnPath(props.chapters, curve),
    [props.chapters, curve]
  );

  return (
    <WebGLErrorBoundary>
      <div className="fixed inset-0 h-full w-full">
        <Canvas
          shadows
          dpr={[1, 2]}
          camera={{ fov: 36, near: 0.1, far: 120, position: [2.4, 3.5, 5.1] }}
          gl={{
            antialias: true,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.03,
          }}
        >
          <SceneController
            curve={curve}
            placedChapters={placedChapters}
            finale={props.finale}
            phase={props.phase}
            progress={props.progress}
            controlsLocked={props.controlsLocked}
            activeChapterId={props.activeChapterId}
            visitedIds={props.visitedIds}
            joystickRef={props.joystickRef}
            resetSignal={props.resetSignal}
            onProgressChange={props.onProgressChange}
            onActiveChapterChange={props.onActiveChapterChange}
            onOpenChapter={props.onOpenChapter}
            onReachFinale={props.onReachFinale}
            onStepSound={props.onStepSound}
            onTapTargetSound={props.onTapTargetSound}
          />
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
}
