# The concept without buildings, wall and the trees cut by its edges.
import sys,torch,numpy as np,cv2,time
from PIL import Image
torch.set_num_threads(4)
L=torch.jit.load('lama/big-lama.pt',map_location='cpu').eval()
def lama(im,m):
    h,w=m.shape;H,W=(h+7)//8*8,(w+7)//8*8
    a=cv2.copyMakeBorder(im,0,H-h,0,W-w,cv2.BORDER_REFLECT);b=cv2.copyMakeBorder(m,0,H-h,0,W-w,cv2.BORDER_REFLECT)
    with torch.no_grad():o=L(torch.from_numpy(a.transpose(2,0,1)[None]).float()/255,torch.from_numpy((b>0)[None,None]).float())
    o=(o[0].numpy().transpose(1,2,0)*255).clip(0,255)[:h,:w];k=(m>0)[...,None];return np.where(k,o,im).astype('u1')
def dil(m,r):return cv2.dilate(m.astype('u1'),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1)))
def box(m,x0,y0,x1,y1):m[max(0,y0):y1,max(0,x0):x1]=1
M=np.load('court/masks.npz')
if __name__=='__main__':
    n=sys.argv[1];im=np.asarray(Image.open(f'court/{n}.jpg').convert('RGB')).copy();t=time.time()
    # first the edges, the wall and the small things, then the buildings one by one: every hole keeps true ground around it
    def go(m):
        global im
        ys,xs=np.nonzero(m);p=150;y0,y1,x0,x1=max(0,ys.min()-p),min(im.shape[0],ys.max()+p),max(0,xs.min()-p),min(im.shape[1],xs.max()+p)
        im[y0:y1,x0:x1]=lama(im[y0:y1,x0:x1],m[y0:y1,x0:x1])
    Z=lambda:np.zeros(im.shape[:2],'u1')
    def hole(k,r=9):
        m=dil(M[n+k],r);c,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE);cv2.drawContours(m,c,-1,1,-1);return m
    m=Z();box(m,0,826,1448,966);box(m,505,722,642,976);box(m,805,722,938,976);go(m)
    for k in ('range','well','bar','club','ward','saw','hall'):
        m=hole(k,11)
        if k=='hall':box(m,440,8,480,40);box(m,912,8,950,45)
        if k=='range':cv2.ellipse(m,(342,474),(192,142),0,0,360,1,-1)
        go(m)
    print(n,round(time.time()-t));Image.fromarray(im).save(f'court/clean-{n}.png')
