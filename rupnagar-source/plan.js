import layout from './layout.json';
import * as T from "three";
export function renderPlan(renderer, scene) {
  const w = innerWidth,
    h = innerHeight,
    px = Math.min(w * 0.9, h * 0.82) / 1000;
  const cam = new T.OrthographicCamera(
    -w / (2 * px),
    w / (2 * px),
    h / (2 * px),
    -h / (2 * px),
    1,
    1500,
  );
  cam.position.set(0, 700, 0);
  cam.up.set(0, 0, -1);
  cam.lookAt(0, 0, 0);
  if(w/h>1.36){cam.position.x=w*.108/px;cam.updateMatrixWorld()}
  scene.getObjectByName("atmosphere").visible = false;
  scene.background = new T.Color(0x101e20);
  scene.fog.density = 0.00013;
  renderer.setPixelRatio(1);
  renderer.setSize(w, h);
  renderer.render(scene, cam);
  const bounds = (o) => {
    o.geometry.computeBoundingBox();
    let b = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
    return [b.min.x, b.min.z, b.max.x, b.max.z];
  };
  let tiles = scene.children.filter((o) => o.name === "ground").map(bounds);
  let correction = 0,
    area = 0,
    triangles = 0;
  for (let mesh of scene.children.filter((o) => o.name === "ground")) {
    const g = mesh.geometry,
      index = g.index.array,
      p = g.attributes.position;
    for (let i = 0; i < index.length; i += 3) {
      const a = index[i],
        b = index[i + 1],
        c = index[i + 2];
      const projected =
        Math.abs(
          (p.getX(b) - p.getX(a)) * (p.getZ(c) - p.getZ(a)) -
            (p.getZ(b) - p.getZ(a)) * (p.getX(c) - p.getX(a)),
        ) * 0.5;
      const add = projected - correction,
        next = area + add;
      correction = next - area - add;
      area = next;
      triangles++;
    }
  }
  const pavement = scene.children.filter((o) => o.name === "road").map(bounds);
  const surface = bounds(scene.getObjectByName("surface"));
  const rect = [0, 1, 2, 3].map((i) =>
    (i < 2 ? Math.min : Math.max)(...tiles.map((t) => t[i])),
  );
  const project = (x) => (new T.Vector3(x, 0, 0).project(cam).x * w) / 2;
  const length = project(200) - project(0);
  const world = new T.Box3(),
    instance = new T.Matrix4(),
    box = new T.Box3();
  let instances = 0;
  scene.traverse((o) => {
    if (!o.isMesh || o.name === "atmosphere") return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    if (o.isInstancedMesh) {
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, instance);
        world.union(
          box
            .copy(o.geometry.boundingBox)
            .applyMatrix4(instance.premultiply(o.matrixWorld)),
        );
        instances++;
      }
    } else
      world.union(box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld));
  });
  window.measurement = {
    instances,
    meshBounds: [world.min.x, world.min.z, world.max.x, world.max.z],
    rect,
    triangles,
    area,
    tiles,
    surface,
    pavement,
    scalePixels: length,
  };
  document.body.classList.add("minimal");
  let hud = document.createElement("div");
  hud.style.cssText =
    "position:fixed;inset:0;color:#f8eed7;font:600 clamp(11px,1.6vmin,21px) system-ui;pointer-events:none;z-index:100;display:grid;place-items:center;";
 const sw=px*1000
 const regions=layout.buildings.map(b=>'<polygon points="'+b.parcel.map(a=>a.join(',')).join(' ')+'" stroke="#fff6cf" stroke-width=".68" fill="'+(b.type==='home'?'#a75636':b.id.startsWith('shop')?'#f2b95b':'#276663')+'" fill-opacity=".77"/>').join('')
 const farms=[...layout.orchards,...layout.fields].map(([x,z,u,v],i)=>`<rect x="${x}" y="${z}" width="${u-x}" height="${v-z}" fill="${i<2?'#204c25':'#f8c738'}" fill-opacity=".45" stroke="#fffad2" stroke-dasharray="4 3"/>`).join('')
 const marks=layout.zones.map(([,x,z],i)=>`<g transform="translate(${x},${z})"><circle r="19" fill="#123333" stroke="#ffdb91" stroke-width="2"/><text text-anchor="middle" y="7" font-family="system-ui" font-size="20" fill="#fff8db">${i+1}</text></g>`).join('')
 hud.innerHTML=`<div style="position:relative;width:${sw}px;height:${sw}px;outline:1px solid #e3c68d">
 <div style="position:absolute;bottom:103%;width:100%;display:flex;justify-content:space-between;align-items:center"><span>বাংলাদেশ &nbsp; / &nbsp; BENGAL DELTA &nbsp; · &nbsp; VILLAGE SURVEY</span><span>↑ N</span></div>
 <svg viewBox="-500 -500 1000 1000" width="100%" height="100%">${marks}</svg>
 <div style="position:absolute;top:102%;width:100%;display:flex;justify-content:space-between"><span>${rect[2]-rect[0]} m × ${rect[3]-rect[1]} m &nbsp; · &nbsp; MEASURED FOOTPRINT</span><div style="width:${length}px;display:flex;justify-content:space-between;border-top:5px solid #f7d79a"><span>0</span><span>200 m</span></div></div></div>`
 if(w/h>1.36){
 hud.firstChild.style.transform='translateX(-'+w*.108+'px)'
 hud.insertAdjacentHTML('beforeend',`<div style="position:absolute;left:73%;top:10%;width:24%;line-height:1.4;font-size:1.78vmin"><div style="color:#ebbf77;font-size:1.45vmin;letter-spacing:3px">SITE INDEX</div><h1 style="font:4vmin Georgia;margin:1.4vh 0 4vh">Village plan</h1>${layout.zones.map(([n,x,z],i)=>`<div style="padding:1vh 0;border-bottom:1px solid #465554;display:flex;align-items:center"><span style="color:#ebbf77;width:3em">${String(i+1).padStart(2,'0')}</span>${n}</div>`).join('')}<div style="margin-top:4vh;font-size:1.4vmin;color:#bdd0cb">1 square kilometre<br>36 homes · 6 neighbourhoods<br>17 shops · 5 public buildings</div></div>`)
 }
 document.body.append(hud)
}
