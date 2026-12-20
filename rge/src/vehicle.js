import { R } from './physics.js'
export function createVehicle(physics, object, { mass = 900, wheelBase = 2.5, maxSpeed = 18 } = {}) {
  const { world } = physics
  const body = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(0, .6, 0).setAdditionalMass(mass))
  const state = { throttle: 0, brake: 0, steer: 0, speed: 0 }
  const vehicle = { body, state, wheelBase, maxSpeed, fixedUpdate(dt) {
    const acceleration = state.throttle * 8 - state.brake * 14
    state.speed += acceleration * dt
    state.speed *= Math.max(0, 1 - dt * .6)
    state.speed = Math.max(-4, Math.min(maxSpeed, state.speed))
    const p = body.translation()
    body.setLinvel({x: 0, y: body.linvel().y, z: state.speed}, true)
    body.setTranslation({x:p.x + state.steer * state.speed * dt / Math.max(.1, wheelBase), y:p.y, z:p.z + state.speed * dt}, true)
  }, dispose() { physics.remove(body) } }
  return vehicle
}
