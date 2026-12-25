// Notes and chords as text, and the rules that turn chord names into voices. Nothing here makes a sound.
//   line("f#5:6 e5:2 d5:4 a5:4 | e5:10 c#5:2 -:4")   note:length in sixteenths, "-" is a rest, "_" holds the note before it, "|" ends a bar of 16.
//   chords("Gmaj9 | Em9 A7sus")                      one or more chords a bar, of equal length.
const PC = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }, bend = { "#": 1, b: -1 };
export const midi = (s) => { const m = /^([a-g])([#b]?)(\d)$/.exec(s); if (!m) throw new Error(`no such note: ${s}`); return 12 * (+m[3] + 1) + PC[m[1]] + (bend[m[2]] ?? 0); };
export function line(text) {
  const out = []; let bar = 0;
  for (const part of text.split("|")) {
    let at = 0;
    for (const token of part.trim().split(/\s+/)) {
      const [name, len] = token.split(":"), l = +len; if (!(l > 0)) throw new Error(`no length: ${token}`);
      if (name === "_") out.at(-1).len += l; else if (name !== "-") out.push({ n: midi(name), at: bar * 16 + at, len: l }); at += l;
    }
    if (at !== 16) throw new Error(`bar ${bar + 1} has ${at} sixteenths: ${part}`); bar++;
  }
  return Object.assign(out, { bars: bar });
}
// Tones above the root: the third (or what stands for it), the fifth, the seventh or sixth, then the colours.
const KIND = { "": [4, 7], m: [3, 7], maj7: [4, 7, 11], maj9: [4, 7, 11, 14], m7: [3, 7, 10], m9: [3, 7, 10, 14], 7: [4, 7, 10], 9: [4, 7, 10, 14], 13: [4, 7, 10, 14, 21], "7sus": [5, 7, 10], "9sus": [5, 7, 10, 14], 6: [4, 7, 9], "6/9": [4, 7, 9, 14], m6: [3, 7, 9], add9: [4, 7, 14], m7b5: [3, 6, 10], "7b9": [4, 7, 10, 13], sus: [5, 7] };
export function chord(name) {
  const m = /^([A-G])([#b]?)(.*?)(?:\/([A-G])([#b]?))?$/.exec(name), kind = m && KIND[m[3]]; if (!kind) throw new Error(`no such chord: ${name}`);
  const root = (PC[m[1].toLowerCase()] + (bend[m[2]] ?? 0) + 12) % 12, bass = m[4] ? (PC[m[4].toLowerCase()] + (bend[m[5]] ?? 0) + 12) % 12 : root;
  return { name, root, bass, tones: [root, ...kind.map((k) => (root + k) % 12)], must: [(root + kind[0]) % 12, ...(kind.length > 2 ? [(root + kind[2]) % 12] : [])], fifth: (root + kind[1]) % 12 };
}
export const chords = (text) => text.split("|").flatMap((bar, i) => { const list = bar.trim().split(/\s+/); return list.map((name, k) => ({ ...chord(name), at: i * 16 + (k * 16) / list.length, len: 16 / list.length })); });
export const at = (list, step) => { let c = list[0]; for (const x of list) if (x.at <= step + 1e-6) c = x; return c; };
/** What the players who go along may use of a chord. Two of its tones that lie a semitone apart would rub in the middle of the sound, so only one of them
 *  stays (the root is in the bass anyway), and nothing may sit a semitone or a ninth below a note that somebody sings. `sung` is a list of pitches. */
export function ground(c, sung = []) {
  const kind = c.tones.map((p) => (p - c.root + 12) % 12), out = c.tones.filter((p, i) => !((kind[i] === 0 && kind.includes(11)) || kind[i] === 1 || (kind[i] === 2 && kind.includes(3)) || (kind[i] === 9 && kind.includes(10))));
  const rubs = (n) => sung.some((m) => m - n === 1 || m - n === 13 || n - m === 1 || n - m === 13), heavy = out.filter((p) => sung.some((m) => (m - p + 120) % 12 === 1)); let tones = out.filter((p) => !heavy.includes(p)); if (tones.length < 3 || heavy.length) tones = [...new Set([...tones, ...c.tones.filter((p) => !heavy.includes(p) && sung.some((m) => m % 12 === p))])];
  return { ...c, tones, must: c.must.filter((p) => tones.includes(p)), ban: rubs };
}
/** The highest or lowest pitch of class `pc` at or below / above a limit. */
export const over = (pc, low) => low + ((((pc - low) % 12) + 12) % 12), under = (pc, high) => high - ((((high - pc) % 12) + 12) % 12);

/** The best way for `count` voices through the chords: small steps, the telling tones always there, no parallel fifths or octaves, and never above `top(chord)`. */
export function voices(list, { low = 53, high = 74, count = 4, top = () => high, bass = null } = {}) {
  const forms = list.map((c) => {
    const lid = Math.max(low + 12, Math.min(high, top(c))), pitches = []; for (let n = low; n <= lid; n++) if (c.tones.includes(n % 12) && !c.ban?.(n)) pitches.push(n);
    const out = [], build = (from, v) => { if (v.length === count) { const pcs = new Set(v.map((n) => n % 12)); if (!c.must.every((p) => pcs.has(p))) return; let cost = 0; for (let i = 1; i < v.length; i++) { const d = v[i] - v[i - 1]; if (d === 1) cost += 7; else if (d === 2) cost += i === 1 && v[0] < 57 ? 5 : 1.4; else if (d > 9) cost += (d - 9) * 1.5; } cost += (count - pcs.size) * 5 + (pcs.has(c.root) ? 0 : 0.6) + Math.abs((v[0] + v.at(-1)) / 2 - (low + high) / 2) * 0.25; out.push({ v, cost }); return; } for (let i = from; i < pitches.length; i++) build(i + 1, [...v, pitches[i]]); };
    build(0, []); return out.length ? out : [{ v: pitches.slice(-count), cost: 50 }];
  });
  const move = (a, b, i) => { let c = 0; const lines = bass ? [[bass[i - 1], bass[i]]] : []; for (let k = 0; k < count; k++) { const d = Math.abs(a[k] - b[k]); c += d + (d > 4 ? (d - 4) * 2 : 0) + (k === count - 1 ? d * 0.4 : 0); lines.push([a[k], b[k]]); } for (let x = 0; x < lines.length; x++) for (let y = x + 1; y < lines.length; y++) { const p = lines[y][0] - lines[x][0], q = lines[y][1] - lines[x][1], going = (lines[x][1] - lines[x][0]) * (lines[y][1] - lines[y][0]) > 0; if (going && p % 12 === q % 12 && (p % 12 === 0 || p % 12 === 7)) c += 14; } return c; };
  let best = forms[0].map((f) => ({ sum: f.cost, path: [f.v] }));
  for (let i = 1; i < forms.length; i++) best = forms[i].map((f) => { let win = null; for (const b of best) { const s = b.sum + move(b.path.at(-1), f.v, i); if (!win || s < win.s) win = { s, b }; } return { sum: win.s + f.cost, path: [...win.b.path, f.v] }; });
  return best.reduce((a, b) => (b.sum < a.sum ? b : a)).path;
}
