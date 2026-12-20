import {AnimationMixer,LoopOnce} from 'three'

export function createAnimation(model, clips, character) {
  const mixer=new AnimationMixer(model)
  const actions=new Map(clips.map(clip=>[clip.name,mixer.clipAction(clip)]))
  if(!['Idle','Walk','Run','Jump'].every(name=>actions.has(name)))throw new Error('Required locomotion clips missing')
  const jump=actions.get('Jump')
  jump.setLoop(LoopOnce,1)
  jump.clampWhenFinished=true
  let current='Idle'
  actions.get(current).play()
  return {
    get state(){return current},
    fixedUpdate(dt){
      const next=!character.grounded?'Jump':character.speed>2?'Run':character.speed>.12?'Walk':'Idle'
      if(next!==current){
        const previous=actions.get(current)
        actions.get(next).reset().play().crossFadeFrom(previous,.16,false)
        current=next
      }
      mixer.update(dt)
    },
    dispose(){mixer.stopAllAction();mixer.uncacheRoot(model)}
  }
}
