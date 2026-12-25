// What a session came to so far: how many tool calls and of which kind, which files changed and by how many lines, how the last tests ended, and how long the agent has worked on this prompt.
// core.js keeps one of these as `state.trip`, on the server and in every page. A page that comes later cannot count again, because it gets only the last part of the log:
// so what is retold (`replay`) does not count, and the server sends its own numbers behind it (`trip`).
//   calls      tool calls, those of the subagents too: they stand in the same conversation. Not in it: subagents themselves, background commands, what the person runs with "!"
//   kinds      {read, edit, run, web} how many of the calls were of these kinds. The rest (skills, tools of MCP servers) is only in `calls`
//   files      a Set of paths: a file that changed twice is one file
//   added, removed, sure   lines, every edit counted. sure: false when the lines of an earlier edit are not known; then neither number may be shown
//   tests      null, or {id, ok, old}: the last test command that came to an end. old: a file has changed since, or it is not known
//   clock      {ran, from}: ms on this prompt, and since when it runs (null: it stands). It stands while the agent waits for an answer of the person, and after the turn
export const KINDS = ["read", "edit", "run", "web"];
export const createTrip = () => ({ calls: 0, kinds: { read: 0, edit: 0, run: 0, web: 0 }, files: new Set(), added: 0, removed: 0, sure: true, tests: null, clock: { ran: 0, from: null }, open: new Map() });
const UNSEEN = new Set(["ToolSearch"]); // the agent looks up its own tools: no work
/** ms on this prompt until now */ export const ranOf = ({ clock }, now = Date.now()) => clock.ran + (clock.from === null ? 0 : Math.max(0, now - clock.from));
const linesOf = (e, sign) => (e.lines ?? []).filter((l) => l[0] === sign).length;

const changed = (t, file) => { t.files.add(file); if (t.tests) t.tests = { ...t.tests, old: true }; for (const x of t.open.values()) x.changed = true; };

// open: what runs now, by id, and what its end will mean: {by, test, changed, file}
/** One event that really happens now. waits: the agent waits for the person. was, works: the agent worked before this event, and after it */
export function countTrip(t, e, { was = false, works = false, waits = false, now = Date.now() } = {}) {
  const { open, clock } = t;
  if (e.type === "trip") { // the numbers of the server, each as it is
    const { type, ran, files, kinds, running, ...rest } = e; Object.assign(t, rest); if (running) t.open = new Map(running.map(([id, x]) => [id, { ...x }])); if (kinds) t.kinds = { ...t.kinds, ...kinds }; if (files) t.files = new Set(files);
    if (ran !== undefined) Object.assign(clock, { ran, from: null });
  } else if (e.type === "tool" || e.type === "scry") {
    if (!open.has(e.id) && !UNSEEN.has(e.name) && !e.own) { t.calls++; const k = e.type === "scry" ? "web" : e.kind; if (k in t.kinds) t.kinds[k]++; }
    if (e.id) open.set(e.id, { by: e.by, test: !!e.test, changed: false, ...(e.name === "NotebookEdit" && { file: e.detail }) });
  } else if (e.type === "spell.start") open.set(e.id, { test: !!e.test, changed: false });
  else if (e.type === "diff" && !e.shown) { // shown: the person looks at what changed (/diff). Nothing changes by that
    if (e.id && !open.delete(e.id)) { t.calls++; t.kinds.edit++; }
    changed(t, e.file); t.added += e.added ?? linesOf(e, "+"); t.removed += e.removed ?? linesOf(e, "-");
  } else if (/^(tool\.(end|error)|spell\.end|denied)$/.test(e.type)) {
    const x = open.get(e.id); open.delete(e.id); if (x?.file && e.type === "tool.end" && !e.stopped) { changed(t, x.file); t.sure = false; } // a notebook: nobody says how many lines
    if (x?.test && !e.stopped && e.type !== "denied" && e.detail !== "stopped") t.tests = { id: e.id, ok: e.passed ?? (e.type === "tool.error" ? false : e.ok !== false), old: x.changed };
  } else if (e.type === "minion.end") { for (const [id, x] of open) if (x.by === e.id) open.delete(id); }
  if (works && !was) Object.assign(clock, { ran: 0, from: null });
  if (works && !waits) clock.from ??= now; else if (clock.from !== null) { clock.ran += Math.max(0, now - clock.from); clock.from = null; }
}

/** The event that brings another page to the same numbers. It says how long the clock ran, not since when: two computers need not agree on the time */
export const tripEvent = (t, now) => ({ type: "trip", calls: t.calls, kinds: { ...t.kinds }, files: [...t.files], added: t.added, removed: t.removed, sure: t.sure, tests: t.tests && { ...t.tests }, ran: ranOf(t, now), running: [...t.open] });
