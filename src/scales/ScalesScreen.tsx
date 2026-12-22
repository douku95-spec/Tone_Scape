// Choosing a scale, then learning it in three steps: listen, echo, solo.
import { useEffect, useRef, useState } from 'react';
import { studio } from '../audio/studio';
import {
  ascend,
  defaultKey,
  keyFor,
  keysFor,
  MODES,
  modeById,
  upAndDown,
  type Key,
  type Mode,
  type ModeId,
  type Step,
} from '../music/scales';
import { TOLERANCES } from '../pitch/judge';
import { Echo } from '../practice/echo';
import { Guided } from '../practice/guided';
import { scalePractised, soloSung } from '../progress/actions';
import { FULL_SCALE } from '../progress/model';
import { store, useProgress } from '../progress/store';
import { today } from '../progress/streak';
import { Choice } from '../ui/Choice';
import { Header } from '../ui/Header';
import { PRIVACY } from '../ui/problems';
import { useAway } from '../ui/useAway';
import { CompareView } from './CompareView';
import { EchoView } from './EchoView';
import { BEAT, comparePlan, listenPlan, soloPlan } from './plans';
import { TimedView } from './TimedView';

export type Practice = { mode: Mode; key: Key; steps: Step[] };

type Activity = Practice &
  (
    | { kind: 'listen' | 'solo'; session: Guided }
    | { kind: 'echo'; session: Echo }
    | { kind: 'compare'; session: Guided; parent: Step[] }
  );

export type ActivityKind = Activity['kind'];

/** Remembered while the app is open, so switching tabs keeps your place. */
let lastMode: ModeId = 'ionian';
let lastPc: number | null = null;

export function ScalesScreen() {
  const progress = useProgress();
  const { settings } = progress;
  const range = progress.range!;
  const [modeId, setModeId] = useState(lastMode);
  const [pc, setPc] = useState(lastPc);
  const [activity, setActivity] = useState<Activity | null>(null);
  const current = useRef<Activity | null>(null);
  const [bestBefore, setBestBefore] = useState(0);

  const mode = modeById(modeId);
  const key = (pc === null ? null : keyFor(mode, pc, range)) ?? defaultKey(mode, range);

  useEffect(() => () => current.current?.session.stop(), []);
  useAway(() => close());

  function close() {
    current.current?.session.stop();
    current.current = null;
    setActivity(null);
  }

  /** Call from a tap, so the browser allows sound and the mic. */
  function begin(kind: ActivityKind) {
    if (!key) return;
    current.current?.session.stop();
    studio.context();
    const tolerance = TOLERANCES[settings.tolerance];
    const beat = BEAT[settings.speed];
    const steps = upAndDown(mode, key, settings.noteNames);
    const practice = { mode, key, steps };
    let next: Activity;

    if (kind === 'echo') {
      const session = new Echo(steps.map((s) => s.note), {
        tolerance,
        headphones: settings.headphones,
        onDone: (_, heard) => {
          if (heard) store.update((p) => scalePractised(p, today()));
        },
      });
      next = { ...practice, kind, session };
    } else if (kind === 'compare') {
      const parent = ascend(modeById(mode.parent!), key, settings.noteNames);
      const plan = comparePlan(parent, ascend(mode, key, settings.noteNames), beat);
      next = { ...practice, kind, parent, session: new Guided(plan, { listen: false, needsMic: false, tolerance }) };
    } else {
      const solo = kind === 'solo';
      const session = new Guided((solo ? soloPlan : listenPlan)(steps, beat), {
        listen: solo,
        needsMic: solo,
        tolerance,
        onDone: (results, heard) => {
          if (!solo || !heard) return;
          const score = results.filter((r) => r?.kind === 'on').length;
          setBestBefore(store.progress.stats.scaleBest[mode.id] ?? 0);
          store.update((p) => soloSung(p, mode.id, key.pc, score, steps.length, today()));
        },
      });
      next = { ...practice, kind, session };
    }

    current.current = next;
    setActivity(next);
    void next.session.start();
  }

  if (activity) {
    const props = { onClose: close, onAgain: () => begin(activity.kind) };
    if (activity.kind === 'echo') return <EchoView practice={activity} session={activity.session} {...props} />;
    if (activity.kind === 'compare') {
      return <CompareView practice={activity} parent={activity.parent} session={activity.session} onClose={close} />;
    }
    return (
      <TimedView
        practice={activity}
        session={activity.session}
        solo={activity.kind === 'solo'}
        bestBefore={bestBefore}
        {...props}
      />
    );
  }

  const keys = keysFor(mode, range);

  return (
    <>
      <Header title="Scales and modes" />
      <div className="scroll">
        <div className="mode-list" role="radiogroup" aria-label="Scale">
          {MODES.map((m, i) => (
            <button
              key={m.id}
              type="button"
              role="radio"
              aria-checked={m.id === modeId}
              onClick={() => setModeId((lastMode = m.id))}
            >
              <span className="mode-number">{i + 1}</span>
              <span>
                <strong>
                  {m.name}
                  {m.aka && <span className="aka"> ({m.aka})</span>}
                </strong>
                <span className="change">{m.change}</span>
              </span>
              {progress.stats.scaleBest[m.id] !== undefined && (
                <span className="best">
                  {progress.stats.scaleBest[m.id]}/{FULL_SCALE}
                  <span className="visually-hidden"> best solo</span>
                </span>
              )}
            </button>
          ))}
        </div>

        <h2 className="label">Key</h2>
        <div className="chips" role="radiogroup" aria-label="Key">
          {keys.map((k) => (
            <button
              key={k.pc}
              type="button"
              role="radio"
              aria-checked={k.pc === key?.pc}
              data-short={!k.full || undefined}
              onClick={() => setPc((lastPc = k.pc))}
            >
              {k.name}
              {!k.full && <small>5 notes</small>}
            </button>
          ))}
        </div>
        {key && !key.full && (
          <p className="note-text">A whole octave of {key.name} doesn’t fit your range, so you’ll sing five notes.</p>
        )}

        <h2 className="label">Speed</h2>
        <Choice
          label="Speed"
          value={settings.speed}
          options={[
            ['slow', 'Slow'],
            ['medium', 'Medium'],
            ['fast', 'Fast'],
          ]}
          onChange={(speed) => store.setSettings({ speed })}
        />
        <label className="check">
          <input
            type="checkbox"
            checked={settings.headphones}
            onChange={(e) => store.setSettings({ headphones: e.target.checked })}
          />
          <span>
            I’m wearing headphones
            <small>The note keeps sounding while you echo it.</small>
          </span>
        </label>
        <p className="note-text">{PRIVACY}</p>
      </div>

      <footer className="dock">
        {mode.parent && (
          <button type="button" className="text-button" onClick={() => begin('compare')}>
            Compare with {mode.parent === 'ionian' ? 'major' : 'natural minor'}
          </button>
        )}
        <div className="steps">
          {(
            [
              ['listen', 'Listen', 'Hear it'],
              ['echo', 'Echo', 'Note by note'],
              ['solo', 'Solo', 'On your own'],
            ] as const
          ).map(([kind, name, what], i) => (
            <button key={kind} type="button" className="step-button" disabled={!key} onClick={() => begin(kind)}>
              <strong>
                {i + 1} {name}
              </strong>
              <small>{what}</small>
            </button>
          ))}
        </div>
      </footer>
    </>
  );
}
