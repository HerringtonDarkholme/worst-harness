// Who plays what. A song (songs.js) and a setting (below) become the notes of one section, with the small unevenness of people playing.
//   play(song, setting, {rand, beat}) returns { bars, notes: [{i, n, at, len, v}], lines: [{i, notes | lines, at, sec, v}] }, times in seconds from its first bar.
// A setting names the player of the tune and of the second voice, and the way piano, guitar, harp, strings, bass and brushes go along.
import { at as chordAt, ground, over, voices } from "./notation.js";
const HELD = new Set(["flute", "clarinet", "violins"]);

// Ways to break a chord. Digits are its tones from the bass upwards, "." waits, "-" rests: one sign for each eighth, or for each sixteenth in the guitar's.
const PIANO = {
  flow: ["0.1.2.3.4.3.2.3.", "0.1.2.3.4...3.2.", "0.1.3.2.4.3.2.1.", "0.1.2.4.3.2.3.1."],
  wide: ["0.1.2.3.4.5.4.3.", "0.1.2.4.5.4.3.2.", "0.1.3.4.5...4.3."],
  still: ["0...1...3...2...", "0...2...3.......", "0...1...2...4...", "0.....1.3......."],
  slow: ["0.......2.......", "0...1...3.......", "0.....2...3.....", "0...2.......3..."],
  walk: ["0...2...1...3...", "0...3...1...2...", "0...2...1...4..."],
};
const GUITAR = { // "b" the thumb on the bass, "f" the thumb on the fifth, digits the fingers, "x" three fingers together
  lean: ["b..x..x.f..x..x.", "b..x..x.f.x...x.", "b.x...x.f..x..1.", "b..x..2.f.x..x.."],
  pick: ["b.1.2.1.f.1.3.1.", "b.2.1.3.f.2.1.2.", "b.1.3.2.f.1.2.3."],
  roll: ["b..1..2.3..2..1.", "b..2..1.3...2.1.", "b..1..3.2..1..2."],
  hint: ["b.......x.......", "b.....x.........", "b...1...2...3..."],
  beat: ["b...f...b...f...", "b...f...1...f...", "b...f...b...2..."],
};
const BASS = { long: ["0.............5."], step: ["0.....0.5.......", "0.....5.8.....5.", "0.......5.....0."], walk: ["0.......5......."], lean: ["0.....0...5.0...", "0.....5...8...5.", "0..0....5.....0."] };
// foot, tap, drawn brush, shaker, stick
const BRUSH = {
  soft: { 0: ["x.........x.....", "x..............."], 1: ["....x.......x...", "....x.......x..o"], 2: ["........x......."], 3: ["o.x.o.x.o.x.o.x."] },
  light: { 3: ["xoxoxoxoxoxoxoxo", "x.xox.xox.xox.xo"], 4: ["......x.....x...", "...x......x.....", "................"], 0: ["x.......o......."] },
  full: { 0: ["x.....x...x.....", "x.........x.....", "x..o......x..o.."], 1: ["....x.......x...", "....x..o....x...", "....x.......x.oo"], 2: ["x.......x......."], 3: ["o.xoo.xoo.xoo.xo"] },
  shake: { 3: ["o.x.o.x.o.x.o.xo", "o.x.o.xoo.x.o.x."] },
};

/** The tones of a chord from the bass upwards, wide below and close above, never higher than `lid`. */
const spread = (c, lid, base = 38) => { const low = over(c.bass, base), out = [low], five = [c.fifth, c.root].find((p) => p !== c.bass) ?? c.fifth; let n = over(five, low + 5); if (n - low > 12) n -= 12; if (n - low >= 5) out.push(n); const rest = c.tones; for (let guard = 0; guard < 24 && out.length < 7; guard++) { const from = out.at(-1) + (out.at(-1) < 52 ? 4 : 3), next = Math.min(...rest.map((p) => { let x = over(p, from); while (c.ban(x)) x += 12; return x; })); if (next > lid) break; out.push(next); } return out; };

export function play(song, setting, { rand, beat }) {
  const { tune, tuneUp = 0, tuneV = 0.62, double, second, secondUp = 0, secondV = 0.36, piano, pianoV = 0.36, guitar, guitarV = 0.42, harp, bells, pad, padV = 0.42, bass, bassV = 0.55, brush, brushV = 1, breath = 1, from = 0, close = 0 } = setting;
  const lead = [tune].flat()[0], { bars, chords } = song, notes = [], lines = [], pick = (list) => list[Math.floor(rand() * list.length)], jitter = (ms) => ((rand() + rand() + rand()) / 1.5 - 1) * ms / 1000;
  // Time bends a little: phrases of four bars take a breath at their end, the last bar of a section more.
  const lag = (s) => { const four = s % 64, end = s >= bars * 16 - 12 ? 1.6 : 1, x = Math.max(0, (four - 54) / 10), y = Math.max(0, 1 - four / 8); return breath * 0.030 * (x * x * end + (s >= 8 ? y * y : 0)); }, close_ = (s) => close * Math.max(0, (s - (bars - 2) * 16) / 32) ** 2;
  const time = (s) => s * beat + lag(s) + close_(s), arch = (s) => 0.88 + 0.16 * Math.sin((Math.PI * ((s % 128) + 8)) / 140) + (s % 16 === 0 ? 0.03 : 0);
  const add = (i, n, s, len, v, ms = 7, later = 0) => notes.push({ i, n, at: Math.max(0, time(s) + later + jitter(ms)), len: Math.max(0.05, time(s + len) - time(s)), v: Math.max(0.04, Math.min(1, v * arch(s) * (0.93 + rand() * 0.14))) });
  const melody = tune ? song.tune.map((x) => ({ ...x, n: x.n + tuneUp })) : [], highest = (a, b) => song.tune.reduce((m, x) => (x.at < b && x.at + x.len > a ? Math.min(m, x.n) : m), 99);
  const under_ = (c) => { const m = highest(c.at, c.at + c.len); return Math.min(74, (m === 99 ? 76 : m) - (tuneUp < 0 ? 0 : 1)); };

  // ---- the tune: long and high notes carry, short ones pass; the end of a phrase softens
  const sing = (list, i, v, ms) => {
    const mean = list.reduce((s, x) => s + x.n, 0) / (list.length || 1), told = list.map((x, k) => { const next = list[k + 1], last = !next || next.at - (x.at + x.len) >= 2; return { ...x, last, v: v * (0.9 + clamp((x.n - mean) * 0.014, -0.12, 0.14) + Math.min(0.08, x.len * 0.008) - (x.len <= 2 ? 0.08 : 0) - (last ? 0.07 : 0)) }; });
    if (!HELD.has(i)) { for (const x of told) add(i, x.n, x.at, i === "piano" ? x.len + 0.6 : x.len, x.v, ms, 0.004); return; }
    let group = []; const close = () => { if (!group.length) return; const a = Math.max(0, time(group[0].at) - 0.06), end = group.at(-1); lines.push({ i, at: a, sec: time(end.at + end.len) - a + 0.6, notes: group.map((x) => ({ n: x.n, at: time(x.at) - a + jitter(9), len: (time(x.at + x.len) - time(x.at)) * (x.last ? (setting.room ? 0.84 : 0.9) : 1), v: Math.min(1, x.v * arch(x.at)) })) }); group = []; };
    for (const x of told) { group.push(x); if (x.last) close(); } close();
  };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), part = (list) => list.filter((x) => x.at >= from * 16);
  if (tune) for (const [k, name] of [tune].flat().entries()) sing(part(melody), name, k ? setting.shadow ?? tuneV * 0.55 : tuneV, 9);
  if (double) { const { by, up = 12, v = 0.2, long = 4 } = double; sing(part(melody).filter((x) => x.len >= long || x.at % 8 === 0).map((x) => ({ ...x, n: x.n + up })), by, v, 8); }
  if (second && song.second) sing(part(song.second).map((x) => ({ ...x, n: x.n + secondUp })), second, secondV, 9);
  const sung = [...melody, ...(second && song.second ? song.second.map((x) => ({ ...x, n: x.n + secondUp })) : [])], soft = chords.map((c) => ground(c, sung.filter((x) => Math.min(x.at + x.len, c.at + c.len) - Math.max(x.at, c.at) >= 3).map((x) => x.n)));
  // A second hand below the tune of the piano: a third or a sixth under the notes that carry.
  if (lead === "piano" && setting.hand) for (const x of part(melody)) if (x.len >= 4 && x.at % 8 === 0) { const c = chordAt(soft, x.at), n = [4, 3, 5, 8, 9, 7].map((d) => x.n - d).find((m) => c.tones.includes(m % 12) && !c.ban(m)); if (n) add("piano", n, x.at, x.len, tuneV * 0.5, 6, -0.003); }

  // ---- what goes along. With `room`, everybody waits a little at the end of eight bars, so that the next phrase can begin.
  const air = (p, c) => { if (!setting.room || (c.at + c.len) % 128 || bars < 8) return p; const keep = 10 - (c.at % 16); return [...p].map((x, i) => (i > keep ? "." : x)).join(""); };
  const lids = chords.map(under_), basses = chords.map((c) => over(c.bass, 38));
  soft.forEach((c, k) => {
    const lid = lids[k], tones = spread(c, Math.max(57, Math.min(69, lid - 1))), half = c.len < 16, cut = (s) => (half ? s.slice(0, c.len) : s), last = c.at + c.len >= bars * 16 && close;
    if (piano) { const p = last ? "0.1.2.3.4......." : air(cut(pick(PIANO[piano])), c); [...p].forEach((x, s) => { if (x === ".") return; const n = tones[Math.min(+x, tones.length - 1)], busy = melody.some((m) => m.at === c.at + s) && lead === "piano"; add("piano", n, c.at + s, c.len - s, pianoV * (x === "0" ? 1.05 : 0.86) * (busy ? 0.82 : 1), 8); if (x === "0" && setting.octave) add("piano", n - 12 < 26 ? n : n - 12, c.at + s, c.len - s, pianoV * 0.7, 5); }); }
    if (harp && (c.at % (harp === "each" ? 16 : 64) === 0)) { const up = []; for (let n = over(c.root, 50); n <= 88; n++) if (c.tones.includes(n % 12) && !c.ban(n)) up.push(n); up.slice(0, 9).forEach((n, j) => add("harp", n, c.at, c.len, 0.26 + j * 0.012, 5, j * 0.055)); }
  });
  if (guitar) {
    const grips = voices(soft, { low: 55, high: 72, count: 3, bass: basses, top: (c) => Math.max(64, Math.min(72, under_(c))) }); chords.forEach((c, k) => { const g = grips[k], low = over(c.bass, 40), fifth = over(c.fifth === c.bass ? c.root : c.fifth, 40), p = air(c.len < 16 ? pick(GUITAR[guitar]).slice(0, c.len) : pick(GUITAR[guitar]), c);
      [...p].forEach((x, s) => { if (x === ".") return; const off = s % 4 ? 0.9 : 1, room = [...p.slice(s + 1)].findIndex((y) => (x === "x" ? y === "x" : y === x)), len = room < 0 ? Math.min(8, c.len - s) : room + 1; if (x === "x") g.forEach((n, j) => add("guitar", n, c.at + s, Math.min(len, 5, c.len - s), guitarV * 0.72 * off, 4, j * 0.007)); else if (x === "b" || x === "f") add("guitar", x === "b" ? low : fifth, c.at + s, c.len - s, guitarV * 0.95, 6); else add("guitar", g[Math.min(+x - 1, 2)], c.at + s, Math.min(c.len - s, Math.max(4, len)), guitarV * 0.82 * off, 7); }); });
  }
  if (pad) {
    const from_ = setting.padFrom ?? 0, used = soft.filter((c) => c.at >= from_ * 16), way = voices(used, { low: 53, high: 74, count: pad === "thin" ? 3 : 4, bass: used.map((c) => over(c.bass, 38)), top: (c) => Math.max(65, Math.min(72, under_(c))) }), count = way[0].length, voicesOf = [];
    for (let v = 0; v < count; v++) { const list = []; used.forEach((c, k) => { const n = way[k][v], a = list.at(-1); if (a && a.n === n) a.end = c.at + c.len; else list.push({ n, s: c.at, end: c.at + c.len }); }); voicesOf.push(list); }
    const a0 = Math.max(0, time(used[0].at) - 0.12); lines.push({ i: "strings", at: a0, sec: time(bars * 16) - a0 + 1.1, lines: voicesOf.map((list, v) => list.map((x) => ({ n: x.n, at: time(x.s) - a0 - 0.08 + 0.08, len: time(x.end) - time(x.s), v: padV * (0.92 + (v === count - 1 ? 0.08 : 0)) * arch(x.s) }))) });
  }
  if (bass) chords.forEach((c) => { const low = over(c.bass, 31), p = pick(BASS[bass]); [...p.slice(0, c.len)].forEach((x, s) => { if (x === ".") return; const n = x === "0" ? low : x === "8" ? low + 12 : over(c.fifth, low), rest = p.slice(s + 1).search(/\d/); if (x !== "0" && n === low) return; add("bass", n > 50 ? n - 12 : n, c.at + s, rest < 0 ? c.len - s : rest + 1, bassV * (s ? 0.82 : 1), 6, 0.004); }); });
  if (brush) for (let b = 0; b < bars; b++) for (const [n, list] of Object.entries(BRUSH[brush])) [...pick(list)].forEach((x, s) => { if (x === "." || (setting.room && b % 8 === 7 && s > 11 && n !== "1") || (b * 16 < (setting.brushFrom ?? 0) * 16)) return; add("drum", +n, b * 16 + s, 1, brushV * (x === "x" ? 0.5 : 0.27) * [0.62, 1, 0.24, 0.44, 0.34][n], 5, s % 2 ? beat * 0.13 : 0); }); // the second sixteenth comes a little late: it swings
  if (bells) for (const c of chords) if (rand() < bells) { const n = over(c.tones[c.tones.length - 1], 84), s = c.at + pick([4, 6, 10, 12]); if (s < c.at + c.len) add("glock", n, s, 6, 0.15, 10); }
  notes.sort((a, b) => a.at - b.at); lines.sort((a, b) => a.at - b.at);
  return { bars, notes, lines };
}
