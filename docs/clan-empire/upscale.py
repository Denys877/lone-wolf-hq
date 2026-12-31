import sys,torch,torch.nn as nn,torch.nn.functional as F,numpy as np
from PIL import Image,ImageFilter
torch.set_num_threads(4)
class D(nn.Module):
    def __init__(s,f=64,g=32):
        super().__init__()
        for i in range(1,6): setattr(s,f'conv{i}',nn.Conv2d(f+(i-1)*g,g if i<5 else f,3,1,1))
    def forward(s,x):
        o=[x]
        for i in range(1,5): o.append(F.leaky_relu(getattr(s,f'conv{i}')(torch.cat(o,1)),.2))
        return s.conv5(torch.cat(o,1))*.2+x
class R(nn.Module):
    def __init__(s): super().__init__();s.rdb1,s.rdb2,s.rdb3=D(),D(),D()
    def forward(s,x): return s.rdb3(s.rdb2(s.rdb1(x)))*.2+x
class N(nn.Module):
    def __init__(s,b):
        super().__init__();c=lambda a,b_:nn.Conv2d(a,b_,3,1,1)
        s.conv_first=c(3,64);s.body=nn.Sequential(*[R() for _ in range(b)]);s.conv_body=c(64,64);s.conv_up1=c(64,64);s.conv_up2=c(64,64);s.conv_hr=c(64,64);s.conv_last=c(64,3)
    def forward(s,x):
        f=s.conv_first(x);f=f+s.conv_body(s.body(f));l=lambda x:F.leaky_relu(x,.2)
        for u in (s.conv_up1,s.conv_up2): f=l(u(F.interpolate(f,scale_factor=2)))
        return s.conv_last(l(s.conv_hr(f)))
def net(p,b):
    n=N(b);n.load_state_dict(torch.load(p,weights_only=True)['params_ema']);return n.eval()
n1=net('x4.pth',23)
A='../../release/clan-empire-preview/assets/map/' # up0.webp now lies in old-squad
def run(a): 
    with torch.no_grad(): return n1(torch.from_numpy(a.transpose(2,0,1)[None]).float())[0].numpy().transpose(1,2,0).clip(0,1)
for name in () if len(sys.argv)>1 else ('down0','up0'):
    im=np.asarray(Image.open(A+name+'.webp').convert('RGBA')).astype('f4')/255;im=np.pad(im,((8,8),(8,8),(0,0)));c,a=im[...,:3].copy(),im[...,3]
    # colours run out under the edge, so no dark rim is learned
    k=(a>.9).astype('f4');s=c*k[...,None]
    for _ in range(12):
        P=np.pad(np.dstack([s,k]),((1,1),(1,1),(0,0)));b=sum(P[1+i:P.shape[0]-1+i,1+j:P.shape[1]-1+j] for i in (-1,0,1) for j in (-1,0,1)).transpose(2,0,1)/9;m=b[3]>1e-3;f=(k<=0)&m
        for i in range(3): s[...,i][f]=(b[i]/np.maximum(b[3],1e-3))[f]
        k[f]=1
    rgb=run(np.where(k[...,None]>0,s,.25).clip(0,1));al=run(np.repeat(a[...,None],3,2)).mean(-1)
    al=((al-.12)/.76).clip(0,1);o=(np.dstack([rgb,al])*255).round().astype('u1');Image.fromarray(o[32:-32,32:-32],'RGBA').save(name+'-x4.png');print(name,o.shape)

im=Image.open(A+'../hall/store2.webp').convert('RGBA');print('store2',im.size);k=im.height/330
im=im.crop((int(232*k),int(244*k),int(330*k),int(316*k)));im.save('sack-src.png');a=np.asarray(im).astype('f4')/255
o=(run(a[...,:3])*255).astype('u1');Image.fromarray(o).save('sack-x4.png');print(o.shape)
