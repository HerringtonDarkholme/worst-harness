// The way into the car. Everything rushes towards the eye: the old picture is drawn out from one point into lines of light, its lights come loose and fly past, and they
// become a wet road at night, seen as a camera sees it that is open for too long. Then the car slows down, the lines grow short, and the road stands there.
// The old picture is laid out as angle and distance, and the light along each angle is added up once. After that a line of any length costs two looks into the table.
import { COMMON, FULL, OVER } from "./gpu.js";
const TURNS = 3072, FAR = 768, NEAR = 0.006, WIDE = 2.6, LAMPS = 56, WINDOWS = 17000, SPARKS = 60000, CARS = 72, DASHES = 160, RAIN = 5000;

const WORLD = `${COMMON}
// k0: the point x, y, zoom and length of the old picture | k1: zoom, length and presence of the new one, how much night | k2: way gone, speed, how long the camera is open, lights | k3: -, -, how much the lights of each picture count
fn emphasis(c: vec3f, mean: f32) -> vec3f { let l = max(c.r, max(c.g, c.b)); return c * min(3., sq(l / (mean * 1.9 + .07))); }
const LOW = ${Math.log(NEAR)}; const SPAN = ${Math.log(WIDE / NEAR)};
`;
const TABLE = `${WORLD}
@group(0) @binding(1) var t: texture_2d<f32>; @group(0) @binding(2) var s: sampler; @group(0) @binding(3) var<storage, read_write> sum: array<vec4f>;
@compute @workgroup_size(1) fn table(@builtin(global_invocation_id) id: vec3u) { let mean = dot(textureSampleLevel(t, s, vec2f(.5), 12.).rgb, vec3f(.3, .5, .2)); let a = (f32(id.x) + .5) / ${TURNS}. * 2. * PI; let way = vec2f(cos(a), sin(a)); var all = vec4f(0);
  for (var i = 0u; i < ${FAR}u; i++) { let r = exp(LOW + (f32(i) + .5) / ${FAR}. * SPAN); let p = u.k[0].xy + way * r; let uv = vec2f(p.x / u.aspect + .5, .5 - p.y); let away = max(0., max(abs(uv.x - .5), abs(uv.y - .5)) - .5); let c = textureSampleLevel(t, s, uv, clamp(log2(r * 2. * PI / ${TURNS}. * f32(textureDimensions(t).y)), 0., 6.)).rgb; all += vec4f(emphasis(c, mean) * exp(-away * 3.), 1.); sum[id.x * ${FAR}u + i] = all; } }
`;
// ---- the lights of the road: x right, y up from the eye, z ahead, in metres
const ROAD = `${WORLD} ${FULL}
@group(0) @binding(1) var old: texture_2d<f32>; @group(0) @binding(2) var s: sampler;
struct V { @builtin(position) at: vec4f, @location(0) q: vec2f, @location(1) @interpolate(flat) color: vec3f, @location(2) @interpolate(flat) shape: vec2f }
const F = 1.05; const DEEP = 260.; const EYE = 1.35;
fn put(p: vec3f) -> vec2f { return u.k[0].xy + p.xy * F / p.z; }
fn city(n: u32) -> vec3f { let h = hash1(n); return select(select(select(vec3f(1., .62, .28), vec3f(1., .82, .58), h > .45), vec3f(.35, .75, 1.), h > .74), vec3f(1., .25, .5), h > .9); }
@vertex fn streak(@builtin(vertex_index) i: u32, @builtin(instance_index) n: u32) -> V {
  var o: V; o.at = vec4f(2, 2, 0, 1); var k = n; var p = vec3f(0); var size = .1; var color = vec3f(0); var gone = u.k[2].x; var along = u.k[2].y * u.k[2].z; let light = u.k[2].w; var least = 1.2; let mirror = (k & 1u) == 1u; k = k >> 1u;
  if (k < ${SPARKS / 2}u) { // a light of the old picture that came loose
    let id = (n * 2654435761u) % 4294967291u; let q = hash3(n + 11u); let uv = q.xy; let c = textureSampleLevel(old, s, uv, 2.).rgb; let w = vec2f((uv.x - .5) * u.aspect, .5 - uv.y) - u.k[0].xy; let z0 = 7. + 60. * q.z; p = vec3f(w * z0 / F, z0 - gone); let c2 = emphasis(c, dot(textureSampleLevel(old, s, vec2f(.5), 12.).rgb, vec3f(.3, .5, .2))); if (max(c2.r, max(c2.g, c2.b)) < .35 || p.z < .5) { return o; } color = c2 * .13 * smoothstep(0., 2.2, gone) * smoothstep(170., 80., gone); size = .016; along *= .75; least = 1.1; }
  else { k -= ${SPARKS / 2}u; let q = hash3(k * 5u + 3u); let w = hash3(k * 5u + 40003u); let side = select(-1., 1., (k & 1u) == 1u);
    if (k < ${LAMPS}u) { p = vec3f(side * 8.2, 7.4 - EYE, (f32(k >> 1u) + .5 * f32(k & 1u)) / ${LAMPS / 2}. * DEEP); color = vec3f(1., .52, .17) * 2.6; size = .30; }
    else if (k < ${LAMPS + CARS}u) { let ahead = q.x > .45; let lane = floor(w.x * 2.) * 3.5; if (ahead) { p = vec3f(1.9 + lane + side * .72, .82 - EYE, w.y * DEEP); gone *= .34; along *= .34; color = vec3f(1., .055, .03) * 5.; size = .11; } else { p = vec3f(-5.6 - lane + side * .74, .72 - EYE, w.y * DEEP); gone *= 1.75; along *= 1.75; color = vec3f(1., .93, .82) * 6.; size = .13; } let pair = hash3((k >> 1u) * 5u + 90001u); p.z = pair.y * DEEP; p.x = select(-5.6 - floor(pair.x * 2.) * 3.5, 1.9 + floor(pair.x * 2.) * 3.5, pair.z > .5) + side * .72; if (pair.z > .5) { gone = u.k[2].x * .34; along = u.k[2].y * u.k[2].z * .34; color = vec3f(1., .055, .03) * 5.; } else { gone = u.k[2].x * 1.75; along = u.k[2].y * u.k[2].z * 1.75; color = vec3f(1., .93, .82) * 5.; } }
    else if (k < ${LAMPS + CARS + DASHES}u) { if (mirror) { return o; } let m = k - ${LAMPS + CARS}u; p = vec3f(array(-3.6, .15, 3.65, 7.2)[m % 4u], -EYE, f32(m / 4u) / ${DASHES / 4}. * DEEP); color = vec3f(.9, .86, .78) * .42; size = .09; along = max(along, 2.4); }
    else if (k < ${LAMPS + CARS + DASHES + WINDOWS}u) { let house = u32(q.x * 70.); let hh = hash3(house * 7u + 501u); let far = 15. + 26. * hh.x; let tall = 12. + 46. * hh.y * hh.y; p = vec3f(select(-1., 1., hh.z > .5) * (far + 1.5 * w.x), floor(w.y * tall / 3.2) * 3.2 + 1.2, (f32(house) + floor(q.y * 7.) / 8.) / 70. * DEEP); color = city(house * 3u + u32(w.z * 2.)) * (.10 + .9 * pow(hash1(k + 77u), 6.)) * .42; size = .28; }
    else { if (mirror) { return o; } p = vec3f((q.x - .5) * 14., (q.y - .5) * 8., q.z * 34.); p.y -= fract(u.t * 1.3 + w.x) * .8; gone *= .8; along *= .55; color = vec3f(.55, .62, .75) * .10; size = .006; least = 1.; p.z = fract((p.z - gone) / 34.) * 34.; gone = 0.; }
    if (gone != 0.) { p.z = fract((p.z - gone) / DEEP) * DEEP; } color *= light * smoothstep(DEEP, DEEP * .7, p.z); }
  if (mirror && n / 2u >= ${SPARKS / 2}u) { p.y = -2. * EYE - p.y; color *= vec3f(.16, .17, .19) * exp(-p.z * .004); size *= 2.4; }
  let near = max(p.z, .55); let back = near + max(along, .02); let head = put(vec3f(p.xy, near)); let tail = put(vec3f(p.xy, back)); let line = (head - tail) * u.size.y; let long = length(line); let way = select(vec2f(1, 0), line / max(long, .0001), long > .01); let px = size * F / mix(near, back, .35) * u.size.y; let half = clamp(px * .5, least * .5, 26.); color *= min(1., px / least) * mix(1., .55, smoothstep(200., 2200., long));
  if (max(color.r, max(color.g, color.b)) < .004 || p.z < .55) { return o; } let c = array(vec2f(0, -1), vec2f(1, -1), vec2f(0, 1), vec2f(0, 1), vec2f(1, -1), vec2f(1, 1))[i]; let w2 = half + 1.; let pos = tail * u.size.y + way * (c.x * (long + 2. * w2) - w2) + vec2f(-way.y, way.x) * c.y * w2; o.at = vec4f(pos.x / u.size.x * 2., pos.y / u.size.y * 2., 0, 1); o.q = vec2f(c.x * (long + 2. * w2) - w2, c.y * w2); o.color = color; o.shape = vec2f(long, half); return o; }
@fragment fn glow(v: V) -> @location(0) vec4f { let d = length(vec2f(max(max(-v.q.x, v.q.x - v.shape.x), 0.), v.q.y)); let a = smoothstep(v.shape.y + .8, max(0., v.shape.y - 1.4), d); let fade = mix(1., smoothstep(-v.shape.y, v.shape.x + 1., v.q.x) , smoothstep(4., 40., v.shape.x)); return vec4f(v.color * a * (.25 + .75 * fade), 1.); }
`;
// ---- all of it together
const SEE = `${WORLD} ${FULL}
@group(0) @binding(1) var s: sampler; @group(0) @binding(2) var old: texture_2d<f32>; @group(0) @binding(3) var next: texture_2d<f32>; @group(0) @binding(4) var<storage, read> was: array<vec4f>; @group(0) @binding(5) var<storage, read> will: array<vec4f>; @group(0) @binding(6) var lights: texture_2d<f32>; @group(0) @binding(7) var edge: sampler;
fn total(which: i32, a: i32, r: f32) -> vec4f { let x = clamp(r, 0., ${FAR - 1}.); let j = i32(floor(x)); let i = ((a + ${TURNS}) % ${TURNS}) * ${FAR}; let k = min(j + 1, ${FAR - 1}); if (which == 0) { return mix(was[i + j], was[i + k], x - f32(j)); } return mix(will[i + j], will[i + k], x - f32(j)); }
fn line(which: i32, d: vec2f, zoom: f32, long: f32) -> vec3f { let turn = (atan2(d.y, d.x) / (2. * PI) + 1.) * ${TURNS}. - .5; let a = i32(floor(turn)); let f = fract(turn); let r = (log(max(length(d), ${NEAR})) - LOW - zoom) / SPAN * ${FAR}. - .5; let e = r - max(1., long / SPAN * ${FAR}.); let v = mix(total(which, a, r) - total(which, a, e), total(which, a + 1, r) - total(which, a + 1, e), f); if (v.a < .5) { return vec3f(0); } return v.rgb / v.a; }
fn plain(which: i32, d: vec2f, zoom: f32, long: f32, sharp: f32, mean: f32, lift: f32) -> vec3f { var c = vec3f(0); var all = 0.; let count = select(20, 1, long < .0004); let r = length(d) * u.size.y; let lod = select(max(0., log2(r * long / 20.) - .6), 0., count == 1); let shake = fract(52.9829189 * fract(dot(floor(d * u.size.y), vec2f(.06711056, .00583715))));
  for (var i = 0; i < count; i++) { let k = exp(-zoom - long * (f32(i) + select(shake, 0., count == 1)) / f32(count)); let p = u.k[0].xy + d * k; let uv = vec2f(p.x / u.aspect + .5, .5 - p.y); var one: vec3f; if (which == 0) { one = textureSampleLevel(old, s, uv, lod).rgb; } else { one = textureSampleLevel(next, s, uv, lod).rgb; } c += mix(one, emphasis(one, mean), lift); all += 1.; } return c / all; }
fn drawn(which: i32, d: vec2f, zoom: f32, long: f32, mean: f32, lift: f32) -> vec3f { let k = smoothstep(.09, .2, long); var c = vec3f(0); if (k < 1.) { c = plain(which, d, zoom, long, 0., mean, lift); } if (k > 0.) { c = mix(c, vec3f(line(which, d, zoom, long * 1.08).r, line(which, d, zoom, long).g, line(which, d, zoom, long * .93).b), k); } return c; }
@fragment fn see(v: Full) -> @location(0) vec4f { let p = vec2f((v.uv.x - .5) * u.aspect, .5 - v.uv.y); let d = p - u.k[0].xy; let far = length(d); var col = vec3f(0); let night = u.k[1].w;
  let h = d.y; let haze = exp(-abs(h) * 7.) ; let road = smoothstep(.0, -.05, h); var dark = mix(vec3f(.004, .005, .010) + vec3f(.055, .026, .013) * haze * exp(-sq(d.x / 1.1)), vec3f(.006, .006, .008) + vec3f(.05, .026, .014) * exp(h * 9.) * exp(-sq(d.x / .7)), road); dark *= .6 + .8 * smoothstep(0., .3, u.k[2].y * .01);
  let there = u.k[1].z; var stays = 1. - night; if (stays > 0.) { col = drawn(0, d, u.k[0].z, u.k[0].w, dot(textureSampleLevel(old, s, vec2f(.5), 12.).rgb, vec3f(.3, .5, .2)), u.k[3].z) * stays; }
  col += dark * night; let bright = textureSampleLevel(lights, edge, v.uv, 0.).rgb; var bloom = vec3f(0); for (var i = 2; i < 7; i++) { bloom += blurred(lights, edge, v.uv, f32(i)) * array(0., 0., .10, .09, .08, .07, .06)[i]; }
  var alpha = 1.; if (there > 0.) { let part = smoothstep(0., .5, there * 1.75 - far * .62 - .05 * noise(vec3f(atan2(d.y, d.x) * 9., 1., u.seed))); if (part > 0.) { col = mix(col, drawn(1, d, u.k[1].x, u.k[1].y, dot(textureSampleLevel(next, s, vec2f(.5), 12.).rgb, vec3f(.3, .5, .2)), u.k[3].w), part); } }
  col += bright + bloom; alpha = 1. - smoothstep(.80, .97, u.r); let wet = min(1., u.a * 12.) * smoothstep(1., .82, u.r); return vec4f((encode(mix(col, soft(col), wet)) + dither(v.at.xy) * wet) * alpha, alpha); }
`;

export async function car({ hand, device, format, size, aspect, uniform, rand }) {
  const T = GPUTextureUsage, table = () => hand.buffer(TURNS * FAR * 16), was = table(), will = table(), lights = hand.texture(...size, "rgba16float", 0, { mipLevelCount: 7 }), ADD = { color: { srcFactor: "one", dstFactor: "one" }, alpha: { srcFactor: "one", dstFactor: "one" } };
  const [add, road, see] = await Promise.all([hand.compute(TABLE, "table"), hand.draw(ROAD, { vertex: "streak", fragment: "glow", format: "rgba16float", blend: ADD }), hand.draw(SEE, { fragment: "see", format })]), shrink = await hand.shrink(lights), whole = lights.createView({ baseMipLevel: 0, mipLevelCount: 1 });
  const G = {}, spot = [(rand() - 0.5) * 0.05, 0.005 + (rand() - 0.5) * 0.02], wide = 0.8 + rand() * 0.4, ease = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); }; let todo = [], zoom = 0, gone = 0, count = 2 * (SPARKS / 2 + LAMPS + CARS + DASHES + WINDOWS + RAIN);
  return {
    cover: 0.95, reveal: 1.05, early: 0.9,
    pictures(old, next) { G.see = hand.bind(see, { 0: uniform, 1: hand.linear, 2: old, 3: next, 4: was, 5: will, 6: lights, 7: hand.clamp }); G.road = hand.bind(road, { 0: uniform, 1: old, 2: hand.linear }); todo = [[next.width > 1 ? next : old, next.width > 1 ? will : was]]; },
    clock(s, k) {
      const a = s.t / this.cover, go = Math.pow(Math.min(1, a / 0.8), 2.2), stop = 1 - ease(s.r / 0.86), speed = go * stop, V = 118 * wide * speed; gone += V * s.dt; zoom += 3.6 * speed * s.dt; const open = 0.03 + 0.10 * go;
      k.set([...spot, zoom, 3.6 * speed * (0.02 + 0.13 * go), -0.62 * Math.pow(1 - Math.min(1, s.r / 0.9), 3), 0.9 * Math.pow(1 - Math.min(1, s.r / 0.86), 2.2), ease(s.r / 0.8), ease((a - 0.3) / 0.6), gone, V, open, ease((a - 0.2) / 0.5) * (1 - ease((s.r - 0.12) / 0.58)), 0.12, 0.05, ease(a / 0.35), 1 - ease((s.r - 0.2) / 0.5)]); if (s.since < 0) k[6] = 0;
    },
    frame(enc, view) {
      if (todo.length) { const c = enc.beginComputePass(); c.setPipeline(add); for (const [t, to] of todo) { c.setBindGroup(0, hand.bind(add, { 0: uniform, 1: t, 2: hand.linear, 3: to })); c.dispatchWorkgroups(TURNS); } c.end(); todo = []; }
      hand.pass(enc, whole, road, G.road, { count: 6, instances: count }); shrink(enc); hand.pass(enc, view, see, G.see);
    },
  };
}
