import data from './layout.json' with {type:'json'}
export const limit=500
export function onRoad(x,z){
 return data.bridges.some(({points,width})=>x>=points[0][0]-2&&x<=points.at(-1)[0]+2&&Math.abs(z-points[0][1])<width*.5)
}
