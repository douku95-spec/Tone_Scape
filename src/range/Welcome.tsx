// What a new singer sees first: find their range, or pick one and go.
import { studio } from '../audio/studio';
import { PRESETS } from '../music/range';
import { labelOf } from '../pitch/notes';
import { PRIVACY } from '../ui/problems';
import { saveRange } from './RangeCheck';

export function Welcome({ onCheck }: { onCheck: () => void }) {
  return (
    <>
      <div className="scroll center welcome">
        <h1>Tone Scope</h1>
        <p className="lead">Sing, and see whether you’re on pitch, sharp or flat.</p>
        <p>First, find the notes that suit your voice. Everything you sing stays inside them.</p>
        <p className="note-text">{PRIVACY}</p>
      </div>
      <footer className="dock">
        <button
          type="button"
          className="main-button"
          onClick={() => {
            studio.context();
            onCheck();
          }}
        >
          Check my range (1 minute)
        </button>
        {(['low', 'high'] as const).map((voice) => (
          <button key={voice} type="button" className="button wide" onClick={() => saveRange(PRESETS[voice])}>
            I have a {voice} voice · {labelOf(PRESETS[voice].low)} to {labelOf(PRESETS[voice].high)}
          </button>
        ))}
      </footer>
    </>
  );
}
