// The sound of Encore: late in a rock club, nearly everybody has gone home. One quiet bed: the hum of an amplifier, the hiss of tape while the reels turn, a slow
// dark organ and a pair of brushes. It has no beat and no tune; the chords are drawn by chance and never swing to and fro between two. All of it is made here by
// code, no recordings, nothing taken from any band.
//
// USE     const sound = createSound(score); sound.start(story(game));   sound.event({ type, ... })   nothing is needed every frame
// PICTURE clamp  the big set changes          relay  a footswitch                     beam {on, index, pan}  a subagent starts, or ends (on: false)
//         tape   the reels start              stop   the reels brake                  click key swipe set notch {index}
//         quest.end {ok: true, clap}   the last chord, another one each time. clap: somebody at the bar claps, only if one sees it. A live session never sends it, so call it when the task is done
// AGENT   come by themselves from the engine: prompt ask plan.show gate.ask tool.error rest.start rest.end goal.end interrupt. A tool call makes no sound.
// BED     hum always, softer after three minutes without work. Hiss, organ and brushes only while the agent works, with long rests. A request silences the organ and
//         brushes until it is answered; compaction leaves one electric piano, then the others come back.
// OPTION  sound.update({ band: true }): each working subagent adds an instrument (piano, guitar, bass, shaker), together one small fill in 5 to 12 seconds. Off at first.
import { matter } from "../../engine/matter.js";
import { withHands } from "../../engine/touch.js";
const hz = (n) => 440 * 2 ** ((n - 70) / 12); // half a tone lower than written: the recorded music stands there

// Everything is around G, because the hum of the amplifier is a G (49 Hz and its overtones) and would be out of tune with another key. b: bass, v: organ.
export const CHORDS = {
  home: { b: 43, v: [58, 62, 69] }, warm: { b: 39, v: [58, 62, 67] }, open: { b: 36, v: [55, 58, 62] }, light: { b: 41, v: [57, 62, 67] },
  pale: { b: 38, v: [57, 60, 67] }, wide: { b: 46, v: [57, 60, 65] }, dusk: { b: 44, v: [60, 62, 67] },
};
const NAMES = Object.keys(CHORDS), BAND = ["piano", "guitar", "bass", "shaker"], STRING = 55, KEY = 62;

// ---------------------------------------------------------------- instruments, computed once
// They are made ahead in bites of a few ms, and after each bite setup() begins again from the top (engine/sound.js, rehearse). So whatever costs time belongs into a bake, which is remembered: beside it, it would be done again with every bite.
const levelled = new WeakSet(), top = (buffer) => { const first = buffer.getChannelData(0); if (levelled.has(first)) return buffer; levelled.add(first); let m = 1e-6; for (let c = 0; c < buffer.numberOfChannels; c++) for (const x of buffer.getChannelData(c)) m = Math.max(m, Math.abs(x)); for (let c = 0; c < buffer.numberOfChannels; c++) { const d = buffer.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] /= m; } return buffer; };
// A plucked string: a short noise that runs round in a delay line and gets duller each time. `slack` lets go of the string after a moment: its pitch sinks and it dies.
const string = (kit, seconds, slack = 0) => top(kit.bake(seconds, () => {
  const sr = kit.ctx.sampleRate, size = 4096, line = new Float32Array(size), N = sr / hz(STRING), noise = new Float32Array(Math.ceil(N) + 1); let y = 0, last = 0, warm = 0; for (let i = 0; i < noise.length; i++) { y += 0.33 * (kit.rand() * 2 - 1 - y); noise[i] = y; } const pickup = Math.round(N * 0.21);
  return (t, i) => {
    const loose = slack ? Math.max(0, t - 0.1) : 0, len = N * (1 + slack * (1 - Math.exp(-loose * 2.6))) - 0.5, from = i - len, whole = Math.floor(from), part = from - whole, read = (j) => (j < 0 ? 0 : line[j & (size - 1)]);
    const back = read(whole) * (1 - part) + read(whole + 1) * part, soft = (back + last) * 0.5; last = back; const x = (i < N ? (noise[i] ?? 0) - (noise[i - pickup] ?? 0) * 0.7 : 0) + soft * (0.9965 - loose * 0.02); line[i & (size - 1)] = x; warm += 0.3 * (x - warm); return warm;
  };
}));
// Electric piano: a bar and a short tine above it. Two of each, a hair apart, give the slow warm beat.
const keys = (kit) => top(kit.bake(2.8, () => {
  const sr = kit.ctx.sampleRate, bank = [[1, 1, 2.6], [2, 0.16, 1.5], [3, 0.05, 0.8], [7.03, 0.06, 0.16]].flatMap(([ratio, g, gone]) => [0, 0.8].map((off) => { const w = (6.2832 * (hz(KEY) * ratio + off)) / sr, r = Math.exp(-6.9 / (gone * sr)); return { a: 2 * r * Math.cos(w), b: -r * r, y: g * (off ? 0.4 : 0.6) * Math.sin(w), z: 0 }; }));
  return (t) => { let sum = 0; for (const m of bank) { sum += m.z; const n = m.a * m.y + m.b * m.z; m.z = m.y; m.y = n; } return Math.tanh(sum * 1.3) * Math.min(1, t / 0.006); };
}));
const clap = (kit, out, at, pan, g) => { const sr = kit.ctx.sampleRate, w = (6.2832 * (850 + kit.rand() * 1300)) / sr, r = Math.exp(-6.9 / (0.022 * sr)), a = 2 * r * Math.cos(w), b = -r * r, start = Math.floor(at * sr); let y = 0, z = 0; for (let i = 0; i < sr * 0.03 && start + i < out[0].length; i++) { const n = i < sr * 0.004 ? kit.rand() * 2 - 1 : 0, v = n + a * y + b * z; z = y; y = v; out[0][start + i] += v * g * (1 - Math.max(0, pan)); out[1][start + i] += v * g * (1 + Math.min(0, pan)); } };
// A small room of people, each with an own speed. They begin one after the other and stop one after the other.
const PEOPLE = 24, BITE = 512; let crowd = null;
const applause = (kit) => {
  const seconds = 6, sr = kit.ctx.sampleRate, n = Math.floor(seconds * sr);
  kit.bake((PEOPLE * BITE + 0.5) / sr, () => { const out = (crowd = [new Float32Array(n), new Float32Array(n)]); return (t, i) => { if (i % BITE) return 0; // no sound: only the claps, one person for each bite
    const pace = 0.2 + kit.rand() * 0.11, pan = kit.rand() * 1.4 - 0.7, g = 0.4 + kit.rand() * 0.6, end = 2.6 + kit.rand() * 3; for (let t = kit.rand() * 0.9; t < end; t += pace * (0.9 + kit.rand() * 0.2)) clap(kit, out, t, pan, g * Math.min(1, (end - t) / 1.2 + 0.2)); return 0; }; });
  return top(kit.bake(seconds, (c) => { const out = crowd; if (c) crowd = null; return (t, i) => out[c][i]; }, { channels: 2 }));
};

export const createScore = ({ dice = Math.random, band = false } = {}) => {
  const pick = (list) => list[Math.floor(dice() * list.length)], between = (a, b) => a + dice() * (b - a), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), waits = (s) => !!(s.gate || s.plan || s.ask || s.form || s.link);
  const note = (what, base) => (k, n, { gain = 0.08, at = k.now(), pan = 0, send = 0.3, bus } = {}) => k.play(k.mem[what], { at, gain: gain * between(0.88, 1.08), speed: (hz(n) / hz(base)) * between(0.9985, 1.0015), pan, send, bus }), piano = note("keys", KEY), guitar = note("string", STRING);
  const tap = (k, f, gain, len = 0.04, at) => k.noise({ at, len, gain, filter: { type: "bandpass", from: f * between(0.92, 1.08), q: 1.4 } }), thump = (k, f, gain, len = 0.09, at) => k.osc({ at, freq: f, to: f * 0.55, len, gain });
  const organ = (k, n, at, len, gain, attack = 1.8) => k.osc({ wave: k.mem.wave, freq: hz(n - 12), at, len, gain, attack: Math.min(attack, len * 0.6), sustain: 0.9, decay: 3, release: 2.4, spread: 2.5, vibrato: { hz: between(5.2, 6.1), cents: 3.5, delay: 1.2 }, bus: k.mem.organ });

  // ---------------------------------------------------------------- the bed
  const another = (m) => { const name = pick(NAMES.filter((n) => !m.road.includes(n) && (n !== "dusk" || dice() < 0.4))); m.road = [...m.road, name].slice(-3); return CHORDS[name]; };
  const hush = (m, fade) => { for (const v of m.held) v.stop(fade); m.held = []; };
  const chord = (k, at) => {
    const m = k.mem, len = between(6, 12), c = (m.chord = another(m)), v = dice() < 0.3 ? c.v.slice(0, 2) : c.v; m.held = m.held.slice(-8);
    v.forEach((n, i) => m.held.push(organ(k, n, at + i * between(0.05, 0.5), len, 0.036))); m.held.push(k.osc({ freq: hz(c.b), at, len, gain: 0.075, attack: 1.6, sustain: 0.9, decay: 3, release: 2.2, bus: m.low }));
    m.left -= 1; if (m.left > 0) m.next = at + len + between(-0.6, 1.4); else { m.left = 1 + Math.floor(dice() * 3); m.next = at + len + between(9, 26); }
  };
  const brush = (k, at, gain = 0.075) => { const len = between(0.7, 1.5), up = dice() < 0.5; k.noise({ at, len, gain: gain * between(0.6, 1), attack: len * between(0.3, 0.6), filter: { type: "bandpass", from: up ? 1900 : 3300, to: up ? 3500 : 2000, q: 0.7 }, bus: k.mem.brush }); };
  const brushes = (k, at) => { const m = k.mem; brush(k, at); if (dice() < 0.16) k.noise({ at: at + between(0.3, 0.8), len: 0.09, gain: 0.075, filter: { type: "bandpass", from: 1500, q: 0.8 }, bus: m.brush }); m.strokes -= 1; if (m.strokes > 0) m.stroke = at + between(1.2, 2.9); else { m.strokes = 4 + Math.floor(dice() * 9); m.stroke = at + between(10, 32); } };
  // At most one of the instruments says something: one to three notes of the chord that stands there.
  const fill = (k, at, many) => {
    const m = k.mem, c = m.chord ?? CHORDS.home, who = pick(BAND.slice(0, many)), notes = [...c.v, ...c.v.map((n) => n + 12)]; m.fill = at + between(5, 12);
    if (who === "shaker") { for (let j = 0, n = 2 + Math.floor(dice() * 2); j < n; j++) k.noise({ at: at + j * between(0.24, 0.34), len: 0.07, gain: 0.035, attack: 0.02, filter: { type: "highpass", from: 5200 }, bus: m.brush }); return; }
    if (who === "bass") { guitar(k, c.b + (c.b < 40 ? 12 : 0), { at, gain: 0.3, bus: m.dry }); return; }
    let i = Math.floor(dice() * 4), t = at; for (let j = 0, n = 1 + Math.floor(dice() * 3); j < n; j++) { (who === "piano" ? piano : guitar)(k, notes[clamp(i, 0, 5)], { at: t, gain: 0.2, bus: m.room }); t += between(0.22, 0.7); i += pick([-2, -1, 1, 2]); }
  };

  // The last chord: chord, instrument, order and speed of the notes are drawn anew, and neither chord nor instrument comes twice in a row.
  const last = (k, at, gain = 0.45) => {
    const m = k.mem, how = pick(["piano", "guitar", "organ", "both"].filter((h) => h !== m.how)), name = pick(NAMES.filter((n) => n !== m.ended && n !== "pale")), c = CHORDS[name], up = dice() < 0.5 ? 12 : 0, v = [c.b + 12, ...c.v, pick(c.v) + 12]; Object.assign(m, { how, ended: name, chord: c });
    if (how === "organ") v.slice(0, 4).forEach((n, i) => k.osc({ wave: m.wave, freq: hz(n - 12), at: at + i * 0.03, len: 1.1, gain: 0.05 * gain, attack: 0.05, sustain: 0.8, release: 1.6, vibrato: { hz: 6, cents: 4, delay: 0.3 }, filter: { from: 1500, to: 700 }, send: 0.4 }));
    if (how === "piano" || how === "both") { const gap = between(0.02, 0.09); v.slice(0, 4).forEach((n, i) => piano(k, n + (i ? up : 0), { at: at + i * gap, gain: 0.1 * gain, pan: -0.15, send: 0.35 })); }
    if (how === "guitar" || how === "both") { const late = how === "both" ? between(0.25, 0.5) : 0, gap = between(0.018, 0.06); (dice() < 0.8 ? v : [...v].reverse()).forEach((n, i) => guitar(k, n, { at: at + late + i * gap, gain: (how === "both" ? 0.06 : 0.095) * gain, pan: 0.25, send: 0.5 })); }
    k.osc({ freq: hz(c.b), at, len: 2.6, gain: 0.08 * gain, attack: 0.02 });
  };
  const two = (k, a, b, gap, gain = 0.062) => { piano(k, a, { gain: gain * 0.85, pan: -0.1 }); piano(k, b, { at: k.now() + gap, gain, pan: 0.1, send: 0.4 }); };

  return {
    bpm: 60, level: 4, levels: Object.fromEntries("calm council battle peril rest finale triumph".split(" ").map((a) => [a, 0.14])),
    gaps: { click: 0.05, key: 0.03, swipe: 0.12, set: 0.05, notch: 0.04, clamp: 0.25, relay: 0.08, beam: 0.4, tape: 1, stop: 1, prompt: 0.3, ask: 0.8, "plan.show": 0.8, "gate.ask": 1.5, "tool.error": 5, "rest.start": 2, "rest.end": 2, "quest.end": 4, "goal.end": 8, interrupt: 0.6 },
    setup(k) {
      const { ctx, mem: m } = k, parts = [0, 0.55, 1, 0.22, 0.5, 0, 0.1, 0, 0.16], hum = [[1, 0.3], [2, 1], [3, 0.3], [4, 0.32], [6, 0.12], [8, 0.05]];
      m.wave = ctx.createPeriodicWave(new Float32Array(9), new Float32Array(parts)); m.string = string(k, 2.6); m.slack = string(k, 1.3, 0.3); m.keys = keys(k); m.applause = applause(k);
      m.organ = k.strip({ level: 1, pan: -0.25, hall: 0.4, filter: { freq: 820, q: 0.5 } }); m.low = k.strip({ level: 1 }); m.brush = k.strip({ level: 0.9, pan: 0.3, hall: 0.2 }); m.room = k.strip({ level: 1, pan: 0.15, hall: 0.5 }); m.dry = k.strip({ level: 1, pan: -0.1, hall: 0.1 });
      // Whole periods of 49 Hz fit into one second, so the hum has no joint. It starts from silence.
      m.hum = k.loop(k.bake(1, () => (t) => hum.reduce((s, [h, g]) => s + g * Math.sin(307.8761 * h * t + h), 0) / 2, { loop: true }), k.world);
      const f = k.biquad("bandpass", 4200, 0.4); m.hiss = k.loop(k.hiss, f); f.connect(k.world);
      return Object.assign(m, { road: [], held: [], idle: 0, next: k.now() + between(2, 5), left: 2, stroke: k.now() + between(5, 12), strokes: 5, fill: 0, alone: 0, band, cut: -9 });
    },
    tick(k, { at, beat, state }) {
      const m = k.mem, work = !!state.working || !!state.resting; m.idle = work ? 0 : m.idle + beat;
      k.glide(m.hum.gain, m.idle > 180 ? 0.0016 : 0.004, 4, at); k.glide(m.hiss.gain, work && !waits(state) ? 0.002 : 0, 0.5, at);
      if (state.resting) { if (at < m.alone) return; m.alone = at + between(1.6, 4.2); const c = m.chord ?? CHORDS.home; piano(k, pick(c.v) + (dice() < 0.3 ? 12 : 0), { at, gain: 0.17, bus: m.room }); return; }
      if (!work || waits(state)) { if (m.held.length) hush(m, waits(state) ? 0.5 : 0.9); m.next = Math.max(m.next, at + 2.5); m.stroke = Math.max(m.stroke, at + 3); m.fill = Math.max(m.fill, at + 3); if (!work) m.next = Math.min(m.next, at + 6); return; }
      if (at >= m.next) chord(k, at); if (at >= m.stroke) brushes(k, at); const many = m.band ? state.minions?.size ?? 0 : 0; if (many && at >= m.fill) fill(k, at, many);
    },
    ambience: (k) => ({ band: on } = {}) => { if (on !== undefined) k.mem.band = !!on; },
    sfx: {
      click: (k) => { tap(k, 2100, 0.05, 0.03); thump(k, 260, 0.03, 0.04); }, key: (k) => tap(k, between(1500, 2300), 0.028, 0.025), set: (k) => { thump(k, 190, 0.07, 0.06); tap(k, 1100, 0.04); }, notch: (k, { index = 0 }) => { tap(k, 1700 + index * 90, 0.06, 0.025); thump(k, 230 + index * 12, 0.03, 0.04); },
      swipe: (k) => k.noise({ len: 0.2, attack: 0.07, gain: 0.032, filter: { type: "bandpass", from: 1500, to: 3200, q: 0.8 } }), // a page is turned
      prompt: (k) => { for (const d of [0, 0.09]) k.noise({ at: k.now() + d, len: 0.08, attack: 0.03, gain: 0.03, filter: { type: "bandpass", from: 3000, to: 4300, q: 1 } }); piano(k, 67, { at: k.now() + 0.16, gain: 0.05 }); }, // a stroke of the pen under the line
      clamp: (k) => { thump(k, 130, 0.09, 0.1); tap(k, 900, 0.05, 0.05); k.noise({ at: k.now() + 0.04, len: 0.45, attack: 0.08, gain: 0.014, filter: { type: "bandpass", from: 700, to: 2400, q: 0.7 } }); }, relay: (k) => { thump(k, 170, 0.08, 0.05); tap(k, 1500, 0.07, 0.025); tap(k, 2300, 0.045, 0.02, k.now() + between(0.05, 0.075)); },
      beam: (k, { on = true, index = 0, pan = 0.3 }) => { const v = (k.mem.chord ?? CHORDS.home).v, n = v[Math.abs(index) % 3] + 12; k.osc({ freq: hz(n), from: hz(on ? n - 5 : n + 2), glide: 0.25, len: 1.1, attack: 0.28, gain: on ? 0.028 : 0.02, pan, send: 0.5 }); },
      tape: (k) => { thump(k, 150, 0.05, 0.06); tap(k, 1300, 0.04); k.osc({ type: "triangle", freq: 58, to: 132, len: 0.8, attack: 0.3, gain: 0.014, at: k.now() + 0.05 }); }, stop: (k) => { if (k.now() - k.mem.cut > 0.5) { thump(k, 140, 0.05, 0.07); tap(k, 1000, 0.05); } k.osc({ type: "triangle", freq: 128, to: 44, len: 0.6, attack: 0.02, gain: 0.014 }); },
      ask: (k) => two(k, 65, 70, 0.19), "plan.show": (k) => { two(k, 62, 67, 0.17, 0.058); piano(k, 72, { at: k.now() + 0.36, gain: 0.05 }); }, "gate.ask": (k) => two(k, 67, 74, 0.22, 0.072),
      "tool.error": (k) => k.play(k.mem.slack, { gain: 0.07, speed: between(0.84, 1.12), pan: 0.2, send: 0.25 }),
      "rest.start": (k) => { const m = k.mem; hush(m, 0.45); m.alone = k.now() + 1.1; k.osc({ freq: 110, to: 49, len: 1.2, gain: 0.04, attack: 0.04 }); }, "rest.end": (k, e) => { const m = k.mem, t = k.now(); Object.assign(m, { next: t + 0.3, left: 2, stroke: t + 0.9, strokes: Math.max(m.strokes, 5) }); if (e.ok !== false) brush(k, t + 0.05, 0.09); },
      "quest.end": (k, e) => { if (!e.ok) return; const m = k.mem, t = k.now(); hush(m, 0.5); last(k, t); m.next = Math.max(m.next, t + 8); if (e.clap) { const tone = between(1150, 1400), pace = between(0.23, 0.31); for (let j = 0, n = 3 + Math.floor(dice() * 4); j < n; j++) k.noise({ at: t + 1.1 + j * pace * between(0.92, 1.08), len: 0.035, gain: 0.045 * between(0.6, 1), attack: 0.001, filter: { type: "bandpass", from: tone, q: 1.3 }, pan: 0.55, send: 0.3 }); } },
      "goal.end": (k, e) => { if (!e.met) return; const m = k.mem, t = k.now(); hush(m, 0.4); last(k, t, 0.6); k.play(m.applause, { at: t + 0.7, gain: 0.11, speed: between(0.94, 1.07), send: 0.35 }); const c = another(m); c.v.forEach((n, i) => organ(k, n, t + 3 + i * 0.2, 4, 0.13, 1.4)); [c.b + 12, ...c.v, c.v[1] + 12].forEach((n, i) => guitar(k, n, { at: t + 4.3 + i * 0.045, gain: 0.07, pan: 0.2, send: 0.5 })); m.chord = c; m.next = t + 13; },
      interrupt: (k) => { const m = k.mem; hush(m, 0.05); m.cut = k.now(); thump(k, 120, 0.055, 0.1); tap(k, 700, 0.06, 0.07); },
    },
  };
};
const sounds = createScore(), OLD = sounds.sfx;
// ---- controls: the keys of a tape deck, the pointer knob of an amplifier, the case of a cassette. Short and dry, each a little different, clearly below the music; test/hands.test.mjs
/** How loud all controls are together: 1.4 is 3 dB louder, 0.7 is 3 dB softer */ const CONTROLS = 0.46;
const { hit, slide } = matter(CONTROLS), DULL = [["n", 620, 0.07, 0.75, 0, 0.8], ["s", 146, 0.08, 0.16]], SOFT = [["n", 1900, 0.022, 1]];
const DECK = [["n", 1750, 0.018, 0.45], ["t", 640, 0.03, 0.06], ["n", 820, 0.05, 1, 0.016, 1.2], ["s", 142, 0.07, 0.17, 0.016]], KNOB = [["n", 1500, 0.02, 0.9, 0, 1.4], ["t", 560, 0.03, 0.1], ["s", 205, 0.04, 0.1]], CASE = [["n", 2300, 0.022, 0.6, 0, 1], ["t", 905, 0.028, 0.07], ["n", 1250, 0.035, 0.6, 0.02]];
const hands = {
  press(k) { hit(k, DECK, 0.7); }, choose(k) { hit(k, CASE, 0.5); hit(k, DECK, 0.5, { f: 0.9, at: 0.03 }); }, step: OLD.notch, switch: OLD.set,
  open(k) { hit(k, CASE, 0.6); slide(k, 800, 1900, 0.11, 0.13, 0.015); }, close(k) { slide(k, 1700, 800, 0.07, 0.11); hit(k, CASE, 0.62, { f: 0.82, at: 0.03 }); }, back(k) { hit(k, KNOB, 0.3, { f: 0.9 }); hit(k, DECK, 0.55, { f: 0.82, at: 0.012 }); },
  key(k) { hit(k, KNOB, 0.2, { f: 1.25 }); }, refuse(k) { hit(k, DULL, 0.6); }, roll(k) { hit(k, SOFT, 0.16, { f: 0.9 }); }, send: null /* its own prompt */,
  answer(k, e, s) { hit(k, DECK, 0.85, { f: e.choice === "deny" ? 0.78 : 0.95 }); OLD.relay(k, e, s); }, stop(k, e, s) { hit(k, DECK, 0.88, { f: 0.72 }); OLD.interrupt(k, e, s); }, // the key and the voice that was there before start together and are heard as one
};
export const score = withHands(sounds, hands, { echo: { stop: ["interrupt"], answer: ["relay"], open: ["swipe"], close: ["swipe"] } });
