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
 report=p.evaluate("""()=>{
 const {game}=test,{s,c,ph}=game
 const run=(n,y=0)=>{Object.assign(c.input,{x:0,y});for(let i=0;i<n;i++)game.update(1/60,true);return [s.p.toArray(),s.swim,s.ground,s.depth]}
 const report=[]
 run(45)
 ph.boats.toggle();report.push(run(102));ph.boats.toggle();report.push(run(175))
 for(const [x,z] of [[230,76],[-43,-126]]){
 s.p.set(x,2.15,z);s.yaw=s.angle=Math.PI/2;ph.place();run(70)
 let trace=[]
 for(let k=0;k<9;k++)trace.push(run(60,1))
 s.yaw=-Math.PI/2
 for(let k=0;k<13;k++)trace.push(run(60,1))
 report.push(trace)
 }
 return report
 }""")
 print(report)
 assert report[1][2] and not report[1][1]
 for trace in report[2:]:
  assert any(row[1] for row in trace)
  assert trace[-1][2] and not trace[-1][1]
 b.close()
