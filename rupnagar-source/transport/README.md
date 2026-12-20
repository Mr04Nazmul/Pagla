# AMAR GRAM • manual transport trials

This development branch builds on village f212bd0. Open the village route with
`?play&eco&transport=handcart`. Other test vehicles are `roadster`, `rickshaw`
and `van`. The handcart is a separate push trial. The three pedal routes share a fleet and select the initial vehicle. They
do not read or overwrite the village save. The standard player remains available
without the transport parameter.

Stop by the grips and tap the Bengali grip button or G. Push forward on the
joystick or hold W and steer with A/D. Release to brake. Tap again or press G
to stop and release. The player pushes the handcart with both arms and walks
alongside each of the other three vehicles.
## Village parking, exit and fence controls

Use ?play&transport=roadster. The closest pedal vehicle within 2.15 m
supplies one labelled ride action (R). Approach uses the walking controller.
If starting opposite the saddle it tries to go around the front wheel.
Steering on foot cancels auto-approach. There is no general pathfinding
around arbitrary obstacles. G remains available to push when aligned.
After a stop the walking rig resets all root rotation axes before applying
the pedestrian yaw. The final dismount faces the parked vehicle heading.

Parking is calculated from street widths, plot access lines and building use
in layout.json and parcels.json. The places are candidates, not a promise
of a fixed visible count. Near the player, ground and clearance probes
reject unsuitable entries. Five reusable instances per pedal type stream
in at 20 m and out past 24 m. Their last poses are session-only. The
three-wheel stand, repair shop and school use the fleet in pedal mode.
The old static bicycle props are suppressed on those routes.

Press jump facing a narrow wooden fence within 92 cm. The controller probes
for the top, clear space and a landing. A shortened Rapier capsule follows
a guided crossing, with gravity on descent. The existing CMU StepOver
take is blended with the Jump clip and limb IK. This is assisted traversal,
not dedicated parkour capture or a force-based hand grip. Wide obstacles,
high walls, trees and non-wood surfaces are outside this feature.
Ordinary jump launch speed is 3.35 m/s.

Reproduce tests from player-source with python transport/NAME.py
http://localhost:3000/ - roadster. Tests use Chromium, manual 60 Hz simulation
and CSS button clicks. Test setup repositions the pedestrian between sites.
fleet-test samples approach, steering, exit, root up vector and head height
on the first four vehicles. parking-test tries mounting and exiting at rest
at every candidate. rail-test samples a regular jump and a real home fence.
The tests do not certify every driving route, visual quality or physical
mobile performance.

## Seated riding

Open ?play&transport=roadster (or rickshaw or van). Add &hd for fixed
resolution capped at 2.5 device pixels per CSS pixel and 2.4 megapixels.
The standard route uses adaptive resolution and a lighter material pass.
The HUD shows submitted scene frames per second and canvas buffer dimensions.
This does not measure panel refresh rate or GPU presentation time.

While stopped beside the saddle tap চালান or R. Forward joystick/W pedals,
left/right or A/D steers, release coasts. Pull back, tap and hold ব্রেক or
hold Space to brake. নামুন or R brakes before testing exit clearance.
If blocked, move to a clear spot and retry. The handcart remains push only.

ride.glb uses two adapted CMU samples from the same licensed conversion below,
data/111/111_29.bvh [36,76) and data/085/85_09.bvh [6,58).
Run markers.mjs for each, naming JSON after each BVH stem in one folder.
Use blender -b -P retarget.py -- --ride FOLDER with the same character input.
Step-over and motorcycle seated motion are blended with vehicle-relative
pelvis and leg guidance, wrist IK and ankle goals driven by the crank.
These sources are not dedicated bicycle mount or pedalling captures.
The transition path is assisted. Frame clearance, shoe contact and finger
grip are not guaranteed. Rigid body balance assist is active on the bicycle.


## Sources and licences

- Vehicle meshes, procedural details, materials and their generation code were
  created for this project using the supplied references. No reference photos
  are embedded. Blender 4.3.2 was used. From player-source run
  `blender -b -t 2 -P transport/build.py -- /tmp/manual`. The editable file
  groups meshes by pivot and material. Rerun the generator for part-level edits.
- The data used in this project was obtained from mocap.cs.cmu.edu.
  The database was created with funding from NSF EIA-0196217.
  Subject 81, take 05, push heavy object. Bruce Hahne's BVH conversion.
  Source https://github.com/una-dinosauria/cmu-mocap/blob/09a07f54f3bbb58797325f009282d0b2048a2871/data/081/81_05.bvh
  Permission for research and commercial use is documented in
  CMU-READMEFIRST.txt lines 171–184. No raw BVH is bundled.
  Generate joint markers with `node transport/markers.mjs /tmp/81_05.bvh /tmp/push.json`.
  With Amar decompressed to /tmp/a.glb per DRIVE-MOTION.md run
  `blender -b -P retarget.py -- --cart /tmp/push.json`. The push take is blended
  on the torso and arms for the handcart only. Walking uses existing project
  clips, plus IK corrections for hand contact. The inherited Pedal clip is unused.
- Existing map, character, motion and library notices remain in ASSETS.md,
  DRIVE-MOTION.md, DRIVE-LOCOMOTION.md and LICENSES. No new audio is bundled.

## Validation and limitations

From player-source install dependencies with npm ci. The downloadable source
ZIP includes public assets. For a Git checkout use node restore-public.mjs.
Build with npm run build. Serve dist using HTTP.

- Run node transport/check.mjs for the actual loaded mesh bounds and pivots.
  See proof/dimensions.txt (width, height, length and minimum Y, in metres).
- Run node transport/rig-test.mjs for a flat Rapier fixture. Sixteen cases
  cover contact, throttle, brakes, 65 kg ballast, three surface settings and
  a wall. See proof/rig.txt. Speed is m/s at 2 s, error is the absolute
  difference in metres between integrated wheel travel and chassis travel,
  brake is stopping displacement in metres, wallGap is body-origin distance
  to the wall centre. This test does not certify arbitrary map collisions.
- Run node transport/run-test.mjs for the powered fixture. proof/turns.txt
  columns are vehicle, ballast kg, grounded wheels, resting height, speed
  after 4 s, forward distance, wheel travel, lateral displacement after
  turning, final speed, final height. Fixed timestep 1/60 s.
- Run python transport/check.py http://localhost:3000/ /tmp/result.jpg handcart
  for a Chromium game sample. Repeat with the other IDs. Per-vehicle JPGs and
  logs are from development runs, before the final tyre collision and hand
  orientation changes. The samples step the simulation and cannot measure FPS.
  Each array gives feet position, ground, grip blend, wrist error, peak wrist
  error at full grip, vehicle position, signed speed, wheel contacts and push
  state. Wrist distance to an IK goal does not measure finger contact.
- Run python transport/record.py http://localhost:3000/ /tmp/live for the
  continuous canvas test. The HTML touch overlay is visible in the screenshot.
  No physical phones were tested.

These are early assets with colour-based PBR materials. Detailed weathering,
complete frame contact, foot planting and grip fidelity still need work.
Tyres use ray contacts and simplified compound colliders, with balance assist.
Ballast is a fixture parameter, not inventory. Wet mud is a test surface.
No passenger boarding, powered vehicles, additional carts, boat controls, new
swimming, fare, cargo, ownership, vehicle sound or vehicle save system ships here.

### Final handcart run (89cdf6f)

Chromium 720×405 landscape touch emulation, Mesa llvmpipe software rendering.
First frame at 26.72 seconds. 47 application frames in 55.46 seconds (0.85 FPS),
162,462,871 bytes JS heap at the end. The continuous MediaRecorder WebM
contains 38 decoded canvas frames at 486×273 before adaptive resizing. It
omits HTML controls and is very choppy. The screenshot shows the HTML
overlay while pushing. The script tapped grip, held the joystick, dragged
the camera with a second pointer, cancelled touch and tapped release. It
verified entering and leaving the grip state. This is not a mobile FPS result.

### Mounted test evidence

Run python transport/ride-test.py http://localhost:3000/ - roadster
(repeat with van and rickshaw, or replace - with a JPEG path).
The proof/ride-*.txt logs use Chromium with touch emulation and fixed steps.
The first line after ready includes mount acceptance and jump rejection.
Next are straight acceleration (155 steps of 1/60 s), steering and automatic
braking for dismount. Rows show player position, state with contact errors
in metres, sampled peak ankle error, speed in m/s, and tyre ray contacts.
These IK goals are bone targets, not mesh separation measurements.

The earlier portrait test (390x660 CSS pixels, DPR 1.5) used live touch
and software rendering with concurrent tests. The counter sampled only
0.1–0.2 FPS. The overlay was clear of the mount controls. This was before
the final collider fix and inland reflection throttle. No phone benchmark.

### Village run

The stationary audit in proof/parking.txt was run on the roadster route
before the front-wheel approach tolerance adjustment. All 157 site entries
mounted and released (98 roadsters, 19 rickshaws, 40 vans). The test
moves the character to each entry, not through the entire road network.
The final fleet runs use offsets 1.1 and -1.43 as the optional fourth
argument. The last array checks streamed availability at the remaining
153 sites. proof/jump.txt records height and displacement in metres.
Images fence0 to fence2 are engine frames on the other side of the same
home gate, sampled at simulation ticks 15, 38 and 108. They do not
demonstrate real-time frame pacing. Fingers and shoes can still intersect
or separate from the boards.

### River and pond trial

Use ?play&transport=roadster&ghat for the jetty or omit ghat to start by the
shops. The pedal vehicles and boats share the same scene. Touch portrait
screens up to 900 CSS pixels wide show a rotation prompt and pause the game
loop. No native orientation lock is required. Desktop remains resizable.

Near the open end of a slow boat, tap নৌকায় উঠুন or press B. Push forward to
row, apply lateral input while moving to turn, release to coast, tap থামুন
or Space to brake. Release forward before restarting. Tap নামুন or B for
a braking exit to nearby footing or clear deep water. Boarding and exit are
assisted transfers using the moving deck reference. They do not have
dedicated climbing capture or full limb contact. The simulation uses an
approximate hull, six displaced-water samples, wave height, drag, roll,
pitch, rider loading, rudder assistance, and paired impulses at submerged
blade positions over a capture-timed pull. Oar shaft length adapts to the
wrist and blade targets. The anchor is a drag brake and can drift.
The original ten boats retain their meshes. They sleep at distance.
The simplified hull does not model canopy contact or capsizing recovery.
This is surface swimming, with no diving or underwater controls.

Water motion sources use the CMU terms and attribution above. From
https://github.com/una-dinosauria/cmu-mocap/tree/09a07f54f3bbb58797325f009282d0b2048a2871/data
use 125/125_01.bvh (breaststroke) and 079/79_95.bvh (rowing). Generate
125_01.json and 79_95.json with markers.mjs, then run
blender -b -P retarget.py -- --water FOLDER. The output is water.glb.
The captures are studio performances, not underwater sensor recordings.

In transport/proof, speeds-before.txt and speeds-after.txt are the same
run-test.mjs fixture. Column four is chassis height and column five is m/s
after four seconds of power. The flat test fixture is not an FPS benchmark.

Run python transport/water-test.py http://localhost:3000/ - roadster for
orientation and jetty, steering and swim tests. Replace - with a writable
path prefix for snapshots. Use shore-test.py for bank transitions (river
and pond) and boarding-test.py for all ten hulls. These are manually
stepped browser tests. Shore and fleet tests set initial positions.
In boats.txt rows are hull number, net 3D displacement in metres after
boarding and 105 propulsion steps, pilot/displacement check and release
state. In water.txt rows are mode, feet, grounded, swimming, depth, head
height, first boat position, velocity, quaternion and panel hidden flag.
Shore tests precede the visual-only swimming pitch and ripple changes.
The screenshots are engine samples, not continuous gameplay or physical
phone measurements. This branch keeps the main public site unchanged.
