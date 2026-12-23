"""Turns the part lists into Blender objects with preview materials. Shared by bake, export and render."""
import bpy, os, sys; sys.path.insert(0, os.path.dirname(__file__))
from lib import *
import build

ASSETS = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../assets/cabin"))
CI = C.inverted(); PLATES = ("face_bank", "face_mode", "face_effort", "face_model")
# role: base colour (linear), metal, rough, extra (texture set, coat, or emission strength)
LOOK = {"leather": ((0.0100, 0.0082, 0.0072), 0, 0.55, "leather"), "tan": ((0.060, 0.018, 0.008), 0, 0.52, "leather"), "stitch": ((0.30, 0.115, 0.036), 0, 0.75, None), "piano": ((0.002, 0.002, 0.0022), 0, 0.10, "coat"),
        "brushed": ((0.23, 0.22, 0.205), 1, 0.36, "brushed"), "chrome": ((0.62, 0.60, 0.57), 1, 0.13, None), "rubber": ((0.006, 0.006, 0.006), 0, 0.82, None), "black": ((0.0075, 0.0075, 0.008), 0, 0.40, None), "soft": ((0.0040, 0.0038, 0.0038), 0, 0.85, None),
        "alu": ((0.50, 0.49, 0.475), 1, 0.27, "alu"), "carbon": ((0.012, 0.012, 0.013), 0.35, 0.34, "carbon"), "suede": ((0.0065, 0.0060, 0.0060), 0, 0.95, "suede"), "ambient": ((1, 0.50, 0.20), 0, 1, 1.2), "glow": ((1, 0.52, 0.2), 0, 1, 0.6), "satin": ((0.36, 0.35, 0.34), 1, 0.45, None), "screen": ((0.0010, 0.0010, 0.0011), 0, 0.5, None), "paint": ((0.020, 0.022, 0.028), 0.7, 0.32, "coat"),
        "glass": ((0, 0, 0), 0, 0.03, "glass"), "cloth": ((0.0085, 0.0078, 0.0074), 0, 0.95, None), "red_guard": ((0.30, 0.008, 0.004), 0, 0.26, "coat"), "knob": ((0.030, 0.0040, 0.0020), 0, 0.12, "coat"), "paper": ((0.42, 0.36, 0.26), 0, 0.8, None),
        "needle": ((1, 0.12, 0.02), 0, 1, 3.2), "led": ((0.01, 0.02, 0.01), 0, 0.3, None), "mark": ((1, 0.42, 0.12), 0, 1, 2.2), "mark_deny": ((1, 0.06, 0.03), 0, 1, 3.0), "mark_allow": ((0.08, 1, 0.25), 0, 1, 3.0)}


def material(role, faces_dir=None):
    m = bpy.data.materials.get(role)
    if m: return m
    m = bpy.data.materials.new(role); m.use_nodes = True; nt = m.node_tree; b = nt.nodes["Principled BSDF"]
    def tex(path, data=True, scale=1):
        t = nt.nodes.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(path, check_existing=True)
        if data: t.image.colorspace_settings.name = "Non-Color"
        u = nt.nodes.new("ShaderNodeUVMap"); u.uv_map = "UVMap"; s = nt.nodes.new("ShaderNodeVectorMath"); s.operation = "SCALE"; s.inputs["Scale"].default_value = scale; nt.links.new(u.outputs[0], s.inputs[0]); nt.links.new(s.outputs[0], t.inputs[0]); return t
    if role.startswith("face_"):
        p = f"{faces_dir}/{role}.png" if faces_dir else ""; plate = role in PLATES
        if os.path.exists(p): t = tex(p, False); t.extension = "EXTEND"; nt.links.new(t.outputs[0], b.inputs["Base Color"]); nt.links.new(t.outputs[0], b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = 0.02 if plate else 1.3
        else: b.inputs["Base Color"].default_value = (0.08, 0.08, 0.08, 1) if plate else (0.02, 0.02, 0.02, 1)
        b.inputs["Roughness"].default_value = 0.4 if plate else 0.8; b.inputs["Metallic"].default_value = 0.8 if plate else 0
        if role == "face_mirror": b.inputs["Base Color"].default_value = (0.8, 0.8, 0.8, 1); b.inputs["Metallic"].default_value = 1; b.inputs["Roughness"].default_value = 0.02
        return m
    col, metal, rough, kind = LOOK[role]; b.inputs["Base Color"].default_value = (*col, 1); b.inputs["Metallic"].default_value = metal; b.inputs["Roughness"].default_value = rough
    if isinstance(kind, float): b.inputs["Emission Color"].default_value = (*col, 1); b.inputs["Emission Strength"].default_value = kind
    if kind == "coat": b.inputs["Coat Weight"].default_value = 1; b.inputs["Coat Roughness"].default_value = 0.03
    if kind == "alu": b.inputs["Anisotropic"].default_value = 0.5
    if kind == "suede": b.inputs["Sheen Weight"].default_value = 0.35; b.inputs["Sheen Roughness"].default_value = 0.4; b.inputs["Sheen Tint"].default_value = (0.35, 0.30, 0.28, 1)
    if kind == "carbon": b.inputs["Coat Weight"].default_value = 1; b.inputs["Coat Roughness"].default_value = 0.06
    if kind == "glass": b.inputs["Alpha"].default_value = 0.06
    if kind in ("leather", "brushed", "carbon"):
        k = {"leather": 1 / 0.045, "brushed": 1 / 0.10, "carbon": 1 / 0.0192}[kind]; n = nt.nodes.new("ShaderNodeNormalMap"); n.uv_map = "UVMap"; n.inputs["Strength"].default_value = 0.5 if kind == "brushed" else 0.9
        nt.links.new(tex(f"{ASSETS}/{kind}_normal.webp", scale=k).outputs[0], n.inputs["Color"]); nt.links.new(n.outputs[0], b.inputs["Normal"]); (nt.links.new(tex(f"{ASSETS}/{kind}_rough.webp", scale=k).outputs[0], b.inputs["Roughness"]) if kind != "carbon" else None)
    return m


def make_mesh(name, items):
    v, loops, totals, ang, uv, ao, n = [], [], [], [], [], [], 0
    for g, w in items: v.append(g.v); loops += [i + n for p in g.f for i in p]; totals += [len(p) for p in g.f]; ang += [g.angle] * len(g.f); uv.append(g.uv); ao += [w] * len(g.f); n += len(g.v)
    v = np.concatenate(v); loops, totals = np.array(loops), np.array(totals); starts = np.concatenate([[0], np.cumsum(totals)[:-1]]); nr = corner_normals(v, loops, starts, totals, np.array(ang, float))
    m = np.array(C)[:3, :3]; me = bpy.data.meshes.new(name); me.vertices.add(len(v)); me.vertices.foreach_set("co", (v @ m.T).ravel()); me.loops.add(len(loops)); me.loops.foreach_set("vertex_index", loops); me.polygons.add(len(totals)); me.polygons.foreach_set("loop_start", starts)
    me.update(calc_edges=True); me.uv_layers.new(name="UVMap"); me.uv_layers["UVMap"].data.foreach_set("uv", np.concatenate(uv).ravel()); me.uv_layers.new(name="AO")
    a = me.attributes.new("aow", "FLOAT", "FACE"); a.data.foreach_set("value", np.array(ao, float)); me.shade_smooth(); me.normals_split_custom_set((nr @ m.T).tolist()); me.uv_layers["UVMap"].active = True; me.uv_layers["UVMap"].active_render = True; return me


def make_scene(faces_dir=None):
    """Returns nodes, geometry, instanced sets and {object name: (owner node or None, role, is run-time face)}."""
    bpy.ops.wm.read_factory_settings(use_empty=True); nodes, geo, insts = build.build_all(); index = {}
    for (owner, mat, name), items in geo.items():
        n = name or (f"static_{mat}" if owner is None else f"{owner}__{mat}"); me = make_mesh(n, items); me.materials.append(material(mat, faces_dir)); o = bpy.data.objects.new(n, me); bpy.context.collection.objects.link(o)
        if owner: o.matrix_world = C @ nodes[owner]["world"] @ CI
        index[n] = (owner, mat, bool(name))
    for n, d in insts.items():
        if d["geo"].uv is None: d["geo"].box_uv()
        items = []
        for m in d["m"]: a = np.array(m); g = d["geo"].copy(); g.v = g.v @ a[:3, :3].T + a[:3, 3]; items.append((g, 0.1))
        me = make_mesh(f"inst_{n}", items); me.materials.append(material(d["mat"])); o = bpy.data.objects.new(f"inst_{n}", me); bpy.context.collection.objects.link(o)
    bpy.context.view_layer.update(); return nodes, geo, insts, index
