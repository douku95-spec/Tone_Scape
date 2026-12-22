// The eight warm-ups and three routines. Each exercise is turned into a plan
// that fits the singer's range, two semitones inside both limits.
import { WARMUP_MARGIN } from '../music/range';
import type { Range } from '../music/scales';
import { emptyPlan, type ClipName, type Plan } from '../practice/plan';

export type ExerciseId = 'breathing' | 'humming' | 'trills' | 'sirens' | 'five' | 'vowels' | 'arpeggio' | 'cooldown';

export type Exercise = {
  id: ExerciseId;
  name: string;
  /** What the singer does. */
  what: string;
  /** One line on how it should feel. */
  feel: string;
  feedback: 'none' | 'shown' | 'scored';
};

export const EXERCISES: Record<ExerciseId, Exercise> = {
  breathing: {
    id: 'breathing',
    name: 'Breathing',
    what: 'Breathe in for 4 counts, hiss out for 8.',
    feel: 'Your waist widens as you breathe in. Shoulders stay down.',
    feedback: 'none',
  },
  humming: {
    id: 'humming',
    name: 'Humming',
    what: 'Hum one comfortable note.',
    feel: 'A gentle buzz on your lips and nose, with an easy jaw.',
    feedback: 'shown',
  },
  trills: {
    id: 'trills',
    name: 'Lip trills',
    what: 'Buzz your lips up and down five notes.',
    feel: 'Loose, floppy lips and a steady stream of air. No pushing.',
    feedback: 'shown',
  },
  sirens: {
    id: 'sirens',
    name: 'Sirens',
    what: 'Glide from low to high and back on “oo”.',
    feel: 'One smooth slide. Stay light at the top.',
    feedback: 'shown',
  },
  five: {
    id: 'five',
    name: 'Five-note scale',
    what: 'Sing 1-2-3-4-5-4-3-2-1 on “mah”.',
    feel: 'Open and relaxed, each note as easy as speaking.',
    feedback: 'scored',
  },
  vowels: {
    id: 'vowels',
    name: 'Vowel change',
    what: 'Hold one note through ee, eh, ah, oh, oo.',
    feel: 'Only your mouth shape changes. The note stays put.',
    feedback: 'scored',
  },
  arpeggio: {
    id: 'arpeggio',
    name: 'Arpeggio',
    what: 'Sing 1-3-5-8-5-3-1 on “nah”.',
    feel: 'Light hops. Think of the top note as forward, not up.',
    feedback: 'scored',
  },
  cooldown: {
    id: 'cooldown',
    name: 'Cool-down',
    what: 'Hum gently downwards.',
    feel: 'Soft and lazy, like a contented sigh.',
    feedback: 'shown',
  },
};

export type RoutineId = 'quick' | 'everyday' | 'full';

export type Routine = {
  id: RoutineId;
  name: string;
  minutes: number;
  /** Each exercise with the seconds it gets in this routine. */
  parts: [ExerciseId, number][];
};

export const ROUTINES: Routine[] = [
  {
    id: 'quick',
    name: 'Quick',
    minutes: 3,
    parts: [['humming', 50], ['trills', 50], ['five', 80]],
  },
  {
    id: 'everyday',
    name: 'Everyday',
    minutes: 7,
    parts: [['breathing', 55], ['humming', 60], ['trills', 60], ['sirens', 60], ['five', 105], ['vowels', 80]],
  },
  {
    id: 'full',
    name: 'Full',
    minutes: 12,
    parts: [['breathing', 80], ['humming', 90], ['trills', 90], ['sirens', 90], ['five', 120], ['vowels', 95], ['arpeggio', 95], ['cooldown', 60]],
  },
];

/** Length of each recorded example, matching the files in public/sounds/voice. */
export const CLIP_SECONDS: Record<ClipName, number> = { 'lip-trill': 4.5, siren: 5.8 };

const VOWELS = ['ee', 'eh', 'ah', 'oh', 'oo'];
const MOST_CLIMB = 6;

/** A pattern of semitones above the starting note, with smaller ones for narrow voices. */
function fitting(room: number, patterns: number[][]): number[] {
  return patterns.find((p) => Math.max(...p) <= room) ?? [0];
}

const FIVE = [[0, 2, 4, 5, 7, 5, 4, 2, 0], [0, 2, 4, 2, 0], [0, 2, 0]];
const ARPEGGIO = [[0, 4, 7, 12, 7, 4, 0], [0, 4, 7, 4, 0], [0, 4, 0], [0, 2, 0]];
const DOWNWARDS = [[7, 5, 4, 2, 0], [4, 2, 0], [2, 0]];

/**
 * Starting notes that rise a semitone at a time and come back down, without the
 * pattern leaving [low, high].
 */
function climb(low: number, high: number, pattern: number[], reps: number): number[] {
  const room = Math.max(0, high - low - Math.max(...pattern));
  const steps = Math.max(0, Math.min(room, MOST_CLIMB, Math.round((reps - 1) / 2)));
  // Start a little above the bottom when there is room to spare.
  const base = low + Math.floor((room - steps) / 3);
  const up = Array.from({ length: steps + 1 }, (_, i) => base + i);
  return [...up, ...up.slice(0, -1).reverse()];
}

export function planExercise(id: ExerciseId, range: Range, seconds: number): Plan {
  const low = range.low + WARMUP_MARGIN;
  const high = Math.max(low, range.high - WARMUP_MARGIN);
  const plan = emptyPlan();
  let at = 0;

  const say = (words: string, hint?: string, offset = 0) => plan.captions.push({ at: at + offset, words, hint });
  const tone = (note: number, dur: number, offset = 0) => plan.cues.push({ at: at + offset, dur, note });
  const clip = (name: ClipName) => plan.cues.push({ at: at + 0.3, dur: CLIP_SECONDS[name], clip: name });
  const sing = (note: number, offset: number, dur: number, more: { endNote?: number; label?: string } = {}) =>
    plan.slots.push({
      at: at + offset,
      dur,
      note,
      scored: EXERCISES[id].feedback === 'scored',
      ...(id === 'trills' && { trill: true }),
      ...more,
    });
  const next = (dur: number) => {
    at += dur;
    plan.marks.push(at);
  };
  /** How many repetitions of `length` seconds fit after the example. */
  const repsFor = (length: number) => Math.max(1, Math.round((seconds - at) / length));

  /** A pattern of notes: the starting note first, then the singer's turn. */
  const phrase = (start: number, pattern: number[], beat: number, words: string) => {
    say('Listen', 'Here’s your first note.');
    tone(start + pattern[0], 1);
    say(words, 'Follow the highlighted note.', 1.5);
    pattern.forEach((step, i) => sing(start + step, 1.5 + i * beat, i === pattern.length - 1 ? beat * 1.5 : beat));
    next(1.5 + (pattern.length + 0.5) * beat + 1.2);
  };

  /** The piano plays the pattern once as the example. */
  const playThrough = (start: number, pattern: number[]) => {
    say('Listen first', 'Here’s how it goes.');
    pattern.forEach((step, i) => tone(start + step, 0.55, 0.3 + i * 0.45));
    next(0.3 + pattern.length * 0.45 + 1);
  };

  switch (id) {
    case 'breathing': {
      say('Get comfortable', 'In for 4 counts, hiss out for 8.');
      next(4);
      const rounds = repsFor(13);
      for (let round = 0; round < rounds; round++) {
        for (let i = 0; i < 4; i++) say('Breathe in', String(i + 1), i);
        for (let i = 0; i < 8; i++) say('Hiss out', String(i + 1), 4 + i);
        say('Rest', 'Let the air fall back in.', 12);
        next(13);
      }
      break;
    }

    case 'humming': {
      const note = low + Math.floor((high - low) * 0.3);
      say('Listen first', 'This is your note.');
      tone(note, 1.6, 0.3);
      next(2.6);
      const holds = repsFor(11);
      for (let i = 0; i < holds; i++) {
        say('Listen', 'Breathe in easily.');
        tone(note, 1.1);
        say('Hum', 'Hold it gently, lips closed.', 1.5);
        sing(note, 1.5, 8);
        next(11);
      }
      break;
    }

    case 'trills': {
      const pattern = fitting(high - low, FIVE);
      say('Listen first', 'A lip trill sounds like this.');
      clip('lip-trill');
      next(CLIP_SECONDS['lip-trill'] + 1);
      for (const start of climb(low, high, pattern, repsFor(1.5 + (pattern.length + 0.5) * 0.7 + 1.2))) {
        phrase(start, pattern, 0.7, 'Trill');
      }
      break;
    }

    case 'sirens': {
      say('Listen first', 'A siren sounds like this.');
      clip('siren');
      next(CLIP_SECONDS.siren + 1);
      const rounds = repsFor(8.7);
      for (let i = 0; i < rounds; i++) {
        // The first two glides are smaller, to ease in.
        const top = i < 2 && rounds > 2 ? Math.min(high, low + 7) : high;
        say('Listen', 'Start down here.');
        tone(low, 0.8);
        say('Glide on “oo”', 'Slide up, then slide back.', 1.2);
        sing(low, 1.2, 3, { endNote: top });
        sing(top, 4.2, 3, { endNote: low });
        next(8.7);
      }
      break;
    }

    case 'five': {
      const pattern = fitting(high - low, FIVE);
      const keys = climb(low, high, pattern, repsFor(1.5 + (pattern.length + 0.5) * 0.75 + 1.2));
      playThrough(keys[0], pattern);
      for (const start of keys) phrase(start, pattern, 0.75, 'Sing “mah”');
      break;
    }

    case 'vowels': {
      const notes = climb(low, high, [0], repsFor(10.7));
      say('Listen first', 'One note, five vowels.');
      tone(notes[0], 1.6, 0.3);
      next(2.6);
      for (const note of notes) {
        say('Listen', 'Here’s your note.');
        tone(note, 1);
        say('Sing', 'Change the vowel, keep the note.', 1.5);
        VOWELS.forEach((label, i) => sing(note, 1.5 + i * 1.6, 1.6, { label }));
        next(10.7);
      }
      break;
    }

    case 'arpeggio': {
      const pattern = fitting(high - low, ARPEGGIO);
      const keys = climb(low, high, pattern, repsFor(1.5 + (pattern.length + 0.5) * 0.75 + 1.2));
      playThrough(keys[0], pattern);
      for (const start of keys) phrase(start, pattern, 0.75, 'Sing “nah”');
      break;
    }

    case 'cooldown': {
      const pattern = fitting(high - low, DOWNWARDS);
      const room = Math.max(0, high - low - Math.max(...pattern));
      const reps = Math.max(1, Math.round((seconds - 4) / 9));
      const steps = Math.min(room, reps - 1);
      const base = low + Math.floor((room - steps) / 3);
      playThrough(base + steps, pattern);
      // Each time a semitone lower.
      for (let i = steps; i >= 0; i--) phrase(base + i, pattern, 1.1, 'Hum');
      break;
    }
  }

  plan.length = at;
  plan.marks.pop();
  return plan;
}

export const secondsOf = (routine: Routine, range: Range) =>
  routine.parts.reduce((sum, [id, seconds]) => sum + planExercise(id, range, seconds).length, 0);
