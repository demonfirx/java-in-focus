"""Download the map shapes (OpenStreetMap, ODbL) that the models use. Finished files are skipped. The map changes over time, so small differences are normal."""
import pathlib, time, urllib.parse, urllib.request
RAW = pathlib.Path(__file__).parent/"raw"; RAW.mkdir(exist_ok=True); API = "https://overpass-api.de/api/interpreter"
Q = {  # file: list of (element, box, filter)
    "osm_monas": [(e, "-6.1835,106.8180,-6.1675,106.8360", '["building"]') for e in ("way", "relation")],
    "osm_monas_park": [("way", "-6.1830,106.8200,-6.1685,106.8335", f'["{k}"]') for k in ("highway", "natural", "landuse", "leisure", "amenity", "man_made")],
    "osm_boro": [("way", "-7.6110,110.2000,-7.6045,110.2078", ""), ("node", "-7.6110,110.2000,-7.6045,110.2078", '["natural"="tree"]')],
}
for name, parts in Q.items():
    f = RAW/f"{name}.json"
    if f.exists(): continue
    q = "[out:json][timeout:60];(" + "".join(f"{e}{x}({b});" for e, b, x in parts) + ");out tags geom;"
    r = urllib.request.Request(API, urllib.parse.urlencode(dict(data=q)).encode(), {"User-Agent": "java-in-focus/1.0"}); f.write_bytes(urllib.request.urlopen(r, timeout=90).read()); print(name, f.stat().st_size, "bytes"); time.sleep(5)
