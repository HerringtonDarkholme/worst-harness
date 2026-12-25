// What the agent does, told to the town in a few plain words: stage.tell(e). The list of them stands in view.js, with everything else that the stage has to know.
import { kindOf } from "../../core.js";
import { createTown } from "./houses.js";

const KIND = { Grep: "search", Glob: "search", LS: "search", LSP: "search", grep_files: "search", glob_files: "search", write_file: "write", ToolSearch: "search", Write: "write", TodoWrite: "todo", TaskCreate: "todo", TaskUpdate: "todo", TaskList: "todo" }, BASE = { read: "read", run: "shell", edit: "edit", web: "web", skill: "skill", agent: "other" };
export const toolKind = (e) => (/^mcp__/.test(e.name ?? "") ? "mcp" : Object.hasOwn(KIND, e.name ?? "") ? KIND[e.name] : e.type === "scry" ? "web" : BASE[e.kind ?? kindOf(e.name)] ?? "other");
export const serverOf = (name = "") => /^mcp__(.+?)__/.exec(name)?.[1]?.replace(/^claude_ai_|^plugin_[^_]+_/, "").replace(/_/g, " ") ?? null;
/** Is this command a run of tests? */
export const isTest = (command = "") => /(^|[\s;&|/])(tests?|vitest|jest|pytest|mocha|playwright|rspec|phpunit|ctest)(?=$|[\s:;&|])/.test(command.slice(0, 2000));
const aPath = (t) => typeof t === "string" && t.length < 1024 && !/[\n\r*?{}<>|]/.test(t) && t.trim() !== "" && !/^https?:/.test(t);
/** File names that stand at the start of the lines of a result: what a search has found. At most twelve. */
export const foundIn = (text = "") => { const out = new Set(); for (const line of `${text}`.slice(0, 6000).split("\n")) { const m = /^([\w@.+-]+(?:\/[\w@.+-]+)*\.\w{1,8})(?=$|[:\s(])/.exec(line.trim()); if (m) out.add(m[1]); if (out.size > 11) break; } return [...out]; };

let memory = null; // the houses of the last session, for a change of theme and back in the same page
export function createWorld({ stage, say = () => {} }) {
  const town = createTown(), calls = new Map(), crew = new Map(), tell = (e) => stage.tell?.(e); let folder = "", key = "", color = 0, state = "", speed = -1, wait = 0, prompts = [], red = false, was = {}, cleared = true;
  const house = (path) => { const h = aPath(path) ? town.place(path, folder) : null; if (!h) return null; const { gone, ...rest } = h; if (gone) tell({ type: "house.end", house: gone }); return rest; }, join = (e) => { if (crew.has(e.id)) return; const used = new Set([...crew.values()].map((c) => c.color)); let c = color; for (let i = 0; i < 6; i++) if (!used.has((color + i) % 6)) { c = (color + i) % 6; break; } color = (c + 1) % 6; crew.set(e.id, { id: e.id, color: c, end: "", left: 0 }); tell({ type: "guest", id: e.id, name: e.name ?? "", color: c, seat: crew.size - 1, quiet: !!e.replay }); };
  const start = (e) => { const kind = toolKind(e), files = /^(read|edit|write)$/.test(kind), h = files ? house(e.detail ?? e.file) : null; const c = { kind, house: h, tests: kind === "shell" && isTest(e.detail) }; if (e.id) { calls.set(e.id, c); if (calls.size > 400) calls.delete(calls.keys().next().value); } if (e.replay || e.done) { if (h) tell({ type: "house", house: h, quiet: true }); return; } tell({ type: "tool", id: e.id ?? "", kind, house: h, server: serverOf(e.name), name: e.name ?? "", by: e.by ?? null, quiet: false }); };
  const end = (e, ok) => { const c = calls.get(e.id) ?? { kind: toolKind(e), house: null, tests: false }; if (e.replay) return; calls.delete(e.id); tell({ type: "tool.end", id: e.id ?? "", kind: c.kind, house: c.house, ok, tests: c.tests, stopped: !!e.stopped, found: ok && c.kind === "search" ? foundIn(e.out).map((f) => town.find(f, folder)).filter(Boolean) : [] }); };
  const hold = () => { if (key) memory = { key, town: town.keep() }; };
  const api = {
    town, calls, /** Subagents in the order they came, also one that has just come home. */ get order() { return [...crew.values()]; }, get state() { return state; },
    on: {
      reset() { calls.clear(); crew.clear(); prompts = []; cleared = true; tell({ type: "clear" }); },
      session(e) { if (e.folder) folder = e.folder; const k = `${folder}|${e.started ?? ""}`; if (cleared) { cleared = false; town.clear(); if (memory && memory.key === k) { town.restore(memory.town); for (const h of town.list) tell({ type: "house", house: h, quiet: true }); } } key = k; },
      tool: start, scry: start, "tool.end": (e) => end(e, !e.stopped), "tool.error": (e) => end(e, false), denied: (e) => end(e, false), diff(e) { if (!e.id) start({ ...e, name: "Edit", detail: e.file, kind: "edit" }); end({ ...e, id: e.id }, true); },
      prompt(e) { prompts.push(e.text ?? ""); town.mark(); tell({ type: "prompt", quiet: !!e.replay }); }, "minion.start": join, "minion.end"(e) { const c = crew.get(e.id); if (c && !c.end) { c.end = e.ok === false ? "Stopped" : "Done"; c.left = e.replay ? 0.01 : 2.2; } tell({ type: "guest.end", id: e.id, ok: e.ok !== false }); },
      "spell.start"(e) { tell({ type: "goods", id: e.id, name: e.name ?? "", quiet: !!e.replay }); }, "spell.end"(e) { tell({ type: "goods.end", id: e.id, ok: !!e.ok }); }, "gate.answer"(e) { tell({ type: "answer", ok: e.choice !== "deny" }); }, "plan.end"(e) { tell({ type: "answer", ok: !!e.ok }); }, "form.end"(e) { tell({ type: "answer", ok: !!e.ok }); }, "ask.answer"() { tell({ type: "answer", ok: true }); },
      "turn.end"(e) { if (e.replay) return; if (e.reason === "error") tell({ type: "error" }); else if (e.reason === "interrupted") tell({ type: "stopped" }); else if (e.ok) { tell({ type: "done", seconds: e.seconds ?? 0, files: e.files ?? 0 }); if ((e.seconds ?? 0) >= 4) say("whistle"); } }, interrupt() { calls.clear(); },
      "goal.set"() { tell({ type: "goal", state: "set" }); }, "goal.check"() { tell({ type: "goal", state: "checked" }); }, "goal.end"(e) { tell({ type: "goal", state: e.met ? "met" : "missed" }); }, "rest.start"(e) { if (!e.replay) tell({ type: "pack", state: "start" }); }, "rest.end"(e) { tell({ type: "pack", state: "end", ok: e.ok !== false }); },
      rewind(e) { let at = e.to ? prompts.findLastIndex((p) => p === e.to || (e.to.length > 12 && p.startsWith(e.to.replace(/…$/, "")))) : prompts.length - 1; if (at < 0) at = prompts.length - 1; const houses = town.back(Math.max(0, at)); prompts.length = Math.max(0, at); tell({ type: "rewind", houses }); }, ship(e) { if (!e.replay) tell({ type: "ship", kind: e.kind }); },
    },
    /** Once a frame: what is a state and not an event. */
    update(dt, s, { waiting }) {
      for (const [id, c] of crew) if (c.end ? (c.left -= dt) <= 0 : !s.minions.has(id)) crew.delete(id);
      const lost = s.connection === "lost" || s.connection === "ended", now = lost ? "lost" : s.resting ? "compacting" : waiting ? "waiting" : s.retry ? "retry" : s.thinking ? "thinking" : s.working ? "working" : "idle"; if (now !== state) tell({ type: "agent", state: (state = now) }); if (!!waiting !== red) { red = !!waiting; tell({ type: "signal", red, who: s.gate?.by ?? null }); }
      if ((wait -= dt) <= 0) { wait = 0.25; const v = Math.round(s.rate ?? 0); if (v !== speed) tell({ type: "speed", value: (speed = v) }); } const list = { wagon: s.skills ?? [], queue: s.queue ?? [] }; for (const n of ["wagon", "queue"]) { const id = JSON.stringify(list[n]); if (id !== was[n]) { was[n] = id; tell({ type: n, list: [...list[n]] }); } } const done = s.tasks.filter((t) => t.done).length; if (was.done !== undefined && done > was.done) tell({ type: "task", done, of: s.tasks.length }); was.done = done;
    },
    dispose() { hold(); },
  };
  return api;
}
