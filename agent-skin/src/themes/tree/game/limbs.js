// The squirrel's ways: the upper edge of every limb in the picture, drawn by hand over it, in percent of its width and height.
// Each goes from the trunk to the tip. `thick` is the limb's half thickness there and at the tip, in world units: thin twigs bend and are slower.
// `front`: what lies nearer to the viewer has the higher number. Checked by laying them over the picture (scratchpad/tree/game/over.mjs).
// The trunk and the highest twig end where the sitting squirrel is still wholly in the picture.
import { at } from "../places.js";
const LIMBS = [
  { name: "bough", front: 5, thick: [0.7, 0.7], line: "0,78 5,79.6 9,81.4 13,82.4 18,81 23,79.2 27,78 32,78 37,79.4 43,80 48,79.5 53,78.2 58,76.6 63,75.2 67,74.6 71,73.9 75,72.4 78,69.4" },
  { name: "trunk", front: 4, climb: true, thick: [0.55, 0.45], line: "78,69.4 81,64.5 84,60 87,55 89.5,49.5 91,43 92,36 92,29.5 90.6,24 88,18 85.8,13 84.2,9.4" },
  { name: "arch", front: 2, thick: [0.24, 0.17], line: "88,18 84,15.8 81.5,15 78,13.6 75,13.2 73,13.6 71,15 69.5,17 68,20 67,23 66,25.6 65.3,27.8" },
  { name: "long", front: 2, thick: [0.13, 0.04], line: "65.3,27.8 63.5,30.4 62,32.6 60.5,34.4 59,35.6 57.5,34.8 56,33.2 54.7,32.4 53,33.8 51.4,35.6 49,37.6 46,40 44.6,41.8" },
  { name: "middle", front: 3, thick: [0.3, 0.16], line: "90.6,44.8 87.5,44.4 86,42.4 84.5,40.2 83,38.4 80,37.4 77.5,37.2 75.4,37 73.5,34.8 72,32.4 71,30.4 70,28.4 68.4,27.2 67,27.2 65.3,27.8" },
  { name: "link", front: 2, thick: [0.15, 0.13], line: "92,29.5 88,29.4 86,31 84,32.4 83,34.2 81.4,37.4" },
  { name: "lower", front: 3, thick: [0.07, 0.03], line: "75.4,37 74.8,39.8 73.6,42 72.4,41.8 70,40.2 67.5,39.2 66,39 65,40.2 64.2,42.4 63.2,44.2 61,44.4 59.5,45.3 58,48.2 57,50.4 55,51.4" },
  { name: "low", front: 2, thick: [0.2, 0.04], line: "87,55 84,50 82,48.6 80,49 77.2,50 75.1,51.6 73,54 71.2,55.8 69,57 67,57.4 65.4,57.4 63.4,59.4 61,61.2 59.5,62.4" },
  { name: "hanging", front: 2, thick: [0.08, 0.03], line: "73.4,53.6 73.2,57.6 72.8,60.4 71.8,62.6 71,64.2 69,65 67.5,64 66,65 64.2,65.4 63,67.6" },
  { name: "top", front: 2, thick: [0.08, 0.04], line: "72.6,13.8 71.4,11.4 69.3,10.2 67.8,8.8 66,8.4" },
  { name: "upper", front: 2, thick: [0.07, 0.03], line: "66.6,24.2 65.8,23 64.8,22 62.1,21.8 61.3,19.6 60.6,18.2 59.1,18.2 57.6,20 56.1,20 54.9,18.2 53.7,16.8" },
];
export const CURVES = LIMBS.map(({ name, front, climb, thick: [a, b], line }) => { const uv = line.split(" ").map((p) => p.split(",").map(Number)); return { name, front, climb, pts: uv.map(([u, v], i) => { const [x, y] = at(u / 100, v / 100); return { x, y, r: a + ((b - a) * i) / (uv.length - 1) }; }) }; });
// "lower" and "hanging" begin on the bark of the limb above and go down over it.
export const HOLE = { x: at(0.675, 0.87)[0], y: at(0.675, 0.87)[1] };
/** Left edge of the game in the air: the words stand further left. Only the bough goes on below them. */
export const LEFT = at(0.437, 0)[0];
