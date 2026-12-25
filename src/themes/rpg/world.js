import * as THREE from "three";
import { MIST_FRAG, SKY_FRAG, UV_VERT } from "./shaders.js";

// A broken sanctum floating above the clouds.
export function buildWorld(scene) {
  scene.fog = new THREE.FogExp2(0x06181a, 0.021);
  const shader = (fragmentShader, o = {}) => new THREE.ShaderMaterial({ vertexShader: UV_VERT, fragmentShader, uniforms: { uTime: { value: 0 }, uRage: { value: 0 } }, depthWrite: false, ...o });
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(150, 62), shader(SKY_FRAG)); sky.position.set(0, 9, -48); scene.add(sky);
  const mists = [[-0.9, 44, 30, 0], [0.24, 24, 15, 0], [-3.4, 90, 60, -12]].map(([y, w, d, z]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), shader(MIST_FRAG, { transparent: true })); m.rotation.x = -Math.PI / 2; m.position.set(0, y, z); scene.add(m); return m;
  });

  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const stone = new THREE.MeshStandardMaterial({ color: 0x34474a, roughness: 0.92, flatShading: true }), darkStone = new THREE.MeshStandardMaterial({ color: 0x1d2a2d, roughness: 1, flatShading: true });
  const mesh = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; scene.add(o); return o; };

  // floor: rings of slabs drawn once into colour and height maps
  const paint = (height) => {
    const c = document.createElement("canvas"); c.width = c.height = 2048; const g = c.getContext("2d"); g.fillStyle = height ? "#000" : "#0b1415"; g.fillRect(0, 0, 2048, 2048); seed = 11;
    for (let r = 0; r < 9; r++) {
      const r0 = r * 112 + (r ? 5 : 0), r1 = (r + 1) * 112 - 5, n = r ? 6 + r * 5 : 1, off = rnd() * 6.28;
      for (let i = 0; i < n; i++) {
        const a0 = off + (i / n) * 6.2832 + 0.012 * (9 / (r + 1)), a1 = off + ((i + 1) / n) * 6.2832, v = rnd();
        g.beginPath(); g.arc(1024, 1024, r1, a0, a1); g.arc(1024, 1024, Math.max(1, r0), a1, a0, true); g.closePath();
        const k = 40 + v * 34; g.fillStyle = height ? `rgb(${150 + v * 90},${150 + v * 90},${150 + v * 90})` : `rgb(${k * 0.72},${k * 0.98},${k})`; g.fill();
        if (rnd() < 0.36) { const a = (a0 + a1) / 2, x = 1024 + Math.cos(a) * r0, y = 1024 + Math.sin(a) * r0; g.beginPath(); g.moveTo(x, y); for (let j = 1; j < 6; j++) g.lineTo(1024 + Math.cos(a + (rnd() - 0.5) * 0.1) * (r0 + j * 20), 1024 + Math.sin(a + (rnd() - 0.5) * 0.1) * (r0 + j * 20)); g.strokeStyle = height ? "#333" : "#0a1213"; g.lineWidth = 3; g.stroke(); }
      }
    }
    const img = g.getImageData(0, 0, 2048, 2048), d = img.data; for (let i = 0; i < d.length; i += 4) { const n = (rnd() - 0.5) * (height ? 26 : 12); d[i] += n; d[i + 1] += n; d[i + 2] += n; } g.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(c); t.anisotropy = 8; if (!height) t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  const floor = new THREE.Mesh(new THREE.CircleGeometry(9.6, 80), new THREE.MeshStandardMaterial({ map: paint(false), bumpMap: paint(true), bumpScale: 3, roughness: 0.62, metalness: 0.12 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  mesh(new THREE.CylinderGeometry(9.6, 8.6, 0.8, 40), stone, 0, -0.42, 0); mesh(new THREE.CylinderGeometry(8.5, 2, 7, 13, 3), darkStone, 0, -4.3, 0);

  // broken pillars, two of them joined by an arch
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (1.04 + (i / 8) * 0.92), r = 9, h = [2.2, 5.4, 3.1, 6.4, 6.4, 2.6, 5.8, 3.6, 1.8][i], x = Math.cos(a) * r, z = Math.sin(a) * r;
    mesh(new THREE.BoxGeometry(1.35, 0.5, 1.35), stone, x, 0.25, z).rotation.y = a; const p = mesh(new THREE.CylinderGeometry(0.42, 0.52, h, 9), stone, x, h / 2 + 0.4, z); p.rotation.y = rnd() * 3; if (h < 4) p.rotation.z = (rnd() - 0.5) * 0.12;
    if (h > 5) mesh(new THREE.BoxGeometry(1.25, 0.45, 1.25), stone, x, h + 0.6, z).rotation.y = a;
  }
  // drifting rubble
  const rubble = []; for (let i = 0; i < 26; i++) { const a = rnd() * 6.28, r = 11 + rnd() * 14, o = mesh(new THREE.IcosahedronGeometry(0.2 + rnd() * 1.1, 0), darkStone, Math.cos(a) * r, -3 + rnd() * 9, -Math.abs(Math.sin(a) * r) - 3); o.userData = { y: o.position.y, k: rnd() * 6, s: 0.1 + rnd() * 0.3 }; rubble.push(o); }

  // light: cold moon behind, weak fill in front, two braziers
  scene.add(new THREE.HemisphereLight(0x7fb8b4, 0x1a1210, 0.75));
  const moon = new THREE.DirectionalLight(0xa8ece0, 3.1); moon.position.set(5, 12, -9); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); Object.assign(moon.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 34 }); moon.shadow.bias = -0.0015; moon.shadow.normalBias = 0.04; scene.add(moon);
  const fill = new THREE.DirectionalLight(0xcfe6da, 1.05); fill.position.set(-5, 6, 11); scene.add(fill);
  const fires = [V(-7.3, 1.75, -2.9), V(7.6, 1.75, 2.2)].map((at) => {
    mesh(new THREE.CylinderGeometry(0.1, 0.32, 1.35, 7), stone, at.x, 0.68, at.z); mesh(new THREE.CylinderGeometry(0.52, 0.22, 0.42, 9), new THREE.MeshStandardMaterial({ color: 0x8a6a3a, metalness: 0.8, roughness: 0.4, flatShading: true }), at.x, 1.5, at.z);
    const light = new THREE.PointLight(0xff8a3a, 34, 13, 1.7); light.position.copy(at).setY(2.3); scene.add(light); return { at, light };
  });
  const burst = new THREE.PointLight(0xffa860, 0, 60, 1.4); burst.position.set(3, 5, 3); scene.add(burst);

  const up = V(0, 2.2, 0), drift = V(0.35, 0.28, 0), flame = ["#ff7a2a", "#ffc25e", "#ff4a16"], dust = ["#6ff0c8", "#9fd8d0", "#ffcf8a"]; let rageNow = 0;
  return {
    flash(n) { burst.intensity = 420 * n; },
    update(now, dt, rage, sparks) {
      rageNow += (rage - rageNow) * Math.min(1, dt * 1.2); sky.material.uniforms.uTime.value = now; sky.material.uniforms.uRage.value = rageNow * 0.8; for (const m of mists) { m.material.uniforms.uTime.value = now; m.material.uniforms.uRage.value = rageNow * 0.65; }
      for (const o of rubble) { o.position.y = o.userData.y + Math.sin(now * o.userData.s * 2 + o.userData.k) * 0.4; o.rotation.y += dt * o.userData.s; o.rotation.x += dt * o.userData.s * 0.4; }
      for (const f of fires) { f.light.intensity = 30 + Math.sin(now * 13 + f.at.x) * 5 + Math.sin(now * 7.3) * 5; sparks.emit({ n: 2, pos: f.at, spread: 0.2, vel: up, speed: 0.5, colors: flame, life: 0.75, size: 0.5, drag: 0.8 }); if (Math.random() < 0.12) sparks.emit({ pos: f.at, spread: 0.2, vel: V(0.3, 3, 0), speed: 0.8, colors: flame, life: 2.4, size: 0.09, drag: 0.5 }); }
      if (Math.random() < 0.55) sparks.emit({ pos: V((Math.random() - 0.5) * 20, Math.random() * 4.5, (Math.random() - 0.5) * 12), vel: drift, colors: dust, life: 5, size: 0.075, drag: 0.3 });
      burst.intensity *= Math.exp(-dt * 4);
    },
  };
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);
