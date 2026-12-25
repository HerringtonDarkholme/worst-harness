// "Abyss": slow music for deep water, 60 beats a minute, around E. All of it is synthesised.
// One idea holds it together, the call: E, up to B, down through A to F sharp. It has no third, so the harmony under it decides whether it
// is dark or dawn. It is hinted at in calm, sinks in council, hides in the wreck, opens out in the finale, and the whale sings it.
//
// USE     const sound = createSound(score); sound.start(story(game)); game.on((e) => e.replay || sound.event(e));
//         story() is needed because a live session never sends quest.start: without it only calm, council and rest would ever play.
//         Every frame: sound.update({ depth, thrust, near, focus, glint })
//           depth  0 surface .. 1 seabed. Water, hull, waves and the dullness of the music follow it
//           thrust 0..1 thruster power, or pass `rate` in tokens per second instead
//           near   0..1 how close the animal is (heartbeat, dark strings). Optional: a failed tool raises it for a minute anyway
//           focus  true while a decision waits: the engine steps back and the music is a little duller
//           glint  0..1 how bright a flash of light outside is right now. Optional: a rise past 0.55 may call a note or two
// ACTS    calm | council descent | battle wreck, with danger as a layer driven by `near` | peril little context left, near the seabed | rest cabin air | finale ascent | triumph dawn
// AGENT   every event of core.js that deserves a sound: prompt queue text thinking tool tasks tool.error usage minion.start minion.end spell.start spell.end
//         gate.ask gate.answer plan.show plan.end ask ask.answer form link form.end quest.start quest.end rest.start rest.end rewind interrupt turn.start turn.end
//         withdraw loadout notice connection reset. A beacon pulses by itself for as long as its shell is in state.spells.
// THEME   key click (a pad), strip {index, of}, notch {index}, set (a part is let go), cast.* skill.* ship.* {pan, small} (casts.js, dock.js, moments.js), ascend, submerge, brown, ballast, slam, hatch (when the dive begins), bubbles, creak, groan, surface, gull, well {size 0..1, of 0..3, pan} (a task is done), fathom (the seabed is near)
// EGGS    whale (21 s) squid anglerfish eel octopus shoal leviathan (20 s) city (15 s) mermaid (13 s) girl
//         For example sound.event({ type: "whale", from: -0.8, to: 0.8 }). from and to are the stereo path and may be left out.
import { matter } from "../../engine/matter.js";
import { withHands } from "../../engine/touch.js";
import { hz } from "../../engine/sound.js";

// b: bass. v: four notes for the strings. All of them carry the call.
const C = {
  Em: { b: 40, v: [55, 59, 64, 66] }, D: { b: 38, v: [54, 57, 59, 64] }, CM: { b: 36, v: [52, 55, 59, 66] }, Bm: { b: 35, v: [54, 57, 62, 64] }, Am: { b: 33, v: [55, 59, 60, 64] }, G: { b: 31, v: [50, 54, 57, 59] },
  Fs: { b: 30, v: [52, 57, 60, 64] }, F: { b: 29, v: [52, 57, 59, 60] }, Low: { b: 28, v: [47, 52, 54, 59] }, G2: { b: 43, v: [54, 59, 62, 66] }, Bs: { b: 35, v: [52, 57, 59, 66] },
  E: { b: 28, v: [56, 59, 64, 66] }, A9: { b: 33, v: [56, 59, 61, 64] }, Cs: { b: 37, v: [52, 56, 59, 63] }, Fm: { b: 30, v: [57, 59, 61, 64] },
};
const row = (names) => names.split(" ").map((n) => C[n]);
const CALM = [row("Em CM G D"), row("CM Am Em D"), row("G D Am Em")], SINK = row("Em D CM Bm Am G Fs F Low"), DEEP = row("Low F Low Fs");
const ROADS = { home: row("Em Em CM CM Am Am Bm Bm"), walk: row("Em D CM Bm Am G CM Bm"), drone: row("Low Low Low Low F F Low Low"), dark: row("Am Am Em Em F F Bm Bm") };
const RISE = row("CM D Em Em G2 G2 A9 Bs"), DAWN = row("E A9 Cs E"), HOME = row("E A9 Cs Fm"), AIR = row("CM G2 D Em");

// Melodies: [step, note, length] in each bar.
const CALL = [[[0, 64, 7], [6, 71, 11]], [[0, 69, 5], [4, 66, 12]]], ANSWER = [[[0, 64, 7], [6, 71, 11]], [[0, 76, 9], [8, 71, 8]]], OPEN = [[[0, 71, 7], [6, 76, 11]], [[0, 78, 5], [4, 76, 14]]];
const THEME = [...CALL, ...ANSWER, ...CALL, ...OPEN], ARRIVE = [...CALL, ...OPEN], NOTES = [64, 66, 71, 76, 78];

// Eight-bar stretches of the wreck. After the first round they are drawn at random, never the same twice in a row.
const STRETCHES = [
  { road: "home", pulse: 1, strings: 1 }, { road: "walk", pulse: 1, strings: 1, cello: 1 }, { road: "drone", pulse: 2, choir: 1 }, { road: "home", pulse: 1, strings: 1, glass: 1 },
  { road: "dark", pulse: 0, strings: 1, choir: 1 }, { road: "drone", pulse: 2, glass: 1 }, { road: "walk", pulse: 1, choir: 1, cello: 1 }, { road: "dark", pulse: 2, strings: 1 },
];
const PULSE = [[], [1, 0, 0.45, 0, 0.7, 0, 0.45, 0, 0.85, 0, 0.45, 0, 0.7, 0, 0.55, 0.3], [1, 0, 0, 0, 0.6, 0, 0, 0, 0.8, 0, 0, 0, 0.6, 0, 0, 0]];
const LEVELS = { calm: 0.32, council: 0.4, battle: 0.46, peril: 0.5, rest: 0.42, finale: 0.6, triumph: 0.64 };

// ---------------------------------------------------------------- the band
function setup(kit) {
  const { ctx, gain, biquad, bake, rand, music, mem } = kit, sr = ctx.sampleRate;
  // A far longer room than the engine's. Three seconds are computed; two slow echoes of their smeared tail carry them on to seven, at half the cost.
  const hall = ctx.createConvolver(), sea = gain(1), back = gain(0.8, music);
  hall.buffer = bake(2.9, () => { let y = 0; return (t) => { const k = t / 2.9, a = 1 - Math.exp((-6.283 * 5200 * 0.2 ** k) / sr); y += a * (rand() * 2 - 1 - y); return t < 0.02 ? 0 : y * Math.min(1, t * 9) * Math.exp(-4.4 * k); }; }, { channels: 2 });
  sea.connect(hall).connect(back); for (const [seconds, pan] of [[0.79, -0.7], [1.07, 0.7]]) { const d = ctx.createDelay(2), low = biquad("lowpass", 1100, 0.4), p = ctx.createStereoPanner(); d.delayTime.value = seconds; p.pan.value = pan; hall.connect(d).connect(low).connect(gain(0.5)).connect(d); low.connect(p).connect(gain(0.42, back)); }
  // Far away in the water: dull, and it comes back twice. Creatures and the sunken piano use it.
  const far = gain(1), dull = biquad("lowpass", 1500, 0.4), late = ctx.createDelay(2), again = gain(0.42), wet = gain(0.5, kit.sfx); late.delayTime.value = 1.15; far.connect(dull).connect(late).connect(again).connect(late); late.connect(wet); mem.far = far; mem.cave = caveOf(kit);

  const chan = ({ level = 1, pan = 0, wash = 0.5, filters = [] }) => {
    const input = gain(1), out = gain(level), p = ctx.createStereoPanner(); p.pan.value = pan; let last = input;
    const list = filters.map(([type, f, q, db]) => { const b = biquad(type, f, q); if (db) b.gain.value = db; last.connect(b); return (last = b); });
    last.connect(out).connect(p); p.connect(music); p.connect(gain(wash, sea)); return { input, filter: list[0], level: out.gain, music: true };
  };
  // A saw through three resonances sounds like people singing "ooh".
  const voices = (pan) => { const input = gain(1), out = chan({ level: 0.9, pan, wash: 0.8, filters: [["lowpass", 2600, 0.5]] }); for (const [f, q, g] of [[340, 4, 1], [760, 6, 0.55], [2350, 6, 0.3]]) { const b = biquad("bandpass", f, q); input.connect(b).connect(gain(g, out.input)); } return { input, music: true }; };
  const band = {
    strings: [-0.6, 0.6].map((pan) => chan({ level: 0.9, pan, wash: 0.65, filters: [["lowpass", 1300, 0.5], ["highpass", 110, 0.5], ["peaking", 480, 1, 3]] })),
    choir: [-0.45, 0.45].map(voices), sub: chan({ level: 0.9, wash: 0 }), glass: chan({ level: 1.5, pan: 0.25, wash: 0.9 }), cello: chan({ level: 1, pan: -0.18, wash: 0.6, filters: [["lowpass", 1500, 0.5], ["peaking", 260, 1.2, 4]] }), high: chan({ level: 1.5, pan: 0.1, wash: 0.8 }),
    pulse: chan({ level: 1, wash: 0.22 }), heart: chan({ level: 1, wash: 0.12 }), swell: chan({ level: 1, wash: 0.7 }),
    glints: [-0.85, -0.4, 0.4, 0.85].map((pan) => chan({ level: 1, pan, wash: 1, filters: [["lowpass", 5200, 0.5], ["highpass", 420, 0.5]] })),
  };
  // Slow, unrelated drift, so a held chord never stands still.
  kit.lfo(band.strings[0].filter.frequency, 0.061, 130); kit.lfo(band.strings[1].filter.frequency, 0.043, 160);
  mem.flash = (power) => flash(kit, band, power); return band;
}

const parts = (kit, band, t) => {
  const { at, beat, s } = t, near = (g) => g * (0.9 + kit.rand() * 0.2), bars = (n) => n * 16 * beat;
  return {
    // Chords overlap by their release, so one melts into the next.
    strings(chord, n, { gain = 0.05, open = 800, attack = 2, up = 0 } = {}) {
      for (const p of band.strings) kit.glide(p.filter.frequency, open * 1.7, 2, at);
      chord.v.forEach((x, i) => kit.osc({ type: "sawtooth", freq: hz(x + up), at: at + i * 0.07, len: bars(n), gain: near(gain), attack: Math.min(attack, bars(n) * 0.6), sustain: 0.9, decay: 3, release: 4.5, spread: 6 + i, vibrato: { hz: 4.3 + i * 0.35, cents: 5, delay: 1 }, bus: band.strings[i % 2] }));
    },
    choir(notes, n, { gain = 0.16, attack = 2.2 } = {}) { notes.forEach((x, i) => kit.osc({ type: "sawtooth", freq: hz(x), at: at + i * 0.15, len: bars(n), gain: near(gain), attack, sustain: 0.9, decay: 3, release: 4.5, spread: 11, vibrato: { hz: 4.9 + i * 0.4, cents: 12, delay: 0.8 }, bus: band.choir[i % 2] })); },
    // Felt more than heard. The quiet octave above lets small speakers hint at it.
    sub(chord, n, gain = 0.3, attack = 1.2) { band.chord = chord; const b = chord.b > 41 ? chord.b - 12 : chord.b; kit.osc({ freq: hz(b), at, len: bars(n), gain, attack, sustain: 0.9, decay: 3, release: 2.5, bus: band.sub }); kit.osc({ type: "triangle", freq: hz(b + 12), at, len: bars(n), gain: gain * 0.2, attack, sustain: 0.8, decay: 3, release: 2.5, bus: band.sub }); },
    // A wet finger on the rim of a glass.
    glass(n, gain = 0.06, len = 2.5) { const g = near(gain); kit.osc({ freq: hz(n), at, len, gain: g, attack: 0.35, sustain: 0.7, decay: 1.5, release: 3, spread: 2, vibrato: { hz: 3.1, cents: 4, delay: 0.2 }, bus: band.glass }); kit.osc({ freq: hz(n) * 2.004, at, len: len * 0.6, gain: g * 0.18, attack: 0.5, release: 2, bus: band.glass }); },
    drop(n, gain = 0.05, len = 2.4) { kit.fm({ freq: hz(n), ratio: 2.76, index: 0.35, at, len, gain: near(gain), attack: 0.006, bite: 0.2, bus: band.glass }); },
    line(bar, { gain = 0.1, shift = 0, on = "cello" } = {}) {
      const i = bar?.findIndex(([x]) => x === s) ?? -1; if (i < 0 || at < (kit.mem.song ?? 0)) return; const [, n, len] = bar[i];
      if (on === "glass") band.said = at + 2; if (on === "glass") return this.glass(n + shift, gain, len * beat * 0.8);
      const shape = { at, len: len * beat, attack: 0.32, sustain: 0.85, decay: 1.2, release: 0.9, freq: hz(n + shift), from: i ? hz(bar[i - 1][1] + shift) : undefined, glide: 0.16, vibrato: { hz: 4.8, cents: 13, delay: 0.7 } };
      kit.osc({ ...shape, type: "sawtooth", gain, spread: 5, filter: { from: 700, peak: 1700, rise: 0.6, to: 900 }, bus: band[on] });
    },
    pulse(chord, kind, gain = 0.2) { const g = PULSE[kind][s]; if (!g) return; const n = chord.b + (chord.b < 34 ? 12 : 0) + (s === 14 || s === 6 ? 7 : 0); kit.osc({ type: "triangle", freq: hz(n), at, len: 0.5, gain: near(gain * g), attack: 0.018, filter: { from: 420, to: 140 }, bus: band.pulse }); },
    heart(gain) { for (const [d, f, g] of [[0, 62, 1], [0.27, 54, 0.65]]) kit.osc({ freq: f, to: 36, at: at + d, len: 0.26, gain: gain * g, attack: 0.018, bus: band.heart }); },
    // In through the nose, a longer way out. Close, dry and in the middle.
    breathe(gain) { kit.noise({ at, len: 1.5, gain: near(gain), attack: 1.05, filter: { type: "bandpass", from: 1100, to: 2100, q: 1.1 }, pan: 0.04 }); kit.noise({ at: at + 1.85, len: 1.9, gain: near(gain * 0.8), attack: 0.35, filter: { type: "bandpass", from: 900, to: 420, q: 0.8 }, pan: -0.04 }); },
  };
};

// ---------------------------------------------------------------- one arrangement for each act
// A short thought may take the agent out of an act and back within seconds, so each one goes on from the bar where it stopped.
const road = (t, band, name) => { const r = ((band.roads ??= {})[name] ??= { n: 0, left: -99 }); if (t.pos === 0) { if (t.at - r.left > 90) r.n = 0; r.n += r.n % 2; r.from = r.n; } r.n = r.from + t.bar + 1; r.left = t.at; return r.n - 1; };

const ACTS = {
  // The surface: two notes of glass, a chord like a long wave, and stretches with nothing but water.
  calm(kit, p, t, band) {
    const { s } = t, bar = road(t, band, "calm"), i = bar % 16, stretch = Math.floor(bar / 16), empty = stretch % 3 === 2 && i < 8; if (s === 0 && (i === 0 || !band.set)) band.set = bar ? kit.pick(CALM.filter((x) => x !== band.set)) : CALM[0];
    const chord = band.set[(i >> 1) % 4]; if (s === 0 && bar % 2 === 0 && !empty) { p.strings(chord, 2, { gain: 0.034, open: 620, attack: 3.2 }); p.sub(chord, 1.8, 0.2, 2.2); }
    if (i === 6 || i === 7) return p.line(CALL[i - 6], { gain: 0.05, shift: 12, on: "glass" }); if (t.state.working && s % 8 === 0 && !empty) p.pulse(chord, 2, 0.1);
    if (s % 6 === 0 && kit.rand() < (empty ? 0.12 : 0.2)) p.glass(kit.pick(NOTES) + 12, 0.034, 1.8);
  },
  // The descent: the bass goes down one step every two bars until it lies on the floor.
  council(kit, p, t, band) {
    const { s } = t, bar = road(t, band, "council"), i = bar >> 1, chord = i < SINK.length ? SINK[i] : DEEP[(i - SINK.length) % 4], deep = Math.min(1, i / 8);
    if (s === 0 && (bar % 2 === 0 || t.pos === 0)) { p.strings(chord, 2, { gain: 0.045, open: 860 - deep * 340, attack: 1.8 }); p.sub(chord, 1.9, 0.24 + deep * 0.06, 0.8); if (i % 2) p.choir([chord.v[0], chord.v[2]], 2, { gain: 0.1 }); }
    if (bar % 2 === 0 && [4, 8, 12].includes(s)) p.glass(chord.v[3 - s / 4] + 12, 0.04 - deep * 0.012, 1.4);
    if (s === 0 && bar % 2 && kit.now() > (kit.mem.song ?? 0) && t.state.thinking) ping(kit, t.at, 0.03, 83);
  },
  // The wreck: a quiet pulse that can run for hours. The animal is a layer on top.
  battle(kit, p, t, band) {
    const { s, state } = t, at = road(t, band, "battle"), bar = at % 8, near = danger(kit), wait = !!(state.gate || state.plan || state.ask);
    if (s === 0 && (bar === 0 || !band.stretch)) { const n = Math.floor(at / 8); band.stretch = n < 8 ? STRETCHES[n] : kit.pick(STRETCHES.filter((x) => x !== band.stretch)); kit.level(LEVELS.battle * (1 - 0.22 * Math.min(1, Math.max(0, at - 24) / 48)), t.at, 4); }
    const f = band.stretch, chord = ROADS[f.road][bar], turn = bar === 0 || chord !== ROADS[f.road][bar - 1]; if (s === 0) band.hold = wait;
    if (s === 0 && (turn || t.pos === 0)) {
      const n = chord === ROADS[f.road][bar + 1] ? 2 : 1; p.sub(chord, n * 0.95, 0.26); if (f.strings) p.strings(chord, n, { gain: 0.042, open: 640 + bar * 45 }); else p.strings({ v: chord.v.slice(0, 2) }, n, { gain: 0.03, open: 520 });
      if (f.choir) p.choir([chord.v[1], chord.v[2]], n, { gain: 0.11 });
    }
    if (near > 0.12 && s % 4 === 0) p.heart(0.42 * Math.min(1, near * 1.3) * (s % 8 ? 0.85 : 1)); if (near > 0.45 && s === 0 && bar % 4 === 0) p.choir([40, 41], 3, { gain: 0.16 * near, attack: 3 });
    // Waiting for a decision: the pulse stops and the harmony hangs.
    if (band.hold) return; p.pulse(chord, near > 0.12 && f.pulse ? 2 : f.pulse, 0.22);
    if (f.cello && bar > 3 && bar < 6) p.line(CALL[bar - 4], { gain: 0.05, shift: -12 }); if (f.glass && s % 8 === 6 && kit.rand() < 0.5) p.glass(kit.pick(NOTES) + 12, 0.032, 1.4);
    if (state.minions?.size && s % 8 === 4) p.drop(chord.v[(bar + (s >> 3)) % 4] + 24, 0.018, 1.2);
  },
  // Near the seabed: almost nothing left but one high string, a slow heart and your own breath.
  peril(kit, p, t, band) {
    const { s } = t, bar = road(t, band, "peril"), chord = bar % 8 > 5 ? C.F : C.Low;
    if (s === 0 && bar % 2 === 0) { p.sub(chord, 1.9, 0.1, 1.5); kit.osc({ type: "sawtooth", freq: hz([76, 77, 76, 74][(bar >> 1) % 4]), at: t.at, len: t.beat * 30, gain: 0.026, attack: 2.5, sustain: 0.9, release: 3, spread: 5, vibrato: { hz: 5.2, cents: 9, delay: 1.5 }, filter: { from: 1800, to: 2600 }, bus: band.high }); }
    if (s % 8 === 0) p.heart(0.24); if (bar % 8 === 2 || bar % 8 === 3) p.line(CALL[bar % 8 - 2], { gain: 0.055, shift: 12, on: "glass" });
  },
  // The cabin air is renewed: voices, and no pulse.
  rest(kit, p, t) {
    const { s, bar } = t, chord = AIR[bar % 4]; if (s === 0) { p.strings(chord, 1, { gain: 0.034, open: 900, attack: 1.4 }); p.choir([chord.v[1], chord.v[3]], 1, { gain: 0.12, attack: 1.5 }); p.sub(chord, 0.95, 0.2, 1); }
    if (s % 8 === 4) p.glass(chord.v[(bar + (s >> 3)) % 4] + 12, 0.04, 1.2);
  },
  // The ascent: the bass climbs, the call goes from cello to choir and strings, and the light comes in.
  finale(kit, p, t, band) {
    const { s } = t, bar = t.bar % 8, round = Math.floor(t.bar / 8), high = round % 3, chord = RISE[bar]; if (t.bar === 24 && s === 0) kit.level(LEVELS.finale * 0.7, t.at, 5);
    if (s === 0) { p.strings(chord, 1, { gain: 0.046, open: 900 + Math.min(round, 2) * 350 + bar * 70, attack: t.bar ? 1.1 : 0.5 }); p.sub(chord, 0.95, 0.3, 0.4); if (high || bar > 3) p.choir([chord.v[1], chord.v[2], chord.v[3]], 1, { gain: 0.13, attack: 1 }); }
    p.pulse(chord, 1, 0.2); p.line(THEME[bar], { gain: 0.085, shift: high === 0 ? -12 : 0 }); if (high) p.line(THEME[bar], { gain: 0.05, shift: high === 2 ? 0 : -12, on: "high" }); if (high === 2) p.line(THEME[bar], { gain: 0.04, shift: 12, on: "glass" });
    if (s % 4 === 2 && round) p.drop(chord.v[(s >> 2) % 4] + 24, 0.02, 1.4);
  },
  // Dawn: the same call, and for the first time a major third under it. Then a warmer calm that can last all night.
  triumph(kit, p, t, band) {
    const { s, bar } = t; kit.mem.dawn = t.at; if (t.pos === 0 && t.at - (kit.mem.up ?? -99) > 8) sfx.surface(kit); // a live session has no quest.end to do it
    if (bar < 4) {
      const chord = DAWN[bar]; if (s === 0) { p.strings(chord, 1, { gain: 0.05, open: 1700, attack: bar ? 0.9 : 0.35 }); p.strings({ v: [chord.v[1], chord.v[2]] }, 1, { gain: 0.022, open: 1700, attack: 1.2, up: 12 }); p.choir(chord.v.slice(1), 1, { gain: 0.15, attack: 0.8 }); p.sub(chord, 0.95, 0.34, 0.15); }
      p.line(ARRIVE[bar], { gain: 0.085 }); p.line(ARRIVE[bar], { gain: 0.05, shift: 12, on: "glass" }); if (s % 2 === 0) p.drop(chord.v[(s >> 1) % 4] + 24, 0.022, 1.6); return;
    }
    const chord = bar < 8 ? C.E : HOME[(bar >> 1) % 4]; if (bar === 4 && s === 0) { kit.level(LEVELS.calm, t.at, 5); p.sub(chord, 3.5, 0.26); p.strings(chord, 3.6, { gain: 0.04, open: 1100 }); }
    if (bar >= 8 && bar % 2 === 0 && s === 0) { p.strings(chord, 2, { gain: 0.034, open: 720, attack: 3 }); p.sub(chord, 1.8, 0.2, 2); }
    if (bar % 16 > 13) p.line(CALL[bar % 2], { gain: 0.045, shift: 12, on: "glass" }); else if (s % 6 === 0 && kit.rand() < 0.22) p.glass(kit.pick(NOTES) + 12, 0.034, 1.8);
  },
};
const danger = (kit) => { const m = kit.mem; return Math.max(m.near ?? 0, m.hit === undefined ? 0 : 0.8 * Math.exp(-(kit.now() - m.hit) / 35)); };

// Only two changes announce themselves: the way up and the arrival. The rest happen while you are not listening.
function approach(kit, t, band) {
  if (t.next !== "finale" && t.next !== "triumph") return; const len = Math.max(0.6, t.togo * t.beat), dawn = t.next === "triumph";
  kit.noise({ at: t.at, len, gain: dawn ? 0.09 : 0.06, attack: len * 0.9, filter: { type: "bandpass", from: 260, to: dawn ? 2600 : 1400, q: 0.8 }, bus: band.swell }); for (const n of [52, 59, 64]) kit.osc({ type: "sawtooth", freq: hz(n), at: t.at, len, gain: 0.03, attack: len * 0.92, release: 0.5, spread: 9, filter: { from: 300, to: 1600 }, bus: band.swell });
}
// One soft pulse every two bars for each of the first three beacons. An old one is almost silent, so a long build does not nag.
function beacons(kit, t) {
  if (t.s === 0) for (const id of kit.mem.beacons?.keys() ?? []) if (!t.state.spells?.has(id)) kit.mem.beacons.delete(id);
  if (t.bar % 2 || t.s % 4 || !t.state.spells?.size) return; const list = [...t.state.spells.keys()].slice(0, 3), i = [4, 8, 12].indexOf(t.s); if (i < 0 || list[i] === undefined) return;
  const born = ((kit.mem.beacons ??= new Map()).has(list[i]) || kit.mem.beacons.set(list[i], t.at), kit.mem.beacons.get(list[i])), age = t.at - born; beep(kit, t.at, [71, 76, 78][i], 0.014 + 0.036 * Math.exp(-age / 40), [-0.35, 0.3, 0.05][i]);
}

// ---------------------------------------------------------------- light on the water
// Small high notes that glint like the sun on the surface: a loose handful, then silence, never a pattern. They follow the light, so they are frequent near the
// surface, far apart in the dark, and bloom at dawn or when something is finished. They have their own dice, so the rest of the score plays as it did without them.
const CALL_HIGH = [76, 83, 81, 78];
const light = (kit, band, t) => {
  const m = kit.mem, { act, state: s } = t, dark = 1 - Math.min(1, m.depth ?? 0.3), glow = 0.8 * Math.exp(-Math.max(0, t.at - (m.bloom ?? -99)) / 5), wait = s.gate || s.plan || s.ask || s.form || s.link;
  return Math.min(1.3, Math.max(0.07, dark) + glow + (act === "triumph" ? 0.4 : 0)) * (wait ? 0.3 : 1) * (1 - 0.75 * Math.min(1, danger(kit))) * (act === "peril" ? 0.4 : 1);
};
// Three ways to touch the glass: a celesta, a wet rim, and the harmonic of a harp. `up` bends into the note from below, as a bubble does.
function glint(kit, band, at, n, gain, up = false) {
  const dice = band.dice, kind = dice(), f = hz(n), bus = band.glints[Math.floor(dice() * 4)], g = gain * (0.55 + dice() * 0.6) * (n > 88 ? 0.6 : n > 83 ? 0.8 : 1), bend = up ? { from: f * 0.84, glide: 0.09 } : {};
  if (kind < 0.45) { kit.osc({ freq: f, ...bend, at, len: 3.6, gain: g, attack: 0.022, spread: 1.6, bus }); kit.osc({ freq: f * 3, at, len: 0.7, gain: g * 0.07, attack: 0.012, bus }); }
  else if (kind < 0.72) kit.osc({ freq: f, ...bend, at, len: 4.4, gain: g * 0.8, attack: 0.28, spread: 2.4, bus });
  else { kit.osc({ type: "triangle", freq: f, ...bend, at, len: 2.8, gain: g * 0.95, attack: 0.03, bus }); kit.osc({ freq: f * 2, at: at + 0.02, len: 1.5, gain: g * 0.12, attack: 0.04, bus }); }
}
const highs = (band) => { const tones = new Set((band.chord ?? C.Em).v.map((n) => n % 12)); return Array.from({ length: 20 }, (_, i) => 76 + i).filter((n) => tones.has(n % 12)); };
function cluster(kit, band, at, power, bloom = false) {
  const dice = band.dice, notes = highs(band), gain = 0.13 * Math.sqrt(power), shape = dice(), many = bloom ? 6 : power < 0.25 ? 1 + Math.floor(dice() * 2) : 2 + Math.floor(dice() * (1 + power * 4)); let when = at, last = 0;
  if (!bloom && shape < 0.16) { const n = 2 + Math.floor(dice() * 3); for (const x of CALL_HIGH.slice(0, n)) { glint(kit, band, when, x, gain); when += 0.38 + dice() * 0.5; } return when; }
  const rise = bloom || shape < 0.4; let i = rise ? Math.floor(dice() * 2) : Math.floor(dice() * notes.length);
  for (let j = 0; j < many && i < notes.length; j++) {
    // Neighbours a semitone apart would rub against each other in the long tails.
    const n = notes[i], gap = Math.abs(n - last); if (gap > 1) { glint(kit, band, when, n, gain * (1 - j * 0.07), rise && dice() < 0.6); last = n; } when += rise ? 0.12 + dice() * 0.26 : 0.09 + dice() ** 2 * 0.95; i = rise ? i + 1 + (dice() < 0.3) : Math.floor(dice() * notes.length);
  }
  return when;
}
function glints(kit, band, t) {
  const m = kit.mem; band.dice ??= diceOf(91); band.glow = light(kit, band, t); if (t.at < (m.song ?? 0)) { band.calmed = t.at + 3; return; }
  if ((m.bloom ?? -99) > (band.bloomed ?? -99)) { band.bloomed = m.bloom; band.rested = band.calmed = cluster(kit, band, t.at + 0.35, band.glow, true) + 1.5; return; }
  band.calmed ??= t.at + 3; if (t.at < Math.max(band.calmed, band.said ?? 0)) return;
  band.rested = Math.max(band.rested ?? 0, (band.calmed = cluster(kit, band, t.at + band.dice() * 0.24, band.glow)) + 0.6); band.calmed += (1.3 + band.dice() ** 1.5 * 4) / Math.max(0.12, band.glow);
}
// A flash outside calls one to three notes at once, and then the next handful waits, so a flickering picture cannot turn them into a pattern.
function flash(kit, band, power) {
  const m = kit.mem, now = kit.now(), x = Math.min(1, power || 0); if (x < 0.35) band.dim = true; if (x < 0.55 || !band.dim || !band.glow || now < Math.max(band.rested ?? 0, m.song ?? 0, band.said ?? 0)) return;
  band.dim = false; const notes = highs(band), n = 1 + Math.floor(band.dice() * 2.6), strength = band.glow * (0.5 + 0.7 * x); band.rested = now + (3 + band.dice() * 4) / Math.max(0.3, Math.min(1, band.glow));
  let i = Math.floor(band.dice() * notes.length); for (let j = 0, at = now + 0.015; j < n; j++) { glint(kit, band, at, notes[i], 0.13 * Math.sqrt(strength)); at += 0.1 + band.dice() * 0.3; i = (i + 2) % notes.length; } band.calmed = Math.max(band.calmed ?? 0, now + 3 + band.dice() * 3);
}
const diceOf = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

// ---------------------------------------------------------------- effects
// Pitched effects use E, F sharp, A and B, so they agree with every chord. What happens hundreds of times an hour is small and varies.
const vary = (k, x, by = 0.1) => x * (1 - by + k.rand() * by * 2), sum = (text = "") => [...String(text)].reduce((a, c) => a + c.charCodeAt(0), 0);
const thump = (k, gain, freq = 70, len = 0.6, at = k.now()) => k.osc({ freq, to: freq * 0.5, at, len, gain, attack: 0.006 });
const beep = (k, at, n, gain, pan = 0) => k.osc({ freq: hz(n), at, len: 1.1, gain, attack: 0.02, pan, send: 0.8 });
const ping = (k, at, gain, n = 83, pan = 0) => { k.osc({ freq: hz(n), to: hz(n) * 0.994, at, len: 1.6, gain, attack: 0.012, pan, send: 0.9 }); k.osc({ freq: hz(n), at: at + 1.35, len: 1.1, gain: gain * 0.2, attack: 0.08, pan: -pan, send: 1 }); };
const chime = (k, notes, { gain = 0.1, gap = 0.16, len = 1.6, pan = 0 } = {}) => notes.forEach((n, i) => { const at = k.now() + 0.01 + i * gap; k.osc({ freq: hz(n), at, len, gain, attack: 0.02, pan, send: 0.5 }); k.fm({ freq: hz(n + 12), ratio: 2.76, index: 0.3, at, len: len * 0.5, gain: gain * 0.16, attack: 0.004, pan, send: 0.5 }); });
const tap = (k, at, gain, freq = 1500) => { k.noise({ at, len: 0.03, gain, attack: 0.002, filter: { type: "bandpass", from: vary(k, freq), q: 1.5 } }); k.osc({ freq: vary(k, 170), to: 90, at, len: 0.06, gain: gain * 0.5, attack: 0.003 }); };
// A bubble rises in pitch as it shrinks.
const bubbles = (k, { many = 9, over = 0.9, gain = 0.07, low = 320, high = 1100, pan = [-0.4, 0.4], at = k.now() } = {}) => { for (let i = 0; i < many; i++) { const f = low * (high / low) ** k.rand(), len = 0.05 + 40 / f; k.osc({ freq: f, to: f * 1.55, at: at + k.rand() * over, len, gain: gain * (0.4 + k.rand() * 0.6), attack: 0.006, pan: pan[0] + (pan[1] - pan[0]) * k.rand(), send: 0.25 }); } };
// Metal under load: a slow train of tiny slips that excites one resonance of the hull.
const creak = (k, { gain = 0.9, len = vary(k, 0.9, 0.4), pan = k.rand() * 1.4 - 0.7, at = k.now() } = {}) => { const f = 260 + k.rand() * 340, up = k.rand() < 0.6; k.osc({ type: "sawtooth", freq: up ? 17 : 38, to: up ? 41 : 15, at, len, gain, attack: len * 0.35, vibrato: { hz: 7.3, cents: 260, delay: 0 }, filter: { type: "bandpass", from: f, to: f * (up ? 1.3 : 0.8), q: 11 }, pan, send: 0.7 }); };
const groan = (k, { gain = 0.3, len = 3.2, freq = vary(k, 52, 0.15), pan = k.rand() * 0.8 - 0.4, at = k.now() } = {}) => { k.osc({ type: "sawtooth", freq, to: freq * 0.72, at, len, gain, attack: len * 0.4, spread: 14, vibrato: { hz: 2.7, cents: 60, delay: 0 }, filter: { type: "bandpass", from: 190, to: 120, q: 3 }, pan, send: 0.7 }); k.osc({ freq: freq * 3.1, to: freq * 2.5, at: at + 0.2, len: len * 0.8, gain: gain * 0.12, attack: len * 0.3, vibrato: { hz: 3.9, cents: 80, delay: 0 }, pan, send: 0.9 }); };
// An electric motor: a hum and a thin whine an octave and a bit above.
const motor = (k, { from, to, at = k.now(), len = 0.3, gain = 0.05, pan = 0, attack = 0.05, send = 0.1 }) => { k.osc({ type: "sawtooth", freq: from, to, at, len, gain, attack, sustain: 0.8, release: 0.07, filter: { from: 900, to: 700, q: 1 }, pan, send }); k.osc({ freq: from * 5.03, to: to * 5.03, at, len, gain: gain * 0.13, attack, sustain: 0.8, release: 0.07, pan, send }); };
const water = (k, { at = k.now(), len = 1.5, gain = 0.2, from = 300, to = 1200, attack = 0.5, q = 0.6, pan = 0, send = 0.2 } = {}) => k.noise({ at, len, gain, attack: len * attack, filter: { type: "bandpass", from, to, q }, pan, send });

// A voice that slides, for everything alive. Each note is [start, note, length, loudness, scoop]: a note begins `scoop` semitones away and falls into place.
// Overlapping notes are sung in one breath. Pitch and loudness are drawn as two long curves on one pair of oscillators, so it costs as much as one held note.
const VOICES = { whale: [1, 0.55, 0.3, 0.2, 0.1, 0.07, 0.04], hum: [1, 0.32, 0.07, 0.03], beast: [1, 0.8, 0.65, 0.5, 0.42, 0.33, 0.26, 0.2, 0.15, 0.1, 0.07], bird: [0.5, 1, 0.7, 0.4, 0.2] };
function sing(k, notes, { at = k.now() + 0.02, voice = "whale", gain = 0.2, attack = 0.5, release = 0.7, glide = 0.6, shake = [4.2, 0.25], drift = 0.12, growl = 0, bright = 900, pan = [0, 0], send = 0.6, far = 0.5 } = {}) {
  const { ctx } = k, len = Math.max(...notes.map(([t, , l]) => t + l)), rate = 60, n = Math.ceil(len * rate), freq = new Float32Array(n), amp = new Float32Array(n), open = new Float32Array(n), soft = (x) => { const c = Math.min(1, Math.max(0, x)); return c * c * (3 - 2 * c); }, turn = k.rand() * 6;
  for (let i = 0, j = 0; i < n; i++) {
    const t = i / rate; while (notes[j + 1]?.[0] <= t) j++; const [start, note, , , scoop = 0] = notes[j], u = t - start, from = j && notes[j - 1][0] + notes[j - 1][2] > start ? notes[j - 1][1] : note;
    freq[i] = hz(from + (note - from) * soft(u / glide) + scoop * Math.exp((-3 * u) / glide) + Math.sin(t * 6.283 * shake[0]) * shake[1] * soft((u - glide) / 1.2) + drift * (Math.sin(t * 1.9 + turn) + Math.sin(t * 3.1)));
    for (const [a, , l, g = 1] of notes) amp[i] = Math.max(amp[i], g * soft((t - a) / attack) * soft((a + l - t) / release)); open[i] = Math.max(180, bright * (0.45 + 0.75 * amp[i]));
  }
  amp[n - 1] = 0; const waves = (k.mem.waves ??= {}), wave = (waves[voice] ??= ctx.createPeriodicWave(new Float32Array(VOICES[voice].length + 1), new Float32Array([0, ...VOICES[voice]])));
  const f = k.biquad("lowpass", 600, 1), a = k.gain(0), level = k.gain(gain), p = ctx.createStereoPanner(), away = k.gain(far, k.mem.far), nodes = [f, a, level, p, away], end = at + len;
  f.frequency.setValueCurveAtTime(open, at, len); a.gain.setValueCurveAtTime(amp, at, len); p.pan.setValueAtTime(pan[0], at); p.pan.linearRampToValueAtTime(pan[1], end); f.connect(a).connect(level).connect(p).connect(k.sfx); p.connect(away);
  const list = [-5, 6].map((cents) => { const o = ctx.createOscillator(); o.setPeriodicWave(wave); o.detune.value = cents; o.frequency.setValueCurveAtTime(freq, at, len); o.connect(f); return o; });
  if (growl) { const o = ctx.createOscillator(), g = k.gain(gain * growl, level.gain); o.frequency.value = 21; o.connect(g); list.push(o); nodes.push(g); }
  if (send) { const g = k.gain(send, k.mem.cave); p.connect(g); nodes.push(g); }
  let left = list.length; k.voices++; for (const o of list) { o.start(at); o.stop(end + 0.02); o.onended = () => { if (--left) return; for (const x of [...list, ...nodes]) x.disconnect(); k.voices--; }; } return end;
}
// The engine's room is reached only through a voice's `send`, so creatures sing into a second one, darker and longer. It costs nothing while it is silent.
const caveOf = (k) => { const c = k.ctx.createConvolver(), into = k.gain(1); c.buffer = k.bake(4.5, () => { let y = 0; return (t) => { y += 0.13 * Math.exp(-t * 0.5) * (k.rand() * 2 - 1 - y); return y * Math.min(1, t * 14) * Math.exp(-t * 1.35); }; }, { channels: 2 }); into.connect(c).connect(k.gain(0.75, k.sfx)); return into; };
const song = (k, seconds, dip = 0.5) => { k.mem.song = k.now() + seconds; k.duck(dip, seconds); };
const path = (e, a, b) => [e.from ?? a, e.to ?? b];
const piano = (k, at, n, gain) => { for (const [m, g, l] of [[1, 1, 3.6], [2.003, 0.42, 2.2], [3.01, 0.16, 1.3], [4.03, 0.07, 0.8]]) k.osc({ freq: hz(n) * m, at, len: l, gain: gain * g, attack: 0.007, pan: -0.25, send: 0.9, bus: k.mem.low ??= pianoBus(k) }); };
const pianoBus = (k) => { const b = k.biquad("lowpass", 950, 0.5); b.connect(k.sfx); b.connect(k.gain(0.7, k.mem.far)); return b; };

// The agent has finished and it is your turn. A last reply and the end of a turn both say so; one of them is enough.
const done = (k) => { if (k.now() - (k.mem.told ?? -9) < 3) return; k.mem.told = k.mem.bloom = k.now(); chime(k, [71, 76], { gain: 0.07, gap: 0.22, len: 2 }); };
// The lamp turns: a small motor and a soft stop. And a helper at work, far off.
const lamp = (k, pan) => { const at = k.now(), f = vary(k, 105, 0.15); motor(k, { from: f, to: f * vary(k, 1.25, 0.15), at, len: 0.26, gain: 0.034, pan }); k.osc({ freq: 120, to: 78, at: at + 0.27, len: 0.09, gain: 0.07, attack: 0.004, pan }); };
const glimmer = (k, e) => { if (once(k, "glimmer", 0.22)) k.osc({ freq: hz(k.pick([83, 88, 90])), len: 0.5, gain: 0.022, attack: 0.03, pan: e.pan ?? 0.6, send: 0.8 }); };
const once = (k, name, seconds) => { const t = k.now(), m = (k.mem.once ??= {}); if (t - (m[name] ?? -999) < seconds) return false; m[name] = t; return true; };
const tuneOf = (e) => 0.85 + (sum(e.name ?? e.id) % 7) * 0.06;

const sfx = {
  // Hands. Typing is a fingertip on glass, almost nothing.
  key: (k) => { const at = k.now(); k.noise({ at, len: 0.016, gain: vary(k, 0.055, 0.3), attack: 0.002, filter: { type: "bandpass", from: vary(k, 1700, 0.2), q: 1.3 }, pan: k.rand() * 0.3 - 0.15 }); k.osc({ freq: vary(k, 190), to: 130, at, len: 0.024, gain: 0.03, attack: 0.002 }); },
  click: (k) => tap(k, k.now(), 0.2), strip: (k, e) => { const at = k.now(); tap(k, at, 0.1, 2000); k.osc({ freq: hz([64, 66, 69, 71, 76, 78][(e.index ?? 2) % 6]), at, len: 0.35, gain: 0.05, attack: 0.012, pan: e.of > 1 ? (e.index / (e.of - 1) - 0.5) * 0.7 : 0, send: 0.25 }); },
  // Parts that are moved by hand: a ratchet, a little different on every notch, and a firm stop when they are let go.
  notch: (k, e) => { const at = k.now(), f = vary(k, 1750 + 130 * (e.index ?? 2), 0.07); k.noise({ at, len: 0.011, gain: 0.32, attack: 0.001, filter: { type: "bandpass", from: f, q: 3.2 } }); k.noise({ at: at + 0.017, len: 0.009, gain: 0.07, attack: 0.001, filter: { type: "bandpass", from: f * 1.6, q: 3 } }); k.osc({ freq: vary(k, 205, 0.06), to: 120, at, len: 0.035, gain: 0.11, attack: 0.002 }); }, set: (k) => { const at = k.now(); tap(k, at, 0.30, 1050); k.osc({ freq: 104, to: 66, at, len: 0.13, gain: 0.20, attack: 0.003 }); k.osc({ freq: vary(k, 590, 0.04), at: at + 0.006, len: 0.22, gain: 0.02, attack: 0.002, send: 0.4 }); },
  loadout: (k) => sfx.strip(k, { index: 3 }),
  hatch: (k) => { const at = k.now(); k.noise({ at, len: 1.1, gain: 0.16, attack: 0.05, filter: { type: "highpass", from: 2600, to: 900 } }); motor(k, { from: 92, to: 128, at: at + 0.1, len: 1, gain: 0.07, attack: 0.3 }); thump(k, 0.5, 74, 0.7, at + 1.15); tap(k, at + 1.17, 0.22, 700); groan(k, { gain: 0.14, len: 2, at: at + 1.3 }); bubbles(k, { at: at + 1.7, many: 16, over: 2.2, gain: 0.06 }); water(k, { at: at + 1.4, len: 3, gain: 0.2, from: 900, to: 180, attack: 0.25 }); },
  // Talk.
  prompt: (k) => { chime(k, [64, 71], { gain: 0.07, gap: 0.11, len: 1.2 }); water(k, { len: 1.6, gain: 0.1, from: 160, to: 420 }); }, queue: (k) => { const at = k.now(); beep(k, at, 76, 0.035, 0.3); beep(k, at + 0.18, 76, 0.022, 0.3); }, text: (k, e) => { if (e.final) done(k); },
  thinking: (k, e) => { if (e.on && once(k, "sonar", 9)) ping(k, k.now(), 0.055); },
  // Work. Every call is answered in the water, see casts.js; a call without a picture of its own only turns the lamp. A helper's is a glimmer off to the side.
  tool: (k, e) => { if (e.by || ["read", "run", "edit", "web", "tool", "skill"].includes(e.kind)) return; lamp(k, k.rand() * 0.6 - 0.3); },
  "cast.read": (k, e) => { if (e.small) return glimmer(k, e); lamp(k, e.pan); }, "cast.found": (k, e) => { const at = k.now() + 0.35; [k.pick([83, 88]), k.pick([90, 95])].forEach((n, i) => k.osc({ freq: hz(n), at: at + i * vary(k, 0.16, 0.3), len: 0.6, gain: 0.024, attack: 0.02, pan: e.pan * (1 - i * 0.6), send: 0.8 })); },
  // A breath of air behind the bow, and it is off. It opens far away, softly, on a note of the call.
  "cast.run": (k, e) => { if (e.small) return glimmer(k, e); const at = k.now(), f = vary(k, 165, 0.12); k.osc({ freq: f, to: f * 0.42, at, len: 0.5, gain: 0.10, attack: 0.012, pan: [0, e.pan] }); water(k, { len: 1.25, gain: 0.10, from: vary(k, 300), to: vary(k, 1050), attack: 0.16, q: 0.9, pan: [0, e.pan], send: 0.35 }); bubbles(k, { many: 5, over: 0.7, gain: 0.03, pan: [e.pan - 0.2, e.pan + 0.2] }); },
  "cast.burst": (k, e) => { if (e.small) return glimmer(k, e); const at = k.now(); thump(k, 0.15, vary(k, 66), 0.8, at); water(k, { len: 1.3, gain: 0.075, from: 950, to: 240, attack: 0.05, pan: e.pan, send: 0.7 }); k.osc({ freq: hz(k.pick([71, 76, 78, 83])), at: at + 0.03, len: 1.5, gain: 0.026, attack: 0.03, pan: e.pan, send: 0.9 }); },
  // The torch: a hiss with a flutter in it and a few cracks. What stays is a seam that ticks as it cools.
  "cast.edit": (k, e) => { if (e.small) return glimmer(k, e); const at = k.now(); tap(k, at, 0.09, 1900); k.noise({ at: at + 0.03, len: 1.35, gain: 0.032, attack: 0.05, filter: { type: "bandpass", from: vary(k, 3300), to: 2300, q: 1.1 }, pan: e.pan, send: 0.2 }); k.osc({ type: "sawtooth", freq: vary(k, 96), at: at + 0.03, len: 1.3, gain: 0.016, attack: 0.08, vibrato: { hz: 13, cents: 90, delay: 0 }, filter: { from: 900, to: 500 }, pan: e.pan }); for (let i = 0; i < 7; i++) k.noise({ at: at + 0.06 + k.rand() * 1.2, len: 0.02 + k.rand() * 0.02, gain: 0.02 + k.rand() * 0.045, attack: 0.001, filter: { type: "bandpass", from: 2200 + k.rand() * 3600, q: 3 }, pan: e.pan, send: 0.3 }); },
  "cast.seam": (k, e) => { const at = k.now(); k.noise({ at, len: 0.9, gain: 0.035, attack: 0.01, filter: { type: "bandpass", from: 2600, to: 420, q: 0.9 }, pan: e.pan, send: 0.5 }); k.osc({ freq: hz(k.pick([64, 66, 71])), at, len: 1.6, gain: 0.022, attack: 0.05, pan: e.pan, send: 0.7 }); for (let i = 0; i < 3; i++) k.fm({ freq: vary(k, 1500, 0.3), ratio: 2.76, index: 0.3, at: at + 0.5 + i * vary(k, 0.55, 0.4), len: 0.07, gain: 0.009 - i * 0.002, attack: 0.001, pan: e.pan, send: 0.4 }); },
  "cast.web": (k, e) => { if (e.small) return glimmer(k, e); ping(k, k.now(), 0.055, 78, e.pan * 0.5); water(k, { len: 1.6, gain: 0.045, from: 420, to: 2100, q: 2.2, pan: [0, e.pan], send: 0.4 }); }, "cast.sonar": (k, e) => ping(k, k.now(), 0.024, 78, e.pan * 0.5), "cast.echo": (k, e) => { const at = k.now(); k.osc({ freq: hz(83), at, len: 1.15, gain: 0.034, attack: 0.95, pan: [e.pan, 0], send: 0.8 }); k.osc({ freq: hz(83), at: at + 1.12, len: 0.7, gain: 0.03, attack: 0.012, send: 0.6 }); },
  "cast.tool": (k, e) => { if (e.small) return glimmer(k, e); const at = k.now(), n = 0.8 + (sum(e.name) % 5) * 0.09; motor(k, { from: 150 * n, to: 230 * n, at, len: 0.5, gain: 0.02, pan: e.pan, attack: 0.08, send: 0.3 }); [66, 71].forEach((x, i) => k.osc({ freq: hz(x), at: at + i * 0.09, len: 0.28, gain: 0.03, attack: 0.01, pan: e.pan, send: 0.4 })); }, "cast.home": (k, e) => { const at = k.now(); [71, 76].forEach((x, i) => k.osc({ freq: hz(x), at: at + i * 0.09, len: 0.4, gain: 0.025, attack: 0.01, pan: e.pan * (1 - i * 0.5), send: 0.5 })); tap(k, at + 0.95, 0.05, 800); },
  "cast.pulse": (k, e) => k.osc({ freq: hz(k.pick([76, 78, 83])), len: 0.22, gain: 0.021, attack: 0.012, pan: e.pan, send: 0.6 }),
  // A skill: something heavy comes along, two arms take it, and the hull has one more part.
  "skill.come": (k, e) => { const at = k.now(); motor(k, { from: 58, to: 92, at, len: 1.25, gain: 0.065, attack: 0.5, pan: e.pan, send: 0.3 }); motor(k, { from: 150, to: 104, at: at + 0.5, len: 0.8, gain: 0.03, attack: 0.1, pan: e.pan }); water(k, { len: 1.5, gain: 0.08, from: 180, to: 520, attack: 0.7, pan: e.pan }); },
  "skill.lock": (k, e) => { const at = k.now(); k.duck(0.2, 0.5); thump(k, 0.42, 78, 0.55, at); tap(k, at, 0.26, 520); tap(k, at + 0.13, 0.16, 760); for (const [m, g] of [[1, 1], [2.42, 0.45], [4.1, 0.2]]) k.osc({ freq: 131 * m, at, len: 1.1, gain: 0.05 * g, attack: 0.004, pan: e.pan, send: 0.6 }); chime(k, [71, 78], { gain: 0.045, gap: 0.14, len: 1.7, pan: e.pan * 0.6 }); bubbles(k, { at: at + 0.05, many: 7, over: 0.8, gain: 0.035, pan: [e.pan - 0.2, e.pan + 0.2] }); },
  "skill.again": (k, e) => chime(k, [78], { gain: 0.03, len: 1.2, pan: e.pan }), "skill.leave": (k, e) => { const at = k.now(); tap(k, at, 0.17, 560); motor(k, { from: 96, to: 52, at: at + 0.1, len: 1.1, gain: 0.04, attack: 0.1, pan: e.pan, send: 0.3 }); bubbles(k, { many: 5, over: 0.9, gain: 0.03, pan: [e.pan - 0.2, e.pan + 0.2] }); },
  tasks: (k, e) => { const n = (e.list ?? []).filter((x) => x.done).length, more = n > (k.mem.done ?? 0); k.mem.done = n; if (more) k.mem.bloom = k.now(); if (more) chime(k, [NOTES[Math.min(4, n - 1)], NOTES[Math.min(4, n)]], { gain: 0.06, gap: 0.12, len: 1.4 }); },
  // The pressure hit. The first one is heavy; more in the same minute, or a drone's, are knocks further off.
  "tool.error": (k, e) => {
    const at = k.now(), hard = (e.by ? 0.35 : 1) * Math.min(1, 0.4 + (at - (k.mem.hit ?? -99)) / 60), pan = k.rand() * 0.8 - 0.4; if (!e.by) k.mem.hit = at; k.duck(0.5 * hard, 0.8);
    thump(k, 0.64 * hard, 68, 1.1, at); thump(k, 0.35 * hard, 130, 0.25, at); k.noise({ at, len: 0.5, gain: 0.5 * hard, attack: 0.006, filter: { from: 900, to: 110 }, send: 0.5 }); for (const [m, g, l] of [[1, 1, 1.8], [2.42, 0.5, 1.2], [4.1, 0.22, 0.7]]) k.osc({ freq: 97 * m, at: at + 0.01, len: l, gain: 0.12 * g * hard, attack: 0.006, pan, send: 0.7 });
    if (hard < 0.4) return; groan(k, { at: at + 0.35, gain: 0.26 * hard, len: 2.6, pan: -pan }); creak(k, { at: at + 0.9, gain: 0.8 * hard }); for (let i = 0; i < 6; i++) k.fm({ freq: 1900 + k.rand() * 2200, ratio: 2.76, index: 0.4, at: at + 0.12 + k.rand() * 0.8, len: 0.12, gain: 0.018 * hard, attack: 0.002, pan: k.rand() * 0.8 - 0.4, send: 0.4 }); bubbles(k, { at: at + 0.3, many: 8, over: 1.4, gain: 0.05 * hard });
  },
  usage: (k, e, s) => { const left = s.known?.health === false ? 1 : s.health, step = left < 0.1 ? 2 : left < 0.2 ? 1 : 0; if (step > (k.mem.low2 ?? 0)) { k.duck(0.35, 1.2); chime(k, step > 1 ? [69, 66, 69, 66] : [69, 66], { gain: 0.09, gap: 0.3, len: 0.9 }); } k.mem.low2 = step; },
  // Drones: a clamp lets go and the motor fades into the distance; coming home is the same thing backwards.
  "minion.start": (k, e) => { const at = k.now(), t = tuneOf(e), side = sum(e.name) % 2 ? 0.8 : -0.8; tap(k, at, 0.22, 600); k.osc({ type: "sawtooth", freq: 82 * t, to: 150 * t, at: at + 0.08, len: 2.6, gain: 0.09, attack: 0.25, filter: { from: 1100, to: 200 }, pan: [0.1, side], send: 0.35 }); k.osc({ freq: 410 * t, to: 700 * t, at: at + 0.08, len: 2.2, gain: 0.016, attack: 0.3, pan: [0.1, side], send: 0.5 }); bubbles(k, { at: at + 0.05, many: 7, over: 1, gain: 0.045, pan: [0, side] }); },
  "minion.end": (k, e) => { const at = k.now(), t = tuneOf(e), side = sum(e.name) % 2 ? 0.8 : -0.8; k.osc({ type: "sawtooth", freq: 140 * t, to: 76 * t, at, len: 1.5, gain: 0.08, attack: 1.15, filter: { from: 260, to: 1100 }, pan: [side, 0.1], send: 0.35 }); tap(k, at + 1.5, 0.24, 500); thump(k, 0.2, 84, 0.25, at + 1.5); const n = e.ok === false ? [69, 66] : [71, 76]; n.forEach((x, i) => beep(k, at + 1.62 + i * 0.13, x, 0.045, 0.1)); },
  // A beacon drops to the seabed. beacons() keeps it pulsing; its last pulse comes back up, or sinks.
  "spell.start": (k) => { const at = k.now(); tap(k, at, 0.18, 700); k.osc({ freq: 240, to: 92, at: at + 0.05, len: 0.9, gain: 0.06, attack: 0.1, pan: -0.25, send: 0.5 }); bubbles(k, { many: 5, over: 0.7, gain: 0.04, pan: [-0.4, 0] }); beep(k, at + 1, 71, 0.05, -0.3); },
  "spell.end": (k, e) => { const bad = !e.ok || /failed/.test(e.detail ?? ""), at = k.now(); (bad ? [71, 69, 66] : [71, 76, 83]).forEach((n, i) => beep(k, at + i * 0.17, n, 0.065, -0.3 + i * 0.15)); if (bad) thump(k, 0.25, 62, 0.8, at + 0.4); },
  // Two glass pads rise out of the console, and two notes that wait for an answer.
  "gate.ask": (k) => { const at = k.now(); k.duck(0.45, 1.4); motor(k, { from: 88, to: 140, at, len: 0.42, gain: 0.045, attack: 0.12 }); tap(k, at + 0.44, 0.14, 1100); chime(k, [71, 78], { gain: 0.19, gap: 0.26, len: 2 }); }, "plan.show": (k) => { k.duck(0.35, 1.4); chime(k, [64, 71, 78], { gain: 0.125, gap: 0.2, len: 1.9 }); water(k, { len: 1.5, gain: 0.05, from: 400, to: 1500, pan: [-0.5, 0.4] }); },
  ask: (k) => { k.duck(0.4, 1.4); chime(k, [71, 78, 76], { gain: 0.14, gap: 0.22, len: 1.8 }); }, form: (k) => sfx.ask(k), link: (k) => sfx.ask(k), "ask.answer": (k) => { tap(k, k.now(), 0.2); chime(k, [76], { gain: 0.06, len: 1 }); }, "form.end": (k, e) => sfx["gate.answer"](k, { choice: e.ok ? "allow" : "deny" }), "plan.end": (k, e) => sfx["gate.answer"](k, { choice: e.ok ? "allow" : "deny" }),
  "gate.answer": (k, e) => { const no = e.choice === "deny", at = k.now(); tap(k, at, 0.24, no ? 900 : 1400); chime(k, no ? [66, 59] : e.choice === "always" ? [71, 76, 83] : [71, 76], { gain: no ? 0.09 : 0.075, gap: 0.1, len: 1.1, pan: no ? -0.3 : 0.3 }); motor(k, { from: 130, to: 84, at: at + 0.25, len: 0.35, gain: 0.03 }); if (!no) water(k, { at: at + 0.1, len: 1.2, gain: 0.08, from: 180, to: 420 }); },
  // A dive: the tanks fill, and something answers from far below.
  "quest.start": (k) => { const at = k.now(); k.duck(0.35, 2.5); water(k, { len: 3.2, gain: 0.26, from: 1100, to: 140, attack: 0.2, send: 0.4 }); bubbles(k, { many: 22, over: 2.8, gain: 0.065, pan: [-0.7, 0.7] }); thump(k, 0.35, 58, 1.6, at + 0.2); groan(k, { at: at + 1.4, gain: 0.2, len: 3 }); sing(k, [[0, 40, 3.4, 1, 1.5]], { at: at + 2, voice: "beast", gain: 0.1, growl: 0.15, bright: 380, send: 1, far: 0.8, release: 2 }); },
  "quest.end": (k, e) => { k.mem.hit = undefined; k.mem.near = 0; if (e.ok === false) { sing(k, [[0, 52, 3, 1], [1.4, 47, 2.6, 0.8]], { gain: 0.05, bright: 500, send: 0.9 }); groan(k, { gain: 0.24 }); } },
  // A task is done, at whatever depth: one long sonar tone and an answer from far off; a chord of the choir under it when the task was a large one.
  well: (k, { size = 0.5, of = 0, pan = 0 }) => { const at = k.now() + 0.9, [a, b, c] = [[76, 83, 71], [79, 83, 76], [71, 78, 83], [83, 76, 80]][of]; ping(k, at, 0.036 + 0.022 * size, a, pan); ping(k, at + 1.1, 0.012 + 0.016 * size, b, -pan); if (size > 0.45) { sing(k, [[0.5, c - 24, 3.4, 0.8]], { at, gain: 0.030 * size, bright: 620, attack: 1.2, release: 1.8, send: 1.1 }); ping(k, at + 2.3, 0.012 * size, c, pan); } },
  // The last metres: the echo sounder hears the ground, and the hull says so too.
  fathom: (k) => { const at = k.now(); for (let i = 0; i < 4; i++) ping(k, at + [0, 0.62, 1.12, 1.52][i], 0.030 - i * 0.004, 74 + (i === 3 ? 0.5 : 0), 0.15); groan(k, { at: at + 1.9, gain: 0.15, len: 2.2 }); },
  surface: (k) => { const at = (k.mem.up = k.now()); k.duck(0.25, 0.8); water(k, { len: 1.3, gain: 0.3, from: 220, to: 1500, attack: 0.85 }); k.noise({ at: at + 1.15, len: 2.6, gain: 0.26, attack: 0.1, filter: { from: 5200, to: 420 }, pan: [-0.4, 0.4], send: 0.1 }); water(k, { at: at + 2.6, len: 3, gain: 0.12, from: 700, to: 300, attack: 0.4, pan: [0.4, -0.3] }); thump(k, 0.4, 66, 1, at + 1.15); for (let i = 0; i < 14; i++) { const f = 900 + k.rand() * 1700; k.osc({ freq: f, to: f * 1.3, at: at + 1.7 + k.rand() * 2.6, len: 0.05, gain: 0.03 + k.rand() * 0.03, attack: 0.003, pan: k.rand() * 1.4 - 0.7 }); } gull(k, at + 3.4, 0.032, 0.5); },
  // Compaction: valves open, old air leaves, new air comes in.
  "rest.start": (k) => { const at = k.now(); tap(k, at, 0.2, 700); k.noise({ at: at + 0.05, len: 2.8, gain: 0.1, attack: 0.25, filter: { type: "bandpass", from: 5200, to: 2100, q: 0.5 }, pan: [-0.5, 0.2] }); motor(k, { from: 70, to: 104, at: at + 0.2, len: 2, gain: 0.05, attack: 0.9 }); },
  "rest.end": (k) => { const at = k.now(); k.noise({ at, len: 1.6, gain: 0.085, attack: 1.2, filter: { type: "bandpass", from: 1600, to: 4300, q: 0.6 }, pan: [0.4, -0.2] }); tap(k, at + 1.6, 0.18, 700); chime(k, [64, 71, 78], { gain: 0.055, gap: 0.16, len: 1.8 }); },
  // The way up: ballast out, water rushing down past the glass. `surface` is the breach. And the way down again.
  ascend: (k) => { const at = k.now(); water(k, { len: 2.9, gain: 0.2, from: 170, to: 1150, attack: 0.88, send: 0.3 }); bubbles(k, { many: 24, over: 2.4, gain: 0.05, low: 260, high: 1500, pan: [-0.8, 0.8] }); groan(k, { at: at + 0.3, gain: 0.12, len: 1.8 }); k.osc({ freq: hz(40), to: hz(52), at, len: 2.8, gain: 0.07, attack: 2.2 }); },
  submerge: (k) => { const at = k.now(); water(k, { len: 2.6, gain: 0.22, from: 1300, to: 170, attack: 0.16, send: 0.4 }); bubbles(k, { many: 20, over: 2.4, gain: 0.055, pan: [-0.8, 0.8] }); thump(k, 0.3, 62, 1.2, at + 0.15); creak(k, { at: at + 1.5, gain: 0.4 }); },
  // A goal: the dragon breathes far below. At each check it sings two notes of the call, nearer every time.
  "goal.set": (k) => { const at = k.now(); k.duck(0.35, 2.4); k.osc({ freq: hz(28), at, len: 5, gain: 0.16, attack: 2 }); sing(k, [[0, 40, 3.8, 1, -2]], { at: at + 0.4, voice: "beast", gain: 0.075, bright: 420, attack: 1.4, release: 1.8, growl: 0.1, send: 1, far: 0.8 }); [64, 71].forEach((n, i) => k.osc({ freq: hz(n), at: at + 1 + i * 0.5, len: 2.4, gain: 0.035, attack: 0.4, send: 0.9 })); },
  "goal.check": (k, e) => { const near = Math.min(1, (e.checks ?? 1) / 3), at = k.now() + 0.6, s = (e.checks ?? 1) % 2 ? 1 : -1; k.duck(0.25, 2); sing(k, [[0, 52, 2.2, 0.8, -3], [1.7, 59, 3, 1], [4.3, near > 0.6 ? 57 : 54, 2.4, 0.7]], { at, gain: 0.04 + 0.05 * near, bright: 700 + 700 * near, attack: 0.8, release: 1.4, pan: [0.7 * s, -0.7 * s], send: 1.1 - near * 0.4, far: 1 - 0.5 * near }); water(k, { at, len: 7, gain: 0.06 + 0.09 * near, from: 90, to: 260, pan: [0.7 * s, -0.7 * s], send: 0.5 }); },
  // It holds. A hush, then it rises: one long call from its throat, and the whole sea answers in E major.
  "goal.end": (k, e) => {
    const at = k.now() + 0.03; if (!e.met) { sing(k, [[0, 52, 2.4, 0.8], [1.7, 47, 3, 0.7]], { at, gain: 0.04, bright: 480, attack: 0.8, release: 1.6, send: 1, far: 0.8 }); return chime(k, [66, 59], { gain: 0.04, gap: 0.3, len: 1.6 }); }
    song(k, 15, 0.6); k.mem.bloom = at + 3; k.osc({ freq: hz(28), at, len: 13, gain: 0.2, attack: 2.4, sustain: 0.85, release: 3 }); water(k, { at, len: 10, gain: 0.26, from: 60, to: 260, attack: 0.34, q: 0.7, pan: [-0.6, 0.6], send: 0.5 }); thump(k, 0.4, 52, 2, at + 2.5);
    sing(k, [[0, 35, 1.2, 0.7, -5], [0.8, 40, 2.6, 1, -3], [2.9, 47, 2.6, 0.95], [5, 45, 1.8, 0.8], [6.3, 42, 3.4, 0.7]], { at: at + 2.7, voice: "beast", gain: 0.15, glide: 0.8, attack: 0.5, release: 1.8, growl: 0.2, shake: [3.4, 0.14], bright: 980, pan: [-0.5, 0.5], send: 0.8, far: 0.5 });
    [[52, 1.8], [59, 2.4], [64, 3], [68, 3.6], [71, 4.3], [76, 5.2], [83, 6.2]].forEach(([n, d], i) => sing(k, [[0, n, 14.5 - d, 1]], { at: at + d, voice: "hum", gain: 0.034 - i * 0.002, attack: 1.8, release: 4, bright: 1700, shake: [4.6 + i * 0.2, 0.14], pan: [i % 2 ? 0.7 : -0.7, i % 2 ? 0.3 : -0.3], send: 0.8, far: 0.2 }));
    [[5.6, 64], [6.3, 71], [7.7, 69], [8.4, 66], [9.8, 64], [10.5, 71], [11.4, 76]].forEach(([d, n]) => { k.osc({ freq: hz(n + 12), at: at + d, len: 2.4, gain: 0.042, attack: 0.05, send: 0.8 }); k.fm({ freq: hz(n + 12), ratio: 2.76, index: 0.3, at: at + d, len: 1.4, gain: 0.01, attack: 0.004, send: 0.7 }); }); for (let i = 0; i < 18; i++) k.osc({ freq: hz(k.pick([83, 88, 90, 92, 95])), at: at + 3.4 + k.rand() * 9, len: 1, gain: 0.012, attack: 0.03, pan: k.rand() * 1.6 - 0.8, send: 0.8 });
  },
  // Work goes up: the line runs off its reel; at the surface a lamp says it has gone; and somebody up there answers.
  "ship.commit": (k, e) => { const at = k.now(); tap(k, at, 0.18, 620); for (let i = 0, t = 0.08; i < 15; i++) { k.noise({ at: at + t, len: 0.014, gain: 0.03 * (1 - i / 22), attack: 0.001, filter: { type: "bandpass", from: 1500 + i * 60, q: 4 }, pan: e.pan }); t += 0.05 + i * 0.011; } k.osc({ freq: 140, to: 330, at, len: 2.4, gain: 0.025, attack: 0.5, pan: [0, e.pan], send: 0.5 }); bubbles(k, { many: 9, over: 2, gain: 0.035, pan: [0, e.pan] }); chime(k, [64, 76], { gain: 0.04, gap: 0.2, len: 1.5, pan: e.pan }); },
  "ship.push": (k) => { const at = k.now(); [0, 0.45, 0.9].forEach((d, i) => beep(k, at + d, 83, 0.042 - i * 0.008, 0.35)); water(k, { at: at + 1.2, len: 1.6, gain: 0.07, from: 300, to: 1400, attack: 0.6, pan: [0.4, 0.2], send: 0.4 }); }, "ship.pr": (k) => { const at = k.now(); [[76, -0.7], [83, 0.6], [78, -0.2], [88, 0.8], [71, 0.2], [81, -0.5]].forEach(([n, pan], i) => { beep(k, at + 0.25 + i * 0.27, n, 0.036, pan); beep(k, at + 0.67 + i * 0.27, n, 0.018, pan); }); },
  // Remembering: the piano of the sunken city, two notes, while old iron goes by.
  memory: (k, e) => { const at = k.now() + 0.05, p = e.pan ?? 0.5; groan(k, { at: at + 1.6, gain: 0.09, len: 4, pan: p * 0.5 }); [[0.4, 52, 0.05], [0.44, 64, 0.07], [1.9, 71, 0.06]].forEach(([d, n, g]) => piano(k, at + d, n, g)); water(k, { at, len: 9, gain: 0.05, from: 120, to: 320, pan: [p, -p], send: 0.5 }); }, "minion.update": (k, e) => { const side = sum(e.id) % 2 ? 0.7 : -0.7; [88, 88].forEach((n, i) => k.osc({ freq: hz(n), at: k.now() + i * 0.13, len: 0.2, gain: 0.022, attack: 0.01, pan: side, send: 0.7 })); },
  // The current fails and comes back. Water runs from one tank to the other. A valve slams.
  brown: (k) => { const at = k.now(); k.duck(0.3, 1.4); motor(k, { from: 118, to: 46, at, len: 0.8, gain: 0.07, attack: 0.01 }); for (let i = 0; i < 5; i++) tap(k, at + 0.1 + k.rand() * 1.2, 0.05 + k.rand() * 0.05, 2300); motor(k, { from: 50, to: 100, at: at + 1.45, len: 1, gain: 0.05, attack: 0.5 }); tap(k, at + 2.3, 0.14, 800); },
  ballast: (k, e) => { const at = k.now(), p = e.pan ?? 0.6; tap(k, at, 0.16, 520); water(k, { len: 2.8, gain: 0.17, from: 620, to: 170, attack: 0.3, q: 1.3, pan: [-p, p], send: 0.3 }); bubbles(k, { many: 13, over: 2.2, gain: 0.045, low: 200, high: 700, pan: [p - 0.3, p] }); groan(k, { at: at + 0.6, gain: 0.17, len: 2.2, pan: p }); thump(k, 0.24, 60, 0.9, at + 2.1); },
  slam: (k, e) => { const at = k.now(), p = e.pan ?? 0; k.duck(0.35, 0.6); thump(k, 0.5, 94, 0.4, at); tap(k, at, 0.3, 430); for (const [m, g, l] of [[1, 1, 1.1], [2.76, 0.4, 0.7], [5.2, 0.14, 0.4]]) k.osc({ freq: 165 * m, at, len: l, gain: 0.085 * g, attack: 0.003, pan: p, send: 0.6 }); k.noise({ at: at + 0.04, len: 0.7, gain: 0.11, attack: 0.01, filter: { type: "highpass", from: 3200, to: 1100 }, pan: p, send: 0.2 }); },
  // Drifting backwards: every sound swells first and stops where it should begin.
  rewind: (k) => { const at = k.now(); k.duck(0.4, 1.8); water(k, { len: 2.2, gain: 0.22, from: 900, to: 220, attack: 0.93, pan: [0.6, -0.6] }); motor(k, { from: 128, to: 62, at, len: 1.9, gain: 0.07, attack: 0.6 }); [78, 76, 71, 64].forEach((n, i) => k.osc({ freq: hz(n), at: at + i * 0.42, len: 0.62, gain: 0.055, attack: 0.56, pan: 0.4 - i * 0.25, send: 0.5 })); },
  interrupt: (k) => { const at = k.now(); k.duck(0.6, 1.2); motor(k, { from: 120, to: 34, at, len: 1.4, gain: 0.12, attack: 0.02 }); thump(k, 0.35, 72, 0.7, at); water(k, { len: 1.7, gain: 0.14, from: 700, to: 150, attack: 0.08 }); bubbles(k, { at: at + 0.3, many: 7, over: 1.1, gain: 0.05 }); },
  "turn.start": (k) => ping(k, k.now(), 0.03, 71), "turn.end": (k, e) => { if (e.reason === "error") chime(k, [66, 64, 59], { gain: 0.09, gap: 0.22, len: 1.3 }); else if (e.reason !== "interrupted") done(k); },
  withdraw: (k) => { tap(k, k.now(), 0.12, 900); chime(k, [66], { gain: 0.035, len: 0.8 }); }, notice: (k, e) => { if (e.level === "error") chime(k, [66, 59], { gain: 0.09, gap: 0.2, len: 1.1 }); else if (e.level === "warn") chime(k, [69, 69], { gain: 0.055, gap: 0.2, len: 0.6 }); },
  connection: (k, e) => { const bad = e.state === "lost"; if (!bad && e.state !== "live") return; const at = k.now(); tap(k, at, 0.2, bad ? 500 : 900); water(k, { len: 0.8, gain: 0.05, from: bad ? 1800 : 500, to: bad ? 400 : 1900 }); chime(k, bad ? [64, 59] : [59, 64], { gain: 0.06, gap: 0.18, len: 1 }); },
  reset: (k) => { k.mem.done = k.mem.low2 = k.mem.near = 0; k.mem.hit = undefined; },
  // The sea and the boat.
  bubbles: (k, e) => bubbles(k, { many: Math.min(40, e.many ?? 14), over: 1.6, gain: 0.06 }), creak: (k) => creak(k), groan: (k) => groan(k), gull: (k) => gull(k, k.now() + 0.02, 0.035, k.rand() * 1.4 - 0.7),

  // ---------------------------------------------------------------- easter eggs
  // The whale sings the call three times: low, then an octave up with the answer, then so low that the hull hums along.
  whale: (k, e) => {
    const pan = path(e, -0.75, 0.75), at = k.now() + 0.05; song(k, 20, 0.55); sing(k, [[0, 52, 2.2, 0.75, -3], [1.6, 59, 2.6, 1], [3.6, 57, 2, 0.85], [5.1, 54, 2.6, 0.75], [7.9, 64, 2, 0.7, -5], [9.4, 71, 2.7, 0.85, 1], [11.6, 76, 2.4, 0.7], [13.3, 71, 2.6, 0.6]], { at, gain: 0.105, glide: 0.75, attack: 0.55, release: 1.1, bright: 1500, pan, send: 0.7, far: 0.7 });
    sing(k, [[0, 40, 5, 0.8, 2], [8, 35, 5.5, 0.9, 3], [15.4, 40, 2.6, 1, -4], [17.2, 42, 1.6, 0.8], [18.3, 40, 3, 0.9]], { at, gain: 0.08, glide: 0.9, attack: 1, release: 1.6, growl: 0.22, bright: 520, pan, send: 0.7, far: 0.5 }); for (let i = 0; i < 7; i++) k.osc({ freq: 520, to: 260, at: at + 14.9 + i * 0.075, len: 0.035, gain: 0.03, attack: 0.004, pan: pan[1] * 0.6, send: 0.8 }); water(k, { at, len: 19, gain: 0.12, from: 130, to: 240, pan, send: 0.3 });
  },
  // One huge eye goes by: the water leans on the dome, and suckers let go of the glass one after another.
  squid: (k, e) => { const pan = path(e, 0.8, -0.8), at = k.now(); song(k, 7, 0.4); water(k, { len: 8, gain: 0.3, from: 70, to: 150, q: 0.9, pan, send: 0.5 }); sing(k, [[0, 28, 4.5, 1, 4], [3.4, 29, 4, 0.8]], { voice: "beast", gain: 0.13, bright: 260, growl: 0.3, attack: 1.6, release: 2.2, pan, far: 0.8 }); for (let i = 0; i < 13; i++) { const a = at + 2 + i * 0.27 + k.rand() * 0.12; k.osc({ freq: vary(k, 240, 0.25), to: 620, at: a, len: 0.07, gain: 0.055, attack: 0.012, pan: pan[0] + ((pan[1] - pan[0]) * i) / 12, send: 0.4 }); } },
  // Two tones a hair apart that beat like a lamp in the dark. Then teeth.
  anglerfish: (k, e) => { const pan = path(e, 0.5, 0.3), at = k.now(); for (const [d, n] of [[0, 83], [1.6, 83], [3.2, 78]]) k.osc({ freq: hz(n), at: at + d, len: 2, gain: 0.04, attack: 0.7, spread: 6, pan, send: 0.8 }); k.osc({ type: "triangle", freq: 58, to: 49, at: at + 2.6, len: 2.8, gain: 0.1, attack: 1.6, spread: 12, pan, send: 0.5 }); for (let i = 0; i < 4; i++) tap(k, at + 5.1 + i * 0.09, 0.1 - i * 0.018, 1900); },
  // A long slide with a wriggle in it, and a gulp.
  eel: (k, e) => { const pan = path(e, -0.8, 0.7), at = k.now(); water(k, { len: 3, gain: 0.1, from: 300, to: 900, q: 2, pan }); sing(k, [[0, 57, 1.5, 0.6, 5], [1.1, 45, 1.9, 1]], { voice: "hum", gain: 0.075, glide: 1, shake: [6.5, 1.1], drift: 0.5, bright: 900, pan, far: 0.4 }); k.osc({ freq: 300, to: 88, at: at + 3, len: 0.16, gain: 0.2, attack: 0.02, pan: pan[1], send: 0.4 }); k.osc({ freq: 110, to: 330, at: at + 3.17, len: 0.12, gain: 0.14, attack: 0.02, pan: pan[1], send: 0.4 }); bubbles(k, { at: at + 3.3, many: 5, over: 0.5, gain: 0.05, pan: [pan[1] - 0.1, pan[1]] }); },
  // The dumbo octopus is the only one that is funny: it hops along on its ears.
  octopus: (k, e) => { const pan = path(e, -0.4, 0.4), at = k.now(); [[0, 52], [0.36, 59], [0.54, 57], [0.9, 54], [1.44, 52], [1.62, 59], [1.98, 64]].forEach(([d, n], i) => { const p = pan[0] + ((pan[1] - pan[0]) * i) / 6; k.osc({ freq: hz(n) * 0.86, to: hz(n) * 1.08, at: at + d, len: 0.24, gain: 0.22, attack: 0.018, pan: p, send: 0.35 }); k.osc({ freq: hz(n + 12), at: at + d + 0.02, len: 0.1, gain: 0.03, attack: 0.01, pan: p, send: 0.35 }); }); },
  shoal: (k, e) => { const pan = path(e, -0.8, 0.8), at = k.now(); for (let i = 0; i < 26; i++) { const u = k.rand(); k.osc({ freq: hz(k.pick([83, 88, 90, 93, 95])), at: at + u * 2.8, len: 0.35, gain: 0.009 + 0.022 * Math.sin(u * 3.14), attack: 0.01, pan: Math.max(-1, Math.min(1, pan[0] + (pan[1] - pan[0]) * u + k.rand() * 0.3 - 0.15)), send: 0.7 }); } water(k, { len: 3, gain: 0.07, from: 900, to: 1900, q: 0.8, pan }); },
  // Awe, not fright: nothing here starts faster than two seconds. The deep opens, voices gather in E major, and the dragon sings the call slowly.
  leviathan: (k, e) => {
    const pan = path(e, -0.5, 0.5), at = k.now() + 0.05; song(k, 19, 0.6); water(k, { at, len: 19, gain: 0.18, from: 60, to: 170, q: 0.7, pan, send: 0.5 }); k.osc({ freq: hz(28), at, len: 15, gain: 0.18, attack: 5, sustain: 0.9, release: 4 });
    sing(k, [[2, 28, 5, 0.9, -1], [6, 35, 5, 1], [10, 33, 3, 0.9], [12, 30, 3.6, 0.85], [14.6, 28, 5, 1]], { at, voice: "beast", gain: 0.1, glide: 1.4, attack: 2, release: 3, growl: 0.12, shake: [3.2, 0.12], bright: 620, pan, send: 0.8, far: 0.6 });
    [[52, 5], [59, 6], [64, 7], [68, 8.5], [71, 10], [78, 11.5]].forEach(([n, d], i) => sing(k, [[0, n, 19 - d, 1]], { at: at + d, voice: "hum", gain: 0.03 - i * 0.002, attack: 3, release: 4, bright: 1400, shake: [4.6 + i * 0.2, 0.14], pan: [i % 2 ? 0.7 : -0.7, i % 2 ? 0.3 : -0.3], send: 0.8, far: 0.2 })); for (let i = 0; i < 16; i++) k.osc({ freq: hz(k.pick([83, 88, 90, 92, 95])), at: at + 9 + k.rand() * 8, len: 1.6, gain: 0.009, attack: 0.15, pan: k.rand() * 1.6 - 0.8, send: 0.9 });
  },
  // Someone still plays the piano behind the one lit window.
  city: (k) => { const at = k.now() + 0.05; song(k, 14, 0.5); [[0, 64, 1], [1.5, 71, 0.95], [3.5, 69, 0.8], [4.5, 66, 0.9], [7.5, 64, 0.8], [9, 71, 0.8], [10.6, 66, 0.65], [11.2, 64, 0.7]].forEach(([d, n, g]) => piano(k, at + d + k.rand() * 0.03, n, 0.12 * g)); [[0, 40], [0.02, 47], [3.5, 36], [3.54, 43], [7.5, 33], [7.53, 40], [11.2, 40], [11.23, 47]].forEach(([d, n]) => piano(k, at + d, n, 0.085)); for (const d of [2.4, 9.8]) k.fm({ freq: hz(40), ratio: 2.76, index: 1.4, at: at + d, len: 4, gain: 0.05, attack: 0.02, pan: 0.4, send: 1 }); },
  // Three soft knocks on the hull, a pause to make sure of it, and a few hummed notes.
  mermaid: (k) => { const at = k.now(); song(k, 12, 0.6); [0, 0.75, 1.5].forEach((d, i) => { thump(k, 0.32 - i * 0.03, 118, 0.22, at + d); k.osc({ freq: 233, at: at + d, len: 0.35, gain: 0.05, attack: 0.004, pan: -0.45, send: 0.7 }); k.noise({ at: at + d, len: 0.05, gain: 0.14, attack: 0.003, filter: { from: 700, to: 200 }, pan: -0.45, send: 0.6 }); }); sing(k, [[0, 64, 1.7, 0.8, -0.7], [1.4, 71, 2.6, 1], [3.6, 69, 1.2, 0.85], [4.4, 66, 3.6, 0.8]], { at: at + 3.9, voice: "hum", gain: 0.06, glide: 0.28, attack: 0.35, release: 1.3, shake: [5.1, 0.22], drift: 0.05, bright: 1500, pan: [-0.5, -0.1], send: 0.8, far: 0.45 }); },
  // The call in half a second on a music box, with a wink at the end. Tiny and bright, because she is from another story.
  girl: (k) => { const at = k.now(); [[0, 76], [0.11, 83], [0.22, 81], [0.33, 78], [0.55, 88]].forEach(([d, n], i) => { k.fm({ freq: hz(n), ratio: 4, index: 0.5, at: at + d, len: i > 3 ? 1.3 : 0.55, gain: 0.08, attack: 0.003, bite: 0.15, pan: -0.15 + i * 0.09, send: 0.35 }); k.osc({ freq: hz(n + 12), at: at + d, len: 0.25, gain: 0.014, attack: 0.003, send: 0.4 }); }); },
};
const gull = (k, at, gain, pan) => { [[0, 0.34], [0.5, 0.3], [0.9, 0.26]].forEach(([d, l], i) => sing(k, [[0, 86 - i, l, 1 - i * 0.2, -5]], { at: at + d, voice: "bird", gain, attack: 0.05, release: 0.16, glide: 0.14, shake: [9, 0.3], bright: 3400, pan: [pan, pan], send: 0.3, far: 0 })); };

// ---------------------------------------------------------------- water, cabin and thrusters, all the time
function ambience(kit) {
  const { ctx, gain, biquad, world, rand, bake, glide, mem } = kit, bus = gain(0, world);
  const wash = (buffer, filters, pan = 0) => { const p = ctx.createStereoPanner(); p.pan.value = pan; p.connect(bus); let to = p; const list = []; for (const [type, f, q] of filters.toReversed()) { const b = biquad(type, f, q); b.connect(to); to = b; list.unshift(b); } return Object.assign(kit.loop(buffer, to), { filters: list }); };
  // Two loops of bubbles with lengths that do not divide, so the pattern takes minutes to come round.
  const stream = (seconds, many) => bake(seconds, () => { const list = Array.from({ length: Math.floor(seconds * many) }, () => ({ at: rand() * (seconds - 0.2), f: 260 * 5 ** rand(), g: 0.2 + rand() ** 3 * 0.8 })).sort((a, b) => a.at - b.at); let i = 0, on = []; return (t) => { while (i < list.length && list[i].at <= t) on.push(list[i++]); let y = 0; for (const b of on) { const u = t - b.at; y += b.g * Math.sin(6.283 * b.f * u * (1 + 3 * u)) * Math.exp(-u * (18 + b.f * 0.03)) * Math.min(1, u * 250); } if (on.length && t - on[0].at > 0.18) on.shift(); return y; }; }, { loop: true });
  const rumble = [-0.5, 0.5].map((pan) => wash(kit.hiss, [["lowpass", 120, 0.6], ["highpass", 32, 0.6]], pan)), press = wash(kit.hiss, [["bandpass", 55, 7]]), air = wash(kit.hiss, [["bandpass", 760, 0.45], ["lowpass", 2400, 0.4]], 0.08), wake = wash(kit.hiss, [["bandpass", 330, 0.6]], 0.1), bub = [wash(stream(6.7, 9), [["lowpass", 1700, 0.4]], -0.5), wash(stream(9.1, 9), [["lowpass", 1700, 0.4]], 0.5)];
  const waves = [[-0.55, 0.083], [0.55, 0.117]].map(([pan, f]) => { const w = wash(kit.hiss, [["bandpass", 430, 0.5]], pan); return [w, kit.lfo(w.gain, f, 0), kit.lfo(w.gain, f * 2.7, 0)]; }), foam = wash(kit.hiss, [["highpass", 1500, 0.4], ["lowpass", 4200, 0.4]]), rock = kit.lfo(foam.gain, 0.1, 0); kit.lfo(rumble[0].gain, 0.07, 0.012); kit.lfo(rumble[1].gain, 0.053, 0.012);
  const hull = biquad("lowpass", 260, 0.8), engine = gain(0, bus), whine = gain(0, bus); hull.connect(engine); const spin = [[1, -4], [1.004, 5], [2.01, 0]].map(([m, cents], i) => { const o = ctx.createOscillator(); o.type = i < 2 ? "sawtooth" : "triangle"; o.detune.value = cents; o.connect(gain(i < 2 ? 0.5 : 0.4, hull)); o.start(); return [o, m]; }), high = ctx.createOscillator(); high.connect(whine); high.start();
  let last = 0, deep = null, push = 0, quake = ctx.currentTime + 25, bird = ctx.currentTime + 20;
  return ({ depth = 0, thrust, rate = 0, near = 0, focus = false, glint = 0 } = {}) => {
    const t = ctx.currentTime, dt = t - last; if (dt < 0.05) return; last = t; const step = Math.min(dt, 0.5), want = thrust ?? 1 - Math.exp(-rate / 60);
    deep = deep === null ? depth : deep + (depth - deep) * (1 - Math.exp(-step * 0.8)); push += (want - push) * (1 - Math.exp(-step * 1.6)); mem.near = near; mem.depth = deep; mem.flash?.(glint); glide(bus.gain, 1.5, 0.8);
    const top = Math.max(0, 1 - deep * 7), calm = focus ? 0.6 : 1, go = push * calm;
    for (const r of rumble) { glide(r.gain, 0.05 + deep * 0.16, 0.6); glide(r.filters[0].frequency, 150 - deep * 60, 0.8); } glide(press.gain, deep * deep * 0.22, 0.8); glide(air.gain, 0.011 + 0.005 * (1 - deep), 0.6); glide(air.filters[0].frequency, 820 - deep * 260, 0.8);
    for (const [w, slow, quick] of waves) { glide(w.gain, top * 0.045, 0.5); glide(slow.depth, top * 0.03, 0.5); glide(quick.depth, top * 0.013, 0.5); } glide(foam.gain, top * 0.006, 0.5); glide(rock.depth, top * 0.005, 0.5);
    for (const [o, m] of spin) glide(o.frequency, (34 + push * 40) * m, 0.12); glide(high.frequency, 240 + push * 420, 0.12); glide(hull.frequency, 150 + push * 330, 0.2); glide(engine.gain, 0.012 + go * 0.05, 0.25); glide(whine.gain, go * go * 0.002, 0.25); glide(wake.gain, go * 0.035, 0.3); glide(wake.filters[0].frequency, 220 + push * 380, 0.3); for (const b of bub) glide(b.gain, go * 0.028, 0.3);
    // The deeper it is, the more often the hull speaks: about once a minute on the floor.
    if (t > quake) { quake = t + (35 + rand() * 70) / (0.35 + deep); if (deep > 0.25 && t > (mem.song ?? 0)) { if (rand() < 0.6) creak(kit, { gain: 0.3 + deep * 0.3 }); else groan(kit, { gain: 0.07 + deep * 0.09 }); } }
    if (t > bird) { bird = t + 25 + rand() * 60; if (top > 0.5 && t - (mem.dawn ?? -99) < 3) gull(kit, t + 0.05, 0.02, rand() * 1.4 - 0.7); }
    kit.space(deep * 0.22, focus ? 0.3 : 0);
  };
}

// The state for sound.start(), with the story filled in for a live session, which reports turns but no quests. A turn is a short descent, then the wreck
// for as long as it lasts, and dawn after more than `long` seconds of work that ended well. While a quest runs it changes nothing.
export function story(game, { long = 90, clock = () => performance.now() / 1000 } = {}) {
  let began = null, dawn = false, quests = false, ok = true;
  game.on((e) => {
    if (e.type === "quest.start") quests = true; if (e.type === "quest.end") { quests = false; dawn = !!e.ok; began = null; } if (e.type === "reset") { quests = dawn = false; began = null; } if (e.replay) return;
    if (e.type === "prompt" || e.type === "turn.start") { if (began === null) began = clock(); dawn = false; ok = true; } if (e.type === "interrupt") ok = false;
    if (began !== null && !game.state.working) { dawn = ok && e.reason !== "error" && e.reason !== "interrupted" && clock() - began > long; began = null; }
  });
  return () => {
    const s = game.state; if (quests || s.resting) return s; const low = s.known.health && s.health < 0.2; let act = dawn ? "triumph" : "calm";
    if (s.working && !dawn) act = low ? "peril" : s.plan || (began !== null && clock() - began < 24) ? "council" : "battle"; return { ...s, act };
  };
}

// Many events in one moment must not pile up: past this many voices only what the person has to hear gets through.
const CROWDED = 90, MUST = new Set(["gate.ask", "plan.show", "ask", "form", "link", "turn.end", "reset", "goal.end", "surface"]);
const bounded = Object.fromEntries(Object.entries(sfx).map(([name, play]) => [name, (k, e, s) => { if (k.voices < CROWDED || MUST.has(name)) play(k, e, s); }]));

// ---- controls: brass levers and valves in a hull that takes their ring away. Short and dry, each a little different, clearly below the music; test/hands.test.mjs
/** How loud all controls are together: 1.4 is 3 dB louder, 0.7 is 3 dB softer */ const CONTROLS = 0.95;
const { hit, slide } = matter(CONTROLS), DULL = [["n", 620, 0.07, 0.75, 0, 0.8], ["s", 146, 0.08, 0.16]], SOFT = [["n", 1900, 0.022, 1]];
const LEVER = [["n", 1550, 0.018, 0.5], ["t", 815, 0.04, 0.08], ["n", 560, 0.055, 0.95, 0.018, 1.2], ["s", 112, 0.08, 0.2, 0.018]], VALVE = [["n", 1350, 0.02, 0.85, 0, 1.6], ["t", 640, 0.035, 0.1], ["t", 1010, 0.022, 0.04]], HATCH = [["n", 1100, 0.035, 0.75, 0, 0.9], ["s", 262, 0.07, 0.13], ["s", 97, 0.08, 0.2, 0.01]];
const hands = {
  press: sfx.click, choose(k) { hit(k, LEVER, 0.72, { f: 0.85 }); }, step: sfx.notch, switch: sfx.set,
  open(k) { hit(k, HATCH, 0.6); slide(k, 500, 1300, 0.12, 0.17, 0.015); }, close(k) { slide(k, 1200, 480, 0.08, 0.15); hit(k, HATCH, 0.62, { f: 0.85, at: 0.03 }); }, back(k) { hit(k, VALVE, 0.3, { f: 0.9 }); hit(k, LEVER, 0.55, { f: 0.8, at: 0.012 }); },
  refuse(k) { hit(k, DULL, 0.6, { f: 0.9 }); }, roll(k) { hit(k, SOFT, 0.17, { f: 0.75 }); }, send: null /* its own prompt */,
  answer(k, e, s) { hit(k, LEVER, 0.85, { f: e.choice === "deny" ? 0.78 : 0.95 }); sfx["gate.answer"](k, e, s); }, stop(k, e, s) { hit(k, LEVER, 0.88, { f: 0.72 }); sfx.interrupt(k, e, s); }, // the key and the voice that was there before start together and are heard as one
};
export const score = withHands({
  bpm: 60, level: -3, setup, levels: LEVELS, sfx: bounded, ambience,
  // A bar lasts four seconds, so changes may also come in the middle of one.
  enter: { calm: { grid: 8, lead: 2 }, council: { grid: 8, lead: 2 }, battle: { grid: 8, lead: 2 }, peril: { grid: 8, lead: 2 }, rest: { grid: 8, lead: 2 }, finale: { grid: 8, lead: 6 }, triumph: { grid: 4, lead: 3 } },
  gaps: { "spell.start": 0, "spell.end": 0, key: 0.035, click: 0.03, strip: 0.04, notch: 0.03, tool: 0.25, "cast.read": 0.3, "cast.found": 0.4, "cast.run": 0.25, "cast.burst": 0.25, "cast.edit": 0.4, "cast.seam": 0.5, "cast.web": 0.8, "cast.sonar": 2, "cast.echo": 0.8, "cast.tool": 0.25, "cast.home": 0.3, "cast.pulse": 0.2, "minion.update": 1.5, "skill.come": 0.3, "skill.lock": 0.3, surface: 1.5, memory: 8, slam: 0.6, brown: 2, "minion.start": 0.12, "minion.end": 0.12, tasks: 0.1, notice: 0.5, bubbles: 0.3, creak: 1, groan: 2, whale: 20, leviathan: 20, city: 14, mermaid: 12, squid: 8, anglerfish: 5, eel: 3, octopus: 2, shoal: 2, girl: 0.8 },
  tick(kit, t, band) {
    const p = parts(kit, band, t); if (t.fresh) approach(kit, t, band); (ACTS[t.act] ?? ACTS.calm)(kit, p, t, band); beacons(kit, t); glints(kit, band, t);
    const s = t.state, left = s.known?.health === false ? 1 : s.health ?? 1; if (t.s === 0 && (t.act === "peril" || left < 0.2)) p.breathe(0.05 + 0.05 * Math.min(1, Math.max(0, (0.2 - left) / 0.15)));
  },
}, hands, {});
