// The sound of the town, all of it made here and kept low: small wheels on rail joints, one clack when the letter cards land, a far whistle. Notes are of one scale (F), so that
// a busy line plays along with itself. When the agent rests there is almost nothing: a clock, and now and then a bird.
import { matter } from "../../engine/matter.js";
import { withHands } from "../../engine/touch.js";
import { hz } from "../../engine/sound.js";
import { FALL } from "./letters.js";
const FIVE = [65, 67, 69, 72, 74, 77, 79, 81, 84, 86], CH = { F: [41, 60, 65, 69], Dm: [38, 62, 65, 69], Bb: [46, 58, 62, 65], C: [36, 60, 64, 67], Gm: [43, 58, 62, 67] }, ROADS = { calm: ["F", "Bb"], council: ["Dm", "Gm", "Bb", "C"], battle: ["F", "Dm", "Bb", "C", "F", "Gm", "Bb", "C"], peril: ["Dm", "Gm", "Dm", "C"], rest: ["Bb", "F"], finale: ["Bb", "C", "Dm", "C"], triumph: ["F", "Bb", "C", "F"] };
const tap = (k, f, g = 0.1, len = 0.05, at) => k.noise({ len, gain: g, at, filter: { type: "bandpass", from: f, q: 1.6 } }), pluck = (k, n, at, g = 0.07, len = 0.6, bus) => k.fm({ freq: hz(n), ratio: 2, index: 0.9, len, at: at ?? k.now(), gain: g, bite: 0.08, ...(bus && { bus }) }), reed = (k, n, at, g = 0.05, len = 0.5, bus) => k.osc({ type: "triangle", freq: hz(n), len, attack: 0.05, at: at ?? k.now(), gain: g, ...(bus && { bus }) });
const wheel = (k, at, g) => { for (const [d, f] of [[0, 1500], [0.045, 1250]]) k.noise({ len: 0.022, gain: g, at: at + d, filter: { type: "bandpass", from: f, q: 2.2 }, bus: k.mem.dry }); };
const sounds = {
  bpm: 96, level: 15, levels: { calm: 0.72, council: 0.66, battle: 0.74, peril: 0.74, rest: 0.72, finale: 0.92, triumph: 0.98 }, gaps: { clatter: 0.4, key: 0.02, tick: 0.1, whistle: 4 },
  setup(k) { k.mem.dry = k.strip({ level: 0.8 }); k.mem.keys = k.strip({ level: 0.85, hall: 0.2, echo: 0.06 }); return k.mem; },
  tick(k, { act, s, bar: b, at }) {
    const road = ROADS[act] ?? ROADS.calm, chord = CH[road[b % road.length]], busy = act === "battle" || act === "finale" || act === "triumph";
    if (act === "calm") { if (s === 0 || s === 8) tap(k, s ? 1500 : 1900, 0.012, 0.02, at); if (s % 4 === 0 && k.rand() < 0.05) pluck(k, k.pick(FIVE), at, 0.035, 1.1, k.mem.keys); return; }
    if (s === 0 || s === 8) k.osc({ type: "triangle", freq: hz(chord[0] + (s ? 7 : 0)), len: 0.42, at, gain: 0.12, bus: k.mem.dry }); if (busy && s % 8 === 0) wheel(k, at, 0.016); if (s % 4 === 2 && k.rand() < (busy ? 0.75 : 0.4)) pluck(k, chord[1 + ((s >> 2) % 3)], at, 0.045, 0.5, k.mem.keys);
    if ((s === 4 || s === 12) && k.rand() < (busy ? 0.4 : 0.2)) reed(k, chord[1 + (b % 3)] + 12, at, 0.026, 0.7, k.mem.keys); if (act === "triumph" && s % 4 === 0) pluck(k, FIVE[(s / 4 + b * 2) % 10], at, 0.07, 0.7, k.mem.keys);
  },
  ambience(k) { const f = k.biquad("bandpass", 420), hiss = k.loop(k.hiss, f); f.connect(k.world); return ({ sim = 0, calm = 1 }) => { k.glide(hiss.gain, 0.012 * sim * calm, 0.4); }; },
  sfx: {
    click: (k) => tap(k, 2300, 0.055), key: (k) => tap(k, 1700 + k.rand() * 700, 0.03, 0.025), prompt: (k) => { k.noise({ len: 0.16, gain: 0.07, filter: { type: "bandpass", from: 2200, to: 5200, q: 0.8 } }); tap(k, 900, 0.08, 0.05, k.now() + 0.14); },
    clatter: (k) => { const at = k.now() + FALL; k.noise({ at, len: 0.05, gain: 0.05, filter: { type: "bandpass", from: 1700 + k.rand() * 300, q: 1.1 } }); k.noise({ at, len: 0.07, gain: 0.035, filter: { type: "bandpass", from: 420, q: 1.4 } }); }, /* all cards land together: one soft clack */ tick: (k) => { pluck(k, 77, undefined, 0.05); pluck(k, 81, k.now() + 0.09, 0.05); },
    lever: (k) => { tap(k, 520, 0.14, 0.05); tap(k, 1700, 0.07, 0.03, k.now() + 0.07); k.osc({ freq: 150, to: 90, len: 0.09, gain: 0.1, at: k.now() + 0.07 }); }, notch: (k, { index = 0 }) => { tap(k, 2500, 0.07, 0.025); pluck(k, 65 + index * 2, undefined, 0.035, 0.15); }, set: (k) => tap(k, 1100, 0.08, 0.04), swipe: (k) => k.noise({ len: 0.18, gain: 0.05, filter: { type: "bandpass", from: 1200, to: 3400, q: 0.8 } }),
    whistle: (k) => { for (const [f, g] of [[587, 0.022], [740, 0.018], [880, 0.012]]) { k.osc({ type: "triangle", freq: f * 0.985, to: f, len: 0.34, attack: 0.05, gain: g }); k.osc({ type: "triangle", freq: f, to: f * 0.97, len: 0.75, attack: 0.05, gain: g, at: k.now() + 0.46 }); } },
    "gate.ask": (k) => { pluck(k, 81, undefined, 0.09, 0.9); pluck(k, 77, k.now() + 0.2, 0.09, 1.1); }, ask: (k) => { pluck(k, 77, undefined, 0.08, 0.8); pluck(k, 84, k.now() + 0.18, 0.08, 1); }, "plan.show": (k) => { pluck(k, 72, undefined, 0.08, 0.8); pluck(k, 77, k.now() + 0.18, 0.08, 1); }, "minion.start": (k) => [65, 69, 72].forEach((n, i) => pluck(k, n, k.now() + i * 0.07, 0.04, 0.3)),
    "rest.start": (k) => k.osc({ freq: 180, to: 80, len: 1.3, gain: 0.06 }), "rest.end": (k) => [65, 69, 72, 77].forEach((n, i) => pluck(k, n, k.now() + i * 0.1, 0.07, 0.8)), "quest.end": (k, e) => e.ok && [65, 69, 72, 77].forEach((n, i) => pluck(k, n, k.now() + i * 0.09, 0.08, 0.7)), "goal.end": (k, e) => e.met && [65, 69, 72, 77, 81, 84].forEach((n, i) => pluck(k, n, k.now() + i * 0.11, 0.09, 1.2)),
    "tool.error": (k) => k.osc({ type: "triangle", freq: 233, to: 175, len: 0.24, gain: 0.07 }), interrupt: (k) => k.noise({ len: 0.5, gain: 0.06, filter: { type: "bandpass", from: 3200, to: 900, q: 3 } }), connection: (k, e) => (e.state === "lost" || e.state === "ended") && k.osc({ freq: 220, to: 70, len: 0.8, gain: 0.08 }),
  },
};
const OLD = sounds.sfx;
// ---- controls: the tin levers, card and small wooden parts of a model railway. Short and dry, each a little different, clearly below the music; test/hands.test.mjs
/** How loud all controls are together: 1.4 is 3 dB louder, 0.7 is 3 dB softer */ const CONTROLS = 0.097;
const { hit, slide } = matter(CONTROLS), DULL = [["n", 620, 0.07, 0.75, 0, 0.8], ["s", 146, 0.08, 0.16]], SOFT = [["n", 1900, 0.022, 1]];
const TIN = [["n", 2500, 0.015, 0.55], ["t", 1010, 0.022, 0.06], ["n", 1450, 0.035, 0.8, 0.016, 1.3], ["s", 290, 0.04, 0.12, 0.016]], RATCHET = [["n", 2800, 0.011, 0.8, 0, 1.7], ["t", 1340, 0.018, 0.07], ["s", 520, 0.024, 0.07]], TICKET = [["n", 1900, 0.025, 0.7, 0, 0.8], ["n", 860, 0.035, 0.6, 0.008], ["s", 345, 0.035, 0.08]];
const hands = {
  press: OLD.click, choose(k) { hit(k, TICKET, 0.7); hit(k, TIN, 0.35, { f: 0.85, at: 0.035 }); }, step: OLD.notch, switch: OLD.set,
  open(k) { hit(k, TICKET, 0.5); OLD.swipe(k); }, close(k) { OLD.swipe(k); hit(k, TICKET, 0.6, { f: 0.84, at: 0.028 }); }, back(k) { hit(k, RATCHET, 0.3, { f: 0.85 }); hit(k, TIN, 0.52, { f: 0.8, at: 0.014 }); },
  refuse(k) { hit(k, DULL, 0.6, { f: 1.1 }); }, roll(k) { hit(k, SOFT, 0.16, { f: 1.25 }); }, send: null /* its own prompt */,
  answer(k, e, s) { hit(k, TIN, 0.85, { f: e.choice === "deny" ? 0.78 : 0.95 }); OLD.lever(k, e, s); }, stop(k, e, s) { hit(k, TIN, 0.88, { f: 0.72 }); OLD.interrupt(k, e, s); }, // the key and the voice that was there before start together and are heard as one
};
export const score = withHands(sounds, hands, { echo: { answer: ["lever"], open: ["swipe"], close: ["swipe"] } });
