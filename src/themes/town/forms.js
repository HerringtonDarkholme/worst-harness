// The things with words beside the board: the train order form for your prompt, the platforms
// that answer a question on the board, and the menu.
import { fold, rowOf } from "../../engine/edit.js";
import { fitted, quietRows } from "../../engine/fit.js";
import { BLUE, frame, HAND, QUIET, tick, WHITE, YELLOW } from "./chalk.js";
import { eye, label } from "./label.js";
import { C, clamp, ease, enamel, FACE, inside, rowsOf } from "./sheets.js";

// ---------------------------------------------------------------- the train order form: your prompt, three lines. A longer one goes to the board
export const ROWS = 3;
// An even old typewriter. The face has one thin cut, so a fine line round each letter gives it the weight of a good ribbon. When it is not there, the letters of before write.
const TYPE = "'Town Type', 'Sometype Mono', 'Town Mono', monospace", RIBBON = 0.045, typed = (px) => `400 ${px}px ${TYPE}`, pen = (g, px) => { g.font = typed(px); g.letterSpacing = "0.01px"; }; // any spacing at all keeps f and i from being joined
const type = (g, text, x, y, px) => { g.fillText(text, x, y); g.strokeStyle = g.fillStyle; g.lineWidth = px * RIBBON; g.lineJoin = "round"; g.strokeText(text, x, y); };
export function createForm({ paper }) {
  const s = paper.sheet(12), slip = paper.sheet(17), ruler = s.poly(document.createElement("canvas").getContext("2d")); let blink = 0, tear = 1, cols = 60, spot = null, was = "";
  Promise.all(["", "\u0151"].map((t) => document.fonts?.load(typed(40), t || undefined))).then(() => { s.stale(); slip.stale(); }).catch(() => {}); // else the first words would stand there in another face
  return {
    sheet: s, get cols() { return cols; }, get spot() { return spot; }, fits: (text) => fold(text, cols).length <= ROWS, tear() { tear = 0; },
    update(dt, { text, caret: [a, b], compose: [c0, c1], hint, foot = "", note, on, rect, shown = 1, still }) {
      blink = text === was ? blink + dt : 0; was = text; tear = Math.min(1, tear + dt / 0.3); s.at(rect); const w = s.box[2] - s.box[0], h = s.box[3] - s.box[1], g = ruler, lh = h / ROWS, px = clamp(lh * 0.82, 12.5, 40), left = px * 1.15, top = lh * 0.76, size = px * 1.05; pen(g, size); cols = Math.max(12, Math.floor((w - left - px * 0.4) / g.measureText("m").width));
      const lit = still || Math.floor(blink * 2) % 2 === 0, rows = fold(text, cols), here = rowOf(rows, b), from = Math.min(a, b), to = Math.max(a, b);
      s.draw(`${text}|${a}|${b}|${c0}|${c1}|${lit && on}|${hint}|${foot}`, (g) => {
        g.font = `800 ${px * 1.2}px ${FACE}`; g.fillStyle = C.red; g.fillText("›", px * 0.25, top); pen(g, size); if (!text && hint) { g.fillStyle = C.quiet; quietRows(g, hint, w - left - px, ROWS).forEach((r, i) => type(g, r, left + px * 0.35, top + i * lh, size)); }
        if (foot && text && rows.length < ROWS) { const e = size * 0.8; pen(g, e); g.fillStyle = C.quiet; type(g, fitted(g, foot, w - left - px), left, top + (ROWS - 1) * lh, e); } pen(g, size);
        rows.slice(0, ROWS).forEach((l, i) => {
          const y = top + i * lh, at = (n) => left + g.measureText(text.slice(l.from, n)).width; if (from < to && to > l.from && from < l.to) { g.fillStyle = "#ffd98a"; g.fillRect(at(Math.max(from, l.from)), y - px * 0.82, at(Math.min(to, l.to)) - at(Math.max(from, l.from)), px * 1.08); }
          g.fillStyle = C.dark; type(g, text.slice(l.from, l.to), left, y, size); if (c0 < c1 && c1 > l.from && c0 < l.to) { g.fillStyle = C.red; g.fillRect(at(Math.max(c0, l.from)), y + px * 0.14, at(Math.min(c1, l.to)) - at(Math.max(c0, l.from)), Math.max(1.5, px * 0.07)); } if (i === here && lit && on) { g.fillStyle = C.red; g.fillRect(at(b), y - px * 0.82, Math.max(2, px * 0.1), px * 1.08); }
        });
      });
      s.alpha = shown * (0.2 + 0.8 * ease(tear)); const row = rows[here] ?? rows[0]; pen(g, size); spot = { x: rect[0] + left + g.measureText(text.slice(row.from, b)).width, top: rect[1] + top + Math.min(ROWS - 1, here) * lh - px, high: px * 1.2 };
      // A hint that comes while something stands on the form has a slip of its own above it.
      if (text && note) { const e = Math.max(13, px * 0.84); pen(g, e); const wide = Math.min(w, g.measureText(note).width + eye(e) + e + 12); slip.at([rect[0], rect[1] - e * 2.3, rect[0] + wide, rect[1] - 1]).draw(note, (g, sw, sh) => { label(g, 6, 4, sw - 10, sh - 9, e); pen(g, e); g.fillStyle = C.dark; type(g, fitted(g, note, sw - 14 - eye(e) - e * 0.6), 6 + eye(e), sh / 2 + e * 0.27, e); }); slip.alpha = shown; } else slip.show(false);
    },
  };
}

// ---------------------------------------------------------------- the answers of a question, each with its number in a box of chalk, and with several choices the line that sends them (kind "send"). Allow, Always and Deny are lines of the text itself. Each stands on whole lines of the board. The lit one, which Enter takes, has a frame of chalk round it and a yellow number; the stage may light its lines too
export function createPlatforms({ ink }) {
  const paper = ink.paper;
  const sheets = [], ruler = paper.sheet(9).show(false).g; let plan = null, up = 0;
  const side = (px) => px * 2.7, faceOf = (o, px) => `600 ${px}px ${HAND}`, measure = (o, px, w) => { const room = w - side(px, w) - px * 1.6; ruler.font = faceOf(o, px); const name = o.kind === "send" ? [o.name] : rowsOf(ruler, o.name, room, 6); ruler.font = `600 ${px * 0.88}px ${HAND}`; return { ...o, rows: name, more: o.detail ? rowsOf(ruler, o.detail, room, 5) : [] }; };
  return {
    /** list: [{ name, detail, title, kind }]. How many flaps they take when the board has n of them. */
    lay(list, rect, n) { if (!list?.length) { plan = null; return 0; } const pitch = (rect[3] - rect[1]) / n, px = pitch * 0.66, key = JSON.stringify([list, rect, n]); if (plan?.key !== key) { const all = list.map((o) => measure(o, px, rect[2] - rect[0])); plan = { key, rect, pitch, px, top: 0, list: all, high: all.reduce((k, o) => k + o.rows.length + o.more.length, 0) }; } return plan.high; },
    /** At which flap of that part of the board they begin. */ place(top) { if (plan) plan.top = top; },
    get plan() { return plan; }, /** Which cards belong to which answer, for the stage: first, the one after the last, and whether it is lit or chosen. */ bands(head, hot, chosen) { if (!plan) return []; let at = head + plan.top; return plan.list.map((o, i) => ({ from: at, to: (at += o.rows.length + o.more.length), kind: o.kind, lit: hot === i, chosen: !!chosen?.has(i) })); }, get boxes() { return plan ? plan.list.map((_, i) => sheets[i]?.box) : []; }, pick(x, y) { return plan && up > 0.5 ? plan.list.findIndex((_, i) => sheets[i]?.hit(x, y)) : -1; },
    update(dt, { hot, chosen, multi, still, shown = 1 }) {
      up = still ? (plan ? 1 : 0) : plan ? Math.min(1, up + dt / 0.22) : 0; if (!plan) { for (const s of sheets) s.show(false); return; } const { rect, px, pitch, list, top } = plan; let y = rect[1] + top * pitch;
      list.forEach((o, i) => {
        const s = (sheets[i] ??= paper.sheet(9)), lit = hot === i, marked = chosen?.has(i), h = (o.rows.length + o.more.length) * pitch; s.at([rect[0], y, rect[2], y + h]); y += h;
        s.draw(`${o.title}|${o.name}|${o.detail}|${o.kind}|${o.ready}|${lit}|${marked}|${multi}|${px.toFixed(1)}`, (g, w, h) => {
          const A = side(px), send = o.kind === "send", own = send && !o.ready ? QUIET : send ? BLUE : WHITE, tone = lit ? YELLOW : own, thin = Math.max(1.4, px * 0.062), firm = Math.max(2.6, px * 0.125), c = pitch / 2; if (lit) frame(g, firm, firm * 0.6 + 0.5, w - firm * 2.2, h - firm * 1.2 - 1, firm, YELLOW, "lit");
          if (send) { g.font = faceOf(o, px); g.fillStyle = tone; return void g.fillText(fitted(g, o.name, w - A - px), A + px * 0.3, c + px * 0.35); }
          frame(g, px * 0.72, pitch * 0.235, A - px * 1.35, pitch * 0.53, lit ? firm * 0.7 : thin, lit ? YELLOW : QUIET, `number ${i}`); const z = px * (lit ? 0.84 : 0.78); g.font = `800 ${z}px ${HAND}`; g.fillStyle = tone; g.textAlign = "center"; g.fillText(o.title, A / 2 + px * 0.02, c + z * 0.36); g.textAlign = "left";
          if (multi) { const r = px * 0.35, x = A + px * 0.6; frame(g, x - r, c - r, r * 2, r * 2, thin * 1.2, lit ? YELLOW : QUIET, "box"); if (marked) tick(g, x, c - r * 0.1, r * 2.1, firm, YELLOW); }
          const x = A + px * (multi ? 1.4 : 0.3); g.fillStyle = tone; g.font = faceOf(o, px); o.rows.forEach((t, k) => g.fillText(multi ? fitted(g, t, w - x - 4) : t, x, (k + 0.5) * pitch + px * 0.35)); g.font = `600 ${px * 0.88}px ${HAND}`; g.fillStyle = lit ? WHITE : QUIET; o.more.forEach((t, k) => g.fillText(t, x, (o.rows.length + k + 0.44) * pitch + px * 0.3));
        }); s.alpha = ease(up) * shown;
      });
      for (let i = list.length; i < sheets.length; i++) sheets[i].show(false);
    },
  };
}

// ---------------------------------------------------------------- the menu: an enamel plate that hangs from its sign on the frame
export function createMenu({ paper }) {
  const s = paper.sheet(20); let open = false, page = "", zones = [];
  return {
    get open() { return open; }, get page() { return page; }, set page(p) { page = p; }, toggle(on = !open, to = "") { open = on; page = to; if (!on) s.show(false); }, sheet: s, get zones() { return zones; },
    pick(x, y) { if (!open) return null; const z = zones.find((z) => inside(z.box, x, y)); return z ? { name: z.name, payload: z.payload, over: `menu ${z.key}`, hint: "", cursor: z.name ? undefined : "point" } : s.hit(x, y) ? { name: "menu.stay", over: "menu", hint: "", cursor: "point" } : { name: "menu", hint: "" }; },
    /** title, facts: what is known. items: {label, detail, name, payload}. */
    update(L, { title, facts, items, over, shown }) {
      if (!open) return; const px = clamp(19 * L.unit, 12.5, 30), W = Math.min(L.W - 24, Math.max(520, 900 * L.unit)), col = (W - px * 3) / 2, line = px * 1.75, rows = Math.ceil(items.length / 2), head = px * (2.3 + facts.length * 1.4), H = Math.min(L.H - 16, head + rows * line + px * 1.3), x = clamp(L.signs.menu[2] - W + 6, 12, L.W - W - 12), y = Math.min(L.signs.menu[3] + 6, L.H - H - 8); zones = items.map((it, i) => { const a = x + px * 1.2 + (i % 2) * (col + px * 0.6), b = y + head + Math.floor(i / 2) * line; return { ...it, key: i, box: [a, b, a + col, b + line] }; });
      s.at([x - 4, y - 4, x + W + 4, y + H + 6]).draw(`${title}|${facts.join("|")}|${items.map((i) => `${i.label}~${i.detail}~${!!i.name}`).join("|")}|${over}`, (g) => {
        g.translate(4, 4); enamel(g, 0, 0, W, H, { fill: C.cream, rim: "#00000050", round: 6 }); g.fillStyle = C.enamel; g.fillRect(0, 0, W, px * 0.4); g.font = `800 ${px * 1.08}px ${FACE}`; g.fillStyle = C.dark; g.fillText(fitted(g, title, W - px * 3), px * 1.6, px * 1.9); g.font = `600 ${px * 0.9}px ${FACE}`; g.fillStyle = C.quiet; facts.forEach((t, i) => g.fillText(fitted(g, t, W - px * 3), px * 1.6, px * (3.2 + i * 1.4)));
        for (const z of zones) { const a = z.box[0] - x, b = z.box[1] - y; if (over === `menu ${z.key}` && z.name) { g.fillStyle = "#ffd97a"; g.beginPath(); g.roundRect(a, b + 1, col, line - 2, 4); g.fill(); } g.font = `700 ${px}px ${FACE}`; g.fillStyle = z.name ? C.dark : C.quiet; const label = fitted(g, z.label, col - px); g.fillText(label, a + px * 0.4, b + line * 0.67); if (z.detail) { const w = g.measureText(`${label}  `).width; g.fillStyle = C.quiet; g.font = `600 ${px * 0.86}px ${FACE}`; if (col - w - px > px * 2) g.fillText(fitted(g, z.detail, col - w - px), a + px * 0.4 + w, b + line * 0.67); } }
      }).alpha = shown;
    },
  };
}
