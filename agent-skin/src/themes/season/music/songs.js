// The music of "Season One", written down: tunes, second voices and chords. 84 beats a minute, D major and its neighbours (G for work, B minor for trouble).
// One idea holds it together: three steps down and then a leap up a fifth ("f# e d - A"), like a wave that draws back and comes in. As a call, in the
// rhythm 3+3+2 (`call`), it opens the quiet moods and the feast; second voices (`second`) answer in the same rhythm where the tune holds its breath.
// Original work, written for this theme.
import { chords, line } from "./notation.js";
const S = (harmony, tune, more = {}) => { const c = chords(harmony), t = line(tune), bars = t.bars, x = { bars, chords: c, tune: t }; if (c.at(-1).at + c.at(-1).len !== bars * 16) throw new Error(`chords and tune differ in length: ${harmony}`); for (const [k, v] of Object.entries(more)) { x[k] = line(v); if (x[k].bars !== bars) throw new Error(`${k} has ${x[k].bars} bars, not ${bars}`); } return x; };

export const SONGS = {
  // ---------------------------------------------------------------- the main theme: "The Shop by the Sea"
  open: S("Gmaj9 | A/G | F#m7 | Em9 A7sus", "f#5:3 e5:3 d5:2 a5:8 | e5:3 d5:3 c#5:2 a5:8 | c#5:3 e5:3 f#5:2 a5:6 -:2 | f#5:6 e5:2 d5:2 a4:2 d5:2 e5:2"),
  call: S("Gmaj9 | A/G", "f#5:3 e5:3 d5:2 a5:8 | e5:3 d5:3 c#5:2 a5:2 -:2 d5:2 e5:2"),
  lead: S("Em9 A7sus", "f#5:6 e5:2 d5:2 a4:2 d5:2 e5:2"),
  // A asks: it climbs by steps to b5 and stays on the third.
  A: S("Gmaj9 | A/G | F#m7 | Bm9 | Em9 | A9sus A7 | Dmaj9 | Am7 D7",
    "f#5:6 e5:2 d5:4 a5:4 | e5:8 -:2 c#5:2 d5:2 e5:2 | f#5:6 e5:2 c#5:4 a5:4 | f#5:8 -:2 d5:2 e5:2 f#5:2 | g5:6 f#5:2 e5:4 b5:4 | a5:6 g5:2 e5:4 c#5:4 | d5:6 e5:2 f#5:6 -:2 | -:10 a4:2 d5:2 e5:2",
    { second: "-:16 | -:2 a4:3 b4:3 c#5:2 -:6 | -:16 | -:2 f#4:3 a4:3 b4:2 -:6 | -:16 | -:16 | -:10 a4:3 b4:3 | e5:3 d5:3 c5:2 a4:2 -:6" }),
  // A' answers: the chord on B leans towards E minor, then G minor shades it, and it comes home.
  A2: S("Gmaj9 | A/G | F#m7 | B7/D# | Em9 | Gm6 | D/A A7 | D6/9",
    "f#5:6 e5:2 d5:4 a5:4 | e5:8 -:2 c#5:2 d5:2 e5:2 | f#5:4 e5:2 c#5:2 a5:8 | a5:4 f#5:4 d#5:4 -:2 f#5:2 | g5:6 f#5:2 e5:4 b5:4 | a#5:6 a5:2 g5:4 e5:2 -:2 | f#5:6 e5:2 c#5:4 e5:4 | d5:12 -:4",
    { second: "-:16 | -:2 a4:3 b4:3 c#5:2 -:6 | -:8 c#5:3 b4:3 a4:2 | f#4:8 a4:6 -:2 | b4:6 a4:2 g4:6 -:2 | d4:4 e4:4 g4:4 a#4:2 -:2 | a4:8 g4:6 -:2 | -:4 f#4:3 e4:3 d4:2 a4:4" }),
  // B looks out at the water: the bass goes down step by step while the tune opens upwards.
  B: S("Bm9 | F#m7/A | G#m7b5 | Gmaj9 | F#m7 | B7 | Em9 | A7sus A7",
    "d5:2 c#5:2 d5:4 f#5:8 | c#5:2 b4:2 c#5:4 e5:6 -:2 | b4:2 c#5:2 d5:4 b5:8 | a5:6 g5:2 f#5:6 -:2 | c#5:2 d5:2 e5:4 a5:8 | b5:4 a5:4 f#5:4 d#5:2 -:2 | g5:2 f#5:2 g5:4 b5:8 | d6:6 c#6:2 a5:2 a4:2 d5:2 e5:2",
    { second: "-:8 b4:4 a4:4 | a4:8 -:4 f#4:4 | -:8 f#5:4 d5:4 | b4:8 d5:6 -:2 | -:8 e5:4 c#5:4 | d#5:8 b4:8 | b4:8 g5:4 e5:4 | d5:8 c#5:4 -:4" }),
  // A'' goes past its own end: the last note stays while the ground moves under it (Bb, C, and home).
  A3: S("Gmaj9 | A/G | F#m7 | B7/D# | Em9 | Gm6 | D/A A7 | Bbmaj7 | C6/9 | Dadd9",
    "f#5:6 e5:2 d5:4 a5:4 | e5:8 -:2 c#5:2 d5:2 e5:2 | f#5:6 e5:2 c#5:4 a5:4 | b5:4 a5:4 f#5:4 d#5:4 | g5:6 f#5:2 e5:4 b5:4 | a#5:6 a5:2 g5:4 e5:2 -:2 | f#5:6 e5:2 c#5:4 e5:4 | d5:16 | _:8 e5:4 g5:4 | f#5:14 -:2",
    { second: "-:8 b5:4 d6:4 | c#6:8 a5:4 -:4 | -:8 a5:4 c#6:4 | d#6:8 b5:4 -:4 | -:4 b5:4 g5:4 e6:4 | d6:8 a#5:8 | a5:8 g5:8 | f5:4 a5:4 d6:8 | e6:12 d6:4 | a5:14 -:2" }),
  end: S("Gmaj9 | Gm6 | D6/9 | Dmaj9", "f#5:4 e5:4 d5:8 | d5:4 e5:4 a#4:8 | a4:4 d5:4 e5:4 a5:4 | f#5:16"),

  // ---------------------------------------------------------------- every day: slow, one instrument, room between the notes
  street: S("Dmaj9 | D6/9 | Gmaj9 | Gm6 | D/F# | Bm9 | Em9 | A7sus", "a5:8 f#5:8 | e5:12 d5:4 | b4:8 d5:8 | a#4:12 a4:4 | a4:8 d5:8 | c#5:12 d5:4 | b4:8 g4:8 | a4:12 -:4", { second: "-:16 | -:8 a4:3 b4:3 a4:2 | -:16 | -:8 g4:8 | -:16 | -:8 f#4:3 a4:3 b4:2 | -:16 | -:4 g4:4 e4:8" }),
  window: S("Gmaj7 | F#m7 | Em9 | Dmaj9 | C6/9 | Bbmaj7 | Em7/A | A7", "b4:4 d5:4 f#5:8 | e5:12 -:4 | d5:4 e5:4 g5:8 | f#5:12 -:4 | e5:4 g5:4 a5:8 | a5:4 f5:4 d5:8 | e5:6 d5:2 b4:8 | c#5:12 -:4", { second: "-:16 | -:4 a4:3 c#5:3 a4:6 | -:16 | -:4 d5:3 c#5:3 a4:6 | -:16 | -:16 | -:16 | -:4 g4:3 a4:3 e4:6" }),
  // The main theme at half its speed.
  slowA: S("Gmaj9 | Gmaj7 | A/G | A/G | F#m7 | F#m7 | Bm9 | Bm7", "f#5:12 e5:4 | d5:8 a5:8 | e5:16 | -:4 c#5:4 d5:4 e5:4 | f#5:12 e5:4 | c#5:8 a5:8 | f#5:16 | -:4 d5:4 e5:4 f#5:4"),
  slowB: S("Em9 | Em7 | Gm6 | Gm6 | D/A | A7sus | D6/9 | Dmaj9", "g5:12 f#5:4 | e5:8 b5:8 | a#5:12 a5:4 | g5:8 e5:8 | f#5:12 e5:4 | d5:8 e5:8 | d5:16 | -:16"),
  tea: S("Em9 | Em9/A | Dmaj9 | Bm7 | Gmaj9 | F#m7 | Em9 | A9sus", "-:4 b4:4 e5:4 f#5:4 | g5:10 e5:6 | f#5:12 -:4 | -:4 d5:4 b4:4 a4:4 | b4:10 d5:6 | c#5:12 a4:4 | -:4 g4:4 b4:4 d5:4 | e5:12 -:4"),

  // ---------------------------------------------------------------- work: G major, light, with sixteenths that lean over the beat.
  // The user approved this music as it is (2026-12-22): tunes, order and players stay.
  bench: S("Cmaj9 | D/C | Bm7 | Em9 | Am9 | D13 | Gmaj9 | G7sus G7", "e5:2 g5:2 b5:3 a5:3 g5:6 | a5:3 f#5:3 d5:4 -:6 | d5:2 f#5:2 a5:3 b5:3 f#5:6 | g5:3 e5:3 b4:4 -:6 | c5:2 e5:2 g5:3 b5:3 a5:6 | c6:3 b5:3 a5:4 f#5:2 e5:4 | b5:3 a5:3 g5:3 d5:7 | -:16"),
  tools: S("Am9 | D9 | Bm7 | E7/G# | Am7 | Cm6 | G/B | D7sus", "c5:4 b4:2 c5:2 e5:8 | f#5:3 e5:3 d5:2 a4:8 | d5:4 b4:2 d5:2 f#5:8 | g#5:3 f#5:3 e5:2 b4:8 | c5:4 e5:2 g5:2 a5:8 | a5:3 g5:3 d#5:4 -:6 | d5:4 b4:2 d5:2 g5:8 | a5:3 g5:3 d5:4 -:6"),
  rain: S("Em9 | Bm7/D | Cmaj7 | G/B | Am7 | Em/G | F#m7b5 | B7", "b4:4 e5:4 f#5:4 g5:4 | f#5:6 e5:2 d5:8 | e5:4 g5:4 b5:4 a5:4 | g5:6 a5:2 d5:8 | c5:4 e5:4 g5:4 a5:4 | b5:6 a5:2 g5:8 | a5:6 g5:2 e5:4 c5:4 | f#5:6 d#5:2 b4:8"),
  recall: S("Cmaj9 | D/C | Bm7 | Em9 | Am9 | D9 | Gmaj9 | G6/9", "b4:6 a4:2 g4:4 d5:4 | a4:8 -:2 f#4:2 g4:2 a4:2 | b4:6 a4:2 f#4:4 d5:4 | b4:8 -:2 g4:2 a4:2 b4:2 | c5:6 b4:2 a4:4 e5:4 | d5:6 c5:2 a4:4 f#4:4 | g4:6 a4:2 b4:8 | -:16"),
  sun: S("Gmaj7 | F#m7 | Em9 | A7sus A7 | Dmaj9 | Bm7 | Em9 | D7sus D7", "d5:3 f#5:3 b5:4 a5:6 | a5:3 e5:3 c#5:4 -:6 | b4:3 e5:3 g5:4 f#5:6 | e5:3 d5:3 e5:2 c#5:8 | d5:3 f#5:3 a5:4 c#6:6 | b5:3 a5:3 f#5:4 -:6 | g5:3 f#5:3 e5:4 b4:6 | d5:10 -:6"),
  vamp: S("Cmaj9 | Cmaj9 | Bm7 | Em7 | Am9 | Am9 | G6/9 | D9sus", "-:16 | -:10 g5:2 e5:4 | -:16 | -:8 b4:3 d5:3 e5:2 | -:16 | -:10 e5:2 c5:4 | -:8 d5:3 e5:3 g5:2 | a5:8 -:8"),

  // ---------------------------------------------------------------- a decision waits: everything hangs over A and does not land
  wait: S("A9sus | Bm7/A | G/A | A9sus | Em7/A | D/A | G/A | A7sus", "e5:3 d5:3 b4:2 a5:6 -:2 | d5:12 -:4 | -:8 b4:4 g5:4 | e5:12 -:4 | -:8 d5:4 g5:4 | f#5:12 -:4 | -:8 d5:4 b4:4 | e5:12 -:4"),
  // ---------------------------------------------------------------- trouble: B minor, a frown and not a storm
  knot: S("Bm9 | Bm/A | Gmaj7 | F#7sus F#7 | Em9 | Bm7/D | C#m7b5 | F#7b9", "d5:3 c#5:3 b4:2 f#5:8 | b4:12 -:4 | b4:4 d5:4 f#5:6 e5:2 | e5:4 b4:4 a#4:6 -:2 | g4:4 b4:4 e5:6 d5:2 | d5:4 c#5:2 b4:2 f#4:6 -:2 | e5:6 c#5:2 g4:8 | a#4:12 -:4"),
  thread: S("Gmaj7 | A6 | Bm9 | Bm7 | Em9 | F#m7 | Gmaj7 | F#7sus F#7", "d5:6 b4:2 f#5:8 | e5:6 c#5:2 a4:8 | d5:4 c#5:4 b4:8 | -:16 | g5:6 f#5:2 e5:8 | c#5:6 e5:2 a5:8 | b4:4 d5:4 f#5:8 | b4:8 a#4:6 -:2"),
  // ---------------------------------------------------------------- night
  stars: S("Dmaj9 | Gmaj7/D | Dmaj9 | Gm6/D | Bm9 | F#m7 | Gmaj9 | A7sus", "f#5:6 e5:6 d5:4 | a5:12 -:4 | a4:4 d5:4 f#5:8 | e5:8 a#4:8 | d5:8 c#5:4 d5:4 | e5:8 a4:8 | b4:4 d5:4 a5:8 | g5:8 e5:8"),
};
