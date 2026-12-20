import {clearance} from "./nature.js"
import {kit,worn,gamcha,yard,homestead} from './rural.js'
let cloth,packed
const wallBrick=worn(brick,2.35), plaster=worn(lime,2.8)
import * as T from "three";
import plan from "./parcels.json";
import { brick, lime, sheet, plank, iron, packets, bottle } from "./market.js";
const { sin, cos, PI } = Math,
  V = T.Vector3;
const white = 0xfff2d0,
  timber = 0xa16034,
  jade = 0x167771,
  ink = 0x233133,
  red = 0xb4442a;
const paint = [
  0x47a8a2, 0xf3c574, 0xe26943, 0xa1c779, 0x6797c4, 0xd68396, 0x3c736d,
];
const shops = [
  "মায়ের দোয়া চা ঘর",
  "রহিম স্টোর",
  "নদীর মাছ",
  "সবজি বাজার",
  "ফলের আড়ত",
  "চালের দোকান",
  "সেবা ফার্মেসি",
  "ভাত ঘর",
  "সেলুন",
  "দর্জি ঘর",
  "মোবাইল সেবা",
  "সাইকেল মেরামত",
  "কৃষি ভাণ্ডার",
  "ফুচকা ও চটপটি",
];
const civic = {
  madrasa: "নূরানী মাদ্রাসা",
  hall: "সমাজ কল্যাণ কেন্দ্র",
  eidgah: "ঈদগাহ মাঠ",
  graves: "কবরস্থান",
  bus: "বাস স্টপ",
  stand: "রিকশা স্ট্যান্ড",
  masjid: "পাড়া জামে মসজিদ",
};
const cube = new T.BoxGeometry(),
  tube = new T.CylinderGeometry(0.5, 0.5, 1, 10),
  ball = new T.SphereGeometry(0.5, 10, 7),
  ring = new T.TorusGeometry(0.43, 0.06, 6, 20),
  plane = new T.PlaneGeometry();
const tinBounds=new V(6.08,.044,2.74);
const up = new V(0, 1, 0),
  temp = new T.Object3D(),
  basis = new T.Matrix4(),
  frustum = new T.Frustum();
const lamps = [],
  lightPool = [];
const batches = new Map(),
  cells = [],
  signs = new Map();
let current, range, solid, plain, soil, clay, weave, dark, straw;
// Static plot ranges share one GPU buffer per material/shape. Compact only
// visible ranges, keeping transforms in world space for the physics index.
function put(
  g,
  m,
  c,
  x,
  y,
  z,
  w,
  h,
  d,
  rx = 0,
  ry = 0,
  rz = 0,
  collide = false,
) {
  temp.position.set(x, y, z);
  temp.scale.set(w, h, d);
  if (rx.isQuaternion) temp.quaternion.copy(rx);
  else temp.rotation.set(rx, ry, rz, "YXZ");
  temp.updateMatrix();
  const mat = temp.matrix.clone().premultiply(basis);
  if (collide) {
    const pos = new V(),
      size = new V(),
      q = new T.Quaternion();
    mat.decompose(pos, q, size);
    // The slim collision rails represent full visible bamboo and picket runs.
    const fence=m===plank&&((w===5.64&&d===.05)||(w===.055&&d===16))
    if(fence){size.y=w===5.64?1.25:1.19;pos.y=2+size.y/2}
    solid.push({ pos, size, q, type:fence?'fence': m === plank ? "wood" : "concrete" });
  }
  if (!g) return; // Collision-only legacy footprint for the Blender shell.
  const key = m.id + "-" + g.id;
  if (!batches.has(key)) batches.set(key, { m, g, n: 0 });
  const b = batches.get(key);
  b.n++;
  const groups = current.ranges[range];
  if (!groups.has(b)) groups.set(b, []);
  groups.get(b).push([mat, new T.Color(c)]);
}
const box = (m, c, ...args) => put(cube, m, c, ...args);
const block = (m, c, x, y, z, w, h, d) =>
  box(m, c, x, y, z, w, h, d, 0, 0, 0, true);
const post = (m, c, x, y, z, r, h) => put(tube, m, c, x, y, z, r, h, r);
function pole(a, b, r, c, m = plank) {
  const start = new V(...a),
    end = new V(...b),
    v = end.clone().sub(start);
  put(
    tube,
    m,
    c,
    ...start.lerp(end, 0.5),
    r,
    v.length(),
    r,
    new T.Quaternion().setFromUnitVectors(up, v.normalize()),
  );
}
function sign(label, x, y, z, w, h) {
  if (!signs.has(label)) {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 104;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = ["#08554e", "#1a4475", "#a42e1c", "#54356a"][
      signs.size % 4
    ];
    ctx.fillRect(0, 0, 512, 104);
    ctx.strokeStyle = "#ffc858";
    ctx.lineWidth = 4;
    ctx.strokeRect(5, 5, 502, 94);
    ctx.fillStyle = "#fff2c4";
    ctx.font = 'bold 56px "Noto Sans Bengali",sans-serif';
    ctx.textAlign = "center";
    ctx.fillText(label, 256, 72, 474);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    signs.set(label, new T.MeshStandardMaterial({ map, roughness: 0.74 }));
  }
  box(plank, timber, x, y, z, w, h, 0.09);
  put(plane, signs.get(label), 0xffffff, x, y, z + 0.052, w, h, 1);
}
function roof(x, z, y, w, d, c) {
  const rise = w * 0.17,
    span = Math.hypot(w / 2, rise);
  for (let k of [-1, 1]) {
    box(
      sheet,
      c,
      x + (k * w) / 4,
      y + rise / 2,
      z,
      span,
      0.105,
      d,
      0,
      0,
      -k * Math.atan(0.34),
    );
    box(plank, timber, x + (k * w) / 2, y - 0.08, z, 0.11, 0.16, d);
    box(
      plank,
      white,
      x + (k * w) / 4,
      y + rise / 2,
      z + d / 2,
      span,
      0.13,
      0.13,
      0,
      0,
      -k * Math.atan(0.34),
    );
  }
  box(iron, 0xb7afa2, x, y + rise + 0.06, z, 0.23, 0.12, d + 0.1);
  for (let i = -5; i <= 5; i++) {
    const h = rise * (1 - Math.abs(i) / 5.6);
    for (let k of [-1, 1])
      box(
        plank,
        timber,
        x + (w * i) / 12,
        y + h / 2,
        z + k * (d / 2 - 0.36),
        w / 12 + 0.01,
        h,
        0.1,
      );
  }
}
function bench(x, z, w) {
  block(plank, 0xb47a42, x, 0.54, z, w, 0.13, 0.47);
  for (const i of [-1, 1])
    box(plank, timber, x + i * (w / 2 - 0.16), 0.31, z, 0.12, 0.42, 0.38);
}
function pump(x, z) {
  block(lime, 0x999888, x, 0.13, z, 1.45, 0.18, 1.2);
  block(iron, jade, x, 0.83, z, 0.17, 1.25, 0.17);
  post(iron, 0x28564e, x, 1.35, z, 0.25, 0.3);
  pole([x, 1.43, z], [x + 0.59, 1.13, z], 0.05, ink, iron);
  pole([x, 1.17, z], [x, 1.11, z + 0.35], 0.1, jade, iron);
  post(iron, 0x91b6c1, x, 0.39, z + 0.39, 0.36, 0.33);
  post(plain, 0x394c50, x, 0.56, z + 0.39, 0.31, 0.01);
}
// Chaala roof with two trapezoids and triangular ends. Reuse the same
// textured mesh across plots. Ridge caps and timber fascia catch the sun.
function hipGeometry() {
  const positions = [],
    uv = [];
  const corners = [
    [-0.5, 0, 0.5],
    [0.5, 0, 0.5],
    [0.5, 0, -0.5],
    [-0.5, 0, -0.5],
  ];
  const ridge = [
    [-0.24, 1, 0],
    [0.24, 1, 0],
  ];
  for (let i = 0; i < 4; i++) {
    const a = corners[i],
      b = corners[(i + 1) % 4],
      r = ridge[i < 2 ? 1 : 0];
    positions.push(...a, ...b, ...r);
    uv.push(0, 0, 1, 0, i % 2 ? 0.5 : 0.74, 1);
    if (i % 2 === 0) {
      positions.push(...a, ...r, ...ridge[i ? 1 : 0]);
      uv.push(0, 0, 0.74, 1, 0.26, 1);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}
const hip = hipGeometry();
function chaala(w, d, z, tin, n) {
  const y = 3.15,
    h = 1.45 + 0.16 * (n % 5);
  put(hip, sheet, tin, 0, y, z, w, h, d);
  box(iron, 0xd4c09e, 0, y + h, z, w * 0.49, 0.1, 0.17);
  for (const a of [-1, 1]) {
    box(plank, timber, (a * w) / 2, y - 0.07, z, 0.11, 0.18, d);
    box(plank, white, 0, y - 0.065, z + (a * d) / 2, w, 0.15, 0.12);
    for (const b of [-1, 1])
      pole(
        [(a * w) / 2, y, z + (b * d) / 2],
        [a * 0.24 * w, y + h, z],
        0.095,
        0xb7b3a9,
        iron,
      );
  }
}
function veranda(w, f, y, color, n) {
  const old = range;
  range = 1;
  for (const side of [-1, 1]) {
    const x = side * (w / 2 - 0.23),
      front = f + 1.8;
    // Braced posts, turned bases, grille and slatted shutters.
    box(plank, white, x, y + 0.28, front, 0.21, 0.56, 0.21);
    pole([x, y + 2, front], [x - side * 0.68, y + 2.62, front], 0.093, color);
    const span = w / 2 - 1.69,
      mid = side * (1.69 + span / 2);
    box(plain, 0x192e30, mid, y + 1.56, f + 0.025, span * 0.74, 1.29, 0.049);
    for (let j = -2; j <= 2; j++)
      box(
        iron,
        0xaba58c,
        mid + j * span * 0.128,
        y + 1.56,
        f + 0.074,
        0.028,
        1.32,
        0.032,
      );
    for (let j = 0; j < 3; j++)
      box(
        plank,
        color,
        mid,
        y + 1 + j * 0.56,
        f + 0.09,
        span * 0.8,
        0.057,
        0.06,
      );
    if (n % 3 !== 1) {
      const len = Math.abs(x) - 1.04;
      for (let j = 0; j < 2; j++)
        box(
          plank,
          color,
          side * (1.04 + len / 2),
          y + 0.15 + j * 0.64,
          front,
          len,
          0.095,
          0.09,
        );
      for (let j = 0; j < 9; j++)
        put(kit.Baluster||cube,
          plank,
          j % 2 ? white : color,
          side * (1.04 + (j * len) / 9),
          y + 0.46,
          front,
          0.06,
          0.65,
          0.06,
        );
      block(plank, color, side * 1.04, y + 0.44, front, 0.1, 0.88, 0.11);
    }
  }
  box(plank, color, 0, y + 2.57, f + 2.27, w + 0.7, 0.15, 0.12);
  box(plank, white, 0, y + 2.48, f + 2.27, w + 0.7, 0.045, 0.125);
  range = old;
}
function house(s, i) {
  const n = s.variant,
    k = n % 6,
    side = n % 2 ? 1 : -1;
  const color = paint[n % paint.length],
    m = [sheet, clay, weave, wallBrick, plaster, plaster][k];
  const wall = [0xc3d3d6, 0xd59962, 0xe1bd87, 0xfbc699, 0xffe9b6, 0xa6dcc2][k];
  const w = 7.4 + (n % 13) * 0.13,
    z = -2.4,
    d = 6.2,
    f = z + d / 2;
  const shell=k===0&&homestead(w);
  function enclosure(mat,c,x,y,z,w,h,d){
    put(shell?null:cube,mat,c,x,y,z,w,h,d,0,0,0,true)
  }
  const tin = [0xb34d30, 0x69949f, 0xd29661, 0x61766b, 0xc4bba8][n % 5];
  block(lime, 0xab947e, 0, 0, z + 1, w + 0.52, 0.27, d + 2.44);
  block(lime, 0x9c8a78, 0, 0.023, 3.27, 2.54, 0.12, 0.54);
  box(packed, 0xd3cebd, 0, -0.015, 4.9, 10, 0.145, 5.6);
  const floors = k === 5 ? 2 : 1;
  for (let j = 0; j < floors; j++) {
    const y = 0.135 + j * 3.14;
    for (const a of [-1, 1]) {
      enclosure(m, wall, (a * w) / 2, y + 1.5, z, 0.16, 3, d);
      enclosure(m, wall, a * 1.19, y + 1.5, f, 1, 3, 0.16);
      const span = w / 2 - 1.69,
        mid = a * (1.69 + span / 2);
      enclosure(m, wall, mid, y + 0.44, f, span, 0.88, 0.16);
      enclosure(m, wall, mid, y + 2.62, f, span, 0.76, 0.16);
      box(plank, color, mid, y + 1.56, f - 0.11, span, 1.36, 0.07);
      box(plank, white, mid, y + 0.88, f + 0.04, span + 0.12, 0.1, 0.32);
      for (let b of [-1, 1]) {
        put(kit.Shutter||cube,
          plank,
          color,
          mid + b * span * 0.43,
          y + 1.56,
          f + 0.28,
          0.09,
          1.4,
          0.53,
          0,
          b * 0.31,
        );
        if (b === 1)
          block(
            plank,
            color,
            a * (w / 2 - 0.23),
            y + 1.337,
            f + 1.8,
            0.13,
            2.674,
            0.13,
          );
      }
    }
    veranda(w, f, y, color, n);
    enclosure(m, wall, 0, y + 1.5, z - d / 2, w, 3, 0.17);
    enclosure(m, wall, 0, y + 2.6, f, 1.4, 0.8, 0.17);
    block(plank, color, 0.65, y + 1.09, f - 0.58, 0.08, 2.18, 1.17);
    if(kit.Galvanized)put(kit.Galvanized,sheet,0xb4afa1,0,y+2.81,f+1.07,(w+.7)/6.08,1,2.45/2.74,.16)
    else box(sheet, tin, 0, y + 2.81, f + 1.07, w + 0.7, 0.11, 2.45, 0.16);
    if (j || floors === 2 || k === 4)
      block(lime, white, 0, y + 3.07, z + 0.91, w + 0.58, 0.14, d + 2.35);
    if (j) {
      block(plaster,0xead9b4,0,y+.45,f+1.98,w,.88,.15)
      box(plank,color,0,y+.92,f+1.98,w+.13,.08,.24)
      for(let h=-3;h<=3;h++)box(plaster,white,h*w/7,y+.45,f+2.065,.13,.89,.09)
    }
  }
  if(shell){
    put(shell.Cladding,sheet,[0xe6efec,0xbaccc6,0xb4cad1][Math.floor(n/6)%3],0,0,0,1,1,1)
    put(shell.Seam,sheet,tin,0,0,0,1,1,1)
    put(shell.Joinery,plank,0xe1ba8c,0,0,0,1,1,1)
  } else if (k < 4 && n % 5 < 3) chaala(w + 1.33, d + 1.18, z, tin, n);
  else if (k < 4) roof(0, z, 3.16, w + 0.84, d + 0.89, tin);
  else {
    post(plain, 0x28434a, -2, 3.14 * floors + 0.82, -3, 1.28, 1.37);
    for (let a of [-1, 1])
      box(lime, color, (a * w) / 2, 3.14 * floors + 0.34, z, 0.18, 0.48, d);
  }
  if (floors === 2) {
    // Side stairs climb from the back to the open veranda.
    for (let j = 0; j < 18; j++)
      block(
        lime,
        0xb0aca1,
        w / 2 + 0.9,
        0.125 + (j + 1) * 0.0872,
        -4.36 + j * 0.3,
        1.27,
        (j + 1) * 0.1744,
        0.3,
      );
    block(lime, white, w / 2 + 0.82, 3.18, 1.79, 1.56, 0.18, 1.84);
  }
  range = 1;
  if(kit.Kolshi)for(let j=0;j<2;j++)
    put(kit.Kolshi,plank,0xefaa78,-w/2+.67+j*.36,.136,2.12,1-j*.22,1-j*.22,1-j*.22)
  const bx = side * 2.04;
  block(plank, timber, bx, 0.39, -3.67, 1.83, 0.5, 2.42);
  box(plain, color, bx, 0.68, -3.67, 1.86, 0.12, 2.45);
  for (let j = 0; j < 2; j++)
    put(
      ball,
      plain,
      white,
      bx - 0.43 + j * 0.86,
      0.82,
      -4.46,
      0.83,
      0.23,
      0.54,
    );
  for (let j = 0; j < 13; j++)
    box(
      plain,
      j % 3 ? white : jade,
      bx,
      0.745,
      -3.82 + j * 0.11,
      1.87,
      0.014,
      0.026,
    );
  for (let a of [-1, 1])
    box(plank, timber, bx + a * 0.87, 0.67, -4.87, 0.1, 1.13, 0.11);
  box(plank, timber, bx, 0.98, -4.87, 1.81, 0.42, 0.11);
  box(plank, timber, bx, 2.12, -5.39, 1.68, 0.086, 0.28);
  for (let j = 0; j < 6; j++)
    box(
      plain,
      paint[j % 7],
      bx - 0.61 + j * 0.135,
      2.32,
      -5.38,
      0.129,
      0.31 + 0.052 * sin(j),
      0.19,
    );
  box(weave, 0xe3b471, 0, 0.15, -2, 1.83, 0.02, 2.4);
  for (let a of [-1, 1])
    box(plain, red, 0, 0.164, -2 + a * 1.08, 1.82, 0.01, 0.063);
  block(plank, 0x745234, -bx, 0.61, -4.93, 2, 0.95, 0.62);
  post(iron, ink, -bx, 1.23, -4.93, 0.52, 0.32);
  post(iron, 0xb6bcac, -bx, 1.4, -4.93, 0.59, 0.05);
  block(weave, white, -side * 1.5, 1.52, -3.46, 0.08, 2.8, 3.99);
  bench(-2.13, 1.56, 1.85);
  pump(-5.67, 3.65 + (n % 4) * 0.45);
  for (let a of [-1, 1]) {
    const x = a * 7.66;
    block(plank, timber, x, 0.71, 0, 0.055, 0.07, 16);
    for (let l = -8; l < 9; l += 2)
      post(plank, 0x918444, x, 0.68, l, 0.096, 1.45);
    for (let y of [0.35, 0.77, 1.15])
      pole([x, y, -8], [x, y, 8], 0.075, 0xb19457);
    block(plank, timber, a * 1.7, 0.71, 8.25, 0.15, 1.5, 0.16);
    block(plank, timber, a * 4.68, 0.51, 8.24, 5.64, 0.09, 0.05);
    for (let l = 0; l < 17; l++)
      box(
        plank,
        l % 3 ? 0xac9158 : 0xd1bc7e,
        a * (1.94 + l * 0.32),
        0.59,
        8.24,
        0.22,
        1.19 + 0.05 * (l % 4),
        0.055,
      );
  }
  for (let a of [2, 5.4]) post(plank, timber, a, 1, 4.44, 0.08, 2.1);
  pole([2, 1.93, 4.44], [5.4, 1.93, 4.44], 0.022, ink);
  for (let j = 0; j < 3; j++)
    put(cloth.g,cloth.m,[0xb89c88,0x536b70,0xc7b99e,0x974c3e][(j+n)%4],
        2.55+j*1.05,1.946,4.44,.83+.07*j,.73+.14*((n+j)%3),1)
  // Separate wash hut, with an opening toward the yard.
  const hx = -5.94;
  for (const a of [-1, 1])
    block(sheet, 0xa6b8ac, hx + a * 0.91, 1.14, -7.18, 0.08, 2.4, 2);
  block(sheet, 0xb5a888, hx, 1.14, -8.18, 1.9, 2.4, 0.08);
  box(sheet, tin, hx, 2.42, -7.18, 2.22, 0.1, 2.33, 0.13);
  box(plank, jade, hx + 0.64, 1, -6.19, 0.58, 2, 0.1);
  box(iron, 0x717477, 1.03, 1.88, f + 0.15, 0.28, 0.4, 0.17);
  range = 0;
}
function wheel(x, y, z, r) {
  put(ring, plain, ink, x, y, z, r, r, r);
  for (let j = 0; j < 6; j++)
    box(iron, 0xbbbbba, x, y, z, r * 0.84, 0.018, 0.02, 0, 0, (j * PI) / 6);
}
function cycle(x, z, hood) {
  if(['roadster','rickshaw','van'].includes(new URLSearchParams(location.search).get('transport')))return
  for (let k of [-1, 1]) wheel(x + k * 0.66, 0.41, z, 0.73);
  for (let [u, v, h] of [
    [-0.66, 0.41, 0.91],
    [0.66, 0.41, 0.91],
    [-0.66, 0.41, 0.4],
    [0.66, 0.41, 0.4],
  ]) {
    pole([x + u, v, z], [x + (h > 0.5 ? u * 0.68 : 0), h, z], 0.056, red, iron);
  }
  pole([x - 0.45, 0.91, z], [x + 0.45, 0.91, z], 0.05, red, iron);
  box(plank, ink, x - 0.36, 0.97, z, 0.35, 0.09, 0.23);
  box(iron, ink, x + 0.43, 1.04, z, 0.05, 0.05, 0.64);
  if (hood) {
    block(plank, jade, x - 0.74, 0.78, z, 0.83, 0.46, 1.18);
    box(plain, red, x - 1.08, 1.19, z, 0.14, 0.78, 1.15);
    for (let k of [-1, 1]) {
      wheel(x - 0.77, 0.41, z + 0.63 * k, 0.73);
      post(iron, ink, x - 1.06, 1.45, z + 0.54 * k, 0.045, 1.14);
    }
    box(sheet, 0xf1b439, x - 0.75, 1.96, z, 0.97, 0.12, 1.32, 0.0, 0, -0.13);
  }
}
function shop(s, i) {
  const selfServe=typeof location!=="undefined"&&new URLSearchParams(location.search).has("play")
  const k = i % shops.length,
    c = paint[i % 7];
  lamps.push(new V(0, 2.53, 2.01).applyMatrix4(basis));
  box(dark, white, 0, 2.55, 2.15, 1.84, 0.047, 0.12);

  block(lime, 0xa29c8e, 0, 0.013, -1, 6, 0.25, 7.7);
  block(wallBrick, 0xfcd5ab, 0, 1.71, -4.79, 6, 3.36, 0.16);
  for (const a of [-1, 1]) {
    block(plaster, white, a * 2.96, 1.7, -1.63, 0.15, 3.4, 6.5);
    if(kit.Bansh)put(kit.Bansh,plank,0xe2c694,a*2.85,1.255,3.4,.099,2.51,.099,0,0,0,true)
    else block(iron, c, a * 2.85, 1.28, 3.4, 0.09, 2.51, 0.09);
  }
  box(
    sheet,
    i % 2 ? 0x738d94 : 0xa75232,
    0,
    3.56,
    -1.34,
    6.36,
    0.14,
    7.5,
    -0.06,
  );
  sign(shops[k], 0, 3.26, 2.35, 5.86, 1.04);
  if(kit.Galvanized){
    put(kit.Galvanized,sheet,[0xb6b9ad,0x999e99,0xc2a289][i%3],0,2.71,2.64,1,1,1,.236)
    pole([-3,2.45,3.44],[3,2.45,3.44],.105,0xd4b27a)
    for(let j=-4;j<=4;j++)pole([j*.71,2.94,1.34],[j*.71,2.32,3.94],.073,0xc19e74)
    for(const a of [-1,1])pole([a*2.85,1.92,3.4],[a*2.28,2.45,3.4],.08,0xe2b57a)
  } else   for (let j = 0; j < 10; j++) {
    box(
      plain,
      j % 2 ? c : white,
      -2.7 + j * 0.6,
      2.71,
      2.64,
      0.601,
      0.07,
      2.74,
      0.236,
    );
    box(plain, j % 2 ? c : white, -2.7 + j * 0.6, 2.3, 3.96, 0.601, 0.24, 0.05);
  }
  range = 1;
  block(plank, timber, -0.77, 0.62, 1.25, 3.95, 0.96, 0.83);
  box(plank, white, -0.77, 1.14, 1.25, 4.1, 0.09, 0.92);
  for (let j = 0; j < 4; j++) {
    box(plank, timber, 0, 0.52 + j * 0.59, -4.33, 5.74, 0.08, 0.61);
    if(!selfServe)    for (let l = 0; l < 15; l++) {
      const x = -2.48 + l * 0.35,
        h = 0.21 + ((j * 11 + l + i) % 5) * 0.056;
      if (k === 0 || k === 6 || k === 7)
        post(
          plain,
          paint[(l + j) % 7],
          x,
          0.56 + j * 0.59 + h / 2,
          -4.25,
          0.21,
          h,
        );
      else if (j % 2)
        box(
          packets[(l + i) % 8],
          white,
          x,
          0.56 + j * 0.59 + h / 2,
          -4.27,
          0.3,
          h,
          0.31,
        );
      else
        put(
          bottle,
          plain,
          paint[(l + j + i) % 7],
          x,
          0.56 + j * 0.59,
          -4.27,
          1.5,
          1.3,
          1.5,
        );
    }
  }
  if(selfServe){
    if([0,7,13].includes(k))bench(-1.5,3.1,2.3)
    if(k===8)box(iron,0xc3e4ed,2.82,1.59,-1,.08,1.64,2.44)
  }else   if ([0, 7, 13].includes(k)) {
    bench(-1.5, 3.1, 2.3);
    put(ball, iron, 0x929994, -1, 1.41, 1.22, 0.51, 0.49, 0.51);
    put(ring, iron, ink, -1, 1.63, 1.22, 0.44, 0.44, 0.44);
    pole([-1, 1.36, 1.22], [-0.58, 1.57, 1.22], 0.086, 0xc5b9ae, iron);
    for (let a = 0; a < 5; a++)
      post(plain, 0xc47c32, -2.36 + a * 0.19, 1.275, 1.47, 0.115, 0.18);
  } else if (k < 6) {
    for (let j = 0; j < 3; j++) {
      const x = -2 + j * 1.19;
      box(plank, 0xc8a860, x, 1.24, 1.23, 1.13, 0.11, 0.77);
      for (const a of [-1, 1])
        box(plank, timber, x, 1.32, 1.23 + a * 0.37, 1.12, 0.16, 0.045);
      if (k === 2) {
        for (let l = 0; l < 6; l++) {
          const u = x - 0.455 + l * 0.18;
          put(ball, iron, 0x97b4bc, u, 1.39, 1.24, 0.15, 0.135, 0.49);
          for (const a of [-1, 1])
            put(
              ball,
              iron,
              0x567a86,
              u + a * 0.035,
              1.39,
              0.974,
              0.08,
              0.048,
              0.16,
              0,
              -a * 0.5,
            );
          put(ball, plain, ink, u + 0.04, 1.42, 1.405, 0.035, 0.035, 0.035);
        }
      } else
        for (let l = 0; l < 13; l++)
          put(
            ball,
            plain,
            k === 5 ? white : [0xe1aa21, 0x8cb842, red][j],
            x - 0.42 + (l % 5) * 0.21,
            1.39,
            l * 0.007 + 1.0 + Math.floor(l / 5) * 0.18,
            0.19,
            0.2,
            0.21,
          );
    }
  } else if (k === 11) cycle(-0.8, 3, false);
  else if (k === 8) {
    box(iron, 0xc3e4ed, 2.82, 1.59, -1, 0.08, 1.64, 2.44);
    block(plank, ink, 1.68, 0.6, -1, 0.68, 0.93, 0.69);
  } else if (k === 9)
    for (let j = 0; j < 8; j++)
      post(plain, paint[j % 7], -2.3 + j * 0.44, 1.59, 1.2, 0.38, 0.81);
  else if (k === 10)
    for (let j = 0; j < 7; j++)
      box(iron, ink, -2 + j * 0.42, 1.35, 1.2, 0.18, 0.34, 0.05, -0.21);
  if (i % 3 === 0) {
    block(lime, 0x8c8074, -3, 3.24, 4.44, 0.16, 6.6, 0.16);
    box(iron, ink, -2.6, 5.88, 4.44, 1, 0.06, 0.1);
    box(dark, white, -2.2, 5.81, 4.44, 0.41, 0.09, 0.32);
  }
  range = 0;
}
function facility(s) {
  const k = s.kind;
  if (k === "bus" || k === "stand") {
    for (let a of [-1, 1]) block(iron, jade, a * 5, 1.57, -2, 0.2, 3.24, 0.2);
    box(sheet, jade, 0, 3.23, -2, 11, 0.12, 4, 0.12);
    sign(civic[k], 0, 3.01, 0.07, 4, 0.83);
    if (k === "stand") for (let j = 0; j < 3; j++) cycle(-3 + j * 3, -1, true);
    else {
      bench(-3, -1, 3);
      block(iron, 0xd36136, 1, 1.22, 2.62, 8.47, 1.42, 2.26);
      box(iron, white, 1, 2.38, 2.62, 8.42, 1.04, 2.23);
      for (let a of [-1, 1]) {
        for (let j = 0; j < 8; j++)
          box(
            iron,
            0x253f4c,
            -2.53 + j,
            2.37,
            2.62 + a * 1.13,
            0.85,
            0.83,
            0.05,
          );
        for (let b of [-1, 1]) wheel(1 + a * 2.76, 0.55, 2.62 + b * 1.11, 1.13);
      }
      box(iron, ink, 5.23, 2.34, 2.62, 0.06, 0.93, 2.12);
    }
    return;
  }
  const prayer = k === "masjid",
    yard = k === "graves" || k === "eidgah";
  for (let a of [-1, 1]) block(brick, white, a * 9.9, 0.42, 0, 0.22, 0.94, 20);
  if (yard) {
    for (let a of [-1, 1]) block(lime, jade, a * 2, 1.66, 9, 0.36, 3.45, 0.4);
    sign(civic[k], 0, 3.17, 9, 4.6, 0.98);
    if (k === "graves") {
      for (let a of [-1, 1])
        for (let j = 0; j < 15; j++) {
          const x = a * (2.5 + (j % 3) * 2.76),
            z = -7 + Math.floor(j / 3) * 3.2;
          block(soil, 0xac8a57, x, 0.13, z, 2, 0.33, 1.18);
          box(lime, white, x - 0.91, 0.4, z, 0.13, 0.88, 0.56);
        }
    } else {
      block(lime, white, 0, 1, -9, 19, 2, 0.28);
      roof(0, -7, 3, 5, 3, jade);
    }
    return;
  }
  block(lime, white, 0, 0, -2, 15, 0.27, 12);
  block(lime, white, 0, 2, -8, 15, 4, 0.22);
  for (let a of [-1, 1]) {
    block(lime, white, a * 7.45, 2, -2, 0.2, 4, 12);
    block(lime, white, a * 5.64, 2, 2, 3.68, 4, 0.2);
    for (let i = 0; i < 3; i++)
      block(lime, jade, a * (1.54 + i * 2.76), 2, 3.81, 0.32, 4, 0.32);
  }
  block(lime, jade, 0, 4.06, -2, 15.52, 0.31, 12.63);
  sign(civic[k], 0, 3.62, 4.19, 5.6, 1.09);
  if (prayer) {
    put(ball, iron, 0x3f957c, 0, 4.2, -2, 7.4, 6.14, 7.4);
    post(iron, 0xe9b554, 0, 7.55, -2, 0.13, 1.4);
    for (let a of [-1, 1]) {
      post(lime, white, a * 7.14, 4.8, 3, 1.29, 9.68);
      for (let y of [4.34, 8.18, 9.6])
        post(lime, jade, a * 7.14, y, 3, 1.74, 0.22);
      put(ball, iron, jade, a * 7.14, 9.72, 3, 1.79, 2.19, 1.79);
    }
    for (let j = 0; j < 7; j++)
      box(plain, 0x266553, 0, 0.15, -6.9 + j * 1.29, 14, 0.02, 1.19);
  } else {
    roof(0, -2, 4.24, 15.6, 12.7, red);
    for (let a of [-1, 1])
      for (let j = 0; j < 5; j++) bench(a * 3.4, -5 + j * 1.53, 4.45);
    box(plain, 0x17433b, 0, 1.74, -7.83, 5, 2, 0.11);
  }
}
// Combine a whole patch of stalks into one indexed-by-instance clump.
function crop(type) {
  const p = [],
    uv = [],
    colors = [];
  let seed = 31;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const tri = (a, b, c, col) => {
    const tint = new T.Color(col);
    for (const v of [a, b, c]) {
      p.push(...v);
      uv.push(v[0], v[1]);
      colors.push(
        ...tint
          .clone()
          .multiplyScalar(0.48 + 0.72 * v[1])
          .toArray(),
      );
    }
  };
  for (let i = 0; i < (type === 5 ? 6 : 13); i++) {
    const x = rand() - 0.5,
      z = rand() - 0.5,
      h = 0.71 + 0.45 * rand(),
      u = x + 0.13 * (rand() - 0.5);
    const green = [0x7c9b23, 0x638429, 0x538430, 0x478330, 0x6b992c, 0x55852a][
      type
    ];
    tri([x - 0.014, 0, z], [x + 0.014, 0, z], [u, h, z], green);
    tri([x, 0, z - 0.014], [x, 0, z + 0.014], [u, h, z + 0.01], green);
    for (let j = 0; j < 6; j++) {
      const a = rand() * PI * 2,
        b = 0.16 + rand() * 0.43,
        w = type === 3 || type === 4 ? 0.135 : 0.046;
      const X = x + 0.13 * cos(a),
        Z = z + 0.13 * sin(a);
      const A = [X + w * sin(a), b + 0.21, Z - w * cos(a)],
        B = [X - w * sin(a), b + 0.21, Z + w * cos(a)];
      tri([x, b, z], A, B, green);
      tri(
        A,
        B,
        [x + 0.29 * cos(a), b + 0.16 + rand() * 0.19, z + 0.29 * sin(a)],
        green,
      );
    }
    if (type === 2 || type === 0) {
      for (let j = 0; j < 6; j++) {
        const a = j * 2.4,
          d = type === 2 ? 0.055 : 0.027;
        const X = u + cos(a) * d,
          Z = z + sin(a) * d,
          H = h - rand() * 0.11;
        tri(
          [u, H, z],
          [X - d, H + 0.03, Z],
          [X + d, H + 0.06, Z + d],
          j % 2 ? 0xf8c405 : 0xffe143,
        );
        tri(
          [X, H + 0.02, Z - d],
          [X, H + 0.065, Z + d],
          [X + d, H, Z],
          0xeab921,
        );
      }
    }
  }
  const g = new T.BufferGeometry();
  for (const [key, arr, n] of [
    ["position", p, 3],
    ["uv", uv, 2],
    ["color", colors, 3],
  ])
    g.setAttribute(key, new T.Float32BufferAttribute(arr, n));
  g.computeVertexNormals();
  return g;
}
const crops = Array.from({ length: 6 }, (_, i) => crop(i));

function farmVehicle(i) {
  const tractor = i % 2 === 0,
    x = -4.57,
    z = 15.87,
    c = tractor ? red : 0x24818d;
  block(iron, ink, x, 0.58, z, 3.62, 0.37, 1.3);
  for (let side of [-1, 1])
    for (let end of [-1, 1]) {
      const r = tractor && end < 0 ? 0.67 : 0.434,
        u = x + end * 1.17,
        v = z + side * 0.72;
      put(tube, plain, ink, u, r, v, 2 * r, 0.32, 2 * r, PI / 2);
      put(
        tube,
        iron,
        tractor ? 0xf4ac35 : 0xb4c1be,
        u,
        r,
        v + side * 0.16,
        1.19 * r,
        0.07,
        1.19 * r,
        PI / 2,
      );
      put(
        tube,
        iron,
        ink,
        u,
        r,
        v + side * 0.21,
        0.38 * r,
        0.09,
        0.38 * r,
        PI / 2,
      );
      for (let j = 0; j < 16; j++) {
        let a = (j * PI) / 8;
        box(
          plain,
          0x222221,
          u + r * cos(a),
          r + r * sin(a),
          v,
          0.048,
          0.106,
          0.35,
          0,
          0.22,
          a,
        );
      }
    }
  if (tractor) {
    block(iron, c, x + 0.91, 1.11, z, 1.67, 0.76, 0.97);
    post(iron, ink, x + 0.49, 1.83, z + 0.36, 0.082, 1.39);
    box(iron, ink, x + 1.76, 1.07, z, 0.04, 0.55, 0.75);
    box(plain, ink, x - 0.8, 1.09, z, 0.51, 0.15, 0.6);
    box(plain, ink, x - 1.04, 1.36, z, 0.13, 0.54, 0.6);
    for (let j of [-1, 1])
      post(iron, ink, x - 1.26, 1.68, z + j * 0.53, 0.068, 1.67);
    box(sheet, c, x - 0.71, 2.48, z, 1.66, 0.084, 1.59);
    put(ring, iron, ink, x - 0.09, 1.44, z, 0.55, 0.55, 0.55, 1.14, 0, 1.16);
  } else {
    block(iron, c, x + 1.19, 1.43, z, 1.3, 1.55, 1.52);
    box(iron, 0x244156, x + 1.19, 1.76, z, 1.32, 0.62, 1.55);
    for (let a of [-1, 1])
      box(iron, c, x - 0.68, 1.12, z + a * 0.72, 2.38, 0.69, 0.07);
    for (let j = 0; j < 5; j++)
      put(ball, straw, white, x - 1.56 + j * 0.43, 1.15, z, 0.52, 0.88, 0.69);
  }
  for (let a of [-1, 1])
    box(plain, white, x + 1.84, 0.89, z + a * 0.34, 0.075, 0.16, 0.26);
}

function farm(s, i) {
  if (i % 3 !== 2) farmVehicle(i);

  box(soil, 0x916443, 0, 0, 0, 29, 0.1, 32);
  for (let a of [-1, 1])
    for (let j = 0; j < 9; j++) {
      const x = a * (1.58 + j * 1.41);
      box(soil, 0x796134, x, 0.11, -1, 1.19, 0.18, 28);
      range = 1;
      for (let l = 0; l < 37; l++) {
        const z = -14 + l * 0.74,
          h =
            [0.78, 1.7, 0.88, 0.44, 0.38, 2.2][i % 6] *
            (0.9 + 0.1 * sin(l + j));
        put(
          crops[i % 6],
          foliage,
          0xffffff,
          x + 0.06 * sin(j * l),
          0.17,
          z,
          1.04,
          h,
          0.79,
          0,
          l * 2.4 + j,
        );
      }
      range = 0;
      box(plain, 0x637834, x, 0.18, -1, 1.04, 0.08, 27.8);
    }
  box(iron, 0x549492, 0, 0.06, 14.12, 28, 0.04, 1.07);
  block(plank, timber, 0, 0.13, 14.12, 2.08, 0.19, 1.45);
  pump(5, 15.6);
  for (let a of [-1, 1]) {
    post(straw, 0xe2c07a, a * 9, 1.06, 15.26, 2.1, 2.03);
    put(ball, straw, 0xe1be78, a * 9, 2, 15.26, 2.16, 1.8, 2.16);
  }
}
// Folded banana blades and separate opposing palm leaflets taper toward the tip.
function frond(feather) {
  const positions = [],
    colors = [],
    uv = [];
  function pt(t, x, h) {
    return [x, 0.54 * t - 0.89 * t * t + h, t];
  }
  function triangle(a, b, c) {
    for (const p of [a, b, c]) {
      positions.push(...p);
      colors.push(0.63 + p[2] * 0.48, 0.7 + p[2] * 0.4, 0.52 + p[2] * 0.41);
      uv.push(p[0], p[2]);
    }
  }
  for (let k = 0; k < 16; k++) {
    const t = k / 16,
      r = t + 0.0625;
    for (const j of [-1, 1]) {
      const edge = (t) =>
        j *
        (0.003 +
          (feather ? 0.14 : 0.21) * Math.pow(Math.max(0, sin(t * PI)), 0.62));
      const a = pt(t, 0, 0),
        b = pt(r, 0, 0),
        c = pt(t + (feather ? 0.11 : 0), edge(t), -0.055 * sin(t * PI));
      const d = pt(r + (feather ? 0.07 : 0), edge(r), -0.055 * sin(r * PI));
      triangle(a, b, c);
      triangle(b, c, d);
    }
  }
  const g = new T.BufferGeometry();
  for (const [k, v, n] of [
    ["position", positions, 3],
    ["color", colors, 3],
    ["uv", uv, 2],
  ])
    g.setAttribute(k, new T.Float32BufferAttribute(v, n));
  g.computeVertexNormals();
  return g;
}
const banana = frond(false),
  palm = frond(true);
const foliage = new T.MeshLambertMaterial({
  vertexColors: true,
  side: T.DoubleSide,
});
function garden(s) {
  const n = s.variant,
    tall = n % 3 !== 0,
    x = 5.85,
    z = -6.56,
    h = tall ? 7 + (n % 6) : 2.36;
  const tilt = tall ? 0.43 : 0.06;
  for (let j = 0; j < 5; j++) {
    const p = (t) => [x + tilt * t * t, h * t - 0.08, z];
    pole(
      p(j / 5),
      p((j + 1) / 5),
      (0.28 - j * 0.025) * (tall ? 1 : 1.3),
      tall ? 0xa48a63 : 0x94a247,
    );
  }
  for (let j = 0; j < 13; j++) {
    const l = tall ? 2.76 : 1.88;
    put(
      tall ? palm : banana,
      foliage,
      j % 3 ? 0x63972b : 0x9fb235,
      x + tilt,
      h - 0.11,
      z,
      l,
      l,
      l,
      -0.88 + j * 0.108,
      n + j * 2.4,
    );
  }
  range = 1;
  if (tall)
    for (let j = 0; j < 5; j++)
      put(
        ball,
        plain,
        0x8f9927,
        x + tilt + 0.2 * cos(j),
        h - 0.31,
        z + 0.2 * sin(j),
        0.23,
        0.33,
        0.23,
      );
  for (let j = 0; j < 16; j++) {
    const u = -6.99 + 0.33 * (j % 2),
      v = -4.6 + j * 0.46;
    for (let b of [-1, 1])
      put(
        banana,
        foliage,
        j % 2 ? 0x699332 : 0x849a36,
        u,
        0.015,
        v,
        0.54,
        0.6,
        0.72,
        -0.92,
        b + j,
      );
    if (j % 3 === 0)
      put(ball, plain, 0xffb638, u, 0.44, v, 0.093, 0.072, 0.093);
  }
  if (n % 3 === 1) {
    for (let j = 0; j < 7; j++) {
      const t = j * 0.35;
      pole(
        [-6.62, 0.01, 1 + t],
        [-6.67 + 0.34 * sin(j), 4 + j * 0.32, 1 + t],
        0.085,
        0x86872d,
      );
      for (let u = 0; u < 8; u++)
        put(
          banana,
          foliage,
          0x739438,
          -6.67,
          2.7 + u * 0.22,
          1 + t,
          0.37,
          0.84,
          1.1,
          -0.5,
          j + u,
        );
    }
  }
  range = 0;
}
function landing() {
  // West bank, north of the central bridge.
  const z = 88,
    x =
      266 +
      41 * sin((z - 244) * 0.008) +
      22 * sin(z * 0.016) -
      18 -
      3 * cos(0.026 * z) -
      1.5 * sin(z * 0.064);
  current = {
    ranges: [new Map(), new Map()],
    sphere: new T.Sphere(new V(x, 2, z), 21),
  };
  cells.push(current);
  basis.makeTranslation(x, 0, z);
  // Maintain the access collider, but blend the edge of the path with the bank.
  const track=soil.clone()
  track.userData.preserve=true
  track.onBeforeCompile=s=>{
    s.vertexShader='varying vec2 localTrack;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalTrack=position.xz;')
    s.fragmentShader='varying vec2 localTrack;\n'+s.fragmentShader.replace('#include <map_fragment>',`
    vec2 st=localTrack*vec2(.92,5.2);
    vec4 grit=texture2D(map,st);
    float edge=abs(localTrack.x)+.027*sin(st.y*6.9)+.018*cos(st.y*11.7)+.12*(grit.g-.26);
    if(edge>.48)discard;
    diffuseColor*=grit;
    diffuseColor.rgb*=mix(vec3(.71,.70,.65),vec3(.28,.55,.17),smoothstep(.32,.51,edge));`)
  }
  block(track, 0xdec196, -5.92, 2.013, 5.94, 2.16, 0.103, 12.15);
  block(plank, timber, -4.78, 2.005, 0, 0.54, 0.2, 2.46);
  for (let j = 0; j < 10; j++)
    block(
      plank,
      0xc18b54,
      -4.34 + j * 0.45,
      2.005 - 0.16 * j,
      0,
      0.453,
      0.2,
      2.46,
    );
  for (let j = 0; j < 20; j++)
    block(
      plank,
      j % 2 ? 0xb78853 : 0xad794c,
      0.098 + j * 0.34,
      0.54,
      0,
      0.335,
      0.19,
      2.48,
    );
  for (let j = 0; j < 5; j++)
    for (let a of [-1, 1])
      post(plank, timber, j * 1.64, -0.41, a * 1.15, 0.16, 3.3);
  for (let a of [-1, 1])
    pole([3, 1, 1.17], [5.1 + a * 2.56, 3.41, 3], 0.072, 0xba9855);
  for (let j = 0; j < 21; j++) {
    const t = j / 20;
    pole(
      [2.54 + 5.12 * t, 3.41, 3],
      [2.54 + 5.12 * t, 1 - 0.69 * sin(PI * t), 3],
      0.014,
      white,
    );
  }
  for (let j = 0; j < 9; j++)
    pole([2.54, 1 + j * 0.3, 3], [7.66, 1 + j * 0.3, 3], 0.015, white);
  for (let j = 0; j < 23; j++) {
    const a = 2 + j * 0.21,
      b = -4 + sin(j * 4);
    post(plain, 0x518641, a, 0.045, b, 0.41, 0.025);
    if (j % 5 === 0)
      for (let i = 0; i < 7; i++)
        put(
          ball,
          plain,
          0xffcee0,
          a + 0.08 * cos(i),
          0.114,
          b + 0.08 * sin(i),
          0.09,
          0.14,
          0.08,
          0.41,
          i,
        );
  }
}

// A single tuft mesh per instance instead of a draw call per blade.
function tuft() {
  const p = [],
    c = [];
  for (let i = 0; i < 36; i++) {
    const a = i * 2.4,
      r = 0.46 * Math.sqrt(i / 36),
      x = cos(a) * r,
      z = sin(a) * r;
    const dx = 0.031 * sin(a),
      dz = 0.031 * cos(a),
      h = 0.55 + 0.29 * sin(19 * i);
    p.push(x - dx, 0, z + dz, x + dx, 0, z - dz, x * 1.48 + 0.07, h, z * 1.48);
    c.push(0.24, 0.33, 0.15, 0.39, 0.48, 0.24, 0.95, 1, 0.63);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
  g.computeVertexNormals();
  return g;
}
const grassTuft = tuft();
function doorstep(s, len) {
  const old = range;
  range = 1;
  for (const a of [-1, 1]) {
    for (let j = 0; j < 29; j++) {
      const t = j / 29,
        z = 5.1 + (len - 6.7) * t,
        x = a * (1.24 + 0.22 * cos(j * 72 + s.variant));
      if (z < 7.66 || Math.abs(z - 8.24) < 0.2) continue;
      put(
        grassTuft,
        foliage,
        j % 3 ? 0x88a737 : 0x749233,
        x,
        0.01,
        z,
        0.64,
        0.25 + 0.14 * sin(j + s.variant),
        0.53,
        0,
        j,
      );
    }
    for (let j = 0; j < 19; j++) {
      const x = a * (1.9 + j * 0.31),
        z = 8.76 + 0.29 * cos(j * 17 + s.variant);
      put(
        grassTuft,
        foliage,
        j % 2 ? 0x929e42 : 0x598324,
        x,
        0.015,
        z,
        0.95,
        0.46 + 0.25 * sin(j * 31),
        0.79,
        0,
        j,
      );
    }
    // Low broad-leaf understory inside the boundary, clear of the gate.
    for (let j = 0; j < 4; j++) {
      const x = a * (2.45 + j * 1.35),
        z = 7.73;
      if (s.variant % 4 === 0 && a > 0) continue;
      for (let k = 0; k < 6; k++) {
        const h = 0.58 + 0.28 * sin(k + j + s.variant);
        put(
          banana,
          foliage,
          k % 2 ? 0x629334 : 0x438033,
          x,
          0.08,
          z,
          h,
          h,
          h,
          -1.06 + k * 0.09,
          k * 2.4 + j,
        );
      }
    }
  }
  range = old;
}
function verge(s) {
  const v = s.variant;
  range = 1;
  // Cluster grasses between gate and shoulder. Keep the 3.4 m gate clear.
  for (let j = 0; j < 45; j++) {
    const x =
      (j % 2 ? 1 : -1) * (1.95 + 5.59 * (0.5 + 0.5 * sin(j * 128.85 + v)));
    const z = 8.57 + 0.69 * (0.5 + 0.5 * cos(j * 54.7));
    const h = 0.17 + 0.24 * (0.5 + 0.5 * cos(j * 5.04 + v));
    for (let k = 0; k < 3; k++)
      put(
        banana,
        foliage,
        k === 2 ? 0xa3b253 : 0x6a892e,
        x,
        0.013,
        z,
        0.17,
        h,
        h,
        -1.12,
        k * 2.08 + v,
      );
    if (!(j % 9))
      put(
        ball,
        plain,
        j % 2 ? white : 0xf2b642,
        x,
        h * 0.8,
        z,
        0.075,
        0.051,
        0.078,
      );
  }
  // Courtyard firewood, drying rack and earthen water jars.
  for (let j = 0; j < 7; j++) {
    const z = -2 + (j % 4) * 0.19;
    pole(
      [-6.22, 0.095 + Math.floor(j / 4) * 0.15, z],
      [-5.24, 0.095 + Math.floor(j / 4) * 0.15, z],
      0.164,
      0x956134,
    );
  }
  for (let j = 0; j < 2; j++) {
    put(ball, clay, 0xcb7440, -3.47 + j * 0.43, 0.39, 2.31, 0.45, 0.5, 0.45);
    post(clay, 0xce8057, -3.47 + j * 0.43, 0.64, 2.31, 0.24, 0.12);
    post(plain, 0x43231c, -3.47 + j * 0.43, 0.703, 2.31, 0.18, 0.01);
  }
  if (v % 4 === 0) {
    for (const x of [3.08, 5.46])
      for (const z of [5.32, 7.36])
        block(plank, timber, x, 1.12, z, 0.11, 2.29, 0.11);
    box(sheet, 0x935337, 4.27, 2.29, 6.34, 2.86, 0.093, 2.53, 0.118);
    for (let j = 0; j < 4; j++)
      box(plank, 0x825129, 4.27, 0.29 + j * 0.27, 7.36, 2.39, 0.09, 0.07);
    block(plank, 0xac7b4b, 4.22, 0.23, 5.47, 1.67, 0.47, 0.45);
    box(straw, 0xe0b140, 4.22, 0.49, 5.47, 1.61, 0.09, 0.41);
  }
  range = 0;
}
function utilities() {
  const poles = [];
  for (const s of plan.sites.filter((s) => s.kind === "shop")) {
    const i = Number(s.id.split("-")[1]);
    if (i % 3) continue;
    const x = s.x - 3 * cos(s.a) + 4.44 * sin(s.a),
      z = s.z + 3 * sin(s.a) + 4.44 * cos(s.a);
    const neighbors = poles
      .filter((p) => p.street === s.street && Math.abs(s.a - p.a) < 0.42)
      .map((p) => ({ ...p, d: Math.hypot(x - p.x, z - p.z) }))
      .sort((a, b) => a.d - b.d);
    poles.push({ street: s.street, x, z, a: s.a });
    const p = neighbors[0];
    if (!p || p.d > 34) continue;
    current = {
      ranges: [new Map(), new Map()],
      sphere: new T.Sphere(new V(x, 7, z), p.d + 1),
    };
    cells.push(current);
    basis.identity();
    for (let line of [0, 0.21]) {
      const pt = (t) => [
        x + (p.x - x) * t,
        8.47 - line - 0.64 * sin(PI * t),
        z + (p.z - z) * t,
      ];
      for (let i = 0; i < 9; i++) pole(pt(i / 9), pt((i + 1) / 9), 0.025, ink);
    }
  }
}

export function districts(scene, materials) {
  ({ plain, soil, clay, weave, dark, straw } = materials);
  packed=yard(soil);cloth=gamcha(materials.time);
  solid = scene.userData.extensionSolids = [];
  foliage.onBeforeCompile = (shader) => {
    shader.uniforms.breeze = materials.time;
    shader.vertexShader =
      "uniform float breeze;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\ntransformed.y+=.043*uv.y*sin(breeze*1.72+instanceMatrix[3].x+2.1*uv.y);",
      );
  };
  for (let i = 0; i < 3; i++) {
    const lamp = new T.PointLight(0xffb35b, 0, 8, 1.75);
    lightPool.push(lamp);
    scene.add(lamp);
  }
  range = 0;
  landing();
  let i = 0,
    j = 0;
  for (const s of plan.sites) {
    current = {
      ranges: [new Map(), new Map()],
      sphere: new T.Sphere(new V(s.x, 4, s.z), Math.hypot(s.w, s.d) / 2 + 3),
    };
    cells.push(current);
    range = 0;
    basis.makeRotationY(s.a).setPosition(s.x, 2, s.z);
    if (s.kind === "home") {
      house(s, i);
      range = 0;
      garden(s);
      verge(s);
    } else if (s.kind === "shop") shop(s, i++);
    else if (s.kind === "farm") farm(s, j++);
    else facility(s);
    const len = Math.hypot(s.access[1][0] - s.x, s.access[1][1] - s.z);
    if (s.kind === "home") doorstep(s, len);
    block(
      packed,
      0xd6d1c0,
      0,
      0.049,
      (len + s.d * 0.25) / 2,
      s.kind === "shop" ? 5.95 : 2.4,
      0.133,
      len - s.d * 0.25,
    );
  }
  utilities();
  pondPalms(materials);
  const group = new T.Group();
  group.name = "New neighbourhoods";
  if(kit.Areca){
    const fronds=batches.get(foliage.id+"-"+palm.id);
    if(fronds)batches.set(foliage.id+"-"+kit.Areca.id,{g:kit.Areca,m:foliage,n:fronds.n});
  }
  scene.add(group);
  for(const b of [...batches.values()]){
    const g=b.g.userData.distant
    if(g){
      b.far={g,m:b.m,n:b.n}
      batches.set(b.m.id+'-'+g.id,b.far)
    }
  }
  for (const b of batches.values()) {
    const extra=b.g===cube ? [kit.Shutter,kit.Galvanized].reduce((sum,g)=>sum+(batches.get(b.m.id+"-"+g?.id)?.n||0),0):0
    const o = (b.o = new T.InstancedMesh(b.g, b.m, b.n+extra));
    o.userData.preserve=!!b.m.userData.preserve || b.m===cloth.m;
    o.frustumCulled = false;
    o.castShadow = b.g !== plane;
    o.receiveShadow = true;
    o.instanceMatrix.setUsage(T.DynamicDrawUsage);
    o.setColorAt(0, new T.Color());
    o.instanceColor.setUsage(T.DynamicDrawUsage);
    o.count = 0;
    group.add(o);
  }
}
export function streamDistricts(cam, q) {
  const night = dark.color.r > 0.4;
  if (night)
    lamps.sort(
      (a, b) =>
        a.distanceToSquared(cam.position) - b.distanceToSquared(cam.position),
    );
  lightPool.forEach((l, i) => {
    l.visible = night && lamps[i].distanceToSquared(cam.position) < 1600;
    if (l.visible) {
      l.position.copy(lamps[i]);
      l.intensity = 14;
    }
  });
  cam.updateMatrixWorld();
  frustum.setFromProjectionMatrix(
    basis.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
  );
  const radius = Math.max((q ? 135 : 86) + 48 * q, cam.position.y * 3);
  for (const b of batches.values()) b.o.count = 0;
  for (const cell of cells) {
    const d = cell.sphere.distanceToPoint(cam.position);
    if (d > radius || (d > 40 && !frustum.intersectsSphere(cell.sphere)))
      continue;
    const near=d < 34 + q * 9
    for (let l = 0; l < (near ? 2 : 1); l++) {
      for (const [b, items] of cell.ranges[l]) {
        // Reduce the distant draw to the same bounding volume as the joinery.
        const proxy=!near && (b.g===kit.Shutter||b.g===kit.Galvanized)
        const o = b.far && !near ? b.far.o : b.g===palm && near && kit.Areca ? batches.get(b.m.id+"-"+kit.Areca.id).o : proxy ? batches.get(b.m.id+"-"+cube.id).o : b.o;
        for (const [m, c] of items) {
          o.setMatrixAt(o.count, proxy && b.g===kit.Galvanized ? basis.copy(m).scale(tinBounds) : m);
          o.setColorAt(o.count++, c);
        }
      }
    }
  }
  for (const { o } of batches.values()) {
    o.visible = o.count > 0;
    if (!o.visible) continue;
    for (const attr of [o.instanceMatrix, o.instanceColor]) {
      attr.clearUpdateRanges();
      attr.addUpdateRange(0, o.count * attr.itemSize);
      attr.needsUpdate = true;
    }
  }
}
// Slender areca groups above the high-water line. Protect paths, gardens and farm lots.
function pondPalms({ponds,bank,height,trees,bark}) {
  let seed = 4319
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const stems = []
  for(const [cx,cz,w,h] of ponds) for(let i=0;i<49;i++) {
    const a=i*2.39996,
      r=1+.067*sin(3*a)+.042*sin(7*a+cx)+(5.5+rnd()*4)/Math.min(w,h),
      x=cx+cos(a)*w*r,z=cz+sin(a)*h*r,y=height(x,z)
    if(sin(a*4+cx)<-.35 || bank(x,z)<5 || y<1.88 || Math.abs(x)>492 || Math.abs(z)>492) continue
    const free=clearance(x,z)
    if(!free(x,z)||!Array.from({length:8},(_,k)=>free(x+2*cos(k*PI/4),z+2*sin(k*PI/4))).every(Boolean))continue
    if(trees.some(t=>Math.hypot(x-t.x,z-t.z)<3.8)||stems.some(t=>Math.hypot(x-t.x,z-t.z)<3.2))continue
    stems.push({x,z})
    const H=6+rnd()*9,lean=.2+.6*rnd()
    current={ranges:[new Map(),new Map()],sphere:new T.Sphere(new V(x,y+H/2,z),H/2+3)}
    cells.push(current)
    basis.makeRotationY(a).setPosition(x,y-.13,z)
    range=0
    const pt=t=>[-lean*t*t,H*t,0]
    for(let j=0;j<7;j++)pole(pt(j/7),pt((j+1)/7),.22-.013*j,j===6?0x899451:0xbaa686,bark)
    solid.push({pos:new V(x,y+1.38,z),size:new V(.22,2.82,.22),q:new T.Quaternion(),type:'wood'})
    for(let j=0;j<13;j++){
      let size=2.04+.88*rnd()
      put(palm,foliage,[0x4b7035,0x657c39,0x748b49][j%3],...pt(1),size,size,size,-1.04+.107*j+.15*rnd(),2.4*j+a)
    }
    range=1
    for(let j=1;j<31;j++)put(tube,bark,0x958878,...pt(j/36),.23-j*.0025,.023,.23-j*.0025)
  }
  basis.identity()
  range=0
}
