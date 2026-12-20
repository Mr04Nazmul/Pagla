# AMAR GRAM | Expansion test report

## Results and limitations

This is a development build. Visual target and mobile performance are not accepted yet.

**Live app** — Chromium on Linux with a 640 × 360 mobile viewport and emulated touch, ANGLE Mesa llvmpipe LLVM 19.1.7 CPU rendering. No physical phone was used. With ?play&eco, time from navigation start until the first observed completed frame was 21.04 s. Holding W during the live run yielded 18 animation-loop draws over 20.0203 s (0.899 FPS), with 146,831,723 bytes of JS heap in use at the end. These are not GPU memory or whole-process measurements. This environment missed the 30–60 FPS goal by a wide margin. The 432 × 243 WebM comes from canvas.captureStream and MediaRecorder with the normal application clock. ffprobe counted only 10 encoded frames. The HUD is DOM-based and absent from the video. The recording shows a short walk in the original market, not a full village tour. It is unsuitable for assessing motion smoothness.

**Individual camera frames** — Chromium desktop, 670 × 402 viewport, GL-EGL software rendering. Browser automation selected cameras and called draw once per view. The following measurements on the release build include GPU readback overhead. They are not live FPS. Calls and triangles are Three.js renderer.info.render snapshots after draw, not a sum over all shadow and reflection passes.

| View | Calls | Triangles | Draw + readback (ms) |
|---|---:|---:|---:|
| Mustard | 141 | 1,245,044 | 22,808 |
| Jetty | 78 | 389,490 | 5,862 |
| Sunset | 434 | 1,015,248 | 21,976 |
| Street | 180 | 1,184,750 | 9,117 |
| Full map | 744 | 3,114,076 | 28,909 |

The gallery includes those five release captures plus the live player and intermediate branch captures of the house, interior, bazaar, night lighting, mosque, school, grove and river. Foliage, some plots, ground offsets and props changed during review. The village is finite. Its rectangular boundary and distant LOD transitions are visible. Some courtyards look sparse, and shop and housing template repetition remains apparent. The new foliage, field flowers, night market lamps and connected jetty were inspected in rendered images. No generated artwork was substituted for gameplay.

## Automated checks

- The starting game and the expanded build passed drive-test.py, which runs fixed-step gameplay, a reversal, a crate obstruction and touch emulation. Capsule 1.700 m, walk 1.741 m/s, run 4.744 m/s, sprint 7.059 m/s, jump rise 1.042 m, crate clearance 0.020 m. The player controller and both original Amar models are unchanged.
- parcel-audit.py checked 220 new polygons against one another and 58 prior parcels, road endpoints and trunk clearances on home/shop approaches. Minimum new parcel separation 0.545 m. Of 3,820 tree records, 2,275 are new. 164 original trunks were relocated. Test scope is plot footprints, not individual overhanging leaves, wiring or all meshes.
- access-test.py used the live Rapier scene with a scripted capsule path, resetting the capsule between fixtures. Initially 197/198 approaches passed. The slow shoulder on lane2 was excluded and the planner filled the quota elsewhere. On the final plan 198/198 crossed the entry threshold, and zero crossed the rear limit. This tests home and shop approaches, not every interior, roof, stair, side wall or civic site.
- Village-kit.glb was imported into Blender 4.3.2 with 51 meshes. No new character asset was needed.
- Production was not deployed. Use the separately served development build. Source and known feature gaps are in VILLAGE.md.

## River and neighbourhood revision (base 6dc08b3)

- Run `python parcels.py` with Shapely 2 and then `python parcel-audit.py`. Retained all sites, moved-tree positions and the previous 2,275 expansion trees. Added 1,754 shelter-belt trees. Total 5,574 records including original trees, excluding decorative palms.
- Audit found 220 expansion lots, no overlaps, minimum lot gap 0.545 m. Home and shop entry corridors cleared the tree index. Chromium Rapier access-test.py against staged /green/ returned count 198, failures [], walls []. The later verge changes add decorative meshes with no colliders.
- Inspected actual WebGL renders at 1050×590 with eco enabled. For repeatable views use ?village&eco&place=ছায়াঘেরা পথ, ?village&eco&place=বাড়ির চাল, ?village&eco&place=গাছঘেরা পাড়া and ?village&eco&place=নদীর সেতু&sky=Sunset. Moved the bridge camera clear of foliage. Render counters on the last pass were 105 calls / 694912 triangles for the hip roof, 215 / 762102 for the street, and 201 / 1277622 for the bridge. Capture timings are not gameplay FPS.
- River boats are scenery, not controllable. No physical phone tests. Existing asset licences apply. New roof and grass geometry authored in districts.js.
- Continuous Chromium run, 640×360 touch emulation, ?play&eco, Mesa llvmpipe software rendering. First frame 29.62 s, 10 frames over 20.03 s (0.50 FPS), JS heap 158 MB. This cloud renderer was too slow for smooth gameplay. Mobile hardware performance is unknown.
