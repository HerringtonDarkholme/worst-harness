// Rays: broad wings that beat slowly. A few of them pass in a loose line, or one giant far away, no more than an outline in the haze.
//   rays.pass({ from, by, to, many, size, seconds })   three points of the way; false while others are still passing
import * as THREE from "three";
import { weave } from "../../../engine/weave.js";
import { wet } from "./water.js";

const MOST = 7, GAP = 0.10, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
// Looks along -z, a wing is 1 long. uv: x along the wing from the middle, y 0 on top and 1 below
const shape = () => {
  const p = [], uv = [], ix = [], A = 22, B = 9, put = (x, y, z, u, v) => { p.push(x, y, z); uv.push(u, v); return p.length / 3 - 1; };
  for (const v of [0, 1]) for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) {
    const x = (i / A) * 2 - 1, a = Math.abs(x), head = -0.40 + 0.62 * a ** 1.35 - 0.05 * Math.exp(-((a - 0.13) ** 2) * 260), back = 0.40 - 0.10 * a - 0.22 * Math.sin(a * 3.1) * (1 - a), thick = 0.115 * (1 - a) ** 1.7 * Math.sin(Math.PI * Math.min(1, (j / B) * 0.96 + 0.04)) ** 0.7 + 0.006;
    const k = put(x, (v ? -0.55 : 1) * thick, head + (back - head) * (j / B), a, v), q = k - B - 1; if (i && j) ix.push(...(v ? [k, k - 1, q - 1, k, q - 1, q] : [k, q - 1, k - 1, k, q, q - 1]));
  }
  for (const s of [-1, 1]) { const a = put(s * 0.10, 0.02, -0.40, 0, 0), b = put(s * 0.17, 0.02, -0.38, 0, 0), c = put(s * 0.13, -0.02, -0.60, 0, 0), d = put(s * 0.10, -0.03, -0.58, 0, 0); ix.push(a, b, c, a, c, d); } // the two lobes at the mouth
  for (let j = 0; j < 8; j++) { const w = 0.012 * (1 - j / 8) + 0.002, z = 0.36 + j * 0.12, k = put(-w, 0.01, z, 0, 0); put(w, 0.01, z, 0, 0); if (j) ix.push(k - 2, k, k - 1, k - 1, k, k + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); return g;
};
const PLACE = `float w=clamp(uGo-aOff.x*${GAP.toFixed(2)},-.02,1.02),e=1.-w; vec3 c=uWay[0]*e*e+uWay[1]*2.*e*w+uWay[2]*w*w,f=normalize((uWay[1]-uWay[0])*e+(uWay[2]-uWay[1])*w),sd=normalize(cross(f,vec3(0.,1.,0.))); float T=uTime*uBeatK*(.95+.12*aOff.w)+aOff.w*9.,glide=.45+.55*smoothstep(-.3,.6,sin(uTime*.19+aOff.w*7.)),lean=-clamp(f.x*3.,-1.,1.)*(.62+.10*aOff.w)+.20*sin(uTime*.21+aOff.w*5.); /* leaning over, so that the window sees a wing and the pale side */ vec3 up=normalize(cross(sd,f)+sd*lean); sd=normalize(cross(f,up)); up=cross(sd,f);
  vec3 b=p,m=n; float a=abs(b.x),flap=sin(T-a*1.25-b.z*.5)*.42*glide; m.x-=sign(b.x)*flap*1.55*pow(a,.55)*n.y; b.y+=flap*pow(a,1.55)-.05*a; b.x*=1.-.10*abs(flap)*a; b.x+=step(.42,b.z)*step(a,.05)*sin(uTime*.7-b.z*3.+aOff.w*4.)*.10*(b.z-.42); vS=smoothstep(-.02,.06,w)*smoothstep(1.02,.90,w); vB=p;
  q=vec4(c+sd*aOff.y*uBig*1.9+vec3(0.,1.,0.)*(aOff.z*uBig*1.1+.25*sin(T-1.4))+(sd*b.x+up*b.y-f*b.z)*uBig*(.8+.4*aOff.w),1.); m=normalize(m); n=sd*m.x+up*m.y-f*m.z; R=mat3(1.); s=vec3(1.);`;
const SKIN = `float a=abs(vB.x),belly=step(.5,vUv.y),spot=texture2D(tNoise,vB.xz*.9+.3).r,fine=texture2D(tNoise,vB.xz*3.1).a; alb=mix(vec3(.045,.060,.085)*(.7+.7*spot),vec3(.55,.58,.56)*(1.-.75*smoothstep(.55,.95,a)),belly); alb=mix(alb,vec3(.42,.46,.48),(1.-belly)*smoothstep(.10,.02,abs(vB.z+.20+a*.55))*smoothstep(.02,.12,a)*smoothstep(.46,.25,a)*.75); alb*=.85+.3*fine; sky=mix(.95,.22,belly); occ=.85; spec=.20; gloss=16.; wrap=.35;
  emi=vec3(.04,.55,.75)*uBio*(smoothstep(.03,.0,abs(vB.z-(.33-.12*a)))*smoothstep(.35,.15,abs(fract(a*13.)-.5))*.55+(1.-belly)*smoothstep(.60,.70,fine)*smoothstep(.35,.1,a)*.20);`;

export function buildRays(scene) {
  const u = { uWay: { value: [V(), V(), V()] }, uGo: { value: 0 }, uBig: { value: 1 }, uBeatK: { value: 1 } }, g = shape(), off = new Float32Array(MOST * 4), d = weave.dice("rays"); for (let i = 0; i < MOST; i++) off.set([i, d.of(-1, 1), d.of(-1, 1), d()], i * 4); g.setAttribute("aOff", new THREE.InstancedBufferAttribute(off, 4));
  const o = new THREE.InstancedMesh(g, wet({ uv: true, side: THREE.DoubleSide, uniforms: u, head: "attribute vec4 aOff; uniform vec3 uWay[3]; uniform float uGo,uBig,uBeatK; varying vec3 vB; varying float vS;", place: PLACE, fhead: "varying vec3 vB; varying float vS;", frag: SKIN, post: "gl_FragColor.rgb=mix(haze(normalize(vP-cameraPosition)),gl_FragColor.rgb,vS);" }), MOST), I = new THREE.Matrix4(); for (let i = 0; i < MOST; i++) o.setMatrixAt(i, I); o.frustumCulled = false; o.visible = false; scene.add(o); let left = 0, speed = 0;
  return {
    get busy() { return o.visible; },
    pass({ from, by, to, many = 3, size = 1.6, seconds = 22 }) { if (o.visible) return false; [from, by, to].forEach((p, i) => u.uWay.value[i].set(...p)); o.count = Math.min(MOST, many); u.uBig.value = size; u.uBeatK.value = 1.9 / Math.sqrt(size); u.uGo.value = 0; left = 1 + GAP * (o.count - 1); speed = 1 / seconds; o.visible = true; return true; },
    update(dt, away) { if (!o.visible) return; u.uGo.value += dt * speed * (away ? 3 : 1); o.visible = u.uGo.value < left; }, // away: make way for something greater
  };
}
