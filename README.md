# ODIE. — Java in Focus

[![ODIE. — Jakarta Night Search](docs/img/jakarta-night.jpg)](https://demonfirx.github.io/java-in-focus/)

**[Fly over Jakarta](https://demonfirx.github.io/java-in-focus/)** · [MRT Istora](https://demonfirx.github.io/java-in-focus/?at=28.51) · [Kota Tua](https://demonfirx.github.io/java-in-focus/?at=41.65) · [Search the map](https://demonfirx.github.io/java-in-focus/peta.html) · [Fly to Borobudur](https://demonfirx.github.io/java-in-focus/?journey=1) · [Try the Light Lab](https://demonfirx.github.io/java-in-focus/#monas?light=7) · [Borobudur](https://demonfirx.github.io/java-in-focus/#borobudur)

A yellow light moves across Jakarta. Look for it in the rain under the lanterns of Blok M, trace its reflection across the glass towers of SCBD and board the last carriage at Istora. In Fatahillah Square, one desk lamp stays on.

**[Copy the English voice script](https://demonfirx.github.io/java-in-focus/voice.html)** · [Plain text](docs/jakarta.txt)

The voice sheet has a continuous reading and 21 individual cues. It copies text to the clipboard. Use the start times to align a new voice with each shot.

**Night Search** is a 62.3-second interpretation of the supplied *Jakarta, rebuilt in code* film. The opening streams a render of our Three.js scenes, with a dedicated portrait camera and an adaptive HD stream. The atlas and individual frame inspections render interactively in WebGL. The site includes a new stereo mix using music and ambience separated from the supplied reference. The original film, isolated tracks and dry voice recording stay outside the repository. The people, light trail, laptop route diagram and instrument readings are fictional. Cuts compress distance and time. The sequence includes fast camera movement and flashes of light. [Skip straight to the atlas](https://demonfirx.github.io/java-in-focus/#monas).

Two places, two ways to look. Trace the north pool in Jakarta from street level. Turn the camera above Borobudur and count the rings of stupas.

## Explore

- Drag or use the arrow keys to orbit. Pinch, scroll or use + and − to zoom. Escape returns to the aerial view. Reduced motion skips camera flights and holds the train still.
- In the opening, **Scenes** jumps between locations. The left and right arrows move three seconds. The film starts automatically. The 1080p and 720p streams share the same 60 fps cadence. If the browser blocks sound, tap the picture or the speaker beside **ODIE.** to enable the stereo mix at the current frame. Drag the slider or use its arrow keys to adjust volume. Muting and unmuting restores the last level. **Explore 3D** or Escape goes straight to the interactive view. **Night search** returns to the opening.
- **Gambir +** in Jakarta includes the flame, railway, platform and carriage. **Views +** offers closer angles at Borobudur. **Share view** copies a camera link.
- **Map** opens a searchable OpenStreetMap view. Search for Gambir and select its station marker to follow the train. Select a place and tilt into 3D.
- **Field notes** opens the CPU-rendered gallery, measurements and original sources. It also works without WebGL.

## The crossing

The last light in Jakarta lifts from Monas and travels across Java. At the end of the 15-second flight the camera opens on the terraces of Borobudur. Choose **Scenes → Jakarta → Borobudur** to enter the flight directly. The route is the shorter arc on a spherical Earth, with a mean radius of 6,371.0088 km. The distance counter follows the surface. The lifted track represents a camera move. Relief, landmarks and simulated city lights are intentionally exaggerated.

The map uses [AWS Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) and a modified brightness field from [Sentinel-2 cloudless 2016 by EOX IT Services GmbH](https://s2maps.eu/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), with modified Copernicus Sentinel data. The sound effects are synthesized from filtered noise. The local 4K master and both web layouts use exactly 900 frames at 60 fps.

To reproduce the flight, serve the site at the root of a local HTTP origin and set ATLAS_URL to that address including the trailing slash. Install the Python dependencies, run npm ci and use Chrome with HEVC encoding and FFmpeg with h264_nvenc. Run these commands from the project root.

~~~sh
python data/fetch_terrain.py java
python planning/journey/terrain.py
node planning/journey/render.cjs --proof
node planning/journey/render.cjs
python planning/journey/foley.py
node planning/journey/encode.cjs
npm run bundle
python build_site.py
node tests/journey.cjs
~~~

## Inside Light Lab

Open **Light lab · 12** in the interactive view. Each row isolates one effect, with a focus action for a relevant angle. Move the camera, try a switch, then compare at the same pose. These controls affect the live 3D view. The opening film is pre-rendered.

Surface details use procedural noise, mapped normals and roughness. Screen-space ambient occlusion anchors nearby objects. Filtered directional shadows and an approximation of subsurface scattering give leaves depth. Planar reflections use a second camera, with patterned caustics in the pool. Fresnel edges, sampled volumetric fog, emissive bloom and a fitted ACES curve finish the image. Effects depend on the material, viewpoint and scene.

## Building the Jakarta sequence

The story has its own sets. Four OpenStreetMap extracts supply detailed footprints and street lines, with a perimeter of simplified blocks. The selected dataset has 48,378 building records across seven extracts. It is a sample, not a census. Buildings without mapped heights, the skyline, streetscape, coaches, passenger models, station interior, tunnelling stages and museum facade are artistic reconstructions. The MRT ride to Kota is a fictional transition through the [Phase 2A corridor](https://landingpage-dev.jakartamrt.co.id/id/info-terkini/stasiun-glodok-dan-kota-telah-terhubung).

### Jakarta camera and character revision

[Follow the MRT into Blok M](https://demonfirx.github.io/java-in-focus/?at=5). The camera dives from Sudirman to track level, closes from roughly 95 m behind the last car to 4 m, then passes its windows and banks into Melawai. The gold signal holds through the approach. The display reads BLOK M as a story cue for the next stop on the [MRT line](https://www.jakartamrt.co.id/id/tarif-mrt-jakarta). A low camera follows a pedestrian's eyeline to the pavement. The glass, carriage, square and studio use separate camera setups. The simulated Phase 2A section shows a plan. Gambir is a separate atlas scene.

- The centreline in `corridor.json` is a section of [OSM way 898547116](https://www.openstreetmap.org/way/898547116) © OpenStreetMap contributors under [ODbL 1.0](https://www.openstreetmap.org/copyright). The origin is −6.2387703, 106.7984239 with local west and north axes. The train is an illustration informed by [Nippon Sharyo](https://www.n-sharyo.co.jp/business/tetsudo/pages/zmrtj.htm). Bridge height, operating speed, lamp positions, routes on the laptop and precise camera metadata are storytelling choices.
- The [MakeHuman base mesh](https://github.com/makehumancommunity/makehuman/blob/master/makehuman/data/3dobjs/base.obj) supplies the head and neck in `portrait.js`, cropped, rescaled and triangulated. The mesh is [CC0](https://github.com/makehumancommunity/makehuman/blob/master/LICENSE.md) courtesy of Data Collection AB, Joel Palmius and Jonas Hauquier. The cast is fictional. Hair, gestures, clothing, transport interiors and the desk hand are custom geometry. Run `python planning/flight/make_hand.py` to regenerate the hand surface with NumPy and scikit-image.
- Run `node tests/chase.cjs` with the local build served on port 5782. It checks 85 frames in each orientation for closing distance, the gold marker at the moving window, side clearance and the turn.
- To render the streaming versions, serve the current build at that address and run the following from the repository root with Chrome, Node and FFmpeg available.

```sh
node planning/flight/render-film.cjs
node planning/flight/render-film.cjs --portrait
node planning/flight/render-film.cjs --8k
node planning/flight/encode.cjs
node planning/flight/preview.cjs
```

- The 4K and portrait camera renders run at 60 fps. The optional landscape 8K edition runs at 30 fps. Chrome with hardware HEVC encoding is required to rebuild the masters. For playback, open **Scenes → Quality**. Manual 8K requires an HEVC decoder with compatible Media Source support.
- HLS uses range requests for the HD editions and individual segments for the UHD editions. The initial quality can change with network conditions. The native player takes over if streaming is unsupported.
- Set `ATLAS_URL` to a server with HTTP byte ranges, including the trailing slash. Run `node tests/smooth.cjs` to measure time to first video frame, dropped frames, model readiness and fast destination switches on desktop and portrait viewports.

### Scene and audio sources

- `data/city.py` fetches the extracts with Overpass and regenerates the compressed packet in `planning/flight/blocks.js` from © OpenStreetMap contributors under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Decode its base64 payload and decompress gzip to get the derived JSON. Coordinates are local metres. Regenerating a newer snapshot may change the geometry.
- `planning/flight/story.js` contains the shot list, camera curves, reflection pass and final grade. `studio.js`, `district.js`, `street.js`, `cast.js` and `transit.js` build the sets. The laptop reuses earlier views from this same render.
- `instruments.js` draws the overlay. `lines.json` supplies the new yellow-light story, captions and voice sheet. The supplied ElevenLabs Elowen take keeps its original pitch and speed. The edit changes the gaps between phrases.
- `cues.json` shares the timing of sound effects and visual accents. Watch the two rings under the lanterns at 13.44 and 13.64 seconds. The scanner then crosses the SCBD tower and pulses twice down the carriage aisle. The keys at the desk draw the route on screen.
- `backing.py` blends two instrumental estimates of the original stereo mix. `foley.py` adds stereo rain, passing trains, scanner returns, switching relays and keystrokes. `voice.py` brings out sustained notes and reprises a two-beat phrase from the tunnel during the city shots. It keeps dialogue in the centre, adds short wall reflections underground and lowers the backing under whispers.
- Run `node tests/jakarta.cjs` with `ATLAS_URL` set to the site root including the trailing slash to check the script, mobile layout and cinematic transitions.
- `planning/flight/sweep.js` reconstructs visible positions from the WebGL depth buffer and camera lens. The amber front starts at Bundaran HI. The blue front sweeps the roofs and streets of Melawai. Counters use the mean vertex position of each mapped footprint in the active district.
- Run `node tests/sweep.cjs` with the same `ATLAS_URL` to check the rendered opening and both scans in Chrome. Inspect [frame 84](https://demonfirx.github.io/java-in-focus/?frame=84) for Bundaran HI and [frame 484](https://demonfirx.github.io/java-in-focus/?frame=484) for Melawai.
- The player renders 3,738 frames at 60 fps. The inspector retains the 30 fps reference timeline. For camera checks, use `?frame=390` for the 13-second mark at 30 fps, or `?at=12.9` to enter the moving scene. These are reference timestamps. Actual display frame rate depends on the browser.

### Rebuild or check the sound

The site already contains the final 62.30 second stereo MP3 at 44.1 kHz and 224 kbps. Only the sound edit requires the supplied recordings. The source mix includes speech, so some separation artifacts may remain.

For the audio edit, use Python with NumPy and SciPy, plus FFmpeg on the path. Export two full-length stereo instrumental estimates at 44.1 kHz from the same film audio, aligned to the first sample. Use the instrumental output of UVR MDX Inst HQ 3 and subtract the Kim Vocal 2 vocal estimate from the source for the second file. Keep recordings and intermediate tracks in the ignored `build/` directory.

```sh
python planning/flight/backing.py build/reference.mp4 build/inst.wav build/residual.wav build/clean.wav
python planning/flight/voice.py build/take.mp3 --backing build/clean.wav
npm run bundle
python build_site.py
python tests/sound.py build/take.mp3
```

With `ATLAS_URL` set to the site root including its trailing slash, run `node tests/sound.cjs` in the same environment as the Jakarta browser tests. It records and decodes three samples from the browser audio stream and checks their levels, chapter seeks, the final line and the return to the atlas. Run `node tests/entry.cjs` to simulate a phone and check immediate motion and tap-to-enable sound when autoplay is blocked.

## Two views of the same places

Python generates the geometry. The gallery uses a CPU ray tracer written in C++ with Embree. The live atlas renders lighter versions of the same scenes with Three.js and WebGL 2. The map loads MapLibre from jsDelivr and vector tiles from OpenFreeMap when opened. The survey scenes are served locally with the site.

Rail alignments and platform outlines are derived from the OpenStreetMap way IDs in [gambir.json](planning/flight/gambir.json), expressed in metres east and north of 106.82715° E, 6.17539° S. The viaduct, station finishes, coaches, passengers and service are illustrative. See [KAI’s account of Gambir](https://www.kai.id/en/heritage/stasiun/dari-halte-koningsplein-ke-stasiun-gambir). Weather, distant towers and lighting are artistic choices. The clock shows local time. Coordinates and elevation describe the virtual camera. This site does not track vehicles or people.

## Run the atlas

Serve the checked-in `docs/` with `python -m http.server 5719 --directory docs`. No compiler or map key is needed. The map requires internet access.

For edits, install Node.js 22 or newer and Pillow in Python. Run `npm ci`, `npm run bundle`, then `python build_site.py`. Run `python -m tests.site` and `npm test` (Chrome installed). Set `ATLAS_URL` to test an existing deployment. GitHub Pages serves `docs/` on main.

The atlas sources live in `planning/`. The checked-in model packets and bundles in `docs/flight/` allow a fresh site build without regenerating the CPU scenes. After rebuilding the original meshes you can regenerate the packets with `python planning/flight/export.py` and the map outlines with `python planning/make_preview_data.py`. Run `python build_site.py` again before publishing.

## What is real and what is a guess

Each field guide compares the model with published measurements, map data and estimates.

The carved reliefs are original drawings generated by formula.

## Rebuild the CPU gallery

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

for w in monas borobudur; do python -m wonders.$w; done

python -m tests.measure         # are the sizes right?
sh shots.sh monas "hero cup" 640x400 16   # quick look in build/look/
python render.py stills         # large pictures, about 1 to 2 minutes each
python render.py orbit          # 48 pictures per wonder for turning

python build_site.py            # the website, in docs/
python -m tests.site            # every link and picture in place?
```

## What is where

- `wonders/` generates the original meshes. Only Monas and Borobudur are published.
- `renderer/main.cpp` is the whole ray tracer: sun and sky, clouds, fog, stone, water, leaves and noise removal.
- `webpage/` has the texts, the style and the script of the site.
- `data/scenes/` has the sizes and camera positions the website needs.

## Licences

The [MIT licence](LICENSE) covers the code. Audio recordings, source material, data and libraries retain their own terms.

- [Three.js](docs/flight/THREE-LICENSE.txt) under MIT, [MapLibre GL JS](https://github.com/maplibre/maplibre-gl-js/blob/main/LICENSE.txt) and [OpenFreeMap](https://openfreemap.org/) with [OpenMapTiles](https://openmaptiles.org/).
- Map shapes and station data from © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL.
- Heights: [AWS Terrain Tiles](https://registry.opendata.aws/terrain-tiles/), made from SRTM and other open sources ([full credits](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)).
- Ground colour: [Sentinel-2 cloudless](https://s2maps.eu) by EOX IT Services GmbH, contains modified Copernicus Sentinel data 2016 & 2017, CC BY 4.0.
- Rays: [Intel Embree](https://www.embree.org/), Apache 2.0.
- Letters: [Archivo](https://github.com/Omnibus-Type/Archivo), SIL Open Font License.
- The ODIE. wordmark and interface use [Montserrat](docs/OFL-Montserrat.txt) from Fontsource. The display weight is 900 with −0.05 em tracking.
- Jakarta Department of Culture references for [the shutters, dormers and roof of Museum Sejarah Jakarta](https://dinaskebudayaan.jakarta.go.id/cagar-budaya/bangunan/museum-sejarah-jakarta/) and [the waving figures at Bundaran HI](https://dinaskebudayaan.jakarta.go.id/content/bukudigital_2026/buku-Henk-Ngantung-Dari-Karier-Artistik-Hingga-Politik-%28upload%20ISBN%29.pdf#page=119).
- [MRT Jakarta, Istora Mandiri](https://landingpage-dev.jakartamrt.co.id/id/info-terkini/stasiun-istora-mandiri-sediakan-akses-sepeda-nonlipat) provides station context.

Sources for every fact are listed on each wonder's page.
