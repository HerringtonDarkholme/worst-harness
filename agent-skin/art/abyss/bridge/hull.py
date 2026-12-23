# Arches, vault, side walls, sill, window frames, overhead panel, deck. Everything hangs on ARCH in kit.py: that line is the clear inner edge of each arch.
from kit import *

# ---------------------------------------------------------------- materials: painted hull plate, its worn edges, a darker recess
def paint(name, color, metal, rough, bump, scale, wear=0.0, coat=.15):
    """kit.mat plus a slow drift in colour; wear (0..1) lets bare steel through in broken patches."""
    m = mat(name, color, metal, rough, bump, scale, coat=coat, var=.10); n = m.node_tree.nodes; l = m.node_tree.links; p = n["Principled BSDF"]
    t = next(x for x in n if x.type == "TEX_COORD"); a = n.new("ShaderNodeTexNoise"); a.inputs["Scale"].default_value = 1.7; a.inputs["Detail"].default_value = 7; a.inputs["Roughness"].default_value = .62; l.new(t.outputs["Object"], a.inputs["Vector"])
    r = n.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].position = .32; r.color_ramp.elements[1].position = .70
    r.color_ramp.elements[0].color = (*[c*.62 for c in color], 1); r.color_ramp.elements[1].color = (*[min(1, c*1.38) for c in color], 1); l.new(a.outputs["Fac"], r.inputs[0]); out = r.outputs[0]
    if wear:
        b = n.new("ShaderNodeTexNoise"); b.inputs["Scale"].default_value = 7; b.inputs["Detail"].default_value = 6; l.new(t.outputs["Object"], b.inputs["Vector"])
        k = n.new("ShaderNodeMapRange"); k.inputs["From Min"].default_value = .60-.2*wear; k.inputs["From Max"].default_value = .86-.2*wear; l.new(b.outputs["Fac"], k.inputs["Value"])
        x = n.new("ShaderNodeMix"); x.data_type = "RGBA"; x.inputs[7].default_value = (.20, .26, .30, 1); l.new(k.outputs[0], x.inputs[0]); l.new(out, x.inputs[6]); out = x.outputs[2]
    l.new(out, p.inputs["Base Color"]); return m
HU = paint("hull", (.060, .084, .100), .40, .38, .16, 380); HE = paint("hull_edge", (.085, .115, .135), .60, .34, .16, 300, wear=.55)
PA = paint("hull_panel", (.095, .128, .150), .35, .40, .14, 460); PE = paint("panel_edge", (.13, .17, .195), .55, .35, .14, 300, wear=.6)
CO = paint("coffer", (.030, .042, .052), .45, .46, .20, 300); LAMP = emit("lamp_panel", (1, .20, .014), .55); GLOW = emit("lamp_core", (1, .36, .07), 3.2)

# ---------------------------------------------------------------- mesh helpers
def fil(pts, seg=2):
    """Closed section: (a, b, radius) corners become arcs. Returns the points and, per side, whether it lies on an arc."""
    out = []; arc = []; n = len(pts)
    for i in range(n):
        p = V((*pts[i][:2], 0)); r = pts[i][2] if len(pts[i]) > 2 else 0; a = V((*pts[i-1][:2], 0))-p; b = V((*pts[(i+1) % n][:2], 0))-p
        if not r: out.append((p.x, p.y)); arc.append(False); continue
        h = a.angle(b)/2; d = min(r/math.tan(h), a.length*.48, b.length*.48); r = d*math.tan(h); c = p+(a.normalized()+b.normalized()).normalized()*(r/math.sin(h)); u = p+a.normalized()*d-c; w = p+b.normalized()*d-c; g = u.angle(w)
        for j in range(seg+1): q = c+(u*math.sin(g*(1-j/seg))+w*math.sin(g*j/seg))/math.sin(g); out.append((q.x, q.y)); arc.append(j < seg)
    return out, arc
def finish(name, bm, mats, sharp=50):
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for m in mats: me.materials.append(m)
    for p in me.polygons: p.use_smooth = True
    me.set_sharp_from_angle(angle=rad(sharp)); o = bpy.data.objects.new(name, me); col.objects.link(o); w = o.modifiers.new("w", "WEIGHTED_NORMAL"); w.keep_sharp = True; return o
def grid(name, rings, mats, arc=None, wrap=False, caps=True, sharp=50):
    """Rings of points, each a closed section; wrap joins the last ring to the first."""
    bm = bmesh.new(); vs = [[bm.verts.new(p) for p in r] for r in rings]; n = len(rings[0])
    for a, b in list(zip(vs, vs[1:]))+([(vs[-1], vs[0])] if wrap else []):
        for i in range(n): f = bm.faces.new((a[i], a[(i+1) % n], b[(i+1) % n], b[i])); f.material_index = 1 if arc and arc[i] and len(mats) > 1 else 0
    if caps and not wrap: bm.faces.new(vs[0][::-1]); bm.faces.new(vs[-1])
    return finish(name, bm, mats, sharp)
def even(P, n, wrap=False):
    """Resample a polyline to n equal steps."""
    P = P+[P[0]] if wrap else P; L = [0]
    for a, b in zip(P, P[1:]): L.append(L[-1]+(b-a).length)
    out = []; j = 0
    for i in range(n if wrap else n+1):
        d = L[-1]*i/n
        while j < len(L)-2 and L[j+1] < d: j += 1
        out.append(P[j].lerp(P[j+1], (d-L[j])/max(1e-9, L[j+1]-L[j])))
    return out
def outward(t, p): s = t.cross(V((0, 1, 0))).normalized(); return s if s.dot(p-V((0, p.y, 1.3))) > 0 else -s
def sweep(name, P, prof, mats, wrap=False, seg=2, caps=True):
    """Section (a, b): a = away from the opening, b = towards the pilot. P lies in one plane y = const."""
    pr, arc = fil(prof, seg); n = len(P); rings = []
    for i, p in enumerate(P):
        t = ((P[(i+1) % n]-P[i-1]) if wrap else (P[min(n-1, i+1)]-P[max(0, i-1)])).normalized(); s = outward(t, p); rings.append([p+s*a+V((0, -b, 0)) for a, b in pr])
    return grid(name, rings, mats, arc, wrap, caps)
def tube(name, pts, r, m, res=3, step=5):
    cu = bpy.data.curves.new(name, "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = r; cu.bevel_resolution = res; cu.resolution_u = step; sp = cu.splines.new("BEZIER"); sp.bezier_points.add(len(pts)-1)
    for bp, p in zip(sp.bezier_points, pts): bp.co = p; bp.handle_left_type = bp.handle_right_type = "AUTO"
    me = bpy.data.meshes.new_from_object(bpy.data.objects.new("t", cu)); o = bpy.data.objects.new(name, me); me.materials.clear(); me.materials.append(m); col.objects.link(o)
    for p in me.polygons: p.use_smooth = True
    return o
def turned(name, prof, mats, n=20): # a turned part about local Z; prof: (radius, height), closed at the end
    bm = bmesh.new(); prev = None
    for r, z in prof:
        ring = [bm.verts.new((r*math.cos(i*2*math.pi/n), r*math.sin(i*2*math.pi/n), z)) for i in range(n)]
        if prev: [bm.faces.new((prev[i], prev[(i+1) % n], ring[(i+1) % n], ring[i])) for i in range(n)]
        prev = ring
    bm.faces.new(prev); return finish(name, bm, mats, 40)

# one shared bolt: socket cap on a washer
_b = turned("bolt", ((1.45, 0), (1.45, .22), (1, .24), (1, .85), (.82, 1.0), (.5, 1.0), (.44, .55)), [TI], 10); BOLT = _b.data; bpy.data.objects.remove(_b)
def bolt(p, n, r=.008): o = bpy.data.objects.new("bolt", BOLT); o.location = p; o.rotation_euler = n.to_track_quat("Z", "Y").to_euler(); o.scale = (r, r, r); col.objects.link(o); return o

# ---------------------------------------------------------------- the arches
def rib(k, q0=0, q1=1, n=64, foot=True):
    y, hw, top = ARCH[k]; P = [arch(y, hw, top, q0+(q1-q0)*i/160) for i in range(161)]
    return even([V((P[0].x, y, 0))]+P+[V((P[-1].x, y, 0))] if foot else P, n)
def at(P, i): t = (P[i+1]-P[i-1]).normalized(); return P[i], t, outward(t, P[i])
# sections: a grows into the hull, b towards the pilot
CORE = [(.028, -.085, .006), (.028, .085, .006), (.040, .092, .006), (.062, .165, .022), (.098, .188, .022), (.165, .188, .012), (.185, .235, .012), (.215, .235, .006), (.26, .19), (.26, -.19), (.215, -.235, .006), (.185, -.235, .012), (.165, -.188, .012), (.098, -.188, .022), (.062, -.165, .022), (.040, -.092, .006)]
NOSE = [(0, -.055, .010), (0, .055, .010), (.014, .072, .006), (.040, .072), (.040, -.072), (.014, -.072, .006)]
SIZE = (.80, .85, .85)
def fit(prof, f): return [(a*f, b*f, *(r*f for r in e)) for a, b, *e in prof]
def grow(prof, d): return [(a-d if a < .2 else a, b+(d if b > 0 else -d)*(a < .2), *r) for a, b, *r in prof] # the same section, d thicker towards the room
def collar(k, q, f, w=.085): # a flanged splice: two thick lips with a dark gap between, bolted through
    P = rib(k, foot=False); dq = w/sum((a-b).length for a, b in zip(P, P[1:]))
    for s in (-1, 1):
        a, b = sorted((q+s*dq*.06, q+s*dq)); P = rib(k, a, b, 4, False); sweep("splice", P, fit(grow(CORE, .009), f), [PA, PE]); p, t, o = at(P, 2)
        for x, z, nx, nz in ((.125, .201, 0, 1), (.036, .128, -.93, .33)): bolt(p+o*x*f+V((0, -z*f, 0)), (o*nx+V((0, -nz, 0))).normalized(), .0088*f)
for k, joints in ((0, (.27, .73)), (1, (.235, .765)), (2, (.118, .325, .655, .882))):
    P = rib(k); f = SIZE[k]; sweep("arch", P, fit(CORE, f), [HU, HE], seg=3); sweep("arch_nose", P, fit(NOSE, f), [DK, TI])
    for b in (-1, 1): sweep("arch_gap", P, fit([(.024, b*.078), (.024, b*.0865), (.034, b*.0865), (.034, b*.078)], f), [RB], seg=1)
    for q in joints: collar(k, q, f)

# ---------------------------------------------------------------- the front window: one closed moulded frame, arch and sill in a single sweep
Y3, H3, T3 = ARCH[3]; R3 = .40
def front(n=150):
    A = [arch(Y3, H3, T3, i/400) for i in range(401)]; A = [p for p in A if p.z > SILL+R3]; x0 = A[-1].x
    c = [V((x0-R3+R3*math.cos(t), Y3, SILL+R3-R3*math.sin(t))) for t in [math.pi/2*i/12 for i in range(13)]]
    return even(A+c+[V((-p.x, p.y, p.z)) for p in reversed(c)], n, True)
F = front(); n = len(F)
sweep("window_gasket", F, [(-.014, -.050, .008), (-.014, -.012, .010), (.05, -.006), (.05, -.05)], [RB], True)
sweep("window_bezel", F, [(.002, -.02, .003), (.002, .022, .006), (.012, .034, .006), (.05, .034, .003), (.05, -.02)], [TI, TI], True)
FRAME = [(.040, -.05), (.040, .060, .004), (.047, .066, .006), (.078, .185, .010), (.100, .190, .008), (.108, .200, .006), (.118, .265, .022), (.135, .290, .018), (.175, .290, .016), (.200, .250, .012), (.27, .240, .008), (.29, .21, .008), (.29, -.05)]
sweep("window_frame", F, FRAME, [HU, HE], True, seg=3)
low = [p for p in F if p.z < .95]; j = max(range(len(low)-1), key=lambda i: (low[i+1]-low[i]).length); low = low[j+1:]+low[:j+1] if (low[j+1]-low[j]).length > .5 else low
sweep("bulkhead", low, [(.24, .10), (.24, .15), (.80, .15), (.80, .10)], [CO], seg=1)
sweep("frame_gap", F, [(.082, .186), (.082, .1925), (.097, .1925), (.097, .186)], [RB], True, seg=1)
sweep("frame_bead", F, [(.148, .285), (.148, .296, .003), (.162, .296, .003), (.162, .285)], [HE], True)
for i in range(0, n, 3): t = (F[(i+1) % n]-F[i-1]).normalized(); bolt(F[i]+outward(t, F[i])*.031+V((0, -.034, 0)), V((0, -1, 0)), .0052)
def frame_joint(q, w=.10):
    P = rib(3, q-w/16, q+w/16, 6, False)
    for a, b, d in ((0, 3, 0), (3, 6, .04)):
        g = [P[a].lerp(P[b], d+j/3*(.96)) for j in range(4)]; sweep("splice", g, grow([(.052, .066, .006), (.080, .184, .010), (.104, .198, .008), (.118, .265, .022), (.135, .290, .018), (.175, .290, .016), (.200, .250, .012), (.21, .18), (.10, .06)], .011), [PA, PE])
        p, t, o = at(g, 1); [bolt(p+o*x+V((0, -z, 0)), (o*nx+V((0, -nz, 0))).normalized(), .009) for x, z, nx, nz in ((.155, .300, 0, 1), (.048, .125, -.965, .26), (.100, .235, -.98, .2))]
for q in (.10, .315, .69, .90): frame_joint(q)

# ---------------------------------------------------------------- the skin between the arches: everything is laid out in (u, q) on this surface
SK = [(y, hw+.205*f, top+.205*f) for (y, hw, top), f in zip(ARCH, (*SIZE, 1.1))]; SK[3] = (Y3-.20, SK[3][1], SK[3][2])
def surf(k, u, q):
    """Point on the bay between arch k and k+1. q below 0 (or above 1) runs straight down to the deck."""
    e = -q if q < 0 else (q-1 if q > 1 else 0); qq = min(1, max(0, q)); p = arch(*SK[k], qq).lerp(arch(*SK[k+1], qq), u); return p-V((0, 0, e*10))
def nrm(k, u, q):
    p = surf(k, u, q); n = (surf(k, u+.01, q)-surf(k, u-.01, q)).cross(surf(k, u, q+.002)-surf(k, u, q-.002)).normalized(); return n if n.dot(V((0, p.y, 1.2))-p) > 0 else -n
def outline(k, box_, inset, h, r, rows, cs=4):
    """Rounded rectangle in (u, q), shrunk by inset, lifted by h towards the room, as rows of (left, right) points."""
    u0, u1, q0, q1 = box_; um, qm = (u0+u1)/2, (q0+q1)/2; lu = (surf(k, u1, qm)-surf(k, u0, qm)).length/(u1-u0); pts = [surf(k, um, q0+(q1-q0)*i/12) for i in range(13)]; lq = sum((a-b).length for a, b in zip(pts, pts[1:]))/(q1-q0)
    w = (u1-u0)*lu/2-inset; g = (q1-q0)*lq/2-inset; r = min(r, w*.98, g*.98); R = []
    for i in range(cs+1): t = math.pi/2*i/cs; R.append((-g+r-r*math.cos(t), w-r+r*math.sin(t)))
    R = R+[(-g+r+(2*g-2*r)*i/(rows+1), w) for i in range(1, rows+1)]+[(-a, b) for a, b in reversed(R)]
    return [[surf(k, um+s*x/lu, qm+v/lq)+nrm(k, um+s*x/lu, qm+v/lq)*h for s in (-1, 1)] for v, x in R]
def press(name, rowsets, mats, cap=True, sharp=40):
    """A pressed part from outlines (rows of left/right points), outside in; each comes with its material; the last may be closed."""
    bm = bmesh.new(); prev = None
    for O, mi in rowsets:
        L = [[bm.verts.new(p) for p in e] for e in O]; loop = [e[0] for e in L]+[e[1] for e in reversed(L)]; m = len(loop)
        if prev:
            for i in range(m): bm.faces.new((prev[i], prev[(i+1) % m], loop[(i+1) % m], loop[i])).material_index = mi
        prev = loop
    if cap:
        for a, b in zip(L, L[1:]): bm.faces.new((a[0], a[1], b[1], b[0])).material_index = rowsets[-1][1]
    return finish(name, bm, mats, sharp)
def tray(name, k, box_, levels, mats, cap=True, rows=5): return press(name, [(outline(k, box_, i, h, r, rows), m) for i, h, r, m in levels], mats, cap)
PLATE = lambda t, r, base=-.03: [(0, base, r, 0), (0, t-.007, r, 0), (.004, t-.0015, r, 1), (.009, t, r, 1), (.012, t, r, 0)] # a plain plate with a fat chamfer
FIELD = lambda t, r, w=.045, d=.012, base=-.03: PLATE(t, r, base)[:4]+[(w, t, r*.8, 0), (w+.004, t-.001, r*.8, 1), (w+.014, t-d, r*.7, 0), (w+.018, t-d, r*.7, 0)] # with a sunken field
def plate(k, b, t=.022, r=.035, m=(PA, PE), rows=5): return tray("panel", k, b, PLATE(t, r), m, rows=rows)
def pressed(k, b, t=.022, r=.035, m=(PA, PE), w=.045, d=.012): return tray("panel", k, b, FIELD(t, r, w, d), m)
def corners(k, b, h, inset=.024, r=.0065):
    O = outline(k, b, inset, h, .001, 1); [bolt(p, nrm(k, (b[0]+b[1])/2, (b[2]+b[3])/2), r) for e in (O[0], O[-1]) for p in e]
def bar(name, k, q, prof, mats, u0=0, u1=1, seg=2): # a member that runs along the nave; prof: (across, towards the room)
    pr, arc = fil(prof, seg); rings = []
    for i in range(5):
        u = u0+(u1-u0)*i/4; p = surf(k, u, q); n = nrm(k, u, q); t = (surf(k, u+.01, q)-p).normalized(); s = n.cross(t).normalized(); rings.append([p+s*a+n*b for a, b in pr])
    return grid(name, rings, mats, arc)

WQ = (.052, .335) # side window, foot to head
def rng(a, b, m): return (1-b, 1-a) if m else (a, b)
for k in range(3):
    # backing: one dark skin over the vault, one below each side window; the parts stand on it
    tray("vault", k, (0, 1, WQ[1]-.004, 1-WQ[1]+.004), [(0, -.09, .001, 0), (0, -.03, .001, 0)], [CO], rows=30)
    for m in (0, 1):
        tray("wall", k, (0, 1, *rng(-.036, WQ[0]+.004, m)), [(0, -.09, .001, 0), (0, -.03, .001, 0)], [CO], rows=4)
        # side window: square outside so it closes against the skin, then a moulded ring, steel bezel and gasket
        w = (.02, 1.13 if k == 2 else .98, *rng(*WQ, m)) # the last one runs on behind the front frame, so the sea shows right up to it
        tray("side_frame", k, w, [(-.02, -.09, .001, 0), (-.02, .0, .001, 0), (.045, .004, .10, 0), (.052, .030, .10, 0), (.058, .036, .10, 1), (.066, .038, .10, 1), (.088, .036, .095, 0), (.094, .032, .095, 1), (.104, -.012, .09, 0), (.108, -.10, .09, 0)], [HU, HE], cap=False, rows=16)
        tray("side_bezel", k, w, [(.098, -.02, .09, 0), (.098, -.002, .09, 0), (.101, .001, .09, 0), (.118, .001, .085, 0), (.120, -.002, .085, 0), (.120, -.03, .085, 0)], [TI], cap=False, rows=16)
        tray("side_gasket", k, w, [(.110, -.02, .085, 0), (.110, -.012, .085, 0), (.128, -.018, .08, 0), (.130, -.05, .08, 0)], [RB], cap=False, rows=16)
    # stringers from arch to arch, and the spine
    for q in (.350, .650): bar("stringer", k, q, [(-.045, -.03), (-.040, .030, .010), (-.024, .056, .012), (.024, .056, .012), (.040, .030, .010), (.045, -.03)], [HU, HE])
    for q in (.196, .804): bar("mullion", k, q, [(-.026, -.050), (-.026, -.004, .006), (-.012, .014, .006), (.012, .014, .006), (.026, -.004, .006), (.026, -.050)], [HU, HE], .06, 1.28 if k == 2 else .94)
    bar("spine", k, .5, [(-.19, -.03), (-.18, .025, .012), (-.13, .040, .010), (-.115, .085, .016), (-.075, .105, .016), (.075, .105, .016), (.115, .085, .016), (.13, .040, .010), (.18, .025, .012), (.19, -.03)], [HU, HE], seg=3)
    bar("spine_plate", k, .5, [(-.052, .09), (-.052, .114, .005), (.052, .114, .005), (.052, .09)], [DK, TI], .2, .8)

# coffers with small amber panels, beside the spine; left and right carry different fittings
def coffer(k, b, cells):
    tray("coffer", k, b, [(0, -.03, .05, 0), (0, .040, .05, 0), (.005, .047, .05, 1), (.011, .049, .05, 1), (.030, .049, .04, 0), (.035, .046, .04, 1), (.060, -.012, .03, 0), (.063, -.012, .03, 0)], [PA, PE])
    u0, u1, q0, q1 = b
    for c0, c1, lit in cells:
        c = (u0+(u1-u0)*c0, u0+(u1-u0)*c1, q0+(q1-q0)*.24, q0+(q1-q0)*.76); tray("lamp_rim", k, c, [(0, -.02, .02, 0), (0, .004, .02, 0), (.004, .007, .02, 0), (.012, .007, .015, 0), (.014, .0, .015, 0)], [TI], cap=False, rows=1)
        tray("glow" if lit else "glow_off", k, c, [(.013, .001, .015, 0), (.015, .0015, .015, 0)], [LAMP if lit else BK], rows=1)
for k in range(3):
    coffer(k, (.20, .80, .376, .462), ((.14, .30, 1), (.34, .50, k != 1), (.54, .70, 1), (.74, .88, 0)))
    coffer(k, (.20, .80, .538, .624), ((.12, .24, 1), (.28, .40, 0), (.44, .56, 1), (.60, .72, 1), (.76, .88, 0)))
    # lower wall
    b = (.17, .83, -.030, .040); pressed(k, b, .026, .045); corners(k, b, .026)
    plate(k, (.17, .48, .960, 1.030), .026, .04); b = (.51, .83, .960, 1.030); pressed(k, b, .034, .04); corners(k, b, .034)
# cable runs and a duct on the vault, straight through the arches
def run(q, r, h, m, s): return tube("run", [surf(k, u, q)+nrm(k, u, q)*h for k, u in ((0, .02), (0, .5), (1, .02), (1, .5), (2, .02), (2, .5), (2, .97))], r, m, s)
for i, (r, m) in enumerate(((.013, RB), (.010, CE), (.010, RB), (.016, DK))): run(.3680+i*.0035, r, .030, m, 2)
run(.6315, .026, .040, HU, 3)
for k in range(3):
    for u in (.3, .72): bar("clip", k, .3732, [(-.062, -.02), (-.058, .052, .008), (.058, .052, .008), (.062, -.02)], [TI], u-.012, u+.012); bar("clip", k, .6315, [(-.04, -.02), (-.036, .074, .02), (.036, .074, .02), (.04, -.02)], [TI], u+.05, u+.075)

# ---------------------------------------------------------------- the ledge under the front window, a duct along each wall, the deck
def rail(name, pts, prof, mats, seg=2): # level member; prof: (towards the room, height)
    pr, arc = fil(prof, seg); rings = []
    for i, p in enumerate(pts): t = (pts[min(len(pts)-1, i+1)]-pts[max(0, i-1)]).normalized(); s = V((0, 0, 1)).cross(t).normalized(); rings.append([p+s*a+V((0, 0, b)) for a, b in pr])
    return grid(name, rings, mats, arc)
X = H3+.1
rail("ledge", [V((x, Y3-.30, 0)) for x in (X, X*.5, 0, -X*.5, -X)], [(-.1, 0), (-.1, .20), (.02, .20, .01), (.03, .185, .008), (.30, .175, .025), (.335, .145, .02), (.335, .10, .012), (.29, .06, .01), (.29, 0)], [HU, HE], 3)
for x0, x1 in ((-2.5, -.95), (-.9, .55), (.6, 1.6), (1.65, 2.5)): rail("ledge_top", [V((x, Y3-.30, 0)) for x in (x1, x0)], [(.05, .17), (.05, .192, .005), (.27, .184, .005), (.27, .17)], [PA, PE])
for s in (-1, 1):
    pts = [V((s*(hw+.10), y, 0)) for y, hw, _ in ARCH[:3]]+[V((s*(H3+.1), Y3-.25, 0))]
    rail("wall_duct", pts if s < 0 else pts[::-1], [(-.2, 0), (-.2, .17), (.07, .17, .02), (.11, .13, .02), (.11, 0)][::1], [HU, HE])
o = obj("deck", box(7.4, 5.2, .05), DE); o.location = (0, 2.4, -.03)
for i in range(7): o = obj("seam", box(6.4, .012, .006), RB); o.location = (0, 1.5+i*.44, -.003)

# ---------------------------------------------------------------- the overhead instrument panel: hangs from the spine, its face tipped down to the pilot
OW, OH = 1.50, .36; _t, _b = V((0, 1.985, 2.275)), V((0, 2.30, 2.105)); _u = (_t-_b).normalized(); _n = V((1, 0, 0)).cross(_u).normalized(); OM = Matrix((V((1, 0, 0)), _u, _n)).transposed().to_4x4(); OM.translation = (_t+_b)/2
def flat(cx, cy, w, h, inset, z, r, rows=0, cs=4, M=None): # an outline in the plane of a panel, for press()
    w = w/2-inset; h = h/2-inset; r = min(r, w*.98, h*.98); R = [(-h+r-r*math.cos(t), w-r+r*math.sin(t)) for t in [math.pi/2*i/cs for i in range(cs+1)]]; R = R+[(-a, b) for a, b in reversed(R)]; return [[(M or OM)@V((cx+s*x, cy+v, z)) for s in (-1, 1)] for v, x in R]
def part(name, cx, cy, w, h, levels, mats, cap=True, M=None): return press(name, [(flat(cx, cy, w, h, i, z, r, M=M), m) for i, z, r, m in levels], mats, cap)
def stud(cx, cy, z=0, r=.0055, M=None): M = M or OM; return bolt(M@V((cx, cy, z)), (M.to_3x3()@V((0, 0, 1))), r)
def turned_at(name, prof, mats, cx, cy, z=0, n=20, M=None): o = turned(name, prof, mats, n); o.matrix_world = (M or OM)@Matrix.Translation((cx, cy, z)); return o
part("overhead", 0, 0, OW, OH, [(.05, -.80, .06, 0), (.0, -.10, .07, 0), (0, -.012, .07, 0), (.006, -.003, .07, 1), (.014, .0, .07, 1), (.026, .0, .06, 0), (.029, -.003, .06, 1), (.034, -.012, .055, 0), (.040, -.012, .055, 0)], [HU, HE])
for cx, w, rows in ((-.565, .29, (-.056, 0, .056)), (.625, .17, (-.030, .030))): # amber light panels, deep in their housings: a wide one to port, a small one to starboard
    part("overhead_light", cx, 0, w, .25, [(0, -.02, .035, 0), (0, .052, .035, 0), (.005, .058, .035, 1), (.010, .060, .035, 1), (.024, .060, .028, 0), (.027, .057, .028, 1), (.044, -.008, .02, 0), (.047, -.008, .02, 0)], [PA, PE])
    for y in rows: part("glow", cx, y, w-.105, .034, [(0, -.012, .008, 0), (0, .000, .008, 0), (.002, .001, .008, 0)], [LAMP]); part("glow_core", cx, y, w-.125, .006, [(0, .0, .003, 0), (0, .0025, .003, 0), (.001, .003, .003, 0)], [GLOW])
    [part("light_bar", cx+x, 0, .007, .165, [(0, -.01, .002, 0), (0, .018, .002, 0), (.0015, .020, .002, 0)], [DK]) for x in ((-.044, 0, .044) if w > .2 else (0,))]
    [stud(cx+sx*(w/2-.013), sy*.112, .060, .005) for sx in (-1, 1) for sy in (-1, 1)]
part("overhead_plate", -.085, -.055, .64, .105, [(0, -.02, .02, 0), (0, .002, .02, 0), (.003, .006, .02, 1), (.007, .007, .02, 1), (.010, .007, .02, 0)], [PA, PE]); [stud(-.085+sx*.307, -.055+sy*.040, .007, .0045) for sx in (-1, 1) for sy in (-1, 1)]
turned_at("vent_round", ((.078, -.02), (.078, .004), (.074, .010), (.066, .010), (.062, .003), (.056, .003), (.053, .008), (.047, .008), (.044, .002), (.038, .002), (.035, .007), (.029, .007), (.026, .002), (.020, .002), (.017, .009), (.008, .011)), [HU], .385, -.045, 0, 32); [stud(.385+.070*math.cos(a), -.045+.070*math.sin(a), .010, .004) for a in (.5, 2.6, 4.7)]
def lens(name, color, power): # a domed lens that glows from its middle
    m = mat(name, [c*.25 for c in color], 0, .12, coat=1, var=.03); n = m.node_tree.nodes; l = m.node_tree.links; p = n["Principled BSDF"]; p.inputs["Emission Color"].default_value = (*color, 1); t = next(x for x in n if x.type == "TEX_COORD")
    mp = n.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (44, 44, 0); g = n.new("ShaderNodeTexGradient"); g.gradient_type = "SPHERICAL"; k = n.new("ShaderNodeMapRange"); k.inputs["To Min"].default_value = power*.12; k.inputs["To Max"].default_value = power
    l.new(t.outputs["Object"], mp.inputs[0]); l.new(mp.outputs[0], g.inputs[0]); l.new(g.outputs[1], k.inputs["Value"]); l.new(k.outputs[0], p.inputs["Emission Strength"]); return m
LENS = lens("lens", (.05, .62, .85), .22)
for i in range(8): # the eight indicator lenses: separate objects, origin at the resting place, local +Z out
    x = -.085+(i-3.5)*.070; turned_at("lamp_bezel", ((.0300, 0), (.0300, .009), (.0285, .012), (.0240, .012), (.0225, .004), (.0225, .0)), [TI], x, -.055, .006, 24)
    turned_at(f"lamp_{i+1}", ((.0225, 0), (.0225, .003), (.020, .0065), (.014, .009), (.006, .010)), [LENS], x, -.055, .007, 24)
part("overhead_strip", -.10, .075, .54, .085, [(0, -.02, .012, 0), (0, .000, .012, 0), (.004, .004, .012, 1), (.007, .004, .012, 0)], [HU, HE])
for i in range(5): turned_at("dark_lens", ((.017, 0), (.017, .006), (.0145, .008), (.012, .004), (.006, .007)), [BK], -.33+i*.042, .075, .004, 16)
for i in range(5): part("vent", .045, .048+i*.0135, .20, .008, [(0, -.004, .003, 0), (0, .006, .003, 0), (.002, .009, .003, 0)], [DK])
for i, x in enumerate((.245, .31, .375)): turned_at("connector", ((.026, 0), (.026, .006), (.021, .008), (.021, .026), (.017, .029), (.017, .045), (.012, .050)), [TI], x, .085, -.012, 16)

# ---------------------------------------------------------------- cove lights: on the bow side of each arch, out of the pilot's sight, washing the bay beyond with sea light
COVE = emit("cove", (.05, .42, 1), 30)
for k, f in enumerate(SIZE):
    for a, b in ((.34, .46), (.54, .66)) if k == 2 else ((.09, .46), (.54, .91)): sweep("cove", rib(k, a, b, 14, False), fit([(.110, -.189), (.110, -.196), (.150, -.196), (.150, -.189)], f), [COVE], seg=1)
# and one above the overhead panel, higher than the pilot can see, so its face can be read
o = finish("cove", (lambda bm: (bm.faces.new([bm.verts.new(p) for p in ((-.6, 1.74, 2.36), (.6, 1.74, 2.36), (.6, 1.68, 2.30), (-.6, 1.68, 2.30))]), bm)[1])(bmesh.new()), [emit("cove_soft", (.10, .50, 1), 12)])
# behind the panel, onto the head of the window frame
o = finish("cove", (lambda bm: (bm.faces.new([bm.verts.new(p) for p in ((-.66, 2.72, 2.44), (.66, 2.72, 2.44), (.66, 2.76, 2.37), (-.66, 2.76, 2.37))]), bm)[1])(bmesh.new()), [COVE])

# ---------------------------------------------------------------- fittings, in clusters: dogs on the window frame, valve, junction boxes, conduit
def seat(p, z, y): z = z.normalized(); x = y.cross(z).normalized(); y = z.cross(x); M = Matrix((x, y, z)).transposed().to_4x4(); M.translation = p; return M
def on_nose(k, q, b=0): P = rib(k, q-.01, q+.01, 4, False); p, t, o = at(P, 2); return seat(p+V((0, -b, 0)), -o, t if t.z > 0 else -t)
def dog(q, flip=1): # an eccentric clamp on the aft face of the window frame
    p, t, o = at(rib(3, q-.01, q+.01, 4, False), 2); M = seat(p+o*.172+V((0, -.288, 0)), V((0, -1, 0)), o)
    part("dog", 0, 0, .082, .062, PLATE(.020, .012, -.02), [PA, PE], M=M); turned_at("dog_hub", ((.024, .018), (.024, .040), (.020, .046), (.010, .046), (.008, .040)), [TI], 0, 0, M=M, n=16)
    A = M@Matrix.Rotation(rad(8*flip), 4, "Z"); part("dog_arm", flip*.052, 0, .120, .020, PLATE(.040, .009, .026), [TI, TI], M=A); turned_at("dog_knob", ((.013, .024), (.015, .032), (.015, .046), (.010, .052)), [RB], flip*.108, 0, M=A, n=14)
    [stud(x, y, .020, .0045, M) for x, y in ((-.032, -.022), (.032, .022))]
for q, f in ((.055, 1), (.165, 1), (.245, -1), (.40, 1), (.60, -1), (.755, 1), (.835, -1), (.95, -1)): dog(q, f)
def pipe(M, pts, r=.008, m=TI): return tube("conduit", [M@V(p) for p in pts], r, m, 2, 6)
def gland(M, x, y, z, up, r=.013): # cable gland on the edge of a box, pointing up or down the panel
    A = M@Matrix.Translation((x, y, z))@Matrix.Rotation(rad(-90 if up else 90), 4, "X"); o = turned("gland", ((r, 0), (r, .012), (r*.8, .014), (r*.8, .028), (r*.6, .032)), [TI], 12); o.matrix_world = A
def jbox(M, w, h, d, lid=True): # cast junction box: feet, body, screwed lid
    part("jbox", 0, 0, w+.03, h*.55, PLATE(.008, .008, -.01), [HU, HE], M=M); part("jbox", 0, 0, w, h, PLATE(d, .014, -.01), [HU, HE], M=M)
    if lid: part("jbox", 0, 0, w-.018, h-.018, FIELD(d+.007, .010, .022, .004, d-.004), [PA, PE], M=M); [stud(sx*(w/2-.020), sy*(h/2-.020), d+.006, .0045, M) for sx in (-1, 1) for sy in (-1, 1)]
    [stud(sx*(w/2+.007), 0, .008, .005, M) for sx in (-1, 1)]
def wheel(M, r=.085, z=.075, tilt=20): # hand wheel on a stem
    turned_at("valve", ((.042, -.01), (.042, .012), (.036, .016), (.024, .018), (.024, .046), (.013, .050), (.013, z)), [PA, PE], 0, 0, M=M, n=18); A = M@Matrix.Translation((0, 0, z))@Matrix.Rotation(rad(tilt), 4, "Z"); N_ = 36
    grid("valve_wheel", [[A@V(((r+.0085*math.cos(b))*math.cos(a), (r+.0085*math.cos(b))*math.sin(a), .0085*math.sin(b))) for b in [j*math.pi/4 for j in range(8)]] for a in [i*2*math.pi/N_ for i in range(N_)]], [RED], wrap=True)
    for i in range(4): a = i*math.pi/2; tube("valve_wheel", [A@V((math.cos(a)*x, math.sin(a)*x, h)) for x, h in ((.010, .004), (r*.5, -.006), (r, 0))], .006, RED, 2, 4)
    turned_at("valve_hub", ((.018, -.012), (.018, .008), (.012, .014), (.006, .014)), [TI], 0, 0, M=A, n=14)
RED = paint("valve_red", (.16, .022, .012), .25, .42, .12, 300, wear=.5)
# port: a valve on the second arch with its box above it; starboard: two boxes, one lower down, and a longer conduit
M = on_nose(2, .085, -.02); wheel(M)
M = on_nose(2, .200, -.01); jbox(M, .10, .15, .045); gland(M, -.022, -.075, .022, False); gland(M, .022, .075, .022, True)
tube("conduit", [on_nose(2, q, -.01+x)@V((0, 0, .022)) for q, x in ((.176, .022), (.165, .022), (.150, .030), (.125, .052), (.095, .058), (.050, .058), (.011, .058))], .008, TI, 2, 6)
tube("conduit", [on_nose(2, q, -.01+x)@V((0, 0, .020)) for q, x in ((.224, -.022), (.235, -.022), (.26, -.045), (.30, -.052), (.40, -.052))], .008, RB, 2, 6)
M = on_nose(2, .845, .0); jbox(M, .10, .13, .04); gland(M, .0, .065, .02, True); gland(M, -.025, -.065, .02, False); gland(M, .025, -.065, .02, False)
M = on_nose(2, .925, .01); jbox(M, .085, .10, .05)
tube("conduit", [on_nose(2, q, x)@V((0, 0, .02)) for q, x in ((.823, 0), (.810, 0), (.78, .04), (.74, .05), (.60, .05))], .009, TI, 2, 6)
for x in (-.025, .025): tube("conduit", [on_nose(2, q, x*.9)@V((0, 0, .02)) for q in (.866, .88, .895, .912)], .007, (TI, RB)[x > 0], 2, 5)
# armoured hoses from the overhead panel up into the vault
for a, b, c, r in (((-.74, 2.24, 2.24), (-1.02, 2.42, 2.33), (-1.36, 2.86, 2.80), .017), ((-.74, 2.30, 2.20), (-.98, 2.55, 2.37), (-1.20, 2.90, 2.85), .012), ((.74, 2.27, 2.22), (1.06, 2.44, 2.34), (1.42, 2.86, 2.79), .020)): tube("hose", [V(p) for p in (a, b, c)], r, RB, 2, 10); d = (V(b)-V(a)).normalized(); o = turned("gland", ((r*1.9, -.02), (r*1.9, .020), (r*1.5, .024), (r*1.5, .050), (r*1.15, .056)), [TI], 14); o.matrix_world = Matrix.Translation(V(a))@d.to_track_quat("Z", "Y").to_matrix().to_4x4()
