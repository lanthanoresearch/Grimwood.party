import numpy as np,sys
from PIL import Image
out=sys.argv[1]; Z=np.load(out+'/pages.npz'); T=1024
def fill(a,m):
    # the empty places take the colour next to them, so nothing dark creeps in from afar
    L=[(a*m,m)]
    while L[-1][0].shape[0]>1:
        x,w=L[-1]; h=x.shape[0]//2; f=lambda z:z.reshape(h,2,h,2,-1).sum((1,3)); L.append((f(x),f(w)))
    x,w=L[-1]; v=x/np.maximum(w,1e-6)
    for x,w in L[-2::-1]: v=np.repeat(np.repeat(v,2,0),2,1); k=np.minimum(w,1); v=np.where(w>0,x/np.maximum(w,1e-6),v)
    return v
for p in range(2):
    m=(Z['col'][p].sum(-1,keepdims=True)>0).astype(np.float32); M=Z['col'][p]; Z=dict(Z)
    for y in(0,512):
        for x in(0,512):
            if p==0 and y==0: continue
            s_=np.s_[p,y:y+512,x:x+512]; Z['col'][s_]=fill(Z['col'][s_],m[y:y+512,x:x+512])
    if p==0:
        t=np.zeros((1024,1024,3),np.float32); tm=np.zeros((1024,1024,1),np.float32); t[:512]=Z['col'][0,:512]; tm[:512]=m[:512]; Z['col'][0,:512]=fill(t,tm)[:512]
q=lambda a:(np.clip(a,0,1)*255+.5).astype(np.uint8)
# left: the two colour pages (square-rooted like the game's own); right: slope x, slope y, roughness, metal as plain greys. Row 0 is v = 0
col=np.sqrt(np.clip(Z['col'],0,1))*(.45+.55*Z['rma'][...,2:3]**.8)**.5
Image.fromarray(q(np.concatenate([col[0],col[1]],0))).save(out+'/gear_c.webp',quality=86,method=6)
n=Z['nor'];r=Z['rma'];g=[np.concatenate([np.concatenate([n[p,...,0],n[p,...,1]],1),np.concatenate([r[p,...,0],r[p,...,1]],1)],0) for p in range(2)]
Image.fromarray(q(np.concatenate(g,1))).save(out+'/gear_n.webp',quality=78,method=6)
import os
for f in('gear_c.webp','gear_n.webp','gear.bin'): print(f,os.path.getsize(out+'/'+f)//1024,'KB')
Image.fromarray(q(np.concatenate([col[0],col[1],n[0]],1))[::2,::2]).save(out+'/sheet.png')
