// The words over the pitch guide: what to do, and how the voice is doing.
import { useEffect, useState, type ReactNode } from 'react';
import { Arrow } from './Arrow';

export type Words = {
  tone?: 'plain' | 'on' | 'sharp' | 'flat';
  words: string;
  hint?: string;
  move?: 'up' | 'down';
  /** A note name or count shown large beside the words. */
  big?: string;
};

export const LIVE: Record<'on' | 'sharp' | 'flat', Words> = {
  on: { tone: 'on', words: 'On pitch' },
  sharp: { tone: 'sharp', words: 'Sharp', move: 'down' },
  flat: { tone: 'flat', words: 'Flat', move: 'up' },
};

/** Repeats a message to screen readers only once it has settled. */
export function useSettled(text: string) {
  const [settled, setSettled] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setSettled(text), 800);
    return () => clearTimeout(timer);
  }, [text]);
  return settled;
}

export function VoiceWords({ tone = 'plain', words, hint, move, big, children }: Words & { children?: ReactNode }) {
  const announcement = useSettled(hint ? `${words}. ${hint}` : words);
  return (
    <section className="voice-words" data-tone={tone}>
      {big && (
        <div className="big" aria-hidden="true">
          {big}
        </div>
      )}
      <div className="words">
        <p className="verdict" aria-hidden="true">
          {words}
          {move && <Arrow move={move} />}
        </p>
        {hint && (
          <p className="hint" aria-hidden="true">
            {hint}
          </p>
        )}
        {children}
      </div>
      <p className="visually-hidden" role="status">
        {announcement}
      </p>
    </section>
  );
}
