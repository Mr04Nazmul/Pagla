"""Transfer Kamal's T-pose weights to the owner's ten-face compact officer."""
import json,struct,sys,numpy as np
from pathlib import Path
from scipy.spatial import cKDTree
def read(f):
    raw=Path(f).read_bytes()
    n=int.from_bytes(raw[12:16],'little')
    return json.loads(raw[20:20+n]), bytearray(raw[n+28:])
j,b=read(sys.argv[1])
p,d=read(sys.argv[2])
def array(j,b,i,dtype,n):
    a=j['accessors'][i]
    return np.frombuffer(b,dtype,count=a['count']*n,offset=j['bufferViews'][a['bufferView']].get('byteOffset',0)).reshape(-1,n)
xyz=array(p,d,0,'f',3)
xyz[:]=(xyz+[0,.950792,0])*.88
p['accessors'][0].update(min=xyz.min(0).tolist(),max=xyz.max(0).tolist())
dist,near=cKDTree(array(j,b,0,'f',3)).query(xyz,k=12)
w=1/(.00001+dist**2)
weights=np.zeros((len(xyz),66))
np.add.at(weights,(np.arange(len(xyz))[:,None,None],array(j,b,3,'B',4)[near]),array(j,b,4,'f',4)[near]*w[:,:,None])
ids=weights.argsort()[:,-4:]
values=np.take_along_axis(weights,ids,axis=1)
for i,x in [(3,ids.astype('B')),(4,(values/values.sum(1)[:,None]).astype('f'))]:
    array(j,b,i,x.dtype,4)[:len(x)]=x
    j['accessors'][i]['count']=len(x)
va=len(j['bufferViews'])
aa=len(j['accessors'])
for v in p['bufferViews']:v['byteOffset']=v.get('byteOffset',0)+len(b)
for a in p['accessors']:
    if 'bufferView' in a:a['bufferView']+=va
    if 'sparse' in a:
        for k in ['indices','values']:a['sparse'][k]['bufferView']+=va
for im in p['images']:im['bufferView']+=va
for k in ['images','textures','samplers','materials','meshes']:j[k]=p.get(k,[])
mesh=j['meshes'][0]['primitives'][0]
mesh['indices']+=aa
for attr in [mesh['attributes'],*mesh['targets']]:
    for k in attr:attr[k]+=aa
mesh['attributes'].update(JOINTS_0=3,WEIGHTS_0=4)
j['accessors']+=p['accessors']
j['bufferViews']+=p['bufferViews']
b.extend(d)
j['buffers'][0]['byteLength']=len(b)
j['animations']=[a for a in j['animations'] if a['name'] in ['Idle','Walk','Wave','Run']]
t=json.dumps(j).encode()
t+=b' '*(-len(t)%4)
Path(sys.argv[3]).write_bytes(struct.pack('<4sIII4s',b'glTF',2,28+len(t)+len(b),len(t),b'JSON')+t+struct.pack('<I4s',len(b),b'BIN\0')+b)
