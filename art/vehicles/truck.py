"""The armoured truck: folded and welded plate, rear doors, ten lamps, name panel."""
import random
from parts import *

def bev(v, f, r, seg=2, ang=18):
    bm = bmesh.new(); V = [bm.verts.new(p) for p in v]; [bm.faces.new([V[i] for i in q]) for q in f]; bm.normal_update(); bmesh.ops.dissolve_limit(bm, angle_limit=.01, verts=bm.verts, edges=bm.edges)
    es = [e for e in bm.edges if e.is_manifold and e.calc_face_angle(0) > math.radians(ang)]; bmesh.ops.bevel(bm, geom=es, offset=r, segments=seg, profile=.5, affect="EDGES", clamp_overlap=True); return bm_out(bm)
def prism(sec, ys, r=.02, seg=2):
    """Loft (x, z) outlines, one for each y, then bevel the edges."""
    k = len(sec[0]); v = np.array([(x, y, z) for s, y in zip(sec, ys) for x, z in s], float); f = [[i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j] for i in range(len(ys) - 1) for j in range(k)] + [list(range(k)), [(len(ys) - 1) * k + j for j in range(k)][::-1]]
    f = f if signed(v, f) > 0 else [q[::-1] for q in f]; return bev(v, f, r, seg)
def plate_(pts, t, r=.006, at=(0, 0, 0)):
    """Flat plate from an (x, z) outline, thickness t toward -y."""
    k = len(pts); v = np.array([(x, 0, z) for x, z in pts] + [(x, -t, z) for x, z in pts], float); f = [list(range(k)), [k + i for i in range(k)][::-1]] + [[(i + 1) % k, i, k + i, k + (i + 1) % k] for i in range(k)]; f = f if signed(v, f) > 0 else [q[::-1] for q in f]; v, f = bev(v, f, r, 1); return v + at, f
def cham(x0, x1, z0, z1, c): return [(x0 + c, z0), (x1 - c, z0), (x1, z0 + c), (x1, z1 - c), (x1 - c, z1), (x0 + c, z1), (x0, z1 - c), (x0, z0 + c)]
def bolt(p, d=(0, -1, 0), r=.016, h=.010, seg=6): v, f = lathe([(r, 0), (r * .92, h * .7), (r * .5, h), (.0004, h)], seg, "Z"); q = Vector((0, 0, 1)).rotation_difference(Vector(np.array(d, float))).to_matrix(); return v @ np.array(q).T + p, f
def bolts(ps, d=(0, -1, 0), r=.016, h=.010, seg=6): return merge(*[bolt(p, d, r, h, seg) for p in ps])
def rowp(a, b, step): a, b = np.array(a, float), np.array(b, float); n = max(1, int(round(np.linalg.norm(b - a) / step))); return [a + (b - a) * i / n for i in range(n + 1)]
def weld(a, b, r=.010, rnd=random.Random(4)):
    """Ripply bead between two points."""
    a, b = np.array(a, float), np.array(b, float); n = max(2, int(np.linalg.norm(b - a) / .05)); return tube([a + (b - a) * i / n + np.array([rnd.uniform(-1, 1) for _ in "xyz"]) * .0018 for i in range(n + 1)], r, 5)

def truck():
    b = Bag(); add = lambda role, vf, node="body": b.add(node, role, *vf); two = lambda role, vf, node="body": b.mirror(node, role, *vf); B, T, W = -3.12, 3.30, 1.24   # rear face, roof height, half width
    sec = [(-W, .98), (W, .98), (W + .09, 1.30), (W + .085, 1.95), (W - .06, T - .20), (W - .22, T), (-W + .22, T), (-W + .06, T - .20), (-W - .085, 1.95), (-W - .09, 1.30)]; add("paint", prism([sec, sec], [B, 1.18], .022))
    c = [(-1.12, .80), (1.12, .80), (1.19, 1.25), (1.18, 1.95), (1.02, 2.72), (.88, 2.84), (-.88, 2.84), (-1.02, 2.72), (-1.18, 1.95), (-1.19, 1.25)]
    add("paint", prism([c, c, [(x * .97, min(z, 1.92 + .0 * i)) if z < 2 else (x * .97 * (1.02 if abs(x) > .95 else 1), 1.96 + (z - 2.72) * .1) for i, (x, z) in enumerate(c)], [(x * .92, min(z, 1.66)) if z < 1.9 else (x * .92, 1.70 + (z - 1.95) * .06) for x, z in c]], [1.22, 2.28, 2.78, 3.42], .022)); add("trim", prism([[(x * .95, z) for x, z in c]] * 2, [1.12, 1.26], .01))
    # cab glass in heavy frames
    two("trim", rbox((.05, .80, .56), (1.105, 1.80, 2.29), .02, 2, rot=(-.20, "Y"))); two("glass", rbox((.02, .64, .40), (1.137, 1.80, 2.295), .01, 1, rot=(-.20, "Y"))); tilt = math.atan2(.50, .80)
    for x in (-.5, .5): add("glass", rbox((.86, .03, .74), (x, 2.555, 2.36), .01, 1, rot=(tilt, "X")))
    two("trim", rbox((.06, .06, .92), (.97, 2.555, 2.36), .01, 1, rot=(tilt, "X"))); add("trim", rbox((.06, .06, .92), (0, 2.555, 2.36), .01, 1, rot=(tilt, "X")))
    # ram bar, grille, headlamps, mirrors
    add("metal", rbox((2.42, .22, .40), (0, 3.52, .82), .03, 2)); two("metal", rbox((.10, .30, .74), (.62, 3.56, 1.02), .02, 1)); add("trim", rbox((1.3, .06, .52), (0, 3.41, 1.30), .02, 1)); [add("metal", rbox((1.24, .05, .035), (0, 3.45, 1.10 + .09 * i), .008, 1)) for i in range(5)]; two("clear", rbox((.26, .06, .20), (.86, 3.42, 1.28), .03, 2))
    two("trim", rbox((.05, .50, .10), (1.16, 2.05, .62), .01, 1)); two("trim", rbox((.12, .20, .36), (1.42, 2.50, 2.20), .03, 2)); two("trim", tube([(1.10, 2.42, 2.05), (1.40, 2.48, 2.08)], .018, 6)); two("chrome", rbox((.10, .006, .31), (1.42, 2.397, 2.20), .003, 1))
    # chassis, tanks, axles, guards, mudflaps
    two("trim", rbox((.12, 6.1, .22), (.42, -.05, .80), .01, 1)); add("trim", rbox((2.3, 3.9, .05), (0, -1.1, .95), .01, 1)); add("trim", rbox((.30, .36, .32), (0, -1.55, .58), .06, 2)); add("trim", tube([(0, -1.5, .60), (0, 1.6, .74)], .06, 8)); add("interior", rbox((1.8, .05, .5), (0, .2, .72), .01, 1))
    two("metal", lathe([(.0005, -.44), (.25, -.44), (.27, -.42), (.27, .42), (.25, .44), (.0005, .44)], 24, "Y", at=(1.0, .28, .66))); two("trim", rbox((.60, .035, .58), (1.0, .04, .68), .01, 1)); two("trim", rbox((.60, .035, .58), (1.0, .52, .68), .01, 1))
    for y in (-1.12, -2.36, 2.30): add("trim", rbox((1.6, .16, .16), (0, y, .54), .04, 2))
    two("trim", rbox((.12, 1.5, .10), (.62, -1.74, .72), .03, 1))
    for y0, y1 in ((-2.98, -.42), (1.62, 2.98)): z = 1.20; two("trim", rbox((.42, y1 - y0, .035), (1.13, (y0 + y1) / 2, z), .012, 1)); two("trim", rbox((.030, y1 - y0, .16), (1.335, (y0 + y1) / 2, z - .065), .01, 1))
    two("rubber", rbox((.56, .018, .56), (1.03, B + .10, .60), .006, 1)); two("metal", rbox((.56, .022, .05), (1.03, B + .10, .86), .006, 1)); two("metal", rbox((.50, .020, .035), (1.03, B + .098, .345), .004, 1))
    # side armour: bolted panels, gun ports, vents, weld seams
    lean = math.atan2(.145, 1.15)
    for y0, y1 in ((-2.98, -1.66), (-1.60, -.28), (-.22, 1.06)):
        m = (y0 + y1) / 2; two("paint", rbox((.028, y1 - y0, .56), (W + .096, m, 1.63), .008, 1)); two("metal", bolts(rowp((W + .110, y0 + .05, 1.395), (W + .110, y1 - .05, 1.395), .21) + rowp((W + .110, y0 + .05, 1.865), (W + .110, y1 - .05, 1.865), .21), (1, 0, 0), .015, .010, 5))
        two("paint", rbox((.026, y1 - y0, .84), (W + .024, m, 2.51), .008, 1, rot=(-lean, "Y"))); two("metal", bolts(rowp((W + .083, y0 + .05, 2.14), (W + .083, y1 - .05, 2.14), .21) + rowp((W - .010, y0 + .05, 2.88), (W - .010, y1 - .05, 2.88), .21), (1, 0, .12), .015, .010, 5))
        two("trim", rbox((.05, .40, .13), (W + .03, m, 2.55), .02, 1, rot=(-lean, "Y"))); two("glass", rbox((.05, .30, .055), (W + .040, m, 2.55), .008, 1, rot=(-lean, "Y"))); two("metal", lathe([(.0005, .03), (.05, .03), (.07, .015), (.07, -.02)], 14, "X", at=(W + .03, m + .42, 2.36)))
    two("paint", weld((W + .088, B + .02, 1.97), (W + .088, 1.16, 1.97))); two("paint", weld((W - .055, B + .02, T - .195), (W - .055, 1.16, T - .195), .012))
    # roof: hatch, vents, cooler, aerials, stacks
    add("paint", rbox((.90, .90, .07), (0, -.6, T + .03), .02, 2)); add("metal", tube([(-.2, -.6, T + .07), (-.2, -.6, T + .12), (.2, -.6, T + .12), (.2, -.6, T + .07)], .014, 6)); two("trim", rbox((.36, .8, .16), (.62, -2.1, T + .06), .04, 2)); add("trim", rbox((.7, .5, .22), (0, .55, T + .08), .05, 2))
    two("trim", tube([(.95, -2.8, T - .05), (.95, -2.86, T + .4), (.95, -2.98, T + .8)], .007, 5)); two("metal", tube([(1.12, 1.19, 1.1), (1.12, 1.19, 3.15), (1.12, 1.12, 3.42), (1.12, 1.02, 3.52)], .062, 14)); two("trim", lathe([(.085, -.7), (.09, -.68), (.09, .68), (.085, .7)], 16, "Z", at=(1.12, 1.19, 2.2)))

    # ---- rear face ----
    y = B; add("paint", plate_(cham(-1.30, 1.30, 1.0, 1.22, .03), .035, .008, at=(0, y, 0))); two("paint", plate_([(1.03, 1.20), (1.30, 1.20), (1.30, 1.95), (1.175, 2.98), (1.03, 2.98)], .040, .010, at=(0, y, 0)))
    two("metal", bolts(rowp((1.165, y - .04, 1.28), (1.165, y - .04, 1.94), .165) + rowp((1.16, y - .04, 2.06), (1.10, y - .04, 2.90), .168), r=.017))
    for s in (-1, 1):   # doors: a proud plate with a pressed centre
        x0, x1 = (.012, 1.0) if s > 0 else (-1.0, -.012); m = (x0 + x1) / 2
        add("paint", plate_(cham(x0, x1, 1.235, 2.40, .02), .055, .010, at=(0, y, 0))); add("paint", plate_(cham(x0 + .11, x1 - .11, 1.33, 1.86, .06), .022, .008, at=(0, y - .054, 0))); add("metal", bolts(rowp((x0 + .055, y - .055, 1.29), (x1 - .055, y - .055, 1.29), .147) + rowp((x0 + .055, y - .055, 2.345), (x1 - .055, y - .055, 2.345), .147), r=.013, h=.009))
        add("trim", rbox((.46, .05, .20), (m, y - .068, 2.13), .02, 2)); add("glass", rbox((.36, .012, .105), (m, y - .094, 2.13), .008, 1)); add("metal", rbox((.50, .05, .014), (m, y - .088, 2.245), .004, 1))
        for z in (1.40, 1.88, 2.29): add("metal", lathe([(.0005, -.085), (.026, -.085), (.030, -.078), (.030, .078), (.026, .085), (.0005, .085)], 12, "Z", at=(s * 1.012, y - .075, z))); add("metal", rbox((.30, .016, .085), (s * .855, y - .064, z), .004, 1)); add("metal", bolts([(s * (.75 + .09 * i), y - .072, z) for i in range(3)], r=.015, h=.012))
        for xb in (.13, .30): add("metal", tube([(s * xb, y - .115, 1.20), (s * xb, y - .115, 2.43)], .019, 10)); [add("trim", rbox((.085, .06, .05), (s * xb, y - .095, z), .008, 1)) for z in (1.27, 1.62, 1.95, 2.36)]; [add("metal", rbox((.07, .07, .035), (s * xb, y - .095, z), .008, 1)) for z in (1.205, 2.425)]
        add("metal", rbox((.30, .024, .040), (s * .30, y - .150, 1.76), .008, 1, rot=(s * -.10, "Y"))); add("trim", rbox((.075, .05, .11), (s * .43, y - .140, 1.765), .010, 1))
    add("metal", rbox((.10, .05, .13), (0, y - .10, 1.79), .012, 2)); add("trim", rbox((.022, .02, .96), (0, y - .055, 1.81), .004, 1))
    # name panel, bolted on proud, with a rain strip above
    add("trim", rbox((2.02, .050, .50), (0, y - .035, 2.68), .012, 2)); add("metal", rbox((2.06, .10, .020), (0, y - .065, 2.945), .005, 1)); add("metal", bolts([(x, y - .060, z) for x in (-.975, .975) for z in (2.48, 2.68, 2.88)], r=.013)); h, w = .41, 1.88
    b.add("name_panel", "name", np.array([[-w / 2, y - .062, 2.68 - h / 2], [w / 2, y - .062, 2.68 - h / 2], [w / 2, y - .062, 2.68 + h / 2], [-w / 2, y - .062, 2.68 + h / 2]]), [[0, 1, 2, 3]], np.tile([0, -1.0, 0], (4, 1)), np.array([[0, 0], [1, 0], [1, 1], [0, 1]], float))
    # ten lamps in an armoured hood
    z = 3.085; add("trim", rbox((2.36, .10, .185), (0, y - .02, z), .02, 2)); add("paint", rbox((2.44, .17, .022), (0, y - .06, z + .105), .006, 1, rot=(.12, "X"))); add("paint", rbox((2.40, .13, .018), (0, y - .05, z - .102), .005, 1)); two("paint", rbox((.022, .13, .20), (1.19, y - .05, z), .005, 1))
    out = lambda vf: (vf[0], vf[1]) if np.cross(vf[0][vf[1][0][1]] - vf[0][vf[1][0][0]], vf[0][vf[1][0][2]] - vf[0][vf[1][0][0]])[1] < 0 else (vf[0], [q[::-1] for q in vf[1]])
    for i in range(10):
        x = (i - 4.5) * .2285; add("lamp_housing", out(lathe([(.0005, .022), (.045, .02), (.060, .004), (.074, -.012)], 20, "Y", at=(x, y - .075, z)))); add("metal", out(lathe([(.074, -.004), (.077, -.014), (.084, -.014), (.086, .004)][::-1], 20, "Y", at=(x, y - .068, z))))
        v, f = out(lathe([(.0004, -.021)] + [(.073 * math.cos(a), -.004 - .017 * math.sin(a)) for a in np.linspace(1.4, .3, 5)] + [(.073, -.004)], 20, "Y", at=(x, y - .070, z))); b.pivot[f"lamp_{i}"] = (x, y - .075, z); b.add(f"lamp_{i}", "lamp_red", v, f)
    # bumper: folded beam, step, tow eyes, low lamps, plate, underride bar
    add("metal", prism([[(-1.30, .60), (1.30, .60), (1.30, .86), (1.24, .93), (-1.24, .93), (-1.30, .86)]] * 2, [y - .20, y + .04], .014)); add("trim", rbox((1.5, .20, .02), (0, y - .10, .938), .004, 1)); two("trim", rbox((.36, .03, .17), (1.03, y - .195, .765), .012, 1)); two("lamp_red", rbox((.13, .02, .11), (.955, y - .212, .765), .012, 2)); two("clear", rbox((.13, .02, .11), (1.11, y - .212, .765), .012, 2)); two("metal", bolts([(x, y - .20, zz) for x in (.42, .62, 1.222) for zz in (.66, .82)], r=.020, h=.014))
    v, f = lathe([(.055 + .018 * math.cos(a), .018 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 9)[:-1]], 16, "X", at=(.52, y - .245, .70), closed=True); two("metal", (v, f)); two("metal", rbox((.10, .03, .12), (.52, y - .205, .72), .01, 1)); add("metal", tube([(-1.22, y - .02, .43), (1.22, y - .02, .43)], .055, 12)); two("metal", rbox((.09, .10, .26), (.72, y + .02, .54), .01, 1)); two("metal", tube([(.72, y + .05, .44), (.72, y + .55, .78)], .03, 6))
    add_plate(b, y - .212, .765, .52, .115)
    for tag, y0, W2 in (("f", 2.30, .32), ("r", -1.12, .52), ("r", -2.36, .52)):
        for s, sd in (("l", -1), ("r", 1)): wheel_t(b, f"wheel_{tag}{s}" + ("2" if y0 < -2 else ""), np.array([sd * (1.30 - W2 / 2), y0, .54]), .54, W2, sd)
    return b

def wheel_t(b, node, at, R, W, sd, seg=44):
    """Commercial wheel: deep dished steel rim, block tread; the rear ones are twins."""
    h = W / 2; r0 = .30; b.pivot[node] = at; P = []; w = .25 if W > .4 else W
    def tyre(c, w):
        q = w / 2; p = [(r0, -q * .8), (r0 + .06, -q * .97), (R - .07, -q), (R - .012, -q * .90), (R, -q * .80), (R, -q * .42), (R - .014, -q * .38), (R - .014, -q * .28), (R, -q * .24)]; return lathe([(r, x + c) for r, x in p + [(r, -x) for r, x in p[::-1]]], seg)
    cs = (h - .125, -h + .125) if W > .4 else (0,); P += [("rubber", tyre(k, w)) for k in cs]; o = h - w * .1; d = .13 if W > .4 else .03
    P.append(("metal", lathe([(r0 - .004, o - .03), (r0 + .008, o - .01), (r0 + .008, o), (r0 - .004, o + .002), (r0 - .014, o - .02), (r0 - .030, o - .05), (r0 - .045, o - d), (.215, o - d - .02), (.205, o - d - .01), (.12, o - d + .02), (.11, o - d + .075), (.09, o - d + .085), (.0005, o - d + .088)], 36)))
    P.append(("metal", merge(*[bolt((o - d + .008, .165 * math.cos(a), .165 * math.sin(a)), (1, 0, 0), .016, .032, 6) for a in np.arange(10) * math.pi / 5]))); P.append(("trim", merge(*[lathe([(.026, .004), (.0005, .004)], 10, at=(o - d - .012, .243 * math.cos(a), .243 * math.sin(a))) for a in np.arange(8) * math.pi / 4 + .2]))); P.append(("trim", lathe([(r0 + .01, -h + .06), (.05, -h + .06)], 24)))
    bl = []
    for c in cs:
        for i in range(30): v, f = rbox((.05, .062, .014), (c + (w * .455 if i % 2 else -w * .455), 0, R - .004), 0); bl.append((turn(v, 2 * math.pi * i / 30), f))
    P.append(("rubber", merge(*bl)))
    for role, (v, f) in P: v, f = (v, f) if sd > 0 else flip((v, f)); b.add(node, role, v + at, f)
