"""Blender 4.3: blender -b -t 2 -P transport/build.py -- /path/to/output
Construction coordinates use Three.js metres: lateral X, up Y, forward Z.
"""
import bpy,sys,os,math,random
from math import sin,cos,pi
from mathutils import Vector as V
from pathlib import Path
out=Path(sys.argv[-1]);out.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
def material(name,rgb,metal=.1,rough=.48):
 m=bpy.data.materials.new(name);m.use_nodes=True
 bs=m.node_tree.nodes.get('Principled BSDF')
 bs.inputs['Base Color'].default_value=(*[((rgb>>i&255)/255)**2.2 for i in (16,8,0)],1)
 bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=rough
 return m
black=material('Midnight enamel',0x263035,.58,.28)
steel=material('Brushed nickel',0xbcc7ce,.72,.29)
gold=material('Aged brass',0xe4a43b,.48,.41)
rubber=material('Rubber',0x252224,0,.86)
tan=material('Leather',0x492820,0,.62)
red=material('Vermilion lacquer',0xc91b2c,.2,.33)
jade=material('Bottle green',0x008367,.23)
blue=material('Indigo cotton',0x124396,0,.85)
cream=material('Ivory',0xffecba)
wood=[material('Sal '+str(i),c,0,.77) for i,c in enumerate([0xa4643a,0xb67946,0x8c502c,0xd09961])]
def xyz(v):return V((v[0],-v[2],v[1]))
def part(name,origin=(0,0,0),parent=None):
 global verts,faces,ids,mats,obj,offset
 flush()
 offset=V(origin);verts=[];faces=[];ids=[];mats=[]
 obj=bpy.data.objects.new(name,bpy.data.meshes.new(name))
 bpy.context.collection.objects.link(obj);obj.parent=parent
 obj.location=xyz(offset)-parent.matrix_world.translation if parent else xyz(offset)
 bpy.context.view_layer.update()
 return obj
obj=None
def flush():
 if obj is None:return
 me=obj.data;me.from_pydata(verts,[],faces)
 for m in mats:me.materials.append(m)
 for p,i in zip(me.polygons,ids):p.material_index=i;p.use_smooth=True
 me.update()
def surface(m,rows,loop=False):
 if m not in mats:mats.append(m)
 n=len(rows[0]);base=len(verts)
 for row in rows:verts.extend(xyz(V(p)-offset) for p in row)
 for i in range(len(rows)-1):
  for j in range(n if loop else n-1):
   a=base+i*n+j;b=base+i*n+(j+1)%n
   faces.append((a,b,b+n,a+n));ids.append(mats.index(m))
def circle(n):return [2*pi*i/n for i in range(n)]
def rod(m,p,q,r,n=9,r2=None):
 p,q=V(p),V(q);d=(q-p).normalized();u=d.orthogonal().normalized();v=d.cross(u)
 surface(m,[[c+R*(cos(t)*u+sin(t)*v) for t in circle(n)] for c,R in [(p,0),(p,r),(q,r if r2 is None else r2),(q,0)]],True)
def tube(m,points,r,n=8):
 for a,b in zip(points,points[1:]):rod(m,a,b,r,n)
def ring(m,x,y,z,r,w,arc=(-pi,pi),N=48):
 surface(m,[[(x+w*sin(a),y+(r+w*cos(a))*cos(t),z+(r+w*cos(a))*sin(t)) for a in circle(10)] for t in [arc[1]+(arc[0]-arc[1])*i/N for i in range(N+1)]],True)
def pad(m,x,y,z,w,h,d,s=.14):
 # Superelliptic bevels on both the edge profile and plan.
 def f(v):return math.copysign(abs(v)**s,v)
 surface(m,[[(x+w*.5*f(cos(t))*k,y+h*.5*l,z-d*.5*f(sin(t))*k) for t in circle(24)] for k,l in [(0,-1),(.93,-1),(1,-.75),(1,.75),(.93,1),(0,1)]],True)
def wheel(x,z,name,parent):
 y=.35;part(name,(x,y,z),parent)
 ring(rubber,x,y,z,.327,.023);ring(steel,x,y,z,.297,.012)
 for a in (-1,1):
  ring(tan,x+a*.019,y,z,.32,.003)
  ring(steel,x+a*.031,y,z,.036,.004,N=20)
  for j in range(18):
   t=pi*(j*2+(a+1)/2)/18;b=t+.48*(-1)**j
   rod(steel,(x+a*.03,y+.036*cos(b),z+.036*sin(b)),(x,y+.294*cos(t),z+.294*sin(t)),.00165,5)
 rod(steel,(x-.064,y,z),(x+.064,y,z),.024,16)
 for a in circle(64):
  rod(black,(x-.012,y+.347*cos(a),z+.347*sin(a)),(x+.012,y+.347*cos(a+.023),z+.347*sin(a+.023)),.003,4)
def guard(x,z,m):
 for k in range(-2,3):
  ring(m if abs(k)<2 else gold,x+k*.014,.35,z,.38,.009,(-1.64,1.07),24)
 for a in (-1,1):rod(steel,(x+a*.05,.35,z),(x+a*.03,.52,z-.344),.004)
def flower(x,y,z):
 for t in circle(7):
  rod(cream,(x,y,z),(x+.037*cos(t),y+.037*sin(t),z),.008,6,.012)
 rod(gold,(x,y,z-.012),(x,y,z+.014),.014)
def cabin():
 pad(red,0,.738,-.99,1.03,.15,.465)
 pad(red,0,.984,-1.208,1.03,.46,.11)
 for y in [.48,.56,.70]:
  for j in range(-4,5):flower(j*.103,y,-.749)
 for j in range(-4,5):flower(j*.103,1.01,-1.141)
 pad(jade,0,.54,-.985,1,.243,.455)
 pad(red,0,.4,-.832,1.024,.052,.91)
 for a in [-1,1]:
  x=a*.499
  pad(red,x,.78,-.986,.064,.29,.45)
  rod(gold,(x,.93,-1.22),(x,.93,-.73),.022)
  for z in [-1.23,-1.07,-.88,-.71]:
   rod(steel,(x,.78,-1.06),(a*.572,1.442,z),.016)
   rod(red,(x,.78,-1.06),(x,.405,-1.06),.02)
  for j in range(8):
   z=-1.245+j*.11
   rod(gold,(a*.517,.4,z),(a*.517,.44,z),.016)
 # Arched, pleated canopy, piping and fringe.
 def arch(t,z,r=0):return ((.57+r)*sin(t),1.44+(.435+r)*cos(t),z)
 for j in range(9):
  z=-1.32+.088*j
  surface(blue if j%2 else red,[[arch(pi*(i/32-.5),z+k*.044,.021*sin(k*pi/2)) for i in reversed(range(33))] for k in range(3)])
  tube(gold,[arch(pi*(i/24-.5),z,.006) for i in range(25)],.006)
 for i in range(80):
  p=V(arch(pi*(i/79-.5),-.528));rod(gold,p,p-V((0,.047+.016*(i%3),0)),.006,5)
 for i in range(15):
  p=arch(pi*(i/14-.5),-.527);flower(*p)
 pad(blue,0,1.278,-1.257,1.04,.54,.06)
 for a in [-1,1]:rod(black,(a*.43,.4,-1.02),(a*.43,.35,-1.02),.042)
def deck(z,length):
 for j in range(9):
  x=(j-4)*.122;pad(wood[j%3],x,.788,z,.12,.05,length)
  for k in range(3):
   p=x+random.uniform(-.05,.05);l=z+random.uniform(-length*.42,length*.22)
   rod(wood[3],(p,.813,l),(p+.003,.813,l+random.uniform(.06,.29)),.0018,4)
  for a in (-1,1):rod(steel,(x,.808,z+a*(length/2-.08)),(x,.819,z+a*(length/2-.08)),.008)
 for a in (-1,1):
  pad(red,a*.552,.8,z,.039,.11,length)
  pad(wood[2],0,.81,z+a*length/2,1.14,.103,.04)
  pad(wood[2],a*.367,.694,z,.07,.136,length)
  for b in (-1,1):
   rod(black,(a*.37,.35,z),(a*.37,.66,z+b*.41),.029)
  rod(black,(a*.37,.35,z),(a*.37,.68,z),.035)
def build(name):
 global obj
 random.seed(684);bike=name=='roadster';cart=name=='handcart'
 root=part(name);rear=-.53 if bike else 0 if cart else -1.28 if name=='rickshaw' else -1.02
 track=0 if bike else .62
 if not bike:rod(black,(-.65,.35,rear),(.65,.35,rear),.031)
 if cart:
  deck(0,1.56)
  for a in [-1,1]:
   x=a*.32
   rod(red,(x,.72,-1.51),(x,.72,.61),.023)
   rod(rubber,(x,.72,-1.56),(x,.72,-1.315),.029)
   tube(red,[(x,.72,-1.16),(x,.026,-1.16),(0,.026,-1.16)],.02)
   rod(steel,(x,.65,-.25),(x,.29,-1.16),.014)
 else:
  if name=='rickshaw':
   start=len(verts);cabin()
   for v in verts[start:]:v.y+=.26
   pad(red,0,.4,-.526,1.024,.05,.34)
   for a in (-1,1):rod(black,(a*.45,.37,-1.28),(a*.45,.37,-.36),.021)
  if name=='van':deck(-1.06,1.29)
  crank=(0,.313,-.045);neck=(0,.892,.416);seat=(0,.796,-.178)
  for p,q in [(seat,neck),(crank,seat),(crank,(0,.72,.458)),((0,.72,.458),neck)]:
   rod(black,p,q,.021,14)
   for t in [.21,.24,.73]:
    rod(gold if t!=.24 else red,V(p).lerp(V(q),t),V(p).lerp(V(q),t+.018),.022)
  for a in (-1,1):
   rod(black,crank,(a*.057,.35,rear),.014)
   rod(black,seat,(a*.057,.35,rear),.012)
   if not bike:rod(black,(a*.053,.35,rear),(a*.38,.4 if name=='rickshaw' else .7,rear),.019)
   rod(steel,(a*.073,.347,rear),(a*.073,.35,rear),.016)
   for i in range(5):rod(steel,(a*.06,.819+i*.008,-.235),(a*.06,.823+i*.008,-.235),.019)
  rod(steel,seat,(0,.864,-.188),.015)
  pad(tan,0,.878,-.169,.213,.064,.262,.72)
  pad(black,0,.89,-.179,.22,.052,.248,.72)
  if bike:
   for a in (-1,1):
    rod(black,(a*.069,.35,rear),(a*.069,.779,-.63),.009)
    rod(black,(a*.069,.779,-.795),(a*.069,.779,-.32),.012)
   for j in range(7):rod(steel,(-.071,.777,-.77+j*.07),(.071,.777,-.77+j*.07),.007)
  for x in ([0] if bike else [-track,track]):guard(x,rear,jade if not bike else black)
  for a in [-1,1]:
   rod(rubber,(.083,.313+a*.099,-.045),(.083,.35+a*.047,rear),.005)
  ring(steel,.083,.35,rear,.047,.006,N=22)
  rod(jade,(.093,.407,-.045),(.093,.399,rear),.024)
  rod(red,(.115,.407,-.045),(.115,.399,rear),.006)
  drive=part('Crank',crank,root)
  ring(steel,.083,.313,-.045,.097,.009,N=32)
  for t in circle(5):rod(steel,(.083,.313,-.045),(.083,.313+.093*cos(t),-.045+.093*sin(t)),.009)
  for a in [-1,1]:
   rod(steel,(0,.313,-.045),(a*.114,.313,-.045),.012)
   rod(steel,(a*.114,.313,-.045),(a*.114,.313+a*.164,-.045),.012)
  for a in [-1,1]:
   p=(a*.158,.313+a*.164,-.045);part('Pedal'+('L' if a>0 else 'R'),p,drive);pad(rubber,*p,.098,.024,.084)
   pad(gold,p[0],p[1],p[2]+.043,.067,.012,.005)
  fork=part('Fork',(0,.35,.55),root)
  guard(0,.55,black)
  for a in [-1,1]:
   tube(black,[(a*.054,.35,.55),(a*.044,.713,.456),neck],.017)
   tube(steel,[neck,(0,1.083,.401),(a*.19,1.1,.41),(a*.265,1.124,.331),(a*.273,1.119,.219)],.013,12)
   rod(rubber,(a*.273,1.119,.209),(a*.265,1.124,.344),.02)
   rod(steel,(a*.26,1.097,.356),(a*.26,1.057,.241),.006)
   tube(rubber,[(a*.26,1.07,.344),(a*.155,.961,.513),(a*.028,.746,.483)],.003)
  rod(steel,(.169,1.105,.401),(.169,1.162,.401),.037,16,.022)
  rod(steel,(0,.869,.444),(0,.869,.557),.043,20,.071)
  rod(cream,(0,.869,.557),(0,.869,.57),.06,20)
  wheel(0,.55,'Front',fork)
 if bike:wheel(0,rear,'Rear',root)
 else:
  for a in [-1,1]:wheel(a*track,rear,'RearL' if a>0 else 'RearR',root)
 flush();obj=None
 bpy.ops.object.select_all(action='DESELECT')
 for ob in [root,*root.children_recursive]:ob.select_set(True)
 bpy.ops.export_scene.gltf(filepath=str(out/(name+'.glb')),use_selection=True,export_format='GLB',export_yup=True)
 root.location.x=['roadster','rickshaw','van','handcart'].index(name)*2
 for child in root.children_recursive:child.name=name+'_'+child.name
for name in ['roadster','rickshaw','van','handcart']:build(name)
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Manual.blend'),compress=True)
