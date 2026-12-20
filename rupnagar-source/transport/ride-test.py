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
 mount=p.evaluate("""()=>{
 const {game}=test,{s,c,ph}=game,h=ph.transport
 window.run=(n,y=0,x=0)=>{
 Object.assign(c.input,{y,x})
 let peak=0
 for(let i=0;i<n;i++){game.update(1/60,true);peak=Math.max(peak,h.ride.metrics.footError)}
 return [s.p.toArray(),h.ride.metrics,peak,h.cart.speed,h.cart.axles.map(a=>a.ground)]
 }
 const first=run(40);return [first,h.ride.toggle(),run(90),c.act('jump')]
 }""")
 print(mount)
 assert mount[1] and mount[2][1]['state']=='ride' and not mount[3],mount
 straight=p.evaluate("run(155,1)")
 print(straight)
 assert straight[3]>1 and all(straight[4]) and straight[2]<.025,straight
 if sys.argv[2]!='-':
  data=p.evaluate("""()=>{
  const {cam,game,renderer}=test,{s}=game
  cam.position.copy(s.p);cam.position.x+=1.25;cam.position.z+=3.36;cam.position.y+=1.29
  cam.lookAt(s.p.x,s.p.y+.92,s.p.z)
  const tick=game.update;game.update=()=>{};test.draw(performance.now());game.update=tick
  return renderer.domElement.toDataURL('image/jpeg',.96)
  }""")
  open(sys.argv[2],'wb').write(base64.b64decode(data.split(',')[1]))
 bend=p.evaluate('run(80,1,.35)')
 print(bend)
 assert abs(bend[0][2]-straight[0][2])>.2 and all(bend[4]),bend
 release=p.evaluate('test.game.ph.transport.ride.toggle();run(255)')
 print(release)
 assert release[1]['state']=='walk' and abs(release[3])<.16,release
 b.close()
