"""Shared tools: periodic textures, distance-field modelling, vertex and texture baking, a small quantised GLB writer.
Blender axes in, three.js axes out: (x, y, z) -> (x, z, -y)."""
import bpy, bmesh, json, math, os, struct, subprocess, sys, zlib
import numpy as np
from mathutils import Matrix, Vector, Euler
HERE = os.path.dirname(os.path.abspath(__file__)); ASSETS = os.path.normpath(os.path.join(HERE, "../../../assets/abyss"))
TMP = os.environ.get("OCEAN_TMP", "/tmp/ocean"); os.makedirs(TMP, exist_ok=True)
sstep = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
mix = lambda a, b, t: a + (b - a) * t


# ---------------------------------------------------------------- images
def png(path, a):
    a = np.clip(np.round(a * 255), 0, 255).astype(np.uint8); a = a[..., None] if a.ndim == 2 else a; h, w, c = a.shape; raw = np.concatenate([np.zeros((h, 1), np.uint8), a.reshape(h, -1)], 1).tobytes()
    ch = lambda t, d: struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d))
    open(path, "wb").write(b"\x89PNG\r\n\x1a\n" + ch(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, {1: 0, 3: 2, 4: 6}[c], 0, 0, 0)) + ch(b"IDAT", zlib.compress(raw, 6)) + ch(b"IEND", b""))


def webp(name, a, q=80):
    p = f"{TMP}/{name}.png"; png(p, a); out = f"{ASSETS}/ocean-{name}.webp"; subprocess.run(["/opt/homebrew/bin/cwebp", "-quiet", "-sharp_yuv", "-m", "6", "-q", str(q), "-alpha_q", "80", p, "-o", out], check=True); print("WEBP", name, a.shape, os.path.getsize(out) // 1024, "KB"); return out


def spectral(n, beta, seed, lo=1, hi=None, stretch=(1, 1)):
    """Noise that tiles: white noise filtered in frequency space. 0..1, mean about 0.5."""
    r = np.random.default_rng(seed); f = np.fft.rfft2(r.standard_normal((n, n))); fy = np.fft.fftfreq(n)[:, None] * n * stretch[1]; fx = np.fft.rfftfreq(n)[None] * n * stretch[0]; k = np.hypot(fx, fy); k[0, 0] = 1
    g = k ** -beta * (k >= lo) * (np.exp(-(k / hi) ** 2) if hi else 1); g[0, 0] = 0; a = np.fft.irfft2(f * g, (n, n)); return np.clip(0.5 + a / a.std() * 0.18, 0, 1)


def normals(h, k):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; dy = (np.roll(h, 1, 0) - np.roll(h, -1, 0)) * k; l = 1 / np.sqrt(dx * dx + dy * dy + 1); return np.stack([-dx * l, -dy * l, l], 2) * 0.5 + 0.5


# ---------------------------------------------------------------- 3D noise on arrays of points
_P = np.random.default_rng(7).random((64, 64, 64)).astype(np.float32)


def noise(p):
    i = np.floor(p).astype(np.int32); f = (p - i).astype(np.float32); f = f * f * (3 - 2 * f); x, y, z = [i[..., k] & 63 for k in range(3)]; X, Y, Z = (x + 1) & 63, (y + 1) & 63, (z + 1) & 63; a, b, c = f[..., 0], f[..., 1], f[..., 2]
    l = lambda u, v, t: u + (v - u) * t
    return l(l(l(_P[x, y, z], _P[X, y, z], a), l(_P[x, Y, z], _P[X, Y, z], a), b), l(l(_P[x, y, Z], _P[X, y, Z], a), l(_P[x, Y, Z], _P[X, Y, Z], a), b), c)


def fbm(p, n=5, ridged=False):
    v, a, t = 0, 0.5, 0
    for k in range(n):
        q = noise(p + k * 17.3); v = v + a * (1 - np.abs(2 * q - 1) if ridged else q); t += a; a *= 0.5; p = p * 2.03
    return v / t


# ---------------------------------------------------------------- distance fields
smin = lambda a, b, k: (lambda h: b + (a - b) * h - k * h * (1 - h))(np.clip(0.5 + 0.5 * (b - a) / k, 0, 1))
smax = lambda a, b, k: -smin(-a, -b, k)


def ball(p, c, r):
    r = np.broadcast_to(np.array(r, np.float32), 3); q = (p - np.array(c, np.float32)); k = np.linalg.norm(q / r, axis=-1); return k * (k - 1) / np.maximum(np.linalg.norm(q / (r * r), axis=-1), 1e-6)


def tube(p, pts, radii, k=None, flat=None):
    """Smooth union of round cones along a polyline. flat=(axis, factor) squashes the cross-section."""
    d = None; pts = [np.array(q, np.float32) for q in pts]
    for a, b, ra, rb in zip(pts[:-1], pts[1:], radii[:-1], radii[1:]):
        ab = b - a; t = np.clip(((p - a) @ ab) / max(ab @ ab, 1e-9), 0, 1); q = p - a - t[..., None] * ab
        if flat: q = q.copy(); q[..., flat[0]] *= flat[1]
        e = np.linalg.norm(q, axis=-1) - (ra + (rb - ra) * t); d = e if d is None else (smin(d, e, k) if k else np.minimum(d, e))
    return d


def block(p, c, r, seed, faces=11):                             # an angular boulder: planes that cut a ball
    g = np.random.default_rng(seed); q = (p - np.array(c, np.float32)) / np.array(r, np.float32); d = np.linalg.norm(q, axis=-1) - 1.02
    for i in range(faces): n = g.normal(size=3); n /= np.linalg.norm(n); e = q @ n.astype(np.float32) - g.uniform(0.6, 0.92); d = np.maximum(d, e)
    return d * float(np.mean(r))


def surface(name, f, lo, hi, voxel, adaptivity=0.0):
    """Mesh of f(points) = 0."""
    import openvdb as vdb
    lo, hi = np.array(lo, float), np.array(hi, float); n = np.ceil((hi - lo) / voxel).astype(int) + 1; A = np.empty(n, np.float32); y, z = np.meshgrid(lo[1] + np.arange(n[1]) * voxel, lo[2] + np.arange(n[2]) * voxel, indexing="ij")
    step = max(1, int(3e6 // (n[1] * n[2])))
    for s in range(0, n[0], step):
        e = min(s + step, n[0]); x = lo[0] + np.arange(s, e) * voxel; p = np.empty((e - s, n[1], n[2], 3), np.float32); p[..., 0] = x[:, None, None]; p[..., 1] = y; p[..., 2] = z; A[s:e] = f(p)
    w = 3 * voxel; g = vdb.FloatGrid(w); g.gridClass = vdb.GridClass.LEVEL_SET; g.copyFromArray(np.clip(A, -w, w)); P, T, Q = g.convertToPolygons(0.0, adaptivity)
    me = bpy.data.meshes.new(name); me.from_pydata((P * voxel + lo).tolist(), [], [t[::-1].tolist() for t in T] + [q[::-1].tolist() for q in Q]); me.update(); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    bm = bmesh.new(); bm.from_mesh(me); parts = islands(bm); big = max(map(len, parts)); bmesh.ops.delete(bm, geom=[v for q in parts if len(q) < big * 0.004 for v in q], context="VERTS"); bm.to_mesh(me); bm.free(); smooth(o); print("SDF", name, n, len(me.vertices)); return o


def islands(bm):
    seen, out = set(), []
    for v in bm.verts:
        if v in seen: continue
        q, part = [v], []; seen.add(v)
        while q:
            u = q.pop(); part.append(u)
            for e in u.link_edges:
                w = e.other_vert(u)
                if w not in seen: seen.add(w); q.append(w)
        out.append(part)
    return out


def smooth(o, on=True): o.data.polygons.foreach_set("use_smooth", [on] * len(o.data.polygons)); o.data.update()
def get(me, src, key, d, dtype=np.float32): a = np.empty(len(src) * d, dtype); src.foreach_get(key, a); return a.reshape(-1, d) if d > 1 else a
def verts(o): return get(o.data, o.data.vertices, "co", 3)
def norms(o): return get(o.data, o.data.vertex_normals, "vector", 3)
def put(o, p): o.data.vertices.foreach_set("co", np.asarray(p, np.float32).ravel()); o.data.update()
def push(o, d): put(o, verts(o) + norms(o) * np.asarray(d)[:, None])


def paint(o, name, rgb):
    a = o.data.color_attributes.get(name) or o.data.color_attributes.new(name, "FLOAT_COLOR", "POINT"); c = np.ones((len(o.data.vertices), 4), np.float32); c[:, :3] = rgb if np.ndim(rgb) == 2 else np.asarray(rgb)[:, None]; a.data.foreach_set("color", c.ravel()); o.data.color_attributes.active_color = a


def apply(o, kind, **k):
    m = o.modifiers.new("m", kind); [setattr(m, a, b) for a, b in k.items()]; bpy.context.view_layer.objects.active = o
    with bpy.context.temp_override(object=o, active_object=o, selected_objects=[o]): bpy.ops.object.modifier_apply(modifier=m.name)


def lower(o, name, tris):
    me = o.data.copy(); me.name = name; q = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(q); n = sum(len(p.vertices) - 2 for p in me.polygons); apply(q, "DECIMATE", ratio=min(1, tris / n), use_collapse_triangulate=True); smooth(q); return q


def only(*obs):
    bpy.ops.object.select_all(action="DESELECT"); [o.select_set(True) for o in obs]; bpy.context.view_layer.objects.active = obs[-1]


# ---------------------------------------------------------------- baking
def cycles(samples):
    s = bpy.context.scene; s.render.engine = "CYCLES"; p = bpy.context.preferences.addons["cycles"].preferences; p.compute_device_type = "METAL"; p.get_devices(); [setattr(d, "use", d.type == "METAL") for d in p.devices]; s.cycles.device = "GPU"; s.cycles.samples = samples; return s


def emit(name, attr):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); o, e, a = t.nodes.new("ShaderNodeOutputMaterial"), t.nodes.new("ShaderNodeEmission"), t.nodes.new("ShaderNodeVertexColor"); a.layer_name = attr; t.links.new(a.outputs[0], e.inputs[0]); t.links.new(e.outputs[0], o.inputs[0]); return m


def bake_maps(high, low, size, name, cage, color="col", angle=66, margin=0.004, ao=0.6, q=(82, 80)):
    """Normal and colour (times occlusion) from the dense mesh to the light one."""
    only(low); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.smart_project(angle_limit=math.radians(angle), island_margin=margin, scale_to_bounds=False); bpy.ops.object.mode_set(mode="OBJECT")
    s = cycles(24); w = bpy.data.worlds.new("w"); s.world = w; w.light_settings.distance = cage * 12; plain = bpy.data.materials.new("plain"); plain.use_nodes = True; hm = emit("c", color); high.data.materials.clear(); high.data.materials.append(hm); low.data.materials.clear(); low.data.materials.append(plain)
    im = bpy.data.images.new("b", size, size, float_buffer=True); im.colorspace_settings.name = "Non-Color"; t = plain.node_tree.nodes.new("ShaderNodeTexImage"); t.image = im; plain.node_tree.nodes.active = t; r = s.render.bake; r.use_selected_to_active = True; r.cage_extrusion = cage; r.max_ray_distance = cage * 2.5; r.margin = 8; only(high, low)
    def go(kind): bpy.ops.object.bake(type=kind); a = np.empty(size * size * 4, np.float32); im.pixels.foreach_get(a); return a.reshape(size, size, 4)[::-1, :, :3].copy()
    n = go("NORMAL"); c = go("EMIT"); high.data.materials.clear(); high.data.materials.append(bpy.data.materials.new("d")); a = go("AO")[..., :1] if ao else 1; print("BAKE", name, "ao", np.mean(a))
    webp(f"{name}-n", n, q[0]); webp(f"{name}-c", np.clip(c * (1 - ao + ao * a), 0, 1) ** (1 / 2.2), q[1])


def bake_vertices(obs, samples=96, extra=(), distance=2.5):
    """Two channels per vertex: r = light of a soft sky straight above with bounces, g = occlusion."""
    s = cycles(samples); w = bpy.data.worlds.new("sky"); s.world = w; w.use_nodes = True; t = w.node_tree; bg = t.nodes["Background"]; tc, sep, ramp = t.nodes.new("ShaderNodeTexCoord"), t.nodes.new("ShaderNodeSeparateXYZ"), t.nodes.new("ShaderNodeMapRange")
    bg.inputs[0].default_value = (1, 1, 1, 1); ramp.inputs[1].default_value = -0.15; ramp.inputs[2].default_value = 1.0; ramp.inputs[3].default_value = 0.0; ramp.inputs[4].default_value = 1.4; t.links.new(tc.outputs["Generated"], sep.inputs[0]); t.links.new(sep.outputs["Z"], ramp.inputs[0]); t.links.new(ramp.outputs[0], bg.inputs[1]); w.light_settings.distance = distance
    m = bpy.data.materials.new("grey"); m.use_nodes = True; m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.45, 0.45, 0.45, 1); s.render.bake.target = "VERTEX_COLORS"; s.render.bake.use_selected_to_active = False
    for o in (*obs, *extra): o.data.materials.clear(); o.data.materials.append(m); o.data.polygons.foreach_set("material_index", [0] * len(o.data.polygons))
    for o in obs:
        got = []
        for kind in ("DIFFUSE", "AO"):
            a = o.data.color_attributes.get("bk") or o.data.color_attributes.new("bk", "FLOAT_COLOR", "POINT"); o.data.color_attributes.active_color = a; only(o)
            bpy.ops.object.bake(type=kind, **({"pass_filter": {"DIRECT", "INDIRECT"}} if kind == "DIFFUSE" else {})); a = o.data.color_attributes["bk"]; c = np.empty(len(o.data.vertices) * 4, np.float32); a.data.foreach_get("color", c); got.append(c.reshape(-1, 4)[:, 0].copy())
        bakes[o.name] = np.clip(np.stack(got, 1), 0, 1); print("VBAKE", o.name, bakes[o.name].mean(0))


bakes = {}


# ---------------------------------------------------------------- glb
class Glb:
    def __init__(s): s.blob, s.views, s.acc, s.meshes, s.nodes, s.tris = bytearray(), [], [], [], [], 0

    def view(s, a, target, stride=None):
        while len(s.blob) % 4: s.blob.append(0)
        s.views.append({"buffer": 0, "byteOffset": len(s.blob), "byteLength": a.nbytes, "target": target, **({"byteStride": stride} if stride else {})}); s.blob.extend(a.tobytes()); return len(s.views) - 1

    def attr(s, a, kind, norm=True, bounds=False):
        ft = {"i1": 5120, "u1": 5121, "i2": 5122, "u2": 5123, "u4": 5125, "f4": 5126}[a.dtype.str[1:]]; pad = -a.shape[1] * a.itemsize % 4 // a.itemsize; b = np.concatenate([a, np.zeros((len(a), pad), a.dtype)], 1) if pad else a
        s.acc.append({"bufferView": s.view(np.ascontiguousarray(b), 34962, b.shape[1] * b.itemsize), "componentType": ft, "count": len(a), "type": kind, "normalized": norm, **({"min": a.min(0).tolist(), "max": a.max(0).tolist()} if bounds else {})}); return len(s.acc) - 1

    def add(s, o, uv=False, extra=None, crease=None):
        """extra: {name: (n, 1..4) values 0..1 per vertex}. crease: angle in degrees, above which an edge stays hard."""
        me = o.data
        if crease: smooth(o); me.set_sharp_from_angle(angle=math.radians(crease))
        me.calc_loop_triangles(); L = len(me.loops); vi = get(me, me.loops, "vertex_index", 1, np.int32); M = np.array(o.matrix_world); co = verts(o) @ M[:3, :3].T + M[:3, 3]; nr = get(me, me.corner_normals, "vector", 3) @ np.linalg.inv(M[:3, :3]); nr /= np.maximum(np.linalg.norm(nr, axis=1, keepdims=True), 1e-9)
        T = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1); co, nr = T(co), T(nr); c = (co.max(0) + co.min(0)) / 2; k = float((co.max(0) - co.min(0)).max() / 2)
        cols = [("POSITION", np.round((co - c) / k * 32767).astype(np.int16)[vi], "VEC3"), ("NORMAL", np.round(nr * 127).astype(np.int8), "VEC3")]
        if uv: u = get(me, me.uv_layers.active.data, "uv", 2); cols.append(("TEXCOORD_0", np.round(np.clip(np.stack([u[:, 0], 1 - u[:, 1]], 1), 0, 1) * 65535).astype(np.uint16), "VEC2"))
        for n, a in (extra or {}).items(): cols.append((n, np.round(np.clip(a, 0, 1) * 255).astype(np.uint8)[vi], f"VEC{a.shape[1]}"))
        raw = np.concatenate([np.ascontiguousarray(a).view(np.uint8).reshape(L, -1) for _, a, _ in cols], 1); _, first, inv = np.unique(np.ascontiguousarray(raw).view(np.dtype((np.void, raw.shape[1]))).ravel(), return_index=True, return_inverse=True)
        idx = inv.reshape(-1)[get(me, me.loop_triangles, "loops", 3, np.int32)]; idx = idx[(idx[:, 0] != idx[:, 1]) & (idx[:, 1] != idx[:, 2]) & (idx[:, 0] != idx[:, 2])]; u, at = np.unique(idx, return_index=True); rank = u[np.argsort(at)]; remap = np.zeros(len(first), np.int64); remap[rank] = np.arange(len(rank)); idx = remap[idx]
        at = {n: s.attr(a[first[rank]], kind, True, n == "POSITION") for n, a, kind in cols}; ind = idx.ravel().astype(np.uint16 if len(rank) < 65535 else np.uint32); s.acc.append({"bufferView": s.view(ind, 34963), "componentType": 5123 if ind.dtype == np.uint16 else 5125, "count": len(ind), "type": "SCALAR"})
        s.meshes.append({"name": o.name, "primitives": [{"attributes": at, "indices": len(s.acc) - 1}]}); s.nodes.append({"name": o.name, "mesh": len(s.meshes) - 1, "translation": c.tolist(), "scale": [k] * 3}); s.tris += len(idx); print("MESH", o.name, len(idx), "tris", len(rank), "verts")

    def write(s, name):
        while len(s.blob) % 4: s.blob.append(0)
        e = ["KHR_mesh_quantization"]; j = json.dumps({"asset": {"version": "2.0"}, "extensionsUsed": e, "extensionsRequired": e, "scene": 0, "scenes": [{"nodes": list(range(len(s.nodes)))}], "nodes": s.nodes, "meshes": s.meshes, "accessors": s.acc, "bufferViews": s.views, "buffers": [{"byteLength": len(s.blob)}]}, separators=(",", ":")).encode(); j += b" " * (-len(j) % 4)
        p = f"{ASSETS}/ocean-{name}.glb"; open(p, "wb").write(struct.pack("<4sII", b"glTF", 2, 28 + len(j) + len(s.blob)) + struct.pack("<I4s", len(j), b"JSON") + j + struct.pack("<I4s", len(s.blob), b"BIN\0") + s.blob); print("GLB", name, os.path.getsize(p) // 1024, "KB", s.tris, "tris")


def fresh(): bpy.ops.wm.read_factory_settings(use_empty=True)


def look(path, eye, at, fov=50, size=(1280, 720), exposure=0.0, attr=None):
    """Quick EEVEE look at the models, only for checking."""
    s = bpy.context.scene; s.render.engine = "BLENDER_EEVEE"; s.eevee.taa_render_samples = 8; s.render.resolution_x, s.render.resolution_y = size; c = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); bpy.context.collection.objects.link(c); c.data.sensor_fit = "VERTICAL"; c.data.angle = math.radians(fov); c.data.clip_end = 2000
    c.location = eye; c.rotation_euler = (Vector(at) - Vector(eye)).to_track_quat("-Z", "Y").to_euler(); s.camera = c; w = bpy.data.worlds.new("lw"); s.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (0.25, 0.3, 0.35, 1); w.node_tree.nodes["Background"].inputs[1].default_value = 0.6
    if attr:
        for o in bpy.data.objects:
            if o.type == "MESH" and attr in o.data.color_attributes: o.data.materials.clear(); m = bpy.data.materials.new("v"); m.use_nodes = True; v = m.node_tree.nodes.new("ShaderNodeVertexColor"); v.layer_name = attr; m.node_tree.links.new(v.outputs[0], m.node_tree.nodes["Principled BSDF"].inputs["Base Color"]); o.data.materials.append(m)
    l = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN")); l.data.energy = 3; l.rotation_euler = (0.7, 0.2, 0.6); bpy.context.collection.objects.link(l); s.view_settings.view_transform = "Standard"; s.view_settings.exposure = exposure; s.render.filepath = path; bpy.ops.render.render(write_still=True); bpy.data.objects.remove(c); bpy.data.objects.remove(l)
