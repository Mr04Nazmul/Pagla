import { R } from './physics.js'
export function createVehicle(physics, object, { mass = 900, wheelBase = 2.5, maxSpeed = 18 } = {}) {
  const { world } = physics
  const body = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(0, .6, 0).setAdditionalMass(mass))
  const state = { throttle: 0, brake: 0, steer: 0, speed: 0 }
  return { body, state, wheelBase, maxSpeed, fixedUpdate(dt) { state.speed += (state.throttle * 8 - state.brake * 14) * dt; state.speed *= Math.max(0, 1 - dt * .6); state.speed = Math.max(-4, Math.min(maxSpeed, state.speed)) } }
}
