import { describe, expect, it } from 'vitest';
import type { MemoryChapter } from '../data/types';
import {
  clampToWalkableArea,
  createPathCurve,
  findActiveChapter,
  isInFinaleZone,
  PATH_CONFIG,
  placeChaptersOnPath,
} from './pathMath';

function makeChapter(index: number, side?: 'left' | 'right'): MemoryChapter {
  return {
    id: `ch-${index}`,
    periodLabel: `ช่วง ${index + 1}`,
    title: `ความทรงจำ ${index + 1}`,
    floatingLabel: `ป้าย ${index + 1}`,
    story: 'เรื่องราวตัวอย่างสำหรับทดสอบเส้นทาง',
    photos: [{ url: 'data:image/svg+xml,<svg/>' }],
    stats: [
      { label: 'A', value: '1' },
      { label: 'B', value: '2' },
    ],
    accentColor: '#FFB8B1',
    side,
  };
}

describe('pathMath', () => {
  it('handles 0, 1, 6, and 12 chapters without NaN or overlap with start/finale', () => {
    const curve = createPathCurve();

    expect(placeChaptersOnPath([], curve)).toEqual([]);

    const single = placeChaptersOnPath([makeChapter(0)], curve);
    expect(single).toHaveLength(1);
    expect(single[0].t).toBeCloseTo(0.5, 2);
    expect(Number.isFinite(single[0].anchor[0])).toBe(true);
    expect(Number.isFinite(single[0].polaroidPosition[2])).toBe(true);

    const six = placeChaptersOnPath(
      Array.from({ length: 6 }, (_, i) => makeChapter(i)),
      curve
    );
    expect(six).toHaveLength(6);
    for (let i = 0; i < six.length; i++) {
      expect(six[i].t).toBeGreaterThanOrEqual(0.12);
      expect(six[i].t).toBeLessThanOrEqual(0.86);
      if (i > 0) {
        expect(six[i].t).toBeGreaterThan(six[i - 1].t);
      }
      expect(six[i].side).toBe(i % 2 === 0 ? 'right' : 'left');
    }

    const twelve = placeChaptersOnPath(
      Array.from({ length: 12 }, (_, i) => makeChapter(i)),
      curve
    );
    expect(twelve).toHaveLength(12);
    expect(twelve[0].t).toBeGreaterThanOrEqual(0.12);
    expect(twelve[11].t).toBeLessThanOrEqual(0.86);
  });

  it('keeps centerline points inside walkable area and clamps far out-of-bounds points', () => {
    const curve = createPathCurve();
    const mid = curve.getPoint(0.5);
    const onPath = clampToWalkableArea(mid.x, mid.z, curve);

    expect(Math.hypot(onPath.x - mid.x, onPath.z - mid.z)).toBeLessThan(0.08);
    expect(onPath.progress).toBeGreaterThan(0.4);
    expect(onPath.progress).toBeLessThan(0.6);

    const clampedFar = clampToWalkableArea(100, 100, curve);
    expect(Math.hypot(clampedFar.x - 100, clampedFar.z - 100)).toBeGreaterThan(50);
    expect(Number.isFinite(clampedFar.x)).toBe(true);
    expect(Number.isFinite(clampedFar.z)).toBe(true);
  });

  it('transitions smoothly across the ribbon-to-plaza seam without snapping', () => {
    const curve = createPathCurve();
    const nearEnd = curve.getPoint(0.95);
    const [plazaX, plazaZ] = PATH_CONFIG.plazaCenter;

    let prev = clampToWalkableArea(nearEnd.x, nearEnd.z, curve);
    const steps = 12;
    for (let i = 1; i <= steps; i++) {
      const alpha = i / steps;
      const targetX = nearEnd.x + (plazaX - nearEnd.x) * alpha;
      const targetZ = nearEnd.z + (plazaZ - nearEnd.z) * alpha;
      const next = clampToWalkableArea(targetX, targetZ, curve);
      const stepDist = Math.hypot(next.x - prev.x, next.z - prev.z);
      expect(stepDist).toBeLessThan(0.85);
      prev = next;
    }

    expect(prev.inPlaza).toBe(true);
    expect(prev.progress).toBeGreaterThanOrEqual(0.95);
  });

  it('detects active chapter by proximity and finale zone near plaza center', () => {
    const curve = createPathCurve();
    const placed = placeChaptersOnPath(
      Array.from({ length: 6 }, (_, i) => makeChapter(i)),
      curve
    );

    const target = placed[2];
    const active = findActiveChapter(target.anchor[0], target.anchor[1], placed);
    expect(active?.chapter.id).toBe(target.chapter.id);

    const none = findActiveChapter(999, 999, placed);
    expect(none).toBeNull();

    expect(isInFinaleZone(PATH_CONFIG.plazaCenter[0], PATH_CONFIG.plazaCenter[1])).toBe(true);
    expect(isInFinaleZone(PATH_CONFIG.startPoint[0], PATH_CONFIG.startPoint[1])).toBe(false);
  });
});
