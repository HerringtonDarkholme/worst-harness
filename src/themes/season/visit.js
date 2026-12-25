// Visiting a subagent. A click on a small one, and she comes forward in the clothes of her model, while the main one goes to the small ones. The box, LOG and the
// tall words then show her own story (state.stories in src/core.js). Nothing here speaks to the agent, but for asking for a story that this page has not seen.
//
// There is no way to write to a subagent. What is typed while she is visited goes to the main agent, and the prompt says so: "Tell Explore: ..." stands in it
// as real words, so what is sent is what was seen.
import { clip, createTale, tellStory } from "../../engine/tale.js";
import { agentName } from "../../engine/agent.js";
import { short } from "../../engine/names.js";
import { outfitOf } from "./wardrobe.js";

const OUT = 0.36, IN = 0.45, PATIENCE = 2; // seconds: one goes, one comes, and how long clothes may take to arrive
export function createVisit({ game, glass, input, harness, closet, wears, added }) {
  let id = null, on = null, away = 0, wait = 0, news = 0, notes = [], had = false, spot = 0, asked = false; // id: whom the person went to. on: who stands there now, null is the main one
  const of = (n) => (n ? game.state.stories.get(n) : null), story = () => of(id), outfit = (n) => (n ? outfitOf(of(n)?.modelId ?? of(n)?.model) : wears());
  const tale = createTale({ glass: { call: (e) => glass.guest?.call(e), settle: (...a) => glass.guest?.settle(...a) }, running: () => true });
  const over = (g, t) => { g.quiet(); if (t.over.ok) g.add("ok", "Finished."); else g.add("bad", clip(t.over.result) || "Stopped."); };
  const fill = (mark) => {
    const t = story(), g = glass.guest; g.fill(() => {
      if (t.left) g.add("dim", `${t.left} older entries are not shown.`); if (!t.events.some((e) => e.type === "prompt") && t.task) tellStory(g, tale, { type: "prompt", text: t.task });
      const say = (i) => { for (const n of notes) if (n.after === i || (i === t.events.length && n.after > i)) g.add("dim", n.text); }; t.events.forEach((e, i) => { say(i); tellStory(g, tale, e); }); say(t.events.length); if (t.over) over(g, t);
    }, mark); if (game.state.gate) { g.hear(game.state.gate); harness().show?.(g); g.hear(null); } // what waits goes along, see harness.js: the cards must never stand there without their question
  };
  // ---- the words that say to whom it goes
  const same = (t) => [...game.state.stories.values()].filter((x) => x.name === t.name && (!x.over || x === t)).length > 1, prefix = (n) => { const t = of(n); return t ? `Tell ${t.name}${same(t) && t.task ? ` (${clip(t.task, 40)})` : ""}: ` : ""; };
  const put = (text, by) => { const a = input.selectionStart, b = input.selectionEnd; input.value = text; input.setSelectionRange(Math.max(0, a + by), Math.max(0, b + by)); };
  const visit = {
    get id() { return id; }, get story() { return story(); }, get on() { return on; }, get news() { return news; }, get name() { return story()?.name ?? ""; }, get asked() { return asked; }, /** 0 somebody stands there .. 1 nobody. */ get away() { return away; }, get turning() { return on !== id || away > 0; }, get spot() { return spot; }, prefix: () => prefix(id),
    /** Whose clothes she puts on now, or has on. */ get outfit() { return away >= 1 ? outfit(id) : outfit(on); }, get dressed() { return away >= 1 ? id : on; },
    /** To a subagent, from the main one or from another one. from: where the small one stood, in page pixels. */
    go(to, from) {
      const t = of(to), s = game.state; if (!t || to === id) return false; if (s.plan || s.ask || s.form || s.link) { glass.note("Answer the question first, then open the conversation"); return false; } const old = prefix(id); id = to; spot = from; news = 0; notes = []; wait = 0; asked = false; closet.ahead(outfit(to)); glass.turn(true, added); fill(); if (t.partial) game.act("visit", { id: to });
      if (old && input.value.startsWith(old)) { put(prefix(to) + input.value.slice(old.length), prefix(to).length - old.length); harness().typed(); } return true;
    },
    back() { if (!id) return false; id = null; news = 0; wait = 0; had = false; closet.ahead(outfit(null)); glass.turn(false); return true; },
    /** After the prompt changed. add: letters were typed, so the words that say where it goes may come. True when the prompt is another one now. */
    typed(add) {
      if (!id || harness().waiting || harness().composing) return false; const v = input.value, p = prefix(id); if (!v) { had = false; return false; }
      if (v === p || (had && p.startsWith(v))) { had = false; put("", -1e6); return true; } if (v.startsWith(p)) { had = true; return false; } if (!add || had || /^[/!]/.test(v)) return false; had = true; put(p + v, p.length); return true;
    },
    /** Every event, after the harness. */
    hear(e) {
      if (e.type === "reset") { if (id) { id = on = null; away = 0; news = 0; glass.turn(false); } on = null; return; } if (!id) return; const g = glass.guest, t = story(); if (!t) return void visit.back();
      const tell = (x) => { g.hear({ type: x.live ? "text.stream" : "text" }); tellStory(g, tale, x); };
      if (e.by === id && tale.on[e.type]) tell(e); else if (e.type === "minion.text" && e.id === id) tell({ type: "text", id: e.key, text: e.text, live: e.live }); else if (e.type === "minion.start" && e.id === id && e.prompt && t.events.at(-1)?.type === "prompt") tell({ type: "prompt", text: e.prompt });
      else if (e.type === "minion.story" && e.id === id) fill(g.pager.mark()); else if (e.type === "minion.end" && e.id === id) { g.hear({ type: "text" }); over(g, t); }
      else if ((e.type === "prompt" || e.type === "queue") && !e.replay) { const text = `${e.type === "queue" ? `${agentName(game.state)} reads this at the next step` : `Sent to ${agentName(game.state)}`}: ${clip(e.text, 200)}`; notes.push({ after: t.events.length, text }); g.hear(null); g.add("dim", text, "sent"); }
      else if (!e.replay && ((e.type === "text" && e.from !== "app") || (e.type === "notice" && e.level === "error"))) news++;
    },
    /** What had to be answered stood in her box too. After the answer it holds her story again. */
    update(dt) {
      const waits = !!harness().waiting; if (id && asked && !waits) fill(glass.guest.pager.mark()); asked = waits;
      if (id === on) away = Math.max(0, away - dt / IN); else { away = Math.min(1, away + dt / OUT); if (away >= 1) { wait += dt; if (closet.worn === outfit(id) || wait > PATIENCE) { on = id; wait = 0; } } }
    },
    /** For the plate and the hints. */ get facts() { const t = story(); if (!t) return null; const n = Math.max(t.steps ?? 0, t.calls); return { name: t.name, model: short(t.modelId ?? t.model ?? ""), tools: n, tokens: t.tokens, task: t.task, state: t.over ? (t.over.ok ? "Finished" : "Stopped") : "Now", doing: t.over ? (/^stopped\b/i.test(t.over.result) ? "" : t.over.result) : t.doing ?? "" }; },
  };
  return visit;
}
