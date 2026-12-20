import math,json
from pathlib import Path
layout=json.load(open('layout.json'))
curves=json.load(open('alignments.json'))
def distance(p,a,b):
    dx=b[0]-a[0];dz=b[1]-a[1]
    t=max(0,min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz)))
    return math.dist(p,(a[0]+t*dx,a[1]+t*dz))
def gap(p,path):return min(distance(p,a,b)for a,b in zip(path,path[1:]))
results={}
for road in layout['roads']:
    name=road['id']; pts=curves[name]
    old=road['points']
    assert all(gap(v,pts)<.003 for v in old)
    results[name]=round(max(gap(v,old)for v in pts),3)
    for bridge in layout['bridges']:
        if bridge['road']==name:
            for p in bridge['points']:
                assert gap(p,pts)<.05,(name,p,gap(p,pts))
print('maximum horizontal displacement (m)',results)
