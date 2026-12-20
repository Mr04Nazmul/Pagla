import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import { flotilla, launches, move, bank } from "../world";
const V = T.Vector3,
  Q = T.Quaternion,
  up = new V(0, 1, 0),
  clamp = T.MathUtils.clamp;
const smooth = T.MathUtils.smoothstep;
const samples = [-2.85, 0, 2.85].flatMap((z) =>
  [-0.58, 0.58].map((x) => new V(x, 0, z)),
);
function hull(group, world) {
  group.userData.physics = true;
  const p = group.position,
    q = group.quaternion;
  const body = world.createRigidBody(
    R.RigidBodyDesc.dynamic()
      .setTranslation(p.x, 0, p.z)
      .setRotation(q)
      .setCcdEnabled(true)
      .setAngularDamping(0.55),
  );
  for (const [z, w, d] of [
    [0, 0.91, 1.65],
    [-2.48, 0.62, 0.83],
    [2.48, 0.62, 0.83],
    [-3.76, 0.25, 0.45],
    [3.76, 0.25, 0.45],
  ]) {
    world.createCollider(
      R.ColliderDesc.cuboid(w, 0.34, d).setTranslation(0, 0.04, z).setMass(0),
      body,
    );
  }
  const mass = 320;
  body.setAdditionalMassProperties(
    mass,
    new V(0, -0.14, 0),
    new V(610, 680, 96),
    new Q(),
  );
  body.recomputeMassPropertiesFromColliders();
  body.sleep();
  const point = (x, y, z) =>
    new V(x, y, z).applyQuaternion(body.rotation()).add(body.translation());
  function float(dt, t, aboard, anchor) {
    const v = new V().copy(body.linvel());
    const f = new V(0, 0, 1).applyQuaternion(body.rotation()),
      right = new V(f.z, 0, -f.x);
    const apply = (force, at) =>
      body.applyImpulseAtPoint(force.multiplyScalar(dt), at, true);
    if (aboard) apply(new V(0, -72 * 9.81, 0), point(0, 0.24, -1.94));
    for (const a of samples) {
      const at = point(a.x, 0, a.z),
        velocity = body.velocityAtPoint(at);
      const level =
        0.033 * Math.sin(at.z * 0.84 - t * 2.2) +
        0.022 * Math.sin(at.x * 1.5 + t * 1.7);
      const lift = clamp(
        (0.31 + level - at.y) * 31.65 - velocity.y * 5.9,
        0,
        33,
      );
      apply(new V(0, (lift * mass) / 6, 0), at);
    }
    const current = anchor ? 0 : 0.21;
    v.z -= current;
    const cross = v.dot(right),
      long = v.dot(f);
    const drag = right
      .multiplyScalar(-450 * cross)
      .addScaledVector(f, -long * (49 + 33 * Math.abs(long)));
    if (anchor) drag.addScaledVector(v, -900);
    body.applyImpulse(drag.multiplyScalar(dt), true);
    const yaw = body.angvel().y;
    body.applyTorqueImpulse(
      new V(0, -yaw * dt * (anchor ? 1650 : 580), 0),
      true,
    );
  }
  return { body, group, point, float, anchor: true };
}
function paddle() {
  const o = new T.Group();
  const wood = new T.MeshStandardMaterial({ color: 0x985325, roughness: 0.6 });
  const shaft = new T.Mesh(new T.CylinderGeometry(0.025, 0.034, 1, 10), wood);
  shaft.position.y = 0.5;
  o.add(shaft);
  const blade = new T.Mesh(new T.SphereGeometry(1, 12, 8), wood);
  blade.scale.set(0.11, 0.13, 0.035);
  blade.position.y = 0.95;
  o.add(blade);
  return o;
}
export function boats(scene, ph, s, man) {
  move(0);
  const fleet = [...launches, ...flotilla].map(({ group }) =>
    hull(group, ph.world),
  );
  const oars = [paddle(), paddle()];
  scene.add(...oars);
  const panel = document.createElement("div");
  panel.className = "cart-panel marine";
  panel.hidden = true;
  panel.innerHTML =
    '<button class="mount">নৌকায় উঠুন · B</button><output></output><button class="ride-brake">থামুন</button>';
  document.body.append(panel);
  const [button, read, stop] = panel.children;
  let hold = false,
    blocked = false;
  let boat = null,
    mode = "free",
    progress = 0,
    phase = 0,
    exit = null,
    from = null,
    startAngle = 0;
  const speed = (b) => {
    const v = b.body.linvel();
    return Math.hypot(v.x, v.z);
  };
  function nearby() {
    if (
      s.riding ||
      s.pushing ||
      s.jumpStage ||
      s.fall ||
      (!s.ground && !s.swim)
    )
      return;
    let best = 2.65,
      found;
    for (const b of fleet) {
      if (speed(b) > 0.65) continue;
      const at = b.point(0, 0.25, -1.94);
      const rel = s.p
        .clone()
        .sub(b.body.translation())
        .applyQuaternion(new Q().copy(b.body.rotation()).invert());
      if (rel.z > 1.2 || rel.z < -4.5 || Math.abs(rel.x) > 2.6) continue;
      const distance = Math.hypot(rel.x, rel.z + 1.94);
      if (distance >= best || s.p.y > 1.2) continue;
      const origin = s.p.clone();
      origin.y = 0.85;
      const d = at.clone().sub(origin);
      d.y = 0;
      const hit = ph.cast(origin, d.normalize(), distance);
      if (hit && hit.collider.parent() !== b.body) continue;
      best = distance;
      found = b;
    }
    return found;
  }
  function landing() {
    for (const z of [-1.7, -0.87, 0])
      for (const side of [-1, 1]) {
        const p = boat.point(side * 1.72, 0, z);
        p.y = 0.55;
        const stand = ph.footing(p, boat.body);
        if (stand) return { p: stand, swim: false };
      }
    for (const side of [-1, 1]) {
      const p = boat.point(side * 1.6, 0, -1.96);
      if (
        bank(p.x, p.z) > -3 ||
        ph.cast(new V(p.x, 1.9, p.z), new V(0, -1, 0), 3)
      )
        continue;
      p.y = -1.03;
      return { p, swim: true };
    }
  }
  function toggle() {
    if (mode === "free") {
      boat = nearby();
      if (!boat) return;
      from = s.p.clone();
      startAngle = s.angle;
      mode = "enter";
      s.boating = true;
      ph.onBoard(boat.body, -1.94);
      s.swim = false;
      boat.anchor = true;
    } else if (mode === "pilot") {
      hold = true;
      boat.anchor = true;
      mode = "stop";
    }
  }
  button.onclick = toggle;
  stop.onclick = () => {
    if (boat) {
      boat.anchor = true;
      hold = true;
    }
  };
  window.addEventListener("keydown", (e) => {
    if (e.code === "KeyB" && !e.repeat) toggle();
    if (e.code === "Space" && boat) stop.click();
  });
  function tick(dt, input) {
    for (const b of fleet) {
      if (b !== boat && s.p.distanceToSquared(b.body.translation()) > 28 ** 2) {
        if (!b.body.isSleeping()) b.body.sleep();
        continue;
      }
      b.float(dt, s.t, b === boat, b.anchor);
    }
    if (!boat) return false;
    ph.transport?.park?.(dt, input);
    const b = boat;
    if (mode === "stop" && speed(b) < 0.22) {
      exit = landing();
      if (exit) mode = "exit";
      else {
        mode = "pilot";
        blocked = true;
      }
    }
    if (mode === "enter" || mode === "exit") {
      progress = clamp(
        progress + (dt * (mode === "enter" ? 1 : -1)) / 1.35,
        0,
        1,
      );
      if (progress === 1) mode = "pilot";
      if (!progress) {
        s.p.copy(exit.p);
        s.swim = exit.swim;
        s.ground = !s.swim;
        s.boating = false;
        s.rowWeight = 0;
        s.speed = 0;
        mode = "free";
        boat = null;
        ph.offBoard();
        ph.advanceRide();
        return true;
      }
    }
    if (input.y <= 0.12) hold = false;
    const power =
      mode === "pilot" && !hold && input.y > 0.12 && s.stamina > 1
        ? clamp(input.y, 0, 1)
        : 0;
    if (power) {
      b.anchor = false;
      blocked = false;
    }
    const steer = mode === "pilot" ? clamp(input.x, -1, 1) : 0;
    const rate = power ? 0.6 + 0.45 * power : 0;
    phase = (phase + dt * rate) % 1;
    s.rowPhase = phase;
    s.rowWeight = T.MathUtils.damp(s.rowWeight || 0, power ? 1 : 0, 8, dt);
    // CMU pull from reach at frame 62 to release at frame 85.
    const wet = smooth(phase, 0.02, 0.16) * (1 - smooth(phase, 0.56, 0.72));
    for (const side of [-1, 1]) {
      const tip = b.point(
        side * 1.92,
        0.22 - 0.42 * wet,
        -2.55 + 1.3 * smooth(phase, 0, 0.72),
      );
      if (tip.y >= 0 || !power) continue;
      const force = new V(0, 0, -1).applyQuaternion(b.body.rotation());
      force.y = 0;
      b.body.applyImpulseAtPoint(
        force.multiplyScalar(dt * 405 * power * (1 - side * steer) * wet),
        tip,
        true,
      );
    }
    if (!b.anchor)
      b.body.applyTorqueImpulse(
        new V(0, -steer * dt * 410 * Math.min(1, speed(b)), 0),
        true,
      );
    s.stamina = clamp(s.stamina + dt * (power ? -1.9 : 3), 0, 100);
    ph.advanceRide();
    const t = smooth(progress, 0, 1),
      goal = b.point(0, 0.24, -1.94);
    s.p.copy(mode === "exit" ? exit.p : from).lerp(goal, t);
    s.p.y += (mode === "exit" ? exit.swim : from.y < -0.4)
      ? 1.02 * 4 * t * (1 - t)
      : 0.49 * 4 * t * (1 - t);
    const axis = new V(0, 0, 1).applyQuaternion(b.body.rotation()),
      yaw = Math.atan2(axis.x, axis.z);
    s.angle =
      startAngle +
      Math.atan2(Math.sin(yaw - startAngle), Math.cos(yaw - startAngle)) * t;
    s.yaw +=
      Math.atan2(Math.sin(-yaw - s.yaw), Math.cos(-yaw - s.yaw)) *
      (1 - Math.exp(-dt * 4));
    s.speed = mode === "pilot" || mode === "stop" ? 0 : 1.2;
    s.phase = (s.phase + (dt * s.speed) / 1.4) % 2;
    s.ground = true;
    s.short = false;
    s.verticalSpeed = 0;
    return true;
  }
  const ring = new T.RingGeometry(0.945, 1, 36);
  const wakes = Array.from({ length: 12 }, () => {
    const mesh = new T.Mesh(
      ring,
      new T.MeshBasicMaterial({
        color: 0xd2f7ee,
        transparent: true,
        depthWrite: false,
      }),
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.visible = false;
    scene.add(mesh);
    return { mesh, born: -10 };
  });
  let next = 0,
    lastStroke = -2,
    lastKick = -2;
  function ripple(p) {
    const w = wakes[next++ % wakes.length];
    w.born = s.t;
    w.mesh.position.set(p.x, 0.018, p.z);
  }
  function paint() {
    document.body.classList.toggle("swimming", !!s.swim);
    if (s.swim && s.t - lastKick > (s.speed > 0.2 ? 0.36 : 0.88)) {
      lastKick = s.t;
      ripple(s.p);
    }
    for (const { mesh, born } of wakes) {
      const age = s.t - born;
      mesh.visible = age < 1.15;
      if (mesh.visible) {
        mesh.scale.setScalar(0.12 + age * 0.69);
        mesh.material.opacity = 0.39 * (1 - age / 1.15);
      }
    }
    for (const b of fleet) {
      b.group.position.copy(b.body.translation());
      b.group.quaternion.copy(b.body.rotation());
    }
    document.body.classList.toggle("afloat", !!boat);
    panel.hidden = !boat && !nearby();
    stop.hidden = mode !== "pilot";
    button.textContent = {
      free: "নৌকায় উঠুন · B",
      enter: "উঠছেন…",
      exit: "নামছেন…",
      pilot: "নামুন · B",
      stop: "থামছে…",
    }[mode];
    read.textContent =
      boat && blocked
        ? "জায়গা নেই"
        : boat
          ? (speed(boat) * 3.6).toFixed(1) + " km/h"
          : "";
    for (const [i, o] of oars.entries()) {
      o.visible = !!boat && s.rowWeight > 0.04;
      if (!o.visible) continue;
      const side = i ? 1 : -1;
      const hand = man.bones[i ? "HandL" : "HandR"].getWorldPosition(new V());
      const wet = smooth(phase, 0.02, 0.16) * (1 - smooth(phase, 0.56, 0.72));
      const tip = boat.point(
        side * 1.92,
        0.22 - 0.42 * wet,
        -2.55 + 1.3 * (smooth(phase, 0, 0.72) - smooth(phase, 0.72, 1)),
      );
      if (tip.y < 0 && s.t - lastStroke > 0.19) {
        ripple(tip);
        if (i === 1) lastStroke = s.t;
      }
      const shaft = tip.sub(hand);
      o.position.copy(hand);
      o.scale.y = shaft.length();
      o.quaternion.setFromUnitVectors(up, shaft.normalize());
    }
  }
  return {
    tick,
    paint,
    fleet,
    toggle,
    get mode() {
      return mode;
    },
  };
}
