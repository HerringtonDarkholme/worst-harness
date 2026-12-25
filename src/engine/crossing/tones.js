// The sounds of the ways between the worlds, computed from nothing: no recordings, no downloads. Each is made of what is seen on the way, and a little different every time.
//   render(name, { seed, turn, rate }) -> { way: [left, right], from, to, end: [left, right], fade }     Falling Blocks: { open, steps: [[left, right], ...], drop, end }, played by what the picture says
// `way` begins with the first picture. From `from` to `to` (seconds) it goes round without being heard to, for as long as the new world takes. `end` begins with the moment when the way opens, and the first part goes within `fade`.
// It is pure arithmetic on arrays and runs in a worker of its own (tones-worker.js), ahead of time: while a world is built nothing is computed.
import { chance, desk, ease, hz, STEP, TAU, unit } from "./desk.js";
import encore from "./tones/encore.js";
import abyss from "./tones/abyss.js";
import season from "./tones/season.js";
import tower from "./tones/tower.js";
import kitchen from "./tones/kitchen.js";
import town from "./tones/town.js";
import pixel from "./tones/pixel.js";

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

// ---- The Tree: a breeze goes over the picture and wakes the leaves, they hang there in waves of wind, and a gust takes them
const tree = (d, turn) => {
  const { r, track, hiss, low, band, high, shape, dies, add, put, soft, ring, vary, between, R } = d, COVER = 0.95, WAVE = TAU / 2.6, FROM = 1.8, TO = FROM + 3 * WAVE, END = 3.1, dir = turn % 2 ? 1 : -1, phase = r() * TAU;
  const wave = (t) => 0.5 + 0.5 * Math.sin(t * 2.6 + phase), leaf = (len) => low(band(hiss(len * 5), between(2300, 5600), between(0.8, 1.4)), 7000);
  /** One leaf touches another */ const touch = (t, at, g, pan) => put(t, soft(dies(leaf(between(0.003, 0.014)), between(0.003, 0.012), 0.001)), g * between(0.35, 1), at, pan);
  /** One leaf rolls over and over as it flies by: its flat side opens and closes in the wind */ const flutter = (t, at, len, g, from, to) => { const f = between(11, 19), p = r(), x = low(band(hiss(len), between(1500, 3000), 0.8), 5200); put(t, shape(x, (u) => { const k = u / len; return Math.sin(Math.PI * unit(k)) ** 1.3 * (0.12 + 0.88 * Math.abs(Math.sin(Math.PI * (p + f * u * (1 - 0.25 * k)))) ** 2.5); }), g, at, (u) => from + (to - from) * (u / len)); };
  /** The wind itself, deep and wide, and the sound of thousands of leaves in it */ const wind = (sec, blow, leaves, tone) => { const t = track(sec); for (const c of [0, 1]) { const late = c === (dir > 0 ? 1 : 0) ? 0.09 : 0; add(t[c], shape(band(hiss(sec), (u) => tone(u - late), 0.75), (u) => 0.30 * blow(u - late))); add(t[c], shape(low(hiss(sec), 320), (u) => 0.22 * blow(u - late) ** 1.4)); add(t[c], shape(low(band(hiss(sec), (u) => 2500 + 1100 * leaves(u - late), 0.55), 6200), (u) => 0.13 * leaves(u - late))); } return t; };
  const sway = (t) => 0.38 + 0.62 * wave(t) ** 2, on = (t) => ease(t / COVER), way = wind(TO, (t) => on(t) * (0.5 + 0.3 * wave(t)) + 0.35 * Math.exp(-(((t - 0.5) / 0.3) ** 2)) * on(t * 2), (t) => ease((t - 0.05) / 0.8) * sway(t), (t) => 430 + 260 * wave(t) + 350 * Math.exp(-(((t - 0.5) / 0.35) ** 2)));
  for (let t = 0.03; t < TO - 0.1; ) { const k = t < COVER ? ease(t / 0.7) : 1, front = unit(t / 0.65) * 2 - 1; touch(way, t, 0.30 * k * sway(t), t < 0.7 ? dir * front + between(-0.35, 0.35) : between(-0.95, 0.95)); t += -Math.log(1 - r() * 0.98) * (0.030 / (0.15 + 0.85 * k * sway(t))); }
  // a branch nearer to the ear moves now and then: the wait has a middle
  const near = (at, side) => { const len = between(0.9, 1.15); for (let u = 0; u < len; ) { const k = Math.sin(Math.PI * u / len) ** 1.4; touch(way, at + u, 0.62 * k, side * (0.75 - 0.5 * u / len) + between(-0.12, 0.12)); u += -Math.log(1 - r() * 0.98) * (0.013 / (0.12 + 0.88 * k)); } for (let i = 0; i < 3; i++) flutter(way, at + between(0.1, 0.5), between(0.3, 0.45), 0.13, side * 0.8, side * 0.3); };
  near(between(1.15, 1.3), dir); for (let t = FROM + between(1.9, 2.4), s = -dir; t < TO - 1.3; t += between(2.4, 3.1), s = -s) near(t, s);
  for (let t = FROM + between(0, 0.7); t < TO - 0.6; t += between(0.7, 1.5)) { const p = between(-0.8, 0.8); flutter(way, t, between(0.3, 0.5), 0.10, p, p + dir * 0.2); } ring(way, FROM, TO, 0.6);
  // the gust: it lifts them from one side to the other, they fly past, and only the wind of the old oak is left
  const gust = (t) => 0.8 * ease(t / 0.55) * (1 - ease((t - 0.75) / 1.5)), out = (t) => 1 - ease((t - 1.5) / (END - 1.55)), end = wind(END, (t) => (0.6 + 1.0 * gust(t)) * out(t), (t) => (0.55 * (1 - ease((t - 0.3) / 0.9)) + 0.95 * gust(t)) * out(t) ** 1.5, (t) => 520 + 620 * gust(t));
  for (let i = 0; i < 95; i++) { const u = r(), at = 0.04 + 0.66 * u; touch(end, at, 0.42 * (0.5 + 0.5 * gust(at)), dir * (2 * u - 1) + between(-0.3, 0.3)); }
  for (let i = 0; i < 15; i++) { const u = (i + r()) / 15, p = dir * (2 * u - 1); flutter(end, 0.10 + 1.05 * u ** 1.1, between(0.28, 0.55), between(0.12, 0.24) * (1 - 0.45 * u), p * 0.8, Math.max(-1, Math.min(1, p + dir * 0.7))); }
  for (let i = 0, t = 1.35; i < 3; i++, t += between(0.2, 0.42)) flutter(end, t, between(0.35, 0.5), 0.06, dir * between(-0.2, 0.4), dir * between(0.5, 0.95)); for (const x of way) for (let i = 0; i < x.length; i++) x[i] *= 1.6; return { way, from: FROM, to: TO, end, fade: 0.35, loud: 0.32 };
};

// ---- Falling Blocks: piece after piece comes to rest and the wall grows, one soft step for each. When all is ready the rest drops, the long one last and hard, and the full rows go.
// This way has no bed: the page plays `steps` when the picture says that a piece lies, `drop` ends when the long one lies, and then `end` begins
const NOTES = [57, 60, 62, 64, 67, 69, 72, 74, 76, 79]; // the notes of the cabinet
const STANDS = 0.10 / 1.28, FALLS = 0.68; // seconds: how long the full rows stand (blocks.js), until the last piece has gone
/** Which step belongs to a piece: the higher the wall, the higher, and never twice the same one after the other. n: its number, y: its row */ export const stepOf = (n, y) => Math.min(NOTES.length - 1, Math.round(y * 0.6) + [0, 2, 1, 4, 3][n % 5]);
const blocks = (d) => {
  const { r, track, buf, hiss, low, band, shape, dies, mode, add, put, soft, room, vary, between } = d, END = 2.1;
  /** A piece of thick glass comes to rest: weight, a short body on a note, and nothing that rings */ const lock = (n) => { const x = buf(0.3), f = hz(n) * vary(0.004), k = vary(0.3); mode(x, f, 0.2, 0.8, { bend: 1.03, fall: 0.008, rise: 0.0016 }); mode(x, f / 2, 0.14, 0.5, { bend: 1.4, rise: 0.0012 }); mode(x, f * 2, 0.08, 0.2 * k); mode(x, f * 2.76, 0.045, 0.12 * k); add(x, dies(band(hiss(0.012), 1200 * vary(0.3), 0.9), 0.0026, 0.0006), 0.34); return soft(low(x, 3600), 0.03); };
  const land = (a, b) => { const x = buf(0.4), f = hz(a), h = hz(b); mode(x, f, 0.27, 1, { bend: 1.7, fall: 0.011, rise: 0.0012 }); mode(x, h, 0.15, 0.95, { bend: 1.02, fall: 0.006 }); mode(x, h * 1.5, 0.09, 0.34); mode(x, h * 2.76, 0.055, 0.36 * vary(0.3)); mode(x, h * 4.1, 0.024, 0.08); add(x, dies(band(hiss(0.03), 900 * vary(0.2), 0.7), 0.005, 0.0006), 0.8); add(x, dies(low(hiss(0.1), 260), 0.026), 1.5); return soft(low(x, 4200), 0.03); };
  const steps = NOTES.map((n) => { const t = track(0.55); put(t, lock(n), 0.17, 0); room(t, 0.4, 0.10); for (const x of t) soft(x, 0.12); return t; });
  /** The well comes in: one low soft step, before the first piece is down */ const open = track(0.7); put(open, land(45, 57), 0.075, 0.02); room(open, 0.6, 0.18); for (const x of open) soft(x, 0.2);
  const drop = track(0.45); put(drop, shape(band(hiss(0.45), (t) => 1500 - 800 * (t / 0.45) ** 1.6, 0.9), (t) => 0.75 * ease(t / 0.45) ** 2 * unit((0.448 - t) / 0.02)), 0.10);
  const end = track(END), high_ = r() < 0.5 ? [69, 72, 76, 81] : [69, 74, 76, 81], side = r() < 0.5 ? -1 : 1; put(end, land(45, 69), 0.19, 0); put(end, land(57, 76), 0.07, 0.004); high_.forEach((n, i) => { const x = buf(0.3), f = hz(n); mode(x, f, 0.26, 1, { rise: 0.004 }); mode(x, 2 * f, 0.13, 0.24, { rise: 0.004 }); mode(x, 3 * f, 0.08, 0.10, { rise: 0.004 }); put(end, soft(x, 0.03), 0.13 - 0.011 * i, STANDS + i * 0.06, side * (0.3 - 0.28 * i)); });
  // nothing carries the rest now: small glass, thinner and thinner, and the air under it
  const from = STANDS + 0.07; for (let i = 0; i < 18; i++) { const u = (i + 0.8 * r()) / 18, x = buf(0.18), f = [2637, 3136, 3520, 3951, 4699][Math.floor(r() * 5)] * (1 - 0.22 * u); mode(x, f, 0.03 + 0.05 * r(), 0.22); mode(x, f * 0.38, 0.05, 0.12); put(end, soft(x, 0.02), 0.15 * (0.4 + 0.6 * r()) * (1 - 0.75 * u), from + FALLS * u ** 1.15, between(-0.8, 0.8)); }
  put(end, shape(band(hiss(FALLS + 0.2), (t) => 900 - 560 * unit(t / FALLS), 0.8), (t) => ease(t / 0.2) * ease((FALLS + 0.18 - t) / 0.7)), 0.08, from, 0); room(end, 0.9, 0.16); for (const x of end) soft(x, 0.5); return { open, steps, drop, end, loud: 0.8 };
};

export const WAYS = { cockpit: car, tree, blocks, encore, abyss, season, tower, kitchen, town, pixel }; // those of the second half have a file each, in tones/
export function render(name, { seed = 1, turn = 0, rate = 48000 } = {}) {
  const make = WAYS[name]; if (!make) return null; const { loud, ...out } = make(desk(rate, chance(seed * 7919 + turn * 31 + 13)), turn, seed);
  // it begins and ends in silence, whatever happened in between, and lies beside the music of the worlds
  for (const t of [out.way, out.open, out.drop, ...(out.steps ?? []), out.end].filter(Boolean)) for (const x of t) { const a = Math.round(0.004 * rate), b = Math.round(0.08 * rate); for (let i = 0; i < x.length; i++) x[i] *= loud; for (let i = 0; i < a; i++) x[i] *= t === out.way || t === out.drop ? i / a : 1; if (t === out.end) for (let i = 0; i < b; i++) x[x.length - 1 - i] *= i / b; } return out;
}
