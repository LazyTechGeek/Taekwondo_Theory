#!/usr/bin/env python3
"""Open the app with developer mode + beta on, open Micro Taekwondo with the draw loop stopped, step it by hand and take pictures.
usage: micro.py [width height] <steps>   steps:  start | step N [ms] (drawn) | until "<js>" N (not drawn) | shot name | eval "<js>" | wait ms | down x y | up | tap x y
pictures go to /home/claude/micro/shots/"""
import sys, json, time, os
from playwright.sync_api import sync_playwright
a=sys.argv[1:]; W,H=390,844
if len(a)>1 and a[0].isdigit() and a[1].isdigit(): W,H=int(a[0]),int(a[1]); a=a[2:]
OUT="/home/claude/micro/shots/"; os.makedirs(OUT,exist_ok=True)
INIT="""
(() => { let cb = null, t = 1000;
  window.requestAnimationFrame = f => { cb = f; return 1; };
  window.__step = (n, dt) => { for (let i = 0; i < n; i++) { const f = cb; cb = null; t += (dt || 33); if (f) f(t); } return t; };
  window.__errs = []; window.addEventListener('error', e => window.__errs.push(String(e.message) + ' @' + e.lineno)); })();
"""
with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
    ctx=b.new_context(viewport={"width":W,"height":H},device_scale_factor=1,has_touch=True)
    pg=ctx.new_page(); logs=[]
    pg.on("console",lambda m: logs.append(m.type+": "+m.text[:400]) if m.type=="error" else None)
    pg.on("pageerror",lambda e: logs.append("pageerror: "+str(e)[:400]))
    pg.route("**/fonts.g*",lambda r:r.abort())
    pg.add_init_script("try{localStorage.setItem('tkdDev','1');localStorage.setItem('tkdBeta','1');if(!localStorage.getItem('tkd_micro'))localStorage.setItem('tkd_micro',JSON.stringify({track:(window.TRACK||'loop'),snd:false,music:false,best:{}}))}catch(e){}".replace("(window.TRACK||'loop')","'"+os.environ.get("TRACK","loop")+"'"))
    pg.add_init_script(INIT)
    pg.goto("http://localhost:8765/index.html"); pg.wait_for_timeout(500)
    pg.evaluate("openMT()"); pg.wait_for_timeout(150); pg.evaluate("document.querySelector('#mtGo').click()"); pg.wait_for_timeout(1800)
    fr=[f for f in pg.frames if f!=pg.main_frame][-1]
    i=0
    while i<len(a):
        s=a[i]; i+=1
        if s=="step":
            n=int(a[i]); i+=1; dt=33
            if i<len(a) and a[i].replace('.','').isdigit(): dt=float(a[i]); i+=1
            t0=time.time(); fr.evaluate(f"__step({n},{dt})"); print(f"step {n} x {dt}ms took {time.time()-t0:.1f}s")
        elif s=="shot":
            name=a[i]; i+=1; pg.screenshot(path=OUT+name+".png"); print("shot",name)
        elif s=="eval":
            js=a[i]; i+=1
            try: print("eval:", json.dumps(fr.evaluate(js))[:1800])
            except Exception as e: print("eval ERR:", str(e)[:900])
        elif s=="until":
            cond=a[i]; mx=int(a[i+1]); i+=2
            # fast forward without drawing (thousands of queued 3D frames would stall the picture), then draw one frame
            n=fr.evaluate("(()=>{const R=W3.r,d=R.render;R.render=()=>{};let n=0;try{while(n<%d && !(%s)){__step(1,33);n++}}finally{R.render=d}__step(1,1);return n})()"%(mx,cond)); print("until",cond,"->",n,"frames")
        elif s=="start": fr.evaluate("document.getElementById('startBtn').click()")
        elif s=="down": pg.mouse.move(float(a[i]),float(a[i+1])); pg.mouse.down(); i+=2      # a real press on the screen
        elif s=="up": pg.mouse.up()
        elif s=="tap": pg.touchscreen.tap(float(a[i]),float(a[i+1])); i+=2
        elif s=="wait": pg.wait_for_timeout(int(a[i])); i+=1
    print("errs:", fr.evaluate("window.__errs"), [l for l in logs if 'TUNNEL' not in l and 'ERR_' not in l][:8])
    b.close()
