import {chromium} from 'playwright'
let b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
let p=await b.newPage({viewport:{width:520,height:740}})
p.on('pageerror',console.log);p.on('console',m=>console.log(m.text().slice(0,240)))
await p.goto('http://localhost:5178/studio.html')
await p.waitForFunction(()=>window.ready)
for(let [k,a] of Object.entries({front:[.85,3.45,0],face:[1.556,.61,.12,0,.06],side:[.85,3.45,1.57],back:[.85,3.45,3.14],shoe:[.074,.68,.36,.17,.1,.29],hand:[.81,.63,.9,.24,.04]})){
await p.evaluate(a=>go(...a),a)
await p.screenshot({path:'/tmp/'+k+'.jpg',quality:94})}
}finally{await b.close()}
