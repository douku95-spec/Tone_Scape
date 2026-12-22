// Listen and Solo: the guide runs in time, lighting each note in turn.
import { useSyncExternalStore } from 'react';
import { TOLERANCES } from '../pitch/judge';
import type { Guided } from '../practice/guided';
import { FULL_SCALE } from '../progress/model';
import { useProgress } from '../progress/store';
import { Header } from '../ui/Header';
import { PitchGuide } from '../ui/PitchGuide';
import { PROBLEMS } from '../ui/problems';
import { SummaryLists } from '../ui/SummaryLists';
import { LIVE, VoiceWords, type Words } from '../ui/VoiceWords';
import { praise, summarise } from './plans';
import type { Practice } from './ScalesScreen';
import { rungsOf, titleOf } from './view';

type Props = {
  practice: Practice;
  session: Guided;
  solo: boolean;
  bestBefore: number;
  onClose: () => void;
  onAgain: () => void;
};

export function TimedView({ practice, session, solo, bestBefore, onClose, onAgain }: Props) {
  const state = useSyncExternalStore(session.subscribe, session.getState);
  const { settings } = useProgress();
  const { steps } = practice;
  const done = state.status === 'done';
  const step = steps[state.slot];
  const summary = done && solo ? summarise(steps, state.results) : null;
  const slots = session.plan.slots;
  const from = slots[0].at - 0.3;
  const to = slots.at(-1)!.at + slots.at(-1)!.dur + 0.2;

  let words: Words;
  if (state.problem) words = { words: PROBLEMS[state.problem][0], hint: PROBLEMS[state.problem][1] };
  else if (state.status === 'starting') words = { words: 'Waiting for the mic…' };
  else if (summary) {
    const newBest = summary.total === FULL_SCALE && summary.on > bestBefore && bestBefore > 0;
    words = {
      words: `${summary.on} of ${summary.total} on pitch`,
      hint: newBest ? `A new best. ${praise(summary)}` : praise(summary),
    };
    const octaves = session.octavesAway;
    if (octaves) words.hint += ` You sang it an octave ${octaves > 0 ? 'higher' : 'lower'}, which counts.`;
  } else if (done) words = { words: 'That’s the scale', hint: 'Hear it again, or try Echo.' };
  else if (step) {
    words = solo
      ? { ...(state.live ? LIVE[state.live] : { words: 'Sing' }), hint: `Step ${step.degree}`, big: step.name }
      : { words: 'Listen', hint: `Step ${step.degree}`, big: step.name };
  } else words = { words: state.caption?.words ?? 'Listen', hint: state.caption?.hint };

  return (
    <>
      <Header title={titleOf(practice)} onBack={onClose} backLabel="Back to scales" />
      <VoiceWords {...words}>{summary && <SummaryLists summary={summary} />}</VoiceWords>
      <PitchGuide
        label={`${titleOf(practice)}: each note to sing, with your voice drawn across it`}
        view={() => ({
          from,
          to,
          position: session.position(),
          slots: slots.map((slot, i) => ({ ...slot, result: session.getState().results[i] })),
          current: session.getState().slot,
          rungs: rungsOf(practice),
          trail: session.trail,
          tolerance: TOLERANCES[settings.tolerance],
        })}
      />
      <footer className="dock">
        {done || state.status === 'idle' ? (
          <div className="pair">
            <button type="button" className="button" onClick={onClose}>
              Done
            </button>
            <button type="button" className="main-button" onClick={onAgain}>
              {state.problem ? 'Try again' : 'Again'}
            </button>
          </div>
        ) : (
          <button type="button" className="main-button" data-listening onClick={onClose}>
            Stop
          </button>
        )}
      </footer>
    </>
  );
}
