import layout from "./layout.json";
import * as T from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import { RGBELoader } from "three/addons/loaders/RGBELoader.js";
import { bank, scene, time, V, lamps, flotilla, mud } from "./world.js";
let sun = new T.DirectionalLight(),
  fill = new T.HemisphereLight();
scene.add(sun, fill, sun.target);
sun.castShadow = true;
Object.assign(sun.shadow.camera, {
  left: -49,
  right: 49,
  top: 49,
  bottom: -49,
  near: 0.1,
  far: 350,
});
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.normalBias = 0.019;
sun.shadow.bias = -0.00016;
new RGBELoader().load("./dawn.hdr", (t) => {
  t.mapping = T.EquirectangularReflectionMapping;
  scene.environment = t;
});
const uniforms = {
  clock: time,
  sunDir: { value: new V() },
  haze: { value: new T.Color() },
  zenith: { value: new T.Color() },
  lightCol: { value: new T.Color() },
  power: { value: 1 },
};
const noise = `
uniform float clock,power;
uniform vec3 sunDir,haze,zenith,lightCol;
varying vec3 wp;
float hash(vec2 p){vec3 v=fract(p.xyx*.1031);v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fb(vec2 p){return n(p)*.51+n(p*2.13)*.26+n(p*4.37)*.13+n(p*8.75)*.065+n(p*17.7)*.035;}
`;
let sky = new T.Mesh(
  new T.SphereGeometry(9000, 48, 32),
  new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms,
    vertexShader: `varying vec3 wp;void main(){wp=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
    fragmentShader:
      noise +
      `
void main(){
vec3 d=normalize(wp);
float y=max(0.,d.y),r=length(d-sunDir);
float air=exp(-y*7.9);
float glow=exp(-r*4.);
vec3 c=mix(zenith,haze,air);
c+=power*vec3(1.,.31,.085)*(.56*glow+.0035/(r*r+.001));
if(y>.004){
 // Sample the cloud deck at successively higher altitudes, integrating
 // transmittance towards the light through each slab.
 vec2 uv=d.xz/(y+.16)*1.17+clock*vec2(.004,.001);
 float trans=1.;
 vec3 cloudLight=vec3(0.);
 for(int i=0;i<6;i++){
  float t=float(i)/5.;
  vec2 q=uv*(1.+.095*t);
  float density=fb(q+vec2(.015*t,-.016*t))-.55-.21*(t-.55)*(t-.55);
  float a=(1.-exp(-max(0.,density)*5.2))*smoothstep(.008,.084,y);
  float edge=clamp(.5+7.*(density-fb(q+sunDir.xz*.09)+.48),0.,1.);
  vec3 light=mix(zenith*.62+haze*.18,haze*.85+lightCol*power*(.24+.72*glow),edge*(1.-t*.48));
  cloudLight+=a*trans*light;
  trans*=1.-a;
 }
 c=c*trans+cloudLight+power*vec3(.82,.16,.039)*exp(-r*3.3)*exp(-y*2.5);
 c+=power*lightCol*(.0025/(r*r+.0008))*(.23+.77*trans);
 c+=lightCol*power*(1.-smoothstep(.015,.017,r))*(5.+20.*trans);
}
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
  }),
);
sky.frustumCulled = false;
sky.renderOrder = -10;
scene.add(sky);
// Retain only tiles touching water. The overlapping land hides the clip margin.
const lakeMesh=new T.PlaneGeometry(1000,1000,125,125), wet=[], regions=[]
for(let j=0;j<125;j++)for(let i=0;i<125;i++){
 const x=-496+i*8,z=-496+j*8
 if(bank(x,z)>13)continue
 const a=(125*j+i)*6
 wet.push(...lakeMesh.index.array.subarray(a,a+6))
 regions.push(new T.Sphere(new V(x,0,z),5.7))
}
lakeMesh.setIndex(wet)
const visibleWater=new T.Frustum(),waterMatrix=new T.Matrix4()
let water = new Reflector(lakeMesh, {
  textureWidth: 640,
  textureHeight: 400,
  multisample: 0,
});
water.rotation.x = -Math.PI / 2;
const wakes = Array.from({ length: 3 }, () => new T.Vector3());
Object.assign(water.material.uniforms, uniforms, {
  mudBed: { value: mud.map },
  wakes: { value: wakes },
});
let reflectionInterval=0,lastReflection=-2
const reflect = water.onBeforeRender;
const houses = layout.buildings.filter((b) => b.type === "home");
function underRoof(p) {
  if (p.y > 5.1) return false;
  return houses.some((b) => {
    const x = p.x - b.x,
      z = p.z - b.z,
      a = (b.rotation * Math.PI) / 180;
    return (
      Math.abs(x * Math.cos(a) - z * Math.sin(a)) < 2.89 &&
      Math.abs(z * Math.cos(a) + x * Math.sin(a)) < 2.81
    );
  });
}
const ridingView=new URLSearchParams(location.search).has("transport")

water.onBeforeRender = function (...args) {
  const p = args[2].position;
  if(!water.visible)return;
  if (
    p.y < 180 &&
    !underRoof(p) &&
    !(p.x < -21 && p.x > -27 && p.z < 92 && p.z > 86 && p.y < 5)
  )
    if(time.value-lastReflection>=Math.max(reflectionInterval,ridingView&&bank(p.x,p.z)>18?.25:0)){reflect.apply(this,args);lastReflection=time.value}
};
water.material.vertexShader = `uniform mat4 textureMatrix; varying vec4 proj; varying vec3 wp;
void main(){wp=(modelMatrix*vec4(position,1.)).xyz;proj=textureMatrix*vec4(position,1.);gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`;
water.material.fragmentShader =
  noise +
  `
uniform sampler2D mudBed;uniform vec3 wakes[3];uniform sampler2D tDiffuse;varying vec4 proj;
void main(){
vec3 d=normalize(cameraPosition-wp);
float dist=length(wp-cameraPosition);
float detail=1.-smoothstep(35.,140.,dist);
vec2 flow=wp.xz+vec2(.08,-.32)*clock;
vec2 p=flow*vec2(1.65,3.7);
vec2 slope=vec2(fb(p),fb(p+25.))-.5;
slope+=detail*.19*vec2(sin(flow.x*8.+flow.y*21.+clock),sin(flow.y*25.+flow.x*11.+clock*1.68));
slope+=.19*vec2(cos(flow.x*2.3+flow.y*4.),sin(flow.y*6.2-flow.x*3.2));
float wake=0.;
for(int i=0;i<3;i++){
 vec2 v=wp.xz-wakes[i].xy;
 vec2 a=vec2(sin(wakes[i].z),cos(wakes[i].z));
 float along=-dot(v,a);
 float across=abs(dot(v,vec2(a.y,-a.x)));
 float delta=across-.24*along-.77;
 wake+=exp(-delta*delta*2.)*smoothstep(0.,3.,along)*(1.-smoothstep(3.,15.,along))*sin(delta*14.-clock*3.);
}
float swell=sin(4.8*flow.y+1.6*flow.x+2.7*fb(flow*.67)+clock*.4);
slope=slope*.78+vec2(.16,.33)*swell+vec2(.04,.12)*sin(11.*flow.y+3.*sin(flow.x*.84)+clock*2.6);
slope+=wake*.22;
vec3 normal=normalize(vec3(slope.x*.061,1.,slope.y*.109));
float incidence=clamp(dot(d,normal),0.,1.);
float fres=.021+.979*pow(1.-incidence,5.);
vec2 coords=proj.xy/proj.w+slope*vec2(.004,.009);
vec3 ref=texture2D(tDiffuse,clamp(coords,.001,.999)).rgb;
float bend=266.+41.*sin((wp.z-244.)*.008)+22.*sin(wp.z*.016)+.19*max(0.,wp.z-180.);
float margin=18.+3.*cos(.026*wp.z)+1.5*sin(wp.z*.064)-abs(wp.x-bend);
{vec2 uv=(wp.xz-vec2(-2.0,-126.0))/vec2(41.0,54.0);float a=atan(uv.y,uv.x);margin=max(margin,(1.+.067*sin(3.*a)+.042*sin(7.*a+(-2.0))-length(uv))*41.0);}
{vec2 uv=(wp.xz-vec2(86.0,-81.0))/vec2(32.0,29.0);float a=atan(uv.y,uv.x);margin=max(margin,(1.+.067*sin(3.*a)+.042*sin(7.*a+(86.0))-length(uv))*29.0);}
{vec2 uv=(wp.xz-vec2(139.0,251.0))/vec2(49.0,40.0);float a=atan(uv.y,uv.x);margin=max(margin,(1.+.067*sin(3.*a)+.042*sin(7.*a+(139.0))-length(uv))*40.0);}
{vec2 uv=(wp.xz-vec2(-368.0,185.0))/vec2(40.0,26.0);float a=atan(uv.y,uv.x);margin=max(margin,(1.+.067*sin(3.*a)+.042*sin(7.*a+(-368.0))-length(uv))*26.0);}
{vec2 uv=(wp.xz-vec2(-250.0,-140.0))/vec2(31.0,36.0);float a=atan(uv.y,uv.x);margin=max(margin,(1.+.067*sin(3.*a)+.042*sin(7.*a+(-250.0))-length(uv))*31.0);}
{vec2 uv=(wp.xz-vec2(431.0,-155.0))/vec2(25.0,30.0);float a=atan(uv.y,uv.x);margin=max(margin,(1.+.067*sin(3.*a)+.042*sin(7.*a+(431.0))-length(uv))*25.0);}
{vec2 uv=(wp.xz-vec2(-47.0,355.0))/vec2(27.0,35.0);float a=atan(uv.y,uv.x);margin=max(margin,(1.+.067*sin(3.*a)+.042*sin(7.*a+(-47.0))-length(uv))*27.0);}
float depth=max(.005,.46*margin-.07*sin(wp.x*1.25-wp.z*.96));
vec3 ray=refract(-d,normal,.7504);
float path=min(6.,depth/max(.16,-ray.y));
vec3 bottom=texture2D(mudBed,(wp.xz+ray.xz*path)*.4).rgb*vec3(1.25,1.05,.85);
vec3 turbidity=exp(-vec3(1.28,.85,1.04)*path);
vec3 body=mix(vec3(.058,.076,.028),bottom,turbidity)*power;
vec3 c=mix(body,ref,.24+.53*fres)+power*.065*abs(wake);
c=mix(c,vec3(.042,.104,.104)*power*(.87+.23*fb(wp.xz*.012)),smoothstep(120.,179.,cameraPosition.y));
float spec=max(dot(reflect(-d,normal),sunDir),0.);
c=mix(c,vec3(.072,.119,.032)*power,.43*(1.-smoothstep(.09,.58,depth))*smoothstep(.33,.71,fb(wp.xz*2.4)));
c+=lightCol*power*(pow(spec,2300.)*6.+pow(spec,120.)*.15);
c=mix(c,haze,1.-exp(-pow(min(dist,5000.)*min(.007,.35/max(cameraPosition.y,1.)),2.)));
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
water.name = "surface";
sky.name = "atmosphere";
scene.add(water);
export const climates = {
  Sunset: [0.076, 0xffc479, 6.2, 0xc49180, 0x424d86, 0.007, 0.35],
  Daylight: [0.78, 0xfff1d8, 3.1, 0xd4deda, 0x6190bc, 0.007, 0.54],
  Sunrise: [0.085, 0xffad77, 3, 0xffd4bc, 0x779cc5, 0.011, 0.41],
  Fog: [0.28, 0xffddb4, 1.4, 0xd2d3c8, 0x97a6aa, 0.026, 0.42],
  Rain: [0.4, 0xcfdfff, 0.55, 0x87949f, 0x48566b, 0.014, 0.29],
  Night: [0.26, 0x99bdff, 0.26, 0x243155, 0x05091c, 0.007, 0.036],
};
climates.Cloudy=[.43,0xe1e6e6,1.56,0xaabac4,0x82909e,.009,.34]
climates.Cycle=[...climates.Daylight]
export let weather = new URLSearchParams(location.search).has("play") && !location.search.includes('capture') ? "Cycle":"Daylight";
const stops=[[0,'Daylight'],[.24,'Daylight'],[.36,'Sunset'],[.48,'Night'],[.69,'Night'],[.8,'Sunrise'],[1,'Daylight']]
const nextTint=new T.Color()
function cycle(){
 const t=Math.max(0,time.value/1200)%1, i=stops.findIndex(([f])=>f>t)
 const [a,from]=stops[i-1],[b,to]=stops[i],f=T.MathUtils.smoothstep(t,a,b)
 const A=climates[from],B=climates[to],v=climates.Cycle
 for(let j of [0,2,5,6])v[j]=T.MathUtils.lerp(A[j],B[j],f)
 for(let [col,j] of [[sun.color,1],[uniforms.haze.value,3],[uniforms.zenith.value,4]])col.set(A[j]).lerp(nextTint.set(B[j]),f)
 uniforms.sunDir.value.set(.84*Math.cos(t*Math.PI*2),v[0],-.53*Math.sin(t*Math.PI*2)+.18).normalize()
 uniforms.lightCol.value.copy(sun.color)
 scene.fog.color.copy(uniforms.haze.value)
 uniforms.power.value=fill.intensity=v[6]*2
 scene.environmentIntensity=v[6]
 lamps(v[6]<.18)
}
export function climate(name) {
  weather = name;
  lamps(name === "Night");
  let [h, c, l, f, z, d, b] = climates[name];
  sun.color.set(c);
  sun.intensity = l;
  fill.color.set(0xc1d8ff);
  fill.groundColor.set(0xbda98a);
  fill.intensity = b * 2;
  scene.environmentIntensity = b;
  uniforms.sunDir.value
    .set(
      name === "Daylight" ? 0.88 : 0.48,
      h,
      name === "Daylight" ? 0.18 : -0.92,
    )
    .normalize();
  uniforms.haze.value.set(f);
  uniforms.zenith.value.set(z);
  uniforms.lightCol.value.set(c);
  uniforms.power.value = b * 2;
  scene.fog = new T.FogExp2(name === "Sunset" ? 0xb69e96 : f, d);
}
climate(weather);
export function sunlight(cam, q) {
  if(weather==="Cycle")cycle()
  water.material.uniforms.mudBed.value = mud.map;
  let v = cam.position,
    high = v.y > 180;
  flotilla.forEach(({ group }, i) =>
    wakes[i].set(group.position.x, group.position.z, group.rotation.y),
  );
  cam.updateMatrixWorld()
  visibleWater.setFromProjectionMatrix(waterMatrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
  reflectionInterval=[.09,.044,0,0,0][q]
  const reach=Math.max([176,270,355,440,520][q],v.y*4)
  water.visible=regions.some(t=>v.distanceToSquared(t.center)<reach*reach&&visibleWater.intersectsSphere(t))
  let rt = water.getRenderTarget(),
    w = [128, 256, 480, 1024, 1536][q];
  if (rt.width !== w) rt.setSize(w, Math.floor(w * 0.625));
  sun.intensity =
    climates[weather][2] * (1 + 0.035 * Math.sin(time.value * 0.13));
  scene.fog.density = Math.min(climates[weather][5], 0.36 / Math.max(1, v.y));
  sun.target.position
    .copy(v)
    .addScaledVector(cam.getWorldDirection(new V()), 28);
  sun.target.position.y = 0;
  sun.position
    .copy(sun.target.position)
    .addScaledVector(uniforms.sunDir.value, 148);
  sun.position.y += 23 + Math.min(110, v.y * 0.4);
  sun.castShadow = !high && q > 0;
  let size = [512, 768, 1536, 3072, 4096][q];
  if (sun.shadow.mapSize.x !== size) {
    sun.shadow.mapSize.set(size, size);
    sun.shadow.map?.dispose();
    sun.shadow.map = null;
  }
}
