import {driveClips,speeds} from './gait'
import { MathUtils } from 'three'
import tune from './drive-tuning.json'
import { profile } from './profile'

const {clamp,lerp,inverseLerp,damp}=MathUtils
const {atan2,cos,sin,abs,min,max,sign}=Math
const signedAngle=a=>atan2(sin(a),cos(a))
const approach=(a,b,limit)=>a+clamp(b-a,-limit,limit)

// Adapter for the Drive movement settings. Rapier handles displacement and
// the existing clips supply measured distance per cycle. MBR is dimensionless.
export function driveMovement(){
 let ratio=0,angularSpeed=0,reversal=0
 return function move(s,velocity,desired,amount,running,dt){
  const moving=amount>tune.DeadZoneStickNorm
  const target=moving?atan2(desired.x,desired.z):s.angle
  const delta=signedAngle(target-s.angle)
  const angle=abs(delta)
  const airborne=!s.ground&&!s.swim
  const transition=clamp(ratio-1,0,1)
  const turn=clamp(inverseLerp(tune.MovingDirectionSmoothingAngleMin,tune.MovingDirectionSmoothingAngleMax,angle),0,1)
  const acceleration=lerp(tune.MovingDirectionSmoothingRateAccelerationMin,tune.MovingDirectionSmoothingRateAccelerationMax,turn)
  const maximum=lerp(tune.MovingDirectionSmoothingRateMaxWalk,tune.MovingDirectionSmoothingRateMaxRun,transition)
  if(!moving||angle<tune.Turn180ConsistentAngleTolerance)reversal=0
  else if(!reversal&&angle>=tune.Turn180ActivationAngle)reversal=sign(delta)
  // Hold the chosen arc through small stick jitter across +/- pi.
  if(reversal&&sign(delta)!==reversal&&angle<tune.Turn180ActivationAngle)reversal=0
  const direction=reversal||sign(delta)
  const rate=airborne?tune.InAirHeadingRate:
    running&&ratio>2?tune.SprintTurnRate:lerp(tune.WalkTurnRate,tune.RunTurnRate,transition)
  const limit=min(rate,lerp(tune.MovingDirectionSmoothingRateMin,maximum,turn))
  const angularTarget=direction*min(limit,angle*tune.IdleHeadingLerpRate)
  angularSpeed=approach(angularSpeed,angularTarget,acceleration*dt)
  if(moving)s.angle+=direction*min(angle,max(0,angularSpeed*direction)*dt)
  else angularSpeed=damp(angularSpeed,0,tune.Player_IdleTurnRate,dt)

  const fast=running&&amount>=1
  const demand=driveClips?(running?3*amount:min(2,desired.length()/profile.walkSpeed)):fast?1+tune.FastRunRateMax:desired.length()/profile.walkSpeed
  const requested=moving?min(driveClips?3:fast?1+tune.FastRunRateMax:2,demand)*max(0,cos(target-s.angle)):0
  ratio=approach(ratio,requested,dt*(requested>ratio?tune.Player_MBRAcceleration:tune.Player_MBRDeceleration))
  const blend=clamp(ratio-1,0,1)
  const walk=profile.walkSpeed*min(ratio,lerp(tune.FastWalkRateMin,tune.FastWalkRateMax,blend))
  const run=profile.runSpeed*(ratio>2?clamp(ratio-1,tune.FastRunRateMin,tune.FastRunRateMax):lerp(tune.SlowRunRateMin,tune.SlowRunRateMax,blend))
  const speed=driveClips?
    (ratio<=1?ratio*speeds[0]:ratio<=2?lerp(speeds[0],speeds[1],blend):lerp(speeds[1],speeds[2],ratio-2))
    :lerp(walk,run,blend)
  desired.set(sin(s.angle),0,cos(s.angle)).multiplyScalar(speed)
  if(airborne){
   desired.clampLength(0,tune.InAirMovementRate)
   velocity.add(desired.sub(velocity).clampLength(0,tune.InAirMovementApproachRate*dt))
  }else velocity.copy(desired)
  s.moveBlend=blend
 }
}
