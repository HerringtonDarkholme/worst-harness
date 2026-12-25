// A thing that comes by chance and is never spoken of. Now and then a seventh animal is there: either it is the next new subagent, when the work of that one says nothing about its animal, or it comes out from behind the rock by itself, goes over the grass of the islet, looks at you, chews, and goes again.
// Nobody can tell when (src/engine/chance.js). It never sets out while an answer is awaited; when somebody asks while it is there, it stands still until that is answered.
//   const stray = createStray()   stray.update(dt, { quiet, alone, here }) -> true when it sets out by itself   alone: no subagents   here: it is there already
//   stray.claim()  a new subagent asks whether it may be this animal: true once   stray.turn()  a round was finished
//   route(open, random, hides) -> { from, stops } over ground where `open(x, z)` is true, or null   scene(random) -> what it does at a stop, one thing after the other: [name, seconds]
import { createChance } from "../../engine/chance.js";
export const LUCK = { still: 360, start: 0.004, grow: 0.0008, most: 0.05, round: 0.012 }, DOOR = [5.6, -4.4], HALF = [0.8, 0.35]; // along the front edge of the grass, so that nothing grows before its blanket
const memory = { due: 0 }; // it outlives the theme, like the chance itself
export function createStray({ random = Math.random, kept = memory } = {}) {
  const luck = createChance("pixel.llama", LUCK, random);
  return {
    luck, get due() { return kept.due > 0; }, turn: () => luck.turn(), claim() { if (!(kept.due > 0)) return false; kept.due = 0; return true; },
    update(dt, { quiet = true, alone = true, here = false } = {}) {
      if (here || !quiet) return false; if (!(kept.due > 0)) { if (luck.update(dt, true)) kept.due = 20 + random() * 200; return false; } // for a while it waits for a new subagent
      if ((kept.due -= dt) > 0) return false; kept.due = alone ? 0 : 5; return alone;
    },
  };
}
/** Out from behind the rock, to one or two places on the grass, and back the same way. hides(x): how much stands right behind it there; the main place is one where the least does */
export function route(open, random = Math.random, hides = () => 0) {
  const fits = (x) => [-HALF[0], 0, HALF[0]].every((a) => [-HALF[1], HALF[1]].every((b) => open(x + a, DOOR[1] + b))), far = []; for (let x = 7.9; x <= 10.3 && fits(x); x += 0.1) if (x >= 8.8) far.push(x); if (!far.length) return null;
  const main = far.filter((x) => x >= Math.min(9.5, far.at(-1))), least = Math.min(...main.map(hides)), best = main.filter((x) => hides(x) < least + 0.15), last = best[Math.floor(random() * best.length * 0.999)], stops = [[last, DOOR[1]]]; if (last > 9.7 && random() < 0.6) stops.unshift([8.8 + random() * 0.2, DOOR[1]]); return { from: DOOR, stops };
}
/** What it does where it stands. At the main place it shows its side for a while, then it looks at you and chews; it spits perhaps, once, and away from you */
export function scene(random = Math.random, main = true) {
  const s = (a, b) => a + (b - a) * random(); if (!main) return [["stand", s(1, 2)], ["graze", s(3, 6)], ["stand", s(0.6, 1.4)]];
  return [["stand", s(3.5, 6)], ["look", s(1.6, 2.8)], ["chew", s(5, 9)], ...(random() < 0.4 ? [["aside", 0.9], ["spit", 1.1], ["look", s(1.8, 2.8)]] : []), random() < 0.6 ? ["graze", s(4, 8)] : ["stand", s(1.5, 4)]];
}
