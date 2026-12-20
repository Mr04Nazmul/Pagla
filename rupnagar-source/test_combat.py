"""Run against the local Vite build with python test_villagers.py."""
from playwright.sync_api import sync_playwright
import os,base64,json,pathlib
out=pathlib.Path(os.getenv("OUTPUT","/dev/shm"))
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
    p=browser.new_page(viewport={'width':832,'height':468},has_touch=True,is_mobile=True)
    p.on('pageerror',lambda e:print('ERROR',e))
    p.on('console',lambda m:print(m.text[:280]) if m.type=='error' or 'Villager' in m.text or 'PropertyBinding' in m.text else None)
    p.goto(os.getenv('BASE','http://localhost:3000/')+'?play&motion&drive&transport=roadster&villageSave&capture&logic')
    p.wait_for_function('window.test?.game',timeout=120000)
    p.evaluate('''()=>{window.g=test.game;window.people=g.people.residents;g.update(.05,true)}''')
    p.evaluate('flag=>{window.checkChase=flag}',bool(os.getenv('CHASE')))
    print('ready')
    def photo(name):
        uri=p.evaluate('''()=>{test.draw(performance.now());return test.renderer.domElement.toDataURL("image/jpeg",.93)}''')
        (out/(name+'.jpg')).write_bytes(base64.b64decode(uri.split(',')[1]))
    p.wait_for_function('people[0].model||people[0].retry>0',timeout=30000)
    print('first',p.evaluate('people.filter(a=>a.model).map(a=>a.id)'))
    p.evaluate("""()=>{
      window.advance=n=>{while(n--)g.update(.05,true)}
      window.tap=k=>document.querySelector('[data-k=police'+k+']').click()
      window.go=(x,z)=>{g.s.p.set(x,2.18,z);g.ph.place();advance(12)}
      go(-21,103)
    }""")
    p.wait_for_function('()=>{g.people.update(.1);return !!people[11].model}',timeout=30000)
    print(p.evaluate("""()=>{
      const s=g.s,a=people[11]
      go(-19,104.16)
      s.angle=0;advance(8)
      const p=a.model.position.clone()
      s.p.copy(p);s.p.z-=.82;g.ph.place();advance(3)
      document.querySelector('[data-k=punch]').click()
      advance(5)
      if(!a.fall)throw Error('miss '+JSON.stringify([s.p,s.angle,s.stamina,a.model.position,g.man.bones.HandR.getWorldPosition(s.p.clone())]))
      if(!a.chasing)throw Error('no response')
      advance(80)
      if(!s.police.arrests)throw Error('no arrest')
      go(-31,100)
      s.knockdown=s.p.clone().set(1,0,0)
      advance(20)
      if(!s.downed)throw Error('player not down')
      const drop=s.p.y-g.man.root.position.y
      advance(50)
      if(s.downed||!s.ground||!Number.isFinite(drop)||drop<.2)throw Error('recovery '+JSON.stringify([s.downed,s.ground,drop,s.p]))
      return {drop,arrests:s.police.arrests}
    }"""))
