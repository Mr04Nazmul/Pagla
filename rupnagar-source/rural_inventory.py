"""Read the public release's GLB JSON chunks without unpacking image buffers."""
from pathlib import Path
import json,struct,csv
root=Path('..')
with open('proof/rural/models.csv','w') as out:
 w=csv.writer(out,lineterminator='\n')
 w.writerow(['asset','mesh count','materials','textures','primitives','missing UV','missing normals','bytes'])
 for p in sorted(root.rglob('*')):
    if p.suffix not in {'.gltf','.glb'} or 'player-source' in p.parts: continue
    with p.open('rb') as f:
        if p.suffix=='.glb':
            magic,version,size,n,kind=struct.unpack('<4sIII4s',f.read(20))
            assert magic==b'glTF' and version==2 and size==p.stat().st_size and kind==b'JSON',p
            doc=json.loads(f.read(n))
        else:doc=json.load(f)
    primitives=[pr['attributes'] for m in doc.get('meshes',[]) for pr in m['primitives']]
    w.writerow([p.relative_to(root),*[len(doc.get(k,[])) for k in ('meshes','materials','textures')],len(primitives),*[sum(k not in pr for pr in primitives) for k in ('TEXCOORD_0','NORMAL')],p.stat().st_size])
