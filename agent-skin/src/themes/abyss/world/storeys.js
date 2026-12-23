// The way down, composed. The rock on both sides is cut into storeys of 27 metres. There are only SLOTS of them, on a loop: one that is out of
// sight is taken away at one end and built anew at the other, from the dice, the biome of its depth and the mood. A dive keeps its recipes, so a
// rewind shows the same places again; the next dive leads somewhere else. The seabed is one piece more, with its own recipes, and the spires that
// stand on it, each as high as it likes.
//   storeys.update(drop)    every frame; builds for BUDGET milliseconds at the most
//   storeys.settle(drop)    builds what is in sight at once, for a boat that is simply put somewhere
//   storeys.dive()          the next dive is another place
import * as THREE from "three";
import { weave } from "../../../engine/weave.js";
import { HALO } from "./actors.js";
import { join } from "./merge.js";
import { RULES, shape, skinOf } from "./plants.js";
import { groundAt } from "./rock.js";
import { HEIGHT, W } from "./water.js";

const STOREY = 27, SLOTS = 6, LAST = Math.round((HEIGHT - 12) / STOREY), BUDGET = 2.2, V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), bell = (v, a, b, soft = 0.1) => THREE.MathUtils.smoothstep(v, a - soft, a + soft) * (1 - THREE.MathUtils.smoothstep(v, b - soft, b + soft));
const heightOf = (j) => HEIGHT - 6 - j * STOREY; // storey 0 stands in the surface

// ---- biomes: how much rock is covered, what grows on it, the tone of the rock, bubbles; and where in the depth they belong
let v = 0; // depth of the storey that asks, 0..1
const PLACES = {
  coral: { cover: 1.15, grows: { stag: 3, table: 2.2, brain: 1.6, fan: 1, tuft: 0.7 }, tone: [1.06, 0.98, 0.94], air: 0.3, weight: () => 1.5 * bell(v, -1, 0.28) },
  kelp: { cover: 0.9, grows: { kelp: 1.5, tuft: 1.2, stag: 0.6, fan: 0.8, brain: 0.4 }, tone: [0.88, 1.04, 0.84], air: 0.3, weight: () => 1.3 * bell(v, -1, 0.2, 0.05) },
  terraces: { cover: 1, grows: { table: 3.2, sponge: 1, whip: 0.7, stag: 0.5 }, tone: [1.04, 1.02, 0.92], air: 0.4, weight: () => bell(v, 0.1, 0.48) },
  fans: { cover: 1.05, grows: { fan: 3.4, whip: 0.9, sponge: 0.6, tuft: 0.4 }, tone: [0.98, 0.94, 1.02], air: 0.4, weight: (m) => (1.2 + m.read) * bell(v, 0.2, 0.75) },
  sponges: { cover: 1, grows: { sponge: 2.6, barrel: 1.5, tuft: 0.6, fan: 0.4 }, tone: [1.05, 0.98, 0.98], air: 0.5, weight: () => 1.1 * bell(v, 0.28, 0.95) },
  whips: { cover: 0.95, grows: { whip: 3, pen: 1.2, tuft: 0.5 }, tone: [0.92, 0.96, 1.04], air: 0.3, weight: () => bell(v, 0.4, 2) },
  lamps: { cover: 1, grows: { tuft: 2.6, pen: 2.2, fan: 0.6, whip: 0.6 }, tone: [0.86, 0.94, 1.08], air: 0.2, weight: (m) => (1.1 + 1.6 * m.edit) * bell(v, 0.45, 2) },
  bare: { cover: 0.28, grows: { tuft: 1, whip: 0.6, sponge: 0.5 }, tone: [0.80, 0.82, 0.86], air: 1, weight: (m) => (0.55 + 1.6 * m.run) * bell(v, 0.16, 2) },
  moorings: { cover: 0.6, grows: { sponge: 1.4, fan: 1.2, tuft: 0.8 }, tone: [0.94, 0.92, 0.88], air: 0.4, chains: true, weight: (m) => (0.5 + m.web) * bell(v, 0.12, 0.9) },
}, GROUNDS = {
  gardens: { cover: 1.1, grows: { fan: 1.6, tuft: 1.6, whip: 1.2, sponge: 1.2, pen: 0.8 }, vents: 1, weight: () => 1 }, meadow: { cover: 1, grows: { pen: 3, whip: 1.8, tuft: 1 }, vents: 1, weight: (m) => 0.9 + m.read }, lanterns: { cover: 1, grows: { tuft: 3, pen: 1.2, barrel: 0.8 }, vents: 2, weight: (m) => 0.9 + 1.5 * m.edit },
  vents: { cover: 0.55, grows: { tuft: 1.6, sponge: 1.2, whip: 0.6 }, vents: 5, weight: (m) => 0.8 + 2 * m.run }, barrels: { cover: 1, grows: { barrel: 2, sponge: 2, fan: 0.8 }, vents: 2, weight: () => 0.9 },
};

/** Points on a surface, by area. The sums are made once for a model, in small steps, and serve all its copies, however they stand. */
const fields = new Map();
function* fieldOf(mesh) {
  if (fields.has(mesh.geometry)) return fields.get(mesh.geometry); const g = mesh.geometry, at = g.attributes.position, ix = g.index, n = ix.count, p = new Float32Array(at.count * 3), sum = new Float32Array(n / 3), a = V(), b = V(), c = V(), local = new THREE.Matrix4().compose(mesh.position, mesh.quaternion, mesh.scale); let total = 0;
  for (let i = 0; i < at.count; i++) { a.fromBufferAttribute(at, i).applyMatrix4(local).toArray(p, i * 3); if (i % 5000 === 4999) yield; }
  for (let k = 0; k < n; k += 3) { a.fromArray(p, ix.getX(k) * 3); b.fromArray(p, ix.getX(k + 1) * 3).sub(a); c.fromArray(p, ix.getX(k + 2) * 3).sub(a); sum[k / 3] = total += b.cross(c).length() / 2; if (k % 15000 === 14997) yield; }
  const f = { p, ix, sum, total }; fields.set(g, f); return f;
}
/** A band of plants: one instanced mesh for each kind, filled again and again. */
function buildBed(group, share = 1) {
  const beds = new Map(); return {
    begin() { for (const b of beds.values()) b.n = 0; },
    add(kind, m, hue, w) { let b = beds.get(kind); if (!b) { const most = Math.ceil(RULES[kind].most * share), src = shape(kind), g = new THREE.BufferGeometry(); g.setIndex(src.index); for (const k of ["position", "normal", "uv"]) g.setAttribute(k, src.attributes[k]); g.setAttribute("aTint", new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4)); const o = new THREE.InstancedMesh(g, skinOf(kind), most); o.frustumCulled = false; group.add(o); beds.set(kind, (b = { o, tint: g.attributes.aTint, n: 0, most })); } if (b.n >= b.most) return; b.o.setMatrixAt(b.n, m); b.tint.setXYZW(b.n, hue[0], hue[1], hue[2], w); b.n++; },
    end() { for (const b of beds.values()) { b.o.count = b.n; b.o.visible = b.n > 0; if (!b.n) continue; b.o.instanceMatrix.clearUpdateRanges(); b.o.instanceMatrix.addUpdateRange(0, b.n * 16); b.o.instanceMatrix.needsUpdate = true; b.tint.clearUpdateRanges(); b.tint.addUpdateRange(0, b.n * 4); b.tint.needsUpdate = true; } },
  };
}
/** The end of a rock: the cliff once more, drawn in to a blunt peak at its top. */
const peakOf = (mesh) => { const g = mesh.geometry.clone(), at = mesh.geometry.attributes.position, p = new Float32Array(at.count * 3), q = V(); for (let i = 0; i < at.count; i++) { q.fromBufferAttribute(at, i); const k = Math.sqrt(Math.max(0, 1 - Math.max(0, (q.y + 0.35) / 1.35) ** 2)) * 0.96 + 0.04; p.set([q.x * k, q.y, q.z * k], i * 3); } g.setAttribute("position", new THREE.BufferAttribute(p, 3)); return g; };
/** Even light for a shape that has none baked in: bright on top, dim below. */
const evenly = (g) => { const n = g.attributes.normal, a = new Float32Array(n.count * 2); for (let i = 0; i < n.count; i++) a.set([0.55 + 0.4 * n.getY(i), 0.85], i * 2); g.setAttribute("_light", new THREE.BufferAttribute(a, 2)); return g; };
// A heavy chain that hangs through a storey, with a weed-grown float line beside it: somebody has worked here once.
const chain = () => { const all = [], M = new THREE.Matrix4(); for (let i = 0; i < 62; i++) { const g = new THREE.TorusGeometry(0.34, 0.095, 5, 9).scale(0.72, 1.15, 1); g.deleteAttribute("uv"); g.applyMatrix4(M.makeRotationY((i % 2) * 1.5708 + i * 0.05).setPosition(Math.sin(i * 0.16) * 0.35, i * 0.60 - 18.6, Math.cos(i * 0.13) * 0.3)); all.push(g.toNonIndexed()); } return evenly(join(all)); };
// A smoker on the seabed: crusty pipes that lean on each other, open at the top.
const smoker = () => { const d = weave.dice("smoker"), all = []; for (let i = 0; i < 6; i++) { const h = i ? d.of(0.8, 2.3) : 3.4, r = i ? d.of(0.22, 0.42) : 0.62, a = i * 2.4, g = new THREE.CylinderGeometry(r * 0.42, r, h, 11, 9, true), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const y = p.getY(k) / h + 0.5, w = Math.atan2(p.getZ(k), p.getX(k)), f = 1 + 0.20 * Math.sin(y * 21 + i * 3) * Math.sin(w * 3 + y * 4) + 0.12 * Math.sin(w * 7 + y * 31); p.setXYZ(k, p.getX(k) * f + (i ? Math.cos(a) * (0.62 - 0.22 * y) : 0), (y * h) - 0.3, p.getZ(k) * f + (i ? Math.sin(a) * (0.62 - 0.22 * y) : 0)); } g.computeVertexNormals(); g.deleteAttribute("uv"); all.push(g.toNonIndexed()); } return evenly(join(all)); };

export function buildStoreys(world, rock, { shoals, halos }) {
  const { cliffs, bottom, solid } = rock, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), T = new THREE.Quaternion(), S = V(), P = V(), N = V(), D = V(), a = V(), b = V(), c = V(), links = chain(), pipe = smoker(), old = rock.steelM, peak = peakOf(cliffs.cliff); let dive = 1;
  const biomeOf = weave.chain("biomes", Object.fromEntries(Object.entries(PLACES).map(([k, p]) => [k, { least: 1, most: 2, weight: p.weight }]))), groundOf = weave.bag(2), featureOf = weave.bag(2);

  /** Sows `tries` seeds on a mesh that stands at `at` in its group. Seeds that fall together in one patch are of one kind, as on a real reef. */
  function* sow(bed, mesh, at, tries, place, d, keep = null) {
    const f = yield* fieldOf(mesh), { p, ix, sum, total } = f, flip = at.determinant() < 0 ? -1 : 1, ph = [d.of(0, 6), d.of(0, 6), d.of(0, 6)], names = Object.keys(place.grows), all = names.reduce((s, k) => s + place.grows[k], 0), px = d.of(0, 9), lush = (1 - place.cover) * 1.9;
    for (let j = 0; j < tries; j++) {
      if (j % 90 === 89) yield; const r = d() * total; let lo = 0, hi = sum.length - 1; while (lo < hi) { const q = (lo + hi) >> 1; if (sum[q] < r) lo = q + 1; else hi = q; }
      a.fromArray(p, ix.getX(lo * 3) * 3).applyMatrix4(at); b.fromArray(p, ix.getX(lo * 3 + 1) * 3).applyMatrix4(at).sub(a); c.fromArray(p, ix.getX(lo * 3 + 2) * 3).applyMatrix4(at).sub(a); N.crossVectors(b, c).multiplyScalar(flip).normalize(); let u = d(), w = d(); if (u + w > 1) { u = 1 - u; w = 1 - w; } P.copy(a).addScaledVector(b, u).addScaledVector(c, w);
      if (keep) { if (!keep(P, N, d)) continue; } else { const l = Math.hypot(P.x, P.z); if ((-P.x * N.x - P.z * N.z) / l + N.y * 0.35 < -0.05 || (Math.abs(P.x) < 11 && P.z > -14)) continue; }
      const patch = Math.sin(P.x * 0.9 + P.y * 0.35 + ph[0]) + Math.sin(P.y * 0.8 + P.z * 0.7 + ph[1]) + Math.sin(P.z * 0.5 - P.x * 0.4 + ph[2]); if (patch < d.of(-1.6, 1.3) + lush) continue;
      const cell = Math.sin(Math.floor(P.x * 0.21 + px) * 12.99 + Math.floor(P.y * 0.21 + px) * 78.23 + Math.floor(P.z * 0.21) * 37.7) * 43758.5; let pickAt = (d.odds(0.72) ? cell - Math.floor(cell) : d()) * all, kind = names[0]; for (const k of names) if ((pickAt -= place.grows[k]) <= 0) { kind = k; break; } if (N.y < RULES[kind].level) kind = N.y < 0.12 ? "fan" : d.odds(0.5) ? "sponge" : "fan"; if (N.y < RULES[kind].level) continue;
      put(bed, kind, P, N, d, 1);
    }
  }
  const put = (bed, kind, at, n, d, big) => { const r = RULES[kind], size = r.size[0] * 0.75 + (r.size[1] - r.size[0] * 0.75) * d() ** 2 * big, hue = d.pick(r.hues), k = d.of(0.75, 1.2); D.copy(n).lerp(UP, kind === "kelp" ? 1 : kind === "fan" ? 0.35 : 0.55).normalize(); Q.setFromUnitVectors(UP, D); T.setFromAxisAngle(UP, kind === "fan" ? d.of(-0.9, 0.9) : d.of(0, 6.28)); bed.add(kind, M.compose(at, Q.multiply(T), S.set(size * d.of(0.85, 1.15), size, size * d.of(0.85, 1.15))), [hue[0] * k, hue[1] * k * d.of(0.9, 1.1), hue[2] * k], d()); };

  // ---- the storeys
  const slots = Array.from({ length: SLOTS }, (_, k) => {
    const g = new THREE.Group(), beds = new THREE.Group(), tone = new THREE.Color(1, 1, 1), skin = rock.skin(tone), piece = (kind, tip) => { const h = new THREE.Group(), o = cliffs[kind].clone(); if (tip) o.geometry = peak; o.material = skin; h.add(o); h.visible = false; g.add(h); return { h, o }; }; g.visible = false; world.add(g); g.add(beds);
    const lines = [0, 1].map(() => { const o = new THREE.Mesh(links, old); o.visible = false; g.add(o); return o; });
    return { k, g, tone, cliff: Array.from({ length: 4 }, () => piece("cliff")), shelf: [0, 1].map(() => piece("cliff", true)), arch: piece("arch"), lines, bed: buildBed(beds), beds, up: [], j: null, of: null, job: null };
  });
  const stand = (s, { h, o }, x, y, z, turn, size = 1, flip = 1, roll = 0, thin = 1) => { h.position.set(x, y, z); h.rotation.set(0, turn, roll); h.scale.set(size * flip * thin, size, size * thin); s.up.push({ h, reach: 20 * size + 0.6 * (13 - z) }); h.updateMatrix(); return { o, m: new THREE.Matrix4().copy(h.matrix) }; };
  const clear = (s) => { for (const p of [...s.cliff, ...s.shelf, s.arch]) p.h.visible = false; for (const l of s.lines) l.visible = false; s.up.length = 0; s.bed.begin(); s.bed.end(); };
  function* compose(s) {
    const d = weave.dice("storey", dive, s.j); const deep = (v = s.j / LAST), name = biomeOf(dive * 100 + s.j), place = PLACES[name], top = s.j === 0; s.biome = name; s.tone.setRGB(...place.tone).multiplyScalar(d.of(0.9, 1.08)); s.bed.begin();
    // One side may stand back, so that the water opens and the far rock shows. Never at the surface, never on both sides.
    const back = !top && d.odds(0.26) ? (d.odds(0.5) ? -1 : 1) : 0, used = { n: 0 }, next = () => s.cliff[used.n++], near = [];
    for (const side of [-1, 1]) { const away = side === back ? 1 : 0, k = d.odds(0.5) ? 1 : -1, x = side < 0 ? -d.of(27, 32) : d.of(30, 35); near.push(stand(s, next(), side * (Math.abs(x) + away * d.of(5, 9)), side * -d.of(1.5, 7), -d.of(20, 25.5) - away * d.of(8, 13), -side * d.of(0.86, 1.14), d.of(0.98, 1.08) + away * 0.25, k, k * d.of(0.02, 0.09))); }
    if (!top) for (const side of [-1, 1]) stand(s, next(), side * d.of(45, 64), d.of(-4, 4), -d.of(58, 74), -side * d.of(0.45, 0.72), d.of(1.4, 1.7), d.odds(0.5) ? 1 : -1, d.of(-0.06, 0.06));
    yield; const what = top ? "arch" : featureOf(weave.dice("feature", dive, s.j), [["arch", 1.4], ["shelf", 1.6], ["plain", 1.2]]), side = back ? -back : d.odds(0.5) ? 1 : -1, extra = [];
    if (what === "arch") extra.push(stand(s, s.arch, side * d.of(39, 47), top ? -20 : d.of(-8, 8), -d.of(42, 52), -side * d.of(0.45, 0.72), d.of(1.0, 1.35), d.odds(0.5) ? 1 : -1, d.of(-0.08, 0.08)));
    if (what === "shelf") for (let i = 0; i < 2; i++) extra.push(stand(s, s.shelf[i], side * (i ? -1 : 1) * d.of(27, 31), d.of(-9, 9), -d.of(25, 33), -side * (i ? -1 : 1) * d.of(0.3, 0.9), d.of(0.34, 0.5), 1, side * (i ? -1 : 1) * d.of(1.15, 1.45)));
    if (place.chains) for (const [i, l] of s.lines.entries()) { l.visible = i === 0 || d.odds(0.5); const z = -d.of(13, 23); l.position.set((i ? -side : side) * d.of(0.54, 0.66) * (13 - z), 0, z); l.rotation.set(d.of(-0.05, 0.05), d.of(0, 6), d.of(-0.06, 0.06)); }
    const thick = 0.75 + 0.5 * d(); for (const n of near) { yield; yield* sow(s.bed, n.o, n.m, Math.round(900 * thick), place, d); } for (const e of extra) { yield; yield* sow(s.bed, e.o, e.m, what === "arch" ? 220 : 160, place, d); } s.bed.end();
    [0, 1].forEach((i) => { const on = d.odds(0.35 + 0.6 * place.air), x = (i ? 1 : -1) * d.of(11.5, 20); W.uCol.value[s.k * 2 + i].set(x, heightOf(s.j) - 14 + d.of(-5, 8), -d.of(18, 30), on ? d.of(0.22, 0.45) + 0.25 * place.air : 0); });
    shoals.settle(s.k, heightOf(s.j), deep, d, back);
  }

  // ---- the seabed
  const floor = { of: null, job: null, bed: buildBed(bottom, 1.6), biome: null }, pipes = Array.from({ length: 5 }, () => { const o = new THREE.Mesh(pipe, rock.rockM); o.visible = false; bottom.add(o); return { o, on: 0, hot: V() }; });
  function* lay() {
    const d = weave.dice("floor", dive), name = groundOf(weave.dice("ground", dive), Object.entries(GROUNDS).map(([k, g]) => [k, g.weight(weave.mood)])), place = GROUNDS[name], flip = d.odds(0.5) ? -1 : 1; floor.biome = name; bottom.scale.x = flip; W.uFlip.value = flip; bottom.updateMatrixWorld(true); floor.bed.begin(); floor.bed.end(); yield;
    const one = new THREE.Matrix4();
    yield* sow(floor.bed, solid.ridge, one, 300, place, d); yield; yield* sow(floor.bed, solid.rocks, one, 190, place, d); yield; yield* sow(floor.bed, solid.wreck, one, 240, place, d, (q, n, e) => n.y > 0.5 || e.odds(0.25)); yield; yield* sow(floor.bed, solid.seabed, one, 620, place, d, (q) => q.z < -12 && q.z > -52 && q.x > -34 && q.x < 42); yield;
    // gardens in the band just above the console, and the smokers between them
    const names = Object.keys(place.grows), spots = [[-1, d.int(3, 5)], [1, d.int(4, 6)]].flatMap(([side, n]) => Array.from({ length: n }, (_, i) => [side * d.of(6, 23), -d.of(6.5, 17.5), d.of(1, 2.9)])); for (const [x, z, r] of spots) { const main = d.pick(names); for (let i = 0; i < 9 * r * place.cover; i++) { const w = d.of(0, 6.283), f = d() ** 0.8; P.set(x + Math.cos(w) * f * r * 1.3, 0, z + Math.sin(w) * f * r); if (Math.abs(P.x) < 4 && P.z > -9) continue; P.y = groundAt(P.x, P.z) - 0.04; put(floor.bed, d.odds(0.7) ? main : d.pick(names), P, UP, d, 1.7 - 1.25 * f); } yield; }
    pipes.forEach((p, i) => { p.o.visible = i < place.vents; if (!p.o.visible) { p.on = 0; if (i < 4) W.uCol.value[12 + i].w = 0; return; } const side = i % 2 ? -1 : 1, x = side * d.of(9.5, 21), z = -d.of(17, 27), y = groundAt(x, z), k = d.of(0.75, 1.25); p.o.position.set(x, y, z); p.o.rotation.set(0, d.of(0, 6), 0); p.o.scale.setScalar(k); p.on = d.of(0.7, 1); p.hot.set(x, y + 3.2 * k, z); if (i < 4) W.uCol.value[12 + i].set(x * flip, y + 3.0 * k, z + world.position.z, 1); }); floor.bed.end(); shoals.settle(SLOTS, 6, 1, d, 0);
  }

  // ---- spires: thin rock from the seabed up, a pile of turned copies with a peak on top. Always far off; they are changed while the boat is high.
  const spires = { of: null, up: [] }, stone = rock.skin(new THREE.Color(0.94, 0.97, 1)), copies = [], copy = (n, tip) => { while (copies.length <= n) { const h = new THREE.Group(), o = cliffs.cliff.clone(); o.material = stone; h.add(o); h.visible = false; world.add(h); copies.push({ h, o, body: o.geometry }); } const c = copies[n]; c.o.geometry = tip ? peak : c.body; return c.h; };
  const raise = () => {
    const d = weave.dice("spires", dive), many = d.int(3, 4); let n = 0; for (const c of copies) c.h.visible = false; spires.of = dive; spires.up.length = 0;
    for (let i = 0; i < many; i++) { const top = 20 + (HEIGHT - 85) * ((i + d.of(0.15, 0.85)) / many), side = d.of(0.10, 0.50), z = -d.of(60, 72) - 26 * (1 - side / 0.5), x = (i % 2 ? 1 : -1) * side * -z, slim = d.of(0.20, 0.46), lean = d.of(-0.09, 0.09); /* those in the middle stand behind the wreck */ for (let y = top - 17, j = 0; y > -24; y -= 25, j++) { const h = copy(n++, !j), k = slim * Math.min(1.9, 1 + j * 0.16); h.position.set(x + lean * (top - y) + d.of(-1.4, 1.4), y, z + d.of(-1, 1)); h.rotation.set(0, d.of(-0.55, 0.55), lean + d.of(-0.08, 0.08)); /* the model has no back */ h.scale.set((j % 2 ? 1 : -1) * k * d.of(0.85, 1.25), 0.98, k * d.of(1.2, 1.8)); spires.up.push(h); } }
  };

  // ---- when
  const run = (job, until) => { while (performance.now() < until) if (job.next().done) return true; return false; }, seen = (s, drop) => { const y = heightOf(s.j) + drop; return Math.abs(y) < 80; };
  const plan = (drop) => {
    const mid = (HEIGHT - 6 + drop) / STOREY, first = Math.min(Math.max(0, LAST + 1 - SLOTS), Math.max(0, Math.round(mid - (SLOTS - 1) / 2)));
    for (let j = first; j < first + SLOTS; j++) { const s = slots[j % SLOTS]; if (s.j === j && s.of === dive) continue; if (s.j !== null && s.j === j && seen(s, drop)) continue; /* a new dive may not change what the pilot looks at */ clear(s); s.j = j; s.of = dive; s.g.position.y = heightOf(j); s.job = compose(s); }
    if (spires.of !== dive && (drop < -225 || spires.of === null)) raise();
    if (floor.of !== dive && drop < -76) { floor.of = dive; floor.job = lay(); }
  };
  const near = (drop) => slots.filter((s) => s.job).sort((p, q) => Math.abs(heightOf(p.j) + drop) - Math.abs(heightOf(q.j) + drop));
  return {
    slots, floor, get dives() { return dive; }, dive() { dive++; },
    settle(drop) { if (floor.of === null || drop < -76) { floor.of = dive; floor.job = lay(); } plan(drop); for (const s of near(drop)) if (Math.abs(heightOf(s.j) + drop) < 50) { while (!s.job.next().done); s.job = null; } if (drop > -90) { while (floor.job && !floor.job.next().done); floor.job = null; } },
    update(drop, time) {
      plan(drop); const until = performance.now() + BUDGET; for (const s of near(drop)) { if (!run(s.job, until)) break; s.job = null; } if (floor.job && !near(drop).length && run(floor.job, until)) floor.job = null;
      for (const s of slots) if (s.j !== null) { const y = heightOf(s.j) + drop; s.g.visible = y > -90 && y < 90; if (!s.g.visible) continue; s.beds.visible = Math.abs(y) < 46; for (const p of s.up) p.h.visible = Math.abs(y + p.h.position.y) < p.reach; } /* reach: what the window can show at its distance */ bottom.visible = drop > -76; for (const h of spires.up) h.visible = Math.abs(h.position.y + drop) < 20 - 0.6 * (h.position.z - 13);
      const vent = W.uVent.value; pipes.forEach((p, i) => { if (i >= 4) return; const g = W.uGlowP.value[i], on = bottom.visible ? p.on * (0.7 + 1.3 * vent) * (0.86 + 0.14 * Math.sin(time * 3.1 + i * 2) * Math.sin(time * 1.7 + i)) : 0; g.set(p.hot.x * bottom.scale.x, p.hot.y + drop + 0.2, p.hot.z + world.position.z, on * 1.6); W.uGlowC.value[i].setRGB(1.0, 0.42, 0.13); if (on) halos.set(HALO.vent + i, D.set(g.x, g.y, g.z), 1.1, 0.9 * on, 0.34 * on, 0.10 * on); else halos.off(HALO.vent + i); });
    },
  };
}
