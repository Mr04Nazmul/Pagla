from playwright.sync_api import sync_playwright
import math,json,base64,sys,time,pathlib,os
out=pathlib.Path(os.environ.get('OUT','proof/nature2/after'))
out.mkdir(parents=True,exist_ok=True)
plan=json.load(open('parcels.json'))['sites']
def view(kind,n,eye,t):
 s=[s for s in plan if s['kind']==kind][n]
 a=s['a']
 def coord(x,y,z):return [s['x']+x*math.cos(a)+z*math.sin(a),2+y,s['z']-x*math.sin(a)+z*math.cos(a)]
 return [coord(*eye),coord(*t)]
views=json.load(open("nature2-views.json"))
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-gpu','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=gl-egl'])
 p=b.new_page(viewport={'width':800,'height':460})
 p.on('pageerror',lambda e:print(e))
 p.on('console',lambda m:print(m.text[:300]) if m.type=='error' else None)
 p.goto(os.environ.get('BASE','http://127.0.0.1:3000/rural/')+'?village&capture&logic')
 p.wait_for_function('window.test',timeout=150000)
 print('ready',p.evaluate('performance.now()'))
 for name in sys.argv[1:] or views:
  r=p.evaluate('''([v,weather])=>{
 const {cam,select,draw,renderer,climate}=test;
 select(typeof v==="string"?v:"Free",true)
 if(Array.isArray(v)){cam.position.set(...v[0]);cam.lookAt(...v[1])}
 climate(weather)
 const gl=renderer.getContext(),t=performance.now()
 draw(t); gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
 return [performance.now()-t,renderer.info.render.calls,renderer.info.render.triangles,performance.memory.usedJSHeapSize,renderer.domElement.toDataURL('image/jpeg',.94)]
 }''',[views[name],{'sunset':'Sunset','night':'Night'}.get(name,'Daylight')])
  (out/(name+'.jpg')).write_bytes(base64.b64decode(r.pop().split(',')[1])); print(name,r)
