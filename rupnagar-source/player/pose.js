import {second,asset} from '../cast.js'
import {review,capturedActor} from './capture'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
const V=T.Vector3,Q=T.Quaternion, Y=new V(0,1,0), X=new V(1,0,0)
const {sin,cos,PI,abs,sqrt,max,min}=Math,clamp=T.MathUtils.clamp
// Rotate one link in world space. Recompute local quaternion relative to its parent.
function aim(a,b,to){
 const A=a.getWorldPosition(new V()),axis=b.getWorldPosition(new V()).sub(A)
 const delta=new Q().setFromUnitVectors(axis.normalize(),to.clone().sub(A).normalize())
 const parent=a.parent.getWorldQuaternion(new Q())
 a.quaternion.premultiply(parent.clone().invert().multiply(delta).multiply(parent))
}
export function solve(a,b,c,target,pole){
 const A=a.getWorldPosition(new V()),B=b.getWorldPosition(new V()),C=c.getWorldPosition(new V())
 const l=B.distanceTo(A),r=C.distanceTo(B),D=target.clone().sub(A)
 const d=clamp(D.length(),abs(l-r)+.001,l+r-.0001)
 D.normalize()
 const x=(l*l-r*r+d*d)/(2*d)
 const bend=pole.addScaledVector(D,-pole.dot(D)).normalize()
 const elbow=A.clone().addScaledVector(D,x).addScaledVector(bend,sqrt(max(0,l*l-x*x)))
 aim(a,b,elbow);aim(b,c,A.addScaledVector(D,d))
}
function facial(root){
 const face={value:new T.Vector4()},gaze={value:new T.Vector2()},wind={value:0}
 for(const key of ['Body','Eyes','Groom','Locks']){
  root.getObjectByName(key).traverse(o=>{
   if(!o.isMesh)return
   const m=o.material=o.material.clone(),eye=key==='Eyes',pupil=eye&&m.name!=='Sclera'
   const attr=o.geometry.attributes.position
   if(key!=='Locks'){
    const neutral=new T.BufferAttribute(new Float32Array(attr.count*3),3)
    const v=new V()
    for(let i=0;i<attr.count;i++){
     o.getVertexPosition(i,v).applyMatrix4(o.matrixWorld)
     neutral.setXYZ(i,v.x,v.y,v.z)
    }
    o.geometry.setAttribute('neutral',neutral)
   }
   m.customProgramCacheKey=()=>key+m.name
   m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{face,gaze,wind})
    const code=key==='Locks'?`
     vec3 offset=vec3(.004*sin(wind*2.8+uv.x*3.),.001*sin(wind*2.),.002*cos(wind*2.3))*smoothstep(.08,.9,uv.y);`:`
     float x=neutral.x,y=neutral.y,z=neutral.z;
     float cheek=1.-smoothstep(.016,.042,abs(x));
     float nearFace=smoothstep(.099,.137,z);
     float mouth=cheek*nearFace*(1.-smoothstep(.006,.036,abs(y-1.513)));
     float lids=(1.-smoothstep(.006,.014,abs(y-1.577)))*(1.-smoothstep(.015,.024,abs(abs(x)-.031)))*nearFace;
     vec3 offset=vec3(0.);
     offset.y+=mouth*(face.y*.006*abs(x)/.027-face.z*.011*(1.-smoothstep(1.509,1.516,y)));
     offset.y+=face.w*(1.-smoothstep(.004,.015,abs(y-1.597)))*nearFace*.005;
     offset.y-=lids*(y-1.577)*face.x;
     ${eye?'offset.z-=.012*face.x;':''}
     ${pupil?'offset.xy+=gaze*(1.-face.x);':''}`
    shader.vertexShader='uniform vec4 face;uniform vec2 gaze;uniform float wind;'+(key==='Locks'?'':'attribute vec3 neutral;')+'\n'+shader.vertexShader.replace('#include <project_vertex>', code+'\ntransformed+=inverse(mat3(modelMatrix))*offset;\n#include <project_vertex>')
   }
  })
 }
 return (s,dt)=>{
  const t=s.t,a=s.action?.id
  const talking=a==='talk',laugh=a==='laugh'
  const faceType=s.expression||a
  let [smile,brows,open]=({happy:[1,.1,0],laugh:[1,.3,.6+.32*sin(20*t)],sad:[-.9,.35,0],cry:[-1,.6,.3],fear:[-.5,1,.45],pain:[-.8,-.7,.4],angry:[-.5,-1,.09],surprise:[.1,1,.84],yawn:[-.2,.7,.96],tired:[-.3,-.3,.18]})[faceType]||[0,0,0]
  let blink=max(0,1-abs((t+sin(t*.71)*.66)%3.7-2.5)*10)
  if(s.sleep||faceType==='cry')blink=1
  if(s.stamina<12||faceType==='tired')blink=max(blink,.38)
  if(talking)open=s.voice
  if(a==='rice'||a==='water'||a==='tea'||a==='fruit')open=.5*s.pulse
  face.value.lerp(new T.Vector4(blink,smile,open,brows),1-Math.exp(-dt*27))
  gaze.value.set(.0022*sin(t*1.47),.00065*cos(t*2.17))
  wind.value=t
 }
}
export async function actor(){
 const model=(await new GLTFLoader(new T.LoadingManager()).setMeshoptDecoder(MeshoptDecoder).loadAsync(asset(true))).scene
 model.updateMatrixWorld(true)
 const bounds=new T.Box3().setFromObject(model,true),scale=1.7/(bounds.max.y-bounds.min.y)
 model.scale.multiplyScalar(scale);model.position.y=-bounds.min.y*scale
 const root=new T.Group();root.add(model);root.updateMatrixWorld(true)
 const bones={},rest={},last={}
 model.traverse(o=>{
  if(o.isMesh){o.castShadow=o.receiveShadow=true;o.frustumCulled=false}
  if(o.isBone){bones[o.name]=o;last[o.name]=o.quaternion.clone();rest[o.name]=o.quaternion.clone()}
 })
 if(review)return capturedActor(root,model,bones,solve)
 const morph=facial(root)
 const B=(n,s)=>bones[n.replace('.','')+s],P=bones.Pelvis,origin=P.position.clone()
 let crouch=0,sit=0,lie=0,move=0,lower=0,swim=0
 function update(s,dt,floor){
  const alpha=1-Math.exp(-dt*13)
  const smooth=(x,z)=>T.MathUtils.lerp(x,+z,alpha)
  root.position.set(0,0,0);root.rotation.set(0,0,0)
  for(let n in rest)bones[n].quaternion.copy(rest[n])
  P.position.copy(origin)
  const t=s.t,phase=s.phase*2*PI,id=s.action?.id,pulse=s.pulse
  move=smooth(move,min(1,s.speed*1.6))
  crouch=smooth(crouch,s.short&&!s.seat)
  sit=smooth(sit,!!s.seat)
  lie=smooth(lie,s.sleep||s.fall>0)
  swim=smooth(swim,s.swim)
  const run=clamp((s.speed-1.8)/2.4,0,1),air=!s.ground&&!s.swim
  const breath=sin(t*(s.stamina<30?4:2.27))
  lower=smooth(lower,s.seat?(s.seat==='ground'?.75:.822):s.short?.535:0)
  const bending=['hoe','sow','waterCrop','harvest','wash','pickup','drop','sweep'].includes(id)
  const dip=bending?.15*pulse:0
  P.position.y+=-.021-lower-.75*lie*(1-sit)-dip-.08*s.land+move*(.019+.013*run)*cos(phase*2)+.002*breath
  P.position.x+=.019*sin(phase)*move+.004*sin(t*1.3)
  bones.Spine.rotateX(.1*crouch+.12*run+.38*dip*6+.12*s.land+.035*(s.energy<15))
  bones.Chest.rotateY(.1*move*sin(phase))
  bones.UpperChest.rotateX(.012*breath)
  bones.Head.rotateY(.11*sin(t*.96)+clamp(s.lookYaw,-.61,.61)+(id==='shake'?.42*sin(13*t):0))
  bones.Head.rotateX(.044*cos(t*1.17)+(id==='nod'?.25*sin(11*t):0)+(id==='laugh'?-.17+.06*cos(t*19):0))
  P.rotateX(-lie*1.47+swim*1.28)
  root.updateMatrixWorld(true)
  for(let side of [1,-1]){
   const suffix=side>0?'L':'R'
   const bone=n=>B(n,suffix)
   const u=(s.phase+(side>0?0:.5))%1
   const stance=.56-.16*run
   const w=clamp((u-stance)/(1-stance),0,1)
   const stride=s.stride*stance*(u<stance?.5-u/stance:T.MathUtils.smoothstep(w,0,1)-.5)*move
   const foot=new V(side*(.138+.028*crouch)+s.lateral*stride,.088+sin(PI*w)*(.1+.128*run)*move,s.forward*stride+.015)
   const sample=foot.clone().applyAxisAngle(Y,s.angle).add(s.p)
   const support=floor(sample)
   if(support&&!air)foot.y+=clamp(support.y-s.p.y,-.17,.23)
   if(air)foot.y+=side>0?.22:.075
   foot.lerp(new V(side*.122,.09-(s.seatHeight||0),s.seat==='ground'?.62:.47),sit)
   foot.lerp(new V(side*.13,.09-(s.seatHeight||0),.82),lie)
   foot.lerp(new V(side*.12,.83+.13*sin(t*7+side*1.57),-.77),swim)
   solve(bone('Thigh.'),bone('Shin.'),bone('Foot.'),foot,new V(side*.14,1.45*lie,1))
   let ankle=bone('Foot.'),toe=bone('Toe.')
   aim(ankle,toe,ankle.getWorldPosition(new V()).add(new V(side*.04,-.45+lie*1.7,1-lie*.95)))
   const swing=-side*sin(phase)*move
   const wrist=new V(side*(.247+.03*move),.903+.13*run+.03*swing,.07+swing*(.18+.11*run))
   wrist.lerp(new V(side*.167,.58,.29),sit)
   wrist.lerp(new V(side*.25,.135,.04),lie)
   wrist.lerp(new V(side*.45*cos(phase),1.02,.48*sin(phase)*side+.24),swim)
   if(air)wrist.lerp(new V(side*.59,1.34,.14),.79)
   if(id==='wave'&&side<0)wrist.lerp(new V(-.45+.09*sin(t*11),1.59,.23),pulse)
   if(id==='talk'||id==='laugh')wrist.lerp(new V(side*.28,1.09+.07*sin(t*6+side),.36),pulse)
   if(s.carry)wrist.set(side*.22,1.01,.29)
   if(id==='rice'||id==='fruit'||id==='water'||id==='tea'){
    if(side<0)wrist.lerp(new V(-.056,1.445,.22),pulse)
    else if(id==='rice')wrist.set(.117,1.05,.3)
   }
   if(id==='door'&&side<0)wrist.lerp(new V(-.13,1.1,.57),pulse)
   if(bending)wrist.lerp(new V(.14*side,.74,.43),pulse)
   if(id==='phone'||id==='read')wrist.lerp(new V(side*.127,1.27,.34),pulse)
   if(id==='fish')wrist.lerp(new V(side*.11,1.16+.15*sin(t*2),.4),pulse)
   solve(bone('Arm.'),bone('Forearm.'),bone('Hand.'),wrist,new V(side*.59,-.31,-1))
  }
  for(let n in rest)bones[n].quaternion.copy(last[n].slerp(bones[n].quaternion,alpha))
  root.position.copy(s.p);root.rotation.y=s.angle;root.updateMatrixWorld(true);morph(s,dt)
 }
 return {root,bones,update}
}
