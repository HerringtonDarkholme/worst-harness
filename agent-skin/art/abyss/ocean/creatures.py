"""Living things, as distance fields. They look along +y here, -z in three.js. bl.sh creatures.py [names...] [look]
whale and beast: normal and colour maps from a dense mesh. The others: colour per vertex, _SKIN rgb (square root) + a glow.
_LIGHT: r how much the vertex moves (fins, arms), g occlusion."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []; LOOK = "look" in args; WANT = [a for a in args if a != "look"]; A_ = lambda *v: np.array(v, np.float32)
curve = lambda t, k: np.interp(t, k[::2], k[1::2]).astype(np.float32)
def soft(t, k): return (curve(t - 0.012, k) + curve(t, k) * 2 + curve(t + 0.012, k)) / 4


def wing(q, span, root, tip, sweep, thick, bend=0.0):
    """A fin in its own frame: x out along the span, y forward, z thickness. Leading edge swept back."""
    s = np.clip(q[..., 0] / span, 0, 1); c = mix(root, tip, s ** 1.1) * np.sqrt(np.clip(1.02 - s ** 6, 0.0, 1)); lead = root * 0.5 - sweep * s ** 1.4; y = (q[..., 1] - (lead - c * 0.5)) / np.maximum(c * 0.5, 1e-3); z = q[..., 2] - bend * s * s
    h = np.sqrt(np.clip(1 - y * y, 0, 1)) * thick * (1 - 0.75 * s) * (0.75 + 0.35 * y); return np.maximum(np.maximum((np.abs(y) - 1) * c * 0.5, np.abs(z) - h), np.maximum(q[..., 0] - span, -q[..., 0])) * 0.8


def frame(p, at, out, fwd):                                  # coordinates of p in a frame given by two directions
    o = np.array(out, float); o /= np.linalg.norm(o); f = np.array(fwd, float); f -= o * (f @ o); f /= np.linalg.norm(f); u = np.cross(o, f); return (p - np.array(at, np.float32)) @ np.stack([o, f, u], 1).astype(np.float32)


# ================================================================ blue whale, 26 m
WL = 13.0
WW = [0, .10, .015, .62, .05, 1.04, .11, 1.40, .2, 1.70, .32, 1.84, .43, 1.66, .55, 1.26, .66, .88, .76, .54, .86, .26, .94, .13, 1, .10]
WT = [0, .02, .03, .15, .1, .34, .17, .56, .22, .80, .3, 1.16, .38, 1.32, .5, 1.26, .62, 1.03, .75, .74, .86, .50, .94, .36, 1, .24]
WB = [0, -.14, .02, -.52, .06, -.98, .11, -1.38, .17, -1.68, .24, -1.86, .32, -1.86, .42, -1.60, .54, -1.14, .66, -.77, .78, -.50, .88, -.35, 1, -.2]
WT_ = lambda y: np.clip((WL - y) / (2 * WL), 0, 1); mouth = lambda t: 0.02 + 0.10 * np.sin(np.clip(t / 0.13, 0, 1) * 3.14) - 0.78 * sstep(0.10, 0.225, t)
FLIP = [((s * 1.45, 4.7, -0.95), (s * 0.80, -0.62, -0.62), (s * 0.35, 1, 0.1)) for s in (1, -1)]
def whale(p):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; t = WT_(y); w, a, b = soft(t, WW), soft(t, WT), soft(t, WB); jaw = sstep(0.235, 0.16, t); m = mouth(t); w = w * (1 + 0.12 * jaw * sstep(-0.04, 0.05, m - z)); c = (a + b) / 2; h = (a - b) / 2; n = 2.0 + 0.6 * jaw
    q = (np.abs(x / w) ** n + np.abs((z - c) / h) ** n) ** (1 / n); d = (q - 1) * np.minimum(w, h) * 0.9; d = np.maximum(d, np.abs(y) - WL + 0.05); d = d + 0.13 * np.exp(-((z - m) / 0.055) ** 2) * sstep(0.225, 0.20, t)       # mouth line
    d = smin(d, tube(p, [(0, 12.5, .06), (0, 10.4, .33), (0, 8.9, .52), (0, 7.9, .66)], [0.09, 0.13, 0.17, 0.2]), 0.16); d = smin(d, ball(p, (0, 7.9, 0.74), (0.24, 0.62, 0.20)), 0.35)      # ridge and blowhole guard
    ax = np.stack([np.abs(x), y, z], -1); d = smin(d, ball(ax, (1.62, 7.45, -0.22), (0.24, 0.52, 0.32)), 0.2); lid = np.linalg.norm((ax - A_(1.82, 7.45, -0.24)) * A_(1, 0.75, 1.15), axis=-1); d = d - 0.05 * np.exp(-((lid - 0.22) / 0.045) ** 2) + 0.03 * np.exp(-((lid - 0.32) / 0.03) ** 2); d = np.minimum(d, ball(ax, (1.77, 7.45, -0.24), 0.165))
    d = smin(d, wing(frame(p, (0, -6.35, 0.78), (0, -0.62, 0.80), (0, 1, 0)), 0.80, 0.95, 0.16, 0.50, 0.07), 0.16)                    # small dorsal fin
    for at, o, f in FLIP: d = smin(d, wing(frame(p, at, o, f), 4.3, 1.15, 0.22, 0.85, 0.20, 0.25), 0.32)
    return smin(d, wing(frame(ax, (0.0, -12.2, 0.02), (1, -0.32, 0.0), (0.3, 1, 0)), 4.0, 1.9, 0.18, 1.15, 0.15), 0.2)


def whale_skin(o):
    p = verts(o); n = norms(o); x, y, z = p.T; t = WT_(y); w = soft(t, WW); c = (soft(t, WT) + soft(t, WB)) / 2; ang = np.arctan2(np.abs(x) / w, -(z - c)); fin = np.zeros(len(p))
    for at, ou, f in FLIP: q = frame(p, at, ou, f); fin = np.maximum(fin, sstep(0.3, 1.3, q[:, 0]) * sstep(-0.55, -0.3, -np.abs(q[:, 2] - 0.013 * q[:, 0] ** 2)) * (np.abs(q[:, 1]) < 1.6))
    zone = sstep(0.60, 0.50, t) * sstep(0.02, 0.06, t) * (1 - fin) * sstep(-0.02, 0.16, mouth(np.minimum(t, 0.225)) - z - 1.5 * np.maximum(t - 0.2, 0))
    g = np.abs(((ang * 11.5 + 0.05 * np.sin(y * 0.9)) % 1) - 0.5) * 2; pleat = sstep(0.55, 1.0, g) * zone; f1, f2, f3 = fbm(p * 0.75, 5), fbm(p * 2.4 + 9, 4), fbm(p * 9, 3); push(o, -0.085 * pleat + (f2 - 0.5) * 0.02 * (1 - zone) + (f3 - 0.5) * 0.010)
    dark, mid, pale = A_(0.030, 0.056, 0.098), A_(0.085, 0.140, 0.205), A_(0.27, 0.34, 0.39); col = mix(dark, mid, sstep(0.40, 0.66, f1 * 0.6 + f2 * 0.45)[:, None]); col = mix(col, pale, sstep(0.50, 0.74, fbm(p * 2.6 + 30, 5))[:, None] * 0.28)
    belly = (sstep(-0.3, 0.9, -n[:, 2]) * sstep(0.62, 0.4, t) * sstep(0.44, 0.60, f1 * 0.5 + f2 * 0.5 + 0.12))[:, None]; col = mix(col, A_(0.36, 0.41, 0.42), belly * 0.7); col = mix(col, A_(0.40, 0.44, 0.44), (fin * sstep(-0.1, 0.6, -n[:, 2]) * 0.8)[:, None]); col = col * (1 - 0.62 * pleat)[:, None]
    scar = np.zeros(len(p)); R = np.random.default_rng(5)
    for i in range(46): s, cy, cz, a, L = R.choice([-1, 1]), R.uniform(-9, 11), R.uniform(-1.0, 1.2), R.normal(0, 0.35), R.uniform(0.4, 2.2); u = (y - cy) * math.cos(a) + (z - cz) * math.sin(a); v = -(y - cy) * math.sin(a) + (z - cz) * math.cos(a) - 0.10 * np.sin(u * 1.3 + i); scar = np.maximum(scar, np.exp(-(v / 0.016) ** 2) * sstep(-L, -L * 0.5, -np.abs(u)) * (np.sign(x) == s))
    col = mix(col, pale, scar[:, None] * 0.45); col = col * (1 - 0.75 * np.exp(-((z - mouth(np.minimum(t, 0.225))) / 0.07) ** 2) * sstep(-0.225, -0.20, -t))[:, None]; col = col * (0.8 + 0.4 * f3)[:, None]; e = np.linalg.norm(np.stack([np.abs(x) - 1.77, y - 7.45, z + 0.24], 1), axis=1); return np.where((e < 0.172)[:, None], A_(0.006, 0.007, 0.009), col)


# ================================================================ the animal, 46 m: a long, old, scarred fish that nobody has a name for
BL = 23.0; BW = [0, .25, .02, .85, .05, 1.30, .10, 1.62, .16, 1.62, .24, 1.85, .36, 1.70, .5, 1.35, .7, .82, .88, .36, 1, .10]; BT = [0, .15, .02, .62, .05, 1.0, .10, 1.42, .17, 1.72, .26, 2.15, .38, 2.0, .55, 1.5, .75, .95, .9, .48, 1, .14]; BB = [0, -.20, .02, -.60, .05, -.92, .10, -1.25, .17, -1.55, .27, -2.05, .4, -1.75, .55, -1.25, .75, -.75, .9, -.38, 1, -.12]
BT_ = lambda y: np.clip((BL - y) / (2 * BL), 0, 1); bite = lambda t: -0.10 - 0.42 * sstep(0.0, 0.05, t) + 0.30 * sstep(0.04, 0.125, t)
def beast(p):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; t = BT_(y); w, a, b = soft(t, BW), soft(t, BT), soft(t, BB); c, h = (a + b) / 2, (a - b) / 2; n = 2.15; q = (np.abs(x / w) ** n + np.abs((z - c) / h) ** n) ** (1 / n); d = (q - 1) * np.minimum(w, h) * 0.9; d = np.maximum(d, np.abs(y) - BL + 0.05); m = bite(t)
    head = sstep(0.135, 0.115, t); d = d + 0.16 * np.exp(-((z - m) / 0.055) ** 2) * head - 0.09 * np.exp(-((z - m + 0.17) / 0.10) ** 2) * head - 0.06 * np.exp(-((z - m - 0.19) / 0.12) ** 2) * head       # lips that do not quite close
    ax = np.stack([np.abs(x), y, z], -1); d = smax(d, -ball(ax, (1.42, 18.75, 0.62), (0.50, 0.62, 0.44)), 0.28); d = np.minimum(d, ball(ax, (1.20, 18.75, 0.62), 0.34)); d = smin(d, tube(ax, [(1.05, 19.6, 1.02), (1.40, 18.75, 1.10), (1.45, 17.7, 0.82)], [0.16, 0.24, 0.12]), 0.3)              # sunken eye below a heavy brow
    for i in range(6): yy = 14.4 - i * 0.62; s = y - yy + 0.28 * np.abs(z + 0.1); d = d + (0.17 * np.exp(-(s / 0.07) ** 2) - 0.11 * np.exp(-((s + 0.22) / 0.13) ** 2)) * sstep(1.35, 1.05, np.abs(z + 0.15)) * (np.abs(x) > 0.5)                                              # six gill slits with loose flaps
    dors = np.maximum(np.abs(x) - 0.05 - 0.10 * sstep(3.6, 2.0, z), np.maximum(z - (a + 0.95 * sstep(0.27, 0.36, t) * sstep(0.99, 0.86, t) * (0.70 + 0.30 * np.sin(y * 1.9) * noise(np.stack([y * 0.5, 0 * y, 0 * y], -1)))), -z)); d = smin(d, np.where(t > 0.26, dors, 9).astype(np.float32), 0.16)
    anal = np.maximum(np.abs(x) - 0.06, np.maximum(-z - (-b + 0.7 * sstep(0.5, 0.58, t) * sstep(0.99, 0.88, t)), z)); d = smin(d, np.where(t > 0.49, anal, 9).astype(np.float32), 0.14)
    for s in (1, -1): d = smin(d, wing(frame(p, (s * 1.55, 10.4, -0.9), (s * 0.75, -0.75, -0.45), (s * 0.4, 1, 0)), 3.4, 1.5, 0.35, 1.0, 0.16, 0.3), 0.3)
    return d


def beast_skin(o):
    p = verts(o); n = norms(o); x, y, z = p.T; t = BT_(y); f1, f2, f3 = fbm(p * 0.55, 5), fbm(p * 2.2 + 9, 4, True), fbm(p * 7, 3); fold = np.sin(y * 5.5 + 9 * noise(p * 0.6)) * sstep(0.10, 0.18, t) * sstep(0.5, 0.25, t); wr = 1 - np.abs(2 * noise(p * A_(1.1, 3.2, 1.6)) - 1); scar, rings = np.zeros(len(p)), np.zeros(len(p)); R = np.random.default_rng(3)
    for i in range(34): s = R.choice([-1, 1]); cy, cz, a, L = R.uniform(-14, 21), R.uniform(-0.6, 1.7), R.uniform(-0.5, 0.5), R.uniform(0.6, 2.6); u = (y - cy) * math.cos(a) + (z - cz) * math.sin(a); v = -(y - cy) * math.sin(a) + (z - cz) * math.cos(a) - 0.12 * np.sin(u * 1.5); scar = np.maximum(scar, np.exp(-(v / 0.045) ** 2) * (np.abs(u) < L) * (np.sign(x) == s) * (np.abs(x) > 0.3))
    for i in range(26): s = R.choice([-1, 1]); r = np.hypot(y - R.uniform(8, 21), z - R.uniform(-1.0, 1.4)); rings = np.maximum(rings, np.exp(-((r - R.uniform(0.10, 0.24)) / 0.03) ** 2) * (np.sign(x) == s) * (np.abs(x) > 0.3))      # marks of suckers
    push(o, 0.035 * fold - 0.05 * sstep(0.7, 1, wr) + (f2 - 0.5) * 0.06 + (f3 - 0.5) * 0.02 - 0.05 * scar + 0.02 * rings)
    col = mix(A_(0.040, 0.042, 0.046), A_(0.145, 0.135, 0.125), sstep(0.35, 0.68, f1 * 0.7 + f2 * 0.3)[:, None]); col = mix(col, A_(0.27, 0.25, 0.235), (sstep(-0.2, 0.8, -n[:, 2]) * 0.6)[:, None]); col = mix(col, A_(0.40, 0.36, 0.34), (np.maximum(scar, rings * 0.7) * 0.75)[:, None]); col = mix(col, A_(0.20, 0.09, 0.08), (np.exp(-((z - bite(t)) / 0.10) ** 2) * sstep(0.135, 0.11, t) * 0.55)[:, None]); lat = np.exp(-((z - 0.35 - 0.2 * t) / 0.05) ** 2) * (np.sin(y * 9) > 0.55) * sstep(0.14, 0.2, t); col = mix(col, A_(0.45, 0.45, 0.42), lat[:, None] * 0.6)
    col = col * (0.75 + 0.5 * f3)[:, None]; e = np.linalg.norm(np.stack([np.abs(x) - 1.20, y - 18.75, z - 0.62], 1), axis=1); return np.where((e < 0.36)[:, None], A_(0.30, 0.31, 0.27), col)


# ================================================================ small ones, one unit about a metre
def octopus(p, arms, spread, ear, drop):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; d = ball(p, (0, -0.10, 0.34), (0.34, 0.42, 0.40)); d = smin(d, ball(p, (0, 0.02, 0.02), (0.27, 0.27, 0.22)), 0.18); ax = np.stack([np.abs(x), y, z], -1); r = np.hypot(x, y); a = np.arctan2(y, x)
    web = np.abs(z - (-0.04 - drop * np.clip(r / spread, 0, 1.2) ** 1.7 + 0.05 * np.cos(a * arms) * r / spread)) - 0.020; web = np.maximum(web, r - spread * (0.80 + 0.16 * np.cos(a * arms))); d = smin(d, web, 0.10)
    for i in range(arms): t = i * 2 * math.pi / arms; u = np.linspace(0, 1, 8); d = smin(d, tube(p, [(math.cos(t) * spread * k * 1.12, math.sin(t) * spread * k * 1.12, -0.03 - drop * k ** 1.7 - (0.10 * math.sin(k * 5 + i * 1.3) * k)) for k in u], list(0.050 * (1 - u * 0.8))), 0.03)
    d = smin(d, ball(ax, (0.24, 0.20, 0.13), 0.075), 0.05); return smin(d, wing(frame(ax, (0.22, -0.10, 0.44), (0.90, -0.12, 0.40), (0, 0.45, 1)), ear, 0.36, 0.30, 0.02, 0.055, 0.10), 0.07)
dumbo = lambda p: octopus(p, 8, 0.60, 0.56, 0.34)
vampire = lambda p: octopus(p, 8, 0.82, 0.24, 0.62)
def oct_mask(p): r = np.hypot(p[:, 0], p[:, 1]); return np.where(p[:, 2] > 0.22, sstep(0.30, 0.6, np.abs(p[:, 0])), 0) + np.where(p[:, 2] < 0.12, sstep(0.18, 0.8, r), 0)
eye_at = lambda p, x, y, z: np.linalg.norm(np.stack([np.abs(p[:, 0]) - x, p[:, 1] - y, p[:, 2] - z], 1), axis=1)
def dumbo_skin(p): f = fbm(p * 6, 4)[:, None]; r = np.hypot(p[:, 0], p[:, 1]); c = mix(A_(0.50, 0.22, 0.17), A_(0.66, 0.42, 0.34), f); c = mix(c, A_(0.70, 0.50, 0.44), sstep(0.35, 0.8, r)[:, None] * 0.5); return np.where((eye_at(p, 0.265, 0.235, 0.13) < 0.062)[:, None], 0.004, c), np.zeros(len(p))
def vampire_skin(p): f = fbm(p * 6, 4)[:, None]; r = np.hypot(p[:, 0], p[:, 1]); c = mix(A_(0.16, 0.022, 0.018), A_(0.34, 0.06, 0.035), f); e = eye_at(p, 0.265, 0.235, 0.13); c = np.where((e < 0.068)[:, None], A_(0.10, 0.42, 0.62), c); return np.where((e < 0.035)[:, None], 0.004, c), np.where(e < 0.068, 0.35, sstep(0.80, 0.93, r) * (p[:, 2] < 0) * 0.9)


def teeth():                                                 # long and glassy, up and down
    out = []
    for i in range(9): s = (i / 8) * 1.9 - 0.95; tx, ty = math.sin(s) * 0.225, 0.11 + math.cos(s) * 0.33; h = 0.11 + 0.07 * ((i * 37) % 5) / 4; out += [([(tx, ty - 0.02, -0.14), (tx * 1.03, ty + 0.02, -0.12 + h)], [0.015, 0.003]), ([(tx * 0.95, ty - 0.05, 0.24), (tx, ty - 0.01, 0.22 - h * 0.85)], [0.014, 0.003])]
    return out
TEETH = teeth()
def angler(p):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; d = ball(p, (0, -0.05, 0.02), (0.30, 0.46, 0.37)); d = smin(d, ball(p, (0, 0.16, -0.13), (0.27, 0.36, 0.26)), 0.10); d = smin(d, tube(p, [(0, -0.35, 0.02), (0, -0.66, 0.03)], [0.17, 0.065]), 0.12)
    gape = np.abs(z - 0.05) - 0.165 * np.clip((y - 0.10) / 0.34, 0, 1); d = smax(d, -np.maximum(np.maximum(gape, 0.10 - y), np.abs(x) - 0.215), 0.025); ax = np.stack([np.abs(x), y, z], -1); d = smin(d, ball(ax, (0.205, 0.17, 0.235), 0.045), 0.03)
    for pts, rad in TEETH: d = np.minimum(d, tube(p, pts, rad))
    d = smin(d, tube(p, [(0, 0.18, 0.36), (0, 0.22, 0.50), (0, 0.31, 0.61), (0, 0.44, 0.68), (0, 0.58, 0.69), (0, 0.69, 0.65), (0, 0.74, 0.60)], [0.024, 0.017, 0.014, 0.012, 0.011, 0.011, 0.011]), 0.02); d = smin(d, ball(p, (0, 0.75, 0.58), (0.040, 0.040, 0.052)), 0.015)
    for at, o, f, L, w, tp in (((0, -0.62, 0.03), (0, -1, 0.0), (0, 0, 1), 0.30, 0.16, 0.34), ((0, -0.30, 0.30), (0, -0.7, 0.7), (0, 1, 0), 0.20, 0.20, 0.16), ((0, -0.36, -0.20), (0, -0.8, -0.6), (0, 1, 0), 0.15, 0.20, 0.16)): d = smin(d, wing(frame(p, at, o, f), L, w, tp, 0.0, 0.016), 0.03)
    return smin(d, wing(frame(ax, (0.26, -0.12, -0.06), (0.8, -0.6, 0), (0, 0, 1)), 0.17, 0.12, 0.17, 0, 0.012), 0.03)
def angler_skin(p):
    f = fbm(p * 8, 4)[:, None]; c = mix(A_(0.030, 0.022, 0.018), A_(0.10, 0.070, 0.050), f); y, z = p[:, 1], p[:, 2]; near = np.min([tube(p, a, b) for a, b in TEETH], axis=0); inside = (y > 0.08) & (np.abs(z - 0.05) < 0.16) & (np.hypot(p[:, 0] / 0.225, (y - 0.10) / 0.33) < 0.95); c = np.where(inside[:, None], A_(0.075, 0.018, 0.016), c); c = np.where(((near < 0.007) & (np.abs(z - 0.05) < 0.15))[:, None], A_(0.55, 0.52, 0.42), c); c = np.where((eye_at(p, 0.215, 0.18, 0.24) < 0.042)[:, None], A_(0.30, 0.36, 0.34), c); return c, np.where(np.linalg.norm(p - A_(0, 0.75, 0.58), axis=1) < 0.062, 1.0, 0)


def gulper(p):                                               # 6 long: a mouth with a tail
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; d = tube(p, [(0, 2.2, 0.12), (0, 1.4, 0.05), (0, 0, 0), (0, -1.5, 0), (0, -2.95, 0)], [0.16, 0.17, 0.11, 0.055, 0.008]); inn = ball(p, (0, 2.46, -0.01), (0.23, 0.72, 0.17)); d = smin(d, ball(p, (0, 2.45, 0.16), (0.20, 0.56, 0.10)), 0.08); d = smin(d, ball(p, (0, 2.24, -0.10), (0.27, 0.72, 0.27)), 0.16); d = smax(d, -inn, 0.05)
    ax = np.stack([np.abs(x), y, z], -1); d = smin(d, ball(ax, (0.10, 2.86, 0.21), 0.032), 0.02); return smin(d, np.maximum(np.abs(x) - 0.010, np.maximum(np.abs(z) - 0.17 * sstep(1.7, 1.0, y) * sstep(-2.9, -1.5, y) - 0.02, np.abs(y) - 2.9)), 0.05)
def gulper_skin(p): e = eye_at(p, 0.115, 2.87, 0.215); return mix(A_(0.020, 0.018, 0.022), A_(0.075, 0.060, 0.062), fbm(p * 5, 4)[:, None]), np.where(p[:, 1] < -2.7, 1.0, 0) + np.where(e < 0.034, 0.12, 0)


ARMS = [(math.cos(t), math.sin(t), k) for k, t in enumerate(np.arange(8) * 2 * math.pi / 8 + 0.3)]
def squid(p):                                                # 12 long, arms towards -y; the eye is what matters
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; d = tube(p, [(0, 6.2, 0), (0, 5.6, 0), (0, 5.0, 0), (0, 4.1, 0), (0, 3.2, 0), (0, 2.2, 0), (0, 1.3, 0)], [0.10, 0.34, 0.54, 0.74, 0.84, 0.86, 0.78]); ax = np.stack([np.abs(x), y, z], -1); d = smin(d, ball(p, (0, 0.35, 0), (0.74, 0.95, 0.66)), 0.22); d = smin(d, wing(frame(ax, (0.2, 5.0, 0), (1, 0.15, 0), (0, 1, 0)), 1.15, 1.9, 0.25, 0.4, 0.07), 0.1)
    for a, b, k in ARMS: L = 5.2 + 0.9 * math.sin(k * 2.1); u = np.linspace(0, 1, 9); d = smin(d, tube(p, [(a * (0.34 + 0.25 * q) + 0.28 * math.sin(q * 5 + k * 1.7) * q, -0.35 - q * L, b * (0.30 + 0.25 * q) + 0.28 * math.cos(q * 4.3 + k) * q) for q in u], list(0.17 * (1 - u) ** 0.8 + 0.018)), 0.07)
    rim = np.linalg.norm(ax - A_(0.66, 0.35, 0.08), axis=-1); return np.minimum(d - 0.05 * np.exp(-((rim - 0.36) / 0.06) ** 2), ball(ax, (0.50, 0.35, 0.08), 0.33))
def squid_skin(p): c = mix(A_(0.20, 0.050, 0.035), A_(0.42, 0.20, 0.15), fbm(p * 2.2, 5)[:, None]); return mix(c, A_(0.50, 0.38, 0.33), sstep(0.55, 0.75, fbm(p * 5 + 7, 4))[:, None] * 0.6), np.where(eye_at(p, 0.50, 0.35, 0.08) < 0.345, 1.0, 0)


def mermaid(p):                                              # only ever a dark shape against the light
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; d = ball(p, (0, 1.40, 0.02), (0.095, 0.125, 0.11)); d = smin(d, tube(p, [(0, 1.28, 0), (0, 1.12, -0.01)], [0.045, 0.06]), 0.03); d = smin(d, tube(p, [(0, 1.05, 0), (0, 0.84, 0), (0, 0.62, 0), (0, 0.42, 0), (0, 0.1, -0.02), (0, -0.4, -0.05), (0, -0.85, 0.02), (0, -1.15, 0.10)], [0.15, 0.13, 0.105, 0.165, 0.15, 0.10, 0.055, 0.035], 0.04, (2, 1.35)), 0.05)
    for pts in ([(0.15, 1.08, 0), (0.30, 1.25, 0.10), (0.42, 1.52, 0.16)], [(-0.15, 1.08, 0), (-0.27, 0.84, -0.03), (-0.34, 0.58, 0.02)]): d = smin(d, tube(p, pts, [0.045, 0.034, 0.024]), 0.03)
    ax = np.stack([np.abs(x), y, z], -1); d = smin(d, wing(frame(ax, (0, -1.12, 0.10), (0.75, -0.75, 0.05), (0.7, 0.7, 0)), 0.62, 0.22, 0.10, 0.02, 0.020), 0.05)
    for i in range(9): a = (i / 8 - 0.5) * 2; d = smin(d, tube(p, [(a * 0.07, 1.47, -0.06), (a * 0.16, 1.28, -0.14 - 0.03 * (i % 3)), (a * 0.26 + 0.05 * math.sin(i), 1.0, -0.20), (a * 0.36 + 0.10 * math.sin(i * 2), 0.68 - 0.1 * (i % 2), -0.18)], [0.05, 0.045, 0.030, 0.006]), 0.03)
    return d


def shark(p):                                                # 5 long, for the bright water: a clear shape against the light
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; t = np.clip((2.4 - y) / 4.6, 0, 1); w = soft(t, [0, .03, .05, .17, .15, .34, .3, .42, .45, .38, .65, .22, .85, .09, 1, .05]); a = soft(t, [0, .05, .05, .15, .15, .32, .3, .44, .45, .40, .65, .24, .85, .11, 1, .08]); b = soft(t, [0, -.02, .05, -.14, .15, -.32, .3, -.42, .45, -.36, .65, -.20, .85, -.09, 1, -.05]); c, h = (a + b) / 2, (a - b) / 2
    d = ((np.abs(x / w) ** 2.1 + np.abs((z - c) / h) ** 2.1) ** (1 / 2.1) - 1) * np.minimum(w, h) * 0.9; d = np.maximum(d, np.maximum(y - 2.38, -2.22 - y)); ax = np.stack([np.abs(x), y, z], -1); d = smin(d, wing(frame(p, (0, 0.55, 0.34), (0, -0.55, 0.85), (0, 1, 0)), 0.80, 0.80, 0.14, 0.25, 0.05), 0.07)
    d = smin(d, wing(frame(ax, (0.28, 0.75, -0.18), (0.92, -0.42, -0.30), (0, 1, 0)), 1.30, 0.72, 0.12, 0.35, 0.05, -0.1), 0.08); d = smin(d, wing(frame(p, (0, -2.05, 0.0), (0, -0.62, 0.80), (0, 1, 0.3)), 1.25, 0.55, 0.12, 0.25, 0.045), 0.05); d = smin(d, wing(frame(p, (0, -2.05, 0.0), (0, -0.55, -0.80), (0, 1, -0.3)), 0.70, 0.45, 0.12, 0.15, 0.04), 0.05)
    d = smin(d, wing(frame(p, (0, -1.15, 0.14), (0, -0.6, 0.8), (0, 1, 0)), 0.24, 0.28, 0.08, 0.05, 0.03), 0.04); d = smin(d, wing(frame(ax, (0.10, -0.75, -0.18), (0.8, -0.5, -0.5), (0, 1, 0)), 0.36, 0.30, 0.10, 0.08, 0.03), 0.04)
    for i in range(5): d = d + 0.018 * np.exp(-((y - 1.30 + i * 0.09 + 0.15 * np.abs(z)) / 0.018) ** 2) * (np.abs(z + 0.04) < 0.17) * (np.abs(x) > 0.15)
    return d
def shark_skin(p): f = fbm(p * 2.5, 4); z = p[:, 2]; e = sstep(-0.06, 0.10, z + (f - 0.5) * 0.25)[:, None]; c = mix(A_(0.62, 0.66, 0.66), A_(0.13, 0.18, 0.22), e) * (0.8 + 0.4 * f)[:, None]; return c, np.zeros(len(p))


SMALL = {"shark": (shark, shark_skin, (-1.7, -3.2, -0.85), (1.7, 2.6, 1.4), 0.024, 5200, lambda p: np.zeros(len(p))), "dumbo": (dumbo, dumbo_skin, (-0.85, -0.75, -0.75), (0.85, 0.75, 0.9), 0.011, 7000, oct_mask), "vampire": (vampire, vampire_skin, (-1.05, -1.05, -1.0), (1.05, 1.05, 0.9), 0.0125, 7000, oct_mask), "angler": (angler, angler_skin, (-0.5, -1.05, -0.5), (0.5, 0.95, 0.85), 0.0085, 7000, lambda p: sstep(0.35, 0.95, -p[:, 1])),
         "gulper": (gulper, gulper_skin, (-0.5, -3.05, -0.7), (0.5, 3.15, 0.45), 0.017, 4600, lambda p: sstep(-0.05, 0.55, -p[:, 2]) * (p[:, 1] > 1.4)), "squid": (squid, squid_skin, (-1.9, -7, -1.4), (1.9, 6.5, 1.4), 0.042, 8000, lambda p: sstep(0.3, 5, -p[:, 1])), "mermaid": (mermaid, lambda p: (np.full((len(p), 3), 0.03), np.zeros(len(p))), (-0.7, -1.75, -0.4), (0.7, 1.65, 0.35), 0.013, 3600, lambda p: np.clip((0.4 - p[:, 1]) / 2, 0, 1) + sstep(0.10, 0.18, -p[:, 2]) * (p[:, 1] > 0.5))}

fresh(); big = {"whale": (whale, whale_skin, (-6.2, -14.6, -4.4), (6.2, 13.2, 2.2), 0.05, 16000), "beast": (beast, beast_skin, (-4.6, -23.2, -3.4), (4.6, 23.2, 3.4), 0.075, 11000)}
for name, (f, skin, lo, hi, v, tris) in big.items():
    if WANT and name not in WANT: continue
    h = surface(name + "_hi", f, lo, hi, v); low = lower(h, name, tris); paint(h, "col", np.clip(skin(h), 0, 1))
    if LOOK: low.hide_render = True; e = (-21, 19, 3) if name == "whale" else (-15, 27, 3); look(f"{TMP}/{name}.png", e, (0, 3 if name == "whale" else 14, 0), fov=48, size=(1400, 700), attr="col", exposure=1.0); bpy.data.objects.remove(h); bpy.data.objects.remove(low); continue
    bake_maps(h, low, 1536 if name == "whale" else 1024, name, v * 2.2, q=(76, 78), ao=0.7); p = verts(low); bpy.data.objects.remove(h); m = np.zeros(len(p))
    for at, o, fw in (FLIP if name == "whale" else []): q = frame(p, at, o, fw); m = np.maximum(m, sstep(0.0, 4.3, q[:, 0]) * (np.abs(q[:, 2]) < 0.8) * (np.abs(q[:, 1]) < 2) * (np.sign(p[:, 0]) == np.sign(at[0])))
    g = Glb(); g.add(low, uv=True, extra={"_LIGHT": np.stack([m, np.ones(len(p))], 1)}); g.write(name); bpy.data.objects.remove(low)
small = [k for k in SMALL if not WANT or k in WANT]
if small:
    g = Glb(); obs = []
    for i, k in enumerate(small):
        f, skin, lo, hi, v, tris, mask = SMALL[k]; h = surface(k + "_hi", f, lo, hi, v); o = lower(h, k, tris); bpy.data.objects.remove(h); p = verts(o); c, e = skin(p); put(o, p + norms(o) * ((fbm(p * 7, 3) - 0.5) * 0.012)[:, None]); paint(o, "col", c); obs.append((k, o, np.concatenate([np.clip(c, 0, 1) ** 0.5, e[:, None]], 1), mask(p))); o.location = (0, i * 30, 0)
    if LOOK:
        for i, (k, o, *_) in enumerate(obs): r = {"gulper": 2.2, "squid": 5, "shark": 2.4}.get(k, 1); look(f"{TMP}/{k}.png", (-2.4 * r, i * 30 + 2.0 * r, 0.6 * r), (0, i * 30 + (1.2 if k == "gulper" else 0), 0.05), fov=42, size=(700, 520), attr="col", exposure=1.0)
    else:
        bpy.context.view_layer.update(); bake_vertices([q[1] for q in obs], samples=64, distance=0.5)
        for k, o, s, m in obs: o.location = (0, 0, 0); bpy.context.view_layer.update(); g.add(o, extra={"_LIGHT": np.stack([np.clip(m, 0, 1), bakes[o.name][:, 1]], 1), "_SKIN": s})
        g.write("creatures")
