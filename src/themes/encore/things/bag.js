// Compacting: the bag with the tapes of this conversation. Its body, its zip and how it moves: models/bag.js. Here is what stands on it and what a click does.
import { create } from "../models/bag.js";
import { flat, MARKER, scrawl, tape } from "../words.js";
import { hit } from "./kit.js";
export const bag = (kit) => {
  const { still, renderer } = kit, body = create(kit), label = flat(); let L = null;
  return {
    lay(layout) { L = layout; const u = L.u, x = L.mic[0] + 12 * u; body.lay({ ...L, bag: [x, 0, x, L.H - 185 * u] }); },
    update(dt, st, { rest, over, press }) {
      const { w, h } = body.tag, t = rest !== null ? "Compacting" : "Compact", high = h / 1.46; body.label(label.draw(`${t}|${w}|${h}`, w, h, Math.min(4, L.u * renderer.getPixelRatio() * 1.4), (g) => tape(g, w / 2, h / 2, w - high * 0.46, high, { seed: 5, age: 0.30, lift: 1, cloth: 1, paper: [190, 168, 131], rest: 0.5, color: MARKER, write: (o) => { let px = high * 0.86; o.font = `400 ${px}px 'Encore Hand'`; px = Math.min(px, (px * (w - high * 1.3)) / o.measureText(t).width); scrawl(o, t, 0, px * 0.33, px, "#000000", "center"); } })));
      body.update(dt, { rest, over: over === "bag", press: !!press?.bag });
    },
    pick(x, y, st) { return hit(body.box, x, y) ? { name: st.resting ? null : "rest", cursor: st.resting ? "off" : undefined, over: "bag", at: body.box, hint: st.resting ? "The context is being compacted" : "Compact the context: only what matters stays" } : null; },
    dispose() { body.dispose(); label.dispose(); },
  };
};
