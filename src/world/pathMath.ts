import * as THREE from 'three';
import type { MemoryChapter } from '../data/types';

export const PATH_CONFIG = {
  ribbonHalfWidth: 1.75,
  characterMargin: 0.3,
  plazaRadius: 4.2,
  plazaCenter: [0, -52.4] as [number, number],
  startPoint: [0, 0] as [number, number],
  npcPosition: [1.35, -53.1] as [number, number],
  finaleTriggerRadius: 4.35,
  chapterTriggerRadius: 3.15,
} as const;

export interface PlacedChapter {
  chapter: MemoryChapter;
  t: number;
  side: 'left' | 'right';
  anchor: [number, number];
  polaroidPosition: [number, number, number];
  facingYaw: number;
}

export interface WalkClampResult {
  x: number;
  z: number;
  progress: number;
  inPlaza: boolean;
}

interface CurveSample {
  t: number;
  x: number;
  z: number;
}

const CONTROL_POINTS: ReadonlyArray<[number, number, number]> = [
  [0, 0, 0],
  [2.6, 0, -8.2],
  [-2.5, 0, -16.8],
  [2.8, 0, -25.4],
  [-2.4, 0, -34.2],
  [2.1, 0, -42.4],
  [0, 0, -49.8],
];

const LUT_SAMPLES = 240;
const lutCache = new WeakMap<THREE.CatmullRomCurve3, CurveSample[]>();

let defaultCurve: THREE.CatmullRomCurve3 | null = null;

export function createPathCurve(): THREE.CatmullRomCurve3 {
  return new THREE.CatmullRomCurve3(
    CONTROL_POINTS.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
    false,
    'catmullrom',
    0.5
  );
}

export function getDefaultPathCurve(): THREE.CatmullRomCurve3 {
  if (!defaultCurve) {
    defaultCurve = createPathCurve();
  }
  return defaultCurve;
}

function getCurveLut(curve: THREE.CatmullRomCurve3): CurveSample[] {
  const cached = lutCache.get(curve);
  if (cached) return cached;

  const samples: CurveSample[] = [];
  for (let i = 0; i <= LUT_SAMPLES; i++) {
    const t = i / LUT_SAMPLES;
    const p = curve.getPoint(t);
    samples.push({ t, x: p.x, z: p.z });
  }
  lutCache.set(curve, samples);
  return samples;
}

export function placeChaptersOnPath(
  chapters: readonly MemoryChapter[],
  curve: THREE.CatmullRomCurve3 = getDefaultPathCurve()
): PlacedChapter[] {
  const count = chapters.length;
  if (count === 0) return [];

  const tStart = 0.13;
  const tEnd = 0.85;
  const sideOffset = PATH_CONFIG.ribbonHalfWidth + 1.15;

  return chapters.map((chapter, index) => {
    const t = count === 1 ? 0.5 : tStart + (index / (count - 1)) * (tEnd - tStart);
    const point = curve.getPoint(t);
    const tangent = curve.getTangent(t);
    const tanLen = Math.hypot(tangent.x, tangent.z) || 1;
    const tx = tangent.x / tanLen;
    const tz = tangent.z / tanLen;

    // Right-hand normal when walking toward -Z
    const rx = -tz;
    const rz = tx;

    const side: 'left' | 'right' = chapter.side ?? (index % 2 === 0 ? 'right' : 'left');
    const dir = side === 'right' ? 1 : -1;

    const px = point.x + rx * sideOffset * dir;
    const pz = point.z + rz * sideOffset * dir;
    const facingYaw = side === 'right' ? -0.26 : 0.26;

    return {
      chapter,
      t,
      side,
      anchor: [point.x, point.z],
      polaroidPosition: [px, 1.95, pz],
      facingYaw,
    };
  });
}

export function clampToWalkableArea(
  x: number,
  z: number,
  curve: THREE.CatmullRomCurve3 = getDefaultPathCurve()
): WalkClampResult {
  const samples = getCurveLut(curve);
  const walkableHalfWidth = PATH_CONFIG.ribbonHalfWidth - PATH_CONFIG.characterMargin;
  const walkablePlazaRadius = PATH_CONFIG.plazaRadius - PATH_CONFIG.characterMargin;

  // Closest point on polyline segments of LUT for smooth clamping
  let bestDistSq = Infinity;
  let bestX = samples[0].x;
  let bestZ = samples[0].z;
  let bestT = 0;

  for (let i = 0; i < samples.length - 1; i++) {
    const a = samples[i];
    const b = samples[i + 1];
    const abx = b.x - a.x;
    const abz = b.z - a.z;
    const abLenSq = abx * abx + abz * abz;
    const rawProj = abLenSq > 1e-8 ? ((x - a.x) * abx + (z - a.z) * abz) / abLenSq : 0;
    const u = Math.max(0, Math.min(1, rawProj));
    const cx = a.x + abx * u;
    const cz = a.z + abz * u;
    const dx = x - cx;
    const dz = z - cz;
    const distSq = dx * dx + dz * dz;
    if (distSq < bestDistSq) {
      bestDistSq = distSq;
      bestX = cx;
      bestZ = cz;
      bestT = a.t + (b.t - a.t) * u;
    }
  }

  const distToRibbon = Math.sqrt(bestDistSq);
  const [plazaX, plazaZ] = PATH_CONFIG.plazaCenter;
  const dxPlaza = x - plazaX;
  const dzPlaza = z - plazaZ;
  const distToPlaza = Math.hypot(dxPlaza, dzPlaza);

  const insideRibbon = distToRibbon <= walkableHalfWidth;
  const insidePlaza = distToPlaza <= walkablePlazaRadius;

  if (insideRibbon || insidePlaza) {
    const progress = insidePlaza ? Math.max(0.96, Math.min(1, bestT + 0.05)) : Math.min(0.96, bestT * 0.96);
    return {
      x,
      z,
      progress,
      inPlaza: insidePlaza,
    };
  }

  // Outside union: project onto whichever boundary (ribbon or plaza) is closer for continuity at the seam
  const ribbonExcess = distToRibbon - walkableHalfWidth;
  const plazaExcess = distToPlaza - walkablePlazaRadius;

  if (plazaExcess < ribbonExcess) {
    const scale = distToPlaza > 1e-6 ? walkablePlazaRadius / distToPlaza : 0;
    return {
      x: plazaX + dxPlaza * scale,
      z: plazaZ + dzPlaza * scale,
      progress: 1,
      inPlaza: true,
    };
  }

  const scale = distToRibbon > 1e-6 ? walkableHalfWidth / distToRibbon : 0;
  return {
    x: bestX + (x - bestX) * scale,
    z: bestZ + (z - bestZ) * scale,
    progress: Math.min(0.96, bestT * 0.96),
    inPlaza: false,
  };
}

export function findActiveChapter(
  x: number,
  z: number,
  placed: readonly PlacedChapter[],
  radius: number = PATH_CONFIG.chapterTriggerRadius
): PlacedChapter | null {
  let nearest: PlacedChapter | null = null;
  let nearestDist = radius;

  for (const item of placed) {
    const dist = Math.hypot(x - item.anchor[0], z - item.anchor[1]);
    if (dist <= nearestDist) {
      nearestDist = dist;
      nearest = item;
    }
  }
  return nearest;
}

export function isInFinaleZone(x: number, z: number): boolean {
  const [plazaX, plazaZ] = PATH_CONFIG.plazaCenter;
  return Math.hypot(x - plazaX, z - plazaZ) <= PATH_CONFIG.finaleTriggerRadius;
}
