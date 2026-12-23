// Where she is: the folder, the branch, the model, what is left of the usage and the task at hand, like the place and date plate of a visual novel. The same
// dark glass as the bars of a choice, open to the right. Only what is really known stands on it.
import { fitted, longest } from "../../engine/fit.js";
import { EDGE } from "./words.js";
import { LABEL } from "../../engine/fonts.js";
import { graphemes } from "../../engine/script.js";
import { clamp, damp, ease, place, sheet } from "./flat.js";
import { flower, hanger, letters } from "./hud.js";

const f = (px, w = 600) => `${w} ${px}px ${LABEL}`, WIDE = 384, TAIL = 26, SOFT = 50, HEAD = 74, ROW = 25, STAY = 2; // on a 1920 screen. The words end within WIDE, 33 before its end; the ground is even behind all of them and only then gets soft, over SOFT, down to WIDE + TAIL. STAY: seconds a new place stands there large
/** Shortened in the middle: a branch is told by its beginning and by its end. */
export const middle = (g, text, room) => { if (text.length < 1200 && g.measureText(text).width <= room) return text; const l = graphemes(text.length < 1200 ? text : text.slice(0, 600) + text.slice(-600)), part = (n) => { const b = n >> 1, a = n - b; return `${l.slice(0, a).join("").trimEnd()}…${b ? l.slice(-b).join("").trimStart() : ""}`; }, n = longest(l.length - 1, (k) => g.measureText(part(k)).width <= room); return n > 1 ? part(n) : "…"; };
const plural = (n, one) => `${n} ${one}${n === 1 ? "" : "s"}`;

export function createPlate({ group, still }) {
  const head = sheet(9), body = sheet(9), whole = sheet(9.1); for (const s of [head, body, whole]) { s.alpha = 0; group.add(s.mesh); } let L = null, k = 1, zones = [], was = null, wholeKey = "", need = 0, tall = HEAD, coming = 9, shown = 0, open = 0, full = 0;
  const glass = (g, W, H, u, { top, bottom }) => {
    const c = g.createLinearGradient(W - SOFT * u, 0, W, 0); for (const [at, a] of [[0, 0.86], [0.25, 0.74], [0.5, 0.45], [0.75, 0.15], [1, 0]]) c.addColorStop(at, `rgba(42,33,64,${a})`); g.fillStyle = c; g.fillRect(0, 0, W, H);
    const l = g.createLinearGradient(0, 0, W, 0); for (const [at, a] of [[0, 0.95], [0.6, 0.8], [1, 0]]) l.addColorStop(at, `rgba(255,255,255,${a})`); g.fillStyle = l; if (top) g.fillRect(0, 0, W, 1.6 * u); if (bottom) g.fillRect(0, H - 1.6 * u, W, 1.6 * u);
  };
  const branch = (g, x, y, u, color) => { g.save(); g.strokeStyle = color; g.lineWidth = 2 * u; g.lineCap = "round"; const dot = (a, b) => { g.beginPath(); g.arc(x + a * u, y + b * u, 2.6 * u, 0, 7); g.stroke(); }; dot(3, -11); dot(3, 0); dot(11.5, -9); g.beginPath(); g.moveTo(x + 3 * u, y - 8 * u); g.lineTo(x + 3 * u, y - 3 * u); g.moveTo(x + 11.5 * u, y - 6 * u); g.quadraticCurveTo(x + 11 * u, y - 2.5 * u, x + 6 * u, y - 1.5 * u); g.stroke(); g.restore(); };
  const small = (g, text, x, y, px, color = "#fff", more) => { letters(g, text, x, y, px, { color, edge: 0.16, ...more }); g.font = f(px); return g.measureText(text).width; };
  const gauge = (g, x, y, w, u, name, v) => { const low = v < 0.15, a = x + 32 * u, b = x + w - 84 * u; small(g, name, x, y, 16 * u, "#efe8f8"); g.lineCap = "round"; g.lineWidth = 5 * u; g.strokeStyle = "rgba(255,255,255,.3)"; g.beginPath(); g.moveTo(a, y - 5.5 * u); g.lineTo(b, y - 5.5 * u); g.stroke(); if (v > 0.005) { g.strokeStyle = low ? "#ff9b7a" : "#ffe3bd"; g.beginPath(); g.moveTo(a, y - 5.5 * u); g.lineTo(a + (b - a) * clamp(v), y - 5.5 * u); g.stroke(); } small(g, `${Math.round(v * 100)}% left`, x + w - 74 * u, y, 16 * u, low ? "#ffc3b2" : "#fff"); };
  // The folder, and under it the branch, the worktree and the pull request. Without room the worktree gives its name up first: pointing at the plate shows it.
  const title = (g, W, u, { folder, name, worktree, pr }) => {
    g.font = f(29 * u); letters(g, middle(g, folder || name, W - 92 * u), 46 * u, 37 * u, 29 * u, { edge: 0.14 }); if (!folder || !name) return false; let x = 66 * u; branch(g, 46 * u, 62 * u, u, "#ffe0bd"); g.font = f(18 * u);
    const wide = (t) => (t ? g.measureText(t).width + 16 * u : 0), tail = pr ? `#${pr.number} ${pr.state}` : "", room = W - 38 * u - x - wide(tail); let part = worktree ? (worktree === folder || worktree === name ? "worktree" : `worktree ${worktree}`) : ""; if (wide(name) + wide(part) > room) part = part && "worktree";
    const own = middle(g, name, room - wide(part)); x += small(g, own, x, 62 * u, 18 * u, "#ffe9d2") + 16 * u; if (part) x += small(g, part, x, 62 * u, 18 * u, "#efe8f8") + 16 * u; if (tail) small(g, tail, x, 62 * u, 18 * u, { open: "#cdf7d2", merged: "#e2d2ff", closed: "#ffc9bf" }[pr.state] ?? "#fff"); return true;
  };
  const long = (g, u, { folder, name, worktree, pr }) => { g.font = f(29 * u); const a = g.measureText(folder || name).width + 100 * u; g.font = f(18 * u); return Math.max(a, g.measureText(`${name}${worktree ? `worktree ${worktree}` : ""}${pr ? `#${pr.number} ${pr.state}` : ""}`).width + 170 * u); };
  return {
    sheets: [head, body, whole], layout(box) { L = box; k = clamp(0.72 / box.u, 1, 1.5) * box.u; const r = Math.max(box.ratio, 1.25); head.size(Math.round((WIDE + TAIL) * k), Math.round(tall * k), r * 1.35); body.size(Math.round((WIDE + TAIL) * k), Math.round((3 * ROW + 8) * k), r); },
    /** How far down it reaches. */ get foot() { return shown > 0.05 ? (L.u * 18) + (tall + full * open) * k : 0; },
    /** v: { on: "full" | "small" | "off", shown, brief, below, limit, over, replay }. brief: only the place. below: the buttons stand at the left. limit: where the words begin. guest: a subagent is visited, so her facts stand here: { name, model, tools, tokens, task, state, doing }. */
    update(dt, s, v) {
      const u = k, { folder = "", branch: name = "", worktree = "", pr } = s.session, l = s.loadout, known = !s.connection || !!l.modelId; zones = []; const y0 = (v.below ? 122 : 18) * L.u, x0 = 0;
      const there = folder || name, here = `${folder}|${name}|${worktree}`; if (here !== was) { if (was !== null && !v.quiet && there && was !== "||") coming = 0; was = here; } if (v.wait) coming = 9; else coming += dt; // nothing moves beside a request
      const names = { folder, name, worktree, pr }, deep = folder && name ? HEAD : 50; if (deep !== tall) { tall = deep; head.size(Math.round((WIDE + TAIL) * k), Math.round(deep * k), Math.max(L.ratio, 1.25) * 1.35); wholeKey = ""; } // without a branch one line is enough
      // ---- what is known
      const rows = []; const counts = [s.minions.size && plural(s.minions.size, "agent"), s.spells.size && `${s.spells.size} background`].filter(Boolean).join(", "), model = known ? v.model : "", effort = known ? v.effort : "", cost = s.session.cost !== undefined ? `$${s.session.cost.toFixed(2)}` : "";
      if (model || effort || cost || counts) rows.push("who"); if (s.known.mana || s.known.week) rows.push("left"); if (v.task) rows.push("task"); const G = v.guest, much = G ? [G.tools && plural(G.tools, "tool call"), G.tokens && `${G.tokens < 1000 ? G.tokens : `${Math.round(G.tokens / 1000)}k`} tokens`].filter(Boolean).join(", ") : ""; if (G) { rows.length = 0; if (G.model || much) rows.push("her"); if (G.task) rows.push("what"); if (G.doing || G.state !== "Now") rows.push("now"); } full = rows.length ? rows.length * ROW + 6 : 0;
      const fits = (high) => y0 + high * k < v.limit; shown = damp(shown, v.on !== "off" && there && fits(tall) ? 1 : 0, 10, dt); open = damp(open, v.on === "full" && !v.brief && rows.length && fits(tall + full) ? 1 : 0, 9, dt);
      // ---- the place, larger while it is new
      const z = still || coming > STAY + 0.5 ? 0 : coming < STAY ? 1 : 1 - ease((coming - STAY) / 0.5), slide = still ? 0 : 1 - ease(coming / 0.55), big = 1 + 0.32 * z; head.alpha = v.shown * shown * (still ? clamp(coming * 3 + 0.2) : 1 - slide * 0.9); body.alpha = v.shown * shown * open * (1 - z);
      if (head.alpha > 0.004) {
        const bare = body.alpha < 0.5; head.draw([here, pr?.number, pr?.state, v.over === "place", bare, k].join("|"), (g, W, H) => {
          glass(g, W, H, u, { top: true, bottom: bare }); flower(g, 25 * u, 27 * u, 13 * u); title(g, W - TAIL * u, u, names);
        });
        place(head.mesh, x0 - slide * 90 * u, y0, head.w * big, head.h * big); zones.push([x0, y0, head.w * 0.9, head.h, { name: null, over: "place", hint: [name && `branch ${name}`, worktree && `worktree ${worktree}`, pr && `pull request #${pr.number} ${pr.state}`].filter(Boolean).join(", ") || `folder ${folder}` }]);
      }
      // ---- pointed at: the whole names, over the shortened ones
      { const on = v.over === "place" && z === 0 && shown > 0.5; whole.alpha = v.shown * damp(whole.alpha, on ? 1 : 0, 14, dt); if (on) { const key = `${here}|${pr?.number}|${k}`; if (key !== wholeKey) { wholeKey = key; const g = document.createElement("canvas").getContext("2d"); need = Math.min(Math.max(head.w, long(g, u, names) + TAIL * u), L.W * 0.9); whole.size(Math.round(need), head.h, Math.max(L.ratio, 1.25)); } whole.draw(key, (g, W, H) => { glass(g, W, H, u, { top: true, bottom: true }); flower(g, 25 * u, 27 * u, 13 * u); title(g, W - TAIL * u, u, names); }); whole.at(x0, y0); if (need <= head.w + 1) whole.alpha = 0; } }
      if (body.alpha > 0.004 && full) {
        const words = [v.task?.join("|"), G && JSON.stringify(G)].join("|"), spots = []; body.draw([rows, model, effort, cost, counts, s.known.mana && Math.round(s.mana * 100), s.known.week && Math.round(s.week * 100), words, v.over, k].join("|"), (g, all) => {
          const H = full * u, W = all - TAIL * u; g.save(); g.beginPath(); g.rect(0, 0, all, H); g.clip(); glass(g, all, H, u, { bottom: true }); let y = 17 * u; const x = 20 * u, line = (a, w) => { g.fillStyle = "#ffb27a"; g.fillRect(a, y + 4 * u, w, 1.6 * u); };
          for (const row of rows) {
            if (row === "who") { let a = x; if (model) { hanger(g, x + 8 * u, y - 5.5 * u, 18 * u, EDGE, 7); hanger(g, x + 8 * u, y - 5.5 * u, 18 * u, "#ffe9d2", 3.6); a += 22 * u; } g.font = f(16.5 * u); const more = counts ? g.measureText(counts).width + 14 * u : 0, room = W - 44 * u - x - more; for (const [t, n] of [[model, "model"], [effort, "effort"], [cost, "cost"]]) { if (!t) continue; g.font = f(16.5 * u); const w = g.measureText(t).width; if (a - x + w > room) { if (n !== "model") break; } const own = n === "model" ? middle(g, t, room) : t, wide = small(g, own, a, y, 16.5 * u, n === "cost" ? "#efe8f8" : "#fff"); if (v.over === `plate ${n}`) line(a, wide); spots.push([n, a, wide, y]); a += wide + 16 * u; } if (counts) { const b = W - 34 * u - more + 14 * u; small(g, counts, b, y, 16.5 * u, "#ffe0bd"); spots.push(["work", b, more - 14 * u, y]); } }
            else if (row === "left") { const two = s.known.mana && s.known.week, w = two ? (W - 66 * u) / 2 : W * 0.6; let a = x; if (s.known.mana) { gauge(g, a, y, w, u, "5 h", s.mana); a += w + 16 * u; } if (s.known.week) gauge(g, a, y, w, u, "7 d", s.week); if (v.over === "plate usage") line(x, (two ? 2 * w + 16 * u : w) - 6 * u); spots.push(["usage", x, two ? 2 * w + 16 * u : w, y]); }
            else if (row === "her") { let a = x; if (G.model) { hanger(g, x + 8 * u, y - 5.5 * u, 18 * u, EDGE, 7); hanger(g, x + 8 * u, y - 5.5 * u, 18 * u, "#ffe9d2", 3.6); a += 22 * u; a += small(g, G.model, a, y, 16.5 * u) + 16 * u; } small(g, much, a, y, 16.5 * u, "#efe8f8"); spots.push(["her", x, W - 60 * u, y]); }
            else { const says = row === "what" ? ["Task", G.task] : row === "now" ? [G.state, G.doing] : v.task, a = small(g, says[0], x, y, 16.5 * u, "#ffe0bd") + 10 * u; g.font = f(16.5 * u); let t = says[1].replace(/\s+/g, " "); const room = W - 40 * u - x - a; t = fitted(g, t, room); const wide = small(g, t, x + a, y, 16.5 * u); if (v.over === `plate ${row}` && !G) line(x, a + wide); spots.push([row, x, a + wide, y]); }
            y += ROW * u;
          }
          g.restore(); body.spots = spots;
        });
        body.at(x0, y0 + head.h); const top = y0 + head.h, HINT = { model: ["pick model", `Model: ${model}. Click to change it`], effort: ["pick effort", `Effort: ${effort.toLowerCase()}. Click to change it`], cost: ["usage", "What this session came to, at API prices. Click for the usage"], usage: ["usage", [s.known.mana && `${Math.round(s.mana * 100)}% left of the 5 hours`, s.known.week && `${Math.round(s.week * 100)}% left of the 7 days`].filter(Boolean).join(", ") + ". Click for the usage"], work: ["tasks", "Show what is running"], task: ["tasks", v.task ? `${v.task.join(": ").slice(0, 160)}` : ""], ...(G && { her: [null, [G.model && `${G.name} runs on ${G.model}`, much].filter(Boolean).join(". ")], what: [null, `Task: ${G.task.slice(0, 160)}`], now: [null, `${G.state}: ${G.doing.slice(0, 160)}`] }) };
        if (body.alpha > 0.5) for (const [n, a, w, y] of body.spots ?? []) zones.push([a - 6 * k, top + y - 18 * k, w + 12 * k, ROW * k, { name: /^pick/.test(HINT[n][0]) ? "choose" : HINT[n][0], ...(/^pick/.test(HINT[n][0]) && { payload: { what: n } }), over: `plate ${n}`, hint: HINT[n][1] }]);
      }
    },
    pick(px, py) { if (shown < 0.5) return null; for (let i = zones.length - 1; i >= 0; i--) { const [x, y, w, h, c] = zones[i]; if (px >= x && px <= x + w && py >= y && py <= y + h) return c; } return null; },
    dispose() { for (const x of [head, body, whole]) x.dispose(); },
  };
}
