"""Rock that frames the view: one tall cliff, used several times at other angles, and one arch. bl.sh cliffs.py [look]"""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
fresh(); R = np.random.default_rng(21); rnd = lambda a=0.0, b=1.0: a + (b - a) * R.random()
SHELF = [(rnd(-11, 11), rnd(-1.5, 1.8), z + rnd(-1.5, 1.5), rnd(2.5, 5.5), rnd(2.2, 4.2), rnd(0.8, 2.4)) for z in np.arange(-17, 18, 1.35)]      # ledges, where things grow


def rough(p, d): return d + (fbm(p * 0.13, 4) - 0.5) * 4.2 + (fbm(p * 0.62 + 5, 4) - 0.5) * 1.2 + (fbm(p * 2.1, 3, True) - 0.5) * 0.24 + (np.abs((p[..., 2] * 0.42 + noise(p * 0.16) * 2.2) % 1 - 0.5) - 0.25) * 0.7


def cliff(p):                                                # the face looks along -y
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; q = p + (np.stack([noise(p * 0.45 + s) for s in (0, 20, 40)], -1) - 0.5) * 1.6; d = np.maximum(np.abs(x) - 11.5 + 1.8 * np.sin(z * 0.3), np.maximum(-y - 0.3 + 2.2 * noise(np.stack([x * 0.12, 0 * x, z * 0.05], -1)), y - 6.5)); d = np.maximum(d, np.abs(z) - 18.5)
    for i, (a, b, c, u, v, w) in enumerate(SHELF): d = np.minimum(d, block(q, (a, b, c), (u, v, w), 100 + i))
    return rough(p, d)


def arch(p):
    q = p + (np.stack([noise(p * 0.4 + s) for s in (3, 23, 43)], -1) - 0.5) * 2.2; pts = [(-9.5, 0, -9), (-9.2, 0, -2), (-7.2, 0.4, 3.6), (-2.6, 0.6, 6.6), (2.6, 0.2, 6.4), (6.6, -0.4, 3.2), (8.6, -0.2, -2.4), (9.6, 0, -9)]
    d = tube(q, pts, [4.0, 2.8, 2.3, 1.9, 1.7, 2.0, 2.5, 3.6], 1.2)
    for i in range(24): k = rnd(0, 6.99); a, b = np.array(pts[int(k)]), np.array(pts[int(k) + 1]); c = a + (b - a) * (k % 1); d = np.minimum(d, block(q, tuple(c + [rnd(-1, 1), rnd(-1.6, 1.6), rnd(-0.6, 1.0)]), (rnd(1.2, 2.6), rnd(1.2, 2.4), rnd(0.8, 1.7)), 300 + i))
    return d + (rough(p, d) - d) * 0.6


out = []
for name, f, lo, hi, v, n in (("cliff", cliff, (-16, -7, -20), (16, 8, 20), 0.2, 12000), ("arch", arch, (-15, -6, -12), (15, 6, 11), 0.18, 8000)):
    h = surface(name + "_hi", f, lo, hi, v); o = lower(h, name, n); bpy.data.objects.remove(h)
    if name == "cliff":                                      # nobody sees the back
        bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm, geom=[k for k in bm.faces if k.calc_center_median().y > 5.2 or k.normal.y > 0.75], context="FACES"); bm.to_mesh(o.data); bm.free(); smooth(o)
    out.append(o)
if "look" in sys.argv: out[1].location = (30, 0, 0); look(f"{TMP}/cliffs.png", (12, -62, 4), (14, 0, 0), size=(1400, 800))
else:
    out[1].location = (200, 0, 0); bpy.context.view_layer.update(); bake_vertices(out, distance=4); out[1].location = (0, 0, 0); bpy.context.view_layer.update(); g = Glb(); [g.add(o, extra={"_LIGHT": bakes[o.name]}) for o in out]; g.write("cliffs")
