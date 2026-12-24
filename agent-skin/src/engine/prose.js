// Lays out a reply that is Markdown, and draws it: blocks from markdown.js become rows as wide as the page. Every row is as high as every other one, so that
// scrolling, pages and the typed line know nothing of it. A row is [kind, letters, language] like every row of text.js, with what stands in it in `md`.
// Rows are kept on their block. While a reply is written only its last block is laid out again.
//
//   const prose = createProse({ g, ink, marks, soft, compact, outline })
//   rows(blocks, { px, lh, w, column, lang, stamp }) -> rows (column: prose is at most so wide)     draw(row, at, { px, lh, w, alpha })     head(row, n) -> only its first n letters     links(row) -> [{ x0, x1, url }]
//   marks: colours that a theme sets itself { ground, chip, head, strong, link, quote, line, key, str, num, rem }; `deep`: a rim of light under headings that are cut into something; `bold`, `code`: weights of bold words and of code.
//   marks.pen(g, m, { at, top, low, lh, px, e, left, after }): the theme draws by itself what is not a letter of the reply: ground and name of the language of code, lines, bullets, boxes. Called before the letters, and with `after` once they stand. m: the row, as below. When it throws, the plain ones are drawn
import { LABEL, TEXT } from "./fonts.js";
import { FAR } from "./fit.js";
import { breakLines, columns, graphemes, langOf, plain } from "./script.js";
import { known, tint } from "./syntax.js";

const LEFT = 30, SIZE = [1.26, 1.13, 1];
export function createProse({ g, ink, marks = {}, soft = null, compact = false, outline = null }) {
  const c = { ground: "rgba(9,8,8,.62)", chip: "rgba(9,8,8,.62)", head: marks.strong ?? ink.say, link: ink.code, quote: ink.tool, line: ink.dim, key: ink.ask, str: ink.ok, num: ink.warn, rem: ink.dim, strong: null, add: ink.add, cut: ink.cut, deep: null, ...marks };
  const weight = soft?.weight ?? 400, bold = marks.bold ?? (soft ? Math.min(800, weight + 200) : 700), scale = soft?.scale ?? 1, thick = marks.code ?? 400;
  let pen = marks.pen ?? null, em = 0, cell = 0, env = null, widths = new Map(), stampOf = "";
  const face = (px, x) => (x.head && soft?.head && !x.code ? `${soft.head.weight} ${px * soft.head.scale}px ${soft.head.face}` : x.code ? `${x.i ? "italic " : ""}${x.b ? 600 : thick} ${px * (soft ? soft.code ?? 0.92 : 1)}px ${TEXT}` : soft ? `${x.i ? "italic " : ""}${x.b ? bold : weight} ${px * scale}px ${soft.face}` : `${x.i ? "italic " : ""}${x.b ? 700 : 400} ${px}px ${TEXT}`);
  const measure = (font, text) => { const k = `${font}|${text}`; let n = widths.get(k); if (n === undefined) { const q = g(); if (q.font !== font) q.font = font; n = q.measureText(text).width; if (widths.size > 6000) widths.clear(); widths.set(k, n); } return n; };
  const looks = (x, o) => ({ font: face(env.px * (o.size ?? 1), { code: x.code, i: x.i || o.i, b: x.b || o.b, head: o.head }), fill: x.link ? c.link : x.code ? ink.code : x.img ? c.quote : x.s ? ink.dim : o.b ? o.fill ?? c.strong ?? ink.say : (x.b && c.strong) || (o.fill ?? ink.say), chip: !!x.code && !x.link, strike: !!x.s, under: !!x.link && /^https?:/i.test(x.url ?? "http:"), url: x.link ? x.url : undefined });

  /** Spans in lines between two edges. Each line: { runs, text, right }. */
  const flow = (spans, left, right, o = {}) => {
    const s = spans.map((x) => x.text).join(""), parts = [], pad = env.px * 0.17, room = right - left - pad; let n = 0; for (const x of spans) { parts.push({ from: n, to: (n += x.text.length), ...looks(x, o) }); }
    const wide = (a, b) => { let sum = 0; for (const p of parts) { if (p.to <= a) continue; if (p.from >= b) break; sum += measure(p.font, s.slice(Math.max(a, p.from), Math.min(b, p.to))); if (p.chip) sum += (p.from >= a ? pad : 0) + (p.to <= b ? pad : 0); } return sum; };
    const word = (a, b) => (b - a > FAR ? Infinity : wide(a, b)); // not measured whole: the browser keeps the shapes of every long text it measured
    const place = (a, b) => { const runs = []; let x = left; for (const p of parts) { if (p.to <= a) continue; if (p.from >= b) break; const text = s.slice(Math.max(a, p.from), Math.min(b, p.to)), w = measure(p.font, text); if (p.chip && p.from >= a) x += pad; runs.push({ x, w, text, font: p.font, fill: p.fill, ...(p.chip && { chip: true }), ...(p.strike && { strike: true }), ...(p.under && { under: true }), ...(p.url !== undefined && { url: p.url }) }); x += w; if (p.chip && p.to <= b) x += pad; } return { runs, text: s.slice(a, b), right: x }; };
    const out = []; let from = 0;
    for (const line of s.split("\n")) {
      const start = from, stop = start + line.length; from = stop + 1; if (!line.trim()) { if (!out.length) out.push(place(start, start)); continue; }
      if (!plain(line)) { let at = start; for (const l of breakLines(line, (t, k) => wide(start + k, start + k + t.length) > room, env.lang || langOf(line))) { while (s[at] === " " && !l.startsWith(" ") && at < stop) at++; out.push(place(at, at + l.length)); at += l.length; } continue; }
      let a = start, b = start, x = 0; for (const m of line.matchAll(/\S+/g)) { // word by word; one that is longer than a line is cut, after a stroke or a dot if there is one near
        let p = start + m.index; const q = p + m[0].length; let gap = wide(b, p), long = word(p, q); if (b > a && x + gap + long > room) { if (s.slice(a, b).trim()) out.push(place(a, b)); a = b = p; x = gap = 0; }
        while (x + gap + long > room && q - p > 1) { let lo = p + 1, hi = Math.min(q, p + FAR); while (lo < hi) { const k = (lo + hi + 1) >> 1; if (x + gap + wide(p, k) <= room) lo = k; else hi = k - 1; } for (let k = lo; k > Math.max(p + 1, lo - 16); k--) if (/[/\\._\-:,;=&?]/.test(s[k - 1])) { lo = k; break; } out.push(place(a, lo)); a = b = p = lo; x = gap = 0; long = word(p, q); }
        x += gap + long; b = q;
      }
      if (b > a) out.push(place(a, b));
    }
    return out;
  };

  const row = (line, more = {}) => { const r = ["say", line.text, env.lang]; r.md = { runs: line.runs, right: line.right, ...more }; r.key = JSON.stringify(r.md); return r; }, NONE = { runs: [], text: "", right: 0 };
  // ---- code: an even face on a ground of its own. A line that is too long goes on below, further in.
  const code = (b, left, right, base) => {
    const size = env.px * 0.86, font = `${thick} ${size}px ${TEXT}`, step = measure(font, "m"), x0 = left + em * 0.5, cols = Math.max(12, Math.floor((right - em * 0.45 - x0) / step)), out = [], lang = known(b.lang); let state = null, nth = 0;
    const put = (parts, first, inset) => { if (first) nth++; const runs = []; let n = inset; for (const p of parts) { runs.push({ x: x0 + n * step, w: columns(p.text) * step, text: p.text, font, fill: p.as ? c[p.as] : ink.code }); n += columns(p.text); } out.push(row({ runs: runs.filter((r) => r.text.trim()), text: `${" ".repeat(inset)}${parts.map((p) => p.text).join("")}` || " ", right: x0 + n * step }, { ...base, code: [left, right], ...(!first && { on: [x0 + Math.max(0, inset - 1.6) * step] }) })); out.at(-1).nth = nth; /* which line of the code it is a part of */ };
    for (const line of b.lines) {
      const t = tint(line, lang, state); state = t.state; if (columns(line) <= cols) { put(t.parts, true, 0); continue; }
      const inset = Math.min(cols >> 1, /^ */.exec(line)[0].length) + 2; let parts = t.parts.map((p) => ({ ...p })), first = true;
      while (parts.length) { const room = first ? cols : cols - inset, text = parts.map((p) => p.text).join(""); let take = text.length; if (columns(text) > room) { take = 0; let n = 0; for (const s of plain(text) ? text : graphemes(text)) { n += columns(s); if (n > room) break; take += s.length; } for (let k = take; k > Math.max(inset + 1, take - 24); k--) if (/[\s,;({[|&=]/.test(text[k - 1])) { take = k; break; } take = Math.max(1, take); }
        const now = [], rest = []; let left = take; for (const p of parts) { if (left >= p.text.length) now.push(p); else { if (left > 0) now.push({ ...p, text: p.text.slice(0, left) }); rest.push({ ...p, text: p.text.slice(Math.max(0, left)) }); } left -= p.text.length; } put(now, first, first ? 0 : inset); parts = rest; first = false; }
    }
    if (compact) { const a = out[0], z = out[out.length - 1]; a.md.first = z.md.last = true; for (const r of [a, z]) r.key = JSON.stringify(r.md); return out; }
    return [row(NONE, { ...base, code: [left, right], edge: "top", label: b.lang || "" }), ...out, row(NONE, { ...base, code: [left, right], edge: "end" })];
  };
  // ---- a table: columns when it fits, else every row as lines of "header: value".
  const table = (b, left, right, base) => {
    if (!b.rows) return [row(flow([{ text: `A table, ${b.count} row${b.count === 1 ? "" : "s"} so far` }], left, right, { fill: ink.dim, i: true })[0], base)];
    const n = Math.max(...b.rows.map((r) => r.length)), gap = em * 1.1, one = b.rows.map((r, k) => Array.from({ length: n }, (_, i) => { const lines = r[i]?.length ? flow(r[i], 0, 1e6, { b: k === 0 }) : []; return lines[0] ?? NONE; })), high = Array.from({ length: n }, (_, i) => Math.max(em * 0.8, ...one.map((r) => r[i].right))), total = high.reduce((x, y) => x + y, 0) + gap * (n - 1);
    if (total <= right - left) return one.map((r, k) => { let x = left; const runs = [], said = []; r.forEach((cell, i) => { const by = b.align?.[i], move = x + (by === "right" ? high[i] - cell.right : by === "center" ? (high[i] - cell.right) / 2 : 0); for (const q of cell.runs) runs.push({ ...q, x: q.x + move }); said.push(cell.text); x += high[i] + gap; }); return row({ runs, text: said.join("  ") || " ", right: left + total }, { ...base, rule: [left, left + total, k === 0 ? 0.6 : 0.16, k === b.rows.length - 1] }); });
    const [heads, ...body] = b.rows, out = [], names = heads.map((h) => h.map((x) => x.text).join("")); if (!body.length) body.push([]);
    body.forEach((r, k) => { let first = true; for (let i = 0; i < n; i++) { if (!r[i]?.length && !(body.length === 1 && !r.length)) continue; const name = names[i] ?? "", said = [...(name ? [{ text: r[i]?.length ? `${name}: ` : name, b: true }] : []), ...(r[i] ?? [])]; flow(said, left, right - em).forEach((l, j) => { if (j) { for (const q of l.runs) q.x += em; l.right += em; } out.push(row(l, { ...base, ...(first && k && !j && { over: [left, right] }) })); }); first = false; } }); return out;
  };

  const block = (b) => {
    const step = em * 1.55, shift = b.quote * em * 1.05, left = LEFT + shift + b.level * step, far = env.w - 44, right = env.column && b.type !== "code" && b.type !== "table" ? Math.min(far, LEFT + env.column) : far, base = b.quote ? { quote: b.quote } : {}, fill = b.quote ? c.quote : ink.say;
    if (b.type === "code") return code(b, left, right, base); if (b.type === "table") return table(b, left, right, base); if (b.type === "rule") return [row({ ...NONE, right: right }, { ...base, line: [left, right] })];
    if (b.type === "head") return flow(b.spans, left, right, { size: SIZE[b.depth - 1], b: true, head: true, fill: c.head }).map((l) => row(l, { ...base, head: b.depth }));
    if (b.type === "item") {
      const font = face(env.px, {}), wide = b.mark === "•" ? 0 : measure(font, b.mark), x = Math.max(left + step, left + wide + em * 0.45), lines = flow(b.spans, x, right, { fill }); if (!lines.length) lines.push(NONE);
      return lines.map((l, i) => row(i ? l : { ...l, text: l.text || " " }, { ...base, ...(!i && { mark: b.task !== null ? { box: b.task, x: x - em * 1.05 } : b.mark === "•" ? { dot: b.level % 3, x: x - em * 0.78 } : { text: b.mark, x: x - em * 0.45 - wide, font, fill } }) }));
    }
    return flow(b.spans, left, right, { fill }).map((l) => row(l, base));
  };

  const rows = (blocks, e) => {
    env = e; em = e.px * scale; const stamp = `${e.px}|${e.w}|${e.column ?? 0}|${e.stamp}|${e.lang}`; if (stamp !== stampOf) { stampOf = stamp; widths.clear(); } const out = []; let before = null;
    for (const b of blocks) {
      if (!b.laid || b.stamp !== stamp) { b.laid = block(b); b.stamp = stamp; } if (!compact && out.length && b.type !== "code" && before.type !== "code" && ((b.gap && before.type !== "head") || b.type === "head")) out.push(row(NONE, before.quote && b.quote ? { quote: Math.min(before.quote, b.quote) } : {})); else if (!compact && before?.type === "code" && b.type === "code") out.pop(); // one empty row holds both ends
      for (const r of b.laid) r.block = b; out.push(...b.laid); before = b;
    }
    return out;
  };

  // ---- drawing
  const draw = (r, at, { px, lh, w }) => {
    const q = g(), m = r.md, top = Math.round(at - lh * 0.74), low = Math.round(at + lh * 0.26), e = px * scale, alpha = q.globalAlpha, calm = (fn) => { q.save(); q.shadowBlur = 0; q.shadowColor = "#0000"; fn(); q.restore(); };
    const bar = (x, y, wide, high, fill, a = 1) => { if (outline && a > 0.5) { const o = Math.max(1.5, e * outline.width * 0.45); q.fillStyle = outline.color; q.globalAlpha = alpha; q.fillRect(x - o, y - o, wide + 2 * o, high + 2 * o); } q.globalAlpha = alpha * a; q.fillStyle = fill; q.fillRect(x, y, wide, high); q.globalAlpha = alpha; }, thin = Math.max(1.5, e * 0.045), own = (after) => { if (!pen) return false; q.save(); try { q.shadowBlur = 0; q.shadowColor = "#0000"; pen(q, m, { at, top, low, lh, px, e, left: LEFT, after }); return true; } catch (error) { pen = null; console.error(error); return false; } finally { q.restore(); } };
    const drawn = own(false); if (!drawn) calm(() => {
      if (m.quote) for (let i = 0; i < m.quote; i++) bar(LEFT + i * e * 1.05 + e * 0.1, top, e * 0.1, low - top, c.line, 0.8);
      if (m.code) { const [a, b] = m.code, y0 = m.edge === "top" ? Math.round(top + lh * 0.3) : top, y1 = m.edge === "end" ? Math.round(top + lh * 0.34) : low, round = e * 0.28, up = m.edge === "top" || m.first ? round : 0, down = m.edge === "end" || m.last ? round : 0; q.fillStyle = c.ground; q.beginPath(); q.roundRect(a, y0, b - a, y1 - y0, [up, up, down, down]); q.fill(); if (m.on) { q.strokeStyle = c.rem; q.lineWidth = thin; q.beginPath(); q.moveTo(m.on[0], at - px * 0.5); q.lineTo(m.on[0], at - px * 0.2); q.lineTo(m.on[0] + px * 0.42, at - px * 0.2); q.stroke(); } }
      for (const x of m.runs) if (x.chip) { q.fillStyle = c.chip; q.beginPath(); q.roundRect(x.x - px * 0.16, at - px * 0.86, x.w + px * 0.32, px * 1.16, px * 0.2); q.fill(); }
      if (m.line) bar(m.line[0], Math.round(at - px * 0.3), m.line[1] - m.line[0], thin, c.line, 0.5); if (m.rule && !(m.rule[3] && m.rule[2] < 0.5)) bar(m.rule[0], low - thin, m.rule[1] - m.rule[0], thin, c.line, m.rule[2]); if (m.over) bar(m.over[0], top, m.over[1] - m.over[0], thin, c.line, 0.3);
      if (m.mark && !m.mark.text) { const { x, box, dot } = m.mark, y = at - e * 0.3; for (const [fill, more] of outline ? [[outline.color, e * outline.width * 1.1], [box === undefined ? ink.say : c.quote, 0]] : [[box === undefined ? ink.say : c.quote, 0]]) { q.fillStyle = q.strokeStyle = fill; q.beginPath();
        if (box === undefined) { if (dot === 1) { q.lineWidth = e * 0.07 + more; q.arc(x, y, e * 0.12, 0, 7); q.stroke(); } else if (dot === 2) q.fillRect(x - e * 0.14 - more / 2, y - thin * 0.6 - more / 2, e * 0.28 + more, thin * 1.2 + more); else { q.arc(x, y, e * 0.12 + more / 2, 0, 7); q.fill(); } }
        else { const s = e * 0.64; q.lineWidth = e * 0.065 + more; q.roundRect(x - s * 0.35, y - s / 2, s, s, e * 0.12); q.stroke(); if (box) { q.strokeStyle = more ? fill : c.str; q.lineWidth = e * 0.11 + more; q.lineCap = q.lineJoin = "round"; q.beginPath(); q.moveTo(x - s * 0.13, y + s * 0.02); q.lineTo(x + s * 0.1, y + s * 0.24); q.lineTo(x + s * 0.55, y - s * 0.36); q.stroke(); } } } }
    });
    if (m.label && !drawn) { q.font = soft?.small ? `${soft.small.weight} ${px * 0.72}px ${soft.small.face}` : `600 ${px * 0.6}px ${LABEL}`; q.fillStyle = c.rem; q.fillText(m.label, m.code[0] + e * 0.5, low - lh * 0.2); }
    if (m.mark?.text) { q.font = m.mark.font; q.fillStyle = m.mark.fill; q.fillText(m.mark.text, m.mark.x, at); }
    for (const x of m.runs) { q.font = x.font; if (m.head && c.deep) { q.fillStyle = c.deep; q.fillText(x.text, x.x + e * 0.028, at + e * 0.05); } q.fillStyle = x.fill; q.fillText(x.text, x.x, at); if (m.head && c.deep) q.fillText(x.text, x.x, at - e * 0.012); }
    if (!own(true)) calm(() => { for (const x of m.runs) { if (x.under) bar(x.x, Math.round(at + e * 0.12), x.w, thin, x.fill, 0.75); if (x.strike) bar(x.x, Math.round(at - e * 0.27), x.w, thin * 1.2, x.fill); } });
  };
  /** The first n letters of a row, for words that appear one by one in a place that is already laid out. */
  const head = (r, n) => { const runs = []; let left = n; for (const x of r.md.runs) { if (left <= 0) break; if (left >= x.text.length) runs.push(x); else { const text = plain(x.text) ? x.text.slice(0, left) : graphemes(x.text).reduce((a, s) => (a.length + s.length <= left ? a + s : a), ""); if (text) runs.push({ ...x, text, w: x.w * (columns(text) / Math.max(1, columns(x.text))) }); } left -= x.text.length; } const out = [r[0], r[1], r[2]]; out.md = { ...r.md, runs }; out.key = JSON.stringify(out.md); return out; };
  return { rows, draw, head, links: (r) => r.md.runs.filter((x) => x.url).map((x) => ({ x0: x.x, x1: x.x + x.w, url: x.url })) };
}
