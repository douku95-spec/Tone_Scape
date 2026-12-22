import { describe, expect, it } from 'vitest';
import { HeldNotes, NARROWEST, PRESETS } from './range';
import { ascend, defaultKey, differences, keyFor, keysFor, MODES, modeById, solfegeOf, spell, upAndDown } from './scales';

const major = modeById('ionian');

describe('spelling', () => {
  it('uses each letter once', () => {
    expect(spell(major, 0)).toEqual(['C', 'D', 'E', 'F', 'G', 'A', 'B']);
    expect(spell(major, 5)).toEqual(['F', 'G', 'A', 'B♭', 'C', 'D', 'E']);
    expect(spell(major, 2)).toEqual(['D', 'E', 'F♯', 'G', 'A', 'B', 'C♯']);
    expect(spell(modeById('aeolian'), 9)).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G']);
  });

  it('keeps a mode on the same first letter as its parent', () => {
    const range = { low: 40, high: 90 };
    for (const mode of MODES.filter((m) => m.parent)) {
      for (const key of keysFor(mode, range)) {
        const parent = ascend(modeById(mode.parent!), key, 'letters');
        const own = ascend(mode, key, 'letters');
        expect(own.map((s) => s.name[0])).toEqual(parent.map((s) => s.name[0]));
      }
    }
  });

  it('names changed steps in movable do', () => {
    expect([1, 2, 3, 4, 5, 6, 7].map((d) => solfegeOf(major, d))).toEqual(['do', 're', 'mi', 'fa', 'sol', 'la', 'ti']);
    expect(solfegeOf(modeById('dorian'), 3)).toBe('me');
    expect(solfegeOf(modeById('lydian'), 4)).toBe('fi');
  });
});

describe('modes', () => {
  it('are in the order they are taught', () => {
    expect(MODES.map((m) => m.name)).toEqual(['Ionian', 'Aeolian', 'Mixolydian', 'Dorian', 'Lydian', 'Phrygian', 'Locrian']);
  });

  it('differ from their parent where the app says', () => {
    expect([...differences(modeById('aeolian'))]).toEqual([3, 6, 7]);
    expect([...differences(modeById('mixolydian'))]).toEqual([7]);
    expect([...differences(modeById('dorian'))]).toEqual([6]);
    expect([...differences(modeById('lydian'))]).toEqual([4]);
    expect([...differences(modeById('phrygian'))]).toEqual([2]);
    expect([...differences(modeById('locrian'))]).toEqual([2, 5]);
  });
});

describe('keys that fit a voice', () => {
  const ranges = [PRESETS.low, PRESETS.high, { low: 48, high: 55 }, { low: 50, high: 63 }];

  it('never goes outside the range', () => {
    for (const range of ranges) {
      for (const mode of MODES) {
        for (const key of keysFor(mode, range)) {
          const notes = upAndDown(mode, key, 'letters').map((s) => s.note);
          expect(Math.min(...notes)).toBeGreaterThanOrEqual(range.low);
          expect(Math.max(...notes)).toBeLessThanOrEqual(range.high);
          expect(notes).toHaveLength(key.full ? 15 : 9);
        }
      }
    }
  });

  it('offers five notes when an octave does not fit', () => {
    const narrow = { low: 48, high: 55 };
    const keys = keysFor(major, narrow);
    expect(keys.length).toBeGreaterThan(0);
    expect(keys.every((k) => !k.full)).toBe(true);
    expect(narrow.high - narrow.low).toBe(NARROWEST);
  });

  it('has a key to start with for the narrowest range, in every mode', () => {
    for (let low = 36; low < 48; low++) {
      for (const mode of MODES) expect(defaultKey(mode, { low, high: low + NARROWEST })).not.toBeNull();
    }
  });

  it('starts in C when C fits', () => {
    expect(defaultKey(major, PRESETS.low)?.name).toBe('C');
    expect(keyFor(major, 0, PRESETS.high)?.tonic).toBe(60);
  });
});

describe('range check', () => {
  it('takes a note only once it has been held for a second', () => {
    const held = new HeldNotes();
    const heard: number[] = [];
    const sing = (from: number, to: number, midi: number | null) => {
      for (let t = from; t < to; t += 0.02) {
        const note = held.push(t, midi);
        if (note !== null) heard.push(note);
      }
    };
    sing(0, 0.8, 50.1);
    expect(heard).toEqual([]);
    sing(1, 3, 52.2);
    expect(heard).toEqual([52]);
    sing(3, 4.5, 47.8);
    expect(heard).toEqual([52, 48]);
  });
});
