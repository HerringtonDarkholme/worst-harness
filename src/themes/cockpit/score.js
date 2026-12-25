// "Night Shift": synthwave in D minor at 108 bpm that resolves to D major when the job is done.
// One idea holds it together: a leap up through the third and fifth of a chord to its ninth, in a 3 + 3 + 10 rhythm.
// It hides in calm and council, answers the bass in battle, turns sour in peril, and becomes the full theme in the finale.
import { matter } from "../../engine/matter.js";
import { withHands } from "../../engine/touch.js";
import { hz } from "../../engine/sound.js";

// b: bass note. r: root for melodies. v: pad voicing. m: minor.
const C = {
  Dm: { b: 38, r: 62, v: [57, 62, 65, 69], m: 1 }, Dm9: { b: 38, r: 62, v: [57, 60, 64, 65], m: 1 }, Bb: { b: 34, r: 58, v: [58, 62, 65, 70] }, BbM: { b: 34, r: 58, v: [57, 60, 62, 65] },
  F: { b: 33, r: 65, v: [57, 60, 65, 69] }, FM: { b: 41, r: 65, v: [57, 60, 64, 67] }, Gm: { b: 31, r: 55, v: [58, 62, 65, 67], m: 1 }, Gm9: { b: 31, r: 55, v: [57, 58, 62, 65], m: 1 },
  C: { b: 36, r: 60, v: [55, 60, 64, 67] }, C9: { b: 36, r: 60, v: [55, 60, 62, 64] }, Am: { b: 33, r: 57, v: [55, 57, 60, 64], m: 1 }, As: { b: 33, r: 57, v: [57, 62, 64, 69] }, A: { b: 33, r: 57, v: [57, 61, 64, 69] },
  Eb: { b: 39, r: 63, v: [58, 63, 67, 70] }, EbD: { b: 38, r: 63, v: [58, 63, 67, 70] }, D: { b: 38, r: 62, v: [57, 62, 66, 69] }, D9: { b: 38, r: 62, v: [57, 61, 64, 66] }, G: { b: 38, r: 67, v: [59, 62, 67, 71] }, Bm: { b: 35, r: 59, v: [57, 59, 62, 66], m: 1 }, Asus: { b: 33, r: 57, v: [57, 59, 62, 64] },
};
const row = (names) => names.split(" ").map((n) => C[n]);
const CALM = [row("Dm9 BbM Gm9 C9"), row("FM Am BbM C9"), row("Gm9 Dm9 BbM Am"), row("BbM FM Gm9 Dm9")], BATTLE = { A: row("Dm Bb F Gm Dm Bb Gm A"), B: row("Gm A Bb C Gm Eb As A") }, FINALE = row("Bb C Dm F Bb C A Dm"), PERIL = row("Dm EbD Dm A"), OUTRO = row("D9 G Bm Asus");

// Melodies: [step, note, length] in each bar.
const THEME = [
  [[0, 74, 3], [3, 77, 3], [6, 84, 10]], [[0, 82, 3], [3, 79, 3], [6, 76, 6], [12, 77, 2], [14, 79, 2]], [[0, 81, 3], [3, 77, 3], [6, 74, 10]], [[0, 72, 3], [3, 74, 3], [6, 77, 6], [12, 76, 4]],
  [[0, 74, 3], [3, 77, 3], [6, 84, 6], [12, 86, 4]], [[0, 84, 3], [3, 82, 3], [6, 79, 6], [12, 81, 2], [14, 82, 2]], [[0, 81, 3], [3, 79, 3], [6, 76, 4], [10, 73, 6]], [[0, 74, 14]],
];
const HARMONY = [[70, 74, 77], [79, 76, 72, 72, 76], [77, 74, 69], [69, 69, 72, 72], [70, 74, 77, 77], [79, 79, 76, 76, 79], [76, 76, 73, 69], [69]];
const ANSWER = [[[0, 65, 3], [3, 69, 3], [6, 76, 10]], [[0, 74, 3], [3, 72, 3], [6, 69, 10]], [[0, 69, 3], [3, 72, 3], [6, 79, 10]], [[0, 77, 3], [3, 74, 3], [6, 70, 6], [12, 69, 2], [14, 67, 2]], [[0, 65, 3], [3, 69, 3], [6, 76, 6], [12, 77, 4]], [[0, 74, 3], [3, 72, 3], [6, 70, 10]], [[0, 70, 3], [3, 74, 3], [6, 81, 6], [12, 79, 4]], [[0, 76, 3], [3, 73, 3], [6, 69, 10]]];
const HOME = [[[0, 74, 3], [3, 77, 3], [6, 82, 2], [8, 79, 3], [11, 82, 3], [14, 84, 2]], [[0, 78, 3], [3, 81, 3], [6, 88, 4], [10, 86, 6]], [[0, 83, 3], [3, 86, 3], [6, 81, 4], [10, 79, 6]], [[0, 81, 3], [3, 78, 3], [6, 74, 10]]];
const BASS = { roll: [1, 1, 1, 2, 1, 1, 1, 2, 1, 1, 1, 2, 1, 1, 5, 2], eights: [1, 0, 2, 0, 1, 0, 2, 0, 1, 0, 2, 0, 1, 0, 2, 5], push: [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 2, 0], hold: [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 5, 0] };
const ARPS = [[0, 1, 2, 3, 2, 1, 2, 3], [0, 2, 1, 3, 0, 2, 3, 1], [3, 2, 1, 0, 1, 2, 3, 2], [0, 3, 1, 3, 2, 3, 1, 3]];

// Eight-bar phrases of a long chase. After the first time round they are drawn at random, never twice in a row.
const PHRASES = [
  { chords: "A", bass: "eights", arp: 1, answer: 1, drums: "drive" }, { chords: "B", bass: "roll", arp: 2, strings: 1, drums: "drive" }, { chords: "A", bass: "push", arp: 1, drums: "half", bells: 1 },
  { chords: "A", bass: "roll", arp: 2, answer: 1, strings: 1, drums: "drive" }, { chords: "B", bass: "hold", arp: 1, drums: "none", bells: 1 }, { chords: "A", bass: "eights", arp: 0, drums: "cruise" }, { chords: "B", bass: "push", arp: 2, drums: "half", strings: 1 }, { chords: "A", bass: "roll", arp: 1, drums: "cruise", bells: 1 },
];

// ---------------------------------------------------------------- the band
function setup(kit) {
  const { rand, bake, strip } = kit, sr = kit.ctx.sampleRate, TAU = Math.PI * 2, hiss = () => rand() * 2 - 1;
  const pole = (f) => { const a = 1 - Math.exp((-TAU * f) / sr); let y = 0; return (x) => (y += a * (x - y)); }, high = (f) => { const p = pole(f); return (x) => x - p(x); };
  const band = {
    pads: [-0.6, 0.6].map((pan) => strip({ level: 1.05, pan, hall: 0.5, filter: { freq: 800, q: 0.9 } })), strings: strip({ level: 0.85, pan: 0.15, hall: 0.6, echo: 0.15, filter: { type: "highpass", freq: 320 } }),
    bass: strip({ level: 0.72 }), sub: strip({ level: 0.4 }), arps: [-0.55, 0.55].map((pan) => strip({ level: 1.35, pan, hall: 0.25, echo: 0.32 })), lead: strip({ level: 0.98, hall: 0.42, echo: 0.3, pump: false }), low: strip({ level: 1.1, pan: -0.12, hall: 0.4, echo: 0.3 }), bells: strip({ level: 1.25, pan: 0.2, hall: 0.6, echo: 0.4 }), brass: strip({ level: 1.0, hall: 0.4 }),
    kick: strip({ level: 0.62, pump: false }), drums: strip({ level: 0.9, pump: false, hall: 0.1 }), hats: strip({ level: 0.6, pan: 0.18, pump: false }), fx: strip({ level: 0.8, hall: 0.4, pump: false }), last: null,
  };
  // Slow, unrelated drift on the pads, so a held chord never sits still.
  kit.lfo(band.pads[0].filter.frequency, 0.071, 190); kit.lfo(band.pads[1].filter.frequency, 0.053, 230);
  band.drum = {
    kick: bake(0.42, () => { let p = 0; const lp = pole(3500); return (t) => { p += (TAU * (47 + 95 * Math.exp(-t * 30) + 260 * Math.exp(-t * 170))) / sr; return Math.tanh(1.7 * Math.sin(p) * Math.exp(-t * 8.5)) * 0.95 + lp(hiss()) * Math.exp(-t * 420) * 0.5; }; }),
    // Noise held open by the gate and then shut: the big eighties snare.
    snare: bake(0.3, () => { let p = 0; const lp = pole(7800), hp = high(420); return (t) => { p += (TAU * (182 + 90 * Math.exp(-t * 60))) / sr; return Math.sin(p) * Math.exp(-t * 20) * 0.6 + hp(lp(hiss())) * (Math.exp(-t * 26) * 0.9 + 0.42 * Math.exp(-t * 3) / (1 + Math.exp((t - 0.21) * 190))); }; }, { channels: 2 }),
    clap: bake(0.22, () => { const lp = pole(5200), hp = high(900); return (t) => hp(lp(hiss())) * (t < 0.03 ? Math.exp(-(t % 0.0102) * 230) : Math.exp(-(t - 0.03) * 24)); }, { channels: 2 }),
    hat: bake(0.06, () => { const a = high(7600), b = high(7600); return (t) => b(a(hiss())) * Math.exp(-t * 85) * 1.6; }), open: bake(0.32, () => { const a = high(6800), b = high(6800); return (t) => b(a(hiss())) * Math.exp(-t * 11) * 1.4; }), shaker: bake(0.09, () => { const a = high(5200), l = pole(9000); return (t) => a(l(hiss())) * Math.sin(Math.min(1, t / 0.08) * Math.PI) * 1.3; }),
    tom: bake(0.5, () => { let p = 0; const lp = pole(1800); return (t) => { p += (TAU * (92 + 70 * Math.exp(-t * 17))) / sr; return Math.sin(p) * Math.exp(-t * 7.5) + lp(hiss()) * Math.exp(-t * 34) * 0.7; }; }),
    crash: bake(2.6, () => { const a = high(3800), l = pole(11000), f = [3127, 4210, 5381, 6733, 7919].map((x) => x * (1 + rand() * 0.02)); return (t) => { let m = 0; for (const x of f) m += Math.sin(TAU * x * t + 3 * Math.sin(TAU * x * 0.37 * t)); return (a(l(hiss())) * 0.9 + m * 0.035) * (0.55 * Math.exp(-t * 9) + 0.6 * Math.exp(-t * 1.9)); }; }, { channels: 2 }),
  };
  return band;
}

// ---------------------------------------------------------------- parts
const parts = (kit, band, t) => {
  const { at, beat, s } = t, bus = band, near = (g) => g * (0.92 + kit.rand() * 0.16);
  const hit = (name, gain, { speed = 1, on = band.drums, late = 0, pan } = {}) => kit.play(band.drum[name], { at: at + late, gain: near(gain), speed: speed * (0.985 + kit.rand() * 0.03), bus: on, pan });
  return {
    hit,
    kick(gain = 0.8, depth = 0.6) { kit.play(band.drum.kick, { at, gain, bus: band.kick }); kit.pump(at, depth); },
    heart(gain = 0.2) { kit.osc({ freq: 74, to: 41, at, len: 0.32, gain, attack: 0.012, bus: band.kick }); },
    pad(chord, bars, { gain = 0.045, open = 700, attack = 0.6, octave = 0 } = {}) { const len = beat * 16 * bars; for (const p of band.pads) kit.glide(p.filter.frequency, open, 1.2, at); chord.v.forEach((n, i) => kit.osc({ type: "sawtooth", freq: hz(n + (octave && i === 3 ? 12 : 0)), at, len, gain, attack, sustain: 0.85, decay: 1.4, release: 1.1, spread: 9 + i, bus: band.pads[i % 2] })); },
    sub(chord, len, gain = 0.3, attack = 0.05) { kit.osc({ freq: hz(chord.b), at, len, gain, attack, sustain: 0.8, release: 0.2, bus: band.sub }); kit.osc({ type: "triangle", freq: hz(chord.b + 12), at, len, gain: gain * 0.22, attack, sustain: 0.7, release: 0.2, bus: band.sub }); },
    bass(chord, pattern, { bright: base = 900, gain = 0.3 } = {}) {
      const bright = base * 1.7;
      const k = BASS[pattern][s]; if (!k) return; const n = chord.b + (k === 2 ? 12 : k === 5 ? 7 : 0), run = pattern === "hold" ? (s === 14 ? 2 : 6) : pattern === "push" ? 2 : 1, len = beat * run * 0.8;
      kit.osc({ type: "sawtooth", freq: hz(n), at, len, gain: near(gain * (s % 4 ? 1 : 0.75)), attack: 0.004, sustain: 0.55, decay: 0.09, release: 0.05, spread: 5, filter: { from: bright * 0.5, peak: bright * (k === 2 ? 1.7 : 1.25), rise: 0.012, to: 320, len: len + 0.05, q: 3 }, bus: band.bass });
      if (k !== 2) kit.osc({ freq: hz(n < 34 ? n + 12 : n), at, len, gain: gain * 0.75, attack: 0.006, sustain: 0.7, release: 0.05, bus: band.sub });
    },
    arp(chord, shape, { gain = 0.05, bright = 2400, up = 12, side = s % 2 } = {}) { const n = chord.v[ARPS[shape][Math.floor(t.pos / (t.half ? 2 : 1)) % 8]] + up; kit.osc({ type: "square", freq: hz(n), at, len: beat * 1.5, gain: near(gain * (s % 4 ? 0.8 : 1)), attack: 0.004, filter: { from: bright, to: 500, q: 2 }, bus: band.arps[side] }); },
    line(bar, shift = 0, { gain = 0.13, bright = 3400, on = band.lead, harmony } = {}) {
      const i = bar?.findIndex(([x]) => x === s) ?? -1; if (i < 0) return; const [, n, len] = bar[i], from = i ? hz(bar[i - 1][1] + shift) : undefined, long = len > 5 ? { cents: 11, delay: 0.3 } : undefined, shape = { at, len: beat * len * 0.94, attack: 0.012, sustain: 0.75, decay: 0.35, release: 0.16, bus: on };
      kit.osc({ ...shape, type: "sawtooth", freq: hz(n + shift), from, glide: 0.045, gain, spread: 8, vibrato: long, filter: { from: bright * 0.6, peak: bright, rise: 0.04, to: bright * 0.5, q: 1.2 } }); kit.osc({ ...shape, type: "square", freq: hz(n + shift - 12), gain: gain * 0.35, filter: { from: bright * 0.5, to: bright * 0.3 } });
      if (harmony) kit.osc({ ...shape, type: "sawtooth", freq: hz(harmony[i] + shift), gain: gain * 0.42, spread: 11, filter: { from: bright * 0.8, to: bright * 0.4 }, bus: band.strings });
    },
    bell(n, gain = 0.1, len = 2.2) { kit.fm({ freq: hz(n), ratio: 3, index: 1.1, at, len, gain: near(gain), attack: 0.004, bite: 0.25, bus: band.bells }); },
    keys(n, gain = 0.1, len = 2.4) { kit.fm({ freq: hz(n), ratio: 1, index: 1.3, at, len, gain: near(gain), attack: 0.008, bite: 0.3, bus: band.bells }); },
    stab(chord, gain = 0.09, len = 0.5) { for (const n of chord.v) kit.osc({ type: "sawtooth", freq: hz(n), at, len, gain, attack: 0.012, sustain: 0.6, decay: 0.2, release: 0.25, spread: 12, filter: { from: 500, peak: 2600, rise: 0.06, to: 700, q: 1 }, bus: band.brass }); },
    strings(chord, gain = 0.045) { for (const n of [chord.v[1] + 12, chord.v[3] + 12]) kit.osc({ type: "sawtooth", freq: hz(n), at, len: beat * 15, gain, attack: 0.35, sustain: 0.9, release: 0.5, spread: 13, vibrato: { cents: 7, hz: 4.8 }, filter: { from: 1600, to: 3200 }, bus: band.strings }); },
    crash(gain = 0.45) { hit("crash", gain, { on: band.fx }); },
    fill(kind) {
      const i = s - 8; if (i < 0) return;
      if (kind === 0) { if ([0, 2, 3, 4, 6, 7].includes(i)) hit("tom", 0.8, { speed: 1.7 - i * 0.13, pan: 0 }); }
      else if (kind === 1) { if (i > 1) hit("snare", 0.25 + i * 0.06); }
      else if (kind === 2) { if ([0, 3, 6].includes(i)) { hit("tom", 0.9, { speed: 1.5 - i * 0.1 }); hit("snare", 0.4); } if (i === 7) hit("snare", 0.6); }
      else if (i % 2 === 0 || i > 4) hit("tom", 0.75, { speed: [1.6, 1.6, 1.3, 1.3, 1.05, 1.05, 0.85, 0.85][i] });
    },
    drums(kind, last) {
      if (kind === "none") { if (s % 4 === 2) hit("shaker", 0.35, { on: band.hats }); if (s === 0) this.kick(0.55, 0.35); return; }
      const half = kind === "half", snare = half ? s === 8 : s % 8 === 4;
      if (half ? s === 0 || s === 6 || s === 11 : s % 4 === 0) this.kick(kind === "cruise" ? 0.7 : 0.85, half ? 0.5 : 0.62);
      if (snare && !last) { hit("snare", kind === "cruise" ? 0.42 : 0.72); if (kind !== "cruise") hit("clap", 0.35); }
      if (kind === "cruise") { if (s % 4 === 2) hit("hat", 0.6, { on: band.hats }); return; }
      if (s % 4 === 2) hit("open", 0.5, { on: band.hats }); else hit("hat", s % 2 ? 0.3 : 0.55, { on: band.hats, late: s % 2 ? beat * 0.06 : 0 });
    },
  };
};
const motif = (c) => { const third = c.r + (c.m ? 3 : 4); return [[0, third, 6], [6, c.r + 7, 6], [12, c.r + 14, 20]]; };

// ---------------------------------------------------------------- one arrangement for each act
// On arrival the piece begins: for the first twelve bars, while nothing else is played yet, bass, arpeggio and a light beat drive the quiet chords along, with the motif between them. Then they leave one after the other, and the road is left.
const BEGINS = 12, begins = (p, t, chord, bar, bell) => {
  const { s } = t, out = bar >= BEGINS - 2; t.half = true; if (bar > 0 || s > 7) p.bass(chord, out ? "hold" : "eights", { bright: 520 + 45 * Math.min(bar, 6), gain: out ? 0.24 : 0.32 }); if (s % 2 === 0) p.arp(chord, (bar >> 2) % 4, { gain: out ? 0.036 : 0.052, bright: 1500 + 110 * Math.min(bar, 9), side: (s >> 1) % 2 });
  if (bar > 1 && !out) p.drums(bar < 4 ? "none" : "cruise", false); if (bell && bar % 4 > 1 && !out) { const m = motif(chord).find(([x]) => x === s + (bar % 2) * 16); if (m) p.keys(m[1] + 12, 0.15, 3); }
};
const ACTS = {
  // Pads and a little electric piano. Every sixteen bars the chords change, and some stretches are only the road.
  calm(kit, p, t, band) {
    const { s, bar } = t, stretch = Math.floor(bar / 16), i = bar % 16, sparse = stretch % 4 === 3; if (t.pos % 256 === 0) band.set = t.pos ? kit.pick(CALM.filter((x) => x !== band.set)) : CALM[0];
    const chord = band.set[(i >> 1) % 4];
    const first = band.since < BEGINS * 16; if (first) begins(p, t, chord, band.since >> 4, true);
    if (s === 0 && i % 2 === 0) { p.pad(chord, 2, { gain: first ? 0.062 : 0.058, open: first ? 1150 : 680 + 170 * Math.sin(bar * 0.4), attack: band.since ? 1.4 : 0.25 }); if (!sparse) p.sub(chord, t.beat * 29, 0.32, 0.25); }
    if (i === 12 || i === 13) { const m = motif(chord).find(([x]) => x === s + (i - 12) * 16); if (m) p.keys(m[1] + 12, 0.14, 3); return; }
    if (!sparse && [0, 6, 10].includes(s) && kit.rand() < (s ? 0.3 : 0.18)) p.keys(kit.pick(chord.v) + 12, 0.11);
  },
  // Someone is thinking: a muted pulse, a heartbeat and a question on the bells.
  council(kit, p, t, band) {
    const { s, bar } = t, chord = [C.Gm9, C.BbM, C.Dm9, C.As][(bar >> 1) % 4]; if (band.since < BEGINS * 16) begins(p, t, chord, band.since >> 4, false); t.half = true;
    if (s === 0 && bar % 2 === 0) { p.pad(chord, 2, { gain: 0.056, open: 760, attack: 0.8 }); p.sub(chord, t.beat * 28, 0.32, 0.1); }
    if (s % 2 === 0 && band.since >= BEGINS * 16) p.arp(chord, (bar >> 2) % 4, { gain: 0.048, bright: 950 + 500 * Math.sin((t.pos / 128) * Math.PI) ** 2, up: 0, side: (s >> 1) % 2 });
    if (s === 0 || (s === 3 && bar % 2)) p.heart(0.42);
    if (bar % 8 >= 6) { const m = motif(chord).find(([x]) => x === s + (bar % 2) * 16); if (m) p.bell(m[1] + 12, 0.08); }
  },
  battle(kit, p, t, band) {
    const { s, state } = t; if (t.pos === 0) { band.road = Math.ceil((band.road ?? 0) / 8) * 8; band.start = band.road; }
    const road = band.start + t.bar, bar = road % 8, phrase = Math.floor(road / 8); band.road = road + 1;
    if (bar === 0 && s === 0) { band.phrase = phrase < 8 ? PHRASES[phrase] : kit.pick(PHRASES.filter((x) => x !== band.phrase)); kit.level(LEVELS.battle * (1 - 0.28 * Math.min(1, Math.max(0, t.bar - 24) / 72)), t.at, 2); }
    const f = band.phrase, chord = BATTLE[f.chords][bar], wait = state.gate || state.plan || state.ask; if (s === 0) band.hold = !!wait;
    const last = t.next ? t.togo <= 8 : bar === 7, crew = state.minions?.size ?? 0, tense = state.spells?.size ?? 0;
    if (s === 0) { p.pad(chord, 1, { open: 1300 + bar * 120, attack: 0.25, gain: 0.042 }); if (t.bar === 0 || (bar === 0 && f.drums !== "none")) p.crash(t.bar ? 0.3 : 0.5); if (f.strings || crew > 2) p.strings(chord, 0.034); }
    // Waiting for a decision: the band holds its breath.
    if (band.hold) { if (s % 8 === 0) p.kick(0.5, 0.4); if (s % 4 === 2) p.hit("hat", 0.35, { on: band.hats }); if (s % 2 === 0) p.bass(chord, "eights", { bright: 380, gain: 0.2 }); return; }
    p.bass(chord, f.bass, { bright: 620 + bar * 45 + (tense ? 260 : 0) }); p.drums(f.drums, last); if (last) p.fill(phrase % 4);
    if (f.arp && (t.bar > 1 || phrase) && (f.arp > 1 || s % 2 === 0)) { t.half = f.arp === 1; p.arp(chord, (phrase + (bar >> 2)) % 4, { gain: 0.04, bright: 2400 + bar * 220, side: t.half ? (s >> 1) % 2 : s % 2 }); }
    if (crew && s % 4 === 2) p.arp(chord, 3, { gain: 0.036, bright: 2600, up: 24, side: (s >> 2) % 2 });
    if (tense) p.hit("shaker", s % 4 === 2 ? 0.5 : 0.26, { on: band.hats });
    if (f.answer && bar > (phrase ? -1 : 1) && t.bar < 96) p.line(ANSWER[bar], 0, { gain: 0.085, bright: 2000, on: band.low });
    if (f.bells && s % 8 === 6 && kit.rand() < 0.6) p.bell(kit.pick(chord.v) + 24, 0.045, 1.4);
  },
  // Context is nearly gone. The bass will not leave D while the harmony leans on it.
  peril(kit, p, t, band) {
    const { s, bar } = t, chord = PERIL[bar % 4], long = bar > 15;
    if (s === 0) { p.pad(chord, 1, { open: 1500, attack: 0.1, gain: 0.044 }); if (bar % 4 === 0) p.crash(0.3); if (!long) p.stab(chord, 0.07, 0.8); }
    p.bass(bar % 4 === 3 ? C.A : C.Dm, long ? "eights" : "roll", { bright: 700 }); if (s === 0 || s === 3 || s === 8) p.kick(0.85, 0.55); if (s === 8) p.hit("snare", 0.6);
    if (!long && [6, 10, 13, 14, 15].includes(s)) p.hit("tom", 0.5, { speed: s < 11 ? 1.15 : 0.95 }); if (s % 2 === 0) p.hit("hat", 0.4, { on: band.hats });
    if (s % 2 === 0) kit.osc({ type: "square", freq: hz((s >> 1) % 2 ? 80 : 81), at: t.at, len: t.beat * 1.4, gain: long ? 0.018 : 0.032, filter: { from: 1900, to: 600 }, bus: band.arps[(s >> 1) % 2] });
    if (!long && bar % 2) p.line(bar % 4 === 3 ? [[0, 76, 3], [3, 73, 3], [6, 69, 10]] : [[0, 77, 3], [3, 75, 3], [6, 74, 10]], -12, { gain: 0.08, bright: 1800, on: band.low });
  },
  // Under the mountain. No drums; the theme is heard through the wall.
  rest(kit, p, t) {
    const { s, bar } = t, chord = [C.BbM, C.FM, C.Gm9, C.Dm9][bar % 4]; if (s === 0) { p.pad(chord, 1, { gain: 0.068, open: 900, attack: 0.5 }); p.sub(chord, t.beat * 14, 0.34, 0.2); }
    const m = motif(chord).find(([x]) => x === s); if (m && bar % 2 === 0) p.keys(m[1] + 12, 0.15, 3); if (s === 0 && bar % 2) p.heart(0.44);
  },
  finale(kit, p, t, band) {
    const { s } = t, bar = t.bar % 8, round = Math.floor(t.bar / 8) % 4, chord = FINALE[bar], hush = round === 2, last = t.next ? t.togo <= 8 : bar === 7;
    if (t.bar === 40 && s === 0) kit.level(LEVELS.finale * 0.78, t.at, 3);
    if (s === 0) { p.pad(chord, 1, { gain: 0.05, open: hush ? 1500 : 3000, attack: 0.06, octave: 1 }); if (bar % 4 === 0) p.crash(0.5); if (!hush) p.strings(chord, 0.026); if (t.bar === 0) kit.osc({ freq: 92, to: 30, at: t.at, len: 1.5, gain: 0.55, bus: band.kick }); }
    p.bass(chord, hush ? "push" : "roll", { bright: hush ? 700 : 1300, gain: 0.3 }); p.drums(hush ? "half" : "drive", last); if (last) p.fill(round + 1);
    p.arp(chord, round, { gain: 0.036, bright: hush ? 1500 : 3000, up: 12 }); if (!hush && s % 8 === 0) p.stab(chord, 0.034, 0.25);
    if (hush) { if (THEME[bar].some(([x]) => x === s)) p.bell(THEME[bar].find(([x]) => x === s)[1], 0.09); } else p.line(THEME[bar], 0, { gain: 0.15, harmony: HARMONY[bar], bright: 3800 });
  },
  // Flat six, flat seven, home: D major at last. Four bars of arrival, four to breathe, then a quiet drive that can last all night.
  triumph(kit, p, t, band) {
    const { s } = t, bar = t.bar + (kit.mem.heat < 0.28 ? 4 : 0); // a small task gets no fanfare
    if (bar < 4) {
      const chord = bar === 0 ? (s < 8 ? C.Bb : C.C) : [C.D, C.G, C.D][bar - 1];
      if (s === 0 || (bar === 0 && s === 8)) { p.pad(chord, bar ? 1 : 0.5, { gain: 0.052, open: 3200, attack: 0.04, octave: 1 }); p.stab(chord, 0.06, 0.7); if (bar < 2) p.crash(0.55); if (bar) p.strings(chord, 0.032); }
      p.line(HOME[bar], 0, { gain: 0.15, bright: 4000 }); if (bar < 3) { p.bass(chord, "roll", { bright: 1200 }); p.arp(chord, 0, { gain: 0.036, bright: 3000 }); p.drums(bar ? "half" : "drive", bar === 0 && s > 7); if (bar === 0) p.fill(0); if (bar === 2) p.fill(3); }
      else if (s === 0) { p.crash(0.5); p.kick(0.95, 0.4); p.sub(chord, t.beat * 15, 0.42); for (const [i, n] of [62, 66, 69, 74, 78, 81, 86].entries()) kit.fm({ freq: hz(n + 12), ratio: 3, index: 1, at: t.at + i * t.beat, len: 2.6, gain: 0.05, bus: band.bells }); }
      return;
    }
    const chord = OUTRO[(bar >> 1) % 4]; if (bar === 4 && s === 0) kit.level(LEVELS.triumph * 0.62, t.at, 1.2); if (bar === 8 && s === 0) kit.level(LEVELS.calm, t.at, 3);
    if (s === 0 && bar % 2 === 0) { p.pad(chord, 2, { gain: bar < 8 ? 0.04 : 0.062, open: bar < 8 ? 1000 : 560, attack: 1 }); p.sub(chord, t.beat * 28, bar < 8 ? 0.22 : 0.34, 0.2); }
    if (bar < 8) { if (s % 8 === 0) p.kick(0.4, 0.3); if (s % 2 === 0) { t.half = true; p.arp(chord, 0, { gain: 0.026, bright: 1300, side: (s >> 1) % 2 }); } }
    if ([0, 6, 10].includes(s) && kit.rand() < 0.35) p.keys(kit.pick(chord.v) + 12, bar < 8 ? 0.075 : 0.12); if (bar % 16 === 14) { const m = motif(chord).find(([x]) => x === s); if (m) p.keys(m[1] + 12, 0.13, 3); }
  },
};
const LEVELS = { calm: 0.6, council: 0.62, rest: 0.54, battle: 0.55, peril: 0.52, finale: 0.86, triumph: 0.86 };
const LOUD = new Set(["battle", "peril", "finale", "triumph"]);

// The bar before a change: risers and rolls on the way up, a long breath out on the way down.
function approach(kit, p, t, band) {
  const len = t.togo * t.beat, { at, next, act } = t;
  if (next === "finale") {
    kit.noise({ at, len, gain: 0.3, attack: len * 0.94, filter: { type: "bandpass", from: 350, to: 8500, q: 1.1 }, bus: band.fx }); kit.osc({ type: "sawtooth", freq: hz(50), to: hz(74), at, len, gain: 0.13, attack: len * 0.94, spread: 16, filter: { from: 400, to: 6000, q: 2 }, bus: band.fx });
  } else if (LOUD.has(next)) { kit.noise({ at, len, gain: 0.2, attack: len * 0.93, filter: { type: "bandpass", from: 500, to: 6000, q: 0.9 }, bus: band.fx }); if (!LOUD.has(act)) kit.osc({ freq: hz(26), to: hz(38), at, len, gain: 0.3, attack: len * 0.9, bus: band.fx }); }
  else kit.noise({ at, len: Math.max(len, 1.2), gain: 0.13, attack: 0.08, filter: { from: 5200, to: 260 }, bus: band.fx });
}

// ---------------------------------------------------------------- the car and the road
// Pitched effects use notes of D minor, mostly D and A, so they sit inside the music in either mode. Things that happen hundreds of times an hour are small and vary.
const vary = (k, x, by = 0.08) => x * (1 - by + k.rand() * by * 2), sum = (text = "") => [...text].reduce((a, c) => a + c.charCodeAt(0), 0);
const motor = (k, way) => { const at = k.now(), len = 0.74, lo = 148, hi = 196, [from, to] = way > 0 ? [lo, hi] : [hi, lo]; k.osc({ type: "triangle", freq: from, to, at, len, gain: 0.05, attack: 0.22 }); k.osc({ freq: from * 3.02, to: to * 3.02, at, len, gain: 0.012, attack: 0.25 }); k.noise({ at, len, gain: 0.06, attack: 0.25, filter: { type: "bandpass", from: way > 0 ? 700 : 1100, to: way > 0 ? 1100 : 700, q: 2 } }); };
const thump = (k, gain, freq = 90, len = 0.4, at = k.now()) => k.osc({ freq, to: freq * 0.36, at, len, gain, attack: 0.003 });
const tick = (k, at, gain, freq = 3200) => { k.noise({ at, len: 0.022, gain, attack: 0.001, filter: { type: "bandpass", from: vary(k, freq), q: 1.6 } }); k.osc({ freq: vary(k, 210), to: 95, at, len: 0.045, gain: gain * 0.6, attack: 0.001 }); };
const metal = (k, at, gain, freq = 310, send = 0.25, pan = 0) => { for (const [m, g, l] of [[1, 1, 0.5], [2.31, 0.7, 0.36], [3.87, 0.5, 0.24], [5.93, 0.35, 0.14]]) k.osc({ freq: freq * m, at, len: l, gain: gain * g, attack: 0.001, send, pan }); };
const chime = (k, notes, { gain = 0.2, gap = 0.17, len = 1.1 } = {}) => notes.forEach((n, i) => { const at = k.now() + 0.01 + i * gap; k.fm({ freq: hz(n), ratio: 2, index: 0.7, at, len, gain, attack: 0.004, send: 0.22 }); k.osc({ freq: hz(n + 12), at, len: len * 0.4, gain: gain * 0.16, send: 0.22 }); });
// A car going by: tyre roar and engine that swell in the middle, drop in pitch and cross the cabin.
const pass = (k, { from, to, len = 1.7, tune = 1, gain = 1, bend = 0.72 }) => { const at = k.now(), pan = [from, to]; k.noise({ at, len, gain: 0.4 * gain, attack: len * 0.42, filter: { type: "bandpass", from: 1500, to: 420, q: 0.7 }, pan, send: 0.12 }); k.noise({ at, len, gain: 0.16 * gain, attack: len * 0.45, filter: { type: "highpass", from: 3600 }, pan }); k.osc({ type: "sawtooth", freq: 128 * tune, to: 128 * tune * bend, at, len, gain: 0.26 * gain, attack: len * 0.4, spread: 14, filter: { from: 1100, to: 380 }, pan }); };
const quietSpools = (k, fade = 0.05) => { for (const list of k.mem.spools?.values() ?? []) for (const v of list) v.stop(fade); k.mem.spools?.clear(); };
const paddle = (k, at, pan) => { k.noise({ at, len: 0.03, gain: 0.5, attack: 0.001, filter: { type: "bandpass", from: 2300, q: 1.2 }, pan }); metal(k, at, 0.07, 640, 0.08, pan); thump(k, 0.28, 150, 0.07, at + 0.006); k.noise({ at: at + 0.075, len: 0.025, gain: 0.22, attack: 0.001, filter: { type: "bandpass", from: 1500, q: 1.4 }, pan }); };

// The agent has finished and it is your turn. A last reply and the end of a turn both say so; one of them is enough.
const done = (k) => { if (k.now() - (k.mem.told ?? -9) < 3) return; k.mem.told = k.now(); chime(k, [74, 81, 86], { gain: 0.075, gap: 0.09, len: 1.3 }); };

const sfx = {
  // Hands: keys, switches, paddles, wipers, the starter.
  key: (k) => { const at = k.now(); k.noise({ at, len: 0.02, gain: vary(k, 0.24, 0.25), attack: 0.001, filter: { type: "bandpass", from: vary(k, 2500, 0.2), q: 1.8 }, pan: k.rand() * 0.3 - 0.15 }); k.osc({ freq: vary(k, 260, 0.15), to: 150, at, len: 0.026, gain: 0.09, attack: 0.001 }); },
  click: (k) => { const at = k.now(); tick(k, at, 0.42); tick(k, at + 0.055, 0.18, 2200); },
  // A notch of the knob: a small steel ball dropping into its groove, with the weight of the ring behind it.
  // The screen in the dash: a small motor behind leather, and a latch that closes. Both stay under the wipers.
  "screen.out": (k) => motor(k, 1), "screen.in": (k) => motor(k, -1), "screen.wake": (k, e) => { const at = k.now(), gain = e.first ? 0.05 : 0.03; k.osc({ type: "sine", freq: 98, to: 131, at, len: 0.55, gain, attack: 0.14 }); k.osc({ type: "sine", freq: 196, to: 262, at, len: 0.4, gain: gain * 0.3, attack: 0.14 }); }, "screen.locked": (k) => { const at = k.now(); tick(k, at, 0.2, 1500); thump(k, 0.12, 150, 0.06, at); }, "screen.shut": (k) => { const at = k.now(); tick(k, at, 0.14, 1100); thump(k, 0.16, 110, 0.08, at); },
  detent: (k) => { const at = k.now(), v = vary(k, 1, 0.05); k.noise({ at, len: 0.012, gain: 0.5, attack: 0.0006, filter: { type: "bandpass", from: 4300 * v, q: 2.2 } }); k.osc({ freq: 1720 * v, at, len: 0.028, gain: 0.09, attack: 0.0006 }); k.osc({ freq: 2890 * v, at, len: 0.018, gain: 0.045, attack: 0.0006 }); k.osc({ freq: 196 * v, to: 112, at: at + 0.002, len: 0.05, gain: 0.3, attack: 0.001 }); },
  relay: (k) => tick(k, k.now(), 0.07, 2600), // the hazard lights: hardly there, and only for the first two flashes
  loadout: (k) => { const at = k.now(); tick(k, at + 0.02, 0.5, 1900); metal(k, at + 0.03, 0.06, 520); k.fm({ freq: hz(81), ratio: 2, index: 0.4, at: at + 0.09, len: 0.25, gain: 0.05 }); },
  wiper: (k, e) => { const at = k.now(), len = e.fast ? 0.42 : 0.5, side = e.back ? [0.5, -0.5] : [-0.5, 0.5]; k.noise({ at, len, gain: 0.17, attack: len * 0.4, filter: { type: "bandpass", from: 900, to: 2100, q: 1.5 }, pan: side }); k.osc({ type: "triangle", freq: 340, to: 430, at: at + 0.05, len: len * 0.8, gain: 0.012, attack: 0.1, pan: side }); thump(k, 0.19, 120, 0.09, at + len); },
  ignite: (k) => {
    const at = k.now(); tick(k, at, 0.4); k.osc({ freq: 1150, at: at + 0.05, len: 0.1, gain: 0.05 }); k.mem.lit = at + 1.05;
    for (let i = 0; i < 7; i++) { const a = at + 0.24 + i * 0.112; k.osc({ type: "sawtooth", freq: 74 + i * 2, to: 52, at: a, len: 0.12, gain: 0.34, filter: { from: 620, to: 240 } }); k.noise({ at: a, len: 0.09, gain: 0.16, filter: { type: "bandpass", from: 900, to: 500, q: 1 } }); } k.osc({ type: "square", freq: 290, to: 350, at: at + 0.22, len: 0.8, gain: 0.03, attack: 0.05, filter: { from: 1400 } });
    thump(k, 0.6, 100, 0.5, at + 1.02); k.noise({ at: at + 1.02, len: 1.5, gain: 0.34, attack: 0.09, filter: { from: 420, peak: 2400, rise: 0.22, to: 260 }, send: 0.2 }); for (const [m, g] of [[1, 0.36], [2, 0.16], [0.5, 0.2]]) k.osc({ type: "sawtooth", from: 62 * m, glide: 0.24, freq: 188 * m, to: 68 * m, at: at + 1.02, len: 1.6, gain: g, attack: 0.05, spread: 13, filter: { from: 500, peak: 2300, rise: 0.24, to: 240 }, send: 0.15 });
  },
  // Talk.
  prompt: (k) => { const at = k.now(); tick(k, at, 0.3); [69, 74, 81].forEach((n, i) => k.fm({ freq: hz(n), ratio: 2, index: 0.8, at: at + 0.03 + i * 0.07, len: 0.45, gain: 0.1, send: 0.3 })); k.mem.kick = 1; },
  queue: (k) => { const at = k.now(); for (let i = 0; i < 5; i++) k.noise({ at: at + i * 0.045, len: 0.035, gain: 0.26, filter: { type: "bandpass", from: 2800, q: 3 }, pan: 0.3 }); k.fm({ freq: hz(74), ratio: 2, index: 0.5, at: at + 0.25, len: 0.4, gain: 0.1, pan: 0.3, send: 0.2 }); },
  text: (k, e) => { if (e.final) done(k); else if (e.from !== "app") k.fm({ freq: hz(81), ratio: 2, index: 0.4, len: 0.3, gain: 0.035, send: 0.3 }); },
  thinking: (k, e) => { if (e.on) k.osc({ type: "sawtooth", freq: 58, to: 104, len: 0.9, gain: 0.15, attack: 0.5, spread: 12, filter: { from: 260, to: 900 } }); else k.noise({ len: 0.3, gain: 0.05, attack: 0.03, filter: { type: "bandpass", from: 2600, to: 900 } }); },
  // Work is light thrown on the road. Each kind has its own small voice, a note of the scale that is never the same twice in a row, and a soft landing when it is done.
  // read: a scan bar slides up. run: relays and a push of the engine. edit: the hiss of a paint line. web: a ping that comes back from the horizon. tool: beads of light.
  tool: (k, e) => {
    const at = k.now(), far = e.by ? 0.6 : 1.7, pan = e.by ? 0.6 : k.rand() * 0.6 - 0.2, kind = e.kind === "skill" && e.by ? "tool" : e.kind, note = (k.mem.note = (k.mem.note ?? 0) + 1 + Math.floor(k.rand() * 3)), n = [74, 76, 77, 81, 84][note % 5]; k.noise({ at, len: 0.05, gain: 0.1 * far, attack: 0.001, filter: { type: "bandpass", from: vary(k, 2900), q: 2 }, pan });
    if (kind === "skill") return sfx.skill(k); if (kind === "web") return sfx.scry(k, e);
    if (kind === "read") { k.noise({ at, len: 0.42, gain: 0.13 * far, attack: 0.2, filter: { type: "bandpass", from: vary(k, 700), to: vary(k, 3600), q: 3 }, pan: [pan - 0.3, pan + 0.3] }); k.fm({ freq: hz(n), ratio: 2, index: 0.5, at: at + 0.05, len: 0.4, gain: 0.045 * far, pan, send: 0.35 }); }
    else if (kind === "run") { for (let i = 0; i < 3; i++) k.noise({ at: at + i * 0.07, len: 0.03, gain: (0.12 + i * 0.05) * far, attack: 0.001, filter: { type: "bandpass", from: 1500 + i * 500, q: 2 }, pan }); if (!e.by) { k.osc({ type: "sawtooth", freq: vary(k, 88), to: vary(k, 158), at, len: 0.4, gain: 0.15, attack: 0.06, spread: 10, filter: { from: 420, to: 1300 } }); thump(k, 0.2, 96, 0.2, at + 0.2); } }
    else if (kind === "edit") { k.noise({ at, len: 0.55, gain: 0.12 * far, attack: 0.06, filter: { type: "bandpass", from: vary(k, 4600), to: 2300, q: 1.6 }, pan: [pan - 0.35, pan + 0.2] }); k.osc({ type: "triangle", freq: hz(n - 12), to: hz(n - 5), at: at + 0.1, len: 0.45, gain: 0.04 * far, attack: 0.1, pan, send: 0.3 }); }
    else for (let i = 0; i < 4; i++) k.fm({ freq: hz([74, 77, 81, 86][(i + note) % 4]), ratio: 2, index: 0.4, at: at + i * 0.065, len: 0.2, gain: 0.035 * far, pan: pan + i * 0.1, send: 0.3 });
  },
  "tool.end": (k, e) => { if (e.by) return; const at = k.now(); k.fm({ freq: hz([81, 86, 88][(k.mem.note ?? 0) % 3]), ratio: 2, index: 0.3, at, len: 0.35, gain: 0.03, send: 0.4 }); k.noise({ at, len: 0.18, gain: 0.05, attack: 0.02, filter: { type: "highpass", from: 4200 }, send: 0.2 }); },
  // A skill is launch control: the revs held on the limiter, a low lock, then the car lets go under a rising fifth.
  skill: (k) => {
    const at = k.now(); k.duck(0.35, 1); for (let i = 0; i < 9; i++) k.osc({ type: "sawtooth", freq: 214 + (i % 2) * 22, to: 176, at: at + i * 0.075, len: 0.07, gain: 0.13, attack: 0.004, spread: 14, filter: { from: 900 + i * 120, to: 500 } }); metal(k, at + 0.04, 0.05, 392, 0.2);
    thump(k, 0.4, 88, 0.7, at + 0.74); k.osc({ type: "sawtooth", freq: 82, to: 236, at: at + 0.74, len: 1.1, gain: 0.17, attack: 0.05, spread: 15, filter: { from: 500, to: 2600 }, send: 0.15 }); k.noise({ at: at + 0.74, len: 1.1, gain: 0.2, attack: 0.2, filter: { type: "bandpass", from: 900, to: 4200, q: 0.8 }, pan: [-0.4, 0.4] });
    for (const [n, d] of [[62, 0], [69, 0.1], [74, 0.2], [81, 0.34]]) k.osc({ type: "sawtooth", freq: hz(n), at: at + 0.76 + d, len: 1.1 - d, gain: 0.042, attack: 0.03, spread: 9, filter: { from: 700, peak: 3200, rise: 0.2, to: 900 }, send: 0.4 });
  },
  scry: (k, e) => { const far = e.by ? 0.4 : 1; [0, 0.42].forEach((d, i) => k.fm({ freq: hz(86), ratio: 1, index: 0.3, at: k.now() + d, len: 0.7, gain: (0.1 / (i + 1)) * far, pan: i ? 0.5 : -0.3, send: 0.5 })); k.noise({ len: 0.9, gain: 0.08 * far, attack: 0.4, filter: { type: "bandpass", from: 500, to: 3800, q: 4 }, pan: [-0.7, 0.7] }); },
  diff: (k) => { const at = k.now(); k.noise({ at, len: 0.2, gain: 0.2, attack: 0.02, filter: { type: "bandpass", from: 5200, to: 1400, q: 1.6 }, pan: [-0.4, 0.1] }); for (let i = 0; i < 9; i++) k.noise({ at: at + 0.24 + i * 0.05 + k.rand() * 0.025, len: 0.03, gain: 0.08 + k.rand() * 0.14, attack: 0.001, filter: { type: "highpass", from: 3000 + k.rand() * 3000 }, pan: k.rand() * 0.5 }); k.fm({ freq: hz(81), ratio: 2, index: 0.6, at: at + 0.72, len: 0.6, gain: 0.08, send: 0.3 }); },
  tasks: (k, e) => { const done = (e.list ?? []).filter((x) => x.done).length, more = done > (k.mem.done ?? 0); k.mem.done = done; if (more) chime(k, [69 + [0, 5, 8, 12][Math.min(3, done - 1)], 74 + [0, 3, 7, 12][Math.min(3, done - 1)]], { gain: 0.09, gap: 0.08, len: 0.8 }); },
  rewind: (k) => { k.duck(0.4, 0.9); k.osc({ type: "sawtooth", freq: 210, to: 62, len: 0.6, gain: 0.2, filter: { from: 1200, to: 300 } }); k.osc({ type: "triangle", freq: 90, to: 480, at: k.now() + 0.5, len: 0.9, gain: 0.14, attack: 0.5 }); k.noise({ at: k.now(), len: 1.2, gain: 0.22, attack: 1.05, filter: { type: "bandpass", from: 500, to: 4200, q: 1.4 }, pan: [0.5, -0.5] }); },
  // A first failure hits hard. More of them in the same minute, or a helper's, are only bumps.
  "tool.error": (k, e) => {
    const at = k.now(), hard = (e.by ? 0.4 : 1) * Math.min(1, 0.4 + (at - (k.mem.hit ?? -99)) / 60); k.mem.hit = at; k.duck(0.6 * hard, 0.55); thump(k, 0.95 * hard, 118, 0.6, at); thump(k, 0.4 * hard, 210, 0.16, at); k.noise({ at, len: 0.3, gain: 0.7 * hard, attack: 0.002, filter: { from: 5200, to: 380 }, send: 0.3 }); metal(k, at + 0.01, 0.13 * hard, 236, 0.35, -0.2); metal(k, at + 0.09, 0.07 * hard, 331, 0.35, 0.25);
    k.noise({ at: at + 0.12, len: 1.3, gain: 0.34 * hard, attack: 0.1, filter: { type: "bandpass", from: 3600, to: 800, q: 0.5 }, pan: [-0.3, 0.3] }); for (let i = 0; i < 7; i++) k.noise({ at: at + 0.3 + k.rand() * 0.9, len: 0.04, gain: (0.05 + k.rand() * 0.09) * hard, attack: 0.001, filter: { type: "bandpass", from: 1600 + k.rand() * 2600, q: 4 }, pan: k.rand() * 1.4 - 0.7 }); for (const d of [0.5, 0.68]) k.fm({ freq: hz(70), ratio: 2, index: 0.9, at: at + d, len: 0.16, gain: 0.12 });
  },
  usage: (k, e, s) => { const low = s.health < 0.2 && s.known?.health !== false; if (low && !k.mem.low) chime(k, [77, 76, 77, 76], { gain: 0.1, gap: 0.2, len: 0.35 }); k.mem.low = low; },
  // Other cars are subagents. Each one has its own engine note.
  "minion.start": (k, e) => pass(k, { from: 0.95, to: 0.35, len: 1.9, gain: 0.68, tune: 0.8 + (sum(e.name) % 7) * 0.09, bend: 0.8 }),
  "minion.end": (k, e) => { const tune = 0.8 + (sum(e.name) % 7) * 0.09, at = k.now(); [0, 0.15].forEach((d) => { for (const n of [62, 69]) k.osc({ type: "sawtooth", freq: hz(n), at: at + d, len: 0.07 + d, gain: 0.085, attack: 0.008, sustain: 0.9, release: 0.05, spread: 7, filter: { from: 2100 }, pan: 0.45, send: 0.12 }); }); pass(k, { from: 0.4, to: 0.98, len: 1.5, tune: tune * 1.15, gain: 0.5, bend: 0.6 }); },
  // Shells are the turbo. It spools, settles so that a long build stays quiet, and blows off when the shell ends.
  "spell.start": (k, e) => {
    const at = k.now(), spools = (k.mem.spools ??= new Map()); for (const v of spools.get(e.id) ?? []) v.stop();
    spools.set(e.id, [k.osc({ freq: 620, to: 3900, at, len: 2.6, gain: 0.055, attack: 2, sustain: 0.8, release: 0.6, pan: -0.25 }), k.osc({ type: "triangle", freq: 310, to: 1950, at, len: 2.6, gain: 0.05, attack: 1.8, sustain: 0.8, release: 0.6, pan: -0.25 }), k.noise({ at, len: 2.6, gain: 0.2, attack: 2, sustain: 0.8, release: 0.7, filter: { type: "bandpass", from: 600, to: 4800, q: 2.4 }, pan: -0.2 }), k.osc({ freq: 3900, at: at + 2.6, len: 5, gain: 0.03, attack: 0.5, sustain: 0.12, decay: 1.6, release: 0.8, vibrato: { hz: 6, cents: 14, delay: 0 }, pan: -0.25 }), k.noise({ at: at + 2.6, len: 5, gain: 0.1, attack: 0.5, sustain: 0.15, decay: 1.6, release: 0.8, filter: { type: "bandpass", from: 4800, q: 2.4 }, pan: -0.2 })]);
  },
  "spell.end": (k, e) => {
    const at = k.now(), bad = !e.ok || /failed/.test(e.detail ?? ""); for (const v of k.mem.spools?.get(e.id) ?? []) v.stop(0.03); k.mem.spools?.delete(e.id); k.duck(0.35, 0.3);
    k.noise({ at, len: 0.6, gain: 0.55, attack: 0.004, filter: { type: "bandpass", from: 6200, to: 1100, q: 1 }, send: 0.25, pan: -0.2 }); for (let i = 0; i < 6; i++) k.noise({ at: at + 0.1 + i * 0.062, len: 0.055, gain: 0.3 * 0.8 ** i, attack: 0.006, filter: { type: "bandpass", from: 2700 - i * 260, q: 1.8 }, pan: -0.2 }); thump(k, 0.5, 84, 0.5, at + 0.04);
    if (bad) { metal(k, at + 0.3, 0.06, 208); k.fm({ freq: hz(62), ratio: 2, index: 1, at: at + 0.35, len: 0.4, gain: 0.12 }); } else chime(k, [74, 81], { gain: 0.09, gap: 0.09, len: 0.9 });
  },
  // Decisions: a rising fourth, the only two-note bell of its kind in the drive.
  "gate.ask": (k) => { k.duck(0.5, 1.1); chime(k, [81, 86], { gain: 0.24, gap: 0.2, len: 1.5 }); }, "plan.show": (k) => { k.duck(0.4, 1.1); chime(k, [74, 81, 86], { gain: 0.17, gap: 0.16, len: 1.4 }); }, ask: (k) => { k.duck(0.45, 1.1); chime(k, [81, 86, 81], { gain: 0.19, gap: 0.2, len: 1.3 }); },
  "gate.answer": (k, e) => { const at = k.now(), no = e.choice === "deny"; paddle(k, at, no ? -0.5 : 0.5); if (no) { k.osc({ type: "sawtooth", freq: 150, to: 66, at: at + 0.05, len: 0.5, gain: 0.2, filter: { from: 900, to: 220 } }); k.fm({ freq: hz(65), ratio: 1, index: 0.6, at: at + 0.06, len: 0.35, gain: 0.1 }); } else { k.osc({ type: "sawtooth", freq: 84, to: 196, at: at + 0.08, len: 0.55, gain: 0.24, attack: 0.12, spread: 12, filter: { from: 500, to: 1700 } }); if (e.choice === "always") chime(k, [81, 86, 93], { gain: 0.08, gap: 0.07, len: 0.6 }); } },
  "plan.end": (k, e) => sfx["gate.answer"](k, { choice: e.ok ? "allow" : "deny" }), "ask.answer": (k) => { tick(k, k.now(), 0.35); for (let i = 0; i < 4; i++) tick(k, k.now() + 0.16 + i * 0.27, 0.45, 1900); },
  // The race. A rival arrives with its own engine note, teases with a crackle, and at the end there is a duel, one long pass and a short phrase on the way home.
  "quest.start": (k, e) => { const at = k.now(); k.mem.rival = 1.15 + (sum(e.name) % 5) * 0.12; k.osc({ type: "sawtooth", freq: 74 * k.mem.rival, to: 168 * k.mem.rival, at, len: 0.8, gain: 0.1, attack: 0.4, spread: 16, filter: { from: 400, to: 1500 }, send: 0.35 }); for (const n of [62, 69]) k.osc({ type: "sawtooth", freq: hz(n), at: at + 0.1, len: 0.7, gain: 0.03, attack: 0.1, spread: 8, filter: { from: 1300, to: 500 }, send: 0.5 }); },
  "rival.pass": (k, e) => pass(k, { from: 0.9 * e.side, to: 0.15 * e.side, len: 1.5, gain: 0.85, tune: 1.5 * (k.mem.rival ?? 1), bend: 0.8 }),
  "rival.pop": (k) => { const at = k.now(); for (let i = 0; i < 4; i++) { const a = at + i * 0.055 + k.rand() * 0.03; k.noise({ at: a, len: 0.05, gain: 0.2 * 0.8 ** i, attack: 0.001, filter: { from: 2600, to: 300 }, pan: 0.2, send: 0.3 }); thump(k, 0.14 * 0.8 ** i, 150, 0.06, a); } },
  "rival.launch": (k) => { const at = k.now(), v = k.mem.rival ?? 1; k.noise({ at, len: 1.3, gain: 0.13, attack: 0.05, filter: { type: "bandpass", from: 1900, to: 1200, q: 7 }, pan: 0.5, send: 0.2 }); k.osc({ type: "sawtooth", freq: 96 * v, to: 250 * v, at, len: 1.4, gain: 0.17, attack: 0.06, spread: 15, filter: { from: 600, to: 2000 }, pan: [0.7, 0.2], send: 0.2 }); },
  "race.level": (k, e) => { const at = k.now(), v = k.mem.rival ?? 1; k.duck(0.3, 0.8); for (const [f, p] of [[146, -0.15], [161 * v, 0.75 * e.side]]) k.osc({ type: "sawtooth", freq: f, to: f * 1.22, at, len: 1.5, gain: 0.17, attack: 0.25, spread: 17, filter: { from: 700, to: 2300 }, pan: p }); thump(k, 0.3, 70, 0.8, at); },
  "race.pass": (k, e) => { const v = (k.mem.rival ?? 1) * 1.35; pass(k, { from: 0.25 * e.side, to: 0.98 * e.side, len: e.big ? 2 : 1.5, gain: e.big ? 0.85 : 0.6, tune: v, bend: 0.58 }); if (e.big) k.noise({ at: k.now() + 0.5, len: 1.1, gain: 0.2, attack: 0.3, filter: { type: "bandpass", from: 700, to: 2600, q: 0.8 }, send: 0.3, pan: 0.4 * e.side }); },
  "race.won": (k, e) => { const at = k.now(); if (!e.big) return chime(k, [74, 81], { gain: 0.06, gap: 0.1, len: 0.9 }); k.duck(0.3, 1.2); thump(k, 0.5, 80, 0.8, at); for (const [n, d, l] of [[74, 0, 0.22], [77, 0.2, 0.22], [81, 0.4, 0.22], [86, 0.6, 1.5]]) for (const o of [0, -12]) k.osc({ type: "sawtooth", freq: hz(n + o), at: at + d, len: l, gain: 0.07, attack: 0.012, sustain: 0.75, release: 0.3, spread: 9, filter: { from: 1200, peak: 3600, rise: 0.06, to: 1700 }, send: 0.35 }); for (const n of [50, 57, 62, 66]) k.osc({ type: "sawtooth", freq: hz(n), at: at + 0.6, len: 1.5, gain: 0.04, attack: 0.03, spread: 10, filter: { from: 1500, to: 500 }, send: 0.3 }); },
  "race.lost": (k) => { const at = k.now(), v = k.mem.rival ?? 1; k.osc({ type: "sawtooth", freq: 150 * v, to: 265 * v, at, len: 1.6, gain: 0.16, attack: 0.1, spread: 14, filter: { from: 1700, to: 260 }, pan: [0.1, 0], send: 0.35 }); k.osc({ type: "sawtooth", freq: 170, to: 62, at: at + 0.15, len: 1.1, gain: 0.15, filter: { from: 1000, to: 200 } }); },
  "quest.end": (k, e) => { quietSpools(k); k.mem.heat = e.heat ?? 1; },
  // The goal is the truck: its air horn far ahead, a hit for every check, and at the end of it the wreck.
  "goal.set": (k) => { const at = k.now(); k.duck(0.45, 1.2); for (const [d, len] of [[0, 0.28], [0.4, 1]]) for (const n of [50, 53, 57]) k.osc({ type: "sawtooth", freq: hz(n), from: hz(n) * 0.94, glide: 0.09, at: at + d, len, gain: 0.13, attack: 0.04, sustain: 0.9, release: 0.22, spread: 9, filter: { from: 700, peak: 1900, rise: 0.1, to: 1200 }, pan: 0.3, send: 0.6 }); k.noise({ at, len: 1.6, gain: 0.2, attack: 0.3, filter: { from: 1200, to: 180 }, send: 0.3 }); thump(k, 0.5, 62, 1.5, at); },
  "goal.check": (k) => { k.osc({ type: "sawtooth", freq: 92, to: 190, len: 0.75, gain: 0.2, attack: 0.2, spread: 13, filter: { from: 500, to: 1700 } }); },
  "truck.hit": (k) => { const at = k.now(); k.duck(0.4, 0.35); thump(k, 0.8, 104, 0.6, at); k.noise({ at, len: 0.3, gain: 0.5, attack: 0.002, filter: { from: 4600, to: 340 }, send: 0.35, pan: 0.3 }); metal(k, at + 0.01, 0.11, vary(k, 208, 0.1), 0.4, 0.35); for (let i = 0; i < 5; i++) k.noise({ at: at + 0.06 + k.rand() * 0.4, len: 0.04, gain: 0.08, attack: 0.001, filter: { type: "bandpass", from: 2600 + k.rand() * 3000, q: 4 }, pan: k.rand() * 0.8 }); },
  "goal.end": (k, e) => { k.mem.heat = 1; if (e.met) return; k.osc({ type: "sawtooth", freq: 160, to: 54, len: 1.4, gain: 0.18, filter: { from: 1100, to: 200 }, pan: [0.2, 0.7], send: 0.3 }); for (const n of [50, 53]) k.osc({ type: "sawtooth", freq: hz(n), to: hz(n) * 0.95, at: k.now() + 0.3, len: 0.8, gain: 0.06, attack: 0.05, spread: 8, filter: { from: 900, to: 500 }, pan: 0.6, send: 0.6 }); },
  "truck.wreck": (k) => {
    const at = k.now();
    k.duck(0.65, 0.5); thump(k, 1, 96, 1.7, at); k.noise({ at, len: 0.5, gain: 0.85, attack: 0.002, filter: { from: 7500, to: 420 }, send: 0.4 }); k.noise({ at: at + 0.03, len: 2.8, gain: 0.6, attack: 0.05, filter: { from: 1500, to: 85 }, send: 0.4, pan: [0.1, 0.5] });
    for (let i = 0; i < 6; i++) { const a = at + 0.25 + i * 0.2 + k.rand() * 0.12; metal(k, a, 0.1 * 0.82 ** i, 170 + k.rand() * 260, 0.4, 0.1 + k.rand() * 0.6); k.noise({ at: a, len: 0.25, gain: 0.32 * 0.82 ** i, filter: { from: 3400, to: 300 }, send: 0.3, pan: 0.4 }); }
  },
  // Compaction is a tunnel. The ambience below does the walls and the lamps; these are its two mouths, the fold of the words and the burst into clean air.
  "rest.start": (k) => { k.osc({ freq: 74, to: 37, len: 2.2, gain: 0.3, attack: 0.5 }); k.noise({ len: 2.2, gain: 0.12, attack: 1.1, filter: { from: 2200, to: 200 }, send: 0.4 }); },
  fold: (k) => { [86, 81, 77, 74, 69, 62].forEach((n, i) => k.fm({ freq: hz(n), ratio: 2, index: 0.5, at: k.now() + i * 0.13, len: 0.7, gain: 0.05, send: 0.7, pan: 0.3 - i * 0.06 })); k.noise({ len: 1.1, gain: 0.1, attack: 0.7, filter: { type: "bandpass", from: 3600, to: 700, q: 2 }, send: 0.5 }); },
  mouth: (k) => { k.noise({ len: 2.4, gain: 0.26, attack: 2.2, filter: { type: "bandpass", from: 260, to: 4600, q: 0.8 }, send: 0.4 }); k.osc({ type: "sawtooth", freq: hz(38), to: hz(62), len: 2.4, gain: 0.12, attack: 2.2, spread: 14, filter: { from: 300, to: 3600 }, send: 0.4 }); },
  burst: (k) => { const at = k.now(); k.duck(0.25, 0.5); thump(k, 0.6, 76, 1.1, at); k.noise({ at, len: 2.2, gain: 0.24, attack: 0.02, filter: { type: "highpass", from: 1800, to: 6000 }, send: 0.3 }); for (const [n, d] of [[62, 0], [69, 0.03], [74, 0.06], [78, 0.1], [81, 0.14], [88, 0.2]]) k.osc({ type: "sawtooth", freq: hz(n), at: at + d, len: 2.2, gain: 0.032, attack: 0.05, spread: 10, filter: { from: 3600, to: 700 }, send: 0.5 }); },
  // Small signs by the road.
  denied: (k) => { const at = k.now(); for (const d of [0, 0.2]) k.osc({ type: "square", freq: hz(57), at: at + d, len: 0.11, gain: 0.05, attack: 0.004, filter: { from: 1400 }, send: 0.2 }); thump(k, 0.4, 120, 0.25, at); },
  shutter: (k) => { const at = k.now(); tick(k, at, 0.4, 4200); tick(k, at + 0.07, 0.26, 3000); k.osc({ freq: 2400, to: 7200, at: at + 0.1, len: 0.9, gain: 0.012, attack: 0.5, pan: 0.6 }); k.fm({ freq: hz(81), ratio: 2, index: 0.4, at: at + 0.12, len: 0.7, gain: 0.07, send: 0.3 }); },
  gate: (k) => { const at = k.now(); chime(k, [74, 78, 81], { gain: 0.08, gap: 0.09, len: 0.8 }); k.osc({ type: "sawtooth", freq: 92, to: 148, at: at + 0.1, len: 0.8, gain: 0.07, attack: 0.1, filter: { from: 700 } }); metal(k, at + 0.95, 0.06, 262, 0.3); },
  firework: (k, e) => { const at = k.now() + 0.35, pan = 0.2 + k.rand() * 0.4; thump(k, e.big ? 0.4 : 0.22, 72, 0.7, at); k.noise({ at, len: 0.7, gain: e.big ? 0.2 : 0.11, attack: 0.004, filter: { from: 900, to: 160 }, pan, send: 0.7 }); for (let i = 0; i < (e.big ? 16 : 7); i++) k.noise({ at: at + 0.3 + k.rand() * 0.9, len: 0.02, gain: 0.02 + k.rand() * 0.03, attack: 0.001, filter: { type: "highpass", from: 3800 }, pan: pan + k.rand() * 0.3, send: 0.4 }); },
  memory: (k) => { const at = k.now(); k.noise({ at, len: 1.9, gain: 0.03, attack: 0.1, filter: { type: "bandpass", from: 2100, q: 0.8 } }); [[77, 0], [81, 0.26], [76, 0.52], [74, 0.9]].forEach(([n, d]) => k.osc({ type: "triangle", freq: hz(n), at: at + 0.12 + d, len: 0.7, gain: 0.05, attack: 0.02, vibrato: { hz: 4.2, cents: 22, delay: 0 }, filter: { type: "bandpass", from: 1300, q: 0.9 }, send: 0.3 })); }, // an old song on the radio
  "minion.update": (k, e) => { const n = 69 + (sum(e.id) % 4) * 3; [0, 0.13].forEach((d) => { tick(k, k.now() + d, 0.08, 2600); k.fm({ freq: hz(n), ratio: 2, index: 0.3, at: k.now() + d, len: 0.16, gain: 0.028, pan: 0.5, send: 0.25 }); }); },
  retry: (k) => { const at = k.now(); for (let i = 0; i < 4; i++) { const a = at + i * 0.17 + k.rand() * 0.05; k.osc({ type: "sawtooth", freq: vary(k, 86, 0.15), to: 44, at: a, len: 0.13, gain: 0.22, filter: { from: 640, to: 200 } }); k.noise({ at: a, len: 0.07, gain: 0.1, filter: { from: 900, to: 200 } }); } k.osc({ type: "sawtooth", freq: 60, to: 122, at: at + 0.85, len: 0.7, gain: 0.2, attack: 0.1, spread: 12, filter: { from: 400, to: 1300 } }); },
  swap: (k) => { const at = k.now(); paddle(k, at, 0.3); thump(k, 0.5, 78, 0.35, at + 0.14); k.osc({ type: "sawtooth", freq: 190, to: 104, at: at + 0.05, len: 0.16, gain: 0.16, filter: { from: 900, to: 400 } }); k.osc({ type: "sawtooth", freq: 96, to: 176, at: at + 0.22, len: 0.6, gain: 0.2, attack: 0.04, spread: 12, filter: { from: 500, to: 1700 } }); k.fm({ freq: hz(86), ratio: 2, index: 0.4, at: at + 0.3, len: 0.5, gain: 0.05, send: 0.3 }); },
  interrupt: (k) => { quietSpools(k); k.duck(0.7, 0.9); const at = k.now(); for (const f of [1130, 1410]) k.osc({ type: "triangle", freq: f, to: f * 0.74, at, len: 0.75, gain: 0.06, attack: 0.03, sustain: 0.7, release: 0.15, vibrato: { hz: 31, cents: 40, delay: 0 } }); k.noise({ at, len: 0.9, gain: 0.3, attack: 0.03, filter: { type: "bandpass", from: 2400, to: 900, q: 2.2 } }); thump(k, 0.45, 80, 0.35, at + 0.72); },
  // Real sessions only.
  "turn.start": (k) => { k.osc({ type: "sawtooth", freq: 66, to: 120, len: 0.5, gain: 0.13, attack: 0.15, spread: 12, filter: { from: 400, to: 1100 } }); }, "turn.end": (k, e) => { if (e.reason === "error") chime(k, [69, 65, 62], { gain: 0.13, gap: 0.16, len: 0.8 }); else if (e.reason !== "interrupted") done(k); },
  withdraw: (k) => { const at = k.now(); tick(k, at, 0.3, 1700); k.fm({ freq: hz(74), ratio: 2, index: 0.4, at: at + 0.04, len: 0.3, gain: 0.05 }); },
  notice: (k, e) => { if (e.level === "error") chime(k, [69, 62], { gain: 0.13, gap: 0.15, len: 0.6 }); else if (e.level === "warn") chime(k, [74, 74], { gain: 0.08, gap: 0.14, len: 0.35 }); },
  connection: (k, e) => { const bad = e.state === "lost"; if (!bad && e.state !== "live") return; k.noise({ len: 0.5, gain: 0.1, attack: 0.02, filter: { type: "bandpass", from: bad ? 3000 : 900, to: bad ? 700 : 3200, q: 1.2 } }); chime(k, bad ? [69, 62] : [62, 69], { gain: 0.08, gap: 0.12, len: 0.5 }); },
  reset: (k) => { quietSpools(k); k.mem.done = 0; k.mem.low = false; },
};

// Engine, tyres, spray, rain and tunnel run all the time and follow the car.
function ambience(kit) {
  const { ctx, gain, biquad, world, rand, bake, glide } = kit, sr = ctx.sampleRate, bus = gain(0, world), cut = biquad("highpass", 38);
  // One turn of this wave is one engine cycle, so the sixth harmonic is the six cylinders firing. The odd ones between give the burble.
  const N = 80, wave = (tilt) => { const a = new Float32Array(N), b = new Float32Array(N); for (let h = 3; h < N; h++) { const g = h % 6 === 0 ? (h / 6) ** -tilt : h % 3 === 0 ? 0.42 * (h / 3) ** -tilt : 0.1 * (h / 3) ** -0.6, r = rand() * 6.283; a[h] = g * Math.cos(r); b[h] = g * Math.sin(r); } return ctx.createPeriodicWave(a, b); };
  const muffle = biquad("lowpass", 300, 0.6), body = biquad("peaking", 105, 1.1), throat = biquad("peaking", 430, 1.4), engine = gain(0), cabin = biquad("lowpass", 1700); body.gain.value = 6; throat.gain.value = 5;
  muffle.connect(body).connect(throat).connect(cabin).connect(cut).connect(engine).connect(bus);
  const voices = [[1, -5, 1.05], [1.003, 6, 0.8]].map(([m, cents, tilt]) => { const o = ctx.createOscillator(); o.setPeriodicWave(wave(tilt)); o.detune.value = cents; o.connect(gain(0.5, muffle)); o.start(); kit.lfo(o.detune, 2.3 + m * 1.7, 9); return [o, m]; });
  const wash = (buffer, filters, pan = 0) => { const p = ctx.createStereoPanner(); p.pan.value = pan; p.connect(bus); let to = p; for (const [type, f, q] of filters.toReversed()) { const b = biquad(type, f, q); b.connect(to); to = b; } return kit.loop(buffer, to); };
  // Drops on the glass: two loops of different length, so the pattern does not come round again for minutes.
  const drops = (seconds, many) => bake(seconds, () => { const n = Math.floor(seconds * many), list = Array.from({ length: n }, () => ({ at: rand() * (seconds - 0.05), f: 900 + rand() ** 2 * 4200, g: 0.12 + rand() ** 5 * 0.9 })).sort((a, b) => a.at - b.at); let i = 0, on = []; return (t) => { while (i < n && list[i].at <= t) on.push(list[i++]); let y = 0; for (const d of on) { const u = t - d.at; y += d.g * Math.sin(6.283 * d.f * u) * Math.exp(-u * (190 + d.f * 0.06)) * Math.min(1, u * 4000); } if (on.length && t - on[0].at > 0.04) on.shift(); return y; }; }, { loop: true });
  const rain = [wash(drops(5.3, 46), [["lowpass", 5200, 0.5]], -0.55), wash(drops(7.9, 46), [["lowpass", 5200, 0.5]], 0.55)], mist = wash(kit.hiss, [["highpass", 2600, 0.4], ["lowpass", 7600, 0.4]]), road = wash(kit.hiss, [["lowpass", 260, 0.4], ["highpass", 40, 0.5]]), roar = wash(kit.hiss, [["bandpass", 620, 0.6]]), spray = wash(kit.hiss, [["bandpass", 2900, 0.55]], 0.1), wind = wash(kit.hiss, [["bandpass", 1150, 1.6]], -0.2);
  const walls = wash(kit.hiss, [["bandpass", 340, 1.3]]), lamps = kit.lfo(walls.gain, 1.2, 0); kit.lfo(wind.gain, 0.13, 0.004); // lamps going by in the tunnel
  let last = 0, rev = 0.2, push = 0, inside = false, born = ctx.currentTime;
  return ({ rpm, speed, wet, focus }) => {
    const t = ctx.currentTime, dt = t - last; if (dt < 0.05) return; last = t; if (kit.mem.kick) { push = 1; kit.mem.kick = 0; }
    push = Math.max(push * Math.exp(-dt * 1.1), Math.min(1, Math.max(0, (rpm - rev) / Math.max(dt, 0.05)) * 1.6)); rev += (rpm - rev) * Math.min(1, dt * 5);
    // Loud under load, and out of the way at a steady cruise.
    const lit = t > (kit.mem.lit ?? born + 0.6), go = Math.min(1.4, speed / 45), dark = 1 - wet, calm = focus ? 0.7 : 1; glide(bus.gain, 0.42, 0.4);
    for (const [o, m] of voices) glide(o.frequency, (6.6 + rpm * 38) * m, 0.07); glide(muffle.frequency, 190 + rpm * 650 + push * 900, 0.09); glide(engine.gain, lit ? (0.075 + rpm * 0.045 + push * 0.24) * calm : 0, lit ? 0.18 : 0.02);
    glide(road.gain, 0.03 + go * 0.17, 0.25); glide(roar.gain, go * 0.03 * (1 + dark), 0.25); glide(spray.gain, go * 0.034 * wet, 0.25); glide(wind.gain, go * go * 0.014, 0.4); for (const r of rain) glide(r.gain, 0.11 * wet * calm, 0.2); glide(mist.gain, 0.0075 * wet, 0.2);
    glide(walls.gain, dark * go * 0.13, 0.2); glide(lamps.depth, dark * go * 0.09, 0.2); glide(lamps.freq, Math.max(0.2, speed / 30), 0.2); kit.space(dark * 0.8, focus ? 0.42 : 0);
    if (dark > 0.5 !== inside) { inside = dark > 0.5; kit.noise({ len: 0.8, gain: 0.3, attack: 0.09, filter: { from: inside ? 2600 : 900, to: inside ? 160 : 3200 }, send: inside ? 0.6 : 0, pan: [-0.6, 0.6] }); if (inside) thump(kit, 0.4, 70, 0.6); }
  };
}

// ---- controls: the soft switches of a car, a knob with a metal detent, and the glass of the display. Short and dry, each a little different, clearly below the music; test/hands.test.mjs
/** How loud all controls are together: 1.4 is 3 dB louder, 0.7 is 3 dB softer */ const CONTROLS = 1.5;
const { hit, slide } = matter(CONTROLS), DULL = [["n", 620, 0.07, 0.75, 0, 0.8], ["s", 146, 0.08, 0.16]], SOFT = [["n", 1900, 0.022, 1]];
const ROCKER = [["n", 2700, 0.014, 0.42], ["t", 1240, 0.02, 0.05], ["n", 980, 0.045, 0.95, 0.014, 1.2], ["s", 172, 0.06, 0.15, 0.014]], KNOB = [["n", 2900, 0.013, 0.8, 0, 1.6], ["t", 1520, 0.022, 0.07], ["s", 340, 0.03, 0.08]], GLASS = [["n", 1700, 0.03, 0.7, 0, 0.9], ["s", 320, 0.055, 0.1], ["s", 118, 0.06, 0.16, 0.006]];
const hands = {
  press: sfx.click, choose(k) { hit(k, ROCKER, 0.72, { f: 0.86 }); }, step: sfx.detent, switch: sfx.loadout,
  open(k) { hit(k, GLASS, 0.62); slide(k, 700, 1700, 0.12, 0.13, 0.01); }, close(k) { slide(k, 1600, 700, 0.08, 0.12); hit(k, GLASS, 0.55, { f: 0.84, at: 0.03 }); }, back(k) { hit(k, KNOB, 0.3); hit(k, ROCKER, 0.55, { f: 0.82, at: 0.01 }); },
  refuse(k) { hit(k, DULL, 0.6); }, roll(k) { hit(k, SOFT, 0.16, { f: 1.1 }); }, send: null /* its own prompt */,
  answer(k, e, s) { hit(k, ROCKER, 0.85, { f: e.choice === "deny" ? 0.78 : 0.95 }); sfx["gate.answer"](k, e, s); }, stop(k, e, s) { hit(k, ROCKER, 0.88, { f: 0.72 }); sfx.interrupt(k, e, s); }, // the key and the voice that was there before start together and are heard as one
};
export const score = withHands({
  bpm: 108, level: -5.5, setup, levels: LEVELS,
  // Big moments may break in half way through a bar; the finale waits for a whole bar of build-up.
  enter: { triumph: { grid: 8, lead: 3 }, peril: { grid: 8, lead: 4 }, rest: { grid: 8, lead: 3 }, battle: { grid: 8, lead: 6 }, finale: { grid: 16, lead: 10 } },
  gaps: { "spell.start": 0, "spell.end": 0, key: 0.028, click: 0.03, detent: 0.022, tool: 0.14, scry: 0.3, diff: 0.2, "tool.end": 0.35, "tool.error": 0.15, "minion.update": 1.2, memory: 3, "rival.pop": 0.8, "truck.hit": 0.2, firework: 0.1, retry: 1, "minion.start": 0.12, "minion.end": 0.12, tasks: 0.1, notice: 0.5 },
  tick(kit, t, band) {
    const p = parts(kit, band, t); if (t.fresh) approach(kit, p, t, band);
    if (t.next === "finale" && t.togo <= 12) { if (t.togo > 6 ? t.togo % 2 === 0 : t.togo > 1) p.hit("snare", 0.62 - t.togo * 0.035); if (t.togo <= 3) return; }
    band.since = (band.since ?? -1) + 1; ACTS[t.act](kit, p, t, band);
  },
  sfx, ambience,
}, hands, {});
