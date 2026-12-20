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
      advance(14)
      const a=people[11]
      console.log(a)
      g.s.yaw=2.14;g.s.zoom=1.8;advance(18)
      tap('')
      return [a.model.position.toArray(),a.action,a.actions.Idle.getClip().tracks.length,g.s.ground,document.querySelector('.panel').innerText,document.querySelector('[data-k=police]').getBoundingClientRect().width]
    }"""))
    if not os.getenv('QUICK'): photo('station')
    print(p.evaluate("""()=>{
      tap('Steal')
      advance(20)
      if(!g.s.police.arrests)throw Error('arrest')
      go(-31,100)
      tap('');tap('Call')
      const job=g.s.police.call
      window.cash=g.s.money
      Date.now=()=>job.due-1
      advance(2)
      if(people.length!==12)throw Error('early')
      Date.now=()=>job.due
      advance(4)
      return [job,people.length]
    }"""))
    p.wait_for_function('()=>{g.people.update(.1);return !!people[12]?.model}',timeout=25000)
    print(p.evaluate("""()=>{
      advance(170)
      const a=people[12]
      tap('')
      return [g.s.p.toArray(),a.model.position.toArray(),document.querySelector('.panel').innerText]
    }"""))
    print(p.evaluate("""()=>{
      tap('Report');tap('Pay');advance(10)
      if(g.s.money!==cash-100||!people[12].patrol)throw Error('fee')
      if(window.checkChase){
        const officer=people[12]
        if(g.c.police.theft(()=>{})||!officer.chasing)throw Error('witness')
        const states=new Set()
        for(let i=0;i<100&&g.s.police.call;i++){advance(1);states.add(officer.action)}
        if(!states.has('Run')||g.s.police.arrests!==2)throw Error('pursuit '+[...states])

      }else{
        const end=g.s.police.call.until;Date.now=()=>end
      }
      advance(2)
      return [g.s.money,people.length,g.s.police]
    }"""))
