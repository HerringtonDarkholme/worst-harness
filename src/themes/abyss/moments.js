// The small events: work that is sent up, an old wreck that is remembered, lamps that brown out, ballast that shifts, a valve that slams.
//   ship(kind)   commit: a buoy goes up on its line. push: the buoys blink and go. pr: lights answer from above
//   memory()     the wreck of an earlier dive drifts past, lit for a moment
//   retry() swap() slam()   read .power (1 is normal), .tilt (radians) and .wreck (the group for the sea) every frame
import * as THREE from "three";
import { forge, hull } from "./hull.js";
import { hulk } from "./world/rock.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z), smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, ICE = [0.75, 1.05, 1.15], AMBER = [1.25, 0.62, 0.16], GREEN = [0.35, 1.15, 0.6], RED = [1.35, 0.09, 0.03], EYE = 1.27;
const float = () => { const at = (g, y) => g.translate(0, y, 0); return forge([[new THREE.SphereGeometry(0.30, 28, 18).scale(1, 0.8, 1), 1], [at(new THREE.CylinderGeometry(0.325, 0.325, 0.09, 28), 0), 0], [at(new THREE.CylinderGeometry(0.05, 0.09, 0.42, 12), 0.40), 0], [at(new THREE.SphereGeometry(0.085, 16, 12), 0.66), 2], [at(new THREE.CylinderGeometry(0.10, 0.10, 0.025, 16), 0.57), 0], [at(new THREE.ConeGeometry(0.13, 0.28, 18).rotateX(Math.PI), -0.34), 0]]); };

export function createMoments({ stage, sea, front, casts, say, lampAt, jolt, still = false }) {
  const { play } = casts, geo = float(), buoys = [], SPOT = [[0.585, 0.215, 8.4], [-0.56, 0.225, 9.2], [0.24, 0.285, 10.4]]; let n = 0, side = 1, brown = 9, shift = 9, lean = 1; const wreck = hulk(); wreck.visible = false; sea.add(wreck); let drift = 99;
  const line = (m) => { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 1, 5, 1).translate(0, -0.5, 0), m); l.position.y = -0.45; return l; };
  const buoy = () => {
    let b = buoys.find((x) => !x.live); if (!b && buoys.length < SPOT.length) { const m = hull(front.gleam, { paint: [0.62, 0.17, 0.03] }), o = new THREE.Group(); o.add(new THREE.Mesh(geo, m), line(m)); stage.add(o); buoys.push((b = { m, o, i: buoys.length })); } b ??= buoys.reduce((a, x) => (x.t > a.t ? x : a)); const [x, y, d] = SPOT[b.i]; Object.assign(b, { live: true, t: 0, away: 0, blink: 0, on: 0, top: V(x * d, EYE + y * d, -d), from: V(x * d * 1.06, -2.6, -d + 0.6), hue: AMBER }); b.o.visible = true; return b;
  };
  return {
    wreck, get power() { const t = brown; if (t > 2.6) return 1; const flick = still ? 0 : 0.22 * Math.sin(t * 61) * Math.sin(t * 23) * (smooth(0, 0.1, t) - smooth(1.9, 2.4, t)); return 1 - 0.78 * smooth(0, 0.22, t) * (1 - smooth(1.2, 2.5, t)) + flick; }, get tilt() { return shift > 6 ? 0 : lean * 0.052 * Math.sin(shift * 1.75) * Math.exp(-shift * 0.72) * (still ? 0.3 : 1); },
    ship(kind) {
      if (kind === "push") { let i = 0; const out = buoys.filter((b) => b.live && !b.away); if (!out.length) { const b = buoy(); b.send = true; say("ship.commit", { pan: 0.4 }); return; } for (const b of out) b.away = 0.001 + 0; for (const b of out) b.lag = 0.35 * i++; say("ship.push", {}); return; }
      if (kind === "pr") { say("ship.pr", {}); [[-0.52, 0.27], [0.42, 0.29], [-0.16, 0.30], [0.60, 0.22], [0.14, 0.29], [-0.36, 0.30]].forEach(([x, y], i) => { const d = 15 + (i % 3) * 3, p = V(x * d, EYE + y * d, -d), hue = i % 2 ? GREEN : ICE, late = 0.25 + i * 0.27; play((t) => { const q = t - late; if (q < 0) return true; const beat = [0, 0.42, 1.5].reduce((a, s) => a + (q > s ? Math.exp(-(q - s) * 3.4) : 0), 0) * Math.max(0, 1 - q / 4), k = Math.min(1, beat); front.disc(p, 1.7, hue, 1.5 * k); front.disc(p, 0.36, ICE, 4 * k); front.beam(p, V(-x * 0.35, -1, 0.12).normalize(), { length: 11, spread: 0.10, color: hue, power: 0.34 * k }); front.light(p, hue, 2.2 * k); return q < 4; }); }); return; }
      buoy(); say("ship.commit", { pan: 0.4 });
    },
    memory() { if (drift < 17) return; drift = 0; side = -side; say("memory", { pan: side * 0.5 }); }, retry() { if (brown > 1.4) { brown = 0; say("brown", {}); } }, swap() { if (shift > 3) { shift = 0; lean = -lean; say("ballast", { pan: lean * 0.7 }); } },
    slam() { const s = Math.random() < 0.5 ? 1 : -1, p = V(s * 3.0, 0.62, -4.75); say("slam", { pan: s * 0.6 }); jolt(0.6); front.emit({ n: 60, at: p, spread: 0.06, vel: V(-s * 1.5, 0.5, -0.3), speed: 0.7, color: ICE, power: 1.1, size: 0.045, life: 1.7, kind: "bubble", rise: 0.8, drag: 1.7 }); play((t) => { const k = Math.exp(-t * 2.4) * (still ? 0.5 : 1); front.disc(p, 0.9, RED, 1.5 * k); front.disc(p, 0.16 + 0.75 * (1 - Math.exp(-t * 4)), RED, 1.1 * k, { ring: 0.14, normal: V(0, 0, 1) }); front.light(p, RED, 1.5 * k, 1); return t < 2; }); },
    clear() { for (const b of buoys) { b.live = false; b.o.visible = false; } drift = 99; brown = shift = 9; wreck.visible = false; },
    update(dt, { deep = 0 } = {}) {
      n += dt; brown += dt; shift += dt; if (shift < 2.4) front.emit({ n: 55 * dt * (1 - shift / 2.4), at: V(lean * 3.2, 0.2, -5.2), spread: 0.2, vel: V(0, 1.2, 0), speed: 0.4, color: ICE, power: 1, size: 0.05, life: 2.2, kind: "bubble", rise: 0.8, drag: 0.8 });
      for (const b of buoys) {
        if (!b.live) continue; b.t += dt; const up = 1 - (1 - Math.min(1, b.t / 3.4)) ** 2.2, bob = smooth(0.8, 1, up), p = b.o.position; p.copy(b.from).lerp(b.top, up); p.x += Math.sin(b.t * 1.9 + b.i) * 0.16 * (1 - up * 0.6); p.y += Math.sin(n * 1.3 + b.i * 2) * 0.10 * bob; b.o.rotation.set(Math.sin(n * 1.1 + b.i) * 0.14, b.t * 0.4, Math.sin(b.t * 2.1 + b.i) * 0.16); b.o.children[1].scale.y = Math.max(0.5, p.y + 2.5);
        if (up < 0.97) { front.emit({ n: 38 * dt, at: V(p.x, p.y - 0.4, p.z), spread: 0.14, color: ICE, power: 0.95, size: 0.05, life: 2.0, kind: "bubble", rise: 0.4, drag: 1 }); } else if (b.send) { b.send = false; b.away = 0.001; b.lag = 0; say("ship.push", {}); }
        let on = up < 0.97 ? 0.55 : 0.22 + 0.75 * Math.exp(-((n * 0.62 + b.i * 0.3) % 1) * 5), hue = AMBER;
        if (b.away) { b.away += dt; const q = b.away - b.lag; hue = GREEN; on = q < 0 ? 0.3 : [0, 0.45, 0.9].reduce((a, s) => a + (q > s ? Math.exp(-(q - s) * 6) : 0), 0) * 1.6; const lift = smooth(1.3, 2.9, q); p.y += lift * 3.2; if (q > 0 && q < 2) front.disc(V(p.x, p.y + 0.65, p.z), 0.5 + 3.4 * ((q % 0.9) / 0.9), GREEN, 0.75 * (1 - (q % 0.9) / 0.9), { ring: 0.1, normal: V(0, 0.4, 1) }); if (q > 3) { b.live = false; b.o.visible = false; continue; } }
        b.m.uniforms.uLight.value.setRGB(...hue).multiplyScalar(on); const l = V(0, 0.66, 0).applyMatrix4(b.o.updateMatrixWorld() ?? b.o.matrixWorld); front.disc(l, 0.85, hue, 0.9 * on); front.disc(l, 0.16, hue, 2.4 * on); front.light(l, hue, 1.1 * on);
      }
      drift += dt; const T = 17; wreck.visible = drift < T; if (wreck.visible) { const k = drift / T, u = k * 2 - 1, x = -side * (u * 0.55 + u ** 3 * 0.75) * 38, lit = smooth(3, 5, drift) * (1 - smooth(12, 14.5, drift)); wreck.position.set(x, 4.2 + 1.6 * Math.sin(k * 3), -36); wreck.rotation.set(0.10, side * 0.35 + k * 0.25 * side, -0.16 * side); if (lit > 0.05) lampAt(Math.max(-0.9, Math.min(0.9, x / 34)), 0.22); wreck.userData.light(lit * (1 - 0.6 * deep)); }
    },
  };
}
