import * as T from "three";
// Opt-in low-power path. Keep base colour textures, silhouettes and alpha cutouts.
// Preserve terrain, water and wind shaders that depend on custom attributes.
const materials = new WeakMap();
export function economy(scene) {
  scene.traverseVisible((o) => {
    if (
      !o.isMesh ||
      o.name === "ground" ||
      o.name === "surface" ||
      o.name === "atmosphere"
    )
      return;
    const m = o.material;
    if (
      !m.isMeshStandardMaterial ||
      m.alphaTest ||
      o.isSkinnedMesh ||
      o.userData.preserve
    )
      return;
    if (!materials.has(m)) {
      const lite = new T.MeshLambertMaterial({
        color: m.color,
        map: m.map,
        side: m.side,
        vertexColors: m.vertexColors,
        transparent: m.transparent,
        opacity: m.opacity,
        emissive: m.emissive,
      });
      materials.set(m, lite);
    }
    o.material = materials.get(m);
  });
}
