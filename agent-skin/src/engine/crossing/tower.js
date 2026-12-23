// The way into the Tower. The old picture is a sheet of paper before the window. It catches fire at one place, quietly: the paper grows brown, curls, glows along a thin rim and goes
// up in ash and embers, and behind it stands the tower, first lit by the fire alone. While the tower is not ready the rim only creeps on.
import { COMMON, FULL, OVER } from "./gpu.js";
const SPARKS = 1000, LAND = [1152, 744];

const WORLD = `${COMMON}
// k0: where it caught fire x, y, how far the fire is, its speed | k1: wind, how much burns, how much of the tower is there, its own light | k2: the farthest corner, -, -, -
fn place(uv: vec2f) -> vec2f { return vec2f((uv.x - .5) * u.aspect, .5 - uv.y); }
fn back(p: vec2f) -> vec2f { return vec2f(p.x / u.aspect + .5, .5 - p.y); }
`;
const PAPER = `${WORLD}
@group(0) @binding(1) var land: texture_storage_2d<rgba16float, write>;
fn when(p: vec2f) -> f32 { let d = length((p - u.k[0].xy) * vec2f(.92, 1.)); return d + (fbm(vec3f(p * 2.6, u.seed)) - .5) * .62 * min(1., d * 3.) + (fbm(vec3f(p * 10., u.seed + 3.)) - .5) * .13 * min(1., d * 8.) + (noise(vec3f(p * 58., u.seed)) - .5) * .008; }
@compute @workgroup_size(8, 8) fn paper(@builtin(global_invocation_id) id: vec3u) { let n = textureDimensions(land); if (any(id.xy >= n)) { return; } let p = place((vec2f(id.xy) + .5) / vec2f(n)); let e = .004; let t = when(p); let g = vec2f(when(p + vec2f(e, 0)) - when(p - vec2f(e, 0)), when(p + vec2f(0, e)) - when(p - vec2f(0, e))) / (2. * e); textureStore(land, id.xy, vec4f(t, fbm(vec3f(p * 24., u.seed + 9.)), g)); }
`;
const SEE = `${WORLD} ${FULL}
@group(0) @binding(1) var s: sampler; @group(0) @binding(2) var old: texture_2d<f32>; @group(0) @binding(3) var next: texture_2d<f32>; @group(0) @binding(4) var land: texture_2d<f32>; @group(0) @binding(6) var edge: sampler;
fn cracks(p: vec2f) -> f32 { let w = p + (vec2f(noise(vec3f(p * .9, 3.)), noise(vec3f(p * .9, 8.))) - .5) * 1.1; let a = abs(noise(vec3f(w * 1.3, u.seed)) - .5) * 2.; let b = abs(noise(vec3f(w * 3.1 + 4., u.seed)) - .5) * 2.; return (pow(1. - a, 6.) + .5 * pow(1. - b, 6.)) * smoothstep(.45, .75, noise(vec3f(p * .55, u.seed + 6.))); }
// from the whole sheet towards the fire: the picture fades to old paper, the paper browns, it chars and lifts, a thin line glows, and then only ash holds together for a moment
@fragment fn see(v: Full) -> @location(0) vec4f { let p = place(v.uv); let l = textureSampleLevel(land, edge, v.uv, 0.); let n = l.zw / max(length(l.zw), .001); var d = (u.k[0].z - l.x) / max(length(l.zw), .8); let burn = u.k[1].y; var col = vec3f(0.); let steep = smoothstep(.12, .75, length(l.zw)); let ahead = max(l.x - u.k[0].z, 0.) / 1.5; let near = d < .30 && ahead < .36; // how far the browning reaches goes by time alone: it is even, while the thin things at the rim go by distance
  var grain = .5; var fine = .5; if (near) { grain = fbm(vec3f(p * 21., u.seed + 9.)); fine = fbm(vec3f(p * 130., u.seed)); d += ((grain - .5) * .016 + (fine - .5) * .0058) * smoothstep(.0, .3, burn); } let far = max(-d, 0.); let breath = .88 + .12 * noise(vec3f(p * 1.5, u.t * 2.2));
  if (d < .003) {
    let lift = exp(-far / .020) * burn; let wrinkle = (noise(vec3f(p * 34., u.seed + 2.)) - .5); let bend = dot(n, vec2f(-.5, .8)) * lift + wrinkle * exp(-far / .035) * .9 * burn; col = blurred(old, s, back(p + n * lift * .005), lift * .5);
    if (near && burn > 0.) { let mean = dot(textureSampleLevel(old, s, v.uv, 6.).rgb, vec3f(.3333)); let level = clamp(mean * 1.1 + .035, .05, .62); let print = clamp(dot(col, vec3f(.3333)) / max(mean, .012), .30, 2.2); let paper = vec3f(1.02, .80, .56) * level * (.92 + .16 * fine) * mix(1., print, .42); let ink = smoothstep(.34, .05, ahead + (grain - .5) * .05) * burn; col = mix(col, paper, ink * .94);
      let scorch = smoothstep(.115, .010, ahead + (grain - .5) * .05) * burn; col = mix(col, col * vec3f(.74, .47, .25), scorch); col = mix(col, vec3f(.050, .018, .006), smoothstep(.042, .012, far + (grain - .5) * .030) * burn);
      let char = smoothstep(.026, .009, far + (grain - .5) * .024) * burn; let black = vec3f(.0065, .0058, .0056) * (.5 + fine) + vec3f(.028, .0215, .0175) * pow(clamp(.5 + bend * 1.1, 0., 1.), 4.) * (.4 + .6 * fine); col = mix(col, black, char); col *= 1. + bend * .35 * (1. - char);
      col += (col * 1.6 + .003) * vec3f(1., .50, .20) * exp(-ahead / .07) * breath * burn * (1. - char * .7); // the light shines through the thin sheet
      let hot = cracks(p * 44.) * exp(-far / .0065) * smoothstep(.35, .7, noise(vec3f(p * 11., u.t * .8 + u.seed))); col += vec3f(1., .17, .018) * hot * 1.1 * burn; } }
  let open = smoothstep(-.0004, .0007, d); if (open > 0.) { let there = u.k[1].z; let shine = exp(-max(d, 0.) / .30); var behind = vec3f(.0042, .0036, .0040) + vec3f(.026, .0095, .0035) * shine * breath * burn; if (there > 0.) { let seen = blurred(next, s, v.uv, 3.5 * sq(1. - there)); behind = mix(behind, seen * mix(vec3f(1.20, .66, .34) * (.10 + 1.0 * shine * breath), vec3f(1.), u.k[1].w), there); } behind *= 1. - .6 * exp(-max(d, 0.) / .022) * burn; // the sheet throws its shadow
    if (near && burn > 0.) { let hold = smoothstep(.046, .004, d + (grain - .5) * .06); let lace = smoothstep(.02, .10, hold - .62 + (fine - .5) * .55); let ash = vec3f(.023, .0185, .0160) * (.35 + 1.1 * fine) + vec3f(1., .15, .014) * (smoothstep(.52, .86, fbm(vec3f(p * 40., u.t * .5 + u.seed))) * .85 + cracks(p * 48.) * .30) * exp(-d / .014) * breath; behind = mix(behind, ash, lace * burn * smoothstep(1., .85, u.r)); } col = mix(col, behind, open); }
  if (near && burn > 0.) { let alive = smoothstep(.30, .72, noise(vec3f(p * 13., u.t * .55 + u.seed)) * .65 + noise(vec3f(p * 47., u.t * 1.1)) * .35); let wide = .0007 + .0011 * alive; let rim = exp(-sq((d - .0002) / wide)); col += (mix(vec3f(.42, .035, .003), vec3f(1., .43, .10), alive) * rim * (.45 + 1.7 * alive) + vec3f(1., .22, .035) * exp(-abs(d) / .0065) * .13 * alive) * burn * breath * (.12 + .88 * steep); }
  let alpha = 1. - smoothstep(.9, 1., u.r); let live = min(1., u.a * 12.) * smoothstep(1., .8, u.r); return vec4f((encode(mix(col, soft(col), live)) + dither(v.at.xy) * live) * alpha, alpha); }
`;
const SPARK = `${WORLD}
struct Spark { p: vec2f, v: vec2f, age: f32, life: f32, size: f32, kind: f32 }
@group(0) @binding(1) var<storage, read_write> all: array<Spark>; @group(0) @binding(2) var land: texture_2d<f32>;
@compute @workgroup_size(64) fn rise(@builtin(global_invocation_id) id: vec3u) { let i = id.x; if (i >= arrayLength(&all)) { return; } var b = all[i];
  if (b.age < 0.) { let q = hash3(i * 11u + u32(u.t * 240.) * 7919u); let size = vec2f(textureDimensions(land)); let l = textureLoad(land, vec2u(q.xy * (size - 1.)), 0); let d = (u.k[0].z - l.x) / max(length(l.zw), .55); if (abs(d - .004) < .011 && q.z < u.dt * 9. * u.k[1].y) { let w = hash3(i * 5u + 77u); let ash = w.x > .74; b = Spark(place(q.xy), vec2f(u.k[1].x * .2, .10), 0., select(.45 + 1.1 * w.y, 1.4 + w.y, ash), select(.00045 + .0010 * w.z * w.z * w.z, .0016 + .0042 * w.z * w.z * w.z, ash), select(0., 1., ash)); } }
  else { b.age += u.dt; let air = vec2f(u.k[1].x * (.7 + .5 * hash1(i)), .30 + .34 * hash1(i + 9u)) * mix(1., .72, b.kind) + flow(vec3f(b.p * 3.2, u.t * .6 + hash1(i) * .5)) * .20 + flow(vec3f(b.p * 11., u.t * 1.1)) * .06; b.v += (air - b.v) * (1. - exp(-u.dt * 4.5)); b.p += b.v * u.dt; if (b.age > b.life) { b.age = -1.; } }
  all[i] = b; }
`;
const GLOW = `${WORLD}
struct Spark { p: vec2f, v: vec2f, age: f32, life: f32, size: f32, kind: f32 }
@group(0) @binding(1) var<storage, read> all: array<Spark>;
struct V { @builtin(position) at: vec4f, @location(0) q: vec2f, @location(1) @interpolate(flat) c: vec4f, @location(2) @interpolate(flat) kind: f32, @location(3) @interpolate(flat) hot: f32 }
@vertex fn spark(@builtin(vertex_index) i: u32, @builtin(instance_index) n: u32) -> V { var o: V; o.at = vec4f(2, 2, 0, 1); let b = all[n]; if (b.age < 0.) { return o; } let x = b.age / b.life; let c = array(vec2f(-1, -1), vec2f(1, -1), vec2f(-1, 1), vec2f(-1, 1), vec2f(1, -1), vec2f(1, 1))[i]; let going = 1. - smoothstep(.72, .95, u.r); var m = b.p;
  if (b.kind > .5) { let a = b.age * (2. + 5. * hash1(n)) + 6.28 * hash1(n + 5u); let tilt = cos(b.age * (3. + 4. * hash1(n + 3u)) + 1.); let e = vec2f(c.x, c.y * tilt * .8); m += vec2f(e.x * cos(a) - e.y * sin(a), e.x * sin(a) + e.y * cos(a)) * b.size * 1.5; let hot = exp(-b.age * 3.4); o.c = vec4f(vec3f(.020, .018, .018) * (.6 + 1.6 * abs(tilt)), smoothstep(1., .6, x) * going * .92); o.hot = hot; }
  else { let way = normalize(b.v + vec2f(0., .0001)); let long = 1. + length(b.v) * .012 / b.size; let w = max(b.size, .9 / u.size.y) * 2.6; m += way * c.y * w * min(long, 3.4) + vec2f(way.y, -way.x) * c.x * w; let cool = 1. - x; o.c = vec4f(mix(vec3f(1., .16, .02), vec3f(1., .58, .20), cool * cool) * (.6 + 1.5 * cool) * min(1., b.size * u.size.y / .9), smoothstep(0., .06, b.age) * smoothstep(1., .55, x) * going * (.75 + .25 * sin(b.age * 9. + f32(n)))); }
  o.at = vec4f(m.x / u.aspect * 2., m.y * 2., 0, 1); o.q = c; o.kind = b.kind; return o; }
@fragment fn shine(v: V) -> @location(0) vec4f { if (v.kind > .5) { let g = v.c.x * 900.; let rough = .45 + .5 * noise(vec3f(v.q * 1.7 + g, g)); let l = length(v.q * vec2f(1., 1.35)); let a = smoothstep(rough, rough - .10, l) * v.c.a; let rim = v.hot * (.25 + .75 * noise(vec3f(v.q * 2.3 + g, 4.))); return vec4f(encode(v.c.rgb + vec3f(.8, .13, .012) * rim) * a, a); } let d = length(v.q); let a = (smoothstep(.55, .2, d) + exp(-d * d * 5.) * .45) * smoothstep(1., .7, d) * v.c.a; return vec4f(encode(soft(v.c.rgb)) * a, a * .25); }
`;

export async function tower({ hand, device, format, size, aspect, uniform, rand, turn = 0 }) {
  const T = GPUTextureUsage, land = hand.texture(...LAND, "rgba16float", T.STORAGE_BINDING), sparks = hand.buffer(SPARKS * 32), first = new Float32Array(SPARKS * 8); for (let i = 0; i < SPARKS; i++) first[i * 8 + 4] = -1; device.queue.writeBuffer(sparks, 0, first);
  const [paper, see, rise, glow] = await Promise.all([hand.compute(PAPER, "paper"), hand.draw(SEE, { fragment: "see", format }), hand.compute(SPARK, "rise"), hand.draw(GLOW, { vertex: "spark", fragment: "shine", format, blend: OVER })]);
  const step = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); }, side = turn % 2 ? 1 : -1, spot = [side * aspect * (0.12 + rand() * 0.3), -0.42 + rand() * 0.42], far = Math.hypot(aspect / 2 + Math.abs(spot[0]), 0.5 + Math.abs(spot[1])) + 0.26, wind = -side * (0.05 + rand() * 0.12);
  const G = { paper: hand.bind(paper, { 0: uniform, 1: land }), rise: hand.bind(rise, { 0: uniform, 1: sparks, 2: land }), glow: hand.bind(glow, { 0: uniform, 1: sparks }) }; let n = 0, came = -1, was = 0;
  return {
    cover: 1.0, reveal: 1.2, early: 0.88,
    pictures(old, next) { G.see = hand.bind(see, { 0: uniform, 1: hand.linear, 2: old, 3: next, 4: land, 6: hand.clamp }); },
    clock(s, k) {
      const a = s.t / this.cover; let b = -0.05 + far * (a < 1 ? 0.44 * Math.pow(a, 1.55) : 0.44 + 0.2 * (1 - Math.exp(-(a - 1) * 1.1))); if (s.since >= 0) { if (came < 0) came = b; const x = Math.min(1, s.r / 0.76); b = came + (far * 1.02 - came) * (0.55 * x + 0.45 * x * x); }
      k.set([...spot, b, s.dt ? (b - was) / s.dt : 0, wind, step(a / 0.16) * (1 - step((s.r - 0.76) / 0.15)), step(s.r / 0.42), step((s.r - 0.12) / 0.6), far, 0, 0, 0]); was = b;
    },
    frame(enc, view) { const c = enc.beginComputePass(), run = (p, g, ...d) => { c.setPipeline(p); c.setBindGroup(0, g); c.dispatchWorkgroups(...d.map(Math.ceil)); }; if (!n) run(paper, G.paper, LAND[0] / 8, LAND[1] / 8); run(rise, G.rise, SPARKS / 64); c.end(); n++; hand.pass(enc, view, see, G.see); hand.pass(enc, view, glow, G.glow, { load: true, count: 6, instances: SPARKS }); },
  };
}
