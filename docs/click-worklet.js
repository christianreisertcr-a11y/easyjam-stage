// Absolute, fractional sample deadlines. Only the sample actually played is rounded.
class StageClick extends AudioWorkletProcessor {
  constructor(options) {
    super();
    this.config = options.processorOptions;
    this.lead = this.config.count * this.config.beats;
    this.next = currentFrame + sampleRate * 0.04;
    this.beat = 0;
    this.sub = 0;
    this.age = Infinity;
    this.remaining = this.config.test ? 8 : Infinity;
    this.port.onmessage = ({ data }) => {
      if (data.stop) this.done = true;
      else this.pending = data;
    };
  }
  tick() {
    if (this.sub === 0 && this.pending) {
      if (this.pending.beats !== this.config.beats) {
        this.beat = 0;
        this.lead = 0;
      }
      this.config = this.pending;
      this.pending = null;
    }
    const { division, beats, bpm, accent, sound } = this.config;
    const strong = this.sub === 0 && this.beat === 0 && accent;
    const { boost, normal = 85, emphasis = 100 } = this.config;
    const base = strong ? emphasis / 100 : normal / 85;
    this.level = boost
      ? ((0.92 * (strong ? emphasis : normal)) / 100) * (this.sub ? 0.5 : 1)
      : Math.min(0.9, (this.sub ? 0.23 : strong ? 0.85 : 0.56) * base);
    if (boost) {
      this.freq =
        (sound === "Holz" ? 910 : sound === "Ping" ? 1350 : 2050) *
        (strong ? 1.32 : 1);
      this.length =
        sampleRate *
        (sound === "Holz" ? 0.042 : sound === "Ping" ? 0.048 : 0.027);
    } else {
      this.freq =
        (sound === "Holz" ? 830 : sound === "Ping" ? 1400 : 2300) *
        (strong ? 1.45 : 1);
      this.length =
        sampleRate *
        (sound === "Holz" ? 0.036 : sound === "Ping" ? 0.064 : 0.016);
    }
    this.age = 0;
    if (this.config.test) this.remaining--;
    if (this.sub === 0) {
      this.port.postMessage({
        beat: this.beat + 1,
        lead: this.lead,
        bpm,
        time: this.next / sampleRate,
      });
      if (this.lead) this.lead--;
    }
    this.next += (sampleRate * 60) / (bpm * division);
    if (++this.sub === division) {
      this.sub = 0;
      this.beat = (this.beat + 1) % beats;
    }
  }
  process(inputs, outputs) {
    if (this.done) return false;
    const out = outputs[0][0];
    for (let i = 0; i < out.length; i++) {
      if (currentFrame + i >= this.next) {
        if (!this.remaining) {
          this.port.postMessage({ end: true });
          return false;
        }
        this.tick();
      }
      if (this.age < this.length) {
        const t = this.age++ / sampleRate;
        const phase = 2 * Math.PI * this.freq * t;
        const wave =
          this.config.sound === "Holz"
            ? 0.72 * Math.sin(phase) + 0.28 * Math.sin(phase * 1.72)
            : Math.sin(phase);
        out[i] =
          this.level *
          wave *
          Math.min(1, t * 1200) *
          (this.config.boost
            ? Math.min(1, (this.length - this.age) / (sampleRate * 0.012)) *
              Math.exp((-1.35 * this.age) / this.length)
            : Math.exp((-8 * this.age) / this.length) *
              (1 - this.age / this.length));
      }
    }
    return true;
  }
}
registerProcessor("stage-click", StageClick);
