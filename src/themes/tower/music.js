// The sound of the Tower: the short sounds, wind and fire of score.js, and over them recorded music, three pieces that the owner of this project made. Cut between phrases, they are put together anew each time (music/player.js); how the pack is made: concepts/tower/play/README.txt.
//   work: Arcane Midnight, and after some minutes a little of the quiet one     nothing to do: now and then Arcane Solitude     a request: it holds back     compaction: calmer     task done: the last chord
//   goal met: a bell answers, the power gathers, a breath, then Forbidden Unleashed. omen.on(moments, clock) hears the four moments, so that the light can follow (power.js)
import files from "recordings:tower/music";
import pack from "./music/pack.json";
import { withMusic } from "./music/player.js";
import { score as sounds } from "./score.js";
export const omen = { on: null };
const load = async (file) => { const at = files[file.replace(/\.\w+$/, "")]; if (!at) throw new Error(`There is no ${file}`); const r = await fetch(at); if (!r.ok) throw new Error(`The music ${file} could not be read`); return r.arrayBuffer(); }; // the player tries another phrase when one cannot be read
export const score = Object.keys(files).length ? withMusic(sounds, { pack, load, keep: ["rest.start", "rest.end"], cue: (moments, clock) => omen.on?.(moments, clock), breathe: [150, 260], breaths: [3, 5], wander: 420, stay: [2, 4], gains: { quiet: 0.7, breath: 0.85 } }) : sounds; // without the recordings: the short sounds, wind and fire
