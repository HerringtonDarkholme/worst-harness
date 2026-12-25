"""The submarine cabin, part by part. three.js frame: metres, y up, the pilot looks along -z.
Everything is laid out from the pilot's eye: `px` tells where a point lands in a 1440x810 view."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from lib import *

NODES, GEO = {}, {}                    # name -> node; (owner, material, name) -> [(Geo, ao weight)]
EYE, LOOK, FOV = np.array((0, 1.2, 0.35)), np.array((0, 1.25, -1.0)), 50
BALL, RAD = np.array((0, 1.15, 0.1)), 1.15                                       # the pressure dome
_f = (LOOK - EYE) / np.linalg.norm(LOOK - EYE); _r = np.array((1.0, 0, 0)); _u = np.cross(_r, _f)


def px(p, h=810):
    """Offset from the view centre in pixels: x right, y up. Column 2 is the depth."""
    d = np.atleast_2d(p) - EYE; z = d @ _f; k = h / 2 / math.tan(math.radians(FOV / 2)); return np.stack([d @ _r / z * k, d @ _u / z * k, z], 1)


def node(name, parent=None, m=None, pos=(0, 0, 0), rot=(0, 0, 0), moving=False):
    m = xf(pos, rot) if m is None else m; p = NODES.get(parent); NODES[name] = dict(parent=parent, local=m, world=(p["world"] @ m) if p else m, moving=moving or bool(p and p["moving"])); return name


def add(owner, mat, g, pos=(0, 0, 0), rot=(0, 0, 0), ao=1.0, name=None):
    """Static geometry is merged per material in world space; moving nodes and run-time faces keep their own frame."""
    g = g.at(pos, rot); n = NODES.get(owner)
    if g.uv is None: g.box_uv()
    if name: key = (owner, mat, name)
    elif n and not n["moving"]: key = (None, mat, None); m = np.array(n["world"]); g.v = g.v @ m[:3, :3].T + m[:3, 3]
    else: key = (owner, mat, None)
    GEO.setdefault(key, []).append((g, ao))


def nrm_of(q): t = np.roll(q, -1, 0) - np.roll(q, 1, 0); t = np.stack([t[:, 1], -t[:, 0]], 1); return t / np.linalg.norm(t, axis=1)[:, None]
def loft(stations, angle=40): return grid([np.column_stack([q, np.broadcast_to(z, len(q))]) for q, z in stations], True, None, angle, flip=True)
def quad(w, h): return Geo([(-w / 2, -h / 2, 0), (w / 2, -h / 2, 0), (w / 2, h / 2, 0), (-w / 2, h / 2, 0)], [[0, 1, 2, 3]])
def disc(r, n=64): return Geo([(0, 0, 0)] + [(math.cos(a) * r, math.sin(a) * r, 0) for a in np.arange(n) / n * TAU], [[0, i + 1, (i + 1) % n + 1] for i in range(n)])


# ------------------------------------------------------------------ the console surface: s across, v up the slope, h out of it
LEAN = math.radians(33); N0, U0 = np.array((0, math.sin(LEAN), math.cos(LEAN))), np.array((0, math.cos(LEAN), -math.sin(LEAN)))
C0 = np.array((0, 0.9444, -0.380)); WRAP = np.array((0, math.sin(math.radians(19)), math.cos(math.radians(19))))   # bends nearly along the line of sight, so it wraps the pilot and stays low
GLASS = 0.0402                                                                   # half height of the black glass
def ease(s, a, k): x = max(0, min(abs(s), 0.80) - a); return k * x * x + 2 * k * x * max(0, abs(s) - 0.80), 2 * k * x   # a parabola that starts at a and runs straight after 0.8; value and slope
def bend(s): (p, q), (u, v) = ease(s, 0, 0.22), ease(s, 0.44, 0.75); return p + u, math.copysign(q + v, s)      # plan curve: it closes in on the pilot at the ends
def rise(s): p, q = ease(s, 0.54, 1.3); return p, math.copysign(q, s)            # and sweeps up into the hull


def on(s, v, h=0.0):
    (b, bs), (r, rs) = bend(s), rise(s); t = np.array((1.0, rs, 0)) + WRAP * bs; n = np.cross(t, U0); n /= np.linalg.norm(n); return C0 + np.array((s, r, 0)) + WRAP * b + U0 * v + n * h


def frame(s, v=0.0, h=0.0):
    n = on(s, v, 1) - on(s, v, 0); x = np.array((1.0, 0, 0)) + WRAP * bend(s)[1] + np.array((0, rise(s)[1], 0)); x -= n * (x @ n); x /= np.linalg.norm(x); y = np.cross(n, x); M = np.eye(4); M[:3, 0], M[:3, 1], M[:3, 2], M[:3, 3] = x, y, n, on(s, v, h); return Matrix(M)


GAP = [(-0.0014, 0), (-0.0008, 0.0004), (-0.0006, 0.0050), (0.0006, 0.0050), (0.0008, 0.0004), (0.0014, 0)]   # a panel gap: rolled edge, 1.2 mm of dark


def columns(a, b, gaps=(), step=0.02):
    """Positions along a run and how far each one is sunk by a panel gap."""
    q = [(x, 0) for x in np.linspace(a, b, max(2, int((b - a) / step) + 1)) if all(abs(x - g) > 0.002 for g in gaps)] + [(g + d, k) for g in gaps if a < g < b for d, k in GAP]; q.sort(); return q


def sunk(prof):
    p = np.asarray(prof, float); t = np.gradient(p, axis=0); n = np.stack([-t[:, 1], t[:, 0]], 1); return p, n / np.maximum(np.linalg.norm(n, axis=1), 1e-9)[:, None]


def strip(mat, prof, a, b, gaps=(), ao=1.0, angle=32):
    """Section (v, h), listed from the pilot's side up, drawn along the console. v counts from the edge of the glass, whose sign it takes."""
    p, n = sunk([(v + np.sign(v) * (GLASS - 0.044), h) for v, h in prof]); c = columns(a, b, gaps); add(None, mat, grid([[on(s, *(q - m * k)) for s, k in c] for q, m in zip(p, n)], angle=angle), ao=ao)


def fan(s, v): return s * (1 + 0.72 * v * (U0 @ _f) / 0.69)
# the glass leans away, so straight columns would look slanted at the ends; the layout is fanned to stand nearly upright from the seat


def patch(s0, s1, v0, v1, h, uv01=False, nx=None):
    xs = np.linspace(s0, s1, nx or max(2, int((s1 - s0) / 0.012) + 1)); vs = np.linspace(v0, v1, 3); return grid([[on(fan(s, v), v, h) for s in xs] for v in vs], uv=(np.linspace(0, 1, len(xs)), np.linspace(0, 1, 3)) if uv01 else None, angle=70)


# ------------------------------------------------------------------ console
TIP = 0.640; END = [(0.590, -GLASS), (TIP, 0.004), (0.604, GLASS)]                 # the sheet runs out of a 16:9 view; its ends only show on very wide screens
OUT = fillet(np.array(END + [(-x, y) for x, y in END[::-1]]), 0.024, 9); _right = OUT[OUT[:, 0] > 0.3]; _right = _right[np.argsort(_right[:, 1], kind="stable")]
end = lambda v: float(np.interp(v, _right[:, 1], _right[:, 0]))
FACES = {"gauges": (-0.4600, -0.3100), "dive": (-0.2980, -0.1220), "touch": (-0.1100, 0.1430), "mode": (0.1540, 0.2150), "model": (0.2950, 0.3560)}
FACE_V, KNOB, PADS, PAD = 0.0370, 0.2550, {"deny": 0.3885, "allow": 0.4355}, (0.0400, 0.0480)


def console():
    full = 1.04; far = (-0.90, 0.90)
    # brow, from the glass up: graphite bevel, slot with the light line, ceramic edge that rolls over to the back
    strip("graphite", [(0.0448, -0.0040), (0.0448, 0.0000), (0.0452, 0.0005), (0.0492, 0.0026), (0.0496, 0.0026), (0.0498, 0.0010)], -full, full, far, 0.9)
    strip("black", [(0.0496, 0.0012), (0.0516, 0.0012)], -full, full, (), 0.2)
    strip("line", [(0.0500, 0.0012), (0.0501, 0.0021), (0.0511, 0.0024), (0.0512, 0.0012)], -0.700, 0.700, (), 0.05)
    strip("ceramic", [(0.0514, 0.0010), (0.0514, 0.0032), (0.0518, 0.0038), (0.0567, 0.0062), (0.0582, 0.0066), (0.0598, 0.0062), (0.0609, 0.0046), (0.0628, -0.0020), (0.0642, -0.0120)], -full, full, far, 1.0)
    strip("graphite", [(0.0638, -0.0100), (0.0662, -0.0500), (0.0712, -0.1600)], -full, full, (), 0.3)
    # the sheet floats: a thin titanium leading edge, a shadow gap under it, then a soft ceramic body
    strip("titanium", [(-0.0468, -0.0036), (-0.0470, -0.0010), (-0.0468, 0.0006), (-0.0463, 0.0011), (-0.0453, 0.0011), (-0.0450, 0.0007), (-0.0450, -0.0040)], -full, full, (), 0.8)
    strip("black", [(-0.0520, -0.0100), (-0.0440, -0.0034)], -full, full, (), 0.4); strip("black", [(0.0435, -0.0030), (0.0455, -0.0030)], -full, full, (), 0.2)
    strip("ceramic", [(-0.1150, -0.1500), (-0.1120, -0.0900), (-0.1040, -0.0500), (-0.0930, -0.0270), (-0.0810, -0.0130), (-0.0700, -0.0062), (-0.0600, -0.0034), (-0.0535, -0.0030), (-0.0514, -0.0036), (-0.0504, -0.0052), (-0.0502, -0.0100)], -full, full, far, 1.0, 50)
    # the sheet's surround on very wide screens
    G = GLASS; rows = [(-G, 0.0045), (-G, 0.0005), (0.0006 - G, 0)] + [(v, 0) for v in np.linspace(-0.034, 0.034, 9)] + [(G - 0.0006, 0), (G, 0.0005), (G, 0.0045)]
    for sx in (-1, 1):
        cols = [(0, 0.0045), (0, 0.0005), (0.0006, 0), (0.006, 0), (0.014, 0), (0.026, 0)] + [(x - TIP, k) for x, k in columns(TIP + 0.05, full, (0.90,))]; run = lambda v, d: (lambda a: a + (TIP + 0.0016 - a) * min(1, d / 0.05) + d)(end(v) + 0.0016)
        add(None, "graphite", grid([[on(sx * run(v, d), v, 0.0012 - max(k, w)) for d, k in cols] for v, w in rows], angle=32, flip=sx < 0))


def displays():
    # one sheet: true black behind, a cover that only adds what it reflects, a fine polished rim
    vs = GLASS * np.sin(np.linspace(-PI / 2, PI / 2, 21)); ts = np.linspace(-1, 1, 121); sheet = lambda h: grid([[on(t * end(v), v, h) for t in ts] for v in vs], angle=70)
    add(None, "screen", sheet(0.0)); add(None, "glass", sheet(0.0009)); Q = np.concatenate([[a + (b - a) * t for t in np.linspace(0, 1, max(1, int(np.linalg.norm(b - a) / 0.015)), endpoint=False)] for a, b in zip(OUT, np.roll(OUT, -1, 0))]); n = nrm_of(Q)
    ring = lambda d, h: [on(s, v, h) for s, v in Q + n * d]; add(None, "black", grid([ring(0, 0.0009), ring(0.0003, 0.0006), ring(0.0005, -0.0002), ring(0.0005, -0.0040)], True, None, 30, flip=True), ao=0.2)      # bare edge of the sheet, no rim
    for name, (a, b) in FACES.items(): add(None, f"face_{name}", patch(a, b, -FACE_V, FACE_V, 0.0003, True), name=f"face_{name}")
    hair = lambda s, v0, v1, w: add(None, "etch", patch(s - w / 2, s + w / 2, v0, v1, 0.0006, nx=2), ao=0.05)
    for s in (-0.3040, -0.1160, 0.1485, 0.3622): hair(s, -0.0110, 0.0110, 0.0006)
    for name in ("mode", "model"): a, b = FACES[name]; q = node(f"glow_{name}", None, moving=True); add(q, "glow", patch(a + 0.006, b - 0.006, -0.0386, -0.0378, 0.0007), ao=0.05)


def knurl(r, z0, z1, n, depth, ch):
    """Straight knurl with chamfered ends."""
    m = n * 4; a = np.arange(m) / m * TAU; w = np.array([0, 0.6, 1, 0.6])[np.arange(m) % 4]; ring = lambda rr, z, k: [((rr - depth * k * (1 - w[i])) * math.cos(t), (rr - depth * k * (1 - w[i])) * math.sin(t), z) for i, t in enumerate(a)]
    return grid([ring(r - ch, z1, 0), ring(r - ch * 0.2, z1 - ch * 0.8, 1), ring(r, z1 - ch * 1.4, 1), ring(r, z0 + ch, 1), ring(r - ch * 0.7, z0, 0)], True, None, 28, flip=True)


def dial():
    """Low titanium dial: a finely knurled ring turns, the round black display in it lies flush and stays upright."""
    b = node("dial", None, frame(KNOB, -0.0010, 0.0006)); R, H = 0.0305, 0.0072; e = 0.0272
    q = node("glow_effort", b, moving=True); add(q, "glow", lathe([(R + 0.0014, 0.0006), (R + 0.0022, 0.0006)], 96, 30).flip(), ao=0.05)
    add(b, "black", lathe([(R - 0.002, 0.0016), (R - 0.002, 0.0002), (R + 0.0004, 0.0002)], 72, 30), ao=0.3)
    add(b, "screen", disc(e, 96), (0, 0, H - 0.0003)); add(b, "face_knob", disc(0.0264).plane_uv(0.0528, 0.0528), (0, 0, H - 0.0002), name="face_knob"); add(b, "glass", disc(e, 96), (0, 0, H - 0.0001), ao=0.05)
    k = node("knob", b, moving=True)
    add(k, "titanium", lathe([(e, H - 0.0010), (e, H - 0.0002), (e + 0.0002, H), (R - 0.0011, H), (R - 0.0007, H - 0.0003)], 144, 24, spun=True)); add(k, "titanium", knurl(R, 0.0014, H - 0.0003, 132, 0.00036, 0.0007)); add(k, "titanium", lathe([(R - 0.0005, 0.0015), (R - 0.0018, 0.0010)], 144, 24, spun=True))
    add(k, "mark", rbox(0.0009, 0.0018, 0.0003, 0.0001, 1), (0, (e + R - 0.001) / 2, H + 0.0001), ao=0.05)


def pads():
    """Answer keys: black glass, slightly dished, lost in the sheet until they are lit from below. They rise along their own z."""
    w, h = PAD; dish = [(0.0004, 0.0), (0.0012, 0.00012), (0.0030, -0.00010), (0.0070, -0.00065), (0.0120, -0.00100), (0.0180, -0.00115)]
    for name, s in PADS.items():
        bay = node(f"bay_{name}", None, frame(s, 0, 0.0011)); O = resample(rrect(w, h, 0.0050, n=8), 120); O[:, 0] = fan(s + O[:, 0], O[:, 1]) - s; n = nrm_of(O); at = lambda d: O * (1 - 2 * d / np.array((w, h)))
        top = lambda up: loft([(at(d), z + up) for d, z in dish[::-1]], 80) + fill(at(dish[-1][0]), dish[-1][1] + up)
        p = node(f"pad_{name}", bay, moving=True); add(p, "screen", top(0).box_uv() + loft([(at(0.0004), 0.0), (O, -0.0004), (O, -0.0012)]).box_uv()); add(p, "glass", top(0.0007).box_uv(), ao=0.05); add(p, f"key_{name}", top(0.0002).plane_uv(w, h), ao=0.05)
        add(p, f"skirt_{name}", loft([(O - n * 0.0002, -0.0012), (O - n * 0.0002, -0.0066)]), ao=0.05); m = f"mark_{name}"; z = -0.0008; t = 0.0021; bar = lambda q: fill([(x, y) for x, y in q], z)
        if name == "deny": c, l = t / 2, 0.0068; k = math.sqrt(0.5); add(p, m, fill([((x - y) * k, (x + y) * k) for x, y in ((l, -c), (l, c), (c, c), (c, l), (-c, l), (-c, c), (-l, c), (-l, -c), (-c, -c), (-c, -l), (c, -l), (c, -c))], z), ao=0.05)
        else: q = np.array([(-0.0080, 0.0002), (-0.0026, -0.0052), (0.0082, 0.0066)]); d0, d1 = (q[1] - q[0]) / np.linalg.norm(q[1] - q[0]), (q[2] - q[1]) / np.linalg.norm(q[2] - q[1]); n0, n1 = np.array((-d0[1], d0[0])), np.array((-d1[1], d1[0])); mt = (n0 + n1) / (1 + n0 @ n1); add(p, m, fill([q[0] - n0 * t / 2, q[1] - mt * t / 2, q[2] - n1 * t / 2, q[2] + n1 * t / 2, q[1] + mt * t / 2, q[0] + n0 * t / 2], z), ao=0.05)


# ------------------------------------------------------------------ dome, ring and hull
WIDE, TALL = 0.980, 0.680                                                        # the opening seen from the eye, as tangents: it crosses the corners of a 16:9 view
AZ, EL = math.radians(60), (math.radians(-42), math.radians(52))                 # what the dome's uv covers, seen from the centre of the ball


HOOD = 0.336                                                                     # where the hull comes down over the roof window


def opening(m=360):
    """Outline of the dome opening in tangents: an ellipse, cut at the upper right by the hood."""
    a = np.linspace(0, TAU, 720, endpoint=False); E = np.stack([WIDE * np.cos(a), TALL * np.sin(a)], 1); foot, top = (0.235, HOOD), (0.085, 0.70); t = math.asin(HOOD / TALL); keep = lambda p: not (p[1] > HOOD and p[0] > foot[0] + (p[1] - HOOD) / (top[1] - HOOD) * (top[0] - foot[0])); i = [k for k in range(720) if keep(E[k])]
    s = next(k for k in range(1, len(i)) if i[k] - i[k - 1] > 1); ring = np.vstack([E[i[s:] + i[:s]], np.linspace((WIDE * math.cos(t), HOOD), foot, 60)[1:-1], np.linspace(foot, E[i[s]], 40)[:-1]]); q = resample(ring, m * 4)
    f = np.fft.fft(q, axis=0) * np.exp(-2 * PI ** 2 * (np.fft.fftfreq(m * 4)[:, None] * 34) ** 2); return resample(np.fft.ifft(f, axis=0).real, m)


def cast(x, y):
    d = _f + _r * x + _u * y; d /= np.linalg.norm(d); o = EYE - BALL; b = o @ d; return EYE + d * (-b + math.sqrt(b * b - o @ o + RAD * RAD))


def dome():
    nu, nv = 97, 73; u, v = np.linspace(0, 1, nu), np.linspace(0, 1, nv); P = [[BALL + RAD * np.array((math.cos(e) * math.sin(a), math.sin(e), -math.cos(e) * math.cos(a))) for a in (u * 2 - 1) * AZ] for e in EL[0] + v * (EL[1] - EL[0])]
    g = grid(P, uv=(u, v), angle=80); q = px(g.v) / (405 / math.tan(math.radians(25))); inside = lambda n, c: (lambda t: (t[0] / WIDE) ** 2 + (t[1] / TALL) ** 2 < 1.17 and not (t[0] > 0.30 and t[1] > HOOD + 0.07))(px(c)[0] / 868.5)
    add(None, "dome", g.split(inside)[0], name="dome")


def ring():
    H = opening(); m = len(H); phi = np.arctan2(H[:, 1] / TALL, H[:, 0] / WIDE); joints = [int(np.argmin(abs(np.angle(np.exp(1j * (phi - math.radians(d))))))) for d in (0, 128, 180, 230, 310)]; R = np.array([cast(*q) for q in H])
    T = np.roll(R, -1, 0) - np.roll(R, 1, 0); T /= np.linalg.norm(T, axis=1)[:, None]; I = (BALL - R) / RAD; B = np.cross(I, T); B /= np.linalg.norm(B, axis=1)[:, None]; B *= np.sign(B[0] @ (R[0] - cast(0, 0)))
    # panel gaps across the ring: extra stations either side of each joint
    st = []
    for i in range(m): st += [(i, d, k) for d, k in GAP] if i in joints else [(i, 0, 0)]
    def hoop(mat, prof, ao=0.7, cut=True, angle=32):
        p, n = sunk(prof); add(None, mat, grid([[R[i] + T[i] * d + B[i] * (q - w * k * cut)[0] + I[i] * (q - w * k * cut)[1] for i, d, k in st] for q, w in zip(p, n)], True, None, angle, flip=True), ao=ao)
    hoop("rubber", [(-0.0050, 0.0000), (-0.0046, 0.0022), (-0.0030, 0.0036), (0.0002, 0.0040)], cut=False)
    hoop("titanium", [(0.0002, 0.0020), (0.0003, 0.0058), (0.0008, 0.0064), (0.0022, 0.0066), (0.0026, 0.0060), (0.0027, 0.0040)], 0.5)
    hoop("line", [(0.0026, 0.0056), (0.0040, 0.0056)], 0.05, False); hoop("graphite", [(0.0040, 0.0040), (0.0040, 0.0076), (0.0048, 0.0086), (0.0290, 0.0150), (0.0304, 0.0148), (0.0312, 0.0130), (0.0312, 0.0070)])
    # hull lining from the ring back past the pilot
    pw = lambda x, e: np.sign(x) * abs(x) ** e; hull = lambda z, i, k=1.0: np.array((1.02 * k * pw(math.cos(phi[i]), 0.8), 1.12 + 0.93 * k * pw(math.sin(phi[i]), 0.8), z))
    path = [catmull([R[i] + B[i] * 0.0335 + I[i] * 0.0180, (R[i] + B[i] * 0.12 + I[i] * 0.05) * 0.6 + hull(-0.36, i, 0.98) * 0.4, hull(-0.05, i), hull(0.5, i), hull(1.1, i)], 41) for i in range(m)]; path = np.array(path); W = np.array(NODES["roof"]["world"]); q = (path - W[:3, 3]) @ W[:3, :3]; near = lambda x, a, b: 1 - np.clip((np.abs(x) - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((np.abs(x) - a) / (b - a), 0, 1))
    path = path + W[:3, 2] * (near(q[..., 0], 0.200, 0.36) * near(q[..., 1], 0.12, 0.28) * near(q[..., 2], 0.08, 0.25) * (-0.0030 - q[..., 2]))[..., None]; a = R + B * 0.0325 + I * 0.0060; ax = np.array((0, 1.12, 0))
    out = np.array([(path[:, j] - ax) * (1, 1, 0) for j in range(path.shape[1])]).transpose(1, 0, 2); out /= np.linalg.norm(out, axis=2)[..., None]; seam = {14: "gap", 24: "gap"}; rows = [(None, 0, 0)] + [(0, 0, 0)]
    for j in range(1, path.shape[1]): rows += [(j, d, k) for d, k in GAP] if j in seam else [(j, 0, 0)]
    def at(j, d, k, i, e, s):
        if j is None: return a[i] + T[i] * e
        t = path[i, min(j + 1, 40)] - path[i, max(j - 1, 0)]; t /= np.linalg.norm(t); return path[i, j] + t * d + T[i] * e + out[i, j] * max(k, s)
    lining = grid([[at(j, d, k, i, e, s) for i, e, s in st] for j, d, k in rows], True, None, 35, flip=True); M = np.linalg.inv(np.array(NODES["roof"]["world"]))
    hole = lambda n, c: (lambda q: abs(q[0]) < PLATE[0] - 0.012 and PLATE[1] + 0.012 < q[1] < PLATE[2] - 0.012 and abs(q[2]) < 0.03)(M[:3, :3] @ c + M[:3, 3]); add(None, "shell", lining.split(hole)[1], ao=0.35)


# ------------------------------------------------------------------ roof window: a viewport set deep into the hood
ROOF_W, ROOF_H, SEEN = 0.3080, 0.0760, (0.4660, 0.3985); PLATE = (0.196, -0.062, 0.120)          # SEEN: its centre in tangents


def roof_frame():
    """The hood leans out over the pilot. Its plane passes just inside the ring under the window."""
    rx, ry = 0.50, -0.36; m = xf((0, 0, 0), (rx, ry, 0)); n = np.array(m)[:3, 2]; r = cast(SEEN[0], HOOD); inn = (BALL - r) / RAD; up = np.cross(np.cross(inn, (0, 1, 0)), inn); p = r + up / np.linalg.norm(up) * 0.034 + inn * 0.021
    d = _f + _r * SEEN[0] + _u * SEEN[1]; c = EYE + d * (((p - EYE) @ n) / (d @ n)); return Matrix.Translation(c) @ m


def roof():
    O = resample(rrect(ROOF_W, ROOF_H, 0.0150, n=10), 160); n = nrm_of(O); g = lambda d: O + n * d; a, b0, b1 = PLATE
    # hood panel with a true opening, then the way in: soft shoulder, deep bevel, titanium retaining ring, thick acrylic, the view
    out = fillet([(-a, b0), (a, b0), (a, b1), (-a, b1)], 0.022, 8); add("roof", "graphite", shape(out, [g(0.0165)], 0.0060, 0.0010, 3), (0, 0, -0.0050))
    add("roof", "ceramic", loft([(g(0.0020), -0.0200), (g(0.0030), -0.0180), (g(0.0120), -0.0030), (g(0.0132), -0.0010), (g(0.0144), -0.0002), (g(0.0154), -0.0004), (g(0.0158), -0.0014), (g(0.0158), -0.0060)], 38))
    add("roof", "titanium", loft([(g(0.0000), -0.0220), (g(0.0000), -0.0188), (g(0.0004), -0.0184), (g(0.0020), -0.0184), (g(0.0024), -0.0190), (g(0.0024), -0.0210)], 30), ao=0.6)
    add("roof", "acrylic", loft([(g(-0.0012), -0.0420), (g(0.0), -0.0205)]), ao=0.05); add("roof", "acrylic_rim", loft([(g(-0.0014), -0.0204), (g(0.0002), -0.0204)]), ao=0.05); add("roof", "glass", fill(g(0.0), -0.0202), ao=0.05)
    add("roof", "screen", fill(g(0.0), -0.0425)); add("roof", "face_roof", fill(O, -0.0420).plane_uv(ROOF_W, ROOF_H), name="face_roof")


def build_all():
    node("roof", None, roof_frame()); dome(); ring(); console(); displays(); dial(); pads(); roof(); return NODES, GEO


def report():
    """Where every face lands at 1440x810, and how much of it the narrowest view keeps."""
    show = lambda t, P: (lambda q: print(f"PX {t:12s} x {q[:, 0].min() + 720:6.0f}..{q[:, 0].max() + 720:6.0f}  up {q[:, 1].min() + 405:5.0f}..{q[:, 1].max() + 405:5.0f}   size {np.ptp(q[:, 0]):4.0f} x {np.ptp(q[:, 1]):3.0f}   ndc x at 3:2 {np.abs(q[:, 0]).max() / 607.5:.3f}"))(px(P))
    for (o, m, name), it in GEO.items():
        if name and name != "dome": M = np.array(NODES[o]["world"]) if o else np.eye(4); v = np.concatenate([g.v for g, _ in it]); show(name, v @ M[:3, :3].T + M[:3, 3])
    for name in PADS: M = np.array(NODES[f"bay_{name}"]["world"]); w, h = PAD; q = np.array([(x * w / 2, y * h / 2, z) for x in (-1, 1) for y in (-1, 1) for z in (0, 0.006)]); show(f"pad_{name}", q @ M[:3, :3].T + M[:3, 3])
    for s in (0, 0.25, 0.45, 0.54): show(f"brow {s}", np.array([on(s, 0.0598 + GLASS - 0.044, 0.0062), on(s, -GLASS)]))
