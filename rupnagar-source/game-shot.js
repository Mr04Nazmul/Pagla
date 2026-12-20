import {chromium} from 'playwright'
import fs from 'node:fs'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
const dir='proof/'+(process.env.RUN||'steady');fs.mkdirSync(dir,{recursive:true})
try{
const p=await browser.newPage({viewport:{width:960,height:540},isMobile:true,hasTouch:true})
p.on('pageerror',console.error);p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,500))})
await p.goto((process.env.URL||'http://localhost:3241/')+'?play&capture&logic')
await p.waitForFunction(()=>window.test?.game,null,{timeout:180000})
for(const mode of process.argv.slice(2)){
 console.log(mode,await p.evaluate(mode=>{
 const {game:g,draw,renderer,cam}=test,{s,c,man}=g
 for(let j=0;j<18;j++)g.update(1/20,true)
 if(mode==='front')document.querySelector('[data-k=look]').dispatchEvent(new PointerEvent('pointerdown',{pointerId:1}))
 if(mode==='run'||mode==='walk'){window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}));if(mode==='run')window.dispatchEvent(new KeyboardEvent('keydown',{code:'ShiftLeft'}))}
 if(mode==='sit')c.act('ground')
 if(mode==='eat')c.act('rice')
 if(mode==='jump')c.act('jump')
 for(let j=0;j<(mode==='jump'?4:mode==='sit'?30:14);j++)g.update(.05)
 const gl=renderer.getContext(),t=performance.now()
 draw(t);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
 const V=s.p.constructor
 return [Math.round(performance.now()-t),s.p.toArray(),s.ground,renderer.info.render.triangles,...['Head','FootL','HandL'].map(k=>man.bones[k].getWorldPosition(new V()).sub(s.p).toArray())]
 },mode))
 await p.screenshot({path:dir+'/'+mode+'.jpg',quality:94,timeout:180000})
}
}finally{await browser.close()}
