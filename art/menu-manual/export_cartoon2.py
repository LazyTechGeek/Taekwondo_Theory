# CARTOON 2 theme: makes img/menu-cartoon2/*.webp from art/menu-manual/cartoon2-*.png (run from the repo root, after adding or changing any of them).
# Only touches that folder and the C2 line in index.html; the other themes and their pictures are never changed.
# cartoon2-<name>.png fills the card called <name>; cartoon2-background.png is the menu background. A picture that does not exist yet
# simply is not listed, and the app shows the Training manual picture for that card.
from PIL import Image
import glob, hashlib, json, os, re, sys
SRC='art/menu-manual/cartoon2-'; OUT='img/menu-cartoon2/'
HOLD={'hangman'}   # in the project but not shown in the app (hangman: noose and hanging figure; Dave to decide). Take a name out and run this again to use it
t=open('index.html',encoding='utf-8',newline='').read()
names=re.findall(r":'([\w-]+)'",re.search(r"const NM=\{tab:'learn',PICS:\{(.*?)\}",t).group(1))
os.makedirs(OUT,exist_ok=True)
for f in glob.glob(OUT+'*.webp'): os.remove(f)
have=[]; bg=False
for f in sorted(glob.glob(SRC+'*.png')):
    n=os.path.basename(f)[len('cartoon2-'):-4]
    if n!='background' and n not in names: print('NOT USED, no card has this name:',f); continue
    if n in HOLD: print('HELD BACK:',f); continue
    im=Image.open(f); w=1080 if n=='background' else 720          # sharp on a phone, small enough to load quickly
    if im.mode in('RGBA','LA','P'):                                # clear edges would leave gaps in a full card
        im=im.convert('RGBA'); base=Image.new('RGBA',im.size,(11,24,48,255)); im=Image.alpha_composite(base,im)
    im=im.convert('RGB')
    if im.width>w: im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS)
    im.save(OUT+n+'.webp',quality=80,method=6)
    if n=='background': bg=True
    else: have.append(n)
v=hashlib.md5(b''.join(open(f,'rb').read() for f in sorted(glob.glob(OUT+'*.webp')))).hexdigest()[:8]
t2,k=re.subn(r"const C2=\{[^\n]*?\};",lambda m:"const C2={v:'%s',bg:%s,pics:%s};"%(v,'true' if bg else 'false',json.dumps(have,separators=(',',':'))),t,count=1); assert k==1
if t2!=t: open('index.html','w',encoding='utf-8',newline='').write(t2)
if not os.listdir(OUT): os.rmdir(OUT)
print('background:','yes' if bg else 'MISSING'); print('cards done:',', '.join(have) or 'none'); print('still using the Training manual picture:',', '.join(n for n in names if n not in have) or 'none')
