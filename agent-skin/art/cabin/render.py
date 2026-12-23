"""Cycles previews. Blender -b --python render.py -- <out dir> <faces dir or -> <samples> <width> view..."""
import sys, os, bpy, math; sys.path.insert(0, os.path.dirname(__file__))
import textures, scene
from lib import *
clay = "clay" in sys.argv; out, faces, samples, width, *views = sys.argv[sys.argv.index("--") + 1:]
textures.make(scene.ASSETS)
nodes, geo, insts, index = scene.make_scene(None if faces == "-" else faces); sc = bpy.context.scene; tri = 0
for o in bpy.data.objects:
    if o.type == "MESH": o.data.calc_loop_triangles(); t = len(o.data.loop_triangles); tri += t; print("TRI", o.name, t)
print("TRI total", tri)
p3 = lambda v: C @ Vector(v)          # three.js point to Blender point; the camera goes through the same change of frame
VIEWS = {"drive": ((0.08, 1.19, 0.36), (0.08, 1.305, -1), 50, 9 / 16), "read": ((0.08, 1.195, 0.34), (0.08, 1.308, -1), 49.5, 10 / 16), "strip": ((0.08, 1.19, 0.36), (0.08, 0.975, -0.47), 17, 0.2),
         "driver": ((-0.15, 1.12, -0.02), (-0.30, 0.97, -0.47), 34, 0.6), "centre": ((0.10, 1.10, -0.05), (0.16, 0.96, -0.46), 34, 0.6), "spine": ((0.42, 1.10, -0.12), (0.53, 0.95, -0.44), 32, 0.6), "over": ((0.1, 1.55, 0.45), (0.15, 0.95, -0.55), 50, 0.6), "paddles": ((0.08, 1.05, 0.0), (0.06, 0.985, -0.24), 45, 0.6)}


def light(at, to, e, col, size):
    l = bpy.data.lights.new("l", "AREA"); l.energy = e; l.color = col; l.size = size; o = bpy.data.objects.new("l", l); bpy.context.collection.objects.link(o); o.location = p3(at); o.rotation_euler = (p3(to) - p3(at)).to_track_quat("-Z", "Y").to_euler()


for i in range(4): light((-4.2, 6.5, -9 + i * 5), (0.2, 0.9, -0.5), 170, (1, 0.52, 0.18), 0.6); light((7.4, 7.5, -8 + i * 5), (0.2, 0.9, -0.5), 120, (1, 0.52, 0.18), 0.6)
light((0.0, 1.45, 0.75), (0.2, 0.9, -0.5), 0.25, (1, 0.82, 0.62), 0.5); w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (0.010, 0.008, 0.012, 1)
if "paddles" in views:
    for o in bpy.data.objects:
        if o.name.startswith(("paddle_", "mark_")): o.location.z += 0.245
prefs = bpy.context.preferences.addons["cycles"].preferences; prefs.compute_device_type = "METAL"; prefs.get_devices()
for d in prefs.devices: d.use = d.type == "METAL"
sc.render.engine = "BLENDER_WORKBENCH" if clay else "CYCLES"; sc.cycles.device = "GPU"; sc.cycles.samples = int(samples); sc.cycles.use_denoising = True; sc.view_settings.view_transform = "AgX"; sc.view_settings.exposure = 0.9
cd = bpy.data.cameras.new("c"); cam = bpy.data.objects.new("c", cd); bpy.context.collection.objects.link(cam); sc.camera = cam; cd.clip_start = 0.02; cd.sensor_fit = "VERTICAL"
if clay:
    sh = sc.display.shading; sh.light = "STUDIO"; sh.studio_light = "paint.sl"; sh.background_type = "VIEWPORT"; sh.background_color = (0.62, 0.64, 0.67); sh.show_cavity = True; sh.cavity_type = "BOTH"; sh.show_shadows = True; sh.color_type = "MATERIAL"; sc.view_settings.view_transform = "Standard"; sc.view_settings.exposure = 0; views.remove("clay"); sc.display.render_aa = "8"
    tone = {"screen": 0.05, "glass": 0.05, "carbon": 0.36, "leather": 0.62, "suede": 0.72, "alu": 0.9, "chrome": 0.95, "ambient": 1, "paint": 0.35, "stitch": 0.8}
    for m in bpy.data.materials: k = tone.get(m.name, 0.03 if m.name.startswith("face_") else 0.3); m.diffuse_color = (k, k * (0.55 if m.name in ("ambient", "stitch") else 1), k * (0.25 if m.name in ("ambient", "stitch") else 1), 1)
    for o in bpy.data.objects:
        if o.name == "static_glass" or o.name.startswith("tape_1") or o.name.startswith("tape_2") or "wiper" in o.name: o.hide_render = True
for v in views:
    eye, look, fov, asp = VIEWS[v]; cam.location = p3(eye); cam.rotation_euler = (p3(look) - p3(eye)).to_track_quat("-Z", "Y").to_euler(); cd.angle = math.radians(fov)
    sc.render.resolution_x = int(width); sc.render.resolution_y = int(int(width) * asp); sc.render.filepath = f"{out}/{v}.png"; bpy.ops.render.render(write_still=True)
print("DONE")
