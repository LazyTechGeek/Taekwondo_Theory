"""Micro Taekwondo: puts the game's parts together (a.js + b.js + d.js + p.js + m.js + c.js inside shell.html) and writes them into the app
(index.html) as <script type="text/plain" id="mtSrc">.  Run from anywhere:  python3 art/micro/build.py
Edit the parts here, never the block in index.html: the next build would overwrite it."""
import re,subprocess,sys,os,tempfile
D=os.path.dirname(os.path.abspath(__file__))+'/';APP=os.path.join(D,'..','..','index.html')
js=''.join(open(D+f,encoding='utf-8').read() for f in('a.js','b.js','d.js','p.js','m.js','c.js'))
t=os.path.join(tempfile.gettempdir(),'micro-game.js');open(t,'w',encoding='utf-8').write(js)
r=subprocess.run(['node','--check',t],capture_output=True,text=True)
if r.returncode:print(r.stderr[:1500]);sys.exit(1)
doc=open(D+'shell.html',encoding='utf-8').read().replace('/*JS*/',js.strip())
assert '</script' not in js.lower()
esc=doc.replace('</script','<\\/script')
s=open(APP,encoding='utf-8').read()
block='<script type="text/plain" id="mtSrc">'+esc+'</script>\n'
m=re.search(r'<script type="text/plain" id="mtSrc">.*?</script>\n',s,re.S)
if m:s=s[:m.start()]+block+s[m.end():]
else:
    i=s.index('<script type="text/plain" id="tlSrc">');s=s[:i]+block+s[i:]
open(APP,'w',encoding='utf-8').write(s);print('embedded',len(doc))
