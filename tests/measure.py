"""Check the models against the published sizes. Run: python -m tests.measure"""
import json, sys
import numpy as np
from wonders.core import *
from wonders import monas, borobudur, prambanan, toraja
bad = 0
def check(what, got, want, tol):
    global bad; ok = abs(got-want) <= tol; bad += not ok; print(("ok   " if ok else "WRONG"), f"{what}: {got:.2f} (should be {want} ± {tol})")
pts = lambda m: np.vstack([p[0] for p in m.parts])
V = pts(monas.monument(None)); F = pts(monas.flame())
check("Monas cup width", np.ptp(V[(V[:, 2] > 15.3) & (V[:, 2] < 17.05), 0]), 45, .05); check("Monas cup height", V[(abs(V[:, 0]) > 21) & (V[:, 2] < 17.05), 2].max(), 17, .05); check("Monas top floor width", np.ptp(V[(V[:, 2] > 113.2) & (V[:, 2] < 116), 0]), 11, .05); check("Flame height", np.ptp(F[:, 2]), 14, .02); check("Flame width", np.ptp(F[:, 0]), 6, .02); check("Monas total height", 118+F[:, 2].max(), 132, .05)
sc = Scene("t"); borobudur.monument(sc); X = np.vstack([np.c_[(i[1][:, None, 9:12] + np.einsum("nij,vi->nvj", i[1][:, :9].reshape(-1, 3, 3), pts(sc.objs[i[0]])[::7])).reshape(-1, 3)] for i in sc.insts])
check("Borobudur height", X[:, 2].max(), 35, .06); check("Borobudur base", np.ptp(X[np.abs(X[:, 1]) < 80][:, 0][X[np.abs(X[:, 1]) < 80][:, 2] > 3.5]), 123, 4); c = sc.meta["count"]; check("Buddhas", c["niche_buddhas"]+c["stupa_buddhas"], 504, 0)
sizes = [len(i[1]) for i in sc.insts]; check("Perforated stupas", sum(len(i[1]) for i in sc.insts if 3.3 < np.ptp(pts(sc.objs[i[0]])[:, 0]) < 3.7), 72, 0)
s = json.loads((BUILD/"scenes"/"prambanan.json").read_text()); L = {l["text"]: l for l in s["labels"]}
sc = Scene("p"); R = prambanan.reliefs(sc, 6, "pr", 3.0); T = prambanan.Temple(R).tower(47, (13.2, [(9.6, 1.5), (5.4, 3.05)]), 3.6, (8.4, [(6.0, 1.1), (3.3, 2.5)]), 18.2, [(.86, 5.6), (.68, 5.0), (.51, 4.4), (.36, 3.6)], 3.5, 1.9, two=True); V = pts(T.g); check("Shiva height", V[:, 2].max(), 47, .05); check("Shiva terrace width", np.ptp(V[(V[:, 2] < 3.7) & (np.abs(V[:, 1]) > 3) & (np.abs(V[:, 1]) < 6.2), 0]), 34, 1)
H = toraja.House(); check("House floor length", H.L, 8.70, 0); check("House floor width", H.W, 3.60, 0); check("Post height", H.base, 2.95, 0)
t = json.loads((BUILD/"scenes"/"toba.json").read_text()); check("Lake Toba, km2", t["lake_km2"], 1130, 80); k = json.loads((BUILD/"scenes"/"kelimutu.json").read_text()); check("Kelimutu summit", k["summit"][2], 1639, 8)
print("ALL CORRECT" if not bad else f"{bad} WRONG"); sys.exit(bad > 0)
