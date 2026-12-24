"""Render every picture of the site. python render.py [stills|orbit|rays] [scene ...]  Finished pictures are skipped, so it can be stopped and continued."""
import json, pathlib, subprocess, sys
from PIL import Image
ROOT = pathlib.Path(__file__).parent; B = ROOT/"build"; OUT = ROOT/"docs"/"img"; NAMES = "monas borobudur prambanan toraja toba padar kelimutu lineup".split()
what = sys.argv[1] if len(sys.argv) > 1 else "stills"; names = sys.argv[2:] or NAMES
if what == "rays":  # one view with more and more rays; only the last one is cleaned up
    d = OUT/"rays"; d.mkdir(parents=True, exist_ok=True); raw = B/"raw"/"rays"; raw.mkdir(parents=True, exist_ok=True); names = []
    for spp in (1, 4, 16, 100):
        subprocess.run([str(B/"wonders.exe"), str(B/"scenes"/"toraja"), str(raw), "--cam", "carving", "--res", "1200x675", "--spp", str(spp), "--threads", "14", "--denoise", str(2*(spp == 100))], check=True); Image.open(raw/"carving.ppm").save(d/f"{spp}.webp", quality=84, method=6)
for n in names:
    cams = [l.split()[1] for l in (B/"scenes"/f"{n}.txt").read_text().splitlines() if l.startswith("cam ")]; d = OUT/n; d.mkdir(parents=True, exist_ok=True); raw = B/"raw"/n; raw.mkdir(parents=True, exist_ok=True)
    todo = [c for c in cams if c.startswith("orbit") == (what == "orbit") and not (d/f"{c}.webp").exists()]; res, spp = ("1120x630", 36) if what == "orbit" else ("2400x1000" if n == "lineup" else "2400x1350", 100)
    if not todo: continue
    for i in range(0, len(todo), 12):
        part = todo[i:i+12]; subprocess.run([str(B/"wonders.exe"), str(B/"scenes"/n), str(raw)]+[x for c in part for x in ("--cam", c)]+["--res", res, "--spp", str(spp), "--threads", "14"], check=True)
        for c in part:
            im = Image.open(raw/f"{c}.ppm"); q = 74 if what == "orbit" else 86; im.save(d/f"{c}.webp", quality=q, method=6)
            if what != "orbit": im.resize((960, round(960*im.height/im.width)), Image.LANCZOS).save(d/f"{c}-s.webp", quality=80, method=6)
            (raw/f"{c}.ppm").unlink()
