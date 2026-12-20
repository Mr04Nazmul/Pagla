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
 records=p.evaluate("""()=>{
 const {game}=test,{ph,c,s}=game
 const run=(n,y=0)=>{c.input.y=y;for(let i=0;i<n;i++)game.update(1/60,true)}
 const result=[]
 for(const [i,b] of ph.boats.fleet.entries()){
  let ok=false
  for(const side of [1,-1]){
   s.p.copy(b.point(side*1.58,0,-1.94));s.p.y=-1.01;s.swim=true;ph.place();run(40)
   if(!document.querySelector('.marine').hidden){
    const click=()=>document.querySelector('.marine button').click()
    const before=b.point(0,0,0)
    click();run(99);run(105,1)
    const d=before.distanceTo(b.body.translation())
    ok=ph.boats.mode==='pilot'&&d>.5
    click();run(210)
    result.push([i,d,ok,ph.boats.mode])
    if(ph.boats.mode!=='free')return result
    break
   }
  }
  if(!ok)result.push([i,'not verified'])
 }
 return result
 }""")
 print(records)
 b.close()
