// What the kitchen does with the agent's events. Every running call has an arm of its own, up to three, so what goes on at the same time is seen at the same time.
//   const work = createWork({ stage })   start(e) done(e, ok) progress(e) bake(e) baked(e, ok) join(e) part(e) tell(e) sync(minions) order(minions) leaving(id) halt() clear() update(dt, state, { waiting, calm, rest })
import * as THREE from "three";
import { SHOW } from "./chef.js";
import { createFigure } from "./figure.js";
import { HELPERS } from "./helpers.js";
import { EYE, helper } from "./places.js";
import { clamp, damp, V } from "./stage.js";
import { knife, onion, pan } from "./tools.js";

export const stationOf = (e) => (e.kind === "edit" ? "board" : e.kind === "read" ? "jar" : /^(Bash|PowerShell)$/.test(e.name ?? "") || e.kind === "bash" || e.kind === "run" ? "pan" : e.type === "scry" || e.kind === "web" || /^(Grep|Glob|LS|LSP)$/.test(e.name ?? "") ? "jar" : "spoon");
const LEAST = 0.9, CALM = 1.0;
const HIGH = 0.152, GROW = 0.28, STAY = 1.7; // a helper: its height in parts of the heart, how long it takes to come up, and how long it shows how its work went
export function createWork({ stage }) {
  const { scene, chef, spots, TOP } = stage, P = V(...spots.pan), C = V(...spots.chop), jobs = new Map(), crew = new Map(), add = (o) => (scene.add(o), o), skillet = pan(-0.42), blade = add(knife()), cut = onion(), team = Object.values(HELPERS).map((poses, i) => ({ i, poses, f: null, set: false })); let now = 0, halt = 0, ask = 0, chop = 0.35, shown = "rest", since = 0, fewer = 0, glad = 0, idle = 0;
  scene.add(skillet.group, cut.group); skillet.group.position.copy(P); cut.group.position.copy(C).add(V(-0.045, 0.001, 0)); cut.group.scale.setScalar(1.15); stage.blob(P.x, P.z, 0.17, 0.15, 0.55);
  const first = (state) => (SHOW[state] ?? SHOW.rest).find((n) => chef.has(n));
  blade.position.set(C.x + 0.075, C.y + 0.004, C.z - 0.02); blade.rotation.set(Math.PI / 2, 0, 0.12);
  // A helper is made when it is needed first, and kept: the next subagent of that colour finds it ready. Its shadow lies on the worktop under it.
  const floor = 0.802, depth = -TOP / ((floor + 0.014 - EYE.v) * EYE.tall), wake = (h) => { if (h.f) return h.f; const poses = Object.fromEntries(Object.entries(h.poses).map(([n, p]) => [n, { ...p }])); h.f = createFigure({ poses, u: 0.5, v: floor, high: HIGH, depth, top: TOP, foot: [0.5, (poses.rest.y + poses.rest.h) / poses.rest.H - 0.016], order: 20, seed: h.i + 2, stand: true }); h.spot = stage.blob(0, 0, 0.135, 0.052, 1.1); scene.add(h.f.mesh); h.f.show(false); stage.dress(poses).then(() => { h.f.ready(); h.set = true; }); return h.f; };
  const free = (m) => { crew.delete(m.id); m.h.f.show(false); m.h.spot.visible = false; seat(); }, seat = () => { const n = Math.min(6, crew.size); [...crew.values()].forEach((m, i) => { m.to = helper(Math.min(i, 5), n).u; m.u ??= m.to; }); };
  const work = {
    jobs, crew,
    start(e) { if (e.kind === "skill" || e.kind === "agent" || e.done || e.replay) return; if (e.by) { const m = crew.get(e.by); if (m) m.rush = now + 1.5; return; } jobs.set(e.id, { id: e.id, station: stationOf(e), born: now, k: 0 }); }, done(e, ok = true) { const j = jobs.get(e.id); if (j) { j.over = now; j.ok = ok; } }, progress(e) { const m = /(\d+)\s*(?:of|\/)\s*(\d+)/.exec(e.line ?? ""), j = jobs.get(e.id); if (j && m && +m[2]) j.k = clamp(m[1] / m[2]); },
    bake() {}, baked() {}, tell(e) { const m = crew.get(e.id); if (m) m.rush = now + 1.2; },
    join(e) { const old = crew.get(e.id); if (old) { if (old.over === undefined) return; free(old); } if (crew.size >= 6) return; const h = team.find((x) => ![...crew.values()].some((m) => m.h === x)); wake(h).pose("rest", true); h.spot.visible = true; crew.set(e.id, { id: e.id, h, name: e.name, k: 0, rush: 0, born: now }); seat(); },
    /** Its work is over: it shows for a moment how it went, then it goes. One that was stopped just goes. */
    part(e) { const m = crew.get(e.id); if (m && m.over === undefined) { m.over = now; m.ok = e.ok; m.name ??= e.name; m.shows = !/^stopped\b/i.test(e.result ?? "") && (e.ok !== undefined || !!e.result); } }, sync(minions) { for (const m of crew.values()) if (!minions.has(m.id) && m.over === undefined) m.over = now; for (const [id, x] of minions) work.join({ id, name: x?.name }); },
    /** The ids in the order of their places, with those that are just leaving; `leaving(id)` is { name, doing } for these. */
    order(minions) { return [...crew.keys(), ...[...minions.keys()].filter((id) => !crew.has(id))]; }, leaving(id) { const m = crew.get(id); return m?.over === undefined ? null : { name: m.name ?? "Subagent", doing: m.shows ? (m.ok === false ? "failed" : "done") : "stopped" }; },
    halt() { halt = 1.2; for (const j of jobs.values()) j.over ??= now; }, cheer() { glad = 1.6; }, clear() { jobs.clear(); for (const m of [...crew.values()]) free(m); },
    update(dt, s, { waiting = false, calm = 1, rest = 0, typing = false } = {}) {
      now += dt; halt = Math.max(0, halt - dt); for (const [id, j] of jobs) if (j.over !== undefined && now - Math.max(j.over, j.born + LEAST) > 0.25) jobs.delete(id); stage.people = crew.size; ask = damp(ask, waiting ? 1 : 0, 5, dt); const pace = waiting ? 0 : 0.6 + 0.4 * calm;
      // ---- the pose: what is most important now. One more arm at once, one arm less only after a moment, so that quick calls do not make it fidget
      const calls = Math.min(3, jobs.size), thinking = !!s.thinking || (s.rate > 0 && !jobs.size), state = waiting ? "ask" : halt ? "error" : rest ? "compact" : calls ? calls : glad > 0 ? "done" : thinking || s.working ? "think" : typing ? "listen" : idle > 240 ? "asleep" : "rest"; glad = Math.max(0, glad - dt); idle = s.working || waiting || typing ? 0 : idle + dt; since += dt;
      if (state === shown) fewer = 0; else { const less = typeof shown === "number" && (typeof state === "number" ? state < shown : state !== "ask" && state !== "error"); fewer += dt; if (!less || fewer > CALM) { shown = state; since = fewer = 0; } } chef.pose(first(shown)); const pose = chef.name, works = !waiting && calls > 0, f = stage.fires; f.busy = damp(f.busy, works ? 1 : 0, 6, dt);
      chef.look(waiting || calls ? 0 : typing ? -0.9 : thinking ? 0.5 : 0, waiting || calls ? 0 : typing ? 0.9 : thinking ? -0.5 : 0);
      // ---- the pan stays on its burner; what lies on the board gets shorter while the knife is at work, and then there is a new onion
      skillet.group.position.set(P.x, P.y, P.z); { const s = chef.spoon; skillet.update(dt, f.busy * pace, s.on > 0.01 ? { on: s.on, x: 0.012 + s.x * 0.026, z: s.y * 0.030 } : null); } f.pan = damp(f.pan, works ? 1 : waiting ? 0.5 : 0.22, 4, dt); const knifes = pose === "two" || pose === "three"; if (knifes && works) { chop += dt * 0.055 * pace; if (chop > 1.12) chop = 0.12; } cut.set(chop); blade.visible = !knifes && pose !== "ask";
      // ---- the helpers: up from the worktop, at work, still while an answer is waited for; the one that asks stays in the light and looks at you
      if (s.minions.size > crew.size && crew.size < 6) for (const [id, x] of s.minions) if (!crew.has(id)) work.join({ id, name: x.name });
      for (const m of [...crew.values()]) { const { h } = m, { f, set, spot } = h; if (!set) continue; const asks = waiting && s.gate?.by === m.id, off = m.over !== undefined, stay = m.shows ? STAY : 0, leaves = off && now - m.over > stay; m.k = clamp(m.k + (leaves ? -dt / 0.2 : dt / GROW)); if (leaves && m.k <= 0) { free(m); continue; }
        m.u = stage.still ? m.to : damp(m.u, m.to, 6, dt); const x = m.k - 1, grown = stage.still ? 1 : leaves ? 1 - x * x : 1 + 2.4 * x * x * x + 1.4 * x * x; f.place(m.u, floor, HIGH * Math.max(0.02, grown)); f.show(true); f.shade.visible = false; m.dim = damp(m.dim ?? 1, waiting && !asks ? 0.42 : 1, 6, dt);
        if (m.k >= 1 || off) f.pose(off && m.shows ? (m.ok === false ? "error" : "done") : (m.lag = clamp((m.lag ?? 0) + (waiting ? dt : -dt), 0, 0.35)) > 0.05 * h.i + 0.03 ? "rest" : "busy"); f.look(0, 0); f.update(dt * (now < m.rush ? 1.35 : 1), { light: m.dim * stage.share.warm.value / 1.05, calm: 0.5, busy: off || waiting ? 0 : 1, still: stage.still });
        const d = -TOP / ((floor + 0.001 - EYE.v) * EYE.tall); spot.position.x = (m.u - 0.5) * EYE.wide * d; spot.position.z = -d; spot.scale.set(0.135 * grown, 1, 0.052 * grown); }
    },
  };
  return work;
}
