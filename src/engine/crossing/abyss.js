// The way into the Abyss. The old picture is the back wall of a tank that fills with water: a real surface with waves (a wave equation), every ray of the eye is bent
// where it meets that surface or the glass, a million rays of light fall through it and gather on the wall as caustics, and the water that pours in brings bubbles.
// As long as the bridge is not ready the old picture stays there, drowned, and its light goes on playing; then it is lost in the blue and the water clears before the bridge.
import { COMMON, FULL } from "./gpu.js";
const NX = 960, NZ = 384, RAYS = 1024, BUBBLES = 67584, D = 1.6, L = 0.62;

const WORLD = `${COMMON}
// k0: level, tilt, swell, inflow x | k1: murk, side, gush, deep | k2: width, depth (of the water's surface), rays per texel, step | k3: caustic size, clearing
const D = ${D}; const L = ${L}; const NX = ${NX}; const NZ = ${NZ};
fn waves(p: vec2f) -> vec3f { var h = 0.; var g = vec2f(0); var r = u.seed; let amp = u.k[0].z;
  for (var i = 0; i < 6; i++) { let f = f32(i); let a = (hash1(u32(r) * 31u + u32(i)) - .5) * 2.6 + select(0., PI, i % 2 == 1); let k = 7. + f * 5.3; let d = vec2f(cos(a), sin(a)); let ph = dot(d, p) * k - u.t * sqrt(15. * k) + f * 1.7; let s = amp * (.021 / (1. + f * .75)); h += s * sin(ph); g += s * k * cos(ph) * d; } return vec3f(h, g); }
`;
const SIM = `${WORLD}
@group(0) @binding(1) var<storage, read> now: array<f32>; @group(0) @binding(2) var<storage, read_write> old: array<f32>;
fn at(p: vec2i) -> f32 { let q = clamp(p, vec2i(0), vec2i(NX - 1, NZ - 1)); return now[q.y * NX + q.x]; }
@compute @workgroup_size(16, 8) fn wave(@builtin(global_invocation_id) id: vec3u) { let p = vec2i(id.xy); let i = p.y * NX + p.x; let c = at(p); let lap = at(p + vec2i(1, 0)) + at(p - vec2i(1, 0)) + at(p + vec2i(0, 1)) + at(p - vec2i(0, 1)) - 4. * c;
  let q = vec2f(f32(p.x) / f32(NX) - .5, f32(p.y) / f32(NZ)) * u.k[2].xy; let into = exp(-sq((q.x - u.k[0].w) / .2)) * u.k[1].z; let churn = (noise(vec3f(q * 34., u.t * 9.)) - .5) * (.12 + 2.2 * into) + (noise(vec3f(q * 13. + 5., u.t * 5.)) - .5) * (.1 + 1.6 * into);
  old[i] = (2. * c - old[i] + .25 * lap) * .9985 - c * .0008 + churn * .000075 * u.k[2].w; }
`;
const FIELD = `${WORLD}
@group(0) @binding(1) var<storage, read> now: array<f32>; @group(0) @binding(2) var out: texture_storage_2d<rgba16float, write>;
fn at(p: vec2i) -> f32 { let q = clamp(p, vec2i(0), vec2i(NX - 1, NZ - 1)); return now[q.y * NX + q.x]; }
@compute @workgroup_size(16, 8) fn field(@builtin(global_invocation_id) id: vec3u) { let p = vec2i(id.xy); let size = u.k[2].xy; let q = vec2f((f32(p.x) + .5) / f32(NX) - .5, (f32(p.y) + .5) / f32(NZ)) * size; let w = waves(q); let dx = size.x / f32(NX);
  let g = vec2f(at(p + vec2i(1, 0)) - at(p - vec2i(1, 0)), at(p + vec2i(0, 1)) - at(p - vec2i(0, 1))) / (2. * dx); let x = q.x / size.x;
  textureStore(out, p, vec4f(at(p) + w.x + u.k[0].y * x, clamp(g, vec2f(-.9), vec2f(.9)) + w.yz + vec2f(u.k[0].y / size.x, 0), 1)); }
`;
const LIGHT = `${WORLD}
@group(0) @binding(1) var field: texture_2d<f32>; @group(0) @binding(2) var s: sampler; @group(0) @binding(3) var<storage, read_write> sum: array<atomic<u32>>;
const SUN = vec3f(.16, -1., -.62);
@compute @workgroup_size(8, 8) fn rays(@builtin(global_invocation_id) id: vec3u) { let cell = (vec2f(id.xy) + .5) / ${RAYS}.; let size = u.k[2].xy; let p = vec2f((cell.x - .5) * size.x, cell.y * size.y); let f = textureSampleLevel(field, s, cell, 0.);
  let n = normalize(vec3f(-f.y, 1., -f.z)); let d = refract(normalize(vec3f(SUN.x * u.k[1].y, SUN.yz)), n, 1. / 1.33); if (d.z > -.02) { return; } let go = p.y / -d.z; let hit = vec2f(p.x + d.x * go, f.x + u.k[0].x + d.y * go);
  let map = vec2f(u.k[3].xy); let q = vec2f(hit.x / u.aspect + .5, .5 - hit.y) * map - .5; let b = vec2i(floor(q)); let w = fract(q); if (any(b < vec2i(0)) || any(b >= vec2i(map) - 1)) { return; } let row = i32(map.x); let i = b.y * row + b.x;
  atomicAdd(&sum[i], u32((1. - w.x) * (1. - w.y) * 256.)); atomicAdd(&sum[i + 1], u32(w.x * (1. - w.y) * 256.)); atomicAdd(&sum[i + row], u32((1. - w.x) * w.y * 256.)); atomicAdd(&sum[i + row + 1], u32(w.x * w.y * 256.)); }
`;
const GATHER = `${WORLD}
@group(0) @binding(1) var<storage, read_write> sum: array<u32>; @group(0) @binding(2) var out: texture_storage_2d<rgba16float, write>;
@compute @workgroup_size(8, 8) fn gather(@builtin(global_invocation_id) id: vec3u) { let map = vec2i(u.k[3].xy); let p = vec2i(id.xy); if (any(p >= map)) { return; } var c = 0.; for (var y = -1; y <= 1; y++) { for (var x = -1; x <= 1; x++) { let q = clamp(p + vec2i(x, y), vec2i(0), map - 1); c += f32(sum[q.y * map.x + q.x]) * f32((2 - abs(x)) * (2 - abs(y))) / 16.; } }
  textureStore(out, p, vec4f(c / 256. / u.k[2].z, 0, 0, 1)); }
@compute @workgroup_size(64) fn clear(@builtin(global_invocation_id) id: vec3u) { if (id.x < arrayLength(&sum)) { sum[id.x] = 0u; } }
`;
// What is soft everywhere is worked out for every fourth point only: how the water sways (x, y), the shafts of light (z), and where it clears first (w).
const DRIFT = `${WORLD}
@group(0) @binding(1) var out: texture_storage_2d<rgba16float, write>;
fn shafts(p: vec2f) -> f32 { let sun = vec2f(u.k[1].y * .55, 1.35); let d = p - sun; let a = atan2(d.x, -d.y); let far = length(d); let b = noise(vec3f(a * 13. + u.seed, u.t * .35, 1.)) * noise(vec3f(a * 31. - u.t * .22, u.t * .5, 5.)); return smoothstep(.16, .62, b) * exp(-far * .55) * smoothstep(0., .5, u.k[0].x + u.k[1].w - p.y); }
@compute @workgroup_size(8, 8) fn drift(@builtin(global_invocation_id) id: vec3u) { let size = vec2f(textureDimensions(out)); if (any(vec2f(id.xy) >= size)) { return; } let v = (vec2f(id.xy) + .5) / size; let p = vec2f((v.x - .5) * u.aspect, .5 - v.y); var light = 0.; var n = 0.; if (u.k[1].x > .7) { light = shafts(p); } if (u.r > 0.) { n = fbm(vec3f(p * 2.6 + vec2f(0, -u.t * .45), u.t * .35 + u.seed)); }
  textureStore(out, id.xy, vec4f(flow(vec3f(p * 5., u.t * 1.1)) * .0035 + flow(vec3f(p * 17., u.t * 1.7)) * .0008, light, n)); }
`;
// ---- what the eye sees
const SEE = `${WORLD} ${FULL}
@group(0) @binding(1) var s: sampler; @group(0) @binding(2) var old: texture_2d<f32>; @group(0) @binding(3) var next: texture_2d<f32>; @group(0) @binding(4) var field: texture_2d<f32>; @group(0) @binding(5) var light: texture_2d<f32>; @group(0) @binding(6) var edge: sampler; @group(0) @binding(7) var drift: texture_2d<f32>;
fn drifting(p: vec2f) -> vec4f { return textureSampleLevel(drift, edge, vec2f(p.x / u.aspect + .5, .5 - p.y), 0.); }
fn wall(p: vec2f, soft: f32) -> vec3f { return blurred(old, s, vec2f(p.x / u.aspect + .5, .5 - p.y), soft); }
fn sea(p: vec2f) -> vec4f { var f = textureSampleLevel(field, edge, vec2f(p.x / u.k[2].x + .5, p.y / u.k[2].y), 0.); f.x += u.k[0].x; return f; }
fn scatter(y: f32, x: f32) -> vec3f { let under = max(0., u.k[0].x + u.k[1].w - y); let up = exp(-under * .85); return mix(vec3f(.0008, .010, .034), vec3f(.005, .085, .20), up) + vec3f(.03, .20, .30) * up * up * .5 * exp(-sq((x - u.k[1].y * .35) / 1.1)); }
fn water(q: vec2f, dist: f32, fine: f32) -> vec3f { let sway = drifting(q).xy; let c = textureSampleLevel(light, edge, vec2f(q.x / u.aspect + .5, .5 - q.y), 0.).r; let under = max(0., u.k[0].x - q.y);
  let lit = .42 + .66 * mix(1., c, smoothstep(0., .1, under) * exp(-under * .35)); let murk = u.k[1].x; let depth = dist + under * .55; let t = exp(-vec3f(2.5, .72, .36) * murk * depth); let base = wall(q + sway, murk * .32 + fine);
  let room = mix(.4 + .75 * min(1., dot(textureSampleLevel(old, s, vec2f(.5), 9.).rgb, vec3f(.6))), 1., smoothstep(1.4, 3., murk)); return base * lit * t * smoothstep(3.9, 2.4, murk) + room * scatter(q.y, q.x) * (1. - exp(-vec3f(1.25) * murk * depth)); }
fn dry(p: vec2f) -> vec3f { return wall(p, 0.); }
fn seen(p: vec2f, soft: vec4f) -> vec3f {
  let rd = vec3f(p, -D); let g = vec3f(p * (D - L) / D, L); let top = sea(vec2f(g.x, L)); let room = abs(u.k[0].y) * .5 + .1 * u.k[0].z + .07; var col: vec3f; let gap = g.y - top.x;
  if (gap > 0.) { // the eye is above the water here: the wall is dry, or the surface lies before it
    col = dry(p); let low = u.k[0].x + room; if (p.y < low) { let a = (D - L) / D; var start = a; if (g.y > low) { start = clamp(low / p.y, a, 1.); if (p.y >= 0.) { start = a; } } var was = start; var hit = -1.; const N = 28; for (var i = 1; i <= N; i++) { let k = mix(start, 1., f32(i) / f32(N)); let q = vec3f(p * k, D * (1. - k)); if (q.y < sea(q.xz).x) { hit = k; break; } was = k; }
      if (hit > 0.) { for (var i = 0; i < 6; i++) { let k = (was + hit) * .5; let q = vec3f(p * k, D * (1. - k)); if (q.y < sea(q.xz).x) { hit = k; } else { was = k; } } let q = vec3f(p * hit, D * (1. - hit)); let f = sea(q.xz); let n = normalize(vec3f(-f.y, 1., -f.z)); let d = normalize(rd); let cosi = max(0., -dot(d, n)); let fr = .02 + .98 * pow(1. - cosi, 5.);
        let r = reflect(d, n); var m = q.xy; if (r.z < -.01) { m += r.xy * (q.z / -r.z); } else { m += r.xy * .5; } let t = refract(d, n, 1. / 1.33); var w = q.xy; var go = .4; if (t.z < -.01) { go = q.z / -t.z; w += t.xy * go; } let glint = pow(max(0., dot(r, normalize(vec3f(-.16 * u.k[1].y, .8, -.75)))), 90.) * .5; col = mix(water(w, go, 1.4), wall(m, 1.5) * .92, fr) + vec3f(.8, .95, 1.) * glint * smoothstep(0., .1, u.a); } }
  } else { // and here below it
    let d = refract(normalize(rd), vec3f(0, 0, 1), 1. / 1.33); let n0 = vec2f(top.y, 0.) * smoothstep(.02, 0., -gap); let whole = L / -d.z; var hit = -1.; var was = 0.; if (d.y * whole + g.y > u.k[0].x - room) { const N = 28; for (var i = 1; i <= N; i++) { let k = whole * f32(i) / f32(N); let q = g + d * k; if (q.y > sea(q.xz).x) { hit = k; break; } was = k; } }
    if (hit > 0.) { for (var i = 0; i < 6; i++) { let k = (was + hit) * .5; let q = g + d * k; if (q.y > sea(q.xz).x) { hit = k; } else { was = k; } } let q = g + d * hit; let f = sea(q.xz); let n = normalize(vec3f(f.y, -1., f.z)); let t = refract(d, n, 1.33); let r = reflect(d, n); let go = q.z / max(.05, -r.z); let mirror = water(q.xy + r.xy * go, hit + go, 1.8); let cosi = max(0., -dot(d, n)); var fr = 1.; var sky = vec3f(0); if (dot(t, t) > .5) { let ct = sqrt(max(0., 1. - 1.77 * (1. - cosi * cosi))); fr = .02 + .98 * pow(1. - ct, 5.); let far = q.z / max(.08, -t.z); sky = wall(q.xy + t.xy * far, 1.) * exp(-vec3f(2.3, .62, .4) * u.k[1].x * hit) * 1.08; } col = mix(sky, mirror, fr); }
    else { let q = g + d * whole; col = water(q.xy + n0 * .03, whole, 0.); }
    let y = g.y; col += vec3f(.05, .25, .36) * soft.z * smoothstep(.7, 3., u.k[1].x) * .8; }
  let line = gap / .0032; let skin = exp(-line * line); let lip = exp(-sq((gap - .0052) / .0022)); if (u.a > 0.) { col = mix(col, col * vec3f(.28, .42, .5), skin * .8) + vec3f(.55, .75, .8) * lip * .22 * (dot(wall(p, 5.), vec3f(.33)) + .15); }
  return col; }
@fragment fn see(v: Full) -> @location(0) vec4f { let p = vec2f((v.uv.x - .5) * u.aspect, .5 - v.uv.y); let soft = drifting(p); let clear = clearing(p, soft.w); if (clear >= 1.) { return vec4f(textureSampleLevel(next, s, v.uv, 0.).rgb, 0.); }
  // at the surface the picture is bent and folded: there every point is looked at four times
  var col = vec3f(0.); if (abs(p.y - u.k[0].x) < abs(u.k[0].y) * .5 + .1 * u.k[0].z + .16) { for (var i = 0; i < 4; i++) { col += min(seen(p + array(vec2f(-.125, -.375), vec2f(.375, -.125), vec2f(-.375, .125), vec2f(.125, .375))[i] / u.size.y, soft), vec3f(1.6)) * .25; } } else { col = seen(p, soft); }
  if (clear > 0.) { let push = soft.xy * 3.5 * (1. - clear); let veil = pow(1. - clear, 1.6); let there = blurred(next, s, v.uv + push, veil * 3.6) * exp(-vec3f(5., 1.7, 1.) * veil); col = mix(col, there, smoothstep(0., .75, clear)); }
  return vec4f(col, 1. - smoothstep(.86, 1., clear)); }
`;
const CLEAR = `fn clearing(p: vec2f, n: f32) -> f32 { if (u.r <= 0.) { return 0.; } let far = length(p * vec2f(.8, 1.) - vec2f(u.k[3].w, .02)); return smoothstep(0., 1., (u.r * 2.35 - far * .75 - n * 1.05 + .34) / .62); }`;
const SHOW = `${WORLD} ${FULL} @group(0) @binding(1) var scene: texture_2d<f32>; @fragment fn show(v: Full) -> @location(0) vec4f { let c = textureLoad(scene, vec2i(v.at.xy), 0); let wet = smoothstep(0., .06, u.a); let rgb = encode(mix(c.rgb, soft(c.rgb), wet * smoothstep(1., .9, u.r))) + dither(v.at.xy); return vec4f(rgb * c.a, c.a); }`;
// ---- bubbles
const LIFE = `${WORLD} struct Bubble { p: vec3f, size: f32, v: vec3f, age: f32 }
@group(0) @binding(1) var<storage, read_write> all: array<Bubble>; @group(0) @binding(2) var field: texture_2d<f32>; @group(0) @binding(3) var edge: sampler;
fn top(p: vec3f) -> f32 { return textureSampleLevel(field, edge, vec2f(p.x / u.k[2].x + .5, p.z / u.k[2].y), 0.).x + u.k[0].x; }
@compute @workgroup_size(64) fn live(@builtin(global_invocation_id) id: vec3u) { if (id.x >= arrayLength(&all)) { return; } var b = all[id.x]; let n = id.x * 7u + u32(u.t * 977.) * 131u + u32(u.seed); let q = hash3(n); let w = hash3(n + 77777u); let part = f32(id.x) / ${BUBBLES}.;
  if (b.age <= 0.) { let gush = u.k[1].z; let burst = u.k[3].z; let z = .03 + q.z * (L - .05);
    let spot = select(u.k[0].w + (w.x + w.y + w.z - 1.5) * .5, (w.x - .5) * u.aspect, hash1(n + 5u) < .3); if (q.x < gush * u.dt * 5. * smoothstep(.42, .62, noise(vec3f(spot * 7., u.t * 3., u.seed))) && part < .62) { let size = .0005 + .0007 * w.y + .0022 * pow(hash1(n + 9u), 7.) + .012 * pow(hash1(n + 19u), 90.); b = Bubble(vec3f(spot, 0., z), size, vec3f((w.y - .5) * .5, -(.25 + 1.1 * hash1(n + 13u)) * exp(-sq((spot - u.k[0].w) / .35)) - .12, 0.), .5 + 1.3 * hash1(n + 11u)); b.p.y = top(b.p) - .01 - .03 * w.z; }
    else if (burst > 0. && q.x < burst * u.dt * 5.) { let x = (w.x - .5) * u.aspect * 1.05; if (noise(vec3f(x * 2.6, u.seed, u.t * .8)) > .54 && part < .34) { let size = .0005 + .0008 * w.z + .0024 * pow(hash1(n + 9u), 6.) + .026 * pow(hash1(n + 19u), 80.); b = Bubble(vec3f(x, -.52 - .2 * w.y, z), size, vec3f(0., 1.7 + 1.5 * hash1(n + 17u), 0.), 1.2); } }
    else if (part > .985 && q.x < u.dt * 1.5) { b = Bubble(vec3f((w.x - .5) * u.aspect, -.5 + w.y * .7, z), .0008 + .0035 * pow(w.z, 5.), vec3f(0), 1. + 2. * w.y); }
    all[id.x] = b; return; }
  let rise = .16 + 4.2 * sqrt(b.size) * (1. + u.r * 6.); let f = flow(vec3f(b.p.xy * 5., u.t * .9 + b.p.z * 2.)) * .11 + flow(vec3f(b.p.xy * 15. + 3., u.t * 1.6)) * .05; let want = vec3f(f.x, f.y + rise, 0.); b.v += (want - b.v) * (1. - exp(-u.dt * (3.5 + .012 / b.size * .4))); b.p += b.v * u.dt; b.p.x += sin(u.t * 17. + f32(id.x)) * b.size * u.dt * 5.; b.age -= u.dt;
  if (b.p.y > top(b.p) - b.size * .6 || b.p.y > .75) { b.age = 0.; } all[id.x] = b; }
`;
const FOAM = `${WORLD} struct Bubble { p: vec3f, size: f32, v: vec3f, age: f32 }
@group(0) @binding(1) var<storage, read> all: array<Bubble>; @group(0) @binding(2) var scene: texture_2d<f32>; @group(0) @binding(3) var s: sampler;
struct V { @builtin(position) at: vec4f, @location(0) q: vec2f, @location(1) @interpolate(flat) mid: vec2f, @location(2) @interpolate(flat) r: f32, @location(3) @interpolate(flat) a: f32, @location(4) @interpolate(flat) z: f32 }
@vertex fn bubble(@builtin(vertex_index) i: u32, @builtin(instance_index) n: u32) -> V { let b = all[n]; var o: V; if (b.age <= 0.) { o.at = vec4f(2, 2, 0, 1); return o; } let c = array(vec2f(-1, -1), vec2f(1, -1), vec2f(-1, 1), vec2f(-1, 1), vec2f(1, -1), vec2f(1, 1))[i]; let k = D / (D - b.p.z); let m = b.p.xy * k; var r = b.size * k; let least = 1.1 / u.size.y; let thin = min(1., sq(r / least)); r = max(r, least);
  let fast = clamp(b.v.y * u.dt * .35, 0., r * 1.2); o.at = vec4f((m.x + c.x * r * 1.15) / u.aspect * 2., (m.y + c.y * (r * 1.15 + fast)) * 2., 0, 1); o.q = c * 1.15; o.mid = vec2f(m.x / u.aspect + .5, .5 - m.y); o.r = r; o.a = thin * smoothstep(0., .25, b.age) * smoothstep(.86, .56, u.r); o.z = b.p.z; return o; }
@fragment fn look(v: V) -> @location(0) vec4f { let d = length(v.q); let px = v.r * u.size.y; let cover = smoothstep(1. + .7 / px, 1. - .7 / px, d); if (cover <= 0.) { discard; } let murk = exp(-vec3f(1.6, .5, .3) * min(u.k[1].x, 2.5) * (L - v.z)); let day = vec3f(.62, .9, 1.) * (.35 + .4 * smoothstep(-.8, .5, .5 - v.mid.y)) * murk;
  let small = smoothstep(5., 2., px); let nz = sqrt(max(0., 1. - d * d)); let turn = v.q * vec2f(-1, 1) * v.r * (.5 + 1.9 * d * d); let through = textureSampleLevel(scene, s, v.mid + turn * vec2f(1. / u.aspect, 1.), 0.).rgb; let rim = pow(1. - nz, 2.6); let up = smoothstep(.2, 1., dot(v.q / max(d, .001), vec2f(.25, .97))) * smoothstep(.45, .8, d) * smoothstep(1., .9, d); let spot = exp(-sq(length(v.q - vec2f(-.36, .48)) / .16));
  let big = through * (1. - .55 * rim) + day * (rim * .5 + up * .75 + spot * 1.); let a = v.a * cover * mix(.9, .34, small); return vec4f((encode(mix(big, day * 1.05, small))) * a, a); }
`;

export async function abyss({ hand, format, size, aspect, uniform, rand, turn: count = 0 }) {
  const T = GPUTextureUsage, width = aspect + 0.24, depth = (width / NX) * NZ, side = count % 2 ? -1 : 1, way = rand() < 0.3 ? 0 : side * (0.55 + 0.3 * rand()) * aspect * 0.5, lean = way ? -Math.sign(way) * (0.16 + 0.1 * rand()) : 0, map = [640, Math.round(640 / aspect)], tz = 0.62 / Math.hypot(1, 0.62, 0.16) / 1.33, ty = Math.sqrt(1 - tz * tz - (0.16 / 1.19 / 1.33) ** 2);
  const water = [hand.buffer(NX * NZ * 4), hand.buffer(NX * NZ * 4)], field = hand.texture(NX, NZ, "rgba16float", T.STORAGE_BINDING), sum = hand.buffer(map[0] * map[1] * 4), light = hand.texture(...map, "rgba16float", T.STORAGE_BINDING), scene = hand.texture(...size), small = size.map((x) => Math.ceil(x / 4)), soft = hand.texture(...small, "rgba16float", T.STORAGE_BINDING), foam = hand.buffer(BUBBLES * 32), see = SEE.replace("fn dry(", `${CLEAR}\nfn dry(`);
  const [wave, flat, rays, gather, clear, look, show, live, dots, drift] = await Promise.all([hand.compute(SIM, "wave"), hand.compute(FIELD, "field"), hand.compute(LIGHT, "rays"), hand.compute(GATHER, "gather"), hand.compute(GATHER, "clear"), hand.draw(see, { fragment: "see", format: "rgba16float" }), hand.draw(SHOW, { fragment: "show", format }), hand.compute(LIFE, "live"), hand.draw(FOAM, { vertex: "bubble", fragment: "look", format, blend: { color: { srcFactor: "one", dstFactor: "one-minus-src-alpha" }, alpha: { srcFactor: "one", dstFactor: "one-minus-src-alpha" } } }), hand.compute(DRIFT, "drift")]);
  const G = { wave: [0, 1].map((i) => hand.bind(wave, { 0: uniform, 1: water[i], 2: water[1 - i] })), field: [0, 1].map((i) => hand.bind(flat, { 0: uniform, 1: water[1 - i], 2: field })), rays: hand.bind(rays, { 0: uniform, 1: field, 2: hand.clamp, 3: sum }), gather: hand.bind(gather, { 0: uniform, 1: sum, 2: light }), clear: hand.bind(clear, { 1: sum }), drift: hand.bind(drift, { 0: uniform, 1: soft }), show: hand.bind(show, { 0: uniform, 1: scene }), live: hand.bind(live, { 0: uniform, 1: foam, 2: field, 3: hand.clamp }), dots: hand.bind(dots, { 0: uniform, 1: foam, 2: scene, 3: hand.clamp }) };
  let turn = 0, steps = 0, left = 0; const ease = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); }, mid = (rand() - 0.5) * 0.4, dens = (RAYS * RAYS) / (width * depth * (ty / tz)) / (map[1] * map[1]);
  return {
    cover: 1.0, reveal: 0.95, early: 0.94,
    pictures(old, next) { G.see = hand.bind(look, { 0: uniform, 1: hand.linear, 2: old, 3: next, 4: field, 5: light, 6: hand.clamp, 7: soft }); },
    clock(s, k) { // the water comes with a rush from one side, sloshes back and stands above
      const a = s.t / this.cover, up = ease(a * 0.92 + 0.06) * 0.55 + Math.min(1.25, a * a) * 0.45, level = -0.55 + 1.23 * up + Math.max(0, a - 1) * 0.35, slosh = lean * Math.cos(a * 5.2) * Math.exp(-a * 1.1) * Math.min(1, a * 5), drowned = 0.7 + 1.45 * ease((a - 0.48) / 0.60) + 0.5 * (1 - Math.exp(-Math.max(0, a - 1) * 0.5)), murk = drowned + (4.3 - drowned) * ease(s.since / 0.34); left += s.dt * 240 * 1.6; steps = Math.min(14, Math.floor(left)); left -= steps;
      const gush = Math.min(1, a * 6) * (1 - ease((a - 0.72) / 0.35)), burst = s.r > 0 ? Math.exp(-(((s.since - 0.07) / 0.11) ** 2)) : 0;
      k.set([level, slosh, 0.35 + 0.75 * Math.min(1, a * 3) * Math.exp(-Math.max(0, a - 0.9)), way, murk, side, gush, Math.max(0, a - 0.85) * 0.5, width, depth, dens, 1, map[0], map[1], burst, mid]);
    },
    frame(enc, view) {
      const c = enc.beginComputePass(); c.setPipeline(wave); for (let i = 0; i < steps; i++) { c.setBindGroup(0, G.wave[turn]); c.dispatchWorkgroups(NX / 16, NZ / 8); turn = 1 - turn; } c.setPipeline(flat); c.setBindGroup(0, G.field[1 - turn]); c.dispatchWorkgroups(NX / 16, NZ / 8);
      c.setPipeline(clear); c.setBindGroup(0, G.clear); c.dispatchWorkgroups(Math.ceil((map[0] * map[1]) / 64)); c.setPipeline(rays); c.setBindGroup(0, G.rays); c.dispatchWorkgroups(RAYS / 8, RAYS / 8); c.setPipeline(gather); c.setBindGroup(0, G.gather); c.dispatchWorkgroups(Math.ceil(map[0] / 8), Math.ceil(map[1] / 8));
      c.setPipeline(drift); c.setBindGroup(0, G.drift); c.dispatchWorkgroups(Math.ceil(small[0] / 8), Math.ceil(small[1] / 8)); c.setPipeline(live); c.setBindGroup(0, G.live); c.dispatchWorkgroups(BUBBLES / 64); c.end();
      hand.pass(enc, scene.createView(), look, G.see); hand.pass(enc, view, show, G.show); hand.pass(enc, view, dots, G.dots, { load: true, count: 6, instances: BUBBLES });
    },
  };
}
