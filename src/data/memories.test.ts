import { describe, expect, it } from 'vitest';
import { APP_CONFIG } from './memories';
import { getPlaceholderSvg, PLACEHOLDER_SVGS } from './placeholderArt';

describe('APP_CONFIG and placeholderArt', () => {
  it('provides 6 default memory chapters with unique IDs and warm Thai content', () => {
    expect(APP_CONFIG.chapters).toHaveLength(6);

    const ids = new Set(APP_CONFIG.chapters.map((c) => c.id));
    expect(ids.size).toBe(APP_CONFIG.chapters.length);

    for (const chapter of APP_CONFIG.chapters) {
      expect(chapter.periodLabel.trim().length).toBeGreaterThan(0);
      expect(typeof chapter.title).toBe('string');
      expect(chapter.floatingLabel.trim().length).toBeGreaterThan(0);
      expect(chapter.story.trim().length).toBeGreaterThan(10);
      expect(chapter.photos.length).toBeGreaterThanOrEqual(1);
      expect(chapter.accentColor).toMatch(/^#[0-9A-Fa-f]{6}$/);

      for (const photo of chapter.photos) {
        const hasValidUrlOrFallback =
          photo.url.startsWith('data:image/svg+xml') ||
          photo.url.startsWith('/') ||
          photo.url.startsWith('photos/') ||
          (photo.fallbackSvg?.startsWith('data:image/svg+xml') ?? false);
        expect(hasValidUrlOrFallback).toBe(true);
      }
    }
  });

  it('provides valid finale and summary recap config', () => {
    expect(APP_CONFIG.title.trim().length).toBeGreaterThan(0);
    expect(APP_CONFIG.startButtonText.trim().length).toBeGreaterThan(0);
    expect(APP_CONFIG.finale.heading.trim().length).toBeGreaterThan(0);
    expect(APP_CONFIG.finale.message.trim().length).toBeGreaterThan(10);
    expect(APP_CONFIG.summaryHighlights.length).toBeGreaterThanOrEqual(3);
  });

  it('wraps placeholder SVG index safely for any index', () => {
    expect(PLACEHOLDER_SVGS.length).toBeGreaterThanOrEqual(6);
    expect(getPlaceholderSvg(0)).toMatch(/^data:image\/svg\+xml/);
    expect(getPlaceholderSvg(99)).toMatch(/^data:image\/svg\+xml/);
    expect(getPlaceholderSvg(-3)).toMatch(/^data:image\/svg\+xml/);

    // Explicit width & height are required for reliable WebGL Canvas/Texture rasterization
    for (const uri of PLACEHOLDER_SVGS) {
      const decoded = decodeURIComponent(uri);
      expect(decoded).toMatch(/<svg[^>]*width="400"[^>]*height="400"/);
    }
  });
});
