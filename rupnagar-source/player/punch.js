import {Vector3 as V,MathUtils as M} from 'three'
import {solve} from './pose'
import {impact} from './impact'

export function punching(s,man,ph,people,c){
  let start=-10,hit=false
  const b=man.bones
  const curls=new Map()
  function restore(){
    for(const [joint,q] of curls)joint.quaternion.copy(q)
    curls.clear()
  }
  const ready=()=>s.ground&&!s.downed&&!s.riding&&!s.pushing&&!s.swim&&!s.boating&&!s.carry&&!s.action&&!s.seat&&!s.jumpStage&&!s.vault&&!s.fall
  function punch(){
    if(!ready()||s.t-start<.68)return
    if(s.stamina<5)return c.tell('একটু বিশ্রাম নিন')
    s.stamina-=5;start=s.t;hit=false
  }
  function update(){
    const t=s.t-start
    if(t>.55)return
    if(!ready()){start=-10;return}
    const forward=new V(Math.sin(s.angle),0,Math.cos(s.angle))
    const shoulder=b.ArmR.getWorldPosition(new V())
    const side=new V(-forward.z,0,forward.x)
    const reach=M.smoothstep(t,.10,.23)*(1-M.smoothstep(t,.25,.41))
    const weight=M.smoothstep(t,0,.1)*(1-M.smoothstep(t,.36,.55))
    const target=shoulder.clone().addScaledVector(forward,.17+.5*reach).addScaledVector(side,-.13*reach)
    target.y+=.09*(1-reach)
    const hand=b.HandR.getWorldPosition(new V())
    solve(b.ArmR,b.ForearmR,b.HandR,hand.lerp(target,weight),side.setY(-1))
    for(const bone of b.HandR.children){
      if(!bone.isBone||bone.name.startsWith('finger1'))continue
      for(let joint=bone;joint?.isBone;joint=joint.children[0]){
        curls.set(joint,joint.quaternion.clone())
        joint.rotateX(weight*.95)
      }
    }
    if(t<.2||hit)return
    hit=true
    const fist=b.HandR.getWorldPosition(new V()).addScaledVector(forward,.09)
    let victim,nearest=.46
    for(const a of people.residents){
      if(!a.model||a.fall)continue
      const chest=a.model.position.clone().setY(a.model.position.y+a.h*.73)
      const d=chest.distanceTo(fist)
      const dir=chest.sub(shoulder),r=dir.length()
      if(d>=nearest||r>1.08||dir.dot(forward)<.2||ph.cast(shoulder,dir.normalize(),Math.max(0,r-.32)))continue
      nearest=d;victim=a
    }
    if(!victim)return
    c.police.assault(victim)
    impact(victim,ph.world,forward.multiplyScalar(3.1))
    for(const a of people.residents){
      if(a.police||!a.model||a.fall)continue
      const away=a.model.position.clone().sub(s.p)
      if(away.length()>7)continue
      away.normalize();a.fear=1.7;a.escapeX=away.x;a.escapeZ=away.z
    }
  }
  return {punch,update,restore}
}
