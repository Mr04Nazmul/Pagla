import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import grove from './grove.js'
import {botanical} from './nature.js'
const loader=new GLTFLoader()
export function plants(clock){
 for(const [i,id] of ['grass_medium_01','grass_medium_02','periwinkle_plant'].entries()){
  const path='./meadow/'+id+'/'
  const mask=new T.TextureLoader().load(path+'mask.jpg')
  mask.flipY=false;mask.anisotropy=4
  loader.load(path+id+'.gltf',({scene})=>{
   const parts=[]
   scene.updateMatrixWorld(true)
   scene.traverse(o=>{if(o.isMesh)parts.push(o)})
   parts.sort((a,b)=>a.geometry.index.count-b.geometry.index.count)
   const part=parts[i===0?2:0],g=part.geometry.clone().applyMatrix4(part.matrixWorld)
   g.computeBoundingBox()
   const b=g.boundingBox,c=b.getCenter(new T.Vector3()),s=[.23,.33,.43][i]/(b.max.y-b.min.y)
   g.translate(-c.x,-b.min.y,-c.z).scale(s,s,s)
   const m=part.material.clone()
   Object.assign(m,{transparent:false,depthWrite:true,alphaMap:mask,alphaTest:.33,side:T.DoubleSide,metalness:0,roughness:.76})
   m.color.setRGB(1.7,1.96,1.38)
   m.onBeforeCompile=shader=>{
    shader.uniforms.tBreeze=clock
    shader.vertexShader='uniform float tBreeze;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     float wind=sin(tBreeze*1.7+dot(instanceMatrix[3].xz,vec2(.63,.37)));
     transformed.x+=wind*position.y*position.y*.48;`)
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
     #if NUM_DIR_LIGHTS > 0
     outgoingLight+=diffuseColor.rgb*directionalLights[0].color*(.055+.13*max(0.,-dot(normal,directionalLights[0].direction)));
     #endif
     #include <opaque_fragment>`)
   }
   botanical[i]={g,m}
   if(i===0)spray(m)
   for(const o of parts)o.geometry.dispose()
  })
 }
}
// Soft canopy occlusion in map coordinates, independent of sun shadow resolution.
export function canopy(){
 const n=1536, data=new Uint8Array(n*n)
 for(const t of grove){
  const x=(t.x/1000+.5)*n,z=(t.z/1000+.5)*n,r=Math.min(9,t.radius||4)*n/1000
  for(let i=Math.max(0,Math.floor(x-r));i<Math.min(n,x+r);i++)
   for(let j=Math.max(0,Math.floor(z-r));j<Math.min(n,z+r);j++){
    const d=Math.hypot(i-x,j-z)/r
    if(d<1)data[j*n+i]=Math.min(245,data[j*n+i]+195*(1-d*d)**2)
   }
 }
 const map=new T.DataTexture(data,n,n,T.RedFormat)
 map.minFilter=map.magFilter=T.LinearFilter;map.needsUpdate=true
 return map
}

// Bent, overlapping sprays reference individual clumps on the CC0 grass atlas.
// The central blades use the original glTF geometry in the same stand.
function spray(m){
 const p=[],uv=[],idx=[]
 for(let k=0;k<4;k++){
  const a=k*2.39996, [l,t,r,b]=[[74,284,184,341],[223,286,304,326],[87,341,190,376],[219,331,301,379]][k]
  for(let j=0;j<=3;j++)for(let i=0;i<=3;i++){
   const u=i/3,v=j/3,x=(u-.5)*.42,z=.025+.14*v*v+.16*x*x
   const n=p.length/3
   p.push(x*Math.cos(a)-z*Math.sin(a),(.21-.024*k)*v,z*Math.cos(a)+x*Math.sin(a))
   uv.push((l+(r-l)*u)/380,(b+(t-b)*v)/380)
   if(i*j)idx.push(n-5,n-4,n,n-5,n,n-1)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(idx);g.computeVertexNormals()
 const leaves=new T.MeshLambertMaterial({map:m.map,alphaMap:m.alphaMap,alphaTest:.21,side:T.DoubleSide,color:new T.Color(2.21,2.52,1.54)})
 leaves.onBeforeCompile=shader=>{
  m.onBeforeCompile(shader)
  // Recover blade colour lost to black atlas padding during mip filtering.
  shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
    float coverage=clamp(diffuseColor.a,.25,1.);
    vec3 grassRGB=diffuseColor.rgb/max(.32,coverage*coverage);
    diffuseColor.rgb=mix(grassRGB*vec3(.78,1.,.85),vec3(.123,.212,.036),.34);`)
 }
 botanical[3]={g,m:leaves}
}
