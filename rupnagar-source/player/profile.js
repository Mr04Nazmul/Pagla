import tune from './drive-tuning.json'
// Adapted from main_player_physics.json v1 (SI units). Preserve Amar's height.
export const profile = {
  "height": 1.7,
  // Clearance references measured in the supplied male player bounds.
  capsuleRadius: tune.Radius,
  runRadius: tune.RadiusRunning,
  radiusRate: tune.RadiusGrowSpeed,
  probeRadius: tune.ProbeRadius,
  headRadius: tune.RadiusFPSHeadBlocker,
  mass: tune.Mass,
  "skinWidth": 0.02,
  "acceleration": 10,
  "airControl": 0.35,
  "coyoteTime": 0.12,
  "deceleration": 12,
  "fallRagdollDropHeight": 2.2,
  "fallRagdollImpactSpeed": 7.5,
  footSnapDistance: tune.GroundOffsetExtend,
  "jumpVelocity": 3.35,
  "maxFallSpeed": 20,
  "runCycle": {
    "strideLength": 0.955,
    "cycleDuration": 0.733
  },
  "runSpeed": 2.606,
  "slopeLimitDeg": 50,
  "stepHeight": 0.35,
  "stepMinWidth": 0.3,
  "turnSpeed": 10,
  "walkCycle": {
    "strideLength": 0.602,
    "cycleDuration": 0.933
  },
  "walkSpeed": 1.291,
  "gravity": 9.81,
  "dt": 0.016666666666666666,
  "ik": {
    "maxCorrection": 0.3,
    "pelvisMaxDrop": 0.22,
    "rayLength": 0.55,
    "blendTime": 0.12,
    "footSnap": 0.25
  }
}
