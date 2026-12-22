// One round of the quiz: play a note, take the answer, and hear it sung back.
import { MicError, type MicProblem } from '../audio/mic';
import { studio, type Frame } from '../audio/studio';
import type { Range } from '../music/scales';
import { Hold } from '../practice/hold';
import { roundFinished, sungBack } from '../progress/actions';
import { store } from '../progress/store';
import { today } from '../progress/streak';
import { Observable } from '../util/observable';
import {
  fitsVoice,
  makeRound,
  referenceFor,
  SING_HOLD_S,
  SING_POINTS,
  TAP_POINTS,
  type Level,
  type Question,
} from './levels';

export type QuizState = {
  status: 'starting' | 'answering' | 'revealed' | 'singing' | 'done';
  index: number;
  /** What the app is sounding, if anything. */
  playing: 'reference' | 'question' | null;
  /** True once the mystery note has sounded. */
  heard: boolean;
  replayed: boolean;
  /** The pitch class the player tapped. */
  picked: number | null;
  /** Whether each answered question was right. */
  answers: boolean[];
  points: number;
  sung: boolean;
  live: 'on' | 'sharp' | 'flat' | null;
  /** 0 to 1 of the second the sung answer must be held. */
  held: number;
  micProblem: MicProblem | 'lost' | null;
};

const REFERENCE_S = 1.1;
const NOTE_S = 1.4;
const GAP_S = 0.4;
/** Extra cents before a held answer stops counting, so the edge doesn't flicker. */
const EDGE_CENTS = 3;

export class Quiz extends Observable<QuizState> {
  readonly questions: Question[];
  readonly reference: number;
  private timers: number[] = [];
  private stops: (() => void)[] = [];
  private closeMic = () => {};
  private hold = new Hold();
  private run = 0;
  private awake = false;

  constructor(
    readonly level: Level,
    private range: Range,
    private tolerance: number,
  ) {
    super({
      status: 'starting',
      index: 0,
      playing: null,
      heard: false,
      replayed: false,
      picked: null,
      answers: [],
      points: 0,
      sung: false,
      live: null,
      held: 0,
      micProblem: null,
    });
    this.questions = makeRound(level, range);
    this.reference = referenceFor(level, range);
  }

  get question() {
    return this.questions[this.state.index];
  }

  get canSing() {
    return this.level.sing && this.state.micProblem === null;
  }

  /** False when the current note has no octave inside the singer's range. */
  get fits() {
    return fitsVoice(this.question.note, this.range);
  }

  /** Call from a tap. */
  async start() {
    const run = ++this.run;
    studio.context();
    if (this.level.sing) {
      try {
        const close = await studio.listen({
          onFrame: (frame) => this.hear(frame),
          onLost: () => this.set({ micProblem: 'lost', status: this.state.status === 'singing' ? 'revealed' : this.state.status }),
        });
        if (run !== this.run) return close();
        this.closeMic = close;
      } catch (error) {
        if (run !== this.run) return;
        if (!(error instanceof MicError)) console.error(error);
        // The round carries on by tapping alone.
        this.set({ micProblem: error instanceof MicError ? error.problem : 'failed' });
      }
    }
    if (run !== this.run) return;
    this.awake = true;
    void studio.keepAwake();
    this.ask(0);
  }

  replay() {
    const { status, replayed, heard, playing } = this.state;
    if (status !== 'answering' || replayed || !heard || playing) return;
    this.set({ replayed: true });
    this.sound(this.question.note, 0, NOTE_S);
    this.show('question', 0, NOTE_S);
  }

  answer(pc: number) {
    const { status, heard, answers, points } = this.state;
    if (status !== 'answering' || !heard) return;
    this.silence();
    const { note } = this.question;
    const right = pc === note % 12;
    studio.chime(right ? 'right' : 'wrong');
    if (!right) {
      // The chosen note, then the right one, so the difference can be heard.
      const chosen = note - (note % 12) + pc;
      this.sound(chosen, 0.55, 1.1);
      this.sound(note, 0.55 + 1.1 + GAP_S, 1.3);
    }
    this.hold.reset();
    this.set({
      status: this.canSing && this.fits ? 'singing' : 'revealed',
      picked: pc,
      playing: null,
      answers: [...answers, right],
      points: points + (right ? TAP_POINTS : 0),
      held: 0,
      live: null,
    });
  }

  skipSinging() {
    if (this.state.status === 'singing') this.set({ status: 'revealed', live: null });
  }

  next() {
    if (this.state.status !== 'revealed') return;
    if (this.state.index + 1 < this.questions.length) return this.ask(this.state.index + 1);

    const correct = this.state.answers.filter(Boolean).length;
    store.update((p) => roundFinished(p, this.level.number, correct, this.state.points, today()));
    this.stop();
    this.set({ status: 'done' });
  }

  stop() {
    this.run++;
    this.silence();
    this.closeMic();
    this.closeMic = () => {};
    if (this.awake) studio.letSleep();
    this.awake = false;
  }

  private ask(index: number) {
    this.silence();
    const { note, withReference } = this.questions[index];
    this.set({
      status: 'answering',
      index,
      heard: false,
      replayed: false,
      picked: null,
      sung: false,
      playing: null,
      held: 0,
      live: null,
    });
    let at = 0.15;
    if (withReference) {
      this.sound(this.reference, at, REFERENCE_S);
      this.show('reference', at, REFERENCE_S);
      at += REFERENCE_S + GAP_S;
    }
    this.sound(note, at, NOTE_S);
    this.show('question', at, NOTE_S);
    this.later(at, () => this.set({ heard: true }));
  }

  private sound(note: number, delay: number, seconds: number) {
    this.stops.push(studio.play({ note }, { delay, seconds }));
  }

  private show(playing: QuizState['playing'], delay: number, seconds: number) {
    this.later(delay, () => this.set({ playing }));
    this.later(delay + seconds, () => this.set({ playing: null }));
  }

  private later(seconds: number, then: () => void) {
    this.timers.push(window.setTimeout(then, seconds * 1000));
  }

  private silence() {
    this.timers.forEach(clearTimeout);
    this.timers = [];
    this.stops.forEach((stop) => stop());
    this.stops = [];
  }

  private hear(frame: Frame) {
    if (this.state.status !== 'singing') return;
    const { note } = this.question;
    let live: QuizState['live'] = null;
    let onNote: number | null = null;
    if (frame.steady !== null) {
      // Any octave counts, so measure to the nearest one.
      const cents = ((((frame.steady - note) % 12) + 18) % 12 - 6) * 100;
      const allowed = this.tolerance + (this.state.live === 'on' ? EDGE_CENTS : 0);
      live = Math.abs(cents) <= allowed ? 'on' : cents > 0 ? 'sharp' : 'flat';
      if (live === 'on') onNote = note;
    }
    const held = Math.min(1, this.hold.push(frame.t, onNote) / SING_HOLD_S);

    if (held >= 1) {
      studio.chime('right');
      store.update(sungBack);
      this.set({ status: 'revealed', sung: true, live: null, held: 1, points: this.state.points + SING_POINTS });
    } else if (live !== this.state.live || Math.abs(held - this.state.held) > 0.08) {
      this.set({ live, held });
    }
  }
}
