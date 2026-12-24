// The menu: a set list. One sheet of paper, taped to the glass of the big set, with everything on it that can be done. It is laid there at once; nothing unfolds that one would have to wait for.
import { FACE, FAINT, PENCIL, RED, clamp, ease, fit, inside, scrawl, tape } from "./words.js";

const WIDE = 940, HEAD = 74, ROW = 33, GROUP = 46, FOOT = 46, IN = 46; // points of the sheet
export function createMenu({ paper, still }) {
  const s = paper.sheet(26); let open = false, page = "", zones = [], box = null, time = 0, last = null;
  /** Two columns; a list with one group takes both, one after the other. */
  const plan = (groups) => { const all = groups.length === 1 ? [groups[0].items.slice(0, Math.ceil(groups[0].items.length / 2)), groups[0].items.slice(Math.ceil(groups[0].items.length / 2))].map((items) => ({ items })) : groups, cols = [[], []], high = (g) => (g.name ? GROUP : 10) + g.items.length * ROW, sum = [0, 0], half = all.reduce((n, g) => n + high(g), 0) / 2; for (const g of all) { const c = sum[0] === 0 || (groups.length > 1 && sum[0] + high(g) / 2 <= half + 20) ? 0 : 1; cols[c].push(g); sum[c] += high(g); } return { cols, high: HEAD + Math.max(...sum) + FOOT }; };
  return {
    get open() { return open; }, get page() { return page; }, set page(p) { page = p; }, toggle(on = !open, to = "") { open = on; page = to; if (!on) zones = []; },
    pick(x, y) { if (!open) return null; const z = zones.find((z) => inside(z.box, x, y)); return z ? { name: z.name, payload: z.payload, over: `menu ${z.key}`, hint: "", cursor: z.name ? undefined : "point" } : inside(box, x, y) ? { name: "menu.stay", over: "menu", hint: "", cursor: "point" } : { name: "menu", hint: "" }; },
    /** groups: [{ name, items: [{ label, detail, name, payload }] }] */
    update(dt, L, { title, sub, foot, groups, over, shown }) {
      time = still ? +open : clamp(time + (open ? dt : -dt) / 0.16); if (open) last = { title, sub, foot, groups }; if (!last || time <= 0) return void s.show(false);
      const P = plan(last.groups), G = L.glass, k = Math.max(0.62, Math.min((G[2] - G[0] - 24) / WIDE, Math.min(L.H - 30, G[3] - G[1] + 60 * L.u) / P.high, L.u * 1.08)), w = Math.min(WIDE, (L.W - 16) / k), h = P.high, cx = clamp((G[0] + G[2]) / 2, (w * k) / 2 + 6, L.W - (w * k) / 2 - 6), y0 = Math.max(8, (G[1] + G[3]) / 2 - (h * k) / 2), top = 14; box = [cx - (w * k) / 2, y0, cx + (w * k) / 2, y0 + h * k]; zones = []; let n = 0; const rows = [];
      P.cols.forEach((groups_, c) => { const x0 = c ? w / 2 + 18 : IN, x1 = c ? w - IN : w / 2 - 18; let y = HEAD; for (const g of groups_) { if (g.name) rows.push({ head: g.name, x0, x1, y: y + 30 }); y += g.name ? GROUP : 10; for (const it of g.items) { rows.push({ it, x0, x1, y, key: n }); if (open) zones.push({ ...it, key: n, box: [box[0] + (x0 - 10) * k, box[1] + y * k, box[0] + (x1 + 10) * k, box[1] + (y + ROW) * k] }); n++; y += ROW; } } });
      s.at([box[0] - 10, box[1] - top * k, box[2] + 10, box[3] + 12]).draw(`${JSON.stringify(last)}|${over}|${k}`, (g, W, H) => {
        g.translate(10, top * k); g.scale(k, k); g.save(); g.shadowColor = "rgba(0,0,0,.75)"; g.shadowBlur = 22; g.shadowOffsetY = 8; g.fillStyle = "#d8cbab"; g.fillRect(0, 0, w, h); g.restore(); const v = g.createLinearGradient(0, 0, w, h); v.addColorStop(0, "rgba(255,248,226,.30)"); v.addColorStop(0.6, "rgba(255,248,226,0)"); v.addColorStop(1, "rgba(80,50,20,.20)"); g.fillStyle = v; g.fillRect(0, 0, w, h);
        for (const y of [0.333, 0.667]) { const f = g.createLinearGradient(0, h * y - 5, 0, h * y + 5); f.addColorStop(0, "rgba(90,60,30,0)"); f.addColorStop(0.48, "rgba(90,60,30,.16)"); f.addColorStop(0.55, "rgba(255,250,235,.35)"); f.addColorStop(1, "rgba(255,250,235,0)"); g.fillStyle = f; g.fillRect(0, h * y - 5, w, 10); } // it was folded twice in a pocket
        tape(g, w * 0.12 + 55, 1, 110, 27, { seed: 61, age: 0.5, tilt: -0.02 }); tape(g, w * 0.78 + 52, 1, 104, 26, { seed: 77, age: 0.3, tilt: 0.015 }); g.lineJoin = "round"; const hand = (t, x, y, px, color) => scrawl(g, t, x, y, px, color);
        hand(last.title, IN, 52, 34, PENCIL); if (last.sub) { g.font = `500 16px ${FACE}`; g.fillStyle = FAINT; g.textAlign = "right"; g.fillText(fit(g, last.sub, w * 0.6), w - IN, 48); g.textAlign = "left"; }
        for (const r of rows) {
          if (r.head) { hand(r.head, r.x0, r.y, 20, RED); g.fillStyle = "rgba(141,28,18,.5)"; g.fillRect(r.x0, r.y + 7, r.x1 - r.x0, 1.2); continue; } const { it, x0, x1, y } = r, on = !!it.name, base = y + ROW * 0.68, lit = over === `menu ${r.key}` && on; if (lit) { g.fillStyle = "rgba(214,150,60,.38)"; g.fillRect(x0 - 8, y + 2, x1 - x0 + 16, ROW - 4); }
          let right = x1; if (it.detail) { g.font = `500 16px ${FACE}`; const t = fit(g, it.detail, (x1 - x0) * (it.long ? 0.34 : 0.52)); g.fillStyle = FAINT; g.textAlign = "right"; g.fillText(t, x1, base); g.textAlign = "left"; right = x1 - g.measureText(t).width - 14; } g.font = `500 18.5px ${FACE}`; g.fillStyle = on ? PENCIL : "#6d5f4f"; g.fillText(fit(g, it.label, right - x0), x0, base);
        }
        if (last.foot) { g.font = `500 15px ${FACE}`; g.fillStyle = FAINT; g.fillText(fit(g, last.foot, w - 2 * IN), IN, h - 18); }
      }).alpha = shown * ease(time);
    }, dispose() {},
  };
}
