"""Shared car assembly. Each car supplies a spec; see cars.py."""
from parts import *

def assemble(sp):
    bag = Bag(); zsh, wsh, crown = curve(sp["z_sh"]), curve(sp["w_sh"]), curve(sp["crown"]); (yF, RF, _, _), (yR, RR, _, _) = sp["front"], sp["rear"]; arches = [(yF, RF + .01, sp["arch"][0]), (yR, RR + .01, sp["arch"][1])]
    Z = lambda x, y: zsh(y) + crown(y) * (1 - np.minimum(1, (x / np.maximum(wsh(y), .05)) ** 2))
    def lv(z, w, yr, yf, share=0.0, **k): zf, wf = curve(z), curve(w); return level(lambda x, y: zf(y) + share * crown(y) * (1 - np.minimum(1, (x / np.maximum(wf(y), .05)) ** 2)), wf, yr, yf, **{**sp["plan"], **k})
    L = [lv(*a, **k) for a, k in sp["body"]]; yr, yf = sp["deck"]; pl = sp["plan"]
    L.append(level(Z, wsh, yr, yf, **{**pl, "m": sp.get("deck_m", 2)}))
    for d in (.03, .09, .22, .42): L.append(level(lambda x, y, d=d: Z(x, y) + sp.get("lip", 0) * 0, lambda y, d=d: np.maximum(wsh(y) - d, .02), yr + d, yf - d, **{**pl, "rr": max(.12, pl["rr"] - d * .5), "rf": max(.15, pl["rf"] - d * .5)}))
    a, b = sp["spine"]; L.append(level(Z, lambda y: np.full(np.shape(y), 1e-4), a, b, rr=.1, rf=.1))
    def warp(P):
        x, y, z = np.moveaxis(P, 2, 0).copy(); s = smooth(.55, .8, x / .9) * smooth(0, .10, zsh(y) + .02 - z)
        for (yw, zw, Ra), amp in zip(arches, sp["flare"]): r = np.hypot(y - yw, z - zw); P[..., 0] += s * amp * np.exp(-np.maximum(r - Ra - .01, 0) ** 2 / .019)
        if "warp" in sp: P = sp["warp"](P, x, y, z)
        return P
    S = Surface(L, warp); rows = sum(l["m"] for l in L); arc = S.arc[-1]

    # cabin
    cant, wb, wr = curve(sp["cant"], .12), curve(sp["w_belt"]), curve(sp["w_roof"]); rc = sp["roof_crown"]; G = []; fil = curve(sp.get("fillet", [(0, .085)]))
    for h, yr_, yf_, rr, rf, m in sp["cabin"]:
        if h < 0: G.append(level(lambda x, y: Z(x, y) - .012, lambda y: wb(y) + fil(y), yr_, yf_, rr=rr, rf=rf, nr=sp["cn"][0], nf=sp["cn"][1], m=m)); continue
        G.append(level(lambda x, y, h=h: Z(x, y) * (1 - h) + (cant(y) + (rc * h) * (1 - np.minimum(1, (x / wr(y)) ** 2))) * h + (.006 if h == 0 else 0), lambda y, h=h: (wb(y) + (.012 if h == 0 else 0)) * (1 - h ** 1.25) + wr(y) * h ** 1.25, yr_, yf_, rr=rr, rf=rf, nr=sp["cn"][0], nf=sp["cn"][1], m=m))
    _, yr_, yf_, rr, rf, _ = sp["cabin"][-1]; roofz = lambda x, y: cant(y) + rc * (1 - np.minimum(1, (x / wr(y)) ** 2))
    for d, up in ((.05, .4), (.14, 1), (.3, 1)): e = d * min(1, (yf_ - yr_) / 1.1); G.append(level(lambda x, y, up=up: roofz(x, y) + .012 * up, lambda y, d=d: wr(y) - d, yr_ + e, yf_ - e, rr=min(rr, (yf_ - yr_ - 2 * e) * .42), rf=min(rf, (yf_ - yr_ - 2 * e) * .42), nr=sp["cn"][0], nf=sp["cn"][1]))
    G.append(level(lambda x, y: roofz(x, y) + .012, lambda y: np.full(np.shape(y), 1e-4), yr_ + (yf_ - yr_) * .42, yf_ - (yf_ - yr_) * .42, rr=.02, rf=.02)); C = Surface(G); gr = sum(l["m"] for l in G); hv = lambda i: i / (gr - 1)
    return dict(sp=sp, bag=bag, S=S, C=C, Z=Z, arches=arches, arc=arc, rows=rows, hv=hv, zsh=zsh, wsh=wsh, cant=cant)

def finish(c, body, splits, black=(), glass=None, pillars=()):
    """Cuts arches and cabin hole, splits into panels, adds underlay, glass, wheels, cabin."""
    sp, bag, S, C = c["sp"], c["bag"], c["S"], c["C"]
    arch = lambda q: np.minimum.reduce([np.where(q.side > 0, circle(q.y, q.z, y, z, r), 9) for y, z, r in c["arches"]])
    foot = C.P[int(C.nv * .02)]; ring = np.concatenate([foot, foot[-2:0:-1] * [-1, 1, 1]])[::12, :2]; hole = lambda q: np.where(q.n[:, 2] > .3, poly(q.x, q.y, ring) + .068, 9.0)
    _, body = body.cut(arch); _, body = body.cut(hole); left = [body]
    for field, ref in splits:
        nxt = []
        for p in left: i, o = p.cut(field, ref); nxt += [i, o]
        left = [p for p in nxt if p.f]
    zb = S.P[0, :, 2].max() + .02; panels(bag, left, rings=2, skip=lambda q: q.uv[:, 1] < .004)
    under = S.grid(10, 24, 7, ds=.2, da=.8); _, under = under.cut(arch); _, under = under.cut(hole)
    for f in black: _, under = under.cut(lambda q, f=f: f(q) - .008, .07)
    p, n = under.pts(-.017); bag.add("body", "trim", p, under.f, n)
    # glass and cabin skin
    g = C.grid(16, 30, 13, ds=.09, da=.30); skin = g; gl = []
    for f in glass: i, skin = skin.cut(f, .02); gl.append(i)
    v, n, f = skin.flange(gap=0, roll=.003, depth=.012, rings=2, skip=lambda q: q.uv[:, 1] < .004); bag.add("body", "paint", v, f, n)
    for p in gl: v, n, f = p.flange(gap=.002, roll=.002, depth=.008, off=-.0035, rings=1); bag.add("glass", "glass", v, f, n)
    if sp.get("bright", 1): frame(bag, gl[2])
    # black band printed round the edge of each pane
    for p, f in zip(gl, glass): _, o = p.cut(lambda q, f=f: f(q) + .032); a, n = o.pts(-.0045); bag.add("body", "trim", a, o.f, n); o2 = [x[::-1] for x in o.f]; a, n = o.pts(-.0065); bag.add("body", "trim", a, o2, -n)
    for fld in pillars:
        for p in gl: i, _ = p.cut(fld); a, n = i.pts(-.0022); bag.add("body", "trim", a, i.f, n)
    # headliner
    h = C.grid(6, 10, 5, ds=.25, da=.9)
    for fld in glass: _, h = h.cut(fld)
    v, n = h.pts(-.02); bag.add("body", "interior", v, [x[::-1] for x in h.f], -n)
    wheels(bag, sp); floor(c); return bag

def floor(c):
    sp, bag, S = c["sp"], c["bag"], c["S"]; e = S.P[0][:, :2]; o = e[::10]; z = S.P[0][::10, 2]; k = len(o); v = np.concatenate([np.c_[o, z + .01], np.c_[np.zeros(k), o[:, 1], z + .01]]); f = [[i, i + 1, k + i + 1, k + i] for i in range(k - 1)]
    keep = [q for q in f if not any(abs(np.mean([v[i][1] for i in q]) - y) < r * .97 for y, _, r in c["arches"])]; bag.mirror("body", "trim", v, keep)
    v, f = rbox((1.0, 3.2, .08), (0, .2, .20), .02, 1); bag.add("body", "trim", v, f)
    # cabin tub, seats, dash, wheel, shelf
    i = sp["inside"]
    for x in (-.36, .36):
        for y in i["seats"]: v, f = seat(x, y, i["z"], h=i.get("h", .60)); bag.add("body", "interior", v, f)
    v, f = rbox((1.36, .40, .24), (0, i["dash"], i["belt"] - .10), .08, 3); bag.add("body", "interior", v, f); v, f = rbox((1.4, i["shelf"][1] - i["shelf"][0], .03), (0, sum(i["shelf"]) / 2, i["belt"] - .04), .01, 1); bag.add("body", "interior", v, f)
    v, f = lathe([(.18 + .013 * math.cos(a), .013 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 7)[:-1]], 24, "Y", closed=True); bag.add("body", "interior", turn(v, -.4) + [-.36, i["dash"] - .27, i["belt"] - .0], f)
    v, f = rbox((1.5, 2.9, .04), (0, (i["seats"][0] + i["dash"]) / 2 - .3, .30), .01, 1); bag.add("body", "interior", v, f)
    v, f = rbox((.24, .025, .065), (0, i["mirror"][0], i["mirror"][1]), .012, 2); bag.add("body", "trim", v, f)
