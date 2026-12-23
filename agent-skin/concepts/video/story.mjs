// The work that runs through the whole film: invented events, told place by place, in seconds since that place began. No real session, folder or file.
// Every place replays in silence what came before it, so the conversation goes on from one to the next. Longer or shorter places only need film.mjs.
import { SCENES } from "./film.mjs";
export const PROMPT = "The checkout test fails now and then. Find out why and fix it.";
const DONE = "It is done. Two retries shared one timer, now each has its own. **200 of 200 runs pass.**", TASKS = ["Make it fail", "Find the cause", "Fix the timer", "Prove it"];
const tasks = (t, n) => [t, { type: "tasks", list: TASKS.map((text, i) => ({ text, done: i < n, active: i === n })) }];
const use = (t, used, left = 0.71) => [t, { type: "usage", health: 1 - used, mana: left, week: 0.74, tokens: Math.round(used * 200000), window: 200000 }];
const tool = (t, id, name, detail, more) => [t, { type: "tool", id, name, detail, ...more }], end = (t, id, name, note, more) => [t, { type: "tool.end", id, name, note, ...more }], call = (t, id, name, detail, seconds, note, more) => [tool(t, id, name, detail, more), end(t + seconds, id, name, note, more)];
const diff = (t, id, file, added, removed) => [t, { type: "diff", id, name: "Edit", file, added, removed, lines: ["- timer", "+ own"] }], rate = (t, value) => [t, { type: "rate", value }];
/** A reply that is written while one watches, over `seconds`. */
const say = (t, id, text, seconds, more) => [t, { type: "SAY", id, text, seconds, more }];
const send = (t, id, name, task, model, doing) => [[t, { type: "minion.start", id, name, task, model }], [t + 0.1, { type: "minion.update", id, doing, steps: 2, tokens: 12000 }]];

export const BEFORE = [ // the state of the session before the film
  { type: "reset" }, { type: "connection", state: "live" }, { type: "session", folder: "teashop", branch: "fix/retry", cost: 0.42 },
  { type: "choices", models: [{ value: "o", label: "Opus 5.6", name: "Opus" }, { value: "s", label: "Sonnet 5.6", name: "Sonnet" }, { value: "h", label: "Haiku 5.6", name: "Haiku" }], efforts: ["low", "medium", "high", "xhigh", "max"], modes: ["Manual", "Accept edits", "Plan", "Auto"], haste: true, commands: [{ name: "compact", description: "Compact" }] },
  { type: "loadout", model: "Opus", modelId: "claude-opus-5-6", effort: "medium", mode: "Manual", haste: false },
  { type: "sessions", list: [{ id: "now", title: "Fix the flaky checkout test", branch: "fix/retry", ago: 0, current: true }, { id: "b", title: "Speed up product search", branch: "search", ago: 3 }, { id: "c", title: "Round invoice totals", branch: "main", ago: 26 }] },
];

const TOLD = {
  terminal: [use(0, 0.31), [0.5, { type: "prompt", text: PROMPT }]],
  car: [
    [0.1, { type: "thinking", on: true }], rate(0.1, 46), [2.9, { type: "loadout", effort: "high" }], [3.4, { type: "loadout", effort: "xhigh" }], [3.9, { type: "loadout", effort: "max" }], rate(4.0, 150),
    ...send(3.0, "m1", "Scout", "Find who else uses the timer", "Haiku", "searching retryTimer"), ...send(3.7, "m2", "Tester", "Let two retries overlap", "Sonnet", "running overlap.test.ts"), ...send(4.4, "m3", "Archivist", "Look through the history", "Haiku", "reading the log"),
    [4.5, { type: "thinking", on: false }], tasks(4.5, 0), say(4.6, "a1", "Three subagents look at it from three sides. I read the code myself.", 1.6), tasks(8.5, 1),
  ],
  kitchen: [
    use(0, 0.38), rate(0, 80), ...call(1.0, "t2", "Read", "src/payments/retry.ts", 0.9, "142 lines"), ...call(2.0, "t3", "Grep", "setTimeout", 0.7, "9 matches"),
    tool(2.8, "t4", "Edit", "test/checkout.test.ts"), diff(4.4, "t4", "test/checkout.test.ts", 9, 0), say(4.4, "a2", "It breaks only when one retry starts while another still waits.", 1.0),
  ],
  pixel: [
    use(0, 0.46), say(2.0, "a3", "Scout, Tester and Archivist are on it.", 1.2), tool(3.6, "m1a", "Grep", "retryTimer", { by: "m1" }), tool(4.1, "m2a", "Bash", "npx vitest run overlap", { by: "m2" }), end(5.2, "m1a", "Grep", "2 files", { by: "m1" }),
  ],
  town: [
    use(0, 0.52), [1.9, { type: "gate.ask", id: "g1", tool: "Bash", title: "Allow Bash?", detail: "npm run e2e -- --repeat 200", reason: "It runs a script from package.json.", always: "allow Bash(npm run *) in this project" }],
    [4.45, { type: "gate.answer", id: "g1", choice: "allow" }], rate(4.45, 190), tool(4.5, "g1", "Bash", "npm run e2e -- --repeat 200"),
  ],
  club: [end(0.4, "g1", "Bash", "7 of 200 failed"), [1.8, { type: "minion.end", id: "m1", ok: true, result: "Two files share the timer" }], [2.3, { type: "minion.end", id: "m2", ok: true, result: "It breaks when two retries overlap" }], [2.8, { type: "minion.end", id: "m3", ok: true, result: "The shared timer is three weeks old" }], tasks(3, 2), use(3.5, 0.6), rate(3.5, 80)],
  abyss: [
    ...call(0.3, "t5", "Read", "src/payments/client.ts", 1.9, "610 lines"), use(2.3, 0.72), ...call(2.4, "t6", "Read", "src/payments/queue.ts", 0.9, "880 lines"), use(2.9, 0.83), use(3.4, 0.92),
    [4.0, { type: "rest.start", auto: true, before: 184000 }], [8.7, { type: "rest.end", ok: true, before: 184000, after: 14000 }], use(8.72, 0.07), say(8.75, "a4", "I give each retry its own timer. Now all 200 runs.", 0.1),
  ],
  tower: [tool(0.3, "t7", "Bash", "npm test -- checkout --repeat 200"), [3.0, { type: "tool.error", id: "t7", name: "Bash", detail: "1 of 200 failed: timer still alive" }], say(3.9, "a5", "One run still fails. The queue closes too early.", 1.0)],
  blocks: [tool(0.6, "t8", "Edit", "src/payments/retry.ts"), diff(1.6, "t8", "src/payments/retry.ts", 14, 3), tool(1.9, "t9", "Edit", "src/payments/queue.ts"), diff(2.9, "t9", "src/payments/queue.ts", 1, 1), tasks(3, 3)],
  tree: [say(0.1, "a6", "The queue now waits for the last retry. Once more, all 200.", 0.1), tool(0.4, "t10", "Bash", "npm test -- checkout --repeat 200"), [2.6, { type: "tool.progress", id: "t10", seconds: 3, line: "run 121 of 200, 0 failed" }], end(4.3, "t10", "Bash", "200 of 200 passed"), tasks(4.5, 4)],
  finale: [say(1.9, "a9", DONE, 1.3, { final: true }), rate(3.3, 0), [3.3, { type: "turn.end", ok: true, reason: "done", seconds: 62, files: 3, added: 24, removed: 4 }]],
};
/** [second of the film, event], in order. */
export const STORY = SCENES.flatMap((s) => (TOLD[s.name] ?? []).map(([t, e]) => [s.from + t, e])).sort((a, b) => a[0] - b[0]);
