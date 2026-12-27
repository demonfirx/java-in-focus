"""Render every picture of the site. python render.py [stills|orbit] [scene ...]  Finished pictures are skipped, so it can be stopped and continued."""
import json, pathlib, subprocess, sys
from PIL import Image
ROOT = pathlib.Path(__file__).parent; B = ROOT/"build"; OUT = ROOT/"docs"/"img"; NAMES = "monas borobudur".split()
what = sys.argv[1] if len(sys.argv) > 1 else "stills"; names = sys.argv[2:] or NAMES
if what not in ('stills','orbit') or not set(names)<=set(NAMES): raise SystemExit(__doc__)
for n in names:
    cams = [l.split()[1] for l in (B/"scenes"/f"{n}.txt").read_text().splitlines() if l.startswith("cam ")]; d = OUT/n; d.mkdir(parents=True, exist_ok=True); raw = B/"raw"/n; raw.mkdir(parents=True, exist_ok=True)
    todo = [c for c in cams if c.startswith("orbit") == (what == "orbit") and not (d/f"{c}.webp").exists()]; res, spp = ("1120x630", 36) if what == "orbit" else ("2400x1350", 100)
    if not todo: continue
    for i in range(0, len(todo), 12):
        part = todo[i:i+12]; subprocess.run([str(B/"wonders.exe"), str(B/"scenes"/n), str(raw)]+[x for c in part for x in ("--cam", c)]+["--res", res, "--spp", str(spp), "--threads", "14"], check=True)
        for c in part:
            im = Image.open(raw/f"{c}.ppm"); q = 74 if what == "orbit" else 86; im.save(d/f"{c}.webp", quality=q, method=6)
            if what != "orbit": im.resize((960, round(960*im.height/im.width)), Image.LANCZOS).save(d/f"{c}-s.webp", quality=80, method=6)
            (raw/f"{c}.ppm").unlink()
