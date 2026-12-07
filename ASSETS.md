# Assets used by the town (`/town`)

One row per asset. Rules (art direction brief, 2026-12-07): every downloaded asset needs a licence confirmed on its download page at the time of download, CC0 or purchased; CC-BY only with a credits entry. Nothing taken, traced or recreated from any game; no real brands, vehicle makes, badges or recognisable people.

| Asset | Files | Source | Licence | Date |
|---|---|---|---|---|
| Three.js r128 (library) | `assets/vendor/three-r128.min.js` | https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js | MIT | 2026-12-06 |
| Sedan model | `assets/models/sedan.json` | Made for this project in Blender (`design-src/cars.blend`, Sedan collection); generic, unbranded | Own work | 2026-12-07 |
| Fastback coupe model | `assets/models/muscle.json` | Made for this project in Blender (`design-src/cars.blend`, Muscle collection); original design, not a real make | Own work | 2026-12-07 |
| Hatchback, pickup and convertible | built in code in `town.html` (no file) | Made for this project: bodies lofted from my own cross-sections at real sizes; generic, no make, badge or recognisable grille | Own work | 2026-12-07 |
| People | none (built by the page's own code) | Made for this project: jointed figures generated in `town.html` (`personGeo`, `hairGeo`, `posePerson`). The earlier Blender person (`assets/models/person.json`) was retired on 2026-12-07 | Own work | 2026-12-07 |
| Sunset sky | `assets/sky/sunset.jpg` | Generated for this project (equirectangular gradient with sun glow and haze, Python script) | Own work | 2026-12-07 |
| State building model | `assets/models/state.glb` | Made for this project in Blender (`design-src/buildings.blend`, built by `design-src/state_build.py` with `design-src/blib.py`); original streamline art deco design, exported as glTF and compressed with gltfpack 1.3.0 (meshopt) | Own work | 2026-12-07 |
| Seven more building models (Tastemake cinema, Project Health clinic, Post Office, Arcade, Town Hall, Library, Case Study Office) | `assets/models/taste.glb`, `health.glb`, `post.glb`, `arcade.glb`, `hall.glb`, `library.glb`, `cases.glb` | Made for this project in Blender (`design-src/buildings.blend`, built by `design-src/buildings.py` with `design-src/deco.py` and `design-src/blib.py`); original art deco designs, exported as glTF and compressed with gltfpack 1.3.0 (meshopt) | Own work | 2026-12-07 |
| glTF loader (library) | `assets/vendor/three-r128-GLTFLoader.js` | npm package `three@0.128.0`, file `examples/js/loaders/GLTFLoader.js` (https://www.npmjs.com/package/three/v/0.128.0) | MIT | 2026-12-07 |
| Meshopt decoder (library) | `assets/vendor/meshopt_decoder-r128.js` | npm package `three@0.128.0`, file `examples/js/libs/meshopt_decoder.js` (part of meshoptimizer, https://github.com/zeux/meshoptimizer) | MIT | 2026-12-07 |

Textures not listed here (grass, asphalt, pavers, siding, brick, shingles, leaves, signs, the buildings' stucco bump and terrazzo) are drawn at runtime by the page's own code.

The palms, sea grape and flowering trees, the beach, sea, lifeguard hut, umbrellas, and the egrets, heron, pelicans and lizards are also built by the page's own code (own work, 2026-12-07): no model or texture files.

Build tool, not shipped: gltfpack 1.3.0 (npm, MIT) compresses each exported building model, for example: `gltfpack -i state_raw.glb -o state.glb -c -kn -km -vp 14 -vn 10 -vt 12`.
