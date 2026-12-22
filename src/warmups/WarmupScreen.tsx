// The three warm-up routines.
import { useEffect, useRef, useState } from 'react';
import { studio } from '../audio/studio';
import { labelOf } from '../pitch/notes';
import { TOLERANCES } from '../pitch/judge';
import { Guided } from '../practice/guided';
import { routineFinished } from '../progress/actions';
import { store, useProgress } from '../progress/store';
import { today } from '../progress/streak';
import { WARMUP_MARGIN } from '../music/range';
import { Header } from '../ui/Header';
import { PRIVACY } from '../ui/problems';
import { useAway } from '../ui/useAway';
import { EXERCISES, ROUTINES, type Routine } from './exercises';
import { planRoutine, type Part } from './routine';
import { RoutineView } from './RoutineView';

export const CAUTION = 'Stop if anything hurts or feels strained. Warming up should feel easy, never pushed.';

type Running = { routine: Routine; parts: Part[]; session: Guided; skipped: Set<number> };

export function WarmupScreen() {
  const progress = useProgress();
  const range = progress.range!;
  const [running, setRunning] = useState<Running | null>(null);
  const [asking, setAsking] = useState<Routine | null>(null);
  const current = useRef<Running | null>(null);

  useEffect(() => () => current.current?.session.stop(), []);
  // Come back to where you were rather than losing the routine.
  useAway(() => current.current?.session.pause());

  function close() {
    current.current?.session.stop();
    current.current = null;
    setRunning(null);
  }

  /** Call from a tap, so the browser allows sound and the mic. */
  function start(routine: Routine) {
    current.current?.session.stop();
    studio.context();
    const { plan, parts } = planRoutine(routine, range);
    const skipped = new Set<number>();
    const session = new Guided(plan, {
      listen: true,
      needsMic: false,
      tolerance: TOLERANCES[store.progress.settings.tolerance],
      onDone: () => {
        // A routine counts when at least one exercise was done, not skipped.
        if (skipped.size < parts.length) store.update((p) => routineFinished(p, today()));
      },
    });
    const next = { routine, parts, session, skipped };
    current.current = next;
    setAsking(null);
    setRunning(next);
    void session.start();
  }

  function choose(routine: Routine) {
    if (progress.seen.caution) start(routine);
    else setAsking(routine);
  }

  if (running) {
    return <RoutineView {...running} onClose={close} onAgain={() => start(running.routine)} />;
  }

  if (asking) {
    return (
      <>
        <Header title="Warm-ups" onBack={() => setAsking(null)} />
        <div className="scroll center">
          <h2 className="title">Before you warm up</h2>
          <p className="lead">{CAUTION}</p>
          <p className="note-text">{PRIVACY}</p>
        </div>
        <footer className="dock">
          <button
            type="button"
            className="main-button"
            onClick={() => {
              store.update((p) => ({ ...p, seen: { ...p.seen, caution: true } }));
              start(asking);
            }}
          >
            Start warm-up
          </button>
        </footer>
      </>
    );
  }

  return (
    <>
      <Header title="Warm-ups" />
      <div className="scroll">
        <p className="note-text">
          Every note stays two semitones inside your range, {labelOf(range.low + WARMUP_MARGIN)} to{' '}
          {labelOf(range.high - WARMUP_MARGIN)}. Times are approximate.
        </p>
        {ROUTINES.map((routine) => (
          <section key={routine.id} className="card">
            <div className="card-head">
              <h2>
                {routine.name} <span className="aka">{routine.minutes} minutes</span>
              </h2>
              <button type="button" className="button" onClick={() => choose(routine)}>
                Start <span className="visually-hidden">{routine.name} warm-up</span>
              </button>
            </div>
            <p className="change">{routine.parts.map(([id]) => EXERCISES[id].name).join(', ')}</p>
          </section>
        ))}
        {progress.stats.routines > 0 && (
          <p className="note-text">
            {progress.stats.routines === 1 ? '1 routine' : `${progress.stats.routines} routines`} finished so far.
          </p>
        )}
      </div>
    </>
  );
}
