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
    print('ready')
    def photo(name):
        uri=p.evaluate('''()=>{test.draw(performance.now());return test.renderer.domElement.toDataURL("image/jpeg",.93)}''')
        (out/(name+'.jpg')).write_bytes(base64.b64decode(uri.split(',')[1]))
    p.wait_for_function('people[0].model||people[0].retry>0',timeout=30000)
    print('first',p.evaluate('people.filter(a=>a.model).map(a=>a.id)'))
    results=[]
    for i in range(11):
        p.evaluate('''i=>{
          const a=people[i]
          g.s.p.set(a.x-3,2.18,a.z+1)
          g.s.yaw=1.89;g.s.message=''
          g.ph.place()
          for(let j=0;j<10;j++)g.update(.05,true)
        }''',i)
        p.wait_for_function('i=>{g.people.update(.2);return !!people[i].model}',arg=i,timeout=12000)
        result=p.evaluate('''i=>{
          const a=people[i]
          if(!a.model)return {failed:a.id}
          const {s,ph}=g
          for(let j=0;j<10;j++)g.update(.05,true)
          const greeted=a.action,at=a.model.position.toArray(),message=s.message
          const foot=ph.floor(a.model.position.clone().setX(a.x-.41),.33,2)
          s.p.set(a.x-6,2.18,a.z+1);ph.place()
          const actions=new Set()
          for(let j=0;j<150;j++){g.update(.05,true);actions.add(a.action)}
          const now=a.model.position.toArray()
          return {id:a.id,greeted,at,now,message,floor:foot?.y,actions:[...actions],moved:Math.hypot(now[0]-at[0],now[2]-at[2])}
        }''',i)
        print(result)
        results.append(result)
        if i in [0,2,7] and 'failed' not in result and not os.getenv('QUICK'):
            p.evaluate('''i=>{const a=people[i],v=a.model.position;g.s.p.set(v.x-2.35,v.y+.06,v.z+1);g.s.yaw=1.99;g.s.zoom=2;g.ph.place();for(let j=0;j<12;j++)g.update(.05,true)}''',i)
            photo(result['id'])
    (out/'npc-test.json').write_text(json.dumps(results,ensure_ascii=False,indent=2))
    browser.close()
    assert all(r.get('moved',0)>.25 and 'Walk' in r['actions'] for r in results)
