// What is heard, for everybody who moves: where the beat is, how full the music is, which strokes come next. It follows the recording that plays (pack.json knows its bars, hits.js its strokes).
// Without sound an inner clock beats while the agent works, with strokes of its own.
import pack from "./music/pack.json" with { type: "json" };
import { HITS } from "./hits.js";
import { moments } from "./show.js";
const P = new Map(pack.pieces.map((p) => [p.id, p])), OWN = ["9000400090040000", "0000800000008010", "7060806070608065"], clamp = (x) => Math.min(1, Math.max(0, x));
export const createPulse = (dice = Math.random) => {
  let last = -1, stood = 0, inner = 0, id = "", wander = dice() * 6;
  const pulse = {
    beat: 0, /* counts on for ever, a whole number on each beat */ sure: false, barNo: 0, /* counts the bars for ever */ /* the beat is that of the recording */ step: 0, at8: 0, half: 0.29, /* the eighth we are in, how far, how long it is */ bar: 0, full: 0.4, play: 0, /* 0: nobody plays, 1: all */ part: 0, /* counts the pieces of music */ role: "", hold: 0, strike: 99, /* seconds since a goal struck */ now: 0,
    /** how strong a stroke is, 0 to 1. kind: 0 the big drum, 1 the snare, 2 the cymbals; ahead: how many eighths from now */
    stroke(kind, ahead = 0) { const h = pulse.sure ? HITS[id]?.[kind] : OWN[kind]; if (!h) return 0; let i = pulse.step + ahead; i = ((i % h.length) + h.length) % h.length; return +h[i] / 9; },
    update(dt, s, kit) {
      pulse.now += dt; const l = kit?.mem?.music?.log, c = kit?.ctx?.currentTime ?? 0; stood = c === last ? stood + dt : 0; last = c; let p = null, t = 0;
      if (l?.length && stood < 0.4) { const now = c - (kit.ctx.outputLatency || 0) + 0.01; let e = null; for (let i = l.length - 1; i >= 0 && i > l.length - 4; i--) if (l[i].at <= now) { e = l[i]; break; } if (e && P.has(e.id)) { p = P.get(e.id); t = now - e.at + (p.bars[e.from] ?? 0); if (t > p.len + 0.25) p = null; else if (id !== `${e.id}` || pulse.key !== e.at) { id = e.id; pulse.key = e.at; pulse.part++; } } }
      const m = moments(), holds = m && m.t >= m.breath && m.t < m.strike; pulse.strike = m && m.t >= m.strike ? m.t - m.strike : 99; let want = 0, long = 0.577, target = null;
      if (p) { let b = p.bars.length - 1; while (b > 0 && p.bars[b] > t) b--; const len = (p.bars[b + 1] ?? p.len) - p.bars[b], x = clamp((t - p.bars[b]) / len) * 8, n = Math.min(7, Math.floor(x)); long = len / 4; pulse.bar = b; pulse.step = b * 8 + n; pulse.at8 = clamp(x - n); target = x / 2; want = p.n !== undefined && p.full < 0.02 ? 0.25 : 1; pulse.full += (clamp(p.full * (p.role === "quiet" ? 0.55 : p.role === "finale" ? 1.35 : 1.1)) - pulse.full) * (1 - Math.exp(-dt * 1.6)); pulse.role = p.role; }
      else { inner += dt / (long / 2); const x = inner % 16; pulse.step = Math.floor(x); pulse.at8 = x - pulse.step; pulse.bar = Math.floor(inner / 8); if (inner % 32 < dt / (long / 2)) pulse.part++; target = (x % 8) / 2; want = s.working && !s.waiting ? 1 : 0; pulse.role = want ? "main" : ""; pulse.full += (0.36 + 0.2 * Math.sin(pulse.now / 19 + wander) + 0.12 * Math.sin(pulse.now / 7.3) - pulse.full) * (1 - Math.exp(-dt)); }
      pulse.sure = !!p; { const n = pulse.bar + pulse.part * 1000; if (n !== pulse.barKey) { pulse.barKey = n; pulse.barNo++; } } pulse.half = long / 2; pulse.beat += dt / long; let off = ((target - pulse.beat) % 4 + 6) % 4 - 2; pulse.beat += Math.abs(off) > 1 ? off * (1 - Math.exp(-dt * 3)) : off * (1 - Math.exp(-dt * 9)); // drawn to the beat, never thrown
      pulse.gather = !!m && m.t >= m.gather && m.t < m.strike; if (holds) want = 0; pulse.play += (want - pulse.play) * (1 - Math.exp(-dt * (holds ? 9 : want ? 2.6 : 1.8))); pulse.hold += ((s.waiting ? 1 : 0) - pulse.hold) * (1 - Math.exp(-dt * 2.2)); pulse.still = holds ? 1 : 0;
      return pulse;
    },
  };
  return pulse;
};
