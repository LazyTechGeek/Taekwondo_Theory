"""Drives the debug app in the GitHub emulator: real taps and swipes with adb, checks through the WebView's debugging port. Writes out/log.txt and pictures."""
import json,os,re,subprocess,time,urllib.request,websocket
OUT='out';os.makedirs(OUT,exist_ok=True);PKG='uk.co.lazytechgeek.taekwondotheory';log=open(OUT+'/log.txt','w');bad=0
def say(*a):print(*a,flush=True);print(*a,file=log,flush=True)
def adb(*a):return subprocess.run(['adb',*a],capture_output=True,text=True,timeout=120).stdout.strip()
def sh(c):return adb('shell',c)
def shot(n):open(f'{OUT}/{n}.png','wb').write(subprocess.run(['adb','exec-out','screencap','-p'],capture_output=True).stdout)
class Page:
    def __init__(s):
        for _ in range(60):
            pid=sh('pidof '+PKG)
            if pid:
                adb('forward','tcp:9222','localabstract:webview_devtools_remote_'+pid.split()[0])
                try:
                    t=[x for x in json.load(urllib.request.urlopen('http://127.0.0.1:9222/json',timeout=5)) if x['type']=='page' and 'Taekwondo_Theory' in x['url']]
                    if t:s.ws=websocket.create_connection(t[0]['webSocketDebuggerUrl'],suppress_origin=True,timeout=90);s.n=0;return
                except Exception as e:last=e
            time.sleep(1)
        raise SystemExit('no page: '+sh('logcat -d -t 200'))
    def js(s,e):
        s.n+=1;s.ws.send(json.dumps(dict(id=s.n,method='Runtime.evaluate',params=dict(expression=f'(async()=>({e}))()',awaitPromise=True,returnByValue=True,userGesture=True))))
        while True:
            m=json.loads(s.ws.recv())
            if m.get('id')==s.n:
                r=m.get('result',{})
                return 'JS ERROR '+json.dumps(r['exceptionDetails'])[:400] if 'exceptionDetails' in r else r.get('result',{}).get('value')
def check(name,ok,info=''):
    global bad;bad+=not ok;say('PASS' if ok else 'FAIL',name,info)
def start():sh(f'am start -W -n {PKG}/.MainActivity');time.sleep(4);p=Page();time.sleep(2);say('  focus',sh('dumpsys window | grep mCurrentFocus'));return p
def wait(p,e,n=60):
    for _ in range(n):
        v=p.js(e)
        if v and not str(v).startswith('JS ERR'):return v
        time.sleep(1)
CARD="(document.querySelector('#tkdCard b')||{}).textContent"
def press(p,t):return p.js("(()=>{const b=[...document.querySelectorAll('#tkdCard button')].find(x=>x.textContent===%s);if(b)b.click();return !!b})()"%json.dumps(t))
W,H=map(int,re.findall(r'(\d+)x(\d+)',sh('wm size'))[-1])
for _ in range(12):                                                         # the emulator's own home screen often hangs at first: close its pop-up
    sh('settings put global hide_error_dialogs 1');f=sh('dumpsys window | grep mCurrentFocus')
    if 'Not Responding' in f:sh('am crash com.google.android.apps.nexuslauncher');sh('am force-stop com.google.android.apps.nexuslauncher');sh('input keyevent 3')
    time.sleep(5)
say('focus at start',sh('dumpsys window | grep mCurrentFocus'))
sh('svc wifi disable; svc data disable');time.sleep(3)                      # first run with no internet at all
p=start();shot('01-first-run-offline')
v0=p.js('APP_VERSION');check('opens offline',bool(v0),v0);say('webview',p.js('navigator.userAgent'))
check('pictures offline',p.js("(async()=>{const i=new Image();i.src='img/body-front.webp';await i.decode();return i.naturalWidth})()"))
AUD="(async()=>{const a=new Audio('mp3/chon-ji.mp3');await a.play();await new Promise(r=>setTimeout(r,700));const o=[a.duration,a.currentTime];a.pause();return o})()"
a=p.js(AUD);check('mp3 plays offline',isinstance(a,list) and a[1]>0,a)
VID="(async()=>{const v=document.createElement('video');v.muted=true;v.src='videos/%s.mp4';await new Promise((r,j)=>{v.onloadedmetadata=r;v.onerror=()=>j(new Error('load '+(v.error&&v.error.message)))});const t=performance.now();v.currentTime=%d;await new Promise((r,j)=>{v.onseeked=r;v.onerror=()=>j(new Error('seek '+(v.error&&v.error.message)));setTimeout(()=>j(new Error('seek timeout')),20000)});await v.play();await new Promise(r=>setTimeout(r,900));const o=[v.duration,v.currentTime,Math.round(performance.now()-t)];v.pause();return o})()"
for n,s in(('chon-ji',36),('yul-gok',100)):
    a=p.js(VID%(n,s));check('video seeks '+n,isinstance(a,list) and s<a[1]<s+5,a)
p.js("document.querySelector('#tkdUpd').click()");time.sleep(3);shot('02-update-offline');t=p.js(CARD);check('update check offline says so',t=='Could not update',t);press(p,'OK')
sh('svc wifi enable; svc data enable');time.sleep(12)
p.js("document.querySelector('#tkdUpd').click()");t=wait(p,"((x)=>x&&x!=='Checking…'&&x!=='Check for updates'?x:'')("+CARD+")");shot('03-update-found');check('finds the newer version',t=='Update ready',str(t)+' '+str(p.js("(document.querySelector('#tkdCard .t')||{}).textContent")))
press(p,'Download');time.sleep(.5);shot('04-downloading');t=wait(p,f"(x=>x&&x!=='Downloading'?x:'')({CARD})",120);shot('05-updated');check('downloads it',t=='Updated',t)
p.js("localStorage.setItem('tkd_test','kept')");press(p,'Open it');time.sleep(4);p=Page();v1=p.js('APP_VERSION');check('new version is running',v1 and v1!=v0,f'{v0} -> {v1}')
sh('am force-stop '+PKG);p=start();check('still new after a restart',p.js('APP_VERSION')==v1);check('scores kept',p.js("localStorage.getItem('tkd_test')")=='kept')
p.js("document.querySelector('#tkdUpd').click()");t=wait(p,"((x)=>x&&x!=='Checking…'&&x!=='Check for updates'?x:'')("+CARD+")");check('then says up to date',t=='Up to date',t);press(p,'OK')
r=p.js("(async()=>new Promise(r=>{const u=new SpeechSynthesisUtterance('Hello');u.lang='en-GB';const t=performance.now();u.onend=()=>r('end '+Math.round(performance.now()-t));u.onerror=()=>r('error');speechSynthesis.speak(u);setTimeout(()=>r('no answer'),30000)}))()");check('reads aloud',str(r).startswith('end'),r)
p.js("document.querySelector('#home .mode[data-mode=study]').click()");time.sleep(1);shot('06-study');sh('input keyevent 4');time.sleep(1.5);check('Back returns to the menu',p.js("!document.querySelector('#home').classList.contains('hide')"))
p.js("localStorage.setItem('tkdDev','1');localStorage.setItem('tkdTheme','manual');setTimeout(()=>location.reload(),50)".replace(';',','));time.sleep(4);p=Page()
for t in('learn','games','shows','settings'):
    p.js(f"nmTab('{t}')");time.sleep(1);sh(f'input swipe {W//2} {H*2//3} {W//2} {H//4} 250');time.sleep(.6);y=p.js('scrollY');shot('07-'+t);check('no slide on '+t,t=='settings' or y==0,f'scrollY {y}, spare {p.js("document.documentElement.scrollHeight-innerHeight")}, view {p.js("innerWidth+`x`+innerHeight")}')
for m,b,n in(('gp',None,'08-grandprix'),('balloon',None,'09-balloon')):pass
modes=p.js("[...document.querySelectorAll('#home .mode')].map(x=>x.dataset.mode)");say('modes',modes)
for i,m in enumerate(modes or[]):
    p.js("nmTab('games'),document.querySelector('#home .mode[data-mode=%s]').click()"%m);time.sleep(1.5);sec=p.js("(document.querySelector('.wrap>section:not(.hide)')||{}).id")
    if m in('gp','bp','tl'):shot('08-'+m)
    fr=p.js("document.querySelectorAll('iframe').length")
    if fr:say('  frame speech ok:',p.js("[...document.querySelectorAll('iframe')].map(f=>{try{return typeof f.contentWindow.TKDApp+' '+f.contentWindow.speechSynthesis.getVoices().length}catch(e){return String(e)}})"))
    for _ in range(4):
        if p.js("!document.querySelector('#home').classList.contains('hide')"):break
        sh('input keyevent 4');time.sleep(1.2)
    check(f'Back works from {m}',p.js("!document.querySelector('#home').classList.contains('hide')"),sec)
p.js("nmTab('settings')");p.js("document.querySelector('#gdExport').click()");time.sleep(5);shot('10-save-file');say('front window',sh('dumpsys window | grep mCurrentFocus'));sh('input keyevent 4');time.sleep(2)
p.js("S.grade=5,renderHome(),1");p.js("nmTab('learn'),document.querySelector('#home .mode[data-mode=pat]').click()");time.sleep(1);say('video buttons',p.js("[...document.querySelectorAll('#pat button')].map(b=>b.textContent.trim()).filter(t=>/watch|video/i.test(t)).length"));p.js("[...document.querySelectorAll('#pat button')].find(b=>/watch|video/i.test(b.textContent)).click()");time.sleep(15);shot('11-youtube');say('youtube',p.js("[...document.querySelectorAll('#vidOv iframe')].map(f=>f.src.slice(0,120))"),p.js("document.querySelector('#vidMsg').textContent"))
YT="(async()=>{const go=id=>new Promise(r=>{const d=document.createElement('div');document.body.append(d);let st=[];const p=new YT.Player(d,{videoId:id,playerVars:{autoplay:1,mute:1,playsinline:1,origin:location.origin},events:{onStateChange:e=>{st.push(e.data);if(e.data===1)r(id+' PLAYS')},onError:e=>r(id+' error '+e.data)}});setTimeout(()=>r(id+' states '+st),20000)});if(!window.YT||!YT.Player){const c=document.createElement('script');c.src='https://www.youtube.com/iframe_api';document.head.append(c);for(let i=0;i<40&&!(window.YT&&YT.Player);i++)await new Promise(r=>setTimeout(r,500))}const o=[];for(const id of ['WwaIE57J4uU','M7lc1UVf-VE'])o.push(await go(id));return o})()"
say('youtube in the app   ',p.js(YT))
try:                                                                         # the same thing in ordinary Chrome on this machine, on the live website
    c=subprocess.Popen(['google-chrome','--headless=new','--no-sandbox','--remote-debugging-port=9333','--remote-allow-origins=*','--autoplay-policy=no-user-gesture-required','https://lazytechgeek.github.io/Taekwondo_Theory/'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(10)
    q=Page.__new__(Page);q.n=0;q.ws=websocket.create_connection([x for x in json.load(urllib.request.urlopen('http://127.0.0.1:9333/json')) if x['type']=='page'][0]['webSocketDebuggerUrl'],timeout=90)
    say('youtube in Chrome    ',q.js(YT));c.kill()
except Exception as e:say('Chrome comparison failed',repr(e))
sh('input keyevent 4');time.sleep(1);check('Back closes the video',p.js("document.querySelector('#vidOv').classList.contains('hide')"))
sh('input keyevent 3');time.sleep(2);sh(f'input swipe {W//2} {H*4//5} {W//2} {H//5} 200');time.sleep(2);shot('12-icon')
say('crashes:',sh('logcat -d -b crash | tail -30') or 'none');say('page errors:',sh('logcat -d -s chromium:E | grep -i "Uncaught" | tail -10') or 'none')
say('FAILED' if bad else 'ALL PASSED',bad)
