// Small synthesised effects. Silent until the player turns sound on.
export function createAudio() {
  let ctx = null, out = null, on = false, noise = null;
  const start = () => {
    ctx = new AudioContext();
    out = ctx.createGain(); out.gain.value = 0.35; out.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  };
  const env = (g, peak, attack, length) => {
    const t = ctx.currentTime;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + length);
  };
  const tone = (type, from, to, length, peak = 0.3, delay = 0) => setTimeout(() => {
    if (!on) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(from, ctx.currentTime);
    o.frequency.exponentialRampToValueAtTime(to, ctx.currentTime + length);
    env(g, peak, 0.01, length);
    o.connect(g).connect(out); o.start(); o.stop(ctx.currentTime + length);
  }, delay * 1000);
  const hiss = (from, to, length, peak = 0.4, attack = 0.01) => {
    const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    n.buffer = noise; f.type = "lowpass";
    f.frequency.setValueAtTime(from, ctx.currentTime);
    f.frequency.exponentialRampToValueAtTime(to, ctx.currentTime + length);
    env(g, peak, attack, length);
    n.connect(f).connect(g).connect(out); n.start(); n.stop(ctx.currentTime + length);
  };
  const sounds = {
    cast: () => { tone("triangle", 420, 1100, 0.18, 0.15); hiss(3000, 700, 0.2, 0.08); },
    hit: () => { tone("square", 170, 60, 0.16, 0.12); hiss(1800, 200, 0.2, 0.25); },
    summon: () => [220, 277, 330, 440].forEach((f, i) => tone("sine", f, f * 1.01, 0.7, 0.16, i * 0.09)),
    chant: () => [110, 164, 220].forEach((f) => tone("sawtooth", f, f * 1.03, 2.6, 0.05)),
    meteor: () => { hiss(900, 60, 1.5, 0.9); tone("sine", 95, 28, 1.3, 0.7); },
    hurt: () => { tone("sawtooth", 240, 70, 0.3, 0.2); hiss(1200, 150, 0.3, 0.35); },
    rest: () => [262, 330, 392, 523, 659].forEach((f, i) => tone("sine", f, f, 1.5, 0.1, i * 0.22)),
    win: () => [392, 523, 659, 784, 1047].forEach((f, i) => tone("triangle", f, f, 0.9, 0.17, i * 0.13)),
  };
  return {
    get on() { return on; },
    toggle() { if (!ctx) start(); on = !on; if (on) ctx.resume(); return on; },
    play(name) { if (on) sounds[name](); },
  };
}
