// Everything with letters on it. There are two layers of it, both in window pixels: `ink` is printed into the paper, the enamel and the cloth by stage.js, so it has their grain and light and an arm lies over it;
// `glass` lies over the finished picture: the menu, the hints, the lists.
//   createPaper     sheets as large as they are seen: .at(rect), .draw(key, fn), .hit(x, y)
//   createBoard     the baking paper: the conversation, and in the same place the one of a subagent that is visited
//   createPad       the order pad: your prompt, three lines. A longer one goes to the paper
//   createOptions   the answers of a question, as short lines right under it
//   windowOf, wholeOf   the tasks
import * as THREE from "three";
import { fold, rowOf } from "../../engine/edit.js";
import { quietRows } from "../../engine/fit.js";
import { LABEL, onFonts, polyglot, TEXT } from "../../engine/fonts.js";
import { breakLines, cut, langOf, plain, head } from "../../engine/script.js";
import { createText } from "../../engine/text.js";
import { lettersThere } from "./letters.js";
import { HAND, ROUND, scrap } from "./scrap.js"; // it takes INKED and clamp from here, but only when it draws
import { swap } from "./swap.js";

/** The agent that is running, by its own name. */
export const agentOf = (state) => (state.session.agent === "codex" ? "Codex" : "Claude");
export const FACE = LABEL, PAPER = "#fbf5e6", RED = "#a3271c", GREEN = "#17602f", GOLD = "#ffd766";
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), ease = (t) => { const k = clamp(t); return k * k * (3 - 2 * k); };
export const inside = (r, x, y, by = 0) => !!r && x >= r[0] - by && x <= r[2] + by && y >= r[1] - by && y <= r[3] + by;

// ---------------------------------------------------------------- sheets
/** exact: these sheets lie over the finished picture, so their colours arrive as they are written here; the others are ink, and stage.js reads them. */
export function createPaper({ exact = false } = {}) {
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(0, 1, 1, 0, -100, 100), all = new Set(); let W = 1, H = 1, ratio = 1;
  const offFonts = onFonts(() => { for (const s of all) s.stale(); });
  /** Lays a plane of size one on a rectangle of the window. */
  const lay = (mesh, [a, b, c, d]) => { mesh.position.set((a + c) / 2, H - (b + d) / 2, 0); mesh.scale.set(Math.max(0.01, c - a), Math.max(0.01, d - b), 1); };
  const sheet = (order = 10) => {
    const canvas = document.createElement("canvas"), g = polyglot(canvas.getContext("2d")); let map = null, key = null;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); mesh.renderOrder = order; mesh.visible = false; mesh.frustumCulled = false; scene.add(mesh);
    const s = {
      mesh, canvas, g, box: [0, 0, 0, 0], stale() { key = null; },
      /** Where it lies. The corner goes to a whole pixel of the screen, so that letters are not smeared over two. */
      at([a, b, c, d]) { const w = Math.max(1, Math.round((c - a) * ratio) / ratio), h = Math.max(1, Math.round((d - b) * ratio) / ratio); a = Math.round(a * ratio) / ratio; b = Math.round(b * ratio) / ratio; s.box = [a, b, a + w, b + h]; lay(mesh, s.box); mesh.visible = true; return s; },
      /** fn(g, w, h) draws in window pixels. It is only called when the key, the size or the sharpness is another one. */
      draw(name, fn) {
        const w = s.box[2] - s.box[0], h = s.box[3] - s.box[1], k = Math.max(1, ratio), cw = Math.max(1, Math.round(w * k)), ch = Math.max(1, Math.round(h * k)), id = `${cw} ${ch} ${name}`; if (id === key) return s; key = id;
        if (!map || canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; map?.dispose(); map = new THREE.CanvasTexture(canvas); map.colorSpace = exact ? THREE.NoColorSpace : THREE.SRGBColorSpace; map.generateMipmaps = false; map.minFilter = THREE.LinearFilter; mesh.material.map = map; mesh.material.needsUpdate = true; }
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

// ---------------------------------------------------------------- the paper
export const INKED = "#24130c", FADED = "#4c3527", CRIMSON = "#66100a", LEAF = "#1c4a24", BLUE = "#173f63", WASH = "#ffd98a"; // ink: it takes light from what it is printed on
// What is chosen or pointed at on paper is marked as one marks on paper, never with a plate behind the words. Two pens, by what the mark means:
export const seeded = (n) => () => ((n = (n * 1664525 + 1013904223) >>> 0) / 4294967296);
/** The marker: this is what Enter takes. One pull of a broad felt tip over the words: its ends are slanted, its edges are not quite straight, it leaves a little more where it was set down, and it runs dry in streaks. x0, x1: the words; y: the middle; h: how broad the tip is. */
export const marker = (g, x0, x1, y, h, seed = 1) => {
  const r = seeded(seed * 977 + 5), a = x0 - h * 0.30, b = x1 + h * 0.34, e = () => (r() - 0.5) * h * 0.10, tilt = -Math.min(2, (b - a) * 0.004), lean = h * 0.16, top = y - h / 2, low = y + h / 2, w = b - a;
  const path = () => { g.beginPath(); g.moveTo(a + lean, top + e()); g.bezierCurveTo(a + w * 0.3, top + e(), a + w * 0.7, top + tilt + e(), b + lean * 0.5, top + tilt + e()); g.quadraticCurveTo(b + lean * 0.3, y + tilt, b - lean, low + tilt + e()); g.bezierCurveTo(a + w * 0.66, low + tilt + e(), a + w * 0.34, low + e(), a - lean * 0.4, low + e()); g.quadraticCurveTo(a, y, a + lean, top); g.closePath(); };
  g.save(); path(); g.fillStyle = WASH; g.globalAlpha = 0.92; g.fill(); g.clip(); g.globalAlpha = 1; for (const [x, k, d] of [[a, 0.26, 0.55], [b, 0.20, 0.38]]) { const c = g.createRadialGradient(x, y, 0, x, y, h * d); c.addColorStop(0, `rgba(226,150,40,${k})`); c.addColorStop(1, "rgba(226,150,40,0)"); g.fillStyle = c; g.fillRect(x - h, top - 2, 2 * h, h + 4); } g.fillStyle = "#e8a93c"; g.globalAlpha = 0.13; g.fillRect(a - h, low - h * 0.13, w + 2 * h, h * 0.13);
  g.globalCompositeOperation = "destination-out"; for (let i = 0; i < 7; i++) { const v = top + h * (0.10 + 0.80 * r()), from = a + w * (0.30 + 0.45 * r()), c = g.createLinearGradient(from, 0, b, 0); c.addColorStop(0, "rgba(0,0,0,0)"); c.addColorStop(1, `rgba(0,0,0,${0.22 + 0.24 * r()})`); g.fillStyle = c; g.globalAlpha = 1; g.fillRect(from, v, b - from + h, Math.max(0.6, h * (0.02 + 0.03 * r()))); } g.restore();
};
/** The pencil: a click does something here. Two quick pulls under the words, as in the menu. base: the foot of the letters. */
export const pencil = (g, x0, x1, base, px, seed = 1) => { const r = seeded(seed * 977 + 5), w = x1 - x0, k = px / 24; g.save(); g.strokeStyle = "rgba(38,32,34,.92)"; g.lineCap = "round"; for (const n of [0, 1]) { g.lineWidth = Math.max(1, (2.3 - n * 1.1) * k); g.globalAlpha = 1 - n * 0.45; g.beginPath(); g.moveTo(x0 - 2 * k, base + (5 + r() * 1.6) * k); g.bezierCurveTo(x0 + w * 0.3, base + (3.6 + r() * 3) * k, x0 + w * 0.7, base + (4.4 + r() * 2.6) * k, x1 + 3 * k, base + (3.8 + r() * 2.6) * k); g.stroke(); } g.restore(); };
const INK = { you: CRIMSON, say: INKED, tool: FADED, dim: FADED, ask: CRIMSON, option: INKED, code: "#3a1c10", warn: CRIMSON, ok: LEAF, add: LEAF, bad: CRIMSON, cut: CRIMSON };
const PLATE = { fill: "rgba(90,50,20,.08)", tag: "#0000", name: INKED, text: INKED, note: FADED, run: "#6b3206", ok: LEAF, bad: CRIMSON, ask: CRIMSON, off: FADED, skill: ["#5a1f4a", "#fff6ea"] };
const MARKS = { ground: "rgba(96,56,24,.10)", chip: "rgba(96,56,24,.12)", head: CRIMSON, strong: INKED, link: BLUE, quote: FADED, line: FADED, key: CRIMSON, str: LEAF, num: BLUE, rem: FADED, bold: 800, code: 500, lit: false }; // lit: the answer that Enter takes gets the stroke of the marker (index.js), not a ground of the engine as well
const createSlate = (paper) => { const t = createText({ swap, colors: INK, panel: PLATE, marks: MARKS, size: [10, 10], page: [1600, 800], glow: 1, fade: [0.97, 1], words: { face: FACE, weight: 600, scale: 1 } }); t.shade.value = 0; t.mesh.children[0].visible = false; t.mesh.frustumCulled = false; t.mesh.renderOrder = 6; t.mesh.visible = false; t.mesh.material.toneMapped = false; paper.scene.add(t.mesh); return t; };
// What waits for the person, and what answers them, is also written where they are. Everything else stays in the main conversation.
const PERSONAL = /^(gate\.ask|gate\.answer|plan\.show|plan\.end|ask|ask\.answer|form|form\.end|link|withdraw|notice|connection|files|mcp|draft|editor|queue\.back|keys|history)$/;
const COMMON = "The timer of the second attempt stops the first one, so nothing is left to wait for."; // ordinary words, to know how wide a letter is

export function createBoard({ paper }) {
  const own = createSlate(paper), ruler = document.createElement("canvas").getContext("2d"); let guest = null, front = own, event = null, menus = () => false, area = null, wants = null, seen = null, rise = 0, px = 20, gone = 1, note = "", mark = [0, 0], letter = 0.5, listing = false, advice = "";
  const measure = () => { ruler.font = `600 105px ${FACE}`; letter = ruler.measureText(COMMON).width / COMMON.length / 100; }, offFonts = onFonts(measure); measure(); // letter: as a share of the size of the writing
  const here = () => front !== own && (!event || PERSONAL.test(event.type)), talk = (n) => (...a) => { if (here()) front[n](...a); return own[n](...a); }, both = (n) => (...a) => { guest?.[n](...a); return own[n](...a); };
  const framed = (t) => { t.frame = () => (seen && t === front && area ? { at: seen, clip: [area[0], limit[0], area[2], limit[1]] } : null); return t; }; let limit = [0, 0]; framed(own); // for the hand that marks words: src/engine/marking.js
  const board = {
    own, get guest() { return guest; }, get front() { return front; }, /** Whose event the next words come from; null: the person asked for them. */ hear(e) { event = e; }, /** The theme may show a list by itself: it says true when it took it. */ set menus(fn) { menus = fn; },
    get prompt() { return front.prompt; }, get caret() { return front.caret; }, get wide() { return front.wide; }, get high() { return front.high; }, get typing() { return front.typing; }, get scrolled() { return front.scrolled; }, get cell() { return front.cell; }, get latest() { return front.latest; }, /** Does this call stand in the last row of calls, and is that in sight? */ says(id) { const c = front.cell; return !!c && c.top >= 0 && c.top < 1 && (c.call.id === id || c.call.calls?.some((x) => x.id === id)); }, /** Where the writing ends, in window pixels. */ get end() { return area ? area[3] - rise - (board.foot ? px * 1.42 * 0.3 : 0) : 0; }, get listing() { return listing; }, get advice() { return advice; }, get hint() { return note; }, get composed() { return mark; }, get mesh() { return front.mesh; }, plain: () => front.plain(), spot: () => front.spot(),
    ...Object.fromEntries(["add", "drop", "stream", "call", "settle"].map((n) => [n, talk(n)])), ...Object.fromEntries(["redraw", "write"].map((n) => [n, both(n)])),
    note(t) { note = t; both("note")(t); }, compose(a, b) { mark = [a, b]; both("compose")(a, b); }, clear() { own.clear(); }, quiet(keep) { own.quiet(keep); }, keep: () => own.keep(), restore(k) { own.restore(k); }, bring(what) { front.bring(what); }, dispose() { offFonts(); own.dispose(); guest?.dispose(); },
    menu(items, at, text) { const lit = !!menus(items, at, text); listing = !lit && (items.length > 0 || !!text); advice = lit ? text ?? "" : ""; if (lit) both("menu")([], 0, ""); else both("menu")(items, at, text); },
    /** From where to where the answer stands on the paper: allow, always, deny. Null when it is not in sight. */ span(choice) { if (!seen || !area) return null; let a = -1, b = -1; const step = px * 0.25, x = area[0] + 30 / Math.max(1.25, paper.ratio) + px * 0.45; /* inside the first letter: an answer takes a press only on its letters */ for (let y = limit[0]; y < limit[1]; y += step) { const c = board.pick(x, y); if (c?.line && c.name === "answer" && c.payload?.choice === choice) { if (a < 0) a = y; b = y; } else if (a >= 0) break; } if (a < 0) return null; const on = (y) => { const c = board.pick(x, y); return !!c?.line && c.payload?.choice === choice; }; for (let i = 0; i < step && on(a - 1); i++) a--; for (let i = 0; i < step && on(b + 1); i++) b++; return [a, b]; }, /** The rows of that answer as they are written: [from, to, middle], for the marker. */ strokes(choice) { const at = board.span(choice); if (!at) return []; const [a, b] = at, lh = px * 1.42, n = Math.max(1, Math.round((b - a) / lh)), x = area[0] + 30 / Math.max(1.25, paper.ratio), on = (u, v) => { const c = board.pick(u, v); return !!c?.line && c.payload?.choice === choice; }; return Array.from({ length: n }, (_, i) => { const y = a + ((b - a) * (i + 0.5)) / n; let p = x + px * 0.45, q = area[2]; while (q - p > 1) { const m = (p + q) / 2; if (on(m, y)) p = m; else q = m; } return [x, p, y]; }); }, unfold: (id, cell) => front.unfold(id, cell), leap: (by) => front.leap(by), scroll: (by) => front.scroll(by),
    set away(on) { own.away = on; if (guest) guest.away = on; }, set only(what) { own.only = what; if (guest) guest.only = what; },
    /** Another conversation in the same place, or with false the main one again. */
    turn(on) { if (on && !guest) guest = framed(createSlate(paper)); const to = on ? guest : own; if (to === front) return; const [from, at] = front.caret; to.write(front.prompt, at, from); front = to; gone = 0; },
    /** Everything anew: tell() writes it on the guest's sheet. */ fill(tell) { guest.clear(); tell(); guest.typed = 1e9; },
    /** Where the words stand. want: how many letters in a line, 70 to 90; least: the smallest writing that can still be read. */
    lay(rect, want, least, exact = 0) {
      const w = rect[2] - rect[0], k = Math.max(1.25, paper.ratio), side = 74 / k; px = exact || Math.max(least, (w - side) / (want * letter)); const wide = exact ? w : Math.min(w, letter * px * 108 + side); /* a command that waits for an answer may use all of it */ const lh = px * 1.42, more = board.foot ? lh * 0.3 + 34 / k : 0; /* the engine leaves more than a line free above the words, and room for a prompt under them, which here stands on the pad */ limit = [rect[1], rect[3] + 2]; area = [rect[0], rect[1] - lh * 1.05, rect[0] + wide, rect[3] + more]; wants = [Math.round(wide * k), Math.max(60, Math.round((area[3] - area[1]) * k))]; board.zoom = (px * k) / 10; /* the sheet gets this size in update: a frame may lay it twice, first to see what fits */
    },
    zoom: 1, foot: false, /** true: the words stand at the foot, right above the answers. */ low: false, /** How many letters fit in a line. */ get letters() { return area ? (area[2] - area[0] - 74 / Math.max(1.25, paper.ratio)) / (letter * px) : 0; }, get size() { return px; }, get area() { return area; }, /** How many rows of a text there would be at this size of writing. */ rows: (text, size, mono) => { const n = Math.max(20, (area[2] - area[0] - 60) / (size * (mono ? 0.52 : letter))); return String(text ?? "").split("\n").reduce((k, l) => k + Math.max(1, Math.ceil(l.length / n)), 0); },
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

// ---------------------------------------------------------------- the pad
export const ROWS = 3;
export function createPad({ paper, above }) {
  const s = paper.sheet(12), slip = above.sheet(13); let blink = 0, tear = 1, cols = 60, spot = null, was = "";
  return {
    sheet: s, get cols() { return cols; }, get spot() { return spot; }, fits: (text) => fold(text, cols).length <= ROWS, tear() { tear = 0; },
    update(dt, { text, caret: [a, b], compose: [c0, c1], hint, note, on, rect, shown = 1, still }) {
      blink = text === was ? blink + dt : 0; was = text; tear = Math.min(1, tear + dt / 0.34); s.at(rect); const w = s.box[2] - s.box[0], h = s.box[3] - s.box[1], g = s.g, px = clamp(h * 0.225, 12, 27), lh = h / (ROWS + 0.25), left = px * 1.9, top = lh * 0.86; g.font = `500 ${px}px ${TEXT}`; cols = Math.max(12, Math.floor((w - left - px * 0.8) / g.measureText("m").width));
      const lit = still || Math.floor(blink * 2) % 2 === 0, rows = fold(text, cols), here = rowOf(rows, b), from = Math.min(a, b), to = Math.max(a, b), mono = `500 ${px}px ${TEXT}`;
      s.draw(`${text}|${a}|${b}|${c0}|${c1}|${lit && on}|${hint}`, (g) => {
        g.font = `800 ${px * 1.25}px ${FACE}`; g.fillStyle = CRIMSON; g.fillText("›", px * 0.75, top); if (!text && hint) { g.fillStyle = FADED; g.font = `600 ${px}px ${FACE}`; quietRows(g, hint, w - left - px * 1.4, ROWS).forEach((r, i) => g.fillText(r, left + px * 0.45, top + i * lh)); } g.font = mono;
        rows.slice(0, ROWS).forEach((l, i) => {
          const y = top + i * lh, at = (n) => left + g.measureText(text.slice(l.from, n)).width; if (from < to && to > l.from && from < l.to) { g.fillStyle = WASH; g.fillRect(at(Math.max(from, l.from)), y - px * 0.86, at(Math.min(to, l.to)) - at(Math.max(from, l.from)), px * 1.12); }
          g.fillStyle = INKED; g.fillText(text.slice(l.from, l.to), left, y); if (c0 < c1 && c1 > l.from && c0 < l.to) { g.fillStyle = CRIMSON; g.fillRect(at(Math.max(c0, l.from)), y + px * 0.16, at(Math.min(c1, l.to)) - at(Math.max(c0, l.from)), Math.max(1.5, px * 0.07)); } if (i === here && lit && on) { g.fillStyle = CRIMSON; g.fillRect(at(b), y - px * 0.86, Math.max(2, px * 0.11), px * 1.12); }
        });
      });
      s.alpha = shown * (0.2 + 0.8 * ease(tear)); const row = rows[here] ?? rows[0]; g.font = mono; spot = { x: rect[0] + left + g.measureText(text.slice(row.from, b)).width, top: rect[1] + top + Math.min(ROWS - 1, here) * lh - px, high: px * 1.2 };
      // A hint that comes while something stands on the pad has a scrap of paper of its own, at its upper edge.
      if (text && note) { const e = Math.max(13, px * 0.86), m = ROUND; g.font = `700 ${e}px ${HAND}`; const wide = Math.min(w, g.measureText(note).width + e * 2), x = rect[0], y = rect[1] - e * 2, hh = e * 1.75; slip.at([x - m, y - m, x + wide + m, y + hh + m]).draw(`${note}|${lettersThere()}`, (g) => { scrap(g, m, m, wide, hh, 11); g.font = `700 ${e}px ${HAND}`; g.fillStyle = INKED; g.fillText(fit(g, note, wide - e * 1.6), m + e * 0.9, m + e * 1.18); }); slip.alpha = shown; } else slip.show(false);
    },
  };
}

// ---------------------------------------------------------------- the answers of a question
export function createOptions({ paper }) {
  const sheets = [], ruler = polyglot(document.createElement("canvas").getContext("2d")); let up = 0, high = 0, plan = null, last = "";
  const measure = (a, w, px) => a.options.map((o, i) => { ruler.font = `600 ${px}px ${FACE}`; const name = rowsOf(ruler, o, w - px * 3.4); ruler.font = `600 ${px * 0.86}px ${FACE}`; const detail = a.details?.[i] ? rowsOf(ruler, a.details[i], w - px * 3.4) : []; return { name, detail, h: (name.length * 1.24 + detail.length * 1.08 + 0.9) * px + 6 }; });
  return {
    /** How high all of them stand on this part of the board. null: they do not fit, so the whole question stays there as text, where it can be scrolled. */
    lay(a, rect, size) { if (!a?.options.length) { plan = null; last = ""; return (high = 0); } const w = rect[2] - rect[0], h = rect[3] - rect[1], key = [w, h, size, a.question, ...a.options, ...(a.details ?? [])].join("|"); if (key === last) { if (plan) Object.assign(plan, { a, rect }); return high; } last = key; for (const k of [1, 0.9, 0.8, 0.72]) { const px = size * k, list = measure(a, w, px), sum = list.reduce((n, o) => n + o.h, 0); if (px >= 12 && sum <= h * 0.7) { plan = { a, rect, px, list }; return (high = sum); } } plan = null; return (high = null); },
    get up() { return up > 0.5 && !!plan; }, pick(x, y) { return plan && up > 0.5 ? plan.list.findIndex((_, i) => sheets[i]?.hit(x, y)) : -1; },
    /** hot: the answer that Enter takes; at: the one under the pointer. */ update(dt, { on, hot, at = -1, chosen, still, shown = 1 }) {
      up = still ? (on && plan ? 1 : 0) : damp(up, on && plan ? 1 : 0, 14, dt); if (!plan || up < 0.02) { for (const s of sheets) s.show(false); return; } const { a, rect, px, list } = plan; let y = a.top ?? rect[3] - high;
      list.forEach((o, i) => {
        const s = (sheets[i] ??= paper.sheet(9)), lit = hot === i, aimed = !lit && at === i, marked = chosen.has(i), v = y + (1 - up) * 12 * (i + 1); s.at([rect[0], v, rect[2], v + o.h]); y += o.h;
        s.draw(`${a.options[i]}|${a.details?.[i]}|${lit}|${aimed}|${marked}|${a.multi}`, (g, w, h) => {
          const cx = px * 1.5, cy = px * 1.12, r = px * 0.62; g.strokeStyle = g.fillStyle = CRIMSON; g.lineWidth = Math.max(1.4, px * 0.09); const send = a.send === i; if (!send) { g.beginPath(); if (a.multi) g.roundRect(cx - r, cy - r, r * 2, r * 2, px * 0.2); else g.arc(cx, cy, r, 0, 7); if (marked) g.fill(); else g.stroke(); g.fillStyle = marked ? "#fff" : CRIMSON; g.font = `800 ${px * 0.8}px ${FACE}`; g.textAlign = "center"; g.fillText(`${i + 1}`, cx, cy + px * 0.28); g.textAlign = "left"; }
          g.fillStyle = send ? CRIMSON : INKED; g.font = `${send ? 800 : 600} ${px}px ${FACE}`; if (lit) { const c = g.fillStyle; o.name.forEach((t, k) => marker(g, px * 2.7, px * 2.7 + g.measureText(t).width, px * (1.13 + k * 1.24), px * 1.2, i + k + 1)); g.fillStyle = c; } o.name.forEach((t, k) => { const y = px * (1.45 + k * 1.24); g.fillText(t, px * 2.7, y); if (aimed) pencil(g, px * 2.7, px * 2.7 + g.measureText(t).width, y, px, i + k + 1); }); g.fillStyle = FADED; g.font = `600 ${px * 0.86}px ${FACE}`; o.detail.forEach((t, k) => g.fillText(t, px * 2.7, px * (1.45 + o.name.length * 1.24 - 0.1 + k * 1.08)));
        }); s.alpha = up * shown;
      });
      for (let i = list.length; i < sheets.length; i++) sheets[i].show(false);
    },
  };
}
