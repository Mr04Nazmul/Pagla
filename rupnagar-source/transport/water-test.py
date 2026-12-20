"""Run from player-source. Offline physics sampling, no FPS claims."""
from playwright.sync_api import sync_playwright
import base64,sys
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-gpu','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=gl-egl'])
 p=b.new_page(viewport={'width':880,'height':495},is_mobile=True,has_touch=True)
 p.on('pageerror',lambda e:print(e.stack))
 p.on('console',lambda m:print(m.text[:200]) if m.type=='error' else None)
 p.goto(sys.argv[1]+'?transport='+sys.argv[3]+'&ghat&play&eco&capture&logic')
 p.wait_for_function('window.test?.game',timeout=160000)
 print('ready')
 p.set_viewport_size(dict(width=390,height=780))
 assert p.locator('#rotate-hint').is_visible()
 p.set_viewport_size(dict(width=880,height=495))
 assert not p.locator('#rotate-hint').is_visible()
 print(p.evaluate("""()=>{
 const {game}=test,{ph,s,man,c}=game,b=ph.boats.fleet[0].body
 window.r=(n,y=0,x=0)=>{
 Object.assign(c.input,{x,y})
 for(let i=0;i<n;i++)game.update(1/60,true)
 return [ph.boats.mode,s.p.toArray(),s.ground,s.swim,s.depth,man.bones.Head.getWorldPosition(s.p.clone()).y,b.translation(),b.linvel(),b.rotation(),document.querySelector('.marine').hidden]
 }
 window.board=()=>ph.boats.toggle()
 return r(65)
 }"""))
 def snap(name):
  if sys.argv[2]=='-':return
  data=p.evaluate("""()=>{const {game,cam,renderer}=test,old=game.update
  game.update=()=>{};test.draw(performance.now());game.update=old
  return renderer.domElement.toDataURL('image/jpeg',.95)}""")
  open(sys.argv[2]+name+'.jpg','wb').write(base64.b64decode(data.split(',')[1]))
 board=p.evaluate('board();r(100)');print(board);assert board[0]=='pilot'
 row=p.evaluate('r(140,1,.26)');print(row);assert row[7]['z'] < -1 and abs(row[8]['y'])>.1
 snap('boat')
 exit_state=p.evaluate('board();r(240)');print(exit_state);assert exit_state[3] and exit_state[0]=='free'
 swim=p.evaluate('r(95,1)');print(swim);assert swim[3] and swim[5]>0
 snap('swim')
 print(p.evaluate('r(120)'))
 b.close()
