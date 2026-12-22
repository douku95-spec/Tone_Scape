// The major scale, natural minor and the seven modes, with their spelling and
// the keys that fit a voice. Pitches are MIDI numbers, as in pitch/notes.

export type ModeId = 'ionian' | 'aeolian' | 'mixolydian' | 'dorian' | 'lydian' | 'phrygian' | 'locrian';

export type Mode = {
  id: ModeId;
  name: string;
  aka?: string;
  /** Semitones above the first note for steps 1 to 7. */
  steps: number[];
  /** The scale a singer already knows that this one is a change to. */
  parent: 'ionian' | 'aeolian' | null;
  change: string;
};

/** In the order they are taught. */
export const MODES: Mode[] = [
  { id: 'ionian', name: 'Ionian', aka: 'major', steps: [0, 2, 4, 5, 7, 9, 11], parent: null, change: 'The starting point' },
  { id: 'aeolian', name: 'Aeolian', aka: 'natural minor', steps: [0, 2, 3, 5, 7, 8, 10], parent: 'ionian', change: 'Major with a lower 3rd, 6th and 7th' },
  { id: 'mixolydian', name: 'Mixolydian', steps: [0, 2, 4, 5, 7, 9, 10], parent: 'ionian', change: 'Major with a lower 7th' },
  { id: 'dorian', name: 'Dorian', steps: [0, 2, 3, 5, 7, 9, 10], parent: 'aeolian', change: 'Minor with a higher 6th' },
  { id: 'lydian', name: 'Lydian', steps: [0, 2, 4, 6, 7, 9, 11], parent: 'ionian', change: 'Major with a higher 4th' },
  { id: 'phrygian', name: 'Phrygian', steps: [0, 1, 3, 5, 7, 8, 10], parent: 'aeolian', change: 'Minor with a lower 2nd' },
  { id: 'locrian', name: 'Locrian', steps: [0, 1, 3, 5, 6, 8, 10], parent: 'aeolian', change: 'Minor with a lower 2nd and 5th' },
];

export const modeById = (id: ModeId) => MODES.find((m) => m.id === id)!;

export type Range = { low: number; high: number };

export type Key = {
  /** Pitch class of the first note, 0 for C. */
  pc: number;
  /** The first note, placed inside the singer's range. */
  tonic: number;
  /** False when only the first five notes fit. */
  full: boolean;
  name: string;
};

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const NATURALS = [0, 2, 4, 5, 7, 9, 11];
const mod = (n: number, m: number) => ((n % m) + m) % m;
/** -2 to 2 for a double flat to a double sharp. */
const signed = (semitones: number) => mod(semitones + 6, 12) - 6;
const ACCIDENTAL: Record<number, string> = { [-2]: '♭♭', [-1]: '♭', 0: '', 1: '♯', 2: '♯♯' };

/**
 * Names for steps 1 to 7 with one letter each, starting from whichever spelling
 * of the first note needs the fewest sharps and flats, or from `letter`.
 */
export function spell(mode: Mode, pc: number, letter?: string): string[] {
  let best: { cost: number; names: string[] } | null = null;
  for (let first = 0; first < 7; first++) {
    const offset = signed(pc - NATURALS[first]);
    if (Math.abs(offset) > 1 || (letter && LETTERS[first] !== letter)) continue;
    let cost = 0;
    const names = mode.steps.map((step, i) => {
      const letter = (first + i) % 7;
      const accidental = signed(pc + step - NATURALS[letter]);
      cost += Math.abs(accidental) > 1 ? 100 : Math.abs(accidental);
      return LETTERS[letter] + ACCIDENTAL[accidental];
    });
    // On a tie, such as F♯ and G♭, take the flat.
    cost += offset > 0 ? 0.5 : 0;
    if (!best || cost < best.cost) best = { cost, names };
  }
  return best!.names;
}

/** Movable do: "do" is the first note, and changed steps change their vowel. */
export function solfegeOf(mode: Mode, degree: number): string {
  const step = (degree - 1) % 7;
  const major = MODES[0].steps[step];
  const change = mode.steps[step] - major;
  if (change < 0) return ['do', 'ra', 'me', 'fa', 'se', 'le', 'te'][step];
  if (change > 0) return ['di', 'ri', 'mi', 'fi', 'si', 'li', 'ti'][step];
  return ['do', 're', 'mi', 'fa', 'sol', 'la', 'ti'][step];
}

/** Of the octaves where `notes` semitones from the first note fit, the middle one. */
function place(pc: number, notes: number, range: Range): number | null {
  const centre = (range.low + range.high - notes) / 2;
  let best: number | null = null;
  for (let tonic = range.low + mod(pc - range.low, 12); tonic + notes <= range.high; tonic += 12) {
    if (best === null || Math.abs(tonic - centre) < Math.abs(best - centre)) best = tonic;
  }
  return best;
}

/** The key starting on `pc`, or null when even five notes don't fit. */
export function keyFor(mode: Mode, pc: number, range: Range): Key | null {
  const octave = place(pc, 12, range);
  const tonic = octave ?? place(pc, mode.steps[4], range);
  return tonic === null ? null : { pc, tonic, full: octave !== null, name: spell(mode, pc)[0] };
}

export const keysFor = (mode: Mode, range: Range): Key[] =>
  Array.from({ length: 12 }, (_, pc) => keyFor(mode, pc, range)).filter((key) => key !== null);

/** C when a whole octave of it fits, otherwise the key nearest the middle of the voice. */
export function defaultKey(mode: Mode, range: Range): Key | null {
  const keys = keysFor(mode, range);
  const c = keys.find((key) => key.pc === 0 && key.full);
  const middle = (range.low + range.high) / 2;
  const fromMiddle = (key: Key) => Math.abs(key.tonic + 6 - middle);
  const full = keys.filter((key) => key.full).sort((a, b) => fromMiddle(a) - fromMiddle(b));
  return c ?? full[0] ?? keys[0] ?? null;
}

export type NoteStyle = 'letters' | 'solfege';

export type Step = {
  note: number;
  /** 1 to 8, the step number shown beside the note. */
  degree: number;
  name: string;
};

/** The notes of one scale from the first upwards. */
export function ascend(mode: Mode, key: Key, style: NoteStyle): Step[] {
  // Keep the key's own letter, so a mode and its parent line up side by side.
  const names = spell(mode, key.pc, key.name[0]);
  const top = key.full ? 8 : 5;
  return Array.from({ length: top }, (_, i) => ({
    note: key.tonic + (i === 7 ? 12 : mode.steps[i]),
    degree: i + 1,
    name: style === 'solfege' ? solfegeOf(mode, i + 1) : names[i % 7],
  }));
}

/** Up and down again: 15 notes for a whole octave, 9 for five notes. */
export function upAndDown(mode: Mode, key: Key, style: NoteStyle): Step[] {
  const up = ascend(mode, key, style);
  return [...up, ...up.slice(0, -1).reverse()];
}

/** Which step numbers differ between a mode and its parent. */
export function differences(mode: Mode): Set<number> {
  if (!mode.parent) return new Set();
  const parent = modeById(mode.parent);
  return new Set(mode.steps.flatMap((step, i) => (step === parent.steps[i] ? [] : [i + 1])));
}
