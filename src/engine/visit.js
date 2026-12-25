// The conversation of a subagent, in the place of the main one. A click on the helper, or on its name, and its own story is shown there (state.stories in
// src/core.js). The theme gives a `glass` that keeps both: turn(on), fill(tell), guest. Nothing here speaks to the agent, but for asking for a story that this page has not seen.
//
// There is no way to write to a subagent. What is typed meanwhile goes to the main agent, and the prompt says so: "Tell Explore: ..." stands in it as real
// words, so what is sent is what was seen.
import { agentName } from "./agent.js";
import { short, titled } from "./names.js";
import { clip, createTale, tellStory } from "./tale.js";

export function createVisit({ game, glass, input, harness }) {
  let id = null, news = 0, notes = [], had = false, asked = false; const of = (n) => (n ? game.state.stories.get(n) : null), story = () => of(id);
  const guest = { call: (e) => glass.guest?.call(e), settle: (...a) => glass.guest?.settle(...a) }, tale = createTale({ glass: guest, running: () => true });
  const over = (g, t) => { g.quiet(); if (t.over.ok) g.add("ok", "Finished."); else g.add("bad", clip(t.over.result) || "Stopped."); };
  const fill = () => {
    const t = story(), g = glass.guest; glass.fill(() => {
      if (t.left) g.add("dim", `${t.left} older entries are not shown.`); if (!t.events.some((e) => e.type === "prompt") && t.task) tellStory(g, tale, { type: "prompt", text: t.task });
      const say = (i) => { for (const n of notes) if (n.after === i || (i === t.events.length && n.after > i)) g.add("dim", n.text); }; t.events.forEach((e, i) => { say(i); tellStory(g, tale, e); }); say(t.events.length); if (t.over) over(g, t);
    }); harness().show?.(g);
  };
  const twin = (t) => [...game.state.stories.values()].filter((x) => x.name === t.name && (!x.over || x === t)).length > 1, prefix = (n) => { const t = of(n); return t ? `Tell ${t.name}${twin(t) && t.task ? ` (${clip(t.task, 40)})` : ""}: ` : ""; };
  const put = (text, by) => { const a = input.selectionStart, b = input.selectionEnd; input.value = text; input.setSelectionRange(Math.max(0, a + by), Math.max(0, b + by)); };
  const visit = {
    get id() { return id; }, get story() { return story(); }, get news() { return news; }, get name() { return titled(story()); },
    go(to) {
      const t = of(to), s = game.state; if (!t || to === id) return false; if (s.plan || s.ask || s.form || s.link) { glass.note("Answer the question first, then open the conversation"); return false; } /* a permission goes along, see harness.js */ const old = prefix(id); id = to; news = 0; notes = []; asked = false; glass.turn(true); fill(); if (t.partial) game.act("visit", { id: to });
      if (old && input.value.startsWith(old)) { put(prefix(to) + input.value.slice(old.length), prefix(to).length - old.length); harness().typed(); } return true;
    },
    back() { if (!id) return false; id = null; news = 0; had = false; glass.turn(false); return true; },
    /** After the prompt changed. add: letters were typed, so the words that say where it goes may come. True when the prompt is another one now. */
    typed(add) {
      if (!id || harness().waiting || harness().composing || harness().searching) return false; const v = input.value, p = prefix(id); if (!v) { had = false; return false; }
      if (v === p || (had && p.startsWith(v))) { had = false; put("", -1e6); return true; } if (v.startsWith(p)) { had = true; return false; } if (!add || had || /^[/!]/.test(v)) return false; had = true; put(p + v, p.length); return true;
    },
    /** Every event, after the harness. */
    hear(e) {
      if (!id) return; if (e.type === "reset") return void visit.back(); const g = glass.guest, t = story(); if (!t) return void visit.back(); const tell = (x) => tellStory(g, tale, x);
      if (e.by === id && tale.on[e.type]) tell(e); else if (e.type === "minion.text" && e.id === id) { if (e.live) g.stream(e.key, e.text, true); else tell({ type: "text", id: e.key, text: e.text }); } else if (e.type === "minion.start" && e.id === id && e.prompt && t.events.at(-1)?.type === "prompt") tell({ type: "prompt", text: e.prompt });
      else if (e.type === "minion.story" && e.id === id) fill(); else if (e.type === "minion.end" && e.id === id) over(g, t);
      else if ((e.type === "prompt" || e.type === "queue") && !e.replay) { const text = `${e.type === "queue" ? `${agentName(game.state)} reads this at the next step` : `Sent to ${agentName(game.state)}`}: ${clip(e.text, 200)}`; notes.push({ after: t.events.length, text }); g.add("dim", text, "sent"); }
      else if (!e.replay && ((e.type === "text" && e.from !== "app") || (e.type === "notice" && e.level === "error"))) news++;
    },
    /** What had to be answered stood on its board too. After the answer the board holds its story again. */
    update() { const waits = !!harness().waiting; if (id && asked && !waits) fill(); asked = waits; },
    /** For the line above its words. */ get facts() { const t = story(); if (!t) return null; const n = Math.max(t.steps ?? 0, t.calls); return { name: t.name, model: short(t.modelId ?? t.model ?? ""), tools: n, state: t.over ? (t.over.ok ? "Finished" : "Stopped") : "At work" }; },
  };
  return visit;
}
