import { silent, type Summary } from '../scales/plans';
import { Arrow } from './Arrow';

/** Which notes ran sharp or flat, in words with the arrow for which way to move. */
export function SummaryLists({ summary }: { summary: Summary }) {
  const rows = [
    ['sharp', 'Sharp', 'down', summary.sharp],
    ['flat', 'Flat', 'up', summary.flat],
    ['missed', 'Not heard', null, summary.missed],
  ] as const;

  if (silent(summary)) return null;

  return (
    <ul className="summary">
      {rows.map(
        ([tone, label, move, notes]) =>
          notes.length > 0 && (
            <li key={tone} data-tone={tone}>
              <strong>
                {label}
                {move && <Arrow move={move} />}
              </strong>
              <span>{notes.join(', ')}</span>
            </li>
          ),
      )}
    </ul>
  );
}
