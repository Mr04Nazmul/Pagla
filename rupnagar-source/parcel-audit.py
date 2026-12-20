"""Independent geometric acceptance checks for the generated expansion."""
import json,math,itertools,collections
from shapely.geometry import LineString,Polygon,Point
p=json.load(open('parcels.json'))
l=json.load(open('layout.json'))
roads={r['id']:LineString(r['points']) for r in l['roads']}
existing=[Polygon(t['parcel']) for t in l['buildings']]
trees={t['id']:p['moved'].get(t['id'],[t['x'],t['z']]) for t in json.load(open('planting.json'))}
trees.update({t['id']:[t['x'],t['z']] for t in p['trees']})
from shapely.strtree import STRtree
index=STRtree([Point(*v) for v in trees.values()])
boxes=[]
for s in p['sites']:
 x,z,a,w,d=s['x'],s['z'],s['a'],s['w']/2,s['d']/2
 def at(u,v):return (x+math.cos(a)*u+math.sin(a)*v,z+math.cos(a)*v-math.sin(a)*u)
 b=Polygon([at(i,j) for i,j in [(-w,-d),(-w,d),(w,d),(w,-d)]])
 assert not any(b.intersects(f) for f in existing+boxes),s
 assert roads[s['street']].distance(Point(s['access'][1]))<.002
 assert math.dist(at(0,d),s['access'][0])<.002
 if s['kind'] in ['home','shop']:
  u=2 if s['kind']=='shop' else 0
  corridor=LineString([at(u,-.5),at(u,math.dist((x,z),s['access'][1]))]).buffer(.65)
  assert not len(index.query(corridor,predicate='intersects')),s
 boxes.append(b)
print('New lots',len(boxes),collections.Counter(s['kind'] for s in p['sites']))
print('Existing lots',len(existing),'Tree records',len(trees))
print('Minimum new lot separation',min(a.distance(b) for a,b in itertools.combinations(boxes,2)))
