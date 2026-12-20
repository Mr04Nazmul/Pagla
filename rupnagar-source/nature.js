import alignments from "./alignments.json" with {type:"json"}
import {grasses} from "./delta.js"
import * as T from 'three'
import plan from './parcels.json' with {type:'json'}
import layout from './layout.json' with {type:'json'}
const {sin,cos,abs,hypot,max,min}=Math
// Compact support keeps road elevations and parcels fixed.
export function rise(x,z){
 if(z>-350)return 0
 let h=0
 for(const [a,b,w,d,v] of ridges){
  const t=1-((x-a)/w)**2-((z-b)/d)**2
  if(t>0)h+=v*t*t
 }
 return h*(1+.051*sin(x*.18+z*.06)+.033*cos(z*.21))
}
const ridges=[[-42,-444,65,73,15],[18,-483,61,80,18],[26,-407,61,50,8],[-229,-493,48,30,5],[469,-434,40,76,9]]
const segments=[]
for(const {points,width} of [...layout.roads.map(r=>({...r,points:alignments[r.id]||r.points})),...layout.bridges,...layout.buildings.map(s=>({points:s.access,width:2})),...plan.sites.map(s=>({points:s.access,width:2}))]){
 for(let i=1;i<points.length;i++){
  const [x,z]=points[i-1],dx=points[i][0]-x,dz=points[i][1]-z
  segments.push({x,z,dx,dz,r:width*.5,len:dx*dx+dz*dz||1})
 }
}
const lots=[...plan.sites,...layout.buildings.map(s=>({...s,w:s.width,d:s.depth,a:s.rotation*Math.PI/180}))].map(s=>({...s,c:cos(s.a),v:sin(s.a)}))
export function clearance(x,z){
 const near=segments.filter(t=>abs(t.x+t.dx*.5-x)<abs(t.dx)*.5+12&&abs(t.z+t.dz*.5-z)<abs(t.dz)*.5+12)
 const sites=lots.filter(t=>hypot(t.x-x,t.z-z)<8+hypot(t.w,t.d)/2)
 return (u,v)=>{
  if(u>226.45&&u<234&&v>86.42&&v<88.9 || u>226.48&&u<229.1&&v>=88.9&&v<100)return false
  for(const t of sites){
   const a=u-t.x,b=v-t.z
   if(abs(a*t.c-b*t.v)<t.w*.5+.35&&abs(a*t.v+b*t.c)<t.d*.5+.35)return false
  }
  for(const t of near){
   const a=u-t.x,b=v-t.z,k=max(0,min(1,(a*t.dx+b*t.dz)/t.len))
   if((a-k*t.dx)**2+(b-k*t.dz)**2<(t.r+.08)**2)return false
  }
  return true
 }
}
function tuft(kind){
 const p=[],c=[],index=[]
 for(let i=0;i<(kind===0?13:kind===1?23:11);i++){
  const a=i*2.39996,r=.36*(i%5)/5,len=.136+.115*(.5+.5*sin(i*9)),w=kind===2?.069:kind===1?.009:.014
  const steps=kind===0?3:6
  for(let j=0;j<=steps;j++){
   let u=j/steps,d=r+len*(.32*u+.51*u*u)*(kind===2?2:1),y=len*u*(1.35-.54*u)*(1-.29*cos(i*4))
   if(kind===2)y=.35*u-.27*u*u+.09*u*sin(i)
   let width=w*(kind===2?Math.pow(sin(u*Math.PI),.68):1-u*u)
   let o=p.length/3
   for(let k of [-1,1]){
    p.push(d*cos(a)-k*width*sin(a),y+k*width*.19,d*sin(a)+k*width*cos(a))
    const tint=(.18+.84*u)*(.92+k*.08)
    c.push(tint*(.68+.18*cos(i)),tint,tint*.53)
   }
   if(j)index.push(o-2,o-1,o,o,o-1,o+1)
  }
 }
 let g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(index);g.computeVertexNormals()
 return g
}
export const botanical=[]
const shapes=[0,1,2].map(tuft),tiles=new Map(),tmp=new T.Object3D(),color=new T.Color()
const mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
let ready=false
export function meadow(scene,cam,q,time,height,bank){
 if(!ready){
  ready=true
  mat.onBeforeCompile=s=>{
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight+=diffuseColor.rgb*.37;\n#include <opaque_fragment>')
   s.uniforms.breeze=time
   s.vertexShader='uniform float breeze;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vec2 seed=instanceMatrix[3].xz;
   float wind=sin(dot(seed,vec2(.63,.37))+breeze*1.7)+.37*sin(breeze*3.1+seed.x*2.);
   transformed.x+=wind*position.y*position.y*.58;
   transformed.z+=wind*position.y*.058;`)
  }
 }
 const {x,y,z}=cam.position,range=[12,18,24,30,36][q],wanted=new Set()
 if(y-height(x,z)<40)for(let i=Math.floor((x-range)/8);i<=Math.floor((x+range)/8);i++)for(let j=Math.floor((z-range)/8);j<=Math.floor((z+range)/8);j++){
  const X=i*8+4,Z=j*8+4,dist=hypot(X-x,Z-z)
  if(dist>range+4||abs(X)>500||abs(Z)>500)continue
  const lod=dist<range*.68?1:0,key=[i,j,lod,q].join('/')
  wanted.add(key)
  if(tiles.has(key))continue
  const free=clearance(X,Z),groups=Array.from({length:10},()=>[])
  let seed=(i*73856093 ^ j*19349663)^173
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(let k=0;k<(lod?[310,545,870,1100,1330][q]:[50,88,138,176,208][q]);k++){
   const u=X-4+rand()*8,v=Z-4+rand()*8,h=height(u,v)
   if(abs(u)>499.65||abs(v)>499.65||h<-.055||!free(u,v))continue
   if(layout.fields.some(([a,b,c,d])=>u>a&&u<c&&v>b&&v<d))continue
   const d=bank(u,v),density=.84+.21*sin(.94*u+sin(v))+.19*cos(v*1.47+u*.4)
   if(rand()>density||d<.3&&rand()<.83)continue
   let kind=d<3.65?1:rand()<.011?2:0
   if(lod&&q>0&&d>2){
    const pick=rand()
    const type=pick<.004&&q>1?2:pick<.016?1:pick<.21?0:-1
    if(botanical[type])kind=type+3
    if(kind===0&&botanical[3])kind=6
   }
   if(grasses.Short&&lod&&kind!==2&&kind!==5&&rand()<.38)kind=d<4?8:sin(u*.5)+cos(v*.45)>1.27?9:7
   const scale=.69+.74*rand()+.38*density
   groups[kind].push([u,h-.028,v,scale,rand()*6.28,rand()])
  }
  let parts=[]
  groups.forEach((g,k)=>{
   if(!g.length)return
   const o=new T.InstancedMesh([grasses.Short,grasses.Tall,grasses.Dry][k-7]||botanical[k-3]?.g||shapes[k],botanical[k-3]?.m||mat,g.length)
   o.name='Meadow '+key;o.receiveShadow=true;o.userData.preserve=true
   g.forEach(([u,h,v,r,a,c],idx)=>{
    tmp.position.set(u,h,v);tmp.rotation.y=a;tmp.scale.set(r,k===1?r*3.4:r,r);if(k>=3)tmp.scale.multiplyScalar(k===6?.96:k===3?.72:.73);tmp.updateMatrix()
    o.setMatrixAt(idx,tmp.matrix)
    o.setColorAt(idx,k===9?color.setRGB(.47,.34,.135):k>=7?color.setRGB(.125+.14*c,.215+.16*c,.038):k>=3?color.setRGB(.72+c*.4,.89+c*.22,.65+c*.23):color.setRGB(.28+c*.23,.42+c*.18,.059+c*.082))
   })
   parts.push(o);scene.add(o)
  })
  tiles.set(key,parts)
 }
 for(const [key,parts] of tiles)if(!wanted.has(key)){
  for(const o of parts){o.removeFromParent();o.dispose()}
  tiles.delete(key)
 }
}

// Place clustered stands only in unoccupied riparian or upland areas.
export function woods(base){
 const added=[]
 let seed=17071
 const rand=()=>((seed=Math.imul(seed,48271)>>>0)/4294967296)
 const pockets=[[-78,-453],[-20,-486],[47,-434],[15,-381],[462,-380],[-56,-157],[-16,-195],[54,-135],[-77,-122],[23,-62],[291,62],[289,115],[214,48],[210,139],[276,151]]
 pockets.push([-96,-125],[-69,-72],[8,-208],[70,-170],[85,-123],[301,105],[309,45],[194,54],[191,126],[-90,-422],[-45,-487],[40,-468])
 for(const [x0,z0] of pockets)for(let i=0;i<80;i++){
  let a=rand()*6.283,r=rand()**.58*25,x=x0+r*cos(a),z=z0+r*sin(a)
  if(abs(x)>490||abs(z)>490||!clearance(x,z)(x,z))continue
  const bend=266+41*sin((z-244)*.008)+22*sin(z*.016)+.19*max(0,z-180)
  if(abs(x-bend)<30||layout.ponds.some(([a,b,w,h])=>hypot((x-a)/w,(z-b)/h)<1.29))continue
  const free=clearance(x,z)
  if(!Array.from({length:12},(_,j)=>free(x+4.6*cos(j*.524),z+4.6*sin(j*.524))).every(Boolean))continue
  if(layout.fields.some(([a,b,c,d])=>x>a-6&&x<c+6&&z>b-6&&z<d+6))continue
  if(base.some(t=>(t.x-x)**2+(t.z-z)**2<29)||added.some(t=>(t.x-x)**2+(t.z-z)**2<27))continue
  added.push({id:'riparian-'+added.length,x,z,height:5.2+rand()*6,radius:4.5,asset:rand()<.57?'tree_small_02':'jacaranda_tree',rotation:rand()*6.28,group:'woodland'})
 }
 // Plant broken stands rather than an evenly spaced ring. The same entries
 // drive canopy occlusion, render LOD and the Rapier trunk colliders.
 for(const [cx,cz,w,h] of layout.ponds){
  for(let k=0;k<15;k++){
   const heading=k*2.39996+cx*.71
   if(sin(heading*3+cz)<-.58)continue
   for(let j=0;j<6;j++){
    const a=heading+(rand()-.5)*.45
    const r=1+.067*sin(3*a)+.042*sin(7*a+cx)+(5.7+rand()*10)/min(w,h)
    const x=cx+cos(a)*r*w,z=cz+sin(a)*r*h
    if(abs(x)>488||abs(z)>488||layout.fields.some(([l,t,b,d])=>x>l&&x<b&&z>t&&z<d))continue
    const small=j>1,height=small?1.9+rand()*3:6.4+rand()*5.6,radius=height*.59
    const free=clearance(x,z)
    if(!free(x,z)||!Array.from({length:8},(_,i)=>free(x+radius*cos(i*.7854),z+radius*sin(i*.7854))).every(Boolean))continue
    if(base.some(t=>(t.x-x)**2+(t.z-z)**2<(radius+1.7)**2)||added.some(t=>(t.x-x)**2+(t.z-z)**2<(.56*(radius+t.radius))**2))continue
    added.push({id:'bank-tree-'+added.length,x,z,height,radius,rotation:rand()*6.28,asset:small?'island_tree_03':rand()>.38?'tree_small_02':'jacaranda_tree',group:'woodland'})
   }
  }
 }
 return base.concat(added)
}
