// The subagents of a session as the list "Subagents" shows them (/subagents, Option+A, a click on whatever stands for them in a theme). What it looks like: guide.js. The keys: keys.js.
import { short, titled } from "./names.js";

/** asks: it waits for your permission. works, done, stopped, failed. */
export const stateOf = (t, s) => (s.gate?.by === t.id ? "asks" : t.over ? (t.over.ok ? "done" : /^\s*(stopped|interrupted|cancel)/i.test(t.over.result ?? "") ? "stopped" : "failed") : s.minions.has(t.id) ? "works" : "stopped");
export const spell = (sec) => (sec < 60 ? `${Math.max(0, Math.floor(sec))} s` : sec < 3600 ? `${Math.floor(sec / 60)} min` : `${Math.floor(sec / 3600)} h ${Math.floor((sec % 3600) / 60)} min`);
export const size = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1000 ? `${Math.round(n / 1000)}k` : `${n}`);
const line = (t) => String(t ?? "").replace(/\s+/g, " ").trim(), RANK = { asks: 0, works: 1 };
/** What it is at now, in a few words. */
export const doingOf = (t, state) => (state === "asks" ? "waits for your permission" : state === "works" ? line(t.doing) || "starting" : "");

/** "3 working, 2 done" */
export const countOf = (s) => {
  const n = { works: 0, asks: 0, done: 0, failed: 0, stopped: 0 }; for (const t of s.stories.values()) n[stateOf(t, s)]++; const busy = n.works + n.asks;
  return { working: busy, total: s.stories.size, text: [busy && `${busy} working`, n.done && `${n.done} done`, n.failed && `${n.failed} failed`, n.stopped && `${n.stopped} stopped`].filter(Boolean).join(", ") };
};

/** One row for each, those at work first and the latest of the others next. visiting: the id whose conversation is open. use: a click leads somewhere */
export const agentRows = (s, { now = Date.now(), visiting = null, use = true, stop = true } = {}) => {
  const base = s.loadout?.modelId ?? s.loadout?.model ?? "", all = [...s.stories.values()].map((t, i) => {
    const state = stateOf(t, s), busy = state === "works" || state === "asks", model = t.modelId ?? t.model ?? "", other = model && short(model) !== short(base) && model !== s.loadout?.model, doing = doingOf(t, state);
    return { id: t.id, i, state, busy, what: titled(t) || "Subagent", mark: busy ? "" : state, how: line(t.task) || line(t.prompt), doing, side: [t.began && spell(((busy ? now : t.ended ?? now) - t.began) / 1000), t.tokens && `${size(t.tokens)} tokens`, other && short(model)].filter(Boolean).join(", "), dim: !busy, open: t.id === visiting, use, stop: stop && busy };
  });
  all.sort((a, b) => (RANK[a.state] ?? 2) - (RANK[b.state] ?? 2) || (a.busy ? a.i - b.i : b.i - a.i)); if (visiting) all.unshift({ id: null, what: "Back to the main conversation", how: "", doing: "", side: "", mark: "", use, state: "main", busy: true });
  return all.map((r) => ({ ...r, key: r.id ?? "main", text: [r.what, r.mark && `(${r.mark})`, r.doing || r.how, r.side].filter(Boolean).join("  ") }));
};
/** The same rows in the order they already have; new ones come at the end. So nothing jumps while a pointer is on the list. */
export const inPlace = (rows, order) => { const at = new Map(order.map((k, i) => [k, i])); return [...rows].sort((a, b) => (at.get(a.key) ?? 1e6) - (at.get(b.key) ?? 1e6)); };
