"""Test new thresholds with the actual Rapier capsule and region streamer."""
from playwright.sync_api import sync_playwright
import json
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-gpu','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=gl-egl'])
 p=b.new_page(viewport={'width':740,'height':400},has_touch=True,is_mobile=True)
 p.on('pageerror',lambda e: print(e))
 p.goto('http://127.0.0.1:3000/rural/?play&capture&logic')
 p.wait_for_function('window.test?.game',timeout=180000)
 print(p.evaluate("""sites=>{const {scene,cam,stream}=test,g=scene.getObjectByName("New neighbourhoods");let max=0;for(const s of sites){cam.position.set(s.x,6,s.z+10);cam.lookAt(s.x,3,s.z);stream(cam,1);for(const m of g.children){if(m.count>m.instanceMatrix.count)throw Error("buffer capacity");max=Math.max(max,m.count)}}return {sites:sites.length,max}}""",json.load(open("parcels.json"))["sites"]))
 print(p.evaluate('''sites=>{
 const {ph,s}=test.game
 const failures=[],walls=[],v=s.p.clone()
 let count=0
 for(const {x,z,a,kind,id,access} of sites){
  if(!['home','shop'].includes(kind))continue
  count++
  const X=Math.sin(a),Z=Math.cos(a),u=kind==='shop'?2:0
  const start=Math.hypot(access[1][0]-x,access[1][1]-z)
  s.p.set(x+start*X+Z*u,2.18,z+start*Z-X*u)
  ph.place()
  for(let j=0;j<(start+1)*20;j++)ph.step(v.set(-X*.05,-.024,-Z*.05),false)
  if((s.p.x-x)*X+(s.p.z-z)*Z>0||s.p.y<1.9)failures.push([id,s.p.toArray(),(s.p.x-x)*X+(s.p.z-z)*Z])
  for(let j=0;j<155;j++)ph.step(v.set(-X*.05,-.024,-Z*.05),false)
  if((s.p.x-x)*X+(s.p.z-z)*Z< -5.6)walls.push(id)
 }
 return {count,failures,walls}
 }''',json.load(open('parcels.json'))['sites']))
