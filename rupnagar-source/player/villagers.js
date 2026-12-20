import {impact} from "./impact"
import {prepare,steer,velocity} from './crowd'
import {standingArms,relaxedWalk} from './arms.js'
import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'

// Filename, display name, occupation, rest height, footpath endpoints (metres).
export const routes = [
  ['11-Kamal','কামাল মিয়া','বাজার',1.674, -28.2,98.55,-22,98.55],
  ['01-Rahim','রহিম','চাষি',1.722, 98,392,105,392],
  ['02-Karim','করিম','দোকানি',1.687, -24,94.6,-21.3,94.6],
  ['03-Babul','বাবুল','রিকশাচালক',1.655, 5,105,10,105],
  ['04-Harun','হারুন','দিনমজুর',1.625, 193,95,201,95],
  ['05-Nahid','নাহিদ','ছাত্র',1.704, 367,83,368,88],
  ['06-Kabir','কবির','স্কুলশিক্ষক',1.705, 105,-218,105,-212],
  ['07-Selim','সেলিম','জেলে',1.701, 222,86,226,86],
  ['08-Anis','আনিস','হাটের বিক্রেতা',1.643, -4.5,94.5,-1.2,94.5],
  ['09-Jalal','জালাল','গ্রামবাসী',1.599, -16,105,-11,105],
  ['10-Rafiq','রফিক','মিস্ত্রি',1.726, 39,105,44,105]
]

function release(model) {
  const resources = new Set()
  model.traverse(o=>{
    if(!o.isMesh)return
    resources.add(o.geometry)
    if(o.skeleton)resources.add(o.skeleton)
    for(const m of [o.material].flat()){
      resources.add(m)
      for(const tex of Object.values(m))if(tex?.isTexture)resources.add(tex)
    }
  })
  model.removeFromParent()
  for(const r of resources)r.dispose()
}

export function villagers(scene,ph,s,tell){
  const loader=new GLTFLoader(new T.LoadingManager()).setMeshoptDecoder(MeshoptDecoder)
  const world=ph.world
  const residents=routes.map(([id,name,role,h,x,z,bx,bz],i)=>({
    id,name,role,h,x,z,bx,bz,i,retry:0,progress:0
  }))
  function officer(id,x,z,bx,bz,face){
    const a={id,name:'পুলিশ',role:id==='station'?'বাজার ফাঁড়ি':'টহল',h:1.674,x,z,bx,bz,
      i:11+face,retry:0,police:true,face}
    residents.push(a)
    return a
  }
  function dismiss(a){
    a.removed=true
    if(a.model)clear(a)
    residents.splice(residents.indexOf(a),1)
  }
  let loading=0,clock=0
  function distance(a){return Math.hypot(s.p.x-a.x,s.p.z-a.z)}
  function clear(a){
    a.fall?.dispose();a.fall=null
    world.removeCharacterController(a.control)
    world.removeRigidBody(a.body)
    a.mixer.stopAllAction()
    a.mixer.uncacheRoot(a.model)
    release(a.model)
    a.model=null
  }
  function spot(a){
    // Terrain and road trimeshes are streamed by the same player physics world.
    for(const offset of [0,.6,-.6,1.2,-1.2,2,-2,3,-3,4,-4]){
      const z=a.z+offset
      const hit=world.castRay(new R.Ray({x:a.x,y:4,z},{x:0,y:-1,z:0}),4,true,
        undefined,undefined,undefined,undefined,c=>c.shapeType()===R.ShapeType.TriMesh)
      if(!hit)continue
      const y=4-hit.timeOfImpact
      if(y<.4||Math.hypot(s.p.x-a.x,s.p.z-z)<.9)continue
      const center={x:a.x,y:y+a.h/2+.04,z}
      if(!world.intersectionWithShape(center,{x:0,y:0,z:0,w:1},new R.Capsule(a.h/2-.27,.27)))
        return center
    }
  }
  async function load(a){
    prepare(a)
    a.loading=true
    loading++
    let model
    try{
      const file=await loader.loadAsync('./villagers/'+(a.police?'police.glb':a.id+'-NPC.glb'))
      model=file.scene
      if(a.removed||distance(a)>24){release(model);return}
      const pos=spot(a)
      if(!pos){release(model);a.retry=clock+1;return}
      model.name=a.id
      model.traverse(o=>{
        if(a.face&&o.morphTargetInfluences?.length>=a.face)o.morphTargetInfluences[a.face-1]=1
        if(o.isMesh){o.castShadow=o.receiveShadow=true;o.frustumCulled=false}
      })
      const mixer=new T.AnimationMixer(model)
      const actions={}
      for(const key of ['Idle','Walk','Run','Wave']){
        const clip=T.AnimationClip.findByName(file.animations,key)
        if(!clip)throw Error('Missing '+key)
        actions[key]=mixer.clipAction(key==='Idle'?standingArms(model,a.i):(key==='Walk'||key==='Run')?relaxedWalk(clip):clip)
      }
      actions.Wave.setLoop(T.LoopOnce,1).clampWhenFinished=true
      actions.Idle.play().time=a.i*.31
      mixer.update(0)
      const body=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(pos.x,pos.y,pos.z))
      const collider=world.createCollider(R.ColliderDesc.capsule(a.h/2-a.cfg.capsuleRadius,a.cfg.capsuleRadius).setMass(a.cfg.mass),body)
      const control=world.createCharacterController(a.cfg.skinWidth)
      control.enableSnapToGround(a.cfg.footSnapDistance)
      control.enableAutostep(a.cfg.stepHeight,a.cfg.stepMinWidth,false)
      control.setMaxSlopeClimbAngle(a.cfg.slopeLimitDeg*Math.PI/180)
      Object.assign(a,{model,mixer,actions,body,collider,control,action:'Idle',toward:true,
        pause:1+a.i*.23,wave:0,cooldown:0,blocked:0,offset:pos.z-a.z})
      model.position.set(pos.x,pos.y-a.h/2,pos.z)
      model.rotation.y=Math.atan2(s.p.x-pos.x,s.p.z-pos.z)
      scene.add(model)
    }catch(e){
      if(model)release(model)
      a.retry=clock+20
      console.warn('Villager unavailable',a.id,e)
    }finally{loading--;a.loading=false}
  }
  function update(dt){
    clock+=dt
    for(const a of residents)if(a.model&&distance(a)>27)clear(a)
    if(loading<2){
      const next=residents.filter(a=>!a.model&&!a.loading&&clock>=a.retry&&distance(a)<20)
        .sort((a,b)=>distance(a)-distance(b))[0]
      if(next)load(next)
    }
    for(const a of residents)if(a.model){
      if(a.fall){a.fall.pose();continue}
      const p=a.body.translation()
      a.model.position.set(p.x,p.y-a.h/2-a.cfg.skinWidth,p.z)
      a.mixer.update(dt)
    }
  }
  const last=s.p.clone()
  function tick(dt){
    const rate=s.p.distanceTo(last)<1?1/dt:0
    s.motionX=(s.p.x-last.x)*rate;s.motionZ=(s.p.z-last.z)*rate;last.copy(s.p)
    for(const a of residents)if(a.model){
      if(a.fall){a.fall.tick(dt);continue}
      const p=a.body.translation(),m=a.model
      const range=Math.hypot(p.x-s.p.x,p.z-s.p.z)
      const speedIn=Math.hypot(s.motionX,s.motionZ)
      if(!a.coolImpact&&range<1.05&&Math.abs(p.y-s.p.y-a.h/2)<.9&&speedIn>4.3&&((p.x-s.p.x)*s.motionX+(p.z-s.p.z)*s.motionZ)>range*speedIn*.65){
        impact(a,world,new T.Vector3(s.motionX,0,s.motionZ).clampLength(0,4))
        if(a.fall){
          if(!s.riding&&!s.downed&&s.t>=(s.impactGrace||0)&&speedIn>5)
            s.knockdown=new T.Vector3(-s.motionX,0,-s.motionZ).clampLength(0,2.1)
          continue
        }
      }
      a.pause-=dt
      a.cooldown-=dt
      a.wave-=dt
      const near=range<3.4&&Math.abs(s.p.y+a.h/2-p.y)<1.1&&!s.riding&&!s.boating
      if(a.chasing&&!s.downed&&!s.knockdown&&range<1.2&&s.speed>2.5&&s.t>=(s.impactGrace||0)&&Math.abs(s.p.y+a.h/2-p.y)<.8){
        const away=new T.Vector3(s.p.x-p.x,0,s.p.z-p.z).normalize()
        if(!ph.cast(s.p.clone().setY(p.y+.36),away.clone().negate(),range-.36))
          s.knockdown=away.multiplyScalar(2.2)
      }
      if(near&&a.cooldown<=0&&!s.action&&!s.message){
        const dir=new T.Vector3(s.p.x-p.x,0,s.p.z-p.z).normalize()
        if(!ph.cast(s.p.clone().setY(p.y+.36),dir.negate(),range-.42)){
          if(!a.police&&a.i%3===0&&!a.greeted)a.wave=a.actions.Wave.getClip().duration
          a.greeted=true;a.cooldown=32
          tell(a.name+' · '+a.role)
        }
      }
      const {dx,dz,free}=steer(a,residents,p,s,dt,(a.toward?a.bx:a.x)-p.x,(a.toward?a.bz:a.z)+a.offset-p.z,near)
      const dist=Math.hypot(dx,dz)
      if(!free&&dist<.17){a.toward=!a.toward;a.pause=2+a.i%4}
      const greet=!free&&((near&&!a.patrol)||a.wave>0)
      const yaw=greet?Math.atan2(s.p.x-p.x,s.p.z-p.z):a.pause>0?m.rotation.y:Math.atan2(dx,dz)
      const turn=Math.atan2(Math.sin(yaw-m.rotation.y),Math.cos(yaw-m.rotation.y))
      m.rotation.y+=T.MathUtils.clamp(turn,-a.cfg.turnSpeed*dt,a.cfg.turnSpeed*dt)
      const move=!greet&&a.pause<=0&&Math.abs(turn)<.25
      const delta=velocity(a,dt,dx,dz,move,free)
      a.control.computeColliderMovement(a.collider,delta,R.QueryFilterFlags.EXCLUDE_SENSORS)
      const d=a.control.computedMovement()
      if(a.control.computedGrounded())a.vy=0
      const speed=Math.hypot(d.x,d.z)/dt
      a.blocked=move&&speed<.35?a.blocked+dt:0
      if(a.blocked>.45){a.toward=!a.toward;a.pause=1.8;a.blocked=0}
      a.body.setNextKinematicTranslation({x:p.x+d.x,y:p.y+d.y,z:p.z+d.z})
      const action=a.wave>0?'Wave':speed>1.8?'Run':speed>.35?'Walk':'Idle'
      if(action!==a.action){
        a.actions[a.action].fadeOut(.21)
        a.actions[action].reset().fadeIn(.21).play()
        a.action=action
      }
      if(action==='Run')a.actions.Run.timeScale=speed/a.cfg.runSpeed
      if(action==='Walk')a.actions.Walk.timeScale=speed/1.22
    }
  }
  return {update,tick,residents,officer,dismiss}
}
