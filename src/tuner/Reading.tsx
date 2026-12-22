import type { Verdict } from '../pitch/judge';
import { labelOf, nameOf } from '../pitch/notes';
import { Arrow } from '../ui/Arrow';
import { PRIVACY, PROBLEMS } from '../ui/problems';
import { useSettled } from '../ui/VoiceWords';
import type { TunerState } from './session';

type Message = { tone: 'plain' | 'on' | 'sharp' | 'flat'; words: string; hint: string; move?: 'up' | 'down' };

const count = (n: number, thing: string) => `${n === 1 ? 'one' : n} ${thing}${n === 1 ? '' : 's'}`;

function describe(verdict: Verdict): Message {
  switch (verdict.kind) {
    case 'on':
      return { tone: 'on', words: 'On pitch', hint: 'Hold it there.' };
    case 'sharp':
      return { tone: 'sharp', words: 'Sharp', hint: 'A little high. Ease down.', move: 'down' };
    case 'flat':
      return { tone: 'flat', words: 'Flat', hint: 'A little low. Lift up.', move: 'up' };
    case 'high':
      return { tone: 'sharp', words: 'Too high', hint: `Come down ${count(verdict.halfSteps, 'half step')}.`, move: 'down' };
    case 'low':
      return { tone: 'flat', words: 'Too low', hint: `Go up ${count(verdict.halfSteps, 'half step')}.`, move: 'up' };
    case 'octave': {
      const where = verdict.octaves > 0 ? 'above' : 'below';
      return {
        tone: 'plain',
        words: 'Right note',
        hint: `You’re ${count(Math.abs(verdict.octaves), 'octave')} ${where} ${labelOf(verdict.note)}.`,
      };
    }
  }
}

function messageFor(state: TunerState): Message {
  const { problem, status, verdict, playing, noisy, target } = state;
  if (problem) return { tone: 'plain', words: PROBLEMS[problem][0], hint: PROBLEMS[problem][1] };
  if (playing) return { tone: 'plain', words: 'Listen', hint: status === 'listening' ? 'Then sing it back.' : 'Tap Start to sing it back.' };
  if (status !== 'listening') {
    return {
      tone: 'plain',
      words: target === null ? 'See where your voice lands' : 'Match a note',
      hint: PRIVACY,
    };
  }
  if (verdict) return describe(verdict);
  if (noisy) return { tone: 'plain', words: 'It’s noisy here', hint: 'Find a quieter spot, or hold the phone closer.' };
  return {
    tone: 'plain',
    words: 'Sing or hum a note',
    hint: target === null ? 'Any note that feels easy.' : `Aim for ${labelOf(target)}.`,
  };
}

export function Reading({ state }: { state: TunerState }) {
  const { tone, words, hint, move } = messageFor(state);
  const { verdict } = state;
  const note = verdict?.note ?? state.target;
  const name = note === null ? null : nameOf(note);
  const cents = verdict && 'cents' in verdict ? Math.round(verdict.cents) : null;
  const announcement = useSettled(`${words}. ${hint}`);

  return (
    <section className="reading" data-tone={tone} data-resting={state.resting || undefined}>
      {name && (
        <div className="note" aria-hidden="true">
          {name.letter}
          <span className="note-marks">
            <span className="accidental">{name.accidental}</span>
            <span>{name.octave}</span>
          </span>
        </div>
      )}
      <div className="words" aria-hidden="true">
        <p className="verdict">
          {words}
          {move && <Arrow move={move} />}
        </p>
        <p className="hint">{hint}</p>
        {cents !== null && (
          <p className="cents">
            {cents > 0 ? '+' : cents < 0 ? '−' : ''}
            {Math.abs(cents)} cents
          </p>
        )}
      </div>
      <p className="visually-hidden" role="status">
        {announcement}
      </p>
    </section>
  );
}
