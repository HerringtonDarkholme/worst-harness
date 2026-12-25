// What a tool gave back lies folded under a yellow sticker at the end of its row. One corner is loose: pointed at, it peels a little further; a click takes it off, another one lays it back.
import { washed } from "../words.js";
import { damp, ease, hit } from "./kit.js";
const MOST = 8, LINE = "rgba(255,222,165,.36)", WAITS = "rgba(255,189,92,.75)", TALL = 1.5; // TALL: a row, in sizes of its writing
export const sticker = ({ glassSheet, maps, still }) => {
  let L = null, found = [], wait = 0; const peel = Array(MOST).fill(0), sheets = Array.from({ length: MOST }, glassSheet);
  const looks = (glass, R) => { // where the rows of calls stand
    const x = R[0] + (R[2] - R[0]) * 0.5, step = glass.size * 0.6, list = [], what = (y) => { const c = glass.pick(x, y); return c?.name === "unfold" ? { id: `${c.payload.id}|${c.payload.cell}`, ...c } : null; }, edge = (y, d, id) => { let a = 0, b = d; for (let i = 0; i < 11; i++) { const m = (a + b) / 2; if (what(y + m)?.id === id) a = m; else b = m; } return y + b; }; let last = null;
    for (let y = R[1] + step / 2; y < R[3]; y += step) { const c = what(y); if (!c) { last = null; continue; } if (last?.id === c.id) { last.end = y; continue; } list.push((last = { id: c.id, top: y, end: y, open: c.open, payload: c.payload })); }
    for (const f of list) { f.top = edge(f.top, -step, f.id); f.end = edge(f.end, step, f.id); } return list.slice(-MOST);
  };
  const joins = (b, a) => !!found[a] && !!found[b] && found[b].top - found[a].end < 3; // rows of one opened block
  const lights = (i) => { let a = i, b = i; while (joins(a, a - 1)) a--; while (joins(b + 1, b)) b++; return found.slice(a, b + 1).some((f) => washed.get(f.payload.id)); }; // one block is lit as a whole
  // The paper: `k` says how much of the corner has come off, 0 to 1. What is folded over shows its pale back.
  const paper = (g, p, w, h, k) => {
    const a = w * (0.20 + 0.20 * k), b = Math.min(h * (0.50 + 0.42 * k), h * 0.98), n = a * a + b * b, X = w - (2 * a * b * b) / n, Y = h - (2 * a * a * b) / n; g.save(); g.shadowColor = "rgba(0,0,0,.55)"; g.shadowBlur = h * 0.16; g.shadowOffsetY = h * 0.05; g.beginPath(); g.moveTo(0, h * 0.10); g.quadraticCurveTo(0, 0, h * 0.10, 0); g.lineTo(w - h * 0.10, 0); g.quadraticCurveTo(w, 0, w, h * 0.10); g.lineTo(w, h - b); g.lineTo(w - a, h); g.lineTo(h * 0.10, h); g.quadraticCurveTo(0, h, 0, h * 0.90); g.closePath(); g.fillStyle = "#d9b400"; g.fill(); g.restore(); g.save(); g.clip(); g.drawImage(p, p.width * 0.04, p.height * 0.04, p.width * 0.76, p.height * 0.9, -1, -1, w + 2, h + 2); g.restore();
    g.save(); g.shadowColor = "rgba(40,20,0,.75)"; g.shadowBlur = h * 0.20; g.shadowOffsetX = -h * 0.05; g.shadowOffsetY = h * 0.02; g.beginPath(); g.moveTo(w, h - b); g.quadraticCurveTo((w + X) / 2 - a * 0.05, (h - b + Y) / 2 - b * 0.06, X, Y); g.quadraticCurveTo((w - a + X) / 2 - a * 0.06, (h + Y) / 2 - b * 0.03, w - a, h); g.closePath(); const s = g.createLinearGradient(X, Y, w - (a * b * b) / n, h - (a * a * b) / n); s.addColorStop(0, "#fffbee"); s.addColorStop(0.55, "#ded4bd"); s.addColorStop(0.85, "#a99d83"); s.addColorStop(1, "#cdbf9d"); g.fillStyle = s; g.fill(); g.restore();
  };
  return {
    lay(layout) { L = layout; wait = 0; },
    update(dt, st, { shown, over, glass, lay, busy }) {
      wait -= dt; if (wait <= 0 && glass.size && glass.area && !busy) { wait = 0.12; found = looks(glass, lay.R); }
      const u = L.u, w = 56 * u + 6, end = glass.area ? glass.area[2] - 30 / glass.scale - glass.tail : 0; for (let i = 0; i < MOST; i++) {
        const f = found[i], s = sheets[i]; if (!f || busy || !end) { s.show(false); if (f) f.box = null; peel[i] = 0; continue; } const waits = st.gate && i === found.length - 1, on = over === `sticker${i}`; peel[i] = still ? +on : damp(peel[i], on ? 1 : 0, 11, dt); const row = Math.min(f.end - f.top, glass.size * TALL), h = Math.min(row * 0.80, 40 * u + 6), y = f.top + (row - h) / 2, k = peel[i];
        f.box = waits ? null : [end - 3, y, end - 3 + w, y + h]; const box = [end, f.top, end + w + 10 * u, f.end + 6 * u], t = Math.max(1, glass.size * 0.05); s.at(box); const dx = end - s.box[0], dy = f.top - s.box[1]; s.draw(`${dx.toFixed(2)}|${dy.toFixed(2)}|${f.open}|${k.toFixed(2)}|${lights(i)}|${waits}|${Math.round(f.end - f.top)}|${joins(i, i - 1)}|${joins(i + 1, i)}|${!!maps.sticker.image}`, (g, W, H) => { // the sheet lies on whole pixels, the row does not: dx, dy is what lies between them
          g.translate(dx, dy); W -= dx; const over_ = 4.4 / glass.scale; if (lights(i)) { g.fillStyle = "rgba(255,200,110,.10)"; g.fillRect(over_, 0, W - 6 * u - over_, f.end - f.top); } g.fillStyle = waits ? WAITS : LINE; if (!joins(i, i - 1)) g.fillRect(0, 0, W - 6 * u, t); if (!joins(i + 1, i)) g.fillRect(0, f.end - f.top - t, W - 6 * u, t); const p = maps.sticker.image; if (waits || !p?.width) return; // the row goes on under the sticker; the call that waits for an answer has given nothing back yet
          g.translate(2 * u + w / 2, y - f.top + h / 2); g.rotate(f.open ? 0.05 : -0.035); g.translate(-w / 2, -h / 2); if (!f.open) return paper(g, p, w - 2 * u, h, ease(k)); // open: it lies there turned round, one sees its back
          g.save(); g.shadowColor = "rgba(0,0,0,.5)"; g.shadowBlur = h * 0.15; g.shadowOffsetY = h * 0.04; const b = g.createLinearGradient(0, 0, w, h); b.addColorStop(0, "#d8cfb9"); b.addColorStop(0.6, "#efe7d3"); b.addColorStop(1, "#c4b99f"); g.fillStyle = b; g.beginPath(); g.roundRect(0, 0, w - 2 * u, h, h * 0.1); g.fill(); g.restore(); g.fillStyle = "#d9b400"; const e = 0.10 + 0.22 * ease(k); g.beginPath(); g.moveTo(0, h); g.lineTo(w * e, h); g.lineTo(0, h * (1 - e * 1.6)); g.closePath(); g.fill();
        }).alpha = shown;
      }
    },
    pick(x, y) { const i = found.findIndex((f) => hit(f.box, x, y, 3)); return i < 0 ? null : { name: "unfold", payload: found[i].payload, over: `sticker${i}`, at: found[i].box, hint: found[i].open ? "Close" : "Peel it off: show what it gave back" }; },
  };
};
