// The woodpecker knocks while tests run. It clings to the trunk; at(x, y) is the place of its claws. done(true): glad nods; done(false): it stops with its head drawn back.
import url from "./pictures/woodpecker.webp"; import { at } from "../places.js"; import { clamp, spring } from "./common.js"; import { createFlight } from "./flight.js";
export function createWoodpecker({ THREE, light, rand = Math.random, reduced = false, size = 1.45 }) {
  const s = createFlight(THREE, { picture: url, sheet: [1000, 667], frames: [{ rect: [14, 90, 292, 632], body: [274, 255] }, { rect: [340, 74, 602, 632], body: [566, 255] }, { rect: [655, 96, 988, 632], body: [877, 255] }] }, light), group = new THREE.Group(); s.mesh.visible = true; s.mesh.scale.setScalar(size); s.mesh.rotation.z = -0.05; s.mesh.renderOrder = 20; group.add(s.mesh); group.position.set(...at(0.889, 0.43, 0.05)); group.visible = false;
  let state = "away", since = 0, burst = 0, pause = 0.6, now = 0; const alpha = spring(0, 7), climb = spring(-0.5, 5); s.pose(1);
  return { group, ready: s.ready, get state() { return state; }, at(x, y, z = 0.05) { group.position.set(x, y, z); }, onKnock: null,
    set(next) { if (next === "run") next = "knock"; if (state === "away") climb.jump(-0.5); state = next; since = 0; pause = 0.7; group.visible = true; }, done(ok = true) { state = ok ? "done" : "fail"; since = 0; },
    points() { const p = group.position; return { label: [p.x - 0.35, p.y + 0.60, p.z] }; },
    update(dt) { if (state === "away" && alpha.value < 0.01) { group.visible = false; return; } now += dt; since += dt; if ((state === "done" && since > 1.6) || (state === "fail" && since > 3)) state = "away"; alpha.to = state === "away" ? 0 : 1; climb.to = state === "away" ? 0.6 : 0; alpha.step(dt); climb.step(dt); s.u.uAlpha.value = clamp(alpha.value);
      const hitch = Math.abs(climb.v) > 0.15 ? Math.abs(Math.sin(now * 16)) * 0.02 : 0; let shake = 0;
      if (state === "knock" && !reduced) { if (burst > 0) { const was = burst; burst -= dt; const f = (burst * 13) % 1; if (Math.floor(was * 13) !== Math.floor(burst * 13)) this.onKnock?.(); s.pose(f > 0.45 ? 0 : 1); shake = f < 0.2 ? 0.006 : 0; if (burst <= 0) pause = 0.9 + rand() * 1.8; } else { s.pose(1); pause -= dt; if (pause <= 0) burst = 0.55 + rand() * 0.45; } }
      else if (state === "fail") s.pose(0); else if (state === "done") s.pose(since % 0.5 < 0.25 ? 1 : 0); else s.pose(1);
      s.mesh.position.set(shake - Math.abs(climb.value) * 0.02, climb.value + hitch, 0); },
    dispose() { s.dispose(); group.removeFromParent(); } };
}
