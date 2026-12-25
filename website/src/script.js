// Plays the jobs that sessions.js puts together, one after the other and without an end, as an agent would do them. No page in here: agent.js and the test (../test/script.test.mjs) bring what it needs.
//   const clock = createClock(), script = createScript({ game, clock, r: chance(7), note, unnote, active, knows });
//   script.open()                a new session: another project          script.open(id)   one of the list
//   await script.round()         the next job, from the message to the answer; script.last tells what was in it
//   note(kind, words) -> bool    one sentence at the thing itself, false when there is no room for one now. unnote(kind). knows: Set of the kinds that need no words any more, because they were shown or the person did it
//   active()                     the person has the hand on it, so the script waits longer and leaves the switches alone
// A job runs the way its parts allow: the request can be refused, subagents can be stopped, a first change may not be enough, and the context is compacted when it is full. A sentence about a result is only said when that result was seen (`f`).
import { brief } from "./brief.js";
import { createStudio } from "./sessions.js"; import { AROUND, word } from "./parts.js";

export function createClock() {
  let time = 0, run = 0, waits = []; const wait = (at, ok) => { const mine = run; return new Promise((go) => waits.push({ at, ok, go: () => mine === run && go(!!ok?.()) })); };
  return { get time() { return time; }, sleep: (t) => wait(time + t), until: (ok, most = Infinity) => wait(time + most, ok), /** What runs now never goes on. */ cut() { run++; waits = []; },
    tick(dt) { time += dt; const due = waits.filter((w) => w.at <= time || w.ok?.()); if (due.length) { waits = waits.filter((w) => !due.includes(w)); for (const w of due) w.go(); } } };
}

export const SWITCHES = ["effort", "model", "fast"], CYCLE = { model: ["Opus", "Sonnet", "Haiku"], effort: ["low", "medium", "high", "xhigh", "max"], mode: ["Manual", "Accept edits", "Plan", "Auto"] };
const WINDOW = 200000, FULL = 0.84;
export const WORDS = { // one short sentence at the thing itself. What people who know agents see for themselves (a search, an edit, a web page) has none
  effort: "This sets how hard the agent thinks. Try it.", plan: "It shows its plan first. Y to start, N to keep planning.", ask: "It asks before running anything. Y or N, nothing really runs here.", crew: "These are subagents. Click one to see what it's doing.", back: "This is the subagent's own chat. Esc takes you back.",
  question: "This one's your decision. Press a number.", shell: "This keeps running in the background.", queue: "You can type while it works. It reads that next.", undo: "Undo reverts the last change.", goal: "A goal: it keeps going until this is true.", full: "The context is full, so it compacts and keeps going." };

// Which of the invented commands run tests, and whether their last words say that some failed: for the lamps that show it (state.trip in the skin)
const TESTS = /^(npx vitest run|npm test|pytest|go test|cargo test|bundle exec rspec)\b/, broke = (note = "") => { const [, a, b, word] = /^([\d,]+) of ([\d,]+) (passed|failed)$/.exec(note) ?? []; return word === "failed" || (word && a !== b); };
const marked = (e) => (e.type === "tool" && TESTS.test(e.detail ?? "") ? { ...e, test: true } : e.type === "tool.end" && broke(e.note) ? { ...e, passed: false } : e);

export function createScript({ game, clock, r, note = () => true, unnote = () => {}, active = () => false, inside = () => null, quiet = () => false, offer = () => "", near = () => false, knows = new Set() }) {
  const { sleep, until } = clock, s = () => game.state, send = (e) => game.send(marked(e)), studio = createStudio(r), nextSwitch = r.deck(SWITCHES); let count = 0, tokens = 0, rounds = 0, f = null, last = null, home = null, ahead = null; // home: the session. ahead: the job that comes next, when it is known already
  const id = (k) => `${k}${count++}`, beat = (t) => sleep(t * (0.8 + r() * 0.5) * (s().loadout.haste ? 0.7 : 1)), used = (n) => { tokens = Math.min(WINDOW * 0.96, tokens + n); send({ type: "usage", health: 1 - tokens / WINDOW, tokens, window: WINDOW }); };
  const teach = (kind) => { if (knows.has(kind) || !WORDS[kind] || note(kind, WORDS[kind]) === false) return false; knows.add(kind); return true; }, hush = unnote;
  const turn = async () => { if (quiet()) await until(() => !quiet(), 20); }, say = async (text, more = {}) => { await turn(); const me = id("a"), all = Math.min(2.4, text.length / 60); for (let t = 0; t < all; t += 0.06) { send({ type: "text.stream", id: me, text: text.slice(0, Math.ceil(text.length * t / all)) }); await sleep(0.06); } send({ type: "text", id: me, text, ...more }); f?.said.push(text); };
  const call = async (name, detail, result, { seconds = 0.8 + r(), cost = r.int(1500, 5000), kind } = {}) => { await turn(); const me = id("t"); send({ type: "tool", id: me, name, detail, ...(kind && { kind }) }); await sleep(seconds); if (s().tools.has(me)) send({ type: "tool.end", id: me, name, ...(result && { note: result }) }); used(cost); if (name === "Read") f.read.add(detail); };
  const read = (file) => call("Read", file, home.size(file)), skill = (name) => call("Skill", name, "", { kind: "skill", seconds: 1.1, cost: 900 });
  /** A request, a question or a change of place waits as long as near(why) says so: then the switch of the worlds is being shown. The agent looks around meanwhile, so that it never seems to be stuck; between two jobs it simply is not there yet */
  const around = r.shuffle(AROUND), room = async (why) => {
    for (let n = 0; near(why); n++) { await turn(); if (!s().working || !f) { await sleep(0.3); continue; }
      const next = n % 3 !== 2 && around.length ? around.pop()(home, (a, b) => r.int(a, b), f.job.fix?.file ?? "README.md") : null; if (next) { const [text, name, what, result] = next; if (!(name === "Read" && f.read.has(what))) { await say(text); await beat(0.3); await call(name, what, result ?? home.size(what)); await beat(0.8); } }
      else { send({ type: "thinking", on: true }); await sleep(2.6); send({ type: "thinking", on: false }); await beat(around.length ? 0.4 : 1.6); } }
  };
  const edit = async ({ file, lines, says }, { fails = false } = {}) => { // never blind: a file is read before it is changed
    await room("scene"); if (says) await say(says); if (!f.read.has(file)) await read(file); if (fails) { const me = id("t"); send({ type: "tool", id: me, name: "Edit", detail: file }); await sleep(0.9); send({ type: "tool.error", id: me, name: "Edit", detail: "String to replace not found in file" }); await say(studio.say("changed")); await read(file); }
    const me = id("t"), added = lines.filter((l) => l[0] === "+").length, removed = lines.filter((l) => l[0] === "-").length; send({ type: "tool", id: me, name: "Edit", detail: file }); await beat(1); send({ type: "diff", id: me, name: "Edit", file, added, removed, lines }); home.changed(file, added - removed); f.edits.push({ file, added, removed }); f.proven = false; used(r.int(700, 1600)); await beat(0.7);
  };
  const plan = (done) => send({ type: "tasks", list: f.job.plan.map((text, i) => ({ text, done: i < done, active: i === done })) }), answered = (ok) => { const since = clock.time; return until(() => ok() || (clock.time - since > 11 && !active()), 60); }; // nobody answers: after 11 s the script does it itself, but not while somebody has a hand on something
  /** Asks before a command. No is an answer too. */ const allowed = async ({ cmd, why, always }) => {
    await turn(); if (s().loadout.mode === "Auto" || home.always.has(always) || f.allowed.has(cmd)) return true; /* the person said that nobody has to be asked, or said yes to this command in this job */ await room(); f.kinds.add("ask"); f.answer = null;
    send({ type: "gate.ask", id: id("g"), tool: "Bash", title: "Allow Bash?", detail: cmd, reason: why, always: `allow Bash(${always}) in this project` }); await sleep(0.9); if (s().gate) teach("ask"); await answered(() => !s().gate); hush("ask");
    if (s().gate) { f.answer = r.yes(0.55) ? "allow" : r.yes(0.7) ? "always" : "deny"; send({ type: "gate.answer", id: s().gate.id, choice: f.answer }); } await beat(0.6); if (f.answer === "always") home.always.add(always); if (f.answer !== "deny") f.allowed.add(cmd); return f.answer !== "deny";
  };

  // ---- the parts
  const parts = {
    async switch(kind) { // by the person or by the script
      const key = kind === "fast" ? "haste" : kind, was = s().loadout[key]; if (teach(kind)) await until(() => s().loadout[key] !== was, 6); if (s().loadout[key] === was && !active()) send({ type: "loadout", [key]: kind === "fast" ? !was : r.pick(CYCLE[kind].filter((x) => x !== was)) }); await beat(1.2); hush(kind);
    },
    async plan() { await turn(); const steps = f.job.plan;
      for (let i = 0; i < 2; i++) { await room(); send({ type: "plan.show", id: id("p"), steps, text: steps.map((t, i) => `${i + 1}. ${t}`).join("\n") }); await sleep(0.8); teach("plan"); await answered(() => !s().plan); hush("plan"); if (s().plan) { send({ type: "plan.end", id: s().plan.id, ok: true }); f.planned = true; } if (f.planned) return; await say(studio.say(i ? "own" : "noPlan")); if (!i) await parts.look(1); }
    },
    async look(n) { if (CYCLE.effort.indexOf(s().loadout.effort) > 2) n++; /* more effort reads more */ for (const [name, what, result] of f.job.look.filter(([, what]) => !f.seen.has(what)).slice(0, n)) { f.seen.add(what); if (name === "Read") { if (!f.read.has(what)) await read(what); } else await call(name, what, result); } },
    async run(when) { // when: before | after
      if (when === "before" && f.tried) return void (await until(() => !trial_, 8)); f.asks = true;
      const { run } = f.job, still = when === "after" && f.job.second && !f.repaired, end = when === "before" ? run.bad : still ? run.still : run.good; if (!(await allowed(run))) return say(studio.say("denied"));
      const me = id("t"); send({ type: "tool", id: me, name: "Bash", detail: run.cmd }); for (const [i, line] of [...run.lines, ...(when === "before" && run.red ? [run.red] : [])].entries()) { await beat(0.9); send({ type: "tool.progress", id: me, seconds: i + 1, line }); } await sleep(0.5); send({ type: "tool.end", id: me, name: "Bash", note: end }); used(3000); f.ran.push(end); if (when === "after") f.proven = !still;
    },
    async crew() {
      if (f.scouted) return; const { team } = f.job; f.kinds.add("crew"); await say(studio.say("crew", word(team.length)));
      for (const m of team) { m.id = id("m"); send({ type: "minion.start", id: m.id, name: m.name, task: m.task, model: r.pick(CYCLE.model), prompt: `${m.task}. Read only, don't change anything.` }); await sleep(0.5); send({ type: "minion.update", id: m.id, doing: m.doing, steps: 1, tokens: r.int(4, 12) * 1000 }); send({ type: "minion.text", id: m.id, key: `${m.id}a`, text: m.says[0] }); }
      const here = (m) => s().minions.has(m.id), end = (m) => { for (const t of [...s().tools.values()].filter((t) => t.by === m.id)) send({ type: "tool.end", by: m.id, id: t.id, name: t.name, note: m.result }); }; for (const m of r.shuffle(team)) if (here(m)) { send({ type: "tool", by: m.id, id: id("t"), name: m.call[0], detail: m.call[1] }); await beat(0.6); }
      let went = false; if (teach("crew")) { await until(() => (went = !!inside()) || !s().minions.size, active() ? 14 : 7); hush("crew"); } else await beat(2); if (went) { await sleep(0.8); teach("back"); }
      for (const m of r.shuffle(team)) { await beat(1.2); if (!here(m)) continue; end(m); send({ type: "minion.text", id: m.id, key: `${m.id}b`, text: m.says[1] }); send({ type: "minion.update", id: m.id, steps: r.int(3, 9), tokens: r.int(13, 40) * 1000 }); } await until(() => !inside(), 25); hush("back");
      const kept = team.filter(here); for (const m of kept) { send({ type: "minion.end", id: m.id, ok: true, result: m.found }); await beat(0.4); } used(9000); f.crew = kept.length; f.lost = team.length - kept.length;
    },
    async web() { if (f.webbed) return; const me = id("t"), { q, result, says } = f.job.web; await room("scene"); await turn(); send({ type: "scry", id: me, name: "WebSearch", query: q }); await beat(2.2); send({ type: "tool.end", id: me, name: "WebSearch", note: result }); await say(says); used(6000); },
    async question() { await turn();
      const q = f.job.question; await room(); send({ type: "ask", id: id("q"), header: q.header, question: q.text, options: q.options.map(([o]) => o) }); await sleep(0.8); teach("question"); f.picked = null; await answered(() => !s().ask); hush("question"); if (s().ask) { f.picked = r.int(0, q.options.length - 1); send({ type: "ask.answer", index: f.picked }); }
      const chosen = q.options[f.picked]; if (!chosen) return say(studio.say("kept")); await say(chosen[2]); const [file, line] = f.job.L.set(q.key, chosen[1]); await edit({ file, lines: [line] });
    },
    async shell() { const { shell } = f.job, me = id("s"); f.shell = me; await turn(); send({ type: "spell.start", id: me, name: shell.cmd }); if (teach("shell")) { await beat(3); hush("shell"); } else await beat(0.8); if (s().spells.has(me)) send({ type: "tool.progress", id: me, line: shell.line }); },
    async queue() { send({ type: "queue", text: f.job.later.ask }); f.later = true; if (teach("queue")) { await beat(3); hush("queue"); } },
    async undo() { const { wrong } = f.job, had = [f.edits.length, f.proven]; await edit(wrong); send({ type: "queue", text: wrong.stop }); await beat(1.2); send({ type: "prompt", text: wrong.stop }); const taught = teach("undo"); await beat(1); send({ type: "rewind", to: "before the last edit" }); home.changed(wrong.file, f.edits.at(-1).removed - f.edits.at(-1).added); f.edits.length = had[0]; f.proven = had[1]; await say(wrong.back); if (taught) hush("undo"); },
    async log() { const [file, result] = f.job.big; await call("Read", file, result, { seconds: 1.6, cost: r.int(38000, 61000) }); },
    async room() { if (tokens > WINDOW * FULL) await parts.compact(true); },
    async compact(auto) { await room(); const before = tokens; send({ type: "rest.start", auto, before }); teach("full"); await sleep(auto ? 8 : 6); tokens = r.int(11, 19) * 1000; send({ type: "usage", health: 1 - tokens / WINDOW, tokens, window: WINDOW }); send({ type: "rest.end", ok: true, before, after: tokens }); f?.kinds.add("full"); await beat(1.4); hush("full"); },
  };
  /** The subagents of this job before their turn, beside whatever it does: for the first seconds of a world (showing.js). A job without any sends some that look around. They keep their own time, so nothing that ends the job leaves them behind. */
  let out = []; const scouts = () => {
    for (const o of out) if (s().minions.has(o.m.id) && inside() !== o.m.id) { for (const c of [...s().tools.values()].filter((c) => c.by === o.m.id)) send({ type: "tool.end", by: o.m.id, id: c.id, name: c.name, note: o.m.result }); send({ type: "minion.end", id: o.m.id, ok: true, result: o.m.found }); o.gone = true; } /* those of the last world are done, so that new ones can come */ out = out.filter((o) => !o.gone);
    if (s().minions.size > 1) return; const ours = f && !f.over && f.job.has.has("crew") && !f.crew && !f.lost, team = ours ? f.job.team : studio.scouts(home); if (ours) { f.scouted = true; f.kinds.add("crew"); }
    out = team.map((m, i) => { m.id = id("m"); const go = clock.time + i * 0.35, end = go + 6.5 + r() * 2.5, tool = id("t"); return { m, end, does: [
      [go, () => { send({ type: "minion.start", id: m.id, name: m.name, task: m.task, model: r.pick(CYCLE.model), prompt: `${m.task}. Read only, don't change anything.` }); send({ type: "minion.update", id: m.id, doing: m.doing, steps: 1, tokens: r.int(4, 12) * 1000 }); send({ type: "minion.text", id: m.id, key: `${m.id}a`, text: m.says[0] }); }],
      [go + 1.4, () => send({ type: "tool", by: m.id, id: tool, name: m.call[0], detail: m.call[1] })],
      [end - 1.6, () => { send({ type: "tool.end", by: m.id, id: tool, name: m.call[0], note: m.result }); send({ type: "minion.text", id: m.id, key: `${m.id}b`, text: m.says[1] }); send({ type: "minion.update", id: m.id, steps: r.int(3, 9), tokens: r.int(13, 40) * 1000 }); }],
    ] }; }); if (ours) { f.crew = team.length; }
  };
  const tick = () => { if (looked?.[0] <= clock.time) { const [, go] = looked; looked = null; go(); } while (trial_?.[0]?.[0] <= clock.time) { trial_.shift()[1](); if (!trial_.length) trial_ = null; } for (const o of out) { while (o.does[0]?.[0] <= clock.time) { const first = o.does.length === 3, go = o.does.shift()[1]; if (first || s().minions.has(o.m.id)) go(); else o.does = []; } if (!o.does.length && clock.time >= o.end && inside() !== o.m.id) { if (s().minions.has(o.m.id)) { send({ type: "minion.end", id: o.m.id, ok: true, result: o.m.found }); used(3000); } o.gone = true; } } out = out.filter((o) => !o.gone); };
  /** The tests, beside whatever goes on. When the job has not seen them fail yet, this is that run, and it fails; else it is the whole suite, and that is green. s: how long it takes. twice(): the whole suite in any case, one test of it fails (then it is called), and the second run is green */
  let trial_ = null; const trial = (seconds = 3, twice = null) => {
    while (trial_?.length) trial_.shift()[1](); trial_ = null; /* one from the world before is done now, or this one would not come */ if (twice) { const n = home.suite, now = clock.time, one = id("t"), two = id("t"), cmd = home.L.all, there = (id) => s().tools.has(id), run = (id) => send({ type: "tool", id, name: "Bash", detail: cmd }); run(one); let red = false;
      trial_ = [[now + seconds * 0.4, () => there(one) && send({ type: "tool.progress", id: one, seconds: 1, line: `${n} tests` })], [now + seconds, () => { if (there(one)) { red = true; twice(); send({ type: "tool.error", id: one, name: "Bash", detail: `1 of ${n} failed: it ran out of time` }); } }], [now + seconds + 0.8, () => red && run(two)], [now + seconds * 2 + 1.6, () => { if (there(two)) send({ type: "tool.end", id: two, name: "Bash", note: `${n} of ${n} passed` }); used(2500); }]]; return; } const { run, has } = f?.job ?? {}, ours = !!run && !f.over && !f.ran.length && !f.asks && !has.has("test"), bad = ours && !!run.red, cmd = ours ? run.cmd : home.L.all, me = id("t"), n = home.suite; if (ours) { f.tried = true; f.ran.push(run.bad); f.allowed.add(cmd); }
    send({ type: "tool", id: me, name: "Bash", detail: cmd }); const lines = ours ? [...run.lines, ...(bad ? [run.red] : [])] : [`${n} tests`, "nothing failed so far"], from = clock.time;
    trial_ = [...lines.map((line, i) => [from + seconds * (i + 1) / (lines.length + 1), () => send({ type: "tool.progress", id: me, seconds: i + 1, line })]), [from + seconds, () => { send(bad ? { type: "tool.error", id: me, name: "Bash", detail: run.bad } : { type: "tool.end", id: me, name: "Bash", note: ours ? run.bad : `${n} of ${n} passed` }); used(1500); }]].map(([at, go]) => [at, () => s().tools.has(me) && go()]);
  };
  /** A look on the web, beside whatever goes on. s: how long it takes */
  let looked = null; const search = (seconds = 2.4) => { const own = !f?.over && !f?.webbed && f?.job?.web, web = own || { q: `${home.L.name} release notes`, result: "6 results" }; if (looked) return; if (own) f.webbed = true; const me = id("t"); send({ type: "scry", id: me, name: "WebSearch", query: web.q }); looked = [clock.time + seconds, () => { if (s().tools.has(me)) send({ type: "tool.end", id: me, name: "WebSearch", note: web.result }); used(3000); }]; };
  const over = () => { send({ type: "rate", value: 0 }); send({ type: "turn.end", ok: true, reason: "done", seconds: Math.max(1, Math.round(clock.time - f.from)), files: new Set(f.edits.map((e) => e.file)).size, added: f.edits.reduce((a, e) => a + e.added, 0), removed: f.edits.reduce((a, e) => a + e.removed, 0) }); };

  // ---- a large job
  const large = async (job) => {
    const { has } = job, goal = has.has("goal") ? job.goal : null; await room("scene"); send({ type: "prompt", text: goal ? `/goal ${goal}` : job.ask }); if (goal) send({ type: "goal.set", text: goal }); send({ type: "rate", value: r.int(48, 90) }); send({ type: "thinking", on: true }); const taught = goal && teach("goal"); if (taught) await sleep(1.6); await beat(1.4); send({ type: "thinking", on: false }); await say(job.start); if (taught) hush("goal");
    if (has.has("plan")) { await parts.look(1); await parts.plan(); } plan(0); if (r.yes(0.3)) await parts.switch(nextSwitch()); await parts.look(r.int(1, 3)); if (has.has("shell")) await parts.shell(); if (has.has("log")) await parts.log(); await parts.room();
    const run = async () => { if (has.has("test")) { if (has.has("skill")) { await skill("test-first"); f.skilled = true; } await edit(job.first); } await parts.run("before"); plan(1); }, early = r.yes(0.5); if (early) await run(); if (has.has("crew")) await parts.crew(); if (!early) await run(); if (has.has("later")) await parts.queue(); await parts.room();
    for (const k of r.shuffle(["web", "question", "undo"]).filter((k) => has.has(k))) await parts[k]();
    await say(!f.lost || f.crew ? job.cause : `${studio.say("stopped")}${job.cause}`); plan(2); await edit(job.fix, { fails: r.yes(0.12) }); plan(3); if (goal) send({ type: "goal.check", checks: 1, reason: "Not verified yet." });
    if (f.answer !== "deny") { await parts.run("after"); if (f.answer !== "deny" && !f.proven) { if (goal) send({ type: "goal.check", checks: 2, reason: `Last run: ${f.ran.at(-1)}.` }); await say(studio.say("still")); await edit(job.second); f.repaired = true; await parts.run("after"); } }
    if (f.shell && s().spells.has(f.shell)) send({ type: "spell.end", id: f.shell, ok: f.proven, detail: f.proven ? job.shell.done : "stopped" }); if (f.proven) plan(4); await parts.room();
    if (f.proven && r.yes(0.6)) { if (has.has("skill") && !f.skilled) { await skill("commit-message"); f.skilled = true; } await call("Bash", `git commit -am "${job.commit}"`, ((n) => `${n} file${n > 1 ? "s" : ""}`)(new Set(f.edits.map((e) => e.file)).size), { seconds: 0.7 }); send({ type: "ship", kind: "commit", text: `Committed on ${home.branch}` }); home.commits.push(job.commit); f.sealed = true; }
    if (goal) { f.met = f.proven; send({ type: "goal.end", met: f.proven, checks: f.repaired ? 3 : 2, reason: f.proven ? `Last run: ${f.ran.at(-1)}.` : "Not verified, because the command wasn't allowed." }); }
    await say(`${job.done}${job.quip ? ` ${job.quip}` : ""} ${f.proven ? job.run.proof : studio.say("unproven")}${f.later ? "" : offer()}`, { final: true }); over();
    if (f.later) { await beat(1.5); if (!s().queue.includes(job.later.ask)) return; send({ type: "prompt", text: job.later.ask }); f.from = clock.time; f.edits = []; send({ type: "rate", value: 55 }); await beat(1); const { says, ...where } = job.later; if (has.has("skill") && !f.skilled && /\.md$/.test(where.file)) await skill("plain-words"); const held = f.proven; await edit(where); f.proven = held; /* words change nothing about it */ await say(`${says}${offer()}`, { final: true }); over(); }
  };
  // ---- a small one
  const little = async (job) => {
    await room("scene"); send({ type: "prompt", text: job.ask }); send({ type: "rate", value: r.int(48, 90) }); send({ type: "thinking", on: true }); await beat(1.3); send({ type: "thinking", on: false }); let no = false;
    for (const [kind, ...x] of job.steps) { if (no) break; if (kind === "call") { if (!(x[0] === "Read" && f.read.has(x[1]))) await call(...x); } if (kind === "say") await say(x[0]); if (kind === "edit") await edit({ file: x[0], lines: x[1], says: x[2] }); if (kind === "run") { const [cmd, why, always, lines, result] = x; if (!(await allowed({ cmd, why, always }))) { no = true; break; } const me = id("t"); send({ type: "tool", id: me, name: "Bash", detail: cmd }); for (const [i, line] of lines.entries()) { await beat(1); send({ type: "tool.progress", id: me, seconds: i + 1, line }); } await beat(0.8); send({ type: "tool.end", id: me, name: "Bash", note: result }); used(r.int(900, 2600)); } }
    if (!no) job.after?.(); await say(`${no ? job.no : job.answer}${offer()}`, { final: true }); over(); await parts.room();
  };
  return {
    get last() { return last; }, get job() { return f?.job ?? null; }, get session() { return home; }, parts, say, edit, skill, scouts, trial, search, tick, words: WORDS, compact: (auto) => parts.compact(auto), /** The person answered. */ heard(what, value) { if (!f) return; if (what === "ask") f.answer = value; if (what === "plan") f.planned = value; if (what === "question") f.picked = value; },
    /** A new session. */ open(chosen) {
      home = studio.session(chosen); home.always = new Set(); tokens = 0; ahead = null; send({ type: "reset" }); send({ type: "session", folder: home.p.folder, branch: home.branch, cost: 0, started: Date.now(), pr: null }); send({ type: "choices", models: CYCLE.model.map((m) => ({ value: m, label: m, name: m })), efforts: CYCLE.effort, modes: CYCLE.mode, haste: true, commands: [{ name: "compact", description: "Compact the context" }] });
      if (!rounds) send({ type: "loadout", model: "Opus", effort: r.pick(["low", "medium"]), mode: "Manual", haste: false }); send({ type: "usage", mana: r.int(55, 90) / 100, week: r.int(60, 92) / 100 }); used(r.int(20, 60) * 1000); let at = Date.now(); send({ type: "sessions", list: [home, ...home.others].map((j, i) => ({ id: j.id, title: j.title, branch: j.branch, at: i ? (at -= r.int(3, 30) * 3600e3) : at, current: !i })) });
    },
    /** The parts of one job, for the pictures: which kinds has it? */ deal(want = []) { for (let i = 0; i < 400; i++) { const job = studio.job(home); if (job.kind === "main" && want.every((k) => job.has.has(k))) return this.begin(job); if (!studio.more(home)) this.open(); } throw new Error(`no job with ${want}`); },
    begin(job) { return (f = last = { job, n: rounds, kinds: new Set([job.kind, ...job.has]), read: new Set(), seen: new Set(), edits: [], ran: [], said: [], allowed: new Set(), answer: null, proven: false, repaired: false, crew: 0, lost: 0, planned: false, picked: null, shell: null, later: false, met: null, from: clock.time }); },
/** What the person will say next, when it is in this session. */ next() { if (!home || (!ahead && !studio.more(home))) return ""; ahead ??= studio.job(home); return brief(ahead); }, /** They took the suggestion as it stands: these are their words now, and not a goal. */ taken() { if (!ahead) return; ahead.ask = brief(ahead) || ahead.ask; ahead.has.delete("goal"); },
    /** Has this session nothing left to do? Then the next round begins another one. */ async round() { if (!home || (!ahead && !studio.more(home))) this.open(); rounds++; const job = ahead ?? studio.job(home); ahead = null; this.begin(job); if (job.kind === "main") await large(job); else await little(job); f.over = true; return f; },
  };
}
