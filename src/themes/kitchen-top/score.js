// The sound of the kitchen, all of it made here and kept low: wood, tin and a marimba in G. Little sounds are tuned to the same five notes, so that a busy
// kitchen plays along with itself. When the agent rests there is only a clock and now and then a drip.
import { matter } from "../../engine/matter.js";
import { withHands } from "../../engine/touch.js";
import { hz } from "../../engine/sound.js";
const FIVE = [67, 69, 71, 74, 76, 79, 81, 83, 86, 88], CH = { G: [43, 59, 62, 67], Em: [40, 59, 64, 67], C: [36, 60, 64, 67], D: [38, 57, 62, 66], Am: [45, 60, 64, 69] }, ROADS = { calm: ["G", "C"], council: ["Em", "Am", "C", "D"], battle: ["G", "Em", "C", "D", "G", "Am", "C", "D"], peril: ["Em", "Am", "Em", "D"], rest: ["C", "G"], finale: ["C", "D", "Em", "D"], triumph: ["G", "C", "D", "G"] };
const wood = (k, at, f = 900, g = 0.05) => k.osc({ freq: f, to: f * 0.6, len: 0.05, at, gain: g, bus: k.mem.dry }), bar = (k, n, at, g = 0.08, len = 0.45) => k.fm({ freq: hz(n), ratio: 4, index: 0.7, len, at, gain: g, bite: 0.12, bus: k.mem.keys });
const tin = (k, f, g = 0.1, len = 0.5) => { k.fm({ freq: f, ratio: 1.41, index: 2.2, len, gain: g }); }, tap = (k, f, g = 0.1, len = 0.06) => k.noise({ len, gain: g, filter: { type: "bandpass", from: f, q: 1.4 } }), note = (k, n, g = 0.09, len = 0.4, at) => k.fm({ freq: hz(n), ratio: 4, index: 0.8, len, gain: g, bite: 0.15, at: at ?? k.now() });
const sounds = {
  bpm: 112, level: 11.5, levels: { calm: 0.65, council: 0.62, battle: 0.78, peril: 0.78, rest: 0.66, finale: 0.92, triumph: 0.95 }, gaps: { chop: 0.05, key: 0.02, tick: 0.1 },
  setup(k) { k.mem.dry = k.strip({ level: 0.9 }); k.mem.keys = k.strip({ level: 0.9, hall: 0.18, echo: 0.1 }); return k.mem; },
  tick(k, { act, s, bar: b, at, state }) {
    const chord = CH[(ROADS[act] ?? ROADS.calm)[b % (ROADS[act] ?? ROADS.calm).length]], busy = act === "battle" || act === "finale" || act === "triumph", eight = s % 2 === 0;
    if (act === "calm") { if (s === 0) wood(k, at, 1500, 0.02); if (s === 8) wood(k, at, 1150, 0.02); if (k.rand() < 0.035) bar(k, k.pick(FIVE), at, 0.05, 0.9); return; }
    if (s === 0 || s === 10) k.osc({ type: "triangle", freq: hz(chord[0]), len: 0.32, at, gain: 0.15, bus: k.mem.dry }); if (busy && s % 4 === 2) wood(k, at, 1300, 0.028); if (busy && (s === 4 || s === 12)) k.noise({ at, len: 0.07, gain: 0.03, filter: { type: "highpass", from: 5000 }, bus: k.mem.dry });
    if (eight && k.rand() < (busy ? 0.62 : 0.3)) bar(k, chord[1 + ((s / 2 + b) % 3)] + (k.rand() < 0.3 ? 12 : 0), at, 0.055); if (act === "triumph" && s % 4 === 0) bar(k, FIVE[(s / 4 + b * 2) % 10], at, 0.09);
  },
  ambience(k) { const f = k.biquad("highpass", 3000), hiss = k.loop(k.hiss, f); f.connect(k.world); return ({ pan = 0, sim = 0, calm = 1 }) => { k.glide(hiss.gain, (0.004 * sim + 0.012 * pan) * calm, 0.6); }; },
  sfx: {
    click: (k) => tap(k, 2400, 0.06), key: (k) => tap(k, 1900 + k.rand() * 900, 0.035, 0.03), prompt: (k) => { k.noise({ len: 0.2, gain: 0.1, filter: { type: "bandpass", from: 2500, to: 6000, q: 0.8 } }); }, tick: (k) => { note(k, 79, 0.06); note(k, 83, 0.06, 0.4, k.now() + 0.08); },
    chop: (k) => { k.osc({ freq: 240, to: 110, len: 0.06, gain: 0.12 }); tap(k, 1500, 0.09, 0.035); }, 
    ask: (k) => { note(k, 71, 0.09, 0.5); note(k, 76, 0.09, 0.7, k.now() + 0.16); }, "plan.show": (k) => { note(k, 67, 0.09, 0.5); note(k, 74, 0.09, 0.7, k.now() + 0.16); }, "tool.error": (k) => { k.osc({ type: "triangle", freq: 190, to: 110, len: 0.22, gain: 0.07 }); tap(k, 700, 0.05, 0.08); },
    "gate.ask": (k) => { note(k, 74, 0.1, 0.6); note(k, 81, 0.1, 0.8, k.now() + 0.16); }, bell: (k) => { k.fm({ freq: 2093, ratio: 1.5, index: 1.4, len: 1.8, gain: 0.13, bite: 0.5 }); k.fm({ freq: 2096, ratio: 2.76, index: 0.8, len: 1.2, gain: 0.05 }); }, lid: (k) => { tin(k, 420, 0.16, 0.45); tap(k, 900, 0.12, 0.08); }, clamp: (k) => { tin(k, 640, 0.09, 0.2); k.noise({ len: 0.7, gain: 0.05, filter: { type: "highpass", from: 5000 } }); }, notch: (k, { index = 0 }) => { tap(k, 2600, 0.08, 0.03); note(k, 62 + index * 3, 0.05, 0.12); },
    "minion.start": (k) => [67, 71, 74].forEach((n, i) => note(k, n, 0.05, 0.2, k.now() + i * 0.06)), "rest.start": (k) => k.osc({ freq: 200, to: 90, len: 1.4, gain: 0.08 }), "rest.end": (k) => [62, 67, 71, 74].forEach((n, i) => note(k, n, 0.09, 0.8, k.now() + i * 0.1)), "quest.end": (k) => [67, 71, 74, 79].forEach((n, i) => note(k, n, 0.1, 0.7, k.now() + i * 0.09)), "goal.end": (k) => [67, 71, 74, 79, 83, 86].forEach((n, i) => note(k, n, 0.11, 1.1, k.now() + i * 0.11)), interrupt: (k) => tin(k, 520, 0.12, 0.3),
    give: (k) => { k.osc({ freq: 170, to: 105, len: 0.09, gain: 0.05, bus: k.mem.dry }); tap(k, 380, 0.03, 0.06); }, // ripe fruit under a finger
    tap: (k) => { k.osc({ freq: 210, to: 150, len: 0.07, gain: 0.05, bus: k.mem.dry }); tap(k, 620, 0.022, 0.04); }, // a soft fingertip
    put: (k) => { k.osc({ freq: 330, to: 240, len: 0.05, gain: 0.05, bus: k.mem.dry }); tap(k, 1500, 0.06, 0.035); k.fm({ freq: 1320, ratio: 2.4, index: 0.5, len: 0.22, gain: 0.012 }); }, // stoneware on wood
    seal: (k) => { tap(k, 1100, 0.045, 0.04); k.fm({ freq: 620, ratio: 1.41, index: 0.9, len: 0.16, gain: 0.022 }); }, knock: (k) => { k.osc({ freq: 260, to: 170, len: 0.06, gain: 0.075, bus: k.mem.dry }); tap(k, 820, 0.04, 0.035); }, clip: (k) => tap(k, 3100, 0.04, 0.025), strew: (k) => { for (let i = 0; i < 7; i++) k.noise({ at: k.now() + 0.3 + i * 0.17 + k.rand() * 0.06, len: 0.03, gain: 0.014, filter: { type: "bandpass", from: 3600 + k.rand() * 1500, q: 1.2 } }); },
    pat: (k) => { k.noise({ len: 0.05, gain: 0.05, filter: { type: "bandpass", from: 1100, to: 700, q: 0.8 } }); k.osc({ freq: 210, to: 140, len: 0.05, gain: 0.05, bus: k.mem.dry }); }, // two wet arms
    spoon: (k) => { k.osc({ freq: 520, to: 400, len: 0.05, gain: 0.05, bus: k.mem.dry }); k.fm({ freq: 940, ratio: 1.5, index: 0.6, len: 0.18, gain: 0.02 }); }, reveal: (k) => { k.noise({ len: 1.8, gain: 0.030, filter: { type: "bandpass", from: 1400, to: 4200, q: 0.5 } }); k.fm({ freq: hz(79), ratio: 2.76, index: 0.5, len: 2.2, gain: 0.03 }); k.fm({ freq: hz(74), ratio: 2, index: 0.4, len: 2.4, gain: 0.03, at: k.now() + 0.12 }); },
    swipe: (k) => k.noise({ len: 0.16, gain: 0.045, filter: { type: "bandpass", from: 1800, to: 700, q: 0.9 } }), set: (k) => tap(k, 1500, 0.08, 0.04),
    "menu.land": (k) => hit(k, CARD, 0.38), "menu.turn": (k) => { slide(k, 700, 2100, 0.17, 0.17); hit(k, CARD, 0.2, { f: 1.5, at: 0.27 }); }, // the closed menu comes down on the paper; its cover is turned and lies down
  },
};
const OLD = sounds.sfx;
// ---- controls: a wooden board, thick china that is held in the hand, and the paper of an order. Short and dry, each a little different, clearly below the music; test/hands.test.mjs
/** How loud all controls are together: 1.4 is 3 dB louder, 0.7 is 3 dB softer */ const CONTROLS = 0.27;
const { hit, slide } = matter(CONTROLS), DULL = [["n", 620, 0.07, 0.75, 0, 0.8], ["s", 146, 0.08, 0.16]], SOFT = [["n", 1900, 0.022, 1]];
const BOARD = [["n", 1250, 0.028, 0.85], ["s", 246, 0.05, 0.15], ["s", 118, 0.06, 0.13, 0.006]], CHINA = [["n", 2700, 0.014, 0.6], ["t", 1180, 0.024, 0.06], ["n", 1100, 0.035, 0.6, 0.006], ["s", 415, 0.035, 0.08]];
const CARD = [["n", 430, 0.05, 0.8], ["s", 104, 0.075, 0.22], ["n", 1500, 0.012, 0.18]]; // boards in cloth, on paper
const hands = {
  press: OLD.click, choose(k) { hit(k, CHINA, 0.66); }, step: OLD.notch, switch: OLD.set,
  open(k) { hit(k, BOARD, 0.4, { f: 1.2 }); OLD.swipe(k); }, close(k) { OLD.swipe(k); hit(k, BOARD, 0.5, { f: 0.88, at: 0.03 }); }, back(k) { slide(k, 2000, 1200, 0.06, 0.12); hit(k, CHINA, 0.5, { f: 0.78, at: 0.014 }); },
  refuse(k) { hit(k, DULL, 0.6); }, roll(k) { hit(k, SOFT, 0.16, { f: 1.1 }); }, send: null /* its own prompt */,
  answer(k, e, s) { hit(k, BOARD, 0.85, { f: e.choice === "deny" ? 0.78 : 0.95 }); (e.choice === "deny" ? OLD.lid : OLD.bell)(k, e, s); }, stop(k, e, s) { hit(k, BOARD, 0.88, { f: 0.72 }); OLD.interrupt(k, e, s); }, // the key and the voice that was there before start together and are heard as one
};
export const score = withHands(sounds, hands, { echo: { answer: ["bell", "lid"], open: ["swipe"], close: ["swipe"] } });
