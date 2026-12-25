// The way into the kitchen, seen from above. The old picture lies on the table, and flour is sifted over it, until nothing but flour is to be seen. Its dust hangs in the air for as long as it
// must. Then an arm with a cloth wipes the table in one long sweep, and behind the cloth is the worktop, where they are at work. It is not drawn here, only what still lies on it.
import { COMMON, FULL } from "./gpu.js";
import cloth from "../../../assets/kitchen/wipe.webp";
const CLOUD = [864, 558], DUST = [1728, 1117];

const WORLD = `${COMMON}
// k0: where the flour comes down x, y, how far it has come, how thick the dust in the air is | k1: where the cloth is, its speed, the way it goes (1 or -1), how far its ends hang behind | k2: how much flour lies at most, the arm is on its way, light, how far the cloth leans | k3: size of the cloth's picture x, y, its height on the screen, how long the shutter is open
fn place(uv: vec2f) -> vec2f { return vec2f((uv.x - .5) * u.aspect, .5 - uv.y); }
`;
// The dust of the flour that hangs in the air
const STEAM = `${WORLD}
@group(0) @binding(1) var cloud: texture_storage_2d<rgba16float, write>;
// three clouds on their way up, each at another height: what comes nearer grows
fn thick(p: vec2f) -> vec2f { let e = p - u.k[0].xy; let l = length(e * vec2f(.8, 1.)); var sum = 0.; var tone = 0.; for (var i = 0; i < 4; i++) { let x = u.t * .26 + f32(i) / 4.; let f = fract(x); let salt = floor(x) * 5.3 + f32(i) * 11.7 + u.seed; let a = .35 * (f - .5) * select(-1., 1., i % 2 == 1); let m = vec2f(e.x * cos(a) - e.y * sin(a), e.x * sin(a) + e.y * cos(a)) * 1.9 * exp(-f * 1.25) + salt; let bend = vec2f(noise(vec3f(m * 1.6, u.t * .3 + salt)), noise(vec3f(m * 1.6 + 5., u.t * .3 + salt))) - .5; let n = fbm(vec3f(m * 1.9 + bend * 1.0, u.t * .24 + salt)); let k = smoothstep(.26, .86, n) * sin(PI * f) * sin(PI * f); sum += k; tone += k * (.70 + .60 * f); }
  let n = fbm(vec3f(p * 2.4, u.seed + u.t * .4)); let front = smoothstep(0., .5, u.k[0].z - l - .75 * (n - .5)); return vec2f(front * (sum * 1.25 + .46 * front) * u.k[0].w, (tone + .3) / (sum + .3)); }
@compute @workgroup_size(8, 8) fn steam(@builtin(global_invocation_id) id: vec3u) { let n = textureDimensions(cloud); if (any(id.xy >= n)) { return; } let p = place((vec2f(id.xy) + .5) / vec2f(n)); let d = thick(p); let lit = d.x - thick(p + vec2f(-.050, .060)).x; textureStore(cloud, id.xy, vec4f(d.x, lit, d.y, 1.)); }
`;
const FLOUR = `${WORLD}
@group(0) @binding(1) var dust: texture_storage_2d<rgba16float, write>;
fn high(p: vec2f) -> f32 { let w = p + (vec2f(noise(vec3f(p * 3., u.seed)), noise(vec3f(p * 3. + 9., u.seed))) - .5) * .25; return fbm(vec3f(w * 3.2, u.seed)) * .60 + .035 * sin(dot(w, vec2f(9., 31.)) + 5. * noise(vec3f(p * 2.2, u.seed + 7.))) * smoothstep(.45, .7, noise(vec3f(p * 2., u.seed + 1.))) + fbm(vec3f(w * 17., u.seed + 2.)) * .24 + noise(vec3f(p * 95., u.seed)) * .05 + noise(vec3f(p * 210., u.seed)) * .035; }
@compute @workgroup_size(8, 8) fn flour(@builtin(global_invocation_id) id: vec3u) { let n = textureDimensions(dust); if (any(id.xy >= n)) { return; } let p = place((vec2f(id.xy) + .5) / vec2f(n)); let h = high(p); let e = .0022; let shade = (h - high(p + vec2f(-.7, .7) * e)) / e; let crumb = noise(vec3f(p * 330., u.seed + 5.)); textureStore(dust, id.xy, vec4f(h, shade, crumb, 1.)); }
`;
const SEE = `${WORLD} ${FULL}
@group(0) @binding(1) var s: sampler; @group(0) @binding(2) var old: texture_2d<f32>; @group(0) @binding(4) var cloud: texture_2d<f32>; @group(0) @binding(5) var dust: texture_2d<f32>; @group(0) @binding(6) var edge: sampler; @group(0) @binding(7) var rag: texture_2d<f32>;
// from the screen to the picture of the arm: the middle is held, the ends hang behind, and the whole leans on its way
fn on(p: vec2f) -> vec2f { let way = u.k[1].z; let h = u.k[3].z; let y = p.y; let far = y - .02; var x = (p.x - u.k[1].x) * way + u.k[1].w * far * far * 1.5 + .010 * sin(y * 9. + u.t * 9.) * min(1., abs(u.k[1].y)); x += u.k[2].w * far; return vec2f(x / (h * u.k[3].x / u.k[3].y) + .5, .5 - y / h); }
fn arm(p: vec2f, lod: f32) -> vec4f { let q = on(p); if (any(q < vec2f(0.)) || any(q > vec2f(1.))) { return vec4f(0.); } let c = textureSampleLevel(rag, edge, q, lod); return vec4f(c.rgb * c.a, c.a); }
@fragment fn see(v: Full) -> @location(0) vec4f { let p = place(v.uv); let air = textureSampleLevel(cloud, edge, v.uv, 0.); let come = u.k[2].x; let way = u.k[1].z; let lamp = 1.08 - .30 * length((p - vec2f(-.6, .42)) * vec2f(.62, .8));
  let f = textureSampleLevel(dust, edge, v.uv, 0.); let e0 = p - u.k[0].xy; var x = 9.; if (u.k[2].y > .5) { x = (p.x - u.k[1].x) * way + u.k[1].w * (p.y - .02) * (p.y - .02) * 1.5 + u.k[2].w * (p.y - .02); }
  // the flour: single grains first, then a skin, then all of it. Before the cloth it is heaped up, behind it a few streaks are left
  let e = x - .20 * u.k[3].z; let lump = noise(vec3f(p.y * 13., u.t * 3., u.seed)) * .55 + noise(vec3f(p.y * 41., u.t * 5., x * 9.)) * .45; let heap = smoothstep(.055 + .055 * lump, .0, abs(e - .012)) * smoothstep(0., .25, abs(u.k[1].y));
  let lies = clamp((u.k[0].z - length(e0 * vec2f(.8, 1.))) * 1.15, 0., come); let grain = f.z * .62 + f.x * .38; let much = clamp(smoothstep(1.02 - lies, 1.10 - lies * .92, grain) * smoothstep(0., .25, lies) + heap, 0., 1.);
  let after = max(0., -x); let streak = smoothstep(.62, .84, noise(vec3f(p.y * 95., x * 1.1 + u.k[1].x * way * 1.1, u.seed)) * .75 + .25 * f.x) * exp(-after * 3.4) * .55 * smoothstep(.35, .75, f.z + .25) * (1. - smoothstep(.86, 1., u.r)); let front = smoothstep(-.02, .02, x);
  let shade = clamp(f.y * .034, -.55, .6) + (f.z - .5) * .20 + heap * (.10 + .25 * (lump - .5) - .5 * clamp(e * 18., -1., 1.) * way * -.4); let white = vec3f(.70, .610, .490) * (1. + shade * .55) * lamp;
  let fall = arm(p + vec2f(-.018, .026), 4.4).a * .62 + arm(p + vec2f(-.007, .010), 2.5).a * .25; let shadow = 1. - fall * .82; // the arm stands between the lamp and the table
  var under = vec3f(0.); if (front > 0. && much < 1.) { under = textureSampleLevel(old, s, v.uv, 0.).rgb * (1. - .35 * smoothstep(.0, .5, much)); } let table = mix(under, white, much) * shadow;
  var sum = encode(mix(table, soft(table), min(1., u.a * 12.))) * front + encode(white * shadow) * streak * (1. - front); var there = 1. - (1. - mix(streak, 1., front)) * shadow;
  { let k = 1. - exp(-air.x * 1.5); let body = vec3f(.62, .545, .455) * (.66 + .56 * exp(-length(p - vec2f(-.62, .40)) * .9)) * (1. + .62 * air.y / (1. + abs(air.y) * 1.8)); sum = sum * (1. - k) + encode(body) * k; there = there * (1. - k) + k; } // dust in the air
  let step = u.k[1].y * u.k[3].w; let many = clamp(i32(abs(step) * u.size.y * .22) + 1, 1, 16); var a = vec4f(0.); if (u.k[2].y > .5) { for (var i = 0; i < many; i++) { a += arm(p + vec2f(step * ((f32(i) + .5) / f32(many) - .5), 0.), 0.); } a /= f32(many); } if (a.a > .001) { sum = sum * (1. - a.a) + encode(a.rgb / a.a * u.k[2].z) * a.a; there = there * (1. - a.a) + a.a; }
  let over = 1. - smoothstep(.95, 1., u.r); return vec4f((sum + dither(v.at.xy) * there * min(1., u.a * 12.)) * over, there * over); }
`;

export async function kitchen({ hand, format, aspect, uniform, rand, turn = 0 }) {
  const T = GPUTextureUsage, cloud = hand.texture(...CLOUD, "rgba16float", T.STORAGE_BINDING), dust = hand.texture(...DUST, "rgba16float", T.STORAGE_BINDING);
  const [steam, flour, see, rag] = await Promise.all([hand.compute(STEAM, "steam"), hand.compute(FLOUR, "flour"), hand.draw(SEE, { fragment: "see", format }), createImageBitmap(new Blob([cloth], { type: "image/webp" }), { premultiplyAlpha: "none", colorSpaceConversion: "none" }).then((b) => hand.picture(b))]);
  const G = { steam: hand.bind(steam, { 0: uniform, 1: cloud }), flour: hand.bind(flour, { 0: uniform, 1: dust }) }, ease = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
  const way = turn % 2 ? -1 : 1, spot = [way * aspect * (0.10 + rand() * 0.24), -0.30 + rand() * 0.45], high = 1.27 + rand() * 0.05, out = aspect / 2 + high * rag.width / rag.height * 0.5 + 0.10, lean = 0.05 + rand() * 0.07; let n = 0, was = null, pace = 0;
  return {
    cover: 0.85, reveal: 1.42, early: 0.95, wants: "nothing",
    pictures(old) { G.see = hand.bind(see, { 0: uniform, 1: hand.linear, 2: old, 4: cloud, 5: dust, 6: hand.clamp, 7: rag }); },
    clock(s, k) {
      const a = s.t / this.cover, x = Math.min(1, Math.max(0, (s.r - 0.02) / 0.93)), at = way * out * (2 * (x + 0.10 * Math.sin(2 * Math.PI * x) / -Math.PI) - 1), speed = was === null || !s.dt ? 0 : (at - was) / s.dt; was = at; pace += (speed - pace) * (1 - Math.exp(-s.dt * 14));
      k.set([...spot, 0.05 + 2.15 * Math.pow(Math.min(1.15, a * 1.25), 1.05), 0.34 * ease(a / 0.4) * (1 - 0.45 * ease((a - 0.9) / 1.5)) * (1 - ease((s.r - 0.10) / 0.50)), at, speed, way, 0.05 + Math.min(0.22, Math.abs(pace) * 0.085), 0.80 + 0.55 * (1 - Math.exp(-Math.max(0, a - 0.9) * 0.55)), s.since < 0 ? 0 : 1, 1, lean, rag.width, rag.height, high, 0.4 / 60, 0, 0, 0, 0]);
    },
    frame(enc, view) { const c = enc.beginComputePass(), run = (p, g, [w, h]) => { c.setPipeline(p); c.setBindGroup(0, g); c.dispatchWorkgroups(Math.ceil(w / 8), Math.ceil(h / 8)); }; if (!n++) run(flour, G.flour, DUST); run(steam, G.steam, CLOUD); c.end(); hand.pass(enc, view, see, G.see); },
  };
}
