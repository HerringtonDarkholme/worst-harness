"""Tiling surfaces: old hull steel, silt, living skin. Pure numpy, a few seconds."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
N = 1024; Y, X = np.mgrid[0:N, 0:N] / N; rng = np.random.default_rng(11)


def seams(rows, cols, w):
    """Welded plates, 0 away from a seam, 1 on it. Rows are laid like bricks."""
    y = Y * rows; r = np.floor(y); fy = np.minimum(y - r, 1 - (y - r)) / rows; x = X * cols + (r % 2) * 0.5; fx = np.minimum(x % 1, 1 - x % 1) / cols; ids = (r * 7 + np.floor(x) % cols * 3).astype(int) % 97
    return np.exp(-(np.minimum(fx, fy) / w) ** 2), rng.random(97)[ids]


# steel: one tile is 6 m. v is up on walls, so streaks run along v
line, plate = seams(3, 2, 0.0016); a = spectral(N, 1.5, 1, 2); b = spectral(N, 1.1, 2, 6); fine = spectral(N, 0.5, 3, 40); streak = spectral(N, 1.2, 4, 3, stretch=(1, 14)); streak2 = spectral(N, 0.9, 5, 10, stretch=(1, 22)); pits = spectral(N, 0.75, 6, 24)
rust = sstep(0.42, 0.66, a * 0.55 + streak * 0.35 + line * 0.16 + (plate - 0.5) * 0.16 + (b - 0.5) * 0.35 + 0.03); deep = sstep(0.5, 0.8, b * 0.5 + pits * 0.35 + streak2 * 0.3 - 0.05) * rust; run = sstep(0.56, 0.8, streak2) * (1 - rust)
c = lambda *v: np.array(v, np.float32)[None, None]; k = lambda m: m[..., None]
col = mix(c(0.115, 0.135, 0.130), c(0.20, 0.215, 0.195), k(sstep(0.3, 0.7, b))) * k(0.8 + plate * 0.4)      # paint that is left, chalky
col = mix(col, c(0.17, 0.082, 0.040), k(run * 0.65)); col = mix(col, mix(c(0.135, 0.062, 0.030), c(0.235, 0.112, 0.048), k(pits)), k(rust)); col = mix(col, c(0.045, 0.024, 0.016), k(deep * 0.85)); col *= k(0.72 + 0.56 * fine); col *= k(1 - line * 0.45)
h = rust * 0.5 * (0.6 + b) + pits * 0.42 + fine * 0.05 - deep * 0.7 + line * 0.7 + a * 0.6
webp("steel-c", np.clip(col, 0, 1) ** (1 / 2.2), 74); n = normals(h, 3.2); n[..., 2] = 0.35 + 0.5 * rust + 0.15 * fine; webp("steel-n", n, 50)       # blue: roughness, z is rebuilt in the shader

# silt: one tile is 5 m. Soft ripples, worm casts, small holes and nodules
warp = (spectral(N, 2.0, 20, 1, 9) - 0.5) * 0.35; rip = 0.5 + 0.5 * np.sin((Y * 17 + X * 3 + warp * 14) * 2 * np.pi); rip = rip ** 1.6 * sstep(0.35, 0.7, spectral(N, 2.2, 21, 1, 7)); lump = spectral(N, 1.7, 22, 3); grain = spectral(N, 0.35, 23, 90); h = rip * 0.28 + lump * 1.5 + grain * 0.07; tone = 0.8 + 0.4 * lump + (grain - 0.5) * 0.35
for i in range(520):
    cx, cy = rng.random(2); hole = i % 3 == 0; r = (0.0018 + 0.0035 * rng.random() ** 2) if hole else 0.0022 + 0.0085 * rng.random() ** 4; dx = (X - cx + 0.5) % 1 - 0.5; dy = (Y - cy + 0.5) % 1 - 0.5; q = np.hypot(dx, dy * (1 + rng.random() * 0.5)) / r
    if hole: h += -0.35 * np.exp(-q * q) + 0.14 * np.exp(-(q - 1.7) ** 2 * 2); tone *= 1 - 0.55 * np.exp(-q * q)
    else: m = np.clip(1 - q * q, 0, 1) ** 0.5; h += m * r * 55; tone = mix(tone, 0.55 + 0.4 * rng.random(), sstep(0, 0.3, m)); tone *= 1 - 0.3 * np.exp(-((q - 1.1) * 4) ** 2)
n = normals(h, 5.0); n[..., 2] = np.clip(tone * 0.5, 0, 1); webp("silt", n, 72)       # blue: tone

# skin: one tile is 2.2 m. Fine wrinkles, pores, scratches
M = 512; Y, X = np.mgrid[0:M, 0:M] / M; w1 = 1 - np.abs(2 * spectral(M, 1.35, 30, 4) - 1); w2 = 1 - np.abs(2 * spectral(M, 1.2, 31, 9, stretch=(1, 2.4)) - 1); por = spectral(M, 0.3, 32, 60); h = w1 ** 3 * -0.55 + w2 ** 4 * -0.5 + por * 0.22; mark = np.ones((M, M))
for i in range(46):
    p = rng.random(2); t = rng.random() * 6.28; L = 0.05 + 0.22 * rng.random(); bend = (rng.random() - 0.5) * 3
    s = np.linspace(0, 1, 60); xs = p[0] + np.cumsum(np.cos(t + bend * s)) / 60 * L; ys = p[1] + np.cumsum(np.sin(t + bend * s)) / 60 * L; m = np.zeros((M, M))
    for x, y in zip(xs, ys): dx = (X - x + 0.5) % 1 - 0.5; dy = (Y - y + 0.5) % 1 - 0.5; m = np.maximum(m, np.exp(-(dx * dx + dy * dy) / 0.0016 ** 2))
    h -= m * 0.5; mark = np.maximum(mark, 1 + m * (0.3 + 0.7 * rng.random()))
n = normals(h, 3.0); n[..., 2] = np.clip(0.5 * mark * (0.8 + 0.4 * w1), 0, 1); webp("skin", n, 72)

# rock: one tile is 5 m. Cracked beds, pits, and small colonies that glow in the deep (bright spots of the blue channel)
Y, X = np.mgrid[0:N, 0:N] / N; crack = 1 - np.abs(2 * spectral(N, 1.55, 40, 2, stretch=(1.6, 1)) - 1); fineC = 1 - np.abs(2 * spectral(N, 1.35, 41, 8) - 1); big = spectral(N, 1.9, 42, 2); pit = spectral(N, 0.7, 43, 22)
h = big * 2.4 - sstep(0.86, 1, crack) * 0.5 - sstep(0.9, 1, fineC) * 0.18 + pit * 0.42; tone = 0.32 + 0.5 * big + 0.35 * (pit - 0.5) - 0.25 * sstep(0.86, 1, crack); zone = sstep(0.52, 0.72, spectral(N, 1.8, 44, 2, 8)); spots = np.zeros((N, N))
for i in range(1500):
    cx, cy = rng.random(2) * N; px, py = int(cx), int(cy)
    if zone[py, px] < rng.random() * 0.9 + 0.1: continue
    r = N * (0.0012 + 0.0028 * rng.random() ** 3); w = int(r * 3) + 2; o = np.arange(-w, w + 1); at = np.ix_((o + py) % N, (o + px) % N); g = np.exp(-np.add.outer((o + py - cy) ** 2, (o + px - cx) ** 2) / r ** 2); spots[at] = np.maximum(spots[at], g); h[at] += g * 0.35
n = normals(h, 3.4); n[..., 2] = np.clip(np.clip(tone, 0.02, 0.62) + spots * 0.42, 0, 1); webp("rock", n, 66)
