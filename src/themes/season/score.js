// "Season One": a small band by an open window, 84 beats a minute, around D. The music itself lives in music/: songs.js (tunes and chords), arrange.js (who
// plays what), program.js (what is played when), instruments.js (the players, computed), desk.js (the mixing desk). This file says which mood it is, and
// holds the sound effects and the sounds of the place.
//   sound.update({ hour: 0 morning .. 4 night, rate, talk: words are coming, focus: a decision waits, quiet })
import { matter } from "../../engine/matter.js";
import { withHands } from "../../engine/touch.js";
import { hz } from "../../engine/sound.js";
import { createDesk } from "./music/desk.js";
import { story as tale } from "../abyss/score.js";

// The loudness of each mood is set in music/program.js, so that a question in the middle of work needs no change of act.
const LEVELS = { calm: 0.6, council: 0.6, battle: 0.6, peril: 0.6, rest: 0.6, finale: 0.65, triumph: 0.6 };
const setup = (kit) => ({ desk: createDesk(kit, { beat: 60 / 84 / 4 }) });
/** A decision that waits comes before everything else, then the big moments, then work. A quiet evening turns into the night. */
const mood = (act, s, hour) => (s.gate || s.plan || s.ask || s.form || s.link ? "wait" : act === "rest" ? "night" : act === "finale" ? "feast" : act === "triumph" ? "cheer" : act === "peril" || s.trouble ? "trouble" : s.working || act === "battle" || act === "council" ? "work" : hour > 3.4 ? "night" : "day");
function tick(kit, t, band) { band.desk.step(t, t.s ? band.mood : (band.mood = kit.mem.mood = mood(t.act, t.state, kit.mem.hour ?? 0))); }

/** The state for sound.start(). `trouble`: three tools in a row failed for the main agent. It ends with the next one that works, or when the work ends, and
 *  does not come again for ten minutes. What subagents do does not count, and a permission that was denied is not a failure. */
export const FAILURES = 3, REST = 600;
export function story(game, { clock = () => performance.now() / 1000, ...more } = {}) {
  const told = tale(game, { clock, ...more }); let fails = 0, trouble = false, last = -Infinity;
  game.on((e) => {
    if (e.type === "reset" || e.type === "turn.end" || e.type === "interrupt") { fails = 0; trouble = false; } if (e.replay || e.by) return;
    if (e.type === "tool.error") { if (++fails >= FAILURES && !trouble && clock() - last >= REST) { trouble = true; last = clock(); } } else if ((e.type === "tool.end" && !e.stopped) || e.type === "diff") { fails = 0; trouble = false; }
  });
  return () => { const s = told(); return trouble ? { ...s, trouble } : s; };
}

const paper = (kit, gain = 0.1, len = 0.16, from = 3200, pan = 0) => { kit.noise({ len, gain, attack: 0.02, filter: { type: "bandpass", from, to: from * 0.55, q: 0.6 }, pan }); kit.noise({ at: kit.now() + len * 0.45, len: len * 0.6, gain: gain * 0.6, attack: 0.008, filter: { type: "highpass", from: 4200 }, pan }); };
const bell = (kit, n = 88, gain = 0.09, at = kit.now(), pan = 0.2) => { kit.fm({ freq: hz(n), ratio: 2.76, index: 1.5, at, len: 1.5, gain, bite: 0.2, send: 0.25, pan }); kit.fm({ freq: hz(n + 7), ratio: 1.5, index: 0.5, at, len: 0.8, gain: gain * 0.4, send: 0.2, pan }); };
const notes = (kit, list, gap = 0.09, gain = 0.11) => list.forEach((n, i) => kit.fm({ freq: hz(n), ratio: 1, index: 0.8, at: kit.now() + i * gap, len: 0.7, gain, bite: 0.2, send: 0.25 }));
const pop = (kit, f = 420, gain = 0.1) => kit.osc({ freq: f, to: f * 1.9, len: 0.07, gain, attack: 0.004 });
// Touches: a hand on hair, a poke, the flower, the glasses. Small, and each time a little different, because they come often.
const pat = (kit, gain = 0.10) => { const f = 1500 + kit.rand() * 500; kit.noise({ len: 0.16, gain, attack: 0.03, filter: { type: "bandpass", from: f, to: f * 0.6, q: 0.7 } }); kit.osc({ freq: 210, to: 150, len: 0.09, gain: gain * 0.9, attack: 0.01 }); };
const TAP = { head: (k) => pat(k), her: (k) => pat(k, 0.08), cheek: (k) => pop(k, 460 + 60 * k.rand(), 0.12), flower: (k) => notes(k, k.rand() < 0.5 ? [86, 90] : [88, 93], 0.06, 0.07), glasses: (k) => k.fm({ freq: hz(98), ratio: 3.4, index: 0.9, len: 0.25, gain: 0.07, bite: 0.15, send: 0.15 }), many: (k) => { k.osc({ freq: 300, to: 520, len: 0.16, gain: 0.12, attack: 0.02 }); k.noise({ at: k.now() + 0.15, len: 0.14, gain: 0.05, attack: 0.02, filter: { type: "bandpass", from: 1700, to: 900, q: 0.8 } }); } };
const TOOL = {
  read: (k) => paper(k, 0.10, 0.2), run: (k) => { k.osc({ type: "square", freq: 95, to: 60, len: 0.09, gain: 0.05, filter: { from: 700 } }); k.noise({ at: k.now() + 0.05, len: 0.05, gain: 0.09, filter: { type: "bandpass", from: 1900, q: 2 } }); }, edit: (k) => [0, 0.07, 0.15].forEach((d) => k.noise({ at: k.now() + d, len: 0.07, gain: 0.05, attack: 0.02, filter: { type: "bandpass", from: 4600, to: 3300, q: 1.4 } })), web: (k) => { for (let i = 0; i < 9; i++) k.fm({ freq: i % 2 ? 1180 : 1420, ratio: 1.4, index: 0.7, at: k.now() + i * 0.045, len: 0.09, gain: 0.032 }); }, agent: (k) => notes(k, [74, 78], 0.08, 0.08), skill: (k) => { k.noise({ len: 0.07, gain: 0.12, filter: { type: "bandpass", from: 900, q: 1.5 } }); notes(k, [78, 81, 86], 0.07, 0.09); }, tool: (k) => pop(k, 360),
};
const sfx = {
  paper: (k) => paper(k, 0.09, 0.18), tap: (k, e) => (TAP[e.place] ?? TAP.her)(k), outfit: (k) => { k.noise({ len: 1.1, gain: 0.07, attack: 0.35, filter: { type: "bandpass", from: 900, to: 3600, q: 0.7 }, send: 0.2 }); [74, 78, 81, 86, 90].forEach((n, i) => k.fm({ freq: hz(n), ratio: 2, index: 0.5, at: k.now() + 0.15 + i * 0.16, len: 0.8, gain: 0.05, bite: 0.2, send: 0.35, pan: -0.3 + i * 0.15 })); }, "outfit.end": (k) => bell(k, 90, 0.07), ornament: (k) => { k.fm({ freq: hz(95), ratio: 2.76, index: 1, len: 0.5, gain: 0.06, bite: 0.15, send: 0.25, pan: 0.15 }); },
  key: (k) => k.noise({ len: 0.018, gain: 0.030, filter: { type: "bandpass", from: 2300 + k.rand() * 1100, q: 1.2 } }), click: (k) => { pop(k, 520, 0.06); paper(k, 0.04, 0.07, 4200); }, notch: (k, e) => pop(k, 400 + 70 * (e.index ?? 0), 0.07), set: (k) => pop(k, 330, 0.09), prompt: (k) => { paper(k, 0.12, 0.26, 2700, -0.3); notes(k, [74, 81], 0.1, 0.07); }, queue: (k) => { paper(k, 0.08, 0.14, 3600); k.osc({ freq: 180, to: 120, at: k.now() + 0.14, len: 0.08, gain: 0.1 }); },
  tool: (k, e) => TOOL[e.kind]?.(k) ?? TOOL.tool(k), scry: (k) => TOOL.web(k), "tool.error": (k) => { k.osc({ type: "triangle", freq: 300, to: 130, len: 0.26, gain: 0.12 }); pop(k, 640, 0.05); }, denied: (k) => k.osc({ type: "triangle", freq: 220, to: 160, len: 0.2, gain: 0.12 }), diff: (k) => { TOOL.edit(k); notes(k, [81], 0, 0.05); },
  "minion.start": (k) => { [0, 0.1, 0.2].forEach((d, i) => k.osc({ freq: 240 + 60 * i, to: 380 + 60 * i, at: k.now() + d, len: 0.06, gain: 0.06, pan: 0.4 })); }, "minion.end": (k, e) => notes(k, e.ok === false ? [71, 67] : [78, 83], 0.09, 0.08), "spell.start": (k) => k.noise({ len: 0.7, gain: 0.05, attack: 0.3, filter: { type: "lowpass", from: 300, to: 620 } }), "spell.end": (k, e) => (e.ok ? [0, 0.16, 0.32].forEach((d) => k.osc({ freq: 1480, at: k.now() + d, len: 0.1, gain: 0.03 })) : sfx["tool.error"](k)),
  "gate.ask": (k) => { bell(k, 86, 0.09); bell(k, 81, 0.06, k.now() + 0.16); k.duck(0.35, 0.8); }, "plan.show": (k) => { paper(k, 0.14, 0.4, 2200); notes(k, [74, 78, 81], 0.1, 0.07); }, ask: (k) => { bell(k, 83, 0.07); }, link: (k) => bell(k, 83, 0.07), form: (k) => paper(k, 0.12, 0.3), "gate.answer": (k, e) => notes(k, e.choice === "deny" ? [69, 66] : [81, 86], 0.07, 0.09), "plan.end": (k, e) => notes(k, e.ok ? [78, 81, 86] : [69, 66], 0.08, 0.09), "ask.answer": (k) => notes(k, [81, 85], 0.07, 0.08),
  ship: (k) => { [0, 0.5].forEach((d, i) => k.osc({ type: "sawtooth", freq: 146.8, at: k.now() + d, len: i ? 0.9 : 0.35, attack: 0.05, sustain: 0.9, release: 0.2, gain: 0.06, filter: { from: 620 }, send: 0.5, pan: -0.5, spread: 5 })); }, memory: (k) => k.noise({ len: 0.05, gain: 0.12, filter: { type: "highpass", from: 2600 } }), retry: (k) => pop(k, 300, 0.07), interrupt: (k) => { bell(k, 93, 0.12); bell(k, 93, 0.09, k.now() + 0.13); }, rewind: (k) => [0, 0.06, 0.12, 0.18].forEach((d) => paper(k, 0.05, 0.08, 3000 + d * 6000)),
  "rest.start": (k) => { notes(k, [81, 78, 74, 69], 0.24, 0.09); k.noise({ len: 1.4, gain: 0.03, attack: 0.6, filter: { type: "lowpass", from: 500 } }); }, "rest.end": (k) => { for (let i = 0; i < 5; i++) k.osc({ freq: 2500 + 420 * (i % 3), to: 3300 + 200 * (i % 2), at: k.now() + i * 0.13 + 0.05 * (i % 2), len: 0.07, gain: 0.025, pan: -0.5 }); notes(k, [69, 74, 78, 81], 0.11, 0.08); }, "quest.end": (k, e) => { if (e.ok) { notes(k, [74, 78, 81, 86, 90], 0.085, 0.12); k.noise({ at: k.now() + 0.05, len: 0.12, gain: 0.08, filter: { type: "bandpass", from: 2400, q: 6 } }); } },
  "goal.set": (k) => { paper(k, 0.15, 0.5, 2000); notes(k, [74, 81, 78, 86], 0.13, 0.1); }, "goal.end": (k, e) => { if (!e.met) return notes(k, [71, 69], 0.12, 0.07); for (let i = 0; i < 6; i++) { const at = k.now() + 0.2 + i * 0.65; k.noise({ at, len: 0.5, gain: 0.05, attack: 0.3, filter: { type: "bandpass", from: 600, to: 2100, q: 3 }, pan: -0.6 + i * 0.24 }); k.noise({ at: at + 0.5, len: 0.9, gain: 0.12, filter: { type: "lowpass", from: 1800, to: 160 }, send: 0.4, pan: -0.6 + i * 0.24 }); } notes(k, [74, 78, 81, 86, 90, 93], 0.1, 0.12); },
  notice: (k, e) => e.level === "error" && sfx["tool.error"](k), hatch: (k) => { bell(k, 91, 0.12); bell(k, 86, 0.1, k.now() + 0.18); k.noise({ at: k.now() + 0.1, len: 0.5, gain: 0.06, attack: 0.2, filter: { type: "bandpass", from: 500, to: 900, q: 1 } }); }, cg: (k) => { paper(k, 0.1, 0.35, 2400); notes(k, [86, 90], 0.09, 0.05); }, eyecatch: (k) => { notes(k, [78, 81, 86, 85, 86], 0.12, 0.12); },
};
// The band fills the octaves in which these sounds were made to be heard, so each is lifted until it stands out (measured by octave, 2026-12-23): what is
// small gets more, what was already loud stays about as it was.
const LIFT = { "quest.end": 1.2, interrupt: 1, "plan.show": 1.4, "gate.ask": 1.6, "goal.end": 1.3, hatch: 1.3, eyecatch: 1.3, "tool.error": 2.6, denied: 2.6, "minion.start": 3.4, tap: { cheek: 2.6, many: 2.4 }, tool: { run: 2.6, web: 3, agent: 2.2 } }, SOUNDS = ["osc", "fm", "noise"];
const louder = (kit, by) => ((kit.mem.louder ??= new Map()).get(by) ?? kit.mem.louder.set(by, { ...kit, ...Object.fromEntries(SOUNDS.map((n) => [n, (o) => kit[n]({ ...o, gain: (o.gain ?? 0.2) * by })])) }).get(by));
const lifted = Object.fromEntries(Object.entries(sfx).map(([name, play]) => [name, (kit, e, s) => { const l = LIFT[name], by = typeof l === "object" ? l[e.place ?? e.kind] : l; return play(louder(kit, by ?? 1.9), e, s); }]));
// The sea never quite stops. Cicadas at noon, crickets at night, a kettle while somebody works; and her voice, one soft tone for a few letters.
function ambience(kit) {
  const { loop, hiss, biquad, gain, world, now, rand } = kit, low = biquad("lowpass", 520), sea = gain(0, world); low.connect(sea); const surf = loop(hiss, low); surf.gain.value = 1; kit.lfo(surf.gain, 0.09, 0.45); kit.lfo(surf.gain, 0.061, 0.3); const band = biquad("bandpass", 4900, 9), bug = gain(0, world), saw = gain(0.5, bug); band.connect(saw); loop(hiss, band).gain.value = 1; kit.lfo(saw.gain, 13, 0.5); const steam = biquad("bandpass", 1500, 0.9), pot = gain(0, world); steam.connect(pot); loop(hiss, steam).gain.value = 0.7; let next = 0, cricket = 0;
  return ({ hour = 0, talk = false, work = 0, rate = 0, focus = false }) => {
    const t = now(), hush = focus ? 0.5 : 1; kit.mem.hour = hour; kit.glide(sea.gain, 0.050 * hush, 1.5); kit.glide(bug.gain, 0.020 * hush * Math.max(0, 1 - Math.abs(hour - 1.2) * 1.1), 3); kit.glide(pot.gain, 0.0035 * work * hush, 2); kit.space(0, focus ? 0.28 : 0);
    if (hour > 3 && t > cricket) { cricket = t + 1.1 + rand() * 1.6; for (let i = 0; i < 3; i++) kit.osc({ freq: 4100, at: t + i * 0.055, len: 0.04, gain: 0.007 * hush, pan: rand() - 0.5 }); }
    if (talk && t > next) { next = t + Math.max(0.075, 0.13 - rate * 0.0003); const f = 392 * (1 + (rand() - 0.5) * 0.16); kit.osc({ type: "triangle", freq: f, to: f * (0.96 + rand() * 0.1), len: 0.045, gain: 0.026, attack: 0.008, filter: { type: "bandpass", from: 1100, q: 0.8 } }); }
  };
}
// ---- controls: cards and paper on a wooden school desk, and a pencil. Short and dry, each a little different, clearly below the music; test/hands.test.mjs
/** How loud all controls are together: 1.4 is 3 dB louder, 0.7 is 3 dB softer */ const CONTROLS = 0.55;
const { hit, slide } = matter(CONTROLS), DULL = [["n", 620, 0.07, 0.75, 0, 0.8], ["s", 146, 0.08, 0.16]], SOFT = [["n", 1900, 0.022, 1]];
const CARD = [["n", 2100, 0.028, 0.6, 0, 0.8], ["n", 760, 0.045, 0.65, 0.008], ["s", 215, 0.05, 0.1, 0.008]], PENCIL = [["n", 3100, 0.012, 0.5], ["t", 1430, 0.022, 0.07], ["s", 470, 0.03, 0.07]], DESK = [["n", 1150, 0.03, 0.8], ["t", 510, 0.035, 0.07], ["s", 182, 0.06, 0.15]];
const hands = {
  press: lifted.click, choose(k) { hit(k, PENCIL, 0.4); hit(k, DESK, 0.55, { at: 0.012 }); }, step: lifted.notch, switch: lifted.set,
  open(k) { slide(k, 1500, 3000, 0.12, 0.2); hit(k, CARD, 0.45); }, close(k) { slide(k, 2700, 1300, 0.08, 0.17); hit(k, DESK, 0.5, { f: 0.9, at: 0.035 }); }, back(k) { slide(k, 2400, 1500, 0.06, 0.13); hit(k, CARD, 0.5, { f: 0.84, at: 0.015 }); },
  refuse(k) { hit(k, DULL, 0.6); }, roll(k) { hit(k, SOFT, 0.16, { f: 1.2 }); }, send: null /* its own prompt */,
  answer(k, e, s) { hit(k, DESK, 0.85, { f: e.choice === "deny" ? 0.78 : 0.95 }); lifted["gate.answer"](k, e, s); }, stop(k, e, s) { hit(k, DESK, 0.88, { f: 0.72 }); lifted.interrupt(k, e, s); }, // the key and the voice that was there before start together and are heard as one
};
export const score = withHands({ bpm: 84, setup, tick, sfx: lifted, ambience, levels: LEVELS, enter: Object.fromEntries(Object.keys(LEVELS).map((act) => [act, { grid: 16, lead: 1 }])), gaps: { key: 0.03, tool: 0.12, diff: 0.12, "tool.error": 0.3, click: 0.05, cg: 1, tap: 0.08, ornament: 0.5 } }, hands, {});
