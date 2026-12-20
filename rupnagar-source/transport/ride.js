import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import rideURL from "./ride.glb?url";
import { solve } from "../player/pose.js";
import { profile } from "../player/profile.js";
const V = T.Vector3,
  Q = T.Quaternion,
  up = new V(0, 1, 0);
const smooth = (x, a, b) => T.MathUtils.smoothstep(x, a, b);
let clipPack;
export async function riding(s, ph, man, cart, model, id, local, near, panel) {
  clipPack ??= new GLTFLoader(new T.LoadingManager()).loadAsync(rideURL);
  const animations = (await clipPack).animations.map((a) => a.clone());
  const mixer = new T.AnimationMixer(man.root);
  const actions = animations.map((clip) => {
    clip.tracks = clip.tracks.filter((t) => !t.name.endsWith(".position"));
    const a = mixer.clipAction(clip).play();
    a.paused = true;
    return a;
  });
  const [step, saddle] = actions;
  const bones = man.bones;
  const saved = [
    ...new Set(
      animations.flatMap((c) =>
        c.tracks.map((t) => bones[t.name.split(".")[0]]),
      ),
    ),
  ].map((b) => [b, b.quaternion.clone()]);
  const fork = model.getObjectByName("Fork");
  const feet = ["PedalL", "PedalR"].map((k) => model.getObjectByName(k));
  const button = document.createElement("button");
  button.className = "mount";
  button.textContent = "চালান · R";
  panel.firstElementChild.after(button);
  let state = "walk",
    t = 0,
    from = new V(),
    brake = false,
    stopWeight = 1,
    blocked = false,
    heading = 0;
  const time = step.getClip().duration;
  const forward = () => new V(0, 0, 1).applyQuaternion(cart.body.rotation());
  const exit = () => ph.footing(local(-0.63, 0, 0.01), cart.body);
  const active = () => state !== "walk";
  const atRest = () =>
    Math.abs(cart.speed) < 0.16 && cart.axles.every((w) => w.ground);
  function toggle() {
    if (state === "walk") {
      if (s.pushing || !near() || !atRest() || !exit()) return false;
      const stand = exit();
      if (stand.distanceTo(s.p) > 0.38) return false;
      from
        .copy(s.p)
        .sub(cart.body.translation())
        .applyQuaternion(new Q().copy(cart.body.rotation()).invert());
      heading = s.angle;
      state = "mount";
      t = 0;
      s.riding = true;
      blocked = false;
      ph.onBoard(cart.body);
      cart.body.wakeUp();
      return true;
    }
    if (state === "ride") {
      state = "braking";
      return true;
    }
    return false;
  }
  button.onclick = toggle;
  const stop = document.createElement("button");
  stop.className = "ride-brake";
  stop.textContent = "ব্রেক";
  panel.append(stop);
  stop.onpointerdown = (e) => {
    stop.setPointerCapture(e.pointerId);
    brake = true;
  };
  stop.onpointerup =
    stop.onpointercancel =
    stop.onlostpointercapture =
      () => (brake = false);
  window.addEventListener("blur", () => (brake = false));
  window.addEventListener("keydown", (e) => {
    if (e.code === "Space" && state === "ride") brake = true;
  });
  window.addEventListener("keyup", (e) => {
    if (e.code === "Space") brake = false;
  });
  function tick(dt, input) {
    if (!active()) return false;
    const pilot = state === "ride",
      slow = !pilot || brake || input.y < -0.1;
    const power = slow || s.stamina < 2 ? 0 : Math.min(1, Math.max(0, input.y));
    if (power || input.x) blocked = false;
    const turn = pilot
      ? -input.x * Math.min(1, 3 / Math.max(1, Math.abs(cart.speed)))
      : 0;
    cart.step(dt, { power, turn, brake: slow ? 1 : 0 });
    ph.advanceRide();
    if (state === "braking" && atRest()) {
      const stand = exit();
      if (!stand) {
        state = "ride";
        blocked = true;
      } else {
        state = "dismount";
        const dir = forward();
        heading = Math.atan2(dir.x, dir.z);
        from
          .copy(stand)
          .sub(cart.body.translation())
          .applyQuaternion(new Q().copy(cart.body.rotation()).invert());
      }
    }
    if (state === "mount") {
      t = Math.min(1, t + dt / time);
      if (t === 1) {
        state = "ride";
        cart.load(profile.mass);
      }
    } else if (state === "dismount") {
      t = Math.max(0, t - dt / time);
      if (t === 0) {
        const stand = exit();
        if (!stand) {
          state = "mount";
          blocked = true;
        } else {
          s.p.copy(stand);
          ph.offBoard();
          cart.load(0);
          state = "walk";
          s.riding = false;
          s.ground = true;
          s.speed = 0;
          brake = false;
          return true;
        }
      }
    }
    const weight = smooth(t, 0.08, 0.93);
    const seat = local(0, 0, -0.17);
    s.p.copy(local(from.x, from.y, from.z)).lerp(seat, weight);
    const f = forward(),
      angle = Math.atan2(f.x, f.z);
    s.angle =
      heading +
      Math.atan2(Math.sin(angle - heading), Math.cos(angle - heading)) *
        smooth(t, 0, 0.34);
    const diff = Math.PI - s.angle - s.yaw;
    s.yaw +=
      Math.atan2(Math.sin(diff), Math.cos(diff)) * (1 - Math.exp(-dt * 3));
    s.ground = true;
    s.speed = 0;
    s.verticalSpeed = 0;
    s.stamina = T.MathUtils.clamp(
      s.stamina + dt * (power ? -2.5 * power : 3),
      0,
      100,
    );
    stopWeight = T.MathUtils.damp(
      stopWeight,
      Math.abs(cart.speed) < 0.26 && !power ? 1 : 0,
      9,
      dt,
    );
    return true;
  }
  let applied = false,
    handError = 0,
    footError = 0;
  function restore() {
    if (applied) for (const [b, q] of saved) b.quaternion.copy(q);
    applied = false;
  }
  function paint() {
    button.hidden = s.pushing;
    stop.hidden = !active();
    if (!active()) {
      button.textContent = "চালান · R";
      return false;
    }
    panel.hidden = false;
    button.textContent = {
      mount: "উঠছেন…",
      ride: "নামুন · R",
      braking: "থামছে…",
      dismount: "নামছেন…",
    }[state];
    panel.querySelector("output").textContent = blocked
      ? "নামার জায়গা নেই"
      : (Math.abs(cart.speed) * 3.6).toFixed(1) + " km/h";
    for (const [b, q] of saved) q.copy(b.quaternion);
    applied = true;
    const sit = smooth(t, 0.49, 0.93),
      reach = smooth(t, 0, 0.32);
    step.time = Math.min(time - 0.001, t * time);
    saddle.time =
      saddle.getClip().duration *
      (0.5 - Math.abs(((s.t * 0.42) % 1) - 0.5)) *
      1.98;
    step.setEffectiveWeight(1 - sit);
    saddle.setEffectiveWeight(sit);
    mixer.update(0);
    for (const [b, q] of saved) b.quaternion.slerp(q, 1 - reach);
    const root = man.root;
    root.quaternion.slerp(model.quaternion, sit);
    root.updateMatrixWorld(true);
    const pelvis = bones.Pelvis;
    const seatHeight = 0.965 - 0.06 * stopWeight;
    root.position.add(
      local(-0.057 * stopWeight, seatHeight, -0.168)
        .sub(pelvis.getWorldPosition(new V()))
        .multiplyScalar(sit),
    );
    root.updateMatrixWorld(true);
    const axis = forward().normalize();
    const pivot = bones.Spine;
    const chest = bones.ArmL.getWorldPosition(new V())
      .lerp(bones.ArmR.getWorldPosition(new V()), 0.5)
      .sub(pivot.getWorldPosition(new V()))
      .normalize();
    const goal = axis
      .clone()
      .multiplyScalar(0.46)
      .addScaledVector(up, 0.89)
      .normalize();
    const worldQ = pivot.parent.getWorldQuaternion(new Q());
    const lean = new Q().setFromUnitVectors(chest, goal);
    pivot.quaternion.premultiply(
      worldQ
        .clone()
        .invert()
        .multiply(new Q().slerp(lean, reach * 0.83))
        .multiply(worldQ),
    );
    root.updateMatrixWorld(true);
    handError = footError = 0;
    for (const a of [1, -1]) {
      const k = a === 1 ? "L" : "R",
        h = bones["Hand" + k],
        ankle = bones["Foot" + k];
      const wrist = fork.localToWorld(new V(0.268 * a, 0.797, -0.315));
      const contact = smooth(t, a > 0 ? 0.28 : 0, a > 0 ? 0.8 : 0.25);
      solve(
        bones["Arm" + k],
        bones["Forearm" + k],
        h,
        h.getWorldPosition(new V()).lerp(wrist, contact),
        new V(a, -0.8, -0.42).applyQuaternion(model.quaternion),
      );
      if (contact === 1)
        handError = Math.max(
          handError,
          h.getWorldPosition(new V()).distanceTo(wrist),
        );
      const pedal = feet[a > 0 ? 0 : 1].localToWorld(new V(0, 0.099, -0.066));
      if (a < 0) pedal.lerp(local(-0.247, 0.084, -0.19), stopWeight);
      // Guide the leading leg over the top tube, then plant on the actual pedal.
      const route =
        a > 0
          ? [
              [0, -0.53, 0.09, 0],
              [0.17, -0.34, 0.28, 0.05],
              [0.39, -0.15, 1.01, 0.07],
              [0.54, 0.12, 1.05, 0.04],
              [0.75, 0.27, 0.62, 0.04],
              [1, 0.16, 0.45, -0.1],
            ]
          : [
              [0, -0.72, 0.086, 0.01],
              [0.55, -0.46, 0.09, -0.13],
              [1, -0.25, 0.085, -0.19],
            ];
      let j = 1;
      while (route[j][0] < t) j++;
      const [a0, ...p] = route[j - 1],
        [a1, ...q] = route[j];
      const target = local(...p)
        .lerp(local(...q), smooth(t, a0, a1))
        .lerp(pedal, smooth(t, 0.73, 0.99));
      const orientation = ankle.getWorldQuaternion(new Q());
      solve(
        bones["Thigh" + k],
        bones["Shin" + k],
        ankle,
        ankle.getWorldPosition(new V()).lerp(target, reach),
        new V(0.31 * a, 0.25, 1).applyQuaternion(model.quaternion),
      );
      ankle.quaternion.copy(
        ankle.parent.getWorldQuaternion(new Q()).invert().multiply(orientation),
      );
      if (sit === 1 && t === 1 && stopWeight < 0.01)
        footError = Math.max(
          footError,
          ankle.getWorldPosition(new V()).distanceTo(pedal),
        );
    }
    return true;
  }
  return {
    active,
    tick,
    paint,
    restore,
    toggle,
    get metrics() {
      return { state, t, handError, footError };
    },
  };
}
