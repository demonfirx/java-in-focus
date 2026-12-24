"""Shared parts for the two ninth-century temples: Buddha, stupas, pinnacles, lions, kala gates, carved bands, volcano horizon."""
import numpy as np
from .core import *
from .land import relief
from . import land

mat("andesite", "stone", (128, 122, 114), (84, 82, 80), rough=.93, bump=.8, scale=.23, p0=.55)
mat("andesiteclean", "stone", (150, 142, 130), (108, 104, 99), rough=.93, bump=.8, scale=.23, p0=.25)
mat("carved", "stone", (136, 130, 121), (92, 90, 87), rough=.92, bump=.35, scale=.30, p0=.35)
mat("floorstone", "stone", (142, 134, 122), (112, 106, 98), rough=.9, bump=.6, scale=.36, p0=.2)
mat("terrain", "terrain", (255, 255, 255), (150, 150, 150), rough=1, bump=.5, scale=6, p0=2, p1=3)
mat("terrainfar", "terrain", (255, 255, 255), (150, 150, 150), rough=1, bump=.8, scale=70, p0=2, p1=3)


def buddha(step=.026):
    """Seated figure, 1.06 m high, legs crossed, hands before the chest."""
    f = lambda p: join(.05, ell(p, (0, .02, .42), (.20, .15, .27)), ell(p, (0, .02, .60), (.235, .13, .11)), cap(p, (-.10, -.02, .13), (-.42, -.16, .10), .12, .09), cap(p, (.10, -.02, .13), (.42, -.16, .10), .12, .09), cap(p, (-.42, -.16, .09), (.10, -.30, .08), .085, .06), cap(p, (.42, -.16, .10), (-.10, -.31, .12), .085, .06),
        cap(p, (-.235, .02, .62), (-.30, -.02, .38), .07, .058), cap(p, (.235, .02, .62), (.30, -.02, .38), .07, .058), cap(p, (-.30, -.02, .38), (-.05, -.19, .44), .055, .042), cap(p, (.30, -.02, .38), (.05, -.19, .47), .055, .042), cap(p, (0, .01, .68), (0, 0, .78), .058))
    h = lambda p: join(.022, ell(p, (0, -.005, .87), (.092, .105, .125)), ell(p, (0, .01, .985), (.05, .052, .05)), cap(p, (-.093, .0, .88), (-.09, .0, .78), .015), cap(p, (.093, .0, .88), (.09, .0, .78), .015), cap(p, (0, -.102, .885), (0, -.114, .85), .010, .016))
    curls = lambda p: h(p)-.006*np.clip(np.sin(p[..., 0]*95)*np.sin(p[..., 1]*95+p[..., 2]*30)*np.sin(p[..., 2]*95), 0, 1)*(p[..., 2] > .925)
    g = Mesh().sdf(f, (-.60, -.45, -.04), (.60, .24, .80), step, "carved"); g.sdf(curls, (-.14, -.16, .75), (.14, .14, 1.06), step*.55, "carved"); return g.lathe([(.50, -.02), (.54, .03), (.50, .07), (0, .07)], "carved", 24, (0, -.08, -.03))


def lion():
    f = lambda p: join(.07, ell(p, (0, .18, .42), (.25, .32, .36)), ell(p, (0, -.10, .70), (.25, .23, .30)), ell(p, (0, -.20, 1.05), (.22, .22, .22)), ell(p, (0, -.40, 1.0), (.13, .13, .10)), cap(p, (-.17, -.22, .62), (-.19, -.34, .04), .085, .075), cap(p, (.17, -.22, .62), (.19, -.34, .04), .085, .075), ell(p, (-.25, .22, .20), (.13, .28, .20)), ell(p, (.25, .22, .20), (.13, .28, .20)), cap(p, (0, .46, .3), (0, .50, .85), .05, .06), ell(p, (-.16, -.10, 1.24), (.05, .05, .07)), ell(p, (.16, -.10, 1.24), (.05, .05, .07)))
    g = lambda p: f(p)-.018*np.clip(np.sin(p[..., 2]*48+np.abs(p[..., 0])*30), 0, 1)*(p[..., 1] > -.32)*(p[..., 2] > .72); return Mesh().sdf(g, (-.45, -.60, 0), (.45, .62, 1.4), .038, "carved").box((0, .03, -.12), (.72, 1.0, .14), "carved")


def kala():
    """Guardian face above gates and niches: bulging eyes, wide nose, teeth."""
    f = lambda p: np.maximum(join(.045, ell(p, (0, .08, .34), (.52, .20, .34)), ell(p, (0, -.12, .30), (.12, .12, .10)), *[ell(p, (s*.22, -.10, .44), (.12, .11, .11)) for s in (-1, 1)], *[cap(p, (s*.10, -.06, .60), (s*.42, -.02, .66), .045, .03) for s in (-1, 1)], *[cap(p, (s*.40, 0, .30), (s*.62, -.02, .08), .11, .07) for s in (-1, 1)], cap(p, (-.36, -.08, .14), (.36, -.08, .14), .05)), p[..., 1]-.12)
    g = lambda p: smin(f(p), np.min(np.stack([cap(p, (x, -.11, .12), (x, -.12, .02), .034, .016) for x in np.linspace(-.30, .30, 8)]), 0), .01); return Mesh().sdf(g, (-.8, -.32, -.03), (.8, .14, .80), .032, "carved")


def ratna(h=1.0, seg=24, ribs=12):
    """Ribbed, bell-like pinnacle with a point, used by the hundred on Prambanan's roofs. Height 1."""
    g = Mesh(); g.mould(rect(.46), [(0, 0), (0, .06), (-.03, .07), (-.03, .10)], "carved"); q = np.array([(.20, .10), (.235, .13), (.20, .16), (.17, .18), (.235, .25), (.262, .34), (.25, .43), (.20, .52), (.135, .58), (.10, .60), (.125, .63), (.105, .67), (.068, .72), (.052, .82), (.028, .93), (0, 1.0)]); a = np.linspace(0, 2*np.pi, seg*2+1)
    k = 1-.10*np.abs(np.cos(a*ribs/2))[None]*np.where((q[:, 1] > .19) & (q[:, 1] < .58), 1, .0)[:, None]; g.grid(np.stack([q[:, :1]*k*np.cos(a), q[:, :1]*k*np.sin(a), np.repeat(q[:, 1:], len(a), 1)], -1), "carved", closed_u=True); return Mesh().merge(g, scale=h)


def stupika(h=1.0, seg=20): return Mesh().merge(Mesh().mould(rect(.62), [(0, 0), (0, .09), (-.05, .10)], "carved").lathe([(.29, .10), (.31, .15), (.26, .19), (.275, .26), (.27, .40), (.22, .52), (.12, .585), (0, .60)], "carved", seg).box((0, 0, .58), (.17, .17, .11), "carved").lathe([(.075, .69), (.06, .82), (.03, .98), (0, 1.0)], "carved", 8, sharp=80), scale=h)


def lattice_stupa(square=False, open_top=False):
    """Perforated stupa: 3.5 m high, 3.4 m wide, stones laid so that diamond (or square) openings remain."""
    g = Mesh(); g.lathe([(1.70, 0), (1.70, .16), (1.78, .22), (1.78, .30), (1.62, .40), (1.60, .46), (1.70, .54), (1.68, .62), (1.56, .68), (1.40, .68)], "andesite", 48)
    rows, n, t = 5, 20, .17; Z = np.linspace(.68, 2.42, rows+1); r = lambda z: 1.56*np.sqrt(np.clip(1-((np.asarray(z)-.68)/2.62)**2.3, 0, 1)); k = .37 if not square else .27
    V, F, c = [], [], 0; hole = np.array([[.5-k, .5], [.5, .5-k], [.5+k, .5], [.5, .5+k]]) if not square else np.array([[.5-k, .5-k], [.5+k, .5-k], [.5+k, .5+k], [.5-k, .5+k]])
    outer = np.array([[0, .5], [0, 0], [.5, 0], [1, 0], [1, .5], [1, 1], [.5, 1], [0, 1]]) if not square else np.array([[0, 0], [1, 0], [1, 1], [0, 1]]); fr = [(0, 1, 8), (1, 2, 9), (1, 9, 8), (2, 3, 9), (3, 4, 10), (3, 10, 9), (4, 5, 10), (5, 6, 11), (5, 11, 10), (6, 7, 11), (7, 0, 8), (7, 8, 11)] if not square else [q for i in range(4) for q in ((i, (i+1) % 4, (i+1) % 4+4), (i, (i+1) % 4+4, i+4))]
    N0 = len(outer)
    for i in range(rows):
        for j in range(n):
            u = np.vstack([outer, hole]); a = (j+u[:, 0]+(i % 2)*.5)*2*np.pi/n; z = Z[i]+(Z[i+1]-Z[i])*u[:, 1]; R = r(z)
            P = np.vstack([np.c_[R*np.cos(a), R*np.sin(a), z], np.c_[(R-t)*np.cos(a), (R-t)*np.sin(a), z]]); m = len(u); f = np.array(fr); side = [q for b in range(4) for q in ((N0+b, N0+(b+1) % 4+m, N0+(b+1) % 4), (N0+b, N0+b+m, N0+(b+1) % 4+m))]; V.append(P); F.append(np.vstack([f, f[:, ::-1]+m, side])+c); c += len(P)
    g.add(np.vstack(V), np.vstack(F), "andesite")
    if not open_top:
        q = np.linspace(2.42, 2.78, 7); g.lathe([(r(2.42)-t, 2.42), (r(2.42)+.02, 2.42)]+[(r(z), z) for z in q]+[(0, 2.80)], "andesite", 40); (g.mould(rect(.86), [(0, 2.66), (0, 2.90), (.05, 2.92), (.05, 3.0)], "andesite") if not square else g.lathe([(.45, 2.66), (.45, 2.90), (.50, 2.93), (.50, 3.0), (0, 3.0)], "andesite", 8, sharp=1)); g.lathe([(.27, 3.0), (.24, 3.22), (.16, 3.48), (.13, 3.5), (0, 3.5)], "andesite", 8, sharp=1)
    return g


def band(g, ring, z0, z1, mats, long=2.7, out=.03, skip=0):
    """Carved panels along a wall."""
    P = offset(ccw(ring), out); k = 0
    for a, b in zip(P, np.roll(P, -1, 0)):
        L = np.linalg.norm(b-a); n = max(1, round(L/long))
        if L < .8: continue
        for i in range(n):
            p, q = a+(b-a)*i/n, a+(b-a)*(i+1)/n; c = (p+q)/2; k += 1
            if skip and min(abs(c)) < skip: continue
            f = min(1, L/n/long); g.add([[*p, z0], [*q, z0], [*q, z1], [*p, z1]], [[0, 1, 2], [0, 2, 3]], mats[(k*7+k//3) % len(mats)], UV=np.array([[0, 0], [f, 0], [f, 1], [0, 1]], float))


def reliefs(sc, n=5, tag="rl", wide=4.0, base=(124, 119, 111)):
    out = []
    for k in range(n): out.append(mat(f"{tag}{k}", "tex", (255, 255, 255), rough=.92, bump=1, scale=.10, p0=.5, tex=sc.image(relief(100+k, 768, int(768/wide), wide, base=base))))
    return out


def smoothstep(a, b, x): x = np.clip((x-a)/(b-a), 0, 1); return x*x*(3-2*x)
def vnoise(x, y, seed=0):
    X, Y = np.floor(x).astype(int), np.floor(y).astype(int); fx, fy = x-X, y-Y; fx, fy = fx*fx*(3-2*fx), fy*fy*(3-2*fy)
    def h(i, j): q = (i*374761393+j*668265263+seed*974711) & 0xffffffff; q = ((q ^ (q >> 13))*1274126177) & 0xffffffff; return ((q ^ (q >> 16)) & 0xffffff)/0xffffff
    return ((h(X, Y)*(1-fx)+h(X+1, Y)*fx)*(1-fy)+(h(X, Y+1)*(1-fx)+h(X+1, Y+1)*fx)*fy)*2-1
def fbm(x, y, o=5, seed=0): return sum(vnoise(x*2.03**i+i*13.7, y*2.03**i-i*7.1, seed+i)*.5**(i+1) for i in range(o))


class Dem:
    """Real elevation around a point, in local metres."""
    def __init__(self, name, lat0, lon0, fix=True):
        d = np.load(ROOT/"data"/"raw"/f"{name}.npz"); self.h = d["h"].astype(float); self.rgb = d["rgb"].astype(float)/255; s, w, n, e = d["bbox"]; self.kx = 111320*math.cos(math.radians(lat0)); self.lat0, self.lon0 = lat0, lon0
        self.x0, self.x1, self.y0, self.y1 = (w-lon0)*self.kx, (e-lon0)*self.kx, (s-lat0)*110574, (n-lat0)*110574; from scipy.ndimage import median_filter
        if fix: bad = (self.h < -30) | (np.abs(self.h-median_filter(self.h, 9)) > 260); self.h = self.fill(self.h, bad)
    @staticmethod
    def fill(h, bad):
        from scipy.interpolate import griddata
        if not bad.any(): return h
        from scipy.ndimage import binary_dilation, distance_transform_edt; bad = binary_dilation(bad, iterations=2); i = distance_transform_edt(bad, return_distances=False, return_indices=True); return np.where(bad, h[tuple(i)], h)
    def at(self, x, y, a=None, order=1):
        from scipy.ndimage import map_coordinates
        a = self.h if a is None else a; x, y = np.broadcast_arrays(np.asarray(x, float), np.asarray(y, float))
        if x.ndim == 0: return self.at(x[None], y[None], a, order)[0]
        H, W = a.shape[:2]; c = [(self.y1-np.asarray(y))/(self.y1-self.y0)*H-.5, (np.asarray(x)-self.x0)/(self.x1-self.x0)*W-.5]
        return map_coordinates(a, c, order=order, mode="nearest") if a.ndim == 2 else np.stack([map_coordinates(a[..., k], c, order=1, mode="nearest") for k in range(3)], -1)


def land_color(z, slope, x, y, scale=600, low=(74, 96, 44), high=(56, 78, 42), rock=(112, 104, 94), dry=(126, 124, 74), treeline=(2000, 2500)):
    n = fbm(x/scale, y/scale, 5)[..., None]; c = np.array(low)*(.5-n*.9)+np.array(dry)*(.5+n*.9); c = c+(np.array(high)-c)*smoothstep(.12, .4, slope)[..., None]; r = np.maximum(smoothstep(.75, 1.15, slope), smoothstep(*treeline, z+n[..., 0]*350))[..., None]; return np.clip((c+(np.array(rock)-c)*r)/255, 0, 1)**1.1


def horizon(sc, name, lat0, lon0, z0, hole, step, half, m="terrainfar", **kw):
    """Distant country from the elevation tiles, with a hole where the detailed ground lies."""
    D = Dem(name, lat0, lon0); x = np.arange(max(-half, D.x0+100), min(half, D.x1-100), step); y = np.arange(max(-half, D.y0+100), min(half, D.y1-100), step); X, Y = np.meshgrid(x, y); Z = D.at(X, Y, order=3); gy, gx = np.gradient(Z, step); C = land_color(Z, np.hypot(gx, gy), X, Y, 2200, **kw)
    r = np.hypot(X, Y); Zs = Z-z0; Zs = np.where(r < hole, np.minimum(Zs, 0)-30, Zs); P = np.stack([X, Y, Zs], -1); sc.put(Mesh().grid(P, m, C=C)); return D


def ground(f, half, step, m, color, cut=None):
    x = np.arange(-half, half+step/2, step); X, Y = np.meshgrid(x, x); Z = f(X, Y); gy, gx = np.gradient(Z, step); g = Mesh().grid(np.stack([X, Y, Z], -1), m, C=color(X, Y, Z, np.hypot(gx, gy))); return g


def drape(mesh, f, lift=0):
    """Lay a flat mesh over the ground."""
    out = Mesh()
    for V, F, N, UV, C, m in mesh.parts: V = V.copy(); V[:, 2] += f(V[:, 0], V[:, 1])+lift; out.parts.append((V, F, None, UV, C, m))
    return out
