# AMAR GRAM • Player test
Open ?play to start. The original viewer remains the default. Exit through settings. One existing avatar. No NPCs. Landscape recommended.

Drag left stick and swipe the world with another finger. Tap the hand near the box, a door, shop or seedling marker. At the plot, finish four consecutive interactions to obtain a crop. The grocery counter buys it. Equip food in the bag and use it. Sit before lying down. Talk uses test tones until you select your own local audio file.

Keyboard controls include WASD, Shift for sprint, Space for jump, C to crouch, E to interact, B for bag, M for map, V for camera and 1–5 to select a slot. Progress lives in localStorage under amar.player.1. Clearing site data resets it.

## Build
Use Node 22, npm ci, npm run build. Serve dist over HTTP. For the GitHub source folder only, run node restore-public.mjs before building to copy the adjacent deployed assets. The standalone source archive already includes public.
Run npm test for world checks. Run python3 -m http.server 3241 -d dist and then node logic-test.js and RUN=final node play-test.js on Linux with Chromium at /usr/bin/chromium. The logic test advances fixed steps and explicitly places the player at individual test sites. record.js captures stepped render frames.

## Credits
Existing village and Amar avatar remain under their original terms. See ASSETS.md and actor/ASSET-LICENSE.md. Rapier 3D compat under Apache 2.0, Three.js MIT and Lucide ISC with inherited MIT terms, see LICENSES. New pose code, generated feedback sounds and test tones are made for this player. No external voice or motion capture clips included.
