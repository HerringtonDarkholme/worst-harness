// What passes the window: a small director with the animals of the open water. It chooses who, from which side, how high, how far off and how many,
// by the dice and the mood; then it is quiet for a while. The same never comes twice in a row. The rare guests are not its business (encounters.js).
//   passages.update(dt, { quiet, depth })   quiet: nothing waits for the pilot and no rare guest is out there
//   passages.play(name)                     one of them now, for a look
import { weave } from "../../engine/weave.js";
import { W } from "./world/water.js";

const FIRST = 25, QUIET = [40, 100], ease = (t, whole, a, b) => Math.min(1, t / a, Math.max(0, (whole - t) / b));
export function createPassages({ sea, still = false }) {
  const { rays, shoals, hunters } = sea, pick = weave.bag(2), back = sea.world.position.z; let wait = FIRST, n = 0, now = null, t = 0;
  // Places are in metres round the boat. The guest shoal lives in the world, so that it stays behind when we sink.
  const guest = (o) => shoals.call({ share: 0, ...o, y: o.y - W.uDrop.value, z: o.z - back }), above = (slope, z) => 1.3 - slope * z; // a height, by where it shows in the window: long texts begin at about 0.05, the window ends at 0.21
  const WAYS = {
    // Along the free water above the words, from side to side; or up out of a corner, over the words and away into the haze.
    rays(d, side) { const cross = d.odds(0.5), z = -d.of(23, 34), y = above(d.of(0.09, 0.14), z), many = d.int(2, 4) + (weave.mood.crew > 0.4 ? 2 : 0), seconds = d.of(24, 34); rays.pass(cross ? { from: [side * -z * 0.95, y - 2, z + 3], by: [d.of(-4, 4), y + d.of(0, 1.2), z], to: [side * z * 0.95, y + d.of(0, 2), z - 9], many, size: d.of(1.7, 2.3), seconds } : { from: [side * 17, -3, -14], by: [side * 15, above(0.15, -25), -25], to: [-side * d.of(6, 20), above(0.17, -62), -62], many, size: d.of(1.7, 2.3), seconds }); return { T: seconds * (1 + 0.1 * many) }; },
    giant(d, side) { const z = -d.of(44, 54), y = above(d.of(0.10, 0.14), z), seconds = d.of(44, 58); rays.pass({ from: [side * -z * 1.1, y - 4, z + 4], by: [0, y + 2, z - 4], to: [side * z * 1.1, y - 1, z], many: 1, size: d.of(6.5, 8.5), seconds }); return { T: seconds }; },
    stream(d, side) { const T = d.of(28, 38), round = d.of(40, 54), way = d.odds(0.5) ? 1 : -1, z = -d.of(25, 32); guest({ x: side * 6, y: above(d.of(0.17, 0.24), z), z, length: d.of(0.42, 0.66), wide: 23, deep: d.of(5, 9), round, way, phase: (side > 0 ? 0 : Math.PI) - (way * 6.2832 * W.uTime.value) / round, cloud: d.of(3.0, 4.2), shape: 1, hue: d.pick([0.4, 0.1, W.uDeep.value > 0.5 ? 0.5 : 0.9]) }); return { T, step: () => shoals.send(ease(t, T, 5, 5)) }; },
    ball(d, side) { const T = d.of(34, 46), z = -d.of(18, 23), x = side * d.of(0.30, 0.44) * -z, y = above(d.of(0.17, 0.22), z), hunt = hunters && W.uDeep.value < 0.7 && d.odds(0.6); guest({ x, y, z, length: d.of(0.26, 0.36), wide: 1.0, deep: 0.8, round: 30, cloud: d.of(1.5, 2.1), shape: 2, hue: W.uDeep.value > 0.5 ? 0.5 : 0.4 }); if (hunt) hunters.prey = [x, y - W.uDrop.value, z]; return { T, step: () => shoals.send(ease(t, T, 7, 4)), end: () => { if (hunters) hunters.prey = null; } }; },
    bloom(d) { const T = d.of(45, 70); return { T, step: () => { sea.bloom = 0.8 * ease(t, T, 12, 14); }, end: () => { sea.bloom = 0; } }; },
  };
  const stop = () => { if (!now) return; now.end?.(); shoals.send(0); now = null; };
  const play = (name, d = weave.dice("passage", ++n)) => { if (now || rays.busy) return false; t = 0; now = WAYS[name](d, d.odds(0.5) ? 1 : -1); now.name = name; return true; };
  return {
    stop, play: (name) => play(name), get playing() { return now?.name ?? null; }, get busy() { return !!now; }, list: Object.keys(WAYS),
    update(dt, { quiet, depth }) {
      const m = weave.mood; if (now) { t += dt; now.step?.(); if (t > now.T) stop(); return; } if (!quiet || (wait -= dt) > 0) return;
      const d = weave.dice("passage", ++n); wait = d.of(...QUIET) * (1 - 0.35 * m.crew) * (still ? 2 : 1); if (m.trouble > 0.5 || W.uDawn.value > 0.2) return; // they have left
      play(pick(d, [["rays", 1 + 0.6 * m.pace + m.crew], ["stream", 1 + 0.8 * m.pace], ["ball", 0.8 + 1.2 * m.read], ["bloom", depth > 0.3 ? 0.5 + 1.2 * m.hush : 0], ["giant", 0.15 + 1.6 * m.hush + (depth > 0.5 ? 0.3 : 0)]]), d);
    },
  };
}
