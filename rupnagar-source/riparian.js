import * as T from 'three'
import {clearance} from './nature.js'
import layout from './layout.json'
const {sin,cos,PI}=Math
const cells=new Map()
// Retain a narrow strip of vegetation on the far shore beyond the meadow radius.
export function banks(scene,height,bank,river,time){
 const pts=[],rgb=[],faces=[]
 for(let i=0;i<15;i++){
  const a=i*2.39996,h=.95+.27*sin(i*2.8),bend=.38+.24*sin(i*7),r=.19*(i%4)
  for(let j=0;j<4;j++){
   const u=j/3,b=pts.length/3,w=(1-u*u)*.048,d=r+bend*u*u
   for(const k of [-1,1]){
    pts.push(cos(a)*d+k*w*sin(a),h*u-.22*u*u,sin(a)*d-k*w*cos(a))
    const light=(.14+.86*u)*(1+k*.13)
    rgb.push(light,light,light*.64)
   }
   if(j)faces.push(b-2,b-1,b,b,b-1,b+1)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setIndex(faces);g.computeVertexNormals()
 const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 m.onBeforeCompile=s=>{
  s.uniforms.reedTime=time
  s.vertexShader='uniform float reedTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  transformed.x+=.105*position.y*position.y*sin(reedTime*1.7+dot(instanceMatrix[3].xz,vec2(.63,.37)));`)
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','outgoingLight+=diffuseColor.rgb*.27;\n#include <opaque_fragment>')
 }
 let state=72
 const random=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
 function place(x,z){
  const seed=sin(.6*x+.12*z)+cos(z*.73-.08*x)
  if(seed<-.65||Math.abs(z)>496)return
  const free=clearance(x,z)
  for(let j=0;j<7;j++){
   const u=x+random()*3.6-1.8,v=z+random()*3.6-1.8,d=bank(u,v)
   if(d<.15||d>5.65||!free(u,v))continue
   const k=Math.floor(u/23)*100+Math.floor(v/23)
   if(!cells.has(k))cells.set(k,[])
   cells.get(k).push([u,height(u,v)-.105,v,.48+random()*.42,.53+random()*.54+.2*seed,random()])
  }
 }
 for(let z=-495;z<497;z+=1.25)for(const k of [-1,1])place(river(z)+k*(20.6+3*cos(.026*z)+1.5*sin(.064*z)),z)
 for(const [x,z,w,h] of layout.ponds)for(let a=0;a<2*PI;a+=1.25/Math.max(w,h)){
  const r=1+.067*sin(3*a)+.042*sin(7*a+x)+2.6/Math.min(w,h)
  place(x+w*cos(a)*r,z+h*sin(a)*r)
 }
 const temp=new T.Object3D()
 for(const [id,points] of cells){
  const mesh=new T.InstancedMesh(g,m,points.length)
  mesh.userData.preserve=true;mesh.receiveShadow=true
  points.forEach(([x,y,z,r,h,c],i)=>{
   temp.position.set(x,y,z);temp.scale.set(r,h,r);temp.rotation.y=c*6.28;temp.updateMatrix()
   mesh.setMatrixAt(i,temp.matrix);mesh.setColorAt(i,new T.Color(.17+.2*c,.32+.14*c,.045+.045*c))
  })
  mesh.computeBoundingSphere();cells.set(id,mesh);scene.add(mesh)
 }
 pondLeaves(scene,bank,time)
}
export function showBanks(p,q){
 for(const o of cells.values())o.visible=o.boundingSphere.distanceToPoint(p)<[44,70,94,118,148][q]
}

// Notched, cupped leaves in shallow colonies. Keep the channels open.
function pondLeaves(scene,bank,time){
 const geo=new T.BufferGeometry(),pos=[0,0,0],idx=[],col=[.34,.39,.09]
 for(let j=0;j<=18;j++){
  const a=.24+5.8*j/18
  pos.push(cos(a),.09+.053*sin(5*a),sin(a))
  col.push(.13+.03*cos(a),.24+.08*sin(a),.045)
  if(j)idx.push(0,j+1,j)
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(col,3))
 geo.setIndex(idx);geo.computeVertexNormals()
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.47,side:T.DoubleSide})
 mat.onBeforeCompile=s=>{
  s.uniforms.clock=time
  s.vertexShader='uniform float clock;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  transformed.y+=.035*sin(clock*1.5+dot(instanceMatrix[3].xz,vec2(.84,.65))); `)
 }
 let seed=871
 const r=()=> (seed=seed*16807%2147483647)/2147483647
 const tmp=new T.Object3D()
 for(const [x,z,w,h] of layout.ponds){
  const list=[]
  for(let i=0;i<36;i++){
   const a=i*2.39996,d=1+.067*sin(3*a)+.042*sin(7*a+x)-(1+4*r())/Math.min(w,h)
   for(let j=0;j<42;j++){
    const u=x+w*cos(a)*d+(r()-r())*4,v=z+h*sin(a)*d+(r()-r())*3
    if(bank(u,v)>-.43)continue
    tmp.position.set(u,.013+r()*.009,v)
    const size=.045+r()**2*.126
    tmp.scale.set(size, size, size*.91);tmp.rotation.y=r()*6.28;tmp.updateMatrix()
    list.push(tmp.matrix.clone())
   }
  }
  const o=new T.InstancedMesh(geo,mat,list.length)
  list.forEach((m,i)=>{o.setMatrixAt(i,m);o.setColorAt(i,new T.Color(.56+.63*r(),.65+.4*r(),.68))})
  o.receiveShadow=true;o.userData.preserve=true;o.computeBoundingSphere()
  scene.add(o);cells.set('pads'+x,o)
 }
}
