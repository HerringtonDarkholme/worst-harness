"""Tiling detail textures, computed with numpy (no photo sources). Saved as WebP."""
import bpy, os
import numpy as np

rng = np.random.default_rng(7)


def blur(a, sx, sy):
    """Periodic gaussian, so every result tiles."""
    fy, fx = np.fft.fftfreq(a.shape[0])[:, None], np.fft.fftfreq(a.shape[1])[None]
    return np.fft.ifft2(np.fft.fft2(a) * np.exp(-2 * np.pi ** 2 * ((fx * sx) ** 2 + (fy * sy) ** 2))).real


def noise(n, sx, sy=None):
    a = blur(rng.standard_normal((n, n)), sx, sy or sx); return (a - a.mean()) / a.std()


def normal(h, k):
    dx, dy = np.roll(h, 1, 1) - np.roll(h, -1, 1), np.roll(h, 1, 0) - np.roll(h, -1, 0)   # row 0 is v=0
    n = np.stack([dx * k, dy * k, np.ones_like(h)], 2); n /= np.linalg.norm(n, axis=2)[..., None]; return n * 0.5 + 0.5


def save(path, a, quality=88):
    a = np.clip(a, 0, 1); a = a if a.ndim == 3 else np.repeat(a[..., None], 3, 2); h, w = a.shape[:2]
    im = bpy.data.images.new("t", w, h, alpha=False, float_buffer=False); im.colorspace_settings.name = "Non-Color"
    px = np.ones((h, w, 4), np.float32); px[..., :3] = a; im.pixels.foreach_set(px.ravel())   # Blender row 0 = bottom = v 0
    im.file_format = "WEBP"; im.filepath_raw = path; im.save(quality=quality); bpy.data.images.remove(im); return os.path.getsize(path)


def leather(n=512, cells=36):
    y, x = np.mgrid[0:n, 0:n] / n; wx, wy = noise(n, 14) * 0.010, noise(n, 14) * 0.010
    px, py = ((x + wx) % 1) * cells, ((y + wy) % 1) * cells; jx, jy = rng.random((cells, cells)), rng.random((cells, cells)); size = 0.75 + rng.random((cells, cells)) * 0.5
    ix, iy = np.floor(px).astype(int), np.floor(py).astype(int); d1, d2 = np.full((n, n), 9.0), np.full((n, n), 9.0)
    for b in range(-2, 3):
        for a in range(-2, 3):
            cx, cy = (ix + a) % cells, (iy + b) % cells; d = np.hypot(ix + a + jx[cy, cx] - px, (iy + b + jy[cy, cx] - py) * 1.12) / size[cy, cx]
            d2 = np.where(d < d1, d1, np.minimum(d2, d)); d1 = np.minimum(d1, d)
    edge = np.clip((d2 - d1) * 2.4, 0, 1); pebble = edge ** 0.55; pores = np.clip(noise(n, 1.0) - 2.1, 0, 1) * pebble
    h = pebble * 1.0 + noise(n, 3) * 0.10 + noise(n, 1.1) * 0.035 - pores * 0.35
    rough = 0.80 - 0.22 * pebble + 0.03 * noise(n, 20) + 0.025 * noise(n, 1.5) + pores * 0.1
    return normal(blur(h, 0.7, 0.7), 1.25), rough


def brushed(n=512):
    s = noise(n, 90, 0.45) * 0.6 + noise(n, 30, 0.6) * 0.4 + noise(n, 160, 1.6) * 0.35; s /= s.std()
    nicks = np.clip(noise(n, 10, 0.5) - 2.9, 0, 1); return normal(s * 0.5 - nicks * 2, 0.22), np.clip(0.60 + s * 0.075 + noise(n, 40) * 0.035 + nicks * 0.3, 0, 1)


def smudge(n=512):
    r = 0.42 + noise(n, 45) * 0.07 + noise(n, 14) * 0.035; y, x = np.mgrid[0:n, 0:n]
    for _ in range(9):                                                          # finger marks
        cx, cy, t, s = *rng.random(2) * n, rng.random() * np.pi, 20 + rng.random() * 12
        dx, dy = (x - cx + n / 2) % n - n / 2, (y - cy + n / 2) % n - n / 2; u, v = dx * np.cos(t) + dy * np.sin(t), -dx * np.sin(t) + dy * np.cos(t)
        e = np.exp(-((u / s) ** 2 + (v / (s * 0.66)) ** 2) ** 2); r += e * (0.09 + 0.05 * np.sin(np.hypot(u, v * 1.25 + 5) * 1.35))
    for _ in range(26):                                                         # wiping arcs
        cx, cy, rad, w = *rng.random(2) * n, 90 + rng.random() * 260, 0.6 + rng.random()
        dx, dy = (x - cx + n / 2) % n - n / 2, (y - cy + n / 2) % n - n / 2; r += 0.05 * np.exp(-((np.hypot(dx, dy) - rad) / w) ** 2) * np.clip(np.sin(np.arctan2(dy, dx) * 2 + cx), 0, 1)
    dust = blur((rng.random((n, n)) > 0.9985) * 1.0, 0.8, 0.8); return r + np.clip(dust * 4, 0, 1) * 0.4


def carbon(n=384, tows=8):
    """2x2 twill. Warp and weft tilt different ways, so the weave turns light and dark as the lamps pass."""
    y, x = np.mgrid[0:n, 0:n] / n * tows; i, j = np.floor(x).astype(int), np.floor(y).astype(int); warp = (i + j) % 4 < 2; fx, fy = (x % 1) * 2 - 1, (y % 1) * 2 - 1
    run = np.where(warp, ((y - i) % 4 + 0) , ((x + j) % 4)); s = np.where(warp, (y + i) % 4, (x + j + 2) % 4) / 2 * 2 - 1       # -1..1 along a visible float
    fibre = noise(n, 0.5, 26) * 0.05; fibre2 = noise(n, 26, 0.5) * 0.05; across = np.where(warp, fx, fy); lay = np.sign(across) * np.abs(across) ** 3 * 0.42
    nx = np.where(warp, lay + 0.10 + fibre, s * 0.20); ny = np.where(warp, s * 0.20, lay + 0.10 + fibre2); nx, ny = blur(nx, 0.7, 0.7), blur(ny, 0.7, 0.7); l = np.sqrt(nx ** 2 + ny ** 2 + 1)
    return np.stack([nx / l, ny / l, 1 / l], 2) * 0.5 + 0.5, np.clip(np.where(warp, 0.80, 0.62) + (fibre + fibre2) * 1.2 - 0.25 * np.abs(across) ** 6, 0, 1)


def suede(n=384):
    """Nap: fine fuzz with soft patches where it was brushed the other way."""
    return np.clip(0.60 + noise(n, 0.7) * 0.10 + noise(n, 2.2) * 0.06 + np.tanh(noise(n, 26) * 1.6) * 0.07, 0, 1)


def make(out):
    ln, lr = leather(); bn, br = brushed(); got = {"leather_normal": save(f"{out}/leather_normal.webp", ln, 84), "leather_rough": save(f"{out}/leather_rough.webp", lr, 78),
        "brushed_normal": save(f"{out}/brushed_normal.webp", bn, 84), "brushed_rough": save(f"{out}/brushed_rough.webp", br, 78), "smudge_rough": save(f"{out}/smudge_rough.webp", smudge(), 80)}
    cn, ct = carbon(); got.update(carbon_normal=save(f"{out}/carbon_normal.webp", cn, 84), carbon_tone=save(f"{out}/carbon_tone.webp", ct, 80), suede_nap=save(f"{out}/suede_nap.webp", suede(), 74))
    print("TEXTURES", got); return got
