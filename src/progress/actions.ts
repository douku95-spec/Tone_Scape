// Each thing a singer can achieve, as a change to their progress.
import type { ModeId } from '../music/scales';
import { QUESTIONS, TO_PASS } from '../quiz/levels';
import { FULL_SCALE, SCALE_PASS, type Progress, type Stats } from './model';

const stats = (p: Progress, change: Partial<Stats>): Progress => ({ ...p, stats: { ...p.stats, ...change } });

const practised = (p: Progress, day: string) =>
  p.stats.days.includes(day) ? p : stats(p, { days: [...p.stats.days, day].sort() });

export const held = (p: Progress, seconds: number) =>
  seconds > p.stats.bestHold ? stats(p, { bestHold: seconds }) : p;

/** A finished solo. Only whole octaves, scored out of 15, count towards medals. */
export function soloSung(p: Progress, mode: ModeId, pc: number, score: number, total: number, day: string): Progress {
  if (total !== FULL_SCALE) return practised(p, day);
  const majorKeys =
    mode === 'ionian' && score >= SCALE_PASS && !p.stats.majorKeys.includes(pc)
      ? [...p.stats.majorKeys, pc]
      : p.stats.majorKeys;
  const scaleBest = { ...p.stats.scaleBest, [mode]: Math.max(score, p.stats.scaleBest[mode] ?? 0) };
  return practised(stats(p, { scaleBest, majorKeys }), day);
}

export const scalePractised = practised;

export const routineFinished = (p: Progress, day: string) =>
  practised(stats(p, { routines: p.stats.routines + 1 }), day);

export function roundFinished(p: Progress, level: number, correct: number, points: number, day: string): Progress {
  const best = p.stats.quizBest[level];
  return practised(
    stats(p, {
      quizPassed: correct >= TO_PASS ? Math.max(level, p.stats.quizPassed) : p.stats.quizPassed,
      perfect: correct === QUESTIONS ? Math.max(level, p.stats.perfect) : p.stats.perfect,
      quizBest: {
        ...p.stats.quizBest,
        [level]: { correct: Math.max(correct, best?.correct ?? 0), points: Math.max(points, best?.points ?? 0) },
      },
    }),
    day,
  );
}

export const sungBack = (p: Progress) => stats(p, { sungBack: p.stats.sungBack + 1 });
