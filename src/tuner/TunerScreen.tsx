import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { InstallCard } from '../install/InstallCard';
import { TOLERANCES, type Tolerance } from '../pitch/judge';
import { Header } from '../ui/Header';
import { useAway } from '../ui/useAway';
import { Piano } from './Piano';
import { PitchTrail } from './PitchTrail';
import { Reading } from './Reading';
import { TunerSession } from './session';

const FIRST_TARGET = 57; // A3, comfortable for most voices

export const TOLERANCE_NAMES: Record<Tolerance, string> = {
  relaxed: 'Relaxed',
  standard: 'Standard',
  strict: 'Strict',
};

export function TunerScreen() {
  const [session] = useState(() => new TunerSession());
  const state = useSyncExternalStore(session.subscribe, session.getState);
  const { status, target, tolerance } = state;
  const lastTarget = useRef(FIRST_TARGET);

  // Let go of the mic when the screen is left, locked or covered by another app.
  useEffect(() => () => session.stop(), [session]);
  useAway(() => {
    if (session.getState().status !== 'idle') session.stop();
  });

  function pick(note: number) {
    lastTarget.current = note;
    session.setTarget(note);
    session.playTarget();
  }

  return (
    <>
      <Header title="Tone Scope">
        <label className="tolerance">
          <span className="visually-hidden">How close counts as on pitch</span>
          <select value={tolerance} onChange={(e) => session.setTolerance(e.target.value as Tolerance)}>
            {(Object.keys(TOLERANCES) as Tolerance[]).map((t) => (
              <option key={t} value={t}>
                {TOLERANCE_NAMES[t]}, ±{TOLERANCES[t]} cents
              </option>
            ))}
          </select>
        </label>
      </Header>

      <Reading state={state} />
      {status === 'idle' && <InstallCard />}
      <PitchTrail session={session} />

      <footer className="dock">
        <div className="segmented" role="group" aria-label="What to sing">
          <button type="button" aria-pressed={target === null} onClick={() => session.setTarget(null)}>
            Any note
          </button>
          <button
            type="button"
            aria-pressed={target !== null}
            onClick={() => target === null && session.setTarget(lastTarget.current)}
          >
            Match a note
          </button>
        </div>
        {target !== null && <Piano selected={target} onPick={pick} />}
        <button
          type="button"
          className="main-button"
          data-listening={status === 'listening' || undefined}
          disabled={status === 'starting'}
          onClick={() => (status === 'listening' ? session.stop() : void session.start())}
        >
          {status === 'idle' ? 'Start' : status === 'starting' ? 'Waiting for the mic…' : 'Stop'}
        </button>
      </footer>
    </>
  );
}
