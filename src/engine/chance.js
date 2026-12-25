// When something hidden happens. Nobody can call it, see it in a list or tell when it comes: there is no time at which it must come, only a small chance in
// every quiet minute and one more with each round. The chance grows with the quiet time since the last one, and each time has a mood of its own, eager or shy.
//   const luck = createChance("tower.idol", { still: 180, start: 0.01, grow: 0.002, most: 0.1, round: 0.02 })
//   luck.update(dt, quiet) -> true when it happens now   quiet: nothing waits for the person   luck.turn()  a round was finished   luck.reset()  it has happened in another way
// still: seconds without any chance at first; start, grow, most: chances for each minute, grow for each minute that went by; round: for each round
const gone = new Map(); // key -> quiet seconds since the last one; it goes on counting when a theme is left and entered again
export function createChance(key, { still = 180, start = 0.008, grow = 0.002, most = 0.1, round = 0, spread = 1.3 } = {}, random = Math.random) {
  const mood = () => Math.exp((random() + random() + random() - 1.5) * spread); let eager = mood(), soon = 0;
  const reset = () => { gone.set(key, 0); eager = mood(); soon = 0; };
  return {
    get alone() { return gone.get(key) ?? 0; }, reset, turn() { if (round && !soon) soon = 3 + random() * 40; },
    update(dt, quiet = true) {
      if (!quiet) return false; const alone = (gone.get(key) ?? 0) + dt; gone.set(key, alone); let chance = Math.min(most, start + (grow * alone) / 60) * (dt / 60); if (soon && (soon -= dt) <= 0) { soon = 0; chance += round; }
      if (alone < still || random() >= chance * eager) return false; reset(); return true;
    },
  };
}
