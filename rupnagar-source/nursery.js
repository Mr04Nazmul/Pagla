import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
const library = {},
  loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
for (const [id, url] of Object.entries({
  bananas: "bananas",
  broom: "wooden_broom",
  crate: "wooden_crate_01",
  ginger: "food_ginger_01",
  pot: "brass_pot_01",
  basket: "wicker_basket_01",
  stool: "wooden_stool_02",
  carton: "long_life_food",
  lime: "food_lime_01",
  box: "cardboard_box_01",
  fern: "fern_02",
  grass: "grass_bermuda_01",
  stump: "tree_stump_02",
  bucket: "wooden_bucket_01",
})) {
  loader.load("./" + url + ".glb", ({ scene }) => {
    let parts = [];
    scene.updateMatrixWorld();
    scene.traverse((obj) => {
      if (!obj.isMesh) return;
      const g = obj.geometry.clone();
      for (let attr of ["position", "normal", "uv"]) {
        let raw = g.attributes[attr];
        if (!raw || !raw.normalized) continue;
        let a = new Float32Array(raw.itemSize * raw.count);
        for (let i = 0; i < raw.count; i++)
          for (let k = 0; k < raw.itemSize; k++)
            a[i * raw.itemSize + k] = raw.getComponent(i, k);
        g.setAttribute(attr, new T.BufferAttribute(a, raw.itemSize));
      }
      g.applyMatrix4(obj.matrixWorld);
      let m = obj.material;
      if (m.alphaTest) {
        m = new T.MeshLambertMaterial({
          map: m.map,
          side: T.DoubleSide,
          alphaTest: 0.19,
          color: new T.Color(1.78, 1.85, 1.36),
        });
        m.map.anisotropy = 2;
        m.userData.wind = true;
      }
      g.computeBoundingBox();
      parts.push([g, m, obj.name]);
    });
    if (id === "bananas") parts = parts.slice(0, 1);
    if (id === "carton") parts = parts.slice(0, 1);
    if (!["canopy", "grove", "fern", "grass"].includes(id)) {
      let b = new T.Box3();
      for (let [g] of parts) b.union(g.boundingBox);
      let c = b.getCenter(new T.Vector3());
      for (let [g] of parts) {
        g.translate(-c.x, 0, -c.z);
        g.computeBoundingBox();
      }
    }
    if (id === "fern" || id === "grass")
      for (let [g] of parts) {
        let center = g.boundingBox.getCenter(new T.Vector3());
        g.translate(-center.x, 0, -center.z);
        g.computeBoundingBox();
      }
    library[id] = parts;
  });
}
export function plant(
  put,
  clock,
  id,
  x,
  y,
  z,
  h,
  a = 0,
  tint = 0xffffff,
  width = 1,
) {
  let parts = library[id];
  if (!parts) return false;
  if (id === "grass" || id === "fern")
    parts = [parts[Math.floor(Math.abs(x * 53 + z * 88)) % parts.length]];
  const bounds = new T.Box3();
  for (const [g] of parts) bounds.union(g.boundingBox);
  const k = h / Math.max(0.02, bounds.max.y - bounds.min.y);
  for (const [g, m] of parts) {
    if (m.userData.wind) {
      m.onBeforeCompile = (s) => {
        s.fragmentShader = s.fragmentShader.replace(
          "#include <opaque_fragment>",
          `
 #if NUM_DIR_LIGHTS > 0
 float thin=max(0.,dot(-normal,directionalLights[0].direction));
 outgoingLight+=diffuseColor.rgb*directionalLights[0].color*vec3(.059,.054,.023)*pow(thin,1.65);
 #endif
 #include <opaque_fragment>`,
        );
        s.uniforms.windClock = clock;
        s.vertexShader =
          "uniform float windClock;\n" +
          s.vertexShader.replace(
            "#include <begin_vertex>",
            "#include <begin_vertex>\ntransformed.x+=.012*position.y*sin(1.4*windClock+position.z*2.+instanceMatrix[3].x);",
          );
      };
    }
    put(
      g,
      m,
      m.userData.wind ? tint : 0xffffff,
      x,
      y - bounds.min.y * k,
      z,
      k * width,
      k,
      k * width,
      0,
      a,
    );
  }
  return true;
}
// Curved pinnate fronds with separate folded leaflets.
export function pinna() {
  let p = [],
    uv = [],
    c = [],
    seed = 123;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function tri(a, b, d, v) {
    for (let point of [a, b, d]) {
      p.push(...point);
      uv.push(point[0], point[2]);
      c.push(v, v, v * 0.78);
    }
  }
  function spine(t, x = 0) {
    return [x, t * 0.46 - t * t * 0.84, t];
  }
  for (let j = 0; j < 63; j++) {
    let t = j / 63,
      l = 0.009 * (1 - t) + 0.002;
    tri(spine(t, -l), spine(t, l), spine(t + 0.025, l), 1.6);
    tri(spine(t, -l), spine(t + 0.025, -l), spine(t + 0.025, l), 1.4);
    for (let sign of [-1, 1]) {
      let a = spine(t),
        b = spine(t + 0.022),
        w = (0.075 + rand() * 0.066) * Math.sin(Math.PI * t) ** 0.49 * sign;
      let d = [w, a[1] - 0.042 - rand() * 0.098, t + 0.07 + rand() * 0.09],
        v = 0.65 + rand() * 0.7;
      let m = [w * 0.7, a[1] - 0.03, t + 0.07];
      tri(a, b, m, v);
      tri(m, b, d, v * 0.8);
      tri(a, m, d, v * 0.62);
    }
  }
  let g = new T.BufferGeometry();
  for (let [k, v, n] of [
    ["position", p, 3],
    ["uv", uv, 2],
    ["color", c, 3],
  ])
    g.setAttribute(k, new T.Float32BufferAttribute(v, n));
  g.computeVertexNormals();
  return g;
}
