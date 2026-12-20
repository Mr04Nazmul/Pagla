import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
const { cos, sin, PI, pow, abs, sign } = Math,
  tau = 2 * PI,
  memo = new Map();
const ink = ["#b41c19", "#11643b", "#154283"];
function paint(id, kind) {
  const c = document.createElement("canvas");
  c.width = 768;
  c.height = 512;
  const x = c.getContext("2d"),
    accent = ink[kind],
    cream = "#fff0ca";
  const rect = (color, a, b, w, h) => {
    x.fillStyle = color;
    x.fillRect(a, b, w, h);
  };
  const oval = (color, a, b, w, h, r = 0) => {
    x.fillStyle = color;
    x.beginPath();
    x.ellipse(a, b, w, h, r, 0, tau);
    x.fill();
  };
  const text = (str, y, size, color) => {
    x.font = "bold " + size + 'px "Noto Sans Bengali", sans-serif';
    x.textAlign = "center";
    x.fillStyle = color;
    x.fillText(str, 384, y, 704);
  };
  const wheat = (u, v, r) => {
    x.save();
    x.translate(u, v);
    x.rotate(r);
    rect("#8a6520", -3, -114, 6, 160);
    for (let i = 0; i < 6; i++)
      for (let d of [-1, 1]) oval("#db9929", d * 14, -i * 20, 10, 21, d * 0.81);
    x.restore();
  };
  if (id < 2) {
    const fg = id ? "#701220" : "#145629";
    for (let i of [12, 33, 475, 496])
      rect(i === 33 || i === 475 ? "#b91e29" : fg, 0, i, 768, 10);
    for (let i of [0, 1]) {
      x.strokeStyle = i ? fg : "#b91e29";
      x.lineWidth = 9;
      x.beginPath();
      x.roundRect(79 + i * 14, 74 + i * 14, 610 - i * 28, 238 - i * 28, 81);
      x.stroke();
    }
    text(id ? "ডাল" : "চাল", 254, 172, fg);
    if (id) {
      oval(fg, 393, 389, 126, 59);
      oval("#e7a15a", 393, 364, 122, 34);
      for (let i = 0; i < 110; i++)
        oval(
          i % 2 ? "#bf491c" : "#eb7423",
          393 + 103 * cos(i * 8) * sin(i),
          362 + 26 * sin(i * 8) * sin(i),
          8,
          6,
        );
    } else
      for (let i = -5; i <= 5; i++) {
        x.strokeStyle = fg;
        x.lineWidth = 9;
        x.beginPath();
        x.moveTo(420 + i * 9, 379);
        x.lineTo(420 + i * 45, 458);
        x.stroke();
      }
    wheat(191, 424, 0.63);
    wheat(575, 424, -0.63);
  } else {
    rect(cream, 0, 0, 768, 512);
    for (let i of [6, 483]) rect("#dba735", 0, i, 768, 22);
    if ([5, 174].includes(id)) {
      oval(accent, 384, 259, 388, 224);
      text("পাউরুটি", 314, 131, cream);
      wheat(384, 153, 1.5);
    } else if ([4, 172, 173].includes(id)) {
      rect(accent, 0, 94, 768, 253);
      oval(accent, 384, 208, 290, 169);
      text("বিস্কুট", 272, 150, cream);
      for (let d of [-1, 1]) {
        oval("#bc6b17", 384 + d * 69, 408, 92, 74);
        oval("#e6a54a", 384 + d * 69, 401, 85, 67);
        for (let j = 0; j < 9; j++)
          oval(
            "#8e5119",
            385 + d * 69 + 56 * cos(j * 0.7),
            400 + 43 * sin(j * 0.7),
            5,
            5,
          );
      }
    } else {
      oval(accent, 384, 96, 190, 68);
      text(["সুবর্ণ", "গ্রামবাংলা", "প্রভাত"][kind], 121, 66, cream);
      rect(accent, 0, 179, 768, 140);
      text("সয়াবিন তেল", 281, 92, cream);
      text(["৫০০ মিলি", "২ লিটার", "১ লিটার"][kind], 421, 62, accent);
      wheat(138, 435, 0.63);
      wheat(630, 435, -0.63);
    }
  }
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
function textile() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d"),
    im = ctx.createImageData(128, 128);
  for (let i = 0; i < 16384; i++) {
    const a = i % 128,
      b = i >> 7,
      v = 202 + 30 * sin((a * PI) / 4) * sin((b * PI) / 4) + 13 * cos(i * 1.78);
    im.data.set([v, v, v, 255], 4 * i);
  }
  ctx.putImageData(im, 0, 0);
  const t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.repeat.set(10, 4);
  return t;
}
export function pantry(id, detail = false) {
  const k = id + ":" + detail;
  if (memo.has(k)) return memo.get(k).clone();
  const g = new T.Group(),
    kind = [170, 4, 5].includes(id) ? 0 : [2, 173].includes(id) ? 2 : 1;
  const n = detail ? 80 : 28;
  function add(geo, color, props = {}) {
    const m = new T.Mesh(
      geo,
      new T.MeshStandardMaterial({ color, roughness: 0.67, ...props }),
    );
    if (props.depthWrite === false) {
      m.material.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <opaque_fragment>",
          `
 float edge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.);
 float strip=pow(max(0.,dot(normal,normalize(vec3(-.55,.15,.83)))),48.);
 float shine=edge*.85+strip*.58;
 diffuseColor.a=min(.94,diffuseColor.a+shine);
 outgoingLight=mix(vec3(.24,.235,.21)+outgoingLight*.17,vec3(.97,.99,1.),clamp(shine*1.6,0.,1.));
 #include <opaque_fragment>`,
        );
      };
    }
    g.add(m);
    return m;
  }
  function lathe(path, color, props = {}, deform) {
    const geo = new T.LatheGeometry(
      path.map((v) => new T.Vector2(...v)),
      n,
    );
    if (deform) {
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const [x, y, z] = deform(
          p.getX(i),
          p.getY(i),
          p.getZ(i),
          (Math.floor(i / path.length) * tau) / n,
        );
        p.setXYZ(i, x, y, z);
      }
      geo.computeVertexNormals();
    }
    return add(geo, color, props);
  }
  function label(radius, y, h, arc, flat = false) {
    const geo = flat
      ? new T.PlaneGeometry(arc, h)
      : new T.CylinderGeometry(radius, radius, h, 40, 1, true, -arc / 2, arc);
    const m = add(geo, 0xffffff, {
      map: paint(id, kind),
      transparent: id < 2,
      alphaTest: 0.45,
    });
    m.position.set(0, y, flat ? radius : 0);
  }
  function batch(arr, color) {
    const geo = mergeGeometries(arr);
    arr.forEach((a) => a.dispose());
    return add(geo, color);
  }
  const clear = {
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    roughness: 0.13,
  };
  if (id <= 1) {
    const cloth = textile();
    const body = lathe(
      [
        [0, 0],
        [0.092, 0],
        [0.105, 0.008],
        [0.106, 0.028],
        [0.099, 0.05],
        [0.1, 0.09],
        [0.098, 0.13],
        [0.102, 0.163],
        [0.099, 0.197],
        [0.102, 0.222],
        [0.094, 0.238],
        [0.098, 0.249],
        [0.106, 0.251],
        [0.108, 0.263],
        [0.101, 0.274],
        [0.088, 0.275],
        [0.083, 0.267],
        [0.083, 0.244],
      ],
      id ? 0xcf995f : 0xfffcf4,
      { map: cloth, bumpMap: cloth, bumpScale: 0.0016, side: T.DoubleSide },
      (x, y, z, a) => {
        const f =
          1 +
          0.017 * sin(11 * a + y * 41) +
          0.018 * cos(7 * a - y * 51) +
          0.052 * cos(4 * a) * Math.exp(-y * 39);
        return [
          x * f,
          y + 0.004 * sin(6 * a + y * 33) * Math.min(1, y * 16),
          z * f,
        ];
      },
    );
    label(0.107, 0.128, 0.207, 2.53);
    lathe(
      [
        [0, 0.303],
        [0.039, 0.294],
        [0.07, 0.278],
        [0.087, 0.258],
      ].reverse(),
      id ? 0xe5712b : 0xffe4b2,
    );
    const grain = [];
    for (let j = 0; j < (detail ? 1050 : 76); j++) {
      let f = Math.sqrt((j + 0.5) / (detail ? 1050 : 76)),
        a = j * 2.39996;
      grain.push(
        new T.SphereGeometry(1, 6, 4)
          .scale(id ? 0.0036 : 0.0019, 0.002, id ? 0.0036 : 0.005)
          .rotateY(j * 3.8)
          .translate(
            0.086 * f * cos(a),
            0.305 - 0.046 * f ** 1.62 + 0.0017 * sin(j * 5),
            0.086 * f * sin(a),
          ),
      );
    }
    batch(grain, id ? 0xff8639 : 0xffefd0);
    if (id) g.scale.set(0.86, 0.76, 0.86);
  } else if ([2, 170, 171].includes(id)) {
    const path = [
      [0, 0],
      [0.059, 0],
      [0.066, 0.008],
      [0.066, 0.02],
      [0.063, 0.024],
      [0.067, 0.031],
      [0.066, 0.045],
      [0.063, 0.05],
      [0.067, 0.056],
      [0.067, 0.173],
      [0.063, 0.178],
      [0.067, 0.183],
      [0.067, 0.195],
      [0.063, 0.2],
      [0.067, 0.205],
      [0.065, 0.218],
      [0.026, 0.265],
      [0.023, 0.272],
      [0.023, 0.287],
    ];
    lathe(path, 0xffde66, { ...clear, opacity: 0.26 });
    lathe(
      [
        ...path.slice(0, -3).map(([r, y]) => [r * 0.951, y * 0.98 + 0.003]),
        [0.038, 0.244],
        [0.022, 0.267],
        [0, 0.267],
      ],
      0xffbd14,
      { roughness: 0.22, metalness: 0.14 },
    );
    lathe(
      [
        [0, 0.276],
        [0.026, 0.276],
        [0.026, 0.298],
        [0.024, 0.301],
        [0, 0.301],
      ],
      ink[kind],
      { roughness: 0.35 },
    );
    label(0.068, 0.116, 0.11, 2.77);
    if (id === 171)
      add(
        new T.TubeGeometry(
          new T.CatmullRomCurve3(
            [
              [0.023, 0.268, 0],
              [0.078, 0.259, 0],
              [0.08, 0.193, 0],
              [0.061, 0.183, 0],
            ].map((p) => new T.Vector3(...p)),
          ),
          18,
          0.009,
          10,
        ),
        ink[kind],
      );
    const f = id === 170 ? 0.77 : id === 171 ? 1.1 : 1;
    g.scale.set(f, f, f);
  } else if ([4, 172, 173].includes(id)) {
    const r = 0.092;
    lathe(
      [
        [0, 0],
        [0.08, 0],
        [r, 0.009],
        [r, 0.016],
        [r - 0.002, 0.02],
        [r, 0.025],
        [r, 0.207],
        [0.09, 0.221],
        [0.079, 0.234],
        [0.079, 0.246],
        [0, 0.246],
      ],
      0xfdfdff,
      clear,
    );
    lathe(
      [
        [0, 0.24],
        [0.083, 0.24],
        [0.083, 0.264],
        [0.078, 0.268],
        [0, 0.268],
      ],
      ink[kind],
      { roughness: 0.32 },
      (x, y, z, a) => [
        x * (1 + 0.013 * cos(34 * a)),
        y,
        z * (1 + 0.013 * cos(34 * a)),
      ],
    );
    const cookies = [],
      chips = [];
    for (let l = 0; l < 7; l++)
      for (let j = 0; j < 3; j++) {
        let a = (j * tau) / 3 + 0.3 * l;
        let cookie =
          id === 172
            ? new RoundedBoxGeometry(0.06, 0.023, 0.053, 1, 0.006)
            : new T.CylinderGeometry(0.034, 0.034, 0.023, 16);
        const mat = new T.Matrix4().makeRotationFromEuler(
          new T.Euler(0.24 * sin(l + j), a, 0.21 * cos(a)),
        );
        mat.setPosition(0.044 * cos(a), 0.023 + l * 0.031, 0.044 * sin(a));
        cookies.push(cookie.applyMatrix4(mat));
        if (detail)
          for (let chip = 0; chip < 8; chip++) {
            const angle = chip * 0.785;
            chips.push(
              new T.SphereGeometry(id === 173 ? 0.004 : 0.0017, 6, 4)
                .translate(0.022 * cos(angle), 0.011, 0.022 * sin(angle))
                .applyMatrix4(mat),
            );
          }
      }
    if (chips.length) batch(chips, 0x743b15);
    batch(cookies, id === 173 ? 0xb77137 : 0xe3a04b);
    label(0.093, 0.131, 0.106, 2.74);
    if (id === 172) g.scale.set(1.13, 0.77, 1.13);
  } else {
    const slices = [];
    if (id === 5) {
      for (let j = 0; j < 11; j++)
        slices.push(
          new RoundedBoxGeometry(0.017, 0.123, 0.114, 2, 0.008).translate(
            (j - 5) * 0.018,
            0.064,
            0,
          ),
        );
      batch(slices, 0xda873f);
      for (let d of [-1, 1])
        add(
          new RoundedBoxGeometry(0.002, 0.105, 0.098, 2, 0.001),
          0xffdeaa,
        ).position.set(d * 0.099, 0.064, 0);
    } else {
      const bread = add(new T.SphereGeometry(1, 24, 20), 0xd88333);
      bread.scale.set(0.082, 0.113, 0.07);
      bread.position.y = 0.113;
      for (let j = -1; j <= 1; j++) {
        let cut = add(new T.SphereGeometry(1, 18, 8), 0xefba74);
        cut.position.set(0, 0.12 + j * 0.047, 0.059);
        cut.scale.set(0.056, 0.008, 0.014);
        cut.rotation.z = 0.34;
      }
    }
    const h = id === 5 ? 0.14 : 0.218;
    lathe(
      [
        [0, 0],
        [1, 0.001],
        [1, 0.027],
        [1, h * 0.63],
        [0.98, h * 0.94],
        [0.74, h + 0.01],
        [0.1, h + 0.041],
        [0.1, h + 0.05],
        [0.58, h + 0.102],
      ],
      0xfffaff,
      { ...clear, side: T.DoubleSide },
      (x, y, z, a) => {
        const q = id === 5 ? 0.34 : 0.88,
          f = 1 + 0.064 * cos(19 * a + y * 33);
        return [
          sign(x) * pow(abs(x), q) * (id === 5 ? 0.107 : 0.087) * f,
          y + 0.002 * sin(a * 23 + y * 61),
          sign(z) * pow(abs(z), q) * (id === 5 ? 0.061 : 0.076) * f,
        ];
      },
    );
    lathe(
      [
        [0.014, h + 0.041],
        [0.014, h + 0.05],
      ],
      id === 5 ? 0xcc1612 : 0xbd8938,
    );
    if (id === 5) label(0.065, 0.069, 0.076, 0.179, true);
    else label(0.08, 0.115, 0.084, 2.2);
  }
  memo.set(k, g);
  return g.clone();
}
let renderer;
export function inspectPack(id, host) {
  if (!host) return;
  renderer ??= new T.WebGLRenderer({ alpha: true, antialias: true });
  const view = renderer.domElement;
  renderer.setSize(680, 440, false);
  host.append(view);
  view.style.cssText =
    "display:block;width:100%;height:clamp(180px,40vh,320px);touch-action:none;cursor:grab;background:radial-gradient(#fffdf7,#cfcac0);border-radius:16px";
  const scene = new T.Scene(),
    model = pantry(id, true);
  const b = new T.Box3().setFromObject(model, true),
    center = b.getCenter(new T.Vector3()),
    size = b.getSize(new T.Vector3());
  const h = Math.max(size.y * 1.23, size.x * 1.06);
  const cam = new T.OrthographicCamera(
    -h * 0.77,
    h * 0.77,
    h * 0.5,
    -h * 0.5,
    0.001,
    5,
  );
  cam.position.set(0, 0.22, 1);
  cam.lookAt(0, 0, 0);
  const rig = new T.Group();
  model.position.sub(center);
  rig.add(model);
  scene.add(rig);
  scene.add(new T.HemisphereLight(0xfffafa, 0xffe1cd, 1.32));
  for (let [x, y, z, p] of [
    [-3, 4, 3, 1.83],
    [2, 2, -3, 3.8],
    [3, 1, 1, 0.7],
  ]) {
    const l = new T.DirectionalLight(0xffffff, p);
    l.position.set(x, y, z);
    scene.add(l);
  }
  const draw = () => {
    let ratio = view.clientWidth / view.clientHeight;
    cam.left = (-h * ratio) / 2;
    cam.right = -cam.left;
    cam.updateProjectionMatrix();
    renderer.render(scene, cam);
  };
  rig.rotation.y = -0.14;
  let start;
  view.onpointerdown = (e) => {
    view.setPointerCapture(e.pointerId);
    start = [e.clientX, e.clientY];
  };
  view.onpointermove = (e) => {
    if (!start) return;
    rig.rotation.y += (e.clientX - start[0]) * 0.015;
    rig.rotation.x = T.MathUtils.clamp(
      rig.rotation.x + (e.clientY - start[1]) * 0.012,
      -1,
      1,
    );
    start = [e.clientX, e.clientY];
    draw();
  };
  view.onlostpointercapture = () => (start = null);
  draw();
}
