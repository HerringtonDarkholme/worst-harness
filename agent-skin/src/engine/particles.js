import * as THREE from "three";
import { PARTICLE_FRAG, PARTICLE_VERT } from "./particle-shaders.js";

// One draw call. Motion is computed on the GPU from birth values; the CPU only writes new particles.
const MAX = 26000, STRIDE = 19;

export function createParticles(scene) {
  const data = new THREE.InterleavedBuffer(new Float32Array(MAX * STRIDE), STRIDE);
  data.setUsage(THREE.DynamicDrawUsage);
  for (let i = 0; i < MAX; i++) { data.array[i * STRIDE + 13] = -99; data.array[i * STRIDE + 14] = 1; data.array[i * STRIDE + 17] = 1; }
  const geometry = new THREE.BufferGeometry();
  const at = (name, size, offset) => geometry.setAttribute(name, new THREE.InterleavedBufferAttribute(data, size, offset));
  at("position", 3, 0); at("aStart", 3, 0); at("aVel", 3, 3); at("aTarget", 4, 6); at("aColor", 3, 10); at("aMeta", 4, 13); at("aDrag", 1, 17);
  const material = new THREE.ShaderMaterial({
    vertexShader: PARTICLE_VERT, fragmentShader: PARTICLE_FRAG,
    uniforms: { uTime: { value: 0 }, uScale: { value: 1 }, uCore: { value: 1 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false; points.renderOrder = 5;
  scene.add(points);

  let next = 0;
  const color = new THREE.Color(), rnd = (n) => (Math.random() * 2 - 1) * n;
  const V0 = new THREE.Vector3();
  return {
    material,
    // speed is a random burst in every direction; vel is added to all of them.
    emit({ n = 1, pos, spread = 0, vel = V0, speed = 0, flat = false, colors, life = 1, size = 0.12, gravity = 0, drag = 1.2, target = null, delay = 0 }) {
      const a = data.array, first = next;
      for (let i = 0; i < n; i++) {
        const o = next * STRIDE;
        const th = Math.random() * 6.2832, z = flat ? rnd(0.12) : rnd(1), q = Math.sqrt(1 - z * z), s = speed * (0.35 + 0.65 * Math.random());
        a[o] = pos.x + rnd(spread); a[o + 1] = pos.y + rnd(spread); a[o + 2] = pos.z + rnd(spread);
        a[o + 3] = vel.x + Math.cos(th) * q * s; a[o + 4] = vel.y + z * s; a[o + 5] = vel.z + Math.sin(th) * q * s;
        a[o + 6] = target ? target.x + rnd(0.1) : 0; a[o + 7] = target ? target.y + rnd(0.1) : 0; a[o + 8] = target ? target.z + rnd(0.1) : 0; a[o + 9] = target ? 1 : 0;
        color.set(colors[(Math.random() * colors.length) | 0]);
        a[o + 10] = color.r; a[o + 11] = color.g; a[o + 12] = color.b;
        a[o + 13] = material.uniforms.uTime.value + Math.random() * delay; a[o + 14] = life * (0.55 + 0.45 * Math.random());
        a[o + 15] = size * (0.5 + 0.8 * Math.random()); a[o + 16] = gravity; a[o + 17] = drag;
        next = (next + 1) % MAX;
      }
      if (next > first) data.addUpdateRange(first * STRIDE, (next - first) * STRIDE);
      else { data.addUpdateRange(first * STRIDE, (MAX - first) * STRIDE); if (next) data.addUpdateRange(0, next * STRIDE); }
      data.needsUpdate = true;
    },
  };
}
