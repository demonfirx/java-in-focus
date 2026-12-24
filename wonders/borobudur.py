"""Borobudur, Central Java. Every terrace outline and stupa position follows the mapped plan; base 123 m (126 m with the stair projections), 35 m high."""
import numpy as np
from .core import *
from . import land, life
from .land import *
from .stone import *

# corner half width, [(half width of projection, how far it stands out)] - measured from the mapped plan
PLAN = [(54.0, [(42.8, 2.9), (25.1, 6.0), (3.4, 7.2)]), (42.2, [(30.1, 3.2), (13.2, 6.5)]), (38.3, [(27.0, 2.9), (9.1, 6.8)]), (34.8, [(23.5, 3.4), (5.65, 6.9)]), (31.0, [(17.6, 3.9), (2.8, 7.3)]), (27.2, [(14.2, 3.8)])]
FLOOR = [4.0, 6.0, 9.6, 12.9, 16.0, 19.0]                      # floor heights: base and plateau height from sources, steps between them estimated
CIRCLE = [(26.1, 20.4, 23.9, 32), (20.05, 21.8, 17.35, 24), (13.45, 23.2, 11.65, 16)]  # terrace radius, floor, ring radius, stupas
NICHES = [104, 104, 88, 72, 64]


def niche(bud):
    g = Mesh(); g.box((0, 0, 0), (1.62, .95, .28), "carved"); g.box((0, .36, .28), (1.5, .2, 1.65), "andesite")
    for s in (-1, 1): g.box((s*.64, 0, .28), (.30, .85, 1.35), "carved"); g.box((s*.64, -.06, 1.50), (.40, .95, .13), "carved")
    a = np.linspace(0, np.pi, 11); arch = np.r_[[(-.80, 1.63)], np.c_[-.49*np.cos(a), 1.42+.42*np.sin(a)], [(.80, 1.63), (.80, 1.80), (.55, 2.12), (.0, 2.26), (-.55, 2.12), (-.80, 1.80)]]; arch[1:12, 0] *= 1
    q = Mesh().prism(arch, -.42, .42, "carved"); g.merge(q, matrix=np.array([[1, 0, 0], [0, 0, 1], [0, 1, 0]])*np.array([1, 1, 1])); g.merge(kala(), (0, -.40, 1.80), 0, .52); g.merge(bud, (0, -.02, .30), 0, 1.0)
    s = stupika(1.05, 14); g.merge(s, (0, 0, 2.16)); [g.merge(stupika(.80, 12), (x, 0, 1.86)) for x in (-.62, .62)]; return g


def along(ring, n, gap=2.0):
    """n places spread evenly along a stepped wall, with outward direction; leaves the stairs free."""
    P = ccw(ring); E = [(a, b) for a, b in zip(P, np.roll(P, -1, 0)) if np.linalg.norm(b-a) > 1.75]; seg = []
    for a, b in E:
        if min(abs((a+b)/2)) < .3 and np.linalg.norm(b-a) > 2*gap:
            d = (b-a)/np.linalg.norm(b-a); m = (a+b)/2; seg += [(a, m-d*gap), (m+d*gap, b)]
        else: seg.append((a, b))
    L = np.array([np.linalg.norm(b-a) for a, b in seg]); k = np.maximum(1, np.floor(L/L.sum()*n)).astype(int)
    while k.sum() < n: k[np.argmax(L/(k+.0))] += 1
    while k.sum() > n: j = np.argmin(np.where(k > 1, L/k, 1e9)); k[j] -= 1
    pos, turn = [], []
    for (a, b), c in zip(seg, k):
        d = (b-a)/np.linalg.norm(b-a)
        for i in range(c): pos.append(a+(b-a)*(i+.5)/c); turn.append(math.degrees(math.atan2(d[1], d[0])))
    return np.array(pos), np.array(turn)


def gate():
    g = Mesh()
    for s in (-1, 1): g.mould(rect(.62, 1.0, (s*1.12, 0)), [(.10, 0), (.10, .25), (0, .35), (0, 2.1), (.10, 2.2), (.10, 2.4)], "carved")
    for i, (w, h) in enumerate(((3.2, .42), (2.6, .38), (1.9, .36), (1.2, .30))): g.box((0, 0, 2.4+sum(q[1] for q in ((3.2, .42), (2.6, .38), (1.9, .36), (1.2, .30))[:i])), (w, 1.05-.12*i, h), "carved")
    g.merge(kala(), (0, -.52, 2.25), 0, 1.25); g.merge(stupika(.9), (0, 0, 3.86)); [g.merge(stupika(.7), (s*1.3, 0, 2.82)) for s in (-1, 1)]; return g


def monument(sc):
    R = reliefs(sc, 7); g = Mesh(); rings = [stepped(h, s) for h, s in PLAN]
    g.mould(offset(rings[0], 0), [(1.6, 0), (1.6, .45), (1.35, .55), (1.35, 1.25), (1.1, 1.4), (.35, 1.4), (.35, 1.7), (.10, 1.85), (0, 2.0), (0, 3.45), (.18, 3.6), (.18, 4.0), (-.7, 4.0)], "andesite", cap=False); g.poly(offset(rings[0], -.7), 4.0, "floorstone")
    for i in range(1, 6):
        z0, z1 = FLOOR[i-1], FLOOR[i]; w = z1 + (1.35 if i < 5 else .75)
        g.mould(rings[i], [(.38, z0), (.38, z0+.18), (.22, z0+.26), (.10, z0+.40), (0, z0+.46), (0, z1-.38), (.16, z1-.26), (.24, z1-.08), (.24, z1+.05), (.06, z1+.14), (.06, w-.14), (.16, w-.10), (.16, w), (-.86, w), (-.86, z1)], "andesite", cap=False)
        g.poly(offset(rings[i], -.8), z1, "floorstone")
        h = z1-.45-(z0+.5)
        if h > 2.2: band(g, rings[i], z0+.52, z0+.5+h*.47, R); band(g, rings[i], z0+.5+h*.53, z0+.5+h, R[::-1])
        else: band(g, rings[i], z0+.52, z0+.5+h, R)
        inner = offset(rings[i], -.86)[::-1]
        for a, b in zip(inner, np.roll(inner, -1, 0)):   # carvings on the inside of the balustrade
            L = np.linalg.norm(b-a); n = max(1, round(L/2.7)); d = (b-a)/L; o = np.array([d[1], -d[0]])*.03
            if L > 1 and w-z1 > 1:
                for j in range(n): p, q = a+(b-a)*j/n+o, a+(b-a)*(j+1)/n+o; f = min(1, L/n/3.6); g.add([[*p, z1+.12], [*q, z1+.12], [*q, w-.12], [*p, w-.12]], [[0, 1, 2], [0, 2, 3]], R[(j*5+i) % 7], UV=np.array([[0, 0], [f, 0], [f, 1], [0, 1]], float))
    z = 19.0
    for r, f, _, _ in CIRCLE: g.lathe([(r+.22, z), (r+.22, z+.2), (r+.06, z+.32), (r, z+.42), (r, f-.32), (r+.14, f-.22), (r+.14, f), (r-.9, f)], "andesite", 120); g.poly(np.c_[np.cos(np.linspace(0, 2*np.pi, 97)[:-1]), np.sin(np.linspace(0, 2*np.pi, 97)[:-1])]*(r-.8), f, "floorstone"); z = f
    # main stupa: 9.9 m wide bell on lotus rings, square top, broken spire at 35 m
    q = np.linspace(0, 1, 22); bell = [(4.95*np.sqrt(max(0, 1-(t*.985)**3.4)), 25.75+t*6.4) for t in q]
    g.lathe([(6.6, 23.2), (6.6, 23.5), (6.35, 23.62), (6.35, 23.95), (6.0, 24.1), (6.1, 24.35), (5.7, 24.55), (5.5, 24.7), (5.75, 24.95), (5.6, 25.25), (5.25, 25.4), (5.3, 25.6), (4.95, 25.75)], "andesite", 128); g.lathe(bell, "andesite", 128); g.lathe([(5.03, 28.1), (5.03, 28.45), (4.7, 28.5)], "andesite", 128)
    g.mould(rect(2.3), [(0, 31.75), (0, 32.6), (.14, 32.7), (.14, 33.0), (0, 33.05)], "andesite"); g.lathe([(.92, 33.05), (.86, 33.7), (.74, 34.5), (.70, 35.0), (.3, 35.0), (0, 34.85)], "andesite", 8, sharp=1)
    # stairs on the four sides
    lev = [0]+FLOOR+[c[1] for c in CIRCLE]; out = [56.9+5.2+1.6]+[h+s[-1][1] for h, s in PLAN]+[c[0] for c in CIRCLE]
    for a in range(4):
        for i in range(len(lev)-1):
            z0, z1, y = lev[i], lev[i+1], out[i+1]; n = max(4, round((z1-z0)/.27)); run = min(.30*n, 5.0 if i == 0 else 3.1); d = run/n
            for k in range(n): g.box(rot(90*a) @ np.array([0, -(y+.35+run-(k+.5)*d), z0]), (2.0, d+.02, (z1-z0)*(k+1)/n), "floorstone", 90*a)
            g.box(rot(90*a) @ np.array([0, -y+.25, z0]), (2.0, 1.5, z1-z0+.01), "floorstone", 90*a)
            for s in (-1, 1): L = run+.3; c = np.array([[y+.35+run, z0], [y+.0, z0], [y+.0, z1+.75], [y+.5, z1+.75], [y+.35+run, z0+.75]]); m = Mesh().prism(c, -.21, .21, "carved"); g.merge(m, rot(90*a) @ np.array([s*1.24, 0, 0]), matrix=rot(90*a) @ np.array([[0, 0, 1.], [-1, 0, 0], [0, 1, 0]]))
    sc.put(g)
    b = buddha(); N = niche(b); G = gate(); L = lion(); pos, turn = [], []
    for i, n in enumerate(NICHES, 1): p, t = along(offset(rings[i], -.42), n, 2.1); pos.append(np.c_[p, np.full(n, FLOOR[i]+.55)]); turn.append(t)
    P = np.vstack(pos); sc.put(N, P, np.concatenate(turn)); total = len(P)
    s = stupika(1.0, 14); q = []   # small stupas between the niches
    for i, n in enumerate(NICHES, 1): p, t = along(offset(rings[i], -.42), n*2+(-n % 2), 2.6); d = np.min(np.linalg.norm(p[:, None]-P[P[:, 2] == FLOOR[i]+.55][:, None, :2].swapaxes(0, 1), axis=-1), 1); q.append(np.c_[p, np.full(len(p), FLOOR[i]+(1.35 if i < 5 else .75))][d > .95])
    sc.put(s, np.vstack(q))
    round_ = [lattice_stupa(), lattice_stupa(True)]
    for k, (r, f, rr, n) in enumerate(CIRCLE):
        a = (np.arange(n)+.5)*2*np.pi/n; p = np.c_[rr*np.cos(a), rr*np.sin(a), np.full(n, f)]; keep = np.ones(n, bool)
        if k == 0: keep[[22, 27]] = False
        sc.put(round_[k == 2], p[keep], np.degrees(a[keep]))
        if k == 0: sc.put(half_stupa(), p[~keep], np.degrees(a[~keep]))
        # each Buddha looks the way his side of the temple faces
        sc.put(b, np.c_[p[:, :2], p[:, 2]+.70], np.degrees(a)+90, 1.05)
    for a in range(4):
        M = rot(90*a)
        for i in (1, 2, 3, 4, 5): sc.put(G, M @ np.array([0, -out[i+1]+.40, FLOOR[i]]), 90*a)
        for x, y, zz in [(s*1.75, out[0]+.4, .12) for s in (-1, 1)]+[(s*1.75, out[1]-.4, 4.12) for s in (-1, 1)]+[(s*1.9, out[2]+3.0, 4.12) for s in (-1, 1)]: sc.put(L, M @ np.array([x, -y, zz]), 90*a, 1.0)
    sc.meta["count"] = dict(niche_buddhas=total, stupa_buddhas=72)


def half_stupa():
    """Two of the seventy-two stand open, so the seated figure can be seen."""
    g = lattice_stupa(open_top=True); out = Mesh()
    for V, F, N, UV, C, m in g.parts: k = V[F].mean(1)[:, 2] < (1.05 if len(F) > 1500 else 9); out.add(V, F[k], m)
    return out


def build():
    sc = Scene("borobudur"); rng = np.random.default_rng(2); LAT, LON = -7.60794, 110.20382; S = osm("osm_boro", LAT, LON-0); S = [(t, P+[.4, 3.4+0]) for t, P in S]
    sc.env = ["sun 112 19", "sky 1.12 1.8 0.50 0.9 7.7", "fog 0.00030 70 -45"]; monument(sc)
    hill = lambda x, y: (lambda r: -.02-15*smoothstep(92, 215, r+10*fbm(x/60, y/60, 3))+1.0*fbm(x/45, y/45, 4)*smoothstep(75, 130, r))(np.hypot(x, y*1.0))
    grass = lambda X, Y, Z, s: np.clip((np.array([86, 104, 54])+np.array([34, 14, 12])*(fbm(X/22, Y/22, 5)*1.6)[..., None])/255, 0, 1)
    sc.put(ground(lambda x, y: np.where(np.maximum(abs(x), abs(y)) < 60, -.05, hill(x, y)), 900, 4.0, "terrain", grass)); horizon(sc, "merapi", LAT, LON, 252+15, 860, 130, 46000)
    w = dict(footway=3.0, steps=5.0, service=5, residential=5, path=1.6, pedestrian=5); path = shapes(S, lambda t: w.get(t.get("highway")), buf=True).difference(Polygon(rect(118))).intersection(Polygon(rect(1000)))
    m = Mesh(); court = unary_union([Polygon(offset(ccw(stepped(*PLAN[0])), 7.5)), path.simplify(.3)]); court = shapely.segmentize(court, 5)
    for p in polys(court): c = p.intersection(Polygon(rect(1000))); [slab(m, q.intersection(shapely.box(x, y, x+12, y+12)), 0, .10, "floorstone", None) for q in polys(c) for x in np.arange(-500, 500, 12) for y in np.arange(-500, 500, 12) if q.intersects(shapely.box(x, y, x+12, y+12))]
    sc.put(drape(m, hill, .02)); F = Forest(); trees = np.array([P[0] for t, P in S if t.get("natural") == "tree"]); wood = shapes(S, lambda t: t.get("landuse") == "forest").difference(court.buffer(3))
    q = np.vstack([trees, scatter(wood, 7.5, rng)]); r = np.hypot(*q.T); q = q[(r > 88)]; F.plant(sc, np.c_[q, hill(*q.T)], rng, (.55, 1.0), .12)
    q = rng.uniform(-1, 1, (15000, 2))*2600; r = np.hypot(*q.T); d = fbm(q[:, 0]/210, q[:, 1]/210, 4); q = q[(r > 330) & (r < 2600) & (d > -.02)]; F.plant(sc, np.c_[q, np.where(np.hypot(*q.T) < 880, hill(*q.T), -16)], rng, (.7, 1.15), .35)
    near = scatter(Polygon(rect(1)).union(shapely.box(-16, -80, 26, -60)).difference(court.buffer(.1)), .16, rng); near = near[rng.uniform(size=len(near)) < np.clip(1.5-np.hypot((near[:, 0]-4.5)/17, (near[:, 1]+76)/13), 0, 1)]; w = rng.integers(0, 4, len(near)); [sc.put(life.tuft(i, m="lawnblade"), np.c_[near[w == i], hill(*near[w == i].T)], rng.uniform(0, 360, (w == i).sum())) for i in range(4)]
    ring = Polygon(offset(ccw(stepped(*PLAN[0])), 6)).difference(Polygon(offset(ccw(stepped(*PLAN[0])), 2.2))); q = scatter(ring, 4.5, rng); q = q[np.hypot(q[:, 0]+20, q[:, 1]+58) > 8]; life.crowd(sc, np.c_[q, np.full(len(q), .1)][rng.uniform(size=len(q)) < .28], rng)
    a = rng.uniform(0, 6.28, 46); k = rng.integers(0, 3, 46); r = np.array([21.2, 14.9, 8.2])[k]; f = np.array([20.4, 21.8, 23.2])[k]; life.crowd(sc, np.c_[r*np.cos(a), r*np.sin(a), f], rng); T = scatter(Polygon(rings0()).buffer(-2.5).difference(Polygon(rings0()).buffer(-8)), 5, rng); life.crowd(sc, np.c_[T, np.full(len(T), 4.0)][rng.uniform(size=len(T)) < .3], rng)
    sc.orbit((0, 0, 13), 175, 62, 48, 250, 32); sc.cam("hero", (-92, -122, 42), (22, -4, 13), 38); sc.cam("stupas", (-27.4, -9.5, 24.6), (12, 2, 23.6), 50, expo=1.35); sc.cam("buddha", (-9.6, -28.4, 22.9), (-6.7, -22.4, 21.5), 46, expo=1.5); sc.cam("gallery", (-20.5, -44.2+1.9, 7.6), (6, -41.6, 7.9), 58, expo=1.8); sc.cam("niches", (-20, -58, 6.2), (-13, -40, 9.6), 46, expo=1.6); sc.cam("stairs", (4.5, -80, 1.75), (-1, 0, 14), 50, expo=1.3); sc.cam("top", (-60, 40, 118), (0, 0, 14), 40); sc.cam("sunrise", (-22.0, 12.5, 25.6), (60, -8, 25), 46)
    sc.label("126 m across the base", (-63, -61.5, 1), (63, -61.5, 1)); sc.label("35 m high", (64, -61.5, 0), (64, -61.5, 35)); sc.label("9.9 m main stupa", (-4.95, -5, 27), (4.95, -5, 27)); sc.label("72 stupas, 3.5 m high", (-23.9, -2, 20.4), (-23.9, -2, 23.9)); sc.label("52 m round terrace", (-26.1, 0, 19.4), (26.1, 0, 19.4)); sc.label("Person, 1.6 m", (5, -67, 0), (5, -67, 1.62)); sc.write()

mat("lawnblade", "leaf", (104, 122, 62), rough=.7)
def rings0(): return stepped(*PLAN[0])
if __name__ == "__main__": build()
