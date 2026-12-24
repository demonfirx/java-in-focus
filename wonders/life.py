"""Trees, palms, grass and people, all grown or sculpted from formulas."""
import numpy as np
from .core import *

mat("bark", "plain", (112, 96, 80), rough=.9, bump=.8, scale=.12)
mat("palmbark", "plain", (138, 126, 108), rough=.9, bump=.8, scale=.10)
for n, c in dict(leaf=(74, 104, 40), leafdark=(48, 78, 34), leaflight=(108, 134, 54), palmleaf=(84, 112, 46), dryleaf=(150, 128, 70), flowerleaf=(216, 74, 96)).items(): mat(n, "leaf", c, rough=.55, p0=.42)
mat("skin", "plain", (150, 104, 78), rough=.6); mat("hair", "plain", (26, 22, 20), rough=.5); mat("shirt", "plain", (235, 235, 235), rough=.9, p1=-7); mat("trousers", "plain", (46, 50, 62), rough=.9)


def leaves(rng, centres, size, m, spread, up=.35, n=1):
    """Folded leaf shapes (two triangles each) around the given points."""
    c = np.repeat(centres, n, 0); k = len(c); P = c + rng.normal(size=(k, 3))*spread; d = rng.normal(size=(k, 3)); d[:, 2] = np.abs(d[:, 2])*.5-.15; d /= np.linalg.norm(d, axis=1, keepdims=True)
    q = rng.normal(size=(k, 3)); q[:, 2] += 0; nrm = np.array([0, 0, 1.0])*up*3 + q; w = np.cross(nrm, d); w /= np.maximum(np.linalg.norm(w, axis=1, keepdims=True), 1e-6); s = size*rng.uniform(.7, 1.3, (k, 1)); n2 = np.cross(d, w)
    V = np.stack([P, P+d*s*.5+w*s*.26+n2*s*.05, P+d*s, P+d*s*.5-w*s*.26+n2*s*.05], 1).reshape(-1, 3); i = np.arange(k)*4
    return V, np.stack([np.c_[i, i+1, i+2], np.c_[i, i+2, i+3]], 1).reshape(-1, 3)


def tree(seed, height=12, crown=5, trunk=.3, clear=.3, m="leaf", leaf=.32, dens=60, flat=.8, levels=4):
    rng = np.random.default_rng(seed); g = Mesh(); tips = []
    def grow(p, d, L, r, lev):
        n = 5; path = [p]; q = p
        for i in range(n): d = d + rng.normal(size=3)*.10*(1+lev*.5) + np.array([0, 0, .05]); d /= np.linalg.norm(d); q = q + d*L/n; path.append(q)
        g.tube(path, np.linspace(r, r*.62, n+1), "bark", seg=max(4, 9-2*lev), cap=False)
        if lev >= levels-1: tips.extend(path[2:]); return
        k = 4 if lev == 0 else 3
        for j in range(k + (lev == 0)):
            a = 2*np.pi*(j+rng.uniform(-.25, .25))/k; b = np.cross(d, [np.cos(a), np.sin(a), .1]); b /= np.linalg.norm(b); t = rng.uniform(.45, .8)+.12*lev
            nd = d*np.cos(t)+b*np.sin(t); nd[2] *= flat; grow(path[-1 if lev or j < k else -2], nd/np.linalg.norm(nd), L0*(.72**(lev))*rng.uniform(.8, 1.15), r*.58, lev+1)
    L0 = crown*.52; grow(np.zeros(3), np.array([0, 0, 1.0]), height*clear, trunk, 0)
    T = np.array(tips); T[:, 2] *= 1; k = (height*.94)/max(T[:, 2].max(), .1)
    s = np.array([1, 1, k]); out = Mesh().merge(g, scale=s); V, F = leaves(rng, T*s, leaf, m, crown*.085, n=dens); out.add(V, F, m); return out


def palm(seed, height=11, m="palmleaf", fronds=20, length=3.6, trunk=.17, dens=34):
    rng = np.random.default_rng(seed); g = Mesh(); a = rng.uniform(0, 6.28); b = rng.uniform(.3, 1.2)*height/11; t = np.linspace(0, 1, 14); path = np.c_[np.cos(a)*b*t**2, np.sin(a)*b*t**2, t*height]
    g.tube(path, trunk*(1.25-.45*t+.5*np.exp(-t*18)), "palmbark", seg=9); top = path[-1]; Vs, Fs, c = [], [], 0
    for j in range(fronds):
        az = j*2.39996+rng.uniform(-.2, .2); el = 1.15-1.7*j/fronds+rng.uniform(-.1, .1); L = length*rng.uniform(.85, 1.1); s = np.linspace(0, 1, 9); e = el-1.5*s**1.4; ds = L/8; r = np.cumsum(np.cos(e))*ds; z = np.cumsum(np.sin(e))*ds; ax = np.array([np.cos(az), np.sin(az), 0]); sp = top+ax*r[:, None]+np.c_[0*z, 0*z, z]
        g.tube(sp, np.linspace(.03, .008, 9), m, seg=4, cap=False); side = np.array([-np.sin(az), np.cos(az), 0]); u = np.linspace(.12, .99, dens); P = np.stack([np.interp(u, s, sp[:, k]) for k in range(3)], 1); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True)
        for sg in (-1, 1):
            l = (.75*np.sin(np.pi*np.clip(u*.92+.08, 0, 1))**.7*length/3.6)[:, None]; d = side*sg*.8+T*.55+np.array([0, 0, -.42]); d /= np.linalg.norm(d, axis=1, keepdims=True); w = T*.035
            Vs.append(np.stack([P-w, P+w, P+d*l*.6+w*.8+[0, 0, .02], P+d*l-[0, 0, .12]], 1).reshape(-1, 3)); i = np.arange(dens)*4+c; Fs.append(np.stack([np.c_[i, i+1, i+2], np.c_[i, i+2, i+3]], 1).reshape(-1, 3)); c += dens*4
    g.add(np.vstack(Vs), np.vstack(Fs), m)
    for j in range(7): g.ball(top+[.22*np.cos(j*.9), .22*np.sin(j*.9), -.22], (.11, .11, .14), "leaflight", 8, 6)
    return g


def shrub(seed, r=.6, h=.8, m="leaf", n=700, leaf=.12):
    rng = np.random.default_rng(seed); d = rng.normal(size=(n, 3)); d /= np.linalg.norm(d, axis=1, keepdims=True); d[:, 2] = np.abs(d[:, 2]); V, F = leaves(rng, d*[r, r, h]*rng.uniform(.72, 1, (n, 1)), leaf, m, leaf*.3); return Mesh().add(V, F, m)


def tuft(seed, n=46, h=.10, r=.09, m="leaf"):
    rng = np.random.default_rng(seed); a = rng.uniform(0, 6.28, n); p = np.c_[rng.normal(size=(n, 2))*r, np.zeros(n)]; H = h*rng.uniform(.5, 1.2, n); lean = np.c_[np.cos(a), np.sin(a)]*(H*rng.uniform(.1, .8, n))[:, None]; w = np.c_[-np.sin(a), np.cos(a)]*(.030*h+.0015)
    V = np.stack([p-np.c_[w, 0*H], p+np.c_[w, 0*H], p+np.c_[lean*.45, H*.62], p+np.c_[lean, H]], 1).reshape(-1, 3); i = np.arange(n)*4; return Mesh().add(V, np.stack([np.c_[i, i+1, i+2], np.c_[i+2, i+1, i+3]], 1).reshape(-1, 3), m)


def person(seed, step=.022):
    """A standing or walking visitor about 1.62 m tall."""
    rng = np.random.default_rng(seed); g = Mesh(); s = rng.uniform(.05, .26)*rng.choice([-1, 1]); skirt = seed % 3 == 1; arm = rng.uniform(-.18, .3)
    hipL, hipR = (-.085, 0, .86), (.085, 0, .86); kneeL, kneeR = (-.09, s*.55+.03, .47), (.09, -s*.55+.03, .47); footL, footR = (-.09, s, .06), (.09, -s, .06)
    g.sdf(lambda p: join(.05, ell(p, (0, 0, 1.18), (.175, .115, .27)), ell(p, (0, 0, .93), (.155, .11, .13)), cap(p, (-.17, 0, 1.34), (-.235, -s*.5, 1.09), .052, .046), cap(p, (.17, 0, 1.34), (.235, s*.5+arm, 1.09), .052, .046)), (-.35, -.45, .75), (.35, .55, 1.5), step, "shirt")
    legs = lambda p: join(.04, cap(p, hipL, kneeL, .088, .062), cap(p, kneeL, footL, .06, .042), cap(p, hipR, kneeR, .088, .062), cap(p, kneeR, footR, .06, .042))
    if skirt: g.lathe([(.16, .94), (.20, .7), (.245, .32), (.25, .25)][::-1], "trousers", 16)
    g.sdf(legs, (-.25, -.4, 0), (.25, .45, 1.0), step, "trousers"); 
    for f in (footL, footR): g.ball((f[0], f[1]+.05, .045), (.045, .125, .045), "hair", 8, 5)
    g.sdf(lambda p: join(.03, ell(p, (0, .012, 1.565), (.078, .095, .115)), cap(p, (0, 0, 1.4), (0, 0, 1.5), .045)), (-.12, -.15, 1.38), (.12, .15, 1.72), step*.7, "skin")
    for a, b in (((-.235, -s*.5, 1.09), (-.22, -s*.5+.12, .88)), ((.235, s*.5+arm, 1.09), (.2, s*.5+arm*1.5+.1, .93+max(arm, 0)*.6))): g.tube([a, b], [.036, .028], "skin", 7); g.ball(b, (.034, .04, .05), "skin", 7, 5)
    if seed % 4 == 2: g.lathe([(.20, 1.60), (.085, 1.625), (.082, 1.70), (.04, 1.715), (0, 1.717)], "straw", 14)
    elif skirt:   # headscarf: round the head, open at the face, falling over neck and shoulders
        g.sdf(lambda p: np.maximum(join(.06, ell(p, (0, -.012, 1.575), (.1, .118, .142)), ell(p, (0, .0, 1.375), (.175, .135, .105))), -ell(p, (0, .125, 1.575), (.066, .085, .088))), (-.22, -.2, 1.24), (.22, .2, 1.76), step*.6, "scarf")
    else: g.sdf(lambda p: ell(p, (0, -.018, 1.595), (.086, .098, .105)), (-.12, -.15, 1.53), (.12, .15, 1.74), step*.7, "hair")
    return g
mat("straw", "plain", (206, 182, 130), rough=.9); mat("scarf", "plain", (112, 34, 58), rough=.9)
CLOTHES = np.array([[.9, .9, .9], [.75, .15, .13], [.1, .22, .5], [.85, .65, .15], [.12, .35, .25], [.6, .3, .45], [.25, .25, .28], [.35, .6, .75], [.9, .5, .3]])


def away(q, spots, r=9):
    """Leave out people who would stand right in front of a camera."""
    for x, y in spots: q = q[np.hypot(q[:, 0]-x, q[:, 1]-y) > r]
    return q


def crowd(sc, pts, rng, ground=None):
    """Place people at the given points, using ten different figures."""
    global _P
    try: _P
    except NameError: _P = [person(i) for i in range(10)]
    pts = np.asarray(pts, float); pts = pts if pts.shape[1] == 3 else np.c_[pts, np.zeros(len(pts))]; w = rng.integers(0, 10, len(pts))
    for k in range(10):
        q = pts[w == k]
        if len(q): sc.put(_P[k], q, rng.uniform(0, 360, len(q)), rng.uniform(.93, 1.08, (len(q), 1)).repeat(3, 1), (CLOTHES[rng.integers(0, 9, len(q))]**.9))
