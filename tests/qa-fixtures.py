"""Generate deterministic, physically projected camera frames from the exact printed target."""
import math,json
import numpy as np
from PIL import Image,ImageFilter
from pathlib import Path
w,h=720,960
card=Image.open('card.png').convert('RGB')
corners=np.array([[-.5,-88/126,0],[.5,-88/126,0],[.5,88/126,0],[-.5,88/126,0]])
f=h/2/math.tan(math.pi/8)
rng=np.random.default_rng(42)
Y,X=np.mgrid[0:h,0:w]
base=np.zeros((h,w,3))
base[:]=[64,69,75]
base+=((X/w)*34+(Y/h)*9+np.sin(X/23)*2+np.cos(Y/45)*3)[:,:,None]
base+=rng.normal(0,1.4,(h,w,1))
back=Image.fromarray(base.clip(0,255).astype('uint8'))
def rotation(rx,ry,rz):
 a,b,c=np.radians([rx,ry,rz]);sx,cx=math.sin(a),math.cos(a);sy,cy=math.sin(b),math.cos(b);sz,cz=math.sin(c),math.cos(c)
 return np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]])@np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]])@np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]])
def get_img(name,rx,ry,rz,tx=0,ty=0,z=3.0,dark=1.,blur=0.):
 pts=corners@rotation(rx,ry,rz).T+[tx,ty,z]
 dst=pts[:,:2]*(f/pts[:,2:])+[w/2,h/2]
 src=np.array([[0,0],[630,0],[630,880],[0,880]])
 A=[];B=[]
 for (x,y),(u,v) in zip(dst,src):
  A.extend([[x,y,1,0,0,0,-u*x,-u*y],[0,0,0,x,y,1,-v*x,-v*y]]);B.extend([u,v])
 co=np.linalg.solve(A,B)
 layer=card.transform((w,h),Image.Transform.PERSPECTIVE,co,Image.Resampling.BICUBIC)
 mask=Image.new('L',card.size,255).transform((w,h),Image.Transform.PERSPECTIVE,co,Image.Resampling.BICUBIC)
 im=Image.composite(layer,back,mask)
 if dark!=1.:im=im.point(lambda i:round(i*dark))
 if blur:im=im.filter(ImageFilter.GaussianBlur(blur))
 im.save('qa/'+name+'.jpg',quality=92)
 return dict(name=name,corners=dst.tolist())
spec=[
 ('front',0,0,0,0,0,3.0,1,0),
 ('yaw',-8,28,8,.12,-.1,3.0,1,0),
 ('pitch',26,-12,-12,-.15,.1,3.05,1,0),
 ('rotation',8,8,35,0,0,3.5,1,0),
 ('dim',8,20,7,.1,-.15,3.2,.65,.25),
 ('distance',2,-12,4,.45,.05,4.7,1,0),
 ('soft',12,16,5,0,0,3.2,1,1.1),
]
data=[get_img(*s) for s in spec];Path('qa/cases.json').write_text(json.dumps(data));back.save('qa/negative.jpg',quality=92)
# Smooth and brisk poses, with an explicit interval where the card leaves the frame.
seq=[]
for j in range(16):
 t=j/15
 seq.append(get_img('motion-%02d'%j,10*math.sin(math.pi*t),23*math.sin(1.7*math.pi*t),16*math.sin(2*math.pi*t),.30*math.sin(2*math.pi*t),.15*math.sin(3*math.pi*t),3.0+.45*t,1,0))
Path('qa/motion.json').write_text(json.dumps(seq))
