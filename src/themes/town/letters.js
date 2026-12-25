// The row under the board: 56 cards that are always there, and only those whose letter is another one turn. A card without a letter is blank, and blank is a value like any letter. So that a small difference stays a small difference, everything has its own field: the name
// of the tool, what it works on, and at the right the counts and the time.
//   fieldsOf(n)                 how n cells are shared: { name, from, detail, note }
//   nameOf(name, w)             the name of a tool in w cells        pathOf(path, w, last)  a path in w cells, cut in the middle, the same for all files of a folder
//   cellsOf(say, n, memory)     what stands in n cells: { name, detail, note, line, time, tone } -> [{ s, ink, wide }]. A Chinese letter or an emoji takes two cells and is one card
//   turning(old, next)          a Set: which cards turn. They all begin together and land together
//   createLetters({ ink, still, say })   show(what), at(rect, cells), update(dt), view: what the stage needs to turn them
import { columns, cut, graphemes } from "../../engine/script.js";
import { C, EVEN } from "./sheets.js";

export const FALL = 0.27; const SETTLE = 0.09;
export const TURN = FALL + SETTLE, REST = 0.55; // s: one turn, the same for every card; and from the start of one turn to the start of the next at least, so that a burst of calls does not flicker
/** How far a turn is after t seconds, 0 to 1. The stage lets the leaf land at 0.78 and settle after that. It starts slowly, and eases off a little before it lands: at one speed it looked abrupt. */
export const turnAt = (t) => { if (t >= TURN) return 1; if (t >= FALL) return 0.78 + (0.22 * (t - FALL)) / SETTLE; const u = Math.max(0, t) / FALL; return 0.78 * (0.6 * u * u * (3 - 2 * u) + 0.4 * u * u) ** (1 / 1.65); };
export const TONES = { name: C.amber, text: "#f4e8cb", note: "#d6cfbd", ok: "#bfe3a4", add: "#bfe3a4", cut: "#f7b7a4", bad: "#f7b7a4", ask: "#f5cf78", run: "#f5cf78", off: "#d6cfbd" };
const NAMES = { MultiEdit: "MultiEdit", BashOutput: "Output", ToolSearch: "Tools", NotebookEdit: "Notebook", Background: "Runs" }, FILES = /^(Read|Edit|Write|MultiEdit|NotebookEdit|Patch|(read|edit|write)_file)$/, one = (t) => `${t ?? ""}`.slice(0, 2000).replace(/\s+/g, " ").trim();
export const fieldsOf = (n) => { const name = n >= 40 ? 9 : Math.max(3, Math.floor(n * 0.2)), note = n >= 40 ? 11 : n >= 24 ? 7 : 0, from = name + 1; return { name, from, note, detail: Math.max(0, n - from - (note ? note + 2 : 0)) }; };
/** A long name keeps its first whole words; the name of one tool is always the same. */
export const nameOf = (name, w) => { const t = one(name), known = Object.hasOwn(NAMES, t) ? NAMES[t] : t; if (columns(known) <= w) return known; const parts = known.match(/[A-Z]+(?![a-z])|[A-Z]?[^A-Z\s_-]+|[\s_-]+/g) ?? []; let out = ""; for (const p of parts) { if (columns(out + p) > w) break; out += p; } out = out.replace(/[\s_-]+\S{0,2}$/, "").trim(); return columns(out) > 2 ? out : cut(known, w); };
const start = (list, w) => { let n = 0, wide = 0; while (n < list.length && wide + columns(list[n]) <= w) wide += columns(list[n++]); return list.slice(0, n).join(""); }, end = (list, w) => { let n = list.length, wide = 0; while (n > 0 && wide + columns(list[n - 1]) <= w) wide += columns(list[--n]); return list.slice(n).join(""); };
/** last: { dir, w, head } of the path before. While the folder is the same the cut stays where it was, so the files of one folder begin at the same cell. Gives { text, dir, w, head }; head null: whole. */
export function pathOf(path, w, last = null) {
  const t = one(path), at = Math.max(t.lastIndexOf("/"), t.lastIndexOf("\\")), dir = at > 0 ? t.slice(0, at) : "", file = at > 0 ? t.slice(at) : t, wide = columns(file.slice(0, 1000)), kept = last && dir && last.dir === dir && last.w === w ? last.head : null, said = (head) => ({ text: `${head}…${file}`, dir, w, head });
  if (kept !== null && columns(kept) + 1 + wide <= w) return said(kept); if (columns(t) <= w) return { text: t, dir, w, head: null };
  if (w - 1 - wide >= 3 && dir) { const room = w - 1 - Math.max(wide, Math.min(14, Math.floor(w * 0.45))), h = start(graphemes(`${dir}${file[0]}`.slice(0, 400)), room), cutAt = Math.max(h.lastIndexOf("/"), h.lastIndexOf("\\")); return said(cutAt >= h.length * 0.4 && cutAt > 0 ? h.slice(0, cutAt + 1) : h); } // at the end of a folder when there is one near
  const name = dir ? `…${file}` : t, list = graphemes(name.length > 900 ? name.slice(0, 450) + name.slice(-450) : name), tail = Math.ceil((w - 1) * 0.6); return w < 4 ? { text: cut(name, w), dir, w, head: null } : { text: `${start(list, w - 1 - tail)}…${end(list, tail)}`, dir, w, head: null }; // the name of the file alone is too long
}
const put = (row, at, text, ink) => { for (const s of graphemes(text)) { const wide = columns(s) > 1; if (!columns(s)) continue; if (at + (wide ? 1 : 0) >= row.length) break; row[at] = { s: s === " " ? "" : s, ink, wide }; if (wide) row[at + 1] = { s: "", ink, half: true }; at += wide ? 2 : 1; } return at; };
/** memory: an object that keeps the last path. */
export function cellsOf(what, n, memory = {}) {
  const row = Array.from({ length: n }, () => ({ s: "", ink: "text" })); if (!what || n < 4) return row; const F = fieldsOf(n); put(row, 0, nameOf(what.name, F.name), what.live === false ? "note" : "name");
  const line = one(what.line ?? (what.time ? "" : what.note)), time = one(what.time), side = !F.note || !(line || time) ? 0 : (!time && what.line ? F.note : Math.min(F.note, Math.max(6, columns(time || line)))) + 2, free = n - F.from - side; // what a command may use: all, but for what really stands at the right
  const detail = one(what.detail), wide = what.tone === "ask" ? Math.max(free, F.detail) : F.detail, who = /^([^/\\]{1,24}?: )(\S*[/\\]\S*)$/.exec(detail), path = who ? who[2] : detail, before = who ? cut(who[1], Math.max(0, wide - 12)) : ""; let text = ""; if (F.detail > 3) { if (path && (who || /^\S*[/\\]\S*$/.test(path) || (FILES.test(what.name) && (/[/\\]/.test(path) || !/\s/.test(path))))) { memory.path = pathOf(path, wide - columns(before), memory.path); text = before + memory.path.text; } else text = cut(detail, Math.max(free, F.detail)).replace(/\d+…$/, "…"); /* the cut of a path stays where it is; a command is cut at its end only and never inside a number, so a time that comes turns no more cards than it needs */ put(row, F.from, text, "text"); }
  if (F.note) { // it may use what the path leaves free, but the path never makes room for it
    const room = Math.max(Math.min(F.note, Math.max(0, side - 2)), n - F.from - columns(text) - 2), left = room - (time ? columns(time) + 2 : 0), note = !line ? time : !time ? cut(line, room) : left >= 12 ? `${cut(line, left)}, ${time}` : time, m = /^(\+\d+) (-\d+)$/.exec(note), at = n - columns(note);
    if (note && columns(note) <= room) { if (m) { put(row, at, m[1], "add"); put(row, at + m[1].length + 1, m[2].replace("-", "−"), "cut"); } else put(row, at, note, what.tone ?? "note"); }
  }
  return row;
}
const same = (a, b) => a.s === b.s && !!a.wide === !!b.wide && !!a.half === !!b.half, EMPTY = { s: "", ink: "text" };
/** Letter to blank and blank to letter turn like any other change, blank to blank never. Another colour alone turns nothing. Both halves of a wide letter go together. */
export function turning(old, next) {
  const set = new Set(); next.forEach((c, i) => { if (!same(old[i] ?? EMPTY, c)) set.add(i); }); for (let more = true; more; ) { more = false; for (const i of [...set]) for (const row of [old, next]) for (const j of [row[i]?.wide ? i + 1 : -1, row[i]?.half ? i - 1 : -1]) if (j >= 0 && !set.has(j)) { set.add(j); more = true; } } return set;
}
/** Only numbers went on: the time, or so many of so many. */
export const counted = (a, b) => { const f = (t) => one(t).replace(/\d+/g, "0"); return f(a) === f(b); };

/** ink: see ink.js. The letters are made here, each in the middle of its cell; the cards they stand on belong to the stage. */
export function createLetters({ ink, still, say = () => {} }) {
  const s = ink.paper.sheet(9), blank = (n) => Array.from({ length: n }, () => EMPTY), memory = {}, rest = []; let n = 0, now = [], old = [], moves = null, t = TURN, want = null, asked = "", seen = "", rect = null, base = null, note = "", since = 9, begun = 9, turned = 0, cards = 0, quiet = true;
  const start = (cells, sudden) => { const list = turning(now, cells); if (!list.size) { now = cells; return; } old = now; now = cells; if (still || sudden) { moves = null; t = TURN; return; } ink.swap(); moves = list; t = 0; begun = 0; turned++; cards = list.size; };
  const seenAs = (list) => list.map((c) => ({ letter: c.s, color: TONES[c.ink] ?? TONES.text, wide: !!c.wide, half: !!c.half })); let news = [], olds = [], of = null; const fill = () => { if (of !== now) { of = now; news = seenAs(now); olds = seenAs(old); } if (rest.length !== n) { rest.length = n; rest.fill(1); } }; // every card, always: also before the first call
  const api = {
    get cells() { return now; }, get text() { return now.map((c) => (c.half ? "" : c.s || " ")).join("").trim(); }, get busy() { return t < TURN; }, get turned() { return turned; }, /** How many cards the last change turned. */ get cards() { return cards; }, get rect() { return rect; }, hit: (x, y) => s.hit(x, y),
    at(r, count) { rect = r; if (count !== n) { n = count; now = blank(n); old = now; moves = null; t = TURN; seen = ""; quiet = true; memory.path = null; } fill(); },
    /** What the row says from now on: {id, name, detail, note, tone, live, tick}. id: the call; another one is worth a clatter. tick: it is still running, and only its time or its last output goes on. null: nothing. */
    show(what) { want = what; asked = what ? [what.id, what.name, what.detail?.length > 300 ? what.detail.slice(0, 300) + what.detail.length : what.detail, what.note, what.line, what.time, what.tone, what.live].join("|") : ""; }, hush() { quiet = true; },
    update(dt, { shown = 1 } = {}) {
      if (!rect || !n) return; since += dt; begun += dt; if (t < TURN) t = Math.min(TURN, t + dt); const id = want?.id ?? null, ticks = !quiet && id === base && !!want?.tick; if (asked === seen) quiet = false; // it stands: what comes from now on is news
      if (t >= TURN && begun >= REST && asked !== seen && (!ticks || since > 0.95)) { seen = asked; since = 0; const told = [want?.line, want?.time, want?.note].join("|"), silent = quiet || (ticks && !counted(told, note)); note = told; start([EMPTY, ...cellsOf(want, n - 2, memory), EMPTY], silent); if (!quiet && id !== base && id !== null) say("clatter"); base = id; quiet = false; } // a turn always lands first; newer calls wait, and only the newest of them comes next. What a running call counts comes once a second; another text of its output is simply there
      fill();
      s.at(rect).draw(now.map((c) => `${c.s}${c.ink}${c.wide ? 2 : c.half ? 0 : 1}`).join("|"), (g, w, h) => { const one = w / n, px = Math.min(h * 0.66, one * 1.52); g.font = `500 ${px}px ${EVEN}`; g.textAlign = "center"; now.forEach((c, i) => { if (c.half || !c.s) return; g.fillStyle = TONES[c.ink] ?? TONES.text; g.save(); g.translate((i + (c.wide ? 1 : 0.5)) * one, 0); g.scale(0.88, 1); g.fillText(c.s, 0, h / 2 + px * 0.27); g.restore(); /* narrow enough for the card, and in its middle */ }); }).alpha = shown; ink.aim(rect);
    },
    /** For the stage, see view.js: every cell with its new and its old letter, how far it has turned, and `flips`: only the cards that turn. */
    get view() { const on = t < TURN && moves; return { rect: ink.rect, count: n, fit: true, cells: news, was: olds, turns: on ? rest.map((_, i) => (moves.has(i) ? turnAt(t) : 1)) : rest, flips: on ? rest.map((_, i) => (moves.has(i) ? { old: olds[i].letter, new: news[i].letter, color: news[i].color, start: 0 } : null)) : [], map: ink.map, old: ink.old }; },
  };
  return api;
}
