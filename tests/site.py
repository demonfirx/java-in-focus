"""Every link, picture and script the website names must exist. python -m tests.site"""
import json, pathlib, re
D = pathlib.Path(__file__).parent.parent/"docs"; bad = []; n = 0; URL = "https://demonfirx.github.io/java-in-focus/"
for f in D.rglob("*.html"):
    t = f.read_text(encoding="utf8"); refs = re.findall(r'(?:src|href|data-full|content)="([^"]+)"', t)+[u.split()[0] for s in re.findall(r'srcset="([^"]+)"', t) for u in s.split(",")]+re.findall(r"url\(([^)]+)\)", t)
    for s in re.findall(r'<script type="application/json">(.*?)</script>', t): d = json.loads(s); refs += [f"{d['path']}orbit_{i:02}.webp" for i in range(d["orbit"]["n"])]
    if f == D/"index.html":
        refs += ["flight/hls-light-1.7.5.js", "flight/HLS-LICENSE.txt"]
        refs += [f"flight/java-{view}{edition}.mp4" for view in ("wide","tall") for edition in ("","-eco")]
        folder = D / 'flight/r07'
        assert {v.parent.name for v in D.glob("*/index.html")} == {"monas", "borobudur"}
        assert len(list(folder.glob("*.m3u8"))) == 11
        for manifest in folder.glob("*.m3u8"):
            body = manifest.read_text(encoding="utf8")
            refs += ["flight/r07/" + n for n in set(re.findall(r'([\w-]+\.(?:m3u8|mp4|m4s))', body))]
            if '#EXTINF:' in body:
                assert body.count('#EXTINF:') == 63 and '#EXT-X-ENDLIST' in body, manifest
                seconds = sum(float(v) for v in re.findall(r'#EXTINF:([.0-9]+)',body))
                assert abs(seconds-62.30) < .05, manifest
                for size, i, source in re.findall(r'#EXT-X-BYTERANGE:(\d+)@(\d+)\s+([\w-]+\.mp4)',body):
                    assert int(size)+int(i) <= (folder/source).stat().st_size
        refs += ["flight/r07/" + layout + ".webp" for layout in ("wide","tall")]
        refs += ["flight/models/"+p.parent.name+".js" for p in D.glob("*/index.html")]
    for r in refs:
        r = r.split("?", 1)[0] if "?" in r and not r.startswith(("data:", "https:", "http:")) else r
        if r.startswith(URL): p = D/r[len(URL):]
        elif re.match(r"https?:|data:|#", r) or not re.search(r"[/.]", r) or " " in r: continue
        else: p = f.parent/r
        a = r.split("#")[1] if "#" in r else None; p = pathlib.Path(str(p).split("#")[0]); p = p/"index.html" if p.is_dir() else p; n += 1
        if not p.is_file(): bad.append((str(f.relative_to(D)), r))
        elif a and f'id="{a}"' not in p.read_text(encoding="utf8"):
            # The atlas and map route location names through their URL hash.
            dynamic = p.resolve() in (D/"index.html",D/"peta.html") and (D/"flight/models"/(a+".js")).is_file()
            dynamic |= p.resolve() == D/'index.html' and a == 'jakarta'
            if not dynamic: bad.append((str(f.relative_to(D)), r))
print(n, "references checked,", len(bad), "missing"); [print(*b) for b in bad[:20]]; raise SystemExit(bool(bad))
