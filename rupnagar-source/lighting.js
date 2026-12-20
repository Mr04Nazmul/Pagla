import * as T from "three";
const atlas = { value: null };
new T.FileLoader()
  .setResponseType("arraybuffer")
  .load("./market/probes.bin", (bytes) => {
    const t = new T.Data3DTexture(new Uint8Array(bytes), 30, 16, 30);
    t.format = T.RGBAFormat;
    t.minFilter = t.magFilter = T.LinearFilter;
    t.unpackAlignment = 1;
    t.needsUpdate = true;
    atlas.value = t;
  });
export function indirect(scene, start) {
  const materials = new Map();
  for (let obj of scene.children.slice(start)) {
    if (!obj.isInstancedMesh || !obj.material.isMeshStandardMaterial) continue;
    const src = obj.material;
    if (!materials.has(src)) {
      const m = src.clone();
      m.onBeforeCompile = (shader) => {
        shader.uniforms.probes = atlas;
        shader.vertexShader =
          "varying vec3 shopCoords;\n" +
          shader.vertexShader.replace(
            "#include <project_vertex>",
            `
    vec3 rel=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz-vec3(-24.,2.,89.);
    shopCoords=rel;
    #include <project_vertex>`,
          );
        shader.fragmentShader =
          "uniform highp sampler3D probes;varying vec3 shopCoords;\n" +
          shader.fragmentShader.replace(
            "#include <opaque_fragment>",
            `
    vec4 baked=texture(probes,clamp((shopCoords+vec3(3.,0.,2.6))/vec3(6.,3.2,6.),0.,1.));
    float weight=(1.-smoothstep(1.7,2.83,shopCoords.z))*(1.-smoothstep(2.48,2.78,abs(shopCoords.x)))*(1.-smoothstep(2.8,3.15,shopCoords.y));
    outgoingLight*=mix(1.,.23+.77*baked.a,weight);
    outgoingLight+=weight*diffuseColor.rgb*baked.rgb*.45;
    #include <opaque_fragment>`,
          );
      };
      m.customProgramCacheKey = () => "market-irradiance";
      materials.set(src, m);
    }
    obj.material = materials.get(src);
  }
  return materials;
}
