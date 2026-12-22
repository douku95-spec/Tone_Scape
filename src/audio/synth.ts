// Tones made on the spot: a stand-in for the piano until its recordings have
// loaded, and the little sounds that celebrate the quiz and medals.
import { midiToHz } from '../pitch/notes';

// Each overtone is quieter and dies away sooner than the one below it, which
// gives a soft piano-like note.
const OVERTONES = [1, 0.5, 0.28, 0.14, 0.07];

export function playSynth(ctx: AudioContext, note: number, at: number, seconds: number, gain = 0.32): () => void {
  const out = new GainNode(ctx, { gain });
  out.connect(ctx.destination);

  const oscillators = OVERTONES.map((loudness, i) => {
    const osc = new OscillatorNode(ctx, { frequency: midiToHz(note) * (i + 1) });
    const envelope = new GainNode(ctx, { gain: 0 });
    envelope.gain.setValueAtTime(0, at);
    envelope.gain.linearRampToValueAtTime(loudness, at + 0.012);
    envelope.gain.setTargetAtTime(0, at + 0.012, seconds / (3 + i));
    osc.connect(envelope).connect(out);
    osc.start(at);
    osc.stop(at + seconds);
    return osc;
  });
  out.gain.setValueAtTime(gain, at + Math.max(0.02, seconds - 0.15));
  out.gain.linearRampToValueAtTime(0, at + seconds);
  oscillators[0].onended = () => out.disconnect();

  return () => {
    out.gain.cancelScheduledValues(ctx.currentTime);
    out.gain.setTargetAtTime(0, ctx.currentTime, 0.015);
    oscillators.forEach((osc) => osc.stop(ctx.currentTime + 0.1));
  };
}

export type Chime = 'right' | 'wrong' | 'win' | 'medal';

const CHIMES: Record<Chime, { notes: number[]; step: number; length: number }> = {
  right: { notes: [84, 91], step: 0.09, length: 0.35 },
  wrong: { notes: [55, 52], step: 0.14, length: 0.35 },
  win: { notes: [72, 76, 79, 84], step: 0.11, length: 0.5 },
  medal: { notes: [79, 83, 86, 91], step: 0.08, length: 0.6 },
};

/** Returns how many seconds the chime lasts. */
export function playChime(ctx: AudioContext, chime: Chime): number {
  const { notes, step, length } = CHIMES[chime];
  const start = ctx.currentTime + 0.02;
  notes.forEach((note, i) => playSynth(ctx, note, start + i * step, length, 0.14));
  return (notes.length - 1) * step + length;
}
