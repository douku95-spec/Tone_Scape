import { describe, expect, it } from 'vitest';
import { createDetector, windowSizeFor } from './detector';
import { Judge } from './judge';
import { hzToMidi, labelOf, midiToHz } from './notes';
import { PitchTracker } from './tracker';

const RATE = 48000;
const HOP = windowSizeFor(RATE) / 4;

/** Repeatable noise between -1 and 1. */
function noiseSource(seed = 1) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s / 2147483647) * 2 - 1;
  };
}

type Voice = { seconds: number; hzAt: (t: number) => number; harmonics?: number[]; noise?: number; rate?: number };

/** A sung-like tone: a stack of harmonics following a pitch curve. */
function sing({ seconds, hzAt, harmonics = [1, 0.6, 0.4, 0.25, 0.15], noise = 0, rate = RATE }: Voice) {
  const out = new Float32Array(Math.round(seconds * rate));
  const hiss = noiseSource();
  const scale = 0.2 / harmonics.reduce((a, b) => a + b, 0);
  let phase = 0;
  for (let i = 0; i < out.length; i++) {
    phase += (2 * Math.PI * hzAt(i / rate)) / rate;
    let v = 0;
    harmonics.forEach((h, n) => (v += h * Math.sin(phase * (n + 1))));
    out[i] = v * scale + hiss() * noise;
  }
  return out;
}

function listen(sound: Float32Array, rate = RATE) {
  const size = windowSizeFor(rate);
  const detect = createDetector(rate);
  const tracker = new PitchTracker();
  const frames: { t: number; quick: number | null; steady: number | null; noisy: boolean }[] = [];
  for (let end = size; end <= sound.length; end += size / 4) {
    const t = end / rate;
    const quick = tracker.push(t, detect(sound.subarray(end - size, end)));
    frames.push({ t, quick, steady: tracker.steady, noisy: tracker.noisy });
  }
  return frames;
}

const centsOff = (midi: number, hz: number) => Math.abs(midi - hzToMidi(hz)) * 100;

describe('notes', () => {
  it('names notes and converts both ways', () => {
    expect(labelOf(69)).toBe('A4');
    expect(labelOf(60)).toBe('C4');
    expect(labelOf(58)).toBe('B♭3');
    expect(midiToHz(hzToMidi(261.63))).toBeCloseTo(261.63);
  });
});

describe('detector accuracy (PRD: within 5 cents, 80 to 1,050 Hz)', () => {
  const pitches: number[] = [];
  for (let hz = 80; hz < 1050; hz *= 2 ** (1 / 7)) pitches.push(hz);
  pitches.push(1050);

  const timbres = {
    'a plain tone': [1],
    'a rich voice': [1, 0.6, 0.4, 0.25, 0.15],
    'a weak fundamental, as phone mics give low voices': [0.25, 1, 0.8, 0.5, 0.3],
  };

  for (const [name, harmonics] of Object.entries(timbres)) {
    for (const rate of [44100, 48000]) {
      it(`${name} at ${rate} Hz`, () => {
        for (const hz of pitches) {
          const readings = listen(sing({ seconds: 0.4, hzAt: () => hz, harmonics, rate }), rate)
            .map((f) => f.quick)
            .filter((m) => m !== null);
          expect(readings.length, `heard ${hz.toFixed(1)} Hz`).toBeGreaterThan(10);
          const worst = Math.max(...readings.map((m) => centsOff(m, hz)));
          expect(worst, `${hz.toFixed(1)} Hz`).toBeLessThan(5);
        }
      });
    }
  }

  it('holds up with breathy noise', () => {
    const frames = listen(sing({ seconds: 1, hzAt: () => 196, noise: 0.02 }));
    expect(centsOff(frames.at(-1)!.steady!, 196)).toBeLessThan(5);
  });
});

describe('tracker', () => {
  it('hears nothing in silence and flags a noisy room', () => {
    expect(listen(new Float32Array(RATE)).every((f) => f.quick === null && !f.noisy)).toBe(true);

    const hiss = noiseSource();
    const noise = Float32Array.from({ length: RATE * 3 }, () => hiss() * 0.2);
    const frames = listen(noise);
    expect(frames.every((f) => f.quick === null)).toBe(true);
    expect(frames.at(-1)!.noisy).toBe(true);
  });

  it('follows a jump to a new note within 80 ms', () => {
    const jump = 0.5;
    const frames = listen(sing({ seconds: 1, hzAt: (t) => (t < jump ? 220 : 329.63) }));
    const arrived = frames.find((f) => f.t > jump && f.quick !== null && centsOff(f.quick, 329.63) < 10)!;
    expect(arrived.t - jump).toBeLessThan(0.08);
  });

  it('finds the centre of a note sung with vibrato', () => {
    const wobble = (t: number) => 440 * 2 ** ((0.5 * Math.sin(2 * Math.PI * 5.5 * t)) / 12);
    const frames = listen(sing({ seconds: 2, hzAt: wobble })).filter((f) => f.t > 0.5);
    expect(Math.max(...frames.map((f) => centsOff(f.steady!, 440)))).toBeLessThan(15);

    const judge = new Judge();
    expect(frames.every((f) => judge.judge(f.steady!).kind === 'on')).toBe(true);
  });

  it('ignores a single octave slip', () => {
    const tracker = new PitchTracker();
    const hear = (hz: number, i: number) => tracker.push((i * HOP) / RATE, { hz, clarity: 0.95, level: 0.1 });
    const heard = [220, 220, 220, 220, 440, 220, 220].map(hear);
    expect(heard.slice(2).every((m) => m !== null && Math.abs(m - 57) < 0.01)).toBe(true);
  });
});

describe('judge', () => {
  it('says on pitch, sharp or flat in free singing', () => {
    const judge = new Judge();
    expect(judge.judge(57.1)).toMatchObject({ kind: 'on', note: 57 });
    expect(judge.judge(57.35)).toMatchObject({ kind: 'sharp', note: 57 });
    expect(judge.judge(56.65)).toMatchObject({ kind: 'flat', note: 57 });
  });

  it('does not flicker at the edge of on pitch or between two notes', () => {
    const judge = new Judge();
    expect(judge.judge(57.24).kind).toBe('on');
    expect(judge.judge(57.27).kind).toBe('on');
    expect(judge.judge(57.29).kind).toBe('sharp');
    expect(judge.judge(57.27).kind).toBe('sharp');
    expect(judge.judge(57.55).note).toBe(57);
    expect(judge.judge(57.65).note).toBe(58);
  });

  it('tightens with the tolerance setting', () => {
    const judge = new Judge();
    judge.tolerance = 10;
    expect(judge.judge(57.12).kind).toBe('sharp');
  });

  it('judges only against the target in target practice', () => {
    const judge = new Judge();
    judge.setTarget(60);
    expect(judge.judge(60.1)).toMatchObject({ kind: 'on', note: 60 });
    expect(judge.judge(60.4)).toMatchObject({ kind: 'sharp', note: 60 });
    expect(judge.judge(63)).toEqual({ kind: 'high', note: 60, halfSteps: 3 });
    expect(judge.judge(59.4)).toEqual({ kind: 'low', note: 60, halfSteps: 1 });
    expect(judge.judge(48.1)).toEqual({ kind: 'octave', note: 60, octaves: -1 });
  });
});
