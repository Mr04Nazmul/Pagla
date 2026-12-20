"""Live mobile viewport run. No synthetic game clock or manual draw calls."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import base64,json
out=Path("proof/final-nature")
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--enable-gpu','--no-sandbox','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-precise-memory-info'])
 p=b.new_page(viewport={'width':640,'height':360},has_touch=True,is_mobile=True)
 p.on('pageerror',lambda e:print(e.stack))
 p.on('console',lambda m:print(m.text[:180]) if m.type=='error' else None)
 p.add_init_script("""localStorage['amar.motion.1']=JSON.stringify({pos:[224,2.17,88],angle:1.57,yaw:1.57,pitch:.236})""")
 p.goto('http://127.0.0.1:3000/?play&eco')
 p.wait_for_function('window.framesDone>=1',timeout=240000)
 print('load',p.evaluate('performance.now()'))
 p.keyboard.down('w')
 r=p.evaluate("""async()=>{
 const canvas=[...document.querySelectorAll('canvas')].find(c=>c.getContext('webgl2'))
 const gl=canvas.getContext('webgl2')
 const gpu=gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
 const frames=window.framesDone,start=performance.now(),chunks=[]
 const stream=canvas.captureStream(24),rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8'})
 rec.ondataavailable=e=>chunks.push(e.data)
 const done=new Promise(resolve=>rec.onstop=resolve)
 rec.start()
 await new Promise(resolve=>setTimeout(resolve,20000))
 const elapsed=performance.now()-start,n=window.framesDone-frames
 rec.stop();await done
 const reader=new FileReader()
 const encoded=new Promise(resolve=>reader.onload=()=>resolve(reader.result))
 reader.readAsDataURL(new Blob(chunks))
 return {gpu,elapsed,frames:n,fps:n*1000/elapsed,heap:performance.memory.usedJSHeapSize,video:await encoded}
 }""")
 (out/'walk.webm').write_bytes(base64.b64decode(r.pop('video').split(',')[1]))
 print(json.dumps(r))
 p.screenshot(path=str(out/'najmul.jpg'),timeout=180000,quality=94)
 p.keyboard.up('w')
 b.close()
