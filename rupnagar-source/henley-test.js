import {chromium} from 'playwright'
import fs from 'node:fs'
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
const mobile=!!process.env.MOBILE,world=!!process.env.WORLD,dir='henley/views/'
fs.mkdirSync(dir,{recursive:true})
const p=await b.newPage({viewport:mobile?{width:390,height:844}:world?{width:820,height:620}:{width:844,height:900},isMobile:mobile,hasTouch:mobile})
p.on('pageerror',console.error)
p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,1000))})
p.on('response',r=>{if(r.status()>399)console.log(r.status(),r.url())})
const start=Date.now()
await p.goto((process.env.URL||'http://localhost:3000/')+'?capture&character&actor=2')
await p.waitForFunction(()=>window.test?.inspect.ready,null,{timeout:360000})
console.log('ready ms',Date.now()-start)
for(let k of mobile?['Face','Front']:world?['House','Grocery','Road']:['Face','Front','Left','Right','Back','Hair','Hand','Shirt','Sneakers']){
 const stats=await p.evaluate(async k=>{
 const {inspect:i,cam,renderer,draw,scene}=test
 await i.view(k)
 let gl=renderer.getContext()
 function frame(){let t=performance.now();draw(t);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));return Math.round(performance.now()-t)}
 const ms=frame()
 const info={ms,triangles:renderer.info.render.triangles,draws:renderer.info.render.calls,base:i.stand.position.toArray()}
 if(k==='Face'){
 const T=cam.position.constructor,pt=new T();let min=100,max=-100
 i.model.traverse(o=>{if(o.isMesh){for(let j=0;j<o.geometry.attributes.position.count;j++){
 o.getVertexPosition(j,pt).applyMatrix4(o.matrixWorld);min=Math.min(min,pt.y);max=Math.max(max,pt.y)
 }}})
 Object.assign(info,{min,max,height:max-min,wind:!!i.model.getObjectByName('Locks')})
 }
 if(k==='Road'){
 const img=()=>document.querySelector('canvas').toDataURL('image/jpeg',.93)
 const result=img()
 i.stand.visible=false;const without=frame()
 i.stand.visible=true;const withModel=frame()
 return {...info,without,withModel,result}
 }
 return info
 },k)
 if(stats.result){fs.writeFileSync(dir+k+'.jpg',Buffer.from(stats.result.split(',')[1],'base64'));delete stats.result}
 console.log(k,JSON.stringify(stats))
 await p.screenshot({path:dir+(mobile?'Touch-':'')+k+'.jpg',quality:95,timeout:240000})
 if(k==='Hair'){await p.evaluate(()=>test.draw(performance.now()+400));await p.screenshot({path:dir+'Wind.jpg',quality:95})}
}
if(mobile){
 await p.locator('.return').tap()
 await p.getByTitle('Places',{exact:true}).tap()
 await p.getByTitle('Character Preview',{exact:true}).tap()
 await p.waitForFunction(()=>test.inspect.ready)
 await p.locator('.choices button',{hasText:'Hair'}).tap()
 await p.evaluate(()=>test.draw(performance.now()))
 console.log('touch re-entry',await p.locator('.choices .active').textContent())
}
}finally{await b.close()}
