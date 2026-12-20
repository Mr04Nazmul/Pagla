"""Run from player-source. Offline physics sampling, no FPS claims."""
from playwright.sync_api import sync_playwright
import base64,sys
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-gpu','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=gl-egl'])
 p=b.new_page(viewport={'width':880,'height':495},is_mobile=True,has_touch=True)
 p.on('pageerror',lambda e:print(e.stack))
 p.on('console',lambda m:print(m.text[:200]) if m.type=='error' else None)
 p.goto(sys.argv[1]+'?transport='+sys.argv[3]+'&play&eco&capture&logic')
 p.wait_for_function('window.test?.game',timeout=160000)
 print('ready')
 print(p.evaluate("""()=>{
 const {game}=test,{s,c,ph,man}=game,h=ph.transport
 window.run=(n,y=0,x=0)=>{
 Object.assign(c.input,{y,x})
 let peak=0
 for(let i=0;i<n;i++){game.update(1/60,true);if(h.grip===1)peak=Math.max(peak,h.error)}
 return [s.p.toArray(),s.ground,h.grip,h.error,peak,h.cart.body.translation(),h.cart.speed,h.cart.axles.map(a=>a.ground),s.pushing]
 }
 const first=run(24);h.toggle();return [first,run(60),c.act('jump')]
 }"""))
 print(p.evaluate('run(140,1)'))
 print(p.evaluate("""()=>{
 const {cam,game,scene,renderer}=test,{s}=game
 cam.position.copy(s.p);cam.position.x+=1.5;cam.position.z+=4;cam.position.y+=1.38
 cam.lookAt(s.p.x+.88,s.p.y+.92,s.p.z)
 const tick=game.update;game.update=()=>{};test.draw(performance.now());game.update=tick
 return renderer.info.render.triangles
 }"""))
 data=p.evaluate("test.renderer.domElement.toDataURL('image/jpeg',.96)")
 open(sys.argv[2],'wb').write(base64.b64decode(data.split(',')[1]))
 print(p.evaluate('run(100,1,.32)'))
 print(p.evaluate('test.game.ph.transport.toggle();run(180)'))
 b.close()
