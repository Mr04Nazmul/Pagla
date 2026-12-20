from playwright.sync_api import sync_playwright
import sys,time
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(viewport={'width':640,'height':360},is_mobile=True,has_touch=True)
 p.on('pageerror',lambda e:print(e))
 p.on('console',lambda m:print(m.text[:180]) if m.type=='error' else None)
 p.goto('http://127.0.0.1:3000/?play&motion&drive&capture&logic')
 p.wait_for_function('window.test?.game || document.body.innerText.includes("failed")',timeout=120000)
 result=p.evaluate("""()=>{
 const {s,c,ph,man,update}=test.game
 document.querySelector("#loading")?.remove()
 const tick=()=>update(1/60,true)
 const advance=n=>{for(let i=0;i<n;i++)tick()}
 const result={radius:ph.capsule.radius(),height:2*(ph.capsule.halfHeight()+ph.capsule.radius())}
 const start=s.p.clone()
 result.jump=c.act('jump')
 const stages=new Set()
 let apex=0
 for(let i=0;i<130;i++){
   tick();apex=Math.max(apex,s.p.y-start.y)
   if(s.jumpStage)stages.add(s.jumpStage)
   if(i===30)result.second=c.act('jump')
 }
 Object.assign(result,{apex,stages:[...stages],ground:s.ground,landing:s.p.y-start.y})
 c.input.analog=true;c.input.y=.09;advance(30);result.deadzone=s.speed
 c.input.analog=false;c.input.y=1;advance(65);result.walk=s.speed
 c.input.analog=true;advance(55);result.run=s.speed;result.radiusRun=ph.capsule.radius()
 c.input.y=0;advance(80);result.stop=s.speed;result.standingRadius=ph.capsule.radius()
 const fixedY=man.bones.Pelvis.position.y;advance(120)
 result.idleY=man.bones.Pelvis.position.y;result.idleDrift=Math.abs(result.idleY-fixedY)
 result.finite=Object.values(man.bones).every(b=>b.matrixWorld.elements.every(Number.isFinite))
 // Reuse the crate as a fixed collision fixture in this ephemeral test scene.
 const obstacle=s.p.clone();obstacle.x+=1.7;obstacle.y+=.52
 c.body.setBodyType(1,true);c.body.setTranslation(obstacle,true)
 c.input.y=1;advance(90)
 result.gap=obstacle.x-s.p.x-.23-ph.capsule.radius()
 c.input.y=0;advance(45)
 const heading=s.angle
 c.input.y=-1
 let peakTurn=0
 for(let i=0;i<100;i++){
  const old=s.angle;tick()
  peakTurn=Math.max(peakTurn,Math.abs(s.angle-old)*60)
 }
 c.input.run=true;advance(50);result.fastRun=s.speed
 result.peakTurn=peakTurn
 result.reversal=Math.abs(s.angle-heading)
 return result
 }""")
 print(result)
 assert result['jump'] and not result['second'] and result['ground'] and result['finite']
 assert .8<result["idleY"]<1 and result["idleDrift"]<.02
 assert .95<result['apex']<1.12 and abs(result['landing'])<.03
 assert abs(result['height']-1.7)<.001 and abs(result['walk']-1.741)<.03
 assert abs(result['run']-4.744)<.03 and result['stop']<.02
 assert abs(result['radiusRun']-.45)<.001 and abs(result['standingRadius']-.25)<.001
 assert result['deadzone']<.01 and abs(result['fastRun']-7.059)<.04
 assert result['peakTurn']<=3.142 and abs(result['reversal']-3.14159)<.01
 assert -.005<=result['gap']<.32
 session=p.context.new_cdp_session(p)
 joy=p.locator('.joy').bounding_box()
 def touch(kind,points):
  session.send('Input.dispatchTouchEvent',dict(type=kind,touchPoints=[dict(x=x,y=y,id=i+1) for i,(x,y) in enumerate(points)]))
 stick=(joy['x']+joy['width']/2,joy['y']+joy['height']*.15)
 touch('touchStart',[stick])
 touch('touchStart',[stick,(350,170)])
 touch('touchMove',[stick,(420,170)])
 p.wait_for_timeout(150)
 print(p.evaluate('()=>{test.game.ui.read();return [test.game.c.input.y,test.game.s.yaw]}'))
 assert p.evaluate('test.game.c.input.y>.4 && Math.abs(test.game.s.yaw-Math.PI/2)>.01')
 touch('touchCancel',[])
 assert p.evaluate('()=>{test.game.ui.read();return test.game.c.input.y===0}')
