import struct
b=open('/tmp/generic.bin','rb').read()
def u(i,f='I'):return struct.unpack_from('<'+f,b,i)
def ptr(i):return u(i)[0]&0xfffffff
def pointers(i):
 for j in range(u(i+8,'H')[0]):yield ptr(ptr(i)+8*j)
clips={}
for p in pointers(40):
 while p:
  c=ptr(p+8);p=ptr(p+16)
  n=b[ptr(c+24):].split(b'\0')[0].decode()[6:-5]
  if u(c+16)[0]==1: clips[n]=[(ptr(c+80),*u(c+88,'fff'))]
  else: clips[n]=[(ptr(d+16),*u(d,'fff')) for d in [ptr(c+80)+24*i for i in range(u(c+88,'H')[0])]]
import numpy as np
from scipy.spatial.transform import Rotation as R
from functools import lru_cache
@lru_cache(None)
def sequence(s):
 base=s+32;start=base+u(s+12)[0];nf,fl=u(s+22,'HH');chunk=b[s+30]
 tail=start+nf*fl;ids=tail+18;pos=base
 values={};missing={};framebit=0
 def bits(at,width):
  return (int.from_bytes(b[at//8:at//8+6],'little')>>(at%8))&((1<<width)-1)
 for kind,count in enumerate(u(tail,'9H')):
  for j in range(count):
   key,component=divmod(u(ids+2*j,'H')[0],4)
   v=values.setdefault(key,np.zeros((nf,4)))
   if kind<2:
    v[:,:3]=u(pos,'3f');pos+=12
    if kind==0:missing[key]=3
   elif kind==2:
    v[:,component]=u(pos,'f')[0];pos+=4
   elif kind in (3,4,5):
    if kind==4:
     width,q,offset=u(pos,'Iff');pos+=12
    if kind==5:
     width,bitsper,words,q,offset=u(pos,'IIIff');pos+=20
    if kind==3:width=32
    for f in range(nf):
     value=bits((start+f*fl)*8+framebit,width)
     if kind==5:value=bits(pos*8+value*bitsper,bitsper)
     v[f,component]=struct.unpack('<f',struct.pack('<I',value))[0] if kind==3 else value*q+offset
    if kind==5:pos+=words*4
    framebit+=width
   elif kind==6:
    words,ob,vb,db,_,q,offset=u(pos,'I4Bff')
    n=(nf+chunk-1)//chunk;first=(pos+16)*8
    for k in range(n):
     cursor=first+n*(ob+vb)+bits(first+k*ob,ob)
     value=bits(first+n*ob+k*vb,vb);inc=0
     for f in range(k*chunk,min((k+1)*chunk,nf)):
      v[f,component]=value*q+offset
      if f+1==nf or (f+1)%chunk==0:break
      delta=bits(cursor,db);cursor+=db
      while not bits(cursor,1):
       delta+=1<<db;cursor+=1
       assert cursor<start*8
      cursor+=1
      if delta:
       if bits(cursor,1):delta=-delta
       cursor+=1
      inc+=delta;value+=inc
    pos+=words*4
   elif kind==7:missing[key]=component
  ids+=8*((count+3)//4)
 assert pos==start,(pos,start)
 for k,c in missing.items():
  xyz=values[k][:,:3]
  values[k]=np.insert(xyz,c,np.sqrt(np.maximum(0,1-np.sum(xyz*xyz,axis=1))),axis=1)
 return values
def tracks(name):
 out={}
 for a,lo,hi,rate in clips[name]:
  frames,limit,duration=u(a+20,'HHf')
  idx=np.linspace(lo,hi,round((clips[name][0][2]-clips[name][0][1])*30)+1)*(frames-1)/duration
  seq=list(pointers(a+64))
  for i in range(u(a+88,'H')[0]):
   bone,_,track=u(ptr(a+80)+i*4,'HBB')
   if track not in [0,1,5,6]:continue
   vals=[]
   for t in idx:
    j=min(int(t),frames-2);k,f=divmod(j,limit)
    data=sequence(seq[k])[i];v,w=data[f:f+2]
    if track in (1,6) and v@w<0:w=-w
    vals.append(v+(w-v)*(t-j))
   out[bone,track]=np.array(vals)
 return out
def skeleton():
 data=open('/tmp/man.bin','rb').read()
 import re
 nodes={}
 for m in re.finditer(b'SKEL_[a-zA-Z0-9_]+\x00',data):
  addr=data.find(struct.pack('<Q',0x50000000+m.start()))
  if addr<56:continue
  i=addr-56
  parent=struct.unpack_from('<h',data,i+50)[0]
  index,tag=struct.unpack_from('<HH',data,i+66)
  nodes[index]=(m[0][:-1].decode(),parent,tag,np.array(struct.unpack_from('<3f',data,i+16)),np.array(struct.unpack_from('<4f',data,i)))
 return nodes
if __name__=='__main__':
 for name in ['walk','run','sprint','idle']:
  t=tracks(name);print(name,len(t),t[0,5][[0,-1],:3].round(3),t[0,0][0].round(3))
 print([(i,n,p) for i,(n,p,*_) in sorted(skeleton().items()) if 'Finger' not in n][:34])
def world(name):
 t=tracks(name);n=len(t[0,0]);poses={};rots={}
 for i,(label,p,tag,d,q) in sorted(skeleton().items()):
  if p!=-1 and p not in poses:continue
  rot=R.from_quat(t.get((tag,1),q))
  loc=t.get((tag,0),np.broadcast_to(d,(n,3)))[:,:3]
  poses[i]=poses[p]+rots[p].apply(loc.copy()) if p!=-1 else loc
  rots[i]=rots[p]*rot if p!=-1 else rot
 return poses,rots,t

def export_motion():
 import json
 joints={'Hips':1,'Spine':20,'Neck':71,'Head':72}
 for side,k,l in [('Left',24,2),('Right',48,9)]:
  for f in range(15):joints[side+str(f)]=k+3+f
  for key,i in zip(['Arm','ForeArm','Hand','FingerBase','UpLeg','Leg','Foot','ToeBase'],[k,k+1,k+2,k+9,l,l+1,l+2,l+3]):
   joints[side+key]=i
 result={}
 for name,start in [('idle',0),('walk',24),('run',17),('sprint',14)]:
  p,r,t=world(name)
  n=len(p[1])-1
  print(name,n,abs(t[0,5][-1,1]-t[0,5][0,1]))
  result[name]=[{k:(-x,z,y) for k,i in joints.items() for x,y,z in [p[i][(frame+start)%n]]} for frame in range(n+1)]
 with open('/tmp/gta.json','w') as f:json.dump(result,f)
if __name__=='__main__':export_motion()
