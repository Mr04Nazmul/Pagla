# Amar locomotion

The game defaults to play, motion and drive. Use ?world for map inspection or ?play&classic for the previous player. On touch, use roughly half stick for walking, full for running, and hold the footprints control at full stick for sprint. W walks and Shift+W sprints.

## Input and rights

The owner supplied Dhaka-Street-Original-Asset-Foundation.zip via Google Drive and stated permission to use the motion. No independent public redistribution license verified. The requested Pages build includes the four retargeted Amar clips in ../drive-motion.glb. Keep the input archive, raw YCD, YFT and editable file private. No engine binary is loaded or emulated.

For this specific pack only, extract move_m@generic.ycd and a_m_m_indian_01.yft, skip the 16 byte RSC7 header of each and decompress the Zstandard payloads to /tmp/generic.bin and /tmp/man.bin respectively. Use only trusted local files. The format reader covers the sequences required here and uses NumPy and SciPy. Binary layout reference [CodeWalker](https://github.com/dexyfex/CodeWalker).

Place the uncompressed mesh version of Amar.glb at /tmp/a.glb. With the village assets staged in public/, run from player-source in a private workspace.

    python readclip.py
    blender -b -t 2 -P retarget.py -- --drive
    npm run build

The pack is public/drive-motion.glb in the local Vite tree, copied to dist during build. For builds without the source archive, stage ../drive-motion.glb in public/ before building. Only deploy the game entry point, runtime assets and retargeted clips. Editable output goes to /workspace/Amar-Drive.blend. Serve dist on localhost port 3000 and run python drive-test.py with Playwright and Chromium.

## Timing

Track 5 travel divided by clip length supplies nominal speeds. Each take contains four steps. The phase offset puts left stance near cycle start. Local forward is the toe direction (+Y in the source skeleton), mapped to +Z in Amar. The mixer uses measured horizontal displacement after Rapier collision response. Idle loops independently. Jump and landing remain from the earlier Main Player pack. Starts, stops and turns use controller blending, without dedicated motion takes. Fast foot locking, ragdoll, Euphoria behavior, balance and engine parity are unverified or absent.

## Review results

Chromium with mobile viewport and touch emulation, software rendering. Fixed-step logic tests passed for capsule height 1.700 m, walk 1.741 m/s, run 4.744 m/s, sprint 7.059 m/s, jump rise 1.042 m, landing vertical difference 0.0015 m, reversal 180 degrees, obstacle clearance 0.020 m in one crate test, simultaneous joystick and camera input and touch cancellation. These are simulation measurements, not FPS. Isolated actor stills showed improved finger curl after including the finger tracks. Stills cannot establish smoothness or absence of sliding. Physical phones and continuous real-time playback quality have not been validated.
