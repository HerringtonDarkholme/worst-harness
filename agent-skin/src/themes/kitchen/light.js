// Colour on its way to the screen: the plates were painted for this curve (AgX with a little more contrast), and paper, slate and labels must come out as promised.
//   hdr("#f4ecdb") -> how bright that must be in the picture to look like this on the screen
import * as THREE from "three";

export const EXPOSURE = 1.95, CONTRAST = 1.2;
const M = (r) => (v) => [0, 1, 2].map((i) => r[i] * v[0] + r[i + 3] * v[1] + r[i + 6] * v[2]);
const to2020 = M([0.6274, 0.0691, 0.0164, 0.3293, 0.9195, 0.088, 0.0433, 0.0113, 0.8956]), from2020 = M([1.6605, -0.1246, -0.0182, -0.5876, 1.1329, -0.1006, -0.0728, -0.0083, 1.1187]);
const inset = M([0.856627153315983, 0.137318972929847, 0.11189821299995, 0.0951212405381588, 0.761241990602591, 0.0767994186031903, 0.0482516061458583, 0.101439036467562, 0.811302368396859]), outset = M([1.1271005818144368, -0.1413297634984383, -0.14132976349843826, -0.11060664309660323, 1.157823702216272, -0.11060664309660294, -0.016493938717834573, -0.016493938717834257, 1.2519364065950405]);
const curve = (x) => { const a = x * x, b = a * a; return 15.5 * b * a - 40.14 * b * x + 31.96 * b - 6.868 * a * x + 0.4298 * a + 0.1191 * x - 0.00232; };
export const shown = (c) => { let v = c.map((x) => 0.18 * Math.max(0, (x * EXPOSURE) / 0.18) ** CONTRAST); v = inset(to2020(v)).map((x) => curve(Math.min(1, Math.max(0, (Math.log2(Math.max(x, 1e-10)) + 12.47393) / 16.5)))); return from2020(outset(v).map((x) => Math.max(0, x) ** 2.2)).map((x) => Math.min(1, Math.max(0, x))); };
export const hdr = (color) => { const w = new THREE.Color(color).toArray(); let v = w.map((x) => x * 0.8); for (let i = 0; i < 80; i++) { const s = shown(v); v = v.map((x, k) => Math.max(1e-5, x * (Math.max(1e-4, w[k]) / Math.max(1e-4, s[k])) ** 0.7)); } return new THREE.Vector3(...v); };
export const FINISH = `c=raw(uv)*(1.-.0)+halo; { vec2 q=uv-vec2(.52,.5); c*=1.-.34*smoothstep(.30,.95,length(q*vec2(1.12,1.))); c=.18*pow(max(c*${EXPOSURE.toFixed(3)},0.)/.18,vec3(${CONTRAST.toFixed(3)})); }`;
// patterns for worn metal, wood, liquids and embers
export const NOISE = `
float h31(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float vn(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ return vn(p)*.5+vn(p*2.03+7.1)*.27+vn(p*4.1+3.7)*.15+vn(p*8.3)*.08; }`;
