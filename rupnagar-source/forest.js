import {canopyModels} from "./delta.js"
import {rise} from './nature.js'
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import stock from "./grove.js";
import shape from "./shapes.json";
const glb = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const groups = [],
  temp = new T.Object3D(),
  color = new T.Color();
export function prepareForest(scene, clock) {
  horizonGrove(scene);
  canopyModels(scene,clock,stock,groups)
  for (let asset of [...new Set(stock.map((t) => t.asset))]) {
    let trees = stock.filter((t) => t.asset === asset);
    for (let level = 1; level <= 2; level++) {
      let id = asset + "-" + level + ".glb";
      glb.load("./library/" + id, ({ scene: root }) => {
        root.updateMatrixWorld();
        const parts = [];
        root.traverse((o) => {
          if (!o.isMesh) return;
          const m = o.material;
          if (m.alphaTest) {
            m.side = T.DoubleSide;
            m.alphaTest = 0.26;
            m.onBeforeCompile = (s) => {
              s.uniforms.foliageTime = clock;
              s.vertexShader =
                "uniform float foliageTime;\n" +
                s.vertexShader.replace(
                  "#include <project_vertex>",
                  `#include <project_vertex>
       float localPhase=dot(instanceMatrix[3].xz,vec2(.13,.31));
       float bendWave=.72*sin(1.36*foliageTime+localPhase+position.y*6.)+.38*sin(.74*foliageTime+localPhase*.49+position.x);
       mvPosition.xyz+=(viewMatrix*vec4(.034*bendWave,.012*bendWave,0.,0.)).xyz;
       gl_Position=projectionMatrix*mvPosition;`,
                );
              s.fragmentShader = s.fragmentShader.replace(
                "#include <opaque_fragment>",
                `#if NUM_DIR_LIGHTS > 0
        outgoingLight+=diffuseColor.rgb*directionalLights[0].color*.142*max(0.,-dot(normal,directionalLights[0].direction));
        #endif
        #include <opaque_fragment>`,
              );
            };
          }
          const batch = new T.InstancedMesh(o.geometry, m, trees.length);
          batch.name = "stand/" + id + "/" + m.name;
          batch.count = 0;
          batch.frustumCulled = false;
          batch.castShadow = level < 2;
          batch.receiveShadow = true;
          if (m.alphaTest)
            batch.customDepthMaterial = new T.MeshDepthMaterial({
              depthPacking: T.RGBADepthPacking,
              map: m.map,
              alphaTest: 0.27,
              side: T.DoubleSide,
            });
          batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
          scene.add(batch);
          parts.push({ batch, source: o.matrixWorld.clone() });
        });
        groups.push({ trees, parts, level, metrics: shape[id] });
      });
    }
  }
}
const mvp = new T.Matrix4(),
  frustum = new T.Frustum(),
  sphere = new T.Sphere();
export function streamForest(cam, q) {
  cam.updateMatrixWorld();
  frustum.setFromProjectionMatrix(
    mvp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
  );
  const { x, y, z } = cam.position;
  const high = [7, 12, 18, 23, 28][q],
    mid = high * 2.15;
  for (let { trees, parts, level, metrics } of groups) {
    let n = 0;
    for (let t of trees) {
      const d = Math.hypot(x - t.x, z - t.z, y - 5);
      if (
        (d < high ? 0 : d < mid ? 1 : d < 55 + q * 26 ? 2 : 3) !== level ||
        d > Math.max((q ? 175 : 94) + q * 66, y * 3.5)
      )
        continue;
      sphere.center.set(t.x, 2 + rise(t.x,t.z) + t.height * 0.5, t.z);
      sphere.radius = t.radius + t.height * 0.56;
      if (y < 500 && d > 25 && !frustum.intersectsSphere(sphere)) continue;
      let s = t.height / metrics.height;
      temp.position.set(t.x, 1.94 + rise(t.x,t.z) - metrics.min[1] * s, t.z);
      temp.scale.setScalar(s);
      if (level === 3) temp.scale.y *= 0.92 + 0.16 * Math.sin(t.rotation);
      temp.rotation.y = t.rotation;
      temp.updateMatrix();
      color.setRGB(
        0.82 + 0.16 * Math.sin(t.z),
        0.98 + 0.18 * Math.cos(t.x),
        0.76,
      );
      for (let { batch, source } of parts) {
        batch.setMatrixAt(n, mvp.multiplyMatrices(temp.matrix, source));
        batch.setColorAt(n, color);
      }
      n++;
    }
    for (let { batch } of parts) {
      batch.visible = n > 0;
      batch.count = n;
      if (n) {
        batch.instanceMatrix.needsUpdate = true;
        batch.instanceColor.needsUpdate = true;
      }
    }
  }
}

// Distant tree silhouettes use a branching scaffold and irregular clusters.
// A single vertex-coloured mesh replaces three material passes beyond the LOD ring.
function horizonGrove(scene) {
  const p = [],
    c = [],
    uv = [];
  // Alpha-cut leaf sprays on oblique planes at multiple branch tips.
  const atlas = document.createElement("canvas");
  atlas.width = atlas.height = 256;
  const ctx = atlas.getContext("2d");
  let seed = 51;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 1100; i++) {
    const t = random() * Math.PI * 2,
      r = Math.sqrt(random()) * (0.82 + 0.14 * Math.cos(t * 7));
    const x = 128 + 117 * r * Math.cos(t),
      y = 128 + 117 * r * Math.sin(t);
    const v = Math.floor(111 + random() * 82 + 54 * (1 - y / 256));
    ctx.fillStyle = "rgb(" + v + "," + v + "," + v + ")";
    ctx.beginPath();
    ctx.ellipse(x, y, 4 + random() * 8, 2 + random() * 5, t, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "white";
  ctx.fillRect(122, 122, 12, 12);
  function face(a, b, d, col, coords) {
    const rgb = new T.Color(col);
    for (const v of [a, b, d]) {
      p.push(...v);
      c.push(...rgb.toArray());
    }
    uv.push(...(coords || [0.5, 0.5, 0.5, 0.5, 0.5, 0.5]));
  }
  function stem(a, b, r) {
    for (let i = 0; i < 4; i++) {
      const point = (t) => [
        a[0] + r * Math.cos(t),
        a[1],
        a[2] + r * Math.sin(t),
      ];
      face(
        point((i * Math.PI) / 2),
        point(((i + 1) * Math.PI) / 2),
        b,
        0x644b35,
      );
    }
  }
  stem([0, 0, 0], [0.02, 0.76, 0], 0.041);
  for (let i = 0; i < 14; i++) {
    const a = i * 2.399,
      r = 0.34 * Math.sqrt(i / 14);
    const x = r * Math.cos(a),
      z = r * Math.sin(a),
      y = 0.81 - r * 0.72 + 0.11 * random();
    stem([0, 0.26 + random() * 0.14, 0], [x, y, z], 0.02);
    for (let k = 0; k < 3; k++) {
      const t = a + k * 2.094,
        h = k === 2 ? 0.32 : 1;
      const pt = (u, v) => [
        x + 0.253 * (u * Math.cos(t) - v * (1 - h) * Math.sin(t)),
        y + 0.205 * v * h,
        z + 0.253 * (u * Math.sin(t) + v * (1 - h) * Math.cos(t)),
      ];
      const color = [0x739943, 0x527c31, 0x80a64e, 0x679347][(k + i) % 4];
      face(pt(-1, -1), pt(-1, 1), pt(1, 1), color, [0, 0, 0, 1, 1, 1]);
      face(pt(-1, -1), pt(1, 1), pt(1, -1), color, [0, 0, 1, 1, 1, 0]);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  const batch = new T.InstancedMesh(
    g,
    new T.MeshLambertMaterial({
      side: T.DoubleSide,
      vertexColors: true,
      map: new T.CanvasTexture(atlas),
      emissive:0x0b1604, alphaTest: 0.38,
    }),
    stock.length,
  );
  batch.name = "stand/horizon";
  batch.frustumCulled = false;
  batch.count = 0;
  scene.add(batch);
  groups.push({
    trees: stock,
    parts: [{ batch, source: new T.Matrix4() }],
    level: 3,
    metrics: { height: 1, min: [0, 0, 0] },
  });
}
