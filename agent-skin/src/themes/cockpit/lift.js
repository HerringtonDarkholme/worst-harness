// When the screen in the dash comes out and goes in again, and how it moves. It lies flat in the bay under the wing of the dash, behind a lid; the lid sinks, the pane slides out on its lower
// edge and tilts up. One number drives everything, 0 in and 1 out. It keeps its speed when it is told to turn round on the way, so nothing ever jerks. No three.js in here: tested in test/lift.test.mjs.
//   const lift = createLift({ calm }); lift.update(dt, { working, asks, open, over, failed })   working: how many work now, asks: one waits for the person, open: a conversation is on the glass, over: the pointer moves on it, failed: one failed and nobody has looked
//   lift.at 0..1, lift.power 0..1 (the picture), lift.out: it is out or on its way, lift.toggle() by hand, lift.on(what) "out" | "in" | "locked" | "shut"
const TIME = 0.8, SETTLE = 0.24, OVER = 0.007, STAY = 3, LOOK = 8, FRESH = 1.2; // seconds to move, seconds to come to rest, how far past the end it goes, seconds it stays when the last one is done, and when one of them failed; for so long after it began to come out a click does not send it back: whoever clicks then wants to see it
const smooth = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;

/** From where it is, with the speed it has, to rest at `to` after T seconds: the smoothest way there. */
const path = (x, v, a, to, T) => { const h = to - x, c3 = (20 * h - 12 * v * T - 3 * a * T * T) / (2 * T ** 3), c4 = (-30 * h + 16 * v * T + 3 * a * T * T) / (2 * T ** 4), c5 = (12 * h - 6 * v * T - a * T * T) / (2 * T ** 5); return { T, t: 0, at: (t) => [x + v * t + (a / 2) * t * t + c3 * t ** 3 + c4 * t ** 4 + c5 * t ** 5, v + a * t + 3 * c3 * t * t + 4 * c4 * t ** 3 + 5 * c5 * t ** 4, a + 6 * c3 * t + 12 * c4 * t * t + 20 * c5 * t ** 3] }; };

export function createLift({ calm = 1, on = () => {} } = {}) {
  let x = 0, v = 0, a = 0, goal = 0, way = null, then = null, power = 0, stay = 0, hand = null, most = 0, bad = false, age = 0;
  const lift = {
    get at() { return x; }, get power() { return power; }, get out() { return goal === 1; }, get hand() { return hand; }, get still() { return !way && !then; },
    /** By hand: it comes out, also when nobody works, and stays; or it goes in and stays in until another subagent starts. */
    toggle(show = goal === 0 || age < FRESH) { hand = !show ? "in" : most ? null : "out"; /* while they work it is out by itself, and goes in by itself */ if (!show) stay = 0; return show; },
    update(dt, { working = 0, asks = false, open = false, over = false, failed = false }) {
      age += dt;
      if (working > most && hand === "in") hand = null; if (hand === "in" && !working && !asks) hand = null; if (hand === "out" && working) hand = null; most = working; if (hand === "in") stay = 0; else if (working || asks) stay = STAY; else if (failed && !bad) stay = LOOK; else if (!over && !open) stay -= dt; bad = failed;
      const need = working > 0 || asks || open || stay > 0 || (over && goal === 1), want = hand ? hand === "out" : need, to = want || (goal === 1 && power > 0.12 && calm === 1) ? 1 : 0; // the picture goes out first, then it moves
      if (to !== goal) { goal = to; age = 0; on(to ? "out" : "in"); if (calm < 1) { x = to; v = a = 0; way = then = null; } else { way = path(x, v, a, to ? 1 + OVER : 0, TIME); then = to ? 1 : null; } }
      if (way) { way.t += dt; if (way.t >= way.T) { v = a = 0; if (then === null) { x = goal; way = null; if (!goal) on("shut"); } else { x = 1 + OVER; way = path(x, 0, 0, then, SETTLE); then = null; on("locked"); } } else [x, v, a] = way.at(way.t); if (x < 0) { x = 0; v = Math.max(0, v); } }
      const lit = want && x > 0.97 ? 1 : 0; power = calm < 1 ? lit : Math.max(0, Math.min(1, power + (lit ? dt / 0.4 : -dt / 0.16)));
      return lift;
    },
  };
  return lift;
}

// Where the pane stands for a number: its lower edge goes forward and a little down, and it tilts up, late enough to pass under the wing of the dash. The end is the place it has in art/cabin/build.py.
const IN = [0.1710, 0.9500, -0.6700], OUT = [0.1710, 0.9150, -0.4080], UP = Math.PI / 2 + 0.12, TURN = -0.025, SINK = 0.112;
export function poseOf(k) { const q = Math.max(0, (k - 0.12) / 0.88), p = q ** 1.2, up = UP * p ** 1.8; return { lid: -SINK * smooth(k / 0.34), pos: IN.map((c, i) => mix(c, OUT[i], p)), up, tilt: Math.PI / 2 - up, turn: TURN * p * p }; }
