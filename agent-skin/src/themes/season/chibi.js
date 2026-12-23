// The small ones: she herself at the left end of a tool line, helpers with names for subagents (in the clothes of their model, when the agent says which one it is),
// and Clawd, who is drawn in blocks.
import * as THREE from "three";
import { pose } from "../../../art/season/clawd.mjs";
import { back, clamp, damp, ease, paint, place, quad, sheet } from "./flat.js";
import { letters } from "./hud.js";
import { cut } from "../../engine/script.js";
import { outfitOf } from "./wardrobe.js";

const NAMES = ["read", "search", "write", "hammer", "lever", "phone", "parcel", "belt", "fallen", "pout", "joy", "sleep", "explorer", "detective", "baker", "post", "diver", "painter", "mechanic", "librarian", "run0", "run1", "run2", "run3", "run4", "run5", "run6", "run7", "hug", "ride", "together", "nap", "clap", "sign", "chase", "crash"];
const at = Object.fromEntries(NAMES.map((n, i) => [n, i]));
export const HELPERS = ["explorer", "detective", "baker", "post", "diver", "painter", "mechanic", "librarian"];
const OF = { read: ["read", "together"], search: ["search"], run: ["lever", "hammer"], edit: ["write", "hammer"], web: ["phone"], agent: ["clap"], skill: ["belt"], tool: ["phone", "parcel"], ask: ["sign"], bad: ["fallen", "crash"], ok: ["joy", "hug", "clap"], off: ["pout"] };
const DRESSED = ["maple", "haiku", "sonnet", "fable"], SELF = { hello: 0, read: 1, write: 2, search: 3, run: 4, joy: 5, bad: 6, wait: 7 }; // the sheets chibi-maple, chibi-haiku (yukata), chibi-sonnet and chibi-fable, 4 x 2

export function figure(pictures, light, order) {
  const u = { t: { value: pictures.get("chibi") }, uC: { value: 0 }, uA: { value: 1 }, uLight: { value: light }, uFlip: { value: 1 }, uGrid: { value: new THREE.Vector2(6, 6) } };
  const mesh = quad(paint(u, "varying vec2 v; uniform sampler2D t; uniform float uC,uA,uFlip; uniform vec2 uGrid; uniform vec3 uLight; void main(){ vec2 p=clamp(vec2(uFlip>0.?v.x:1.-v.x,v.y),.004,.996); vec4 c=texture2D(t,vec2((floor(mod(uC+.01,uGrid.x))+p.x)/uGrid.x,1.-(floor((uC+.01)/uGrid.x)+1.-p.y)/uGrid.y)); gl_FragColor=vec4(c.rgb*uLight,c.a)*uA; }"), order);
  // x: the middle, foot: where it stands. sx, sy: squash and stretch
  return { mesh, show(name) { u.uC.value = at[name] ?? 0; }, /** Another sheet: 4 x 2 with SELF. */ sheet(t) { u.t.value = t; u.uGrid.value.set(4, 2); }, unsheet(t) { u.t.value = t; u.uGrid.value.set(6, 6); }, cell(name) { u.uC.value = SELF[name]; }, flip(on) { u.uFlip.value = on ? -1 : 1; }, set alpha(a) { u.uA.value = a; mesh.visible = a > 0.004; }, stand(x, foot, size, sx = 1, sy = 1, turn = 0) { place(mesh, x - (size * sx) / 2, foot - size * sy, size * sx, size * sy, turn); }, dispose() { mesh.material.dispose(); } };
}

/** The one at the tool line. She ducks behind it, and the next one pops up. */
export function createWorker({ pictures, light, still }) {
  const f = figure(pictures, light, 7), last = {}, own = pictures.get("chibi"); let worn = null; let now = 0, shown = null, next = null, t = 1, key = ""; f.alpha = 0;
  const kindOf = (c) => { const e = c.call; if (c.state === "ask") return "ask"; if (c.state === "bad") return "bad"; if (c.state === "off") return "off"; if (c.sum && c.state === "ok") return "ok"; if (e.skill) return "skill"; const n = e.name ?? ""; return /GREP|GLOB|SEARCH$|^LS|LSP/.test(n) && !/WEB/.test(n) ? "search" : /READ/.test(n) ? "read" : /EDIT|WRITE|PATCH/.test(n) ? "edit" : /BASH|SHELL|BACKGROUND|MONITOR/.test(n) ? "run" : /WEB/.test(n) ? "web" : /AGENT|TASK/.test(n) ? "agent" : "tool"; };
  return {
    mesh: f.mesh, get kind() { return key.split("|")[0]; },
    /** cell: from the text block, with x, foot and size in page pixels; null when no call is in sight. */
    /** as: the sheet of a visited subagent, null for the main one. */ update(dt, cell, as = null) {
      if (as !== worn) { worn = as; shown = null; key = ""; if (as) f.sheet(as); else f.unsheet(own); } now += dt; const kind = cell && kindOf(cell), mine = cell ? `${kind}|${cell.call.id}` : ""; if (mine !== key) { const same = key.split("|")[0] === kind && cell; key = mine; if (cell && !same) { const l = OF[kind], pick = l.length > 1 ? l.filter((n) => n !== last[kind]) : l; next = last[kind] = pick[Math.floor(Math.random() * pick.length)]; t = shown ? 0 : 0.5; } else if (!cell) { next = null; t = Math.min(t, 0); } }
      t = Math.min(1, t + dt / (still ? 0.01 : 0.36)); if (t >= 0.42 && shown !== next) { shown = next; if (shown) { if (worn) f.cell({ ask: "wait", bad: "bad", ok: "joy", off: "wait", read: "read", search: "search", web: "search", edit: "write", run: "run" }[kind] ?? "wait"); else f.show(shown); } } if (!shown || !cell) { f.alpha = 0; return; }
      const down = t < 0.42 ? 1 - t / 0.42 : back((t - 0.42) / 0.58), work = cell.state === "run" && !still ? now * 9 : 0, bob = work ? Math.abs(Math.sin(work)) * 0.05 : 0, lean = work ? Math.sin(work) * 0.05 : 0; f.alpha = clamp(down * 3); f.stand(cell.x, cell.foot - bob * cell.size, cell.size, 1 + (1 - down) * 0.15 + (work ? Math.cos(work * 2) * 0.012 : 0), Math.max(0.02, down) * (work ? 1 + Math.cos(work * 2) * 0.015 : 1), lean);
    }, dispose: f.dispose,
  };
}

/** The helpers: each has a costume and a name. They stand on the edge of the mist at both sides, never in front of her; pointed at, one says what it does. */
export function createCrew({ pictures, light, still, group, renderer }) {
  const list = new Map(), free = [...HELPERS]; let now = 0, order = 0, zones = [];
  // Her model is known (perhaps only after her first message): from then on she wears its clothes. The sheet is read when the first of them comes, and goes with the last.
  const dress = (o, m) => { const of = m.outfit ?? (m.model ? outfitOf(m.model) : ""); if (o.clawd || o.self || !DRESSED.includes(of) || o.asked === of) return; o.asked = of; pictures.bring(`chibi-${of}`, renderer).then((t) => { if (t && !o.gone) { o.self = of; o.f.sheet(t); o.pose = ""; } }, () => {}); };
  const leave = (o) => { o.gone = true; const of = o.asked; if (of && ![...list.values()].some((x) => x !== o && x.asked === of)) pictures.drop(`chibi-${of}`); };
  // The main one, while a subagent is visited: in the clothes she wears, with what she is at.
  const mainPose = (m) => (m.asleep ? "sleep" : m.bad ? "pout" : { read: "read", web: "phone", search: "search", edit: "write", run: "lever", agent: "clap", skill: "belt", tool: "parcel" }[m.kind] ?? (m.busy ? "belt" : "joy"));
  const poseOf = (o, m) => (o.hot && !o.out ? "hello" : o.out ? (o.ok === false ? "bad" : o.out < 0.42 ? "joy" : "run") : o.t < 1.4 ? "hello" : m.bad ? "bad" : { read: "read", web: "search", search: "search", edit: "write", run: "write" }[m.kind] ?? "wait");
  return {
    get size() { return list.size; }, /** Where one stands, and in which sheet when it is that of her model. */ placeOf(id) { return list.get(id)?.x ?? null; }, sheetOf(id) { const o = list.get(id); return o?.self ? o.f.mesh.material.uniforms.t.value : null; }, pick(x, y) { return zones.find(([a, b, w, h]) => x >= a && x <= a + w && y >= b && y <= b + h)?.[4] ?? null; },
    /** members: Map of id to { name, doing, clawd, model, kind, bad }; ends: how those who left have ended, id to ok. slots(n): where n of them stand, [x, foot, step] each. */
    update(dt, members, { slots, u, W, ratio, alpha, over, ends }) {
      now += dt; for (const [id, m] of members) if (!list.has(id)) { const f = m.clawd ? clawd(8) : figure(pictures, light, 8), look = m.clawd || m.main ? null : free.shift() ?? HELPERS[order % 8]; if (look) f.show(look); const tag = sheet(8.5); group.add(f.mesh, tag.mesh); list.set(id, { f, tag, look, clawd: m.clawd, main: m.main, hide: m.hidden ? 1 : 0, t: 0, x: null, y: 0, out: 0, n: order++ }); }
      for (const [id, o] of list) if (!members.has(id)) { if (!o.out) { o.ok = ends?.get(id); if (o.look && !o.self) o.f.show("parcel"); } o.out += dt / (still ? 0.01 : o.main || o.hide > 0.5 ? 0.25 : o.self ? 1.7 : 1); if (o.out >= 1) { leave(o); group.remove(o.f.mesh, o.tag.mesh); o.f.dispose(); o.tag.dispose(); if (o.look) free.push(o.look); list.delete(id); } }
      // The one who is visited stands in the picture, so she has no place here; she keeps her sheet. The main one has the first place.
      const stays = (o) => !o.hide && (!o.out || (o.self && o.out < 0.42 && !still)); zones = []; const all = [...list].sort((a, b) => !!b[1].main - !!a[1].main); for (const [id, o] of all) { const m = members.get(id); if (m && !m.hidden && o.hide) { o.hide = 0; o.t = 0; o.x = null; } else if (m?.hidden && !o.hide) o.hide = 0.001; if (o.hide) o.hide = Math.min(1, o.hide + dt / 0.22); } const spots = slots(all.filter(([, o]) => stays(o)).length); let i = 0;
      for (const [id, o] of all) {
        const m = members.get(id), hot = over === `crew ${id}`; o.t += dt; if (hot && !o.hot && !still) o.hop = 0; o.hot = hot; /* pointed at, she hops and looks at you */ if (o.main && m && !o.self) { const pose = mainPose(m); if (pose !== o.pose) { o.pose = pose; o.hop = 0; o.f.show(pose); } } if (m) dress(o, m); if (o.self) { const pose = poseOf(o, m ?? {}); if (pose !== o.pose) { if (o.pose) o.hop = 0; o.pose = pose; o.f.cell(pose); } } o.hop = Math.min(1, (o.hop ?? 1) + dt / 0.3); if (stays(o)) { const [x, y, step] = spots[i++]; o.step = step; if (o.x === null) { o.x = x; o.y = y; } o.x = damp(o.x, x, 7, dt); o.y = damp(o.y, y, 9, dt); }
        const come = ease(o.t / 0.7), side = o.x > W / 2 ? 1 : -1, hop = still ? 0 : Math.sin(Math.min(1, o.t / 0.7) * Math.PI) * 60 * u + Math.abs(Math.sin(now * 3.1 + o.n * 1.7)) * 3 * u, x = o.x + (still ? 0 : ((1 - come) * 170 + (o.self ? clamp((o.out - 0.42) / 0.58) ** 1.6 * 620 : o.out * o.out * 500)) * side * u), size = Math.min(112 * u, o.step * 0.95), fade = clamp(o.t * 5) * (1 - clamp((o.out - 0.6) * 3)) * alpha * (1 - o.hide); o.f.alpha = fade; if (o.x === null) { o.tag.alpha = 0; continue; } if (o.clawd) o.f.stand(x, o.y, size * 0.62, o.out ? "run" : "work", now + o.n); else if (o.self) { const run = o.out > 0.42 && o.ok !== false, k = still ? 0 : Math.sin(Math.PI * o.hop), step = run && !still ? Math.abs(Math.sin(now * 13)) : 0; o.f.flip(run && side < 0); /* one drawing runs: small steps and a lean do the rest */ o.f.stand(x, o.y - hop - step * 9 * u - k * 7 * u, size * 1.12, 1 + k * 0.05, 1 - k * 0.05 + step * 0.03, still ? 0 : run ? (0.07 - step * 0.10) * side : Math.sin(now * 2.2 + o.n) * 0.02); } else o.f.stand(x, o.y - hop - (still ? 0 : Math.sin(Math.PI * o.hop) * 9 * u), size, 1, 1, still ? 0 : Math.sin(now * 2.2 + o.n) * 0.025);
        if (m) { const name = cut(m.name, 14), more = m.news ? `${m.news} new` : ""; o.tag.size(Math.round(190 * u), Math.round(30 * u), ratio); o.tag.draw(`${name}|${hot}|${more}`, (g, w) => { if (!more) return letters(g, name, w / 2, 21 * u, 17 * u, { align: "center", color: hot ? "#ffdcb4" : "#fff", edge: 0.26 }); letters(g, name, w / 2 - 4 * u, 21 * u, 17 * u, { align: "right", color: hot ? "#ffdcb4" : "#fff", edge: 0.26 }); letters(g, more, w / 2 + 4 * u, 21 * u, 17 * u, { color: "#ffc48a", edge: 0.26 }); }); } o.tag.at(x - o.tag.w / 2, o.y + 1 * u); o.tag.alpha = o.out ? 0 : fade; if (m && !o.out && fade > 0.5) zones.push([x - o.step / 2, o.y - size, o.step, size + 30 * u, m.main ? { name: "back", over: `crew ${id}`, hint: `Back to ${m.name} (Esc)${m.news ? `. ${m.news} new` : ""}` } : { name: m.clawd ? "shells" : "visit", payload: { id, x: o.x }, over: `crew ${id}`, hint: `${m.name}: ${m.doing}${m.modelName ? ` (${m.modelName})` : ""}${m.clawd ? ". Click for its output, or to stop it" : ". Click to visit"}` }]);
      }
    }, dispose() { for (const o of list.values()) { o.gone = true; o.f.dispose(); o.tag.dispose(); } },
  };
}

/** Clawd, always from the block drawing. stand(x, foot, width, state, t) */
export function clawd(order) {
  const s = sheet(order); s.size(150, 130, 2); let step = -1;
  return { mesh: s.mesh, set alpha(a) { s.alpha = a; }, stand(x, foot, wide, state, t) {
    const n = Math.floor(t * 24); if (n !== step || !s.w) { step = n; const list = pose(state, t); s.draw(JSON.stringify(list), (g) => { g.translate(150 / 2 - 4.5 * 9, 122); g.fillStyle = "#fffdf8"; for (const [a, b, c, d, col] of list) if (col !== "#000") g.fillRect(a * 9 - 4, b * 9 - 4, c * 9 + 8, d * 9 + 8); for (const [a, b, c, d, col] of list) { g.fillStyle = col; g.fillRect(a * 9, b * 9, c * 9, d * 9); } }); }
    const k = wide / 150; place(s.mesh, x - wide / 2, foot - 122 * k, wide, 130 * k); }, dispose: s.dispose };
}
