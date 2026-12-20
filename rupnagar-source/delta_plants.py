"""Run with Blender 4.3.2. Z up, metres. Game uses the same texture atlases."""
import bpy,os,math,random
from math import sin,cos,pi
from mathutils import Vector as V
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
def material(name,filename=None,col=(.29,.42,.079,1)):
    m=bpy.data.materials.new(name);m.use_nodes=True
    n=m.node_tree.nodes;bs=n.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=col
    bs.inputs['Roughness'].default_value=.76
    if filename:
        im=n.new('ShaderNodeTexImage');im.image=bpy.data.images.load(os.path.abspath(filename));im.location=(-490,100)
        m.node_tree.links.new(im.outputs[0],bs.inputs['Base Color'])
        if filename.endswith('.png'):m.node_tree.links.new(im.outputs[1],bs.inputs['Alpha'])
    return m
bark=material('Bark','../bark_brown_01_diff.jpg')
leaf=material('Evergreen','public/delta-leaves.png')
spray=material('Pinnate','public/delta-spray.png')
green=material('Rice');straw=material('Panicle',col=(.66,.424,.082,1))
up=V((0,0,1));O=V((0,0,0))
def polar(a):return V((cos(a),sin(a),0))
class Batch:
    def __init__(s):
        s.p=[];s.faces=[];s.uv=[];s.tint=[]
    def vert(s,point,u,t,c=1):
        s.p.append(point);s.uv.append((u,t));s.tint.append((c,c,c,1))
        return len(s.p)-1
    def surface(s,pts,N,fun):
        for j,p in enumerate(pts):
            for i in range(N+1):
                k=s.vert(*fun(i/N,j,p))
                if i*j:s.faces.append((k-N-2,k-N-1,k,k-1))
    def object(s,name,m):
        mesh=bpy.data.meshes.new(name);mesh.from_pydata(s.p,[],s.faces);mesh.update()
        uv=mesh.uv_layers.new()
        for loop in mesh.loops:uv.data[loop.index].uv=s.uv[loop.vertex_index]
        col=mesh.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
        for i,c in enumerate(s.tint):col.data[i].color=c
        for poly in mesh.polygons:poly.use_smooth=True
        o=bpy.data.objects.new(name,mesh);scene.collection.objects.link(o);mesh.materials.append(m)
        return o
    def limb(s,pts,radii,N=6):
        axis=(pts[-1]-pts[0]).normalized()
        a=axis.orthogonal().normalized();b=axis.cross(a)
        def point(t,j,p):
            k=t*2*pi
            r=radii[j]*(1+.092*sin(3*k+2.1*j/len(pts))+.043*cos(5*k+.3*j))
            return p+(a*cos(k)+b*sin(k))*r,t,(p-pts[0]).length*.64,.8+.15*cos(k)
        s.surface(pts,N,point)
def export(objects,name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objects:o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.abspath('public/'+name+'.glb'),use_selection=True,export_materials='NONE',export_apply=True)
def tree(spec,v):
    rng=random.Random(spec+str(v));r=rng.uniform
    A,B=Batch(),Batch()
    jack=spec=='Jackfruit';fig=spec=='Banyan';neem=spec=='Neem';small=spec=='Bush'
    width=2.98 if jack else 5.1 if fig else 3.98
    def axis(t):return V((.26*sin(4*t+v)-.26*sin(v),.18*sin(t*5),t*8))
    trunk=[axis(j/12)for j in range(13)]
    trunk[0].z=-.18
    A.limb(trunk,[(.39 if fig else .278)*(1-j/14)**.76*(1.58 if j==0 else 1)for j in range(13)],13)
    for j in range(10):
        D=polar(j*2.4)
        A.limb([axis(.075),D*.35+up*.22,D*.77+up*.06,D*r(1,1.65)-up*.14],[.13,.15,.091,.018])
    for j in range(14):
        base=axis(.27+j*.046);D=polar(j*2.4+v*.58+r(-.17,.17))
        extent=(1-(j/16)**3)*width*r(.66,1.1)
        end=base+D*extent+up*r(.67,1.83)
        elbow=base+(end-base)*.52+polar(j*2.4+1.48)*r(-.52,.48)-up*.22
        A.limb([base,elbow,end],[.133-.005*j,.086,.021],7)
        if fig and j<6:
            p=elbow.lerp(end,.66)
            for k in range(4):
                q=p+D*(k*.064);h=q.z if k==0 else r(.52,q.z*.86)
                A.limb([q,q+polar(k)*.066-up*h*.44,q-up*h],[.058,.036,.051] if k==0 else [.021,.013,.005],5)
        for l in range(7):
            p=elbow.lerp(end,l/7);angle=j*2.4+(1 if l%2 else -1)*r(.35,1.62)
            mid=p+polar(angle)*r(.43,1.33)+up*r(-.64,1.32)
            A.limb([p,p.lerp(mid,.56)+up*.13,mid],[.042,.023,.007],4)
            for f in range(5):
                a=angle+f*2.4
                tip=mid+polar(a)*r(.36,.93)+up*r(-.4,.62)
                A.limb([mid,tip],[.012,.003],3)
                for n in range(4 if neem else 12):
                    ang=a+n*2.4;rad=polar(ang)
                    start=mid.lerp(tip,.38+.62*n/(4 if neem else 12))
                    length=r(.55,.92)if neem else r(.41,.69)
                    reach=rad*length;side=polar(ang+pi/2)*length*(.58 if neem else .26 if fig or jack else .196)
                    droop=r(-.76,.38) if not jack else r(-.31,.66)
                    gain=r(.55,1.13)*(.63+max(0,start.z)*.042)
                    def blade(u,k,t):
                        point=start+reach*t+side*(u*2-1)+up*length*(.58*t*(1-t)+droop*t)
                        return point,u if neem else .158+u*.19,1-t*.47 if neem else .526+t*.468,gain*(.81+.19*t)
                    B.surface([0,.52,1],1,blade)
    return [A.object(spec+str(v)+'Wood',bark),B.object(spec+str(v)+'Leaf',spray if neem else leaf)]
trees=[]
for i,spec in enumerate(['Mango','Jackfruit','Banyan','Neem','Bush']):
    for v in range(2):
        pair=tree(spec,v);trees+=pair
        for o in pair:o.location=(i*13,v*13,0)
export(trees,'delta-canopy')
# A live Geometry Nodes profile over tapered, leaning grass centre lines.
def tuft(name,seed,H,n,rad):
    rand=random.Random(seed).uniform
    c=bpy.data.curves.new(name,'CURVE');c.dimensions='3D'
    for k in range(n):
        angle=k*2.399;start=polar(angle)*rand(.01,rad)
        span=polar(angle+rand(-.6,.6))*rand(.07,.32)*H**.5
        s=c.splines.new('POLY');s.points.add(4)
        h=H*rand(.59,1.17)
        for j,p in enumerate(s.points):
            t=j/4
            p.co=(*(start+t*t*span+up*h*(t-.31*t**3)),1)
            p.radius=(1-t**1.7)*.94+.018
            p.tilt=angle+t*.8
    o=bpy.data.objects.new(name,c);scene.collection.objects.link(o)
    mod=o.modifiers.new('Tapered ribbons','NODES')
    g=bpy.data.node_groups.new(name+' profile','GeometryNodeTree');mod.node_group=g
    g.interface.new_socket(name='Geometry',in_out='INPUT',socket_type='NodeSocketGeometry')
    g.interface.new_socket(name='Geometry',in_out='OUTPUT',socket_type='NodeSocketGeometry')
    src=g.nodes.new('NodeGroupInput');out=g.nodes.new('NodeGroupOutput')
    shape=g.nodes.new('GeometryNodeCurvePrimitiveLine')
    shape.inputs['Start'].default_value=(-.009,0,0);shape.inputs['End'].default_value=(.009,0,0)
    gen=g.nodes.new('GeometryNodeCurveToMesh')
    g.links.new(src.outputs[0],gen.inputs[0]);g.links.new(shape.outputs[0],gen.inputs[1]);g.links.new(gen.outputs[0],out.inputs[0])
    shape.location=(-260,-150);src.location=(-260,100);out.location=(240,0)
    c.materials.append(green)
    return o
plants=[tuft('Short',19,.23,11,.092),tuft('Tall',26,.57,15,.119),tuft('Dry',21,.32,8,.11),tuft('Dhan',29,1.22,11,.089)]
A=Batch()
for i in range(3):
    a=polar(2.4*i);pts=[up*.45,up*.87+a*.045,up*.94+a*.13,up*.89+a*.21]
    A.limb(pts,[.006,.006,.005,.003],3)
    for j in range(5):
        p=pts[2].lerp(pts[3],j/5)
        A.limb([p,p+.031*polar(4*j)-up*.032,p+.036*polar(4*j)-up*.075],[.003,.011,.002],3)
plants.append(A.object('Grain',straw))
for v in range(2):
    A=Batch()
    for i in range(22):
        def leafpoint(u,j,t):
            w=.51*sin(pi*t)**.62
            x=(u-.5)*2
            return V((x*w,.5*t-.93*t*t-.115*abs(x)*w,t-.04*x*x*w+(.016+.013*v)*(i%4)*x*x)),u,t,.56+.43*t+.09*sin(9*u)
        A.surface([i/22,(i+1)/22],4,leafpoint)
    plants.append(A.object('Banana'+str(v),green))
    A=Batch()
    for side in [-1,1]:
        for i in range(40):
            t=i*.023+.04;D=polar(i*4)
            def tip(u,j,s):
                w=(.155+.043*cos(i*32+v))*(sin(pi*t)**.55)
                return V((s*side*w,.61*t-(.91+.08*v)*t*t-.17*s*s+.018*sin(s*pi),t+.112*s+(u-.5)*.038*(1-s*.98))),u,t,.62+.33*sin(pi*t)
            A.surface([0,.5,1],1,tip)
    A.limb([V((0,.61*t-(.91+.08*v)*t*t,t))for t in [i/16 for i in range(17)]],[.014-.0008*i for i in range(17)],4)
    plants.append(A.object('Frond'+str(v),green))
for i,o in enumerate(plants):o.location=(i*2,-7,0)
export(plants,'delta-blades')
scene.world=bpy.data.worlds.new('Monsoon');scene.world.use_nodes=True
scene.world.node_tree.nodes.get('Background').inputs[0].default_value=(.71,.82,.92,1)
scene.world.node_tree.nodes.get('Background').inputs[1].default_value=.84
bpy.ops.object.light_add(type='SUN',location=(-6,-5,8));lamp=bpy.context.object
lamp.data.energy=2.5;lamp.data.angle=.155;lamp.rotation_euler=(-lamp.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add();scene.camera=bpy.context.object
scene.camera.location=(6,-21,6);scene.camera.rotation_euler=(V((0,0,4.55))-scene.camera.location).to_track_quat('-Z','Y').to_euler()
scene.render.engine='CYCLES';scene.cycles.use_denoising=False;scene.cycles.samples=6
scene.render.resolution_x=700;scene.render.resolution_y=540;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='JPEG'
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('Delta-Nursery.blend'),compress=True)
scene.render.filepath=os.path.abspath('proof/nature2/blender.jpg')
bpy.ops.render.render(write_still=True)
