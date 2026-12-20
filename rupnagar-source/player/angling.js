import * as T from "three";
import { product, shops } from "./goods";
export function angling(scene, s, c, bank, fish, man) {
  const btn = document.createElement("button");
  Object.assign(btn.style, {
    position: "absolute",
    pointerEvents: "auto",
    right: "26%",
    bottom: "24%",
    padding: "10px 18px",
    borderRadius: "20px",
    background: "#143431eb",
    border: "1px solid #ffd992",
    color: "#ffe49a",
    fontWeight: "bold",
  });
  document.querySelector("#game").append(btn);
  const rod = new T.Mesh(
    new T.CylinderGeometry(0.004, 0.014, 2.36, 12),
    new T.MeshStandardMaterial({ color: 0xb87c44 }),
  );
  const line = new T.Line(
    new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3()]),
    new T.LineBasicMaterial({ color: 0xb9c8ab }),
  );
  const float = new T.Mesh(
    new T.SphereGeometry(0.044, 18, 12),
    new T.MeshStandardMaterial({ color: 0xf63917 }),
  );
  const ripple = new T.Mesh(
    new T.RingGeometry(0.97, 1, 48),
    new T.MeshBasicMaterial({
      color: 0xe2faff,
      transparent: true,
      side: T.DoubleSide,
    }),
  );
  ripple.rotation.x = -Math.PI / 2;
  const rig = new T.Group();
  rig.add(rod, line, float, ripple);
  scene.add(rig);
  rig.visible = false;
  let cast = null,
    bite = null,
    until = 0;
  const enabled = () =>
    Math.abs(bank(s.p.x, s.p.z)) < 3 &&
    s.bag.rod > 0 &&
    !s.riding &&
    !s.swim &&
    !s.action &&
    !s.carry &&
    !s.pushing;
  function cancel() {
    rig.visible = false;
    cast = bite = null;
  }
  btn.onclick = () => {
    if (!enabled()) return cancel();
    if (cast) {
      if (
        bite &&
        s.t < until &&
        bite.visible &&
        bite.position.distanceTo(float.position) < 0.6
      ) {
        const id = 30 + (fish.indexOf(bite) % 4);
        bite.userData.away = s.t + 55;
        bite.visible = false;
        const bag = s.market.owned;
        bag[id] = (bag[id] || 0) + 1;
        s.market.held = id;
        s.energy = Math.max(0, s.energy - 1);
        c.tell(shops[3].goods[id - 30].label + " ধরেছেন!");
        c.save();
      } else c.tell("মাছ ধরার আগে টান দিয়েছেন।");
      return cancel();
    }
    const dx = bank(s.p.x - 0.4, s.p.z) - bank(s.p.x + 0.4, s.p.z),
      dz = bank(s.p.x, s.p.z - 0.4) - bank(s.p.x, s.p.z + 0.4);
    const dir = new T.Vector3(dx, 0, dz).normalize();
    const target = s.p
      .clone()
      .addScaledVector(dir, Math.max(2.2, bank(s.p.x, s.p.z) + 2.1));
    target.y = 0.04;
    if (bank(target.x, target.z) > -1.1) return c.tell("আরও পানির কাছে যান।");
    cast = { origin: s.p.clone(), target, dir, start: s.t };
    rig.visible = true;
    s.market.held = null;
  };
  function tick() {
    btn.style.display = enabled() ? "flex" : "none";
    if (!enabled() || (cast && cast.origin.distanceTo(s.p) > 0.65)) cancel();
    btn.textContent = bite ? "এখন টানুন!" : cast ? "ছিপ তুলুন" : "মাছ ধরুন";
    if (!cast) return;
    const { target, dir, start } = cast;
    const hand = man.bones.HandR.getWorldPosition(new T.Vector3());
    const tip = hand.clone().addScaledVector(dir, 2.27);
    tip.y += 0.6;
    rod.position.lerpVectors(hand, tip, 0.5);
    rod.quaternion.setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      tip.clone().sub(hand).normalize(),
    );
    float.position.copy(target);
    float.position.y += 0.016 * Math.sin(s.t * (bite ? 29 : 4));
    const attr = line.geometry.attributes.position;
    attr.setXYZ(0, ...tip.toArray());
    attr.setXYZ(1, ...float.position.toArray());
    attr.needsUpdate = true;
    line.frustumCulled = false;
    const r = (s.t - start) % 1;
    ripple.position.copy(target);
    ripple.scale.setScalar(0.055 + r * (bite ? 0.57 : 0.22));
    ripple.material.opacity = 0.76 * (1 - r);
    if (!bite && s.t - start > 1.8) {
      const candidate = fish.find(
        (q) => q.visible && q.position.distanceTo(target) < 7,
      );
      if (candidate) {
        bite = candidate;
        until = s.t + 3;
      }
    }
    if (bite) {
      bite.position.copy(target);
      bite.position.y = -0.12;
      bite.position.x += Math.sin(5 * s.t) * 0.17;
      if (s.t >= until) {
        c.tell("মাছ ছুটে গেছে");
        cancel();
      }
    } else if (s.t - start > 18) {
      c.tell("অন্য জায়গায় চেষ্টা করুন");
      cancel();
    }
  }
  return { tick, btn };
}
