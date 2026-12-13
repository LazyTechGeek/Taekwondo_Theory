#!/usr/bin/env python3
"""Balloon Pop test: opens the app (developer mode + beta releases on), opens Balloon Pop and takes pictures.
usage: t.py [new|old] [w h]   pictures: /home/claude/bp/shots/<look>-*.png"""
import sys, json
from playwright.sync_api import sync_playwright
look=sys.argv[1] if len(sys.argv)>1 else "new"
w=int(sys.argv[2]) if len(sys.argv)>2 else 390; h=int(sys.argv[3]) if len(sys.argv)>3 else 844
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={"width":w,"height":h},device_scale_factor=2,has_touch=True)
    pg=ctx.new_page(); logs=[]
    pg.on("console",lambda m: logs.append(m.type+": "+m.text[:200]) if m.type=="error" else None)
    pg.on("pageerror",lambda e: logs.append("pageerror: "+str(e)[:300]))
    pg.add_init_script("try{localStorage.setItem('tkdDev','1');localStorage.setItem('tkdBeta','1');localStorage.setItem('tkd_bp_look','%s')}catch(e){}" % ("1" if look=="new" else "0"))
    pg.goto("file:///home/claude/taekwondo_theory/index.html"); pg.wait_for_timeout(500)
    pg.evaluate("openBP()"); pg.wait_for_timeout(200); pg.evaluate("document.querySelector('#bpGo').click()"); pg.wait_for_timeout(1200)
    fr=[f for f in pg.frames if f!=pg.main_frame][-1]
    S=lambda n: pg.screenshot(path=f"/home/claude/bp/shots/{look}-{n}.png")
    S("1start")
    fr.evaluate("document.getElementById('startBtn').click()"); pg.wait_for_timeout(5200); S("2play")
    # pop one right and one wrong balloon
    for _ in range(40):
        if fr.evaluate("(()=>{const R=game.round.rights;return [...document.querySelectorAll('#sky .b')].some(b=>R.includes(b.textContent)&&b.getBoundingClientRect().top<innerHeight-200&&b.getBoundingClientRect().top>180)})()"): break
        pg.wait_for_timeout(200)
    r=fr.evaluate("""(()=>{const out=[];const bs=[...document.querySelectorAll('#sky .b')];const R=game.round.rights;
      const hit=(el)=>{const r=el.getBoundingClientRect();el.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true,clientX:r.left+r.width/2,clientY:r.top+r.height/3}))};
      const ok=bs.find(b=>R.includes(b.textContent)&&b.getBoundingClientRect().top<innerHeight-200&&b.getBoundingClientRect().top>180), no=bs.find(b=>!R.includes(b.textContent)&&b.getBoundingClientRect().top<innerHeight-140);
      if(ok){hit(ok);out.push('right')} if(no){hit(no);out.push('wrong')} return out})()""")
    pg.wait_for_timeout(90); S("3pop"); pg.wait_for_timeout(160); S("3pop2"); pg.wait_for_timeout(2600); S("4later")
    fr.evaluate("game.i=game.qs.length-1; game.results=game.qs.slice(0,9).map(q=>({q:q.q,a:[].concat(q.a).join(', '),popped:5,wrong:0})); 1")
    fr.evaluate("endGame()"); pg.wait_for_timeout(900); S("5end")
    print(look, "popped:", r, "errors:", logs[:6]); b.close()
