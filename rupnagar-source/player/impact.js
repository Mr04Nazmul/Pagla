import R from '@dimforge/rapier3d-compat'
import {Vector3 as V, Quaternion as Q} from 'three'
import profile from './impact.json'

// Each rigid body starts in world axes so both sides of a hinge share its axis.
const segments=[
  ['Hips','Spine','pelvis'],['Spine','Spine2','spine',0],
  ['Spine2','Neck','chest',1],['Head','HeadTop_End','head',2]
]
for(const side of ['Left','Right']){
  const i=segments.length
  segments.push([side+'Arm',side+'ForeArm','upperarm',2],
    [side+'ForeArm',side+'Hand','lowerarm',i,'elbow'],
    [side+'UpLeg',side+'Leg','thigh',0],
    [side+'Leg',side+'Foot','calf',i+2,'knee'],
    [side+'Foot',side+'ToeBase','foot',i+3])
}
const total=segments.reduce((n,[,,part])=>n+profile.boneMassesKg[part],0)
const up=new V(0,1,0)
export function impact(a,world,direction){
  if(a.fall)return
  const model=a.model
  model.updateMatrixWorld(true)
  const bones=segments.map(([start,end])=>[start,end].map(n=>a.bones?a.bones[n]:model.getObjectByName('mixamorig'+n)))
  if(bones.some(pair=>pair.some(b=>!b)))return
  const parts=[]
  const origin=model.position.clone()
  const axis=new V(-1,0,0).applyQuaternion(model.quaternion)
  for(const [i,[,,part,parent,hinge]] of segments.entries()){
    const [bone,tip]=bones[i]
    const start=bone.getWorldPosition(new V()),end=tip.getWorldPosition(new V())
    const center=start.clone().lerp(end,.5)
    const length=start.distanceTo(end)
    const radius=Math.min(profile.colliderHalfExtents[part][0],length*.48)
    const body=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(...center.toArray())
      .setLinearDamping(profile.linearDamping).setAngularDamping(profile.angularDamping)
      .setCcdEnabled(true))
    const rot=new Q().setFromUnitVectors(up,end.sub(start).normalize())
    // Exclude the other limb proxies from self-contact.
    world.createCollider(R.ColliderDesc.capsule(Math.max(.001,length/2-radius),radius)
      .setRotation(rot).setCollisionGroups(0x0002fffd).setFriction(.85)
      .setMass(a.cfg.mass*profile.boneMassesKg[part]/total),body)
    if(parent!==undefined){
      const base=parts[parent]
      const l=start.clone().sub(base.center),r=start.clone().sub(center)
      const data=hinge?R.JointData.revolute(l,r,axis):R.JointData.spherical(l,r)
      const joint=world.createImpulseJoint(data,base.body,body,true)
      if(hinge)joint.setLimits(0,profile[hinge]*Math.PI/180)
    }
    body.setLinvel(direction.clone().multiplyScalar(part==='chest'?1.2:part==='head'?1:.55),true)
    parts.push({body,center,bone,rotation:bone.getWorldQuaternion(new Q()),rest:bone.quaternion.clone()})
  }
  a.body.setEnabled(false)
  a.wave=0;a.vx=a.vz=a.vy=0
  let time=0,blend=0,target
  function dispose(){
    for(const part of parts)world.removeRigidBody(part.body)
    parts.length=0
  }
  function pose(){
    if(target)return
    for(const p of parts){
      const q=new Q().copy(p.body.rotation())
      if(p===parts[0])model.position.copy(origin).add(p.body.translation()).sub(p.center)
      p.bone.quaternion.copy(p.bone.parent.getWorldQuaternion(new Q())).invert().multiply(q).multiply(p.rotation)
    }
  }
  function tick(dt){
    time+=dt
    if(time<1.65)return
    if(!target){
      pose()
      const hip=parts[0].body.translation()
      for(const pos of [hip,origin]){
        const hit=world.castRay(new R.Ray({x:pos.x,y:pos.y+1,z:pos.z},{x:0,y:-1,z:0}),2.8,true,
          undefined,undefined,undefined,undefined,c=>c.shapeType()===R.ShapeType.TriMesh)
        if(!hit)continue
        const at=new V(pos.x,pos.y+1-hit.timeOfImpact+a.h/2+a.cfg.skinWidth,pos.z)
        if(world.intersectionWithShape(at,new Q(),a.collider.shape,undefined,undefined,a.collider,a.body,c=>!parts.some(p=>p.body.handle===c.parent()?.handle)))continue
        target=at;break
      }
      if(!target)return
      a.body.setTranslation(target,true);a.body.setEnabled(true)
      target.y-=a.h/2+a.cfg.skinWidth
      origin.copy(model.position)
      for(const p of parts)p.start=p.bone.quaternion.clone()
      for(const p of parts)world.removeRigidBody(p.body)
      if(a.recover)a.recover(target)
      else{
        a.mixer.stopAllAction();a.actions.Idle.reset().play();a.action='Idle'
        a.mixer.update(0)
      }
      for(const p of parts)p.rest=p.bone.quaternion.clone()
    }
    blend=Math.min(1,blend+dt/profile.recoverBlendSec)
    const f=blend*blend*(3-2*blend)
    model.position.lerpVectors(origin,target,f)
    for(const p of parts)p.bone.quaternion.slerpQuaternions(p.start,p.rest,f)
    if(blend===1){a.fall=null;a.pause=1;a.coolImpact=2}
  }
  a.fall={pose,tick,get recovering(){return !!target},dispose:()=>{if(!target)dispose()}}
}
