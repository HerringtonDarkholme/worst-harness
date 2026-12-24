// The switch breathes: its light comes softly, stays a moment, goes softly, and rests. How it lights up is a matter of the world, this is only how much, 0 to 1.
//   const breath = createBreath(calm)    breath.start()    breath.end()  the breath that has begun is finished, then no more    breath.off()  at once, for a change of worlds: it counts from the beginning    breath.update(dt)    breath.light    breath.count  how many are over
// calm (reduced motion): it comes once, slowly, and stays until end().
/** Seconds: in, held, out, rest */ const IN = 1.4, HOLD = 0.3, OUT = 1.6, REST = 0.7, SLOW = 3; const soft = (t) => 0.5 - 0.5 * Math.cos(Math.PI * Math.max(0, Math.min(1, t)));
export function createBreath(calm = false) {
  let t = 0, on = false, last = false, light = 0, count = 0;
  return {
    get light() { return light; }, get count() { return count; }, get on() { return on; }, start() { last = false; if (!on) { on = true; t = 0; } }, end() { last = true; }, off() { on = last = false; light = count = 0; },
    update(dt) {
      if (!on) return; t += dt; if (calm) { if (t > SLOW) count = 1; light = last ? Math.max(0, light - dt / SLOW) : Math.max(light, soft(t / SLOW)); if (last && !light) on = false; return; }
      light = t < IN + HOLD ? soft(t / IN) : 1 - soft((t - IN - HOLD) / OUT); if (t >= IN + HOLD + OUT) { light = 0; if (last) { on = false; count++; return; } if (t >= IN + HOLD + OUT + REST) { t = 0; count++; } }
    },
  };
}
