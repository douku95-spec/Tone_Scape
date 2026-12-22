export type Verdict =
  /** Within half a semitone of the note. Cents are positive when sharp. */
  | { kind: 'on' | 'sharp' | 'flat'; note: number; cents: number }
  /** A different note from the target. */
  | { kind: 'high' | 'low'; note: number; halfSteps: number }
  /** The target note in another octave. Octaves are positive when above. */
  | { kind: 'octave'; note: number; octaves: number };

export const TOLERANCES = { relaxed: 25, standard: 15, strict: 10 } as const;
export type Tolerance = keyof typeof TOLERANCES;

/** Extra cents before "on pitch" is withdrawn, so the edge doesn't flicker. */
const EDGE_CENTS = 3;
/** Semitones the voice must move before free singing names the next note. */
const NEXT_NOTE = 0.6;

export class Judge {
  tolerance: number = TOLERANCES.relaxed;
  private target: number | null = null;
  private note: number | null = null;
  private wasOn = false;

  setTarget(target: number | null) {
    this.target = target;
    this.reset();
  }

  /** Call when the voice stops, so the next note starts fresh. */
  reset() {
    this.note = null;
    this.wasOn = false;
  }

  judge(midi: number): Verdict {
    if (this.target !== null) {
      const away = midi - this.target;
      if (Math.abs(away) > 0.5) {
        this.wasOn = false;
        const octaves = Math.round(away / 12);
        if (octaves !== 0 && Math.abs(away - octaves * 12) <= 0.5) {
          return { kind: 'octave', note: this.target, octaves };
        }
        const halfSteps = Math.max(1, Math.round(Math.abs(away)));
        return { kind: away > 0 ? 'high' : 'low', note: this.target, halfSteps };
      }
      return this.near(midi, this.target);
    }

    if (this.note === null || Math.abs(midi - this.note) > NEXT_NOTE) {
      this.note = Math.round(midi);
      this.wasOn = false;
    }
    return this.near(midi, this.note);
  }

  private near(midi: number, note: number): Verdict {
    const cents = (midi - note) * 100;
    this.wasOn = Math.abs(cents) <= this.tolerance + (this.wasOn ? EDGE_CENTS : 0);
    return { kind: this.wasOn ? 'on' : cents > 0 ? 'sharp' : 'flat', note, cents };
  }
}
