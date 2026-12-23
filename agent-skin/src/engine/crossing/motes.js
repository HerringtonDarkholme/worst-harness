// The way into a world that has no element of its own yet. The old picture comes loose from one place outward, in fine strokes like those of a brush. A slow current carries them along, they
// paint the new picture with it, and settle down as that picture. A theme needs to do nothing for it: the colours are read from what it draws.
import { COMMON, FULL, OVER } from "./gpu.js";
const LINES = 400, OVERLAP = 0.10;

const WORLD = `${COMMON}
// k0: where it begins x, y, points across, down | k1: the distance between them, how far the leaving is, how far the settling is, how much of the new colours | k2: the strength of the current, -, -, -
struct Mote { p: vec2f, v: vec2f }
fn seat(i: u32) -> vec2f { let n = u32(u.k[0].z); return vec2f((f32(i % n) + .5 - f32(n) * .5) * u.k[1].x, .5 + ${OVERLAP} - (f32(i / n) + .5) * u.k[1].x); }
fn wave(p: vec2f) -> f32 { return length(p - u.k[0].xy) / (length(vec2f(u.aspect * .5, .5) + abs(u.k[0].xy))) * .72 + noise(vec3f(p * 3., u.seed)) * .22 + noise(vec3f(p * 11., u.seed + 4.)) * .06; }
fn loose(p: vec2f, i: u32) -> f32 { return smoothstep(0., .30, u.k[1].y - wave(p) - .05 * hash1(i)); }
fn home(p: vec2f, i: u32) -> f32 { return smoothstep(0., .42, u.k[1].z - wave(p) * .9 - .08 * hash1(i + 3u)); }
fn back(p: vec2f) -> vec2f { return vec2f(p.x / u.aspect + .5, .5 - p.y); }
`;
const DRIFT = `${WORLD}
@group(0) @binding(1) var<storage, read_write> all: array<Mote>;
@compute @workgroup_size(64) fn drift(@builtin(global_invocation_id) id: vec3u) { let i = id.x; if (i >= arrayLength(&all)) { return; } var b = all[i]; let s = seat(i); let free = loose(s, i); let near = home(s, i); if (free <= 0.) { all[i] = Mote(s, vec2f(0)); return; } let w = hash3(i * 3u + 5u);
  let from_it = b.p - u.k[0].xy; let away = from_it / max(length(from_it), .22); let air = (flow(vec3f(b.p * 1.5, u.t * .16 + u.seed)) * .42 + flow(vec3f(b.p * 3.6 + 3., u.t * .22 + w.x * .10)) * .16 + flow(vec3f(b.p * 9. + 7., u.t * .3 + w.x * .06)) * .045 + vec2f(-away.y, away.x) * .17) * (.80 + .36 * w.y) * u.k[2].x; b.v += (air * free * (1. - near) - b.v) * (1. - exp(-u.dt * 5.)); b.p += b.v * u.dt; b.p += (s - b.p) * (1. - exp(-u.dt * 22. * near * near)); all[i] = b; }
`;
const POINT = `${WORLD}
@group(0) @binding(1) var<storage, read> all: array<Mote>; @group(0) @binding(2) var s: sampler; @group(0) @binding(3) var old: texture_2d<f32>; @group(0) @binding(4) var next: texture_2d<f32>;
struct V { @builtin(position) at: vec4f, @location(0) q: vec2f, @location(1) @interpolate(flat) c: vec4f, @location(2) @interpolate(flat) shape: vec2f }
fn bright(c: vec3f) -> vec3f { let l = dot(c, vec3f(.3, .5, .2)); return c * (1. + .8 * exp(-l * 5.)) + .006; }
@vertex fn point(@builtin(vertex_index) k: u32, @builtin(instance_index) i: u32) -> V { var o: V; o.at = vec4f(2, 2, 0, 1); let at = seat(i); let free = loose(at, i); let near = home(at, i); if (free <= 0. || near >= 1.) { return o; } let b = all[i]; let w = hash3(i * 3u + 5u); let c = array(vec2f(-1, -1), vec2f(1, -1), vec2f(-1, 1), vec2f(-1, 1), vec2f(1, -1), vec2f(1, 1))[k]; let fly = smoothstep(0., .8, free) * (1. - smoothstep(.45, 1., near)); let cell = u.k[1].x; let big = pow(w.z, 60.); let halo = 1. + 1.2 * fly; let radius = mix(cell * .56, .00075 + .00065 * w.x + .0032 * big, fly); let fast = length(b.v); let way = select(vec2f(1., 0.), b.v / max(fast, .0001), fast > .001); let long = 1. + fly * min(9., fast * .030 / radius);
  let e = c * radius * halo; let m = b.p + mix(e, way * e.x * long + vec2f(-way.y, way.x) * e.y, smoothstep(0., .3, fly)); o.at = vec4f(m.x / u.aspect * 2., m.y * 2., 0, 1); o.q = c * halo; o.shape = vec2f(fly, big); let was = textureSampleLevel(old, s, back(at), 2.5).rgb; var col = mix(was, bright(was), fly); if (u.k[1].w > 0.) { let mine = textureSampleLevel(next, s, back(at), 2.5).rgb; let tone = textureSampleLevel(next, s, back(b.p), 3.2).rgb; col = mix(col, mix(tone, mine, smoothstep(.1, .8, near)), max(smoothstep(w.z * .8, w.z * .8 + .2, u.k[1].w), smoothstep(.0, .4, near))); }
  let twinkle = 1. - fly * .22 * (.5 + .5 * sin(u.t * (1.2 + w.y) + w.x * 6.3)); o.c = vec4f(col * twinkle, mix(1., .92, fly) * mix(1., .30, big * fly) * (1. - smoothstep(.86, 1., near))); return o; }
@fragment fn shine(v: V) -> @location(0) vec4f { let box = 1.; let r = length(v.q); let e = fwidth(v.q.x); let round = exp(-r * r * 1.5) * smoothstep(1.9, 1.3, r); let glow = 0.; let a = mix(box, max(round, glow), smoothstep(0., .22, v.shape.x)) * v.c.a; return vec4f(encode(soft(v.c.rgb)) * a, a * mix(1., .96, v.shape.x)); }
`;
const SEE = `${WORLD} ${FULL}
@group(0) @binding(1) var s: sampler; @group(0) @binding(2) var old: texture_2d<f32>; @group(0) @binding(3) var next: texture_2d<f32>;
@fragment fn see(v: Full) -> @location(0) vec4f { let p = vec2f((v.uv.x - .5) * u.aspect, .5 - v.uv.y); let w = wave(p); let gone = smoothstep(.02, .22, u.k[1].y - w); let there = smoothstep(.20, .44, u.k[1].z - w * .9); let veil = flow(vec3f(p * 1.2, u.t * .12 + u.seed)) * .05;
  let deep = mix(blurred(old, s, v.uv + veil, 6.), blurred(next, s, v.uv + veil, 6.), u.k[1].w) * .62 + .003; var col = mix(textureSampleLevel(old, s, v.uv, 0.).rgb, deep, gone); if (there > 0.) { col = mix(col, blurred(next, s, v.uv, 2.6 * (1. - there)), there); }
  let alpha = 1. - smoothstep(.9, 1., u.r); let live = min(1., u.a * 12.) * smoothstep(1., .8, u.r); return vec4f((encode(col) + dither(v.at.xy) * live) * alpha, alpha); }
`;

export async function motes({ hand, format, aspect, uniform, rand }) {
  const cell = 1 / LINES, across = Math.ceil((aspect + 2 * OVERLAP) / cell), N = across * Math.ceil((1 + 2 * OVERLAP) / cell), all = hand.buffer(N * 16), [drift, point, see] = await Promise.all([hand.compute(DRIFT, "drift"), hand.draw(POINT, { vertex: "point", fragment: "shine", format, blend: OVER }), hand.draw(SEE, { fragment: "see", format })]);
  const G = { drift: hand.bind(drift, { 0: uniform, 1: all }) }, spot = [(rand() - 0.5) * aspect * 0.8, (rand() - 0.5) * 0.7], ease = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
  return {
    cover: 1.0, reveal: 1.1, early: 0.95,
    pictures(old, next) { G.point = hand.bind(point, { 0: uniform, 1: all, 2: hand.linear, 3: old, 4: next }); G.see = hand.bind(see, { 0: uniform, 1: hand.linear, 2: old, 3: next }); },
    clock(s, k) { k.set([...spot, across, LINES, cell, 1.36 * Math.pow(Math.min(1.02, s.t / this.cover), 1.1), s.since < 0 ? -1 : -0.05 + 1.46 * Math.pow(Math.min(1, s.r / 0.86), 1.15), s.since < 0 ? 0 : ease(s.r / 0.4), 1.25, 0, 0, 0]); },
    frame(enc, view) { const c = enc.beginComputePass(); c.setPipeline(drift); c.setBindGroup(0, G.drift); c.dispatchWorkgroups(Math.ceil(N / 64)); c.end(); hand.pass(enc, view, see, G.see); hand.pass(enc, view, point, G.point, { load: true, count: 6, instances: N }); },
  };
}
