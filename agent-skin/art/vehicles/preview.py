"""blender -b --python preview.py -- <car> <outprefix> <view,view> [clay]   quick looks while modelling"""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, kit
from mathutils import Vector
VIEWS = {  # camera position, target, lens
    "rear": ((.6, -9.5, 1.25), (0, 0, .62), 70), "r34": ((4.2, -6.6, 1.35), (0, -.2, .58), 50), "side": ((13, .0, 1.0), (0, 0, .62), 85), "close": ((1.9, -4.6, 1.15), (.1, -1.6, .66), 45), "top": ((3.5, -6, 5), (0, 0, .5), 50), "front": ((-4, 7.2, 1.4), (0, 0, .55), 50), "low": ((-2.6, -5.2, .7), (0, -.9, .6), 42)}
def street(clay, scale=1.0):
    s = bpy.context.scene; w = bpy.data.worlds.new("w"); s.world = w; w.use_nodes = True; bg = w.node_tree.nodes["Background"]; bg.inputs[0].default_value = (.35, .37, .42, 1) if clay else (.006, .0065, .012, 1); bg.inputs[1].default_value = 1
    def panel(p, size, col, k, rot=(0, 0, 0)):
        l = bpy.data.lights.new("l", "AREA"); l.shape = "RECTANGLE"; l.size, l.size_y = size; l.energy = k; l.color = col; o = bpy.data.objects.new("l", l); o.location = p; o.rotation_euler = rot; s.collection.objects.link(o)
    if clay:
        for i in range(5): panel((-6 + 3 * i, 0, 6), (.7, 14), (1, 1, 1), 260)
        panel((9, -3, 2.5), (1, 12), (1, 1, 1), 300, (0, math.radians(75), 0))
    else:
        for i in range(8):
            for x in (-4.6, 5.4): panel((x, -26 + 9 * i, 8.0), (.9, .35), (1, .52, .19), 950)
        panel((9, 8, 5), (.4, 5), (.3, .5, 1), 160, (0, math.radians(80), math.radians(20))); panel((-10, -2, 4), (.3, 4), (1, .2, .45), 110, (0, math.radians(-80), 0)); panel((-.4, -17, .8), (1.2, .18), (1, .93, .82), 130, (math.radians(88), 0, 0))
    bpy.ops.mesh.primitive_plane_add(size=120); g = bpy.context.object; m = bpy.data.materials.new("road"); m.use_nodes = True; nt = m.node_tree; b = nt.nodes["Principled BSDF"]; g.data.materials.append(m)
    if clay: b.inputs["Base Color"].default_value = (.2, .2, .2, 1); b.inputs["Roughness"].default_value = .8
    else:
        b.inputs["Base Color"].default_value = (.02, .02, .021, 1); n = nt.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 14; n.inputs["Detail"].default_value = 6; r = nt.nodes.new("ShaderNodeMapRange"); r.inputs["From Min"].default_value = .4; r.inputs["From Max"].default_value = .62; r.inputs["To Min"].default_value = .07; r.inputs["To Max"].default_value = .33; nt.links.new(n.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], b.inputs["Roughness"])
        n2 = nt.nodes.new("ShaderNodeTexNoise"); n2.inputs["Scale"].default_value = 900; bu = nt.nodes.new("ShaderNodeBump"); bu.inputs["Strength"].default_value = .22; bu.inputs["Distance"].default_value = .004; nt.links.new(n2.outputs[0], bu.inputs["Height"]); nt.links.new(bu.outputs[0], b.inputs["Normal"])
def shoot(prefix, views, samples=32, size=(960, 540), clay=False, scale=1.0, engine="BLENDER_EEVEE"):
    s = bpy.context.scene; s.render.engine = engine
    if engine == "BLENDER_EEVEE": s.eevee.taa_render_samples = samples; s.eevee.use_raytracing = not clay
    if engine == "BLENDER_WORKBENCH": sh = s.display.shading; sh.light = "MATCAP" if clay == "zebra" else "STUDIO"; sh.color_type = "MATERIAL"; sh.show_cavity = clay != "zebra"
    if engine == "BLENDER_WORKBENCH" and clay == "zebra": sh.studio_light = "reflection_check_horizontal.exr"
    p = bpy.context.preferences.addons["cycles"].preferences; 
    if engine == "CYCLES": p.compute_device_type = "METAL"; p.get_devices()
    if engine == "CYCLES":
        for d in p.devices: d.use = True
    s.cycles.device = "GPU"; s.cycles.samples = samples; s.cycles.use_denoising = True; s.cycles.max_bounces = 6; s.cycles.sample_clamp_indirect = 4; s.render.resolution_x, s.render.resolution_y = size; s.view_settings.view_transform = "AgX"; s.view_settings.exposure = 0 if clay else -.6; s.render.image_settings.file_format = "JPEG"; s.render.image_settings.quality = 88
    s.render.use_persistent_data = True
    c = bpy.data.cameras.new("c"); o = bpy.data.objects.new("c", c); s.collection.objects.link(o); s.camera = o
    for v in views: a, t, l = VIEWS[v]; a, t = Vector(a) * scale, Vector(t) * scale; o.location = a; o.rotation_euler = (t - a).to_track_quat("-Z", "Y").to_euler(); c.lens = l; s.render.filepath = f"{prefix}-{v}.jpg"; bpy.ops.render.render(write_still=True)
if __name__ == "__main__":
    import time; t = time.time(); a = sys.argv[sys.argv.index("--") + 1:]; kit.reset()
    if a[0] == "truck": from truck import truck as fn; sc = 1.75
    else: from cars import CARS; fn = CARS[a[0]]; sc = 1
    bag = fn(); bag.report(); obs = bag.build(); tot = 0
    for n, o in obs.items(): o.data.calc_loop_triangles(); k = len(o.data.loop_triangles); tot += k; print("TRI", n, k)
    print("TOTAL", tot, "built in", round(time.time() - t, 1)); clay = "clay" in a; street(clay)
    if clay and "keep" not in a: m = bpy.data.materials["paint"].node_tree.nodes["Principled BSDF"]; m.inputs["Base Color"].default_value = (.3, .3, .32, 1); m.inputs["Metallic"].default_value = 0
    if len(a) > 3 and a[3].startswith("#"): h = a[3][1:]; bpy.data.materials["paint"].node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (*[(int(h[i:i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4)], 1)
    shoot(a[1], a[2].split(","), clay="zebra" if "zebra" in a else clay, scale=sc, engine="CYCLES" if "final" in a else "BLENDER_WORKBENCH" if clay or "zebra" in a else "BLENDER_EEVEE"); print("done", round(time.time() - t, 1))
