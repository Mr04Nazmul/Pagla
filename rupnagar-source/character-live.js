import {chromium} from 'playwright'
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
p.on('pageerror',console.log)
p.on('response',r=>{if(r.status()>=400)console.log(r.status(),r.url())})
await p.goto('https://mr04nazmul.github.io/Test/bangladesh-3d/?character',{timeout:60000,waitUntil:'domcontentloaded'})
await p.waitForFunction(()=>document.body.classList.contains('inspecting')&&document.querySelector('.orbitHint').textContent.includes('Drag')&&window.framesDone>3,null,{timeout:120000})
console.log('live preview',await p.evaluate(()=>[framesDone,document.querySelector('.choices .active').textContent,document.documentElement.scrollWidth]))
await p.screenshot({path:'actor/slim/Live.jpg',quality:92,timeout:120000})
}finally{await b.close()}
