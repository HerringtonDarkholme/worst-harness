"""Turns the part lists into Blender objects with plain preview materials. Shared by export and render."""
import bpy, os, sys, tempfile; sys.path.insert(0, os.path.dirname(__file__))
from lib import *
import build

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.normpath(os.path.join(HERE, "../../../assets/abyss")); TMP = os.environ.get("ABYSS_TMP", os.path.join(tempfile.gettempdir(), "abyss-cabin")); CI = C.inverted()
# role: base colour (linear), metal, rough, emission
LOOK = {"graphite": ((0.030, 0.032, 0.036), 0, 0.55, 0), "titanium": ((0.42, 0.41, 0.40), 1, 0.45, 0), "ceramic": ((0.17, 0.18, 0.19), 0, 0.5, 0), "shell": ((0.022, 0.024, 0.027), 0, 0.8, 0), "rubber": ((0.006, 0.006, 0.006), 0, 0.8, 0), "black": ((0.004, 0.004, 0.004), 0, 0.7, 0),
        "screen": ((0.001, 0.001, 0.0012), 0, 0.3, 0), "glass": ((0, 0, 0), 0, 0.04, 0), "etch": ((0.05, 0.06, 0.07), 0, 1, 0.05), "line": ((0.78, 0.92, 1), 0, 1, 4), "glow": ((0.75, 0.93, 1), 0, 1, 0.4), "mark": ((0.75, 0.93, 1), 0, 1, 1),
        "acrylic": ((0.02, 0.07, 0.08), 0, 1, 0.5), "acrylic_rim": ((0.1, 0.25, 0.28), 0, 1, 0.5), "key_deny": ((0.3, 0.02, 0.02), 0, 1, 0.3), "key_allow": ((0.02, 0.3, 0.1), 0, 1, 0.3), "mark_deny": ((1, 0.05, 0.04), 0, 1, 1.5), "mark_allow": ((0.06, 1, 0.35), 0, 1, 1.5), "skirt_deny": ((1, 0.05, 0.04), 0, 1, 0.6), "skirt_allow": ((0.06, 1, 0.35), 0, 1, 0.6), "dome": ((0.02, 0.06, 0.08), 0, 1, 0.3)}


def material(role):
    m = bpy.data.materials.get(role)
    if m: return m
    m = bpy.data.materials.new(role); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]; col, metal, rough, e = LOOK.get(role, ((0.02, 0.05, 0.06), 0, 1, 0.3))
    b.inputs["Base Color"].default_value = (*col, 1); b.inputs["Metallic"].default_value = metal; b.inputs["Roughness"].default_value = rough; b.inputs["Emission Color"].default_value = (*col, 1); b.inputs["Emission Strength"].default_value = e
    if role == "glass": b.inputs["Alpha"].default_value = 0.05
    return m


def make_mesh(name, items):
    v, loops, totals, ang, uv, ao, n = [], [], [], [], [], [], 0
    for g, w in items: v.append(g.v); loops += [i + n for p in g.f for i in p]; totals += [len(p) for p in g.f]; ang += [g.angle] * len(g.f); uv.append(g.uv); ao += [w] * len(g.f); n += len(g.v)
    v = np.concatenate(v); loops, totals = np.array(loops), np.array(totals); starts = np.concatenate([[0], np.cumsum(totals)[:-1]]); nr = corner_normals(v, loops, starts, totals, np.array(ang, float))
    m = np.array(C)[:3, :3]; me = bpy.data.meshes.new(name); me.vertices.add(len(v)); me.vertices.foreach_set("co", (v @ m.T).ravel()); me.loops.add(len(loops)); me.loops.foreach_set("vertex_index", loops); me.polygons.add(len(totals)); me.polygons.foreach_set("loop_start", starts)
    me.update(calc_edges=True); me.uv_layers.new(name="UVMap"); me.uv_layers["UVMap"].data.foreach_set("uv", np.concatenate(uv).ravel()); me.uv_layers.new(name="AO")
    a = me.attributes.new("aow", "FLOAT", "FACE"); a.data.foreach_set("value", np.array(ao, float)); me.shade_smooth(); me.normals_split_custom_set((nr @ m.T).tolist()); me.uv_layers["UVMap"].active = True; me.uv_layers["UVMap"].active_render = True; return me


def make_scene():
    """Returns nodes, geometry and {object name: (owner node or None, role, is run-time face)}."""
    bpy.ops.wm.read_factory_settings(use_empty=True); nodes, geo = build.build_all(); index = {}
    for (owner, mat, name), items in geo.items():
        n = name or (f"static_{mat}" if owner is None else f"{owner}__{mat}"); me = make_mesh(n, items); me.materials.append(material(mat)); o = bpy.data.objects.new(n, me); bpy.context.collection.objects.link(o)
        if owner: o.matrix_world = C @ nodes[owner]["world"] @ CI
        index[n] = (owner, mat, bool(name))
    bpy.context.view_layer.update(); return nodes, geo, index
