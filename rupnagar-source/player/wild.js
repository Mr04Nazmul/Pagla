import { angling } from "./angling";
import * as T from "three";
import { shops, product } from "./goods";
import { weather } from "../sky";
import { river } from "../world";
import layout from "../layout.json";
const { sin, cos } = Math;
export function waterLife(scene, s, bank, night, c, man) {
  const fish = [],
    bugs = [],
    glow = new T.InstancedMesh(
      new T.SphereGeometry(0.012, 6, 5),
      new T.MeshBasicMaterial({ color: 0xf3ff80 }),
      36,
    ),
    dummy = new T.Object3D();
  glow.frustumCulled = false;
  scene.add(glow);
  for (let i = 0; i < 24; i++) {
    const o = product(shops[3].goods[i % 4]);
    o.scale.setScalar(0.46 + (i % 5) * 0.17);
    scene.add(o);
    fish.push(o);
  }
  for (let i = 0; i < 8; i++) {
    const g = new T.Group();
    const body = new T.Mesh(
      new T.CapsuleGeometry(0.005, 0.083, 5, 10),
      new T.MeshStandardMaterial({
        color: i % 2 ? 0xd63d15 : 0x147f9c,
        metalness: 0.36,
      }),
    );
    g.add(body);
    body.rotation.z = 1.57;
    for (let side of [-1, 1])
      for (let row of [-1, 1]) {
        const wing = new T.Mesh(
          new T.SphereGeometry(1, 12, 8),
          new T.MeshPhysicalMaterial({
            color: 0xaadbe1,
            transparent: true,
            opacity: 0.51,
            roughness: 0.23,
          }),
        );
        wing.scale.set(0.01, 0.0008, 0.045);
        wing.position.set(0.017 + 0.011 * row, 0, side * 0.042);
        wing.rotation.y = 0.26 * side * row;
        g.add(wing);
      }
    scene.add(g);
    bugs.push(g);
  }
  const fishing = angling(scene, s, c, bank, fish, man);
  return () => {
    let { x, z } = s.p,
      t = s.t,
      wet = bank(x, z),
      dark = night();
    glow.visible = dark && weather !== "Rain" && wet > 0;
    if (glow.visible) {
      for (let i = 0; i < 36; i++) {
        dummy.position.set(
          x + 10 * sin(i * 13) + sin(t + i),
          2.85 + 0.5 * cos(t + i * 11),
          z + 10 * cos(i * 7) + cos(0.6 * t + i),
        );
        dummy.scale.setScalar(0.6 + 0.57 * sin(t * 3 + i));
        dummy.updateMatrix();
        glow.setMatrixAt(i, dummy.matrix);
      }
      glow.instanceMatrix.needsUpdate = true;
    }
    const [cx, cz, w, h] = [...layout.ponds, [river(z), z, 15, 30]].sort(
      (a, b) =>
        Math.hypot(a[0] - x, a[1] - z) -
        a[2] -
        Math.hypot(b[0] - x, b[1] - z) +
        b[2],
    )[0];
    for (const [i, o] of fish.entries()) {
      o.visible = wet < 12 && !(s.t < o.userData.away);
      if (!o.visible) continue;
      let a = t * 0.043 + Math.floor(i / 6) * 1.58 + i * 0.008;
      let X = cx + w * 0.78 * cos(a) + sin(i * 3.7 + t * 0.48),
        Z = cz + h * 0.78 * sin(a) + cos(i * 4 + t * 0.38);
      let r = Math.hypot(X - x, Z - z),
        f = Math.max(0, 3 - r) / (r + 0.01);
      X += (X - x) * f;
      Z += (Z - z) * f;
      o.visible = bank(X, Z) < -1.6;
      o.position.set(X, -0.21 - 0.1 * sin(i + t), Z);
      o.rotation.y =
        Math.atan2(-h * cos(a), -w * sin(a)) + 0.13 * sin(t * 11 + i);
    }
    fishing.tick();
    bugs.forEach((o, i) => {
      o.visible = !dark && weather !== "Rain" && Math.abs(wet) < 12;
      if (!o.visible) return;
      let a =
        Math.round(Math.atan2((z - cz) / h, (x - cx) / w) * 8) / 8 + i * 0.032;
      o.position.set(
        cx + 0.92 * w * cos(a) + sin(t + i),
        0.76 + 0.24 * cos(3 * t + i),
        cz + 0.92 * h * sin(a) + cos(t + i),
      );
      o.rotation.y = t + i;
      for (let wing of o.children.slice(1)) wing.rotation.x = sin(t * 57) * 0.5;
    });
  };
}
