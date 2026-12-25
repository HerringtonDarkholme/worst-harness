// What the agent does, shown on the tree. Every call finds its file's leaves; when it is over, they show how it went.
//   work.start(e), progress(e), done(e, ok)     calls         work.focus    where to look now, {at, power} or null
//   work.tick(...)                              every frame   work.goal(), commit(), push(), rest...
import * as THREE from "three";
import { hashOf } from "../../engine/weave.js";
import { shape, thing, V } from "./clay.js";
import { damp, ease, swayAt, U } from "./light.js";
const base = (t = "") => t.split("/").pop(), PATH = /(?:^|[\s"'`(])((?:[\w@.-]+\/)*[\w@.-]+\.[a-z]{1,5})(?=$|[\s"'`),:])/i, FAIL = /\bfail|\bbroke|error/i;
export const passed = (text = "") => { const m = /(\d+) of (\d+)[^,.]*passed/.exec(text) ?? /(\d+) passed \((\d+)\)/.exec(text); return m ? m[1] === m[2] : /passed|\bok\b/i.test(text) && !/[1-9]\d* failed/.test(text); };

export function createWork({ scene, tree, leaves, wood, life, drift, garden, play, signs, project, say, still }) {
  const jobs = new Map(), marks = [], fruits = [], mat = thing(), tmp = V(), tmp2 = V(), timers = []; let now = 0, goalAt = null, bloom = 0, bloomTo = 0, breath = null, look = null, sap = 0; const later = (s, fn) => timers.push([now + s, fn]);
  const spotOf = (k, out = V()) => swayAt(tree.twigs[k].at, out), group = (name) => { const list = tree.all(name); return list.length > 9 ? list.slice(0, 9) : list; }, glow = (list, change, fast) => { for (const k of list) leaves.set(k, change, fast); };
  // the branch a snail can use: near the file it is about, thick enough, not too steep
  const trails = play.ways.filter((w) => !w.climb && w.len > 1.1 && w.pts[0].z > -1.2 && Math.abs(w.pts.at(-1).y - w.pts[0].y) < Math.abs(w.pts.at(-1).x - w.pts[0].x) * 0.9), trail = (seed) => (trails.length ? trails : play.ways)[hashOf(seed) % Math.max(1, trails.length || play.ways.length)].pts;
  const label = (job, text, bold) => { if (!job.tag) { job.tag = signs.tag(12); } job.text = text; job.bold = bold; }, shed = (job) => { job.tag?.drop(); job.tag = null; };
  const wind = (from = -7, y = 6) => { breath = { r: 0.1, x: from, y }; }, tests = () => { const f = tree.files.findIndex((n) => /test|spec/.test(n)); return f; };
  const hitList = (q, n) => { const out = new Set(); for (let i = 0; i < n * 3 && out.size < n; i++) out.add(hashOf(q, i) % tree.twigs.length); return [...out]; };
  const api = {
    jobs, spotOf, get focus() { return look; }, get goalSet() { return goalAt; }, trails,
    start(e) {
      const kind = e.type === "scry" ? "web" : e.kind, text = e.detail ?? e.query ?? "", id = e.id ?? `x${now}`; if (e.replay) return; const mcp = /^mcp__(.+?)__(.+)$/.exec(e.name ?? ""), job = { id, kind, text, name: e.name, t: 0, by: e.by }; jobs.set(id, job); const file = PATH.exec(` ${text} `)?.[1];
      if (mcp) { job.kind = "mcp"; life.visit(mcp[1].replace(/^claude_ai_|^plugin_[^_]+_/, ""), id); job.at = life.feeder; }
      else if (kind === "read" && /grep|glob|search|find/i.test(e.name ?? "")) { job.kind = "search"; wind(); say("search"); job.hits = hitList(text, 12); job.hits.forEach((k, i) => later(0.35 + tree.twigs[k].at.x * 0.1 + 0.5 + i * 0.02, () => { if (jobs.get(id) === job || job.over) leaves.set(k, { glow: 0.95, turn: 1 }, 7); })); }
      else if ((kind === "read" || kind === "edit") && text) { job.list = group(file ?? text); job.at = tree.twigs[job.list[0]].at; glow(job.list, { glow: kind === "read" ? 0.9 : 0.7, turn: 1, tone: 0 }, 6); label(job, base(file ?? text), kind === "read" ? "Read" : e.name === "Write" ? "Write" : "Edit"); if (e.by) life.send(e.by, job.at); }
      else if (kind === "web") { job.at = life.birds[0].perch ?? life.feeder; life.away(V(life.feeder.x - 1.3, life.feeder.y - 0.1, life.feeder.z + 0.3)); }
      else if (kind === "skill") garden.shear(true);
      else if (kind === "run") { const free = life.snails[0].on && !life.snails[0].end ? 1 : 0, way = trail(text); job.slot = free; job.test = /\btest|vitest|jest|pytest|check/i.test(text); job.at = V(way[Math.min(2, way.length - 1)].x, way[Math.min(2, way.length - 1)].y, way[Math.min(2, way.length - 1)].z); life.crawl(free, way, text, "$"); }
    },
    progress(e) { const j = jobs.get(e.id); if (!j) return; if (e.line && FAIL.test(e.line) && /[1-9]\d* failed/.test(e.line)) this.bug(); },
    done(e, ok = true) {
      const job = jobs.get(e.id); if (!job) return; job.over = now; const note = `${e.note ?? ""} ${e.out ?? ""} ${e.detail ?? ""}`;
      if (job.kind === "mcp") life.left(job.id); if (job.kind === "web") life.back(ok ? clipped(e.note) || "found" : "nothing"); if (job.kind === "skill") later(1.5, () => garden.shear(false)); if (job.hits) later(2.4, () => glow(job.hits, { glow: 0, turn: 0 }, 2.5));
      if (job.list && job.kind === "read") { if (!ok) this.wilt(job.list); else later(1.4, () => glow(job.list, { glow: 0, turn: 0 }, 3)); }
      if (job.kind === "edit") { if (!ok) this.wilt(job.list ?? []); else if (e.type === "diff") this.cut(job.list ?? group(e.file), e, job); else later(1, () => glow(job.list ?? [], { glow: 0, turn: 0 }, 3)); if (!ok && job.tag) job.back = "rgba(140,40,26,.94)"; }
      if (job.slot !== undefined) { const good = ok && (!job.test || passed(note)); life.crawled(job.slot, good); if (job.test) this.tested(good); if (ok && /git (commit|cherry-pick|merge)/.test(job.text)) this.commit(/cherry-pick/.test(job.text)); if (ok && /git push/.test(job.text)) this.push(); if (ok && /git stash/.test(job.text)) for (let i = 0; i < 9; i++) drift.glint(tmp.copy(life.hole).add(tmp2.set(0, 0, 0.2)), "#ffd98a", { vx: (Math.random() - 0.5), vy: Math.random() }); if (ok && /git (checkout -b|switch -c|branch|worktree add) /.test(job.text)) this.sprout(job.text); }
      job.leave = now + (job.kind === "edit" ? 3.2 : 1.5);
    },
    wilt(list) { glow(list, { wilt: 1, glow: 0.25, tone: -1, turn: 0 }, 3); for (const k of list) if (Math.random() < 0.8) drift.leaf(spotOf(k, tmp), "#8a5a2a"); later(6, () => glow(list, { wilt: 0, glow: 0, tone: 0 }, 1.2)); },
    /** An edit: the old leaves are cut off and fall, red; fresh ones grow, green. */ cut(list, { added = 1, removed = 0 }, job) { const n = Math.min(34, 5 + removed * 3), plus = added >= removed ? 1 : -1; glow(list, { cut: removed || !added ? 0.92 : 0.35, glow: 0.5, tone: removed ? -1 : 0, turn: 1 }, 13); const p = spotOf(list[0], V()); for (let i = 0; i < n; i++) drift.leaf(tmp.set(p.x + (Math.random() - 0.5) * 0.9, p.y + (Math.random() - 0.5) * 0.7, p.z + 0.2 + Math.random() * 0.5), i % 3 ? "#c4522a" : "#7a9a3a", { vx: (Math.random() - 0.5) * 1.2, vy: 0.3 - Math.random() }); if (job?.tag || job) job && label(job, job.text2 ?? base(job.text), `+${added} -${removed}`); later(0.5, () => { glow(list, { cut: 0, tone: plus, glow: 0.85 }, 3.2); play.gift(p); for (let i = 0; i < 12; i++) drift.glint(tmp.set(p.x + (Math.random() - 0.5) * 0.8, p.y + (Math.random() - 0.5) * 0.7, p.z + 0.4), "#b6f07a", { vy: 0.5, life: 1.1 }); }); later(4.6, () => glow(list, { glow: 0, tone: 0, turn: 0 }, 1.6)); },
    bug() { if (life.bugged) return; const list = group("test/checkout.test.ts"); life.bug(tree.twigs[list[0]].at); glow(list, { wilt: 0.8 }, 2); }, tested(good) { const list = group("test/checkout.test.ts"); if (good) { glow(list, { wilt: 0, bloom: 1, turn: 0.6 }, 2.2); if (life.bugged) { life.free(); say("chirp"); } later(14, () => glow(list, { bloom: 0, turn: 0 }, 1)); } else { this.bug(); glow(list, { wilt: 1, bloom: 0 }, 2.5); } },
    sprout(text) { const at = tree.trunk.pts[6]; for (let i = 0; i < 26; i++) drift.glint(tmp.set(at.x + 0.5 + Math.random() * 0.3, at.y + i * 0.03, at.z + 0.6), "#b6f07a", { vy: 0.6, life: 1.6 }); void text; },
    commit(cherry) { const k = tree.of(`${cherry ? "c" : "f"}${fruits.length}.ts`), front = tree.twigs.reduce((best, t, i) => (t.at.z > 2 && t.at.y < 5.2 && t.at.x > -3.6 && t.at.x < 3.6 && (hashOf(i, fruits.length, k) % 1000) / 1000 > (best?.[1] ?? -1) ? [t.at, (hashOf(i, fruits.length, k) % 1000) / 1000] : best), null)?.[0] ?? tree.twigs[k].at, m = shape().ball(cherry ? 0.06 : 0.1, cherry ? "#8a0f18" : "#b3281c", [0, 0, 0], [1, 0.92, 1], 0).can(0.007, 0.007, 0.08, "#4a3a2b", [0, 0.11, 0]).mesh(mat); scene.add(m); fruits.push({ m, at: front, t: 0, go: 0 }); if (fruits.length > 6) { const f = fruits.shift(); scene.remove(f.m); f.m.geometry.dispose(); } look = { at: front, power: 0.6, until: now + 2.5 }; },
    push() { for (const f of fruits) if (!f.go) f.go = 0.001 + fruits.indexOf(f) * -0.15 + 0.001; }, goal(on) { goalAt = on ? now : null; }, party() { bloomTo = 1; later(13, () => { bloomTo = 0; }); }, bloomNow() { bloomTo = 1; },
    clear() { for (const j of jobs.values()) shed(j); jobs.clear(); timers.length = 0; leaves.clear(); life.clear(); for (const f of fruits) { scene.remove(f.m); f.m.geometry.dispose(); } fruits.length = 0; bloom = bloomTo = 0; goalAt = look = null; garden.empty(); garden.shear(false); },
    halt(keep = []) { for (const j of [...jobs.values()]) if (!keep.includes(j.id)) { if (j.list) glow(j.list, { glow: 0, turn: 0, tone: 0, cut: 0 }, 4); if (j.hits) glow(j.hits, { glow: 0, turn: 0 }, 4); if (j.slot !== undefined) life.crawled(j.slot, false); if (j.kind === "mcp") life.left(j.id); shed(j); jobs.delete(j.id); } garden.shear(false); },
    update(dt, s, { left, tags, rest }) {
      now += dt; for (let i = timers.length - 1; i >= 0; i--) if (timers[i][0] <= now) timers.splice(i, 1)[0][1](); const H = signs.size[1], high = Math.min(1.7, Math.max(0.7, H / 1080)) * 31;
      bloom = damp(bloom, bloomTo, bloomTo ? 0.9 : 0.5, dt); if (bloom < 0.004) bloom = 0; leaves.uniforms.uBloom.value = bloom; if (bloom > 0.5 && bloomTo && Math.random() < dt * 14) drift.petal(tmp.set(-4.5 + Math.random() * 10, 4 + Math.random() * 6, 2 + Math.random() * 3));
      if (breath) { breath.r += dt * 9; U.uBreath.value.set(breath.x, breath.y, 0, breath.r); if (breath.r > 17) { breath = null; U.uBreath.value.w = 0; } } U.uThink.value = damp(U.uThink.value, s.thinking ? 1 : 0, 2, dt); sap = damp(sap, s.rate > 0 ? 0.35 + Math.min(1, s.rate / 150) * 0.65 : 0, 2, dt); wood.uniforms.uSap.value = sap; wood.uniforms.uSapN.value += dt * (0.05 + s.rate / 420);
      let newest = null; for (const j of [...jobs.values()]) { j.t += dt; if (j.leave && now > j.leave) { shed(j); jobs.delete(j.id); continue; } if (j.at && !j.by && !j.over) newest = j; else if (j.at && j.kind === "edit" && j.over) newest ??= j; if (j.tag && j.list) { const p = project(spotOf(j.list[0], tmp)); if (tags) j.tag.say(j.text2 ?? base(j.text), { bold: j.bold, size: 50, back: j.back }).at(p.x, p.y - high * 1.9, high, left); else j.tag.show(false); } }
      if (newest) look = { at: newest.at, power: 1, until: now + 0.8 }; else if (look && now > look.until) look = null;
      for (const f of [...fruits]) { f.t += dt; const p = swayAt(f.at, tmp); p.y -= 0.12; p.z += 0.42; if (f.go) { f.go += dt; const u = Math.min(1, Math.max(0, f.go / 1.4)), to = garden.basket.getWorldPosition(tmp2); to.y += 0.2; f.m.position.lerpVectors(p, to, ease(u)); f.m.position.y += Math.sin(u * Math.PI) * 1.6; if (u >= 1) { garden.fruit(); say("ship"); scene.remove(f.m); f.m.geometry.dispose(); fruits.splice(fruits.indexOf(f), 1); } } else { f.m.position.copy(p); f.m.scale.setScalar(ease(Math.min(1, f.t / 1.4)) * 1.5); } }
      void rest; void still;
    },
    dispose() { this.clear(); mat.dispose(); },
  };
  const clipped = (t = "") => (t.length > 34 ? `${t.slice(0, 33)}…` : t);
  return api;
}
