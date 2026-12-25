// Everything with letters on it. Two layers, both in window pixels: `ink` stands on the big glass, stage.js gives it its glow and its slight curve; `paper` lies over the finished picture: tape, spines, keys, the notebook, the menu.
//   createPaper     sheets as large as they are seen: .at(rect), .draw(key, fn), .hit(x, y)
//   createBoard     the big glass: the conversation, and in the same place the one of a subagent that is visited
//   createPad       the notebook: your prompt, down the left page and then down the right one. A longer one goes to the big glass
//   createOptions   the answers of a question, as short lines right under it
//   windowOf, wholeOf   the tasks
import * as THREE from "three";
import { fold, rowOf } from "../../engine/edit.js";
import { quietRows } from "../../engine/fit.js";
import { fontVersion, onFonts, polyglot, TEXT } from "../../engine/fonts.js";
import { breakLines, cut, langOf, plain, head } from "../../engine/script.js";
import { createText, trim } from "../../engine/text.js";
import { CUTS, HAND, LOUD, POSTER, print, SAID, SHEET, typed, TYPED } from "./faces.js";
import { MARGIN, strip } from "./strip.js";
import { swap } from "./swap.js";
import { answer, string } from "./mark.js";

export * from "./faces.js";
export const LIGHT = "#ffe3ac", DIM = "#b8a47c", ASK = "#ffbd5c", GOOD = "#b4dc8c", BAD = "#ff9478"; // on the glass: warm phosphor
export const PENCIL = "#2a211b", FAINT = "#5d5043", MARKER = "#120d09", RED = "#8d1c12"; // on paper and tape
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), ease = (t) => { const k = clamp(t); return k * k * (3 - 2 * k); };
export const inside = (r, x, y, by = 0) => !!r && x >= r[0] - by && x <= r[2] + by && y >= r[1] - by && y <= r[3] + by;

// ---------------------------------------------------------------- sheets
export function createPaper() {
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(0, 1, 1, 0, -100, 100), all = new Set(); let W = 1, H = 1, ratio = 1;
  const offFonts = onFonts(() => { for (const s of all) s.stale(); });
  /** Lays a plane of size one on a rectangle of the window. */
  const lay = (mesh, [a, b, c, d]) => { mesh.position.set((a + c) / 2, H - (b + d) / 2, 0); mesh.scale.set(Math.max(0.01, c - a), Math.max(0.01, d - b), 1); };
  const sheet = (order = 10) => {
    const canvas = document.createElement("canvas"), g = trim(polyglot(canvas.getContext("2d")), CUTS); let map = null, key = null;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); mesh.renderOrder = order; mesh.visible = false; mesh.frustumCulled = false; scene.add(mesh);
    const s = {
      mesh, canvas, g, box: [0, 0, 0, 0], stale() { key = null; },
      /** Where it lies. The corner goes to a whole pixel of the screen, so that letters are not smeared over two. */
      at([a, b, c, d]) { const w = Math.max(1, Math.round((c - a) * ratio) / ratio), h = Math.max(1, Math.round((d - b) * ratio) / ratio); a = Math.round(a * ratio) / ratio; b = Math.round(b * ratio) / ratio; s.box = [a, b, a + w, b + h]; lay(mesh, s.box); mesh.visible = true; return s; },
      /** fn(g, w, h) draws in window pixels. It is only called when the key, the size or the sharpness is another one. */
      draw(name, fn) {
        const w = s.box[2] - s.box[0], h = s.box[3] - s.box[1], k = Math.max(1, ratio), cw = Math.max(1, Math.round(w * k)), ch = Math.max(1, Math.round(h * k)), id = `${cw} ${ch} ${name}`; if (id === key) return s; key = id;
        if (!map || canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; map?.dispose(); map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.generateMipmaps = false; map.minFilter = THREE.LinearFilter; mesh.material.map = map; mesh.material.needsUpdate = true; }
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cw, ch); g.setTransform(cw / w, 0, 0, ch / h, 0, 0); g.globalAlpha = 1; g.textBaseline = "alphabetic"; g.textAlign = "left"; fn(g, w, h); map.needsUpdate = true; return s;
      },
      hit: (x, y) => mesh.visible && inside(s.box, x, y), show(on) { mesh.visible = on; return s; }, set alpha(a) { mesh.material.opacity = a; if (a < 0.01) mesh.visible = false; }, drop() { all.delete(s); scene.remove(mesh); map?.dispose(); mesh.geometry.dispose(); mesh.material.dispose(); },
    };
    all.add(s); return s;
  };
  return { scene, camera, sheet, lay, resize(w, h, r) { W = w; H = h; ratio = r; camera.right = w; camera.top = h; camera.updateProjectionMatrix(); }, get size() { return [W, H]; }, get ratio() { return ratio; }, dispose() { offFonts(); for (const s of [...all]) s.drop(); } };
}

// The largest n up to `end` that still fits. Halving, because measuring a long text letter by letter stops the picture for minutes.
const longest = (end, fits) => { let a = 1, b = Math.max(1, end); while (a < b) { const m = (a + b + 1) >> 1; if (fits(m)) a = m; else b = m - 1; } return a; }, FAR = 600; // FAR: no row holds more letters
/** Text in rows no wider than w. most: how many; what does not fit ends in three dots. */
export const rowsOf = (g, text, w, most = Infinity) => {
  const over = (t) => g.measureText(t).width > w, out = [];
  for (const para of String(text).split("\n")) {
    if (out.length > most) break;
    if (!plain(para)) { out.push(...breakLines(para, over, langOf(para))); continue; } let line = "";
    for (let word of para.split(/\s+/)) { if (out.length > most) break; while (word.length > 1 && out.length <= most && over(word.slice(0, FAR))) { const n = longest(Math.min(FAR, word.length) - 1, (k) => !over(word.slice(0, k))); if (line) { out.push(line); line = ""; } out.push(word.slice(0, n)); word = word.slice(n); } const next = line ? `${line} ${word}` : word; if (over(next) && line) { out.push(line); line = word; } else line = next; } out.push(line);
  }
  if (out.length <= most) return out; const rows = out.slice(0, most); rows[most - 1] = fit(g, `${rows[most - 1]} ${out[most]}`, w, true); return rows;
};
export const fit = (g, text, w, more = false) => { if (text.length > FAR * 2) text = head(text, FAR * 2); if (!more && g.measureText(text).width <= w) return text; const n = longest([...text].length, (k) => g.measureText(cut(text, k)).width <= w), t = cut(text, n); return t.endsWith("…") ? t : `${t}…`; };
/** What was typed, on one line: `code` in the face of code, and an ellipsis where it does not fit. */
export const typedLine = (g, text, x, y, w, px, color) => { for (const [i, part] of text.split(/`([^`]+)`/).entries()) { if (!part) continue; g.font = i % 2 ? `400 ${px * 1.12}px ${TEXT}` : `400 ${px * POSTER}px ${LOUD}`; const t = fit(g, part, w), m = g.measureText(t).width, pad = i % 2 ? px * 0.16 : 0; if (pad) { g.fillStyle = MARKS.chip; g.beginPath(); g.roundRect(x, y - px * 0.92, m + 2 * pad, px * 1.24, px * 0.2); g.fill(); } g.fillStyle = i % 2 ? INK.code : color; g.fillText(t, x + pad, y); x += m + 2 * pad; w -= m + 2 * pad; if (t !== part || w < px) return; } };
// ---------------------------------------------------------------- the big glass
const INK = { you: "#ffc877", say: LIGHT, tool: DIM, dim: DIM, ask: ASK, option: LIGHT, code: "#ffd592", warn: ASK, ok: GOOD, add: GOOD, bad: BAD, cut: BAD };
// A tool call is a line between two thin rules, as on a set list. No box, no tag.
/** Which rows of calls are lit just now, by the id of the call: the paper at their end goes on with it. */ export const washed = new Map();
const TAIL = { px: 0 }; // room at the end of a row of calls, for the yellow paper
const PLATE = { fill: "rgba(0,0,0,0)", tag: "#0000", name: "#ffcf86", text: "#ecd2a0", note: "#c2ad84", run: "#ffb84d", ok: GOOD, bad: BAD, ask: ASK, off: DIM, skill: ["#4a3a1c", "#ffe3ac"], tail: () => TAIL.px,
  draw(g, { x, top, right, lh, px, state, first, last, on, call }) { washed.set(call?.id, on); if (on) { g.fillStyle = "rgba(255,200,110,.10)"; g.fillRect(x - 6, top, right - x + 12, lh); } g.fillStyle = state === "ask" ? "rgba(255,189,92,.75)" : state === "bad" ? "rgba(255,148,120,.6)" : "rgba(255,222,165,.36)"; const t = Math.max(1, px * 0.05); if (first) g.fillRect(x, top, right - x, t); if (last) g.fillRect(x, top + lh - t, right - x, t); } };
const MARKS = { ground: "rgba(255,214,140,.07)", chip: "rgba(255,214,140,.10)", head: "#fff0cc", strong: "#fff0cc", link: "#a9d3e8", quote: "#d6bf92", line: "#8d7c5b", key: "#ffb877", str: GOOD, num: "#a9d3e8", rem: "#a8956f", bold: 700, code: 400, answer };
const createSlate = (paper) => { const t = createText({ swap, colors: INK, panel: PLATE, marks: MARKS, size: [10, 10], page: [1600, 800], glow: 1, fade: [1, 1], words: { face: SAID, weight: 400, flush: true, scale: SHEET, code: SHEET * 0.98, bold: { ask: 700 }, own: { you: { face: LOUD, weight: 400, scale: POSTER, long: 0.8, code: SHEET * 0.98 } }, head: { face: LOUD, weight: 400, scale: POSTER }, small: { face: SAID, weight: 700, scale: 0.84 }, cuts: CUTS } }); t.shade.value = 0; t.mesh.children[0].visible = false; t.mesh.frustumCulled = false; t.mesh.renderOrder = 6; t.mesh.visible = false; t.mesh.material.toneMapped = false; paper.scene.add(t.mesh); return t; };
// What waits for the person, and what answers them, is also written where they are. Everything else stays in the main conversation.
const PERSONAL = /^(gate\.ask|gate\.answer|plan\.show|plan\.end|ask|ask\.answer|form|form\.end|link|withdraw|notice|connection|files|mcp|draft|editor|queue\.back|keys|history)$/;
const COMMON = "The timer of the second attempt stops the first one, so nothing is left to wait for."; // ordinary words, to know how wide a letter is

export function createBoard({ paper }) {
  const own = createSlate(paper), ruler = trim(document.createElement("canvas").getContext("2d"), CUTS); let guest = null, front = own, event = null, menus = () => false, area = null, wants = null, seen = null, rise = 0, px = 20, gone = 1, note = "", mark = [0, 0], letter = 0.5, listing = false, advice = "";
  const measure = () => { ruler.font = `400 ${SHEET * 100}px ${SAID}`; letter = ruler.measureText(COMMON).width / COMMON.length / 100; }, offFonts = onFonts(measure); measure(); // letter: as a share of the size of the writing
  const here = () => front !== own && (!event || PERSONAL.test(event.type)), talk = (n) => (...a) => { if (here()) front[n](...a); return own[n](...a); }, both = (n) => (...a) => { guest?.[n](...a); return own[n](...a); };
  const framed = (t) => { const flat = t.at; t.flat = flat; t.at = (x, y, b) => flat(...(board.through?.(x, y) ?? [x, y]), b); /* the hand that marks words points at the curved glass */ t.frame = () => (seen && t === front && area ? { at: seen, clip: [area[0], limit[0], area[2], limit[1]] } : null); return t; }; let limit = [0, 0]; framed(own); // for the hand that marks words: src/engine/marking.js
  const board = {
    own, get guest() { return guest; }, get front() { return front; }, /** Whose event the next words come from; null: the person asked for them. */ hear(e) { event = e; }, /** The theme may show a list by itself: it says true when it took it. */ set menus(fn) { menus = fn; },
    get prompt() { return front.prompt; }, get caret() { return front.caret; }, get wide() { return front.wide; }, get high() { return front.high; }, get typing() { return front.typing; }, get scrolled() { return front.scrolled; }, get cell() { return front.cell; }, get latest() { return front.latest; }, /** Does this call stand in the last row of calls, and is that in sight? */ says(id) { const c = front.cell; return !!c && c.top >= 0 && c.top < 1 && (c.call.id === id || c.call.calls?.some((x) => x.id === id)); }, /** Where the writing ends, in window pixels. */ get end() { return area ? area[3] - rise - (board.foot ? px * 1.42 * 0.3 : 0) : 0; }, get listing() { return listing; }, get advice() { return advice; }, get hint() { return note; }, get composed() { return mark; }, get mesh() { return front.mesh; }, plain: () => front.plain(), spot: () => front.spot(),
    ...Object.fromEntries(["add", "drop", "stream", "call", "settle"].map((n) => [n, talk(n)])), ...Object.fromEntries(["redraw", "write"].map((n) => [n, both(n)])),
    note(t) { note = t; both("note")(t); }, compose(a, b) { mark = [a, b]; both("compose")(a, b); }, clear() { own.clear(); }, quiet(keep) { own.quiet(keep); }, keep: () => own.keep(), restore(k) { own.restore(k); }, bring(what) { front.bring(what); }, dispose() { offFonts(); own.dispose(); guest?.dispose(); },
    menu(items, at, text) { const lit = !!menus(items, at, text); listing = !lit && (items.length > 0 || !!text); advice = lit ? text ?? "" : ""; if (lit) both("menu")([], 0, ""); else both("menu")(items, at, text); },
    /** From where to where the answer stands on the paper: allow, always, deny. Null when it is not in sight. */ span(choice) { if (!seen || !area) return null; let a = -1, b = -1; const step = px * 0.25, x = area[0] + 30 / Math.max(1.25, paper.ratio) + px * 0.45; /* inside the first letter: an answer takes a press only on its letters */ for (let y = limit[0]; y < limit[1]; y += step) { const c = board.pick(x, y); if (c?.line && c.name === "answer" && c.payload?.choice === choice) { if (a < 0) a = y; b = y; } else if (a >= 0) break; } if (a < 0) return null; const on = (y) => { const c = board.pick(x, y); return !!c?.line && c.payload?.choice === choice; }; for (let i = 0; i < step && on(a - 1); i++) a--; for (let i = 0; i < step && on(b + 1); i++) b++; return [a, b]; }, unfold: (id, cell) => front.unfold(id, cell), leap: (by) => front.leap(by), scroll: (by) => front.scroll(by), light: (what) => front.light(what),
    /** Does anything that the person said stand in sight? */ asked() { if (!seen || !limit[1]) return true; for (let y = limit[0] + px * 0.7; y < limit[1]; y += px * 1.2) { const p = front.flat(seen[0] + 40, y, { left: 0, top: 0, width: 1, height: 1 }); if (p?.of?.kind === "you" && !p.past) return true; } return false; },
    /** Where the first line that is in sight begins, in window pixels. */ get first() { if (!seen || !limit[1]) return 0; const box = { left: 0, top: 0, width: 1, height: 1 }, gone = (y) => { const p = front.flat(seen[0] + 40, y, box); return !p || p.past; }; let y = limit[0]; const step = px * 0.4; while (y < limit[1] && gone(y)) y += step; for (let i = 0; i < 5; i++) if (!gone(y - step / 2 ** (i + 1))) y -= step / 2 ** (i + 1); return y; },
    set away(on) { own.away = on; if (guest) guest.away = on; }, set only(what) { own.only = what; if (guest) guest.only = what; },
    /** Another conversation in the same place, or with false the main one again. */
    turn(on) { if (on && !guest) guest = framed(createSlate(paper)); const to = on ? guest : own; if (to === front) return; const [from, at] = front.caret; to.write(front.prompt, at, from); front = to; gone = 0; },
    /** Everything anew: tell() writes it on the guest's sheet. */ fill(tell) { guest.clear(); tell(); guest.typed = 1e9; },
    /** Where the words stand. want: how many letters in a line, 70 to 90; least: the smallest writing that can still be read. */
    lay(rect, want, least, exact = 0, most = Infinity) {
      const w = rect[2] - rect[0], k = Math.max(1.25, paper.ratio), side = 74 / k; px = exact || Math.max(least, Math.min(most, (w - side) / (want * letter))); /* most: in a wide, low window the height decides, or only a few lines fit */ const wide = exact ? w : Math.min(w, letter * px * 108 + side); /* a command that waits for an answer may use all of it */ const lh = px * 1.42, more = board.foot ? lh * 0.3 + 34 / k : 0; /* the engine leaves more than a line free above the words, and room for a prompt under them, which here stands on the pad */ limit = [rect[1], rect[3] + 2]; area = [rect[0], rect[1] - lh * 1.05, rect[0] + wide, rect[3] + more]; wants = [Math.round(wide * k), Math.max(60, Math.round((area[3] - area[1]) * k))]; board.zoom = (px * k) / 10; /* the sheet gets this size in update: a frame may lay it twice, first to see what fits */
    },
    /** Room at the end of the rows of calls, in points. */ set tail(v) { const k = Math.max(1.25, paper.ratio), px_ = Math.round(v * k); if (px_ !== TAIL.px) { TAIL.px = px_; own.redraw(); guest?.redraw(); } }, get tail() { return TAIL.px / Math.max(1.25, paper.ratio); },
    zoom: 1, foot: false, /** true: the words stand at the foot, right above the answers. */ low: false, /** How many letters fit in a line. */ get letters() { return area ? (area[2] - area[0] - 74 / Math.max(1.25, paper.ratio)) / (letter * px) : 0; }, get size() { return px; }, get area() { return area; }, /** Pixels of the sheet for a point of the window. */ get scale() { return Math.max(1.25, paper.ratio); }, /** How many rows of a text there would be at this size of writing. */ rows: (text, size, mono) => { const n = Math.max(20, (area[2] - area[0] - 60) / (size * (mono ? 0.52 : letter)) - 4 /* a line ends with a whole word */); return String(text ?? "").split("\n").reduce((k, l) => k + Math.max(1, Math.ceil(l.length / n)), 0); },
    pick(x, y) { if (!inside(seen, x, y) || !front.mesh.visible) return null; const uv = { x: (x - seen[0]) / (seen[2] - seen[0]), y: (y - seen[1]) / (seen[3] - seen[1]) }; return front.pick({ intersectObject: () => [{ uv }] }); },
    update(dt, { idle, shown = 1, still = false }) { gone = still ? 1 : Math.min(1, gone + dt / 0.3); for (const t of [own, guest]) if (t) { t.mesh.visible = t === front && shown * gone > 0.01 && !!area; t.mesh.material.opacity = shown * gone; if (wants && (t.sheet.width !== wants[0] || t.sheet.height !== wants[1])) { [t.sheet.width, t.sheet.height] = wants; t.mesh.material.map.dispose(); t.redraw(); } } front.update(dt, 0, idle, board.zoom); if (!area) return; const free = (1 - front.area.top) * (area[3] - area[1]) - px * 1.42 * 1.3; rise = board.low ? 0 : Math.max(0, Math.round(free * paper.ratio) / paper.ratio); /* the words begin at the top of the board, and the next line comes under them */ seen = [area[0], area[1] - rise, area[2], area[3] - rise]; paper.lay(front.mesh, seen); },
  };
  return board;
}

// ---------------------------------------------------------------- the tasks
/** Which of a long list are shown: always the one at work, the last one that is done, and what comes next. */
export const windowOf = (tasks, most) => { if (tasks.length <= most) return { from: 0, to: tasks.length }; const at = tasks.findIndex((t) => !t.done), from = clamp(at < 0 ? tasks.length - most : at - 1, 0, tasks.length - most); return { from, to: from + most }; };
/** Everything that is on, as Markdown, for the paper. */
export const wholeOf = (s) => {
  const line = (t) => `${t ?? ""}`.replace(/\s+/g, " ").trim().slice(0, 1000), all = s.tasks ?? [], at = all.findIndex((t) => t.active && !t.done), now = at < 0 ? all.findIndex((t) => !t.done) : at, part = (name, list) => (list?.length ? `### ${name}\n\n${list.map((t) => `- ${line(t)}`).join("\n")}` : "");
  return [`## Tasks${all.length ? ` ${all.filter((t) => t.done).length} of ${all.length}` : ""}`, all.length ? all.map((t, i) => `- [${t.done ? "x" : " "}] ${i === now ? `${line(t.text)} **(at work)**` : line(t.text)}`).join("\n") : "No tasks yet.", s.goal && part("Goal", [s.goal.text]), part("Skills in use", s.skills), part("Background commands", [...(s.spells?.values() ?? [])].map((e) => e.name)), part("Queued: read at the next step", s.queue)].filter(Boolean).join("\n\n");
};

// ---------------------------------------------------------------- a flat label for a model
/** A picture of w by h points at k pixels a point, premultiplied, for a body that bends and lights it itself. draw() gives the texture; fn is only called when the name or the size is another one. */
export const flat = () => {
  const canvas = document.createElement("canvas"), g = polyglot(canvas.getContext("2d")); let map = null, key = null; const off = onFonts(() => { key = null; });
  return { draw(name, w, h, k, fn) { const cw = Math.max(1, Math.round(w * k)), ch = Math.max(1, Math.round(h * k)), id = `${cw} ${ch} ${name}`; if (id === key) return map; key = id; if (!map || canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; map?.dispose(); map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.NoColorSpace; map.premultiplyAlpha = true; map.generateMipmaps = false; map.minFilter = THREE.LinearFilter; } g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cw, ch); g.setTransform(cw / w, 0, 0, ch / h, 0, 0); g.globalAlpha = 1; fn(g, w, h); map.needsUpdate = true; return map; }, dispose() { off(); map?.dispose(); } };
};

// ---------------------------------------------------------------- the notebook
const BESIDE = 60, ROW = 1.30, INKED = "#120b07"; // BESIDE: the ribbon lies on the right page, its lines begin beside it. ROW: from line to line, for one size of the letters
/** How far apart the lines of the notebook are, in flat points: the letters stay readable in a small window. u: size of a point of the layout. */
export const ruled = (u) => Math.max(13 / u, 21) * ROW;
export function createPad({ paper, book }) {
  const canvas = document.createElement("canvas"), g = polyglot(canvas.getContext("2d")), slip = paper.sheet(13); let map = null, key = null, blink = 0, cols = 18, spot = null, was = ""; const off = onFonts(() => { key = null; });
  /** The caret: one stroke of the pen, thinner at its lower end. */
  const stroke = (x, y, px) => { g.beginPath(); g.moveTo(x + px * 0.085, y - px * 0.84); g.quadraticCurveTo(x + px * 0.045, y - px * 0.3, x + px * 0.005, y + px * 0.20); g.quadraticCurveTo(x - px * 0.02, y + px * 0.23, x - px * 0.045, y + px * 0.19); g.quadraticCurveTo(x - px * 0.055, y - px * 0.3, x - px * 0.035, y - px * 0.82); g.quadraticCurveTo(x + px * 0.03, y - px * 0.90, x + px * 0.085, y - px * 0.84); g.fill(); };
  return {
    get cols() { return cols; }, get rows() { return book.rule.rows ?? 5; }, get spot() { return spot; }, fits: (text) => fold(text, cols).length <= (book.rule.rows ?? 5) * 2, tear() { book.turn(); }, dispose() { off(); map?.dispose(); },
    update(dt, { text, caret: [a, b], compose: [c0, c1], hint, note, on, rect, shown = 1, still }) {
      const u = (rect[2] - rect[0]) / 620, P = book.sheet, R = book.rule, rows_ = R.rows ?? 5, px = R.step / ROW, K = clamp(u * paper.ratio * 1.15, 1, 4); if (text === "" && was.length > 1 && !still) book.keep(); blink = text === was ? blink + dt : 0; was = text;
      const cw = Math.round(P.w * 2 * K), ch = Math.round(P.h * K), mono = `400 ${px}px ${TYPED}`; if (!map || canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; map?.dispose(); map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.NoColorSpace; map.premultiplyAlpha = true; map.generateMipmaps = false; map.minFilter = THREE.LinearFilter; key = null; book.words(map); }
      g.font = mono; const wide = g.measureText("m").width; cols = Math.max(10, Math.floor(Math.min(R.right - R.left, P.w - 18 - BESIDE) / wide));
      const lit = still || Math.floor(blink * 2) % 2 === 0, rows = fold(text, cols), here = rowOf(rows, b), from = Math.min(a, b), to = Math.max(a, b), page = (i) => (i < rows_ ? 0 : 1), left = (i) => (page(i) ? BESIDE : R.left), base = (i) => R.first + (i % rows_) * R.step - px * 0.03, id = `${cw}|${px}|${text}|${a}|${b}|${c0}|${c1}|${lit && on}|${hint}`;
      if (id !== key) {
        key = id; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cw, ch); g.setTransform(cw / (P.w * 2), 0, 0, ch / P.h, 0, 0); g.globalAlpha = 1; g.textBaseline = "alphabetic"; g.textAlign = "left"; const x0 = (i) => page(i) * P.w + left(i);
        if (!text && hint) { let e = px * 1.10; const room = R.right + 4 - R.left - px * 0.5, lines = () => { g.font = `400 ${e}px ${HAND}`; return quietRows(g, hint, room, Math.min(3, rows_)); }; while (lines().length > 2 && e > px * 0.93) e -= px * 0.04; lines().forEach((r, i) => scrawl(g, r, x0(i) + px * 0.5, base(i), e, INKED)); } g.font = mono; g.lineWidth = px * 0.055; g.lineJoin = "round";
        rows.slice(0, rows_ * 2).forEach((l, i) => {
          const y = base(i), at = (n) => x0(i) + g.measureText(text.slice(l.from, n)).width; if (from < to && to > l.from && from < l.to) { g.fillStyle = "rgba(214,150,60,.45)"; g.fillRect(at(Math.max(from, l.from)), y - px * 0.86, at(Math.min(to, l.to)) - at(Math.max(from, l.from)), px * 1.12); }
          const t = text.slice(l.from, l.to); g.fillStyle = g.strokeStyle = INKED; g.fillText(t, x0(i), y); g.strokeText(t, x0(i), y); g.fillStyle = RED; if (c0 < c1 && c1 > l.from && c0 < l.to) g.fillRect(at(Math.max(c0, l.from)), y + px * 0.15, at(Math.min(c1, l.to)) - at(Math.max(c0, l.from)), Math.max(1.2, px * 0.07)); if (i === here && lit && on) stroke(at(b), y, px);
        }); map.needsUpdate = true;
      }
      book.ink(shown * book.clear); const row = rows[here] ?? rows[0], n = Math.min(rows_ * 2 - 1, here); g.font = mono; const x = left(n) + g.measureText(text.slice(row.from, b)).width, top = book.at(page(n), x, base(n) - px * 0.9), foot = book.at(page(n), x, base(n) + px * 0.25); spot = { x: top[0], top: top[1], high: foot[1] - top[1] };
      // A hint that comes while something stands in the notebook gets a strip of its own on the upper edge.
      if (text && note) { const w = rect[2] - rect[0], e = Math.max(12, px * u * 0.95); const long = Math.min(w, (() => { g.font = `400 ${e}px ${HAND}`; return g.measureText(note).width; })() + e * 2.4); slip.at([rect[0] + w * 0.06 - e * 0.5, rect[1] - e * 2.2, rect[0] + w * 0.06 + long + e * 0.5, rect[1] + e * 0.65]); slip.draw(note, (g, sw, sh) => tape(g, sw / 2, sh / 2, sw - e, e * 1.85, { seed: 41, age: 0.35, write: (o) => { o.font = `400 ${e}px ${HAND}`; scrawl(o, fit(o, note, sw - e * 2.8), 0, e * 0.33, e, "#000000", "center"); } })); slip.alpha = shown; } else slip.show(false);
    },
  };
}

// ---------------------------------------------------------------- a marker
const roll = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }, seedOf = (t) => { let n = 2166136261; for (const c of t) n = Math.imul(n ^ c.codePointAt(0), 16777619); return n >>> 0; };
export { seedOf };
/** Writing by hand with a felt pen: no letter is the same twice, the line wanders a little, and the ink is not even. The same words always look the same. */
export const scrawl = (g, text, x, y, px, color, align = "left") => {
  g.save(); g.font = `400 ${px}px ${HAND}`; g.textAlign = "left"; g.fillStyle = g.strokeStyle = color; g.lineJoin = g.lineCap = "round"; const w = g.measureText(text).width, x0 = align === "center" ? x - w / 2 : align === "right" ? x - w : x, r = roll(seedOf(text)), base = g.globalAlpha, list = plain(text) ? [...text] : [text]; let before = "", drift = 0, ink = 0.9;
  for (const c of list) { const at = g.measureText(before).width; before += c; if (c === " ") { drift *= 0.4; continue; } drift = clamp(drift + (r() - 0.5) * 0.045, -0.05, 0.05); ink = clamp(ink + (r() - 0.45) * 0.22, 0.74, 1); const big = 1 + (r() - 0.5) * 0.09; g.save(); g.translate(x0 + at, y + drift * px); g.rotate((r() - 0.5) * 0.07); g.transform(big, 0, -0.10 - r() * 0.06, big, 0, 0); g.globalAlpha = base * ink; g.lineWidth = px * (0.022 + r() * 0.030); g.fillText(c, 0, 0); g.strokeText(c, 0, 0); g.restore(); }
  g.restore();
};
// ---------------------------------------------------------------- tape
const below = document.createElement("canvas"), over = document.createElement("canvas"); let own = null; const pen = () => (own ??= polyglot(over.getContext("2d", { willReadFrequently: true }))) /* once: it wraps the pen, and wrapped anew for every strip each word would take longer than the one before */, rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
/** A strip of masking tape round (x, y), w long and h wide, in window pixels; it needs h * MARGIN of room on every side. write(g): what stands on it, drawn round (0, 0) in black; the ink sinks into the paper. How it is made: strip.js. */
export const tape = (g, x, y, w, h, { seed = 1, tilt = 0, color = MARKER, write = null, ...more } = {}) => {
  const t = g.getTransform(), k = t.a || 1, room = h * MARGIN + 1, s = Math.abs(Math.sin(tilt)), X = Math.floor((x - w / 2 - room - (s * h) / 2) * k + (t.e || 0)), Y = Math.floor((y - h / 2 - room - (s * w) / 2) * k + (t.f || 0)), W = Math.ceil((w + 2 * room + s * h) * k) + 1, H = Math.ceil((h + 2 * room + s * w) * k) + 1, cx = x * k + (t.e || 0) - X, cy = y * k + (t.f || 0) - Y; let ink = null;
  if (write) { over.width = W; over.height = H; const o = pen(); o.setTransform(k, 0, 0, k, cx, cy); o.rotate(tilt); o.fillStyle = o.strokeStyle = "#000000"; o.textBaseline = "alphabetic"; write(o); const d = o.getImageData(0, 0, W, H).data; ink = new Float32Array(W * H); for (let i = 0; i < ink.length; i++) ink[i] = d[i * 4 + 3] / 255; }
  below.width = W; below.height = H; below.getContext("2d").putImageData(new ImageData(strip(W, H, cx, cy, w * k, h * k, { seed, tilt, ink, inkColor: rgb(color), ...more }), W, H), 0, 0); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(below, X, Y); g.restore();
};

// ---------------------------------------------------------------- the answers of a question
export function createOptions({ paper }) {
  const sheets = [], ruler = trim(polyglot(document.createElement("canvas").getContext("2d")), CUTS); let up = 0, high = 0, plan = null, last = "";
  const measure = (a, w, px) => a.options.map((o, i) => { ruler.font = typed(px, 700); const name = rowsOf(ruler, o, w - px * 3.4); ruler.font = typed(px * 0.9); const detail = a.details?.[i] ? rowsOf(ruler, a.details[i], w - px * 3.4) : []; return { name, detail, h: (name.length * 1.24 + detail.length * 1.08 + 0.9) * px + 6 }; });
  return {
    /** How high all of them stand on this part of the board; need: what the question above them takes. null: they do not fit, so the whole question stays there as text, where it can be scrolled. */
    lay(a, rect, size, need = 0) { if (!a?.options.length) { plan = null; last = ""; return (high = 0); } const w = rect[2] - rect[0], h = rect[3] - rect[1], key = [fontVersion(), w, h, size, need, a.question, ...a.options, ...(a.details ?? [])].join("|"); if (key === last) { if (plan) Object.assign(plan, { a, rect }); return high; } last = key; for (const k of [1, 0.9, 0.8, 0.72]) { const px = size * k, list = measure(a, w, px), sum = list.reduce((n, o) => n + o.h, 0); if (px >= 12 && sum <= Math.min(h * 0.7, h - need)) { plan = { a, rect, px, list }; return (high = sum); } } plan = null; return (high = null); },
    get up() { return up > 0.5 && !!plan; }, pick(x, y) { return plan && up > 0.5 ? plan.list.findIndex((_, i) => sheets[i]?.hit(x, y)) : -1; },
    update(dt, { on, hot, chosen, still, shown = 1 }) {
      up = still ? (on && plan ? 1 : 0) : damp(up, on && plan ? 1 : 0, 14, dt); if (!plan || up < 0.02) { for (const s of sheets) s.show(false); return; } const { a, rect, px, list } = plan; let y = a.top ?? rect[3] - high;
      list.forEach((o, i) => {
        const s = (sheets[i] ??= paper.sheet(9)), lit = hot === i, marked = chosen.has(i), v = y + (1 - up) * 12 * (i + 1); s.at([rect[0], v, rect[2], v + o.h]); y += o.h;
        s.draw(`${a.options[i]}|${a.details?.[i]}|${lit}|${marked}|${a.multi}`, (g, w, h) => {
          if (marked) { g.fillStyle = "rgba(255,200,110,.11)"; g.beginPath(); g.roundRect(2, 1, w - 4, h - 3, 5); g.fill(); }
          const cx = px * 1.5, cy = px * 1.12, r = px * 0.62; g.strokeStyle = g.fillStyle = ASK; g.lineWidth = Math.max(1.4, px * 0.09); const send = a.send === i; if (!send) { g.beginPath(); if (a.multi) g.roundRect(cx - r, cy - r, r * 2, r * 2, px * 0.2); else g.arc(cx, cy, r, 0, 7); if (marked) g.fill(); else g.stroke(); g.fillStyle = marked ? "#0a0d0c" : ASK; g.font = typed(px * 0.8, 700); g.textAlign = "center"; g.fillText(`${i + 1}`, cx, cy + px * 0.28); g.textAlign = "left"; }
          g.fillStyle = send ? ASK : LIGHT; g.font = typed(px, 700); o.name.forEach((t, k) => g.fillText(t, px * 2.7, px * (1.45 + k * 1.24))); if (lit) { const k = o.name.length - 1; string(g, px * 2.7, px * 2.7 + g.measureText(o.name[k]).width, px * (1.45 + k * 1.24), px); } g.fillStyle = DIM; g.font = typed(px * 0.9); o.detail.forEach((t, k) => g.fillText(t, px * 2.7, px * (1.45 + o.name.length * 1.24 - 0.1 + k * 1.08)));
        }); s.alpha = up * shown;
      });
      for (let i = list.length; i < sheets.length; i++) sheets[i].show(false);
    },
  };
}
