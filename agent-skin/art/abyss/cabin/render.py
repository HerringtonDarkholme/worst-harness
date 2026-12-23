"""Clay previews (Workbench). Blender -b --python render.py -- <out dir> <width> view..."""
import sys, os, bpy, math; sys.path.insert(0, os.path.dirname(__file__))
import scene, build
from lib import *
out, width, *views = sys.argv[sys.argv.index("--") + 1:]; raised = "raised" in views; views = [v for v in views if v != "raised"]; nodes, geo, index = scene.make_scene(); sc = bpy.context.scene; build.report(); tri = 0
for o in bpy.data.objects: o.data.calc_loop_triangles(); t = len(o.data.loop_triangles); tri += t; print("TRI", o.name, t)
print("TRI total", tri)
p3 = lambda v: C @ Vector(v)
E, L = (0, 1.2, 0.35), (0, 1.25, -1); VIEWS = {"wide": (E, L, 50, 9 / 16), "tall": (E, L, 50, 10 / 16), "ultra": (E, L, 50, 9 / 22), "small": (E, L, 50, 2 / 3), "strip": (E, (0, 0.945, -0.38), 13, 0.18), "left": ((-0.30, 1.12, 0.02), (-0.36, 0.94, -0.36), 34, 0.6), "right": ((0.32, 1.12, 0.02), (0.36, 0.94, -0.36), 34, 0.6), "roof": (E, tuple(build.NODES["roof"]["world"].translation), 15, 0.6), "hood": ((0.1, 1.2, 0.2), tuple(build.NODES["roof"]["world"].translation), 40, 0.6), "corner": (E, (-0.75, 1.75, -0.6), 22, 0.6)}
if raised:
    for o in bpy.data.objects:
        if o.name.startswith("pad_"): o.matrix_world = C @ nodes[index[o.name][0]]["world"] @ Matrix.Translation((0, 0, 0.006)) @ scene.CI
sc.render.engine = "BLENDER_WORKBENCH"; cd = bpy.data.cameras.new("c"); cam = bpy.data.objects.new("c", cd); bpy.context.collection.objects.link(cam); sc.camera = cam; cd.clip_start = 0.02; cd.sensor_fit = "VERTICAL"
sh = sc.display.shading; sh.light = "STUDIO"; sh.studio_light = "paint.sl"; sh.show_cavity = True; sh.cavity_type = "BOTH"; sh.show_shadows = False; sh.color_type = "MATERIAL"; sc.view_settings.view_transform = "Standard"; sc.display.render_aa = "8"
TONE = {"screen": (0.03,) * 3, "graphite": (0.30, 0.31, 0.33), "ceramic": (0.62, 0.63, 0.65), "titanium": (0.80, 0.79, 0.77), "shell": (0.22, 0.23, 0.25), "line": (0.9, 1, 1), "dome": (0.10, 0.17, 0.21), "mark": (0.9, 1, 1), "mark_deny": (0.9, 0.1, 0.08), "mark_allow": (0.1, 0.8, 0.35), "skirt_deny": (0.6, 0.06, 0.05), "skirt_allow": (0.06, 0.5, 0.2), "acrylic": (0.3, 0.5, 0.52), "acrylic_rim": (0.5, 0.75, 0.78), "key_deny": (0.25, 0.05, 0.05), "key_allow": (0.05, 0.25, 0.1), "glow": (0.4, 0.6, 0.7), "etch": (0.3, 0.34, 0.36)}
for m in bpy.data.materials: m.diffuse_color = (*((0.07, 0.16, 0.18) if m.name.startswith("face_") else TONE.get(m.name, (0.04,) * 3)), 1)
for o in bpy.data.objects:
    if o.name.endswith("glass"): o.hide_render = True
for v in views:
    eye, look, fov, asp = VIEWS[v]; cam.location = p3(eye); cam.rotation_euler = (p3(look) - p3(eye)).to_track_quat("-Z", "Y").to_euler(); cd.angle = math.radians(fov)
    sc.render.resolution_x = int(width); sc.render.resolution_y = int(int(width) * asp); sc.render.filepath = f"{out}/{v}.png"; bpy.ops.render.render(write_still=True)
print("DONE")
