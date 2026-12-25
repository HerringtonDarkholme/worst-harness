"""The seabed: terrain, a ridge with four caves, rocks and the wreck, with the light of the water baked per vertex.
Axes are three.js x, -z, y (Blender). Run: bl.sh floor.py [look]"""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []; fresh(); R = np.random.default_rng(5); rnd = lambda a=0.0, b=1.0: a + (b - a) * R.random()
CAVES = [(-19.5, 27.6, 1.75), (-11.6, 25.8, 1.35), (-4.6, 26.6, 1.6), (3.2, 28.6, 1.25)]      # x, distance, radius


def ground(x, y):
    h = plain(x, y); M = np.array(where('stern').inverted()); W = np.array(where('stern')); q = M[:3, 0] * np.asarray(x)[..., None] + M[:3, 1] * np.asarray(y)[..., None] + M[:3, 3]; u, v = np.clip(q[..., 0], 0, 60), q[..., 1]; keel = W[2, 0] * u + W[2, 3]
    k = np.exp(-(np.maximum(np.abs(v) - 5, 0) / 5.5) ** 2) * sstep(-9, 1, q[..., 0]) * sstep(76, 60, q[..., 0]); return h + (np.maximum(keel + 0.9 + 1.0 * fbm(np.stack([x, y, 0 * y], -1).astype(np.float32) * 0.2, 3), h) - h) * k


def plain(x, y):
    p = np.stack([x, y, np.zeros_like(x)], -1).astype(np.float32); h = -7.3 + 1.9 * np.exp(-((y - 27) / 13) ** 2) * sstep(26, 2, x)
    h = h + 5.2 * np.exp(-(((x - 33) / 21) ** 2 + ((y - 58) / 15) ** 2)) + 1.3 * np.exp(-(((x - 22) / 9) ** 2 + ((y - 34) / 5) ** 2)) - 3.5 * sstep(-22, -70, x) + 5 * sstep(80, 150, y) * fbm(p * 0.03, 3)
    return h + (fbm(p * 0.075, 4) - 0.5) * 2.6 + (fbm(p * 0.33 + 9, 4) - 0.5) * 0.62 + (fbm(p * 1.3 + 3, 3, True) - 0.5) * 0.12


# ---------------------------------------------------------------- the ship: x 0 stern to 66 bow, y to port, z up from the keel
L, DECK, BREAK = 66.0, 7.0, 31.0
sheer = lambda x: DECK + 1.9 * sstep(48, 66, x) ** 1.5 + 0.5 * sstep(8, 0, x)
def beam(x, z):
    a = 5.9 * np.where(x > 46, np.sqrt(np.clip(1 - ((x - 46) / (20.2 - 2.2 * (1 - np.clip(z / 8, 0, 1)) ** 2)) ** 2, 0, 1)) ** (1.15 - 0.35 * np.clip(z / 9, 0, 1)), 1.0)
    return a * np.where(x < 9, 0.62 + 0.38 * np.sqrt(np.clip(1 - ((9 - x) / (9.5 + 8 * np.clip(z / 7, 0, 1))) ** 2, 0, 1)), 1.0)
def where(part):                                                # two halves, the bow has dropped and twisted
    top = Matrix.Translation((41.0, 51.5, -3.2)) @ Euler((math.radians(-7), math.radians(9.0), math.radians(163)), "XYZ").to_matrix().to_4x4()
    return top if part == "stern" else top @ Matrix.Translation((BREAK, 0, 0)) @ Euler((math.radians(4), math.radians(-3.6), math.radians(4)), "XYZ").to_matrix().to_4x4() @ Matrix.Translation((-BREAK + 1.2, 0, -0.9))
RAG = 1.0      # 0 keeps square corners, for windows
ship = {k: bmesh.new() for k in ("stern", "bow")}
def half(x): return "stern" if x < BREAK else "bow"


def grid(bm, us, vs, at, skip=None, thick=0.1):
    q = [[bm.verts.new(at(u, v)) for v in vs] for u in us]; made = []
    for i in range(len(us) - 1):
        for j in range(len(vs) - 1):
            if skip and skip((us[i] + us[i + 1]) / 2, (vs[j] + vs[j + 1]) / 2): continue
            a = [q[i][j], q[i + 1][j], q[i + 1][j + 1], q[i][j + 1]]
            if len({tuple(np.round(v.co, 4)) for v in a}) == 4: made.append(bm.faces.new(a))
    [bm.verts.remove(v) for r in q for v in r if not v.link_faces]
    if skip and thick:
        for f in made:
            for v in f.verts:
                if not v.tag and 0 < sum(e.is_boundary for e in v.link_edges) and len(v.link_faces) in (1, 3): v.tag = True; c = sum((e.other_vert(v).co for e in v.link_edges), Vector()) / len(v.link_edges); v.co = v.co.lerp(c, 0.75 * RAG)
    if thick and made: bmesh.ops.solidify(bm, geom=made, thickness=thick)
    return made


def cuts(a, b, step, *edges): return sorted({round(float(x), 3) for x in np.linspace(a, b, max(2, int(abs(b - a) / step) + 1))} | {round(float(e), 3) for e in edges if a < e < b})
def panel(bm, o, u, v, W, H, holes=(), t=0.08, step=1.1, eat=None):
    global RAG; RAG = 0.0; o, u, v = Vector(o), Vector(u).normalized(), Vector(v).normalized(); grid(bm, cuts(0, W, step, *[e for h in holes for e in (h[0], h[2])]), cuts(0, H, step, *[e for h in holes for e in (h[1], h[3])]), lambda a, b: o + u * a + v * b, lambda a, b: any(h[0] < a < h[2] and h[1] < b < h[3] for h in holes) or (eat and eat(o + u * a + v * b)), t); RAG = 1.0
def box(bm, c, s, rot=(0, 0, 0)): bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Translation(c) @ Euler([math.radians(r) for r in rot]).to_matrix().to_4x4() @ Matrix.Diagonal((*s, 1)))
def rod(bm, a, b, r, n=5, r2=None):
    a, b = Vector(a), Vector(b); d = b - a
    if d.length > 1e-4: bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r, radius2=r if r2 is None else r2, depth=d.length, matrix=Matrix.Translation((a + b) / 2) @ d.to_track_quat("Z", "Y").to_matrix().to_4x4())
def line(bm, pts, r, n=4): [rod(bm, a, b, r, n) for a, b in zip(pts[:-1], pts[1:])]
def cable(bm, a, b, sag, r=0.035, n=9): a, b = Vector(a), Vector(b); line(bm, [a.lerp(b, i / n) - Vector((0, 0, sag * 4 * (i / n) * (1 - i / n))) for i in range(n + 1)], r, 3)
P1 = lambda *p: float(fbm(np.array(p, np.float32)[None], 4)[0])


HOLES = [(17, 3.6, 1.9, 1.3), (26.5, 2.9, 2.6, 1.8), (37.5, 3.9, 2.3, 1.5), (43.6, 2.5, 1.5, 1.6), (49.2, 4.8, 1.2, 1.1), (10.5, 5.2, 1.0, 0.7), (34.6, 5.4, 1.3, 1.4)]
def torn(x, z, side):                                           # rusted and ripped openings, larger near the break
    j = (P1(x * 0.55, z * 0.55, side * 5 + 2) - 0.5) * 2
    if abs(x - BREAK + j * 3.0 + (z - 3) * 0.35) < 1.3 + 0.1 * z: return True
    return side > 0 and any(((x - a) / w) ** 2 + ((z - b) / h) ** 2 < 1 + j * 2.4 for a, b, w, h in HOLES)


xs = np.arange(0, L + 0.01, 0.3); zs = np.concatenate([np.linspace(0, 1, 5) * 1.2, np.arange(1.5, 7.05, 0.3), [7.0]]); zs = np.unique(np.round(zs, 3))
def skin(side):
    def at(x, z):
        f = min(z / 1.2, 1); s = sheer(x) / DECK; b = float(beam(np.array(x), np.array(z))) * (0.55 + 0.45 * math.sqrt(1 - (1 - f) ** 2)); d = (P1(x * 0.22, z * 0.3, side * 9) - 0.5) * 0.9 * min(1, z / 2) * min(1, (L - x) / 6)      # dents between the frames
        d += 0.022 * math.cos(x / 1.4 * 2 * math.pi) * min(1, z / 2) * min(1, (L - x) / 9); return Vector((x, side * max(b + d, 0.02), z * s))
    for k in ship:
        u = [x for x in xs if (x <= BREAK + 3 if k == "stern" else x >= BREAK - 3)]; grid(ship[k], u, list(zs), at, lambda a, b: torn(a, b, side) or (a > BREAK if k == "stern" else a < BREAK), 0.13)
skin(1); skin(-1)
for k, a, b in (("stern", 0.0, BREAK), ("bow", BREAK, 64.5)):    # deck, tween deck, bulkheads, frames
    bm = ship[k]; hatch = [(22, 29.0), (33.5, 41.5), (44, 52)]
    grid(bm, cuts(a, b, 0.9, *[e for h in hatch for e in h]), np.linspace(-1, 1, 15).tolist(), lambda x, v: Vector((x, v * float(beam(np.array(x), np.array(7.0))) * 0.99, sheer(x) + 0.16 * (1 - v * v) + (P1(x * 0.3, v * 3, 4) - 0.5) * 0.35)), lambda x, v: any(h[0] < x < h[1] and abs(v) < 0.62 for h in hatch) or abs(x - BREAK + (P1(x, v * 4, 1) - 0.5) * 5) < 1.0, 0.1)
    grid(bm, cuts(a + 1, b, 2.2), np.linspace(-1, 1, 7).tolist(), lambda x, v: Vector((x, v * float(beam(np.array(x), np.array(3.6))) * 0.97, 3.6 + (P1(x * 0.4, v * 3, 8) - 0.5) * 0.6)), lambda x, v: P1(x * 0.5, v * 2, 3) > 0.56, 0.1)
    for x in np.arange(a + 0.7, b, 2.1):
        for s in (1, -1): line(bm, [Vector((x, s * (float(beam(np.array(x), np.array(z))) - 0.22), z * sheer(x) / DECK)) for z in (1.3, 3.4, 5.4, 7.0)], 0.13, 4)
for x in (20.5, 30.0, 43, 53): panel(ship[half(x)], (x, -5.4, 0.6), (0, 1, 0), (0, 0, 1), 10.8, 6.2, t=0.1, step=1.6, eat=lambda p: P1(p.y * 0.4, p.z * 0.4, p.x) > 0.62)
for a, b in ((22, 29.0), (33.5, 41.5), (44, 52)):               # hatch coamings and what is left of the covers
    bm = ship[half((a + b) / 2)]; w = 3.66; z = DECK + 0.1
    for s in (1, -1): panel(bm, (a, s * w, z), (1, 0, 0), (0, 0, 1), b - a, 0.95, t=0.12); panel(bm, ((a if s < 0 else b), -w, z), (0, 1, 0), (0, 0, 1), 2 * w, 0.95, t=0.12)
    for i in range(int((b - a) / 1.6)):
        if rnd() < 0.62: box(bm, (a + 0.8 + i * 1.6 + rnd(-0.1, 0.1), rnd(-0.6, 0.6), z + 1.05 + rnd(-0.12, 0.25)), (1.5, 2 * w * rnd(0.72, 1.02), 0.14), (rnd(-9, 9), rnd(-5, 5), rnd(-5, 5)))


def rail(bm, pts, h=1.05, gone=0.3):
    for i, (a, b) in enumerate(zip(pts[:-1], pts[1:])):
        a, b = Vector(a), Vector(b); lean = Vector((rnd(-0.12, 0.12), rnd(-0.18, 0.18), 0)); top = Vector((0, 0, h * rnd(0.86, 1.02))) + lean; rod(bm, a, a + top, 0.045, 4)
        if rnd() > gone: [rod(bm, a + top * k, b + Vector((0, 0, h)) * k, 0.032, 3) for k in (0.38, 0.7, 1.0)]
        elif rnd() < 0.5: rod(bm, a + top, a + (b - a) * 0.8 + Vector((0, 0, rnd(-0.5, 0.4))), 0.032, 3)
def edge(a, b, step, s): return [Vector((x, s * (float(beam(np.array(x), np.array(7.0))) - 0.08), sheer(x) + 0.05)) for x in np.arange(a, b, step)]
for s in (1, -1):
    rail(ship["stern"], edge(19.5, 30, 1.5, s), gone=0.25); rail(ship["bow"], edge(33, 50, 1.5, s), gone=0.42)
    p = edge(50, 65.9, 0.8, s); grid(ship["bow"], list(range(len(p))), [0, 0.5, 1.0], lambda i, v: p[int(i)] + Vector((0, s * 0.10 * v, v * 1.05)), lambda i, v: P1(i * 0.35, v, s * 3) > 0.6, 0.09)      # bulwark
    p = edge(0.2, 6, 0.8, s); grid(ship["stern"], list(range(len(p))), [0, 0.5, 1.0], lambda i, v: p[int(i)] + Vector((0, 0, v * 1.0)), None, 0.09)

# superstructure, four tiers, stepped, leaning with the ship
bm = ship["stern"]; z = DECK + 0.1; tiers = [(4.5, 19.0, 5.3, 2.7), (6.0, 18.4, 4.6, 2.6), (8.0, 18.0, 4.3, 2.5), (10.5, 17.6, 4.1, 2.6)]
for t, (a, b, w, h) in enumerate(tiers):
    win = lambda n, W, lo, hi, ww: [((i + 0.5) * W / n - ww / 2, lo, (i + 0.5) * W / n + ww / 2, hi) for i in range(n) if not (t == 0 and i % 3 == 1)]; tall = t == 3; eat = (lambda k: lambda p: P1(p.x * 0.45, p.y * 0.45 + k, p.z * 0.45) > 0.70)(t * 3)
    for s in (1, -1): panel(bm, (a, s * w, z), (1, 0, 0), (0, 0, 1), b - a, h, win(5 if tall else 6, b - a, *((0.95, 2.05, 1.05) if tall else (1.0, 1.75, 0.62))) + ([(1.0, 0.1, 1.85, 2.05)] if t < 3 else []), eat=eat)
    panel(bm, (b, -w, z), (0, 1, 0), (0, 0, 1), 2 * w, h, win(7 if tall else 5, 2 * w, *((0.95, 2.1, 0.92) if tall else (1.0, 1.75, 0.7)))); panel(bm, (a, -w, z), (0, 1, 0), (0, 0, 1), 2 * w, h, win(3, 2 * w, 0.1, 2.0, 0.85), eat=eat)
    o = 0.9 if t < 3 else 0.35; panel(bm, (a - o, -w - o, z + h), (1, 0, 0), (0, 1, 0), b - a + 2 * o, 2 * (w + o), t=0.12, eat=(lambda k: lambda p: P1(p.x * 0.4, p.y * 0.4, k) > 0.74)(t))
    if t < 3:
        q = [Vector((x, w + o - 0.05, z + h + 0.1)) for x in np.arange(b + o - 0.05, a - o, -1.35)]; rail(bm, q); rail(bm, [Vector((v.x, -v.y, v.z)) for v in q]); rail(bm, [Vector((b + o - 0.05, y, z + h + 0.1)) for y in np.arange(-w - o, w + o, 1.35)])
        for i in range(9): box(bm, (a + 2.2 + i * 0.28, w + 0.5, z + 0.25 + i * (h / 9)), (0.26, 0.75, 0.05))
    panel(bm, ((a + b) / 2, -w, z), (0, 1, 0), (0, 0, 1), 2 * w, h, t=0.08, step=2); z += h
for s in (1, -1): panel(bm, (15.2, s * 4.1 if s > 0 else -7.2, z - 2.6), (1, 0, 0), (0, 1, 0), 2.6, 3.1, t=0.12); rail(bm, [Vector((15.2 + i * 1.25, s * 7.1, z - 2.5)) for i in range(3)], gone=0.1); rod(bm, (16.5, s * 6.8, z - 2.6), (16.5, s * 4.3, z - 4.6), 0.09)      # bridge wings
box(bm, (7.4, 0, z - 1.2), (3.0, 2.6, 3.8), (0, 5, 0)); rod(bm, (7.4, 0.5, z + 0.5), (7.2, 0.5, z + 1.5), 0.28, 8); rod(bm, (7.4, -0.6, z + 0.5), (7.1, -0.6, z + 1.2), 0.2, 8)                      # funnel
m = Vector((14.2, 0, z)); rod(bm, m, m + Vector((-0.35, 0.2, 6.6)), 0.2, 7, 0.10); [rod(bm, m + Vector((-0.05 * k, -w2, k)), m + Vector((-0.05 * k, w2, k + 0.1)), 0.055, 4) for k, w2 in ((2.4, 1.7), (3.9, 1.3), (5.3, 0.8))]; box(bm, m + Vector((0.3, 0.1, 2.75)), (0.3, 2.2, 0.28), (0, 0, 34)); rod(bm, m + Vector((0.8, 1.5, 0)), m + Vector((-0.1, 0, 3.6)), 0.05, 4); rod(bm, m + Vector((0.8, -1.5, 0)), m + Vector((-0.1, 0, 3.6)), 0.05, 4)
for x, y in ((9, 2.6), (12, -2.9), (16.8, 2.2)): rod(bm, (x, y, z), (x + 0.1, y, z + rnd(1.2, 2.6)), 0.03, 3)
for x, y, h in ((20.6, 3.6, 1.7), (20.8, -3.4, 1.4), (42.6, 2.9, 1.5), (31.6, -3, 1.6)): b2 = ship[half(x)]; rod(b2, (x, y, DECK), (x, y, DECK + h), 0.26, 8); rod(b2, (x, y, DECK + h), (x + 0.5, y, DECK + h + 0.25), 0.4, 8)     # cowl vents

# cargo gear: two king posts with a crosstree, one with a fallen boom
for x, h, lean in ((21.0, 11.5, 0.0), (42.8, 9.0, 1.1)):
    b2 = ship[half(x)]; base = Vector((x, 0.9, DECK)); top = base + Vector((lean, lean * 0.5, h)); rod(b2, base, top, 0.62, 10, 0.46); rod(b2, top, top + Vector((0, 0, 0.9)), 0.16, 6); box(b2, top - Vector((0, 0, 0.3)), (1.5, 3.4, 0.24)); rail(b2, [top + Vector((0.7, y, -0.2)) for y in (-1.6, -0.5, 0.6, 1.6)], 0.8, 0.1)
    for i in range(int(h / 0.5)): rod(b2, base.lerp(top, i * 0.5 / h) + Vector((0.62, -0.22, 0)), base.lerp(top, i * 0.5 / h) + Vector((0.62, 0.22, 0)), 0.03, 3)
    tip = base + Vector((9.5, 2.6, 1.6 if lean else 4.4)); rod(b2, base + Vector((0.7, 0, 1.3)), tip, 0.2, 6, 0.13); cable(b2, top, tip, 0.3)
    for s in (1, -1): cable(b2, top - Vector((0, 0, 0.4)), (x - 4.5, s * 5.6, DECK), 0.5)
cable(ship["stern"], m + Vector((-0.3, 0.2, 6)), (21, 0.9, 18.2), 0.9); cable(ship["stern"], (21, 0.9, 18), (28.5, 4.8, 7.6), 1.8); cable(ship["bow"], (43.9, 1.4, 15.8), (62, 0, 10), 2.4)
fm = Vector((58, 0, sheer(58))); b2 = ship["bow"]; rod(b2, fm, fm + Vector((0.5, 0.5, 5.4)), 0.17, 6, 0.09); rod(b2, fm + Vector((0.3, -0.5, 3.6)), fm + Vector((0.3, 1.2, 3.8)), 0.05, 4); box(b2, fm + Vector((2, 0, 0.5)), (1.5, 2.6, 0.9)); [rod(b2, fm + Vector((2, y, 0.8)), fm + Vector((2, y + 0.7, 0.8)), 0.55, 10) for y in (-1.6, 0.9)]
for x, y in ((24.5, 4.7), (27, -4.8), (36, 4.8), (47, 4.6), (46, -4.7), (54, 3)): rod(ship[half(x)], (x, y, sheer(x)), (x, y, sheer(x) + 0.55), 0.17, 8); rod(ship[half(x)], (x + 0.5, y, sheer(x)), (x + 0.5, y, sheer(x) + 0.55), 0.17, 8)
for k, a, b in (("stern", 0.6, 29), ("bow", 32, 64)):            # rust that has grown down like icicles
    for i in range(230): x = rnd(a, b); s = 1 if rnd() < 0.8 else -1; y = s * (float(beam(np.array(x), np.array(7.0))) + 0.05); r = rnd(0.03, 0.085); q = sheer(x) - (0 if rnd() < 0.7 else rnd(0.5, 3)); rod(ship[k], (x, y, q), (x + rnd(-0.05, 0.05), y, q - rnd(0.3, 1.5) * rnd(0.4, 1)), r, 4, 0.004)
for t, (a, b, w, h) in enumerate(tiers):
    zz = DECK + 0.1 + sum(q[3] for q in tiers[: t + 1])
    for i in range(46): r = rnd(0.02, 0.06); x = rnd(a - 0.8, b + 0.8); y = w + (0.9 if t < 3 else 0.35); rod(bm, (x, y, zz), (x, y, zz - rnd(0.2, 0.9)), r, 3, 0.004)

halves = []
for k, bm in ship.items():
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.003); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new(k); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(k, me); bpy.context.collection.objects.link(o); n = sum(len(p.vertices) - 2 for p in me.polygons)
    v = verts(o); d = np.stack([fbm(v * 0.16 + s, 3) - 0.5 for s in (0, 31, 67)], 1) * [0.5, 0.7, 0.8] + np.stack([fbm(v * 0.9 + s, 2) - 0.5 for s in (5, 41, 77)], 1) * 0.10; put(o, v + d); o.data.transform(where(k)); apply(o, "DECIMATE", ratio=0.8); halves.append(o); print(k, n, "->", sum(len(p.vertices) - 2 for p in o.data.polygons))
only(*halves); bpy.ops.object.join(); wreck = bpy.context.view_layer.objects.active; wreck.name = "wreck"

# ---------------------------------------------------------------- terrain, finer near the glass
ys = np.concatenate([np.linspace(-14, 4, 10), 4 + 146 * np.linspace(0, 1, 150)[1:] ** 1.55]); t = np.linspace(-1, 1, 172); G = np.array([[(6 + 78 * s ** 0) * 0 + v * (22 + 78 * s ** 0.8) + 6 * s for v in np.sign(t) * np.abs(t) ** 1.15] for s in np.clip(ys / 150, 0, 1)]); YY = np.repeat(ys[:, None], len(t), 1); H = ground(G, YY)
me = bpy.data.meshes.new("seabed"); n = len(t); me.from_pydata(np.stack([G, YY, H], -1).reshape(-1, 3).tolist(), [], [(i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j) for i in range(len(ys) - 1) for j in range(n - 1)]); seabed = bpy.data.objects.new("seabed", me); bpy.context.collection.objects.link(seabed); smooth(seabed)


# ---------------------------------------------------------------- the ridge with its caves, and loose rocks
BLOCKS = [((cx + rnd(-r[0], r[0]) * 0.9, cy + rnd(-1, 0.6) * r[1] * 0.9, -6.0 + rnd(0, 1) ** 1.5 * r[2]), tuple(np.array((rnd(0.8, 1.5), rnd(0.8, 1.4), rnd(0.55, 1.0))) * rnd(0.55, 1.9)), int(rnd(0, 9999))) for cx, cy, r in ((-20.5, 33.5, (6, 6, 3.6)), (-26, 36, (6, 6, 5.0)), (-11.6, 32, (5, 6, 2.6)), (-15.6, 36, (5, 5, 4.2)), (-4.4, 32.6, (5, 6, 3.4)), (3.4, 34, (4.6, 5.6, 2.3)), (10.5, 34, (4, 2, 0.8))) for _ in range(13)]
def ridge(p):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; d = None; q = p + (np.stack([noise(p * 0.7 + s) for s in (0, 20, 40)], -1) - 0.5) * 0.7
    for cx, cy, r in ((-20.5, 33.5, (6.4, 6.4, 3.9)), (-25.5, 36, (6, 6, 5.2)), (-11.6, 32, (5.2, 6.4, 2.9)), (-15.6, 36, (5, 5, 4.4)), (-4.4, 32.6, (5.4, 6.3, 3.7)), (3.4, 34, (4.6, 5.6, 2.7)), (9.5, 35, (4.2, 3, 0.9)), (-34, 38, (6, 5, 3.6))): e = block(q, (cx, cy, -5.9), r, int(cx * 10) % 9999, 16); d = e if d is None else np.minimum(d, e)
    for c, r, k in BLOCKS: d = np.minimum(d, block(q, c, r, k))
    d = smax(d, -0.0 - 9 + 0 * z, 0.1) + (fbm(p * 0.9, 4) - 0.5) * 0.5 + (fbm(p * 2.8, 3, True) - 0.5) * 0.14
    for cx, cy, r in CAVES: g = float(ground(np.array(cx), np.array(cy))) + r * 0.35; t = tube(q, [(cx - 0.6, cy - 4, g - 0.4), (cx, cy + 2.0, g), (cx + 1.0, cy + 6.5, g - 0.5)], [r * 1.0, r * 0.95, r * 0.8], 0.4) + (noise(p * 1.1) - 0.5) * 0.9 * r; d = smax(d, -t, 0.1)
    return d
rock = surface("ridge_hi", ridge, (-41, 21, -9.5), (14, 44, 1.6), 0.17); ridge_lo = lower(rock, "ridge", 15000); bpy.data.objects.remove(rock)
stones = []
for k in range(4): s = surface(f"s{k}", lambda p: block(p, (0, 0, 0), (1.15, 1.0 - 0.08 * k, 0.72 + 0.06 * k), 40 + k, 13) + (fbm(p * 1.4 + k * 9, 4) - 0.5) * 0.35 + (fbm(p * 4 + k, 3, True) - 0.5) * 0.12, (-1.7,) * 3, (1.7,) * 3, 0.06); q = lower(s, f"stone{k}", 170); bpy.data.objects.remove(s); stones.append(q)
spots = [(rnd(-26, 40), rnd(12, 60), 0.15 + 0.6 * rnd() ** 3) for _ in range(74)] + [(-27.5, 22, 1.5), (9.6, 25.5, 1.1), (13, 29.5, 1.5), (18.5, 31.5, 1.9), (24, 33, 1.3), (27.5, 30, 0.9), (10.8, 22, 0.55), (34, 36, 1.6), (-9, 21.5, 0.7), (16.5, 25, 0.8), (15.6, 24.2, 0.35), (21, 21.5, 0.5), (39, 31, 1.2), (-2.5, 20, 0.4), (7.5, 19, 0.35)]
bm = bmesh.new()
for i, (x, y, r) in enumerate(spots): me = stones[i % 4].data.copy(); me.transform(Matrix.Translation((x, y, float(ground(np.array(x), np.array(y))) + r * 0.12)) @ Euler((rnd(-0.4, 0.4), rnd(-0.4, 0.4), rnd(0, 6.3))).to_matrix().to_4x4() @ Matrix.Scale(r, 4)); bm.from_mesh(me)
me = bpy.data.meshes.new("rocks"); bm.to_mesh(me); bm.free(); rocks = bpy.data.objects.new("rocks", me); bpy.context.collection.objects.link(rocks); smooth(rocks); [bpy.data.objects.remove(s) for s in stones]

# ---------------------------------------------------------------- what fell off
bm = bmesh.new(); on = lambda x, y, d=0.0: Vector((x, y, float(ground(np.array(x), np.array(y))) + d))
def sheet(x, y, w, h, r, sink=0.2): M = Matrix.Translation(on(x, y, sink)) @ Euler([math.radians(a) for a in r]).to_matrix().to_4x4(); k = rnd(0, 50); grid(bm, cuts(-w / 2, w / 2, 0.45), cuts(-h / 2, h / 2, 0.45), lambda a, b: M @ Vector((a, b, 0.5 * math.sin(a * 0.9 + k) * 0.5 + (P1(a * 0.5, b * 0.5, k) - 0.5) * 1.1)), lambda a, b: P1(a * 0.8 + k, b * 0.8, 2) > 0.6, 0.06)
for a in ((14.5, 40, 4.5, 3, (12, 24, 30)), (5, 45, 5, 3.4, (-14, 10, 70)), (25.5, 38.5, 3.4, 2.4, (50, 8, 20)), (-3, 48, 4, 3, (20, -30, 10)), (20.5, 29, 2.6, 1.8, (-18, 12, 50)), (30, 34.5, 3, 2.2, (15, 30, 5)), (12.2, 33.8, 2.2, 1.6, (62, 10, 80))): sheet(*a)
for _ in range(30): x, y = rnd(-8, 36), rnd(33, 47); a = on(x, y, 0.1); d = Vector((rnd(-1, 1), rnd(-1, 1), rnd(-0.05, 0.75))).normalized() * rnd(0.8, 4.4); rod(bm, a - d * 0.25, a + d, rnd(0.04, 0.13), 5)
for x, y, r in ((17.5, 36.5, 24), (22.5, 27.2, 70), (8.6, 37, 130)): a = on(x, y, 0.22); d = Vector((math.cos(r), math.sin(r), 0.12)) * 0.45; rod(bm, a - d, a + d, 0.29, 12); [rod(bm, a + d * k - d * 0.05, a + d * k + d * 0.05, 0.31, 12) for k in (-0.34, 0.34)]
for x, y, r, e in ((28.4, 40.4, (9, -13, 24), 1), (0.2, 42.5, (-12, 21, 100), 1)):   # two containers, corrugated
    M = Matrix.Translation(on(x, y, 0.75)) @ Euler([math.radians(a) for a in r]).to_matrix().to_4x4(); wave = lambda a: 0.07 * (1 if (a * 3.6) % 1 < 0.5 else -1)
    for s in (1, -1): grid(bm, np.arange(-3, 3.01, 0.139).tolist(), [-1.25, 0, 1.25], lambda a, b: M @ Vector((a, s * 1.2 + wave(a) + (P1(a * 0.5, b, s) - 0.5) * 0.7, b)), None, 0.04)
    grid(bm, np.linspace(-3, 3, 9).tolist(), [-1.2, 0, 1.2], lambda a, b: M @ Vector((a, b, 1.25 - 0.5 * math.exp(-(a - 1) ** 2) * (1 - (b / 1.3) ** 2))), None, 0.05); [rod(bm, M @ Vector((-3, s, -1.25)), M @ Vector((-3, s, 1.25)), 0.09, 4) for s in (-1.2, 1.2)]; [rod(bm, M @ Vector((-3, s, q)), M @ Vector((3, s, q)), 0.09, 4) for s in (-1.2, 1.2) for q in (-1.25, 1.25)]
bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new("debris"); bm.to_mesh(me); bm.free(); debris = bpy.data.objects.new("debris", me); bpy.context.collection.objects.link(debris)

all_ = [seabed, wreck, ridge_lo, rocks, debris]
for o in all_: print(o.name, sum(len(p.vertices) - 2 for p in o.data.polygons))
if "look" in args: look(f"{TMP}/floor.png", (0, 0, 1.2), (0, 10, 1.55), size=(1440, 810)); look(f"{TMP}/floor2.png", (2, 22, 8), (18, 52, -1), size=(1440, 810))
else:
    bake_vertices(all_); g = Glb()
    for o in all_: g.add(o, extra={"_LIGHT": bakes[o.name]}, crease=None if o in (seabed, ridge_lo, rocks) else 32)
    g.write("floor"); print("CAVES", [[round(cx + 0.2, 2), round(float(ground(np.array(cx), np.array(cy))) + r * 0.35, 2), -(cy + 0.4), r] for cx, cy, r in CAVES])
