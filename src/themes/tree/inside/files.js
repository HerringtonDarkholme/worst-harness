// Folders and files on the branches at the right. A folder is a branch of its own, a file a bunch of leaves on it, always the same one. What the agent does with a file
// happens there: reading turns its leaves to the light, an edit lets a fresh leaf grow, a search is a gust that leaves the hits glowing, a mistake makes it wither.
//   const files = createFiles({ view, twigs, wind, say })   files.start(e)  files.done(e, ok)   files.update(dt, labels)   files.focus  {x, y} or null (plate pixels)
import { PH, PW } from "./view.js";
const TIPS = [[720, 390], [880, 480], [1090, 60], [930, 170], [960, 630], [1070, 480], [1270, 235], [1300, 60], [1150, 690]], hash = (t) => { let h = 7; for (const c of `${t}`) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const pathOf = (t = "") => /(?:[\w@.-]+\/)*[\w@-]+\.[a-z]\w{0,5}\b/i.exec(t)?.[0] ?? null, short = (p) => p.split("/").pop(), folderOf = (p) => { const l = p.split("/"); return l.length > 2 ? l.slice(0, -1).slice(-2).join("/") : l.length > 1 ? l[0] : ""; };
export function createFiles({ view, twigs, wind, say = () => {} }) {
  const arms = TIPS.map(() => []), folders = new Map(), jobs = new Map(), marks = new Map(); let shine = 0, now = 0, focus = null, focusFor = 0;
  view.groups.forEach((g, i) => { let best = 0, near = 1e9; TIPS.forEach(([x, y], k) => { const d = Math.hypot(g[0] - x, g[1] - y); if (d < near) { near = d; best = k; } }); if (g[0] > 760 && !(g[0] > 850 && g[0] < 1045 && g[1] > 520)) arms[best].push(i); });
  const armOf = (folder) => { if (!folders.has(folder)) { const used = new Set(folders.values()), free = TIPS.map((_, k) => (hash(folder) + k) % TIPS.length).find((k) => !used.has(k) && arms[k].length); folders.set(folder, free ?? hash(folder) % TIPS.length); } return folders.get(folder); };
  const groupOf = (path) => { const arm = arms[armOf(folderOf(path))]; return arm.length ? arm[hash(path) % arm.length] : view.groupAt(900, 300); };
  const mark = (k, level, tone, long, text = "") => { marks.set(k, { left: long, text }); view.glow(k, level, tone); focus = k; focusFor = 2.4; };
  return {
    jobs, folders, groupOf, get focus() { const g = focusFor > 0 && view.groups[focus]; return g ? { x: g[0], y: g[1] } : null; },
    start(e) {
      if (!e.id || e.replay || e.kind === "web" || e.kind === "skill" || /^mcp__|Bash|Task|Agent|ToolSearch/.test(e.name ?? "")) return; const path = pathOf(e.detail ?? ""), kind = e.kind === "search" || /grep|glob|search|find/i.test(e.name ?? "") ? "search" : e.kind === "edit" || /edit|write/i.test(e.name ?? "") ? "edit" : "read";
      if (kind === "search") { wind.blow(0.85, 3.4); jobs.set(e.id, { kind, at: now, n: 5 + (hash(e.detail) % 4), seed: hash(e.detail) }); say("search"); return; } if (!path) return; const k = groupOf(path); jobs.set(e.id, { kind, k, path }); mark(k, 0.75, 0, 1e9, short(path));
    },
    /** An edit may come without a start. */
    done(e, ok = true) {
      const j = jobs.get(e.id) ?? (e.file ? { kind: "edit", k: groupOf(e.file), path: e.file } : null); if (!j || j.kind === "search") return; jobs.delete(e.id); const edit = j.kind === "edit" && ok, g = view.groups[j.k];
      mark(j.k, !ok ? 0.8 : edit ? 0.9 : 0.35, !ok ? -1 : edit ? 1 : 0, !ok ? 6 : edit ? 5 : 1.6, short(j.path)); if (edit) { twigs.sprout(g[0], g[1]); say("leaf"); } if (!ok) twigs.drop(g[0], g[1], { long: 17, brown: 1 });
    },
    clear() { jobs.clear(); marks.clear(); folders.clear(); view.clear(); focus = null; },
    update(dt, labels) {
      now += dt; focusFor -= dt; for (const [id, j] of jobs) if (j.kind === "search") { const t = now - j.at; j.all ??= j.n; while (j.n > 0 && t > 0.9 + (j.all - j.n) * 0.14) { const arm = arms[(j.seed + j.n * 5) % arms.length]; if (arm.length) mark(arm[(j.seed >>> j.n) % arm.length], 0.85, 0, 3.4); j.n--; } if (t > 6) jobs.delete(id); }
      if (shine) { shine += dt; view.groups.forEach((g, k) => { if (marks.has(k)) return; const t = shine - (1500 - g[0]) / 420 - (k % 5) * 0.12; view.glow(k, t > 0 && t < 1.5 ? 0.6 : 0, 0); if (t > 0.6 && t - dt <= 0.6 && k % 19 === 3 && g[0] > 760) twigs.sprout(g[0], g[1]); }); if (shine > 5) shine = 0; }
      let n = 0; for (const [k, m] of marks) { if ((m.left -= dt) <= 0) { marks.delete(k); view.glow(k, 0); continue; } if (m.text && n < 2) { const g = view.groups[k]; labels.want(`file${k}`, m.text, g[1] > 480 ? Math.max(g[0], 1085) / PW : g[0] / PW, (g[1] + 34) / PH, 4 + n); n++; } }
    },
    /** A goal is reached: light runs through the whole crown, from the trunk outwards. */ bloom() { shine = 0.001; },
    /** What stands there, for the pointer. */ at(x, y) { const k = view.groupAt(x, y), g = view.groups[k]; if (Math.hypot(g[0] - x, g[1] - y) > 40) return null; const arm = arms.findIndex((a) => a.includes(k)), folder = [...folders].find(([, a]) => a === arm)?.[0]; return folder === undefined ? null : { folder: folder || "files", x: g[0], y: g[1] }; },
  };
}
