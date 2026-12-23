// Every tool call is answered in the water. A cast begins with the call, lives while it runs, and ends well or breaks.
//   read   the lamp sweeps and motes light up in its cone      run    a torpedo of light with a spiral wake, bursts as a ring
//   edit   a cutting torch on the rim of the window            web    a sonar ring goes out, its echo comes back
//   tool   a small probe leaves and returns                    a subagent's call: the same in small, from its own drone
import * as THREE from "three";
import { GLASS, rimAt } from "./front.js";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t, rnd = (a, b) => a + Math.random() * (b - a), damp = (a, b, k, dt) => mix(a, b, 1 - Math.exp(-k * dt));
const AQUA = [0.22, 0.85, 1.05], ICE = [0.75, 1.05, 1.15], GOLD = [1.1, 0.66, 0.24], RED = [1.35, 0.07, 0.03], FIRE = [1.2, 0.5, 0.13], HUES = [[0.62, 0.5, 1.25], [0.3, 1.1, 0.62], [1.15, 0.72, 0.28], [0.95, 0.38, 0.85], [0.3, 0.75, 1.25]];
const LIMIT = 4, hueOf = (name = "") => HUES[[...String(name)].reduce((a, c) => a + c.charCodeAt(0), 0) % HUES.length];
// Open water around the words, as slopes seen from the seat: beside them low and high, and above them.
const OPEN = [[0.63, 0.06], [-0.62, 0.10], [0.55, 0.17], [-0.54, 0.18], [0.65, -0.04], [-0.65, -0.03], [0.32, 0.26], [-0.3, 0.26]];
const seat = V(0, 1.27, 0.1), place = ([x, y], far) => V(seat.x + x * far, seat.y + y * far, seat.z - far), side = V(), up = V(), way = V(), at = V(), UP = V(0, 1, 0);

export function createCasts({ front, say, sonar = () => {}, droneOf = () => null, jolt = () => {}, still = false }) {
  const live = new Map(), after = []; let turn = Math.floor(Math.random() * OPEN.length), loose = 0, cuts = 0, last = null;
  // ---- things that are over quickly and look after themselves: f(age, dt) returns false when done
  const play = (f) => after.push({ f, t: 0 });
  const burst = (p, color, { size = 3.4, power = 1, torn = 0.25, bubbles = 16, sparks = 34 } = {}) => {
    const o = p.clone(), seed = Math.random(); front.emit({ n: sparks, at: o, speed: size * 1.5, color, power: 1.5 * power, size: 0.034 * size, life: 1.3, drag: 1.9 }); front.emit({ n: bubbles, at: o, spread: size * 0.12, speed: size * 0.6, color: ICE, power: 0.7, size: 0.026 * size, life: 2.6, kind: "bubble", rise: 0.8, drag: 1.6 });
    play((t) => { const k = 1 - Math.exp(-t * 2.6), fade = Math.max(0, 1 - t / 1.35) ** 1.6; front.disc(o, size * (0.12 + k), color, 1.25 * fade * power, { ring: 0.16, torn, seed, normal: way.copy(seat).sub(o) }); if (t > 0.12) front.disc(o, size * 0.62 * (1 - Math.exp(-(t - 0.12) * 2.2)), color, 0.6 * fade * power, { ring: 0.10, torn: torn * 1.5, seed: seed + 0.4, normal: way.copy(seat).sub(o) }); front.disc(o, size * 0.75, color, (still ? 0.7 : 2.1) * Math.exp(-t * 5.5) * power, {}); front.light(o, color, 9 * power * Math.exp(-t * 3.2)); return t < 1.35; });
  };
  // A call that fails: the light goes red, tears, and what is left sinks.
  const broken = (c, p, size = 2.6) => {
    if (c.small) { front.emit({ n: 14, at: p, speed: 1.6, color: RED, power: 1.6, size: 0.06, life: 1.1, rise: -0.4 }); play((t) => { front.disc(p, 1.3, RED, 1.1 * Math.exp(-t * 4)); return t < 1; }); return; }
    burst(p, RED, { size, torn: 1, bubbles: 22, sparks: 26 }); front.emit({ n: 40, at: p, speed: size * 1.2, color: RED, power: 1.3, size: 0.05 * size * 0.6, life: 2.2, kind: "ember", rise: -1.1, drag: 1.3 });
    const o = V(c.side * 2.6, 1.0, GLASS - 0.5); play((t) => { front.light(o, RED, 2.6 * Math.exp(-t * 3) * (still ? 0.4 : 1)); return t < 1.4; }); jolt(0.7);
  };

  const KINDS = {
    run: {
      least: 1.35,
      begin(c) { const far = rnd(17, 23); c.from = c.small ? c.home() : V(c.side * rnd(0.3, 0.9), -0.45, -5.3); c.to = c.goal ?? place(c.open, far); c.bow = c.small ? c.from.clone().lerp(c.to, 0.45).add(V(0, 1.6, 0)) : V(c.side * rnd(0.6, 1.8), 0.15, -11); c.p = c.from.clone(); c.old = c.p.clone(); c.turns = Math.random() < 0.5 ? 1 : -1; c.phase = rnd(0, 6); if (!c.small) { front.emit({ n: 22, at: c.from, spread: 0.25, vel: V(0, 1.2, -4), speed: 1.4, color: ICE, power: 0.8, size: 0.05, life: 1.6, kind: "bubble", rise: 1 }); } },
      step(c, dt) {
        const u = 1 - (1 - clamp(c.t / 1.3)) ** 2.1, q = 1 - u, later = smooth(1.1, 2.6, c.t), a = c.phase + (c.t - 1.1) * 1.25 * c.turns, r = later * (c.small ? 0.7 : 1.25);
        c.old.copy(c.p); c.p.set(0, 0, 0).addScaledVector(c.from, q * q).addScaledVector(c.bow, 2 * u * q).addScaledVector(c.to, u * u).add(at.set(Math.cos(a) * r, Math.sin(a * 1.3) * r * 0.7, Math.sin(a) * r * 1.6));
        way.copy(c.p).sub(c.old); const gone = way.length(); if (gone > 1e-5) way.divideScalar(gone); side.crossVectors(way, UP).normalize(); up.crossVectors(side, way); const k = c.scale, glow = 1 + c.pulse * 1.6, many = Math.max(1, Math.min(9, Math.ceil(gone / (0.11 * k))));
        // the wake: light in the middle, two strings of bubbles wound round it
        for (let i = 0; i < many; i++) { const f = i / many, w = (c.t - dt * f) * 17; at.copy(c.p).lerp(c.old, f); front.emit({ at, spread: 0.03 * k, color: i % 3 ? AQUA : ICE, power: 0.62 * glow, size: 0.30 * k, life: 2.1, drag: 2 }); for (const s of [0, Math.PI]) front.emit({ n: 0.5, at: at.addScaledVector(side, Math.cos(w + s) * 0.42 * k).addScaledVector(up, Math.sin(w + s) * 0.42 * k), color: ICE, power: 1.2, size: 0.075 * k, life: 2.4, kind: "bubble", rise: 0.35, drag: 2 }); at.copy(c.p).lerp(c.old, f); }
        front.disc(c.p, 0.95 * k * glow, AQUA, 1.5); front.disc(c.p, 0.30 * k, ICE, 3 * glow); front.light(c.p, AQUA, 2.4 * k * glow * smooth(0, 0.5, c.t));
        if (c.pulse > 0.02) front.disc(c.p, (1.9 - 1.5 * c.pulse) * k, ICE, 0.8 * c.pulse, { ring: 0.2, normal: seat });
      },
      end(c) { burst(c.p, c.small ? AQUA : [0.45, 1.0, 1.1], c.small ? { size: 2, power: 0.8, bubbles: 7, sparks: 14 } : {}); say("cast.burst", c); },
    },
    read: {
      least: 1.25,
      begin(c) { c.from = c.small ? c.home() : V(c.side * 2.0, 3.3, GLASS - 0.45); c.lap = rnd(1.05, 1.35); c.dir = c.i % 2 ? 1 : -1; c.el = rnd(-0.27, -0.14); if (c.small) for (let i = 0; i < 2; i++) front.emit({ n: 14, at: c.from, spread: 1.4, speed: 0.4, color: [0.5, 1, 0.8], power: 1.4, size: 0.05, life: 1.8, kind: "mote", delay: 0.6 }); },
      step(c) {
        if (c.small) { front.disc(c.home(), 1.2, ICE, 0.8 * c.on); return; }
        // One quick look; a longer read goes on searching, slower.
        const first = c.t < c.lap, u = first ? c.t / c.lap : 0.5 + 0.5 * Math.cos((c.t - c.lap) * 0.75), e = u * u * (3 - 2 * u), a = c.dir > 0 ? mix(-0.05, 0.62, e) : mix(0.66, 0.0, e), az = c.side * a, speed = first ? 0.45 : 0.39; way.set(Math.sin(az), c.el * (1 + 0.3 * Math.sin(c.t * 1.7)), -Math.cos(az)).normalize();
        front.beam(c.from, way, { length: 26, spread: 0.12, color: [0.22, 0.75, 0.95], power: 0.62 * c.on * (1 + c.pulse * 0.5) }); front.disc(c.from, 1.1, ICE, 0.5 * c.on);
        front.sweep(c.i % 3, { from: c.from, az, el: c.el, speed: speed * c.side * c.dir * (first ? 1 : Math.sign(-Math.sin((c.t - c.lap) * 0.75)) || 1), power: 1.25 * c.glow }); front.light(at.copy(c.from).addScaledVector(way, 7), [0.4, 0.9, 1.05], 1.5 * c.on);
      },
      // What it found comes home as a few grains of light.
      end(c) { if (c.small) return; const p = place([c.side * 0.6, rnd(0, 0.12)], 11); front.emit({ n: 26, at: p, spread: { x: 2, y: 1.6, z: 2 }, vel: V(-c.side * 4.6, -3.0, 7), speed: 0.4, color: [0.75, 1.05, 0.85], power: 1.5, size: 0.055, life: 1.5, kind: "mote", drag: 0.7, delay: 0.35 }); say("cast.found", c); }, tail: 1.6,
    },
    edit: {
      least: 1.5,
      begin(c) { if (c.small) { c.p = c.home(); return; } const right = c.side > 0, lower = rnd(0, 0.035); c.a = right ? 0.95 + lower : 0.645 - lower; c.speed = (right ? 1 : -1) * rnd(0.055, 0.075) * (Math.random() < 0.35 ? -1 : 1); if (Math.sign(c.speed) !== (right ? 1 : -1)) c.a -= c.speed * 1.9; c.p = rimAt(c.a); c.head = c.a; c.slot = cuts++ % 3; },
      step(c, dt) {
        if (c.small) { const h = c.home(); front.emit({ n: 70 * dt * c.on, at: h, speed: 2.4, color: [1.2, 1, 0.7], power: 2.4, size: 0.10, life: 1.1, kind: "ember", rise: -1.4 }); front.disc(h, 1.5, FIRE, (1.4 + 0.8 * Math.random()) * c.on); return; }
        if (!c.over) c.head = c.a + c.speed * Math.min(c.t, 2.2) + c.speed * 0.25 * Math.max(0, c.t - 2.2); rimAt(c.head, c.p); const flick = 0.72 + 0.28 * Math.sin(c.t * 47) * Math.sin(c.t * 31), hot = c.on * flick * (1 + c.pulse * 0.6);
        front.cut(c.slot, { from: c.a, head: Math.abs(c.head - c.a), speed: c.speed, cool: c.over ? c.over : 0, power: c.failed ? 0.8 : 1 });
        if (c.on > 0.05) { at.copy(c.p); at.z -= 0.06; way.set(seat.x - c.p.x, 0.9, 0).normalize(); front.emit({ n: 280 * dt * c.on, at, spread: 0.015, vel: V(way.x * 1.3, 0.8, -0.5), speed: 1.9, color: [1.15, 1, 0.8], power: 2.4, size: 0.026, life: 1.6, kind: "ember", rise: -1.5, drag: 1.9 }); front.emit({ n: 13 * dt * c.on, at, spread: 0.03, speed: 0.3, color: [1, 0.85, 0.7], power: 0.9, size: 0.035, life: 2.4, kind: "bubble", rise: 0.8 }); front.disc(at, 0.62, FIRE, 1.7 * hot); front.disc(at, 0.17, [1.3, 1.2, 1.1], 4.5 * hot); front.light(at.set(c.p.x * 0.93, c.p.y + 0.15, GLASS + 0.3), FIRE, 5 * hot, 1); front.light(at.set(c.p.x, c.p.y, GLASS - 1.2), FIRE, 0.7 * hot); }
        else front.light(at.set(c.p.x, c.p.y, GLASS + 0.2), FIRE, 1.5 * Math.exp(-c.over * 0.9), 1);
      },
      end(c) { if (!c.small) say("cast.seam", c); }, tail: 6.5,
    },
    web: {
      least: 1.7,
      begin(c) { c.from = c.small ? c.home() : V(c.side * 0.5, 0.9, -3.6); c.to = c.small ? null : place(c.open, 44); c.wave = 0; c.back = -1; },
      ring(c, s, color, power) { if (s < 0 || s > 1) return; at.copy(c.from).lerp(c.to, s); way.copy(c.to).sub(c.from).normalize(); const near = smooth(0.0, 0.07, s); for (let i = 0; i < 3; i++) { const q = s - i * 0.022 * (1 - s * 0.5); if (q > 0) front.disc(at.copy(c.from).lerp(c.to, q), mix(3.0, 4.6, q) * (1 - i * 0.05), color, power * near * [1, 0.5, 0.25][i] * (1 - 0.55 * s), { ring: 0.10, torn: 0.18, seed: c.i * 0.13 + i, normal: way }); } if (s < 0.4) front.light(at, color, 3.4 * power * (1 - s * 2) * near); },
      step(c, dt) {
        if (c.small) { const t = c.t % 1.3; front.disc(c.home(), 0.4 + t * 4, AQUA, 1.7 * Math.max(0, 1 - t / 1.1), { ring: 0.14, normal: seat }); return; }
        const t = c.t - c.wave, out = 1 - Math.exp(-t * 1.25); KINDS.web.ring(c, out * 1.04, AQUA, 1.5); if (!c.over && t > 3) { c.wave = c.t; sonar(); say("cast.sonar", c); }
        if (c.back >= 0) { c.back += dt; const s = c.back / 1.15; KINDS.web.ring(c, 1 - s ** 2.2, [0.5, 1.15, 0.85], 1.35); if (s < 0.7) front.disc(c.to, 5, [0.5, 1.15, 0.85], 0.9 * Math.exp(-s * 5)); }
      },
      end(c) { c.back = 0; say("cast.echo", c); }, tail: 1.3,
    },
    tool: {
      least: 1.7,
      begin(c) { c.hue = hueOf(c.name); c.from = c.small ? c.home() : V(c.side * 1.1, -0.35, -5.2); c.to = place(c.open, c.small ? 18 : rnd(9, 13)); c.p = c.from.clone(); c.back = -1; c.left = V(); },
      step(c, dt) {
        const k = c.scale, out = smooth(0, 1.15, c.t); if (c.back < 0) { c.p.copy(c.from).lerp(c.to, out); c.p.x += c.side * Math.sin(out * Math.PI) * -0.9 * k; c.p.y += Math.sin(c.t * 2.1) * 0.12 * out; c.left.copy(c.p); } else { c.back += dt; const b = smooth(0, 1.05, c.back); c.p.copy(c.left).lerp(c.from, b); c.p.y += Math.sin(b * Math.PI) * 0.8 * k; }
        const fade = c.back < 0 ? 1 : 1 - smooth(0.85, 1.05, c.back), blink = c.back < 0 ? 0.65 + 0.35 * Math.sin(c.t * 7) : 1; front.emit({ n: 34 * dt * fade, at: c.p, spread: 0.03, color: c.hue, power: 0.8, size: 0.09 * k, life: 0.9 }); front.emit({ n: 9 * dt * fade, at: c.p, spread: 0.08, color: ICE, power: 0.8, size: 0.035 * k, life: 1.6, kind: "bubble", rise: 0.7 });
        front.disc(c.p, 0.62 * k, c.hue, 1.5 * blink * fade); front.disc(c.p, 0.15 * k, [1.2, 1.2, 1.2], 2.6 * fade); front.disc(c.p, 0.34 * k, c.hue, 1.1 * fade, { ring: 0.16, normal: at.set(Math.sin(c.t * 1.8), 0.7, Math.cos(c.t * 1.8)) }); front.disc(c.p, 0.34 * k, c.hue, 0.8 * fade, { ring: 0.16, normal: at.set(-Math.sin(c.t * 1.3), 0.4, Math.cos(c.t * 1.3)) }); front.light(c.p, c.hue, 1.3 * k * fade);
        if (c.pulse > 0.02 || (c.back < 0 && out === 1)) { const q = c.pulse > 0.02 ? 1 - c.pulse : (c.t % 1.6) / 1.6; front.disc(c.p, (0.3 + q * 1.5) * k, c.hue, 0.7 * (1 - q), { ring: 0.12, normal: seat }); }
      },
      end(c) { c.back = 0; c.hue = c.hue.map((x, i) => mix(x, GOLD[i], 0.55)); front.emit({ n: 14, at: c.p, speed: 0.9, color: GOLD, power: 1.4, size: 0.05, life: 1.1 }); say("cast.home", c); }, tail: 1.1,
    },
  };
  const begin = (e, kind, more = {}) => {
    const home = e.by ? droneOf(e.by) : null; if (e.by && !home) return null; const big = [...live.values()].filter((c) => !c.small && !c.over).length, small = !!home || big >= LIMIT, i = loose++;
    turn = (turn + 1 + Math.floor(Math.random() * 3)) % OPEN.length; const open = OPEN[turn], s = Math.sign(open[0]), c = { id: e.id ?? `loose ${i}`, name: e.name, kind, i, t: 0, on: 0, glow: 0, pulse: 0, over: 0, end: null, small, open, side: s, scale: small ? 0.6 : 1, pan: s * 0.55 * (small ? 0.8 : 1), by: e.by, home: home ?? (() => place(open, 14)), ...more };
    KINDS[kind].begin(c); live.set(c.id, c); last = c; say(`cast.${kind}`, c); return c;
  };
  const known = (e) => (e.id !== undefined ? live.get(e.id) : null);
  return {
    burst, play, place, OPEN, get busy() { return live.size; },
    start(e) { if (e.replay || e.done || !KINDS[e.kind]) return; begin(e, e.kind); if (e.kind === "web" && !e.by) sonar(); },
    // A background shell: the torpedo carries its beacon down and is gone.
    drop(e) { if (e.replay) return; const s = Math.random() < 0.5 ? 1 : -1, c = begin({ name: e.name }, "run", { side: s, pan: s * 0.4, goal: place([s * 0.5, -0.24], 19) }); if (c) c.end = "ok"; },
    // A call without a start, or without an id, still gets one short cast.
    done(e, kind) { if (e.replay) return; const c = known(e) ?? (e.id === undefined && last && !last.end && !last.over && last.kind === (kind ?? last.kind) ? last : null) ?? (kind && begin(e, kind)); if (c) c.end ??= e.stopped ? "gone" : "ok"; },
    fail(e) { if (e.replay) return; const c = known(e) ?? begin(e, KINDS[e.kind] ? e.kind : "tool"); if (c) c.end = "bad"; return c; },
    pulse(e) { const c = known(e); if (c && e.line) { c.pulse = 1; if (!c.small) say("cast.pulse", c); } return !!c; },
    stop() { for (const c of live.values()) if (!c.over) c.end = "gone"; },
    clear() { live.clear(); after.length = 0; },
    update(dt) {
      for (const c of live.values()) {
        const k = KINDS[c.kind]; c.t += dt; c.pulse = damp(c.pulse, 0, 3.4, dt); const least = c.end === "bad" ? 0.7 : k.least; if (c.end === "gone" && !c.over) { c.over = 0.001; c.quiet = true; } else if (c.end && !c.over && c.t >= least) { c.over = 0.001; if (c.end === "bad") { c.failed = c.quiet = true; k.step(c, 0); broken(c, (c.p ?? place(c.open, 13)).clone()); } else k.end(c); }
        if (c.over) c.over += dt; c.on = damp(c.on, c.over ? 0 : 1, c.over ? 7 : 12, dt); c.glow = c.over ? Math.max(0, c.glow - dt / 1.6) : Math.min(1, c.glow + dt * 5);
        const tail = c.failed && c.kind !== "edit" ? 0.3 : c.quiet && c.kind !== "edit" ? 0.5 : k.tail ?? 0; if (c.over > tail) { live.delete(c.id); continue; } if (c.quiet && (c.kind === "run" || c.kind === "tool" || c.kind === "web")) continue; k.step(c, dt);
      }
      for (let i = after.length - 1; i >= 0; i--) { const a = after[i]; a.t += dt; if (!a.f(a.t, dt)) after.splice(i, 1); }
    },
  };
}
