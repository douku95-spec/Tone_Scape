import { describe, expect, it } from 'vitest';
import { NARROWEST, PRESETS, WARMUP_MARGIN } from '../music/range';
import { EXERCISES, planExercise, ROUTINES, secondsOf, type ExerciseId } from './exercises';
import { partAt, planRoutine } from './routine';

const ranges = [
  PRESETS.low,
  PRESETS.high,
  { low: 48, high: 48 + NARROWEST },
  { low: 50, high: 62 },
  { low: 36, high: 84 },
];

describe('warm-ups', () => {
  it('stay two semitones inside the range, in every sung and played note', () => {
    for (const range of ranges) {
      for (const id of Object.keys(EXERCISES) as ExerciseId[]) {
        const plan = planExercise(id, range, 90);
        const notes = [
          ...plan.slots.flatMap((s) => [s.note, s.endNote ?? s.note]),
          ...plan.cues.flatMap((c) => (c.note === undefined ? [] : [c.note])),
        ];
        for (const note of notes) {
          expect(note, `${id} in ${range.low}-${range.high}`).toBeGreaterThanOrEqual(range.low + WARMUP_MARGIN);
          expect(note, `${id} in ${range.low}-${range.high}`).toBeLessThanOrEqual(range.high - WARMUP_MARGIN);
        }
      }
    }
  });

  it('score only the three scored exercises', () => {
    for (const id of Object.keys(EXERCISES) as ExerciseId[]) {
      const plan = planExercise(id, PRESETS.low, 90);
      const scored = id === 'five' || id === 'vowels' || id === 'arpeggio';
      expect(plan.slots.every((s) => s.scored === scored), id).toBe(true);
      expect(plan.slots.length === 0, id).toBe(id === 'breathing');
    }
  });

  it('climb a semitone at a time and come back down', () => {
    const plan = planExercise('five', PRESETS.low, 105);
    // Every ninth note starts a new key.
    const starts = plan.slots.filter((_, i) => i % 9 === 0).map((s) => s.note);
    expect(starts.length).toBeGreaterThan(3);
    starts.slice(1).forEach((note, i) => expect(Math.abs(note - starts[i])).toBe(1));
    expect(starts.at(-1)).toBe(starts[0]);
  });

  it('never sing over the app’s own sound', () => {
    for (const range of ranges) {
      for (const id of Object.keys(EXERCISES) as ExerciseId[]) {
        const plan = planExercise(id, range, 90);
        for (const slot of plan.slots) {
          // A piano cue may ring at most as far as the start of the singer's note.
          const clash = plan.cues.filter((c) => c.at < slot.at + slot.dur && c.at + c.dur > slot.at + 0.01);
          expect(clash, `${id} at ${slot.at.toFixed(1)}`).toEqual([]);
        }
      }
    }
  });
});

describe('routines', () => {
  it('take about as long as they say', () => {
    for (const routine of ROUTINES) {
      for (const range of [PRESETS.low, PRESETS.high]) {
        const minutes = planRoutine(routine, range).plan.length / 60;
        expect(minutes, routine.name).toBeGreaterThan(routine.minutes * 0.85);
        expect(minutes, routine.name).toBeLessThan(routine.minutes * 1.2);
        expect(secondsOf(routine, range)).toBeGreaterThan(0);
      }
    }
  });

  it('are in order, with each moment belonging to one exercise', () => {
    const routine = ROUTINES[1];
    const { plan, parts } = planRoutine(routine, PRESETS.low);
    expect(parts.map((p) => p.id)).toEqual(routine.parts.map(([id]) => id));
    expect(plan.marks).toEqual([...plan.marks].sort((a, b) => a - b));
    expect(plan.slots.map((s) => s.at)).toEqual(plan.slots.map((s) => s.at).sort((a, b) => a - b));
    parts.forEach((part, i) => {
      expect(partAt(parts, part.from)).toBe(i);
      expect(partAt(parts, part.to - 0.01)).toBe(i);
    });
  });
});
