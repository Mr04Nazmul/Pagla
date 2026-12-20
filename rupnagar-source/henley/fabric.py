from PIL import Image
import numpy as np
n=1024
y,x=np.indices((n,n));rng=np.random.default_rng(7)
def weave(a):
 t=a%256
 return np.interp(t,[0,8,11,15,20,29,31,35,55,60,69,73,121,124,133,136,183,187,196,201,221,225,227,236,241,245,248,255],[.86,.86,.32,.32,.82,.82,.18,.18,.09,.52,.52,.03,.02,.36,.36,.02,.03,.52,.52,.09,.18,.18,.82,.82,.32,.32,.86,.86])
w=weave(x);q=weave(y);h=np.sin(x*1.57)*np.cos(y*1.57)*.55+rng.normal(0,.38,x.shape)
blend=(w+q)*.5+.18*(w-q)*h
rgb=np.array([22,43,77])+np.array([235,143,44])*blend[:,:,None]**1.55+np.array([0,2,15])*(1-blend[:,:,None])+h[:,:,None]*10
def save(a,name):Image.fromarray(np.clip(a,0,255).astype('uint8')).save(name+'.jpg',quality=95)
save(np.array([165,141,99])+h[:,:,None]*11,'check');save(185+h*27,'rough');save(np.stack([128+h*16,128+np.roll(h,1,0)*16,255-h*h*2],2),'thread')
