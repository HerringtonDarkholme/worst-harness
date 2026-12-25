// Follows Claude Code's /goal, which reaches a program only in pieces. The text of a command reply says that a goal was
// set or cleared, a note from the stop check says that it does not hold yet, and only the session's own file says how it
// ended: `met`, or `failed` when Claude Code gave up on it. Without that file both endings would look the same.
import { open } from "node:fs/promises";
import { oneLine } from "./describe.js";

const TAIL = 512 * 1024;
const textOf = (content) => (typeof content === "string" ? content : (content ?? []).map((part) => (part.type === "text" ? part.text : "")).join(""));

const verdicts = async (path) => {
  const file = await open(path);
  try {
    const { size } = await file.stat(), length = Math.min(size, TAIL);
    const text = (await file.read(Buffer.alloc(length), 0, length, size - length)).buffer.toString("utf8");
    return text.split("\n").filter((line) => line.includes('"goal_status"')).flatMap((line) => { try { const a = JSON.parse(line).attachment; return a?.type === "goal_status" ? [a] : []; } catch { return []; } });
  } finally { await file.close(); }
};

export function followGoal({ state, emit, transcript }) {
  const goal = () => state().goal;
  const set = (text) => { if (text && goal()?.text !== text) emit({ type: "goal.set", text: oneLine(text, 400) }); full = text; };
  const check = (checks, reason) => { if (goal() && checks > goal().checks) emit({ type: "goal.check", checks, reason: oneLine(reason, 300) }); };
  const end = (e) => { if (goal()) emit({ type: "goal.end", met: false, checks: goal().checks, ...e }); full = ""; };
  let full = "";
  return {
    // Returns true when the message was only about the goal, so that it need not be shown as well.
    read(m) {
      if (m.type === "active_goal") { if (m.value) { set(m.value.condition); check(m.value.iterations, m.value.last_reason ?? ""); } return true; }
      if (m.type === "system" && m.subtype === "informational" && m.content.startsWith("Goal cleared after an unrecoverable error (")) { end({ reason: oneLine(m.content, 300) }); return true; }
      if (m.parent_tool_use_id) return false;
      if (m.type === "assistant" && m.message.model === "<synthetic>") {
        const text = textOf(m.message.content).trim(), active = text.match(/^Goal active: ([\s\S]+?) \((?:not yet evaluated|(\d+) turns?)\)/u);
        if (text.startsWith("Goal set: ")) { set(text.slice(10).trim()); return true; }
        if (text.startsWith("Goal cleared: ")) { end({ cleared: true, reason: "" }); return true; }
        if (active) { set(active[1]); check(Number(active[2] ?? 0), ""); }
      }
      if (m.type === "user" && m.isSynthetic && goal()) {
        const text = textOf(m.message.content), start = `Stop hook feedback:\n[${full}]: `;
        if (text.startsWith(start)) { check(goal().checks + 1, text.slice(start.length).trim()); return true; }
      }
      return false;
    },
    // A turn ended with a goal set. The file may be written a moment later, so look a few times.
    async settle() {
      for (const wait of [0, 300, 1200, 3000]) {
        const mine = goal(); if (!mine || !transcript()) return;
        await new Promise((resolve) => setTimeout(resolve, wait));
        const last = await verdicts(transcript()).then((list) => list.filter((v) => v.condition === full).at(-1), () => null);
        if (goal() !== mine) return;
        if (!last || last.sentinel) continue;
        if (last.met || last.failed) return end({ met: !!last.met, reason: oneLine(last.reason, 300), checks: last.iterations ?? mine.checks });
        check(last.iterations ?? 0, last.reason ?? "");
      }
    },
  };
}
