"""Convert 0 A.D. CC BY-SA assets to quantized vertex caches. See public/fauna/CREDITS.txt."""
import sys,pathlib,subprocess,xml.etree.ElementTree as ET,json,numpy as np
from PIL import Image
out=pathlib.Path('public/fauna').resolve()
import os
os.chdir(sys.argv[1])
for path in (out/'sources').read_text().splitlines():
 if not os.path.exists(path.split('/')[-1]):subprocess.run(['curl','-fsSLO','https://raw.githubusercontent.com/0ad/0ad/master/binaries/data/mods/public/'+path],check=True)
def read(name):
 root=ET.parse(name+'.dae').getroot()
 for x in root.iter():x.tag=x.tag.split('}')[-1]
 return root
def a(n):return np.fromstring(n.text,sep=' ')
def convert(name,obj,tex,height,clips):
 root=read(obj)
 mesh=root.find('.//mesh');v,n,uv=[a(x) for x in mesh.findall('source/float_array')][:3]
 v=v.reshape(-1,3);uv=uv.reshape(-1,2)
 tri=mesh.find('triangles')
 if tri is None:tri=mesh.find('polylist')
 p=a(tri.find('p')).astype(int).reshape(-1,1+max(int(t.get('offset')) for t in tri.findall('input')))
 if tri.tag=="polylist":
  counts=a(tri.find("vcount")).astype(int);p=p[[off+k for off,c in zip(np.cumsum(counts)-counts,counts) for j in range(1,c-1) for k in (0,j,j+1)]]
 skin=root.find('.//skin')
 joints=skin.find('.//Name_array').text.split()
 inv,w=[a(x) for x in skin.findall('source/float_array')]
 inv=inv.reshape(-1,4,4)@a(skin.find('bind_shape_matrix')).reshape(4,4)
 idx,wt=a(skin.find('.//v')).astype(int).reshape(-1,2).T
 vi=np.repeat(np.arange(len(v)),a(skin.find('.//vcount')).astype(int))
 wt=w[wt];wt/=np.bincount(vi,weights=wt)[vi]
 base=(inv[idx]@np.c_[v[vi],np.ones(len(vi))][:,:,None])*wt[:,None,None]
 info={};raw=[];scale=None
 for key,clip in clips.items():
  doc=read(clip);lookup={e.get('id'):e for e in doc.iter() if 'id' in e.attrib}
  data={}
  for channel in doc.iter('channel'):
   sampler=lookup[channel.get('source')[1:]]
   tin,anim=[a(lookup[c.get('source')[1:]].find('float_array')) for c in sampler.findall('input')[:2]]
   if len(anim)!=16*len(tin):continue
   inp=tin
   data[channel.get('target').split('/')[0]]=anim.reshape(-1,4,4)
  trans={}
  def walk(node,m):
   names=[node.get(k) for k in ('id','sid','name')]
   mat=next((data[k] for k in names if k in data),None)
   if mat is None:mat=a(node.find('matrix')).reshape(4,4) if node.find('matrix') is not None else np.eye(4)
   M=m@mat
   for k in names:trans[k]=M
   for sub in node.findall('node'):walk(sub,M)
  for node in doc.findall('.//visual_scene/node'):walk(node,np.eye(4))
  mats=np.stack([np.broadcast_to(trans[j],(len(inp),4,4)) for j in joints],1)
  pts=(mats[:,idx]@base)[:,:,:3,0]
  pos=np.zeros((len(inp),len(v),3));np.add.at(pos,(slice(None),vi),pts)
  pos=pos[:,:,[0,2,1]];pos[:,:,2]*=-1
  if scale is None:scale=height/np.ptp(pos[0],0)[0 if name=='crow' else 1]
  pos*=scale
  floor=0 if name=='crow' else np.median(pos[:,:,1].min(1))
  pos[:,:,1]-=floor
  print(name,key,len(inp),round(inp[-1]-inp[0],2),np.round(pos.min((0,1)),2),np.round(pos.max((0,1)),2))
  info[key]=[len(inp),float(inp[-1]-inp[0])]
  raw.append((pos*8192).round().astype('<i2').tobytes())
 (out/(name+'.bin')).write_bytes(b''.join(raw))
 (out/(name+'.json')).write_text(json.dumps(dict(clips=info,count=len(v),index=p[:,0].tolist(),uv=uv[p[:,2]].round(5).flatten().tolist()),separators=(',',':')))
 Image.open(tex).convert('RGB').save(out/(name+'.webp'),quality=92)
bov=dict(idle='bovidae_idle_a',feed='bovidae_idle_b',rest='bovidae_idle_c',walk='bovidae_walk',run='bovidae_run')
convert('cow','zebu','animal_zebu_brown.png',1.44,bov)
convert('cattle','cattle_female_a','animal_cattle_beige.png',1.4,bov)
convert('goat','goat','animal_goat_black.png',.77,dict(idle='goat_idle_01',feed='goat_idle_02',walk='goat_walk'))
convert('hen','chicken','animal_chicken.dds',.43,dict(idle='chicken_idle_01',feed='chicken_idle_02',walk='chicken_walk',run='chicken_run_01'))
convert('dog','mastiff_no_spikes','mastiff_b_01.png',.65,dict(idle='mastiff_idle',feed='mastiff_idle_shake',run='mastiff_run'))
convert('crow','crow','animal_crow.png',.89,dict(idle='crow_flight',walk='crow_glide'))
