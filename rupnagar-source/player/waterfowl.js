import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { duckPonds } from "./habitat";
import { bank } from "../world";
import { weather } from "../sky";
const { sin, cos, atan2, PI, hypot } = Math;
// Sections run along the bird's axis. Each is [forward, elevation, width radius, vertical radius].
export function form(sections, paint) {
  const path = new T.CatmullRomCurve3(
    sections.map(([z, y, w]) => new T.Vector3(z, y, w)),
    false,
    "catmullrom",
  );
  const r = new T.CatmullRomCurve3(
    sections.map(([z, y, w, h], i) => new T.Vector3(i, h, 0)),
    false,
    "catmullrom",
  );
  const p = [],
    idx = [],
    colors = [];
  for (let j = 0; j <= 24; j++) {
    const t = j / 24,
      { x: z, y, z: w } = path.getPoint(t),
      h = r.getPoint(t).y;
    for (let i = 0; i < 24; i++) {
      let a = (i * PI) / 12,
        k = p.length / 3;
      p.push(w * cos(a), y + h * sin(a), z);
      const c = new T.Color(
        typeof paint === "function" ? paint(t, sin(a), cos(a)) : paint,
      );
      c.multiplyScalar(0.89 + 0.11 * sin(a) + 0.046 * cos(7 * a + j));
      colors.push(c.r, c.g, c.b);
      if (j) {
        let q = i === 23 ? k - 23 : k + 1;
        idx.push(k - 24, q - 24, k, q - 24, q, k);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}
const mat = new T.MeshStandardMaterial({
  vertexColors: true,
  side: T.DoubleSide,
  roughness: 0.69,
});
export function join(parts) {
  let m = new T.Mesh(mergeGeometries(parts), mat);
  m.castShadow = m.receiveShadow = true;
  return m;
}
export function duck(young) {
  const cream = young ? 0xeac66b : 0xeee9d4,
    brown = young ? 0x704225 : 0x806046;
  const g = new T.Group();
  const body = [
    form(
      [
        [-0.298, 0.092, 0.002, 0.003],
        [-0.215, 0.072, 0.055, 0.035],
        [-0.095, 0.046, 0.113, 0.084],
        [0.041, 0.044, 0.128, 0.109],
        [0.163, 0.055, 0.101, 0.104],
        [0.214, 0.1, 0.049, 0.061],
        [0.223, 0.11, 0.002, 0.001],
      ],
      (t, h) => (h > 0.42 && t < 0.56 ? brown : cream),
    ),
  ];
  for (let side of [-1, 1]) {
    body.push(
      form(
        [
          [-0.241, 0.084, 0.001, 0.001],
          [-0.134, 0.076, 0.039, 0.041],
          [-0.034, 0.071, 0.056, 0.066],
          [0.091, 0.068, 0.046, 0.06],
          [0.119, 0.063, 0.001, 0.001],
        ],
        (t, h) =>
          t < 0.16
            ? 0x22221c
            : t < 0.31 && h < 0.11
              ? 0x275960
              : h < -0.6
                ? cream
                : brown,
      ).translate(side * 0.077, 0, 0),
    );
  }
  g.add(join(body));
  const head = [
    form(
      [
        [-0.057, 0.124, 0.001, 0.001],
        [-0.037, 0.092, 0.043, 0.092],
        [0, 0.085, 0.055, 0.114],
        [0.039, 0.15, 0.051, 0.063],
        [0.078, 0.145, 0.003, 0.005],
      ],
      (t, h) =>
        young
          ? cream
          : t < 0.75 && h > 0.04
            ? 0x215041
            : h > -0.14
              ? brown
              : cream,
    ),
    form(
      [
        [0.036, 0.139, 0.001, 0.001],
        [0.068, 0.134, 0.028, 0.016],
        [0.115, 0.125, 0.031, 0.011],
        [0.142, 0.122, 0.024, 0.008],
        [0.151, 0.124, 0.001, 0.001],
      ],
      0xeb982b,
    ),
  ];
  for (let side of [-1, 1])
    head.push(
      form(
        [
          [0, 0, 0, 0],
          [0.009, 0, 0.008, 0.008],
          [0.018, 0, 0, 0],
        ],
        0x171310,
      ).translate(0.05 * side, 0.158, 0.019),
    );
  const neck = join(head);
  neck.position.set(0, 0.105, 0.154);
  g.add(neck);
  const wake = new T.Mesh(
    new T.RingGeometry(0.96, 1, 48),
    new T.MeshBasicMaterial({
      color: 0xc0e4de,
      transparent: true,
      opacity: 0.37,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  );
  wake.rotation.x = -PI / 2;
  wake.position.set(0, 0.034, -0.16);
  g.add(wake);
  g.scale.setScalar(young ? 0.43 : 1);
  return g;
}
export function swimming(scene, s, night) {
  const young = duck(true),
    adult = duck(false),
    groups = [];
  for (const [x, z, w, d] of duckPonds) {
    for (let i = 0; i < 6; i++) {
      const mesh = (i < 2 ? adult : young).clone();
      scene.add(mesh);
      groups.push({ mesh, x, z, w, d, i, phase: 0 });
    }
  }
  return (dt) => {
    for (const b of groups) {
      const { mesh, x, z, w, d, i } = b;
      mesh.visible = hypot(s.p.x - x, s.p.z - z) < Math.max(w, d) + 38;
      if (!mesh.visible) continue;
      const slow = night() || weather === "Rain";
      const shy = mesh.position.distanceTo(s.p) < 5;
      b.phase += dt * (shy ? 0.068 : slow ? 0.003 : 0.019);
      const a = b.phase - 0.056 * i,
        r = 0.766 + 0.03 * cos(i * 4) + 0.018 * sin(a * 5 + i);
      let u = x + r * w * sin(a),
        v = z + r * d * cos(a);
      if (bank(u, v) > -1) continue;
      mesh.position.set(u, 0.02 + 0.006 * sin(s.t * 2 + i), v);
      mesh.rotation.y = atan2(w * cos(a), -d * sin(a));
      mesh.children[1].rotation.x = slow
        ? 0.75
        : 0.09 * sin(3 * s.t + i) +
          1.35 * Math.max(0, cos(s.t * 0.74 + i)) ** 18;
      mesh.children[1].rotation.y = slow ? 2.2 : 0.23 * sin(s.t + i);
      const t = (s.t * 0.73 + i * 0.27) % 1;
      mesh.children[2].scale.set(0.17 + 0.18 * t, 0.31 + 0.22 * t, 1);
      mesh.children[2].material.opacity = 0.24;
    }
  };
}
