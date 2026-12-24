/* =====================================================================
   MUSIC: "Dojang Dash" (Dave's tune, made with ChatGPT: art/music/dojang-dash.html). The notes, speed, instruments and
   arrangement are exactly that file's; only its player page is gone. All made by code, no sound files.
   It is worked out once in the background, a bar at a time, into a loop of 16 bars (22 seconds). Playing one finished
   loop costs the phone nothing, so the beat cannot stumble while the 3D picture is busy.
   ===================================================================== */
const DASH = { bpm: 174, roots: [45, 41, 48, 43, 45, 41, 43, 43, 48, 43, 45, 41, 48, 43, 41, 43], lead: [76, 76, 74, 72, 0, 72, 74, 76, 79, 0, 76, 74, 72, 0, 69, 0], TAIL: 0.75, buf: null, busy: false, wait: [] };
const DASH_CURVE = (() => { const a = new Float32Array(512); for (let i = 0; i < a.length; i++) a[i] = Math.tanh((i / 255.5 - 1) * 3); return a; })();
function dashNote(ctx, n, t, d, v, kind, pan) {
  if (!n) return;
  const g = ctx.createGain(), f = ctx.createBiquadFilter(), bass = kind === "bass";
  f.type = "lowpass"; f.frequency.setValueAtTime(bass ? 650 : 2400, t); f.Q.value = 0.7;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  f.connect(g);
  if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan || 0; g.connect(p); p.connect(ctx.destination); } else g.connect(ctx.destination);
  let dest = f; if (!bass) { const sh = ctx.createWaveShaper(); sh.curve = DASH_CURVE; sh.oversample = "2x"; sh.connect(f); dest = sh; }
  (bass ? ["triangle", "sine"] : ["sawtooth", "square"]).forEach((type, i) => {
    const o = ctx.createOscillator(), mix = ctx.createGain(); o.type = type; o.frequency.value = 440 * 2 ** ((n - 69) / 12); o.detune.value = i ? 5 : -3; mix.gain.value = i ? 0.22 : 0.65;
    o.connect(mix); mix.connect(dest); o.start(t); o.stop(t + d + 0.02);
  });
}
function dashDrum(ctx, noise, k, t, v) {
  const g = ctx.createGain(), d = k === "kick" ? 0.16 : k === "snare" ? 0.15 : k === "crash" ? 0.65 : 0.045; g.connect(ctx.destination);
  g.gain.setValueAtTime(v * (k === "kick" ? 0.48 : k === "snare" ? 0.25 : 0.12), t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  if (k === "kick") { const o = ctx.createOscillator(); o.frequency.setValueAtTime(135, t); o.frequency.exponentialRampToValueAtTime(43, t + d * 0.7); o.connect(g); o.start(t); o.stop(t + d); }
  else { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(); s.buffer = noise; f.type = k === "snare" ? "bandpass" : "highpass"; f.frequency.value = k === "snare" ? 1800 : 6500; s.connect(f); f.connect(g); s.start(t); s.stop(t + d); }
}
// bar b of the tune, starting at time t0
function dashBar(ctx, noise, b, t0) {
  const u = 60 / DASH.bpm / 4, r = DASH.roots[b], chorus = b >= 8;
  for (let j = 0; j < 16; j++) {
    const t = t0 + j * u, l = DASH.lead[(j + (chorus ? 4 : 0)) % 16];
    if (j % 2 === 0) {
      [0, 7, 12].forEach((x, i) => dashNote(ctx, r + x, t, 1.7 * u, 0.052, "dirty", i % 2 ? 0.45 : -0.45));
      dashNote(ctx, r - 12, t, 1.8 * u, 0.14, "bass", 0);
      if (l) dashNote(ctx, l + (chorus ? 0 : -12), t, 2.5 * u, 0.085, "dirty", 0.25);
      dashDrum(ctx, noise, "hat", t, 1);
    }
    if (j === 0 || j === 6 || j === 8 || j === 14) dashDrum(ctx, noise, "kick", t, 1);
    if (j === 4 || j === 12) dashDrum(ctx, noise, "snare", t, 1);
    if (j === 0 && b % 4 === 0) dashDrum(ctx, noise, "crash", t, 0.8);
  }
}
// works the loop out (once), then calls back with it
function dashMake(cb) {
  if (DASH.buf) { cb(DASH.buf); return; }
  if (cb) DASH.wait.push(cb); if (DASH.busy) return; DASH.busy = true;
  const Off = window.OfflineAudioContext || window.webkitOfflineAudioContext, SR = 44100, bar = 240 / DASH.bpm, N = Math.round(bar * 16 * SR), L = new Float32Array(N), R = new Float32Array(N);
  if (!Off) return;
  let noise = null, b = 0;
  const done = () => { const c = new Off(2, 1, SR), out = c.createBuffer(2, N, SR); out.getChannelData(0).set(L); out.getChannelData(1).set(R); DASH.buf = out; DASH.wait.splice(0).forEach(f => f(out)); };
  const next = () => {
    try {
      const at = Math.floor(b * bar * SR), n = Math.ceil((bar + DASH.TAIL) * SR), c = new Off(2, n, SR);
      if (!noise) { noise = c.createBuffer(1, SR, SR); const a = noise.getChannelData(0); for (let i = 0; i < SR; i++) a[i] = Math.random() * 2 - 1; }
      dashBar(c, noise, b, b * bar - at / SR);
      c.oncomplete = e => {
        const l = e.renderedBuffer.getChannelData(0), r = e.renderedBuffer.getChannelData(1);
        for (let i = 0, k = at; i < n; i++, k++) { if (k >= N) k -= N; L[k] += l[i]; R[k] += r[i]; }      // what rings on past the last bar runs into the first
        if (++b < 16) setTimeout(next, 0); else done();
      };
      const p = c.startRendering(); if (p && p.catch) p.catch(() => {});
    } catch (e) { console.warn("music", e); }
  };
  next();
}

// one tune at a time, whatever is pressed: MUS.want says whether it should be playing, MUS.src is the one that is
const MUS = { src: null, gain: null, want: false };
function musicVolume() { let v = 70; try { const o = JSON.parse(localStorage.getItem("tkd_gp") || "{}"); if (isFinite(+o.musicVol)) v = clamp(+o.musicVol, 0, 100); } catch (e) {} return v / 70 * 0.45; }      // the app's own music volume; its usual 70 = the level the tune was made at
function musicRate(k) { try { if (MUS.src) MUS.src.node.playbackRate.setTargetAtTime(k, actx.currentTime, 0.3); } catch (e) {} }      // the last lap
function music(on) {
  MUS.want = !!on && SAVE.music;
  if (!MUS.want) {
    if (MUS.src) { const s = MUS.src; MUS.src = null; try { s.fade.gain.setTargetAtTime(0, actx.currentTime, 0.06); s.node.stop(actx.currentTime + 0.4); } catch (e) { try { s.node.stop(); } catch (e2) {} } }
    return;
  }
  if (MUS.src || !audio()) return;
  dashMake(buf => {
    if (!MUS.want || MUS.src) return;
    try {
      if (!MUS.gain) { MUS.gain = actx.createGain(); const comp = actx.createDynamicsCompressor(); MUS.gain.connect(comp); comp.connect(actx.destination); }
      MUS.gain.gain.value = musicVolume();
      const node = actx.createBufferSource(), fade = actx.createGain(); node.buffer = buf; node.loop = true; node.connect(fade); fade.connect(MUS.gain); if (G.last) node.playbackRate.value = CFG.LAST_MUSIC; node.start(); MUS.src = { node, fade };
    } catch (e) { console.warn("music", e); }
  });
}
