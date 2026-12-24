// The way into the club: an old set is switched over. The picture that was on loses its hold: it tears along its lines, rolls, and its colour goes. Then the beam lets go of it,
// it falls together to a line and a point, and what was bright stands on the phosphor for a moment. A dead channel hisses softly for as long as the club needs.
// Then the set finds its station: the words lie on the glass of the television that belongs to the club, and the eye goes back from it until the room stands round it.
// The lines, the curve of the glass and the afterglow are those of Encore's own set (themes/encore/tube.js). Where its glass is, themes/encore/places.js says.
import { layout } from "../../themes/encore/places.js";
import { COMMON, FULL } from "./gpu.js";

const SEE = `${COMMON} ${FULL}
// k0: glass, hold that is lost, roll, time of the tearing | k1: width and height of the picture, light of the beam, how far it has fallen together | k2: noise, station, hold it still lacks, its roll
// k3: size of the view, its middle x, y, how sharp the room is | k4: the glass in the new picture | k5: distance of the lines in pixels, lines, colour, afterglow | k6: the point, curve and corners of the glass, how far the colours bleed, the first trace of the club
@group(0) @binding(1) var s: sampler; @group(0) @binding(2) var old: texture_2d<f32>; @group(0) @binding(3) var next: texture_2d<f32>;
fn row(n: f32, k: f32) -> f32 { return hash1(u32(i32(n) + 4096) * 7919u + u32(i32(k) + 64) * 104729u); }
fn wave(x: f32, k: f32) -> f32 { let i = floor(x); let f = x - i; return mix(row(i, k), row(i + 1., k), f * f * (3. - 2. * f)) - .5; }
// how far a line slips when the set has lost its hold: the whole picture leans over, broad parts of it swing, single lines jump
fn slip(y: f32, line: f32, t: f32) -> f32 { return .30 * wave(y * 2.3 - t * 1.9, 1.) + .13 * wave(y * 9. + t * 5., 2.) + .05 * wave(y * 41. - t * 8., 3.) + .012 * (row(line, floor(t * 24.)) - .5); }
fn rounded(p: vec2f, half: vec2f, r: f32) -> f32 { let q = abs(p) - half + r; return length(max(q, vec2f(0))) + min(max(q.x, q.y), 0.) - r; }
fn grey(c: vec3f) -> f32 { return dot(c, vec3f(.3, .55, .15)); }
fn wide(t: texture_2d<f32>, p: vec2f, lod: f32) -> vec3f { let e = 1.3 / f32(textureDimensions(t).x) * exp2(lod); return .5 * (textureSampleLevel(t, s, p - vec2f(e, 0.), lod).rgb + textureSampleLevel(t, s, p + vec2f(e, 0.), lod).rgb); } // a signal has no sharp edges along its line
@fragment fn see(v: Full) -> @location(0) vec4f {
  let own = u.k[6].y; let d = v.uv * 2. - 1.; let r = dot(d, d); let k = v.uv + d * r * .0095 * own; let L = u.k[5].x; let fy = v.at.y; let line = floor(fy / L); let off = (line + .5) * L - fy; let on = u.k[5].y; let ly = k.y + off / u.size.y * on; var c = vec3f(0.);
  // the picture that goes
  let high = u.k[1].y; let across = u.k[1].x; let lost = u.k[0].y; if (u.k[2].x < 1. && high > .0005) {
    let seen = vec2f(.5 + (k.x - .5) / max(across, .003), .5 + (ly - .5) / high); if (abs(seen.x - .5) < .5 && abs(seen.y - .5) < .5) {
      var p = vec2f(seen.x + lost * slip(seen.y, line, u.k[0].w), seen.y + u.k[0].z); let tall = 1. + .085 * smoothstep(0., .25, lost); let broad = 1. + .11 * smoothstep(0., .3, lost); p = vec2f(p.x - floor(p.x / broad) * broad, p.y - floor(p.y / tall) * tall); // behind each picture comes a dark bar, down and across
      let rim = d * r * .00033 * own; let lod = .9 * on; var q = wide(old, p, lod); q.r = mix(q.r, wide(old, p - rim, lod).r, own); q.b = mix(q.b, wide(old, p + rim, lod).b, own); let bar = max(smoothstep(1., 1.004, p.x), smoothstep(1., 1.004, p.y)); q = mix(q, vec3f(.011, .012, .012), bar); let bleed = u.k[6].z; if (bleed > .001) { // the colour is a signal of its own: it comes late, spreads along its line, and its hue turns
        let t = u.k[0].w; let o = bleed * (.030 + .05 * wave(p.y * 3.1 - t * 1.3, 5.)); let far = vec2f(.012 * bleed, 0.); let k2 = vec2f(p.x + o, p.y); let hue = (textureSampleLevel(old, s, k2 - far, 3.5).rgb * .7 + textureSampleLevel(old, s, k2 + far, 3.5).rgb + textureSampleLevel(old, s, k2 + far * 3., 4.).rgb * .6) / 2.3; let shade = hue - grey(hue); let turn = bleed * (1.5 * wave(p.y * 1.7 - t * 1.1, 6.) + .7 * wave(p.y * 6.3 + t * 2., 7.)); let axis = vec3f(.57735); let turned = shade * cos(turn) + cross(axis, shade) * sin(turn); let l = grey(q); q = max(mix(q, vec3f(l) + turned * (1. + 1.5 * bleed) * (1. - bar), min(1., bleed * 2.2)), vec3f(0.)); }
      q = mix(vec3f(grey(q)) * vec3f(.98, 1., .96), q, u.k[5].z); c += q * u.k[1].z; } }
  // the phosphor remembers it: where the beam left last it is brightest
  if (u.k[5].w > .001) { let left = 1. - pow(clamp(abs(k.y - .5) * 2., 0., 1.), .3333); c += vec3f(grey(textureSampleLevel(old, s, k, 2.6).rgb)) * vec3f(.62, 1., .74) * .34 * u.k[5].w * exp(-max(u.k[1].w - left, 0.) * 5.) * step(left, u.k[1].w); }
  // a dead channel: grains as wide as the signal allows, two fields that melt into each other, and a slow shadow that wanders through
  let hiss = u.k[2].x; if (hiss > .001) { let f = u.t * 24.; let x = k.x * u.size.x / (L * .62) ; let n0 = row(floor(x), line * 3. + floor(f) * 977.); let n1 = row(floor(x), line * 3. + (floor(f) + 1.) * 977.); let g = mix(n0, n1, smoothstep(.2, .8, fract(f))); let drift = .72 + .5 * noise(vec3f(k * vec2f(1.6, 2.3) + vec2f(u.t * .31, 0.), u.t * .8)); let shade = 1. - .55 * exp(-sq((fract(k.y * .8 - u.t * .33) - .5) * 7.)); // a trace of the club is in it already: its lamps, far out of tune, drift through as soft colour
    let q = vec3f((k.x + .22 * wave(k.y * 7. + u.t * .7, 9.) + .10 * wave(k.y * 31. - u.t * 2.1, 10.) + .03 * (row(line, floor(u.t * 12.)) - .5)) * 1.9 - u.t * .13, (k.y - u.t * .075) * 6.5, u.t * .30); let m1 = smoothstep(.46, .74, noise(q + 3.)); let m2 = smoothstep(.48, .76, noise(q * 1.1 + 31.)); let m3 = smoothstep(.50, .78, noise(q * .9 + 57.)); let club = vec3f(.95, .46, .13) * m1 + vec3f(.80, .13, .44) * m2 + vec3f(.16, .24, .80) * m3; let grain = .30 * g * g * g * g; let warm = u.k[6].w;
    c += hiss * drift * shade * ((.012 + grain) * mix(vec3f(.90, 1., .97), vec3f(.55) + club * 1.5, .62 * warm * clamp(m1 + m2 + m3, 0., 1.)) + club * .020 * warm); }
  // the new station, seen on the glass of its own set. The room round it lies deeper and becomes clear as the eye goes back
  let z = u.k[3].x; let w = vec2f(u.k[3].y, u.k[3].z) + (v.uv - .5) * z; let G = u.k[4]; let half = (G.zw - G.xy) * .5; let place = (w - (G.xy + half)) * vec2f(u.aspect, 1.); let out = rounded(place, half * vec2f(u.aspect, 1.), .03); let inside = smoothstep(.002, -.002, out); let st = u.k[2].y;
  if (st > .001) { let want = u.k[2].z; var p = w; let gy = (w.y - G.y) / (G.w - G.y); if (want > .0005) { p.x += want * slip(gy, line, u.t * 1.3) * z * inside; p.y += u.k[2].w * (G.w - G.y) * inside; p.y = select(p.y, p.y - (G.w - G.y), p.y > G.w && inside > .5); }
    let away = u.k[3].w; let lod = mix(away * 5.2 * smoothstep(-.004, .10, out), log2(max(1., 1.)) , inside); var q = blurred(next, s, p, lod); q = mix(q, vec3f(grey(q)), .8 * clamp(want * 5., 0., 1.) * inside); c = mix(c, q + c * .35 * inside, st); }
  // the beam draws in lines, wide where it is bright; bright light spreads in the glass
  let lum = clamp(max(c.r, max(c.g, c.b)), 0., 1.); let w2 = .27 + .50 * sqrt(lum); let beam = exp(-sq(off / (L * w2))); let col = u32(v.at.x) % 3u; c *= mix(1., beam * 1.28, .62 * on); c *= mix(vec3f(1.), vec3f(.90) + .30 * vec3f(f32(col == 0u), f32(col == 1u), f32(col == 2u)), on * .8);
  // while it falls together all its light goes into fewer lines
  let fall = 1. - high; if (across > .003 && high < .5) { let reach = high * .42 + .0016; c += vec3f(1., .97, .90) * .95 * pow(fall, 14.) * exp(-sq((k.y - .5) / reach)) * smoothstep(.5 * across + .012, .5 * across - .05 * across, abs(k.x - .5)) * u.k[6].x; let far = (k - .5) * vec2f(u.aspect, 1.); c += vec3f(.62, .80, .74) * (.16 * exp(-abs(far.y) * 70.) + .030 * exp(-abs(far.y) * 7.)) * pow(fall, 9.) * u.k[6].x * exp(-sq(max(abs(far.x) - .5 * across * u.aspect, 0.) * 5.)); }
  // the glass: its own dark green, and darker to the corners
  let edge = 1. - smoothstep(.55, 1.42, length(d * vec2f(.94, .96))); c = c * mix(1., .30 + .70 * edge, own) + vec3f(.0042, .0062, .0052) * own * edge * min(1., 1.4 - st);
  let alpha = 1. - smoothstep(.90, 1., u.r); return vec4f((encode(soft(c)) + dither(v.at.xy) * 1.) * alpha, alpha); }
`;
const at = (x) => Math.min(1, Math.max(0, x)), smooth = (a, b, x) => { const k = at((x - a) / (b - a)); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k;

export async function encore({ hand, format, size, aspect, uniform, rand, turn = 0 }) {
  const L = layout(aspect * 1117, 1117), G = [L.glass[0] / L.W, L.glass[1] / L.H, L.glass[2] / L.W, L.glass[3] / L.H], see = await hand.draw(SEE, { fragment: "see", format }), way = turn % 2 ? 1 : -1, phase = rand() * 40, pitch = Math.max(2, Math.round(size[1] / 300)); // turn: up or down, and which way it tears
  const tall = G[3] - G[1], near = Math.min(tall * 0.94, (G[2] - G[0]) * 0.96), from = [G[0] + 0.018 + near / 2, (G[1] + G[3]) / 2]; let group = null;
  return {
    cover: 1.08, reveal: 1.85, early: 0.93, pictures(old, next) { group = hand.bind(see, { 0: uniform, 1: hand.clamp, 2: old, 3: next }); },
    clock(s, k) {
      const { a, r } = s, own = smooth(0, 0.14, a) * (1 - smooth(0.08, 0.28, r)), lost = 0.9 * smooth(0.06, 0.42, a) ** 1.6, fall = at((a - 0.42) / 0.34), high = Math.max(0.004, (1 - fall) ** 3), across = fall < 1 ? 1 : 1 - smooth(0.76, 0.86, a) * 0.996, gone = smooth(0.84, 0.92, a);
      const hiss = smooth(0.84, 1, a) * (1 - smooth(0.10, 0.32, r)), station = smooth(0.02, 0.18, r), want = 0.5 * (1 - smooth(0.03, 0.30, r)) ** 1.5, e = at((r - 0.24) / 0.70), back = e < 0.5 ? 4 * e ** 3 : 1 - 4 * (1 - e) ** 3, z = Math.exp(mix(Math.log(near), 0, back)), part = (z - near) / (1 - near);
      k.set([own, lost * way, way * 1.35 * smooth(0.10, 0.62, a) ** 1.4, phase + s.t * 1.0, /* k1 */ across, gone < 1 ? high : 0, (1 + 2.6 * fall ** 2) * (1 - gone), fall, /* k2 */ hiss, station, want, way * 0.9 * (1 - smooth(0.02, 0.28, r)), /* k3 */ z, mix(from[0], 0.5, part), mix(from[1], 0.5, part), 1 - smooth(0.25, 1, back), /* k4 */ ...G,
        /* k5 */ pitch, smooth(0, 0.12, a) * (1 - smooth(0.14, 0.34, r)), 1 - 0.92 * smooth(0.44, 0.72, a), smooth(0.42, 0.5, a) * Math.exp(-Math.max(0, s.t - 0.62) * 2.6), /* k6 */ 1 - smooth(0.80, 0.97, a), own, smooth(0.04, 0.36, a), smooth(0.05, 0.6, Math.max(0, s.t - 1.02))]);
    },
    frame(enc, view) { hand.pass(enc, view, see, group); },
  };
}
