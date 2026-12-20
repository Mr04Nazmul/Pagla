import {second,asset} from '../cast.js'
import plan from '../parcels.json'
import {review} from './capture'
import {createElement,Heart,Zap,Coins,Sprout,Settings,Backpack,BookOpen,Map as Atlas,Users,Store,ChevronsUp,ArrowUpFromDot,PersonStanding,Armchair,Hand,MessagesSquare,Eye,Camera,ChevronLeft,ChevronRight,ChevronUp,Target,Pickaxe,Wheat,GlassWater,CupSoda,Fish,Smartphone,Apple,Utensils,Brush,ShoppingBag,Plus,Minus,X,Footprints} from 'lucide'
import layout from '../layout.json'
import {label,items} from './controller'
import './hud.css'
const icons={hoe:Pickaxe,seed:Sprout,can:CupSoda,rice:Utensils,water:GlassWater,fish:Fish,rod:Fish,book:BookOpen,phone:Smartphone,fruit:Apple,tea:CupSoda,crop:Wheat,broom:Brush}
const icon=(i,size=26)=>createElement(i,{width:size,height:size,'stroke-width':2}).outerHTML
const actions={ground:'মাটিতে বসুন',bed:'বিছানায় বসুন',chair:'টুলে বসুন',bench:'বেঞ্চে বসুন',stand:'উঠুন',lie:'শুয়ে ঘুমান',wake:'জাগুন',wash:'হাত ধোয়া',pickup:'বাক্স তুলুন',drop:'বাক্স নামান',hoe:'মাটি খুঁড়ুন',sow:'বীজ বুনুন',waterCrop:'পানি দিন',harvest:'ফসল তুলুন',sell:'ফসল বিক্রি +৳৬০',buy:'চাল, পানি ও বীজ ৳২৫',fish:'মাছ ধরুন',rice:'ভাত খান',fruit:'ফল খান',tea:'চা পান',water:'পানি পান',sweep:'ঝাড়ু দিন',phone:'ফোন',read:'বই পড়ুন',wave:'সালাম',nod:'হ্যাঁ',shake:'না',laugh:'হাসি',happy:'খুশি',sad:'মন খারাপ',angry:'রাগ',fear:'ভয়',surprise:'অবাক',tired:'ক্লান্ত',pain:'ব্যথা',cry:'কান্না',yawn:'হাই',talk:'অডিও পরীক্ষা',cancel:'বাতিল',door:'দরজা'}
const {min,max,cos,sin,PI}=Math
const btn=(k,i,t='',size=28)=>'<button data-k="'+k+'" aria-label="'+k+'">'+(i?icon(i,size):'')+t+'</button>'
const tasks=['মাটি খুঁড়ুন','বীজ বুনুন','পানি দিন','ফসল তুলুন']
function map(canvas,s,large,patch){
 const ctx=canvas.getContext('2d'),width=canvas.width,r=width/2,scale=large?width/1050:width/144*s.mapScale
 ctx.fillStyle='#748343';ctx.fillRect(0,0,width,width)
 const x=large?0:s.p.x,z=large?0:s.p.z
 ctx.save();ctx.translate(r,r);ctx.scale(scale,scale);ctx.translate(-x,-z)
 for(let [a,b,c,d] of [...layout.fields,...layout.orchards]){ctx.fillStyle='#a7a348';ctx.fillRect(a,b,c-a,d-b)}
 ctx.fillStyle='#50899c';for(let [a,b,c,d] of layout.ponds){ctx.beginPath();ctx.ellipse(a,b,c,d,0,0,7);ctx.fill()}
 for(let road of layout.roads){ctx.strokeStyle='#d6bd88';ctx.lineWidth=max(road.width,2/scale);ctx.beginPath();for(let a of road.points)ctx.lineTo(...a);ctx.stroke()}
 for(let b of [...layout.buildings,...plan.sites]){ctx.fillStyle=(b.type||b.kind)==='home'?'#764533':'#9e4c28';ctx.fillRect(b.x-4,b.z-3,8,6)}
 ctx.restore();ctx.textAlign='center';ctx.textBaseline='middle'
 for(let [j,[n,a,b]] of [...layout.zones,['Farm',patch.x,patch.z]].entries()){
   ctx.font='bold '+(large?19:27)+'px sans-serif';ctx.fillStyle='#fff6df'
   ctx.fillText(large?String(j+1):['🏠','🏪','🕌','🏫','🏫','✚','🏛','🌉','🌳','🌾','🌱'][j],r+(a-x)*scale,r+(b-z)*scale)
 }
 ctx.translate(r+(s.p.x-x)*scale,r+(s.p.z-z)*scale);ctx.rotate(s.yaw);ctx.beginPath();ctx.moveTo(0,-19);ctx.lineTo(15,16);ctx.lineTo(0,9);ctx.lineTo(-15,16);ctx.closePath();ctx.strokeStyle='#43341d';ctx.lineWidth=3;ctx.stroke();ctx.fillStyle='#ffda30';ctx.fill();ctx.resetTransform()
}
export function hud(s,c,canvas){
 document.body.classList.add('playing')
 const root=document.createElement('div');root.id='game';document.body.append(root)
 root.innerHTML=`<div class="status glass"><div class="avatar"></div><b>AMAR GRAM</b><small>আমার গ্রাম</small><strong>Lv. ${s.level}</strong><div>${icon(Heart,19)}<span><i></i><em></em></span></div><div>${icon(Zap,19)}<span><i></i><em></em></span></div></div>
 <div class="heading glass"><div></div></div>
 <div class="coins">${btn('balance',Coins,'<b></b>')}${btn('resources',Sprout,'<b></b>')}${btn('police',Smartphone,'পুলিশ',18)}${btn('settings',Settings)}</div>
 <div class="mini"><canvas width="300" height="300"></canvas>${btn('in',Plus)}${btn('out',Minus)}</div>
 <div class="tasks"><button data-k="tasks" class="glass">${icon(Target)}<b>বর্তমান কাজ</b><span></span>${icon(ChevronUp,19)}</button><div class="glass"></div></div>
 <div class="rail">${[['bag',Backpack,'ব্যাগ'],['quest',BookOpen,'কোয়েস্ট'],['map',Atlas,'ম্যাপ'],['character',Users,'চরিত্র'],['shop',Store,'দোকান']].map(([a,b,d])=>btn(a,b,'<small>'+d+'</small>',30)).join('')}</div>
 <div class="joy"><span>▲</span><span>▸</span><span>▼</span><span>◂</span><i></i></div>
 <div class="controls">${btn('run',Footprints,'',54)}${btn('jump',ArrowUpFromDot)}${btn('punch',null,'ঘুষি')}${btn('crouch',PersonStanding)}${btn('sit',Armchair)}${btn('interact',Hand)}${btn('talk',MessagesSquare)}${btn('look',Eye)}${btn('camera',Camera,'<small></small>',26)}</div>
 <div class="bar glass">${btn('prev',ChevronLeft)}${Array.from({length:5},(_,i)=>btn('slot'+i,null)).join('')}${btn('next',ChevronRight)}</div>
 <div class="stats glass"></div><div class="feedback"></div><div class="panel glass" hidden></div>`
 const $=q=>root.querySelector(q),panel=$('.panel'),joy=$('.joy'),keys={},pointers=new Map(),input=c.input
 if(second)root.querySelector('.avatar').style.backgroundImage="url('./henley-face.jpg')"
 if(review){root.querySelectorAll('.tasks,.rail button:not([data-k=shop],[data-k=bag],[data-k=map]),.bar,.controls button:not([data-k=run],[data-k=punch],[data-k=jump],[data-k=camera],[data-k=look]),.coins button:not([data-k=settings],[data-k=police],[data-k=balance])').forEach(el=>el.style.display='none')}
 let jid=null,jx=0,jy=0,run=false,look=false,scale=1,stamp=0,summary='',previous,renderT=-1
 function config(){
  const portrait=innerWidth<innerHeight
  scale=min(innerWidth/(portrait?610:1280),innerHeight/(portrait?1000:720))
  root.classList.toggle('portrait',portrait)
  root.classList.toggle('lefty',s.left)
  Object.assign(root.style,{width:innerWidth/scale+'px',height:innerHeight/scale+'px',transform:'scale('+scale+')'})
  root.style.setProperty('--sz',s.size);root.style.setProperty('--alpha',s.opacity)
 }
 config();addEventListener('resize',config)
 function reset(){jx=jy=0;jid=null;run=false;look=false;pointers.clear();joy.lastElementChild.style.transform='';for(let k in keys)delete keys[k]}
 function move(e){
  const r=joy.getBoundingClientRect(),dx=(e.clientX-r.left)/r.width*2-1,dy=1-(e.clientY-r.top)/r.height*2,d=max(1,Math.hypot(dx,dy))
  jx=dx/d;jy=dy/d;joy.lastElementChild.style.transform='translate('+jx*82+'%,'+(-jy*82)+'%)'
 }
 joy.onpointerdown=e=>{if(jid!==null)return;jid=e.pointerId;joy.setPointerCapture(jid);move(e)}
 joy.onpointermove=e=>{if(jid===e.pointerId)move(e)}
 joy.onpointercancel=joy.onlostpointercapture=joy.onpointerup=e=>{if(jid===e.pointerId){jid=null;jx=jy=0;joy.lastElementChild.style.transform=''}}
 for(let id of ['run','look']){
  let b=$('[data-k='+id+']')
  b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);if(id==='run')run=true;else look=true}
  b.onpointerup=b.onlostpointercapture=b.onpointercancel=()=>{if(id==='run')run=false;else look=false}
 }
 canvas.onpointerdown=e=>{if(!panel.hidden){panel.hidden=true;return}canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY])}
 canvas.onpointermove=e=>{
  let a=pointers.get(e.pointerId);if(!a)return
  let b=[...pointers.values()].find(t=>t!==a)
  const x=e.clientX,y=e.clientY
  if(b)s.zoom=Tclamp(s.zoom+(Math.hypot(a[0]-b[0],a[1]-b[1])-Math.hypot(x-b[0],y-b[1]))*.012,1.62,6)
  else {s.yaw+=(x-a[0])*.0055*s.sensitivity;s.pitch=Tclamp(s.pitch+(y-a[1])*.004*s.sensitivity,-.54,1.11)}
  a[0]=x;a[1]=y
 }
 canvas.onpointerup=canvas.onpointercancel=e=>pointers.delete(e.pointerId)
 canvas.onwheel=e=>s.zoom=Tclamp(s.zoom+e.deltaY*.002,1.62,6)
 function list(ids){return ids.map(id=>btn('do-'+id,null,actions[id])).join('')}
 function show(name,text){
  reset();panel.hidden=false
  panel.innerHTML='<div class="panelhead"><b>'+name+'</b>'+btn('close',X)+'</div>'+text
 }
 function interact(){
  if(s.action)return c.act('cancel')
  if(s.carry)return c.act('drop')
  const t=c.nearby()[0]
  if(!t)return c.tell('কাছে কোনো বস্তু নেই')
  if(t.id==='shop')return click('shop')
  c.act(({plot:c.plantIDs[s.plot],pump:'wash',box:'pickup',shore:'fish'})[t.id]||t.id)
 }
 c.openShop=k=>c.life.menu(k,show)
 c.policePanel=()=>{if(panel.hidden)click('police')}
 function click(k){
  if(k==='punch'&&panel.hidden)return c.combat?.punch()
  if(k.startsWith('police'))return c.police.menu(k,show)
  if(k.startsWith('life:'))return c.openShop(k.slice(5))
  if(k==='shop'||k==='balance'||k==='interact'&&c.life.near())return c.openShop('list')
  if(review&&k==='bag')return c.openShop('pack')
  if(review&&!['camera','settings','save','left','exit','close','in','out','jump','map'].includes(k))return
  const item=s.slots[s.slot],near=c.nearby()
  if(k.startsWith('do-')){panel.hidden=true;c.act(k.slice(3));return}
  if(k.startsWith('equip-')){s.slots[s.slot]=k.slice(6);panel.hidden=true;return}
  if(k.startsWith('slot')){let n=+k.slice(4);if(n===s.slot)click('use');else s.slot=n;return}
  switch(k){
   case 'camera':s.first=!s.first;break
   case 'close':panel.hidden=true;break
   case 'in':case 'out':s.mapScale=Tclamp(s.mapScale*(k==='in'?1.5:1/1.5),.25,6);break
   case 'jump':case 'crouch':c.act(k);break
   case 'prev':case 'next':s.slot=(s.slot+(k==='next'?1:4))%5;break
   case 'interact':interact();break
   case 'use':{
    const id=({seed:'sow',can:'waterCrop',rod:'fish',book:'read',broom:'sweep',hoe:s.plot===3?'harvest':'hoe'})[item]||item
    if(['crop','fish'].includes(item))click('bag');else c.act(id)
    break
   }
   case 'sit':show('বিশ্রাম',list(s.sleep?['wake']:s.seat?['stand',...(['bed','ground'].includes(s.seat)?['lie']:[])]:['ground',...near.filter(t=>['chair','bed','bench'].includes(t.id)).map(t=>t.id)]));break
   case 'talk':show('কথা ও অভিব্যক্তি',list(['wave','nod','shake','laugh','happy','sad','cry','fear','angry','surprise','tired','pain','yawn'])+'<p>Audio test · synthetic tones or select your own recording</p><input aria-label="Audio" type="file" accept="audio/*">'+list(['talk']));$('input').onchange=e=>{if(e.target.files[0])c.a.input(e.target.files[0])};break
   case 'tasks':$('.tasks div').hidden=!$('.tasks div').hidden;break
   case 'map':show('আমার গ্রাম','<canvas width="600" height="600"></canvas><p>'+[...layout.zones,['Test plot']].map(([n],i)=>(i+1)+' '+n).join(' · ')+'</p>');map($('.panel canvas'),s,true,c.patch);break
   case 'character':show('চরিত্র · একজন',Object.keys({health:1,energy:1,stamina:1,hunger:1,thirst:1,hygiene:1,fatigue:1,mood:1,injury:1}).map(n=>'<label>'+n+' <meter max="100" value="'+s[n]+'"></meter> '+Math.round(s[n])+'</label>').join(''));break
   case 'resources':case 'bag':show('ব্যাগ · Slot '+(s.slot+1),items.map(n=>btn('equip-'+n,icons[n],label[n]+' × '+s.bag[n],18)).join('')+'<p>Select an item to equip it. Tap the highlighted slot to use.</p>');break
   case 'quest':show('কাজ · Preview','<p>বাজারের পাশে 🌱 চিহ্নিত জমিতে যান। হাত বোতামে মাটি খুঁড়ুন, বীজ বুনুন, পানি দিন ও ফসল তুলুন।</p><p>Next · '+tasks[s.plot]+'<br>Work steps · '+s.done+'</p><p>Story quests unavailable</p>');break
   case 'settings':show('Settings','<label>Graphics <select name="quality">'+window.terrainQuality.quality.map((n,i)=>'<option value="'+i+'" '+(window.terrainQuality.current===i?'selected':'')+'>'+n+'</option>').join('')+'</select></label>'+[['sensitivity',.3,2.4],['size',.73,1.15],['opacity',.45,1],['volume',0,1]].map(([n,l,h])=>'<label>'+n+'<input type="range" name="'+n+'" value="'+s[n]+'" min="'+l+'" max="'+h+'" step=".01"></label>').join('')+btn('left',null,s.left?'Right handed':'Left handed')+btn('save',null,'Save')+btn('exit',null,'Exit to viewer'));panel.oninput=e=>{if(e.target.name==='quality')window.terrainQuality.set(+e.target.value);if(e.target.type==='range'){s[e.target.name]=+e.target.value;config()}};break
   case 'left':s.left=!s.left;config();click('settings');break
   case 'save':c.save();panel.hidden=true;c.tell('Saved');break
   case 'exit':c.save();location.assign('./');break
  }
 }
 root.onclick=e=>{const k=e.target.closest('button')?.dataset.k;if(k)click(k)}
 window.onkeydown=e=>{
  keys[e.code]=true
  if(e.repeat)return
  const k=({KeyH:'punch',KeyE:'interact',KeyC:'crouch',KeyV:'camera',KeyB:'bag',KeyM:'map',KeyT:'talk',KeyF:'sit',Space:'jump',Escape:'close',KeyQ:'use'})[e.code]
  if(k)click(k);if(/^Digit[1-5]$/.test(e.code))s.slot=+e.code.at(-1)-1
 }
 window.onkeyup=e=>keys[e.code]=false
 window.addEventListener('blur',reset)
 matchMedia('(orientation: portrait)').addEventListener('change',reset)
 window.addEventListener('pointerdown',c.a.resume)
 window.addEventListener('keydown',c.a.resume)
 function read(){
  input.x=jx+(+!!keys.KeyD)-(+!!keys.KeyA);input.y=jy+(+!!keys.KeyW)-(+!!keys.KeyS)
  input.analog=jid!==null;input.run=run||keys.ShiftLeft||keys.ShiftRight;input.slow=keys.ControlLeft
  s.look=look
  if(keys.ArrowLeft)s.yaw-=.036;if(keys.ArrowRight)s.yaw+=.036
 }
 const vehicleStats=new URLSearchParams(location.search).has("transport")
 let frameStart=0,frames=0
 function paint(){
  const now=performance.now();if(!frameStart)frameStart=now;else frames++
  if(now-frameStart>650&&!vehicleStats){
   const ms=(now-frameStart)/frames
   $('.stats').textContent='▂▅▇  '+ms.toFixed(1)+' ms | FPS '+(1000/ms).toFixed(1)
   frames=0;frameStart=now
  }
  if(s.t-renderT<.06)return
  renderT=s.t
  const near=c.nearby()[0]
  const value=s.action?actions[s.action.id]+' · '+Math.floor(100*s.action.elapsed/s.action.duration)+'% ×':s.carry?'বাক্স নামান':near?({door:near.d?.open?'দরজা বন্ধ':'দরজা খুলুন',plot:tasks[s.plot],shop:'দোকান',box:'বাক্স তুলুন',pump:'হাত ধোয়া',shore:'মাছ ধরুন'})[near.id]||actions[near.id]:''
  $('.feedback').textContent=review?s.message||(c.life.near()?'E · '+c.life.near().name:''):s.message||value
  $('[data-k=interact]').classList.toggle('lit',!!value)
  $('[data-k=camera] small').textContent=s.first?'First Person':'Third Person'
  const heading=s.yaw*180/PI
  let tape=''
  for(let j=Math.round(heading/15)-8;j<=Math.round(heading/15)+8;j++){
   let n=(j%24+24)%24
   tape+='<span style="left:'+ (50+(j*15-heading)*.59)+'%">'+(['N','NE','E','SE','S','SW','W','NW'][n/3]||n*15)+'</span>'
  }
  $('.heading div').innerHTML=tape
  map($('.mini canvas'),s,false,c.patch)
  $('.tasks div').textContent='□  '+tasks[s.plot]+' · 🌱 '+Math.round(Math.hypot(c.patch.x-s.p.x,c.patch.z-s.p.z))+' m'
  const change=JSON.stringify([s.slot,s.slots,s.bag,s.money,s.plot,Math.round(s.health),Math.round(s.energy),Math.round(s.stamina)])
  if(change===summary)return;summary=change
  $('.coins b').textContent='৳ '+s.money;$('[data-k=resources] b').textContent=s.bag.crop
  root.querySelectorAll('.status i').forEach((e,i)=>{let n=Math.round(i?s.energy:s.health);e.style.width=n+'%';e.nextElementSibling.textContent=n+'/100'})
  $('[data-k=run]').style.setProperty('--st',s.stamina*3.6+'deg')
  $('.tasks span').textContent='('+(s.plot+1)+'/4)'
  s.slots.forEach((n,i)=>{const b=$('[data-k=slot'+i+']');b.classList.toggle('selected',s.slot===i);b.innerHTML='<small>'+(i+1)+'</small>'+icon(icons[n],36)+'<em>'+s.bag[n]+'</em>'})
 }
 return {read,paint,click,reset}
}
function Tclamp(n,a,b){return Math.max(a,Math.min(b,n))}
