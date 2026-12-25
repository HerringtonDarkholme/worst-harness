"""blender -b --python car.py -- /abs/out <samples> <width>   The car asleep in the dark, for the loading scene: three pictures from one camera,
<out>-edge.png only a long lamp above and the street behind, <out>-sweep.png the lamp at its side, <out>-wake.png its own lights."""
import sys, os, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "../vehicles"))
import bpy, kit  # saira-600.ttf and saira-700.ttf beside this file: node ttf.mjs node_modules/@fontsource/saira-semi-condensed/files/saira-semi-condensed-latin-<weight>-normal.woff <file>
from mathutils import Vector
from cars import CARS
out, samples, width = (sys.argv[sys.argv.index("--") + 1:] + ["96", "1600"])[:3]; kit.reset(); bag = CARS["gt"](); bag.build(); s = bpy.context.scene
w = bpy.data.worlds.new("w"); s.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (0, 0, 0, 1)
paint = bpy.data.materials["paint"].node_tree.nodes["Principled BSDF"]; paint.inputs["Base Color"].default_value = (.012, .011, .012, 1); paint.inputs["Metallic"].default_value = .55; paint.inputs["Roughness"].default_value = .24
glow = bpy.data.materials["lamp_glow"].node_tree.nodes["Principled BSDF"]
def panel(p, target, size, col, k):
    l = bpy.data.lights.new("l", "AREA"); l.shape = "RECTANGLE"; l.size, l.size_y = size; l.energy = k; l.color = col; o = bpy.data.objects.new("l", l); o.location = p; o.rotation_euler = (Vector(target) - Vector(p)).to_track_quat("-Z", "Y").to_euler(); s.collection.objects.link(o); o.visible_camera = False; return o
WARM = (1, .62, .32)
sets = {"edge": [panel((0, .4, 3.6), (0, 0, .6), (.5, 6.5), WARM, 210), panel((-3.2, 8, 5.6), (0, 0, .8), (5, .5), (.62, .74, 1), 130), panel((1.9, -4.3, 2.5), (1.25, -2.9, 0), (.45, .45), WARM, 26)], # above, behind, and a small one for the words
        "sweep": [panel((4.6, -1.0, 2.2), (0, -.4, .7), (.35, 6), WARM, 420), panel((-1.2, -6.5, 3.2), (0, -1.5, .7), (3.6, .25), (1, .8, .6), 150)],
        "wake": [panel((-.4, -9, 1.5), (0, -2, .6), (1.6, .2), (1, .9, .75), 14)]}
only = bpy.data.collections.new("car"); [only.objects.link(q) for q in s.collection.objects if q.type == "MESH"]; sets["edge"][1].light_linking.receiver_collection = only  # the cool light from behind draws the roof and leaves the road alone
bpy.ops.mesh.primitive_plane_add(size=800); m = bpy.data.materials.new("road"); m.use_nodes = True; nt = m.node_tree; b = nt.nodes["Principled BSDF"]; bpy.context.object.data.materials.append(m); b.inputs["Base Color"].default_value = (.012, .012, .013, 1)
n = nt.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 14; n.inputs["Detail"].default_value = 6; r = nt.nodes.new("ShaderNodeMapRange"); r.inputs["From Min"].default_value = .42; r.inputs["From Max"].default_value = .62; r.inputs["To Min"].default_value = .05; r.inputs["To Max"].default_value = .38; nt.links.new(n.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], b.inputs["Roughness"])
n2 = nt.nodes.new("ShaderNodeTexNoise"); n2.inputs["Scale"].default_value = 700; bu = nt.nodes.new("ShaderNodeBump"); bu.inputs["Strength"].default_value = .2; bu.inputs["Distance"].default_value = .004; nt.links.new(n2.outputs[0], bu.inputs["Height"]); nt.links.new(bu.outputs[0], b.inputs["Normal"])
c = bpy.data.cameras.new("c"); o = bpy.data.objects.new("c", c); s.collection.objects.link(o); s.camera = o; o.location = (3.3, -7.2, .92); o.rotation_euler = (Vector((.28, -.6, .60)) - o.location).to_track_quat("-Z", "Y").to_euler(); c.lens = 54
# The words are painted on the wet road and stand upright in the picture: each line is stretched along the road between two heights of the picture (0 top, 1 bottom), as road markings are.
paint2 = bpy.data.materials.new("marking"); paint2.use_nodes = True; nt = paint2.node_tree; b = nt.nodes["Principled BSDF"]; b.inputs["Roughness"].default_value = .32; b.inputs["Base Color"].default_value = (.86, .80, .68, 1)
n = nt.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 55; n.inputs["Detail"].default_value = 9; n.inputs["Roughness"].default_value = .72; r = nt.nodes.new("ShaderNodeMapRange"); r.inputs["From Min"].default_value = .33; r.inputs["From Max"].default_value = .41; geo = nt.nodes.new("ShaderNodeNewGeometry"); nt.links.new(geo.outputs["Position"], n.inputs["Vector"]); nt.links.new(n.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], b.inputs["Alpha"])
ahead = Vector((.28, -.6, 0)) - Vector((3.3, -7.2, 0)); ahead.normalize(); right = Vector((ahead.y, -ahead.x, 0)); fall = math.atan2(.92 - .60, math.hypot(3.02, 6.6)); far = lambda y: .92 / math.tan(fall + math.atan((y - .5) * 2 * .1875 * 36 / 36 * (18 / 54 / .3333)))
def mark(words, y0, y1, x0, font, wide=None, like=None):
    """x0: its left edge, wide: its width, both as parts of the picture; like: letters as broad as those of that line."""
    t = bpy.data.curves.new("t", "FONT"); t.body = words; t.font = bpy.data.fonts.load(os.path.join(HERE, font)); t.materials.append(paint2); o = bpy.data.objects.new("t", t); s.collection.objects.link(o); bpy.context.view_layer.update()
    near, off = far(y1), far(y0); mid = (near + off) / 2; k = wide * .6667 * mid / o.dimensions.x if wide else like[0] * mid / like[1]
    o.location = Vector((3.3, -7.2, .003)) + ahead * near + right * ((x0 - .5) * .6667 * mid); o.rotation_euler = (0, 0, math.atan2(right.y, right.x)); o.scale = (k, (off - near) / .70, 1); return k, mid
mark("Warming the engine", .770, .826, .225, "saira-700.ttf", wide=.42); small = mark("Option+N (Alt+N) changes the theme", .904, .930, .225, "saira-600.ttf", wide=.385); mark("?  shows all shortcuts", .852, .878, .225, "saira-600.ttf", like=small)
# The number plate, as src/themes/cockpit/world/vehicles.js draws it (plateArt): the same letters, the same number
def flat(name, col): m = bpy.data.materials.new(name); m.use_nodes = True; q = m.node_tree.nodes["Principled BSDF"]; q.inputs["Base Color"].default_value = (*col, 1); q.inputs["Roughness"].default_value = .45; return m
PY, PZ, PW, PH = -2.142 - .0072, .510, .50, .110; dark, red = flat("plate_ink", (.012, .013, .017)), flat("plate_red", (.20, .016, .010))
def bar(x0, x1, z0, z1, m): me = bpy.data.meshes.new("bar"); me.from_pydata([(x0, PY, z0), (x1, PY, z0), (x1, PY, z1), (x0, PY, z1)], [], [(0, 1, 2, 3)]); me.materials.append(m); s.collection.objects.link(bpy.data.objects.new("bar", me))
u = PW / 512; L, R, B, T = -PW / 2 + 5 * u, PW / 2 - 5 * u, PZ - PH / 2 + 5 * u, PZ + PH / 2 - 5 * u
for q in ((L, R, B, B + 5 * u), (L, R, T - 5 * u, T), (L, L + 5 * u, B, T), (R - 5 * u, R, B, T)): bar(*q, dark)
bar(-PW / 2 + 12 * u, -PW / 2 + 38 * u, PZ - PH / 2 + 12 * u, PZ + PH / 2 - 12 * u, red)
t = bpy.data.curves.new("number", "FONT"); t.body = "NS 41 KV"; t.font = bpy.data.fonts.load(os.path.join(HERE, "saira-600.ttf")); t.align_x = "CENTER"; t.space_character = 1.06; t.materials.append(dark); o2 = bpy.data.objects.new("number", t); s.collection.objects.link(o2); k = PH * .86; o2.scale = (k, k, k); o2.rotation_euler = (math.pi / 2, 0, 0); o2.location = (14 * u, PY - .0004, PZ - k * .345)
# Rain has fallen: drops stand on the paint and the glass, each a small dome, more of them where the body lies flat
def drops(name, big, much):
    nt = bpy.data.materials[name].node_tree; b = nt.nodes["Principled BSDF"]; co = nt.nodes.new("ShaderNodeTexCoord"); last = None
    for scale, r, part in ((62, .36, much), (150, .34, much * 1.15)):
        v = nt.nodes.new("ShaderNodeTexVoronoi"); v.inputs["Scale"].default_value = scale / big; nt.links.new(co.outputs["Object"], v.inputs["Vector"]); sep = nt.nodes.new("ShaderNodeSeparateColor"); nt.links.new(v.outputs["Color"], sep.inputs[0])
        there = nt.nodes.new("ShaderNodeMath"); there.operation = "LESS_THAN"; there.inputs[1].default_value = part; nt.links.new(sep.outputs[0], there.inputs[0]); size = nt.nodes.new("ShaderNodeMapRange"); size.inputs["To Min"].default_value = r * .35; size.inputs["To Max"].default_value = r; nt.links.new(sep.outputs[1], size.inputs[0])
        q = nt.nodes.new("ShaderNodeMath"); q.operation = "DIVIDE"; nt.links.new(v.outputs["Distance"], q.inputs[0]); nt.links.new(size.outputs[0], q.inputs[1]); sq = nt.nodes.new("ShaderNodeMath"); sq.operation = "MULTIPLY"; nt.links.new(q.outputs[0], sq.inputs[0]); nt.links.new(q.outputs[0], sq.inputs[1])
        up = nt.nodes.new("ShaderNodeMath"); up.operation = "SUBTRACT"; up.use_clamp = True; up.inputs[0].default_value = 1; nt.links.new(sq.outputs[0], up.inputs[1]); dome = nt.nodes.new("ShaderNodeMath"); dome.operation = "SQRT"; nt.links.new(up.outputs[0], dome.inputs[0]); on = nt.nodes.new("ShaderNodeMath"); on.operation = "MULTIPLY"; nt.links.new(dome.outputs[0], on.inputs[0]); nt.links.new(there.outputs[0], on.inputs[1])
        bu = nt.nodes.new("ShaderNodeBump"); bu.inputs["Strength"].default_value = .55; bu.inputs["Distance"].default_value = .16 / scale * big; nt.links.new(on.outputs[0], bu.inputs["Height"])
        if last: nt.links.new(last.outputs[0], bu.inputs["Normal"])
        last = bu
    nt.links.new(last.outputs[0], b.inputs["Normal"])
    if name == "paint": nt.links.new(last.outputs[0], b.inputs["Coat Normal"])
drops("paint", 1, .34); drops("glass", 1, .30)
# Behind it the street goes on, out of focus: lamps as soft discs, two rows and a car far off, and the haze they stand in. The wet road mirrors them. Only in the first picture, the others are laid over it.
street = []; eye = o.location.copy()
def disc(x, z, dist, r, col, k):
    c1 = eye + ahead * dist + right * ((x - .5) * .6667 * dist); c1.z = z; me = bpy.data.meshes.new("disc"); n = 48; back = (eye - c1).normalized(); a = back.cross(Vector((0, 0, 1))).normalized(); h = a.cross(back)
    me.from_pydata([c1] + [c1 + (a * math.cos(i / n * math.tau) + h * math.sin(i / n * math.tau)) * r * dist for i in range(n)], [], [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)]); at = me.attributes.new("rim", "FLOAT", "POINT"); at.data.foreach_set("value", [0.] + [1.] * n)
    m = bpy.data.materials.new("bokeh"); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); e = nt.nodes.new("ShaderNodeEmission"); e.inputs[0].default_value = (*col, 1); tr = nt.nodes.new("ShaderNodeBsdfTransparent"); mix = nt.nodes.new("ShaderNodeMixShader"); at = nt.nodes.new("ShaderNodeAttribute"); at.attribute_name = "rim"
    ra = nt.nodes.new("ShaderNodeValToRGB"); el = ra.color_ramp.elements; el[0].position = 0; el[0].color = (.30,) * 3 + (1,); el[1].position = 1; el[1].color = (0, 0, 0, 1)
    for q, v in ((.55, .36), (.78, .52), (.88, .40), (.95, .12)): x1 = el.new(q); x1.color = (v, v, v, 1)
    e.inputs[1].default_value = k; nt.links.new(at.outputs["Fac"], ra.inputs[0]); nt.links.new(ra.outputs[0], mix.inputs[0]); nt.links.new(tr.outputs[0], mix.inputs[1]); nt.links.new(e.outputs[0], mix.inputs[2]); out1 = nt.nodes.new("ShaderNodeOutputMaterial"); nt.links.new(mix.outputs[0], out1.inputs[0]); me.materials.append(m); q = bpy.data.objects.new("disc", me); s.collection.objects.link(q); street.append(q)
SODIUM, COOL, TAIL = (1, .38, .08), (.62, .78, 1), (1, .05, .03)
for x, dist, k in ((.835, 88, 1.1), (.742, 122, .8), (.690, 165, .6), (.655, 220, .45), (.045, 96, .8), (.165, 135, .6), (.245, 185, .42)): disc(x, 8.4, dist, .0100 if dist < 100 else .0118 - .00003 * dist, SODIUM, k)
for x, z, dist, r, col, k in ((.905, 1.0, 120, .0062, TAIL, .55), (.925, 1.0, 120, .0062, TAIL, .55), (.955, 5.2, 105, .0095, COOL, .35), (.105, 4.4, 150, .0070, COOL, .30)): disc(x, z, dist, r, col, k)
me = bpy.data.meshes.new("haze"); far1 = 260; c1 = eye + ahead * far1; c1.z = 0; w1 = right * far1 * .6; me.from_pydata([c1 - w1, c1 + w1, c1 + w1 + Vector((0, 0, 60)), c1 - w1 + Vector((0, 0, 60))], [], [(0, 1, 2, 3)]); uv = me.uv_layers.new(name="UVMap"); uv.data.foreach_set("uv", [0, 0, 1, 0, 1, 1, 0, 1])
m = bpy.data.materials.new("haze"); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); tc = nt.nodes.new("ShaderNodeUVMap"); sp = nt.nodes.new("ShaderNodeSeparateXYZ"); nt.links.new(tc.outputs[0], sp.inputs[0]); ra = nt.nodes.new("ShaderNodeValToRGB"); el = ra.color_ramp.elements; el[0].color = (.034, .019, .010, 1); el[1].color = (.0008, .0009, .0016, 1); x1 = el.new(.30); x1.color = (.0085, .0062, .0058, 1); nt.links.new(sp.outputs[1], ra.inputs[0]); e = nt.nodes.new("ShaderNodeEmission"); nt.links.new(ra.outputs[0], e.inputs[0]); out1 = nt.nodes.new("ShaderNodeOutputMaterial"); nt.links.new(e.outputs[0], out1.inputs[0]); me.materials.append(m); q = bpy.data.objects.new("haze", me); s.collection.objects.link(q); street.append(q)
p = bpy.context.preferences.addons["cycles"].preferences; p.compute_device_type = "METAL"; p.get_devices()
for d in p.devices: d.use = True
s.render.engine = "CYCLES"; s.cycles.device = "GPU"; s.cycles.samples = int(samples); s.cycles.use_denoising = True; s.cycles.max_bounces = 6; s.cycles.sample_clamp_indirect = 4; s.render.resolution_x = int(width); s.render.resolution_y = int(int(width) * 9 / 16); s.view_settings.view_transform = "AgX"; s.render.use_persistent_data = True
for name in sets:
    for k, lamps in sets.items():
        for l in lamps: l.hide_render = k != name
    for q in street: q.hide_render = name != "edge"
    glow.inputs["Emission Strength"].default_value = 16 if name == "wake" else 0
    s.render.filepath = f"{out}-{name}.png"; bpy.ops.render.render(write_still=True)
print("done")
