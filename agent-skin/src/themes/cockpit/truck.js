// The black truck is the /goal itself: far ahead at first, a step nearer with a hit at every check that does not hold yet, and a wreck when it does.
import * as THREE from "three";

const V = (x, y, z) => new THREE.Vector3(x, y, z), SPARK = ["#ffb45a", "#ff8a2a", "#fff0c8"], FIRE = ["#ff7a20", "#ffb040", "#c02808"], SMOKE = ["#50200c", "#241210", "#140d0c"];
const step = (checks) => -12.5 - 14.5 * 0.55 ** checks; // where it drives after so many checks
const board = (text) => { let out = ""; for (const w of text.replace(/^(the|a|an|all|every)\s+/i, "").split(/\s+/)) { if (out && `${out} ${w}`.length > 17) break; out = out ? `${out} ${w}` : w; } return out.slice(0, 20); };

export function createTruck({ out, traffic, ramp, hit, sound, calm }) {
  const { truck, sparks, blast } = out, b = { ...truck, w: 2.95, l: 7.1 }; let on = false, checks = 0, wreck = 0, burst = 0, boom = 0, strikes = [], smoke = 0;
  const at = (x, y, z) => { const p = V(b.x + x, y, b.z + z); p.x += out.bendAt(p.z); return p; };
  const show = () => { truck.g.visible = on = true; truck.g.rotation.set(0, 0, 0); truck.body.rotation.set(0, 0, 0); truck.body.position.set(0, 0, 0); };
  const hide = () => { traffic.all.delete(b); truck.g.visible = on = false; wreck = burst = 0; strikes = []; };
  const sparkle = (n, speed = 9) => { sparks.emit({ n, pos: at((Math.random() - 0.5) * 2.4, 0.7 + Math.random() * 1.6, 3.4), spread: 0.25, vel: V(0, 1.6, 9), speed, colors: SPARK, life: 0.9, size: 0.09, gravity: 9, drag: 0.8 }); };
  return {

    set(text, n = 0, silent = false) {
      if (on) hide(); checks = n; show(); truck.name(board(text)); truck.left(Math.max(0.2, 1 - n * 0.22)); traffic.join(b, { x: 7.1, z: silent ? step(n) : -170, rank: 3, kz: 0.55, kx: 0.8, sway: 2.2, top: 60, crew: false, roll: 0 }); b.toZ = step(n); b.gone = false;
    },
    // One check that does not hold yet: we close in, hit it, and a lamp goes out.
    check(n, silent = false) { if (!on || wreck) return; checks = n; b.toZ = step(n); if (silent) { b.z = b.toZ; return truck.left(Math.max(0.2, 1 - n * 0.22)); } strikes = [0.7, 1.02]; },
    end(met) {
      if (!on || wreck) return false; if (met) { wreck = 0.001; b.toZ = -17; b.kz = 1.5; strikes = [0.45, 0.8]; return true; }
      if (ramp.idle) ramp.open(Math.max(b.z, -46), () => { b.off = true; b.toX = 21; b.sway = 7; b.kx = 1.4; }, () => { b.toZ = -230; }, 1.6); else b.toZ = -260; b.toZ = Math.max(b.z, -46); b.out = 0.001; return true;
    },
    reset: hide,
    update(dt, { speed, now }) {
      boom = Math.max(0, boom - boom * 2.1 * dt); if (boom < 0.01) boom = 0; if (!on) return;
      strikes = strikes.map((t) => t - dt).filter((t, i) => { if (t > 0) return true; sparkle(i ? 120 : 260); sparks.emit({ n: 10, pos: at(0, 1.4, 3.6), spread: 0.8, vel: V(0, 1, 4), speed: 1.6, colors: SMOKE, life: 1.3, size: 2.4 }); b.vx += (Math.random() < 0.5 ? -1 : 1) * 1.1; b.vz -= 3; b.roll = 0.05; truck.left(Math.max(0.2, 1 - checks * 0.22)); hit(0.45); sound("truck.hit"); return false; });
      b.roll = (b.roll ?? 0) * (1 - 3 * dt); if (!wreck) b.toX = 7.1 + Math.sin(now * 0.5) * 0.25; if (b.off) b.toX = 21;
      if (b.out) { b.out += dt; if (b.z < -190 || b.z > 60 || b.out > 14) { b.out = 0; b.off = false; hide(); } }
      if (!wreck) return; wreck += dt;
      if (!burst && wreck > 1.25) { burst = 0.001; b.off = true; boom = 2.6 * calm; hit(1.4, 0.5); sound("truck.wreck"); blast.tint(1, 0.47, 0.17); sparks.emit({ n: 900, pos: at(0, 1.8, 1), spread: 0.9, vel: V(0, 3, 4), speed: 15, colors: [...FIRE, ...SPARK], life: 1.7, size: 0.3, gravity: 6, drag: 0.9 }); sparks.emit({ n: 160, pos: at(0, 2, 0), spread: 1.1, vel: V(0, 4, 2), speed: 7, colors: FIRE, life: 1, size: 3.2, drag: 1.4 }); sparks.emit({ n: 90, pos: at(0, 2.6, 0), spread: 1.6, vel: V(0, 5, 2), speed: 4, colors: SMOKE, life: 3, size: 6, drag: 1 }); }
      if (!burst) return; burst += dt; for (const t of [0.55, 1.15]) if (burst > t && burst - dt <= t) { boom = Math.max(boom, 1.4 * calm); hit(0.6); sparks.emit({ n: 360, pos: at((Math.random() - 0.5) * 2, 1.5, (Math.random() - 0.5) * 4), spread: 0.8, vel: V(0, 4, 5), speed: 11, colors: [...FIRE, ...SPARK], life: 1.4, size: 0.28, gravity: 6 }); sparks.emit({ n: 60, pos: at(0, 2, 0), spread: 1.2, vel: V(0, 4, 3), speed: 5, colors: FIRE, life: 0.9, size: 2.8 }); }
      // It rises on one side, goes over the right wall on its roof and falls behind, burning.
      b.toX = b.lane = 14.5; b.sway = 4; b.kx = 0.9; b.kz = 0.01; b.z += (speed * 0.42 + burst * 7) * dt; const over = Math.min(1, burst / 1.9); truck.body.rotation.z = -over * over * 2.5; b.roll = -over * over * 2.5; truck.body.position.y = 0; truck.g.position.y = Math.sin(over * Math.PI) * 1.9; b.slip = -Math.min(0.9, burst * 0.55);
      if ((smoke += dt) > 0.016) { smoke = 0; sparks.emit({ n: 16, pos: at(0, 2, 0), spread: 1.2, vel: V(0, 3, 6), speed: 6, colors: [...FIRE, ...SPARK], life: 1.1, size: 0.28, gravity: 5 }); sparks.emit({ n: 4, pos: at(0, 2, 0), spread: 1.3, vel: V(0, 3, 3), speed: 2, colors: [...SMOKE, "#6a2a0c"], life: 1.8, size: 3.6 }); }
      if (b.z > 16 || burst > 5) { b.off = false; b.slip = b.roll = 0; hide(); }
    },
    // The light of the fire on everything around.
    light() { if (boom) { blast.position.set(b.x, 2.6, b.z + 4); blast.intensity = boom * 900; } return boom; },
  };
}
