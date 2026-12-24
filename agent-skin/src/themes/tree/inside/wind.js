// The wind is one thing for the whole view. Gusts come in from the left and cross the picture; everything that can move asks how strong the wind is at its place
// now, and answers in its own time through a spring. Calm in between is long and uneven, so no pattern can be recognised.
//   const wind = createWind({ still })   wind.update(dt, { mood })   wind.at(x)   0..about 1.4 at x (0 left .. 1 right)   wind.blow(power)   wind.now
//   moods: calm, think (light breeze), fast (steady and fresher), wait (it drops, all is quiet)
//   wind.mild(x): the same without a gust that was sent `apart` (mistral.js), for what must keep still: words and signs   wind.hush(): such a gust ends softly
//   wind.push(x): only such a gust: a steady push in its direction
//   springs(list): many small pendulums at once
const CROSS = 1.15, BASE = { calm: 0.07, think: 0.17, fast: 0.34, wait: 0.012 }, GAP = { calm: [9, 26], think: [7, 16], fast: [3, 8], wait: [1e9, 1e9] };
const smooth = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); }, hash = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
/** Smooth noise over time, -1..1. */
export const noise = (t, seed = 0) => { const i = Math.floor(t), f = t - i, k = f * f * (3 - 2 * f); return (hash(i + seed * 57.3) * (1 - k) + hash(i + 1 + seed * 57.3) * k) * 2 - 1; };

export function createWind({ still = false, random = Math.random } = {}) {
  let now = 0, base = BASE.calm * (still ? 0.08 : 1), next = 4 + random() * 5; const gusts = [];
  const shape = (g, x) => { const u = (now - g.at - x * CROSS) / g.len; return u <= 0 || u >= 1 ? 0 : g.power * smooth(u / g.rise) * (1 - smooth((u - g.rise) / (1 - g.rise))) * (0.8 + 0.2 * Math.sin(u * g.wave + g.seed)); };
  return {
    get now() { return now; }, get base() { return base; }, gusts,
    blow(power = 0.8, len = 3.6, more) { gusts.push({ at: now, power: still ? power * 0.03 : power, len, rise: 0.2 + random() * 0.14, wave: 11 + random() * 9, seed: random() * 6, ...more }); if (gusts.length > 6) gusts.shift(); },
    at(x) { let v = base * (0.62 + 0.38 * noise(now * 0.23 - x * 0.5, 3)); for (const g of gusts) v += shape(g, x); return Math.min(1.5, Math.max(0, v)); },
    mild(x) { let v = base * (0.62 + 0.38 * noise(now * 0.23 - x * 0.5, 3)); for (const g of gusts) if (!g.apart) v += shape(g, x); return Math.max(0, v); }, push(x) { let v = 0; for (const g of gusts) if (g.apart) v += shape(g, x); return Math.min(1.5, v); }, hush() { for (const g of gusts) if (g.apart) g.hush = true; },
    update(dt, { mood = "calm" } = {}) {
      now += dt; for (const g of gusts) if (g.hush) g.power *= Math.exp(-dt * 4); base += (BASE[mood] * (still ? 0.08 : 1) - base) * (1 - Math.exp(-dt * (mood === "wait" ? 1.6 : 0.8))); for (let i = gusts.length - 1; i >= 0; i--) if (now > gusts[i].at + gusts[i].len + CROSS + 0.2) gusts.splice(i, 1);
      if (mood === "wait") { for (const g of gusts) g.power *= Math.exp(-dt * 1.2); next = Math.max(next, now + 3); return; } const [a, b] = GAP[mood];
      if (now > next) { const big = random(); this.blow(0.28 + 0.62 * big * big, 2.6 + random() * 2.8); next = now + (random() < 0.3 ? 1.6 + random() * 1.5 : a + random() * (b - a)); } else if (next > now + b) next = now + a + random() * (b - a);
    },
  };
}
/** Pendulums: x (0..1 place), hz (own speed), damp, give (how far), lean (steady push), wild (restlessness), bend (how far a push of wind.push() holds it over), seed. out[i] is the swing. */
export function springs(list) {
  const n = list.length, out = new Float32Array(n), vel = new Float32Array(n), force = new Float32Array(n);
  return { out, vel, step(dt, wind) { const t = wind.now, pushed = wind.gusts.some((g) => g.apart), parts = Math.max(1, Math.ceil(Math.min(dt, 0.05) * 120 - 1e-6)), d = Math.min(dt, 0.05) / parts; for (let i = 0; i < n; i++) { const s = list[i], w = wind.at(s.x), k = (s.hz * 6.283) ** 2, c = 2 * s.damp * s.hz * 6.283; force[i] = w * s.give * (s.lean + s.wild * noise(t * (1.1 + 1.5 * w) * s.hz * 0.8 + s.seed, s.seed)); if (pushed && s.bend) force[i] = force[i] * (1 - 0.4 * Math.min(1, wind.push(s.x))) + wind.push(s.x) * s.bend * (0.86 + 0.14 * noise(t * 2.3 * s.hz + s.seed, s.seed + 2)); for (let q = 0; q < parts; q++) { vel[i] += ((force[i] - out[i]) * k - vel[i] * c) * d; out[i] += vel[i] * d; } } } };
}
