# Rupnagar villagers

Private development build. Serve the extracted playable directory over HTTP and open /?play in landscape. A fresh game starts on the market road near Kamal. Approach on foot to trigger a greeting. The shopkeepers and school staff have short walking routes and role labels. They do not provide quests or trade.

The original player, village layout and save format stay intact. Each resident loads within 20 m of their route origin. Unload occurs beyond 27 m. The controller uses the existing Rapier world and fixed step. NPCs wait, walk, turn, stop for the player and wave. Their route restarts after unloading.

Source assets supplied by the project owner for this game

* Legends-of-Bengal-10-NPC-Pack.zip from Google Drive, MD5 a7b84f5dabf4e9cc7b44b5759401c4eb. See villagers-manifest.json for the original filenames, hashes and roles. These are variants derived from one rig.
* Legends-of-Bengal-NPC-Kamal-Mia.glb from chat, SHA256 5bc3fbd2d1807b1ce909565408dbc362de69f37d0389296c8a451d604732dfb5.

No independent public redistribution licence verified. Keep the development package private. GLBs processed with meshoptimizer gltfpack 1.3 using -cc -kn -km -vpf -vtf -tw -tl 1024 -tq 9. The game uses Three.js MeshoptDecoder and WebP. No additional generation credits used.

Run node restore-public.mjs before building from the tracked source. Run python test_villagers.py with Playwright, Chromium and the built game served on localhost port 3000. The test moves the player between sites using the capture harness.
