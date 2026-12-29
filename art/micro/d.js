/* =====================================================================
   THE EXTRAS that make a circuit its own (a circuit asks for them in its "fun" setting; all three do):
     jump    a big ramp on the outside of a bend: hit it and you fly over the loop and skip that part of the lap
     kicker  a giant doing side kicks across the track: time your run, or go round the foot
     swing   a giant punch bag swinging across the track
     chop    a giant hand coming down through a board that bridges the track
     crowd   grown-ups standing round the area. On lap 2 one wanders across the track, the announcement
             "Please sit down around the area" goes out, and they all sit down (once a race)
   And on every circuit the LAST LAP is wilder: quicker cars, giants and music. (The runaway head guards that used to roll across the track
   on the last lap were taken out in 3.150: Dave found them silly. Their code is still here, switched off: FUN.rolls is always empty.)
   ===================================================================== */
const FUN = { jump: null, kick: null, crowd: null, swing: null, chop: null, rolls: [], breakers: [] };
const CHOP = { CYCLE: 3.3, WARN: 0.9, DOWN: 1.5, HIT: 1.62, UP: 2.3, MEND: 2.9 };      // hand up, shaking (the warning), down, held, lifted, board mended
const KICK = { CYCLE: 2.9, WARN: 0.95, OUT: 1.55, HOLD: 1.72, BACK: 2.3 };      // seconds: foot down, lift it (the warning), kick, hold, pull back
const JUMP = { V: 60, H: 14, W: 1.45 };                                        // speed in the air, how high, half the width of the ramp

let T3V = null;
// two points of a giant's leg joined up
function bar(m, a, b, k) { const d = W3.va.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(); m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); m.scale.set(k || 1, l, k || 1); m.quaternion.setFromUnitVectors(W3.vy, d.normalize()); }

// a giant grown-up: a top half that moves up and down, two legs to stand on and a pair of crossed ones to sit on. Faces along +x.
function giant(o) {
  const g = new T.Group(), skin = o.skin || "#eebd93", top = o.top, trs = o.trousers, shoe = o.shoe || "#2a2c36", up = [];
  up.push({ g: t3Ex(t3RR(3.1, 5.2, 0.9), 4.4, 0.4), c: top, m: M4(0, 2.7, 0, 0, 0) }, { g: t3Box(3.0, 0.8, 4.3), c: o.belt || shoe, m: M4(0, 0.35, 0) }, { g: cyl(0.8, 0.8, 1.2, 10), c: skin, m: M4(0, 5.7, 0) });
  up.push({ g: ball(1.75, 18, 14), c: skin, m: M4(0.1, 7.5, 0, 0, 0, 0, 1, 1.1, 1) }, { g: ball(1.86, 18, 12), c: o.hair, m: M4(-0.28, 8.05, 0, 0, 0, 0, 1, 0.92, 1.03) });
  for (const z of [-1, 1]) up.push({ g: t3Box(0.12, 0.4, 0.34), c: "#22232b", m: M4(1.75, 7.6, 0.6 * z) });
  if (o.hold) for (const z of [-1, 1]) up.push({ g: t3Limb([0, 4.6, 2.4 * z], [2.4, 2.4, 2.5 * z], 0.78), c: top }, { g: t3Limb([2.4, 2.4, 2.5 * z], [4.6, 2.2, 1.9 * z], 0.64), c: top }, { g: t3Blob(0.66, 1), c: skin, m: M4(4.8, 2.2, 1.9 * z) });      // both hands out, holding a board
  else if (o.noArm) { const z = -o.noArm; up.push({ g: t3Limb([0, 4.6, 2.4 * z], [-0.6, 2.3, 3.0 * z], 0.78), c: top }, { g: t3Limb([-0.6, 2.3, 3.0 * z], [0.6, 1.0, 2.6 * z], 0.62), c: top }, { g: t3Blob(0.66, 1), c: skin, m: M4(0.8, 1.0, 2.6 * z) }); }      // the other arm is drawn separately
  else if (o.phone) {      // filming it all on a phone, of course
    for (const z of [-1, 1]) up.push({ g: t3Limb([0, 4.6, 2.4 * z], [1.5, 3.2, 2.5 * z], 0.75), c: top }, { g: t3Limb([1.5, 3.2, 2.5 * z], [3.4, 5.0, 0.8 * z], 0.6), c: top }, { g: t3Blob(0.62, 1), c: skin, m: M4(3.5, 5.1, 0.75 * z) });
    up.push({ g: t3Box(0.3, 1.5, 2.7), c: "#17181f", m: M4(3.8, 5.6, 0) });
  } else for (const z of [-1, 1]) up.push({ g: t3Limb([0, 4.6, 2.4 * z], [0.3, 2.3, 3.0 * z], 0.78), c: top }, { g: t3Limb([0.3, 2.3, 3.0 * z], [1.0, 0.2, 2.7 * z], 0.62), c: o.dobok ? top : skin }, { g: t3Blob(0.66, 1), c: skin, m: M4(1.1, -0.2, 2.7 * z) });
  if (o.dobok) {      // the crossed front of the jacket and the ends of the belt; a black belt has a black collar
    const trim = o.belt === "#15151a" ? "#15151a" : "#d5d1c4"; for (const z of [-1, 1]) up.push({ g: t3Box(0.12, 4.2, 0.42), c: trim, m: M4(1.6, 3.4, z * 0.72, z * 0.36) }, { g: t3Box(0.2, 1.9, 0.5), c: o.belt, m: M4(1.72, -0.5, z * 0.42, z * -0.22) });
    up.push({ g: t3Box(0.35, 0.95, 0.9), c: o.belt, m: M4(1.62, 0.35, 0) });
  }
  const upper = new T.Mesh(t3Merge(up), W3.mLit), legs = [];
  for (const z of [-1, 1]) {
    const m = new T.Mesh(t3Merge([{ g: t3Limb([0, 0.2, 0], [0, -8.6, 0], 1.12), c: trs }, { g: t3Blob(1, 2), c: o.dobok ? skin : shoe, m: M4(0.75, -8.75, 0, 0, 0, 0, 2.05, 0.75, 1.02) }]), W3.mLit); m.position.set(0, 9.5, 1.15 * z); legs.push(m); g.add(m);
  }
  const sit = [];
  for (const z of [-1, 1]) sit.push({ g: t3Limb([0, 1.2, 1.3 * z], [3.4, 1.3, 3.1 * z], 1.12), c: trs }, { g: t3Limb([3.4, 1.2, 3.1 * z], [3.5, 0.9, -0.9 * z], 0.95), c: trs }, { g: t3Blob(0.85, 1), c: o.dobok ? skin : shoe, m: M4(3.6, 0.8, -1.7 * z) });
  const seat = new T.Mesh(t3Merge(sit), W3.mLit); seat.visible = false;
  const sh = new T.Mesh(W3.geoBlob, W3.mShadow); sh.userData.keep = true; sh.scale.set(9, 1, 9); sh.position.set(0.8, 0.035, 0.6); g.scale.setScalar(PERSON);
  g.add(upper, seat, sh);
  return { g, upper, legs, seat, k: 1, want: 1, stand(k) { this.k = k; upper.position.y = lerp(1.1, 9.5, k); const s = k < 0.35; seat.visible = s; for (const l of legs) { l.visible = !s; l.position.y = lerp(1.1, 9.5, k); l.scale.y = Math.max(0.2, l.position.y / 9.5); } } };
}

// where the extras go, worked out before anything else is placed (called from layout)
function layoutFun(def, taken, straightest) {
  const f = def.fun, U = TR.units, out = {}; if (!f) return null;
  const near = p0 => { const p = [p0[0] * BIG, p0[1] * BIG]; let b = 0, q = 1e9; for (let i = 0; i < TR.N; i++) { const dx = p[0] - TR.X[i], dz = p[1] - TR.Z[i], s = dx * dx + dz * dz; if (s < q) { q = s; b = i; } } return b; };
  if (f.jump) { const a = near(f.jump.from), b = near(f.jump.to); out.jump = { i: a, i1: b, d: f.jump.d }; taken.push([TR.w(a + U(2)), U(17)], [b, U(16)]); }
  if (f.kick) { const i = straightest(Math.round(f.kick.at * TR.N), U(10)); out.kick = { i, side: f.kick.side }; taken.push([i, U(15)]); }
  for (const k of ["swing", "chop"]) if (f[k]) { const i = straightest(Math.round(f[k].at * TR.N), U(12)); out[k] = { i }; taken.push([i, U(13)]); }
  if (f.crowd) { const i = straightest(Math.round(f.crowd.at * TR.N), U(10)); out.crowd = { i }; taken.push([i, U(17)]); }
  return out;
}

// build them (called from buildWorld, before the ordinary props so that nothing is put on top of them)
function buildFun(g, solid, soft, placed) {
  FUN.jump = FUN.kick = FUN.crowd = FUN.swing = FUN.chop = null; FUN.rolls = [];      // (3.150, Dave: no runaway head guards rolling across the track on the last lap; it looked silly. The swinging bag stays.)
  const L = LAY.fun; if (!L) return;
  W3.va = W3.va || new T.Vector3(); T3V = T3V || new T.Vector3(); W3.vy = W3.vy || new T.Vector3(0, 1, 0);
  const HW = CFG.HALF_W, U = TR.units, UP = [0, 1, 0];
  if (L.jump) {
    const p = trackAt(L.jump.i, L.jump.d, {}), q = trackAt(L.jump.i1, 0, {}), a = Math.atan2(q.z - p.z, q.x - p.x), base = M4(p.x, 0, p.z, 0, -p.a), up = 0.36, W = JUMP.W * 2;
    // the ramp: a long board propped up on two kick shields, with yellow edges and big arrows
    const tilt = base.clone().multiply(M4(3.3, 1.18, 0, 0, 0, up));
    solid.push({ g: t3Box(7.2, 0.34, W), c: WOOD, m: tilt });
    for (const z of [-1, 1]) solid.push({ g: t3Box(7.2, 0.42, 0.3), c: "#ffd23d", m: tilt.clone().multiply(M4(0, 0.04, z * (W / 2 - 0.1))) });
    for (const ax of [-2.2, -0.1, 2]) for (const z of [-1, 1]) solid.push({ g: t3Box(1.7, 0.06, 0.45), c: "#c2262c", m: tilt.clone().multiply(M4(ax, 0.2, z * 0.52, 0, z * 0.75)) });
    solid.push({ g: t3Box(1.3, 0.9, W - 0.3), c: RED, m: base.clone().multiply(M4(5.7, 0.45, 0)) }, { g: t3Box(1.2, 0.9, W - 0.4), c: DARK, m: base.clone().multiply(M4(5.75, 1.35, 0)) });
    // where you come down: a big target painted on the mat
    const ring = new T.Mesh(new T.PlaneGeometry(7.6, 7.6).rotateX(-Math.PI / 2), W3.mRing || (W3.mRing = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasTex(256, 256, c => { [[122, "#ffd23dcc"], [92, "#d8262ccc"], [62, "#ffd23dcc"], [32, "#d8262ccc"]].forEach(([r, k]) => { c.fillStyle = k; c.beginPath(); c.arc(128, 128, r, 0, TAU); c.fill(); }); }) })));
    ring.position.set(q.x, 0.032, q.z); g.add(ring);
    placed.push({ x: p.x + p.tx * 9, z: p.z + p.tz * 9, r: 4.5 });
    let span = L.jump.i1 - L.jump.i; if (span < 0) span += TR.N;
    FUN.jump = { i: L.jump.i, d: L.jump.d, span, x: q.x, z: q.z, a: q.a, dir: a, len: U(5.6), T: Math.hypot(q.x - p.x, q.z - p.z) / JUMP.V };
  }
  if (L.kick) {
    const s = L.kick.side, i = L.kick.i, hipD = s * (HW + 5.2 * BIG), p = trackAt(i, hipD, {}), k = giant({ top: "#f4f2ea", trousers: "#f4f2ea", belt: "#15151a", hair: "#2a1b12", dobok: true });
    // stands side on, leaning away, one leg to stand on; the kicking leg is drawn separately
    k.g.position.set(p.x, 0, p.z); k.g.rotation.y = -(p.a); k.legs[s > 0 ? 0 : 1].visible = false; k.upper.rotation.x = s * 0.34; g.add(k.g);
    const cloth = new T.MeshLambertMaterial({ color: "#f4f2ea" }), skin = new T.MeshLambertMaterial({ color: "#eebd93" });
    const thigh = new T.Mesh(cyl(1.0, 1.0, 1, 12), cloth), shin = new T.Mesh(cyl(0.88, 0.88, 1, 12), cloth), knee = new T.Mesh(ball(1.0, 12, 10), cloth), foot = new T.Group();
    foot.add(new T.Mesh(t3Merge([{ g: t3Ex(t3RR(3.7, 1.7, 0.7), 0.85, 0.28), c: "#eebd93", m: M4(0.7, 0, 0) }]), W3.mLit), new T.Mesh(ball(0.95, 10, 8), skin));
    const sh = new T.Mesh(W3.geoBlob, W3.mShadow); sh.userData.keep = true; knee.scale.setScalar(BIG); foot.scale.setScalar(BIG); g.add(thigh, shin, knee, foot, sh);
    const ob = { i, d: s * 9, gone: true };
    FUN.kick = { i, s, k, thigh, shin, knee, foot, sh, p, ob, tip: 9, e: 0, t: 0, was: 0 };
    placed.push({ x: p.x, z: p.z, r: 5.5 * BIG });
  }
  if (L.swing) {
    const p = trackAt(L.swing.i, 0, {}), piv = new T.Group(); piv.position.set(p.x, 40 * BIG, p.z); piv.scale.setScalar(BIG); piv.rotation.y = -p.a;
    const parts = [{ g: cyl(2.0, 2.0, 13.4, 22), c: "#b3202a", m: M4(0, -32.5, 0) }, { g: cyl(2.05, 2.05, 1.1, 22), c: "#f3f1ea", m: M4(0, -28.6, 0) }, { g: cyl(2.05, 2.05, 1.1, 22), c: "#f3f1ea", m: M4(0, -36.4, 0) }, { g: cyl(2.0, 0.5, 1.4, 22), c: DARK, m: M4(0, -25.1, 0) }, { g: cyl(0.16, 0.16, 25, 6), c: "#8a8f9c", m: M4(0, -12, 0) }];
    const sh = new T.Mesh(W3.geoBlob, W3.mShadow); sh.userData.keep = true; sh.scale.set(6 * BIG, 1, 6 * BIG); piv.add(new T.Mesh(t3Merge(parts), W3.mShiny)); g.add(piv, sh);
    FUN.swing = { i: L.swing.i, p, piv, sh, t: 0, d: 0, v: 0, ob: { i: L.swing.i, d: 0, gone: false } };
    for (const s of [-1, 1]) { const q = trackAt(L.swing.i, s * (HW + 3.4 * BIG), {}); placed.push({ x: q.x, z: q.z, r: 4.6 }); }
  }
  if (L.chop) {
    const p = trackAt(L.chop.i, 0, {}), at = new T.Group(); at.position.set(p.x, 0, p.z); at.rotation.y = -p.a; at.scale.setScalar(BIG); g.add(at); if (TR.def.fun.chop.side < 0) at.scale.z = -BIG;      // (side: -1 = he kneels on the left of the track, as you drive)      // in here x = along the track, z = across it
    const base = M4(p.x, 0, p.z, 0, -p.a, 0, BIG), edge = (HW + 3.4) / BIG, H = 5;
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) solid.push({ g: t3Box(5, H / 3 - 0.06, 2.2), c: k % 2 ? "#2b5fd0" : RED, m: base.clone().multiply(M4(0, H / 6 + k * H / 3, s * (edge + 0.5), 0, k * 0.06)) });
    const halves = [-1, 1].map(s => { const h = new T.Group(); h.position.set(0, H + 0.2, s * edge); const bits = [{ g: t3Box(4, 0.36, edge), c: WOOD, m: M4(0, 0, -s * edge / 2) }]; for (let k = 0; k < 4; k++) bits.push({ g: t3Box(0.05, 0.38, edge - 0.3), c: "#b98a52", m: M4(k * 0.95 - 1.42, 0, -s * edge / 2) }, { g: t3Box(0.8, 0.34, 0.5), c: "#c9945a", m: M4(k * 1.05 - 1.55, 0, -s * (edge - 0.25), 0, 0.6) }); h.add(new T.Mesh(t3Merge(bits), W3.mLit)); at.add(h); return h; });
    // the breaker: down on one knee beside the track, leaning over it. The hand comes down edge first; the arm is joined up in stepMore
    const who = giant({ top: "#f4f2ea", trousers: "#ece9df", dobok: true, belt: "#15151a", hair: "#2a1b12", noArm: 1 }); who.g.scale.setScalar(PERSON / BIG); who.g.position.set(0.4, 0, edge + 4.2); who.g.rotation.y = Math.PI / 2; who.stand(0.4); who.seat.visible = false; for (const l of who.legs) l.visible = false; who.upper.position.y = 5.4; who.upper.rotation.z = -0.5; at.add(who.g);
    who.g.add(new T.Mesh(t3Merge([{ g: t3Limb([0, 5.2, 1.2], [3.6, 5.0, 1.5], 1.15), c: "#ece9df" }, { g: t3Limb([3.6, 4.9, 1.5], [3.5, 0.9, 1.5], 1.0), c: "#ece9df" }, { g: t3Blob(0.8, 2), c: "#eebd93", m: M4(4.1, 0.6, 1.5, 0, 0, 0, 1.7, 0.7, 1) }, { g: t3Limb([0, 5.2, -1.2], [1.0, 1.1, -1.5], 1.15), c: "#ece9df" }, { g: t3Limb([1.0, 1.0, -1.5], [-3.4, 0.9, -1.5], 1.0), c: "#ece9df" }, { g: t3Blob(0.8, 2), c: "#eebd93", m: M4(-4.2, 0.8, -1.5, 0, 0, 0, 0.8, 1.2, 1) }]), W3.mLit));
    const hp = [{ g: t3Ex(t3RR(2.5, 1.75, 0.55), 0.8, 0.24), c: "#eebd93", m: M4(0.4, 0.95, 0) }, { g: t3Limb([-0.6, 1.65, 0.15], [0.6, 2.3, 0.5], 0.32), c: "#eebd93" }];
    for (let k = 0; k < 4; k++) hp.push({ g: t3Limb([1.35, 0.52 + k * 0.4, 0], [3.1 - Math.abs(k - 1.6) * 0.25, 0.52 + k * 0.4, 0], 0.28), c: "#eebd93" });
    const hand = new T.Group(), hm = new T.Mesh(t3Merge(hp), W3.mLit); hm.rotation.y = Math.PI / 2; hm.scale.setScalar(0.85); hand.add(hm); at.add(hand);
    const cloth = new T.MeshLambertMaterial({ color: "#f4f2ea" }), arm = new T.Mesh(cyl(0.78, 0.78, 1, 12), cloth), fore = new T.Mesh(cyl(0.7, 0.85, 1, 12), cloth), elb = new T.Mesh(ball(0.84, 12, 10), cloth); at.add(arm, fore, elb);
    const sh = new T.Mesh(W3.geoBlob, W3.mShadow); sh.userData.keep = true; sh.position.y = 0.045; at.add(sh);
    FUN.chop = { i: L.chop.i, p, at, halves, hand, arm, fore, elb, edge, sh, t: 0, was: 0, ob: { i: L.chop.i, d: 0.4, gone: true } };
    for (const s of [-1, 1]) { const q = trackAt(L.chop.i, s * (HW + 5), {}); placed.push({ x: q.x, z: q.z, r: 5.8 }); }
  }
  // people breaking boards in the background: one holds, the other kicks
  FUN.breakers = [];
  if (TR.def.fun.breakers) for (let n = 0, i = U(34); i < TR.N && n < 6; i += U(38)) for (const s of [-1, 1]) {
    const off = HW + 11.5 * BIG, p = trackAt(i, s * off, {}); if (trackDist(p.x, p.z) < HW + 9.5 * BIG || Math.abs(p.x) > CFG.ROOM_X - 12 * BIG || Math.abs(p.z) > CFG.ROOM_Z - 12 * BIG || placed.some(q => Math.hypot(q.x - p.x, q.z - p.z) < q.r + 9 * BIG)) continue;
    const bl = ["#e02626", "#1f5fe0", "#18a04a", "#ffd21f", "#15151a"], hr = ["#2a1b12", "#6b3b1c", "#c9a14e", "#1f1a18"], suit = (b, h, o) => Object.assign({ top: "#f4f2ea", trousers: "#ece9df", dobok: true, belt: bl[b % 5], hair: hr[h % 4] }, o);
    const pair = new T.Group(), a = giant(suit(n, n)), b = giant(suit(n + 2, n + 1, { hold: 1 })); pair.scale.setScalar(BIG); a.g.scale.setScalar(PERSON / BIG); b.g.scale.setScalar(PERSON / BIG); a.g.position.x = -5.6; b.g.position.x = 8.2; b.g.rotation.y = Math.PI; pair.add(a.g, b.g);
    const hv = [-1, 1].map(e => { const m = new T.Mesh(t3Merge([{ g: t3Box(0.3, 1.7, 3.4), c: WOOD, m: M4(0, e * 0.85, 0) }, { g: t3Box(0.31, 0.2, 3.3), c: "#c9945a", m: M4(0, e * 0.06, 0) }]), W3.mLit); m.position.set(3.7, 10.2, 0); pair.add(m); return m; });
    pair.position.set(p.x, 0, p.z); pair.rotation.y = -p.a + (s > 0 ? 0.35 : -0.35); g.add(pair); placed.push({ x: p.x, z: p.z, r: 9.5 * BIG }); FUN.breakers.push({ pair, a, hv, t: n * 1.3, x: p.x, z: p.z }); n++; break;
  }
  if (L.crowd) {
    // (crowd.along = they stand looking the way the track goes, at what is at the end of it, not at the track)
    // 3.150: the four who stand watching are drawn with everybody else (see crowdFolk in p.js); only the one who wanders across is still a figure of his own
    const at = [[-15, -1, 12.5], [14, -1, 12.5], [-15, 1, 12.5], [15, 1, 12.5]], spots = [];
    at.forEach(([u, sd, off], n) => { const i = TR.w(L.crowd.i + U(u)), p = trackAt(i, sd * (HW + off), {}); if (trackDist(p.x, p.z) < HW + 8) return; spots.push({ x: p.x, z: p.z, a: TR.def.fun.crowd.along ? p.a : p.a - sd * Math.PI / 2, n }); placed.push({ x: p.x, z: p.z, r: 7.6 }); });
    const list = [], w = giant({ top: "#f4f2ea", trousers: "#ece9df", dobok: true, belt: "#15151a", hair: "#6b3b1c", phone: 1 }); g.add(w.g); const q = trackAt(L.crowd.i, HW + 10, {}); placed.push({ x: q.x, z: q.z, r: 7.6 }); const q2 = trackAt(L.crowd.i, -HW - 10, {}); placed.push({ x: q2.x, z: q2.z, r: 7.6 });
    FUN.crowd = { i: L.crowd.i, list, spots, w, d: HW + 10, dir: -1, ph: 0, on: false, done: false, told: false, feet: [], ob: { i: L.crowd.i, d: 9, gone: true } };
  }
}
function resetFun() {
  const c = FUN.crowd, k = FUN.kick;
  if (FUN.swing) { FUN.swing.t = 0; OBST.push(FUN.swing.ob); } if (FUN.chop) { FUN.chop.t = 0; FUN.chop.ob.gone = true; OBST.push(FUN.chop.ob); }
  for (const r of FUN.rolls) { r.on = false; r.out = 0; r.d = 0; r.mesh.visible = r.sh.visible = false; r.ob.gone = true; OBST.push(r.ob); }
  G.last = false;
  if (k) { k.t = 0; k.ob.gone = true; OBST.push(k.ob); }
  if (c) { c.d = CFG.HALF_W + 10; c.dir = -1; c.ph = 0; c.on = c.done = c.told = false; c.ob.gone = true; OBST.push(c.ob); for (const m of [...c.list, c.w]) { m.want = 1; m.stand(1); } placeWalker(); }
  tannoy(false);
}
function placeWalker() {
  const c = FUN.crowd, p = trackAt(c.i, c.d, T1), w = c.w; w.g.position.set(p.x, 0, p.z); w.g.rotation.y = TR.def.fun.crowd.along && !c.on && !c.done ? -p.a : -(p.a + c.dir * Math.PI / 2);
  c.feet.length = 0;
  w.legs.forEach((l, n) => { const a = c.on ? Math.sin(c.ph + n * Math.PI) * 0.42 : 0, z = n ? 1.15 : -1.15; l.rotation.z = a; const lift = c.on ? Math.max(0, Math.cos(c.ph + n * Math.PI)) * 1.5 : 0; if (w.k > 0.9) l.position.y = 9.5 + lift; c.feet.push({ d: c.d + c.dir * PERSON * (0.75 + Math.sin(a) * 8.7), u: -c.dir * z * PERSON, y: PERSON * (lift + 8.7 * (1 - Math.cos(a))) }); });
}

// the announcement every competitor knows
let tanT = 0;
function tannoy(on) {
  const el = $("tannoy"); clearTimeout(tanT); el.classList.toggle("on", !!on); if (!on) return;
  [784, 659, 523].forEach((f, k) => tone(f, 0.5, "sine", 0.12, 0, k * 0.28));
  tanT = setTimeout(() => el.classList.remove("on"), 5200);
}

const safe = c => c.fly || c.y > 1.6 || c.spin > 0 || c.done || (c.me && (G.q || c.auto || c.mercy > 0));      // not to be knocked about just now
function stepFun(dt) {
  const J = FUN.jump, K = FUN.kick, C = FUN.crowd, U = TR.units, fast = G.last ? CFG.LAST_FUN : 1, live = G.state === "race", along = (c, i) => ahead(i, c.i) * STEP + c.f * STEP;
  for (const c of CARS) if (c.mercy > 0) c.mercy -= dt;
  if (J) for (const c of CARS) {
    if (!c.me && crossed(c, TR.w(J.i - U(45)))) c.wantJump = G.state === "race" && Math.random() < CFG.AI_JUMP;
    const k = ahead(J.i, c.i);
    if (!c.fly && c.y <= 0 && c.v > 9 && c.spin <= 0 && k >= 0 && k <= J.len && Math.abs(c.d - J.d) < JUMP.W + 0.25 && Math.cos(angDiff(c.h, TR.ANG[c.i])) > 0.6 && !(c.me && G.q)) {
      c.wantJump = false; c.fly = { t: 0, x: c.x, z: c.z, h: c.h, p0: total(c), i: c.i, n: J.span - k };
      if (c.me && !c.auto) { sfx.jump(); hiss(0.9, 0.07, 700); msg("Twimyo!", "Flying short cut", 1300); }
    } else if (k > J.len) c.wantJump = false;
  }
  if (K) {
    if (G.state !== "count") K.t += dt * fast;
    const t = K.t % KICK.CYCLE, u = t < KICK.WARN ? 0 : t < KICK.OUT ? 0 : t < KICK.HOLD ? (t - KICK.OUT) / (KICK.HOLD - KICK.OUT) : t < KICK.BACK ? 1 : 1 - (t - KICK.BACK) / (KICK.CYCLE - KICK.BACK);
    const lift = t < KICK.WARN ? 0 : t < KICK.OUT ? (t - KICK.WARN) / (KICK.OUT - KICK.WARN) : t < KICK.BACK ? 1 : 1 - (t - KICK.BACK) / (KICK.CYCLE - KICK.BACK), wob = lift > 0 && u === 0 ? Math.sin(G.clock * 26) * 0.12 : 0;
    // everything in the kicker's own terms: r = how far in towards the track from the hip, y = up
    const hip = [0.6, 8.1], ft = [lerp(lerp(0.6, 2.4, lift), 7.6, u) + wob, lerp(lerp(0.7, 3.6, lift), 1.05, u)], L1 = 4.7, L2 = 5.0, dx = ft[0] - hip[0], dy = ft[1] - hip[1], D = Math.min(L1 + L2 - 0.05, Math.hypot(dx, dy)), ang = Math.atan2(dy, dx), b = Math.acos(clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1)), kn = [hip[0] + Math.cos(ang + b) * L1, hip[1] + Math.sin(ang + b) * L1];
    const X = -(-K.p.tz) * K.s, Z = -K.p.tx * K.s, W = q => [K.p.x + X * q[0] * BIG, q[1] * BIG, K.p.z + Z * q[0] * BIG];
    const a = W(hip), m = W(kn), f = W(ft);
    bar(K.thigh, a, m, BIG); bar(K.shin, m, f, BIG); K.knee.position.set(...m); K.foot.position.set(...f);
    K.foot.rotation.y = -K.p.a; K.foot.rotation.z = u * 0.12; K.sh.position.set(f[0] + 0.3, 0.045, f[2] + 0.2); K.sh.scale.set(5.5 * BIG, 1, 4 * BIG);
    K.tip = K.s * (CFG.HALF_W + (5.2 - ft[0]) * BIG); K.e = u; K.ob.d = K.tip; K.ob.gone = lift < 0.4;
    if (u > 0 && K.was === 0 && G.state === "race" && !P.auto && Math.abs(ahead(P.i, K.i)) * STEP < 45) voice("gs-m-kihap");
    K.was = u;
    if (u > 0.15 && G.state === "race") for (const c of CARS) if (!safe(c) && Math.abs(ahead(K.i, c.i) * STEP + c.f * STEP - 1) < 4 && (c.d - K.tip) * K.s > -1.7) {
      c.mercy = 2.2; if (knock(c)) { c.vy = 7; c.y = 0.01; c.shove = -K.s * 9; if (c.me) { pop("Side kicked!", true); sfx.bump(); } }
    }
  }
  stepMore(dt, fast, live, along);
  if (C) {
    const to = ahead(P.i, C.i) * STEP;
    if (live && !C.on && !C.done && P.lap >= 2 && !P.fly && to > 20 && to < 120) { C.on = true; }
    if (C.on && !C.told && !G.q) { C.told = true; tannoy(true); }
    if (G.q && $("tannoy").classList.contains("on")) tannoy(false);
    if (C.on) {
      // sets off when you are about two seconds away, so it is in the middle of the track just as you get there
      const far = CFG.HALF_W + 10; if (to < 48 && to > -40 || Math.abs(C.d) < far) { C.ph += dt * 5.2; C.d += C.dir * dt * 5.4 * BIG; }
      // one after another the others do as they are told; the wanderer crosses first and then sits too
      C.list.forEach((m, n) => { if (to < 48 - n * 8) m.want = 0; });
      if (C.dir * C.d >= far) { C.d = C.dir * far; C.on = false; C.done = true; C.w.want = 0; C.list.forEach(m => m.want = 0); }
    }
    placeWalker(); C.ob.d = C.d + C.dir * 0.8; C.ob.gone = !C.on || Math.abs(C.d) > CFG.HALF_W + 5;
    for (const m of [...C.list, C.w]) if (m.k !== m.want) m.stand(clamp(m.k + Math.sign(m.want - m.k) * dt * 2.2, 0, 1));
    if (C.on && live) for (const c of CARS) if (!safe(c)) { const u = ahead(C.i, c.i) * STEP + c.f * STEP; for (const f of C.feet) if (f.y < 1.1 && Math.abs(u - f.u) < 2.5 && Math.abs(c.d - f.d) < 3.1) { c.mercy = 2.2; if (knock(c) && c.me) { pop("Mind the feet!", true); sfx.bump(); } break; } }
  }
}
// the punch bag, the chopping hand and the runaway head guards
function stepMore(dt, fast, live, along) {
  const S = FUN.swing, H = FUN.chop;
  if (S) {
    S.t += dt * fast; const w = 1.75, a = Math.sin(S.t * w) * 0.17; S.piv.rotation.x = -a; S.d = Math.sin(a) * 36 * BIG; S.v = Math.cos(S.t * w); S.ob.d = S.d + S.v * 1.5;
    const q = trackAt(S.i, S.d, T1); S.sh.position.set(q.x + 0.3, 0.045, q.z + 0.2);
    if (live) for (const c of CARS) if (!safe(c) && Math.abs(along(c, S.i)) < 3.9 && Math.abs(c.d - S.d) < 3.9) { c.mercy = 2.2; if (knock(c)) { c.vy = 7; c.y = 0.01; c.shove = (c.d > S.d ? 1 : -1) * 9; if (c.me) { pop("Bagged!", true); sfx.bump(); } } }
  }
  if (H) {
    H.t += dt * fast; const t = H.t % CHOP.CYCLE, down = t < CHOP.DOWN ? 0 : t < CHOP.HIT ? ((t - CHOP.DOWN) / (CHOP.HIT - CHOP.DOWN)) ** 2 : t < CHOP.UP ? 1 : Math.max(0, 1 - (t - CHOP.UP) / 0.5), hot = t > CHOP.WARN && t < CHOP.DOWN;
    const broke = t < CHOP.HIT ? 0 : t < CHOP.UP ? Math.min(1, (t - CHOP.HIT) * 9) : Math.max(0, 1 - (t - CHOP.UP) / (CHOP.MEND - CHOP.UP));
    const hy = lerp(hot ? 11.4 : 9.4, 0.05, down) + (hot ? Math.sin(G.clock * 30) * 0.14 : 0), hz = lerp(3.4, 0.6, down); H.hand.position.set(0, hy, hz); const w = [0, hy + 1.1, hz + 0.9], sd = [0.9, 8.4, H.edge + 1.6], up2 = Math.hypot(sd[1] - w[1], sd[2] - w[2]), eb = [1.6 + Math.max(0, 9 - up2) * 0.35, (sd[1] + w[1]) / 2 + 0.5, (sd[2] + w[2]) / 2 + Math.max(0, 9 - up2) * 0.3]; bar(H.arm, eb, sd); bar(H.fore, w, eb); H.elb.position.set(...eb); H.halves[0].rotation.x = broke * 0.5; H.halves[1].rotation.x = -broke * 0.5;
    const k = lerp(3, 6.4, down); H.sh.scale.set(k * 0.6, 1, k); H.ob.gone = !(hot || down > 0.4);
    if (down > 0.6 && H.was <= 0.6 && t < CHOP.UP) { puff(H.p.x, 7.6, H.p.z, 18, [WOOD, "#c9945a", "#f0d3a0"], 8, 6, 0.42, 0.8, 18); if (live && !P.auto && Math.abs(along(P, H.i)) < 45) { voice("gs-m-kihap"); hiss(0.12, 0.14, 1500); tone(150, 0.14, "square", 0.08, 70); } }
    H.was = down;
    if (live && down > 0.7) for (const c of CARS) if (!safe(c) && Math.abs(along(c, H.i)) < 2.4 && Math.abs(c.d) < 2.5) { c.mercy = 2.2; if (knock(c)) { c.shove = (c.d > 0 ? 1 : -1) * 8; if (c.me) { pop("Chopped!", true); sfx.bump(); } } }
  }
  for (const B of FUN.breakers) {
    B.t = (B.t + dt) % 4.6; const t = B.t, k = t < 1.1 ? 0 : t < 1.28 ? (t - 1.1) / 0.18 : t < 1.6 ? 1 : Math.max(0, 1 - (t - 1.6) / 0.45), fall = t < 1.27 ? 0 : t < 3.8 ? Math.min(1, (t - 1.27) * 2.4) : 0;
    B.a.legs[0].rotation.z = k * 1.52 - (t > 0.8 && t < 1.1 ? (t - 0.8) * 1.4 : 0); B.a.upper.rotation.z = k * 0.34;
    B.hv.forEach((m, n) => { const e = n ? 1 : -1; m.visible = fall < 1; m.position.set(3.7 + fall * 3, 10.2 + e * fall * 1.6 - fall * fall * 6, 0); m.rotation.z = -e * fall * 2.2; });
  }
  // the last lap begins when you start yours
  if (live && !G.last && P.lap >= CFG.LAPS) { G.last = true; musicRate(CFG.LAST_MUSIC); for (const r of FUN.rolls) { r.on = true; r.mesh.visible = r.sh.visible = true; } }
  for (const r of FUN.rolls) if (r.on) {
    if (r.out > 0) { r.out -= dt; r.vy -= 22 * dt; r.x += r.vx * dt; r.y += r.vy * dt; r.z += r.vz * dt; if (r.y < 0) { r.y = 0; r.vy *= -0.4; r.vx *= 0.8; r.vz *= 0.8; } r.mesh.position.set(r.x, r.y, r.z); r.mesh.rotation.x += dt * 9; if (r.out <= 0) r.on = r.mesh.visible = false; continue; }
    r.d += r.v * dt; if (Math.abs(r.d) > 3.4) { r.d = Math.sign(r.d) * 3.4; r.v = -Math.sign(r.d) * Math.abs(r.v); } r.a += r.v * dt / (1.4 * BIG);
    const q = trackAt(r.i, r.d, T1); r.x = q.x; r.z = q.z; r.mesh.rotation.set(0, -q.a, 0); r.mesh.rotateX(r.a); T3V.set(0, -1.37 * BIG, 0).applyQuaternion(r.mesh.quaternion); r.mesh.position.set(q.x + T3V.x, 1.4 * BIG + T3V.y, q.z + T3V.z); r.sh.position.set(q.x + 0.3, 0.045, q.z + 0.2);
    r.ob.d = r.d + Math.sign(r.v); r.ob.gone = false;
    if (live) for (const c of CARS) if (!safe(c) && Math.abs(along(c, r.i)) < 2.6 && Math.abs(c.d - r.d) < 2.4) {
      r.out = 2.5; r.y = 0.2; r.vx = Math.cos(c.hv) * (c.v + 5); r.vz = Math.sin(c.hv) * (c.v + 5); r.vy = 9; r.sh.visible = false; r.ob.gone = true;
      if (c.guard > 0) { if (c.me) pop("Blocked!"); } else { c.v *= 0.5; c.bump = 0.45; if (c.me) { pop("Runaway head guard!", true); sfx.bump(); } } break;
    }
  }
}
// a car in the air over the short cut: along a curve from the ramp to the target
function stepFly(c, dt) {
  const f = c.fly, J = FUN.jump; f.t += dt; const u = Math.min(1, f.t / J.T), N = TR.N;
  c.x = lerp(f.x, J.x, u); c.z = lerp(f.z, J.z, u); c.y = 0.01 + JUMP.H * 4 * u * (1 - u); c.vy = (0.5 - u) * 18; c.v = Math.hypot(J.x - f.x, J.z - f.z) / J.T;
  c.h = f.h + angDiff(J.dir, f.h) * Math.min(1, u * 3); if (u > 0.7) c.h = J.dir + angDiff(J.a, J.dir) * (u - 0.7) / 0.3; c.hv = c.h; c.steer = 0;
  c.prog = Math.floor(f.p0 + f.n * u); c.f = 0; c.i = ((c.prog % N) + N) % N; c.d = 0;
  if (u >= 1) { c.fly = null; c.y = 0; c.vy = 0; c.v = 24; c.i = LAY.fun.jump.i1; locate(c); c.lane = 0; giveBoost(c, CFG.RAMP, CFG.RAMP_T); puff(c.x, 0.3, c.z, 16, ["#ffd23d", "#efe6cf", "#ffffff"], 8, 4, 0.3, 0.6, 10); if (c.me && !c.auto) sfx.land(); }
}
