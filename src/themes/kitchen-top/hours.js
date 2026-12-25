// The hour of the day. The picture of the table is painted in the evening, by the light of the lamp. After each compaction it is another hour: the light on the whole table is another, and it gets there slowly, while the pot is boiled down and after it.
// One layer over the finished picture makes it lighter, darker, colder or warmer from place to place: it multiplies by up to two. In the evening, and while nothing shines, it is not there at all.
//   const hours = createHours({ view, flat, still })   hours.go(n, soon)   the hour after n compactions   hours.lean(0..1)   on the way to the next one   hours.shine(on, x, y)   the light round the dish   hours.update(dt, P)
import * as THREE from "three";
// near: the light at the lamp; far: at the other side of the table; fall: from above (-) to below (+) it gets darker by so much; paper: how much of it also lies on the sheet, so that words keep their ground
export const HOURS = [
  { name: "evening", near: [1, 1, 1], far: [1, 1, 1], fall: 0 },
  { name: "night", near: [1.00, 0.97, 0.93], far: [0.76, 0.91, 1.14], fall: 0.03 },
  { name: "morning", near: [0.93, 1.01, 1.17], far: [1.04, 1.12, 1.30], fall: 0.05 },
  { name: "noon", near: [1.00, 1.07, 1.22], far: [1.10, 1.15, 1.28], fall: 0 },
  { name: "afternoon", near: [0.98, 0.96, 0.96], far: [1.18, 1.06, 0.92], fall: 0.04 },
];
const SLOW = 14; // seconds from one hour to the next
export function createHours({ view, flat, still }) {
  const v3 = () => ({ value: new THREE.Vector3(1, 1, 1) }), u = { view, near: v3(), far: v3(), fall: { value: 0 }, size: { value: new THREE.Vector2(1, 1) }, paper: { value: new THREE.Vector4() }, dish: { value: new THREE.Vector4(0, 0, 1, 0) } }; let from = 0, to = 0, k = 1, lean = 0, bright = 0;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ ...flat, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.SrcColorFactor, uniforms: u, vertexShader: "varying vec2 v; void main(){ v=vec2(uv.x,1.-uv.y); gl_Position=vec4(position.xy*2.,0.,1.); }", fragmentShader: `varying vec2 v; uniform vec4 view,paper,dish; uniform vec3 near,far; uniform vec2 size; uniform float fall;
    void main(){ vec2 p=view.xy+v*view.zw,q=p/size; float d=smoothstep(-.05,1.05,q.x*.82+q.y*.24); vec3 c=mix(near,far,d)*(1.-fall*smoothstep(.2,1.1,q.y)); vec2 e=max(paper.xy-p,p-paper.zw); float on=1.-smoothstep(-60.,120.,max(e.x,e.y)); c=mix(c,max(c,vec3(.90,.96,.98)),on); // the sheet and the pad never get so dark that reading is work
      if(dish.w>0.){ float r=length((p-dish.xy)*vec2(1.,1.12))/dish.z,far_=smoothstep(.7,4.2,r); vec3 pool=mix(vec3(1.32,1.20,1.02),c*vec3(.60,.56,.56),far_); c=mix(c,mix(pool,c*mix(vec3(1.05,1.03,1.),vec3(1.),far_),on),dish.w); } // it is the light of the lamp at every hour // the sheet and the pad never get darker by it
      c*=max(1.,mix(mix(.95,1.02,smoothstep(.75,.88,q.y)*smoothstep(.6,.72,q.x)),mix(.74,.93,smoothstep(.25,.75,q.x)),dish.w)/dot(c,vec3(.2126,.7152,.0722))); // an hour shows in its colour: never so dark that a small label is hard to read
      float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5; gl_FragColor=vec4(c*.5+n/255.,1.); }` })); mesh.frustumCulled = false; mesh.renderOrder = 9; mesh.visible = false;
  return {
    mesh, get hour() { return HOURS[to].name; }, get at() { return k; }, /** n: how many compactions this conversation has had. */ go(n, soon = false) { const next = ((n % HOURS.length) + HOURS.length) % HOURS.length; if (next === to) return; if (soon) { from = to = next; k = 1; } else { from = to; to = next; k = lean; } lean = 0; },
    lean(x) { lean = x; }, shine(on, x, y, r) { bright = on; u.dish.value.set(x, y, r, on); },
    update(dt, P) { if (k < 1) k = still ? Math.min(1, k + dt / 1.2) : Math.min(1, k + dt / SLOW); const a = HOURS[from], b = HOURS[k < 1 || !lean ? to : (to + 1) % HOURS.length], base = k < 1 ? a : HOURS[to], x = k < 1 ? k : lean, s = x * x * (3 - 2 * x), mix = (p, q) => p + (q - p) * s; ["near", "far"].forEach((n) => u[n].value.set(...base[n].map((v, i) => mix(v, b[n][i])))); u.fall.value = mix(base.fall, b.fall); u.size.value.set(P.PW, P.PH); u.paper.value.set(P.PAPER[0], P.PAPER[1], P.PAPER[2], P.PAD[3]); mesh.visible = bright > 0.002 || [...u.near.value.toArray(), ...u.far.value.toArray()].some((v) => Math.abs(v - 1) > 0.002); },
    dispose() { mesh.geometry.dispose(); mesh.material.dispose(); },
  };
}
