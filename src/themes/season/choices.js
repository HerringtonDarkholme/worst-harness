// The moment of choice, as in a galgame: wide slim bars of glass in the middle of the picture, one under the other.
import { LABEL } from "../../engine/fonts.js";
import { back, clamp, damp, ease, sheet } from "./flat.js";
import { flower, letters } from "./hud.js";
import { fontVersion, polyglot } from "../../engine/fonts.js";
import { breakLines, langOf } from "../../engine/script.js";

const f = (px, w = 600) => `${w} ${px}px ${LABEL}`, ruler = polyglot(document.createElement("canvas").getContext("2d"));
const wrap = (text, font, wide) => { const t = String(text ?? "").trim().replace(/\s+/g, " "); ruler.font = font; return t ? breakLines(t, (x) => ruler.measureText(x).width > wide, langOf(t)) : []; };
export function createChoices({ group, still, tick }) {
  let bars = [], key = "", t = 0, leave = 0, chosen = null, slide = 0, zones = [], hot = -1, from = "", total = 0, whole = 0, pulled = 0, slim = false;
  const wipe = () => { for (const b of bars) { group.remove(b.s.mesh); b.s.dispose(); } bars = []; };
  const draw = (g, W, H, u, b, { lit, on, typed }) => {
    // Glass: dark enough for white letters. Lit, it turns to warm light with dark ones. Both ends fade out.
    const c = g.createLinearGradient(0, 0, W, 0), [r, a] = lit ? ["255,244,230", 0.96] : on ? ["255,226,196", 0.93] : ["44,35,66", 0.80], pad = (slim ? 3 : 8) * u; for (const [at, k] of [[0, 0], [0.16, 1], [0.84, 1], [1, 0]]) c.addColorStop(at, `rgba(${r},${a * k})`); g.fillStyle = c; g.fillRect(0, pad, W, H - 2 * pad);
    const l = g.createLinearGradient(0, 0, W, 0), edge = lit || on ? "242,132,60" : "255,255,255"; for (const [at, k] of [[0.02, 0], [0.25, 0.95], [0.75, 0.95], [0.98, 0]]) l.addColorStop(at, `rgba(${edge},${k})`); g.fillStyle = l; g.fillRect(0, pad, W, 2 * u); g.fillRect(0, H - pad - 2 * u, W, 2 * u);
    const dark = lit || on, px = b.small ? 22 * u : 28 * u; let y = pad + (b.small ? 31 : 38) * u - (slim ? (b.small ? 5 : 8) * u : 0); g.textAlign = "center"; const say = (text, size, w, ink) => { if (dark) { g.font = f(size, w); g.fillStyle = ink; g.fillText(text, W / 2, y); } else letters(g, text, W / 2, y, size, { align: "center", weight: w, edge: 0.15 }); };
    const label = typed ? [`${typed}▏`] : b.label; for (const line of label) { say(line, px, 600, "#262335"); y += 35 * u; } y -= 7 * u; if (!typed) for (const line of b.detail) { say(line, 19 * u, 500, "#4a4358"); y += 25 * u; }
    if (b.good) { g.font = f(px); flower(g, W / 2 - g.measureText(b.label[0]).width / 2 - 26 * u, pad + (slim ? 20 : 28) * u, 13 * u); } if (on) { g.strokeStyle = "#a83210"; g.lineWidth = 4 * u; g.lineCap = g.lineJoin = "round"; g.beginPath(); g.moveTo(W * 0.14, H / 2); g.lineTo(W * 0.14 + 8 * u, H / 2 + 8 * u); g.lineTo(W * 0.14 + 22 * u, H / 2 - 10 * u); g.stroke(); }
    if (lit) for (const x of [W * 0.09, W * 0.91]) flower(g, x, H / 2, 19 * u);
  };
  return {
    get up() { return bars.length > 0 && !leave; }, get any() { return bars.length > 0; }, get total() { return total; }, get hot() { return hot; }, set hot(i) { if (i !== hot) { hot = i; if (i >= 0) tick(); } },
    /** items: [{ label, detail, good, act, small }]. id: a new id makes new bars. room: the most there is; a list that is longer gets slimmer bars, with letters as large as before. */
    set(id, items, { w, u, ratio, room = Infinity }) {
      const k = `${id}|${Math.round(w)}|${items.length}|${fontVersion()}`; if (k === key && !leave && slim === whole > room + (slim ? -20 * u : 0)) return; const same = from === id && !leave; wipe(); key = k; from = id; leave = 0; chosen = null; if (!same) { t = 0; slide = 0; hot = -1; }
      const said = items.map((it) => { const label = wrap(it.label, f((it.small ? 22 : 28) * u), w * 0.66), detail = wrap(it.detail, f(19 * u, 500), w * 0.66); return { ...it, label, detail, h: ((it.small ? 50 : 60) + (label.length - 1) * 35 + (detail.length ? 3 + detail.length * 25 : 0) + 8) * u }; }); whole = said.reduce((n, b) => n + b.h, 0); slim = whole > room;
      bars = said.map((it) => { const h = it.h - (slim ? (it.small ? 18 : 22) * u : 0), s = sheet(8.2); s.alpha = 0; s.size(Math.round(w), Math.round(h), Math.max(ratio, 1.25)); group.add(s.mesh); return { ...it, s, h, z: 0 }; }); total = bars.reduce((n, b) => n + b.h, 0);
    },
    /** The answer is there: the chosen one flashes, the others go. */
    close(which = null) { if (!bars.length || leave) return; leave = 0.001; chosen = which; key = ""; }, scroll(by) { pulled += by; },
    /** x: the middle. top, bottom: the room there is. marks: what is chosen already. typed: the person's own words. */
    update(dt, { x, top, bottom, marks, typed, u, shown }) {
      zones = []; if (!bars.length) return; t += dt; if (leave) { leave += dt; if (leave > (still ? 0.15 : 0.5)) { wipe(); leave = 0; return; } }
      /* The small ones stay at the foot; only what is above them moves when it is too long. */ const over = Math.max(0, total - (bottom - top)), low = bottom, kept = bars.reduce((n, b) => n + (b.small ? b.h : 0), 0); if (over) bottom -= kept; const room = bottom - top; if (over) { if (hot >= 0 && !bars[hot]?.small && !pulled) { let y = 0; for (let i = 0; i < hot; i++) y += bars[i].h; const want = clamp(slide, y + bars[hot].h - room + 40 * u, Math.max(0, y - 40 * u)); slide = damp(slide, clamp(want, 0, over), 14, dt); } slide = clamp(slide + pulled, 0, over); } else slide = 0; if (pulled) hot = -1; pulled = 0;
      let y = over ? top - slide : top + (room - total) / 2; bars.forEach((b, i) => { const stays = over && b.small; if (stays && !bars[i - 1]?.small) y = low - kept;
        const come = still ? clamp(t * 8) : ease((t - i * 0.06) / 0.34), lit = i === hot && !leave, on = !!marks?.has(b.index), words = b.own ? typed : ""; b.z = damp(b.z, lit ? 1 : 0, 18, dt); b.s.draw([lit, on, words].join("|"), (g, W, H) => draw(g, W, H, u, b, { lit: lit || (b.own && !!words) || (leave && i === chosen), on, typed: words })); const inside = stays ? 1 : clamp(1 - Math.max(top - y, y + b.h - bottom, 0) / (30 * u) * (over ? 1 : 0)), gone = leave ? (i === chosen ? clamp(1.5 - leave / 0.33) : clamp(1 - leave / 0.16)) : 1;
        b.s.alpha = come * inside * gone * shown; if (leave && i === chosen) b.s.draw(`flash ${leave < 0.14}`, (g, W, H) => draw(g, W, H, u, b, { lit: true })); b.s.at(x - b.s.w / 2 + (1 - come) * 70 * u, y, 0, 1 + 0.025 * back(b.z) + (leave && i === chosen && !still ? Math.sin(clamp(leave / 0.3) * 3.14) * 0.05 : 0)); if (!leave && inside > 0.6) zones.push([x - b.s.w * 0.45, y, b.s.w * 0.9, b.h, { ...b.act, over: `bar ${i}`, hint: "" }]); y += b.h;
      });
    },
    pick(px, py) { for (const [x, y, w, h, c] of zones) if (px >= x && px <= x + w && py >= y && py <= y + h) return c; return null; }, dispose: wipe,
  };
}
