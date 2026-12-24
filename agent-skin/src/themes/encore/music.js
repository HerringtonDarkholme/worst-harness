// The sound of Encore: the short sounds of score.js, and over them real recorded music, three pieces that the owner of this project made. Cut between phrases, they are put together anew each time: music/player.js.
//   work: the main piece     nothing to do: now and then the quiet one     a request: it holds back     compaction: calmer     task done: the last chord     goal met: the finale
import files from "recordings:encore/music";
import pack from "./music/pack.json";
import { withMusic } from "./music/player.js";
import { score as sounds } from "./score.js";
import { onCue } from "./show.js";
let misses = 0; // when one file after the other cannot be read, the folder is not there: then nothing more is asked for, and the short sounds go on alone
const load = async (file) => { const at = files[file.replace(/\.\w+$/, "")]; if (!at || misses >= 8) throw new Error(`There is no ${file}`); const r = await fetch(at).catch(() => null), type = r?.headers.get("content-type") ?? ""; if (!r?.ok || /text\/html/.test(type)) { misses++; throw new Error(`The music ${file} could not be read`); } misses = 0; return r.arrayBuffer(); };
export const score = Object.keys(files).length ? withMusic(sounds, { pack, load, cue: onCue }) : sounds; // without the recordings the old quiet bed plays
