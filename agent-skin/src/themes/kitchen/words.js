// Everything with letters on it. It is laid over the finished picture in window pixels, so it is always sharp and nothing in the kitchen can pass in front of it.
// Where things are is written in places.js; every surface there is upright and faces you, so a rectangle [left, top, right, bottom] is enough.
//   createPaper     sheets as large as they are seen: .at(rect), .draw(key, fn), .hit(x, y)
//   createBoard     the chalkboard: the conversation, and in the same place the one of a subagent that is visited
//   createTickets   prompt, goal, tasks, skill, background commands and queue, clipped to the rail
//   createPad       the order pad: your prompt, three lines. A longer one goes to the board
//   createOptions   the answers of a question, as strips of paper on the board
import * as THREE from "three";
import { fold, rowOf } from "../../engine/edit.js";
import { LABEL, onFonts, polyglot, TEXT } from "../../engine/fonts.js";
import { breakLines, cut, langOf, plain, head } from "../../engine/script.js";
import { createText } from "../../engine/text.js";
import { swap } from "./swap.js";

export const FACE = LABEL, PAPER = "#fbf5e6", DARK = "#2b211b", QUIET = "#5a4c40", RED = "#a3271c", GREEN = "#17602f", GOLD = "#ffd766";
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), ease = (t) => { const k = clamp(t); return k * k * (3 - 2 * k); };
export const inside = (r, x, y, by = 0) => !!r && x >= r[0] - by && x <= r[2] + by && y >= r[1] - by && y <= r[3] + by;

// ---------------------------------------------------------------- sheets
export function createPaper() {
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
/** A piece of paper: a soft shadow and very few fibres, always the same ones. */
export const leaf = (g, x, y, w, h, { fill = PAPER, round = 3, edge = null, band = 6, shadow = true } = {}) => {
  g.save(); if (shadow) { g.shadowColor = "rgba(20,14,10,.42)"; g.shadowBlur = 6; g.shadowOffsetY = 2; } g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, round); g.fill(); g.restore();
  g.save(); g.beginPath(); g.roundRect(x, y, w, h, round); g.clip(); g.globalAlpha = 0.05; g.strokeStyle = "#6b4a2c"; g.lineWidth = 0.7; for (let i = 0; i < (w * h) / 1600; i++) { const a = (i * 73.7) % w, b = (i * 41.3 + ((i * i) % 17)) % h, t = i * 2.4; g.beginPath(); g.moveTo(x + a, y + b); g.lineTo(x + a + Math.cos(t) * 7, y + b + Math.sin(t) * 4); g.stroke(); } g.globalAlpha = 1; if (edge) { g.fillStyle = edge; g.fillRect(x, y, w, band); } g.restore();
};

// ---------------------------------------------------------------- the board
const INK = { you: "#ffdf9b", say: "#fdfbf2", tool: "#eef3ea", dim: "#d6e5dc", ask: "#ffe486", option: "#fdfbf2", code: "#cdeaff", warn: "#ffd59a", ok: "#bdf5b4", add: "#bdf5b4", bad: "#ffc4b8", cut: "#ffc4b8" };
const DEEP = "rgba(9,22,18,.62)"; // where code stands: wiped clean, darker than the board around it
const PLATE = { fill: DEEP, tag: GOLD, name: "#2a2008", text: "#f8f9f1", note: "#dbe8e0", run: GOLD, ok: "#bdf5b4", bad: "#ffc4b8", ask: "#ffe486", off: "#cbd8d0", skill: ["#ffab98", "#2b0f0a"] };
const MARKS = { ground: DEEP, chip: DEEP, head: "#ffe486", strong: "#fff3c4", link: "#a9e0ff", quote: "#dfeae3", line: "#e6f0ea", key: "#ffc9dc", str: "#bdf5b4", num: "#ffd59a", rem: "#c6d6cd", bold: 800 };
// A stick of chalk leaves less at the edge of a line and skips on the grain of the slate. Only the soft edge of a letter is touched, its body stays whole.
const chalky = (material) => { material.toneMapped = false; material.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <map_fragment>", `#include <map_fragment>
  { vec2 q=vMapUv*vec2(textureSize(map,0)); float n=fract(sin(dot(floor(q*.6),vec2(12.9898,78.233)))*43758.5453), a=diffuseColor.a; diffuseColor.a=a*mix(1.,.62+.5*n,smoothstep(.02,.3,a)*(1.-smoothstep(.45,.8,a))); }`); }; return material; };
const createSlate = (paper) => { const t = createText({ swap, colors: INK, panel: PLATE, marks: MARKS, size: [10, 10], page: [1600, 800], glow: 1, fade: [0.96, 1], words: { face: FACE, weight: 600, scale: 1.05 } }); t.shade.value = 0; t.mesh.children[0].visible = false; t.mesh.frustumCulled = false; t.mesh.renderOrder = 6; t.mesh.visible = false; chalky(t.mesh.material); paper.scene.add(t.mesh); return t; };
// What waits for the person, and what answers them, is also written where they are. Everything else stays in the main conversation.
const PERSONAL = /^(gate\.ask|gate\.answer|plan\.show|plan\.end|ask|ask\.answer|form|form\.end|link|withdraw|notice|connection|files|mcp|draft|editor|queue\.back|keys|history)$/;
const COMMON = "The timer of the second attempt stops the first one, so nothing is left to wait for."; // ordinary words, to know how wide a letter is

export function createBoard({ paper }) {
  const own = createSlate(paper), ruler = document.createElement("canvas").getContext("2d"); let guest = null, front = own, event = null, menus = () => false, area = null, seen = null, rise = 0, px = 20, gone = 1, note = "", mark = [0, 0], letter = 0.5;
  const measure = () => { ruler.font = `600 105px ${FACE}`; letter = ruler.measureText(COMMON).width / COMMON.length / 100; }, offFonts = onFonts(measure); measure(); // letter: as a share of the size of the writing
  const here = () => front !== own && (!event || PERSONAL.test(event.type)), talk = (n) => (...a) => { if (here()) front[n](...a); return own[n](...a); }, both = (n) => (...a) => { guest?.[n](...a); return own[n](...a); };
  const board = {
    own, get guest() { return guest; }, get front() { return front; }, /** Whose event the next words come from; null: the person asked for them. */ hear(e) { event = e; }, /** The theme may show a list by itself: it says true when it took it. */ set menus(fn) { menus = fn; },
    get prompt() { return front.prompt; }, get caret() { return front.caret; }, get wide() { return front.wide; }, get high() { return front.high; }, get typing() { return front.typing; }, get scrolled() { return front.scrolled; }, get cell() { return front.cell; }, get hint() { return note; }, get composed() { return mark; }, get mesh() { return front.mesh; }, plain: () => front.plain(), spot: () => front.spot(),
    ...Object.fromEntries(["add", "drop", "stream", "call", "settle"].map((n) => [n, talk(n)])), ...Object.fromEntries(["redraw", "write"].map((n) => [n, both(n)])),
    note(t) { note = t; both("note")(t); }, compose(a, b) { mark = [a, b]; both("compose")(a, b); }, clear() { own.clear(); }, quiet(keep) { own.quiet(keep); }, keep: () => own.keep(), restore(k) { own.restore(k); }, bring(what) { front.bring(what); }, dispose() { offFonts(); own.dispose(); guest?.dispose(); },
    menu(items, at, text) { if (menus(items, at, text)) both("menu")([], 0, text); else both("menu")(items, at, text); }, unfold: (id, cell) => front.unfold(id, cell), leap: (by) => front.leap(by), scroll: (by) => front.scroll(by),
    set away(on) { own.away = on; if (guest) guest.away = on; }, set only(what) { own.only = what; if (guest) guest.only = what; },
    /** Another conversation in the same place, or with false the main one again. */
    turn(on) { if (on && !guest) guest = createSlate(paper); const to = on ? guest : own; if (to === front) return; const [from, at] = front.caret; to.write(front.prompt, at, from); front = to; gone = 0; },
    /** Everything anew: tell() writes it on the guest's sheet. */ fill(tell) { guest.clear(); tell(); guest.typed = 1e9; },
    /** Where the words stand. want: how many letters in a line, 70 to 90; least: the smallest writing that can still be read. */
    lay(rect, want, least, exact = 0) {
      const w = rect[2] - rect[0], k = Math.max(1.25, paper.ratio), side = 74 / k; px = exact || Math.max(least, (w - side) / (want * letter)); const wide = exact ? w : Math.min(w, letter * px * 90 + side); /* a command that waits for an answer may use all of it */ const lh = px * 1.42, more = board.foot ? lh * 0.3 + 34 / k : 0; /* the engine leaves more than a line free above the words, and room for a prompt under them, which here stands on the pad */ area = [rect[0], rect[1] - lh * 1.05, rect[0] + wide, rect[3] + more]; const sw = Math.round(wide * k), sh = Math.max(60, Math.round((area[3] - area[1]) * k)); board.zoom = (px * k) / 10;
      for (const t of [own, guest]) if (t && (t.sheet.width !== sw || t.sheet.height !== sh)) { t.sheet.width = sw; t.sheet.height = sh; t.mesh.material.map.dispose(); t.redraw(); }
    },
    zoom: 1, foot: false, /** true: the words stand at the foot, right above the answers. */ low: false, /** How many letters fit in a line. */ get letters() { return area ? (area[2] - area[0] - 74 / Math.max(1.25, paper.ratio)) / (letter * px) : 0; }, get size() { return px; }, get area() { return area; }, /** How many rows of a text there would be at this size of writing. */ rows: (text, size, mono) => { const n = Math.max(20, (area[2] - area[0] - 60) / (size * (mono ? 0.52 : letter))); return String(text ?? "").split("\n").reduce((k, l) => k + Math.max(1, Math.ceil(l.length / n)), 0); },
    pick(x, y) { if (!inside(seen, x, y) || !front.mesh.visible) return null; const uv = { x: (x - seen[0]) / (seen[2] - seen[0]), y: (y - seen[1]) / (seen[3] - seen[1]) }; return front.pick({ intersectObject: () => [{ uv }] }); },
    update(dt, { idle, shown = 1, still = false }) { gone = still ? 1 : Math.min(1, gone + dt / 0.3); for (const t of [own, guest]) if (t) { t.mesh.visible = t === front && shown * gone > 0.01 && !!area; t.mesh.material.opacity = shown * gone; } front.update(dt, 0, idle, board.zoom); if (!area) return; const free = (1 - front.area.top) * (area[3] - area[1]) - px * 1.42 * 1.3; rise = board.low ? 0 : Math.max(0, Math.round(free * paper.ratio) / paper.ratio); /* the words begin at the top of the board, and the next line comes under them */ seen = [area[0], area[1] - rise, area[2], area[3] - rise]; paper.lay(front.mesh, seen); },
  };
  return board;
}

// ---------------------------------------------------------------- the rail
const KIND = { you: ["Prompt", "#a3271c"], goal: ["Goal", "#855200"], task: ["Task", "#24589c"], queue: ["Queued", "#7a4d06"], skill: ["Skill in use", "#7f377c"], shell: ["Background", "#0d5f56"] };
/** Which of a long list are shown: always the one at work, the last one that is done, and what comes next. */
export const windowOf = (tasks, most) => { if (tasks.length <= most) return { from: 0, to: tasks.length }; const at = tasks.findIndex((t) => !t.done), from = clamp(at < 0 ? tasks.length - most : at - 1, 0, tasks.length - most); return { from, to: from + most }; };
export function createTickets({ paper, say, still }) {
  const have = new Map(); let now = 0, prompt = null, rail = null, unit = 1, hot = null;
  /** What hangs there, left to right. room: how many fit. */
  const listOf = (s, room) => {
    const out = [], first = s.tasks.findIndex((x) => !x.done), n = s.tasks.length, shells = [...s.spells.values()], skills = s.skills.slice(-1);
    if (prompt) out.push({ id: "you", kind: "you", text: prompt.text, done: prompt.done }); if (s.goal) out.push({ id: "goal", kind: "goal", text: s.goal.text, head: s.goal.checks ? `Goal, checked ${s.goal.checks}×` : "Goal" });
    const last = [...skills.map((k) => ({ id: `skill ${k}`, kind: "skill", text: k, head: s.skills.length > 1 ? `Skills in use: ${s.skills.length}` : "Skill in use" })), ...shells.slice(-1).map((e) => ({ id: `shell ${e.id}`, kind: "shell", text: e.name, head: shells.length > 1 ? `Background: ${shells.length}` : "Background" })), ...s.queue.slice(0, 1).map((t) => ({ id: `queue ${t}`, kind: "queue", text: t, head: s.queue.length > 1 ? `Queued: ${s.queue.length}` : "Queued" }))];
    const { from, to } = windowOf(s.tasks, Math.max(1, room - out.length - last.length)); s.tasks.slice(from, to).forEach((t, i) => out.push({ id: `task ${from + i}`, kind: "task", text: t.text, done: t.done, active: t.active || from + i === first, head: `Task ${from + i + 1} of ${n}` })); return [...out, ...last].slice(0, room);
  };
  const drawOne = (t, lit) => t.sheet.draw(`${t.head}|${t.text}|${t.done}|${t.active}|${lit}`, (g, w, h) => {
    const [name, ink] = KIND[t.kind], x = 4, top = 1, W = w - 8, H = h - 8, band = Math.max(3, H * 0.07), room = H - band - 4, want = clamp(room / 3.15, 0, 19), rows = want >= 13 ? 3 : room / 2.2 >= 12 ? 2 : 1, px = clamp(room / (rows + 0.15), 11, 19), pad = px * 0.7, lh = room / rows, y = top + band + lh * 0.76 + 1;
    leaf(g, x, top, W, H, { fill: lit ? "#ffffff" : t.active ? "#fff1c4" : PAPER, round: 2, edge: ink, band }); const check = t.done ? px * 1.3 : 0; if (rows > 1) { g.font = `800 ${px * 0.86}px ${FACE}`; g.fillStyle = ink; g.fillText(fit(g, t.head ?? name, W - pad * 2 - check), x + pad, y); }
    g.font = `600 ${px}px ${FACE}`; g.fillStyle = t.done ? QUIET : DARK; rowsOf(g, t.text, W - pad * 2 - (rows > 1 ? 0 : check), Math.max(1, rows - 1)).forEach((r, i) => g.fillText(r, x + pad, y + (rows > 1 ? i + 1 : 0) * lh));
    if (t.done) { const a = x + W - pad - px * 0.85, b = y - px * 0.36, s = px / 16; g.strokeStyle = GREEN; g.lineWidth = 2.8 * s; g.lineCap = g.lineJoin = "round"; g.beginPath(); g.moveTo(a, b); g.lineTo(a + 5 * s, b + 5 * s); g.lineTo(a + 14 * s, b - 6 * s); g.stroke(); }
  });
  return {
    get list() { return [...have.values()]; }, order(text) { prompt = { text, done: false }; const t = have.get("you"); if (t) t.come = 0; }, done() { if (prompt && !prompt.done) { prompt.done = true; say("tick"); } }, clear() { prompt = null; for (const t of have.values()) t.sheet.drop(); have.clear(); }, set over(id) { hot = id; }, lay(rect, u) { rail = rect; unit = u; },
    pick(x, y) { for (const t of have.values()) if (!t.leaving && t.sheet.hit(x, y)) return t; return null; },
    update(dt, s, shown = 1) {
      now += dt; if (!rail) return; const W = rail[2] - rail[0], H = rail[3] - rail[1], least = Math.max(116, 172 * unit), want = listOf(s, Math.max(3, Math.floor(W / least))), ids = new Set(want.map((t) => t.id)); for (const t of have.values()) if (!ids.has(t.id)) t.leaving = true;
      for (const w of want) { const t = have.get(w.id); if (!t) have.set(w.id, { ...w, sheet: paper.sheet(8), x: null, come: 0 }); else { if (w.done && !t.done && w.kind === "task") say("tick"); Object.assign(t, { head: undefined, active: false }, w, { leaving: false }); } }
      const wide = Math.min(236 * Math.max(0.8, unit), W / Math.max(1, want.length)), place = new Map(want.map((t, i) => [t.id, i * wide]));
      for (const t of [...have.values()]) {
        t.come = clamp(t.come + (t.leaving ? -dt / 0.2 : dt / (still ? 0.15 : 0.4))); if (t.leaving && t.come <= 0) { t.sheet.drop(); have.delete(t.id); continue; } const to = place.get(t.id); if (to !== undefined) t.x = t.x === null || still ? to : Math.abs(t.x - to) < 0.3 ? to : damp(t.x, to, 10, dt);
        const k = ease(t.come), lift = still ? 0 : (1 - k) * -H * 0.6, x = rail[0] + (t.x ?? 0); t.sheet.at([x, rail[1] + lift, x + wide, rail[3] + 6 + lift]); drawOne(t, hot === t.id); t.sheet.alpha = k * shown; // it comes from above, where nothing is written
      }
    },
  };
}

// ---------------------------------------------------------------- the pad
export const ROWS = 3;
export function createPad({ paper }) {
  const s = paper.sheet(12), slip = paper.sheet(13); let blink = 0, tear = 1, cols = 60, spot = null, was = "";
  return {
    sheet: s, get cols() { return cols; }, get spot() { return spot; }, fits: (text) => fold(text, cols).length <= ROWS, tear() { tear = 0; },
    update(dt, { text, caret: [a, b], compose: [c0, c1], hint, note, on, rect, shown = 1, still }) {
      blink = text === was ? blink + dt : 0; was = text; tear = Math.min(1, tear + dt / 0.34); s.at(rect); const w = s.box[2] - s.box[0], h = s.box[3] - s.box[1], g = s.g, px = clamp(h * 0.21, 12, 25), lh = h / (ROWS + 0.25), left = px * 1.9, top = lh * 0.86; g.font = `500 ${px}px ${TEXT}`; cols = Math.max(12, Math.floor((w - left - px * 0.8) / g.measureText("m").width));
      const lit = still || Math.floor(blink * 2) % 2 === 0, rows = fold(text, cols), here = rowOf(rows, b), from = Math.min(a, b), to = Math.max(a, b), mono = `500 ${px}px ${TEXT}`;
      s.draw(`${text}|${a}|${b}|${c0}|${c1}|${lit && on}|${hint}`, (g) => {
        g.font = `800 ${px * 1.25}px ${FACE}`; g.fillStyle = RED; g.fillText("›", px * 0.75, top); if (!text && hint) { g.fillStyle = QUIET; g.font = `600 ${px}px ${FACE}`; rowsOf(g, hint, w - left - px * 1.4, ROWS).forEach((r, i) => g.fillText(r, left + px * 0.45, top + i * lh)); } g.font = mono;
        rows.slice(0, ROWS).forEach((l, i) => {
          const y = top + i * lh, at = (n) => left + g.measureText(text.slice(l.from, n)).width; if (from < to && to > l.from && from < l.to) { g.fillStyle = "#ffd98a"; g.fillRect(at(Math.max(from, l.from)), y - px * 0.86, at(Math.min(to, l.to)) - at(Math.max(from, l.from)), px * 1.12); }
          g.fillStyle = DARK; g.fillText(text.slice(l.from, l.to), left, y); if (c0 < c1 && c1 > l.from && c0 < l.to) { g.fillStyle = RED; g.fillRect(at(Math.max(c0, l.from)), y + px * 0.16, at(Math.min(c1, l.to)) - at(Math.max(c0, l.from)), Math.max(1.5, px * 0.07)); } if (i === here && lit && on) { g.fillStyle = RED; g.fillRect(at(b), y - px * 0.86, Math.max(2, px * 0.11), px * 1.12); }
        });
      });
      s.alpha = shown * (0.2 + 0.8 * ease(tear)); const row = rows[here] ?? rows[0]; g.font = mono; spot = { x: rect[0] + left + g.measureText(text.slice(row.from, b)).width, top: rect[1] + top + Math.min(ROWS - 1, here) * lh - px, high: px * 1.2 };
      // A hint that comes while something stands on the pad has a slip of its own, clipped to its upper edge.
      if (text && note) { const e = Math.max(13, px * 0.8); g.font = `600 ${e}px ${FACE}`; const wide = Math.min(w, g.measureText(note).width + e * 2 + 8); slip.at([rect[0], rect[1] - e * 2.1, rect[0] + wide, rect[1] + 6]).draw(note, (g, sw, sh) => { leaf(g, 4, 3, sw - 8, sh - 10, { fill: "#fff1c4" }); g.font = `600 ${e}px ${FACE}`; g.fillStyle = DARK; g.fillText(fit(g, note, sw - e * 1.6), e, sh / 2 + e * 0.27); }); slip.alpha = shown; } else slip.show(false);
    },
  };
}

// ---------------------------------------------------------------- the answers of a question
export function createOptions({ paper }) {
  const sheets = [], ruler = polyglot(document.createElement("canvas").getContext("2d")); let up = 0, high = 0, plan = null, last = "";
  const measure = (a, w, px) => a.options.map((o, i) => { ruler.font = `600 ${px}px ${FACE}`; const name = rowsOf(ruler, o, w - px * 4.2); ruler.font = `500 ${px * 0.86}px ${FACE}`; const detail = a.details?.[i] ? rowsOf(ruler, a.details[i], w - px * 4.2) : []; return { name, detail, h: (name.length * 1.24 + detail.length * 1.08 + 0.9) * px + 6 }; });
  return {
    /** How high all of them stand on this part of the board. null: they do not fit, so the whole question stays there as text, where it can be scrolled. */
    lay(a, rect, size) { if (!a?.options.length) { plan = null; last = ""; return (high = 0); } const w = rect[2] - rect[0], h = rect[3] - rect[1], key = [w, h, size, a.question, ...a.options, ...(a.details ?? [])].join("|"); if (key === last) { if (plan) Object.assign(plan, { a, rect }); return high; } last = key; for (const k of [1, 0.9, 0.8, 0.72]) { const px = size * k, list = measure(a, w, px), sum = list.reduce((n, o) => n + o.h, 0); if (px >= 12 && sum <= h * 0.7) { plan = { a, rect, px, list }; return (high = sum); } } plan = null; return (high = null); },
    get up() { return up > 0.5 && !!plan; }, pick(x, y) { return plan && up > 0.5 ? plan.list.findIndex((_, i) => sheets[i]?.hit(x, y)) : -1; },
    update(dt, { on, hot, chosen, still, shown = 1 }) {
      up = still ? (on && plan ? 1 : 0) : damp(up, on && plan ? 1 : 0, 14, dt); if (!plan || up < 0.02) { for (const s of sheets) s.show(false); return; } const { a, rect, px, list } = plan; let y = rect[3] - high;
      list.forEach((o, i) => {
        const s = (sheets[i] ??= paper.sheet(9)), lit = hot === i, marked = chosen.has(i), v = y + (1 - up) * 12 * (i + 1); s.at([rect[0], v, rect[2], v + o.h]); y += o.h;
        s.draw(`${a.options[i]}|${a.details?.[i]}|${lit}|${marked}|${a.multi}`, (g, w, h) => {
          leaf(g, 5, 2, w - 10, h - 9, { fill: lit ? "#ffe39a" : marked ? "#d9f3cf" : PAPER, round: 4 }); if (lit) { g.strokeStyle = "#8d4a00"; g.lineWidth = Math.max(2, px * 0.14); g.beginPath(); g.roundRect(6.5, 3.5, w - 13, h - 12, 4); g.stroke(); }
          const cx = px * 1.9, cy = px * 1.12, r = px * 0.68; g.strokeStyle = g.fillStyle = "#7a3f16"; g.lineWidth = px * 0.1; g.beginPath(); if (a.multi) g.roundRect(cx - r, cy - r, r * 2, r * 2, px * 0.2); else g.arc(cx, cy, r, 0, 7); const full = marked || !a.multi; if (full) g.fill(); else g.stroke(); g.fillStyle = full ? "#fff" : "#7a3f16"; g.font = `800 ${px * 0.84}px ${FACE}`; g.textAlign = "center"; g.fillText(`${i + 1}`, cx, cy + px * 0.3); g.textAlign = "left";
          g.fillStyle = DARK; g.font = `600 ${px}px ${FACE}`; o.name.forEach((t, k) => g.fillText(t, px * 3.2, px * (1.45 + k * 1.24))); g.fillStyle = "#4d4138"; g.font = `500 ${px * 0.86}px ${FACE}`; o.detail.forEach((t, k) => g.fillText(t, px * 3.2, px * (1.45 + o.name.length * 1.24 - 0.1 + k * 1.08)));
        }); s.alpha = up * shown;
      });
      for (let i = list.length; i < sheets.length; i++) sheets[i].show(false);
    },
  };
}
