// The way into the Tree. A breeze goes over the old picture and takes it away leaf by leaf: each one carries its piece of the picture on one side, leaves a hole of its own shape behind it,
// full of light, and turns green as it flies. For a while they drift before a crown in the sun, for as long as it must be. Then the wind clears the air, and the old tree stands there.
import { COMMON, FULL } from "./gpu.js";
import { createFlight } from "./flight.js";
import { createSheets, LEAF } from "./sheets.js";
import atlas from "../../../assets/tree/leaves.webp";
const CELL = 0.086, SIZE = 0.080, FAR = 130, NEAR = 6, GROUPS = 13;

// The crown is soft everywhere, so a quarter of the points is enough for it
const CROWN = `${COMMON} ${FULL}
@group(0) @binding(5) var paint: texture_2d<f32>; @group(0) @binding(6) var edge: sampler;
fn sheet(q: vec2f, tile: f32) -> vec2f { return (vec2f(tile % 4., floor(tile / 4.)) + vec2f(q.x, -q.y) * .5 + .5) / vec2f(4., 3.); }
// leaves of the crown, far out of focus, with the sun behind them
fn foliage(p: vec2f, scale: f32, lod: f32, salt: u32, many: f32) -> vec4f { let m = p * scale; let i = floor(m); var c = vec4f(0.); for (var y = -1; y <= 1; y++) { for (var x = -1; x <= 1; x++) { let e = i + vec2f(f32(x), f32(y)); let h = hash3(((u32(i32(e.x) + 4096) * 7193u) ^ (u32(i32(e.y) + 4096) * 30011u)) + salt); let g = hash3(u32(h.x * 1e6) + salt); if (g.z > many) { continue; } let a = h.z * 6.283 + .12 * sin(u.t * (.8 + h.x) + h.y * 6.); let d = (m - e - .5 - (h.xy - .5) * .8) / (.62 + .30 * g.x); let q = vec2f(d.x * cos(a) + d.y * sin(a), d.y * cos(a) - d.x * sin(a)); if (max(abs(q.x), abs(q.y)) > .98) { continue; } let t = textureSampleLevel(paint, edge, sheet(q * .97, floor(g.y * 7.99)), lod); let k = t.a * .92 * smoothstep(.98, .62, max(abs(q.x), abs(q.y))); c = vec4f(mix(c.rgb, pow(max(t.rgb, vec3f(0.)), vec3f(.66, .60, .85)) * vec3f(1.05, 1.08, .40) * (.55 + .6 * h.x), k), c.a + (1. - c.a) * k); } } return c; }
fn crown(p: vec2f) -> vec3f { let d = length(p - u.k[2].xy); let sway = vec2f(noise(vec3f(p * 1.3, u.t * .35)), noise(vec3f(p * 1.3 + 5., u.t * .35))) * .035; let glow = exp(-d * 1.7); var c = mix(vec3f(.42, .56, .52), vec3f(1., .93, .70), glow) * (.62 + .45 * glow); let a = foliage(p + sway, 2.6, 6.1, 11u, .80); c = mix(c, a.rgb * (.50 + 1.15 * glow), a.a * (1. - .55 * exp(-d * 5.))); let b = foliage(p + sway * 1.7 + 3.1, 4.4, 5.2, 37u, .62); c = mix(c, b.rgb * (.42 + 1.05 * glow), b.a * .86 * (1. - .6 * exp(-d * 5.)));
  let g = p * 6.5 + 7.3; let i = floor(g); for (var y = -1; y <= 1; y++) { for (var x = -1; x <= 1; x++) { let e = i + vec2f(f32(x), f32(y)); let h = hash3(((u32(i32(e.x) + 4096) * 7193u) ^ (u32(i32(e.y) + 4096) * 30011u)) + 91u); let r = .22 + .26 * h.z; let l = length(g - e - .2 - .6 * h.xy); let on = smoothstep(.55, .9, hash1(u32(h.z * 65536.))) * (.6 + .4 * sin(u.t * (.9 + h.x) + h.y * 6.3)); c += vec3f(1., .90, .55) * smoothstep(r, r - .11, l) * (.7 + .3 * smoothstep(r * .4, r, l)) * on * (.05 + .22 * exp(-d * 1.6)); } } // where the sun comes through between them
  let ray = p - u.k[2].xy; let a2 = atan2(ray.x, -ray.y); let shaft = noise(vec3f(a2 * 5., u.t * .12, 2.)) * noise(vec3f(a2 * 13., u.t * .2, 6.)); return c + vec3f(1., .88, .60) * (smoothstep(.22, .6, shaft) * .20 * exp(-d * 1.1) + exp(-d * d * 26.) * .55); }
@fragment fn leaves(v: Full) -> @location(0) vec4f { return vec4f(crown(vec2f((v.uv.x - .5) * u.aspect, .5 - v.uv.y)), 1.); }
`;
const SEE = `${COMMON} ${FULL}
// k0: the way of the wind x, y, leaves across, down | k1, k2, k3: as in sheets.js, k3 y: how clear the new picture is, z: the time, w: how much light
struct Seat { at: vec2f, lean: f32, leaves: f32, tile: f32, size: f32, more: vec2f }
@group(0) @binding(1) var s: sampler; @group(0) @binding(2) var old: texture_2d<f32>; @group(0) @binding(3) var next: texture_2d<f32>; @group(0) @binding(4) var<storage, read> seats: array<Seat>; @group(0) @binding(5) var paint: texture_2d<f32>; @group(0) @binding(6) var edge: sampler; @group(0) @binding(7) var green: texture_2d<f32>;
fn sheet(q: vec2f, tile: f32) -> vec2f { return (vec2f(tile % 4., floor(tile / 4.)) + vec2f(q.x, -q.y) * .5 + .5) / vec2f(4., 3.); }
@fragment fn see(v: Full) -> @location(0) vec4f { let p = vec2f((v.uv.x - .5) * u.aspect, .5 - v.uv.y); let n = vec2i(u.k[0].zw); let row = i32(floor((.5 - p.y) / ${CELL} + 1.)); var hole = 0.; var web = 0.; var sum = 0.; var shadow = 0.;
  if (u.k[3].z < 1.8) { for (var y = -2; y <= 2; y++) { let r = row + y; if (r < 0 || r >= n.y) { continue; } let col = i32(floor((p.x + u.aspect * .5) / ${CELL} + 1. - .5 * f32(r & 1))); for (var x = -1; x <= 1; x++) { let c = col + x; if (c < 0 || c >= n.x) { continue; } let b = seats[r * n.x + c]; let d = p - b.at; let since = u.k[3].z - b.leaves; let w = exp(-dot(d, d) / ${(CELL * CELL * 0.45).toFixed(5)}); sum += w; web += w * smoothstep(.06, .34, since); shadow = max(shadow, exp(-dot(d - vec2f(.012, -.02) * since * 8., d - vec2f(.012, -.02) * since * 8.) / .0030) * smoothstep(0., .05, since) * smoothstep(.34, .10, since));
    if (since > 0.) { let q = vec2f(d.x * cos(b.lean) + d.y * sin(b.lean), d.y * cos(b.lean) - d.x * sin(b.lean)) / b.size; if (max(abs(q.x), abs(q.y)) < .985) { hole = max(hole, textureSampleLevel(paint, edge, sheet(q, b.tile), 1.).a * smoothstep(0., .07, since)); } } } } } else { web = 1.; sum = 1.; }
  let open = max(hole, smoothstep(.02, .98, web / max(sum, .0001))); var col = vec3f(0.); if (open < 1.) { col = textureSampleLevel(old, s, v.uv, 0.).rgb * (1. - .38 * shadow); let warm = smoothstep(0., 1., web / max(sum, .0001)); col += vec3f(.30, .28, .12) * warm * .5; }
  if (open > 0.) { let clear = u.k[3].y; var light = textureSampleLevel(green, edge, v.uv, 0.).rgb * u.k[3].w; if (clear > 0.) { let k = clamp(clear * 1.5 - .5 * length((p - u.k[2].xy) * vec2f(.7, 1.)), 0., 1.); let e = k * k * (3. - 2. * k); light = mix(light, blurred(next, s, v.uv, 6.2 * pow(1. - e, 1.5)), smoothstep(0., .62, e)); } col = mix(col, light, open); }
  let alpha = 1. - smoothstep(.88, 1., u.r); let live = min(1., u.a * 12.) * smoothstep(1., .8, u.r); return vec4f((encode(mix(col, soft(col), live)) + dither(v.at.xy) * live) * alpha, alpha); }
`;

export async function tree({ hand, device, format, size, aspect, uniform, rand, turn = 0 }) {
  const across = Math.ceil(aspect / CELL) + 2, down = Math.ceil(1 / CELL) + 2, MID = across * down, N = FAR + MID + NEAR, dir = turn % 2 ? 1 : -1, up = (rand() - 0.2) * 0.55, norm = Math.hypot(1, up), way = [dir / norm, up / norm], side = [-way[1], way[0]], sun = [aspect * (rand() - 0.5) * 0.5, 0.10 + rand() * 0.24];
  const between = (a, b) => a + (b - a) * rand(), ease = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); }, broad = Math.abs(side[0]) * aspect + Math.abs(side[1]), phase = rand() * 6.3;
  const groups = Array.from({ length: GROUPS }, (_, i) => ({ late: (i + rand() * 0.8) / GROUPS * 1.75, over: (((i * 0.618 + rand() * 0.2) % 1) - 0.5) * broad * 1.02, phase: rand() * 6.3 })), many = { sampleCount: 4 }, wide = hand.texture(...size, format, 0, many).createView(), depth = hand.texture(...size, "depth24plus", 0, many).createView();
  const turned = (x, y, z, a) => { const s = Math.sin(a / 2); return [x * s, y * s, z * s, Math.cos(a / 2)]; }, own = () => { const a = [rand() - 0.5, rand() - 0.5, (rand() - 0.5) * 0.4], l = Math.hypot(...a) || 1, h = [0, 0, 0, 0].map(() => rand() - 0.5), n = Math.hypot(...h) || 1; return { p: [0, 0, 0], v: [way[0] * 1.2, way[1] * 1.2, 0], w: [0, 0, 0], q: h.map((x) => x / n), axis: a.map((x) => x / l), rate: between(1.3, 3.4) * (rand() < 0.5 ? -1 : 1), phase: rand() * 6.299, drag: between(0.75, 1.15), light: 1, group: Math.floor(rand() * GROUPS), tile: rand() < 0.12 ? 3 : Math.floor(rand() * 8), full: [between(0.35, 0.85), between(0.10, 0.6)], off: [0, (rand() + rand() - 1) * 0.3] }; };
  const seats = new Float32Array(MID * 8), all = Array.from({ length: N }, (_, i) => { const b = own(); b.kind = i < FAR ? 0 : i < FAR + MID ? 1 : 2; b.bend = [...b.full];
    if (b.kind !== 1) { b.p[2] = b.kind ? between(0.72, 0.95) : between(-1.5, -0.5); b.size = b.kind ? between(0.075, 0.105) : between(0.022, 0.034); b.late = groups[b.group].late + (rand() - 0.5) * 0.5; return b; }
    // it lies in the old picture, and goes when the wind has come so far
    const k = i - FAR, x = k % across, y = Math.floor(k / across), at = [(x - 0.5 + 0.5 * (y & 1) + (rand() - 0.5) * 0.35) * CELL - aspect / 2, 0.5 - (y - 0.5 + (rand() - 0.5) * 0.35) * CELL], line = (at[0] * way[0] + at[1] * way[1]) / (Math.abs(way[0]) * aspect + Math.abs(way[1])) + 0.5, lean = Math.atan2(way[1], way[0]) - Math.PI / 2 + (rand() - 0.5) * 2.2;
    b.held = true; b.size = SIZE * between(0.88, 1.14); b.leaves = Math.max(0.03, 0.06 + 0.66 * line + 0.07 * Math.sin(at[1] * 7 + phase) + 0.05 * Math.sin(at[0] * 9 + at[1] * 4 + phase * 2) + (rand() - 0.5) * 0.16); b.p = [...at, 0]; b.q = turned(0, 0, 1, lean); b.bend = [0.02, 0.02]; b.more = [...at, lean, 1]; b.v = [0, 0, 0]; seats.set([...at, lean, b.leaves, b.tile, b.size, 0, 0], k * 8); return b; });
  const store = hand.buffer(seats.byteLength), air = createFlight({ all, groups, way, aspect, rand, fall: 0.13, back: 0.40 }); device.queue.writeBuffer(store, 0, seats);
  const green = hand.texture(size[0] / 4, size[1] / 4), [flock, see, leaves] = await Promise.all([createSheets({ hand, device, format, uniform, count: N, size, kind: LEAF, atlas }), hand.draw(SEE, { fragment: "see", format, samples: 4, depth: "read" }), hand.draw(CROWN, { fragment: "leaves", format: "rgba16float" })]), grown = hand.bind(leaves, { 0: uniform, 5: flock.paint, 6: hand.clamp }); let seen;
  return {
    cover: 1.05, reveal: 1.15, early: 0.95,
    pictures(old, next) { flock.bind(next, old); seen = hand.bind(see, { 0: uniform, 1: hand.linear, 2: old, 3: next, 4: store, 5: flock.paint, 6: hand.clamp, 7: green }); },
    clock(s, k) {
      const a = s.t / this.cover, blow = 0.95 + 0.35 * ease(a / 0.5) - 0.60 * ease((a - 1.0) / 1.0) + 2.3 * ease(s.r / 0.45);
      for (const b of all) if (b.leaves !== undefined) { const since = s.t - b.leaves; if (since < 0) continue; if (b.held) { b.held = false; b.v = [way[0] * 0.25, way[1] * 0.25 + 0.05, 0.75]; b.w = [-way[1] * -5.5, -way[0] * -5.5 * -1, (rand() - 0.5) * 3]; } const x = ease(since / 0.45); b.bend = b.full.map((v) => 0.02 + v * x); b.more[3] = since > 1.0 ? 0 : 1 - ease((since - 0.16) / 0.55); }
      air.fly(s.t, s.dt, blow, s.r < 0.02); const light = [sun[0] * 1.2, sun[1] * 1.2, -0.55]; air.shade(light); air.pack(flock); k.set([...way, across, down, 0.2 / 60, -0.55, 0, 0, ...sun, 0, 1 - ease((s.r - 0.38) / 0.36), ease(s.r / 0.5), ease((s.r - 0.02) / 0.78), s.t, 1]);
    },
    frame(enc, view) {
      hand.pass(enc, green.createView(), leaves, grown); flock.blur(enc, FAR + MID, NEAR); const p = enc.beginRenderPass({ colorAttachments: [{ view: wide, resolveTarget: view, loadOp: "clear", storeOp: "discard", clearValue: [0, 0, 0, 0] }], depthStencilAttachment: { view: depth, depthLoadOp: "clear", depthStoreOp: "discard", depthClearValue: 1 } });
      p.setPipeline(see); p.setBindGroup(0, seen); p.draw(3); flock.draw(p, 0, FAR + MID); flock.near(p); p.end();
    },
  };
}
