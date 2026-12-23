// The players, computed. Every instrument is worked out sample by sample into a buffer, so that playing it later costs next to nothing.
// Each function here is a generator: it stops for breath every fraction of a millisecond, and the caller decides when to go on (see desk.js).
//   NOTE[name](n, rand)            one note that rings out: {rate, ch: [left, right]}. Neighbours share a buffer, `STEP` semitones wide.
//   LINE[name](notes, sec, rand)   a whole phrase of a player who breathes and binds: notes = [{n, at, len, v}] in seconds.
// Nothing here knows about the page or the browser. Recorded samples would replace this file and nothing else.
export const RATE = 32000;
const TAU = Math.PI * 2, hz = (n) => 440 * 2 ** ((n - 69) / 12), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const SINE = new Float32Array(4097); for (let i = 0; i <= 4096; i++) SINE[i] = Math.sin((i / 4096) * TAU);
const fade = (ch, sec = 0.25) => { for (const d of ch) { const n = Math.min(d.length, Math.floor(sec * RATE)); for (let i = 0; i < n; i++) d[d.length - 1 - i] *= i / n; } };
const level = (ch, want) => { let top = 1e-9; for (const d of ch) for (let i = 0; i < d.length; i++) top = Math.max(top, Math.abs(d[i])); for (const d of ch) for (let i = 0; i < d.length; i++) d[i] *= want / top; };

// A sum of ringing parts, each a decaying sine: f, a loudness, s how fast it fades, p place, w how far its two sides differ.
function* ring(ch, parts, rise) {
  const [L, R] = ch;
  for (const { f, a, s, p = 0, w = 0, r = rise, ph = 0 } of parts) {
    if (f > RATE * 0.46) continue; const k = Math.exp(-s / RATE), c = Math.cos((TAU * f) / RATE) * k, q = Math.sin((TAU * f) / RATE) * k, n = Math.min(L.length, Math.ceil((RATE * 9.2) / s)), l = Math.cos((p + 1) * Math.PI / 4) * 1.414, g = Math.sin((p + 1) * Math.PI / 4) * 1.414, cw = Math.cos(w) * g, sw = Math.sin(w) * g, up = 1 - Math.exp(-1 / (r * RATE)); let x = a * Math.sin(ph), y = -a * Math.cos(ph), e = 0;
    for (let i = 0; i < n; i++) { const z = x * c - y * q; y = x * q + y * c; x = z; e += (1 - e) * up; L[i] += x * l * e; R[i] += (x * cw - y * sw) * e; }
    yield;
  }
}
const stereo = (sec) => [new Float32Array(Math.ceil(sec * RATE)), new Float32Array(Math.ceil(sec * RATE))];

// A piano with the lid half open and soft hammers. Stiff strings stretch the overtones; every tone has three strings, which first ring together and lose
// their strength fast, and then drift apart and sing on; the hammer knocks on the soundboard.
function* piano(n, rand) {
  const f0 = hz(n), up = (n - 60) / 12, sec = clamp(5.2 - up * 0.9, 2.4, 6.5), ch = stereo(sec), stiff = Math.max(1.1e-4, 3.4e-4 * 2 ** (up * 1.45)), parts = [], soft = 640 * 2 ** (up * 0.42), count = Math.min(42, Math.floor(9500 / f0));
  for (let k = 1; k <= count; k++) {
    const f = k * f0 * Math.sqrt(1 + stiff * k * k); if (f > 11000) break;
    const comb = 0.12 + 0.88 * Math.abs(Math.sin((Math.PI * k) / 8.4)), board = (f * f) / (f * f + 85 * 85), a = (comb * board * (0.75 + 0.5 * rand())) / (Math.sqrt(k) * (1 + (f / soft) ** 2) ** 0.92);
    const slow = 0.42 * 2 ** (up * 0.75) + 5.5e-7 * f * f * 0.55, w = (rand() - 0.5) * 1.7, p = (rand() - 0.5) * 0.7 + clamp(up * 0.1, -0.25, 0.25), late = clamp(0.0024 / k ** 0.5 - up * 0.0004, 0.0005, 0.004);
    parts.push({ f, a: a * 0.72, s: slow * (3.6 + rand()), p, w, r: late }, { f: f * (1 + (0.00012 + rand() * 0.00022)), a: a * 0.27, s: slow * (0.85 + rand() * 0.4), p: -p, w: -w, r: late, ph: rand() * 0.6 }, { f: f * (1 - (0.00010 + rand() * 0.0003)), a: a * 0.09, s: slow * (0.8 + rand() * 0.5), p: p * 0.4, w: w * 0.5, r: late, ph: rand() });
  }
  yield* ring(ch, parts, 0.002);
  let top = 0; for (let i = 0; i < 6000; i++) top = Math.max(top, Math.abs(ch[0][i])); // the knock is measured against the tone
  const knock = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => ({ f: 74 * 1.29 ** i * (0.94 + rand() * 0.12), a: top * 0.030 * (0.5 + rand()) / (1 + i * 0.16), s: 34 + i * 9, p: rand() - 0.5, w: rand() * 3, ph: rand() * 6 }));
  yield* ring(ch, knock, 0.0012);
  for (const d of ch) { let y = 0, z = 0; const cut = 0.24 + clamp(up, -1, 2) * 0.06; for (let i = 0; i < 1400; i++) { const x = (rand() * 2 - 1) * Math.exp(-i / 190) * Math.min(1, i / 24); y += cut * (x - y); z += 0.05 * (y - z); d[i] += (y - z) * top * (0.05 + clamp(up, 0, 2) * 0.03); } }
  fade(ch, 0.5); level(ch, 0.8); const seat = clamp((n - 64) * 0.014, -0.35, 0.35); ch.forEach((d, c) => { const g = Math.min(1, c ? 1 + seat : 1 - seat); if (g < 1) for (let i = 0; i < d.length; i++) d[i] *= g; }); // low notes at the left, as at the keys
  return { rate: RATE, ch };
}

// A plucked string: the wave runs round and loses its brightness, then goes through a wooden body.
const BODY = { guitar: [[101, 9, 0.42], [203, 14, 0.36], [268, 16, 0.17], [392, 20, 0.16], [545, 22, 0.12], [770, 24, 0.10], [1120, 18, 0.09], [1650, 14, 0.07], [2500, 9, 0.06]], harp: [[150, 4, 0.18], [310, 7, 0.16], [620, 9, 0.10], [1240, 9, 0.06]], bass: [[62, 5, 0.34], [104, 7, 0.40], [196, 9, 0.20], [310, 10, 0.12], [720, 8, 0.06]] };
function* pluck(n, rand, { sec, t60, where, mute, body, dry, nail, width = 0.5, soft = 2, onset = 0.0012 }) {
  // `mute` is how fast the overtones near 2500 Hz fade. A high string runs round more often, so it must lose less each time.
  const f0 = hz(n), dull = 0.5 - Math.sqrt(Math.max(0, 0.25 - Math.min(0.249, (mute * 8.3) / f0))), size = Math.ceil(sec * RATE), mono = new Float32Array(size);
  for (const [cents, share, life] of [[0.35, 0.68, 1], [-0.5, 0.42, 0.55]]) {
    const period = RATE / (f0 * 2 ** (cents / 1200)) - dull, whole = Math.floor(period - 0.3), part = period - whole, ap = (1 - part) / (1 + part), wave = new Float32Array(whole + 2), loss = 10 ** (-3 / (f0 * t60 * life));
    // The shape of a string that is held at `where` and let go, a little rounded by the fingertip, with a trace of skin.
    for (let i = 0; i < whole; i++) { const x = i / whole; wave[i] = (x < where ? 1 - where : -where) + (rand() - 0.5) * nail; } let mean = 0; for (let k = 0; k < soft; k++) for (let i = 1, last = wave[0]; i < whole; i++) { last += 0.42 * (wave[i] - last); wave[i] = last; } for (let i = 0; i < whole; i++) mean += wave[i] / whole; for (let i = 0; i < whole; i++) wave[i] -= mean;
    let at = 0, before = 0, xs = 0, ys = 0; for (let i = 0; i < size; i++) { const v = wave[at], low = ((1 - dull) * v + dull * before) * loss; before = v; const y = ap * (low - ys) + xs; xs = low; ys = y; wave[at] = y; if (++at >= whole) at = 0; mono[i] += v * share; if ((i & 16383) === 0) yield; }
  }
  const ch = Array.from({ length: width > 0.2 ? 2 : 1 }, () => new Float32Array(size));
  for (let c = 0; c < ch.length; c++) { const out = ch[c]; for (let i = 0; i < size; i++) out[i] = mono[i] * dry; for (const [f, q, g] of body) { const w = (TAU * f * (1 + (rand() - 0.5) * 0.05 * width)) / RATE, alpha = Math.sin(w) / (2 * q * 0.55), a0 = 1 + alpha, b = alpha / a0, a1 = (-2 * Math.cos(w)) / a0, a2 = (1 - alpha) / a0, k = g * 5 * (1 + (rand() - 0.5) * width) * (c && rand() < width * 0.4 ? -1 : 1); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < size; i++) { const x = mono[i], y = b * (x - x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; out[i] += y * k; } yield; } }
  for (const d of ch) for (let i = 0; i < onset * RATE; i++) d[i] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / (onset * RATE)); // skin lets go of a string, it does not snap
  fade(ch, 0.4); level(ch, 0.8); return { rate: RATE, ch };
}
const up = (n) => (n - 60) / 12;
const guitar = (n, rand) => pluck(n, rand, { sec: clamp(3.4 - up(n) * 0.8, 1.8, 4), t60: clamp(4.6 * 2 ** (-up(n) * 0.65), 1.5, 7), where: 0.21, mute: 6 + 3 * Math.max(0, up(n)), body: BODY.guitar, dry: 0.5, nail: 0.10, soft: 2 });
const harp = (n, rand) => pluck(n, rand, { sec: clamp(4 - up(n) * 0.7, 2, 4.6), t60: clamp(5 * 2 ** (-up(n) * 0.6), 1.6, 8), where: 0.42, mute: 4.5 + 2 * Math.max(0, up(n)), body: BODY.harp, dry: 0.8, nail: 0.04, soft: 3, width: 0.9 });
const bass = (n, rand) => pluck(n, rand, { sec: 2.6, t60: clamp(3.2 * 2 ** (-(n - 40) / 20), 1.6, 4.5), where: 0.30, mute: 30, body: BODY.bass, dry: 0.6, nail: 0.05, soft: 7, width: 0.12, onset: 0.006 });

// Struck and plucked metal: the overtones of a free bar, and those of a comb held at one end.
function* metal(n, rand, sec, table, tick) { const f0 = hz(n), ch = stereo(sec), slow = 2 ** (up(n) * 0.5 - 1); yield* ring(ch, table.flatMap(([m, a, s]) => [{ f: f0 * m, a, s: s * slow, p: (rand() - 0.5) * 0.6, w: rand() - 0.5 }, { f: f0 * m * 1.0006, a: a * 0.35, s: s * slow * 0.8, p: (rand() - 0.5) * 0.8, w: rand() - 0.5 }]), 0.0005); for (const d of ch) { let y = 0; for (let i = 0; i < 700; i++) { const x = (rand() * 2 - 1) * Math.exp(-i / 90); y += 0.35 * (x - y); d[i] += y * tick; } } fade(ch, 0.4); level(ch, 0.8); return { rate: RATE, ch }; }
const glock = (n, rand) => metal(n, rand, 2.8, [[1, 1, 1.5], [2.756, 0.20, 4.5], [5.404, 0.07, 12], [8.93, 0.02, 30]], 0.06);
const box = (n, rand) => metal(n, rand, 3.2, [[1, 1, 1.3], [2.003, 0.10, 2.4], [3.01, 0.05, 4], [6.267, 0.16, 9], [17.55, 0.03, 40]], 0.10);

// Brushes and small things to shake. The "note" picks the thing.
const hit = (sec, make) => function* (n, rand) { const ch = stereo(sec); for (const d of ch) { const f = make(rand); for (let i = 0; i < d.length; i++) d[i] = f(i / RATE, i); yield; } fade(ch, 0.02); level(ch, 0.8); return { rate: RATE, ch }; };
const DRUM = [
  hit(0.4, () => { let p = 0; return (t) => { p += (TAU * (52 + 44 * Math.exp(-t * 38))) / RATE; return Math.sin(p) * Math.exp(-t * 14) * Math.min(1, t * 700); }; }), // 0 soft foot drum
  hit(0.3, (rand) => { let a = 0, b = 0; return (t) => { const x = rand() * 2 - 1; a += 0.62 * (x - a); b += 0.16 * (a - b); return (a - b) * (Math.exp(-t * 26) + 0.35 * Math.exp(-t * 11)) * Math.min(1, t * 260) + Math.sin(t * TAU * 188) * Math.exp(-t * 32) * 0.22; }; }), // 1 brush tap
  hit(0.55, (rand) => { let a = 0, b = 0; return (t) => { const x = rand() * 2 - 1; a += 0.5 * (x - a); b += 0.2 * (a - b); return (a - b) * Math.sin(Math.min(1, t / 0.5) * Math.PI) ** 1.5; }; }), // 2 brush drawn round
  hit(0.13, (rand) => { let a = 0, b = 0; return (t) => { const x = rand() * 2 - 1; a += 0.9 * (x - a); b += 0.45 * (a - b); return (a - b) * Math.min(1, t / 0.022) ** 2 * Math.exp(-Math.max(0, t - 0.022) * 52); }; }), // 3 shaker
  hit(0.12, () => (t) => (Math.sin(t * TAU * 1720) * 0.6 + Math.sin(t * TAU * 2610) * 0.3) * Math.exp(-t * 62) * Math.min(1, t * 2500)), // 4 stick on the rim
];
export const NOTE = { piano, guitar, harp, bass, glock, box, drum: (n, rand) => DRUM[n](n, rand) };
export const STEP = { piano: 2, guitar: 2, harp: 3, bass: 1, glock: 2, box: 2, drum: 1 };

// ---------------------------------------------------------------- players who hold their notes
// The course of one line, 500 times a second: pitch, loudness and how new the note is. Notes that touch are bound: the pitch slides and the breath goes on.
const SLOW = 64, CHUNK = 1 << 16;
function course(notes, frames, rand, { slide, rise, fall, vib, depth, wait, dip, scoop = 0, wander = 3, tight = 0 }) {
  const pitch = new Float32Array(frames), loud = new Float32Array(frames), fresh = new Float32Array(frames), dt = SLOW / RATE; let phase = rand() * TAU, drift = 0, aim = 0, speed = vib * (0.95 + rand() * 0.1);
  const list = notes.map((x) => ({ ...x, at: x.at + (rand() - 0.5) * tight })); let k = -1, p = list[0]?.n ?? 60, a = 0;
  for (let i = 0; i < frames; i++) {
    const t = i * dt; while (k + 1 < list.length && t >= list[k + 1].at) { k++; const b = list[k - 1]; list[k].bound = !!b && b.at + b.len > list[k].at - 0.05; if (!list[k].bound) p = list[k].n - scoop; }
    if (i % 40 === 0) aim = (rand() - 0.5) * 2 * wander; drift += (aim - drift) * 0.02; speed += (vib * (0.92 + rand() * 0.16) - speed) * 0.002; phase += TAU * speed * dt;
    if (k < 0) { pitch[i] = p; continue; } const x = list[k], age = t - x.at, left = x.at + x.len - t; p += (x.n - p) * (1 - Math.exp(-dt / (x.bound ? slide : slide * 1.6)));
    const next = list[k + 1], on = left > 0 || (next && next.at - (x.at + x.len) < 0.05), swell = 0.86 + 0.14 * Math.sin(Math.PI * clamp(age / Math.max(0.3, x.len), 0, 1)), want = on ? x.v * swell * (x.bound ? 1 - dip * Math.exp(-age / 0.05) : 1) : 0; a += (want - a) * (1 - Math.exp(-dt / (on ? rise : fall)));
    const v = clamp((age - wait) / 0.45, 0, 1); pitch[i] = p + (Math.sin(phase) * depth * v + drift) / 100; loud[i] = a * (1 + (Math.sin(phase + 0.5) * depth * v) / 160); fresh[i] = x.bound ? 0.25 * Math.exp(-age / 0.04) : Math.exp(-age / 0.045);
  }
  return { pitch, loud, fresh };
}
// Overtones from a table; brighter when louder. `air` is the breath.
function* wind(notes, sec, rand, { parts, bright, air, ...way }) {
  const size = Math.ceil(sec * RATE), frames = Math.ceil(size / SLOW) + 2, { pitch, loud, fresh } = course(notes, frames, rand, way), out = new Float32Array(size), side = new Float32Array(size); let ph = 0, y1 = 0, y2 = 0, w1 = 0, hiss = 0; yield;
  for (let j = 0; j * SLOW < size; j++) {
    const f = hz(pitch[j]), f1 = hz(pitch[j + 1]), a = loud[j], a1 = loud[j + 1]; if (a < 1e-5 && a1 < 1e-5) { y1 = y2 = 0; continue; }
    const from = j * SLOW, n = Math.min(SLOW, size - from), amps = parts.map((g, k) => ((k + 1) * f < RATE * 0.42 ? g * a ** (1 + k * bright) * (1 + fresh[j] * (k ? 0.25 : -0.12)) : 0)), high = parts.length, r = 0.985, c = 2 * r * Math.cos((TAU * f) / RATE), blow = air * (0.35 + 0.65 * Math.sqrt(a)) * (a > 1e-4 ? 1 : 0) * Math.min(1, a * 6);
    for (let i = 0; i < n; i++) {
      const m = i / n, amp = (a + (a1 - a) * m) / Math.max(a, 1e-5); ph += (f + (f1 - f) * m) / RATE; if (ph >= 1) ph -= 1; let v = 0; for (let k = 0; k < high; k++) if (amps[k]) { const q = ph * (k + 1), z = (q - Math.floor(q)) * 4096, at = z | 0; v += (SINE[at] + (SINE[at + 1] - SINE[at]) * (z - at)) * amps[k]; }
      const x = rand() * 2 - 1, y = x * 0.02 + c * y1 - r * r * y2; y2 = y1; y1 = y; hiss += 0.34 * (x - hiss); const breath = (y * 0.55 + (hiss - w1) * (0.10 + 0.9 * fresh[j])) * blow; w1 += 0.09 * (hiss - w1); v = v * Math.min(amp, 4) + breath; out[from + i] = v; side[from + i] = breath;
    }
    if ((j & 255) === 0) yield;
  }
  return { rate: RATE, ch: [out], };
}
const flute = (notes, sec, rand) => wind(notes, sec, rand, { parts: [1, 0.34, 0.15, 0.05, 0.022, 0.008], bright: 0.35, air: 0.11, slide: 0.016, rise: 0.045, fall: 0.07, vib: 5.0, depth: 11, wait: 0.22, dip: 0.30, scoop: 0.22, tight: 0.012 });
const clarinet = (notes, sec, rand) => wind(notes, sec, rand, { parts: [1, 0.035, 0.46, 0.05, 0.21, 0.06, 0.10, 0.045, 0.05, 0.02, 0.02], bright: 0.22, air: 0.035, slide: 0.012, rise: 0.038, fall: 0.06, vib: 4.6, depth: 3.5, wait: 0.4, dip: 0.22, scoop: 0.12, tight: 0.012 });

// One bowed wave: a saw whose overtones stop below the limit. One table for each half octave.
const SAWS = new Map(); const saw = (n) => { const key = Math.round(n / 6); if (!SAWS.has(key)) { const d = new Float32Array(2049), most = Math.floor(9000 / hz(key * 6 + 4)); for (let k = 1; k <= most; k++) { const g = (1 / k) * Math.exp(-(((k * hz(key * 6)) / 5200) ** 2)) * (k === 1 ? 0.8 : 1); for (let i = 0; i <= 2048; i++) d[i] += g * SINE[((i * k) % 2048) * 2]; } SAWS.set(key, d); } return SAWS.get(key); };
// Several players who never agree quite, each with a hand, a bow and a chair of their own, in front of a wooden body.
const VIOLIN = [[285, 5, 0.9], [470, 6, 0.8], [700, 5, 0.35], [1050, 5, 0.45], [2300, 2.2, 0.55]];
function* bowed(lines, sec, rand, { desks, width, dark, way }) {
  const size = Math.ceil(sec * RATE), frames = Math.ceil(size / SLOW) + 2, mix = [new Float32Array(size), new Float32Array(size)];
  for (let v = 0; v < lines.length; v++) for (let d = 0; d < desks; d++) {
    const { pitch, loud } = course(lines[v], frames, rand, way), place = clamp(((d + 0.5) / desks - 0.5) * 2 * width + (rand() - 0.5) * 0.2, -1, 1), l = Math.cos((place + 1) * Math.PI / 4), r = Math.sin((place + 1) * Math.PI / 4), out = (rand() - 0.5) * 9; let ph = rand(), bow = 0; const [L, R] = mix; yield;
    for (let j = 0; j * SLOW < size; j++) {
      const a = loud[j], a1 = loud[j + 1]; if (a < 1e-5 && a1 < 1e-5) continue; const p = pitch[j] + out / 100, table = saw(p), step = hz(p) / RATE, from = j * SLOW, n = Math.min(SLOW, size - from), da = (a1 - a) / SLOW; let g = a * (1 + (rand() - 0.5) * 0.05);
      for (let i = 0; i < n; i++) { ph += step; if (ph >= 1) ph -= 1; const z = ph * 2048, q = z | 0; bow += 0.3 * (rand() - 0.5 - bow); const s = (table[q] + (table[q + 1] - table[q]) * (z - q) + bow * 0.16) * g; g += da; L[from + i] += s * l; R[from + i] += s * r; }
      if ((j & 1023) === 0) yield;
    }
  }
  for (const m of mix) {
    const dry = new Float32Array(m); for (let i = 0; i < size; i++) m[i] *= 0.42;
    for (const [f, q, g] of VIOLIN) { const w = (TAU * f) / RATE, alpha = Math.sin(w) / (2 * q * 0.5), a0 = 1 + alpha, b = alpha / a0, a1 = (-2 * Math.cos(w)) / a0, a2 = (1 - alpha) / a0; let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let from = 0; from < size; from += CHUNK) { for (let i = from, end = Math.min(size, from + CHUNK); i < end; i++) { const x = dry[i], y = b * (x - x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; m[i] += y * g; } yield; } }
    let a = 0, b = 0, c = 0; const k = 1 - Math.exp((-TAU * dark) / RATE); for (let from = 0; from < size; from += CHUNK) { for (let i = from, end = Math.min(size, from + CHUNK); i < end; i++) { a += k * (m[i] - a); b += k * (a - b); c += 0.012 * (b - c); m[i] = b - c * 0.8; } yield; }
  }
  return { rate: RATE, ch: mix };
}
const violins = (notes, sec, rand) => bowed([notes], sec, rand, { desks: 8, width: 0.75, dark: 4300, way: { slide: 0.028, rise: 0.10, fall: 0.16, vib: 5.5, depth: 15, wait: 0.12, dip: 0.28, wander: 4, tight: 0.035 } });
/** The soft ground of strings: all voices of a chord progression at once. Give it a list of lines. */
const strings = (lines, sec, rand) => bowed(lines, sec, rand, { desks: 4, width: 0.95, dark: 2300, way: { slide: 0.05, rise: 0.32, fall: 0.42, vib: 5.0, depth: 10, wait: 0.2, dip: 0.12, wander: 4, tight: 0.09 } });
export const LINE = { flute, clarinet, violins, strings };
