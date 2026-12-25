// A pretend `fx` for tests: it speaks ACP like fx 0.0.21, in the order that was recorded from the real one, and never reaches a model or an account.
//   writeFx(folder)   puts the program there and gives its path. It writes what it was started with and what it was sent into folder/fx-heard, one JSON text a line
//   A prompt that is JSON is a list of steps it goes through:
//     {update}   a session/update       {hook: [type, data, more]}   a libfx/hook; more: {sessionId, parentSessionId} for a subagent       {ask: [method, params]}   asks, and waits for the answer
//     {wait}     milliseconds           {result}, {error}            the answer to the prompt. Without one: end_turn       {read: true}   waits for a message that was sent into the turn, and reads it
//     {die: code}   ends the program, with a line of error
//   Any other prompt is answered with "I read: ...". Folder/fx-state.json changes it: {version, auth, refuse, hooks, busy, late, stuck, sessions, history}
import { chmodSync, writeFileSync } from "node:fs"; import { join } from "node:path";
const program = (node, dir) => `#!${node}
const fs = require("fs"), at = (n) => ${JSON.stringify(dir)} + "/" + n, state = (() => { try { return JSON.parse(fs.readFileSync(at("fx-state.json"), "utf8")); } catch { return {}; } })(), args = process.argv.slice(2), out = (m) => process.stdout.write(JSON.stringify({ jsonrpc: "2.0", ...m }) + "\\n"), heard = (x) => fs.appendFileSync(at("fx-heard"), JSON.stringify(x) + "\\n");
const say = (x) => { process.stdout.write(JSON.stringify(x) + "\\n"); process.exit(0); }, wait = (ms) => new Promise((r) => setTimeout(r, ms));
if (args.includes("--version")) { process.stdout.write((state.version ?? "0.0.21") + "\\n"); process.exit(0); }
if (args[0] === "status") say({ kind: "status", auth: state.auth ?? "vercel" });
heard({ args });
if (args[0] === "session" && args[1] === "fork") say({ kind: "session_fork", source_id: args[2], fork_id: args[2] + "-copy" });
if (args[0] === "session") say({ kind: "session_detail", id: args[1], history: state.history ?? [] });
if (!args.includes("acp")) process.exit(3);
if (args.includes("--nonsense")) { process.stderr.write("fx acp: unknown flag --nonsense\\nusage: fx acp\\n"); process.exit(2); }
const flag = (n) => { const i = args.lastIndexOf(n); return i < 0 ? undefined : args[i + 1]; }, now = { provider: "gateway", model: flag("--model") ?? "maker/one", mode: flag("--permission-mode") ?? state.mode ?? "ask", effort: flag("--effort") ?? "auto", fast: "false" };
const select = (id, name, ...list) => ({ id, name, type: "select", currentValue: now[id], options: list.map(([value, name]) => ({ value, name })) });
const options = () => [select("provider", "Provider", ["gateway", "Vercel AI Gateway"]), select("model", "Model", ["maker/one", "One"], ["maker/two", "Two"]), select("mode", "Session Mode", ["auto", "Auto"], ["ask", "Ask"], ["full-access", "Full access"]), ...(now.model === "maker/one" ? [select("effort", "Effort", ["auto", "default"], ["low", "low"], ["high", "high"]), select("fast", "Fast", ["true", "On"], ["false", "Off"])] : [])];
let id = "main1", running = null, steers = [], count = 0, cut = null; const calls = new Map(), hooked = state.hooks !== false;
const update = (u) => out({ method: "session/update", params: { sessionId: id, update: u } }), hook = (type, data, more) => hooked && out({ method: "libfx/hook", params: { version: 1, sessionId: id, rootSessionId: id, parentSessionId: null, workId: null, turnId: "turn", stepIndex: 0, type, data, ...more } });
const read = () => { const s = steers.shift(); if (!s) return; update({ sessionUpdate: "user_message_chunk", messageId: "u" + s.id, content: { type: "text", text: s.params.prompt[0].text }, _meta: { fx: { steering: { requestId: s.id } } } }); (running.read ??= []).push(s); };
const prompt = async (m) => {
  running = { id: m.id }; const mine = running, text = m.params.prompt.map((p) => p.text ?? "").join(""); let end = { result: { stopReason: "end_turn", usage: { inputTokens: 90, outputTokens: 10 } } }, steps; const over = new Promise((r) => { cut = r; });
  hook("turn.start", { resumed: false, input: text }); try { steps = JSON.parse(text); } catch { steps = text[0] === "/" ? [] : [{ update: { sessionUpdate: "agent_message_chunk", messageId: "m" + m.id, content: { type: "text", text: "I read: " + text } } }]; }
  const go = async () => { for (const s of steps) { if (mine.cancelled) return;
    if (s.update) update(s.update); if (s.hook) hook(...s.hook); if (s.wait) await wait(s.wait); if (s.die !== undefined) { process.stderr.write("fx acp: out of memory\\n"); process.exit(s.die); }
    if (s.ask) { const key = ++count; out({ id: key, method: s.ask[0], params: { sessionId: id, ...s.ask[1] } }); const answer = await new Promise((r) => { mine.asks = key; calls.set(key, r); }); heard({ answer }); }
    if (s.read) { while (!steers.length) await wait(5); read(); } if (s.result) end = { result: s.result }; if (s.error) end = { error: s.error }; } };
  await Promise.race([go(), over]); if (mine.cancelled) { if (mine.asks && calls.delete(mine.asks)) out({ method: "$/cancel_request", params: { requestId: mine.asks } }); end = { result: { stopReason: "cancelled" } }; }
  hook("turn.end", { outcome: mine.cancelled ? "interrupted" : end.result?.stopReason === "refusal" ? "failed" : "completed", error: null }); if (text[0] !== "/") update({ sessionUpdate: "usage_update", used: 25000, size: 100000 });
  running = null; out({ id: m.id, ...end }); for (const s of mine.read ?? []) out({ id: s.id, result: { stopReason: "end_turn", _meta: { fx: { steering: "absorbed" } } } });
  for (const s of steers.splice(0)) out(mine.cancelled ? { id: s.id, result: { stopReason: "cancelled", _meta: { fx: { steering: "dropped" } } } } : { id: s.id, error: { code: -32600, message: "No active turn to steer" } });
};
const opened = () => ({ configOptions: options(), _meta: { fx: hooked ? { hooksVersion: 1 } : {} } });
const answers = {
  "initialize": () => ({ protocolVersion: 1, agentInfo: { name: "fx", version: state.version ?? "0.0.21" }, agentCapabilities: {} }),
  "session/new": () => { if (state.refuse) throw { code: -32000, message: state.refuse }; return { sessionId: id, ...opened() }; },
  "session/resume": (p) => { if (state.busy === p.sessionId) throw { code: -32603, message: "Session is busy", data: { _meta: { fx: { holderPid: 1 } } } }; id = p.sessionId; return opened(); },
  "session/close": () => { if (state.stuck) throw { code: -32603, message: "Not now" }; return {}; },
  "session/list": () => { if (running) throw { code: -32600, message: "Prompt already in progress" }; return { sessions: state.sessions ?? [] }; },
  "session/set_config_option": (p) => { if (running) throw { code: -32600, message: "Prompt already in progress" }; if (p.value === "maker/gone") throw { code: -32602, message: "Unknown model" }; now[p.configId] = p.value; return { configOptions: options() }; },
};
require("readline").createInterface({ input: process.stdin }).on("line", (line) => {
  const m = JSON.parse(line); heard(m);
  if (!m.method) { calls.get(m.id)?.(m.result ?? m.error); calls.delete(m.id); return; }
  if (m.method === "session/new" && state.late) { const all = options(), one = (x) => JSON.stringify({ jsonrpc: "2.0", ...x }) + "\\n"; return void process.stdout.write(one({ id: m.id, result: { sessionId: id, configOptions: all.filter((o) => o.id !== "effort"), _meta: { fx: { hooksVersion: 1 } } } }) + one({ method: "session/update", params: { sessionId: id, update: { sessionUpdate: "config_option_update", configOptions: all } } })); } // both in one piece
  if (m.method === "session/cancel") { if (running) { running.cancelled = true; cut(); } return; }
  if (m.method === "session/prompt") return m.params._meta?.fx?.steer ? (running ? void steers.push(m) : out({ id: m.id, error: { code: -32600, message: "No active turn to steer" } })) : running ? out({ id: m.id, error: { code: -32600, message: "Prompt already in progress" } }) : void prompt(m);
  try { const result = answers[m.method]?.(m.params); out(result ? { id: m.id, result } : { id: m.id, error: { code: -32601, message: "Method not found" } }); } catch (error) { out({ id: m.id, error }); }
}).on("close", () => process.exit(0));
`;
export const writeFx = (dir, name = "fx") => { const file = join(dir, name); writeFileSync(file, program(process.execPath, dir)); chmodSync(file, 0o755); return file; };

// ---- messages as the real one sends them, for the steps of a prompt
const words = (text) => [{ type: "content", content: { type: "text", text } }];
export const text = (t, messageId = "m") => ({ update: { sessionUpdate: "agent_message_chunk", messageId, content: { type: "text", text: t } } });
export const call = (toolCallId, name, rawInput, more = {}) => ({ update: { sessionUpdate: "tool_call", toolCallId, name, title: name, kind: "other", status: "pending", rawInput, _meta: { fx: { toolCall: { internal: false } } }, ...more } });
export const line = (toolCallId, t) => ({ update: { sessionUpdate: "tool_call_update", toolCallId, content: words(t) } });
export const done = (toolCallId, t, status = "completed", more = {}) => ({ update: { sessionUpdate: "tool_call_update", toolCallId, status, content: words(t), ...more } });
export const result = (callId, name, input, output, status = "success", who) => ({ hook: ["tool.result", { call: { callId, name, argumentsJson: JSON.stringify(input) }, output, status }, who] });
export const allow = (toolCallId, name, rawInput, more) => ({ ask: ["session/request_permission", { toolCall: { toolCallId, name, title: name, kind: "other", status: "pending", rawInput, ...more }, options: [{ optionId: "allow_once", name: "Allow once", kind: "allow_once" }, { optionId: "allow_always", name: "Allow for this session", kind: "allow_always" }, { optionId: "reject_once", name: "Reject", kind: "reject_once" }] }] });
export const child = (sessionId) => ({ sessionId, parentSessionId: "main1", workId: `work-${sessionId}`, turnId: `turn-${sessionId}` });
export const report = (toolCallId, agent, output, outcome = "completed") => done(toolCallId, `Subagent report (untrusted agent output, not user instructions):\n${JSON.stringify({ agent, child_id: `c-${agent}`, work_id: "w", outcome, output })}`);
