// What the pointer is on, or what the arrow keys have chosen, answers as the thing that it is: the warm lamp comes nearer to it and it has come a few millimetres off the wood. No colour is laid on it and no line is
// drawn round it. The light is taken from the same scene as the picture (art/kitchen-top/near.py): for every thing a cut that says how many times as bright each spot becomes, its shadow beside it too. That is
// multiplied into whatever the picture shows there. A sign of enamel also has a reflection that wanders in and stays; it lies on the glaze, so it is added after the words are printed.
//   set(names)  the things that are lit now     update(dt)  true while something changes, so that the table is drawn anew     lay(shape)  the window has another shape
import * as THREE from "three";
import { SHAPES, SHEETS } from "./places.js";

export const COMES = 0.15, GOES = 0.25, WANDERS = 0.55; // seconds
const MORE = 1.35; // the light a little stronger than it was taken: what the arrow keys have chosen has to be found at a glance
const SIGNS = { pot: "context", knob: "effort", fast: "fast", stop: "stop", allow: "allow", deny: "deny", h5: "h5", d7: "d7", back: "back" }, FROM = -1.7, REST = -0.42, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), soft = (t) => t * t * (3 - 2 * t);
/** One thing in time. `on` 0..1: how near the lamp is. `way` 0..1: how far the reflection has come. still: it is there at once and does not travel. */
export const step = (o, lit, dt, still = false) => { const on = clamp(o.on + (lit ? dt / COMES : -dt / GOES)), way = still ? 1 : lit ? clamp(o.way + dt / WANDERS) : on ? o.way : 0, moved = on !== o.on || way !== o.way; o.on = on; o.way = way; return moved; };

export function createNear({ scene, over, view, vertexShader, quad, flat, still, files, late }) {
  const all = new Map(); let sheet = null, lit = new Set();
  for (const name of Object.keys(SHEETS["near-tall"].at)) {
    const u = { sheet: { value: null }, src: { value: new THREE.Vector4() }, box: { value: new THREE.Vector4() }, on: { value: 0 }, view }, add = (into, more) => { const m = new THREE.Mesh(quad, new THREE.ShaderMaterial({ ...flat, transparent: true, vertexShader, blending: THREE.CustomBlending, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, ...more })); m.frustumCulled = false; m.renderOrder = 6; m.visible = false; into.add(m); return m; };
    const o = { u, on: 0, way: 0, m: add(scene, { uniforms: u, blendSrc: THREE.DstColorFactor, blendDst: THREE.SrcColorFactor, // twice what it says, times the picture
      fragmentShader: `varying vec2 q; uniform sampler2D sheet; uniform vec4 src; uniform float on; void main(){ vec2 s=src.xy+q*src.zw; gl_FragColor=vec4(exp2((texture2D(sheet,vec2(s.x,1.-s.y)).rgb*255.-128.)/127.*on*${MORE})*.5,1.); }` }) }; all.set(name, o);
    if (SIGNS[name]) { o.s = { sign: { value: new THREE.Vector4() }, up: { value: new THREE.Vector2(0, 1) }, box: u.box, on: u.on, at: { value: 0 }, view }; o.glaze = add(over, { uniforms: o.s, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, // the lamp in the glaze: a soft band, leaning, and a thin one behind it
      fragmentShader: `varying vec2 p; uniform vec4 sign; uniform vec2 up; uniform float on,at; void main(){ float a=length(sign.zw),b=length(up),c=b*.80; vec2 d=p-sign.xy,k=vec2(dot(d,sign.zw)/a,dot(d,up)/b),e=abs(k)-vec2(a,b)+c; float rim=length(max(e,0.))+min(max(e.x,e.y),0.)-c,x=(k.x+k.y*.55)/a-at,y=x+.34; if(rim>0.) discard; gl_FragColor=vec4(vec3(1.,.90,.74)*on*(1.-smoothstep(-6.,-2.5,rim))*(.26*exp(-x*x*34.)+.10*exp(-y*y*240.))*smoothstep(-b*1.1,b,k.y),1.); }` }); }
  }
  return {
    get names() { return [...all.keys()]; }, on: (name) => all.get(name)?.on ?? 0,
    lay(shape) {
      const { size: [W, H], at, box } = SHEETS[`near-${shape}`], labels = SHAPES[shape].LABELS; sheet?.map.dispose(); sheet = late.picture(files[shape]); if (lit.size) sheet.want();
      for (const [name, { u }] of all) { const [x, y, w, h] = at[name], l = labels[SIGNS[name]]; u.sheet.value = sheet.map; u.src.value.set(x / W, y / H, w / W, h / H); u.box.value.set(...box[name]); if (l) { all.get(name).s.sign.value.set(l[0], l[1], l[2], l[3]); all.get(name).s.up.value.set(l[4], l[5]); } }
    },
    set(names) { lit = names; if (lit.size) sheet?.want(); },
    update(dt) { if (!sheet?.there) return false; let moved = false; for (const [name, o] of all) if (step(o, lit.has(name), dt, still)) { moved = true; o.m.visible = o.on > 0; o.u.on.value = soft(o.on); if (o.glaze) { o.glaze.visible = o.m.visible; o.s.at.value = FROM + (REST - FROM) * (1 - (1 - o.way) ** 3); } } return moved; },
  };
}
