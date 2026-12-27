"""Check the models against the published sizes. Run: python -m tests.measure"""
import sys
import numpy as np
from wonders.core import *
from wonders import monas, borobudur
bad = 0
def check(what, got, want, tol):
    global bad; ok = abs(got-want) <= tol; bad += not ok; print(("ok   " if ok else "WRONG"), f"{what}: {got:.2f} (should be {want} ± {tol})")
pts = lambda m: np.vstack([p[0] for p in m.parts])
V = pts(monas.monument(None)); F = pts(monas.flame())
check("Monas cup width", np.ptp(V[(V[:, 2] > 15.3) & (V[:, 2] < 17.05), 0]), 45, .05); check("Monas cup height", V[(abs(V[:, 0]) > 21) & (V[:, 2] < 17.05), 2].max(), 17, .05); check("Monas top floor width", np.ptp(V[(V[:, 2] > 113.2) & (V[:, 2] < 116), 0]), 11, .05); check("Flame height", np.ptp(F[:, 2]), 14, .02); check("Flame width", np.ptp(F[:, 0]), 6, .02); check("Monas total height", 118+F[:, 2].max(), 132, .05)
sc = Scene("t"); borobudur.monument(sc); X = np.vstack([np.c_[(i[1][:, None, 9:12] + np.einsum("nij,vi->nvj", i[1][:, :9].reshape(-1, 3, 3), pts(sc.objs[i[0]])[::7])).reshape(-1, 3)] for i in sc.insts])
check("Borobudur height", X[:, 2].max(), 35, .06); check("Borobudur base", np.ptp(X[np.abs(X[:, 1]) < 80][:, 0][X[np.abs(X[:, 1]) < 80][:, 2] > 3.5]), 123, 4); c = sc.meta["count"]; check("Buddhas", c["niche_buddhas"]+c["stupa_buddhas"], 504, 0)
sizes = [len(i[1]) for i in sc.insts]; check("Perforated stupas", sum(len(i[1]) for i in sc.insts if 3.3 < np.ptp(pts(sc.objs[i[0]])[:, 0]) < 3.7), 72, 0)
print("ALL CORRECT" if not bad else f"{bad} WRONG"); sys.exit(bad > 0)
