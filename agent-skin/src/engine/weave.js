// The weave: scenery that is composed while you travel, so that it never comes round again.
//
// A theme brings primitives and recipes that put them together. The weave brings three things to choose with:
//   mood    what the agent has been doing, as slow numbers from 0 to 1 (see below)
//   topic   a number made from the words of the last prompt: another task, another part of the world
//   dice    pseudo-random numbers from the session's seed, the same again for the same keys (`?seed=7` repeats a world)
// `chain` strings districts or biomes together, `bag` picks without repeating itself, and `belt` rebuilds a piece of scenery whenever it is out
// of sight. A piece keeps its recipe, so going backwards (a rewind) shows the same places again.
//
// Nothing here leaves the page, and the words of a prompt are only turned into a number.
const clamp = (x) => Math.min(1, Math.max(0, x)), mod = (a, b) => ((a % b) + b) % b;
export const hashOf = (...keys) => { let h = 2166136261; for (const c of keys.join("|")) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return (h ^ (h >>> 16)) >>> 0; };
/** Dice: `d()` 0..1, `d.of(a, b)` a number between, `d.int(a, b)` a whole one, both ends included, `d.odds(p)`, `d.pick(list)`. */
export const dice = (...keys) => {
  let s = hashOf(...keys); const d = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return Object.assign(d, { of: (a, b) => a + (b - a) * d(), int: (a, b) => a + Math.floor(d() * (b - a + 1)), odds: (p) => d() < p, pick: (l) => l[Math.floor(d() * l.length)] });
};
const weighted = (d, list) => { let r = d() * list.reduce((s, [, w]) => s + Math.max(0, w), 0); for (const [name, w] of list) if (w > 0 && (r -= w) <= 0) return name; return list.at(-1)[0]; };

export function createWeave({ seed = Math.floor(Math.random() * 1e9) } = {}) {
  // pace: how fast words come. used: how full the memory is. read, run, edit, web, crew: what it has been busy with. trouble: failures of late.
  // hush: nobody has worked for a while. All of them move slowly, over ten seconds or more.
  const mood = { pace: 0, used: 0, read: 0, run: 0, edit: 0, web: 0, crew: 0, trouble: 0, hush: 0 }, add = (k, v) => { mood[k] = clamp(mood[k] + v); };
  let game = null, topic = 0, leg = 0;
  const w = {
    seed, mood, get topic() { return topic; }, get leg() { return leg; }, dice: (...keys) => dice(seed, ...keys),
    attach(g) {
      game = g; g.on((e) => {
        if (e.type === "prompt" && e.text) { topic = hashOf(e.text); leg++; }
        else if (e.type === "rest.end") leg++; // after a compaction the road comes out somewhere else
        else if ((e.type === "tool" || e.type === "scry") && !e.replay) add(mood[e.kind] === undefined ? "run" : e.kind, 0.16);
        else if (e.type === "minion.start") add("crew", 0.3);
        else if (e.type === "tool.error") add("trouble", 0.3);
      });
    },
    update(dt) {
      const s = game?.state; if (!s) return; const near = (k, to, time) => { mood[k] += (to - mood[k]) * (1 - Math.exp(-dt / time)); };
      near("pace", clamp(s.rate / 120), 6); near("used", s.known.health ? 1 - s.health : 0, 4); near("hush", s.working ? 0 : 1, s.working ? 4 : 25); for (const k of ["read", "run", "edit", "web", "trouble"]) near(k, 0, 40); near("crew", clamp(s.minions.size / 3), 12);
    },
    /** Districts one after another. rules: { name: { least, most, weight(mood) } }. The same district never follows itself, and one that was just here is unlikely. */
    chain(name, rules) {
      const at = new Map(), recent = []; let now = null, left = 0, was = null, last = null;
      return (n) => {
        if (at.has(n)) return at.get(n); const d = dice(seed, name, n, topic); if (was !== null && was !== leg) left = Math.min(left, 1); was = leg;
        if (left <= 0) { now = weighted(d, Object.entries(rules).filter(([k]) => k !== last).map(([k, r]) => [k, r.weight(mood) * (recent.includes(k) ? 0.3 : 1)])); recent.push(now); if (recent.length > 2) recent.shift(); last = now; left = d.int(rules[now].least, rules[now].most); }
        left--; at.set(n, now); if (at.size > 400) at.delete(at.keys().next().value); return now;
      };
    },
    /** Picks from [[name, weight]...], and never the same again within the next `memory` picks if there is anything else. */
    bag(memory = 2) { const last = []; return (d, list) => { const fresh = list.filter(([k, v]) => v > 0 && !last.includes(k)), k = weighted(d, fresh.length ? fresh : list); last.push(k); if (last.length > memory) last.shift(); return k; }; },
    /**
     * Scenery on a loop of `loop` metres, cut into pieces of `size`. A piece shows between -(loop - behind) and +behind; once all of it is `clear` metres
     * behind the camera it is composed anew. `compose(n, d)` returns a recipe for the n-th piece of the journey, `place(slot, recipe, n)` builds it.
     */
    belt({ loop, size, behind, clear, compose, place, name = "belt" }) {
      const count = Math.round(loop / size), at = new Array(count).fill(null), kept = new Map(); let travelled = 0, last = null;
      /** Follows the road. `scroll` may start again from 0 after `period` metres. */
      return (scroll, period = 0) => {
        if (period && last !== null) { let step = scroll - last; step = mod(step + period / 2, period) - period / 2; travelled += step; } else travelled = scroll; last = scroll;
        const due = []; for (let k = 0; k < count; k++) { const lap = Math.floor((travelled - (k + 1) * size - (loop - behind) - clear) / loop) + 1, n = lap * count + k; if (at[k] !== n) due.push([n, k]); }
        for (const [n, k] of due.sort((a, b) => a[0] - b[0])) { let r = kept.get(n); if (!r) { r = compose(n, dice(seed, name, n, topic)); kept.set(n, r); if (kept.size > count * 6) kept.delete(kept.keys().next().value); } at[k] = n; place(k, r, n); }
        return due.length;
      };
    },
  };
  return w;
}
/** The one weave of this page. main.js gives it the game. */
const asked = typeof location === "undefined" ? null : new URLSearchParams(location.search).get("seed");
export const weave = createWeave(asked ? { seed: hashOf(asked) } : {});
