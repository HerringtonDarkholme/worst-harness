"""Blender side: turns numpy geometry into objects, plus small hard-surface parts."""
import bpy, bmesh, math
import numpy as np
from mathutils import Vector, Matrix

PREVIEW = {  # role: (base colour, metallic, roughness, extra)
    "paint": ((0.25, 0.1, 0.005), 0.75, 0.33, dict(coat=1)), "glass": ((0.012, 0.014, 0.016), 0, 0.03, dict(alpha=0.62)), "chrome": ((0.75, 0.76, 0.78), 1, 0.12, {}),
    "rubber": ((0.012, 0.012, 0.013), 0, 0.62, {}), "trim": ((0.012, 0.012, 0.014), 0, 0.38, {}), "lamp_red": ((0.35, 0.004, 0.003), 0, 0.08, dict(alpha=0.42, coat=1)),
    "lamp_glow": ((0.9, 0.03, 0.02), 0, 0.3, dict(emit=((1, 0.022, 0.01), 14))), "lamp_housing": ((0.10, 0.07, 0.07), 0.7, 0.28, {}), "interior": ((0.014, 0.013, 0.013), 0, 0.7, {}),
    "name": ((0.02, 0.021, 0.023), 0.3, 0.5, {}), "carbon": ((.010, .010, .011), .2, .22, dict(coat=1)), "caliper": ((.55, .30, .03), .3, .3, dict(coat=1)), "metal": ((0.33, 0.33, 0.34), 0.95, 0.34, {}), "plate": ((0.55, 0.52, 0.42), 0, 0.45, {}), "clear": ((0.6, 0.65, 0.7), 0, 0.04, dict(alpha=0.25)),
}
def material(role):
    m = bpy.data.materials.get(role)
    if m: return m
    c, me, ro, e = PREVIEW[role]; m = bpy.data.materials.new(role); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*c, 1); b.inputs["Metallic"].default_value = me; b.inputs["Roughness"].default_value = ro
    if e.get("coat"): b.inputs["Coat Weight"].default_value = 1; b.inputs["Coat Roughness"].default_value = 0.03
    if "alpha" in e: b.inputs["Alpha"].default_value = e["alpha"]; m.surface_render_method = "BLENDED"
    if "emit" in e: b.inputs["Emission Color"].default_value = (*e["emit"][0], 1); b.inputs["Emission Strength"].default_value = e["emit"][1]
    return m

ROOT = None
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

class Bag:
    """Collects geometry by (node, role); build() makes one merged object for each node."""
    def __init__(s): s.parts = {}; s.pivot = {}
    def add(s, node, role, v, f, n=None, uv=None):
        v = np.asarray(v, float).reshape(-1, 3)
        if not len(f): return s
        s.parts.setdefault(node, []).append((role, v, f, n, uv)); return s
    def mirror(s, node, role, v, f, n=None, uv=None):
        s.add(node, role, v, f, n, uv); k = np.array([-1, 1, 1]); s.add(node, role, np.asarray(v) * k, [x[::-1] for x in f], None if n is None else np.asarray(n) * k, uv)
    def report(s):
        import os
        top = max(v[:, 2].max() for r, v, *_ in s.parts["body"] if r == "paint")
        for r, v, *_ in s.parts["body"]:
            if v[:, 2].max() > top + .002: print("Error: above the roof", r, len(v), v[v[:, 2].argmax()])
        for node, parts in s.parts.items():
            if node.startswith("wheel") and node != "wheel_fr": continue
            for r, v, f, *_ in parts:
                k = sum(len(x) - 2 for x in f)
                if k > 700: print("PART", node, r, k)
    def build(s):
        out = {}
        for node, parts in s.parts.items():
            roles = list(dict.fromkeys(r for r, *_ in parts)); V, F, M, NN, U = [], [], [], [], []; o = 0
            for role, v, f, n, uv in parts:
                n = weighted(v, f) if n is None else np.asarray(n)[np.concatenate(f)] if len(n) == len(v) else np.asarray(n)
                V.append(v); F += [[i + o for i in x] for x in f]; M += [roles.index(role)] * len(f); NN.append(n); U.append(np.zeros((len(n), 2)) if uv is None else (np.asarray(uv)[np.concatenate(f)] if len(uv) == len(v) else uv)); o += len(v)
            me = bpy.data.meshes.new(node); piv = np.array(s.pivot.get(node, (0, 0, 0)), float); me.from_pydata((np.concatenate(V) - piv).tolist(), [], F); me.polygons.foreach_set("material_index", M)
            for r in roles: me.materials.append(material(r))
            me.polygons.foreach_set("use_smooth", [True] * len(F)); l = me.uv_layers.new(name="UVMap"); l.data.foreach_set("uv", np.concatenate(U).ravel())
            nn = np.concatenate(NN); nn = nn / (np.linalg.norm(nn, axis=1, keepdims=True) + 1e-12); me.update(); me.normals_split_custom_set(nn.tolist())
            ob = bpy.data.objects.new(node, me); bpy.context.scene.collection.objects.link(ob); ob.location = piv; out[node] = ob
        return out

def weighted(v, f, angle=40):
    """Area weighted corner normals that stay sharp across edges steeper than angle."""
    fn = []; c = {}
    for k, x in enumerate(f):
        q = v[x]; n = np.zeros(3)
        for i in range(1, len(x) - 1): n += np.cross(q[i] - q[0], q[i + 1] - q[0])
        fn.append(n)
        for i in x: c.setdefault(i, []).append(k)
    fn = np.array(fn); l = np.linalg.norm(fn, axis=1, keepdims=True) + 1e-15; un = fn / l; cs = math.cos(math.radians(angle)); out = []
    for k, x in enumerate(f):
        for i in x: a = c[i]; m = un[a] @ un[k] > cs; out.append(fn[a][m].sum(0))
    return np.array(out)

def bm_out(bm, M=None):
    if M is not None: bm.transform(M)
    bm.verts.ensure_lookup_table(); bm.verts.index_update(); v = np.array([x.co[:] for x in bm.verts]); f = [[x.index for x in p.verts] for p in bm.faces]; bm.free(); return v, f

def rbox(size, at=(0, 0, 0), r=0.01, seg=2, rot=None, taper=None):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    if taper: taper(bm)
    if r: bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(r, min(size) * 0.49), segments=seg, profile=0.5, affect="EDGES")
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    M = Matrix.Translation(at) @ (Matrix.Rotation(rot[0], 4, rot[1]) if rot else Matrix()); return bm_out(bm, M)

def lathe(prof, seg=48, axis="X", at=(0, 0, 0), closed=False):
    """prof: (radius, offset along the axis)."""
    v, f, n = [], [], len(prof)
    for i in range(seg):
        a = 2 * math.pi * i / seg; c, s = math.cos(a), math.sin(a)
        for r, h in prof: v.append({"X": (h, r * c, r * s), "Y": (r * s, h, r * c), "Z": (r * c, r * s, h)}[axis])
    for i in range(seg):
        for j in range(n - (0 if closed else 1)): a, b = i * n + j, ((i + 1) % seg) * n + j; k = (j + 1) % n; f.append([a, b, ((i + 1) % seg) * n + k, i * n + k])
    return np.array(v) + at, f

def sweep(path, normals, prof, closed=False, caps=True):
    """prof: (sideways, along the normal) points swept along path."""
    path, normals = np.asarray(path, float), np.asarray(normals, float); m, k = len(path), len(prof); v = []
    for i in range(m):
        a, b = path[(i - 1) % m if closed else max(i - 1, 0)], path[(i + 1) % m if closed else min(i + 1, m - 1)]; t = (b - a) / (np.linalg.norm(b - a) + 1e-12); n = normals[i] - t * (normals[i] @ t); n /= np.linalg.norm(n) + 1e-12; s = np.cross(t, n)
        v += [path[i] + s * p + n * q for p, q in prof]
    f = [[i * k + j, i * k + (j + 1) % k, ((i + 1) % m) * k + (j + 1) % k, ((i + 1) % m) * k + j] for i in range(m if closed else m - 1) for j in range(k)]
    if caps and not closed: f += [list(range(k))[::-1], [(m - 1) * k + j for j in range(k)]]
    v = np.array(v); f = [x[::-1] for x in f] if signed(v, f) < 0 else f; return v, f

def signed(v, f): return sum(np.dot(v[x[0]], np.cross(v[x[i]], v[x[i + 1]])) for x in f for i in range(1, len(x) - 1))
def rprof(w, h, r=None, seg=2):
    r = min(w, h) * 0.45 if r is None else r; out = []
    for cx, cy, a in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        out += [(cx + r * math.cos(math.radians(a + 90 * k / seg)), cy + r * math.sin(math.radians(a + 90 * k / seg))) for k in range(seg + 1)]
    return out
def tube(path, r, seg=8, closed=False):
    path = np.asarray(path, float); d = path[-1] - path[0]; up = np.array([0, 0, 1.0]) if abs(d[2]) < 0.8 * np.linalg.norm(d) + 1e-9 else np.array([0, 1.0, 0])
    return sweep(path, [up] * len(path), [(r * math.cos(2 * math.pi * k / seg), r * math.sin(2 * math.pi * k / seg)) for k in range(seg)], closed)

def text(s, size, at, width=None):
    """Flat text standing upright and facing the rear (-y)."""
    c = bpy.data.curves.new("t", "FONT"); c.body = s; c.size = size; c.align_x = c.align_y = "CENTER"; c.resolution_u = 2; o = bpy.data.objects.new("t", c); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); v = np.array([x.co[:] for x in me.vertices]); f = [list(p.vertices) for p in me.polygons]; bpy.data.objects.remove(o); v[:, 0] *= (width / (v[:, 0].max() - v[:, 0].min())) if width else 1
    return np.stack([v[:, 0] + at[0], np.full(len(v), at[1]), v[:, 1] + at[2]], 1), f
