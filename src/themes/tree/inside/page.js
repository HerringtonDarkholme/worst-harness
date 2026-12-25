// What the words stand on. The conversation itself is one texture (engine/text.js, top line first); a page decides where it stands, on what ground, in which colours
// and how the letters are drawn. Any file with these parts can take the place of this one, see the import in index.js:
//   export const style = { colors, panel, page: width of the texture, size: letter, glow, fade, words }   given to createText
//   createPage({ THREE, light, reduced, words, map, area }) returns
//     place { u0, v0, u1, v1 }   where the words stand in the picture (places.js). Read again after set({ lift })
//     group                      the ground: anything, in the world of places.js. Drawn before the words. `words` is the plane with the letters; it lies at `place`, z 0
//     dress                      optional: the page's own material for the letters (engraved, lit); it reads `map`. map(texture) is called when the size has changed
//     still                      true: it stands still. false: it moves a little with the bough when the pointer moves (the letters with it)
//     veil                       0..1: how much bright mist gathers in the sky behind the words. 1 for letters that stand in the sky, 0 with a ground of their own
//     set({ lift })              part of the picture's height that is needed below the words now, for the fruit of a question
//     roll(rows)                 the wheel: so many lines back (+) or on (-); the lines themselves are moved by the text engine at once
//     update(dt, { gust, typing, waiting, sun })   ready   dispose()
// Letters never sway. What sways is only the ground around them.
import { FACE } from "../things/words.js";
import { PLACES } from "../places.js";
export const style = {
  colors: { you: "#093a60", say: "#2a1a0e", tool: "#34251a", dim: "#453424", ask: "#682700", option: "#2a1a0e", code: "#10385a", warn: "#5f2d00", ok: "#0b4219", add: "#0b4219", bad: "#74130a", cut: "#74130a" },
  panel: { fill: "rgba(255,255,250,.62)", tag: "#33502a", name: "#ffffff", text: "#2a1a0e", note: "#54412f", run: "#c47a10", ok: "#2b7a3c", bad: "#b3281c", ask: "#c25a00", off: "#6b7566", skill: ["#8a4a12", "#fff8ea"] },
  page: 1560, size: 48, glow: 1, fade: [0.55, 0.85], words: { face: FACE, weight: 500, scale: 1.06 },
};
/** The plainest page: dark letters in the bright sky, no ground at all. */
export function createPage({ THREE }) {
  const group = new THREE.Group(), place = { u0: 0.036, v0: 0.05, u1: PLACES.words.right, v1: 0.772 };
  return { group, place, dress: null, still: true, veil: 1, ready: Promise.resolve(), map() {}, set({ lift = 0 }) { place.v1 = 0.772 - lift; }, roll() {}, update() {}, dispose() { group.removeFromParent(); } };
}
