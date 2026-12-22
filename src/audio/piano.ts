// Recorded piano notes: Salamander Grand Piano by Alexander Holm, CC BY 3.0.
// One recording every three semitones, each played a little faster or slower to
// reach its neighbours.
import { playSynth } from './synth';

type Recording = {
  file: string;
  note: number;
  /** How far the recording is from equal temperament, so guide notes are exact. */
  cents: number;
  /** Loudest sample, used to even the recordings out. */
  peak: number;
};

const RECORDINGS: Recording[] = [
  { file: 'C2', note: 36, cents: 5, peak: 0.39 },
  { file: 'Ds2', note: 39, cents: 6, peak: 0.38 },
  { file: 'Fs2', note: 42, cents: 1, peak: 0.38 },
  { file: 'A2', note: 45, cents: 4, peak: 0.25 },
  { file: 'C3', note: 48, cents: -2, peak: 0.36 },
  { file: 'Ds3', note: 51, cents: 4, peak: 0.22 },
  { file: 'Fs3', note: 54, cents: 1, peak: 0.32 },
  { file: 'A3', note: 57, cents: 6, peak: 0.2 },
  { file: 'C4', note: 60, cents: 5, peak: 0.23 },
  { file: 'Ds4', note: 63, cents: 7, peak: 0.24 },
  { file: 'Fs4', note: 66, cents: 1, peak: 0.18 },
  { file: 'A4', note: 69, cents: 6, peak: 0.2 },
  { file: 'C5', note: 72, cents: 6, peak: 0.2 },
  { file: 'Ds5', note: 75, cents: 14, peak: 0.1 },
  { file: 'Fs5', note: 78, cents: 5, peak: 0.22 },
  { file: 'A5', note: 81, cents: 8, peak: 0.15 },
  { file: 'C6', note: 84, cents: 11, peak: 0.21 },
];

const buffers = new Map<number, AudioBuffer>();
let loading: Promise<void> | null = null;

/** Fetches and decodes the recordings. Safe to call more than once. */
export function loadPiano(): Promise<void> {
  loading ??= (async () => {
    // Decoding needs an audio context, but not one the singer has to tap first.
    const decoder = new OfflineAudioContext(1, 1, 44100);
    await Promise.all(
      RECORDINGS.map(async ({ file, note }) => {
        const response = await fetch(`${import.meta.env.BASE_URL}sounds/piano/${file}.mp3`);
        if (!response.ok) throw new Error(`piano ${file}: ${response.status}`);
        buffers.set(note, await decoder.decodeAudioData(await response.arrayBuffer()));
      }),
    );
  })().catch((error) => {
    console.warn('Using the built-in tone until the piano loads.', error);
    loading = null;
  });
  return loading;
}

const RELEASE_S = 0.15;

/** Plays a note for `seconds`, starting at `at`, and returns a way to cut it short. */
export function playPiano(ctx: AudioContext, note: number, at: number, seconds: number): () => void {
  const nearest = RECORDINGS.reduce((a, b) => (Math.abs(b.note - note) < Math.abs(a.note - note) ? b : a));
  const buffer = buffers.get(nearest.note);
  if (!buffer) {
    void loadPiano();
    return playSynth(ctx, note, at, seconds);
  }

  const source = new AudioBufferSourceNode(ctx, {
    buffer,
    playbackRate: 2 ** ((note - nearest.note - nearest.cents / 100) / 12),
  });
  const level = Math.min(3, 0.45 / nearest.peak);
  const out = new GainNode(ctx, { gain: level });
  const end = at + seconds;
  out.gain.setValueAtTime(level, Math.max(at, end - RELEASE_S));
  out.gain.linearRampToValueAtTime(0, end);
  source.connect(out).connect(ctx.destination);
  source.onended = () => out.disconnect();
  source.start(at);
  source.stop(end);

  return () => {
    out.gain.cancelScheduledValues(ctx.currentTime);
    out.gain.setTargetAtTime(0, ctx.currentTime, 0.015);
    source.stop(ctx.currentTime + 0.1);
  };
}
