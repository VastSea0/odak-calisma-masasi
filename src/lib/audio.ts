import type { Data } from "@/types";
let ctx: AudioContext | undefined,
  source: AudioBufferSourceNode | undefined,
  gain: GainNode | undefined;
export function unlock() {
  ctx ??= new AudioContext();
  void ctx.resume();
}
export function chime() {
  if (!ctx) return;
  const t = ctx.currentTime;
  [523.25, 659.25].forEach((f, i) => {
    const o = ctx!.createOscillator(),
      g = ctx!.createGain(),
      at = t + i * 0.2;
    o.frequency.value = f;
    g.gain.setValueAtTime(0.001, at);
    g.gain.exponentialRampToValueAtTime(0.1, at + 0.025);
    g.gain.exponentialRampToValueAtTime(0.001, at + 0.6);
    o.connect(g).connect(ctx!.destination);
    o.start(at);
    o.stop(at + 0.62);
  });
}
export function volume(v: number) {
  if (ctx && gain) gain.gain.setTargetAtTime(v * 0.32, ctx.currentTime, 0.05);
}
export function ambience(mode: Data["sound"], v: number) {
  source?.stop();
  source?.disconnect();
  gain?.disconnect();
  source = undefined;
  if (mode === "Kapalı" || !ctx) return;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate),
    samples = buffer.getChannelData(0);
  let brown = 0,
    b0 = 0,
    b1 = 0,
    b2 = 0;
  for (let i = 0; i < samples.length; i++) {
    const w = Math.random() * 2 - 1;
    brown = (brown + 0.02 * w) / 1.02;
    b0 = 0.99765 * b0 + w * 0.099046;
    b1 = 0.963 * b1 + w * 0.2965164;
    b2 = 0.57 * b2 + w * 1.0526913;
    samples[i] =
      mode === "Brown Noise"
        ? brown * 3.5
        : mode === "Pink Noise"
          ? (b0 + b1 + b2 + w * 0.1848) * 0.18
          : w;
  }
  source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  gain = ctx.createGain();
  gain.gain.value = v * 0.32;
  source.connect(gain).connect(ctx.destination);
  source.start();
}
