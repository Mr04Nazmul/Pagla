# Amar Gram | Village expansion

Development branch `development/village-expansion` based on `7bcc10d75011990b6d8bc5e1f18af79c03b7a73c`. All runtime paths below are relative to bangladesh-3d/. No changes to the original layout, player mesh, movement logic, or production branch.

## Explore

- `?play` starts Najmul in the existing market. Use the joystick or WASD. Drag to look around. Add `&eco` for an experimental reduced-material renderer with low resolution and shadows disabled.
- `?village` opens the aerial camera and the existing Places and weather menus. Select নতুন পাড়া, বাজার, নতুন বাড়ি, মাদ্রাসা, বাস স্টপ, রিকশা স্ট্যান্ড, ঘাট or সরিষা ক্ষেত. Deep links use `?village&place=বাজার&sky=Night`. The free camera is for inspection and may cross walls.
- Normal play starts a 20-minute light cycle. A fixed weather can be selected in the world viewer. Cloudy is a diffuse overcast lighting preset, not a weather simulation.

## Source and editing

Serve the checked-in bangladesh-3d directory as static files. To rebuild, run the following in player-source with Node 22.12+ or 24.

    npm ci
    node restore-public.mjs
    npm run build
    python -m http.server 3000 --directory dist

The Vite build outputs only runtime assets. For a branch build, copy dist/index.html and dist/assets/ into the parent directory. Keep existing world assets there. The public folder is generated from files.json.

- parcels.py uses Shapely 2 to build road-facing rectangles. It rejects intersections with existing sites, access strips, streets, paddies, orchards, pond margins and a buffered river. parcels.json is the runtime data. Each site has a stable ID within this revision, yaw in radians, frontage, street name and two access points from boundary to road centre. These are future navigation anchors, not an NPC pathfinder.
- districts.js generates architecture, props, vegetation, crops, lights and colliders in metre units. Ranges switch near details by parcel. The GPU receives compacted visible instances, while CPU-side source transforms remain resident. grove.js is shared by collision and visual systems. The distant forest uses procedural branches and alpha-tested leaf sprays, with closer levels using the original three GLB tree families.
- Village-kit.glb is an editable geometry sample of a house, shop, small mosque and rickshaw stand. Run export-village.py with the local build running to regenerate. It groups pieces by batch, bakes instance colours, omits compressed maps and some shader detail and does not replace the runtime layout. Import it into Blender. The separate .blend was tested with Blender 4.3.2.
- Access tests require Python Playwright and Chromium at /usr/bin/chromium. Run parcel-audit.py, access-test.py, drive-test.py, village-shots.py and village-live.py from this folder. Live capture records the WebGL canvas only. The HUD is separate HTML.

## Asset provenance

The placement generator, district geometry, signs, far-tree silhouettes, procedural leaf texture, farm rows, vehicles and structures are project-authored for this branch. No external image generation, paid services or new third-party downloads for art were used. Village-kit.glb uses this geometry and existing materials. See ASSETS.md and LICENSES/ for the existing Poly Haven CC0 surfaces, tree models, props and lighting sources. Signs use browser Bengali font fallback. No fonts are redistributed. environment-inventory.json records pre-expansion model counts (meshes, materials, animations, skins) and image byte sizes. Existing player motion rights and limitations remain as documented in DRIVE-LOCOMOTION.md. No new rights to redistribute third-party character motion are asserted.

## Scope boundaries

The design includes 164 additional houses, 34 shop bays, 14 cultivated parcels, two neighbourhood mosques, madrasa, hall, Eidgah, cemetery, bus stop and rickshaw stand. The original mosque, schools, clinic, union office, market, concrete crossings, ponds and boats remain. Buildings use parameterized templates. Some share floor plans. The two-storey subset has external stairs. The wash huts and cooking areas are set dressing. No household simulation or new interactive doors. Several shop categories share the same shelf stock. Livestock, full poultry and aquaculture facilities, convincing species-specific trees for the full requested list, a complete vehicle set, full drainage, bamboo bridges, and complete interiors are outstanding. Irrigation strips are decorative. Small props and roof surfaces do not all have colliders. No full-world guarantee of zero clipping. No NPC AI. WebGL2 is retained for the custom material shaders and reflector. No WebGPU port or native-device performance claim.
