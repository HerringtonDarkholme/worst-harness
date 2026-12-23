"""The cabin, part by part, in the frame of src/themes/cockpit/interior.js. Group positions, tilts and scales are the same as there."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from lib import *

NODES, GEO, INST = {}, {}, {}          # name -> node; (owner, material, name) -> [(Geo, ao weight)]; name -> instanced set


def node(name, parent=None, pos=(0, 0, 0), rot=(0, 0, 0), scale=1.0, moving=False):
    m = xf(pos, rot, scale); p = NODES.get(parent); NODES[name] = dict(parent=parent, local=m, world=(p["world"] @ m) if p else m, moving=moving or bool(p and p["moving"])); return name


def add(owner, mat, g, pos=(0, 0, 0), rot=(0, 0, 0), scale=1.0, ao=1.0, name=None):
    """Static geometry is merged per material in world space; moving nodes and run-time faces keep their own frame."""
    g = g.at(pos, rot, scale); n = NODES.get(owner); s = n["world"].to_scale()[0] if n else 1.0
    if g.uv is None: g.box_uv(s)
    elif not mat.startswith("face_"): g.uv = g.uv * s
    if name: key = (owner, mat, name)
    elif n and not n["moving"]: key = (None, mat, None); m = np.array(n["world"]); g.v = g.v @ m[:3, :3].T + m[:3, 3]
    else: key = (owner, mat, None)
    GEO.setdefault(key, []).append((g, ao))


def inst(name, mat, geo, mats): INST.setdefault(name, dict(mat=mat, geo=geo, m=[]))["m"].extend(mats)


def lie(points, normals, step=0.0075, slant=0.0):
    """Matrices that lay stitches (length on local y, normal on local z) along a line."""
    p, q = np.asarray(points, float), np.asarray(normals, float); d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]); n = int(d[-1] / step); out = []
    at = lambda a, s: np.array([np.interp(s, d, a[:, k]) for k in range(3)])
    for i in range(n):
        s = (i + 0.5) / n * d[-1]; b = at(p, min(s + 1e-3, d[-1])) - at(p, max(s - 1e-3, 0)); z = at(q, s); z /= np.linalg.norm(z); y = b / np.linalg.norm(b); x = np.cross(y, z); x /= np.linalg.norm(x); y = np.cross(z, x)
        c, w = math.cos(slant), math.sin(slant); M = np.eye(4); M[:3, 0], M[:3, 1], M[:3, 2], M[:3, 3] = x * c - y * w, y * c + x * w, z, at(p, s); out.append(Matrix(M))
    return out


def thread():
    """One stitch: a plump thread that dives into the hide at both ends."""
    a = np.linspace(-1, 1, 7); r = [0.00020, 0.00036, 0.00043, 0.00045, 0.00043, 0.00036, 0.00020]
    P = [[(k * math.cos(-u) * 1.1, t * 0.0027, 0.00012 - 0.0010 * abs(t) ** 3.2 + k * math.sin(-u)) for u in np.arange(6) / 6 * TAU] for t, k in zip(a, r)]
    return outward(grid(P, True, None, 80), axis=1)


def outward(g, axis=1, centre=None):
    """Make a tube-like Geo face away from its axis."""
    c = g.v.mean(0) if centre is None else np.array(centre, float); n = g.normals(); m = np.array([g.v[f].mean(0) for f in g.f]) - c; m[:, axis] = 0; return g if (n * m).sum() > 0 else g.flip()


THREAD = thread()


def stitches(owner, pts, nrm, step=0.0075, **k):
    w = NODES[owner]["world"] if owner else Matrix(); s = w.to_scale()[0]; inst("stitch", "stitch", THREAD, [w @ m @ Matrix.Scale(1 / s, 4) for m in lie(pts, nrm, step / s, **k)])


def run_of(q, keep):
    """Indices of the one stretch of a closed outline that passes keep(point), in order."""
    n = len(q); ok = [bool(keep(p)) for p in q]; s = next(i for i in range(n) if ok[i] and not ok[i - 1]); out = []
    while ok[s % n] and len(out) < n: out.append(s % n); s += 1
    return out


def nrm_of(q): t = np.roll(q, -1, 0) - np.roll(q, 1, 0); t = np.stack([t[:, 1], -t[:, 0]], 1); return t / np.linalg.norm(t, axis=1)[:, None]
def loft(stations, angle=60): return grid([np.column_stack([q, np.broadcast_to(z, len(q))]) for q, z in stations], True, None, angle, flip=True)
def quad(w, h): return Geo([(-w / 2, -h / 2, 0), (w / 2, -h / 2, 0), (w / 2, h / 2, 0), (-w / 2, h / 2, 0)], [[0, 1, 2, 3]])


# ------------------------------------------------------------------ the lines everything follows
BAY = (-0.0800, 0.4300)                 # from where to where the dash is hollow: the screen lies in there behind a lid
XS = np.unique(np.concatenate([np.linspace(-0.8, 0.8, 129), np.linspace(0.8, 1.5, 15), [BAY[0] - 0.0005, BAY[0], BAY[1], BAY[1] + 0.0005]])); in_bay = lambda x: BAY[0] <= x <= BAY[1]


def curve(points, r=0.05):
    """A taut line: straight runs joined by short arcs. Returns f(x)."""
    q = fillet(np.array([(points[0][0] - 1, points[0][1])] + points + [(points[-1][0] + 1, points[-1][1])]), r, 10); q = q[np.argsort(q[:, 0])]; return lambda x: np.interp(x, q[:, 0], q[:, 1])


# leading edge of the upper wing: low at the door, two facets over the driver display, then one long fall toward the passenger
LEAD_Y = curve([(-0.80, 0.968), (-0.575, 0.986), (-0.480, 1.0290), (-0.390, 1.0480), (-0.195, 1.0480), (-0.105, 1.0290), (-0.055, 1.0170), (0.340, 1.0155), (0.760, 1.0000), (1.50, 0.965)], 0.022)
LEAD_Z = curve([(-0.80, -0.500), (-0.590, -0.474), (-0.480, -0.426), (-0.390, -0.404), (-0.195, -0.404), (-0.105, -0.426), (-0.045, -0.456), (0.340, -0.448), (0.760, -0.432), (1.50, -0.500)], 0.06)
CREST = lambda x: 0.9945 - 0.010 * np.clip((np.abs(np.asarray(x, float) - 0.1) - 0.30) / 0.9, 0, 1) ** 1.5
TILT = 0.21


def arc_z(x): return -0.470 + 0.15 * (np.asarray(x, float) + 0.02) ** 2       # plan curve of the glass: it wraps round the driver


def on_glass(x, y, off=0.0, tilt=TILT, dz=0.0, y0=0.96):
    """Point of the wrapped glass sheet at height y, moved off along its normal."""
    s = 0.30 * (x + 0.02); n = np.array([-s, 0, 1]) / math.hypot(s, 1); N = n * math.cos(tilt) + np.array([0, math.sin(tilt), 0]); U = np.array([0, math.cos(tilt), 0]) - n * math.sin(tilt)
    return np.array([x, y0, float(arc_z(x)) + dz]) + U * ((y - y0) / math.cos(tilt)) + N * off


def sheet(xs, lo, hi, off, ny=2, uv01=False, **k):
    """Patch of the wrapped sheet between the lines lo(x) and hi(x), facing the driver."""
    P = [[on_glass(x, lo(x) + (hi(x) - lo(x)) * t, off, **k) for x in xs] for t in np.linspace(0, 1, ny + 1)]
    if not uv01: return grid(P, angle=70)
    d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(np.array(P[0]), axis=0), axis=1))]); return grid(P, uv=(d / d[-1], np.linspace(0, 1, ny + 1)), angle=70)


def slab(x0, x1, lo, hi, r, thick, nx=60, ny=4, front="screen", rim="chrome", ao=0.6, **k):
    """Thin pane with rounded ends, a polished rim and an open back."""
    xs = np.unique(np.concatenate([x0 + r * (1 - np.cos(np.linspace(0, PI / 2, 9))), np.linspace(x0 + r, x1 - r, nx), x1 - r * (1 - np.cos(np.linspace(0, PI / 2, 9)))])); cut = lambda x: r - math.sqrt(max(0, r * r - max(0, r - min(x - x0, x1 - x)) ** 2)); L, H = (lambda x: lo(x) + cut(x)), (lambda x: hi(x) - cut(x))
    add(None, front, sheet(xs, L, H, 0.0, ny, **k), ao=ao); add(None, "glass", sheet(xs, L, H, 0.0009, 1, **k), ao=0.05)
    ring = [(x, L(x)) for x in xs] + [(x, H(x)) for x in xs[::-1]]; mid = np.mean(ring, 0); far = lambda e, off: [on_glass(x, y + math.copysign(e, y - (L(x) + H(x)) / 2), off, **k) for x, y in ring]
    add(None, rim, grid([far(0, 0.0009), far(0.0007, 0.0006), far(0.0010, -0.0004), far(0.0010, -thick), far(-0.004, -thick - 0.001)], True, None, 45, flip=True), ao=0.3)


def light(owner, name, mat, g, pos=(0, 0, 0), rot=(0, 0, 0)):
    """A state light: its own node and mesh, so that code can set its brightness alone."""
    n = node(name, owner, pos, rot, moving=True); add(n, mat, g, ao=0.05)


# ------------------------------------------------------------------ dash: upper wing, undercut, lower blade
def dash():
    rng = np.random.default_rng(3).random(4) * 9; CREASE = -0.600; rows, creases = [], []
    for x in XS:
        ly, lz, cy = float(LEAD_Y(x)), float(LEAD_Z(x)), float(CREST(x)); soft = 0.0004 * (math.sin(x * 23 + rng[0]) + math.sin(x * 9 + rng[1])); k = (CREASE - lz) / (-0.72 - lz); yc = ly + (cy - ly) * k + 0.0042 + soft
        under = [(-0.560, ly - 0.085), (-0.558, ly - 0.040), (-0.552, ly - 0.022), (-0.540, ly - 0.0150), (lz - 0.022, ly - 0.0092), (lz - 0.0045, ly - 0.0068)]
        if in_bay(x): under[:4] = [(z - 0.165, y) for z, y in under[:4]]
        edge = [(lz - 0.0045, ly - 0.0068), (lz - 0.0006, ly - 0.0054), (lz + 0.0004, ly - 0.0040), (lz - 0.0004, ly - 0.0026)]
        top = [(lz - 0.0004, ly - 0.0026), (lz - 0.0016, ly - 0.0008), (lz - 0.0045, ly + 0.0002)] + [(lz - 0.0045 + (CREASE + 0.0045 - lz) * t, ly + (yc - ly) * t + 0.0022 * math.sin(t * PI) + soft * t) for t in np.linspace(0.12, 0.90, 8)] + [(CREASE + 0.0060, yc + 0.0002), (CREASE + 0.0025, yc - 0.0004), (CREASE, yc - 0.0020)]
        back = [(CREASE, yc - 0.0020), (CREASE - 0.0025, yc - 0.0004), (CREASE - 0.0065, yc)] + [(z, yc + (cy - yc) * (CREASE - z) / 0.12) for z in (-0.625, -0.66, -0.70)] + [(-0.74, cy - 0.0008), (-0.80, cy - 0.0085), (-0.87, cy - 0.026), (-0.95, 0.930), (-1.06, 0.893)]
        rows.append((under, edge, top, back)); creases.append((x, yc))
    # rows run from the underside round the nose to the back, so the surface normal must be turned outward
    part = lambda i: grid([[(x, y, z) for z, y in r[i]] for x, r in zip(XS, rows)], angle=60).flip()
    add(None, "suede", part(0), ao=0.9); add(None, "satin", part(1), ao=0.6); add(None, "leather", part(2)); add(None, "suede", part(3))
    for dz in (0.0062, -0.0062): stitches(None, [(x, y + 0.0001, CREASE + dz) for x, y in creases], [(0, 1, 0)] * len(creases))
    for x0, x1, dy, z in ((-0.470, -0.115, -0.0262, lambda x: -0.500), (-0.80, -0.514, -0.0345, lambda x: float(LEAD_Z(x)) - 0.012)): line = [(x, float(LEAD_Y(x)) + dy, z(x)) for x in np.linspace(x0, x1, 60)]; add(None, "ambient", sweep(line, rrect(0.0024, 0.0016, 0.0007, n=2)), ao=0.05)
    # thin inlay that leaves the binnacle and runs out over the passenger side
    ins = [(x, np.interp(x, XS, [r[2][6][1] for r in rows]) + 0.0006, np.interp(x, XS, [r[2][6][0] for r in rows])) for x in XS if x > -0.05]; add(None, "satin", sweep(ins, rrect(0.0022, 0.0012, 0.0005, n=2)), ao=0.1)
    # lower blade: carbon with a knife edge and an inlay, leather falling away below
    LY = curve([(-0.80, 0.890), (-0.56, 0.9035), (0.34, 0.9025), (0.62, 0.9030), (0.86, 0.9160), (1.22, 0.9360), (1.50, 0.940)], 0.05); LZ = curve([(-0.80, -0.47), (-0.50, -0.430), (0.05, -0.446), (0.34, -0.438), (0.62, -0.396), (1.22, -0.305), (1.5, -0.27)], 0.08)
    low = lambda pts: grid([[(x, float(LY(x)) + dy, float(LZ(x)) + dz) for dz, dy in pts] for x in XS], angle=50)
    add(None, "carbon", low([(-0.115, 0.012), (-0.060, 0.0085), (-0.012, 0.0030), (-0.0062, 0.0020)])); add(None, "satin", low([(-0.0062, 0.0020), (-0.0058, 0.0028), (-0.0032, 0.0022), (-0.0030, 0.0014)]), ao=0.3); add(None, "carbon", low([(-0.0030, 0.0014), (-0.0006, 0.0002), (0, -0.0012), (-0.0010, -0.0028), (-0.030, -0.0100), (-0.060, -0.0150)]))
    add(None, "leather", low([(-0.062, -0.014), (-0.030, -0.022), (-0.018, -0.040), (-0.020, -0.09), (-0.045, -0.24)]), ao=0.4); [add(None, "soft", grid([[(x, 0.900, -0.545), (x, 0.965, -0.561)] for x in XS if side(x)]).flip(), ao=0.6) for side in (lambda x: x < BAY[0], lambda x: x > BAY[1])]
    a, b = BAY; add(None, "black", quad(b - a, 0.27).at(((a + b) / 2, 0.8990, -0.595), (-PI / 2, 0, 0)), ao=0.3); [add(None, "black", quad(0.27, 0.12).at((x, 0.955, -0.595), (0, s * PI / 2, 0)), ao=0.3) for x, s in ((a, 1), (b, -1))]   # floor and cheeks of the bay
    slot = 1.62; w, h = slot, 0.026; tilt = -PI / 2 + 0.16; put = lambda x0, g, dy=0.0: (lambda q: (setattr(q, "v", q.v + np.column_stack([np.zeros(len(q.v)), CREST(q.v[:, 0]) - 0.9945 + dy, np.zeros(len(q.v))])), q)[1])(g.at((0.35 + x0, 0.9893, -0.775), (tilt, 0, 0)))
    fine = lambda q: resample(q, 200); ow, iw = fine(rrect(w, h, 0.012)), fine(rrect(w - 0.010, h - 0.010, 0.007)); add(None, "black", put(0, loft([(iw, 0.0), (iw, 0.0030), (ow, 0.0030), (ow, -0.001)], 40)), ao=0.7)
    for x in np.arange(-w / 2 + 0.014, w / 2 - 0.01, 0.010): add(None, "black", put(0, rbox(0.0013, 0.017, 0.003, 0, 1).at((x, 0, 0.0008))), ao=0.4)
    add(None, "rubber", rbox(2.4, 0.03, 0.12, 0.008, 2), (0.36, 0.880, -1.03), ao=0.15)


def vent(x0, x1, y0, y1, z, taper=0.0, nv=8):
    """Slim blade vent: two metal lips closing to a point, a dark throat, one blade with a metal edge, fine vanes."""
    xs = np.linspace(x0, x1, 24); mid = lambda x: (y0(x) + y1(x)) / 2; half = lambda x: (y1(x) - y0(x)) / 2 * (1 - taper * ((x - x0) / (x1 - x0)) ** 1.5); zz = lambda x: z(x)
    add(None, "rubber", grid([[(x, mid(x) - half(x), zz(x) - 0.034) for x in xs], [(x, mid(x) + half(x), zz(x) - 0.034) for x in xs]]), ao=0.4)
    for s in (-1, 1): add(None, "black", outward(sweep([(x, mid(x) + s * (half(x) + 0.0012), zz(x) - 0.016) for x in xs], rrect(0.034, 0.0024, 0.0010, n=2)), 0), ao=0.5); add(None, "satin", outward(sweep([(x, mid(x) + s * (half(x) + 0.0012), zz(x) + 0.0012) for x in xs], rrect(0.0020, 0.0026, 0.0008, n=2)), 0), ao=0.2)
    add(None, "black", outward(sweep([(x, mid(x), zz(x) - 0.010) for x in xs], rrect(0.016, 0.0018, 0.0008, n=2)), 0), ao=0.5); add(None, "satin", outward(sweep([(x, mid(x), zz(x) - 0.0016) for x in xs], rrect(0.0016, 0.0016, 0.0006, n=2)), 0), ao=0.2)
    for x in np.linspace(x0, x1, nv + 2)[1:-1]: add(None, "black", rbox(0.0009, 2 * half(x), 0.014, 0, 1), (x, mid(x), zz(x) - 0.020), ao=0.3)


# ------------------------------------------------------------------ driver display in its pod, and the centre screen that stands free before the dash
DRIVER = (-0.4695, -0.1155, 0.9130, 1.0130)


def displays():
    flat = lambda v: (lambda x: v); fwd = dict(dz=0.010); a, b, y0, y1 = DRIVER
    slab(-0.4775, -0.1075, flat(0.9095), flat(1.0165), 0.0095, 0.0060, 60, 5, **fwd); add(None, "face_driver", sheet(np.linspace(a, b, 41), flat(y0), flat(y1), 0.0004, 4, True, **fwd), name="face_driver")
    for x in (-0.36, -0.20): add(None, "black", rbox(0.05, 0.03, 0.06, 0.006, 2), tuple(on_glass(x, 0.965, -0.036)), (-TILT, 0, 0), ao=0.2)
    # cheeks of the binnacle: thin carbon fins from the cowl to the lower blade
    fin = [(-0.5060, 0.9045), (-0.4965, 0.9045), (-0.4860, 1.0050), (-0.4950, 1.0150)]; fins = [fin, [(-0.585 - x, y) for x, y in fin]]
    for F in (np.array([[(x, y, z + (0.030 * max(0, (y - 0.9045) / 0.11) if i == 3 else 0)) for x, y in q] for i, z in enumerate(np.linspace(-0.550, -0.4540, 4))]) for q in fins): g = grid(F, True, None, 30); g = g + Geo(F[-1], [[0, 1, 2, 3]]).box_uv() if g.uv is None else Geo(np.concatenate([g.v, F[-1]]), g.f + [[len(g.v) + i for i in range(4)]], None, 30); add(None, "carbon", outward(g, 2), ao=0.7)
    for q in fins: add(None, "satin", outward(sweep([((q[1][0] + q[0][0]) / 2 * (1 - t) + (q[2][0] + q[3][0]) / 2 * t, 0.9060 + t * 0.1010, -0.4534 + 0.030 * (0.0015 + t * 0.1010) / 0.11) for t in np.linspace(0, 1, 9)], rrect(0.0016, 0.0016, 0.0006, n=2), up=(0, 0, 1)), 1), ao=0.2)   # bright edge that frames the pod


# ------------------------------------------------------------------ centre screen: a wide, low pane that lies flat in the bay of the dash, under the wing, and comes out on its lower edge.
# Its frame: the origin is the middle of the lower edge, y runs up the pane, z looks out of the glass. src/themes/cockpit/lift.js moves it; here it stands as it does when it is out.
SCREEN = dict(pos=(0.1710, 0.9150, -0.4080), rot=(-0.120, -0.025, 0), w=0.4840, h=0.1920, r=0.0090, edge=0.0034)


def screen():
    k = SCREEN; w, h, r, e = k["w"], k["h"], k["r"], k["edge"]; s = node("screen", None, k["pos"], k["rot"], moving=True); O = resample(rrect(w, h, r, n=10), 360) + np.array((0, h / 2)); n = nrm_of(O); at = lambda d, z: (O - n * d, z)
    add(s, "satin", loft([at(0.0011, 0.0010), at(0.0004, 0.0006), at(0, -0.0002), at(0, -0.0046), at(0.0005, -0.0052)], 28), ao=0.3)                  # one machined frame
    add(s, "black", loft([at(0.0005, -0.0052), at(0.0016, -0.0060), at(0.0060, -0.0078), at(0.0140, -0.0086)], 50), ao=0.5); add(s, "black", fill((O - n * 0.0140)[::-1], -0.0086), ao=0.3)
    G = O - n * 0.0011; add(s, "screen", fill(G, 0.0), ao=0.6); add(s, "glass", fill(G, 0.0011), ao=0.05); W, H = w - 2 * e, h - 2 * e; add(s, "face_centre", quad(W, H).plane_uv(W, H), (0, h / 2, 0.0004), name="face_centre")
    add(s, "alu", outward(sweep([(x, 0.0010, -0.0085) for x in np.linspace(-w / 2 + 0.030, w / 2 - 0.030, 5)], [(math.cos(t) * 0.0042, math.sin(t) * 0.0042) for t in np.arange(20) / 20 * TAU]), 0), ao=0.3)   # the shaft it turns on
    for x in (-w / 2 + 0.055, w / 2 - 0.055): add(s, "black", rbox(0.030, 0.010, 0.050, 0.003, 2), (x, 0.0015, -0.030), ao=0.3)                       # the two arms that push it out


def lid():
    """The front of the bay: leather, flush under the wing, with one bright line. It sinks behind the lower blade."""
    q = node("lid", None, moving=True); xs = np.linspace(BAY[0] + 0.0012, BAY[1] - 0.0012, 60); z = lambda x, t: min(float(LEAD_Z(x)), -0.4480) - 0.0100 + 0.0022 * math.sin(t * PI); lo = lambda x: 0.8980; hi = lambda x: float(LEAD_Y(x)) - 0.0088
    ts = np.linspace(0, 1, 9); front = [[(x, lo(x) + (hi(x) - lo(x)) * t, z(x, t)) for x in xs] for t in ts]; back = lambda t, d: [(x, lo(x) + (hi(x) - lo(x)) * t + d, z(x, t) - 0.0045) for x in xs]
    add(q, "leather", grid(front, angle=70)); add(q, "leather", grid([front[-1], [(x, hi(x) + 0.0008, z(x, 1) - 0.0015) for x in xs], back(1, 0.0006)], angle=40), ao=0.5); add(q, "black", grid([back(0, 0), back(1, 0.0006)][::-1], angle=40), ao=0.3)
    line = [(x, 0.9640, z(x, 0.60) + 0.0006) for x in xs]; add(q, "ambient", outward(sweep(line, rrect(0.0018, 0.0016, 0.0005, n=2)), 0), ao=0.05)      # level with the line of the bridge beside it


# ------------------------------------------------------------------ the strip along the lower dash: always lit, one row of words from the driver's door to the passenger
STRIP = dict(x=(-0.4460, 0.5900), y=0.8965, h=0.0290, tilt=0.30)


def strip():
    k = STRIP; (x0, x1), yc, h, a = k["x"], k["y"], k["h"], k["tilt"]; r = 0.0070
    P = lambda x, y, off=0.0: (x, yc + y * math.cos(a) + off * math.sin(a), -0.4000 - y * math.sin(a) + off * math.cos(a)); cut = lambda x: r - math.sqrt(max(0, r * r - max(0, r - min(x - x0, x1 - x)) ** 2)); c = r * (1 - np.cos(np.linspace(0, PI / 2, 9)))
    xs = np.unique(np.concatenate([x0 + c, np.linspace(x0 + r, x1 - r, 110), x1 - c])); half = lambda x, e=0.0: h / 2 - cut(x) + e; row = lambda e, off, ny=2: [[P(x, half(x, e) * t, off) for x in xs] for t in np.linspace(-1, 1, ny + 1)]
    add(None, "screen", grid(row(0, 0.0), angle=70), ao=0.6); add(None, "glass", grid(row(0, 0.0009, 1), angle=70), ao=0.05); ring = lambda e, off: [P(x + (0 if 0 < i < len(xs) - 1 else math.copysign(max(0, e), x)), -half(x, e), off) for i, x in enumerate(xs)] + [P(x, half(x, e), off) for x in xs[::-1]]
    add(None, "satin", grid([ring(0, 0.0009), ring(0.0007, 0.0006), ring(0.0010, -0.0004), ring(0.0010, -0.0060), ring(0.0012, -0.0200)], True, None, 45, flip=True), ao=0.3)
    d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(np.array([P(x, 0) for x in np.linspace(x0 + 0.004, x1 - 0.004, 90)]), axis=0), axis=1))]); add(None, "face_touch", grid([[P(x, (h / 2 - 0.0012) * t, 0.0004) for x in np.linspace(x0 + 0.004, x1 - 0.004, 90)] for t in (-1, 0, 1)], uv=(d / d[-1], np.array([0, 0.5, 1])), angle=70), name="face_touch")


# ------------------------------------------------------------------ spine: a canted carbon bridge with the effort rotary between two flush selectors
def spine():
    s = node("spine", None, (0.5210, 0.9440, -0.4240), (-0.25, -0.155, 0), 0.66); body = fillet([(-0.1310, -0.0410), (0.1500, -0.0410), (0.5000, -0.0310), (1.0600, -0.0060), (1.0600, 0.0160), (0.4600, 0.0345), (0.1300, 0.0400), (-0.1310, 0.0410)], 0.0070, 7); R = 0.0372; hy = 0.0310

    def glass(sx):
        """Pane that hugs the rotary: a rounded rectangle with a circular bite."""
        t = math.asin((hy - 0.002) / R); bite = [(sx * -0 + R * math.cos(a) * sx, R * math.sin(a)) for a in np.linspace(-t, t, 17)]; far = 0.1235 + (0.005 if sx < 0 else 0.0045); pts = bite + [(sx * far, hy), (sx * far, -hy)]; pts = pts if sx < 0 else pts[::-1]
        q = np.array([(x, y) for x, y in pts]); q[:, 1] = np.clip(q[:, 1], -hy, hy); q = fillet(q if poly_area(q) > 0 else q[::-1], 0.0062, 6); return q
    L, M = glass(-1), glass(1); out = lambda q, d: q + nrm_of(q) * d; Lr, Mr = resample(L, 120), resample(M, 120)
    add(s, "carbon", shape(body, [out(Lr, 0.0014), out(Mr, 0.0014), circle(0.0345, 0, 0, 64)], 0.0080, 0.0014, 3), (0, 0, -0.0080)); B = resample(body, 420)
    add(s, "satin", loft([(B + nrm_of(B) * 0.0002, -0.0030), (B + nrm_of(B) * 0.0012, -0.0036), (B + nrm_of(B) * 0.0012, -0.0052), (B + nrm_of(B) * 0.0002, -0.0058)], 40), ao=0.4); add(s, "black", loft([(B - nrm_of(B) * 0.0006, -0.0056), (B - nrm_of(B) * 0.0010, -0.0500)], 60), ao=0.5)
    add(s, "ambient", sweep([(x, np.interp(x, [-0.131, 0.130, 0.460, 1.060], [0.0410, 0.0400, 0.0345, 0.0160]) + 0.0024, -0.0035) for x in np.linspace(-0.126, 1.05, 110)], rrect(0.0018, 0.0018, 0.0006, n=2)), ao=0.05)
    for q, name, sx in ((Lr, "mode", -1), (Mr, "model", 1)):
        w, cx = 0.0860, sx * 0.0825; add(s, "screen", fill(q, -0.0008), ao=0.6); add(s, f"face_{name}", quad(w, 0.0590).plane_uv(w, 0.0590), (cx, 0, -0.0004), name=f"face_{name}"); add(s, "glass", fill(q, 0.0), ao=0.05)
        light(s, f"glow_{name}", "glow", loft([(out(q, 0.0002), -0.0012), (out(q, 0.0003), -0.0002), (out(q, 0.0011), -0.0002), (out(q, 0.0012), -0.0012)][::-1], 30)); add(s, "rubber", fill(out(q, 0.0014), -0.0016), ao=0.2)
    # rotary: fixed base and display, knurled ring turning round them
    add(s, "black", lathe([(0.0300, 0.0006), (0.0345, 0.0004), (0.0350, -0.0040)], 72, 35)); light(s, "glow_effort", "glow", lathe([(0.0304, 0.0006), (0.0306, 0.0014), (0.0318, 0.0014), (0.0320, 0.0006)], 72, 30))
    add(s, "black", lathe([(1e-6, 0.0158), (0.0220, 0.0158), (0.0225, 0.0100)], 64, 40), ao=0.5); add(s, "face_knob", Geo([(0, 0, 0)] + [(math.cos(a) * 0.0212, math.sin(a) * 0.0212, 0) for a in np.arange(64) / 64 * TAU], [[0, i + 1, (i + 1) % 64 + 1] for i in range(64)]).plane_uv(0.0424, 0.0424), (0, 0, 0.0163), name="face_knob"); add(s, "glass", lathe([(1e-6, 0.0181), (0.0080, 0.0179), (0.0160, 0.0173), (0.0216, 0.0165)], 64, 80), ao=0.05)
    q = node("knob", s, moving=True); add(q, "alu", knurl(0.0298, 0.0024, 0.0142, 90, 0.0009, 0.0010)); add(q, "alu", lathe([(0.0224, 0.0170), (0.0232, 0.0178), (0.0246, 0.0178), (0.0284, 0.0150), (0.0288, 0.0142)], 96, 22, spun=True)); add(q, "chrome", lathe([(0.0220, 0.0160), (0.0221, 0.0170), (0.0225, 0.0171)], 96, 60), ao=0.3); add(q, "mark", rbox(0.0014, 0.0042, 0.0010, 0.0004, 1), (0, 0.0265, 0.0165), (-0.62, 0, 0), ao=0.1)


def poly_area(q): r = np.roll(q, -1, 0); return (q[:, 0] * r[:, 1] - r[:, 0] * q[:, 1]).sum() / 2


def knurl(r, z0, z1, n, depth=0.0006, ch=0.0012):
    """Straight knurl with chamfered ends."""
    m = n * 4; a = np.arange(m) / m * TAU; w = np.array([0, 0.6, 1, 0.6])[np.arange(m) % 4]; ring = lambda rr, z, k: [((rr - depth * k * (1 - w[i])) * math.cos(t), (rr - depth * k * (1 - w[i])) * math.sin(t), z) for i, t in enumerate(a)]
    return grid([ring(r - ch, z1, 0), ring(r - ch * 0.2, z1 - ch * 0.8, 1), ring(r, z1 - ch * 1.4, 1), ring(r, z0 + ch, 1), ring(r - ch * 0.7, z0, 0)], True, None, 28, flip=True)


# ------------------------------------------------------------------ approve and deny: slim carbon blades with a lit edge
def paddles():
    for s, name in ((-1, "deny"), (1, "allow")):
        p = node(f"paddle_{name}", None, (0.06 + s * 0.05, 0.7, -0.24), (-0.3, 0, 0), 1.15, moving=True); flip = lambda ring: (np.array(ring) * (s, 1))[::s]
        inner = bez((0.0300, -0.0160), (0.0520, 0.0080), (0.0590, 0.0400), (0.0560, 0.0830), 26); outer = bez((0.0560, -0.0200), (0.0780, 0.0060), (0.0900, 0.0420), (0.0800, 0.0790), 26)
        ring = np.vstack([outer, inner[::-1]]); blade = fillet(np.vstack([[(0, -0.020)], ring, [(0, -0.008)]]), 0.006, 5); add(p, "satin", shape(flip(blade), [], 0.0036, 0.0010, 3)); R = resample(blade, 170); R = R - nrm_of(R) * 0.0034; R = R[R[:, 0] > 0.020]; add(p, "carbon", shape(flip(fillet(R, 0.003, 3)), [], 0.0009, 0.0003, 2), (0, 0, 0.0033), ao=0.8)
        m = node(f"mark_{name}", p, (0, 0, 0)); e = outer[3:-1]; n = np.gradient(e, axis=0); n = np.stack([n[:, 1], -n[:, 0]], 1); n /= np.linalg.norm(n, axis=1)[:, None]; mid = e - n * 0.0019
        add(m, f"mark_{name}", outward(sweep([(x * s, y, 0.0044) for x, y in mid], rrect(0.0014, 0.0012, 0.0005, n=2), up=(0, 0, 1)), 1), ao=0.05)
        bars = [(0.0115, PI / 4, 0, 0), (0.0115, -PI / 4, 0, 0)] if s < 0 else [(0.0056, -PI / 4, -0.0036, -0.0017), (0.0114, 0.9, 0.0015, 0.0010)]
        for w, r, x, y in bars: add(m, f"mark_{name}", rbox(w, 0.0019, 0.0010, 0.0004, 2), (s * 0.0695 + x, 0.050 + y, 0.0045), (0, 0, r), ao=0.05)


# ------------------------------------------------------------------ mirror: frameless glass on a slim shell
def mirror():
    m = node("mirror", None, (0.455, 1.522, -0.34), (0.3, -0.42, 0), 0.82); n = 140; O = resample(fillet([(-0.146, -0.0315), (0, -0.0365), (0.146, -0.0315), (0.151, 0.0060), (0.143, 0.0345), (0, 0.0375), (-0.143, 0.0345), (-0.151, 0.0060)], 0.020, 8), n); nr = nrm_of(O); I = O - nr * 0.0022
    add(m, "chrome", loft([(I, 0.0108), (O - nr * 0.0008, 0.0098), (O, 0.0082), (O, 0.0060)], 25), ao=0.4); add(m, "piano", loft([(O - nr * 0.0010, 0.0062), (O - nr * 0.0002, 0.0045), (O * (0.995, 0.985), -0.004), (O * (0.955, 0.90), -0.0125), (O * (0.86, 0.74), -0.0190), (O * (0.6, 0.4), -0.0230), (O * 0.001, -0.0240)], 60), ao=0.6)
    add(m, "face_mirror", fill(I, 0.0108).plane_uv(0.298, 0.0710, mirror=True), name="face_mirror"); add(m, "satin", rbox(0.022, 0.010, 0.006, 0.002, 2), (0, -0.0385, -0.004), (0.35, 0, 0), ao=0.4)
    add(m, "black", lathe([(1e-6, 0.012), (0.008, 0.0105), (0.0125, 0.004), (0.0125, -0.004), (0.009, -0.0095)], 28, 60), (0, 0.012, -0.027), (-1.2, 0, 0), ao=0.4)
    a, b = np.array((0, 0.014, -0.032)), np.array((0, 0.150, -0.060)); add(m, "black", sweep([a + (b - a) * t + np.array((0, 0, -0.012)) * math.sin(t * PI) for t in np.linspace(0, 1, 10)], [(math.cos(t) * 0.0085, math.sin(t) * 0.0062) for t in np.arange(16) / 16 * TAU], up=(0, 0, 1)), ao=0.4)


# ------------------------------------------------------------------ body shell: slim suede pillars, header, roof, visors, doors
def shell():
    for x, k in ((-0.79, 1), (1.5, -1)):
        path = catmull([(x - 0.012 * k, 0.90, -1.05), (x + 0.05 * k, 1.28, -0.56), (x + 0.13 * k, 1.6, -0.06), (x + 0.16 * k, 1.66, 0.5)], 34); n = 32; sec = []; tube = lambda rx, ry, cx, cy, m: [(math.cos(t) * rx + cx, math.sin(t) * ry + cy) for t in np.arange(m) / m * TAU]
        for t in np.arange(n) / n * TAU: c, s = math.cos(t), math.sin(t); sec.append((0.0225 * abs(c) ** 0.8 * np.sign(c), 0.034 * abs(s) ** 0.8 * np.sign(s)))
        add(None, "suede", sweep(path, sec, angle=70), ao=0.35); add(None, "rubber", sweep(path, tube(0.0045, 0.0065, -k * 0.0205, 0.017, 10), angle=80), ao=0.25); add(None, "satin", sweep(path, tube(0.0009, 0.0020, -k * 0.0230, 0.003, 6), angle=80), ao=0.1)
        p, t, s, q = frames(path); stitches(None, (p + s * (-k * 0.0222) + q * -0.012)[:26], (s * -k + q * -0.25)[:26], step=0.0085)
        dx = x - 0.02 * k; add(None, "leather", rbox(0.09, 0.44, 1.7, 0.03, 4), (dx, 0.67, 0.05), ao=0.2); add(None, "suede", rbox(0.062, 0.034, 1.62, 0.014, 4), (x + 0.004 * k, 0.905, 0.05), ao=0.3); add(None, "ambient", rbox(0.0016, 0.0020, 1.2, 0.0006, 1), (x + 0.0262 * k, 0.872, 0.05), ao=0.05)
    head = catmull([(-0.7, 1.605, -0.07), (0.35, 1.64, -0.13), (1.42, 1.605, -0.07)], 30); add(None, "suede", sweep(head, [(math.cos(t) * 0.05, math.sin(t) * 0.030) for t in np.arange(20) / 20 * TAU], angle=80), ao=0.2)
    add(None, "suede", rbox(2.4, 0.05, 1.6, 0.02, 2), (0.35, 1.7, 0.72), ao=0.1)
    for x in (-0.1, 0.9): add(None, "suede", rbox(0.46, 0.018, 0.16, 0.0085, 4), (x, 1.592, -0.06), (0.35, 0, 0), ao=0.2)


# ------------------------------------------------------------------ wipers. Unit length on y (like the cylinders they replace); z looks at the glass, x is the width
def wipers():
    for i in range(2):
        a = node(f"wiper_arm_{i}", None, moving=True)
        P = [[(w * c, y - 0.5, d * s - 0.010 * bow) for c, s in ((-1, -0.8), (-0.75, -1), (0.75, -1), (1, -0.8), (1, 1), (-1, 1))] for y, w, d, bow in ((0, 0.0105, 0.0055, 0), (0.09, 0.0105, 0.0055, 0), (0.115, 0.0075, 0.0045, 0.3), (0.35, 0.0058, 0.0036, 1), (0.80, 0.0040, 0.0026, 1), (0.93, 0.0036, 0.0022, 0.5), (1.0, 0.0034, 0.0018, 0))]
        add(a, "black", outward(grid(P, True, None, 35)), ao=0.05)
        b = node(f"wiper_blade_{i}", None, moving=True); ys = np.linspace(-0.5, 0.5, 21); bow = lambda y: -0.0045 * (1 - (2 * y) ** 2)
        spine = [[(p[0] * (1 - 0.45 * abs(2 * y) ** 2), y, p[1] + bow(y) * 0.6 - 0.004) for p in ((-0.0075, 0), (-0.0060, -0.0035), (0.0, -0.0060), (0.0060, -0.0035), (0.0075, 0), (0, 0.001))] for y in ys]
        lip = [[(p[0], y, p[1]) for p in ((-0.0030, -0.004), (-0.0030, 0.0005), (-0.0007, 0.0015), (-0.0005, 0.0075), (0.0005, 0.0075), (0.0007, 0.0015), (0.0030, 0.0005), (0.0030, -0.004))] for y in ys]
        for g, mat in ((grid(spine, True, None, 40), "black"), (grid(lip, True, None, 40), "rubber")): add(b, mat, outward(g), ao=0.05)
        add(b, "black", rbox(0.017, 0.055, 0.013, 0.003, 2), (0, -0.09, -0.011), ao=0.05)
        for y in (-0.497, 0.497): add(b, "rubber", rbox(0.011, 0.014, 0.009, 0.002, 1), (0, y, -0.003), ao=0.05)


# ------------------------------------------------------------------ bonnet, for the outside scene. The car's centre line is x = 0.35
def bonnet():
    b = node("bonnet", None, moving=True); us = np.unique(np.concatenate([np.linspace(-1.0, 1.0, 81), np.array([-0.615, -0.605, 0.605, 0.615])])); vs = np.linspace(0, 1, 46); P = []; g = lambda d, w: math.exp(-(d / w) ** 2)
    for v in vs:
        z = -1.16 - 1.95 * v; row = []; fall = 0.075 * v + 0.12 * max(0, v - 0.55) ** 2 * 2.2
        for u in us:
            x = u * (0.985 - 0.10 * max(0, v - 0.5) ** 2); wing = 0.084 * math.exp(-abs(abs(u) - (0.775 - 0.05 * v)) ** 1.7 / 0.030) * (math.sin(min(1, 0.16 + v * 1.05) * PI) ** 0.85); bulge = 0.036 * (1 / (1 + math.exp((abs(u) - (0.27 - 0.07 * v)) / 0.022))) * (1 - 0.55 * v); valley = -0.018 * g(abs(u) - 0.52, 0.17)
            y = 0.855 - fall + wing + bulge + valley - 0.16 * max(0, abs(u) - 0.86) ** 1.3 * 2.4; y -= 0.0055 * g(abs(u) - 0.61, 0.0045); row.append((0.35 + x, y, z))
        P.append(row)
    add(b, "paint", grid(P, angle=70), ao=0.1); at = lambda u, v: np.array([np.interp(v, vs, [np.interp(u, us, [q[k] for q in r]) for r in P]) for k in range(3)])
    for sx in (-1, 1):                                                          # extractor slots behind the crests
        for i in range(3): c = at(sx * 0.44, 0.30 + i * 0.055); add(b, "black", rbox(0.115, 0.004, 0.020, 0.0018, 2), tuple(c + (0, 0.0012, 0)), (-0.12, sx * 0.22, 0), ao=0.1)


def build_all():
    dash(); displays(); screen(); lid(); strip(); spine(); y = LEAD_Y
    vent(0.446, 1.180, lambda x: float(y(x)) - 0.0248, lambda x: float(y(x)) - 0.0130, lambda x: float(LEAD_Z(x)) - 0.014, 0.30, 26); vent(-0.700, -0.516, lambda x: float(y(x)) - 0.0300, lambda x: float(y(x)) - 0.0130, lambda x: float(LEAD_Z(x)) - 0.014, 0.0, 4)
    paddles(); mirror(); shell(); wipers(); bonnet(); return NODES, GEO, INST
