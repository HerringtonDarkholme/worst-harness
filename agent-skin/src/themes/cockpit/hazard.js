// The hazard lights say one thing only: this is the car you are pointing at.
//   const hazard = createHazard({ calm, tick }); hazard.point(id); hazard.update(dt); hazard.id, hazard.glow (0..1)   the lamps on the road and the car on the screen take the same glow, so they blink together
// It begins when the pointer has rested on one car for a moment, at once with light; a pointer that only crosses starts nothing. When it goes, the flash that is on ends first. One car at a time.
export const REST = 0.08, ON = 0.36, OFF = 0.31; // seconds: a flash and the pause after it, 1.5 times a second

export function createHazard({ calm = 1, tick = () => {} } = {}) {
  let want = null, id = null, rested = 0, t = 0, glow = 0, ticks = 0, over = false;
  const start = () => { id = want; t = 0; ticks = 0; over = false; click(); }, click = () => { if (calm === 1 && ticks < 2) tick(ticks); ticks++; };
  return {
    get id() { return id; }, get glow() { return glow; },
    /** The car under the pointer or chosen with the keys, or null. */
    point(next) { if (next === want) return; want = next; rested = 0; },
    /** This car has gone: nothing is left to blink. */
    drop(gone) { if (want === gone) want = null; if (id === gone) { id = null; glow = 0; } },
    update(dt) {
      rested += dt; if (id !== null && want !== id) over = true; if (id !== null && want === id) over = false;
      if (id !== null) { t += dt; if (over && want !== null && rested >= REST) id = null; /* the hand is on another one already */ else if (over && (calm < 1 || t >= ON + 0.14)) id = null; else if (t >= ON + OFF) { t %= ON + OFF; click(); } }
      if (id === null) glow = 0;
      if (id === null && want !== null && rested >= REST) start();
      const lit = id !== null && (calm < 1 || t < ON), k = lit ? 1 - Math.exp(-38 * dt) : Math.exp(-17 * dt); glow = calm < 1 ? (id !== null && !over ? 1 : 0) : lit ? glow + (1 - glow) * k : glow * k; if (glow < 0.004) glow = 0;
    },
    reset() { want = id = null; glow = 0; },
  };
}
