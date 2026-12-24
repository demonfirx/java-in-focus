"""Building blocks: every shape in this project is made here from numbers and formulas. Units are metres, z is up."""
import json, math, pathlib
import numpy as np
import mapbox_earcut as earcut
from shapely.geometry import Polygon

ROOT = pathlib.Path(__file__).resolve().parent.parent
BUILD = ROOT / "build"
KIND = {k: i for i, k in enumerate("plain marble stone ground water terrain thatch tex leaf paving facade metal roof".split())}
MATS = {}


def mat(name, kind="plain", c=(.5, .5, .5), c2=None, rough=.7, metal=0, bump=0, scale=1, p0=0, p1=0, tex=-1):
    """Colours are given as they look on screen (0-255) and stored as light amounts."""
    lin = lambda q: [float((x / 255) ** 2.2) for x in q]
    if max(c) > 1: c = lin(c)
    c2 = c if c2 is None else lin(c2) if max(c2) > 1 else c2
    MATS[name] = dict(kind=KIND[kind], c=c, c2=c2, rough=rough, metal=metal, bump=bump, scale=scale, p0=p0, p1=p1, tex=tex)
    return name


def rot(deg):
    a = math.radians(deg); c, s = math.cos(a), math.sin(a)
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1.0]])


class Mesh:
    def __init__(self):
        self.parts = []  # V, F, N, UV, C, material

    def add(self, V, F, m, N=None, UV=None, C=None):
        V = np.asarray(V, float).reshape(-1, 3); F = np.asarray(F, np.int64).reshape(-1, 3)
        if len(F): self.parts.append((V, F, N, UV, C, m))
        return self

    def merge(self, other, pos=(0, 0, 0), turn=0, scale=1, matrix=None):
        R = rot(turn) if matrix is None else np.asarray(matrix, float)
        S = R * np.asarray(scale, float)            # scale first, then turn
        Ni = np.linalg.inv(S).T; flip = np.linalg.det(S) < 0
        for V, F, N, UV, C, m in other.parts:
            n = None
            if N is not None:
                n = N @ Ni.T; l = np.linalg.norm(n, axis=1, keepdims=True); n = n / np.maximum(l, 1e-9)
            self.parts.append((V @ S.T + np.asarray(pos, float), F[:, ::-1] if flip else F, n, UV, C, m))
        return self

    def tris(self): return sum(len(p[1]) for p in self.parts)

    # -- flat shapes
    def box(self, c, size, m, turn=0, top=(1, 1)):
        """Box standing on c (x, y, bottom); top = scale of the upper face."""
        x, y, z = np.array(size, float) / 2
        b = np.array([[-x, -y], [x, -y], [x, y], [-x, y]]); V = np.vstack([np.c_[b, np.zeros(4)], np.c_[b * top, np.full(4, 2 * z)]])
        F = [[0, 2, 1], [0, 3, 2], [4, 5, 6], [4, 6, 7]] + [t for i in range(4) for t in ([i, (i+1) % 4, (i+1) % 4 + 4], [i, (i+1) % 4 + 4, i + 4])]
        return self.add(V @ rot(turn).T + np.asarray(c, float), F, m)

    def poly(self, ring, z, m, holes=(), up=True):
        rings = [np.asarray(r, float)[:, :2] for r in (ring, *holes)]; P = np.vstack(rings)
        F = earcut.triangulate_float64(P, np.cumsum([len(r) for r in rings]).astype(np.uint32)).reshape(-1, 3).astype(int)
        if not len(F): return self
        a, b, c = P[F[:, 0]], P[F[:, 1]], P[F[:, 2]]
        s = (b[:, 0]-a[:, 0])*(c[:, 1]-a[:, 1]) - (b[:, 1]-a[:, 1])*(c[:, 0]-a[:, 0]); w = (s < 0) == up
        F[w] = F[w][:, ::-1]
        return self.add(np.c_[P, np.full(len(P), z)], F, m)

    def mould(self, ring, profile, m, cap=True, bottom=False):
        """Run a profile [(outward offset, height), ...] around a ground plan. Used for every temple base and cornice."""
        P = ccw(ring); n = len(P); rows = [np.c_[offset(P, o), np.full(n, z)] for o, z in profile]
        V, F = [], []
        for k in range(len(rows) - 1):
            a, b = rows[k], rows[k+1]; i = np.arange(n); j = (i+1) % n; s = sum(len(v) for v in V)
            V.append(np.stack([a[i], a[j], b[j], b[i]], 1).reshape(-1, 3)); q = s + i * 4
            F.append(np.c_[q, q+1, q+2, q, q+2, q+3].reshape(-1, 3))
        self.add(np.vstack(V), np.vstack(F), m)
        if cap: self.poly(rows[-1], profile[-1][1], m)
        if bottom: self.poly(rows[0], profile[0][1], m, up=False)
        return self

    def prism(self, ring, z0, z1, m): return self.mould(ring, [(0, z0), (0, z1)], m)

    # -- round shapes
    def grid(self, P, m, uv=None, smooth=True, C=None, closed_u=False):
        """Surface from an array of points [rows, columns, xyz]."""
        P = np.asarray(P, float); h, w = P.shape[:2]; i = np.arange(h*w).reshape(h, w)
        a, b, c, d = i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]
        F = np.concatenate([np.stack([a, b, c], -1).reshape(-1, 3), np.stack([a, c, d], -1).reshape(-1, 3)])
        V = P.reshape(-1, 3); e = V[F]; keep = np.linalg.norm(np.cross(e[:, 1]-e[:, 0], e[:, 2]-e[:, 0]), axis=1) > 1e-12; F = F[keep]
        N = normals(V, F) if smooth else None
        if smooth and closed_u: N = N.reshape(h, w, 3); s = N[:, 0]+N[:, -1]; s /= np.maximum(np.linalg.norm(s, axis=1, keepdims=True), 1e-9); N[:, 0] = N[:, -1] = s; N = N.reshape(-1, 3)
        return self.add(V, F, m, N, None if uv is None else np.asarray(uv, float).reshape(-1, 2), None if C is None else np.asarray(C).reshape(-1, 3))

    def lathe(self, prof, m, seg=48, c=(0, 0, 0), sharp=35, a0=0, a1=360, uv=False):
        """Turn a profile [(radius, height), ...] around the vertical axis; corners sharper than `sharp` stay crisp."""
        prof = np.asarray(prof, float); d = np.diff(prof, axis=0); d /= np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-9); cut = [0]
        for k in range(1, len(d)):
            if math.degrees(math.acos(np.clip(d[k-1] @ d[k], -1, 1))) > sharp: cut.append(k)
        cut.append(len(prof)-1); a = np.radians(np.linspace(a0, a1, seg+1)); full = abs(a1-a0-360) < 1e-6
        for s, e in zip(cut[:-1], cut[1:]):
            q = prof[s:e+1]; P = np.stack([q[:, :1]*np.cos(a), q[:, :1]*np.sin(a), np.repeat(q[:, 1:], len(a), 1)], -1) + np.asarray(c, float)
            self.grid(P, m, closed_u=full)
        return self

    def tube(self, path, r, m, seg=8, cap=True):
        path = np.asarray(path, float); r = np.broadcast_to(np.asarray(r, float), len(path)); t = np.gradient(path, axis=0); t /= np.maximum(np.linalg.norm(t, axis=1, keepdims=True), 1e-9)
        ref = np.array([0, 0, 1.0]) if abs(t[:, 2]).max() < .95 else np.array([1.0, .02, 0]); u = np.cross(ref, t); u /= np.maximum(np.linalg.norm(u, axis=1, keepdims=True), 1e-9); v = np.cross(t, u)
        a = np.linspace(0, 2*np.pi, seg+1); P = path[:, None] + r[:, None, None]*(np.cos(a)[None, :, None]*u[:, None] + np.sin(a)[None, :, None]*v[:, None]); self.grid(P, m, closed_u=True)
        if cap:
            for k, s in ((0, -1), (-1, 1)):
                if r[k] > 1e-4:
                    V = np.vstack([P[k][:-1], path[k]]); i = np.arange(seg); F = np.c_[np.full(seg, seg), i, (i+1) % seg]; self.add(V, F if s > 0 else F[:, ::-1], m)
        return self

    def ball(self, c, r, m, seg=14, rings=8):
        t = np.linspace(-np.pi/2, np.pi/2, rings+1); a = np.linspace(0, 2*np.pi, seg+1); r = np.broadcast_to(np.asarray(r, float), 3)
        return self.grid(np.stack([np.outer(np.cos(t), np.cos(a))*r[0], np.outer(np.cos(t), np.sin(a))*r[1], np.outer(np.sin(t), np.ones(seg+1))*r[2]], -1) + np.asarray(c, float), m, closed_u=True)

    def sdf(self, f, lo, hi, step, m, color=None):
        """Sculpt: f(points) gives the distance to a surface; marching cubes turns it into triangles."""
        from skimage.measure import marching_cubes
        ax = [np.arange(l, h+step, step) for l, h in zip(lo, hi)]; g = np.stack(np.meshgrid(*ax, indexing="ij"), -1); d = f(g)
        V, F, N, _ = marching_cubes(d, 0, spacing=(step,)*3); V = V + np.asarray(lo, float)
        e = step*.5; N = np.stack([f(V+np.eye(3)[k]*e)-f(V-np.eye(3)[k]*e) for k in range(3)], -1); N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
        fn = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]); w = (fn*N[F[:, 0]]).sum(1) < 0; F[w] = F[w][:, ::-1]
        return self.add(V, F, m, N, C=None if color is None else color(V))


def normals(V, F):
    n = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]); N = np.zeros_like(V)
    for k in range(3): np.add.at(N, F[:, k], n)
    return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)


# -- sculpting helpers (distance formulas)
def ell(p, c, r): q = (p-np.asarray(c, float))/np.asarray(r, float); k = np.linalg.norm(q, axis=-1); return (k-1)*min(np.atleast_1d(r))
def cap(p, a, b, ra, rb=None):
    a, b = np.asarray(a, float), np.asarray(b, float); rb = ra if rb is None else rb; h = np.clip(((p-a)@(b-a))/((b-a)@(b-a)), 0, 1)
    return np.linalg.norm(p-a-h[..., None]*(b-a), axis=-1) - (ra+(rb-ra)*h)
def smin(a, b, k): h = np.clip(.5+.5*(b-a)/k, 0, 1); return b+(a-b)*h - k*h*(1-h)
def join(k, *d):
    r = d[0]
    for x in d[1:]: r = smin(r, x, k)
    return r


# -- ground plans
def rect(w, d=None, c=(0, 0)): d = d or w; return np.array([[-w/2, -d/2], [w/2, -d/2], [w/2, d/2], [-w/2, d/2]]) + c
def ccw(r):
    r = np.asarray(r, float)[:, :2]
    if np.allclose(r[0], r[-1]): r = r[:-1]
    x, y = r.T; return r if np.dot(x, np.roll(y, -1))-np.dot(y, np.roll(x, -1)) > 0 else r[::-1]
def offset(P, d):
    if d == 0: return P
    e = np.roll(P, -1, 0)-P; e /= np.linalg.norm(e, axis=1, keepdims=True); n = np.c_[e[:, 1], -e[:, 0]]; p = np.roll(n, 1, 0)
    return P + (n+p)*(d/np.maximum(1+(n*p).sum(1), .2))[:, None]
def stepped(half, steps):
    """Square plan whose sides step outward: steps = [(half width of the projection, how far it stands out), ...]."""
    q = [(half, half)]; x = half; pts = []
    side = [(-half, 0)];
    for w, o in steps: side += [(-w, side[-1][1]), (-w, o)]
    side = side + [(-a, b) for a, b in side[::-1]]
    for k in range(4):
        R = rot(90*k)[:2, :2]; pts += [R @ np.array([a, -half-b]) for a, b in side[:-1]]
    return np.array(pts)


class Scene:
    def __init__(self, name): self.name = name; self.objs = []; self.insts = []; self.cams = []; self.labels = []; self.tex = []; self.env = []; self.meta = {}
    def put(self, mesh, pos=None, turn=None, scale=None, tint=None, matrices=None):
        """Place one mesh once or many times (copies share the same triangles)."""
        if not mesh.parts: return
        for k, o in enumerate(self.objs):
            if o is mesh: break
        else: self.objs.append(mesh); k = len(self.objs)-1
        if matrices is None:
            pos = np.zeros((1, 3)) if pos is None else np.asarray(pos, float).reshape(-1, 3); n = len(pos); a = np.radians(np.broadcast_to(np.asarray(0 if turn is None else turn, float), n))
            s = np.asarray(1 if scale is None else scale, float); s = np.broadcast_to(s, (n, 3))   # one number, one xyz, or [n, 1] / [n, 3]
            c, q, o, l = np.cos(a), np.sin(a), np.zeros(n), np.ones(n)
            X = np.concatenate([np.c_[c, q, o]*s[:, :1], np.c_[-q, c, o]*s[:, 1:2], np.c_[o, o, l]*s[:, 2:3], pos], 1)
        else: X = np.asarray(matrices, float)
        self.insts.append((k, X.astype("<f4"), None if tint is None else np.broadcast_to(np.asarray(tint, "<f4"), (len(X), 3))))
    def image(self, rgba): self.tex.append(np.asarray(rgba, np.uint8)); return len(self.tex)-1
    def cam(self, name, eye, to, fov=35, ap=0, fd=None, expo=1): self.cams.append((name, *map(float, eye), *map(float, to), fov, ap, fd or float(np.linalg.norm(np.subtract(eye, to))), expo))
    def orbit(self, to, dist, height, n=60, start=0, fov=32):
        for i in range(n):
            a = math.radians(start+i*360/n); self.cam(f"orbit_{i:02d}", (to[0]+dist*math.sin(a), to[1]+dist*math.cos(a), height), to, fov)
        self.meta["orbit"] = dict(to=list(map(float, to)), dist=dist, height=height, n=n, start=start, fov=fov)
    def label(self, text, a, b=None, note=""): self.labels.append(dict(text=text, a=list(map(float, a)), b=None if b is None else list(map(float, b)), note=note))
    def write(self):
        d = BUILD/"scenes"; d.mkdir(parents=True, exist_ok=True); names = list(MATS); idx = {n: i for i, n in enumerate(names)}; T = []; f = open(d/f"{self.name}.bin", "wb")
        def blob(a, t):
            if a is None: return -1
            f.write(b"\0"*((-f.tell()) % 16)); o = f.tell(); f.write(np.ascontiguousarray(a, t).tobytes()); f.write(b"\0"*16); return o
        for e in self.env: T.append(e)
        for n in names: m = MATS[n]; T.append("mat " + " ".join(f"{x:.6g}" for x in (m["kind"], *m["c"], *m["c2"], m["rough"], m["metal"], m["bump"], m["scale"], m["p0"], m["p1"], m["tex"])))
        for t in self.tex: T.append(f"tex {t.shape[1]} {t.shape[0]} {blob(t, 'u1')}")
        total = 0
        for o in self.objs:
            nv = np.cumsum([0]+[len(p[0]) for p in o.parts]); has = lambda k: any(p[k] is not None for p in o.parts)
            V = np.vstack([p[0] for p in o.parts]); F = np.vstack([p[1]+s for p, s in zip(o.parts, nv)]); M = np.concatenate([np.full(len(p[1]), idx[p[5]], np.uint8) for p in o.parts])
            fill = lambda k, w, z: np.vstack([p[k] if p[k] is not None else np.full((len(p[0]), w), z) for p in o.parts]) if has(k) else None
            C = fill(4, 3, 1.0); C = None if C is None else np.c_[np.clip(C*255, 0, 255), np.full(len(C), 255)].astype(np.uint8)
            T.append(f"obj {len(V)} {len(F)} {blob(V, '<f4')} {blob(fill(2, 3, 0.0), '<f4')} {blob(fill(3, 2, 0.0), '<f4')} {blob(C, 'u1')} {blob(F, '<u4')} {blob(M, 'u1')}"); o.count = len(F)
        for k, X, t in self.insts: T.append(f"inst {k} {len(X)} {blob(X, '<f4')} {blob(t, '<f4')}"); total += len(X)*self.objs[k].count
        for c in self.cams: T.append("cam " + c[0] + " " + " ".join(f"{x:.6g}" for x in c[1:]))
        f.close(); (d/f"{self.name}.txt").write_text("\n".join(T)+"\n")
        self.meta.update(name=self.name, labels=self.labels, cams={c[0]: c[1:8] for c in self.cams if not c[0].startswith("orbit")}, triangles=int(total), stored=int(sum(o.count for o in self.objs)), objects=int(sum(len(i[1]) for i in self.insts)))
        (d/f"{self.name}.json").write_text(json.dumps(self.meta)); print(f"{self.name}: {total:,} triangles in the scene, {self.meta['stored']:,} stored, {self.meta['objects']:,} pieces")


def osm(name, lat0, lon0, turn=0):
    """OpenStreetMap shapes as local metres around (lat0, lon0)."""
    out = []; kx = 111320*math.cos(math.radians(lat0)); R = rot(turn)[:2, :2]
    for e in json.loads((ROOT/"data"/"raw"/f"{name}.json").read_text(encoding="utf8"))["elements"]:
        t = e.get("tags", {})
        if e["type"] == "node": out.append((t, np.array([[(e["lon"]-lon0)*kx, (e["lat"]-lat0)*110574]]) @ R.T)); continue
        for g in ([e["geometry"]] if "geometry" in e else [m["geometry"] for m in e.get("members", []) if m.get("role") != "inner" and m.get("geometry")]):
            out.append((t, np.array([[(p["lon"]-lon0)*kx, (p["lat"]-lat0)*110574] for p in g if p]) @ R.T))
    return out
