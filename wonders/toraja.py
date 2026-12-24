"""Tongkonan, the ancestral houses of Toraja (Kete Kesu, South Sulawesi). Measured house: floor 8.70 x 3.60 m, posts 30 x 30 cm and 2.95 m high."""
import numpy as np
from .core import *
from . import land, life
from .land import *
from .stone import Dem, ground, fbm, smoothstep, land_color, drape, horizon

mat("wood", "plain", (92, 62, 44), rough=.7, bump=.7, scale=.10); mat("woodblack", "plain", (38, 30, 27), rough=.6, bump=.6, scale=.12); mat("woodred", "plain", (128, 44, 32), rough=.65, bump=.5, scale=.12)
mat("bamboo", "plain", (150, 122, 78), rough=.55, bump=.3, scale=.2); mat("bambooroof", "thatch", (108, 92, 72), (62, 54, 46), rough=.9, bump=1, scale=1, p0=26, p1=150); mat("roofedge", "thatch", (132, 108, 78), (74, 60, 46), rough=.9, bump=1, scale=1, p0=9, p1=150)
mat("horn", "plain", (58, 50, 44), rough=.35, scale=.3); mat("horntip", "plain", (176, 160, 132), rough=.35); mat("whitepaint", "plain", (222, 210, 186), rough=.6); mat("yellowpaint", "plain", (206, 150, 48), rough=.6); mat("palmtrunk", "plain", (122, 104, 86), rough=.6, bump=.5, scale=.12)
mat("stonepad", "plain", (128, 124, 116), rough=.95, bump=.8, scale=.2); mat("buffalo", "plain", (58, 52, 50), rough=.6, bump=.4, scale=.08); mat("buffalopink", "plain", (206, 160, 142), rough=.6, bump=.4, scale=.08); mat("paddy", "water", (74, 84, 66), rough=.04, bump=.15, scale=.5); mat("rice", "leaf", (126, 156, 60), rough=.6, p0=.45)

RED, BLK, YEL, WHT = np.array([134, 48, 36.]), np.array([30, 24, 22.]), np.array([214, 158, 52.]), np.array([228, 218, 196.])


def pattern(kind, n=384):
    """Toraja carving patterns drawn by formula: sun, buffalo head, spirals, interlocking key, rooster panel, triangles."""
    g = (np.arange(n)+.5)/n; X, Y = np.meshgrid(g, g[::-1]); img = np.zeros((n, n, 3))+BLK; H = np.zeros((n, n))+.55
    def ink(mask, c, h): img[mask] = c; H[mask] = h
    if kind == "sun":
        x, y = X*2-1, Y*2-1; r, a = np.hypot(x, y), np.arctan2(y, x)
        for i, (q, c) in enumerate(((.95, RED), (.80, BLK), (.76, YEL), (.55, BLK), (.51, WHT), (.40, RED), (.22, YEL), (.12, BLK))): ink(r < q, c, .35+.08*(i % 2)+.05*i)
        ink((r < .75) & (r > .55) & (np.cos(a*24) > .2), RED, .9); ink((r > .23) & (r < .40) & (np.cos(a*12) > .1), WHT, .85); k = np.maximum(abs(x), abs(y)) > .955; ink(k, WHT, .8)
    elif kind == "tedong":
        x, y = (X*2 % 1)*2-1, (Y*2 % 1)*2-1; horn = abs(np.hypot(x, y-.55)-.62); ink(np.ones_like(X, bool), RED, .4); ink((horn < .13) & (y < .45), WHT, .9); ink((horn < .06) & (y < .45), BLK, .6); ink((abs(x) < .24-.10*y) & (y < .1) & (y > -.78), YEL, .9); ink((np.hypot(abs(x)-.14, y+.18) < .07), BLK, .4); ink((np.hypot(x, y+.60) < .13), BLK, .4); ink((abs(x)+abs(y-.55) < .22), WHT, .8); ink(np.maximum(abs(x), abs(y)) > .94, BLK, .7)
    elif kind == "spiral":
        x, y = (X*3 % 1)*2-1, (Y*3 % 1)*2-1; s = np.where((np.floor(X*3)+np.floor(Y*3)) % 2 > 0, 1, -1); r, a = np.hypot(x, y), np.arctan2(y, x)*s; ink(np.ones_like(X, bool), BLK, .4); w = np.sin(r*16-a); ink((w > .1) & (r < .95), RED, .85); ink((w > .72) & (r < .95), YEL, 1); ink((r > .95), WHT, .7); ink(r < .10, WHT, .9)
    elif kind == "key":
        q = 8; i, j = np.floor(X*q*2).astype(int), np.floor(Y*q*2).astype(int); u, v = (i+j) % 8, (i-j) % 8; ink(np.ones_like(X, bool), BLK, .4); ink((u < 4) & (v < 2), RED, .85); ink((v < 6) & (v > 3) & (u > 3), YEL, .85); ink((u == 5) & (v < 4), WHT, .9)
    elif kind == "tri":
        x, y = (X*6 % 1)*2-1, (Y*6) % 1; ink(np.ones_like(X, bool), RED, .4); ink(abs(x) < 1-y, BLK, .8); ink(abs(x) < .6*(1-y)-.08, YEL, .9); ink(y > .93, WHT, .9)
    else:    # rooster above a sun, for the gable
        ink(np.ones_like(X, bool), RED, .45); x, y = X*2-1, Y*2-1; r = np.hypot(x, y+.35)
        for q, c in ((.50, WHT), (.46, BLK), (.42, YEL), (.28, RED), (.14, WHT)): ink(r < q, c, .6+q*.3)
        ink((r < .41) & (r > .29) & (np.cos(np.arctan2(y+.35, x)*20) > 0), BLK, .9)
        for s in (-1, 1): xx = x*s-.45; ink(((xx/.26)**2+((y-.42)/.15)**2) < 1, YEL, .9); ink(((xx+.22)/.07)**2+((y-.62)/.16)**2 < 1, YEL, .9); ink(np.hypot(xx+.26, y-.78) < .07, WHT, .95); ink((abs(np.hypot(xx-.20, y-.52)-.20) < .035) & (y > .5), BLK, .9); ink((abs(xx) < .02) & (y < .3) & (y > .14), YEL, .9)
    from scipy.ndimage import gaussian_filter
    rng = np.random.default_rng(3); H = gaussian_filter(H, 1.2); e = np.hypot(*np.gradient(gaussian_filter(H, 1))); wear = 1-.22*np.clip(gaussian_filter(rng.normal(size=(n, n)), 6)*8, 0, 1)-np.clip(e*5, 0, .5); return np.dstack([np.clip(255*np.sqrt(np.clip(img/255, 0, 1)**2.0*wear[..., None]), 0, 255), H*255]).astype(np.uint8)


def panel(g, a, b, z0, z1, m, size=.62, lean=0, flip=False, inset=.0):
    """Carved boards along a wall, one pattern per square."""
    a, b = np.asarray(a, float), np.asarray(b, float); L = np.linalg.norm(b-a); d = (b-a)/L; o = np.array([d[1], -d[0]]); H = z1-z0; u, v = max(1, round(L/size)), max(1, round(H/size)); p = lambda q, z: [*(q+o*(lean*(z-z0)+inset)), z]; return g.add([p(a, z0), p(b, z0), p(b, z1), p(a, z1)], [[0, 1, 2], [0, 2, 3]], m, UV=np.array([[0, 0], [u, 0], [u, v], [0, v]], float))


def horns(w=1.35):
    t = np.linspace(-1, 1, 19); r = .055*(1-abs(t)**2.2*.88); P = np.c_[w/2*np.sin(t*1.45)/np.sin(1.45), .10*abs(t)**2, .52*w*(abs(t)**2.1)*.62]; g = Mesh().tube(P[2:-2], r[2:-2], "horn", 9); g.tube(P[:3], r[:3], "horntip", 7); g.tube(P[-3:], r[-3:], "horntip", 7); return g.box((0, .02, -.09), (.17, .09, .16), "whitepaint", top=(1.2, 1))


def buffalo(pied=False):
    f = lambda p: join(.12, ell(p, (0, 0, .95), (.36, .82, .40)), ell(p, (0, -.55, 1.05), (.30, .36, .36)), cap(p, (0, -.75, 1.08), (0, -1.18, 1.12), .21, .16), ell(p, (0, -1.34, 1.05), (.135, .27, .15)), *[cap(p, (x, y, .78), (x*1.02, y+.02, .06), .125, .072) for x in (-.21, .21) for y in (-.56, .60)], cap(p, (0, .82, 1.12), (0, .95, .45), .035, .03), *[cap(p, (s*.13, -1.16, 1.17), (s*.34, -1.10, 1.10), .05, .03) for s in (-1, 1)])
    g = Mesh(); g.sdf(f, (-.55, -1.7, 0), (.55, 1.1, 1.6), .042, "whitepaint" if pied else "buffalo", color=(lambda V: (lambda n: np.where((n > .02)[:, None], np.array([.30, .24, .23]), np.array([1, .84, .80])))(fbm(V[:, 0]*2.2+V[:, 2]*2, V[:, 1]*1.7, 3))) if pied else None); [g.ball((q*.145, -1.30, 1.13), .026, 'horn', 8, 6) for q in (-1, 1)]; [g.ball((q*.05, -1.585, 1.06), .018, 'horn', 7, 5) for q in (-1, 1)]; return g.merge(horns(1.15), (0, -1.16, 1.26), 0, (1, 1, .85))


class House:
    def __init__(s, barn=False, horn_n=22):
        s.barn = barn; k = .56 if barn else 1; s.L, s.W = (3.9, 2.35) if barn else (8.7, 3.6); s.base = 2.35 if barn else 2.95; s.R = 4.35 if barn else 8.3; s.mid, s.tip = (6.05, 1.75) if barn else (8.35, 3.05); s.hw = 1.95 if barn else 3.05; s.eave = s.base+(1.55 if barn else 1.75); s.lift = 2.3 if barn else 4.6; s.wall = 1.75 if barn else 2.35; s.horn_n = horn_n; s.g = Mesh(); s.build()
    def ridge(s, t): return s.mid+s.tip*np.abs(t)**2.1
    def roof(s, t, q):
        """Boat-shaped roof: t runs from tail (-1) to prow (1), q from ridge (0) to eave (1)."""
        w = s.hw*(1-.62*np.abs(t)**2.6); ze = s.eave+s.lift*np.abs(t)**2.3; zr = s.ridge(t); return np.stack([w*q, -s.R*t*(1-.10*q**1.5*np.abs(t)**3), zr-(zr-ze)*(.70*q**.85+.30*q**2.2)], -1)
    def build(s):
        g = s.g; L, W, B = s.L, s.W, s.base
        if s.barn:   # rice barn: six smooth round palm posts that mice cannot climb
            for x in (-.85, .85):
                for y in (-1.45, 0, 1.45): g.box((x, y, 0), (.62, .62, .16), "stonepad"); g.lathe([(.24, .16), (.215, .8), (.205, 1.6), (.20, B-.12)], "palmtrunk", 18, (x, y, 0))
            g.box((0, 0, .62), (2.5, 3.9, .12), "wood"); [g.box((x, 0, .48), (.12, 3.9, .16), "woodblack") for x in (-.85, .85)]; [g.box((x, 0, B-.14), (.16, L+.5, .20), "woodblack") for x in (-.85, .85)]
        else:
            for x in (-W/2+.15, 0, W/2-.15):
                for y in np.linspace(-L/2+.15, L/2-.15, 7): g.box((x, y, 0), (.55, .55, .14), "stonepad"); g.box((x, y, .14), (.30, .30, B-.14), "wood")
            for z in (.75, 1.45, 2.15): [g.box((x, 0, z), (.07, L+.5, .18), "woodblack") for x in (-W/2+.15, 0, W/2-.15)]; [g.box((0, y, z+.19), (W+.4, .07, .18), "woodblack") for y in np.linspace(-L/2+.15, L/2-.15, 7)]
            for i in range(9): g.box((W/2+.55+.02*i, -L/2+1.5-.0*i, .33*i), (.9, .24, .06), "wood")   # steps to the side door
            [g.box((W/2+.60, -L/2+1.5+q, 0), (.10, .07, B+.1), "wood") for q in (-.5, .5)]
        g.box((0, 0, B), (W+.30, L+.30, .20), "woodred"); g.box((0, 0, B+.20), (W+.12, L+.12, .16), "woodblack"); z0, z1 = B+.36, B+.36+s.wall; lean = .07; c = [(-W/2, -L/2), (W/2, -L/2), (W/2, L/2), (-W/2, L/2)]; hh = s.wall
        for i in range(4):
            a, b = np.array(c[i], float), np.array(c[(i+1) % 4], float); m = [("spiral", 0, .16), ("tedong", .17, .44), ("key", .45, .55), ("spiral", .56, .82), ("tri", .83, 1)] if i % 2 else [("key", 0, .15), ("tedong", .16, .48), ("spiral", .49, .60), ("sun", .61, 1)]
            for n, u, v in m: panel(g, a, b, z0+hh*u, z0+hh*v, n, hh*(v-u)*(1 if n != "tri" else 6) if n not in ("spiral", "key") else hh*(v-u)*1.0, lean, inset=lean*hh*u)
            for u in (.165, .445, .555, .825) if i % 2 else (.155, .485, .605): P = [a+(b-a)*q for q in (0, 1)]; panel(g, a, b, z0+hh*u-.02, z0+hh*u+.025, "woodred", 9, lean, inset=.03+lean*hh*u)
            n = 5 if i % 2 else 3; d = (b-a)/np.linalg.norm(b-a); o = np.array([d[1], -d[0]])
            for k in range(n+1): q = a+(b-a)*k/n; V = Mesh().box((0, 0, 0), (.12, .10, hh), "woodred"); M = rot(math.degrees(math.atan2(d[1], d[0]))) @ np.array([[1, 0, 0], [0, 1, -lean], [0, 0, 1]]); g.merge(V, [*(q+o*.02), z0], matrix=M)
        if not s.barn: [g.box((x*(W/2+.12), y, z0+.85), (.08, .34, .80), "woodblack") for x in (-1, 1) for y in (-1.6, 1.9)]; g.box((W/2+.10, -L/2+1.5, z0+.02), (.09, .85, 1.45), "woodblack")
        # gables: carved boards from the wall to the ridge, leaning forward
        for e in (-1, 1):
            t = -(e*L/2)/s.R; T = np.linspace(0, 1, 9); y0 = e*(L/2+lean*hh); y1 = e*(L/2+(.55 if s.barn else 1.25)); top = s.ridge(abs(y1)/s.R)-.32; rows = []
            for q in T:
                z = z1+(top-z1)*q; y = y0+(y1-y0)*q; r = s.roof(np.array([abs(y)/s.R]*60), np.linspace(0, 1, 60)); w = np.interp(-(z+.25), -r[:, 2], r[:, 0]); rows.append([(-w*.90, y, z), (w*.90, y, z)])
            rows = np.array(rows)
            for i in range(8):
                a, b = rows[i], rows[i+1]; V = [a[0], a[1], b[1], b[0]]; F = [[0, 1, 2], [0, 2, 3]] if e < 0 else [[0, 2, 1], [0, 3, 2]]; w = a[1][0]*2; k = "gable" if i == 1 else ("sun", "key", "tedong", "spiral", "tri", "key", "spiral", "tri")[i]; h = np.linalg.norm(b[0]-a[0]); n = max(1, round(w/h)); f = (w-b[1][0]*2)/2/max(w, .01)*n; g.add(V, F, k, UV=np.array([[0, 0], [n, 0], [n-f, 1], [f, 1]], float)); g.box((0, (a[0][1]+e*.03), a[0][2]-.03), (w+.05, .08, .06), "woodred")
        # roof shell: layered split bamboo, about half a metre thick at the eaves
        t = np.linspace(-1, 1, 91); q = np.linspace(0, 1, 23); T, Q = np.meshgrid(t, q, indexing="ij"); th = .40 if not s.barn else .26; P = s.roof(T, Q)
        for sx in (-1, 1):
            O = P*[sx, 1, 1]; I = O-np.stack([sx*.10*Q, 0*Q, th*(.55+.45*Q)], -1); uv = np.stack([T*s.R/3, 1-Q], -1); f = (lambda A: A) if sx < 0 else (lambda A: A[:, ::-1]); g.grid(f(O), "bambooroof", f(uv)); g.grid(f(I)[:, ::-1], "woodblack")
            E = np.stack([O[:, -1], I[:, -1]], 1); g.grid(E if sx > 0 else E[:, ::-1], "roofedge", (lambda u: u if sx > 0 else u[:, ::-1])(np.stack([np.c_[t*s.R/3, t*s.R/3], np.c_[0*t+1, 0*t]], -1)), smooth=False)
            for k in (0, -1): E = np.stack([O[k], I[k]], 0); g.grid(E if (k == 0) == (sx > 0) else E[::-1], "roofedge", np.stack([np.c_[q, q].T, np.c_[0*q+1, 0*q].T], -1), smooth=False)
            for j in range(5, 23, 4): g.tube((I[:, j]-[0, 0, .05])[::3], .035, "bamboo", 6)
            for i in range(2, 90, 3): g.tube(I[i, ::4]-[0, 0, .11], .032, "bamboo", 5, cap=False)
        g.tube(np.c_[0*t, -s.R*t*1.01, s.ridge(t)+.05], .17 if not s.barn else .11, "bambooroof", 8); g.tube(np.c_[0*t, -s.R*t*.99, s.ridge(t)-th*.55-.12][2:-2], .09, "woodblack", 8)
        if s.barn: return
        for e in (-1, 1):   # tulak somba: the tall post under the roof's prow, with horns of buffalo given at funerals
            y = e*(L/2+2.35); top = s.ridge(abs(y)/s.R)-.42; g.box((0, y, 0), (.8, .8, .25), "stonepad"); g.box((0, y, .25), (.32, .32, top-.25), "woodred"); [panel(g, (-.165, y-.165) if e < 0 else (.165, y+.165), (.165, y-.165) if e < 0 else (-.165, y+.165), .9+.33*i, .9+.33*(i+1), ("spiral", "sun", "key")[i % 3], .33) for i in range(int((top-1)/.33))]
            if e < 0: [g.merge(horns(1.55-.022*i), (0, y-.21, 1.15+.265*i), 0, 1) for i in range(s.horn_n)]
        z = z1-.10; y = -L/2-.30; g.sdf(lambda p: join(.06, ell(p, (0, 0, .22), (.19, .15, .26)), ell(p, (0, -.10, -.08), (.13, .13, .20)), *[cap(p, (q*.16, 0, .30), (q*.36, .02, .26), .05, .03) for q in (-1, 1)]), (-.45, -.32, -.35), (.45, .25, .55), .035, "woodblack"); V, *r = g.parts.pop(); g.parts.append((V+[0, y, z-.55], *r)); g.merge(horns(1.25), (0, y, z-.12))
        k = np.linspace(0, 1, 14); g.tube(np.c_[0*k, y-.15-.75*k-.20*np.sin(k*3.1), z+.45+1.35*k], .13-.05*k, "yellowpaint", 10); g.ball((0, y-.95, z+1.90), (.09, .16, .11), "whitepaint", 12, 8); g.lathe([(.05, 0), (.012, .20)], "yellowpaint", 8, (0, y-.98, z+1.98)); g.tube([(0, y-1.05, z+1.88), (0, y-1.24, z+1.83)], [.04, .008], "yellowpaint", 7)


def build():
    sc = Scene("toraja"); rng = np.random.default_rng(6); LAT, LON = -2.9965, 119.9105
    for n in ("sun", "tedong", "spiral", "key", "tri", "gable"): mat(n, "tex", (255, 255, 255), rough=.6, bump=.8, scale=.05, p0=.25, tex=sc.image(pattern(n)))
    sc.env = ["sun 48 42", "sky 0.80 1.5 0.50 1.0 21.3", "fog 0.00022 220 0"]
    H = [House(horn_n=n).g for n in (24, 15, 20)]; A = [House(True).g]; X = np.arange(8)*8.2-28.7
    for i, x in enumerate(X): sc.put(H[i % 3], [[x, -12.6+[0, .5, -.3, .2, -.4, .3, -.1, .4][i], 0]], 180, [[1, 1, [1, .95, 1.03, .97, 1, .94, 1.02, .96][i]]])
    xb = np.arange(12)*4.55-25.0; sc.put(A[0], np.c_[xb, np.full(12, 13.0), np.zeros(12)], 0)
    D = Dem("toraja", LAT, LON); z0 = float(D.at(0, 0)); G = lambda x, y: (lambda r: (D.at(x, y, order=3)-z0)*smoothstep(170, 480, r)+.30*fbm(x/30, y/30, 4)*smoothstep(36, 60, r)-2.0*smoothstep(38, 75, np.abs(y-0))*(1-smoothstep(150, 420, r)))(np.hypot(x, y))
    def col(X, Y, Z, s):
        g = land_color(Z*0+900, s*.8, X, Y, 90, low=(80, 102, 48), high=(46, 70, 36), dry=(112, 118, 62), rock=(118, 108, 92)); f = smoothstep(-.05, .25, fbm(X/240, Y/240, 4))[..., None]*smoothstep(120, 260, np.hypot(X, Y))[..., None]; g = g*(1-f)+np.array([.17, .26, .12])*f; c = (smoothstep(26, 17, np.abs(Y)+3*fbm(X/6, Y/6, 3))*smoothstep(52, 41, np.abs(X)))[..., None]; return g*(1-c)+np.array([.60, .52, .42])*c*(1+.25*fbm(X/3, Y/3, 4))[..., None]
    sc.put(ground(G, 700, 2.5, "terrain", col)); x = np.arange(-6100, 6100, 22.0); XX, YY = np.meshgrid(x, x); Z = D.at(XX, YY, order=3)-z0; gy, gx = np.gradient(Z, 22); Z = np.where(np.maximum(abs(XX), abs(YY)) < 670, Z-60, Z); Z -= 0; sc.put(Mesh().grid(np.stack([XX, YY, Z], -1), "terrainfar", C=land_color(Z*0+900, np.hypot(gx, gy), XX, YY, 420, low=(82, 104, 52), high=(50, 74, 40), dry=(108, 118, 64))))
    # rice fields on both sides
    M = Mesh(); R = []
    for i in range(-5, 6):
        for sgn in (-1, 1):
            for j in range(5):
                w, d = 17.5, 11.5; c = np.array([i*19+rng.uniform(-1, 1), sgn*(56+j*13)]); a = np.linspace(0, 2*np.pi, 25)[:-1]; e = lambda k: c+np.c_[np.sign(np.cos(a))*np.abs(np.cos(a))**.45*w/2*k, np.sign(np.sin(a))*np.abs(np.sin(a))**.45*d/2*k]; z = float(G(*c))+.10; M.mould(e(1.08), [(0, z-.9), (0, z+.16), (-.35, z+.20)], "lawn", cap=False); M.poly(e(1.03), z, "paddy")
                if rng.uniform() < .75: q = scatter(Polygon(e(.97)), .42, rng, .12); R.append(np.c_[q, np.full(len(q), z)])
    sc.put(M); sc.put(life.tuft(9, 34, .62, .06, "rice"), np.vstack(R), rng.uniform(0, 360, len(np.vstack(R))))
    F = Forest(); q = np.c_[rng.uniform(-70, 70, 420), rng.uniform(-46, 46, 420)]; q = q[(np.abs(q[:, 1]) > 27) & (np.abs(q[:, 1]) < 47) & (np.abs(q[:, 0]) < 60) | (np.abs(q[:, 0]) > 40)]; q = q[(rng.uniform(size=len(q)) < .30) & ((np.abs(q[:, 1]) > 33) | (np.abs(q[:, 0]) > 46))]; F.plant(sc, np.c_[q, G(*q.T)], rng, (.65, 1.05), .25)
    q = rng.uniform(-690, 690, (16000, 2)); r = np.hypot(*q.T); q = q[(np.maximum(np.abs(q[:, 0])/112, np.abs(q[:, 1])/118) > 1) & (fbm(q[:, 0]/240, q[:, 1]/240, 4) > .02)]; F.plant(sc, np.c_[q, G(*q.T)], rng, (.7, 1.2), .12)
    q = rng.uniform(-3200, 3200, (60000, 2)); q = q[(np.abs(q).max(1) > 690) & (fbm(q[:, 0]/420, q[:, 1]/420, 4) > .05)]; F.plant(sc, np.c_[q, D.at(*q.T, order=3)-z0], rng, (.8, 1.3), .05)
    bam = Mesh(); 
    for i in range(34): a = rng.uniform(0, 6.28); t = np.linspace(0, 1, 9); l = rng.uniform(1.5, 5); h = rng.uniform(9, 15); P = np.c_[np.cos(a)*(rng.uniform(0, .9)+l*t**2.4), np.sin(a)*(rng.uniform(0, .9)+l*t**2.4), h*(t-.12*t**4)]; bam.tube(P, .055*(1.1-t), "bamboo", 6, cap=False); V, Fc = life.leaves(rng, P[3:], .42, "leaflight", .55, n=60); bam.add(V, Fc, "leaflight")
    q = np.array([(-38, -27), (-30, -30), (34, -28), (41, -24), (-41, 24), (38, 27), (-12, -31), (13, -30), (2, 33), (-22, 32), (24, 31)], float); sc.put(bam, np.c_[q, G(*q.T)], rng.uniform(0, 360, len(q)), rng.uniform(.85, 1.15, (len(q), 1)))
    q = np.c_[rng.uniform(-26, 26, 34), rng.uniform(-4.6, 7.4, 34)]; q[0] = (-3.0, -3.4); q[1] = (-3.8, -3.0); q = life.away(life.away(q, [(-27.5, 5.5), (21, -2.5)], 10.5), [(-1.2, 1.6), (4.4, 4.6)], 6); life.crowd(sc, np.c_[q, G(*q.T)], rng)
    b = [buffalo(), buffalo(True)]; sc.put(b[1], [[8.4, .9, 0]], -118); sc.put(b[0], [[11.0, 2.6, 0], [-41, -3, float(G(-41, -3))]], [-60, 20]); near = np.c_[rng.uniform(-60, 60, 26000), rng.uniform(-48, 48, 26000)]; near = near[(np.abs(near[:, 1])+3*fbm(near[:, 0]/6, near[:, 1]/6, 3) > 22) | (np.abs(near[:, 0]) > 43)]; sc.put(life.tuft(5, 40, .20, .12), np.c_[near, G(*near.T)-.01], rng.uniform(0, 360, len(near)))
    sc.orbit((0, 0, 3.5), 66, 40, 48, 330, 34); sc.cam("hero", (-27.5, 5.5, 2.6), (2, -10, 5.0), 48); sc.cam("horns", (-1.2, 1.6, 2.3), (-4.3, -7.4, 5.3), 58); sc.cam("carving", (-15.3, -5.4, 4.9), (-13.3, -8.7, 5.0), 56, expo=1.1); sc.cam("barns", (21, -2.5, 1.7), (-2, 14, 3.8), 46, expo=1.25); sc.cam("prow", (-34, -2, 9.5), (-20, -9, 8.6), 46); sc.cam("village", (-62, 70, 38), (0, -4, 2), 36); sc.cam("buffalo", (4.4, 4.6, 1.5), (8.8, 1.4, 1.0), 46)
    x = X[2]; sc.label("House floor 8.7 m long", (x-1.9, -12.1+4.35, 3.0), (x-1.9, -12.1-4.35, 3.0)); sc.label("3.6 m wide", (x-1.8, -7.6, 3.0), (x+1.8, -7.6, 3.0)); sc.label("Posts 2.95 m", (x-1.8, -7.7, 0), (x-1.8, -7.7, 2.95)); sc.label("Roof about 11 m high", (x+3.4, -3.9, 0), (x+3.4, -3.9, 11.0)); sc.label("Person, 1.6 m", (-3, -3.4, 0), (-3, -3.4, 1.62)); sc.write()

if __name__ == "__main__": build()
