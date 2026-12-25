// The Abyss: water comes in from one side and rises over the picture. When it closes above the ear all that is bright goes, and bubbles climb; at the end a swarm of them, and the water is clear
import { bump, ease, strew, unit } from "../desk.js";
export default (d, turn) => {
  const { r, buf, track, hiss, low, band, shape, mode, add, put, soft, ring, between, vary } = d, FROM = 1.7, TO = 8.3, END = 2.4, side = turn % 2 ? -1 : 1, up = (t) => ease((t - 0.16) / 0.58), under = (t) => ease((t - 0.56) / 0.24);
  /** A bubble: it is higher the smaller it is, and its note climbs as it goes */ const bubble = (t, at, f, g, pan) => { const len = Math.min(0.16, 34 / f + 0.018), x = buf(len * 1.15); mode(x, f, len, 1, { bend: between(0.66, 0.84), fall: len * 0.35, rise: 0.0022 }); put(t, soft(x, 0.008), g * between(0.5, 1), at, Math.max(-0.95, Math.min(0.95, pan))); }, size = (a, b) => a * (b / a) ** r();
  const g0 = r() * 6, gurgle = (t) => (0.5 + 0.5 * Math.sin(34 * t + 5 * Math.sin(8.3 * t + g0))) ** 1.6;
  const way = track(TO); for (const c of [0, 1]) { const near = c === (side > 0 ? 0 : 1) ? 1 : 0.72, late = near === 1 ? 0 : 0.06, x = buf(TO);
    add(x, shape(band(hiss(1.6), (t) => 330 + 620 * up(t), 1.1), (t) => 0.42 * bump(t - late, 0.0, 0.30, 0.55, 1.2) * (0.6 + 0.4 * gurgle(t)))); add(x, shape(low(hiss(1.6), 300), (t) => 1.1 * bump(t - late, 0.02, 0.3, 0.6, 1.4))); add(x, shape(band(hiss(1.2), (t) => 1500 + 900 * up(t), 0.6), (t) => 0.17 * bump(t - late, 0.0, 0.22, 0.44, 0.8) * gurgle(t + 0.05)));
    low(x, (t) => 6000 * (1 - under(t)) + 430, 0.8); // the water moves to and fro in its tank, less and less
    const sway = between(0, 0.5); add(x, shape(band(hiss(TO), 210, 1.1), (t) => ease((t - 0.7) / 0.4) * (0.10 + 0.42 * Math.exp(-(t - 0.7) * 0.9) * (0.5 + 0.5 * Math.cos(5.2 * (t - 0.8) + c * 1.3))))); add(x, shape(low(hiss(TO), 130), (t) => ease((t - 0.5) / 0.5) * (1.25 + 0.35 * Math.sin(1.7 * t + sway)))); add(way[c], x, near); }
  strew(d, 0.12, 1.75, 75, (t) => 75 * bump(t, 0.12, 0.45, 0.8, 1.8), (t) => { const f = size(360, 2100); bubble(way, t, f * (1 - 0.35 * under(t)), 0.15 * (400 / f) ** 0.35, -side * 0.55 * (1 - unit((t - 0.2) / 0.5)) + between(-0.7, 0.7)); });
  // it swallows air: large slow bubbles, lower than all others
  for (let i = 0, t = between(0.10, 0.16); i < 9; i++, t += between(0.045, 0.10)) bubble(way, t, size(170, 420) * (1 + 0.04 * i), 0.34 * (1 - 0.05 * i), -side * (0.6 - 0.1 * i) + between(-0.2, 0.2));
  const chain = (at, n) => { const p = between(-0.75, 0.75), f = size(320, 620); for (let i = 0, t = at; i < n; i++, t += between(0.05, 0.13)) bubble(way, t, f * (1 + 0.09 * i) * vary(0.12), 0.19 * (1 - 0.6 * i / n), p + 0.03 * i); }; for (let t = between(1.25, 1.5); t < TO - 0.9; t += between(0.7, 1.5)) chain(t, 4 + Math.floor(r() * 6)); strew(d, 1.2, TO - 0.2, 4, () => 4, (t) => bubble(way, t, size(700, 1700), 0.055, between(-0.9, 0.9))); ring(way, FROM, TO, 0.6);
  // the swarm; behind it the water opens
  const end = track(END); strew(d, 0.03, 1.25, 95, (t) => 95 * bump(t, 0.02, 0.14, 0.24, 1.25), (t) => { const f = size(330 + 500 * t, 2300); bubble(end, t, f, 0.25 * (400 / f) ** 0.35 * (1 - 0.5 * unit(t)), between(-0.95, 0.95)); });
  for (let i = 0, t = 0.04; i < 6; i++, t += between(0.05, 0.12)) bubble(end, t, size(190, 400), 0.30 * (1 - 0.1 * i), between(-0.6, 0.6));
  for (const c of [0, 1]) { add(end[c], shape(band(hiss(1.3), (t) => 340 + 900 * ease(t / 0.45), 0.8), (t) => 0.10 * bump(t, 0.0, 0.16, 0.22, 1.1))); add(end[c], shape(low(hiss(END), 150), (t) => 0.95 * (1 - ease((t - 0.3) / (END - 0.4))))); } return { way, from: FROM, to: TO, end, fade: 0.3, loud: 0.40 };
};
