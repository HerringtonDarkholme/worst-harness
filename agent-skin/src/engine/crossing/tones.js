// The sounds of the ways between the worlds, computed from nothing: no recordings, no downloads. Each is made of what is seen on the way, and a little different every time.
//   render(name, { seed, turn, rate }) -> { way: [left, right], from, to, end: [left, right], fade }
// `way` begins with the first picture. From `from` to `to` (seconds) it goes round without being heard to, for as long as the new world takes. `end` begins with the moment when the way opens, and the first part goes within `fade`.
// It is pure arithmetic on arrays and runs in a worker of its own (tones-worker.js), ahead of time: while a world is built nothing is computed.
const TAU = 2 * Math.PI, unit = (x) => Math.min(1, Math.max(0, x)), ease = (x) => { const k = unit(x); return k * k * (3 - 2 * k); };
export const chance = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const STEP = 32; // what moves slowly is worked out for so many samples at once

/** The tools, for one rate and one throw of the dice */
const desk = (R, r) => {
  const buf = (sec) => new Float32Array(Math.ceil(sec * R)), track = (sec) => [buf(sec), buf(sec)];
  const hiss = (sec) => { const x = buf(sec); for (let i = 0; i < x.length; i++) x[i] = r() * 2 - 1; return x; };
  /** A filter with two poles whose middle may move: f is a number or f(t). type: 0 low, 1 band, 2 high */
  const pass = (x, type, f, q = 0.7) => { let a = 0, b = 0, g = 0, c = 0; const k = 1 / q, move = typeof f === "function"; for (let i = 0; i < x.length; i++) { if (i % STEP === 0 && (move || !i)) { g = Math.tan(Math.PI * Math.min(move ? f(i / R) : f, R * 0.42) / R); c = 1 / (1 + g * (g + k)); } const h = (x[i] - b * (g + k) - a) * c, m = g * h + b, l = g * m + a; b = g * h + m; a = g * m + l; x[i] = type === 0 ? l : type === 1 ? m * k : h; } return x; };
  const low = (x, f, q) => pass(x, 0, f, q), band = (x, f, q = 1) => pass(x, 1, f, q), high = (x, f, q) => pass(x, 2, f, q);
  /** Its strength follows f(t) */ const shape = (x, f) => { let v = f(0); for (let i = 0; i < x.length; i += STEP) { const w = f((i + STEP) / R), n = Math.min(STEP, x.length - i); for (let j = 0; j < n; j++) x[i + j] *= v + ((w - v) * j) / STEP; v = w; } return x; };
  /** For short things: every sample */ const dies = (x, len, rise = 0.0005) => { for (let i = 0; i < x.length; i++) x[i] *= Math.exp(-i / R / len) * Math.min(1, i / R / rise); return x; };
  /** A body that was struck: a tone that dies away within len; bend: it begins so many times higher */ const mode = (x, f, len, g, { at = 0, bend = 1, fall = 0.01, rise = 0.0006 } = {}) => { let p = 0; const o = Math.round(at * R), n = Math.min(x.length - o, Math.ceil(len * 1.1 * R)); for (let i = 0; i < n; i++) { const t = i / R; p += (TAU * f * (bend === 1 ? 1 : 1 + (bend - 1) * Math.exp(-t / fall))) / R; x[i + o] += g * Math.sin(p) * Math.exp((-6.91 * t) / len) * Math.min(1, t / rise); } return x; };
  const add = (x, y, g = 1, at = 0) => { const o = Math.round(at * R); for (let i = Math.max(0, -o); i < y.length && i + o < x.length; i++) x[i + o] += g * y[i]; return x; };
  /** One sound into the track, at its place: pan -1..1, a number or pan(t) */ const put = (t, y, g = 1, at = 0, pan = 0) => { const o = Math.round(at * R), move = typeof pan === "function"; let a = 0, b = 0; for (let i = 0; i < y.length && i + o < t[0].length; i++) { if (i % STEP === 0 && (move || !i)) { const p = ((move ? pan(i / R) : pan) + 1) * Math.PI / 4; a = Math.cos(p) * g; b = Math.sin(p) * g; } if (i + o < 0) continue; t[0][i + o] += y[i] * a; t[1][i + o] += y[i] * b; } return t; };
  const soft = (x, s = 0.01) => { const n = Math.min(x.length, Math.round(s * R)); for (let i = 0; i < n; i++) x[x.length - 1 - i] *= i / n; return x; };
  /** The room around it: eight walls that answer each other, `len` seconds, dark */ const room = (t, len, wet, dark = 3200) => { const D = [1031, 1327, 1523, 1801, 2137, 2399, 2741, 3109].map((d) => Math.round((d * R) / 48000)), L = D.map((d) => new Float32Array(d)), at = D.map(() => 0), s = D.map(() => 0), back = D.map((d) => 10 ** ((-3 * d) / R / len)), k = 1 - Math.exp((-TAU * dark) / R), o = new Float32Array(8);
    for (let i = 0; i < t[0].length; i++) { let sum = 0; for (let j = 0; j < 8; j++) { s[j] += k * (L[j][at[j]] - s[j]); o[j] = s[j] * back[j]; sum += o[j]; } sum /= 4; const a = t[0][i], b = t[1][i]; for (let j = 0; j < 8; j++) { L[j][at[j]] = (j % 2 ? b : a) + o[j] - sum; if (++at[j] === D[j]) at[j] = 0; } t[0][i] = a + wet * (o[0] - o[2] + o[4] - o[6]); t[1][i] = b + wet * (o[1] - o[3] + o[5] - o[7]); } return t; };
  /** The stretch from..to can go round: its end flows into what lies before its beginning */ const ring = (t, from, to, over = 0.5) => { const n = Math.round(over * R), a = Math.round(from * R) - n, b = Math.round(to * R) - n; for (const x of t) for (let i = 0; i < n; i++) { const k = ((i + 0.5) / n) * Math.PI / 2; x[b + i] = x[b + i] * Math.cos(k) + x[a + i] * Math.sin(k); } return t; };
  return { R, r, buf, track, hiss, low, band, high, shape, dies, mode, add, put, soft, room, ring, vary: (a) => 1 + (r() - 0.5) * a, between: (a, b) => a + (b - a) * r() };
};
const mix = (t, u, g = 1) => { for (const c of [0, 1]) { const n = Math.min(t[c].length, u[c].length); for (let i = 0; i < n; i++) t[c][i] += g * u[c][i]; } return t; };

// ---- Night Shift: the key turns, a relay takes hold, the pump behind the seats fills the line, and the lamps of the road go by. The motor is not in it: the starter is the first thing that the world itself says (themes/cockpit/score.js)
const SPACE = 260 / 28; // metres between two lamps of the road (car.js)
const car = (d) => {
  const { r, R, track, hiss, low, band, high, shape, dies, mode, add, put, soft, ring, vary, between, buf } = d, COVER = 0.95, FROM = 1.7, TO = 8.1, END = 2.6, L = TO - FROM, wide = between(0.9, 1.1), even = (f) => Math.round(f * L) / L; // whole turns in the stretch that goes round
  /** A notch in the lock: two small pieces of steel, and the column that carries them */ const notch = (heavy) => { const x = buf(0.12), k = vary(0.08); add(x, dies(band(hiss(0.012), 2900 * k, 1.3), 0.0022, 0.0003), 0.9); for (const [f, len, g] of [[1720, 0.022, 0.20], [2890, 0.016, 0.10], [640, 0.030, 0.22]]) mode(x, f * k * vary(0.03), len, g); mode(x, 172 * k, 0.07, 0.75 * heavy, { bend: 1.6, fall: 0.006 }); return soft(low(x, 6200), 0.01); };
  const relay = () => { const x = buf(0.05); add(x, dies(band(hiss(0.006), 1900 * vary(0.1), 1.4), 0.0013, 0.0002), 0.8); mode(x, 930 * vary(0.05), 0.016, 0.3); return soft(x, 0.01); };
  /** The pump: a small electric motor far behind, felt more than heard. speed 0..1, and the harmonics of its few blades */ const high_ = between(196, 214), turns = [high_, high_ * 1.004].map(even);
  const pump = (sec, speed, loud, at = 0) => { const x = buf(sec), wave = [1, 0.62, 0.30, 0.34, 0.13, 0.08]; let a = 0, b = 0; for (let i = 0; i < x.length; i++) { const t = i / R, v = t < at ? 0 : speed(t); a += (turns[0] * v) / R; b += (turns[1] * v) / R; let y = 0; for (let h = 0; h < 6; h++) y += wave[h] * (Math.sin(TAU * (h + 1) * a) + 0.6 * Math.sin(TAU * (h + 1) * b + h)); x[i] = y * 0.4; } add(x, band(hiss(sec), 1150, 1.2), 0.35); high(low(x, (t) => 300 + 700 * (t < at ? 0 : speed(t)), 0.7), 120); return shape(x, loud); };
  /** The air and the road, for a speed of 0 to 1. The lamps go by on both sides, as many as are seen */
  const rush = (sec, speed, gone = 0) => { const t = track(sec); let way = gone; const lamp = new Float32Array(Math.ceil((sec * R) / STEP) + 2); for (let i = 0; i < lamp.length; i++) { way += (118 * wide * speed((i * STEP) / R) * STEP) / R / SPACE; lamp[i] = way; }
    for (const c of [0, 1]) { const by = (u) => { const p = (lamp[Math.round((u * R) / STEP)] + c / 2) % 1; return 0.5 - 0.5 * Math.cos(TAU * p ** 0.6); }, v = speed;
      add(t[c], shape(low(hiss(sec), 230), (u) => 0.9 * v(u) ** 0.7)); add(t[c], shape(band(hiss(sec), (u) => 330 + 420 * v(u), 0.7), (u) => 0.34 * v(u) ** 1.2 * (0.72 + 0.5 * by(u) * v(u)))); add(t[c], shape(band(hiss(sec), (u) => 620 + 1150 * v(u), 0.8), (u) => 0.17 * v(u) ** 2 * (0.35 + 1.15 * by(u)))); add(t[c], shape(low(band(hiss(sec), 2700, 0.5), 5000), (u) => 0.035 * v(u))); }
    return t; };
  /** Another car goes by */ const by = (t, at, side, g) => { const len = between(0.75, 1.05), x = band(hiss(len), (u) => 1300 * (0.36 ** (u / len)), 0.7), y = buf(len), f = 118 * vary(0.2); let p = 0; for (let i = 0; i < y.length; i++) { const u = i / y.length; p += (f * (1 - 0.26 * ease((u - 0.3) / 0.35))) / R; y[i] = 2 * (p % 1) - 1; } add(x, low(y, (u) => 900 - 500 * u / len), 0.35); put(t, shape(x, (u) => { const k = u / len; return k < 0.42 ? (k / 0.42) ** 2.2 : ease((1 - k) / 0.58) ** 1.4; }), g, at, (u) => side * (0.15 + 0.8 * u / len)); };
  const go = (t) => Math.min(1, t / COVER / 0.8) ** 2.2, way = ring(rush(TO, go), FROM, TO, 0.5); let side = r() < 0.5 ? -1 : 1; for (const x of way) for (let i = 0; i < x.length; i++) x[i] *= 0.62;
  by(way, between(0.46, 0.62), side, 0.17); for (let t = FROM + between(0.1, 0.5); t < TO - 1.1; t += between(1.3, 2.2)) by(way, t, (side = -side), between(0.10, 0.18));
  const click = between(0.10, 0.13); put(way, notch(0.8), 0.50, 0.012, 0.16); put(way, notch(1), 0.62, click, 0.14); put(way, relay(), 0.34, click + between(0.05, 0.07), -0.3);
  const spin = (t) => (t < 0.62 ? 0.35 + 0.65 * ease((t - 0.18) / 0.42) : 1); put(way, pump(TO, spin, (t) => 0.42 * ease((t - 0.18) / 0.12) * (1 - 0.35 * ease((t - 0.6) / 0.6)), 0.18), 1, 0, 0.05);
  // the starter takes the current: the pump sinks, the lamps come slower, and the road is the one of the world
  const out = (t) => 1 - ease((t - 0.7) / (END - 0.75)), end = rush(END, (t) => 0.24 + 0.76 * (1 - ease(t / 0.9)), r()); for (const x of end) for (let i = 0; i < x.length; i++) x[i] *= 0.62; by(end, between(0.18, 0.3), -side, 0.12); for (const x of end) shape(x, out);
  put(end, pump(0.5, (t) => 1 - 0.45 * ease(t / 0.35), (t) => 0.27 * (1 - ease((t - 0.05) / 0.4))), 1, 0, 0.05); return { way, from: FROM, to: TO, end, fade: 0.14, loud: 0.3 };
};

export const WAYS = { cockpit: car };
export function render(name, { seed = 1, turn = 0, rate = 48000 } = {}) {
  const make = WAYS[name]; if (!make) return null; const { loud, ...out } = make(desk(rate, chance(seed * 7919 + turn * 31 + 13)), turn, seed);
  // it begins and ends in silence, whatever happened in between, and lies beside the music of the worlds
  for (const t of [out.way, out.end]) for (const x of t) { const a = Math.round(0.004 * rate), b = Math.round(0.08 * rate); for (let i = 0; i < x.length; i++) x[i] *= loud; for (let i = 0; i < a; i++) x[i] *= t === out.way ? i / a : 1; if (t === out.end) for (let i = 0; i < b; i++) x[x.length - 1 - i] *= i / b; } return out;
}
