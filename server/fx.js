// Runs fx (https://fx.sh) through `fx acp` and tells its story as the core events that src/core.js documents.
// fx keeps the person's own sign-in, settings, skills and MCP servers. This file never starts it in a looser mode than they asked for, and never approves a request by itself.
//
// Two channels come out of fx acp:
//   session/update, session/request_permission    the Agent Client Protocol, https://agentclientprotocol.com
//   libfx/hook                                    fx's own, asked for with _meta.fx.hooks. Only here stands what a subagent does, and the whole output of a tool
import { randomUUID } from "node:crypto";
import { existsSync, realpathSync } from "node:fs";
import { resolve as resolvePath } from "node:path";
import { lastLine, oneLine, outputNote, proposedDiff, proposedLines, resultText, shortPath, toolDetail } from "./describe.js";
import { earlierCodex } from "./earlier.js";
import { run } from "./find.js";
import { formFields, safeLink } from "./forms.js";
import { theirs } from "./path.js";
import { partsOf } from "./request.js";
import { createRpc } from "./rpc.js";
import { createStage, within } from "./stage.js";
import { exact, inOneLine } from "./visible.js";

const MOST = 100, HELD = 60; // ms that a finished call waits for the whole of its output
const real = (path) => { try { return realpathSync(path); } catch { return path; } };
const parse = (text) => { try { const v = JSON.parse(text); return v && typeof v === "object" ? v : null; } catch { return null; } };
const cycle = (list, now) => list[(list.indexOf(now) + 1) % list.length];

// ------------------------------------------------------------------ arguments
// `fx acp` itself knows only these. The others, such as --add-dir, belong to fx and stand before "acp".
const OF_ACP = { "--permission-mode": 1, "--provider": 1, "--model": 1, "--effort": 1, "--log-file": 1, "--ask": 0, "--auto": 0, "--full-access": 0, "--yolo": 0, "--fast": 0, "--no-fast": 0, "--ultrafast": 0, "--no-ultrafast": 0 };
export const splitArgs = (args) => {
  const before = [], behind = [];
  for (let i = 0; i < args.length; i++) {
    const name = args[i].replace(/=.*$/s, "");
    if (!Object.hasOwn(OF_ACP, name)) { before.push(args[i]); continue; }
    behind.push(args[i]); if (OF_ACP[name] && name === args[i] && i + 1 < args.length) behind.push(args[++i]);
  }
  return { before, behind };
};

// ------------------------------------------------------------------ a tool call in words
const WEB = new Set(["web_fetch", "web_search"]), DOING = { read_file: "Reading", glob_files: "Matching", grep_files: "Searching", edit_file: "Editing", write_file: "Writing", shell: "Running", web_fetch: "Fetching", web_search: "Searching the web for" }; // fx's own words
const nameOf = (name, mcp) => (mcp?.server ? `${mcp.server}: ${mcp.tool}` : name);
const detailOf = (name, input, cwd, shells) => {
  switch (name) {
    case "read_file": case "edit_file": case "write_file": return shortPath(input.path, cwd);
    case "shell": {
      const which = shells?.get(input.session_id) ?? input.session_id ?? "";
      return input.action === "interact" ? (input.chars ? `types ${JSON.stringify(input.chars)} into ${which}` : `waits for ${which}`) : input.action === "stop" ? `stops ${which}` : input.command ?? "";
    }
    case "subagent": return oneLine([input.action, input.agent ?? input.agents?.join?.(", ")].filter(Boolean).join(" "), 200);
    case "toolbox": return oneLine(input.run ?? input.open ?? (input.search ? `search ${input.search}` : input.server ?? ""), 200);
    default: return toolDetail(input, cwd);
  }
};
const startOf = (name, input, cwd, { mcp, shells } = {}) => {
  const detail = mcp ? toolDetail(input.arguments ?? input, cwd) : detailOf(name, input, cwd, shells);
  if (WEB.has(name)) return { type: "scry", name, query: oneLine(input.url ?? input.query ?? "", 300) };
  return { type: "tool", name: nameOf(name, mcp), detail, ...(name === "toolbox" && input.open && input.kind === "skill" && { kind: "skill" }) };
};
const said = (text) => { const m = /^\[(?:grep|glob)\] (\d+) match(?:es)?/.exec(text); return m && `${m[1]} ${m[1] === "1" ? "match" : "matches"}`; };
// A finished call as events, for the live session and for a saved one. `text` is what fx gave to its model: for a command JSON around the output.
const endOf = (name, input, { ok, text, result }, cwd, tag, mcp) => {
  const as = nameOf(name, mcp), refused = ok ? null : parse(text)?.error;
  if (refused?.type === "tool_permission_denied") return refused.reason === "user_denied" ? [{ type: "tool.end", ...tag, name: as, stopped: true }] : [{ type: "denied", ...tag, name: as, detail: oneLine(startOf(name, input, cwd, { mcp }).detail ?? "", 200), reason: oneLine(refused.message, 300) }];
  if (!ok && /^Cancelled\.?$/.test(text.trim())) return [{ type: "tool.end", ...tag, name: as, stopped: true }];
  if (name === "shell") {
    const r = parse(text), code = result?.exit_code ?? r?.exit_code, plain = r && "output_delta" in r ? String(r.output_delta ?? "") : text, out = resultText("Shell", plain);
    if (r?.state === "running") return [{ type: "tool.end", ...tag, name: as, note: "still running", ...(out && { out }) }];
    if (ok) return [{ type: "tool.end", ...tag, name: as, ...(out && { out }), ...(outputNote(plain) && { note: outputNote(plain) }) }];
    if ((result?.signal ?? null) !== null && !result.timed_out) return [{ type: "tool.end", ...tag, name: as, stopped: true }];
    return [{ type: "tool.error", ...tag, name: as, ...(out && { out }), detail: oneLine(result?.timed_out ? "It took too long." : Number.isInteger(code) ? `exit ${code}: ${lastLine(plain)}` : lastLine(plain), 200) }];
  }
  if (!ok) return [{ type: "tool.error", ...tag, name: as, detail: oneLine(refused?.message ?? text.replace(/^\w+ failed: /, ""), 200), ...(text.includes("\n") && { out: resultText("", text) }) }];
  if (name === "edit_file" || name === "write_file") {
    if (/^No changes\b/.test(text)) return [{ type: "tool.end", ...tag, name: as, note: "no changes" }];
    return [{ type: "diff", ...tag, file: shortPath(input.path, cwd), ...proposedDiff(name === "edit_file" ? "Edit" : "Write", input) }];
  }
  if (name === "read_file") { const n = (text.match(/^\d+\t/gm) ?? []).length; return [{ type: "tool.end", ...tag, name: as, ...(n && { note: `${n} line${n === 1 ? "" : "s"}` }) }]; }
  const out = resultText("", text), note = said(text);
  return [{ type: "tool.end", ...tag, name: as, ...(note && { note }), ...(out && { out }) }];
};

// ------------------------------------------------------------------ a saved session, from `fx session <id> --json`
const FROM_AGENTS = /^(?:Subagent (?:report|message)|Message from) /; // fx hands these on as if a person had written them
const reportOf = (text) => { const at = text.indexOf("{"); return at < 0 ? null : parse(text.slice(at)); };
export const retell = (history, cwd) => {
  const events = [], line = (text, final) => { if (text?.trim()) events.push({ type: "text", id: randomUUID(), text, final }); };
  for (const { user, assistant, execution } of history ?? []) {
    const words = (user?.text ?? "").replace(/\s*\[Image #\d+\]/g, ""), images = user?.images?.length ?? 0;
    if ((words.trim() || images) && !FROM_AGENTS.test(words)) events.push({ type: "prompt", id: randomUUID(), text: words, ...(images && { images }) });
    for (const step of execution?.tool_steps ?? []) {
      line(step.assistant, false);
      for (const call of step.tool_calls ?? []) {
        const input = parse(call.arguments_json) ?? {}, back = step.tool_results?.find((r) => r.tool_call_id === call.id), id = `${call.id} ${events.length}`;
        if (call.name === "ask_user_question") continue;
        events.push({ ...startOf(call.name, input, cwd), id, done: true });
        if (back) events.push(...endOf(call.name, input, { ok: back.status === "success", text: String(back.output ?? back.preview ?? "") }, cwd, { id }));
      }
    }
    line(assistant, true);
  }
  return events;
};
const latestOf = (events) => (events.length <= MOST ? events : [{ type: "text", id: "left-out", from: "app", text: `${events.length - MOST} older entries of this session are not shown here.`, final: true }, ...events.slice(-MOST)]);
const cli = async (cwd, ...args) => { const { stdout } = await run("fx", args, { cwd, env: theirs(), timeout: 20_000, maxBuffer: 256 * 1024 * 1024 }), told = parse(stdout); if (!told) throw new Error("fx gave no answer that can be read."); return told; };

function createSession({ cwd, model, language, addition, args = [], voice, given, broadcast, resume, fork, mode, effort, fast, history, trip, onTurnEnd: ended = () => {} }) {
  const stage = createStage({ cwd, agent: "fx", broadcast, history, trip });
  const { s, emit, notice, say, wait, withdraw, rate, readBranch, loadout } = stage;
  const calls = new Map(); // running calls of the main agent: call id -> {name, input, mcp}
  const asked = new Map(); // fx's open requests: request id -> AbortController
  const steers = new Set(); // messages sent into the running turn that fx has not read yet
  const helpers = new Map(); // subagents: session id -> {name, call, steps, last, over}
  const sent = new Map(); // calls that gave a subagent its work: call id -> {name, message, child}
  const shells = new Map(); // commands that were still running when fx went on: fx's shell id -> command
  const links = new Map(); // links on screen: fx's id for one -> AbortController
  let id = "", problem = "", rpc = null, later = [], turn = null, block = null, held = null, options = [], pending = {}, launch = {}, hooked = false, leaving = false, live = false, moving = false, prompted = !!resume, sure = 0, lastUser = "", failed = "";

  const attempt = async (what, fn) => { try { return await fn(); } catch (error) { if (!stage.closed) notice("warn", `${what}: ${oneLine(error.message, 300)}`); } };
  const release = (final) => { if (held) { const e = held; held = null; emit({ type: "text", ...e, final }); } };
  const closeBlock = () => { if (block?.text.trim()) { release(false); held = { id: block.id, text: block.text }; } block = null; };
  const think = (on) => { if (s().thinking !== on) emit({ type: "thinking", on }); };

  // ------------------------------------------------------------------ settings, as fx offers them
  const option = (name) => options.find((o) => o.id === name), labelOf = (o, value) => o?.options?.find((x) => x.value === value)?.name ?? value;
  const show = (list) => {
    if (list) options = list;
    const m = option("model"), e = option("effort"), now = (name) => (name in pending ? pending[name] : option(name)?.currentValue), chosen = option("mode")?.currentValue;
    loadout({ modelId: now("model") ?? "", model: labelOf(m, now("model")) ?? "", effort: e ? now("effort") : "none", mode: chosen ?? "ask", haste: now("fast") === "true" });
    const next = {
      type: "choices", modes: ["ask", "auto", ...(chosen === "full-access" || launch.free ? ["full-access"] : [])], haste: !!option("fast"),
      models: (m?.options ?? []).map((x) => ({ value: x.value, label: x.name ?? x.value, name: x.name ?? x.value })), efforts: e?.options?.map((x) => x.value) ?? [],
      commands: [{ name: "compact", description: "Compact the conversation" }, { name: "rename", description: "Give this session a name" }],
    };
    if (JSON.stringify({ type: "choices", ...s().choices }) !== JSON.stringify(next)) emit(next);
    launch = { ...launch, mode: launch.mode, model: now("model"), effort: now("effort"), fast: now("fast") === "true" };
  };
  // fx changes a setting only between two turns, and keeps it with this session alone.
  const apply = async () => {
    for (const [configId, value] of Object.entries(pending)) {
      delete pending[configId];
      try { show((await rpc.ask("session/set_config_option", { sessionId: id, configId, value })).configOptions); } catch (error) { show(); notice("warn", `fx did not take the ${configId} ${value}: ${oneLine(error.message, 300)}`); }
    }
  };
  const set = async (configId, value) => { pending[configId] = value; show(); if (!turn && !moving && !s().resting) { moving = true; try { await apply(); } finally { moving = false; next(); } } };

  // ------------------------------------------------------------------ messages in
  const contentOf = ({ text, images }) => [...(text.trim() ? [{ type: "text", text }] : []), ...images.map(({ media, data }) => ({ type: "image", mimeType: media, data }))];
  const beginShell = async (order) => {
    const mine = (turn = { shell: stage.shell(order) }), note = await mine.shell.done;
    if (turn !== mine || !note) return;
    turn = null; begin({ text: note, images: [], quiet: true });
  };
  const stopShell = () => {
    const { shell } = turn; turn = null; shell.stop();
    emit({ type: "interrupt", keep: [] });
    if (s().quest) emit({ type: "quest.end", ok: false });
    emit({ type: "turn.end", ok: false, reason: "interrupted" });
    ended(); next();
  };
  const begin = async (order) => {
    if (order.shell) return void beginShell(order);
    const mine = (turn = { order }), uuid = randomUUID();
    failed = "";
    if (!order.quiet) stage.tell(uuid, order);
    if (Object.keys(pending).length) await apply();
    if (mine.stopped || turn !== mine) return onTurnEnd(mine, { stopReason: "cancelled" });
    prompted = true; mine.sent = true;
    rpc.ask("session/prompt", { sessionId: id, prompt: contentOf(order) }).then((r) => onTurnEnd(mine, r), (error) => onTurnEnd(mine, { error }));
  };
  const next = () => { if (!turn && !leaving && !moving && !s().resting && !steers.size && later.length) begin(later.shift()); };
  // fx reads a message sent during a turn at its next step, and says so with a user_message_chunk.
  const steer = async (order) => {
    const mine = { order };
    steers.add(mine); emit({ type: "queue", text: order.text });
    const how = await rpc.ask("session/prompt", { sessionId: id, prompt: contentOf(order), _meta: { fx: { steer: true } } }).catch((error) => ({ error })); // an error: the turn was over, or it cannot be steered
    if (stage.closed) return;
    if (turn === mine) return onTurnEnd(mine, how); // it came too late for that turn and became one of its own
    if (!steers.delete(mine)) return;
    if (how._meta?.fx?.steering === "absorbed") stage.tell(randomUUID(), order); else later.unshift(order);
    next();
  };
  const taken = (text) => { const mine = [...steers].find((x) => x.order.text === text) ?? [...steers][0]; if (!mine) return; steers.delete(mine); closeBlock(); release(false); stage.tell(randomUUID(), mine.order); };
  const compact = () => {
    const mine = (turn = { compacting: true, sent: true });
    emit({ type: "rest.start", ...(s().tokens && { before: s().tokens }) });
    rpc.ask("session/prompt", { sessionId: id, prompt: [{ type: "text", text: "/compact" }] }).then((r) => onTurnEnd(mine, r), (error) => onTurnEnd(mine, { error }));
  };

  // ------------------------------------------------------------------ questions
  const pathOf = (path) => exact(inOneLine(shortPath(path, cwd)));
  const helperOf = (toolCallId) => { const name = /^subagent:(.+?):/.exec(toolCallId ?? "")?.[1]; return name && [...helpers].findLast(([, h]) => h.name === name)?.[0]; };
  // What a request of fx says it will do. Every argument that is not shown in another form is named.
  const askOf = ({ name, title, rawInput }, mcp) => {
    const input = rawInput && typeof rawInput === "object" ? rawInput : {}, rest = (...known) => Object.entries(input).filter(([k, v]) => !known.includes(k) && v !== null && v !== undefined).map(([k, v]) => `${exact(k)}: ${exact(JSON.stringify(v))}`);
    const at = input.cwd && real(resolvePath(cwd, input.cwd)) !== real(cwd) && `Runs in ${pathOf(resolvePath(cwd, input.cwd))}.`;
    if (name === "shell" && input.action === "run") return { tool: "shell", ...partsOf({ detail: exact(input.command ?? "") || "Run a command", flags: [!input.command && "fx did not say which command.", at, input.tty && "Runs in a terminal of its own.", input.reload && "Reads your shell's startup files first.", ...rest("action", "command", "cwd", "tty", "reload", "yield_time_ms", "timeout_ms")] }), always: "allow exactly this command for this session" };
    if (name === "shell") { const which = shells.get(input.session_id) ?? input.session_id ?? "a command"; return { tool: "shell", ...partsOf({ detail: input.action === "stop" ? `Stop ${exact(which)}` : input.chars ? `Type ${exact(JSON.stringify(input.chars))} into ${exact(which)}` : `Wait for ${exact(which)}`, flags: ["It is already running.", input.force && "Kills it at once.", ...rest("action", "session_id", "chars", "force", "yield_time_ms")] }), always: "allow exactly this for this session" }; }
    if ((name === "edit_file" || name === "write_file") && typeof input.path === "string") {
      const edit = name === "edit_file", lines = proposedLines(edit ? "Edit" : "Write", input) ?? [], there = existsSync(resolvePath(cwd, input.path));
      return { tool: name, ...partsOf({ detail: pathOf(resolvePath(cwd, input.path)), lines, flags: [!edit && (there ? "Replaces the whole file." : "A new file."), !lines.length && (edit ? "No text is given." : "The file will be empty."), ...rest("path", "old_string", "new_string", "content")] }), always: "allow fx to read, search and change every file in this folder for this session" };
    }
    const inner = mcp ? input.arguments ?? input : input, one = exact(oneLine(detailOf(name, input, cwd) || title || "", 300));
    return { tool: exact(nameOf(name ?? "tool", mcp)), ...partsOf({ detail: mcp ? exact(oneLine(nameOf(name, mcp), 300)) : one, ...(Object.keys(inner).length && { input: inner }) }), always: `allow ${mcp ? exact(nameOf(name, mcp)) : "this"} for this session` };
  };
  const answers = {
    async "session/request_permission"(p, signal) {
      const t = p.toolCall ?? {}, list = p.options ?? [], kindIs = (kind) => (kind ? list.find((o) => o.kind === kind) : undefined), chose = (o) => ({ outcome: o ? { outcome: "selected", optionId: o.optionId } : { outcome: "cancelled" } }), why = oneLine((t.content ?? []).map((c) => c.content?.text ?? "").join(" "), 600);
      // A question of fx itself, not a tool call: its own words are the answers.
      if (!t.name || /^fx-/.test(t.toolCallId ?? "")) {
        const reply = await wait({ type: "ask", id: randomUUID(), question: [t.title, why].filter(Boolean).join("\n") || "fx asks", header: "fx", options: list.map((o) => o.name), details: list.map(() => ""), multi: false, number: 1, of: 1 }, signal);
        if (reply?.text) actions.order({ text: reply.text, images: [] });
        return chose(list[reply?.index]);
      }
      const by = helperOf(t.toolCallId), mcp = t._meta?.fx?.toolCall?.mcp ?? calls.get(t.toolCallId)?.mcp, { always, ...e } = askOf(t, mcp);
      const reply = await wait({ type: "gate.ask", id: randomUUID(), ...(why && { reason: why }), ...(by && { by }), ...e, ...(kindIs("allow_always") && { always }) }, signal);
      if (reply?.comment) actions.order({ text: reply.comment, images: [] });
      return chose(kindIs({ allow: "allow_once", always: kindIs("allow_always") ? "allow_always" : "allow_once", deny: "reject_once" }[reply?.choice]));
    },
    async "elicitation/create"(p, signal) {
      const call = calls.get(p.toolCallId), server = call?.mcp?.server ?? p._meta?.fx?.server ?? "fx", reply = (action, content) => ({ action, ...(content && { content }) });
      if (p.mode === "url") {
        const url = safeLink(p.url);
        if (!url) { notice("warn", `${server} asked to open something that is not a web page. It was refused.`); return reply("decline"); }
        const control = new AbortController(), drop = () => control.abort(); signal.addEventListener("abort", drop, { once: true }); if (p.elicitationId) links.set(p.elicitationId, control);
        const answer = await wait({ type: "link", id: randomUUID(), server, message: p.message, url }, control.signal);
        links.delete(p.elicitationId);
        return reply(answer ? (answer.ok ? "accept" : "decline") : signal.aborted ? "cancel" : "accept"); // taken back because it is done
      }
      const fields = formFields(p.requestedSchema);
      // The agent's own questions: shown one by one, like those of the others. fx takes only the answers that it named, so own words go along as a message.
      if ((call?.name === "ask_user_question" || /^fx asks/.test(p.message ?? "")) && fields.every((f) => f.type === "choice")) {
        const given = {}, own = [];
        for (let i = 0; i < fields.length; i++) {
          const f = fields[i], about = call?.input.questions?.[i], list = f.options.filter((o) => o.value !== "Other" || about?.options?.some((x) => x.label === "Other"));
          const said = await wait({ type: "ask", id: randomUUID(), question: about?.question ?? f.label, header: "", options: list.map((o) => o.label), details: list.map((o) => about?.options?.find((x) => x.label === o.value)?.description ?? ""), multi: false, number: i + 1, of: fields.length }, signal);
          if (!said) return reply("cancel");
          if (said.back) { i -= 2; continue; }
          own[i] = said.text && `About "${oneLine(about?.question ?? f.label, 200)}": ${said.text}`;
          given[f.name] = said.text ? "Other" : list[said.index].value;
        }
        const words = own.filter(Boolean).join("\n"); if (words) actions.order({ text: words, images: [] });
        return reply("accept", given);
      }
      const answer = await wait({ type: "form", id: randomUUID(), server, message: p.message, fields }, signal);
      return !answer ? reply("cancel") : answer.ok ? reply("accept", answer.values) : reply("decline");
    },
  };
  const onRequest = async (link, { id: request, method, params }) => {
    if (!Object.hasOwn(answers, method)) return link.refuse(request, "worst-harness does not support this request.");
    const control = new AbortController(), key = String(request);
    asked.set(key, control);
    if (leaving) control.abort();
    let result = null;
    try { result = await answers[method](params, control.signal); } catch (error) { notice("warn", `fx asked something that could not be shown: ${error.message}`); }
    if (!asked.delete(key)) return; // fx has taken it back
    if (result) link.reply(request, result); else link.refuse(request, "It could not be shown to the user.");
  };

  // ------------------------------------------------------------------ subagents
  // fx starts one when the agent sends it a message. Its steps come as hooks of a session of its own, and its report as the result of that same call.
  const startHelper = (child, call) => {
    const order = sent.get(call), h = helpers.get(child) ?? { steps: 0 }, name = order?.name || h.name || "subagent";
    if (order) order.child = child;
    helpers.set(child, { ...h, name, call, last: "", over: null });
    if (!s().minions.has(child)) emit({ type: "minion.start", id: child, name, task: oneLine(order?.message ?? "", 160), ...(order?.message && { prompt: order.message }) });
  };
  const endHelper = (child, ok, result) => {
    const h = helpers.get(child); if (!h || !s().minions.has(child)) return;
    h.over = "ended"; emit({ type: "minion.end", id: child, ok, result: `${result || h.last || (ok ? "Done" : "Stopped")}`.trim().slice(0, 20_000) });
  };
  const onReport = (call, text) => {
    const told = reportOf(text), child = sent.get(call)?.child ?? told?.child_id; if (!child) return;
    const ok = told ? told.outcome === "completed" : true; endHelper(child, ok, typeof told?.output === "string" ? told.output : ok ? "" : told?.outcome);
  };
  const onHelper = (child, type, d, p) => {
    const h = helpers.get(child); if (!h || !s().minions.has(child)) return;
    const c = d.call, key = c && `${child} ${c.callId}`, doing = (text) => emit({ type: "minion.update", id: child, doing: oneLine(text, 120), steps: h.steps });
    if (type === "turn.start") h.over = null;
    else if (type === "model.start" && d.purpose === "agent" && d.model && d.model !== h.model) { h.model = d.model; const label = labelOf(option("model"), d.model); emit({ type: "minion.update", id: child, model: label, modelId: d.model }); }
    else if (type === "model.end" && d.output?.trim()) { h.last = d.output; emit({ type: "minion.text", id: child, key: `${p.turnId} ${d.modelCallId}`, text: d.output }); }
    if (type === "model.end" && d.usage) emit({ type: "minion.update", id: child, tokens: (d.usage.inputTokens ?? 0) + (d.usage.outputTokens ?? 0) });
    if (type === "tool.start") { const input = parse(c.argumentsJson) ?? {}, e = startOf(c.name, input, cwd); h.steps++; emit({ ...e, id: key, by: child }); doing(`${DOING[c.name] ?? c.name} ${e.detail ?? e.query ?? ""}`); }
    else if (type === "tool.result") for (const e of endOf(c.name, parse(c.argumentsJson) ?? {}, { ok: d.status === "success", text: d.output ?? "" }, cwd, { id: key, by: child })) emit(e);
    else if (type === "wait.start" && d.kind === "approval") doing(`Needs your approval: ${String(d.prompt ?? "").replace(/^shell\.run /, "")}`);
    else if (type === "turn.end") {
      h.over = d.outcome ?? "completed";
      if (h.over === "interrupted") endHelper(child, false, "Stopped"); else if (!turn) endHelper(child, h.over === "completed"); else doing("Reporting"); // the report itself comes a moment later
    }
  };

  // ------------------------------------------------------------------ messages out
  const settle = (key) => {
    const c = calls.get(key); if (!c?.done) return;
    clearTimeout(c.timer); calls.delete(key);
    const shell = c.name === "shell" && parse(c.full);
    if (shell?.session_id && shell.state === "running" && c.input.command) shells.set(shell.session_id, c.input.command); else if (shell?.session_id && shell.state !== "running") shells.delete(shell.session_id);
    if (c.hidden) { if (!c.done.ok && c.name === "subagent") { emit({ ...startOf(c.name, c.input, cwd), id: key }); } else return; }
    for (const e of endOf(c.name, c.input, { ok: c.done.ok, text: c.full ?? c.done.text, result: c.done.result }, cwd, { id: key }, c.mcp)) emit(e);
    if (c.name === "shell") readBranch();
  };
  const onUpdate = (u) => {
    const key = u.toolCallId, words = (u.content?.map?.((c) => c.content?.text ?? "") ?? []).join("");
    if (/^subagent:/.test(key ?? "")) return; // the request of a subagent, as a call of its own; its hooks tell it better
    switch (u.sessionUpdate) {
      case "agent_message_chunk":
        if (turn?.stopped || u.content?.type !== "text") return;
        think(false);
        if (block?.id !== u.messageId) { closeBlock(); block = { id: u.messageId ?? randomUUID(), text: "", sent: 0 }; }
        block.text += u.content.text; rate.text(u.content.text.length);
        if (Date.now() - block.sent > 60) { block.sent = Date.now(); emit({ type: "text.stream", id: block.id, text: block.text }); }
        return;
      case "agent_thought_chunk": if (!turn?.stopped) { closeBlock(); release(false); think(true); } return;
      case "user_message_chunk": if (u._meta?.fx?.steering && u.messageId !== lastUser) { lastUser = u.messageId; taken(u.content?.text); } return;
      case "tool_call": {
        if (turn?.stopped) return;
        think(false); closeBlock(); release(false);
        const mcp = u._meta?.fx?.toolCall?.mcp, input = u.rawInput && typeof u.rawInput === "object" ? u.rawInput : {}, message = u.name === "subagent" && input.action === "message";
        // A message to a subagent shows as the subagent, and a question as the question.
        calls.set(key, { name: u.name ?? u.title ?? "tool", input, mcp, hidden: message || u.name === "ask_user_question" });
        if (message) sent.set(key, { ...sent.get(key), name: input.agent, message: input.message });
        if (!calls.get(key).hidden) emit({ ...startOf(u.name ?? u.title ?? "tool", input, cwd, { mcp, shells }), id: key });
        return;
      }
      case "tool_call_update": {
        const c = calls.get(key);
        if (u.status === "completed" && sent.has(key) && /^Subagent report\b/.test(words)) return onReport(key, words);
        if (!c) return;
        if (u.status === "completed" || u.status === "failed") {
          if (!hooked && u.status === "completed" && sent.has(key)) startHelper(`agent ${c.input.agent}`, key);
          c.done = { ok: u.status === "completed", text: words, result: u.command_result };
          if (c.full !== undefined || !hooked) settle(key); else c.timer = setTimeout(settle, HELD, key);
        } else if (words && !u.status && !c.hidden) {
          const line = lastLine(words, 120);
          if (line && Date.now() - (c.shown ?? 0) > 400) { c.shown = Date.now(); c.since ??= Date.now(); emit({ type: "tool.progress", id: key, line, seconds: Math.round((Date.now() - c.since) / 1000) }); }
        }
        return;
      }
      case "usage_update": if (u.size) emit({ type: "usage", health: Math.max(0, 1 - u.used / u.size), tokens: u.used, window: u.size }); return;
      case "config_option_update": return show(u.configOptions);
      case "notice": return notice({ warning: "warn", error: "error" }[u.severity] ?? "info", [u.title, u.message].filter(Boolean).join(" "));
      case "session_info_update": {
        const r = u._meta?.fx?.modelResponseRecovery;
        if (r && (s().retry?.attempt !== r.attempt || s().retry?.reason !== r.message)) emit({ type: "retry", attempt: r.attempt ?? 1, of: null, wait: Number(/in (\d+)s/.exec(r.message ?? "")?.[1]) || null, reason: oneLine((r.message ?? "The model did not answer").replace(/ · retrying.*$/, ""), 160) });
      }
    }
  };
  const onHook = (p) => {
    const { type, data: d = {}, sessionId: from } = p;
    if (type === "tool.start" && d.call?.name === "subagent") { const input = parse(d.call.argumentsJson); if (input?.action === "message") sent.set(d.call.callId, { ...sent.get(d.call.callId), name: input.agent, message: input.message }); }
    if (type === "delegation") {
      if (d.phase === "dispatched") return startHelper(d.childSessionId, d.callId);
      if (d.phase === "completed" || d.phase === "failed" || d.phase === "cancelled") endHelper(d.childSessionId, d.phase === "completed", d.phase === "cancelled" ? "Stopped" : "");
      return;
    }
    if (from !== id) return onHelper(from, type, d, p);
    if (type === "turn.start" && !turn && steers.size) { const mine = [...steers][0]; steers.delete(mine); turn = mine; mine.sent = true; stage.tell(randomUUID(), mine.order); }
    else if (type === "turn.end") { failed = d.outcome === "failed" ? d.error || "failed" : ""; if (!failed && s().minions.size) { closeBlock(); release(false); } } // it waits for its subagents now
    else if (type === "tool.result" && calls.has(d.call?.callId)) { calls.get(d.call.callId).full = d.output ?? ""; settle(d.call.callId); }
    else if (type === "model.start" && d.purpose === "compaction" && !s().resting) emit({ type: "rest.start", auto: true, ...(s().tokens && { before: s().tokens }) });
    else if (type === "model.end") { if (s().resting && !turn?.compacting) emit({ type: "rest.end", ok: !d.error }); if (d.usage?.outputTokens) rate.settle(d.usage.outputTokens - (d.usage.reasoningTokens ?? 0)); }
  };
  const onNotice = (method, p) => {
    if (stage.closed) return;
    // What a session offers may come in one piece with the answer that opens it, before anybody has read that answer.
    if (p.update?.sessionUpdate === "config_option_update") return void setImmediate(() => { if (!stage.closed && p.sessionId === id) onUpdate(p.update); });
    if (method === "session/update") { if (p.sessionId === id) onUpdate(p.update); }
    else if (method === "libfx/hook") onHook(p);
    else if (method === "$/cancel_request") { const key = String(p.requestId), control = asked.get(key); asked.delete(key); control?.abort(); }
    else if (method === "elicitation/complete") links.get(p.elicitationId)?.abort();
  };
  const onTurnEnd = (mine, { stopReason, error }) => {
    if (turn !== mine || stage.closed) return;
    const stopped = mine.stopped || stopReason === "cancelled", ok = stopReason === "end_turn" && !stopped, { compacting } = mine;
    think(false); for (const key of [...calls.keys()]) settle(key); calls.clear();
    // When the model cannot be reached, fx says why as if the agent had said it.
    let detail = error ? error.message : "";
    if (!ok && !stopped && !error) { if (failed && block?.text.trim()) { detail = block.text; block = null; if (s().stream) emit({ type: "text.stream", id: s().stream.id, text: "" }); } else detail = { refusal: "The model refused to answer this.", max_tokens: "The answer became too long for the model.", max_turn_requests: "fx reached the number of steps it may take in one turn." }[stopReason] ?? `fx stopped: ${stopReason}`; }
    closeBlock(); release(true);
    turn = null; rate.clear();
    if (s().resting) emit({ type: "rest.end", ok });
    if (s().quest) emit({ type: "quest.end", ok });
    detail = !ok && !stopped ? oneLine(detail, 400) : "";
    if (compacting && detail) notice("warn", detail); else if (!compacting) emit({ type: "turn.end", ok, reason: stopped ? "interrupted" : ok ? "done" : "error", ...(detail && { detail }) });
    // Those that are done have no more to say in this turn. The others go on by themselves, and stay to be seen.
    for (const [child, h] of helpers) if (h.over && h.over !== "ended") endHelper(child, h.over === "completed");
    readBranch(); ended();
    if (stopped && !mine.goesOn && s().minions.size) stopHelpers(); else next();
  };

  // session/cancel ends only the turn of the main agent. What its subagents do ends when the session is closed, and opened again it still knows everything that was said.
  const how = { cwd, mcpServers: [], _meta: { fx: { hooks: { captureContent: true } } } };
  const stopHelpers = async () => {
    const names = [...s().minions.values()].map((m) => m.name).join(", "), link = rpc; let shut = false;
    moving = true;
    try {
      await link.ask("session/close", { sessionId: id }); shut = true;
      for (const child of [...s().minions.keys()]) endHelper(child, false, "Stopped");
      show((await link.ask("session/resume", { sessionId: id, ...how })).configOptions); shells.clear();
      notice("info", "The session was opened again, so what you allowed for it is asked again.");
    } catch (error) {
      if (shut) { end(`fx did not open the session again after it was stopped: ${oneLine(error.message, 300)}`); link.close(); } else notice("warn", `Still at work: ${names}. fx did not stop them: ${oneLine(error.message, 200)}`);
    } finally { moving = false; }
    next();
  };

  const end = (detail) => {
    if (stage.closed) return;
    problem ||= detail; turn = null;
    for (const c of calls.values()) clearTimeout(c.timer);
    const unread = [...[...steers].map((x) => x.order), ...later]; steers.clear(); later = [];
    stage.end(detail, unread);
  };

  // ------------------------------------------------------------------ what the person can do
  // fx saves a mode that is changed over ACP as the person's own setting, for every session to come. As an argument it holds for this process alone, so fx is started once more with it.
  const change = async (to) => {
    const before = option("mode")?.currentValue;
    moving = true;
    try {
      const old = rpc; rpc = null; withdraw(); await within(2000, old.ask("session/close", { sessionId: id })); await old.close(); // closed first, so that no subagent reports to the session later
      launch.mode = to; await dial(prompted ? id : null);
      notice("info", `fx works in the mode ${to} now. Your saved setting stays as it is. What you allowed for this session is asked again.`);
    } catch (error) { launch.mode = before; end(`fx did not come back after the change of its mode: ${oneLine(error.message, 300)}`); } finally { moving = false; }
    next();
  };
  const actions = {
    ...stage.actions,
    order(order) {
      const text = order.text.trim();
      if (order.shell && (turn || moving || s().resting || later.length)) { later.push(order); return emit({ type: "queue", text: `! ${order.text}` }); }
      if (text === "/compact") return actions.rest();
      if (/^\/goal\b/.test(text)) return notice("info", "fx has no goals. Say in your message what should be true at the end.");
      if (!turn && !moving && !s().resting && !later.length && !steers.size) return begin(order);
      if (turn && turn.sent && !turn.stopped && !turn.compacting && !order.later && !order.images.length && !text.startsWith("/")) return steer(order); // only words can be sent into a turn
      later.push(order);
      emit({ type: "queue", text: order.text });
    },
    async now(order) {
      const busy = !!turn; if (order) actions.order(order);
      if (busy && !turn?.shell && (steers.size || later.length)) await actions.interrupt({ goesOn: true }); // the subagents are not what was meant
    },
    async recall({ page, text }) {
      if (typeof text === "string") { // only this one
        const at = later.findIndex((o) => (o.shell ? `! ${o.text}` : o.text) === text), one = at < 0 ? null : later.splice(at, 1)[0];
        if (!one) return notice("info", "fx has it already.");
        return emit({ type: "queue.back", page, list: [text], images: one.images ?? [] });
      }
      let back = later.filter((o) => !o.shell); // fx cannot give back a message it was sent during a turn
      if (back.length || later.length !== 1) later = later.filter((o) => o.shell); else back = later.splice(0);
      if (!back.length) return notice("info", "fx has what was queued.");
      emit({ type: "queue.back", page, list: back.map((o) => (o.shell ? `! ${o.text}` : o.text)), images: back.flatMap((o) => o.images) });
    },
    async interrupt(how) {
      if (turn?.shell) return stopShell();
      const mine = turn;
      if (!mine && !moving && s().minions.size) return stopHelpers();
      if (!mine || mine.stopped) return;
      mine.goesOn = how?.goesOn === true;
      closeBlock(); release(false);
      mine.stopped = true;
      withdraw();
      emit({ type: "interrupt", keep: [] });
      if (mine.sent) rpc?.tell("session/cancel", { sessionId: id });
    },
    killAgents() { if (s().minions.size) return actions.interrupt(); notice("info", "No subagent is running."); },
    stopAgent: () => notice("info", "fx cannot stop a single subagent here. Stop ends all of them, together with the turn."),
    rest() {
      if (turn || moving) return notice("info", "Compacting waits until the agent is done.");
      if (!prompted) return notice("info", "There is nothing to compact yet.");
      compact();
    },
    model({ value }) {
      const list = option("model")?.options ?? [], pick = value ? list.find((m) => m.value === value) : cycle(list, list.find((m) => m.value === s().loadout.modelId));
      if (pick) return set("model", pick.value);
    },
    effort({ value }) {
      const levels = s().choices?.efforts ?? [], pick = value ?? cycle(levels, s().loadout.effort);
      if (!levels.length) return notice("info", "This model has no effort levels.");
      if (levels.includes(pick)) return set("effort", pick);
    },
    haste() {
      if (!option("fast")) return notice("info", "This model has no fast mode.");
      return set("fast", s().loadout.haste ? "false" : "true");
    },
    mode({ value }) {
      const now = s().loadout.mode, offered = s().choices?.modes ?? [], pick = value ?? cycle(offered.filter((m) => m !== "full-access" || m === now), now);
      if (!offered.includes(pick) || pick === now) return;
      if (turn || moving) return notice("info", "The mode changes between two turns. Interrupt fx first, or wait until it is done.");
      const loses = [...[...s().minions.values()].map((m) => m.name), ...shells.values()];
      if (loses.length && Date.now() - sure > 15_000) { sure = Date.now(); return notice("warn", `fx starts again to change its mode, and that would stop ${oneLine(loses.join(", "), 200)}. Choose it once more to go ahead.`); }
      sure = 0; shells.clear(); for (const child of [...s().minions.keys()]) endHelper(child, false, "Stopped");
      return change(pick);
    },
    plan: () => notice("info", "fx has no plan mode. In its mode ask nothing is changed without you, and you can ask it for a plan first."),
    rewind: () => notice("info", "fx cannot put files back here."),
    mcp: () => notice("info", "fx does not tell its MCP servers to other programs. In a terminal, `fx mcp` looks after them."),
  };

  // ------------------------------------------------------------------ go
  // A saved session keeps the model and effort that it had, unless the person named a model for all of them.
  const flags = (which) => { const { before, behind } = splitArgs(args), m = which ? { mode: launch.mode, model: which === id ? null : given } : launch; return { before: [...before, "acp"], args: [...behind, ...(m.model ? ["--model", m.model] : []), ...(m.effort && m.effort !== "auto" ? ["--effort", m.effort] : []), ...(m.fast ? ["--fast"] : []), ...(m.mode ? ["--permission-mode", m.mode] : [])] }; };
  // One process, and in it the session `which`, or a new one.
  const dial = async (which) => {
    const link = (rpc = createRpc({ program: "fx", label: "fx", jsonrpc: true, reasons: true, cwd, ...flags(which), onNotice: (method, p) => { if (rpc === link) onNotice(method, p); }, onRequest: (m) => onRequest(link, m), onClose: (why) => { if (rpc === link) end(why); } }));
    const hello = await link.ask("initialize", { protocolVersion: 1, clientInfo: { name: "worst-harness", title: "worst-harness", version: "0.1.2" }, clientCapabilities: { fs: { readTextFile: false, writeTextFile: false }, terminal: false, elicitation: { form: {}, url: {} }, session: { notices: {}, configOptions: {} }, _meta: { fx: { configOptionUpdates: true } } } });
    const extra = which ? "" : [voice?.start(), language && `Always answer in this language: ${language}. Code, commands and file names stay as they are.`, addition].filter(Boolean).join("\n\n");
    if (which) voice?.start(true); // it keeps the instructions that it began with
    const open = (sessionId) => link.ask("session/resume", { sessionId, ...how });
    let got;
    if (!which) got = await link.ask("session/new", { ...how, ...(extra && { systemPrompt: [{ type: "text", text: extra }] }) });
    else try { got = await open(which); } catch (error) {
      if (!error.data?._meta?.fx?.holderPid) throw error;
      which = (await cli(cwd, "session", "fork", which, "--json")).fork_id; got = await open(which);
      notice("info", "That session is open in another fx, so you are now in a copy of it. The original stays as it is.");
    }
    id = got.sessionId ?? which; hooked = got._meta?.fx?.hooksVersion === 1;
    launch.free ||= got.configOptions?.find((o) => o.id === "mode")?.currentValue === "full-access"; // only because they set it so themselves
    if (hello.agentInfo?.version && hello.agentInfo.version !== s().session.version) emit({ type: "session", version: hello.agentInfo.version });
    show(got.configOptions ?? []);
  };
  launch = { model, effort, fast, mode };
  let opening;
  const opened = new Promise((ok, no) => { opening = { ok, no }; }); opened.catch(() => {});
  const ready = (async () => {
    await dial(resume && fork ? (await cli(cwd, "session", "fork", resume, "--json")).fork_id : resume); opening.ok();
    if (!hooked) notice("warn", "This fx does not tell what its subagents do, so only their beginning and their report can be seen.");
    if (resume && (language || addition)) notice("info", "fx keeps the instructions that a session began with, so --language and --append-system-prompt hold for new sessions only.");
    await readBranch();
    if (stage.closed) return false;
    live = true;
    emit({ type: "connection", state: "live" });
    // What the person wrote while fx was starting: the first message begins the work, the others wait behind it.
    const early = later; later = [];
    for (const order of early) if (order === early[0]) await actions.order(order); else later.push(order);
    next();
    return true;
  })().catch((error) => { opening.no(error); end(oneLine(error.message, 300)); rpc?.close(); return false; });

  return {
    ready, opened, ask: (...a) => (rpc ? rpc.ask(...a) : Promise.reject(new Error("fx is starting again."))), snapshot: stage.snapshot, story: stage.story, full: stage.full,
    get id() { return id; },
    get problem() { return problem; },
    get launch() { const { free, ...rest } = launch; return rest; },
    get busy() { return stage.busy(turn); },
    async finish() {
      const mine = !stage.closed && turn;
      leaving = true;
      if (mine) mine.stopped = true;
      mine?.shell?.stop?.();
      withdraw();
      if (mine?.sent) rpc?.tell("session/cancel", { sessionId: id });
      if (id && !stage.closed) await within(2000, rpc?.ask("session/close", { sessionId: id }));
      end("This session was closed.");
      await within(4000, rpc?.close());
    },
    act(name, payload) {
      if (stage.closed || leaving) return stage.tooLate(name, payload);
      if (!Object.hasOwn(actions, name)) return;
      if (!live && (name === "order" || name === "now")) { if (payload) { later.push(payload); emit({ type: "queue", text: `${payload.shell ? "! " : ""}${payload.text}` }); } return; }
      if (!live && name !== "recall") return notice("info", "fx is still starting.");
      Promise.resolve(actions[name](payload)).catch((error) => notice("error", error.message));
    },
    close() { turn?.shell?.stop(); end("worst-harness was stopped."); rpc?.close(); },
  };
}

// ------------------------------------------------------------------ this folder's sessions
export const connect = ({ cwd, model, language, addition, args, voice }) => {
  let latest;
  const here = real(cwd);
  return {
    async list() {
      await latest.opened;
      const { sessions = [] } = await latest.ask("session/list", { cwd: here });
      return sessions.filter((x) => !x.cwd || real(x.cwd) === here).map((x) => ({ id: x.sessionId, title: x.title || "Untitled session", at: Date.parse(x.updatedAt) || 0 }));
    },
    async reopen(id) {
      const { history = [] } = await cli(cwd, "session", id, "--json"), events = retell(history, cwd), helpers = history.some((h) => h.execution?.tool_steps?.some((t) => t.tool_calls?.some((c) => c.name === "subagent")));
      return { options: { resume: id, fork: false, history: latestOf(events), trip: earlierCodex(events, helpers, cwd) } };
    },
    start(options) {
      const session = createSession({ cwd, model, given: model, language, addition, args, voice, ...options });
      latest = latest ?? session;
      session.ready.then((ok) => { if (ok) latest = session; });
      return session;
    },
  };
};
