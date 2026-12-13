#!/usr/bin/env python3
"""Open the app with developer mode + beta on, open Grand Prix (NEW 3D beta) with the draw loop stopped, step it by hand and take pictures.
usage: t.py <script of steps>   steps:  menu | start | step N [dt] | shot name | eval js | set key=val"""
import sys, json, time
from playwright.sync_api import sync_playwright
W=int(sys.argv[1]) if len(sys.argv)>1 and sys.argv[1].isdigit() else 390
steps=sys.argv[2:] if len(sys.argv)>1 and sys.argv[1].isdigit() else sys.argv[1:]
INIT="""
(() => { const raf = window.requestAnimationFrame.bind(window); let cb = null, t = 1000;
  window.requestAnimationFrame = f => { cb = f; return 1; };
  window.__step = (n, dt) => { for (let i = 0; i < n; i++) { const f = cb; cb = null; t += (dt || 33); if (f) f(t); } return t; };
  window.__errs = []; window.addEventListener('error', e => window.__errs.push(String(e.message) + ' @' + e.lineno)); })();
"""
with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
    ctx=b.new_context(viewport={"width":W,"height":844 if W<500 else 390},device_scale_factor=1)
    pg=ctx.new_page(); logs=[]
    pg.on("console",lambda m: logs.append(m.type+": "+m.text[:300]) if m.type in("error","warning") else None)
    pg.on("pageerror",lambda e: logs.append("pageerror: "+str(e)[:400]))
    pg.add_init_script("try{localStorage.setItem('tkdDev','1');localStorage.setItem('tkdBeta','1');if(!localStorage.getItem('tkd_gp'))localStorage.setItem('tkd_gp',JSON.stringify({n3:1,gfx:'hi',track:'park',mode:'race',mute:true,music:false}))}catch(e){}")
    pg.add_init_script(INIT)
    pg.goto("file:///home/claude/taekwondo_theory/index.html"); pg.wait_for_timeout(600)
    pg.evaluate("openGP()"); pg.wait_for_timeout(200); pg.evaluate("document.querySelector('#gpGo').click()"); pg.wait_for_timeout(1500)
    fr=[f for f in pg.frames if f!=pg.main_frame][-1]
    i=0
    while i<len(steps):
        s=steps[i]; i+=1
        if s=="step":
            n=int(steps[i]); i+=1; dt=33
            if i<len(steps) and steps[i].replace('.','').isdigit(): dt=float(steps[i]); i+=1
            t0=time.time(); fr.evaluate(f"__step({n},{dt})"); print(f"step {n}x{dt}ms took {time.time()-t0:.1f}s")
        elif s=="shot":
            name=steps[i]; i+=1; pg.screenshot(path=f"/home/claude/n3/shots/{name}.png"); print("shot",name)
        elif s=="eval":
            js=steps[i]; i+=1
            try: print("eval:", json.dumps(fr.evaluate(js))[:1500])
            except Exception as e: print("eval ERR:", str(e)[:700])
        elif s=="until":
            cond=steps[i]; mx=int(steps[i+1]); i+=2
            n=fr.evaluate("(()=>{let n=0; while(n<%d && !(%s)){__step(1,50);n++} return n})()"%(mx,cond)); print("until",cond,"->",n,"frames")
        elif s=="start":
            fr.evaluate("document.getElementById('startBtn').click()")
        elif s=="wait":
            pg.wait_for_timeout(int(steps[i])); i+=1
    print("errs:", fr.evaluate("__errs"), logs[:8])
    b.close()
