import { Vector3 as V, MathUtils } from "three";
const up = new V(0, 1, 0),
  down = new V(0, -1, 0);
export function inspectRail(ph, s) {
  const dir = new V(Math.sin(s.angle), 0, Math.cos(s.angle));
  const at = (d, h) =>
    s.p.clone().addScaledVector(dir, d).addScaledVector(up, h);
  let face;
  for (let h = 1.04; h > 0.39; h -= 0.055) {
    const hit = ph.cast(at(0, h), dir, 0.92);
    if (hit && !hit.collider.parent()) {
      face = hit;
      break;
    }
  }
  if (
    !face ||
    !["wood", "fence"].includes(ph.surface(face.collider)) ||
    face.timeOfImpact < 0.21
  )
    return;
  const d = face.timeOfImpact;
  const top = ph.cast(at(d + 0.035, 1.45), down, 1.05);
  if (!top || top.collider.parent()) return;
  const h = 1.45 - top.timeOfImpact;
  if (h < 0.42 || h > 1.32) return;
  const length = d + 0.95;
  const end = ph.footing(at(length, 0));
  if (!end || Math.abs(end.y - s.p.y) > 0.2) return;
  // Require a narrow top, a clear far side, and headroom along the crossing.
  if (ph.cast(at(d + 0.48, 0.15), up, 1.65)) return;
  for (let i = 0; i <= 6; i++)
    if (ph.cast(at((length * i) / 6, h + 0.06), up, 1.86)) return;
  return {
    dir,
    start: s.p.clone(),
    length,
    h,
    time: 0,
    hand: at(d + 0.035, h + 0.05),
  };
}
export function crossRail(ph, s, dt) {
  const a = s.vault;
  a.time += dt;
  const t = a.time,
    smooth = MathUtils.smoothstep;
  const travel = a.length * smooth(t, 0.31, 1.13);
  const height = (a.h + 0.09) * smooth(t, 0.04, 0.46);
  const delta = a.start.clone().addScaledVector(a.dir, travel).sub(s.p);
  delta.y = t < 0.92 ? a.start.y + height - s.p.y : -9.81 * (t - 0.92) * dt;
  delta.clampLength(0, 5 * dt);
  const result = ph.step(delta, t < 1.09);
  s.ground = result.ground;
  s.short = result.short;
  s.verticalSpeed = result.d.y / dt;
  s.speed = 0;
  if ((t > 1.07 && s.ground) || t > 1.8) {
    s.vault = null;
    s.jumpStage = s.ground ? "recover" : "air";
    s.jumpTime = 0;
  }
}
