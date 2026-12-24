"""The four built wonders side by side on one ground, all at the same scale."""
import numpy as np
from .core import *
from . import monas, borobudur, prambanan, toraja, life
from .land import *
from .stone import reliefs


def move(sc, start, at, turn=0):
    R = rot(turn)
    for i in range(start, len(sc.insts)):
        k, X, t = sc.insts[i]; X = X.reshape(-1, 4, 3) @ R.T; X[:, 3] += at; sc.insts[i] = (k, X.reshape(-1, 12).astype("<f4"), t)


def build():
    sc = Scene("lineup"); rng = np.random.default_rng(3); sc.env = ["sun 236 36", "sky 0.78 1.3 0.42 1.0 2.2", "fog 0.00002 500 0"]
    for n in ("sun", "tedong", "spiral", "key", "tri", "gable"): mat(n, "tex", (255, 255, 255), rough=.6, bump=.8, scale=.05, p0=.25, tex=sc.image(toraja.pattern(n)))
    G = Mesh(); G.poly(rect(24000), -.02, "lawndry"); G.poly(rect(330, 70, (0, 0)), 0, "paveL"); sc.put(G)
    n = len(sc.insts); sc.put(monas.monument(None)); sc.put(monas.flame(), (0, 0, 118.0)); move(sc, n, (-128, 40, 0))
    n = len(sc.insts); borobudur.monument(sc); move(sc, n, (-18, 75, 0))
    n = len(sc.insts); R = reliefs(sc, 6, "pr", 3.0, (108, 104, 98)); prambanan.Temple(R).tower(47, (13.2, [(9.6, 1.5), (5.4, 3.05)]), 3.6, (8.4, [(6.0, 1.1), (3.3, 2.5)]), 18.2, [(.86, 5.6), (.68, 5.0), (.51, 4.4), (.36, 3.6)], 3.5, 1.9, two=True).place(sc, (82, 32)); sc.put(toraja.House(horn_n=24).g, (128, 18, 0), 24)
    q = np.c_[rng.uniform(-155, 155, 130), rng.uniform(-33, 8, 130)]; q = q[(np.abs(q[:, 0]-128) > 9) & ((np.abs(q[:, 0]+128) > 24) | (q[:, 1] < 12))]; life.crowd(sc, q, rng); F = Forest(); q = rng.uniform(-1, 1, (9000, 2))*[1500, 900]+[0, 1250]; F.plant(sc, q, rng, (.7, 1.1), .1)
    sc.cam("lineup", (-2, -330, 34), (-2, 40, 56), 28); sc.meta["anchors"] = dict(monas=[-128, 40, 132], borobudur=[-18, 75, 35], prambanan=[82, 32, 47], toraja=[128, 18, 11]); sc.write()

if __name__ == "__main__": build()
