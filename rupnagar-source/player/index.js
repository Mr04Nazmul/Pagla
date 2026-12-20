import {punching} from './punch'
import {playerImpact} from './playerImpact'
import {police} from './police'
import {life} from './life'
import {villagers} from './villagers'
import {overview} from "./overview"
import {profile as cfg} from './profile'
import * as T from 'three'
import {actor} from './pose'
import {physics} from './physics'
import {state,controller,cartMode,vehicle} from './controller'
import {hud} from './hud'
const V=T.Vector3,Y=new V(0,1,0)
function props(scene,man,s,c){
 const mat=(color,metalness=0)=>new T.MeshStandardMaterial({color,metalness,roughness:.66})
 const wood=mat(0x865332),dark=mat(0x5d331d),tin=mat(0xa3b2ac,.57),green=mat(0x589729),white=mat(0xffebbf),blue=mat(0x477fa9)
 function make(parent,g,m,x=0,y=0,z=0){
  const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;parent.add(o);return o
 }
 const box=(p,m,x,y,z,w,h,d)=>make(p,new T.BoxGeometry(w,h,d),m,x,y,z)
 const crate=new T.Group();scene.add(crate)
 for(let i=0;i<5;i++)box(crate,wood,0,-.166+i*.083,0,.46,.078,.46)
 for(let x of [-.174,.174])box(crate,dark,x,0,0,.052,.429,.47)
 const litter=new T.Group();scene.add(litter);litter.position.set(-28.9,2.149,99)
 const blade=new T.CircleGeometry(.063,8)
 for(let i=0;i<22;i++){
  const l=make(litter,blade,i%3?wood:dark,Math.sin(i*3.6)*.39,.001*i,Math.cos(i*2)*.28)
  l.scale.y=.42;l.rotation.set(-1.54,0,i*1.94)
 }
 const plot=new T.Group();plot.position.copy(c.patch);scene.add(plot)
 const rows=[],stems=[]
 for(let i=0;i<4;i++){
  let z=(i-1.5)*.265
  rows.push(box(plot,dark,0,.009,z,1.43,.064,.245))
  for(let j=0;j<6;j++){
   const leaf=new T.Group();plot.add(leaf);leaf.position.set((j-2.5)*.217,.04,z)
   for(let a of [-1,0,1]){let o=make(leaf,new T.SphereGeometry(1,7,6),green,.04*a,.11,0);o.scale.set(.035,.144,.019);o.rotation.z=-.48*a}
   stems.push(leaf)
  }
 }
 const tools={}
 function prop(ids,left=false){
  let g=new T.Group();g.visible=false;tools[ids]=g
  man.bones[left?'HandL':'HandR'].add(g);g.position.y=.07
  return g
 }
 const hoe=prop('hoe harvest');box(hoe,wood,0,.118,0,.027,.79,.027);box(hoe,tin,0,.494,.064,.14,.026,.14)
 const bottle=prop('water');make(bottle,new T.CylinderGeometry(.032,.035,.19,16),blue);make(bottle,new T.CylinderGeometry(.021,.027,.046),white,0,.11)
 const cup=prop('tea');make(cup,new T.CylinderGeometry(.043,.029,.092,18),white)
 const rice=prop('rice',true);make(rice,new T.CylinderGeometry(.116,.096,.021,24),tin);const portion=make(rice,new T.SphereGeometry(.087,16,10),white,0,.016)
 make(prop('fruit'),new T.SphereGeometry(.045,16,10),green)
 const rod=prop('fish');box(rod,wood,0,.8,0,.017,1.92,.017)
 const phone=prop('phone');box(phone,tin,0,0,0,.08,.157,.012)
 const book=prop('read');box(book,white,0,0,0,.24,.18,.027)
 const can=prop('waterCrop');make(can,new T.CylinderGeometry(.09,.094,.18),tin);box(can,tin,0,.015,.13,.041,.044,.135)
 const broom=prop('sweep');box(broom,wood,0,0,0,.024,1.23,.024);make(broom,new T.CylinderGeometry(.026,.13,.32),wood,0,.68)
 return ()=>{
  crate.position.copy(c.body.translation())
  if(s.carry)crate.position.copy(s.p).add(new V(0,1,.38).applyAxisAngle(Y,s.angle))
  litter.visible=!s.swept
  for(let r of rows)r.position.y=s.plot?.027:0
  for(let leaf of stems)leaf.scale.setScalar([0,0,.43,1][s.plot])
  for(let [ids,g] of Object.entries(tools))g.visible=ids.split(' ').includes(s.action?.id)
  portion.scale.y=.4*(1-(s.action?.id==='rice'?s.action.elapsed/s.action.duration:0))
 }
}
export async function start({scene,cam,canvas,bank}){
 const s=state()
 const [man,ph]=await Promise.all([actor(),physics(scene,s.p)])
 scene.add(man.root)
 const c=controller(s,ph,bank),ui=hud(s,c,canvas),display=props(scene,man,s,c)
 if(cartMode)ph.transport=await (await import('../transport/cart')).manual(scene,s,ph,man,vehicle)
 if(cartMode)ph.boats=(await import('../transport/boats')).boats(scene,ph,s,man)
 const orbit=overview(cam,s,ui)
 ph.impacts=playerImpact(s,ph,man)
 const people=villagers(scene,ph,s,c.tell)
 c.combat=punching(s,man,ph,people,c)
 c.police=police(s,c,ph,people)
 ph.beforeStep(people.tick)
 c.life=life(scene,cam,canvas,s,c,man,bank)
 let d=s.zoom
 function update(dt,manual=false){
  if(orbit(dt))return
  if(!manual)ui.read()
  c.combat.restore()
  c.update(dt)
  people.update(dt)
  c.police.update()
  ph.transport?.restore()
  if(!s.downed)man.update(s,dt,s.riding||s.boating||s.swim?null:ph.floor)
  c.combat.update();display();c.life.update(dt)
  ph.transport?.paint();ph.boats?.paint()
  const yaw=s.yaw+(s.look?Math.PI:0)
  const focus=s.p.clone().add(new V(0,s.boating?1.48:s.swim?1.35:s.riding?1.15:s.sleep?.21:s.seat?.76:s.short?.96:s.first?1.56:1.02,0))
  if(s.vault)focus.y-=.50*(s.p.y-s.vault.start.y)
  if(s.downed)focus.copy(man.bones.Pelvis.getWorldPosition(new V())).add(new V(0,.35,0))
  const pitch=s.boating?Math.max(.48,s.pitch):s.swim?Math.max(.19,s.pitch):s.pitch
  const dir=new V(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
  const range=s.first?.005:s.boating?7:s.zoom*(cam.aspect<1?1.28:1)
  const hit=ph.cast(focus,dir,range+.18)
  const limit=hit?Math.max(.015,hit.timeOfImpact-cfg.headRadius-.045):range
  d=Math.min(limit,T.MathUtils.damp(d,range,9,dt))
  man.root.visible=d>.47&&!s.first
  cam.position.copy(focus).addScaledVector(dir,d)
  if(s.swim)cam.position.y=Math.max(.22,cam.position.y)
  cam.lookAt(focus.clone().addScaledVector(dir,-.04))
  cam.near=cartMode?.075:.035;cam.fov=cam.aspect<1?67:47;cam.updateProjectionMatrix()
  ui.paint()
 }
 addEventListener('pagehide',c.save)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)c.save()})
 for(let j=0;j<24;j++){c.update(1/60);man.update(s,1/60,ph.floor)}
 return {update,s,man,c,ph,ui,people}
}
