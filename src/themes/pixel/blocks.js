// The world of blocks: what stands where (World), what a block looks like (BLOCKS), boxes that are no blocks (Models), and how both become triangles.
// Nothing here knows the time of day or the agent.
import * as THREE from "three";
import { hex, layer, rng, tiles } from "./tex.js";

export const BLOCKS = [null], id = {};
const def = (name, faces, more = {}) => { id[name] = BLOCKS.length; const f = typeof faces === "string" ? { all: faces } : faces; BLOCKS.push({ name, faces: [f.px ?? f.side ?? f.all, f.nx ?? f.side ?? f.all, f.top ?? f.all, f.bottom ?? f.top ?? f.all, f.front ?? f.side ?? f.all, f.nz ?? f.side ?? f.all].map((n) => layer[n]), ...more }); };
def("grass", { top: "grass_top", side: "grass_side", bottom: "dirt" }); for (const n of ["dirt", "stone", "cobble", "pale", "oak", "spruce", "sand", "gravel", "ore_coal", "ore_iron", "ore_gold", "ore_gem", "obsidian", "brick"]) def(n, n);
def("log", { top: "log_top", side: "log" }); def("logx", { px: "log_top", nx: "log_top", all: "log" }); def("birch", { top: "log_top", side: "birch" }); def("leaves", "leaves", { cut: true });
def("lamp", "lamp", { glow: 0.5 }); def("portal", "portal", { cut: true, clear: true, glow: 1.1 }); for (const n of ["tall", "poppy", "daisy", "blue"]) def(n, n, { plant: true });
/** How much a block shines by itself, by texture */
export const GLOW = new Float32Array(tiles.length); BLOCKS.forEach((b) => b?.glow && b.faces.forEach((l) => { GLOW[l] = b.glow; }));
const mean = (l) => { const d = tiles[l], a = [0, 0, 0]; let n = 0; for (let i = 0; i < 1024; i += 4) if (d[i + 3] > 9) { for (let k = 0; k < 3; k++) a[k] += (d[i + k] / 255) ** 2.2; n++; } return a.map((v) => v / Math.max(1, n)); };
/** For the light: colour of each block at the side and on top, and how solid it is */
export const palette = () => { const p = new Float32Array(64 * 2 * 4); BLOCKS.forEach((b, i) => { if (!b) return; p.set([...mean(b.faces[4]), b.plant || b.clear ? 0 : b.cut ? 0.55 : 1], i * 4); p.set([...mean(b.faces[2]), 0], (64 + i) * 4); }); return p; };

export class World {
  constructor(x0, y0, z0, w, h, d) { Object.assign(this, { x0, y0, z0, w, h, d, v: new Uint8Array(w * h * d) }); }
  i(x, y, z) { x -= this.x0; y -= this.y0; z -= this.z0; return x < 0 || y < 0 || z < 0 || x >= this.w || y >= this.h || z >= this.d ? -1 : x + this.w * (y + this.h * z); }
  get(x, y, z) { const i = this.i(x, y, z); return i < 0 ? 0 : this.v[i]; }
  set(x, y, z, b) { const i = this.i(x, y, z); if (i >= 0) this.v[i] = typeof b === "string" ? id[b] : b; }
  fill(x, y, z, X, Y, Z, b) { for (let k = z; k <= Z; k++) for (let j = y; j <= Y; j++) for (let i = x; i <= X; i++) this.set(i, j, k, typeof b === "function" ? b(i, j, k) ?? this.get(i, j, k) : b); }
  top(x, z) { for (let y = this.y0 + this.h - 1; y >= this.y0; y--) { const b = this.get(x, y, z); if (b && !BLOCKS[b].plant) return y; } return this.y0; }
  tree(x, y, z, h, r, seed = 1, trunk = "log") { const R = rng(seed); for (let j = y + h - 3; j <= y + h + 1; j++) { const q = j > y + h - 1 ? r - 1 : r; for (let a = -q; a <= q; a++) for (let b = -q; b <= q; b++) if (!(Math.abs(a) === q && Math.abs(b) === q && (j > y + h - 1 || R() < 0.5)) && !this.get(x + a, j, z + b)) this.set(x + a, j, z + b, "leaves"); } for (let j = y; j < y + h; j++) this.set(x, j, z, trunk); }
}

/** Corners and triangles. lit: true when its light is worked out (every corner then has a place in the light, see light.js) */
export class Soup {
  constructor() { this.p = []; this.bp = []; this.n = []; this.u = []; this.l = []; this.s = []; this.k = []; this.ix = []; this.part = 0; }
  get count() { return this.p.length / 3; }
  quad(o, a, b, n, uv, l, k = 1, soft = 0) {
    const s = this.count, e = 0.04; for (let j = 0; j <= k; j++) for (let i = 0; i <= k; i++) { const s0 = i / k, t0 = j / k, s1 = Math.min(1 - e, Math.max(e, s0)), t1 = Math.min(1 - e, Math.max(e, t0)); for (let q = 0; q < 3; q++) { this.p.push(o[q] + a[q] * s0 + b[q] * t0); this.bp.push(o[q] + a[q] * s1 + b[q] * t1 + n[q] * 0.012); this.n.push(n[q]); } this.u.push(uv[0] + (uv[2] - uv[0]) * s0, uv[3] + (uv[1] - uv[3]) * t0); this.l.push(l); this.s.push(soft); this.k.push(this.part); }
    for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) { const c = s + j * (k + 1) + i; this.ix.push(c, c + 1, c + k + 2, c, c + k + 2, c + k + 1); }
  }
  geometry() { const g = new THREE.BufferGeometry(), f = (name, a, n) => g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(a), n)); f("position", this.p, 3); f("normal", this.n, 3); f("uv", this.u, 2); f("ly", this.l, 1); f("soft", this.s, 1); f("part", this.k, 1); g.setIndex(new THREE.BufferAttribute(this.count > 65535 ? new Uint32Array(this.ix) : new Uint16Array(this.ix), 1)); return g; }
}
const FACES = [ // origin, right, up, normal as seen from outside
  [[1, 0, 1], [0, 0, -1], [0, 1, 0], [1, 0, 0]], [[0, 0, 0], [0, 0, 1], [0, 1, 0], [-1, 0, 0]], [[0, 1, 1], [1, 0, 0], [0, 0, -1], [0, 1, 0]], [[0, 0, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0]], [[0, 0, 1], [1, 0, 0], [0, 1, 0], [0, 0, 1]], [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, -1]] ];

/** Blocks to faces, slice by slice, so that it can be done while the picture goes on. eyes: [least x, most x] of the camera, y, z. Gives { front: what can be seen, back: what only throws a shadow } */
export function* mesh(world, { eyes: [ex0, ex1], y: ey, z: ez, water }) {
  const front = new Soup(), back = new Soup(), mirror = 2 * water - ey, R = rng(5), opaque = (b) => b && !BLOCKS[b].cut && !BLOCKS[b].plant, mid = (ex0 + ex1) / 2;
  for (let z = world.z0; z < world.z0 + world.d; z++) {
    if (z % 6 === 0) yield null;
    for (let y = world.y0; y < world.y0 + world.h; y++) for (let x = world.x0; x < world.x0 + world.w; x++) {
      const b = world.get(x, y, z); if (!b) continue; const B = BLOCKS[b], dx = x + 0.5 - mid, dy = y + 0.5 - ey, dz = z + 0.5 - ez, dist = Math.hypot(dx, dy, dz), seen = dz < 1.5 && (dist < 7 || -dz / Math.hypot(dx, dz) > 0.34);
      if (B.plant) { const jx = (R() - 0.5) * 0.3, jz = (R() - 0.5) * 0.3, h = b === id.tall ? 0.95 : 0.9; for (const [a, c] of [[0.1, 0.8], [0.9, -0.8]]) (seen ? front : back).quad([x + a + jx, y, z + 0.1 + jz], [c, 0, 0.8], [0, h, 0], [0, 1, 0], [0, 0, 1, 1], B.faces[0], 1, 1); continue; }
      for (let f = 0; f < 6; f++) {
        const [o, a, c, n] = FACES[f], q = world.get(x + n[0], y + n[1], z + n[2]); if (opaque(q) || (q === b && B.cut)) continue;
        const toward = f === 0 ? ex1 > x + 1 : f === 1 ? ex0 < x : f === 2 ? ey > y + 1 : f === 3 ? mirror < y || ey < y : f === 4 ? ez > z + 1 : ez < z, at = [x + o[0], y + o[1], z + o[2]];
        if ((toward || B.cut) && seen) front.quad(at, a, c, n, [0, 0, 1, 1], B.faces[f], dist < 11 ? 5 : dist < 22 ? 3 : dist < 40 ? 2 : 1); else if (dist < 70) back.quad(at, a, c, n, [0, 0, 1, 1], B.faces[f]);
      }
    }
  }
  return { front, back };
}

const V = (x, y, z) => new THREE.Vector3(x, y, z);
/** Models of boxes, sizes in sixteenths of a block. paint(face, x, y, w, h) gives [r, g, b]; the pixels of all of them lie in one picture. fine: pixels in a sixteenth of a block */
export class Skin {
  constructor(size = 1024) { this.S = size; this.d = new Uint8Array(size * size * 4); this.x = this.y = this.row = 0; this.cache = new Map(); this.map = new THREE.DataTexture(this.d, size, size, THREE.RGBAFormat); this.map.internalFormat = "SRGB8_ALPHA8"; this.map.magFilter = this.map.minFilter = THREE.LinearFilter; this.map.needsUpdate = true; }
  // every piece has a border of its own colours, so that its edge can be smoothed without its neighbour in it
  place(w, h, f) {
    if (this.x + w + 2 > this.S) { this.x = 0; this.y += this.row + 2; this.row = 0; } if (this.y + h + 2 > this.S) throw new Error("The picture of the models is full."); const X = this.x + 1, Y = this.y + 1; this.x += w + 2; this.row = Math.max(this.row, h); const px = [];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) px.push(f(i, j) ?? [0, 0, 0, 0]); for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) { const c = px[Math.min(h - 1, Math.max(0, j)) * w + Math.min(w - 1, Math.max(0, i))], k = ((Y + j) * this.S + X + i) * 4; this.d[k] = c[0]; this.d[k + 1] = c[1]; this.d[k + 2] = c[2]; this.d[k + 3] = c[3] ?? 255; }
    this.map.needsUpdate = true; return [X / this.S, Y / this.S, (X + w) / this.S, (Y + h) / this.S];
  }
  flat(c) { const k = c.join(); if (!this.cache.has(k)) this.cache.set(k, this.place(1, 1, () => c)); return this.cache.get(k); }
}
export class Models {
  constructor(skin) { this.skin = skin; this.soup = new Soup(); }
  set part(n) { this.soup.part = n; }
  box(m, x, y, z, w, h, d, paint, { soft = 0, skip = [], split = 1, fine = 1 } = {}) {
    const s = 1 / 16, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]], N = new THREE.Matrix3().getNormalMatrix(m);
    FACES.forEach(([o, a, b, n], f) => { if (skip.includes(f)) return; const [fw, fh] = dims[f].map((q) => Math.max(1, Math.round(q * fine))), uv = Array.isArray(paint) ? this.skin.flat(paint) : this.skin.place(fw, fh, (i, j) => paint("RLUDFB"[f], i, j, fw, fh)), at = (v) => V((x + v[0] * w) * s, (y + v[1] * h) * s, (z + v[2] * d) * s).applyMatrix4(m), O = at(o), A = at([o[0] + a[0], o[1] + a[1], o[2] + a[2]]).sub(O), B = at([o[0] + b[0], o[1] + b[1], o[2] + b[2]]).sub(O); this.soup.quad(O.toArray(), A.toArray(), B.toArray(), V(...n).applyMatrix3(N).normalize().toArray(), uv, 0, split, soft); });
  }
  /** A flat picture of pixels with thickness, like a thing in the hand */
  sprite(m, rows, pal, { thick = 1, soft = 0 } = {}) { const h = rows.length, at = (x, y) => (rows[y]?.[x] && rows[y][x] !== "." ? rows[y][x] : null); for (let y = 0; y < h; y++) for (let x = 0; x < rows[y].length; x++) { const c = at(x, y); if (!c) continue; const skip = []; if (at(x + 1, y)) skip.push(0); if (at(x - 1, y)) skip.push(1); if (at(x, y - 1)) skip.push(2); if (at(x, y + 1)) skip.push(3); this.box(m, x, h - 1 - y, 0, 1, 1, thick, hex(pal[c]), { skip, soft }); } }
}
