// Machines and lights that stand for something in the agent: drones, beacons, companions, the route.
import * as THREE from "three";
import { vessel } from "./fleet.js";
import { beam } from "./open.js";
import { groundAt } from "./rock.js";
import { DRONES, HEAD, W } from "./water.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), UP = V(0, 1, 0);
export const HALO = { route: 0, beacon: 28, vent: 36, drone: 40, ship: 56, egg: 68, count: 96 }; // who owns which soft lights

/** Soft round lights, one draw call. set(i, position, size, r, g, b) */
export function buildHalos(scene) {
  const n = HALO.count, g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n;
  const at = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), color = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); at.setUsage(THREE.DynamicDrawUsage); color.setUsage(THREE.DynamicDrawUsage); g.setAttribute("aAt", at); g.setAttribute("aColor", color);
  const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: W, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, vertexShader: `attribute vec4 aAt; attribute vec3 aColor; varying vec2 vQ; varying vec3 vC; ${HEAD} void main(){ vQ=position.xy; vec4 v=viewMatrix*vec4(aAt.xyz,1.); float d=length(v.xyz); vC=aColor*exp(-uExt*d*.55); v.xyz*=1.-min(.5,aAt.w*.25/d); v.xy+=position.xy*aAt.w*(1.+d*.012); gl_Position=aAt.w<=0.?vec4(2.,2.,2.,1.):projectionMatrix*v; }`,
    fragmentShader: "varying vec2 vQ; varying vec3 vC; void main(){ float r=length(vQ); if(r>1.) discard; float k=1.-r; gl_FragColor=vec4(vC*(k*k*k*.35+.9*exp(-r*r*90.)+.10*exp(-r*r*9.)),1.); }" })); o.frustumCulled = false; o.renderOrder = 7; scene.add(o);
  return { set(i, p, size, r, g2, b) { at.setXYZW(i, p.x, p.y, p.z, size); color.setXYZ(i, r, g2, b); }, off(i) { at.setW(i, 0); }, flush() { at.needsUpdate = color.needsUpdate = true; } };
}

export function buildActors(scene, rock, halos) {
  const bottom = rock.bottom, wreckAt = (x, y, z) => bottom.localToWorld(V(x, y, z)); let time = 0;

  // ---------------------------------------------------------------- drones
  const HOME = V(0.5, -0.25, -1.9), STATION = [V(8, 0.6, -21), V(15, 3.4, -27), V(1, -0.4, -23), V(20, 5.6, -31), V(11, 5.2, -33), V(-5, 0.4, -26), V(19, 0.6, -24), V(5, 3.0, -36)], TARGET = [[9, -4, -46], [24, 2, -52], [-2, -5, -50], [31, 6, -49], [20, 3, -56], [-9, -4, -40], [28, -1, -46], [10, -2, -56]], drones = new Set();
  const slots = Array.from({ length: DRONES }, (_, i) => { const g = new THREE.Group(), m = vessel("drone"); g.add(m.object); g.scale.setScalar(1.6); g.visible = false; const b = beam({ length: 9, spread: 0.34 }); b.position.set(0, 0.16, -0.33); g.add(b); scene.add(g); return { g, m, b, i, used: false }; });
  const drone = (name) => {
    const s = slots.find((q) => !q.used); if (!s) return { name, object: new THREE.Group(), lamp: { intensity: 0 }, anchor: () => HOME.clone(), remove() {} }; // more than eight: known, but not seen
    s.used = true; const ph = Math.random() * 9, side = s.i % 2 ? 1 : -1, d = { name, object: s.g, s, lamp: { intensity: 1 }, age: 0, home: 0, on: 0, v: V(0, 0, 0), aim: V(side * 0.4, -0.2, -1), way: V(), look: V(), anchor: () => s.g.position.clone().add(V(0, 0.75, 0)), blink() { d.on = 2.6; }, remove() { d.home ||= 0.001; } };
    s.g.position.copy(HOME).setX(side * 0.5); s.g.visible = true; d.ph = ph; drones.add(d); return d;
  };
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), O = V(0, 0, 0);
  const flyDrones = (dt, sea) => {
    for (const d of drones) {
      d.age += dt; const { g, i, b, m } = d.s, p = g.position, st = STATION[i], t = time * 0.23 + d.ph, sweep = Math.sin(t * 1.7);
      if (d.home) { d.home += dt; d.way.copy(HOME).setX((i % 2 ? 1 : -1) * (0.6 + 0.45 * (i >> 1))); if (p.distanceTo(d.way) < 0.9 || d.home > 14) { g.visible = false; d.s.used = false; drones.delete(d); W.uDroneP.value[i].w = 0; halos.off(HALO.drone + i * 2); halos.off(HALO.drone + i * 2 + 1); continue; } }
      else d.way.set(st.x + Math.sin(t) * 2.6, Math.min(st.y, sea - 3) + Math.sin(t * 1.37 + 1) * 0.8, st.z + Math.cos(t * 0.8) * 2.4);
      const dist = d.way.distanceTo(p), top = Math.min(7.5, 0.5 + dist * 0.65); d.look.subVectors(d.way, p).normalize().multiplyScalar(top); d.v.lerp(d.look, 1 - Math.exp(-1.5 * dt)); p.addScaledVector(d.v, dt);
      const far = Math.min(1, dist / 7); d.look.copy(d.v).normalize(); if (!d.home) { const q = TARGET[i], w = W.uDeep.value > 0.8 ? wreckAt(q[0] + sweep * 4, q[1] + Math.cos(t * 2.1) * 1.2, q[2]) : V(p.x + sweep * 9 + 4, p.y - 3, p.z - 14); w.sub(p).normalize(); d.look.lerp(w, 1 - far * 0.85).normalize(); } d.aim.lerp(d.look, 1 - Math.exp(-1.6 * dt)).normalize();
      M.lookAt(O, d.aim, UP); Q.setFromRotationMatrix(M); E.set(Math.sin(time * 1.1 + d.ph) * 0.03, 0, -THREE.MathUtils.clamp(d.v.x * 0.05, -0.3, 0.3)); Q.multiply(new THREE.Quaternion().setFromEuler(E)); g.quaternion.copy(Q);
      d.on = damp(d.on, d.lamp.intensity * (d.age > 0.7 ? 1 : 0) * (d.home ? 0.12 : 1), 3, dt); const flick = 1; b.power.value = d.on * 0.20 * flick; m.u.uLampOn.value = d.on; m.spin.forEach((q, k) => { q.rotation.z += dt * (k % 2 ? -1 : 1) * (6 + d.v.length() * 5); }); g.updateMatrixWorld(true); const tip = g.localToWorld(V(0, 0.16, -0.4)); W.uDroneP.value[i].set(tip.x, tip.y, tip.z, d.on * 1.5); W.uDroneD.value[i].copy(d.aim);
      const face = Math.min(1, p.distanceTo(HOME) / 12) * Math.max(0, d.aim.dot(V(0, 1.2, 0).sub(p).normalize())); for (const k of [0, 1]) halos.set(HALO.drone + i * 2 + k, g.localToWorld(V(k ? 0.25 : -0.25, 0.16, -0.36)), 0.45 + face * 0.9, 1.6 * d.on * (0.35 + face * 2), 1.0 * d.on * (0.35 + face * 2), 0.48 * d.on * (0.35 + face * 2));
    }
  };

  // ---------------------------------------------------------------- beacons on the seabed
  const BSPOT = [[7.5, -22.5], [13.5, -25], [-1.5, -21.5], [17.5, -21.5]], beacons = new Map(), post = [];
  for (const [x, z] of BSPOT) { const g = new THREE.Group(), m = vessel("beacon"); m.object.scale.setScalar(1.9); m.object.position.y = 2.1; g.add(m.object); g.position.set(x, groundAt(x, z), z); g.visible = false; bottom.add(g); post.push({ g, m, id: null, on: 0, end: 0, ok: true }); }
  const beacon = (id) => { const b = post.find((q) => q.id === null) ?? post[0]; Object.assign(b, { id, on: 0.001, end: 0, ok: true, at: time }); b.g.visible = true; const h = { pulse() { if (!b.end) b.at = time; }, anchor: () => b.g.localToWorld(V(0, 3.2, 0)), remove(ok = true) { if (b.id === id && !b.end) { b.end = 0.001; b.ok = ok; } beacons.delete(id); } }; beacons.set(id, h); return h; };
  const pulse = (dt) => post.forEach((b, i) => {
    const slot = 4 + i, gl = W.uGlowP.value[slot]; if (b.id === null) { gl.w = 0; halos.off(HALO.beacon + i); return; } b.on = Math.min(1, b.on + dt * 1.5); if (b.end) b.end += dt; const t = b.end ? b.end * 2.4 : (time - b.at) * 0.55, beat = Math.exp(-(t % 1) * 3.6) * (b.end ? Math.max(0, 1 - b.end / 2.6) : 1) * b.on, c = b.end ? (b.ok ? [0.35, 1, 0.55] : [1, 0.10, 0.05]) : [0.25, 0.85, 1.0];
    b.m.object.rotation.set(Math.sin(time * 0.8 + i) * 0.05, 0, Math.cos(time * 0.6 + i) * 0.06); b.m.u.uLampTint.value.setRGB(...c); b.m.u.uLampOn.value = 0.1 + beat * 1.2; const p = b.g.localToWorld(V(0, 2.62, 0)); gl.set(p.x, p.y + 0.3, p.z, beat * 2.4); W.uGlowC.value[slot].setRGB(...c); halos.set(HALO.beacon + i, p, 0.5 + beat * 1.3, c[0] * (0.3 + beat * 2.4), c[1] * (0.3 + beat * 2.4), c[2] * (0.3 + beat * 2.4)); if (b.end > 2.6) { b.id = null; b.g.visible = false; }
  });

  // ---------------------------------------------------------------- companion submarines
  const BERTH = [[V(14, 11.5, -56), -1.22], [V(22, 24, -86), -1.85], [V(0, 29, -116), 1.25]], berths = BERTH.map(([at, yaw], i) => { const g = new THREE.Group(), m = vessel(i ? "companion_far" : "companion"); g.add(m.object); g.visible = false; const hit = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8).scale(5, 5.5, 20), new THREE.MeshBasicMaterial({ visible: false })); g.add(hit); const lamps = [1, -1].map((s) => { const b = beam({ length: 26, spread: 0.2, color: [1, 0.86, 0.66] }); b.position.set(s * 1.23, -1.1, -19); b.rotation.x = -0.10; g.add(b); return b; }); scene.add(g); return { at, yaw, i, g, m, hit, lamps, used: false }; });
  const companion = () => { const s = berths.find((q) => !q.used); if (!s) return null; const c = { s, in: 0, out: 0, want: 0.35, on: 0 }; s.used = true; s.c = c; s.g.visible = true; return { object: s.g, hit: s.hit, anchor: () => s.g.position.clone().add(V(0, 9, 0)), lamp(v) { c.want = v; }, remove() { c.out ||= 0.001; } }; };
  const cruise = (dt, sea, aside) => { // aside: they make room, for the whale alone
    for (const s of berths) { const c = s.c; if (!c) continue; c.in = aside ? Math.max(0, c.in - dt / 6) : Math.min(1, c.in + dt / 9); if (c.out) c.out += dt; const e = 1 - (1 - c.in) ** 3, t = time * 0.05 + s.i * 2; const f = V(-Math.sin(s.yaw), 0, -Math.cos(s.yaw)).negate(); /* forward */ const back = (1 - e) * -46 + c.out * c.out * 1.5; s.g.position.copy(s.at).add(V(Math.sin(t) * 2.2, Math.sin(t * 2.3) * 0.5, Math.cos(t * 1.3) * 1.2)).addScaledVector(f, back); s.g.position.y = Math.min(s.g.position.y, sea - 9 - s.i * 2); s.g.rotation.set(0.02 * Math.sin(t * 3), s.yaw + Math.PI + 0.05 * Math.sin(t), 0.03 * Math.sin(t * 2.1));
      c.on = damp(c.on, c.want, 5, dt); s.m.u.uLampOn.value = c.on; for (const q of s.m.spin) q.rotation.z += dt * 1.6; for (const b of s.lamps) b.power.value = c.on * 0.20; s.g.updateMatrixWorld(true); [1, -1].forEach((k, j) => halos.set(HALO.ship + s.i * 2 + j, s.g.localToWorld(V(k * 1.23, -1.1, -19.1)), 1.4 + c.on * 1.3, 1.5 * c.on, 1.35 * c.on, 1.1 * c.on)); if (c.out > 9) { s.g.visible = false; s.used = false; s.c = null; halos.off(HALO.ship + s.i * 2); halos.off(HALO.ship + s.i * 2 + 1); } } };

  // ---------------------------------------------------------------- the route of a plan
  let steps = 0, done = 0, shown = 0; const route = (n = 0, d = 0) => { steps = Math.min(n, 28); done = d; if (!n) shown = 0; };
  const lights = (dt) => { shown = steps ? Math.min(steps, shown + dt * 9) : 0; if (!steps && !lights.was) return; lights.was = steps; const a = V(-2.2, -0.2, -7), z = W.uDeep.value > 0.75 ? wreckAt(12, -1, -49) : V(9, -11, -44), m = V(-1, Math.min(a.y, z.y) - 1.2, -24), m2 = V(5, z.y + 2.5, -34), c = new THREE.CubicBezierCurve3(a, m, m2, z); for (let i = 0; i < 28; i++) { if (i >= shown) { halos.off(i); continue; } const k = steps < 2 ? 1 : i / (steps - 1), p = c.getPoint(k), past = i < done, now = i === done, b = now ? 1.1 + 0.7 * Math.sin(time * 3.4) : past ? 0.5 : 0.75 + 0.15 * Math.sin(time * 1.6 - i * 0.8); halos.set(i, p, (0.30 + k * 0.75) * (now ? 1.4 : 1), ...(past ? [1.5 * b, 0.85 * b, 0.32 * b] : [0.35 * b, 1.25 * b, 1.15 * b])); } };
  return { drone, beacon, companion, route, drones, update(dt, sea, aside = false) { time += dt; flyDrones(dt, sea); pulse(dt); cruise(dt, sea, aside); lights(dt); } };
}
