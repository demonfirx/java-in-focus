"""Prambanan, Central Java. Positions follow the mapped plan; heights 47 m (Shiva), 33 m (Brahma, Vishnu), 25 m (vahana), 14 m (apit and pervara)."""
import numpy as np
from .core import *
from . import land, life
from .land import *
from .stone import *


def rim(ring, step, ends=True):
    """Points along a stepped cornice: every outer corner, plus evenly spaced ones between."""
    P = ccw(ring); out = []; n = len(P)
    for i in range(n):
        a, b, c = P[i-1], P[i], P[(i+1) % n]; e, f = b-a, c-b
        if e[0]*f[1]-e[1]*f[0] > 0 and ends: out.append(b)
        L = np.linalg.norm(f); k = int(L/step)
        for j in range(1, k): out.append(b+f*j/k)
        if k == 1 and L > step*1.5: out.append(b+f/2)
    return np.array(out)


class Temple:
    """One recipe for every tower: terrace, carved body, stepped roof with rows of ratna, tall crown."""
    def __init__(self, R, seed=0): self.R = R; self.g = Mesh(); self.ratna = []; self.seed = seed
    def stones(self, pts, z, h): self.ratna += [(x, y, z, h) for x, y in pts]
    def shrine(self, w, h, z, y, a):
        """Niche with a kala face, standing proud of a wall."""
        g = Mesh(); d = .32*w
        for s in (-1, 1): g.box((s*w*.42, 0, 0), (w*.16, d*2, h*.62), "carved")
        g.box((0, d*.55, 0), (w*.7, d*.5, h*.62), "dark"); g.merge(FIG, (0, -d*.10, h*.02), 0, h*.52)
        for i, k in enumerate((1.12, .92, .70, .46)): g.box((0, 0, h*(.62+.085*i)), (w*k, d*(2.2-.25*i), h*.086), "carved")
        g.merge(KALA, (0, -d*1.05, h*.56), 0, w*.66); self.ratna += [(*(rot(a) @ np.array([0, -y, 0]))[:2], z+h*.96, h*.34)]; self.g.merge(g, rot(a) @ np.array([0, -y, z]), a)
    def body(self, half, steps, z0, z1, two=False):
        r = stepped(half, steps); H = z1-z0; f = min(.16*H, 1.8); self.g.mould(r, [(.10*half, z0), (.10*half, z0+f*.4), (.07*half, z0+f*.5), (.09*half, z0+f*.62), (.03*half, z0+f*.85), (0, z0+f)]+([(0, z0+.50*H), (.03*half, z0+.51*H), (.05*half, z0+.53*H), (.05*half, z0+.56*H), (0, z0+.58*H)] if two else [])+[(0, z1-.12*H), (.04*half, z1-.10*H), (.04*half, z1-.07*H), (.10*half, z1-.03*H), (.10*half, z1)], "andesite"); return r
    def tower(self, T, plan, base_h, body, body_top, tiers, crown, step, two=False, stairs=(0, 1, 2, 3), rail=True):
        g = self.g; h, s = plan; r = stepped(h, s); u = T/47
        g.mould(r, [(.55*u, 0), (.55*u, .35*u), (.35*u, .5*u), (.15*u, .75*u), (0, .85*u), (0, base_h-.5*u), (.2*u, base_h-.35*u), (.35*u, base_h-.15*u), (.35*u, base_h)], "andesite", cap=False); g.poly(offset(r, .3*u), base_h, "floorstone")
        if base_h > 1.6: band(g, r, .95*u, base_h-.6*u, self.R, long=2.2, skip=0)
        if rail:
            p = 1.15*u; g.mould(r, [(.2*u, base_h), (.2*u, base_h+p), (.32*u, base_h+p+.05), (.32*u, base_h+p+.2*u), (-.35*u, base_h+p+.2*u), (-.35*u, base_h)], "andesite", cap=False); q = rim(offset(r, -.02*u), 1.75*u); q = q[np.abs(q).min(1) > 2.1*u]; self.stones(q, base_h+p+.2*u, 1.85*u)
        bh, bs = body; b = self.body(bh, bs, base_h, body_top, two)
        if body_top-base_h > 5: band(g, b, base_h+.17*(body_top-base_h)+.1, base_h+.17*(body_top-base_h)+1.3*u, self.R, long=1.9*u+.4)
        out = bh+bs[-1][1]; H = body_top-base_h
        for a in range(4):
            self.shrine(bs[-1][0]*1.35, H*(.62 if two else .74), base_h+.02, out+.15*u, 90*a)
            for s2 in (-1, 1):
                if two: self.g.merge(self.small(1.5*u, H*.30), rot(90*a) @ np.array([s2*(bs[0][0]+bs[-1][0])/2, -(bh+bs[0][1])-.02, base_h+.60*H]), 90*a); self.g.merge(self.small(1.5*u, H*.28), rot(90*a) @ np.array([s2*(bs[0][0]+bs[-1][0])/2, -(bh+bs[0][1])-.02, base_h+.19*H]), 90*a)
        z = body_top; self.stones(rim(offset(b, -.02*bh), step), z, step*1.35)
        for i, (k, hh) in enumerate(tiers):   # roof tiers
            q = stepped(bh*k, [(w*k, o*k) for w, o in bs]); m = bh*k; g.mould(q, [(.05*m, z), (.05*m, z+.12*hh), (0, z+.2*hh), (0, z+.68*hh), (.06*m, z+.76*hh), (.06*m, z+.84*hh), (.13*m, z+.92*hh), (.13*m, z+hh)], "andesite"); y = (bh+bs[-1][1])*k
            for a in range(4): self.shrine(bs[-1][0]*k*1.25, hh*1.02, z+.08*hh, y+.03, 90*a)
            z += hh; self.stones(rim(offset(q, -.02*m), step*(.55+.45*k)), z, step*1.35*(.45+.55*k))
        g.mould(rect(crown*1.12), [(0, z), (0, z+.10*(T-z)), (-.06*crown, z+.12*(T-z))], "andesite"); z += .10*(T-z); g.merge(ratna(1, 40, 16), (0, 0, z), 0, (crown*2.0, crown*2.0, T-z))
        for a in stairs:   # stairs with curled rails and a gate
            run = base_h*1.05; n = max(5, round(base_h/.26)); y0 = h+s[-1][1]+.3*u; w = 2.3*u+.5
            for k in range(n): g.box(rot(90*a) @ np.array([0, -(y0+run-(k+.5)*run/n), 0]), (w, run/n+.02, base_h*(k+1)/n), "floorstone", 90*a)
            g.box(rot(90*a) @ np.array([0, -y0+.6*u, 0]), (w, 1.6*u, base_h+.02), "floorstone", 90*a)
            for q in (-1, 1): c = np.array([[y0+run+.2*u, 0], [y0-.2*u, 0], [y0-.2*u, base_h+1.1*u], [y0+.5*u, base_h+1.0*u], [y0+run+.2*u, .9*u]]); g.merge(Mesh().prism(c, -.28*u, .28*u, "carved"), rot(90*a) @ np.array([q*(w/2+.26*u), 0, 0]), matrix=rot(90*a) @ np.array([[0, 0, 1.], [-1, 0, 0], [0, 1, 0]])); g.merge(LION, rot(90*a) @ np.array([q*(w/2+.26*u), -(y0+run+.75*u), .10]), 90*a, .95*u+.1)
            if rail:
                y = y0-.35*u; hh = 3.0*u
                for q in (-1, 1): g.box(rot(90*a) @ np.array([q*1.55*u, -y, base_h]), (.75*u, 1.3*u, hh), "carved", 90*a)
                for i, k in enumerate((4.3, 3.5, 2.6, 1.7)): g.box(rot(90*a) @ np.array([0, -y, base_h+hh+.55*u*i]), (k*u, (1.7-.2*i)*u, .56*u), "carved", 90*a)
                g.merge(KALA, rot(90*a) @ np.array([0, -y-.75*u, base_h+hh-.35*u]), 90*a, 1.6*u); p = rot(90*a) @ np.array([0, -y, 0]); self.ratna.append((p[0], p[1], base_h+hh+2.2*u, 2.3*u)); self.ratna += [((rot(90*a) @ np.array([q*1.7*u, -y, 0]))[0], (rot(90*a) @ np.array([q*1.7*u, -y, 0]))[1], base_h+hh+.55*u, 1.5*u) for q in (-1, 1)]
        return self
    def small(self, w, h):
        g = Mesh(); d = .16*w; [g.box((s*w*.42, -d, 0), (w*.16, d*2, h*.66), "carved") for s in (-1, 1)]; g.box((0, -d*.2, 0), (w*.7, d*.5, h*.66), "dark"); g.merge(FIG, (0, -d*.6, h*.02), 0, h*.56); [g.box((0, -d, h*(.66+.09*i)), (w*k, d*(2.4-.3*i), h*.09), "carved") for i, k in enumerate((1.12, .84, .5))]; return g
    def place(self, sc, at, turn=0, z=0):
        global RAT; at = np.atleast_2d(at); n = len(at); sc.put(self.g, np.c_[at, np.full(n, z)], np.broadcast_to(turn, n)); q = np.array(self.ratna); T = np.broadcast_to(turn, n)
        P = np.vstack([np.c_[(q[:, :2] @ rot(t)[:2, :2].T)+a, q[:, 2]+z] for a, t in zip(at, T)]); s = np.tile(q[:, 3], n); sc.put(RAT, P, 0, np.c_[s, s, s])


mat("dark", "stone", (52, 49, 46), (36, 34, 33), rough=.95, bump=.4, scale=.25)
def figure():
    f = lambda p: join(.03, ell(p, (0, 0, .58), (.13, .09, .17)), ell(p, (0, 0, .40), (.12, .09, .10)), cap(p, (-.06, 0, .38), (-.07, 0, .03), .06, .045), cap(p, (.06, 0, .38), (.07, 0, .03), .06, .045), cap(p, (-.14, 0, .68), (-.19, -.03, .46), .04, .03), cap(p, (.14, 0, .68), (.18, -.08, .52), .04, .03), ell(p, (0, -.01, .84), (.065, .07, .09)), ell(p, (0, 0, .95), (.05, .05, .07)))
    return Mesh().sdf(f, (-.3, -.2, 0), (.3, .2, 1.05), .036, "carved")
mat("andesite", "stone", (112, 107, 101), (70, 69, 69), rough=.93, bump=.8, scale=.23, p0=.5); mat("carved", "stone", (118, 113, 106), (76, 75, 74), rough=.92, bump=.35, scale=.30, p0=.35)
KALA = kala(); LION = lion(); FIG = figure(); RAT = ratna(1, 14, 12)


def build():
    sc = Scene("prambanan"); rng = np.random.default_rng(4); LAT, LON = -7.75204, 110.49147; S = osm("osm_pram", LAT, LON); R = reliefs(sc, 6, "pr", 3.0, (108, 104, 98))
    sc.env = ["sun 254 24", "sky 0.86 1.7 0.55 1.0 12.4", "fog 0.00009 260 -10"]; C = np.array([-14.2, 2.4])
    shiva = Temple(R).tower(47, (13.2, [(9.6, 1.5), (5.4, 3.05)]), 3.6, (8.4, [(6.0, 1.1), (3.3, 2.5)]), 18.2, [(.86, 5.6), (.68, 5.0), (.51, 4.4), (.36, 3.6)], 3.5, 1.9, two=True); shiva.place(sc, (-31.8, 4.5), 90)
    side = Temple(R).tower(33, (8.8, [(6.4, 1.05), (3.6, 2.1)]), 2.8, (5.5, [(3.9, .75), (2.2, 1.7)]), 12.8, [(.86, 3.9), (.68, 3.5), (.51, 3.0), (.36, 2.5)], 2.4, 1.45, two=True, stairs=(0,)); side.place(sc, [(-33.0, 41.1), (-32.0, -32.4)], 90)
    vah = Temple(R).tower(25, (6.0, [(4.2, .55), (2.3, 1.0)]), 2.2, (4.1, [(2.9, .5), (1.6, 1.15)]), 9.9, [(.84, 3.0), (.64, 2.6), (.46, 2.2)], 2.0, 1.2, stairs=(0,)); vah.place(sc, [(16.4, 4.3), (17.2, -32.7), (16.8, 41.7)], -90)
    small = Temple(R).tower(14, (2.9, [(2.0, .30), (1.2, .55)]), 1.35, (2.15, [(1.5, .25), (.85, .55)]), 6.0, [(.82, 1.8), (.60, 1.55), (.42, 1.3)], 1.15, .82, stairs=(0,), rail=False); small.place(sc, [(-5.8, -42.6), (-6.0, 49.2)], [180, 0])
    # 224 pervara in four square rings of 44, 52, 60 and 68: spacing 11.2 m, measured from the mapped ones
    P, T = [], []
    for k in range(4):
        m = 12+2*k; h = 11.2*(m-1)/2; t = np.linspace(-h, h, m)[:-1]
        for a in range(4): q = np.c_[t, np.full(m-1, -h)] @ rot(90*a)[:2, :2].T; P.append(q+C); T.append(np.full(m-1, 90*a))
    P, T = np.vstack(P), np.concatenate(T); assert len(P) == 224; up = np.zeros(224, bool)
    for x, y in ((67, 63.7), (47.6, -59.5), (67, -8.8), (-19.8, 63.7), (-76, -59), (47.6, 41)): up[np.argmin(np.hypot(*(P-[x, y]).T))] = True
    small.place(sc, P[up], T[up]); ruins = [Mesh() for _ in range(4)]
    for i, g in enumerate(ruins):
        g.mould(stepped(2.9, [(2.0, .30), (1.2, .55)]), [(.2, 0), (.2, .25), (0, .4), (0, 1.0), (.15, 1.15), (.15, 1.3)], "andesite")
        for x in np.arange(-2.1, 2.2, .7):
            for y in np.arange(-2.1, 2.2, .45):
                lvl = int(max(0, rng.normal([.3, 1.2, 2.2, .1][i], .9)))*(max(abs(x), abs(y)) > 1.1)
                for k in range(min(lvl, 5)): g.box((x+rng.uniform(-.03, .03), y+rng.uniform(-.03, .03), 1.3+.3*k), (.66, .42, .3), "andesite", rng.uniform(-3, 3))
    w = rng.integers(0, 4, 224); [sc.put(g, np.c_[P[~up & (w == k)], np.zeros((~up & (w == k)).sum())], T[~up & (w == k)]) for k, g in enumerate(ruins)]
    block = [Mesh().box((0, 0, 0), s, "andesite") for s in ((.62, .40, .27), (.45, .36, .25), (.8, .42, .30), (.36, .36, .36))]; q = np.repeat(P[~up], 46, 0); a = rng.uniform(0, 6.28, len(q)); r = 3.9+np.abs(rng.normal(size=len(q)))*.75; q = q+np.c_[np.cos(a), np.sin(a)]*r[:, None]; w = rng.integers(0, 4, len(q)); [sc.put(b, np.c_[q[w == k], np.where(rng.uniform(size=(w == k).sum()) < .25, .26, 0)], rng.uniform(0, 360, (w == k).sum())) for k, b in enumerate(block)]
    # yard, walls, gates, lawns, paths
    G = Mesh(); yard = rect(112.3, 110.8, C); G.mould(yard, [(.6, -.5), (.6, .15), (.3, .25)], "andesite", cap=False); G.poly(offset(ccw(yard), .3), .06, "floorstone")
    for a in range(4):
        L = 55.8; M = rot(90*a)
        for s in (-1, 1): m = Mesh().mould(rect(L-3.2, .9, (s*(L+3.2)/2, 0)), [(.12, 0), (.12, .3), (0, .4), (0, 1.6), (.15, 1.75), (.15, 2.0)], "andesite"); G.merge(m, M @ np.array([0, -55.4, 0])+[*C, 0], 90*a)
        for s in (-1, 1): G.box(M @ np.array([s*2.4, -55.4, 0])+[*C, 0], (1.5, 2.6, 4.2), "carved", 90*a)
        for i, k in enumerate((6.6, 5.4, 4.0, 2.6)): G.box(M @ np.array([0, -55.4, 4.2+.62*i])+[*C, 0], (k, 2.8-.3*i, .63), "carved", 90*a)
        G.merge(KALA, M @ np.array([0, -56.7, 3.9])+[*C, 0], 90*a, 2.0); sc.put(RAT, [M @ np.array([x, -55.4, z])+[*C, 0] for x, z in ((0, 6.65), (-2.5, 4.8), (2.5, 4.8))], 0, np.array([[2.6]*3, [1.7]*3, [1.7]*3]))
        out = Polygon(rect(225)).difference(Polygon(rect(223.4)))
    slab(G, shapely.affinity.translate(out, *C), -.1, .75, "andesite", "andesite"); wd = dict(footway=3.2, service=5.5, residential=6, path=1.8, steps=4); path = shapes(S, lambda t: wd.get(t.get("highway")), buf=True).difference(Polygon(yard)); slab(G, path, -.1, .05, "floorstone", None); sc.put(G)
    hill = lambda x, y: -.03+.9*fbm(x/70, y/70, 4)*smoothstep(125, 190, np.hypot(x-C[0], y-C[1])); grass = lambda X, Y, Z, s: np.clip((np.array([104, 112, 62])+np.array([40, 16, 16])*(fbm(X/19, Y/19, 5)*1.7)[..., None])/255, 0, 1)
    sc.put(ground(hill, 1000, 4, "terrain", grass)); horizon(sc, "merapi", LAT, LON, 158, 960, 130, 42000); F = Forest(); wood = shapes(S, lambda t: t.get("natural") == "wood").difference(unary_union([path.buffer(2), shapely.affinity.translate(Polygon(rect(238)), *C)])); q = scatter(wood, 8.5, rng); F.plant(sc, np.c_[q, hill(*q.T)], rng, (.6, 1.0), .06)
    q = rng.uniform(-1, 1, (15000, 2))*2700; r = np.hypot(*q.T); d = fbm(q[:, 0]/190, q[:, 1]/190, 4); q = q[(r > 330) & (d > 0)]; F.plant(sc, np.c_[q, np.zeros(len(q))], rng, (.7, 1.15), .3)
    free = Polygon(yard).buffer(-3).difference(unary_union([Polygon(rect(w, w, c)) for w, c in ((42, (-31.8, 4.5)), (29, (-33, 41)), (29, (-32, -32.4)), (20, (16.4, 4.3)), (20, (17.2, -32.7)), (20, (16.8, 41.7)), (10, (-5.8, -42.6)), (10, (-6, 49.2)))])); q = scatter(free, 4.4, rng); q = q[np.hypot(q[:, 0]+4, q[:, 1]+20) > 8]; life.crowd(sc, np.c_[q, np.full(len(q), .06)][rng.uniform(size=len(q)) < .30], rng); q = scatter(path.intersection(Polygon(rect(300))), 4, rng); life.crowd(sc, np.c_[q, np.full(len(q), .05)][rng.uniform(size=len(q)) < .2], rng)
    lawn = scatter(shapely.box(60, -140, 112, -92).difference(unary_union([Polygon(rect(8.5, 8.5, p)) for p in P]+[path])), .30, rng); tf = [life.tuft(i, 40, .13, .1) for i in range(4)]; w = rng.integers(0, 4, len(lawn)); [sc.put(tf[k], np.c_[lawn[w == k], hill(*lawn[w == k].T)], rng.uniform(0, 360, (w == k).sum()), 1, [[1, .95, .8]]) for k in range(4)]
    sc.orbit((-22, 4, 17), 150, 48, 48, 200, 32); sc.cam("hero", (22, -158, 24), (-22, 8, 17), 34); sc.cam("west", (-128, -118, 26), (-18, 6, 16), 34); sc.cam("court", (-4, -20, 1.75), (-31, 5, 19), 62, expo=1.7); sc.cam("shiva", (-66, -22, 13), (-32, 4.5, 21), 50); sc.cam("roof", (-52, -8, 33), (-32, 4.5, 33), 46); sc.cam("ruins", (62, -100, 2.2), (20, -40, 9), 48, expo=1.5); sc.cam("plan", (-150, -110, 170), (-14, 0, 0), 42); sc.cam("terrace", (-52.5, -15.5, 6.4), (-44, -4, 6.6), 60)
    sc.label("Shiva temple, 47 m", (-52, 4.5, 0), (-52, 4.5, 47)); sc.label("Brahma temple, 33 m", (-47, 41.1, 0), (-47, 41.1, 33)); sc.label("Terrace, 34 m wide", (-48.8, -13, 0.5), (-14.8, -13, 0.5)); sc.label("Nandi temple, 25 m", (26, 4.3, 0), (26, 4.3, 25)); sc.label("Small temple, 14 m", (*P[up][0]+[4.5, 0], 0), (*P[up][0]+[4.5, 0], 14)); sc.label("Person, 1.6 m", (0, -18, 0), (0, -18, 1.62)); sc.write()

if __name__ == "__main__": build()
