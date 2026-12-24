// A small thing that comes by chance and is never spoken of: now and then the fourth arm lays a note on the bare wood under the board, and a strawberry beside it: "how many r's in it?" It draws back for a moment, so that one can think.
// Then it answers with the juice on its tip: three taps, three r. Some minutes later it takes both away again.
// When it happens nobody can tell (src/engine/chance.js), and once is enough for a visit. While an answer is awaited the arm stands still like the others, and what lies there simply stays.
//   const guest = createGuest({ say, still })   guest.update(dt, { quiet, free, go })   quiet: nothing waits, nothing is compacted   free: the arm is not needed at the board   go: 0..1, 0 while the hands stand still
//   guest.turn()  a round was finished   guest.pose  null, or { note: { near, lift }, berry: { near, lift, tilt } | null, marks: [0..1 for each r], arm: { near, lift, at: [x, y] } | null }. near: 1 at its place, 0 outside the window.
//   at: where it takes hold, points from the middle of the two   guest.at  where on the free wood, 0..1 twice   guest.busy  the arm is here
import { createChance } from "../../engine/chance.js";
export const LUCK = { still: 420, start: 0.003, grow: 0.0006, most: 0.04, round: 0.008 }, TAPS = [5.45, 6.15, 6.85]; // the taps are even
export const SPOTS = { note: [-119, 0], berry: [135, 0], r: [[-178, 50], [-119, 48], [-58, 45]] }; // points from the middle of the two: the note, the strawberry, and where the three r are written (berry.js)
const COME = { note: 1, let: 1.15, back: 1.95, berry: 2.95, left: 3.15, aside: 3.9, again: 4.65, there: 5.2, off: 7.3, gone: 8.6 }, TAKE = { down: 1.4, up: 1.75, gone: 3.3 }, STAY = [240, 600]; // seconds
const TIP = [30, 21], HOLD = { note: [-40, -62], berry: [106, -74] }, R = SPOTS.r.map(([x, y]) => [x - TIP[0] - 9, y - TIP[1] - 16]); // where the arm is held so that its tip is there
const smooth = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); }, memory = { met: false, left: 0, at: [0.5, 0.5] }; // it outlives the theme: who comes back finds both where they were
export function createGuest({ say = () => {}, still = false, random = Math.random, kept = memory } = {}) {
  const luck = createChance("kitchen.guest", LUCK, random); let act = null, t = 0, left = kept.left, since = 9; // since: seconds after the strawberry was laid down
  const lies = () => left > 0 || act === "take", begin = (name) => { act = name; t = 0; };
  const between = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], done = [1, 1, 1];
  const pose = () => {
    if (!act) return left > 0 ? { note: { near: 1, lift: 0 }, berry: { near: 1, lift: 0, tilt: 0 }, marks: done, arm: null } : null; const T = t;
    if (act === "take") { const near = T < TAKE.down ? smooth(T / TAKE.down) : 1 - smooth((T - TAKE.up) / (TAKE.gone - TAKE.up)), up = 70 * smooth((T - TAKE.up) / 0.9), gone = T < TAKE.up ? 1 : near; return { note: { near: gone, lift: up * 0.8 }, berry: { near: gone, lift: up, tilt: 0 }, marks: done, arm: { near, lift: T < TAKE.down ? 46 * (1 - near) : up, at: HOLD.berry } }; }
    const C = COME, leg = (from, to) => smooth((T - from) / (to - from)), near = T < C.back ? leg(0, C.note) - leg(C.let, C.back) : 1 - (1 - leg(C.back, C.berry)) - 0.18 * (leg(C.left, C.aside) - leg(C.again, C.there)) - leg(C.off, C.gone);
    const press = Math.max(0, ...TAPS.map((at) => smooth((0.3 - Math.abs(T - at)) / 0.2))), n = TAPS.findIndex((at) => T < at + 0.1), i = n < 0 ? 2 : n, from = R[Math.max(0, i - 1)], stroke = (j) => { const k = Math.min(1, Math.max(0, (T - TAPS[j] + 0.1) / 0.2)); return [18 * k, 16 * Math.sin(Math.PI * k)]; }; // on the paper the tip goes down and over to the right: it writes
    const way = i ? leg(TAPS[i - 1] + 0.1, TAPS[i] - 0.1) : 1, last = i ? stroke(i - 1) : [0, 0], own = stroke(i), over = between([from[0] + last[0], from[1] + last[1]], R[i], way), at = T < C.back ? HOLD.note : T < C.left ? HOLD.berry : between(HOLD.berry, [over[0] + own[0], over[1] + own[1]], leg(C.left, C.aside));
    const carried = (since_) => 58 * (1 - near) * (since_ ? 0 : 1), high = T < C.let ? carried() : T < C.back ? 58 * (1 - near) + 14 * leg(C.let, C.let + 0.3) : T < C.berry ? carried() + 14 * (1 - leg(C.back, C.back + 0.5)) : 22 * leg(C.left, C.left + 0.35) * (1 - press) + 40 * Math.max(0, 1 - near);
    return { note: { near: T < C.note ? near : 1, lift: T < C.note ? carried() : 0 }, berry: T < C.back ? null : { near: T < C.berry ? near : 1, lift: T < C.berry ? carried() : 0, tilt: since < 1.2 ? Math.exp(-since * 6) * Math.sin(since * 24) : 0 }, marks: TAPS.map((at) => smooth((T - at) / 0.4)), arm: { near, lift: high, at } };
  };
  return {
    luck, get busy() { return act !== null; }, get lies() { return lies(); }, get pose() { return pose(); }, get at() { return kept.at; }, turn: () => luck.turn(), /** For a test and a film: now. */ come() { kept.met = true; kept.at = [random(), random()]; left = kept.left = STAY[0] + random() * (STAY[1] - STAY[0]); if (!still) begin("lay"); },
    update(dt, { quiet = true, free = true, go = 1 } = {}) {
      since += dt;
      if (act) { const was = t; t += dt * go; if (act === "lay" && was < COME.berry && t >= COME.berry) since = 0; if (act === "lay") for (const at of TAPS) if (was < at && t >= at) say("tap"); if (t >= (act === "lay" ? COME : TAKE).gone) act = null; return; }
      if (left > 0) { if (!quiet) return; kept.left = Math.max(0.001, (left = Math.max(0.001, left - dt))); if (left <= 0.001 && free) { left = kept.left = 0; if (!still) begin("take"); } return; }
      if (!kept.met && luck.update(dt, quiet && free)) this.come();
    },
  };
}
