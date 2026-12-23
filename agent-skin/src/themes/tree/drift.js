// Small things in the air: falling leaves, petals, snow, pollen in the sun, sparks of light, water. One draw call.
import * as THREE from "three";
import { LIGHT, U } from "./light.js";
import { high } from "./land.js";
export const LEAF = 0, PETAL = 1, SNOW = 2, MOTE = 3, GLINT = 4;
const MOST = 1100;
export function createDrift(scene, still) {
  const plane = new THREE.PlaneGeometry(1, 1), geo = new THREE.InstancedBufferGeometry(); geo.index = plane.index; for (const k of ["position", "uv"]) geo.setAttribute(k, plane.attributes[k]); const at = new Float32Array(MOST * 4), more = new Float32Array(MOST * 4), ink = new Float32Array(MOST * 4), buf = [at, more, ink].map((a) => new THREE.InstancedBufferAttribute(a, 4).setUsage(THREE.DynamicDrawUsage)); ["aAt", "aMore", "aInk"].forEach((n, i) => geo.setAttribute(n, buf[i])); geo.instanceCount = 0;
  const mat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: `attribute vec4 aAt,aMore,aInk; varying vec2 vUv; varying vec4 vI; varying float vK; varying vec3 vP; void main(){ vUv=uv*2.-1.; vI=aInk; vK=aMore.x; float a=aMore.y,b=aMore.z; vec3 q=vec3(position.xy,0.)*aAt.w; q=vec3(q.x*cos(a)-q.y*sin(a),q.x*sin(a)+q.y*cos(a),0.); vec4 v; if(vK<1.5){ q=vec3(q.x,q.y*cos(b),q.y*sin(b)); q.x*=.35+.65*abs(cos(b*.7)); } vec3 p=aAt.xyz+q; vP=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: `${LIGHT} varying vec2 vUv; varying vec4 vI; varying float vK; varying vec3 vP; void main(){ float r=length(vUv),a; vec3 c=vI.rgb; if(vK<.5){ float t=atan(vUv.x,vUv.y); float w=.52+.16*cos(t*2.)+.09*cos(t*9.); a=smoothstep(w,w-.1,r); c*=uSunC*.55*(.4+.6*shade(vP,3.))+uSkyC*.6; c*=1.-.35*smoothstep(.06,.0,abs(vUv.x)); } else if(vK<1.5){ a=smoothstep(.75,.6,length(vUv*vec2(1.5,1.))); c*=uSunC*.35+uSkyC*.5; } else if(vK<2.5){ a=smoothstep(1.,.1,r); c*=uSkyC*.8+uSunC*.12; } else { a=exp(-r*r*5.)*(vK>3.5?1.:.8); c*=vK>3.5?2.2:1.; } a*=vI.a; if(a<.01) discard; gl_FragColor=vec4(mist(c,vP),a); }` });
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 3; scene.add(mesh); let list = [];
  const add = (o) => { if (list.length < MOST) list.push({ t: 0, life: 6, size: 0.12, vx: 0, vy: 0, vz: 0, spin: Math.random() * 6, tilt: Math.random() * 6, turn: (Math.random() - 0.5) * 3, r: 1, g: 1, b: 1, a: 1, seed: Math.random() * 60, ...o }); };
  return {
    add, get count() { return list.length; },
    leaf(p, color, o = {}) { const c = tmp.set(color); add({ kind: LEAF, x: p.x, y: p.y, z: p.z, r: c.r, g: c.g, b: c.b, vy: -0.7, life: 14, size: 0.15 + Math.random() * 0.07, ...o }); }, glint(p, color = "#ffe2a0", o = {}) { const c = tmp.set(color); add({ kind: GLINT, x: p.x, y: p.y, z: p.z, r: c.r, g: c.g, b: c.b, life: 0.8, size: 0.16, ...o }); }, petal(p, o = {}) { add({ kind: PETAL, x: p.x, y: p.y, z: p.z, r: 1, g: 0.86, b: 0.9, vy: -0.45, life: 16, size: 0.1, ...o }); },
    update(dt, { snow = 0, motes = 1 }) {
      const w = U.uWind.value * 0.5 + U.uGust.value * 3; if (!still || snow) { if (Math.random() < dt * 9 * motes) add({ kind: MOTE, x: -9 + Math.random() * 13, y: -0.3 + Math.random() * 5, z: 4 + Math.random() * 13, life: 7, size: 0.035 + Math.random() * 0.05, r: 1.6, g: 1.4, b: 0.9, vy: 0.03 }); for (let i = snow * 260 * dt; i > Math.random(); i--) add({ kind: SNOW, x: -14 + Math.random() * 19, y: 8 + Math.random() * 3, z: -3 + Math.random() * 21, life: 11, size: 0.05 + Math.random() * 0.06, vy: -1.1 - Math.random() * 0.5, r: 1, g: 1, b: 1.04 }); }
      let n = 0; list = list.filter((p) => (p.t += dt) < p.life); for (const p of list) {
        const floor = high(p.x, p.z) + 0.05, down = p.kind < 3 && p.y <= floor; if (!down) { const s = p.kind < 2 ? 0.55 : p.kind === SNOW ? 0.3 : p.kind === MOTE ? 0.16 : 0; p.x += (p.vx + (p.kind < 4 ? w : 0) + Math.sin(p.t * 1.7 + p.seed) * s) * dt; p.y += (p.vy + Math.cos(p.t * 2.1 + p.seed) * s * 0.5) * dt; p.z += (p.vz + Math.cos(p.t * 1.3 + p.seed) * s * 0.6) * dt; if (p.g0) p.vy -= p.g0 * dt; p.spin += p.turn * dt; p.tilt += p.turn * 1.4 * dt; } else { p.y = floor; p.tilt = 1.35; if (!p.lay) { p.lay = true; p.life = Math.min(p.life, p.t + 3.5); } }
        const fade = Math.min(1, p.t * 4, (p.life - p.t) * (p.kind === GLINT ? 2 : 1)); at.set([p.x, p.y, p.z, p.size * (p.kind === GLINT ? 0.5 + fade : 1)], n * 4); more.set([p.kind, p.spin, p.tilt, 0], n * 4); ink.set([p.r, p.g, p.b, p.a * fade * (p.kind === MOTE ? 0.5 + 0.5 * Math.sin(p.t * 2 + p.seed) : 1)], n * 4); n++;
      }
      geo.instanceCount = n; for (const b of buf) { b.clearUpdateRanges(); b.addUpdateRange(0, n * 4); b.needsUpdate = true; }
    },
    clear() { list = []; }, dispose() { geo.dispose(); plane.dispose(); mat.dispose(); },
  };
}
const tmp = new THREE.Color();
