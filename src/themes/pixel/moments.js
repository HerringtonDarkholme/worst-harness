// What happens on the coast when something is over: small things for a finished task, one large and rare thing for a goal, a torch for each commit, a few crumbs for a mistake, rain while the connection is lost.
// All of it is made of cubes, stands to the right of the post, never before the words, and ends by itself. The plain words for it are in the conversation and in the notice; nobody has to know what a torch means.
//   done() goal(pickaxe) crumbs() commit(quick) splash(x, z) home()        update(dt, { lost, ended, waiting })
import * as THREE from "three";
import { EYE, POST, WATER } from "./coast.js";
import { BLOCKS } from "./blocks.js";
import { rng } from "./tex.js";
import { M, MADE, PICK, torch } from "./things.js";

const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); }, lin = (h) => [0, 2, 4].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2), wob = (i, k = 0) => { const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s); };
export const EDGE = POST + 0.5; // the right edge of the post, at the wall: nothing here is ever drawn to the left of it
/** The next of several: any of them, but never the one that was there before */
export const deal = (names, last, dice = Math.random) => { const open = names.filter((n) => n !== last); return open[Math.min(open.length - 1, Math.floor(dice() * open.length))]; };
export const SMALL = ["leap", "flowers", "orbs", "petals", "hearts"];
const BOWS = ["e0342c", "f0801e", "f6cf2e", "58b83a", "2fa6d8", "3a5fd0", "8a4cc8"].map(lin), FIRES = [["ffd24a", "ff8a1e", "fff3b0"], ["ff6f91", "ffc2d1", "e0345f"], ["4fd6cd", "c9fff6", "1fa0a8"], ["b48cff", "e6d8ff", "7a4ce0"], ["8fe04a", "e4ffb0", "4aa82c"]].map((p) => p.map(lin)), PINK = ["f7b6cf", "fbd3e1", "f19abb"].map(lin), EARTH = ["7d5636", "8d6340", "6b4a2f", "7f8183", "6fae3c"].map(lin), ORB = ["b8f03a", "e6ff7a", "7ed02a"].map(lin), DROP = lin("cfe6f2"), HEART = [".##.##.", "#######", "#######", ".#####.", "..###..", "...#..."], BLOOM = ["..##.##..", ".#######.", "####o####", ".##ooo##.", "####o####", ".#######.", "..##.##.."];
const cells = (rows) => rows.flatMap((r, y) => [...r].map((c, x) => [c, x - (r.length - 1) / 2, (rows.length - 1) / 2 - y])).filter((c) => c[0] !== ".");
const SHAPES = {
  ball: () => Array.from({ length: 72 }, (_, i) => { const y = 1 - (2 * (i + 0.5)) / 72, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * r, y, Math.sin(a) * r, i % 3]; }),
  cube: () => { const out = [], c = Math.cos(0.6), s = Math.sin(0.6); for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) for (let z = -2; z <= 2; z++) if ([x, y, z].filter((v) => Math.abs(v) === 2).length >= 2) out.push([(x * c + z * s) * 0.42, y * 0.42, (z * c - x * s) * 0.42, (x + y + z + 6) % 3]); return out; },
  rings: () => Array.from({ length: 56 }, (_, i) => { const big = i < 34, a = (TAU * i) / (big ? 34 : 22), r = big ? 1 : 0.55; return [Math.cos(a) * r, Math.sin(a) * r * (big ? 0.3 : 1), Math.sin(a) * r * (big ? 0.95 : 0), big ? 0 : 1]; }),
  bloom: () => cells(BLOOM).map(([c, x, y]) => [x * 0.24, y * 0.24, 0, c === "o" ? 1 : 0]),
};
const RISE = 1.05;
/** Which rockets go up, and when. The last one is the pickaxe of the model that did the work */
const showOf = (seed) => { const R = rng(seed), names = Object.keys(SHAPES).map((n) => [R(), n]).sort((a, b) => a[0] - b[0]).map((n) => n[1]), at = [0, 0.95, 1.75, 2.75, 3.5], u = [0.3, 0.72, 0.5, 0.84, 0.24], turn = R() < 0.5; return [...at.map((t0, i) => ({ t0, u: clamp((turn ? 1.06 - u[i] : u[i]) + (R() - 0.5) * 0.1, 0.2, 0.86), v: 0.17 + R() * 0.17, r: 0.8 + R() * 0.3, shape: names[i % names.length], pal: FIRES[(i + (seed % 5)) % 5], points: SHAPES[names[i % names.length]]() })), { t0: 4.9, u: 0.55, v: 0.25, r: 1, last: true }]; };

export function createMoments({ stage, still, say = () => {}, cheer = () => {}, leap = () => {} }) {
  const swarm = stage.swarm(1100), flares = stage.flares(10), id = M(); let on = [], last = "", now = 0, crumbled = -9, wet = 0, flame = 1, asked = false, out = false, lights = [];
  const limit = () => (EDGE - stage.camera.position.x) / EYE.z, right = () => stage.wallOf(stage.size[0], 0)[0];
  /** One cube: where, how large, its colour, how much it shines, how it is turned. Never before the post or the words */
  const put = (x, y, z, s, c, glow = 0, yaw = 0, roll = 0, tall = s, deep = s) => { if (s <= 0.001 || EYE.z - z < 0.3) return; if ((x - Math.max(s, tall) * 0.9 - stage.camera.position.x) / (EYE.z - z) < limit()) return; swarm.put(x, y, z, s, tall, deep, c, glow, yaw, roll); };
  /** A place in the window: u from the post (0) to the right edge (1), v from the top (0) to the bottom (1), as deep as z. And how wide that part of the window is there */
  const aim = (u, v, z) => { const k = (EYE.z - z) / EYE.z, x = EDGE + u * (right() - EDGE), y = stage.wallOf(0, v * stage.size[1])[1], X = stage.camera.position.x; return [X + (x - X) * k, EYE.y + (y - EYE.y) * k, z, (right() - EDGE) * k]; };
  const begin = (T, draw, cues = [], name = "") => { on.push({ T, t: 0, draw, cues: [...cues], name }); }, ground = (x, z) => { const w = stage.land.coast.world; for (let y = 8; y > -2; y--) { const b = w.get(Math.floor(x), y, Math.floor(z)); if (b && !BLOCKS[b].plant) return y + 1; } return WATER; };

  // ---- the large one, by night: fireworks of cubes over the water
  const night = (made) => {
    const show = showOf(1 + Math.floor(Math.random() * 1e6)), pal = Object.fromEntries(Object.entries(MADE[made] ?? MADE.iron).map(([k, v]) => [k, lin(v)])), axe = cells(PICK), Z = -44; let hush = Infinity;
    const burst = (s, b, c, R) => {
      if (s.last) { const cell = R / 8.5, open = 1 - Math.exp(-5 * b), fall = smooth(2.3, 4.2, b); axe.forEach(([k, x, y], i) => { const drop = fall * (0.6 + wob(i)) ; put(c[0] + x * cell * open + (wob(i, 1) - 0.5) * drop * 3, c[1] + y * cell * open - drop * drop * 9, Z, cell * 0.94 * (1 - smooth(3.0, 4.4, b)) * clamp(b * 9), pal[k] ?? pal.l, 0.55 + 2.4 * Math.exp(-2.2 * b)); }); flares.set(5, c[0], c[1], Z + 0.5, R * 4.2, pal.l, 0.8 * Math.exp(-1.6 * b)); return; }
      const tail = still ? 2 : 3, white = Math.exp(-4.5 * b); /* each cube draws two smaller ones behind it, which hang lower and go out sooner */
      s.points.forEach(([x, y, z, k], i) => { const c0 = s.pal[k], own = 0.92 + 0.16 * wob(i, 2); for (let q = 0; q < tail; q++) { const e = b - q * 0.13; if (e <= 0) break; const open = (1 - Math.exp(-3.1 * e)) * own, end = 1 - smooth(1.3 - q * 0.25, 2.6 - q * 0.45, b); put(c[0] + x * R * open, c[1] + y * R * open - 0.6 * e * e * (R / 5), Z + z * R * open, R * 0.095 * end * (1 - q * 0.27) * (0.8 + 0.4 * wob(i)) * clamp(e * 10), q ? c0 : c0.map((v) => v + (1 - v) * white * 0.8), (0.55 + 2.1 * Math.exp(-1.5 * b)) * (1 - q * 0.3), 0.4); } });
      flares.set(show.indexOf(s) % 5, c[0], c[1], Z + 0.5, R * 4.4, s.pal[0], 1.5 * Math.exp(-2.2 * b));
    };
    begin(still ? 7 : 11, (t, m) => {
      if (asked && hush === Infinity) { hush = t; m.cues = m.cues.filter((c) => show.some((s) => s.t0 <= t && s.t0 + RISE === c.t)); } // somebody is asked for an answer: what is in the air burns out, nothing more goes up
      for (const s of show) { if (!still && s.t0 > hush) continue; const c = aim(s.u, s.v, Z), R = Math.min(s.last ? 9 : 7, c[3] * (s.last ? 0.4 : 0.33)) * s.r; if (still) { if (!s.last && s.t0 > 2) continue; burst(s, s.last ? 1.4 : 0.6, s.last ? aim(0.55, 0.3, Z) : aim(s.t0 ? (s.t0 > 1 ? 0.5 : 0.84) : 0.22, s.t0 > 1 ? 0.09 : 0.14, Z), s.last ? R : R * 0.7); continue; }
        const a = t - s.t0; if (a < 0) continue; if (a < RISE) { const at = (q) => { const k = 1 - (1 - clamp(q / RISE)) ** 2; return [c[0] + Math.sin(q * 5 + s.u * 9) * 0.25, WATER + (c[1] - WATER) * k]; }, p = at(a); put(p[0], p[1], Z, 0.42, lin("fff3b0"), 3); for (let i = 1; i < 9; i++) { const q = at(a - i * 0.045); if (a - i * 0.045 > 0) put(q[0] + (wob(i, s.t0) - 0.5) * 0.3, q[1], Z, 0.3 * (1 - i / 9), lin("ffa53a"), 1.8 * (1 - i / 9)); } continue; } burst(s, a - RISE, c, R); }
    }, still ? [] : show.flatMap((s) => [{ t: s.t0, type: "rocket" }, { t: s.t0 + RISE, type: "burst", more: { big: !!s.last } }]), "goal");
  };
  // ---- the large one, by day: a rainbow that builds itself block by block, stands, and falls into the water
  const day = () => {
    const Z = -58, N = 24, FALL = 6.6; begin(still ? 7 : 10.2, (t) => {
      const c = aim(1, 0.5, Z), R = Math.min(30, c[3] * 0.86), b = R / N; for (let j = 0; j <= N; j++) for (let i = -N; i <= 3; i++) { const r = Math.hypot(i, j), band = Math.floor(N + 0.5 - r); if (band < 0 || band > 6) continue; const q = (1 - Math.atan2(j, i) / Math.PI) * 1.8 /* from the foot on the left up to the edge of the window */, a = still ? 1 : clamp((t - q * 2.6 - wob(i, j) * 0.15) / 0.22), f = still ? 0 : Math.max(0, t - FALL - q * 1.5 - wob(i * 7, j) * 0.5), y = WATER + j * b + (1 - a) * 1.2 * b - 6 * f * f; if (a <= 0 || y < WATER - b) continue; put(c[0] + i * b, y, Z, b * (0.6 + 0.4 * a), BOWS[band], 0.3); }
    }, still ? [] : [...Array.from({ length: 7 }, (_, i) => ({ t: 0.1 + i * 0.4, type: "band", more: { index: i } })), { t: FALL + 1.6, type: "plash" }], "goal");
  };

  // ---- the small ones
  const small = {
    leap, hearts() { const seats = cheer() ?? []; begin(2.6, (t) => seats.forEach((at, k) => { const [x, y, z] = at(), a = t - k * 0.35; if (a < 0 || a > 2.1) return; const up = y + 0.55 * (1 - Math.exp(-1.6 * a)), s = 0.085 * clamp(a * 7) * (1 - smooth(1.5, 2.1, a)); for (const [, i, j] of cells(HEART)) put(x + i * s, up + j * s, z, s, lin(j > 1.4 && i < 0 ? "ff8a94" : "e2333f"), 0.5); })); },
    flowers() { const kinds = [["f2f0e6", "f6cf2e"], ["e8455a", "f6cf2e"], ["6f8df0", "fff3b0"], ["f7a8c8", "f6cf2e"]], a0 = Math.floor(Math.random() * 4); const beds = [[6.6, 5, -3.12], [7.52, 5, -3.35], [7.82, 5, -3.2]]; begin(still ? 26 : 30, (t) => beds.forEach(([x, y, z], k) => { const a = still ? 1 : smooth(0, 0.7, t - k * 0.4) * (1 - smooth(28, 29.6, t)); if (a <= 0) return; const p = 1 / 16, h = (6 + (k % 2) * 2) * p * a, sway = still ? 0 : Math.sin(now * 1.1 + k) * 0.02, [pet, eye] = kinds[(a0 + k) % 4].map(lin); put(x + sway * 0.4, y + h / 2, z, p, lin("4c8c30"), 0.05, 0, 0, h); for (const [i, j] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) put(x + sway + i * p * 1.6 * a, y + h + (j * 1.6 + 1.4) * p * a, z, p * 1.6 * a, pet, 0.12); put(x + sway, y + h + 1.4 * p * a, z + 0.03, p * 1.6 * a, eye, 0.2); })); },
    orbs() { const n = 12, from = Array.from({ length: n }, (_, i) => [6.2 + wob(i, now) * 2.6, 0.5 + wob(i, now + 1) * -2.6, wob(i, now + 2)]); begin(2.6, (t) => { const c = stage.camera, w = 1.05 * Math.tan(Math.PI / 6), hand = new THREE.Vector3(0.62 * w * c.aspect, -0.36, -1.35).applyMatrix4(c.matrixWorld); from.forEach(([x, z, k], i) => { const a = t - k * 0.7, q = smooth(0.35, 1.5, a); if (a < 0 || q >= 1) return; const y = 0.12 + 0.35 * smooth(0, 0.4, a) + 0.08 * Math.sin(a * 5 + i); put(x + (hand.x - x) * q, y + (hand.y - y) * q + Math.sin(Math.PI * q) * 0.5, z + (hand.z - z) * q, (0.11 + 0.05 * k) * clamp(a * 6) * (1 - 0.72 * q), ORB[i % 3], 1.1 + 0.5 * Math.sin(a * 6 + i), a * 2); }); }); },
    petals() { const n = 46; begin(7.5, (t) => { for (let i = 0; i < n; i++) { const a = t - wob(i, 3) * 2.8, z = -9 + wob(i, 4) * 9, T = 4.2; if (a < 0 || a > T) continue; const k = clamp(a * 4) * (1 - smooth(T - 0.6, T, a)), c = aim(0.15 + wob(i, 5) * 1.05, -0.03, z), low = Math.max(WATER, ground(c[0], z)), y = c[1] - (c[1] - low) * clamp(a / T) ** 1.15; put(c[0] - a * 0.55 + Math.sin(a * 2 + i) * 0.3, y + 0.06, z, 0.15 * k, PINK[i % 3], 0.16, Math.sin(a * 1.7 + i) * 0.9, Math.sin(a * 2.3 + i * 2) * 0.8, 0.12 * k, 0.03); } }); },
  };

  // ---- torches on the beach, one for each commit, until the next coast
  const PLACES = [[7.95, -1.2], [6.45, -1.1], [9.1, -2.0], [8.9, -0.6], [9.8, -3.1], [7.2, -1.7]], free = () => PLACES.filter(([x, z]) => ground(x, z) === 0 && !lights.some((l) => l.x === x)), pool = PLACES.map(() => { const m = stage.mover({ probe: 4, shadow: false }, (q) => torch(q, id)); m.show = false; return m; });
  const puff = (list) => { if (!still && list.length) begin(1.5, (t) => list.forEach(([x, y, z], k) => { for (let i = 0; i < 4; i++) { const a = t - i * 0.12; if (a > 0) put(x + (wob(i, k) - 0.5) * 0.2, y + a * 0.7, z, 0.07 * (1 - smooth(0.7, 1.3, a)), lin("6d6a68"), 0, a); } })); };
  return {
    get list() { return on.map((m) => m.name); }, get last() { return last; }, get torches() { return lights.length; }, get wet() { return wet; }, swarm, small, put, get fires() { return flame; },
    /** A task is finished: a small thing, never the same twice in a row */ done(name) { last = name ?? (still ? "flowers" : deal(SMALL, last)); if (on.some((m) => m.name === "goal")) return; if (last === "flowers") on = on.filter((m) => m.name !== "flowers"); const n = on.length; small[last](); if (on[n]) on[n].name = last; },
    /** A goal is reached. made: what the pickaxe of the model is made of */ goal(made) { on = on.filter((m) => m.name !== "goal"); if (stage.hour.sun[1] < 0.03) night(made); else day(); },
    /** Something went wrong: a few crumbs of earth from the edge of the cliff */ crumbs() { if (still || now - crumbled < 3) return; crumbled = now; const k0 = Math.floor(Math.random() * 1e4), n = 6 + (k0 % 4); say("crumbs"); begin(1.7, (t) => { for (let i = 0; i < n; i++) { const a = t - wob(i, k0) * 0.35, x = 5.35 + wob(i, k0 + 1) * 0.5, z = 0.1 + wob(i, k0 + 2) * 0.35, H = 5.75, hit = Math.sqrt(H / 7); if (a < 0) continue; const y = a < hit ? H - 7 * a * a : Math.max(0, 1.5 * (a - hit) - 7 * (a - hit) ** 2); put(x + a * (0.25 + 0.5 * wob(i, k0 + 3)), y + 0.05, z, (0.07 + 0.08 * wob(i, k0 + 4)) * (1 - smooth(1.15, 1.5, a)), EARTH[(i + k0) % 5], 0, a * 3, a < hit ? a * 4 : hit * 4); } }); },
    /** A commit: a torch more. quick: it was there before. The seventh takes the place of the first */ commit(quick = false) { if (lights.length >= PLACES.length || !free().length) { const l = lights.shift(); if (l) { l.m.show = false; pool.push(l.m); } } const spot = free()[0], m = pool.shift(); if (!spot || !m) { if (m) pool.push(m); return; } const l = { x: spot[0], z: spot[1], m, t: quick || still ? 9 : 0 }; m.show = true; m.stand(l.x, 0.3, l.z); lights.push(l); if (!quick) say("place"); },
    splash(x, z) { if (!still) begin(0.7, (t) => { for (let i = 0; i < 7; i++) { const a = (TAU * i) / 7; put(x + Math.cos(a) * t * 0.7, WATER + Math.max(0, 1.7 * t - 3.4 * t * t), z + Math.sin(a) * t * 0.7, 0.09 * (1 - smooth(0.35, 0.6, t)), DROP, 0.25); } }); },
    /** Another coast: what was set up stays behind on the old one */ home() { for (const l of lights) { l.m.show = false; pool.push(l.m); } lights = []; on = []; },
    update(dt, { lost = false, ended = false, waiting = false } = {}) {
      now += dt; asked = waiting; const dead = lost || ended; if (dead !== out) { out = dead; /* no hour yet: the line was lost before the first picture */ if (dead && stage.hour?.torch > 0.05) puff([...stage.land.torches.map((l) => [l.at[0], l.at[1] + 0.1, l.at[2]]), ...lights.map((l) => [l.x, 0.7, l.z])]); } flame = still ? (dead ? 0 : 1) : clamp(flame + (dead ? -dt / 0.5 : dt / 0.9)); stage.flame = flame; wet = still ? (lost ? 1 : 0) : clamp(wet + (lost ? dt / 1.6 : -dt / 1.2));
      swarm.begin(); flares.clear(); const list = on; on = []; for (const m of list) { m.t += dt; while (m.cues.length && m.cues[0].t <= m.t) { const c = m.cues.shift(); say(c.type, c.more); } if (m.t < m.T) { m.draw(m.t, m); on.push(m); } }
      lights.forEach((l, i) => { l.t += dt; const k = l.t < 0.28 ? 1 - l.t / 0.28 : 0; l.m.at.copy(M(l.x, k * k * 0.5, l.z, l.x * 5)); if (i < 4) flares.set(6 + i, l.x, 0.62, l.z + 0.05, 1.9, [0.6, 0.36, 0.13], flame * (0.12 + 0.75 * (stage.hour?.torch ?? 0))); });
      if (wet > 0) { const n = Math.round(190 * wet), grey = lin("a9c4d6"), T = still ? 3 : now; for (let i = 0; i < n; i++) { const z = 3 - 32 * wob(i, 11) ** 1.6, u = wob(i, 12), H = 9 + -z * 0.62, y = H - ((T * (9 + 2 * wob(i, 13)) + wob(i, 14) * H) % H), c = aim(u * 1.05, 0.5, z); put(c[0], WATER + y, z, 0.018 - z * 0.0009, grey, 0.12, 0, 0, 0.34 - z * 0.012); } }
      swarm.end();
    },
    dispose() { for (const l of [...lights.map((l) => l.m), ...pool]) l.drop(); },
  };
}
