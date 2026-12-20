import {grasses} from "./delta.js"
import {pasture} from './player/habitat.js'
import {clearance} from './nature.js'
import grove from './grove.js'
import * as T from "three";
import layout from "./layout.json";
import { pinna, plant } from "./nursery.js";
import { earth, plank, moss } from "./market.js";
const { sin, cos, PI } = Math;
const plants = new T.MeshLambertMaterial({
  side: T.DoubleSide,
  vertexColors: true,
});
const batches = [],
  patches = [];
export function gardens(ctx, kit) {
  const {
    scene,
    put,
    rod,
    box,
    parent,
    grid,
    plain,
    flush,
    time,
    straw,
    bank,
    wood,
  } = ctx;
  const { rail, prop, board } = kit;
  const mat = plants;
  mat.onBeforeCompile = (s) => {
    s.uniforms.windTime = time;
    s.vertexShader =
      "uniform float windTime;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n transformed.x+=.036*uv.y*(sin(windTime*1.6+dot(instanceMatrix[3].xz,vec2(.31,.59))+position.y*1.3)+.34*cos(windTime*2.2+instanceMatrix[3].x));",
      );
  };
  const leaves = grid(4, 7, (u, v) => [
    (u - 0.5) * Math.pow(sin(PI * v), 0.74),
    v * 0.54 - 0.84 * v * v + 0.16 * Math.abs(u - 0.5) * sin(v * PI),
    v,
    u,
    v,
    0.78 + v * 0.27,
  ]);
  const pin = pinna(),
    petal = new T.SphereGeometry(1, 9, 6);
  function spray(x, y, z, size, n = 11) {
    for (let i = 0; i < n; i++)
      put(
        leaves,
        mat,
        i % 2 ? 0x518333 : 0x749339,
        x,
        y,
        z,
        size * 0.35,
        size,
        size,
        sin(i + x) * 0.59,
        i * 2.4 + z,
        cos(i) * 0.31,
      );
  }
  function palm(x, z, h) {
    let p = (t) => [x + 0.42 * t * t, 1.97 + h * t, z + 0.11 * sin(t * 3)];
    for (let i = 0; i < 19; i++)
      rail(
        p(i / 19),
        p((i + 1) / 19),
        0.196 + 0.19 * (1 - i / 19) ** 4,
        i % 2 ? 0xd3bfa1 : 0xb7a07e,
        wood,
      );
    for (let i = 0; i < 21; i++) {
      let l = 2.25 + 0.29 * sin(i * 4.1);
      put(
        grasses["Frond"+(i%2)]||pin,
        mat,
        i % 3 ? 0x527725 : 0x99a639,
        ...p(1),
        l * 1.18,
        l,
        l,
        -1.06 + i * 0.085,
        i * 2.4 + x,
      );
    }
    for (let i = 0; i < 6; i++)
      put(
        petal,
        plain,
        0x818d35,
        x + 0.42 + cos(i) * 0.22,
        h + 1.74,
        z + 0.22 * sin(i),
        0.118,
        0.158,
        0.11,
      );
  }
  function banana(x, z, j) {
    const h = 2.3 + 0.38 * sin(j);
    rail([x, 1.96, z], [x + 0.17, h + 2, z], 0.216, 0x9eaa57, plank);
    for (let k = 0; k < 13; k++)
      put(
        grasses["Banana"+(k%2)]||leaves,
        mat,
        k % 3 ? 0x62952c : 0x87a333,
        x + 0.17,
        h + 2,
        z,
        0.48,
        1.74,
        1.57,
        -1.21 + 0.14 * k,
        k * 2.4 + j,
        0.22 * sin(k),
      );
  }
  const finish = (start, d) => {
    flush();
    for (let o of scene.children.slice(start)) {
      o.userData.garden = d;
      batches.push(o);
    }
  };
  // Orchard details share the same placements and disappear beyond leaf detail range.
  const produce = grid(14,12,(u,v)=>{
    const a=u*2*PI,r=sin(v*PI)**.68*(1.12-.23*v)
    return [r*cos(a)+.18*v*v,2*v-1,r*sin(a),u,v,.56+.44*v]
  })
  for(const [index,t] of grove.entries()){
    if(t.group!=='orchard'&&!(t.group==='woodland'&&index%9===0&&t.height>8))continue
    const first=scene.children.length
    const y=ctx.height(t.x,t.z)
    parent.makeRotationY(t.rotation).setPosition(t.x,y,t.z)
    if(t.group==='orchard'){
      const jack=index%3===1
      for(let j=0;j<(jack?3:7);j++){
        const a=j*2.4+index,h=t.height*(.32+.076*cos(j*8)),r=jack?.22:t.radius*(.28+.12*sin(a))
        const x=r*cos(a),z=r*sin(a),size=jack?.131:.049
        rail([0,h+.44,0],[x,h+.1,z],jack?.053:.033,0x624a2b,wood)
        rail([x,h+.1,z],[x,h-.06,z],.014,0x65662a,plain)
        put(produce,plain,jack?0x838331:j%2?0x9ea937:0xa4ad42,x,h-size*1.45,z,size,size*1.64,size*.87,.19,a,.17)
        if(!jack)for(let f=0;f<6;f++)put(leaves,mat,0x48752a,x,h+.1,z,.069,.43,.28,-.12+f*.075,a+f,0)
      }
    }else{
      for(let j=0;j<9;j++){
        const x=1.48*cos(j*2.4),z=1.48*sin(j*2.4),h=t.height*.46+.47*sin(j)
        rail([0,h-.65,0],[x,h,z],.092,0x715640,wood)
        for(let k=0;k<4;k++){
          const m=x+.09*k,n=z+.077*sin(k)
          rail([m,h,n],[m+.08*sin(j),k===0?0:h*(.27+.19*sin(j+k)),n],k===0?.066:.021,0x715640,wood)
        }
      }
    }
    parent.identity()
    finish(first,43)
  }
  for(let [x,z] of [[-62,-126],[219,67],[283,127],[-79,-425],[49,-407],[-53,-102],[200,140]]){
    const start=scene.children.length,free=clearance(x,z)
    for(let k=0;k<15;k++){
      const a=k*2.4,u=x+1.25*cos(a),v=z+1.25*sin(a),h=5.3+1.6*cos(k*7)
      if(!free(u,v)||bank(u,v)<5)continue
      const y=ctx.height(u,v)
      const pos=t=>[u+1.42*t*t*cos(a),y+h*t,v+1.42*t*t*sin(a)]
      for(let i=0;i<12;i++){
        rail(pos(i/12),pos((i+1)/12),.079-i*.003,i%2?0x838545:0x737b34,plain)
        if(i>4)for(let j=0;j<5;j++)put(leaves,mat,j%2?0x6f962b:0x4a7028,...pos(i/12),.05,.56,.58,-.39+.18*j,a+j*.94+i,.3)
      }
    }
    finish(start,70)
  }
  // Damp understory, grouped by cell for independent distance culling.
  const under=new Map()
  function patch(x,z,seed){
    const k=Math.floor(x/28)+':'+Math.floor(z/28)
    if(!under.has(k))under.set(k,[])
    under.get(k).push([x,z,seed])
  }
  grove.forEach(({x,z},i)=>{if(i%3===1)patch(x,z,i)})
  for(let [x,z,w,d] of layout.ponds)for(let i=0;i<32;i++)patch(x+(w+5)*cos(i*2.4),z+(d+5)*sin(i*2.4),i)
  for(let z=-486;z<493;z+=7){
    const x=266+41*sin((z-244)*.008)+22*sin(z*.016)+.19*Math.max(0,z-180)
    for(let side of [-1,1])patch(x+side*(25+3*cos(.026*z)+1.5*sin(z*.064)),z,z+500)
  }
  for(let cluster of under.values()){
    const start=scene.children.length
    for(let [x,z,i] of cluster){
      const free=clearance(x,z)
      for(let j=0;j<4;j++){
        let u=x+2.5*cos(j*2.4+i),v=z+1.91*sin(j*2.4+i)
        if(Math.abs(u)>498||Math.abs(v)>498||!free(u,v)||bank(u,v)<1.25)continue
        const h=ctx.height(u,v)
        if(j===0)plant(put,time,'fern',u,h-.025,v,.52+.15*sin(i),i)
        else spray(u,h-.02,v,.47+.22*cos(i*2+j),9)
      }
    }
    finish(start,46)
  }
  for(let [x,z] of [[-56,-138],[-53,-105],[220,78],[218,109],[269,70],[266,88],[283,118],[-4,-189],[52,-126]]){
    const first=scene.children.length,free=clearance(x,z)
    if(free(x,z)&&bank(x,z)>5){
      palm(x,z,8+1.2*cos(z))
      for(let i=0;i<4;i++){
        const u=x+2*cos(i*2.4),v=z+2*sin(i*2.4)
        if(free(u,v)&&bank(u,v)>5)banana(u,v,i)
      }
    }
    finish(first,145)
  }
  for (let [i, b] of layout.buildings
    .filter((b) => b.type === "home")
    .entries()) {
    const mark = scene.children.length;
    parent.makeRotationY((b.rotation * PI) / 180).setPosition(b.x, 0, b.z);
    palm(-6.06, -0.91, 8.52 + sin(i) * 1.4);
    for (let k = 0; k < 3; k++)
      banana(5.66 + 0.64 * cos(2 * k), -1.88 + 0.69 * sin(2 * k), i + k);
    finish(mark, 244);
    const first = scene.children.length;
    for (let s of [-1, 1]) {
      for (let j = 0; j < 17; j++) {
        let x = s * (2.01 + j * 0.286),
          z = 7.3 + 0.32 * sin(j * 0.22);
        rail(
          [x, 1.97, z],
          [x + 0.05 * sin(j), 3.04 + 0.11 * cos(j * 7), z],
          0.063,
        );
        if (j < 16)
          for (let y of [2.31, 2.84])
            rail(
              [x, y, z],
              [x + s * 0.286, y, 7.3 + 0.32 * sin((j + 1) * 0.22)],
              0.053,
            );
        if (j % 2 === 0) spray(x, 2.21, z + 0.37, 0.61);
      }
      for (let j = 0; j < 11; j++) {
        let x = s * (3.86 + 0.31 * sin(j)),
          z = 2 + j * 0.37;
        rail([x, 1.97, z], [x, 2.82, z], 0.021, 0x425731, plain);
        spray(x, 2.53, z, 0.63);
        if (j % 2 === 0)
          for (let k = 0; k < 6; k++)
            put(
              leaves,
              mat,
              i % 2 ? 0xe62327 : 0xeaa539,
              x,
              2.85,
              z,
              0.108,
              0.13,
              0.136,
              -0.44,
              (k * PI) / 3,
            );
      }
    }
    prop("broom", -2.49, 2.28, 3.33, 1.28);
    prop("pot", 2.37, 2.28, 3.4, 0.46);
    prop("stool", 1.47, 2.28, 3.58, 0.45);
    prop("bucket", 5.1, 2.15, 4.85, 0.41);
    box(moss, 0xe8e1c7, 5.69, 2.051, 4.66, 1.84, 0.19, 1.93);
    const green = 0x16604e;
    rail([5.82, 2.11, 4.5], [5.82, 3.27, 4.5], 0.159, green, plain);
    rail([5.82, 2.94, 4.5], [5.46, 2.94, 4.5], 0.093, green, plain);
    rail([5.46, 2.84, 4.5], [5.46, 2.96, 4.5], 0.075, green, plain);
    rail([5.82, 3.23, 4.5], [6.46, 2.83, 4.5], 0.06, green, plain);
    for (let j = 0; j < 14; j++)
      rail(
        [-5.2 + (j % 4) * 0.19, 2.11 + Math.floor(j / 4) * 0.16, 3.3],
        [
          -5.13 + (j % 4) * 0.19,
          2.09 + Math.floor(j / 4) * 0.16,
          4.56 + 0.21 * sin(j),
        ],
        0.19,
      );
    for (let x of [-3, 3]) rail([x, 2, -5.4], [x, 4.13, -5.4], 0.074);
    rail([-3, 4, -5.4], [3, 4, -5.4], 0.012);
    for (let x of [-2.26, -1.37, 1.54])
      put(
        leaves,
        plain,
        x > 0 ? 0x8a3742 : 0xd8ba74,
        x,
        3.91,
        -5.4,
        0.92,
        1.15,
        1.26,
        PI * 0.52,
      );
    parent.identity();
    finish(first, 71);
  }
  const bazaarStart = scene.children.length;
  for (let b of layout.buildings.filter((b) => b.id.startsWith("shop-"))) {
    parent.makeRotationY((b.rotation * PI) / 180).setPosition(b.x, 0, b.z);
    for (let s of [-1, 1]) {
      for (let k = 0; k < 5; k++) spray(3.64 * s, 2.21, -2 + k * 1.41, 0.56, 9);
      if (s === 1) prop("fern", 3.45, 1.98, 3.41, 1.03);
      rail([s * 2.86, 4.49, 3.89], [s * 2.86, 4.17, 4.87], 0.06);
    }
    const shopIndex = Number(b.id.slice(-2));
    // Keep the shade trees between adjacent roofs. Crown starts above the cable.
    if ([0, 2, 4, 7, 10, 12, 15].includes(shopIndex))
      palm(4.87, 1.45, 11.8 + 1.6 * cos(shopIndex));
    if ([1, 3, 5, 8, 9, 11, 14, 16].includes(shopIndex))
      banana(4.84, 4.18, shopIndex);
    for (let k = 0; k < 9; k++)
      spray(4.6 + 0.2 * cos(k), 2.22, 4.8 - k * 0.68, 0.71, 9);
    for (let j = 0; j < 7; j++) {
      const col = [0x7d3228, 0xb6a075, 0x1e5045][
        (j + Number(b.id.slice(-2))) % 3
      ];
      box(plain, col, j * 0.82 - 2.46, 4.38, 4.22, 0.82, 0.047, 1.73, 0.2);
      box(plain, col, j * 0.82 - 2.46, 4.1, 5.06, 0.82, 0.27, 0.032);
    }
    parent.identity();
  }
  for (let x of [-30, -10, 10, 30, 50, 70]) {
    let z = 94.98;
    rail([x, 1.98, z], [x, 10.3, z], 0.23, 0xc8c8be, moss);
    rail([x, 9.2, z], [x, 9.73, z + 1.61], 0.082, 0x66584d);
    box(plain, 0xe9dec9, x, 9.65, z + 1.71, 0.34, 0.14, 0.73);
    if (x < 70)
      for (let j = 0; j < 14; j++)
        for (let k of [0, 0.45]) {
          let p = (n) => [
            x + (n * 20) / 14,
            10.12 - k - 0.68 * sin((PI * n) / 14),
            z,
          ];
          rail(p(j), p(j + 1), 0.029, 0x211d19, plain);
        }
  }
  finish(bazaarStart, 172);
  // Palm beds, bamboo clumps and irrigated paddy bunds
  for (let b of layout.buildings.slice(0, 3)) {
    const j = scene.children.length;
    parent.makeRotationY((b.rotation * PI) / 180).setPosition(b.x, 0, b.z);
    for (let s of [-1, 1])
      for (let z of [-0.29, -0.08, 0.21])
        palm(s * (b.width / 2 - 4.3), z * b.depth, 10.26 + s);
    parent.identity();
    finish(j, 290);
  }
  const reed = grid(2, 5, (u, v) => [
    (u - 0.5) * 0.065 * (1 - v * 0.93),
    v - 0.29 * v * v,
    v * v * 0.31,
    u,
    v,
    0.53 + 0.63 * v,
  ]);
  const wet=new T.MeshStandardMaterial({color:0x687364,roughness:.185,metalness:.25,normalMap:earth.normalMap,normalScale:new T.Vector2(.13,.13),side:T.DoubleSide})
  const bed=grid(9,12,(u,v)=>[u-.5,.004*sin(7*u+5*v),v-.5,u*2,v*3,.91])
  for (let [i, [a, b, c, d]] of layout.fields.entries()) {
    const m = scene.children.length;
    for (let x = a; x < c; x += 11)
      box(earth, 0xb3a06e, x, 2.05, (b + d) / 2, 0.54, 0.24, d - b);
    for (let z = b; z < d; z += 18)
      box(earth, 0xc2b387, (a + c) / 2, 2.04, z, c - a, 0.19, 0.52);
    finish(m, 300);
    for (let x = a + 1; x < c - 0.8; x += 11)
      for (let z = b + 1; z < d - 1; z += 18) {
        if(pasture.some(([u,v])=>Math.abs(u-x-4.5)<.1&&Math.abs(v-z-8)<.1))continue;
        const phase=(i*3+(x-a-1)/11+2*(z-b-1)/18)%7
        const width=Math.min(c-x,10.45),depth=Math.min(d-z,17.45)
        const flood=phase===1
        const mud=phase===5
        const ripe=phase===3||phase===6
        const tone=[0x78903b,0x88ac57,0x839732,0xd4aa4b,0x90a640,0xa57a43,0xbda849][phase]
        const baseCount=scene.children.length
        put(bed,flood?wet:earth,flood?0xf0f3f1:tone,x-.7+width/2,2.062,z-.7+depth/2,width,1,depth)
        finish(baseCount,360)
        patches.push({
          x,
          z,
          create() {
            const first = scene.children.length;
            for (let k = 0; k < 21 && x + k * 0.46 < c - 0.5; k++)
              for (let j = 0; j < 35 && z + j * 0.48 < d - 0.4; j++) {
                const X = x + k * 0.46 + 0.042 * sin(j * 2),
                  Z = z + j * 0.48 + 0.06 * cos(k),
                  h = 0.84 + 0.15 * sin(X * 23 + Z);
                const size=(mud?.16:flood?.38:ripe?1.11:.91)*h
                const twist=j*2.36+k*.92
                put(grasses.Dhan||reed,mat,tone,X,2.045,Z,1.14,size,1.14,0,twist)
                if(ripe && grasses.Grain && (j+2*k)%4===0)
                  put(grasses.Grain,mat,0xe4c673,X,2.045,Z,1.14,size,1.14,0,twist)
              }
            flush();
            return scene.children.slice(first);
          },
        });
      }
  }
  for (let [i, [x, z, w, h]] of layout.ponds.entries()) {
    const start = scene.children.length;
    for (let k = 0; k < 260; k++) {
      let u = x + w * (0.57 * cos(k * 2.4) + 0.22 * cos(k * 0.27)),
        v = z + h * (0.58 * sin(k * 2.4) + 0.22 * cos(k * 0.13));
      if (bank(u, v) > -1) continue;
      const l = 0.16 + 0.05 * cos(k);
      put(
        petal,
        plain,
        k % 2 ? 0x56783a : 0x718c42,
        u,
        0.042,
        v,
        l,
        0.016,
        l * 0.87,
      );
      if (k % 12 === 0)
        for (let n = 0; n < 8; n++)
          put(
            leaves,
            mat,
            0xffc4d2,
            u,
            0.058,
            v,
            0.074,
            0.142,
            0.119,
            -0.85,
            n * 0.79,
          );
    }
    finish(start, 75);
  }
}
export function gardenVisibility(cam, q) {
  let p = cam.position;
  for (let t of patches) {
    const d = Math.hypot(p.x - t.x - 5, p.z - t.z - 8, p.y - 3);
    const range = [17, 22, 28, 35, 48][q];
    if (d < range && !t.parts) t.parts = t.create();
    if (t.parts && d > range + 12) {
      for (let mesh of t.parts) {
        mesh.removeFromParent();
        mesh.dispose();
      }
      t.parts = null;
    }
  }
  for (let o of batches) {
    let b = o.boundingSphere;
    o.visible =
      p.distanceTo(b.center) <
      b.radius + o.userData.garden * [0.55, 0.72, 1, 1.16, 1.45][q];
  }
}
