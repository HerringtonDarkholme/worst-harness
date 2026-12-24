// The scale on the tape machine: what it says when one points at it. The needle itself belongs to the machine (models/deck.js).
import { hit } from "./kit.js";
export const meter = () => {
  let r = null;
  return {
    lay(L) { const u = L.u, D = L.deck, w = 86 * u, x = D[0] + (D[2] - D[0]) * 0.775, y = D[1] + (D[3] - D[1]) * 0.44; r = [x, y, x + w, y + w * 0.619]; },
    update() {},
    pick(x, y, st, { used }) { return hit(r, x, y) ? { name: "usage", over: "meter", at: r, hint: used === null ? "Context: not known yet" : `Context: ${Math.round(used * 100)}% used${st.tokens && st.window ? `, ${Math.round(st.tokens / 1000)}k of ${Math.round(st.window / 1000)}k tokens` : ""}` } : null; },
  };
};
