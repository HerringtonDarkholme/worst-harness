// The way into Falling Blocks. The old picture is cast into thick glass, in the shapes and the colours of the game's own pieces (themes/blocks/glass.js), packed without a gap but for one open
// column. So it stands for as long as it must, now and then a piece comes forward and goes back, and over the column a long piece is moved to and fro by an unseen hand (aim.js). When the cabinet is ready it falls into the column: the four lowest rows are
// full, a light runs along them and they are gone. Nothing carries what stood above them now, so it falls too. Behind it the cabinet is there already, and plays: this picture is clear
// wherever there is no glass, only the shadows of the pieces lie on the cabinet.
import { COMMON, FULL, OVER } from "./gpu.js";
import { aimed, aims, ENTERS, IN, LANDS, QUICK, STRAIGHT } from "./aim.js";
import { bag, shades, SHAPES, sizeOf, turn as turned } from "../../themes/blocks/shapes.js";

const ROWS = 9, FAR = 24, G = 0.022, R = 0.085, GRAIN = 20, WIDE = Math.round(4.5 * GRAIN), FLOATS = 28, LOOKS = ["read", "search", "edit", "bash", "web", "agent", "skill"], PULL = 84, HANGS = ROWS - 4.25, BEFORE = 1.6, PACE = 34, WAIT = 0.10, EVERY = 0.42; // rows of the well | the eye, in squares before it | gap and roundness of a piece | points of a square in the table of outlines | gravity, in squares; how high the long piece hangs while it is aimed, and how far before the others; how fast the light runs; how long the full rows are seen; a piece stirs so often
const WORLD = `${COMMON}
// k0: a square as a share of the height, columns, middle of the well x, y | k1: how far the wall behind the pieces is gone, the same for the open column above a height, light in the rows, where the open column is | k2: how far the rows are gone, that height, how many pieces, the glass comes
struct Piece { at: vec3f, layer: f32, turn: vec4f, size: vec2f, home: vec2f, color: vec3f, dims: f32, picture: f32, tint: f32, heart: f32, fresh: f32, core: vec2f, seed: f32, gap: f32, came: f32, clear: f32, solid: f32, none: f32 }
fn place(uv: vec2f) -> vec2f { return vec2f((uv.x - .5) * u.aspect, .5 - uv.y) / u.k[0].x + u.k[0].zw; } // a point of the window in squares of the well
fn seen(p: vec2f) -> vec2f { let q = (p - u.k[0].zw) * u.k[0].x; return vec2f(q.x / u.aspect + .5, .5 - q.y); }
fn front(x: f32) -> f32 { let m = floor(x) + .5 + (fract(x) - .5) * .3; return u.k[2].x * (u.k[0].y + 3.) - abs(m - u.k[1].w - .5); } // how long ago the light passed this column, in squares. They go one after another
fn cleared(x: f32) -> f32 { return smoothstep(.1, 1.5, front(x)); }
fn shine(x: f32) -> f32 { let d = front(x); return u.k[1].z * smoothstep(-1.1, .2, d) * (1. - smoothstep(.2, 1.6, d)); }
`;
const FULLROWS = 4; // the long piece is four high
const WELL = `${WORLD} ${FULL}
@group(0) @binding(1) var s: sampler; @group(0) @binding(2) var old: texture_2d<f32>; @group(0) @binding(4) var<storage, read> all: array<Piece>; @group(0) @binding(5) var shape: texture_2d_array<f32>;
// Behind the glass: the old picture on a wall, until the long piece comes. Then nothing but the shadows of the pieces
@fragment fn well(v: Full) -> @location(0) vec4f { let p = place(v.uv); let inside = step(abs(p.x - u.k[1].w - .5), .5); let gone = mix(u.k[1].x, u.k[1].y * step(u.k[2].y, p.y), inside);
  var light = 1.; let many = u32(u.k[2].z); let q = p + vec2f(-.28, .42); for (var i = 0u; i < many; i++) { let b = all[i]; let m = q - b.at.xy; let R2 = dot(b.size, b.size) * .3 + .8; if (dot(m, m) > R2) { continue; } let w = b.turn; let l = vec2f(1. - 2. * (w.y * w.y + w.z * w.z), 2. * (w.x * w.y + w.w * w.z)); let g = l / max(length(l), .01); let e = vec2f(dot(m, g), dot(m, vec2f(-g.y, g.x))) + b.size * .5; let away = max(max(-.25 - e.x, e.x - 4.2), max(-.25 - e.y, e.y - 4.2)); if (away > 0.) { continue; } let d = textureSampleLevel(shape, s, (e + .25) / 4.5, i32(b.layer), 0.).r; let soft = .16 + .05 * max(b.at.z, 0.); let hit = (1. - smoothstep(-soft, soft, d)) * b.dims; light *= 1. - hit * .9 / (1. + .30 * max(b.at.z + .5, 0.)); }
  let c = textureSampleLevel(old, s, v.uv, 0.).rgb * mix(1., .16 + .55 * light, u.k[2].w); let alpha = mix(1., (1. - light) * .55 * (1. - smoothstep(.93, 1., u.r)), gone); return vec4f((encode(c) + dither(v.at.xy)) * (1. - gone), alpha); }
`;
const GLASS = `${WORLD}
struct V { @builtin(position) at: vec4f, @location(0) p: vec3f, @location(1) @interpolate(flat) eye: vec3f, @location(2) @interpolate(flat) n: u32 }
@group(0) @binding(1) var s: sampler; @group(0) @binding(2) var old: texture_2d<f32>; @group(0) @binding(4) var<storage, read> all: array<Piece>; @group(0) @binding(5) var shape: texture_2d_array<f32>;
const H = .5; const R = ${R}; const G = ${G}; const FAR = ${FAR.toFixed(1)};
fn spin(v: vec3f, q: vec4f) -> vec3f { return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
@vertex fn box(@builtin(vertex_index) i: u32, @builtin(instance_index) n: u32) -> V { let b = all[n]; let f = i / 6u; let c = array(vec2f(0, 0), vec2f(1, 0), vec2f(1, 1), vec2f(0, 0), vec2f(1, 1), vec2f(0, 1))[i % 6u] * 2. - 1.; let k = array(vec3f(c, 1), vec3f(-c.x, c.y, -1), vec3f(1, c.y, -c.x), vec3f(-1, c.y, c.x), vec3f(c.x, 1, -c.y), vec3f(c.x, -1, c.y))[f];
  let half = vec3f(b.size * .5, H) + .012; let p = k * half; let w = spin(p, b.turn) + b.at; let q = (w.xy - u.k[0].zw) * u.k[0].x * 2.; let deep = (FAR - w.z) / FAR; var o: V; o.at = vec4f(q.x / u.aspect, q.y, .5 * deep, deep); o.p = p + vec3f(b.size * .5, 0.); o.eye = spin(vec3f(u.k[0].zw, FAR) - b.at, vec4f(-b.turn.xyz, b.turn.w)) + vec3f(b.size * .5, 0.); o.n = n; return o; }
// the exact rounded shape: the outline comes from a table, each square has a shallow dish, and between two squares runs a groove
fn sd(p: vec3f, layer: i32) -> f32 { let l = abs(fract(p.xy + .5) - .5); let g = .045 * (exp(-l.x * l.x / .0022) + exp(-l.y * l.y / .0022)); let m = fract(p.xy) - .5; let dish = -.05 * exp(-dot(m, m) * 7.); let q = vec2f(textureSampleLevel(shape, s, (p.xy + .25) / 4.5, layer, 0.).r + R, abs(p.z) - (H - g + dish) + R); return min(max(q.x, q.y), 0.) + length(max(q, vec2f(0))) - R; }
fn normal(p: vec3f, k: i32) -> vec3f { let w = max(.006, 1.4 / (u.k[0].x * u.size.y)); let e = vec2f(w, -w); return normalize(e.xyy * sd(p + e.xyy, k) + e.yyx * sd(p + e.yyx, k) + e.yxy * sd(p + e.yxy, k) + e.xxx * sd(p + e.xxx, k)); }
fn band(v: f32, a: f32, b: f32, w: f32) -> f32 { return smoothstep(a - w, a + w, v) * (1. - smoothstep(b - w, b + w, v)); }
// the room of the cabinet: one long lamp above, and a dim window behind the viewer
fn room(d: vec3f) -> vec3f { var c = vec3f(.012, .014, .02) + .03 * smoothstep(-.2, 1., d.y); if (d.y > .02) { let q = d.xz / d.y; c += vec3f(2.6, 2.4, 2.1) * band(q.x, -1.6, 1.5, .12) * band(q.y, .1, .75, .08); } if (d.z > .02) { let q = d.xy / d.z; c += vec3f(.30, .34, .44) * band(q.x, -.62, -.2, .03) * band(q.y, .12, .75, .03) + vec3f(.05, .055, .07); } return c; }
// one light in the heart of a piece, a haze that is not the same everywhere: as in themes/blocks/glass.js
fn core(p: vec3f, b: Piece, fine: bool) -> f32 { let m = p.xy - b.core; let a = dot(m, m) + p.z * p.z * 1.6; var c = .5; if (fine) { c = noise(p * 3.1 + b.seed); } return (1.5 / (1. + a * 3.2) + .2) * (.55 + .9 * c * c); }
@fragment fn glass(v: V) -> @location(0) vec4f {
  let b = all[v.n]; let k = i32(b.layer); let rd = normalize(v.p - v.eye); let point = 1. / (u.k[0].x * u.size.y); var t = 0.; var near = 9.; var p = v.p; var best = p; var hit = false;
  for (var i = 0; i < 28; i++) { p = v.p + rd * t; let d = sd(p, k); if (d < near) { near = d; best = p; } if (d < .0016) { hit = true; break; } t += d * .92; if (t > 6.) { break; } }
  let cover = select(1. - smoothstep(0., 1.3 * point, near), 1., hit); if (cover < .01) { discard; } p = best;
  let n = normal(p, k); let F = .04 + .96 * pow(1. - clamp(dot(-rd, n), 0., 1.), 5.); let sig = -log(clamp(b.color, vec3f(.015), vec3f(.985))) * b.tint; let deep = pow(b.color, vec3f(1.5)); let hot = mix(b.color, vec3f(1.), .10); var T = vec3f(1.); var L = vec3f(0.); var d = refract(rd, n, 1. / 1.5); var q = p - n * .012;
  for (var j = 0; j < 3; j++) { var far = 0.; for (var i = 0; i < 14; i++) { let w = -sd(q + d * far, k); if (w < .004) { break; } far += max(w * .97, .008); }
    let steps = select(1, 2, j == 0); for (var i = 0; i < steps; i++) { let w = (f32(i) + .5) / f32(steps) * far; let h = core(q + d * w, b, j == 0); L += T * exp(-sig * w) * mix(deep, hot, smoothstep(.4, 1.5, h)) * h * b.heart * far / f32(steps); } T *= exp(-sig * far); q += d * far; let m = normal(q, k); let r = refract(d, -m, 1.5);
    var f = 1.; if (dot(r, r) > .1) { f = .04 + .96 * pow(1. - clamp(dot(r, m), 0., 1.), 5.); var e2 = room(spin(r, b.turn)) * .8;
      // what lies on the back of the glass is the picture. Looked at from the front it stands just where it stood in the window
      if (m.z < -.5) { e2 *= .35; let to = q.xy + d.xy / max(-d.z, .35) * b.gap; let uv = seen(u.k[0].zw + (to + b.home - u.k[0].zw) * (FAR / (FAR + .67 + b.gap))); let w = .4 + 5. * min(length(d.xy) / max(-d.z, .2), .8) + 1.4 * f32(j); if (b.picture > 0.) { e2 += textureSampleLevel(old, s, uv, w).rgb * b.picture * 1.25; } }
      L += T * (1. - f) * e2; }
    T *= f; if (f * max(T.r, max(T.g, T.b)) < .05) { break; } d = reflect(d, m); q -= m * .012; }
  L += T * deep * b.heart * .3; var c = L * (1. - F) + room(spin(reflect(rd, n), b.turn)) * F; c += b.color * b.fresh * .10 * (.25 + F * 4.);
  let uv = v.at.xy / u.size; let x = place(uv).x; let low = b.clear; let light = low * (shine(x) + u.k[1].z * .24 * (1. - cleared(x))); c += (c * 1.2 + b.color * .22 + vec3f(.05)) * light; c = soft(c);
  if (b.came < 1.) { c = mix(textureSampleLevel(old, s, uv, 0.).rgb, c, b.came); } let there = cover * (1. - cleared(x) * low); return vec4f((encode(c) + dither(v.at.xy)) * there, there * b.solid); }
`;
const at = (x) => Math.min(1, Math.max(0, x)), smooth = (a, b, x) => { const k = at((x - a) / (b - a)); return k * k * (3 - 2 * k); };

// every shape in its four ways, counted from the first square of its lowest row
const WAYS = Object.fromEntries(Object.entries(SHAPES).map(([name, c]) => [name, [0, 1, 2, 3].map((n) => { const cells = turned(c, n); return { cells, from: Math.min(...cells.filter((q) => q[1] === 0).map((q) => q[0])) }; })]));
/** Fills a well of W x H without a gap. open: a column that stays free. The pieces come in an order in which each can fall straight down to its place. */
export function tiling(W, H, rnd, open = -1) {
  const free = (g, x, y) => x >= 0 && x < W && y < H && y >= 0 && g[y * W + x] === -1, small = (g, x, y) => { if (!free(g, x, y)) return false; const seen = [[x, y]]; for (let i = 0; i < seen.length && seen.length < 3; i++) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = seen[i][0] + a, Y = seen[i][1] + b; if (free(g, X, Y) && !seen.some((q) => q[0] === X && q[1] === Y)) seen.push([X, Y]); } return seen.length < 3; }; // a hole that no piece fits into
  for (let tries = 0; tries < 200; tries++) {
    const g = new Int16Array(W * H).fill(-1), list = [], next = bag(Object.keys(SHAPES), rnd); if (open >= 0) for (let y = 0; y < H; y++) g[y * W + open] = -2; let left = 260;
    const fill = (from) => { while (from < g.length && g[from] !== -1) from++; if (from === g.length) return true; if (left-- < 0) return false; const x = from % W, y = Math.floor(from / W);
      for (const name of [next(), next(), next(), "square", "corner", "line"]) for (let n = 0, k = Math.floor(rnd() * 4); n < 4; n++) { const { cells, from: f } = WAYS[name][(n + k) % 4], X = x - f; if (!cells.every(([a, b]) => free(g, X + a, y + b))) continue; for (const [a, b] of cells) g[(y + b) * W + X + a] = list.length; list.push({ cells, x: X, y });
        if (!cells.some(([a, b]) => small(g, X + a + 1, y + b) || small(g, X + a - 1, y + b) || small(g, X + a, y + b + 1)) && fill(from)) return true; list.pop(); for (const [a, b] of cells) g[(y + b) * W + X + a] = -1; if (left < 0) return false; } return false; };
    if (!fill(0)) continue; const at = (x, y) => (x < 0 || x >= W || y < 0 || y >= H ? -1 : g[y * W + x]), under = list.map((p, i) => new Set(p.cells.map(([a, b]) => at(p.x + a, p.y + b - 1)).filter((q) => q >= 0 && q !== i))), order = [], done = new Set();
    while (order.length < list.length) { const now = list.map((_, i) => i).filter((i) => !done.has(i) && [...under[i]].every((q) => done.has(q))); if (!now.length) break; const i = now.sort((a, b) => list[a].y - list[b].y)[Math.min(now.length - 1, Math.floor(rnd() ** 2 * 3))]; done.add(i); order.push(i); } if (order.length < list.length) continue;
    const looks = []; for (let i = 0; i < list.length; i++) { const beside = new Set(list[i].cells.flatMap(([a, b]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([c, d]) => looks[at(list[i].x + a + c, list[i].y + b + d)]))), rest = LOOKS.filter((l) => !beside.has(l)); looks.push(rest[Math.floor(rnd() * rest.length)] ?? "read"); }
    return order.map((i) => ({ ...list[i], look: looks[i], under: [...under[i]].map((q) => order.indexOf(q)) }));
  }
  return Array.from({ length: H * W }, (_, i) => ({ cells: [[0, 0]], x: i % W, y: Math.floor(i / W), look: LOOKS[(i * 3) % 7], under: [] })).filter((p) => p.x !== open); // has never been needed: single squares
}
const one = new Float32Array(1), bits = new Int32Array(one.buffer), half = (v) => { one[0] = v; const i = bits[0], s = (i >> 16) & 0x8000, e = ((i >> 23) & 255) - 112; return e <= 0 ? s : s | (e << 10) | ((i >> 13) & 1023); };
const outline = (cells) => { // the distance to the rounded edge of a piece, over 4.5 x 4.5 squares
  const has = (x, y) => cells.some(([a, b]) => a === x && b === y), out = new Uint16Array(WIDE * WIDE), away = (px, py, a, b, c, d) => Math.hypot(Math.max(a - px, px - c, 0), Math.max(b - py, py - d, 0)), k = G + R;
  for (let j = 0; j < WIDE; j++) for (let i = 0; i < WIDE; i++) { const px = (i + 0.5) / GRAIN - 0.25, py = (j + 0.5) / GRAIN - 0.25, cx = Math.floor(px), cy = Math.floor(py); let w = 1e3, v = 1e3; for (let y = cy - 1; y < cy + 2; y++) for (let x = cx - 1; x < cx + 2; x++) if (has(x, y)) w = Math.min(w, away(px, py, x + (has(x - 1, y) ? 0 : k), y + (has(x, y - 1) ? 0 : k), x + 1 - (has(x + 1, y) ? 0 : k), y + 1 - (has(x, y + 1) ? 0 : k))); else v = Math.min(v, away(px, py, x, y, x + 1, y + 1)); out[j * WIDE + i] = half(w > 0 ? Math.min(w, 0.5) - R : -Math.max(R, v - G)); }
  return out;
};
const heart = (c) => { const mx = c.reduce((a, b) => a + b[0] + 0.5, 0) / c.length, my = c.reduce((a, b) => a + b[1] + 0.5, 0) / c.length, n = c.map(([x, y]) => [x + 0.5, y + 0.5]).sort((a, b) => Math.hypot(a[0] - mx, a[1] - my) - Math.hypot(b[0] - mx, b[1] - my))[0]; return [(n[0] + mx) / 2, (n[1] + my) / 2]; };
const linear = (hex) => [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });

export async function blocks({ hand, device, format, aspect, uniform, rand, size, seed = 1, fine = false, turn = 0 }) {
  const COLS = Math.max(6, Math.ceil(aspect * ROWS - 0.15)), square = Math.max(1 / ROWS, aspect / COLS), layers = new Map(), pick = (l) => l[Math.floor(rand() * l.length)], make = (p, more) => { const key = p.cells.join(";"); if (!layers.has(key)) layers.set(key, { cells: p.cells, at: layers.size }); const [w, h] = sizeOf(p.cells); return { ...p, w, h, layer: layers.get(key).at, core: heart(p.cells), seed: rand() * 20, color: linear(pick(shades(p.look))), ...more }; };
  const open = turn % 2 ? 2 + Math.floor(rand() * (COLS / 2 - 3)) : COLS - 3 - Math.floor(rand() * (COLS / 2 - 3)), from = turn % 4 < 2 ? 1 : -1;
  const own = () => ({ side: (rand() - 0.5) * 0.9, tip: 0.5 + rand() * 0.9, drift: (rand() - 0.5) * 1.2, over: 1.2 + rand() * 2.2 }), field = tiling(COLS, ROWS, rand, open).map((p) => make(p, own())); for (const p of field) p.wake = 0.02 + 0.40 * at((from > 0 ? p.x : COLS - p.x) / COLS * 0.7 + (1 - p.y / ROWS) * 0.3) + rand() * 0.06;
  // what lies in the full rows goes with them. A piece that stands higher keeps the squares above
  const part = (p, keep) => { const c = p.cells.filter(([, b]) => keep(p.y + b)); if (!c.length) return null; if (c.length === p.cells.length) return { ...p }; const x = Math.min(...c.map((q) => q[0])), y = Math.min(...c.map((q) => q[1])); return { ...make({ ...p, cells: c.map(([a, b]) => [a - x, b - y]), x: p.x + x, y: p.y + y }), color: p.color, seed: p.seed, core: [p.core[0] - x, p.core[1] - y] }; };
  const low = field.map((p) => part(p, (y) => y < FULLROWS)).filter(Boolean), high = field.map((p) => part(p, (y) => y >= FULLROWS)).filter(Boolean).map((p) => ({ ...own(), ...p })), pole = make({ cells: turned(SHAPES.line, 1), x: open, y: 0, look: "read", under: [] }); pole.color = linear(shades("read")[1]);
  { const g = new Map(); high.forEach((p, i) => { for (const [a, b] of p.cells) g.set(`${p.x + a} ${p.y + b}`, i); }); high.sort((a, b) => a.y - b.y); const who = (x, y) => high.find((p) => p.cells.some(([a, b]) => p.x + a === x && p.y + b === y)); for (const p of high) p.free = Math.max(0.06 + Math.abs(p.x + p.w / 2 - open - 0.5) / PACE + (p.y - FULLROWS) * 0.022 + rand() * 0.03, ...p.cells.map(([a, b]) => who(p.x + a, p.y + b - 1)).filter((q) => q && q !== p && q.free !== undefined).map((q) => q.free + 0.016)); }
  const MOST = Math.max(field.length, low.length + high.length) + 1, store = hand.buffer(MOST * FLOATS * 4), data = new Float32Array(MOST * FLOATS), table = hand.keep(device.createTexture({ size: [WIDE, WIDE, layers.size], format: "r16float", usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST })); for (const { cells, at: z } of layers.values()) device.queue.writeTexture({ texture: table, origin: [0, 0, z] }, outline(cells), { bytesPerRow: WIDE * 2 }, [WIDE, WIDE, 1]);
  const samples = fine ? 4 : 1, wide = fine && hand.texture(size[0], size[1], format, 0, { sampleCount: 4 }); // fine: four looks into the glass for every point
  const [well, glass] = await Promise.all([hand.draw(WELL, { fragment: "well", format, samples }), hand.draw(fine ? GLASS.replace("@location(0) p:", "@location(0) @interpolate(perspective, sample) p:") : GLASS, { vertex: "box", fragment: "glass", targets: [{ format, blend: OVER }], cull: "back", samples })]);
  let ground = null, pieces = null, count = 0; const COVER = 0.72, REVEAL = 1.15, way = ROWS + 1.2, moves = aims(seed, turn); let begun = null;
  const put = (p, x, y, z, q, w) => { const o = count++ * FLOATS; data.set([x, y, z, p.layer, ...q, p.w, p.h, p.x, p.y, ...p.color, w.cast ?? 1, w.picture, w.tint, w.heart, w.fresh ?? 0, ...p.core, p.seed, w.gap ?? 0, w.came ?? 1, w.clear ?? 0, w.solid ?? 1, 0], o); };
  const quat = (x, y, z) => { const c = [Math.sin(x / 2), Math.sin(y / 2), Math.sin(z / 2)], l = Math.hypot(...c); return l > 0.95 ? [c[0] / l, c[1] / l, c[2] / l, 0] : [...c, Math.sqrt(1 - l * l)]; };
  // while it waits: every now and then one piece comes forward a little, and goes back
  const stir = new Map(), hover = (t, i) => { let z = 0; for (let n = Math.floor((t - 0.5) / EVERY) - 6; n <= (t - 0.5) / EVERY; n++) { if (n < 0) continue; if (!stir.has(n)) stir.set(n, Math.floor(rand() * field.length)); if (stir.get(n) !== i) continue; const x = (t - 0.5 - n * EVERY) / 1.9; if (x > 0 && x < 1) z = Math.max(z, Math.sin(Math.PI * x) ** 2); } return z; }; let left = 1;
  // where the long piece is before it falls: it comes in from above, then it is aimed
  const hangs = (t) => { const k = at((t - IN) / ENTERS), { x, angle } = aimed(moves, t); return { x, angle, y: way + (HANGS - way) * (1 - (1 - k) ** 3), z: BEFORE * k, on: t > IN }; };
  return {
    cover: COVER, reveal: REVEAL, early: 0.95, wants: "nothing",
    pictures(a) { const view = table.createView({ dimension: "2d-array" }); ground = hand.bind(well, { 0: uniform, 1: hand.clamp, 2: a, 4: store, 5: view }); pieces = hand.bind(glass, { 0: uniform, 1: hand.clamp, 2: a, 4: store, 5: view }); },
    clock(s, k) {
      count = 0; const { t, a, r, since } = s, held = since < 0 ? hangs(t) : (begun ??= hangs(t)), straight = held.x || held.angle % 2 ? STRAIGHT : 0, falls = at((since - straight) / (LANDS - straight)), down = since < 0 ? held.y : held.y * (1 - 0.4 * falls - 0.6 * falls * falls), full = since < 0 ? -1 : (since - LANDS) * QUICK, list = [], hit = full > 0 ? -0.05 * Math.exp(-full * 16) * Math.sin(full * 40) : 0;
      if (since >= 0) left = Math.max(0, 1 - since / 0.25); // what is still in the air goes back before the long piece is down
      const look = (p, i) => { const w = smooth(p.wake, p.wake + 0.30, a), h = full < 0 ? hover(t, i) * left : 0, up = Math.sin(Math.PI * smooth(p.wake, p.wake + 0.62, a)) * 0.35 + h * 1.15; return { z: up, q: quat(h * p.tip * 0.20, h * p.drift * 0.30, h * p.side * 0.08), w: { came: w, cast: w, picture: 0.94 - 0.10 * w, tint: 0.46 * w, heart: (0.17 + 0.22 * h) * w, gap: 0.5 * w } }; };
      if (full < 0) field.forEach((p, i) => { const { z, q, w } = look(p, i); list.push([p, p.x + p.w / 2, p.y + p.h / 2, -0.5 + z, q, w]); });
      else {
        const glass = { picture: 0.84, tint: 0.46, heart: 0.17, gap: 0.5 }; if (full < 0.75) for (const p of low) list.push([p, p.x + p.w / 2, p.y + p.h / 2 + hit, -0.5, [0, 0, 0, 1], { ...glass, clear: 1, cast: 1 - smooth(0.1, 1.5, (full - WAIT) * PACE - Math.abs(p.x + p.w / 2 - open - 0.5)) }]);
        for (const p of high) { const e = Math.max(0, full - WAIT - p.free), y = p.y + p.h / 2 - (PULL * 0.92 / 2) * e * e; if (y < -p.h - 3) continue; const went = smooth(0, 0.18, e); list.push([p, p.x + p.w / 2 + p.drift * e * 0.6, y + (e ? 0 : hit), -0.5 + p.over * e * 2.2, quat(p.tip * e + p.tip * 1.5 * e * e, p.drift * e, p.side * e + p.side * 2 * e * e), { picture: 0.84 - 0.34 * went, tint: 0.46, heart: 0.17 + 0.12 * went, gap: 0.5, solid: 1 - 0.28 * went }]); }
      }
      const aim = 1 - smooth(0, STRAIGHT, since), even = Math.round(held.angle / 2) * 2, tilt = (even + (held.angle - even) * aim) * Math.PI / 4; // it stands straight over the column again before it falls
      if ((held.on || since >= 0) && full < 0.75) list.push([pole, pole.x + 0.5 + held.x * aim, pole.h / 2 + down + hit, -0.5 + held.z * aim, [0, 0, Math.sin(tilt), Math.cos(tilt)], { picture: 0, tint: 1, heart: 1 + 0.35 * (full < 0 ? 1 : Math.exp(-full * 9)), clear: 1, fresh: full > 0 ? Math.exp(-full * 9) : 0, cast: 1 - smooth(0.05, 0.2, full) }]);
      list.sort((x, y) => x[3] - y[3]); for (const l of list) put(...l); device.queue.writeBuffer(store, 0, data, 0, Math.max(4, count * FLOATS));
      k.set([square, COLS, COLS / 2, ROWS / 2, /* k1 */ smooth(0.04, 0.26, since), since > 0 ? 1 : 0, full < 0 ? 0 : smooth(0, 0.07, full), open, /* k2 */ Math.max(0, full - WAIT) * PACE / (COLS + 3), full > 0 ? -1 : down + FULLROWS - 0.3, count, smooth(0, 0.5, a)]);
    },
    frame(enc, view) { if (fine) { const p = enc.beginRenderPass({ colorAttachments: [{ view: wide.createView(), resolveTarget: view, loadOp: "clear", storeOp: "discard", clearValue: [0, 0, 0, 0] }] }); p.setPipeline(well); p.setBindGroup(0, ground); p.draw(3); if (count) { p.setPipeline(glass); p.setBindGroup(0, pieces); p.draw(36, count); } return p.end(); } hand.pass(enc, view, well, ground); if (count) hand.pass(enc, view, glass, pieces, { load: true, count: 36, instances: count }); },
  };
}
