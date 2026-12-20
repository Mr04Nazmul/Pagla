"""Read the owner's Main Player GLB in Blender, without importing any meshes."""
from mathutils import Vector as V, Quaternion as Q
import json,struct,bisect
def extract(path):
 with open(path,'rb') as f:
  f.seek(12)
  n,chunk=struct.unpack('<II',f.read(8))
  g=json.loads(f.read(n))
  f.read(8)
  buf=f.read()
 def read(i):
  a=g['accessors'][i];v=g['bufferViews'][a['bufferView']]
  assert a['componentType']==5126
  count=dict(SCALAR=1,VEC3=3,VEC4=4)[a['type']]
  off=v.get('byteOffset',0)+a.get('byteOffset',0)
  return [struct.unpack_from('<'+'f'*count,buf,off+k*v.get('byteStride',4*count)) for k in range(a['count'])]
 nodes=g['nodes']
 parents={c:i for i,n in enumerate(nodes) for c in n.get('children',[])}
 names={'Hips':'pelvis','Spine':'spine_01','Neck':'neck_01','Head':'head'}
 for side,key in [('Left','_l'),('Right','_r')]:
  for n,source in zip(['Arm','ForeArm','Hand','FingerBase','UpLeg','Leg','Foot','ToeBase'],['upperarm','lowerarm','hand','middle_01','thigh','calf','foot','ball']):
   names[side+n]=source+key
 lookup={n.get('name'):i for i,n in enumerate(nodes)}
 def value(a):
  return Q((a[3],*a[:3])) if len(a)==4 else V(a)
 result={}
 for anim in g['animations']:
  tracks={}
  for c in anim['channels']:
   t=c['target'];s=anim['samplers'][c['sampler']]
   tracks[t['node'],t['path']]=([x[0] for x in read(s['input'])],list(map(value,read(s['output']))))
  def sample(i,k,default):
   if (i,k) not in tracks:return value(nodes[i].get(k,default))
   times,values=tracks[i,k];j=bisect.bisect_right(times,time)
   if not j:return values[0]
   if j==len(times):return values[-1]
   u=(time-times[j-1])/(times[j]-times[j-1])
   a,b=values[j-1:j+1]
   return a.slerp(b,u) if k=='rotation' else a.lerp(b,u)
  frames=[]
  for index in range(round(max(t[-1] for t,v in tracks.values())*30)+1):
   time=index/30
   world={None:(V(),Q(),V((1,1,1)))}
   def fk(i):
    if i not in world:
     p,q,scale=fk(parents.get(i))
     world[i]=(p+q@(scale*sample(i,'translation',[0]*3)),q@sample(i,'rotation',[0,0,0,1]),scale*sample(i,'scale',[1]*3))
    return world[i]
   frames.append({n:fk(lookup[k])[0] for n,k in names.items()})
  result[anim['name']]=frames
 return result
