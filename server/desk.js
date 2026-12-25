// Holds the one session that is open, and changes it for another of the same folder.
import { changed, nameOf, voiceOf } from "./voices.js";
import { oneLine } from "./describe.js";
import { createEditors } from "./editor.js";
import { createFiles } from "./files.js";
import { earlierPrompts, followKeys } from "./keys.js";
import { asTyped, readOrder } from "./orders.js";
import { pickSession } from "./pass.js";

const MOST = 12, AGENTS = { claude: async () => { const claude = await import("./claude.js"); await claude.load(); return claude; }, codex: () => import("./codex.js"), fx: () => import("./fx.js") };

export async function createDesk({ cwd, agent = "claude", model, language, addition, args = [], open, theme, broadcast, onExit = () => {} }) {
  // The voice belongs to the theme that is on. A session is told at its start, and once more after the theme has changed. One that is reopened keeps its old system prompt, so it is told with the next message.
  let look = nameOf(theme), told = look;
  const voice = theme && { start(again) { told = again ? null : look; return voiceOf(look); }, news() { if (told === look) return null; told = look; return changed(look); } };
  const adapter = (await AGENTS[agent]()).connect({ cwd, model, language, addition, args, voice }), findFiles = createFiles(cwd), editors = createEditors(), keys = followKeys((bindings) => broadcast([{ type: "keys", bindings }]));

  let current, back = [], list = [], switching = false, leaving = false, closed = false, reading = 0;

  const start = (options = {}) => {
    let session; // still empty while createSession sends its first events
    session = adapter.start({
      ...options,
      // Until it is the open one, a session keeps quiet.
      broadcast: (events) => { if (session !== current) return; if (leaving) back.push(...events.filter((e) => e.unsent !== undefined)); else broadcast(events); }, // words that never arrived are not dropped with the rest
      onTurnEnd: () => session === current && refresh(),
      onReset: () => { if (session === current) { broadcast(snapshot()); refresh(); } },
    });
    return session;
  };
  const sessions = () => ({ type: "sessions", list: list.map((x) => ({ ...x, current: x.id === current.id })) });
  const snapshot = () => [...current.snapshot(), sessions(), ...(keys.blocks.length ? [{ type: "keys", bindings: keys.blocks }] : [])];
  const notice = (level, text, more) => broadcast([{ type: "notice", level, text, ...more }]);

  const refresh = async () => {
    const turn = ++reading;
    try {
      const found = await adapter.list();
      if (closed || turn !== reading) return;
      list = found.slice(0, MOST).map(({ id, title, at, branch }) => ({ id, title: oneLine(title, 80), at, ...(branch && { branch }) }));
      broadcast([sessions()]);
    } catch { /* the list stays as it was */ }
  };

  const change = async (confirm, sure, prepare) => {
    if (switching) return notice("info", "Another session is already being opened.");
    const blocked = () => {
      if (!current.busy || sure === true) return false;
      notice("warn", `This would stop ${current.busy}. Choose it again to go ahead.`, { confirm });
      return true;
    };
    if (blocked()) return;
    switching = true;
    let next;
    try {
      await current.ready; // only then are the model and mode of the launch known
      const { options, text } = await prepare();
      next = start({ ...current.launch, ...options });
      const ready = await Promise.race([next.ready, new Promise((resolve) => setTimeout(resolve, 30_000, "late"))]);
      if (ready !== true) throw new Error(ready === "late" ? "It did not answer in time." : next.problem);
      // The agent can start working by itself while the other session opens.
      if (closed || blocked()) return void (await next.finish());
      leaving = true;
      await current.finish();
      if (closed) return void next.close();
      current = next; leaving = false;
      broadcast([...snapshot(), ...back.splice(0)]);
      if (text) notice("info", text);
      refresh();
    } catch (error) {
      next?.close();
      if (!closed) notice("error", `Could not open that session. ${oneLine(error.message, 300)}`);
    } finally { switching = leaving = false; if (back.length) broadcast(back.splice(0)); }
  };

  const actions = {
    resume({ id, sure }) {
      if (!list.some((x) => x.id === id)) return notice("error", "That session is not in this folder's list.");
      if (id === current.id) return notice("info", "That session is already open.");
      return change({ act: "resume", id }, sure, () => adapter.reopen(id));
    },
    fresh({ sure }) { return change({ act: "fresh" }, sure, async () => ({ options: {} })); },
  };

  // The first one is new, or an earlier one that was asked for at the start. Codex and fx can only be asked for those by a session that is open.
  const first = []; if (!open || agent !== "claude") current = start();
  if (open) try {
    if (current && (await current.ready) !== true) throw new Error(current.problem ?? "The agent did not start.");
    const found = await adapter.list(1000), meant = open.choose ? await open.choose(found.map((x) => ({ ...x, title: oneLine(x.title, 80) }))) : pickSession(found, open), { options, text } = await adapter.reopen(meant.id), next = start({ ...current?.launch, ...options, ...(open.fork && { fork: true }) });
    if (current) { if ((await next.ready) !== true) { next.close(); throw new Error(next.problem ?? "That session could not be opened."); } await current.finish(); }
    current = next; if (text) first.push({ type: "notice", level: "info", text });
  } catch (error) { closed = true; keys.close(); editors.close(); current?.close(); throw error; }
  refresh();
  return {
    snapshot: () => [...snapshot(), ...first.splice(0)], refresh,
    act(name, payload, reply) {
      if (name === "files") return void findFiles(payload.query).then((found) => reply([{ type: "files", query: String(payload.query ?? ""), list: found }]), () => {});
      if (name === "history") return void (agent === "claude" ? earlierPrompts(cwd) : Promise.resolve([])).then((found) => reply([{ type: "history", list: found }]), () => {});
      if (name === "editor") { const back = (e) => reply([{ type: "editor", page: payload.page, ...e }]); return editors.edit(payload.text, { view: payload.view === true, onSave: (text) => back({ text }), onProblem: (note) => back({ note }) }); }
      // All of the request on screen, when it is too long to be shown there: as a private file in the editor, for reading only.
      if (name === "full") { const text = current.full(payload.id), say = (note) => reply([{ type: "notice", level: "info", text: note }]); return text === null ? say("That request is not open any more.") : editors.edit(text, { view: "request.txt", most: Infinity, onProblem: say }); }
      if (name === "look") { look = nameOf(payload.theme) ?? look; return; }
      if (name === "visit") return void reply(current.story?.(payload.id) ?? []);
      if (name === "exit") return void current.finish().finally(onExit);
      if (Object.hasOwn(actions, name)) return void actions[name](payload);
      // What is sent now would go to a session that is about to close.
      if ((switching || leaving) && (name === "order" || name === "now") && (payload.text || payload.images?.length)) return reply([{ type: "notice", level: "warn", text: "Another session is opening. Send your message again in a moment.", unsent: asTyped(payload) }]);
      if (leaving) return;
      if (name !== "order" && name !== "now") return current.act(name, payload);
      const { problem, order } = readOrder(payload);
      if (problem) reply([{ type: "notice", level: "error", text: `${problem} Nothing was sent.`, ...(typeof payload.text === "string" && { unsent: asTyped(payload) }) }]);
      else if (order || name === "now") current.act(name, order);
    },
    close() { closed = true; keys.close(); editors.close(); current.close(); },
  };
}
