// Plain stand-ins for the things of the picture that show a value: the 5 hours, the effort, the two levers, the context, and the ground of the prompt. Each is drawn only as long as the stage does not
// say that it has drawn its own (view.made, see view.js). So the stage can take them over one by one, and when it fails, nothing that a person needs is missing.
//   props              takes the same calls as stage.props             show(L, view)    after stage.render(); null: nothing is drawn
import { C } from "./sheets.js";

export function createSpare({ paper }) {
  const v = { knob: 0.5, deny: 0, allow: 0, lit: "", asked: false, context: 0, clock: null }, s = Object.fromEntries(["form", "clock", "knob", "ruler", "deny", "allow"].map((n, i) => [n, paper.sheet(i * 0.1)]));
  const box = (p, k = 1) => [p.x - p.r * k, p.y - p.r * k, p.x + p.r * k, p.y + p.r * k], disc = (g, x, y, r, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const parts = {
    form(L) { s.form.at(L.pad).draw("form", (g, w, h) => { g.fillStyle = "#e4dccd"; g.fillRect(0, 0, w, h); }); },
    clock(L) { const c = L.spots.clock; s.clock.at(box(c)).draw(`${v.clock}`, (g, w) => { const m = w / 2; disc(g, m, m, c.r * 0.8, "#efe9da"); if (v.clock !== null) { g.strokeStyle = "#2f7d4c"; g.lineWidth = c.r * 0.14; g.beginPath(); g.arc(m, m, c.r * 0.62, -Math.PI / 2, -Math.PI / 2 + v.clock * Math.PI * 2); g.stroke(); } }); },
    knob(L) { const k = L.spots.knob; s.knob.at(box(k)).draw(v.knob.toFixed(3), (g, w) => { const m = w / 2, a = -Math.PI / 2 + (v.knob - 0.5) * 4.4; disc(g, m, m, k.r * 0.72, "#26282b"); g.strokeStyle = "#ffffff"; g.lineWidth = k.r * 0.12; g.lineCap = "round"; g.beginPath(); g.moveTo(m + Math.cos(a) * k.r * 0.3, m + Math.sin(a) * k.r * 0.3); g.lineTo(m + Math.cos(a) * k.r * 0.6, m + Math.sin(a) * k.r * 0.6); g.stroke(); }); },
    levers(L) { for (const n of ["deny", "allow"]) { const p = L.spots[n], [a, , c, d] = box(p, 0.8), top = Math.max(p.y - p.r * 0.8, L.context[3] + 2); s[n].at([a, top, c, d]).draw(`${v[n].toFixed(2)}${v.lit === n}${v.asked}`, (g, w, h) => { const m = w / 2, r = Math.min(p.r * 0.3, h * 0.22); g.fillStyle = "#17191b"; g.beginPath(); g.roundRect(m - r * 1.5, 0, r * 3, h, 4); g.fill(); disc(g, m, r * 1.35 + v[n] * (h - r * 2.7), v.lit === n ? r * 1.2 : r, v.asked ? (n === "deny" ? C.red : C.green) : "#7b7f80"); }); } },
    ruler(L) { const [a, , b] = L.ruler, [, top, , low] = L.context; s.ruler.at([a, top, b, low]).draw(v.context.toFixed(3), (g, w, h) => { g.fillStyle = "#b98a3c"; g.fillRect(0, 0, w, h); g.fillStyle = "#8b6323"; g.fillRect(0, 0, w * v.context, h); g.fillStyle = "#3d2f10"; for (let i = 0; i <= 50; i++) g.fillRect((w - 1) * (i / 50), 0, 1, h * (i % 5 ? 0.25 : 0.5)); }); },
  }, sheets = { form: ["form"], clock: ["clock"], knob: ["knob"], levers: ["deny", "allow"], ruler: ["ruler"] };
  return {
    props: { knob(x) { v.knob = x; }, lever(n, x, lit, asked) { v[n] = x; v.asked = !!asked; if (lit) v.lit = n; else if (v.lit === n) v.lit = ""; }, context(x) { v.context = x; }, clock(x) { v.clock = x; } },
    show(L, view) { for (const n of Object.keys(parts)) if (view && view.made[n] !== view.frame) parts[n](L); else for (const x of sheets[n]) s[x].show(false); }, get shown() { return Object.keys(parts).filter((n) => s[sheets[n][0]].mesh.visible); },
  };
}
