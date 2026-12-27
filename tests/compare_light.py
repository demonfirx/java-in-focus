"""Check the 12 rendered pairs from node tests/light.cjs and create a local proof."""
from pathlib import Path
from html import escape
import re
from PIL import Image
import numpy as np

root=Path(__file__).resolve().parents[1]
out=root/"build/light"
js=(root/'planning/flight/atlas.js').read_text(encoding='utf8')
rows=re.findall(r"\['([^']+)','([^']+)',-?\d+\]",js.split('const options=[')[1].split('];')[0])
assert len(rows)==12
cards=[]
for i,(title,desc) in enumerate(rows,1):
    off,on=[np.asarray(Image.open(out/f"{i}-{v}.png").convert("RGB"),dtype=np.int16) for v in [0,1]]
    diff=np.abs(off-on).max(axis=-1)
    pixels=np.count_nonzero(diff>3)
    assert pixels>1000 and diff.max()>8, title
    print(f"{title}: {pixels:,} pixels changed by >3/255")
    cards.append(f'''<section><h2><small>{i:02d} / </small>{escape(title)}</h2><p>{escape(desc)}</p>
    <div><img loading="lazy" src="{i}-0.png" alt="{title} disabled"><img loading="lazy" class="top" src="{i}-1.png" alt="{title} enabled"><span>OFF</span><span>ON</span>
    <input type="range" min="0" max="100" value="50" aria-label="{title} comparison" oninput="this.parentElement.style.setProperty('--x',this.value+'%')"></div></section>''')
(out/'index.html').write_text('''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ODIE. / Light Lab</title>
<style>@font-face{font-family:M;src:url(../../docs/montserrat.woff2);font-weight:100 950}body{margin: auto;padding:5vh 4vw;max-width:1050px;background:#0b0c10;color:#f8f8fa;font:500 1rem M,Arial}small,b{color:#ffcd00}h1{letter-spacing:-.06em;font-size:clamp(34px,7vw,90px);margin-bottom:0}h2{margin:44px auto 6px;letter-spacing:-.03em}p{color:#c6cccf;line-height:1.5;margin:6px 0 18px}div{--x:50%;position:relative;aspect-ratio:16/9;overflow:hidden;border-radius:12px}img,input{width:100%;height:100%;position:absolute;inset:0;margin:0}.top{clip-path:inset(0 0 0 var(--x))}span{position:absolute;left:12px;top:12px;background:#000b;color:#fff;font-size:.75em;font-weight:bold;padding:5px 9px;border-radius:6px}span+span{left:auto;right:12px;color:#fc0}div:after{position:absolute;content:"";width:2px;background:#fc0;top:0;height:100%;left:var(--x);pointer-events:none}input{opacity:0;cursor:ew-resize}div:focus-within{outline:3px solid #fc0}</style><main>
<strong>ODIE<b>.</b>　 /　 JAVA IN FOCUS</strong><h1>Light Lab<b>.</b></h1>
<p>Drag across each image or use the arrow keys to compare the same camera with one effect disabled (left) and enabled (right).</p>'''+''.join(cards)+'</main></html>',encoding="utf8")
