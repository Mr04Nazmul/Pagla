// Run via export-village.py against the local capture-only application.
import * as T from "three";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
window.exportPlots = async (plots) => {
  const { scene, cam, stream } = window.test;
  const group = scene.getObjectByName("New neighbourhoods");
  const kit = new T.Group();
  const exporters = new GLTFExporter();
  let offset = 0;
  for (const s of plots) {
    const root = new T.Group();
    root.name = s.id;
    root.position.x = offset;
    offset += s.w + 3;
    kit.add(root);
    cam.position.set(s.x, 6, s.z);
    stream(cam, 1);
    const origin = new T.Matrix4()
      .makeRotationY(s.a)
      .setPosition(s.x, 2, s.z)
      .invert();
    for (const batch of group.children) {
      const pieces = [];
      const mat = new T.Matrix4(),
        c = new T.Color();
      for (let i = 0; i < batch.count; i++) {
        batch.getMatrixAt(i, mat);
        mat.premultiply(origin);
        const [x, y, z] = mat.elements.slice(12, 15);
        if (Math.abs(x) > s.w / 2 || Math.abs(z) > s.d / 2) continue;
        const g = batch.geometry.index
          ? batch.geometry.toNonIndexed()
          : batch.geometry.clone();
        g.applyMatrix4(mat);
        batch.getColorAt(i, c);
        const colors = new Float32Array(g.attributes.position.count * 3);
        for (let j = 0; j < colors.length; j += 3) c.toArray(colors, j);
        g.setAttribute("color", new T.BufferAttribute(colors, 3));
        pieces.push(g);
      }
      if (!pieces.length) continue;
      const source = batch.material;
      const map = source.map?.isCompressedTexture ? null : source.map;
      const material = new T.MeshStandardMaterial({
        map: map || null,
        vertexColors: true,
        side: T.DoubleSide,
      });
      const mesh = new T.Mesh(mergeGeometries(pieces), material);
      mesh.name =
        s.kind + "-" + batch.geometry.type + "-" + root.children.length;
      root.add(mesh);
    }
  }
  const result = await exporters.parseAsync(kit, {
    binary: true,
    maxTextureSize: 512,
  });
  const reader = new FileReader();
  const data = new Promise(
    (resolve) => (reader.onload = () => resolve(reader.result)),
  );
  reader.readAsDataURL(new Blob([result]));
  return data;
};
