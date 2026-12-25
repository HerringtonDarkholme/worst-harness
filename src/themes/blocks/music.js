// The sound of Falling Blocks: the short sounds of score.js, and over them recorded music when there is some.
// The recordings are the folder assets/blocks/music with music/pack.json; both are exchanged together. Were the folder empty there would be only the short sounds, and nothing would be asked for.
// What the player has to be: createPlayer({ ctx, out, pack, load, cue }) with set(mood), fast(on), crew(n), done(), goal(), asleep(), stop() and pump(until). cue({ heard, gather, breath, strike }, ctx) tells when a goal strikes, cue(null, ctx) calls it off.
// tones(t) gives the pitch classes of the chord that is heard at that time, or null, and key() the key: the short sounds keep to them (tune.js).
import files from "recordings:blocks/music";
import pack from "./music/pack.json";
import { createPlayer } from "./music/player.js";
import { covered, loudness } from "../../engine/sound.js";
import { createPace, mood } from "./pace.js";
import { beside, score as sounds } from "./score.js";
const FIRST = 1.5, pace = createPace(); // seconds after the start before the first recording is read: words and controls come first. On the way in from another world it is read while nothing can be seen yet, and the tune begins when the long piece lies
export const omen = { on: null }, heard = pace.heard, recorded = Object.keys(files).length > 0 && pack.pieces.length > 0;
const load = async (file) => { const at = files[file.replace(/\.\w+$/, "")]; if (!at) throw new Error(`There is no ${file}`); const r = await fetch(at); if (!r.ok) throw new Error(`The music ${file} could not be read`); return r.arrayBuffer(); };
const withMusic = () => {
  let player = null; const { sfx } = sounds, and = (name, f) => (k, e, s) => { sfx[name]?.(k, e, s); if (player) f(e); };
  return { ...sounds, rise: 0.05, // the tune begins with its first note and does not swell
    setup(k) { const begun = k.now(), entry = covered() && loudness.on, make = () => (player ??= createPlayer({ ctx: k.ctx, out, pack, load, cue: (moments, clock) => omen.on?.(moments, clock) })), out = k.gain(1, k.master); /* finished recordings: the bus for synthesised music would brighten and squeeze them */ player = null; beside(null); if (entry) make().want("a1"); return { tick(s) { if ((!loudness.on && !player) || (k.now() - begun < FIRST && !(entry && k.meets))) return; make(); if (k.meets) { player.begin(k.meets); k.meets = 0; } beside(player); player.set(mood(s)); player.crew(s.minions?.size ?? 0); player.fast(pace.fast(s)); player.pump(k.now() + (globalThis.document?.hidden ? 1.9 : 0.4)); }, get player() { return player; }, out }; },
    off() { player?.asleep?.(); }, // the sound was switched off: a goal that is on its way must not come late
    tick(k, { state }, music) { k.mem.music = music; music.tick(state); },
    sfx: { ...sfx, done: and("done", () => player.done()), "goal.end": and("goal.end", (e) => { if (e.met) player.goal(); }), stop: and("stop", () => player.stop()) } };
};
export const score = recorded ? withMusic() : sounds;
