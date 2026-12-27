# Turns the face picture into a dying monitor. python3 screen.py <face.png> <public/textures/hatchling-face.webp>
import sys, numpy as np
from PIL import Image
a=np.array(Image.open(sys.argv[1]).convert("RGB")).astype(np.float32)/255; h,w,_=a.shape; r=np.random.default_rng(4)
y,x=np.mgrid[0:h,0:w]; g=a.mean(2,keepdims=True); a=(a*.55+g*.45)*np.array([1.15,.72,.68]); a=np.clip((a-.05)*1.5,0,1)**1.25
sh=(np.sin(y[:,0]*.07)*2+(r.random(h)<.03)*r.integers(-24,24,h)).astype(int); a=np.stack([np.roll(a[i],sh[i],0) for i in range(h)])
a[...,0]=np.roll(a[...,0],4,1); a[...,2]=np.roll(a[...,2],-4,1)
a*=(.72+.28*(np.sin(y*np.pi/2)>0))[...,None]; a+=(r.random((h,w,1))-.5)*.10; a*=np.clip(1.25-(((x/w-.5)*2)**2+((y/h-.5)*2)**2)*.45,0,1)[...,None]
Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)).save(sys.argv[2],quality=80)
