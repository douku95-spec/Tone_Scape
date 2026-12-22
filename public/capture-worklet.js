// Runs on the audio thread. Keeps the latest `size` samples and hands a copy
// to the app every `hop` samples, so slow drawing never drops sound.
class CaptureProcessor extends AudioWorkletProcessor {
  constructor(options) {
    super();
    const { size, hop } = options.processorOptions;
    this.ring = new Float32Array(size);
    this.hop = hop;
    this.write = 0;
    this.sinceLast = 0;
    this.filled = 0;
    this.running = true;
    this.port.onmessage = () => {
      this.running = false;
    };
  }

  process(inputs) {
    const channel = inputs[0][0];
    if (channel) {
      const { ring } = this;
      for (let i = 0; i < channel.length; i++) {
        ring[this.write] = channel[i];
        this.write = (this.write + 1) % ring.length;
      }
      this.filled = Math.min(ring.length, this.filled + channel.length);
      this.sinceLast += channel.length;

      if (this.sinceLast >= this.hop && this.filled === ring.length) {
        this.sinceLast = 0;
        const samples = new Float32Array(ring.length);
        samples.set(ring.subarray(this.write));
        samples.set(ring.subarray(0, this.write), ring.length - this.write);
        this.port.postMessage({ samples, time: currentTime }, [samples.buffer]);
      }
    }
    return this.running;
  }
}

registerProcessor('capture', CaptureProcessor);
