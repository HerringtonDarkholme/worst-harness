// What is played when. Each mood has a list of sections; the desk goes through it and remembers where it was, so that a question or a pause does not start
// the music over again.
import { SONGS } from "./songs.js";
const P = (song, setting) => ({ name: song, song: SONGS[song], setting }), roomy = (list) => list.map((x) => ({ ...x, setting: { ...x.setting, room: true, breath: (x.setting.breath ?? 1) * 1.4 } }));

/** The main theme from its first note to its last, 42 bars, two minutes. What is plucked and struck leads; what is blown answers or gives a plucked note
 *  its length; bowed strings are only a haze behind. */
export const THEME = roomy([
  P("open", { tune: "box", tuneV: 0.34, harp: "four", piano: "still", pianoV: 0.32, breath: 1.4 }),
  P("A", { tune: "piano", hand: true, tuneV: 0.66, second: "guitar", secondV: 0.46, piano: "flow", pianoV: 0.32 }),
  P("A2", { tune: ["guitar", "flute"], tuneV: 0.66, shadow: 0.42, second: "clarinet", secondV: 0.24, piano: "flow", pianoV: 0.32, bass: "long", bassV: 0.50, brush: "shake" }),
  P("B", { tune: "piano", hand: true, tuneV: 0.64, second: "flute", secondV: 0.25, guitar: "roll", guitarV: 0.40, harp: "four", pad: "thin", padV: 0.28, bass: "step", bassV: 0.52, brush: "soft" }),
  P("A3", { tune: ["piano", "glock"], hand: true, tuneV: 0.76, shadow: 0.34, double: { by: "violins", up: -12, v: 0.15, long: 1 }, second: "flute", secondV: 0.28, piano: "wide", pianoV: 0.40, octave: true, guitar: "pick", guitarV: 0.36, pad: "four", padV: 0.32, bass: "step", bassV: 0.60, brush: "full", harp: "four" }),
  P("end", { tune: "piano", hand: true, tuneV: 0.56, piano: "still", pianoV: 0.32, bells: 0.5, breath: 2, close: 0.7 }),
]);

const solo = { tuneV: 0.50, pianoV: 0.28, breath: 1.8 };
export const DAY = roomy([
  P("street", { ...solo, tune: "piano", piano: "still", second: "guitar", secondV: 0.38 }),
  P("window", { ...solo, tune: "guitar", tuneV: 0.60, guitar: "hint", guitarV: 0.34, second: "harp", secondV: 0.36 }),
  P("slowA", { ...solo, tune: "piano", hand: true, piano: "slow" }), P("slowB", { ...solo, tune: "piano", hand: true, piano: "slow", bells: 0.3 }),
  P("tea", { ...solo, tune: "clarinet", tuneV: 0.38, guitar: "roll", guitarV: 0.30, second: "piano" }),
  P("street", { ...solo, tune: "guitar", tuneV: 0.60, guitar: "roll", guitarV: 0.30, second: "box", secondV: 0.24 }),
  P("window", { ...solo, tune: "piano", piano: "slow", second: "glock", secondV: 0.18 }),
  P("slowA", { ...solo, tune: "harp", tuneV: 0.56, guitar: "pick", guitarV: 0.28 }), P("slowB", { ...solo, tune: "harp", tuneV: 0.56, guitar: "pick", guitarV: 0.28 }),
  P("tea", { ...solo, tune: "piano", hand: true, piano: "slow" }),
]);

// Work. Tunes come and go: after a section with a tune one mostly without, and the players change places. Twenty-eight sections, more than ten minutes.
// The user approved this music as it is (2026-12-22).
const lean = { guitar: "lean", guitarV: 0.34, bass: "lean", bassV: 0.50, brush: "light" }, trio = { guitar: "pick", guitarV: 0.32, bass: "step", bassV: 0.52, brush: "soft" }, keys = { piano: "walk", pianoV: 0.32, bass: "step", bassV: 0.52, brush: "soft", brushV: 0.9 }, air = { guitar: "roll", guitarV: 0.32, pad: "thin", padV: 0.30, bass: "long", bassV: 0.42 }, wide = { piano: "flow", pianoV: 0.30, pad: "four", padV: 0.34, bass: "step", bassV: 0.50, brush: "shake" };
export const WORK = [
  P("vamp", { ...lean, tune: "glock", tuneV: 0.34, tuneUp: 12 }),
  P("bench", { ...lean, tune: "clarinet", tuneV: 0.44 }),
  P("tools", { ...lean, tune: "piano", tuneV: 0.52, bells: 0.2 }),
  P("recall", { ...air, tune: "flute", tuneV: 0.42 }),
  P("sun", { ...trio, tune: "piano", tuneV: 0.50, hand: true }),
  P("vamp", { ...keys, tune: "guitar", tuneV: 0.64 }),
  P("rain", { ...air, tune: "clarinet", tuneV: 0.42 }),
  P("bench", { ...keys, tune: "guitar", tuneV: 0.64 }),
  P("recall", { ...lean, tune: "glock", tuneV: 0.34, tuneUp: 12 }),
  P("tools", { ...wide, tune: "flute", tuneV: 0.42 }),
  P("vamp", { ...air, tune: "piano", tuneV: 0.52 }),
  P("sun", { ...lean, tune: "flute", tuneV: 0.44 }),
  P("rain", { ...trio, tune: "piano", tuneV: 0.52, hand: true }),
  P("tools", { ...air, tune: "clarinet", tuneV: 0.40 }),
  P("recall", { ...keys, tune: "guitar", tuneV: 0.64 }),
  P("bench", { ...wide, tune: "piano", tuneV: 0.50 }),
  P("vamp", { ...trio, tune: "clarinet", tuneV: 0.38 }),
  P("sun", { ...air, tune: "guitar", tuneV: 0.64 }),
  P("tools", { ...trio, tune: "guitar", tuneV: 0.64 }),
  P("rain", { ...keys, tune: "flute", tuneV: 0.42 }),
  P("recall", { ...wide, tune: "clarinet", tuneV: 0.42 }),
  P("vamp", { ...lean, tune: "piano", tuneV: 0.52 }),
  P("sun", { ...keys, tune: "clarinet", tuneV: 0.42, bells: 0.2 }),
  P("bench", { ...air, tune: "flute", tuneV: 0.42 }),
  P("tools", { ...keys, tune: "glock", tuneV: 0.34, tuneUp: 12 }),
  P("rain", { ...lean, tune: "guitar", tuneV: 0.64 }),
  P("recall", { ...trio, tune: "piano", tuneV: 0.52, hand: true }),
  P("sun", { ...wide, tune: "violins", tuneV: 0.36 }),
];
export const WAIT = roomy([
  P("wait", { tune: "box", tuneV: 0.28, guitar: "beat", guitarV: 0.34 }),
  P("wait", { tune: "harp", tuneV: 0.44, guitar: "beat", guitarV: 0.34 }),
]);
export const TROUBLE = roomy([
  P("knot", { tune: ["guitar", "clarinet"], tuneV: 0.62, shadow: 0.42, piano: "walk", pianoV: 0.36, bass: "walk", bassV: 0.48 }),
  P("thread", { tune: "piano", tuneV: 0.54, guitar: "pick", guitarV: 0.36, bass: "long", bassV: 0.46, brush: "shake", brushV: 0.7 }),
  P("knot", { tune: "piano", tuneV: 0.50, guitar: "roll", guitarV: 0.36, bass: "walk", bassV: 0.44, brush: "shake", brushV: 0.7 }),
  P("thread", { tune: "harp", tuneV: 0.56, piano: "still", pianoV: 0.34, pad: "thin", padV: 0.22 }),
]);
export const NIGHT = roomy([
  P("stars", { tune: "box", tuneV: 0.32, piano: "slow", pianoV: 0.26, breath: 1.8 }),
  P("slowA", { tune: "box", tuneV: 0.32, piano: "slow", pianoV: 0.26, breath: 1.8 }), P("slowB", { tune: "box", tuneV: 0.32, piano: "slow", pianoV: 0.26, breath: 1.8 }),
  P("stars", { tune: "piano", tuneV: 0.42, piano: "slow", pianoV: 0.24, breath: 1.8 }),
]);
/** A reached goal: the call, then the whole band once through. A long piece of work that ended well gets the call and the last part. */
const CALL = P("call", { tune: ["glock", "box"], tuneUp: 12, tuneV: 0.36, harp: "each", piano: "flow", pianoV: 0.40, bass: "long", bassV: 0.5 });
export const FEAST = [CALL, THEME[4], P("B", { ...THEME[3].setting, tune: ["piano", "glock"], shadow: 0.34, piano: "flow", pianoV: 0.40, brush: "full" }), P("A2", { ...THEME[4].setting, second: "clarinet", secondV: 0.24, tune: ["guitar", "glock"], hand: false }), THEME[4], THEME[5]];
export const CHEER = [CALL, THEME[4], THEME[5]];

// The second time round the same tunes are in other hands.
const NEXT = { piano: "guitar", guitar: "piano", harp: "box", clarinet: "harp" }, LOUD = { piano: 0.50, guitar: 0.60, box: 0.32, harp: 0.56 }, handed = (list) => list.map((x) => { const tune = NEXT[[x.setting.tune].flat()[0]]; return { ...x, setting: { ...x.setting, tune, tuneV: LOUD[tune], hand: false } }; });
/** Moods: what is played, how loud, and whether it goes round again (`then` is the mood that follows when it does not). `keep`: it goes on where it was. */
export const MOODS = {
  day: { list: [...THEME, ...DAY, ...handed(DAY)], gain: 0.66, keep: true },
  work: { list: WORK, gain: 0.80, keep: true },
  wait: { list: WAIT, gain: 0.72 },
  trouble: { list: TROUBLE, gain: 0.64 },
  night: { list: NIGHT, gain: 0.72 },
  feast: { list: FEAST, gain: 0.95, then: "day" },
  cheer: { list: CHEER, gain: 0.78, then: "day" },
};
