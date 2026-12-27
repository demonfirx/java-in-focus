"""Put the website together from webpage/ and the rendered pictures. python build_site.py"""
import base64, io, json, math, pathlib, re, shutil
from html import escape as h
from PIL import Image
from webpage.content import W, S, REPO
R = pathlib.Path(__file__).parent; OUT = R/"docs"; OUT.mkdir(exist_ok=True); URL = "https://demonfirx.github.io/seven-wonders-indonesia/"; IDS = list(W); meta = {n: json.loads((R/"data"/"scenes"/f"{n}.json").read_text(encoding="utf8")) for n in IDS+["lineup"]}
BASIS = dict(source="Published size", map="Read from map or height data", model="Our estimate")
for f in ("odie.css","odie.svg","montserrat.woff2","OFL-Montserrat.txt","style.css", "app.js", "archivo.woff2", "OFL-Archivo.txt"): shutil.copy(R/"webpage"/f, OUT/f)
def dims(p):
    if (OUT/p).exists(): return Image.open(OUT/p).size
    print("MISSING", p); return (2400, 1000) if "lineup" in p else (2400, 1350)
def img(p, alt, root, sizes="100vw", lazy=True, big=True):
    w, k = dims(p); s = p.replace(".webp", "-s.webp"); a = f'srcset="{root}{s} 960w, {root}{p} {w}w" sizes="{sizes}"' if big else ""; return f'<img src="{root}{p if big else s}" {a} width="{w}" height="{k}" alt="{h(alt)}"' + (' loading="lazy" decoding="async">' if lazy else ' fetchpriority="high">')
def page(title, desc, body, root, cls, og, path):
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{h(title)} · ODIE.</title><meta name="description" content="{h(desc)}">
<link rel="canonical" href="{URL}{path}"><meta property="og:type" content="website"><meta property="og:title" content="{h(title)}"><meta property="og:description" content="{h(desc)}"><meta property="og:url" content="{URL}{path}"><meta property="og:image" content="{URL}{og}"><meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#0d1719">
<link rel="icon" href="{root}odie.svg">
<link rel="preload" href="{root}montserrat.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="{root}style.css"><script src="{root}app.js" defer></script>
<link rel="stylesheet" href="{root}odie.css">
</head>
<body class="{cls}">
<a class="skip" href="#main">Skip to content</a>
<header class="bar"><a href="{root}collection.html"><span class="odie">ODIE<span>.</span></span><span class="collectionName">Seven Wonders of Indonesia</span></a><nav aria-label="Main"><a href="{root}collection.html#seven">The seven</a><a href="{root}collection.html#scale">Side by side</a><a href="{root}collection.html#how">How it's made</a><a class="keep" href="{root}index.html{('#'+path[:-1]) if path.endswith('/') else ''}">3D Atlas ↗</a></nav></header>
<main id="main">{body}</main>
<footer><div class="wrap"><div><p>Made by Dewa Bagus Odie Ocxivian. Python shapes, a renderer written in C++, and open data.</p><p>Map shapes © <a href="{S['osm'][1]}">OpenStreetMap contributors</a>, ODbL. Heights: <a href="{S['dem'][1]}">AWS Terrain Tiles</a>. Ground colour: <a href="{S['s2'][1]}">Sentinel-2 cloudless</a> by EOX IT Services GmbH, contains modified Copernicus Sentinel data 2016 &amp; 2017. Rays by <a href="https://www.embree.org/">Intel Embree</a>.</p></div><ul><li><a href="{REPO}">Code on GitHub</a></li><li><a href="https://demonfirx.github.io/odies-room/">Odie's Room</a></li></ul></div></footer>
</body></html>'''
def project(cam, p, asp):
    e, t, fov = cam[:3], cam[3:6], cam[6]; sub = lambda a, b: [x-y for x, y in zip(a, b)]; dot = lambda a, b: sum(x*y for x, y in zip(a, b)); cr = lambda a, b: [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]]; un = lambda a: [x/math.sqrt(dot(a, a)) for x in a]
    f = un(sub(t, e)); r = un(cr(f, [0, 0, 1])); u = cr(r, f); v = sub(p, e); z = dot(v, f)*math.tan(math.radians(fov/2)); return 50+50*dot(v, r)/z/asp, 50-50*dot(v, u)/z
tri = sum(meta[n]["triangles"] for n in IDS); pieces = sum(meta[n]["objects"] for n in IDS)
stops = "".join(f'<li><a href="{n}/" style="--accent:{w["accent"]}">{img(f"img/{n}/hero.webp", "", "", "max(100vw,840px)")}<div class="t"><div><h3>{w["name"]}</h3><p>{h(w["line"])}</p></div><div><div class="dim"><b>{w["key"][0]}</b></div><small>{h(w["key"][1])}</small></div></div></a></li>' for n, w in W.items())
lw, lh = dims("img/lineup/lineup.webp"); cam = meta["lineup"]["cams"]["lineup"]; tag = dict(monas="Monas, 132 m", borobudur="Borobudur, 35 m", prambanan="Prambanan, 47 m", toraja="Tongkonan, 11 m"); marks = "".join("<span style=\"left:{:.2f}%;top:{:.2f}%\">{}</span>".format(*(lambda q: (q[0], q[1]-1.5))(project(cam, p, lw/lh)), tag[k]) for k, p in meta["lineup"]["anchors"].items())
RAY = [(1, "The sunny parts are there. The shadows are mostly noise."), (4, "Colours settle, but the shadows still sparkle."), (16, "Clear enough to read the carving."), (100, "Every pixel is the average of a hundred paths of light, cleaned up at the end.")]
pics = "".join(f'<img src="img/rays/{n}.webp" width="1200" height="675" loading="lazy" alt="The carved wall of a Tongkonan drawn with {n} rays per pixel" data-n="{n}" data-say="{h(t)}">' for n, t in RAY)
home = f'''<section class="hero">{img("img/borobudur/hero.webp", "Borobudur in the morning with two volcanoes behind it", "", sizes="max(100vw,178vh)", lazy=False)}<div class="wrap"><h1>Seven wonders, built from numbers</h1><p class="lead">Trace the curves of a Toraja roof or follow the rim of a volcanic lake. Each view starts with measurements, maps and a little code.</p><a class="go" href="#seven">See all seven</a></div></section>
<section class="seven" id="seven"><div class="wrap"><h2>Four built by people, three by fire and sea</h2><p class="lead">These seven are our own selection. Choose a place, turn it around and compare the model with published dimensions.</p></div><ul class="stops">{stops}</ul></section>
<section class="scale" id="scale"><div class="wrap"><h2>Same ground, same scale</h2><p class="lead">How big is big? The four built wonders stand on one square, with visitors 1.6 metres tall at their feet.</p></div><div class="line" tabindex="0" role="group" aria-label="Size comparison, scroll sideways on small screens"><figure>{img("img/lineup/lineup.webp", "Monas, Borobudur, Shiva's temple of Prambanan and a Tongkonan side by side at the same scale", "")}{marks}</figure></div></section>
<section class="how" id="how"><div class="wrap"><h2>From measurements to light</h2><p class="lead">Python builds each scene. A C++ ray tracer uses the CPU to calculate light and shadow for the gallery images and 360° views.</p>
<ol class="steps"><li><h3>Measure</h3><p>We collect published sizes, mapped floor plans and real ground heights, then write down what is known and what is a guess.</p></li><li><h3>Build</h3><p>Python turns the numbers into walls, stupas, roofs, hills, trees and people. Even a Buddha is a formula.</p></li><li><h3>Light</h3><p>Our own C++ program sends rays from the camera and lets them bounce off stone, leaves and water until they find the sun or the sky.</p></li></ol>
<div class="rays"><div class="pics">{pics}</div><div><label for="r"><output class="big" for="r">100</output>rays per pixel</label><input id="r" type="range" min="0" max="3" step="1" value="3"><p class="say"></p></div></div>
<dl class="nums"><div><dt>triangles in the seven scenes</dt><dd class="big">{tri/1e9:.1f} billion</dd></div><div><dt>stones, trees, people and other pieces</dt><dd class="big">{pieces:,}</dd></div><div><dt>tiles of light computed for each large picture</dt><dd class="big">3.2 million</dd></div><div><dt>graphics cards used for gallery renders</dt><dd class="big">0</dd></div></dl>
<h3>Inside the <a href="index.html">3D atlas</a></h3>
<p>The live view uses simplified models and WebGL on your device. Camera readings use local model coordinates. The sky, weather, trains, passengers, city lights and distant buildings are simulated. The opening story uses OpenStreetMap streets and footprints with imagined interiors and a fictional search. Its trip through the <a href="https://landingpage-dev.jakartamrt.co.id/id/info-terkini/stasiun-glodok-dan-kota-telah-terhubung">Phase 2A corridor</a> is a cinematic reconstruction. The separate Gambir views use mapped tracks and platforms. Read <a href="https://www.kai.id/en/heritage/stasiun/dari-halte-koningsplein-ke-stasiun-gambir">KAI’s history of Gambir</a>.</p>
<p>The <a href="peta.html">map</a> uses <a href="https://maplibre.org/">MapLibre</a>, <a href="https://openfreemap.org/">OpenFreeMap</a> and <a href="https://openmaptiles.org/">OpenMapTiles</a> with © <a href="{S['osm'][1]}">OpenStreetMap contributors</a>. Our <a href="flight/THREE-LICENSE.txt">Three.js</a> overlays illustrate six locations. Toraja opens a regional map because the house arrangement is a composite.</p></div></section>'''.replace("tiles of light computed for each large picture", "pixels in each large picture")
(OUT/"collection.html").write_text(page("Seven Wonders of Indonesia, built from numbers", "Monas, Borobudur, Prambanan, Tongkonan, Lake Toba, Padar and Kelimutu rebuilt from real sizes and open data, and lit by a home-made ray tracer.", home, "", "home", "img/og.jpg", "collection.html"), encoding="utf8")
for i, (n, w) in enumerate(W.items()):
    m = meta[n]; nx = IDS[(i+1) % 7]; p = f"img/{n}/"; data = dict(path="../"+p, orbit=m["orbit"], labels=m["labels"]); rows = "".join(f'<tr><th scope="row">{h(a)}</th><td data-l="In real life">{h(b)}</td><td data-l="In our model">{h(c)}</td><td data-l="Based on"><span class="b {k}">{BASIS[k]}</span></td></tr>' for a, b, c, k in w["facts"])
    shots = "".join(f'<button type="button" data-full="../{p}{c}.webp">{img(p+c+".webp", t+", "+w["name"], "../", big=False)}<span>{h(t)}</span></button>' for c, t in w["shots"]); src = "".join(f'<li><a href="{S[s][1]}">{h(S[s][0])}</a></li>' for s in w["src"])
    body = f'''<section class="hero">{img(p+"hero.webp", w["full"]+", "+w["place"], "../", sizes="max(100vw,178vh)", lazy=False)}<div class="wrap"><h1>{w["name"]}</h1><p class="lead">{h(w["line"])}</p></div></section>
<section class="wrap intro"><p class="lead">{h(w["intro"])}</p><div class="key"><div class="dim"><b>{w["key"][0]}</b></div><p>{h(w["key"][1])}</p><p>{w["place"]}</p></div></section>
<section class="turn"><div class="wrap"><header><div><h2>Turn it around</h2><p>Drag the picture, or use the arrow keys.</p></div><button class="sw" type="button" role="switch" aria-checked="true"><i></i>Show sizes</button></header><div class="stage" tabindex="0" role="slider" aria-label="Turn {w["name"]}" aria-valuemin="0" aria-valuemax="360" aria-valuenow="0" aria-valuetext="0 degrees" style="background-image:url(../{p}orbit_00.webp)"><canvas></canvas><svg aria-hidden="true"></svg><script type="application/json">{json.dumps(data)}</script></div></div></section>
<section class="wrap sizes"><h2>True to size</h2><div class="tbl" tabindex="0" role="group" aria-label="Table of sizes"><table><thead><tr><th scope="col">What</th><th scope="col">In real life</th><th scope="col">In our model</th><th scope="col">Based on</th></tr></thead><tbody>{rows}</tbody></table></div></section>
<section class="wrap look"><h2>Look closer</h2><div class="shots">{shots}</div></section>
<section class="know"><div class="wrap"><div><h2>Good to know</h2><ul class="f">{"".join(f"<li>{h(t)}</li>" for t in w["story"])}</ul></div><div><h3>What we had to guess</h3><p>{h(w["honest"])}</p><h3>Sources</h3><ul class="src">{src}</ul></div></div></section>
<a class="next" href="../{nx}/">{img(f"img/{nx}/hero.webp", "", "../")}<div><p class="wrap">Next wonder<b class="big">{W[nx]["name"]}</b></p></div></a>
<dialog aria-label="Large picture"><figure><img alt=""><figcaption><span class="cap"></span><span><button class="prev" type="button" aria-label="Previous picture">←</button> <button class="nxt" type="button" aria-label="Next picture">→</button> <button class="close" type="button">Close</button></span></figcaption></figure></dialog>'''
    (OUT/n).mkdir(exist_ok=True); (OUT/n/"index.html").write_text(page(f'{w["name"]}, true to size | Seven Wonders of Indonesia', w["line"]+" "+w["intro"].split(". ")[0]+".", body, "../", "page", p+"hero-s.webp", n+"/").replace('class="page"', f'class="page" style="--accent:{w["accent"]}"'), encoding="utf8")
im = Image.open(OUT/"img/borobudur/hero.webp").convert("RGB"); k = im.width*630//1200; im.crop((0, (im.height-k)//2, im.width, (im.height+k)//2)).resize((1200, 630), Image.LANCZOS).save(OUT/"img/og.jpg", quality=86)
(OUT/".nojekyll").write_text(""); (OUT/"sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+"".join(f"<url><loc>{URL}{n}</loc></url>" for n in ["","collection.html","peta.html"]+[i+"/" for i in IDS])+"</urlset>"); (OUT/"robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {URL}sitemap.xml\n")
(OUT/"404.html").write_text(page("This page is off the map", "Page not found.", f'<section class="hero">{img("img/toba/hero.webp", "", URL, sizes="max(100vw,178vh)", lazy=False)}<div class="wrap"><h1>Off the map</h1><p class="lead">This page does not exist.</p><a class="go" href="{URL}">Back to the seven</a></div></section>', URL, "home", "img/og.jpg", "404.html"), encoding="utf8")

# Publish the same atlas used by the local planning preview. All page
# paths remain relative so a project Pages URL and local previews both work.
src = R / "planning"
(OUT / "flight/models").mkdir(parents=True, exist_ok=True)
for file in ("index.html", "peta.html", "peta.css", "peta.js", "places.js",
             "flight/player.js", "flight/survey.css", "flight/survey.js", "flight/overlay.js", "flight/explore.js",
             "flight/THREE-LICENSE.txt"):
    source, destination = src / file, OUT / file
    if not source.exists() and file in ("flight/survey.js", "flight/overlay.js", "flight/explore.js") and destination.exists():
        continue  # A checkout comes with the published bundles.
    content = source.read_text(encoding="utf-8-sig")
    content = content.replace("../../docs/", "../").replace("../docs/", "./")
    if file == "flight/player.js":
        streams = OUT / "flight" / "r06"
        boot = {}
        for layout in ("wide", "tall"):
            top = streams / (layout + ".m3u8")
            boot[top.name] = top.read_text(encoding="ascii")
            for name in re.findall(r"^([\w-]+\.m3u8)$", boot[top.name], re.M):
                text = boot[name] = (streams / name).read_text(encoding="ascii")
                init = re.search(r'#EXT-X-MAP:URI="([\w-]+\.mp4)",BYTERANGE="(\d+)@0"', text)
                with (streams / init[1]).open("rb") as mp4:
                    boot[init[1]] = base64.b64encode(mp4.read(int(init[2]))).decode("ascii")
        if len(boot) != 14:
            raise ValueError("Expected two master manifests with three renditions each")
        content = content.replace("/*VOD*/{}", json.dumps(boot, separators=(",", ":")))
    if file == "flight/explore.js":
        # Small in-bundle stand-ins keep every switch independent of the network.
        previews = {}
        for slug in IDS:
            with Image.open(OUT / "flight" / f"view-{slug}.webp") as still:
                still.thumbnail((352, 198), Image.Resampling.LANCZOS)
                stream = io.BytesIO()
                still.save(stream, format="WEBP", quality=57)
                previews[slug] = "data:image/webp;base64," + base64.b64encode(stream.getvalue()).decode("ascii")
        content = "if(typeof window!=='undefined')window.atlasStills=" + json.dumps(previews) + ";\n" + content
        # Three.js bundles GLSL shader strings with trailing tabs.
        content = "\n".join(line.rstrip() for line in content.split("\n"))
    destination.write_text(content, encoding="utf8")
shutil.copyfile(src/"flight/radio.mp3", OUT/"flight/radio.mp3")
for slug in IDS:
    file = f"flight/models/{slug}.js"
    if (src / file).exists():
        shutil.copyfile(src / file, OUT / file)
    if not (OUT / file).exists():
        raise FileNotFoundError(f"Run python planning/flight/export.py {slug}")
print("site ready", len(IDS), "interactive models and", f"{tri:,} gallery triangles")

# Keep the public copy sheet, timed captions and offline voice on the same lines.
lines = json.loads((src / "flight/lines.json").read_text(encoding="utf-8-sig"))
plain = "\n".join(text for _,_,text in lines)
cue_html = []
for i, (start, end, text) in enumerate(lines):
    assert 0 <= start < end <= 62.3 and (i == 0 or start >= lines[i - 1][1])
    cue_html.append(f'<div class="cue"><time>{int(start)//60}:{start%60:05.2f}</time><span>{h(text)}</span><button aria-label="Copy line {i+1}">Copy</button></div>')
template = (R / "webpage/voice.html").read_text(encoding="utf8")
(OUT / "voice.html").write_text(template.replace("__NARRATION__",h(plain,quote=False)).replace("__CUES__", "\n".join(cue_html)), encoding="utf8")
(OUT / "jakarta.txt").write_text(plain+"\n", encoding="utf8")
