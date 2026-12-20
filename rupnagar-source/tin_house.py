"""Blender 4.3. Run from player-source. Local origin at parcel grade."""
import bpy, math, os, random
from math import sin,cos,pi
from mathutils import Vector
from pathlib import Path
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
def v(x,y,z):return Vector((x,-z,y))
def finish(name,kind):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    nodes=m.node_tree.nodes
    bs=nodes.get('Principled BSDF')
    def link(a,out,b,inp):m.node_tree.links.new(a.outputs[out],b.inputs[inp])
    def tex(part,y):
        n=nodes.new('ShaderNodeTexImage')
        n.image=bpy.data.images.load(os.path.abspath('../market/'+kind+part+'.jpg'),check_existing=True)
        if part!='c':n.image.colorspace_settings.name='Non-Color'
        n.location=(-1050,y)
        return n
    base=tex('c',500)
    norm=tex('n',100)
    arm=tex('arm',-270)
    height=tex('h',-620)
    split=nodes.new('ShaderNodeSeparateColor');split.location=(-690,-280)
    link(arm,'Color',split,0)
    link(split,1,bs,'Roughness')
    link(split,2,bs,'Metallic')
    blend=nodes.new('ShaderNodeMixRGB');blend.blend_type='MULTIPLY';blend.inputs[0].default_value=.73;blend.location=(-340,420)
    link(base,0,blend,1);link(split,0,blend,2);link(blend,0,bs,'Base Color')
    normal=nodes.new('ShaderNodeNormalMap');normal.location=(-700,50)
    link(norm,0,normal,'Color')
    bump=nodes.new('ShaderNodeBump');bump.location=(-410,-110);bump.inputs['Distance'].default_value=.006
    link(normal,0,bump,'Normal');link(height,0,bump,'Height');link(bump,0,bs,'Normal')
    return m
finishes={k:finish(k,s) for k,s in [('Cladding','sheet'),('Seam','sheet'),('Joinery','plank'),('Masonry','brick'),('Footing','lime'),('Yard','earth')]}
class Surface:
    def __init__(self):
        self.v=[];self.f=[];self.uv=[]
    def quad(self,coords,uv):
        offset=len(self.v)
        self.v.extend(coords);self.f.append(tuple(range(offset,offset+4)));self.uv.extend(uv)
    def build(self,name,material):
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata(self.v,[],self.f);mesh.update()
        uv=mesh.uv_layers.new()
        for l in mesh.loops:uv.data[l.index].uv=self.uv[l.vertex_index]
        obj=bpy.data.objects.new(name,mesh)
        scene.collection.objects.link(obj)
        obj.data.materials.append(finishes[material]);return obj
    def rail(self,a,b,w,h):
        # Octagonal cross section with dressed corners along the timber grain.
        a=v(*a);b=v(*b);axis=(b-a).normalized()
        normal=axis.cross(Vector((0,0,1)) if abs(axis.z)<.9 else Vector((1,0,0))).normalized()
        cross=axis.cross(normal)
        profile=[normal*x*w+cross*y*h for x,y in [(-.43,-.5),(.43,-.5),(.5,-.43),(.5,.43),(.43,.5),(-.43,.5),(-.5,.43),(-.5,-.43)]]
        for i,p in enumerate(profile):
            q=profile[i-1];u=(a-b).length/2;t=(p-q).length/2
            self.quad([a+q,a+p,b+p,b+q],[(0,0),(0,t),(u,t),(u,0)])
        for end in [a,b]:
            for i in range(1,7,2):
                self.quad([end+profile[j] for j in [0,i,i+1,i+2]],[(0,0),(w,0),(w,h),(0,h)])
def shell(detail):
    roof=Surface();wall=Surface();frame=Surface()
    def sheet(m,width,fn,depth):
        N=round(width/.078)*5 if detail else 6
        def edge(i):
            s=i/N
            corr=.012*cos(i*2*pi/5) if detail else 0
            return [v(*fn(s,t,corr)) for t in [0,1]]
        a=edge(0)
        for j in range(1,N+1):
            b=edge(j)
            u=(j-1)*width/(N*2.2);du=width/(N*2.2);dy=depth/2.2
            m.quad([a[0],b[0],b[1],a[1]],[(u,0),(u+du,0),(u+du,dy),(u,dy)])
            a=b
    for side in [-1,1]:
        # Open door, true window openings and overlapping gable sheets
        for lo,hi,y,d in [(.69,1.69,.135,3),(1.69,4.22,.135,.88),(1.69,4.22,2.375,.76)]:
            sheet(wall,hi-lo,lambda s,t,c:(side*(lo+s*(hi-lo)),y+d*t,.748+c),d)
        sheet(wall,6.2,lambda s,t,c:(side*(4.24+c),.135+t*(3+1.43*(1-abs(2*s-1))),s*6.2-5.5),4.5)
        sheet(roof,9.45,lambda s,t,c:((s-.5)*9.45,4.595-1.496*t+c,-2.4+side*3.62*t),3.98)
        frame.rail((-4.68,3.045,-2.4+side*3.59),(4.68,3.045,-2.4+side*3.59),.082,.147)
        for end in [-1,1]:
            frame.rail((end*4.65,4.53,-2.4),(end*4.65,3.04,-2.4+side*3.62),.13,.148)
            frame.rail((end*4.25,.11,-2.4+side*3.1),(end*4.25,3.13,-2.4+side*3.1),.12,.12)
        frame.rail((side*.69,.14,.775),(side*.69,2.34,.775),.083,.103)
        for x in [1.69,4.17]:
            frame.rail((side*x,1,.775),(side*x,2.41,.775),.09,.11)
        for z in [-5.3,-3.97,-2.4,-.83,.46]:
            frame.rail((side*4.277,.14,z),(side*4.277,3.09,z),.048,.071)
        for y in [.26,2.98]:
            frame.rail((side*4.29,y,-5.5),(side*4.29,y,.7),.058,.085)
    sheet(wall,8.44,lambda s,t,c:((s-.5)*8.44,.135+t*3,-5.55+c),3)
    sheet(wall,1.38,lambda s,t,c:((s-.5)*1.38,2.335+t*.8,.748+c),.8)
    frame.rail((-.75,2.34,.78),(.75,2.34,.78),.11,.09)
    for i in range(10):
        x=(i-4.5)*.974
        for side in [-1,1]:
            frame.rail((x,4.52,-2.4),(x,3.03,-2.4+side*3.62),.058,.114)
    for s in [-1,1]:
        roof.quad([v(-4.76,4.53,-2.4+s*.22),v(4.76,4.53,-2.4+s*.22),v(4.76,4.66,-2.4),v(-4.76,4.66,-2.4)],[(0,0),(4,0),(4,.12),(0,.12)])
    return [g.build(k,k) for k,g in [('Seam',roof),('Cladding',wall),('Joinery',frame)]]
def export(objects,name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objects:o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.abspath('public/'+name+'.glb'),export_format='GLB',use_selection=True,export_materials='NONE',export_yup=True)
low=shell(False)
export(low,'tin-homestead-far')
for o in low:bpy.data.objects.remove(o,do_unlink=True)
high=shell(True)
export(high,'tin-homestead')
# Editable assembly for checking the fitted architectural shell. Keep the kit
# pieces separate in the scene, just like their runtime instance transforms.
with bpy.data.libraries.load(os.path.abspath('Rural.blend')) as (source,link):
    link.objects=list(source.objects)
parts={o.name:o for o in link.objects}
def fit(name,x,y,z,rx=0,ry=0,scale=(1,1,1),mat='Joinery'):
    o=parts[name].copy();scene.collection.objects.link(o)
    o.location=v(x,y,z);o.rotation_euler=(rx,0,ry);o.scale=scale
    if not o.data.materials:o.data.materials.append(finishes[mat])
    return o
fit('Galvanized',0,2.945,1.77,.16,scale=(9.14/6.08,2.45/2.74,1),mat='Seam')
floor=Surface();wood=Surface();foot=Surface()
for i in range(4):
    for j in range(14):
        shift=.135*(i%2)
        x=-4.43+j*.632+shift
        foot.rail((x,-.095+i*.06,3.0),(x+.623,-.095+i*.06,3.0),.21,.058)
floor.rail((-4.47,.01,-1.4),(4.47,.01,-1.4),8.64,.25)
floor.rail((-1.27,.023,3.27),(1.27,.023,3.27),.54,.12)
for a in [-1,1]:
    x=a*3.99
    wood.rail((x,.135,2.5),(x,2.8,2.5),.13,.13)
    wood.rail((x,2.09,2.5),(x-a*.63,2.71,2.5),.08,.08)
    for j in range(2):wood.rail((x,.285+.64*j,2.5),(a*1.04,.285+.64*j,2.5),.08,.09)
    for j in range(9):fit('Baluster',a*(1.04+2.95*j/9),.27,2.5)
    for j in range(-6,7):
        t=a*2.955+j*.172
        wood.rail((t,1.02,.766),(t,2.39,.766),.029,.029)
    for b in [-1,1]:fit('Shutter',a*2.955+b*1.088,1.695,.98,ry=b*.31)
    wood.rail((a*1.64,1,.76),(a*4.22,1,.76),.24,.091)
for i in range(6):
    wood.rail((.65,.136,.668-.194*i),(.65,2.317,.668-.194*i),.19,.056)
wood.rail((-4.57,2.694,2.97),(4.57,2.694,2.97),.105,.145)
for i in range(11):
    x=-4.36+i*.872
    wood.rail((x,3.061,.59),(x,2.69,2.94),.056,.075)
wood.build('Veranda','Joinery');floor.build('Plinth','Footing');foot.build('Brickwork','Masonry')
for j in range(2):fit('Kolshi',-3.55+j*.36,.136,2.12,scale=(1-j*.22,)*3,mat='Masonry')
earth=Surface()
earth.quad([v(-30,-.01,30),v(30,-.01,30),v(30,-.01,-30),v(-30,-.01,-30)],[(0,0),(18,0),(18,18),(0,18)])
earth.build('Earth','Yard')
scene.world=bpy.data.worlds.new('Daylight');scene.world.use_nodes=True
bg=scene.world.node_tree.nodes.get('Background')
bg.inputs[0].default_value=(.67,.79,1,1);bg.inputs[1].default_value=.8
bpy.ops.object.light_add(type='SUN',location=v(-4,7,6))
sun=bpy.context.object;sun.data.energy=2.7;sun.data.angle=.145
sun.rotation_euler=(-sun.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add();scene.camera=bpy.context.object
scene.camera.data.lens=33;scene.render.engine='CYCLES';scene.cycles.samples=14
scene.render.resolution_x=960;scene.render.resolution_y=562;scene.render.resolution_percentage=100
scene.cycles.use_denoising=False
scene.render.image_settings.file_format='JPEG';scene.render.image_settings.quality=95
bpy.ops.file.pack_all()
for label,eye,target in [('house',(7,4.8,13),(0,2,-.5)),('side',(-8,2.8,6),(-3.5,2,-.5)),('roof',(4,12,6),(0,2,-1.2))]:
    scene.camera.location=v(*eye)
    scene.camera.rotation_euler=(v(*target)-v(*eye)).to_track_quat('-Z','Y').to_euler()
    scene.render.filepath=os.path.abspath('proof/rural/blender-'+label+'.jpg')
    if label=='house':bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('Tin-Homestead.blend'))
    bpy.ops.render.render(write_still=True)
