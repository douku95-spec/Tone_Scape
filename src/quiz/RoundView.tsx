// A round in progress, and its result.
import { useSyncExternalStore } from 'react';
import { nameOf } from '../pitch/notes';
import { Header } from '../ui/Header';
import { PROBLEMS } from '../ui/problems';
import { LIVE, VoiceWords, type Words } from '../ui/VoiceWords';
import { Keyboard } from './Keyboard';
import { LEVELS, QUESTIONS, TO_PASS } from './levels';
import type { Quiz } from './session';

const nameFor = (note: number) => {
  const { letter, accidental } = nameOf(note);
  return letter + accidental;
};

type Props = {
  quiz: Quiz;
  onClose: () => void;
  onStart: (level: number) => void;
};

export function RoundView({ quiz, onClose, onStart }: Props) {
  const state = useSyncExternalStore(quiz.subscribe, quiz.getState);
  const { level } = quiz;
  const { status, index, answers, points } = state;
  const correct = answers.filter(Boolean).length;

  if (status === 'done') {
    const passed = correct >= TO_PASS;
    const more = level.number < LEVELS.length;
    return (
      <>
        <Header title={`Level ${level.number}`} onBack={onClose} backLabel="All levels" />
        <div className="scroll center result" data-passed={passed || undefined}>
          {passed && (
            <div className="burst" aria-hidden="true">
              {Array.from({ length: 12 }, (_, i) => (
                <i key={i} style={{ '--i': i } as React.CSSProperties} />
              ))}
            </div>
          )}
          <p className="score" role="status">
            {correct} of {QUESTIONS}
          </p>
          <h2 className="title">
            {correct === QUESTIONS ? 'All ten!' : passed ? 'Level passed' : 'So close to the next one'}
          </h2>
          <p className="lead">
            {!passed
              ? `Name ${TO_PASS} to ${more ? `unlock level ${level.number + 1}` : 'pass this level'}.`
              : more
                ? `Level ${level.number + 1} is open.`
                : 'You’ve passed every level.'}
          </p>
          <p className="note-text">{points} points</p>
        </div>
        <footer className="dock">
          <div className="pair">
            <button type="button" className="button" onClick={() => onStart(level.number)}>
              {passed ? 'Play again' : 'All levels'}
            </button>
            {passed ? (
              <button type="button" className="main-button joy" onClick={() => (more ? onStart(level.number + 1) : onClose())}>
                {more ? 'Next level' : 'All levels'}
              </button>
            ) : (
              <button type="button" className="main-button joy" onClick={() => onStart(level.number)}>
                Try again
              </button>
            )}
          </div>
        </footer>
      </>
    );
  }

  const question = quiz.question;
  const answered = status === 'revealed' || status === 'singing';
  const right = answered && answers[index];
  const name = nameFor(question.note);
  const previous = index > 0 && !question.withReference ? nameFor(quiz.questions[index - 1].note) : null;

  let words: Words;
  if (status === 'starting') words = { words: 'Getting ready…', hint: level.sing ? 'Allow the mic to sing answers.' : undefined };
  else if (status === 'answering') {
    if (state.playing === 'reference') words = { words: 'This is C', big: 'C' };
    else if (!state.heard) words = { words: 'Listen', big: '?' };
    else {
      words = {
        words: 'Which note?',
        hint: previous ? `The last one was ${previous}.` : level.octaves === 2 ? 'Any octave: just the name.' : undefined,
        big: '?',
      };
    }
  } else if (status === 'singing') {
    words = {
      ...(state.live ? LIVE[state.live] : { words: right ? 'Yes! Sing it' : `It was ${name}. Sing it` }),
      hint: 'Hold it for one second, in any octave.',
      big: name,
    };
  } else {
    words = {
      tone: right ? 'on' : 'plain',
      words: state.sung ? 'Sung it!' : right ? 'Yes!' : `It was ${name}`,
      hint: state.sung
        ? `Bonus points. ${right ? 'Named and sung.' : `The note was ${name}.`}`
        : quiz.canSing && !quiz.fits
          ? `No need to sing it: ${name} is outside your range.`
          : right
            ? undefined
            : `You tapped ${nameFor(question.note - (question.note % 12) + state.picked!)}.`,
      big: name,
    };
  }

  return (
    <>
      <Header title={`Level ${level.number}`} onBack={onClose} backLabel="Leave round">
        <span className="points">{points} points</span>
      </Header>
      <ol className="progress-chips quiz-dots" aria-label={`Question ${index + 1} of ${QUESTIONS}`}>
        {Array.from({ length: QUESTIONS }, (_, i) => (
          <li
            key={i}
            data-result={answers[i] === undefined ? undefined : answers[i] ? 'on' : 'sharp'}
            data-current={i === index || undefined}
          >
            <span aria-hidden="true">{answers[i] === undefined ? i + 1 : answers[i] ? '✓' : '✗'}</span>
            <span className="visually-hidden">
              Question {i + 1}: {answers[i] === undefined ? 'to come' : answers[i] ? 'right' : 'wrong'}
            </span>
          </li>
        ))}
      </ol>
      <div className="quiz-words" data-right={(right && status === 'revealed') || undefined}>
        <VoiceWords {...words}>
          {status === 'singing' && (
            <progress className="hold" max={1} value={state.held} aria-label="How long you have held the note" />
          )}
        </VoiceWords>
        {state.micProblem && level.sing && (
          <p className="warning">
            {PROBLEMS[state.micProblem][0]}. You can still finish by tapping.
          </p>
        )}
      </div>
      <Keyboard
        inPlay={level.notes}
        disabled={status !== 'answering' || !state.heard}
        picked={state.picked}
        answer={answered ? question.note % 12 : null}
        onPick={(pc) => quiz.answer(pc)}
      />
      <footer className="dock">
        {status === 'answering' && (
          <button
            type="button"
            className="button wide"
            disabled={state.replayed || !state.heard || state.playing !== null}
            onClick={() => quiz.replay()}
          >
            {state.replayed ? 'Replayed' : 'Play it again'}
          </button>
        )}
        {status === 'singing' && (
          <button type="button" className="button wide" onClick={() => quiz.skipSinging()}>
            Skip singing
          </button>
        )}
        {status === 'revealed' && (
          <button type="button" className="main-button joy" onClick={() => quiz.next()}>
            {index + 1 < QUESTIONS ? 'Next note' : 'See result'}
          </button>
        )}
      </footer>
    </>
  );
}
