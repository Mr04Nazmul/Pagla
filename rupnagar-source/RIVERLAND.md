# Amar Gram • shoreline revision

Based on 3acd6e3. For a standalone checkout use npm ci, npm run build, then python3 -m http.server 3000 -d dist. For GitHub source only, first run node restore-public.mjs. Open ?play. The standard spawn is still the bazaar. For the river, use the existing map or explore with ?village. The camera in nature-player.js uses a local test save at [224, 2.17, 88] and does not change production saves.

## Added assets
Poly Haven CC0 1.0, downloaded as 1K glTF including the matching opacity textures. See https://polyhaven.com/license and the artist credits on each asset page.
- https://polyhaven.com/a/grass_medium_01
- https://polyhaven.com/a/grass_medium_02
- https://polyhaven.com/a/periwinkle_plant

The public/meadow folders contain model data, masks, albedo and normal maps. files.json lists file hashes. Existing assets retain their original terms. No reference photograph is rendered. No change to player logic or the original building and road layout.

## Rendering
botany.js selects individual meshes, normalizes scale and adds wind and light transmission to the alpha-tested leaves. nature.js batches them in near tiles at Medium and above, with flowers at High and above. Low uses simpler blades. riparian.js builds shoreline reeds separately for longer visibility. Tree canopy occlusion is a spatial approximation, not ray tracing. The new woodland pockets add trunks with collision outside the mapped plots. Water uses two wave scales, reflected scene colour and depth-varying bed absorption. The ghat approach retains its collider.

## Reproduction
Use npm test and node nature-check.mjs for map checks. With Linux Chromium, Python Playwright and Node Playwright installed, use python3 nature-test.py for settings, python3 drive-test.py for the original controller, python3 nature-shots.py landing pond hills for stills, RUN=final-nature node nature-player.js for a HUD screenshot, and python3 nature-live.py for the Eco test. The test browser uses software graphics. Results are not phone benchmarks.

## Visual review
The previous real-time game used thin scattered clumps and a bare opposite embankment. Browser views from the same landing now include denser foreground plants, additional tree groups, an uneven bank of taller reeds, irregular path edges, surface reflections and a greener shallow-water transition. Earlier iteration folders are comparisons only. See proof/final-nature for this release. The reference has finer leaf silhouettes, more varied vegetation and more natural contact lighting than the current game. In close-ups repeated tufts and alpha cutouts remain visible. Far trees simplify and the path/bridge still have regular edges. The supplied target has not been matched exactly. No changes to the player rig, controller, saves or the main village plan.
