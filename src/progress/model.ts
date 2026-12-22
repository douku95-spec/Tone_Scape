// What is kept on the device, and the ways it can change. No browser code here.
import { MODES, type ModeId } from '../music/scales';
import type { VoiceRange } from '../music/range';
import type { NoteStyle } from '../music/scales';
import type { Tolerance } from '../pitch/judge';

export type Speed = 'slow' | 'medium' | 'fast';

export type Settings = {
  tolerance: Tolerance;
  noteNames: NoteStyle;
  speed: Speed;
  headphones: boolean;
};

export type Stats = {
  /** Longest time one note was held on pitch, in seconds. */
  bestHold: number;
  /** Best solo of each scale, notes on pitch out of 15. */
  scaleBest: Partial<Record<ModeId, number>>;
  /** Pitch classes of the major keys sung solo well enough to count. */
  majorKeys: number[];
  routines: number;
  /** Days with a finished routine, scale or quiz round, as YYYY-MM-DD. */
  days: string[];
  /** Highest quiz level passed. */
  quizPassed: number;
  quizBest: Record<string, { correct: number; points: number }>;
  /** Highest level with all ten named, or 0. */
  perfect: number;
  sungBack: number;
};

export type Progress = {
  version: 1;
  range: VoiceRange | null;
  settings: Settings;
  seen: { caution: boolean; install: boolean };
  stats: Stats;
  /** Highest tier awarded of each medal: 1 bronze, 2 silver, 3 gold. */
  medals: Record<string, number>;
};

/** A scale counts towards Mode Explorer and Key Traveller from this score. */
export const SCALE_PASS = 10;
export const FULL_SCALE = 15;

export const freshProgress = (): Progress => ({
  version: 1,
  range: null,
  settings: { tolerance: 'relaxed', noteNames: 'letters', speed: 'slow', headphones: false },
  seen: { caution: false, install: false },
  stats: {
    bestHold: 0,
    scaleBest: {},
    majorKeys: [],
    routines: 0,
    days: [],
    quizPassed: 0,
    quizBest: {},
    perfect: 0,
    sungBack: 0,
  },
  medals: {},
});

const record = (value: unknown): Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
const numberIn = (value: unknown, low: number, high: number, fallback = low) =>
  typeof value === 'number' && Number.isFinite(value) ? Math.min(high, Math.max(low, value)) : fallback;
const oneOf = <T extends string>(value: unknown, options: readonly T[], fallback: T) =>
  options.includes(value as T) ? (value as T) : fallback;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Rebuilds progress from stored or restored data, dropping anything that doesn't fit. */
export function sanitize(data: unknown): Progress {
  const fresh = freshProgress();
  const root = record(data);
  const settings = record(root.settings);
  const seen = record(root.seen);
  const stats = record(root.stats);
  const range = record(root.range);

  const low = numberIn(range.low, 24, 96, NaN);
  const high = numberIn(range.high, 24, 96, NaN);

  const scaleBest: Stats['scaleBest'] = {};
  for (const mode of MODES) {
    const score = record(stats.scaleBest)[mode.id];
    if (typeof score === 'number') scaleBest[mode.id] = Math.round(numberIn(score, 0, FULL_SCALE));
  }

  const quizBest: Stats['quizBest'] = {};
  for (let level = 1; level <= 10; level++) {
    const best = record(record(stats.quizBest)[level]);
    if (typeof best.correct === 'number') {
      quizBest[level] = { correct: numberIn(best.correct, 0, 10), points: numberIn(best.points, 0, 1000) };
    }
  }

  const medals: Progress['medals'] = {};
  for (const [id, tier] of Object.entries(record(root.medals))) {
    if (/^[a-z-]{1,32}$/.test(id)) medals[id] = Math.round(numberIn(tier, 0, 3));
  }

  return {
    version: 1,
    range:
      Number.isNaN(low) || Number.isNaN(high) || high <= low
        ? null
        : { low: Math.round(low), high: Math.round(high), source: oneOf(range.source, ['check', 'low', 'high'], 'check') },
    settings: {
      tolerance: oneOf(settings.tolerance, ['relaxed', 'standard', 'strict'], fresh.settings.tolerance),
      noteNames: oneOf(settings.noteNames, ['letters', 'solfege'], fresh.settings.noteNames),
      speed: oneOf(settings.speed, ['slow', 'medium', 'fast'], fresh.settings.speed),
      headphones: settings.headphones === true,
    },
    seen: { caution: seen.caution === true, install: seen.install === true },
    stats: {
      bestHold: numberIn(stats.bestHold, 0, 3600),
      scaleBest,
      majorKeys: Array.isArray(stats.majorKeys)
        ? [...new Set(stats.majorKeys.filter((pc) => Number.isInteger(pc) && pc >= 0 && pc < 12))]
        : [],
      routines: Math.round(numberIn(stats.routines, 0, 1e6)),
      days: Array.isArray(stats.days)
        ? [...new Set(stats.days.filter((d): d is string => typeof d === 'string' && DAY.test(d)))].sort()
        : [],
      quizPassed: Math.round(numberIn(stats.quizPassed, 0, 10)),
      quizBest,
      perfect: Math.round(numberIn(stats.perfect, 0, 10)),
      sungBack: Math.round(numberIn(stats.sungBack, 0, 1e7)),
    },
    medals,
  };
}

/**
 * Combines a restored backup with what is on the device, keeping the better of
 * each, so restoring can never lose a medal. Settings and range come from the
 * backup.
 */
export function merge(current: Progress, backup: Progress): Progress {
  const a = current.stats;
  const b = backup.stats;

  const scaleBest = { ...a.scaleBest };
  for (const [id, score] of Object.entries(b.scaleBest) as [ModeId, number][]) {
    scaleBest[id] = Math.max(score, scaleBest[id] ?? 0);
  }
  const quizBest = { ...a.quizBest };
  for (const [level, best] of Object.entries(b.quizBest)) {
    const mine = quizBest[level];
    quizBest[level] = {
      correct: Math.max(best.correct, mine?.correct ?? 0),
      points: Math.max(best.points, mine?.points ?? 0),
    };
  }
  const medals = { ...current.medals };
  for (const [id, tier] of Object.entries(backup.medals)) medals[id] = Math.max(tier, medals[id] ?? 0);

  return {
    version: 1,
    range: backup.range ?? current.range,
    settings: backup.settings,
    seen: {
      caution: current.seen.caution || backup.seen.caution,
      install: current.seen.install || backup.seen.install,
    },
    stats: {
      bestHold: Math.max(a.bestHold, b.bestHold),
      scaleBest,
      majorKeys: [...new Set([...a.majorKeys, ...b.majorKeys])],
      // Both may count the same routines, so take the larger rather than the sum.
      routines: Math.max(a.routines, b.routines),
      days: [...new Set([...a.days, ...b.days])].sort(),
      quizPassed: Math.max(a.quizPassed, b.quizPassed),
      quizBest,
      perfect: Math.max(a.perfect, b.perfect),
      sungBack: Math.max(a.sungBack, b.sungBack),
    },
    medals,
  };
}
