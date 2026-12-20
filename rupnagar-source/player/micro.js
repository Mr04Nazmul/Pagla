import * as T from "three";
import { form, join } from "./waterfowl";
import { height, bank } from "../world";
import { weather } from "../sky";
import { pasture, farms } from "./habitat";
import layout from "../layout.json";
const { sin, cos, hypot, PI } = Math;
function bug(bee) {
  const insect = new T.Group();
  insect.add(
    join([
      form(
        [
          [-0.018, 0, 0, 0],
          [-0.008, 0, 0.006, 0.006],
          [0, 0, 0.004, 0.005],
          [0.006, 0, 0.005, 0.005],
          [0.012, 0, 0.003, 0.003],
          [0.015, 0, 0, 0],
        ],
        (t) => (bee && t < 0.53 && cos(t * 39) > 0 ? 0xf9ac21 : 0x26170c),
      ),
    ]),
  );
  for (let side of [-1, 1]) {
    const membrane = new T.Shape();
    membrane.moveTo(0, 0);
    membrane.bezierCurveTo(0.029, 0.045, 0.062, 0.03, 0.032, 0);
    membrane.bezierCurveTo(0.05, -0.031, 0.013, -0.052, 0, 0);
    const g = new T.ShapeGeometry(membrane, 9);
    g.rotateX(PI / 2);
    const wings = new T.Mesh(
      g,
      new T.MeshStandardMaterial({
        color: bee ? 0xc5dee2 : side > 0 ? 0xfaad25 : 0xffc140,
        side: T.DoubleSide,
        transparent: bee,
        opacity: bee ? 0.55 : 1,
      }),
    );
    wings.scale.set(side * (bee ? 0.52 : 1), 1, bee ? 0.55 : 1);
    insect.add(wings);
  }
  return insect;
}
function frog() {
  const body = [
    form(
      [
        [-0.075, 0, 0, 0],
        [-0.04, 0.019, 0.034, 0.021],
        [0, 0.028, 0.044, 0.028],
        [0.04, 0.034, 0.038, 0.018],
        [0.06, 0.032, 0, 0],
      ],
      (t, y) => (y < -0.28 ? 0xffdc9e : 0x686c31),
    ),
  ];
  for (let d of [-1, 1]) {
    body.push(
      form(
        [
          [-0.07, 0.004, 0, 0],
          [-0.042, 0.019, 0.019, 0.018],
          [0.012, 0.018, 0.014, 0.012],
          [0.024, 0.003, 0, 0],
        ],
        0x4c5926,
      ).translate(0.037 * d, 0, 0),
    );
    body.push(
      form(
        [
          [0.017, 0.034, 0, 0],
          [0.028, 0.049, 0.011, 0.014],
          [0.044, 0.044, 0, 0],
        ],
        0x977737,
      ).translate(0.026 * d, 0, 0),
    );
    body.push(
      form(
        [
          [0.028, 0.056, 0, 0],
          [0.034, 0.056, 0.006, 0.004],
          [0.04, 0.056, 0, 0],
        ],
        0x211612,
      ).translate(0.031 * d, 0, 0),
    );
  }
  return join(body);
}
export function micro(scene, s, night) {
  const monarch = bug(false),
    bee = bug(true),
    toad = frog(),
    insects = [],
    frogs = [];
  for (let j = 0; j < 15; j++) {
    let g = (j % 3 ? monarch : bee).clone();
    scene.add(g);
    insects.push(g);
  }
  const edges = [];
  for (let [x, z, w, d] of layout.ponds)
    for (let j = 0; j < 36; j++) {
      const u = x + w * cos(j * 2.4),
        v = z + d * sin(j * 2.4);
      if (bank(u, v) > 0.15 && bank(u, v) < 1.42) edges.push([u, v]);
    }
  for (let j = 0; j < 4; j++) {
    let g = toad.clone();
    scene.add(g);
    frogs.push(g);
  }
  let next = -1,
    site,
    near;
  return (dt) => {
    const { x, z } = s.p,
      t = s.t;
    if (t > next) {
      next = t + 1;
      site = [...pasture, ...farms, ...edges].find(
        ([u, v]) => hypot(x - u, z - v) < 12,
      );
      near = edges.filter(([u, v]) => hypot(x - u, z - v) < 10);
    }
    insects.forEach((g, i) => {
      g.visible = !!site && !night() && weather !== "Rain";
      if (!g.visible) return;
      const u = site[0] + 3 * sin(i * 4) + sin(t + i),
        v = site[1] + 3 * cos(i) + cos(t * 0.73 + i);
      g.position.set(u, height(u, v) + 0.58 + 0.26 * sin(t * 2 + i), v);
      g.rotation.y = t + i;
      g.children[1].rotation.z = 0.4 + sin(t * 31 + i) * 0.94;
      g.children[2].rotation.z = -g.children[1].rotation.z;
    });
    frogs.forEach((g, i) => {
      const pt = near?.[i];
      g.visible = !!pt;
      if (!pt) return;
      let phase = t % (weather === "Rain" ? 3 : 8),
        leap = Math.max(0, sin(Math.min(1, phase / 0.47) * PI));
      g.position.set(pt[0], height(...pt) + 0.012 + 0.18 * leap, pt[1]);
      g.rotation.y = i * 3;
    });
  };
}
