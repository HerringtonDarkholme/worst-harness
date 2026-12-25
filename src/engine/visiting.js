// What a theme needs so that a click on a subagent opens its conversation: the keys, the way back, the words that say where a message goes. The conversation itself: visit.js.
//   const visiting = createVisiting({ game, glass, input, harness: () => harness, focus, main: "Claude" })   glass is a pair (pair.js). Create it before the harness; call visiting.ready() after it
//   createHarness({ ..., visit: visiting.door })   visiting.key(e) before harness.key(e): true when it was for the visit   visiting.typed(add) after the prompt changed
import { createVisit } from "./visit.js";
import { titled } from "./names.js";

export function createVisiting({ game, glass, input, harness, focus = () => {}, turned = () => {} }) {
  let passing = false, off = null; const first = game.on((e) => glass.hear(e)), visit = createVisit({ game, glass, input, harness }), after = () => { passing = false; glass.note(""); focus(4); turned(visit.id); };
  const home = () => { if (!visit.back()) return false; after(); return true; }, go = (id) => { if (!id || id === visit.id) return void home(); if (visit.go(id)) after(); };
  const stop = () => { const t = visit.story; if (!t || t.over) return false; game.act("stopAgent", { id: t.id }); glass.note(`Stopping ${visit.name}`); return true; };
  return {
    visit, go, home, door: { get id() { return visit.id; }, go }, get id() { return visit.id; },
    ready() { off = game.on((e) => { visit.hear(e); glass.hear(null); }); }, update() { visit.update(); },
    typed(add) { if (harness().searching) return; /* that is looked up, not written */ if (visit.typed(add)) { harness().typed(); if (input.value) { passing = true; glass.note("This goes to the agent, which can pass it on"); } } if (passing && !input.value) { passing = false; glass.note(""); } },
    /** Escape and Ctrl+C stop the main one, who is not in sight during a visit. So they mean the one that is. */
    key(e) {
      const h = harness(); if (!visit.id || h.waiting || h.listed || e.repeat || e.altKey || e.metaKey || e.shiftKey) return false; if (e.key === "Escape" && !e.ctrlKey) { if (!home()) return false; h.touch("back"); return true; }
      if (e.ctrlKey && e.key.toLowerCase() === "c" && input.selectionStart === input.selectionEnd && (stop() || game.state.working || game.state.resting)) { if (visit.story?.over) glass.note("It is over. To stop the agent, go back first (Esc)"); h.touch(visit.story?.over ? "refuse" : "press"); return true; } return false;
    },
    /** For the line over its words, or null. */ get line() { const t = visit.story; if (!t) return null; const asks = game.state.gate?.by === t.id; return { name: titled(t), state: t.over ? (t.over.ok ? "finished" : "stopped") : "", doing: asks ? "waits for you" : t.over ? "" : (t.doing ?? t.task ?? ""), news: visit.news }; },
    dispose() { first(); off?.(); },
  };
}
/** What a subagent does, in a few words, for a hint. */
export const doingOf = (s, id) => { const t = s.stories.get(id), m = s.minions.get(id); return s.gate?.by === id ? "waits for you" : m?.doing || t?.doing || m?.task || t?.task || "at work"; };
