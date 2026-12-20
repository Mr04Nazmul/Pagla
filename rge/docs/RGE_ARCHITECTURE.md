# RGE 0.1
ES modules with Three.js for scene objects and Rapier WASM for simulation.
The existing game uses both libraries, so this foundation can share object and
collider conventions without a second solver. Jolt and Ammo remain alternatives
for a measured solver or cloth requirement. No alternative solver performance
comparison has been run. Recast remains a navigation candidate. Blender and glTF
are the intended authoring and interchange tools. WebGL 2 is the existing
renderer baseline. WebGPU and workers remain candidates after profiling.
The RGE branch is separate from the running game.
