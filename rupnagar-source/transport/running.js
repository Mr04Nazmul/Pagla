import R from "@dimforge/rapier3d-compat";
import { Vector3 as V, Quaternion } from "three";
// Wheel coordinates and loaded radius measured from the GLBs, SI units.
const spec = {
  roadster: [18, 0.53, 0, 8.25, 0.24, 0.96],
  rickshaw: [72, 1.28, 0.62, 6.2, 0.66, 1.42],
  van: [62, 1.02, 0.62, 5.3, 0.66, 1.53],
  handcart: [34, 0, 0.62, 1.76, 0.66, 1.16],
};
const surfaces = {
  asphalt: [0.85, 0.013],
  concrete: [0.81, 0.017],
  brick: [0.66, 0.023],
  grass: [0.49, 0.054],
  soil: [0.47, 0.049],
  mud: [0.34, 0.083],
  sand: [0.36, 0.12],
  wood: [0.56, 0.027],
};
const clamp = (a, b) => Math.max(-b, Math.min(a, b));
const up = new V(0, 1, 0);
export function running(
  world,
  id,
  origin,
  yaw = 0,
  material = () => "asphalt",
) {
  const [empty, rear, track, top, width, halfLength] = spec[id],
    cart = id === "handcart";
  const wheels = track
    ? [
        [-track, -rear, "RearR"],
        [track, -rear, "RearL"],
      ]
    : [[0, -rear, "Rear"]];
  if (!cart) wheels.push([0, 0.55, "Front"]);
  const axles = wheels.map(([x, z, name]) => ({
    x,
    z,
    name,
    spin: 0,
    ground: false,
    y: 0.35,
  }));
  const q = new Quaternion().setFromAxisAngle(up, yaw);
  const body = world.createRigidBody(
    R.RigidBodyDesc.dynamic()
      .setTranslation(...origin)
      .setRotation(q)
      .setCcdEnabled(true)
      .setAngularDamping(1.1),
  );
  const center = cart ? 0 : (0.55 - rear) * 0.5;
  const shell = world.createCollider(
    R.ColliderDesc.cuboid(cart ? width : 0.14, 0.175, halfLength * 0.83)
      .setTranslation(0, cart ? 0.61 : 0.51, center)
      .setMass(empty)
      .setFriction(0.42),
    body,
  );
  if (track && !cart)
    world.createCollider(
      R.ColliderDesc.cuboid(0.65, 0.26, 0.51)
        .setTranslation(0, 0.55, -rear)
        .setMass(0),
      body,
    );
  // Envelope around the passenger hood and load deck.
  if (id === "rickshaw")
    world.createCollider(
      R.ColliderDesc.cuboid(0.51, 0.535, 0.37)
        .setTranslation(0, 1.23, -1.13)
        .setMass(0),
      body,
    );
  if (!cart)
    world.createCollider(
      R.ColliderDesc.cuboid(0.18, 0.198, 0.47)
        .setTranslation(0, 0.91, 0.12)
        .setMass(0),
      body,
    );
  // Front tyre and the two rear outer faces stop on wall contact even
  // when the narrow cycle frame would otherwise clear a corner.
  if (!cart)
    world.createCollider(
      R.ColliderDesc.cuboid(0.048, 0.135, 0.35)
        .setTranslation(0, 0.35, 0.55)
        .setMass(0),
      body,
    );
  if (!track)
    world.createCollider(
      R.ColliderDesc.cuboid(0.05, 0.135, 0.35)
        .setTranslation(0, 0.35, -rear)
        .setMass(0),
      body,
    );
  const handles = cart
    ? world.createCollider(
        R.ColliderDesc.cuboid(0.324, 0.026, 0.396)
          .setTranslation(0, 0.72, -1.15)
          .setMass(0),
        body,
      )
    : null;
  let mass = empty,
    steer = 0,
    crank = 0,
    speed = 0;
  function load(kg) {
    if (!Number.isFinite(kg) || kg < 0 || kg > 200)
      throw Error("Invalid ballast");
    mass = empty + kg;
    const h = 0.175 ** 2,
      l = (halfLength * 0.83) ** 2,
      b = width ** 2;
    shell.setMassProperties(
      mass,
      new V(),
      new V(l + h, l + b, b + h).multiplyScalar(mass / 3),
      new Quaternion(),
    );
    body.recomputeMassPropertiesFromColliders();
    body.wakeUp();
  }
  load(0);
  function step(
    dt,
    {
      walking = false,
      power = 0,
      turn = 0,
      brake = 0,
      wet = false,
      held = false,
    } = {},
  ) {
    const rot = new Quaternion().copy(body.rotation()),
      p = new V().copy(body.translation());
    const axis = new V(0, 0, 1).applyQuaternion(rot),
      normal = up.clone().applyQuaternion(rot);
    const v = new V().copy(body.linvel()),
      omega = new V().copy(body.angvel());
    speed = v.dot(axis);
    steer += clamp(clamp(turn, 1) * 0.53 - steer, dt * 1.85);
    let contacts = 0;
    for (const w of axles) {
      const start = new V(w.x, 0.63, w.z).applyQuaternion(rot).add(p);
      const hit = world.castRayAndGetNormal(
        new R.Ray(start, normal.clone().negate()),
        0.702,
        true,
        undefined,
        undefined,
        undefined,
        body,
      );
      w.ground = !!hit && hit.normal.y > 0.45 && normal.y > 0.32;
      w.y = w.ground ? clamp(0.63 - hit.timeOfImpact, 0.085) + 0.35 : 0.278;
      if (!w.ground) continue;
      contacts++;
      const n = new V().copy(hit.normal),
        a = start.addScaledVector(normal, -hit.timeOfImpact);
      const velocity = new V().copy(body.velocityAtPoint(a));
      const forward = axis
        .clone()
        .applyAxisAngle(normal, w.name === "Front" ? steer : 0)
        .projectOnPlane(n)
        .normalize();
      const side = n.clone().cross(forward),
        long = velocity.dot(forward);
      const supported =
        mass *
        (cart ? 0.5 : w.name === "Front" ? 0.5 : 0.5 / (wheels.length - 1));
      const spring =
        Math.max(
          0,
          Math.min(
            45,
            9.81 + 370 * (0.63 - hit.timeOfImpact) - 26 * velocity.dot(n),
          ),
        ) * supported;
      const [mu, roll] = surfaces[material(hit.collider)] || surfaces.soil;
      const traction = spring * mu * (wet ? 0.63 : 1);
      const motor = cart ? clamp(power, 1) : Math.max(0, clamp(power, 1));
      const push =
        (walking
          ? 98
          : cart
            ? 128
            : Math.min(202, 450 / Math.max(1, Math.abs(speed)))) *
        motor *
        Math.max(0, 1 - (Math.abs(speed) / (walking ? 1.42 : top)) ** 4);
      const drive = w.name === "Front" ? 0 : push / (track ? 2 : 1);
      const resistance =
        clamp(long * 16, 1) *
          (roll * spring +
            clamp(brake, 1) * supported * 6 * Math.min(1, Math.abs(long) * 4)) +
        long * Math.abs(long) * 0.18;
      const tyre = forward
        .multiplyScalar(drive - resistance)
        .addScaledVector(side, -velocity.dot(side) * supported * 15)
        .clampLength(0, traction);
      body.applyImpulseAtPoint(
        tyre.addScaledVector(n, spring).multiplyScalar(dt),
        a,
        true,
      );
      w.spin += (long * dt) / 0.35;
    }
    if (!cart && !walking && power > 0 && contacts)
      crank += (Math.max(0, speed) * dt) / (0.35 * 2.07);
    if (contacts && normal.y > 0.45) {
      const local = omega.applyQuaternion(rot.clone().invert());
      // Handle support and a bicycle balance assist. Trikes can roll freely.
      const torque = new V();
      if (cart) {
        const pitch = Math.asin(clamp(-axis.y, 1));
        torque.x =
          mass * clamp(((held ? 0.135 : 0) - pitch) * 44 - local.x * 7, 12);
        if (held) torque.y = mass * clamp(steer * 3 - local.y * 1.55, 2.5);
      }
      if (!track) {
        const lean = Math.atan2(
          speed * speed * Math.tan(steer),
          9.81 * (rear + 0.55),
        );
        torque.z =
          mass *
          clamp(
            (-new V(1, 0, 0).applyQuaternion(rot).y - clamp(lean, 0.38)) * 25 -
              local.z * 1.32,
            12,
          );
      }
      body.applyTorqueImpulse(
        torque.applyQuaternion(rot).multiplyScalar(dt),
        true,
      );
    }
    return contacts;
  }
  function sync(model) {
    model.position.copy(body.translation());
    model.quaternion.copy(body.rotation());
    for (const w of axles) {
      const o = model.getObjectByName(w.name);
      o.position.y = w.name === "Front" ? w.y - 0.35 : w.y;
      o.rotation.x = w.spin;
    }
    if (!cart) {
      model.getObjectByName("Fork").rotation.y = steer;
      model.getObjectByName("Crank").rotation.x = crank;
      for (const n of ["PedalL", "PedalR"])
        model.getObjectByName(n).rotation.x = -crank;
    }
  }
  return {
    body,
    handles,
    axles,
    load,
    step,
    sync,
    get speed() {
      return speed;
    },
    get crank() {
      return crank;
    },
  };
}
