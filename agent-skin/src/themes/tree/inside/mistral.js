// Once in a long while a wind of another kind goes through the crown: strong, cold, all in one direction. It has the name of a wind in the south of France, and somebody else has that name too.
// It bends the limbs over, and the leaves it brings lie together for a moment as a letter in the sky (animals/gather.js); a second, harder gust takes them away, and the limbs swing back.
// Nobody is told of it: no command, no line in the help, no fixed time (engine/chance.js).
//   const mistral = createMistral({ wind, bird, leaves, spot })   leaves: createGather()   spot(): { x, y, big } where the letter has room, or null: then the leaves only fly past
//   mistral.update(dt, { quiet, free })   quiet: nothing waits for the person, nothing else moves     free: false holds back the beginning only
//   mistral.deep  0..1, for the sound     Words and answers do not feel it: they take wind.mild(x) instead of wind.at(x)
import { createChance } from "../../../engine/chance.js"; import { clamp } from "../animals/common.js";
const CHANCE = { still: 300, start: 0.003, grow: 0.0005, most: 0.05, spread: 1.2 }, SECOND = 2.0, READY = 12; // READY: seconds until the picture of the leaves is read, long before the first chance
export const LENGTH = 4.5, POWER = 1.2;
export function createMistral({ wind, bird, leaves, spot = () => ({ x: 0, y: 0 }), still = false, random = Math.random }) {
  const luck = createChance("tree.wind", CHANCE, random); let time = -1, shaken = false, torn = false, deep = 0, brace = 0, age = 0;
  const start = () => { if (still) return; luck.reset(); time = 0; shaken = torn = false; wind.blow(1.05, 3.3, { apart: true, rise: 0.36, wave: 7, seed: 0 }); leaves?.prepare().then(() => { if (time >= 0 && time < 0.5) leaves.start(spot()); }); };
  return {
    get on() { return time >= 0; }, get deep() { return deep; }, get time() { return time; }, start,
    update(dt, { quiet = true, free = true } = {}) {
      if (still) return; if (age < READY && (age += dt) >= READY) leaves?.prepare(); leaves?.update(dt);
      if (time >= 0) { time += dt; if (!quiet) { wind.hush(); leaves?.hush(); torn = shaken = true; } if (!torn && time > SECOND) { torn = true; wind.blow(1.2, 2.1, { apart: true, rise: 0.30, wave: 4, seed: 1 }); } if (!shaken && time > LENGTH - 0.4) { shaken = true; bird?.shake(); } if (time > LENGTH + 0.6) time = -1; }
      const now = time < 0 || !quiet ? 0 : Math.min(1, wind.at(0.55) / POWER); deep += (now - deep) * (1 - Math.exp(-dt * 2.5)); brace += (clamp((now - 0.3) / 0.45) - brace) * (1 - Math.exp(-dt * 3.5)); bird?.brace?.(time < 0 && brace < 0.01 ? 0 : brace); if (time < 0 && luck.update(dt, quiet && free)) start();
    },
    dispose() { leaves?.dispose(); },
  };
}
