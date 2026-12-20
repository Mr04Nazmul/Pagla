import {chromium} from 'playwright'
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
const p=await b.newPage({viewport:{width:960,height:540},hasTouch:true,isMobile:true})
p.on('pageerror',console.error);p.on('console',m=>{if(m.type()==='error')console.error(m.text())})
await p.goto((process.env.URL||'http://localhost:3241/')+'?play&capture&logic')
await p.waitForFunction(()=>window.test?.game,null,{timeout:120000})
await p.locator('[data-k=bag]').tap();await p.locator('[data-k=equip-rice]').tap()
await p.locator('[data-k=camera]').tap()
const stick=await p.locator('.joy').boundingBox()
const client=await p.context().newCDPSession(p)
const touch=(type,points)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:points})
let points=[{x:stick.x+stick.width*.5,y:stick.y+stick.height*.5,id:0},{x:450,y:210,id:1}]
await touch('touchStart',points);points[0].y-=42;points[1].x+=45;await touch('touchMove',points)
console.log('controls',await p.evaluate(()=>{let {ui,c,s}=test.game;ui.read();return [s.first,s.bag.rice,s.slots[s.slot],c.input.y,s.yaw]}))
await touch('touchEnd',[])
const report=await p.evaluate(()=>{
 let {s,c,ph,man,ui,update}=test.game,d=c.input,out={}
 const run=(sec)=>{for(let i=0;i<Math.round(sec*60);i++)c.update(1/60)}
 const at=(x,y,z)=>{s.p.set(x,y,z);ph.place();run(.65)}
 const pos=()=>s.p.toArray().map(n=>+n.toFixed(3))
 const act=(n,t=3)=>{let ok=c.act(n);run(t);return ok}
 ui.read();s.first=false;s.yaw=Math.PI/2;run(1);out.spawn=[pos(),s.ground,d.y]
 d.y=1;run(1);out.walk=pos();d.run=true;run(1);out.run=[pos(),s.stamina];d.run=false
 d.y=-1;run(1);out.back=pos();d.y=0;d.x=1;run(.75);out.side=pos();d.x=0;run(.6)
 c.act('jump');run(.38);out.jump=[pos(),s.ground,c.act('jump')];run(.75);out.land=[pos(),s.ground]
 act('crouch',.4);out.crouch=s.short;act('crouch',.4)
 act('ground');out.sit=[s.seat,c.act('jump')];act('lie');out.sleep=s.sleep;act('wake');act('stand')
 act('rice');act('water');out.needs=[s.hunger,s.thirst,s.bag.rice,s.bag.water]
 c.act('tea');c.act('cancel');out.cancel=s.bag.tea
 at(-29.8,2.2,99);out.clean=[act("sweep",3.2),s.swept,c.act("sweep")]
 at(-27.1,2.3,103.43);out.plot=[pos(),c.nearby().map(n=>n.id),c.act('harvest'),...c.plantIDs.map(n=>act(n)),s.bag.crop,s.plot]
 at(-24,2.2,95.5);out.sell=[act('sell'),s.money]
 at(-30,2.35,100.53);out.box=[act('pickup'),s.carry,act('drop')]
 at(-32,5.9,100);run(.8);out.fall=[s.injury,pos()];run(2)
 const home=test.homes[0],P=s.p.constructor
 const room=(x,z)=>new P(x,0,z).applyAxisAngle(new P(0,1,0),home.rotation*Math.PI/180).add(new P(home.x,2.42,home.z))
 s.yaw=-home.rotation*Math.PI/180
 at(...room(0,3.82).toArray());out.door=[pos(),c.nearby().map(n=>n.id),act('door')];d.y=1;run(1);out.blocked=pos();d.y=0;run(.3);out.open=act('door');d.y=1;run(2);out.entered=pos();d.y=0;run(.45)
 at(...room(-.36,-1).toArray());out.bed=[pos(),act('bed'),s.seat,act('lie'),s.sleep,act('wake'),act('stand')]
 at(...room(1.5,4.38).toArray());out.chair=[act('chair'),s.seat,act('stand')]
 at(-2,-1,-126);run(1);out.swim=[s.swim,pos()]
 at(-32,2.16,100)
 for(let n of ['talk','laugh','wave','cry','yawn','sad','angry','nod','shake','surprise']){let ok=c.act(n);run(.8);update(.12,true);out[n]=[ok,s.action?.id,s.voice];run(3)}
 for(let j=0;j<10;j++)update(.1,true)
 const origin=s.p.clone()
 out.feet=['FootL','FootR','HandL','HandR','Head'].map(k=>man.bones[k].getWorldPosition(new P()).sub(origin).toArray())
 c.save();out.saved=JSON.parse(localStorage['amar.player.1']).pos
 return out
})
console.log(JSON.stringify(report))
await p.reload();await p.waitForFunction(()=>window.test?.game,null,{timeout:120000})
console.log('restored',await p.evaluate(()=>[test.game.s.p.toArray(),test.game.s.money,test.game.s.bag.rice]))
}finally{await b.close()}
