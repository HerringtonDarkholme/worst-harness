"""Bake ambient occlusion and write assets/cabin/cabin.glb. Blender -b --python export.py [-- nobake]
The writer is ours because it quantises (KHR_mesh_quantization), instances stitches and screws, and keeps pivots untouched.
UV conventions: face_* keep v up (a normal three.js canvas texture fits). Every other UV follows glTF, v down.
TEXCOORD_0 of tiling materials is metres / 3.2767; TEXCOORD_1 is the occlusion atlas."""
import sys, os, bpy, json, struct, math; sys.path.insert(0, os.path.dirname(__file__))
import textures, scene
from lib import *
SPAN, SIZE, OUT = 3.2767, 2048, scene.ASSETS; args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
os.makedirs(OUT, exist_ok=True); textures.make(OUT); nodes, geo, insts, index = scene.make_scene(); sc = bpy.context.scene
NO_AO = {"glass", "screen", "paint", "ambient", "glow", "mark", "mark_deny", "mark_allow", "stitch"}; GLOSSY = {"paint", "satin", "piano", "chrome", "glass", "knob", "red_guard", "brushed", "alu", "carbon", "face_mirror", "leather"}
baked = [n for n, (o, m, f) in index.items() if m not in NO_AO and not f]


def unwrap():
    for n in baked:
        o = bpy.data.objects[n]; me = o.data; bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o; me.uv_layers.active = me.uv_layers["AO"]
        bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.0, area_weight=0.0, correct_aspect=False, scale_to_bounds=False); bpy.ops.object.mode_set(mode="OBJECT")
        # bring every face to the same texel density (world size), times its own weight
        uv = np.zeros(len(me.loops) * 2); me.uv_layers["AO"].data.foreach_get("uv", uv); uv = uv.reshape(-1, 2); w = np.zeros(len(me.polygons)); me.attributes["aow"].data.foreach_get("value", w); tot = np.zeros(len(me.polygons), int); me.polygons.foreach_get("loop_total", tot)
        me.calc_loop_triangles(); lt = np.zeros(len(me.loop_triangles) * 3, int); me.loop_triangles.foreach_get("loops", lt); t = uv[lt.reshape(-1, 3)]; a2 = np.abs(np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])).sum() / 2
        ar = np.zeros(len(me.polygons)); me.polygons.foreach_get("area", ar); k = math.sqrt(ar.sum() / max(a2, 1e-12)) * o.matrix_world.to_scale()[0]; uv *= (k * np.repeat(np.where(w < 0.12, 0.12, w), tot))[:, None]; me.uv_layers["AO"].data.foreach_set("uv", uv.ravel())
    bpy.ops.object.select_all(action="DESELECT")
    for n in baked: bpy.data.objects[n].select_set(True)
    bpy.context.view_layer.objects.active = bpy.data.objects[baked[0]]; bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.pack_islands(rotate=True, scale=True, margin_method="FRACTION", margin=2.0 / SIZE, shape_method="AABB"); bpy.ops.object.mode_set(mode="OBJECT")


def bake():
    im = bpy.data.images.new("ao", SIZE, SIZE, alpha=False, float_buffer=True); im.colorspace_settings.name = "Non-Color"; im.generated_color = (1, 1, 1, 1)
    for m in bpy.data.materials: t = m.node_tree.nodes.new("ShaderNodeTexImage"); t.image = im; m.node_tree.nodes.active = t; t.select = True
    p = bpy.context.preferences.addons["cycles"].preferences; p.compute_device_type = "METAL"; p.get_devices()
    for d in p.devices: d.use = d.type == "METAL"
    sc.render.engine = "CYCLES"; sc.cycles.device = "GPU"; sc.cycles.samples = 32; w = bpy.data.worlds.new("w"); sc.world = w; w.light_settings.distance = 0.10; sc.render.bake.margin = 3; sc.render.bake.margin_type = "EXTEND"
    still = lambda n: index[n][0] is None or not nodes[index[n][0]]["moving"]; seated = ("knob__",)      # controls that always stand on their plate
    for o in bpy.data.objects: o.data.uv_layers.active = o.data.uv_layers["AO"]; o.data.uv_layers["AO"].active_render = True
    for first in (True, False):
        bpy.ops.object.select_all(action="DESELECT")
        for o in bpy.data.objects:
            n = o.name; s = n.startswith("inst_") or still(n); target = n in baked and s == first; occl = n.startswith("inst_") and "stitch" not in n or (n in index and index[n][1] not in NO_AO - {"screen"} and (s or n.startswith(seated))); o.hide_render = not (target or (occl if first else False)); o.select_set(target)
            if target: bpy.context.view_layer.objects.active = o
        bpy.ops.object.bake(type="AO", use_clear=False)
    a = np.zeros(SIZE * SIZE * 4, np.float32); im.pixels.foreach_get(a); a = textures.blur(a.reshape(SIZE, SIZE, 4)[..., 0], 0.9, 0.9); print("AO", a.min(), a.mean(), textures.save(f"{OUT}/occlusion.webp", a, 72))

    # second bake: the light that the ambient line, displays and lit rings throw on the cabin. Becomes lightMap.
    for m in bpy.data.materials:
        b = m.node_tree.nodes["Principled BSDF"]; role = m.name; b.inputs["Emission Strength"].default_value = 0; k = GLOW.get(role)
        if k: b.inputs["Emission Color"].default_value = (*k[0], 1); b.inputs["Emission Strength"].default_value = k[1]
        if role not in NO_AO: b.inputs["Base Color"].default_value = (0.35, 0.35, 0.35, 1); b.inputs["Metallic"].default_value = 0
    w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (0, 0, 0, 1); im.pixels.foreach_set(np.tile(np.array([0, 0, 0, 1], np.float32), SIZE * SIZE)); bpy.ops.object.select_all(action="DESELECT")
    for o in bpy.data.objects:
        n = o.name; t = n in baked and not n.startswith(("wiper", "tape", "bonnet", "paddle", "screen__")); o.hide_render = not (t or (n in index and index[n][1] in {*GLOW, "screen"})) or n.startswith(("tape", "screen__", "face_centre")); o.select_set(t)
        if t: bpy.context.view_layer.objects.active = o
    bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"}, use_clear=False); a = np.zeros(SIZE * SIZE * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(SIZE, SIZE, 4)[..., :3]
    a = np.stack([textures.blur(np.minimum(a[..., i], 2), 1.6, 1.6) for i in range(3)], 2); a = np.maximum(a.reshape(SIZE // 2, 2, SIZE // 2, 2, 3).mean((1, 3)), 0); top = float(np.quantile(a.max(2), 0.997)); print("LIGHT", top, textures.save(f"{OUT}/glow.webp", np.clip(a / top, 0, 1) ** (1 / 2.2), 80))


GLOW = {"ambient": ((1, 0.323, 0.074), 14), "glow": ((1, 0.323, 0.074), 4), **{f"face_{n}": (c, k) for n, c, k in (("driver", (1, 0.80, 0.62), 0.16), ("touch", (1, 0.80, 0.62), 0.10), ("mode", (1, 0.80, 0.62), 0.14), ("model", (1, 0.80, 0.62), 0.14), ("knob", (1, 0.80, 0.62), 0.2))}}
unwrap()
if "nobake" not in args: bake()

# ------------------------------------------------------------------ glb
blob, views, access, meshes, gnodes, mats, tris = bytearray(), [], [], [], [], [], 0
FT = {np.dtype("int8"): 5120, np.dtype("uint8"): 5121, np.dtype("int16"): 5122, np.dtype("uint16"): 5123, np.dtype("uint32"): 5125, np.dtype("float32"): 5126}


def view(data, target=None, stride=None):
    while len(blob) % 4: blob.append(0)
    v = dict(buffer=0, byteOffset=len(blob), byteLength=len(data)); blob.extend(data)
    if target: v["target"] = target
    if stride: v["byteStride"] = stride
    views.append(v); return len(views) - 1


def acc(a, kind, norm=False, pad=0, target=34962, bounds=False):
    n = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}[kind]; b = a if not pad else np.concatenate([a, np.zeros((len(a), pad), a.dtype)], 1); stride = b.shape[1] * b.itemsize if b.ndim > 1 else None
    r = dict(bufferView=view(b.tobytes(), target, stride if target == 34962 else None), componentType=FT[a.dtype], count=len(a), type=kind)
    if norm: r["normalized"] = True
    if bounds: r["min"], r["max"] = [float(x) if a.dtype.kind == "f" else int(x) for x in a.min(0)], [float(x) if a.dtype.kind == "f" else int(x) for x in a.max(0)]
    access.append(r); return len(access) - 1


def mat(role):
    if role not in mats: mats.append(role)
    return mats.index(role)


def pack(me, role, quant=True):
    """Triangles with shared, quantised corners. Returns (mesh index, centre, scale, triangle count)."""
    me.calc_loop_triangles(); L = len(me.loops); m = np.array(C)[:3, :3]; g = lambda n, d, src, a: (src.foreach_get(a, n), n.reshape(-1, d))[1]
    vi = g(np.zeros(L, int), 1, me.loops, "vertex_index")[:, 0]; co = g(np.zeros(len(me.vertices) * 3), 3, me.vertices, "co")[vi] @ m; nr = g(np.zeros(L * 3), 3, me.corner_normals, "vector") @ m
    uv = g(np.zeros(L * 2), 2, me.uv_layers["UVMap"].data, "uv"); ao = g(np.zeros(L * 2), 2, me.uv_layers["AO"].data, "uv"); lt = g(np.zeros(len(me.loop_triangles) * 3, int), 3, me.loop_triangles, "loops"); face = role.startswith("face_")
    c, s = (co.max(0) + co.min(0)) / 2, float((co.max(0) - co.min(0)).max() / 2) or 1.0; cols = []
    cols.append(np.round((co - c) / s * 32767).astype(np.int16) if quant else co.astype(np.float32)); small = role not in GLOSSY and not face
    cols.append(np.round(nr * (127 if small else 32767)).astype(np.int8 if small else np.int16)); plain = role not in ("leather", "tan", "suede", "carbon", "alu", "brushed")
    if face: cols.append(uv.astype(np.float32))
    elif not plain: q = np.stack([uv[:, 0], -uv[:, 1]], 1) / SPAN; q -= np.round(q.mean(0) * SPAN) / SPAN; assert np.abs(q).max() <= 1, (me.name, q.min(0), q.max(0)); cols.append(np.round(q * 32767).astype(np.int16))
    if role not in NO_AO and not face: cols.append(np.round(np.clip(np.stack([ao[:, 0], 1 - ao[:, 1]], 1), 0, 1) * 65535).astype(np.uint16))
    raw = np.concatenate([np.ascontiguousarray(x).view(np.uint8).reshape(L, -1) for x in cols], 1); _, first, inv = np.unique(np.ascontiguousarray(raw).view(np.dtype((np.void, raw.shape[1]))).ravel(), return_index=True, return_inverse=True)
    idx = inv.reshape(-1)[lt]; idx = idx[(idx[:, 0] != idx[:, 1]) & (idx[:, 1] != idx[:, 2]) & (idx[:, 0] != idx[:, 2])]; order = np.unique(idx, return_index=True); rank = order[0][np.argsort(order[1])]; remap = np.zeros(len(first), int); remap[rank] = np.arange(len(rank)); idx = remap[idx]; cols = [x[first[rank]] for x in cols]
    at = {"POSITION": acc(cols[0], "VEC3", quant, 1 if quant else 0, bounds=True), "NORMAL": acc(cols[1], "VEC3", True, 1)}; i = 2
    if face or not plain: at["TEXCOORD_0"] = acc(cols[i], "VEC2", not face); i += 1
    if role not in NO_AO and not face: at["TEXCOORD_1"] = acc(cols[i], "VEC2", True)
    ind = idx.ravel().astype(np.uint16 if len(rank) < 65535 else np.uint32); meshes.append(dict(name=me.name, primitives=[dict(attributes=at, indices=acc(ind, "SCALAR", target=34963), material=mat(role))])); return len(meshes) - 1, c, s, len(idx)


def trs(m): t, r, s = m.decompose(); return dict(translation=[round(x, 7) for x in t], rotation=[r.x, r.y, r.z, r.w], scale=[s[0]] * 3)


ids = {}
for n, d in nodes.items(): ids[n] = len(gnodes); gnodes.append(dict(name=n, **trs(d["local"])))
roots = [ids[n] for n, d in nodes.items() if not d["parent"]]
for n, d in nodes.items():
    if d["parent"]: gnodes[ids[d["parent"]]].setdefault("children", []).append(ids[n])
for n, (owner, role, face) in index.items():
    me, c, s, t = pack(bpy.data.objects[n].data, role); tris += t; k = len(gnodes); gnodes.append(dict(name=n, mesh=me, translation=c.tolist(), scale=[s] * 3)); (gnodes[ids[owner]].setdefault("children", []) if owner else roots).append(k)
shared = tris
for n, d in insts.items():
    me = scene.make_mesh(n, [(d["geo"], 1)]); m, c, s, t = pack(me, d["mat"], False); tris += t * len(d["m"]); shared += t; T, R, S = zip(*[x.decompose() for x in d["m"]])
    a = dict(TRANSLATION=acc(np.array([x[:] for x in T], np.float32), "VEC3", target=None), ROTATION=acc(np.round(np.array([(q.x, q.y, q.z, q.w) for q in R]) * 32767).astype(np.int16), "VEC4", True, target=None), SCALE=acc(np.array([x[:] for x in S], np.float32), "VEC3", target=None))
    roots.append(len(gnodes)); gnodes.append(dict(name=f"inst_{n}", mesh=m, extensions=dict(EXT_mesh_gpu_instancing=dict(attributes=a))))
names = ["leather_normal", "leather_rough", "brushed_normal", "brushed_rough", "smudge_rough", "carbon_normal", "carbon_tone", "suede_nap", "occlusion", "glow"]; geom = len(blob)
images = [dict(name=n, mimeType="image/webp", bufferView=view(open(f"{OUT}/{n}.webp", "rb").read())) for n in names]
while len(blob) % 4: blob.append(0)
ext = ["KHR_mesh_quantization", "EXT_mesh_gpu_instancing", "EXT_texture_webp"]
j = dict(asset=dict(version="2.0", generator="night-shift art/cabin/export.py", extras=dict(textures=names, uvSpan=SPAN)), extensionsUsed=ext, extensionsRequired=ext, scene=0, scenes=[dict(nodes=roots)], nodes=gnodes, meshes=meshes, materials=[dict(name=r) for r in mats],
         accessors=access, bufferViews=views, buffers=[dict(byteLength=len(blob))], images=images, samplers=[dict(magFilter=9729, minFilter=9987, wrapS=10497, wrapT=10497)], textures=[dict(name=n, sampler=0, extensions=dict(EXT_texture_webp=dict(source=i))) for i, n in enumerate(names)])
js = json.dumps(j, separators=(",", ":")).encode(); js += b" " * (-len(js) % 4); total = 12 + 8 + len(js) + 8 + len(blob)
open(f"{OUT}/cabin.glb", "wb").write(struct.pack("<4sII", b"glTF", 2, total) + struct.pack("<I4s", len(js), b"JSON") + js + struct.pack("<I4s", len(blob), b"BIN\0") + blob)
for n, (o, r, f) in index.items():
    if f: m = bpy.data.objects[n]; q = np.zeros(len(m.data.vertices) * 3); m.data.vertices.foreach_get("co", q); q = q.reshape(-1, 3); u = np.zeros(len(m.data.loops) * 2); m.data.uv_layers["UVMap"].data.foreach_get("uv", u); e = [x for x in np.unique(np.round(u.reshape(-1, 2)[:, 0], 4))]; k = nodes[o]["world"].to_scale()[0] if o else 1; print("FACE", n, "extent", np.round((q.max(0) - q.min(0)) * k, 4), "u", u.reshape(-1, 2).min(0), u.reshape(-1, 2).max(0))
print(f"GLB {total / 1e6:.2f} MB, geometry {geom / 1e6:.2f} MB, triangles drawn {tris}, stored {shared}, mesh nodes {len(index) + len(insts)}, materials {len(mats)}")
