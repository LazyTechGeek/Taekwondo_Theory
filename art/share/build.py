"""The link picture (Facebook, WhatsApp): two phone screenshots side by side, no words (Dave) -> img/share.jpg (1200x630,
the wide shape those sites use) and, with a third argument, a close-cropped copy for adding to a post by hand.
Usage: python3 art/share/build.py learn.jpg games.jpg [post.jpg]   (the screenshots Dave sends; the round badge lines them up)"""
import sys,base64,io,os
from PIL import Image
from playwright.sync_api import sync_playwright
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')
def top(i):                       # first row of the round red and blue badge
    p=i.load()
    for y in range(10,300):
        if sum(1 for x in range(55,150) if p[x,y][0]>190 and p[x,y][1]<90)>6:return y
im=[Image.open(f).convert('RGB') for f in sys.argv[1:3]];t=[top(i) for i in im];m=min(t);im=[i.crop((14,k-m+6,i.width-14,i.height)) for i,k in zip(im,t)]
h=min(i.height for i in im);im=[i.crop((0,0,i.width,h)) for i in im];print('badge at',t,'cropped to',[i.size for i in im])
def b(i):
    o=io.BytesIO();i.save(o,'PNG');return 'data:image/png;base64,'+base64.b64encode(o.getvalue()).decode()
html=f'''<body style="margin:0;width:1200px;height:630px;overflow:hidden;background:linear-gradient(180deg,#17407a,#0b1a38);display:flex;align-items:center;justify-content:center;gap:28px">
{''.join(f'<img src="{b(i)}" style="height:598px;border-radius:24px;border:2px solid #ffffff55;box-sizing:border-box">' for i in im)}</body>'''
if len(sys.argv)>3:
    g=24;w,h=im[0].size;o=Image.new('RGB',(w*2+g*3,h+g*2),'#17305c');o.paste(im[0],(g,g));o.paste(im[1],(w+g*2,g));o.save(sys.argv[3],quality=92);print('post picture',o.size)
with sync_playwright() as p:
    g=p.chromium.launch();q=g.new_page(viewport={'width':1200,'height':630});q.set_content(html);q.wait_for_timeout(400);s=q.screenshot();g.close()
f=os.path.join(R,'img','share.jpg');Image.open(io.BytesIO(s)).convert('RGB').save(f,quality=88,optimize=True);print(os.path.getsize(f)//1024,'KB')
