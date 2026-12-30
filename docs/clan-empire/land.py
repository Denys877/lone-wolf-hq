# The four faces of the land of the map: land.py TEXTURES SOURCE_LAND OUT
# TEXTURES holds "leafy_grass" of Poly Haven as leafy_grass_d.img, SOURCE_LAND the land-*.webp made before.
import sys
import numpy as np
from PIL import Image,ImageFilter
tex,src,out=sys.argv[1:]
def flat(a,s):
    # Takes the wide spots away, so nothing catches the eye when the picture repeats. Wraps around.
    h,w=a.shape[:2];y=np.fft.fftfreq(h)[:,None];x=np.fft.fftfreq(w)[None];g=np.exp(-2*(np.pi*s)**2*(x*x+y*y))
    low=np.stack([np.real(np.fft.ifft2(np.fft.fft2(a[...,i])*g)) for i in range(3)],-1);return a-low+a.mean((0,1))
def tone(a,mean,power,sat):
    a=flat(a,a.shape[0]/14);l=(a@[.3,.59,.11])[...,None];c=a-l;c-=c.mean((0,1));d=(l-l.mean())/l.std()
    return np.clip(np.array(mean)*np.clip(1+d*power,.25,2.1)+c*sat,0,255)
def save(a,n,q):Image.fromarray(a.astype("uint8")).save(f"{out}/land-{n}.webp",quality=q,method=6)
old=lambda n:np.asarray(Image.open(f"{src}/land-{n}.webp").convert("RGB")).astype(float)
g=np.asarray(Image.open(f"{tex}/leafy_grass_d.img").convert("RGB").resize((1024,1024),Image.LANCZOS)).astype(float)
blades=old("grass");m=tone(g,(60,73,31),.36,.75);l=(flat(blades,60)@[.3,.59,.11])[...,None];save(np.clip(m*(1+.45*(l-l.mean())/l.mean()),0,255),"grass",39)
save(tone(old("moss"),(52,70,28),.34,.8),"moss",66)
save(tone(old("soil"),(66,55,39),.4,1),"soil",70)
save(tone(old("litter"),(54,44,25),.5,1.25),"litter",66)
