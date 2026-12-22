import type { Range } from './scales';

export type VoiceRange = Range & { source: 'check' | 'low' | 'high' };

export const PRESETS: Record<'low' | 'high', VoiceRange> = {
  low: { low: 45, high: 64, source: 'low' }, // A2 to E4
  high: { low: 57, high: 76, source: 'high' }, // A3 to E5
};

/** The narrowest range worth saving: a fifth. */
export const NARROWEST = 7;

/** Warm-ups stay this far inside the singer's limits. */
export const WARMUP_MARGIN = 2;

/** How long a note must be held in the range check to count. */
const HOLD_S = 1;
const DROPOUT_S = 0.15;
/** Semitones either side of the running average that still count as the same note. */
const SAME = 0.6;

/** Watches a voice and reports each note once it has been held for a second. */
export class HeldNotes {
  private start = 0;
  private last = -Infinity;
  private mean = 0;
  private count = 0;
  private reported = false;

  /** Returns the note just held, or null. `midi` is null when no pitch is heard. */
  push(t: number, midi: number | null): number | null {
    if (midi === null) return null;
    if (t - this.last > DROPOUT_S || Math.abs(midi - this.mean) > SAME) {
      this.start = t;
      this.count = 0;
      this.mean = midi;
      this.reported = false;
    }
    this.last = t;
    this.count++;
    this.mean += (midi - this.mean) / this.count;
    if (this.reported || t - this.start < HOLD_S) return null;
    this.reported = true;
    return Math.round(this.mean);
  }
}
