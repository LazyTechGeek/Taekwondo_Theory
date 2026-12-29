"""The link picture (Facebook, WhatsApp): two phone screenshots side by side -> img/share.jpg (1200x630).
Usage: python3 art/share/build.py learn.jpg games.jpg   (the screenshots Dave sends; the round badge lines them up)"""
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
html=f'''<body style="margin:0;width:1200px;height:630px;overflow:hidden;background:linear-gradient(180deg,#17407a,#0b1a38);font-family:Inter,'DejaVu Sans',sans-serif;color:#fff;display:flex;align-items:center;gap:22px;padding:0 34px 0 52px;box-sizing:border-box">
<div style="flex:1"><svg width="92" height="92" viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="#2d5fd3"/><path d="M50 2a48 48 0 0 1 0 96a24 24 0 0 0 0-48a24 24 0 0 1 0-48z" fill="#e0343f" transform="rotate(20 50 50)"/><circle cx="50" cy="50" r="48" fill="none" stroke="#fff" stroke-width="2.5"/></svg>
<div style="font-weight:800;font-size:58px;line-height:1.08;margin:22px 0 20px;letter-spacing:-1px">ITF<br>Taekwondo<br>Theory</div>
<div style="font-size:29px;line-height:1.4;color:#d5e1f8;font-weight:500">Learn your Korean and<br>pattern meanings, with<br>quizzes and games</div>
<div style="display:inline-block;margin-top:24px;background:#c8323b;border-radius:14px;padding:11px 20px;font-weight:700;font-size:25px">Free, no ads</div></div>
{''.join(f'<img src="{b(i)}" style="height:586px;border-radius:26px;border:3px solid #ffffff55;box-shadow:0 14px 34px #0009">' for i in im)}</body>'''
with sync_playwright() as p:
    g=p.chromium.launch();q=g.new_page(viewport={'width':1200,'height':630});q.set_content(html);q.wait_for_timeout(400);s=q.screenshot();g.close()
f=os.path.join(R,'img','share.jpg');Image.open(io.BytesIO(s)).convert('RGB').save(f,quality=88,optimize=True);print(os.path.getsize(f)//1024,'KB')
