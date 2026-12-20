import {second} from '../cast.js'
import {inspectRail,crossRail} from './vault'
import {driveClips,stride} from './gait'
import {driveMovement} from './drive-movement'
import tune from './drive-tuning.json'
import {profile as cfg} from './profile'
import {review,runWeight} from './capture'
import * as T from 'three'
import layout from '../layout.json'
import {sound} from './audio'
const V=T.Vector3,Y=new V(0,1,0),{sin,cos,PI,min,max,abs}=Math,clamp=T.MathUtils.clamp
const spawn=[-32,2.15,100]
export const vehicle=new URLSearchParams(location.search).get('transport')
export const cartMode=review&&['roadster','rickshaw','van','handcart'].includes(vehicle)
const savedVillage=cartMode&&new URLSearchParams(location.search).has('villageSave')&&!new URLSearchParams(location.search).has('ghat')
export const key=second?'amar.henley.2':cartMode&&!savedVillage?'amar.handcart.1':review?'amar.motion.1':'amar.player.1'
export const items=['hoe','seed','can','rice','water','fruit','tea','rod','broom','phone','book','crop','fish']
export const label={hoe:'কোদাল',seed:'বীজ',can:'পানির ঝাঁঝরি',rice:'ভাত',water:'পানি',tea:'চা',fruit:'ফল',rod:'ছিপ',broom:'ঝাড়ু',crop:'ফসল',fish:'মাছ',phone:'ফোন',book:'বই'}
export function state(){
 let data={}
 try{data=JSON.parse(localStorage.getItem(key))||{}}catch{}
 if(!data||typeof data!=='object'||(cartMode&&!savedVillage))data={}
 if(data.pos&&(!Array.isArray(data.pos)||data.pos.length!==3||!data.pos.every(Number.isFinite)||Math.abs(data.pos[0])>499.6||Math.abs(data.pos[2])>499.6||data.pos[1]<-4||data.pos[1]>40))delete data.pos
 const p=new V(...(data.pos||spawn))
 if(cartMode&&!data.pos&&vehicle!=="handcart")p.z=97.11
 if(cartMode&&new URLSearchParams(location.search).has("ghat"))p.set(239.92,.69,87.28)
 return {health:100,energy:100,stamina:100,hunger:16,thirst:19,fatigue:0,hygiene:89,mood:86,injury:0,money:500,level:1,
 bag:{hoe:1,seed:5,can:3,rice:2,water:3,fruit:2,tea:1,rod:1,broom:1,phone:1,book:1,crop:0,fish:0},slots:['hoe','seed','can','rice','water'],slot:0,
 yaw:PI/2,pitch:.129,zoom:3.82,angle:PI/2,sensitivity:1,size:1,opacity:1,left:false,first:false,volume:.45,mapScale:1,plot:0,done:0,doors:{},crate:[-30,2.48,101.52],
 ...data,p,t:0,phase:0,stride:1.38,lookYaw:0,short:false,ground:false,land:0,fall:0,swim:false,seat:null,seatHeight:0,sleep:false,speed:0,lateral:0,forward:1,pulse:0,voice:0,message:'',action:null,expression:null}
}
export function controller(s,ph,bank){
 const a=sound(s),p=s.p,v=new V(),input={x:0,y:0,run:false,slow:false},facing=new V()
 let grace=0,peak=p.y
 let vy=0,crouched=false,jump=false,acc=0,notice=0,saveT=0,step=0,breath=0,turn=0
 const drive=driveMovement()
 const body=ph.crate(s.crate)
 const local=(b,x,y,z)=>new V(x,y,z).applyAxisAngle(Y,b.rotation*PI/180).add(new V(b.x,0,b.z))
 const targets=[]
 const point=(id,pos,angle=0)=>targets.push({id,pos,angle})
 for(let b of layout.buildings){
  let angle=b.rotation*PI/180
  if(b.type==='home'){
   point('bed',local(b,-.956,2.966,-.98),angle+PI/2)
   point('chair',local(b,1.47,2.73,3.58),angle)
   point('pump',local(b,5.63,2.15,4.58),angle)
  }
  if(['tea','restaurant','sweets'].includes(b.type))point('bench',local(b,-1.3,2.52,4.47),angle)
 }
 for(let d of ph.moving){
  d.open=s.doors[d.hinge.name]??true;d.goal=d.open?PI/2:0;d.hinge.rotation.y=d.goal
  targets.push({id:'door',pos:d.hinge.parent.position.clone().add(new V(0,0,3).applyQuaternion(d.hinge.parent.quaternion)),d})
 }
 const patch=new V(-27.1,2.05,104.45)
 point('sweep',new V(-28.9,2.14,99));point('plot',patch);point('shop',new V(-24,2.23,89))
 const cratePos=()=>new V().copy(body.translation())
 function tell(msg){s.message=msg;notice=s.t+2.1}
 function save(){
  if(cartMode&&(!savedVillage||s.riding||s.pushing||s.boating||s.swim||!s.ground))return
  const out={pos:p.toArray(),crate:cratePos().toArray()}
  for(const k of 'health energy stamina hunger thirst fatigue hygiene mood injury money market police level bag slots slot yaw pitch zoom angle sensitivity size opacity left first volume mapScale plot done doors swept'.split(' '))out[k]=s[k]
  if(s.seat||s.carry||s.action?.sitting||s.action?.id==='stand'){try{const last=JSON.parse(localStorage.getItem(key));out.pos=last?.pos||spawn;out.crate=last?.crate||s.crate}catch{}}
  try{localStorage.setItem(key,JSON.stringify(out))}catch{}
 }
 function nearby(){
  const t=targets.filter(t=>!(t.id==="sweep"&&s.swept)&&t.pos.distanceToSquared(p)<(t.id==='shop'?8:3.24))
  if(cratePos().distanceTo(p)<1.58)t.push({id:'box',pos:cratePos()})
  if(abs(bank(p.x,p.z))<2.75)t.push({id:'shore',pos:p.clone()})
  return t.sort((a,b)=>a.pos.distanceToSquared(p)-b.pos.distanceToSquared(p))
 }
 const plantIDs=['hoe','sow','waterCrop','harvest']
 const requires={hoe:'hoe',sow:'seed',waterCrop:'can',rice:'rice',water:'water',tea:'tea',fruit:'fruit',fish:'rod',sweep:'broom',read:'book',phone:'phone'}
 const targetId={sweep:'sweep',door:'door',bed:'bed',chair:'chair',bench:'bench',wash:'pump',pickup:'box',fish:'shore',sell:'shop',buy:'shop'}
 const duration={door:.9,water:1.6,tea:1.8,rice:2.1,fruit:1.8,hoe:2.1,sow:1.7,waterCrop:2,harvest:2.6,fish:6,sweep:3,wash:2.6,phone:5,read:5,yawn:2.7,lie:1.2,wake:1.1,stand:.8,ground:.83,bed:1.05,chair:1.05,bench:1.05}
 const deny=msg=>{tell(msg);return false}
 function act(id){
  if(s.boating||s.pushing||s.riding)return false
  if((id==='buy'||id==='sell')&&!(Math.abs(p.x+24)<2.56&&p.z>86.9&&p.z<90.84))return false
  if(review&&id!=='jump')return false
  if(id==='cancel'){
   if(['stand','wake','door'].includes(s.action?.id))return false
   if(s.action?.start&&s.action.sitting){p.copy(s.action.start);ph.place()}
   s.action=null;s.expression=null;s.pulse=0;a.stop();return true
  }
  if(s.downed||s.jumpStage||s.action||s.fall>0)return deny('কাজ চলছে')
  if(id==='jump'){if(!jump&&!s.jumpStage&&!s.seat&&!s.carry&&(s.ground||grace>0)&&!s.short&&s.stamina>=8&&!s.swim){jump=true;return true}return false}
  if(id==='crouch'&&!s.seat&&!s.swim){crouched=!crouched;return true}
  if(!s.ground&&!s.seat||s.swim)return false
  if(s.carry&&id!=='drop'||!s.carry&&id==='drop')return false
  if(s.sleep&&id!=='wake'||!s.sleep&&id==='wake')return false
  if(id==='lie'&&!['ground','bed'].includes(s.seat)||id==='stand'&&!s.seat)return false
  if(s.seat&&!['stand','lie','wake','talk','rice','fruit','tea','water','read','phone','laugh','wave','nod','shake','happy','angry','sad','fear','yawn','surprise','cry','tired','pain'].includes(id))return false
  const work=plantIDs.includes(id)||['fish','sweep'].includes(id)
  const required=requires[id]
  if(required&&!s.bag[required])return deny(label[required]+' নেই')
  if(plantIDs.includes(id)&&id!==plantIDs[s.plot])return false
  if(work&&s.energy<3)return deny('বিশ্রাম নিন')
  if(id==='buy'&&s.money<25||id==='sell'&&!s.bag.crop)return false
  const tid=plantIDs.includes(id)?'plot':targetId[id],target=nearby().find(n=>n.id===tid)
  if(tid&&!target)return deny('আরও কাছে যান')
  if(id==='talk')a.talk()
  if(id==='door'){
   const d=target.d
   if(d.open&&p.distanceTo(target.pos)<.38)return deny('একটু পিছিয়ে যান')
   d.open=!d.open;d.goal=d.open?PI/2:0;s.doors[d.hinge.name]=d.open;a.play('door')
  }
  if(id==='pickup'||['chair','bed','ground','bench'].includes(id))save()
  const sitting=['bed','bench','chair','ground'].includes(id)
  const task=s.action={id,target,start:p.clone(),angle:s.angle,elapsed:0,duration:(id==='talk'?a.duration:duration[id]||2)*(work&&s.energy<20?1.6:1),work,sitting}
  if(sitting){s.before=p.toArray();s.beforeAngle=s.angle}
  if(id==='wake')s.sleep=false
  if(id==='stand'){s.seat=null;s.seatHeight=0}
  if(['happy','angry','sad','fear','yawn','surprise','cry','pain','tired'].includes(id))s.expression=id
  return true
 }
 function complete(t){
  const id=t.id
  if(t.sitting){s.seat=id;s.seatHeight=t.target?max(.35,t.target.pos.y-t.start.y):0}
  if(id==='lie')s.sleep=true
  if(id==='pickup'){s.carry=true;body.setEnabled(false)}
  if(id==='drop'){body.setTranslation(p.clone().addScaledVector(facing,.79).add(new V(0,.46,0)),true);body.setEnabled(true);s.carry=false}
  if(['rice','fruit','tea','water'].includes(id)){
   s.bag[id]--;if(id==='rice'||id==='fruit')s.hunger=max(0,s.hunger-32);else s.thirst=max(0,s.thirst-36)
   s.energy=min(100,s.energy+4)
  }
  if(t.work){s.energy-=3;s.hygiene-=1;s.done++}
  if(plantIDs.includes(id)){s.plot=(s.plot+1)%4;if(id==='sow')s.bag.seed--;if(id==='waterCrop')s.bag.can--;if(id==='harvest')s.bag.crop++}
  if(id==='wash'){s.hygiene=100;s.bag.can=3}
  if(id==='sweep')s.swept=true
  if(id==='fish')s.bag.fish++
  if(id==='sell'){s.bag.crop--;s.money+=60}
  if(id==='buy'){s.money-=25;s.bag.seed+=3;s.bag.rice++;s.bag.water++}
  if(['read','laugh','phone'].includes(id))s.mood=min(100,s.mood+5)
  a.play(id);s.action=null;s.expression=null;s.pulse=0;a.stop()
  if(id==='stand'||t.sitting)ph.place()
  save()
 }
 function tick(dt){
  s.t+=dt;saveT+=dt
  if(ph.impacts?.step(dt)){
   v.setScalar(0);vy=0;jump=false;s.speed=0;peak=p.y;return
  }
  if(saveT>4){saveT=0;save()}
  if(s.t>notice)s.message=''
  s.land=max(0,s.land-dt*4);s.fall=max(0,s.fall-dt)
  let task=s.action
  if(task){
   task.elapsed+=dt;let u=min(1,task.elapsed/task.duration),e=u*u*(3-2*u)
   s.pulse=sin(u*PI);s.voice=a.level()
   if(task.target){
    const target=task.target,dir=target.pos.clone().sub(task.start)
    const dest=task.sitting?target.angle:Math.atan2(dir.x,dir.z)
    s.angle=task.angle+Math.atan2(sin(dest-task.angle),cos(dest-task.angle))*min(1,u*4)
    if(task.sitting)p.lerpVectors(task.start,target.pos,e)
   }
   if(task.id==='stand')p.lerpVectors(task.start,new V(...s.before),e)
   if(u>=1)complete(task)
  }
  const locked=s.seat||task||s.fall>0
  s.hunger=min(100,s.hunger+dt*.014);s.thirst=min(100,s.thirst+dt*.021)
  s.fatigue=clamp(s.fatigue+dt*(s.sleep?-4:s.seat?-.6:.009),0,100)
  s.energy=clamp(s.energy+dt*(s.sleep?3:s.seat?.47:-.004),0,100)
  if(s.hunger>96||s.thirst>96)s.energy=max(0,s.energy-dt*.12)
  if(s.sleep){s.injury=max(0,s.injury-.3*dt);s.health=min(100,s.health+.35*dt)}
  if(s.seat||task?.sitting||task?.id==='stand'){s.speed=0;v.setScalar(0);return}
  if(ph.boats?.tick(dt,input)){jump=false;v.setScalar(0);vy=0;peak=p.y;return}
  if(ph.transport?.ride?.tick(dt,input)){jump=false;v.setScalar(0);vy=0;peak=p.y;return}
  const push=ph.transport?.tick(dt,input)
  if(s.riding){jump=false;v.setScalar(0);vy=0;return}
  if(push)jump=false
  if(jump&&review&&!locked&&s.ground&&!s.swim){
   s.vault=inspectRail(ph,s)
   if(s.vault){s.jumpStage='vault';s.stamina-=8;jump=false;v.setScalar(0);vy=0}
  }
  if(s.vault){crossRail(ph,s,dt);peak=p.y;return}
  const margin=bank(p.x,p.z)
  if(margin<0&&p.y<-.48&&!s.pushing){
    const bottom=ph.floor(new V(p.x,0,p.z),.12,6)
    s.depth=bottom?Math.max(0,-bottom.y):0
    s.swim=s.depth>(s.swim?.91:1.08)&&p.y<-.72
  }else s.swim=false
  if(s.swim){jump=false;s.jumpStage=null;s.fall=0;peak=p.y}
  const x=locked?0:input.x,y=locked?0:input.y,n=min(1,Math.hypot(x,y))
  if(s.stamina<3)s.winded=true;else if(s.stamina>24)s.winded=false
  const sprint=!push&&n>.15&&input.run&&!s.winded&&!crouched&&!s.carry&&!s.swim
  const stickRun=!push&&input.analog&&(review?!s.winded:n>.91)
  const pace=(s.swim?(input.run&&s.stamina>5?2.25:1.38):s.carry?1.03:crouched?.84:input.slow?.63:sprint||stickRun?cfg.runSpeed:cfg.walkSpeed)*(s.energy<12?.62:1)*(1-s.injury*.004)
  s.stamina=clamp(s.stamina+dt*(sprint?-10:s.swim?(n>.1?(input.run?-3:-.65):2):6),0,100)
  if(sprint){s.energy=max(0,s.energy-dt*.24);s.thirst=min(100,s.thirst+.05*dt);if(s.t>breath){a.play('breath');breath=s.t+.68}}
  if(!review&&!task&&!s.fall){
   const dest=PI-s.yaw,delta=Math.atan2(sin(dest-s.angle),cos(dest-s.angle))
   s.angle+=delta*(1-Math.exp(-dt*cfg.turnSpeed))
  }
  s.lookYaw=Math.atan2(sin(PI-s.yaw-s.angle),cos(PI-s.yaw-s.angle))
  facing.set(sin(s.angle),0,cos(s.angle))
  const desired=new V(x*cos(s.yaw)+y*sin(s.yaw),0,x*sin(s.yaw)-y*cos(s.yaw)).normalize().multiplyScalar(n*pace)
  const traction=s.surface==='grass'?.85:s.surface==='wood'?.95:1
  const rate=desired.lengthSq()<v.lengthSq()?cfg.deceleration:cfg.acceleration
  if(push)v.copy(push)
  else if(locked)v.setScalar(0)
  else if(s.swim){
    if(n>.08){
      const d=Math.atan2(desired.x,desired.z)-s.angle
      s.angle+=Math.atan2(sin(d),cos(d))*(1-Math.exp(-dt*5))
    }
    if(p.x>200&&margin<-4)desired.z+=.15
    v.lerp(desired,1-Math.exp(-dt*3.25))
  }
  else if(review)drive(s,v,desired,n,sprint,dt)
  else v.add(desired.sub(v).clampLength(0,dt*rate*(s.ground||s.swim?traction:cfg.airControl)))
  if(jump&&!locked&&!s.swim&&(s.ground||grace>0)){
   s.jumpStage='prepare';s.jumpTime=s.ground&&review?0:.24
  }
  jump=false
  if(s.jumpStage)s.jumpTime+=dt
  if(s.jumpStage==='prepare'&&(s.jumpTime>=.24||!s.ground)){
   vy=cfg.jumpVelocity;s.stamina-=8;s.ground=false;grace=0;a.play('jump')
   s.jumpStage='air';s.jumpTime=0
  }
  if(s.jumpStage==='recover'&&s.jumpTime>=20/30)s.jumpStage=null

  vy=s.swim?clamp(vy+dt*((-1.01-p.y)*38-10*vy),-1.8,1.3):max(-cfg.maxFallSpeed,vy-dt*cfg.gravity)
  const old=p.clone(),result=ph.step(new V(v.x,vy,v.z).multiplyScalar(dt),crouched||s.swim,s.speed>cfg.walkSpeed+.4)
  peak=max(peak,p.y)
  s.verticalSpeed=vy
  if(s.swim)s.jumpStage=null
  const landingJump=result.ground&&vy<=0&&s.jumpStage==='air'
  if(landingJump){
   s.jumpStage='recover';s.jumpTime=0
  }
  if(!s.swim&&result.ground&&!s.ground&&vy<-2.1){
   a.play('land');s.land=1
   const heightLimit=landingJump?tune.LandRollHeightFromJump:tune.LandRollHeight
   const hardFall=review
    ? vy<tune.VelocityZThresholdForSuperHighFall||(vy<tune.VelocityZThresholdForHighHighFall&&peak-p.y>heightLimit)
    : vy < -cfg.fallRagdollImpactSpeed||peak-p.y>cfg.fallRagdollDropHeight
   if(hardFall){s.knockdown=v.clone().setY(0).clampLength(0,3);s.fall=1.62;s.injury=min(100,s.injury+abs(vy));s.health=max(1,s.health-abs(vy))}
  }
  if(result.ground)peak=p.y
  grace=result.ground?cfg.coyoteTime:max(0,grace-dt)
  s.ground=result.ground&&vy<=0;s.short=result.short
  if(s.ground||vy>0&&result.d.y<vy*dt*.4)vy=0
  const travel=p.clone().sub(old);travel.y=0
  const actual=travel.length()
  s.speed=T.MathUtils.damp(s.speed,actual/dt,15,dt)
  if(actual>.00025){
   travel.normalize();s.forward=travel.dot(facing);s.lateral=travel.dot(new V(cos(s.angle),0,-sin(s.angle)))
  }
  s.stride=driveClips?stride(s.speed):review?2*T.MathUtils.lerp(cfg.walkCycle.strideLength,cfg.runCycle.strideLength,min(s.moveBlend||0,runWeight(s.speed))):clamp(.72+s.speed*.4,.8,2.58)
  if(s.ground||s.swim){
   s.phase=(s.phase+actual/s.stride)%(driveClips?2:1)
   let next=Math.floor(s.phase*2)
   if(!s.swim&&next!==step){
    step=next;s.surface=ph.floor(p)?.type||'grass';a.play(s.surface);a.play('cloth')
   }
  }
 }
 return {a,body,patch,input,act,nearby,save,tell,plantIDs,update(dt){acc+=min(.2,dt);while(acc>=cfg.dt){tick(cfg.dt);acc-=cfg.dt}}}
}
