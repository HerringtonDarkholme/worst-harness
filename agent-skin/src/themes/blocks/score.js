// The short sounds of glass and steel. While recorded music plays each of them takes the nearest notes of the chord that is heard (tune.js), is a purer bell, shorter and about half as loud: it sits under the music. Without music they are as written here.
import { hz } from "../../engine/sound.js";
import { withHands } from "../../engine/touch.js";
import { fit, fitHz, under } from "./tune.js";
const SOFT = 0.5, SHORT = 0.7; let player = null; /** The music that plays, or null */ export const beside = (p) => { player = p; };
const now_ = (k, at = 0, len = 0) => under(player, k.now() + at, len);
/** A short knock with a bright edge */ const tick_ = (k, f, g = 0.03, len = 0.05) => { const t = now_(k, 0, len), q = t ? SOFT : 1; f = fitHz(f, t); k.noise({ len: len * 0.5, gain: g * 0.7 * q, filter: { type: "bandpass", from: f * 2.2, q: 2 } }); k.osc({ freq: f, to: t ? f : f * 0.96, len, gain: g * q }); };
/** Bells, one after the other: [note, …] */ const bells = (k, notes, step, { ratio = 2, index = 0.3, len = 1, gain = 0.03, bite = 0.2, loud = 1 }) => { const used = new Set(); notes.forEach((x, i) => { if (x === null) return; let n = x; const at = i * step, t = now_(k, at, len * SHORT); if (t) { n = fit(n, t); while (used.has(n)) do n++; while (!t.includes(n % 12)); used.add(n); } k.fm({ freq: hz(n), ratio: t ? 2 : ratio, index: t ? index * 0.6 : index, len: t ? len * SHORT : len, at: k.now() + at, gain: gain * (t ? Math.min(1, SOFT * loud) : 1), bite }); }); };
const glass = (k, n, gain = 0.03, len = 0.5, loud = 1) => bells(k, [n], 0, { ratio: 3.5, index: 0.35, len, gain, bite: 0.12, loud });
/** A request: one bell, or a second one after it */ const asks = (k, two) => { glass(k, 76, 0.05, 0.9, ASKS); if (two) bells(k, [null, 81], 0.13, { ratio: 3.5, index: 0.3, len: 1, gain: 0.04, bite: 0.12, loud: ASKS }); };
const NOTE = { read: 72, search: 76, edit: 69, bash: 67, web: 79, agent: 81, skill: 84 }, ASKS = 1.5; // a request must be heard, also over music
// ---- the controls: small lit keys, a knob with notches, a pane of thick glass, all of them in a frame of dark metal. Dry and without a clear pitch, so nothing has to fit the tune.
// The music is loud here (about -26 dB in 50 ms) and leaves room above 1.5 kHz: there the edge of a key is heard, and the metal below it only for whoever listens closely. Without music they are quieter.
/** How loud all controls are together, typing and scrolling too: 1.4 is 3 dB louder, 0.7 is 3 dB softer */ const CONTROLS = 1;
const loud_ = (k) => CONTROLS * (now_(k) ? 1 : 0.6), about = (k, x, by = 0.05) => x * (1 + (k.rand() * 2 - 1) * by);
/** The edge of a hard thing: a grain of noise */ const edge = (k, f, len, gain, at = 0, q = 1.1) => k.noise({ at: k.now() + at, len, attack: 0.0008, gain, filter: { type: "bandpass", from: about(k, f), q } });
/** What lies behind it and is damped at once: the plate of a key, the thick pane */ const body = (k, f, len, gain, at = 0, type = "sine") => { const g = about(k, f, 0.03); k.osc({ type, at: k.now() + at, freq: g, to: g * 0.9, len, attack: 0.0012, gain }); };
/** A key goes down: the contact, then the ground, and a little metal in between */ const keyed = (k, g, { f = 1, heavy = 1, deep = 235 } = {}) => { const v = g * loud_(k) * about(k, 1, 0.14); edge(k, 3000 * f, 0.02, 0.6 * v); body(k, 1730 * f, 0.034, 0.075 * v, 0, "triangle"); edge(k, 1350 * f, 0.05, 0.8 * v * heavy, 0.012, 1.4); body(k, deep, 0.075, 0.13 * v * heavy, 0.012); };
/** A knuckle on thick glass that is held in steel: no ring */ const pane = (k, g, f = 1, at = 0) => { const v = g * loud_(k) * about(k, 1, 0.12); edge(k, 1900 * f, 0.034, 0.75 * v, at, 0.9); body(k, 392 * f, 0.085, 0.13 * v, at); body(k, 1013 * f, 0.045, 0.085 * v, at); };
/** The pane moves in its groove */ const slide = (k, from, to, len, g, at = 0) => k.noise({ at: k.now() + at, len, attack: len * 0.35, gain: g * loud_(k), filter: { type: "bandpass", from, to, q: 0.9 } });
/** One notch of a knob, one row of a list */ const notched = (k, g, f = 1, at = 0) => { const v = g * loud_(k) * about(k, 1, 0.12); edge(k, 2500 * f, 0.024, 0.85 * v, at, 1.4); body(k, 1190 * f, 0.026, 0.085 * v, at, "triangle"); body(k, 420 * f, 0.03, 0.05 * v, at); };
const hands = {
  press(k) { keyed(k, 0.62); }, choose(k) { keyed(k, 0.64, { f: 0.88, heavy: 1.2, deep: 205 }); }, step(k, e) { notched(k, 0.5, 1 + ((e.index ?? 0) % 2) * 0.07); }, switch(k) { notched(k, 0.4, 1.05); notched(k, 0.52, 0.8, 0.036); },
  open(k) { pane(k, 0.55); slide(k, 900, 2300, 0.11, 0.11, 0.008); }, close(k) { slide(k, 2200, 900, 0.07, 0.1); pane(k, 0.5, 0.84, 0.028); }, back(k) { notched(k, 0.28, 0.95); keyed(k, 0.5, { f: 0.8 }); },
  refuse(k) { const v = 0.55 * loud_(k); edge(k, 640, 0.07, 0.75 * v, 0, 0.8); body(k, 148, 0.08, 0.16 * v); }, roll(k) { edge(k, 2100, 0.022, 0.15 * loud_(k)); }, send(k) { keyed(k, 0.58, { f: 1.06 }); slide(k, 1100, 3000, 0.13, 0.13, 0.02); },
  answer(k, e, s) { const no = e.choice === "deny"; keyed(k, 0.74, no ? { f: 0.78, heavy: 1.3, deep: 180 } : { heavy: 1.15 }); own[no ? "deny" : "allow"](k, e, s); }, stop(k, e, s) { keyed(k, 0.78, { f: 0.72, heavy: 1.35, deep: 165 }); own.stop(k, e, s); },
};
const sounds = {
  bpm: 100, levels: { calm: 0.4 }, gaps: { fall: 0.1, land: 0.12, notch: 0.03, click: 0.03 },
  tick() {},
  sfx: {
    land(k, e) { tick_(k, 150, 0.045, 0.09); glass(k, NOTE[e.kind] ?? 69, 0.014, 0.35); }, fail(k) { tick_(k, 96, 0.06, 0.16); }, clear(k) { bells(k, [60, 67, 72, 76], 0.09, { len: 1.4 }); },
    key(k) { const v = 0.22 * loud_(k); edge(k, 2300, 0.02, about(k, v, 0.25), 0, 1.3); body(k, 310, 0.03, v * 0.14); }, // one letter: a small key, seen from far
    click(k) { tick_(k, 1300, 0.018, 0.02); }, notch(k, e) { tick_(k, 700 + (e.index ?? 0) * 60, 0.022, 0.025); }, set(k) { tick_(k, 420, 0.03, 0.05); }, stop(k) { tick_(k, 120, 0.07, 0.14); }, allow(k) { glass(k, 76, 0.04, 0.4); }, deny(k) { tick_(k, 180, 0.05, 0.1); },
    "gate.ask"(k) { asks(k, true); }, ask(k) { asks(k); }, "plan.show"(k) { asks(k); }, done(k) { if (!now_(k)) bells(k, [72, 79], 0.12, { len: 1.1, gain: 0.035 }); },
    "goal.set"(k) { glass(k, 76, 0.02, 0.6); }, "goal.check"(k) { bells(k, [76, 69], 0.17, { index: 0.32, len: 0.9, gain: 0.022, bite: 0.12 }); }, // not yet: it goes down again
    strike(k) { bells(k, [57, 64, 69, 72, 76, 81], 0.05, { index: 0.32, len: 2.4, bite: 0.25 }); }, // a goal is reached, and no music gives its strike
  },
};
const own = sounds.sfx;
export const score = withHands(sounds, hands);
