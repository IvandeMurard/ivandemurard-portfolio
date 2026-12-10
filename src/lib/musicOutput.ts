/** One Web Audio gain per media element, including Safari where media.volume is read-only. */
export class MusicOutput {
  private readonly gains: GainNode[];

  constructor(private readonly context: AudioContext | null, private readonly elements: HTMLAudioElement[]) {
    if (!context) {
      elements.forEach(element => { element.volume = 0; });
      this.gains = [];
      return;
    }
    this.gains = elements.map(element => {
      const gain = context.createGain();
      gain.gain.value = 0;
      element.volume = 1;
      context.createMediaElementSource(element).connect(gain);
      gain.connect(context.destination);
      return gain;
    });
  }

  resume() { return this.context?.resume() ?? Promise.resolve(); }

  level(index: number, volume: number, seconds = 0) {
    if (!this.context) {
      const element = this.elements[index];
      if (element) element.volume = Math.min(1, Math.max(0, volume));
      return;
    }
    const parameter = this.gains[index]?.gain;
    if (!parameter) return;
    const now = this.context.currentTime;
    // Hold an interrupted fade before replacing it, never let old ramps overwrite a slider move.
    if (typeof parameter.cancelAndHoldAtTime === "function") parameter.cancelAndHoldAtTime(now);
    else {
      const current = parameter.value;
      parameter.cancelScheduledValues(now);
      parameter.setValueAtTime(current, now);
    }
    const next = Math.min(1, Math.max(0, volume));
    if (seconds > 0) parameter.linearRampToValueAtTime(next, now + seconds);
    else parameter.setValueAtTime(next, now);
  }

  /** A short needle drop (about 300 ms of stylus contact and crackle), synthesised, so nothing extra downloads. */
  needleDrop(volume: number) {
    const ctx = this.context;
    if (!ctx || volume <= 0) return;
    const length = Math.floor(ctx.sampleRate * 0.32);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      const t = i / length;
      const thump = i < ctx.sampleRate * 0.012 ? Math.sin(i / 9) * (1 - i / (ctx.sampleRate * 0.012)) : 0;
      const hiss = (Math.random() * 2 - 1) * 0.18 * (1 - t);
      const pop = Math.random() < 0.0016 ? (Math.random() * 2 - 1) * 0.9 : 0;
      data[i] = (thump + hiss + pop) * (1 - t) ** 1.5;
    }
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    gain.gain.value = Math.min(0.35, volume * 0.4);
    source.buffer = buffer;
    source.connect(gain).connect(ctx.destination);
    source.start();
  }

  close() { void this.context?.close().catch(() => {}); }
}