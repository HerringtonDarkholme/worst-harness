// Runs Codex through `codex app-server` and tells its story as the core events that src/core.js documents.
// Codex keeps the user's own sign-in and settings. This file never sends a looser approval or sandbox setting, and
// never approves a request by itself. If the user's settings let Codex's own reviewer decide, Codex does not ask here.
import { randomUUID } from "node:crypto";
import { realpathSync } from "node:fs";
import { createRpc } from "./rpc.js";
import { lastLine, oneLine, patchDiff, patchLines, outputNote, resultText, shortPath, toolDetail } from "./describe.js";
import { earlierCodex } from "./earlier.js";
import { formFields, safeLink } from "./forms.js";
import { partsOf } from "./request.js";
import { run } from "./find.js";
import { createStage, within } from "./stage.js";
import { exact, inOneLine } from "./visible.js";

const MOST = 100;
const SANDBOX = { readOnly: "Read only", workspaceWrite: "Workspace", dangerFullAccess: "Full access", externalSandbox: "External sandbox" };
const MCP = { connected: "connected", authenticationRequired: "needs-auth", failed: "failed", cancelled: "failed", disabled: "disabled" };
const real = (path) => { try { return realpathSync(path); } catch { return path; } };
// Codex wraps commands as `/bin/zsh -lc '...'`. Only the shells of the system are left out: another program of that name is part of what runs.
const plain = (command) => {
  const inner = String(command ?? "").match(/^(?:\/usr)?\/bin\/(?:zsh|bash|sh) -l?c (.*)$/s)?.[1];
  return !inner ? String(command ?? "") : /^'[^']*'$/s.test(inner) || /^"[^"\\$`]*"$/s.test(inner) ? inner.slice(1, -1) : inner;
};
const wordsOf = (content) => content.filter((c) => c.type === "text").map((c) => c.text).join("\n");
const rulesOf = ({ approvalPolicy, approvalsReviewer, sandbox }) => ({ approvalPolicy, approvalsReviewer, sandboxPolicy: sandbox });

// A finished step as events, for the live session and for a saved one.
const stepEvents = (item, cwd, tag = {}) => {
  const failed = item.status === "failed", stopped = item.status === "declined" || item.exitCode === -1; // -1: ended by an interrupt
  const out = resultText("Shell", item.aggregatedOutput ?? ""), more = out && { out }, close = (name, detail) => (stopped ? { type: "tool.end", ...tag, name, stopped: true } : failed ? { type: "tool.error", ...tag, name, ...more, detail: oneLine(detail, 200) } : { type: "tool.end", ...tag, name, ...more, ...(outputNote(item.aggregatedOutput) && { note: outputNote(item.aggregatedOutput) }) });
  switch (item.type) {
    case "commandExecution": return [close("Shell", `exit ${item.exitCode ?? "unknown"}: ${String(item.aggregatedOutput ?? "").trimEnd().split("\n").at(-1)}`)];
    case "fileChange": return failed || stopped ? [close("Edit", "The change could not be applied.")] : item.changes.map((c, i) => ({ type: "diff", ...tag, ...(i && { id: undefined }), file: shortPath(c.path, cwd), ...patchDiff(c) }));
    case "mcpToolCall": return [close(`${item.server}: ${item.tool}`, item.error?.message ?? "")];
    case "webSearch": return item.query ? [{ type: "scry", ...tag, query: item.query }, { type: "tool.end", ...tag, name: "WebSearch" }] : [];
    default: return [];
  }
};
const stepStart = (item, cwd) => ({
  commandExecution: () => ({ name: "Shell", detail: plain(item.command) }),
  fileChange: () => ({ name: "Edit", detail: item.changes.map((c) => shortPath(c.path, cwd)).join(", ") }),
  mcpToolCall: () => ({ name: `${item.server}: ${item.tool}`, detail: toolDetail(item.arguments ?? {}, cwd) }),
})[item.type]?.();

const retell = (turns, cwd) => {
  const events = [];
  for (const turn of turns) {
    for (const item of turn.items) {
      if (item.type === "userMessage") {
        const images = item.content.filter((c) => c.type === "image" || c.type === "localImage").length;
        events.push({ type: "prompt", id: item.id, text: wordsOf(item.content), ...(images && { images }) });
      } else if (item.type === "agentMessage" && item.text.trim()) events.push({ type: "text", id: item.id, text: item.text, final: item.phase !== "commentary" });
      else {
        const start = stepStart(item, cwd), done = stepEvents(item, cwd, { id: item.id });
        if (start && item.type !== "fileChange") events.push({ type: "tool", id: item.id, ...start, done: true });
        events.push(...done);
      }
    }
    if (turn.status === "interrupted") events.push({ type: "interrupt" });
  }
  return events;
};
const latestOf = (events) => (events.length <= MOST ? events : [{ type: "text", id: "left-out", from: "app", text: `${events.length - MOST} older entries of this session are not shown here.`, final: true }, ...events.slice(-MOST)]);

function createSession({ cwd, model, language, addition, args, voice, broadcast, resume, fork, rules, effort, history, trip, onTurnEnd: ended = () => {} }) {
  const stage = createStage({ cwd, agent: "codex", broadcast, history, trip });
  const { s, emit, notice, say, wait, withdraw, rate, readBranch, loadout } = stage;
  const items = new Map(); // running steps: item id -> item
  const asked = new Map(); // Codex's open requests: request id -> AbortController
  const steers = new Map(); // messages sent into the running turn that Codex has not read yet: uuid -> order
  const signins = new Map(); // sign-in links on screen: link id -> MCP server
  const lines = new Map(); // when a running command last showed its output: item id -> {sent, since}
  const reports = new Map(); // the last message of each subagent
  const helpers = new Map(); // the running turn of each subagent: its thread -> turn id
  let id = "", problem = "", launch = {}, later = [], turn = null, block = null, held = null, models = [], pending = {}, mcpTimer = null, leaving = false, live = false;

  const attempt = async (what, fn) => { try { return await fn(); } catch (error) { if (!stage.closed) notice("warn", `${what}: ${oneLine(error.message, 300)}`); } };
  const release = (final) => { if (held) { const e = held; held = null; emit({ type: "text", ...e, final }); } };
  const think = (on) => { if (s().thinking !== on) emit({ type: "thinking", on }); };

  // ------------------------------------------------------------------ messages in
  const input = ({ text, images }) => [...images.map(({ media, data }) => ({ type: "image", url: `data:${media};base64,${data}` })), ...(text.trim() ? [{ type: "text", text, text_elements: [] }] : [])];
  const beginShell = async (order) => {
    const mine = (turn = { shell: stage.shell(order) }), note = await mine.shell.done;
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
    const uuid = randomUUID(), mine = (turn = { uuid });
    if (!order.quiet) stage.tell(uuid, order);
    const settings = pending;
    pending = {};
    mine.starting = rpc.ask("turn/start", { threadId: id, input: input(order), clientUserMessageId: uuid, ...settings }).then((r) => { mine.id = r.turn.id; }, (error) => {
      pending = { ...settings, ...pending };
      if (turn === mine) onTurnEnd({ status: "failed", error });
    });
  };
  const next = () => { if (!turn && !leaving && !s().resting && later.length) begin(later.shift()); };
  // Codex reads a message sent during a turn at its next step, and then lists it among the turn's items.
  const steer = async (order) => {
    const uuid = randomUUID(), mine = turn;
    steers.set(uuid, order);
    emit({ type: "queue", text: order.text });
    await mine.starting;
    try {
      if (turn !== mine || mine.stopped) throw new Error("The turn is over.");
      await rpc.ask("turn/steer", { threadId: id, expectedTurnId: mine.id, input: input(order), clientUserMessageId: uuid });
    } catch {
      // Not every turn can be steered. Then the message waits for the next one.
      if (steers.delete(uuid)) { later.push(order); next(); }
    }
  };
  const taken = (uuid) => { const order = steers.get(uuid); if (order) { steers.delete(uuid); stage.tell(uuid, order); } };
  const compact = async () => {
    turn = { compacting: true };
    emit({ type: "rest.start" });
    await rpc.ask("thread/compact/start", { threadId: id }).catch((error) => { turn = null; emit({ type: "rest.end" }); notice("warn", `Could not compact: ${error.message}`); next(); });
  };

  // ------------------------------------------------------------------ questions
  const byOf = (thread) => (thread && thread !== id ? { by: thread } : {});
  const gate = async (p, signal, e) => {
    const reply = await wait({ type: "gate.ask", id: randomUUID(), ...(p.reason && { reason: oneLine(p.reason, 300) }), ...byOf(p.threadId), ...e }, signal);
    if (reply?.comment) actions.order({ text: reply.comment, images: [] });
    return reply?.choice === "always" && !e.always ? "allow" : reply?.choice ?? null;
  };
  const pathOf = (path) => exact(inOneLine(shortPath(path, cwd)));
  const headOf = ({ path, kind }) => `${pathOf(path)}${{ add: " (new file)", delete: " (deleted)" }[kind.type] ?? (kind.move_path ? ` (moves to ${pathOf(kind.move_path)})` : "")}`;
  // Where it happens, when that is not simply this folder on this computer.
  const where = (p) => [p.cwd && real(p.cwd) !== real(cwd) && `Runs in ${pathOf(p.cwd)}.`, p.environmentId && p.environmentId !== "local" && `Runs in the environment ${exact(p.environmentId)}.`];
  const KIND = { command: "", humanCommand: "A command that a person typed, not Codex.", writeStdin: "Types into a command that is already running." };
  const placeOf = ({ type, path, pattern, value }) => {
    if (type === "path") return pathOf(path);
    if (type === "glob_pattern") return exact(inOneLine(pattern));
    const known = { root: "the whole disk", minimal: "the system files that programs need", project_roots: "the project folder", tmpdir: "the temporary folder", slash_tmp: "/tmp" }[value?.kind];
    return known ? `${known}${value.subpath ? ` (${pathOf(value.subpath)})` : ""}` : exact(JSON.stringify(value ?? { type, path, pattern }));
  };
  const DECISION = { allow: "accept", always: "acceptForSession", deny: "decline" };
  const answers = {
    async "item/commandExecution/requestApproval"(p, signal) {
      const net = p.networkApprovalContext, command = plain(p.command), flags = [p.kind && (KIND[p.kind] ?? `kind: ${JSON.stringify(p.kind)}`), ...where(p)];
      const choice = await gate(p, signal, net
        ? { tool: "Network", ...partsOf({ detail: exact(inOneLine(`${net.protocol}://${net.host}`)), flags, ...(command && { input: { command: exact(command) } }) }), always: `allow ${exact(inOneLine(net.host))} for this session` }
        : { tool: "Shell", ...partsOf({ detail: exact(command) || "Run a command", flags: [!command && "Codex did not say which command.", ...flags] }), always: "allow this command for this session" });
      return { decision: DECISION[choice] ?? "cancel" };
    },
    async "item/fileChange/requestApproval"(p, signal) {
      const changes = items.get(p.itemId)?.changes ?? [];
      const detail = p.grantRoot ? `Write anywhere in ${pathOf(p.grantRoot)}` : changes.map((c) => pathOf(c.path)).join(", ") || "Change files", one = changes.length === 1 && !p.grantRoot && changes[0].kind;
      const lines = changes.flatMap((c) => [...(one ? [] : [headOf(c)]), ...patchLines(c)]);
      const flags = [!changes.length && "Codex did not say what it changes.", one && { add: "A new file.", delete: "Deletes the file." }[one.type], one && one.move_path && `Moves it to ${pathOf(one.move_path)}.`];
      const choice = await gate(p, signal, { tool: "Edit", ...partsOf({ detail, flags, ...(changes.length && { lines }) }), always: "allow changes to these files for this session" });
      return { decision: DECISION[choice] ?? "cancel" };
    },
    async "item/permissions/requestApproval"(p, signal) {
      const { network, fileSystem: files } = p.permissions, access = { read: new Set(files?.read?.map(pathOf)), write: new Set(files?.write?.map(pathOf)), deny: new Set() };
      for (const e of files?.entries ?? []) (access[e.access] ??= new Set()).add(placeOf(e.path));
      const said = Object.entries(access).filter(([, list]) => list.size).map(([what, list]) => `${{ read: "Read", write: "Write", deny: "No access to" }[what] ?? exact(inOneLine(what))} ${[...list].join(", ")}`);
      const choice = await gate(p, signal, { tool: "Permissions", ...partsOf({ detail: [network?.enabled && "Use the network", ...said].filter(Boolean).join(". ") || "More access", flags: where(p) }), always: "allow this for the whole session" });
      const given = choice === "allow" || choice === "always";
      return { permissions: given ? { ...(network && { network }), ...(files && { fileSystem: files }) } : {}, scope: choice === "always" ? "session" : "turn" };
    },
    async "item/tool/requestUserInput"(p, signal) {
      const given = {}, list = p.questions.filter((q) => !q.isSecret);
      // The page keeps a log of answers, so a password cannot be typed there.
      if (list.length < p.questions.length) notice("warn", "Codex asked for a secret, which cannot be entered here.");
      for (let i = 0; i < list.length; i++) {
        const q = list[i], options = q.options ?? [], reply = await wait({ type: "ask", id: randomUUID(), question: q.question, header: q.header, options: options.map((o) => o.label), details: options.map((o) => o.description), multi: false, number: i + 1, of: list.length }, signal);
        if (!reply) break;
        if (reply.back) { i -= 2; continue; } // the answers so far stay until they are given anew
        given[q.id] = { answers: [reply.text ?? options[reply.index].label] };
      }
      return { answers: given };
    },
    async "mcpServer/elicitation/request"(p, signal) {
      const reply = (action, content = null) => ({ action, content, _meta: null }), server = p.serverName, { message } = p;
      if (p._meta?.codex_approval_kind === "mcp_tool_call") {
        const given = p._meta.tool_params, input = given && typeof given === "object" ? given : given === undefined || given === null ? null : { input: given };
        const choice = await gate(p, signal, { tool: `${server}: ${p._meta.tool_name ?? "tool"}`, ...partsOf({ detail: message, input, flags: [!input && "Codex did not say with which arguments."] }) });
        return reply(choice === "allow" ? "accept" : choice === "deny" ? "decline" : "cancel", choice === "allow" ? {} : null);
      }
      if (p.mode === "url") {
        const url = safeLink(p.url);
        if (!url) { notice("warn", `${server} asked to open something that is not a web page. It was refused.`); return reply("decline"); }
        const answer = await wait({ type: "link", id: randomUUID(), server, message, url }, signal);
        return reply(!answer ? "cancel" : answer.ok ? "accept" : "decline");
      }
      if (p.mode !== "form") return reply("decline");
      const answer = await wait({ type: "form", id: randomUUID(), server, message, fields: formFields(p.requestedSchema) }, signal);
      return !answer ? reply("cancel") : answer.ok ? reply("accept", answer.values) : reply("decline");
    },
  };
  const onRequest = async ({ id: request, method, params }) => {
    if (!Object.hasOwn(answers, method)) return rpc.refuse(request, "worst-harness does not support this request.");
    const control = new AbortController();
    asked.set(request, control);
    if (leaving) control.abort();
    let result = null;
    try { result = await answers[method](params, control.signal); } catch (error) { notice("warn", `Codex asked something that could not be shown: ${error.message}`); }
    // Without an answer here, Codex has already dropped the request itself.
    if (!asked.delete(request)) return;
    if (result) rpc.reply(request, result); else rpc.refuse(request, "It could not be shown to the user.");
  };

  // ------------------------------------------------------------------ gauges and settings
  const showLimits = (r) => {
    const e = { type: "usage" };
    for (const w of [r?.primary, r?.secondary]) {
      const key = { 300: "mana", 10080: "week" }[w?.windowDurationMins];
      if (!key) continue;
      e[key] = 1 - w.usedPercent / 100;
      if (w.resetsAt) e[`${key}Reset`] = w.resetsAt * 1000;
    }
    if (Object.keys(e).some((k) => k !== "type" && e[k] !== s()[k])) emit(e);
    if (r?.planType && r.planType !== s().session.plan) emit({ type: "session", plan: r.planType });
  };
  const readUsage = async () => { try { showLimits((await rpc.ask("account/rateLimits/read", {})).rateLimits); } catch { /* not every sign-in has limits */ } };
  const readMcp = (wait = 0) => {
    clearTimeout(mcpTimer);
    mcpTimer = setTimeout(async () => {
      try {
        const found = [];
        for (let cursor = null, page = 0; page < 10; page++) {
          const r = await rpc.ask("mcpServerStatus/list", { detail: "toolsAndAuthOnly", threadId: id, cursor });
          found.push(...r.data);
          if (!(cursor = r.nextCursor)) break;
        }
        if (stage.closed) return;
        const list = found.map((m) => ({ name: m.name, status: MCP[m.runtimeStatus] ?? (m.authStatus === "notLoggedIn" ? "needs-auth" : "pending"), tools: Object.keys(m.tools).length }));
        if (JSON.stringify(list) !== JSON.stringify(s().mcp)) emit({ type: "mcp", list });
      } catch { /* the list keeps its last state */ }
    }, wait);
  };
  const current = () => models.find((m) => m.model === s().loadout.modelId);
  const fast = () => current()?.serviceTiers.find((t) => t.name === "Fast")?.id;
  const offer = () => emit({
    type: "choices", modes: [], haste: !!fast(), commands: [{ name: "compact", description: "Compact the conversation" }, { name: "goal", description: "Keep working until this is true" }],
    models: models.map((m) => ({ value: m.model, label: m.displayName, name: m.displayName })), efforts: current()?.supportedReasoningEfforts.map((e) => e.reasoningEffort) ?? [],
  });
  const showSettings = ({ model: name, effort: level, serviceTier, approvalPolicy, approvalsReviewer, sandboxPolicy }) => {
    const changed = name !== s().loadout.modelId;
    loadout({ modelId: name, model: models.find((m) => m.model === name)?.displayName ?? name, effort: level ?? "none", mode: SANDBOX[sandboxPolicy?.type] ?? "Custom" });
    loadout({ haste: !!fast() && serviceTier === fast() });
    const policy = typeof approvalPolicy === "string" ? approvalPolicy : "custom rules";
    const approvals = { never: "Never asks", untrusted: "Asks unless trusted", "on-request": "Asks when needed" }[policy] ?? policy;
    const text = approvalsReviewer && approvalsReviewer !== "user" && policy !== "never" ? `${approvals}, answered by Codex's own reviewer` : approvals;
    if (text !== s().session.approvals) emit({ type: "session", approvals: text });
    if (changed) offer();
  };

  // ------------------------------------------------------------------ messages out
  const endMinion = (thread, ok, result) => { if (s().minions.has(thread)) emit({ type: "minion.end", id: thread, ok, result: `${result || reports.get(thread) || (ok ? "Done" : "Stopped")}`.trim().slice(0, 20_000) }); };
  const onItem = (item, done) => {
    if (item.type !== "agentMessage" && item.type !== "userMessage") release(false);
    switch (item.type) {
      case "userMessage": return taken(item.clientId);
      case "agentMessage":
        if (!done) { release(false); block = { id: item.id, text: "", sent: 0 }; return; }
        if (block?.id === item.id) block = null;
        if (item.text.trim()) held = { id: item.id, text: item.text };
        return;
      case "reasoning": return think(!done);
      case "contextCompaction":
        if (!done && !s().resting) emit({ type: "rest.start", ...(s().tokens && { before: s().tokens }) });
        if (done && s().resting) emit({ type: "rest.end", ok: true });
        return;
      case "subAgentActivity":
        if (item.kind === "started" && !s().minions.has(item.agentThreadId)) emit({ type: "minion.start", id: item.agentThreadId, name: item.agentPath.split("/").at(-1) || "agent", task: "" });
        else if (item.kind === "completed" || item.kind === "interrupted") endMinion(item.agentThreadId, item.kind === "completed", item.kind === "interrupted" ? "Stopped" : undefined);
        return;
      case "collabAgentToolCall":
        if (done && item.tool === "spawnAgent") for (const thread of item.receiverThreadIds) if (!s().minions.has(thread)) emit({ type: "minion.start", id: thread, name: "agent", task: oneLine(item.prompt, 160) });
        for (const [thread, state] of Object.entries(item.agentsStates ?? {})) if (done && !["pendingInit", "running"].includes(state.status)) endMinion(thread, state.status === "completed", state.message);
        return;
    }
    const start = stepStart(item, cwd);
    if (!done) { if (start) { items.set(item.id, item); emit({ type: "tool", id: item.id, ...start }); } return; }
    items.delete(item.id);
    if (s().spells.has(item.id)) emit({ type: "spell.end", id: item.id, ok: item.exitCode === 0, detail: `exit ${item.exitCode ?? "unknown"}` });
    else for (const e of stepEvents(item, cwd, { id: item.id })) emit(e);
    if (item.type === "commandExecution") readBranch();
  };
  const onTurnEnd = ({ status, error }) => {
    if (!turn) return;
    const stopped = turn.stopped || status === "interrupted", ok = status === "completed" && !stopped, { compacting } = turn;
    think(false); release(true);
    turn = null; block = null; rate.clear();
    if (s().resting) emit({ type: "rest.end", ok: true });
    if (s().goal && ok && !compacting) emit({ type: "goal.check", checks: s().goal.checks + 1, reason: "" });
    if (s().quest) emit({ type: "quest.end", ok });
    const detail = !ok && !stopped ? oneLine(error?.message ?? status, 400) : "";
    if (!compacting || detail) emit({ type: "turn.end", ok, reason: stopped ? "interrupted" : ok ? "done" : "error", ...(detail && { detail }) });
    // A command that is still running after its turn has become a background shell.
    for (const [key, item] of items) if (item.type === "commandExecution" && !s().spells.has(key)) emit({ type: "spell.start", id: key, name: plain(item.command) }); else if (item.type !== "commandExecution") items.delete(key);
    later.unshift(...steers.values());
    steers.clear();
    readUsage(); readBranch(); ended();
    next();
  };
  // Codex checks its goal after every turn and simply goes on while it does not hold.
  const onGoal = ({ objective, status }) => {
    const text = oneLine(objective, 400), now = s().goal;
    if (status === "active") { if (now?.text !== text) emit({ type: "goal.set", text }); return; }
    if (status === "paused") return notice("info", "The goal is paused. Send /goal resume to go on.");
    if (now) emit({ type: "goal.end", met: status === "complete", checks: now.checks, reason: { blocked: "Codex cannot get further by itself.", usageLimited: "The usage limit was reached.", budgetLimited: "The goal used up its budget." }[status] ?? "" });
  };
  const goalOrder = (text) => {
    const words = text.replace(/^\/goal\s*/, "").trim(), ask = (method, more) => attempt("Could not change the goal", () => rpc.ask(method, { threadId: id, ...more }));
    if (!words) return say(s().goal ? `The goal: ${s().goal.text}` : "No goal is set. Write /goal and what should be true at the end.");
    if (/^(clear|stop|off|cancel)$/i.test(words)) return ask("thread/goal/clear");
    if (/^(pause|resume)$/i.test(words)) return ask("thread/goal/set", { status: /pause/i.test(words) ? "paused" : "active" });
    emit({ type: "prompt", id: randomUUID(), text });
    return ask("thread/goal/set", { objective: words, status: "active" });
  };
  // A subagent is a thread of its own. What it says and does arrives like the steps of the main one.
  const onHelper = (method, { threadId: by, turn: its, item }) => {
    if (method === "turn/started") helpers.set(by, its.id); else if (method === "turn/completed") helpers.delete(by); if (method === "item/completed" && item?.type === "agentMessage") reports.set(by, item.text); if (!item || !s().minions.has(by)) return;
    if (item.type === "agentMessage") { if (method === "item/completed" && item.text.trim()) emit({ type: "minion.text", id: by, key: item.id, text: item.text }); return; }
    const start = method === "item/started" && stepStart(item, cwd); if (start) emit({ type: "tool", id: item.id, by, ...start }); if (method === "item/completed") for (const e of stepEvents(item, cwd, { id: item.id, by })) emit(e);
  };
  const onNotice = (method, p) => {
    if (stage.closed) return;
    if (p.threadId && id && p.threadId !== id) {
      onHelper(method, p);
      if (method === "turn/completed") endMinion(p.threadId, p.turn.status === "completed", p.turn.status === "interrupted" ? "Stopped" : undefined);
      if (method !== "serverRequest/resolved") return;
    }
    switch (method) {
      case "turn/started":
        if (!turn) { turn = {}; emit({ type: "turn.start" }); }
        turn.id = p.turn.id;
        break;
      case "turn/completed": if (!turn?.id || turn.id === p.turn.id) onTurnEnd(p.turn); break;
      case "item/started": if (!turn?.stopped || p.item.type === "userMessage") onItem(p.item, false); break;
      case "item/completed": onItem(p.item, true); break;
      case "item/agentMessage/delta":
        if (turn?.stopped) break;
        if (block?.id !== p.itemId) block = { id: p.itemId, text: "", sent: 0 };
        block.text += p.delta; rate.text(p.delta.length);
        if (Date.now() - block.sent > 60) { block.sent = Date.now(); emit({ type: "text.stream", id: block.id, text: block.text }); }
        break;
      case "item/commandExecution/outputDelta": {
        const line = lastLine(p.delta, 120), at = lines.get(p.itemId);
        if (line && (!at || Date.now() - at.sent > 400) && (s().tools.has(p.itemId) || s().spells.has(p.itemId))) { lines.set(p.itemId, { sent: Date.now(), since: at?.since ?? Date.now() }); emit({ type: "tool.progress", id: p.itemId, line, seconds: Math.round((Date.now() - (at?.since ?? Date.now())) / 1000) }); }
        break;
      }
      case "thread/goal/updated": onGoal(p.goal); break;
      case "thread/goal/cleared": if (s().goal) emit({ type: "goal.end", met: false, cleared: true, checks: s().goal.checks, reason: "" }); break;
      case "item/fileChange/patchUpdated": if (items.has(p.itemId)) items.get(p.itemId).changes = p.changes; break;
      case "turn/plan/updated": {
        const list = p.plan.map((t) => ({ text: t.step, done: t.status === "completed", active: t.status === "inProgress" }));
        emit({ type: "tasks", list, ...(s().quest && list.length && { quest: list.filter((t) => !t.done).length / list.length }) });
        break;
      }
      case "thread/tokenUsage/updated": {
        const { last, modelContextWindow: window } = p.tokenUsage;
        rate.settle(last.outputTokens - last.reasoningOutputTokens);
        if (window) emit({ type: "usage", health: Math.max(0, 1 - last.totalTokens / window), tokens: last.totalTokens, window });
        break;
      }
      case "account/rateLimits/updated": showLimits(p.rateLimits); break;
      case "thread/settings/updated": if (models.length) showSettings({ ...p.threadSettings, ...("model" in pending && { model: pending.model }), ...("effort" in pending && { effort: pending.effort }), ...("serviceTier" in pending && { serviceTier: pending.serviceTier }) }); break;
      case "serverRequest/resolved": { const control = asked.get(p.requestId); asked.delete(p.requestId); control?.abort(); break; }
      case "mcpServer/startupStatus/updated": readMcp(500); break;
      case "mcpServer/oauthLogin/completed":
        for (const [link, name] of signins) if (name === p.name) { signins.delete(link); emit({ type: "withdraw", id: link }); }
        if (!p.success) notice("warn", `Could not sign in to ${p.name}.`);
        readMcp();
        break;
      case "item/autoApprovalReview/completed": if (p.review.status !== "approved") notice("warn", `Codex's own reviewer did not allow a step (${p.review.status}). ${p.review.rationale ?? ""}`); break;
      case "error": if (p.willRetry) emit({ type: "retry", attempt: s().retry ? s().retry.attempt + 1 : 1, of: null, wait: null, reason: oneLine(p.error.message, 160) }); break;
      case "guardianWarning": notice("warn", p.message); break;
      case "model/rerouted": emit({ type: "swap", from: p.fromModel ?? s().loadout.model, to: p.toModel, reason: "" }); break;
    }
  };

  const end = (detail) => {
    if (stage.closed) return;
    problem ||= detail; turn = null;
    clearTimeout(mcpTimer);
    const unread = [...steers.values(), ...later]; steers.clear(); later = [];
    stage.end(detail, unread);
  };

  // ------------------------------------------------------------------ what the person can do
  // Settings travel with the next prompt, so changing one costs nothing.
  const set = (change, shown) => { Object.assign(pending, change); loadout(shown); };
  const fixed = () => notice("info", "Codex's approval and sandbox settings come from its own configuration and stay as they are.");
  const actions = {
    ...stage.actions,
    order(order) {
      if (order.shell && (turn || s().resting || later.length)) { later.push(order); return emit({ type: "queue", text: `! ${order.text}` }); }
      if (order.text.trim() === "/compact") return actions.rest();
      if (/^\/goal\b/.test(order.text.trim())) return goalOrder(order.text.trim());
      if (!turn && !s().resting && !later.length) return begin(order);
      if (turn && !turn.stopped && !turn.shell && !turn.compacting && !order.later) return steer(order);
      later.push(order);
      emit({ type: "queue", text: order.text });
    },
    async now(order) {
      const busy = !!turn; if (order) actions.order(order);
      if (busy && !turn?.shell && (steers.size || later.length)) await actions.interrupt();
    },
    // Takes back what the agent has not read. A shell command comes back only when it is the only thing waiting.
    async recall({ page, text }) {
      if (typeof text === "string") { // only this one
        const said = (o) => (o.shell ? `! ${o.text}` : o.text) === text, at = later.findIndex(said); let one = at < 0 ? null : later.splice(at, 1)[0];
        if (!one) return notice("info", "The agent has read it already.");
        return emit({ type: "queue.back", page, list: [text], images: one.images ?? [] });
      }
      const back = []; /* Codex cannot give back a message it was sent during a turn */
      const texts = later.filter((o) => !o.shell);
      if (texts.length || later.length !== 1 || back.length) { later = later.filter((o) => o.shell); back.push(...texts); } else back.push(...later.splice(0));
      if (!back.length) return notice("info", "The agent has read what was queued.");
      emit({ type: "queue.back", page, list: back.map((o) => (o.shell ? `! ${o.text}` : o.text)), images: back.flatMap((o) => o.images) });
    },
    async interrupt() {
      if (turn?.shell) return stopShell();
      const mine = turn;
      if (!mine || mine.stopped) return;
      if (block?.text.trim()) held = { id: block.id, text: block.text };
      release(false);
      mine.stopped = true;
      withdraw();
      emit({ type: "interrupt", keep: [...s().spells.keys()] });
      await mine.starting;
      // Codex would take an active goal up again at once, so the goal has to pause before the turn stops.
      if (s().goal) await within(1000, rpc.ask("thread/goal/set", { threadId: id, status: "paused" }).catch(() => {}));
      if (turn === mine && mine.id) await attempt("Could not interrupt", () => rpc.ask("turn/interrupt", { threadId: id, turnId: mine.id }));
    },
    async stopAgent({ id: which }) {
      if (!helpers.has(which)) return notice("info", "That subagent is not running any more.");
      await attempt("Could not stop it", () => rpc.ask("turn/interrupt", { threadId: which, turnId: helpers.get(which) }));
    },
    rest() { if (turn) notice("info", "Compacting waits until the agent is done."); else return compact(); },
    model({ value }) {
      const at = models.findIndex((m) => m.model === s().loadout.modelId), pick = value ? models.find((m) => m.model === value) : models[(at + 1) % models.length];
      if (!pick) return;
      const levels = pick.supportedReasoningEfforts.map((e) => e.reasoningEffort), effort = levels.includes(s().loadout.effort) ? s().loadout.effort : pick.defaultReasoningEffort;
      set({ model: pick.model, effort }, { modelId: pick.model, model: pick.displayName, effort });
      offer();
    },
    effort({ value }) {
      const levels = s().choices?.efforts ?? [], pick = value ?? levels[(levels.indexOf(s().loadout.effort) + 1) % levels.length];
      if (levels.includes(pick)) set({ effort: pick }, { effort: pick });
    },
    haste() {
      if (!fast()) return notice("info", "This model has no fast mode.");
      const on = !s().loadout.haste;
      set({ serviceTier: on ? fast() : "default" }, { haste: on });
    },
    mode: fixed,
    plan: () => notice("info", "Plan mode is not available for Codex here."),
    rewind: () => notice("info", "Codex cannot put files back."),
    async usage() { await readUsage(); stage.actions.usage(); },
    form(payload) {
      if (!signins.has(payload.id)) return stage.actions.form(payload);
      if (payload.ok !== true) signins.delete(payload.id);
      emit({ type: "form.end", id: payload.id, ok: payload.ok === true });
    },
    async mcp({ name, do: what }) {
      if (!s().mcp.some((m) => m.name === name)) return;
      if (what === "enable" || what === "disable") return notice("info", "Codex turns MCP servers on and off only in its own configuration.");
      if (what === "reconnect") await attempt("Could not reload the MCP servers", () => rpc.ask("config/mcpServer/reload"));
      if (what === "signin") await attempt(`Could not sign in to ${name}`, async () => {
        const url = safeLink((await rpc.ask("mcpServer/oauth/login", { name, threadId: id })).authorizationUrl), link = randomUUID();
        if (!url) throw new Error("it did not give a web address");
        signins.set(link, name);
        emit({ type: "link", id: link, server: name, message: `Sign in to ${name} to use its tools.`, url });
      });
      readMcp(500);
    },
  };

  // ------------------------------------------------------------------ go
  const rpc = createRpc({ program: "codex", before: ["app-server"], label: "Codex", cwd, args, onNotice, onRequest, onClose: end });
  const opened = rpc.ask("initialize", { clientInfo: { name: "worst_harness", title: "worst-harness", version: "0.1.2" }, capabilities: { experimentalApi: false, requestAttestation: false } }).then((r) => { rpc.tell("initialized"); return r; });
  opened.catch(() => {});
  const ready = (async () => {
    const version = (await opened).userAgent?.match(/\/(\d[\w.-]*)/)?.[1];
    const extra = [voice?.start(), language && `Always answer in this language: ${language}. Code, commands and file names stay as they are.`, addition].filter(Boolean).join("\n\n"), how = { cwd, ...(model && { model }), ...(extra && { developerInstructions: extra }) };
    const started = resume ? await rpc.ask(fork ? "thread/fork" : "thread/resume", { threadId: resume, ...how }) : await rpc.ask("thread/start", how);
    id = started.thread.id;
    models = (await rpc.ask("model/list", {})).data.filter((m) => !m.hidden);
    if (version) emit({ type: "session", version });
    let now = { ...rulesOf(started), model: started.model, effort: started.reasoningEffort, serviceTier: started.serviceTier };
    // A saved session can carry other rules than this launch. The rules of the launch stay in force.
    if (rules && JSON.stringify(rulesOf(started)) !== JSON.stringify(rules)) { Object.assign(pending, rules); now = { ...now, ...rules }; }
    if (effort && effort !== now.effort) { pending.effort = effort; now.effort = effort; }
    showSettings(now);
    launch = { rules: rules ?? rulesOf(started), model: model ?? started.model, effort: effort ?? started.reasoningEffort };
    await Promise.all([readUsage(), readBranch()]);
    readMcp();
    if (stage.closed) return false;
    live = true;
    emit({ type: "connection", state: "live" });
    // What the person wrote while Codex was starting: the first message begins the work, the others wait behind it.
    const early = later; later = [];
    for (const order of early) if (order === early[0] || /^\/(?:compact|goal)\b/.test(order.text.trim())) await actions.order(order); else later.push(order);
    next();
    return true;
  })().catch((error) => { end(oneLine(error.message, 300)); rpc.close(); return false; });

  return {
    ready, opened, ask: rpc.ask, snapshot: stage.snapshot, story: stage.story, full: stage.full,
    get id() { return id; },
    get problem() { return problem; },
    get launch() { return launch; },
    get busy() { return stage.busy(turn); },
    async finish() {
      const mine = !stage.closed && turn;
      leaving = true;
      if (mine) mine.stopped = true;
      mine?.shell?.stop?.();
      withdraw();
      if (mine?.id) await within(2000, rpc.ask("turn/interrupt", { threadId: id, turnId: mine.id }));
      end("This session was closed.");
      await rpc.close();
    },
    act(name, payload) {
      if (stage.closed || leaving) return stage.tooLate(name, payload);
      if (!Object.hasOwn(actions, name)) return;
      if (!live && (name === "order" || name === "now")) { if (payload) { later.push(payload); emit({ type: "queue", text: `${payload.shell ? "! " : ""}${payload.text}` }); } return; }
      if (!live && name !== "recall") return notice("info", "Codex is still starting.");
      Promise.resolve(actions[name](payload)).catch((error) => notice("error", error.message));
    },
    close() { turn?.shell?.stop(); end("worst-harness was stopped."); rpc.close(); },
  };
}

// ------------------------------------------------------------------ this folder's sessions
// Codex keeps the file of an open session open, so ask the system whether any program has it.
const isOpenElsewhere = async (path) => {
  if (!path) return true;
  try { return !!(await run("lsof", ["-t", "--", path], { timeout: 10_000 })).stdout.trim(); } catch (error) { return error.code !== 1; }
};

export const connect = ({ cwd, model, language, addition, args, voice }) => {
  let latest;
  const paths = new Map(), here = real(cwd);
  return {
    async list() {
      await latest.opened;
      const { data } = await latest.ask("thread/list", { cwd: [...new Set([cwd, here])], limit: 50, sortKey: "updated_at", archived: false, sourceKinds: ["cli", "vscode", "appServer"] });
      return data.filter((t) => real(t.cwd) === here && !t.parentThreadId && !t.ephemeral).map((t) => {
        paths.set(t.id, t.path);
        return { id: t.id, title: t.name ?? t.preview, at: t.updatedAt * 1000, branch: t.gitInfo?.branch };
      });
    },
    async reopen(id) {
      const [{ thread }, fork] = await Promise.all([latest.ask("thread/read", { threadId: id, includeTurns: true }), isOpenElsewhere(paths.get(id))]);
      const events = retell(thread.turns, cwd), helpers = thread.turns.some((t) => t.items.some((x) => x.type === "subAgentActivity" || x.type === "collabAgentToolCall"));
      return { options: { resume: id, fork, history: latestOf(events), trip: earlierCodex(events, helpers, cwd) }, text: fork && "That session is or may be open in another Codex, so you are now in a copy of it. The original stays as it is." };
    },
    start(options) {
      const session = createSession({ cwd, model, language, addition, args, voice, ...options });
      latest = latest ?? session;
      session.ready.then((ok) => { if (ok) latest = session; });
      return session;
    },
  };
};
