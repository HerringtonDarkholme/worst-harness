// What the music is told.
//   mood(state)     work, wait (somebody has to answer), rest (compaction) or idle
//   createPace()    fast(state): context over 80 %, or 9 calls within 20 s, and then for 24 s more. A compaction ends it at once; the context counts again when it has been measured anew.   heard(): a call has begun
//   createGoal()    the goal is reached. The music has a second to say when it gathers, holds its breath and strikes; without music, or without an answer, OWN are the times
//     goal(seconds)     cue(moments, clock)   { heard, gather, breath, strike } on the clock of the sound; null calls it off     update(dt)     show: { t, c } from the first moment until everything is as it was, else null     on(name, asked) is called at each of the four; asked: the music gives them
import { AFTER } from "./goal.js";
const FULL = 0.8, MANY = 9, SPAN = 20, STAY = 24, FOUR = ["heard", "gather", "breath", "strike"], OWN = { heard: 0, gather: 0.7, breath: 3, strike: 3.5 };
export const mood = (s) => (s.resting ? "rest" : s.gate || s.plan || s.ask || s.form || s.link ? "wait" : s.working ? "work" : "idle");
export const createPace = (now = () => performance.now() / 1000) => {
  let calls = [], held = -1, old = null;
  return { heard() { const t = now(); calls = calls.filter((x) => t - x < SPAN); calls.push(t); },
    fast(s) { const t = now(), health = s?.known?.health ? s.health : null; if (s?.resting) { calls = []; held = -1; old = health; return false; } if (old !== null && health !== old) old = null; const full = old === null && health !== null && 1 - health > FULL, busy = calls.filter((x) => t - x < SPAN).length >= MANY; if (full || busy) held = t + STAY; return t < held; } };
};
export const createGoal = (on) => {
  let wait = 0, c = null, clock = null, asked = false, t = 0, n = 0; const begin = (moments, at, mine) => { c = moments; clock = at; asked = mine; t = c.heard; n = 0; };
  return { get running() { return wait > 0 || (!!c && n < 4); }, get show() { return c && { t, c }; },
    goal(seconds = 0) { if (wait > 0 || (c && n < 4)) return; if (seconds > 0) wait = seconds; else begin(OWN, null, false); },
    cue(moments, at) { if (!moments) { wait = 0; c = null; } else if (wait > 0) { wait = 0; begin(moments, at, true); } }, // an answer that comes too late has missed its goal
    update(dt) { if (wait > 0 && (wait -= dt) <= 0) { wait = 0; begin(OWN, null, false); } if (!c) return; t += dt; if (n < 4 && clock?.state === "running") t = clock.currentTime - (clock.outputLatency || 0); /* with the sound off its clock stands still, and the time goes on by itself */ while (n < 4 && t >= c[FOUR[n]]) on(FOUR[n++], asked); if (t > c.strike + AFTER) c = null; } };
};
