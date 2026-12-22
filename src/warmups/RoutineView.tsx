// A routine while it runs, and the summary when it ends.
import { useSyncExternalStore } from 'react';
import { nameOf } from '../pitch/notes';
import { TOLERANCES } from '../pitch/judge';
import { MODES, solfegeOf, spell, type NoteStyle } from '../music/scales';
import type { Guided } from '../practice/guided';
import type { Plan, Slot } from '../practice/plan';
import { useProgress } from '../progress/store';
import { Header } from '../ui/Header';
import { PitchGuide, type Rung } from '../ui/PitchGuide';
import { PROBLEMS } from '../ui/problems';
import { LIVE, VoiceWords, type Words } from '../ui/VoiceWords';
import { EXERCISES, type Routine } from './exercises';
import { partAt, type Part } from './routine';

type Props = {
  routine: Routine;
  parts: Part[];
  session: Guided;
  skipped: Set<number>;
  onClose: () => void;
  onAgain: () => void;
};

/** The repetition on screen: from one mark to the next, within its exercise. */
function windowAt(plan: Plan, part: Part, position: number) {
  const from = Math.max(part.from, plan.marks.findLast((m) => m <= position) ?? 0);
  const to = Math.min(part.to, plan.marks.find((m) => m > position) ?? part.to);
  const indexes = plan.slots.flatMap((s, i) => (s.at >= from && s.at < to ? [i] : []));
  return { from, to, indexes };
}

const DEGREES: Record<number, number> = { 0: 1, 2: 2, 4: 3, 5: 4, 7: 5, 9: 6, 11: 7, 12: 8 };

/** Names `note` as part of the major pattern that starts on `base`. */
function noteName(note: number, base: number, style: NoteStyle) {
  const degree = DEGREES[note - base];
  if (degree) return style === 'solfege' ? solfegeOf(MODES[0], degree) : spell(MODES[0], base % 12)[(degree - 1) % 7];
  const { letter, accidental } = nameOf(note);
  return letter + accidental;
}

/** A line for each note in this repetition, numbered from the lowest. */
function rungsFor(slots: Slot[], style: NoteStyle): Rung[] {
  const notes = [...new Set(slots.flatMap((s) => [s.note, s.endNote ?? s.note]))].sort((a, b) => a - b);
  const numbered = notes.length > 2;
  return notes.map((note) => ({
    note,
    name: noteName(note, notes[0], style),
    step: numbered ? DEGREES[note - notes[0]] : undefined,
  }));
}

export function RoutineView({ routine, parts, session, skipped, onClose, onAgain }: Props) {
  const state = useSyncExternalStore(session.subscribe, session.getState);
  const { settings } = useProgress();
  const { plan } = session;
  const { status, problem } = state;

  if (status === 'done') {
    return (
      <>
        <Header title={`${routine.name} warm-up`} onBack={onClose} backLabel="Back to warm-ups" />
        <div className="scroll">
          <h2 className="title">{skipped.size < parts.length ? 'Warmed up' : 'All skipped'}</h2>
          <p className="lead">
            {skipped.size < parts.length ? 'Your voice is ready. Sip some water.' : 'Skipping costs nothing. Come back any time.'}
          </p>
          <ul className="results">
            {parts.map((part, i) => {
              const exercise = EXERCISES[part.id];
              const scores = plan.slots.flatMap((s, n) =>
                s.scored && s.at >= part.from && s.at < part.to && state.results[n] ? [state.results[n]] : [],
              );
              const on = scores.filter((r) => r.kind === 'on').length;
              return (
                <li key={part.id} data-skipped={skipped.has(i) || undefined}>
                  <span>
                    <span aria-hidden="true">{skipped.has(i) ? '–' : '✓'}</span> {exercise.name}
                  </span>
                  <span>
                    {skipped.has(i) ? 'Skipped' : scores.length ? `${on} of ${scores.length} on pitch` : 'Done'}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
        <footer className="dock">
          <div className="pair">
            <button type="button" className="button" onClick={onAgain}>
              Again
            </button>
            <button type="button" className="main-button" onClick={onClose}>
              Done
            </button>
          </div>
        </footer>
      </>
    );
  }

  const position = session.position();
  const index = partAt(parts, position);
  const part = parts[index];
  const exercise = EXERCISES[part.id];
  const shownNow = windowAt(plan, part, position);
  const slot = plan.slots[state.slot];
  const style = settings.noteNames;
  const breathing = part.id === 'breathing';

  let words: Words;
  if (status === 'starting') words = { words: 'Waiting for the mic…' };
  else if (status === 'paused') words = { words: 'Paused', hint: 'Resume starts this repetition again.' };
  else if (breathing && state.caption) {
    const counting = /^\d+$/.test(state.caption.hint ?? '');
    words = {
      words: state.caption.words,
      hint: counting ? undefined : state.caption.hint,
      big: counting ? state.caption.hint : undefined,
    };
  } else if (slot) {
    const lowest = Math.min(...shownNow.indexes.map((i) => Math.min(plan.slots[i].note, plan.slots[i].endNote ?? Infinity)));
    words = {
      ...(state.live ? LIVE[state.live] : { words: state.caption?.words ?? 'Sing' }),
      hint: state.noisy ? 'It’s noisy here. Hold the phone closer.' : state.caption?.hint,
      big: slot.label ?? (slot.endNote === undefined ? noteName(slot.note, lowest, style) : undefined),
    };
  } else words = { words: state.caption?.words ?? exercise.name, hint: state.caption?.hint };

  function skip() {
    // In the breather after an exercise it is already done, so nothing is skipped.
    if (session.position() < part.to) skipped.add(index);
    session.seek(parts[index + 1]?.from ?? plan.length);
  }

  return (
    <>
      <Header title={`${routine.name}: ${index + 1} of ${parts.length}`} onBack={onClose} backLabel="End routine" />
      <div className="exercise">
        <h2>{exercise.name}</h2>
        <p>{exercise.feel}</p>
        {problem && (
          <p className="warning" role="alert">
            {PROBLEMS[problem][0]}. Carrying on without pitch feedback.
          </p>
        )}
      </div>
      <VoiceWords {...words} />
      {breathing ? (
        <div className="guide" />
      ) : (
        <PitchGuide
          label={`${exercise.name}: the notes to sing, with your voice drawn across them`}
          view={() => {
            const now = session.position();
            const shown = windowAt(plan, parts[partAt(parts, now)], now);
            const slots = shown.indexes.map((i) => ({ ...plan.slots[i], result: session.getState().results[i] }));
            return {
              from: shown.from,
              to: shown.to,
              position: now,
              slots,
              current: shown.indexes.indexOf(session.getState().slot),
              rungs: rungsFor(slots, style),
              trail: session.trail,
              tolerance: TOLERANCES[settings.tolerance],
            };
          }}
        />
      )}
      <footer className="dock">
        <div className="trio">
          <button
            type="button"
            className="button"
            disabled={status === 'starting'}
            onClick={() => {
              skipped.delete(index);
              session.seek(part.from);
            }}
          >
            Repeat
          </button>
          <button
            type="button"
            className="main-button"
            disabled={status === 'starting'}
            onClick={() => (status === 'paused' ? session.resume() : session.pause())}
          >
            {status === 'paused' ? 'Resume' : 'Pause'}
          </button>
          <button type="button" className="button" disabled={status === 'starting'} onClick={skip}>
            Skip
          </button>
        </div>
      </footer>
    </>
  );
}
