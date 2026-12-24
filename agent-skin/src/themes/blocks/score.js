// The short sounds of glass and steel. While recorded music plays each of them takes the nearest notes of the chord that is heard (tune.js), is a purer bell, shorter and about half as loud: it sits under the music. Without music they are as written here.
import { hz } from "../../engine/sound.js";
import { fit, fitHz, under } from "./tune.js";
const SOFT = 0.5, SHORT = 0.7; let player = null; /** The music that plays, or null */ export const beside = (p) => { player = p; };
const now_ = (k, at = 0, len = 0) => under(player, k.now() + at, len);
/** A short knock with a bright edge */ const tick_ = (k, f, g = 0.03, len = 0.05) => { const t = now_(k, 0, len), q = t ? SOFT : 1; f = fitHz(f, t); k.noise({ len: len * 0.5, gain: g * 0.7 * q, filter: { type: "bandpass", from: f * 2.2, q: 2 } }); k.osc({ freq: f, to: t ? f : f * 0.96, len, gain: g * q }); };
/** Bells, one after the other: [note, …] */ const bells = (k, notes, step, { ratio = 2, index = 0.3, len = 1, gain = 0.03, bite = 0.2, loud = 1 }) => { const used = new Set(); notes.forEach((x, i) => { if (x === null) return; let n = x; const at = i * step, t = now_(k, at, len * SHORT); if (t) { n = fit(n, t); while (used.has(n)) do n++; while (!t.includes(n % 12)); used.add(n); } k.fm({ freq: hz(n), ratio: t ? 2 : ratio, index: t ? index * 0.6 : index, len: t ? len * SHORT : len, at: k.now() + at, gain: gain * (t ? Math.min(1, SOFT * loud) : 1), bite }); }); };
const glass = (k, n, gain = 0.03, len = 0.5, loud = 1) => bells(k, [n], 0, { ratio: 3.5, index: 0.35, len, gain, bite: 0.12, loud });
/** A request: one bell, or a second one after it */ const asks = (k, two) => { glass(k, 76, 0.05, 0.9, ASKS); if (two) bells(k, [null, 81], 0.13, { ratio: 3.5, index: 0.3, len: 1, gain: 0.04, bite: 0.12, loud: ASKS }); };
const NOTE = { read: 72, search: 76, edit: 69, bash: 67, web: 79, agent: 81, skill: 84 }, ASKS = 1.5; // a request must be heard, also over music
export const score = {
  bpm: 100, levels: { calm: 0.4 }, gaps: { fall: 0.1, land: 0.12, notch: 0.03, click: 0.03 },
  tick() {},
  sfx: {
    land(k, e) { tick_(k, 150, 0.045, 0.09); glass(k, NOTE[e.kind] ?? 69, 0.014, 0.35); }, fail(k) { tick_(k, 96, 0.06, 0.16); }, clear(k) { bells(k, [60, 67, 72, 76], 0.09, { len: 1.4 }); },
    click(k) { tick_(k, 1300, 0.018, 0.02); }, notch(k, e) { tick_(k, 700 + (e.index ?? 0) * 60, 0.022, 0.025); }, set(k) { tick_(k, 420, 0.03, 0.05); }, stop(k) { tick_(k, 120, 0.07, 0.14); }, allow(k) { glass(k, 76, 0.04, 0.4); }, deny(k) { tick_(k, 180, 0.05, 0.1); },
    "gate.ask"(k) { asks(k, true); }, ask(k) { asks(k); }, "plan.show"(k) { asks(k); }, done(k) { if (!now_(k)) bells(k, [72, 79], 0.12, { len: 1.1, gain: 0.035 }); },
    "goal.set"(k) { glass(k, 76, 0.02, 0.6); }, "goal.check"(k) { bells(k, [76, 69], 0.17, { index: 0.32, len: 0.9, gain: 0.022, bite: 0.12 }); }, // not yet: it goes down again
    strike(k) { bells(k, [57, 64, 69, 72, 76, 81], 0.05, { index: 0.32, len: 2.4, bite: 0.25 }); }, // a goal is reached, and no music gives its strike
  },
};
