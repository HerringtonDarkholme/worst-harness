// The subagents: one robin on the bough for each, with its name on a small wooden tag. What they do follows from the state of the session (state.minions, state.stories),
// not from single events, so it is right after a change of theme and after an interrupt too.
//   at work: it looks around, and up when there is news    it needs your permission: it looks at you, its tag says "asks"
//   done: a short song, then it is off                     failed or stopped: the tag says so for a few seconds
import { titled } from "../../../engine/names.js";
import { createRobins } from "../animals/index.js";
import { createTags } from "../things/tags.js";
const STAY = 4.2, SONG = 2.2, BEAK = 0.17, PATIENCE = 6; // STAY: how long a failure can be read. BEAK: from the call to the open beak. PATIENCE: how long one waits for its turn to sing
/** say(id): the short song. shared: the light of the things. */
export function createHelpers({ kit, light, stage, sing, places }) {
  const flock = createRobins(places ? { ...kit, places } : kit), tags = createTags({ light, reduced: kit.reduced }), here = new Map(); let more = 0, moreAsks = false, singer = null, names = new Map(); stage.add(flock.group, tags.group);
  // Two agents of the same kind get a number, the same as in the text: see titled() in src/engine/names.js.
  const nameOf = (s, id) => names.get(id) ?? s.minions.get(id)?.name ?? "Subagent", call = (s) => { for (const id of s.minions.keys()) names.set(id, titled(s.stories.get(id)) || s.minions.get(id)?.name || "Subagent"); for (const id of [...names.keys()]) if (!s.minions.has(id) && !here.has(id)) names.delete(id); };
  return {
    flock, tags, ready: Promise.all([flock.ready, tags.ready]), get size() { return here.size; }, get more() { return more; }, name: (id) => names.get(id),
    news(id) { if (here.get(id)?.now === "work") flock.set("work", { id }); }, season(n) { flock.season(n); tags.season(n); },
    /** s: the state of the session. quiet: the big bird sings, so nobody else does. */
    follow(dt, s, { quiet, gust }) {
      call(s); let waiting = 0; moreAsks = false; const asks = s.gate?.by;
      for (const id of s.minions.keys()) { let b = here.get(id); if (!b || !/^(work|ask)$/.test(b.now)) { if (flock.set("work", { id }) === false) { waiting++; if (id === asks) moreAsks = true; continue; } if (singer === id) singer = null; here.set(id, (b = { now: "work", t: 0 })); } const now = id === asks ? "ask" : "work"; if (b.now !== now) { b.now = now; b.t = 0; flock.set(now === "ask" ? "ask" : "rest", { id }); } } more = waiting;
      for (const [id, b] of here) {
        b.t += dt; if (/^(work|ask)$/.test(b.now)) { if (s.minions.has(id)) continue; const over = s.stories.get(id)?.over; b.t = 0; if (!over) { b.now = "off"; flock.done(true, id); } else if (over.ok) b.now = "done"; else { b.now = "failed"; b.word = /^stopped/i.test(over.result ?? "") ? "stopped" : "failed"; flock.set("startled", { id }); } }
        else if (b.now === "failed" && b.t > STAY) { b.now = "off"; b.t = 0; flock.done(false, id); }
        else if (b.now === "done") { if (!quiet && !singer) { singer = id; b.now = "sing"; b.t = 0; flock.set("sing", { id, rate: 20 }); } else if (b.t > PATIENCE) { b.now = "off"; b.t = 0; flock.done(true, id); } }
        else if (b.now === "sing") { if (!b.heard && b.t >= BEAK) { b.heard = true; sing(); } if (b.t > SONG) { singer = null; b.now = "off"; b.t = 0; flock.done(true, id); } }
        else if (b.now === "off" && b.t > 4) here.delete(id);
      }
      flock.gust(gust); flock.update(dt); const points = flock.points().filter((p) => here.has(p.id)), last = more ? points.filter((p) => here.get(p.id).now !== "off").sort((a, b) => a.foot[0] - b.foot[0]).at(-1)?.id : null;
      tags.put(points.filter((p) => here.get(p.id).now !== "off" || here.get(p.id).t < 0.8).map((p) => { const b = here.get(p.id), failed = b.word && /^(failed|off)$/.test(b.now); return { id: p.id, foot: p.foot, high: p.high, text: nameOf(s, p.id), word: failed ? b.word : { ask: "asks", done: "done", sing: "done", off: "done" }[b.now] ?? "", state: failed ? "failed" : b.now === "ask" ? "ask" : "work", more: p.id === last ? `+${more} more${moreAsks ? ", one asks" : ""}` : "", asks: moreAsks }; })); tags.update(dt);
    },
    /** The robins and their tags as controls. */
    hot: () => [...tags.hot().map((t) => (t.name ? t : t.id === null ? { name: "agents", over: "agents", cursor: "press", hint: "All subagents", box: t.box } : { name: "visit", payload: { id: t.id }, over: `agent ${t.id}`, cursor: "press", hint: "Its conversation", box: t.box })), ...flock.points().filter((p) => here.has(p.id)).map((p) => ({ name: "visit", payload: { id: p.id }, over: `agent ${p.id}`, cursor: "press", hint: "Its conversation", box: [(p.foot[0] - 0.18) / 16 + 0.5, 0.5 - (p.foot[1] + p.high) / 9, (p.foot[0] + 0.26) / 16 + 0.5, 0.5 - p.foot[1] / 9] }))],
    dispose() { flock.dispose(); tags.dispose(); },
  };
}
