import { running } from "./running.js";
import R from "@dimforge/rapier3d-compat";
import assert from "node:assert/strict";
await R.init();
for (const id of ["roadster", "rickshaw", "van", "handcart"]) {
  const rows = [];
  for (const [surface, kg, wet] of [
    ["asphalt", 0, false],
    ["asphalt", 65, false],
    ["grass", 0, false],
    ["mud", 0, true],
  ]) {
    const w = new R.World({ x: 0, y: -9.81, z: 0 });
    w.timestep = 1 / 60;
    w.createCollider(
      R.ColliderDesc.cuboid(30, 0.5, 100).setTranslation(0, -0.5, 0),
    );
    const car = running(w, id, [0, 0.018, 0], 0, () => surface);
    car.load(kg);
    w.step();
    function run(n, input) {
      let contacts;
      while (n--) {
        contacts = car.step(w.timestep, { ...input, wet });
        w.step();
      }
      return contacts;
    }
    assert.equal(run(80, { brake: 1 }), car.axles.length);
    const start = car.body.translation().z,
      spin = car.axles[0].spin;
    run(120, { power: 1, held: true });
    const at = car.body.translation().z,
      speed = car.speed,
      error = Math.abs((car.axles[0].spin - spin) * 0.35 - (at - start));
    assert(error < 0.15);
    run(180, { brake: 1 });
    const brake = car.body.translation().z - at;
    assert(Math.abs(car.speed) < 0.14);
    const wall = car.body.translation().z + 4;
    w.createCollider(
      R.ColliderDesc.cuboid(12, 1, 0.15).setTranslation(0, 1, wall),
    );
    run(450, { power: 1, held: true });
    const pos = car.body.translation();
    assert(pos.z < wall - 0.15 && pos.z > wall - 2.2);
    rows.push({ surface, kg, wet, speed, error, brake, wallGap: wall - pos.z });
    w.free();
  }
  console.log(
    id,
    JSON.stringify(rows, (k, v) => (typeof v === "number" ? +v.toFixed(3) : v)),
  );
  assert(rows[0].speed > rows[1].speed);
}
