import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

export const kit = {};
if (typeof document !== "undefined")
  new GLTFLoader().load(
    "./rural-kit.glb",
    ({ scene }) => {
      scene.traverse((o) => {
        if (o.isMesh) kit[o.name] = o.geometry;
      });
      kit.Baluster?.translate(0, -0.325, 0).scale(1 / 0.06, 1 / 0.65, 1 / 0.06);
      kit.Shutter?.scale(1 / 0.09, 1 / 1.4, 1 / 0.53);
      kit.Bansh?.translate(0, -1.29, 0).scale(10, 1 / 2.58, 10);
    },
    undefined,
    () => console.warn("Rural mesh fallback"),
  );

// Repeat the masonry finish at a constant physical scale, including on reveals.
export function worn(material, size) {
  const m = material.clone();
  m.userData.preserve = true;
  m.customProgramCacheKey = () => "masonry" + size;
  m.onBeforeCompile = (s) => {
    s.vertexShader =
      "varying vec3 facade;\n" +
      s.vertexShader.replace(
        "#include <uv_vertex>",
        `
 #include <uv_vertex>
 facade=(instanceMatrix*vec4(position,1.)).xyz;
 vec3 span=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
 vec2 metres=abs(normal.z)>.5?span.xy:abs(normal.x)>.5?span.zy:span.xz;
 vec2 tiled=uv*metres/${size.toFixed(2)};
 vMapUv=tiled;
 vNormalMapUv=tiled;
 vRoughnessMapUv=tiled;
 vAoMapUv=tiled;
 vMetalnessMapUv=tiled;
 vDisplacementMapUv=tiled;`,
      );
    s.fragmentShader =
      "varying vec3 facade;\n" +
      s.fragmentShader.replace(
        "#include <map_fragment>",
        `
 #include <map_fragment>
 vec2 coord=vec2(facade.x+facade.z,facade.y);
 float patchiness=texture2D(map,coord*.19).g;
 float stain=1.-smoothstep(2.05,2.45+.48*patchiness,facade.y);
 diffuseColor.rgb*=mix(vec3(1.),vec3(.49,.51,.32),stain)*(.81+.37*patchiness);`,
      );
  };
  return m;
}
export function gamcha(time) {
  const g = new T.PlaneGeometry(0.9, 1, 30, 12),
    p = g.attributes.position,
    colors = [];
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i),
      v = 0.5 - p.getY(i);
    p.setXYZ(
      i,
      u * (0.94 + 0.06 * v),
      -v - 0.045 * Math.cos(u * 5),
      0.05 * Math.sin(u * 25 + v) * (0.34 + v) + 0.04 * v,
    );
    const stripe = Math.abs(u) > 0.37 || v > 0.83;
    colors.push(...(stripe ? [0.34, 0.31, 0.28] : [1, 1, 1]));
  }
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  const m = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 1,
    side: T.DoubleSide,
  });
  m.onBeforeCompile = (s) => {
    s.uniforms.gust = time;
    s.vertexShader =
      "uniform float gust;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
 float phase=dot(instanceMatrix[3].xz,vec2(2.3,.67));
 transformed.z+=position.y*position.y*(.076*sin(phase+gust*1.64)+.031*sin(phase*.3+gust*3.5+position.x*7.));`,
      );
  };
  return { g, m };
}

// Blend only the rendered shoulder. Preserve the walkable collision slab.
export function yard(src) {
  const m = src.clone();
  m.userData.preserve = true;
  m.onBeforeCompile = (s) => {
    s.vertexShader =
      "varying vec2 localEdge; varying vec2 groundXZ;\n" +
      s.vertexShader.replace(
        "#include <uv_vertex>",
        `
  #include <uv_vertex>
  groundXZ=(instanceMatrix*vec4(position,1.)).xz;
  localEdge=position.xz;
  vMapUv=groundXZ*.32;
  vNormalMapUv=vMapUv;
  vAoMapUv=vMapUv;
  vRoughnessMapUv=vMapUv;`,
      );
    s.fragmentShader =
      "varying vec2 localEdge; varying vec2 groundXZ;\n" +
      s.fragmentShader.replace(
        "#include <map_fragment>",
        `
  #include <map_fragment>
  vec3 fine=texture2D(map,groundXZ*1.4).rgb;
  float mask=abs(localEdge.x)+.075*(fine.r-.26)+.024*sin(groundXZ.x*3.+groundXZ.y*2.);
  if(mask>.482 || localEdge.y>.477+.034*fine.r)discard;
  float trail=abs(abs(localEdge.x+.017*sin(groundXZ.y+groundXZ.x))-.245);
  diffuseColor.rgb*=vec3(1.03,1.24,1.46)*(.82+fine.g*.55+.16*smoothstep(.012,.064,trail));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.104,.13,.045),.69*smoothstep(.34,.48,mask));`,
      );
  };
  return m;
}

// Keep the centre doorway fixed. Stretch only the two window bays to fit
// the measured parcel, retaining the eave overhang at both ends.
const shells = [{}, {}];
export function homestead(width) {
  if (!shells.every((set) => set.Cladding && set.Seam && set.Joinery)) return;
  const parts = {};
  for (const name of ["Cladding", "Seam", "Joinery"]) {
    const source = shells[0][name];
    const cache = (source.userData.spans ??= new Map());
    if (!cache.has(width)) {
      const pair = shells.map((set) => {
        const g = set[name].clone(),
          p = g.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i),
            t = T.MathUtils.clamp((Math.abs(x) - 1.69) / 2.53, 0, 1);
          p.setX(i, x + Math.sign(x) * t * (width / 2 - 4.22));
        }
        g.computeBoundingSphere();
        return g;
      });
      pair[0].userData = {distant:pair[1]};
      cache.set(width, pair[0]);
    }
    parts[name] = cache.get(width);
  }
  return parts;
}
if (typeof document !== "undefined") {
  for (const [i, id] of ["tin-homestead", "tin-homestead-far"].entries()) {
    new GLTFLoader().load("./" + id + ".glb", ({ scene }) => {
      scene.traverse((o) => {
        if (o.isMesh) shells[i][o.name] = o.geometry;
      });
    });
  }
}
