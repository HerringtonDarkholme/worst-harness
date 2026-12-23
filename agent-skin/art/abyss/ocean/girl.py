"""Key the whale maid's drawing off its green ground: bl.sh girl.py PICTURE. The drawing itself is not changed."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
im = bpy.data.images.load(sys.argv[-1]); w, h = im.size; a = np.empty(w * h * im.channels, np.float32); im.pixels.foreach_get(a); c = a.reshape(h, w, -1)[::-1, :, :3].astype(np.float64)      # sRGB values, as drawn
bg = np.median(np.concatenate([c[:60, :200].reshape(-1, 3), c[-60:, -200:].reshape(-1, 3)]), 0); print("ground", bg)
over = lambda x: x[..., 1] - np.maximum(x[..., 0], x[..., 2])
def spread(v, m, n):                                    # carry values from where m is set outwards, n pixels
    v, m = v * m[..., None], m.astype(float)
    for _ in range(n):
        s = sum(np.roll(m, d, x) for d in (1, -1) for x in (0, 1)); t = sum(np.roll(v, d, x) for d in (1, -1) for x in (0, 1)); g = (m == 0) & (s > 0); v[g] = t[g] / s[g][:, None]; m[g] = 1
    return v, m
solid = over(c) < 0.0; near, _ = spread(c, solid, 6)                # the ink next to a mixed pixel tells how much green it would have by itself
e, f = over(c), np.minimum(over(near), 0); alpha = np.clip((over(bg) - e) / (over(bg) - f), 0, 1); alpha = np.where(solid, 1, alpha); alpha = sstep(0.03, 0.97, alpha) * 0.5 + np.clip((alpha - 0.03) / 0.94, 0, 1) * 0.5
F = np.where((alpha > 0.35)[..., None], (c - (1 - alpha)[..., None] * bg) / np.maximum(alpha, 0.35)[..., None], near); F[..., 1] = np.minimum(F[..., 1], np.maximum(F[..., 0], F[..., 2])); blue = F[..., 2] > F[..., 0]; F[..., 1] = np.where(blue, np.minimum(F[..., 1], (F[..., 0] + F[..., 2]) / 2 + 0.035), F[..., 1]); F = np.clip(F, 0, 1)      # green light painted into the hair itself
good = alpha > 0.5; far, m = spread(F, good, 24); F = np.where(good[..., None], F, far * (m > 0)[..., None] + (m == 0)[..., None] * np.array([0.2, 0.25, 0.5]))
pre = np.concatenate([F * alpha[..., None], alpha[..., None]], 2); n = 1024; W = round(w * n / h)
def fit(x, n, ax):                                       # area filter
    s = x.shape[ax]; t = np.linspace(0, s, n + 1); q = np.concatenate([np.zeros_like(np.take(x, [0], ax)), np.cumsum(x, ax)], ax); i = np.minimum(t.astype(int), s - 1); r = (t - i).reshape([-1 if k == ax else 1 for k in range(x.ndim)]); v = np.take(q, i, ax) * (1 - r) + np.take(q, i + 1, ax) * r; return np.diff(v, axis=ax) * n / s
pre = fit(fit(pre, n, 0), W, 1); al = pre[..., 3:]; col = np.where(al > 0.02, pre[..., :3] / np.maximum(al, 0.02), fit(fit(F, n, 0), W, 1)); webp("maid", np.concatenate([col, al], 2), 88)
for name, g in (("dark", (0.02, 0.09, 0.13)), ("white", (1, 1, 1)), ("red", (1, 0, 0))): png(f"{TMP}/maid-{name}.png", col * al + np.array(g) * (1 - al))
