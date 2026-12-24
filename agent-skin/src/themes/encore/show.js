// The light of the club when a goal is met. The music names four moments, on its own clock: the goal is heard, the room gathers, holds its breath, and the finale strikes. The light goes with them. Without music, or with reduced motion, nothing of it.
let cue = null, clock = null;
/** moments: { heard, gather, breath, strike }, or null when it was called off; ctx: the clock they are on */ export const onCue = (moments, ctx) => { cue = moments; if (ctx) clock = () => ctx.currentTime; };
const ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / Math.max(0.01, b - a))); return t * t * (3 - 2 * t); };
/** How bright the room is, 1 as always: it sinks while the music gathers, is nearly dark in the breath, opens with the strike and comes back slowly. Once for a goal, never a flicker. */
export const house = () => {
  if (!cue || !clock) return 1; const t = clock(), { heard, gather, breath, strike } = cue;
  if (t >= strike) { const s = t - strike; if (s > 30) { cue = null; return 1; } return 1 + 0.24 * Math.exp(-s / 1.1) + 0.10 * (1 - ease(12, 30, s)); }
  return 1 - 0.10 * ease(heard, gather, t) - 0.38 * ease(gather, breath, t) - 0.26 * ease(breath, breath + (strike - breath) * 0.5, t);
};
