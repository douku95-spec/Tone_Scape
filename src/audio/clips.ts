// Recorded voice examples for lip trills and sirens. These are placeholders from
// freely licensed web recordings (see public/sounds/CREDITS.txt); replace the
// two files to change them.
import type { ClipName } from '../practice/plan';

const buffers = new Map<ClipName, AudioBuffer>();

async function load(name: ClipName): Promise<AudioBuffer> {
  const loaded = buffers.get(name);
  if (loaded) return loaded;
  const response = await fetch(`${import.meta.env.BASE_URL}sounds/voice/${name}.mp3`);
  if (!response.ok) throw new Error(`clip ${name}: ${response.status}`);
  const buffer = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(await response.arrayBuffer());
  buffers.set(name, buffer);
  return buffer;
}

export const loadClips = () =>
  Promise.all([load('lip-trill'), load('siren')]).catch((error) => console.warn('Voice examples not loaded.', error));

/** Plays a clip for at most `seconds` from `at`, and returns a way to cut it short. */
export function playClip(ctx: AudioContext, name: ClipName, at: number, seconds: number): () => void {
  const buffer = buffers.get(name);
  if (!buffer) {
    void loadClips();
    return () => {};
  }
  const source = new AudioBufferSourceNode(ctx, { buffer });
  source.connect(ctx.destination);
  source.onended = () => source.disconnect();
  source.start(at);
  source.stop(at + seconds);
  return () => source.stop(ctx.currentTime);
}
