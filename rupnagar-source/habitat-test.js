import assert from 'node:assert/strict'
import {pasture,farms,duckPonds,settlementDistance,roadDistance} from './player/habitat.js'
import layout from './layout.json' with { type:'json' }
for(const [x,z,kind] of [...pasture,...farms]){
 assert.ok(settlementDistance(x,z)-Math.hypot(5,8)>55)
 assert.ok(roadDistance(x,z)-Math.hypot(5,8)>3)
 if(kind==='yard')continue
 const field=layout.fields.find(([l,t,r,b])=>x>=l&&z>=t&&x<=r&&z<=b)
 assert.ok(field)
 assert.equal((x-field[0]-5.5)%11,0)
 assert.equal((z-field[1]-9)%18,0)
}
for(const [x,z,w,h] of duckPonds){
 assert.ok(settlementDistance(x,z)-Math.max(w,h)*.83>55)
 for(let i=0;i<360;i++){
 const a=i*Math.PI/180
 assert.ok(roadDistance(x+w*.83*Math.sin(a),z+h*.83*Math.cos(a))>3)
 }
}
console.log({pastures:pasture.length,farmMargins:farms.length,quietPonds:duckPonds.length})
