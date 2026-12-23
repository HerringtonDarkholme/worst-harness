"""Small modelling kit. Everything is written in the three.js frame (metres, y up, z toward the driver);
C turns it into Blender's z-up frame only when Blender objects are made, and export.py turns it back."""
import bpy, bmesh, math, os
import numpy as np
from mathutils import Matrix, Vector

C = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
PI, TAU = math.pi, math.tau


def device(sc):
    """Cycles on the processor, in tiles, on a few threads: the graphics chip took far more of the shared memory. DEVICE=gpu only when
    the computer is free. THREADS=8 for more threads; Blender's own -t wins over it."""
    y = sc.cycles
    if os.environ.get("DEVICE") == "gpu":
        p = bpy.context.preferences.addons["cycles"].preferences; p.compute_device_type = "METAL"; p.get_devices(); y.device = "GPU"
        for d in p.devices: d.use = d.type == "METAL"
    else: y.device = "CPU"
    sc.render.use_persistent_data = False; y.use_auto_tile = True; y.tile_size = 1024; y.denoising_use_gpu = False; sc.render.threads_mode = "FIXED"; sc.render.threads = int(os.environ.get("THREADS", "4"))


def xf(pos=(0, 0, 0), rot=(0, 0, 0), scale=1.0):
    """three.js TRS: Euler order XYZ, i.e. Rx * Ry * Rz."""
    s = (scale,) * 3 if np.isscalar(scale) else scale
    return (Matrix.Translation(pos) @ Matrix.Rotation(rot[0], 4, "X") @ Matrix.Rotation(rot[1], 4, "Y")
            @ Matrix.Rotation(rot[2], 4, "Z") @ Matrix.Diagonal((*s, 1)))


class Geo:
    """Polygons with per-corner UVs. angle = smoothing angle in degrees."""
    def __init__(self, v, f, uv=None, angle=40):
        self.v = np.asarray(v, float).reshape(-1, 3); self.f = [list(p) for p in f]
        self.uv = None if uv is None else np.asarray(uv, float).reshape(-1, 2); self.angle = angle

    def copy(self): return Geo(self.v.copy(), self.f, None if self.uv is None else self.uv.copy(), self.angle)

    def at(self, pos=(0, 0, 0), rot=(0, 0, 0), scale=1.0):
        g = self.copy(); m = np.array(xf(pos, rot, scale)); g.v = g.v @ m[:3, :3].T + m[:3, 3]
        if np.linalg.det(m[:3, :3]) < 0: g = g.flip()
        return g

    def flip(self):
        uv = None
        if self.uv is not None:
            out, k = [], 0
            for p in self.f: out.append(self.uv[k:k + len(p)][::-1]); k += len(p)
            uv = np.concatenate(out)
        return Geo(self.v, [p[::-1] for p in self.f], uv, self.angle)

    def __add__(self, o):
        n = len(self.v)
        uv = None if self.uv is None or o.uv is None else np.concatenate([self.uv, o.uv])
        return Geo(np.concatenate([self.v, o.v]), self.f + [[i + n for i in p] for p in o.f], uv, self.angle)

    def normals(self):
        return np.array([np.cross(self.v[p[1]] - self.v[p[0]], self.v[p[2]] - self.v[p[0]]) if len(p) == 3 else newell(self.v[p]) for p in self.f])

    def split(self, test):
        """Divide the faces by test(unit normal, centre). Returns (yes, no)."""
        n = self.normals(); n /= np.maximum(np.linalg.norm(n, axis=1), 1e-20)[:, None]; got = ([], []); uvs = ([], []); k = 0
        for i, p in enumerate(self.f):
            w = 0 if test(n[i], self.v[p].mean(0)) else 1; got[w].append(p)
            if self.uv is not None: uvs[w].append(self.uv[k:k + len(p)])
            k += len(p)
        out = []
        for ps, u in zip(got, uvs):
            used = sorted({i for p in ps for i in p}); m = {a: b for b, a in enumerate(used)}
            out.append(Geo(self.v[used], [[m[i] for i in p] for p in ps], np.concatenate(u) if u else None, self.angle))
        return out

    def box_uv(self, scale=1.0):
        """Metre-scale projection along the main axis of each face."""
        n = self.normals(); out = []
        for i, p in enumerate(self.f):
            a = int(np.argmax(np.abs(n[i]))); q = self.v[p] * scale
            out.append(q[:, [2, 1]] if a == 0 else q[:, [0, 2]] if a == 1 else q[:, [0, 1]])
        self.uv = np.concatenate(out); return self

    def plane_uv(self, w, h, cx=0, cy=0, mirror=False):
        q = np.concatenate([self.v[p][:, :2] for p in self.f]); u = (q[:, 0] - cx) / w + 0.5
        self.uv = np.stack([1 - u if mirror else u, (q[:, 1] - cy) / h + 0.5], 1); return self


def newell(q):
    r = np.roll(q, -1, 0); return np.array([((q[:, 1] - r[:, 1]) * (q[:, 2] + r[:, 2])).sum(), ((q[:, 2] - r[:, 2]) * (q[:, 0] + r[:, 0])).sum(), ((q[:, 0] - r[:, 0]) * (q[:, 1] + r[:, 1])).sum()])


def from_bm(bm, angle=40):
    bm.verts.ensure_lookup_table(); bm.verts.index_update()
    g = Geo([v.co[:] for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces], None, angle); bm.free(); return g


def rbox(w, h, d, r=0.003, seg=3):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = Vector((v.co.x * w, v.co.y * h, v.co.z * d))
    r = min(r, w / 2.02, h / 2.02, d / 2.02)
    if r > 0: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=r, segments=seg, profile=0.5, affect="EDGES", clamp_overlap=True)
    return from_bm(bm)


def grid(P, close_u=False, uv=None, angle=60, flip=False):
    """P[j][i] points; faces wind so that dP/di x dP/dj points out."""
    P = np.asarray(P, float); H, W = P.shape[:2]; f, cu = [], []
    if uv is None:
        du = np.linalg.norm(np.diff(P, axis=1), axis=2).mean(0); u = np.concatenate([[0], np.cumsum(du)])
        if close_u: u = np.append(u, u[-1] + np.linalg.norm(P[:, 0] - P[:, -1], axis=1).mean())
        dv = np.linalg.norm(np.diff(P, axis=0), axis=2).mean(1); v = np.concatenate([[0], np.cumsum(dv)])
    else: u, v = uv
    for j in range(H - 1):
        for i in range(W if close_u else W - 1):
            k = (i + 1) % W; q = [j * W + i, j * W + k, (j + 1) * W + k, (j + 1) * W + i]; t = [(u[i], v[j]), (u[i + 1], v[j]), (u[i + 1], v[j + 1]), (u[i], v[j + 1])]
            f.append(q[::-1] if flip else q); cu += t[::-1] if flip else t
    return weld(Geo(P.reshape(-1, 3), f, cu, angle))


def weld(g, eps=1e-7):
    """Merge equal points and drop collapsed faces, so that poles and closed rings shade smoothly."""
    key = np.round(g.v / eps).astype(np.int64); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1)
    f, uv, k = [], [], 0
    for p in g.f:
        q = [int(inv[i]) for i in p]; keep = [i for i in range(len(q)) if q[i] != q[i - 1]]
        if len(keep) > 2: f.append([q[i] for i in keep]); (uv.append(g.uv[k:k + len(p)][keep]) if g.uv is not None else None)
        k += len(p)
    return Geo(g.v[first], f, np.concatenate(uv) if uv else None, g.angle)


def lathe(profile, n=48, angle=35, spun=False):
    """profile: (radius, z) listed so the outside is on the left when walking it (front to back)."""
    p = np.asarray(profile, float); a = np.arange(n) / n * TAU
    P = np.stack([np.stack([r * np.cos(a), r * np.sin(a), np.full(n, z)], 1) for r, z in p])
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]); r = p[:, 0].max()
    return grid(P, True, ((np.arange(n + 1) / n * (0.5 if spun else TAU * r)), s), angle, flip=True)


def arc(cx, cz, r, a0, a1, n):
    return [(cx + r * math.cos(t), cz + r * math.sin(t)) for t in np.radians(np.linspace(a0, a1, n + 1))]


def frames(path, up=(0, 1, 0)):
    p = np.asarray(path, float); t = np.gradient(p, axis=0); t /= np.linalg.norm(t, axis=1)[:, None]
    s = np.cross(t, np.asarray(up, float)); s /= np.linalg.norm(s, axis=1)[:, None]; return p, t, s, np.cross(s, t)


def sweep(path, section, up=(0, 1, 0), closed=True, caps=False, angle=50):
    p, t, s, n = frames(path, up); sec = np.asarray(section, float)
    P = p[:, None] + s[:, None] * sec[None, :, :1] + n[:, None] * sec[None, :, 1:]
    g = grid(P, closed, None, angle, flip=True)
    if caps:
        for q, rev in ((P[0], False), (P[-1], True)):
            idx = list(range(len(q))); c = Geo(q, [idx[::-1] if rev else idx], None, angle); c.box_uv(); g = g + c
        g = weld(g)
    return g


def catmull(pts, n):
    p = np.asarray(pts, float); p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); m = len(p) - 3; out = []
    for x in np.linspace(0, m, n):
        i = min(int(x), m - 1); t = x - i; a, b, c, d = p[i:i + 4]
        out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(out)


def bez(a, b, c, d, n=24):
    t = np.linspace(0, 1, n + 1)[:, None]; a, b, c, d = map(np.asarray, (a, b, c, d))
    return ((1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d)


def rrect(w, h, r, cx=0, cy=0, n=6):
    out = []
    for sx, sy, a in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)): out += arc(cx + sx * (w / 2 - r), cy + sy * (h / 2 - r), r, a, a + 90, n)
    return np.array(out)


def circle(r, cx=0, cy=0, n=32): a = np.arange(n) / n * TAU; return np.stack([cx + r * np.cos(a), cy + r * np.sin(a)], 1)


def fillet(poly, r, n=5):
    """Round every corner sharper than 25 degrees."""
    p = np.asarray(poly, float); out = []
    for i in range(len(p)):
        a, b, c = p[i - 1], p[i], p[(i + 1) % len(p)]; u, v = a - b, c - b; lu, lv = np.linalg.norm(u), np.linalg.norm(v)
        if lu < 1e-9 or lv < 1e-9: continue
        if np.dot(-u / lu, v / lv) > math.cos(math.radians(25)): out.append(b); continue
        k = min(r, lu * 0.49, lv * 0.49); s, e = b + u / lu * k, b + v / lv * k
        for t in np.linspace(0, 1, n + 1): out.append((1 - t) ** 2 * s + 2 * (1 - t) * t * b + t * t * e)
    return np.array(out)


def resample(p, n):
    """Even spacing around a closed line, starting where it starts."""
    q = np.vstack([p, p[:1]]); s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))])
    t = np.arange(n) / n * s[-1]; return np.stack([np.interp(t, s, q[:, k]) for k in range(q.shape[1])], 1)


def shape(outer, holes=(), depth=0.004, bevel=0.0008, seg=2, angle=40):
    """Plate with real holes and rolled edges, from z=0 to z=depth. Sizes are kept: the bevel cuts inward."""
    cu = bpy.data.curves.new("s", "CURVE"); cu.dimensions = "2D"; cu.fill_mode = "BOTH"
    for ring in (outer, *holes):
        sp = cu.splines.new("POLY"); sp.points.add(len(ring) - 1); sp.use_cyclic_u = True
        for q, v in zip(ring, sp.points): v.co = (q[0], q[1], 0, 1)
    cu.offset = -bevel; cu.extrude = max(0, depth / 2 - bevel); cu.bevel_depth = bevel; cu.bevel_resolution = max(0, seg - 1)
    o = bpy.data.objects.new("s", cu); bpy.context.collection.objects.link(o); dg = bpy.context.evaluated_depsgraph_get(); dg.update()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bmesh.ops.translate(bm, verts=bm.verts, vec=(0, 0, depth / 2))
    bpy.data.objects.remove(o); bpy.data.curves.remove(cu); bpy.data.meshes.remove(me); return from_bm(bm, angle)


def fill(outer, z=0.0):
    return Geo([(x, y, z) for x, y in outer], [list(range(len(outer)))])


def corner_normals(v, loops, starts, totals, angles):
    """Area weighted normals; a corner only blends with faces inside its smoothing angle."""
    fi = np.repeat(np.arange(len(starts)), totals); p = v[loops]; nxt = np.arange(len(loops)) + 1; ends = starts + totals; nxt[ends - 1] = starts
    q = p[nxt]; cr = np.cross(p, q); fn = np.zeros((len(starts), 3)); np.add.at(fn, fi, cr); un = fn / np.maximum(np.linalg.norm(fn, axis=1), 1e-24)[:, None]
    order = np.argsort(loops, kind="stable"); sl = loops[order]; cnt = np.bincount(loops, minlength=len(v)); beg = np.concatenate([[0], np.cumsum(cnt)[:-1]])
    k = cnt[sl]; a = np.repeat(order, k); off = np.arange(k.sum()) - np.repeat(np.cumsum(k) - k, k); b = order[np.repeat(beg[sl], k) + off]
    ok = (un[fi[a]] * un[fi[b]]).sum(1) > np.cos(np.radians(angles[fi[a]])) - 1e-6
    out = np.zeros((len(loops), 3)); np.add.at(out, a[ok], fn[fi[b[ok]]]); return out / np.maximum(np.linalg.norm(out, axis=1), 1e-24)[:, None]
