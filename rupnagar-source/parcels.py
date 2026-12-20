"""Build roadside lots in local metres, with +Z pointing toward the street. Shapely 2."""
from shapely.geometry import Point,Polygon,LineString,box
from shapely.ops import unary_union
from shapely import prepare
import json,math,random
from math import sin,cos,hypot,atan2
random.seed(982)
L=json.load(open('layout.json'))
roads=[LineString(r['points']).buffer(r['width']/2+.55) for r in L['roads']]
reserved=roads+[Polygon(b['parcel']).buffer(1) for b in L['buildings']]+[LineString(b['access']).buffer(1.6) for b in L['buildings']]
reserved += [box(*b).buffer(1) for b in L['fields']+L['orchards']]
reserved += [Polygon([(x+w*1.14*cos(t/16*math.pi),z+h*1.14*sin(t/16*math.pi)) for t in range(32)]).buffer(6) for x,z,w,h in L['ponds']]
def river(z):return 266+41*sin((z-244)*.008)+22*sin(z*.016)+.19*max(0,z-180)
reserved += [LineString([(river(z),z) for z in range(-500,501,3)]).buffer(29),box(-39,83,83,117)]
invalid=unary_union(reserved)
prepare(invalid)
sites=[];polys=[];trees=[];original=json.load(open('planting.json'))
def at(s,u,v):
 a=s['a'];return [round(s['x']+u*cos(a)+v*sin(a),3),round(s['z']+v*cos(a)-u*sin(a),3)]
def place(kind,w,d,streets,quota,center=None):
 options=[]
 for r in L['roads']:
  if r['id'] not in streets:continue
  for p,q in zip(r['points'],r['points'][1:]):
   dx,dz=q[0]-p[0],q[1]-p[1];length=hypot(dx,dz)
   for side in [-1,1]:
    a=atan2(-dz*side,dx*side)
    t=w/2+2
    while t<length-w/2-1:
     u=p[0]+dx*t/length;v=p[1]+dz*t/length
     dep=d/2+r['width']/2+1.2
     x=u-sin(a)*dep;z=v-cos(a)*dep
     t+=w+random.uniform(.7,1.45 if kind=='shop' else 4)
     # Avoid the shoulder where the Rapier crossing test caught a terrain seam.
     if r["id"]=="lane2" and 403<v<406 and sin(a)>0: continue
     if max(abs(x),abs(z))>478:continue
     s=dict(x=round(x,3),z=round(z,3),a=round(a,6),kind=kind,street=r['id'],w=w,d=d)
     poly=Polygon([at(s,i*w/2,j*d/2) for i,j in [(-1,-1),(-1,1),(1,1),(1,-1)]])
     if invalid.intersects(poly):continue
     s['access']=[at(s,0,d/2),[round(u,3),round(v,3)]]
     score=hypot(x-center[0],z-center[1]) if center else streets.index(r['id'])*6+abs(t-length/2)/8
     options.append((score,s,poly))
 for _,s,poly in sorted(options,key=lambda o:o[0]):
  if any(poly.distance(p)<.5 for p in polys):continue
  s['id']=kind+'-'+str(len(sites));s['variant']=random.randrange(100000)
  sites.append(s);polys.append(poly)
  quota-=1
  if not quota:return
 raise ValueError((kind,quota))
main=['trunk','bazaar-cross','wetland','farm-lane']
place('shop',6.6,11,main,34,(10,100))
for k,c in [('masjid',(-308,250)),('masjid',(387,-130)),('madrasa',(-150,45)),('hall',(-50,-310)),('eidgah',(-200,40)),('graves',(-240,40)),('bus',(16,100)),('stand',(-51,115))]:
 place(k,22 if k not in ['bus','stand'] else 13,22 if k not in ['bus','stand'] else 10,[r['id'] for r in L['roads']],1,c)
place('farm',30,34,['paddy','north','south','east','west','orchard','rear','bankpath'],14)
place('home',16,19,['south-homes','village-lane','clinic-lane','school-lane','rear','grove','lane1','lane2','orchard-link','north-spur','east','council','bazaar-cross','orchard-drive','school-drive','ghat'],164)
lots=unary_union(polys)
prepare(lots)
# Move only trees in a new parcel to the nearest free verge.
occupied=set()
for t in original:
 occupied.add((t['x'],t['z']))
def clear(x,z):
 p=Point(x,z)
 return max(abs(x),abs(z))<490 and not invalid.intersects(p) and not lots.intersects(p) and all((x-u)**2+(z-v)**2>6 for u,v in occupied)
moved={}
for t in original:
 if not lots.intersects(Point(t['x'],t['z'])):continue
 for i in range(1,1500):
  x=round(t['x']+math.sqrt(i)*2*cos(i*2.4),2);z=round(t['z']+math.sqrt(i)*2*sin(i*2.4),2)
  if clear(x,z):moved[t['id']]=[x,z];occupied.add((x,z));break
 else:raise ValueError(t)
for s in sites:
 if s['kind']!='home':continue
 for sign in [-1,1]:
  x,z=at(s,sign*6.75,random.choice([-7,6]))
  sample=random.choice(original)
  trees.append(dict(sample,x=x,z=z,id='grove-'+str(len(trees)),height=random.uniform(5,10),rotation=random.random()*6.28))
from collections import Counter
print(Counter(s['kind'] for s in sites),len(moved),Counter(s['street'] for s in sites))
# Windbreaks behind existing rights of way. Keep approach corridors free.
for r in L['roads']:
 line=LineString(r['points'])
 for j in range(5,int(line.length)-3,9):
  a=line.interpolate(j);b=line.interpolate(j+1)
  side=random.choice([-1,1])
  for offset in (4,10):
   gap=side*(r['width']*.5+offset+random.uniform(-1,1))
   x=round(a.x+gap*(b.y-a.y),3);z=round(a.y-gap*(b.x-a.x),3)
   if abs(x)<90 and 70<z<117:continue
   if not clear(x,z) or lots.distance(Point(x,z))<2.2:continue
   sample=random.choice(original)
   trees.append(dict(sample,x=x,z=z,id='belt-'+str(len(trees)),height=round(random.uniform(5.5,13),3),rotation=random.random()*6.28))
   occupied.add((x,z))
print('Total new trees',len(trees))

# Fill gaps in the shelter belts, following plot boundaries, never entry lanes.
paths = [LineString(s['access']).buffer(2.3) for s in sites]
excluded = unary_union([invalid,lots.buffer(1.5),*paths])
prepare(excluded)
occupied = {(t['x'],t['z']) for t in trees}
occupied.update(tuple(moved.get(t['id'], (t['x'],t['z']))) for t in original)
def plant(x,z,h):
 x,z=round(x,2),round(z,2)
 if excluded.intersects(Point(x,z)) or max(abs(x),abs(z))>483:return
 if any((x-a)**2+(z-b)**2<17 for a,b in occupied):return
 occupied.add((x,z))
 sample=random.choice(original)
 trees.append(dict(sample,x=x,z=z,id='shade-'+str(len(trees)),height=h,radius=round(h*.58,2),rotation=random.random()*6.28))
for s in sites:
 if s['kind'] not in ('home','shop'):continue
 for i in range(9):
  plant(*at(s,random.uniform(-10,10),-s['d']/2-random.uniform(2,16)),random.randint(7,14))
for side in (-1,1):
 for z in range(-350,351,3):
  plant(river(z)+side*random.uniform(30,48),z,random.randint(7,15))
for r in L['roads']:
 line=LineString(r['points'])
 for j in range(3,int(line.length)-1,6):
  a,b=line.interpolate(j),line.interpolate(j+1)
  gap=random.choice([-1,1])*(r['width']/2+random.uniform(2.8,7))
  plant(a.x+gap*(b.y-a.y),a.y-gap*(b.x-a.x),random.randint(6,12))
print('Including shelter belts',len(trees))
json.dump(dict(sites=sites,moved=moved,trees=trees),open('parcels.json','w'),ensure_ascii=False)
