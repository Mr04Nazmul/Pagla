import R from "@dimforge/rapier3d-compat";
import { running } from "./running.js";
await R.init();
for (const id of ["roadster", "rickshaw", "van", "handcart"]) {
  for (const kg of [0, 65]) {
    const w = new R.World({ x: 0, y: -9.81, z: 0 });
    w.timestep = 1 / 60;
    w.createCollider(
      R.ColliderDesc.cuboid(80, 0.5, 180).setTranslation(0, -0.5, 0),
    );
    const car = running(w, id, [0, 0.026, 0]);
    car.load(kg);
    w.step();
    const tick = (n, input) => {
      let c;
      while (n--) {
        c = car.step(1 / 60, input);
        w.step();
      }
      return c;
    };
    const contact = tick(90, { brake: 1 });
    const y = car.body.translation().y;
    tick(240, { power: 1, held: true });
    const speed = car.speed,
      z = car.body.translation().z,
      roll = car.axles[0].spin * 0.35;
    tick(90, { power: 0.6, turn: 0.55, held: true });
    const x = car.body.translation().x;
    tick(180, { brake: 1 });
    console.log(
      id,
      kg,
      contact,
      ...[y, speed, z, roll, x, car.speed, car.body.translation().y].map((n) =>
        n.toFixed(3),
      ),
    );
    w.free();
  }
}
