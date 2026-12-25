import * as THREE from "three";

export const canvasTexture = (w, h, draw, srgb = true) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 16; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.redraw = (fn) => { fn(g, w, h); t.needsUpdate = true; }; return t;
};
// A tiling normal map from a height function sampled on a unit square.
const normalMap = (size, height, strength) => {
  const h = new Float32Array(size * size); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) h[y * size + x] = height(x / size, y / size);
  const at = (x, y) => h[((y + size) % size) * size + ((x + size) % size)];
  const t = canvasTexture(size, size, (g) => { const img = g.createImageData(size, size), d = img.data; for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const dx = (at(x - 1, y) - at(x + 1, y)) * strength, dy = (at(x, y - 1) - at(x, y + 1)) * strength, l = Math.hypot(dx, dy, 1), i = (y * size + x) * 4; d[i] = (dx / l * 0.5 + 0.5) * 255; d[i + 1] = (-dy / l * 0.5 + 0.5) * 255; d[i + 2] = (1 / l * 0.5 + 0.5) * 255; d[i + 3] = 255; } g.putImageData(img, 0, 0); }, false);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
};
const rnd = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

export const leatherNormal = () => {
  const n = 40;
  return normalMap(512, (u, v) => {
    const px = u * n, py = v * n, ix = Math.floor(px), iy = Math.floor(py); let a = 9, b = 9;
    for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const cx = (ix + x + n) % n, cy = (iy + y + n) % n, d = Math.hypot(ix + x + rnd(cx, cy) - px, iy + y + rnd(cy + 57, cx) - py); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
    return Math.min(1, (b - a) * 2.6) + 0.12 * rnd(Math.floor(u * 512), Math.floor(v * 512));
  }, 1.5);
};
export const brushed = () => { const t = canvasTexture(512, 512, (g) => { g.fillStyle = "#8a8a8a"; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 5200; i++) { const k = 90 + Math.random() * 120; g.fillStyle = `rgba(${k},${k},${k},.22)`; g.fillRect(Math.random() * 512 - 90, Math.random() * 512, 60 + Math.random() * 260, 1); } }, false); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
export const smudges = () => { const t = canvasTexture(512, 512, (g) => { g.fillStyle = "#909090"; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 240; i++) { const x = Math.random() * 512, y = Math.random() * 512, r = 8 + Math.random() * 60, k = Math.random() > 0.5 ? 255 : 40, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${k},${k},${k},.12)`); q.addColorStop(1, `rgba(${k},${k},${k},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); } }, false); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
