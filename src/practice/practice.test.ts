import { describe, expect, it } from 'vitest';
import { ascend, keyFor, modeById, upAndDown } from '../music/scales';
import { PRESETS } from '../music/range';
import { comparePlan, listenPlan, soloPlan, summarise } from '../scales/plans';
import { Hold } from './hold';
import { pitchAt, type Slot } from './plan';
import { fold, scoreSlot, type Sample } from './score';

const slot: Slot = { at: 1, dur: 1.4, note: 60, scored: true };

function voice(from: number, to: number, midi: number | ((at: number) => number)): Sample[] {
  const samples: Sample[] = [];
  for (let at = from; at < to; at += 0.02) samples.push({ at, midi: typeof midi === 'number' ? midi : midi(at) });
  return samples;
}

describe('scoring a note', () => {
  it('says on pitch, sharp or flat against the tolerance', () => {
    expect(scoreSlot(voice(1, 2.4, 60.2), slot, 25).kind).toBe('on');
    expect(scoreSlot(voice(1, 2.4, 60.4), slot, 25).kind).toBe('sharp');
    expect(scoreSlot(voice(1, 2.4, 59.6), slot, 25).kind).toBe('flat');
  });

  it('ignores the slide into the note', () => {
    const samples = voice(1, 2.4, (at) => Math.min(60, 57 + (at - 1) * 7));
    expect(scoreSlot(samples, slot, 25).kind).toBe('on');
  });

  it('counts the right note in another octave, but not a wrong note', () => {
    expect(scoreSlot(voice(1, 2.4, 48.1), slot, 25)).toMatchObject({ kind: 'on', octaves: -1 });
    expect(scoreSlot(voice(1, 2.4, 67), slot, 25).kind).toBe('sharp');
    expect(fold(67, 60).octaves).toBe(0);
  });

  it('says nothing was heard when the voice was too short', () => {
    expect(scoreSlot([], slot, 25).kind).toBe('missed');
    expect(scoreSlot(voice(1.6, 1.68, 60), slot, 25).kind).toBe('missed');
  });
});

describe('holding a note', () => {
  it('counts unbroken time and forgives a wobble', () => {
    const hold = new Hold();
    for (let t = 0; t <= 2; t += 0.02) hold.push(t, t > 1 && t < 1.1 ? null : 60);
    expect(hold.seconds).toBeCloseTo(2, 1);
    hold.push(2.5, 60);
    expect(hold.seconds).toBe(0);
  });
});

describe('a glide', () => {
  it('starts and ends on its notes', () => {
    const glide = { at: 0, dur: 3, note: 50, endNote: 62, scored: false };
    expect(pitchAt(glide, 0)).toBeCloseTo(50);
    expect(pitchAt(glide, 1.5)).toBeCloseTo(56);
    expect(pitchAt(glide, 3)).toBeCloseTo(62);
  });
});

describe('scale practice', () => {
  const mode = modeById('ionian');
  const key = keyFor(mode, 0, PRESETS.low)!;
  const steps = upAndDown(mode, key, 'letters');

  it('plays only the first note before a solo', () => {
    const plan = soloPlan(steps, 1.4);
    expect(plan.cues).toHaveLength(1);
    expect(plan.cues[0].note).toBe(steps[0].note);
    expect(plan.slots).toHaveLength(15);
    expect(plan.slots[0].at).toBeGreaterThan(plan.cues[0].at + plan.cues[0].dur);
  });

  it('plays every note when listening or comparing', () => {
    expect(listenPlan(steps, 1).cues).toHaveLength(15);
    const parent = ascend(mode, key, 'letters');
    expect(comparePlan(parent, ascend(modeById('lydian'), key, 'letters'), 1).cues).toHaveLength(16);
  });

  it('names the notes that ran sharp or flat', () => {
    const results = steps.map((_, i) => ({ kind: i === 2 ? 'sharp' : i === 12 ? 'flat' : 'on', cents: 0, octaves: 0 }) as const);
    const summary = summarise(steps, results);
    expect(summary.on).toBe(13);
    expect(summary.sharp).toEqual(['E (step 3 going up)']);
    expect(summary.flat).toEqual(['E (step 3 coming down)']);
  });
});
