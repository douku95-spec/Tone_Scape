import { MicError, type MicProblem } from '../audio/mic';
import { studio, type Frame } from '../audio/studio';
import { Judge, TOLERANCES, type Tolerance, type Verdict } from '../pitch/judge';
import { HoldMeter } from '../progress/holdMeter';
import { store } from '../progress/store';
import { Observable } from '../util/observable';

export type Shade = 'on' | 'sharp' | 'flat' | 'moving';
export type TrailPoint = { t: number; midi: number; shade: Shade };

const SHADES: Record<Verdict['kind'], Shade> = {
  on: 'on',
  sharp: 'sharp',
  high: 'sharp',
  flat: 'flat',
  low: 'flat',
  octave: 'moving',
};

export type TunerState = {
  status: 'idle' | 'starting' | 'listening';
  problem: MicProblem | 'lost' | null;
  target: number | null;
  tolerance: Tolerance;
  /** What to say now. Null while listening means no voice is heard. */
  verdict: Verdict | null;
  /** The voice just stopped and `verdict` is what it was. */
  resting: boolean;
  noisy: boolean;
  /** The app is sounding a note, so the mic is ignored. */
  playing: boolean;
};

export const TRAIL_S = 8;
/** How long the last reading stays up after the voice stops. */
const REST_S = 0.9;
export const TONE_S = 1.4;
/** Extra time for the room to go quiet after the app plays a note. */
const RING_S = 0.2;
/** Numbers that change faster than this can't be read. */
const REFRESH_S = 0.1;
/** A note must last this long to be named, so slides don't flash every note. */
const ARRIVE_S = 0.08;

export class TunerSession extends Observable<TunerState> {
  private closeMic = () => {};
  private awake = false;
  /** Changes on every start and stop, so a slow start can tell it is stale. */
  private run = 0;

  private judge = new Judge();
  private holds = new HoldMeter();
  private lastHeard = 0;
  private lastRefresh = 0;
  private note: number | null = null;
  private noteSince = 0;

  private stopTone = () => {};
  private playingTimer = 0;

  /** The last few seconds of voice, oldest first. Read by the canvas. */
  readonly trail: TrailPoint[] = [];

  constructor() {
    const { tolerance } = store.progress.settings;
    super({
      status: 'idle',
      problem: null,
      target: null,
      tolerance,
      verdict: null,
      resting: false,
      noisy: false,
      playing: false,
    });
    this.judge.tolerance = TOLERANCES[tolerance];
  }

  /** Seconds on the audio clock, which also stamps the trail. */
  now = studio.now;

  async start() {
    if (this.state.status !== 'idle') return;
    const run = ++this.run;
    // Made inside the tap, because browsers keep audio off until one.
    studio.context();
    this.set({ status: 'starting', problem: null, verdict: null });
    try {
      const close = await studio.listen({
        onFrame: (frame) => this.hear(frame),
        onLost: () => this.stop('lost'),
      });
      if (run !== this.run) return close();
      this.closeMic = close;
      this.judge.reset();
      this.holds.reset();
      this.trail.length = 0;
      this.set({ status: 'listening' });
      this.awake = true;
      void studio.keepAwake();
    } catch (error) {
      if (run !== this.run) return;
      if (!(error instanceof MicError)) console.error(error);
      this.stop(error instanceof MicError ? error.problem : 'failed');
    }
  }

  stop(problem: TunerState['problem'] = null) {
    this.run++;
    this.holds.save();
    this.closeMic();
    this.closeMic = () => {};
    if (this.awake) studio.letSleep();
    this.awake = false;
    this.set({ status: 'idle', problem, verdict: null, resting: false, noisy: false });
  }

  setTolerance(tolerance: Tolerance) {
    this.judge.tolerance = TOLERANCES[tolerance];
    store.setSettings({ tolerance });
    this.set({ tolerance });
  }

  setTarget(target: number | null) {
    this.judge.setTarget(target);
    this.holds.reset();
    this.set({ target, verdict: null, resting: false });
  }

  /** Sounds the target, ignoring the mic so the app never judges itself. */
  playTarget() {
    if (this.state.target === null) return;
    this.stopTone();
    this.stopTone = studio.play({ note: this.state.target }, { seconds: TONE_S });
    this.judge.reset();
    this.holds.reset();
    this.set({ playing: true, verdict: null, resting: false, noisy: false });
    clearTimeout(this.playingTimer);
    this.playingTimer = window.setTimeout(() => this.set({ playing: false }), (TONE_S + RING_S) * 1000);
  }

  private hear({ t, quick, steady, noisy }: Frame) {
    if (this.state.playing) return;

    while (this.trail.length && this.trail[0].t < t - TRAIL_S - 0.5) this.trail.shift();

    if (steady === null) {
      this.judge.reset();
      this.note = null;
      this.holds.push(t, null);
      const resting = this.state.verdict !== null && t - this.lastHeard < REST_S;
      if (resting !== this.state.resting || noisy !== this.state.noisy || (!resting && this.state.verdict)) {
        this.set({ resting, noisy, verdict: resting ? this.state.verdict : null });
      }
      return;
    }

    this.lastHeard = t;
    const verdict = this.judge.judge(steady);
    this.holds.push(t, verdict.kind === 'on' ? verdict.note : null);
    if (verdict.note !== this.note) {
      this.note = verdict.note;
      this.noteSince = t;
    }
    const arriving = this.state.target === null && t - this.noteSince < ARRIVE_S;
    if (quick !== null) this.trail.push({ t, midi: quick, shade: arriving ? 'moving' : SHADES[verdict.kind] });
    if (arriving) return;

    const before = this.state.verdict;
    const newWords = this.state.resting || before?.kind !== verdict.kind || before.note !== verdict.note;
    if (newWords || t - this.lastRefresh > REFRESH_S) {
      this.lastRefresh = t;
      this.set({ verdict, resting: false, noisy: false });
    }
  }
}
