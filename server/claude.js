// Runs Claude Code through the Agent SDK and tells its story as the core events that src/core.js documents.
// Claude Code keeps the user's own sign-in, settings, hooks and permission rules. This file never answers a
// permission request by itself: it waits for a person, however long that takes, even with no page open.
import { randomUUID } from "node:crypto";
import { realpathSync } from "node:fs";
import { execFile, spawn } from "node:child_process";
import { open } from "node:fs/promises";
import { promisify } from "node:util";
import { MODES, alwaysText, family, lastLine, lasting, oneLine, planSteps, resultDiff, resultNote, resultText, shipped, shortPath, toolDetail } from "./describe.js";
import { earlierClaude } from "./earlier.js";
import { claudeOf } from "./find.js";
import { formFields, safeLink } from "./forms.js";
import { followGoal } from "./goal.js";
import { retell } from "./history.js";
import { theirs } from "./path.js";
import { askOf, isTool } from "./request.js";
import { load as loadSdk } from "./sdk.js";
import { createStage, within } from "./stage.js";
import { exact, inOneLine } from "./visible.js";

const execute = promisify(execFile);
let getSessionMessages, listSessions, query;
/** Before connect(): the SDK may have to come from npm first. */
export const load = async () => { ({ getSessionMessages, listSessions, query } = await loadSdk()); };
const QUIET = new Set(["AskUserQuestion", "ExitPlanMode", "EnterPlanMode", "TodoWrite", "TaskCreate", "TaskUpdate", "TaskList", "TaskGet"]);
const EDITS = new Set(["Edit", "Write"]);
// Set by a Claude Code session that starts this server from its own shell. They describe that session, not ours.
const INHERITED = ["CLAUDECODE", "CLAUDE_CODE_ENTRYPOINT", "CLAUDE_CODE_SESSION_ID", "CLAUDE_CODE_CHILD_SESSION", "CLAUDE_CODE_MESSAGING_SOCKET", "CLAUDE_CODE_MESSAGING_TOKEN", "CLAUDE_CODE_SESSION_ATTENDED", "CLAUDE_CODE_CHILD_NOTES_DIR", "CLAUDE_PID", "CLAUDE_EFFORT",
  "CLAUDE_CODE_RESUME_INTERRUPTED_TURN"]; // would make a reopened session run its last prompt again
const agentEnv = () => { const env = theirs(); for (const key of INHERITED) delete env[key]; return env; };

// `resume` reopens an earlier session, or a copy of it with `fork`. `mode` is the permission mode the session must
// start in; without it Claude Code picks the mode from the user's own settings. `history` is what the page shows
// of the time before. `onTurnEnd` and `onReset` tell the caller that a turn ended or the conversation was cleared.
function createSession({ cwd, model, language, addition, args = [], voice, broadcast, resume, fork, mode, history = [], trip, onTurnEnd: ended = () => {}, onReset = () => {} }) {
  const stage = createStage({ cwd, agent: "claude", broadcast, history, trip });
  const { s, emit, notice, say, wait, withdraw, rate, readBranch, loadout } = stage;
  const calls = new Map(); // tool calls in flight: id -> {name, input, by}
  const jobs = new Map(); // Claude Code's tasks (subagents and shells): task id -> {kind, call, shown}
  const steers = new Map(); // messages sent into the running turn that Claude has not read yet: uuid -> order
  const signins = new Map(); // sign-in links on screen: link id -> MCP server
  const refused = new Set(), todo = new Map(), outputs = new Map(); // outputs: background shells whose output is being followed: task id -> {path, line}
  let id = resume && !fork ? resume : randomUUID(), problem = "", launch = {}, later = [], turn = null, block = null, held = null, models = [], lastPrompt = null, skills = [], usageAt = 0, contextBusy = false, leaving = false, transcript = "";
  const goal = followGoal({ state: s, emit, transcript: () => transcript });

  // ------------------------------------------------------------------ messages in
  const inbox = []; let wake = null;
  async function* prompts() {
    while (!stage.closed) {
      while (inbox.length) yield inbox.shift();
      await new Promise((resolve) => { wake = resolve; });
    }
  }
  const send = (uuid, { text, images }) => {
    const pictures = images.map(({ media, data }) => ({ type: "image", source: { type: "base64", media_type: media, data } }));
    inbox.push({ type: "user", uuid, parent_tool_use_id: null, message: { role: "user", content: pictures.length ? [...pictures, ...(text.trim() ? [{ type: "text", text }] : [])] : text } });
    wake?.();
  };
  const isCommand = (text) => text.startsWith("/");
  const tell = (uuid, order) => {
    if (!s().quest && !isCommand(order.text)) lastPrompt = { uuid, text: order.text };
    stage.tell(uuid, order);
    if (!s().tasks.length) todo.clear();
    // Claude Code loads a skill that the person names without a tool call, so nothing else would show it.
    const [, name, args = ""] = order.text.match(/^\/(\S+)\s*([\s\S]*)/) ?? [];
    if (skills.includes(name)) { const id = randomUUID(); emit({ type: "tool", id, name: "Skill", detail: oneLine(`${name}  ${args}`, 200) }); emit({ type: "tool.end", id, name: "Skill", note: "loaded" }); }
  };
  const beginShell = async (order) => {
    const mine = (turn = { shell: stage.shell(order, agentEnv()) }), note = await mine.shell.done;
    if (turn !== mine || !note) return;
    turn = null; begin({ text: note, images: [], quiet: true });
  };
  const stopShell = () => {
    const { shell } = turn; turn = null; shell.stop();
    emit({ type: "interrupt", keep: [...s().spells.keys()] });
    if (s().quest) emit({ type: "quest.end", ok: false });
    emit({ type: "turn.end", ok: false, reason: "interrupted" });
    ended(); next();
  };
  const begin = (order) => {
    if (order.shell) return void beginShell(order);
    const uuid = randomUUID();
    turn = { compact: /^\/compact\b/.test(order.text) };
    if (!order.quiet) tell(uuid, order);
    send(uuid, order);
  };
  // Claude Code reads a message sent during a turn at its next step, and says so by repeating it back.
  const steer = (order) => {
    const uuid = randomUUID();
    steers.set(uuid, order);
    emit({ type: "queue", text: order.text });
    send(uuid, order);
  };
  const taken = (uuid) => { const order = steers.get(uuid); if (order) { steers.delete(uuid); tell(uuid, order); } };
  // A message that no turn read starts the next turn by itself. If that does not happen, send it as a new prompt.
  const recover = async () => {
    if (turn || leaving || stage.closed) return;
    for (const [uuid, order] of [...steers]) {
      const back = await agent.cancelAsyncMessage?.(uuid).catch(() => false);
      if (!steers.has(uuid)) continue;
      if (back) { steers.delete(uuid); later.unshift(order); } else taken(uuid);
    }
    next();
  };
  const next = () => {
    if (turn || leaving || s().resting) return;
    if (steers.size) setTimeout(recover, 4000);
    else if (later.length) begin(later.shift());
  };

  // ------------------------------------------------------------------ questions for the person
  // Words that came with a yes reach Claude after the result.
  const followUp = ({ comment }) => { if (comment) actions.order({ text: comment, images: [] }); };
  const canUseTool = async (name, input, options) => {
    const { signal, toolUseID: toolId } = options;
    const deny = (message, interrupt) => { refused.add(toolId); return { behavior: "deny", message, ...(interrupt && { interrupt }) }; };
    const withdrawn = () => deny("The request was cancelled before the user answered.", true);

    if (leaving) return withdrawn();
    if (name === "AskUserQuestion") {
      const answers = {}, list = input.questions ?? [];
      for (let i = 0; i < list.length; i++) {
        const q = list[i], labels = q.options.map((o) => o.label);
        const reply = await wait({ type: "ask", id: `${toolId}:${i}`, question: q.question, header: q.header, options: labels, details: q.options.map((o) => o.description), multi: !!q.multiSelect, number: i + 1, of: list.length }, signal);
        if (!reply) return withdrawn();
        if (reply.back) { i -= 2; continue; }
        answers[q.question] = reply.text ?? (reply.indexes ?? [reply.index]).map((n) => labels[n]).join(", ");
      }
      return { behavior: "allow", updatedInput: { ...input, answers } };
    }
    if (name === "ExitPlanMode") {
      const plan = String(input.plan ?? "");
      const reply = await wait({ type: "plan.show", id: toolId, steps: planSteps(plan), text: plan.trim() ? plan : `Claude Code did not send the text of this plan.${input.planFilePath ? ` It is in the file ${exact(inOneLine(input.planFilePath))}.` : ""}` }, signal);
      if (!reply) return withdrawn();
      if (reply.ok === true) { followUp(reply); return { behavior: "allow", updatedInput: input }; }
      return deny(reply.comment ? `The user wants to keep planning and said: ${reply.comment}` : "The user wants to keep planning. Ask what to change.");
    }
    const always = lasting(input.command, options);
    const reply = await wait({
      type: "gate.ask", id: toolId, tool: isTool(name) ? name : options.displayName ?? name, ...askOf(name, input, options, cwd),
      ...(options.title && { title: options.title }),
      ...((options.decisionReason || options.description) && { reason: oneLine(options.decisionReason || options.description, 300) }),
      ...(always && { always: alwaysText(always) }),
      ...(options.defaultToNo && { careful: true }),
      ...(options.agentID && { by: options.agentID }),
    }, signal);
    if (!reply) return withdrawn();
    if (reply.choice !== "deny") followUp(reply);
    if (reply.choice === "always" && always) return { behavior: "allow", updatedInput: input, updatedPermissions: always };
    if (reply.choice === "allow" || reply.choice === "always") return { behavior: "allow", updatedInput: input };
    return deny(reply.comment ? `The user declined this and said: ${reply.comment}` : "The user declined this.");
  };

  const onElicitation = async (request, { signal }) => {
    const { serverName: server, message, url, requestedSchema } = request, id = randomUUID();
    if (leaving) return { action: "cancel" };
    if (request.mode === "url") {
      const safe = safeLink(url);
      if (!safe) { notice("warn", `${server} asked to open something that is not a web page. It was refused.`); return { action: "decline" }; }
      const reply = await wait({ type: "link", id, server, message, url: safe }, signal);
      return { action: !reply ? "cancel" : reply.ok ? "accept" : "decline" };
    }
    const reply = await wait({ type: "form", id, server, message, fields: formFields(requestedSchema) }, signal);
    return !reply ? { action: "cancel" } : reply.ok ? { action: "accept", content: reply.values } : { action: "decline" };
  };

  const added = [voice?.start(!!resume), addition].filter(Boolean).join("\n\n"), env = { ...agentEnv(), CLAUDE_AGENT_SDK_CLIENT_APP: "worst-harness/0.1.2" };
  env.CLAUDE_CODE_ENABLE_TODO_TOOLS ??= "1"; // newer models have no task list otherwise, and the skin shows it
  // Arguments of the person go last and as they wrote them; the SDK itself could not take one that comes twice. What Claude Code says about a wrong one is then seen in the terminal.
  const further = (o) => spawn(o.command, [...o.args, ...args], { cwd: o.cwd, env: o.env, signal: o.signal, stdio: ["pipe", "pipe", "inherit"], windowsHide: true });
  const agent = query({
    prompt: prompts(),
    // The hooks tell where Claude Code keeps this session's file, and once, after a change of theme, how to talk from now on.
    options: { cwd, env, pathToClaudeCodeExecutable: claudeOf() ?? undefined, canUseTool, promptSuggestions: true, hooks: Object.fromEntries(["UserPromptSubmit", "Stop"].map((name) => [name, [{ hooks: [async (input) => { transcript = input.transcript_path; const news = name === "UserPromptSubmit" && voice?.news(); return news ? { hookSpecificOutput: { hookEventName: name, additionalContext: news } } : {}; }] }]])), onElicitation, extraArgs: { "replay-user-messages": null }, includePartialMessages: true, forwardSubagentText: true, enableFileCheckpointing: true, systemPrompt: { type: "preset", preset: "claude_code", ...(added && { append: added }) }, ...(language && { settings: { language } }), ...(args.length && { spawnClaudeCodeProcess: further }), ...(model && { model }), ...(resume && { resume }), ...(fork && { forkSession: true }), ...((!resume || fork) && { sessionId: id }) },
  });

  // ------------------------------------------------------------------ gauges and settings
  const attempt = async (what, fn) => { try { return await fn(); } catch (error) { if (!stage.closed) notice("warn", `${what}: ${error.message}`); } };
  // The size of the window comes from Claude Code. What is in it comes from the last message's own token counts,
  // which are exact; Claude Code's quick summary was off by up to half when measured, so it only fills in before those.
  let inContext = null;
  const readContext = async () => {
    if (contextBusy || stage.closed) return;
    contextBusy = true;
    try {
      const c = await agent.getContextUsage({ detail: "summary" });
      const tokens = inContext ?? c.totalTokens, window = c.rawMaxTokens;
      if (tokens !== s().tokens || window !== s().window) emit({ type: "usage", health: 1 - tokens / window, tokens, window });
    } catch { /* the gauge keeps its last reading */ } finally { contextBusy = false; }
  };
  // The SDK marks this call as experimental. If it goes away, the usage gauges stay unknown and nothing else breaks.
  const readUsage = async (force) => {
    if (stage.closed || (!force && Date.now() - usageAt < 60_000)) return;
    usageAt = Date.now();
    try {
      const u = await agent.usage_EXPERIMENTAL_MAY_CHANGE_DO_NOT_RELY_ON_THIS_API_YET({ skipBehaviors: true });
      const five = u.rate_limits?.five_hour, week = u.rate_limits?.seven_day, left = (w) => 1 - (w.utilization_precise ?? w.utilization) / 100;
      const e = { type: "usage" };
      if (five?.utilization != null) { e.mana = left(five); if (five.resets_at) e.manaReset = Date.parse(five.resets_at); }
      if (week?.utilization != null) { e.week = left(week); if (week.resets_at) e.weekReset = Date.parse(week.resets_at); }
      if (Object.keys(e).length > 1) emit(e);
      if (u.subscription_type && s().session.plan !== u.subscription_type) emit({ type: "session", plan: u.subscription_type });
    } catch { /* not available for this sign-in or this version */ }
  };
  let mcpTimer = null;
  const readMcp = async () => {
    clearTimeout(mcpTimer);
    if (stage.closed) return;
    try {
      const list = (await agent.mcpServerStatus()).map((m) => ({ name: m.name, status: m.status, tools: m.tools?.length ?? 0 }));
      if (stage.closed) return;
      if (JSON.stringify(list) !== JSON.stringify(s().mcp)) emit({ type: "mcp", list });
      for (const [id, name] of signins) if (list.find((m) => m.name === name)?.status === "connected") { signins.delete(id); emit({ type: "withdraw", id }); }
      // Nothing announces a change, so look again while one is expected.
      if (signins.size || list.some((m) => m.status === "pending")) mcpTimer = setTimeout(readMcp, 2000);
    } catch { /* the list keeps its last state */ }
  };
  const current = () => models.find((m) => m.resolvedModel === s().loadout.modelId) ?? models.find((m) => m.value === s().loadout.modelId);
  const offer = (commands = s().choices?.commands ?? []) => {
    const now = current();
    emit({
      type: "choices", commands,
      models: models.filter((m) => m.value !== "default").map((m) => ({ value: m.value, label: m.displayName, name: family(m.resolvedModel ?? m.value) })),
      efforts: now?.supportedEffortLevels ?? [],
      // Bypass is never offered here. It stays reachable only through the user's own Claude Code settings.
      modes: ["plan", "default", "acceptEdits", ...(now?.supportsAutoMode ? ["auto"] : [])].map((m) => MODES[m]),
      haste: !!now?.supportsFastMode,
    });
  };
  const readSettings = async () => {
    const applied = (await agent.getSettings?.())?.applied; // works in SDK 0.3.356 but is missing from its types
    if (!applied) return;
    loadout({ modelId: applied.model, model: family(applied.model), effort: applied.effort ?? "none" });
    offer();
  };

  // ------------------------------------------------------------------ messages out
  const release = (final) => { if (held) { const e = held; held = null; emit({ type: "text", ...e, final }); } };
  const think = (on) => { if (s().thinking !== on) emit({ type: "thinking", on }); };

  const onStream = ({ event: e, parent_tool_use_id: parent }) => {
    if (parent || turn?.stopped) return;
    if (e.type === "message_start") block = { message: e.message.id, usage: 0 };
    else if (e.type === "content_block_start") {
      release(false);
      const kind = e.content_block.type;
      think(kind === "thinking" || kind === "redacted_thinking");
      block = { ...block, kind, id: `${block?.message}:${e.index}`, text: "", sent: 0 };
    } else if (e.type === "content_block_delta" && block) {
      const d = e.delta;
      if (d.type === "text_delta") {
        rate.text(d.text.length); block.text += d.text;
        if (Date.now() - block.sent > 60) { block.sent = Date.now(); emit({ type: "text.stream", id: block.id, text: block.text }); }
      } else if (d.type === "input_json_delta") rate.text(d.partial_json.length);
      // The same estimates also arrive as thinking_tokens messages; count them once.
      else if (d.type === "thinking_delta") rate.hidden(d.estimated_tokens ?? d.thinking.length / 4);
    } else if (e.type === "content_block_stop") {
      think(false);
      if (block?.kind === "text" && block.text.trim()) held = { id: block.id, text: block.text };
      if (block) block = { ...block, kind: null, text: "" };
    } else if (e.type === "message_delta") {
      const u = e.usage, last = u?.iterations?.at(-1) ?? u;
      rate.settle((u?.output_tokens ?? 0) - (u?.output_tokens_details?.thinking_tokens ?? 0));
      if (last?.input_tokens !== undefined) inContext = last.input_tokens + (last.cache_creation_input_tokens ?? 0) + (last.cache_read_input_tokens ?? 0) + last.output_tokens;
      release(e.delta.stop_reason !== "tool_use" && e.delta.stop_reason !== "pause_turn");
      readContext();
    }
  };

  const jobOf = (parent) => [...jobs].find(([, j]) => j.call === parent)?.[0] ?? parent; // which subagent an Agent call became
  const onCall = ({ id, name, input }, parent) => {
    const by = parent ? jobOf(parent) : undefined;
    // A subagent returns its report through this tool; its task summary only points to it.
    if (name === "SubagentHandback" && jobs.has(by)) { jobs.get(by).report = input.message; if (`${input.message ?? ""}`.trim()) emit({ type: "minion.text", id: by, key: id, text: `${input.message}` }); return; }
    calls.set(id, { name, input, by });
    if (name === "WebSearch" || name === "WebFetch") return emit({ type: "scry", id, name, query: input.query ?? input.url, ...(by && { by }) });
    // Subagents, background shells and checklists have events of their own.
    if (QUIET.has(name) || name === "Agent" || name === "Task" || (name === "Bash" && input.run_in_background)) return;
    emit({ type: "tool", id, name, detail: toolDetail(input, cwd), ...(input.command && input.description && { about: oneLine(input.description, 120) }), ...(by && { by }) });
  };

  const showTodo = () => {
    const list = [...todo.values()].map((t) => ({ text: t.text, done: t.status === "completed", active: t.status === "in_progress" }));
    emit({ type: "tasks", list, ...(s().quest && list.length && { quest: 1 - list.filter((t) => t.done).length / list.length }) });
  };
  const onTodo = (name, input, result) => {
    if (name === "TodoWrite") { todo.clear(); (input.todos ?? []).forEach((t, i) => todo.set(String(i), { text: t.content, status: t.status })); }
    else if (name === "TaskCreate" && result?.task) todo.set(result.task.id, { text: result.task.subject, status: "pending" });
    else if (name === "TaskUpdate" && result?.success) {
      const t = todo.get(input.taskId);
      if (input.status === "deleted") todo.delete(input.taskId);
      else if (t) Object.assign(t, { ...(input.status && { status: input.status }), ...(input.subject && { text: input.subject }) });
    } else if (name === "TaskList" && result?.tasks) { todo.clear(); for (const t of result.tasks) todo.set(t.id, { text: t.subject, status: t.status }); }
    else return;
    showTodo();
  };

  const onResult = (part, result, by) => {
    const id = part.tool_use_id, call = calls.get(id);
    if (!call) return;
    calls.delete(id);
    if (call.denied) return;
    const { name, input } = call, tag = { id, ...((call.by ?? by) && { by: call.by ?? by }) };
    if (part.is_error) {
      const text = typeof part.content === "string" ? part.content : (part.content ?? []).map((c) => c.text ?? "").join("\n");
      if (refused.delete(id) || turn?.stopped) return emit({ type: "tool.end", ...tag, name, stopped: true });
      return emit({ type: "tool.error", ...tag, name, detail: oneLine(text.replace(/<\/?tool_use_error>/g, ""), 200), ...(resultText(name, text) && { out: resultText(name, text) }) });
    }
    if (EDITS.has(name) && result?.filePath) return emit({ type: "diff", ...tag, file: shortPath(result.filePath, cwd), ...resultDiff(result) });
    if (QUIET.has(name)) return call.by ? undefined : onTodo(name, input, result);
    if (name === "Bash") {
      readBranch();
      for (const e of shipped(result?.gitOperation)) emit({ type: "ship", ...e });
      if (result?.backgroundTaskId) follow(result.backgroundTaskId, part);
      if (input.run_in_background) return;
    }
    const note = resultNote(name, result), out = resultText(name, part.content);
    emit({ type: "tool.end", ...tag, name, ...(note && { note }), ...(out && { out }) });
  };

  const tail = async (path, whole = 0) => { // the last line, or with `whole` that many bytes of the end
    try {
      const file = await open(path);
      try {
        const { size } = await file.stat(), length = Math.min(size, whole || 4096);
        const text = (await file.read(Buffer.alloc(length), 0, length, size - length)).buffer.toString("utf8");
        if (whole) return text.replace(/\s*\[exited with code \d+\]\s*$/, "");
        return lastLine(text.replace(/\s*\[exited with code \d+\]\s*$/, "")); // Claude Code adds that line itself
      } finally { await file.close(); }
    } catch { return ""; }
  };
  // The reply to a background command names the file its output goes to. Its last line shows how far it is.
  const written = new Map(); // where the output of a background command is, also after its end: id -> path
  const follow = (id, part) => {
    const text = typeof part.content === "string" ? part.content : (part.content ?? []).map((c) => c.text ?? "").join("\n"), path = text.match(/(\/\S+\.output)\b/)?.[1];
    if (path) { outputs.set(id, { path, line: "", since: Date.now() }); written.set(id, path); }
  };
  const watcher = setInterval(async () => {
    for (const [id, o] of outputs) {
      if (!s().spells.has(id)) { if (Date.now() - o.since > 5000) outputs.delete(id); continue; }
      const line = await tail(o.path);
      if (line && line !== o.line && s().spells.has(id)) { o.line = line; emit({ type: "tool.progress", id, line, seconds: Math.round((Date.now() - o.since) / 1000) }); }
    }
  }, 1500);
  // Ctrl+B. Claude Code can only move a command that it already lists as a task, which takes a few seconds; one that is not there yet moves when it is.
  const moving = new Set(); // tool calls
  const moveAside = async () => {
    const listed = new Set([...jobs.values()].map((j) => j.call)); moving.clear();
    for (const [id, t] of s().tools) if (t.kind === "run" && !listed.has(id)) moving.add(id);
    return (await agent.backgroundTasks()) || moving.size > 0;
  };
  const showJob = (id, job) => {
    if (job.shown) return;
    job.shown = true;
    if (job.kind === "shell") emit({ type: "spell.start", id, name: calls.get(job.call)?.input.command ?? job.command ?? job.about });
    else emit({ type: "minion.start", id, name: job.name, task: job.about, ...(job.prompt && { prompt: job.prompt.slice(0, 20_000) }), ...(job.model && { model: family(job.model), modelId: job.model }) });
  };
  const onJobEnd = async (m) => {
    const job = jobs.get(m.task_id);
    if (!job?.shown) return jobs.delete(m.task_id);
    jobs.delete(m.task_id);
    const ok = m.status === "completed";
    if (job.kind === "agent") return emit({ type: "minion.end", id: m.task_id, ok, result: m.status === "stopped" ? `Stopped: ${oneLine(job.about, 160)}` : `${job.report ?? m.summary ?? ""}`.trim().slice(0, 20_000) || m.status });
    if (m.output_file) written.set(m.task_id, m.output_file);
    const code = m.summary.match(/exit code (\d+)/)?.[1], last = await tail(m.output_file);
    const how = m.status === "stopped" ? "stopped" : code ? `exit ${code}` : m.status;
    emit({ type: "spell.end", id: m.task_id, ok, detail: last ? `${how}: ${last}` : how });
  };

  // The end of a task is told in three ways, and one of them may be missing: the notification with its result, a new status, and the list of all that still run. After the other two the
  // notification has a moment to come; then the task ends without a result, so that nobody stays on the screen who is long gone.
  const over = (id, status) => { const job = jobs.get(id); if (!job || job.ending) return; job.ending = setTimeout(() => { if (jobs.get(id) === job) onJobEnd({ task_id: id, status, summary: "" }); }, 2500); job.ending.unref?.(); };
  const rested = (ok) => { if (s().resting) emit({ type: "rest.end", ok }); };
  const onSystem = (m) => {
    switch (m.subtype) {
      case "init":
        id = m.session_id; skills = m.skills ?? [];
        if (!turn) { turn = {}; emit({ type: "turn.start" }); }
        loadout({ modelId: m.model, model: family(m.model), mode: MODES[m.permissionMode] ?? m.permissionMode, effort: m.effort ?? undefined, haste: m.fast_mode_state && m.fast_mode_state !== "off" });
        if (s().session.version !== m.claude_code_version) emit({ type: "session", version: m.claude_code_version });
        break;
      case "status":
        if (m.permissionMode) loadout({ mode: MODES[m.permissionMode] ?? m.permissionMode });
        if (m.status === "compacting" && !s().resting) emit({ type: "rest.start", ...(!turn?.compact && { auto: true }), ...(s().tokens && { before: s().tokens }) });
        else if (m.status !== "compacting" && m.compact_result) {
          // The token counts follow in a message of their own, a moment later.
          if (s().resting) setTimeout(rested, m.compact_result === "failed" ? 0 : 600, m.compact_result !== "failed");
          if (m.compact_result === "failed") notice("warn", `Compacting failed. ${m.compact_error ?? ""}`);
        }
        break;
      case "compact_boundary": if (s().resting) emit({ type: "rest.end", ok: true, before: m.compact_metadata.pre_tokens, ...(m.compact_metadata.post_tokens && { after: m.compact_metadata.post_tokens }) }); inContext = m.compact_metadata.post_tokens ?? null; readContext(); break;
      case "thinking_tokens": if (!turn?.stopped) think(true); break;
      case "task_started": {
        const kind = { local_agent: "agent", remote_agent: "agent", in_process_teammate: "agent", local_workflow: "agent", local_bash: "shell" }[m.task_type] ?? (/monitor/.test(m.task_type ?? "") ? "shell" : null);
        if (!kind || m.ambient) break;
        const call = calls.get(m.tool_use_id), job = { kind, call: m.tool_use_id, about: m.description, command: call?.input.command, prompt: m.prompt ?? call?.input.prompt, back: m.is_backgrounded !== false, name: call?.input.name ?? m.workflow_name ?? m.subagent_type ?? "agent" };
        jobs.set(m.task_id, job);
        // A foreground command is an ordinary tool call until it moves to the background.
        if (moving.delete(m.tool_use_id) && !job.back) agent.backgroundTasks(m.tool_use_id).catch(() => {});
        if (kind === "agent" || m.is_backgrounded !== false) showJob(m.task_id, job);
        break;
      }
      case "task_updated": if (m.patch.is_backgrounded && jobs.has(m.task_id)) { const job = jobs.get(m.task_id); job.back = true; showJob(m.task_id, job); } if (["completed", "failed", "killed"].includes(m.patch.status)) over(m.task_id, m.patch.status === "killed" ? "stopped" : m.patch.status); break;
      case "background_tasks_changed": { const live = new Set(m.tasks.map((t) => t.task_id)); for (const [id, job] of jobs) if (live.has(id)) job.listed = true; else if (job.listed) over(id, "completed"); break; }
      case "task_progress": if (s().minions.has(m.task_id)) emit({ type: "minion.update", id: m.task_id, doing: oneLine(m.summary ?? m.description, 120), steps: m.usage.tool_uses, tokens: m.usage.total_tokens }); break;
      case "task_notification": return onJobEnd(m);
      case "permission_denied": {
        const call = calls.get(m.tool_use_id); if (call) call.denied = true;
        const by = call?.by ?? m.agent_id;
        emit({ type: "denied", id: m.tool_use_id, name: m.tool_name, detail: call ? toolDetail(call.input, cwd) : "", reason: oneLine(m.decision_reason || m.message, 240), ...(by && { by }) });
        break;
      }
      case "memory_recall": emit({ type: "memory", list: m.memories.map(({ path }) => (path.startsWith("<") ? "a digest of older notes" : path.split("/").at(-1).replace(/\.md$/, "").replace(/[-_]+/g, " "))) }); break;
      case "api_retry":
        if (m.usage_limit) notice("warn", "Waiting for the usage limit to reset.");
        else emit({ type: "retry", attempt: m.attempt, of: m.max_retries, wait: Number.isFinite(m.retry_delay_ms) ? m.retry_delay_ms / 1000 : null, reason: String(m.error_status ?? m.error).replaceAll("_", " ") });
        break;
      case "informational": if (m.level !== "info") notice(m.level === "warning" ? "warn" : "info", m.content); break;
      case "model_refusal_fallback": emit({ type: "swap", from: family(m.original_model), to: family(m.fallback_model), reason: oneLine(m.content, 300) }); break;
      case "model_refusal_no_fallback": notice("warn", m.content); break;
      case "local_command_output": say(m.content); break;
    }
  };

  const onTurnEnd = (m) => {
    release(true);
    const stopped = turn?.stopped, ok = m.subtype === "success" && !m.is_error, quest = !!s().quest;
    turn = null; block = null; rate.clear();
    const detail = ok || stopped ? "" : oneLine((m.errors?.join(" ") || m.result) ?? m.subtype, 400);
    if (Number.isFinite(m.total_cost_usd)) emit({ type: "session", cost: m.total_cost_usd });
    if (quest) emit({ type: "quest.end", ok: ok && !stopped });
    emit({ type: "turn.end", ok: ok && !stopped, reason: stopped ? "interrupted" : ok ? "done" : "error", ...(detail && { detail }) });
    for (const [key, c] of calls) if (!jobs.has(c.by)) calls.delete(key); // a subagent in the background goes on
    refused.clear();
    goal.settle();
    readContext(); readUsage(); readBranch(); readMcp();
    ended();
    next();
  };

  const onMessage = (m) => {
    if (goal.read(m)) return;
    switch (m.type) {
      case "tool_progress": if (s().tools.has(m.tool_use_id) && !m.heartbeat) emit({ type: "tool.progress", id: m.tool_use_id, seconds: Math.round(m.elapsed_time_seconds) }); return;
      case "prompt_suggestion": if (!turn) emit({ type: "suggest", text: oneLine(m.suggestion, 200) }); return;
      case "stream_event": return onStream(m);
      case "system": return onSystem(m);
      case "result": return onTurnEnd(m);
      case "assistant":
        if (m.parent_tool_use_id && m.message.model && m.message.model !== "<synthetic>") { // which model a subagent runs on: only its own messages say it
          const [by, job] = [...jobs].find(([, j]) => j.call === m.parent_tool_use_id) ?? [], model = m.message.model;
          if (job && job.model !== model) { job.model = model; if (s().minions.has(by)) emit({ type: "minion.update", id: by, model: family(model), modelId: model }); }
        }
        for (const [i, part] of m.message.content.entries()) {
          if (part.type === "tool_use") onCall(part, m.parent_tool_use_id);
          else if (part.type === "text" && m.parent_tool_use_id) { const by = jobOf(m.parent_tool_use_id); if (part.text.trim() && jobs.has(by)) emit({ type: "minion.text", id: by, key: `${m.uuid}:${i}`, text: part.text }); }
          // Text normally arrives through the stream. Messages made by Claude Code itself, such as API errors, do not.
          else if (part.type === "text" && m.message.model === "<synthetic>" && !m.parent_tool_use_id && !m.error && !turn?.stopped) emit({ type: "text", id: m.uuid, text: part.text, final: false });
        }
        return;
      case "user":
        if (m.isReplay) return taken(m.uuid);
        if (Array.isArray(m.message.content)) for (const part of m.message.content) if (part.type === "tool_result") onResult(part, m.tool_use_result, m.agent_id);
        return;
      case "rate_limit_event":
        if (m.rate_limit_info.status === "rejected") notice("error", `Usage limit reached.${m.rate_limit_info.resetsAt ? ` It resets at ${new Date(m.rate_limit_info.resetsAt * 1000).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}.` : ""}`, m.rate_limit_info.resetsAt && { until: m.rate_limit_info.resetsAt * 1000 });
        return readUsage(m.rate_limit_info.status !== "allowed");
      case "conversation_reset":
        stage.forget(); todo.clear(); lastPrompt = null; inContext = null;
        id = m.new_conversation_id;
        emit({ type: "tasks", list: [] });
        return onReset();
    }
  };

  const end = (detail) => {
    if (stage.closed) return;
    problem = detail; turn = null;
    clearTimeout(mcpTimer); clearInterval(watcher);
    const unread = [...steers.values(), ...later]; steers.clear(); later = [];
    stage.end(detail, unread);
  };

  // ------------------------------------------------------------------ what the person can do
  const cycle = (list, now) => list[(list.indexOf(now) + 1) % list.length];
  const idle = (what) => { if (turn) notice("info", `${what} waits until the agent is done.`); return !turn; };
  const actions = {
    ...stage.actions,
    order(order) {
      if (!turn && !s().resting && !later.length && !steers.size) return begin(order);
      if (order.shell) { later.push(order); return emit({ type: "queue", text: `! ${order.text}` }); }
      // Commands such as /compact cannot be read in the middle of a turn.
      if (turn && !turn.stopped && !turn.shell && !order.later && !isCommand(order.text)) return steer(order);
      later.push(order);
      emit({ type: "queue", text: order.text });
    },
    form(payload) {
      if (!signins.has(payload.id)) return stage.actions.form(payload);
      signins.delete(payload.id);
      emit({ type: "form.end", id: payload.id, ok: payload.ok === true });
      // The browser finishes the sign-in with Claude Code itself; watch for the result.
      if (payload.ok === true) for (const after of [3000, 10_000, 30_000, 90_000]) setTimeout(readMcp, after);
    },
    async mcp({ name, do: what }) {
      if (!s().mcp.some((m) => m.name === name)) return;
      const work = { reconnect: () => agent.reconnectMcpServer(name), enable: () => agent.toggleMcpServer(name, true), disable: () => agent.toggleMcpServer(name, false) }[what];
      if (work) await attempt(`Could not ${what} ${name}`, work);
      else if (what === "signin") await attempt(`Could not sign in to ${name}`, async () => {
        const reply = await agent.mcpAuthenticate?.(name); // works in SDK 0.3.356 but is missing from its types
        const url = reply?.requiresUserAction !== false && safeLink(reply?.authUrl), id = randomUUID();
        if (reply?.authUrl && !url) throw new Error("it did not give a web address");
        if (!url) return notice("info", reply ? `${name} needs no sign-in.` : "This version of Claude Code can only sign in from the terminal, with /mcp.");
        signins.set(id, name);
        emit({ type: "link", id, server: name, message: `Sign in to ${name} to use its tools.`, url });
      });
      await readMcp();
    },
    // Sends what is queued without waiting: running work moves to the background if it can, otherwise the turn stops.
    async now(order) {
      const busy = !!turn; if (order) actions.order(order);
      if (!busy || turn?.shell || (!steers.size && !later.length)) return;
      const movable = [...s().tools.values()].some((t) => t.kind === "run") || [...jobs.values()].some((j) => !j.back);
      if (!later.length && movable && (await moveAside().catch(() => false))) return;
      await actions.interrupt();
    },
    // Takes back what the agent has not read. A shell command comes back only when it is the only thing waiting.
    async recall({ page, text }) {
      if (typeof text === "string") { // only this one
        const said = (o) => (o.shell ? `! ${o.text}` : o.text) === text, at = later.findIndex(said); let one = at < 0 ? null : later.splice(at, 1)[0];
        if (!one) for (const [uuid, order] of [...steers]) if (said(order) && (await agent.cancelAsyncMessage?.(uuid).catch(() => false)) && steers.delete(uuid)) { one = order; break; }
        if (!one) return notice("info", "The agent has read it already.");
        return emit({ type: "queue.back", page, list: [text], images: one.images ?? [] });
      }
      const back = []; for (const [uuid, order] of [...steers]) if ((await agent.cancelAsyncMessage?.(uuid).catch(() => false)) && steers.delete(uuid)) back.push(order);
      const texts = later.filter((o) => !o.shell);
      if (texts.length || later.length !== 1 || back.length) { later = later.filter((o) => o.shell); back.push(...texts); } else back.push(...later.splice(0));
      if (!back.length) return notice("info", "The agent has read what was queued.");
      emit({ type: "queue.back", page, list: back.map((o) => (o.shell ? `! ${o.text}` : o.text)), images: back.flatMap((o) => o.images) });
    },
    async background() {
      if (turn?.shell) return notice("info", "A command of your own cannot move to the background here. Esc stops it.");
      if (![...s().tools.values()].some((t) => t.kind === "run") && ![...jobs.values()].some((j) => !j.back)) return notice("info", "Nothing that is running can move to the background.");
      await attempt("Could not move it to the background", moveAside);
    },
    async killAgents() {
      const mine = [...jobs].filter(([, j]) => j.kind === "agent" && j.back); if (!mine.length) return notice("info", "No subagents are running in the background.");
      await attempt("Could not stop them all", () => Promise.all(mine.map(([job]) => agent.stopTask(job)))); notice("info", `Stopped ${mine.length} ${mine.length === 1 ? "subagent" : "subagents"}.`);
    },
    // One of them, by the id that the page knows. The others and the agent itself go on.
    async stopAgent({ id: which }) {
      if (jobs.get(which)?.kind !== "agent") return notice("info", "That subagent is not running any more.");
      await attempt("Could not stop it", () => agent.stopTask(which));
    },
    // A background command, by the id that the page knows.
    async stopShell({ id: which }) {
      if (jobs.get(which)?.kind !== "shell") return notice("info", "That command is not running any more.");
      await attempt("Could not stop it", () => agent.stopTask(which));
    },
    async output({ id: which }) { const path = written.get(which); emit({ type: "spell.out", id: which, out: path ? resultText("Bash", await tail(path, 65536)) : "" }); },
    async think() {
      const on = s().loadout.think === false;
      await attempt("Could not change thinking", async () => { await agent.applyFlagSettings({ alwaysThinkingEnabled: on }); loadout({ think: on }); notice("info", `Thinking is ${on ? "on" : "off"} from your next message. Some models always think.`); });
    },
    async interrupt() {
      if (turn?.shell) return stopShell();
      if (!turn || turn.stopped) return;
      if (block?.kind === "text" && block.text.trim()) held = { id: block.id, text: block.text };
      release(false);
      turn.stopped = true;
      withdraw();
      emit({ type: "interrupt", keep: [...s().spells.keys()] });
      await attempt("Could not interrupt", () => agent.interrupt());
    },
    rest() { actions.order({ text: "/compact", images: [] }); },
    async model({ value }) {
      const listed = s().choices?.models ?? [];
      // Without a value, go round the newest model of each family.
      const firsts = listed.filter((m, i) => listed.findIndex((o) => o.name === m.name) === i);
      const pick = value ? listed.find((m) => m.value === value) : firsts[(firsts.findIndex((m) => m.name === s().loadout.model) + 1) % firsts.length];
      if (pick) await attempt("Could not change the model", async () => { await agent.setModel(pick.value); await readSettings(); });
    },
    async effort({ value }) {
      const levels = s().choices?.efforts ?? [], pick = value ?? cycle(levels, s().loadout.effort);
      if (!levels.length) return notice("info", "This model has no effort setting.");
      if (levels.includes(pick)) await attempt("Could not change the effort", async () => { await agent.applyFlagSettings({ effortLevel: pick }); await readSettings(); });
    },
    async mode({ value }) {
      const offered = s().choices?.modes ?? [], pick = value ?? cycle(offered, s().loadout.mode);
      if (!offered.includes(pick)) return;
      const mode = Object.keys(MODES).find((k) => MODES[k] === pick);
      await attempt("Could not change the permission mode", async () => { const now = (await agent.setPermissionMode(mode))?.mode ?? mode; loadout({ mode: MODES[now] ?? now }); });
    },
    async plan() { await actions.mode({ value: "Plan" }); },
    async haste() {
      if (!s().choices?.haste) return notice("info", "This model has no fast mode.");
      await attempt("Could not change fast mode", async () => {
        await agent.applyFlagSettings({ fastMode: !s().loadout.haste });
        const now = await agent.reinitialize();
        loadout({ haste: now.fast_mode_state !== undefined && now.fast_mode_state !== "off" });
        if (now.fast_mode_disabled_reason) notice("info", `Fast mode is not available: ${now.fast_mode_disabled_reason.replaceAll("_", " ")}.`);
      });
    },
    async usage() {
      await Promise.all([readContext(), readUsage(true)]);
      stage.actions.usage();
    },
    // Puts files back as they were before the last prompt, after a question. The conversation itself stays.
    async rewind() {
      if (!idle("Rewinding")) return;
      if (!lastPrompt) return say("There is nothing to rewind yet. Rewinding covers prompts sent since this session was opened here.");
      const { uuid, text } = lastPrompt, dry = await attempt("Could not rewind", () => agent.rewindFiles(uuid, { dryRun: true }));
      if (!dry) return;
      const count = dry.filesChanged?.length ?? 0;
      if (!dry.canRewind || !count) return say("There is nothing to rewind since the last prompt.");
      const reply = await wait({ type: "ask", id: randomUUID(), question: `Put ${count} ${count === 1 ? "file" : "files"} back to before "${oneLine(text, 60)}"?`, options: ["Put them back", "Leave them"], details: [dry.filesChanged.map((f) => shortPath(f, cwd)).join(", "), "Nothing changes"], multi: false, number: 1, of: 1 });
      if (reply?.index !== 0 || !idle("Rewinding")) return;
      const done = await attempt("Could not rewind", () => agent.rewindFiles(uuid));
      if (done?.canRewind) emit({ type: "rewind", to: `before "${oneLine(text, 60)}"` });
      else if (done) notice("warn", done.error ?? "Could not rewind.");
    },
  };

  // ------------------------------------------------------------------ go
  const finished = (async () => {
    try { for await (const m of agent) await onMessage(m); end("The Claude Code session ended."); } catch (error) { end(oneLine(error.message, 300)); }
  })();
  const ready = (async () => {
    const init = await agent.initializationResult();
    models = init.models;
    if (init.resumes_deferred_tool) throw new Error("It stopped in the middle of a tool call, which would run again.");
    let now = init.current_permission_mode;
    if (mode && now !== mode) {
      now = (await agent.setPermissionMode(mode))?.mode;
      if (now !== mode) throw new Error(`Claude Code would not start it in ${MODES[mode]} mode.`);
    }
    if (init.claude_code_version) emit({ type: "session", version: init.claude_code_version });
    loadout({ mode: MODES[now] ?? now, haste: init.fast_mode_state !== undefined && init.fast_mode_state !== "off" });
    offer(init.commands.map(({ name, description }) => ({ name, description: oneLine(description, 200) })));
    await attempt("Could not read the settings", readSettings);
    launch = { mode: now, model: model ?? s().loadout.modelId };
    await Promise.all([readContext(), readUsage(true), readBranch(), readMcp()]);
    if (stage.closed) return false;
    emit({ type: "connection", state: "live" });
    return true;
  })().catch((error) => { end(oneLine(error.message.replace("Claude Code returned an error result: ", ""), 300)); return false; });

  return {
    ready, snapshot: stage.snapshot, story: stage.story, full: stage.full,
    get id() { return id; },
    get problem() { return problem; },
    get launch() { return launch; }, // the model and mode it started with, before the person changed anything
    get busy() { return stage.busy(turn); },
    // Ends it in order: refuse what is still being asked, stop the work, let Claude Code write its files, then leave.
    async finish() {
      turn?.shell?.stop();
      const running = turn && !turn.shell && !stage.closed, active = stage.closed ? [] : [...jobs.keys()];
      leaving = true;
      if (turn) turn.stopped = true;
      withdraw();
      if (running) await within(2000, agent.interrupt());
      await within(2000, Promise.all(active.map((job) => agent.stopTask(job).catch(() => {}))));
      end("This session was closed.");
      wake?.();
      await within(4000, finished);
      agent.close();
    },
    act(name, payload) {
      if (stage.closed || leaving) return stage.tooLate(name, payload);
      if (!Object.hasOwn(actions, name)) return;
      Promise.resolve(actions[name](payload)).catch((error) => notice("error", error.message));
    },
    close() { turn?.shell?.stop(); end("worst-harness was stopped."); agent.close(); wake?.(); },
  };
}

// ------------------------------------------------------------------ this folder's sessions
const real = (path) => { try { return realpathSync(path); } catch { return path; } };
// The SDK lets two programs open one session and write to its file at the same time, without a warning. So ask
// Claude Code which sessions are open. When it cannot say, assume this one is.
const isOpenElsewhere = async (id) => {
  try {
    const { stdout } = await execute(claudeOf(), ["agents", "--json"], { env: agentEnv(), timeout: 10_000, maxBuffer: 8 * 1024 * 1024 });
    return JSON.parse(stdout).some((x) => x.sessionId === id);
  } catch { return true; }
};

export const connect = ({ cwd, model, language, addition, args, voice }) => ({
  async list(limit = 100) {
    const found = await listSessions({ dir: cwd, includeWorktrees: false, limit }), here = real(cwd);
    // Folders with similar names can share one place on disk, so check the folder of each session too.
    return found.filter((x) => !x.archived && x.cwd && real(x.cwd) === here)
      .map((x) => ({ id: x.sessionId, title: x.customTitle ?? x.summary, at: x.lastModified, branch: x.gitBranch }));
  },
  async reopen(id) {
    const [messages, fork, trip] = await Promise.all([getSessionMessages(id, { dir: cwd }), isOpenElsewhere(id), earlierClaude(id, cwd)]);
    return { options: { resume: id, fork, history: retell(messages, cwd), trip }, text: fork && "That session is or may be open in another Claude Code, so you are now in a copy of it. The original stays as it is." };
  },
  start: (options) => createSession({ cwd, model, language, addition, args, voice, ...options }),
});
