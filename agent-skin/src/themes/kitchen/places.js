// The one map of the kitchen, shared by the picture (stage.js, art/kitchen) and by everything with words or a hand on it (index, words, controls).
// u goes 0..1 from left to right and v 0..1 from top to bottom of the 16:9 heart of the picture. All of the heart is visible in every window from 1.45 to 2.44 wide:
// wider windows show more kitchen left and right, higher ones more lamp above and more wood below.
//   layout(W, H) gives everything in window pixels; `unit` there is what one pixel of a 1920 x 1080 window has become
// World: the eye is the origin, x right, y up, -z into the kitchen. The camera looks straight ahead and is only shifted, so upright things that face you are exact rectangles.
export const EYE = { v: 0.36, tall: 0.5, wide: (0.5 * 16) / 9 }; // height of the horizon; tangents of the whole heart, down and across
export const PLATE = { u0: -0.1875, u1: 1.1875, v0: -0.16, v1: 1.0625 }; // what the painted light covers
export const world = (u, v, depth) => [(u - 0.5) * EYE.wide * depth, (EYE.v - v) * EYE.tall * depth, -depth];
export const flat = (x, y, z) => [0.5 + x / -z / EYE.wide, EYE.v - y / -z / EYE.tall];

// Rectangles are [left, top, right, bottom]; points are [u, v].
export const PLACES = {
  rail: [0.045, 0.006, 0.68, 0.058], // tickets hang with their upper edge at the top of it
  board: { frame: [0.045, 0.062, 0.68, 0.682], words: [0.064, 0.096, 0.661, 0.648] }, // the slate itself is painted: draw letters only
  pad: { easel: [0.31, 0.856, 0.69, 0.988], words: [0.32, 0.879, 0.68, 0.977] }, // the paper is painted too, on a small easel that faces you, with a clip above `words`
  always: [0.846, 0.862, 0.972, 0.982], // the house rule: a card of yours, only while a permission offers it. The pass is empty here
  door: [0.832, 0.300, 0.859, 0.362], // the lit window of the house over the road: it leads to another theme (engine/door.js)
  chef: { face: [0.72, 0.29, 0.9, 0.6], hat: [0.75, 0.16, 0.88, 0.31] },
  // centre, half width of what a pointer may hit, and the flat plate for words: [middle u, middle v, width]
  spots: {
    knob: { at: [0.079, 0.9], r: 0.036, label: [0.079, 0.971, 0.085] }, fast: { at: [0.141, 0.9], r: 0.018, label: [0.147, 0.971, 0.036] },
    lid: { at: [0.236, 0.908], r: 0.05, label: [0.236, 0.971, 0.085] }, bell: { at: [0.768, 0.9], r: 0.046, label: [0.768, 0.971, 0.085] },
    pot: { at: [0.932, 0.7], r: 0.043, label: [0.932, 0.836, 0.085] }, sign: { at: [0.721, 0.037], r: 0.031, label: [0.721, 0.038, 0.058] },
    gas: { at: [0.94, 0.1], r: 0.03, label: [0.94, 0.166, 0.07] }, week: { at: [0.94, 0.222], r: 0.04, label: [0.94, 0.268, 0.07] }, hat: { at: [0.826, 0.037], r: 0.03, label: [0.826, 0.038, 0.12] },
  },
  // small octopuses, one per subagent, under the board. The label lies on the edge of the worktop, like a price tag on a shelf: name, then one line
  helpers: { floor: 0.802, top: 0.676, edge: [0.822, 0.85] },
};
/** The place of subagent i when n are at work: up to three have wide labels, more share the edge. In parts of the heart. */
export const helper = (i, n = 1) => { const few = n <= 3, row = few ? [0.152, 0.357, 0.562] : [0.085, 0.188, 0.291, 0.394, 0.497, 0.6], u = row[i % row.length], half = few ? 0.099 : 0.049, { floor, top, edge } = PLACES.helpers; return { u, box: [u - 0.045, top, u + 0.045, floor], tag: [u - half, edge[0], u + half, edge[1]] }; };

export function layout(W, H, helpers = 6) {
  const k = 16 / 9, a = W / H, high = a > 2.444 ? W / 2.444 : a < 1.4545 ? H / 1.2225 : a > k ? H : W / k, wide = high * k, x0 = (W - wide) / 2, spare = H - high, y0 = spare > 0 ? spare * 0.72 : spare; // spare height: most of it above
  const at = (u, v) => [x0 + u * wide, y0 + v * high], rect = ([p, q, r, s]) => [...at(p, q), ...at(r, s)], unit = high / 1080, P = PLACES;
  const spots = Object.fromEntries(Object.entries(P.spots).map(([n, s]) => { const [x, y] = at(...s.at), [lx, ly] = at(s.label[0], s.label[1]); return [n, { x, y, r: s.r * wide, label: { x: lx, y: ly, w: s.label[2] * wide } }]; }));
  const guests = Array.from({ length: helpers }, (_, i) => { const h = helper(i, helpers), [x0, y0, x1, y1] = rect(h.tag); return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0, box: rect(h.box), tag: [x0, y0, x1, y1] }; });
  return { W, H, high, wide, x0, y0, unit, at, rect, uv: (x, y) => [(x - x0) / wide, (y - y0) / high], board: rect(P.board.words), frame: rect(P.board.frame), rail: rect(P.rail), pad: rect(P.pad.words), always: rect(P.always), face: rect(P.chef.face), door: rect(P.door), spots, guests };
}
