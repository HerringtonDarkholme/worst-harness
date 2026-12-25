// What the instruments in front of the passenger say (panel.js), taken from the state of the session (state.trip, src/trip.js). No picture in here, so that test/dials.test.mjs can read it.
import { KINDS, ranOf } from "../../trip.js";

/** hours as well from the moment on when the minutes need a third digit */
export const clockOf = (seconds) => { const t = Math.floor(seconds), m = Math.floor(t / 60), two = (n) => String(n).padStart(2, "0"); return m < 100 ? { text: two(m) + two(t % 60), sign: ":" } : { text: two(Math.min(99, Math.floor(m / 60))) + two(m % 60), sign: "h" }; };
export const brief = (n) => (n < 1000 ? String(n) : n < 9950 ? `${(n / 1000).toFixed(1)}k` : `${Math.round(n / 1000)}k`);
/** Where the hand of the lines stands, in turns of the whole scale 0..1: 1, 10, 100, 1000 are as far from each other, and none at all lies before the 1 */
export const scaleOf = (n) => (n < 1 ? -0.02 : Math.min(1, Math.log10(n) / 3));

export function readingsOf(s, now = Date.now()) {
  const t = s.trip, seconds = ranOf(t, now) / 1000, login = s.mcp.filter((m) => m.status === "needs-auth").map((m) => m.name); let kind = -1; for (const c of s.tools.values()) { const k = KINDS.indexOf(c.kind); if (k >= 0) kind = k; }
  return {
    seconds, clock: clockOf(seconds), over: !s.working && seconds >= 1, works: s.working,
    files: t.files.size, added: t.added, removed: t.removed, lines: t.sure && t.files.size > 0 ? [`+${brief(t.added)}`, `\u2212${brief(t.removed)}`] : null,
    calls: t.calls, shares: KINDS.map((k) => t.kinds[k]), kind, // the last one that runs now
    tests: t.tests && { ...t.tests, text: t.tests.ok ? "Tests passed" : "Tests failed" }, login, silent: !!s.retry,
  };
}
/** Which kind grew: for calls that were over before anybody saw them run. -1: none, or so many at once that the page only now hears of the session so far */
export const newestOf = (before, now) => { const more = now.map((n, i) => n - before[i]), sum = more.reduce((a, b) => a + b, 0); return sum > 0 && sum <= 6 ? more.indexOf(Math.max(...more)) : -1; };
/** What a press of each would do, in the words of the hint. null: it would do nothing, so it is no control now */
export const hintOf = (name, r) => {
  if (name === "usage") return "Usage (/usage)"; if (name === "diff") return "What changed (/diff)";
  if (name === "tests") return r.tests && `${r.tests.text}${r.tests.old ? ", but files have changed since" : ""}. Opens that run (/tests)`;
  if (name === "servers") return r.login.length ? `${r.login.length === 1 ? `${r.login[0]} needs you to sign in` : `${r.login.length} servers need you to sign in`} (/mcp)` : null;
  return null;
};

/** One digit on a drum. It turns the way the count goes, and what comes while it turns only moves the place where it stops. `at` is where it stands, between two digits while it moves. */
export const createDrum = (at = 0) => {
  let to = at; const drum = { at, get still() { return drum.at === to; },
    set(digit, up = true, now = false) { if (now) { drum.at = to = digit; return; } const from = ((to % 10) + 10) % 10; if (digit === from) return; to += up ? (digit - from + 10) % 10 : -((from - digit + 10) % 10); },
    turn(dt) { if (drum.at === to) return false; const far = to - drum.at, step = Math.sign(far) * dt * Math.max(3.2, Math.abs(far) * 5.5); if (Math.abs(step) >= Math.abs(far)) { to = ((to % 10) + 10) % 10; drum.at = to; } else drum.at += step; return true; } };
  return drum;
};
/** A hand with some weight: it swings a little past where it stops. round: it may go on over the top, so it takes the shorter way */
export const createHand = (at = 0, { round = false, stiff = 130, brake = 15 } = {}) => {
  let to = at, v = 0; const hand = { at, get still() { return hand.at === to && v === 0; },
    set(a, now = false) { if (round) a += Math.round((hand.at - a) / (2 * Math.PI)) * 2 * Math.PI; if (now) { hand.at = to = a; v = 0; } else to = a; },
    turn(dt) { if (hand.at === to && v === 0) return false; for (let left = Math.min(dt, 0.1); left > 0; left -= 1 / 120) { const h = Math.min(left, 1 / 120); v += ((to - hand.at) * stiff - v * brake) * h; hand.at += v * h; } if (Math.abs(to - hand.at) < 1e-3 && Math.abs(v) < 1e-2) { hand.at = to; v = 0; } return true; } };
  return hand;
};
