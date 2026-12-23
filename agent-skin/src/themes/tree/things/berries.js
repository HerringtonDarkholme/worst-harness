// The answer to a request: two shoots bend down in front of the bough. Left the thorny rose hip: Deny. Right the mistletoe: Allow. They are small and
// stand to the right of the prompt, a word beside each: the request itself, with the same answers as lines, stands in the conversation. Nothing here answers a request; it only shows it and says where to press.
import * as THREE from "three";
import { clamp, createPrint, createSwing, damp, smooth } from "./print.js";
import { createWords } from "./words.js";
import denyUrl from "./pictures/deny.webp"; import allowUrl from "./pictures/allow.webp";
// where the shoot leaves the upper edge of the bough, where its fruit hangs (from the root, in world units), where the word starts
const SIDES = [{ name: "deny", url: denyUrl, root: [0.09, 0.012], at: [0.398, 0.972], h: 1.06, turn: 0, word: [0.449, 0.930], align: "left" },
  { name: "allow", url: allowUrl, root: [0.012, 0.925], at: [0.500, 0.868], h: 1.02, turn: 0.29, word: [0.568, 0.930], align: "left" }];
export function createBerries({ light, rand = Math.random, reduced = false }) {
  const group = new THREE.Group(), sides = SIDES.map((s, i) => { const p = createPrint({ url: s.url, light, h: s.h, root: s.root, shadow: 0.66, throwTo: [0.07, -0.08], blur: 3.4, order: 30, curl: 0.35, from: i ? 0.16 : 0.09, onBough: 0.02 }), w = createWords({ size: 0.2, order: 42, align: s.align }); p.place(...s.at); p.group.rotation.z = s.turn; w.place(...s.word); p.alpha(0); group.add(p.group, w.group);
    return { ...s, i, p, w, up: 0, glow: 0, press: 0, swing: createSwing(46, 3.4), text: "" }; });
  let open = false, hover = null, picked = null, since = 0, clear = 0, wind = 0, t = rand() * 9;
  const set = (v) => {
    if (v.words) sides.forEach((s, i) => { s.text = v.words[i] ?? s.text; s.w.say(s.text, { max: 24, pool: 0.62 }); });
    if (v.open !== undefined && v.open !== open) { open = v.open; since = 0; if (open) { picked = null; clear = 0; for (const s of sides) { s.press = 0; if (!s.text) s.w.say(s.text = s.i ? "Allow" : "Deny", { pool: 0.62 }); s.swing.rest(reduced ? 0 : 0.7 + rand() * 0.2); } } }
    if (v.picked !== undefined && v.picked !== picked) { picked = v.picked; since = 0; const s = sides.find((x) => x.name === picked); if (s && !reduced) { s.swing.push(-3.4); } }
    if (v.hover !== undefined) hover = v.hover; if (v.press) { const s = sides.find((x) => x.name === v.press); if (s) s.press = 1; } if (v.wind !== undefined) wind = v.wind;
  };
  return { group, set, get open() { return open; }, ready: Promise.all(sides.map((s) => s.p.ready)),
    update(dt) { t += dt; since += dt; clear += dt; /* since they came: the name of the branch fades first */ for (const s of sides) {
      // The right one follows a moment later. A picked one stays a little and shakes; the other leaves at once.
      const mine = picked === s.name, there = open ? since > s.i * 0.09 : mine && since < 0.7; if (!there && s.up < 0.003) { s.up = 0; s.p.alpha(0); s.w.alpha(0); continue; } s.up = damp(s.up, there ? 1 : 0, there ? 7 : 9, dt); const lit = hover === s.name || mine; s.glow = damp(s.glow, lit ? 1 : 0, 12, dt); s.press = damp(s.press, 0, 9, dt);
      const breeze = reduced ? 0 : (Math.sin(t * 0.9 + s.i * 2.1) * 0.018 + Math.sin(t * 2.3 + s.i) * 0.008) * (1 + wind * 3), a = s.swing.to(there ? 0 : 0.9, dt); s.p.bend(a * 0.55 + breeze - s.press * 0.10); s.p.grow((0.55 + 0.45 * smooth(s.up)) * (1 + s.glow * 0.045 - s.press * 0.03)); s.p.alpha(clamp(s.up * 1.6)); s.p.gain(1 + s.glow * 0.22); s.p.warm(s.glow * 0.5);
      s.w.alpha(clamp((s.up - 0.45) * 2.2) * clamp((clear - 0.24) * 6) * (hover && !lit ? 0.82 : 1)); s.w.group.scale.setScalar(1 + s.glow * 0.05); } },
    hot: () => (open ? sides.map((s) => { const a = s.p.box, b = s.w.box; return { name: s.name, over: s.name, cursor: "press", box: [a[0] + 0.01, Math.min(a[1], b[1]) + 0.01, Math.max(a[2], b[2]) + 0.008, Math.max(a[3], b[3])] }; }) : []),
    get boxes() { return sides.filter((s) => s.up > 0.2).map((s) => s.w.box); }, dispose() { for (const s of sides) { s.p.dispose(); s.w.dispose(); } group.removeFromParent(); } };
}
