// What every agent adapter shares: the story so far, the questions that wait for the person, and the queue.
//
// An adapter (claude.js, codex.js, fx.js) exports `connect({cwd, model})`, which returns
//   list()          this folder's earlier sessions, newest first: [{id, title, at, branch}]
//   reopen(id)      what starting that one again needs: {options, text}; text is a note for the person
//   start(options)  one running session: {ready, snapshot(), act(name, payload), id, launch, busy, problem,
//                   finish(), close()}. `ready` resolves to true once it can be used.
// A session speaks only the events of src/core.js, and never answers a question itself.
import { randomUUID } from "node:crypto";
import { basename } from "node:path";
import { createGame } from "../src/core.js";
import { createTrip, ranOf, tripEvent } from "../src/trip.js";
import { gitDiffs, oneLine, questName } from "./describe.js";
import { run } from "./find.js";
import { readForm } from "./forms.js";
import { createRate } from "./rate.js";
import { asTyped } from "./orders.js";
import { clean } from "./request.js";
import { runShell, shellNote } from "./shell.js";
import { changedSince, filesNow, marked } from "./tests.js";

const LOGGED = new Set(["goal.set", "goal.check", "goal.end", "ship", "denied", "swap", "prompt", "text", "tool", "tool.end", "tool.error", "diff", "scry", "minion.end", "spell.end", "gate.answer", "interrupt", "notice", "rewind"]);
const CHOICES = ["allow", "always", "deny"];

export const within = (ms, work) => Promise.race([Promise.resolve(work).catch(() => {}), new Promise((resolve) => setTimeout(resolve, ms))]);

export function createStage({ cwd, agent, broadcast, history = [], trip = null }) { // trip: what a reopened session came to before
  const game = createGame(), rate = createRate();
  const waiting = []; // questions for the person, oldest first; only the first is on screen
  let log = history, closed = false, tally = null; // tally: what this turn has come to so far

  const s = () => game.state;
  if (trip) game.send(trip);
  // The lamp of the tests must not say something old. Edits are events; what a command changed has to be looked for, and only while the lamp would still claim something.
  let look = Promise.resolve(), tested = null, files = null; // tested: which run the picture of the files belongs to
  const watchTests = (e) => {
    const now = s().trip.tests; if (!now || now.old || !/^(tool\.(end|error)|spell\.end|prompt|turn\.end)$/.test(e.type)) return;
    look = look.then(async () => {
      const t = s().trip.tests; if (closed || !t || t.old) return; const seen = await filesNow(cwd); if (tested !== t) { tested = t; files = seen; if (seen) return; }
      else if (!(await changedSince(files, seen))) return;
      if (!closed && s().trip.tests === t && (seen || e.id !== t.id)) emit({ type: "trip", tests: { ...t, old: true } });
    }).catch(() => {});
  };
  const emit = (e) => {
    e = marked(e, cwd);
    if ((e.type === "prompt" || e.type === "turn.start") && !s().working) tally = { files: new Set(), added: 0, removed: 0 };
    if (tally && e.type === "diff" && !e.shown && s().working) { tally.files.add(e.file); tally.added += e.added ?? 0; tally.removed += e.removed ?? 0; }
    if (tally && e.type === "turn.end") { e = { ...e, seconds: Math.round(ranOf(s().trip) / 1000), files: tally.files.size, added: tally.added, removed: tally.removed }; tally = null; }
    game.send(e);
    if (LOGGED.has(e.type) && e.unsent === undefined) log = [...log.slice(-239), e];
    broadcast([e]); watchTests(e);
    // The pull request of this branch: the one the agent opened here, and what it did with it since.
    const [, number, did] = (e.type === "ship" && e.kind === "pr" && /#(\d+) (\w+)/.exec(e.text)) || [], state = { created: "open", ready: "open", reopened: "open", merged: "merged", closed: "closed" }[did];
    if (state && (did === "created" || s().session.pr?.number === +number)) { const had = s().session.pr, url = e.url ?? (had?.number === +number ? had.url : undefined); emit({ type: "session", pr: { number: +number, state, ...(url && { url }) } }); }
  };
  const notice = (level, text, more) => emit({ type: "notice", level, text: oneLine(text, 400), ...more });
  const say = (text) => emit({ type: "text", id: randomUUID(), text, from: "app", final: !s().working });

  // The agent has a message now: show it, and name the work after it unless some is under way.
  const tell = (id, { text, images }) => {
    emit({ type: "prompt", id, text, ...(images.length && { images: images.length }) });
    if (s().quest || text.startsWith("/")) return;
    if (s().tasks.length && s().tasks.every((t) => t.done)) emit({ type: "tasks", list: [] });
    emit({ type: "quest.start", name: questName(text), title: oneLine(text, 90).replace(/[.!?]+$/, "") });
  };

  // ------------------------------------------------------------------ questions for the person
  const present = () => {
    const first = waiting[0];
    if (!first || first.shown) return;
    first.shown = true;
    emit({ ...first.event, ...(first.event.type === "gate.ask" && waiting.length > 1 && { more: waiting.length - 1 }) });
  };
  // Resolves to the person's answer, or to null when the agent takes the question back.
  // `full` gives all of a request that is too long to be shown. It stays here until somebody wants to read it.
  const wait = ({ full, ...asked }, signal) => new Promise((resolve) => {
    const event = { ...clean(asked), ...(full && { full: true }) }; // nothing in it may be there unseen
    const entry = { event, asked, full, resolve };
    entry.drop = () => {
      const at = waiting.indexOf(entry);
      if (at < 0) return;
      waiting.splice(at, 1);
      if (entry.shown) emit({ type: "withdraw", id: event.id });
      resolve(null);
      present();
    };
    if (signal?.aborted) return resolve(null);
    signal?.addEventListener("abort", entry.drop, { once: true });
    waiting.push(entry);
    present();
  });
  const withdraw = (test = () => true) => { for (const entry of [...waiting]) if (test(entry.event)) entry.drop(); };
  // The page names the question it is answering, so a late or repeated key press cannot answer the next one.
  const settle = (types, payload, done) => {
    const first = waiting[0];
    if (!types.includes(first?.event.type) || payload.id !== first.event.id) return;
    const event = done(first.event);
    if (!event) return;
    waiting.shift();
    first.resolve(payload);
    emit(event);
    present();
  };

  // A command the person typed with "!". `done` gives what to tell the agent about it, or null when it was stopped.
  const shell = ({ text }, env) => {
    const id = randomUUID(); let seen = 0;
    tell(randomUUID(), { text: `! ${text}`, images: [] });
    emit({ type: "tool", id, name: "Bash", detail: text, own: true });
    const job = runShell({ command: text, cwd, env, onLine: (line) => { if (!closed && Date.now() - seen > 400) { seen = Date.now(); emit({ type: "tool.progress", id, line }); } } });
    return { stop: job.stop, done: job.done.then((r) => {
      if (closed || r.stopped) return null;
      const out = r.out.split("\n").slice(-40).join("\n"), last = oneLine(r.out.split("\n").pop() ?? "", 120);
      emit(r.code ? { type: "tool.error", id, name: "Bash", detail: last || `exit ${r.code}`, out } : { type: "tool.end", id, name: "Bash", note: last, out });
      return shellNote(text, r);
    }) };
  };
  // Words for a session that is over: the page hears that they went nowhere, and gets them back.
  const tooLate = (name, order) => { if ((name === "order" || name === "now") && (order?.text?.trim() || order?.images?.length)) notice("error", "This session has ended, so your message was not sent. /new begins another session.", { unsent: asTyped(order) }); };
  // The same for what still waited when the session ended.
  const lost = (orders) => {
    const pictures = orders.reduce((n, o) => n + (o.images?.length ?? 0), 0);
    if (orders.length) emit({ type: "queue.back", list: orders.map(asTyped), images: [] }); // they wait no longer
    if (orders.length) notice("error", `The session ended before the agent read ${orders.length === 1 ? "your last message" : `your last ${orders.length} messages`}${pictures ? `, with ${pictures === 1 ? "a picture" : `${pictures} pictures`}` : ""}.`, { unsent: orders.map(asTyped).join("\n\n"), waited: orders.length });
  };
  const words = (comment) => (typeof comment === "string" && comment.trim() ? comment.trim().slice(0, 10_000) : undefined); // said along with an answer

  const git = (...args) => run("git", args, { cwd }).then((r) => r.stdout.trim(), () => "");
  const readBranch = async () => {
    const branch = (await git("branch", "--show-current")) || (await git("rev-parse", "--short", "HEAD"));
    const [own, all] = (await git("rev-parse", "--path-format=absolute", "--git-dir", "--git-common-dir")).split("\n"), worktree = own && all && own !== all ? basename(own) : "", had = s().session;
    if (!closed && (branch !== (had.branch ?? "") || worktree !== (had.worktree ?? ""))) emit({ type: "session", branch, worktree, ...(branch !== had.branch && { pr: null }) });
  };

  const cannot = (what) => () => notice("info", `${{ codex: "Codex", fx: "fx" }[agent] ?? "This agent"} cannot ${what} here.`);
  const actions = {
    background: cannot("move running work to the background"), killAgents: cannot("stop its subagents"), stopAgent: cannot("stop a single subagent"), stopShell: cannot("stop a background command"), output: cannot("show the output of a background command"), think: cannot("switch thinking on and off"),
    answer({ id, choice, comment }) {
      if (!CHOICES.includes(choice)) return;
      settle(["gate.ask"], { id, choice, comment: words(comment) }, (e) => ({ type: "gate.answer", id, choice: choice === "always" && !e.always ? "allow" : choice }));
    },
    march({ id, ok, comment }) { settle(["plan.show"], { id, ok, comment: words(comment) }, () => ({ type: "plan.end", id, ok: ok === true })); },
    pick({ id, index, indexes, text, back }) { // back: to the question before this one
      if (back === true) return settle(["ask"], { id, back: true }, (e) => e.number > 1 && { type: "ask.answer", id, back: true });
      const own = typeof text === "string" && text.trim() ? text.trim() : undefined;
      const chosen = Array.isArray(indexes) ? indexes : [index];
      settle(["ask"], { id, index, ...(Array.isArray(indexes) && { indexes }), text: own }, ({ options }) =>
        (own || chosen.every((n) => Number.isInteger(n) && options[n] !== undefined)) && { type: "ask.answer", id, index, ...(Array.isArray(indexes) && { indexes }), ...(own && { text: own }) });
    },
    form({ id, ok, values }) {
      const answer = { id, ok: ok === true };
      settle(["form", "link"], answer, (e) => {
        if (answer.ok && e.type === "form") {
          const read = readForm(waiting[0].asked.fields, values);
          if (read.problem) return void notice("warn", read.problem);
          answer.values = read.values;
        }
        return { type: "form.end", id, ok: answer.ok };
      });
    },
    tasks() {
      const lines = [...[...s().minions.values()].map((m) => `${m.name}: ${m.task}`), ...[...s().spells.values()].map((x) => `Shell: ${x.name}`)];
      say(lines.length ? `Running now. ${lines.join(". ")}.` : "Nothing is running in the background.");
    },
    usage() {
      const now = s(), at = (t) => (t ? `, resets ${new Date(t).toLocaleString([], { weekday: "short", hour: "2-digit", minute: "2-digit" })}` : ""), pc = (x) => `${Math.round(x * 100)}%`;
      say([now.known.health && `Context left ${pc(now.health)}`, now.known.mana && `5-hour usage left ${pc(now.mana)}${at(now.manaReset)}`, now.known.week && `7-day usage left ${pc(now.week)}${at(now.weekReset)}`, now.session.cost && `Cost of this session about $${now.session.cost.toFixed(2)} at API prices`, now.session.folder && `Folder ${now.session.folder}${now.session.branch ? `, branch ${now.session.branch}` : ""}`, now.session.pr && `Pull request #${now.session.pr.number}, ${now.session.pr.state}`].filter(Boolean).map((x) => `${x}.`).join(" ") || "No usage has been reported yet.");
    },
    async diff() {
      try {
        const { stdout } = await run("git", ["diff", "HEAD", "--no-color", "--no-ext-diff", "--no-textconv", "--unified=0", "--src-prefix=a/", "--dst-prefix=b/"], { cwd, maxBuffer: 32 * 1024 * 1024 });
        const files = gitDiffs(stdout);
        if (!files.length) return say("No uncommitted changes in tracked files.");
        for (const f of files.slice(0, 12)) emit({ type: "diff", ...f, shown: true });
        if (files.length > 12) say(`${files.length - 12} more files changed.`);
      } catch { say("There is no git history here to compare with."); }
    },
  };

  const ticker = setInterval(() => { const value = s().working ? rate.value() : 0; if (value !== s().rate) emit({ type: "rate", value }); }, 250);

  emit({ type: "connection", state: "connecting" });
  emit({ type: "session", agent, folder: basename(cwd), started: Date.now() });
  return {
    s, emit, notice, say, tell, shell, wait, withdraw, rate, readBranch, actions, tooLate,
    full: (id) => { const first = waiting[0]; return first && first.event.id === id ? first.full?.() ?? null : null; },
    get closed() { return closed; },
    forget() { log = []; s().trip = createTrip(); },
    // Adds to the present loadout only what really changed.
    loadout(e) {
      const changes = Object.entries(e).filter(([k, v]) => v !== undefined && s().loadout[k] !== v);
      if (changes.length) emit({ type: "loadout", ...Object.fromEntries(changes) });
    },
    // What would be lost by closing now, in plain words. Empty when nothing is going on.
    busy(turn) {
      const now = s(), count = (n, one, many) => n && `${n} ${n === 1 ? one : many}`, shells = [...now.spells.values()];
      if (closed) return "";
      return [turn && "the running turn", !turn && now.resting && "compacting", count(now.minions.size, "subagent", "subagents"), shells.length && `${count(shells.length, "background shell", "background shells")} (${oneLine(shells.map((x) => x.name).join("; "), 80)})`, count(now.queue.length, "queued message", "queued messages")].filter(Boolean).join(", ");
    },
    // One subagent's own conversation, for a page that was opened after it began.
    story(id) { const t = s().stories.get(id); if (!t) return []; const { events, tools, calls, partial, ...known } = t; return [{ type: "minion.story", ...known, list: events }]; },
    // Everything a page needs to show the session as it is now. `log` holds the last 240 entries.
    snapshot() {
      const now = s(), { loadout: l, session, choices, quest } = now;
      return [
        { type: "reset" }, ...[...now.stories.values()].map(({ events, tools, calls, partial, left, ...known }) => ({ type: "minion.story", ...known, replay: true })), ...log.map((e) => (e.type === "tool" && !now.tools.has(e.id) ? { ...e, done: true, replay: true } : { ...e, replay: true })),
        ...(now.goal && !log.some((e) => e.type === "goal.set" && e.text === now.goal.text) ? [{ type: "goal.set", text: now.goal.text, replay: true }, { type: "goal.check", checks: now.goal.checks, reason: now.goal.reason, replay: true }] : []),
        ...(now.working ? [{ type: "turn.start" }] : [{ type: "turn.end", ok: true, reason: "done" }]),
        { type: "session", ...session }, ...(l.modelId ? [{ type: "loadout", ...l }] : []), ...(choices ? [{ type: "choices", ...choices }] : []),
        { type: "usage", ...Object.fromEntries(["health", "mana", "week"].filter((k) => now.known[k]).map((k) => [k, now[k]])), ...Object.fromEntries(["manaReset", "weekReset", "tokens", "window"].filter((k) => now[k] !== null).map((k) => [k, now[k]])) },
        ...(quest ? [{ type: "quest.start", name: quest.name, title: quest.title }] : []),
        { type: "tasks", list: now.tasks, ...(quest?.measured && { quest: quest.left }) }, { type: "mcp", list: now.mcp },
        ...now.minions.values(), ...now.spells.values(), ...now.queue.map((text) => ({ type: "queue", text })),
        ...(now.suggest ? [{ type: "suggest", text: now.suggest }] : []), ...(now.resting ? [{ type: "rest.start" }] : []), ...(now.thinking ? [{ type: "thinking", on: true }] : []),
        ...(now.stream ? [{ type: "text.stream", ...now.stream }] : []), ...[now.gate, now.plan, now.ask, now.form, now.link].filter(Boolean),
        tripEvent(now.trip), { type: "connection", state: now.connection },
      ];
    },
    end(detail, unread = []) {
      if (closed) return;
      closed = true;
      withdraw(); lost(unread); // in this order: a page whose list of answers closes empties the prompt, and these words go into it
      clearInterval(ticker);
      if (s().working) emit({ type: "turn.end", ok: false, reason: "error", detail });
      emit({ type: "connection", state: "ended", detail });
    },
  };
}
