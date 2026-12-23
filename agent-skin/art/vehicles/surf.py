"""Parametric car surfacing, numpy only.

A body is a stack of closed plan curves ("levels") from sill to deck. Each level runs from the
rear centre, round the corner, along the side and round the nose. Levels are joined by a cubic
B-spline, so highlights stay clean; repeating a level tightens it into a character line.
Openings (arches, lamps, windows, panel gaps) are cut along the zero line of a 2D distance
field. Cut vertices are evaluated on the true surface, so cutting never disturbs the shading.
"""
import math
import numpy as np

def curve(pts, sig=0.16):
    """Smooth function of y through roughly the given (y, value) points."""
    pts = sorted(pts); Y = np.arange(-5, 5, 0.002); v = np.interp(Y, *zip(*pts))
    if sig:
        k = np.arange(-4 * sig, 4 * sig, 0.002); g = np.exp(-(k / sig) ** 2 / 2); g /= g.sum(); n = len(k) // 2
        v = np.convolve(np.pad(v, (n, len(k) - n - 1), mode="edge"), g, mode="valid")
    return lambda y: np.interp(y, Y, v)

def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

NU_R, NU_S, NU_F = 260, 420, 200
_th = np.linspace(0, math.pi / 2, 4001)
def _closure(aspect, n, count):
    s, c = np.sin(_th) ** (2 / n), np.cos(_th) ** (2 / n)
    d = np.concatenate([[0], np.cumsum(np.hypot(np.diff(s) * aspect, np.diff(c)))]); t = np.linspace(0, d[-1], count)
    return np.interp(t, d, s), np.interp(t, d, c)

def level(z, w, yr, yf, rr=0.35, rf=0.5, nr=3.0, nf=2.5, m=1): return dict(z=z, w=w, yr=yr, yf=yf, rr=rr, rf=rf, nr=nr, nf=nf, m=m)

class Surface:
    """levels: z is f(x, y) and w is f(y). warp(P) may push the finished points about."""
    def __init__(s, levels, warp=None, nv=520):
        rows = []
        for L in levels:
            yr, yf = L["yr"] + L["rr"], L["yf"] - L["rf"]
            sr, cr = _closure(max(L["w"](yr), 1e-3) / L["rr"], L["nr"], NU_R); sf, cf = _closure(max(L["w"](yf), 1e-3) / L["rf"], L["nf"], NU_F)
            y = np.concatenate([yr - L["rr"] * cr, np.linspace(yr, yf, NU_S + 2)[1:-1], (yf + L["rf"] * cf)[::-1]])
            x = L["w"](y) * np.concatenate([sr, np.ones(NU_S), sf[::-1]])
            rows += [np.stack([x, y, L["z"](x, y)], 1)] * L["m"]
        C = np.array(rows); C = np.concatenate([[2 * C[0] - C[1]], C, [2 * C[-1] - C[-2]]]); K = len(C)
        v = np.linspace(0, K - 3 - 1e-6, nv); i = v.astype(int); f = (v - i)[:, None, None]
        P = ((1 - f) ** 3 * C[i] + (3 * f ** 3 - 6 * f ** 2 + 4) * C[i + 1] + (-3 * f ** 3 + 3 * f ** 2 + 3 * f + 1) * C[i + 2] + f ** 3 * C[i + 3]) / 6
        if warp is not None: P = warp(P)
        P[:, 0, 0] = 0; P[:, -1, 0] = 0
        s.P = P; s.nv, s.nu = P.shape[:2]
        Pe = np.concatenate([P[:, 3:0:-1] * [-1, 1, 1], P, P[:, -2:-5:-1] * [-1, 1, 1]], 1)
        du = np.gradient(Pe, axis=1)[:, 3:-3]; dv = np.gradient(P, axis=0); n = np.cross(du, dv); l = np.linalg.norm(n, axis=2, keepdims=True)
        n = n / np.maximum(l, 1e-12); n[(l < 1e-10)[..., 0]] = [0, 0, 1]
        s.N = n if (n[s.nv // 3, s.nu // 2, 0] > 0) else -n
        t = s.N[int(s.nv * .82):]; t[t[..., 2] < 0] *= -1   # rings may fold near the spine
        # distance round the car from the rear centre, for shapes that wrap the corner
        ref = P[int(s.nv * 0.45)]; s.arc = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(ref, axis=0), axis=1))])
        s.uR, s.uF = (NU_R - 1) / (s.nu - 1), (NU_R + NU_S) / (s.nu - 1)

    def __call__(s, uv, off=0.0):
        """uv: u in [-1, 1] (sign picks the side), v in [0, 1]. Returns points, normals."""
        u, v = np.abs(uv[:, 0]) * (s.nu - 1), np.clip(uv[:, 1], 0, 1) * (s.nv - 1); sg = np.where(uv[:, 0] < 0, -1.0, 1.0)
        i, j = np.minimum(u.astype(int), s.nu - 2), np.minimum(v.astype(int), s.nv - 2); a, b = (u - i)[:, None], (v - j)[:, None]
        def g(A): return (A[j, i] * (1 - a) + A[j, i + 1] * a) * (1 - b) + (A[j + 1, i] * (1 - a) + A[j + 1, i + 1] * a) * b
        p, n = g(s.P), g(s.N); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12; p[:, 0] *= sg; n[:, 0] *= sg; return p + n * off, n

    def az(s, uv): return np.interp(np.abs(uv[:, 0]) * (s.nu - 1), np.arange(s.nu), s.arc) * np.sign(uv[:, 0])

    def find(s, a, z, vmax=0.75):
        """uv of the point at arc distance a and height z (z rises with v below vmax)."""
        u = np.interp(np.abs(a), s.arc, np.arange(s.nu)) / (s.nu - 1); k = int(s.nv * vmax); out = []
        for uu, sg, zz in zip(u, np.where(np.asarray(a) < 0, -1, 1), z):
            i = min(int(uu * (s.nu - 1)), s.nu - 2); f = uu * (s.nu - 1) - i; col = s.P[:k, i, 2] * (1 - f) + s.P[:k, i + 1, 2] * f
            out.append((sg * max(uu, 1e-6), np.interp(zz, np.maximum.accumulate(col), np.arange(k)) / (s.nv - 1)))
        return np.array(out)

    def grid(s, rear=26, side=56, front=18, ds=0.06, da=0.2, ures=None, vmin=0.0, vmax=1.0):
        us = np.concatenate([np.linspace(0, s.uR, rear, endpoint=False), np.linspace(s.uR, s.uF, side, endpoint=False), np.linspace(s.uF, 1, front + 1)])
        P, N = s.P[:, ::20], s.N[:, ::20]; step = np.linalg.norm(np.diff(P, axis=0), axis=2) / ds + np.arccos(np.clip((N[1:] * N[:-1]).sum(2), -1, 1)) / da
        w = np.concatenate([[0], np.cumsum(np.percentile(step, 75, axis=1))]); vv = np.linspace(0, 1, s.nv)
        lo, hi = np.interp([vmin, vmax], vv, w); n = max(2, int(math.ceil(hi - lo))); vs = np.interp(np.linspace(lo, hi, n + 1), w, vv)
        U = np.concatenate([-us[:0:-1], us]); nu, nv = len(U), len(vs)
        uv = np.stack(np.meshgrid(U, vs), 2).reshape(-1, 2); f = []
        for j in range(nv - 1):
            for i in range(nu - 1): a = j * nu + i; f.append([a, a + 1, a + nu + 1, a + nu] if True else None)
        return Patch(s, uv, f).orient()

class Patch:
    """Polygons whose vertices live in (u, v) on a Surface."""
    def __init__(s, surf, uv, faces, flags=None): s.S, s.uv, s.f = surf, np.asarray(uv, float), faces
    def orient(s):
        p, n = s.S(s.uv); k = len(s.f) // 2 + 7; ok = 0
        for f in s.f[:: max(1, len(s.f) // 40)]: ok += np.dot(np.cross(p[f[1]] - p[f[0]], p[f[2]] - p[f[0]]), n[f].mean(0))
        if ok < 0: s.f = [f[::-1] for f in s.f]
        return s
    def pts(s, off=0.0): return s.S(s.uv, off)
    def copy(s): return Patch(s.S, s.uv.copy(), [list(f) for f in s.f])
    def compact(s):
        used = sorted({i for f in s.f for i in f}); m = {o: n for n, o in enumerate(used)}
        return Patch(s.S, s.uv[used] if used else np.zeros((0, 2)), [[m[i] for i in f] for f in s.f])

    def refine(s, field, near):
        """Split quads close to the zero line of field, leaving no cracks."""
        q = lambda uv: field(Q(s.S, uv)); d = q(s.uv); uv = list(map(tuple, s.uv)); mid = {}
        def m(a, b):
            k = (min(a, b), max(a, b))
            if k not in mid: mid[k] = len(uv); uv.append(tuple((np.array(uv[a]) + uv[b]) / 2))
            return mid[k]
        split = [len(f) == 4 and min(abs(d[i]) for i in f) < near for f in s.f]; new = []; keep = []
        for f, sp in zip(s.f, split):
            if not sp: keep.append(f); continue
            e = [m(f[i], f[(i + 1) % 4]) for i in range(4)]; c = len(uv); uv.append(tuple(np.mean([uv[i] for i in f], 0)))
            for i in range(4): new.append([f[i], e[i], c, e[i - 1]])
        for f in keep:
            g = []
            for i, a in enumerate(f):
                g.append(a); k = (min(a, f[(i + 1) % len(f)]), max(a, f[(i + 1) % len(f)]))
                if k in mid: g.append(mid[k])
            new.append(g)
        return Patch(s.S, uv, new)

    def cut(s, field, refine=0.0, times=1, snap=0.24):
        """Returns (inside, outside), inside being where field < 0."""
        P = s
        for k in range(times if refine else 0): P = P.refine(field, refine / 2 ** k)
        uv = P.uv.copy(); q = lambda x: field(Q(P.S, np.atleast_2d(x))); d = q(uv)
        edges = {(min(a, b), max(a, b)) for f in P.f for a, b in zip(f, f[1:] + f[:1])}
        E = np.array([e for e in edges if d[e[0]] * d[e[1]] < 0])
        if len(E) == 0:
            c = [d[f].mean() < 0 for f in P.f]; return Patch(P.S, uv, [f for f, x in zip(P.f, c) if x]).compact(), Patch(P.S, uv, [f for f, x in zip(P.f, c) if not x]).compact()
        A, B = uv[E[:, 0]], uv[E[:, 1]]; lo, hi = np.zeros(len(E)), np.ones(len(E)); da = d[E[:, 0]]
        for _ in range(14): t = (lo + hi) / 2; same = q(A + (B - A) * t[:, None]) * da > 0; lo, hi = np.where(same, t, lo), np.where(same, hi, t)
        t = (lo + hi) / 2; X = A + (B - A) * t[:, None]; best = {}
        for k, (a, b) in enumerate(E):
            for v, tt in ((a, t[k]), (b, 1 - t[k])):
                if tt < snap and tt < best.get(v, (9,))[0]: best[v] = (tt, k)
        for v, (_, k) in best.items(): uv[v] = X[k]; d[v] = 0
        d[np.abs(d) < 1e-9] = 0; uv = list(uv); cutv = {}
        for k, (a, b) in enumerate(E):
            if d[a] * d[b] < 0: cutv[(a, b)] = len(uv); uv.append(X[k])
        ins, outs = [], []
        for f in P.f:
            sg = [np.sign(d[i]) for i in f]
            if not any(x < 0 for x in sg): outs.append(f); continue
            if not any(x > 0 for x in sg): ins.append(f); continue
            for want, dst in ((-1, ins), (1, outs)):
                g = []
                for i, a in enumerate(f):
                    b = f[(i + 1) % len(f)]
                    if d[a] == 0 or np.sign(d[a]) == want: g.append(a)
                    if d[a] * d[b] < 0: g.append(cutv[(min(a, b), max(a, b))])
                if len(g) > 2: dst.append(g)
        uv = np.array(uv); return Patch(P.S, uv, ins).compact(), Patch(P.S, uv, outs).compact()

    def flange(s, gap=0.0022, roll=0.0035, depth=0.014, skip=None, off=0.0, rings=3):
        """Final geometry: verts, normals, faces, with every edge rolled over and turned inward."""
        p, n = s.S(s.uv, off); cnt = {}
        for f in s.f:
            for a, b in zip(f, f[1:] + f[:1]): cnt[(a, b)] = 1
        be = [(a, b) for (a, b) in cnt if (b, a) not in cnt]
        # the mirrored seam at x = 0 (deck spine) is not a real edge
        be = [(a, b) for a, b in be if not (abs(p[a][0]) < 1e-4 and abs(p[b][0]) < 1e-4 and n[a][2] > 0.8)]
        if skip is not None: q = Q(s.S, s.uv); sk = skip(q); be = [(a, b) for a, b in be if not (sk[a] and sk[b])]
        out = {}
        for a, b in be:
            o = np.cross(p[b] - p[a], n[a] + n[b]); o /= np.linalg.norm(o) + 1e-12
            for i in (a, b): out[i] = out.get(i, 0) + o
        V, N, F = [p.copy()], [n.copy()], [list(f) for f in s.f]; ids = list(out); O = np.array([out[i] / (np.linalg.norm(out[i]) + 1e-9) for i in ids]).reshape(-1, 3)
        if not ids: return p, n, F
        pi, ni = p[ids], n[ids]; V[0][ids] = pi - O * (gap + roll); base = len(p); m = {v: k for k, v in enumerate(ids)}; c = len(ids)
        prof = [(gap + 0.3 * roll, 0.3 * roll, 0.7, 0.7), (gap, roll, 1, 0.05), (gap, depth, 1, 0)] if rings == 3 else [(gap, roll, .85, .5), (gap, depth, 1, 0)] if rings == 2 else [(gap, depth, .9, .4)]
        for a, d, on, nn in prof: V.append(pi - O * a - ni * d); q = O * on + ni * nn; N.append(q / np.linalg.norm(q, axis=1, keepdims=True))
        for a, b in be:
            r = [a, b]
            for k in range(rings): x, y = base + k * c + m[a], base + k * c + m[b]; F.append([r[1], r[0], x, y]); r = [x, y]
        return np.concatenate(V), np.concatenate(N), F

class Q:
    """What a distance field may ask about query points."""
    def __init__(s, S, uv): s.S, s.uv = S, uv; s.u = np.abs(uv[:, 0]); p, s.n = S(uv); s.x, s.y, s.z = p.T; s.p = p; s.a = np.abs(S.az(uv))
    @property
    def side(s): return s.u - s.S.uR   # > 0 forward of the rear corner

# 2D distance fields
def circle(px, py, cx, cy, r): return np.hypot(px - cx, py - cy) - r
def box(px, py, x0, x1, y0, y1, r=0.0):
    dx, dy = np.abs(px - (x0 + x1) / 2) - (x1 - x0) / 2 + r, np.abs(py - (y0 + y1) / 2) - (y1 - y0) / 2 + r
    return np.hypot(np.maximum(dx, 0), np.maximum(dy, 0)) + np.minimum(np.maximum(dx, dy), 0) - r
def poly(px, py, pts, r=0.0):
    pts = np.array(pts, float); n = len(pts); area = sum(pts[i - 1][0] * pts[i][1] - pts[i][0] * pts[i - 1][1] for i in range(n)); pts = pts if area > 0 else pts[::-1]
    if r:   # pull the corners in by r, then grow back round
        q = []
        for i in range(n):
            a, b, c = pts[i - 1], pts[i], pts[(i + 1) % n]; e, f = (b - a) / np.linalg.norm(b - a), (c - b) / np.linalg.norm(c - b); nn = np.array([-e[1] - f[1], e[0] + f[0]]); nn /= np.linalg.norm(nn) + 1e-9
            q.append(b + nn * r / max(0.3, nn @ np.array([-e[1], e[0]])))
        pts = np.array(q)
    d = np.full(len(px), 1e9); s = np.ones(len(px)); P = np.stack([px, py], 1)
    for i in range(n):
        a, b = pts[i], pts[i - 1]; e, w = b - a, P - a; t = np.clip((w @ e) / (e @ e), 0, 1)[:, None]; d = np.minimum(d, ((w - e * t) ** 2).sum(1))
        c1, c2, c3 = P[:, 1] >= a[1], P[:, 1] < b[1], e[0] * w[:, 1] > e[1] * w[:, 0]; s = np.where((c1 & c2 & c3) | (~c1 & ~c2 & ~c3), -s, s)
    return s * np.sqrt(d) - r
def line(px, py, pts):
    """Signed distance to an open polyline: positive on its left. Extends past both ends."""
    pts = [np.array(p, float) for p in pts]; pts[0] = pts[0] + (pts[0] - pts[1]) * 40; pts[-1] = pts[-1] + (pts[-1] - pts[-2]) * 40
    d = np.full(len(px), 1e9); s = np.ones(len(px)); P = np.stack([px, py], 1)
    for a, b in zip(pts, pts[1:]):
        e, w = b - a, P - a; t = np.clip((w @ e) / (e @ e), 0, 1)[:, None]; q = np.sqrt(((w - e * t) ** 2).sum(1)); cr = e[0] * w[:, 1] - e[1] * w[:, 0]; take = q < d - 1e-9
        s = np.where(take, np.sign(cr), s); d = np.minimum(d, q)
    return d * s
