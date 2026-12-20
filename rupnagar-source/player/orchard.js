import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { form, join } from "./waterfowl";
import trees from "../grove";
import { bank, height } from "../world";
import { weather } from "../sky";
const { sin, cos, PI, hypot } = Math;
// Back, breast, bill, approximate adult length and bill length.
const birds = [
  ["দোয়েল", 0x14202f, 0xf6f4e9, 0x222126, 0.21, 0.042],
  ["চড়ুই", 0x75412b, 0xbab6a3, 0x513520, 0.15, 0.024],
  ["শালিক", 0x302823, 0x866442, 0xf3af0c, 0.25, 0.041],
  ["মাছরাঙা", 0x127ba4, 0xe59135, 0xc84a1b, 0.24, 0.092],
  ["কবুতর", 0x52566b, 0x9a9dab, 0x4f3937, 0.32, 0.029],
  ["বুলবুলি", 0x332723, 0x9b7958, 0x201c17, 0.21, 0.033],
  ["টিয়া", 0x54952b, 0xa1cb40, 0xdb3026, 0.35, 0.026],
];
function songbird([name, dark, light, bill, length, l]) {
  const g = new T.Group();
  const body = [
    form(
      [
        [-0.115, 0.022, 0.001, 0.002],
        [-0.075, 0.027, 0.014, 0.008],
        [-0.046, 0.032, 0.022, 0.017],
        [0, 0.042, 0.034, 0.036],
        [0.035, 0.056, 0.03, 0.033],
        [0.05, 0.072, 0.018, 0.021],
        [0.056, 0.074, 0, 0],
      ],
      (t, h) => (h > -0.05 ? dark : light),
    ),
    form(
      [
        [0.012, 0.081, 0, 0],
        [0.029, 0.084, 0.023, 0.024],
        [0.045, 0.085, 0.025, 0.026],
        [0.062, 0.079, 0.018, 0.017],
        [0.067, 0.078, 0, 0],
      ],
      dark,
    ),
    form(
      [
        [0.056, 0.08, 0.009, 0.009],
        [0.067, 0.079, 0.008, 0.007],
        [0.061 + l, 0.075, 0.001, 0.001],
      ],
      bill,
    ),
  ];
  for (let d of [-1, 1]) {
    body.push(
      form(
        [
          [0, 0, 0, 0],
          [0.005, 0, 0.005, 0.005],
          [0.009, 0, 0, 0],
        ],
        0x0a0908,
      ).translate(0.024 * d, 0.088, 0.042),
    );
    body.push(
      form(
        [
          [-0.007, 0.001, 0.002, 0.001],
          [0, 0.009, 0.002, 0.01],
          [0.006, 0.014, 0.003, 0.014],
          [0.009, 0.024, 0, 0],
        ],
        0x7a512d,
      ).translate(0.012 * d, 0, 0),
    );
  }
  g.add(join(body));
  for (let d of [-1, 1]) {
    const feathers = [];
    for (let i = 0; i < 8; i++)
      feathers.push(
        form(
          [
            [-0.097 + 0.006 * i, 0, 0, 0],
            [-0.066 + 0.004 * i, 0, 0.007, 0.003],
            [-0.012, 0, 0.011, 0.005],
            [0.006, 0, 0, 0],
          ],
          i === 4 && name === "দোয়েল" ? light : dark,
        )
          .rotateY(-d * (i * 0.083 + 0.13))
          .translate(0.001 * d, 0, i * 0.004),
      );
    let wing = join(feathers);
    wing.position.set(d * 0.018, 0.059, 0.008);
    g.add(wing);
  }
  g.scale.setScalar(length / (0.176 + l));
  g.name = name;
  return g;
}
function nest() {
  const g = new T.Group(),
    twigs = [];
  for (let k = 0; k < 21; k++) {
    const ring = [];
    for (let j = 0; j < 23; j++) {
      let a = (2 * PI * j) / 23,
        r = 0.053 + 0.002 * k + 0.008 * cos(j * 3 + k);
      ring.push(
        new T.Vector3(
          r * sin(a),
          0.0027 * k + 0.007 * sin(a * 4 + k),
          r * cos(a),
        ),
      );
    }
    twigs.push(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(ring, true),
        36,
        0.0038,
        4,
        true,
      ),
    );
  }
  g.add(
    new T.Mesh(
      mergeGeometries(twigs),
      new T.MeshStandardMaterial({ color: 0x775036 }),
    ),
  );
  for (let i = 0; i < 3; i++) {
    const e = new T.Mesh(
      new T.SphereGeometry(0.014, 14, 10),
      new T.MeshStandardMaterial({ color: 0xd5dacf }),
    );
    e.scale.y = 1.39;
    e.position.set((i - 1) * 0.03, 0.045, 0.017 * sin(i * 4));
    g.add(e);
  }
  const chick = songbird(birds[1]);
  chick.scale.setScalar(0.33);
  chick.position.set(0, 0.04, -0.036);
  g.add(chick);
  return g;
}
export function orchard(scene, s, night) {
  const sites = trees
    .filter((t) => t.height > 6 && t.radius > 3 && bank(t.x, t.z) > 4)
    .filter((t, i) => i % 7 === 0);
  const pool = birds.map((row, i) => {
    const bird = songbird(row),
      branch = new T.Group();
    const stick = new T.Mesh(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(
          [
            [0, 0, 0],
            [0.56, 0.19, 0.07],
            [0.78, 0.26, 0],
            [1.07, 0.27, 0.11],
          ].map((p) => new T.Vector3(...p)),
        ),
        18,
        0.023,
        8,
      ),
      new T.MeshStandardMaterial({ color: 0x67432a }),
    );
    branch.add(stick);
    if (i % 3 === 1) {
      const n = nest();
      n.position.set(0.78, 0.27, 0);
      branch.add(n);
    }
    scene.add(bird, branch);
    bird.visible = branch.visible = false;
    return { bird, branch, i, phase: 0 };
  });
  let next = 0;
  return (dt) => {
    if (s.t >= next) {
      next = s.t + 1.4;
      const used = new Set();
      for (let b of pool) {
        const t = sites.find(
          (t) =>
            !used.has(t) &&
            hypot(t.x - s.p.x, t.z - s.p.z) < 24 &&
            (b.i !== 3 || bank(t.x, t.z) < 14),
        );
        b.site = t;
        b.branch.visible = b.bird.visible = !!t;
        if (t) {
          used.add(t);
          b.branch.position.set(t.x, height(t.x, t.z) + 2.04 + 0.23 * b.i, t.z);
        }
      }
    }
    for (let b of pool) {
      if (!b.site) continue;
      const { bird, branch, i } = b;
      const d = hypot(branch.position.x - s.p.x, branch.position.z - s.p.z);
      if (
        b.phase <= 0 &&
        (d < 2.6 ||
          (!night() && weather !== "Rain" && sin(0.36 * s.t + i) > 0.987))
      )
        b.phase = 0.001;
      const t = b.phase,
        a = t * PI * 2,
        f = Math.sin(t * PI);
      bird.position
        .copy(branch.position)
        .add(
          new T.Vector3(
            0.975 + 4 * sin(a),
            0.29 + 3.2 * f,
            0.071 + 4 * (1 - cos(a)),
          ),
        );
      bird.rotation.y = t ? PI / 2 - a : 0.61 * sin(s.t + i);
      for (let k of [1, 2]) {
        const side = k === 1 ? -1 : 1;
        bird.children[k].rotation.set(
          0,
          -side * 1.06 * f,
          side * (t ? sin(42 * s.t) * 0.74 : -0.97),
        );
      }
      if (t) b.phase = t + dt * 0.15 >= 1 ? 0 : t + dt * 0.15;
    }
  };
}
