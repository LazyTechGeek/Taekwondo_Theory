"""Rebuilds hangman.png from ChatGPT's original (hangman-original.png, M A ? G _) so it reads M A K G ? : one letter missing, the last one.
Run from the repo root, then run export.py."""
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
D='art/menu-manual/'
src=Image.open(D+'hangman-original.png').convert('RGBA'); a=np.array(src)
# blank tile: cover the underscore with wood from just above it
b=a.copy(); y0,y1,x0,x1=732,786,1234,1470; up=62
m=Image.new('L',(a.shape[1],a.shape[0]),0); ImageDraw.Draw(m).rectangle([x0+4,y0+5,x1-4,y1-5],fill=255)
m=np.array(m.filter(ImageFilter.GaussianBlur(3)))[...,None]/255.
b=(b*(1-m)+np.roll(b,up,axis=0)*m).astype('uint8')
blank=Image.fromarray(b).crop((1203,270,1510,860))
# the letter K, same slab shape and brown as the M, textured from the M's own stem
S=3; W,H=307,590; L=Image.new('L',(W*S,H*S),0); d=ImageDraw.Draw(L)
P=lambda pts:d.polygon([(x*S,y*S) for x,y in pts],fill=255)
T,B=128,452
P([(48,T),(100,T),(100,B),(48,B)])                                   # stem
for y in(T,B-30): d.rounded_rectangle([30*S,y*S,118*S,(y+30)*S],10*S,fill=255)
P([(96,308),(196,T+14),(250,T+14),(96,368)])                          # upper arm
d.rounded_rectangle([172*S,T*S,268*S,(T+30)*S],10*S,fill=255)
P([(122,292),(166,240),(254,B-14),(196,B-14)])                        # leg
d.rounded_rectangle([176*S,(B-30)*S,276*S,B*S],10*S,fill=255)
L=L.filter(ImageFilter.GaussianBlur(4*S)).point(lambda v:255 if v>127 else 0).resize((W,H),Image.LANCZOS)
st=a[450:680,93:119,:3]; t=np.concatenate([st,st[:,::-1]],1); t=np.concatenate([t,t[::-1]],0)
tex=np.tile(t,(2,6,1))[:H,:W].astype(float)
edge=np.array(L.filter(ImageFilter.GaussianBlur(3)))/255.; tex*=(0.62+0.38*np.clip((edge-.5)*2.2,0,1))[...,None]
K=Image.fromarray(tex.astype('uint8')).convert('RGBA'); K.putalpha(L); blank.alpha_composite(K)
out=Image.new('RGBA',(1620,1024),(0,0,0,0))
def cut(quad,r,shadow=0):
    """the original with everything outside a rounded four-sided tile made clear (shadow = keep what is below this height too)"""
    m=Image.new('L',src.size,0); ImageDraw.Draw(m).polygon(quad,fill=255)
    m=m.filter(ImageFilter.GaussianBlur(r)).point(lambda v:255 if v>127 else 0).filter(ImageFilter.GaussianBlur(1.2)); m=np.array(m)
    if shadow: m[shadow:]=np.where((np.arange(m.shape[1])>=quad[0][0]+6)&(np.arange(m.shape[1])<=quad[1][0]-6),255,m[shadow:])
    q=a.copy(); q[...,3]=np.minimum(q[...,3],m); return Image.fromarray(q)
MA=cut([(20,262),(630,281),(630,836),(20,836)],24,815)
MA.paste(src.crop((0,0,560,1024)),(0,0))
G=cut([(902,281),(1206,281),(1206,836),(902,836)],24,815)
Q=cut([(619,213),(909,199),(908,785),(627,785)],24)
ticks=a.copy(); yy,xx=np.mgrid[0:a.shape[0],0:a.shape[1]]
ticks[~((yy<256)&(((xx>560)&(xx<617))|((xx>911)&(xx<970))))]=0
out.alpha_composite(MA); out.alpha_composite(G,(10,0)); out.alpha_composite(blank,(622,270))
for im in (Q,Image.fromarray(ticks)): out.alpha_composite(im.crop((560,170,970,800)),(560+592,170))
out.crop(out.getbbox()).save(D+'hangman.png')
