import {roadSections} from "./delta.js"
import * as T from 'three'
import layout from './layout.json'
const load=(file,color=false)=>{
 let t=new T.TextureLoader().load('./market/'+file+'.jpg')
 t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4
 if(color)t.colorSpace=T.SRGBColorSpace
 return t
}
const asphalt=new T.MeshStandardMaterial({map:load('asphaltdiff',true),normalMap:load('asphaltnor_gl'),roughnessMap:load('asphaltrough'),side:T.DoubleSide})
const brick=new T.MeshStandardMaterial({map:load('brickc',true),normalMap:load('brickn'),side:T.DoubleSide})
export function addNetwork(scene,{grid,put,box,rod,plain,wall,soil,flush}){
 const gravel=soil.clone();gravel.side=T.DoubleSide;gravel.color.set(0xcfc9ae)
 gravel.userData.preserve=true
 gravel.onBeforeCompile=s=>{
  s.vertexShader='attribute float verge;varying float lateral;varying vec2 pathXZ;\n'+s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nlateral=verge;pathXZ=position.xz;')
  s.fragmentShader='varying float lateral;varying vec2 pathXZ;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
  vec3 stone=texture2D(map,pathXZ*.84).rgb;
  float roughEdge=sin(pathXZ.x*6.+sin(pathXZ.y*3.))+sin(pathXZ.y*4.+pathXZ.x);
  float edge=abs(lateral)+.045*roughEdge+.22*(stone.g-.35);
  if(edge>.972)discard;
  float tread=abs(abs(lateral+.014*roughEdge+.043*sin(dot(pathXZ,vec2(.28,.19))))-.44);
  float wet=(1.-smoothstep(.022,.165,tread))*(.42+.25*sin(dot(pathXZ,vec2(.42,.79))));
  diffuseColor.rgb*=mix(vec3(1.),stone*2.8,.42)*(1.-.37*wet);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.12,.124,.052),.65*(1.-smoothstep(.05,.37,abs(lateral)))*smoothstep(.15,.48,stone.g));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11))),.45);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.139,.175,.039),.69*smoothstep(.68,1.,edge));`)
 }
 
 const mats={earth:gravel,asphalt,brick}
 const kerb=new T.CylinderGeometry(1,1,.12,24)
 const path=(pts,width,material,id,height)=>{
  let v=0
  for(let i=1;i<pts.length;i++){
   let [x,z]=pts[i-1],dx=pts[i][0]-x,dz=pts[i][1]-z,len=Math.hypot(dx,dz)
   if(len<.001)continue
   const g=grid(4,Math.ceil(len/2),(u,t)=>{
    let d=width*(u-.5)
    return [x+dx*t+d*dz/len,height-.021*Math.abs(2*u-1),z+dz*t-d*dx/len,u*width/3,(v+t*len)/3,1]
   })
   if(material==='earth')g.setAttribute('verge',new T.Float32BufferAttribute(Array.from({length:g.attributes.position.count},(_,k)=>(k%5)/2-1),1))
   v+=len
   let mesh=new T.Mesh(g,mats[material]);mesh.name='road';mesh.userData.siteID=id;mesh.receiveShadow=true;scene.add(mesh)
   if(i>1)put(kerb,mats[material],0xffffff,x,height-.076,z,width/2,1,width/2)
  }
 }
 for(let [i,r] of layout.roads.entries())if(!roadSections(scene,r,mats[r.material]))path(r.points,r.width,r.material,r.id,2.081+r.width*.008+i*.0002)
 // Merge non-interactive path surfacing by spatial cell at export time.
 for(let b of layout.buildings)path(b.access,b.type==='home'?1.75:2.5,'earth',b.id,2.072)
 for(let b of layout.bridges){
   let [[a,z],[end]]=b.points,w=b.width,len=end-a
   box(wall,0xcac1a5,(a+end)/2,1.84,z,len,.54,w+.68)
   const count=Math.ceil(len/2.6)
   for(let s of [-1,1]){
    let Z=z+s*w*.5
    for(let k=0;k<=count;k++){
     let x=a+len*k/count
     box(wall,0xe7dfcd,x,2.66,Z,.23,1.18,.26)
     if(k%4===0)box(wall,0x908979,x,-1.7,Z*.999,.68,6.84,.68)
     if(k)for(let y of [2.58,3.12])box(plain,k%2?0x99402a:0xf5e5d1,x-len/count*.5,y,Z,len/count,.135,.153)
    }
   }
 }
 flush()
}
