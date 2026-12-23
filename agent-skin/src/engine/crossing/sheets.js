// Petals and leaves as they are: thin living sheets that let the light through. Each is bent along arcs and has a physically based material: light that is thrown back and light
// that comes through from behind (fuller in colour where the sheet is thick, at the base and along the veins), a weak rough highlight, a slight sheen at the rim. The light is the
// sun, and sky and ground as they are in the picture they lead into.
//   const flock = await createSheets({ hand, device, format, uniform, count, samples, size, kind: PETAL or LEAF, atlas })     flock.bind(next, old)     flock.data: 20 numbers for each one (struct Sheet), then flock.write()
//   flock.draw(pass, first, count)     flock.blur(enc, first, count), then flock.near(pass): out of focus, before all others. A lens turns every point into a small disc, so the edge goes soft too
// It reads from the uniforms: k1: how long the shutter is open, how far the sun stands behind | k2: sun x, y | k3: how much of the new picture's light is there
// The albedo comes from one picture (4 x 3, the last row seen from below). Thickness and the fine relief are read from it once, here.
// more: where its piece of the old picture was (x, y), how it lay there, how much of that picture it still shows
import { COMMON, FULL, OVER } from "./gpu.js";
const GRID = [14, 18];
export const EYE = 1.6;

// tone: from the scan to daylight, above and below | sent: what light becomes on its way through | share: how much goes through, thin and thick | thick: inner part, base, veins | rough: of the skin | fold: how sharply it is folded along the middle
export const PETAL = { tone: ["vec3f(1.30, 1.235, 1.27)", "vec3f(1.43, 1.359, 1.397)"], sent: "base * pow(base, vec3f(.5 + 3.4 * thick)) * vec3f(1.05, .90, .93)", share: [0.52, 0.26], thick: [0.1, 0.24, 0.5, 0.34], rough: 0.56, sheen: 0.07, fold: 0, bump: 0.15 };
export const LEAF = { tone: ["vec3f(1.25, 1.22, 1.1)", "vec3f(1.0, 1.08, .9)"], sent: "pow(max(base, vec3f(.0)), vec3f(.62, .60, .80)) * vec3f(1.55, 1.62, .50) * (1. - .5 * thick)", share: [0.56, 0.36], thick: [0.05, 0.15, 0.4, 0.6], rough: 0.42, sheen: 0.02, fold: 0.34, bump: 0.32 };

const RELIEF = (O) => `${FULL}
@group(0) @binding(0) var paint: texture_2d<f32>; @group(0) @binding(1) var s: sampler;
fn lum(uv: vec2f, lod: f32) -> f32 { let c = textureSampleLevel(paint, s, uv, lod).rgb; return c.g * .8 + c.b * .2; }
fn high(uv: vec2f) -> f32 { return (lum(uv, .5) - lum(uv, 3.2)) * .8 + (lum(uv, 2.) - lum(uv, 4.6)) * .9; }
@fragment fn relief(v: Full) -> @location(0) vec4f { let e = 1.2 / vec2f(textureDimensions(paint)); let h = vec2f(high(v.uv + vec2f(e.x, 0.)) - high(v.uv - vec2f(e.x, 0.)), high(v.uv - vec2f(0., e.y)) - high(v.uv + vec2f(0., e.y))); let side = select(1., -1., v.uv.y > 2. / 3.); let q = fract(v.uv * vec2f(4., 3.)) * 2. - 1.;
  let inner = smoothstep(.35, 1., textureSampleLevel(paint, s, v.uv, 5.).a); let vein = clamp((lum(v.uv, 2.8) - lum(v.uv, .8)) * 3.6, 0., 1.); let claw = smoothstep(.25, .85, q.y) ; let thick = clamp(${O.thick[0]} + ${O.thick[1]} * inner + ${O.thick[2]} * claw + ${O.thick[3]} * vein, 0., 1.); return vec4f(clamp(h * side * 5., vec2f(-1.), vec2f(1.)) * .5 + .5, thick, 1.); }
`;
const LENS = (radius, taps, last) => `${COMMON} ${FULL}
@group(0) @binding(1) var t: texture_2d<f32>; @group(0) @binding(2) var s: sampler;
@fragment fn lens(v: Full) -> @location(0) vec4f { var c = vec4f(0.); for (var i = 0; i < ${taps}; i++) { let r = sqrt((f32(i) + .5) / ${taps}.) * ${radius}; let a = f32(i) * 2.39996; c += textureSampleLevel(t, s, v.uv + r * vec2f(cos(a) / u.aspect, sin(a)), 0.); } c /= ${taps}.; ${last ? "return c + vec4f(vec3f(dither(v.at.xy)) * c.a, 0.);" : "return c;"} }
`;
const SHEET = (O) => `${COMMON}
struct Sheet { p: vec3f, size: f32, turn: vec4f, v: vec2f, tile: f32, seed: f32, bend: vec2f, far: f32, light: f32, more: vec4f }
@group(0) @binding(1) var<storage, read> all: array<Sheet>; @group(0) @binding(2) var s: sampler; @group(0) @binding(3) var paint: texture_2d<f32>; @group(0) @binding(4) var relief: texture_2d<f32>; @group(0) @binding(5) var next: texture_2d<f32>; @group(0) @binding(6) var old: texture_2d<f32>; @group(0) @binding(7) var level: sampler;
const D = ${EYE};
struct V { @invariant @builtin(position) at: vec4f, @location(0) q: vec2f, @location(1) x: vec3f, @location(2) y: vec3f, @location(3) p: vec3f, @location(4) @interpolate(flat) id: u32, @location(5) @interpolate(flat) way: vec2f, @location(6) @interpolate(flat) above: vec3f, @location(7) @interpolate(flat) around: vec3f, @location(8) @interpolate(flat) under: vec3f }
fn spun(q: vec4f, v: vec3f) -> vec3f { return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
fn arc(x: f32, k: f32) -> vec2f { return vec2f(sin(x * k) / k, (1. - cos(x * k)) / k); } // bent along an arc it stays smooth from every side and never cuts through itself
fn leaf(q: vec2f, b: vec2f, w: vec3f) -> vec3f { let deep = smoothstep(1., -.9, q.y); let x = arc(q.x, b.x * (.55 + .75 * deep)); let y = arc(q.y, b.y * select(-.7, 1., w.x > .35)); let r = length(q * vec2f(1., .95)); let a = atan2(q.x, q.y); let rim = smoothstep(.30, .95, r); return vec3f(x.x, y.x, x.y + y.y + ${O.fold} * b.x * (sqrt(q.x * q.x + .006) - .0775) + rim * rim * (.050 * sin(a * 3. + w.y * 6.3) + .022 * sin(a * 7. + w.z * 6.3)) + .05 * w.y * q.x * q.y); }
@vertex fn unfold(@builtin(vertex_index) i: u32, @builtin(instance_index) k: u32) -> V { var o: V; let b = all[k]; let part = i / 6u; let c = array(vec2f(0, 0), vec2f(1, 0), vec2f(0, 1), vec2f(0, 1), vec2f(1, 0), vec2f(1, 1))[i % 6u]; let q = ((vec2f(f32(part % ${GRID[0]}u), f32(part / ${GRID[0]}u)) + c) / vec2f(${GRID[0]}., ${GRID[1]}.) * 2. - 1.) ;
  let w = hash3(u32(b.seed * 65536.)); let e = .01; let m = leaf(q, b.bend, w); let p = b.p + spun(b.turn, m) * b.size; let eye = D - p.z; let at = p.xy * D / eye; o.at = vec4f(at.x / u.aspect * 2., at.y * 2., clamp(eye / (D + 3.), 0., 1.), 1.); o.q = q; o.p = p; o.id = k;
  o.x = spun(b.turn, (leaf(q + vec2f(e, 0), b.bend, w) - leaf(q - vec2f(e, 0), b.bend, w)) / (2. * e)); o.y = spun(b.turn, (leaf(q + vec2f(0, e), b.bend, w) - leaf(q - vec2f(0, e), b.bend, w)) / (2. * e)); o.way = spun(vec4f(-b.turn.xyz, b.turn.w), vec3f(b.v, 0.)).xy / b.size * u.k[1].x;
  let lod = max(0., f32(textureNumLevels(next)) - 3.); let there = u.k[3].x; o.above = mix(vec3f(.56, .70, .94), textureSampleLevel(next, s, vec2f(.4, .12), lod).rgb * 1.15 + .10, there * .7); o.around = mix(vec3f(.80, .86, .94), textureSampleLevel(next, s, vec2f(.5, .5), lod).rgb * 1.2 + .22, there * .7); o.under = mix(vec3f(.86, .72, .58), textureSampleLevel(next, s, vec2f(.5, .9), lod).rgb * 1.1 + .08, there * .7); return o; }
fn sheet(q: vec2f, tile: f32) -> vec2f { return (vec2f(tile % 4., floor(tile / 4.)) + vec2f(q.x, -q.y) * .5 + .5) / vec2f(4., 3.); }
fn inside(q: vec2f) -> f32 { return step(max(abs(q.x), abs(q.y)), .985); }
fn sky(n: vec3f, v: V) -> vec3f { return mix(mix(v.around, v.under, smoothstep(.1, -1., n.y)), v.above, smoothstep(-.1, 1., n.y)); }
fn neutral(c0: vec3f) -> vec3f { let x = min(c0.r, min(c0.g, c0.b)); var c = c0 - select(.04, x - 6.25 * x * x, x < .08); let peak = max(c.r, max(c.g, c.b)); if (peak < .76) { return c; } let top = 1. - .0576 / (peak - .52); c *= top / peak; return mix(vec3f(top), c, 1. / (.15 * (peak - top) + 1.)); } // Khronos PBR Neutral: bright light keeps its colour
fn body(v: V, part: u32) -> vec4f { let b = all[v.id]; let qx = dpdx(v.q); let qy = dpdy(v.q); let flat = normalize(cross(v.x, v.y)); let eye = normalize(vec3f(-v.p.xy, D - v.p.z)); let below = dot(flat, eye) < 0.; let side = select(1., -1., below); let tile = select(b.tile, 8. + b.tile % 4., below); let cell = vec2f(1. / 4., -1. / 3.) * .5; let gx = qx * cell; let gy = qy * cell;
  var c = vec4f(0.); var r = vec4f(0.); { let count = clamp(i32(length(v.way) * b.size * u.size.y * .6) + 1, 1, 14); for (var i = 0; i < count; i++) { let q = v.q + v.way * ((f32(i) + .5) / f32(count) - .5); let uv = sheet(q, tile); let t = textureSampleGrad(paint, s, uv, gx, gy); c += vec4f(t.rgb * t.a, t.a) * inside(q); r += textureSampleGrad(relief, s, uv, gx, gy); } c /= f32(count); r /= f32(count); }
  if (c.a < .004 || (part == 1u && c.a < .92) || (part == 2u && c.a >= .92)) { discard; } let base = min(c.rgb / c.a * select(${O.tone[0]}, ${O.tone[1]}, below), vec3f(.96)); let thick = r.z; let bump = (r.xy * 2. - 1.) * ${O.bump}; let n = normalize(flat * side - (normalize(v.x) * bump.x + normalize(v.y) * bump.y)); let to = normalize(vec3f(u.k[2].xy * 1.2 - v.p.xy, u.k[1].y)); let sun = vec3f(1., .90, .78) * 2.45 * b.light; let nl = dot(n, to); let nv = max(dot(n, eye), .02);
  // diffuse: what comes back, and what comes through from the other side. A longer way through the tissue takes more of the green and blue
  let wrap = .22; let front = max(0., (nl + wrap) / sq(1. + wrap)) / PI * 2.; let behind = max(0., (-nl + wrap) / sq(1. + wrap)) / PI * 2.; let share = mix(${O.share[0]}, ${O.share[1]}, thick); let sent = ${O.sent}; let glow = 1.15 + 1.3 * pow(max(0., dot(-eye, to)), 4.);
  var col = base * (1. - share) * (sky(n, v) * (.66 + .40 * b.light) + sun * front) + sent * share * (sky(-n, v) * (.84 + .30 * b.light) + sun * behind * glow);
  // the skin: GGX, rough, and the soft sheen of the fine cells
  let h = normalize(to + eye); let nh = max(dot(n, h), 0.); let rough = ${O.rough}; let a2 = sq(sq(rough)); let d = a2 / (PI * sq(nh * nh * (a2 - 1.) + 1.)); let k = sq(rough + 1.) / 8.; let g = 1. / ((nv * (1. - k) + k) * (max(nl, .001) * (1. - k) + k) * 4.); let fres = .04 + .96 * pow(1. - max(dot(h, eye), 0.), 5.); col += sun * d * g * fres * max(nl, 0.) + sky(reflect(-eye, n), v) * (.04 + .30 * pow(1. - nv, 5.)) * .55 + (sky(n, v) + sun * front * .4) * pow(1. - nv, 3.5) * ${O.sheen};
  col = neutral(col * .74); col = mix(col, v.around * .82, b.far * .34);
  let left = select(b.more.w, 0., below); let e = v.q * b.size; let co = cos(b.more.z); let si = sin(b.more.z); let m = b.more.xy + vec2f(e.x * co - e.y * si, e.x * si + e.y * co); let was = textureSampleLevel(old, level, vec2f(m.x / u.aspect + .5, .5 - m.y), 0.).rgb;
  let shown = mix(col, was * mix(1., .45 + .75 * clamp(dot(col, vec3f(.5)), 0., 1.), smoothstep(1., .8, left)), smoothstep(0., .85, left)); let alpha = c.a * u.k[2].w; return vec4f(encode(shown) * alpha, alpha); }
// First the solid part of every petal, then the soft rims: half open rims in the depth picture would leave pale lines where petals cross
@fragment fn look(v: V) -> @location(0) vec4f { return body(v, 0u); }
@fragment fn solid(v: V) -> @location(0) vec4f { return body(v, 1u); }
@fragment fn rim(v: V) -> @location(0) vec4f { return body(v, 2u); }
`;

export async function createSheets({ hand, device, format, uniform, count, samples = 4, size, kind, atlas }) {
  const paint = await hand.picture(await createImageBitmap(new Blob([atlas], { type: "image/webp" }), { premultiplyAlpha: "none", colorSpaceConversion: "none" })), relief = hand.texture(paint.width, paint.height, "rgba8unorm", 0, { mipLevelCount: paint.mipLevelCount }), fine = device.createSampler({ magFilter: "linear", minFilter: "linear", mipmapFilter: "linear", maxAnisotropy: 12 });
  const code = SHEET(kind), own = { vertex: "unfold", fragment: "look", format, blend: OVER, samples }, [read, solid, rim, soft, shrink] = await Promise.all([hand.draw(RELIEF(kind), { fragment: "relief", format: "rgba8unorm" }), hand.draw(code, { ...own, fragment: "solid", depth: true }), hand.draw(code, { ...own, fragment: "rim", depth: "test" }), size && hand.draw(code, { ...own, samples: 1 }), hand.shrink(relief)]);
  const enc = device.createCommandEncoder(); hand.pass(enc, relief.createView({ baseMipLevel: 0, mipLevelCount: 1 }), read, hand.bind(read, { 0: paint, 1: hand.clamp })); shrink(enc); device.queue.submit([enc.finish()]);
  const store = hand.buffer(count * 80), data = new Float32Array(count * 20), mesh = GRID[0] * GRID[1] * 6; let group; const small = size?.map((x) => Math.ceil(x / 4)), lens = [], shots = [];
  if (size) { lens.push(...await Promise.all([hand.draw(LENS(".021", 40), { fragment: "lens", format }), hand.draw(LENS(".0065", 14, true), { fragment: "lens", format, blend: OVER, samples, depth: "read" })])); shots.push(hand.texture(...small, format), hand.texture(...small, format)); }
  const bound = lens.map((p, i) => hand.bind(p, { 0: uniform, 1: shots[i], 2: hand.clamp }));
  return { data, paint, write: () => device.queue.writeBuffer(store, 0, data), bind(next, old = next) { group = [solid, rim, soft].map((p) => p && hand.bind(p, { 0: uniform, 1: store, 2: fine, 3: paint, 4: relief, 5: next, 6: old, 7: hand.linear })); }, draw(pass, first, many) { for (const [i, pipe] of [solid, rim].entries()) { pass.setPipeline(pipe); pass.setBindGroup(0, group[i]); pass.draw(mesh, many, 0, first); } },
    blur(enc, first, many) { const p = enc.beginRenderPass({ colorAttachments: [{ view: shots[0].createView(), loadOp: "clear", storeOp: "store", clearValue: [0, 0, 0, 0] }] }); p.setPipeline(soft); p.setBindGroup(0, group[2]); p.draw(mesh, many, 0, first); p.end(); hand.pass(enc, shots[1].createView(), lens[0], bound[0]); },
    near(pass) { pass.setPipeline(lens[1]); pass.setBindGroup(0, bound[1]); pass.draw(3); } };
}
