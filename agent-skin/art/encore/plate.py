# The brass plate of Encore, made as a real thing and photographed: Blender (Cycles, on the processor). Run by plate.sh, only when the words or the look change.
#   blender -b -t 4 --python plate.py -- <folder with wood.png and font.woff2> [width in pixels] [samples]
# wood.png: the table without the plate, cut to the frame that `FRAME` names, so that the wood under the clear pane is the wood around it.
WORDS = ["Here sat", "Mr. Mojo Risin'", "Poet, Artist, Legend"]  # the only place where these words are
import bpy, math, sys, os, json
import numpy as np
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
A = sys.argv[sys.argv.index("--") + 1:]; D = os.path.abspath(A[0]) + "/"; WIDE = int(A[1]) if len(A) > 1 else 1700; SAMPLES = int(A[2]) if len(A) > 2 else 200
RATIO = 113 / 252                      # height to width of the clear pane as it stands in the theme (places.js)
FRAME = (0.05, 0.045, 0.07, 0.085)     # how far the picture goes beyond the pane, for its shadow: left, top, right, bottom, in widths of the pane
PW, PH, THICK = 12.0, 8.0, 0.20        # the plate in centimetres
PANE = (13.45, 9.45, 0.46)
LETTER = 0.080
#        base   cap    width     of the plate's height, height, width
LINES = [(0.300, 0.108, 0.262), (0.585, 0.196, 0.835), (0.835, 0.128, 0.750)]
rng = np.random.default_rng(1971)
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; C = S.collection
S.render.engine = "CYCLES"; S.cycles.device = "CPU"; S.view_settings.view_transform = "Standard"; S.render.threads_mode = "FIXED"; S.render.threads = 4
def cam(loc, to, **k):
    c = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); C.objects.link(c); c.location = loc; c.rotation_euler = (Vector(to) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); [setattr(c.data, a, b) for a, b in k.items()]; S.camera = c; return c
def shoot(name, w, h, samples, exr=True):
    S.render.resolution_x, S.render.resolution_y = w, h; S.render.resolution_percentage = 100; S.cycles.samples = samples; S.cycles.use_denoising = name == "full"; S.cycles.denoiser = "OPENIMAGEDENOISE"; S.cycles.denoising_input_passes = "RGB_ALBEDO_NORMAL"; S.cycles.denoising_prefilter = "ACCURATE"; S.cycles.use_adaptive_sampling = False
    S.render.image_settings.file_format = "OPEN_EXR"; S.render.image_settings.color_depth = "32"; S.render.filepath = D + name + ".exr"; bpy.ops.render.render(write_still=True)
    i = bpy.data.images.load(D + name + ".exr", check_existing=False); i.colorspace_settings.name = "Non-Color"; a = np.empty(w * h * i.channels, np.float32); i.pixels.foreach_get(a); a = a.reshape(h, w, i.channels)[..., :3].copy(); bpy.data.images.remove(i); return a  # row 0 is the lowest
# ---- 1. the letters as a flat mask, straight from above
RX = 2400; RY = int(RX * PH / PW); dx = PW / RX
font = bpy.data.fonts.load(D + "font.woff2"); white = bpy.data.materials.new("white"); white.use_nodes = True; n = white.node_tree.nodes; n.clear(); e = n.new("ShaderNodeEmission"); o = n.new("ShaderNodeOutputMaterial"); white.node_tree.links.new(e.outputs[0], o.inputs[0])
texts = []
for t, (base, cap, wide) in zip(WORDS, LINES):
    def put(body):
        c = bpy.data.curves.new("t", "FONT"); c.body = body; c.font = font; c.align_x = "LEFT"; ob = bpy.data.objects.new("t", c); C.objects.link(ob); ob.data.materials.append(white); bpy.context.view_layer.update(); return ob
    h = put("H"); hh = max(v[1] for v in h.bound_box); bpy.data.objects.remove(h); ob = put(t); ob.data.offset = 0.012 if cap > 0.15 else 0.008; bpy.context.view_layer.update(); xs = [v[0] for v in ob.bound_box]
    sx = wide * PW / (max(xs) - min(xs)); ob.scale = (sx, cap * PH / hh, 1); ob.location = (-(max(xs) + min(xs)) / 2 * sx, PH / 2 - base * PH, 0); texts.append(ob)
top = cam((0, 0, 10), (0, 0, 0), type="ORTHO", ortho_scale=PW); M = shoot("mask", RX, RY, 24)[..., 0]
for ob in texts + [top]: bpy.data.objects.remove(ob)
print("INFO letters", round(float(M.mean()), 4))
# ---- 2. the relief, as a map of heights in centimetres
fy = np.fft.fftfreq(RY)[:, None]; fx = np.fft.rfftfreq(RX)[None, :]
def blur(a, cm): s = cm / dx; return np.fft.irfft2(np.fft.rfft2(a) * np.exp(-2 * (math.pi * s) ** 2 * (fx * fx + fy * fy)), s=a.shape).astype(np.float32)
def noise(cm, seed=None): a = blur(rng.standard_normal((RY, RX)).astype(np.float32), cm); return a / a.std()
def step(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
Y, X = np.mgrid[0:RY, 0:RX].astype(np.float32); X = (X + 0.5) * dx - PW / 2; Y = (Y + 0.5) * dx - PH / 2
def lines(count, long, wide, bend=0.15):  # scratches: each has its own depth and dies away at both ends
    a = np.zeros((RY, RX), np.float32)
    for _ in range(count):
        l = long * (0.15 + rng.random() ** 2); th = rng.random() * math.pi if rng.random() < 0.6 else rng.normal(0.25, 0.25); x, y = (rng.random() - 0.5) * PW, (rng.random() - 0.5) * PH; k = int(l / dx * 1.6) + 2; s = np.linspace(0, 1, k); b = rng.normal(0, bend) * l
        px = x + math.cos(th) * l * s - math.sin(th) * b * s * (1 - s) * 4; py = y + math.sin(th) * l * s + math.cos(th) * b * s * (1 - s) * 4; i = ((px + PW / 2) / dx).astype(int); j = ((py + PH / 2) / dx).astype(int); ok = (i >= 0) & (i < RX) & (j >= 0) & (j < RY); np.maximum.at(a, (j[ok], i[ok]), ((0.25 + 0.75 * rng.random() ** 2) * np.sin(math.pi * np.clip(s * 1.1, 0, 1)) ** 0.5).astype(np.float32)[ok])
    return np.clip(blur(a, wide) * (wide / dx) * 2.4, 0, 1)
big, mid, fine, grit = noise(1.3), noise(0.22), noise(0.045), noise(0.012)
rim = lambda lo, hi: step(lo - 0.02, lo + 0.02, Y + 0.006 * mid) * (1 - step(hi - 0.02, hi + 0.02, Y + 0.006 * noise(0.3)))
bars = rim(PH / 2 - 0.34, PH / 2 - 0.015) + rim(-PH / 2 + 0.015, -PH / 2 + 0.34)
G = blur(M, 0.011) + 0.055 * noise(0.03) * (blur(M, 0.03) * (1 - blur(M, 0.03)) * 4) + 0.03 * mid * (blur(M, 0.03) * (1 - blur(M, 0.03)) * 4)  # the outline of a sand casting is never clean
up = step(0.16, 0.84, G); worn = 0.80 + 0.10 * np.clip(big, -1.5, 1.5) + 0.05 * np.clip(mid, -2, 2); crown = 1 - 0.22 * (1 - blur(M, 0.055)) ** 1.2  # rounded by cloths: the middle of a stroke stands highest
nick = step(2.55, 3.1, noise(0.035)) + 0.7 * step(2.2, 2.9, noise(0.07)); dents = step(2.3, 3.4, noise(0.13))
letters = LETTER * up * worn * crown; rims = 0.0645 * np.clip(bars, 0, 1) * (0.88 + 0.08 * np.clip(noise(0.5), -2, 2))
relief = np.maximum(letters, rims); relief = relief * (1 - 0.42 * np.clip(nick, 0, 1)) - 0.012 * dents * (relief > 0.01)
pits = step(1.5, 2.8, noise(0.020)); cast = 0.0022 * fine + 0.0011 * grit + 0.006 * big + 0.0030 * mid
H = cast * (1 - 0.75 * np.clip(relief / LETTER, 0, 1)) - 0.0055 * pits * (relief < 0.02) + relief
scr = lines(420, 1.7, 0.006); H -= 0.0022 * scr
screws = np.zeros_like(H); slot = np.zeros_like(H); ring = np.zeros_like(H)
for (sx, sy, a) in ((-5.42, 3.10, 0.55), (5.44, 3.12, 1.72), (-5.43, -3.08, 2.62), (5.42, -3.11, -0.38)):
    sx += rng.normal(0, 0.02); r = np.hypot(X - sx, Y - sy); R = 0.265; sunk = 1 - step(R + 0.015, R + 0.055, r); head = 0.052 * np.sqrt(np.clip(1 - (r / R) ** 2 * 0.90, 0, 1)) * (1 - step(R - 0.012, R + 0.004, r)); across = (X - sx) * math.sin(a) - (Y - sy) * math.cos(a) + 0.004 * np.sin((X + Y) * 9); cutin = (1 - step(0.026, 0.036, np.abs(across))) * (r < R)
    H = H * (1 - sunk) + sunk * (-0.030 + head - 0.040 * cutin + 0.0012 * fine); on = 1 - step(R - 0.01, R + 0.005, r); screws = np.maximum(screws, on); slot = np.maximum(slot, cutin); ring = np.maximum(ring, sunk * (1 - on))
# the edge of the plate: rounded, knocked in here and there
wob = 0.012 * noise(0.35) + 0.030 * step(1.7, 3, noise(0.25)); far = np.minimum(PW / 2 - 0.03 - np.abs(X), PH / 2 - 0.03 - np.abs(Y)) - wob; H = H - 0.045 * (1 - step(0, 0.09, far)) ** 2; H = np.where(far < -0.012, -THICK - 0.02, H)
# ---- 3. what lies on it: rubbed bright, darkened, waxed
near = blur(np.clip(relief / LETTER, 0, 1), 0.075); high = np.clip(relief / LETTER, 0, 1.2); hollow = np.clip(near - high, 0, 1) * 1.6
corner = np.clip((np.abs(X) / (PW / 2)) ** 3 * 0.5 + (np.abs(Y) / (PH / 2)) ** 4 * 0.25, 0, 1); hand = step(-1.3, 1.1, noise(1.0) + 0.7 * noise(0.35) - 1.4 * corner)
keep = np.where(blur(M, 0.05) > 0.35, 1, 0)  # on the letters the wear stays at the edges and feet, so that no word looks torn; the rims wear freely
polish = np.where(keep > 0, step(0.36, 0.62, high + 0.03 * fine) * (0.90 + 0.10 * hand) * (1 - 0.10 * step(0.8, 2.2, noise(0.06))) * (1 - 0.35 * np.clip(nick, 0, 1)), step(0.50, 0.88, high + 0.05 * fine) * (0.56 + 0.26 * hand) * (1 - 0.45 * step(0.8, 2.2, noise(0.06))) * (1 - 0.8 * np.clip(nick, 0, 1))); polish = np.maximum(polish, screws * (0.42 + 0.25 * hand) * (1 - slot)); polish = np.clip(polish + 0.10 * scr * (high > 0.4) + 0.08 * scr, 0, 1)
speck = step(2.7, 3.6, noise(0.014) + 0.35 * big) * 0.22; polish = np.maximum(polish, speck * (high < 0.3) * (1 - ring)); wax = np.clip(hollow * (0.75 + 0.35 * mid) + ring + slot * 0.9, 0, 1)
mix = lambda a, b, k: a + (b - a) * k[..., None]; col = lambda *c: np.array(c, np.float32)
ground = mix(col(0.0095, 0.0110, 0.0070), col(0.025, 0.027, 0.015), step(-1, 2, big + 0.6 * mid)); ground = mix(ground, col(0.034, 0.060, 0.043), 0.5 * step(0.9, 2.4, noise(0.4) + 0.5 * fine)); ground = mix(ground, col(0.060, 0.036, 0.014), 0.6 * step(1.0, 2.6, noise(0.3) + 0.4 * noise(0.06)))
brass = mix(col(0.305, 0.200, 0.088), col(0.385, 0.265, 0.130), step(-1, 1.4, noise(0.5))); brass = mix(brass, col(0.175, 0.112, 0.050), np.where(keep > 0, 0.16, 0.55) * step(0.3, 2.0, noise(0.16) + 0.6 * noise(0.03))); base = mix(ground, brass, polish); base = mix(base, col(0.010, 0.0075, 0.005), 0.90 * wax)
dust = step(0.6, 2.6, noise(0.5) + 0.7 * fine) * 0.05 * (1 - polish); base = mix(base, col(0.22, 0.19, 0.14), dust); base = base * (0.48 + 0.52 * polish)[..., None]
prints = np.zeros_like(H)
for (cx, cy, a) in ((3.0, -2.6, 0.5), (-1.9, 2.75, 1.9), (4.2, 1.35, 2.5)):
    u = (X - cx) * math.cos(a) + (Y - cy) * math.sin(a); v = -(X - cx) * math.sin(a) + (Y - cy) * math.cos(a); d = np.hypot(u, v * 0.72) + 0.03 * mid; prints = np.maximum(prints, step(-0.1, 0.5, np.sin(d * 2 * math.pi / 0.052)) * (1 - step(0.45, 0.75, d)) * step(-1.2, 0.6, noise(0.12)))
rough = 0.62 + 0.10 * np.clip(fine, -1, 1); rough = rough + (0.50 + 0.07 * np.clip(noise(0.09), -1, 2) - rough) * polish; rough = np.clip(rough + 0.16 * prints + 0.30 * wax - 0.05 * scr, 0.16, 0.95); metal = np.clip(0.06 + 0.94 * polish - 0.6 * wax - 3 * dust, 0, 1)
def image(name, a, color=False):
    i = bpy.data.images.new(name, RX, RY, alpha=False, float_buffer=True); i.colorspace_settings.name = "Non-Color"; q = np.ones((RY, RX, 4), np.float32); q[..., :3] = a if a.ndim == 3 else a[..., None]; i.pixels.foreach_set(q.ravel()); i.update(); i.pack(); return i
# ---- 4. the things
def material(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); return m, t, (lambda k, **v: (lambda x: ([setattr(x, a, b) for a, b in v.items()], x)[1])(t.nodes.new("ShaderNode" + k)))
def tex(N, t, im, **k): x = N("TexImage", image=im, extension="EXTEND", **k); uv = N("UVMap"); t.links.new(uv.outputs[0], x.inputs[0]); return x.outputs[0]
GX = 1500; GY = 1000; ix = np.clip(((np.arange(GX) + 0.5) * RX / GX).astype(int), 0, RX - 1); iy = np.clip(((np.arange(GY) + 0.5) * RY / GY).astype(int), 0, RY - 1); hz = blur(np.where(far < -0.012, -0.05, H), 0.004)[np.ix_(iy, ix)]; hz = np.where(far[np.ix_(iy, ix)] < -0.012, -THICK, hz) + THICK
co = np.stack([X[np.ix_(iy, ix)], Y[np.ix_(iy, ix)], hz], -1).reshape(-1, 3); q = (np.arange(GY - 1)[:, None] * GX + np.arange(GX - 1)[None, :]).ravel(); quads = np.stack([q, q + 1, q + GX + 1, q + GX], -1); me = bpy.data.meshes.new("plate"); me.vertices.add(len(co)); me.vertices.foreach_set("co", co.ravel().astype(np.float32)); me.loops.add(quads.size); me.loops.foreach_set("vertex_index", quads.ravel().astype(np.int32)); me.polygons.add(len(quads)); me.polygons.foreach_set("loop_start", np.arange(0, quads.size, 4, dtype=np.int32)); me.update(calc_edges=True); me.polygons.foreach_set("use_smooth", np.ones(len(quads), bool)); uv = me.uv_layers.new(name="UVMap"); uv.data.foreach_set("uv", (co[quads.ravel(), :2] / np.array([PW, PH]) + 0.5).ravel().astype(np.float32)); plate = bpy.data.objects.new("plate", me); C.objects.link(plate)
m, t, N = material("brass"); b = N("BsdfPrincipled"); b.inputs["Specular IOR Level"].default_value = 0.10; o = N("OutputMaterial"); t.links.new(tex(N, t, image("base", base)), b.inputs["Base Color"]); t.links.new(tex(N, t, image("rough", rough)), b.inputs["Roughness"]); t.links.new(tex(N, t, image("metal", metal)), b.inputs["Metallic"]); bump = N("Bump"); bump.inputs["Strength"].default_value = 0.85; bump.inputs["Distance"].default_value = 1.0; t.links.new(tex(N, t, image("height", H - blur(H, 0.02))), bump.inputs["Height"]); t.links.new(bump.outputs[0], b.inputs["Normal"]); t.links.new(b.outputs[0], o.inputs[0]); me.materials.append(m)
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, THICK + 0.075 + PANE[2] / 2)); pane = bpy.context.object; pane.scale = PANE; bpy.ops.object.transform_apply(scale=True, location=False); mo = pane.modifiers.new("round", "BEVEL"); mo.width = 0.060; mo.segments = 4; [setattr(f, "use_smooth", True) for f in pane.data.polygons]; w = pane.modifiers.new("n", "WEIGHTED_NORMAL")
sc = np.clip(lines(150, 4.2, 0.0065, 0.10) + 0.6 * lines(700, 0.9, 0.0045), 0, 1); inside_ = np.clip(np.minimum(PW / 2 - np.abs(X), PH / 2 - np.abs(Y)) / 0.12 - 0.3, 0, 1); sc = sc * inside_; dull = step(0.1, 1.0, 1.15 - np.hypot((X - PW / 2) / 2.6, (Y - PH / 2) / 2.0) + 0.16 * mid + 0.22 * noise(0.5)); haze = 0.03 * step(0.8, 2.4, noise(0.7))
m, t, N = material("pane"); g = N("BsdfPrincipled"); g.inputs["Transmission Weight"].default_value = 1; g.inputs["IOR"].default_value = 1.49; g.inputs["Base Color"].default_value = (0.985, 0.985, 0.95, 1); geo = N("NewGeometry"); pos = N("Separate" + "XYZ"); t.links.new(geo.outputs["Position"], pos.inputs[0]); uvx = N("MapRange"); uvy = N("MapRange"); [(setattr(k.inputs[1], "default_value", -s / 2), setattr(k.inputs[2], "default_value", s / 2)) for k, s in ((uvx, PANE[0]), (uvy, PANE[1]))]; t.links.new(pos.outputs[0], uvx.inputs[0]); t.links.new(pos.outputs[1], uvy.inputs[0]); com = N("CombineXYZ"); t.links.new(uvx.outputs[0], com.inputs[0]); t.links.new(uvy.outputs[0], com.inputs[1])
def ptex(im): x = N("TexImage", image=im, extension="EXTEND"); t.links.new(com.outputs[0], x.inputs[0]); return x.outputs[0]
face = N("Separate" + "XYZ"); t.links.new(geo.outputs["Normal"], face.inputs[0]); r1 = N("Math", operation="ADD"); t.links.new(ptex(image("proughs", np.clip(0.30 * sc + 0.035 * dull + 0.25 * haze, 0, 0.6))), r1.inputs[0]); side = N("Math", operation="LESS_THAN"); side.inputs[1].default_value = 0.6; t.links.new(face.outputs[2], side.inputs[0]); s2 = N("Math", operation="MULTIPLY"); s2.inputs[1].default_value = 0.17; t.links.new(side.outputs[0], s2.inputs[0]); t.links.new(s2.outputs[0], r1.inputs[1]); t.links.new(r1.outputs[0], g.inputs["Roughness"]); tint = N("MixRGB"); tint.inputs[1].default_value = (0.985, 0.985, 0.95, 1); tint.inputs[2].default_value = (0.80, 0.86, 0.78, 1); t.links.new(side.outputs[0], tint.inputs[0]); t.links.new(tint.outputs[0], g.inputs["Base Color"])
bump = N("Bump", invert=True); bump.inputs["Strength"].default_value = 0.35; bump.inputs["Distance"].default_value = 0.004; t.links.new(ptex(image("pscr", sc)), bump.inputs["Height"]); t.links.new(bump.outputs[0], g.inputs["Normal"])
white2 = N("BsdfDiffuse"); white2.inputs[0].default_value = (0.40, 0.34, 0.26, 1); scat = N("MixShader"); t.links.new(ptex(image("pwhite", np.clip(0.055 * sc + 0.004 * dull + 0.04 * haze, 0, 0.6))), scat.inputs[0]); t.links.new(g.outputs[0], scat.inputs[1]); t.links.new(white2.outputs[0], scat.inputs[2]); clear = N("BsdfTransparent"); clear.inputs[0].default_value = (0.90, 0.90, 0.87, 1); path = N("LightPath"); either = N("Math", operation="MAXIMUM"); t.links.new(path.outputs["Is Shadow Ray"], either.inputs[0]); t.links.new(path.outputs["Is Diffuse Ray"], either.inputs[1]); out = N("MixShader"); t.links.new(either.outputs[0], out.inputs[0]); t.links.new(scat.outputs[0], out.inputs[1]); t.links.new(clear.outputs[0], out.inputs[2]); o = N("OutputMaterial"); t.links.new(out.outputs[0], o.inputs[0]); pane.data.materials.append(m)
m_, t_, N_ = material("screw"); b_ = N_("BsdfPrincipled"); b_.inputs["Base Color"].default_value = (0.30, 0.205, 0.100, 1); b_.inputs["Metallic"].default_value = 1; b_.inputs["Roughness"].default_value = 0.38; nn_ = N_("TexNoise"); nn_.inputs["Scale"].default_value = 9; bb_ = N_("Bump"); bb_.inputs["Strength"].default_value = 0.10; t_.links.new(nn_.outputs[0], bb_.inputs["Height"]); t_.links.new(bb_.outputs[0], b_.inputs["Normal"]); oo_ = N_("OutputMaterial"); t_.links.new(b_.outputs[0], oo_.inputs[0])
TOP = THICK + 0.075 + PANE[2]; posts = []  # four screws go through the glass into the wood and carry it
for (x_, y_, a_) in ((-6.33, 4.33, 0.4), (6.33, 4.33, 1.9), (-6.33, -4.33, 2.7), (6.33, -4.33, 0.9)):
    parts = []
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=0.105, depth=TOP, location=(x_, y_, TOP / 2)); parts.append(bpy.context.object)
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=0.255, depth=0.03, location=(x_, y_, TOP + 0.015)); parts.append(bpy.context.object)
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=0.20, depth=THICK + 0.075, location=(x_, y_, (THICK + 0.075) / 2)); parts.append(bpy.context.object)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=0.21, location=(x_, y_, TOP + 0.03)); h_ = bpy.context.object; h_.scale = (1, 1, 0.50); bpy.ops.mesh.primitive_cube_add(size=1, location=(x_, y_, TOP + 0.145), rotation=(0, 0, a_)); cut = bpy.context.object; cut.scale = (0.5, 0.045, 0.10); cut.hide_render = True; bo = h_.modifiers.new("slot", "BOOLEAN"); bo.object = cut; bo.operation = "DIFFERENCE"; parts.append(h_)
    for q_ in parts: q_.data.materials.append(m_); [setattr(f, "use_smooth", True) for f in q_.data.polygons]; posts.append(q_)
bpy.ops.mesh.primitive_plane_add(size=90); wood = bpy.context.object
m, t, N = material("wood"); d = N("BsdfPrincipled"); d.inputs["Roughness"].default_value = 0.55; d.inputs["Specular IOR Level"].default_value = 0.15; o = N("OutputMaterial"); wi = N("TexImage", image=bpy.data.images.load(D + "wood.png"), extension="EXTEND"); tc = N("TexCoord"); t.links.new(tc.outputs["Window"], wi.inputs[0]); gain = N("VectorMath", operation="MULTIPLY"); t.links.new(wi.outputs[0], gain.inputs[0]); flat = N("MixRGB"); flat.inputs[0].default_value = 1; flat.inputs[1].default_value = (0.5, 0.5, 0.5, 1); t.links.new(gain.outputs[0], flat.inputs[2]); t.links.new(flat.outputs[0], d.inputs["Base Color"]); t.links.new(d.outputs[0], o.inputs[0]); wood.data.materials.append(m)
# ---- 5. the light of the table, measured on the leather case and the notebook: one large, soft, warm lamp above it, the pink tube of the set behind the table on the left, a dim room with lit haze at the back
def lamp(name, loc, to, size, power, color, shape="DISK"):
    l = bpy.data.lights.new(name, "AREA"); l.shape = shape; l.size = size; l.energy = power; l.color = color; x = bpy.data.objects.new(name, l); C.objects.link(x); x.location = loc; x.rotation_euler = (Vector(to) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); return x
lamp("key", (7, 9, 42), (0, 0, 0), 21, 21000, (1.0, 0.80, 0.56)); lamp("fill", (-10, -30, 40), (0, 0, 0), 40, 2500, (1.0, 0.80, 0.62))
def glow(name, color, power, mesh=None): m, t, N = material(name); e = N("Emission"); e.inputs[0].default_value = (*color, 1); e.inputs[1].default_value = power; o = N("OutputMaterial"); t.links.new(e.outputs[0], o.inputs[0]); return m, t, N, e
cu = bpy.data.curves.new("neon", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = 0.09; sp = cu.splines.new("POLY"); pts = [(-46, 6.75, 2.6)] + [(-1.9 + 1.7 * math.sin(a), 6.75, 2.6 + 0.9 * (1 - math.cos(a))) for a in np.linspace(0, 1.25, 16)]; sp.points.add(len(pts) - 1); [setattr(p, "co", (*c, 1)) for p, c in zip(sp.points, pts)]; neon = bpy.data.objects.new("neon", cu); C.objects.link(neon); cu.materials.append(glow("neon", (1.0, 0.26, 0.52), 0.55)[0])
bpy.ops.mesh.primitive_plane_add(size=1, location=(4, 62, 46), rotation=(math.radians(112), 0, 0)); back = bpy.context.object; back.scale = (150, 70, 1); m, t, N, e = glow("back", (1, 0.72, 0.48), 1); co_ = N("TexCoord"); nz = N("TexNoise"); nz.inputs["Scale"].default_value = 2.1; nz.inputs["Detail"].default_value = 3; t.links.new(co_.outputs["Generated"], nz.inputs["Vector"]); ra = N("MapRange"); ra.inputs[1].default_value = 0.35; ra.inputs[2].default_value = 0.72; ra.inputs[3].default_value = 0.008; ra.inputs[4].default_value = 0.055; t.links.new(nz.outputs[0], ra.inputs[0]); t.links.new(ra.outputs[0], e.inputs[1]); back.data.materials.append(m)
S.world = bpy.data.worlds.new("w"); S.world.use_nodes = True; S.world.node_tree.nodes["Background"].inputs[0].default_value = (0.030, 0.020, 0.016, 1)
S.cycles.max_bounces = 10; S.cycles.transmission_bounces = 8; S.cycles.caustics_refractive = False; S.cycles.caustics_reflective = False; S.cycles.sample_clamp_indirect = 1.2; S.cycles.sample_clamp_direct = 6
# ---- 6. the camera of the picture: the angle at which the pane has just the height it has on the table
P = [Vector((x * PANE[0] / 2, y * PANE[1] / 2, z)) for x in (-1, 1) for y in (-1, 1) for z in (THICK + 0.075, THICK + 0.075 + PANE[2])]
def aim(e, wide=15.0, shift=(0, 0)): a = math.radians(e); [bpy.data.objects.remove(x) for x in [S.camera] if x]; c = cam((0, -43 * math.cos(a), 43 * math.sin(a)), (0, 0, 0.3), type="PERSP", sensor_width=36); c.data.lens = 36 * 43 / wide; c.data.shift_x, c.data.shift_y = shift; bpy.context.view_layer.update(); v = [world_to_camera_view(S, c, p) for p in P]; return min(p.x for p in v), max(p.x for p in v), min(p.y for p in v), max(p.y for p in v)
S.render.resolution_x = S.render.resolution_y = 1000; lo, hi = 25, 75
for _ in range(20): mid_ = (lo + hi) / 2; x0, x1, y0, y1 = aim(mid_); lo, hi = (mid_, hi) if (y1 - y0) / (x1 - x0) < RATIO else (lo, mid_)
tall = (RATIO + FRAME[1] + FRAME[3]) / (1 + FRAME[0] + FRAME[2]); HIGH = int(round(WIDE * tall)); S.render.resolution_x, S.render.resolution_y = WIDE, HIGH; wide = 15.0
for _ in range(6): x0, x1, y0, y1 = aim(mid_, wide); wide *= (x1 - x0) * (1 + FRAME[0] + FRAME[2])
x0, x1, y0, y1 = aim(mid_, wide); w_ = x1 - x0; sx = (x0 - FRAME[0] * w_); sy = (y0 - FRAME[3] * w_ * WIDE / HIGH); got = aim(mid_, wide, (sx, sy * HIGH / WIDE)); print("INFO angle", round(mid_, 2), "pane in the picture", [round(v, 4) for v in got], WIDE, HIGH)
# ---- 7. photographs: how bright the table is without anything, then with the plate, then where the pane is
[setattr(q_, "hide_render", True) for q_ in posts]; plate.hide_render = pane.hide_render = True; flat.inputs[0].default_value = 0; bare = shoot("bare", 240, int(240 * tall), 64) / 0.5; c = bare.reshape(-1, 3).mean(0); print("INFO light on the table", c, bare.std())
gain.inputs[1].default_value = tuple(1 / c); flat.inputs[0].default_value = 1; empty = shoot("empty", WIDE // 2, HIGH // 2, 48)
[setattr(q_, "hide_render", False) for q_ in posts]; plate.hide_render = pane.hide_render = False; full = shoot("full", WIDE, HIGH, SAMPLES)
keep = pane.data.materials[0]; pane.data.materials[0] = white; [setattr(x, "hide_render", True) for x in C.objects if x.type in ("MESH", "CURVE", "LIGHT") and x is not pane]; S.world.node_tree.nodes["Background"].inputs[1].default_value = 0; mask = shoot("where", WIDE, HIGH, 16)[..., 0]
empty = np.repeat(np.repeat(empty, 2, 0), 2, 1); empty = np.pad(empty, ((0, HIGH - empty.shape[0]), (0, WIDE - empty.shape[1]), (0, 0)), "edge")
def soft(a, s): k = np.exp(-0.5 * (np.arange(-3 * s, 3 * s + 1) / s) ** 2); k /= k.sum(); a = np.apply_along_axis(lambda v: np.convolve(np.pad(v, 3 * s, "edge"), k, "valid"), 0, a); return np.apply_along_axis(lambda v: np.convolve(np.pad(v, 3 * s, "edge"), k, "valid"), 1, a)
lum = lambda a: a @ np.array([0.3, 0.6, 0.1], np.float32); shade = np.clip(1 - soft(lum(full), 5) / np.maximum(soft(lum(empty), 5), 1e-4), 0, 0.9)
yy, xx = np.mgrid[0:HIGH, 0:WIDE]; rim_ = np.minimum(np.minimum(xx, WIDE - 1 - xx), np.minimum(yy, HIGH - 1 - yy)) / (0.03 * WIDE); shade = shade * np.clip(rim_, 0, 1) * (shade > 0.01)
enc = lambda v: np.where(v < 0.0031308, 12.92 * v, 1.055 * np.maximum(v, 1e-6) ** (1 / 2.4) - 0.055); v = np.maximum(full, 0) * 0.985 + np.array([0.0045, 0.0028, 0.0015], np.float32); v = v * (1 + 0.055 * soft(rng.standard_normal((HIGH, WIDE)).astype(np.float32), 1)[..., None] * 3.5); v = np.where(v > 0.7, 0.7 + 0.3 * (1 - np.exp(-(v - 0.7) / 0.3)), v); al = mask + (1 - mask) * shade; rgb = enc(v) * (mask / np.maximum(al, 1e-4))[..., None]
i = bpy.data.images.new("out", WIDE, HIGH, alpha=True); i.colorspace_settings.name = "sRGB"; i.alpha_mode = "STRAIGHT"; px = np.concatenate([np.clip(rgb, 0, 1), np.clip(al, 0, 1)[..., None]], -1).astype(np.float32); i.pixels.foreach_set(px.ravel()); i.filepath_raw = D + "plate.png"; i.file_format = "PNG"; i.save(); print("SHOT", D + "plate.png")
