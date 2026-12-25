// Theme-independent state. An adapter (demo.js, or live.js for Claude Code) sends events;
// a theme reads `state` and subscribes to events. Themes never talk to the agent directly:
// a player's choice goes back through `game.act(name, payload)`, which the adapter handles.
//
//   prompt {text}            text {text}               thinking {on}          rate {value} tokens/s
//   tool {name, detail}      tool.error {name, detail} diff {file, lines}     scry {query}
//   minion.start {id, name, task}                      minion.end {id, result}
//   spell.start {id, name}                             spell.end {id, ok, detail}
//   gate.ask {tool, detail}                            gate.answer {choice}
//   plan.show {steps}                                  plan.end {ok}
//   tasks {list: [{text, done}]}                       usage {health, mana}   0..1, what is LEFT
//   rest.start / rest.end                              rewind {to}
//   loadout {model, effort, mode, haste}               quest.start {name, title} / quest.end {ok}
//   draft {text}   the prompt being written          queue {text}
//   interrupt                 ask {question, options}  ask.answer {index}
//   reset
//
// The core also derives `act` {act, from}, the point in the story: calm, council, battle, peril, rest,
// finale or triumph. Themes use it for music, pace and light.
//
// What the session came to (src/trip.js): `state.trip` counts tool calls, their kinds, changed files, lines, the last tests and the time on this prompt.
//   trip {calls, kinds, files, added, removed, sure, tests, ran, running}   the numbers so far, for a page that was not there from the start. Comes behind the replayed log
//   tool / spell.start {test: true}   the command runs tests, so its end says whether they passed. tool.end {passed: false}: it ended well, but its words say that tests failed (demo only)
//   tool {own: true}          the person ran this with "!", so it is no call of the agent
//   diff {shown: true}        a change that is only looked at (/diff), not one that happens now
//
// Any event may carry `quest` (0..1), the share of the task still to do.
//
// The live adapter also sends the events and fields below. The demo sends none of them, so a theme must work
// without them. Everything optional is left out when Claude Code does not report it.
//
//   text.stream {id, text}    a reply being written: all of its text so far, many times a second. One
//                             `text` with the same id follows when it is complete, so replace, do not append
//   text {id, from}           from: "app" marks a line written by the skin itself, not by the agent
//   turn.start                the agent woke by itself, for example because a background shell finished
//   turn.end {ok, reason, detail}   reason: done | interrupted | error. The only sure sign that work stopped
//   tool {id, by}             by: the id of the minion that made the call, absent for the main agent
//   tool.end {id, name}       the call succeeded; tool.error (which also has id and by) means it failed.
//                             tool.end {stopped: true}: it never finished, because the person declined or interrupted
//   diff {id, by, added, removed, more}   whole-edit line counts; more: lines left out of `lines`
//   minion.end {ok}
//   gate.ask {id, title, reason, lines, always, careful, by, more}
//                             lines: the edit to approve; always: what "always" would allow, and when absent
//                             "always" must not be offered; careful: do not approve on a single key press;
//                             more: how many other requests wait behind this one
//   plan.show {id, text}      text: the whole plan in Markdown; `steps` is only an outline of it
//   ask {id, header, details, multi, number, of}   details: one description per option. Answer with
//                             act("pick", {index}), {indexes: []} when multi, or {text} for own words
//   withdraw {id}             the agent took back this gate, plan or question
//   interrupt {keep}          keep: ids of background shells that go on running
//   usage {tokens, window, manaReset, week, weekReset}   week: 7-day usage left, 0..1. Resets are in epoch ms
//   loadout {modelId}         model is a family name such as "Opus"; modelId is exact, "claude-opus-5-6"
//   choices {models: [{value, label, name}], efforts, modes, haste, commands: [{name, description}]}
//                             what this session offers. act("model" | "effort" | "mode", {value}) picks one
//   session {folder, branch, cost, started, version, plan}   cost: dollars at API prices, an estimate
//   session {worktree, pr: {number, state}}   the worktree's name, "" when it is none. pr: opened in this session; open | merged | closed
//   notice {until}            a usage limit was reached and ends then, in epoch ms
//   notice {level, text}      level: info | warn | error. For the person, not part of the conversation
//   connection {state, detail}   connecting | live | lost | ended
//   sessions {list: [{id, title, at, branch, current}]}   this folder's sessions, newest first, at most 12.
//                             at: last used, in epoch ms. The demo sends this too. act("resume", {id}) reopens
//                             one and act("fresh") starts an empty one; both answer with `reset` and its history
//   notice {confirm: {act, id}}   the action would stop running work, which the text names, and did nothing.
//                             Send the same action with {id, sure: true} to go ahead
//   prompt {images}           how many pictures went with it. Send with act("order", {text, images: [{media, data}],
//                             later}); data is base64. During a turn the agent reads a message at its next step:
//                             `queue` while it waits, `prompt` once read. later: true keeps it until the turn ends
//   files {query, list}       the answer to act("files", {query}): paths inside the folder, best first, at most 8
//   mcp {list: [{name, status, tools}]}   status: connected | needs-auth | failed | disabled | pending; tools: how
//                             many. act("mcp", {name, do: "signin" | "reconnect" | "enable" | "disable"})
//   form {id, server, message, fields: [{name, label, hint, type, options: [{value, label}], required, value}]}
//                             an MCP server asks for something. type: text | number | yesno | choice | multi
//   link {id, server, message, url}   an MCP server wants a web page opened. Show the whole address; never open it
//                             without a click. Answer both with act("form", {id, ok, values}); values: {name: value},
//                             with the options' `value` for choice and an array of them for multi
//   form.end {id, ok}         the form or link was answered. `withdraw` also takes back a form or link
//   session {agent, approvals}   claude | codex | fx. approvals: Codex only, how its own settings answer approval requests.
//                             Codex has no modes to choose (choices.modes is empty); loadout.mode names its sandbox
//   replay: true              on any event that retells the past, so it needs no sound or effect
//
// Added after reading how t3code follows its agents. `kind` is filled in here when an adapter leaves it out.
//
//   tool {id, kind, about}    kind: read | run | edit | web | agent | skill | tool (see kindOf). about: the agent's own words for it.
//                             An edit starts with `tool` and ends with `diff`; a web call starts with `scry`
//                             kind "skill": the agent takes up a skill, `detail` is its name first. It also comes when the person
//                             types /its-name. `state.skills` lists the ones in use this turn
//   tool {done: true}         a replayed call that is over, so it is not kept as running
//   tool.progress {id, seconds, line}   still running: how long, and the last line of output when known
//   tool.end {id, note}       note: the result in a few words, "42 lines", "3 files", or the last line of output
//   tool.end / tool.error {out}   the output itself, at most 40 lines, for a call that the person opens
//   denied {id, name, detail, reason}   the agent's own rules refused a call; nobody was asked
//   goal.set {text}           a /goal is active: the agent may not stop until a check says it holds
//   goal.check {checks, reason}   it was checked and does not hold yet; reason: what is missing
//   goal.end {met, reason, checks, cleared}   met: it holds. Otherwise given up, or cleared by the person (cleared)
//   ship {kind, text, url}    url: of a pull request, when known; session.pr has it too. Work left this folder or was sealed: commit | push | merge | rebase | pr
//   memory {list}             notes from earlier sessions that the agent just recalled, as short names
//   minion.update {id, doing, steps, tokens, model, modelId}   what a subagent is at now, and the model it runs on once that is known (Claude: from its
//                             first message; Codex does not say it). minion.start may carry model and modelId too
//   minion.text {id, key, text, live}   a subagent said this. id: the subagent. key: of this text; the same key again replaces it. live: it is still being
//                             written, and all of it so far. Both servers send it whole
//   minion.story {id, ...}    what is known about a subagent of this session, also when it is over. With `list` it is its whole story, the answer to
//                             act("visit", {id}); without, the page came later and the story is `partial` until it is asked for
//                             act("stopAgent", {id}) stops one subagent. There is no way to write to one: say it to the agent, which can pass it on
//   retry {attempt, of, wait, reason}   the API did not answer; wait: seconds until the next try, null when unknown
//   swap {from, to, reason}   the work moved to another model by itself
//   suggest {text}            what the person may want to say next; "" takes it back
//   rest.start {auto, before} rest.end {ok, before, after}   compacting: tokens before and after, when known
//   turn.end {seconds, files, added, removed}   what the turn came to
//
// For the shortcuts (src/engine/keys.js):
//   keys {bindings}           the blocks of the person's own keybindings.json, whenever it changes
//   history {list}            the answer to act("history"): earlier prompts of this folder, oldest first
//   notice {level, text, unsent, waited}   unsent: words that did not reach the agent. waited: so many messages were still queued when the session ended, all of them in unsent
//   queue.back {list, images, page}   the answer to act("recall", {page}): what was still queued, taken back. act("recall", {page, text}): only that one
//   spell.out {id, out}       the answer to act("output", {id}): the end of what a background command wrote. act("stopShell", {id}) stops one
//   editor {text, note, page} the prompt as it was just saved in the person's editor, after act("editor", {text, page})
//   order {shell: true}       act("order", {text, shell: true}) runs a command of the person's own and tells the agent what came out
//   Others: act("now", {text, images}), act("background"), act("killAgents"), act("think"), act("exit")
//   gate, plan                act("answer" | "march", {comment}) sends words along with the answer
//
// `state.stories` has one story per subagent, id -> {id, name, task, prompt, model, modelId, doing, steps, tokens, calls, over, partial, events, tools, nth, began, ended}, and keeps
// it when the subagent is done (over: {ok, result}), until `reset`. events: its own `text`, `tool`, `tool.end`, `diff` ... without `by`; tools: what runs now.
//
// `state.known` says which gauges have had a real reading; do not show the others as full.
// `state.quest.measured` is false until real progress is reported.
// On (re)connecting, live.js sends `reset` and then replays the session so far.

import { countTrip, createTrip } from "./trip.js";

const KINDS = { Read: "read", Grep: "read", Glob: "read", LS: "read", LSP: "read", NotebookRead: "read", Bash: "run", Shell: "run", PowerShell: "run", Monitor: "run", BashOutput: "run", Edit: "edit", Write: "edit", MultiEdit: "edit", NotebookEdit: "edit", WebSearch: "web", WebFetch: "web", Agent: "agent", Task: "agent", Skill: "skill",
  read_file: "read", glob_files: "read", grep_files: "read", read_tool_result: "read", shell: "run", edit_file: "edit", write_file: "edit", web_search: "web", web_fetch: "web", subagent: "agent" /* the names of fx */ };
export const kindOf = (name = "") => KINDS[name] ?? "tool";

const actOf = (s, e) => {
  if (s.resting) return "rest";
  if (e.type === "goal.end") return e.met ? "triumph" : "calm";
  if (e.type === "quest.end") return e.ok ? (s.goal ? "battle" : "triumph") : "calm";
  if (s.goal && s.working) return s.goal.checks > 1 ? "finale" : "battle";
  if (s.quest) return s.quest.left <= 0.3 ? "finale" : s.health < 0.2 ? "peril" : "battle";
  if (s.plan || s.thinking) return "council";
  return s.act === "triumph" && e.type !== "prompt" ? "triumph" : "calm";
};
const clamp = (x) => Math.min(1, Math.max(0, x));
const fresh = () => ({
  health: 1, mana: 1, rate: 0, resting: false, thinking: false, quest: null, gate: null, plan: null, ask: null, tasks: [], queue: [], act: "calm", working: false,
  week: null, manaReset: null, weekReset: null, tokens: null, window: null, known: { health: false, mana: false, week: false },
  stream: null, tools: new Map(), choices: null, session: {}, sessions: [], connection: null, files: null, mcp: [], form: null, link: null, goal: null, retry: null, suggest: "", skills: [],
  trip: createTrip(), minions: new Map(), stories: new Map(), spells: new Map(), loadout: { model: "Opus", effort: "high", mode: "Manual", haste: false },
});

// The story of one subagent: what it said and did, in its order. The oldest entries go when it gets very long.
const MOST = 600, STORIES = 40, TOLD = /^(tool|scry|tool\.end|tool\.error|diff|denied)$/, META = ["name", "task", "prompt", "model", "modelId", "doing", "steps", "tokens", "over", "partial"];
const storyOf = (s, id) => {
  let t = s.stories.get(id); if (t) return t; t = { id, name: "agent", task: "", over: null, partial: false, calls: 0, left: 0, events: [], tools: new Map() }; s.stories.set(id, t);
  if (s.stories.size > STORIES) for (const [old, x] of s.stories) if (x.over && old !== id) { s.stories.delete(old); break; } return t;
};
const known = (t, e) => { for (const k of META) if (e[k] !== undefined) t[k] = e[k]; };
const add = (t, { by, quest, ...e }) => {
  if (e.type === "tool" || e.type === "scry") { t.calls++; if (e.id && !e.done && !e.replay) t.tools.set(e.id, e); } else if (e.id && e.type !== "text") t.tools.delete(e.id);
  t.events.push(e); if (t.events.length > MOST) { t.events.shift(); t.left++; }
};
const tellStory = (s, e) => {
  if (e.by && TOLD.test(e.type)) return add(storyOf(s, e.by), e);
  if (e.type === "prompt") for (const t of s.stories.values()) if (t.over) t.old = true; // the next of its kind is number 1 again
  if (e.type === "minion.start") { const t = storyOf(s, e.id), again = t.over; known(t, e); t.over = null; t.ended = undefined; t.began = e.replay ? undefined : Date.now(); /* unknown for what is only retold */ if (!t.nth || t.old) t.nth = 1 + Math.max(0, ...[...s.stories.values()].filter((x) => x !== t && !x.old && x.name === t.name).map((x) => x.nth ?? 0)); t.old = false; if (e.prompt && (again || !t.events.some((x) => x.type === "prompt")) && !t.partial) add(t, { type: "prompt", text: e.prompt }); }
  else if (e.type === "minion.update" && s.stories.has(e.id)) known(s.stories.get(e.id), e); else if (e.type === "minion.text") { const t = storyOf(s, e.id), x = { type: "text", id: e.key, text: e.text, live: !!e.live }, had = e.key && t.events.findLast((y) => y.type === "text" && y.id === e.key); if (had) Object.assign(had, x); else add(t, x); }
  else if (e.type === "minion.end" && s.stories.has(e.id)) { const t = s.stories.get(e.id); t.over = { ok: e.ok !== false, result: e.result ?? "" }; if (t.began && !e.replay) t.ended = Date.now(); else t.began = undefined; t.tools.clear(); }
  else if (e.type === "minion.story") { const t = storyOf(s, e.id); known(t, e); t.partial = !e.list; if (e.list) { t.events = []; t.calls = 0; t.tools.clear(); t.left = e.left ?? 0; for (const x of e.list) add(t, x); if (t.over) t.tools.clear(); } }
};

export function createGame() {
  const listeners = new Set(), one = (fn, e, s) => { try { fn(e, s); } catch (error) { game.fault(`event ${e.type}`, error); } }, hear = (e, s) => { for (const fn of listeners) one(fn, e, s); }; let held = null; // held: events that wait while one theme takes over from another
  const game = {
    state: fresh(),
    act: () => {},
    /** A listener failed. The others still hear the event. src/main.js writes it down once. */ fault: (where, error) => console.error(where, error),
    on(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    // For a change of theme (src/next.js). Events wait between hold() and flow(), then they are sent in their order.
    hold() { held ??= []; }, flow() { const list = held ?? []; held = null; for (const e of list) if (e.type !== "connection" || e.state !== game.state.connection) game.send(e); },
    /** Who listens now. `tell` gives events to those who came since and changes no state; `only` sends the others away. */
    get heard() { return new Set(listeners); }, tell(events, known) { for (const e of events) for (const fn of [...listeners]) if (!known.has(fn)) one(fn, e, game.state); }, only(known) { for (const fn of [...listeners]) if (!known.has(fn)) listeners.delete(fn); },
    send(e) {
      if (held) return void held.push(e);
      if (e.type === "reset") game.state = fresh();
      const s = game.state, was = s.working;
      if (e.type === "tool" || e.type === "scry") e.kind ??= e.type === "scry" ? "web" : kindOf(e.name);
      if (s.retry && /^(text|tool|scry|thinking|turn|interrupt)/.test(e.type)) s.retry = null;
      if (s.suggest && /^(prompt|turn\.start)$/.test(e.type)) s.suggest = "";
      switch (e.type) {
        case "usage":
          for (const k of ["health", "mana", "week"]) if (e[k] !== undefined) { s[k] = clamp(e[k]); s.known[k] = true; }
          for (const k of ["manaReset", "weekReset", "tokens", "window"]) if (e[k] !== undefined) s[k] = e[k];
          break;
        case "rate": s.rate = e.value; break;
        case "thinking": s.thinking = e.on; break;
        case "minion.start": s.minions.set(e.id, e); break;
        case "minion.end": s.minions.delete(e.id); for (const [id, t] of s.tools) if (t.by === e.id) s.tools.delete(id); /* one that was cut off sends no end of its last call */ break;
        case "spell.start": s.spells.set(e.id, e); break;
        case "spell.end": s.spells.delete(e.id); break;
        case "gate.ask": s.gate = e; break;
        case "gate.answer": s.gate = null; break;
        case "plan.show": s.plan = e; break;
        case "plan.end": s.plan = null; break;
        case "tasks": s.tasks = e.list; break;
        case "loadout": { const { type, ...rest } = e; Object.assign(s.loadout, rest); break; }
        case "prompt": s.working = true; { const i = s.queue.indexOf(e.text); if (i >= 0) s.queue = s.queue.toSpliced(i, 1); } break;
        case "queue": s.queue = [...s.queue, e.text]; break;
        case "queue.back": for (const t of e.list) { const i = s.queue.indexOf(t); if (i >= 0) s.queue = s.queue.toSpliced(i, 1); } break;
        case "ask": s.ask = e; break;
        case "ask.answer": s.ask = null; break;
        case "interrupt": Object.assign(s, { working: false, resting: false, skills: [], thinking: false, gate: null, plan: null, ask: null, form: null, link: null, rate: 0, stream: null }); s.tools.clear(); for (const id of s.spells.keys()) if (!e.keep?.includes(id)) s.spells.delete(id); break;
        case "text": s.working = !e.final || (s.working && !!s.goal); /* with a goal the agent goes on after an answer */ s.stream = null; break;
        case "text.stream": s.working = true; s.stream = { id: e.id, text: e.text }; break;
        case "turn.start": s.working = true; break;
        case "turn.end": Object.assign(s, { working: false, skills: [], thinking: false, rate: 0, stream: null }); s.tools.clear(); break;
        case "tool": case "scry": if (e.kind === "skill" && !e.replay && !e.by) s.skills = [...new Set([...s.skills, (e.detail ?? "").split(" ")[0]])]; if (e.id && !e.done) s.tools.set(e.id, e); break;
        case "tool.end": case "tool.error": case "diff": case "denied": s.tools.delete(e.id); break;
        case "goal.set": s.goal = { text: e.text, checks: 0, reason: "" }; break;
        case "goal.check": if (s.goal) Object.assign(s.goal, { checks: e.checks ?? s.goal.checks + 1, reason: e.reason ?? "" }); break;
        case "goal.end": s.goal = null; break;
        case "minion.update": if (s.minions.has(e.id)) { const { type, ...rest } = e; s.minions.set(e.id, { ...s.minions.get(e.id), ...rest }); } break;
        case "retry": s.retry = e; break;
        case "suggest": s.suggest = e.text; break;
        case "withdraw": for (const k of ["gate", "plan", "ask", "form", "link"]) if (s[k]?.id === e.id) s[k] = null; break;
        case "choices": { const { type, ...rest } = e; s.choices = rest; break; }
        case "session": { const { type, ...rest } = e; Object.assign(s.session, rest); break; }
        case "form": case "link": s[e.type] = e; break;
        case "form.end": for (const k of ["form", "link"]) if (s[k]?.id === e.id) s[k] = null; break;
        case "files": s.files = { query: e.query, list: e.list }; break;
        case "mcp": s.mcp = e.list; break;
        case "sessions": s.sessions = e.list; break;
        case "connection": s.connection = e.state; break;
        case "rest.start": s.resting = true; break;
        case "rest.end": s.resting = false; break;
        case "quest.start": s.quest = { name: e.name, title: e.title, left: 1, measured: false }; break;
      }
      tellStory(s, e);
      if (!e.replay) countTrip(s.trip, e, { was, works: s.working, waits: !!(s.gate || s.plan || s.ask || s.form || s.link) });
      if (e.quest !== undefined && s.quest) { s.quest.left = clamp(e.quest); s.quest.measured = true; }
      hear(e, s);
      const act = actOf(s, e);
      if (act !== s.act) { const from = s.act; s.act = act; hear({ type: "act", act, from }, s); }
      if (e.type === "quest.end") s.quest = null;
    },
  };
  return game;
}
