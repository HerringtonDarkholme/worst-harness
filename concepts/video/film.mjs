// The film as a table. A place that is exchanged is one changed line here; then render it again and the one after it.
//   long       seconds it lasts, the change into it included. All other times are seconds since it began
//   warm       seconds the place runs unseen before that
//   title      the words during the change into it.   near: 1.6   the element itself carries the title (a departure board), so the camera goes to it instead
//   cam        [seconds, x, y, zoom] of the middle of the picture (0..1); it glides from one entry to the next
//   say        [from, to, "a short line", y] while the camera is near
//   keys       [seconds, "what the key cap says"]
//   press      [seconds, "key"]   a real key the page gets, shown nowhere: it turns to the last page of the talk
//   point      [from, to, "id of a subagent"]   the pointer goes to it and rests there
//   fresh      subagents that arrive here once more, before one's eyes
//   cross      the element that brings the place (src/engine/crossing/variants.js), when it is not the theme's own
//   still, clip   a place that is not built yet: its approved concept picture, or a piece of film of its trial version
export const FPS = 60, HOLD = 1.05, NEXT = 0.42; // when the next world is let through; how long before a change the key cap is seen
const row = (list, start = 0) => { let t = start; return list.map((s) => { const from = t; t = Math.round((t + s.long) * 1000) / 1000; return { ...s, from, to: t }; }); };
export const SCENES = row([
  { name: "terminal", long: 1.4, draw: "terminal", warm: 0 },
  { name: "car", long: 10.4, theme: "cockpit", warm: 14, title: "The same session, in another place.", cam: [[2, .5, .5, 1], [2.8, .8, .9, 2.8], [4.3, .8, .9, 2.8], [5.2, .5, .5, 1], [6.4, .5, .5, 1], [7.4, .625, .76, 1.8], [9.4, .625, .76, 1.8], [10.1, .5, .5, 1]], say: [[2.7, 4.5, "The knob sets the effort."], [7.3, 9.5, "Each car is a subagent."]], point: [[7.3, 9.4, "m2"]] },
  { name: "kitchen", long: 6, theme: "kitchen", warm: 12, title: "Every tool call is a hand at work.", cam: [[1.9, .5, .5, 1], [2.7, .1, .34, 2.4], [4.2, .1, .36, 2.4], [4.9, .5, .5, 1]] },
  { name: "pixel", long: 6.6, theme: "pixel", warm: 12, title: "The same three, now on foot.", fresh: ["m1", "m2", "m3"], cam: [[2.9, .5, .5, 1], [4.0, .82, .68, 1.9], [5.5, .82, .68, 1.9], [6.2, .5, .5, 1]] },
  { name: "town", long: 7, theme: "town", warm: 20, title: "A question stops the train.", near: 1.6, cam: [[3.1, .5, .5, 1], [3.9, .8, .72, 1.95], [7, .82, .71, 2.05]], keys: [[4.1, "Y"]] },
  { name: "club", long: 4.2, still: "encore/layout-d4.jpg", mark: "place kept: rock club, concept picture", warm: 0, cross: "motes", cam: [[0, .5, .5, 1.05], [1.5, .5, .5, 1.05], [4.2, .62, .42, 1.3]] },
  { name: "abyss", long: 9, theme: "abyss", warm: 12, title: "Depth is how full the context is.", cam: [[1.6, .5, .5, 1], [2.3, .08, .74, 3], [3.8, .08, .74, 3], [4.7, .5, .5, 1]], say: [[6.1, 8.5, "Compaction: up for air.", .3]] },
  { name: "tower", long: 5.6, theme: "tower", warm: 12, title: "A failed test turns the circle red.", cam: [[1.7, .5, .5, 1], [2.5, .3, .62, 1.75], [3.8, .3, .62, 1.75], [4.5, .5, .5, 1]] },
  { name: "blocks", long: 4, clip: "falling-blocks/play.mp4", at: 1.6, mark: "place kept: glass blocks, trial version", warm: 0, cross: "motes" },
  { name: "tree", long: 5.8, theme: "tree", warm: 14, title: "The woodpecker is the test run.", cam: [[1.9, .5, .5, 1], [2.7, .87, .42, 2.5], [4.0, .87, .42, 2.5], [4.7, .5, .5, 1]] },
  { name: "finale", long: 5.4, theme: "season", warm: 12, press: [[2.1, "End"], [2.4, "End"], [2.8, "End"]], artist: "ask first" }, // stand-in without a character: theme "tower"
]);
const last = SCENES.at(-1).to, strip = ({ cam, keys, say, title, near, point, fresh, cross, ...s }) => s;
/** The same answer in every place, one after the other, on the beat. */
export const ROLL = row(["car", "kitchen", "pixel", "town", "club", "abyss", "tower", "blocks", "tree", "finale"].map((n) => { const s = strip(SCENES.find((x) => x.name === n)); return { ...s, name: `roll-${n}`, long: .4, roll: true, ...(s.press && { press: [[-1, "End"]] }), ...(s.still && { cam: [[0, .5, .5, 1.05]] }), ...(s.at && { at: 14 }) }; }), last);
export const END = row([{ name: "end", long: 3.8, theme: "cockpit", warm: 14, seed: 11, bare: true, cam: [[0, .5, .3, 1.8], [3.8, .5, .28, 1.95]], card: ["agent skin", "for Claude Code and Codex"] }], ROLL.at(-1).to)[0];
export const ALL = [...SCENES, ...ROLL, END];
/** The sounds of the film itself lie in one file (node record.mjs notes), each at its number times SLOT; after them the notes of the roll. */
export const SLOT = 4, WIND = ["car", "kitchen", "motes", "town", "abyss", "tower", "tree", "season"], windOf = (s) => WIND.indexOf(s.cross ?? { cockpit: "car", pixel: "motes" }[s.theme] ?? s.theme);
