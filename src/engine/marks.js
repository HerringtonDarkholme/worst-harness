// What the mouse marked, as the text it came from: the original Markdown or code, never the rows it was broken into for the picture. No drawing here.
//   places(source, pieces, markdown)   pieces: the words as they are seen, in order -> for every visible letter (blanks left out) where it stands in the source
//   original(source, at, a, b, markdown)   the source from the a-th to the b-th visible letter, with its marks closed
//   put(text)   into the clipboard, true when it is there
//   sheets   every text block of the page (text.js), for the pointer (marking.js)
export const sheets = new Set();
export const solid = (t) => t.replace(/\s+/g, "").length;

const FENCE = /^\s*(`{3,}|~{3,})/, blank = (t) => "\0".repeat(t.length);
/** The source with everything blanked that is not seen: where links lead, and the lines that open and close code. The length stays the same. */
const veil = (source) => { let open = null; return source.split("\n").map((l) => { const f = FENCE.exec(l)?.[1]; if (f && (!open || (f[0] === open[0] && f.length >= open.length && !l.trim().slice(f.length)))) { open = open ? null : f; return blank(l); } return open ? l : l.replace(/\]\((?:[^()\\]|\\.|\([^)]*\))*\)/g, (m) => `]${blank(m.slice(1))}`); }).join("\n"); };
const LETTER = /[\p{L}\p{N}]/u, bare = (gap) => !LETTER.test(gap.replace(/\0+/g, " ").replace(/(^|\n)[\s>]*\d{1,9}[.)](?=\s)/g, "$1").replace(/\[[ xX]\]/g, ""));
export function places(source, pieces, markdown = false) {
  const s = markdown ? veil(source) : source, out = []; let p = 0;
  for (const piece of pieces) for (const [word] of piece.matchAll(/\S+/g)) {
    const i = s.indexOf(word, p); if (i >= 0 && (i === p || bare(s.slice(p, i)))) { for (let k = 0; k < word.length; k++) out.push(i + k); p = i + word.length; continue; }
    for (const c of word) { const j = s.indexOf(c, p), ok = j >= 0 && bare(s.slice(p, j)); for (let k = 0; k < c.length; k++) out.push(ok ? j + k : p); if (ok) p = j + c.length; } // a letter with a stroke before it, or a mark in the middle of a word
  }
  return out;
}

const times = (t, m) => t.split(m).length - 1;
/** Marks that were cut in two: the other half is added when it stands right outside, else the lonely one goes. */
const closed = (source, i, j) => {
  let t = source.slice(i, j); const from = source.lastIndexOf("\n\n", i - 1) + 1, before = source.slice(from, i), after = source.slice(j);
  const lead = t.search(/\]\(/), first = t.indexOf("["); if (lead >= 0 && (first < 0 || first > lead)) t = /\[[*_`~]*$/.test(before) ? `[${t}` : t.replace(/\]\((?:[^()\\]|\\.|\([^)]*\))*\)?/, "");
  { const last = t.lastIndexOf("["); if (last >= 0 && !t.slice(last).includes("]")) { const rest = /^[*_`~]*\]\((?:[^()\\]|\\.|\([^)]*\))*\)/.exec(after); t = rest ? t + rest[0] : /^[^\n]*\]\(/.test(after) ? t.slice(0, last) + t.slice(last + 1) : t; } }
  for (const m of ["`", "**", "__", "~~"]) if (times(t, m) % 2) { if (times(before, m) % 2) { const at = t.indexOf(m); t = before.endsWith(m) ? m + t : t.slice(0, at) + t.slice(at + m.length); } else { const at = t.lastIndexOf(m); t = after.startsWith(m) ? t + m : t.slice(0, at) + t.slice(at + m.length); } }
  return t;
};
export function original(source, at, a, b, markdown = false) {
  if (a <= 0 && b >= at.length) return source.replace(/\s+$/, ""); if (b <= a) return ""; let i = at[a], j = at[b - 1] + 1; if (!markdown) return source.slice(i, j);
  const lines = source.split("\n"), rows = []; let n = 0, open = null; for (const l of lines) { const f = FENCE.exec(l)?.[1], end = n + l.length; if (f && !open) { open = { mark: f, head: l, from: end + 1 }; } else if (f && open && f[0] === open.mark[0] && f.length >= open.mark.length && !l.trim().slice(f.length)) { rows.push({ ...open, to: n - 1 }); open = null; } n = end + 1; } if (open) rows.push({ ...open, to: source.length });
  const inside = (k) => rows.find((r) => k >= r.from && k < r.to), x = inside(i), y = inside(j - 1), start = source.lastIndexOf("\n", i - 1) + 1, lead = source.slice(start, i), stop = source.indexOf("\n", j), whole = j >= (stop < 0 ? source.length : stop) || source.slice(i, j).includes("\n");
  if (x && x === y) return source.slice(lead.trim() || !whole ? i : start, j); // code: as it is, with its indent
  if (whole && !LETTER.test(lead.replace(/^[\s>]*\d{1,9}[.)]\s/, "").replace(/\[[ xX]\]/, ""))) i = start; // the mark of a heading, a list or a quote belongs to its line
  if (x) return `${x.head}\n${source.slice(i, j)}${y ? `\n${y.mark}` : ""}`; const text = y ? source.slice(i, j) : closed(source, i, j); return y ? `${text}\n${y.mark}` : text;
}

export async function put(text) {
  if (!text) return false; try { await navigator.clipboard.writeText(text); return true; } catch { /* not allowed, or an old browser: the way of before */ }
  const was = document.activeElement, box = document.createElement("textarea"); box.value = text; box.style.cssText = "position:fixed;left:0;top:0;width:1px;height:1px;opacity:0"; document.body.append(box); box.select(); let ok = false; try { ok = document.execCommand("copy"); } catch { /* no */ } box.remove(); was?.focus?.(); return ok;
}
/** The word round the k-th letter of a line: letters, digits and _ together, or a run of the same kind of sign. */
export const wordAt = (text, k) => { const kind = (c) => (c === undefined ? 0 : /[\p{L}\p{N}\p{M}_]/u.test(c) ? 1 : /\s/.test(c) ? 2 : 3); let i = Math.min(Math.max(0, k), text.length - 1); if (kind(text[i]) !== 1 && kind(text[i - 1]) === 1) i--; const at = kind(text[i]); let a = i, b = i + 1; while (a > 0 && kind(text[a - 1]) === at) a--; while (b < text.length && kind(text[b]) === at) b++; return [a, b]; };
