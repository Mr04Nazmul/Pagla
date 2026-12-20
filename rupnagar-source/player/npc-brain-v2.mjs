const clamp=x=>Math.max(0,Math.min(1,x));
export class NPCBrain {
 constructor({role='pedestrian',courage=.5,aggression=.3,empathy=.6,home=null,work=null}={}){
 Object.assign(this,{role,courage:clamp(courage),aggression:clamp(aggression),empathy:clamp(empathy),home,work,state:'idle',last:null,until:0,threat:null,needs:{hunger:.2,thirst:.2,fatigue:.2},emotion:{fear:0,anger:0},memory:[],relations:{},seen:[],target:null});
 }
 remember(event,now){this.memory.push({...event,time:now});if(this.memory.length>32)this.memory.shift();}
 update(s={},now=0){
 if(!Number.isFinite(now)|| (this.last!==null&&now<this.last))throw Error('Monotonic simulation seconds required');
 const dt=this.last===null?0:Math.min(now-this.last,3600);this.last=now;
 for(const [k,r] of Object.entries({hunger:1/7200,thirst:1/3600,fatigue:1/14400}))this.needs[k]=clamp(this.needs[k]+dt*r);
 for(const k of ['fear','anger'])this.emotion[k]*=Math.exp(-dt/25);
 const act=(state,target=null,reason=state)=>{this.state=state;this.target=target;return {state,target,reason};};
 for(const e of s.events??[]){if(e.id==null||this.seen.includes(e.id))continue;this.seen.push(e.id);if(this.seen.length>128)this.seen.shift();this.remember(e,now);
 if(e.type==='help'||e.type==='insult'||e.type==='hit'){const key=String(e.source);if(!Object.hasOwn(this.relations,key)&&Object.keys(this.relations).length>=64)delete this.relations[Object.keys(this.relations)[0]];Object.defineProperty(this.relations,key,{value:Math.max(-1,Math.min(1,(Object.hasOwn(this.relations,key)?this.relations[key]:0)+(e.type==='help'?.25:-.35))),writable:true,enumerable:true,configurable:true});}
 if(e.type==='ate')this.needs.hunger=0;if(e.type==='drank')this.needs.thirst=0;if(e.type==='rested')this.needs.fatigue=0;
 }
 if(s.dead)return act('dead');if(s.fallen)return act(s.canRecover?'get_up':'ragdoll');
 if(s.impact){this.threat=s.impact.source??null;this.until=now+8;this.emotion.fear=clamp(this.emotion.fear+.4);this.emotion.anger=clamp(this.emotion.anger+.3);this.remember({type:'impact',source:this.threat},now);return act('stagger',this.threat);}
 if(s.vehicleDanger)return act('evade',s.safePoint);if(s.attacker){this.threat=s.attacker;this.until=now+8;this.emotion.fear=clamp(this.emotion.fear+.15);}
 if(now<this.until&&this.threat!=null){if(this.role==='police')return act('pursue',this.threat);return this.courage*this.aggression> .35&&this.emotion.fear<.8?act(s.inReach?'defend':'approach',this.threat):act('flee',this.threat);}
 if(s.obstacle)return act('avoid',s.safePoint);
 const options=[{state:'idle',score:.05,target:null}];const add=(state,target,score)=>{if(target!=null)options.push({state,target,score});};
 const hour=s.hour??12;const workHours=hour>=7&&hour<18;
 if(this.role==='police')add(s.inReach?'arrest':'pursue',s.suspect,2);
 add('seek_shelter',s.raining?s.shelter:null,.95);add('drink',s.waterPoint,this.needs.thirst*1.2);add('eat',s.foodPoint,this.needs.hunger*1.1);add('rest',s.restPoint??this.home,this.needs.fatigue);
 add('help',s.injuredPerson,this.empathy*.8);add('go_home',!workHours?this.home:null,.65);
 if(this.role==='shopkeeper')add('serve',s.customer,.85);if(this.role==='farmer')add('farm',s.workPoint??this.work,.7);if(workHours)add('go_work',this.work,.45);
 if(s.friend!=null&&(Object.hasOwn(this.relations,String(s.friend))?this.relations[String(s.friend)]:0)>=0)add('greet',s.friend,.55);
 add('walk',s.destination,.3);for(const o of options)if(o.state===this.state&&o.target===this.target)o.score+=.06;
 options.sort((a,b)=>b.score-a.score);const best=options[0];return act(best.state,best.target,'utility:'+best.score.toFixed(2));
 }
 snapshot(){return JSON.parse(JSON.stringify(this));}
 static restore(data){const b=new NPCBrain(data);Object.assign(b,JSON.parse(JSON.stringify(data)));return b;}
}
