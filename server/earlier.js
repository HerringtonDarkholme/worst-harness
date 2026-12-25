// What a saved session came to, for the counters of a page that opens it again (state.trip in src/trip.js). Everything or nothing: where the record does not tell for sure, the counters begin at zero.
import { realpathSync } from "node:fs";
import { shortPath } from "./describe.js";
import { findSession, readSession } from "./film.js";
import { countTrip, createTrip, tripEvent } from "../src/trip.js";
import { marked, testScripts } from "./tests.js";

const LONGEST = 6000; // ms; the session does not wait longer for its numbers
const real = (path) => { try { return realpathSync(path); } catch { return path; } };
/** Nobody watched the files since then, so the last tests are old. The clock begins with the next prompt. */
const closed = (t) => ({ ...tripEvent(t), tests: t.tests && { ...t.tests, old: true }, ran: 0 });

/** Claude Code: from the file of the session and those of its subagents. The file keeps also what was compacted since. */
export async function earlierClaude(id, cwd) {
  const read = async () => {
    const path = await findSession(id, cwd).catch(() => findSession(id, real(cwd))), { steps, agents, files, counts } = await readSession(path, testScripts(cwd)), t = createTrip();
    const calls = [...steps.filter((s) => s.k === "call"), ...agents.flatMap((a) => a.calls)].filter((c) => !c.apart);
    for (const c of calls) { t.calls++; if (c.sort in t.kinds) t.kinds[c.sort]++; }
    for (const [name, f] of files) if (f.changed) t.files.add(shortPath(name, cwd));
    t.sure = counts.added !== null; t.added = counts.added ?? 0; t.removed = counts.removed ?? 0;
    const last = calls.filter((c) => c.test && c.ok !== null).sort((a, b) => a.end - b.end).at(-1); if (last) t.tests = { id: last.id, ok: last.ok, old: true };
    return closed(t);
  };
  return Promise.race([read().catch(() => null), new Promise((done) => setTimeout(done, LONGEST, null))]);
}

/** Codex: from all events of its thread. What its subagents did stands in threads of their own, so with subagents the number would be too small. */
export function earlierCodex(events, helpers, cwd) {
  if (helpers) return null; const t = createTrip(); for (const e of events) countTrip(t, marked(e, cwd), {}); return closed(t);
}
