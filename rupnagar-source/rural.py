"""blender -b -t 2 -P rural.py. Dimensions in metres, Y up after export."""
import bpy,math,os
from math import sin,cos,pi
bpy.ops.wm.read_factory_settings(use_empty=True)
def grid(name,n,m,point,uv,wrap=False):
    verts=[];faces=[]
    for j in range(m+1):
        for i in range(n+1):
            x,y,z=point(i,j)
            verts.append((x,-z,y))
            if i and j:
                k=len(verts)-1
                faces.append((k-n-2,k-1,k,k-n-1))
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces)
    mesh.update()
    channel=mesh.uv_layers.new()
    for loop in mesh.loops:
        j,i=divmod(loop.vertex_index,n+1)
        channel.data[loop.index].uv=uv(i,j)
    for face in mesh.polygons: face.use_smooth=True
    obj=bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(obj)
# Rolled sheet with a folded drip edge, 76 mm pitch.
def tin(i,j):
    x=i/640
    return ((x-.5)*6.08,.013*cos(i*pi/4)+.002*sin(i*.13)-(.032 if j==2 else 0),[-1.37,1.37,1.362][j])
grid('Galvanized',640,2,tin,lambda i,j:(i/160,[0,1.4,1.42][j]))
def radial(name,profile,N):
    def lathe(i,j):
        r,h=profile[j]; a=2*pi*i/N
        return r*cos(a),h,r*sin(a)
    grid(name,N,len(profile)-1,lathe,lambda i,j:(i/N,profile[j][1]*1.7))
radial('Kolshi',[(.074,0),(.095,.01),(.154,.092),(.17,.16),(.159,.21),(.125,.26),(.077,.29),(.069,.32),(.086,.34),(.094,.35),(.088,.36),(.073,.358),(.061,.33),(.053,.293),(.121,.236),(.149,.158),(.075,.025),(0,.024)],24)
profile=[(.048,0)]
for j in range(7):
    h=.24+.35*j+.024*sin(j*3)
    r=.046-j*.001
    profile.extend([(r,h-.017),(r+.005,h-.005),(r+.005,h+.004),(r,h+.014)])
radial('Bansh',profile+[(.039,2.58)],10)
# Mortised frame and tilted through-louvres, origin centred on the existing casement.
def joinery(name,boards):
    from mathutils import Vector, Matrix
    from itertools import product
    vs=[];fs=[];uv=[]
    for x,y,z,w,h,d,tilt in boards:
        rot=Matrix.Rotation(tilt,3,'Y')
        base=len(vs)
        for i,j,k in product((-.5,.5),repeat=3):
            vs.append(rot @ Vector((i*w,-k*d,j*h))+Vector((x,-z,y)))
        for corners,L,S in [((0,1,3,2),d,h),((4,6,7,5),h,d),((0,4,5,1),w,d),((2,3,7,6),d,w),((0,2,6,4),h,w),((1,5,7,3),w,h)]:
            fs.append(tuple(base+i for i in corners))
            uv.extend([(x,y),(x+L,y),(x+L,y+S),(x,y+S)])
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(vs,[],fs)
    mesh.update()
    channel=mesh.uv_layers.new()
    for l in mesh.loops:channel.data[l.index].uv=uv[l.index]
    obj=bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(obj)
    bevel=obj.modifiers.new('Worn arrises','BEVEL')
    bevel.width=.0028
    bevel.segments=1
    bevel.harden_normals=True
joinery('Shutter',[(0,0,s*.233,.069,1.4,.064,0) for s in (-1,1)]
    +[(0,s*.653,0,.069,.094,.406,0) for s in (-1,1)]
    +[(0,0,0,.07,.072,.406,0)]
    +[(0,s*(.068+j*.063),0,.074,.019,.408,.87) for j in range(9) for s in (-1,1)])
radial('Baluster',[(.034,0),(.034,.08),(.025,.086),(.025,.108),(.034,.118),(.028,.136),(.016,.21),(.024,.26),(.024,.274),(.018,.29),(.017,.38),(.029,.49),(.033,.51),(.023,.54),(.023,.56),(.034,.58),(.034,.65)],10)

# Pinnate spray. Individually folded leaflets alternate along a curved rachis.
def areca():
    import random
    rand=random.Random(716)
    vs=[];fs=[];uv=[];tints=[]
    def point(x,y,z,c):
        vs.append((x,-z,y));uv.append((x+.5,z));tints.append((c*.84,c,c*.68,1))
        return len(vs)-1
    def spine(t):return .71*t-1.14*t*t
    for j in range(21):
        t=j/20
        for s in [-1,1]:
            k=point(s*(.013-.011*t),spine(t),t,1.22)
        if j:fs.append((k-3,k-1,k,k-2))
    for s in (-1,1):
        for j in range(32):
            t=.075+j*.028+rand.random()*.011
            length=(.13+rand.random()*.092)*sin(t*pi)**.6
            fall=.055+.11*rand.random()
            c=rand.uniform(.59,1.12)
            for k in range(3):
                a=k/2
                for b in [-1,0,1]:
                    v=point(s*a*length,spine(t)-fall*a*a+.025*a-(.012 if b else 0),t+a*(.066+.048*t)+b*(.016-.014*a*a),c*(1+.12*b))
                    if k and b!=-1:fs.append((v-4,v-3,v,v-1))
    mesh=bpy.data.meshes.new('Areca')
    mesh.from_pydata(vs,[],fs);mesh.update()
    channel=mesh.uv_layers.new()
    for l in mesh.loops:channel.data[l.index].uv=uv[l.vertex_index]
    rgb=mesh.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
    for i,color in enumerate(tints):rgb.data[i].color=color
    bpy.context.collection.objects.link(bpy.data.objects.new('Areca',mesh))
areca()

bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('Rural.blend'))
bpy.ops.export_scene.gltf(filepath=os.path.abspath('public/rural-kit.glb'),export_format='GLB',export_yup=True)
