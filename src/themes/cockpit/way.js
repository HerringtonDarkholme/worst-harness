// Our way ahead, as only the screen in the dash shows it: a blue band on the road to the next chevron, one chevron for each task that is still to do. Done ones pass behind us.
// It lies in the real road scene on a layer that the windscreen and the mirror do not see. So does our own car.
//   const way = createWay(out);   way.update(dt, { tasks, busy, waiting, me })   way.sign -> { x, z } of the nearest chevron, or null
import * as THREE from "three";
import { surface } from "./world/light.js";

export const OURS = 1; // the layer
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), FIRST = 15, STEP = 9, MOST = 5;

export function createWay({ scene, rig }) {
  const only = (m) => { m.layers.set(OURS); m.frustumCulled = false; scene.add(m); return m; };
  const u = { uA: { value: 0 }, uB: { value: 0 }, uEnd: { value: 20 }, uK: { value: 0 }, uStop: { value: 0 } }, strip = new THREE.PlaneGeometry(1, 1, 1, 60).translate(0, 0.5, 0);
  const band = only(new THREE.Mesh(strip, surface(rig, { uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vert: `uniform float uA,uB,uEnd; varying vec2 vQ; void main(){ float z=-2.7-position.y*(uEnd-2.7); vQ=vec2(position.x*2.,-z); place(vec3(mix(uA,uB,smoothstep(-3.,-20.,z))+position.x*1.7,.035,z),vec3(0.,1.,0.)); }`,
    frag: `varying vec2 vQ; uniform float uEnd,uK,uStop; void main(){ float left=uEnd-vQ.y, edge=1.-smoothstep(.55,1.,abs(vQ.x)), rim=smoothstep(.5,.78,abs(vQ.x))*(1.-smoothstep(.8,1.,abs(vQ.x))); float red=uStop*smoothstep(4.2,.6,left); vec3 c=mix(vec3(.07,.34,1.),vec3(1.,.09,.04),red); float line=uStop*smoothstep(1.1,.5,left)*(1.-smoothstep(.0,.35,.35-left)); float a=(edge*.62+rim*.4)*smoothstep(2.7,4.4,vQ.y)*mix(smoothstep(0.,5.,left)*.75+.25,1.,uStop)*smoothstep(0.,.25,left); gl_FragColor=vec4(c*(1.25+line*1.6),clamp(a+line*.5*edge,0.,1.)*uK); }` })));
  const bar = only(new THREE.Mesh(new THREE.PlaneGeometry(3.3, 0.5).rotateX(-Math.PI / 2), surface(rig, { uniforms: { uK: { value: 0 } }, transparent: true, depthWrite: false, vert: `varying vec2 vQ; void main(){ vQ=uv*2.-1.; place(position,normal); }`, frag: `varying vec2 vQ; uniform float uK; void main(){ float a=(1.-smoothstep(.55,1.,abs(vQ.x)))*(1.-smoothstep(.2,1.,abs(vQ.y))); gl_FragColor=vec4(vec3(1.,.13,.06)*1.7,a*uK); }` })));
  const plane = new THREE.PlaneGeometry(2.9, 3.6).rotateX(-Math.PI / 2), posts = Array.from({ length: MOST + 1 }, () => { const uK = { value: 0 }, m = only(new THREE.Mesh(plane, surface(rig, { uniforms: { uK }, transparent: true, depthWrite: false, vert: `varying vec2 vQ; void main(){ vQ=uv*vec2(2.9,3.6)-vec2(1.45,1.8); place(position,normal); }`, frag: `varying vec2 vQ; uniform float uK; void main(){ float y=vQ.y-.95+abs(vQ.x)*1.35, e=.06; float a=smoothstep(.46+e,.46-e,abs(y))*smoothstep(1.4,1.28,abs(vQ.x)); gl_FragColor=vec4(vec3(.30,.62,1.)*2.6,a*uK); }` }))); m.visible = false; return { m, uK, task: null, d: 0 }; });
  let end = 26, stop = 0, k = 0, first = null;
  return {
    get sign() { return first; },
    update(dt, { tasks, busy, waiting, me, still = false }) {
      const quick = still ? 1e3 : 1, left = tasks.map((t, i) => (t.done ? -1 : i)).filter((i) => i >= 0);
      for (const p of posts) if (p.task !== null && p.task >= tasks.length) { p.task = null; p.m.visible = false; }
      left.slice(0, MOST).forEach((i, n) => { let p = posts.find((q) => q.task === i); if (!p) { p = posts.find((q) => q.task === null); if (!p) return; Object.assign(p, { task: i, d: FIRST + STEP * (n + 1.5) }); p.uK.value = 0; } p.to = FIRST + STEP * n; p.k = busy || waiting ? (n ? 0.5 : 1) : 0.34; });
      first = null; const x = me.toX ?? me.x;
      for (const p of posts) { if (p.task === null) continue; const open = left.indexOf(p.task); if (open < 0) { p.to = -16; p.k = 0.8; } else if (open >= MOST) p.k = 0; p.d = damp(p.d, p.to, 1.5 * quick, dt); p.uK.value = damp(p.uK.value, waiting && open > 0 ? 0.22 : p.k, 3 * quick, dt); p.m.visible = p.d > -13; p.m.position.set(THREE.MathUtils.lerp(me.x, x, THREE.MathUtils.smoothstep(p.d, 3, 20)), 0.04, -p.d); if (!p.m.visible) p.task = null; if (open === 0) first = { x: p.m.position.x, z: -p.d, task: p.task }; }
      end = damp(end, waiting ? 9.5 : first ? Math.max(5, -first.z - 1.3) : 30, 2.2 * quick, dt); stop = damp(stop, waiting ? 1 : 0, 3 * quick, dt); k = damp(k, waiting || busy ? 1 : left.length ? 0.4 : 0, 2 * quick, dt);
      Object.assign(u.uA, { value: me.x }); u.uB.value = x; u.uEnd.value = end; u.uK.value = k; u.uStop.value = stop; band.visible = k > 0.01; bar.visible = stop > 0.02; bar.material.uniforms.uK.value = stop; bar.position.set(THREE.MathUtils.lerp(me.x, x, 0.3), 0.045, -end + 0.1);
    },
  };
}
