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
 p.on('console',lambda m: print(m.text) if m.text.startswith('audit') else None)
 result=p.evaluate("""()=>{
 const {game}=test,{s,c,ph,man}=game,h=ph.transport
 function run(n){
 for(let i=0;i<n-1;i++)c.update(1/60)
 game.update(1/60,true)
 }
 run(40)
 const result={count:{},skipped:[],failed:[],mounted:[]}
 for(const [i,a] of h.list.entries()){
  if(i%20===0)console.log('audit '+i)
  s.p.copy(a.p).add(s.p.clone().set(-.63,.05,.01).applyQuaternion(a.q))
  ph.place();run(50)
  const u=a.live
  if(!u){result.skipped.push(a.place);continue}
  const button=u.panel.querySelector('.mount')
  if(h.cart!==u.cart||!button.offsetWidth){result.failed.push([a.place,'hidden']);continue}
  button.click();run(100);for(let i=0;i<10&&h.ride.metrics.state!=="ride";i++)run(30)
  if(h.ride.metrics.state!=='ride'){result.failed.push([a.place,'mount',s.p.distanceTo(u.target())]);continue}
  button.click();run(100);for(let i=0;i<12&&s.riding;i++)run(30)
  if(s.riding)throw Error(a.place+' exit '+h.ride.metrics.state)
  result.count[a.id]=(result.count[a.id]||0)+1
  result.mounted.push(a.place)
 }
 return result
 }""")
 print(result)
 assert not result['failed'] and not result['skipped']
 assert len(result['mounted'])==157
 b.close()
