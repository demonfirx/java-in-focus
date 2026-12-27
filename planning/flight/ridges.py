"""Sample the elevation skyline in four distance bands around Borobudur.
Run after data/fetch_terrain.py merapi. Export angles rather than heights to
keep the panorama small. Input terrain credits in README and field notes.
"""
from pathlib import Path
import json
import numpy as np
from scipy.ndimage import map_coordinates, median_filter
root = Path(__file__).resolve().parents[2]
data = np.load(root / "data/raw/merapi.npz")
z = data["h"].astype(float)
median = median_filter(z, size=5)
z = np.where((z < -10) | (np.abs(z - median) > 330), median, z)
s, w, n, e = data["bbox"]
angles = np.arange(1536)[:, None] * (2 * np.pi / 1536)
rings = []
for near, far in [(950, 3700), (3700, 9500), (9500, 19000), (19000, 42000)]:
    radius = np.arange(near, far, 95)
    lat = -7.60794 + np.cos(angles) * radius / 110574
    lon = 110.20382 + np.sin(angles) * radius / 110340
    xy = [(n-lat)/(n-s)*(z.shape[0]-1), (lon-w)/(e-w)*(z.shape[1]-1)]
    h = map_coordinates(z, xy, order=1, cval=0)
    slope = (h - 265 - radius**2 / 12742000) / radius
    rings.append(np.max(slope, axis=1))
out = np.clip(np.round(65+np.array(rings).T*1490),0,255).astype(int)
Path(__file__).with_name('ridges.json').write_text(json.dumps(out.ravel().tolist(), separators=(',', ':'))+'\n', encoding='utf8')
