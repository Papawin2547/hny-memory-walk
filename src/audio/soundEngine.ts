// Fallback cozy celesta / music-box progression (used only if no bgmUrl/bgmYoutubeId or if YouTube fails)
const MELODY_SEQUENCE: ReadonlyArray<{ melody: number | null; bass?: number; chord?: readonly number[] }> = [
  { melody: 698.46, bass: 174.61, chord: [349.23, 440.0, 523.25] },
  { melody: 880.0 },
  { melody: 1046.5 },
  { melody: 987.77 },
  { melody: 783.99, bass: 164.81, chord: [329.63, 392.0, 493.88] },
  { melody: 659.25 },
  { melody: 783.99 },
  { melody: 880.0 },
  { melody: 698.46, bass: 146.83, chord: [293.66, 349.23, 440.0] },
  { melody: 659.25 },
  { melody: 587.33 },
  { melody: 659.25 },
  { melody: 523.25, bass: 130.81, chord: [261.63, 329.63, 392.0] },
  { melody: 659.25 },
  { melody: 783.99 },
  { melody: null },
];

export interface SoundEngineOptions {
  bgmUrl?: string;
  bgmYoutubeId?: string;
}

interface YTPlayerLike {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo?: (seconds: number, allowSeekAhead?: boolean) => void;
  mute: () => void;
  unMute: () => void;
  setVolume: (vol: number) => void;
  getPlayerState?: () => number;
  destroy: () => void;
}

interface YTNamespace {
  Player: new (
    element: HTMLElement | string,
    config: {
      height: string;
      width: string;
      videoId: string;
      playerVars: Record<string, string | number>;
      events: {
        onReady?: () => void;
        onStateChange?: (e: { data: number }) => void;
        onError?: () => void;
      };
    }
  ) => YTPlayerLike;
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private warmFilter: BiquadFilterNode | null = null;
  private bgmAudio: HTMLAudioElement | null = null;
  private ytPlayer: YTPlayerLike | null = null;
  private ytContainer: HTMLDivElement | null = null;
  private ytReady = false;
  private ytPlaying = false;
  private ytFailed = false;
  private wantPlay = false;
  private loopTimer: ReturnType<typeof setInterval> | null = null;
  private stepIndex = 0;
  private footAlternate = false;
  private muted = false;
  private unlocked = false;
  private lastStepTime = 0;
  private readonly bgmUrl?: string;
  private readonly bgmYoutubeId?: string;

  constructor(options?: string | SoundEngineOptions) {
    if (typeof options === 'string') {
      this.bgmUrl = options;
    } else if (options) {
      this.bgmUrl = options.bgmUrl;
      this.bgmYoutubeId = options.bgmYoutubeId;
    }

    if (this.bgmYoutubeId && typeof window !== 'undefined' && typeof document !== 'undefined') {
      this.preloadYoutubePlayer(this.bgmYoutubeId);
    }
  }

  private preloadYoutubePlayer(videoId: string): void {
    const container = document.createElement('div');
    container.style.position = 'fixed';
    container.style.left = '-9999px';
    container.style.bottom = '0';
    container.style.width = '1px';
    container.style.height = '1px';
    container.style.opacity = '0.001';
    container.style.pointerEvents = 'none';
    container.setAttribute('aria-hidden', 'true');

    const target = document.createElement('div');
    container.appendChild(target);
    document.body.appendChild(container);
    this.ytContainer = container;

    const createPlayer = () => {
      if (!window.YT?.Player || !this.ytContainer) return;
      try {
        this.ytPlayer = new window.YT.Player(target, {
          height: '1',
          width: '1',
          videoId,
          playerVars: {
            autoplay: 0,
            controls: 0,
            disablekb: 1,
            fs: 0,
            loop: 1,
            playlist: videoId,
            playsinline: 1,
            rel: 0,
            origin: window.location.origin,
          },
          events: {
            onReady: () => {
              this.ytReady = true;
              if (this.wantPlay && !this.muted) {
                this.tryPlayYoutube();
              }
            },
            onStateChange: (e) => {
              // 1 = PLAYING, 0 = ENDED
              if (e.data === 1) {
                this.ytPlaying = true;
              } else if (e.data === 0 && !this.muted) {
                this.ytPlayer?.seekTo?.(0, true);
                this.ytPlayer?.playVideo();
              }
            },
            onError: () => {
              this.ytFailed = true;
              this.ytPlaying = false;
              if (this.wantPlay && !this.muted) {
                this.ensureContext();
                this.startMusicBoxLoop();
              }
            },
          },
        });
      } catch {
        this.ytFailed = true;
      }
    };

    if (window.YT?.Player) {
      createPlayer();
      return;
    }

    const prevCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prevCallback?.();
      createPlayer();
    };

    if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      document.head.appendChild(script);
    }
  }

  private tryPlayYoutube(): void {
    if (!this.ytPlayer || !this.ytReady || this.ytFailed || this.muted) return;
    try {
      this.ytPlayer.unMute();
      this.ytPlayer.setVolume(45);
      this.ytPlayer.playVideo();
    } catch {
      // Ignore autoplay rejections; next user gesture will retry
    }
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
    this.wantPlay = true;

    // Trigger YouTube playback synchronously inside the user gesture for iOS/Chrome autoplay rules
    if (this.bgmYoutubeId && !this.ytFailed && !this.ytPlaying && !this.muted) {
      this.tryPlayYoutube();
    }

    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') {
      await ctx.resume().catch(() => undefined);
    }

    if (this.unlocked) return;
    this.unlocked = true;

    if (this.bgmYoutubeId && !this.ytFailed) {
      return;
    }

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
    if (this.ytPlayer && this.ytReady && !this.ytFailed) {
      try {
        if (muted) {
          this.ytPlayer.mute();
          this.ytPlayer.pauseVideo();
          this.ytPlaying = false;
        } else {
          this.wantPlay = true;
          this.tryPlayYoutube();
        }
      } catch {
        // Ignore player state errors
      }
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
    if (this.ytPlayer) {
      try {
        this.ytPlayer.destroy();
      } catch {
        // Ignore teardown errors
      }
      this.ytPlayer = null;
    }
    if (this.ytContainer) {
      this.ytContainer.remove();
      this.ytContainer = null;
    }
    if (this.ctx) {
      void this.ctx.close().catch(() => undefined);
      this.ctx = null;
      this.warmFilter = null;
      this.masterGain = null;
    }
  }
}
