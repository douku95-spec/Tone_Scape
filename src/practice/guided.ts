// Runs a timed plan: sounds its cues, follows the singer and scores the notes.
// Used to listen to scales, to sing them solo and for every warm-up.
import { MicError, type MicProblem } from '../audio/mic';
import { studio, type Frame } from '../audio/studio';
import { HoldMeter } from '../progress/holdMeter';
import { Observable } from '../util/observable';
import { captionAt, markAt, pitchAt, slotAt, type Caption, type Plan } from './plan';
import { judgeCents, scoreSlot, type Result, type Sample } from './score';

export type TracePoint = { at: number; midi: number; shade: 'on' | 'sharp' | 'flat' | 'moving' };

export type GuidedState = {
  status: 'idle' | 'starting' | 'running' | 'paused' | 'done';
  problem: MicProblem | 'lost' | null;
  /** The note to sing now, or -1. */
  slot: number;
  caption: Caption | null;
  /** How the voice sits against the current note. Null when not heard. */
  live: 'on' | 'sharp' | 'flat' | null;
  noisy: boolean;
  results: (Result | undefined)[];
};

export type GuidedOptions = {
  listen: boolean;
  /** Stop when the mic can't be opened, instead of carrying on without it. */
  needsMic: boolean;
  tolerance: number;
  onDone?: (results: (Result | undefined)[], heard: boolean) => void;
};

const TICK_MS = 40;
/** The steady pitch trails the voice by about this much. */
const STEADY_LAG_S = 0.1;
const QUICK_LAG_S = 0.03;
/** Wait for the last frames of a note before judging it. */
const SETTLE_S = 0.2;
const LIVE_REFRESH_S = 0.1;
const LEAD_IN_S = 0.15;

export class Guided extends Observable<GuidedState> {
  readonly trail: TracePoint[] = [];
  private samples: Sample[] = [];
  private holds = new HoldMeter();
  private stops: (() => void)[] = [];
  private closeMic = () => {};
  private timer = 0;
  /** The audio-clock time that position 0 of the plan falls on. */
  private zero = 0;
  /** Where playing last began, so the short lead-in never reads as earlier. */
  private floor = 0;
  private pausedAt = 0;
  private run = 0;
  private lastVoice = -Infinity;
  private lastLive = 0;
  private octaveShift = 0;
  private awake = false;

  constructor(
    readonly plan: Plan,
    private options: GuidedOptions,
  ) {
    super({ status: 'idle', problem: null, slot: -1, caption: null, live: null, noisy: false, results: [] });
  }

  position = () => {
    const { status } = this.state;
    if (status === 'paused') return this.pausedAt;
    if (status === 'done') return this.plan.length;
    return status === 'running' ? Math.max(this.floor, studio.now() - this.zero) : 0;
  };

  /** Call from a tap. */
  async start() {
    if (this.state.status !== 'idle') return;
    const run = ++this.run;
    studio.context();
    this.set({ status: 'starting', problem: null });
    if (this.options.listen) {
      await this.openMic(run);
      if (run !== this.run) return;
      if (this.state.problem && this.options.needsMic) return this.set({ status: 'idle' });
    }
    this.wake(true);
    this.playFrom(0);
    this.set({ status: 'running' });
    this.timer = window.setInterval(() => this.tick(), TICK_MS);
  }

  private async openMic(run: number) {
    try {
      const close = await studio.listen({
        onFrame: (frame) => this.hear(frame),
        onLost: () => {
          if (!this.options.needsMic) return this.set({ problem: 'lost', live: null });
          this.stop();
          this.set({ status: 'idle', problem: 'lost', live: null });
        },
      });
      if (run !== this.run) return close();
      this.closeMic = close;
      if (this.state.problem) this.set({ problem: null });
    } catch (error) {
      if (run !== this.run) return;
      if (!(error instanceof MicError)) console.error(error);
      this.set({ problem: error instanceof MicError ? error.problem : 'failed' });
    }
  }

  /** Runs the whole plan again from the top. */
  restart() {
    this.stop();
    this.samples = [];
    this.trail.length = 0;
    this.set({ status: 'idle', problem: null, slot: -1, caption: null, live: null, results: [] });
    return this.start();
  }

  pause() {
    if (this.state.status !== 'running') return;
    this.pausedAt = this.position();
    this.silence();
    this.wake(false);
    this.set({ status: 'paused', live: null });
  }

  /** Goes back to the start of the repetition that was interrupted. */
  resume() {
    if (this.state.status === 'paused') this.seek(markAt(this.plan, this.pausedAt));
  }

  /** Jumps to another moment and carries on, forgetting anything sung from there on. */
  seek(to: number) {
    const { status } = this.state;
    if (status !== 'running' && status !== 'paused') return;
    if (status === 'paused') {
      this.wake(true);
      if (this.options.listen && this.state.problem === 'lost') void this.openMic(this.run);
    }
    this.samples = this.samples.filter((s) => s.at < to);
    this.trail.splice(0, this.trail.length, ...this.trail.filter((p) => p.at < to));
    const results = this.state.results.map((r, i) => (this.plan.slots[i].at < to ? r : undefined));
    this.lastLive = -Infinity;
    this.lastVoice = -Infinity;
    this.playFrom(to);
    this.set({ status: 'running', results, slot: -1, live: null, caption: captionAt(this.plan, to) });
    if (to >= this.plan.length) this.finish();
  }

  stop() {
    this.run++;
    this.holds.save();
    clearInterval(this.timer);
    this.silence();
    this.wake(false);
    this.closeMic();
    this.closeMic = () => {};
  }

  private wake(on: boolean) {
    if (on === this.awake) return;
    this.awake = on;
    if (on) void studio.keepAwake();
    else studio.letSleep();
  }

  private silence() {
    this.stops.forEach((stop) => stop());
    this.stops = [];
  }

  private playFrom(position: number) {
    this.silence();
    this.floor = position;
    this.zero = studio.context().currentTime + LEAD_IN_S - position;
    for (const cue of this.plan.cues) {
      if (cue.at < position) continue;
      const sound = cue.clip ? { clip: cue.clip } : { note: cue.note! };
      this.stops.push(studio.play(sound, { delay: cue.at - position + LEAD_IN_S, seconds: cue.dur }));
    }
  }

  private hear(frame: Frame) {
    if (this.state.status !== 'running') return;
    if (frame.noisy !== this.state.noisy) this.set({ noisy: frame.noisy });
    const at = frame.t - this.zero;

    if (frame.quick !== null) {
      const when = at - QUICK_LAG_S;
      const slot = this.plan.slots[slotAt(this.plan, when)];
      let shade: TracePoint['shade'] = 'moving';
      if (slot) {
        const result = judgeCents(frame.quick, pitchAt(slot, when), this.options.tolerance);
        this.octaveShift = result.octaves;
        shade = result.kind as TracePoint['shade'];
      }
      // Draw an octave away from the written note next to it.
      this.trail.push({ at: when, midi: frame.quick - this.octaveShift * 12, shade });
    }
    if (frame.steady !== null) {
      this.samples.push({ at: at - STEADY_LAG_S, midi: frame.steady });
      this.lastVoice = at;
    }
    // A long note on pitch counts towards the hold medals here too.
    const sustained = this.plan.slots[slotAt(this.plan, at)];
    const onNote =
      sustained &&
      sustained.endNote === undefined &&
      frame.steady !== null &&
      judgeCents(frame.steady, sustained.note, this.options.tolerance).kind === 'on';
    this.holds.push(frame.t, onNote ? sustained.note : null);

    if (at - this.lastLive < LIVE_REFRESH_S) return;
    const current = this.plan.slots[slotAt(this.plan, at)];
    let live: GuidedState['live'] = null;
    if (current && frame.steady !== null) {
      const target = pitchAt(current, at - STEADY_LAG_S);
      // Held words get a little slack, so they don't flicker at the edge.
      const slack = this.state.live === 'on' ? 3 : 0;
      live = judgeCents(frame.steady, target, this.options.tolerance + slack).kind as GuidedState['live'];
    } else if (current && at - this.lastVoice < 0.3) live = this.state.live;
    if (live !== this.state.live) {
      this.lastLive = at;
      this.set({ live });
    }
  }

  private tick() {
    if (this.state.status !== 'running') return;
    const position = this.position();
    studio.trilling = this.plan.slots.some((s) => s.trill && position > s.at - 0.5 && position < s.at + s.dur + 0.5);
    const slot = slotAt(this.plan, position);
    const caption = captionAt(this.plan, position);
    const results = this.judge(position);

    if (slot !== this.state.slot || caption !== this.state.caption || results !== this.state.results) {
      const live = slot === -1 ? null : this.state.live;
      this.set({ slot, caption, results, live });
    }
    if (position >= this.plan.length) this.finish();
  }

  /** Judges any note whose time is up. */
  private judge(position: number) {
    let results = this.state.results;
    if (!this.options.listen || this.state.problem) return results;
    this.plan.slots.forEach((slot, i) => {
      if (!slot.scored || results[i] || position < slot.at + slot.dur + SETTLE_S) return;
      if (results === this.state.results) results = [...results];
      results[i] = scoreSlot(this.samples, slot, this.options.tolerance);
    });
    return results;
  }

  private finish() {
    const results = this.judge(this.plan.length + SETTLE_S + 1);
    const heard = this.samples.length > 0;
    // Folding tells which notes were an octave away, for the summary.
    this.stop();
    this.set({ status: 'done', slot: -1, live: null, results });
    this.options.onDone?.(results, heard);
  }

  /** How many of the voice's readings were an octave or more from the notes. */
  get octavesAway(): number {
    const counts = this.state.results.filter((r) => r && r.kind !== 'missed').map((r) => r!.octaves);
    const away = counts.filter((o) => o !== 0);
    return away.length > counts.length / 2 ? away[0] : 0;
  }
}
