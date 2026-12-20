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
 print(p.evaluate("""sysOffset=>{
 const {game}=test,{s,c,ph,man}=game,h=ph.transport
 const run=(n,y=0,x=0)=>{Object.assign(c.input,{x,y});for(let i=0;i<n;i++)game.update(1/60,true)}
 run(45)
 const rows=[]
 for(const u of h.list.filter(a=>a.first).map(a=>a.live)){
  const spot=u.target();spot.z+=sysOffset
  s.p.copy(spot);ph.place();run(28)
  const visible=[...document.querySelectorAll('.mount')].filter(el=>el.offsetWidth)
  if(visible.length!==1||h.cart!==u.cart)throw Error('selection '+u.id+' '+visible.length)
  visible[0].click();run(400)
  if(h.ride.metrics.state!=='ride')throw Error('mount '+u.id+JSON.stringify([h.ride.metrics,s.p,u.target()]))
  run(65,1,.2);visible[0].click();run(175)
  const up=s.p.clone().set(0,1,0).applyQuaternion(man.root.quaternion)
  const head=man.bones.Head.getWorldPosition(s.p.clone()).sub(s.p)
  rows.push([u.id,h.ride.metrics.state,up.y,head.y,Math.hypot(head.x,head.z)])
  if(s.riding||up.y<.999||head.y<1.35)throw Error(JSON.stringify(rows))
 }
 const audit=[]; for(const a of h.list.filter(x=>!x.first)){s.p.copy(a.p);s.p.z+=3;ph.place();run(2);if(a.live)audit.push(a.place)}rows.push([h.list.length,audit.length,audit])
 return rows
 }""",float(sys.argv[4]) if len(sys.argv)>4 else 1.1))
 b.close()
