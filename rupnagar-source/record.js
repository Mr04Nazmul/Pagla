import {chromium} from 'playwright'
import fs from 'node:fs'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
const path='proof/sequence';fs.mkdirSync(path,{recursive:true})
try{
 const p=await browser.newPage({viewport:{width:640,height:360},isMobile:true,hasTouch:true})
 p.on('pageerror',console.error)
 p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,450))})
 await p.goto('http://localhost:3241/?play&capture&logic')
 await p.waitForFunction(()=>window.test?.game,null,{timeout:180000})
 await p.evaluate(()=>{
 document.querySelector('[title="Graphics settings"]').click();document.querySelector('[title="Low"]').click()
 window.t0=performance.now()
 })
 for(let j=0;j<16;j++){
  if(j===1)await p.keyboard.down('w')
  if(j===6)await p.keyboard.press('Space')
  if(j===12)await p.keyboard.up('w')
  const record=await p.evaluate(j=>{
   const {game:g,draw,renderer}=test
   const gl=renderer.getContext(),before=performance.now()
   draw(window.t0+j*150)
   gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
   return {j,ms:Math.round(performance.now()-before),p:g.s.p.toArray(),ground:g.s.ground,phase:g.s.phase}
  },j)
  console.log(JSON.stringify(record))
  await p.screenshot({path:path+'/'+String(j).padStart(3,'0')+'.jpg',quality:92,timeout:180000})
 }
}finally{await browser.close()}
