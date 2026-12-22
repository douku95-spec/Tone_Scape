// The one-minute check: the lowest and highest notes held comfortably.
import { useEffect, useState } from 'react';
import { MicError, type MicProblem } from '../audio/mic';
import { studio } from '../audio/studio';
import { HeldNotes, NARROWEST, PRESETS, type VoiceRange } from '../music/range';
import { labelOf } from '../pitch/notes';
import { store } from '../progress/store';
import { Header } from '../ui/Header';
import { PROBLEMS } from '../ui/problems';
import { useAway } from '../ui/useAway';
import { VoiceWords, type Words } from '../ui/VoiceWords';

type Step = 'start' | 'low' | 'high' | 'result';
type Found = { step: Step; low: number; high: number; last: number | null };

const BEGIN: Found = { step: 'start', low: 0, high: 0, last: null };

/** Takes in a note that has just been held. */
function take(found: Found, note: number): Found {
  if (found.step === 'start') return { step: 'low', low: note, high: note, last: note };
  if (found.step === 'low') return { ...found, low: Math.min(found.low, note), last: note };
  if (found.step === 'high') return { ...found, high: Math.max(found.high, note), last: note };
  return found;
}

export function saveRange(range: VoiceRange) {
  store.update((p) => ({ ...p, range }));
}

/** Call `studio.context()` from the tap that opens this, so iPhones allow audio. */
export function RangeCheck({ onDone, onCancel }: { onDone: () => void; onCancel: () => void }) {
  const [found, setFound] = useState(BEGIN);
  const [hearing, setHearing] = useState<number | null>(null);
  const [problem, setProblem] = useState<MicProblem | 'lost' | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let over = false;
    let close = () => {};
    const held = new HeldNotes();
    setProblem(null);
    studio
      .listen({
        onFrame: ({ t, steady }) => {
          setHearing(steady === null ? null : Math.round(steady));
          const note = held.push(t, steady);
          if (note !== null) setFound((f) => take(f, note));
        },
        onLost: () => setProblem('lost'),
      })
      .then((stop) => {
        if (over) stop();
        else close = stop;
      })
      .catch((error: unknown) => {
        if (over) return;
        if (!(error instanceof MicError)) console.error(error);
        setProblem(error instanceof MicError ? error.problem : 'failed');
      });
    return () => {
      over = true;
      close();
    };
  }, [attempt]);

  useAway(() => {
    studio.stopListening();
    setProblem('lost');
  });

  const { step, low, high, last } = found;
  const narrow = high - low < NARROWEST;

  function finish(range: VoiceRange) {
    saveRange(range);
    onDone();
  }

  let title: string;
  let words: Words;
  if (problem) {
    title = 'Check your range';
    words = { words: PROBLEMS[problem][0], hint: PROBLEMS[problem][1] };
  } else if (step === 'result') {
    title = 'Your range';
    words = narrow
      ? { words: 'That’s a small slice', hint: 'Try again, going a few notes further each way if it feels easy.' }
      : {
          words: `${labelOf(low)} to ${labelOf(high)}`,
          hint: 'Scales, warm-ups and quiz answers you sing will stay inside this.',
        };
  } else {
    title = { start: 'Step 1 of 3', low: 'Step 2 of 3', high: 'Step 3 of 3' }[step];
    const ask = {
      start: ['Sing a comfortable note', 'Any easy “ah”. Hold it for a second.'],
      low: ['Now go lower', 'Step down, holding each note. Stop before it feels forced.'],
      high: ['Now go higher', 'Step up, holding each note. Stop before it feels tight.'],
    }[step];
    words = { words: ask[0], hint: ask[1], big: hearing === null ? '–' : labelOf(hearing) };
  }

  return (
    <>
      <Header title={title} onBack={onCancel} backLabel="Cancel range check" />
      <div className="range-check">
        <VoiceWords {...words} />
        {!problem && step !== 'result' && (
          <p className="note-text" role="status">
            {step === 'start'
              ? 'Listening…'
              : step === 'low'
                ? `Lowest held so far: ${labelOf(low)}${last === low ? ' ✓' : ''}`
                : `Highest held so far: ${labelOf(high)}${last === high ? ' ✓' : ''}`}
          </p>
        )}
      </div>
      <footer className="dock">
        {problem ? (
          <>
            <button type="button" className="main-button" onClick={() => setAttempt((n) => n + 1)}>
              Try again
            </button>
            <button type="button" className="button wide" onClick={() => finish(PRESETS.low)}>
              I have a low voice
            </button>
            <button type="button" className="button wide" onClick={() => finish(PRESETS.high)}>
              I have a high voice
            </button>
          </>
        ) : step === 'result' ? (
          <div className="pair">
            <button type="button" className={narrow ? 'main-button' : 'button'} onClick={() => setFound(BEGIN)}>
              Check again
            </button>
            {!narrow && (
              <button type="button" className="main-button" onClick={() => finish({ low, high, source: 'check' })}>
                Use this
              </button>
            )}
          </div>
        ) : (
          step !== 'start' && (
            <button
              type="button"
              className="main-button"
              onClick={() => setFound({ ...found, step: step === 'low' ? 'high' : 'result', last: null })}
            >
              {step === 'low' ? 'That’s my lowest' : 'That’s my highest'}
            </button>
          )
        )}
      </footer>
    </>
  );
}
