import * as T from "three";
import layout from "./layout.json";
import { brick, lime, sheet, plank, earth, packets, moss } from "./market.js";
import { plant } from "./nursery.js";
const { sin, cos, PI } = Math,
  V = T.Vector3;
const linenNormal = new T.TextureLoader().load("./market/nor_gl.jpg");
const weave = [1, 2].map((i) => {
  let map = new T.TextureLoader().load("./market/col_" + i + ".jpg");
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.MeshStandardMaterial({
    map,
    normalMap: linenNormal,
    side: T.DoubleSide,
    roughness: 0.96,
  });
});

const doors = [];
export const registry = [];
export const interiors = [];
export function makeKit({
  scene,
  put,
  rod,
  box,
  parent,
  grid,
  plain,
  flush,
  time,
  straw,
  bamboo,
  clay,
}) {
  let r = T.MathUtils.seededRandom;
  r(923);
  const storey = new T.Group();
  const rail = (a, b, w = 0.08, c = 0xab8660, m = plank) =>
      rod(new V(...a), new V(...b), w, c, m),
    prop = (id, x, y, z, h) => plant(put, time, id, x, y, z, h, r() * 6.28),
    board = (x, y, z, w, h, d, c = 0xc4a482) => box(plank, c, x, y, z, w, h, d);
  const tin = grid(148, 8, (u, v) => [
    (u - 0.5) * 7,
    cos(u * PI * 112) * 0.032 - v * 1.18,
    3.34 * v,
    u * 1.6,
    v,
    1,
  ]);
  const bottle = new T.LatheGeometry(
    [
      [0, 0],
      [0.057, 0],
      [0.06, 0.017],
      [0.06, 0.18],
      [0.027, 0.22],
      [0.024, 0.28],
      [0, 0.28],
    ].map((p) => new T.Vector2(...p)),
    12,
  );
  const drape = grid(48, 16, (u, v) => [
    u - 0.58 - v * 0.16,
    -v + 0.013 * sin(u * 19) * v,
    sin(u * 27 + v * 0.64) * (0.68 + 0.21 * v),
    u,
    v,
    0.8 + 0.19 * cos(u * 27),
  ]);
  const pillow = grid(24, 16, (u, v) => [
    u - 0.5,
    0.18 + 0.79 * Math.pow(sin(PI * u) * sin(PI * v), 0.36),
    v - 0.5,
    u,
    v,
    1,
  ]);

  // Build a distinct moving leaf about the edge pin, in building-local coordinates.
  function leaf(b, pivot, w, h, angle, name, side = 1) {
    const hinge = new T.Group();
    hinge.name = b.id + "." + name;
    hinge.userData = {
      persistentID: hinge.name,
      axis: "y",
      collision: { size: [w, h, 0.058], center: [(side * w) / 2, h / 2, 0] },
      closed: 0,
      angle,
    };
    hinge.position.set(...pivot);
    hinge.rotation.y = angle;
    let mat = plank.clone();
    mat.color.set(name === "entry" ? 0x884632 : 0x476d69);
    let board = new T.Mesh(new T.BoxGeometry(w, h, 0.058), mat);
    board.position.set((side * w) / 2, h / 2, 0);
    board.castShadow = board.receiveShadow = true;
    hinge.add(board);
    const brass = new T.MeshStandardMaterial({
      color: 0xb09869,
      metalness: 0.66,
      roughness: 0.35,
    });
    for (let y of [0.17, h - 0.17]) {
      const pin = new T.Mesh(
        new T.CylinderGeometry(0.021, 0.021, 0.13, 10),
        brass,
      );
      pin.position.y = y;
      hinge.add(pin);
    }
    let handle = new T.Mesh(new T.TorusGeometry(0.052, 0.011, 8, 20), brass);
    handle.position.set((w - 0.097) * side, h * 0.45, 0.04);
    hinge.add(handle);
    let frame = new T.Group();
    frame.position.set(b.x, 2, b.z);
    frame.rotation.y = (b.rotation * PI) / 180;
    frame.add(hinge);
    scene.add(frame);
    doors.push(frame);
    registry.push({ ...hinge.userData, pivot, building: b.id });
  }
  function room(b) {
    let { x, z, rotation } = b,
      rot = (rotation * PI) / 180;
    parent.makeRotationY(rot).setPosition(x, 2, z);
    for (let i = 0; i < 2; i++)
      put(
        pillow,
        weave[1],
        0xfff3dc,
        -2.11 + i * 0.87,
        0.975,
        -2.1,
        0.76,
        0.16,
        0.49,
        0,
        0.11 - i * 0.23,
      );
    for (let i = 0; i < 15; i++)
      board(-2.51 + i * 0.12, 1.05, -2.53, 0.07, 0.79, 0.062);
    board(-1.68, 1.46, -2.53, 1.93, 0.11, 0.12);

    prop("basket", 0.07, 0.27, -2.23, 0.38);
    prop("bucket", 1.23, 0.27, -2.26, 0.41);
    box(weave[1], 0xeac995, 0.47, 0.284, -0.33, 1.73, 0.023, 2.75);
    board(-1.68, 0.69, -0.96, 1.87, 0.2, 3.12);
    box(weave[0], 0xfff4df, -1.68, 0.87, -0.96, 1.8, 0.19, 3);
    for (let a of [-2.4, -0.94])
      for (let b of [-2.36, 0.44]) board(a, 0.45, b, 0.12, 0.5, 0.12);

    parent.identity();
  }
  function house(b, style) {
    let { x, z, rotation } = b,
      rot = (rotation * PI) / 180;
    const wallmat = [lime, brick, clay, bamboo, lime, lime][style];
    const tint = [0x8abdb2, 0xf2c092, 0xf1c993, 0xe0c9a1, 0xf4e9d1, 0x9fb2be][
      style
    ];
    let concrete = style === 4,
      id = style === 1 ? 1 : 0,
      home = true;
    parent.makeRotationY(rot).setPosition(x, 2, z);
    box(brick, 0xc9a888, 0, 0.04, 0.55, 6.38, 0.44, 7.22);
    box(lime, 0xbbad98, 0, 0.21, 0.55, 6.46, 0.12, 7.3);
    for (let s of [-1, 1]) {
      box(wallmat, tint, 3 * s, 1.7, 0, 0.2, 2.9, 5.94);
      rail([s * 2.8, 0.2, 3.96], [s * 2.83, 3.14, 3.96], 0.15);
      board(s * 2.8, 2.93, 2.1, 0.14, 0.16, 4);
    }
    if (home) {
      for (let s of [-1, 1]) {
        box(
          wallmat,
          style === 0 ? 0xffe6ce : tint,
          1.95 * s,
          1.7,
          -2.92,
          2.1,
          2.9,
          0.18,
        );
        board(0.9 * s, 1.84, -2.83, 0.116, 1.33, 0.23);
        for (let k = 0; k < 5; k++)
          rail(
            [s * (0.08 + 0.17 * k), 1.23, -2.89],
            [s * (0.08 + 0.17 * k), 2.44, -2.89],
            0.024,
            0x433d2c,
            plain,
          );
        put(
          drape,
          weave[1],
          0xe8edcd,
          0.85 * s,
          2.56,
          -2.55,
          s * 0.73,
          1.53,
          0.11,
        );
      }
      box(
        wallmat,
        style === 0 ? 0xffe6ce : tint,
        0,
        0.74,
        -2.92,
        1.8,
        0.98,
        0.18,
      );
      box(
        wallmat,
        style === 0 ? 0xffe6ce : tint,
        0,
        2.8,
        -2.92,
        1.8,
        0.7,
        0.18,
      );
      for (let y of [1.23, 2.46]) board(0, y, -2.86, 1.98, 0.104, 0.34);
      rail([-1.42, 2.57, -2.56], [1.42, 2.57, -2.56], 0.051);
    }
    if (concrete) {
      box(lime, 0xe7ddcb, 0, 3.23, 0.62, 6.58, 0.26, 7.64);
      box(brick, 0xf3c590, 0, 3.51, 4.28, 6.56, 0.38, 0.17);
    } else {
      for (let s of [-1, 1])
        put(
          tin,
          style === 3 ? straw : sheet,
          id === 1 ? 0xc69777 : 0xf8ede1,
          0,
          4.32,
          0,
          1,
          1,
          1,
          0,
          s < 0 ? PI : 0,
        );
      put(tin, sheet, 0xd2bdae, 0, 3.52, 2.5, 1, 0.64, 0.62);
      for (let i = 0; i < 12; i++)
        for (let side of [-1, 1])
          board(
            3.01 * side,
            3.14 + i * 0.096,
            0,
            0.14,
            0.11,
            6.45 - i * 0.535,
            0x75573d,
          );
      for (let j = -3; j <= 3; j++) board(j, 3.09, 0, 0.115, 0.12, 6.45);
      box(plank, 0x947a55, 0, 3.19, 0, 6.14, 0.08, 5.95);
    }
    board(0, 2.82, 3.95, 6.7, 0.18, 0.13);
    box(lime, 0xaa9381, 0, 0.1, 4.37, 3, 0.25, 0.5);
    if (home) {
      for (let s of [-1, 1]) {
        for (let [y, h] of [
          [0.79, 1.06],
          [2.72, 0.85],
        ])
          box(wallmat, tint, s * 1.8, y, 2.88, 2.5, h, 0.2);
        for (let k of [0.64, 2.66])
          box(wallmat, tint, s * k, 1.8, 2.88, k < 1 ? 0.22 : 0.69, 1, 0.2);
        for (let k = 0; k < 10; k++)
          rail(
            [s * (0.78 + k * 0.16), 1.27, 2.91],
            [s * (0.78 + k * 0.16), 2.32, 2.91],
            0.032,
            0x36332f,
            plain,
          );
        board(s * 1.56, 1.28, 2.94, 1.93, 0.1, 0.32);
        board(s * 0.54, 1.53, 2.91, 0.1, 2.58, 0.22);
      }
      board(0, 2.91, 2.9, 1.2, 0.5, 0.2);
    }
    for (let i = 0; i < 3; i++)
      box(earth, 0xe9c59d, 0, 0.014, 4.88 + i * 1.5, 1.83, 0.115, 1.51);
    parent.identity();
    leaf(b, [-0.48, 0.275, 3.025], 0.96, 2.36, PI * 0.5, "entry");
    for (let side of [-1, 1]) {
      leaf(
        b,
        [side * 0.76, 1.36, 3.023],
        0.72,
        0.88,
        -side * 1.29,
        "veranda-" + side,
        side,
      );
      leaf(
        b,
        [side * 2.28, 1.36, 3.023],
        0.72,
        0.88,
        side * 1.29,
        "veranda-outer-" + side,
        -side,
      );
      leaf(
        b,
        [side * 0.885, 1.29, -3.025],
        0.865,
        1.1,
        -side * 2.84,
        "rear-" + side,
        -side,
      );
    }
  }
  return { house, room, tin, bottle, board, prop, rail };
}
export function updateKit(cam, kit, scene, flush) {
  for (let d of doors)
    d.visible = d.position.distanceToSquared(cam.position) < 90 ** 2;
  for (let b of layout.buildings) {
    if (b.type !== "home") continue;
    const d = Math.hypot(
      cam.position.x - b.x,
      cam.position.z - b.z,
      cam.position.y - 3,
    );
    if (d < 19 && !b.contents) {
      const start = scene.children.length;
      kit.room(b);
      flush();
      b.contents = scene.children.slice(start);
    }
    if (b.contents) {
      if (d > 36) {
        for (let o of b.contents) {
          scene.remove(o);
          o.dispose();
        }
        delete b.contents;
      } else for (let o of b.contents) o.visible = d < 22;
    }
  }
}
