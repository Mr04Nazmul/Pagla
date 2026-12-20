# Rural environment study

Base commit bc1271c. This is a development build. The original player, road centre lines, parcel transforms, shop interactions and camera controls are retained. The scene is still visibly synthetic. The photographs were visual references only.

## Models and materials

Run `blender -b -t 2 -P rural.py` in player-source to regenerate Rural.blend and public/rural-kit.glb in Blender 4.3.2. Copy the GLB to the site root beside index.html on release. The authored meshes use metres and export Y up. Galvanized is a 6.08 m corrugated sheet with a folded drip edge. Bansh is a segmented 2.58 m bamboo culm. Kolshi is a 36 cm earthen vessel. Shutter is a 1.4 m timber louvre frame. Baluster is a 65 cm turned spindle. Areca is a folded pinnate palm frond with 64 individually shaped leaflets. These six new meshes and the procedural cloth, palm placement and aquatic leaves are original contributions for AMAR GRAM. No new external artwork or photo textures were imported. The runtime binds existing village materials, including the market surface maps. See ASSETS.md and LICENSES for inherited sources. The GLB alone is untextured.

The new geometry shares the district instance buffers. Distant awnings and shutters switch to an envelope mesh. Pots and balusters use the close range. The ponds have separate leaf batches. Palm stems use the existing Rapier solid registry. The earth shoulder shader changes colour and coverage without displacing the road collision surface. Wheel marks are visual only. The static open entrance panels on expanded houses have not been converted to hinged doors.

## Inspection

Run `node restore-public.mjs` to populate a fresh public directory from the release. Run `node check-area.js` for terrain, legacy file hashes, rooms and planting checks. Run `python rural_inventory.py` for a structural check of release glTF files. The CSV covers file headers, geometry attributes and material counts, not a visual sign-off. The source generator is included separately.

Run `BASE=http://localhost:3000/rural/ python rural_views.py` with Playwright and Chromium to recreate the fixed camera passes. Use OUT to select another directory. The desktop images are captured from the actual WebGL canvas without UI in daylight at 920 × 540. They are single frames and do not measure playable FPS. Pond and overview views use the final vegetation pass. House, street and shop views are from the shutter and spindle pass. Other views are from the preceding light and material pass. Physical iPhone and Android performance, complete environment replacement, all-weather review, vehicle clearance and full map traversal are still unverified.

## Tin homestead

From player-source, run `blender -b -t 2 -P tin_house.py` after rural.py. Tin-Homestead.blend contains an editable 8.44 m example with packed surface maps, an assembled veranda and a camera. The two tin-homestead GLBs contain the cladding, seam roof and dressed timber structure only. Runtime materials are shared with the market atlas. Both LOD files are needed for the replacement. Detail mesh size is 578856 bytes and simplified mesh size is 112880 bytes. Runtime adjusts the width of the window bays to fit 25 existing tin houses. The centre door and existing Rapier blockers stay in the same place. The Blender stills are Cycles material and assembly checks. Ground, interior props, boundary, lighting and small joinery in the game differ from this isolated assembly.

The 11 pairs in proof/rural use the released bc1271c build for comparison. The final tin and gable pairs are from the house replacement. The other nine pairs document earlier passes. One failed aerial frame during a concurrent capture was discarded and recaptured separately. The existing river camera is partly obscured by branches. Changes do not establish photographic realism. Some building types still use the original simplified architecture and trees remain visibly repetitive. No changes to character models or interaction controls.

The GLB inventory now includes 47 files across the release, including older build artifacts. Source textures are reused from the project's market folder. The Blender assembly uses diffuse, normal, packed AO/roughness/metal and bump inputs. No newly licensed third-party assets. Full village baking, all new interactive doors, vehicle collision audits, additional road deformation and physical-device testing are pending.

## Recorded checks

The development release was served statically and opened in Chromium. The source branch and live base page both referenced index-r4slFUvU.js before changes. The final plot stream check visited 220 sites without an instance capacity error. In mobile emulation the Rapier capsule followed the scripted entrance and rear wall path at 198 plots with zero recorded failures. This is not proof of full accessibility. The responsive comparison page loaded 26 images and its slider moved to 25 percent.

At 920 × 540 the final courtyard camera reported 322 draw calls and 3,884,800 triangles with about 181 MB of JavaScript heap. The side camera reported 325 calls and 3,480,948 triangles. Before replacement the respective counts were 290 and 285 calls with 3,403,534 and 2,910,702 triangles. The net rendering cost increased. Capture calls used synchronous GPU readback under cloud rendering and are unsuitable for FPS estimates. Neither 30 FPS nor photorealism has been established.
