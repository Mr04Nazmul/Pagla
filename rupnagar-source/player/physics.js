import {rise} from '../nature.js'
import {profile as cfg} from './profile'
import layout from '../layout.json'
import R from '@dimforge/rapier3d-compat'
import * as T from 'three'
import vegetation from '../grove.js'
const V=T.Vector3, up=new V(0,1,0),down=new V(0,-1,0)
export async function physics(scene,p){
 await R.init()
 const world=new R.World({x:0,y:-cfg.gravity,z:0}),dt=cfg.dt
 world.timestep=dt
 const index=new Map(),moving=[],tiles=[],active=new Map()
 const key=(x,z)=>Math.floor(x/12)*10000+Math.floor(z/12)
 function add(pos,size,q=new T.Quaternion(),type='concrete'){
  let k=key(pos.x,pos.z)
  if(!index.has(k))index.set(k,[])
  index.get(k).push({pos,size,q,type})
 }
 const m=new T.Matrix4()
 for(const {pos,size,q,type} of scene.userData.extensionSolids||[])add(pos,size,q,type)
 scene.updateMatrixWorld(true)
 for(let o of scene.children){
  if(o.name==='ground'||o.name==='road'){
   const g=o.geometry;g.computeBoundingBox()
   tiles.push({g,surface:o.userData.siteID,b:g.boundingBox.clone(),type:o.name==='ground'?'grass':o.userData.siteID==='trunk'?'concrete':'soil'})
  }
  if(o.isInstancedMesh&&['BoxGeometry','CylinderGeometry'].includes(o.geometry.type)){
   for(let i=0;i<o.count;i++){
    o.getMatrixAt(i,m)
    let v=new V(),q=new T.Quaternion(),s=new V();m.decompose(v,q,s)
    if(o.geometry.type==='CylinderGeometry'&&o.geometry.parameters.height!==1)continue
    if(v.y<-.5||s.y<.032||Math.max(s.x,s.y,s.z)<.28||Math.min(s.x,s.z)<.014)continue
    add(v,s,q,o.geometry.type==='BoxGeometry'&&s.y>.25?'concrete':'wood')
   }
  }
 }
 scene.traverse(o=>{if(o.userData.persistentID?.endsWith('.entry'))moving.push({hinge:o,open:true,goal:o.rotation.y})})
 for(let t of vegetation)add(new V(t.x,3.35+rise(t.x,t.z),t.z),new V(.38,2.7,.38),undefined,'wood')
 for(const b of layout.buildings)if(b.type==='home'){
  const q=new T.Quaternion().setFromAxisAngle(up,b.rotation*Math.PI/180)
  add(new V(-1.68,2.615,-.96).applyQuaternion(q).add(new V(b.x,0,b.z)),new V(1.83,.7,3),q,'wood')
 }
 const roadType=new Map()
 const roadMaterials=new Map(layout.roads.map(r=>[r.id,r.material]))
 const material=new Map()
 const solid=(d,type)=>{let c=world.createCollider(d);material.set(c.handle,type);return c}
 const remove=c=>{roadType.delete(c.handle);material.delete(c.handle);world.removeCollider(c,true)}
 let prior=''
 function region(force=false){
  const id=key(p.x,p.z)
  if(!force&&prior===id)return
  prior=id
  const keys=new Set()
  for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
   let k=id+i*10000+j;keys.add(k)
   if(!active.has(k))active.set(k,(index.get(k)||[]).map(({pos:v,size:s,q,type})=>solid(R.ColliderDesc.cuboid(s.x/2,s.y/2,s.z/2).setTranslation(v.x,v.y,v.z).setRotation(q),type)))
  }
  for(let [k,cs] of active)if(!keys.has(k)){cs.forEach(remove);active.delete(k)}
  for(let t of tiles){
   let near=t.b.distanceToPoint(p)<32
   if(near&&!t.c)t.c=solid(R.ColliderDesc.trimesh(t.g.attributes.position.array,new Uint32Array(t.g.index.array)),t.type)
   if(near&&t.c&&t.surface)roadType.set(t.c.handle,t.surface)
   if(!near&&t.c){remove(t.c);t.c=null}
  }
 }
 function doors(){
  for(let d of moving){
   const o=d.hinge
   if(o.parent.position.distanceToSquared(p)>625){if(d.c){remove(d.c);d.c=null}continue}
   o.rotation.y=T.MathUtils.damp(o.rotation.y,d.goal,10,dt)
   o.updateWorldMatrix(true,false)
   const v=o.localToWorld(new V(.48,1.18,0))
   d.c??=solid(R.ColliderDesc.cuboid(.48,1.18,.03),'wood')
   d.c.setTranslation(v);d.c.setRotation(o.getWorldQuaternion(new T.Quaternion()))
  }
 }
 const body=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(p.x,p.y+cfg.height/2,p.z))
 let capsule=world.createCollider(R.ColliderDesc.capsule(cfg.height/2-cfg.capsuleRadius,cfg.capsuleRadius),body)
 const control=world.createCharacterController(cfg.skinWidth)
 control.enableAutostep(cfg.stepHeight,cfg.stepMinWidth,false);control.enableSnapToGround(cfg.footSnapDistance)
 control.setMaxSlopeClimbAngle(cfg.slopeLimitDeg*Math.PI/180);control.setMinSlopeSlideAngle((cfg.slopeLimitDeg+2)*Math.PI/180)
 control.setApplyImpulsesToDynamicBodies(true);control.setCharacterMass(cfg.mass)
 let mounted=null,riderHull=null
 function footing(pos,vehicle){
  const ray=new R.Ray(new V(pos.x,pos.y+.42,pos.z),down)
  const hit=world.castRayAndGetNormal(ray,.75,true,undefined,undefined,capsule,vehicle)
  if(!hit||hit.normal.y<.87||hit.collider.parent())return null
  const y=pos.y+.42-hit.timeOfImpact+.028
  const dest=new V(pos.x,y+cfg.height/2,pos.z)
  const block=world.intersectionWithShape(dest,body.rotation(),new R.Capsule(cfg.height/2-.25,.25),undefined,undefined,capsule,vehicle)
  return block?null:new V(pos.x,y,pos.z)
 }
 function onBoard(vehicle,z=-.11){
  mounted=vehicle;world.removeCollider(capsule,true);capsule=undefined
  riderHull=world.createCollider(R.ColliderDesc.capsule(.18,.22).setTranslation(0,1.38,z).setMass(0),vehicle)
 }
 function offBoard(){
  world.removeCollider(riderHull,true);mounted=riderHull=null
  body.setTranslation(new V(p.x,p.y+h/2,p.z),true);capsule=world.createCollider(R.ColliderDesc.capsule(h/2-radius,radius),body)
 }
 let before=()=>{}
 function advanceRide(){region();doors();before(dt);world.step()}
 function cast(origin,dir,length){
  return world.castRay(new R.Ray(origin,dir),length,true,undefined,undefined,capsule,mounted||body)
 }
 function floor(at,lift=.36,range=.9){
  const h=cast(at.clone().addScaledVector(up,lift),down,range)
  return h?{y:at.y+lift-h.timeOfImpact,type:material.get(h.collider.handle)}:null
 }
 let h=cfg.height, radius=cfg.capsuleRadius
 function place(){
  body.setTranslation(new V(p.x,p.y+h/2,p.z),true)
  region(true);doors();world.step()
 }
 place()
 function step(delta,short,running=false){
  region();doors()
  let height=short?1.16:cfg.height
  // Maintain the same sole height. Reject growth under ceilings or beside a wall.
  const target=running&&!short?cfg.runRadius:cfg.capsuleRadius
  let next=radius+T.MathUtils.clamp(target-radius,-cfg.radiusRate*dt,cfg.radiusRate*dt)
  if(height>h||next>radius){
   const shape=new R.Capsule(height/2-next,next)
   const center=new V(p.x,p.y+height/2,p.z)
   if(world.intersectionWithShape(center,body.rotation(),shape,undefined,undefined,capsule,body)){
    height=Math.min(height,h);next=Math.min(next,radius)
   }
  }
  if(height!==h||radius!==next){
   h=height;radius=next
   capsule.setHalfHeight(h/2-radius);capsule.setRadius(radius)
   body.setTranslation(new V(p.x,p.y+h/2,p.z),true)
  }
  control.computeColliderMovement(capsule,delta)
  let d=control.computedMovement()
  p.add(d);p.x=T.MathUtils.clamp(p.x,-499.6,499.6);p.z=T.MathUtils.clamp(p.z,-499.6,499.6)
  body.setNextKinematicTranslation(new V(p.x,p.y+h/2,p.z))
  before(dt)
  world.step()
  return {ground:control.computedGrounded(),short:h<cfg.height,d}
 }
 return {beforeStep(fn){before=fn},footing,onBoard,offBoard,advanceRide,surface:c=>roadMaterials.get(roadType.get(c.handle))||material.get(c.handle),world,get capsule(){return capsule},cast,floor,step,moving,place,crate(pos){
  const b=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(...pos).setLinearDamping(1).lockRotations())
  world.createCollider(R.ColliderDesc.cuboid(.23,.21,.23).setMass(9).setFriction(.37),b)
  return b
 }}
}
