import { PitchDetector } from 'pitchy';

export type Hearing = {
  /** Sung frequency, or null when there is no clear pitch. */
  hz: number | null;
  /** 0 to 1. Breaths, consonants and noise score low. */
  clarity: number;
  /** RMS loudness, 0 to 1. */
  level: number;
};

const LOWEST_HZ = 65;
const HIGHEST_HZ = 1200;

/** Quieter than this is treated as silence (about -50 dBFS). */
export const SILENCE = 0.003;

// A voice has to be clear to start a reading, but may get a little breathy
// without losing it.
const CLEAR = { start: 0.9, keep: 0.8 };
// Fluttering lips chop the sound up, so a lip trill never measures as clear.
const TRILL = { start: 0.7, keep: 0.55 };

/** At least 40 ms of sound: enough cycles of a low voice to measure. */
export const windowSizeFor = (sampleRate: number) => 2 ** Math.ceil(Math.log2(sampleRate * 0.04));

export function createDetector(
  sampleRate: number,
  /** True while the singer is meant to be lip trilling. */
  trilling: () => boolean = () => false,
): (samples: Float32Array) => Hearing {
  const detector = PitchDetector.forFloat32Array(windowSizeFor(sampleRate));
  let voiced = false;

  return (samples) => {
    let sum = 0;
    for (const s of samples) sum += s * s;
    const level = Math.sqrt(sum / samples.length);
    if (level < SILENCE) {
      voiced = false;
      return { hz: null, clarity: 0, level };
    }

    const [hz, clarity] = detector.findPitch(samples, sampleRate);
    const needed = trilling() ? TRILL : CLEAR;
    const clearEnough = clarity >= (voiced ? needed.keep : needed.start);
    voiced = clearEnough && hz >= LOWEST_HZ && hz <= HIGHEST_HZ;
    return { hz: voiced ? hz : null, clarity, level };
  };
}
