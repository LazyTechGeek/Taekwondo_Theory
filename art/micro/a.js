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
// HOW TINY THE KARTS ARE (3.143, Dave): a kart is about as long as a computer mouse (12 cm), so one unit is about 5.3 cm. The hall, the people and
// the kit were first made for a kart of 20 cm: BIG makes all of them, and the circuit, that much bigger while the karts stay as they are
const BIG = 1.7;
const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; else if (d < -Math.PI) d += TAU; return d; };   // a - b, the short way round
function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const shuffle = (a, r) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor((r || Math.random)() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const CFG = {
  LAPS: 2,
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
  // THE CAMERA (3.149, Dave): low and from behind, so that you look ACROSS the hall at the people and the kit, not down at the floor.
  // h = how high, back = how far behind your kart, ahead and up = the point it looks at (in front of the kart, above the floor), fov = how wide a view.
  // tall = a phone held upright, wide = on its side. Lower or further ahead shows more hall and less floor, but bends and boxes get harder to read
  CAM: { tall: { h: 6.4, back: 14.5, ahead: 28, up: 2.2, fov: 60 }, wide: { h: 5.2, back: 12.5, ahead: 28, up: 2.4, fov: 46 } },
  ROOM_X: 122 * BIG, ROOM_Z: 92 * BIG,               // half the size of the hall floor
};
const STEP = 0.5;                        // the track is worked out as a point every half unit (a car is about 2 long)

/* Circuits: points the middle of the track passes through, in the order driven (x across the hall, z down it).
   Everything else (boxes, ramps, cones, signs, the sparring gear round the edge) is placed by rule from the shape,
   so a named circuit is the same every time. */
// REAL-LIFE SCALE (Dave: the sizes must agree, or it does not feel tiny). One unit is about 9 cm: a car is 20 cm long, a
// grown-up 17 units tall, a punch bag 14, a head guard 3, a water bottle 3, a trainer 3, an apple 0.9. PS = how much each model in
// PROPS is scaled to be its true size; use it everywhere, on the track as well as beside it.
const PS = { headguard: 0.6, headguard2: 0.6, shield: 1, shieldup: 1, glove: 0.72, gloveup: 0.72, footguard: 0.78, footguard2: 0.78, board: 0.78, beltroll: 0.55, paddle: 0.72, paddle2: 0.72, bottle: 0.46, holdall: 1.15, trainer: 1, slider: 1, phone: 1, medal: 1, apple: 1, tape: 1, football: 1, cup: 1, blanket: 1 };
const PERSON = 0.88 * BIG; for (const k in PS) PS[k] *= BIG;
// what each place is like: its floor, what lies about on the track (gear) and what stands beside it (props)
const THEMES = {
  wood: { gear: ["headguard", "glove", "footguard", "paddle", "tape", "paddle2", "headguard2", "gloveup"], props: ["shield", "trainer", "paddle", "bottle", "headguard", "trainer", "gloveup", "phone", "paddle2", "footguard", "shield", "bottle", "apple", "slider", "beltroll"], sky: "#e6d8bd" },
  mats: { gear: ["headguard", "glove", "footguard", "medal", "headguard2", "gloveup", "footguard2"], props: ["headguard", "glove", "medal", "footguard", "shield", "bottle", "slider", "phone", "headguard2", "gloveup", "paddle", "tape", "footguard2", "bottle", "beltroll"], sky: "#e6d8bd" },
  field: { gear: ["apple", "cup", "football", "paddle", "headguard", "cup"], props: ["football", "board", "cup", "trainer", "bottle", "board", "blanket", "apple", "trainer", "board", "medal", "cup", "shield", "bottle"], sky: "#b9dcf5" },
};
// THE FAIR (the third level): where everything stands, in the field's own first scale. p.js puts the people there
const FAIR = { stage: [-30, -24, 34, 8], bales: { x: [-26, -12, 2, 16, 30], z: [22, 29, 36] }, castle: [84, 69], van: [-70, 76], wheel: [-152, -56], cakes: [103, -74], tombola: [30, -77], shy: [-48, -80], club: [0, 64] };
const TRACKS = [
  // (3.149: the start straight runs right through the class, between two of its rows; from the top of the hump you come down looking at them again.
  //  calm = a stretch with nothing lying on the track; v = a new letter whenever the route changes, so that old best times are not kept)
  { id: "loop", name: "Training Hall", theme: "wood", folk: "class", tidy: 1, seed: 11, v: "d", calm: { from: [60, 40], to: [-56, 40] },
    pts: [[70, 40], [48, 40], [22, 40], [-4, 40], [-30, 40], [-56, 40], [-78, 39.5], [-93, 34], [-103, 21], [-105, 5], [-98, -9], [-82, -18], [-60, -21], [-40, -24], [-22, -32], [-6, -46], [8, -60], [26, -68], [40, -59], [40, -42], [32, -26], [25, -11], [30, 2], [46, 6], [68, 4], [90, 4], [104, 10], [109, 22], [104, 34], [92, 39.5], [82, 40]],
    fun: { jump: { from: [-46, -24], to: [33, -28], d: 2.7 }, swing: { at: 0.83 } } },
  // (3.150, the competition: up the middle to area 1 between the people sitting watching, right round it past all four judges and the trophy table,
  //  out to the far corner, down on area 2 from the corner and round two sides of it, and along to the podium)
  { id: "squiggle", name: "Competition Arena", theme: "mats", folk: "match", tidy: 1, seed: 23, v: "d", calm: { from: [50, 42], to: [62, -8] },
    pts: [[50, 42], [50, 29.1], [50, 16.1], [50, 3.2], [53.2, -4.6], [61, -7.8], [71.7, -7.8], [79.5, -11], [82.7, -18.8], [82.7, -30], [82.7, -41.2], [79.5, -49], [71.7, -52.2], [57.2, -52.2], [42.8, -52.2], [28.3, -52.2], [20.5, -49], [17.3, -41.2], [17.3, -30], [17.3, -18.8], [14.1, -11], [6.3, -7.8], [-5.2, -7.8], [-16.7, -7.8], [-28.2, -7.8], [-39.7, -7.8], [-48.2, -11.3], [-51.7, -19.8], [-51.7, -29.8], [-56.4, -41.1], [-67.7, -45.8], [-79, -41.1], [-83.7, -29.8], [-83.7, -21.8], [-80.9, -9.1], [-73, 1.2], [-61.8, 10.6], [-50.5, 20], [-44.7, 27.6], [-42.7, 36.9], [-42.7, 47], [-42.7, 57.2], [-39.5, 64.9], [-31.7, 68.2], [-17.5, 68.2], [-3.4, 68.2], [10.7, 68.2], [24.9, 68.2], [39, 68.2], [46.8, 64.9], [50, 57.2]],
    fun: { jump: { from: [-37, -7.8], to: [-83.5, -17], d: -2.7 }, kick: { at: 0.875, side: 1 }, crowd: { at: 0.035, along: 1 } } },
  // (3.150, Dave: not a board-breaking level but a DEMONSTRATION at a summer fair, with people watching. You set off straight at the mats, swing along the front
  //  of them between the display and the people on the hay bales, then go right round the fair: bouncy castle, cake stall, tombola, coconut shy, big wheel, ice cream van.
  //  The id stays "board" so that a phone that had this level picked still finds it)
  { id: "board", name: "Public Demo", theme: "field", folk: "demo", tidy: 1, seed: 37, v: "d", calm: { from: [-64.9, 33.2], to: [42, 14] },
    pts: [[-64.9, 33.2], [-55, 26.3], [-45.2, 19.4], [-37, 15.4], [-28, 14], [-14.4, 14], [-0.8, 14], [12.8, 14], [26.4, 14], [40, 14], [48.4, 15.7], [55.6, 20.4], [64, 28.9], [79.6, 35.4], [95.2, 28.9], [101.6, 13.4], [101.6, -1.3], [101.6, -16], [101.6, -30.6], [94, -49], [75.6, -56.6], [62.6, -56.6], [49.6, -56.6], [38.8, -55.4], [28.5, -51.9], [17.6, -46.9], [-3.5, -42.2], [-24.7, -46.9], [-35.5, -51.9], [-45.9, -55.4], [-56.7, -56.6], [-68.6, -56.6], [-80.5, -56.6], [-98.9, -49], [-106.5, -30.6], [-106.5, -17.8], [-106.5, -5], [-106.5, 7.9], [-106.5, 20.7], [-106.5, 33.5], [-102.7, 43.5], [-93.2, 48.4], [-82.9, 45.8], [-73.9, 39.5]],
    fun: { jump: { from: [42, 14], to: [101.7, 11], d: -2.7 }, chop: { at: 0.115, side: -1 } } },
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
  const P = def.pts.map(q => [q[0] * BIG, q[1] * BIG]), n = P.length, raw = [];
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
// The track point nearest to a place given in the hall's own first scale
function nearPoint(p0) { const x = p0[0] * BIG, z = p0[1] * BIG; let b = 0, q = 1e9; for (let i = 0; i < TR.N; i++) { const dx = x - TR.X[i], dz = z - TR.Z[i], s = dx * dx + dz * dz; if (s < q) { q = s; b = i; } } return b; }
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
  for (let k = 0; k < 6; k++) { const i = straightest(Math.round((k + 0.42) / 6 * N), U(16)); out.boxes.push({ i }); taken.push([i, U(13)]); }
  // a calm stretch (where the track runs between people): boxes only, nothing to hit or to send flying
  if (TR.def.calm) { const a = nearPoint(TR.def.calm.from), half = Math.floor(((nearPoint(TR.def.calm.to) - a + N) % N) / 2); taken.push([TR.w(a + half), half]); }
  // hold-all bags at the side of the track, a quarter of its width: these you have to drive round
  for (let k = 0; k < 3; k++) {
    let at = -1; const c = Math.round((k + 0.72) / 3 * N) % N;
    for (let q = 0; q < N / 3 && at < 0; q += 4) for (const g of [q, -q]) if (at < 0 && free(TR.w(c + g), U(6))) at = TR.w(c + g);
    if (at >= 0) { out.bags.push({ i: at, d: (r() < 0.5 ? 1 : -1) * 3.9 }); taken.push([at, U(9)]); }
  }
  // where the runaway head guards of the last lap roll about
  for (let k = 0; k < 3; k++) for (let q = 0; q < N / 6; q += 6) { const i = [TR.w(Math.round((k + 0.6) / 3 * N) + q), TR.w(Math.round((k + 0.6) / 3 * N) - q)].find(i => free(i, U(3))); if (i != null) { out.rolls.push(i); taken.push([i, U(5)]); break; } }
  // sparring gear lying about on the track, only to be sent flying
  const kinds = shuffle(THEMES[TR.def.theme].gear, r), nk = kinds.length;
  for (let i = U(27); i < N - U(24); i += U(TR.def.tidy ? 30 : 17)) {      // (tidy: about a third as much, Dave: it looked unrealistic)
    if (!free(i, 0)) continue;
    const s = r() < 0.5 ? 1 : -1, n = out.gear.length;
    out.gear.push({ i, d: s * (0.6 + r() * 2.3), kind: kinds[n % nk], ry: r() * TAU }); if (!TR.def.tidy && r() < 0.45) out.gear.push({ i: TR.w(i + U(3)), d: -s * (0.8 + r() * 2.1), kind: kinds[(n + 1) % nk], ry: r() * TAU });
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
// the app's own rounded slab, limb and lump with fewer faces: nobody can see the difference at this size, and the phone has much less to draw
const exL = (shape, depth, bev) => { bev = bev || 0; const g = new T.ExtrudeGeometry(shape, { depth: Math.max(0.02, depth - bev * 2), bevelEnabled: bev > 0, bevelSize: bev, bevelThickness: bev, bevelOffset: -bev, bevelSegments: 1, curveSegments: 3 }); g.translate(0, 0, -(depth - bev * 2) / 2); return g; };
const limbL = (a, b, r) => { const A = new T.Vector3(...a), d = new T.Vector3(...b).sub(A), l = d.length(), g = new T.CapsuleGeometry(r, l, 2, 7); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize())); g.translate(A.x + d.x / 2, A.y + d.y / 2, A.z + d.z / 2); return g; };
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
    const s = W3.scene = new T.Scene(); s.fog = new T.Fog("#e6d8bd", 260, 760);
    W3.cam = new T.PerspectiveCamera(CFG.CAM.tall.fov, 1, 1, 1100);
    s.add(new T.HemisphereLight("#fffaf0", "#9a8f88", 0.82));
    const sun = new T.DirectionalLight("#fff3df", 0.72); sun.position.set(50, 90, 35); s.add(sun);
    W3.mLit = new T.MeshLambertMaterial({ vertexColors: true });
    W3.mShiny = new T.MeshPhongMaterial({ vertexColors: true, shininess: 55, specular: "#5a5a5a" });
    W3.mCar = new T.MeshPhongMaterial({ vertexColors: true, shininess: 95, specular: "#8c8c8c" });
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
    W3.mBelt = new T.MeshLambertMaterial({ vertexColors: true, map: W3.beltTex, side: T.DoubleSide });
    W3.mFlat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
    buildRoom(); buildCars(); buildPools();
    W3.ok = true; size(); return true;
  } catch (e) { console.error(e); return false; }
}
function size() {
  if (!W3.r) return;
  const w = innerWidth, h = innerHeight;
  W3.r.setPixelRatio(W3.pr); W3.r.setSize(w, h, false);
  W3.cam.aspect = w / h; W3.fov0 = W3.cam.fov = (w < h ? CFG.CAM.tall : CFG.CAM.wide).fov; W3.cam.updateProjectionMatrix();
}

/* ---------- the hall: jigsaw mats, walls, and a few things round the edge ---------- */
const MAT_RED = "#c23a4b", MAT_BLUE = "#2f59b4", TILE = 11;
function matTexture() {
  // two by two foam mats, red and blue, with rounded jigsaw teeth where they join
  return canvasTex(1024, 1024, (c, W) => {
    const H = W / 2, col = (i, j) => ((i + j) & 1) ? MAT_BLUE : MAT_RED, TEETH = 11, P = H / TEETH, D = 13, F = 4.5, r = rng(5);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { c.fillStyle = col(i, j); c.fillRect(i * H, j * H, H, H); }
    // the line of the join, along x from 0 to H: teeth a little wider at the tip than at the neck, with soft corners
    const join = () => { c.moveTo(0, D); for (let k = 0; k < TEETH; k++) { const a = (k + 0.25) * P, b = (k + 0.75) * P; c.lineTo(a - F, D); c.quadraticCurveTo(a + 1, D, a, D - 8); c.lineTo(a - F, -D + 7); c.quadraticCurveTo(a - F - 1, -D, a + 4, -D); c.lineTo(b - 4, -D); c.quadraticCurveTo(b + F + 1, -D, b + F, -D + 7); c.lineTo(b, D - 8); c.quadraticCurveTo(b - 1, D, b + F, D); } c.lineTo(H, D); };
    const each = f => { for (const ox of [-W, 0, W]) for (const oy of [-W, 0, W]) for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) for (const v of [0, 1]) { c.save(); c.translate(ox + i * H, oy + j * H); if (v) c.transform(0, 1, 1, 0, 0, 0); f(col(i, j), col(i, j + 1)); c.restore(); } };
    each((a, b) => { c.fillStyle = b; c.fillRect(0, -1, H, D + 1); c.fillStyle = a; c.beginPath(); join(); c.closePath(); c.fill(); });
    // the foam: a raised woven pattern, lit from one side
    for (let y = 0; y < W; y += 8) for (let x = 0; x < W; x += 8) {
      const o = ((x + y) >> 3) & 1, n = r() * 0.05; c.fillStyle = "rgba(255,255,255," + (0.085 + n) + ")"; if (o) c.fillRect(x + 1, y + 1, 6, 2.4); else c.fillRect(x + 1, y + 1, 2.4, 6);
      c.fillStyle = "rgba(0,0,20," + (0.13 + n) + ")"; if (o) c.fillRect(x + 1, y + 5, 6, 2.4); else c.fillRect(x + 5, y + 1, 2.4, 6);
    }
    // each mat has been walked on: soft lighter and darker patches (drawn round the edges too, so the pattern joins up)
    for (let k = 0; k < 26; k++) { const x = r() * W, y = r() * W, q = 50 + r() * 110, l = r() < 0.5; for (const ox of [-W, 0, W]) for (const oy of [-W, 0, W]) { const g = c.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, q); g.addColorStop(0, l ? "rgba(255,255,255,.055)" : "rgba(0,0,30,.075)"); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(x + ox - q, y + oy - q, q * 2, q * 2); } }
    // the joins: a dark gap with a light lip beside it
    each(() => { c.lineJoin = "round"; c.beginPath(); join(); c.save(); c.translate(1.8, 2.2); c.strokeStyle = "rgba(255,255,255,.2)"; c.lineWidth = 2.4; c.stroke(); c.restore(); c.strokeStyle = "rgba(10,8,30,.6)"; c.lineWidth = 2.6; c.stroke(); });
  }, true);
}
// pale floorboards with a bit of shine, and grass that has just been mown in stripes
function woodTexture() {
  return canvasTex(1024, 1024, (c, W) => {
    const r = rng(8), rows = 16, h = W / rows, tone = ["#c98f52", "#d39c5f", "#bf8547", "#d8a468", "#c68a4c"];
    for (let y = 0; y < rows; y++) { let x = -r() * 400; const x0 = x; const cuts = []; while (x < W) { const l = 260 + r() * 260; cuts.push([x, l, tone[Math.floor(r() * 5)]]); x += l; }
      for (const [a, l, t] of cuts) { c.fillStyle = t; c.fillRect(a, y * h, l, h); for (let k = 0; k < 9; k++) { const gy = y * h + r() * h; c.strokeStyle = "rgba(95,55,20," + (0.05 + r() * 0.13) + ")"; c.lineWidth = 1 + r() * 1.6; c.beginPath(); c.moveTo(a, gy); c.bezierCurveTo(a + l * 0.3, gy + (r() - 0.5) * 9, a + l * 0.6, gy + (r() - 0.5) * 9, a + l, gy); c.stroke(); } c.fillStyle = "rgba(60,30,8,.6)"; c.fillRect(a, y * h, 2.4, h); for (const q of [10, l - 12]) { c.beginPath(); c.arc(a + q, y * h + h * 0.25, 2, 0, TAU); c.arc(a + q, y * h + h * 0.75, 2, 0, TAU); c.fill(); } }
      c.fillStyle = "rgba(60,30,8,.55)"; c.fillRect(0, y * h, W, 2.4); c.fillStyle = "rgba(255,240,210,.22)"; c.fillRect(0, y * h + 3, W, 2); }
  }, true);
}
function grassTexture() {
  return canvasTex(1024, 1024, (c, W) => {
    const r = rng(12); for (const k of [0, 1]) { c.fillStyle = k ? "#5f9a3c" : "#4f8a33"; c.fillRect(k * W / 2, 0, W / 2, W); }
    c.lineCap = "round"; for (let k = 0; k < 15000; k++) { const x = r() * W, y = r() * W, l = 9 + r() * 15, a = (x < W / 2 ? -1 : 1) * (0.9 + r() * 0.9), v = r(); c.strokeStyle = v < 0.4 ? "rgba(30,70,18,.42)" : v < 0.8 ? "rgba(140,196,84,.36)" : "rgba(206,226,130,.28)"; c.lineWidth = 1.4 + r() * 1.6; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l * 0.4, y + Math.sin(a) * l * 0.4, x + Math.cos(a + 0.5) * l, y + Math.sin(a + 0.5) * l); c.stroke(); }
  }, true);
}
// put up the right place for a circuit: floor, walls or open air, sky
function setPlace(name) {
  const th = THEMES[name], rep = (t, u) => { t.repeat.set(CFG.ROOM_X * 2 / u, CFG.ROOM_Z * 2 / u); t.anisotropy = W3.r.capabilities.getMaxAnisotropy(); return t; };
  const M = W3.floors[name] = W3.floors[name] || (name === "wood" ? new T.MeshPhongMaterial({ map: rep(woodTexture(), 25), shininess: 38, specular: "#3a3128" }) : new T.MeshLambertMaterial({ map: name === "field" ? rep(grassTexture(), 32) : rep(matTexture(), TILE * 2) }));
  W3.floor.material = M; W3.hall.visible = name !== "field"; if (name === "field" && !W3.field) buildField(); if (W3.field) W3.field.visible = name === "field";
  W3.r.setClearColor(th.sky); W3.scene.fog.color.set(th.sky);
}
// the summer fair: a field with a hedge, bunting and trees round it, and in it the mats for the display, hay bales to sit on, a bouncy castle,
// stalls, an ice cream van and (over the hedge) a big wheel. Everything is its true size beside the people: a van is three people long
function buildField() {
  const s = W3.field = new T.Group(), RX = CFG.ROOM_X / BIG, RZ = CFG.ROOM_Z / BIG, parts = [], q = rng(77), add = (g, c, x, y, z, ...m) => parts.push({ g, c, m: M4(x, y, z, ...m) }), GR = ["#3f7a2c", "#4a8a33", "#37702a", "#55963a"], FL = ["#e02b2b", "#ffd23d", "#2a62d8", "#ffffff", "#2fa84a"], F = FAIR; W3.scene.add(s);
  s.scale.setScalar(BIG); const out = new T.Mesh(new T.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color: "#5a9238" })); out.position.y = -0.3; s.add(out);
  const side = (len, f) => { for (let u = -len; u <= len; u += 7) f(u + (q() - 0.5) * 2); };
  const hedge = (x, z) => add(t3Blob(6.4 + q() * 1.6, 1), GR[Math.floor(q() * 4)], x, 4.6, z, q(), q(), 0, 1, 1.1 + q() * 0.25, 1);
  for (const e of [-1, 1]) { side(RX, x => hedge(x, e * (RZ + 3))); side(RZ, z => hedge(e * (RX + 3), z)); }
  const tree = (x, z, h) => { if (Math.hypot(x - F.wheel[0], z - F.wheel[1]) < 62) { for (let k = 0; k < 15; k++) q(); return; } add(cyl(2.2, 1.5, h, 8), "#6b4a2c", x, h / 2, z); for (let k = 0; k < 5; k++) add(t3Blob(9 + q() * 5, 1), GR[Math.floor(q() * 4)], x + (q() - 0.5) * 14, h + 2 + q() * 11, z + (q() - 0.5) * 14); };
  for (let k = 0; k < 11; k++) for (const e of [-1, 1]) tree(-RX - 10 + k * 27 + q() * 9, e * (RZ + 34 + q() * 16), 24 + q() * 12); for (let k = 0; k < 5; k++) for (const e of [-1, 1]) tree(e * (RX + 32 + q() * 14), -RZ + 20 + k * 36 + q() * 9, 22 + q() * 12);
  // bunting on poles all round
  const flags = (ax, az, bx, bz) => { const n = 10; for (const [x, z] of [[ax, az], [bx, bz]]) add(cyl(0.35, 0.3, 21, 6), "#d9d2c2", x, 10.5, z); for (let k = 0; k < n; k++) { const f = (k + 0.5) / n, y = 20.4 - Math.sin(f * Math.PI) * 4; add(t3Ex(t3Poly([[-0.95, 0], [0.95, 0], [0, -2.2]]), 0.06), FL[k % 5], lerp(ax, bx, f), y, lerp(az, bz, f), 0, -Math.atan2(bz - az, bx - ax)); } };
  for (let k = 0; k < 8; k++) for (const e of [-1, 1]) flags(-RX + 4 + k * 29, e * (RZ - 5), -RX + 33 + k * 29, e * (RZ - 5)); for (let k = 0; k < 6; k++) for (const e of [-1, 1]) flags(e * (RX - 5), -RZ + 5 + k * 29, e * (RX - 5), -RZ + 34 + k * 29);
  // the writing on everything: one picture with a line for each sign
  const SIGNS = ["TAEKWONDO DEMONSTRATION", "CAKES", "TOMBOLA", "COCONUT SHY", "ICE CREAM"], sg = new Geo();
  // a sign facing +z (south) or -z: x0..x1 along it, y0..y1 up it
  const sign = (n, x0, x1, y0, y1, z, south) => { const v0 = 1 - (n + 1) / SIGNS.length, v1 = 1 - n / SIGNS.length, a = south ? x0 : x1, b = south ? x1 : x0; sg.quad([a, y0, z], [b, y0, z], [b, y1, z], [a, y1, z], [0, 0, south ? 1 : -1], "#fff", [0, v0, 1, v0, 1, v1, 0, v1]); };
  // a gazebo with a table under it
  const gazebo = (x, z, c) => { for (const a of [-1, 1]) for (const b of [-1, 1]) add(cyl(0.4, 0.4, 22, 8), "#e8e8ea", x + a * 13, 11, z + b * 13); add(new T.ConeGeometry(20.5, 8, 4, 1).rotateY(Math.PI / 4), c, x, 26, z); for (const b of [-1, 1]) { add(t3Box(28.4, 2.6, 0.2), c, x, 21, z + b * 14.1); add(t3Box(0.2, 2.6, 28.4), c, x + b * 14.1, 21, z); } add(t3Box(18, 0.5, 7), "#f4f1ea", x, 8, z); for (const a of [-8, 8]) add(t3Box(0.5, 8, 6), "#8a8f9c", x + a, 4, z); };
  { // the cake stall
    const [x, z] = F.cakes; gazebo(x, z, "#f2f0e8"); sign(1, x - 9.3, x + 9.3, 19.8, 22.2, z + 14.3, true);
    [[-6, "#f29fb5", "#e0356b"], [-1.4, "#fbf6ea", "#d8322f"], [3.4, "#6b3f24", "#f4d9a0"]].forEach(([dx, c, top], k) => { add(cyl(1.3, 1.5, 0.3, 14), "#f4f1ea", x + dx, 8.4, z + 0.4); add(cyl(1.7, 1.7, 1.5, 16), c, x + dx, 9.3, z + 0.4); add(cyl(1.75, 1.75, 0.25, 16), top, x + dx, 10.1, z + 0.4); add(ball(0.32, 8, 6), "#d8262c", x + dx, 10.45, z + 0.4); });
    for (let k = 0; k < 6; k++) { add(cyl(0.42, 0.55, 0.7, 8), ["#e9c98a", "#d9b06a"][k % 2], x + 6.4 + (k % 2) * 1.4, 8.6, z - 2 + (k >> 1) * 1.6); add(ball(0.5, 8, 6), ["#f29fb5", "#fbf6ea", "#8ecbe8"][k % 3], x + 6.4 + (k % 2) * 1.4, 9.1, z - 2 + (k >> 1) * 1.6); } }
  { // the tombola: a drum to turn, and prizes
    const [x, z] = F.tombola; gazebo(x, z, "#d8322f"); sign(2, x - 9.3, x + 9.3, 19.8, 22.2, z + 14.3, true);
    add(cyl(2.3, 2.3, 4.6, 8), "#e0b23a", x - 5, 11.2, z, 0, 0, Math.PI / 2); for (const e of [-1, 1]) { add(t3Box(0.4, 3.4, 0.5), "#6b4a2c", x - 5 + e * 2.6, 9.9, z); add(cyl(2.35, 2.35, 0.3, 8), "#b8862a", x - 5 + e * 2.2, 11.2, z, 0, 0, Math.PI / 2); }
    [[0.5, "#2a62d8", 1.6, 2.2], [2.6, "#2fa84a", 1.3, 1.5], [4.4, "#f29fb5", 1.8, 1.2], [6.6, "#ffd23d", 1.4, 2.6]].forEach(([dx, c, w, h]) => add(t3Box(w, h, w), c, x + dx, 8.25 + h / 2, z + 0.6, 0, dx));
    for (const dx of [1.6, 5.6]) { add(ball(1.0, 10, 8), "#b9824a", x + dx, 9.2, z - 1.9); add(ball(0.72, 10, 8), "#b9824a", x + dx, 10.6, z - 1.9); for (const e of [-1, 1]) add(ball(0.3, 6, 5), "#9a6a3a", x + dx + e * 0.55, 11.25, z - 1.9); } }
  { // the club's own gazebo behind the audience, with the kit bags under it
    const [x, z] = F.club; gazebo(x, z, "#2a62d8");
    for (const [dx, dz, rot] of [[-7, 6, 0.4], [6, 7.5, -0.3]]) { const b = M4(x + dx, 0, z + dz, 0, rot, 0, PS.holdall / BIG); for (const p of PROPS.holdall.build()) parts.push({ g: p.g, c: p.c, c2: p.c2, m: p.m ? b.clone().multiply(p.m) : b }); } }
  { // the coconut shy: a striped sheet at the back, coconuts on posts, a plank to throw from
    const [x, z] = F.shy; for (let k = 0; k < 17; k++) add(t3Box(2, 22, 0.4), k % 2 ? "#f4f1ea" : "#d8322f", x - 16 + k * 2, 11, z - 4); for (const e of [-1, 1]) add(cyl(0.5, 0.45, 24, 6), "#8a5a34", x + e * 17.4, 12, z - 4);
    add(t3Box(30, 4, 0.5), "#22305f", x, 24, z - 3.7); sign(3, x - 14, x + 14, 22.2, 25.8, z - 3.4, true);
    for (let k = 0; k < 5; k++) { const px = x - 12 + k * 6; add(cyl(0.4, 0.35, 11.6, 6), "#8a5a34", px, 5.8, z + 2); add(cyl(0.75, 1.0, 0.9, 10), "#d8322f", px, 11.9, z + 2); if (k !== 3) add(ball(1.2, 12, 9), "#6b4a2c", px, 13.2, z + 2, 0, 0, 0, 1, 1.12, 1); }
    add(ball(1.2, 12, 9), "#6b4a2c", x + 7.6, 1.1, z + 4.4, 0.4, 0, 1.2, 1, 1.12, 1);      // one that has been knocked off
    add(t3Box(30, 0.5, 2.2), "#bd8650", x, 7, z + 14); for (const e of [-12, 12]) for (const d of [-1, 1]) add(t3Box(0.5, 7.4, 0.5), "#8a5a34", x + e, 3.5, z + 14 + d * 1.6, d * -0.22); add(cyl(1.3, 1.6, 1.8, 10), "#c9ccd6", x + 9, 8.2, z + 14); for (let k = 0; k < 3; k++) add(ball(0.55, 8, 6), ["#e02b2b", "#ffd23d", "#2a62d8"][k], x + 8.6 + (k % 2) * 0.8, 9.2 + (k >> 1) * 0.5, z + 13.7 + (k % 2) * 0.5); }
  { // the bouncy castle: a fat blue base, a turret at each corner, striped walls, and a way in at the front (the side the track is on)
    const [x, z] = F.castle, R = "#e02b2b", Y = "#ffd23d", B = "#2a62d8";
    add(t3Ex(t3RR(46, 36, 5), 6, 1.6), B, x, 3, z, -Math.PI / 2); add(t3Box(39, 1, 29), Y, x, 6.4, z);
    for (const a of [-1, 1]) for (const b of [-1, 1]) { add(cyl(3.7, 3.7, 26, 12), a * b > 0 ? R : Y, x + a * 20, 19, z + b * 15); add(new T.ConeGeometry(4.9, 8, 12), a * b > 0 ? Y : R, x + a * 20, 36, z + b * 15); add(ball(0.9, 8, 6), B, x + a * 20, 40.4, z + b * 15); }
    for (let k = 0; k < 6; k++) add(t3Ex(t3RR(5.6, 17, 2), 3.4, 1), k % 2 ? R : Y, x - 14 + k * 5.6, 14.5, z + 15); for (const a of [-1, 1]) for (let k = 0; k < 4; k++) add(t3Ex(t3RR(5.6, 12, 2), 3.4, 1), k % 2 ? B : R, x + a * 20, 12, z - 8.4 + k * 5.6, 0, Math.PI / 2);
    add(t3Ex(t3RR(33, 4, 1.8), 3.4, 1), Y, x, 28, z - 15); add(t3Ex(t3RR(18, 7, 2.4), 3.4, 1.2), B, x, 1.7, z - 21.5, -Math.PI / 2); }
  { // the ice cream van: cab to the west, the hatch and its awning on the side the queue is, a giant cornet on the roof
    const [x, z] = F.van, W = "#fbf6ea", P = "#f29fb5", K = "#1b1b20";
    add(t3Ex(t3RR(36, 17, 2.2), 20, 1), W, x + 6, 13.5, z); add(t3Box(36.3, 5, 20.3), P, x + 6, 7.6, z); add(t3Ex(t3RR(16, 11.5, 2.4), 19, 1), W, x - 19.6, 10.75, z); add(t3Box(16.2, 3.2, 19.3), P, x - 19.6, 6.7, z);
    add(t3Box(0.5, 5.4, 15.6), "#4a6f93", x - 27.5, 12.4, z); for (const e of [-1, 1]) { add(t3Box(7, 4.6, 0.5), "#4a6f93", x - 21, 12.6, z + e * 9.4); add(ball(0.95, 8, 6), "#ffe9a0", x - 27.6, 8.4, z + e * 6.6); } add(t3Box(0.6, 1.6, 17), "#c9ccd6", x - 27.7, 5.6, z);
    for (const wx of [-19, 16]) for (const e of [-1, 1]) { add(cyl(4.2, 4.2, 3, 14), K, x + wx, 4.2, z + e * 9, Math.PI / 2); add(cyl(2, 2, 3.2, 10), "#c9ccd6", x + wx, 4.2, z + e * 9, Math.PI / 2); }
    add(t3Box(17, 8.4, 0.5), "#3a2a2a", x + 8, 15, z - 10); add(t3Box(19, 0.6, 3.2), "#c9ccd6", x + 8, 10.7, z - 11.4); for (let k = 0; k < 6; k++) add(t3Box(3.2, 0.4, 7.4), k % 2 ? W : P, x + 0 + k * 3.2, 20.4, z - 13.2, -0.35);
    sign(4, x - 3, x + 19, 22.4, 25.2, z - 9.97, false); add(t3Box(22.6, 3.3, 0.3), "#e0356b", x + 8, 23.8, z - 9.8);
    add(new T.ConeGeometry(3.3, 9.5, 12), "#d9a35a", x + 8, 26.6, z, Math.PI); add(ball(3.7, 14, 10), "#fff7e6", x + 8, 33.2, z); add(ball(2.5, 12, 8), "#fff7e6", x + 8, 36.8, z); add(t3Box(0.8, 5.4, 0.8), "#5a3a22", x + 9.6, 36.6, z + 0.6, 0.3, 0, -0.5); }
  { // the mats laid out on the grass for the display, and the banner behind them
    const [x0, z0, x1, z1] = F.stage; for (let x = x0; x < x1; x += 8) for (let z = z0; z < z1; z += 8) add(t3Box(7.86, 0.5, 7.86), ((x - x0) / 8 + (z - z0) / 8) % 2 ? MAT_BLUE : MAT_RED, x + 4, 0.25, z + 4);
    for (const px of [x0 + 4, x1 - 4]) { add(cyl(0.5, 0.45, 28, 8), "#e8e8ea", px, 14, z0 - 3); add(t3Box(3.4, 0.6, 3.4), "#8a8f9c", px, 0.3, z0 - 3); } add(t3Box(x1 - x0 - 7, 7.6, 0.3), "#22305f", (x0 + x1) / 2, 23, z0 - 3.2); sign(0, x0 + 4.6, x1 - 4.6, 19.7, 26.3, z0 - 2.95, true); }
  // hay bales in rows for the audience, and a couple of spare ones
  for (const z of F.bales.z) for (const x of F.bales.x) { const a = (q() - 0.5) * 0.12; add(t3Ex(t3RR(10, 4.4, 0.7), 5, 0.3), "#d9b85a", x, 2.2, z, 0, a); for (const e of [-2.6, 2.6]) add(t3Box(0.3, 4.5, 5.1), "#b8923a", x + e, 2.2, z, 0, a); }
  // the big wheel, over the hedge: the stand here, the wheel itself turns (drawFolk in p.js)
  { const [x, z] = F.wheel, H = 52, R = 42, w = [];
    for (const e of [-1, 1]) for (const d of [-1, 1]) add(t3Limb([x + e * 5.5, H, z], [x + e * 7, 0, z + d * 26], 1.3), "#e8e8ea"); add(cyl(1.8, 1.8, 13, 10), "#8a8f9c", x, H, z, 0, 0, Math.PI / 2);
    for (const e of [-1, 1]) { w.push({ g: new T.TorusGeometry(R, 0.75, 6, 44), c: "#e02b2b", m: M4(e * 3.4, 0, 0, 0, Math.PI / 2) }, { g: new T.TorusGeometry(R * 0.5, 0.5, 5, 28), c: "#ffd23d", m: M4(e * 3.4, 0, 0, 0, Math.PI / 2) }); for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; w.push({ g: t3Limb([e * 3.4, 0, 0], [e * 3.4, Math.cos(a) * R, Math.sin(a) * R], 0.42), c: "#f4f1ea" }); } }
    for (let k = 0; k < 12; k++) { const a = (k + 0.5) / 12 * TAU, c = ["#e02b2b", "#ffd23d", "#2a62d8", "#2fa84a"][k % 4]; w.push({ g: ball(4.3, 12, 9), c, m: M4(0, Math.cos(a) * 42, Math.sin(a) * 42, 0, 0, 0, 0.8, 1, 1) }); }
    w.push({ g: cyl(4, 4, 8, 12), c: "#ffd23d", m: M4(0, 0, 0, 0, 0, Math.PI / 2) });
    const m = W3.wheel = new T.Mesh(t3Merge(w), W3.mLit); m.position.set(x, H, z); s.add(m); }
  inPieces(s, parts, W3.mLit, 62);
  W3.signTex = canvasTex(1024, 640, (c, w, h) => { const n = SIGNS.length, rh = h / n, BG = ["#22305f", "#f2f0e8", "#d8322f", "#22305f", "#e0356b"], FG = ["#ffffff", "#c2384a", "#ffffff", "#ffd23d", "#ffffff"]; c.textAlign = "center"; c.textBaseline = "middle"; SIGNS.forEach((t, k) => { c.fillStyle = BG[k]; c.fillRect(0, k * rh, w, rh); c.fillStyle = FG[k]; c.font = "900 " + (k ? 96 : 74) + "px 'Trebuchet MS', Arial, sans-serif"; c.fillText(t, w / 2, k * rh + rh / 2 + 4, w - 40); }); });
  s.add(new T.Mesh(sg.build(), new T.MeshLambertMaterial({ map: W3.signTex })));
}
// one mesh for each patch of ground, so that only what is in view gets drawn
function inPieces(group, parts, mat, size) {
  const cells = {}; for (const q of parts) { const e = q.m ? q.m.elements : null, k = e ? Math.floor(e[12] / size) + "_" + Math.floor(e[14] / size) : "0"; (cells[k] = cells[k] || []).push(q); }
  for (const k in cells) group.add(new T.Mesh(t3Merge(cells[k]), mat));
}
function buildRoom() {
  const s = W3.hall = new T.Group(), RX = CFG.ROOM_X / BIG, RZ = CFG.ROOM_Z / BIG, WH = 44, OAK = "#8a5a34", OAK2 = "#a8713f";
  s.scale.setScalar(BIG); W3.floors = {}; W3.scene.add(s, W3.floor = new T.Mesh(new T.PlaneGeometry(CFG.ROOM_X * 2, CFG.ROOM_Z * 2).rotateX(-Math.PI / 2)));
  // the walls: cream plaster between oak posts, with a row of small-paned windows along the top
  const wt = canvasTex(512, 1024, (c, w, h) => {
    const y = u => h * (1 - u / WH), g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#f4ead6"); g.addColorStop(1, "#dccbac"); c.fillStyle = g; c.fillRect(0, 0, w, h);
    const wx = 60, ww = w - 120, wy = y(40), wh = y(27) - wy, sky = c.createLinearGradient(0, wy, 0, wy + wh); sky.addColorStop(0, "#9cc4ee"); sky.addColorStop(1, "#e4f1fb");
    c.fillStyle = "#6f4526"; c.fillRect(wx - 14, wy - 14, ww + 28, wh + 28); c.fillStyle = sky; c.fillRect(wx, wy, ww, wh);
    c.fillStyle = "rgba(255,255,255,.35)"; c.beginPath(); c.moveTo(wx + 40, wy + wh); c.lineTo(wx + 150, wy); c.lineTo(wx + 230, wy); c.lineTo(wx + 120, wy + wh); c.fill();
    c.fillStyle = "#7d4f2c"; for (let k = 1; k < 5; k++) c.fillRect(wx + ww * k / 5 - 4, wy, 8, wh); for (let k = 1; k < 3; k++) c.fillRect(wx, wy + wh * k / 3 - 4, ww, 8);
    c.fillStyle = OAK2; c.fillRect(0, y(9), w, h); c.fillStyle = "rgba(50,25,5,.28)"; for (let x = 0; x < w; x += 42) c.fillRect(x, y(9), 4, h); c.fillStyle = "#6f4526"; c.fillRect(0, y(9.6), w, 20); c.fillRect(0, h - 40, w, 40);
    const q = rng(9); for (let k = 0; k < 260; k++) { c.fillStyle = "rgba(60,30,8," + q() * 0.1 + ")"; c.fillRect(q() * w, y(9) + q() * h * 0.2, 30 + q() * 60, 2); }
  }, true);
  const walls = new Geo(), wall = (len, x, z, ry) => { const c = Math.cos(ry), sn = Math.sin(ry), n = Math.round(len / 24), at = (u, y) => [x + u * c, y, z - u * sn]; walls.quad(at(-len / 2, 0), at(len / 2, 0), at(len / 2, WH), at(-len / 2, WH), [sn, 0, c], "#fff", [0, 0, n, 0, n, 1, 0, 1]); };
  wall(RX * 2, 0, -RZ, 0); wall(RX * 2, 0, RZ, Math.PI); wall(RZ * 2, -RX, 0, Math.PI / 2); wall(RZ * 2, RX, 0, -Math.PI / 2); s.add(new T.Mesh(walls.build(), new T.MeshLambertMaterial({ map: wt })));      // (all four in one piece)
  const parts = [], add = (g, c, x, y, z, ...m) => parts.push({ g, c, m: M4(x, y, z, ...m) });
  // posts and beams standing proud of the walls
  const along = (len, f) => { const n = Math.round(len / 24); for (let k = 0; k <= n; k++) f(-len / 2 + k * len / n); };
  for (const z of [-1, 1]) { along(RX * 2, x => add(t3Box(2.2, WH, 1.6), OAK, x, WH / 2, z * (RZ - 0.8))); for (const y of [25.5, 42]) add(t3Box(RX * 2, 1.6, 1.3), OAK, 0, y, z * (RZ - 0.65)); }
  for (const x of [-1, 1]) { along(RZ * 2, z => add(t3Box(1.6, WH, 2.2), OAK, x * (RX - 0.8), WH / 2, z)); for (const y of [25.5, 42]) add(t3Box(1.3, 1.6, RZ * 2), OAK, x * (RX - 0.65), y, 0); }
  // stacks of spare mats in the corners, and mats stood on end against the wall
  const stack = (x, z, n, ry) => { for (let k = 0; k < n * 3; k++) add(t3Box(11, 0.62, 11), k % 2 ? "#c2384a" : "#2c54ac", x + (k % 3 - 1) * 0.3, 0.32 + k * 0.64, z + ((k * 2) % 3 - 1) * 0.3, 0, ry + k * 0.02); };
  stack(-RX + 12, -RZ + 11, 5, 0.1); stack(-RX + 25, -RZ + 11, 3, -0.05); stack(RX - 13, RZ - 11, 5, -0.2); stack(RX - 12, -RZ + 11, 4, 0.2); stack(-RX + 12, RZ - 11, 3, -0.1);
  const stood = (x, z, sd) => { for (let k = 0; k < 9; k++) add(t3Box(0.62, 11, 11), k % 2 ? "#c2384a" : "#2c54ac", x + k * 0.8, 5.7, z + sd * 0.6, sd * -0.09, 0, 0); };
  stood(-62, -RZ + 8, -1); stood(30, RZ - 8, 1);
  // benches along all four walls
  const bench = (x, z, ry) => { const b = M4(x, 0, z, 0, ry), p = (g, c, ...m) => parts.push({ g, c, m: b.clone().multiply(M4(...m)) }); for (const d of [-1.9, 0, 1.9]) p(t3Box(34, 0.8, 1.6), "#bd8650", 0, 5, d); for (const e of [-13, 13]) { p(t3Box(1.4, 4.7, 5), OAK, e, 2.35, 0); } p(t3Box(26, 1, 1), OAK, 0, 2.2, 0); };
  bench(-14, -RZ + 7, 0); bench(52, -RZ + 7, 0); bench(-30, RZ - 7, 0); bench(-RX + 7, 4, Math.PI / 2); bench(RX - 7, -8, Math.PI / 2);
  // punch bags on chains
  for (const [x, z] of [[66, RZ - 12], [82, RZ - 12], [22, -RZ + 11], [-RX + 12, -36]]) { add(cyl(2.05, 2.05, 15, 20), "#1d1d24", x, 13.5, z); for (const y of [8.6, 18.4]) add(cyl(2.12, 2.12, 0.9, 20), "#3c3e4a", x, y, z); add(cyl(2.05, 0.6, 1.6, 20), "#2b2c36", x, 21.8, z); add(cyl(0.22, 0.22, 21, 6), "#8a8f9c", x, 33, z); }
  // ----- 3.149 (Dave: from low down you look across the hall, so there must be something on every wall and at the end of every straight) -----
  bench(-RX + 7, 42, Math.PI / 2);
  // double doors with a green exit sign over them, and a fire extinguisher (everybody knows how big one of those is)
  { const x = RX - 0.3, z = 28;
    add(t3Box(0.8, 24.6, 20.4), OAK, x, 12.3, z);
    for (const e of [-1, 1]) { add(t3Box(0.9, 22.6, 9), "#4a6f93", x - 0.1, 11.3, z + e * 4.65); add(t3Box(1, 6.4, 3.6), "#cfe6f4", x - 0.15, 15.8, z + e * 4.65); add(t3Box(1.6, 0.5, 6.6), "#c9ccd6", x - 0.6, 9.4, z + e * 4.65); }
    add(t3Box(0.7, 3.6, 8.4), "#1f9d55", x - 0.2, 27.6, z); add(t3Box(0.75, 2, 1.5), "#ffffff", x - 0.22, 27.6, z - 2.3); add(t3Box(0.75, 0.6, 3.2), "#ffffff", x - 0.22, 27.6, z + 1.4);
    add(cyl(1.05, 1.05, 4.8, 12), "#d8262c", x - 1.25, 7.4, z + 14.5); add(cyl(0.5, 0.32, 1.1, 8), "#1b1b20", x - 1.25, 10.3, z + 14.5); add(t3Box(0.25, 2.2, 1.6), "#f3f1ea", x - 0.25, 7.7, z + 14.5); add(t3Box(0.5, 3.2, 3.2), "#d8262c", x - 0.1, 14.6, z + 14.5); }
  // a basketball hoop high on each end wall (it is a sports hall the rest of the week)
  for (const e of [-1, 1]) { const x = e * (RX - 0.5);
    add(t3Box(0.6, 11, 17), "#f4f2ea", x, 32.5, 0); for (const [h, w, y, z] of [[0.4, 6.6, 31.8, 0], [0.4, 6.6, 27.6, 0], [4.6, 0.4, 29.7, -3.1], [4.6, 0.4, 29.7, 3.1]]) add(t3Box(0.7, h, w), "#e0762a", x, y, z);
    add(new T.TorusGeometry(2.3, 0.2, 5, 14), "#e0762a", x - e * 3.2, 28.2, 0, Math.PI / 2); add(t3Box(1.4, 0.5, 1), "#e0762a", x - e * 0.8, 28.2, 0); add(cyl(1.5, 2.25, 3.4, 10), "#f6f4ee", x - e * 3.2, 26.4, 0); }
  // wall bars, a rack of belts in the order you earn them, a clock, and coats and bags on pegs (all on the long wall the hump goes up to)
  { const z = -RZ + 0.6;
    for (const u of [-12, 0, 12]) add(t3Box(1.3, 30, 1.7), OAK2, -78 + u, 16, z + 0.7); for (let k = 0; k < 12; k++) add(t3Box(25, 0.7, 0.7), "#dcb780", -78, 4 + k * 2.3, z + 1);
    add(t3Box(22, 1.4, 0.8), OAK, 13, 24.2, z); ["#f4f4f0", "#ffd21f", "#18a04a", "#1f5fe0", "#e02626", "#1a1a20"].forEach((c, k) => { const x = 13 - 8.75 + k * 3.5; add(t3Box(1.5, 9.6, 0.4), c, x - 0.5, 19, z + 0.3, 0, 0, 0.03); add(t3Box(1.5, 8.2, 0.4), c, x + 0.5, 19.7, z + 0.55, 0, 0, -0.04); add(t3Box(2.6, 1.3, 0.9), c, x, 23.6, z + 0.6); });
    add(cyl(3.3, 3.3, 0.5, 20), "#22232b", 84, 33, z + 0.2, Math.PI / 2); add(cyl(2.9, 2.9, 0.56, 20), "#f8f6f0", 84, 33, z + 0.22, Math.PI / 2); add(t3Box(0.3, 2.2, 0.1), "#22232b", 84, 34, z + 0.55); add(t3Box(0.26, 1.6, 0.1), "#22232b", 84.6, 32.6, z + 0.55, 0, 0, -2.2);
    add(t3Box(31, 1, 0.6), OAK, -14, 19.4, z); for (let k = 0; k < 7; k++) add(t3Box(0.5, 0.5, 1.6), "#c9ccd6", -27 + k * 4.4, 19.4, z + 0.8);
    for (const [k, c, w, h] of [[0, "#2d5fa8", 4.4, 8], [1, "#c0392b", 4, 7], [3, "#3d7a4a", 4.6, 8.4], [4, "#22232b", 3.6, 5], [6, "#e0a13a", 4.2, 7.4]]) { add(t3Box(w, h, 1.5), c, -27 + k * 4.4, 19 - h / 2, z + 1.1); add(t3Box(w * 0.5, 1, 1.55), shade(c, 0.75), -27 + k * 4.4, 19 - h * 0.3, z + 1.12); } }
  // kit bags and shoes left by the benches
  const left = (kind, x, z, rot) => { const b = M4(x, 0, z, 0, rot, 0, PS[kind] / BIG); for (const p of PROPS[kind].build()) parts.push({ g: p.g, c: p.c, c2: p.c2, m: p.m ? b.clone().multiply(p.m) : b }); };
  left("holdall", -113, 66, 1.3); left("holdall", 76, -85.5, 0.2); left("holdall", 116.5, 14.5, 1.5);
  for (let k = 0; k < 2; k++) left(k ? "slider" : "trainer", 82 + k * 4.4, -88.5, Math.PI / 2 + (k - 0.5) * 0.2); for (let k = 0; k < 3; k++) left(k === 1 ? "slider" : "trainer", -118.3, 73 + k * 4.3, (k - 1) * 0.1);
  // framed posters of kicks (one mesh for each picture, however many copies hang on the walls)
  const pic = [new Geo(), new Geo()], poster = (pose, x, z, ry) => {
    const c = Math.cos(ry), sn = Math.sin(ry), at = (u, v) => [x + u * c + 0.3 * sn, 17.3 + v, z - u * sn + 0.3 * c];
    parts.push({ g: t3Box(16.4, 16.4, 0.5), c: "#4a2e1a", m: M4(x, 17.3, z, 0, ry) }); pic[pose].quad(at(-7.5, -7.5), at(7.5, -7.5), at(7.5, 7.5), at(-7.5, 7.5), [sn, 0, c], "#fff");
  };
  const posterTex = pose => canvasTex(256, 256, (c, w) => {
      c.fillStyle = "#e9e4d8"; c.fillRect(0, 0, w, w); c.fillStyle = "#d9d2c2"; c.beginPath(); c.arc(128, 122, 88, 0, TAU); c.fill(); c.strokeStyle = c.fillStyle = "#3a3c46"; c.lineCap = c.lineJoin = "round";
      const L = (wd, ...p) => { c.lineWidth = wd; c.beginPath(); p.forEach(([a, b], n) => n ? c.lineTo(a, b) : c.moveTo(a, b)); c.stroke(); };
      if (pose) { L(22, [118, 226], [122, 178], [126, 142]); L(24, [128, 140], [172, 104], [216, 66]); L(12, [212, 72], [226, 52]); L(30, [124, 136], [98, 92]); L(13, [98, 88], [76, 112], [92, 128]); L(13, [106, 84], [132, 84], [142, 66]); c.beginPath(); c.arc(82, 62, 16, 0, TAU); c.fill(); }      // a high side kick
      else { L(20, [112, 178], [92, 200], [108, 222]); L(22, [122, 150], [164, 146], [220, 140]); L(12, [218, 146], [224, 126]); L(30, [118, 144], [104, 98]); L(13, [106, 96], [136, 112], [128, 88]); L(13, [100, 94], [74, 114], [58, 98]); c.beginPath(); c.arc(98, 66, 16, 0, TAU); c.fill(); }      // a flying kick
    });
  poster(1, -36, -RZ + 0.5, 0); poster(0, 38, -RZ + 0.5, 0); poster(0, -12, RZ - 0.5, Math.PI); poster(1, -RX + 0.5, 11, Math.PI / 2); poster(0, RX - 0.5, -11, -Math.PI / 2);
  inPieces(s, parts, W3.mLit, 124);
  pic.forEach((g2, pose) => { if (g2.p.length) s.add(new T.Mesh(g2.build(), new T.MeshLambertMaterial({ map: posterTex(pose) }))); });
}

/* ---------- the giant things lying about: sparring gear, a water bottle, boards (r = the room each needs) ---------- */
const RED = "#d8262c", DARK = "#1b1b20", WHITE = "#f3f1ea", WOOD = "#dcae72";
// a smooth skin over a row of rings (each ring a closed loop of the same number of points): loop = the row joins up with its own start
function skin(rings, loop) {
  const m = rings[0].length, n = rings.length, pos = [], ix = []; for (const r of rings) for (const q of r) pos.push(...q);
  for (let a = 0; a < (loop ? n : n - 1); a++) for (let b = 0; b < m; b++) { const c = (b + 1) % m, d = (a + 1) % n; ix.push(a * m + b, d * m + b, d * m + c, a * m + b, d * m + c, a * m + c); }
  if (!loop) for (const [a, f] of [[0, 1], [n - 1, 0]]) { const k = pos.length / 3, o = [0, 0, 0]; for (const q of rings[a]) for (let e = 0; e < 3; e++) o[e] += q[e] / m; pos.push(...o); for (let b = 0; b < m; b++) { const c = (b + 1) % m; f ? ix.push(k, a * m + b, a * m + c) : ix.push(k, a * m + c, a * m + b); } }
  let vol = 0; for (let q = 0; q < ix.length; q += 3) { const [A, B, C] = [0, 1, 2].map(e => ix[q + e] * 3); vol += pos[A] * (pos[B + 1] * pos[C + 2] - pos[B + 2] * pos[C + 1]) - pos[A + 1] * (pos[B] * pos[C + 2] - pos[B + 2] * pos[C]) + pos[A + 2] * (pos[B] * pos[C + 1] - pos[B + 1] * pos[C]); }
  if (vol < 0) for (let q = 0; q < ix.length; q += 3) { const t = ix[q]; ix[q] = ix[q + 1]; ix[q + 1] = t; }      // always the right way out
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
const spow = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
// a value read smoothly off a short table [[x, v], ...]
const prof = tb => { const c = new T.SplineCurve(tb.map(q => new T.Vector2(q[0], q[1]))).getPoints(60); return x => { if (x <= c[0].x) return c[0].y; for (let k = 1; k < c.length; k++) if (x <= c[k].x) return lerp(c[k - 1].y, c[k].y, (x - c[k - 1].x) / Math.max(1e-6, c[k].x - c[k - 1].x)); return c[c.length - 1].y; }; };
// an elastic strap lying on a body S(x, angle): x(u) is where its middle runs, hw half its width
const strap = (S, xm, hw, a0, a1, n, out) => { const R = []; for (let k = 0; k <= n; k++) { const u = k / n, a = lerp(a0, a1, u), x = xm(u); R.push([[-hw, 0.94], [-hw, out], [0, out], [hw, out], [hw, 0.94], [0, 0.92]].map(([d, f]) => S(x + d, a, f))); } return skin(R); };
const PROPS = {
  // a dipped-foam head guard: an open face with a thick padded edge, ear holes, long vents over the crown, a chin strap. Faces +x
  headguard: { r: 3.0, build: c => {
    // a deep crown ring, cheek pieces that come forward round the jaw, one arch over the open top, round vents, a ring-shaped ear pad, velcro and a loose strap
    const COL = c || "#1c3fc4", HOLE = c ? "#3a0a0c" : "#0a1442", C = 2.38, p = [], PI = Math.PI;
    const at = (th, ph, k) => [Math.sin(th) * Math.cos(ph) * 2.5 * k, C + Math.cos(th) * 2.45 * k, Math.sin(th) * Math.sin(ph) * 2.2 * k];
    const sec = (n, t0, t1, ph) => Array.from({ length: n }, (_, q) => { const a = q / n * TAU; return [lerp(t0, t1, 0.5 - 0.5 * spow(Math.cos(a), 0.75)), 0.9 + 0.12 * spow(Math.sin(a), 0.55), ph]; });
    p.push({ g: skin(Array.from({ length: 24 }, (_, k) => sec(10, 0.25 * PI, 0.45 * PI, 0).map(([t, r]) => at(t, k / 24 * TAU, r + 0.015))), true), c: COL });
    const open = prof([[0, 0.75], [0.3, 1.0], [0.55, 0.9], [0.8, 0.56], [1, 0.6]]), rows = [];
    for (let k = 0; k <= 22; k++) { const u = k / 22, e = Math.abs(u * 2 - 1), end = k === 0 || k === 22 ? 0.35 : 1; rows.push(sec(16, 0.38 * PI, lerp(0.76, 0.84, Math.pow(e, 1.6)) * PI, 0).map(([t, r]) => { const v = clamp((t / PI - 0.38) / 0.46, 0, 1), g = open(v); return at(t, lerp(g, TAU - g, u), 0.9 + (r - 0.9) * end); })); }
    p.push({ g: skin(rows), c: COL });
    p.push({ g: skin(Array.from({ length: 11 }, (_, k) => { const a = lerp(-0.3, 0.3, k / 10) * PI, w = 0.5 + 0.35 * Math.pow(Math.abs(k / 5 - 1), 2); return Array.from({ length: 10 }, (_, q) => { const b = q / 10 * TAU, r = 1.0 - 0.07 * Math.pow(Math.abs(k / 5 - 1), 3) + 0.1 * spow(Math.sin(b), 0.6); return [Math.sin(a) * 2.5 * r, C + Math.cos(a) * 2.45 * r, w * spow(Math.cos(b), 0.6)]; }); })), c: COL });
    const face = (th, ph, k, tw) => { const q = at(th, ph, k), n = new T.Vector3(q[0] / 6.25, (q[1] - C) / 6, q[2] / 4.84).normalize(); return new T.Matrix4().compose(new T.Vector3(...q), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), n).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), tw || 0)), new T.Vector3(1, 1, 1)); };
    const hole = (th, ph, r) => p.push({ g: new T.CircleGeometry(r, 12), c: HOLE, m: face(th * PI, ph, 1.045) });
    for (const e of [-1, 1]) {
      for (const [t, h, r] of [[0.35, 1.25, 0.2], [0.35, 1.85, 0.22], [0.35, 2.5, 0.22], [0.44, 1.52, 0.2], [0.48, 1.92, 0.26], [0.5, 2.34, 0.26], [0.49, 2.78, 0.24], [0.61, 2.16, 0.25], [0.63, 2.55, 0.25]]) hole(t, e * h, r);
      const m = face(0.6 * PI, e * 1.52, 1.0); p.push({ g: new T.TorusGeometry(0.5, 0.27, 8, 16), c: COL, m: m.clone().multiply(M4(0, 0, 0.02, 0, 0, 0, 1, 1.15, 0.85)) }, { g: new T.CircleGeometry(0.5, 14), c: COL, m: m.clone().multiply(M4(0, 0, 0.1)) }, { g: new T.CircleGeometry(1, 12), c: HOLE, m: m.clone().multiply(M4(0, 0, 0.13, 0, 0, 0.35, 0.13, 0.36, 1)) });
      p.push({ g: t3Box(0.62, 0.5, 0.06), c: "#17181d", m: face(0.71 * PI, e * 0.98, 1.01) });
    }
    const J = at(0.77 * PI, -0.75, 0.97), path = new T.CatmullRomCurve3([J, [J[0] + 0.35, 0.3, J[2] - 0.1], [J[0] + 0.85, 0.07, J[2] - 0.05], [J[0] + 1.7, 0.07, J[2] + 0.25], [J[0] + 2.4, 0.09, J[2] + 0.2]].map(q => new T.Vector3(...q))).getPoints(12);
    p.push({ g: skin(path.map((q, k) => { const d = path[Math.min(12, k + 1)].clone().sub(path[Math.max(0, k - 1)]).normalize(), sd = new T.Vector3(-d.z, 0, d.x).normalize(), up = sd.clone().cross(d); return [[-0.26, -0.04], [-0.26, 0.04], [0.26, 0.04], [0.26, -0.04]].map(([a, b]) => [q.x + sd.x * a + up.x * b, Math.max(0.01, q.y + up.y * b), q.z + sd.z * a + up.z * b]); })), c: "#17181d" });      // the loose strap
    return p; } },
  headguard2: { r: 3.0, build: () => PROPS.headguard.build(RED) },
  shieldup: { r: 2.2, build: () => PROPS.shield.build().map(q => ({ g: q.g, c: q.c, m: M4(0, 3.15, 0, 0, 0, Math.PI / 2).multiply(M4(0, -1.85, 0)).multiply(q.m) })) },
  // everyday things whose size everybody knows
  trainer: { r: 2.0, build: () => { const c = "#f2f2ee", p = []; for (const [x, z, a] of [[0, -0.75, 0.08], [0.35, 0.8, -0.16]]) { const b = M4(x, 0, z, 0, a), q = (g, c, ...m) => p.push({ g, c, m: b.clone().multiply(M4(...m)) }); q(exL(t3RR(3.1, 0.34, 0.16), 1.12, 0.08), "#ffffff", 0, 0.18, 0); q(exL(t3Poly([[-1.5, 0.3], [-1.55, 1.35], [-0.75, 1.3], [0.1, 0.95], [1.1, 0.75], [1.55, 0.3]], true), 0.95, 0.2), "#2a4fa8", 0, 0, 0); q(exL(t3RR(0.75, 0.2, 0.09), 0.5, 0.06), "#16171d", -0.95, 1.2, 0); for (let k = 0; k < 4; k++) q(t3Box(0.09, 0.05, 0.62), c, -0.25 + k * 0.27, 1.14 - k * 0.09, 0, 0, 0, -0.32); for (const e of [-1, 1]) q(t3Box(0.85, 0.12, 0.04), c, -0.35, 0.72, e * 0.49, 0, 0, 0.6); } return p; } },
  slider: { r: 1.9, build: () => { const p = []; for (const [x, z, a] of [[0, -0.75, 0.2], [0.3, 0.75, -0.1]]) { const b = M4(x, 0, z, 0, a); p.push({ g: exL(t3RR(2.9, 1.1, 0.5), 0.3, 0.08), c: "#1d2230", m: b.clone().multiply(M4(0, 0.16, 0, -Math.PI / 2)) }, { g: new T.TorusGeometry(0.52, 0.09, 6, 12, Math.PI).scale(1, 1, 5), c: "#e02b2b", m: b.clone().multiply(M4(0.45, 0.25, 0, 0, Math.PI / 2)) }); } return p; } },
  phone: { r: 1.1, build: () => [{ g: exL(t3RR(1.75, 0.85, 0.12), 0.1, 0.03), c: "#15161c", m: M4(0, 0.06, 0, -Math.PI / 2) }, { g: t3Box(1.6, 0.012, 0.74), c: "#6fb7ff", m: M4(0, 0.118, 0) }, { g: t3Box(0.9, 0.014, 0.1), c: "#ffffff", m: M4(0.1, 0.122, -0.15) }, { g: t3Box(0.6, 0.014, 0.1), c: "#ffffff", m: M4(-0.05, 0.122, 0.08) }] },
  medal: { r: 1.5, build: () => { const p = [{ g: cyl(0.48, 0.48, 0.1, 24), c: "#f2b62a", m: M4(0, 0.07, 0) }, { g: new T.TorusGeometry(0.43, 0.05, 6, 24).rotateX(Math.PI / 2), c: "#ffd965", m: M4(0, 0.12, 0) }, { g: t3Box(0.12, 0.05, 0.4), c: "#ffe9a0", m: M4(0, 0.13, 0) }]; const pts = [[-0.5, 0], [-1.3, 0.5], [-2.1, 0.3], [-2.4, -0.4], [-1.8, -0.8], [-1.0, -0.5], [-0.5, 0]]; for (let k = 0; k + 1 < pts.length; k++) { const [a, b] = pts[k], [c, d] = pts[k + 1], l = Math.hypot(c - a, d - b); p.push({ g: t3Box(l + 0.12, 0.05, 0.26), c: k % 2 ? "#d8262c" : "#2a5fd0", m: M4((a + c) / 2, 0.05 + k * 0.004, (b + d) / 2, 0, -Math.atan2(d - b, c - a)) }); } return p; } },
  apple: { r: 0.7, build: () => [{ g: ball(0.46, 16, 12), c: "#cf2a2a", c2: "#e8b04a", m: M4(0, 0.43, 0, 0, 0, 0.2, 1.05, 0.95, 1.05) }, { g: cyl(0.03, 0.04, 0.24, 5), c: "#5a3a1c", m: M4(-0.08, 0.92, 0, 0, 0, 0.3) }, { g: ball(0.14, 8, 6), c: "#4fa83a", m: M4(0.08, 0.96, 0, 0, 0, 0.4, 1.3, 0.3, 0.7) }] },
  tape: { r: 0.8, build: () => [{ g: new T.TorusGeometry(0.42, 0.15, 4, 22).rotateX(Math.PI / 2).scale(1, 1.7, 1), c: "#f1e8d0", m: M4(0, 0.25, 0) }, { g: cyl(0.31, 0.31, 0.42, 16), c: "#b98a52", m: M4(0, 0.25, 0) }, { g: cyl(0.26, 0.26, 0.44, 16), c: "#5a4326", m: M4(0, 0.25, 0) }] },
  football: { r: 1.6, build: () => { const p = [{ g: ball(1.22, 22, 16), c: "#f7f7f4", m: M4(0, 1.22, 0) }], f = (1 + Math.sqrt(5)) / 2; for (const a of [-1, 1]) for (const b of [-f, f]) for (const v of [[0, a, b], [a, b, 0], [b, 0, a]]) { const n = new T.Vector3(...v).normalize(); p.push({ g: new T.CylinderGeometry(0.4, 0.4, 0.05, 5), c: "#1b1c22", m: new T.Matrix4().compose(new T.Vector3(n.x * 1.2, 1.22 + n.y * 1.2, n.z * 1.2), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), n), new T.Vector3(1, 1, 1)) }); } return p; } },
  cup: { r: 0.8, build: () => [{ g: cyl(0.33, 0.46, 1.1, 16), c: "#d8322f", m: M4(0, 0.55, 0) }, { g: cyl(0.36, 0.42, 0.34, 16), c: "#f6f3ea", m: M4(0, 0.55, 0) }, { g: cyl(0.4, 0.4, 0.03, 14), c: "#7a3b12", m: M4(0, 1.09, 0) }, { g: limbL([0.05, 0.9, 0], [0.35, 1.7, 0.1], 0.05), c: "#ffffff" }] },
  blanket: { r: 5.2, build: () => { const p = [{ g: t3Box(8, 0.08, 7), c: "#c93a3a", m: M4(0, 0.05, 0) }]; for (let k = 0; k < 5; k++) { p.push({ g: t3Box(0.55, 0.09, 7), c: "#f3ede0", m: M4(-3.2 + k * 1.6, 0.055, 0) }, { g: t3Box(8, 0.1, 0.55), c: "#f0b8b0", m: M4(0, 0.052, -2.8 + k * 1.4) }); } p.push({ g: cyl(1.2, 1.35, 0.14, 24), c: "#ffffff", m: M4(-1.6, 0.17, 0.8) }); for (const a of [0, 2, 4]) p.push({ g: exL(t3Poly([[-0.6, 0], [0.6, 0], [0, 0.95]]), 0.5, 0.04), c: "#f0d9a4", m: M4(-1.6 + Math.cos(a) * 0.45, 0.5, 0.8 + Math.sin(a) * 0.45, -Math.PI / 2, 0, a) }); p.push({ g: cyl(0.33, 0.46, 1.1, 14), c: "#3b82d8", m: M4(1.6, 0.62, -1.6) }, { g: exL(t3RR(3, 1.7, 0.25), 1.9, 0.15), c: "#c89352", m: M4(1.7, 0.95, 1.5, 0, 0.3) }); return p; } },
  shield: { r: 3.6, build: () => [
    { g: exL(t3RR(6.2, 3.5, 0.8), 1.6, 0.4), c: RED, m: M4(0, 1.85, 0, -0.16) },
    { g: exL(t3RR(1.2, 3.3, 0.5), 1.68, 0.36), c: DARK, m: M4(-2.45, 1.85, 0, -0.16) }, { g: exL(t3RR(1.2, 3.3, 0.5), 1.68, 0.36), c: DARK, m: M4(2.45, 1.85, 0, -0.16) },
    { g: t3Box(2.4, 0.5, 0.3), c: DARK, m: M4(0, 2.3, -0.95, -0.16) }, { g: t3Box(2.4, 0.5, 0.3), c: DARK, m: M4(0, 1.2, -0.77, -0.16) }] },
  // a semi-contact glove: a long padded back curling over at the fist, the thumb along one side, an open palm of black mesh, a wide elastic strap
  glove: { r: 2.7, build: c => {
    const COL = c || RED, p = [], w = prof([[-2.15, 0.88], [-1.2, 0.98], [-0.2, 1.12], [0.9, 1.3], [2.2, 1.18]]), h = prof([[-2.15, 0.6], [-1.2, 0.66], [-0.2, 0.78], [0.9, 1.02], [2.2, 0.9]]);
    const S = (x, a, f) => { const t = x > 1.2 ? Math.sqrt(Math.max(0, 1 - Math.pow((x - 1.2) / 1.0, 2))) : x < -1.95 ? Math.sqrt(Math.max(0.3, 1 - Math.pow((x + 1.95) / 0.25, 2))) : 1; return [x, 1.0 + h(x) * t * f * spow(Math.sin(a), 0.85), w(x) * t * f * spow(Math.cos(a), 0.85)]; };
    const xs = [-2.15, -2.05, -1.9, -1.4, -0.8, -0.2, 0.4, 0.9, 1.25, 1.55, 1.8, 2.0, 2.12, 2.18], ring = (x, f) => Array.from({ length: 18 }, (_, k) => S(x, k / 18 * TAU, f || 1));
    p.push({ g: skin(xs.map(x => ring(x))), c: COL });
    p.push({ g: skin(Array.from({ length: 9 }, (_, k) => { const x = lerp(-2.1, 0.62, k / 8), ww = lerp(0.42, 1.05, k / 8); return [-1, -0.5, 0, 0.5, 1].map(e => S(x, -Math.PI / 2 + e * ww * 0.85, 1.07)).concat([1, 0.5, 0, -0.5, -1].map(e => S(x, -Math.PI / 2 + e * ww * 0.85, 0.95))); })), c: "#1a1b20" });      // the mesh palm
    p.push({ g: ball(1, 16, 10), c: COL, m: M4(1.12, 0.42, 0, 0, 0, 0, 0.8, 0.5, 1.1) });                                      // the fingers curl under
    p.push({ g: limbL([-0.5, 0.8, 0.8], [0.9, 0.84, 1.24], 0.45), c: COL });      // the thumb
    p.push({ g: strap(S, () => -1.2, 0.46, 0, TAU, 20, 1.11), c: "#17181d" });
    p.push({ g: t3Box(0.86, 0.07, 0.6), c: "#f2f0ea", m: M4(-1.2, 1.755, 0.12) }, { g: t3Box(0.76, 0.09, 0.5), c: "#17181d", m: M4(-1.2, 1.76, 0.12) });      // the tab
    return p; } },
  gloveup: { r: 2.7, build: () => PROPS.glove.build().map(q => ({ g: q.g, c: q.c, m: M4(0, 1.92, 0, Math.PI).multiply(q.m || M4(0, 0, 0)) })) },      // the same, palm up
  // a foot guard: a smooth toe cap, a padded collar open down the front, elastic crossing over the instep, a bound edge round the sole
  footguard: { r: 2.6, build: c => {
    const COL = c || "#2b2c33", ST = c ? "#17181d" : "#0c0d10", p = [], w = prof([[-1.75, 0.74], [-0.8, 0.84], [0.4, 0.98], [1.3, 1.02], [2.2, 0.86]]), h = prof([[-1.75, 1.25], [-0.6, 1.5], [0.2, 1.42], [1.0, 1.05], [2.2, 0.62]]);
    const S = (x, a, f) => { const t = x > 1.15 ? Math.sqrt(Math.max(0, 1 - Math.pow((x - 1.15) / 1.1, 2))) : x < -1.35 ? Math.sqrt(Math.max(0, 1 - Math.pow((x + 1.35) / 0.55, 2))) : 1, q = Math.sin(a); return [x, 0.32 + (q > 0 ? h(x) * Math.pow(t, 0.7) * Math.pow(q, 0.9) : 0.24 * spow(q, 0.5)) * f, w(x) * t * f * spow(Math.cos(a), 0.8)]; };
    p.push({ g: skin([-1.89, -1.84, -1.7, -1.4, -0.9, -0.3, 0.3, 0.8, 1.2, 1.55, 1.85, 2.05, 2.18, 2.24].map(x => Array.from({ length: 18 }, (_, k) => S(x, k / 18 * TAU, 1)))), c: COL });
    const sole = (y, k, col) => p.push({ g: skin([y, y + 0.12].map(yy => Array.from({ length: 28 }, (_, q) => { const a = q / 28 * TAU, x = 0.175 + 2.13 * Math.cos(a) * k; return [x, yy, w(clamp(x, -1.75, 2.2)) * 1.06 * k * spow(Math.sin(a), 0.75)]; }))), c: col });
    sole(0.02, 1, ST);
    // the collar: rolled over at the top, split at the front
    const col = []; for (let k = 0; k <= 16; k++) { const a = lerp(0.42, TAU - 0.42, k / 16), end = k === 0 || k === 16 ? 0.5 : 1; col.push(Array.from({ length: 12 }, (_, q) => { const b = q / 12 * TAU, y = 1.75 + 0.95 * spow(Math.sin(b), 0.8) * (end < 1 ? 0.86 : 1), r = 0.77 + 0.2 * spow(Math.cos(b), 0.7) * end - 0.05 * (y - 1.7); return [-0.86 + Math.cos(a) * r * 1.1 - 0.1 * (y - 1.2), y, Math.sin(a) * r * 0.92]; })); }
    p.push({ g: skin(col), c: COL }, { g: cyl(0.6, 0.62, 0.1, 16), c: "#08090b", m: M4(-0.9, 1.62, 0) });
    // the elastic: two straps crossing over the instep, one of them round the ankle
    for (const e of [-1, 1]) p.push({ g: strap(S, u => 0.42 + e * lerp(-0.62, 0.62, u), 0.23, -0.1, Math.PI + 0.1, 12, 1.06 + e * 0.02), c: e > 0 ? "#24252c" : ST });
    const an = []; for (let k = 0; k <= 18; k++) { const a = lerp(0.35, TAU - 0.35, k / 18), y = 1.72 + 0.12 * -Math.cos(a), r = 1.02; an.push([[-0.27, 0.93], [-0.27, 1], [0.27, 1], [0.27, 0.93]].map(([d, f]) => [-0.9 + Math.cos(a) * r * f * 1.09, y + d, Math.sin(a) * r * f * 0.93])); }
    p.push({ g: skin(an), c: ST });
    return p; } },
  footguard2: { r: 2.6, build: () => PROPS.footguard.build(RED) },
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
  // a double kick paddle (from Dave's photo): two teardrop pads one on the other, a straight white edge laced in black, a wrist strap
  paddle: { r: 3.1, build: c => {
    const BLUE = c || "#1a3fe0", p = [], H = -Math.PI / 2;
    const line = [[-1.62, 0.95], [0.4, 1.0], [1.75, 0.98], [2.5, 0.62], [2.85, -0.05], [2.72, -0.85], [2.1, -1.36], [1.3, -1.34], [0.55, -0.88], [-0.1, -0.32], [-0.72, 0.12], [-1.2, 0.27], [-1.68, 0.26]];
    const pad = t3Poly(new T.CatmullRomCurve3(line.map(([a, b]) => new T.Vector3(a, b, 0)), true, "centripetal").getPoints(46).slice(0, -1).map(q => [q.x, q.y]));
    for (const [y, tilt, turn] of [[0.27, 0, 0], [0.7, 0.035, 0.035]]) {
      const b = M4(0, y, 0, 0, turn, tilt), q = (g, col, ...m) => p.push({ g, c: col, m: b.clone().multiply(M4(...m)) });
      q(exL(pad, 0.42, 0.13), BLUE, 0, 0, 0, H);
      q(t3Box(3.5, 0.3, 0.16), WHITE, 0.08, 0, -0.97); q(t3Box(3.45, 0.05, 0.17), WHITE, 0.08, 0.2, -0.93);      // the white edge, wrapped over the top
      for (let k = 0; k < 12; k++) q(t3Box(0.045, 0.03, 0.15), DARK, -1.5 + k * 0.287, 0.22, -0.93, 0, 0.5);      // the lacing
    }
    for (let k = 0; k < 11; k++) p.push({ g: t3Box(0.045, 0.62, 0.03), c: DARK, m: M4(-1.5 + k * 0.315, 0.48, -1.06, 0, 0, 0.35) });
    p.push({ g: t3Box(0.6, 0.86, 0.72), c: BLUE, m: M4(-1.5, 0.46, -0.6) }, { g: t3Box(0.95, 0.1, 0.42), c: DARK, m: M4(-2.2, 0.3, -0.6, 0, 0, 0.32) }, { g: t3Box(1.05, 0.08, 0.42), c: DARK, m: M4(-3.05, 0.08, -0.52, 0, 0.16) });      // the end of the handle and the strap
    return p; } },
  paddle2: { r: 3.1, build: () => PROPS.paddle.build("#22232a") },
  bottle: { r: 1.9, build: () => [
    { g: cyl(0.66, 0.66, 0.7, 14), c: "#2a3040", m: M4(0, 6.0, 0) }, { g: cyl(0.5, 0.5, 0.4, 12), c: "#d9eef7", m: M4(0, 5.5, 0) }, { g: new T.TorusGeometry(0.42, 0.09, 6, 12), c: "#2a3040", m: M4(0, 6.6, 0) }],
    glass: () => [{ g: cyl(1.3, 1.3, 4.4, 20), c: "#e4f3fa", m: M4(0, 2.25, 0) }, { g: cyl(1.3, 0.55, 0.9, 20), c: "#e4f3fa", m: M4(0, 4.9, 0) }, { g: cyl(1.14, 1.14, 2.7, 18), c: "#4fa9e4", m: M4(0, 1.5, 0) }] },
};
