// The model: a type plate on the heavy transformer that feeds the amplifier. A click chooses another one.
import { short } from "../../../engine/names.js";
import { fit, print } from "../words.js";
import { hit, part, size } from "./kit.js";
export const transformer = ({ thing, shadow, sheet, maps }) => {
  const under = shadow(5.02, 0.9), lead = sheet("lead", 5.06), body = thing("transformer", 5.04, { tint: [0.92, 0.85, 0.785] }), s = sheet("plate", 12); let L = null, r = null, wire = null;
  return {
    lay(layout) { L = layout; const u = L.u, w = 150 * u, x = L.amp[0] - w + 13 * u, y = L.amp[3] + 5 * u; r = [x, y - w * 0.655, x + w, y]; body.at(r);  under.at([r[0] - 14 * u, r[3] - 26 * u, r[2] + 6 * u, r[3] + 14 * u]);
      const a = [L.amp[0] + 5 * u, L.amp[1] + 92 * u], b = [r[0] + w * 0.66, r[1] + 13 * u], box = [r[0] + w * 0.30, a[1] - 14 * u, a[0] + 8 * u, b[1] + 8 * u]; // the lead comes out of the side of the amplifier and goes into the top of the transformer
      wire = () => lead.at(box).draw("", (g) => { const at = (p) => [p[0] - box[0], p[1] - box[1]], [ax, ay] = at(a), [bx, by] = at(b); g.lineCap = "round"; const go = (dx, dy, w, c) => { g.beginPath(); g.moveTo(ax + dx, ay + dy); g.bezierCurveTo(ax - 62 * u + dx, ay + 4 * u + dy, bx - 26 * u + dx, by - 74 * u + dy, bx + dx, by + dy); g.lineWidth = w * u; g.strokeStyle = c; g.stroke(); }; go(2 * u, 3 * u, 8, "rgba(0,0,0,.35)"); go(0, 0, 6.5, "#0d0a09"); go(-0.4 * u, -0.6 * u, 4.4, "#1d1714"); go(-1.2 * u, -1.5 * u, 1.1, "rgba(200,170,140,.34)"); for (const [x, y, w, h] of [[ax - 3 * u, ay - 6 * u, 9 * u, 12 * u], [bx - 6 * u, by - 4 * u, 12 * u, 9 * u]]) { g.fillStyle = "#171210"; g.beginPath(); g.roundRect(x, y, w, h, 2 * u); g.fill(); g.fillStyle = "rgba(220,190,160,.20)"; g.fillRect(x + u, y, w - 2 * u, 1.2 * u); } }); },
    update(dt, st, { shown, over }) { wire().alpha = shown;
      const u = L.u, f = part(r, [0.075, 0.24, 0.735, 0.70]), px = size(L, 19), name = short(st.loadout.modelId ?? st.loadout.model ?? "") || "Model", on = over === "plate"; s.g.font = print(px * 0.94); const w = Math.min(f[2] - f[0] + 8 * u, s.g.measureText(name).width + px * 1.6), h = px * 1.7, cx = (f[0] + f[2]) / 2, cy = (f[1] + f[3]) / 2;
      s.at([cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2]).draw(`${name}|${on}|${!!maps.plate.image}`, (g, w, h) => { const i = maps.plate.image; if (i?.width) { const e = h * 0.42, q = i.height * 0.42; g.filter = `brightness(${on ? 1.35 : 1.1})`; g.drawImage(i, 0, 0, q, i.height, 0, 0, e, h); g.drawImage(i, q, 0, i.width - 2 * q, i.height, e - 0.5, 0, w - 2 * e + 1, h); g.drawImage(i, i.width - q, 0, q, i.height, w - e, 0, e, h); g.filter = "none"; } g.font = print(px * 0.94); g.textAlign = "center"; const room = w - px * 0.7, k = Math.max(0.76, room / g.measureText(name).width); if (k < 1) g.font = print(px * 0.94 * k); /* a small plate gets smaller letters before it loses some */ const t = fit(g, name, room); g.fillStyle = "rgba(255,255,255,.35)"; g.fillText(t, w / 2, h / 2 + px * 0.34 + 0.8); g.fillStyle = "#14110f"; g.fillText(t, w / 2, h / 2 + px * 0.34); }).alpha = shown;
    },
    pick(x, y, st) { return hit(r, x, y) ? { name: "models", over: "plate", at: r, hint: `Model: ${short(st.loadout.modelId ?? st.loadout.model ?? "")}. Click to choose` } : null; },
  };
};
