// The light of the club when a goal is met. The music names four moments, on its own clock: the goal is heard, the room gathers, holds its breath, and the finale strikes. The light goes with them. Without music, or with reduced motion, nothing of it.
let cue = null, clock = null, seen = 0, wall = 0, own = false, level = 1, back = null;
const real = () => performance.now() / 1000, ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / Math.max(0.01, b - a))); return t * t * (3 - 2 * t); };
// The clock of the music stands still when the sound is switched off, and is gone after a change of theme. Then the real clock takes the light to its end: the room never stays dark.
const time = () => { if (!own && clock.state && clock.state !== "running") { own = true; wall = real() - seen; } return (seen = Math.max(seen, own ? real() - wall : clock.currentTime)); };
/** moments: { heard, gather, breath, strike }, or null when it was called off; ctx: the clock they are on */
export const onCue = (moments, ctx) => { back = moments || !cue ? null : { from: level, at: real() }; cue = moments; if (ctx) { clock = ctx; seen = ctx.currentTime; own = false; } };
/** The four moments and what time it is on their clock, or null. */
export const moments = () => (cue ? { ...cue, t: time() } : null);
/** How bright the room is, 1 as always: it sinks while the music gathers, is nearly dark in the breath, opens with the strike and comes back slowly. Once for a goal, never a flicker. Called off, it comes back within a second. */
export const house = () => (level = now());
function now() {
  if (!cue) { if (!back) return 1; const k = ease(0, 0.9, real() - back.at), v = back.from + (1 - back.from) * k; if (k >= 1) back = null; return v; }
  const t = time(), { heard, gather, breath, strike } = cue;
  if (t >= strike) { const s = t - strike; if (s > 30) { cue = null; return 1; } return 1 + 0.24 * Math.exp(-s / 1.1) + 0.10 * (1 - ease(12, 30, s)); }
  return 1 - 0.10 * ease(heard, gather, t) - 0.38 * ease(gather, breath, t) - 0.26 * ease(breath, breath + (strike - breath) * 0.5, t);
}
