"""Download open elevation tiles and Sentinel-2 colour, and store one crop per nature wonder.
Elevation: AWS Terrain Tiles (terrarium). Colour: Sentinel-2 cloudless 2016 by EOX (CC BY 4.0)."""
import io, math, sys, urllib.request, pathlib
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image

RAW = pathlib.Path(__file__).parent / "raw"
AREAS = {  # name: (south, west, north, east, elevation zoom, colour zoom)
    "java": (-9.28, 104.88, -4.92, 112.18, 9, 9),
    "toba":     (2.14, 98.02, 3.10, 99.62, 11, 11),
    "tobafar": (1.30, 97.50, 3.94, 100.14, 9, 9),
    "sumatra": (-2.00, 94.20, 7.24, 103.44, 7, 7),
    "flores": (-9.05, 121.45, -8.45, 122.15, 10, 10),
    "komodo": (-9.00, 119.20, -8.30, 119.95, 10, 10),
    "merapi": (-8.00, 109.95, -7.30, 110.70, 10, 10),
    "toraja": (-3.06, 119.85, -2.94, 119.97, 13, 13),
    "padar":    (-8.725, 119.475, -8.595, 119.645, 14, 14),
    "kelimutu": (-8.800, 121.785, -8.735, 121.850, 14, 14),
}
UA = {"User-Agent": "java-in-focus/1.0"}

def px(lat, lon, z):
    n = 256 * 2**z
    s = math.sin(math.radians(lat))
    return (lon + 180) / 360 * n, (0.5 - math.log((1 + s) / (1 - s)) / (4 * math.pi)) * n

def tile(url):
    for k in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=40) as r:
                return np.asarray(Image.open(io.BytesIO(r.read())).convert("RGB"))
        except Exception as e:
            err = e
    raise err

def mosaic(area, z, fmt):
    s, w, n, e = area
    x0, y0 = px(n, w, z); x1, y1 = px(s, e, z)
    tx = range(int(x0 // 256), int(x1 // 256) + 1); ty = range(int(y0 // 256), int(y1 // 256) + 1)
    out = np.zeros((len(ty) * 256, len(tx) * 256, 3), np.uint8)
    def get(p):
        i, j = p
        out[j*256:j*256+256, i*256:i*256+256] = tile(fmt.format(z=z, x=tx[i], y=ty[j]))
    with ThreadPoolExecutor(8) as ex:
        list(ex.map(get, [(i, j) for i in range(len(tx)) for j in range(len(ty))]))
    ox, oy = tx[0] * 256, ty[0] * 256
    return out[int(y0-oy):int(y1-oy), int(x0-ox):int(x1-ox)]

for name, (s, w, n, e, ze, zc) in AREAS.items():
    if len(sys.argv)>1 and name not in sys.argv[1:]: continue
    if (RAW / f"{name}.npz").exists(): continue
    a = mosaic((s, w, n, e), ze, "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png").astype(np.float32)
    h = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
    c = mosaic((s, w, n, e), zc, "https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg")
    mid = math.radians((s + n) / 2)
    wm = math.radians(e - w) * 6378137 * math.cos(mid); hm = math.radians(n - s) * 6378137
    np.savez_compressed(RAW / f"{name}.npz", h=h, rgb=c, size=(wm, hm), bbox=(s, w, n, e))
    Image.fromarray(c).save(RAW / f"{name}_rgb.png")
    g = (h - h.min()) / (np.ptp(h) + 1e-6)
    Image.fromarray((g * 255).astype(np.uint8)).save(RAW / f"{name}_h.png")
    print(name, h.shape, c.shape, "m %.0f x %.0f" % (wm, hm), "h %.1f..%.1f" % (h.min(), h.max()))
