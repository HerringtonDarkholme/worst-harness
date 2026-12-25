// Shoals. The GPU moves every fish; what a shoal is stands in three vectors, so a new one costs nothing. Each storey has room for three, the seabed
// too, and one place is kept for a guest that the passages call (see passages.js).
//   shoals.settle(k, y, v, d, back)           new shoals for slot k: its height in the world, its depth 0..1, the dice, the side where the rock stands back
//   shoals.call({...}) / shoals.send(share)   the guest: where and how, and how much of it is there
import * as THREE from "three";
import { weave } from "../../../engine/weave.js";
import { fishShape } from "./plants.js";
import { wet } from "./water.js";

const HOMES = 7, ROOM = [130, 95, 12], GUEST = HOMES * ROOM.length, MANY = 220, TAU = 6.2832; // 7: six storeys and the seabed
// Who swims at which depth: colour (see SKIN), length, and how they keep together: 0 a cloud, 1 a ribbon, 2 a ball
const KINDS = {
  silver: { hue: 0.4, length: [0.30, 0.50], forms: [0, 0, 1], weight: () => 1 }, yellow: { hue: 0.9, length: [0.32, 0.46], forms: [0, 0, 1], weight: (v) => 1.3 - 3 * v }, rose: { hue: 0.66, length: [0.24, 0.34], forms: [0, 0, 2], weight: (v) => 1.1 - 2.6 * v },
  blue: { hue: 0.1, length: [0.36, 0.60], forms: [0, 1, 1], weight: (v) => 1.0 - 1.4 * Math.abs(v - 0.25) }, lamps: { hue: 0.5, length: [0.24, 0.42], forms: [0, 1, 2], weight: (v) => 3 * v - 0.7 },
};
const PLACE = `int i=int(aShoal+.5); vec4 A=uHome[i],L=uLoop[i],K=uForm[i],O=aOff; float C=K.x*(1.-.38*uGather)*(1.+.7*uFlee),ph=L.w; vec3 c,f,side,upv,o=O.xyz*C;
  if(K.z<1.5){ bool line=K.z>.5; if(line) o*=vec3(3.4,.34,.34); float w=uTime*L.z+ph+o.x/L.x*(line?1.:.55); c=vec3(cos(w)*L.x,sin(w*2.+ph)*1.1,sin(w)*L.y); f=normalize(vec3(-sin(w)*L.x,cos(w*2.+ph)*2.2,cos(w)*L.y)*sign(L.z)); side=normalize(cross(vec3(0.,1.,0.),f)); upv=cross(f,side); float br=1.+.22*sin(uTime*.21+ph*3.);
    c+=side*(o.z*br+.35*sin(uTime*.6+O.w*30.)+(line?sin(o.x*.9+uTime*.4)*.35:0.))+vec3(0.,o.y*br+.25*sin(uTime*.5+O.w*50.),0.)+(line?vec3(0.):f*o.x*.45); }
  else { vec3 e=normalize(O.xyz+vec3(.001)); float a=uTime*(1.0+.35*O.w)*sign(L.z)+O.w*6.28,r=C*(.62+.42*O.w)*(1.+.16*sin(uTime*.8+e.y*3.+ph)),h=e.y*.85,k=sqrt(1.-h*h); c=vec3(cos(a)*k,h,sin(a)*k)*r+vec3(cos(uTime*L.z+ph)*L.x,sin(uTime*.23+ph)*.8,sin(uTime*L.z+ph)*L.y); f=normalize(vec3(-sin(a),.22*sin(uTime*.9+O.w*20.),cos(a))*sign(L.z)); } // a ball that turns on itself
  c.z-=uFlee*20.*(.6+.8*O.w); f=normalize(f+normalize(cross(vec3(0.,1.,0.),f))*.16*sin(uTime*.9+O.w*60.)); side=normalize(cross(vec3(0.,1.,0.),f)); upv=cross(f,side);
  float there=smoothstep(0.,.10,K.y*(.80+.20*uCrew)*1.1-O.w); vec3 b=p; float beat=uTime*(7.+4.*O.w)+O.w*40.; b.z+=sin(beat-b.x*5.)*.055*smoothstep(-.35,.5,b.x); q=modelMatrix*vec4(A.xyz+c+(-f*b.x+upv*b.y+side*b.z)*A.w*(1.08+.73*fract(O.w*7.3))*there,1.); n=-f*n.x+upv*n.y+side*n.z; R=mat3(1.); s=vec3(1.); vK=O.w; vB=p; vHue=K.w;`;
const SKIN = `float y=vB.y/.09; alb=mix(vec3(.42,.46,.46),vec3(.06,.10,.11),smoothstep(-.1,.75,y)); alb*=.8+.4*vK; alb=mix(alb,vec3(.02),smoothstep(.016,.010,distance(vB.xy,vec2(-.40,.018)))); alb*=.9; sky=.55+.45*smoothstep(-.8,.6,y); gloss=14.; spec=.55; wrap=.3; float dotp=smoothstep(.35,.1,abs(fract(vB.x*11.)-.5))*smoothstep(.016,.006,abs(vB.y+.045)); emi=vec3(.05,.5,.6)*dotp*uBio*(vHue>.45&&vHue<.55?1.7:.7);
  if(vHue>.72) alb=mix(alb,vec3(.62,.60,.06),.85*smoothstep(1.1,-.2,y)); else if(vHue>.6) alb=mix(alb,vec3(.70,.24,.18),.75*smoothstep(1.2,.0,y)); else if(vHue<.2) alb=mix(alb,vec3(.05,.24,.62),.8*smoothstep(-.6,.5,y)); alb*=1.35;`;

export function buildShoals(world) {
  const N = GUEST + 1, list = () => Array.from({ length: N }, () => new THREE.Vector4()), u = { uHome: { value: list() }, uLoop: { value: list() }, uForm: { value: list() } }, home = u.uHome.value, loop = u.uLoop.value, form = u.uForm.value, dd = weave.dice("fish"), bell = () => dd() + dd() + dd() + dd() - 2, total = HOMES * ROOM.reduce((a, b) => a + b) + MANY, g = fishShape(), who = new Float32Array(total), off = new Float32Array(total * 4);
  for (let k = 0, i = 0; k < N; k++) { const n = k === GUEST ? MANY : ROOM[k % ROOM.length]; loop[k].set(1, 1, 0.1, 0); for (let j = 0; j < n; j++, i++) { who[i] = k; off.set([bell() * 0.62, bell() * 0.34, bell() * 0.62, (j + dd()) / n], i * 4); } }
  g.setAttribute("aShoal", new THREE.InstancedBufferAttribute(who, 1)); g.setAttribute("aOff", new THREE.InstancedBufferAttribute(off, 4));
  const mesh = new THREE.InstancedMesh(g, wet({ uv: true, side: THREE.DoubleSide, uniforms: u, head: `attribute vec4 aOff; attribute float aShoal; varying float vK,vHue; varying vec3 vB; uniform vec4 uHome[${N}],uLoop[${N}],uForm[${N}]; uniform float uGather,uFlee,uCrew;`, place: PLACE, fhead: "varying float vK,vHue; varying vec3 vB;", frag: SKIN }), total), I = new THREE.Matrix4(); for (let k = 0; k < total; k++) mesh.setMatrixAt(k, I); mesh.frustumCulled = false; world.add(mesh);
  const set = (k, { x, y, z, length, wide, deep, round, way = 1, phase = 0, cloud, share, shape = 0, hue }) => { home[k].set(x, y, z, length); loop[k].set(wide, deep, (way * TAU) / round, phase); form[k].set(cloud, share, shape, hue); };
  const kindAt = (v, d) => { const all = Object.values(KINDS).map((n) => [n, Math.max(0, n.weight(v))]); let r = d() * all.reduce((s, [, w]) => s + w, 0); return all.find(([, w]) => (r -= w) <= 0)?.[0] ?? KINDS.silver; };
  return {
    mesh, call(o) { set(GUEST, o); }, send(share) { form[GUEST].y = share; },
    settle(k, y, v, d, back) {
      const first = d.odds(0.5) ? 1 : -1;
      for (let j = 0; j < 3; j++) {
        const at = k * ROOM.length + j, large = j === 2, side = back && j === 0 ? back : j % 2 ? -first : first, kind = kindAt(v, d), shape = large ? 0 : d.pick(kind.forms); if (!d.odds([0.95, 0.90 - 0.45 * v, 0.45][j])) { form[at].y = 0; continue; }
        set(at, { x: side * (shape === 2 ? d.of(14, 21) : d.of(9, 24)), y: k === HOMES - 1 ? d.of(1, 13) : y + d.of(-11, 11), z: -d.of(23, 42), length: large ? d.of(1.0, 1.5) : d.of(...kind.length), wide: shape === 2 ? d.of(1.5, 4) : d.of(8, large ? 20 : 14), deep: shape === 2 ? 1.5 : d.of(5, 9), round: d.of(75, 140), way: d.odds(0.5) ? 1 : -1, phase: d.of(0, TAU), cloud: large ? 5 : shape === 2 ? d.of(2.2, 3.4) : d.of(2.2, 4.8), share: d.of(large ? 0.4 : 0.55, 1), shape, hue: large ? 0.4 : kind.hue });
      }
    },
  };
}
