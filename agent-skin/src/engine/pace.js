// Sharpness follows what this computer can do right now. `most` is the largest picture worth drawing, in pixels.
// src/main.js calls `drawn(seconds)` with the time since the last picture that really was drawn; pictures made for a recorder do not count.
export function createPace(apply, { most = 4.4e6, top = 1.75, steps = null, least = 0.55, slow = 0.0205 } = {}) {
  let share = 1, times = [], calm = 0, wait = 20, tried = false, size = [1, 1];
  // `steps`: only these shares of the screen's own sharpness, the largest first. For a picture with a pattern of its own, which has to fall on whole pixels.
  const full = (s) => Math.min(devicePixelRatio, top) * s, fits = (s) => size[0] * size[1] * full(s) ** 2 <= most, first = () => { const i = steps.findIndex(fits); return i < 0 ? steps.length - 1 : i; }, at = () => Math.max(first(), steps.findIndex((s) => s <= share + 1e-6));
  const lower = (mid) => (steps ? steps[Math.min(steps.length - 1, at() + 1)] : Math.max(least, share * (mid > 0.03 ? 0.8 : 0.9))), higher = () => (steps ? steps[Math.max(first(), at() - 1)] : Math.min(1, share * 1.12));
  return {
    ratio(width, height) { size = [width, height]; return steps ? full(steps[at()]) : Math.min(devicePixelRatio, top, Math.sqrt(most / (width * height))) * share; },
    get share() { return steps ? steps[at()] : share; },
    drawn(seconds) {
      if (seconds > 0.5) { times = []; return; } // the page was asleep
      times.push(seconds); if (times.length < 40) return; const mid = times.sort((a, b) => a - b)[20], now = steps ? steps[at()] : share; times = [];
      if (mid > slow) { calm = 0; if (tried) { wait = Math.min(600, wait * 2); tried = false; } const next = lower(mid); if (next < now) { share = next; apply(); } return; }
      calm += mid * 40; if (tried && calm > 5) tried = false; if (calm > wait && higher() > now) { calm = 0; tried = true; share = higher(); apply(); }
    },
  };
}

/** One picture of `page` was drawn `seconds` after the one before. Another sharpness empties the canvas: then it is drawn once more, or a black picture would be seen. */
export function counted(page, seconds) {
  const { canvas } = page, size = () => `${canvas?.width} ${canvas?.height}`, was = size(); page.theme.pace?.drawn(seconds); if (size() === was) return false;
  page.update(0); page.render(); return true;
}
