import { useEffect, useRef, type KeyboardEvent } from 'react';
import { isNatural, labelOf, nameOf, spokenNameOf } from '../pitch/notes';

const LOWEST = 36; // C2
const HIGHEST = 84; // C6
const KEYS = Array.from({ length: HIGHEST - LOWEST + 1 }, (_, i) => LOWEST + i);

type Props = { selected: number; onPick: (note: number) => void };

export function Piano({ selected, onPick }: Props) {
  const scroller = useRef<HTMLDivElement>(null);
  const selectedKey = () => scroller.current!.querySelector<HTMLElement>('[aria-checked="true"]')!;

  useEffect(() => {
    const key = selectedKey();
    const box = scroller.current!;
    box.scrollLeft = key.offsetLeft + key.offsetWidth / 2 - box.clientWidth / 2;
  }, []);

  function onKeyDown(event: KeyboardEvent) {
    const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    onPick(Math.min(HIGHEST, Math.max(LOWEST, selected + step)));
    requestAnimationFrame(() => selectedKey().focus());
  }

  return (
    <div className="piano" ref={scroller} role="radiogroup" aria-label="Note to match" onKeyDown={onKeyDown}>
      <div className="keys">
        {KEYS.map((note) => (
          <button
            key={note}
            type="button"
            role="radio"
            aria-checked={note === selected}
            aria-label={spokenNameOf(note)}
            tabIndex={note === selected ? 0 : -1}
            className={isNatural(note) ? 'key natural' : 'key accidental'}
            onClick={() => onPick(note)}
          >
            {(note === selected || nameOf(note).letter + nameOf(note).accidental === 'C') && (
              <span aria-hidden="true">{labelOf(note)}</span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
