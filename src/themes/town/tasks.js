// The small slate: goal, tasks, skills, background commands and the queue, in the same chalk as the board. Letters and marks go out as a texture (view.tasks.map); slate, grain and dust are the stage's.
//   slateOf(s, lines, wrap)      what stands on so many lines. wrap(kind, text, most) -> rows. Nothing is cut while there is an empty line
//   wholeOf(s)                   everything on it as Markdown, for the board
//   createTasks({ ink, say })    lay(places), update(state, { over, shown }), pick(x, y). The line under the pointer gets a stroke of yellow chalk below its words
import { fitted } from "../../engine/fit.js";
import { fontVersion } from "../../engine/fonts.js";
import { BLUE, frame, GREEN, HAND, QUIET, stroke, tick, WHITE, YELLOW } from "./chalk.js";
import { C, clamp, inside, rowsOf } from "./sheets.js";

const DONE = "#b9bfb7", KEY = { goal: ["Goal", YELLOW], skill: ["Skill", BLUE], shell: ["Runs", GREEN], queue: ["Queued", YELLOW] }, LONG = 400, KEEP = 4, ROW = 0.72; // finished: quieter, but still well over 4.5 to 1; no name needs more letters; lines that the tasks have before anything else; from row to row of one task, in lines
export function slateOf(s, lines, wrap) {
  const all = s.tasks ?? [], done = all.filter((t) => t.done), first = all.findIndex((t) => !t.done), flagged = all.some((t) => t.active && !t.done), say = (kind, text, more = {}) => ({ kind, text: `${text ?? ""}`.replace(/\s+/g, " ").trim().slice(0, LONG), ...more });
  const title = say("title", all.length ? `Tasks ${done.length} of ${all.length}` : "Tasks"), others = []; if (s.goal) others.push(say("goal", s.goal.text, { all: [s.goal.text, s.goal.checks ? `Checked ${s.goal.checks} times. ${s.goal.reason ?? ""}`.trim() : ""].filter(Boolean) }));
  for (const [kind, list, at] of [["skill", s.skills ?? [], -1], ["shell", [...(s.spells?.values() ?? [])].map((e) => e.name ?? ""), -1], ["queue", s.queue ?? [], 0]]) if (list.length) others.push(say(kind, list.at(at), { n: list.length, all: list }));
  const tasks = all.map((t, i) => say("task", t.text, { done: !!t.done, active: !t.done && (flagged ? !!t.active : i === first) })), rows = (t, most) => (t.fit ??= new Map()).get(most) ?? (t.fit.set(most, wrap(t.kind, t, most)), t.fit.get(most)), high = (list, most) => list.reduce((n, t) => n + rows(t, most).length, 0);
  const room = lines - 1, small = say("many", `${done.length} done`, { done: true, all: done.map((t) => t.text) }), kept = others.slice(0, Math.max(0, room - Math.min(KEEP, Math.max(1, high(tasks, 1))))), space = room - kept.length, open = tasks.filter((t) => !t.done), short = done.length > 1 ? [small, ...open] : tasks; let list;
  if (!tasks.length) list = [say("none", "No tasks yet")]; else if (high(tasks, 2) <= space) list = tasks; else if (high(short, 2) <= space || short.length <= space) list = short;
  else { // more than there is room for: the one at work, what comes next, and how many more
    const head = done.length ? [done.length > 1 ? small : tasks.find((t) => t.done)] : [], left = Math.max(1, space - head.length - 1), at = open.findIndex((t) => t.active), two = left > 2 ? rows(open[at], 2).length - 1 : 0, n = left - two, from = at < n ? 0 : at, shown = open.slice(from, from + n), rest = open.length - shown.length; list = [...head, ...shown, say("more", `${rest} more`, { all: open.filter((t) => !shown.includes(t)).map((t) => t.text) })];
  }
  // Every one has a line; the empty ones go to those that need them: first the one at work, up to three, then the others, two each, and so on while there is an empty one
  const out = [title, ...list, ...kept]; for (const t of out) t.most = 1; let free = lines - out.length; const give = (t, most) => { while (free > 0 && t.most < most && rows(t, t.most + 1).length > rows(t, t.most).length) { t.most++; free--; } }; for (const t of out) if (t.active) give(t, 3); for (let most = 2; most < lines; most++) for (const t of [...out].sort((a, b) => (a.done ?? 0) - (b.done ?? 0))) give(t, most);
  if (free > 0 && !open.length && out.includes(small)) { const n = free >= done.length - 1 ? done.length : free, last = tasks.filter((t) => t.done).slice(-n), many = say("many", `${done.length - n} more done`, { done: true, all: done.slice(0, -n).map((t) => t.text), most: 1 }); for (const t of last) t.most = 1; out.splice(out.indexOf(small), 1, ...(n < done.length ? [many] : []), ...last); } // all finished: the last ones by name
  // The rows of one task stand close together; what that saves goes between the tasks
  const told = out.map((t) => rows(t, t.most)), saved = told.reduce((n, r) => n + (r.length - 1) * (1 - ROW), 0), gap = Math.min(0.3, saved / Math.max(1, out.length - 1)); let y = 0; return out.map((t, i) => { const { fit, most, ...rest } = t, from = y, to = from + 1 + (told[i].length - 1) * ROW; y = to + gap; return { ...rest, rows: told[i], from, to }; });
}

export const wholeOf = (s) => {
  const line = (t) => `${t ?? ""}`.replace(/\s+/g, " ").trim().slice(0, 1000), all = s.tasks ?? [], at = Math.max(all.findIndex((t) => t.active && !t.done), -1), now = at < 0 ? all.findIndex((t) => !t.done) : at, part = (name, list) => (list?.length ? `### ${name}\n\n${list.map((t) => `- ${line(t)}`).join("\n")}` : "");
  return [`## Tasks${all.length ? ` ${all.filter((t) => t.done).length} of ${all.length}` : ""}`, all.length ? all.map((t, i) => `- [${t.done ? "x" : " "}] ${i === now ? `${line(t.text)} **(at work)**` : line(t.text)}`).join("\n") : "No tasks yet.", s.goal && part("Goal", [s.goal.text]), part("Skills in use", s.skills), part("Background commands", [...(s.spells?.values() ?? [])].map((e) => e.name)), part("Queued: read at the next step", s.queue)].filter(Boolean).join("\n\n");
};

export function createTasks({ ink, say = () => {} }) {
  const s = ink.paper.sheet(8); let list = [], L = null, last = -1, key = "", lit = null;
  const wrap = (g, px, w) => { const pad = px * 0.25, inset = px * 1.12; g.font = `600 ${px}px ${HAND}`; return (kind, t, most) => {
    const set = (heavy) => { g.font = `${heavy ? 800 : 600} ${px}px ${HAND}`; }; if (kind === "title" || kind === "none") { set(kind === "title"); return [{ x: pad, text: fitted(g, t.text, w - pad * 2) }]; }
    let x = pad + inset, name = ""; if (KEY[kind]) { name = t.n > 1 ? `${KEY[kind][0]} ${t.n}` : KEY[kind][0]; set(true); x = pad + g.measureText(name).width + px * 0.4; } set(false); const one = w - x - pad, all = w - pad * 2 - inset; if (most === 1) return [{ x, name, text: fitted(g, t.text, one) }];
    const begin = rowsOf(g, t.text, one, 40)[0] ?? "", more = t.text.slice(begin.length).trim(); return [{ x, name, text: begin }, ...(more ? rowsOf(g, more, all, most - 1).map((text) => ({ x: pad + inset, text })) : [])]; }; };
  const api = {
    get list() { return list; }, lay(layout) { L = layout; }, sheet: s, forget() { last = -1; },
    pick(x, y) { if (!L || !inside(L.tasks, x, y)) return null; const n = L.taskLines.length, line = (L.tasks[3] - L.tasks[1]) / n, v = (y - L.tasks[1]) / line, far = (e) => Math.max(0, e.from - v, v - e.to), i = list.reduce((a, e, k) => (a < 0 || far(e) < far(list[a]) ? k : a), -1), t = far(list[i] ?? { from: 0, to: 99 }) < 0.5 ? list[i] : null, top = L.tasks[1] + (t?.from ?? v) * line, low = L.tasks[1] + (t?.to ?? v) * line, about = t && { task: [t.done ? "Done" : t.active ? "At work" : "To do", t.text], many: ["Done", ...(t.all ?? []).slice(-6)], more: ["Still to do", ...(t.all ?? []).slice(0, 6)], goal: ["Goal", ...(t.all ?? [])], skill: ["Skills in use", ...(t.all ?? []).slice(-6)], shell: ["Background commands", ...(t.all ?? []).slice(-6)], queue: ["Queued: read at the next step", ...(t.all ?? []).slice(0, 6)] }[t.kind]; const does = t?.kind === "shell" ? { name: "shells", hint: "Click: background commands" } : t?.kind === "queue" && t.n === 1 ? { name: "unqueue", payload: { text: t.all[0] }, hint: "Click: take it back" } : { name: "todo", hint: "Click: the whole list" }; return { ...does, over: t ? `task ${i}` : "tasks", at: [L.tasks[0], top, L.tasks[2], low], about }; },
    update(state, { over, shown }) {
      const n = L.taskLines.length, done = state.tasks.filter((t) => t.done).length; if (last >= 0 && done > last) say("tick"); last = done; s.at(L.tasks); const g = s.g, [w, h] = [s.box[2] - s.box[0], s.box[3] - s.box[1]], line = h / n, px = clamp(line * 0.52, 11.5, 30);
      const now = [w, h, n, fontVersion(), state.goal?.text?.slice(0, LONG), state.goal?.checks, state.tasks.map((t) => `${t.text?.slice(0, LONG)}~${+!!t.done}${+!!t.active}`).join("|"), state.skills?.join("~"), [...state.spells.values()].map((e) => e.name).join("~"), state.queue?.map((q) => `${q}`.slice(0, LONG)).join("~")].join("^"); if (now !== key) { key = now; list = slateOf(state, n, wrap(g, px, w)); } lit = list[/^task (\d+)$/.exec(over ?? "")?.[1]] ?? null;
      s.draw(`${key}^${lit?.from}`, (g) => {
        for (const t of list) t.rows.forEach((r, k) => {
          const mid = (t.from + 0.5 + k * ROW) * line, base = mid + px * 0.35, m = px * 0.25, thin = Math.max(1.3, px * 0.075), up = lit === t && t.kind !== "none";
          if (!k && t.kind === "title") { g.font = `800 ${px}px ${HAND}`; g.fillStyle = YELLOW; g.fillText(r.text, r.x, base); stroke(g, r.x, base + px * 0.3, r.x + g.measureText(r.text).width + px * 0.4, base + px * 0.25, Math.max(1.6, px * 0.1), YELLOW, "tasks"); return; }
          if (!k && (t.kind === "task" || t.kind === "many")) { if (t.done) tick(g, m + px * 0.34, mid, px * 0.62, Math.max(1.6, px * 0.12), GREEN); else if (t.active) { const e = m + px * 0.78, o = Math.max(1.7, px * 0.12); stroke(g, m, mid, e, mid, o, YELLOW, "arrow"); stroke(g, e - px * 0.3, mid - px * 0.26, e, mid, o, YELLOW, "arrow a"); stroke(g, e - px * 0.3, mid + px * 0.26, e, mid, o, YELLOW, "arrow b"); } else frame(g, m + px * 0.06, mid - px * 0.26, px * 0.52, px * 0.52, thin, QUIET, "open"); }
          if (r.name) { g.font = `800 ${px}px ${HAND}`; g.fillStyle = KEY[t.kind][1]; g.fillText(r.name, m, base); }
          g.font = `600 ${px}px ${HAND}`; g.fillStyle = t.active ? YELLOW : t.done ? DONE : t.kind === "more" || t.kind === "none" ? QUIET : WHITE; g.fillText(r.text, r.x, base); if (up) stroke(g, r.x, base + px * 0.2, r.x + g.measureText(r.text).width, base + px * 0.17, Math.max(1.5, px * 0.085), YELLOW, `under ${k}`);
        });
      }).alpha = shown; ink.aim(L.tasks);
    },
  };
  return api;
}
