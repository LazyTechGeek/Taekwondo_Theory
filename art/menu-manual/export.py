# Makes img/menu-manual/*.webp from the ChatGPT pictures in this folder (run from the repo root).
# Pictures: stray specks removed, trimmed, 480x320 at most. belt.png (white, red stripe) is recoloured once per belt.
from PIL import Image
import numpy as np, glob, os, cv2
SRC='art/menu-manual/'; OUT='img/menu-manual/'
def clean(im,keep=60):
    a=np.array(im.convert('RGBA')); m=(a[...,3]>40).astype('uint8')
    n,lab,st,_=cv2.connectedComponentsWithStats(cv2.dilate(m,np.ones((5,5),'uint8')))
    ok=np.zeros(n,bool); ok[1:]=st[1:,4]>keep*4
    a[...,3]=np.where(ok[lab],a[...,3],0); a[a[...,3]<8]=0
    im=Image.fromarray(a); return im.crop(im.getchannel('A').point(lambda v:255 if v>40 else 0).getbbox())
def fit(im,w,h):
    s=min(w/im.width,h/im.height); return im.resize((round(im.width*s),round(im.height*s)),Image.LANCZOS)
for f in sorted(glob.glob(SRC+'*.png')):
    if 'original' in f or os.path.basename(f).startswith('cartoon2-'): continue   # source pictures the app does not use; the Cartoon 2 theme has its own export_cartoon2.py
    n=os.path.basename(f)[:-4]
    if n=='belt': continue
    if n=='parchment': Image.open(f).convert('RGB').resize((720,480),Image.LANCZOS).save(OUT+n+'.webp',quality=70,method=6); continue
    im=clean(Image.open(f))
    if n=='chaser': im=im.crop((0,0,im.width,round(im.height*.5)))   # waist up, or his face is tiny
    fit(im,480,320).save(OUT+n+'.webp',quality=84,method=6)
# belts: main colour / stripe colour, file name = belt-<main>[-<stripe>]
C=dict(white=(250,249,244),yellow=(255,212,40),green=(38,140,72),blue=(43,86,190),red=(214,38,46),black=(44,44,50))
b=np.array(fit(clean(Image.open(SRC+'belt.png'),400),420,300)).astype(float)
r,g,bl=b[...,0],b[...,1],b[...,2]; mx=np.maximum(np.maximum(r,g),bl); mn=np.minimum(np.minimum(r,g),bl)
s=np.clip((mx-mn)/np.maximum(mx,1)/.85,0,1)                      # how red = how much stripe
s=np.where(s<.12,0,s)
shade=(1-s)*(mx/232)+s*(mx/222)
for main,tag in [('white',None),('white','yellow'),('yellow',None),('yellow','green'),('green',None),('green','blue'),('blue',None),('blue','red'),('red',None),('red','black'),('black',None)]:
    m=np.array(C[main],float); t=np.array(C[tag or main],float)
    col=(m[None,None]*(1-s[...,None])+t[None,None]*s[...,None])*np.clip(shade,0,1.12)[...,None]
    if main=='black' or tag=='black':                             # black needs a little sheen or the weave disappears
        k=(1-s if main=='black' else s) if tag else 1; col+=(np.clip(shade-.72,0,1)*70*k)[...,None]
    o=np.dstack([np.clip(col,0,255),b[...,3]]).astype('uint8')
    Image.fromarray(o).save(OUT+'belt-'+main+('-'+tag if tag else '')+'.webp',quality=84,method=6)

# new picture code for the app, so phones fetch the new pictures instead of their saved copies
import hashlib,re
h=hashlib.md5(b''.join(open(f,'rb').read() for f in sorted(glob.glob(OUT+'*.webp')+glob.glob('img/menu/*.webp')))).hexdigest()[:8]
t=open('index.html',encoding='utf-8',newline='').read(); t2,k=re.subn(r"const PIC_V='[^']*'","const PIC_V='"+h+"'",t); assert k==1
open('index.html','w',encoding='utf-8',newline='').write(t2); print('PIC_V',h)
