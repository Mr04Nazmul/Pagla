import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
for (const [id, lo, hi] of [
  ["roadster", 1.75, 1.9],
  ["rickshaw", 2.5, 2.8],
  ["van", 2.5, 3],
  ["handcart", 1.8, 2.5],
]) {
  const { scene } = await new GLTFLoader().parseAsync(
    new Uint8Array(readFileSync(new URL(id + ".glb", import.meta.url))).buffer,
    "",
  );
  const bounds = new T.Box3().setFromObject(scene, true),
    size = bounds.getSize(new T.Vector3());
  console.log(
    id,
    size.toArray().map((n) => n.toFixed(3)),
    bounds.min.y,
  );
  assert(size.z >= lo && size.z <= hi && Math.abs(bounds.min.y) < 0.002);
  const parts = id === "roadster" ? ["Rear"] : ["RearL", "RearR"];
  if (id !== "handcart")
    parts.push("Fork", "Crank", "Front", "PedalL", "PedalR");
  for (const n of parts) assert(scene.getObjectByName(n), n);
}
