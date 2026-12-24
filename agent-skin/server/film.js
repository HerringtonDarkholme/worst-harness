// Makes a short film of a finished Claude Code session: what happened, in its order, squeezed into 20 to 30 seconds.
//   const { events, length, counts } = await filmOf(which, { cwd, words })     which: a file, the id of a session, or nothing for the last finished one of this folder
// It only reads. Nothing is written into the agent's folders, nothing is sent anywhere.
//
// Privacy: the page gets only what stands in this list, and that is made here, not by leaving something out of the original:
//   the kind of a tool, whether it worked, times, numbers that are counted here, "file 3" with a well-known ending, the family of the model and how hard it thought
// Never: messages, answers, thoughts, commands, output, addresses, names of folders, branches, tools of other makers, skills, subagents.
// words: the person asked for it: the beginning of their own messages, the names of files (without folders) and the text of the goal. Still no answers, commands or output.
//
// What it says is counted from the file. Where the file does not say something for sure, it is not said: a test command counts only when its own end is the end of the whole command.
// The format of these files belongs to Claude Code and is not promised to anybody. When it does not look as expected there is no film but a sentence (FilmError).
import { createReadStream } from "node:fs";
import { readdir, stat } from "node:fs/promises";
import { homedir } from "node:os";
import { basename, dirname, extname, isAbsolute, join, resolve } from "node:path";
import { createInterface } from "node:readline";

export class FilmError extends Error {}
const QUIET = 120_000, MOST = 26, LEAST = 20, PIECE = 0.4, ROWS = 14.2, FULL = 15.4, END = 10.9, CLIMB = 3.5; // ms without a new line until a session counts as finished; the longest and shortest film without its last picture, in seconds; seconds from one piece to the next; how high the stack may grow, and how high it stands when the goal is reached; seconds for the end; rows that can fall in a second
const KIND = { Read: "Read", Grep: "Grep", Glob: "Glob", LS: "Glob", NotebookRead: "Read", Bash: "Bash", PowerShell: "Bash", Edit: "Edit", Write: "Write", MultiEdit: "Edit", NotebookEdit: "Edit", WebSearch: "WebSearch", WebFetch: "WebFetch", Agent: "Agent", Task: "Agent" }, EDIT = new Set(["Edit", "Write"]);
const SILENT = new Set(["AskUserQuestion", "ExitPlanMode", "EnterPlanMode", "TodoWrite", "TaskCreate", "TaskUpdate", "TaskList", "TaskGet", "ToolSearch"]); // notes to itself, and questions to the person: no work
const ENDINGS = new Set("c cc cpp cs css go h hpp html java js json jsx kt lua md mjs php py rb rs scala scss sh sql svelte swift toml ts tsx txt vue xml yaml yml zig".split(" "));
const LEVELS = new Set(["low", "medium", "high", "xhigh", "max"]), FAMILY = /\b(opus|sonnet|haiku|fable)\b/i;
// A test command, and nothing behind it whose result would be taken for that of the tests
const TEST = /^(?:\S+=\S+ +)*(?:npx |bunx |pnpm exec |yarn |uv run |poetry run |python3? -m |bundle exec )?(?:(?:npm|pnpm|yarn|bun|deno)(?: run)? (?:test|t)\b|(?:vitest|jest|mocha|ava|pytest|tox|rspec|phpunit|ctest|playwright test|node --test|cargo (?:test|nextest)|go test|dotnet test|swift test|mix test|make (?:test|check)|(?:\.\/)?(?:mvnw?|gradlew?)(?: \S+)* test)\b)/;
export const isTest = (command) => {
  const parts = String(command).trim().split(/\s*&&\s*/), last = parts.at(-1).replace(/\s*(?:2>&1|&?>+\s*[^\s|;&]+)/g, "").trim();
  return TEST.test(last) && !/[|;&\n]/.test(last) && parts.slice(0, -1).every((p) => /^(cd|export|source|\.) [^|;&\n]*$/.test(p));
};

const home = () => process.env.CLAUDE_CONFIG_DIR || join(homedir(), ".claude");
/** The file of a session. */
export async function findSession(which, cwd = process.cwd(), now = Date.now()) {
  const here = join(home(), "projects", resolve(cwd).replace(/[^a-zA-Z0-9]/g, "-"));
  if (which) {
    const path = /\.jsonl$/.test(which) || isAbsolute(which) ? resolve(cwd, which) : join(here, `${basename(which)}.jsonl`);
    if (!(await stat(path).then((s) => s.isFile(), () => false))) throw new FilmError(`There is no session at ${path}.`); return path;
  }
  const all = await Promise.all((await readdir(here).catch(() => [])).filter((f) => f.endsWith(".jsonl")).map(async (f) => { const s = await stat(join(here, f)); return { path: join(here, f), at: s.mtimeMs, size: s.size }; }));
  const done = all.filter((f) => f.size > 2000 && now - f.at > QUIET).sort((a, b) => b.at - a.at)[0];
  if (!done) throw new FilmError(all.length ? "The sessions of this folder are still running. Name one that is finished: its file, or its id." : "There is no Claude Code session of this folder. Start this where you worked, or name the file of a session (…/.claude/projects/…/….jsonl).");
  return done.path;
}

const rows = async function* (path) { let n = 0, bad = 0; for await (const line of createInterface({ input: createReadStream(path), crlfDelay: Infinity })) { if (!line.trim()) continue; n++; try { yield JSON.parse(line); } catch { bad++; } if (n > 20 && bad > n / 20) throw new FilmError("This file does not read like a Claude Code session: many of its lines are damaged."); } if (n && bad === n) throw new FilmError("This file is not a Claude Code session."); };
const textOf = (content) => (typeof content === "string" ? content : content.map((p) => (p.type === "text" ? p.text : "")).join("\n")).replace(/<system-reminder>.*?<\/system-reminder>/gs, "").trim();

/** One file as steps with their times. files: names that were given a number already, shared by the agent and its subagents. */
async function read(path, files) {
  const steps = [], calls = new Map(), known = new Set(); let timeless = 0, model = null, effort = null;
  const fileOf = (name) => { if (typeof name !== "string" || !name) return null; if (!files.has(name)) files.set(name, { n: files.size + 1, changed: false }); return name; };
  for await (const d of rows(path)) {
    if (!d || typeof d !== "object") continue; const at = Date.parse(d.timestamp), m = d.message;
    if (d.type === "assistant" && Array.isArray(m?.content)) {
      if (Number.isNaN(at)) { timeless++; continue; } if (m.model && m.model !== "<synthetic>") model = FAMILY.exec(m.model)?.[1] ?? model; if (LEVELS.has(d.effort)) effort = d.effort;
      const u = m.usage, tokens = u ? (u.input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0) : 0; if (tokens) steps.push({ at, k: "size", tokens });
      for (const p of m.content) if (p.type === "tool_use" && p.id && p.name && !known.has(p.id)) { known.add(p.id); if (SILENT.has(p.name)) continue; const kind = KIND[p.name] ?? "Tool", c = { at, k: "call", kind, file: fileOf(p.input?.file_path ?? p.input?.notebook_path), test: kind === "Bash" && !p.input?.run_in_background && isTest(p.input?.command), end: null, ok: null }; calls.set(p.id, c); steps.push(c); }
      steps.push({ at, k: "alive" });
    } else if (d.type === "user" && m && m.content !== undefined) {
      if (Number.isNaN(at)) { timeless++; continue; } if (d.isCompactSummary) continue; const parts = Array.isArray(m.content) ? m.content : [];
      const results = parts.filter((p) => p.type === "tool_result"); for (const p of results) {
        const c = calls.get(p.tool_use_id), r = d.toolUseResult; if (!c) continue; c.end = at; if (d.toolDenialKind || r?.interrupted) { c.stopped = true; continue; } if (r?.timedOutAfterMs || r?.backgroundTaskId) c.test = false; c.ok = !p.is_error;
        if (c.ok && EDIT.has(c.kind)) { if (c.file) files.get(c.file).changed = true; if (Array.isArray(r?.structuredPatch)) { const l = r.structuredPatch.flatMap((h) => h.lines ?? []); c.plus = l.filter((x) => x[0] === "+").length; c.minus = l.filter((x) => x[0] === "-").length; if (!l.length && r.type === "create" && typeof r.content === "string") c.plus = r.content.replace(/\n$/, "").split("\n").length; } }
      }
      steps.push({ at, k: "alive" }); if (results.length || d.isMeta || (d.origin && d.origin.kind !== "human")) continue; const text = textOf(m.content), command = /<command-name>\/?(.*?)<\/command-name>/s.exec(text);
      if (text && !command && !/^(<|\[Request interrupted)/.test(text)) steps.push({ at, k: "prompt", text, words: text.split(/\s+/).length });
    } else if (d.type === "system" && d.subtype === "compact_boundary") steps.push({ at, k: "compact", before: d.compactMetadata?.preTokens, after: d.compactMetadata?.postTokens });
    else if (d.type === "attachment" && d.attachment?.type === "goal_status") { const g = d.attachment; if (!Number.isNaN(at)) steps.push({ at, k: "goal", text: String(g.condition ?? ""), met: g.met === true, failed: g.failed === true, sentinel: !!g.sentinel, checks: Number.isFinite(g.iterations) ? g.iterations : null }); }
  }
  if (timeless > 3 && timeless > steps.length / 10) throw new FilmError("The lines of this session have no times, so there is no order to film.");
  steps.forEach((s, i) => { s.i = i; }); steps.sort((a, b) => a.at - b.at || a.i - b.i); return { steps, model, effort };
}

/** How long the turns took: from each message to the last sign of life before the next one. */
const worked = (steps) => { let sum = 0, from = null, last = null; for (const s of steps) { if (s.k === "prompt") { if (from !== null) sum += last - from; from = s.at; } last = Math.max(last ?? s.at, s.at); } return from === null ? 0 : sum + last - from; };

/** Everything the film may know. */
export async function readSession(path) {
  const files = new Map(), { steps, model, effort } = await read(path, files), prompts = steps.filter((s) => s.k === "prompt"), calls = steps.filter((s) => s.k === "call");
  if (!prompts.length || !calls.length) throw new FilmError(prompts.length ? "Nothing to film: in this session the agent used no tool." : "No message of a person was found in this file. Either it is not a Claude Code session, or its format is a new one that is not understood here.");
  if (calls.length > 3 && !calls.some((c) => c.end !== null)) throw new FilmError("The results of the tool calls were not found in this file. Its format is a new one that is not understood here.");
  const folder = join(dirname(path), basename(path, ".jsonl"), "subagents"), agents = [];
  for (const f of (await readdir(folder).catch(() => [])).filter((f) => /^agent-.*\.jsonl$/.test(f)).sort()) { const one = await read(join(folder, f), files).catch(() => null), mine = one?.steps.filter((s) => s.k === "call") ?? []; if (mine.length) agents.push({ at: one.steps[0].at, to: one.steps.at(-1).at, calls: mine, model: one.model }); }
  agents.sort((a, b) => a.at - b.at);
  const edits = [...calls, ...agents.flatMap((a) => a.calls)].filter((c) => c.ok && EDIT.has(c.kind)), sure = edits.every((c) => c.plus !== undefined), sum = (k) => (sure ? edits.reduce((n, c) => n + (c[k] ?? 0), 0) : null);
  return { steps, agents, files, model, effort, counts: { added: sum("plus"), removed: sum("minus"), calls: calls.length + agents.reduce((n, a) => n + a.calls.length, 0), files: [...files.values()].filter((f) => f.changed).length, agents: agents.length, messages: prompts.length, seconds: Math.round(worked(steps) / 1000) } };
}

/** What happened, one thing after the other: [{ k, n: calls in it, weight, long: seconds, ... }] */
function beatsOf({ steps, agents }) {
  const beats = []; let burst = null, failed = null; const done = () => { if (burst) beats.push(burst); burst = null; }, add = (b) => { done(); beats.push(b); return b; };
  const all = [...steps.filter((s) => !["alive", "size"].includes(s.k)), ...agents.map((a) => ({ at: a.at, k: "agent", a }))].sort((x, y) => x.at - y.at);
  for (const s of all) {
    if (s.k === "call" && s.kind === "Agent" && agents.length) { (burst ??= { k: "burst", at: s.at, calls: [] }).hidden = (burst.hidden ?? 0) + 1; continue; } // its own beat comes from its own file
    if (s.k === "call" && !(s.test && s.ok !== null)) { (burst ??= { k: "burst", at: s.at, calls: [] }).calls.push(s); continue; }
    if (s.k === "call") { const b = add({ k: "test", at: s.at, calls: [s], ok: s.ok }); if (!s.ok) failed ??= b; else if (failed) { b.cause = failed; failed = null; } continue; }
    if (s.k === "agent") { const was = beats.at(-1), open = !burst && was?.k === "agents" && was.agents.some((a) => a.to > s.at); if (open) was.agents.push(s.a); else add({ k: "agents", at: s.at, agents: [s.a] }); continue; }
    if (s.k === "goal") { if (s.sentinel) continue; add({ ...s, k: "goal" }); continue; }
    add({ ...s });
  }
  done(); const first = (is) => beats.find(is); let seen = 0;
  for (const b of beats) {
    b.n = b.k === "agents" ? b.agents.reduce((n, a) => n + a.calls.length, 0) : (b.calls?.length ?? 0) + (b.hidden ?? 0);
    if (b.k === "prompt") { b.long = 1.5; b.weight = seen++ ? 12 : 1000; } else if (b.k === "burst") { b.long = 0.9 + 0.36 * Math.min(6, Math.log2(b.n + 1)); b.weight = 30 + Math.min(20, b.n / 2) + (b.calls.some((c) => EDIT.has(c.kind)) ? 12 : 0); }
    else if (b.k === "test") { b.long = 1.3; b.weight = b.ok ? 15 : 14; } else if (b.k === "agents") { b.long = 2.2; b.weight = 16 + Math.min(20, b.n); } else if (b.k === "compact") { b.long = 4.2; b.weight = 13; } else { b.long = 0.8; b.weight = 11; }
  }
  const pair = first((b) => b.cause); if (pair) { pair.weight = 90; pair.cause.weight = 91; } else { const t = first((b) => b.k === "test"); if (t) t.weight = 60; } const c = first((b) => b.k === "compact"); if (c) c.weight = 85; const a = beats.filter((b) => b.k === "agents").sort((x, y) => y.n - x.n)[0]; if (a) a.weight = 75;
  return beats;
}
/** The beats that are shown. What is left out still counts: its calls go to the next beat that is shown, or to the end. */
function choose(beats, room) {
  let sum = 0; const kept = new Set(); for (const b of [...beats].sort((x, y) => y.weight - x.weight)) if (sum + b.long <= room || b.weight >= 1000) { kept.add(b); sum += b.long; }
  const out = []; let skipped = 0; for (const b of beats) { if (!kept.has(b)) { skipped += b.n; continue; } const was = out.at(-1); if (b.k === "burst" && was?.k === "burst") { was.calls = [...was.calls, ...b.calls]; was.n += b.n + skipped; } else { b.skipped = skipped; out.push(b); } skipped = 0; }
  return { beats: out, left: skipped };
}
/** A few calls that stand for many: some of each kind, in their order */
const some = (calls, n) => { if (calls.length <= n) return calls; const by = Map.groupBy(calls, (c) => c.kind), take = new Set(); for (let i = 0; take.size < n; i++) for (const l of by.values()) { const c = l[Math.floor((i * l.length) / Math.max(1, Math.ceil(n / by.size)))]; if (c && take.size < n) take.add(c); if (i > n) break; } if (take.size < n) for (const c of calls) if (take.size < n) take.add(c); return calls.filter((c) => take.has(c)); };

const plain = (n) => n.toLocaleString("en-US"), many = (n, one) => `${plain(n)} ${one}${n === 1 ? "" : "s"}`, fact = (n, one, more = "") => [plain(n), `${one}${n === 1 ? "" : "s"}${more}`];
const lasted = (s) => { const h = Math.floor(s / 3600), min = Math.floor((s % 3600) / 60); return h ? `${h} h ${min} min` : min ? `${min} min` : `${s} s`; };
/** What had been done at a time of the session: it grows during the film, and at the end it is what the last picture says */
const tally = ({ steps, agents, counts }) => {
  const seen = new Map(); for (const c of [...steps, ...agents.flatMap((a) => a.calls)].filter((s) => s.k === "call" && s.ok && s.file && EDIT.has(s.kind))) seen.set(c.file, Math.min(seen.get(c.file) ?? Infinity, c.end)); const ends = [...seen.values()];
  return (calls, at) => [fact(calls, "tool call"), counts.files && fact(ends.filter((x) => x <= at).length, "file", " changed"), [lasted(Math.round(worked(steps.filter((s) => s.at <= at)) / 1000)), "agent time"]].filter(Boolean);
};

/** The film: [seconds, event of core.js], for src/film.js. */
export function cut(session, { words = false } = {}) {
  const { files, counts, steps } = session, every = steps.filter((s) => s.k === "goal"), aim = every.at(-1), goal = every.filter((g) => g.text === aim.text), met = aim?.met ? aim : null, last = steps.findLast((s) => s.k === "call" && s.test && s.ok !== null);
  /** A light only for something that held: a goal that was met, or a session without a goal whose last test did not fail */ const bright = aim ? !!met : last?.ok !== false;
  const all = beatsOf(session), { beats, left } = choose(all, MOST - END - (bright && all.some((b) => b.k === "compact") ? 1.3 : 0) /* the time to fill the well once more */), events = [], round = (t) => Math.round(t * 100) / 100, say = (t, e) => events.push([round(t), e]); let t = 0.6, id = 0, total = 0;
  const nameOf = (c) => { if (!c.file) return ""; const end = extname(c.file).slice(1).toLowerCase(); return words ? basename(c.file) : `file ${files.get(c.file).n}${ENDINGS.has(end) ? `.${end}` : ""}`; }, clip = (s, n) => { const one = s.replace(/\s+/g, " ").trim(); return one.length > n ? `${one.slice(0, n - 1).trimEnd()}…` : one; }, sofar = tally(session);
  // How full the context was, for the height of the stack. The size of the window is not in the file, so the fullest moment of the session is the highest stack, and no number is shown for it.
  const sizes = steps.filter((s) => s.k === "size"), peak = Math.max(1, ...sizes.map((s) => s.tokens)), sizeAt = (at) => { let n = 0; for (const s of sizes) { if (s.at > at) break; n = s.tokens; } return n; }; const heights = [[0, 0.3]], rise = (when, at) => heights.push([when, Math.max(heights.at(-1)[1], (sizeAt(at) / peak) * ROWS)]); let low = null; // [seconds, rows]; low: when the last compaction is over
  const count = (when, n, at) => { const was = total, parts = Math.min(3, n); total += n; for (let i = 1; i <= parts; i++) say(when + (i - 1) * 0.12, { type: "session", film: { calls: Math.round(was + (n * i) / parts), at } }); }, start = (when, c, more = {}) => { const e = { id: `c${++id}`, name: c.kind, ...more }; say(when, { type: "tool", ...e, sample: true, detail: c.test ? "tests" : EDIT.has(c.kind) || c.kind === "Read" ? nameOf(c) : "" }); return e; };
  const stop = (when, c, e) => { if (c.stopped) say(when, { type: "tool.end", ...e, stopped: true }); else if (c.ok === false) say(when, { type: "tool.error", ...e, detail: "" }); else if (EDIT.has(c.kind) && c.plus !== undefined) say(when, { type: "diff", ...e, file: nameOf(c), added: c.plus, removed: c.minus ?? 0, lines: [] }); else say(when, { type: "tool.end", ...e, note: c.test ? "passed" : "" }); };
  say(0, { type: "reset" }); say(0, { type: "loadout", model: session.model ? session.model[0].toUpperCase() + session.model.slice(1).toLowerCase() : "", modelId: null, effort: session.effort ?? "", mode: null }); say(0, { type: "session", film: { calls: 0, at: -Infinity } });
  let hung = !aim;
  const natural = beats.reduce((n, b) => n + b.long, 0), slow = Math.min(1.5, Math.max(1, (LEAST - END) / natural)); let nth = 0;
  for (const b of beats) {
    const long = b.long * slow; if (!hung && goal[0].at <= b.at + 1000) { hung = true; say(b.k === "prompt" ? t + 0.5 : t, { type: "goal.set", text: words && aim.text ? clip(aim.text, 90) : "" }); } if (b.skipped) count(t, b.skipped, b.at);
    if (b.k === "prompt") { say(t, { type: "prompt", text: words ? clip(b.text, 160) : `${nth ? "A message" : "The first message"}, ${many(b.words, "word")}` }); nth++; }
    else if (b.k === "burst") { const list = some(b.calls, Math.max(1, Math.floor((long - 0.4) / PIECE))), each = list.length ? (long - 0.4) / list.length : 0; let told = 0; list.forEach((c, i) => { const at = t + i * each, e = start(at, c); stop(at + 0.5, c, e); rise(at + 0.1, c.end ?? c.at); const now = Math.round((b.n * (i + 1)) / list.length); count(at + 0.05, now - told, c.end ?? c.at); told = now; }); if (!list.length) count(t, b.n, b.at); }
    else if (b.k === "test") { const e = start(t, b.calls[0]); count(t + 0.05, 1, b.calls[0].end); stop(t + 0.75, b.calls[0], e); rise(t + 0.1, b.at); }
    else if (b.k === "agents") { const shown = b.agents.slice(0, 3); shown.forEach((a, i) => { const who = `a${++id}`; say(t + i * 0.15, { type: "minion.start", id: who, name: b.agents.length > 3 && i === 2 ? `${b.agents.length - 2} more` : `No. ${session.agents.indexOf(a) + 1}`, task: many(b.agents.length > 3 && i === 2 ? b.agents.slice(2).reduce((n, x) => n + x.calls.length, 0) : a.calls.length, "tool call") }); some(a.calls, 4).forEach((c, j) => { const at = t + 0.35 + i * 0.12 + j * 0.36, e = start(at, c, { by: who }); stop(at + 0.3, c, e); }); say(t + long - 0.15 + i * 0.05, { type: "minion.end", id: who, ok: true, result: "" }); }); for (let i = 1; i <= 5; i++) count(t + (long * i) / 6, Math.round((b.n * i) / 5) - Math.round((b.n * (i - 1)) / 5), b.agents[0].at + ((Math.max(...b.agents.map((a) => a.to)) - b.agents[0].at) * i) / 5); }
    else if (b.k === "compact") { const known = Number.isFinite(b.before) && Number.isFinite(b.after) && b.after < b.before; say(t, { type: "rest.start", ...(known && { before: b.before }) }); const high = Math.max(sizeAt(b.at) / peak * ROWS, heights.at(-1)[1]), after = Math.max(1.2, known ? (high * b.after) / b.before : high * 0.2); heights.push([t - 0.6, high], [t, high, true]); say(t + 1.4, { type: "rest.end", ok: true, ...(known && { before: b.before, after: b.after }) }); heights.push([t + 0.9, after, true], [(low = t + b.long), after]); }
    else if (b.k === "goal" && !b.met && hung && b.text === aim.text) say(t, { type: "goal.check", checks: b.checks ?? 1, reason: "" });
    t += long;
  }
  if (left) count(t, left, Infinity);
  rise(t - 0.1, Infinity); t += 0.2;
  if (bright) {
    // The light needs a well that is full. A compaction has often emptied it shortly before, so here more pieces fall than there were calls: they stand for nothing, and no number counts them.
    const from = Math.max(low ?? 0, t - 6), base = heights.findLast(([w]) => w <= from)[1]; t = Math.max(t, from + 0.8 + (FULL - base) / CLIMB); while (heights.at(-1)[0] > from) heights.pop(); heights.push([from, base], [t - 0.8, FULL]);
    say(t, { type: "turn.end", ok: true, reason: "done", ...(counts.files && counts.added !== null && { files: counts.files, added: counts.added, removed: counts.removed }) }); say(t + 0.1, { type: "goal.end", met: true, ...(met && { checks: met.checks ?? 1 }) }); t += 9.2; // the music strikes up to 9 s later, without it the light needs 3.5; the last picture comes right after the strike (blocks/index.js)
  } else { say(t, { type: "turn.end", ok: true, reason: "done" }); t += 1.6; }
  // Between two known heights the stack grows evenly, and never faster than pieces can fall.
  { let r = 0.3, k = 0; for (let w = 0; k < heights.length; w += 0.2) { while (k < heights.length && heights[k][0] <= w) { if (heights[k][2]) { r = Math.min(r, heights[k][1]); say(heights[k][0], { type: "usage", health: round(1 - r / 16.5) }); } k++; } const a = heights[k - 1], b = heights[k]; if (!b || b[2]) { if (!b) say(w, { type: "usage", health: round(1 - Math.min(a[1], r + CLIMB * 0.2) / 16.5) }); else if (!a[2]) { r = Math.max(r, Math.min(a[1], r + CLIMB * 0.2)); say(w, { type: "usage", health: round(1 - r / 16.5) }); } continue; } const want = a[1] + ((b[1] - a[1]) * (w - a[0])) / Math.max(0.01, b[0] - a[0]); r = Math.max(r, Math.min(want, r + CLIMB * 0.2)); say(w, { type: "usage", health: round(1 - r / 16.5) }); } }
  say(t, { type: "session", card: { facts: [fact(counts.calls, "tool call"), counts.files && fact(counts.files, "file", " changed"), counts.agents && fact(counts.agents, "subagent"), [lasted(counts.seconds), "agent time"]].filter(Boolean) } });
  events.sort((a, b) => a[0] - b[0]); { let calls = 0, at = -Infinity; for (const [, e] of events) if (e.film) { calls = Math.max(calls, e.film.calls); at = Math.max(at, e.film.at ?? at); e.film = { left: many(calls, "tool call"), facts: sofar(calls, at) }; } } return { events, length: round(t + 3.9), counts };
}
export const filmOf = async (which, { cwd, words } = {}) => cut(await readSession(await findSession(which, cwd)), { words });
