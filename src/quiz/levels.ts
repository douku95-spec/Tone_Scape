// The ten quiz levels and the rules of a round.
import type { Range } from '../music/scales';

export type Level = {
  number: number;
  /** Pitch classes in play, 0 for C. */
  notes: number[];
  octaves: 1 | 2;
  /** When the known C is played. */
  reference: 'every' | 'third' | 'once' | 'never';
  sing: boolean;
  summary: string;
};

const WHITE = [0, 2, 4, 5, 7, 9, 11];
const ALL = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

export const LEVELS: Level[] = [
  { number: 1, notes: [0, 4, 7], octaves: 1, reference: 'every', sing: false, summary: 'C, E and G' },
  { number: 2, notes: [0, 2, 4, 5, 7], octaves: 1, reference: 'every', sing: false, summary: 'C to G' },
  { number: 3, notes: WHITE, octaves: 1, reference: 'every', sing: false, summary: 'All 7 white keys' },
  { number: 4, notes: WHITE, octaves: 1, reference: 'third', sing: false, summary: 'White keys, less help' },
  { number: 5, notes: WHITE, octaves: 1, reference: 'third', sing: true, summary: 'Now sing them back' },
  { number: 6, notes: [...WHITE, 6, 10], octaves: 1, reference: 'third', sing: true, summary: 'Adds F♯ and B♭' },
  { number: 7, notes: ALL, octaves: 1, reference: 'third', sing: true, summary: 'All 12 notes' },
  { number: 8, notes: ALL, octaves: 1, reference: 'once', sing: true, summary: 'One C at the start' },
  { number: 9, notes: ALL, octaves: 2, reference: 'once', sing: true, summary: 'Two octaves' },
  { number: 10, notes: ALL, octaves: 2, reference: 'never', sing: true, summary: 'No C at all' },
];

export const QUESTIONS = 10;
export const TO_PASS = 8;
export const TAP_POINTS = 10;
export const SING_POINTS = 5;
/** How long a sung answer must be held on pitch. */
export const SING_HOLD_S = 1;

export type Question = { note: number; withReference: boolean };

const needsReference = (level: Level, i: number) =>
  level.reference === 'every' || (level.reference === 'third' && i % 3 === 0) || (level.reference === 'once' && i === 0);

/**
 * The lowest C of the octaves the quiz plays, chosen so the notes sit as close
 * to the singer's own voice as they can.
 */
export function quizBase(range: Range, octaves: 1 | 2): number {
  const centre = (range.low + range.high) / 2;
  const middle = octaves === 1 ? 5.5 : 11.5;
  const candidates = [36, 48, 60, 72].slice(0, octaves === 1 ? 4 : 3);
  return candidates.reduce((best, c) => (Math.abs(c + middle - centre) < Math.abs(best + middle - centre) ? c : best));
}

/**
 * Whether some octave of this note is inside the voice. A very narrow range
 * misses a few note names, and those are never asked to be sung.
 */
export const fitsVoice = (note: number, range: Range) =>
  range.low + ((((note - range.low) % 12) + 12) % 12) <= range.high;

/** The reference C for a round. */
export const referenceFor = (level: Level, range: Range) => quizBase(range, level.octaves);

/** Ten questions, never the same note name twice running. */
export function makeRound(level: Level, range: Range, random: () => number = Math.random): Question[] {
  const base = quizBase(range, level.octaves);
  const pool = Array.from({ length: level.octaves }, (_, o) => level.notes.map((n) => base + o * 12 + n)).flat();
  const questions: Question[] = [];
  let last = -1;
  for (let i = 0; i < QUESTIONS; i++) {
    const choices = pool.filter((n) => n % 12 !== last);
    const note = choices[Math.min(choices.length - 1, Math.floor(random() * choices.length))];
    last = note % 12;
    questions.push({ note, withReference: needsReference(level, i) });
  }
  return questions;
}
