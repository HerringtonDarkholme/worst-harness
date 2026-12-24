// The chalkboard: the conversation, and in the same place the one of a subagent that is visited. Its lines are even parts of the slate, but nothing shows where one ends.
// New words are there at once and then stand still; the stage lets their chalk come in (`since`). When the slate is full the writing moves on by STEP lines, and it glides. Only letters and lines are made here (chalk.js);
// slate, frame and dust belong to the stage (view.js says how it gets the words). The type itself is src/engine/text.js. Its `flaps` stays set, because that is what gives whole lines, and keeps the call at work and "waiting for you" away from here.
//   lay(rect, n)      n lines on this part of the board. The size of the type follows from their height
//   latest            the calls that are at work or were the last ones: for the row of letters
//   wipe(why)         the slate is clean: counted, so that the stage can wipe it
import * as THREE from "three";
import { onFonts, polyglot } from "../../engine/fonts.js";
import { createText } from "../../engine/text.js";
import { CODE, HAND, INK, MARKS, PANEL } from "./chalk.js";
import { SCALE } from "./seats.js";
import { clamp, inside, rowsOf } from "./sheets.js";

const STEP = 2, LINE = 1.42, OLD = 99, COME = 0.28, MOST = 104, SAMPLE = "The timer of the second attempt stops the first one, so nothing is left to wait for."; // a full board moves on by so many lines; text.js: height of a line for a letter; seconds of what was always there; seconds until the chalk of a new line has come; letters in a full line of a reply: with words that are not cut that is 90 to 100, and ordinary words to know how wide one is
// The change of a call is shown by the row of letters, so here it is a plain one.
const createSheet = (paper, clip) => { const t = createText({ swap: Object.assign(({ next, put }) => put(next), { seconds: 0.01 }), colors: INK, panel: PANEL, marks: MARKS, size: [10, 10], page: [1600, 800], glow: 1, fade: [1, 1], words: { face: HAND, weight: 600, scale: SCALE }, flaps: STEP }); t.shade.value = 0; t.mesh.children[0].visible = false; t.mesh.frustumCulled = false; t.mesh.renderOrder = 6; t.mesh.visible = false; t.mesh.material.toneMapped = false; t.mesh.material.clippingPlanes = clip; paper.scene.add(t.mesh); return t; };
// What waits for the person, and what answers them, is also written where they are. Everything else stays in the main conversation.
const PERSONAL = /^(gate\.ask|gate\.answer|plan\.show|plan\.end|ask|ask\.answer|form|form\.end|link|withdraw|notice|connection|files|mcp|draft|editor|queue\.back|keys|history)$/;

export function createBoard({ ink, still }) {
  const clip = [new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Plane(new THREE.Vector3(0, -1, 0), 0)], paper = ink.paper, own = createSheet(paper, clip), ruler = polyglot(document.createElement("canvas").getContext("2d")), born = new Map(), wiped = { count: 0, why: "" }; // clip: while the writing glides it stays inside its part of the board
  let letter = 0.4; const measure = () => { ruler.font = `600 100px ${HAND}`; letter = ruler.measureText(SAMPLE).width / SAMPLE.length / 100; }, offFonts = onFonts(measure); measure();
  let guest = null, front = own, event = null, menus = () => false, listing = false, advice = "", rect = null, n = 12, pitch = 40, k = 1, area = null, seen = null, note = "", mark = [0, 0], known = 0, view = "", height = 0, wide = 0, fresh = false, wake = true, slide = 0, whole = OLD, from = 0, shut = false, anew = false, kept = false; // wake: the window is another one, so nothing comes in. fresh: other lines for the same words. slide: how far the writing still has to glide, in lines. anew: all that can be seen now is written anew. kept: the words from before are already in `old`
  const here = () => front !== own && (!event || PERSONAL.test(event.type)), talk = (name) => (...a) => { if (here()) front[name](...a); return own[name](...a); }, both = (name) => (...a) => { guest?.[name](...a); return own[name](...a); };
  // Where a sheet lies in the window, for the hand that marks words (src/engine/marking.js): all of it, and the part that is seen.
  const framed = (t) => { t.frame = () => (seen && t === front ? { at: seen, clip: rect } : null); return t; }; framed(own);
  const within = () => view === "context" || view === "asking"; // the request stands at the foot of the conversation, so the slate is not wiped for it
  const board = {
    own, get guest() { return guest; }, get front() { return front; }, /** Whose event the next words come from; null: the person asked for them. */ hear(e) { event = e; }, /** The theme may show a list by itself: it says true when it took it. */ set menus(fn) { menus = fn; },
    get prompt() { return front.prompt; }, get caret() { return front.caret; }, get wide() { return front.wide; }, get high() { return front.high; }, get typing() { return front.typing; }, get scrolled() { return front.scrolled; }, get latest() { return front.latest; }, get view() { return front.view; }, get hint() { return note; }, get composed() { return mark; }, get mesh() { return front.mesh; }, plain: () => front.plain(), spot: () => front.spot(),
    ...Object.fromEntries(["add", "drop", "stream", "call", "settle"].map((x) => [x, talk(x)])), ...Object.fromEntries(["redraw", "write"].map((x) => [x, both(x)])),
    note(t) { note = t; both("note")(t); }, compose(a, b) { mark = [a, b]; both("compose")(a, b); }, clear() { own.clear(); known = 0; if (front === own) board.wipe("clear"); }, quiet(keep) { own.quiet(keep); }, keep: () => own.keep(), restore(x) { own.restore(x); wake = true; }, bring(what) { front.bring(what); }, /** why: clear, pack (the context was compacted), other (another conversation) */ wipe(why) { wiped.count++; wiped.why = why; anew = true; if (!kept) { kept = true; ink.swap(); } }, get wiped() { return { ...wiped }; }, dispose() { offFonts(); own.dispose(); guest?.dispose(); },
    /** The lines, [from, to), of the answer that stands on the board: allow, always, deny. Null when it is not in sight. */
    span(choice) { if (!rect) return null; let a = -1, b = -1; for (let i = 0; i < n; i++) { /* an answer answers only on its letters; with small lines they begin further in than one pitch */ if ([[1, 0.5], [1.6, 0.5], [2.2, 0.5], [1, 0.35], [1.6, 0.35], [2.2, 0.35]].some(([f, t]) => { const c = board.pick(rect[0] + f * pitch, rect[1] + (i + t) * pitch); return c?.line && c.name === "answer" && c.payload?.choice === choice; })) { if (a < 0) a = i; b = i + 1; } } return a < 0 ? null : [a, b]; },
    menu(items, at, text) { const lit = !!menus(items, at, text); listing = !lit && (items.length > 0 || !!text); advice = lit ? text ?? "" : ""; if (lit) both("menu")([], 0, ""); else both("menu")(items, at, text); }, /** A list stands on the board, under the words. */ get listing() { return listing; }, /** What to do with a list that the theme shows by itself. */ get advice() { return advice; }, unfold: (id, cell) => front.unfold(id, cell), leap: (by) => front.leap(by), scroll: (by) => front.scroll(by),
    set away(on) { own.away = on; if (guest) guest.away = on; }, get only() { return view; }, set only(what) { if (what === view) return; own.only = what; if (guest) guest.only = what; view = what; if (within()) { front.bring(""); front.scroll(-1e9); } /* what waits is seen, wherever one was reading */ },
    /** Another conversation in the same place, or with false the main one again. */
    turn(on) { if (on && !guest) guest = framed(createSheet(paper, clip)); const to = on ? guest : own; if (to === front) return; const [from, at] = front.caret; to.write(front.prompt, at, from); front = to; board.wipe("other"); },
    /** Everything anew: tell() writes it on the guest's sheet. */ fill(tell) { guest.clear(); tell(); guest.typed = 1e9; },
    /** count lines in this rectangle. The texture is chosen so that its lines are exactly as high. column: how wide a reply may be; MOST letters, but not wider. still: answers stand under it, so nothing glides. */
    lay(r, count, column = 0, answers = false) {
      shut = answers; column = Math.min(column || Infinity, Math.round(((r[3] - r[1]) / count / LINE) * SCALE * letter * MOST)); if (!Number.isFinite(column)) column = 0;
      const w = r[2] - r[0], h = r[3] - r[1]; if (rect && count === n && column === wide && rect.every((v, i) => Math.abs(v - r[i]) < 0.01) && height === paper.ratio) return; if (!rect || column !== wide || height !== paper.ratio || Math.abs(rect[0] - r[0]) + Math.abs(rect[2] - r[2]) > 0.01) wake = true; else fresh = true; rect = r; n = count; wide = column; height = paper.ratio; pitch = h / n; const px = Math.max(6, Math.round((pitch / LINE) * Math.max(1.25, paper.ratio) * 2) / 2); k = (px * LINE) / pitch; board.zoom = px / 10; const lh = px * LINE, sw = Math.round(w * k), sh = Math.ceil(40 + (n + 0.4) * lh);
      const foot = r[3] + (34 - 0.26 * lh) / k; area = [r[0], foot - sh / k, r[0] + sw / k, foot];
      for (const t of [own, guest]) if (t) board.fit(t, sw, sh); board.sheet = [sw, sh];
    },
    fit(t, sw, sh) { t.column = wide ? Math.round(wide * k) : 0; if (t.sheet.width === sw && t.sheet.height === sh) return; t.sheet.width = sw; t.sheet.height = sh; t.mesh.material.map.dispose(); t.redraw(); },
    zoom: 1, sheet: [1600, 800], get size() { return pitch / LINE; }, get pitch() { return pitch; }, get count() { return n; }, get area() { return rect; }, get moving() { return Math.abs(slide) > 0.001; },
    /** For every line from the top: how far its chalk has come, 1 it stands. */ get turns() { return Array.from({ length: n }, (_, i) => (still ? 1 : Math.min(1, (born.get(from + i) ?? OLD) / COME))); }, /** The whole slate is written anew, and `old` holds what stood there. */ get whole() { return whole < COME; }, /** The same in seconds since the first word in it. */ get since() { return Array.from({ length: n }, (_, i) => born.get(from + i) ?? OLD); }, /** How far below its place the writing still is, in window pixels; above it: less than 0. */ get slide() { return slide * pitch; },
    /** How many lines a text takes at n lines in a rectangle. For what must be seen whole. */
    lines(text, r, count, mono) { const across = r[2] - r[0], px = (r[3] - r[1]) / count / LINE; ruler.font = mono ? `400 ${px * 0.86}px ${CODE}` : `600 ${px * SCALE}px ${HAND}`; return rowsOf(ruler, String(text ?? ""), mono ? across - px * 6.5 : Math.min(across - 74 / k, wide || across), 80).length; },
    pick(x, y) { if (!inside(rect, x, y, 6) /* the last answer reaches a little into the frame */ || !seen || !front.mesh.visible) return null; const uv = { x: (x - seen[0]) / (seen[2] - seen[0]), y: (y - seen[1]) / (seen[3] - seen[1]) }; return front.pick({ intersectObject: () => [{ uv }] }); },
    update(dt, { idle = "", shown = 1 } = {}) {
      if (guest) board.fit(guest, ...board.sheet); for (const t of [own, guest]) if (t) { t.mesh.visible = t === front && shown > 0.01 && !!area; t.mesh.material.opacity = shown; } front.update(dt, 0, idle, board.zoom); if (!area) return;
      // ---- the writing glides when it moves on or is scrolled, and lines that were not there before begin to count
      const v = front.view, id = `${front === own ? "own" : "guest"} ${within() ? "" : view}`, all = !wake && (anew || (board.was !== undefined && board.was !== id)); if (all) { if (!kept) ink.swap(); whole = still ? OLD : 0; } else whole += dt; anew = kept = false; board.was = id; if (v.total < known || fresh) { known = v.total; slide = 0; }
      if (wake) born.clear(); else if (all) { born.clear(); for (let i = 0; i < n; i++) born.set(v.from + i, 0); } else if (v.total > known && v.total - known <= n) for (let i = Math.max(known, v.from); i < v.total; i++) born.set(i, 0); for (const [i, t] of born) if (t > 9 || i < v.from - n) born.delete(i); else born.set(i, t + dt);
      if (still || wake || all || fresh || shut) slide = 0; else if (v.from !== from) slide = clamp(slide + v.from - from, -n * 0.6, n * 0.6); from = v.from; known = v.total; wake = fresh = false; slide = Math.abs(slide) < 0.004 ? 0 : slide * Math.exp(-dt / 0.085);
      const rise = Math.max(0, n - v.used) * pitch - slide * pitch, H = paper.size[1]; seen = [area[0], area[1] - rise, area[2], area[3] - rise]; clip[0].constant = -(H - rect[3]); clip[1].constant = H - rect[1]; paper.lay(front.mesh, seen);
    },
  };
  return board;
}
