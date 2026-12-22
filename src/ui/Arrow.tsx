/** Which way to move the voice. Shown with a word, so colour is never alone. */
export function Arrow({ move }: { move: 'up' | 'down' }) {
  return (
    <svg className="arrow" data-move={move} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 4v16M5 13l7 7 7-7" />
    </svg>
  );
}
