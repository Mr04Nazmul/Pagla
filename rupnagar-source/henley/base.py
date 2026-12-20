import numpy as np,json,math
from math import *
v=[];groups={};uv=[]
for line in open('base.obj'):
 a=line.split()
 if not a:continue
 if a[0]=='v':v.append(list(map(float,a[1:4])))
 if a[0]=='vt':uv.append(list(map(float,a[1:3])))
 if a[0]=='g':g=groups.setdefault(a[1],[])
 if a[0]=='f':g.append([int(t.split('/')[0])-1 for t in a[1:]])
v=np.array(v)
for file,k in [('asian',.52),('male',.48)]:
 for line in open(file):
  if line[0].isdigit():
   i,*p=line.split();v[int(i)]+=np.array(p,float)*k
def pts(g):return v[np.unique(np.array(groups[g]).flatten())]
v[:,1]-=pts('body')[:,1].min()
v*=165/pts('body')[:,1].max()
v[:,1]+=2
J={g[6:]:pts(g).mean(0) for g in groups if g.startswith('joint-')}
if __name__=='__main__':
 for g,p in J.items():
  if not g.startswith('r-') and 'toe' not in g and 'finger' not in g:print(g,p.round(2))
 for g in ['helper-l-eye','body','helper-hair']:print(g,pts(g).min(0),pts(g).max(0))
 for y in range(2,168,4):
  p=pts('body');p=p[(abs(p[:,1]-y)<1.9)&(p[:,0]>=0)]
  if len(p):print(y,np.round([min(p[:,0]),max(p[:,0]),min(p[:,2]),max(p[:,2])],1))
