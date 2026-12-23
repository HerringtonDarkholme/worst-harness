// The one map of Tiny Town, shared by the picture (art/town) and by everything with words or a hand on it. Written by art/town/places.py: change the numbers there.
// u goes 0..1 from left to right and v 0..1 from top to bottom of the 16:9 heart of the picture. All of the heart is visible in every window from 1.45 to 2.44 wide:
// wider windows show more of the table left and right, higher ones more room above and more table front below.
//   layout(W, H) gives everything in window pixels; `unit` there is what one pixel of a 1920 x 1080 window has become
// World: 1 is a decimetre of the table; x right, y up, -z away from you; the board stands at z = 0. The eye looks down by LEAN and is then only shifted. The board and the front panel
// lean by the same angle, so both are exact rectangles in the picture and words on them are never bent.
export const LEAN = (5 * Math.PI) / 180, FAR = 32, NEAR = 26.9295; // depth of the board, depth of the front panel
const F = 1.268519, C = -0.12037, s = Math.sin(LEAN), c = Math.cos(LEAN), K = 16 / 9; // length of the lens in widths of the heart; height of its axis
const down = (0.6343 - C) / K / F, BASE = 0.75; // the lower edge of the board is BASE above the table
export const EYE = [0, BASE + FAR * (s + c * down), FAR * (c - s * down)];
/** The point of the world that is seen at u, v, `depth` in front of the eye (measured along its axis). */
export const world = (u, v, depth) => { const x = ((u - 0.5) / F) * depth, y = ((C - v) / K / F) * depth; return [x, EYE[1] - s * depth + c * y, EYE[2] - c * depth - s * y]; };
/** Where a point of the world is seen: [u, v, depth]. */
export const flat = (x, y, z) => { const Y = y - EYE[1], Z = z - EYE[2], d = -s * Y - c * Z; return [0.5 + (F * x) / d, C - ((c * Y - s * Z) * F * K) / d, d]; };
export const PLATE = { u0: -0.1875, u1: 1.1875, v0: -0.1132, v1: 1.1121 }; // what the painted picture covers

// Rectangles are [left, top, right, bottom]; points are [u, v]; `r` is a part of the width: what a pointer may hit.
export const PLACES = {
  // every line of text is one flap: `lines` of them, `pitch` high; the joints lie between them. `letter` is the size of the type, a part of the height of the heart. A line of prose is at most `prose` wide (about 90 letters); code and tables may use all of `words`.
  board: { frame: [0.1198, 0.0041, 0.8802, 0.6343], words: [0.1412, 0.0473, 0.8588, 0.5422], lines: 13, pitch: 0.03807, letter: 0.02675, prose: 0.6424 },
  tool: { row: [0.1458, 0.5617, 0.8542, 0.6142], cells: 56 }, // the tool call: single letters, the row under the rail
  // small signs on the frame of the board: dark enamel, light letters
  signs: { folder: [0.1372, 0.0098, 0.2587, 0.0345], branch: [0.2639, 0.0098, 0.3594, 0.0345], cost: [0.3646, 0.0098, 0.4282, 0.0345], menu: [0.7992, 0.0098, 0.8628, 0.0345] },
  tasks: { frame: [0.8872, 0.0113, 0.9942, 0.3025], words: [0.8953, 0.0231, 0.9867, 0.2906], lines: 8, pitch: 0.03344, letter: 0.01595 }, // the timetable: a title and 7 lines; cut long tasks with fitted()
  prompt: { paper: [0.3154, 0.9074, 0.7263, 0.9938], words: [0.3281, 0.9218, 0.7147, 0.9877] }, // the train order form
  ruler: { bar: [0.0347, 0.8796, 0.9653, 0.8992], sign: [0.5874, 0.8781, 0.6545, 0.9007] }, // 0% is its left end, 100% its right end. The sign stands at the part that is used: it moves; here at 63%
  // `at` is the middle of the thing, `label` the plate for its words. clock: 5 hours. week: the water tower, 7 days. globes: earlier sessions
  spots: {
    clock: { at: [0.0599, 0.0782], r: 0.0289, label: [0.0237, 0.144, 0.0961, 0.1687] },
    week: { at: [0.9404, 0.4177], r: 0.026, label: [0.9042, 0.4959, 0.9766, 0.5206] },
    globes: { at: [0.0599, 0.2788], r: 0.0477, label: [0.031, 0.3385, 0.0888, 0.3621], each: [[0.037, 0.2788], [0.0828, 0.2788]] },
    stop: { at: [0.0567, 0.9331], r: 0.0174, label: [0.0394, 0.9717, 0.0741, 0.9933] },
    knob: { at: [0.136, 0.9331], r: 0.0197, label: [0.0998, 0.9717, 0.1722, 0.9933] },
    fast: { at: [0.2069, 0.9331], r: 0.0127, label: [0.1895, 0.9717, 0.2242, 0.9933] },
    mode: { at: [0.2743, 0.9331], r: 0.0145, label: [0.2433, 0.9717, 0.3053, 0.9933] },
    deny: { at: [0.7674, 0.9331], r: 0.0127, label: [0.7483, 0.9717, 0.7865, 0.9933] },
    allow: { at: [0.8102, 0.9331], r: 0.0127, label: [0.7911, 0.9717, 0.8293, 0.9933] },
    model: { at: [0.8999, 0.9444], r: 0.0608, label: [0.8391, 0.9167, 0.9606, 0.9722] },
  },
};

export function layout(W, H) {
  const a = W / H, high = a > 2.444 ? W / 2.444 : a < 1.4545 ? H / 1.2225 : a > K ? H : W / K, wide = high * K, x0 = (W - wide) / 2, spare = H - high, y0 = spare > 0 ? spare / 2 : spare; // spare height: half above, half below
  const at = (u, v) => [x0 + u * wide, y0 + v * high], rect = ([p, q, r, t]) => [...at(p, q), ...at(r, t)], unit = high / 1080, P = PLACES;
  const spots = Object.fromEntries(Object.entries(P.spots).map(([n, o]) => { const [x, y] = at(...o.at); return [n, { x, y, r: o.r * wide, label: rect(o.label), ...(o.each && { each: o.each.map((e) => at(...e)) }) }]; }));
  const rows = (q, n, pitch) => Array.from({ length: n }, (_, i) => rect([q[0], q[1] + i * pitch, q[2], q[1] + (i + 1) * pitch]));
  return { W, H, high, wide, x0, y0, unit, at, rect, uv: (x, y) => [(x - x0) / wide, (y - y0) / high], frame: rect(P.board.frame), board: rect(P.board.words), lines: rows(P.board.words, P.board.lines, P.board.pitch), letter: P.board.letter * high, prose: P.board.prose * wide,
    tool: rect(P.tool.row), cell: ((P.tool.row[2] - P.tool.row[0]) * wide) / P.tool.cells, signs: Object.fromEntries(Object.entries(P.signs).map(([n, q]) => [n, rect(q)])), tasks: rect(P.tasks.words), taskLines: rows(P.tasks.words, P.tasks.lines, P.tasks.pitch),
    paper: rect(P.prompt.paper), pad: rect(P.prompt.words), ruler: rect(P.ruler.bar), context: rect(P.ruler.sign), spots };
}
