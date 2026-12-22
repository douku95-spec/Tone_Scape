// The level list and the round being played.
import { useEffect, useRef, useState } from 'react';
import { studio } from '../audio/studio';
import { TOLERANCES } from '../pitch/judge';
import { useProgress, store } from '../progress/store';
import { Header } from '../ui/Header';
import { PRIVACY } from '../ui/problems';
import { useAway } from '../ui/useAway';
import { LEVELS, QUESTIONS, TO_PASS, type Level } from './levels';
import { RoundView } from './RoundView';
import { Quiz } from './session';

const HELP: Record<Level['reference'], string> = {
  every: 'C before every note',
  third: 'C every third note',
  once: 'C once, at the start',
  never: 'No C',
};

export function QuizScreen() {
  const progress = useProgress();
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const current = useRef<Quiz | null>(null);
  const open = progress.stats.quizPassed + 1;

  useEffect(() => () => current.current?.stop(), []);
  // A round can't go on with the phone locked, so go back to the levels.
  useAway(() => {
    if (current.current && current.current.getState().status !== 'done') close();
  });

  function close() {
    current.current?.stop();
    current.current = null;
    setQuiz(null);
  }

  /** Call from a tap, so the browser allows sound and the mic. */
  function start(number: number) {
    current.current?.stop();
    studio.context();
    const next = new Quiz(LEVELS[number - 1], store.progress.range!, TOLERANCES[store.progress.settings.tolerance]);
    current.current = next;
    setQuiz(next);
    void next.start();
  }

  if (quiz) return <RoundView key={quiz.questions.map((q) => q.note).join()} quiz={quiz} onClose={close} onStart={start} />;

  return (
    <>
      <Header title="Note quiz" />
      <div className="scroll">
        <p className="note-text">
          Hear a note, name it. Get {TO_PASS} of {QUESTIONS} to open the next level. {PRIVACY}
        </p>
        <ol className="levels">
          {LEVELS.map((level) => {
            const locked = level.number > open;
            const best = progress.stats.quizBest[level.number];
            return (
              <li key={level.number}>
                <button type="button" disabled={locked} onClick={() => start(level.number)}>
                  <span className="level-number" data-passed={level.number < open || undefined}>
                    {level.number}
                  </span>
                  <span>
                    <strong>{level.summary}</strong>
                    <span className="change">
                      {locked
                        ? `Pass level ${level.number - 1} to open`
                        : `${HELP[level.reference]}${level.sing ? '. Tap, then sing' : ''}`}
                    </span>
                  </span>
                  <span className="best">{locked ? <Lock /> : best ? `Best ${best.correct}/${QUESTIONS}` : ''}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </>
  );
}

function Lock() {
  return (
    <svg className="lock" viewBox="0 0 24 24" role="img" aria-label="Locked">
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 018 0v3" />
    </svg>
  );
}
