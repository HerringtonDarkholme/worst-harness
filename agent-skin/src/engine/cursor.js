// The pointer says what a click or a drag would do here, in each scene's own look.   const cursor = createCursor(root);
//   cursor.show(control, held)   control: what pick() found, or null; held: true while a grip is being moved
// The shape follows from the control: a `grip` is slid or turned, `name: null` can only be looked at, and so on. A control can
// also name one itself with `cursor: "aim"`. Each picture has a system cursor behind it, for browsers that refuse pictures.
import { LABEL } from "./fonts.js";
import { pointed } from "./pointed.js";
const LOOK = {
  cockpit: { ink: "#fff4e6", line: "#140a04", mark: "#ff9a3c", arrow: "M6 3 L25 17.5 L16 18.6 L11.2 27 Z" }, //            sharp, like the car's lamps
  abyss: { ink: "#dff8ff", line: "#02131f", mark: "#4fd8f5", arrow: "M6 4 Q6 2.6 7.4 3.4 L23.6 15 Q25 16.2 23.2 16.7 L16.4 18 L12.6 24.8 Q11.6 26.2 11 24.6 Z" }, // rounded, like the hull
  season: { ink: "#fffdf8", line: "#33283c", mark: "#ff7f6b", arrow: "M4 3 L29 13.5 L17.6 17 L14.4 28.4 Z M4 3 L17.6 17 L10.6 18.8 Z" }, //    a paper plane
  tree: { ink: "#f4f0dc", line: "#20260f", mark: "#8fae3a", arrow: "M4 3 Q17 3.4 23 10 Q28 16.4 24.4 23 L28.6 27.6 L26.8 29.2 L22.4 24.8 Q15 27.6 9.4 21.4 Q3.6 14.6 4 3 Z" }, //  a leaf on its stalk
  kitchen: { ink: "#fffaf0", line: "#2b1a10", mark: "#e0622f", arrow: "M5 3 Q22 6 26.6 15 Q22.4 18.4 17.4 17.4 L16.2 20.4 L20.4 27.4 L16.8 29.2 L12.8 22 Q7.4 14 5 3 Z" }, //  a small chef's knife
  town: { ink: "#fffaf0", line: "#17242c", mark: "#c8321f", arrow: "M5 3 L25.6 14.6 L17.8 16.4 L22.6 25.6 L18.4 27.8 L13.6 18.6 L8 24.4 Z" }, //  a plain hand of a signal
  pixel: { ink: "#ffffff", line: "#101014", mark: "#5fae2e", arrow: "M5 3 H8 V6 H11 V9 H14 V12 H17 V15 H20 V18 H23 V21 H15 V24 H18 V29 H14 V26 H11 V22 H8 V25 H5 Z" }, //  steps of pixels
  encore: { ink: "#efe0c0", line: "#17100c", mark: "#ff5fa8", arrow: "M5 3 Q15 3.6 22.6 9.4 Q27.4 13.4 25 18.4 Q22.4 23 16.8 22.4 Q10.4 21 7.4 13.4 Q5.4 8 5 3 Z" }, //  a guitar pick
  blocks: { ink: "#f2f8fa", line: "#05080d", mark: "#2f8fe8", arrow: "M5 3 L25 14 L16.6 16.2 L21.6 25.6 L17.2 28 L12.2 18.6 L6 24.4 Z" }, //  a cut splinter of glass
  tower: { ink: "#f6e3b4", line: "#1a0f06", mark: "#ffb347", arrow: "M5 3 Q15 5 25 14 Q19 14.4 16.6 16.4 Q14.6 19 14.4 26 Q9 15 5 3 Z" }, //  a nib
};
const box = (x, y, w, h, r = w / 2, turn = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"${turn ? ` transform="rotate(${turn} ${x + w / 2} ${y + h})"` : ""}/>`;
const HAND = {
  press: box(11, 3, 4.6, 17) + box(15, 10.5, 4.4, 10) + box(18.8, 11.4, 4.2, 9.4) + box(22.4, 12.8, 3.8, 8) + box(8, 14.2, 4.4, 10.4, 2.2, -26) + `<path d="M10.6 17 H26.2 V21 Q26.2 29 18.6 29 Q13.4 29 10.8 24.6 Z"/>`,
  grab: box(8.4, 6.4, 4.3, 14) + box(12.6, 3.6, 4.4, 16) + box(17, 4.4, 4.3, 15) + box(21.2, 7.4, 4, 13) + box(6.4, 13.6, 4.4, 10.8, 2.2, -32) + `<path d="M8.4 16 H25.2 V20.6 Q25.2 29 17.2 29 Q11.6 29 8.6 24 Z"/>`,
  fist: box(8.4, 11, 4.3, 10) + box(12.6, 9.6, 4.4, 11) + box(17, 9.8, 4.3, 11) + box(21.2, 11.2, 4, 10) + box(6.8, 15.6, 4.4, 8.6, 2.2, -28) + `<path d="M8.4 16.5 H25.2 V21 Q25.2 28.4 17.2 28.4 Q11.6 28.4 8.6 24 Z"/>`,
};
const seams = (x, y0, y1) => x.map((v) => `M${v} ${y0} V${y1}`).join(" ");
const solid = (shape, c, extra = "") => `<g fill="${c.line}" stroke="${c.line}" stroke-width="3" stroke-linejoin="round">${shape}</g><g fill="${c.ink}">${shape}</g>${extra}`;
const lines = (d, c, color = c.ink, w = 2.2) => `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke="${c.line}" stroke-width="${w + 2.8}"/><path d="${d}" stroke="${color}" stroke-width="${w}"/></g>`;
const cut = (d, c) => `<path d="${d}" stroke="${c.line}" stroke-width="1.1" fill="none" stroke-linecap="round"/>`;
const badge = (d, c, color) => `<circle cx="25" cy="8" r="6.4" fill="${color}" stroke="${c.line}" stroke-width="1.6"/><path d="${d}" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
const press = (c) => solid(HAND.press, c, cut(seams([15.3, 19.1, 22.6], 13.5, 20), c));
const ring = "M9.2 9.2 A9.6 9.6 0 0 1 24.6 11.6 M24.8 6.6 V11.8 H19.6 M22.8 22.8 A9.6 9.6 0 0 1 7.4 20.4 M7.2 25.4 V20.2 H12.4", dot = (c, r) => `<circle cx="16" cy="16" r="${r}" fill="${c.mark}" stroke="${c.line}" stroke-width="1.4"/>`;
const updown = "M16 4 V11 M11.6 8 L16 3.6 L20.4 8 M16 21 V28 M11.6 24 L16 28.4 L20.4 24", across = "M4 16 H11 M8 11.6 L3.6 16 L8 20.4 M21 16 H28 M24 11.6 L28.4 16 L24 20.4";
// name: [picture, where it points, the system cursor behind it]
const SHAPES = {
  point: [(c) => solid(`<path d="${c.arrow}"/>`, c), [6, 3], "default"], //                                     nothing to do here
  words: [(c) => lines("M12 6 Q16 6 16 9 V23 Q16 26 12 26 M20 6 Q16 6 16 9 M16 23 Q16 26 20 26", c), [16, 16], "text"], //      words that can be marked
  press: [press, [13, 3], "pointer"], //                                                                       a button
  turn: [(c) => lines(ring, c) + dot(c, 2.6), [16, 16], "grab"], turning: [(c) => lines(ring, c, c.mark, 2.6) + dot(c, 4.2), [16, 16], "grabbing"], // a dial
  lift: [(c) => lines(updown, c) + dot(c, 2.6), [16, 16], "ns-resize"], lifting: [(c) => lines(updown, c, c.mark, 2.6) + dot(c, 4.2), [16, 16], "ns-resize"], // a lever
  swipe: [(c) => lines(across, c) + dot(c, 2.6), [16, 16], "ew-resize"], swiping: [(c) => lines(across, c, c.mark, 2.6) + dot(c, 4.2), [16, 16], "ew-resize"],
  grab: [(c) => solid(HAND.grab, c, cut(seams([12.6, 17, 21.2], 10, 19), c)), [16, 16], "grab"], grabbing: [(c) => solid(HAND.fist, c, cut(seams([12.6, 17, 21.2], 12.5, 19), c)), [16, 17], "grabbing"], // anything loose
  unfold: [(c) => lines("M6 7 H26 M10 14 L16 20 L22 14 M6 27 H26", c), [16, 16], "zoom-in"], fold: [(c) => lines("M6 5 H26 M10 19 L16 13 L22 19 M6 27 H26", c), [16, 16], "zoom-out"], // a tool line
  enter: [(c) => lines("M14 6 H7 V26 H25 V18 M18 6 H26 V14 M26 6 L14.5 17.5", c), [16, 16], "alias"], //           go to another session, open a page
  look: [(c) => lines("M3.5 16 Q16 3.5 28.5 16 Q16 28.5 3.5 16 Z", c) + dot(c, 3.8), [16, 16], "help"], //          tells something, does nothing
  allow: [(c) => press(c) + badge("M22 8.2 L24.2 10.4 L28 5.8", c, "#1c9a50"), [13, 3], "pointer"], deny: [(c) => press(c) + badge("M22.8 5.8 L27.2 10.2 M27.2 5.8 L22.8 10.2", c, "#d2362c"), [13, 3], "pointer"],
  off: [(c) => lines("M16 5 A11 11 0 1 1 15.9 5 M8.4 8.4 L23.6 23.6", c), [16, 16], "not-allowed"], //              a control with nothing to answer now
  aim: [(c) => lines("M16 3.5 V10 M16 22 V28.5 M3.5 16 H10 M22 16 H28.5 M16 7.6 A8.4 8.4 0 1 1 15.9 7.6", c, c.ink, 1.8) + dot(c, 1.9), [16, 16], "crosshair"], // choose a place out there
};
const HELD = { turn: "turning", lift: "lifting", swipe: "swiping", grab: "grabbing" };
export const cursorOf = (c) => {
  if (!c) return pointed.words ? "words" : "point"; if (c.cursor) return c.cursor;
  if (c.grip?.values.length > 1) { if (c.grip.kind === "turn") return "turn"; const { from, to } = c.grip; return Math.abs(to[0] - from[0]) > Math.abs(to[1] - from[1]) ? "swipe" : "lift"; }
  if (c.name === "answer") return c.payload?.choice === "deny" ? "deny" : "allow";
  if (c.name === "unfold") return c.open ? "fold" : "unfold"; if (c.name === "resume" || c.name === "fresh") return "enter"; if (c.name === "pick") return "aim";
  return c.name ? "press" : c.hint ? "look" : "point";
};
export const picture = (kind, theme) => { const c = LOOK[theme] ?? LOOK.cockpit; return `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">${SHAPES[kind][0](c)}</svg>`; };
export const KINDS = Object.keys(SHAPES);
// Where a link leads is said beside the pointer before anybody follows it. The name of the site is never cut; `new URL` shows it as it really is.
let tag = null, near = null; const follow = (e) => { near = [e.clientX, e.clientY]; if (tag?.isConnected && !tag.hidden) seat(); };
const seat = () => { if (!near) return; const { innerWidth: W, innerHeight: H } = window, w = tag.offsetWidth, h = tag.offsetHeight; tag.style.left = `${Math.max(8, Math.min(W - w - 8, near[0] + 16))}px`; tag.style.top = `${near[1] + 30 + h > H ? near[1] - h - 14 : near[1] + 30}px`; };
export const address = (url, most = 96) => { let u = url; try { const x = new URL(url); u = /^https?:$/.test(x.protocol) ? `${x.protocol}//${x.host}${x.pathname}${x.search}${x.hash}` : url; } catch { /* a place in the project */ } return u.length > most ? `${u.slice(0, Math.max(most - 24, (/^https?:\/\/[^/]*/.exec(u)?.[0].length ?? 0) + 1))}…${u.slice(-20)}` : u; };
const tell = (c, look) => {
  if (!c?.address) { if (tag) tag.hidden = true; return; } if (!tag) { tag = document.createElement("div"); tag.setAttribute("role", "tooltip"); }
  if (!tag.isConnected) document.body.append(tag); tag.style.cssText = `position:fixed;z-index:50;pointer-events:none;max-width:min(80vw,60em);padding:.35em .7em;border-radius:.4em;font:500 14px/1.4 ${LABEL};overflow-wrap:anywhere;background:${look.line};color:${look.ink};border:1px solid ${look.ink}40`; tag.textContent = address(c.address); tag.hidden = false; seat();
};
export function createCursor(root, theme = document.documentElement.dataset.theme) {
  const made = new Map(); let now = null; for (const n of ["pointermove", "pointerdown"]) addEventListener(n, follow, { capture: true, passive: true }); // from the start, so that the first address stands beside the pointer; the same listener is only added once
  const css = (kind) => { if (!made.has(kind)) { const [, at, plain] = SHAPES[kind]; made.set(kind, `url("data:image/svg+xml,${encodeURIComponent(picture(kind, theme))}") ${at.join(" ")}, ${plain}`); } return made.get(kind); };
  const set = (kind) => { if (kind !== now) root.style.cursor = css((now = kind)); };
  pointed.at(null); set("point"); tell(null); return { show(control, held) { pointed.at(control); tell(held ? null : control, LOOK[theme] ?? LOOK.cockpit); const kind = cursorOf(control); set(held ? HELD[kind] ?? kind : kind); }, get kind() { return now; } };
}
