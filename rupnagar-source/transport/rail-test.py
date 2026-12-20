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
 import json
 site=next(x for x in json.load(open('parcels.json'))['sites'] if x['kind']=='home')
 result=p.evaluate("""b=>{
 const {game}=test,{s,c,ph,man}=game
 function run(n){for(let i=0;i<n;i++)game.update(1/60,true)}
 run(55)
 const jump=()=>{
 const start=s.p.clone(),stages=[],heights=[]
 if(!c.act('jump'))throw Error('jump rejected')
 for(let i=0;i<155;i++){
 run(1);if(stages.at(-1)!==s.jumpStage)stages.push(s.jumpStage)
 heights.push(s.p.y-start.y)
 }
 return [stages,Math.max(...heights),start.distanceTo(s.p),s.ground,s.p.toArray()]
 }
 const regular=jump()
 const a=b.a
 s.angle=a+Math.PI;s.yaw=-a
 s.p.set(b.x-4.5*Math.cos(a)+8.88*Math.sin(a),2.15,b.z+4.5*Math.sin(a)+8.88*Math.cos(a))
 ph.place();run(42)
 const at=s.p.toArray(),fence=jump()
 return {regular,at,fence}
 }""",site)
 print(result)
 assert .45<result['regular'][1]<.65 and result['regular'][3]
 assert result['fence'][0][0]=='vault' and result['fence'][2]>1.2 and result['fence'][3]
 b.close()
