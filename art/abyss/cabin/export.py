"""Bake occlusion and light, then write assets/abyss/cabin.glb. Blender -b --python export.py [-- nobake]
The writer is ours because it quantises (KHR_mesh_quantization) and keeps pivots untouched. Work files go to $ABYSS_TMP.
UV conventions: face_* and dome keep v up (a normal three.js canvas texture fits). Every other UV follows glTF, v down.
TEXCOORD_0 of tiling materials is metres / 6.5534; TEXCOORD_1 is the baked atlas:
  occlusion  grey, contact shade
  glow       R light lines, G displays, B water through the dome, each on its own, so the runtime can tint and dim them alone
  answer     R deny pad, G allow pad, both baked raised"""
import sys, os, bpy, json, struct, math; sys.path.insert(0, os.path.dirname(__file__))
import textures, scene, build
from lib import *
SPAN, SIZE, OUT, TMP = 6.5534, 2048, scene.OUT, scene.TMP; args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
os.makedirs(OUT, exist_ok=True); textures.make(TMP); nodes, geo, index = scene.make_scene(); sc = bpy.context.scene
LIT = {"line", "glow", "mark", "etch", "mark_deny", "mark_allow", "skirt_deny", "skirt_allow", "key_deny", "key_allow", "acrylic", "acrylic_rim", "dome"}; NO_AO = {"glass", "screen", *LIT}; TILED = {"graphite", "titanium", "ceramic", "shell", "glass"}; FINE = {"titanium", "glass", "screen", "graphite", "ceramic"}   # 16 bit normals
faced = lambda role: role.startswith(("face_", "key_")) or role == "dome"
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
    sc.render.engine = "CYCLES"; sc.cycles.device = "GPU"; w = bpy.data.worlds.new("w"); sc.world = w; w.light_settings.distance = 0.07; sc.render.bake.margin = 3; sc.render.bake.margin_type = "EXTEND"; sc.render.bake.use_clear = False
    for o in bpy.data.objects: o.data.uv_layers.active = o.data.uv_layers["AO"]; o.data.uv_layers["AO"].active_render = True
    role = lambda o: index[o.name][1]; solid = lambda o: role(o) not in NO_AO or role(o) == "screen"; lift = lambda up: [setattr(o, "matrix_world", C @ nodes[index[o.name][0]]["world"] @ Matrix.Translation((0, 0, 0.006 * up)) @ CI) for o in bpy.data.objects if o.name.startswith("pad_")]
    CI = scene.CI

    def run(kind, samples, seen, **k):
        sc.cycles.samples = samples; bpy.ops.object.select_all(action="DESELECT")
        for o in bpy.data.objects:
            t = o.name in baked; o.hide_render = not (t or seen(o)); o.select_set(t)
            if t: bpy.context.view_layer.objects.active = o
        bpy.ops.object.bake(type=kind, use_clear=False, **k); a = np.zeros(SIZE * SIZE * 4, np.float32); im.pixels.foreach_get(a); return a.reshape(SIZE, SIZE, 4)
    a = run("AO", 48, solid)[..., 0]; print("AO", a.min(), a.mean(), textures.save(f"{TMP}/occlusion.webp", textures.blur(a, 0.9, 0.9), 74))

    # light, one source per colour channel. Every surface is a grey mirror of nothing: only the light matters here
    def light(name, lamps, samples, shrink, quality, seen):
        for m in bpy.data.materials:
            b = m.node_tree.nodes["Principled BSDF"]; c, e = lamps.get(m.name, ((0, 0, 0), 0)); b.inputs["Emission Color"].default_value = (*c, 1); b.inputs["Emission Strength"].default_value = e; dark = m.name in ("screen", "black", "rubber") or m.name.startswith("face_")
            b.inputs["Base Color"].default_value = (*((0.02,) * 3 if dark else (0.30,) * 3), 1); b.inputs["Metallic"].default_value = 0; b.inputs["Specular IOR Level"].default_value = 0
        im.pixels.foreach_set(np.tile(np.array([0, 0, 0, 1], np.float32), SIZE * SIZE)); a = run("DIFFUSE", samples, seen, pass_filter={"DIRECT", "INDIRECT"})[..., :3]
        a = np.stack([textures.blur(np.minimum(a[..., i], 6), 2.2, 2.2) for i in range(3)], 2); n = SIZE // shrink; a = np.maximum(a.reshape(n, shrink, n, shrink, 3).mean((1, 3)), 0); top = [max(1e-6, float(np.quantile(a[..., i], 0.9992))) for i in range(3)]
        TOP[name] = [round(x, 5) for x in top]; print("LIGHT", name, top, textures.save(f"{TMP}/{name}.webp", np.clip(a / top, 0, 1) ** (1 / 2.2), quality))
    w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (0, 0, 0, 1); lift(0)
    face = {f"face_{n}": ((0, 1, 0), 1) for n in ("gauges", "dive", "touch", "mode", "model", "knob")}
    light("glow", {"line": ((1, 0, 0), 12), "dome": ((0, 0, 1), 1), **face}, 160, 2, 92, lambda o: solid(o) or role(o) in ("line", "dome") or role(o) in face)
    lift(1); light("answer", {"key_deny": ((1, 0, 0), 1), "key_allow": ((0, 1, 0), 1), "mark_deny": ((1, 0, 0), 4), "skirt_deny": ((1, 0, 0), 2), "mark_allow": ((0, 1, 0), 4), "skirt_allow": ((0, 1, 0), 2)}, 128, 4, 92, lambda o: solid(o) or role(o).startswith(("mark_", "skirt_", "key_"))); lift(0); json.dump(TOP, open(f"{TMP}/light.json", "w"))


TOP = {}
unwrap()
if "nobake" not in args: bake()
else: TOP = json.load(open(f"{TMP}/light.json"))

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
    uv = g(np.zeros(L * 2), 2, me.uv_layers["UVMap"].data, "uv"); ao = g(np.zeros(L * 2), 2, me.uv_layers["AO"].data, "uv"); lt = g(np.zeros(len(me.loop_triangles) * 3, int), 3, me.loop_triangles, "loops"); face = faced(role)
    c, s = (co.max(0) + co.min(0)) / 2, float((co.max(0) - co.min(0)).max() / 2) or 1.0; cols = []
    if not quant: c, s = np.zeros(3), 1.0
    cols.append(np.round((co - c) / s * 32767).astype(np.int16) if quant else co.astype(np.float32)); small = role not in FINE and not face
    cols.append(np.round(nr * (127 if small else 32767)).astype(np.int8 if small else np.int16)); plain = role not in TILED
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
    me, c, s, t = pack(bpy.data.objects[n].data, role, role != "dome"); tris += t; k = len(gnodes); gnodes.append(dict(name=n, mesh=me, translation=c.tolist(), scale=[s] * 3)); (gnodes[ids[owner]].setdefault("children", []) if owner else roots).append(k)
names = [*textures.NAMES, "occlusion", "glow", "answer"]; geom = len(blob)
images = [dict(name=n, mimeType="image/webp", bufferView=view(open(f"{TMP}/{n}.webp", "rb").read())) for n in names]
while len(blob) % 4: blob.append(0)
ext = ["KHR_mesh_quantization", "EXT_texture_webp"]
j = dict(asset=dict(version="2.0", generator="art/abyss/cabin/export.py", extras=dict(textures=names, uvSpan=SPAN, light=TOP, dome=dict(az=build.AZ, el=build.EL, centre=build.BALL.tolist(), radius=build.RAD))), extensionsUsed=ext, extensionsRequired=ext, scene=0, scenes=[dict(nodes=roots)], nodes=gnodes, meshes=meshes, materials=[dict(name=r) for r in mats],
         accessors=access, bufferViews=views, buffers=[dict(byteLength=len(blob))], images=images, samplers=[dict(magFilter=9729, minFilter=9987, wrapS=10497, wrapT=10497)], textures=[dict(name=n, sampler=0, extensions=dict(EXT_texture_webp=dict(source=i))) for i, n in enumerate(names)])
js = json.dumps(j, separators=(",", ":")).encode(); js += b" " * (-len(js) % 4); total = 12 + 8 + len(js) + 8 + len(blob)
open(f"{OUT}/cabin.glb", "wb").write(struct.pack("<4sII", b"glTF", 2, total) + struct.pack("<I4s", len(js), b"JSON") + js + struct.pack("<I4s", len(blob), b"BIN\0") + blob)
print(f"GLB {total / 1e6:.2f} MB, geometry {geom / 1e6:.2f} MB, triangles {tris}, mesh nodes {len(index)}, materials {len(mats)}")
