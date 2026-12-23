// Markdown as data. Text in, blocks out; nothing here draws, and no HTML is ever interpreted: a tag in a reply stays the letters that it is.
//
//   const read = createReader(); read(text, open)   -> blocks. open: the text is still being written.
//   A block: { type, gap, quote, level, open, ... }   gap: an empty line stands before it. quote: how deep it is quoted. level: how many lists it stands in.
//     head { depth: 1..3, spans }   text { spans }   item { spans, mark: "•" or "3.", task: true | false | null }   rule {}
//     code { lang, lines }          table { align: ["left" | "center" | "right"], rows: [[spans]] } (the first row is the header), or while it is written { rows: null, count }
//   A span: { text, b, i, s, code, link, url, img }   link: it leads somewhere. url: the address, only when it is complete.
//
// While a text is open its last marks may still mean two things. What cannot be told yet is held back, a few letters at most; what can be told is shown as what it
// will be. So no mark is ever seen for a moment, and a line that is written does not change. A block that did not change is the same object as before, so that
// whoever draws it can keep what was measured.

const WORD = /[A-Za-z0-9]/, BLANK = /\s/, OPENS = /[\s([{<"'“‘「『（【《〈—–\-:/|*_~,.;!?、。，：；！？）」』】”’]/, EAST = /[\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uffef]/, HOLD = 40;
const ADDRESS = /https?:\/\/[^\s<>"'`）」』】、。，]+/y, SEGMENT = String.raw`[\w@~.+\-]`;
const PATH = new RegExp(String.raw`(?:(?:${SEGMENT}*/)(?:[\w@~.+\-()\[\]]*/)*[\w@.+\-]*\.[A-Za-z]\w{0,9}(?::\d+(?:[:-]\d+)?)?|[\w@+\-][\w@.+\-]*\.[A-Za-z]\w{0,5}:\d+(?:[:-]\d+)?)(?![\w/])`, "y");
const HALF = /[\w@~.+\-\/:]+(?:[()[\]][\w@~.+\-\/:]*)*$/; // the last word: it may become a path or an address, so words come one at a time
const trim = (url) => { let u = url.replace(/[.,;:!?*_~'"\]]+$/, ""); while (u.endsWith(")") && u.split(")").length > u.split("(").length) u = u.slice(0, -1).replace(/[.,;:!?]+$/, ""); return u; };
const run = (s, i) => { let n = i; while (s[n] === s[i]) n++; return n - i; };
/** The end of what is in brackets, or -1. */
const closing = (s, i, a, b, line) => { let deep = 0; for (; i < s.length; i++) { const c = s[i]; if (c === "\\") { i++; continue; } if (line && c === "\n") return -1; if (c === "`") { const n = run(s, i), to = s.indexOf("`".repeat(n), i + n); if (to > 0) i = to + n - 1; continue; } if (c === a) deep++; else if (c === b && !--deep) return i; } return -1; };

/** The parts of a paragraph: letters, code, links, and marks that may open or close something. */
function scan(s, open) {
  const out = []; let text = "", i = 0; const flush = () => { if (text) { out.push({ text }); text = ""; } }, put = (x) => { flush(); out.push(x); }, hold = () => { flush(); out.push({ hold: true }); };
  const half = open ? HALF.exec(s.slice(-120)) : null, end = half && half[0].length < 100 ? s.length - half[0].length : s.length + 1, last = (n) => open && n >= s.length, sameLine = (n) => open && s.indexOf("\n", n) < 0;
  while (i < s.length) {
    const c = s[i], before = s[i - 1] ?? " ", after = s[i + 1];
    if (c === "\\") { if (last(i + 1)) break; if (after === "\n") { i++; continue; } if (/[*_`#[\]|~<>!]/.test(after) && !/[:\\]/.test(before)) { text += after; i += 2; continue; } if (/[.)]/.test(after) && /(?:^|\n)\d+$/.test(s.slice(Math.max(0, i - 10), i))) { i++; continue; } text += c; i++; continue; }
    if (c === "`") {
      const n = run(s, i), stop = s.indexOf("\n", i) < 0 ? s.length : s.indexOf("\n", i); let to = i + n; while (to < stop) { if (s[to] === "`") { const m = run(s, to); if (m === n) break; to += m; } else to++; }
      if (to < stop) { let v = s.slice(i + n, to); if (/^ .* $/.test(v) && v.trim()) v = v.slice(1, -1); put({ text: v, code: true }); i = to + n; continue; }
      if (sameLine(i)) { const v = s.slice(i + n).replace(/`+$/, "").replace(/^ (?=.)/, ""); if (v.trim()) put({ text: v, code: true }); else flush(); return out; }
      text += s.slice(i, i + n); i += n; continue;
    }
    if (c === "!" && last(i + 1)) break;
    const img = c === "!" && after === "["; if (img || c === "[") {
      const from = i + (img ? 1 : 0), to = closing(s, from, "[", "]");
      if (to < 0 || last(to + 1)) { if (sameLine(from) && s.length - from < 240 && !(to > 0 && !open)) { hold(); return out; } }
      else if (s[to + 1] === "(") {
        const label = s.slice(from + 1, to), stop = closing(s, to + 1, "(", ")", true); if (stop > 0 || sameLine(to)) {
          const at = stop > 0 ? s.slice(to + 2, stop).trim() : "", url = (/^<([^>]*)>/.exec(at)?.[1] ?? at.replace(/\s+["'(].*$/, "")).trim();
          flush(); if (img) out.push({ text: label.replace(/\s+/g, " ").trim() || "picture", img: true }); else for (const x of inline(label || url, false)) out.push({ ...x, link: true, url: stop > 0 && url ? url : null }); if (stop < 0) return out; i = stop + 1; continue;
        }
      }
      text += s.slice(i, from + 1); i = from + 1; continue;
    }
    const angle = c === "<" && /^<https?:/.test(s.slice(i, i + 8)); if (c === "<" && (last(i + 1) || (open && s.length - i < 8 && "<https:/".startsWith(s.slice(i))))) break;
    if (angle || (c === "h" && !WORD.test(before))) {
      ADDRESS.lastIndex = angle ? i + 1 : i; const m = ADDRESS.exec(s); if (m) { const u = angle ? m[0] : trim(m[0]), to = m.index + u.length, over = !last(m.index + m[0].length); if (!angle || s[to] === ">" || last(to)) { put({ text: u, link: true, url: over ? u : null }); if (!over) return out; i = to + (angle ? 1 : 0); continue; } }
    }
    if (i === end) { hold(); return out; }
    if (OPENS.test(before) || EAST.test(before) || i === 0) { PATH.lastIndex = i; const m = /[\w@~.+\-/]/.test(c) && PATH.exec(s); if (m) { put({ text: m[0], code: true, path: true }); i += m[0].length; continue; } }
    if (c === "*" || c === "_" || c === "~") {
      const n = run(s, i), next = s[i + n], tail = last(i + n), gap = next === undefined || BLANK.test(next), free = i === 0 || OPENS.test(before) || EAST.test(before), ends = !BLANK.test(before) && i > 0;
      if (n > 3 || (c === "~" && n !== 2)) { if (tail && n < 4) break; text += s.slice(i, i + n); i += n; continue; }
      const kinds = n === 3 ? [c, c + c] : [s.slice(i, i + n)]; flush();
      for (const m of kinds) {
        const two = m.length === 2; let opens = !gap, closes = ends;
        if (c === "*") { opens &&= two ? next !== "/" && before !== "/" && !(WORD.test(before) && WORD.test(next)) : (free && before !== "/" && !/[.,/;)\]}]/.test(next)); if (!two) closes &&= !next || !WORD.test(next); }
        else if (c === "_") { const word = /^__\w+?__(?!\w)/.exec(s.slice(i)); opens &&= free && before !== "/" && !(two && word && before !== "_"); closes &&= !next || !/\w/.test(next); }
        out.push({ mark: m, opens, closes, tail, sure: n === 3, word: s.slice(i + n) });
      }
      i += n; continue;
    }
    if (c === "\n") { text = text.replace(/ +$/, ""); flush(); out.push({ text: "\n", br: true }); i++; while (s[i] === " ") i++; continue; }
    text += c; i++;
  }
  flush(); return out;
}

/** Finds the pairs. What stays open at the end of an open text is shown as begun, or held back while it is short and doubtful. A single * or _ that is still
 *  not ended after that is often no mark at all (*args): its line stays upright, and slants only when the end has come. */
function resolve(parts, open) {
  const stack = [], pairs = []; let until = parts.length;
  parts.forEach((p, k) => {
    if (p.br) { for (let n = stack.length - 1; n >= 0; n--) if (parts[stack[n]].mark.length === 1) stack.splice(n, 1); return; } if (!p.mark) return;
    const n = p.closes ? stack.findLastIndex((j) => parts[j].mark === p.mark && j < k - 1) : -1; if (n >= 0) { const j = stack[n], said = parts.slice(j + 1, k).map((x) => x.text ?? x.mark ?? "").join(""); if (p.mark === "__" && /^\w+$/.test(said)) { stack.splice(n, 1); return; } pairs.push([j, k]); stack.splice(n, 1); return; }
    if (p.opens && !stack.some((j) => parts[j].mark === p.mark)) stack.push(k); else if (p.tail) p.drop = true;
  });
  const begun = open ? stack : []; for (const j of begun) { const p = parts[j], rest = p.word; if ((p.mark.length === 1 && !p.sure && rest.length <= HOLD) || (p.mark === "__" && /^\w*$/.test(rest))) until = Math.min(until, j); }
  for (const j of begun) if (j < until) { if (parts[j].mark.length === 1 && !parts[j].sure) parts[j].drop = true; else pairs.push([j, parts.length]); }
  return { pairs, until, begun: begun.filter((j) => j < until || !open) };
}

const FLAG = { "*": "i", _: "i", "**": "b", __: "b", "~~": "s" }, KINDS = ["b", "i", "s", "code", "link", "url", "img"];
export function inline(text, open = false) {
  const parts = scan(text, open), { pairs, until } = resolve(parts, open), out = [], gone = new Set(pairs.flat());
  for (let k = 0; k < until; k++) {
    const p = parts[k]; if (p.hold) break; if (p.drop || gone.has(k)) continue; const x = { text: p.text ?? p.mark }; for (const f of KINDS) if (p[f]) x[f] = p[f]; if (p.link && !p.url) x.url = null;
    for (const [a, b] of pairs) if (k > a && k < b) x[FLAG[parts[a].mark]] = true;
    const last = out[out.length - 1]; if (last && KINDS.every((f) => last[f] === x[f]) && !(x.code && p.path)) last.text += x.text; else out.push(x);
  }
  if (open && out.length) { const e = out[out.length - 1]; if (!e.code && !e.link) { e.text = e.text.replace(/\n$/, ""); if (!e.text) out.pop(); } } return out;
}

/** The letters without the marks. */
export const bare = (text) => inline(text).map((x) => x.text).join("");
/** The marks that are begun in this text and not ended: a piece of a paragraph needs them again. */
export const begun = (text) => { if (!/[*_~]/.test(text)) return []; const parts = scan(text, false), stack = []; parts.forEach((p, k) => { if (!p.mark) return; const n = p.closes ? stack.findLastIndex((j) => parts[j].mark === p.mark) : -1; if (n >= 0) stack.splice(n, 1); else if (p.opens && !stack.some((j) => parts[j].mark === p.mark)) stack.push(k); }); return stack.map((j) => parts[j].mark); };
/** A piece of a text, from a to b, with the marks that reach into it from outside. from: where its paragraph begins. open: the paragraph is still being written. */
export const piece = (text, a, b, from = a, open = false) => {
  const cut = text.slice(a, b), next = text.indexOf("\n", b), to = next < 0 ? text.length : next; if (!/[*~_]/.test(text.slice(from, to))) return cut;
  const left = begun(text.slice(from, to)), loose = open && next < 0 ? left.filter((m) => m.length === 1) : left, reach = (at) => begun(text.slice(from, at)).filter((m) => !loose.includes(m)), tail = /\s*$/.exec(cut)[0]; // a mark that nothing ends is a letter
  return `${(a > from ? reach(a) : []).join("")}${cut.slice(0, cut.length - tail.length)}${reach(b).reverse().join("")}${tail}`;
};

// ---- blocks
const FENCE = /^(\s*)(`{3,}|~{3,})\s*([^`]*)$/, HEAD = /^\s{0,3}(#{1,6})\s+(.*?)(?:\s+#+)?\s*$/, ITEM = /^(\s*)([-*+•]|\d{1,9}[.)])(?:\s+(.*))?$/, RULE = /^\s*([-*_=])(?:\s*\1){2,}\s*$/, SPLIT = /^\s*\|?\s*:?-+:?\s*(?:\|\s*:?-+:?\s*)*\|?\s*$/, QUOTE = /^\s{0,3}>\s?/;
const WAIT = /^\s*(?:[-*+•]|\d{1,9}[.)]?|#{1,6}|`{1,2}|~{1,2}|([-*_=])(?:\s*\1)*)\s*$/, TASK = /^\[([ xX])\]\s+(.*)$/s; // WAIT: a last line that does not say yet what it will be
const wide = (s) => { let n = 0; for (const c of s) if (c === " ") n++; else if (c === "\t") n += 4 - (n % 4); else break; return n; };
/** The cells of a row. A bar in code or behind a backslash divides nothing. */
export const cells = (line) => { const s = line.trim().replace(/^\|/, ""), out = []; let from = 0; for (let i = 0; i < s.length; i++) { if (s[i] === "\\") i++; else if (s[i] === "`") { const n = run(s, i), to = s.indexOf("`".repeat(n), i + n); i = to > 0 ? to + n - 1 : i + n - 1; } else if (s[i] === "|") { out.push(s.slice(from, i)); from = i + 1; } } if (s.slice(from).trim()) out.push(s.slice(from)); return out.map((c) => c.trim().replace(/\\\|/g, "|")); };
const align = (line) => cells(line).map((c) => (/^:.*:$/.test(c) ? "center" : /:$/.test(c) ? "right" : "left"));

/** The blocks as raw text: { type, raw, from, ... }. */
function chop(lines, open, quote = 0) {
  const out = [], stack = []; let block = null, gap = false, i = 0; // stack: the lists that are open here, { at, n }
  const end = () => { block = null; }, add = (b) => { block = { gap: gap && out.length > 0, quote, level: 0, raw: "", ...b }; gap = false; out.push(block); return block; };
  for (; i < lines.length; i++) {
    const line = lines[i].replace(/\r$/, ""), last = open && i === lines.length - 1;
    if (!line.trim()) { end(); gap = true; continue; } const at = wide(line);
    if (QUOTE.test(line)) { const from = i, inner = []; while (i < lines.length && QUOTE.test(lines[i])) inner.push(lines[i++].replace(QUOTE, "")); i--; if (last && !inner.at(-1).trim()) inner.pop(); const had = gap; chop(inner, open && i === lines.length - 1, quote + 1).forEach((b, k) => { out.push({ ...b, line: from + b.line, gap: k ? b.gap : had && out.length > 0 }); }); end(); stack.length = 0; gap = false; continue; }
    const fence = FENCE.exec(line); if (fence) {
      if (last) break; while (stack.length && at < stack[stack.length - 1].at + 2) stack.pop(); const body = [], mark = fence[2]; let j = i + 1, shut = false; for (; j < lines.length; j++) { const l = lines[j].trimEnd(), t = l.trim(); if (t.length >= mark.length && t === mark[0].repeat(t.length)) { shut = true; break; } if (open && j === lines.length - 1 && (!t || t === mark[0].repeat(t.length))) break; body.push(l.slice(Math.min(at, wide(l))).replace(/\t/g, "  ")); }
      if (!(open && !shut && !body.length)) add({ type: "code", lang: fence[3].trim().split(/[\s{,]/)[0].toLowerCase(), raw: body.join("\n"), level: stack.length, line: i, shut }); i = j; end(); continue;
    }
    if (last && WAIT.test(line)) break;
    if (RULE.test(line)) { add({ type: "rule", line: i }); end(); stack.length = 0; continue; }
    const head = HEAD.exec(line); if (head) { stack.length = 0; if (head[2]) add({ type: "head", depth: Math.min(3, head[1].length), raw: head[2], line: i }); end(); continue; }
    const bars = /^\s*\|/.test(line), next = lines[i + 1], ruled = next !== undefined && SPLIT.test(next) && next.includes("-") && (next.includes("|") || bars) && line.includes("|");
    if (bars || ruled) {
      if (ruled && !(open && i + 1 === lines.length - 1)) { const rows = [line]; let j = i + 2; while (j < lines.length && lines[j].trim() && (/^\s*\|/.test(lines[j]) || (!bars && lines[j].includes("|")))) rows.push(lines[j++]); while (stack.length && at < stack[stack.length - 1].at + 2) stack.pop(); add({ type: "table", align: align(next), raw: rows.join("\n"), level: stack.length, line: i, shut: !(open && j >= lines.length) }); i = j - 1; end(); continue; }
      if (open && (i === lines.length - 1 || (i === lines.length - 2 && /^[\s|:-]*$/.test(next)))) break; // a row, or the header of a table: the next line tells
    }
    const item = !RULE.test(line) && ITEM.exec(line); if (item && !(item[3] === undefined && block?.type === "text")) {
      while (stack.length && at < stack[stack.length - 1].at + 2) { const s = stack[stack.length - 1]; if (stack.length === 1 || at > stack[stack.length - 2].at + 1) { s.at = Math.min(s.at, at); break; } stack.pop(); } if (!stack.length || at >= stack[stack.length - 1].at + 2) stack.push({ at, n: null }); const s = stack[stack.length - 1];
      const number = /^\d/.test(item[2]) ? +item[2].slice(0, -1) : null; s.n = number === null ? null : s.n !== null && number <= s.n ? s.n + 1 : number; const body = item[3] ?? "", task = TASK.exec(body); if (last && /^\[(?:[ xX]\]?)?\s*$/.test(body)) break;
      add({ type: "item", mark: number === null ? "•" : `${s.n}${item[2].slice(-1)}`, task: task ? task[1] !== " " : null, raw: task ? task[2] : body, level: stack.length - 1, line: i }); continue;
    }
    if (block && (block.type === "text" || block.type === "item")) { block.raw += `\n${block.type === "item" || block.level ? line.trim() : line.trimEnd()}`; continue; }
    while (stack.length && at < stack[stack.length - 1].at + 2) stack.pop(); add({ type: "text", raw: stack.length || at < 4 ? line.trim() : line.trimEnd(), level: stack.length, line: i });
  }
  return out;
}

const finish = (b, open) => {
  const { raw, ...rest } = b, made = { ...rest, open }; delete made.line; delete made.shut;
  if (b.type === "code") made.lines = raw ? raw.split("\n") : [""]; else if (b.type === "table") { const rows = raw.split("\n"); if (b.shut) { made.rows = rows.map((r) => cells(r).map((c) => inline(c))); made.align = b.align; } else { made.rows = null; made.count = rows.length - 1; } } else if (b.type !== "rule") made.spans = inline(raw, open); return made;
};
/** Reads a text again and again while it grows: only what is new is looked at. */
export function createReader() {
  let was = "", wasOpen = false, raws = [], made = [], keys = [];
  return (text, open = false) => {
    if (text === was && open === wasOpen) return made; let base = 0, keep = 0, from = 0;
    if (raws.length > 2 && text.startsWith(was)) for (let k = raws.length - 2; k > 0; k--) if (raws[k].clean) { keep = k; base = raws[k].at; from = raws[k].line; break; }
    const lines = text.slice(base).split("\n"), more = chop(lines, open), starts = [0]; for (const l of lines) starts.push(starts[starts.length - 1] + l.length + 1);
    // A block outside every list and quotation is a place where reading can begin again.
    for (const b of more) { b.at = base + starts[b.line]; b.line += from; b.clean = b.quote === 0 && b.level === 0 && b.type !== "item"; } if (keep && more[0]) more[0].gap = raws[keep].gap;
    raws = [...raws.slice(0, keep), ...more]; const old = made, oldKeys = keys; keys = keys.slice(0, keep); made = made.slice(0, keep);
    more.forEach((b, i) => { const k = keep + i, live = open && k === raws.length - 1, key = `${b.type}|${b.gap}|${b.quote}|${b.level}|${b.mark ?? b.lang ?? b.depth ?? ""}|${b.task}|${b.align}|${b.shut}|${live}|${b.raw}`; made.push(oldKeys[k] === key ? old[k] : finish(b, live)); keys.push(key); });
    was = text; wasOpen = open; return made;
  };
}
export const read = (text, open = false) => createReader()(text, open);
