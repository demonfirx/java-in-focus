"""Ground, paths, lawns and forests from OpenStreetMap shapes, plus carved relief pictures drawn by formula."""
import numpy as np
import shapely
from shapely.geometry import Polygon, LineString, MultiPolygon, Point
from shapely.ops import unary_union
from .core import *
from . import life

mat("asphalt", "ground", (74, 74, 76), (92, 91, 90), rough=.9, scale=1.5)
mat("lawn", "ground", (84, 108, 44), (112, 126, 58), rough=.95, bump=.6, scale=.35)
mat("lawndry", "ground", (110, 116, 60), (138, 132, 80), rough=.95, bump=.6, scale=.35)
mat("woodfloor", "ground", (72, 84, 42), (96, 88, 58), rough=.95, bump=.6, scale=.5)
mat("dirt", "ground", (150, 128, 98), (124, 104, 78), rough=.95, bump=.7, scale=.4)
mat("curb", "plain", (176, 172, 162), rough=.85, scale=.6)
mat("paveL", "paving", (172, 164, 150), (142, 135, 124), rough=.7, bump=.8, scale=.6, p0=1)
mat("pond", "water", (30, 74, 70), rough=.05, bump=.35, scale=.8)


def shapes(S, test, clip=None, buf=None):
    out = []
    for t, P in S:
        w = test(t)
        if not w or len(P) < 2: continue
        closed = len(P) > 3 and np.allclose(P[0], P[-1])
        g = LineString(P).buffer(w/2, cap_style=2, join_style=2) if buf else Polygon(P) if closed else None
        if g is None: continue
        g = shapely.make_valid(g)
        out.append(g)
    g = unary_union(out) if out else Polygon(); return g if clip is None else g.intersection(clip)


def polys(g):
    if g.is_empty: return []
    if g.geom_type == "Polygon": return [g]
    return [p for q in getattr(g, "geoms", []) for p in polys(q)]


def slab(mesh, g, z0, z1, m, side="curb"):
    for p in polys(g):
        if p.area < .3: continue
        p = shapely.simplify(p, .05); 
        for q in polys(p):
            mesh.poly(q.exterior.coords[:-1], z1, m, [h.coords[:-1] for h in q.interiors])
            if side:
                mesh.mould(q.exterior.coords, [(0, z0), (0, z1)], side, cap=False)
                for h in q.interiors: r = ccw(h.coords)[::-1]; n = len(r); V = np.stack([np.c_[r, np.full(n, z0)], np.c_[np.roll(r, -1, 0), np.full(n, z0)], np.c_[np.roll(r, -1, 0), np.full(n, z1)], np.c_[r, np.full(n, z1)]], 1).reshape(-1, 3); i = np.arange(n)*4; mesh.add(V, np.r_[np.c_[i, i+1, i+2], np.c_[i, i+2, i+3]], side)


def scatter(g, step, rng, jitter=.42):
    x0, y0, x1, y1 = g.bounds; X, Y = np.meshgrid(np.arange(x0, x1, step), np.arange(y0, y1, step)); P = np.c_[X.ravel(), Y.ravel()]+rng.uniform(-jitter, jitter, (X.size, 2))*step; shapely.prepare(g)
    return P[shapely.contains_xy(g, P[:, 0], P[:, 1])]


class Forest:
    """A few grown trees, copied many times with their own turn, size and colour."""
    def __init__(self, dens=70, leaf=.36):
        self.T = [life.tree(3, 13, 5.5, .32, .30, "leaf", leaf, dens), life.tree(8, 15, 6.5, .40, .28, "leafdark", leaf, dens), life.tree(21, 11, 5, .26, .30, "leaflight", leaf, dens), life.tree(34, 17, 6, .42, .36, "leafdark", leaf, dens)]
        self.P = [life.palm(2, 11), life.palm(5, 13)]
    def plant(self, sc, pts, rng, size=(.7, 1.15), palms=.0, z=0):
        pts = np.asarray(pts, float)
        if not len(pts): return
        pts = pts if pts.shape[1] == 3 else np.c_[pts, np.full(len(pts), z)]; pool = self.T+self.P; pr = np.r_[np.full(4, (1-palms)/4), np.full(2, palms/2)]; w = rng.choice(6, len(pts), p=pr)
        for k in range(6):
            q = pts[w == k]
            if len(q): s = rng.uniform(*size, len(q)); g = rng.uniform(.72, 1.22, (len(q), 1)); sc.put(pool[k], q, rng.uniform(0, 360, len(q)), np.c_[s*rng.uniform(.9, 1.1, len(q)), s, s*rng.uniform(.88, 1.12, len(q))], np.c_[g*rng.uniform(.85, 1.25, (len(q), 1)), g, g*rng.uniform(.7, 1.1, (len(q), 1))])


# ------------------------------------------------------------ carved panels: depth pictures built from simple distances
def relief(seed, w=1024, h=384, wide=4.0, people=7, base=(150, 146, 138), frame=True):
    """A stone panel with standing, seated and kneeling figures, trees, a pavilion and an elephant. Depth goes into the alpha channel."""
    rng = np.random.default_rng(seed); hi = wide*h/w; X, Y = np.meshgrid(np.linspace(0, wide, w), np.linspace(hi, 0, h)); D = np.zeros_like(X)
    def bump(d, k, r): nonlocal D; D = np.maximum(D, k*np.sqrt(np.clip(1-np.clip((d+r)/r, 0, 1)**2, 0, 1))*(d < 0))
    E = lambda cx, cy, rx, ry: (np.sqrt(((X-cx)/rx)**2+((Y-cy)/ry)**2)-1)*min(rx, ry)
    def C(ax, ay, bx, by, r):
        dx, dy = bx-ax, by-ay; t = np.clip(((X-ax)*dx+(Y-ay)*dy)/(dx*dx+dy*dy+1e-9), 0, 1); return np.hypot(X-ax-t*dx, Y-ay-t*dy)-r
    S_ = [1.0]
    def limb(P, r, k):   # tapered, rounded limb through several joints
        for (ax, ay), (bx, by), ra, rb in zip(P[:-1], P[1:], r[:-1], r[1:]):
            dx, dy = bx-ax, by-ay; t = np.clip(((X-ax)*dx+(Y-ay)*dy)/(dx*dx+dy*dy+1e-9), 0, 1); q = (ra+(rb-ra)*t)*S_[0]; d = np.hypot(X-ax-t*dx, Y-ay-t*dy); np.maximum(D, k*np.sqrt(np.clip(1-(d/q)**2, 0, 1)), out=D)
    def figure(x, z, s, pose):
        S_[0] = s; f = rng.choice([-1, 1]); q = lambda a, b: (x+f*a*s, z+b*s); sway = rng.uniform(.012, .032)
        if pose == 0:   # standing with the weight on one leg, long cloth between the legs
            limb([q(-.035-sway, .47), q(-.045-sway, .26), q(-.035, .03)], [.054, .040, .024], .62); limb([q(.040-sway, .47), q(.075, .27), q(.065, .03)], [.054, .040, .024], .66); limb([q(-.035, .02), q(.0, .012)], [.018, .012], .6); limb([q(.065, .02), q(.105, .012)], [.018, .012], .6); limb([q(.0, .44), q(.012, .16)], [.022, .012], .74); y = .0; hx = -sway
        elif pose == 1: limb([q(-.15, .05), q(.0, .07), q(.15, .05)], [.040, .058, .040], .62); limb([q(-.13, .035), q(.08, .03)], [.030, .024], .74); y = -.42; hx = 0
        else: limb([q(.0, .13), q(.11, .16), q(.10, .02)], [.055, .042, .026], .62); limb([q(.0, .11), q(-.10, .035), q(-.02, .02)], [.055, .038, .024], .66); y = -.36; hx = 0
        limb([q(hx, y+.50), q(hx, y+.53)], [.066, .058], .66); limb([q(hx*.6, y+.56), q(.0, y+.68), q(.0, y+.74)], [.044, .066, .058], .72); limb([q(-.078, y+.755), q(.078, y+.755)], [.034, .034], .66); limb([q(.0, y+.78), q(.005, y+.83)], [.024, .024], .6)
        limb([q(.008, y+.865), q(.010, y+.895)], [.037, .040], .90); limb([q(.010, y+.925), q(.008, y+.975), q(.006, y+1.0)], [.036, .025, .010], .84); limb([q(-.036, y+.93), q(.054, y+.93)], [.012, .012], .95); [limb([q(e, y+.865), q(e, y+.835)], [.012, .009], .8) for e in (-.036, .046)]
        limb([q(hx-.062, y+.505), q(hx+.062, y+.505)], [.013, .013], .86); limb([q(-.045, y+.765), q(.0, y+.715), q(.045, y+.765)], [.009, .011, .009], .90)
        a = rng.uniform(-.10, .22); limb([q(.092, y+.755), q(.135, y+.61), q(.205, y+.62+a)], [.029, .024, .016], .78); limb([q(.205, y+.62+a), q(.215, y+.655+a)], [.017, .010], .82)
        if rng.uniform() < .5: limb([q(-.092, y+.755), q(-.145, y+.62), q(-.10, y+.52)], [.029, .024, .016], .74)
        else: limb([q(-.092, y+.755), q(-.120, y+.62), q(-.130, y+.48)], [.029, .023, .016], .74)
        if rng.uniform() < .25: D[:] = np.maximum(D, .26*(np.abs(np.hypot((X-x-.01*f*s), (Y-z-(y+.90)*s))-.095*s) < .010*s))
        if rng.uniform() < .35: t = q(.215, y+.67+a); limb([(t[0], z+.04*s), (t[0], t[1]+.12*s)], [.007, .007], .5); limb([(t[0], t[1]+.12*s), (t[0], t[1]+.20*s)], [.03, .006], .62)
    def plant(x, s):
        bump(C(x, .08*hi, x, .5*s, .025*s), .4, .03*s)
        for i in range(26): a = rng.uniform(0, 6.28); r = np.sqrt(rng.uniform())*.24*s; bump(E(x+r*np.cos(a), .68*s+r*np.sin(a)*1.1, .05*s, .035*s), .45, .04*s)
    x = .25
    while x < wide-.25:
        k = rng.uniform()
        if k < .16: plant(x, hi*.92); x += .32*hi
        elif k < .26:   # small pavilion
            s = hi*.85
            for q in (-.26, .26): bump(C(x+.3*s+q*s, .08*hi, x+.3*s+q*s, .58*s, .022*s), .5, .03*s)
            for j in range(4): bump(C(x+.3*s-(.36-.09*j)*s, (.62+.07*j)*s, x+.3*s+(.36-.09*j)*s, (.62+.07*j)*s, .03*s), .55, .035*s)
            figure(x+.3*s, .1*hi, .62*s, 1); x += .72*s
        elif k < .32:   # elephant
            s = hi*.62; bump(E(x+.32*s, .52*s, .34*s, .24*s), .75, .2*s); bump(E(x+.70*s, .62*s, .17*s, .17*s), .85, .14*s); bump(C(x+.84*s, .58*s, x+.88*s, .2*s, .045*s), .7, .05*s); bump(E(x+.60*s, .60*s, .08*s, .13*s), .95, .05*s)
            for q in (.08, .22, .44, .58): bump(C(x+q*s, .1*s, x+q*s, .4*s, .06*s), .65, .06*s)
            x += 1.02*s
        else: figure(x+.16*hi, .08*hi, hi*rng.uniform(.76, .86), int(rng.choice(3, p=[.62, .22, .16]))); x += hi*rng.uniform(.30, .40)
    if frame: e = np.minimum(np.minimum(X, wide-X), np.minimum(Y, hi-Y)); D = np.where(e < .05*hi, .9, D*(e > .065*hi)); D = np.where((Y < .08*hi) & (e >= .05*hi), .42, D)
    from scipy.ndimage import gaussian_filter
    G = gaussian_filter(rng.normal(size=D.shape), 3)*1.6+gaussian_filter(rng.normal(size=D.shape), 14)*6; ao = gaussian_filter(D, 7)-D; k = np.clip(.80+D*.30-np.clip(ao, 0, 1)*.95+G*.10, .2, 1.25)[..., None]
    return np.dstack([np.clip(np.array(base)*np.sqrt(k), 0, 255), np.clip(gaussian_filter(D, .8)*225+G*7+12, 0, 255)]).astype(np.uint8)
