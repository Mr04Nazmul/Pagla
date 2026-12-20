import R from '@dimforge/rapier3d-compat'
import {Vector3, Quaternion} from 'three'

export const collisionGroups = (membership, filter) =>
  ((membership & 0xffff) << 16 | filter & 0xffff) >>> 0

export async function createPhysics(gravity = {x:0,y:-9.81,z:0}) {
  await R.init()
  const world = new R.World(gravity)
  const bindings = new Map()
  const queue = new R.EventQueue(true)
  const events = new EventTarget()
  function sample(body, position, rotation) {
    position.copy(body.translation())
    rotation.copy(body.rotation())
  }
  return {
    world, events,
    bind(body, object) {
      const previous = new Vector3(), current = new Vector3()
      const previousRotation = new Quaternion(), rotation = new Quaternion()
      sample(body, current, rotation)
      previous.copy(current)
      previousRotation.copy(rotation)
      bindings.set(body.handle, {body,object,previous,current,previousRotation,rotation})
    },
    remove(body) {
      bindings.delete(body.handle)
      world.removeRigidBody(body)
    },
    fixedUpdate(dt) {
      world.timestep = dt
      world.step(queue)
      for (const b of bindings.values()) {
        b.previous.copy(b.current)
        b.previousRotation.copy(b.rotation)
        sample(b.body,b.current,b.rotation)
      }
      queue.drainCollisionEvents((first,second,started) =>
        events.dispatchEvent(new CustomEvent('collision', {detail:{first,second,started}})))
    },
    render(alpha) {
      for (const b of bindings.values()) {
        b.object.position.lerpVectors(b.previous,b.current,alpha)
        b.object.quaternion.slerpQuaternions(b.previousRotation,b.rotation,alpha)
      }
    },
    dispose() {
      bindings.clear()
      queue.free()
      world.free()
    }
  }
}
export {R}
