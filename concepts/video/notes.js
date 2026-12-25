import { SLOT, WIND } from "./film.mjs";
// The few sounds that no place makes: keys and Enter in the terminal, stand-ins for the two places that are not built yet, the wind of a change, the notes of the roll.
// They are played on the skin's own instruments (src/engine/sound.js). NOTES(name) returns [[seconds, (kit) => ...], ...] in order.
const hz = (n) => 440 * 2 ** ((n - 69) / 12);
const key = (k) => { k.noise({ len: .03, gain: .16, filter: { type: "bandpass", from: 1700 + k.rand() * 1100, q: 1.2 } }); k.osc({ freq: 190, to: 120, len: .03, gain: .07 }); };
const enter = (k) => { k.noise({ len: .05, gain: .26, filter: { type: "bandpass", from: 1100, q: 1 } }); k.osc({ freq: 150, to: 70, len: .09, gain: .22 }); };
const glass = (k, n, g = .1, at) => { k.fm({ freq: hz(n), ratio: 3.5, index: 1.1, len: 1.5, gain: g, bite: .12, send: .5, at }); k.fm({ freq: hz(n) * 2.01, ratio: 1.4, index: .5, len: .7, gain: g * .35, send: .4, at }); };
const wind = (k, [low, high], o = {}) => { k.noise({ len: 1.05, attack: .75, gain: o.gain ?? .2, pan: [-.7, .4], filter: { type: "bandpass", from: low, to: high, q: .7 } }); k.noise({ at: k.now() + .85, len: 1.3, attack: .18, gain: (o.gain ?? .2) * .8, pan: [.4, -.2], filter: { type: "bandpass", from: high, to: low, q: .7 } }); k.osc({ freq: 62, to: 38, len: 1.1, attack: .4, gain: .2, at: k.now() + .45 }); };
const many = (k, n, over, f) => { for (let i = 0; i < n; i++) f(k, k.now() + over * (i + k.rand()) / n, i); };
/** The change into a place sounds like what brings it. */
export const WINDS = {
  car: (k) => { wind(k, [240, 2600]); many(k, 7, 1.5, (_, at) => k.noise({ at, len: .22, attack: .08, gain: .1, pan: [-.9, .9], filter: { type: "bandpass", from: 1900, to: 420, q: 1.4 } })); },
  kitchen: (k) => { wind(k, [500, 2100], { gain: .13 }); many(k, 16, 1.7, (_, at) => k.noise({ at, len: .05 + k.rand() * .07, gain: .07, pan: k.rand() * 1.6 - .8, filter: { type: "bandpass", from: 1800 + k.rand() * 2600, q: .9 } })); },
  motes: (k) => { wind(k, [700, 5200], { gain: .14 }); many(k, 22, 1.8, (_, at) => k.osc({ at, freq: 1800 + k.rand() * 2600, len: .12, gain: .012, send: .5, pan: k.rand() * 1.8 - .9 })); },
  town: (k) => { wind(k, [300, 900], { gain: .08 }); many(k, 74, 1.9, (_, at) => k.noise({ at, len: .022, gain: .1 + k.rand() * .07, pan: k.rand() * 1.8 - .9, filter: { type: "bandpass", from: 1500 + k.rand() * 1500, q: 1.7 } })); },
  abyss: (k) => { wind(k, [130, 800], { gain: .34 }); many(k, 20, 1.6, (_, at) => { const f = 260 + k.rand() * 700; k.osc({ at: at + .3, freq: f, to: f * 1.9, len: .07, gain: .035, pan: k.rand() * 1.4 - .7, send: .3 }); }); },
  tower: (k) => { wind(k, [200, 1300], { gain: .2 }); many(k, 40, 1.8, (_, at) => k.noise({ at, len: .012 + k.rand() * .02, gain: .09 * k.rand(), pan: k.rand() - .5, filter: { type: "highpass", from: 2200 } })); },
  tree: (k) => { wind(k, [1500, 5200], { gain: .15 }); many(k, 46, 1.9, (_, at) => k.noise({ at, len: .06, attack: .02, gain: .05 * k.rand() + .02, pan: k.rand() * 1.8 - .9, filter: { type: "bandpass", from: 3000 + k.rand() * 3000, q: .8 } })); },
  season: (k) => { wind(k, [900, 3600], { gain: .11 }); [79, 83, 86, 91].forEach((n, i) => glass(k, n, .035, k.now() + .7 + i * .13)); },
};
const SCALE = [57, 60, 62, 64, 67, 69, 72, 74, 76, 81];
const OWN = {
  terminal: [...Array.from({ length: 15 }, (_, i) => [.1 + .85 * i / 15 + (i % 3) * .012, key]), [1.08, enter]],
  club: Array.from({ length: 22 }, (_, i) => [i * .3, (k) => { if (i % 2 === 0) k.osc({ freq: 105, to: 42, len: .2, gain: .3 }); if (i % 4 === 2) k.noise({ len: .14, gain: .15, filter: { type: "bandpass", from: 1700, q: .6 }, send: .15 }); k.noise({ len: .04, gain: .04, filter: { type: "highpass", from: 7000 } }); const n = [33, 33, 36, 33, 31, 31, 28, 31][Math.floor(i / 2) % 8]; k.osc({ type: "triangle", freq: hz(n + 12), len: .24, gain: .22, filter: { type: "lowpass", from: 900, to: 300 } }); }]),
  blocks: [[0, 69], [.5, 72], [.9, 76], [1.4, 67], [1.9, 74], [2.5, 79], [3.0, 72], [3.6, 81], [4.2, 76]].map(([t, n]) => [t, (k) => glass(k, n, .13)]),
  roll: [...SCALE.map((n, i) => [i * .4, (k) => { glass(k, n, .12); k.osc({ freq: 82, to: 46, len: .16, gain: .24 }); k.osc({ type: "triangle", freq: hz(n - 24), len: .34, gain: .1, filter: { type: "lowpass", from: 1400, to: 400 } }); }]), [4, (k) => { for (const [i, n] of [45, 52, 57, 60, 64, 69].entries()) { k.fm({ freq: hz(n), ratio: 1, index: .8, len: 4.2, gain: .09, bite: .5, send: .5, at: k.now() + i * .012 }); } k.osc({ freq: 55, to: 41, len: 1.6, gain: .28 }); }]],
};
export const NOTES = (name) => name === "notes" ? [...WIND.map((w, i) => [i * SLOT, WINDS[w]]), ...OWN.roll.map(([t, f]) => [WIND.length * SLOT + t, f])] : OWN[name] ?? null;
