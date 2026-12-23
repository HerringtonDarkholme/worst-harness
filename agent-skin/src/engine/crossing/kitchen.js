// The way into the kitchen, seen from above. Warm steam comes up towards the eye, in slow billows that open as they rise, until the old picture is gone in it. It stays for as long as it
// must. When it thins, the worktop lies there under a layer of flour, and an arm with a cloth wipes it clean in one long sweep, pushing the flour before it.
import { COMMON, FULL } from "./gpu.js";
import cloth from "../../../assets/kitchen/wipe.webp";
const CLOUD = [864, 558], DUST = [1728, 1117];

const WORLD = `${COMMON}
// k0: where the steam comes up x, y, how far it has come, how thick it is | k1: where the cloth is, its speed, the way it goes (1 or -1), how far its ends hang behind | k2: how much flour, which picture is behind, light, how far the cloth leans | k3: size of the cloth's picture x, y, its height on the screen, how long the shutter is open
fn place(uv: vec2f) -> vec2f { return vec2f((uv.x - .5) * u.aspect, .5 - uv.y); }
`;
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
@group(0) @binding(1) var s: sampler; @group(0) @binding(2) var old: texture_2d<f32>; @group(0) @binding(3) var next: texture_2d<f32>; @group(0) @binding(4) var cloud: texture_2d<f32>; @group(0) @binding(5) var dust: texture_2d<f32>; @group(0) @binding(6) var edge: sampler; @group(0) @binding(7) var rag: texture_2d<f32>;
// from the screen to the picture of the arm: the middle is held, the ends hang behind, and the whole leans on its way
fn on(p: vec2f) -> vec2f { let way = u.k[1].z; let h = u.k[3].z; let y = p.y; let far = y - .02; var x = (p.x - u.k[1].x) * way + u.k[1].w * far * far * 1.5 + .010 * sin(y * 9. + u.t * 9.) * min(1., abs(u.k[1].y)); x += u.k[2].w * far; return vec2f(x / (h * u.k[3].x / u.k[3].y) + .5, .5 - y / h); }
fn arm(p: vec2f, lod: f32) -> vec4f { let q = on(p); if (any(q < vec2f(0.)) || any(q > vec2f(1.))) { return vec4f(0.); } let c = textureSampleLevel(rag, edge, q, lod); return vec4f(c.rgb * c.a, c.a); }
@fragment fn see(v: Full) -> @location(0) vec4f { let p = place(v.uv); let c = textureSampleLevel(cloud, edge, v.uv, 0.); let k = u.k[2].y; var col = vec3f(0.); let there = 1. - exp(-c.x * 2.6); let soften = 4.5 * smoothstep(.0, 1., there) * (1. - k);
  if (k < 1.) { let heat = flow(vec3f(p * 6., u.t * .9)) * .0016 * min(1., c.x * 3.); col = blurred(old, s, v.uv + heat, soften); }
  if (k > 0.) { var top = blurred(next, s, v.uv, 1.4 * u.k[2].x * there); let way = u.k[1].z; let x = (p.x - u.k[1].x) * way + u.k[1].w * (p.y - .02) * (p.y - .02) * 1.5 + u.k[2].w * (p.y - .02);
    if (u.k[2].x > 0.) { let f = textureSampleLevel(dust, edge, v.uv, 0.); let wide = .20 * u.k[3].z; let e = x - wide; // before the cloth: the flour, heaped up along its edge. Behind it: clean, but for a few streaks
      let lump = noise(vec3f(p.y * 13., u.t * 3., u.seed)) * .55 + noise(vec3f(p.y * 41. , u.t * 5., x * 9.)) * .45; let heap = smoothstep(.055 + .055 * lump, .0, abs(e - .012)) * smoothstep(0., .25, abs(u.k[1].y)); var much = mix(.42, 1., smoothstep(.30, .47, f.x + heap * .5)) * mix(.80, 1., smoothstep(.2, .6, f.z + heap)) + heap ; much = clamp(much, 0., 1.);
      let after = max(0., -x); let streak = smoothstep(.62, .84, noise(vec3f(p.y * 95., x * 1.1 + u.k[1].x * way * 1.1, u.seed)) * .75 + .25 * f.x) * exp(-after * 3.4) * .55; let cover = mix(streak * smoothstep(.35, .75, f.z + .25), much, smoothstep(-.02, .02, x)) * u.k[2].x;
      let shade = clamp(f.y * .034, -.55, .6) + (f.z - .5) * .20 + heap * (.10 + .25 * (lump - .5) - .5 * clamp(e * 18., -1., 1.) * way * -.4); let lamp = 1.08 - .30 * length((p - vec2f(-.6, .42)) * vec2f(.62, .8)); let white = vec3f(.70, .610, .490) * (1. + shade * .55) * lamp; let edge_dark = smoothstep(.0, .5, cover) * (1. - smoothstep(.5, .95, cover)); top = mix(top * (1. - .25 * edge_dark), white, cover); }
    let fall = arm(p + vec2f(-.018, .026), 4.4).a * .62 + arm(p + vec2f(-.007, .010), 2.5).a * .25; top *= 1. - fall * .82; // the arm stands between the lamp and the table
    let step = u.k[1].y * u.k[3].w; let many = clamp(i32(abs(step) * u.size.y * .22) + 1, 1, 16); var a = vec4f(0.); for (var i = 0; i < many; i++) { a += arm(p + vec2f(step * ((f32(i) + .5) / f32(many) - .5), 0.), 0.); } a /= f32(many); top = top * (1. - a.a) + a.rgb * u.k[2].z; col = mix(col, top, k); }
  if (c.x > .0005) { let mean = mix(textureSampleLevel(old, s, v.uv, 8.5).rgb, textureSampleLevel(next, s, v.uv, 8.5).rgb, k); let lamp = exp(-length(p - vec2f(-.62, .40)) * .9); let warm = (vec3f(.62, .545, .455) * (.66 + .56 * lamp) + mean * .12) * mix(1., c.z, .95); let body = warm * (1. + .62 * c.y / (1. + abs(c.y) * 1.8)); col = mix(col, body, there); }
  let alpha = 1. - smoothstep(.90, 1., u.r); let live = min(1., u.a * 12.) * smoothstep(1., .8, u.r); return vec4f((encode(mix(col, soft(col), live)) + dither(v.at.xy) * live) * alpha, alpha); }
`;

export async function kitchen({ hand, format, aspect, uniform, rand, turn = 0 }) {
  const T = GPUTextureUsage, cloud = hand.texture(...CLOUD, "rgba16float", T.STORAGE_BINDING), dust = hand.texture(...DUST, "rgba16float", T.STORAGE_BINDING);
  const [steam, flour, see, rag] = await Promise.all([hand.compute(STEAM, "steam"), hand.compute(FLOUR, "flour"), hand.draw(SEE, { fragment: "see", format }), createImageBitmap(new Blob([cloth], { type: "image/webp" }), { premultiplyAlpha: "none", colorSpaceConversion: "none" }).then((b) => hand.picture(b))]);
  const G = { steam: hand.bind(steam, { 0: uniform, 1: cloud }), flour: hand.bind(flour, { 0: uniform, 1: dust }) }, ease = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
  const way = turn % 2 ? -1 : 1, spot = [way * aspect * (0.10 + rand() * 0.24), -0.30 + rand() * 0.45], high = 1.27 + rand() * 0.05, out = aspect / 2 + high * rag.width / rag.height * 0.5 + 0.10, lean = 0.05 + rand() * 0.07; let n = 0, was = null, pace = 0;
  return {
    cover: 1.0, reveal: 1.45, early: 0.92,
    pictures(old, next) { G.see = hand.bind(see, { 0: uniform, 1: hand.linear, 2: old, 3: next, 4: cloud, 5: dust, 6: hand.clamp, 7: rag }); },
    clock(s, k) {
      const a = s.t / this.cover, x = Math.min(1, Math.max(0, (s.r - 0.16) / 0.68)), at = way * out * (2 * (x + 0.10 * Math.sin(2 * Math.PI * x) / -Math.PI) - 1), speed = was === null || !s.dt ? 0 : (at - was) / s.dt; was = at; pace += (speed - pace) * (1 - Math.exp(-s.dt * 14));
      k.set([...spot, 0.05 + 2.15 * Math.pow(Math.min(1.15, a), 1.15), (0.55 + 0.75 * ease(a / 0.8)) * (1 - ease((s.r - 0.05) / 0.40)), at, speed, way, 0.05 + Math.min(0.22, Math.abs(pace) * 0.085), s.since < 0 ? 0 : 1, s.since < 0 ? 0 : ease(s.r / 0.10), 1, lean, rag.width, rag.height, high, 0.4 / 60, 0, 0, 0, 0]);
    },
    frame(enc, view) { const c = enc.beginComputePass(), run = (p, g, [w, h]) => { c.setPipeline(p); c.setBindGroup(0, g); c.dispatchWorkgroups(Math.ceil(w / 8), Math.ceil(h / 8)); }; if (!n++) run(flour, G.flour, DUST); run(steam, G.steam, CLOUD); c.end(); hand.pass(enc, view, see, G.see); },
  };
}
