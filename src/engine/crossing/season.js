// The way into Season One. A soft wind comes up before the old picture, and cherry petals with it, a few in each breath: tiny ones far away, sharp ones in the middle, and some so close that they
// are out of focus. So it goes on for as long as it must. When Season One is ready the wind takes the old picture along: it is drawn out like wet paint and carried off as fine dust in its own
// colours, and behind it the new world lives already. That world is not drawn here, only its light falls on the petals.
// The petals (sheets.js) are few, so they fly in the script (flight.js), sorted from far to near.
import { COMMON, FULL, OVER } from "./gpu.js";
import { createFlight } from "./flight.js";
import { createSheets, PETAL } from "./sheets.js";
import atlas from "../../../assets/season/petals.webp";
const DUST = 98304, FAR = 240, MID = 270, NEAR = 8, GROUPS = 17, N = FAR + MID + NEAR; // grains of dust, petals

const WORLD = `${COMMON}
// k0: the way of the wind x, y, its strength, - | k1: how long the shutter is open, how far the sun stands behind, -, - | k2: sun x, y, how far the picture is gone, how much there still flies | k3: how much the light of the new picture falls on the petals, how far the wind has come up, -, -
fn leaves(p: vec2f) -> f32 { let line = dot(p, u.k[0].xy) / (abs(u.k[0].x) * u.aspect + abs(u.k[0].y)) + .5; return line * .66 + noise(vec3f(p * 2.8, u.seed)) * .26 + noise(vec3f(p * 9., u.seed + 4.)) * .08; }
`;
const GRAIN = `${WORLD}
@group(0) @binding(1) var s: sampler; @group(0) @binding(2) var old: texture_2d<f32>;
struct V { @builtin(position) at: vec4f, @location(0) q: vec2f, @location(1) @interpolate(flat) color: vec3f, @location(2) @interpolate(flat) a: f32 }
@vertex fn grain(@builtin(vertex_index) i: u32, @builtin(instance_index) n: u32) -> V { var o: V; o.at = vec4f(2, 2, 0, 1); let q = hash3(n * 3u + 1u); let w = hash3(n * 3u + 70001u); let p0 = vec2f((q.x - .5) * u.aspect * 1.04, (q.y - .5) * 1.04); let since = (u.k[2].z - leaves(p0)) * 1.0 - .02 - w.x * .10; let life = .32 + .60 * w.y * w.y; if (since <= 0. || since > life) { return o; } let x = since / life;
  let z = q.z * .9 - .3; var p = p0 + u.k[0].xy * u.k[0].z * since * (.18 + .55 * w.z) * (.25 + since * 1.5) + flow(vec3f(p0 * 2.6 + since * .5, u.t * .3 + z * .4)) * .16 * since + flow(vec3f(p0 * 9., since * 2. + z)) * .030 * since; p *= 1. + z * .25 * since; let size = max((.00042 + .00036 * w.x + .0008 * pow(w.y, 14.)) * (1. + 1.4 * max(z, 0.)), 1.1 / u.size.y); let c = array(vec2f(-1, -1), vec2f(1, -1), vec2f(-1, 1), vec2f(-1, 1), vec2f(1, -1), vec2f(1, 1))[i]; let m = p + c * size * 2.2; o.at = vec4f(m.x / u.aspect * 2., m.y * 2., 0, 1); o.q = c * 2.2;
  let was = textureSampleLevel(old, s, vec2f(p0.x / u.aspect + .5, .5 - p0.y), 2.).rgb; let bright = smoothstep(.0, .12, dot(was, vec3f(.3, .5, .2))); o.color = mix(was * 1.2 + .03, mix(vec3f(1., .74, .46), vec3f(.98, .52, .62), w.z), smoothstep(.0, mix(.22, .6, bright), x)); o.a = smoothstep(0., .08, x) * smoothstep(1., .2, x) * u.k[2].w * mix(.14, .72, bright) * smoothstep(.34, .66, noise(vec3f(p0 * vec2f(4., 15.), u.seed + 7.))); return o; }
@fragment fn shine(v: V) -> @location(0) vec4f { let d = length(v.q); let a = (smoothstep(1.15, .45, d) * .85 + exp(-d * d * 1.3) * .35) * v.a * smoothstep(2.2, 1.4, d); return vec4f(encode(soft(v.color)) * a, a * .92); }
`;
const SKY = `${WORLD} ${FULL}
@group(0) @binding(1) var s: sampler; @group(0) @binding(2) var old: texture_2d<f32>; @fragment fn see(v: Full) -> @location(0) vec4f { let p = vec2f((v.uv.x - .5) * u.aspect, .5 - v.uv.y); let gone = u.k[2].z - leaves(p); var col = vec3f(0.); let clear = u.k[3].x;
  // the picture is drawn out along the wind like wet paint, in long strands, and thins out until the light comes through
  let along = vec2f(dot(p, u.k[0].xy), dot(p, vec2f(-u.k[0].y, u.k[0].x))) + flow(vec3f(p * 2.4, u.seed)) * .035; let strand = fbm(vec3f(along * vec2f(3.2, 26.), u.seed + 2.)); let g = max(gone, 0.); let open = smoothstep(.0, .13, gone - .03 - (strand - .5) * .34);
  if (open < 1.) { var paint = vec3f(0.); if (gone <= 0.) { paint = textureSampleLevel(old, s, v.uv, 0.).rgb; } else { let pull = u.k[0].xy * (g * g * 1.5 + g * strand * .22) + flow(vec3f(p * 3., u.t * .3 + u.seed)) * g * .10; for (var i = 0; i < 6; i++) { let q = p - pull * (.4 + f32(i) * .16); paint += textureSampleLevel(old, s, vec2f(q.x / u.aspect + .5, .5 - q.y), min(4., g * 22.)).rgb; } paint /= 6.; } let light = smoothstep(0., .22, gone); col = mix(paint, vec3f(.92, .66, .60) * (.45 + .55 * strand), light * .55); }
  // before it goes, the wind already plays over it: patches of warm light wander along
  if (open < 1.) { let air = noise(vec3f(p * vec2f(1.6, 2.2) - u.k[0].xy * u.t * .9, u.t * .22 + u.seed)); col += (col * .20 + vec3f(.030, .021, .017)) * smoothstep(.42, .85, air) * u.k[3].y; }
  let over = (1. - open) * (1. - smoothstep(.88, 1., u.r)); return vec4f((encode(mix(col, soft(col), min(1., u.a * 12.))) + dither(v.at.xy) * min(1., u.a * 12.)) * over, over); }
`;

export async function season({ hand, device, format, size, aspect, uniform, rand, turn: count = 0 }) {
  const T = GPUTextureUsage, up = (0.12 + rand() * 0.42) * (count % 2 ? -1 : 1.2), norm = Math.hypot(1, up), way = [-1 / norm, up / norm], side = [-way[1], way[0]], sun = [aspect * (rand() - 0.5) * 0.9, 0.36 + rand() * 0.15]; // the wind blows from the right: the figure stands there, and her face is clear first
  const many = { sampleCount: 4 }, wide = hand.texture(...size, format, 0, many).createView(), depth = hand.texture(...size, "depth24plus", 0, many).createView();
  const [flock, grain, see] = await Promise.all([createSheets({ hand, device, format, uniform, count: N, size, kind: PETAL, atlas }), hand.draw(GRAIN, { vertex: "grain", fragment: "shine", format, blend: OVER, samples: 4, depth: "read" }), hand.draw(SKY, { fragment: "see", format, samples: 4, depth: "read" })]);
  const G = {}, ease = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); }, between = (a, b) => a + (b - a) * rand();
  const broad = Math.abs(side[0]) * aspect + Math.abs(side[1]), groups = Array.from({ length: GROUPS }, (_, i) => ({ late: ((i + rand() * 0.8) / GROUPS) ** 1.25 * 1.6, over: (((i * 0.618 + rand() * 0.2) % 1) - 0.5) * broad * 1.02, phase: rand() * 6.3 }));
  const all = Array.from({ length: N }, (_, i) => {
    const kind = i < FAR ? 0 : i < FAR + MID ? 1 : 2, group = Math.floor(rand() * GROUPS), bell = () => (rand() + rand() + rand()) / 1.5 - 1, h = [rand() - 0.5, rand() - 0.5, rand() - 0.5, rand() - 0.5], l = Math.hypot(...h) || 1;
    const b = { kind, group, off: [bell() * 0.24, bell() * (kind ? 0.22 : 0.34)], p: [0, 0, kind === 0 ? between(-1.5, -0.45) : kind === 1 ? between(-0.25, 0.30) : between(0.72, 0.95)], v: [way[0] * 2.4, way[1] * 2.4, 0], q: h.map((x) => x / l), w: [0, 0, 0], size: kind === 0 ? between(0.013, 0.019) : kind === 1 ? between(0.024, 0.042) : between(0.055, 0.085), tile: Math.floor(rand() * 7), bend: [between(0.45, 1.0), between(0.15, 0.7)], light: 1, drag: between(0.8, 1.15), axis: [rand() - 0.5, rand() - 0.5, (rand() - 0.5) * 0.5], rate: between(1.6, 4.4) * (rand() < 0.5 ? -1 : 1), phase: rand() * 6.3 };
    const n = Math.hypot(...b.axis) || 1; b.axis = b.axis.map((x) => x / n); b.late = groups[group].late + b.off[0]; return b;
  });
  const air = createFlight({ all, groups, way, aspect, rand });
  return {
    cover: 0.45, reveal: 1.45, early: 1, wants: "light",
    pictures(old, next) { flock.bind(next); G.grain = hand.bind(grain, { 0: uniform, 1: hand.linear, 2: old }); G.see = hand.bind(see, { 0: uniform, 1: hand.linear, 2: old }); },
    clock(s, k) { const blow = 1.5 + 1.2 * (1 - ease(s.t / 0.7)) + 2.1 * ease(s.r / 0.5); /* it answers with a gust */ air.fly(s.t, s.dt, blow, s.r < 0.02); air.shade([sun[0] * 1.2, sun[1] * 1.2, -0.55]); air.pack(flock); k.set([...way, blow, 0, 0.2 / 60, -0.55, 0, 0, ...sun, s.since < 0 ? -1 : -0.04 + 1.42 * Math.pow(Math.min(1, s.r / 0.74), 1.25), 1 - ease((s.r - 0.80) / 0.20), ease(s.a) * 0.5 + ease(s.r / 0.5) * 0.5, ease(s.a), 0, 0]); },
    frame(enc, view) {
      flock.blur(enc, FAR + MID, NEAR);
      const p = enc.beginRenderPass({ colorAttachments: [{ view: wide, resolveTarget: view, loadOp: "clear", storeOp: "discard", clearValue: [0, 0, 0, 0] }], depthStencilAttachment: { view: depth, depthLoadOp: "clear", depthStoreOp: "discard", depthClearValue: 1 } }), run = (pipe, group, ...how) => { p.setPipeline(pipe); p.setBindGroup(0, group); p.draw(...how); };
      run(see, G.see, 3); flock.draw(p, 0, FAR); run(grain, G.grain, 6, DUST); flock.draw(p, FAR, MID); flock.near(p); p.end();
    },
  };
}
