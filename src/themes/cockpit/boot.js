// The screen in the dash wakes like the one of any car: dark glass, the light behind it comes up, a mark appears (boot-mark.js), stands, goes, and then the road is there with everybody on it. Only the times are here,
// so they can be tested without a picture (test/boot.test.mjs); screen.js draws it. It is a cover over a screen that is at work from the first moment: nothing waits for it. Nothing in it is abrupt, not even its end when it is cut short.
//   const boot = createBoot({ calm, on });   boot.update(dt, { lit, skip })   lit: the picture is on or coming; skip: there is something more important, or nothing was switched on (another theme gave way to this one)
//   boot.cut()   it goes, within CUT seconds, the mark in the first half of them      boot.on   it can be seen
//   all from 0 to 1:   boot.light behind the glass   boot.mark   boot.size of the mark   boot.road from the horizon to us, on the cover   boot.cover: at 1 nothing of the real picture is seen, the others and the words come with its end
//   boot.at: how far the shapes are, in seconds   boot.awake: the glass has its full light, although the picture would still be fading in
export const CUT = 0.12, SHRINK = 0.03, STAND = 0.45;
export const FIRST = { light: [0, 0.2], show: null, hide: [1.4, 1.8], road: [1.71, 1.98], cars: [1.88, 2.13] }; // the shapes come one by one, see `from` and `to` in boot-mark.js
export const AGAIN = { light: [0, 0.12], show: [0, 0.25], hide: [0.6, 0.9], road: [0.84, 1.05], cars: [0.97, 1.18] };
export const STILL = { ...AGAIN, road: [9, 9.1], cars: [0.88, 1.18] }; // with reduced motion: only fades
const smooth = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

let met = false; // once for the page, whatever theme comes in between
export const forget = () => { met = false; }; // for tests

export function createBoot({ calm = 1, on = () => {} } = {}) {
  const still = calm < 1; let t = -1, was = false, live = false, awake = 0, way = FIRST, cutting = false, left = 1; const part = (span) => (t < 0 ? 0 : span ? smooth((t - span[0]) / (span[1] - span[0])) : 1);
  return {
    cut() { if (t >= 0) cutting = true; }, get on() { return t >= 0; }, get awake() { return awake; }, get long() { return way.cars[1]; },
    get light() { return part(way.light); }, get mark() { return part(way.show) * (1 - part(way.hide)) * Math.max(0, 2 * left - 1); }, get size() { return still ? 1 : 1 - SHRINK * part(way.hide); }, get road() { return part(way.road); }, get cover() { return t < 0 ? 0 : (1 - part(way.cars)) * left; },
    get at() { return way === FIRST ? Math.max(0, t) : Infinity; },
    update(dt, { lit, skip = false }) {
      if (lit && !was) { live = false; if (!skip) { way = still ? STILL : met ? AGAIN : FIRST; const first = !met; met = live = true; t = 0; cutting = false; left = awake = 1; on(first); } }
      else if (t >= 0) { if (skip || !lit) cutting = true; if (cutting) left = Math.max(0, left - dt / CUT); else t += dt; if (left <= 1e-6 || t >= way.cars[1]) t = -1; }
      if (!lit) live = false; if (!live) awake = Math.max(0, awake - dt / CUT); was = lit;
    },
  };
}

/** Where a shape is at that time: [how far from its place, how solid, up to which x it is laid bare]. It slows down for long and does not swing. `late`: it is not seen before the last third of its way, for there it would still lie over its neighbour. */
export function place({ dx = 0, draw = null, late = false, from, to }, at) { const k = Math.min(1, Math.max(0, (at - from) / (to - from))); return draw ? [0, k ? 1 : 0, draw[0] + (draw[1] - draw[0]) * smooth(k)] : [dx * (1 - k) ** 3 || 0, smooth(late ? k * 3 - 2 : k * 1.25), Infinity]; }
