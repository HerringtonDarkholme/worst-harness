// Who stands at the stove: the pictures and what the code has to know about them. For another chef make another file like this one; nothing else changes.
// Places are parts of the picture (1536 x 1024 as painted), see figure.js. Pictures are cut by art/kitchen/figure.py, arms and closed eyes made by art/kitchen/limbs.py.
import SHEETS from "../../../assets/kitchen/chef/figures.json";
import ask from "../../../assets/kitchen/chef/ask.webp"; import askArms from "../../../assets/kitchen/chef/ask-arms.webp"; import askBody from "../../../assets/kitchen/chef/ask-body.webp"; import askShut from "../../../assets/kitchen/chef/ask-shut.webp"; import one from "../../../assets/kitchen/chef/one.webp"; import oneArms from "../../../assets/kitchen/chef/one-arms.webp"; import oneBody from "../../../assets/kitchen/chef/one-body.webp"; import oneShut from "../../../assets/kitchen/chef/one-shut.webp";
import hat from "../../../assets/kitchen/chef/hat.webp"; import rest from "../../../assets/kitchen/chef/rest.webp"; import restShut from "../../../assets/kitchen/chef/rest-shut.webp"; import three from "../../../assets/kitchen/chef/three.webp"; import threeArms from "../../../assets/kitchen/chef/three-arms.webp"; import threeBody from "../../../assets/kitchen/chef/three-body.webp"; import threeShut from "../../../assets/kitchen/chef/three-shut.webp";

const LIE = [[0.145, 0.70, 0.07], [0.14, 0.84, 0.07], [0.20, 0.90, 0.07], [0.29, 0.95, 0.06], [0.66, 0.94, 0.06], [0.845, 0.71, 0.07], [0.80, 0.90, 0.07]];
const PAN = [0.487, 0.80, 0.115, 0.15, 0.865]; // where the pan is open to what the pose holds: middle, half size, and how deep a thing goes in
/** Before the work begins the hat hangs on the window, where the chef will stand: he comes up in front of it. Cut like him, by itself. */
export const HAT = { src: hat, w: 630, h: 608, x: 197, y: 208, W: 1024, H: 1024 };
export const PEOPLE = {
  rest: { src: rest, shut: restShut, ...SHEETS.rest, eyes: [[0.4217, 0.468, 0.038, 0.041], [0.5278, 0.464, 0.038, 0.040]], tips: LIE },
  one: { src: one, arms: oneArms, body: oneBody, shut: oneShut, ...SHEETS.one, eyes: [[0.4215, 0.5075, 0.040, 0.030, 8], [0.528, 0.503, 0.038, 0.030, 8]], tips: LIE, dips: [PAN], limbs: [{ root: [0.225, 0.66], long: 0.34, does: "stir", clip: 0.80, from: { shift: [-0.02, 0.46], turn: -0.5 } }] },
  three: { src: three, arms: threeArms, body: threeBody, shut: threeShut, ...SHEETS.three, eyes: [[0.420, 0.507, 0.040, 0.030, 8], [0.530, 0.503, 0.038, 0.030, 8]], tips: [...LIE.slice(2, 5), LIE[6]], dips: [PAN, [0.245, 0.84, 0.07, 0.15, 0.950]],
    limbs: [{ root: [0.315, 0.68], long: 0.27, does: "stir", clip: 0.80, from: { shift: [0, 0.36], turn: -0.4 } }, { root: [0.10, 0.86], long: 0.20, does: "chop", clip: 0.80, from: { shift: [-0.02, 0.44], turn: 0.3 } }, { root: [0.745, 0.64], long: 0.42, does: "shake", from: { shift: [0, 0.04], turn: 1.5, size: 0.7 } }] },
  ask: { src: ask, arms: askArms, body: askBody, shut: askShut, ...SHEETS.ask, eyes: [[0.4213, 0.4666, 0.0385, 0.046], [0.5283, 0.4642, 0.0385, 0.045]], tips: LIE.filter((_, i) => i !== 2), dips: [[0.30, 0.95, 0.40, 0.44, 1.5]], casts: 0.5, limbs: [{ root: [0.335, 0.66], long: 0.6, does: "hold", from: { shift: [0, 0], turn: 0.9, size: 0.25 } }] },
};
// Which picture shows what goes on: the first in the row that this chef has.
export const SHOW = { ask: ["ask", "listen", "rest"], error: ["error", "rest"], compact: ["compact", "one"], 3: ["three", "two", "one"], 2: ["two", "one"], 1: ["one"], think: ["think", "rest"], listen: ["listen", "rest"], done: ["done", "rest"], asleep: ["asleep", "rest"], rest: ["rest"] };
