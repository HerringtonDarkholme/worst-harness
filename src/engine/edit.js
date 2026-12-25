// Editing a line of text the way Claude Code's prompt does it. Pure functions, so that they can be tested without a page.
// A text is { text, from, to, at }: from..to is what is selected and `at` the end of it that moves; without a selection all three are equal.
import { columns, mayBreak, plain } from "./script.js";
const LETTER = /[\p{L}\p{N}\p{M}]/u, DENSE = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u; // DENSE: scripts written without spaces between words
const seg = new Intl.Segmenter(undefined, { granularity: "word" }), char = new Intl.Segmenter(undefined, { granularity: "grapheme" });

export const caret = (text, at) => ({ text, from: at, to: at, at });
// Runs of letters and digits, as [start, end]. A run without spaces inside, such as Chinese, is cut into its words.
const words = (text) => {
  const out = []; for (const m of text.matchAll(/[\p{L}\p{N}\p{M}]+/gu)) if (DENSE.test(m[0])) for (const s of seg.segment(m[0])) out.push([m.index + s.index, m.index + s.index + s.segment.length]); else out.push([m.index, m.index + m[0].length]); return out;
};
export const wordLeft = (text, at) => words(text).findLast(([a]) => a < at)?.[0] ?? 0;
export const wordRight = (text, at) => words(text).find(([, b]) => b > at)?.[1] ?? text.length;
export const lineStart = (text, at) => text.lastIndexOf("\n", at - 1) + 1;
export const lineEnd = (text, at) => { const i = text.indexOf("\n", at); return i < 0 ? text.length : i; };
export const charLeft = (text, at) => { let last = 0; for (const s of char.segment(text.slice(0, at))) last = s.index; return last; };
export const charRight = (text, at) => { for (const s of char.segment(text.slice(at))) return at + s.segment.length; return text.length; };
const blankLeft = (text, at) => { let i = at; while (i > 0 && /\s/.test(text[i - 1])) i--; while (i > 0 && !/\s/.test(text[i - 1])) i--; return i; };

export const MOVES = {
  lineStart: (t) => lineStart(t.text, t.at), lineEnd: (t) => lineEnd(t.text, t.at), charLeft: (t) => (t.from < t.to ? t.from : charLeft(t.text, t.at)), charRight: (t) => (t.from < t.to ? t.to : charRight(t.text, t.at)),
  wordLeft: (t) => wordLeft(t.text, t.at), wordRight: (t) => wordRight(t.text, t.at), start: () => 0, end: (t) => t.text.length,
};
// Where a deletion ends. At the end of a line the line break itself goes, so that repeating it goes on over the lines.
const CUTS = {
  toLineEnd: (t) => { const e = lineEnd(t.text, t.at); return e === t.at ? Math.min(t.text.length, e + 1) : e; }, toLineStart: (t) => { const s = lineStart(t.text, t.at); return s === t.at ? Math.max(0, s - 1) : s; },
  toBlank: (t) => blankLeft(t.text, t.at), wordLeft: (t) => wordLeft(t.text, t.at), wordRight: (t) => wordRight(t.text, t.at),
};
export const insert = (t, piece) => caret(t.text.slice(0, t.from) + piece + t.text.slice(t.to), t.from + piece.length);
export const erase = (t, side) => (t.from < t.to ? insert(t, "") : insert({ ...t, from: side < 0 ? charLeft(t.text, t.at) : t.at, to: side < 0 ? t.at : charRight(t.text, t.at) }, ""));

// What was cut, newest last. Cuts in a row grow one piece; `cycle` works only right after a paste.
export function createRing(most = 60, ring = []) {
  let going = false, pasted = null;
  return {
    get last() { return ring[ring.length - 1] ?? ""; }, get all() { return ring; },
    rest() { going = false; pasted = null; }, // any other key
    cut(t, how) { const end = t.from < t.to ? null : CUTS[how](t), a = end === null ? t.from : Math.min(end, t.at), b = end === null ? t.to : Math.max(end, t.at), piece = t.text.slice(a, b); if (!piece) return t; if (going) ring[ring.length - 1] = a < t.at ? piece + ring[ring.length - 1] : ring[ring.length - 1] + piece; else ring.push(piece); if (ring.length > most) ring.shift(); going = true; pasted = null; return caret(t.text.slice(0, a) + t.text.slice(b), a); },
    paste(t) { going = false; if (!ring.length) return t; pasted = { i: ring.length - 1, from: t.from, n: ring[ring.length - 1].length }; return insert(t, ring[ring.length - 1]); },
    cycle(t) { if (!pasted) return null; const i = (pasted.i - 1 + ring.length) % ring.length, out = insert({ ...t, from: pasted.from, to: pasted.from + pasted.n }, ring[i]); pasted = { i, from: pasted.from, n: ring[i].length }; return out; },
  };
}

// Undo, in steps of what was typed without a pause.
export function createUndo(most = 200, past = []) {
  let at = -Infinity;
  return { keep(t, now, step = false) { if ((step || now - at > 0.8) && past[past.length - 1]?.text !== t.text) { past.push(t); if (past.length > most) past.shift(); } at = step ? -Infinity : now; }, get past() { return past; }, undo(t) { let back; do back = past.pop(); while (back && back.text === t.text); at = -Infinity; return back ?? null; }, clear() { past.length = 0; } };
}

// The rows of a text in a window `cols` wide: [{ from, to }], every character in exactly one row. Wide characters take two columns, and a letter that is
// made of several characters stays whole.
export { columns };
const foldRich = (text, cols) => {
  const rows = []; let start = 0;
  for (const line of text.split("\n")) {
    const list = Array.from(char.segment(line), (s) => ({ s: s.segment, i: start + s.index, w: columns(s.segment) })); let a = 0, n = 0;
    for (let i = 0; i < list.length; i++) { const q = list[i]; if (n + q.w > cols && i > a && q.s !== " ") { let k = i; while (k > a && (list[k].s === " " || !mayBreak(list[k - 1].s, list[k].s))) k--; if (k <= a) k = i; rows.push({ from: list[a].i, to: list[k].i }); a = k; n = 0; for (let j = a; j < i; j++) n += list[j].w; } n += q.w; }
    rows.push({ from: list[a]?.i ?? start, to: start + line.length }); start += line.length + 1;
  }
  return rows;
};
export function fold(text, cols) {
  if (!plain(text)) return foldRich(text, cols);
  const rows = []; let from = 0, blank = -1, n = 0;
  for (let i = 0; i < text.length; ) {
    const c = text[i]; if (c === "\n") { rows.push({ from, to: i }); from = i + 1; blank = -1; n = 0; i++; continue; }
    if (n + 1 > cols && i > from) { if (c === " ") { blank = i; i++; n++; continue; } /* a space may hang over the edge */ const cut = blank > from ? blank + 1 : i; rows.push({ from, to: cut }); from = cut; blank = -1; n = i - cut; }
    if (c === " ") blank = i; n++; i++;
  }
  rows.push({ from, to: text.length }); return rows;
}
export const rowOf = (rows, at) => { let r = 0; for (let i = 0; i < rows.length; i++) if (rows[i].from <= at) r = i; return r; };
// One row up or down in the same column. null at the first or last row, where the key means something else.
export function rowMove(text, rows, at, by) {
  const r = rowOf(rows, at), next = rows[r + by]; if (!next) return null; const want = columns(text.slice(rows[r].from, at)); let i = next.from, n = 0; const last = rows[r + by + 1]?.from === next.to && next.to > next.from ? charLeft(text, next.to) : next.to;
  const single = plain(text); while (i < last) { const to = single ? i + 1 : charRight(text, i), w = single ? 1 : columns(text.slice(i, to)); if (n + w > want) break; n += w; i = to; } return i;
}
