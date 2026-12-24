// What the kitchen does with the agent's events. Three arms reach in, each with its tool, and a kind of tool call has its arm:
//   board  the knife: edits        jar  the lid: what is read or looked up        pan  the spoon: commands, and everything else        pot  the ladle: compaction. It takes the place of the spoon
// The bunch of chives gets shorter with each cut and the pile grows. When it is used up a fourth arm takes the pile away and comes back with a new bunch.
// The things say how it stands: a pan cooks for each subagent, a bowl is filled for each finished task, steam comes from the covered pot while a command runs in the background, the fires burn while the agent works.
//   const work = createWork({ stage, say, still })   start(e) done(e, ok) join(e) part(e) order leaving(id) halt() clear()   update(dt, state, more) gives what stage.update() wants
import { createGuest } from "./guest.js";
import { clamp, damp } from "./words.js";

export const stationOf = (e) => (e.kind === "edit" || /^(Edit|MultiEdit|Write|NotebookEdit)$/.test(e.name ?? "") ? "board" : e.kind === "read" || e.kind === "web" || e.type === "scry" || /^(Read|NotebookRead|Grep|Glob|LS|LSP|ToolSearch|WebFetch|WebSearch)$/.test(e.name ?? "") ? "jar" : "pan");
const LEAST = 1.1, STAY = 1.6, HOT = 1.4; // seconds: a call is at work at least so long; how long a pan shows how its subagent's work went; how long the fire burns on
const CUTS = 22, FETCH = { grab: 1.05, off: 2.15, back: 2.5, lay: 3.6, gone: 4.7 }; // cuts in one bunch; the new bunch, in seconds: the arm is at the pile, away with it, comes again, lays the bunch down, is gone
const smooth = (x) => { const k = clamp(x); return k * k * (3 - 2 * k); };

export function createWork({ stage, say, still }) {
  const guest = createGuest({ say, still }), jobs = new Map(), crew = new Map(), k = { board: 0, jar: 0, pan: 0, wait: 0, rest: 0, fire: 0, think: 0 }, boil = [0, 0, 0, 0], steam = [0, 0, 0, 0], lamps = [0, 0, 0]; let now = 0, hot = 0, cut = 0, sliced = 0, gone_ = 0, heap = 0, away = 0, trip = 0, last = 0, stirred = 0, turned = 0, scoop = 0, shake = 0, hush = 0, level = null, sinks = false;
  const free = (id) => crew.delete(id), of = (at) => [...jobs.values()].some((j) => j.at === at);
  const arms = (L) => {
    const { P } = L, z = P.K, A = stage.arms, W = L.W / L.k, left = -L.x0 / L.k, top = -L.y0 / L.k, right = left + W, F = P.LABELS, t = still ? 0 : now, quiet = still ? 0 : 1 - k.wait * 0.8; // z: how small everything round the paper is
    const jolt = shake * Math.sin(now * 46) * 0.035;
    const [bx, by, tx, ty] = F.bunch, whole = Math.hypot(tx - bx, ty - by), ax = (tx - bx) / whole, ay = (ty - by) / whole, off_ = gone_ * whole * 1.16; // from its cut end to its tips
    { // ---- the knife: it goes up and down at the end of the bunch and follows it a little; the bunch comes to meet it
      const w = smooth(k.board) * (1 - away), up = Math.max(0, Math.sin(cut * Math.PI * 2)) ** 0.8 * w, raise = up * 40 + w * 3 + k.wait * 26 * w + away * 40, x = bx + ax * off_ * 0.45 - 34 * z - away * 74 * z, y = by + ay * off_ * 0.45 + 24 * z + away * 66 * z, edge = [left, y + (x - left) * 0.5 + Math.sin(t * 0.23) * 10 * quiet];
      A.chop.lay({ at: [x, y], scale: z, turn: -0.12 + 0.025 * Math.sin(t * 0.31) * quiet - up * 0.11 + away * 0.16 + jolt, lift: (9 + raise) * z, edge, out: [-1, 0.42], wave: 0.10 * quiet, beat: t * 0.42 }); stage.board({ cut: off_, slide: off_ * 0.55, there: trip > 0 && trip < FETCH.lay ? 0 : 1, heap: trip > FETCH.grab ? 0 : heap }); }
    const calls = guest.pose, [gx, gy] = stage.berrySpot(guest.at), far = left - 260 * z - gx; stage.berry(calls?.berry, gx, gy, far * (1 - (calls?.berry.near ?? 1)), 40 * z * (1 - (calls?.berry.near ?? 1))); A.take.show(trip > 0 || !!calls?.arm); if (trip > 0) { // ---- the fourth arm: takes the pile, brings a bunch
      const T = trip, c = FETCH, out_ = left - 300 * z, home = T < c.back ? F.pile : [(bx + tx) / 2, (by + ty) / 2], near = T < c.back ? smooth(T / c.grab / 0.9) - smooth((T - c.grab - 0.15) / (c.off - c.grab - 0.15)) : smooth((T - c.back) / (c.lay - c.back)) - smooth((T - c.lay - 0.2) / (c.gone - c.lay - 0.2)), x = out_ + (home[0] - out_) * near, y = home[1] - 60 * z * (1 - near), lift = (6 + 70 * Math.sin(Math.PI * near) + 20 * (1 - near)) * z, load = T > c.grab && T < c.off ? "p" : T > c.back && T < c.lay ? "b" : null;
      A.take.lay({ at: [x, y], scale: z, turn: -0.06 + 0.16 * (1 - near), lift, edge: [left, y - 30 * z + (x - left) * 0.12], out: [-1, 0.1], wave: 0.05, beat: t }); stage.carry(load, x - home[0], y - home[1], lift); } else stage.carry(null);
    if (calls?.arm && !trip) { // ---- or it comes by for something else (guest.js)
      const { near, lift } = calls.arm, x = gx - 40 * z + far * (1 - near), y = gy - 74 * z + 40 * z * (1 - near); A.take.lay({ at: [x, y], scale: z, turn: -0.02 + 0.14 * (1 - near), lift: lift * z + 4 * z, edge: [left, y + 34 * z + (x - left) * 0.10], out: [-1, 0.16], wave: 0.05 * quiet, beat: t }); }
    { // ---- the lid of the jar: it leans on the glass, and is lifted away while something is read
      const w = smooth(k.jar), [jx, jy, jr] = P.JAR, x = jx - (24 + 104 * w) * z, y = jy - jr * 0.9 - 62 * w * z, edge = [x + (74 + 60 * w) * z, top]; A.jar.lay({ at: [x, y], turn: -0.12 - 0.36 * w + 0.03 * Math.sin(t * 0.37 + 2) * quiet + 0.03 * Math.sin(t * 1.7) * w * quiet, lift: (8 + 66 * w + 5 * Math.sin(t * 1.3) * w * quiet) * z, scale: z * (1 + 0.05 * w), edge, out: [0.22, -1], wave: 0.12 * quiet, beat: t * 0.36 + 1 }); }
    const out = smooth(k.rest * 2), inn = smooth(k.rest * 2 - 1);
    { // ---- the spoon in the small pan
      const w = Math.max(smooth(k.pan), k.think * 0.5), a = stirred, [x0, y0, rx, ry] = F.soup, x = x0 + Math.cos(a) * rx * 0.27 * (0.35 + 0.65 * w) + (right - x0 + 300 * z) * out, y = y0 + 8 + Math.sin(a) * ry * 0.25 * (0.35 + 0.65 * w) - 30 * out, edge = [right, y0 + 0.55 * (right - x0) + Math.sin(t * 0.27 + 4) * 8 * quiet]; A.stir.show(out < 0.99);
      A.stir.lay({ at: [x, y], scale: z, turn: 0.30 + 0.07 * Math.cos(a + 0.6) * w + jolt, lift: (8 + 80 * out * (1 - out) * 4) * z, under: 1 - smooth(out * 5), edge, out: [1, 0.5], wave: 0.10 * quiet, beat: t * 0.4 + 3 }); }
    A.ladle.show(inn > 0.01); if (inn > 0.01) { // ---- the ladle in the stock pot: down into it, up with what is too much, aside, back
      const c = scoop % 1, down = smooth(c / 0.22) - smooth((c - 0.38) / 0.2), aside = smooth((c - 0.52) / 0.2) - smooth((c - 0.8) / 0.2), [x0, y0, rx, ry] = stage.uniforms.food.value[0].toArray(), x = x0 + 10 + aside * rx * 0.42 + (right - x0 + 300 * z) * (1 - inn), y = y0 + 4 - ry * 0.20 * aside, edge = [right, y0 + 0.8 * (right - x0)];
      A.ladle.lay({ at: [x, y], scale: z, turn: 0.62 + 0.06 * Math.sin(c * 6.28), lift: (14 + 58 * (1 - down) * inn) * z, under: down * inn, edge, out: [1, 0.7], wave: 0.08 * quiet, beat: t * 0.5 }); }
  };
  const work = {
    jobs, crew, guest, /** which arm lies at this point of the picture */ arm(x, y) { return Object.keys(stage.arms).find((n) => stage.arms[n].skin.visible && !(n === "take" && guest.busy) && stage.arms[n].hit(x, y)) ?? null; },
    start(e) { if (e.kind === "skill" || e.kind === "agent" || e.done || e.replay || e.by) return; jobs.set(e.id, { at: stationOf(e), born: now }); hush = 0; }, done(e, ok = true) { const j = jobs.get(e.id); if (j) { j.over ??= now; if (!ok) shake = 1; } },
    join(e) { const m = crew.get(e.id); if (m && m.over === undefined) return; crew.set(e.id, { id: e.id, name: e.name }); }, part(e) { const m = crew.get(e.id); if (m && m.over === undefined) { m.over = now; m.name ??= e.name; } }, halt() { for (const j of jobs.values()) j.over ??= now - LEAST; hot = 0; }, clear() { jobs.clear(); crew.clear(); level = null; sinks = false; },
    /** The subagents in the order of their pans, also those that have just finished. */ get order() { return [...crew.keys()]; }, leaving(id) { const m = crew.get(id); return m?.over === undefined ? null : { name: m.name ?? "Subagent", doing: "done" }; },
    update(dt, s, { waiting = false, rest = null, used = null, glow = { allow: 0, deny: 0 }, knob = 0.5, dawn = false } = {}) {
      now += dt; shake = Math.max(0, shake - dt / 0.45); const lost = s.connection === "lost" || s.connection === "ended", busy = !lost && (s.working || s.resting || s.minions.size > 0), q = still ? 99 : 1, to = (n, on, up = 4.5, down = 3) => { k[n] = clamp(k[n] + (on ? dt / (1 / up) : -dt / (1 / down)) * q); };
      for (const [id, j] of jobs) if (j.over !== undefined && now - Math.max(j.over, j.born + LEAST) > 0) jobs.delete(id); for (const [id, m] of crew) if (m.over !== undefined ? now - m.over > STAY : !s.minions.has(id)) { if (m.over === undefined) m.over = now; else free(id); } for (const [id, m] of s.minions) if (!crew.has(id)) work.join({ id, name: m.name });
      to("board", of("board"), 3.4, 1.8); to("jar", of("jar"), 2.6, 1.5); to("pan", of("pan"), 2.6, 1.2); to("wait", waiting, 5, 4); const aim_ = rest !== null ? (used ?? 1) * (1 - 0.45 * rest) : used ?? 0.2; // while it compacts nobody knows yet how much stays: the pot sinks a little; when the new number is there it sinks on to it, and stays
      if (level === null || (used === null && rest === null)) level = aim_; else { const gap = aim_ - level; level = still ? aim_ : level + clamp(gap * 1.6, sinks ? -0.12 : -0.5, 0.2) * dt * (Math.abs(gap) < 0.004 ? 99 : 1); if (Math.abs(gap) < 0.004) level = aim_; } sinks = rest !== null || (sinks && level - aim_ > 0.02); to("rest", sinks, 1.1, 1.1); to("think", !waiting && (s.thinking || s.rate > 0), 1.2, 0.7); hot = busy ? HOT : Math.max(0, hot - dt); to("fire", hot > 0, 3, 2);
      const go = 1 - k.wait; // while an answer is waited for, the hands stand still
      const free_ = trip === 0 && away < 0.05 && sliced < CUTS; if (k.board > 0.05 && free_) { const was = cut; cut += dt * 1.75 * smooth(k.board) * go; if (Math.floor(cut - 0.52) !== Math.floor(was - 0.52)) { sliced++; if (hush++ < 5) say("chop"); } } else if (cut % 1 > 0.02) { cut += dt * 1.75; if (Math.floor(cut) !== Math.floor(cut - dt * 1.75)) cut = 0; } else cut = 0; gone_ = damp(gone_, sliced / CUTS, 14 * q, dt); { const to = trip > FETCH.grab && trip < FETCH.lay ? 0 : Math.ceil((sliced / CUTS) * 6 - 0.01) / 6; heap = to < heap ? to : damp(heap, to, 12 * q, dt); }
      if (sliced >= CUTS && cut === 0 && !guest.busy) { if (still) sliced = gone_ = 0; else { away = Math.min(1, away + dt / 0.5); if (away >= 1) trip += dt * (trip ? 1 : 0.01) * go + (trip ? 0 : 0.001); if (trip > FETCH.lay) { sliced = 0; gone_ = 0; } } } else if (trip) { trip += dt * go; if (trip > FETCH.gone) trip = 0; } else away = Math.max(0, away - dt / 0.5);
      guest.update(dt, { quiet: !waiting && rest === null && !sinks && !lost && !dawn, free: trip === 0 && away < 0.02 && k.board < 0.05, go });
      const pace = (k.pan * 2.5 + k.think * 0.7 * (1 - k.pan)) * go * (sinks ? 0 : 1); last = damp(last, pace, 2.5, dt); if (!still) { stirred += last * dt; turned += last * 0.42 * dt; scoop += k.rest > 0.5 ? dt / 2.7 : 0; }
      // ---- the places that change
      const S = stage, n = s.tasks.length, full = n ? (s.tasks.filter((t) => t.done).length / Math.max(n, 5)) * 5 : 0, two = [...crew.values()].slice(0, 2); S.set("fire", hot > 0 || dawn ? 1 : 0); /* dawn: the loading scene has lit the gas under the pot, and it burns until the first message */ S.set("pan", hot > 0 ? 1 : 0); for (const i of [0, 1]) S.set(`sauce${i}`, two[i] && !lost ? 1 : 0); for (let i = 0; i < 5; i++) S.set(`bowl${i}`, full >= i + 0.999 ? 1 : 0);
      const week = s.known.week ? s.week * 7 : 7; for (let i = 0; i < 7; i++) S.set(`cup${i}`, clamp(week - i)); S.set("tap", busy ? 1 : 0); S.set("switch", s.loadout.haste ? 1 : 0); for (const i of [0, 1]) S.set(`wait${i}`, s.queue.length > i ? 1 : 0); 
      const aim = [k.fire * 0.8, two[0] ? 1 : 0, two[1] ? 1 : 0, Math.max(k.pan, k.fire * 0.5)]; aim.forEach((v, i) => { boil[i] = damp(boil[i], v, 1.6 * q, dt); }); [0.55 * k.fire, two[0] ? 0.55 : 0, two[1] ? 0.55 : 0, 0.55 * k.fire].forEach((v, i) => { steam[i] = damp(steam[i], v, 1.1 * q, dt); }); lamps[0] = damp(lamps[0], busy ? 1 : 0, 7 * q, dt); lamps[1] = glow.allow * 0.8; lamps[2] = glow.deny * 0.8;
      return { level: level ?? 0.2, knob, boil, spin: turned, steam, lamps, arms };
    },
  };
  return work;
}
