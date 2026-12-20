import * as T from "three";
import layout from "./layout.json";
import { plant } from "./nursery.js";
import {
  brick,
  lime,
  sheet,
  plank,
  earth,
  moss,
  packets,
  jar,
  cap,
  bottle,
  food,
  round,
  glass,
  rev,
  flat,
  iron,
} from "./market.js";
const { PI, sin, cos } = Math;
const panels = Array.from({ length: 22 }, (_, i) => {
  let map = new T.TextureLoader().load("./market/board" + i + ".jpg");
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.MeshStandardMaterial({ map, side: T.DoubleSide });
});
const copper = new T.MeshStandardMaterial({
  metalness: 0.44,
  roughness: 0.43,
  side: T.DoubleSide,
});
const shade = new T.MeshStandardMaterial({
  color: 0xfdf5d8,
  emissive: 0xffd18a,
  emissiveIntensity: 0.46,
});
const rug = new T.MeshStandardMaterial({ roughness: 1, color: 0x165c44 });
const ring = new T.TorusGeometry(0.33, 0.024, 9, 32);
const arch = new T.TorusGeometry(1.22, 0.136, 10, 40, PI);
const disk = new T.CircleGeometry(1, 40);
export function civic(
  { scene, put, rod, box, parent, grid, plain, flush, time, straw },
  kit,
) {
  const { board, rail, prop, tin } = kit;
  const column = (x, y, z, h, d = 0.13, c = 0xd3d0b7, m = lime) =>
    rail([x, y, z], [x, y + h, z], d, c, m);
  const start = (b, dx = 0, dz = 0, h = 0) => {
    const a = (b.rotation * PI) / 180;
    parent
      .makeRotationY(a)
      .setPosition(
        b.x + dx * cos(a) + dz * sin(a),
        2 + h,
        b.z + dz * cos(a) - dx * sin(a),
      );
  };
  const sign = (i, x, y, z, w) =>
    put(flat, panels[i], 0xffffff, x, y, z, w, w * 0.19, 1);
  function table(x, z, w, d, h = 0.83) {
    board(x, h, z, w, 0.085, d);
    for (let a of [-1, 1])
      for (let b of [-1, 1])
        board(
          x + a * (w / 2 - 0.075),
          h * 0.5,
          z + b * (d / 2 - 0.068),
          0.071,
          h,
          0.077,
        );
  }
  const pack = grid(8, 9, (u, v) => [
    u - 0.5,
    v - 0.5,
    0.19 * sin(PI * u) * sin(PI * v) + 0.014 * sin(u * 22 + v),
    u,
    v,
    1,
  ]);
  function bag(i, x, y, z, w, h) {
    for (let k of [-1, 1])
      put(pack, packets[i % 8], 0xffffff, x, y, z, w, h, w * k);
  }
  function drink(x, y, z, i) {
    put(bottle, glass, 0xb7e2ed, x, y, z, 1.43, 1.38, 1.43);
    put(
      food,
      plain,
      [0x7c4520, 0xe2ad3a, 0x819449][i % 3],
      x,
      y,
      z,
      0.68,
      1.75,
      0.68,
    );
    put(cap, plain, 0xc51a19, x, y + 0.38, z, 0.26, 0.5, 0.26);
  }
  const grain = rev([
    [0, 0],
    [0.32, 0],
    [0.37, 0.16],
    [0.34, 0.51],
    [0.31, 0.62],
    [0.28, 0.66],
    [0.26, 0.62],
    [0.24, 0.5],
  ]);
  function cycle(x, z) {
  if(['roadster','rickshaw','van'].includes(new URLSearchParams(location.search).get('transport')))return
    for (let d of [-0.59, 0.59]) {
      put(ring, plain, 0x26272a, x + d, 0.35, z, 1, 1, 1);
      for (let j = 0; j < 18; j++)
        rail(
          [x + d, 0.35, z],
          [x + d + 0.32 * cos(j * 0.349), 0.35 + 0.32 * sin(j * 0.349), z],
          0.008,
          0xc4bdab,
          iron,
        );
    }
    const a = [x - 0.59, 0.35, z],
      b = [x - 0.14, 0.42, z],
      c = [x - 0.23, 0.89, z],
      d = [x + 0.4, 0.78, z];
    for (let [u, v] of [
      [a, b],
      [a, c],
      [b, c],
      [b, d],
      [c, d],
      [
        [x + 0.59, 0.35, z],
        [x + 0.31, 1.1, z],
      ],
      [
        [x + 0.31, 1.1, z - 0.29],
        [x + 0.31, 1.1, z + 0.29],
      ],
    ])
      rail(u, v, 0.044, 0x2c5051, iron);
    board(x - 0.21, 0.93, z, 0.35, 0.07, 0.17);
  }
  function shop(b, i) {
    start(b);
    const floor = i % 3 === 0;
    box(moss, 0xdbd3bd, 0, 0.036, 0, 6.7, 0.32, 7.23);
    box(lime, 0xddc092, 0, 1.7, -3.32, 6.54, 3.11, 0.21);
    for (let s of [-1, 1]) {
      box(i % 2 ? brick : lime, 0xe1c397, 3.16 * s, 1.7, -0.33, 0.19, 3.11, 6);
      column(s * 2.94, 0, 3.5, 3.28, 0.18, 0x9b7250, plank);
      board(s * 2.92, 3.03, 1, 0.16, 0.16, 5.66);
      for (let j = 0; j < 9; j++)
        board(s * 3.16, 3.22 + j * 0.11, 0, 0.11, 0.119, 6 - j * 0.64);
    }
    if (floor) {
      box(lime, 0xbcb1a8, 0, 3.31, 0.18, 7, 0.28, 7.99);
      box(brick, 0xb48d6c, 0, 3.67, 4, 6.96, 0.46, 0.21);
    } else
      for (let a of [0, PI])
        put(
          tin,
          sheet,
          i % 4 ? 0xffe3cf : 0xafc2bd,
          0,
          4.21,
          0,
          1.04,
          1,
          1.23,
          0,
          a,
        );
    box(plank, 0x884d31, 0, 2.92, 3.97, 5.06, 1, 0.15);
    sign(i, 0, 2.92, 4.06, 4.93);
    for (let j = 0; j < 4; j++)
      board(0, 0.55 + 0.54 * j, -2.94, 5.93, 0.081, 0.57);
    for (let t of [-2.82, -0.97, 0.97, 2.82])
      board(t, 1.34, -2.91, 0.078, 2.42, 0.56);
    table(-0.91, 2.38, 3.94, 0.89, 1.07);
    prop("stool", -1.66, 0.195, 1.31, 0.49);
    if ([1,10,11].includes(i)){
      table(2.14,-.94,1.27,1.6)
      table(1.08,-.94,.39,1.44,.53)
      table(2.86,-.94,.3,1.4,.53)
    }
    if(i===9) prop("stool",.12,.2,-1.52,.66)
    if(!new URLSearchParams(location.search).has("play")){
      for(let k=0;k<4;k++)for(let j=0;j<14;j++){
       let x=j*.378-2.45,y=.598+.54*k
       if([8,1,10,11].includes(i))drink(x,y,-2.85,j)
       else bag(i+k+j,x,y+.216,-2.83,.314,.423)
      }
    }
    if (i % 4 === 1) prop("crate", 2.56, 0.19, 2.97, 0.48);
    parent.identity();
  }
  for (let [i, b] of layout.buildings
    .filter((b) => b.id.startsWith("shop-"))
    .entries())
    if (i) shop(b, i);
  flush();
  // All local origins are in metres on the finished site. +Z faces the gate.
  function fan(x, z, h) {
    column(x, h - 0.52, z, 0.52, 0.037, 0x38291b, iron);
    put(round, iron, 0x765a3b, x, h - 0.5, z, 0.154, 0.085, 0.154);
    for (let k = 0; k < 3; k++) {
      let a = (k * PI * 2) / 3 + 0.3;
      box(
        iron,
        0xa29273,
        x + 0.41 * sin(a),
        h - 0.54,
        z + 0.41 * cos(a),
        0.145,
        0.024,
        0.69,
        0,
        a,
        0.07,
      );
    }
    box(shade, 0xffffff, x, h - 0.036, z + 1.23, 1.24, 0.064, 0.13);
  }
  function facade(cx, z, door, paint, top = 3.6) {
    // 6 m bay, 1.2 m door and glazed or barred openings
    for (const side of [-1, 1]) {
      let x = cx + side * 1.8;
      for (let dx of [-0.98, 0.98])
        box(lime, paint, x + dx, top / 2, z, 0.44, top, 0.23);
      for (let y of [0.56, (top + 2.58) / 2])
        box(lime, paint, x, y, z, 1.54, y < 1 ? 1.12 : top - 2.58, 0.23);
      for (let y of [1.12, 2.58]) board(x, y, z, 1.72, 0.086, 0.31);
      for (let k = -4; k <= 4; k++)
        column(x + k * 0.17, 1.12, z, 1.46, 0.022, 0x224535, iron);
    }
    if (!door) box(lime, paint, cx, top / 2, z, 1.2, top, 0.23);
    else {
      box(lime, paint, cx, (top + 2.54) / 2, z, 1.2, top - 2.54, 0.23);
      for (let side of [-1, 1])
        board(cx + side * 0.59, 1.27, z, 0.082, 2.54, 0.27);
    }
  }
  function surround(b, w, d) {
    start(b);
    for (let s of [-1, 1]) {
      box(moss, 0xddd5b9, s * w, 0.5, 0, 0.24, 1.14, 2 * d);
      box(lime, 0xeeddc4, (s * (w + 2.4)) / 2, 0.52, d, w - 2.4, 1.18, 0.24);
      box(brick, 0xc5a287, s * 2.53, 1.41, d, 0.54, 2.89, 0.54);
      box(lime, 0xf8eedb, s * 2.53, 2.9, d, 0.71, 0.18, 0.71);
      for (let n = 5; n < w; n += 4)
        box(brick, 0xa57c61, s * n, 0.74, d, 0.38, 1.56, 0.39);
    }
    box(moss, 0xe4e0cc, 0, 0.5, -d, 2 * w, 1.14, 0.25);
  }
  function school(b, idx) {
    let high = idx === 18,
      education = idx <= 19,
      count = education ? (high ? 6 : 4) : 2,
      w = count * 6,
      d = education ? (high ? -26 : -16) : -3;
    let paint = high
      ? 0xf2b0a1
      : education
        ? 0xf3cd84
        : idx === 20
          ? 0xa7d2d3
          : 0xe9dec8;
    if (education) surround(b, b.width / 2 - 1, b.depth / 2 - 1);
    start(b, 0, d);
    box(brick, 0xb39472, 0, 0.09, 1, w + 0.7, 0.46, 8.7);
    for (let j = 0; j < 3; j++)
      box(moss, 0xdecbae, 0, 0.23 - j * 0.12, 5.55 + j * 0.36, 4.5, 0.2, 0.38);
    for (let floor = 0; floor < (high ? 2 : 1); floor++) {
      start(b, 0, d, 0.32 + 3.6 * floor);
      box(lime, 0xddd4ba, 0, 3.61, 1, w + 0.84, 0.23, 8.82);
      box(lime, paint, 0, 3.47, 5.22, w + 0.68, 0.51, 0.23);
      for (let k = 0; k <= count; k++) {
        let x = k * 6 - w / 2;
        box(lime, paint, x, 1.8, 0, 0.2, 3.6, 6.23);
        box(lime, 0xfce9cf, x, 1.8, 5.08, 0.32, 3.6, 0.34);
        box(
          lime,
          0xfce9cf,
          x + 3 * (k < count ? 0.5 : -0.5),
          1.8,
          5.08,
          0.22,
          3.6,
          0.26,
        );
      }
      if (floor) {
        box(lime, 0xdb7d62, 0, 0.56, 5.16, w, 0.97, 0.16);
        box(lime, 0xffdfb4, 0, 1.09, 5.16, w, 0.11, 0.26);
      }
      for (let k = 0; k < count; k++) {
        let x = -w / 2 + k * 6 + 3;
        facade(x, 3, true, paint);
        box(lime, paint, x, 1.8, -3, 6, 3.6, 0.23);
        fan(x, 0, 3.47);
        if (education && (floor || k > 0)) {
          box(plank, 0x503b29, x, 1.88, -2.82, 3.9, 1.64, 0.14);
          box(plain, 0x173b31, x, 1.88, -2.737, 3.71, 1.48, 0.032);
          board(x, 1.09, -2.66, 3.86, 0.052, 0.19);
          box(plain, 0xffffff, x + 0.16, 1.126, -2.64, 0.11, 0.02, 0.016);
          table(x - 0.92, -1.99, 1.55, 0.65);
          for (let j = 0; j < 3; j++)
            for (let s of [-1, 1]) {
              const X = x + s * 1.51,
                Z = -0.93 + 1.12 * j;
              table(X, Z, 1.78, 0.43, 0.75);
              table(X, Z + 0.46, 1.78, 0.31, 0.44);
              box(
                plain,
                j % 2 ? 0x326d7d : 0xb0462c,
                X + 0.33,
                0.823,
                Z,
                0.26,
                0.042,
                0.19,
                0,
                0.14,
              );
              box(plain, 0xeee6d7, X - 0.39, 0.81, Z, 0.21, 0.018, 0.28);
            }
        } else {
          table(x - 1.25, 0.55, 2.21, 0.86);
          prop("stool", x - 1.26, 0.04, -0.44, 0.51);
          if (idx === 20) {
            table(x + 1.9, -0.86, 1.2, 2.85, 0.61);
            box(plain, 0xf0f2e7, x + 1.9, 0.75, -0.86, 1.2, 0.2, 2.83);
          } else table(x + 1.67, 0.12, 1.71, 0.57, 0.45);
          for (let j = 0; j < 4; j++) {
            board(x, 0.55 + j * 0.54, -2.62, 4.44, 0.069, 0.52);
            for (let f = 0; f < 11; f++)
              if (idx === 20)
                drink(x - 1.98 + 0.38 * f, 0.59 + j * 0.54, -2.58, f);
              else
                board(
                  x - 1.99 + 0.15 * f,
                  0.78 + j * 0.54,
                  -2.56,
                  0.118,
                  0.36,
                  0.31,
                  [0x824a32, 0x376e58, 0xaa8057][f % 3],
                );
          }
          for (let s of [-1, 1])
            board(x + s * 2.1, 1.36, -2.63, 0.094, 2.2, 0.52);
        }
      }
    }
    start(b, 0, d);
    const cap = high ? 7.58 : 3.98;
    sign(idx, 0, cap + 0.21, 5.54, education ? 9.2 : 5.68);
    box(
      plank,
      0xffffff,
      0,
      cap + 0.21,
      5.46,
      education ? 9.34 : 5.83,
      education ? 1.88 : 1.16,
      0.13,
    );
    if (high) {
      // Outside stair along the east end, continuous rise to gallery.
      for (let j = 0; j < 22; j++) {
        let h = ((j + 1) * 3.6) / 22;
        box(
          moss,
          0xc2b394,
          w / 2 + 1.3,
          0.32 + h / 2,
          -2.9 + j * 0.29,
          1.88,
          h,
          0.3,
        );
      }
      box(moss, 0xc2b394, w / 2 + 1.09, 3.81, 4.35, 2.5, 0.22, 2.11);
      rail(
        [w / 2 + 2.16, 1.43, -3],
        [w / 2 + 2.16, 4.99, 3.38],
        0.073,
        0x999688,
        iron,
      );
      for (let j = 0; j < 22; j += 3)
        column(
          w / 2 + 2.16,
          0.32 + ((j + 1) * 3.6) / 22,
          -2.9 + j * 0.29,
          1,
          0.058,
          0x999688,
          iron,
        );
    }
    if (education) {
      column(-8, 0, 11, 7.5, 0.073, 0xb2b3a8, iron);
      put(flat, plain, 0x006a4e, -6.85, 6.71, 11, 2.3, 1.38, 1);
      put(disk, plain, 0xf42a41, -6.97, 6.71, 11.012, 0.46, 0.46, 1);
      let Z = high ? 44 : 29;
      for (let s of [-1, 1]) {
        let X = s * (w / 2 - 3);
        for (let j of [-1, 1])
          column(X, 0, Z + 3 * j, 2.45, 0.1, 0xffffff, plain);
        rail([X, 2.45, Z - 3], [X, 2.45, Z + 3], 0.1, 0xffffff, plain);
      }
    }
    start(b);
    for (let j = d + 6.6; j < b.depth / 2; j++)
      box(earth, 0xe1c597, 0, 0.039, j, 3, 0.09, 1.01);
    parent.identity();
  }
  function mosque(b) {
    surround(b, 20, 17.7);
    start(b);
    const ivory = 0xfff0d9,
      green = 0x106144;
    box(moss, 0xe4d9c0, 0, 0.19, 1.1, 18.84, 0.59, 15.3);
    for (let j = 0; j < 4; j++)
      box(
        lime,
        ivory,
        0,
        0.36 - 0.119 * j,
        8.9 + 0.345 * j,
        7 + j * 0.43,
        0.26,
        0.38,
      );
    for (let j = 0; j < 9; j++)
      box(earth, 0xf7e8c5, 0, 0.04, 10 + j, 4.3, 0.092, 1.02);
    start(b, 0, 0, 0.49);
    for (let i = -1; i <= 1; i++) facade(i * 6, 5.91, true, ivory, 4.84);
    for (let s of [-1, 1]) {
      box(lime, ivory, s * 5.08, 2.42, -6.22, 8, 4.84, 0.32);
      for (let z of [-4.64, -1.6, 1.44, 4.48]) {
        box(lime, ivory, 9 * s, 0.67, z, 0.26, 1.34, 3.04);
        box(lime, ivory, 9 * s, 4.11, z, 0.26, 1.46, 3.04);
        for (let k of [-1, 1])
          box(lime, ivory, 9 * s, 2.36, z + k * 1.25, 0.26, 2.04, 0.54);
        for (let k = -4; k <= 4; k++)
          column(9 * s, 1.34, z + k * 0.21, 2.04, 0.038, green, iron);
      }
      for (let z of [-3, 2.5]) {
        column(3.7 * s, 0, z, 4.78, 0.42, ivory);
        for (let y of [0.05, 0.32, 4.42])
          box(lime, ivory, 3.7 * s, y, z, 0.62, 0.26, 0.62);
      }
      for (let j = 0; j < 4; j++)
        board(s * 6.64, 0.16 + j * 0.29, 6.44, 2.56, 0.046, 0.61);
      for (let x of [5.42, 7.86]) board(s * x, 0.62, 6.44, 0.064, 1.22, 0.61);
    }
    box(lime, ivory, 0, 4.87, 1.04, 19, 0.33, 15.39);
    for (let i = -3; i <= 3; i++) {
      put(arch, plain, ivory, i * 2.59, 3.22, 8.22, 1, 1, 1);
      for (let s of [-1, 1]) {
        let x = i * 2.59 + s * 1.22;
        column(x, 0, 8.22, 4.76, 0.23, ivory);
        for (let y of [0.1, 3.11, 4.53])
          column(x, y, 8.22, 0.18, 0.34, green, plain);
      }
    }
    for (let j = 0; j < 3; j++)
      box(
        lime,
        j === 1 ? green : ivory,
        0,
        5.06 + j * 0.18,
        8.41,
        19,
        0.19,
        0.29,
      );
    sign(17, 0, 4.93, 8.73, 3.8);
    const dome = rev(
      [
        [0, 0],
        [2.32, 0],
        [2.32, 0.45],
        [2.52, 0.68],
        [2.4, 1.34],
        [2.06, 1.86],
        [1.48, 2.34],
        [0.52, 2.75],
        [0.07, 3.12],
        [0, 3.16],
      ],
      56,
    );
    put(dome, copper, green, 0, 5.02, -0.3, 1.33, 1.33, 1.33);
    column(0, 9, -0.3, 1.37, 0.102, 0xe2b544, iron);
    for (let s of [-1, 1]) {
      put(dome, copper, green, 6.55 * s, 5, 1, 0.58, 0.58, 0.58);
      column(s * 6.55, 6.76, 1, 0.81, 0.074, 0xdca23e, iron);
    }
    for (let j = 0; j < 4; j++) {
      const y = j * 4.2 - 0.48,
        X = 11.1;
      column(X, y, 6, 4.22, 2.04 - 0.26 * j, ivory);
      for (let k = 0; k < 10; k++) {
        let a = k * 0.6283,
          r = 0.937 - 0.124 * j;
        box(
          plain,
          green,
          X + r * sin(a),
          y + 2,
          6 + r * cos(a),
          0.178,
          2.55,
          0.155,
          0,
          a,
        );
      }
      column(X, y + 3.67, 6, 0.27, 2.84 - 0.24 * j, green, plain);
      column(X, y + 3.94, 6, 0.27, 2.69 - 0.24 * j, ivory);
    }
    put(dome, copper, green, 11.1, 16.29, 6, 0.39, 0.45, 0.39);
    column(11.1, 17.53, 6, 1.13, 0.088, 0xe4b54b, iron);
    // Qibla recess, pulpit and rows face local -Z.
    box(lime, 0xd7c3a3, 0, 2.42, -7.09, 2.44, 4.84, 0.21);
    for (let s of [-1, 1]) box(lime, ivory, 1.12 * s, 2.4, -6.6, 0.16, 4.8, 1);
    put(arch, plain, 0xe1b662, 0, 2.44, -5.99, 0.92, 0.92, 0.91);
    for (let s of [-1, 1])
      column(s * 1.1, 0, -5.98, 2.49, 0.21, 0xd7b27b, plain);
    for (let j = 0; j < 5; j++)
      board(2.16, 0.125 + j * 0.19, -4.17 - 0.34 * j, 1.04, 0.22, 0.36);
    for (let s of [-1, 1]) {
      column(2.16 + s * 0.5, 0, -4.03, 1, 0.071, 0xb19677, plank);
      column(2.16 + s * 0.5, 0, -5.68, 1.85, 0.071, 0xb19677, plank);
      rail([2.16 + s * 0.5, 0.98, -4.03], [2.16 + s * 0.5, 1.84, -5.68], 0.08);
    }
    for (let j = 0; j < 7; j++)
      for (let k = -9; k <= 9; k++) {
        const x = k * 0.88,
          z = -3.19 + j * 1.25;
        if (
          Math.abs(Math.abs(x) - 3.7) < 0.62 &&
          Math.min(Math.abs(z + 3), Math.abs(z - 2.5)) < 0.96
        )
          continue;
        box(rug, 0xffffff, x, 0.021, z, 0.87, 0.036, 1.23);
        for (let s of [-1, 1])
          box(plain, 0xd4ba78, x + s * 0.393, 0.041, z, 0.016, 0.006, 1.13);
        box(plain, 0xd4ba78, x, 0.041, z - 0.56, 0.79, 0.008, 0.03);
        put(
          arch,
          plain,
          0xccb480,
          x,
          0.043,
          z - 0.19,
          0.248,
          0.244,
          0.035,
          -PI / 2,
        );
      }
    for (let x of [-5.6, 0, 5.6]) for (let z of [-2.4, 2.05]) fan(x, z, 4.69);
    start(b, -14, 3);
    box(moss, 0xc6c5b5, 0, 0.14, 0, 3.9, 0.35, 7);
    box(lime, 0xe6d8c8, -1.55, 0.82, 0, 0.34, 1.4, 6.96);
    for (let k = -2; k <= 2; k++) {
      column(0.04, 0.28, k * 1.23, 0.41, 0.54, 0xdedbc9, lime);
      rail(
        [-1.4, 0.94, k * 1.23],
        [-1.04, 0.94, k * 1.23],
        0.077,
        0x989086,
        iron,
      );
      column(-1.04, 0.79, k * 1.23, 0.18, 0.063, 0x99928b, iron);
    }
    parent.identity();
  }
  mosque(layout.buildings[0]);
  flush();
  for (let i = 1; i <= 4; i++) {
    school(layout.buildings[i], 17 + i);
    flush();
  }
}
