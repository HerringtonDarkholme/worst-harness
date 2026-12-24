// Compacting: the bag with the tapes of this conversation. It stands open while there is something in it; while the context is compacted, its zip runs shut.
import { damp, hit, part, size } from "./kit.js";
export const bag = ({ thing, shadow, shader, maps, strip, still }) => {
  const under = shadow(8.6, 0.85), body = shader(8.7, { shut: { value: maps.zip }, wide: { value: maps["zip-open"] }, k: { value: 0 } }, "varying vec2 q; uniform sampler2D shut,wide; uniform float k; void main(){ vec4 a=texture2D(shut,vec2(q.x,1.-q.y)),b=texture2D(wide,vec2(q.x,1.-q.y)); float m=1.-smoothstep(k-.035,k+.035,q.x); m=k<.01?0.:k>.985?1.:m; vec4 c=mix(b,a,m); c.rgb*=vec3(.92,.86,.80); gl_FragColor=c; }"), pull = thing("slider", 8.8, { tint: [0.95, 0.88, 0.78] }); let L = null, r = null, k = 0, rested = 0;
  return {
    lay(layout) { L = layout; const u = L.u, w = Math.max(168 * u, Math.min(116, 215 * u)), /* never so small that its own tape hides it */ x = L.mic[0] + 27 * u - (w - 168 * u) * 0.35, y = L.H - 173 * u; r = [x, y - w * 0.296, x + w, y]; body.at(r); under.at([r[0] - 10 * u, r[3] - 22 * u, r[2] + 16 * u, r[3] + 11 * u]); },
    update(dt, st, { shown, rest, over }) {
      if (rest !== null) { rested = 5; k = still ? 1 : Math.max(k, Math.min(0.9, rest * 0.95)); } else if (rested > 0) { rested -= dt; k = still ? 1 : damp(k, 1, 5, dt); } else k = still ? 0 : Math.max(0, k - dt * 0.35); // it is shut when the work is done, and opens again after a moment
      const u = L.u, w = r[2] - r[0], h = r[3] - r[1], at = r[0] + w * (0.08 + 0.84 * k), y = r[1] + h * (k < 0.02 ? 0.24 : 0.165); body.u.k.value = 0.08 + 0.84 * k - (k < 0.01 ? 0.08 : 0) + (k > 0.99 ? 0.08 : 0); pull.at([at - 6 * u, y - 7 * u, at + 34 * u, y + 6 * u]);
      strip("bag", rest !== null ? "Compacting" : "Compact", [(r[0] + r[2]) / 2, r[1] + h * (u < 0.7 ? 0.8 : 0.68)], 17, { n: 1, most: w * 0.7, lit: over === "bag", shown, tilt: -0.02 });
    },
    pick(x, y, st) { return hit(r, x, y) ? { name: st.resting ? null : "rest", cursor: st.resting ? "off" : undefined, over: "bag", at: r, hint: st.resting ? "The context is being compacted" : "Compact the context: only what matters stays" } : null; },
  };
};
