// The last picture of a film (server/film.js): the name, what was counted in the session, and the command that starts it. The room stays behind it, out of the light.
//   createCard(front).update(dt, { title, subtitle, command, facts: [[number, what]] }, [W, H, U], still)
import { TEXT } from "../../engine/fonts.js";
import { clamp, ease, INK, put, tiny, wide } from "./words.js";
import { KIND } from "./glass.js";
const LOOKS = [[[[0, 0], [1, 0], [2, 0], [2, 1]], KIND.read], [[[0, 0], [1, 0], [1, 1], [2, 1]], KIND.search], [[[0, 0], [1, 0], [0, 1], [1, 1]], KIND.edit], [[[0, 0], [1, 0], [2, 0], [1, 1]], KIND.bash], [[[0, 1], [1, 1], [1, 0], [2, 0]], KIND.agent]], MONO = () => TEXT;
export function createCard(front) {
  const leaf = front.leaf(30); let t = 0;
  return {
    update(dt, { title, subtitle = "", command, facts }, [W, H], still) {
      t += dt; const wide_ = W >= H * 0.9, u = Math.min(W / (wide_ ? 17 : 10.5), H / 10), a = still ? 1 : ease(t / 0.7);
      leaf.set(0, 0, W, H, `${title}|${subtitle}|${command}|${facts}|${W}|${H}`, (g, w, h) => {
        const v = g.createRadialGradient(w / 2, h / 2, u * 2, w / 2, h / 2, Math.hypot(w, h) / 2); v.addColorStop(0, "rgba(6,9,15,.965)"); v.addColorStop(0.55, "rgba(5,8,14,.93)"); v.addColorStop(1, "rgba(4,6,11,.72)"); g.fillStyle = v; g.fillRect(0, 0, w, h);
        const x = w / 2, rows = wide_ ? 1 : Math.ceil(facts.length / 2), top = h / 2 - u * (2.5 + (rows - 1) * 0.75); let y = top;
        LOOKS.forEach(([cells, c], i) => tiny(g, cells, x + (i - (LOOKS.length - 1) / 2) * u * 1.15, y, u * 0.27, c)); y += u * 1.6;
        put(g, title, x, y, u * 1.36, { w: 700, al: "c", most: w * 0.88, least: 0.4 }); y += u * 0.72; put(g, subtitle, x, y, u * 0.42, { w: 500, al: "c", c: INK.soft, most: w * 0.88, least: 0.5 }); y += u * 0.12;
        const per = wide_ ? facts.length : 2, step = wide_ ? u * 3.3 : u * 4.4; facts.forEach(([n, what], i) => { const r = Math.floor(i / per), in_ = Math.min(per, facts.length - r * per), cx = x + ((i % per) - (in_ - 1) / 2) * step, cy = y + u * (1.12 + r * 1.5); put(g, n, cx, cy, u * 0.74, { w: 700, al: "c", most: step * 0.94, least: 0.6 }); put(g, what, cx, cy + u * 0.52, u * 0.36, { w: 500, al: "c", c: INK.soft, most: step * 0.94, least: 0.7 }); }); y += u * (2.6 + (rows - 1) * 1.5);
        const z = u * 0.5, cw = wide(g, command, z, 500, MONO()) + u * 1.1, ch = u * 1.12; g.save(); g.translate(x - cw / 2, y - ch / 2); g.beginPath(); g.roundRect(0, 0, cw, ch, u * 0.08); g.fillStyle = "rgba(14,22,34,.86)"; g.fill(); g.lineWidth = Math.max(1, u * 0.018); g.strokeStyle = "rgba(150,212,240,.5)"; g.stroke(); g.restore();
        put(g, command, x, y + z * 0.35, z, { w: 500, al: "c", f: MONO(), c: "#d8f0ff", sp: 0 });
      }).show(clamp(a));
    },
  };
}
