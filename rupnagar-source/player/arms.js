import * as T from 'three'

// Align from the actual bind axes. Left and right bones have different local bases.
export function standingArms(model,index){
  const tracks=[]
  model.updateMatrixWorld(true)
  for(const [side,sign] of [['Left',1],['Right',-1]]){
    const originals=[]
    for(const [part,child,forward] of [['Arm','ForeArm',-.105],['ForeArm','Hand',.19]]){
      const bone=model.getObjectByName('mixamorig'+side+part)
      const end=model.getObjectByName('mixamorig'+side+child)
      if(!bone||!end)continue
      originals.push([bone,bone.quaternion.clone()])
      const origin=bone.getWorldPosition(new T.Vector3())
      const axis=end.getWorldPosition(new T.Vector3()).sub(origin).normalize()
      const target=new T.Vector3(sign*(part==='Arm'?.10:-.04),-1,forward+.025*((index+sign+3)%4-1.5)).normalize()
      const rotation=new T.Quaternion().setFromUnitVectors(axis,target)
      const parent=bone.parent.getWorldQuaternion(new T.Quaternion())
      bone.quaternion.premultiply(parent.clone().invert().multiply(rotation).multiply(parent))
      tracks.push(new T.QuaternionKeyframeTrack(bone.name+'.quaternion',[0],bone.quaternion.toArray()))
    }
    for(const [bone,q] of originals)bone.quaternion.copy(q)
  }
  model.updateMatrixWorld(true)
  return new T.AnimationClip('Stand',2,tracks)
}

export function relaxedWalk(clip){
  // Keep the palm in line with the forearm throughout the swing.
  return new T.AnimationClip(clip.name,clip.duration,clip.tracks.filter(t=>!/(Left|Right)Hand/.test(t.name)))
}
