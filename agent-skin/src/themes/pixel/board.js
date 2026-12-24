// The pale rock with the conversation on it: the one of the agent, and in the same place the one of a subagent that is visited. The engine writes the words on a sheet; stage.js lays the sheet into the rock.
// Tool calls stand on planks. Below that: the line you write in, on the strip at the lower edge, three rows; a longer prompt goes on the rock.
import * as THREE from "three";
import { fold, rowOf } from "../../engine/edit.js";
import { quietRows } from "../../engine/fit.js";
import { LABEL, onFonts, TEXT } from "../../engine/fonts.js";
import { createText } from "../../engine/text.js";
import { clamp, cutTo, ease, inside, INK, label, span } from "./paper.js";
import { swap } from "./swap.js";

export const BLACK = "#040302", RED = "#4c0b02", TEAL = "#021a20", MOSS = "#0c2a08", GREY = "#1b1712";
// warn and bad stand on the brown planks (what is risky about a request, why a call failed), so they are light. A notice of the same kind stands on the pale rock: there it takes the place of `ok`, in dark red, and `ok` is written like a remark (ROCK).
export const COLORS = { you: RED, say: BLACK, tool: GREY, dim: GREY, ask: RED, option: BLACK, code: TEAL, warn: "#ffe79a", ok: RED, add: "#c4f79a", bad: "#ffe0d8", cut: "#ffc4b8" }, MARKS = { ground: "rgba(60,48,30,.08)", chip: "rgba(60,48,30,.08)", head: RED, strong: BLACK, link: "#0a1f4a", quote: GREY, line: GREY, key: RED, str: MOSS, num: "#0a1f4a", rem: GREY, bold: 700, code: 500 }, ROCK = { warn: "ok", bad: "ok", ok: "dim" };
const grain = (i, j) => { const s = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453; return s - Math.floor(s); };
/** A plank under a tool call: its pixels are as large as those of the blocks */
const plank = (g, { x: x0, top, right, lh, px, edge, state, first, last, on, kind, call }) => {
  const x = x0 - Math.round(px * 0.5), u = Math.max(2, Math.round(px / 5.4)), y0 = Math.round(top + (first ? 1 : 0)), y1 = Math.round(top + lh - (last ? 1 : 0)), w = right - x, cols = Math.ceil(w / (u * 4)); g.fillStyle = "#5c3d22"; g.fillRect(x, y0, w, y1 - y0);
  for (let j = 0, y = y0; y < y1; j++, y += u) for (let i = 0; i < cols; i++) { const k = grain(i + Math.round(top / lh) * 7, j); if (k > 0.45) continue; g.fillStyle = k < 0.18 ? "#54371e" : "#644428"; g.fillRect(x + i * u * 4, y, Math.min(u * 4, right - x - i * u * 4), Math.min(u, y1 - y)); }
  for (let i = x + u * 58; i < right; i += u * 58) { g.fillStyle = "#4b301a"; g.fillRect(i, y0, u, y1 - y0); } if (first) { g.fillStyle = "#96693a"; g.fillRect(x, y0, w, u); } if (last) { g.fillStyle = "#38220f"; g.fillRect(x, y1 - u, w, u); }
  g.globalAlpha *= state === "run" && on ? 0.55 : 1; if (state !== "ok") { g.fillStyle = edge; g.fillRect(x, y0, u * 1.5, y1 - y0); } if (kind === "head" && call) cubes(g, { x, top, right, lh, px, u, call });
};
/** What an edit changed, as cubes: a green one for each new line, a red one for each that is gone; many lines share one */
const cubes = (g, { x, top, right, lh, px, u, call }) => {
  const [, p, m] = /^\+(\d+)(?:\D+(\d+))?/.exec(`${call.note ?? ""}`) ?? []; if (!p && !m) return; const a = +(p ?? 0), b = +(m ?? 0), k = Math.min(1, 18 / Math.max(1, a + b)), up = a && Math.max(1, Math.round(a * k)), gone = b && Math.max(1, Math.round(b * k)), s = Math.max(4, Math.round(px * 0.3)), wide = (up + gone) * (s + 1) + (up && gone ? s : 0); g.font = `400 ${px * 0.86}px ${TEXT}`; const note = g.measureText(`${call.note}`).width, name = g.measureText(`${call.name ?? ""} ${call.detail ?? ""}`).width, to = right - 30 - px * 1.4 - note; if (to - wide < x + 20 + name + px * 2) return;
  g.globalAlpha = 1; const y = Math.round(top + lh * 0.5 - s / 2); for (let i = 0; i < up + gone; i++) { const add = i < up, q = Math.round(to - wide + i * (s + 1) + (add || !up ? 0 : s)), t = Math.max(1, Math.round(s * 0.35)); g.fillStyle = add ? "#5c9e30" : "#b02c24"; g.fillRect(q, y, s, s); g.fillStyle = add ? "#8fd24a" : "#de5548"; g.fillRect(q, y, s, t); } void u;
};
/** The name of a tool: in the letters of the text, not in capitals */
const named = (t = "") => (/^[A-Z][A-Z ]+$/.test(t) && t.length > 3 ? t[0] + t.slice(1).toLowerCase() : t), tagged = (g, { name, x, y, px, skill, draw }) => { g.font = `700 ${px * 0.96}px ${LABEL}`; const t = named(name); if (draw) { g.fillStyle = skill ? "#ecd8ff" : "#fffdf6"; g.fillText(t, x, y); } return x + g.measureText(t).width + px * 0.62; };
const PANEL = { draw: plank, tagged, bare: true, fill: "rgba(60,48,30,.10)", tag: "#0000", name: "#ffd98a", text: "#f3e6ca", note: "#ecdcbe", run: "#ffd24a", ok: "#a4f562", bad: "#ffab9c", ask: "#ffd24a", off: "#d8cbb2", skill: ["#0000", "#e2c4ff"] };
const createSlate = () => { const t = createText({ swap, colors: COLORS, panel: PANEL, marks: MARKS, size: [10, 10], page: [1600, 800], glow: 1, fade: [0.97, 1], words: { face: LABEL, weight: 500, bold: { you: 700, ask: 700 }, large: { you: 1.2, ask: 1.1 }, scale: 1 }, heights: { blank: 0.45, call: 1.6, you: 1.3, ask: 1.2 } }); t.mesh.children[0].visible = false; const add = t.add; t.add = (kind, ...rest) => add(ROCK[kind] ?? kind, ...rest); return t; };
const PERSONAL = /^(gate\.ask|gate\.answer|plan\.show|plan\.end|ask|ask\.answer|form|form\.end|link|withdraw|notice|connection|files|mcp|draft|editor|queue\.back|keys|history)$/, COMMON = "The timer of the second attempt stops the first one, so nothing is left to wait for."; // ordinary words, to know how wide a letter is

export function createBoard({ renderer, stage, ratio }) {
  const own = createSlate(), ruler = document.createElement("canvas").getContext("2d"), eye = new THREE.OrthographicCamera(0, 1, 1, 0, -10, 10); let guest = null, front = own, event = null, menus = () => false, area = null, limit = [0, 0], seen = null, rise = 0, px = 20, gone = 1, note = "", mark = [0, 0], letter = 0.5, listing = false, advice = "";
  const measure = () => { ruler.font = `500 100px ${LABEL}`; letter = ruler.measureText(COMMON).width / COMMON.length / 100; }, offFonts = onFonts(measure); measure();
  const here = () => front !== own && (!event || PERSONAL.test(event.type)), talk = (n) => (...a) => { if (here()) front[n](...a); return own[n](...a); }, both = (n) => (...a) => { guest?.[n](...a); return own[n](...a); };
  const framed = (t) => { t.frame = () => (seen && t === front && area ? { at: seen, clip: [area[0], limit[0], area[2], limit[1]] } : null); return t; }; framed(own); // for the hand that marks words: src/engine/marking.js
  const board = {
    own, get guest() { return guest; }, get front() { return front; }, /** Whose event the next words come from; null: the person asked for them. */ hear(e) { event = e; }, set menus(fn) { menus = fn; },
    get prompt() { return front.prompt; }, get caret() { return front.caret; }, get wide() { return front.wide; }, get high() { return front.high; }, get typing() { return front.typing; }, get scrolled() { return front.scrolled; }, get cell() { return front.cell; }, get latest() { return front.latest; }, get listing() { return listing; }, get advice() { return advice; }, get hint() { return note; }, get composed() { return mark; }, get mesh() { return front.mesh; }, plain: () => front.plain(), spot: () => front.spot(),
    ...Object.fromEntries(["add", "drop", "stream", "call", "settle"].map((n) => [n, talk(n)])), ...Object.fromEntries(["redraw", "write"].map((n) => [n, both(n)])),
    note(t) { note = t; both("note")(t); }, compose(a, b) { mark = [a, b]; both("compose")(a, b); }, clear() { own.clear(); }, quiet(keep) { own.quiet(keep); }, keep: () => own.keep(), restore(k) { own.restore(k); }, bring(what) { front.bring(what); }, dispose() { offFonts(); own.dispose(); guest?.dispose(); },
    menu(items, at, text) { const lit = !!menus(items, at, text); listing = !lit && (items.length > 0 || !!text); advice = lit ? text ?? "" : ""; if (lit) both("menu")([], 0, ""); else both("menu")(items, at, text); },
    /** From where to where a line stands that can be pressed: is(control) says which one. Null when it is not in sight. */
    span(is) { if (!seen || !area) return null; let a = -1, b = -1; const step = px * 0.4, x = area[0] + (area[2] - area[0]) * 0.06; for (let y = limit[0]; y < limit[1]; y += step) if (is(board.pick(x, y))) { if (a < 0) a = y; b = y + step; } return a < 0 ? null : [a, b]; }, unfold: (id, cell) => front.unfold(id, cell), leap: (by) => front.leap(by), scroll: (by) => front.scroll(by),
    set away(on) { own.away = on; if (guest) guest.away = on; }, set only(what) { own.only = what; if (guest) guest.only = what; }, set fold(n) { own.fold = n; if (guest) guest.fold = n; },
    /** Another conversation in the same place, or with false the main one again. */
    turn(on) { if (on && !guest) guest = framed(createSlate()); const to = on ? guest : own; if (to === front) return; const [from, at] = front.caret; to.write(front.prompt, at, from); front = to; gone = 0; },
    /** Everything anew: tell() writes it on the guest's sheet. */ fill(tell) { guest.clear(); tell(); guest.typed = 1e9; },
    /** Where the words stand. want: how many letters in a line; least: the smallest writing that can still be read. */
    lay(rect, want, least, exact = 0) {
      const w = rect[2] - rect[0], k = Math.max(1.25, ratio()), side = 74 / k; px = exact || Math.max(least, (w - side) / (want * letter)); const wide = exact ? w : Math.min(w, letter * px * 104 + side), lh = px * 1.42, more = board.foot ? lh * 0.3 + 34 / k : 0; limit = [rect[1], rect[3] + 2]; area = [rect[0], rect[1] - lh * 1.05, rect[0] + wide, rect[3] + more]; const sw = Math.round(wide * k), sh = Math.max(60, Math.round((area[3] - area[1]) * k)); board.zoom = (px * k) / 10;
      for (const t of [own, guest]) if (t && (t.sheet.width !== sw || t.sheet.height !== sh)) { t.sheet.width = sw; t.sheet.height = sh; t.mesh.material.map.dispose(); t.redraw(); }
    },
    /** The words are at most so wide, in pixels of the window; code, tables and tool calls take the whole width */ set column(v) { const n = Math.round(v * Math.max(1.25, ratio())) - 74; own.column = n; if (guest) guest.column = n; }, get letter() { return letter; },
    zoom: 1, foot: false, get letters() { return area ? (area[2] - area[0] - 74 / Math.max(1.25, ratio())) / (letter * px) : 0; }, get size() { return px; }, get area() { return area; }, rows: (text, size, mono) => { const n = Math.max(20, (area[2] - area[0] - 60) / (size * (mono ? 0.52 : letter))); return String(text ?? "").split("\n").reduce((k, l) => k + Math.max(1, Math.ceil(l.length / n)), 0); },
    pick(x, y) { if (!inside(seen, x, y) || y < limit[0] || y > limit[1] || !front.mesh.visible) return null; const uv = { x: (x - seen[0]) / (seen[2] - seen[0]), y: (y - seen[1]) / (seen[3] - seen[1]) }; return front.pick({ intersectObject: () => [{ uv }] }); },
    update(dt, { idle, shown = 1, still = false, lit = null }) {
      gone = still ? 1 : Math.min(1, gone + dt / 0.3); for (const t of [own, guest]) if (t) { t.mesh.visible = t === front && shown * gone > 0.01 && !!area; t.mesh.material.opacity = 1; } front.update(dt, 0, idle, board.zoom); if (!area) return; const r = ratio(), free = (1 - front.area.top) * (area[3] - area[1]) - px * 1.42 * 0.95; rise = Math.max(0, Math.round(free * r) / r); /* the words begin at the top of the rock, and the next line comes under them */
      seen = [area[0], area[1] - rise, area[2], area[3] - rise]; const [W, H] = stage.size, u = stage.words, [x0, y1] = stage.wallOf(seen[0], seen[1]), [x1, y0] = stage.wallOf(seen[2], seen[3]); u.area.value.set(x0, y0, x1, y1); u.clip.value.set(stage.wallOf(0, limit[1])[1], stage.wallOf(0, limit[0] - 2)[1]); u.tex.value = front.mesh.material.map; u.alpha.value = shown * gone;
      if (lit) { const a = stage.wallOf(0, lit[0])[1], b = stage.wallOf(0, lit[1])[1]; u.lit.value.set(x0 + 0.02, Math.min(a, b), x1, Math.max(a, b)); } else u.lit.value.set(0, 0, 0, 0);
      eye.right = W; eye.top = H; eye.updateProjectionMatrix(); const m = front.mesh; m.position.set((seen[0] + seen[2]) / 2, H - (seen[1] + seen[3]) / 2, 0); m.scale.set(seen[2] - seen[0], seen[3] - seen[1], 1); m.updateMatrixWorld();
    },
    /** Before the picture is drawn: new words go to the chip */ send() { if (front.mesh.visible) front.mesh.onBeforeRender(renderer, null, eye); },
  };
  return board;
}

// ---------------------------------------------------------------- the line you write in
export const ROWS = 3;
export function createChat({ paper }) {
  const s = paper.sheet(12), over = paper.sheet(13); let blink = 0, was = "", cols = 60, spot = null, zones = [], noted = false, tall = 0;
  return {
    sheet: s, /** whether a line of its own stands above it */ get note() { return noted; }, get cols() { return cols; }, get spot() { return spot; }, get top() { return s.box[1]; }, /** how high it is, in large pixels */ get high() { return tall; }, fits: (text) => fold(text, cols).length <= ROWS, zone: (x, y) => { if (!s.hit(x, y)) return null; const u = x / paper.step, v = y / paper.step; return zones.find((z) => inside(z.box, u, v)) ?? null; },
    /** x, y: its left end and its lower edge, w: how wide, all in large pixels */
    update(dt, { text, caret: [a, b], compose: [c0, c1], hint, brief, note, on, x, y, w, mode, hot, shown = 1, still }) {
      blink = text === was ? blink + dt : 0; was = text; const k = paper.unit, g = s.g, mw = span(g, mode), hw = span(g, "? for help"), side = mw + hw + 26, left = 14, size0 = Math.max(9.6, 13 / paper.step); let size = size0; g.setTransform(1, 0, 0, 1, 0, 0); g.font = `500 ${size * k}px ${LABEL}`; const free = w - side - left - 4, one = g.measureText(COMMON).width / COMMON.length / k; cols = Math.max(12, Math.floor(free / (one * 1.14)));
      const rows = fold(text, cols), wide = Math.max(1, ...rows.map((r) => g.measureText(text.slice(r.from, r.to)).width / k)); if (wide > free) { size *= free / wide; /* very wide letters: a little smaller, never over the edge */ } const least = w - side - left - 6, ruler_ = { measureText: (t) => ({ width: g.measureText(t).width / k }) }, told = text || !hint ? null : brief && ruler_.measureText(hint).width > least ? quietRows(ruler_, brief, least) /* a short sentence for a narrow window */ : quietRows(ruler_, hint, least, 2), n = told ? told.length : clamp(rows.length, 1, ROWS), lh = Math.ceil(size * 1.3), h = (tall = n * lh + 5), lit = still || Math.floor(blink * 1.7) % 2 === 0, here = rowOf(rows, b), from = Math.min(a, b), to = Math.max(a, b), base = (i) => 3 + i * lh + size * 0.95; s.at(x, y - h, w, h); zones = [{ name: "mode", box: [x + w - hw - 18 - mw, y - h, x + w - hw - 11, y] }, { name: "help", box: [x + w - hw - 9, y - h, x + w, y] }];
      s.draw(`${text}|${a}|${b}|${c0}|${c1}|${lit && on}|${hint}|${mode}|${hot}`, (g) => {
        g.fillStyle = "rgba(8,8,10,.8)"; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(255,255,255,.18)"; g.fillRect(0, 0, w, 1); const ty = h - Math.round((lh + 5) / 2) - 4; label(g, ">", 5, 3 + Math.round((lh - 7) / 2), INK.gold); if (hot === "mode" || hot === "help") { const z = zones[hot === "mode" ? 0 : 1].box; g.fillStyle = "rgba(255,255,255,.16)"; g.fillRect(z[0] - x, 2, z[2] - z[0], h - 3); } label(g, "? for help", w - 5 - hw, ty, "#e8e6dc"); label(g, mode, w - hw - 14 - mw, ty, INK.gold); g.fillStyle = "rgba(255,255,255,.25)"; g.fillRect(w - hw - 10, ty - 1, 1, 9);
        const px = (t) => g.measureText(t).width; if (told) { g.font = `500 ${size}px ${LABEL}`; g.fillStyle = "#d9d6cc"; told.forEach((t, i) => g.fillText(t, left + size * 0.62, base(i))); } g.font = `500 ${size}px ${LABEL}`;
        rows.slice(0, ROWS).forEach((l, i) => {
          const v = base(i), at = (q) => left + px(text.slice(l.from, q)); if (from < to && to > l.from && from < l.to) { g.fillStyle = "rgba(120,170,255,.45)"; g.fillRect(at(Math.max(from, l.from)), v - size * 0.86, at(Math.min(to, l.to)) - at(Math.max(from, l.from)), size * 1.12); } g.fillStyle = "#f8f6ee"; g.fillText(text.slice(l.from, l.to), left, v);
          if (c0 < c1 && c1 > l.from && c0 < l.to) { g.fillStyle = INK.gold; g.fillRect(at(Math.max(c0, l.from)), v + size * 0.18, at(Math.min(c1, l.to)) - at(Math.max(c0, l.from)), 0.7); } if (i === here && lit && on) { g.fillStyle = "#f8f6ee"; if (b >= l.to && text) g.fillRect(at(b) + 0.6, v, size * 0.5, 1); else g.fillRect(at(b) - 0.4, v - size * 0.82, 1, size * 1.05); }
        });
      }).alpha = shown; const row = rows[Math.min(here, ROWS - 1)] ?? rows[0]; g.setTransform(k, 0, 0, k, 0, 0); g.font = `500 ${size}px ${LABEL}`; spot = { x: (x + left + g.measureText(text.slice(row.from, b)).width) * paper.step, top: (y - h + base(Math.min(here, ROWS - 1)) - size) * paper.step, high: size * 1.2 * paper.step };
      // a hint that comes while something stands here has a line of its own above
      noted = !!(text && note); if (noted) { const t = cutTo(g, note, w - 12), nw = span(g, t); over.at(x, y - h - 13, nw + 10, 12).draw(t, (g, a, b) => { g.fillStyle = INK.ground; g.fillRect(0, 0, a, b); label(g, t, 5, 2, INK.gold); }).alpha = shown; } else over.show(false);
    },
  };
}
void LABEL; void ease;
