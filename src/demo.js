// Stands in for a real agent: a scripted fight that plays the same way every time, plus free play.

const PLAN = ["Reproduce it", "Find the race", "Fix the timer", "Prove it"];
const tasks = (done) => ({ type: "tasks", list: PLAN.map((text, i) => ({ text, done: i < done })) });

// One call from start to end: it runs for `seconds`, then `end` closes it.
const call = (at, id, name, detail, seconds, end = {}, quest) => [[at, { type: "tool", id, name, detail, ...(/^npm test/.test(detail) && { test: true }), ...(quest !== undefined && { quest }) }], [at + seconds, { type: "tool.end", id, name, ...end }]];
const GOAL = "the checkout test passes 200 times in a row";
const FIGHT = [
  [0.1, { type: "usage", health: 0.66, mana: 0.94 }],
  [0.5, { type: "draft", text: "The checkout test is flaky. Find out why and fix it." }],
  [3.7, { type: "prompt", text: "The checkout test is flaky. Find out why and fix it." }],
  [4.0, { type: "memory", list: ["checkout payments", "how the tests run"] }],
  [4.4, { type: "thinking", on: true }],
  [4.5, { type: "rate", value: 64 }],
  [6.4, { type: "thinking", on: false }],
  [6.5, { type: "plan.show", steps: PLAN }],
  [6.6, { type: "text", text: "Four steps. Ready when you are." }],
  [10.4, { type: "plan.end", ok: true }],
  [10.6, tasks(0)],
  [11.4, { type: "quest.start", name: "Heisenbug", title: "Vanishes when observed" }],
  ...call(13.4, "t1", "Read", "test/checkout.test.ts", 0.8, { note: "148 lines" }, 0.94),
  ...call(14.6, "t2", "Grep", "setTimeout", 0.7, { note: "9 matches" }, 0.88),
  ...call(12.2, "t0", "Skill", "flaky-tests", 0.8, { note: "loaded" }),
  [15.6, { type: "minion.start", id: "a", name: "Scout", task: "trace the payment mock", model: "Haiku", prompt: "Read the payment mock of the checkout test. Find out when it answers, before or after the retry timer. Change nothing." }],
  [16.1, { type: "minion.text", id: "a", key: "a1", text: "I look at the mock first, then at the timer." }],
  [16.2, { type: "minion.start", id: "b", name: "Archivist", task: "search git history", model: "Sonnet", prompt: "Search the git history of src/payments. Which change made the checkout test unstable?" }],
  [16.8, { type: "minion.start", id: "c", name: "Breaker", task: "overlap the retries", model: "Fable", prompt: "Try to break the retry on purpose: let two attempts overlap and tell me what happens." }],
  [17.0, { type: "tool", id: "a-1", by: "a", name: "Read", detail: "test/mocks/payment.ts" }],
  [17.5, { type: "tool.end", id: "a-1", by: "a", name: "Read", note: "62 lines" }],
  [16.9, { type: "usage", health: 0.45, mana: 0.82 }],
  [17.6, { type: "minion.update", id: "a", doing: "Reading the mock server", steps: 3, tokens: 8200 }],
  [17.8, { type: "minion.text", id: "b", key: "b1", text: "The history of this folder is short, so I read all of it." }],
  [18.2, { type: "gate.ask", id: "g1", tool: "Bash", detail: "npm test -- --repeat 200", reason: "It runs a script from package.json.", always: "allow Bash(npm test *) in this project" }],
  [20.8, { type: "gate.answer", id: "g1", choice: "allow" }],
  [21.2, { type: "spell.start", id: "s1", name: "npm test -- --repeat 200", test: true }],
  [21.3, { type: "rate", value: 92 }],
  [21.6, { type: "minion.text", id: "a", key: "a2", text: "The mock answers in the same tick. The timer needs at least one more. So the answer is always there before the timer starts, and nothing ever clears it.\n\nI check if the real service does the same." }],
  [21.8, { type: "tool", id: "b-1", by: "b", name: "Bash", detail: "git log --oneline -- src/payments" }],
  [22.3, { type: "tool.end", id: "b-1", by: "b", name: "Bash", note: "31 commits" }],
  [22.4, { type: "tool.progress", id: "s1", line: "run 41 of 200, 1 failed" }],
  [22.8, { type: "tool", id: "t3", name: "Edit", detail: "src/payments/retry.ts" }],
  [23.6, { type: "tool.error", id: "t3", name: "Edit", detail: "The old text was not found in the file" }],
  [23.7, { type: "usage", health: 0.3, mana: 0.71 }],
  [24.6, { type: "scry", id: "t4", name: "WebSearch", query: "fake timers and overlapping retries" }],
  [25.0, { type: "minion.text", id: "c", key: "c1", text: "One retry alone never fails. I start a second one before the first is over." }],
  [25.4, { type: "tool.progress", id: "s1", line: "run 126 of 200, 5 failed" }],
  [26.2, { type: "tool.end", id: "t4", name: "WebSearch", note: "8 results" }],
  [26.5, { type: "minion.text", id: "b", key: "b2", text: "The race came with \"Retry failed payments\", three weeks ago. That change keeps one timer for all attempts." }],
  [26.6, { type: "minion.end", id: "b", result: "The race arrived with a retry change", quest: 0.64 }],
  [27.8, { type: "spell.end", id: "s1", ok: true, passed: false, detail: "7 of 200 broke: reproduced", quest: 0.42 }],
  [28.4, tasks(1)],
  [29.0, { type: "usage", health: 0.11, mana: 0.6 }],
  [30.0, { type: "rest.start", auto: true, before: 178000 }],
  [37.4, { type: "usage", health: 0.93 }],
  [37.6, { type: "rest.end", ok: true, before: 178000, after: 14000 }],
  [38.4, { type: "queue", text: "Then update the docs." }],
  [38.7, { type: "minion.text", id: "a", key: "a3", text: "The mock resolves before the timer. The real service does not, so the test sees something that no customer would." }],
  [38.8, { type: "minion.end", id: "a", result: "The mock resolves before the timer", quest: 0.36 }],
  [39.2, tasks(2)],
  [39.8, { type: "tool", id: "t5", name: "Edit", detail: "src/payments/retry.ts" }],
  [40.8, { type: "diff", id: "t5", file: "src/payments/retry.ts", added: 2, removed: 2, quest: 0.26, lines: ["- clearTimeout(timer)", "- timer = setTimeout(retry, delay)", "+ const own = setTimeout(retry, delay)", "+ pending.set(attempt, own)"] }],
  [41.6, { type: "tool", id: "c-1", by: "c", name: "Bash", detail: "npx vitest run overlap", test: true }],
  [43.4, { type: "tool.end", id: "c-1", by: "c", name: "Bash", passed: false, note: "4 of 50 failed" }],
  [43.9, { type: "minion.text", id: "c", key: "c2", text: "It fails only when two retries overlap. The second clears the timer of the first." }],
  [44.0, { type: "minion.end", id: "c", result: "Fails only when two retries overlap", quest: 0.2 }],
  [44.2, tasks(3)],
  [44.8, { type: "loadout", effort: "max" }],
  [45.0, { type: "rate", value: 148 }],
  [45.4, { type: "tool", id: "t6", name: "Bash", detail: "npm test -- --repeat 200", test: true }],
  [46.6, { type: "tool.progress", id: "t6", line: "run 88 of 200, 0 failed" }],
  [47.8, { type: "tool.progress", id: "t6", line: "run 171 of 200, 0 failed" }],
  [49.0, { type: "tool.end", id: "t6", name: "Bash", out: "> checkout@2.1.0 test\n> vitest run --repeat 200\n\n checkout.test.ts  200 passed (200)\n Duration  3.41s", note: "200 of 200 passed", quest: 0 }],
  ...call(49.6, "t7", "Bash", "git commit -am 'Give each retry its own timer'", 0.7, { note: "1 file changed" }),
  [50.4, { type: "ship", kind: "commit", text: "Committed 4f1c2ab on main" }],
  [51.0, { type: "quest.end", ok: true }],
  [51.1, tasks(4)],
  [51.4, { type: "usage", health: 0.84, mana: 0.52 }],
  [51.6, { type: "rate", value: 0 }],
  [55.0, { type: "text", text: "It is done. Two overlapping retries shared one timer; now each keeps its own.", final: true }],
  [55.1, { type: "turn.end", ok: true, reason: "done", seconds: 47, files: 1, added: 2, removed: 2 }],
  [59.0, { type: "prompt", text: "Then update the docs." }],
  [60.0, { type: "rate", value: 58 }],
  [60.4, { type: "tool", id: "t8", name: "Edit", detail: "docs/payments.md" }],
  [61.6, { type: "diff", id: "t8", file: "docs/payments.md", added: 1, removed: 0, lines: ["+ Each retry owns its timer, so overlapping retries cannot cancel each other."] }],
  [62.8, { type: "rate", value: 0 }],
  [63.0, { type: "text", text: "The docs now describe the retry timer. What next?", final: true }],
  [63.1, { type: "turn.end", ok: true, reason: "done", seconds: 4, files: 1, added: 1, removed: 0 }],
  [63.6, { type: "suggest", text: `/goal ${GOAL}` }],
  [67.0, { type: "draft", text: `/goal ${GOAL}` }],
  [70.4, { type: "prompt", text: `/goal ${GOAL}` }],
  [70.8, { type: "goal.set", text: GOAL }],
  [71.2, { type: "rate", value: 96 }],
  ...call(72.4, "u1", "Bash", "npm test -- --repeat 200", 2.6, { note: "199 of 200 passed", passed: false }),
  [76.2, { type: "goal.check", checks: 1, reason: "One run of 200 still failed." }],
  ...call(77.4, "u2", "Read", "src/payments/queue.ts", 0.7, { note: "64 lines" }),
  [78.8, { type: "tool", id: "u3", name: "Edit", detail: "src/payments/queue.ts" }],
  [79.8, { type: "diff", id: "u3", file: "src/payments/queue.ts", added: 1, removed: 1, lines: ["- drain()", "+ await drain()"] }],
  [82.0, { type: "goal.check", checks: 2, reason: "The full run has not been repeated yet." }],
  ...call(83.2, "u4", "Bash", "npm test -- --repeat 200", 2.8, { note: "200 of 200 passed" }),
  [87.0, { type: "goal.end", met: true, checks: 3, reason: "The last run shows 200 of 200 passed." }],
  [87.2, { type: "rate", value: 0 }],
  [90.6, { type: "text", text: "All 200 runs pass. The queue now waits for the last retry before it closes.", final: true }],
  [90.7, { type: "turn.end", ok: true, reason: "done", seconds: 20, files: 1, added: 1, removed: 1 }],
];

const MINIONS = [["Scout", "map the module graph"], ["Archivist", "read the changelog"], ["Breaker", "fuzz the parser"], ["Scribe", "draft the docs"], ["Warden", "review the diff"], ["Tinker", "tune the build"]];
const SPELLS = ["cargo build --release", "npm run dev", "pytest -n auto", "docker compose up"];
const TOOLS = [["Read", "src/index.ts"], ["Edit", "src/router.ts"], ["Grep", "TODO"], ["Write", "notes.md"]];
const QUESTS = [["Off-by-One", "It was the fence post all along"], ["Memory Leak", "Never lets go"], ["Merge Conflict", "Two heads, no agreement"]];
const FILES = ["src/payments/retry.ts", "src/payments/checkout.ts", "src/router.ts", "src/index.ts", "test/checkout.test.ts", "docs/payments.md", "package.json", "README.md"];
const SERVERS = [{ name: "github", status: "connected", tools: 24 }, { name: "calendar", status: "needs-auth", tools: 0 }, { name: "browser", status: "disabled", tools: 0 }];
const HOUR = 3600e3;
const PAST = [
  { id: "demo-now", title: "Fix the flaky checkout test", ago: 0, branch: "main", history: [] },
  { id: "demo-search", title: "Speed up product search", ago: 3 * HOUR, branch: "search-index", history: [
    { type: "prompt", text: "Search takes two seconds on large shops. Make it faster." },
    { type: "tool", name: "Grep", detail: "LIKE '%" },
    { type: "diff", file: "src/search/query.ts", lines: ["- where name like '%' || $1 || '%'", "+ where search_vector @@ websearch_to_tsquery($1)"] },
    { type: "text", text: "Search now uses an index. The slowest query went from 2.1 seconds to 40 milliseconds.", final: true }] },
  { id: "demo-login", title: "Move login to passkeys", ago: 26 * HOUR, branch: "passkeys", history: [
    { type: "prompt", text: "Let people sign in with a passkey." },
    { type: "tool", name: "Read", detail: "src/auth/session.ts" },
    { type: "text", text: "Passkeys work for new accounts. Existing accounts still need a way to add one.", final: true }] },
  { id: "demo-invoice", title: "Round invoice totals correctly", ago: 50 * HOUR, branch: "main", history: [
    { type: "prompt", text: "Invoices are sometimes one cent off." },
    { type: "diff", file: "src/billing/total.ts", lines: ["- return lines.reduce((sum, l) => sum + l.price * l.count, 0)", "+ return lines.reduce((sum, l) => sum + toCents(l.price) * l.count, 0) / 100"] },
    { type: "text", text: "Totals are now added in whole cents, so nothing is lost to rounding.", final: true }] },
  { id: "demo-deps", title: "Update dependencies", ago: 170 * HOUR, branch: "main", history: [
    { type: "prompt", text: "Update what is safe to update." },
    { type: "tool.error", name: "Bash", detail: "3 tests failed after the date library update" },
    { type: "text", text: "Fourteen packages are updated. I left the date library alone because it breaks three tests.", final: true }] },
];
const CYCLE = { model: ["Opus", "Sonnet", "Haiku"], effort: ["low", "medium", "high", "xhigh", "max"], mode: ["Plan", "Manual", "Accept edits", "Auto"] };

export function createDemo(game) {
  let time = 0, cursor = Infinity, count = 0, wait = []; const gone = new Set(); // subagents of the script that the person stopped
  const s = () => game.state;
  const pick = (list) => list[count++ % list.length];
  const later = (delay, fn) => wait.push([time + delay, fn]);
  const ensureQuest = () => {
    if (s().quest || s().goal) return;
    const [name, title] = pick(QUESTS);
    game.send({ type: "quest.start", name, title });
  };
  const hit = (amount) => {
    const left = Math.max(0, (s().quest?.left ?? 1) - amount);
    if (left < 0.001) later(1.6, () => s().quest?.left < 0.001 && game.send({ type: "quest.end", ok: true }));
    return left;
  };
  const spend = (health, mana) => {
    game.send({ type: "usage", health: s().health - health, mana: s().mana - mana });
    if (s().health < 0.08) later(0.8, actions.rest);
    if (s().mana < 0.05) later(0.8, () => game.send({ type: "usage", mana: 1 }));
  };
  const cycle = (key, value) => { const list = CYCLE[key]; game.send({ type: "loadout", [key]: list.includes(value) ? value : list[(list.indexOf(s().loadout[key]) + 1) % list.length] }); };

  let cost = 0.42, currentId = "demo-now";
  const showSessions = () => game.send({ type: "sessions", list: PAST.map(({ id, title, ago, branch }) => ({ id, title, branch, at: Date.now() - ago, current: id === currentId })) });
  const showServers = () => game.send({ type: "mcp", list: SERVERS });
  const setServer = (name, change) => game.send({ type: "mcp", list: s().mcp.map((m) => (m.name === name ? { ...m, ...change } : m)) });
  // Opens another session, or first says what that would stop, as the real one does.
  const open = (id, history, branch, confirm, sure) => {
    const busy = [s().working && "the running turn", s().minions.size && `${s().minions.size} subagents`, s().spells.size && `${s().spells.size} background shells`].filter(Boolean).join(", ");
    if (busy && sure !== true) return game.send({ type: "notice", level: "warn", text: `This would stop ${busy}. Choose it again to go ahead.`, confirm });
    wait = []; currentId = id;
    game.send({ type: "reset" });
    for (const e of history) game.send({ ...e, replay: true });
    game.send({ type: "session", folder: "checkout", branch, cost: (cost = 0) }); game.send({ type: "usage", health: history.length ? 0.7 : 1, mana: 0.6, week: 0.74 }); showSessions(); showServers();
  };
  const actions = {
    fight() { game.send({ type: "reset" }); game.send({ type: "session", folder: "checkout", branch: "main", cost: (cost = 0.42) }); game.send({ type: "usage", health: 1, mana: 1, week: 0.74 }); currentId = "demo-now"; showSessions(); showServers(); wait = []; gone.clear(); time = 0; cursor = 0; },
    resume({ id, sure }) {
      const past = PAST.find((x) => x.id === id);
      if (!past || id === currentId) return;
      open(id, past.history, past.branch, { act: "resume", id }, sure);
    },
    fresh({ sure }) { open(null, [], "main", { act: "fresh" }, sure); },
    skill({ text = "code-review" } = {}) { ensureQuest(); const id = `x${count++}`; game.send({ type: "tool", id, name: "Skill", detail: text }); later(0.8, () => s().tools.has(id) && game.send({ type: "tool.end", id, name: "Skill", note: "loaded" })); },
    strike() {
      ensureQuest();
      const [name, detail] = pick(TOOLS);
      const id = `x${count}`; game.send({ type: "tool", id, name, detail, quest: hit(0.08) }); spend(0.02, 0.01);
      later(0.9, () => s().tools.has(id) && game.send({ type: "tool.end", id, name, note: "42 lines" }));
    },
    summon() {
      if (s().minions.size >= 6) return;
      ensureQuest();
      const [name, task] = pick(MINIONS), id = `m${count}`;
      game.send({ type: "minion.start", id, name, task }); spend(0.02, 0.05); const says = (at, text) => later(at, () => s().minions.has(id) && game.send({ type: "minion.text", id, key: `${id}:${at}`, text }));
      says(1, "I begin with the files that the task names."); says(8.6, "That is all I found. The rest is as expected.");
      later(9, () => s().minions.has(id) && game.send({ type: "minion.end", id, result: "Returned with findings", quest: hit(0.1) }));
    },
    chant() {
      if (s().spells.size >= 2) return;
      ensureQuest();
      const id = `s${count}`, name = pick(SPELLS);
      game.send({ type: "spell.start", id, name, test: /^pytest/.test(name) }); game.send({ type: "rate", value: 110 }); spend(0.01, 0.08);
      later(3.8, () => {
        if (!s().spells.has(id)) return;
        game.send({ type: "spell.end", id, ok: true, detail: "exit 0", quest: hit(0.3) });
        if (!s().spells.size) game.send({ type: "rate", value: 30 });
      });
    },
    hurt() { ensureQuest(); { const id = `x${count++}`; game.send({ type: "tool", id, name: "Bash", detail: "npm run lint" }); later(0.8, () => s().tools.has(id) && game.send({ type: "tool.error", id, name: "Bash", detail: "exit 1" })); } spend(0.12, 0.01); },
    rest() {
      if (s().resting) return;
      game.send({ type: "rest.start", before: 150000 });
      later(7, () => game.send({ type: "usage", health: 0.95 }));
      later(7.2, () => game.send({ type: "rest.end", ok: true, before: 150000, after: 12000 }));
    },
    gate() { if (!s().gate) game.send({ type: "gate.ask", id: `g${count++}`, tool: "Bash", detail: "git push origin main" }); },
    answer({ choice }) {
      if (!s().gate) return;
      game.send({ type: "gate.answer", id: s().gate.id, choice });
      if (choice !== "deny") later(0.5, actions.chant);
    },
    plan() { if (!s().plan) game.send({ type: "plan.show", steps: ["Scout the ruins", "Raise the scaffolding", "Move the walls", "Light the beacons"] }); },
    march({ ok }) { if (s().plan) game.send({ type: "plan.end", ok }); },
    scry() { const id = `x${count++}`; game.send({ type: "scry", id, name: "WebSearch", query: "how others solved it" }); spend(0.03, 0.02); later(1.6, () => s().tools.has(id) && game.send({ type: "tool.end", id, note: "8 results" })); },
    // A pretend /goal: two checks that do not hold yet, then the one that does.
    goal({ text = "" }) {
      if (/^(clear|stop|off)$/i.test(text)) return s().goal && game.send({ type: "goal.end", met: false, cleared: true, checks: s().goal.checks });
      if (!text) return game.send({ type: "text", text: s().goal ? `The goal: ${s().goal.text}` : "No goal is set. Write /goal and what should be true at the end.", final: true });
      const mine = () => s().goal?.text === text, step = (at, fn) => later(at, () => mine() && fn());
      game.send({ type: "prompt", text: `/goal ${text}` }); game.send({ type: "goal.set", text }); game.send({ type: "rate", value: 90 });
      step(1.4, actions.chant); step(6, () => game.send({ type: "goal.check", checks: 1, reason: "Not all of it is true yet." })); step(7.4, actions.scry); step(10, () => game.send({ type: "goal.check", checks: 2, reason: "Almost." })); step(11.4, actions.chant);
      step(16.4, () => { game.send({ type: "goal.end", met: true, checks: 3, reason: "It holds now." }); game.send({ type: "rate", value: 0 }); }); later(19, () => game.send({ type: "turn.end", ok: true, reason: "done" }));
    },
    rewind() { game.send({ type: "rewind", to: "before the last edit" }); later(1.2, () => game.send({ type: "usage", health: Math.min(1, s().health + 0.2) })); },
    diff() { ensureQuest(); game.send({ type: "diff", shown: true, file: "src/router.ts", quest: hit(0.12), lines: ["- if (i <= rows.length)", "+ if (i < rows.length)"] }); spend(0.03, 0.02); },
    ask() { if (!s().ask) game.send({ type: "ask", question: "Which way should retries go?", options: ["One timer per attempt", "One shared queue", "Drop retries"] }); },
    pick({ index }) {
      if (!s().ask) return;
      const choice = s().ask.options[index]; if (!choice) return;
      game.send({ type: "ask.answer", index }); game.send({ type: "text", text: `Taking the exit for "${choice}".` }); later(1.5, actions.strike);
    },
    // One subagent goes home early; the script and the others go on.
    stopAgent({ id }) { if (!s().minions.has(id)) return; gone.add(id); game.send({ type: "minion.end", id, ok: false, result: "Stopped" }); }, visit() {},
    stopShell({ id }) { if (!s().spells.has(id)) return; gone.add(id); game.send({ type: "spell.end", id, ok: false, detail: "stopped" }); }, output({ id }) { game.send({ type: "spell.out", id, out: "run 61 of 200 passed\nrun 62 of 200 passed\nrun 63 of 200 failed: timer still alive\nrun 64 of 200 passed" }); },
    interrupt() { wait = []; game.send({ type: "interrupt" }); for (const id of s().minions.keys()) game.send({ type: "minion.end", id }); },
    tasks() {
      const lines = [...[...s().minions.values()].map((m) => `${m.name}: ${m.task}`), ...[...s().spells.values()].map((x) => `Shell: ${x.name}`)];
      game.send({ type: "text", text: lines.length ? `Running now. ${lines.join(". ")}.` : "Nothing is running in the background.", final: true });
    },
    usage() { game.send({ type: "text", text: `Context left ${Math.round(s().health * 100)}%. Usage left ${Math.round(s().mana * 100)}%.`, final: true }); },
    model(p) { cycle("model", p?.value); }, effort(p) { cycle("effort", p?.value); }, mode(p) { cycle("mode", p?.value); },
    haste() { game.send({ type: "loadout", haste: !s().loadout.haste }); },
    files({ query = "" }) {
      const q = String(query).toLowerCase();
      game.send({ type: "files", query, list: FILES.filter((f) => f.toLowerCase().includes(q)).slice(0, 8) });
    },
    // The demo's own way to show a form; a real MCP server sends one by itself.
    elicit() {
      if (s().form || s().link) return;
      game.send({ type: "form", id: `f${count++}`, server: "calendar", message: "When should the release go out?", fields: [
        { name: "title", label: "Title", type: "text", required: true, value: "Checkout fix" },
        { name: "day", label: "Day", type: "choice", required: true, options: [{ value: "thu", label: "Thursday" }, { value: "fri", label: "Friday" }] },
        { name: "minutes", label: "Minutes", type: "number", required: false, value: 30 },
        { name: "teams", label: "Tell these teams", type: "multi", required: false, options: [{ value: "web", label: "Web" }, { value: "ops", label: "Operations" }] },
        { name: "remind", label: "Send a reminder", type: "yesno", required: false, value: true }] });
    },
    form({ ok }) {
      const open = s().form ?? s().link; if (!open) return;
      game.send({ type: "form.end", id: open.id, ok: ok === true });
      if (ok === true && open.type === "link") later(1.5, () => setServer(open.server, { status: "connected", tools: 9 }));
    },
    mcp({ name, do: what }) {
      if (what === "signin") return game.send({ type: "link", id: `l${count++}`, server: name, message: `Sign in to ${name} to use its tools.`, url: "https://example.com/authorize?client=worst-harness" });
      setServer(name, { status: what === "disable" ? "disabled" : "pending" });
      if (what !== "disable") later(1.2, () => setServer(name, { status: "connected", tools: 6 }));
    },
    order({ text = "", images = [], later: hold }) {
      const prompt = { type: "prompt", text, ...(images.length && { images: images.length }) };
      if (s().working) { game.send({ type: "queue", text }); return later(hold ? 7 : 1.6, () => game.send(prompt)); }
      game.send(prompt);
      later(0.9, () => game.send({ type: "thinking", on: true }));
      later(2.2, () => { game.send({ type: "thinking", on: false }); actions.summon(); });
      later(3.2, actions.strike); later(4.0, actions.chant); later(5.0, actions.strike);
      later(9.4, () => { game.send({ type: "text", text: "This is a demo, so no agent heard you. But the crew enjoyed the drive.", final: true }); game.send({ type: "turn.end", ok: true, reason: "done" }); });
    },
  };
  // Any choice the player makes takes over from the script.
  game.act = (name, payload = {}) => {
    if (!/^(fight|visit|stopAgent|stopShell|output)$/.test(name) && cursor !== Infinity) { cursor = Infinity; if (s().resting) game.send({ type: "rest.end" }); }
    actions[name]?.(payload);
  };
  return {
    get playing() { return cursor !== Infinity; },
    update(dt) {
      time += dt;
      const before = cost.toFixed(2); cost += s().rate * dt * 0.0006; if (cost.toFixed(2) !== before) game.send({ type: "session", cost });
      while (cursor < FIGHT.length && FIGHT[cursor][0] <= time) { const e = FIGHT[cursor++][1]; if (!(gone.has(e.by) || (/^(minion|spell)/.test(e.type) && gone.has(e.id)))) game.send(e); }
      if (cursor >= FIGHT.length) cursor = Infinity;
      const due = wait.filter(([at]) => at <= time);
      wait = wait.filter(([at]) => at > time);
      for (const [, fn] of due) fn();
    },
  };
}
