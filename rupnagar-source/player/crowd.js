import profiles from './motionProfiles.json'

// Profile indices match the Drive source order documented in POLICE.md.
export function prepare(a){
  a.cfg=profiles[a.police?9:[3,0,4,8,5,5,6,1,2,7,6][a.i]]
  a.vx=a.vz=a.vy=a.fear=a.coolImpact=0
}

export function steer(a,actors,p,s,dt,dx,dz,approach){
  const c=a.cfg
  a.fear=Math.max(0,a.fear-dt)
  a.coolImpact=Math.max(0,a.coolImpact-dt)
  const x=p.x-s.p.x,z=p.z-s.p.z,r=Math.max(.01,Math.hypot(x,z))
  const closing=(s.motionX*x+s.motionZ*z)/r
  if(!a.chasing&&Math.abs(p.y-s.p.y-a.h/2)<1.1&&closing>1.8&&r<Math.min(3,.85+closing*.45)){
    if(r<.92&&!a.coolImpact){
      const impulse=Math.min(3,closing*(s.riding?105:68)/(c.mass+45))
      a.vx+=x/r*impulse;a.vz+=z/r*impulse
      a.coolImpact=.85
    }
    a.fear=Math.max(a.fear,s.riding?1.25:.63)
    a.escapeX=x/r-z/r*.8;a.escapeZ=z/r+x/r*.8
  }
  if(a.chasing){dx=-x;dz=-z}
  else if(a.fear){dx=a.escapeX;dz=a.escapeZ}
  const free=a.chasing||a.fear>0
  if(free){a.wave=0;a.pause=0}
  if(!approach||free){
    for(const b of actors){
      if(!b.model||b===a)continue
      const q=b.model.position,u=p.x-q.x,v=p.z-q.z,d=Math.hypot(u,v)
      if(d<.01||d>1.4||Math.abs(p.y-a.h/2-q.y)>1)continue
      const k=(1.4-d)*Math.min(4,Math.hypot(dx,dz))/d
      dx+=(u-v*.6)*k;dz+=(v+u*.6)*k
    }
  }
  return {dx,dz,free}
}

export function velocity(a,dt,dx,dz,move,fast){
  const c=a.cfg
  const speed=fast?c.runSpeed*(a.chasing?1.55:1):c.walkSpeed
  const k=move?speed/Math.max(.1,Math.hypot(dx,dz)):0
  const x=dx*k-a.vx,z=dz*k-a.vz
  const f=Math.min(1,(move?c.acceleration:c.deceleration)*dt/Math.max(.001,Math.hypot(x,z)))
  a.vx+=x*f;a.vz+=z*f
  a.vy=Math.max(-c.maxFallSpeed,a.vy-9.81*dt)
  return {x:a.vx*dt,y:a.vy*dt,z:a.vz*dt}
}
