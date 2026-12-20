"""Run in Blender. World coordinates are X, -Z, elevation."""
import bpy,json,os,math
from math import sin,cos,hypot,ceil,pi
from mathutils import Vector
from mathutils.geometry import interpolate_bezier,intersect_line_line_2d
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
L=json.load(open('layout.json'));P=json.load(open('parcels.json'))
locks=[s['access'][-1] for s in L['buildings']+P['sites']]
trees=[P['moved'].get(t['id'],[t['x'],t['z']]) for t in json.load(open('planting.json'))+P['trees']]
segments=[(Vector(a),Vector(b)) for r in L['roads'] for a,b in zip(r['points'],r['points'][1:])]
for i,(a,b) in enumerate(segments):
    for c,d in segments[:i]:
        hit=intersect_line_line_2d(a,b,c,d)
        if hit is not None:locks.append(hit)
def fade(t):
    t=max(0,min(1,t));return t*t*(3-2*t)
def material(name,file):
    m=bpy.data.materials.new(name);m.use_nodes=True
    t=m.node_tree.nodes.new('ShaderNodeTexImage')
    t.image=bpy.data.images.load(os.path.abspath('../market/'+file+'.jpg'))
    m.node_tree.links.new(t.outputs[0],m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
    return m
mats={k:material(k,v)for k,v in [('asphalt','asphaltdiff'),('brick','brickc'),('earth','earthc')]}
paths={};surfaces=[]
for idx,r in enumerate(L['roads']):
    name=r['id'];w=r['width']
    data=bpy.data.curves.new('Alignment '+name,'CURVE');data.dimensions='3D'
    ob=bpy.data.objects.new('Guide '+name,data);bpy.context.collection.objects.link(ob)
    deck=[p['points']for p in L['bridges']if p['road']==name]
    controls=[];points=r['points']
    for (x,z),(u,v) in zip(points,points[1:]):
        length=hypot(u-x,v-z);dx=(u-x)/length;dz=(v-z)/length
        count=ceil(length/6)
        fixed=[(a,b)for a,b in locks if min(x,u)-18<a<max(x,u)+18 and min(v,z)-18<b<max(v,z)+18]
        near=[(a,b)for a,b in trees if min(x,u)-12<a<max(x,u)+12 and min(v,z)-12<b<max(v,z)+12]
        for j in range(count):
            t=j*length/count;X=x+t*dx;Z=z+t*dz
            gap=min([t,length-t]+[hypot(a-X,b-Z)for a,b in fixed])
            safe=min([10]+[hypot(a-X,b-Z)-w*.5-.9 for a,b in near])
            amp=min(max(0,safe)*.7,3.55 if name=='paddy' else 1.52 if r['material']=='earth' else .94)
            if any(a[0]-12<X<b[0]+12 for a,b in deck) or name in ('trunk','bazaar-cross','wetland'):amp=0
            drift=amp*fade((gap-4)/14)*sin(t*.095+idx*1.2)
            controls.append((Vector((X-dz*drift,-Z-dx*drift,2.081+w*.008+idx*.0002)),j==0))
    controls.append((Vector((u,-v,controls[0][0].z)),True))
    sp=data.splines.new('BEZIER');sp.bezier_points.add(len(controls)-1)
    for j,(p,(co,lock)) in enumerate(zip(sp.bezier_points,controls)):
        p.co=co;p.handle_left_type=p.handle_right_type='FREE'
        prev=controls[max(0,j-1)][0];nxt=controls[min(j+1,len(controls)-1)][0]
        p.handle_left=co-(co-prev)/3 if lock else co-(nxt-prev)/6
        p.handle_right=co+(nxt-co)/3 if lock else co+(nxt-prev)/6
    line=[]
    for a,b in zip(sp.bezier_points,sp.bezier_points[1:]):
        line.extend(interpolate_bezier(a.co,a.handle_right,b.handle_left,b.co,6)[:-1])
    line.append(sp.bezier_points[-1].co.copy())
    paths[name]=[[round(p.x,3),round(-p.y,3)]for p in line[::5]]
    vertices=[];faces=[];uv=[];dist=0
    for j,p in enumerate(line):
        if j:dist+=(p-line[j-1]).length
        tangent=(line[min(j+1,len(line)-1)]-line[max(j-1,0)]).normalized()
        side=Vector((-tangent.y,tangent.x,0))
        for i in range(9):
            lateral=i/4-1
            vertex=p+side*(w*lateral*.5)
            vertex.z-=.024*lateral*lateral
            if r['material']=='earth':
                vertex.z+=.009*sin(dist*1.12+lateral)*cos(dist*.39)-.015*(i in (2,6))
            uv.append((i*w/24,dist/3))
            k=len(vertices);vertices.append(vertex)
            if i and j:faces.append((k-10,k-1,k,k-9))
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(vertices,[],faces);mesh.update()
    layer=mesh.uv_layers.new()
    for loop in mesh.loops:layer.data[loop.index].uv=uv[loop.vertex_index]
    for f in mesh.polygons:f.use_smooth=True
    o=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(o)
    mesh.materials.append(mats[r['material']]);o.select_set(True);surfaces.append(o)
json.dump(paths,open('alignments.json','w'),separators=(',',':'))
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('Alignments.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=os.path.abspath('public/lanes.glb'),use_selection=True,export_materials='NONE')
