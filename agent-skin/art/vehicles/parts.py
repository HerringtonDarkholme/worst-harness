"""Parts shared by the three cars: wheels, cabin, mirrors, lamps, plate."""
import math
import numpy as np
from surf import *
from kit import *

def merge(*ps):
    V, F, o = [], [], 0
    for v, f in ps: V.append(v); F += [[i + o for i in x] for x in f]; o += len(v)
    return np.concatenate(V), F
def turn(v, a, axis="X"):
    c, s = math.cos(a), math.sin(a); R = {"X": [[1, 0, 0], [0, c, -s], [0, s, c]], "Y": [[c, 0, s], [0, 1, 0], [-s, 0, c]], "Z": [[c, -s, 0], [s, c, 0], [0, 0, 1]]}[axis]; return np.asarray(v) @ np.array(R).T
def flip(p): v, f = p; return v * [-1, 1, 1], [x[::-1] for x in f]

def wheel(bag, node, at, R, W, rim, style, side, seg=52):
    """Built facing +x, mirrored for the left side. at is the wheel centre."""
    h = W / 2; sw = R - rim; P = []
    tyre = [(rim - .004, -h * .80), (rim + .010, -h * .86), (rim + sw * .35, -h * 1.0), (rim + sw * .72, -h * .985), (R - .008, -h * .84), (R, -h * .62), (R, -h * .43), (R - .007, -h * .42), (R - .007, -h * .35), (R, -h * .34)]
    P.append(("rubber", lathe(tyre[:2] + tyre[3:] + [(R, h * .34), (R - .007, h * .35), (R - .007, h * .42), (R, h * .43), (R, h * .62), (R - .008, h * .84), (rim + sw * .72, h * .985), (rim + sw * .35, h), (rim + .010, h * .86), (rim - .004, h * .8)], seg)))
    lip = h * .84; barrel = [(rim - .004, lip - .012), (rim + .006, lip - .004), (rim + .007, lip + .003), (rim + .001, lip + .006), (rim - .008, lip + .002), (rim - .012, lip - .014), (rim - .020, lip - .05), (rim - .034, -h * .1), (rim - .030, -h * .75), (rim - .004, -h * .8)]
    P.append(("metal", lathe(barrel, seg)))
    face = lip - .012 - style.get("dish", .02); sp = []
    for k in range(style["n"]):
        for br in style.get("twin", (0,)):
            sec = []
            for q in np.linspace(0, 1, 6):
                r = .035 + (rim - .016 - .035) * q; w = style["w"][0] * (1 - q) + style["w"][1] * q; ax = face - style.get("cone", .03) * math.sin(math.pi * min(1, q * 1.08)) * (1 - .35 * q) + style.get("dish", .02) * q ** 2.2; th = .030 - .008 * q; ang = br * (style.get("fan0", 0) * (1 - q) + style.get("fan1", 0) * q) + style.get("swirl", 0) * q ** 2
                b = min(.35 * w, .007); pr = [(-w, -th), (-w * .92, -b), (-w * .92 + b, 0), (w * .92 - b, 0), (w * .92, -b), (w, -th)]
                sec.append([(ax + d, r * math.cos(ang) - t * math.sin(ang), r * math.sin(ang) + t * math.cos(ang)) for t, d in pr])
            v = np.array(sec).reshape(-1, 3); m = 6; f = [[i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j] for i in range(5) for j in range(m)]
            f = [x[::-1] for x in f] if np.cross(v[f[2][1]] - v[f[2][0]], v[f[2][2]] - v[f[2][0]])[0] < 0 else f; sp.append((turn(v, 2 * math.pi * k / style["n"]), f))
    P.append((style.get("role", "metal"), merge(*sp)))
    P.append(("metal", lathe([(.062, face - .03), (.060, face - .004), (.052, face + .004), (.034, face + .006), (.032, face + .002), (.0005, face + .003)], 24)))
    P.append(("metal", merge(*[lathe([(.007, face + .002), (.007, face + .009), (.0005, face + .010)], 6, at=(0, .047 * math.cos(a), .047 * math.sin(a))) for a in np.arange(5) * 1.2566 + .3])))
    rd = rim * .85; P.append(("metal", lathe([(rd * .5, -.004), (rd - .003, -.002), (rd, -.005), (rd, -.027), (rd - .003, -.03), (rd * .5, -.028)], 40)))
    P.append(("trim", lathe([(rd * .52, .02), (rd * .5, -.006)], 24))); P.append(("trim", lathe([(rim - .035, -h * .55), (.05, -h * .55)], 32)))
    bag.pivot[node] = at
    for role, (v, f) in P: v, f = (v, f) if side > 0 else flip((v, f)); bag.add(node, role, v + at, f)

def wheels(bag, sp):
    for tag, y, R, W, x in (("f", *sp["front"]), ("r", *sp["rear"])):
        for s, sd in (("l", -1), ("r", 1)): wheel(bag, f"wheel_{tag}{s}", np.array([sd * (x - W / 2), y, R]), R, W, sp["rim"] + (R - sp["front"][1]) * .7, sp["style"], sd)
        rd = sp["rim"] * 1.03
        # caliper, liner, inner wall
        c = lathe([(rd * .87, -.045), (rd * .87, .028), (rd * .84, .036), (rd * .56, .036), (rd * .53, .028), (rd * .53, -.045)], 44, closed=True); v, f = c; keep = [q for q in f if all(.25 < math.atan2(v[i][2], -v[i][1]) < 1.35 for i in q)]; bag.mirror("body", "caliper", v + [x - W / 2 - .012, y, R], keep)
        Ra = sp["arch"][0 if tag == "f" else 1]; zc = R + .01
        v, f = lathe([(Ra + .02, x - .11), (Ra + .02, x - W - .10), (.10, x - W - .10)], 36, at=(0, 0, 0)); v = v[:, [0, 1, 2]] + [0, y, zc]; f = [q[::-1] for q in f if np.mean([v[i][2] for i in q]) > .27]; bag.mirror("body", "trim", v, f)

def seat(x, y, z, lean=.22, h=.60, w=.50):
    b = rbox((w, .16, h), (0, 0, h / 2), .06, 3); hd = rbox((w * .52, .09, .17), (0, .02, h + .115), .04, 3); posts = [tube([(s * .06, .01, h - .05), (s * .06, .01, h + .05)], .008, 6) for s in (-1, 1)]; wing = [rbox((.09, .13, h * .6), (s * (w / 2 - .02), .06, h * .42), .035, 2) for s in (-1, 1)]
    v, f = merge(b, hd, *posts, *wing); v = turn(v, lean); v2, f2 = rbox((w, .50, .16), (0, .28, .04), .05, 3); return merge((v + [x, y, z], f), (v2 + [x, y, z], f2))

def mirror_(bag, x, y, z, w=.19, h=.115, cap="paint"):
    def tp(bm):
        for v in bm.verts:
            if v.co.y > 0: v.co.x *= .62; v.co.z *= .6
    v, f = rbox((w, .15, h), (x + w / 2, y, z), .035, 3, taper=tp); bag.mirror("body", cap, v, f)
    v, f = rbox((w - .035, .006, h - .032), (x + w / 2, y - .075, z), .003, 1); bag.mirror("body", "trim", v, f)
    v, f = tube([(x - .06, y + .03, z - .07), (x + .03, y + .02, z - .045), (x + .07, y + .01, z - .03)], .013, 8); bag.mirror("body", "trim", v, f)

def plate_uv(w, h, y, z, tilt=0):
    """Number plate, facing the rear, in its own node with 0..1 UVs."""
    v = np.array([[-w / 2, 0, -h / 2], [w / 2, 0, -h / 2], [w / 2, 0, h / 2], [-w / 2, 0, h / 2]]); v = turn(v, tilt) + [0, y, z]; return v, [[0, 1, 2, 3]], np.tile([0, -math.cos(tilt), -math.sin(tilt)], (4, 1)), np.array([[0, 0], [1, 0], [1, 1], [0, 1]], float)
def add_plate(bag, y, z, w=.50, h=.115, tilt=0):
    v, f = rbox((w + .018, .008, h + .018), (0, 0, 0), .003, 1); bag.add("body", "trim", turn(v, tilt) + [0, y, z], f); v, f, n, u = plate_uv(w, h, y - .0065, z, tilt); bag.add("plate", "plate", v, f, n, u)
    for s in (-1, 1): v, f = rbox((.05, .03, .016), (s * .13, y + .0, z + h / 2 + .022), .004, 1); bag.add("body", "clear", v, f)

def on(S, az, off, step=.03, close=False):
    """Points and normals on S along a polyline given as (arc, height)."""
    az = np.array(az + ([az[0]] if close else []), float); d = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(az, axis=0).T))]); t = np.linspace(0, d[-1], max(3, int(d[-1] / step))); a, z = np.interp(t, d, az[:, 0]), np.interp(t, d, az[:, 1])
    p, n = S(S.find(a, z), off); return p, n
def rounded(pts, r, seg=4, close=False):
    """Round the corners of a 2D polyline."""
    pts = [np.array(p, float) for p in pts]; n = len(pts); out = []
    for i, p in enumerate(pts):
        if not close and i in (0, n - 1): out.append(p); continue
        a, b = pts[i - 1] - p, pts[(i + 1) % n] - p; la, lb = np.linalg.norm(a), np.linalg.norm(b); k = min(r, la * .48, lb * .48); a, b = p + a / la * k, p + b / lb * k
        out += [(1 - t) ** 2 * a + 2 * t * (1 - t) * p + t * t * b for t in np.linspace(0, 1, seg + 1)]
    return [tuple(q) for q in out]
def light(bag, S, az, w=.014, h=.012, off=-.022, role="lamp_glow", node="tail", mirror=True, close=False, step=.03):
    p, n = on(S, az, off, step, close)
    if close: p, n = p[:-1], n[:-1]
    v, f = sweep(p, n, rprof(w, h), close); (bag.mirror if mirror else bag.add)(node, role, v, f)
def lamp(bag, opening, depth=.07, node="tail", lens="lamp_red", housing="lamp_housing"):
    v, n, f = opening.flange(gap=.0016, roll=.0025, depth=.006, off=-.002); bag.add(node, lens, v, f, n)
    c = Patch(opening.S, opening.uv, opening.f); p, n = c.pts(-depth); bag.add("body", housing, p, c.f, n)
def panels(bag, patches, role="paint", node="body", **k):
    for p in patches:
        if p.f: v, n, f = p.flange(**k); bag.add(node, role, v, f, n)

def inset(bag, patch, off, role="trim", depth=.012, n=1): v, m, f = patch.flange(depth=depth, off=off, rings=2); bag.add("body", role, v, f, m)
def opening(body, field, ref=.03, times=1): return body.cut(field, ref, times)
FAR = 9.0
def rear(f): return lambda q: np.where(q.side < .06, f(q), FAR)
def nose(f): return lambda q: np.where(q.u > .5, f(q), FAR)
def flank(f): return lambda q: np.where(q.side > 0, f(q), FAR)
def top(f, z0=0, nz=.38): return lambda q: np.where((q.n[:, 2] > nz) & (q.z > z0), f(q), FAR)
def handle(bag, S, y, z, w=.20):
    """Flush door pull in a dark recess."""
    for s in (1,):
        a = np.interp(y, S.P[int(S.nv * .45), :, 1], S.arc); zz = np.array([z, z + .004]); p, n = S(S.find([a - w / 2, a - w / 4, a, a + w / 4, a + w / 2], [z] * 5), .003)
        v, f = sweep(p, n, rprof(.024, .012, .005)); bag.mirror("body", "paint", v, f); p2 = p - n * .004 - [0, 0, .016]; v, f = sweep(p2, n, rprof(.022, .004, .0015, 1)); bag.mirror("body", "trim", v, f)
def difuser(bag, y, z0, z1, w, fins=5, run=.62, S=None):
    """Carbon tray that climbs to the tail and follows it in plan, with a lip and short strakes."""
    x = np.linspace(-w, w, 25); e = S(S.find(x, np.full(25, z1 + .05)))[0]; e[:, 2] = z1; e[:, 1] += .016
    v = np.concatenate([e, np.c_[x * .92, np.full(25, y + run), np.full(25, z0)]]); f = [[i, i + 1, 26 + i, 25 + i] for i in range(24)]; bag.add("body", "carbon", v, [q[::-1] for q in f]); bag.add("body", "carbon", v + [0, 0, .004], f)
    bag.add("body", "carbon", *sweep(e + [0, 0, .012], np.tile([0, -1.0, .25], (25, 1)), rprof(.024, .040, .009)))
    for k in np.linspace(-w * .78, w * .78, fins):
        r = np.interp(k, e[:, 0], e[:, 1]) + .02; P = [(r, z1 + .01), (r + .010, z1 - .030), (r + .06, z1 - .052), (y + run - .05, z0 - .012), (y + run, z0 + .01)]; n = len(P); t = .005
        v = np.array([[k - t, a, b] for a, b in P] + [[k + t, a, b] for a, b in P]); f = [list(range(n)), [n + i for i in range(n)][::-1]] + [[(i + 1) % n, i, n + i, n + (i + 1) % n] for i in range(n)]; f = f if signed(v, f) > 0 else [q[::-1] for q in f]; bag.add("body", "carbon", v, f)
def pipe_on(bag, S, x, z, rx, rz, out=.006): pipe(bag, x, S(S.find([x], [z]))[0][0][1] - out, z, rx, rz)
def pipe(bag, x, y, z, rx=.044, rz=None, l=.16, mirror=True, role="metal"):
    k = (rz or rx) / rx; r = rx; add = bag.mirror if mirror else bag.add
    v, f = lathe([(r * .70, .10), (r * .76, .02), (r * .80, .002), (r * .92, -.004), (r, .003), (r, l)], 26, "Y"); f = f if signed(v, f) > 0 else f; v = v * [1, 1, k] + [x, y, z]
    o = v[f[2 * 5 + 4]]; nn = np.cross(o[1] - o[0], o[2] - o[0]); c = o.mean(0) - [x, o.mean(0)[1], z]; f = f if nn @ c > 0 else [q[::-1] for q in f]; add("body", role, v, f)
    v, f = lathe([(.0005, .09), (r * .72, .09)], 18, "Y"); add("body", "rubber", v * [1, 1, k] + [x, y, z], f)

def loops(patch):
    """Ordered boundary loops of a patch, as vertex index lists."""
    e = {(a, b) for f in patch.f for a, b in zip(f, f[1:] + f[:1])}; nx = {a: b for a, b in e if (b, a) not in e}; out = []
    while nx:
        a = next(iter(nx)); l = [a]; b = nx.pop(a)
        while b in nx: l.append(b); b = nx.pop(b)
        out.append(l)
    return out
def flank_uv(S, yz, hint=.45):
    """uv on the flank (between the corners) at the given (y, z) points."""
    i0, i1 = int(S.uR * (S.nu - 1)), int(S.uF * (S.nu - 1)); out = []; v = hint
    for y, z in yz:
        for _ in range(9): r = S.P[int(np.clip(v, 0, 1) * (S.nv - 1)), i0:i1, 1]; u = i0 + np.interp(y, r, np.arange(len(r))); c = np.maximum.accumulate(S.P[:int(S.nv * .7), int(u), 2]); v = .4 * v + .6 * np.interp(z, c, np.arange(len(c)) / (S.nv - 1))
        out.append((u / (S.nu - 1), v))
    return np.array(out)
def strip(bag, S, yz, w, h, role, off=.001, step=.05, r=None):
    """A bead of trim laid along the flank."""
    yz = np.array(yz, float); d = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(yz, axis=0).T))]); t = np.linspace(0, d[-1], max(3, int(d[-1] / step))); p, n = S(flank_uv(S, np.stack([np.interp(t, d, yz[:, 0]), np.interp(t, d, yz[:, 1])], 1)), off); v, f = sweep(p, n, rprof(w, h, r)); bag.mirror("body", role, v, f)
def frame(bag, patch, role="chrome", w=.009, h=.007, keep=lambda p: True):
    """A bright bead round the edge of a pane."""
    for l in loops(patch):
        p, n = patch.S(patch.uv[l], .0005); d = np.linalg.norm(np.roll(p, -1, 0) - p, axis=1); k = np.concatenate([[True], np.cumsum(d)[:-1] % .035 < d[:-1]]); p, n = p[k], n[k]; v, f = sweep(p, n, rprof(w, h, .002, 1), True); bag.add("body", role, v, f)
def skirt(bag, S, y0, y1, z=.012, out=.022):
    """Gloss carbon blade below the doors."""
    ys = np.linspace(y0, y1, 26); e = S.P[int(S.nv * .06)]; x = np.interp(ys, e[:, 1], e[:, 0]); zz = np.interp(ys, e[:, 1], e[:, 2]); k = np.minimum(1, np.minimum(np.arange(26), 25 - np.arange(26)) / 4) ** .5
    v = np.array([[a - .10, y, b - .010 + z] for a, y, b in zip(x, ys, zz)] + [[a + out * q, y, b - .016 + z] for a, y, b, q in zip(x, ys, zz, k)] + [[a + (out + .003) * q, y, b - .006 + z + .020 * q] for a, y, b, q in zip(x, ys, zz, k)] + [[a + (out - .006) * q, y, b - .004 + z + .020 * q] for a, y, b, q in zip(x, ys, zz, k)] + [[a - .10, y, b + .004 + z] for a, y, b in zip(x, ys, zz)]); m = 26
    f = [[j * m + i, j * m + i + 1, ((j + 1) % 5) * m + i + 1, ((j + 1) % 5) * m + i] for j in range(5) for i in range(m - 1)] + [[j * m for j in range(5)][::-1], [j * m + m - 1 for j in range(5)]]; f = f if signed(v, f) > 0 else [q[::-1] for q in f]; bag.mirror("body", "carbon", v, f)
def wing(bag, xs, y, z, chord, thick=.018, role="paint", bow=.05, sag=.0):
    """A thin blade across the tail."""
    sec = [(0, 0), (.10, .55), (.35, .9), (.7, .65), (1, .30), (1.0, .12), (.6, -.12), (.2, -.30)]; v = np.array([[x, y + bow * abs(x / xs[-1]) ** 3 + chord * (1 - a), z + thick * b - sag * (x / xs[-1]) ** 2 + .016 * a ** 2] for x in xs for a, b in sec]); k = len(sec)
    f = [[i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j] for i in range(len(xs) - 1) for j in range(k)] + [list(range(k)), [(len(xs) - 1) * k + j for j in range(k)][::-1]]; f = f if signed(v, f) > 0 else [q[::-1] for q in f]; bag.add("body", role, v, f)
