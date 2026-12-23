/* Runs before the web app's own code, in the page and in every game frame. It fills in the few things a browser has and an Android
   app does not (reading aloud, saving a file) and adds "Check for updates" under the version number. The web app itself is untouched. */
(() => {
  const own = () => location.origin === 'https://lazytechgeek.github.io' || location.href === 'about:srcdoc';
  if (!window.TKDApp || !own()) return;
  let top_; try { top_ = window.top; void top_.document } catch (e) { return }
  const A = window.TKDApp, main = top_ === window;
  if (main) window.__tkd = { u: new Map(), n: 0, blobs: new Map(), said(id, ok) { const x = this.u.get(id); this.u.delete(id); if (x) x(ok) } };
  const K = top_.__tkd; if (!K) return;

  // Reading aloud: the browser's speech functions, handed to the phone's own voice
  window.SpeechSynthesisUtterance = class { constructor(t = '') { this.text = t; this.lang = ''; this.rate = 1; this.pitch = 1; this.volume = 1; this.voice = null; this.onend = this.onerror = this.onstart = null } };
  const mine = new Set(), voices = [{ name: 'English UK female', lang: 'en-GB', default: true, localService: true }, { name: 'English UK male', lang: 'en-GB', default: false, localService: true }];
  const synth = {
    onvoiceschanged: null, paused: false, get speaking() { return mine.size > 0 }, get pending() { return mine.size > 1 },
    getVoices: () => voices,
    speak(u) {
      const id = 'u' + (++K.n); mine.add(id);
      K.u.set(id, ok => { mine.delete(id); const f = ok ? u.onend : u.onerror; if (f) setTimeout(() => f.call(u, { type: ok ? 'end' : 'error', utterance: u }), 0) });
      const v = u.voice ? (/female/.test(u.voice.name) ? 'f' : 'm') : '';
      A.speak(id, String(u.text), u.lang || 'en-GB', +u.rate || 1, +u.pitch || 1, v);
    },
    cancel() { A.hush(); for (const id of [...mine]) K.said(id, false) }, pause() { A.hush() }, resume() {}
  };
  Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });

  // Saving a file the page has made (game data, spreadsheet): ask where to put it
  const make = URL.createObjectURL.bind(URL), drop = URL.revokeObjectURL.bind(URL);
  URL.createObjectURL = b => { const u = make(b); K.blobs.set(u, b); return u };
  URL.revokeObjectURL = u => { K.blobs.delete(u); drop(u) };
  document.addEventListener('click', e => {
    const a = e.target && e.target.closest && e.target.closest('a[download]'), b = a && K.blobs.get(a.href);
    if (!b) return; e.preventDefault();
    const r = new FileReader(); r.onload = () => A.save(a.download || 'file', b.type || 'application/octet-stream', String(r.result).split(',')[1] || ''); r.readAsDataURL(b);
  }, true);
  if (!main) return;

  // The phone's Back button: close a pop-up, leave a game, go back to the menu; false = already on the menu, so leave the app
  const seen = el => !!(el && el.getClientRects().length);
  K.back = () => {
    const q = (s, d = document) => [...d.querySelectorAll(s)].find(seen);
    if (seen(card)) { card.remove(); return true }
    if (q('#vidOv:not(.hide)')) { q('#vidX').click(); return true }
    const ov = document.querySelector('#ov.show'); if (ov && window.closeOv) { window.closeOv(); return true }
    for (const f of document.querySelectorAll('iframe')) if (seen(f)) { let b; try { b = q('#exitApp,#backBtn,#exitBtn,.back', f.contentDocument) } catch (e) {} if (b) { b.click(); return true } }
    const b = q('[data-home],.back'); if (b) { b.click(); return true }
    const home = document.querySelector('#home'); if (!seen(home) && window.goHome) { window.goHome(); return true }
    return false;
  };

  // Check for updates
  const card = document.createElement('div'); card.id = 'tkdCard';
  card.style.cssText = 'position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;padding:20px;background:#000a;font-family:inherit';
  const show = (title, text, buttons = [], pc = null) => {
    card.innerHTML = '<div role="dialog" aria-modal="true" style="width:100%;max-width:340px;background:#121c33;color:#eef1f7;border:1px solid #6f85ad;border-radius:16px;padding:20px;text-align:center"><b style="display:block;font-size:1.15rem;margin-bottom:8px"></b><div class="t" style="line-height:1.45;color:#c4cde0"></div><div class="p" style="height:10px;border-radius:5px;background:#26334f;margin-top:16px;overflow:hidden"><i style="display:block;height:100%;background:#2d5fd3"></i></div><div class="b" style="display:flex;gap:10px;margin-top:18px"></div></div>';
    card.querySelector('b').textContent = title; card.querySelector('.t').textContent = text;
    const p = card.querySelector('.p'); if (pc === null) p.remove(); else p.firstChild.style.width = pc + '%';
    const row = card.querySelector('.b'); if (!buttons.length) row.remove();
    for (const [t, fn, hot] of buttons) { const b = document.createElement('button'); b.textContent = t; b.style.cssText = `flex:1;min-height:46px;border-radius:12px;border:1px solid ${hot ? '#e8505a' : '#6f85ad'};background:${hot ? '#c2313b' : '#16223d'};color:#fff;font:600 1rem inherit`; b.onclick = fn; row.append(b) }
    if (!card.isConnected) document.body.append(card);
  };
  const shut = () => card.remove(), mb = n => n < 1e5 ? 'less than 0.1 MB' : (n / 1e6).toFixed(1) + ' MB';
  K.on = m => {
    if (m.s === 'checking') show('Check for updates', 'Checking…');
    else if (m.s === 'none') show('Up to date', 'You have the latest version.', [['OK', shut]]);
    else if (m.s === 'found') { if (!K.asked && !seen(document.querySelector('#home'))) return;   // never pop up in the middle of a game
      K.found = m; show('Update ready', `There is a new version of the app (${mb(m.bytes)} to download). Your scores are kept.`, [['Later', shut], ['Download', () => A.download(), 1]]) }
    else if (m.s === 'getting') show('Downloading', `${m.pc}%`, [], m.pc);
    else if (m.s === 'done') show('Updated', 'The new version is ready.', [['Open it', () => location.reload(), 1]]);
    else if (m.s === 'shell') show('New app version', 'This update needs a fresh install. It downloads from GitHub: open the file when it finishes. Your scores are kept.', [['Later', shut], ['Download', () => { shut(); A.shell() }, 1]]);
    else if (m.s === 'error') show('Could not update', m.t, [['OK', shut]]);
  };
  document.addEventListener('DOMContentLoaded', () => {
    const v = document.querySelector('#verBtn'); if (!v) return;
    const b = document.createElement('button'); b.id = 'tkdUpd'; b.textContent = 'Check for updates';
    b.style.cssText = 'display:block;margin:12px auto 0;padding:9px 18px;min-height:42px;border-radius:12px;border:1px solid #6f85ad;background:#16223d;color:#eef1f7;font:600 .9rem inherit';
    b.onclick = () => { K.asked = 1; A.check(true) }; v.after(b);
    const fit = () => { b.style.display = getComputedStyle(v).display === 'none' ? 'none' : 'block' };   // the tabbed look only shows the version on Settings
    fit(); new MutationObserver(fit).observe(document.querySelector('#home'), { attributes: true }); new MutationObserver(fit).observe(document.body, { attributes: true });
    A.check(false);
  });
})();
