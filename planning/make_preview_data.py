"""Compile the local planning example. Run from the repository root after fetch_osm.py."""
from pathlib import Path
import json, runpy
ROOT = Path(__file__).resolve().parents[1]
content = runpy.run_path(str(ROOT / "webpage/content.py"))["W"]
# View targets, never route targets. Points are [longitude, latitude].
points = {
 "toba": ("Lake Toba", [98.8234, 2.6042], "nature", "danau toba samosir sumatera utara", "100 km", "Lake length", "Take in the entire caldera, then zoom in on Samosir Island.", [98.47,2.28,99.19,2.98]),
 "monas": ("Monas", [106.827167,-6.175407], "culture", "monumen nasional national monument jakarta merdeka gambir railway train kereta", "132 m", "Height to flame", "Follow the paths of Merdeka Square to the bronze flame above Jakarta.", [106.8235,-6.179,106.8308,-6.1719]),
 "borobudur": ("Borobudur", [110.20382,-7.60794], "culture", "candi borobudur temple magelang jawa tengah", "72", "Perforated stupas", "Trace the square terraces and look for three rings of stupas at the summit.", [110.2024,-7.6094,110.2052,-7.6065]),
 "prambanan": ("Prambanan", [110.49153,-7.752226], "culture", "candi siwa shiva yogyakarta sleman klaten temple", "47 m", "Shiva tower", "Find the Shiva temple within the main enclosure. The two outlines show their different footprints.", [110.4895,-7.754,110.4935,-7.7504]),
 "toraja": ("Tongkonan", [119.91195,-3.00147], "culture", "kete kesu ke'te kesu toraja sulawesi selatan rumah adat", "8.70 m", "Model floor length", "Visit Ke’te Kesu’ on the map. The model combines regional house studies and illustrates a traditional village.", [119.907,-3.006,119.917,-2.997]),
 "padar": ("Padar Island", [119.569728,-8.662686], "nature", "pulau padar komodo labuan bajo ntt", "3", "Bays in view", "Start with the island’s coastline. The view across the bays is on the southwestern ridge.", [119.535,-8.695,119.605,-8.630]),
 "kelimutu": ("Kelimutu", [121.813343,-8.76517], "nature", "danau kawah tiga warna flores ende moni ntt", "1,639 m", "Summit elevation", "Look for the narrow wall between the two eastern lakes and the third lake to the west.", [121.805,-8.772,121.821,-8.761])
}
ways = {"monas":("monas",[1159084257]), "borobudur":("boro",[122741626]),
        "prambanan":("pram",[1264832884,555238515]), "padar":("padar",[24286202]),
        "kelimutu":("keli",[43450662,43450676,43450677])}
places = []
for key, (name, point, category, aliases, metric, label, note, bounds) in points.items():
    if key not in content: continue
    assert bounds[0] < point[0] < bounds[2] and bounds[1] < point[1] < bounds[3]
    shapes = []
    if key in ways:
        base, ids = ways[key]
        raw = json.loads((ROOT/f"data/raw/osm_{base}.json").read_text(encoding="utf8"))
        for wid in ids:
            way = next(e for e in raw["elements"] if e["type"]=="way" and e["id"] == wid)
            ring = [[v["lon"],v["lat"]] for v in way["geometry"]]
            assert ring[0] == ring[-1] and len(ring) > 3
            shapes.append(dict(type="Feature", properties=dict(way=wid), geometry=dict(type="Polygon",coordinates=[ring])))
    places.append(dict(id=key,name=name,point=point,category=category,aliases=aliases,metric=metric,label=label,
                       note=note,bounds=bounds,area=content[key]["place"],shapes=shapes))
out = ROOT/"planning/places.js"
out.write_text("// Geometry © OpenStreetMap contributors, ODbL. See README.md for sources.\nconst places = "
               + json.dumps(places,ensure_ascii=False,separators=(",",":"))+";\n",encoding="utf8")
print(len(places),"places,",sum(len(p["shapes"]) for p in places),"OSM shapes")
