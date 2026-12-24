# Seven Wonders of Indonesia, built from numbers

![Borobudur in the morning, with Merbabu and Merapi behind it](docs/img/borobudur/hero-s.webp)

**[Open the website](https://demonfirx.github.io/seven-wonders-indonesia/)** to turn each wonder around and read its real sizes.

Monas, Borobudur, Prambanan, Tongkonan, Lake Toba, Padar and Kelimutu. Not one picture is a photo. Python builds the shapes from published sizes, map outlines and height data. A ray tracer written from scratch in C++ lights them on an ordinary processor, with no graphics card.

There is no official list of seven, so the choice is ours.

## What is real and what is a guess

Every wonder's page has a table with the real size, the size in the model, and where the number comes from: published, read from a map, or our own estimate. `python -m tests.measure` measures the finished models and compares them with the real sizes.

The carved reliefs are drawn by formula in the style of the originals. They are not copies.

## Build it yourself

Made on Windows with Python 3.13. You need two downloads, unpacked in `.tools/`:

| What | Where it goes |
|---|---|
| [llvm-mingw](https://github.com/mstorsjo/llvm-mingw/releases) (ucrt, x86_64) | `.tools/llvm/` |
| [Embree 4](https://github.com/RenderKit/embree/releases) (x64 windows) | `.tools/embree/` |

The commands below run in Git Bash. The processor must support AVX2.

```sh
python -m venv .venv && . .venv/Scripts/activate
pip install -r requirements.txt
export PYTHONUTF8=1

sh renderer/build.sh            # the ray tracer
python data/fetch_terrain.py    # height and ground colour
python data/fetch_osm.py        # map outlines

for w in monas borobudur prambanan toraja; do python -m wonders.$w; done
for w in toba padar kelimutu; do python -m wonders.nature $w; done
python -m wonders.lineup        # after the four built wonders

python -m tests.measure         # are the sizes right?
sh shots.sh monas "hero cup" 640x400 16   # quick look in build/look/
python render.py stills         # large pictures, about 1 to 2 minutes each
python render.py orbit          # 48 pictures per wonder for turning
python render.py rays           # the 1, 4, 16 and 100 ray comparison
python build_site.py            # the website, in docs/
python -m tests.site            # every link and picture in place?
```

## What is where

- `wonders/` has the shapes, one file per built wonder and `nature.py` for the three landscapes.
- `renderer/main.cpp` is the whole ray tracer: sun and sky, clouds, fog, stone, water, leaves and noise removal.
- `webpage/` has the texts, the style and the script of the site.
- `data/scenes/` has the sizes and camera positions the website needs.

## Licences

The code is under the [MIT licence](LICENSE). The data keeps its own:

- Map shapes: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL.
- Heights: [AWS Terrain Tiles](https://registry.opendata.aws/terrain-tiles/), made from SRTM and other open sources ([full credits](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)).
- Ground colour: [Sentinel-2 cloudless](https://s2maps.eu) by EOX IT Services GmbH, contains modified Copernicus Sentinel data 2016 & 2017, CC BY 4.0.
- Rays: [Intel Embree](https://www.embree.org/), Apache 2.0.
- Letters: [Archivo](https://github.com/Omnibus-Type/Archivo), SIL Open Font License.

Sources for every fact are listed on each wonder's page.
