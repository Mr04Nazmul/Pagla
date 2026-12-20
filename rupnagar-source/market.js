import { indirect } from "./lighting.js";
import * as T from "three";
const V = T.Vector3,
  { sin, cos, PI } = Math;
let seed = 9241;
const r = (a = 0, b = 1) =>
  a + (b - a) * ((seed = (seed * 16807) % 2147483647) / 2147483647);
const load = new T.TextureLoader(),
  hi = new T.TextureLoader(new T.LoadingManager());
let baked;
const maps = [];
function texture(name, color = false) {
  let t = load.load("./market/" + name + ".jpg");
  t.wrapS = t.wrapT = T.RepeatWrapping;
  if (color) t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
function pbr(name, amt) {
  let arm = texture(name + "arm"),
    base = texture(name + "c", true);
  let m = new T.MeshStandardMaterial({
    map: base,
    normalMap: texture(name + "n"),
    roughnessMap: arm,
    aoMap: arm,
    metalnessMap: arm,
    metalness: 1,
    displacementMap: texture(name + "h"),
    displacementScale: amt,
    displacementBias: -amt * 0.5,
    side: T.DoubleSide,
  });
  maps.push({ name, m, base, level: 0 });
  return m;
}
const brick = pbr("brick", 0.022),
  lime = pbr("lime", 0.012),
  sheet = pbr("sheet", 0.006),
  earth = pbr("earth", 0.033),
  plank = pbr("plank", 0.005),
  moss = pbr("moss", 0.03);
const packets = Array.from(
  { length: 8 },
  (_, i) =>
    new T.MeshStandardMaterial({
      map: texture("packet" + i, true),
      side: T.DoubleSide,
      roughness: 0.46,
    }),
);
const signs = ["sign", "tea", "school"].map(
  (n) => new T.MeshStandardMaterial({ map: texture(n, true), roughness: 0.71 }),
);
const glass = new T.MeshPhysicalMaterial({
  transparent: true,
  opacity: 0.31,
  roughness: 0.12,
  depthWrite: false,
  ior: 1.48,
  clearcoat: 1,
  reflectivity: 0.85,
});
const iron = new T.MeshStandardMaterial({ metalness: 0.68, roughness: 0.38 });
const paper = new T.MeshStandardMaterial({
  side: T.DoubleSide,
  roughness: 0.85,
});
export const lane = (z) =>
  z > 0 ? 0.04 * z : -0.006 * z * z + 1.4 * sin(z * 0.21);
let upgrading = false;
export function manageMarket(cam, q) {
  if (upgrading) return;
  let near = cam.position.distanceTo(new V(-24, 3, 89)) < 58;
  for (let rec of maps) {
    let { name, m, base } = rec;
    let level =
      near && q > 2
        ? q === 4 && ["brick", "sheet", "plank"].includes(name)
          ? 2
          : 1
        : 0;
    if (level === rec.level) continue;
    const replace = (t) => {
      if (m.map !== base) m.map.dispose();
      m.map = t;
      if (baked?.has(m)) baked.get(m).map = t;
      rec.level = level;
      upgrading = false;
    };
    if (!level) {
      replace(base);
      continue;
    }
    upgrading = true;
    hi.load(
      "./market/" + name + (level === 2 ? "max" : "hd") + ".jpg",
      (t) => {
        t.colorSpace = T.SRGBColorSpace;
        t.wrapS = t.wrapT = T.RepeatWrapping;
        t.anisotropy = 8;
        replace(t);
      },
      undefined,
      () => {
        rec.level = level;
        upgrading = false;
      },
    );
    break;
  }
}
const rev = (points, n = 28) =>
  new T.LatheGeometry(
    points.map((v) => new T.Vector2(...v)),
    n,
  );
const jar = rev([
  [0, 0],
  [0.094, 0],
  [0.109, 0.016],
  [0.11, 0.195],
  [0.103, 0.218],
  [0.082, 0.23],
  [0.082, 0.247],
  [0.09, 0.254],
  [0.09, 0.26],
]);
const cap = rev([
  [0, 0],
  [0.09, 0],
  [0.095, 0.006],
  [0.095, 0.022],
  [0.09, 0.026],
  [0, 0.026],
]);
const bottle = rev(
  [
    [0, 0],
    [0.045, 0],
    [0.05, 0.017],
    [0.05, 0.208],
    [0.045, 0.226],
    [0.023, 0.248],
    [0.018, 0.277],
    [0.02, 0.29],
    [0, 0.29],
  ],
  18,
);
const food = rev(
  [
    [0, 0],
    [0.084, 0],
    [0.099, 0.018],
    [0.099, 0.14],
    [0.08, 0.16],
    [0, 0.173],
  ],
  20,
);
const pot = rev([
  [0, 0],
  [0.15, 0],
  [0.23, 0.08],
  [0.246, 0.17],
  [0.21, 0.22],
  [0.129, 0.26],
  [0.14, 0.29],
  [0.167, 0.3],
  [0.17, 0.308],
  [0.131, 0.31],
  [0.112, 0.3],
  [0.1, 0.25],
]);
const round = new T.SphereGeometry(1, 9, 6),
  lid = new T.CylinderGeometry(1, 1, 1, 24),
  flat = new T.PlaneGeometry();
const longBox = new T.BoxGeometry(1, 1, 1, 16, 10, 3);
export function market({
  scene,
  plant,
  time,
  put,
  rod,
  box,
  parent,
  flush,
  shade,
  tree,
  fence,
  house,
  grid,
  clump,
  blade,
  wood,
  soil,
  dark,
  plain,
  poles,
  straw,
  bank,
  height,
}) {
  const shopStart = scene.children.length;
  const X = -24, Z = 89;
  const place = (x = 0, z = 0, y = 2, a = 0) =>
    parent.makeRotationY(a).setPosition(X + x, y, Z + z);
  const obj = (id, x, y, z, h, a = 0) => plant(put, time, id, x, y, z, h, a);
  const rail = (a, b, w, c = 0xaa905e, m = wood) =>
    rod(new V(...a), new V(...b), w, c, m);
  const wall = (m, c, ...args) => put(longBox, m, c, ...args);
  const mesh = (g, m, c = 0xffffff) => put(g, m, c, 0, 0, 0, 1, 1, 1);
  const peg = (x, y, z, l, w, c = 0x936138, m = wood) =>
    rail([x, y, z], [x, y + l, z], w, c, m);
  const packet = grid(18, 18, (u, v) => [
    u - 0.5,
    v - 0.5,
    0.21 * sin(u * PI) * sin(v * PI) + 0.012 * sin(42 * u + v * 7),
    u,
    v,
    1,
  ]);
  function pack(i, x, y, z, w, h, a) {
    for (let j of [1, -1])
      put(packet, packets[i % 8], 0xffffff, x, y, z, w, h, w * j, 0, a);
  }
  const sacks = rev([
    [0.02, 0],
    [0.16, 0.01],
    [0.2, 0.06],
    [0.213, 0.24],
    [0.18, 0.36],
    [0.195, 0.37],
    [0.19, 0.4],
    [0.16, 0.4],
    [0.146, 0.35],
    [0.14, 0.22],
  ]);
  const tin = (width, depth, top, fall, offset = 0) => {
    for (let sign of [-1, 1]) {
      for (let i = 0; i < width; i++) {
        let g = grid(48, 16, (u, v) => [
          i + u - width / 2,
          top -
            fall * v +
            0.022 * cos(u * PI * 18) +
            0.021 * sin(u * 6 + i + v * 5) +
            0.006 * sin(i * 7 + v * 20),
          offset + sign * (depth * v + 0.025 * sin(i * 9)),
          (i + u) / 3,
          1 - v,
          1,
        ]);
        mesh(
          g,
          sheet,
          [0xebe5da, 0xd7b29b, 0xaea79e, 0xe8e6df, 0xb76f47][
            Math.floor(r(0, 5))
          ],
        );
        rail(
          [i - width / 2, top - 0.075, offset],
          [i - width / 2, top - fall - 0.07, offset + sign * depth],
          0.105,
        );
      }
      for (let j = 1; j <= 4; j++)
        rail(
          [
            -width / 2,
            top - (fall * j) / 4 - 0.095,
            offset + (sign * depth * j) / 4,
          ],
          [
            width / 2,
            top - (fall * j) / 4 - 0.095,
            offset + (sign * depth * j) / 4,
          ],
          0.09,
        );
    }
    rail(
      [-width / 2, top + 0.035, offset],
      [width / 2, top + 0.035, offset],
      0.135,
      0x9b7456,
      sheet,
    );
  };
  const counter = (x, z, len) => {
    wall(plank, 0x8c7663, x, 0.61, z, len, 0.79, 0.57);
    wall(plank, 0xdec19c, x, 1.025, z, len + 0.08, 0.095, 0.66);
    for (let i = -1; i < 2; i++)
      box(
        wood,
        0xa0764d,
        x + i * (len / 2 - 0.04),
        0.64,
        z + 0.304,
        0.07,
        0.83,
        0.061,
      );
  };
  // Market floor and open-front shop
  place(0,0,2,0);
  wall(moss, 0xcabca5, 0, 0.014, 0.16, 5.92, 0.43, 5.32);
  for (let s of [-1, 1]) {
    wall(brick, 0xfff1dc, s * 2.72, 1.74, -0.26, 0.23, 3.16, 4.32);
    wall(lime, 0xffedcd, s * 2.31, 1.73, 1.85, 1, 3.12, 0.23);
    for (let x of [s * 2.71, s * 1.83]) {
      box(plank, 0x967653, x, 1.55, 2.39, 0.14, 2.97, 0.14);
      rail([x, 2.42, 2.39], [x - 0.48 * s, 2.92, 2.39], 0.089);
    }
  }
  wall(brick, 0xe8ba9b, 0, 1.71, -2.32, 5.5, 3.19, 0.24);
  box(wood, 0x765236, 0, 3.05, 0, 5.43, 0.11, 4.35);
  tin(7, 3.16, 4.05, 1.21);
  wall(plank, 0x986e44, 0, 2.65, 3.24, 4.03, 0.86, 0.103);
  put(flat, signs[0], 0xffffff, 0, 2.73, 3.31, 3.93, 0.54, 1);
  put(flat, signs[1], 0xffffff, 0, 2.31, 3.31, 3.93, 0.22, 1);
  for (let j = 0; j < 2; j++)
    wall(
      moss,
      0xa6957d,
      1.14,
      0.1 - j * 0.066,
      2.96 + j * 0.25,
      1.67,
      0.178,
      0.31,
    );
  for (let k = -1; k <= 1; k += 2) {
    for (let j = 0; j < 7; j++)
      box(plank, 0xbb976c, k * 2.27, 0.4 + j * 0.354, -0.13, 0.56, 0.054, 4.05);
    for (let j = -2; j <= 2; j++)
      box(plank, 0x866549, k * 1.98, 1.45, j * 0.94 - 0.14, 0.064, 2.42, 0.074);
  }
  for (let i = 0; i < 7; i++)
    box(plank, 0xa67f55, 0, 0.38 + i * 0.36, -1.948, 3.96, 0.066, 0.55);
  for (let i = -2; i <= 2; i++)
    box(plank, 0x80583c, i * 0.94, 1.49, -1.7, 0.081, 2.4, 0.11);
  counter(-0.81, 1.73, 2.26);
  flush();
  const detailsStart = scene.children.length;
  const colors = [0xa81e11, 0xe2a729, 0x1d6544, 0xb0a27e];
  function stock(x, y, z, i) {
    let k = r(0.69, 1.039);
    if (z > 1.8) k = r(0.82, 1.36);
    const kinds = [
      0x939036, 0xcc9c41, 0xbc6927, 0x693421, 0xf5dc84, 0xbab484, 0xa05739,
    ];
    const contents = kinds[Math.floor(r(0, kinds.length))];
    if (i % 3 === 0) {
      put(jar, glass, 0xc5eaf3, x, y, z, k, k, k);
      put(cap, plain, colors[i % 4], x, y + 0.243 * k, z, k, k, k);
      put(food, plain, contents, x, y, z, k, k, k);
      for (let b = 0; b < 16; b++) {
        let a = b * 2.4;
        put(
          round,
          plain,
          b % 2 ? 0xc39b5c : 0xce8c4b,
          x + 0.073 * k * sin(a),
          y + k * (0.154 + r(0, 0.034)),
          z + 0.073 * k * cos(a),
          0.018,
          0.013,
          0.02,
        );
      }
    } else if (i % 3 === 1) {
      for (let a of [-0.058, 0.058]) {
        put(bottle, plain, a > 0 ? 0x672d13 : 0x86831c, x + a, y, z, k, k, k);
        put(
          lid,
          plain,
          colors[i % 4],
          x + a,
          y + 0.286 * k,
          z + a * 0.1,
          0.021,
          0.034,
          0.021,
        );
        put(
          lid,
          packets[i % 8],
          0xffffff,
          x + a,
          y + 0.135 * k,
          z,
          0.052 * k,
          0.118,
          0.052 * k,
        );
      }
    } else pack(i, x, y + 0.145, z, 0.201, 0.27, r(-0.21, 0.21));
  }
  if(!new URLSearchParams(location.search).has("play"))for (let j = 0; j < 6; j++)
    for (let i = 0; i < 15; i++) {
      let type = Math.floor(r(0, 24));
      if (i % 5 === 2 && j < 3)
        obj("box", -1.79 + i * 0.252, 0.413 + j * 0.36, -1.86, 0.196);
      else if (type % 7 === 1)
        obj("carton", -1.79 + i * 0.252, 0.413 + j * 0.36, -1.845, 0.251);
      else if (type !== 3)
        stock(
          -1.79 + i * 0.252,
          0.413 + j * 0.36,
          -1.796 + r(-0.059, 0.03),
          type,
        );
      if (i % 4 !== 0)
        for (let s of [-1, 1])
          stock(
            s * 2.173,
            0.432 + j * 0.354,
            -1.91 + i * 0.249,
            Math.floor(r(0, 24)),
          );
    }
  obj("stool", .2,.23,-.32,.63);
  // Timber seat, trestles and braces
  for (let k of [-1, 1]) {
    box(plank, 0x997552, -0.91, 0.51, 3.61 + 0.092 * k, 2.36, 0.079, 0.18);
    for (let i of [-1, 1])
      box(
        wood,
        0x695440,
        -0.91 + 0.97 * i,
        0.24,
        3.61 + 0.125 * k,
        0.092,
        0.49,
        0.084,
        -k * 0.14,
      );
  }
  box(wood, 0x917350, -0.91, 0.2, 3.61, 2, 0.089, 0.071);
  flush();
  for (let o of scene.children.slice(detailsStart)) o.userData.detail = true;
  parent.identity();
  baked=indirect(scene,shopStart)
 const bulb=new T.PointLight(0xffd899,2.9,5.7,1.6)
 bulb.position.set(-23.8,4.8,89)
 scene.add(bulb)
}
export {brick, lime, sheet, plank, earth, packets, moss,jar,cap,bottle,food,round,glass,rev,flat,iron}
