import sys,os
sys.path.insert(0,os.getcwd())
from base import *
import bpy as B
from mathutils import Vector,Matrix
from mathutils.bvhtree import BVHTree
B.ops.wm.read_factory_settings(use_empty=True)
sc=B.context.scene
def col(hex):
 return tuple(((int(hex[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4))+(1,)
def mat(n,c,r=.63,cloth=False):
 m=B.data.materials.new(n);m.use_nodes=True;nodes=m.node_tree.nodes;s=nodes.get('Principled BSDF')
 s.inputs['Base Color'].default_value=col(c);s.inputs['Roughness'].default_value=r
 def tex(name):
  t=nodes.new('ShaderNodeTexImage');t.image=B.data.images.load(os.path.abspath(name+'.jpg'),check_existing=True)
  if name!='check':t.image.colorspace_settings.name='Non-Color'
  return t.outputs[0]
 if cloth:
  link=m.node_tree.links.new
  if cloth==1:link(tex('check'),s.inputs['Base Color'])
  link(tex('rough'),s.inputs['Roughness']);b=nodes.new('ShaderNodeNormalMap');b.inputs[0].default_value=.34;link(tex('thread'),b.inputs[1]);link(b.outputs[0],s.inputs['Normal'])
 return m
skin=mat('Honey umber','e39269');lips=mat('Lips','c87760');hair=mat('Espresso','251e20',.56);lock=mat('Highlights','37363e',.59);black=mat('Ink','120e11');eye=mat('Sclera','fff2dc');iris=mat('Amber','643619',.3);snow=mat('Catchlight','ffffff',.22)
shirt=mat('Harvest khaki cotton','ffffff',cloth=1);denim=mat('Coal twill','484750',cloth=2);welt=mat('Thread','49434b');rubber=mat('Rubber','37333b');leather=mat('Leather','30272a',.39);button=mat('Horn','997b51',.27)
# Y up centimetres in design space
def xyz(p):
 x,y,z=p
 # Fit the block, armature and sleeves together, leaving skull and footwear unscaled.
 if y<143 and abs(x)+abs(y)+abs(z)>4:
  if y<11:
   if abs(x)>6:x=copysign(14.3+(abs(x)-18.55)*1.21+.178*z,x)
  elif y<79:
   x*=.92-.105*clamp((41-y)/28)
   z*=1-.085*min(1,(y-11)/8)
  else:
   k=min(1,(143-y)/8)
   shrink=(.091-.031*min(1,max(0,(y-112)/18)))*k
   if abs(x)<24:
    x*=1-shrink
    z*=1-.094*k
   else:
    x-=copysign(2.41,x)
 if y>143:
  y-=.8*clamp((y-160)/6)*clamp(-x/4)
  x*=1-.07*exp(-((y-156)/2.4)**2)*exp(-((abs(x)-3)/2.5)**4)
  y+=.28*exp(-((y-150)/1.85)**2)*clamp((z-11)/2)
  f=min(1,(y-143)/4)
  x*=1+.31*f;z=4+(z-4)*(1+.115*f);y=143+(y-143)*1.22
 return Vector((x,-z,y))*.01
def unit(a):return a/np.linalg.norm(a)
def mix(a,b,t):return np.array(a)*(1-t)+np.array(b)*t
def clamp(t):return min(1,max(0,t))
def weights(a,b,t):t=clamp(t);return {a:1-t,b:t}
A=B.data.armatures.new('Amar Gram');rig=B.data.objects.new('Rig',A);sc.collection.objects.link(rig);B.context.view_layer.objects.active=rig;rig.select_set(True);B.ops.object.mode_set(mode='EDIT')
def bone(n,a,b,par=None):
 e=A.edit_bones.new(n);e.head=xyz(a);e.tail=xyz(b)
 if par:e.parent=A.edit_bones[par]
bone('Root',[0,0,0],[0,10,0])
for n,a,b,p in [('Pelvis','pelvis','spine-4','Root'),('Spine','spine-4','spine-2','Pelvis'),('Chest','spine-2','spine-1','Spine'),('UpperChest','spine-1','neck','Chest'),('Neck','neck','head','UpperChest'),('Head','head','head-2','Neck')]:bone(n,J[a],J[b],p)
for side in 'lr':
 k=side+'-';s='.'+side.upper()
 for n,a,b,p in [('Clavicle','clavicle','shoulder','UpperChest'),('Arm','shoulder','elbow','Clavicle'+s),('Forearm','elbow','hand','Arm'+s),('Hand','hand','finger-3-1','Forearm'+s),('Thigh','upper-leg','knee','Pelvis'),('Shin','knee','ankle','Thigh'+s),('Foot','ankle','foot-1','Shin'+s),('Toe','foot-1','foot-2','Foot'+s)]:bone(n+s,J[k+a],J[k+b],p)
 for i in range(1,6):
  p='Hand'+s
  for j in range(1,4):
   f='finger%d-%d'%(i,j)+s;bone(f,J[k+'finger-%d-%d'%(i,j)],J[k+'finger-%d-%d'%(i,j+1)],p);p=f
B.ops.object.mode_set(mode='OBJECT')
W=[{} for _ in v]
for n,wl in json.load(open('default_weights.mhw'))['weights'].items():
 s=n[-2:];a=n.split('.')[0]
 target=next((b+s for key,b in [('clavicle','Clavicle'),('shoulder','Clavicle'),('upperarm','Arm'),('lowerarm','Forearm'),('wrist','Hand'),('metacarpal','Hand'),('upperleg','Thigh'),('lowerleg','Shin'),('foot','Foot'),('toe','Toe')] if a.startswith(key)),None)
 if not target:target=n if a.startswith('finger') else 'Neck' if a.startswith('neck') else {'root':'Pelvis','pelvis':'Pelvis','spine05':'Pelvis','spine04':'Spine','spine03':'Chest','spine02':'Chest','spine01':'UpperChest','breast':'Chest'}.get(a,'Head')
 for i,w in wl:W[i][target]=W[i].get(target,0)+w
parts={}
def mesh(n,m,P,F,b='Head',U=None):
 ps,fs,ws,us,ms,idx=parts.setdefault(n,([],[],[],[],[],[]));o=len(ps)
 if m not in ms:ms.append(m)
 for i,p in enumerate(P):
  ps.append(xyz(p));w=b(p) if callable(b) else b[i] if isinstance(b,list) else b;ws.append({w:1} if isinstance(w,str) else w)
 for j,f in enumerate(F):
  fs.append([i+o for i in f]);idx.append(ms.index(m))
  us.append(U[j] if U else [(P[i][0]/20,P[i][1]/20) for i in f])
def grid(n,m,a,d,fn,b='Head',wrap=True,rep=(1,1)):
 N=a if wrap else a+1
 P=[fn(i/a,j/d) for j in range(d+1) for i in range(N)]
 F=[];U=[]
 for j in range(d):
  for i in range(a):
   k=i+j*N;l=(i+1)%N+j*N;F.append([k,l,l+N,k+N]);U.append([((i+x)/a*rep[0],(j+y)/d*rep[1]) for x,y in [(0,0),(1,0),(1,1),(0,1)]])
 mesh(n,m,P,F,b,U)
def sweep(n,m,pts,rs,b='Head',flat=1,ax=(0,0,1),segs=8):
 pts=np.array(pts);P=[]
 for j,p in enumerate(pts):
  t=unit(pts[min(len(pts)-1,j+1)]-pts[max(0,j-1)])
  x=unit(np.cross(t,ax if abs(np.dot(t,ax))<.998 else [1,0,0]));y=np.cross(t,x);r=rs[j] if isinstance(rs,list) else rs
  for i in range(segs):
   a=i*2*pi/segs;P.append(p+r*(cos(a)*x+flat*sin(a)*y))
 grid(n,m,segs,len(pts)-1,lambda u,t:P[round(t*(len(pts)-1))*segs+round(u*segs)],b)
def oval(n,m,p,r,b='Head',res=16):
 def f(u,t):
  a=2*pi*u;q=(t-.5)*3.139
  return np.array(p)+np.array(r)*[sin(a)*cos(q),sin(q),cos(a)*cos(q)]
 grid(n,m,res,10,f,b)
# stylize skull and orbital openings
for p in v:
 x,y,z=p;f=clamp((y-143)/4)
 p[0]*=1+.078*f+.059*exp(-((y-149)/2.3)**2);p[2]+=(z-4)*.04*f
 t=exp(-((abs(x)-2.9)/2.05)**4-((y-156.45)/1.5)**2)*clamp((z-10)/2)
 p[1]+=.71*exp(-((y-149.9)/1.12)**2-((abs(x)-2.15)/1.08)**2)*clamp((z-12)/2)+t*.57*(y-156.45);p[0]+=t*(x-copysign(2.9,x))*.175
 if 150<y<158 and abs(x)>7 and z<7:
  aur=clamp((abs(x)-7)/1.05)*exp(-((y-154.4)/2.15)**4)
  p[0]+=copysign(.66*aur,x);p[2]+=1.08*aur
 if 148<y<152 and z>13:p[0]*=1+.12*exp(-((y-149.9)/1.16)**2)
body=groups['body'];tree=BVHTree.FromPolygons(v.tolist(),body)
def front(x,y):
 p=tree.ray_cast((x,y,27),(0,0,-1))[0];return p.z if p else 10
for face in body:
 x,y,z=v[face].mean(0)
 if not ((y>138 and (abs(x)<6.5 or y>144)) or abs(x)>28 and y<117 or abs(x)>41 and y<119):continue
 m=lips if 149.42<y<150.28 and abs(x)<1.78 and z>14.85 else skin
 mesh('Body',m,v[face],[list(range(len(face)))],[W[i] for i in face])
for y in np.arange(147,163,.5):print('PROFILE',y,*[round(front(x,y),2) for x in [0,1.2,2.5,3.3,4.5,6]])
for s in [-1,1]:
 x=3.11*s
 oval('Eyes',eye,[x,156.26,12.8],[1.78,1.55,1.55],res=32)
 for r,z,m in [(.837,14.229,black),(.723,14.31,iris),(.47,14.378,black)]:oval('Eyes',m,[x,156.24,z],[r,r,.138],res=28)
 oval('Eyes',snow,[x-.18,156.49,14.52],[.119,.119,.055])
 oval('Eyes',snow,[x+.25,156.41,14.497],[.062,.062,.052])
 lid=[]
 for u in np.linspace(-1,1,29):
  px=x+s*1.43*u;py=156.24+.11*u+.634*(1-u*u);pz=12.8+1.55*sqrt(max(0,1-(1.43*u/1.76)**2-((py-156.26)/1.54)**2))
  lid.append([px,py,max(pz,front(px,py))+.025])
 sweep('Groom',hair,lid,[.018+.07*sin(t*pi) for t in np.linspace(0,1,29)],flat=.88)
 def line(coords,r,m=black,d=.04,n='Groom'):
  sweep(n,m,[[s*x,y,front(s*x,y)+d] for x,y in coords],r,flat=.58)
 line([(1.16,158.22),(1.45,158.12),(2.3,158.28),(3.56,158.48),(4.24,158.41),(5.02,158.13),(5.51,157.8)],[.08,.31,.36,.34,.28,.17,.02],hair,.105)
 line([(.02,151.03),(.42,151.18),(.91,151.21),(1.45,151.22),(2,151.13),(2.67,150.99),(3.29,150.54)],[.043,.21,.26,.25,.23,.15,.012],hair,.12)
 for i in range(0):
  x=.065*i
  line([(x,148.26),(x*.82,147.87+.15*sin(i*4)+.17*x)],[.092,.009],hair,.093)
 for i in range(24):
  x=1.21+.117*i
  line([(x,157.9+.25*sin(i*.064)),(x+.26,158.4+.31*sin(i*.092))],[.04,.012],hair,.111)
 line([(.008,149.8),(.53,149.84),(1.1,149.9),(1.65,149.96),(2.12,150.14),(2.47,150.37)],[.032,.045,.04,.05,.055,.02],mat('Smile'+str(s),'723426'),.052)
 for i in range(39):
  x=.1+i*.066;y=151.22-.034*x*x
  line([(x,y+.08),(x+.24,y-.29-.075*sin(i))],[.04,.009],hair,.135)
 for j in range(10):
  a=pi*.5+j*.059
  for i in range(54):
   x=.08+.113*i+.065*sin(j*17+i)
   y=145.58+.32*x+1.79*(x/5)**4+j*.066+.27*cos(i*9+j*4)+.73*exp(-(x/1.48)**2)
   z=front(s*x,y)
   if z>7.3:sweep('Groom',hair,[(s*x,y,z+.026),(s*(x+.064),y-.31,z+.066)],[.019,.005],flat=.65,segs=5)
# Scalp with a lower cut behind ears
def cap(u,t):
 a=u*2*pi;start=-.63+1.01*cos(a)+.069*sin(3*a)+.035*cos(8*a);q=start+(1.571-start)*t
 return [8.54*cos(q)*sin(a),157.08+10.87*sin(q),4.28+11.56*cos(q)*cos(a)]
grid('Hair',hair,64,24,cap)
def wave(P,r,idx):
 a,b,c,d=np.array(P)
 def curve(t):return (1-t)**3*a+3*t*(1-t)**2*b+3*t*t*(1-t)*c+t**3*d
 T=np.linspace(0,1,18)
 # Tangent and normal follow the skull, so each lock flattens along the scalp.
 path=[];strand=[];last=None
 for t in T:
  p=curve(t);tan=unit(curve(t+.001)-curve(t-.001));normal=unit((p-[0,156,4.25])/[8.6,10.9,11.6])
  side=unit(np.cross(tan,normal))
  if last is not None and side@last<0:side=-side
  last=side
  out=np.cross(side,tan)
  if out@normal<0:out=-out
  k=r*(.016+sin(pi*t)**.65)
  for q in np.arange(12)*pi/6:
   path.append(p+k*(1.26*side*cos(q)+.72*out*sin(q)))
  strand.append(p+k*(.35*side+.715*out))
 grid('Locks',hair if idx%5 else black,12,len(T)-1,lambda u,t:path[round(t*(len(T)-1))*12+round(u*12)])
 if idx%3:sweep('Locks',lock,strand,[.008+.022*sin(pi*t) for t in T],segs=5)
for j in range(11):
 z=13.5-j*1.33
 wave([(4.4,161.95,z),(2.6,173-j*.43,z+2),(-6.7,161+j*.58,z+2),(-7.23,156.7+j*.14,z-6.8)],1.38+.4*sin(j),j)
 wave([(3.9,161,z),(5.6,168,z),(9.8,164,z-3),(6.64,155,z-5)],.99,j)
for j in range(8):
 wave([(3.9,162.5,12.8),(1,168+j*.24,16.3),(-5,156.4+j*.56,17),(-7.34,162+j*.22,10)],.56+.06*cos(j),j)
for j in range(4):
 wave([(3.8,162.1,13.25-j*.38),(2,168+j*.87,16),(-3,158.2+j,16.4),(-7,161+j,11.8)],.74,j)
for s in [-1,1]:
 for j in range(6):
  wave([(s*6,161+j*.54,11-j*.64),(s*9,161+j*.8,8),(s*9,156+j*.68,3),(s*7.2,153+j*.72,0)],.69,j)
for i in range(7):
 wave([(3.46,162.73,14.45),(1.1,164.2+i*.26,16.4),(-4.11+i*.16,162.7+i*.1,16.2),(-3.86+i*.19,158.88+i*.39,15.3)],.26+.07*sin(i),i)
for i in range(6):
 wave([(3,162.83,14.02),(5.01,165+i*.37,13.68),(8.4,164.36+i*.16,10.63),(8.61,160.12+i*.52,8.18)],.45,i)
# Swept crop. Pointed fringe in front of the hairline.
for j in range(13):
 wave([(3.63,162.34,14.06),(1,166.12+.23*j,16.4-.14*j),(-6.6,160.6+j*.58,15.48-.22*j),(-7.93-.31*cos(j),158.38+.19*j,8.89-j*.49)],.64+.13*sin(j),j)
for j in range(5):
 wave([(3.12,162.6,14.67),(.66,163.84+j*.24,16.2),(-4.38-j*.12,161.11,16.07),(-5.18-j*.21,160.18+j*.19,15.47)],.18+.06*sin(j),j)
for j in range(8):
 wave([(3.25,162.3,13.91),(5.54,165.43+j*.42,14.27),(8.23,161.63+j*.26,11.29),(8.04,156.53+j*.45,7.31)],.59,j)
for j in range(20):
 a=1.48+j*.17
 wave([(0,166.97,2.75),(7*sin(a),167,2+8*cos(a)),(9.48*sin(a),159.9,4+12.82*cos(a)),(7.48*sin(a),153.23+2.1*sin(a),4+10.22*cos(a))],.81+.22*sin(4*j),j)
for j in range(9):
 wave([(3.41,162.8,13.32-j*.63),(.6,170.6-j*.08,16-j*.58),(-6.94,164.8+j*.11,14.22-j*.85),(-8.42+.13*sin(j),158.4+.21*j,7.17-j*.75)],1.13+.19*sin(j),j)
def torso(p):
 y=p[1]
 return weights('Pelvis','Spine',(y-91)/11) if y<103 else weights('Spine','Chest',(y-103)/10) if y<115 else weights('Chest','UpperChest',(y-115)/11)
def profile(rows,t):
 f=t*(len(rows)-1);i=min(int(f),len(rows)-2);return mix(rows[i],rows[i+1],f-i)
rows=[[82,20.03,14.57,1],[85,20.12,14.62,1],[91,19.2,14.38,1.2],[95,17.3,11.87,1.6],[99,17.19,11.93,1.7],[101,16.6,11.29,1.8],[105,15.96,11.4,1.8],[109,16.18,11.5,1.8],[115,17.89,11.91,2],[121,19.1,12.18,2.1],[127,20.1,12.12,1.8],[133,20,10.53,1],[138.5,18,10,.28],[141,11,8.4,.4],[143,6.5,6.25,1]]
def coat(u,t):
 y,w,d,z=profile(rows,t);a=2*pi*u
 gap=0
 a=gap+a*(1-gap/pi)
 r=.19*sin(13*a+.14*y)+.11*cos(23*a-.14*y)
 side=sin(a)
 r+=.45*abs(side)**1.4*sin(7*a+.23*y)
 for Y,j,k,depth in [(89,4,1.6,.74),(96,-5,1.46,.87),(101,8,1.15,.96),(111,-10,1.81,.43),(122,6,1.7,.44),(130,-6,1.81,.61)]:
  dist=(y-Y-j*side-.67*sin(7*a+Y))/k
  r+=depth*(exp(-dist*dist)-.59*exp(-(dist-1.27)**2))*(.18+abs(side))
 r+=.83*exp(-((y-124)/6)**2)*cos(a)**4
 y+=.39*sin(3*a+.08*y)*abs(side)
 y-=3.25*max(0,cos(a))**3*t**12
 y+=4.6*(1-t)**4+sin(a)**2*(3.03*(1-t)**7-1.36*t**10)
 return [(w*1.038+r)*sin(a),y,z+(d+.67*r)*cos(a)]
grid('Shirt',shirt,120,130,coat,torso,True,(4.35,2.63))
thread=mat('Hem thread','91764c')
silver=mat('Brushed stainless steel','dddddf',.26)
silver.node_tree.nodes.get('Principled BSDF').inputs['Metallic'].default_value=.8
ivory=mat('Outsole','e2d7c3')
def neckline(u,t):
 p=coat(u,1)
 return [p[0]*(1+.07*t),p[1]+.32-t*1.32,p[2]+.25*cos(u*2*pi)]
grid('Rib neck',shirt,76,7,neckline,'UpperChest')
for t in [.05,.94]:sweep('Trim',thread,[neckline(u,t) for u in np.linspace(0,1,90)],.105,'UpperChest')
def panel(u,t):
 p=coat(0,.725+.275*t)
 return [(u-.5)*3.58,p[1],p[2]+.58+.076*sin(pi*u)]
grid('Placket',shirt,12,60,panel,'UpperChest',False)
for u in [.04,.96]:sweep('Trim',thread,[panel(u,t) for t in np.linspace(0,1,55)],.065,'UpperChest')
for t in [.13,.43,.79]:
 p=np.array(panel(.5,t))+[0,0,.23]
 oval('Buttons',button,p,[.62,.62,.21],'UpperChest')
 for k in [-1,1]:oval('Buttons',thread,p+[k*.146,0,.186],[.083,.083,.04],'UpperChest')
for t in [.009,.024]:sweep('Trim',thread,[coat(u,t) for u in np.linspace(0,1,130)],.08,torso)
grid('Trousers',denim,56,12,lambda u,t:[(15.64+t)*sin(2*pi*u),80.05+10.95*t-3*(1-t)**3*cos(2*pi*u)**8,1.1+(8.69+2.14*t)*cos(2*pi*u)],'Pelvis',True,(5,.5))
for side,S in [('l',1),('r',-1)]:
 s='.'+side.upper();k=side+'-';arm='Arm'+s;lo='Forearm'+s
 a=J[k+'shoulder'];e=J[k+'elbow'];h=J[k+'hand']
 def sleeve(u,t):
  length,r=profile([[-6,.2],[-4,5.4],[0,7.08],[4,7.21],[11,6.98],[18,6.4],[20,7.01],[22,6.14],[24,6.73],[26,6.25],[27,6.61],[30,6.1],[34,5.84],[37,5.35],[40,5.21],[42,4.89],[43,5.13],[44,4.38],[46,4.12]],t)
  C=a+unit(e-a)*min(24,length)+unit(h-e)*max(0,length-24)
  Y=unit(mix(unit(e-a),unit(h-e),clamp((length-19)/10)));X=unit(np.cross(Y,[0,0,1]));Z=np.cross(Y,X);q=2*pi*u
  r+=.18*sin(q*9+length*.28)+.17*cos(q*4-.3*length)
  r+=.67*exp(-((length-21)/5)**2)*sin(length*1.55+2.74*sin(q)+.4*cos(3*q))
  if length>26:r+=.13*sin(3*length+.67*cos(q))
  return C+(X*cos(q)+Z*sin(q))*r*(.963+.024*clamp((9-length)/8))
 def sleeveW(p):
  d=np.linalg.norm(p-e)
  return weights(arm,lo,(np.dot(p-e,unit(h-a))+5)/10) if d<15 else {lo:1} if np.dot(p-e,unit(h-a))>0 else weights('UpperChest',arm,(abs(p[0])-11)/10)
 grid('Sleeves',shirt,60,92,sleeve,sleeveW,True,(2.22,2))
 for t in [.89,.976]:sweep('Details',welt,[sleeve(u,t) for u in np.linspace(0,1,50)],.092,sleeveW)
 if S==1:
  L=unit(h-e);X=unit(np.cross(L,[0,0,1]));Z=np.cross(L,X)
  center=h-1.1*L
  grid('Watch',silver,52,5,lambda u,t:center+(X*cos(u*2*pi)+Z*sin(u*2*pi))*3.69+L*(t-.5)*2.52,lo)
  for i in range(28):
   d=X*cos(i*pi/14)+Z*sin(i*pi/14)
   sweep('Watch',welt,[center+3.71*d+L*f for f in [-1.24,1.24]],.048,lo)
  N=unit(-X*.74+Z*.66);R=np.cross(N,L)
  for radius,offset,m in [(2.25,3.74,silver),(1.92,4.06,ivory)]:
   grid('Watch',m,44,5,lambda u,t:center+N*(offset+t*.31)+(L*cos(u*2*pi)+R*sin(u*2*pi))*radius*min(1,(1-t)*5),lo)
  for d in [R,L*.68-R*.47]:sweep('Watch',black,[center+N*4.43,center+N*4.43+d*1.5],.081,lo)
 thigh='Thigh'+s;shin='Shin'+s;foot='Foot'+s
 def leg(p):
  y=p[1]
  return weights(shin,thigh,(y-43)/12) if y<70 else weights(thigh,'Pelvis',(y-79)/13)
 def trouser(u,t):
  y,x,w,d,z=profile([[10,18.4,5.6,6.4,.29],[12,18.4,5.7,6.4,.36],[14,18,5.38,6.3,.46],[16,18,6.1,6.54,.3],[19,17.75,6.02,6.2,.26],[24,17,6.25,6.8,.2],[34,16.31,6.7,7.3,-.6],[42,15.3,6.39,6.94,.25],[46,14.73,6.54,7.29,1.6],[49,14.5,6.9,7.63,1.3],[52,14.23,6.46,7.63,2],[58,13.4,7.53,8.45,2.8],[68,11.75,8.65,9.06,3],[75,10.21,9.87,9.78,2.68],[80,9.35,9.17,10.21,1.33],[86,8.57,8.7,10.42,.31],[91,8.32,8.42,10.14,.44]],t)
  q=u*2*pi;r=.18*sin(8*q+y*.06)+.13*sin(3*q+.07*y)
  for Y,j,k in [(14,1.6,1.24),(18,-2.5,1.65),(21,2,1.5),(42,-2.24,1.33),(47,3.6,1.21),(51,-3.5,1.36),(71,4,1.84),(76,-5.4,1.37),(80,4.52,1.12)]:
   dist=(y-Y-j*sin(q)*S-.84*sin(2*q+S+Y)-.54*S)/k
   r+=(.54+.25*cos(q+Y))*(exp(-dist*dist)-.69*exp(-(dist-1.19)**2))
  r+=.26*exp(-((y-63)/10)**2)*cos(4*q)
  return [S*x+((1.02+.25*clamp((70-y)/40))*w+.78*r)*sin(q),y,z+(.94*d+r)*cos(q)]
 grid('Trousers',denim,52,116,trouser,leg,True,(2,4))
 sweep('Details',welt,[trouser(.25*S,t) for t in np.linspace(0,1,95)],.075,leg)
 for dz in [0,.027]:
  sweep('Details',welt,[trouser(t,.889+dz) for t in np.linspace(.39,.61,21)],.081,leg)
 sweep('Details',rubber,[trouser(.25*S*(.59+.39*t),.976-.121*t) for t in np.linspace(0,1,25)],.21,leg)
 def sole(u,t):
  a=2*pi*u;z=7.66+13.55*copysign(abs(cos(a))**.66,cos(a));w=5.32+.88*tanh((z-8)*.27)-.67*exp(-((z-5)/3)**2)
  f,r=profile([[0,.02],[0,.92],[.28,.995],[1.74,1],[2.06,.95],[2.13,.02]],t)
  return [S*(18.55+.035*z)+r*w*copysign(abs(sin(a))**.66,sin(a)),f,7.66+(z-7.66)*r]
 grid('Trainers',ivory,56,15,sole,foot)
 sweep('Trainers',ivory,[sole(u,.52) for u in np.linspace(0,1,70)],.095,foot)
 def trainer(u,t):
  z,w,y=profile([[-5.6,.3,6],[-5.35,3.5,9],[-3.4,4.86,11.1],[1,5.25,11.8],[5,5.1,11.1],[8,5.32,9.03],[12,5.7,6.9],[16,5.76,5.42],[19,4.92,4.7],[20.8,2.58,3.72],[21,.15,2.1]],t)
  return [S*(18.55+.035*z)+w*cos(pi*u),1.76+(y-1.76)*sin(pi*u)**.64,z]
 grid('Trainers',rubber,36,62,trainer,foot,False)
 for i in range(6):
  t=.488+.055*i
  sweep('Laces',welt,[np.array(trainer(u,t+.014*sin(u*pi*3)))+[0,.155,0] for u in np.linspace(.33,.67,19)],.17,foot)
 for u in [.29,.71]:
  sweep('Laces',leather,[trainer(u,t) for t in np.linspace(.25,.83,32)],.125,foot)
import bmesh
for name,(P,F,ws,us,ms,idx) in parts.items():
 me=B.data.meshes.new(name);me.from_pydata(P,[],F);o=B.data.objects.new(name,me);sc.collection.objects.link(o)
 for m in ms:me.materials.append(m)
 uv=me.uv_layers.new()
 for i,f in enumerate(me.polygons):
  f.use_smooth=True;f.material_index=idx[i]
  for j,st in zip(f.loop_indices,us[i]):uv.data[j].uv=st
 vg={}
 for i,w in enumerate(ws):
  w=dict(sorted(w.items(),key=lambda kv:-kv[1])[:4])
  for b,r in w.items():
   if r<=0:continue
   if b not in vg:vg[b]=o.vertex_groups.new(name=b)
   vg[b].add([i],r/sum(w.values()),'REPLACE')
 bm=bmesh.new();bm.from_mesh(me)
 if name=='Body':bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=.00001)
 bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]);bm.to_mesh(me);bm.free()
 if name in ['Shirt','Sleeves','Collar','Straps','Trousers']:
  m=o.modifiers.new('Fabric edge','SOLIDIFY');m.thickness=.0024;m.offset=0
 if name=='Body':
  m=o.modifiers.new('Smooth skin','SUBSURF');m.levels=m.render_levels=1
 o.parent=rig;m=o.modifiers.new('Skeleton','ARMATURE');m.object=rig
for S,s in [(1,'.L'),(-1,'.R')]:
 for n,vec in [('Arm',[S*.258,-1,-.093+S*.048]),('Forearm',[S*-.026,-1,.26+S*.07]),('Hand',[-S*.11,-1,.16])]:
  p=rig.pose.bones[n+s];M=p.matrix.copy();p.matrix=Matrix.Translation(M.translation)@p.vector.rotation_difference(xyz(vec)).to_matrix().to_4x4()@M.to_3x3().to_4x4();B.context.view_layer.update()
for S,s in [(1,'.L'),(-1,'.R')]:
 for i in range(2,6):
  for j in range(1,4):
   p=rig.pose.bones['finger%d-%d'%(i,j)+s]
   p.rotation_mode='XYZ'
   p.rotation_euler.rotate_axis('Z',S*.095)
for m in B.data.materials:m.use_backface_culling=False
high=max(p.co.z for o in sc.objects if o.type=='MESH' for p in o.data.vertices)
rig.scale=(1.7/high,)*3
print('HEIGHT',high)
sc.unit_settings.system='METRIC'
full=B.data.meshes.new('Body topology');full.from_pydata([xyz(p) for p in v],[],body)
src=B.data.objects.new('Anatomy source (hidden under clothes)',full);sc.collection.objects.link(src);src.parent=rig
src.hide_viewport=True;src.hide_render=True;src.hide_set(True)
B.ops.file.pack_all();B.ops.wm.save_as_mainfile(filepath=os.path.abspath('Character.blend'),compress=True)
B.ops.export_scene.gltf(filepath=os.path.abspath('Character.glb'),use_visible=True,export_apply=True,export_animations=False,export_rest_position_armature=False)
