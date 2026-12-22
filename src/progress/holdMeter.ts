// Watches for long notes on any screen that listens, for the hold medals.
import { Hold } from '../practice/hold';
import { held } from './actions';
import { MEDALS } from './medals';
import { store } from './store';

/** Hold lengths that earn a medal, so it appears the moment it is earned. */
const GOALS = MEDALS.filter((m) => m.id === 'first-note' || m.id === 'steady-voice').flatMap((m) => m.goals);

export class HoldMeter {
  private hold = new Hold();
  private longest = 0;

  /** Call on every frame with the note being sung on pitch, or null. */
  push(t: number, onNote: number | null) {
    const before = this.hold.seconds;
    const seconds = this.hold.push(t, onNote);
    this.longest = Math.max(this.longest, seconds);
    const reached = GOALS.some((goal) => before < goal && seconds >= goal);
    // Also save once a long hold ends, so the shelf shows the best one.
    if (reached || (seconds === 0 && before > 0)) store.update((p) => held(p, Math.max(seconds, before)));
  }

  /** Starts counting afresh, for example when the target changes. */
  reset() {
    this.hold.reset();
  }

  /** Call when listening ends, to keep the best hold. */
  save() {
    this.hold.reset();
    const longest = this.longest;
    if (longest > 0) store.update((p) => held(p, longest));
  }
}
