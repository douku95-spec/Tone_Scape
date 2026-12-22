// How long one note has been held on pitch without a break.

/** Shorter breaks than this, such as a wobble, don't end a hold. */
const DROPOUT_S = 0.15;

export class Hold {
  private note: number | null = null;
  private since = 0;
  private last = 0;

  /**
   * Call on every frame with the note being sung on pitch, or null.
   * Returns the seconds held so far.
   */
  push(t: number, onNote: number | null): number {
    if (onNote === null) {
      if (t - this.last > DROPOUT_S) this.note = null;
      return this.seconds;
    }
    if (onNote !== this.note || t - this.last > DROPOUT_S) {
      this.note = onNote;
      this.since = t;
    }
    this.last = t;
    return this.seconds;
  }

  get seconds() {
    return this.note === null ? 0 : this.last - this.since;
  }

  reset() {
    this.note = null;
  }
}
