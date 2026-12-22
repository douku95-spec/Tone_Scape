import { windowSizeFor } from '../pitch/detector';

export type MicProblem = 'insecure' | 'blocked' | 'missing' | 'busy' | 'failed';

export class MicError extends Error {
  constructor(readonly problem: MicProblem) {
    super(problem);
  }
}

export type Mic = { close: () => void };

type Handlers = {
  onSamples: (samples: Float32Array, time: number) => void;
  /** The phone took the mic away, for example for a call. */
  onLost: () => void;
};

async function requestStream(): Promise<MediaStream> {
  if (!window.isSecureContext || !navigator.mediaDevices) throw new MicError('insecure');
  try {
    // The browser's clean-up is tuned for speech and bends held notes.
    return await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
  } catch (error) {
    const name = error instanceof DOMException ? error.name : '';
    if (name === 'NotAllowedError') throw new MicError('blocked');
    if (name === 'NotFoundError') throw new MicError('missing');
    if (name === 'NotReadableError') throw new MicError('busy');
    throw new MicError('failed');
  }
}

export async function openMic(ctx: AudioContext, { onSamples, onLost }: Handlers): Promise<Mic> {
  const stream = await requestStream();
  const release = () => stream.getTracks().forEach((track) => track.stop());

  try {
    await ctx.audioWorklet.addModule(`${import.meta.env.BASE_URL}capture-worklet.js`);
    await ctx.resume();

    const size = windowSizeFor(ctx.sampleRate);
    const source = ctx.createMediaStreamSource(stream);
    const rumbleFilter = new BiquadFilterNode(ctx, { type: 'highpass', frequency: 50 });
    const capture = new AudioWorkletNode(ctx, 'capture', { processorOptions: { size, hop: size / 4 } });
    // Some browsers only run nodes that lead to the speakers, so connect
    // through a silent gain.
    const silence = new GainNode(ctx, { gain: 0 });
    source.connect(rumbleFilter).connect(capture).connect(silence).connect(ctx.destination);

    capture.port.onmessage = ({ data }) => onSamples(data.samples, data.time);
    stream.getAudioTracks()[0].onended = onLost;

    return {
      close: () => {
        capture.port.onmessage = null;
        capture.port.postMessage('stop');
        for (const node of [source, rumbleFilter, capture, silence]) node.disconnect();
        release();
      },
    };
  } catch (error) {
    release();
    throw error;
  }
}
