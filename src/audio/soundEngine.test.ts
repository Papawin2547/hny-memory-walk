import { describe, expect, it } from 'vitest';
import { SoundEngine } from './soundEngine';

describe('SoundEngine', () => {
  it('operates safely in headless environments without Web Audio API', async () => {
    const engine = new SoundEngine();

    expect(engine.isMuted()).toBe(false);
    await expect(engine.unlock()).resolves.toBeUndefined();

    expect(() => engine.playStep()).not.toThrow();
    expect(() => engine.playButtonClick()).not.toThrow();
    expect(() => engine.playDodge()).not.toThrow();
    expect(() => engine.playTapTarget()).not.toThrow();
    expect(() => engine.playMemoryOpen()).not.toThrow();
    expect(() => engine.playFinaleChime()).not.toThrow();

    engine.setMuted(true);
    expect(engine.isMuted()).toBe(true);
    expect(() => engine.playStep()).not.toThrow();

    engine.setMuted(false);
    expect(engine.isMuted()).toBe(false);

    expect(() => engine.dispose()).not.toThrow();
  });

  it('accepts an optional custom bgmUrl without throwing in headless mode', async () => {
    const engine = new SoundEngine('/custom-bgm.mp3');
    await expect(engine.unlock()).resolves.toBeUndefined();
    engine.setMuted(true);
    expect(engine.isMuted()).toBe(true);
    engine.dispose();
  });

  it('accepts an optional bgmYoutubeId without throwing in headless mode', async () => {
    const engine = new SoundEngine({ bgmYoutubeId: 'pYUOAP1JaAo' });
    await expect(engine.unlock()).resolves.toBeUndefined();
    expect(() => engine.playButtonClick()).not.toThrow();
    engine.setMuted(true);
    expect(engine.isMuted()).toBe(true);
    engine.setMuted(false);
    expect(engine.isMuted()).toBe(false);
    expect(() => engine.dispose()).not.toThrow();
  });
});
