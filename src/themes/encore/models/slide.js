// How the boxes of earlier sessions move: under the hand a box comes out of its pile a little; one can pull it out, and when it is far enough out on letting go, its session opens. Otherwise it slides back.
//   Only the movement, in points of the window: what a box looks like is drawn by whoever owns it.
//   A box rubs on its neighbours: it starts and stops softly, and the last bit back it goes slowly.
const PEEK = 9, OPEN = 64, FAR = 120; // how far it comes out by itself, from where it opens, and as far as the hand can pull it

/** still: reduced motion, only the end state. */
export function create({ still = false } = {}) {
  let list = [], held = null, moving = false; const state = new Map(), of = (id) => state.get(id) ?? state.set(id, { x: 0, v: 0 }).get(id);
  return {
    PEEK, OPEN, get moving() { return moving; }, get held() { return held?.id ?? null; },
    /** boxes: [{ id, box: [left, top, right, bottom] in window pixels, way: [1, 0] to the right or [0, -1] upwards }]; u: pixels for each point */
    lay(boxes, u = 1) { list = boxes.map((b) => ({ way: [1, 0], ...b, u })); const ids = new Set(list.map((b) => b.id)); for (const id of state.keys()) if (!ids.has(id)) state.delete(id); if (held && !ids.has(held.id)) held = null; },
    /** Which box lies here, also where it is out now. */
    pick(x, y) { return [...list].reverse().find(({ id, box: [l, t, r, b], way, u }) => { const o = of(id).x * u, dx = way[0] * o, dy = way[1] * o; return x >= l + Math.min(0, dx) && x <= r + Math.max(0, dx) && y >= t + Math.min(0, dy) && y <= b + Math.max(0, dy); })?.id ?? null; },
    /** kind: down, move, up, leave. On "up" it gives { id, open }: open says whether the session is to be opened. A click without pulling opens too. */
    pointer(kind, x, y) {
      if (kind === "down") { const id = this.pick(x, y), b = list.find((o) => o.id === id); held = b ? { id, x, y, from: of(id).x, b, far: 0 } : null; return held ? { id, open: false } : null; }
      if (!held) return null; if (kind === "move") { const pull = ((x - held.x) * held.b.way[0] + (y - held.y) * held.b.way[1]) / held.b.u; held.far = Math.max(held.far, Math.abs(x - held.x) + Math.abs(y - held.y)); const w = held.from + pull; held.to = w < 0 ? 0 : w < OPEN ? w : OPEN + (FAR - OPEN) * (1 - Math.exp(-(w - OPEN) / (FAR - OPEN))); return { id: held.id, open: false }; } // beyond the point where it opens it gets heavier
      const h = held; held = null; if (kind !== "up") return { id: h.id, open: false }; return { id: h.id, open: h.far < 4 || (h.to ?? 0) >= OPEN };
    },
    /** over: the id under the hand. */
    update(dt, { over = null } = {}) {
      moving = false; const d = Math.min(dt, 0.1);
      for (const { id } of list) { const s = of(id), mine = held?.id === id, to = mine ? held.to ?? Math.max(PEEK, held.from) : over === id && !held ? PEEK : 0; if (still) { s.x = to; s.v = 0; continue; } const f = mine ? 900 : 190, c = mine ? 58 : 27; for (let t = d; t > 1e-5; t -= 1 / 240) { const h = Math.min(t, 1 / 240); s.v += ((to - s.x) * f - s.v * c) * h; s.x += s.v * h; } if (s.x < 0) { s.x = 0; s.v = 0; } if (Math.abs(to - s.x) + Math.abs(s.v) * 0.02 > 0.02) moving = true; else { s.x = to; s.v = 0; } }
      return moving;
    },
    /** How far a box is out, in points, and how much it tilts (radians): a box that is pulled by its end hangs a little. */
    out(id) { const s = state.get(id); return s ? { x: s.x, tilt: 0.045 * Math.min(1, s.x / OPEN) } : { x: 0, tilt: 0 }; },
  };
}
