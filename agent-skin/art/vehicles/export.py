"""blender -b --python export.py -- [names]   builds, bakes and writes assets/vehicles/<name>.glb

One 1024 px WebP per vehicle: R ambient occlusion, G roughness (grime, water marks), B metalness.
The truck also gets a colour map with rust, streaks and worn edges.
"""
import sys, os, math, time
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import bpy, numpy as np, kit
OUT = os.path.join(HERE, "../../assets/vehicles"); TMP = os.environ.get("TMP_BAKE", bpy.app.tempdir)
BAKED = ("paint", "trim", "carbon", "metal", "interior", "chrome", "lamp_housing", "caliper", "rubber")

def dirt(name, obs):
    """Vertex colours: road film on the lower body, and depth shading inside the wheels."""
    rng = np.random.default_rng(3); ph = rng.uniform(0, 6.28, 12); w = rng.uniform(3, 16, (12, 3))
    for n, o in obs.items():
        me = o.data; k = len(me.vertices); co = np.zeros(k * 3); me.vertices.foreach_get("co", co); co = co.reshape(-1, 3); c = np.ones((k, 4))
        if n.startswith("wheel"):
            r = np.hypot(co[:, 1], co[:, 2]); out = co[:, 0] * np.sign(o.location.x); top = out.max(); d = np.clip((top - out) / (top - out.min()), 0, 1); rim = (r < r.max() * .80); c[:, :3] = np.where(rim, 1 - .88 * d ** .8, 1 - .35 * d)[:, None]
        elif n == "body":
            q = sum(np.sin(co @ w[i] + ph[i]) for i in range(12)) / 12 * 1.6 + .5; h = 1.15 if name == "truck" else .55; f = np.clip((h - co[:, 2]) / h, 0, 1) ** 1.3 * (.55 + .6 * q); f = np.clip(f * (.95 if name == "truck" else .60), 0, .8)[:, None]; c[:, :3] = (1 - f) + f * np.array([.40, .33, .26])
        else: continue
        a = me.color_attributes.new("Col", "BYTE_COLOR", "POINT"); a.data.foreach_set("color", np.clip(c, 0, 1).ravel()); me.color_attributes.active_color = a

def bake(name, body, size=1024):
    s = bpy.context.scene; s.render.engine = "CYCLES"; s.cycles.samples = 32; s.cycles.device = "GPU"; p = bpy.context.preferences.addons["cycles"].preferences; p.compute_device_type = "METAL"; p.get_devices()
    for d in p.devices: d.use = d.type == "METAL"
    bpy.ops.object.select_all(action="DESELECT"); body.select_set(True); bpy.context.view_layer.objects.active = body
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.smart_project(angle_limit=math.radians(70), island_margin=.0015, area_weight=.3, scale_to_bounds=False); bpy.ops.object.mode_set(mode="OBJECT")
    bpy.ops.mesh.primitive_plane_add(size=40); ground = bpy.context.object; truck = name == "truck"
    m = bpy.data.materials.new("bake"); m.use_nodes = True; nt = m.node_tree; N = nt.nodes; out = N["Material Output"]; em = N.new("ShaderNodeEmission"); nt.links.new(em.outputs[0], out.inputs[0]); tex = N.new("ShaderNodeTexImage"); N.active = tex
    link = lambda a, b: nt.links.new(a, b)
    def math_(op, a, b=None, clamp=False):
        n = N.new("ShaderNodeMath"); n.operation = op; n.use_clamp = clamp
        for i, x in enumerate((a, b)):
            if x is None: continue
            if isinstance(x, (int, float)): n.inputs[i].default_value = x
            else: link(x, n.inputs[i])
        return n.outputs[0]
    def noise(scale, detail=5, stretch=(1, 1, 1)):
        t = N.new("ShaderNodeTexCoord"); mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = stretch; link(t.outputs["Object"], mp.inputs[0]); n = N.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = scale; n.inputs["Detail"].default_value = detail; link(mp.outputs[0], n.inputs[0]); return n.outputs[0]
    def ramp(x, a, b): r = N.new("ShaderNodeMapRange"); r.inputs["From Min"].default_value = a; r.inputs["From Max"].default_value = b; link(x, r.inputs[0]); return r.outputs[0]
    def ao(dist, inside=False): a = N.new("ShaderNodeAmbientOcclusion"); a.samples = 16; a.inside = inside; a.inputs["Distance"].default_value = dist; return a.outputs["AO"]
    geo = N.new("ShaderNodeSeparateXYZ"); g = N.new("ShaderNodeNewGeometry"); link(g.outputs["Position"], geo.inputs[0]); h = geo.outputs[2]
    wide = ao(1.0); fine = ao(.10); occ = math_("MULTIPLY", wide, math_("ADD", math_("MULTIPLY", fine, .55), .45)); streak = ramp(noise(9, 4, (6, 6, .35)), .48, .72); blot = ramp(noise(3.5, 7), .42, .70)
    low = ramp(h, 1.9 if truck else .75, .15); film = math_("ADD", math_("MULTIPLY", low, blot), math_("MULTIPLY", streak, .45 if truck else .16), True)
    rough = math_("ADD", .52 if truck else .42, math_("MULTIPLY", film, .48 if truck else .52), True); metal = math_("SUBTRACT", 1.0, math_("MULTIPLY", film, .7), True)
    comb = N.new("ShaderNodeCombineColor"); link(occ, comb.inputs[0]); link(rough, comb.inputs[1]); link(metal, comb.inputs[2])
    saved = [x for x in body.data.materials]; idx = np.zeros(len(body.data.polygons), int); body.data.polygons.foreach_get("material_index", idx)
    for i in range(len(saved)): body.data.materials[i] = m
    def run(src, tag):
        link(src, em.inputs[0]); img = bpy.data.images.new(tag, size, size); img.colorspace_settings.name = "Non-Color" if tag == "orm" else "sRGB"; tex.image = img; s.render.bake.margin = 6; bpy.ops.object.select_all(action="DESELECT"); body.select_set(True); bpy.context.view_layer.objects.active = body; bpy.ops.object.bake(type="EMIT")
        px = np.array(img.pixels[:]).reshape(size, size, 4)
        if tag == "orm":   # light blur on the noisy AO channel only
            a = px[..., 0]; k = [1, 2, 1]; q = sum(np.roll(a, i - 1, 0) * k[i] for i in range(3)) / 4; px[..., 0] = sum(np.roll(q, i - 1, 1) * k[i] for i in range(3)) / 4; print("AO mean", px[..., 0].mean())
            img.pixels[:] = px.ravel()
        img.filepath_raw = os.path.join(TMP, f"{name}-{tag}.png"); img.file_format = "PNG"; img.save(); img.pack(); return img
    orm = run(comb.outputs[0], "orm"); col = None
    if truck:
        edge = ramp(ao(.011, True), .92, .60); wear = math_("MULTIPLY", edge, ramp(noise(14, 6), .40, .58), True); near = ramp(ao(.07), .95, .55); rust = math_("ADD", math_("MULTIPLY", near, ramp(noise(7, 6), .38, .62)), math_("MULTIPLY", streak, math_("MULTIPLY", blot, .55)), True); mott = ramp(noise(1.7, 8), .2, .8)
        def mix(f, a, b):
            n = N.new("ShaderNodeMix"); n.data_type = "RGBA"
            if isinstance(f, (int, float)): n.inputs[0].default_value = f
            else: link(f, n.inputs[0])
            for i, x in ((6, a), (7, b)):
                if isinstance(x, tuple): n.inputs[i].default_value = (*x, 1)
                else: link(x, n.inputs[i])
            return n.outputs[2]
        c = mix(mott, (.44, .44, .45), (.58, .58, .57)); c = mix(math_("MULTIPLY", rust, .75), c, (.20, .085, .035)); c = mix(math_("MULTIPLY", math_("MULTIPLY", low, blot), .6), c, (.16, .125, .09)); c = mix(math_("MULTIPLY", wear, .65), c, (1, .97, .92)); col = run(c, "col")
    for i, x in enumerate(saved): body.data.materials[i] = x
    body.data.polygons.foreach_set("material_index", idx); bpy.data.objects.remove(ground); return orm, col

def wire(orm, col):
    grp = bpy.data.node_groups.new("glTF Material Output", "ShaderNodeTree"); grp.interface.new_socket("Occlusion", in_out="INPUT", socket_type="NodeSocketFloat")
    for r in BAKED:
        m = bpy.data.materials.get(r)
        if not m: continue
        nt = m.node_tree; b = nt.nodes["Principled BSDF"]; t = nt.nodes.new("ShaderNodeTexImage"); t.image = orm; sp = nt.nodes.new("ShaderNodeSeparateColor"); nt.links.new(t.outputs[0], sp.inputs[0]); g = nt.nodes.new("ShaderNodeGroup"); g.node_tree = grp
        nt.links.new(sp.outputs[0], g.inputs[0])
        if r == "paint" or r in ("metal", "trim", "carbon"): nt.links.new(sp.outputs[1], b.inputs["Roughness"]); nt.links.new(sp.outputs[2], b.inputs["Metallic"])
        if col and r in ("paint", "metal"): c = nt.nodes.new("ShaderNodeTexImage"); c.image = col; nt.links.new(c.outputs[0], b.inputs["Base Color"])

def export(name):
    t = time.time(); kit.reset()
    if name == "truck": from truck import truck as fn
    else: from cars import CARS; fn = CARS[name]
    obs = fn().build(); s = bpy.context.scene; dirt(name, obs)
    for n in obs:
        if n == "glass" or n == "tail": obs[n].hide_render = True
    orm, col = bake(name, obs["body"]); wire(orm, col)
    # wheels, glass and lamps carry no texture, so they need material copies without one
    plain = {}
    for n, o in obs.items():
        o.hide_render = False
        if n in ("body",): continue
        if n not in ("plate", "name_panel"): o.data.uv_layers.remove(o.data.uv_layers[0])
        for i, m in enumerate(o.data.materials):
            r = m.name.split(".")[0]
            if r in BAKED:
                if r not in plain: q = kit.PREVIEW.pop(r); kit.PREVIEW[r + "_plain"] = q; plain[r] = kit.material(r + "_plain"); kit.PREVIEW[r] = q
                o.data.materials[i] = plain[r]
    root = bpy.data.objects.new(name, None); s.collection.objects.link(root); tot = 0
    for o in obs.values(): o.parent = root; o.data.calc_loop_triangles(); tot += len(o.data.loop_triangles)
    bpy.ops.object.select_all(action="DESELECT"); [o.select_set(True) for o in (root, *obs.values())]; path = os.path.join(OUT, name + ".glb"); os.makedirs(OUT, exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=True, export_yup=True, export_image_format="WEBP", export_image_quality=82, export_animations=False, export_meshopt_compression_enable=True, export_vertex_color="ACTIVE", export_all_vertex_colors=False, export_morph=False, export_skins=False, export_extras=False)
    print("EXPORT", name, "tris", tot, "bytes", os.path.getsize(path), "seconds", round(time.time() - t))

for n in (sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []) or ["gt", "mid", "fastback", "truck"]: export(n)
