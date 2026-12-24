// The screen in the dash wakes like the one of any car: dark glass, the light behind it comes up, a mark stands there (boot-mark.js) and gives way to the road. Only the times are here, so
// they can be tested without a picture (test/boot.test.mjs); screen.js draws it. It is a cover over a screen that is at work from the first moment: nothing waits for it.
//   const boot = createBoot({ calm, on });   boot.update(dt, { lit, skip })   lit: the picture is on or coming; skip: there is something more important, or nothing was switched on (another theme gave way to this one)
//   boot.cut()   gone at once   boot.on   boot.cover 0..1   boot.light 0..1 behind the glass   boot.mark 0..1   boot.at: how far the shapes are, in seconds   boot.awake: the glass has its full light, although the picture would still be fading in
export const FIRST = 1.15, AGAIN = 0.6, STILL = 0.5, RUN = 0.6; // seconds: the first time, later on, with reduced motion; until then the shapes have to stand
const GO = { first: [0.88, FIRST], again: [0.32, AGAIN] }; // when it begins to give way, and when it is gone
const smooth = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

let met = false; // once for the page, whatever theme comes in between
export const forget = () => { met = false; }; // for tests

export function createBoot({ calm = 1, on = () => {} } = {}) {
  const still = calm < 1; let t = -1, was = false, awake = false, way = GO.first, first = true;
  const cut = () => { t = -1; };
  return {
    cut, get on() { return t >= 0; }, get awake() { return awake; }, get long() { return still ? STILL : way[1]; },
    get cover() { return t < 0 ? 0 : still ? 1 : 1 - smooth(((t - way[0]) / (way[1] - way[0]) - 0.2) / 0.8); }, // the mark goes first, so that it never lies over the road like a second picture
    get light() { return t < 0 ? 0 : still ? 1 : smooth(t / (first ? 0.14 : 0.08)); },
    get mark() { return t < 0 ? 0 : still ? 1 : (first ? 1 : smooth((t - 0.03) / 0.1)) * (1 - smooth((t - way[0]) / ((way[1] - way[0]) * 0.5))); },
    get at() { return still || !first ? RUN : t; },
    update(dt, { lit, skip = false }) {
      if (t >= 0) t += dt; if (lit && !was) { if (!skip) { first = !met; met = true; way = first ? GO.first : GO.again; t = 0; awake = true; on(first); } } else if (!lit) { cut(); awake = false; } was = lit;
      if (t >= 0 && (skip || t >= (still ? STILL : way[1]))) cut();
    },
  };
}

/** Where a shape is at that time: [how far from its place, how solid, up to which x it is laid bare]. It slows down into its place and does not swing. */
export function place({ dx = 0, draw = null, from, to }, at) { const k = Math.min(1, Math.max(0, (at - from) / (to - from))); return draw ? [0, k ? 1 : 0, draw[0] + (draw[1] - draw[0]) * (1 - (1 - k) ** 1.7)] : [dx * (1 - k) ** 3 || 0, Math.min(1, k * 5), Infinity]; }
