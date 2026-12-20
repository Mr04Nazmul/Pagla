from mathutils import Vector as V,Quaternion as Q,Euler
import bpy,math,json,struct,sys
from math import atan2,radians
import os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
drive='--drive' in sys.argv
cart='--cart' in sys.argv
ride='--ride' in sys.argv
water='--water' in sys.argv
if water:
 labels={'swim':'Breaststroke','row':'Row'}
 source={}
 for key,file,start,end in [('swim','125_01',461,504),('row','79_95',62,94)]:
  take=json.load(open(os.path.join(sys.argv[-1],file+'.json')))
  frames=[{k:V(v) for k,v in f.items()} for f in take[start:end+1]]
  for j in range(5):
   for k in frames[0]: frames[-5+j][k]=frames[-5+j][k].lerp(frames[0][k],(j+1)/5)
  source[key]=frames
elif ride:
 labels={'step':'StepOver','sit':'Saddle'}
 source={}
 for key,file,heading,cut in [('step','111_29',0,slice(36,76)),('sit','85_09',math.pi/2,slice(6,58))]:
  rotation=Q(V((0,1,0)),heading)
  source[key]=[{k:rotation@V(v) for k,v in frame.items()} for frame in json.load(open(os.path.join(sys.argv[-1],file+'.json')))[cut]]
elif cart:
 labels={'push':'Push'}
 heading=Q(V((0,1,0)),-math.pi/2-.05)
 source={'push':[{k:heading@V(v) for k,v in frame.items()} for frame in json.load(open(sys.argv[-1]))[164:261:2]]}
elif drive:
 labels={k:k.title() for k in ['idle','walk','run','sprint']}
 source={k:[{j:V(v) for j,v in frame.items()} for frame in frames] for k,frames in json.load(open('/tmp/gta.json')).items()}
else:
 from drive_motion import extract
 source=extract('/tmp/mp.glb')
 labels={'idle_breathing':'Idle','walk':'Walk','run':'Run','jump':'Jump','land':'Land','sit_down':'Sit','stand_up':'Stand','fall_recover':'Recover','drink_tea':'Tea','use_phone':'Phone','talk_gesture':'Talk','rickshaw_pedal':'Pedal'}
takes=[source[k] for k in labels]
raw=open('/tmp/a.glb','rb').read()
size=struct.unpack_from('<I',raw,12)[0]
g=json.loads(raw[20:20+size]); data=bytearray(raw[28+size:])
nodes=g['nodes']; ids={n.get('name'):i for i,n in enumerate(nodes)}
parents={nodes[c]['name']:n.get('name') for n in nodes for c in n.get('children',[])}
def rest(n):
 if n=='Rig':return Q()
 r=nodes[ids[n]].get('rotation',[0,0,0,1])
 return rest(parents[n])@Q([r[3],*r[:3]])
def pos(n):return V(nodes[ids[n]]['translation'])
def add(values,kind):
 start=len(data)
 for v in values:data.extend(struct.pack('<'+'f'*len(v),*v))
 views=g['bufferViews'];views.append(dict(buffer=0,byteOffset=start,byteLength=len(data)-start))
 a=g['accessors'];a.append(dict(bufferView=len(views)-1,componentType=5126,count=len(values),type=kind,min=list(map(min,zip(*values))),max=list(map(max,zip(*values)))))
 return len(a)-1
g['animations']=[]
base=len(data); av=len(g['accessors']);bv=len(g['bufferViews'])
clips=[(n,0,len(t)-1) for n,t in zip(labels.values(),takes)]
for j,(name,a,b) in enumerate(clips):
 t=takes[j];o=Q()
 count=b-a;duration=(b-a)/(15 if cart else 30)
 times=add([(duration*i/count,) for i in range(count+1)],'SCALAR')
 tracks={}
 def sample(i):
  p={n:o@v for n,v in t[i].items()}
  w={'Root':Q()};local={}
  def aim(n,d):
   parent=parents[n];rot=w[parent]@rest(parent).inverted()@rest(n)
   w[n]=(rot@V((0,1,0))).rotation_difference(d.normalized())@rot
   local[n]=w[parent].inverted()@w[n]
  def basis(x,y):
   from mathutils import Matrix
   y=y.normalized();z=x.cross(y).normalized()
   return Matrix((y.cross(z),y,z)).transposed().to_quaternion()
  hips=basis(p['LeftUpLeg']-p['RightUpLeg'],p['Spine']-p['Hips'])
  chest=basis(p['LeftArm']-p['RightArm'],p['Neck']-p['Spine'])
  for n,u in zip(['Pelvis','Spine','Chest','UpperChest'],[0,.33,.67,1]):
   w[n]=hips.slerp(chest,u)@rest(n);local[n]=w[parents[n]].inverted()@w[n]
  w['Neck']=Q().slerp(chest,.32)@rest('Neck')
  local['Neck']=w['UpperChest'].inverted()@w['Neck']
  levels=[]
  for side,s in [('Left','.L'),('Right','.R')]:
   def diff(a,b):return p[side+b]-p[side+a]
   w['Clavicle'+s]=chest@rest('Clavicle'+s)
   aim('Arm'+s,diff('Arm','ForeArm'))
   aim('Forearm'+s,diff('ForeArm','Hand'))
   if drive:
    palm=basis(diff('12','3'),diff('Hand','FingerBase'))
    bind=basis(pos('finger2-1'+s)-pos('finger5-1'+s),pos('finger3-1'+s))
    w['Hand'+s]=palm@bind.inverted()
    local['Hand'+s]=w['Forearm'+s].inverted()@w['Hand'+s]
    for digit in range(5):
     for link in range(2):
      index=digit*3+link
      aim(f'finger{digit+1}-{link+1}'+s,diff(str(index),str(index+1)))
   else:aim('Hand'+s,diff('Hand','FingerBase'))
   thigh=diff('UpLeg','Leg')
   aim('Thigh'+s,thigh)
   aim('Shin'+s,diff('Leg','Foot'))
   aim('Foot'+s,diff('Foot','ToeBase'))
   ankle=w['Pelvis']@pos('Thigh'+s)+w['Thigh'+s]@pos('Shin'+s)+w['Shin'+s]@pos('Foot'+s)
   rot=w['Foot'+s]@rest('Foot'+s).inverted()
   levels.append(min((ankle+rot@V((0,-.088,z))).y for z in (-.06,.18)))
  height=-min(levels)
  delta=t[i]['Hips']-t[0]['Hips']
  if drive and name in ('Run','Sprint'):height+=max(0,min(p['LeftFoot'].y,p['RightFoot'].y)+.88)
  elif name=='Run':height+=max(0,min(p['LeftFoot'].y,p['RightFoot'].y)-.083)
  if name in ['Sit','Stand','Recover']:height=p['Hips'].y*.97
  local['offset']=V((delta.x,height,.00075+delta.z))
  return local
 for k in range(count+1):
  for n,v in sample(k).items():
   tracks.setdefault(n,[]).append(tuple(v) if n=='offset' else (v.x,v.y,v.z,v.w))
 anim=dict(name=name,samplers=[],channels=[]);g['animations'].append(anim)
 for n,values in tracks.items():
  trans=n=='offset'
  anim['channels'].append(dict(sampler=len(anim['samplers']),target=dict(node=ids['Pelvis' if trans else n],path='translation' if trans else 'rotation')))
  anim['samplers'].append(dict(input=times,output=add(values,'VEC3' if trans else 'VEC4')))
 print(name,min(v[1] for v in tracks['offset']),max(v[1] for v in tracks['offset']))
def save(path,obj,blob):
 obj['buffers']=[dict(byteLength=len(blob))]
 h=json.dumps(obj,separators=(',',':')).encode();h+=b' '*(-len(h)%4)
 open(path,'wb').write(struct.pack('<4s4I',b'glTF',2,28+len(h)+len(blob),len(h),0x4e4f534a)+h+struct.pack('<I4s',len(blob),b'BIN\0')+blob)
if not cart and not ride and not water:save('/tmp/full.glb',g,data)
small=dict(asset={'version':'2.0'},animations=g['animations'],accessors=g['accessors'][av:],bufferViews=g['bufferViews'][bv:],nodes=[dict(name=n.get('name','')) for n in nodes],scenes=[dict(nodes=list(range(len(nodes))))],scene=0)
for acc in small['accessors']:acc['bufferView']-=bv
for view in small['bufferViews']:view['byteOffset']-=base
for anim in small['animations']:
 for sampler in anim['samplers']:
  for key in ['input','output']:sampler[key]-=av
if water:
 save('transport/water.glb',small,data[base:])
 sys.exit(0)
if cart or ride:
 save('transport/ride.glb' if ride else 'transport/push.glb',small,data[base:])
 sys.exit(0)
save('public/drive-motion.glb' if drive else 'player/motion.glb',small,data[base:])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.scene.render.fps=30
bpy.ops.import_scene.gltf(filepath='/tmp/full.glb')
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('/workspace/Amar-Drive.blend' if drive else 'Amar.blend'),compress=True)
