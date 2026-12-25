// Sharpness follows what this computer can do right now. `most` is the largest picture worth drawing, in pixels.
// src/main.js calls `drawn(seconds, work)` with the time since the last picture that really was drawn, and how much of it the page itself was at work; pictures made for a recorder do not count.
// A coarser picture helps the chip only. When the page is what takes so long, everything stays sharp.
const habit = { share: 1 }; // what this computer could do in the theme before: the next one begins near it, and need not find out from the top while it stutters
export function createPace(apply, { most = 4.4e6, top = 1.75, steps = null, least = 0.55, slow = 0.0205 } = {}) {
  let share = steps ? 1 : Math.min(1, habit.share * 1.25), times = [], works = [], calm = 0, wait = 20, tried = false, size = [1, 1];
  // `steps`: only these shares of the screen's own sharpness, the largest first. For a picture with a pattern of its own, which has to fall on whole pixels.
  const full = (s) => Math.min(devicePixelRatio, top) * s, fits = (s) => size[0] * size[1] * full(s) ** 2 <= most, first = () => { const i = steps.findIndex(fits); return i < 0 ? steps.length - 1 : i; }, at = () => Math.max(first(), steps.findIndex((s) => s <= share + 1e-6));
  const lower = (mid) => (steps ? steps[Math.min(steps.length - 1, at() + 1)] : Math.max(least, share * (mid > 0.03 ? Math.min(0.8, Math.max(0.6, Math.sqrt(0.0167 / mid))) : 0.9))), higher = () => (steps ? steps[Math.max(first(), at() - 1)] : Math.min(1, share * 1.12));
  return {
    ratio(width, height) { size = [width, height]; return steps ? full(steps[at()]) : Math.min(devicePixelRatio, top, Math.sqrt(most / (width * height))) * share; },
    get share() { return steps ? steps[at()] : share; },
    drawn(seconds, work = 0) {
      if (seconds > 0.5) { times = []; works = []; return; } // the page was asleep
      times.push(seconds); works.push(work / seconds); const half = (l) => [...l].sort((a, b) => a - b)[l.length >> 1], crawls = times.length >= 12 && times.reduce((a, b) => a + b) > 0.8 && half(times) > 0.032; if (times.length < 40 && !crawls) return; // a machine that crawls is helped at once
      const mid = half(times), busy = half(works) > 0.75, now = steps ? steps[at()] : share; times = []; works = [];
      if (mid > slow && busy) { calm = 0; return; }
      if (mid > slow) { calm = 0; if (tried) { wait = Math.min(600, wait * 2); tried = false; } const next = lower(mid); if (next < now) { share = next; apply(); } return; }
      calm += mid * 40; if (tried && calm > 5) tried = false; if (calm > wait && higher() > now) { calm = 0; tried = true; share = higher(); apply(); }
    },
  };
}

/** One picture of `page` was drawn `seconds` after the one before. Another sharpness empties the canvas: then it is drawn once more, or a black picture would be seen. */
export function counted(page, seconds, work) {
  const { canvas } = page, { pace } = page.theme, size = () => `${canvas?.width} ${canvas?.height}`, was = size(); pace?.drawn(seconds, work); if (pace?.share > 0) habit.share = pace.share; if (size() === was) return false;
  page.update(0); page.render(); return true;
}
