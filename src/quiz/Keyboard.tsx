// One octave of piano for naming notes.
import { isNatural, nameOf, spokenNameOf } from '../pitch/notes';

type Props = {
  /** Pitch classes that can be chosen. */
  inPlay: number[];
  disabled: boolean;
  /** The tapped key, and the right one once it is revealed. */
  picked: number | null;
  answer: number | null;
  onPick: (pc: number) => void;
};

const KEYS = Array.from({ length: 12 }, (_, pc) => pc);

export function Keyboard({ inPlay, disabled, picked, answer, onPick }: Props) {
  return (
    <div className="keyboard" role="group" aria-label="Name the note">
      {KEYS.map((pc) => {
        const note = 60 + pc;
        const { letter, accidental } = nameOf(note);
        const result = answer === null ? undefined : pc === answer ? 'right' : pc === picked ? 'wrong' : undefined;
        return (
          <button
            key={pc}
            type="button"
            className={isNatural(note) ? 'qkey natural' : 'qkey sharp-key'}
            style={{ '--place': KEYS.slice(0, pc).filter((k) => isNatural(60 + k)).length } as React.CSSProperties}
            disabled={disabled || !inPlay.includes(pc)}
            data-out={!inPlay.includes(pc) || undefined}
            data-result={result}
            aria-label={`${spokenNameOf(note).replace(/ 4$/, '')}${result ? `, ${result}` : ''}`}
            onClick={() => onPick(pc)}
          >
            {result && <span className="mark">{result === 'right' ? '✓' : '✗'}</span>}
            {inPlay.includes(pc) && `${letter}${accidental}`}
          </button>
        );
      })}
    </div>
  );
}
