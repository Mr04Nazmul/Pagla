const wait=600000, fee=100
const button=(action,label)=>'<button data-k="police'+action+'">'+label+'</button>'
export function police(s,c,ph,people){
  const state=s.police??={number:0}
  const station=people.officer('station',-19,105,-16.8,105,0)
  let unit,asked=false
  const distance=a=>Math.hypot(s.p.x-a.x,s.p.z-a.z)
  function visible(a,r){
    if(!a?.model||a.fall)return false
    const eye=s.p.clone()
    eye.y+=1.4
    const ray=a.model.position.clone().sub(eye)
    ray.y+=1.4
    const d=ray.length()
    return d<=r&&!ph.cast(eye,ray.normalize(),Math.max(0,d-.36))
  }
  function close(){
    if(unit)people.dismiss(unit)
    unit=null;asked=false;state.call=null;c.save()
  }
  let pursuit
  function update(){
    if(pursuit){
      if(!pursuit.model||s.t>pursuit.deadline){
        pursuit.chasing=false;pursuit=null
        c.tell('পুলিশ আপনাকে হারিয়ে ফেলেছে।')
      }else{
        if(!s.knockdown&&!s.downed&&!s.riding&&!s.boating&&!s.swim&&s.ground&&!s.action&&!s.seat&&visible(pursuit,1.25)){
          pursuit.chasing=false;pursuit=null
          arrest();c.tell('পুলিশ ধরে বাজার ফাঁড়িতে নিয়ে এসেছে।')
        }
        return
      }
    }
    const job=state.call,now=Date.now()
    if(!job||now<job.due)return
    if(job.until&&now>=job.until)return close()
    if(!unit)unit=people.officer('response',job.x+5,job.z,job.x,job.z,1+state.number%9)
    unit.patrol=!!job.until
    if(!asked&&!job.until&&visible(unit,3.3)){
      asked=true;c.policePanel()
      c.tell('পুলিশ · কী হয়েছে?')
    }
  }
  function assault(victim){
    const officer=[station,unit].find(a=>a!==victim&&visible(a,14))||(victim.police?victim:null)
    if(!officer)return
    if(pursuit)pursuit.chasing=false
    pursuit=officer;officer.chasing=true;officer.deadline=s.t+25
    c.tell('পুলিশ · মারামারি বন্ধ করুন!')
  }
  function theft(show){
    if(s.downed||!s.ground||s.swim||s.boating||s.riding||s.action||s.seat){
      show('বাজার','আগে মাটিতে দাঁড়ান।');return false
    }
    if(pursuit)return false
    if(distance(station)>9){
      const witness=[station,unit].find(a=>visible(a,12))
      if(!witness)return true
      if(!visible(witness,1.25)){
        pursuit=witness
        witness.chasing=true;witness.deadline=s.t+25
        c.tell('পুলিশ · থামুন!')
        show('পুলিশ','চুরির চেষ্টা দেখেছে। পুলিশ ধাওয়া করছে!')
        return false
      }
    }
    arrest()
    show('বাজার পুলিশ ফাঁড়ি','চুরির চেষ্টায় আপনাকে ধরে ফাঁড়িতে আনা হয়েছে।')
    return false
  }
  function arrest(){
    s.p.set(-19,2.18,102)
    s.speed=0
    ph.place()
    state.arrests=(state.arrests||0)+1
    close()

  }
  function menu(k,show){
    const now=Date.now()
    if(k==='policeCall'&&!state.call&&s.ground&&!s.swim&&!s.riding&&!s.boating){
      state.call={x:s.p.x,z:s.p.z,due:now+wait}
      state.number++;c.save()
    }
    const job=state.call
    const say=t=>show('বাজার পুলিশ ফাঁড়ি · '+Math.round(distance(station))+' মি',t)
    if(!job)return say('<p>খোলা জায়গায় দাঁড়িয়ে কল করুন। পুলিশ এখানে আসতে অন্তত ১০ মিনিট নেবে।</p>'+button('Call','পুলিশ ডাকুন')+
      (distance(station)<4?button('Steal','ফাঁড়ির মাল চুরির চেষ্টা'):''))
    if(job.until)return say('ঘটনাস্থলে টহল চলছে।')
    if(k==='policeCancel'){close();return say('অভিযোগ বন্ধ হয়েছে।')}
    const cancel=button('Cancel','বাতিল করুন')
    if(now<job.due)return say('<p>অপেক্ষা করুন · আরও অন্তত '+Math.ceil((job.due-now)/1000)+' সেকেন্ড</p>'+cancel)
    if(!visible(unit,3.4))return say('<p>কলের জায়গা থেকে দূরত্ব '+Math.round(distance(job))+' মি। সেখানে পুলিশের কাছে যান।</p>'+cancel)
    if(k==='policeReport'){job.report=true;c.save()}
    if(!job.report)return say('<p>কী হয়েছে?</p>'+button('Report','চুরি হচ্ছে, টহল চাই')+cancel)
    if(k==='policePay'&&s.money>=fee&&s.ground&&!s.riding&&!s.boating){
      s.money-=fee;job.until=now+180000;c.save()
      return say('অভিযোগ নেওয়া হয়েছে। তিন মিনিট এখানে টহল দেব।')
    }
    return say('<p>৳১০০ না দিলে কাজ করব না। আপনার কাছে ৳'+s.money+'</p>'+
      (s.money>=fee?button('Pay','৳১০০ দিন'):'টাকা কম')+button('Cancel','দেব না'))
  }
  return {assault,update,theft,menu:(k,show)=>k==='policeSteal'&&distance(station)<4?theft(show):menu(k,show)}
}
