// A small thing that comes by chance and is never spoken of: now and then the fourth arm lays a note on the bare wood under the board, and a strawberry beside it: "how many r's in it?" Then it waits at the edge of the window.
// Whoever taps the strawberry writes an r with each tap. If nobody does, the arm comes and writes what is missing. When three r stand there, the leaves of the strawberry plait themselves into a knot. Some minutes later the arm takes both away.
// When it happens nobody can tell (src/engine/chance.js), and once is enough for a visit. While an answer is awaited the arm stands still like the others, and what lies there simply stays.
//   const guest = createGuest({ say, still })   guest.update(dt, { quiet, free, go })   quiet: nothing waits, nothing is compacted   free: the arm is not needed at the board   go: 0..1, 0 while the hands stand still
//   guest.turn()  a round was finished   guest.tap()  the person taps the strawberry   guest.soft  can it be tapped now   guest.at  where on the free wood, 0..1 twice   guest.busy  the arm is here
//   guest.pose  null, or { note: { near, lift }, berry: { near, lift, tilt, press } | null, marks: [0..1 for each r], knot: 0..1, arm: { near, lift, at: [x, y] } | null }. near: 1 at its place, 0 outside the window.
//   press: how far it gives way   knot: 0 leaves, 1 the knot   at: where the arm takes hold, points from the middle of the two
import { createChance } from "../../engine/chance.js";
export const LUCK = { still: 420, start: 0.003, grow: 0.0006, most: 0.04, round: 0.008 }, WAIT = 5, WAIT_STILL = 8; // the last two in seconds: so long the arm waits for a tap, and so long without an arm (reduced motion)
export const SPOTS = { note: [-119, 0], berry: [105, -20], r: [[-178, 50], [-119, 48], [-58, 45]] }; // points from the middle of the two: the note, the strawberry, and where the three r are written (berry.js)
export const WRITE = { there: 0.6, first: 0.85, each: 0.7, off: 0.45, gone: 1.75 }; // the arm taps evenly. The last two count from its last tap
const COME = { note: 1, let: 1.15, back: 1.95, berry: 2.95, left: 3.15, aside: 3.9 }, LEAVE = 1.1, TAKE = { down: 1.4, up: 1.75, gone: 3.3 }, STAY = [240, 600], KNOT = { after: 0.4, long: 0.9 }, EDGE = 0.82; // seconds; EDGE: as near as the arm is while it waits
const TIP = [30, 21], HOLD = { note: [-40, -62], berry: [66, -62] }, R = SPOTS.r.map(([x, y]) => [x - TIP[0] - 9, y - TIP[1] - 16]); // where the arm is held so that its tip is there
const smooth = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); }, swell = (x) => { const k = Math.min(1, Math.max(0, x)); return (k + smooth(k)) / 2; }, between = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
const memory = { met: false, left: 0, at: [0.5, 0.5], taps: 0, knot: 0 }; // it outlives the theme: who comes back finds both where they were, and as far as they were. taps: how many r stand there; knot: seconds since the third
export function createGuest({ say = () => {}, still = false, random = Math.random, kept = memory } = {}) {
  const luck = createChance("kitchen.guest", LUCK, random), END = KNOT.after + KNOT.long, ink = [0, 1, 2].map((i) => (i < kept.taps ? 1 : 0)); let act = null, t = 0, left = kept.left, since = 9, pressed = 9, idle = 0, first = 0, away = false; // since: seconds after the strawberry was laid down; pressed: after the last tap of the person; first: the r with which the arm begins; away: it comes from outside
  const lies = () => left > 0 || act === "take", begin = (name) => { act = name; t = 0; }, all = () => kept.taps >= 3, laid = () => left > 0 && act !== "take" && !(act === "lay" && t < COME.berry), tapAt = (i) => WRITE.first + (i - first) * WRITE.each;
  if (left > 0 && !all() && !still) { begin("wait"); away = true; }
  const give = () => (still || pressed > 1.2 ? 0 : pressed < 0.07 ? smooth(pressed / 0.07) : Math.exp(-(pressed - 0.07) * 8) * Math.cos((pressed - 0.07) * 21));
  const arm = () => {
    const T = t, C = COME, leg = (from, to) => smooth((T - from) / (to - from)); if (!act) return null;
    if (act === "take") { const near = T < TAKE.down ? smooth(T / TAKE.down) : 1 - smooth((T - TAKE.up) / (TAKE.gone - TAKE.up)); return { near, lift: T < TAKE.down ? 46 * (1 - near) : 70 * smooth((T - TAKE.up) / 0.9), at: HOLD.berry }; }
    if (act === "wait") { const near = away ? EDGE * smooth(T / 0.9) : EDGE; return { near, lift: 22 + 40 * (1 - near), at: R[0] }; }
    if (act === "leave") { const near = EDGE * (1 - leg(0.15, LEAVE)); return { near, lift: 22 + 40 * (1 - near), at: R[0] }; }
    if (act === "lay") {
      const near = T < C.back ? leg(0, C.note) - leg(C.let, C.back) : leg(C.back, C.berry) - (1 - EDGE) * leg(C.left, C.aside), out = 58 * (1 - near), up = 14 * (T < C.back ? leg(C.let, C.let + 0.3) : 1 - leg(C.back, C.back + 0.5));
      return { near, lift: T < C.left ? out + up : 22 * leg(C.left, C.left + 0.35) + 40 * (1 - near), at: T < C.back ? HOLD.note : between(HOLD.berry, R[0], leg(C.left, C.aside)) };
    }
    const end = tapAt(2), near = EDGE + (1 - EDGE) * leg(0, WRITE.there) - leg(end + WRITE.off, end + WRITE.gone); let i = first; while (i < 2 && T >= tapAt(i) + 0.1) i++; // ---- it writes. On the paper the tip goes down and over to the right
    const stroke = (j) => { const k = Math.min(1, Math.max(0, (T - tapAt(j) + 0.1) / 0.2)); return [18 * k, 16 * Math.sin(Math.PI * k)]; }, own = stroke(i), done = i > first ? stroke(i - 1) : [0, 0], from = i > first ? R[i - 1] : R[0], way = i > first ? leg(tapAt(i - 1) + 0.1, tapAt(i) - 0.1) : leg(0, WRITE.there), over = between([from[0] + done[0], from[1] + done[1]], R[i], way);
    let press = 0; for (let j = first; j < 3; j++) press = Math.max(press, smooth((0.3 - Math.abs(T - tapAt(j))) / 0.2)); return { near, lift: 22 * (1 - press) + 40 * (1 - near), at: [over[0] + own[0], over[1] + own[1]] };
  };
  const pose = () => {
    if (!lies()) return null; const T = t, a = arm(), laying = act === "lay", carried = laying ? 58 * (1 - a.near) : act === "take" && T >= TAKE.up ? a.lift : 0, gone = act === "take" && T >= TAKE.up ? a.near : 1, rest = { marks: ink.map(smooth), knot: swell((kept.knot - KNOT.after) / KNOT.long), arm: a };
    return { note: laying && T < COME.note ? { near: a.near, lift: carried } : { near: gone, lift: laying ? 0 : carried * 0.8 }, berry: laying && T < COME.back ? null : { ...(laying && T < COME.berry ? { near: a.near, lift: carried } : { near: gone, lift: laying ? 0 : carried }), tilt: since < 1.2 ? Math.exp(-since * 6) * Math.sin(since * 24) : 0, press: give() }, ...rest };
  };
  const mark = () => { kept.taps++; idle = 0; if (still) { ink[kept.taps - 1] = 1; if (all()) kept.knot = END; } };
  return {
    luck, get busy() { return act !== null; }, get lies() { return lies(); }, get soft() { return laid(); }, get pose() { return pose(); }, get at() { return kept.at; }, turn: () => luck.turn(),
    /** For a test and a film: now. */ come() { kept.met = true; kept.at = [random(), random()]; kept.taps = kept.knot = idle = 0; ink.fill(0); left = kept.left = STAY[0] + random() * (STAY[1] - STAY[0]); if (!still) begin("lay"); },
    /** It gives way each time. An r comes with the first three, unless the arm is writing already. */ tap() { if (!laid()) return false; pressed = 0; say("give"); if (!all() && act !== "write") mark(); return true; },
    update(dt, { quiet = true, free = true, go = 1 } = {}) {
      since += dt; pressed += dt; ink.forEach((v, i) => { if (i < kept.taps && v < 1) ink[i] = Math.min(1, v + dt / 0.4); }); if (all() && kept.knot < END && (quiet || kept.knot > KNOT.after)) kept.knot = Math.min(END, kept.knot + dt); // it does not begin while an answer is awaited
      if (act) {
        const was = t; t += dt * go; if (act === "lay") { if (was < COME.berry && t >= COME.berry) since = 0; if (t >= COME.aside) { begin(all() ? "leave" : "wait"); away = false; } }
        else if (act === "wait") { if (quiet) idle += dt * go; if (all() && t > 0.9) begin("leave"); else if (idle >= WAIT) { first = kept.taps; begin("write"); } }
        else if (act === "write") { for (let i = first; i < 3; i++) if (was < tapAt(i) && t >= tapAt(i)) { say("tap"); mark(); } if (t >= tapAt(2) + WRITE.gone) act = null; } else if (t >= (act === "leave" ? LEAVE : TAKE.gone)) { if (act === "take") kept.taps = kept.knot = 0; act = null; } return;
      }
      if (left > 0) { if (!quiet) return; if (!all()) { idle += dt; if (idle >= WAIT_STILL) while (!all()) mark(); return; } kept.left = Math.max(0.001, (left = Math.max(0.001, left - dt))); if (left <= 0.001 && free) { left = kept.left = 0; if (!still) begin("take"); } return; }
      if (!kept.met && luck.update(dt, quiet && free)) this.come();
    },
  };
}
