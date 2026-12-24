// Where everything is. All measures are points of a window of 1728 x 1117; `u` says how large a point is here. The big set takes the room that is there: its rails grow, its corners stay.
// The left and the top hold the set, the right edge holds the band, the stack and the amplifier, the lower edge holds the flight case.
export const RIGHT = 489, CASE = 214, TOP = 170; // how wide the club at the right is, how much lies under the set, how much over it
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
/** Glasses of the small sets inside their pictures: left, top, right, bottom as shares. */
export const TUBES = { "set-a": [0.095, 0.177, 0.695, 0.786], "set-b": [0.106, 0.171, 0.758, 0.748], "set-c": [0.102, 0.19, 0.75, 0.781], portable: [0.093, 0.259, 0.713, 0.884] };
export const SHAPE = { "set-a": 440 / 452, "set-b": 416 / 388, "set-c": 420 / 420 }; // height for width

/** Rectangles are [left, top, right, bottom] in window pixels. sets: how many subagents have a set. */
export function layout(W, H) {
  const u = Math.min(H / 1117, W / 1360), R = W - RIGHT * u, B = H - CASE * u, T = TOP * u, r = (a, b, c, d) => [W + a * u, H + b * u, W + c * u, H + d * u], t = (a, b, c, d) => [a * u, b * u, c * u, d * u], box = (x, y, w, h) => [x, y, x + w * u, y + h * u];
  const frame = [-44 * u, T - 3 * u, R + 25 * u, B + 3 * u], glass = [frame[0] + 66 * u, frame[1] + 54 * u, frame[2] - 74 * u, frame[3] - 55 * u], onTop = T + 7 * u; // onTop: the line on which things stand on the set
  const wide = Math.max(0, R / u - 1239), slack = (k) => k * wide * u; // a longer set: the things on it move apart
  const from = onTop, stand = (x, w, h) => [x, from - h * u, x + w * u, from];
  const L = { W, H, u, R, B, T, frame, glass, case_: [-2 * u, H - 244 * u, Math.min(R + 212 * u, W + 40 * u), H + 3 * u],
    boxes: stand(96 * u + slack(0.03), 250, 102), upright: stand(364 * u + slack(0.06), 76, 107), recorder: stand(600 * u + slack(0.4), 214, 71), prism: stand(R - 304 * u, 204, 172), mirror: stand(R - 353 * u, 56, 60), // the small mirror on its stand that throws the beam up into the prism
   
    deck: box(24 * u, H - 215 * u, 418, 157), book: box(466 * u + slack(0.25), H - 216 * u, 620, 175), mic: box(1112 * u + slack(0.7), H - 104 * u, 356, 52), plate: box(1097 * u + slack(0.6), H - 184 * u, 252, 113), pen: box(858 * u + slack(0.25), H - 116 * u, 176, 18),
    amp: r(-252, -542, 345, -211), portable: r(-168, -668, -10, -538), tasks: r(-300, -694, -166, -550), crate: r(-312, -556, -132, -378), crate2: r(-212, -700, -40, -530), pedals: [r(-185, -146, -125, -54), r(-94, -146, -34, -54)], jacket: r(-496, -586, -400, -405), cables: r(-494, -386, -232, -262), cables2: r(-240, -226, 84, -114),
    singer: r(-406, -986, -236, -502), at: { spindle: [[0.366, 0.140], [0.732, 0.140]], reel: 0.415, flat: 0.335 } };
  L.panel = [L.amp[0] + 0.0423 * 597 * u, L.amp[1] + 0.144 * 331 * u, W, L.amp[1] + 0.777 * 331 * u];
  return L;
}
/** The sets of the subagents, in the order they came, from the case upwards, so that each stands on something: two large ones, up to six smaller ones, more than that: five and one that says how many there are. */
export function seats(L, n) {
  const { W, H, u } = L, r = (x, y, w, name, i) => ({ i, name, box: [W + x * u, H + y * u, W + (x + w) * u, H + (y + w * SHAPE[name]) * u] }), k = ["set-b", "set-a", "set-c"];
  if (n <= 2) return [r(-200, -934, 134, "set-b", 0), r(-196, -813, 128, "set-c", 1)]; // both are always there; a dark one is free
  const w = 101; return Array.from({ length: Math.min(6, n) }, (_, i) => r(-216 + (i % 2) * 104 + (i % 3) * 2, -790 - Math.floor(i / 2) * 102, w, k[(i * 2 + (i >> 1)) % 3], i));
}
export const inside = (r, x, y, by = 0) => !!r && x >= r[0] - by && x <= r[2] + by && y >= r[1] - by && y <= r[3] + by;
/** A part of a rectangle, in shares of it. */
export const part = ([a, b, c, d], [x0, y0, x1, y1]) => [a + (c - a) * x0, b + (d - b) * y0, a + (c - a) * x1, b + (d - b) * y1];
export { clamp };
