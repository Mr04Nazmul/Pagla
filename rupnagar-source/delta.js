import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

export const grasses = {},
  roads = {};
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
if (typeof document !== "undefined") {
  loader.load("./delta-blades.glb", ({ scene }) =>
    scene.traverse((o) => {
      if (!o.isMesh) return;
      const g = (grasses[o.name] = o.geometry),
        p = g.attributes.position;
      if (!g.attributes.color) {
        const rgb = [],
          uv = [];
        for (let i = 0; i < p.count; i++) {
          const t = T.MathUtils.clamp(
            p.getY(i) / (o.name === "Dhan" ? 1 : 0.3),
            0,
            1,
          );
          rgb.push(0.37 + 0.72 * t, 0.44 + 0.59 * t, 0.36 + 0.45 * t);
          uv.push(p.getX(i), t);
        }
        g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
        g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
      }
    }),
  );
  loader.load("./lanes.glb", ({ scene }) =>
    scene.traverse((o) => {
      if (o.isMesh) roads[o.name] = o.geometry;
    }),
  );
}

// Slice Blender's indexed road into local surfaces so Rapier can sleep distant stretches.
export function roadSections(scene, r, mat) {
  const g = roads[r.id];
  if (!g) return false;
  const ids = g.index.array,
    uv = g.attributes.uv;
  for (let start = 0; start < ids.length; start += 48 * 40) {
    const end = Math.min(ids.length, start + 48 * 40);
    const indices = [],
      positions = [],
      normals = [],
      tex = [],
      side = [],
      seen = new Map();
    for (let j = start; j < end; j++) {
      const i = ids[j];
      if (!seen.has(i)) {
        seen.set(i, seen.size);
        for (const [attr, arr] of [
          [g.attributes.position, positions],
          [g.attributes.normal, normals],
        ])
          arr.push(attr.getX(i), attr.getY(i), attr.getZ(i));
        tex.push(uv.getX(i), uv.getY(i));
        side.push((6 * uv.getX(i)) / r.width - 1);
      }
      indices.push(seen.get(i));
    }
    const chunk = new T.BufferGeometry();
    for (const [name, data, n] of [
      ["position", positions, 3],
      ["normal", normals, 3],
      ["uv", tex, 2],
      ["verge", side, 1],
    ])
      chunk.setAttribute(name, new T.Float32BufferAttribute(data, n));
    chunk.setIndex(indices);
    const mesh = new T.Mesh(chunk, mat);
    mesh.name = "road";
    mesh.userData.siteID = r.id;
    mesh.userData.preserve = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
  }
  delete roads[r.id];
  return true;
}

export function canopyModels(scene, time, stock, groups) {
  const texture = (id, color = true) => {
    const t = new T.TextureLoader().load("./" + id);
    if (color) t.colorSpace = T.SRGBColorSpace;
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  };
  const wood = new T.MeshStandardMaterial({
    map: texture("bark_brown_01_diff.jpg"),
    normalMap: texture("bark_brown_01_nor_gl.jpg", false),
    roughnessMap: texture("bark_brown_01_rough.jpg", false),
    vertexColors: true,
    side: T.DoubleSide,
  });
  const foliage = ["delta-leaves.png", "delta-spray.png"].map((name) => {
    const mat = new T.MeshLambertMaterial({
      map: texture(name),
      vertexColors: true,
      alphaTest: 0.36,
      side: T.DoubleSide,
    });
    mat.onBeforeCompile = (s) => {
      s.uniforms.gust = time;
      s.vertexShader =
        "uniform float gust;\n" +
        s.vertexShader.replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
       vec2 loc=instanceMatrix[3].xz+position.xz;
       float air=.021*sin(dot(loc,vec2(.52,.32))+gust*1.6)+.009*sin(gust*3.15+loc.x*1.3+position.y);
       transformed.x+=air;transformed.y+=air*.28;`,
        );
      s.fragmentShader = s.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
       #if NUM_DIR_LIGHTS > 0
       outgoingLight+=.19*diffuseColor.rgb*directionalLights[0].color*max(0.,-dot(normal,directionalLights[0].direction));
       #endif
       #include <opaque_fragment>`,
      );
    };
    return mat;
  });
  loader.load("./grove2.glb", ({ scene: root }) => {
    const selected = new Map();
    stock.forEach((t, i) => {
      const species =
        t.group === "orchard"
          ? i % 3 === 1
            ? "Jackfruit"
            : "Mango"
          : t.height < 4
            ? "Bush"
            : t.height > 9 && i % 4 === 0
              ? "Banyan"
              : ["Neem", "Mango", "Jackfruit"][i % 3];
      const key = species + (Math.floor(t.rotation * 17) & 1);
      if (!selected.has(key)) selected.set(key, []);
      selected.get(key).push(t);
    });
    for (const [id, trees] of selected) {
      const parts = [];
      for (const kind of ["Wood", "Leaf"]) {
        const geom = root.getObjectByName(id + kind).geometry;
        const m = kind === "Wood" ? wood : foliage[+id.startsWith("Neem")];
        const batch = new T.InstancedMesh(geom, m, trees.length);
        batch.name = "stand/Delta " + id + kind;
        batch.count = 0;
        batch.frustumCulled = false;
        batch.castShadow = batch.receiveShadow = true;
        batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
        scene.add(batch);
        parts.push({ batch, source: new T.Matrix4() });
      }
      const bounds = parts[1].batch.geometry.boundingBox;
      groups.push({
        trees,
        parts,
        level: 0,
        metrics: { height: bounds.max.y, min: [0, 0, 0] },
        native: true,
      });
    }
  });
}
