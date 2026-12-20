import {chromium} from 'playwright'
import fs from 'node:fs'
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
const dir='proof/'+(process.env.RUN||'one');fs.mkdirSync(dir,{recursive:true})
try{
const p=await b.newPage({viewport:{width:1024,height:576},isMobile:true,hasTouch:true})
p.on('pageerror',e=>console.log('error',e));p.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.text().slice(0,750))})
p.on('response',r=>{if(r.status()>=400)console.log('HTTP',r.url())})
await p.addInitScript(()=>localStorage['amar.motion.1']=JSON.stringify({pos:[224,2.17,88],angle:1.57,yaw:1.57,pitch:.236}))
await p.goto((process.env.URL||'http://127.0.0.1:3000/')+'?play&capture')
await p.waitForFunction(()=>window.test?.game||document.body.innerText.includes('failed'),null,{timeout:180000})
console.log('ready',await p.evaluate(()=>{const {s,man,ph}=test.game;return [s.p,Object.keys(man.bones).slice(0,15),ph.world.colliders.len()]}))
await p.waitForFunction(()=>window.framesDone,null,{timeout:180000})
await p.screenshot({path:dir+'/entry.jpg',quality:94,timeout:180000})
console.log('shot')
if(process.env.TEST)console.log(await p.evaluate(fs.readFileSync('checks.txt','utf8')))
}finally{await b.close()}
