"""Tiling detail textures, computed with numpy (no photo sources). Saved as WebP. Row 0 is v = 0."""
import bpy, os
import numpy as np

rng = np.random.default_rng(11)


def blur(a, sx, sy):
    """Periodic gaussian, so every result tiles."""
    fy, fx = np.fft.fftfreq(a.shape[0])[:, None], np.fft.fftfreq(a.shape[1])[None]
    return np.fft.ifft2(np.fft.fft2(a) * np.exp(-2 * np.pi ** 2 * ((fx * sx) ** 2 + (fy * sy) ** 2))).real


def noise(n, sx, sy=None):
    a = blur(rng.standard_normal((n, n)), sx, sy or sx); return (a - a.mean()) / a.std()


def normal(h, k):
    dx, dy = np.roll(h, 1, 1) - np.roll(h, -1, 1), np.roll(h, 1, 0) - np.roll(h, -1, 0)
    n = np.stack([dx * k, dy * k, np.ones_like(h)], 2); n /= np.linalg.norm(n, axis=2)[..., None]; return n * 0.5 + 0.5


def save(path, a, quality=88):
    a = np.clip(a, 0, 1); a = a if a.ndim == 3 else np.repeat(a[..., None], 3, 2); h, w = a.shape[:2]
    im = bpy.data.images.new("t", w, h, alpha=False, float_buffer=False); im.colorspace_settings.name = "Non-Color"
    px = np.ones((h, w, 4), np.float32); px[..., :3] = a; im.pixels.foreach_set(px.ravel())
    im.file_format = "WEBP"; im.filepath_raw = path; im.save(quality=quality); bpy.data.images.remove(im); return os.path.getsize(path)


def blast(n=512):
    """Bead-blasted metal: fine even dimples, faint clouds where the nozzle passed twice."""
    h = noise(n, 1.1) * 0.6 + noise(n, 2.4) * 0.5; return normal(h, 0.16), np.clip(0.62 + noise(n, 1.4) * 0.035 + noise(n, 34) * 0.045 + noise(n, 90, 22) * 0.03, 0, 1)


def composite(n=512):
    """Moulded ceramic composite: chopped fibre just under a matt skin. A tone map around 0.8."""
    fibres = np.zeros((n, n))
    for a in range(6):
        s = np.zeros((n, n)); k = rng.random((n, n)) > 0.9975; s[k] = rng.random(k.sum()); fy, fx = np.fft.fftfreq(n)[:, None], np.fft.fftfreq(n)[None]; t = a * np.pi / 6 + 0.2
        fibres += np.fft.ifft2(np.fft.fft2(s) * np.exp(-2 * np.pi ** 2 * (((fx * np.cos(t) + fy * np.sin(t)) * 7) ** 2 + ((fy * np.cos(t) - fx * np.sin(t)) * 0.6) ** 2))).real
    fibres /= fibres.std(); return np.clip(0.80 + fibres * 0.022 + noise(n, 0.8) * 0.012 + noise(n, 40) * 0.018, 0, 1)


def smudge(n=512):
    """Roughness of cover glass that has been wiped and touched. Mean about 0.5; scaled down by the material."""
    r = 0.42 + noise(n, 45) * 0.05 + noise(n, 14) * 0.025; y, x = np.mgrid[0:n, 0:n]
    for _ in range(6):
        cx, cy, t, s = *rng.random(2) * n, rng.random() * np.pi, 20 + rng.random() * 12; dx, dy = (x - cx + n / 2) % n - n / 2, (y - cy + n / 2) % n - n / 2; u, v = dx * np.cos(t) + dy * np.sin(t), -dx * np.sin(t) + dy * np.cos(t)
        r += np.exp(-((u / s) ** 2 + (v / (s * 0.66)) ** 2) ** 2) * (0.08 + 0.04 * np.sin(np.hypot(u, v * 1.25 + 5) * 1.35))
    for _ in range(20):
        cx, cy, rad, w = *rng.random(2) * n, 90 + rng.random() * 260, 0.8 + rng.random(); dx, dy = (x - cx + n / 2) % n - n / 2, (y - cy + n / 2) % n - n / 2; r += 0.04 * np.exp(-((np.hypot(dx, dy) - rad) / w) ** 2) * np.clip(np.sin(np.arctan2(dy, dx) * 2 + cx), 0, 1)
    return r


NAMES = ["blast_normal", "blast_rough", "composite_tone", "smudge_rough"]


def make(out):
    os.makedirs(out, exist_ok=True); bn, br = blast(); got = dict(blast_normal=save(f"{out}/blast_normal.webp", bn, 80), blast_rough=save(f"{out}/blast_rough.webp", br, 76), composite_tone=save(f"{out}/composite_tone.webp", composite(), 78), smudge_rough=save(f"{out}/smudge_rough.webp", smudge(), 78)); print("TEXTURES", got); return got
