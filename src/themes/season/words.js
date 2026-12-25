// The words, without a box. Low: light letters on a dark veil, at every hour, the newest lines only. Tall: dark ink on denser mist, the whole conversation. Both hold the
// same log, so changing over is a cross-fade, and each keeps its own place. The harness sees one glass.
import { createText } from "../../engine/text.js";
import { LABEL } from "../../engine/fonts.js";
import { clamp } from "./flat.js";
import { createPager } from "./pages.js";
import { swap } from "./swap.js";
import { answer } from "./mark.js";

const LONG = 90 * 0.52; // the longest line of small prose, in sizes of the letter
export const EDGE = "#2c2540", LOW = [1960, 1440], TALL = [1960, 1600], WIDE = 1090; // the sheets in their own pixels, and how wide they are on a 1920 screen
export const WHITE = { you: "#ffe0bd", say: "#ffffff", tool: "#efeaf6", dim: "#e9e4f2", ask: "#ffe9c9", option: "#ffffff", code: "#d3ebff", warn: "#ffe3a6", ok: "#cdf7d2", bad: "#ffc9bf", add: "#cdf7d2", cut: "#ffc9bf" };
export const INKED = { you: "#84220a", say: "#262335", tool: "#3b354b", dim: "#403a50", ask: "#8f3410", option: "#262335", code: "#10364f", warn: "#8a4a06", ok: "#22603c", bad: "#a82019", add: "#1f5f38", cut: "#a82019" };
// No plate behind a tool line. Only what an edit adds or takes away gets a wash of green or red, soft at both ends.
const wash = (g, { x, top, right, lh, px, kind, change }) => { if (kind !== "add" && kind !== "cut") return; const c = g.createLinearGradient(x, 0, right, 0); g.globalAlpha *= 0.13; c.addColorStop(0, `${change}00`); c.addColorStop(0.1, change); c.addColorStop(0.6, change); c.addColorStop(1, `${change}00`); g.fillStyle = c; g.fillRect(x + px * 0.4, top, right - x, lh + 0.5); };

let left = null; // the page that was open when this theme was left for another one
// One conversation: the low sheet, the tall one and the pages of the low one.
const createPair = () => {
  const low = createText({ swap, brief: 3, outline: { color: EDGE, width: 0.1 }, colors: WHITE, words: { face: LABEL, weight: 600, scale: 1.04 }, marks: { ground: "rgba(44,37,64,.52)", chip: "rgba(44,37,64,.52)", strong: "#ffe9c9", key: "#ffd9f0", str: "#cdf7d2", num: "#ffe3a6", rem: "#e9e4f2", line: "#efeaf6", answer: answer({ line: "#ffc48f", petal: "#ff9a4d", heart: "#ffe9c9", rim: EDGE }) }, panel: { draw() {}, bare: true, name: "#ffd2a1", skill: ["", "#c6f3cc"], text: "#ffffff", note: "#ece7f4", run: "#ffd2a1", ok: "#cdf7d2", bad: "#ffc9bf", ask: "#ffe0bd", off: "#e0dae8" }, size: [57, 57], page: LOW, glow: 1, fade: [1, 1] });
  const tall = createText({ swap, colors: INKED, words: { face: LABEL, weight: 500, scale: 1.07 }, marks: { ground: "rgba(44,37,64,.075)", chip: "rgba(44,37,64,.075)", key: "#5f124e", str: "#0e3d22", num: "#5c2e00", rem: "#363046", line: "#5f5869", bold: 800, code: 500, answer: answer({ line: "#c04a16", petal: "#dc6a26", heart: "#7a2a0c" }) }, panel: { draw: wash, bare: true, lead: 6, name: "#a83210", skill: ["", "#22603c"], text: "#2f2b40", note: "#443d54", run: "#7d3209", ok: "#22603c", bad: "#a82019", ask: "#8f3410", off: "#5f5869" }, size: [47, 42.5], page: TALL, glow: 1, fade: [0.4, 0.75] });
  for (const t of [low, tall]) { t.shade.value = 0; t.mesh.children[0].visible = false; }
  // The low box shows one page. What the harness writes goes to both sheets and to the pages; `hear` tells them which event it comes from (null: the person asked).
  const pager = createPager({ rows: (t, kind) => low.rows(t, kind), key: () => low.measure }), AT_ONCE = /^(notice|queue|connection|retry|swap|interrupt|withdraw)$/, ASKED = /^(gate\.ask|plan\.show|ask)$/; let event = null, silent = false;
  const page = (kind, text, tag, { most, press } = {}) => {
    if (silent || tag === "gate" || (event && ASKED.test(event.type))) return; if (kind === "you") { if (event?.type === "ask.answer") pager.answer(text); else pager.person(text); } else if (kind === "say") pager.reply(undefined, text);
    else pager.note(kind, text, { tag, most, press, now: !event?.replay && (!event || !!tag || AT_ONCE.test(event.type) || kind === "bad" || kind === "warn"), quiet: !!event?.replay || /^(quest\.end|memory|minion\.start)$/.test(event?.type) }); if (event?.replay) pager.last();
  };
  let on = low, was = low; const both = (n) => (...a) => { low[n](...a); return tall[n](...a); };
  const pair = {
    low, tall, pager, get on() { return on; }, hear(e) { event = e; if (e && /^(turn\.end|interrupt)$/.test(e.type)) pager.settle(); }, get typing() { return on === low ? pager.typing : on.typing; },
    ...Object.fromEntries(["call", "settle", "quiet", "redraw", "write", "note", "compose", "menu"].map((n) => [n, both(n)])),
    clear() { both("clear")(); pager.clear(); }, add(kind, text, tag, more) { both("add")(kind, text, tag, more); page(kind, text, tag, more); }, drop(tag) { both("drop")(tag); pager.drop(tag); },
    stream(id, text) { both("stream")(id, text, event?.type === "text.stream"); if (silent || /^plan /.test(id)) return; pager.reply(id, text, { done: event?.type !== "text.stream" }); if (event?.replay) pager.last(); },
    restore(k, stream, mark) { both("restore")(k); pager.restore(k.log, stream, mark); },
    /** Everything anew. tell() writes it; the pages come from what stands there then. mark: the page to go back to. */ fill(tell, mark) { silent = true; both("clear")(); try { tell(); } finally { silent = false; } low.typed = tall.typed = 1e9; pager.restore(tall.keep().log.slice(-90), undefined, mark); },
    show(on) { low.mesh.visible = low.mesh.visible && on; tall.mesh.visible = tall.mesh.visible && on; }, dispose: both("dispose"),
    /** ink: 0 low .. 1 tall, as it looks now. to: which one it is going to. */
    /** sized: how much smaller letters of this size are written, see src/engine/size.js. */
    update(dt, { ink, to, near, idle, zoom, alpha, sized = () => 1 }) {
      low.page = pager.page; on = to ? tall : low; if (on !== was) { on.typed = was.typed; was = on; } const a = clamp(1 - ink / 0.55), b = clamp((ink - 0.45) / 0.55);
      low.mesh.visible = a * alpha > 0.01; tall.mesh.visible = b * alpha > 0.01; low.mesh.material.opacity = a * alpha; tall.mesh.material.opacity = b * alpha;
      if (low.mesh.visible || on === low) low.update(dt, 0, idle, zoom, sized(57)); if (tall.mesh.visible || on === tall) { const px = near ? 42.5 : 47, small = sized(px); tall.column = small < 1 ? Math.round((LONG * px * zoom * small) / 8) * 8 : 0; tall.update(dt, near, idle, zoom, small); }
    },
  };
  return pair;
};

// What waits for the person, and what answers them, is also written where they are. Everything else stays in the main conversation.
const PERSONAL = /^(gate\.ask|gate\.answer|plan\.show|plan\.end|ask|ask\.answer|form|form\.end|link|withdraw|notice|connection|files|mcp|draft|editor|queue\.back|keys|history)$/;
/** The glass of the harness. `own` is the main conversation. While a subagent is visited `front` is a second pair with her story; the prompt is the same on both. */
export function createWords() {
  const own = createPair(); let guest = null, front = own, event = null, menu = () => false; const here = () => front !== own && (!event || PERSONAL.test(event.type));
  const talk = (n) => (...a) => { if (here()) front[n](...a); return own[n](...a); }, both = (n) => (...a) => { guest?.[n](...a); return own[n](...a); };
  const glass = {
    own, get guest() { return front === own ? null : front; }, get low() { return front.low; }, get tall() { return front.tall; }, get pager() { return front.pager; }, get on() { return front.on; }, /** The theme may show a list by itself: it gets the list first and says true when it took it. */ set menus(fn) { menu = fn; }, /** Called when something only makes sense in the whole conversation. */ grow() {},
    hear(e) { event = e; own.hear(e); guest?.hear(e && PERSONAL.test(e.type) ? e : null); },
    get prompt() { return front.on.prompt; }, get caret() { return front.on.caret; }, get wide() { return front.on.wide; }, get high() { return front.on.high; }, get typing() { return front.typing; }, get sheet() { return front.on.sheet; }, plain: () => front.tall.plain(), spot: () => front.on.spot(),
    ...Object.fromEntries(["add", "drop", "stream", "call", "settle"].map((n) => [n, talk(n)])), ...Object.fromEntries(["redraw", "write", "note", "compose"].map((n) => [n, both(n)])), clear() { own.clear(); }, quiet(keep) { own.quiet(keep); },
    keep: () => own.tall.keep(), restore(k) { own.restore(k, glass.streaming(), left); left = null; }, /** The id of the reply that is still being written. */ streaming() {}, dispose() { left = own.pager.mark(); own.dispose(); guest?.dispose(); guest = null; front = own; }, // for a change of theme
    menu(items, at, note) { if (menu(items, at, note)) both("menu")([], 0, note); else both("menu")(items, at, note); },
    unfold(id, cell) { front.low.unfold(id, cell); const open = front.tall.unfold(id, cell); if (open) glass.grow(); return open; },
    leap(by) { glass.grow(); front.tall.leap(by); }, scroll(by) { if (by > 0 && by < 1e5) glass.grow(); front.tall.scroll(by); }, bring(what) { front.tall.bring(what); }, /** The letters get another size: the tall text keeps its place. */ hold() { front.tall.hold(); }, update(dt, o) { front.update(dt, o); },
    /** Shows a second conversation in the same place, or with false the main one again. made(pair): its sheets are new. */
    turn(on, made) { if (on && !guest) { guest = createPair(); made(guest); } const to = on ? guest : own; if (to === front) return; const old = front.low, [from, at] = old.caret; to.low.write(old.prompt, at, from); to.tall.write(old.prompt, at, from); front.show(false); front = to; },
  };
  return glass;
}
