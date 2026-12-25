// Whom you meet down there. Rare, never while an answer is due, never a sign of what the agent does. The logbook remembers them.
// The small ones may come again on the same dive, but never the same twice in a row, nor the same way; the great ones come once, the whale now and then.
import { weave } from "../../engine/weave.js";

const WHO = {
  whale: { name: "The blue whale and her maid", sound: "whale" }, lanternfish: { name: "Lanternfish", sound: "shoal" }, gulper: { name: "Gulper eel", sound: "eel" }, dumbo: { name: "Dumbo octopus", sound: "octopus" }, vampire: { name: "Vampire squid" },
  angler: { name: "Anglerfish", sound: "anglerfish" }, squid: { name: "Giant squid", sound: "squid" }, leviathan: { name: "Leviathan, the dragon of light", sound: "leviathan" }, city: { name: "The sunken city, one window lit", sound: "city" }, mermaid: { name: "A shadow that knocked at three", sound: "mermaid" },
};
const KEY = "abyss.logbook", FIRST = 150, GAP = [240, 540], COMMON = ["lanternfish", "gulper", "dumbo", "vampire", "angler"];
// The whale cannot be called, and nobody shall be able to tell when she comes (the user: "too easy and too predictable, i want it unpredictable"). There is no
// limit at which she must come, only a chance in every quiet second, and one more with each round. The chance grows slowly with the time since she was last
// here and with the depth, and each time she has a mood of her own that makes her eager or shy. Sometimes there is only her song, far away, and no whale.
const WHALE = { still: 90, start: 0.008, grow: 0.0032, most: 0.14, round: 0.02, song: 0.22 }; // chances for each minute; round: for each prompt

export function createEncounters({ eggs, sound, random = Math.random, date = () => new Date() }) {
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } }, met = load(), dive = new Set(), pick = weave.bag(3), how = (name) => (COMMON.includes(name) || name === "mermaid" ? { side: random() < 0.5 ? 1 : -1, lift: random() * 1.4 - 0.5, pace: 0.88 + 0.24 * random() } : {}); let next = FIRST, night = null, later = [], round = 0;
  const mood = () => Math.exp((random() + random() + random() - 1.5) * 1.5); let eager = mood(), alone = 0; // alone: quiet seconds since she was last here
  const maybe = (chance) => { if (alone < WHALE.still || random() >= chance * eager) return false; if (random() < WHALE.song) { sound.event({ type: "whale" }); alone *= 0.6; return true; } if (!meet("whale", true)) return false; alone = 0; eager = mood(); return true; };
  const meet = (name, again = false) => { if (dive.has(name) && !again) return false; const seconds = eggs.play(name, how(name)); if (!seconds) return false; dive.add(name); if (WHO[name].sound) sound.event({ type: WHO[name].sound }); if (name === "whale") later.push({ in: seconds * 0.5, run: () => sound.event({ type: "girl" }) }); met[name] ??= date().toISOString().slice(0, 10); try { localStorage.setItem(KEY, JSON.stringify(met)); } catch { /* private window: it is remembered until the page closes */ } return true; };
  return {
    meet, dive() { dive.clear(); }, turn() { round = 3 + random() * 40; if (random() < 0.05) later.push({ in: 12, run: () => meet("city") }); },
    log() { const known = Object.keys(WHO).filter((n) => met[n]); return known.length ? [...known.map((n) => `${WHO[n].name}, first met ${met[n]}`), `${known.length} of ${Object.keys(WHO).length} met.`] : ["The logbook is still empty. Keep an eye on the water."]; },
    update(dt, { quiet, long, depth }) { // quiet: nothing waits for the pilot
      if (!quiet) return; for (const l of [...later]) if ((l.in -= dt) <= 0) { later = later.filter((x) => x !== l); l.run(); }
      alone += dt; let chance = Math.min(WHALE.most, WHALE.start + (WHALE.grow * alone) / 60) * (dt / 60); if (round > 0 && (round -= dt) <= 0) chance += WHALE.round;
      if (maybe(chance * (0.7 + 1.2 * (depth || 0)))) { next = Math.max(next, 120); return; }
      const now = date(); if (now.getHours() === 3 && night !== now.getDate()) { night = now.getDate(); meet("mermaid"); }
      if ((next -= dt) > 0) return; next = GAP[0] + random() * (GAP[1] - GAP[0]); const luck = random(), name = long && luck < 0.2 && !dive.has("squid") ? "squid" : pick(random, COMMON.map((n) => [n, 1])); if (depth > 0.1) meet(name, COMMON.includes(name));
    },
  };
}
