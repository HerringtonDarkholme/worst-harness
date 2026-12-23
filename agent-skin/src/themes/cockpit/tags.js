// Where the name tags stand on the screen in the dash: over their cars, never over each other, never over the words at the edges. Nothing here draws; units are pixels as the person sees them.
//   const tags = createTags();   tags.lay(dt, items, area, blocks)   item: { id, x, y, r, w, h }   x, y: the middle of the car's roof; r: half its width; w, h: the size of its tag
//   an item gets { tx, ty: the middle of its tag, hidden, edge: "left" | "right" | "up" | "down" | null }
export const LEAST = 44; // a thing to click is at least so large
const clamp = (x, a, b) => (a > b ? (a + b) / 2 : Math.min(b, Math.max(a, x)));

export function createTags() {
  const at = new Map();
  const over = (a, b, gap = 0) => { const dx = (a.w + b.w) / 2 + gap - Math.abs(a.tx - b.tx), dy = (a.h + b.h) / 2 + gap - Math.abs(a.ty - b.ty); return dx > 0 && dy > 0 ? [dx, dy] : null; };
  const free = (p, placed, blocks, gap) => !placed.some((q) => over(p, q, gap)) && !blocks.some((b) => over(p, b, gap));
  return {
    lay(dt, items, area, blocks = [], held = null) {
      const seen = new Set(items.map((i) => i.id)); for (const k of at.keys()) if (!seen.has(k)) at.delete(k);
      const inside = (p) => { p.tx = clamp(p.tx, area.x0 + p.w / 2, area.x1 - p.w / 2); p.ty = clamp(p.ty, area.y0 + p.h / 2, area.y1 - p.h / 2); }, walls = blocks.map((b) => ({ tx: (b.x0 + b.x1) / 2, ty: (b.y0 + b.y1) / 2, w: b.x1 - b.x0, h: b.y1 - b.y0 }));
      // Each one keeps its place beside its own car. Only when that place is taken it looks for the nearest free one, and then stays with that.
      const placed = [], order = [...items].sort((a, b) => (b.id === held) - (a.id === held) || (at.get(b.id)?.age ?? 0) - (at.get(a.id)?.age ?? 0));
      for (const p of order) {
        const old = at.get(p.id), home = { x: p.x, y: p.y - p.h / 2 - 4 }, m = old ?? { ox: 0, oy: 0, x: home.x, y: home.y, age: 0 }; at.set(p.id, m); m.age += dt;
        const hides = () => items.reduce((n, q) => { if (q.edge) return n; const w = Math.min(p.w, (p.w + q.r * 2.2) / 2 - Math.abs(p.tx - q.x)), h = Math.min(p.h, (p.h + q.r * 1.5) / 2 - Math.abs(p.ty - (q.y + q.r * 0.7))); return w > 0 && h > 0 ? n + (w * h) / (q.r * q.r * 3.3) : n; }, 0); // how much of the cars it covers
        const across = () => items.reduce((n, q) => { if (q === p || q.edge) return n; const dx = p.x - p.tx, dy = p.y - p.ty, t = clamp(((q.x - p.tx) * dx + (q.y + q.r * 0.6 - p.ty) * dy) / (dx * dx + dy * dy || 1), 0, 1), x = p.tx + dx * t, y = p.ty + dy * t; return Math.abs(x - q.x) < q.r && Math.abs(y - q.y - q.r * 0.6) < q.r * 0.8 && Math.hypot(x - p.x, y - p.y) > p.r ? n + 1 : n; }, 0); // cars that stand between it and its own
        const gap = (q) => Math.hypot(Math.max(0, Math.abs(p.tx - q.x) - p.w / 2 - q.r * 1.1), Math.max(0, Math.abs(p.ty - (q.y + q.r * 0.6)) - p.h / 2 - q.r * 0.7)), strange = () => { const mine = gap(p); return items.some((q) => { if (q === p || q.edge) return false; const g = gap(q); return g < 10 && g < mine - 4; }) ? 1 : 0; }; // it stands right beside another car, and its own is further away: everybody would read it as that one's name
        // A place is good when it touches its own car, better when it is over it, and bad when it lies on somebody else's or reads as the name of it.
        const cost = (x, y) => { p.tx = x; p.ty = y; inside(p); if (!free(p, placed, walls, 3)) return Infinity; const dx = Math.max(0, Math.abs(p.tx - p.x) - p.w / 2 - p.r * 1.1), dy = Math.max(0, Math.abs(p.ty - (p.y + p.r * 0.6)) - p.h / 2 - p.r * 0.7); return Math.hypot(dx, dy) * 1.5 + Math.abs(p.tx - p.x) * 0.12 + (p.ty > p.y ? 9 : 0) + hides() * 90 + across() * 22 + strange() * 34; };
        const now = cost(home.x + m.ox, home.y + m.oy); m.calm = (m.calm ?? 0) - dt; if (now === Infinity || (held === null && m.calm < 0 && now > 20)) { // nothing changes its place only to stand better while a hand is on the tags
          let best = { c: now === Infinity ? now : now - 13, x: 0, y: 0 }; for (let y = area.y0 + p.h / 2; y <= area.y1 - p.h / 2 + 0.1; y += 7) for (let x = area.x0 + p.w / 2; x <= area.x1 - p.w / 2 + 0.1; x += 9) { const c = cost(x, y) + Math.hypot(x - m.x, y - m.y) * 0.08; if (c < best.c) best = { c, x, y }; }
          if (best.x) { m.ox = best.x - home.x; m.oy = best.y - home.y; } m.calm = 0.9;
        }
        p.hidden = cost(home.x + m.ox, home.y + m.oy) === Infinity;
        const k = 1 - Math.exp(-9 * dt), x = m.x + (p.tx - m.x) * k, y = m.y + (p.ty - m.y) * k; if (!p.hidden) { const goal = [p.tx, p.ty]; p.tx = x; p.ty = y; inside(p); m.wait = Math.max(0, (m.wait ?? 0) - dt * 0.2); if (!free(p, placed, walls, 0)) { p.tx = m.x; p.ty = m.y; inside(p); m.wait += dt * 1.2; } if (!free(p, placed, walls, 0) || m.wait > 1.2) { m.wait = 0; [p.tx, p.ty] = goal; if (Math.hypot(goal[0] - m.x, goal[1] - m.y) > 12) m.show = 0; } /* another one is in its way: it waits a little, then goes out here and comes up there */ m.show = Math.min(1, (m.show ?? 0) + dt * 5); p.show = m.show; m.x = p.tx; m.y = p.ty; placed.push(p); }
      }
      return items;
    },
    clear() { at.clear(); },
  };
}

/** The one a pointer means: a tag or a car that it is on, else the nearest within reach. Every target is at least LEAST wide and high; where two reach over each other, the nearer one counts. */
export function aim(items, x, y) {
  const off = (dx, dy, w, h) => { const a = Math.abs(dx) - w / 2, b = Math.abs(dy) - h / 2, ra = Math.max(0, (LEAST - w) / 2), rb = Math.max(0, (LEAST - h) / 2); return a > ra || b > rb ? Infinity : Math.hypot(Math.max(0, a), Math.max(0, b)) || -1; }; // -1: on it; a number: so far beside it, and still within reach
  let best = null; const take = (p, d, rank) => { if (d < Infinity && (!best || d < best.d || (d === best.d && rank < best.rank))) best = { p, d, rank }; };
  for (const p of items) { if (!p.hidden) take(p, off(x - p.tx, y - p.ty, p.w, p.h), 0); if (!p.edge) take(p, off(x - p.x, y - (p.y + p.r * 0.75), p.r * 2.2, p.r * 1.7), 1 + Math.hypot(x - p.x, y - p.y) * 1e-3); }
  return best?.p ?? null;
}
