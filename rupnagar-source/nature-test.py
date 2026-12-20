from playwright.sync_api import sync_playwright
import sys
url=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:3000/'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(viewport={'width':812,'height':375},is_mobile=True,has_touch=True)
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.goto(url+'?play&capture&logic')
 p.wait_for_function('window.test?.game',timeout=150000)
 p.evaluate('document.querySelector("#loading")?.remove()')
 p.locator('[data-k=settings]').tap(timeout=15000)
 for i in range(5):
  p.locator('select[name=quality]').select_option(str(i))
  assert p.evaluate('terrainQuality.current')==i
 print('All preset selections passed')
 print(p.evaluate('''()=>{
 const {cam,stream,scene}=test
 const count=()=>scene.children.filter(o=>o.name.startsWith("Meadow ")).length
 const at=(x,y,z,q)=>{cam.position.set(x,y,z);stream(cam,q);return count()}
 const trial=[at(223,4,86,0),at(-76,4,-392,2),at(0,500,0,2)]
 if(!trial[0]||!trial[1]||trial[2])throw Error('tile unload')
 return trial
 }'''))
 assert not errors,errors
 b.close()
