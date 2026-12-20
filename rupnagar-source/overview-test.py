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
 p.evaluate("""()=>{document.querySelector('#loading')?.remove();window.step=()=>{test.game.update(1/60,true);return test.cam.position.toArray()};for(let i=0;i<35;i++)step()}""")
 start=p.evaluate('test.game.s.p.toArray()')
 print(start,p.locator('#openAtlas').bounding_box())
 p.tap('#openAtlas',timeout=5000)
 a=p.evaluate('step()')
 print(a)
 p.mouse.move(400,220)
 p.mouse.down()
 p.mouse.move(560,245)
 p.mouse.up()
 c=p.evaluate('step()')
 assert a!=c
 p.tap('#nearer')
 assert c!=p.evaluate('step()')
 p.tap('#findPlayer')
 assert p.evaluate('step()[1]')<100
 p.tap('#fitVillage')
 assert a==p.evaluate('step()')
 p.tap('#spinVillage')
 assert a!=p.evaluate('step()')
 assert start==p.evaluate('test.game.s.p.toArray()')
 if sys.argv[2]!='-':
  p.evaluate('test.draw(performance.now())')
  p.screenshot(path=sys.argv[2],timeout=150000)
 p.tap('#resumeVillage')
 assert p.is_visible('#openAtlas')
 p.keyboard.press('m')
 assert p.is_visible('#atlas')
 p.keyboard.press('Escape')
 print('resumed',p.evaluate('step()'))
 import math
 delta=math.dist(start,p.evaluate('test.game.s.p.toArray()'))
 print('after first physics tick, displacement in metres',delta)
 assert delta<0.001
