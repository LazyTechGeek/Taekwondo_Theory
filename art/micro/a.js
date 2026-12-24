"use strict";
/* =====================================================================
   MICRO TAEKWONDO (3.130, beta)
   A race of tiny toy cars round the floor of a taekwondo training hall. Mostly just a fun race; the theory comes
   from the mystery boxes: a row of three right across the track (left / middle / right), so they cannot be dodged.
   Most give a power-up, the rest ask a question (the race slows right down and your car steers itself while you
   read and answer): right = super boost, wrong = you spin out. All the numbers are in CFG.
   QUESTIONS come from the ITF Taekwondo Theory app (MT_MAKE: its central syllabus, the grade range chosen on the
   app's own start screen). The 3D library and model helpers are the app's (T3KIT_SRC), as in Grand Prix.
   ===================================================================== */
const $ = id => document.getElementById(id);
const HOST = (() => { try { return window.parent && window.parent !== window ? window.parent : null; } catch (e) { return null; } })();
const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; else if (d < -Math.PI) d += TAU; return d; };   // a - b, the short way round
function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const shuffle = (a, r) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor((r || Math.random)() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const CFG = {
  LAPS: 3,
  HALF_W: 4.2,              // half the width of the track (the belts lie just outside this)
  CAR_R: 0.6,
  VMAX: 21, ACC: 13, TURN: 2.55, GRIP: 6.5,
  // your own steering (Dave: it was far too twitchy): a tap is a nudge, holding turns harder bit by bit
  TAP: 0.3, HOLD_T: 0.55, MY_TURN: 2.35,   // how hard at first touch, seconds to full lock, full lock
  HELP: 0.55, STRAIGHTEN: 1.7, MAX_OFF: 0.62,   // share of a bend the car takes by itself; how fast it lines up when you let go; most it can point away from the track (radians)
  LAST: 1.1, LAST_FUN: 1.35, LAST_MUSIC: 1.08,   // the last lap: how much quicker the cars, the giants and the tune go
  AI_JUMP: 0.3,                          // how often a rival takes a short cut
  AI_SKILL: [0.99, 0.97, 0.95],          // the three rivals, as a share of your top speed
  BOOST: 1.42, BOOST_T: 2.2,             // power-up boost
  SUPER: 1.6, SUPER_T: 3,                // the boost for a right answer
  RAMP: 1.3, RAMP_T: 1.1,                // the burst of speed off a board ramp
  SPIN_T: 1.25, BUMP_T: 0.8, GUARD_T: 8,
  // what a mystery box holds (Dave: mostly a fun power-up, sometimes a question; never just a penalty, because you cannot tell what happened)
  P_QUESTION: 0.25,
  PITY: 5,                               // never more than this many boxes in a row without a question (about 3 questions a race)
  Q_TIME: 10, Q_GUARD: 0.7, Q_SLOW: 0.1,               // seconds to answer; taps ignored at first (you may still be steering); how slow the race runs meanwhile
  ITEMS: { boost: 35, foot: 30, shield: 20, guard: 15 },     // how often each power-up comes up
  CAM_H: 16.5, CAM_BACK: 12.5, CAM_AHEAD: 5.5, FOV: 54,
  ROOM_X: 122, ROOM_Z: 92,               // half the size of the hall floor
};
const STEP = 0.5;                        // the track is worked out as a point every half unit (a car is about 2 long)

/* Circuits: points the middle of the track passes through, in the order driven (x across the hall, z down it).
   Everything else (boxes, ramps, cones, signs, the sparring gear round the edge) is placed by rule from the shape,
   so a named circuit is the same every time. */
const TRACKS = [
  { id: "loop", name: "Warm-up Lap", seed: 11,
    pts: [[-30, -46], [25, -46], [68, -38], [88, -8], [76, 26], [46, 41], [22, 26], [10, 8], [-8, 8], [-20, 26], [-38, 42], [-66, 42], [-88, 20], [-86, -18], [-66, -40]],
    fun: { jump: { from: [50, 41], to: [-36, 41], d: -2.7 }, swing: { at: 0.12 } } },
  { id: "squiggle", name: "Sparring Squiggle", seed: 23,
    pts: [[-40, -50], [0, -50], [36, -44], [54, -24], [76, -20], [92, 0], [84, 28], [54, 40], [32, 20], [15, -2], [-6, -2], [-17, 18], [-26, 41], [-54, 52], [-84, 38], [-90, 6], [-76, -12], [-62, -36]],
    fun: { jump: { from: [57, 39], to: [-25, 44], d: -2.7 }, kick: { at: 0.2, side: 1 }, crowd: { at: 0.75 } } },
  { id: "board", name: "Board Breaker", seed: 37,
    pts: [[-50, -48], [10, -48], [58, -48], [86, -32], [88, -4], [72, 14], [62, 34], [38, 47], [14, 38], [-2, 18], [-18, 10], [-34, 20], [-48, 41], [-72, 46], [-90, 26], [-86, -4], [-76, -22], [-70, -40]],
    fun: { jump: { from: [40, 47], to: [-49, 42], d: -2.7 }, chop: { at: 0.14 } } },
];

const SAVE = (() => { let o = {}; try { o = JSON.parse(localStorage.getItem("tkd_micro") || "{}") || {}; } catch (e) {} return Object.assign({ track: "loop", snd: true, music: true, best: {} }, o); })();
const store = () => { try { localStorage.setItem("tkd_micro", JSON.stringify(SAVE)); } catch (e) {} };

/* =====================================================================
   THE TRACK: a closed curve through the circuit's points, as a point every STEP with its direction and bend.
   Directions: a car heading at angle h moves along (cos h, sin h) in (x, z); a bigger angle is a turn to the RIGHT.
   Its right-hand side is (-sin h, cos h). "d" is how far a car is to the right of the middle of the track.
   ===================================================================== */
let TR = null;
function makeTrack(def) {
  const P = def.pts, n = P.length, raw = [];
  for (let i = 0; i < n; i++) {
    const a = P[(i + n - 1) % n], b = P[i], c = P[(i + 1) % n], d = P[(i + 2) % n];
    for (let k = 0; k < 24; k++) {
      const t = k / 24, t2 = t * t, t3 = t2 * t, f = j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3);
      raw.push([f(0), f(1)]);
    }
  }
  const m = raw.length, cum = [0];
  for (let i = 0; i < m; i++) { const p = raw[i], q = raw[(i + 1) % m]; cum.push(cum[i] + Math.hypot(q[0] - p[0], q[1] - p[1])); }
  const L = cum[m], N = Math.round(L / STEP), X = new Float32Array(N), Z = new Float32Array(N), TX = new Float32Array(N), TZ = new Float32Array(N), ANG = new Float32Array(N), K = new Float32Array(N);
  for (let i = 0, j = 0; i < N; i++) {
    const s = i * L / N; while (cum[j + 1] < s) j++;
    const f = (s - cum[j]) / (cum[j + 1] - cum[j]), p = raw[j], q = raw[(j + 1) % m];
    X[i] = p[0] + (q[0] - p[0]) * f; Z[i] = p[1] + (q[1] - p[1]) * f;
  }
  const w = i => ((i % N) + N) % N;
  for (let i = 0; i < N; i++) { const dx = X[w(i + 2)] - X[w(i - 2)], dz = Z[w(i + 2)] - Z[w(i - 2)], l = Math.hypot(dx, dz); TX[i] = dx / l; TZ[i] = dz / l; ANG[i] = Math.atan2(dz, dx); }
  for (let i = 0; i < N; i++) K[i] = angDiff(ANG[w(i + 8)], ANG[w(i - 8)]) / (16 * L / N);      // bend: + = to the right, 1 / radius
  return { def, N, L, X, Z, TX, TZ, ANG, K, w, units: u => Math.round(u / (L / N)) };
}
// The point "d" to the right of the track's middle at (fractional) point i
function trackAt(i, d, out) {
  const N = TR.N, i0 = Math.floor(i), f = i - i0, a = TR.w(i0), b = TR.w(i0 + 1);
  const tx = TR.TX[a] + (TR.TX[b] - TR.TX[a]) * f, tz = TR.TZ[a] + (TR.TZ[b] - TR.TZ[a]) * f;
  out.x = TR.X[a] + (TR.X[b] - TR.X[a]) * f - tz * d; out.z = TR.Z[a] + (TR.Z[b] - TR.Z[a]) * f + tx * d; out.tx = tx; out.tz = tz; out.a = Math.atan2(tz, tx);
  return out;
}
// How far a point on the floor is from the middle of the track (the nearest part of it)
function trackDist(x, z) { let best = 1e9; for (let i = 0; i < TR.N; i += 3) { const dx = x - TR.X[i], dz = z - TR.Z[i], q = dx * dx + dz * dz; if (q < best) best = q; } return Math.sqrt(best); }

/* Where things go on a circuit, by rule: rows of boxes on the straighter parts, board ramps on the longest straights,
   sparring gear to knock about, a couple of hold-alls to drive round, and a sign before each real bend saying Wen (left) or Orun (right). */
function layout() {
  const N = TR.N, U = TR.units, r = rng(TR.def.seed), taken = [[0, U(26)], [N - U(22), U(22)]];      // keep the start line and grid clear
  const free = (i, gap) => taken.every(([j, g]) => { let d = Math.abs(i - j); d = Math.min(d, N - d); return d > g + gap; });
  const straightest = (i, span) => { let best = i, bk = 1e9; for (let k = -span; k <= span; k += 2) { let s = 0; for (let q = -U(5); q <= U(5); q += 4) s += Math.abs(TR.K[TR.w(i + k + q)]); if (s < bk && free(TR.w(i + k), U(4))) { bk = s; best = TR.w(i + k); } } return best; };
  const out = { boxes: [], ramps: [], gear: [], bags: [], rolls: [], signs: [], fun: layoutFun(TR.def, taken, straightest) };
  // straights: runs where the track hardly bends
  const runs = []; let a = -1;
  for (let i = 0; i <= N; i++) { const flat = i < N && Math.abs(TR.K[i]) < 1 / 90; if (flat && a < 0) a = i; if (!flat && a >= 0) { runs.push([a, i - a]); a = -1; } }
  runs.sort((p, q) => q[1] - p[1]);
  for (const [s, len] of runs) {
    if (out.ramps.length >= 2 || len < U(30) || out.fun) break;
    const i = TR.w(s + Math.floor(len / 2));
    if (!free(i, U(10))) continue;
    out.ramps.push({ i, d: out.ramps.length % 2 ? 1.7 : -1.7 }); taken.push([i, U(12)]);
  }
  for (let k = 0; k < 4; k++) { const i = straightest(Math.round((k + 0.42) / 4 * N), U(16)); out.boxes.push({ i }); taken.push([i, U(13)]); }
  // hold-all bags at the side of the track, a quarter of its width: these you have to drive round
  for (let k = 0; k < 2; k++) {
    let at = -1; const c = Math.round((k + 0.72) / 2 * N) % N;
    for (let q = 0; q < N / 3 && at < 0; q += 4) for (const g of [q, -q]) if (at < 0 && free(TR.w(c + g), U(6))) at = TR.w(c + g);
    if (at >= 0) { out.bags.push({ i: at, d: (r() < 0.5 ? 1 : -1) * 2.95 }); taken.push([at, U(9)]); }
  }
  // where the runaway head guards of the last lap roll about
  for (let k = 0; k < 3; k++) for (let q = 0; q < N / 6; q += 6) { const i = [TR.w(Math.round((k + 0.6) / 3 * N) + q), TR.w(Math.round((k + 0.6) / 3 * N) - q)].find(i => free(i, U(3))); if (i != null) { out.rolls.push(i); taken.push([i, U(5)]); break; } }
  // sparring gear lying about on the track, only to be sent flying
  const kinds = shuffle(["headguard", "glove", "footguard", "paddle", "beltroll"], r);
  for (let i = U(27); i < N - U(24); i += U(11)) {
    if (!free(i, 0)) continue;
    const s = r() < 0.5 ? 1 : -1, n = out.gear.length;
    out.gear.push({ i, d: s * (0.6 + r() * 2.3), kind: kinds[n % 5], ry: r() * TAU }); if (r() < 0.45) out.gear.push({ i: TR.w(i + U(3)), d: -s * (0.8 + r() * 2.1), kind: kinds[(n + 1) % 5], ry: r() * TAU });
  }
  // bends: a stretch turning one way by more than about 35 degrees gets a sign on its outside, a little way in:
  // straight ahead of you as you arrive
  let i0 = 0; while (i0 < N && Math.abs(TR.K[i0]) > 1 / 45) i0++;
  let start = -1, turn = 0, last = -1e9;
  for (let q = 0; q <= N; q++) {
    const i = TR.w(i0 + q), k = TR.K[i], on = Math.abs(k) > 1 / 45;
    if (on && (start < 0 || Math.sign(k) !== Math.sign(turn))) { if (start >= 0) close(q); start = q; turn = 0; }
    if (on) turn += k * TR.L / N; else if (start >= 0) { close(q); start = -1; }
  }
  function close(q) { if (Math.abs(turn) > 0.6 && start - last > U(24)) { out.signs.push({ i: TR.w(i0 + start + U(9)), right: turn > 0 }); last = start; } }
  return out;
}

/* =====================================================================
   3D: the app's copy of three.js and its model helpers (t3Merge and friends)
   ===================================================================== */
const W3 = { ok: false, pr: 1 };
let T = null;
function load3d() {
  try {
    const src = HOST && HOST.T3KIT_SRC ? HOST.T3KIT_SRC() : null; if (!src) return false;
    (0, eval)(src.lib); THREE.ColorManagement.legacyMode = false;
    (0, eval)(src.decl.join("\n") + "\n" + Object.keys(src.arrows).map(k => "var " + k + " = " + src.arrows[k] + ";").join("\n"));
    T = THREE; return true;
  } catch (e) { console.error(e); return false; }
}
const M4 = (...a) => t3M(...a);
const ball = (r, w, h) => new T.SphereGeometry(r, w || 18, h || 12);
const cyl = (r0, r1, h, seg) => new T.CylinderGeometry(r1, r0, h, seg || 16);      // r0 at the bottom, r1 at the top
function canvasTex(w, h, draw, repeat) { const t = new T.CanvasTexture(t3Canvas(w, h, draw)); t.encoding = T.sRGBEncoding; t.anisotropy = 4; if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; } return t; }

// Collects flat four-sided pieces (belts, string, tape, signs) into one mesh
class Geo {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.col = new T.Color(); }
  quad(a, b, c, d, nrm, colour, uv) {
    this.col.set(colour); const k = this.col, U = uv || [0, 0, 1, 0, 1, 1, 0, 1];
    // wound so that the side the normal points to is the front (the lighting needs that)
    const ex = b[0] - a[0], ey = b[1] - a[1], ez = b[2] - a[2], fx = c[0] - a[0], fy = c[1] - a[1], fz = c[2] - a[2];
    const front = (ey * fz - ez * fy) * nrm[0] + (ez * fx - ex * fz) * nrm[1] + (ex * fy - ey * fx) * nrm[2] >= 0;
    for (const j of front ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { const v = [a, b, c, d][j]; this.p.push(v[0], v[1], v[2]); this.n.push(nrm[0], nrm[1], nrm[2]); this.c.push(k.r, k.g, k.b); this.u.push(U[j * 2], U[j * 2 + 1]); }
  }
  build() {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.p, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(this.c, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(this.u, 2));
    return g;
  }
}

function init3d() {
  if (!load3d()) return false;
  try {
    const cv = $("gl"), r = W3.r = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: "high-performance" });
    r.outputEncoding = T.sRGBEncoding; r.setClearColor("#e6d8bd");
    cv.addEventListener("webglcontextlost", e => { e.preventDefault(); W3.ok = false; no3d(); });
    const s = W3.scene = new T.Scene(); s.fog = new T.Fog("#e6d8bd", 150, 340);
    W3.cam = new T.PerspectiveCamera(CFG.FOV, 1, 1, 560);
    s.add(new T.HemisphereLight("#fffaf0", "#9a8f88", 0.82));
    const sun = new T.DirectionalLight("#fff3df", 0.72); sun.position.set(50, 90, 35); s.add(sun);
    W3.mLit = new T.MeshLambertMaterial({ vertexColors: true });
    W3.mShiny = new T.MeshPhongMaterial({ vertexColors: true, shininess: 55, specular: "#5a5a5a" });
    W3.mGlass = new T.MeshPhongMaterial({ vertexColors: true, transparent: true, opacity: 0.46, shininess: 90, specular: "#ffffff", depthWrite: false });
    W3.shadowTex = canvasTex(64, 64, c => { const g = c.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, "rgba(0,0,0,.62)"); g.addColorStop(0.55, "rgba(0,0,0,.34)"); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
    W3.mShadow = new T.MeshBasicMaterial({ map: W3.shadowTex, transparent: true, depthWrite: false, toneMapped: false });
    W3.mSoft = new T.MeshBasicMaterial({ color: "#000000", transparent: true, opacity: 0.2, depthWrite: false, side: T.DoubleSide });
    // woven cotton with its rows of stitching, as on a real belt
    W3.beltTex = canvasTex(256, 128, (c, w, h) => {
      const q = rng(3); c.fillStyle = "#fff"; c.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 4) for (let y = 0; y < h; y += 4) { c.fillStyle = "rgba(0,0,0," + (((x + y) / 4) % 2 ? 0.1 : 0.02 + q() * 0.05) + ")"; c.fillRect(x, y, 4, 4); }
      for (let k = 0; k < 8; k++) { const y = 10 + k * 15.4; c.fillStyle = "rgba(0,0,0,.2)"; c.fillRect(0, y - 1, w, 4); c.fillStyle = "rgba(255,255,255,.75)"; for (let x = 0; x < w; x += 16) c.fillRect(x + (k % 2) * 8, y - 1, 9, 2.4); }
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "rgba(0,0,0,.4)"); g.addColorStop(0.09, "rgba(0,0,0,0)"); g.addColorStop(0.91, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,.4)"); c.fillStyle = g; c.fillRect(0, 0, w, h);
    }, true);
    W3.ropeTex = canvasTex(64, 64, (c, w) => { c.fillStyle = "#fff"; c.fillRect(0, 0, w, w); c.lineCap = "round"; for (let k = -2; k < 5; k++) { c.strokeStyle = "rgba(70,50,20,.6)"; c.lineWidth = 7; c.beginPath(); c.moveTo(k * 32, w); c.quadraticCurveTo(k * 32 + 20, w / 2, k * 32 + 44, 0); c.stroke(); c.strokeStyle = "rgba(255,255,255,.7)"; c.lineWidth = 3; c.beginPath(); c.moveTo(k * 32 + 14, w); c.quadraticCurveTo(k * 32 + 34, w / 2, k * 32 + 58, 0); c.stroke(); } }, true);
    W3.mBelt = new T.MeshLambertMaterial({ vertexColors: true, map: W3.beltTex, side: T.DoubleSide }); W3.mRope = new T.MeshLambertMaterial({ vertexColors: true, map: W3.ropeTex, side: T.DoubleSide });
    W3.mFlat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
    buildRoom(); buildCars(); buildPools();
    W3.ok = true; size(); return true;
  } catch (e) { console.error(e); return false; }
}
function size() {
  if (!W3.r) return;
  const w = innerWidth, h = innerHeight;
  W3.r.setPixelRatio(W3.pr); W3.r.setSize(w, h, false);
  W3.cam.aspect = w / h; W3.cam.fov = w < h ? CFG.FOV : 42; W3.cam.updateProjectionMatrix();
}

/* ---------- the hall: jigsaw mats, walls, and a few things round the edge ---------- */
const MAT_RED = "#d9505a", MAT_BLUE = "#3f66c8", TILE = 8;
function matTexture() {
  // two by two mats, red and blue, with the jigsaw teeth where they join
  return canvasTex(1024, 1024, (c, W) => {
    const H = W / 2, col = (i, j) => ((i + j) & 1) ? MAT_BLUE : MAT_RED, TEETH = 16, P = H / TEETH, D = 11;
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { c.fillStyle = col(i, j); c.fillRect(i * H, j * H, H, H); }
    const tooth = (x, y, w, h, colour) => { c.fillStyle = colour; c.fillRect(x, y, w, h); };
    for (const ox of [-W, 0, W]) for (const oy of [-W, 0, W]) {
      c.save(); c.translate(ox, oy);
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < TEETH; k++) {
        const up = k % 2 === 0;
        // the join along the top of mat (i, j): its teeth go up into the mat above, and that mat's come down into it
        tooth(i * H + k * P, j * H + (up ? -D : 0), P, D, up ? col(i, j) : col(i, j + 1));
        tooth(i * H + (up ? -D : 0), j * H + k * P, D, P, up ? col(i, j) : col(i + 1, j));
      }
      c.strokeStyle = "rgba(0,0,0,.32)"; c.lineWidth = 2; c.lineJoin = "round";
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
        c.beginPath(); for (let k = 0; k < TEETH; k++) { const y = j * H + (k % 2 === 0 ? -D : D); c.lineTo(i * H + k * P, y); c.lineTo(i * H + (k + 1) * P, y); } c.stroke();
        c.beginPath(); for (let k = 0; k < TEETH; k++) { const x = i * H + (k % 2 === 0 ? -D : D); c.lineTo(x, j * H + k * P); c.lineTo(x, j * H + (k + 1) * P); } c.stroke();
      }
      c.restore();
    }
    // the foam: a fine criss-cross and a few specks
    c.strokeStyle = "rgba(255,255,255,.05)"; c.lineWidth = 1;
    for (let k = -W; k < W * 2; k += 9) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k + W, W); c.stroke(); c.beginPath(); c.moveTo(k, W); c.lineTo(k + W, 0); c.stroke(); }
    const r = rng(5);
    for (let k = 0; k < 2600; k++) { c.fillStyle = r() < 0.5 ? "rgba(255,255,255,.07)" : "rgba(0,0,0,.06)"; c.fillRect(r() * W, r() * W, 2, 2); }
  }, true);
}
function buildRoom() {
  const s = W3.scene, RX = CFG.ROOM_X, RZ = CFG.ROOM_Z;
  const ft = matTexture(); ft.repeat.set(RX / TILE, RZ / TILE); ft.anisotropy = W3.r.capabilities.getMaxAnisotropy();
  const floor = new T.Mesh(new T.PlaneGeometry(RX * 2, RZ * 2).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ map: ft })); s.add(floor);
  // walls: cream above, wooden panels below
  const wt = canvasTex(256, 512, (c, w, h) => {
    c.fillStyle = "#efe3cb"; c.fillRect(0, 0, w, h);
    c.fillStyle = "#b9844f"; c.fillRect(0, h * 0.6, w, h * 0.4);
    c.fillStyle = "rgba(0,0,0,.16)"; for (let x = 0; x < w; x += 32) c.fillRect(x, h * 0.6, 2, h * 0.4);
    c.fillStyle = "#8a5a30"; c.fillRect(0, h * 0.6, w, 10); c.fillStyle = "#5b3a20"; c.fillRect(0, h - 22, w, 22);
  }, true);
  const WH = 40, wall = (len, x, z, ry) => { const m = wt.clone(); m.needsUpdate = true; m.repeat.set(len / 24, 1); const q = new T.Mesh(new T.PlaneGeometry(len, WH), new T.MeshLambertMaterial({ map: m })); q.position.set(x, WH / 2, z); q.rotation.y = ry; s.add(q); };
  wall(RX * 2, 0, -RZ, 0); wall(RX * 2, 0, RZ, Math.PI); wall(RZ * 2, -RX, 0, Math.PI / 2); wall(RZ * 2, RX, 0, -Math.PI / 2);
  // round the edge of the hall: stacks of spare mats, a bench and two punch bags
  const parts = [], stack = (x, z, n, ry) => { for (let k = 0; k < n; k++) parts.push({ g: t3Box(20, 1.7, 20), c: k % 2 ? MAT_RED : MAT_BLUE, m: M4(x + (k % 3 - 1) * 0.7, 0.85 + k * 1.72, z + ((k * 2) % 3 - 1) * 0.6, 0, ry + k * 0.05) }); };
  stack(-RX + 16, -RZ + 15, 5, 0.1); stack(RX - 17, RZ - 15, 4, -0.2); stack(RX - 16, -RZ + 14, 3, 0.3);
  parts.push({ g: t3Box(46, 1.2, 7), c: "#c08a52", m: M4(-10, 6, -RZ + 5) }, { g: t3Box(1.6, 6, 6), c: "#8a5a30", m: M4(-30, 3, -RZ + 5) }, { g: t3Box(1.6, 6, 6), c: "#8a5a30", m: M4(10, 3, -RZ + 5) });
  for (const x of [48, 66]) parts.push({ g: cyl(3.3, 3.3, 15, 18), c: "#1d1d24", m: M4(x, 13.5, RZ - 9) }, { g: cyl(3.36, 3.36, 2.2, 18), c: "#c2262c", m: M4(x, 15, RZ - 9) }, { g: cyl(0.25, 0.25, 19, 6), c: "#777777", m: M4(x, 30.5, RZ - 9) });
  s.add(new T.Mesh(t3Merge(parts), W3.mLit));
}

/* ---------- the giant things lying about: sparring gear, a water bottle, boards (r = the room each needs) ---------- */
const RED = "#d8262c", DARK = "#1b1b20", WHITE = "#f3f1ea", WOOD = "#dcae72";
const PROPS = {
  headguard: { r: 3.4, build: () => {
    const p = [{ g: ball(2.5, 22, 16), c: RED, m: M4(0, 2.45, 0, 0, 0, 0, 1, 0.98, 1.06) }, { g: ball(1.75), c: "#2b0a0c", m: M4(1.3, 2.15, 0, 0, 0, 0, 0.72, 0.95, 0.8) },
      { g: t3Box(0.9, 0.75, 2.5), c: RED, m: M4(1.95, 0.8, 0) }];
    for (const z of [-1, 1]) p.push({ g: cyl(0.95, 0.95, 0.5, 14), c: "#b81e24", m: M4(0.1, 2.0, 2.5 * z, Math.PI / 2) }, { g: cyl(0.32, 0.32, 0.56, 10), c: "#2b0a0c", m: M4(0.1, 2.0, 2.53 * z, Math.PI / 2) });
    for (const [az, el] of [[0, 1.2], [2.1, 1.0], [-2.1, 1.0], [3.14, 0.75], [1.1, 0.7], [-1.1, 0.7], [2.5, 0.35], [-2.5, 0.35], [3.14, 0.2]]) p.push({ g: ball(0.24, 8, 6), c: "#2b0a0c", m: M4(Math.cos(el) * Math.cos(az) * 2.44, 2.45 + Math.sin(el) * 2.4, Math.cos(el) * Math.sin(az) * 2.58) });
    return p; } },
  shield: { r: 3.6, build: () => [
    { g: t3Ex(t3RR(6.2, 3.5, 0.8), 1.6, 0.4), c: RED, m: M4(0, 1.85, 0, -0.16) },
    { g: t3Ex(t3RR(1.2, 3.3, 0.5), 1.68, 0.36), c: DARK, m: M4(-2.45, 1.85, 0, -0.16) }, { g: t3Ex(t3RR(1.2, 3.3, 0.5), 1.68, 0.36), c: DARK, m: M4(2.45, 1.85, 0, -0.16) },
    { g: t3Box(2.4, 0.5, 0.3), c: DARK, m: M4(0, 2.3, -0.95, -0.16) }, { g: t3Box(2.4, 0.5, 0.3), c: DARK, m: M4(0, 1.2, -0.77, -0.16) }] },
  glove: { r: 2.7, build: () => [
    { g: t3Blob(1.35, 2), c: WHITE, m: M4(0.95, 1.15, 0, 0, 0, 0, 1.25, 0.86, 1.08) },
    { g: t3Limb([0.5, 0.75, 1.2], [1.7, 0.85, 1.25], 0.42), c: WHITE },
    { g: t3Box(0.06, 0.5, 1.9), c: "#bdb8ac", m: M4(1.75, 1.6, 0, 0, 0, 0.5) }, { g: t3Box(0.06, 0.5, 1.9), c: "#bdb8ac", m: M4(1.25, 1.86, 0, 0, 0, 0.2) },
    { g: t3CylX(1.02, 2.1, 16), c: DARK, m: M4(-1.3, 1.08, 0) }, { g: t3CylX(1.05, 0.24, 16), c: WHITE, m: M4(-0.9, 1.08, 0) }, { g: t3CylX(1.05, 0.24, 16), c: WHITE, m: M4(-1.6, 1.08, 0) }] },
  footguard: { r: 2.6, build: () => {
    const p = [{ g: t3Blob(1, 2), c: RED, m: M4(0.35, 0.66, 0, 0, 0, 0, 1.9, 0.64, 0.9) }, { g: t3Ex(t3RR(1.3, 1.7, 0.45), 1.5, 0.32), c: RED, m: M4(-1.15, 1.3, 0) },
      { g: t3Box(0.55, 1.36, 1.86), c: DARK, m: M4(-0.15, 0.68, 0) }, { g: t3Box(1.34, 0.4, 1.56), c: DARK, m: M4(-1.15, 2.0, 0) }];
    for (let k = 0; k < 5; k++) p.push({ g: t3Blob(0.27, 1), c: "#e8474c", m: M4(2.02 - Math.abs(k - 2) * 0.14, 0.72, (k - 2) * 0.36) });
    return p; } },
  board: { r: 3.6, build: () => {
    const p = [{ g: t3Box(4.3, 0.34, 3.5), c: WOOD, m: M4(-1.2, 0.17, 0, 0, 0.12) }, { g: t3Box(3.6, 0.34, 3.5), c: "#d2a063", m: M4(2.9, 0.17, 0.5, 0, -0.3) }];
    for (let k = 0; k < 5; k++) p.push({ g: t3Box(0.7, 0.33, 0.6), c: "#c9945a", m: M4(1.05 + (k % 2) * 0.3, 0.17, (k - 2) * 0.72, 0, 0.7) }, { g: t3Box(0.04, 0.35, 3.2), c: "#b98a52", m: M4(-2.6 + k * 0.7, 0.18, 0, 0, 0.12) });
    return p; } },
  beltroll: { r: 1.9, build: () => [
    { g: cyl(1.25, 1.25, 0.62, 22), c: "#2b5fd0", m: M4(0, 0.31, 0) }, { g: cyl(0.5, 0.5, 0.64, 14), c: "#1d3f8c", m: M4(0, 0.32, 0) },
    { g: t3Box(2.2, 0.1, 0.6), c: "#2b5fd0", m: M4(1.7, 0.06, 0.5, 0, 0.5) }] },
  holdall: { r: 2.4, build: () => {
    const p = [{ g: t3CylX(1.15, 4.4, 20), c: "#20222c", m: M4(0, 1.05, 0, 0, 0, 0, 1, 0.92, 1.05) }, { g: t3Box(4.1, 0.5, 2.1), c: "#20222c", m: M4(0, 0.25, 0) }, { g: t3Box(3.7, 0.07, 0.1), c: "#d9dbe2", m: M4(0, 2.12, 0) }];
    for (const x of [-1, 1]) p.push({ g: t3CylX(1.19, 0.34, 20), c: RED, m: M4(x * 1.15, 1.05, 0, 0, 0, 0, 1, 0.93, 1.05) }, { g: t3CylX(0.95, 4.5, 18), c: "#343846", m: M4(0, 1.05, 0) });
    for (const z of [-1, 1]) p.push({ g: new T.TorusGeometry(1.0, 0.11, 6, 16, Math.PI), c: RED, m: M4(0, 1.75, z * 0.62, z * 0.5) });
    return p; } },
  paddle: { r: 2.6, build: () => [
    { g: cyl(1.5, 1.5, 0.5, 20), c: "#2b5fd0", m: M4(0.9, 0.28, 0, 0, 0, 0, 1.35, 1, 1) }, { g: cyl(1.1, 1.1, 0.54, 18), c: WHITE, m: M4(0.9, 0.29, 0, 0, 0, 0, 1.3, 1, 1) },
    { g: cyl(0.6, 0.6, 0.58, 14), c: "#2b5fd0", m: M4(0.9, 0.3, 0, 0, 0, 0, 1.3, 1, 1) }, { g: t3Box(2.2, 0.4, 0.5), c: DARK, m: M4(-1.9, 0.24, 0) }] },
  bottle: { r: 1.9, build: () => [
    { g: cyl(0.66, 0.66, 0.7, 14), c: "#2a3040", m: M4(0, 6.0, 0) }, { g: cyl(0.5, 0.5, 0.4, 12), c: "#d9eef7", m: M4(0, 5.5, 0) }, { g: new T.TorusGeometry(0.42, 0.09, 6, 12), c: "#2a3040", m: M4(0, 6.6, 0) }],
    glass: () => [{ g: cyl(1.3, 1.3, 4.4, 20), c: "#e4f3fa", m: M4(0, 2.25, 0) }, { g: cyl(1.3, 0.55, 0.9, 20), c: "#e4f3fa", m: M4(0, 4.9, 0) }, { g: cyl(1.14, 1.14, 2.7, 18), c: "#4fa9e4", m: M4(0, 1.5, 0) }] },
};
