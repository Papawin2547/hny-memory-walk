// Warm cozy celesta / music-box progression (Fmaj7 -> Em7 -> Dm7 -> Cmaj7)
const MELODY_SEQUENCE: ReadonlyArray<{ melody: number | null; bass?: number; chord?: readonly number[] }> = [
  // Bar 1: Fmaj7
  { melody: 698.46, bass: 174.61, chord: [349.23, 440.0, 523.25] }, // F5
  { melody: 880.0 },                                                // A5
  { melody: 1046.5 },                                               // C6
  { melody: 987.77 },                                               // B5
  // Bar 2: Em7
  { melody: 783.99, bass: 164.81, chord: [329.63, 392.0, 493.88] }, // G5
  { melody: 659.25 },                                               // E5
  { melody: 783.99 },                                               // G5
  { melody: 880.0 },                                                // A5
  // Bar 3: Dm7
  { melody: 698.46, bass: 146.83, chord: [293.66, 349.23, 440.0] }, // F5
  { melody: 659.25 },                                               // E5
  { melody: 587.33 },                                               // D5
  { melody: 659.25 },                                               // E5
  // Bar 4: Cmaj7
  { melody: 523.25, bass: 130.81, chord: [261.63, 329.63, 392.0] }, // C5
  { melody: 659.25 },                                               // E5
  { melody: 783.99 },                                               // G5
  { melody: null },
  // Bar 5: Fmaj7 variation
  { melody: 880.0, bass: 174.61, chord: [349.23, 440.0, 523.25] },  // A5
  { melody: 1046.5 },                                               // C6
  { melody: 1174.66 },                                              // D6
  { melody: 1046.5 },                                               // C6
  // Bar 6: Em7 variation
  { melody: 987.77, bass: 164.81, chord: [329.63, 392.0, 493.88] }, // B5
  { melody: 783.99 },                                               // G5
  { melody: 659.25 },                                               // E5
  { melody: 783.99 },                                               // G5
  // Bar 7: Dm7 -> G7
  { melody: 698.46, bass: 146.83, chord: [293.66, 349.23, 440.0] }, // F5
  { melody: 587.33 },                                               // D5
  { melody: 659.25, bass: 196.0 },                                  // E5 over G
  { melody: 587.33 },                                               // D5
  // Bar 8: Cmaj7 resolution
  { melody: 523.25, bass: 130.81, chord: [261.63, 329.63, 392.0] }, // C5
  { melody: 783.99 },                                               // G5
  { melody: 1046.5 },                                               // C6
  { melody: null },
];

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private warmFilter: BiquadFilterNode | null = null;
  private bgmAudio: HTMLAudioElement | null = null;
  private loopTimer: ReturnType<typeof setInterval> | null = null;
  private stepIndex = 0;
  private footAlternate = false;
  private muted = false;
  private unlocked = false;
  private lastStepTime = 0;
  private readonly bgmUrl?: string;

  constructor(bgmUrl?: string) {
    this.bgmUrl = bgmUrl;
  }

  private getAudioContextCtor(): typeof AudioContext | null {
    if (typeof window === 'undefined') return null;
    const w = window as unknown as {
      AudioContext?: typeof AudioContext;
      webkitAudioContext?: typeof AudioContext;
    };
    return w.AudioContext ?? w.webkitAudioContext ?? null;
  }

  private ensureContext(): AudioContext | null {
    if (this.ctx) return this.ctx;
    const AudioCtx = this.getAudioContextCtor();
    if (!AudioCtx) return null;

    try {
      const ctx = new AudioCtx();
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 2600;
      filter.Q.value = 0.6;

      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : 0.85;

      filter.connect(master);
      master.connect(ctx.destination);

      this.ctx = ctx;
      this.warmFilter = filter;
      this.masterGain = master;
      return ctx;
    } catch {
      this.ctx = null;
      this.warmFilter = null;
      this.masterGain = null;
      return null;
    }
  }

  async unlock(): Promise<void> {
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') {
      await ctx.resume().catch(() => undefined);
    }

    if (this.unlocked) return;
    this.unlocked = true;

    if (this.bgmUrl && typeof Audio !== 'undefined') {
      try {
        this.bgmAudio = new Audio(this.bgmUrl);
        this.bgmAudio.loop = true;
        this.bgmAudio.volume = this.muted ? 0 : 0.42;
        await this.bgmAudio.play().catch(() => undefined);
      } catch {
        this.bgmAudio = null;
      }
    } else if (ctx) {
      this.startMusicBoxLoop();
    }
  }

  private startMusicBoxLoop(): void {
    if (this.loopTimer) return;

    const tick = () => {
      if (this.muted || !this.ctx || !this.warmFilter || this.ctx.state !== 'running') {
        return;
      }
      const step = MELODY_SEQUENCE[this.stepIndex % MELODY_SEQUENCE.length];
      this.stepIndex += 1;

      if (step.melody) {
        // Music-box fundamental + gentle sparkling overtone
        this.playTone(step.melody, 0.13, 1.45, 'sine', 0);
        this.playTone(step.melody * 2, 0.028, 0.55, 'triangle', 0);
      }
      if (step.bass) {
        this.playTone(step.bass, 0.065, 2.3, 'triangle', 0);
      }
      if (step.chord) {
        step.chord.forEach((freq, idx) => {
          this.playTone(freq, 0.032, 2.1, 'sine', idx * 0.045);
        });
      }
    };

    tick();
    this.loopTimer = setInterval(tick, 620);
  }

  private playTone(
    frequency: number,
    peakGain: number,
    durationSec: number,
    type: OscillatorType = 'sine',
    delaySec = 0,
    endFrequency?: number
  ): void {
    const ctx = this.ctx;
    if (!ctx || !this.warmFilter || this.muted) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => undefined);
    }
    if (ctx.state !== 'running') return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now);
    if (endFrequency !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(endFrequency, now + durationSec);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(this.warmFilter);

    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.85, this.ctx.currentTime, 0.04);
    }
    if (this.bgmAudio) {
      this.bgmAudio.volume = muted ? 0 : 0.42;
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  /** Cozy soft alternating marimba/pop footsteps while walking */
  playStep(): void {
    const now = Date.now();
    if (now - this.lastStepTime < 245) return;
    this.lastStepTime = now;
    this.footAlternate = !this.footAlternate;

    const baseFreq = this.footAlternate ? 330 : 375;
    this.playTone(baseFreq, 0.095, 0.09, 'triangle', 0, baseFreq * 0.72);
    this.playTone(baseFreq * 1.5, 0.032, 0.055, 'sine', 0);
  }

  /** Cute crisp bubble-pop click SFX for buttons */
  playButtonClick(): void {
    this.playTone(540, 0.115, 0.085, 'sine', 0, 820);
    this.playTone(1080, 0.035, 0.06, 'triangle', 0.02);
  }

  /** Playful upward boop SFX when the "ไม่ใช่" button dodges */
  playDodge(): void {
    this.playTone(360, 0.11, 0.14, 'sine', 0, 680);
  }

  /** Gentle sparkle ping when tapping on the path to walk */
  playTapTarget(): void {
    this.playTone(660, 0.085, 0.18, 'sine', 0, 880);
  }

  /** Warm celesta chime when opening a memory card */
  playMemoryOpen(): void {
    this.playTone(587.33, 0.12, 0.45, 'sine', 0);
    this.playTone(880.0, 0.13, 0.65, 'sine', 0.075);
    this.playTone(1174.66, 0.075, 0.85, 'sine', 0.15);
  }

  /** Joyful celebratory chime arpeggio on reaching the Finale */
  playFinaleChime(): void {
    const chord = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5];
    chord.forEach((freq, idx) => {
      this.playTone(freq, 0.13, 1.6, 'sine', idx * 0.085);
    });
  }

  dispose(): void {
    if (this.loopTimer) {
      clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
    if (this.bgmAudio) {
      this.bgmAudio.pause();
      this.bgmAudio = null;
    }
    if (this.ctx) {
      void this.ctx.close().catch(() => undefined);
      this.ctx = null;
      this.warmFilter = null;
      this.masterGain = null;
    }
  }
}
