// The day is the context: morning when it is empty, afternoon at a half, golden at 60 %, night with torches when it is nearly full. A compaction goes on through the night to the next morning.
// Time runs from 0 (morning) to 1 (a full context), and on to NEXT, where the next morning is: 0 again. It never runs back.
import * as THREE from "three";
export const NEXT = 1.5;
// sun, moon: where they stand. light: of the sun. top, mid, low: the sky, high up, over the horizon, and near the sun; side: the half of the sky where the sun is. fill: the light of the open beach behind you. ex: how wide the eye is open
const K = [
  { t: 0, sun: [-0.8, 0.36, -0.5], light: [4.4, 3.1, 1.9], top: [0.12, 0.27, 0.6], mid: [0.36, 0.52, 0.8], side: [0.86, 0.62, 0.42], low: [0.95, 0.6, 0.34], glow: [0.5, 0.32, 0.16], fill: [9, 8.4, 7.4], haze: 0.0018, ex: 1.2, torch: 0, stars: 0, cloud: [1, 0.86, 0.74], shade: [0.6, 0.66, 0.82] },
  { t: 0.32, sun: [-0.1, 0.9, -0.42], light: [4.6, 4.2, 3.6], top: [0.08, 0.24, 0.66], mid: [0.27, 0.5, 0.86], side: [0.33, 0.56, 0.88], low: [0.6, 0.74, 0.9], glow: [0.2, 0.19, 0.16], fill: [7, 7, 7], haze: 0.0012, ex: 0.98, torch: 0, stars: 0, cloud: [1.05, 1.05, 1.05], shade: [0.66, 0.74, 0.88] },
  { t: 0.62, sun: [0.487, 0.27, -0.831], light: [5.2, 3.0, 1.35], top: [0.072, 0.2, 0.5], mid: [0.168, 0.35, 0.6], side: [0.736, 0.448, 0.24], low: [0.8, 0.37, 0.096], glow: [0.5, 0.29, 0.11], fill: [9, 7.4, 5.6], haze: 0.0016, ex: 1.27, torch: 0.02, stars: 0, cloud: [1.1, 0.72, 0.46], shade: [0.62, 0.48, 0.5] },
  { t: 0.78, sun: [0.6, -0.02, -0.8], light: [0, 0, 0], top: [0.035, 0.06, 0.2], mid: [0.13, 0.13, 0.3], side: [0.5, 0.2, 0.16], low: [0.72, 0.25, 0.1], glow: [0.35, 0.14, 0.06], fill: [6, 5, 4.6], haze: 0.0016, ex: 1.5, torch: 0.75, stars: 0.25, cloud: [0.62, 0.3, 0.3], shade: [0.2, 0.17, 0.3] },
  { t: 0.9, sun: [0.66, -0.3, -0.69], light: [0, 0, 0], top: [0.006, 0.011, 0.04], mid: [0.014, 0.026, 0.075], side: [0.016, 0.028, 0.078], low: [0.02, 0.034, 0.08], glow: [0, 0, 0], fill: [0.4, 0.4, 0.5], haze: 0.0012, ex: 1.6, torch: 1, stars: 1, cloud: [0.05, 0.06, 0.11], shade: [0.02, 0.028, 0.06] },
  { t: 1.16, sun: [0, -1, -0.3] }, { t: 1.34, sun: [-0.86, -0.05, -0.5], as: 3 }, { t: NEXT, as: 0 } ];
for (let i = 5; i < K.length; i++) K[i] = { ...K[K[i].as ?? 4], as: K[i].as ?? 4, ...K[i], key: K[i].as ?? 4 }; for (let i = 0; i < 5; i++) K[i].key = i;
export const LIGHTS = K.slice(0, 5); // the hours whose light is worked out
const MOON = { rise: 0.8, col: [0.3, 0.42, 0.72] }, mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); }, unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
/** The moon comes up beside the place where the sun went down, and climbs */
export const moonAt = (t) => { const k = Math.min(1, Math.max(0, (t - MOON.rise) / 0.4)); return { dir: unit([0.44 + k * 0.06, -0.05 + k * 0.62, -0.86]), col: MOON.col.map((v) => v * smooth(0.83, 0.9, t) * (1 - smooth(1.12, 1.24, t))) }; };
/** Everything about one moment. a, b, w: between which two of LIGHTS it is */
export function hour(t) {
  t = ((t % NEXT) + NEXT) % NEXT; let i = K.length - 2; while (i > 0 && t < K[i].t) i--; const a = K[i], b = K[i + 1], w = (t - a.t) / (b.t - a.t), o = { t, a: a.key, b: b.key, w }; for (const n of ["top", "mid", "side", "low", "glow", "cloud", "shade"]) o[n] = mix(a[n], b[n], w); for (const n of ["haze", "ex", "torch", "stars"]) o[n] = a[n] + (b[n] - a[n]) * w;
  o.sun = unit(mix(a.sun, b.sun, w)); const up = smooth(0.0, 0.1, o.sun[1]), warm = a.light[0] + b.light[0] > 0 ? mix(a.light[0] ? a.light : b.light.map((v, k) => v * [1, 0.7, 0.4][k]), b.light[0] ? b.light : a.light.map((v, k) => v * [1, 0.7, 0.4][k]), w) : [0, 0, 0]; o.moon = moonAt(t); const day = warm.map((v) => v * up); o.night = day[0] < 0.01; o.dir = o.night ? o.moon.dir : o.sun; o.col = o.night ? o.moon.col : day; return o;
}
/** For the light: what shines straight at one of the hours in LIGHTS */
export const direct = (i) => { const k = K[i]; if (k.light[0]) return { dir: unit(k.sun), col: k.light }; const m = moonAt(k.t); return m.col[0] > 0.01 ? { dir: m.dir, col: m.col } : { dir: unit([0.6, 0.05, -0.8]), col: [0, 0, 0] }; };
export const paint = (u, o) => { for (const [n, v] of [["zTop", o.top], ["zMid", o.mid], ["zSide", o.side], ["zLow", o.low], ["zGlow", o.glow], ["sunDir", o.sun ?? o.dir]]) u[n].value.set(...v); };
export const skyUniforms = () => Object.fromEntries(["zTop", "zMid", "zSide", "zLow", "zGlow", "sunDir"].map((n) => [n, { value: new THREE.Vector3(0, 1, 0) }]));
/** The colour of the sky in a direction, for the picture and for the light */
export const SKY = `uniform vec3 zTop, zMid, zSide, zLow, zGlow, sunDir;
vec3 sky(vec3 d){ float h=max(d.y,0.), s=max(dot(d,sunDir),0.); vec2 f=normalize(d.xz+1e-5), g=normalize(sunDir.xz+1e-5); float side=.5+.5*dot(f,g), near=pow(side,5.); vec3 m=mix(zMid,zSide,.8*near), c=mix(m,zTop,1.-exp(-h*2.6)); c=mix(c,zLow,exp(-h*(9.-5.*pow(side,4.)))*(.18+.72*near)); c+=zGlow*(pow(s,9.)*.28+pow(s,70.)*.8); if(d.y<0.) c=mix(c,zMid*vec3(.76,.46,.25),smoothstep(0.,.25,-d.y)); return c; }`;
