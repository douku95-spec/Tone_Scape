import type { Rung } from '../ui/PitchGuide';
import type { Practice } from './ScalesScreen';

export const titleOf = ({ mode, key }: Practice) =>
  `${key.name} ${mode.aka === 'major' ? 'major' : mode.aka === 'natural minor' ? 'minor' : mode.name}`;

/** One line of the ladder for each note of the scale. */
export const rungsOf = ({ steps }: Practice): Rung[] =>
  steps.slice(0, (steps.length + 1) / 2).map((s) => ({ note: s.note, name: s.name, step: s.degree }));
