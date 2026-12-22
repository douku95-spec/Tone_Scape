// A mode beside its parent scale, with the notes that differ picked out.
import { useSyncExternalStore } from 'react';
import { differences, modeById, type Step } from '../music/scales';
import type { Guided } from '../practice/guided';
import { Header } from '../ui/Header';
import type { Practice } from './ScalesScreen';
import { titleOf } from './view';

type Props = { practice: Practice; parent: Step[]; session: Guided; onClose: () => void };

export function CompareView({ practice, parent, session, onClose }: Props) {
  const state = useSyncExternalStore(session.subscribe, session.getState);
  const { mode, key, steps } = practice;
  const parentMode = modeById(mode.parent!);
  const changed = differences(mode);
  const top = (steps.length + 1) / 2;
  const rows = [
    { name: `${key.name} ${parentMode.aka}`, steps: parent, offset: 0, marks: false },
    { name: titleOf(practice), steps: steps.slice(0, top), offset: parent.length, marks: true },
  ];

  return (
    <>
      <Header title="Compare" onBack={onClose} backLabel="Back to scales" />
      <div className="scroll compare">
        <p className="lead">{mode.change}.</p>
        {rows.map((row) => (
          <section key={row.name}>
            <h2 className="label">{row.name}</h2>
            <ol className="compare-row">
              {row.steps.map((step, i) => {
                const differs = row.marks && changed.has(step.degree);
                const lower = differs && step.note < parent[i].note;
                return (
                  <li key={i} data-differs={differs || undefined} data-current={state.slot === row.offset + i || undefined}>
                    <strong>{step.name}</strong>
                    <small>{step.degree}</small>
                    {differs && (
                      <span className="shift">
                        <span aria-hidden="true">{lower ? '↓' : '↑'}</span>
                        <span className="visually-hidden">{lower ? 'lower' : 'higher'}</span>
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
          </section>
        ))}
        <p className="note-text">Arrows mark the notes that differ.</p>
      </div>
      <footer className="dock">
        <button
          type="button"
          className="main-button"
          disabled={state.status === 'running'}
          onClick={() => void session.restart()}
        >
          {state.status === 'running' ? 'Playing…' : 'Play both'}
        </button>
      </footer>
    </>
  );
}
