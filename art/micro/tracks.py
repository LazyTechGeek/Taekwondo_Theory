"""Design helper: draws the candidate circuits and prints the tightest bend, the closest approach of two parts of the lap, and the lap length."""
import numpy as np, json, sys
from PIL import Image, ImageDraw
HALF=4.2
T={
 'loop':[(-30,-46),(25,-46),(68,-38),(88,-8),(76,26),(40,40),(8,28),(-26,40),(-64,44),(-88,20),(-86,-18),(-66,-40)],
 'squiggle':[(-40,-50),(0,-50),(36,-44),(54,-24),(76,-20),(92,0),(84,28),(54,40),(30,24),(6,8),(-14,20),(-22,42),(-54,52),(-84,38),(-90,6),(-74,-12),(-72,-36)],
 'board':[(-50,-48),(10,-48),(58,-48),(86,-32),(88,-4),(72,14),(62,34),(38,48),(10,40),(-10,22),(-34,24),(-48,42),(-72,46),(-90,26),(-86,-4),(-70,-20),(-78,-38)],
}
def cr(P,per=24):
    P=np.array(P,float);n=len(P);out=[]
    for i in range(n):
        p0,p1,p2,p3=P[(i-1)%n],P[i],P[(i+1)%n],P[(i+2)%n]
        for k in range(per):
            t=k/per;out.append(.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t**3))
    return np.array(out)
def resample(c,step=.5):
    d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(np.r_[c,c[:1]],axis=0),axis=1))];L=d[-1];n=int(round(L/step));s=np.arange(n)*L/n
    cc=np.r_[c,c[:1]];return np.c_[np.interp(s,d,cc[:,0]),np.interp(s,d,cc[:,1])],L
def info(name,P):
    c,L=resample(cr(P));n=len(c);t=np.roll(c,-2,0)-np.roll(c,2,0);ang=np.unwrap(np.arctan2(t[:,1],t[:,0]));k=(np.roll(ang,-3)-np.roll(ang,3));k=(k+np.pi)%(2*np.pi)-np.pi;k/=3.0
    R=1/np.maximum(1e-6,np.abs(k));mn=1e9
    for i in range(0,n,4):
        j=(np.arange(n)-i)%n;far=(j>60)&(j<n-60);dd=np.linalg.norm(c[far]-c[i],axis=1);mn=min(mn,dd.min())
    print('   tight spots:',[(int(c[i,0]),int(c[i,1]),round(float(R[i]),1)) for i in np.argsort(R)[:60:12]])
    return c,L,R.min(),mn,k
if __name__=='__main__':
    W=3;im=Image.new('RGB',(240*W*len(T),170*W),'#223');d=ImageDraw.Draw(im)
    for a,(name,P) in enumerate(T.items()):
        c,L,R,mn,k=info(name,P);ox=a*240*W+120*W;oy=85*W
        print(f'{name}: lap {L:.0f}  tightest bend radius {R:.1f}  closest approach {mn:.1f}  box x {c[:,0].min():.0f}..{c[:,0].max():.0f} z {c[:,1].min():.0f}..{c[:,1].max():.0f}  right {int((k>1/45).sum()/2)} left {int((k<-1/45).sum()/2)}')
        d.rectangle([ox-110*W,oy-80*W,ox+110*W,oy+80*W],outline='#556')
        d.line([(ox+x*W,oy+z*W) for x,z in np.r_[c,c[:1]]],fill='#889',width=int(2*HALF*W))
        for i in range(0,len(c),40):
            col='#fff' if i else '#f33';d.ellipse([ox+c[i,0]*W-3,oy+c[i,1]*W-3,ox+c[i,0]*W+3,oy+c[i,1]*W+3],fill=col)
        for x,z in P:d.ellipse([ox+x*W-2,oy+z*W-2,ox+x*W+2,oy+z*W+2],fill='#fc0')
        d.text((ox-100*W,oy-78*W),name,fill='#fff')
    im.save('tracks.png')
