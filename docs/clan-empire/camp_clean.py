import numpy as np,sys,random
from PIL import Image,ImageFilter,ImageDraw
import torch
torch.set_num_threads(2);N=torch.jit.load('lama/big-lama.pt',map_location='cpu').eval()
SC='empire/release/clan-empire-preview/assets/scenes/'
def lama(a,m):
    t=torch.from_numpy(a/255.).float().permute(2,0,1)[None];q=torch.from_numpy((m>.5).astype('f4'))[None,None]
    with torch.no_grad():r=N(t,q)[0].permute(1,2,0).numpy()*255
    s=np.asarray(Image.fromarray((m*255).astype('u1')).filter(ImageFilter.GaussianBlur(6))).astype('f4')[...,None]/255
    s=np.maximum(s*1.0,(m>.5)[...,None]*1.);return a*(1-s)+r*s
def mask(*b):
    m=Image.new('L',(1024,1536));d=ImageDraw.Draw(m)
    for x in b:d.rectangle(x,fill=255)
    return np.asarray(m)/255.
blur=lambda a,r:np.asarray(Image.fromarray(a.astype('f4')).filter(ImageFilter.GaussianBlur(r))) if a.ndim==2 else np.stack([blur(a[...,i],r) for i in range(3)],-1)
S=[np.asarray(Image.open(SC+f'camp-{k}.webp').convert('RGB')).astype('f4') for k in range(4)]
out=sys.argv[1]
for k in map(int,sys.argv[2:]):
    a=lama(S[k],mask((690,0,905,205)))                       # the moon
    objs=[(20,1080,480,1310),(420,820,960,1262),(740,700,1024,985),(0,780,250,925),(270,600,760,800)]
    L=lama(a,mask(*objs,(0,305,300,910),(780,1262,1024,1536)));R=lama(a,mask(*objs,(780,262 if k==3 else 385,972,700),(0,1262,270,1536)))
    Image.fromarray(L.clip(0,255).astype('u1')).save(f'{out}/pl{k}.png');Image.fromarray(R.clip(0,255).astype('u1')).save(f'{out}/pr{k}.png')
