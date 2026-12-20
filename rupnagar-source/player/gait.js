import {MathUtils as M} from 'three'
const query=new URLSearchParams(location.search)
export const driveClips=query.has('motion')&&query.has('drive')
// Two complete gait cycles per take. Root displacement in metres, 30 Hz.
const strides=[3.656421/2,6.325049/2,7.529827/2]
export const speeds=strides.map((x,i)=>x*60/[63,40,32][i])
export function stride(speed){
 const i=speed>speeds[1]?1:0
 return M.lerp(strides[i],strides[i+1],M.clamp(M.inverseLerp(speeds[i],speeds[i+1],speed),0,1))
}
