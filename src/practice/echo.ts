// Echo: the app plays one note, stops, and listens while the singer matches it.
import { MicError, type MicProblem } from '../audio/mic';
import { studio, type Frame } from '../audio/studio';
import { Judge } from '../pitch/judge';
import { Observable } from '../util/observable';
import type { TracePoint } from './guided';
import { Hold } from './hold';
import { fold, MISSED, scoreSlot, type Result, type Sample } from './score';

export type EchoState = {
  status: 'idle' | 'starting' | 'playing' | 'listening' | 'between' | 'done';
  problem: MicProblem | 'lost' | null;
  step: number;
  live: 'on' | 'sharp' | 'flat' | null;
  noisy: boolean;
  results: (Result | undefined)[];
};

export type EchoOptions = {
  tolerance: number;
  /** Keep the note sounding under the voice. */
  headphones: boolean;
  onDone?: (results: (Result | undefined)[], heard: boolean) => void;
};

const NOTE_S = 1.1;
/** How long the singer has to find the note. */
export const LISTEN_S = 5;
/** Holding the note this long moves on. */
const ENOUGH_S = 0.6;
const BETWEEN_S = 0.8;
const UNDER_EVERY_S = 1.6;
const TICK_MS = 50;

export class Echo extends Observable<EchoState> {
  readonly trail: TracePoint[] = [];
  private samples: Sample[] = [];
  private judgeNote = new Judge();
  private hold = new Hold();
  private stopSound = () => {};
  private closeMic = () => {};
  private timer = 0;
  private run = 0;
  /** Audio-clock time the current phase began. */
  private since = 0;
  private nextUnder = 0;
  private heard = false;
  private awake = false;

  constructor(
    readonly notes: number[],
    private options: EchoOptions,
  ) {
    super({ status: 'idle', problem: null, step: 0, live: null, noisy: false, results: [] });
    this.judgeNote.tolerance = options.tolerance;
  }

  /** Seconds of listening used so far, for drawing the voice. */
  position = () => {
    const { status } = this.state;
    if (status === 'listening') return Math.min(LISTEN_S, Math.max(0, studio.now() - this.since));
    return status === 'playing' || status === 'starting' ? 0 : LISTEN_S;
  };

  async start() {
    if (this.state.status !== 'idle') return;
    const run = ++this.run;
    studio.context();
    this.set({ status: 'starting', problem: null });
    try {
      const close = await studio.listen({
        onFrame: (frame) => this.hear(frame),
        onLost: () => {
          this.stop();
          this.set({ status: 'idle', problem: 'lost' });
        },
      });
      if (run !== this.run) return close();
      this.closeMic = close;
    } catch (error) {
      if (run !== this.run) return;
      if (!(error instanceof MicError)) console.error(error);
      return this.set({ status: 'idle', problem: error instanceof MicError ? error.problem : 'failed' });
    }
    this.awake = true;
    void studio.keepAwake();
    this.playStep(this.state.step);
    this.timer = window.setInterval(() => this.tick(), TICK_MS);
  }

  /** Plays the current note again and restarts the clock. */
  replay() {
    if (this.state.status !== 'playing' && this.state.status !== 'listening') return;
    this.playStep(this.state.step);
  }

  skip() {
    if (this.state.status !== 'playing' && this.state.status !== 'listening') return;
    this.settle(MISSED);
  }

  stop() {
    this.run++;
    clearInterval(this.timer);
    this.stopSound();
    this.closeMic();
    this.closeMic = () => {};
    if (this.awake) studio.letSleep();
    this.awake = false;
  }

  private playStep(step: number) {
    this.stopSound();
    this.trail.length = 0;
    this.samples = [];
    this.judgeNote.setTarget(this.notes[step]);
    this.hold.reset();
    this.stopSound = studio.play({ note: this.notes[step] }, { seconds: NOTE_S });
    this.since = studio.now();
    this.set({ status: 'playing', step, live: null });
  }

  private hear(frame: Frame) {
    if (frame.noisy !== this.state.noisy) this.set({ noisy: frame.noisy });
    if (this.state.status !== 'listening') return;
    const note = this.notes[this.state.step];
    const at = frame.t - this.since;

    if (frame.quick !== null) {
      const { midi } = fold(frame.quick, note);
      const cents = (midi - note) * 100;
      const shade = Math.abs(cents) <= this.options.tolerance ? 'on' : cents > 0 ? 'sharp' : 'flat';
      this.trail.push({ at, midi, shade });
    }

    let onNote: number | null = null;
    let live: EchoState['live'] = null;
    if (frame.steady === null) this.judgeNote.reset();
    else {
      this.heard = true;
      const { midi } = fold(frame.steady, note);
      this.samples.push({ at, midi });
      const verdict = this.judgeNote.judge(midi);
      // Against a target the judge answers on, sharp, flat, high or low.
      live = verdict.kind === 'on' ? 'on' : midi > note ? 'sharp' : 'flat';
      if (verdict.kind === 'on') onNote = note;
    }
    if (live !== this.state.live) this.set({ live });
    if (this.hold.push(frame.t, onNote) >= ENOUGH_S) this.settle({ kind: 'on', cents: 0, octaves: 0 });
  }

  private tick() {
    const now = studio.now();
    const { status, step } = this.state;

    if (status === 'playing' && now - this.since >= NOTE_S) {
      this.since = now;
      this.nextUnder = now;
      this.set({ status: 'listening' });
    } else if (status === 'listening') {
      if (this.options.headphones && now >= this.nextUnder) {
        this.stopSound = studio.play({ note: this.notes[step] }, { seconds: UNDER_EVERY_S, underVoice: true });
        this.nextUnder = now + UNDER_EVERY_S;
      }
      if (now - this.since >= LISTEN_S) {
        const slot = { at: 0, dur: LISTEN_S, note: this.notes[step], scored: true };
        this.settle(scoreSlot(this.samples, slot, this.options.tolerance));
      }
    } else if (status === 'between' && now - this.since >= BETWEEN_S) {
      if (step + 1 < this.notes.length) this.playStep(step + 1);
      else this.finish();
    }
  }

  private settle(result: Result) {
    this.stopSound();
    const results = [...this.state.results];
    results[this.state.step] = result;
    this.since = studio.now();
    this.set({ status: 'between', results, live: null });
  }

  private finish() {
    this.stop();
    this.set({ status: 'done', live: null });
    this.options.onDone?.(this.state.results, this.heard);
  }
}
