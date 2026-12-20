from playwright.sync_api import sync_playwright
import math,json,base64,sys,time,pathlib,os
out=pathlib.Path('proof/final-nature')
out.mkdir(parents=True,exist_ok=True)
plan=json.load(open('parcels.json'))['sites']
def view(kind,n,eye,t):
 s=[s for s in plan if s['kind']==kind][n]
 a=s['a']
 def coord(x,y,z):return [s['x']+x*math.cos(a)+z*math.sin(a),2+y,s['z']-x*math.sin(a)+z*math.cos(a)]
 return [coord(*eye),coord(*t)]
views={'landing':[[219,6,82],[231,1,88]],'residential':view('home',1,(3,3.2,13),(0,1.9,0)),'bazaar':view('shop',2,(-4,2,8),(1,1.7,2)),'interior':view('home',1,(0,1.6,.11),(1,1.2,-3.5)),'farm':view('farm',2,(6,5,18),(0,0,0)),'mosque':'Mosque','school':'Secondary school','river':'River bend','grove':'Fruit orchards','sunset':'Village aerial','night':view('shop',1,(0,2,8),(1,1.6,0)),'aerial':[[0,1070,1],[0,0,0]],'street':view('home',3,(-2,2,12),(21,1.7,9))}
views.update({'orchard': [[-336,3.7,-397],[-339,4.4,-404]],'shore':[[212,3.9,75],[241,0,64]],'hills':[[-69,6,-386],[-24,11,-449]],'pond':[[-49,3.8,-126],[-17,0,-129]]})
views.update({'grass': [[-68,3.05,-383],[-68,2,-385]],'bank':[[226,3.35,74],[231,.3,61]],'water': [[-44,2.85,-125],[-36,.1,-126]]})
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-gpu','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':810,'height':486})
 p.on('pageerror',lambda e:print(e))
 p.on('console',lambda m:print(m.text[:300]) if m.type=='error' else None)
 p.goto('http://127.0.0.1:3000/?village&capture&logic')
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
