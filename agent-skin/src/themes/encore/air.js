// The lamps of the stage and the air they shine through. Three beams: the warm lamp over the band, one from the left, one from behind on the right. They take another colour and another way when the
// music goes on to another part, or after a minute or two, slowly, by chance. Now and then one of them travels across the stage. All measures are points (u) of a window of 1728 x 1117, from the right edge.
import * as THREE from "three";
const V = (r, g, b) => new THREE.Vector3(r, g, b), WARM = V(1, 0.60, 0.26);
// What the lamps can look like together: [left, right], how strong
const LOOKS = [[V(0.52, 0.20, 1), V(1, 0.36, 0.16), 1], [V(1, 0.22, 0.40), V(0.20, 0.36, 1), 0.95], [V(0.10, 0.62, 0.70), V(1, 0.46, 0.14), 0.9], [V(1, 0.42, 0.10), V(0.72, 0.16, 0.62), 1], [V(0.22, 0.42, 1), V(0.46, 0.62, 1), 0.85], [V(1, 0.50, 0.22), V(1, 0.20, 0.12), 0.8]];
export const LIGHT = `uniform vec4 lampAt[3]; uniform vec4 lampTo[3]; uniform vec3 lampOn[3]; uniform sampler2D fog;
  float mist(vec2 p,float t){ vec2 a=texture2D(fog,p*.00115+vec2(t*.0190,-t*.0058)).rg; float b=texture2D(fog,p*.0027+a*.16+vec2(-t*.0150,-t*.0230)).b; float m=a.r*.55+b*.65; return mix(m,smoothstep(.30,.92,m),.75); } // p in points; it drifts, and it folds into itself
  float beam(vec2 p,int i){ vec2 r=p-lampAt[i].xy,d=lampTo[i].xy; float t=dot(r,d),s=dot(r,vec2(-d.y,d.x)),w=lampAt[i].z+t*lampTo[i].z; if(t<=0.) return 0.; float k=s/w; return exp(-k*k*2.2)*(.35+.65*exp(-k*k*9.))*smoothstep(0.,40.,t)*300./(300.+t)*lampTo[i].w; }`;
export function createAir({ still, dice = Math.random }) {
  const N = 256, data = new Uint8Array(N * N * 4); { // clouds without a seam, four different ones
    for (let c = 0; c < 4; c++) { const f = new Float32Array(N * N); for (let o = 0, n = 4, a = 1; o < 5; o++, n *= 2, a *= 0.5) { const g = Float32Array.from({ length: n * n }, () => dice()), s = (x) => x * x * (3 - 2 * x); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = (x / N) * n, v = (y / N) * n, i = Math.floor(u), j = Math.floor(v), k = s(u - i), l = s(v - j), q = (a, b) => g[(b % n) * n + (a % n)]; f[y * N + x] += a * ((q(i, j) * (1 - k) + q(i + 1, j) * k) * (1 - l) + (q(i, j + 1) * (1 - k) + q(i + 1, j + 1) * k) * l); } } let lo = 9, hi = -9; for (const v of f) { lo = Math.min(lo, v); hi = Math.max(hi, v); } for (let i = 0; i < f.length; i++) data[i * 4 + c] = ((f[i] - lo) / (hi - lo)) * 255; }
  }
  const fog = new THREE.DataTexture(data, N, N); fog.wrapS = fog.wrapT = THREE.RepeatWrapping; fog.minFilter = THREE.LinearMipmapLinearFilter; fog.magFilter = THREE.LinearFilter; fog.generateMipmaps = true; fog.needsUpdate = true;
  const four = () => Array.from({ length: 3 }, () => new THREE.Vector4()), u = { fog: { value: fog }, lampAt: { value: four() }, lampTo: { value: four() }, lampOn: { value: [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)] } };
  let look = 0, since = 0, part = -1, wait = 30, sweep = 0, nextSweep = 25 + dice() * 40; const col = [WARM.clone(), LOOKS[0][0].clone(), LOOKS[0][1].clone()], aim = [1.92, 0.46, 2.30], to = [1.92, 0.46, 2.30], speed = [0, 0, 0], on = [1, 0.7, 0.7], want = [1, 0.7, 0.7];
  const turn = () => { let n = look; while (n === look) n = Math.floor(dice() * LOOKS.length); look = n; since = 0; wait = 34 + dice() * 60; to[1] = 0.30 + dice() * 0.42; to[2] = 2.02 + dice() * 0.56; to[0] = 1.84 + dice() * 0.2; want[1] = 0.45 + dice() * 0.55; want[2] = 0.45 + dice() * 0.55; want[0] = 0.82 + dice() * 0.3; if (dice() < 0.25) want[dice() < 0.5 ? 1 : 2] = 0.12; };
  return {
    u, fog, col, on, turn,
    update(dt, W, H, k, pulse, house, dim) {
      if (still) dt = 0; since += dt; const alive = pulse.play; if (pulse.part !== part) { part = pulse.part; if (since > 16 && dice() < 0.6) turn(); } if (since > wait) turn();
      nextSweep -= dt * alive; if (nextSweep < 0) { nextSweep = 40 + dice() * 80; sweep = dice() < 0.5 ? 1 : 2; to[sweep] += (sweep === 1 ? 1 : -1) * (0.30 + dice() * 0.2); }
      const e = 1 - Math.exp(-dt * 0.42), beat = Math.exp(-pulse.at8 * pulse.half * 5) * pulse.stroke(1) * pulse.play * pulse.full, hit = pulse.strike < 30 ? Math.exp(-pulse.strike / 1.6) : 0;
      for (let i = 0; i < 3; i++) { speed[i] += ((to[i] - aim[i]) * 0.5 - speed[i] * 1.3) * dt; aim[i] += speed[i] * dt; on[i] += (want[i] - on[i]) * e; if (i) for (const a of ["x", "y", "z"]) col[i][a] += (LOOKS[look][i - 1][a] - col[i][a]) * e; }
      const at = [[W / k - 375.5, 55, 15, 0.27], [W / k - 624, 66, 8, 0.115], [W / k - 34, -14, 11, 0.135]], level = (0.62 + 0.38 * alive) * (0.62 + 0.62 * pulse.full);
      for (let i = 0; i < 3; i++) { const sway = still ? 0 : Math.sin(pulse.now * (0.11 + i * 0.037) + i * 2) * 0.05, a = aim[i] + sway, s = (i ? on[i] * level * LOOKS[look][2] : on[0] * (0.8 + 0.2 * alive)) * house * (1 - 0.6 * dim) * (1 + 0.10 * beat + 0.55 * hit); u.lampAt.value[i].set(at[i][0], at[i][1], at[i][2], 0); u.lampTo.value[i].set(Math.cos(a), Math.sin(a), at[i][3], 1); u.lampOn.value[i].copy(col[i]).multiplyScalar(s); }
    },
    dispose() { fog.dispose(); },
  };
}
