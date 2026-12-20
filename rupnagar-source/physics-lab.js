import tuning from './player/gta-lab-tuning.json'
import {NPCBrain} from './player/npc-brain-v2.mjs'
import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {villagers} from './player/villagers'
import {impact} from './player/impact'

const select=document.querySelector('#actors')
const button=document.querySelector('#hit')
const state=document.querySelector('#state')
const gtaMass=document.querySelector('#gtaMass')
const view=document.querySelector('#view')
await R.init()
const world=new R.World({x:0,y:-9.81,z:0})
world.timestep=1/60
world.createCollider(R.ColliderDesc.trimesh(
  new Float32Array([-520,2,-520,-520,2,520,520,2,520,520,2,-520]),
  new Uint32Array([0,1,2,0,2,3])))
const scene=new T.Scene()
scene.background=new T.Color(0x293d35)
scene.add(new T.HemisphereLight(0xf1fffa,0xa59c82,2))
const sun=new T.DirectionalLight(0xffeee1,2.4)
sun.position.set(3,8,6);scene.add(sun)
const floor=new T.Mesh(new T.PlaneGeometry(24,24),new T.MeshStandardMaterial({color:0x62776b}))
floor.rotation.x=-Math.PI/2;scene.add(floor)
const grid=new T.GridHelper(24,24,0x94a99b,0x6d8275)
scene.add(grid)
const renderer=new T.WebGLRenderer({antialias:true})
renderer.setPixelRatio(Math.min(1.5,devicePixelRatio))
view.append(renderer.domElement)
const camera=new T.PerspectiveCamera(42,1,.1,40)
const orbit=new OrbitControls(camera,renderer.domElement)
orbit.enablePan=false
const s={p:new T.Vector3(),motionX:0,motionZ:0}
const people=villagers(scene,{world,cast:()=>null},s,()=>{})
people.officer('station',-19,105,-17,105,0)
for(const [i,a] of people.residents.entries())select.add(new Option(a.name,i))
const brains=new Map(people.residents.map(a=>[a,new NPCBrain({role:a.police?'police':'pedestrian'})]))
let threatUntil=0
let actor,clock=0,decision,nextSense=0,impactEvent
function choose(){
  actor=people.residents[Number(select.value)]
  s.p.set(actor.x,2,actor.z+2.5)
  floor.position.set(actor.x,2,actor.z)
  grid.position.set(actor.x,2.005,actor.z)
  orbit.target.set(actor.x,2.8,actor.z)
  camera.position.set(actor.x+2,3.4,actor.z+4)
  orbit.update()
  nextSense=0
  threatUntil=0
}
select.onchange=choose
choose()
button.onclick=()=>{
  if(actor.model&&!actor.fall){
    impactEvent={source:'lab-impulse'}
    threatUntil=clock+3
    const cfg=actor.cfg
    const mass=gtaMass.checked?tuning.massKg:cfg.mass
    actor.cfg={...cfg,mass}
    try{
      impact(actor,world,new T.Vector3(2.5,0,-1.8).multiplyScalar(68/mass))
    }finally{actor.cfg=cfg}
    nextSense=0
  }
}
let last=performance.now(),acc=0
renderer.setAnimationLoop(now=>{
  acc+=Math.min(.1,(now-last)/1000);last=now
  while(acc>=1/60){
    acc-=1/60
    clock+=1/60
    if(impactEvent||clock>=nextSense){
      const relative=s.p.clone().sub(actor.model?.position||s.p)
      const distance=relative.length()
      const facing=new T.Vector3(0,0,1).applyQuaternion(actor.model?.quaternion||new T.Quaternion())
      const visible=distance>0&&(distance<=tuning.peripheralM||
        (distance<=tuning.sightM&&relative.normalize().angleTo(facing)<=T.MathUtils.degToRad(tuning.azimuthDeg)))
      decision=brains.get(actor).update({impact:impactEvent,attacker:visible&&clock<threatUntil?'lab-impulse':null,
        fallen:!!actor.fall&&!impactEvent,canRecover:!!actor.fall?.recovering},clock)
      impactEvent=null
      nextSense=clock+.25
    }
    if(actor.fall)actor.fall.tick(1/60)
    world.step()
    people.update(1/60)
  }
  button.disabled=!actor.model||!!actor.fall
  select.disabled=!!actor.fall
  state.textContent=actor.fall?'শরীরের ১৪টি অংশে ফিজিক্স চলছে…':actor.model?actor.name+' · '+actor.cfg.mass+' কেজি · প্রস্তুত':'মডেল লোড হচ্ছে…'
  if(actor.model&&gtaMass.checked)state.textContent+=' · ধাক্কার ওজন '+tuning.massKg+' কেজি'
  if(actor.model&&decision)state.textContent+=' · Brain v2: '+decision.state
  const {clientWidth:w,clientHeight:h}=renderer.domElement
  if(renderer.domElement.width!==Math.round(w*renderer.getPixelRatio())||renderer.domElement.height!==Math.round(h*renderer.getPixelRatio())){
    renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()
  }
  renderer.render(scene,camera)
})
