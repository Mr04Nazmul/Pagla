import trees from "./grove.js"
import {banks,showBanks} from './riparian.js'
import {plants,canopy} from './botany.js'
import {rise,meadow} from './nature.js'
import {districts,streamDistricts} from './districts.js'
import {civic} from "./civic.js";import {market,manageMarket} from "./market.js";
import {prepareForest,streamForest} from "./forest.js";
import layout from './layout.json'
import {addNetwork} from './network.js'
import { KTX2Loader } from "three/addons/loaders/KTX2Loader.js";
const compressed = [];
export async function startTextures(renderer) {
  const manager = T.DefaultLoadingManager;
  manager.itemStart("village materials");
  const basis = new KTX2Loader(new T.LoadingManager())
    .setTranscoderPath("./basis/")
    .setWorkerLimit(2)
    .detectSupport(renderer);
  try {
    await Promise.all(
      compressed.map(async ([m, n]) => {
        try {
          const t = await basis.loadAsync("./" + n + "_diff.ktx2");
          t.colorSpace = T.SRGBColorSpace;
          t.wrapS = t.wrapT = T.RepeatWrapping;
          t.anisotropy = 4;
          t.repeat.y = -1;
          t.offset.y = 1;
          m.map = t;
        } catch {
          m.map = tex(n + "_diff.jpg", true);
        }
      }),
    );
  } finally {
    straw.map.colorSpace = T.NoColorSpace;
    reeds.map = straw.map;
    basis.dispose();
    manager.itemEnd("village materials");
  }
}
import { plant, pinna } from "./nursery.js";
import * as T from "three";
export const scene = new T.Scene(),
  V = T.Vector3,
  time = { value: 0 },
  loader = new T.TextureLoader();
let seed = 147;
export const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const { sin, cos, abs, min, max, PI } = Math,
  R = (a, b) => a + (b - a) * rand(),
  tau = PI * 2;
function tex(name, color = false) {
  let t = loader.load("./" + name);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 4;
  if (color) t.colorSpace = T.SRGBColorSpace;
  return t;
}
function surface(n) {
  let get = (b) => tex(n + "_" + b + ".jpg", b == "diff");
  let compress = ![
    "bamboo_wall_03",
    "rusty_corrugated_iron",
    "plastered_wall_02",
  ].includes(n);
  const m = new T.MeshStandardMaterial({
    map: compress ? null : get("diff"),
    roughnessMap: get("rough"),
    aoMap: get("ao"),
    normalMap: get("nor_gl"),
    side: T.DoubleSide,
  });
  if (compress) compressed.push([m, n]);
  return m;
}
const [grass, soil, roof, straw, wood, wall, bark] = [
  "leafy_grass",
  "dirt_floor",
  "rusty_corrugated_iron",
  "thatch_roof_angled",
  "wood_planks_dirt",
  "plastered_wall_02",
  "bark_brown_01",
].map(surface);
roof.map.repeat.set(1.2, 1);
roof.map.colorSpace = T.NoColorSpace;

const plain = new T.MeshStandardMaterial({ side: T.DoubleSide }),
  dark = new T.MeshBasicMaterial({ color: 0x1d1511 }),
  glow = new T.MeshBasicMaterial({ color: 0xffb456 });
const blade=null,palm=null,crown=null;
const boxG = new T.BoxGeometry(),
  plane = new T.PlaneGeometry(),
  rodG = new T.CylinderGeometry(0.42, 0.5, 1, 8),
  bucket = new Map(),
  tmp = new T.Object3D(),
  up = new V(0, 1, 0);
let parent = new T.Matrix4();
function put(g, m, c, x, y, z, w, h, d, a = 0, b = 0, f = 0) {
  tmp.position.set(x, y, z);
  tmp.scale.set(w, h, d);
  if (a instanceof T.Quaternion) tmp.quaternion.copy(a);
  else tmp.rotation.set(a, b, f, "YXZ");
  tmp.updateMatrix();
  if (!bucket.has(g)) bucket.set(g, new Map());
  let set = bucket.get(g);
  if (!set.has(m)) set.set(m, []);
  set.get(m).push([tmp.matrix.clone().premultiply(parent), new T.Color(c)]);
}
function flush() {
  for (let [g, set] of bucket)
    for (let [m, instances] of set) {
      // Keep large vegetation batches spatially local so both shadow and view
      // frustums can reject whole groves before vertex processing.
      let cells = new Map();
      for (let item of instances) {
        let e = item[0].elements,
          span = m === blade ? 16 : 44;
        let key =
          instances.length > 120 || (instances.length > 3 && g.attributes.position.count > 160)
            ? Math.floor(e[12] / span) * 4096 + Math.floor(e[14] / span)
            : 0;
        if (!cells.has(key)) cells.set(key, []);
        cells.get(key).push(item);
      }
      for (let arr of cells.values()) {
        let o = new T.InstancedMesh(g, m, arr.length);
        arr.forEach(([mat, c], i) => {
          o.setMatrixAt(i, mat);
          o.setColorAt(i, c);
        });
        o.castShadow = m !== blade;
        o.receiveShadow = true;
        if (m === palm || m === crown || m.userData.wind)
          o.customDepthMaterial = new T.MeshDepthMaterial({
            depthPacking: T.RGBADepthPacking,
            map: m.map,
            alphaTest: m.userData.wind ? 0.24 : 0.45,
            side: T.DoubleSide,
          });
        o.computeBoundingSphere();
        scene.add(o);
      }
    }
  bucket.clear();
}
const box = (m, c, ...args) => put(boxG, m, c, ...args);
function rod(A, B, w, c = 0x986d45, m = bark) {
  let p = A.clone().lerp(B, 0.5);
  put(
    rodG,
    m,
    c,
    ...p,
    w,
    A.distanceTo(B),
    w,
    new T.Quaternion().setFromUnitVectors(up, B.clone().sub(A).normalize()),
  );
}

export const river=z=>266+41*sin((z-244)*.008)+22*sin(z*.016)+.19*max(0,z-180)
const width=z=>18+3*cos(.026*z)+1.5*sin(z*.064)
export function bank(x,z){
 let d=abs(x-river(z))-width(z)
 for(let [cx,cz,w,h] of layout.ponds){
  let u=(x-cx)/w,v=(z-cz)/h
  if(abs(u)>2||abs(v)>2)continue
  const a=Math.atan2(v,u)
  d=min(d,(Math.hypot(u,v)-1-.067*sin(3*a)-.042*sin(7*a+cx))*min(w,h))
 }
 return d
}
export function height(x,z){
 const d=bank(x,z)
 return max(-4,min(2+rise(x,z)+.023*sin(x*.77)*sin(z*.41)+.021*cos(x*.41+z*.25),d*.46+.07*sin(x*1.25-z*.96)))
}
function field(x, z) {
  let u = (x + sin(z * 0.04) * 3 + 3000) / 32,
    v = (z + 4 * sin(x * 0.03) + 3000) / 48;
  return [
    abs(u - Math.round(u)) < 0.025 || abs(v - Math.round(v)) < 0.02,
    0.5 +
      0.5 * sin(sin(Math.floor(u) * 43.23 + Math.floor(v) * 63.15) * 386.16),
  ];
}
const shadeField=canopy()
grass.vertexColors = true;
grass.onBeforeCompile = (s) => {
  s.vertexShader='varying vec3 land;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nland=position;')
  s.uniforms.canopyAO={value:shadeField}
  s.uniforms.dirtN={value:soil.normalMap};s.uniforms.mudN={value:mud.normalMap}
  s.uniforms.dirtR={value:soil.roughnessMap};s.uniforms.mudR={value:mud.roughnessMap}
  s.uniforms.bed = { value: mud.map };
  s.uniforms.dirt = { value: soil.map };
  s.fragmentShader =
    "varying vec3 land;uniform sampler2D canopyAO;uniform sampler2D dirtN,mudN,dirtR,mudR;uniform sampler2D bed;uniform sampler2D dirt;\n" +
    s.fragmentShader
      .replace('#include <normal_fragment_maps>',T.ShaderChunk.normal_fragment_maps.replaceAll('texture2D( normalMap, vNormalMapUv )','mix(mix(texture2D(normalMap,vMapUv),texture2D(dirtN,vMapUv),vColor.r),texture2D(mudN,vMapUv*1.6),1.-smoothstep(.15,.68,vColor.b))'))
      .replace('#include <roughnessmap_fragment>', T.ShaderChunk.roughnessmap_fragment.replace('texture2D( roughnessMap, vRoughnessMapUv )','mix(mix(texture2D(roughnessMap,vMapUv),texture2D(dirtR,vMapUv),vColor.r),texture2D(mudR,vMapUv*1.6)*.58,1.-smoothstep(.15,.68,vColor.b))'))
      .replace(
        "#include <map_fragment>",
        "diffuseColor *= mix(mix(texture2D(map,vMapUv),texture2D(dirt,vMapUv),vColor.r),texture2D(bed,vMapUv*1.6),1.-smoothstep(.15,.68,vColor.b));",
      )
      .replace(
        "#include <color_fragment>",
        "vec2 cell=vMapUv+1.3*sin(vMapUv.yx*.17)+.26*cos(vMapUv.yx*.34);cell/=vec2(6.4,9.6);vec2 fieldId=floor(cell);float farm=fract(sin(dot(fieldId,vec2(32.72,17.13)))*1423.67);float seed=mix(vColor.g,farm,smoothstep(18.,130.,cameraPosition.y));vec2 rim=abs(fract(cell)-.5);float ridge=smoothstep(.466,.49,max(rim.x,rim.y));diffuseColor.rgb*=mix(vec3(.32+seed*.14,.51+.19*seed,.271),vec3(.91,.84,.63),vColor.r)*vColor.b*(1.-ridge*.36);float ao=texture2D(canopyAO,land.xz*.001+.5).r;float speckle=.5+.24*sin(land.x*1.7+cos(land.z*1.2))+.26*cos(land.z*2.5+sin(land.x*.9));diffuseColor.rgb*=1.-.78*ao;diffuseColor.rgb*=mix(vec3(.54,.72,.51),vec3(1.,1.13,.96),speckle);float aerial=smoothstep(220.,850.,cameraPosition.y);float cover=sin(cell.x*.7+cos(cell.y*.63))+cos(cell.y*.85+sin(cell.x*.54))+sin(cell.y*.31+cell.x*.23);diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.42,.86,.69),vec3(.116,.37,.255),smoothstep(-1.1,1.6,cover)),aerial);",
      );
};
function terrain(x, z, size, n, depth = size) {
  let g = new T.PlaneGeometry(
      size,
      depth,
      size === 300 ? 270 : n,
      depth === 300 ? 270 : depth === 175 ? (abs(z) < 300 ? 126 : 84) : n,
    )
      .rotateX(-PI / 2)
      .translate(x, 0, z),
    p = g.attributes.position,
    colors = [];
  for (let i = 0; i < p.count; i++) {
    let X = p.getX(i),
      Z = p.getZ(i),
      h = height(X, Z),
      d = bank(X, Z),
      [edge, t] = field(X, Z);

let dirt=1-T.MathUtils.smoothstep(d+.39*sin(X*1.1+Z*.8),1.2,4.05); if(edge)dirt=max(dirt,.39); if(X>-36&&X<81&&Z>85&&Z<115)dirt=.68
    p.setY(i, h);
    g.attributes.uv.setXY(i, X / 5, Z / 5);
    colors.push(
      dirt,
      t,
      (edge ? 0.67 : 1) * R(.89, 1.04) * min(1, max(0.26, h)),
    );
  }
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  let o = new T.Mesh(g, grass);
  o.name = "ground";
  o.receiveShadow = true;
  scene.add(o);
}
export const [clay, weave, poles, rust, stain, mud] = [
  "clay_plaster",
  "bamboo_wall",
  "bamboo_wall_03",
  "rusty_metal_sheet",
  "worn_mossy_plasterwall",
  "brown_mud",
].map(surface);
for (const m of [clay, weave, stain, rust]) m.vertexColors = false;
const reeds = straw.clone();
reeds.vertexColors = true;
function grid(n, m, sample) {
  let g = new T.PlaneGeometry(1, 1, n, m),
    p = g.attributes.position,
    colors = [];
  for (let j = 0; j <= m; j++)
    for (let i = 0; i <= n; i++) {
      let k = j * (n + 1) + i,
        [x, y, z, u, v, ao] = sample(i / n, j / m, i, j);
      p.setXYZ(k, x, y, z);
      g.attributes.uv.setXY(k, u, v);
      colors.push(ao, ao * 0.97, ao * 0.89);
    }
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}

plants(time);prepareForest(scene,time);let kit;import {makeKit,updateKit} from './village.js'
export const smoke=[]
import {gardens,gardenVisibility} from './landscape.js'
const fixed=[]
export function build(){
 for(let x=-450;x<=450;x+=100)for(let z=-450;z<=450;z+=100)terrain(x,z,100,80)
 addNetwork(scene,{grid,put,box,rod,plain,wall,soil,flush})
}
export function expand(){
 kit=makeKit({scene,put,rod,box,parent,grid,plain,flush,time,straw,bamboo:weave,clay})
 layout.buildings.filter(b=>b.type==='home').forEach((b,i)=>kit.house(b,i%6))
 flush();const ctx={scene,plant,time,put,rod,box,parent,flush,grid,wood,soil,dark,plain,poles,straw,bank,height};market(ctx);civic(ctx,kit)
 for(let o of scene.children){
  if(o.name==="surface"||o.name==="atmosphere"||o.name.startsWith("stand/")||o.isGroup)continue
  if(!o.isMesh)continue
  if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere()
  let b=o.isInstancedMesh?o.boundingSphere:o.geometry.boundingSphere
  const span=o.geometry.boundingSphere.radius
  const trim=o.isInstancedMesh && span<.8 && o.geometry.attributes.position.count>100
  fixed.push({o,b,trim})
 }
 banks(scene,height,bank,river,time);gardens(ctx,kit)
 districts(scene,{ponds:layout.ponds,bank,height,trees,bark,time,plain,soil,clay,weave,dark,straw})
 flush()
}
export function stream(cam,q){showBanks(cam.position,q);meadow(scene,cam,q,time,height,bank);streamDistricts(cam,q);streamForest(cam,q);manageMarket(cam,q);updateKit(cam,kit,scene,flush);gardenVisibility(cam,q)
 const pos=cam.position,range=Math.max(pos.y*3.6,[102,195,280,360,440][q])
 for(const tile of fixed){
  const {o,b,trim}=tile
  const distance=pos.distanceTo(b.center)-b.radius
  o.visible=distance<(o.userData.detail?32:trim?65+16*q:range)
  // Keep collision arrays on CPU. Release GPU buffers outside a hysteresis band.
  if(o.name==='ground'){
   if(o.visible)tile.resident=true
   else if(tile.resident&&distance>range+40){o.geometry.dispose();tile.resident=false}
  }
 }
}
export const flotilla = [];
function boat(offset, cover) {
  let group = new T.Group();
  let g = new T.PlaneGeometry(1, 1, 14, 40),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let u = p.getX(i) * 2,
      v = p.getY(i) * 2;
    p.setXYZ(
      i,
      u * (1 - v * v) * 0.99,
      -0.32 + 0.83 * u ** 4 + 0.68 * v ** 4,
      v * 4.6,
    );
  }
  g.computeVertexNormals();
  let hull = new T.Mesh(g, wood.clone());
  hull.material.color.set(0x6b4330);
  hull.castShadow = true;
  group.add(hull);
  for (let i = -19; i <= 19; i++) {
    let v = i / 20;
    box(
      wood,
      0xac784a,
      0,
      0.17 + 0.68 * v ** 4,
      v * 4.6,
      1.62 * (1 - v * v),
      0.057,
      0.21,
    );
    for (let side of [-1, 1])
      rod(
        new V(side * 0.99 * (1 - v * v), 0.51 + 0.68 * v ** 4, v * 4.6),
        new V(
          side * 0.99 * (1 - (v + 0.05) ** 2),
          0.51 + 0.68 * (v + 0.05) ** 4,
          (v + 0.05) * 4.6,
        ),
        0.075,
        0xab7953,
      );
  }
  if (cover) {
    let canopy = new T.CylinderGeometry(
      0.91,
      0.91,
      3.2,
      28,
      1,
      true,
      -PI / 2,
      PI,
    );
    put(canopy, straw, 0xfad195, 0, 0.51, 0.4, 1, 1, 1, -PI / 2);
    for (let j = 0; j < 6; j++)
      put(
        new T.TorusGeometry(0.92, 0.028, 6, 24, PI),
        wood,
        0x996745,
        0,
        0.51,
        -1.2 + j * 0.64,
        1,
        1,
        1,
      );
  }
  let start = scene.children.length;
  flush();
  group.add(...scene.children.slice(start));
  scene.add(group);
  flotilla.push({ group, offset });
}

export function life(){boat(-12,true);boat(-48,false);boat(153,true);ghat()}
export function move(t) {
  if(launches[0]?.group.userData.physics)return
  for (const {group,x,z,angle,speed} of launches){ const dist=2.1*sin(t*.24+z)*speed; group.position.set(x+dist*sin(angle),.05+.033*sin(t*1.9+z),z+dist*cos(angle)); group.rotation.set(.015*cos(t*2+x),angle+.013*sin(t),.023*sin(t*2+z)) }
  for (let { group, offset } of flotilla) {
    let z = offset + Math.sin(t * 0.023) * 8,
      x = river(z) - width(z) + 6 + 0.8 * sin(z * 0.13);
    group.position.set(x, 0.034 * sin(t + offset), z);
    group.rotation.set(
      0.012 * sin(t),
      Math.atan(
        river(z + 0.5) -
          river(z - 0.5) +
          0.39 * cos(0.13 * z) +
          0.28 * sin(0.07 * z),
      ),
      0.024 * cos(t * 1.3),
    );
  }
}

export function lamps(night) {
  dark.color.set(night ? 0xffaf54 : 0x1d1511);
}

// Jetty and riparian plants follow the same bank profile as the terrain.
export const launches=[]
function ghat(){
 const bamboo=new T.MeshLambertMaterial({color:0xffffff,side:T.DoubleSide,vertexColors:true})
 const frond=pinna()
 const leaf=grid(3,6,(u,v)=>[(u-.5)*Math.sin(v*PI)**.67,v*.48-.78*v*v,v,u,v,.72+v*.4])
 let state=514
 const r=()=>((state=state*16807%2147483647)/2147483647)
 parent.identity()
 const lip=(z,s)=>river(z)+s*width(z)
 for(let s of [-1,1]){
  for(let z=24;z<184;z+=2.35+r()*4.5){
   if(Math.abs(z-100)<6||s<0&&((z>78&&z<94)||(z>114&&z<137)))continue
   const x=lip(z,s)+s*(5.4+r()*3),h=5+9*r(),tilt=-s*(.28+r()*1.4)
   const pt=t=>new V(x+tilt*t*t,1.91+t*h,z+.33*t)
   for(let j=0;j<9;j++)rod(pt(j/9),pt((j+1)/9),.34-j*.017,j%2?0xa7895c:0x8f815f,bark)
   for(let j=0;j<17;j++)put(frond,bamboo,[0x629735,0x447315,0x759730][j%3],...pt(1),3.4,2.9,2.95,-.94+j*.09,j*2.4+z)
   if(z<70||z>151)continue
   for(let k=0;k<3;k++){
    let x2=x+s*(1+r()*4),z2=z+r()*2.4,h2=1.6+r()*1.46
    rod(new V(x2,1.93,z2),new V(x2,h2+2,z2),.22,0xb6a857,wood)
    for(let j=0;j<11;j++)put(leaf,bamboo,j%2?0x65932b:0x598322,x2,2+h2,z2,.82,1.81,2,-1+j*.15,2.4*j+z)
   }
  }
  for(let j=0;j<580;j++){
   let z=52+r()*110,x=lip(z,s)+s*(.63+4.9*r()),y=height(x,z)
   if(Math.abs(z-100)<4||s<0&&Math.abs(z-88)<2)continue
   for(let k=0;k<5;k++)put(leaf,bamboo,k%2?0x89a42e:0x53822f,x,y-.06,z,.16,.75,.46+.6*r(),-1.3+.55*r(),k*1.25+j)
  }
 }
 // Coir ropes between the floating hull and the jetty.
 if(!new URLSearchParams(location.search).has("transport"))for(let side of [-1,1])rod(new V(240.32,1.01,88+side*1.14),new V(241.93,.64,88+side*3.76),.039,0xc8ab76,wood)
 flush()
 for(let [x,z,cover,angle,speed] of [[241.94,88,true,0,0],[245,115,true,.31,1.81],[259,128,false,-.5,-.83],[251,80,false,-.33,1.65],[255,66,true,.15,.65],[258,111,true,-.12,.3],[248,140,false,.4,.67]]){
  const group=flotilla[cover?0:1].group.clone(true)
  scene.add(group);launches.push({group,x,z,angle,speed})
 }
}
