import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import * as T from "three";
const files = import.meta.glob("./*.glb", {
  query: "?url",
  import: "default",
  eager: true,
});
const cache = new Map();
export async function loadModel(id) {
  const url = files["./" + id + ".glb"];
  if (!url) throw Error("Unknown vehicle");
  if (!cache.has(id))
    cache.set(id, new GLTFLoader(new T.LoadingManager()).loadAsync(url));
  const scene = (await cache.get(id)).scene.clone(true);
  scene.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = o.receiveShadow = true;
    }
  });
  return scene;
}
