"""Unstepped canvas capture of the actual game. Chromium touch emulation."""
from playwright.sync_api import sync_playwright
import base64,sys,json
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-gpu','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=gl-egl','--enable-precise-memory-info'])
 p=b.new_page(viewport={'width':720,'height':405},is_mobile=True,has_touch=True)
 p.on('pageerror',lambda e:print(e.stack))
 p.goto(sys.argv[1]+'?play&eco&transport=handcart')
 p.wait_for_function('window.framesDone>=1',timeout=200000)
 print('First frame',p.evaluate('performance.now()'))
 btn=p.locator('.cart-panel button')
 btn.wait_for(state='visible',timeout=60000)
 print(btn.inner_text())
 p.evaluate("""()=>{
 const c=[...document.querySelectorAll('canvas')].find(c=>c.getContext('webgl2'))
 const gl=c.getContext('webgl2')
 window.result={gpu:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),start:performance.now(),initial:framesDone}
 window.parts=[];window.rec=new MediaRecorder(c.captureStream(24),{mimeType:'video/webm;codecs=vp8'})
 rec.ondataavailable=e=>parts.push(e.data)
 rec.start()
 }""")
 btn.tap(timeout=60000)
 p.wait_for_function("document.body.classList.contains('cart-active')",timeout=60000)
 joy=p.locator('.joy').bounding_box()
 touch=p.context.new_cdp_session(p)
 def finger(i,x,y):return dict(id=i,x=x,y=y)
 a=finger(1,joy['x']+joy['width']*.5,joy['y']+.1*joy['height'])
 def send(event,points):touch.send('Input.dispatchTouchEvent',dict(type=event,touchPoints=points))
 send('touchStart',[a]);p.wait_for_timeout(12000)
 send('touchStart',[a,finger(2,370,150)])
 send('touchMove',[a,finger(2,475,145)])
 p.wait_for_timeout(9000)
 p.screenshot(path=sys.argv[2]+'.jpg',quality=92,timeout=100000)
 send('touchCancel',[]);p.wait_for_timeout(5000)
 print('Controls',p.locator('.cart-panel').inner_text())
 btn.tap(timeout=60000)
 p.wait_for_function("!document.body.classList.contains('cart-active')",timeout=75000)
 r=p.evaluate("""async()=>{
 const end=performance.now(),n=framesDone-result.initial
 const done=new Promise(r=>rec.onstop=r);rec.stop();await done
 const file=new FileReader(),data=new Promise(r=>file.onload=()=>r(file.result))
 file.readAsDataURL(new Blob(parts))
 return {...result,seconds:(end-result.start)/1000,frames:n,heap:performance.memory.usedJSHeapSize,video:await data}
 }""")
 open(sys.argv[2]+'.webm','wb').write(base64.b64decode(r.pop('video').split(',')[1]))
 print(json.dumps(r))
 b.close()
