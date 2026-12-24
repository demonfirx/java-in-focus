"""National Monument (Monas), Jakarta. Heights: cup 17 m, viewing floor 115 m, flame tip 132 m. Cup 45 x 45 m, top 11 x 11 m, flame 14 x 6 m."""
import numpy as np
from .core import *
from . import land, life
from .land import *
from .stone import fbm

mat("marble", "marble", (226, 222, 211), (186, 180, 168), rough=.32, bump=.7, scale=1.2, p0=1.0)
mat("marbledark", "marble", (92, 88, 84), (60, 58, 56), rough=.25, bump=1, scale=.9, p0=1.2)
mat("gold", "metal", (255, 200, 92), rough=.20, metal=1, bump=.5, scale=.9)
mat("bronze", "metal", (150, 104, 62), rough=.36, metal=1, bump=.6, scale=.5)
mat("statue", "metal", (84, 92, 78), rough=.5, metal=.7, bump=.6, scale=.3)
mat("city", "ground", (118, 116, 106), (84, 96, 70), rough=.95, scale=14); mat("steel", "plain", (120, 122, 124), rough=.35, metal=.8); mat("glass", "plain", (26, 32, 36), rough=.06)
mat("facA", "facade", (206, 202, 194), (54, 70, 84), rough=.6, scale=3.7, p0=3.2); mat("facB", "facade", (178, 170, 158), (42, 52, 60), rough=.7, scale=3.6, p0=2.4)
mat("facC", "facade", (88, 108, 122), (66, 94, 116), rough=.15, scale=3.9, p0=1.6); mat("tilered", "roof", (156, 84, 58), (120, 66, 48), rough=.85, bump=1, scale=.34)


def shaft_plan(h):
    """Square plan with stepped corners and one shallow groove per side."""
    n, g, d = .20*h, .24*h, .07*h; side = [(-h+n, -h), (-g, -h), (-g, -h+d), (g, -h+d), (g, -h), (h-n, -h), (h-n, -h+n)]
    return np.array([rot(90*k)[:2, :2] @ np.array(p) for k in range(4) for p in side])


def loft(mesh, rings, zs, m):
    R = np.array([np.c_[r, np.full(len(r), z)] for r, z in zip(rings, zs)]); n = R.shape[1]
    for i in range(n): mesh.grid(R[:, [i, (i+1) % n]], m)


def curve(pts, n=40):
    from scipy.interpolate import PchipInterpolator
    p = np.array(pts, float); z = np.linspace(p[0, 1], p[-1, 1], n); return PchipInterpolator(p[:, 1], p[:, 0])(z), z


def flame():
    g = Mesh(); rng = np.random.default_rng(5); T = []
    for i in range(9):
        a = i*2.39996; r = 1.55 if i else 0; top = [13.9, 9.6, 8.3, 10.8, 7.0, 9.0, 6.2, 7.6, 5.4][i]; t = np.linspace(0, 1, 9); tw = a+1.15*t; rad = r*(1+.95*np.sin(np.pi*t*.9))*(1-.35*t); w = (1.75 if i == 0 else 1.0)*np.sin(np.pi*np.clip(.2+.8*t, 0, 1))**.75*(1-.25*t)+.02
        T.append((np.c_[rad*np.cos(tw)+(.35*np.sin(t*5) if i == 0 else 0), rad*np.sin(tw), .5+t*(top-.5)], w))
    def f(p):
        d = ell(p, (0, 0, 2.5), (2.45, 2.45, 2.7))
        for P, w in T:
            q = np.min(np.stack([cap(p, P[k], P[k+1], w[k], w[k+1]) for k in range(8)]), 0); d = smin(d, q, .28)
        return d
    g.sdf(f, (-3.6, -3.6, -.3), (3.6, 3.6, 14.4), .085, "gold"); V = g.parts[0][0]; lo, hi = V.min(0), V.max(0); s = np.array([6/(hi[0]-lo[0]), 6/(hi[1]-lo[1]), 14/(hi[2]-lo[2])]); c = (lo+hi)/2; c[2] = lo[2]
    return Mesh().merge(g, -c*s, 0, s)


def monument(tex):
    g = Mesh()
    # stepped dark base and the stairs that climb to the foot of the cup (5 m)
    for k in range(4): g.mould(rect(38-3.2*k), [(0, 1.25*k), (0, 1.25*k+1.13), (.10, 1.13+1.25*k), (.10, 1.25*(k+1))], "marbledark" if k % 2 == 0 else "marble")
    for a in range(4):
        for i in range(28): g.box(rot(90*a) @ np.array([0, -21.6+i*.28, 0]), (7, .30, .1786*(i+1)), "marble", 90*a)
        for s in (-1, 1): g.box(rot(90*a) @ np.array([s*3.8, -17.7, 0]), (.6, 8.2, 5.5), "marble", 90*a)
    # the cup: narrow foot, long outward curve, 45 m rim at 17 m
    w, z = curve([(8.6, 5), (8.7, 7), (9.6, 9.5), (11.8, 11.8), (15.5, 13.6), (19.6, 14.75), (21.9, 15.2)], 34); loft(g, [rect(2*a) for a in w], z, "marble")
    g.mould(rect(45), [(-.6, 15.2), (0, 15.25), (0, 16.9), (-.08, 17), (-.5, 17)], "marble", cap=False); g.poly(rect(44), 17, "marble")
    for a in range(4):
        for i in range(37): g.box(rot(90*a) @ np.array([-21.96+1.22*i, -22.0, 17]), (.09, .09, 1.0), "steel", 90*a)
        for h, t in ((1.0, .10), (.66, .05), (.33, .05)): g.box(rot(90*a) @ np.array([0, -22.0, 17+h]), (44, t, t), "steel", 90*a)
        g.box(rot(90*a) @ np.array([0, -9.0, 5]), (3.4, 1.2, 3.1), "marbledark", 90*a); g.box(rot(90*a) @ np.array([0, -9.55, 5]), (2.4, .2, 2.6), "glass", 90*a)
    # the column: 117.7 m, 8 m wide above its foot, narrowing upward
    w, z = curve([(8.4, 17), (6.9, 18.6), (5.5, 21.5), (4.55, 27), (4.0, 36), (3.55, 60), (3.05, 90), (2.75, 108.4), (2.78, 109.6), (3.3, 111.0), (4.3, 112.2), (5.15, 112.9)], 90); loft(g, [shaft_plan(a) for a in w], z, "marble")
    g.box((0, -7.0, 17), (2.6, 1.6, 2.9), "marble"); g.box((0, -7.75, 17), (1.8, .16, 2.4), "bronze")
    # viewing floor (115 m): 11 x 11 m, open windows with bars
    g.mould(rect(11), [(-.35, 112.9), (0, 113.1), (0, 115.9), (-.12, 115.9)], "marble", cap=False, bottom=True); g.poly(rect(10.6), 115, "marble")
    for a in range(4):
        for x in (-5.2, -2.65, 0, 2.65, 5.2): g.box(rot(90*a) @ np.array([x, -5.24, 115.9]), (.5, .5, 1.5), "marble", 90*a)
        for i in range(37):
            x = -4.9+i*.272
            if min(abs(x-q) for q in (-5.2, -2.65, 0, 2.65, 5.2)) > .3: g.box(rot(90*a) @ np.array([x, -5.2, 115.9]), (.035, .035, 1.5), "steel", 90*a)
    g.mould(rect(11), [(0, 117.4), (.12, 117.5), (.12, 117.95), (0, 118.05), (-1.95, 118.05)], "marble", cap=False, bottom=True)
    g.lathe([(1.4, 115), (1.5, 115.6), (1.9, 116.3), (2.6, 117.0), (3.25, 117.6), (3.45, 118.0), (3.4, 118.12), (3.1, 118.12), (2.4, 117.9), (0, 117.8)], "bronze", 64)
    return g


def rider():
    g = Mesh(); L = lambda p: join(.12, ell(p, (0, 0, 2.35), (.52, 1.15, .62)), cap(p, (0, .8, 2.6), (0, 1.55, 3.7), .42, .24), cap(p, (0, 1.5, 3.7), (0, 2.1, 3.4), .24, .13), *[cap(p, a, b, .22, .12) for a, b in (((-.28, .8, 2.1), (-.3, 1.5, 1.7)), ((.28, .8, 2.1), (.3, 1.3, 1.2)), ((-.3, -.8, 2.1), (-.32, -.75, 1.1)), ((.3, -.8, 2.1), (.32, -1.1, 1.1)))], *[cap(p, a, b, .12, .10) for a, b in (((-.3, 1.5, 1.7), (-.3, 1.35, .9)), ((.3, 1.3, 1.2), (.3, 1.0, .5)), ((-.32, -.75, 1.1), (-.32, -.95, .1)), ((.32, -1.1, 1.1), (.32, -1.3, .1)))], cap(p, (0, -1.1, 2.5), (0, -1.8, 1.4), .16, .1),
        ell(p, (0, -.05, 3.45), (.32, .26, .6)), ell(p, (0, 0, 4.3), (.19, .21, .28)), cap(p, (.3, 0, 3.8), (.55, .9, 4.3), .13, .09), cap(p, (-.3, 0, 3.8), (-.4, .7, 3.2), .13, .09), cap(p, (.3, 0, 2.9), (.6, .3, 1.8), .19, .12), cap(p, (-.3, 0, 2.9), (-.6, .3, 1.8), .19, .12))
    return g.sdf(L, (-1, -2.3, 0), (1, 2.6, 4.8), .06, "statue")


def build():
    sc = Scene("monas"); rng = np.random.default_rng(1); S = osm("osm_monas_park", -6.17539, 106.82715); B = osm("osm_monas", -6.17539, 106.82715)
    sc.env = ["sun 292 34", "sky 0.72 1.4 0.52 1.1 3.1", "fog 0.000035 900 0"]
    park = shapes(S, lambda t: t.get("leisure") == "park"); grass = shapes(S, lambda t: t.get("landuse") == "grass" or t.get("leisure") == "garden"); wood = shapes(S, lambda t: t.get("landuse") == "forest")
    water = shapes(S, lambda t: t.get("natural") == "water"); bush = shapes(S, lambda t: t.get("natural") == "shrubbery"); W = dict(primary=11, secondary=9, tertiary=7, primary_link=7, secondary_link=6, residential=6, service=4.5, busway=4, unclassified=6)
    road = shapes(S, lambda t: W.get(t.get("highway")), buf=True); foot = shapes(S, lambda t: dict(footway=2.6, pedestrian=5, steps=4).get(t.get("highway")), buf=True)
    houses = [(t, Polygon(P)) for t, P in B if "building" in t and len(P) > 3 and np.allclose(P[0], P[-1])]; houses = [(t, shapely.make_valid(p)) for t, p in houses if p.area > 20 and np.hypot(p.centroid.x, p.centroid.y) > 330]
    core_ = Polygon(rect(1400)); G = Mesh(); G.box((0, 0, -.6), (16000, 16000, .5), "city"); G.poly(rect(2100), -.02, "paveL"); inner = Polygon(rect(1240))
    green = unary_union([grass, wood]).difference(unary_union([road.buffer(.2), foot, water])).difference(Polygon(rect(39)))
    slab(G, green.intersection(inner), -.02, .14, "lawn"); slab(G, road.intersection(Polygon(rect(2000))), -.02, .02, "asphalt", None); slab(G, water, -.02, .16, "pond", "curb")
    for p in polys(water): slab(G, p.buffer(.7).difference(p), -.02, .45, "paveL", "curb")
    # a wide paved court with the sunken ring around the monument
    slab(G, Polygon(rect(124)).difference(Polygon(rect(121))), 0, .55, "marble", "marble"); sc.put(G)
    tex = [sc.image(relief(k, 2048, 316, 22, base=(196, 188, 172))) for k in range(2)]; [mat(f"rel{k}", "tex", (255, 255, 255), rough=.8, bump=1, scale=.25, tex=t) for k, t in enumerate(tex)]
    R = Mesh()
    for a in range(4):   # history reliefs in the four corners of the court
        for q, s in ((0, 1), (1, -1)):
            M = rot(90*a); A = M @ np.array([-56, -56, 0]); D = M @ (np.array([1, 0, 0]) if q == 0 else np.array([0, 1, 0])); I = M @ (np.array([0, 1, 0]) if q == 0 else np.array([1, 0, 0])); L, H = 22, 3.4
            P = np.array([[A+D*L*u+I*.5+[0, 0, .5+H*v] for u in (0, 1)] for v in (0, 1)]); m = Mesh().grid(P if q == 0 else P[:, ::-1], f"rel{q}", [[(0, 0), (1, 0)], [(0, 1), (1, 1)]] if q == 0 else [[(1, 0), (0, 0)], [(1, 1), (0, 1)]], smooth=False); R.merge(m)
            R.box(A+D*L/2+[0, 0, 0], (L+.8, .9, 4.3) if (a+q) % 2 == 0 else (.9, L+.8, 4.3), "marble")
    sc.put(R); sc.put(monument(tex)); sc.put(flame(), (0, 0, 118.0))
    st = Mesh(); st.mould(rect(4.6, 7), [(.8, 0), (.8, .5), (.3, .6), (.3, 1.0), (0, 1.2), (0, 3.6), (.25, 3.8), (.25, 4.1)], "marbledark"); st.merge(rider(), (0, 0, 4.1), 0, 1.25); sc.put(st, (12, 330, 0), 0)
    # city: real footprints; heights from floor counts where mapped, estimated from size elsewhere
    blocks = {m: [Mesh(), 0] for m in ("facA", "facB", "facC", "low")}
    for t, p in houses:
        lv = float(t["building:levels"].split(";")[0]) if t.get("building:levels", "").split(";")[0].replace(".", "").isdigit() else None; h = lv*3.7 if lv else min(3.6*(1+int(p.area**.42/3.2*rng.uniform(.5, 1.5))), 60)
        k = "low" if h < 12 and p.area < 700 else rng.choice(["facA", "facB"] if h < 34 else ["facA", "facB", "facC"], p=None); g = blocks[k][0]
        for q in polys(p):
            q = shapely.simplify(q, .4); r = q.exterior.coords[:-1]
            if len(r) < 3 or q.area < 12: continue
            if k == "low": g.mould(r, [(0, 0), (0, h)], "facB", cap=False); g.mould(r, [(.7, h-.2), (-min(q.area**.5*.32, 5), h+min(q.area**.5*.2, 3.4))], "tilered")
            else:
                g.mould(r, [(0, 0), (0, h), (0, h+1), (-.4, h+1), (-.4, h)], k); c = q.representative_point()
                if q.area > 300: g.box((c.x, c.y, h), (6, 5, 3), "curb", rng.uniform(0, 90))
    for g, _ in blocks.values(): sc.put(g)
    # far skyline: plain towers past the mapped area
    a = rng.uniform(0, 2*np.pi, 520); d = rng.uniform(1150, 3600, 520); T = [Mesh().box((0, 0, 0), (1, 1, 1), m) for m in ("facA", "facB", "facC")]; w = rng.integers(0, 3, 520); h = rng.gamma(2.0, 26, 520)+14; south = np.cos(a) < -.2; h[south] *= 1.5
    for k in range(3): i = w == k; s = np.c_[rng.uniform(20, 46, i.sum()), rng.uniform(18, 40, i.sum()), np.minimum(h[i], 240)]; g = Mesh(); [g.box((np.sin(x)*y, np.cos(x)*y, 0), z, ("facA", "facB", "facC")[k], rng.uniform(-8, 8)) for x, y, z in zip(a[i], d[i], s)]; sc.put(g)
    low = [Mesh().mould(rect(w, d), [(0, 0), (0, h)], "facB", cap=False).mould(rect(w, d), [(.6, h-.1), (-min(w, d)*.42, h+2.4)], "tilered") for w, d, h in ((9, 13, 4), (12, 16, 7), (15, 11, 7.5), (10, 10, 3.6))]; q = rng.uniform(-6500, 6500, (70000, 2)); q = q[(np.abs(q).max(1) > 1010) & (fbm(q[:, 0]/330, q[:, 1]/330, 3) > -.22)]; w = rng.integers(0, 4, len(q)); [sc.put(low[k], np.c_[q[w == k], np.full((w == k).sum(), -.1)], rng.integers(0, 4, (w == k).sum())*90+rng.uniform(-9, 9, (w == k).sum()), 1, rng.uniform(.7, 1.15, ((w == k).sum(), 1)).repeat(3, 1)) for k in range(4)]
    F = Forest(); q = rng.uniform(-6000, 6000, (26000, 2)); q = q[np.abs(q).max(1) > 1010]; F.plant(sc, q, rng, (.6, 1.05), .1); g = green.intersection(inner).buffer(-2.2); far = g.difference(Point(0, 0).buffer(205)); F.plant(sc, scatter(far, 11.5, rng), rng, (.62, 1.05), .10)
    rows = [P for t, P in S if t.get("natural") == "tree_row"]; F.plant(sc, np.vstack([np.array([LineString(P).interpolate(x).coords[0] for x in np.arange(0, LineString(P).length, 9)]) for P in rows]), rng, (.6, .8)); F.plant(sc, scatter(Polygon(rect(2000)).difference(unary_union([inner, road.buffer(4)]+[p.buffer(4) for _, p in houses])), 21, rng), rng, (.6, 1.0), .15)
    b = [life.shrub(i, .55, .75, m) for i, m in enumerate(("leaf", "leafdark", "flowerleaf"))]; q = scatter(bush, .95, rng); w = rng.integers(0, 3, len(q)); [sc.put(b[k], np.c_[q[w == k], np.full((w == k).sum(), .14)], rng.uniform(0, 360, (w == k).sum())) for k in range(3)]
    for x in (-1, 1):
        for y in (-1, 1):
            for u in range(3): F.plant(sc, [(x*(20+0), y*(80+u*9))], rng, (.5, .55), 1); F.plant(sc, [(x*(80+u*9), y*20)], rng, (.5, .55), 1)
    # lamps
    lamp = Mesh().lathe([(.16, 0), (.16, .4), (.07, .5), (.05, 5), (.05, 5.1)], "steel", 10).ball((0, 0, 5.35), .26, "marble", 12, 8); q = [(x, y) for d in range(75, 330, 24) for x, y in ((26, d), (-26, d), (26, -d), (-26, -d), (d, 26), (d, -26), (-d, 26), (-d, -26))]; sc.put(lamp, np.c_[np.array(q, float), np.zeros(len(q))])
    pav = Polygon(rect(330)).difference(unary_union([green, Polygon(rect(46)), Polygon(rect(125)).difference(Polygon(rect(119)))])); q = scatter(pav, 7.5, rng); q = q[rng.uniform(size=len(q)) < .32]; q = q[np.hypot(q[:, 0]+37, q[:, 1]+39) > 9]; life.crowd(sc, q, rng); q = scatter(Polygon(rect(42)).difference(Polygon(rect(19))), 3.6, rng); life.crowd(sc, np.c_[q, np.full(len(q), 17.0)][rng.uniform(size=len(q)) < .5], rng)
    q = rng.uniform(-4.9, 4.9, (14, 2)); q = q[np.abs(q).max(1) > 3.6]; life.crowd(sc, np.c_[q, np.full(len(q), 115.0)], rng); near = scatter(green.intersection(Polygon(rect(70, 90, (72, -134)))), .34, rng); T = [life.tuft(i) for i in range(4)]; w = rng.integers(0, 4, len(near)); [sc.put(T[k], np.c_[near[w == k], np.full((w == k).sum(), .14)], rng.uniform(0, 360, (w == k).sum())) for k in range(4)]
    sc.orbit((0, 0, 62), 300, 78, 48, 200, 32)
    sc.cam("hero", (84, -178, 2.4), (6, 0, 58), 46); sc.cam("cup", (34, -46, 1.7), (-3, 0, 17), 62); sc.cam("flame", (17, -27, 124), (0, 0, 121.5), 34); sc.cam("deck", (19.5, -19.5, 18.7), (-4, 4, 44), 66); sc.cam("park", (-420, -560, 330), (10, 20, 10), 34); sc.cam("relief", (-37, -39, 1.8), (-52, -56, 2.4), 48)
    sc.label("132 m to the tip of the flame", (30, 0, 0), (30, 0, 132)); sc.label("45 m cup", (-22.5, -22.5, 17), (22.5, -22.5, 17)); sc.label("Cup platform, 17 m up", (-26, -22.5, 0), (-26, -22.5, 17)); sc.label("14 m flame", (-9, 0, 118), (-9, 0, 132)); sc.label("11 m viewing floor at 115 m", (-5.5, -5.5, 113), (5.5, -5.5, 113)); sc.label("Person, 1.6 m", (12, -30, 0), (12, -30, 1.62))
    sc.write()

if __name__ == "__main__": build()
