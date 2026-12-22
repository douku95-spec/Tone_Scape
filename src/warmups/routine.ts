// Joins a routine's exercises into one plan, with a breather between each.
import type { Range } from '../music/scales';
import { emptyPlan, type Plan } from '../practice/plan';
import { EXERCISES, planExercise, type ExerciseId, type Routine } from './exercises';

export type Part = { id: ExerciseId; from: number; to: number };

const BREATHER_S = 2.5;

export function planRoutine(routine: Routine, range: Range): { plan: Plan; parts: Part[] } {
  const plan = emptyPlan();
  plan.marks = [];
  const parts: Part[] = [];
  let at = 0;

  routine.parts.forEach(([id, seconds], i) => {
    const piece = planExercise(id, range, seconds);
    const later = <T extends { at: number }>(things: T[]) => things.map((t) => ({ ...t, at: t.at + at }));
    plan.cues.push(...later(piece.cues));
    plan.slots.push(...later(piece.slots));
    plan.captions.push(...later(piece.captions));
    plan.marks.push(...piece.marks.map((m) => m + at));
    parts.push({ id, from: at, to: at + piece.length });
    at += piece.length;

    const next = routine.parts[i + 1];
    if (next) {
      plan.captions.push({ at, words: 'Nice and easy', hint: `Next: ${EXERCISES[next[0]].name.toLowerCase()}.` });
      at += BREATHER_S;
    }
  });

  plan.length = at;
  return { plan, parts };
}

/** The exercise playing at `position`, counting the breather as the one before. */
export const partAt = (parts: Part[], position: number) =>
  Math.max(0, parts.findLastIndex((part) => part.from <= position));
