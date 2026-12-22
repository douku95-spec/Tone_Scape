// The app's one set of ears and speakers. Every screen listens and plays through
// here, so they share the detector and the app never judges its own sound.
import { createDetector } from '../pitch/detector';
import { PitchTracker } from '../pitch/tracker';
import type { ClipName } from '../practice/plan';
import { loadClips, playClip } from './clips';
import { openMic, type Mic } from './mic';
import { loadPiano, playPiano } from './piano';
import { playChime, type Chime } from './synth';

export type Frame = {
  /** Seconds on the audio clock. */
  t: number;
  /** Pitch as a MIDI number: quick for the moving line, steady for judging. */
  quick: number | null;
  steady: number | null;
  noisy: boolean;
};

export type Ear = { onFrame: (frame: Frame) => void; onLost: () => void };

/** How long after a sound ends before the room counts as quiet again. */
const RING_S = 0.2;
/** A frame carries about this much sound from before its time stamp. */
const FRAME_S = 0.045;

type Sound = { from: number; to: number; stop: () => void };

type AudioSession = { type: string };

class Studio {
  private ctx: AudioContext | null = null;
  private mic: Mic | null = null;
  private wakeLock: WakeLockSentinel | null = null;
  /** Changes on every open and close, so a slow start can tell it is stale. */
  private run = 0;
  private sounds: Sound[] = [];
  private wantsAwake = 0;

  /** Set while the singer is lip trilling, which needs a more forgiving detector. */
  trilling = false;

  get listening() {
    return this.mic !== null;
  }

  preload() {
    void loadPiano();
    void loadClips();
  }

  /** Call from a tap the first time, because browsers keep audio off until one. */
  context(): AudioContext {
    this.ctx ??= new AudioContext({ latencyHint: 'interactive' });
    if (this.ctx.state !== 'running') void this.ctx.resume();
    return this.ctx;
  }

  /** Seconds on the audio clock. */
  now = () => this.ctx?.currentTime ?? 0;

  /** Opens the mic. Only one screen listens at a time. Returns a way to stop. */
  async listen(ear: Ear): Promise<() => void> {
    this.stopListening();
    const run = this.run;
    this.session('auto');
    const ctx = this.context();
    const tracker = new PitchTracker();
    let detect: ReturnType<typeof createDetector> | null = null;

    const mic = await openMic(ctx, {
      onSamples: (samples, t) => {
        if (run !== this.run) return;
        if (this.hearsItself(t)) return tracker.reset();
        detect ??= createDetector(ctx.sampleRate, () => this.trilling);
        const quick = tracker.push(t, detect(samples));
        ear.onFrame({ t, quick, steady: tracker.steady, noisy: tracker.noisy });
      },
      onLost: () => {
        if (run !== this.run) return;
        this.stopListening();
        ear.onLost();
      },
    });
    if (run !== this.run) {
      mic.close();
      return () => {};
    }
    this.mic = mic;
    void this.keepAwake();
    return () => {
      if (run === this.run) this.stopListening();
    };
  }

  stopListening() {
    this.run++;
    this.trilling = false;
    if (!this.mic) return;
    this.mic.close();
    this.mic = null;
    this.letSleep();
  }

  /**
   * Plays a piano note or a voice clip after `delay` seconds. The mic ignores it
   * unless `underVoice`, which is for singers wearing headphones.
   */
  play(
    sound: { note: number } | { clip: ClipName },
    { delay = 0, seconds = 1.4, underVoice = false }: { delay?: number; seconds?: number; underVoice?: boolean } = {},
  ): () => void {
    if (!this.mic) this.session('playback');
    const ctx = this.context();
    const at = ctx.currentTime + 0.02 + delay;
    const stop =
      'note' in sound ? playPiano(ctx, sound.note, at, seconds) : playClip(ctx, sound.clip, at, seconds);
    if (underVoice) return stop;

    const lag = ctx.outputLatency || 0;
    const entry: Sound = { from: at, to: at + seconds + RING_S + lag, stop };
    this.sounds.push(entry);
    return () => {
      stop();
      // A sound cut short, or cancelled before it began, stops mattering now.
      entry.from = Math.min(entry.from, ctx.currentTime);
      entry.to = entry.from >= ctx.currentTime ? entry.from : Math.min(entry.to, ctx.currentTime + RING_S + lag);
    };
  }

  chime(chime: Chime) {
    const ctx = this.context();
    const length = playChime(ctx, chime);
    this.sounds.push({ from: ctx.currentTime, to: ctx.currentTime + length + RING_S, stop: () => {} });
  }

  private hearsItself(t: number): boolean {
    this.sounds = this.sounds.filter((s) => s.to > t - 1);
    return this.sounds.some((s) => t > s.from && t - FRAME_S < s.to);
  }

  /** Keeps the screen on during practice. Each call needs a matching letSleep. */
  async keepAwake() {
    this.wantsAwake++;
    if (this.wakeLock) return;
    try {
      const lock = await navigator.wakeLock?.request('screen');
      if (!lock) return;
      if (this.wantsAwake > 0 && !this.wakeLock) {
        this.wakeLock = lock;
        lock.addEventListener('release', () => {
          if (this.wakeLock === lock) this.wakeLock = null;
        });
      } else void lock.release();
    } catch {
      // Low battery mode can refuse this. Singing still works.
    }
  }

  letSleep() {
    this.wantsAwake = Math.max(0, this.wantsAwake - 1);
    if (this.wantsAwake) return;
    void this.wakeLock?.release();
    this.wakeLock = null;
  }

  /**
   * On iPhones, lets notes play even with the silent switch on. While the mic is
   * open the browser chooses for itself.
   */
  private session(type: 'auto' | 'playback') {
    const session = (navigator as { audioSession?: AudioSession }).audioSession;
    try {
      if (session) session.type = type;
    } catch {
      // Not every version allows it.
    }
  }
}

export const studio = new Studio();
