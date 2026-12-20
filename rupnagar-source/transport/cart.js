import { parking, streamParking } from "./parking";
import { riding } from "./ride.js";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { running } from "./running.js";
import { loadModel } from "./models.js";
import pushURL from "./push.glb?url";
import { solve } from "../player/pose.js";
const V = T.Vector3,
  Y = new V(0, 1, 0);
let pushPack;
async function unit(scene, s, ph, man, id, offset) {
  const pushing = id === "handcart";
  const label = {
    roadster: "সাইকেল",
    rickshaw: "রিকশা",
    van: "ভ্যান",
    handcart: "ঠেলাগাড়ি",
  }[id];
  const [model, pack] = await Promise.all([
    loadModel(id),
    (pushPack ??= new GLTFLoader(new T.LoadingManager()).loadAsync(pushURL)),
  ]);
  scene.add(model);
  const cart = running(
    ph.world,
    id,
    pushing ? [-30.16, 2.195, 100] : [-32.01 + offset, -100, 99.37],
    Math.PI / 2,
    ph.surface,
  );
  const clip = pack.animations[0].clone();
  // Retain the player's measured gait below the waist. Blend captured pushing
  // through the torso and arms, then solve wrists to the moving handle tips.
  clip.tracks = clip.tracks.filter((t) =>
    /^(Spine|UpperChest|Chest|Arm|Forearm|Hand|Neck)/.test(t.name),
  );
  const layer = new T.AnimationMixer(man.root);
  const motion = layer.clipAction(clip).play();
  motion.paused = true;
  const clean = clip.tracks
    .map((t) => man.bones[t.name.split(".")[0]])
    .map((b) => [b, b.quaternion.clone()]);
  const gripBones = [];
  for (const side of ["L", "R"]) {
    for (let f = 2; f <= 5; f++)
      for (let j = 1; j <= 3; j++) {
        const bone = man.bones["finger" + f + "-" + j + side];
        if (bone)
          gripBones.push({
            side,
            bone,
            rest: bone.quaternion.clone(),
            joint: j,
          });
      }
  }
  const panel = document.createElement("div");
  panel.className = "cart-panel";
  panel.innerHTML = '<button type="button"></button><output></output>';
  document.body.append(panel);
  const button = panel.firstElementChild,
    info = panel.lastElementChild;
  const local = (x, y, z) =>
    new V(x, y, z)
      .applyQuaternion(cart.body.rotation())
      .add(cart.body.translation());
  const target = () =>
    pushing ? local(0, 0.02, -1.84) : local(-0.63, 0.01, 0.01);
  const facing = () =>
    new V(0, 0, 1).applyQuaternion(cart.body.rotation()).setY(0).normalize();
  let parked = 0,
    grip = 0,
    phase = 0,
    releasing = false,
    stopping = false,
    error = 0;
  function near() {
    return (
      s.ground &&
      !s.action &&
      !s.swim &&
      !s.fall &&
      !s.jumpStage &&
      !s.seat &&
      !s.short &&
      s.speed < 0.44 &&
      target().distanceTo(s.p) < (pushing ? 0.66 : 0.37) &&
      Math.abs(cart.speed) < 0.16
    );
  }
  const ride = pushing
    ? null
    : await riding(s, ph, man, cart, model, id, local, near, panel);
  function toggle() {
    if (s.riding || s.boating) return;
    if (s.pushing) {
      stopping = true;
      return;
    }
    if (near()) {
      parked = 0;
      cart.body.wakeUp();
      s.pushing = true;
      stopping = releasing = false;
    }
  }
  button.onclick = toggle;

  function tick(dt, input, standby = false) {
    const delta = target().sub(s.p);
    delta.y = 0;
    if (standby || !s.pushing) {
      if (parked >= 35 && cart.body.isSleeping()) return null;
      if (parked >= 35) parked = 0;
      const n = cart.step(dt, { brake: 1 });
      if (n === cart.axles.length && Math.abs(cart.speed) < 0.08) parked++;
      else parked = 0;
      if (parked >= 35) cart.body.sleep();
      return null;
    }
    if (delta.length() > 0.85 || !s.ground || s.stamina < 1 || s.swim) {
      stopping = true;
      releasing = true;
    }
    if (stopping && Math.abs(cart.speed) < 0.14) releasing = true;
    const f = facing(),
      angle = Math.atan2(f.x, f.z);
    const turn = Math.atan2(
      Math.sin(angle - s.angle),
      Math.cos(angle - s.angle),
    );
    s.angle += T.MathUtils.clamp(turn, -dt * 4, dt * 4);
    const aligned = delta.length() < 0.115 && Math.abs(turn) < 0.13;
    if (!aligned && !grip && !releasing && delta.length() > 0.6)
      releasing = true;
    if (releasing) grip = Math.max(0, grip - dt * 2.2);
    else if (aligned || grip > 0.1) grip = Math.min(1, grip + dt * 2);
    if (!grip && releasing) {
      s.pushing = false;
      cart.step(dt, { brake: 1 });
      return new V();
    }
    const active = grip === 1 && !stopping && delta.length() < 0.24;
    const power = active ? T.MathUtils.clamp(input.y, 0, 1) : 0;
    cart.step(dt, {
      walking: !pushing,
      held: grip > 0.32,
      power,
      turn: active ? -input.x : 0,
      brake: power ? 0 : 1,
    });
    if (power) s.stamina = Math.max(0, s.stamina - dt * 7);
    phase = (phase + (Math.max(0, cart.speed) * dt) / 1.51) % 1;
    const u = new V().copy(cart.body.velocityAtPoint(target())).setY(0);
    return delta.multiplyScalar(10).add(u).clampLength(0, 1.67);
  }
  function restore() {
    ride?.restore();
    for (const { bone, rest } of gripBones) bone.quaternion.copy(rest);
    for (const [bone, q] of clean) bone.quaternion.copy(q);
  }
  function paint() {
    cart.sync(model);
    panel.hidden = !s.pushing && !near();
    document.body.classList.toggle("cart-active", !!s.pushing);
    button.textContent = s.pushing
      ? stopping
        ? "থামছে…"
        : "থামুন ও ছাড়ুন · G"
      : label + " ধরুন · G";
    info.textContent = s.pushing
      ? releasing
        ? "ছাড়ছেন"
        : grip < 1
          ? "হাতল ধরছেন"
          : (Math.abs(cart.speed) * 3.6).toFixed(1) + " km/h  ·  ↑ W  ◀ A  D ▶"
      : "";
    for (const [bone, q] of clean) q.copy(bone.quaternion);
    button.hidden = !!s.riding;
    document.body.classList.toggle("riding", !!s.riding);
    if (ride?.paint()) return;
    if (!grip) return;
    motion.time = phase * clip.duration;
    if (pushing) layer.update(0);
    for (const [bone, q] of clean) bone.quaternion.slerp(q, 1 - 0.47 * grip);
    man.root.updateMatrixWorld(true);
    // Lean from the waist in the direction of the grips. Work in world space
    // because the imported spine has a rotated rest basis.
    const spine = man.bones.Spine;
    const shoulders = man.bones.ArmL.getWorldPosition(new V()).lerp(
      man.bones.ArmR.getWorldPosition(new V()),
      0.5,
    );
    const axis = shoulders.sub(spine.getWorldPosition(new V())).normalize();
    const want = facing()
      .multiplyScalar(pushing ? 0.68 : 0.16)
      .addScaledVector(Y, pushing ? 0.73 : 0.99)
      .normalize();
    const bend = new T.Quaternion().setFromUnitVectors(axis, want);
    const parent = spine.parent.getWorldQuaternion(new T.Quaternion());
    spine.quaternion.premultiply(
      parent
        .clone()
        .invert()
        .multiply(new T.Quaternion().slerp(bend, grip))
        .multiply(parent),
    );
    man.root.updateMatrixWorld(true);
    error = 0;
    for (const a of pushing ? [1, -1] : [1]) {
      const k = a === 1 ? "L" : "R",
        b = man.bones,
        h = b["Hand" + k];
      const point = pushing
        ? local(0.32 * a, 0.773, -1.525)
        : model
            .getObjectByName("Fork")
            .localToWorld(new V(-0.315, 0.814, -0.27));
      const goal = h.getWorldPosition(new V()).lerp(point, grip);
      solve(
        b["Arm" + k],
        b["Forearm" + k],
        h,
        goal,
        new V(a, -0.4, -0.65).applyQuaternion(cart.body.rotation()),
      );
      // Orient the knuckles across each grip with the index toward the front.
      const wrist = h.getWorldPosition(new V());
      const sideAxis = new V(pushing ? -a : a, 0, 0).applyQuaternion(
        cart.body.rotation(),
      );
      const cross = new V().crossVectors(sideAxis, facing()).normalize();
      const palm = new T.Quaternion().setFromRotationMatrix(
        new T.Matrix4().makeBasis(
          cross.clone().negate(),
          sideAxis,
          facing().negate(),
        ),
      );
      h.quaternion.slerp(
        h.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(palm),
        grip,
      );
      for (const { side, bone, joint } of gripBones)
        if (side === k)
          bone.rotateZ((pushing ? -a : a) * grip * (joint === 1 ? 0.89 : 1.19));
      error = Math.max(error, wrist.distanceTo(point));
    }
  }
  return {
    id,
    label,
    target,
    panel,
    near,
    button,
    ride,
    tick,
    paint,
    restore,
    toggle,
    cart,
    model,
    get grip() {
      return grip;
    },
    get error() {
      return error;
    },
  };
}

// One shared selector. Keep the selected vehicle pinned until release.
export async function manual(scene, s, ph, man, id) {
  if (id === "handcart") {
    const hand = await unit(scene, s, ph, man, id, 0);
    window.addEventListener("keydown", (e) => {
      if (e.code === "KeyG" && !e.repeat) hand.toggle();
    });
    return hand;
  }
  const list = parking(id);
  const all = await Promise.all(
    ["roadster", "rickshaw", "van"].flatMap((k) =>
      Array.from({ length: 5 }, () => unit(scene, s, ph, man, k, 0)),
    ),
  );
  const stream = streamParking(all, list, s, ph);
  let current = all[0],
    approach = 0;
  stream(current, false);
  current = list[0].live || all[0];
  let path = [];
  const distance = (u) =>
    u.slot ? new V().copy(u.cart.body.translation()).distanceTo(s.p) : Infinity;
  const available = () =>
    !s.jumpStage &&
    !s.action &&
    !s.fall &&
    !s.short &&
    !s.swim &&
    s.ground &&
    !s.pushing &&
    !s.boating &&
    !s.riding;
  function select() {
    if (approach || !available()) return;
    current = all.reduce((a, b) => (distance(b) < distance(a) ? b : a));
  }
  function mount() {
    if (s.riding) return current.ride.toggle();
    if (approach) {
      approach = 0;
      return;
    }
    select();
    if (!available() || distance(current) > 2.15) return;
    if (current.ride.toggle()) return true;
    // Reach the mounting side via the front wheel when starting opposite it.
    const model = current.model;
    const start = model.worldToLocal(s.p.clone());
    path = [];
    if (start.x > -0.19) {
      if (start.z < 1.25) path.push(model.localToWorld(new V(0.78, 0, 1.44)));
      path.push(model.localToWorld(new V(-0.69, 0, 1.44)));
    } else if (start.z < -0.46) {
      path.push(model.localToWorld(new V(-1.08, 0, -0.06)));
    }
    approach = 6;
  }
  for (const u of all) {
    u.panel.hidden = true;
    u.panel.querySelector(".mount").onclick = mount;
  }
  window.addEventListener("keydown", (e) => {
    if (e.repeat) return;
    if (e.code === "KeyR") mount();
    if (e.code === "KeyG" && current.slot && !approach) current.toggle();
  });
  function tick(dt, input) {
    if (!current.slot) return null;
    const speed = current.tick(dt, input);
    if (!approach) return speed;
    approach -= dt;
    if (
      s.jumpStage ||
      s.fall ||
      s.action ||
      s.swim ||
      approach <= 0 ||
      Math.hypot(input.x, input.y) > 0.2
    ) {
      approach = 0;
      return speed;
    }
    const d = (path[0]?.clone() || current.target()).sub(s.p);
    d.y = 0;
    if (path.length && d.length() < 0.23) {
      path.shift();
      return new V();
    }
    if (!path.length && d.length() < 0.21) {
      if (s.speed < 0.3 && current.ride.toggle()) approach = 0;
      return new V();
    }
    s.angle += T.MathUtils.clamp(
      Math.atan2(
        Math.sin(Math.atan2(d.x, d.z) - s.angle),
        Math.cos(Math.atan2(d.x, d.z) - s.angle),
      ),
      -5 * dt,
      5 * dt,
    );
    return d.multiplyScalar(5).clampLength(0, 1.3);
  }
  let previous = current;
  return {
    all,
    list,
    park(dt, input) {
      stream(current, false);
      for (const u of all) if (u.slot) u.tick(dt, input, true);
    },
    tick,
    get cart() {
      return current.cart;
    },
    get model() {
      return current.model;
    },
    get grip() {
      return current.grip;
    },
    get error() {
      return current.error;
    },
    toggle: () => current.toggle(),
    ride: {
      toggle: mount,
      get metrics() {
        return current.ride.metrics;
      },
      tick(dt, input) {
        stream(current, s.pushing || s.riding || approach);
        if (!current.slot) select();
        if (!current.slot) {
          for (const u of all) if (u.slot) u.tick(dt, input, true);
          return false;
        }
        for (const u of all)
          if (u.slot && u !== current) u.tick(dt, input, true);
        return current.ride.tick(dt, input);
      },
    },
    restore() {
      previous.restore();
    },
    paint() {
      select();
      if (!current.slot) return;
      for (const u of all)
        if (u.slot && u !== current) {
          u.panel.hidden = true;
          u.cart.sync(u.model);
        }
      current.paint();
      previous = current;
      if (!s.riding && !s.pushing) {
        current.panel.hidden =
          !available() || (!approach && distance(current) > 2.15);
        current.panel.querySelector(".mount").textContent = approach
          ? "বাতিল"
          : current.label + " চালান · R";
        current.button.hidden = !!approach || !current.near();
      }
    },
  };
}
