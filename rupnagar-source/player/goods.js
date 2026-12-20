import { pantry } from "./pantry";
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
export const shops = [
  "মুদি চাল:65:s ডাল:110:s সয়াবিন-১লিঃ:165:b লবণ:35:p বিস্কুট-লাল:95:j:e পাউরুটি:45:o:e পানি:20:b:d সাবান:45:p:h চানাচুর:18:p:e চা-পাতা:75:p সয়াবিন-৫০০মিলি:85:b সয়াবিন-২লিঃ:320:b বিস্কুট-সবুজ:75:j:e বিস্কুট-নীল:120:j:e গোল-পাউরুটি:25:o:e",
  "চায়ের-দোকান চা:10:c:d দুধ:30:b:d চিনি:45:s কেটলি:340:k কাপ:40:c বিস্কুট:12:p:e সিঙ্গাড়া:10:r:e",
  "সবজি আলু:35:r পেঁয়াজ:60:r টমেটো:40:r:e বেগুন:45:r শসা:35:r:e",
  "মাছ রুই:260:f কাতলা:310:f তেলাপিয়া:160:f কই:220:f",
  "ফল কলা:10:a:e আম:60:r:e পেয়ারা:25:r:e লেবু:8:r:e",
  "চালের-আড়ত মিনিকেট:80:s আতপ:65:s নাজিরশাইল:90:s",
  "পোশাক শার্ট:380:t লুঙ্গি:240:t প্যান্ট:450:t স্যান্ডেল:200:l",
  "দর্জি সুতা:15:c কাপড়:170:t",
  "ফার্মেসি ব্যান্ডেজ:25:p:m তুলা:20:p মাস্ক:10:p",
  "সেলুন শ্যাম্পু:50:b:h সাবান:40:p:h",
  "ভাতের-হোটেল ভাত:25:c:e তরকারি:45:c:e মাছভাজা:65:f:e ডাল:15:c:e",
  "মিষ্টি রসগোল্লা:20:r:e লাড্ডু:15:r:e",
  "সাইকেল চাকা:300:w বেল:60:c",
  "মোবাইল চার্জার:220:p ব্যাটারি:180:p",
  "হার্ডওয়্যার কোদাল:250:u:hoe ঝাঁঝরি:175:k:can ঝাড়ু:70:u:broom",
  "স্টেশনারি খাতা:35:p:book পেনসিল:10:u",
  "কৃষি বীজ:12:p:seed সার:75:s ছিপ:150:u:rod",
  "ফুচকা ফুচকা:40:r:e চটপটি:45:c:e",
].map((line, i) => {
  let [name, ...a] = line.split(" ");
  return {
    name,
    goods: a.map((v, j) => {
      let [label, price, type, use] = v.split(":");
      return {
        label,
        price: +price,
        type,
        use,
        id: i === 17 ? 180 + j : i === 0 && j >= 10 ? 160 + j : i * 10 + j,
      };
    }),
  };
});
function fabric(mesh) {
  let c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d");
  for (let y = 0; y < 128; y++)
    for (let x = 0; x < 128; x++) {
      const v =
        218 +
        22 * Math.sin(x * 1.57) * Math.sin(y * 1.57) +
        12 * Math.cos(y * x * 3);
      ctx.fillStyle = "rgb(" + v + "," + v + "," + v + ")";
      ctx.fillRect(x, y, 1, 1);
    }
  let t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.repeat.set(5, 2);
  mesh.material.map = t;
  mesh.material.bumpMap = t;
  mesh.material.bumpScale = 0.002;
}
const cache = new Map(),
  colors = [
    0xe6b755, 0xcf682c, 0xd73727, 0x532139, 0x85a935, 0xad6429, 0x358ac4,
    0x319766,
  ];
export function product(item) {
  if ([0, 1, 2, 4, 5, 170, 171, 172, 173, 174].includes(item.id))
    return pantry(item.id);
  if (cache.has(item.id)) return cache.get(item.id).clone();
  const g = new T.Group(),
    color = colors[item.id % 10],
    kind = item.type;
  function add(shape, c, x, y, z) {
    let o = new T.Mesh(
      shape,
      new T.MeshStandardMaterial({
        color: c,
        roughness: 0.59,
        side: T.DoubleSide,
      }),
    );
    o.position.set(x, y, z);
    o.castShadow = true;
    g.add(o);
    return o;
  }
  const round = (c, y, w, h, d, x = 0, z = 0) => {
    let m = add(new T.SphereGeometry(1, 20, 14), c, x, y, z);
    m.scale.set(w, h, d);
    return m;
  };
  const lathe = (path, c) =>
    add(
      new T.LatheGeometry(
        path.map(([x, y]) => new T.Vector2(x, y)),
        32,
      ),
      c,
      0,
      0,
      0,
    );
  const pad = (w, h, d, c, x, y, z) =>
    add(new RoundedBoxGeometry(w, h, d, 3, 0.012), c, x, y, z);
  const ring = (r, c, y) =>
    add(new T.TorusGeometry(r, r * 0.14, 8, 36), c, 0, y, 0);
  if (kind === "f") {
    const geo = new T.SphereGeometry(1, 32, 18),
      p = geo.attributes.position;
    for (let j = 0; j < p.count; j++) {
      let x = p.getX(j);
      p.setXYZ(
        j,
        x * 0.172,
        ([0.059, 0.077, 0.091, 0.067][item.id - 30] || 0.062) *
          p.getY(j) *
          (1 + 0.48 * x),
        0.038 * p.getZ(j) * (1 + 0.46 * x),
      );
    }
    geo.computeVertexNormals();
    const fish = add(
      geo,
      item.use
        ? 0xa66328
        : [0x93a899, 0xc4c7b1, 0x718988, 0x707a46][item.id - 30] || 0xacc0ae,
      0,
      0,
      0,
    );
    fish.material.metalness = 0.32;
    for (let a of [-1, 1]) {
      round(0x242629, 0.014, 0.009, 0.009, 0.009, 0.121, a * 0.029);
      round(0x8e6741, a * 0.02, 0.057, 0.019, 0.005, -0.179).rotation.z =
        -a * 0.52;
      round(0x7b8264, 0, 0.048, 0.018, 0.005, 0.021, a * 0.039).rotation.z =
        0.33;
    }
    round(0x627560, 0.051, 0.063, 0.027, 0.006, -0.03);
  } else if (kind === "r") {
    let c =
      {
        আম: 0xf9b62f,
        পেয়ারা: 0xaac74a,
        লেবু: 0x659932,
        পেঁয়াজ: 0xad4847,
        রসগোল্লা: 0xffedcb,
        পাউরুটি: 0xca823e,
        সিঙ্গাড়া: 0xd49338,
      }[item.label] || color;
    round(c, 0.067, 0.074, item.label === "বেগুন" ? 0.136 : 0.07, 0.066);
    if (item.id < 50)
      round(
        0x477224,
        item.label === "বেগুন" ? 0.202 : 0.137,
        0.026,
        0.009,
        0.021,
      );
  } else if (kind === "a") {
    for (let n = -1; n <= 1; n++)
      add(
        new T.TubeGeometry(
          new T.CatmullRomCurve3(
            [
              [-0.08, 0.083, 0],
              [0, 0.026, 0.04 * n],
              [0.091, 0.066, 0.055 * n],
            ].map((a) => new T.Vector3(...a)),
          ),
          16,
          0.022,
          10,
        ),
        0xfac230,
        0,
        0,
        0,
      );
  } else if (kind === "p" && [8, 9, 15].includes(item.id)) {
    const geo = new T.PlaneGeometry(0.194, 0.264, 18, 18);
    const pos = geo.attributes.position;
    for (let n = 0; n < pos.count; n++) {
      let x = pos.getX(n),
        y = pos.getY(n);
      pos.setZ(
        n,
        0.059 * Math.cos(16 * x) * Math.cos(11.9 * y) +
          0.003 * Math.sin(224 * x),
      );
    }
    geo.computeVertexNormals();
    const tex = new T.TextureLoader().load(
      "./market/packet" + { 3: 3, 8: 0, 9: 1, 15: 2 }[item.id] + ".jpg",
    );
    tex.colorSpace = T.SRGBColorSpace;
    for (let k of [-1, 1]) {
      const m = add(geo, 0xffffff, 0, 0.133, 0);
      m.rotation.y = k === 1 ? 0 : Math.PI;
      m.material.map = tex;
    }
  } else if (kind === "s") {
    const sack = lathe(
      [
        [0, 0],
        [0.108, 0],
        [0.133, 0.08],
        [0.123, 0.213],
        [0.137, 0.23],
        [0.119, 0.24],
        [0.11, 0.197],
      ],
      item.id === 1 ? 0xc19866 : 0xf1d9b2,
    );
    fabric(sack);
    for (let h of [0.031, 0.045, 0.197])
      lathe(
        [
          [0.129, h],
          [0.129, h + 0.006],
        ],
        item.id === 1 ? 0xa13822 : 0x364b67,
      );
    round(item.label === "ডাল" ? 0xe78236 : 0xffecd0, 0.213, 0.12, 0.04, 0.12);
  } else if (kind === "b") {
    lathe(
      [
        [0, 0],
        [0.058, 0],
        [0.062, 0.025],
        [0.057, 0.212],
        [0.05, 0.23],
        [0.022, 0.255],
        [0.022, 0.29],
        [0, 0.29],
      ],
      item.label === "তেল" ? 0xefad1b : 0xcde2d4,
    );
    lathe(
      [
        [0, 0.267],
        [0.026, 0.267],
        [0.026, 0.298],
        [0, 0.298],
      ],
      color,
    );
    for (let h of [0.03, 0.05, 0.19, 0.205])
      lathe(
        [
          [0.061, h],
          [0.062, h + 0.006],
        ],
        item.label === "তেল" ? 0xde8812 : 0x9fbfc5,
      );
    lathe(
      [
        [0.06, 0.068],
        [0.06, 0.168],
      ],
      color,
    );
  } else if (kind === "k" || kind === "c") {
    let r = kind === "k" ? 0.113 : 0.064;
    lathe(
      [
        [0, 0],
        [r * 0.73, 0],
        [r, r],
        [r * 0.93, r * 1.77],
        [r * 0.84, r * 1.77],
        [r * 0.74, r],
        [0, r * 0.8],
      ],
      kind === "k" ? 0x858989 : 0xf3e3bb,
    );
    ring(r * 0.51, 0xcbc1a9, r).position.x = r;
    if (kind === "k") {
      round(0x625b54, r * 1.77, r, 0.025, r);
      add(
        new T.CylinderGeometry(0.019, 0.041, 0.166, 16),
        0x999999,
        -0.124,
        0.121,
        0,
      ).rotation.z = 0.78;
    } else if (item.use)
      round(
        item.label === "ভাত" ? 0xfffbea : 0x995426,
        r * 1.54,
        r * 0.82,
        0.012,
        r * 0.82,
      );
  } else if (kind === "w") ring(0.19, 0x272321, 0.19);
  else if (kind === "u") {
    add(new T.CylinderGeometry(0.013, 0.016, 0.61, 14), 0x9b6839, 0, 0.31, 0);
    if (item.use === "hoe") pad(0.137, 0.026, 0.147, 0x696655, 0, 0.03, 0.062);
    if (item.use === "broom")
      add(new T.CylinderGeometry(0.023, 0.084, 0.23, 20), 0xc49449, 0, 0.12, 0);
  } else if (kind === "t") {
    for (let i = 0; i < 3; i++)
      pad(0.236, 0.046, 0.172, colors[i + 1], 0, 0.025 + 0.046 * i, 0);
  } else if (kind === "l") {
    round(0x433b39, 0.02, 0.07, 0.02, 0.13);
    round(0x925644, 0.042, 0.07, 0.034, 0.037, 0, 0.034);
  } else pad(0.151, 0.213, 0.078, color, 0, 0.107, 0);
  if (
    ["s", "p", "b", "j", "o"].includes(kind) &&
    ![8, 9, 15].includes(item.id)
  ) {
    let a = document.createElement("canvas");
    a.width = 256;
    a.height = 128;
    let ctx = a.getContext("2d");
    ctx.fillStyle = "#fff1cd";
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = "#99342a";
    ctx.fillRect(0, 0, 256, 36);
    ctx.fillStyle = "white";
    ctx.textAlign = "center";
    ctx.font = "bold 24px sans-serif";
    ctx.fillText("AMAR GRAM", 128, 27);
    ctx.fillStyle = "#234433";
    ctx.font = "bold 42px sans-serif";
    ctx.fillText(item.label, 128, 94, 238);
    let label = add(
      new T.PlaneGeometry(0.128, 0.064),
      0xffffff,
      0,
      0.12,
      kind === "s"
        ? 0.134
        : kind === "b"
          ? 0.063
          : kind === "j"
            ? 0.089
            : kind === "o"
              ? 0.098
              : 0.04,
    );
    label.material.map = new T.CanvasTexture(a);
    label.material.map.colorSpace = T.SRGBColorSpace;
  }
  cache.set(item.id, g);
  return g.clone();
}
