// Pitches are MIDI numbers: 69 is A4 (440 Hz) and each whole step of 1 is a
// semitone, so 0.01 is one cent.

export type NoteName = { letter: string; accidental: '' | '♯' | '♭'; octave: number };

const NAMES: [string, NoteName['accidental']][] = [
  ['C', ''],
  ['C', '♯'],
  ['D', ''],
  ['E', '♭'],
  ['E', ''],
  ['F', ''],
  ['F', '♯'],
  ['G', ''],
  ['A', '♭'],
  ['A', ''],
  ['B', '♭'],
  ['B', ''],
];

export const hzToMidi = (hz: number) => 69 + 12 * Math.log2(hz / 440);

export const midiToHz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

export function nameOf(note: number): NoteName {
  const [letter, accidental] = NAMES[((note % 12) + 12) % 12];
  return { letter, accidental, octave: Math.floor(note / 12) - 1 };
}

export function labelOf(note: number): string {
  const { letter, accidental, octave } = nameOf(note);
  return `${letter}${accidental}${octave}`;
}

/** Spelled out for screen readers, which often skip the ♯ and ♭ symbols. */
export function spokenNameOf(note: number): string {
  const { letter, accidental, octave } = nameOf(note);
  const word = accidental === '♯' ? ' sharp' : accidental === '♭' ? ' flat' : '';
  return `${letter}${word} ${octave}`;
}

export const isNatural = (note: number) => nameOf(note).accidental === '';
