import fs from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const load=name=>JSON.parse(fs.readFileSync(name+'.json','utf8'))
const g=load('geometry'),l=load('layout'),p=load('planting'),c=load('components'),files=load('files')
for(let k of ['meshBounds','rect','surface'])assert.deepEqual(g[k],[-500,-500,500,500])
assert.equal(g.area,1e6)
assert.equal(g.tiles.length,100)
for(let [i,[a,b,x,y]] of g.tiles.entries()){
 assert.equal((x-a)*(y-b),10000)
 for(let [u,v,s,t] of g.tiles.slice(i+1))assert(a>=s||b>=t||x<=u||y<=v)
}
for(let f of files)assert.equal(createHash('sha256').update(fs.readFileSync('public/'+f.id)).digest('hex'),f.sha256)
const homes=l.buildings.filter(t=>t.type==='home')
assert.equal(new Set(l.buildings.map(t=>t.id)).size,l.buildings.length)
for(let b of homes){
 assert(c.rooms.find(t=>t.id===b.id&&t.instances>0))
 assert.equal(c.registry.filter(t=>t.building===b.id).length,7)
}
for(let t of p){
 assert(Math.max(Math.abs(t.x),Math.abs(t.z))+t.radius<=500)
 for(let i=0;i<3;i++)assert(fs.existsSync('public/library/'+t.asset+'-'+i+'.glb'))
}
const count=(arr,k)=>arr.reduce((v,b)=>({...v,[b[k]]:1+(v[b[k]]||0)}),{})
console.log({area:g.area,triangles:g.triangles,buildings:count(l.buildings,'type'),rooms:c.rooms.length,panels:c.registry.length,forest:count(p,'asset'),files:files.length})
