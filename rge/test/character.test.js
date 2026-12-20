import test from 'node:test'
import assert from 'node:assert/strict'
import {Object3D} from 'three'
import {R,createPhysics} from '../src/physics.js'
import {Engine} from '../src/core.js'
import {createCharacter} from '../src/character.js'
test('capsule climbs a 20 cm step, respects wall and lands after one held jump',async()=>{
 const e=new Engine(),physics=await createPhysics()
 const c=e.register('motor',createCharacter(physics,new Object3D()))
 e.register('simulation',{fixedUpdate(dt){physics.fixedUpdate(dt)}})
 const advance=n=>{while(n--)e.advance(1/60)}
 try{
  for(const [y,z,h,d] of [[-.1,0,.1,20],[.1,1.5,.1,.55],[1,3,1,.2]])
   physics.world.createCollider(R.ColliderDesc.cuboid(5,h,d).setTranslation(0,y,z))
  advance(15);assert.ok(c.grounded)
  c.axes.z=1;advance(80)
  assert.ok(c.body.translation().y>1,JSON.stringify(c.body.translation()))
  advance(140);assert.ok(c.body.translation().z<2.56)
  c.axes.z=0;c.axes.jump=true;advance(15)
  assert.ok(c.body.translation().y>1.4)
  advance(120);assert.ok(c.grounded)
 }finally{e.dispose();physics.dispose()}
})
