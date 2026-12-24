// A small thing that comes by chance and is never spoken of: now and then the fourth arm lays a strawberry on the bare wood under the board, taps it three times and goes; some minutes later it takes it away again.
// When it happens nobody can tell (src/engine/chance.js), and once is enough for a visit. While an answer is awaited the arm stands still like the others, and the strawberry simply stays.
//   const guest = createGuest({ say, still })   guest.update(dt, { quiet, free, go })   quiet: nothing waits, nothing is compacted   free: the arm is not needed at the board   go: 0..1, 0 while the hands stand still
//   guest.turn()  a round was finished   guest.pose  null, or { berry: { near, lift, tilt }, arm: { near, lift } | null }. near: 1 at its place, 0 outside the window.   guest.at  where on the free wood, 0..1 twice   guest.busy  the arm is here
import { createChance } from "../../engine/chance.js";
export const LUCK = { still: 420, start: 0.003, grow: 0.0006, most: 0.04, round: 0.008 }, TAPS = [2.5, 3.15, 3.8]; // the taps are even
const COME = { down: 1.5, up: 1.95, off: 4.35, gone: 5.7 }, TAKE = { down: 1.4, up: 1.75, gone: 3.3 }, STAY = [240, 600];
const smooth = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); }, memory = { met: false, left: 0, at: [0.5, 0.5] }; // it outlives the theme: who comes back finds the strawberry where it was
export function createGuest({ say = () => {}, still = false, random = Math.random, kept = memory } = {}) {
  const luck = createChance("kitchen.guest", LUCK, random); let act = null, t = 0, left = kept.left, since = 9; // since: seconds after the last tap
  const lies = () => left > 0 || act === "take", begin = (name) => { act = name; t = 0; };
  const pose = () => {
    if (!act) return left > 0 ? { berry: { near: 1, lift: 0, tilt: 0 }, arm: null } : null; const T = t; if (act === "take") { const near = T < TAKE.down ? smooth(T / TAKE.down) : 1 - smooth((T - TAKE.up) / (TAKE.gone - TAKE.up)), up = 70 * smooth((T - TAKE.up) / 0.9); return { berry: { near: T < TAKE.up ? 1 : near, lift: up, tilt: 0 }, arm: { near, lift: T < TAKE.down ? 46 * (1 - near) : up } }; }
    const near = T < COME.down ? smooth(T / COME.down) : 1 - smooth((T - COME.off) / (COME.gone - COME.off)), over = smooth((T - COME.up) / 0.45) * (1 - smooth((T - COME.off + 0.25) / 0.5)), tap = Math.max(0, ...TAPS.map((at) => 1 - Math.abs(T - at) / 0.24)), air = T < COME.down ? 58 * (1 - near) : 26 * over * (1 - smooth(tap)) + 46 * (1 - near);
    return { berry: { near: T < COME.down ? near : 1, lift: T < COME.down ? air : 0, tilt: since < 1.2 ? Math.exp(-since * 6) * Math.sin(since * 24) : 0 }, arm: { near, lift: air } };
  };
  return {
    luck, get busy() { return act !== null; }, get lies() { return lies(); }, get pose() { return pose(); }, get at() { return kept.at; }, turn: () => luck.turn(), /** For a test and a film: now. */ come() { kept.met = true; kept.at = [random(), random()]; left = kept.left = STAY[0] + random() * (STAY[1] - STAY[0]); if (!still) begin("lay"); },
    update(dt, { quiet = true, free = true, go = 1 } = {}) {
      since += dt;
      if (act) { const was = t; t += dt * go; if (act === "lay") for (const at of TAPS) if (was < at && t >= at) { say("tap"); since = 0; } if (t >= (act === "lay" ? COME : TAKE).gone) act = null; return; }
      if (left > 0) { if (!quiet) return; kept.left = Math.max(0.001, (left = Math.max(0.001, left - dt))); if (left <= 0.001 && free) { left = kept.left = 0; if (!still) begin("take"); } return; }
      if (!kept.met && luck.update(dt, quiet && free)) this.come();
    },
  };
}
