"""blender -b --python car.py -- /abs/out <samples> <width>   The car asleep in the dark, for the loading scene: three pictures from one camera,
<out>-edge.png only a long lamp above, <out>-sweep.png the lamp at its side, <out>-wake.png its own lights."""
import sys, os, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "../vehicles"))
import bpy, kit
from mathutils import Vector
from cars import CARS
out, samples, width = (sys.argv[sys.argv.index("--") + 1:] + ["96", "1600"])[:3]; kit.reset(); bag = CARS["gt"](); bag.build(); s = bpy.context.scene
w = bpy.data.worlds.new("w"); s.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (0, 0, 0, 1)
paint = bpy.data.materials["paint"].node_tree.nodes["Principled BSDF"]; paint.inputs["Base Color"].default_value = (.012, .011, .012, 1); paint.inputs["Metallic"].default_value = .55; paint.inputs["Roughness"].default_value = .24
glow = bpy.data.materials["lamp_glow"].node_tree.nodes["Principled BSDF"]
def panel(p, target, size, col, k):
    l = bpy.data.lights.new("l", "AREA"); l.shape = "RECTANGLE"; l.size, l.size_y = size; l.energy = k; l.color = col; o = bpy.data.objects.new("l", l); o.location = p; o.rotation_euler = (Vector(target) - Vector(p)).to_track_quat("-Z", "Y").to_euler(); s.collection.objects.link(o); o.visible_camera = False; return o
WARM = (1, .62, .32)
sets = {"edge": [panel((0, .4, 3.6), (0, 0, .6), (.5, 6.5), WARM, 210), panel((-1.5, 9, 3.4), (0, 0, .8), (7, .5), (.62, .74, 1), 260)],
        "sweep": [panel((4.6, -1.0, 2.2), (0, -.4, .7), (.35, 6), WARM, 420), panel((-1.2, -6.5, 3.2), (0, -1.5, .7), (3.6, .25), (1, .8, .6), 150)],
        "wake": [panel((-.4, -9, 1.5), (0, -2, .6), (1.6, .2), (1, .9, .75), 14)]}
bpy.ops.mesh.primitive_plane_add(size=80); m = bpy.data.materials.new("road"); m.use_nodes = True; nt = m.node_tree; b = nt.nodes["Principled BSDF"]; bpy.context.object.data.materials.append(m); b.inputs["Base Color"].default_value = (.012, .012, .013, 1)
n = nt.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 14; n.inputs["Detail"].default_value = 6; r = nt.nodes.new("ShaderNodeMapRange"); r.inputs["From Min"].default_value = .42; r.inputs["From Max"].default_value = .62; r.inputs["To Min"].default_value = .05; r.inputs["To Max"].default_value = .38; nt.links.new(n.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], b.inputs["Roughness"])
n2 = nt.nodes.new("ShaderNodeTexNoise"); n2.inputs["Scale"].default_value = 700; bu = nt.nodes.new("ShaderNodeBump"); bu.inputs["Strength"].default_value = .2; bu.inputs["Distance"].default_value = .004; nt.links.new(n2.outputs[0], bu.inputs["Height"]); nt.links.new(bu.outputs[0], b.inputs["Normal"])
c = bpy.data.cameras.new("c"); o = bpy.data.objects.new("c", c); s.collection.objects.link(o); s.camera = o; o.location = (3.3, -7.2, .92); o.rotation_euler = (Vector((.28, -.6, .60)) - o.location).to_track_quat("-Z", "Y").to_euler(); c.lens = 54
p = bpy.context.preferences.addons["cycles"].preferences; p.compute_device_type = "METAL"; p.get_devices()
for d in p.devices: d.use = True
s.render.engine = "CYCLES"; s.cycles.device = "GPU"; s.cycles.samples = int(samples); s.cycles.use_denoising = True; s.cycles.max_bounces = 6; s.cycles.sample_clamp_indirect = 4; s.render.resolution_x = int(width); s.render.resolution_y = int(int(width) * 9 / 16); s.view_settings.view_transform = "AgX"; s.render.use_persistent_data = True
for name in sets:
    for k, lamps in sets.items():
        for l in lamps: l.hide_render = k != name
    glow.inputs["Emission Strength"].default_value = 16 if name == "wake" else 0
    s.render.filepath = f"{out}-{name}.png"; bpy.ops.render.render(write_still=True)
print("done")
