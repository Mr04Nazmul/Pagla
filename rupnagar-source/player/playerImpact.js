import {impact} from './impact'
import {profile} from './profile'
import {Vector3} from 'three'

export function playerImpact(s,ph,man){
  const b=man.bones
  const bones={Hips:b.Pelvis,Spine:b.Spine,Spine2:b.UpperChest,Neck:b.Neck,Head:b.Head}
  bones.HeadTop_End={getWorldPosition(out){return b.Head.getWorldPosition(out).add(new Vector3(0,.19,0))}}
  for(const side of ['Left','Right']){
    for(const [name,key] of Object.entries({Arm:'Arm',ForeArm:'Forearm',Hand:'Hand',UpLeg:'Thigh',Leg:'Shin',Foot:'Foot',ToeBase:'Toe'}))
      bones[side+name]=b[key+side[0]]
  }
  const actor={model:man.root,bones,h:profile.height,cfg:profile,
    recover(at){
      s.p.copy(at);s.ground=true;s.fall=0;s.land=0;s.jumpStage=null
      man.update(s,0,ph.floor)
    }}
  return {
    step(dt){
      if(s.knockdown&&!actor.fall){
        const push=s.knockdown;s.knockdown=null
        if(ph.capsule&&!s.riding&&!s.boating&&!s.swim&&!s.action&&!s.seat&&!s.carry&&!s.short&&!s.vault){
          actor.collider=ph.capsule;actor.body=ph.capsule.parent()
          man.root.position.copy(s.p)
          impact(actor,ph.world,push)
        }
      }
      if(!actor.fall)return false
      s.downed=true
      ph.advanceRide()
      actor.fall.tick(dt)
      actor.fall?.pose()
      if(!actor.fall){s.downed=false;s.impactGrace=s.t+1}
      return true
    }
  }
}
