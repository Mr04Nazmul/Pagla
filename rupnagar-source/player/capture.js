import waterUrl from '../transport/water.glb?url'
import railUrl from '../transport/ride.glb?url'
import {driveClips,speeds} from './gait'
import {profile as cfg} from './profile'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import url from './motion.glb?url'

export const review = new URLSearchParams(location.search).has('motion')
export const runWeight = speed => T.MathUtils.smoothstep(speed, cfg.walkSpeed, cfg.runSpeed)

export async function capturedActor(root,model,bones,solve){
  const loader=new GLTFLoader(new T.LoadingManager())
  const {animations}=await loader.loadAsync(url)
  if(driveClips){
    const pack=await loader.loadAsync('./drive-motion.glb')
    for(const name of ['Idle','Walk','Run','Sprint']){
      const clip=T.AnimationClip.findByName(pack.animations,name)
      if(!clip)throw Error('Missing Drive clip '+name)
      animations.unshift(clip)
    }
  }
  const mixer=new T.AnimationMixer(model)
  const [idle,walk,run,jump,sprint]=['Idle','Walk','Run','Jump',...(driveClips?['Sprint']:[])].map(name=>{
    const clip=T.AnimationClip.findByName(animations,name)
    for(const track of clip.tracks){
      const bone=track.name.split('.')[0]
      if(!bones[bone])throw Error('Missing Amar joint '+bone)
    }
    return mixer.clipAction(clip).play()
  })
  walk.paused=run.paused=jump.paused=true
  if(sprint)sprint.paused=true
  const crossing=T.AnimationClip.findByName((await loader.loadAsync(railUrl)).animations,'StepOver')
  // Rapier already advances the actor. Keep only the recorded vertical bob.
  const hips=crossing.tracks.find(track=>track.name==='Pelvis.position')
  for(let i=0;i<hips.values.length;i+=3)hips.values[i]=hips.values[i+2]=0
  const rail=mixer.clipAction(crossing).play()
  rail.paused=true
  const water=(await loader.loadAsync(waterUrl)).animations
  const [swim,row]=water.map(clip=>{
    const tr=clip.tracks.find(k=>k.name==='Pelvis.position')
    for(let i=0;i<tr.values.length;i+=3){tr.values[i]=tr.values[i+2]=0;if(clip.name==='Breaststroke')tr.values[i+1]=.918}
    return mixer.clipAction(clip).play()
  })
  row.paused=true
  let buoy=0
  const adapt=terrain(root,bones,solve)
  // Keep clip phase on the
  // Rapier distance clock, using the Main Player gait measurements.
  const land=mixer.clipAction(T.AnimationClip.findByName(animations,'Land')).play()
  land.paused=true
  // Three skips unchanged tracks on paused actions. Restore the uncorrected
  // clip pose before mixing so terrain corrections cannot accumulate.
  const cleanPelvis=bones.Pelvis.position.clone()
  const links=['ArmL','ArmR','ForearmL','ForearmR','ThighL','ShinL','FootL','ThighR','ShinR','FootR'].map(n=>[bones[n],bones[n].quaternion.clone()])
  function update(s,dt,floor){
    const t=s.jumpTime||0,stage=s.jumpStage
    const airborne=stage==='air'||(!stage&&!s.ground)
    let weight=0,contact=0
    const vault=s.vault
    const lift=vault?T.MathUtils.smoothstep(vault.time,0,.18)*(1-T.MathUtils.smoothstep(vault.time,.98,1.34)):0
    rail.setEffectiveWeight(lift)
    buoy=T.MathUtils.damp(buoy,s.swim?1:0,13,dt)
    if(buoy<.001)buoy=0
    const rowing=s.boating?s.rowWeight||0:0
    swim.setEffectiveWeight(buoy);swim.timeScale=s.swim?.62+Math.min(.68,s.speed*.31):0
    row.setEffectiveWeight(rowing*(1-buoy));row.time=(s.rowPhase||0)*row.getClip().duration
    if(s.swim||s.boating){weight=0}
    else if(vault){
      rail.time=Math.min(1.29,vault.time*.99)
      weight=1-lift
      jump.time=(11+19*T.MathUtils.smoothstep(vault.time,.05,1.38))/30
    }else if(stage==='prepare'){
      jump.time=(11/30)*Math.min(1,t/.24)
      weight=Math.min(1,t/.19)
    }else if(airborne){
      const flight=T.MathUtils.clamp((1-s.verticalSpeed/cfg.jumpVelocity)/2,0,1)
      jump.time=(11+19*flight)/30
      weight=1
    }else if(stage==='recover'){
      contact=Math.max(0,Math.min(1,((20/30)-t)/.19))
      land.time=Math.min(t,20/30-.0001)
    }
    jump.setEffectiveWeight(weight)
    land.setEffectiveWeight(contact)
    const base=Math.max(0,1-weight-contact-lift-buoy-rowing*(1-buoy))
    const gait=driveClips?
      Math.min(1,s.speed/.7)+T.MathUtils.clamp(T.MathUtils.inverseLerp(speeds[0],speeds[1],s.speed),0,1)
      :T.MathUtils.smoothstep(s.speed,0,cfg.walkSpeed)+Math.min(s.moveBlend??0,runWeight(s.speed))
    idle.setEffectiveWeight(base*Math.max(0,1-gait))
    walk.setEffectiveWeight(base*(1-Math.abs(1-gait)))
    const fast=sprint?T.MathUtils.clamp(T.MathUtils.inverseLerp(speeds[1],speeds[2],s.speed),0,1):0
    run.setEffectiveWeight(base*Math.max(0,gait-1-fast))
    const phase=s.phase/(driveClips?2:1)
    if(sprint){
      sprint.setEffectiveWeight(base*fast)
      sprint.time=phase*sprint.getClip().duration
    }
    walk.time=phase*walk.getClip().duration
    run.time=phase*run.getClip().duration
    bones.Pelvis.position.copy(cleanPelvis)
    for(const [link,rotation] of links)link.quaternion.copy(rotation)
    mixer.update(dt)
    cleanPelvis.copy(bones.Pelvis.position)
    for(const [link,rotation] of links)rotation.copy(link.quaternion)
    root.position.copy(s.p)
    // The controller clears the rail with its shortened capsule. Tuck
    // the hips within that envelope while the feet pass over the top.
    if(vault)root.position.y-=.53*lift
    root.rotation.set(0,s.angle,0,"YXZ")
    if(buoy){
      // Pitch the captured swimmer around the hips to keep the kick submerged.
      const pivot=bones.Pelvis.getWorldPosition(new T.Vector3())
      root.rotateX(-.225*buoy)
      root.position.add(pivot.sub(bones.Pelvis.getWorldPosition(new T.Vector3())))
    }
    root.updateMatrixWorld(true)
    if(vault){
      const t=vault.time
      const brace=T.MathUtils.smoothstep(t,0,.14)*(1-T.MathUtils.smoothstep(t,.52,.75))
      for(const [side,k] of [[1,'L'],[-1,'R']]){
        const ankle=bones['Foot'+k]
        const now=ankle.getWorldPosition(new T.Vector3())
        const start=side>0?.13:.28,end=side>0?.79:1.01
        const fold=T.MathUtils.smoothstep(t,start,start+.22)*(1-T.MathUtils.smoothstep(t,end,1.30))
        const step=s.p.clone().add(new T.Vector3(.15*side,.10,side>0?.31:-.23+.27*T.MathUtils.smoothstep(t,.75,1.07)).applyQuaternion(root.quaternion))
        const pole=new T.Vector3(side*.46,.5,1).applyQuaternion(root.quaternion)
        solve(bones['Thigh'+k],bones['Shin'+k],ankle,now.lerp(step,fold),pole)
        const target=vault.hand.clone().add(new T.Vector3(.20*side,0,0).applyQuaternion(root.quaternion))
        const hand=bones['Hand'+k]
        solve(bones['Arm'+k],bones['Forearm'+k],hand,hand.getWorldPosition(new T.Vector3()).lerp(target,brace*(side>0?1-T.MathUtils.smoothstep(t,.4,.59):1)),new T.Vector3(side,-.4,-.3).applyQuaternion(root.quaternion))
      }
    }else if(floor)adapt(s,dt,floor)
  }
  return {root,bones,update,mixer}
}

// Keep the captured swing, correcting only the stance foot for local relief.
function terrain(root,bones,solve){
  const ik=cfg.ik, V=T.Vector3
  const legs=['L','R'].map(side=>({
    thigh:bones['Thigh'+side],shin:bones['Shin'+side],foot:bones['Foot'+side],
    phase:side==='L'?0:.5,offset:0,lock:null
  }))
  const pelvis=bones.Pelvis
  let drop=0
  return (s,dt,floor)=>{
    const enabled=s.ground&&!s.jumpStage&&!s.swim&&s.speed<3.4
    const alpha=1-Math.exp(-dt/ik.blendTime)
    for(const leg of legs){
      const ankle=leg.foot.getWorldPosition(new V())
      const probe=new V(0,0,cfg.probeRadius/2).applyQuaternion(root.quaternion).add(ankle)
      probe.y=s.p.y
      const hit=enabled&&floor(probe,ik.footSnap,ik.rayLength)
      const phase=(s.phase+leg.phase)%1
      const stance=hit&&(s.speed<.08||phase<.46-.22*runWeight(s.speed))
      const offset=stance?T.MathUtils.clamp(hit.y-s.p.y,-ik.maxCorrection,ik.maxCorrection):0
      leg.offset+=(offset-leg.offset)*alpha
      leg.target=ankle.clone()
      leg.target.y+=leg.offset
      if(!stance||s.speed<.08){leg.lock=null;continue}
      leg.lock??=ankle.clone()
      const correction=leg.lock.clone().sub(ankle)
      correction.y=0
      const fade=1-T.MathUtils.smoothstep(phase,.32-.18*runWeight(s.speed),.46-.22*runWeight(s.speed))
      leg.target.addScaledVector(correction.clampLength(0,.065),fade)
    }
    drop+=(Math.max(-ik.pelvisMaxDrop,Math.min(0,...legs.map(l=>l.offset)))-drop)*alpha
    pelvis.position.y+=drop
    for(const {thigh,shin,foot,target} of legs){
      const rotation=foot.getWorldQuaternion(new T.Quaternion())
      solve(thigh,shin,foot,target,new V(0,0,1).applyQuaternion(root.quaternion))
      foot.quaternion.copy(shin.getWorldQuaternion(new T.Quaternion()).invert().multiply(rotation))
    }
    root.updateMatrixWorld(true)
  }
}
