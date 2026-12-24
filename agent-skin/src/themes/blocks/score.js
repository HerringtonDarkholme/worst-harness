// The short sounds of glass and steel. Their notes are A, C, E and G, which fit nearly everywhere in the music (music.js).
import { hz } from "../../engine/sound.js";
const tick_ = (k, f, g = 0.03, len = 0.05) => { k.noise({ len: len * 0.5, gain: g * 0.7, filter: { type: "bandpass", from: f * 2.2, q: 2 } }); k.osc({ freq: f, to: f * 0.96, len, gain: g }); }, glass = (k, n, g = 0.03, len = 0.5) => k.fm({ freq: hz(n), ratio: 3.5, index: 0.35, len, gain: g, bite: 0.12 });
const NOTE = { read: 72, search: 76, edit: 69, bash: 67, web: 79, agent: 81, skill: 84 };
export const score = {
  bpm: 100, levels: { calm: 0.4 }, gaps: { fall: 0.1, land: 0.12, notch: 0.03, click: 0.03 },
  tick() {},
  sfx: {
    land(k, e) { tick_(k, 150, 0.045, 0.09); glass(k, NOTE[e.kind] ?? 69, 0.014, 0.35); }, fail(k) { tick_(k, 96, 0.06, 0.16); }, clear(k) { [60, 67, 72, 76].forEach((n, i) => k.fm({ freq: hz(n), ratio: 2, index: 0.3, len: 1.4, at: k.now() + i * 0.09, gain: 0.03, bite: 0.2 })); },
    click(k) { tick_(k, 1300, 0.018, 0.02); }, notch(k, e) { tick_(k, 700 + (e.index ?? 0) * 60, 0.022, 0.025); }, set(k) { tick_(k, 420, 0.03, 0.05); }, stop(k) { tick_(k, 120, 0.07, 0.14); }, allow(k) { glass(k, 76, 0.04, 0.4); }, deny(k) { tick_(k, 180, 0.05, 0.1); },
    "gate.ask"(k) { glass(k, 76, 0.05, 0.9); k.fm({ freq: hz(81), ratio: 3.5, index: 0.3, len: 1, at: k.now() + 0.13, gain: 0.04, bite: 0.12 }); }, ask(k) { glass(k, 76, 0.05, 0.9); }, "plan.show"(k) { glass(k, 76, 0.05, 0.9); }, done(k) { [72, 79].forEach((n, i) => k.fm({ freq: hz(n), ratio: 2, index: 0.3, len: 1.1, at: k.now() + i * 0.12, gain: 0.035, bite: 0.2 })); },
    strike(k) { [57, 64, 69, 72, 76, 81].forEach((n, i) => k.fm({ freq: hz(n), ratio: 2, index: 0.32, len: 2.4, at: k.now() + i * 0.05, gain: 0.03, bite: 0.25 })); }, // a goal is reached
  },
};
