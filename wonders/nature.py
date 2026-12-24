"""Lake Toba, Padar Island and Kelimutu: real ground heights (AWS Terrain Tiles) with mapped shores and lakes (OpenStreetMap)."""
import sys
import numpy as np
from scipy.ndimage import distance_transform_edt, gaussian_filter
from .core import *
from . import land, life
from .land import *
from .stone import Dem, fbm, smoothstep, land_color

mat("hills", "terrain", (255, 255, 255), rough=1, bump=.45, scale=5, p0=2, p1=3); mat("hillsfar", "terrain", (255, 255, 255), rough=1, bump=.8, scale=55, p0=2, p1=3)
mat("lake", "water", (255, 255, 255), rough=.05, bump=.45, scale=5); mat("sea", "water", (255, 255, 255), rough=.05, bump=.6, scale=3.2, p0=2); mat("crater", "water", (255, 255, 255), rough=.05, bump=.30, scale=1.6, p0=4)
mat("hull", "plain", (112, 66, 38), rough=.4, scale=.6); mat("hullwhite", "plain", (236, 234, 226), rough=.4); mat("rope", "plain", (60, 54, 48), rough=.8); mat("sail", "plain", (222, 210, 186), rough=.9); mat("tuftdry", "leaf", (186, 164, 96), rough=.7, p0=.4); mat("tuftgreen", "leaf", (128, 140, 66), rough=.7, p0=.4); mat("woodstep", "plain", (150, 134, 112), rough=.9, bump=.5, scale=.2)
SQ = lambda c: np.clip(np.asarray(c, float)/255, 0, 1)**1.1     # screen colour to stored vertex colour


def patch(sc, f, col, x0, x1, y0, y1, step, m, hole=None):
    x = np.arange(x0, x1+step/2, step); y = np.arange(y0, y1+step/2, step); X, Y = np.meshgrid(x, y); Z = f(X, Y); gy, gx = np.gradient(Z, step); C = col(X, Y, Z, np.hypot(gx, gy))
    if hole: a, b, c, d = hole; k = (X > a+2*step) & (X < b-2*step) & (Y > c+2*step) & (Y < d-2*step); Z = np.where(k, Z-60, Z)
    sc.put(Mesh().grid(np.stack([X, Y, Z], -1), m, C=C))


def far_land(sc, name, lat0, lon0, z0, hole, half, step, sea=None, col=None, cap=False, base=None):
    """Country out to the horizon, sinking with the curve of the Earth."""
    D = Dem(name, lat0, lon0, fix=False); D.h = np.where(D.h < -30, -5, D.h); from scipy.ndimage import median_filter; m7 = median_filter(D.h, 7); D.h = np.where(np.abs(D.h-m7) > 220, m7, D.h); x = np.arange(max(-half, D.x0+200), min(half, D.x1-200), step); y = np.arange(max(-half, D.y0+200), min(half, D.y1-200), step); X, Y = np.meshgrid(x, y); Z = D.at(X, Y, order=1); gy, gx = np.gradient(Z, step); s = np.hypot(gx, gy); wet = Z < (2.5 if sea is not None else -99)
    C = col(X, Y, Z, s) if col else tone(D, X, Y, land_color(Z, s*1.2, X, Y, 2600, low=(92, 114, 58), high=(48, 74, 40), dry=(136, 134, 82), rock=(122, 112, 96)), .55)
    if sea is not None: C = np.where(wet[..., None], SQ(sea), C)
    a, b, c, d = hole; k = smoothstep(0, 1500 if step > 200 else 2*step, np.minimum(np.minimum(X-a, b-X), np.minimum(Y-c, d-Y))); a, b, c, d = base or hole; away = np.hypot(np.maximum(np.maximum(a-X, X-b), 0), np.maximum(np.maximum(c-Y, Y-d), 0)); Z = Z-90*k-700*smoothstep(4*step, 8*step, np.minimum(np.minimum(X-a, b-X), np.minimum(Y-c, d-Y)))-away**2/(2*6371000); sc.put(Mesh().grid(np.stack([X, Y, np.where(wet, Z-30, Z)], -1), "hillsfar", C=C))
    if cap:   # the open sea as part of the globe, so the horizon is round
        t, r = np.meshgrid(np.linspace(0, 2*np.pi, 361), np.r_[0, np.geomspace(2000, 9e5, 150)]); X, Y = r*np.cos(t), r*np.sin(t); away = np.hypot(np.maximum(np.maximum(a-X, X-b), 0), np.maximum(np.maximum(c-Y, Y-d), 0)); sc.put(Mesh().grid(np.stack([X, Y, -.05-away**2/(2*6371000)], -1), "sea", C=np.broadcast_to(SQ(sea), (*X.shape, 3))))


def tone(D, X, Y, C, k=.6, gain=2.1):
    """Blend formula colours with the real Sentinel-2 colour, except where the satellite saw cloud."""
    from scipy.ndimage import gaussian_filter as gf
    R = np.clip(D.at(X, Y, D.rgb), 0, 1); cl = gf(((R.min(-1) > .30)).astype(float), 1.2)[..., None]; k = k*np.clip(1-cl*3, 0, 1); G = np.clip(R*gain-.03, 0, 1)**1.25; G = (G*.62+G.mean(-1, keepdims=True)*np.array([.40, .38, .30]))*np.array([1.04, .92, .72]); return C*(1-k)+G*k


def boat(L=24):
    """Two-masted wooden boat of the phinisi kind."""
    g = Mesh(); t = np.linspace(-1, 1, 25); a = np.linspace(-1, 1, 13); W = L*.125*(1-np.abs(t)**2.6*.93); keel = -1.1+1.9*np.abs(t)**4; top = 1.3+1.5*np.clip(t, 0, 1)**2+.9*np.clip(-t, 0, 1)**2; P = np.array([[(w*np.sign(q)*abs(q)**.6 if abs(q) > 0 else 0, y*L/2, k+(h-k)*abs(q)**1.7) for q in a] for y, w, k, h in zip(t, W, keel, top)]); g.grid(P[:, ::-1], "hull"); g.grid(np.stack([P[:, 0]-[0, 0, .35], P[:, -1]-[0, 0, .35]], 1), "bamboo"); g.grid(np.stack([P[:, -1]+[.02, 0, .10], P[:, -1]-[-.03, 0, .22]], 1), "hullwhite"); g.grid(np.stack([P[:, 0]-[.02, 0, -.10], P[:, 0]-[.03, 0, .22]], 1)[:, ::-1], "hullwhite")
    g.box((0, -.14*L, 1.1), (L*.15, L*.42, 1.9), "hullwhite"); g.box((0, -.14*L, 3.0), (L*.19, L*.48, .14), "hull"); g.box((0, -.22*L, 3.14), (L*.12, L*.20, 1.7), "hullwhite"); g.box((0, -.22*L, 4.84), (L*.17, L*.27, .12), "hull")
    for y, h in ((.20*L, .78*L), (-.10*L, .66*L)): g.lathe([(.16, 1), (.12, h*.6), (.05, h)], "hull", 8, (0, y, 0)); [g.tube([(s*W[12]*.95, y-1.5, 1.4), (0, y, h*.93)], .02, "rope", 4) for s in (-1, 1)]
    g.tube([(0, L*.46, 2.6), (0, L*.70, 4.6)], .10, "hull", 7); [g.tube([(0, L*.69, 4.5), (0, y, h)], .02, "rope", 4) for y, h in ((.20*L, .74*L), (.20*L, .5*L))]; g.tube([(0, .20*L, .74*L), (0, -.10*L, .62*L)], .02, "rope", 4); [g.tube([(0, y, 5.4), (0, y-.24*L, 5.9)], .22, "sail", 8) for y in (.19*L, -.11*L)]; return g


def ferry(L=22):
    """Wooden two-deck passenger boat, as used between Parapat and Samosir."""
    g = Mesh(); t = np.linspace(-1, 1, 25); a = np.linspace(-1, 1, 13); W = L*.105*(1-np.abs(t)**3.2*.80); keel = -.8+1.0*np.clip(t, 0, 1)**4; top = 1.0+.9*np.clip(t, 0, 1)**2.2; P = np.array([[(w*np.sign(q)*abs(q)**.6 if q else 0, y*L/2, k+(h-k)*abs(q)**1.7) for q in a] for y, w, k, h in zip(t, W, keel, top)]); g.grid(P[:, ::-1], "hullwhite"); g.grid(np.stack([P[:, 0]-[0, 0, .1], P[:, -1]-[0, 0, .1]], 1), "hull"); [g.grid(np.stack([P[:, k]+[s*.03, 0, .02], P[:, k]+[s*.03, 0, .28]], 1)[:, ::-s], "ferryblue") for k, s in ((0, -1), (-1, 1))]
    for z, l, w in ((1.0, .66, .175), (3.35, .56, .165)):
        g.box((0, -.06*L, z), (L*w, L*l, .12), "hull"); [g.box((x*L*w/2, y, z), (.10, .10, 2.3), "hullwhite") for x in (-1, 1) for y in np.linspace(-.06*L-L*l/2+.1, -.06*L+L*l/2-.1, 9)]; [g.box((x*L*w/2, -.06*L, z+h), (.05, L*l, .07), "ferryblue") for x in (-1, 1) for h in (.45, .9)]; g.box((0, -.06*L, z+2.25), (L*w+.7, L*l+.8, .12), "ferryblue" if z > 2 else "hullwhite"); [g.box((x*.8, y, z+.1), (1.1, .5, .5), "hull") for x in (-1, 1) for y in np.linspace(-.06*L-L*l/2+1, -.06*L+L*l/2-2.6, 7)]
    g.box((0, .17*L, 3.45), (L*.12, 1.9, 2.0), "hullwhite"); g.box((0, .17*L+.96, 4.3), (L*.10, .05, .9), "rope"); g.lathe([(.05, 5.7), (.04, 9)], "hullwhite", 6, (0, -.2*L, 0)); return g
mat("ferryblue", "plain", (44, 98, 140), rough=.5)


def toba():
    sc = Scene("toba"); rng = np.random.default_rng(11); LAT, LON = 2.62, 98.82; D = Dem("toba", LAT, LON); DF = Dem("tobafar", LAT, LON); sc.env = ["sun 96 27", "sky 0.80 1.2 0.50 0.8 5.5", "fog 0.000016 3200 0"]
    lv = 903.0; flat = gaussian_filter((np.abs(D.h-901) < 7).astype(float), 1.2); g = np.hypot(*np.gradient(D.h)); from scipy.ndimage import label
    lab, n = label((np.abs(D.h-901.5) < 5.5) & (g < 3.0)); big = np.argmax(np.bincount(lab.ravel())[1:])+1; W = lab == big; soft = gaussian_filter(W.astype(float), .8); depth = distance_transform_edt(W)*76; D.h = np.where(W, 890-np.minimum(depth*.2, 300), np.maximum(D.h, 905.5)); sc.meta["lake_km2"] = float(W.sum()*76.3*76.5/1e6)
    H = lambda x, y: D.at(x, y, order=3)
    def col(X, Y, Z, s): c = land_color(Z, s*1.35, X, Y, 700, low=(88, 108, 56), high=(48, 74, 40), dry=(112, 114, 70), rock=(126, 114, 96)); f = smoothstep(-.35, .50, fbm(X/1500, Y/1500, 6)+.00020*(Z-1150)+.25*np.minimum(s, 1))[..., None]; return tone(D if np.abs(X).max() < 1e5 else DF if np.abs(X).max() < 2e5 else Dem("sumatra", LAT, LON, fix=False), X, Y, c*(1-f)+SQ((44, 68, 36))*f, .62)
    # stand on the rim where most of the lake can be seen
    def lookout(x0, x1, y0, y1, az, floor, n=34):
        gx, gy = np.meshgrid(np.linspace(x0, x1, n), np.linspace(y0, y1, n)); gx, gy = gx.ravel(), gy.ravel(); z = H(gx, gy)+22; best = np.zeros(len(gx)); r = np.r_[np.arange(80, 3000, 80), np.arange(3000, 34000, 300)]
        for a in np.radians(az+np.linspace(-34, 34, 13)):
            px, py = gx[:, None]+r*np.sin(a), gy[:, None]+r*np.cos(a); g = np.maximum(D.at(px, py), lv); wet = D.at(px, py, depth) > 100; ang = (g-z[:, None])/r; up = np.maximum.accumulate(ang, 1); best += (wet & (ang >= up-1e-6)).sum(1)+3*(wet & (ang >= up-1e-6) & (r < 9000)).sum(1)
        best[z < floor] = -1; i = np.argmax(best); return np.array([gx[i], gy[i]]), float(z[i]-22)
    V, vz = lookout(-38500, -32500, 28000, 37500, 140, 1330); V2, vz2 = lookout(9000, 21000, -2000, 11000, 285, 1180); boxes = [(p[0]-3800, p[0]+3800, p[1]-3800, p[1]+3800) for p in (V, V2)]; box = boxes[0]; sc.meta["rims"] = [[*map(float, V), vz], [*map(float, V2), vz2]]
    fine = lambda x, y: H(x, y)+fbm(x/140, y/140, 5)*16*smoothstep(905, 960, H(x, y)); base = Mesh(); xs = np.arange(D.x0+1500, D.x1-1500, 74); ys = np.arange(D.y0+1500, D.y1-1500, 74); X, Y = np.meshgrid(xs, ys); Z = H(X, Y); gy, gx = np.gradient(Z, 74); C = col(X, Y, Z, np.hypot(gx, gy))
    for a0, b0, c0, d0 in boxes: Z = np.where((X > a0+148) & (X < b0-148) & (Y > c0+148) & (Y < d0-148), Z-60, Z)
    sc.put(Mesh().grid(np.stack([X, Y, Z-(X**2+Y**2)/(2*6371000)*0], -1), "hillsfar", C=C)); [patch(sc, fine, col, *q, 9, "hills") for q in boxes]; far_land(sc, "tobafar", LAT, LON, 0, (D.x0+2300, D.x1-2300, D.y0+2300, D.y1-2300), 146000, 300, (18, 52, 84), col, cap=True); far_land(sc, "sumatra", LAT, LON, 0, (-143000, 143000, -143000, 143000), 500000, 1200, (18, 52, 84), col, base=(D.x0+2300, D.x1-2300, D.y0+2300, D.y1-2300))
    x = np.linspace(D.x0-3e4, D.x1+3e4, 60); X, Y = np.meshgrid(np.arange(D.x0, D.x1, 222), np.arange(D.y0, D.y1, 222)); d = D.at(X, Y, depth); from scipy.ndimage import binary_dilation; near_ = binary_dilation(d > 0, iterations=3); k = smoothstep(0, 900, d)[..., None]; C = SQ((58, 96, 98))*(1-k)+SQ((24, 50, 70))*k; sc.put(Mesh().grid(np.stack([X, Y, np.where(near_, lv, -2000)], -1), "lake", C=C))
    F = Forest(40, .5)
    for bx, W0 in zip(boxes, (V, V2)):
        q = np.c_[rng.uniform(bx[0], bx[1], 300000), rng.uniform(bx[2], bx[3], 300000)]; z = fine(*q.T); d0 = np.hypot(q[:, 0]-W0[0], q[:, 1]-W0[1]); keep = (z > 912) & (d0 > 45) & (fbm(q[:, 0]/420, q[:, 1]/420, 5) > -.34); F.plant(sc, np.c_[q[keep], z[keep]-.4], rng, (.6, 1.2), .03); g = W0+rng.normal(size=(9000, 2))*20; sc.put(life.tuft(3, 40, .45, .22, "tuftgreen"), np.c_[g, fine(*g.T)-.02], rng.uniform(0, 360, 9000))
    b = ferry(24); bz = np.array([[-25000, 21000], [-25060, 21090], [-24300, 20400], [-27500, 24500], [13000, 13500], [6500, 14500], [3000, 21000]], float); bz = bz[D.at(*bz.T, depth) > 90]; sc.put(b, np.c_[bz, np.full(len(bz), lv)], rng.uniform(0, 360, len(bz))); sc.meta["boats"] = bz.tolist()
    sc.orbit((1500, 500, 900), 66000, 30000, 48, 200, 46); at = lambda p, z, az, r, tz: (p[0]+r*math.sin(math.radians(az)), p[1]+r*math.cos(math.radians(az)), tz)
    sc.cam("hero", (*V, vz+34), at(V, vz, 138, 9000, 860), 50); sc.cam("parapat", (*V2, vz2+34), at(V2, vz2, 285, 9000, 700), 50); sc.cam("caldera", (-30000, -62000, 26000), (3500, 0, -2500), 42); sc.cam("samosir", (21000, -9000, 3300), (2500, 5500, 900), 44); sc.cam("top", (0, -2500, 105000), (0, 0, 900), 46); q = bz[0]; sc.cam("boat", (q[0]-46, q[1]-30, lv+6), (q[0], q[1], lv+7), 40)
    sc.label("About 100 km long", (-33000, 32000, 920), (31000, -29500, 920)); sc.label("Up to 30 km wide", (-14500, -15500, 920), (12500, 11000, 920)); sc.label("Samosir Island", (-1000, 1500, 1500)); sc.label("Surface about 900 m above the sea", (20500, -20500, 910)); sc.label("Up to 505 m deep", (-13500, 29000, 910)); sc.write()


def padar():
    sc = Scene("padar"); rng = np.random.default_rng(12); LAT, LON = -8.6575, 119.5694; D = Dem("padar", LAT, LON, fix=False); D.h = np.where(D.h < -30, 0, D.h); S = osm("osm_padar", LAT, LON); sc.env = ["sun 62 30", "sky 0.80 1.1 0.46 1.2 9.0", "fog 0.000022 500 0"]
    step = 8.0; gx = np.arange(D.x0, D.x1, step); gy = np.arange(D.y0, D.y1, step); X, Y = np.meshgrid(gx, gy); from PIL import Image, ImageDraw
    im = Image.new("L", (len(gx), len(gy)), 0); d = ImageDraw.Draw(im); px = lambda P: [((x-D.x0)/step, (y-D.y0)/step) for x, y in P]
    for t, P in S:
        if t.get("natural") == "coastline" and np.allclose(P[0], P[-1]): d.polygon(px(P), fill=1)
    L = np.array(im, bool); L |= D.at(X, Y) > np.where(X < -3786, 10, np.where((X < 6118) & (np.abs(Y) < 5840), 14, 3)); land_d = gaussian_filter(distance_transform_edt(L)*step, .7); sea_d = distance_transform_edt(~L)*step
    be = Image.new("L", im.size, 0); d = ImageDraw.Draw(be); pink = Image.new("L", im.size, 0); dp = ImageDraw.Draw(pink); dark = Image.new("L", im.size, 0); dk = ImageDraw.Draw(dark)
    for t, P in S:
        if t.get("natural") == "beach" and len(P) > 3:
            d.polygon(px(P), fill=255)
            if "Pink" in t.get("name", ""): dp.polygon(px(P), fill=255)
            if "Black" in t.get("name", ""): dk.polygon(px(P), fill=255)
    A = lambda a: gaussian_filter(np.array(a, float)/255, 1.1); be, pink, dark = A(be), A(pink), A(dark); raw = D.at(X, Y, order=3); base = np.where(L, np.maximum(gaussian_filter(np.maximum(raw, 0), .6), .4+np.minimum(land_d*.10, 7)), -np.minimum(sea_d*.06, 40)-.4); base = np.where(L & (be > .3), np.minimum(base, .3+land_d*.07), base); base = gaussian_filter(base, .55)
    class Q: pass
    q = Dem.__new__(Dem); q.x0, q.x1, q.y0, q.y1 = D.x0, D.x0+step*len(gx), D.y0, D.y0+step*len(gy); q.h = base[::-1]; look = lambda a, x, y: Dem.at(q, x, y, a[::-1])
    def H(x, y): z = Dem.at(q, x, y, order=3); k = smoothstep(3, 30, z); r = 1-np.abs(fbm(x/120, y/120, 4))*2.2; return z+k*(fbm(x/75, y/75, 5)*7+(r-.55)*9)
    def col(x, y, z, s):
        n = fbm(x/110, y/110, 5)[..., None]; g = SQ((168, 146, 92))*(.5-n*.8)+SQ((124, 126, 66))*(.5+n*.8); gul = smoothstep(.05, .30, fbm(x/160+9, y/160, 4)-.0018*(z-40))[..., None]; g = g*(1-gul*.6)+SQ((82, 98, 48))*gul*.6; rk = smoothstep(.55, 1.05, s+.3*n[..., 0])[..., None]; g = g*(1-rk)+SQ((112, 88, 68))*rk*(1+n*.6); b, p, k = (look(a, x, y)[..., None] for a in (be, pink, dark)); sand = SQ((236, 220, 192)); sand = sand*(1-p)+SQ((238, 188, 172))*p; sand = sand*(1-k)+SQ((112, 102, 96))*k; b = np.clip(b*1.8, 0, 1)*smoothstep(7, 3, z)[..., None]; w = smoothstep(.9, .1, z)[..., None]; g = g*(1-b)+sand*b; return g*(1-w)+SQ((180, 168, 136))*w if x.shape[0] < 3 else (lambda t: t*(1-b)+(g*(1-w)+SQ((180, 168, 136))*w)*b)(tone(D, x, y, g*(1-w)+SQ((180, 168, 136))*w, .45, 1.75))
    F0 = (-3400, 1800, -3900, 1900); patch(sc, H, col, D.x0+20, D.x1-20, D.y0+20, D.y1-20, 13, "hillsfar", F0); patch(sc, H, col, *F0, 3.6, "hills")
    x = np.arange(D.x0, D.x1, 14); X2, Y2 = np.meshgrid(x, np.arange(D.y0, D.y1, 14)); dd = look(sea_d, X2, Y2)*(1+.35*fbm(X2/170, Y2/170, 4)); rgb = np.clip(D.at(X2, Y2, D.rgb), 0, 1); tq = np.clip(rgb[..., 1]*2.1-rgb[..., 2]*.4-.12, 0, .75)[..., None]*smoothstep(100, 1500, np.minimum(np.minimum(X2-D.x0, D.x1-X2), np.minimum(Y2-D.y0, D.y1-Y2)))[..., None]; a = np.exp(-dd/62)[..., None]; b = np.exp(-dd/16)[..., None]; C = SQ((14, 48, 78))*(1-a)+SQ((40, 146, 150))*a; C = C*(1-b)+SQ((150, 214, 196))*b; C = C*(1-tq*.55)+SQ((56, 176, 172))*tq*.55
    sc.put(Mesh().grid(np.stack([X2, Y2, 0*X2], -1), "sea", C=np.clip(C, 0, 1))); far_land(sc, "komodo", LAT, LON, 0, (D.x0+60, D.x1-60, D.y0+60, D.y1-60), 60000, 130, (14, 48, 78), cap=True)
    trail = [P for t, P in S if t.get("highway") == "path" and np.hypot(*(P.mean(0)-[-1440, -2436])) < 420]; P = max(trail, key=len); ln = LineString(P); u = np.arange(0, ln.length, .42); pts = np.array([ln.interpolate(a).coords[0] for a in u]); z = H(*pts.T); st = Mesh().box((0, 0, -.5), (1.9, .46, .56), "woodstep"); dr = np.gradient(pts, axis=0); sc.put(st, np.c_[pts, z], np.degrees(np.arctan2(dr[:, 1], dr[:, 0]))-90)
    ks = rng.choice(len(pts), 60, replace=False); life.crowd(sc, np.c_[pts[ks]+rng.uniform(-.6, .6, (60, 2)), z[ks]+.06], rng)
    top = pts[np.argmax(z)]; gx, gy = np.meshgrid(np.arange(-1500, -1100, 6), np.arange(-3000, -2350, 6)); zz = H(gx, gy); s = zz-.10*np.hypot(gx+1300, gy+2620); i = np.argmax(s); E = np.array([gx.ravel()[i], gy.ravel()[i]]); ez = float(zz.ravel()[i]); sc.meta["view"] = [*map(float, E), ez]
    n = 150000; r = 85*np.sqrt(rng.uniform(size=n)); a = rng.uniform(0, 6.28, n); p = E+np.c_[r*np.cos(a), r*np.sin(a)]; i = rng.integers(0, len(pts), n//2); p[:n//2] = pts[i]+np.c_[np.cos(a[:n//2]), np.sin(a[:n//2])]*(2.1+np.abs(rng.normal(size=(n//2, 1)))*7); z = H(*p.T); w = rng.integers(0, 4, n); T = [life.tuft(i, 34, .42, .13, "tuftdry" if i < 3 else "tuftgreen") for i in range(4)]; [sc.put(T[k], np.c_[p[w == k], z[w == k]-.02], rng.uniform(0, 360, (w == k).sum()), rng.uniform(.5, 1.2, ((w == k).sum(), 1))) for k in range(4)]
    Fr = Forest(36, .3); p = np.c_[rng.uniform(-3400, 1800, 110000), rng.uniform(-3900, 1900, 110000)]; z = H(*p.T); k = (z > 3) & (fbm(p[:, 0]/160+9, p[:, 1]/160, 4)-.0018*(z-40) > .12) & (rng.uniform(size=len(p)) < .9); Fr.plant(sc, np.c_[p[k], z[k]-.2], rng, (.22, .48), .06); p = p[(z > 4) & (rng.uniform(size=len(p)) < .045)]; Fr.plant(sc, np.c_[p, H(*p.T)-.2], rng, (.2, .5), .25)
    bt = boat(27); sb = boat(17); q0 = np.array([[-1900, -2350], [-1990, -2480], [-2080, -2300], [-1180, -2060], [-1080, -1960], [-1720, -2560], [-900, -1500], [-1650, -300+0], [-1560, 420]], float); q0 = q0[look(sea_d, *q0.T) > 25]; sc.meta['boats'] = q0.tolist(); sc.put(bt, np.c_[q0[::2], np.zeros(len(q0[::2]))], rng.uniform(0, 360, len(q0[::2]))); sc.put(sb, np.c_[q0[1::2], np.zeros(len(q0[1::2]))], rng.uniform(0, 360, len(q0[1::2])))
    life.crowd(sc, [[E[0]-5.2, E[1]+13, float(H(E[0]-5.2, E[1]+13))], [E[0]-4.2, E[1]+13.6, float(H(E[0]-4.2, E[1]+13.6))]], rng)
    sc.orbit((-1500, -1600, 40), 3000, 1150, 48, 180, 40); sc.cam("hero", (-1150, -3250, 420), (-1600, -1700, 0), 46); sc.cam("viewpoint", (E[0]+2, E[1]-7, ez+5.5), (E[0]-300, E[1]+900, -60), 60); sc.cam("above", (300, -900, 8600), (300, -700, 0), 50); sc.cam("beach", (-1440, -1980, 60), (-1600, -2130, 0), 60); sc.cam("island", (4200, -5200, 2300), (300, -300, 0), 42); sc.cam("boats", (q0[0][0]+38, q0[0][1]-34, 8), (q0[0][0], q0[0][1], 6), 46); sc.cam("steps", (*(pts[len(pts)//2]+[7, -7]), float(H(*(pts[len(pts)//2]+[7, -7])))+2.6), (*pts[len(pts)//2+60], float(H(*pts[len(pts)//2+60]))+1), 55)
    pk = (2095., -54.); sc.label("Highest ground, about 250 m", (*pk, 0), (*pk, float(H(*pk)))); sc.label("Pink Beach", (-2584, -690, 8)); sc.label("Black Sand Beach", (-2346, -1830, 8)); sc.label("White sand bay", (-1548, -2052, 8)); sc.label("Viewpoint", (*E, ez+4)); sc.write()


def kelimutu():
    sc = Scene("kelimutu"); rng = np.random.default_rng(13); LAT, LON = -8.7670, 121.8170; D = Dem("kelimutu", LAT, LON); S = osm("osm_keli", LAT, LON); sc.env = ["sun 78 24", "sky 0.90 1.3 0.52 1.0 15.2", "fog 0.00007 260 900"]
    P = {t["name"]: Polygon(p) for t, p in S if t.get("natural") == "water"}; step = 4.0; h = 1500.0; ax = np.arange(-h, h, step); X, Y = np.meshgrid(ax, ax)
    # Mapped outlines are the water's edge (they match the satellite picture). Water levels are estimated from the height tiles at the shore.
    lakes = [("Tiwu Ata Polo", 1511, (30, 66, 58), .60), ("Tiwu Nuwa Muri Koo Fai", 1507, (58, 160, 158), .70), ("Tiwu Ata Mbupu", 1508, (24, 46, 50), .62)]
    from scipy.interpolate import griddata
    Z = D.at(X, Y, order=1); union = unary_union(list(P.values())); shapely.prepare(union); ins = shapely.contains_xy(union.buffer(75), X, Y); R0 = Z.copy(); bad = ins | (Z < 1000) & (np.hypot(X, Y) < 600); from scipy.ndimage import binary_dilation, grey_closing
    k = distance_transform_edt(bad, return_distances=False, return_indices=True); Z = np.where(bad, Z[tuple(k)], Z); Z = np.where(bad, gaussian_filter(Z, 9), Z); Z = gaussian_filter(Z, 1.5); info = []
    for n, lv, c, f in lakes:
        g = P[n]; m = shapely.contains_xy(g, X, Y); di = distance_transform_edt(m)*step; out = distance_transform_edt(~m)*step; n2 = fbm(X/52, Y/52, 5); wall = lv-1+np.maximum(out-3, 0)*(1.75+1.6*n2)+np.maximum(out-55, 0)*1.5; Z = np.where(m, lv-3-np.minimum(di*.8, 40), np.minimum(Z, wall)); rim = float(np.median(Z[(out > 50) & (out < 80)])); info.append((n, lv, rim, float(g.area)))
    sc.meta["lakes"] = info
    q = Dem.__new__(Dem); q.x0, q.x1, q.y0, q.y1 = -h-step/2, h-step/2, -h-step/2, h-step/2; q.h = Z[::-1]; near = distance_transform_edt(~shapely.contains_xy(union, X, Y))*step; look = lambda a, x, y: Dem.at(q, x, y, a[::-1])
    def H(x, y): z = Dem.at(q, x, y, order=1); g = look(steep, x, y); e = 1-np.abs(fbm(x/38, y/38, 5))*2; return z+look(lift, x, y)*(g*(e-.5)*13+fbm(x/24, y/24, 5)*(1.2+4*g))
    gy, gx = np.gradient(Z, step); steep = smoothstep(.45, 1.3, gaussian_filter(np.hypot(gx, gy), 1.2)); lift = smoothstep(4, 26, near); bare = np.clip(np.exp(-near/95)*(.72+.9*fbm(X/210+3, Y/210, 3))+.38*fbm(X/80, Y/80, 5), 0, 1)
    def col(x, y, z, s):
        n = fbm(x/55, y/55, 5)[..., None]; band = fbm(x/260, z/9.0, 4)[..., None]; rock = SQ((158, 142, 122))*(.5-n*.7)+SQ((116, 96, 80))*(.5+n*.7); rock = rock*(1+band*.55); rock = rock*(1-.35*smoothstep(.2, .5, -n)) ; ash = SQ((186, 174, 154))*(1+n*.4); f = SQ((50, 72, 38))*(.5-n*.8)+SQ((78, 92, 50))*(.5+n*.8); b = look(bare, x, y)[..., None]; f = tone(D, x, y, f, .45, 2.0) if x.shape[0] > 3 else f; c = f*(1-smoothstep(.28, .62, b))+ash*smoothstep(.28, .62, b); st = smoothstep(.75, 1.25, s)[..., None]; return np.clip(c*(1-st)+rock*st, 0, 1)
    patch(sc, H, col, -1300, 800, -900, 1000, 2.6, "hills"); hf = lambda x, y: np.where(np.maximum(abs(x), abs(y)) < 1480, H(np.clip(x, -1490, 1490), np.clip(y, -1490, 1490)), D.at(x, y, order=3)+0*x)
    def cf(x, y, z, s): c = tone(D, x, y, land_color(z, s, x, y, 420, low=(84, 104, 52), high=(46, 74, 36), dry=(108, 112, 64), rock=(120, 106, 88)), .5, 2.0); i = (np.maximum(abs(x), abs(y)) < 1450)[..., None]; return np.where(i, col(np.clip(x, -1490, 1490), np.clip(y, -1490, 1490), z, s), c)
    patch(sc, hf, cf, -3480, 3480, -3480, 3480, 11, "hillsfar", (-1300, 800, -900, 1000))
    for n, lv, c, _ in lakes:
        g = P[n].buffer(8); x0, y0, x1, y1 = g.bounds; xx, yy = np.meshgrid(np.linspace(x0, x1, 160), np.linspace(y0, y1, 160)); e = np.clip((H(xx, yy)-lv+16)/16, 0, 1)[..., None]*.55; swirl = fbm(xx/70, yy/70, 5)[..., None]; base = SQ(c)*(1+swirl*.35); C = base*(1-e)+np.clip(SQ(c)*1.5+.06, 0, 1)*e; ok = shapely.contains_xy(g, xx, yy); m = Mesh().grid(np.stack([xx, yy, np.where(ok, lv, lv-40)], -1), "crater", C=np.clip(C, 0, 1)); sc.put(m)
    far_land(sc, "flores", LAT, LON, 0, (-3400, 3400, -3400, 3400), 40000, 120, (14, 48, 78), cap=True)
    way = [p for t, p in S if t.get("highway") in ("steps", "footway", "path") and np.abs(p).max() < 1100]; st = Mesh().box((0, 0, -.5), (2.0, .5, .55), "floorstone2"); tr = []
    for p in way:
        ln = LineString(p); u = np.arange(0, ln.length, .48)
        if len(u) < 3: continue
        a = np.array([ln.interpolate(k).coords[0] for k in u]); dr = np.gradient(a, axis=0); sc.put(st, np.c_[a, H(*a.T)+.05], np.degrees(np.arctan2(dr[:, 1], dr[:, 0]))-90); tr.append(a)
    tr = np.vstack(tr); k = rng.choice(len(tr), 90, replace=False); life.crowd(sc, np.c_[tr[k], H(*tr[k].T)+.1], rng)
    E = np.array([-515., 285.]); gx, gy = np.meshgrid(np.arange(-590, -430, 5), np.arange(180, 360, 5)); zz = H(gx, gy); i = np.argmax(zz); E = np.array([gx.ravel()[i], gy.ravel()[i]]); ez = float(zz.ravel()[i]); sc.meta["summit"] = [*map(float, E), ez]
    m = Mesh(); [m.box((0, 0, .6*i), (7.5-1.5*i, 7.5-1.5*i, .6), "floorstone2") for i in range(4)]; m.box((0, 0, 2.4), (1.0, 1.0, 2.2), "hullwhite", top=(.7, .7)); sc.put(m, [[*E, ez-.5]]); life.crowd(sc, [[E[0]+x, E[1]+y, ez+z] for x, y, z in ((2.1, 1, .7), (1.4, -2.0, .7), (3.1, -.4, .1), (-2, -2.4, .7), (.5, 2.4, .7))], rng)
    F = Forest(40, .4); p = np.c_[rng.uniform(-3400, 3400, 200000), rng.uniform(-3400, 3400, 200000)]; z = hf(*p.T); i = np.maximum(abs(p[:, 0]), abs(p[:, 1])) < 1450; b = np.where(i, look(bare, np.clip(p[:, 0], -1490, 1490), np.clip(p[:, 1], -1490, 1490)), 0); s = np.where(i, look(steep, np.clip(p[:, 0], -1490, 1490), np.clip(p[:, 1], -1490, 1490)), 0); k = (b < .20) & (s < .4) & (fbm(p[:, 0]/260, p[:, 1]/260, 4) > -.10) & (np.hypot(p[:, 0]-E[0]-20, p[:, 1]-E[1]) > 60); F.plant(sc, np.c_[p[k], z[k]-.3], rng, (.35, .95), .0)
    p = np.c_[rng.uniform(-1300, 800, 260000), rng.uniform(-900, 1000, 260000)]; b, s = look(bare, *p.T), look(steep, *p.T); k = (b < .42+.12*fbm(p[:, 0]/14, p[:, 1]/14, 3)) & (s < .6) & (np.hypot(p[:, 0]-E[0], p[:, 1]-E[1]) > 7); bs = [life.shrub(i, .7, .9, m, 420, .2) for i, m in enumerate(("leafdark", "leaf"))]; w = rng.integers(0, 2, k.sum()); p = p[k]; [sc.put(bs[j], np.c_[p[w == j], H(*p[w == j].T)-.1], rng.uniform(0, 360, (w == j).sum()), rng.uniform(.5, 2.1, ((w == j).sum(), 1))) for j in range(2)]
    for (cx, cy), n, R in ((E, 60000, 46), ((-172, -92), 90000, 75)):   # grass where a camera stands close to the ground
        r = R*np.sqrt(rng.uniform(size=n)); a = rng.uniform(0, 6.28, n); p = np.c_[cx+r*np.cos(a), cy+r*np.sin(a)]; k = (look(steep, *p.T) < .55) & (look(bare, *p.T) < .5) & (np.maximum(abs(p[:, 0]-E[0]), abs(p[:, 1]-E[1])) > 3.9); p = p[k]; w = rng.integers(0, 3, len(p)); [sc.put(life.tuft(20+j, 34, .30, .15, "tuftdry" if j == 2 else "tuftgreen"), np.c_[p[w == j], H(*p[w == j].T)-.03], rng.uniform(0, 360, (w == j).sum()), rng.uniform(.5, 1.3, ((w == j).sum(), 1))) for j in range(3)]
    sc.orbit((-200, 60, 1500), 1250, 2080, 48, 235, 40); sc.cam("hero", (-430, -330, 1700), (20, 0, 1490), 50); sc.cam("summit", (E[0]-13, E[1]+5, ez+7.5), (E[0]+330, E[1]-130, 1545), 56); sc.cam("mbupu", (-640, 200, 1640), (-980, 365, 1490), 50); sc.cam("wall", (-205, 195, 1534), (60, 60, 1524), 62); sc.cam("top", (-330, 30, 3700), (-330, 60, 1500), 40); sc.cam("rim", (-172, -92, float(H(-172, -92))+32), (20, 20, 1530), 56)
    sc.label("Summit, 1,639 m above the sea", (*E, ez+6)); sc.label("Tiwu Ata Polo", (70, -199, 1513)); sc.label("Tiwu Nuwa Muri Koo Fai, 127 m deep", (-102, 124, 1509)); sc.label("Tiwu Ata Mbupu", (-978, 359, 1510)); b = P["Tiwu Nuwa Muri Koo Fai"].bounds; sc.label("About 450 m across", (b[0], (b[1]+b[3])/2, 1509), (b[2], (b[1]+b[3])/2, 1509)); sc.write()
mat("floorstone2", "paving", (170, 162, 150), (146, 138, 126), rough=.9, bump=.6, scale=.5, p0=1); mat("bamboo", "plain", (150, 122, 78), rough=.55)

if __name__ == "__main__": [globals()[n]() for n in sys.argv[1:]]
