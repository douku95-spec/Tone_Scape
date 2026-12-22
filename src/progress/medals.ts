// The eleven medals. Each reads one number from progress and compares it with
// its thresholds.
import { SCALE_PASS, type Progress } from './model';
import { streaks } from './streak';

export type Medal = {
  id: string;
  name: string;
  task: string;
  /** Bronze, silver, gold. A single medal has one. */
  goals: number[];
  goalLabels: string[];
  value: (p: Progress) => number;
  /** How the singer's progress so far reads on the shelf. */
  progress: (value: number) => string;
};

export const TIER_NAMES = ['Bronze', 'Silver', 'Gold'];

const count = (n: number, thing: string) => `${n} ${thing}${n === 1 ? '' : 's'}`;
const seconds = (n: number) => (n ? `Best hold: ${(Math.floor(n * 10) / 10).toFixed(1)} s` : 'No hold yet');
const outOf = (n: number) => (n ? `Best: ${n} of 15` : 'Not sung solo yet');

export const MEDALS: Medal[] = [
  {
    id: 'first-note',
    name: 'First Note',
    task: 'Hold any note on pitch for 2 seconds',
    goals: [2],
    goalLabels: ['2 s'],
    value: (p) => p.stats.bestHold,
    progress: seconds,
  },
  {
    id: 'steady-voice',
    name: 'Steady Voice',
    task: 'Hold one note on pitch',
    goals: [4, 7, 10],
    goalLabels: ['4 s', '7 s', '10 s'],
    value: (p) => p.stats.bestHold,
    progress: seconds,
  },
  {
    id: 'major-scale',
    name: 'Major Scale',
    task: 'Sing it solo, notes on pitch out of 15',
    goals: [10, 12, 14],
    goalLabels: ['10', '12', '14'],
    value: (p) => p.stats.scaleBest.ionian ?? 0,
    progress: outOf,
  },
  {
    id: 'minor-scale',
    name: 'Minor Scale',
    task: 'Sing it solo, notes on pitch out of 15',
    goals: [10, 12, 14],
    goalLabels: ['10', '12', '14'],
    value: (p) => p.stats.scaleBest.aeolian ?? 0,
    progress: outOf,
  },
  {
    id: 'mode-explorer',
    name: 'Mode Explorer',
    task: `Sing different modes solo with at least ${SCALE_PASS} of 15 on pitch`,
    goals: [3, 5, 7],
    goalLabels: ['3 modes', '5 modes', '7 modes'],
    value: (p) => Object.values(p.stats.scaleBest).filter((score) => score >= SCALE_PASS).length,
    progress: (n) => count(n, 'mode'),
  },
  {
    id: 'key-traveller',
    name: 'Key Traveller',
    task: `Sing the major scale solo in different keys, ${SCALE_PASS} of 15 or better`,
    goals: [2, 4, 6],
    goalLabels: ['2 keys', '4 keys', '6 keys'],
    value: (p) => p.stats.majorKeys.length,
    progress: (n) => count(n, 'key'),
  },
  {
    id: 'warmed-up',
    name: 'Warmed Up',
    task: 'Finish warm-up routines',
    goals: [1, 10, 30],
    goalLabels: ['1', '10', '30'],
    value: (p) => p.stats.routines,
    progress: (n) => count(n, 'routine'),
  },
  {
    id: 'daily-singer',
    name: 'Daily Singer',
    task: 'Practise on days in a row',
    goals: [3, 7, 30],
    goalLabels: ['3 days', '7 days', '30 days'],
    value: (p) => streaks(p.stats.days, p.stats.days.at(-1) ?? '1970-01-01').longest,
    progress: (n) => `Longest run: ${count(n, 'day')}`,
  },
  {
    id: 'good-ear',
    name: 'Good Ear',
    task: 'Pass quiz levels',
    goals: [3, 7, 10],
    goalLabels: ['Level 3', 'Level 7', 'Level 10'],
    value: (p) => p.stats.quizPassed,
    progress: (n) => (n ? `Passed level ${n}` : 'No level passed yet'),
  },
  {
    id: 'perfect-round',
    name: 'Perfect Round',
    task: 'Name 10 of 10 notes in one round',
    goals: [1, 4, 8],
    goalLabels: ['Any level', 'Level 4+', 'Level 8+'],
    value: (p) => p.stats.perfect,
    progress: (n) => (n ? `Best: level ${n}` : 'No perfect round yet'),
  },
  {
    id: 'sing-it-back',
    name: 'Sing It Back',
    task: 'Sing quiz answers on pitch',
    goals: [10, 50, 100],
    goalLabels: ['10 notes', '50 notes', '100 notes'],
    value: (p) => p.stats.sungBack,
    progress: (n) => count(n, 'note'),
  },
];

/** How many of a medal's goals are met. */
export const tierFor = (medal: Medal, p: Progress) => medal.goals.filter((goal) => medal.value(p) >= goal).length;

export type Award = { medal: Medal; tier: number };

/** Adds any newly earned tiers. Tiers already awarded are never taken away. */
export function award(p: Progress): { progress: Progress; awards: Award[] } {
  const awards: Award[] = [];
  const medals = { ...p.medals };
  for (const medal of MEDALS) {
    const tier = tierFor(medal, p);
    if (tier > (medals[medal.id] ?? 0)) {
      medals[medal.id] = tier;
      awards.push({ medal, tier });
    }
  }
  return awards.length ? { progress: { ...p, medals }, awards } : { progress: p, awards };
}
