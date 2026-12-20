import {NodeIO} from '@gltf-transform/core'
import {weld,meshopt,simplify,dedup,prune} from '@gltf-transform/functions'
import {ALL_EXTENSIONS} from '@gltf-transform/extensions'
import {MeshoptEncoder as enc,MeshoptSimplifier as sim} from 'meshoptimizer'
await Promise.all([enc.ready,sim.ready])
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':enc})
for(let low of [false,true]){
 const doc=await io.read('Character.glb')
 await doc.transform(dedup(),weld())
 if(low)await doc.transform(simplify({simplifier:sim,ratio:.31,error:.0035}))
 await doc.transform(meshopt({encoder:enc,level:'medium',quantizePosition:16,quantizeTexcoord:14}))
 console.log(doc.getRoot().listMeshes().flatMap(m=>m.listPrimitives()).reduce((s,p)=>s+p.getIndices().getCount()/3,0))
 await io.write(low?'Henley-lite.glb':'Henley.glb',doc)
}
