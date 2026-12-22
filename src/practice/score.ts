// Turns the pitches heard during a slot into one result for that note.
import type { Slot } from './plan';

export type Sample = { at: number; midi: number };

export type Result = {
  kind: 'on' | 'sharp' | 'flat' | 'missed';
  cents: number;
  /** Octaves the voice was above (+) or below (-) the written note. */
  octaves: number;
};

export const MISSED: Result = { kind: 'missed', cents: 0, octaves: 0 };

/** A voice this close to the note an octave or two away is singing that note. */
const OCTAVE_SLACK = 1.5;

/**
 * Brings a pitch next to `note` when it is near the same note in another octave.
 * Anything else is left alone, so a wrong note still reads as high or low.
 */
export function fold(midi: number, note: number): { midi: number; octaves: number } {
  const octaves = Math.round((midi - note) / 12);
  if (octaves === 0 || Math.abs(midi - note - octaves * 12) > OCTAVE_SLACK) return { midi, octaves: 0 };
  return { midi: midi - octaves * 12, octaves };
}

export function judgeCents(midi: number, note: number, tolerance: number): Result {
  const folded = fold(midi, note);
  const cents = (folded.midi - note) * 100;
  const kind = Math.abs(cents) <= tolerance ? 'on' : cents > 0 ? 'sharp' : 'flat';
  return { kind, cents, octaves: folded.octaves };
}

/** Time the singer gets to move to the new note before it counts. */
const leadOf = (slot: Slot) => Math.min(slot.dur * 0.35, 0.45);
const TAIL_S = 0.08;
const BREAK_S = 0.15;
const SAME = 0.7;
const SHORTEST_S = 0.12;

/**
 * Judges the longest steady stretch of voice in the slot, so a late start or a
 * slide into the note doesn't count against the singer.
 */
export function scoreSlot(samples: Sample[], slot: Slot, tolerance: number): Result {
  const from = slot.at + leadOf(slot);
  const to = slot.at + slot.dur + TAIL_S;
  let best: Sample[] = [];
  let run: Sample[] = [];
  let mean = 0;

  for (const sample of samples) {
    if (sample.at < from || sample.at > to) continue;
    const last = run.at(-1);
    if (!last || sample.at - last.at > BREAK_S || Math.abs(sample.midi - mean) > SAME) {
      run = [];
      mean = sample.midi;
    }
    run.push(sample);
    mean += (sample.midi - mean) / run.length;
    if (run.at(-1)!.at - run[0].at >= (best.length ? best.at(-1)!.at - best[0].at : 0)) best = run;
  }

  if (!best.length || best.at(-1)!.at - best[0].at < SHORTEST_S) return MISSED;
  const sorted = best.map((s) => s.midi).sort((a, b) => a - b);
  return judgeCents(sorted[Math.floor(sorted.length / 2)], slot.note, tolerance);
}
