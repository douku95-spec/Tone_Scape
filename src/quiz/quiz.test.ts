import { describe, expect, it } from 'vitest';
import { PRESETS } from '../music/range';
import { fitsVoice, LEVELS, makeRound, QUESTIONS, quizBase, referenceFor } from './levels';

/** Repeatable numbers between 0 and 1. */
function dice(seed = 7) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

describe('quiz levels', () => {
  it('get harder in the order the plan sets out', () => {
    expect(LEVELS.map((l) => l.notes.length)).toEqual([3, 5, 7, 7, 7, 9, 12, 12, 12, 12]);
    expect(LEVELS.map((l) => l.reference)).toEqual(['every', 'every', 'every', 'third', 'third', 'third', 'third', 'once', 'once', 'never']);
    expect(LEVELS.map((l) => l.sing)).toEqual([false, false, false, false, true, true, true, true, true, true]);
    expect(LEVELS.map((l) => l.octaves)).toEqual([1, 1, 1, 1, 1, 1, 1, 1, 2, 2]);
  });

  it('asks ten questions from the level, never the same name twice running', () => {
    for (const level of LEVELS) {
      const round = makeRound(level, PRESETS.low, dice(level.number));
      expect(round).toHaveLength(QUESTIONS);
      round.forEach((q, i) => {
        expect(level.notes).toContain(q.note % 12);
        if (i) expect(q.note % 12).not.toBe(round[i - 1].note % 12);
      });
    }
  });

  it('plays C as often as the level promises', () => {
    const played = (n: number) => makeRound(LEVELS[n - 1], PRESETS.low, dice()).filter((q) => q.withReference).length;
    expect(played(1)).toBe(10);
    expect(played(4)).toBe(4);
    expect(played(8)).toBe(1);
    expect(played(10)).toBe(0);
  });

  it('only asks for notes to be sung that the voice has', () => {
    const narrow = { low: 48, high: 55 }; // C3 to G3
    const fitting = Array.from({ length: 12 }, (_, pc) => pc).filter((pc) => fitsVoice(60 + pc, narrow));
    expect(fitting).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    for (let pc = 0; pc < 12; pc++) expect(fitsVoice(pc, PRESETS.low)).toBe(true);
  });

  it('plays notes near the singer’s own voice', () => {
    expect(quizBase(PRESETS.low, 1)).toBe(48);
    expect(quizBase(PRESETS.high, 1)).toBe(60);
    expect(referenceFor(LEVELS[9], PRESETS.low) % 12).toBe(0);
  });
});
