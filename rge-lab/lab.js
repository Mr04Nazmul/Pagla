import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {Engine} from './src/core.js'
import {R,createPhysics} from './src/physics.js'
import {createCharacter} from './src/character.js'
import {createAnimation} from './src/animation.js'

const metrics=document.querySelector('#metrics')
async function start(){
  const engine=new Engine(),physics=await createPhysics()
  const scene=new T.Scene()
  scene.background=new T.Color(0xacc2b4)
  scene.fog=new T.Fog(0xacc2b4,25,70)
  scene.add(new T.HemisphereLight(0xf4fffc,0x968573,2.1))
  const sun=new T.DirectionalLight(0xffeed3,2.3)
  sun.position.set(5,9,-3);scene.add(sun)
  const camera=new T.PerspectiveCamera(50,1,.05,80)
  const renderer=new T.WebGLRenderer({antialias:true})
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5))
  document.querySelector('#view').append(renderer.domElement)
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const {scene:model,animations}=await loader.loadAsync('./rupnagar-main-character.glb')
  const bodyVisual=new T.Group()
  model.position.y=-.85
  bodyVisual.add(model);scene.add(bodyVisual)
  function block(w,h,d,x,y,z,color){
    const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color}))
    mesh.position.set(x,y,z);scene.add(mesh)
    physics.world.createCollider(R.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(x,y,z))
  }
  block(70,.2,70,0,-.1,0,0x789b7a)
  const grid=new T.GridHelper(70,70,0x536d5b,0x698973)
  grid.position.y=.001;scene.add(grid)
  for(let i=0;i<4;i++)block(2.8,.2*(i+1),.7,0,.1*(i+1),1.5+i*.7,0xb4a285)
  block(3,.8,2,0,.4,5,0xa39176)
  block(3,2,.25,0,1,6.2,0x826a59)
  const keys=new Set(), pointers=new Map()
  window.addEventListener('keydown',event=>{
    if(['KeyW','KeyA','KeyS','KeyD','Space','ShiftLeft'].includes(event.code)){
      event.preventDefault();keys.add(event.code)
    }
  })
  window.addEventListener('keyup',event=>keys.delete(event.code))
  window.addEventListener('blur',()=>{keys.clear();pointers.clear()})
  for(const button of document.querySelectorAll('[data-key]')){
    button.onpointerdown=event=>{
      button.setPointerCapture(event.pointerId)
      pointers.set(event.pointerId,button.dataset.key)
    }
    button.onlostpointercapture=button.onpointercancel=button.onpointerup=event=>pointers.delete(event.pointerId)
  }
  const pressed=key=>keys.has(key)||[...pointers.values()].includes(key)
  engine.register('release world',{dispose:()=>physics.dispose()})
  const actor=createCharacter(physics,bodyVisual,{mass:60})
  engine.register('input',{fixedUpdate(){
    actor.axes.x=Number(pressed('KeyD'))-Number(pressed('KeyA'))
    actor.axes.z=Number(pressed('KeyW'))-Number(pressed('KeyS'))
    actor.axes.run=pressed('ShiftLeft');actor.axes.jump=pressed('Space')
  }})
  engine.register('motor',actor)
  const animation=engine.register('animation',createAnimation(model,animations,actor))
  let cost=0
  engine.register('simulation',{
    fixedUpdate(dt){
      const before=performance.now()
      physics.fixedUpdate(dt)
      cost=performance.now()-before
      if(actor.speed>.1)model.rotation.y=Math.atan2(actor.axes.x,actor.axes.z)
    },
    render:alpha=>physics.render(alpha)
  })
  let previous=performance.now(),lastReport=previous,frames=0
  renderer.setAnimationLoop(now=>{
    engine.advance(Math.max(0,(now-previous)/1000))
    previous=now;frames++
    const {clientWidth:w,clientHeight:h}=renderer.domElement
    const ratio=renderer.getPixelRatio()
    if(w&&h&&(renderer.domElement.width!==Math.floor(w*ratio)||renderer.domElement.height!==Math.floor(h*ratio))){
      renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()
    }
    const p=bodyVisual.position
    camera.position.set(p.x-2.5,p.y+2.4,p.z-4.6)
    camera.lookAt(p.x,p.y-.2,p.z+1)
    renderer.render(scene,camera)
    if(now-lastReport>=500){
      metrics.textContent=`কামাল · ${animation.state} · ${actor.speed.toFixed(1)} m/s · ${Math.round(frames*1000/(now-lastReport))} FPS · Rapier ${cost.toFixed(2)} ms`
      frames=0;lastReport=now
    }
  })
}
start().catch(error=>{metrics.textContent='ল্যাব চালু হয়নি। '+error.message;console.error(error)})
