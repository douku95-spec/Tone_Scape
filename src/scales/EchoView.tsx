// Echo: one note from the app, then one from the singer.
import { useSyncExternalStore } from 'react';
import { TOLERANCES } from '../pitch/judge';
import { LISTEN_S, type Echo } from '../practice/echo';
import type { Result } from '../practice/score';
import { useProgress } from '../progress/store';
import { Header } from '../ui/Header';
import { PitchGuide } from '../ui/PitchGuide';
import { PROBLEMS } from '../ui/problems';
import { SummaryLists } from '../ui/SummaryLists';
import { LIVE, VoiceWords, type Words } from '../ui/VoiceWords';
import { praise, summarise } from './plans';
import type { Practice } from './ScalesScreen';
import { rungsOf, titleOf } from './view';

const MARKS = { on: '✓', sharp: '↓', flat: '↑', missed: '–' } as const;
const SAID = { on: 'on pitch', sharp: 'sharp', flat: 'flat', missed: 'not heard' } as const;

const RESULT_WORDS: Record<Result['kind'], Words> = {
  on: { tone: 'on', words: 'Got it' },
  sharp: { tone: 'sharp', words: 'Sharp', move: 'down' },
  flat: { tone: 'flat', words: 'Flat', move: 'up' },
  missed: { words: 'Didn’t catch that' },
};

type Props = { practice: Practice; session: Echo; onClose: () => void; onAgain: () => void };

export function EchoView({ practice, session, onClose, onAgain }: Props) {
  const state = useSyncExternalStore(session.subscribe, session.getState);
  const { settings } = useProgress();
  const { steps } = practice;
  const { status, results } = state;
  const step = steps[state.step];
  const done = status === 'done';
  const summary = done ? summarise(steps, results) : null;

  let words: Words;
  if (state.problem) words = { words: PROBLEMS[state.problem][0], hint: PROBLEMS[state.problem][1] };
  else if (status === 'idle' || status === 'starting') words = { words: 'Waiting for the mic…' };
  else if (summary) words = { words: `${summary.on} of ${summary.total} matched`, hint: praise(summary) };
  else if (status === 'playing') words = { words: 'Listen', hint: `Step ${step.degree}`, big: step.name };
  else if (status === 'between') words = { ...RESULT_WORDS[results[state.step]!.kind], big: step.name };
  else {
    words = {
      ...(state.live ? LIVE[state.live] : { words: 'Your turn' }),
      hint: state.noisy ? 'It’s noisy here. Hold the phone closer.' : `Step ${step.degree}`,
      big: step.name,
    };
  }

  return (
    <>
      <Header title={`Echo: ${titleOf(practice)}`} onBack={onClose} backLabel="Back to scales" />
      <VoiceWords {...words}>{summary && <SummaryLists summary={summary} />}</VoiceWords>
      <ol className="progress-chips" aria-label="Notes so far">
        {steps.map((s, i) => (
          <li key={i} data-result={results[i]?.kind} data-current={(!done && i === state.step) || undefined}>
            <span aria-hidden="true">{results[i] ? MARKS[results[i].kind] : s.degree}</span>
            <span className="visually-hidden">
              Step {s.degree}: {results[i] ? SAID[results[i].kind] : 'to come'}
            </span>
          </li>
        ))}
      </ol>
      <PitchGuide
        label="The note to sing, with your voice drawn across it"
        view={() => ({
          from: 0,
          to: LISTEN_S,
          position: session.position(),
          slots: [{ at: 0, dur: LISTEN_S, note: steps[session.getState().step].note, scored: true }],
          current: 0,
          rungs: rungsOf(practice),
          trail: session.trail,
          tolerance: TOLERANCES[settings.tolerance],
        })}
      />
      <footer className="dock">
        {done || status === 'idle' ? (
          <div className="pair">
            <button type="button" className="button" onClick={onClose}>
              Done
            </button>
            <button type="button" className="main-button" onClick={onAgain}>
              {state.problem ? 'Try again' : 'Again'}
            </button>
          </div>
        ) : (
          <div className="pair">
            <button type="button" className="button" onClick={() => session.replay()}>
              Hear again
            </button>
            <button type="button" className="button" onClick={() => session.skip()}>
              Skip note
            </button>
          </div>
        )}
      </footer>
    </>
  );
}
