// Once in a long while a wind of another kind goes through the crown: strong, cold, all in one direction. It has the name of a wind in the south of France, and somebody else has that name too.
// Nobody is told of it: no command, no line in the help, no fixed time (engine/chance.js).
//   const mistral = createMistral({ wind, bird, leaves })   leaves: createGust()     mistral.update(dt, { quiet })   quiet: nothing waits for the person, nothing else moves
//   mistral.deep  0..1, for the sound     Words, answers and signs do not feel it: they take wind.mild(x) instead of wind.at(x)
import { createChance } from "../../../engine/chance.js";
const CHANCE = { still: 300, start: 0.003, grow: 0.0005, most: 0.05, spread: 1.2 };
export const LENGTH = 3.5, POWER = 1.2;
export function createMistral({ wind, bird, leaves, still = false, random = Math.random }) {
  const luck = createChance("tree.wind", CHANCE, random); let time = -1, shaken = false, deep = 0;
  const start = () => { luck.reset(); time = 0; shaken = false; wind.blow(POWER, LENGTH, { apart: true, rise: 0.34, wave: 5, seed: 0 }); leaves?.prepare().then(() => { if (time >= 0) leaves.pass(); }); };
  return {
    get on() { return time >= 0; }, get deep() { return deep; }, start,
    update(dt, { quiet = true } = {}) {
      if (still) return; leaves?.update(dt); if (time >= 0) { time += dt; if (!quiet) { wind.hush(); leaves?.hush(); } if (!shaken && time > 1.7) { shaken = true; if (quiet) bird?.shake(); } if (time > LENGTH + 1.6) time = -1; }
      const u = time < 0 || !quiet ? 0 : Math.min(1, wind.at(0.55) / POWER); deep += (u - deep) * (1 - Math.exp(-dt * 2.5)); if (time < 0 && luck.update(dt, quiet)) start();
    },
    dispose() { leaves?.dispose(); },
  };
}
