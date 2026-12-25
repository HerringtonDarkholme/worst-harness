// The goal is reached, and before the great seal bursts open the power gathers: candles sink, the seal on the desk draws itself, its rim fills, dust runs inward. Then everything is dark for a breath, and it strikes.
// The moments come from the music (music.js), so that light and sound are one. Without music, or when it does not answer in time, the seal bursts at once.
//   power.goal(seconds)   the goal is reached; the music has so long to answer      power.cue(moments, clock)   its answer; null takes everything back softly
//   power.update(dt)      gives { sink, dark, glow }, each 0 to 1, for the lights of the room
import * as THREE from "three";
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x) => Math.min(1, Math.max(0, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a || 1)); return t * t * (3 - 2 * t); }, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const GOLD = [1.0, 0.47, 0.06], AT = V(0, 0.8782, -0.93), LAMP = V(0, 0.98, -0.93), UPWARD = V(0, 1, 0.001); // the same place and signs as the seal of casts.triumph()

export function createPower({ magic, gem, strike, still = false }) {
  let c = null, clock = null, t = 0, wait = 0, sink = 0, glow = 0, dark = 0, turn = 0, up = 0; const burst = () => { c = null; if (!still) { sink *= 0.15; dark = 0; glow = 0; } strike(); };
  return {
    get on() { return !!c || wait > 0; },
    goal(seconds) { if (c) return; if (seconds > 0) wait = seconds; else burst(); },
    cue(moments, at) { const asked = wait > 0; wait = 0; if (!moments) { c = null; return; } if (asked) { c = moments; clock = at; t = 0; } }, // an answer that comes too late has missed its goal
    update(dt) {
      if (wait > 0 && (wait -= dt) <= 0) { wait = 0; burst(); }
      let out = 0; if (c) {
        t += dt; if (clock?.state === "running") t = clock.currentTime - (clock.outputLatency || 0) - c.heard; else clock = null; const breath = c.breath - c.heard, end = c.strike - c.heard; // with the sound off its clock stands still, and the light goes on by itself, to the end
        if (t >= end) { if (t < end + 3) burst(); else c = null; } else { up = still ? 0.55 * smooth(0, 1.4, t) : 0.25 * smooth(0, 1.6, t) + 0.75 * smooth((c.gather - c.heard) * 0.5, breath, t) ** 1.4; out = !still && t >= breath ? 1 : 0; }
      }
      sink = damp(sink, c ? (still ? 0.3 : 0.15 + 0.5 * up) : 0, c ? 2 : 1.3, dt); glow = damp(glow, c && !out ? up : 0, out ? 13 : c ? 4 : 1.6, dt); dark = damp(dark, out, out ? 11 : 6, dt); if (!still) turn += dt * (0.12 + 1.5 * up * up);
      if (glow > 0.01) { for (const [i, size] of [0.62, 0.79].entries()) magic.circle({ at: V(AT.x, AT.y + i * 0.0003, AT.z), normal: UPWARD, size, color: GOLD, power: (0.52 - 0.16 * i) * glow, spin: i ? -turn : turn, fill: up, seed: 11 + i * 7, sides: 5 + i, runes: 26 + i * 8 }); magic.lamp(LAMP, GOLD, 0.006 * glow); magic.lamp(gem, GOLD, 0.004 * glow);
        if (!still && c) { const a = Math.random() * 6.2832, r = 0.78, x = Math.cos(a), z = Math.sin(a); magic.dust({ n: (8 + 80 * up) * dt, at: V(AT.x + x * r, AT.y + 0.015, AT.z + z * r), spread: 0.02, vel: V(-x * 0.75, 0.03, -z * 0.75), speed: 0.02, color: GOLD, power: 1.1, size: 0.003, life: 1.3, rise: 0.02, drag: 1.2, swirl: 0.02 }); } }
      return { sink, dark, glow };
    },
  };
}
