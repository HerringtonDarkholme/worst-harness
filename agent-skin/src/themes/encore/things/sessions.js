// The sessions: tape boxes. The present one lies on top with its lid open; two more lie under it, up to five older ones stand beside them. A new session: a plain white sleeve, its words stamped into the card, and the record that waits in it.
import { CARD, createShelf, LIE, STAND } from "../shelf.js";
import { fit, flat, HAND, MARKER, print, scrawl } from "../words.js";
import { clamp, damp, ease } from "./kit.js";
import { create as createSlide } from "../models/slide.js";
const WIDE = 348, HIGH = 280, one = (t) => `${t ?? ""}`.replace(/\s+/g, " ").trim(), ago = (at) => { const m = Math.round((Date.now() - at) / 60000); return !at ? "" : m < 60 ? `${Math.max(1, m)} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`; };
let most = 5; // how many older boxes have room beside the pile: the window decides
const lists = (s) => { const now = s.sessions.find((x) => x.current), rest = s.sessions.filter((x) => x !== now), few = now ? 2 : 3; return { lying: now ? [now, ...rest.slice(0, few)] : rest.slice(0, few), standing: rest.slice(few, few + most) }; };
export const sessions = (kit) => {
  const { shadow, still, renderer } = kit, shelf = createShelf(kit), slide = createSlide({ still }), sheet = flat(), under = [0, 1, 2].map(() => shadow(7.9, 0.80)), hands = {}; let L = null, boxes = 0, first = 0, card = 0;
  const hand = (n) => (hands[n] ??= { over: 0, press: 0 }), place = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(([a, b]) => [a / WIDE, b / HIGH]);
  slide.pick = (x, y) => { const n = shelf.pick(x, y); return n && n !== "sleeve" ? n : null; }; // the bodies know best where they are
  const told = (n, st) => { const at = shelf.rect(n), { lying, standing } = lists(st), q = (n.startsWith("box") ? lying : standing)[+n.slice(3)]; return q ? { name: q.current ? "sessions" : "resume", payload: { id: q.id }, over: n, at, hint: q.current ? "This session. Click: all sessions" : n.startsWith("box") ? "Click, or pull it out: open this session" : "Click, or pull it out: open this older session", about: [one(q.title) || "Untitled", !q.current && ago(q.at)].filter(Boolean) } : null; };
  return {
    /** A box can be pulled out by hand: a lying one towards the user, a standing one upwards. On "up" it gives { id, open }. */
    pointer: (kind, x, y) => slide.pointer(kind, x, y), told, box: (n) => shelf.front(n),
    lay(layout) { L = layout; const u = L.u; boxes = L.boxes[0] / u + 7; first = L.upright[0] / u; most = Math.max(2, Math.min(5, Math.floor((L.recorder[0] / u - first - CARD.w - 36) / (STAND.w + 0.7)))); shelf.lay(L, L.boxes[3]); },
    update(dt, st, { over, press }) {
      const u = L.u, { lying, standing } = lists(st), names = [...lying.map((_, i) => `box${i}`), ...standing.map((_, i) => `old${i}`), "sleeve"]; for (const n of names) { const h = hand(n), goal = over === n ? 1 : 0, down = press?.[n] ? 1 : 0; h.over = still ? goal : damp(h.over, goal, 9, dt); h.press = still ? down : damp(h.press, down, down ? 14 : 6, dt); }
      slide.lay(names.filter((n) => n !== "sleeve").map((n) => ({ id: n, box: [0, 0, 0, 0], way: n.startsWith("box") ? [0, 1] : [0, -1] })), u); slide.update(dt, { over: names.includes(over) ? over : null }); const out_ = (n) => slide.out(n).x, far_ = (n) => Math.max(0, out_(n) - slide.PEEK);
      // ---- the words, all on one sheet
      const id = `${[...lying, ...standing].map((q) => q.title).join("|")}|${lying.length}|${st.sessions.length}|${u.toFixed(3)}`, number = `${st.sessions.length + 1}`.padStart(7, "0");
      shelf.words(sheet.draw(id, WIDE, HIGH, Math.min(3.4, u * renderer.getPixelRatio() * 1.3), (g) => {
        g.textBaseline = "alphabetic"; g.textAlign = "left"; const write = (t, x, y, w, px) => { t = one(t) || "Untitled"; g.font = `400 ${px}px ${HAND}`; const least = 11.5 / u; let p = px; while (g.measureText(t).width > w && p * 0.94 >= Math.max(least, px * 0.76)) { p *= 0.94; g.font = `400 ${p}px ${HAND}`; } let s = fit(g, t, w); if (s !== t) { const k = s.lastIndexOf(" "); if (k > s.length * 0.6) s = `${s.slice(0, k).replace(/[\s,.:;]+$/, "")}…`; } scrawl(g, s, x, y + p * 0.33, p, MARKER); };
        lying.forEach((q, i) => write(q.title, 20 + [0, -3, 3][i], i * 24 + 12, 206, clamp(11.5 / u, 17, 20.5))); standing.forEach((q, i) => { const px = clamp(11.5 / u, 13, 15), y = 72 + i * 36 + 15.5; g.font = `400 ${px}px ${HAND}`; const all = one(q.title) || "Untitled", list = all.split(" "); let a = all, b = ""; if (g.measureText(all).width > 86) { a = list.shift(); while (list.length && g.measureText(`${a} ${list[0]}`).width <= 82) a += ` ${list.shift()}`; b = list.join(" "); } if (!b) write(a, 10.5, y, 86, px); else { const p2 = Math.max(10.8 / u, px * 0.88); write(a, 13, y - 0.5 - p2 * 0.35, 82, p2); write(b, 13, y - 0.5 + p2 * 0.38, 82, p2); } }); // two lines, before a name is cut
        g.textAlign = "center"; g.fillStyle = "#000"; const px = Math.max(12.5 / u, 17); g.font = print(px); g.letterSpacing = `${px * -0.02}px`; const fits = Math.min(1, 92 / g.measureText("New session").width); g.font = print(px * fits); g.fillText("New session", 244 + CARD.w / 2, 47); g.letterSpacing = "0px"; g.font = print(clamp(px, 9.5, 11)); g.fillText(number, 244 + CARD.w / 2, 86);
      }));
      // ---- the bodies
      shelf.begin();
      const pile = (i) => { // from below upwards. Each has slid a little out of line, one is turned
        const n = `box${i}`, h = hand(n), q = lying[i], level = lying.slice(i + 1).reduce((sum, _, j) => sum + 1 - ease(Math.min(1, far_(`box${i + 1 + j}`) / 46)), 0), z = [0, 5, 2][i] - (q.current ? 10 : 0) - 2.4 * out_(n) - 8 * ease(h.press), base = { x: boxes + [4, -6, 0][i], y: level * LIE.h - 0.9 * far_(n), z, yaw: [-0.010, 0.050, -0.022][i] - 0.018 * ease(h.over), pivot: [LIE.w / 2, 0, 0] }, to = place(0, i * 24, LIE.w, 24), light = 1 - 0.05 * i;
        if (!q.current) { shelf.box(n, shelf.turn(base), LIE, i, h.over, to, { light }); return; }
        const tray = { ...LIE, h: LIE.h - 4 }, put = shelf.turn(base), open = 0.068 + 0.030 * ease(h.over) + 0.05 * ease(h.press) + 0.0012 * far_(n), c = Math.cos(open), s = Math.sin(open), lift = ([x, y, Z]) => { const b = LIE.d - Z; return put([x, tray.h + y * c + b * s, LIE.d - b * c + y * s]); }; // the lid turns round its rear edge
        shelf.box(n, put, tray, i, h.over, to, { light }); const a = put([0, tray.h, 0]), b = put([LIE.w, tray.h, 0]), e = lift([0, 0, 0]), f = lift([LIE.w, 0, 0]), back = put([LIE.w, tray.h, LIE.d]); shelf.face(n, [e, f, b, a], 4, i, 1, h.over, LIE.w, 20); shelf.face(n, [f, back, back, b], 4, i, 0.4, h.over, LIE.d, 20); shelf.box(n, lift, { ...LIE, h: 5 }, i, h.over, null, { light: 1.05, plain: true });
      }, order = lying.map((_, i) => lying.length - 1 - i).sort((a, b) => (far_(`box${a}`) > 1) - (far_(`box${b}`) > 1)); for (const i of order) if (far_(`box${i}`) <= 1) pile(i);
      { const last = standing.length - 1, lean = last > 0 ? 0.075 : 0, list = standing.map((_, i) => i).sort((a, b) => hand(`old${a}`).over - hand(`old${b}`).over || a - b); // the one under the hand comes out towards the user
        for (const i of list) { const n = `old${i}`, h = hand(n), out = ease(h.over); shelf.box(n, shelf.turn({ x: first + i * (STAND.w + 0.7) + (i === last ? lean * STAND.h + 0.5 : 0), y: far_(n), z: [3, 0, 7, 2, 5][i] - 2.4 * out_(n) - 8 * ease(h.press), roll: i === last ? lean : 0, pitch: -0.16 * out - 0.05 * ease(h.press) }), { ...STAND, h: STAND.h - [0, 3, 1, 4, 2][i] }, i + 3, h.over, place(0, 72 + i * 36, STAND.h, STAND.w), { upright: true, light: 1 - 0.03 * i }); } }
      { const h = hand("sleeve"), free = L.recorder[0] / u - 24, near = first + standing.length * (STAND.w + 0.7) + (standing.length ? 18 : 0); card = Math.max(near, Math.min((near + free - CARD.w) / 2, near + 34)); const out = ease(h.over), far = ease(h.press), put = shelf.turn({ x: card, y: 0, z: 14 - 6 * out, pitch: 0.10, yaw: -0.10 + 0.03 * out, pivot: [CARD.w / 2, 0, 0] }), R = 48.5, x = CARD.w / 2 + 13 + 11 * out + 42 * far, y = CARD.h / 2 + 0.8 + 2.5 * far, W = CARD.w, H = CARD.h, D = CARD.d;
        shelf.face("sleeve", [put([0, H, D]), put([W, H, D]), put([W, 0, D]), put([0, 0, D])], 2, 0, 0.42, 0, W, H); shelf.face("sleeve", [put([x - R, y + R, 1.6]), put([x + R, y + R, 1.6]), put([x + R, y - R, 1.6]), put([x - R, y - R, 1.6])], 3, 0, 1, h.over, 2 * R, 2 * R); shelf.face("sleeve", [put([0, H, 0]), put([W, H, 0]), put([W, 0, 0]), put([0, 0, 0])], 2, 0, 0.80, h.over, W, H, place(244, 0, W, H)); }
      for (const i of order) if (far_(`box${i}`) > 1) pile(i); // what is pulled out comes before everything else
      shelf.end(); const y = L.boxes[3], ground = (s, a, b) => s.at([a * u, y - 8 * u, b * u, y + 9 * u]); under[0].show(!!lying.length); if (lying.length) ground(under[0], boxes - 14, boxes + LIE.w + 16); under[1].show(!!standing.length); if (standing.length) ground(under[1], first - 7, first + standing.length * (STAND.w + 0.7) + 16); ground(under[2], card - 5, card + CARD.w + 14);
    },
    pick(x, y, st) {
      const n = shelf.pick(x, y); if (!n) return null; const at = shelf.rect(n); if (n === "sleeve") return { name: "fresh", over: n, at, hint: "Start a new session. This one stays in its box" };
      return told(n, st);
    },
    dispose() { shelf.dispose(); sheet.dispose(); },
  };
};
