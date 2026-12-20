import { BVHLoader } from "three/addons/loaders/BVHLoader.js";
import * as T from "three";
import fs from "node:fs";
const { skeleton, clip } = new BVHLoader().parse(
  fs.readFileSync(process.argv[2], "utf8"),
);
const root = skeleton.bones[0],
  m = new T.AnimationMixer(root);
m.clipAction(clip).play();
let frames = [];
for (let i = 1; i < clip.duration * 30; i++) {
  m.setTime(i / 30);
  root.updateMatrixWorld(true);
  const p = {};
  for (const b of skeleton.bones)
    p[b.name] = b.getWorldPosition(new T.Vector3()).multiplyScalar(0.056444);
  const a = p.LeftUpLeg.clone()
    .sub(p.RightUpLeg)
    .cross(p.Spine.clone().sub(p.Hips))
    .normalize();
  if (i % 15 === 0)
    console.log(
      i,
      ...[
        p.Hips.x,
        p.Hips.z,
        a.x,
        a.z,
        p.LeftHand.y,
        p.LeftHand.distanceTo(p.RightHand),
        p.LeftFoot.y,
        p.RightFoot.y,
      ].map((v) => v.toFixed(2)),
    );
  frames.push(
    Object.fromEntries(Object.entries(p).map(([k, v]) => [k, v.toArray()])),
  );
}
fs.writeFileSync(process.argv[3], JSON.stringify(frames));
