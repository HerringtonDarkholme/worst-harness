// What she says, one page at a time. `paginate` cuts a reply into pages of one or two sentences; a list item, a table and a block of code stay whole.
// `createPager` knows which page is open, how much of it is written, and what waits. Nothing here draws, and nothing here touches the agent.
import { bare, piece } from "../../engine/markdown.js";
import { columns, cut, graphemes, mayBreak } from "../../engine/script.js";

const sentences = new Intl.Segmenter("en", { granularity: "sentence" });
// A full stop in one of these ends nothing. They become as many X, so that the places in the text stay the same.
const WHOLE = [/`[^`\n]+`/g, /\[[^\]\n]*\]\([^)\n]*\)/g, /\bhttps?:\/\/[^\s<>"'`）」』】、。，]*[^\s<>"'`）」』】、。，.,;:!?)\]]/g, /[\w@~-]*(?:[./][\w@~-]+)+/g];
const SHORT = /(?:^|[\s(“"'])(?:e\.g|i\.e|vs|cf|ca|approx|incl|resp|esp|al|Mr|Mrs|Ms|Dr|Prof|St|Jr|Sr|[Ff]ig|[Ee]q|[Cc]h|[Vv]ol|pp|[A-Z])\.\s*$/, COUNT = /(?:^|[\s(])(?:[Nn]o|[Nn]r|[Ss]tep|\d+)\.\s*$/;
const CLOSES = /^[”’」』）】》〉〕］)\]"'*_]+/, OPENS = /[“‘「『（【《〈〔［(\[]+$/, EASTERN = /^[\u3040-\u30ff\u3400-\u9fff]/, QUOTED = /[。！？!?.…][”’」』]$/;
const mask = (text) => WHOLE.reduce((t, re) => t.replace(re, (m) => "X".repeat(m.length)), text);

/** The sentences of a paragraph, as [from, to] in it. A new line ends one too. */
export function split(text) {
  const veiled = mask(text), out = []; let at = 0;
  for (const { segment } of sentences.segment(veiled)) {
    let from = at, to = (at += segment.length); const last = out[out.length - 1];
    if (last) {
      const before = veiled.slice(last[0], last[1]), open = OPENS.exec(before.trimEnd()); if (open && !/\s$/.test(before)) { last[1] -= open[0].length; from = last[1]; } // “ or （ belongs to what follows
      const mine = veiled.slice(from, to), close = !/\s$/.test(before) && CLOSES.exec(mine); if (close && !open) { last[1] += close[0].length; from = last[1]; if (from >= to) continue; }
      const had = veiled.slice(last[0], last[1]), rest = veiled.slice(from, to);
      if (last[1] <= last[0]) { last[1] = to; continue; } if (!/\n\s*$/.test(had) && (SHORT.test(had) || (COUNT.test(had) && /^\s*[\dA-Z]/.test(rest) && (/^\s*\d/.test(rest) || /^\s*\d+\.\s*$/.test(had))) || (QUOTED.test(had) && EASTERN.test(rest)) || !/[^\s\p{P}]/u.test(rest))) { last[1] = to; continue; }
    }
    out.push([from, to]);
  }
  return out.filter(([a, b]) => text.slice(a, b).trim());
}

const FENCE = /^\s*(```|~~~)/, HEAD = /^\s{0,3}#{1,6}\s+\S|^\s*\*\*[^*\n]+\*\*:?\s*$/, ITEM = /^\s*(?:[-*+•]|\d{1,3}[.)])\s+\S?/, ROW = /^\s*\|/, RULE = /^\s*(?:[-*_]\s*){3,}$/;
/** The blocks of a reply: {type: text | head | item | table | code, from, to, whole}. whole: nothing more can come to it. mid: the text begins in the middle of a paragraph. */
const blocksOf = (text, done, mid) => {
  const out = []; let block = null, fence = null, at = 0; const end = (whole = true) => { if (block) { block.whole = whole; out.push(block); block = null; } }, begin = (type, from, to) => { end(); block = { type, from, to }; };
  for (const line of text.split("\n")) {
    const from = at, to = Math.min(text.length, from + line.length), last = to >= text.length; at = to + 1;
    if (fence) { block.to = to; if (FENCE.test(line) && line.trim().startsWith(fence) && line.trim().length === fence.length) { fence = null; end(!last || done); } continue; }
    if (mid && !out.length && (!block || block.type === "text")) { if (!line.trim()) { end(); mid = false; continue; } if (!block) begin("text", from, to); else block.to = to; continue; }
    if (!line.trim() || RULE.test(line)) { if (!last || done) end(); else if (block && !line.trim()) end(block.type === "text"); /* one new line does not end a list item or a table yet */ continue; }
    if (FENCE.test(line)) { begin("code", from, to); fence = FENCE.exec(line)[1]; } else if (HEAD.test(line) && !(ITEM.test(line) && !/^\s*\*\*/.test(line))) { begin("head", from, to); end(!last || done); }
    else if (ROW.test(line)) { if (block?.type === "table") block.to = to; else begin("table", from, to); } else if (ITEM.test(line)) begin("item", from, to);
    else if (block && (block.type === "text" || block.type === "item")) block.to = to; else begin("text", from, to);
  }
  end(done); return out;
};

/** A sentence that is too long for one page, in pieces: after a comma where one is near, else between words. */
const chop = (text, rows, max) => {
  const out = []; let from = 0; const veiled = mask(text);
  while (rows(text.slice(from)) > max) {
    const rest = veiled.slice(from), places = []; { let a = "", i = 0; for (const b of graphemes(rest)) { if (i && a !== " " && b !== " " ? mayBreak(a, b) : i && a === " ") places.push(i); a = b; i += b.length; } } if (!places.length) break;
    let lo = 0, hi = places.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (rows(text.slice(from, from + places[m])) <= max) lo = m; else hi = m - 1; }
    let k = places[lo]; if (rest.length - k < rest.length * 0.3) k = places.findLast((p) => p <= rest.length * 0.62) ?? k; // no last page with a single word on it
    k = places.findLast((p) => p <= k && p > k * 0.5 && /[,;:，、；：—–)）」]\s*$/.test(rest.slice(0, p))) ?? k; out.push([from, from + k]); from += k;
  }
  out.push([from, text.length]); return out;
};
const POINTS = 6; // a longer list is not turned page by page
/** The first letters of something, as they stand in the conversation. */
const lookOf = (type, lines) => { const l = lines.find((l) => l.trim() && !FENCE.test(l)) ?? ""; return type === "code" ? l.trim() : bare(type === "table" ? l.trim().replace(/^\||\|$/g, "").split("|")[0].trim() : l.replace(/^\s*(?:#+\s+|(?:[-*+•]|\d{1,3}[.)])\s+(?:\[[ xX]\]\s+)?)/, "").trim()); };
const short = (text, rows, most) => { if (rows(text) <= most) return text; let lo = 8, hi = columns(text); while (lo < hi) { const m = (lo + hi + 1) >> 1; if (rows(cut(text, m)) <= most) lo = m; else hi = m - 1; } return cut(text, lo); };
const plural = (n, one, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;

/**
 * Pages of a reply. rows(text): how many lines it takes on the page. Without `done` the last sentence is held back until it is over.
 * A list with more than a few points, a table and a long piece of code are one thing for the tall text; a list waits until it is clear which it is.
 * A page: { at, mid, parts: [{kind, text}], big }. at: where it begins in the reply. big: it shows only the start of something that needs the tall text.
 */
export function paginate(text, { rows, done = true, max = 3, mid = false, before = "" }) { // before: what stands before this text in its paragraph, for bold that began there
  const pages = [], all = before + text, off = before.length; let page = null;
  const add = (unit) => { // unit: {from, to, type, mid}
    const raw = (a, b, para) => piece(all, off + a, off + b, para === undefined ? off + a : para || !mid ? off + para : 0, !done).replace(para === undefined ? /\s+$/ : /^ +|\s+$/g, ""), p = page;
    if (p && !p.big) {
      const joined = raw(p.at, unit.to, p.last === "text" ? p.start : undefined), lead = p.last === "head" || p.last === "lead"; // a heading, or "Three things:", stays with what follows
      if (rows(joined) <= max && (lead || (p.last === "text" && unit.type === "text" && unit.para === p.para && p.n < 2) || (p.last === "item" && unit.type === "item" && p.n < 2))) { p.parts = [{ kind: "say", text: joined }]; p.n = lead ? 1 : p.n + 1; p.last = unit.type; p.para = unit.para; return; }
      if (lead && unit.big) { pages.pop(); page = null; return void big({ ...unit, at: p.at }, raw(p.at, unit.from)); }
    }
    if (unit.big) return big({ ...unit, at: unit.from }, ""); page = { at: unit.from, mid: !!unit.mid, parts: [{ kind: "say", text: raw(unit.from, unit.to, unit.start) }], n: 1, last: unit.type, para: unit.para, start: unit.start, big: false }; pages.push(page);
  };
  const big = (unit, title) => {
    const head = title ? short(title.trim(), rows, 1) : "", room = Math.max(1, max - 1 - (head ? 1 : 0)), body = text.slice(unit.from, unit.to), lines = body.split("\n"); let first, says;
    if (unit.type === "code") { const inner = lines.slice(1, /^\s*(```|~~~)\s*$/.test(lines.at(-1)) && lines.length > 1 ? -1 : undefined), real = inner.filter((l) => l.trim()); const some = []; for (const l of real) { const next = [...some, l]; if (rows([lines[0].trim(), ...next, "```"].join("\n")) > room) break; some.push(l); } if (!some.length && real.length) some.push(short(real[0].trim(), (t) => rows(`\`\`\`\n${t}\n\`\`\``), 1)); first = [lines[0].trim(), ...some, "```"].join("\n"); says = `${plural(inner.length, "line")} of code. Click to read ${inner.length === 1 ? "it" : "them"}.`; }
    else if (unit.type === "table") { const data = lines.filter((l) => !/^[\s|:-]+$/.test(l)).map((l) => l.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim()).filter(Boolean).join("  ·  ")); first = data.slice(0, room).map((l) => short(l, rows, 1)).join("\n"); says = `A table with ${plural(Math.max(0, data.length - 1), "row")}. Click to read it.`; }
    else if (unit.type === "list") { let k = 1; while (k < unit.each.length && rows(unit.each.slice(0, k + 1).join("\n")) <= room) k++; first = k > 1 || rows(unit.each[0]) <= room ? unit.each.slice(0, k).join("\n") : short(bare(unit.each[0]).replace(/\s*\n\s*/g, " "), rows, room); says = unit.whole ? `A list with ${plural(unit.each.length, "point")}. Click to read it.` : "A long list. Click to read it."; }
    else { first = short(bare(body.trimEnd()).replace(/\s*\n\s*/g, " "), rows, room); says = "Click to read the rest."; }
    page = { at: unit.at, mid: false, parts: [{ kind: "say", text: head ? `${head}\n${first}` : first }, { kind: "dim", text: says }], n: 1, last: unit.type, big: true, look: lookOf(unit.type, lines) }; pages.push(page);
  };
  const blocks = blocksOf(text, done, mid); let skip = -1; blocks.forEach((b, i) => {
    if (i <= skip) return; const body = text.slice(b.from, b.to);
    if (b.type === "item") { let z = i; while (blocks[z + 1]?.type === "item") z++; const each = blocks.slice(i, z + 1).map((x) => text.slice(x.from, x.to).trimEnd()), over = done || z < blocks.length - 1; if (i > 0 && blocks[i - 1].type === "item") { /* already looked at */ } else if (each.length > POINTS || (each.length > 1 && each.reduce((n, t) => n + rows(t), 0) > max * 3)) { skip = z; return add({ from: b.from, to: blocks[z].to, type: "list", big: true, each, whole: over }); } else if (!over) { skip = z; return; } }
    if (b.type !== "text") { if (!b.whole) return; const n = rows(body); return add({ from: b.from, to: b.to, type: b.type, big: b.type === "head" ? false : b.type === "table" || n > max }); }
    const list = split(body); if (!b.whole && !/\n$/.test(body)) list.pop(); const next = blocks[i + 1]?.type, lead = list.length === 1 && b.whole && next && next !== "text" && next !== "head" && /[:：]\s*$/.test(body);
    list.forEach(([a, z], k) => { const said = body.slice(a, z), inside = (x) => (mid && i === 0) || x > 0; if (rows(said.trimEnd()) <= max) return add({ from: b.from + a, to: b.from + z, type: lead ? "lead" : "text", para: b.from, start: b.from, mid: inside(a) }); for (const [c, d] of chop(said.trimEnd(), rows, max)) { add({ from: b.from + a + c, to: b.from + a + d, type: "text", para: `${b.from} ${k} ${c}`, start: b.from, mid: inside(a + c) }); } });
  });
  return pages;
}

const size = (p) => p.parts.reduce((n, x) => n + x.text.length, 0), wide = (p) => p.parts.reduce((n, x) => n + columns(x.text), 0);
/** How long a page is read, in seconds: about 18 letters a second, or 9 Chinese or Japanese ones. */
export const reading = (p) => Math.max(1.6, 0.9 + wide(p) / 18);

/**
 * rows(text, kind): the lines it takes. key(): changes when that answer would, for instance with the size of the window.
 * What comes in: person(text), reply(id, text, {done}), note(kind, text, {now, tag}), settle(), clear(), last(). now: it must be seen at once, over what is unread.
 * What the person does: next(), back(), end(). `page` is what stands there: {parts, from, w}, w: how many letters of it are written.
 */
export function createPager({ rows, key = () => "", max = 3, most = 240 }) {
  let you = null, entries = [], pos = 0, asides = [], flat = [], was = null, age = 0; const known = new Set(), measure = (t) => rows(t, "say");
  const count = (parts) => parts.reduce((n, x) => n + Math.min(x.most ?? Infinity, rows(x.text, x.kind)), 0), here = () => flat[pos] ?? null, now = () => asides[0] ?? here() ?? you, full = (p) => !p || p.w >= size(p);
  const line = () => { flat = entries.flatMap((e) => e.pages); };
  const lay = (e, fresh) => { // only the last page can still change, so only it is cut again
    const old = e.pages, from = !fresh && old.length > 0 ? old[old.length - 1] : null, keep = from ? old.slice(0, -1) : [], base = from?.at ?? 0;
    const more = paginate(e.text.slice(base), { rows: measure, done: e.done, max, mid: !!from?.mid, before: from?.mid ? e.text.slice(e.text.lastIndexOf("\n\n", base - 1) + 1, base).replace(/^\n/, "") : "" }).map((p) => ({ ...p, at: p.at + base, w: 0, from: "say" })); if (from && more[0]) { more[0].w = from.w; more[0].opened = from.opened; } e.pages = [...keep, ...more];
    const end = e.pages[e.pages.length - 1]; if (end && e.done) for (const n of e.notes) if (!join(end, n)) break;
  };
  const join = (p, n) => { if (count([...p.parts, n]) > max || p.big) return false; p.parts = [...p.parts, n]; return true; };
  const unread = () => flat.length - pos - (full(here()) ? 1 : 0), settled = () => !entries.some((e) => !e.done);
  const first = () => { if (flat.length && asides.length && asides[0].kind !== "bad") asides = []; };
  const aside = (kind, text, tag, most, press) => { // most: rows it may take. press: what a press on it does; such a line stands right under the error it belongs to
    const n = { kind, text, ...(most && { most }), ...(press && { press }), ...(tag && { tag }) }, cur = asides[asides.length - 1]; if (cur && (cur.tag === tag || (press && /^(bad|warn)$/.test(cur.kind))) && join(cur, n)) return; const made = !most && (kind === "say" || rows(text, kind) > max) ? paginate(text, { rows: (t) => rows(t, kind), max }).map((p) => p.parts.map((x) => ({ ...n, text: x.text }))) : [[n]];
    const list = made.map((parts) => ({ parts, kind, tag, w: 0, from: "say" })); asides = asides.length && !full(asides[0]) ? [...asides, ...list] : list; age = 0;
  };
  const pager = {
    get page() { return now(); }, get pages() { return flat; }, get at() { return pos; }, /** Pages that nobody has seen yet. */ get waiting() { return asides.length ? asides.length - 1 + Math.max(0, unread()) : Math.max(0, flat.length - 1 - pos); },
    get typing() { return !full(now()); }, /** She is not done with this reply. */ get writing() { return !settled(); }, get can() { return pager.typing || pager.waiting > 0; }, get before() { return asides.length > 0 ? !!here() : pos > 0; },
    clear() { you = null; entries = []; asides = []; flat = []; pos = 0; known.clear(); },
    person(text) { for (const e of entries) known.add(e.id); you = { parts: [{ kind: "you", text }], from: "you", w: Infinity }; entries = []; asides = []; flat = []; pos = 0; age = 0; },
    /** What the person chose. It takes no unread page away. */ answer(text) { if (!unread()) pager.person(text); },
    reply(id, text, { done = true } = {}) {
      let e = id !== undefined && entries.find((x) => x.id === id); if (!e) { if (id !== undefined && known.has(id)) return; for (const x of entries) if (!x.done) { x.done = true; lay(x); } entries.push((e = { id, text: "", done: false, pages: [], notes: [] })); }
      const end = e.pages[e.pages.length - 1], same = !end || text.startsWith(e.text.slice(0, end.at)); e.text = text; e.done = done; const had = flat.length; lay(e, !same); line(); if (!had) first(); if (pos >= flat.length) pos = Math.max(0, flat.length - 1);
      if (entries.length > most) { const gone = entries.shift(); pos = Math.max(0, pos - gone.pages.length); known.add(gone.id); line(); }
    },
    note(kind, text, { now: soon = false, tag, quiet = false, most, press } = {}) {
      if (!text.trim()) return; const n = { kind, text, ...(most && { most }), ...(press && { press }) }, e = entries[entries.length - 1], end = e?.pages[e.pages.length - 1]; if (!soon && !e && you) { if (!join(you, n) && kind !== "dim") aside(kind, text, tag, most, press); return; } if (soon || !e) return aside(kind, text, tag, most, press);
      if (e.done && end && count([...end.parts, n]) <= max && !end.big) { e.notes.push(n); join(end, n); return; } if (quiet) return; if (!unread()) return aside(kind, text, tag, most, press); if (kind === "dim") return; // it stands in the conversation
      entries.push({ id: undefined, text: "", done: true, notes: [], pages: [{ at: 0, parts: [n], w: 0, from: "say" }] }); line();
    },
    drop(tag) { for (const a of asides) a.parts = a.parts.filter((x) => !x.tag || x.tag !== tag); asides = asides.filter((a) => a.tag !== tag && a.parts.length); },
    /** Nothing more is written: what was held back is said too. */ settle() { for (const e of entries) if (!e.done) { e.done = true; lay(e); } line(); },
    last() { asides = []; pos = Math.max(0, flat.length - 1); const p = here(); if (p) p.w = size(p); age = 0; },
    next() { const p = now(); if (!full(p)) { p.w = size(p); age = 0; return "filled"; } if (!pager.waiting) return false; age = 0; if (asides.length > 1 || asides.length) { asides = asides.slice(1); return "turned"; } pos++; return "turned"; },
    back() { age = 0; if (asides.length && here()) { asides = []; return true; } if (pos < 1 || asides.length) return false; const p = here(); if (p) p.w = size(p); pos--; here().w = size(here()); return true; },
    end() { if (!pager.can) return false; pager.last(); return true; },
    /** auto: the pages turn by themselves. hold: not now. voice: she is speaking. Returns true when a page was turned. */
    update(dt, { auto = false, hold = false, voice = false } = {}) {
      const k = key(); if (k !== was) { const p = here(), e = entries.find((x) => x.pages.includes(p)), place = p?.at, again = was !== null; was = k; if (again && entries.length) { for (const x of entries) if (x.text) { const seen = x.pages.map((q) => [q.at, q.w >= size(q)]), read = x.pages.filter((q) => q.opened).map((q) => q.at); lay(x, true); for (const q of x.pages) q.opened = read.includes(q.at); for (const q of x.pages) if (seen.some(([at, all]) => all && at >= q.at) || (e && entries.indexOf(x) < entries.indexOf(e))) q.w = size(q); } line(); if (e) { const i = e.pages.findLastIndex((q) => q.at <= place); pos = Math.max(0, flat.indexOf(e.pages[Math.max(0, i)])); } } }
      const p = now(); if (!p) return false; const all = size(p); if (p.w < all) { p.w = Math.min(all, p.w + dt * Math.max(75, (all - p.w) * 2.5)); age = 0; return false; }
      if (!auto || hold) return false; const long = reading(p); age = voice ? Math.min(age + dt, long - 0.4) : age + dt; if (age < long || !pager.waiting) return false; return pager.next() === "turned";
    },
    /** Which page is open, in words that another pager finds again. */ mark() { const p = here(), e = entries.find((x) => x.pages.includes(p)); return e && (!full(p) || flat.length - 1 > pos) ? { text: e.text.slice(0, 200), at: p.at } : null; },
    /** From the conversation itself, after a change of theme. mark: the page to go back to. */
    restore(log, stream, mark) { pager.clear(); const from = log.findLastIndex((e) => e.kind === "you" && !e.answer); for (const e of log.slice(Math.max(0, from))) { if (e.kind === "you") pager.person(e.text); else if (e.kind === "say" && e.text.trim() && !/^plan /.test(e.id ?? "")) pager.reply(e.id, e.text, { done: e.id === undefined || e.id !== stream }); else if (/^(dim|ok|bad|warn)$/.test(e.kind) && !e.tag && entries.length) pager.note(e.kind, e.text, { quiet: true, most: e.most, press: e.press }); } pager.last(); const e = mark && entries.find((x) => x.text.startsWith(mark.text)), i = e ? e.pages.findLastIndex((q) => q.at <= mark.at) : -1; if (i >= 0) { pos = flat.indexOf(e.pages[i]); here().w = size(here()); } },
  };
  return pager;
}
