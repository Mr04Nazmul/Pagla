import test from 'node:test'
import assert from 'node:assert/strict'
import {Object3D} from 'three'
import {Engine} from '../src/core.js'
import {createPhysics, R, collisionGroups} from '../src/physics.js'
test('frame budget, interpolation and lifecycle', () => {
  const e=new Engine()
  let updates=0, disposed=0
  e.register('observer',{fixedUpdate(){updates++},dispose(){disposed++}})
  assert.equal(e.advance(1/120),.5)
  assert.equal(e.advance(1/120),0)
  e.advance(1)
  assert.equal(updates,6)
  assert.ok(e.droppedSeconds>.9)
  e.dispose();e.dispose()
  assert.equal(disposed,1)
  assert.throws(()=>e.advance(0))
})
test('CCD sphere collides, produces events, interpolates and removes', async () => {
  const e=new Engine(), p=e.register('physics',await createPhysics())
  try {
    const floor=p.world.createCollider(R.ColliderDesc.cuboid(5,.1,5).setTranslation(0,-.1,0))
    const body=p.world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(0,4,0).setCcdEnabled(true))
    p.world.createCollider(R.ColliderDesc.ball(.35).setActiveEvents(R.ActiveEvents.COLLISION_EVENTS),body)
    const object=new Object3D()
    p.bind(body,object)
    let contact=false
    p.events.addEventListener('collision',({detail})=>{if(detail.started&&[detail.first,detail.second].includes(floor.handle))contact=true})
    e.advance(1/60)
    e.advance(1/120)
    assert.ok(object.position.y>body.translation().y&&object.position.y<4)
    for(let i=0;i<180;i++)e.advance(1/60)
    assert.ok(contact)
    assert.ok(Math.abs(body.translation().y-.35)<.03)
    assert.equal(collisionGroups(2,1),0x00020001)
    p.remove(body)
    assert.equal(p.world.bodies.len(),0)
  } finally { e.dispose() }
})
