import type { Hearing } from './detector';
import { hzToMidi } from './notes';

/** Frames in the median filter that removes one-off octave slips. */
const MEDIAN_FRAMES = 5;
/** Frames needed before a new note counts, so clicks don't register. */
const ONSET_FRAMES = 3;
/** Gaps shorter than this (a consonant, a wobble) don't end a note. */
const GAP_S = 0.12;
/** About one cycle of vibrato, so averaging over it finds the centre. */
const STEADY_S = 0.2;
/** Pitches further apart than this are different notes, not vibrato. */
const SAME_NOTE = 1.2;

const NOISE_LEVEL = 0.02;
const NOISE_S = 2;

/** Turns raw detector frames into a usable pitch. Times are in seconds. */
export class PitchTracker {
  private recent: number[] = [];
  private path: { t: number; midi: number }[] = [];
  private lastVoiced = -Infinity;
  private noiseStart: number | null = null;

  /** True after a couple of seconds of loud sound with no pitch in it. */
  noisy = false;

  /** Returns the quick pitch for this frame, used for the moving line. */
  push(t: number, hearing: Hearing): number | null {
    this.updateNoise(t, hearing);

    if (hearing.hz === null) {
      if (t - this.lastVoiced > GAP_S) this.forget();
      return null;
    }
    if (t - this.lastVoiced > GAP_S) this.forget();
    this.lastVoiced = t;

    this.recent.push(hzToMidi(hearing.hz));
    if (this.recent.length > MEDIAN_FRAMES) this.recent.shift();
    if (this.recent.length < ONSET_FRAMES) return null;

    const midi = [...this.recent].sort((a, b) => a - b)[Math.floor(this.recent.length / 2)];
    this.path.push({ t, midi });
    while (this.path[0].t < t - STEADY_S) this.path.shift();
    return midi;
  }

  /** The centre of the note being held, used for the words on screen. */
  get steady(): number | null {
    const latest = this.path.at(-1);
    if (!latest) return null;
    const held = this.path.filter((p) => Math.abs(p.midi - latest.midi) < SAME_NOTE);
    return held.reduce((sum, p) => sum + p.midi, 0) / held.length;
  }

  reset() {
    this.forget();
    this.lastVoiced = -Infinity;
    this.noiseStart = null;
    this.noisy = false;
  }

  private forget() {
    this.recent = [];
    this.path = [];
  }

  private updateNoise(t: number, { hz, level }: Hearing) {
    if (hz !== null || level < NOISE_LEVEL) {
      this.noiseStart = null;
      this.noisy = false;
      return;
    }
    this.noiseStart ??= t;
    this.noisy = t - this.noiseStart > NOISE_S;
  }
}
