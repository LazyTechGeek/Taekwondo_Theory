
/* =====================================================================
   ONE CIRCUIT: belts and string along both edges, the start line and banner, signs, boxes, ramps, cones and the
   giant things round the outside. Built once when a circuit is chosen.
   ===================================================================== */
let LAY = null;
const T1 = {}, T2 = {};
const BOXROWS = [], GEAR = [], BAGS = [], RAMPS = [], OBST = [];
const GEAR_SIZE = { headguard: 0.4, glove: 0.5, footguard: 0.5, paddle: 0.5, beltroll: 0.6 };
const BELTS = ["#ffffff", "#f3c623", "#2f9e44", "#2b5fd0", "#d4322f", "#1c1c22"];
function buildWorld(def) {
  TR = makeTrack(def); LAY = layout();
  if (W3.world) { W3.scene.remove(W3.world); W3.world.traverse(o => { if (o.geometry && !o.userData.keep) o.geometry.dispose(); }); }
  const g = W3.world = new T.Group(); W3.scene.add(g);
  const N = TR.N, U = TR.units, r = rng(def.seed * 7 + 1), HW = CFG.HALF_W, UP = [0, 1, 0];
  const belt = new Geo(), rope = new Geo(), flat = new Geo(), soft = new Geo(), shad = new Geo(), sign = new Geo(), solid = [], glass = [], placed = [];
  const shade = (c, k) => new T.Color().set(c).multiplyScalar(k);

  // ----- the edges: laid out by hand, not printed. A rope runs all the way round, held down with crooked bits of tape;
  // outside it lie separate belts, each with its own length, wander, folds, knot and loose ends (Dave: they were "too perfect") -----
  r(); r();                                                    // (keeps everything placed further down where it was)
  const q2 = rng(def.seed * 31 + 7), rr = (a, b) => a + (b - a) * q2();
  // a flat band along a line of points {x, y, z}; hw = half its width. Rounded edges, and it bends and lifts with the line
  function band(G2, pts, hw, thick, col, u0, uk, side) {
    const n = pts.length, F = [], dk = shade(col, 0.6), mid = shade(col, 0.93); let u = u0 || 0;
    for (let k = 0; k < n; k++) {
      const a = pts[Math.max(0, k - 1)], b = pts[Math.min(n - 1, k + 1)], tx = b.x - a.x, ty = b.y - a.y, tz = b.z - a.z, l = Math.hypot(tx, ty, tz) || 1, h = Math.hypot(tx, tz) || 1;
      const S = side || [-tz / h, 0, tx / h], N = [S[1] * tz - S[2] * ty, S[2] * tx - S[0] * tz, S[0] * ty - S[1] * tx].map(v => v / l), f = N[1] < 0 ? -1 : 1, c = pts[k], w = c.w || 1, t = c.roll || 0;
      const at2 = (e, y) => [c.x + S[0] * hw * w * e + N[0] * f * y, c.y + S[1] * hw * w * e + N[1] * f * y + t * e * hw, c.z + S[2] * hw * w * e + N[2] * f * y];
      if (k) u += Math.hypot(c.x - pts[k - 1].x, c.y - pts[k - 1].y, c.z - pts[k - 1].z) * (uk || 0.42);
      F.push({ u, N: N.map(v => v * f), S, p: [at2(-1, 0), at2(-0.94, thick * 0.72), at2(-0.6, thick), at2(0.6, thick), at2(0.94, thick * 0.72), at2(1, 0)] });
    }
    const V = [0, 0.04, 0.2, 0.8, 0.96, 1], tilt = [-1, -0.5, 0, 0.5, 1], cols = [dk, mid, col, mid, dk];
    for (let k = 0; k + 1 < n; k++) { const A = F[k], B = F[k + 1]; for (let e = 0; e < 5; e++) { const m = tilt[e], up = 1 - Math.abs(m) * 0.55; G2.quad(A.p[e], A.p[e + 1], B.p[e + 1], B.p[e], [A.N[0] * up + A.S[0] * m, A.N[1] * up + A.S[1] * m, A.N[2] * up + A.S[2] * m], cols[e], [A.u, V[e], A.u, V[e + 1], B.u, V[e + 1], B.u, V[e]]); } }
    for (const [K, d] of [[F[0], -1], [F[n - 1], 1]]) G2.quad(K.p[0], K.p[1], K.p[4], K.p[5], [K.S[2] * d, 0.3, -K.S[0] * d], dk, [0, 0, 0, 0.1, 0.5, 0.1, 0.5, 0]);
  }
  const UL = TR.L, SI = N / UL;                                // s = distance round the lap; SI = track points per unit
  for (const side of [-1, 1]) {
    const pt = (sd, off, y) => { const p = trackAt(((sd % UL) + UL) % UL * SI, side * (HW + off), {}); return { x: p.x, y, z: p.z }; };
    const f1 = Math.round(UL / 23) * TAU / UL, f2 = Math.round(UL / 9) * TAU / UL, f3 = Math.round(UL / 61) * TAU / UL, ph = [q2() * 6, q2() * 6, q2() * 6];
    const ropeAt = sd => 0.42 + 0.14 * Math.sin(sd * f1 + ph[0]) + 0.05 * Math.sin(sd * f2 + ph[1]) + 0.1 * Math.sin(sd * f3 + ph[2]);
    const rp = []; for (let k = 0, m = Math.round(UL); k <= m; k++) { const sd = k * UL / m; rp.push(pt(sd, ropeAt(sd), 0.01)); }
    band(rope, rp, 0.115, 0.17, "#efe4c8", 0, 1.5);
    for (let k = 0; k + 1 < rp.length; k++) { const a = pt(k * UL / (rp.length - 1), ropeAt(k) - 0.22, 0.018), b = pt(k * UL / (rp.length - 1), ropeAt(k) + 0.32, 0.018), c = pt((k + 1) * UL / (rp.length - 1), ropeAt(k + 1) + 0.32, 0.018), d = pt((k + 1) * UL / (rp.length - 1), ropeAt(k + 1) - 0.22, 0.018), v = o => [o.x, o.y, o.z]; soft.quad(v(a), v(b), v(c), v(d), UP, "#000"); }
    // a strip of tape across the rope (and over a belt's end when there is one there), never quite straight
    const tape = (sd, belt) => {
      const sk = rr(-0.45, 0.45), o0 = ropeAt(sd) - rr(0.45, 0.75), o1 = belt != null ? belt + rr(0.55, 0.85) : ropeAt(sd) + rr(0.5, 0.95), hgt = o => Math.max(0.035, Math.abs(o - ropeAt(sd)) < 0.16 ? 0.2 : 0, belt != null && Math.abs(o - belt) < 0.46 ? 0.27 : 0), P2 = [];
      for (let k = 0; k <= 9; k++) { const o = lerp(o0, o1, k / 9); P2.push(pt(sd + (o - o0) * sk, o, hgt(o) + rr(0, 0.025))); }
      band(flat, P2, rr(0.26, 0.42), 0.015, ["#eee5cd", "#e4dac0", "#f3ecd9"][Math.floor(q2() * 3)]);
    };
    let sd = rr(3, 5), last = -1;
    while (sd < UL - 8) {
      const len = Math.min(rr(8, 16), UL - 3 - sd); let ci; do ci = Math.floor(q2() * BELTS.length); while (ci === last); last = ci;
      const col = BELTS[ci], oA = rr(1.05, 1.35), oB = rr(1.05, 1.4), bow = rr(-0.16, 0.24), rip = rr(0.5, 0.9), pr = q2() * 6, hw = rr(0.43, 0.52), kn = q2() < 0.72 ? rr(0.28, 0.75) : -1, kink = kn > 0 ? rr(-0.22, 0.22) : 0;
      const offAt = f => lerp(oA, oB, f) + bow * Math.sin(f * Math.PI) + (kn > 0 ? kink * Math.max(0, 1 - Math.abs(f - kn) * 5) : 0) + 0.045 * Math.sin(f * len * 1.3 + pr);
      const flare = [q2() < 0.45 ? rr(0.35, 0.85) : 0, q2() < 0.45 ? rr(0.35, 0.85) : 0];      // some ends wander off outwards
      const line = (f0, f1b, dy, dof, wob) => { const P2 = [], m = Math.max(3, Math.round((f1b - f0) * len * 1.25)); for (let k = 0; k <= m; k++) { const f = lerp(f0, f1b, k / m), e0 = Math.max(0, 1 - f * len / 3), e1 = Math.max(0, 1 - (1 - f) * len / 3), near = kn > 0 ? Math.max(0, 1 - Math.abs(f - kn) * len / 1.1) : 0; P2.push(Object.assign(pt(sd + f * len, offAt(f) + dof + flare[0] * e0 * e0 + flare[1] * e1 * e1, 0.02 + dy + Math.max(0, Math.sin(f * len * rip + pr + wob)) * 0.07 + near * 0.1), { w: 1 - near * 0.24, roll: 0.13 * Math.sin(f * len * 0.8 + pr * 2 + wob) })); } return P2; };
      band(belt, line(0, 1, 0, 0, 0), hw, 0.13, col, q2() * 4);
      // most are folded double: a second layer that does not quite line up with the first
      if (q2() < 0.75) band(belt, line(rr(0.03, 0.2), rr(0.8, 0.97), 0.12, rr(0.08, 0.2) * (q2() < 0.5 ? -1 : 1), 1.4), hw * 0.96, 0.12, shade(col, 0.95), q2() * 4);
      for (let k = 0; k < 12; k++) { const a = k / 12, b = (k + 1) / 12, v = (f, d) => { const o = pt(sd + f * len, offAt(f) + d, 0.016); return [o.x, o.y, o.z]; }; soft.quad(v(a, -0.6), v(a, 0.72), v(b, 0.72), v(b, -0.6), UP, "#000"); }
      if (kn > 0) {
        // the knot: a loop wrapped over the belt, and an end or two poking out of it
        const ks = sd + kn * len, ko = offAt(kn), lp = [], sl = rr(-0.45, 0.45);
        for (let k = 0; k <= 8; k++) { const a = k / 8 * Math.PI; lp.push(pt(ks + Math.cos(a) * sl * 0.6, ko - Math.cos(a) * 0.64, 0.03 + Math.sin(a) * 0.5)); }
        band(belt, lp, rr(0.32, 0.4), 0.09, shade(col, 1.06), q2() * 4);
        for (const dir of q2() < 0.6 ? [q2() < 0.5 ? -1 : 1] : [-1, 1]) { const tl = [], ln = rr(1.5, 2.7), an = rr(0.25, 0.75), cv = rr(-0.3, 0.3); for (let k = 0; k <= 6; k++) { const f = k / 6; tl.push(Object.assign(pt(ks + dir * (0.15 + f * ln * Math.cos(an + cv * f)), ko + 0.12 + f * ln * Math.sin(an + cv * f), 0.05 + 0.32 * (1 - f) * (1 - f)), { roll: 0.12 * Math.sin(f * 4 + an * 9) })); } band(belt, tl, hw * 0.94, 0.11, shade(col, 1.03), q2() * 4); }
      }
      if (q2() < 0.75) tape(sd + rr(0.3, 0.8), offAt(0.04) + flare[0] * 0.7); if (q2() < 0.5) tape(sd + len - rr(0.3, 0.8), offAt(0.96) + flare[1] * 0.7);
      const gap = q2() < 0.3 ? rr(-0.9, 0.1) : rr(0.5, 2.8); if (gap > 2.1) tape(sd + len + gap / 2, null);      // here and there two belts overlap; mostly there is a gap with only the rope
      sd += len + gap;
    }
  }

  // ----- props: place one, with its shadow, and remember the room it takes -----
  function addProp(kind, x, z, rot, sc) {
    const P = PROPS[kind], base = M4(x, 0, z, 0, rot, 0, sc);
    for (const p of P.build()) solid.push({ g: p.g, c: p.c, m: p.m ? base.clone().multiply(p.m) : base.clone() });
    if (P.glass) for (const p of P.glass()) glass.push({ g: p.g, c: p.c, m: base.clone().multiply(p.m) });
    const s = P.r * sc * 1.25; shad.quad([x - s + 0.8, 0.03, z - s + 0.6], [x - s + 0.8, 0.03, z + s + 0.6], [x + s + 0.8, 0.03, z + s + 0.6], [x + s + 0.8, 0.03, z - s + 0.6], UP, "#fff");
    placed.push({ x, z, r: P.r * sc });
  }
  const clear = (x, z, rad) => Math.abs(x) < CFG.ROOM_X - rad - 3 && Math.abs(z) < CFG.ROOM_Z - rad - 3 && trackDist(x, z) > HW + 1.7 + rad && !placed.some(q => Math.hypot(q.x - x, q.z - z) < q.r + rad + 1.2);

  // ----- start line, and the banner tied between two water bottles -----
  const a0 = TR.ANG[0];
  const line = new T.Mesh(new T.PlaneGeometry(HW * 2, 1.9).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ map: W3.lineTex || (W3.lineTex = canvasTex(256, 64, (c, w, h) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) % 2 ? "#17171c" : "#f4f1e8"; c.fillRect(i * 16, j * 16, 16, 16); } })) }));
  line.position.set(TR.X[0], 0.03, TR.Z[0]); line.rotation.y = -(a0 + Math.PI / 2); g.add(line);
  for (const s of [-1, 1]) { const p = trackAt(0, s * (HW + 2.9), T1); addProp("bottle", p.x, p.z, 0, 1); }
  const ban = W3.banner = new T.Mesh(new T.PlaneGeometry((HW + 2.9) * 2, 1.9), new T.MeshLambertMaterial({ side: T.DoubleSide, map: W3.banTex || (W3.banTex = canvasTex(1024, 128, (c, w, h) => {
    c.fillStyle = "#f6f2e6"; c.fillRect(0, 0, w, h); c.fillStyle = "#d4322f"; c.fillRect(0, 0, 70, h); c.fillStyle = "#2b5fd0"; c.fillRect(w - 70, 0, 70, h);
    c.fillStyle = "#12183a"; c.font = "900 92px 'Trebuchet MS', Arial, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("MICRO TAEKWONDO", w / 2, h / 2 + 6, w - 190); })) }));
  ban.position.set(TR.X[0], 5.3, TR.Z[0]); ban.rotation.y = -(a0 + Math.PI / 2); g.add(ban);

  buildFun(g, solid, soft, placed);

  // ----- signs before the bends: a folded card with an arrow and the Korean for left (Wen) or right (Orun) -----
  for (const s of LAY.signs) {
    let p = null;
    for (const sd of [s.right ? -1 : 1, s.right ? 1 : -1]) { const q = trackAt(s.i, sd * (HW + 4.3), T1); if (clear(q.x, q.z, 1.8)) { p = { x: q.x, z: q.z, tx: q.tx, tz: q.tz }; break; } }
    if (!p) continue;
    const rx = -p.tz, rz = p.tx, hw = 2.3, bx = p.tx * 1.5, bz = p.tz * 1.5, top = 2.7, u0 = s.right ? 0.5 : 0, u1 = u0 + 0.5, nl = Math.hypot(top, 1.5);
    sign.quad([p.x - rx * hw, 0, p.z - rz * hw], [p.x + rx * hw, 0, p.z + rz * hw], [p.x + rx * hw + bx, top, p.z + rz * hw + bz], [p.x - rx * hw + bx, top, p.z - rz * hw + bz], [-p.tx * top / nl, 1.5 / nl, -p.tz * top / nl], "#fff", [u0, 1 / 3, u1, 1 / 3, u1, 1, u0, 1]);
    sign.quad([p.x - rx * hw + bx * 2, 0, p.z - rz * hw + bz * 2], [p.x + rx * hw + bx * 2, 0, p.z + rz * hw + bz * 2], [p.x + rx * hw + bx, top, p.z + rz * hw + bz], [p.x - rx * hw + bx, top, p.z - rz * hw + bz], [p.tx * top / nl, 1.5 / nl, p.tz * top / nl], "#fff", [0.02, 0.02, 0.48, 0.02, 0.48, 0.3, 0.02, 0.3]);
    soft.quad([p.x - rx * 2.6 - bx * 0.2, 0.025, p.z - rz * 2.6 - bz * 0.2], [p.x + rx * 2.6 - bx * 0.2, 0.025, p.z + rz * 2.6 - bz * 0.2], [p.x + rx * 2.6 + bx * 2.4, 0.025, p.z + rz * 2.6 + bz * 2.4], [p.x - rx * 2.6 + bx * 2.4, 0.025, p.z - rz * 2.6 + bz * 2.4], UP, "#000");
    placed.push({ x: p.x + bx, z: p.z + bz, r: 2.9 });
  }

  // ----- the giant things beside the track -----
  const kinds = shuffle(["headguard", "shield", "glove", "footguard", "board", "beltroll", "paddle", "bottle", "headguard", "shield", "glove", "footguard", "paddle", "beltroll"], r);
  let ki = 0;
  for (let i = U(10); i < N - U(8); i += U(10.5)) {
    const first = r() < 0.5 ? -1 : 1, kind = kinds[ki % kinds.length], P = PROPS[kind], sc = 0.9 + r() * 0.25, far = r() * 3.5, rot = r() * TAU;
    for (const sd of [first, -first]) { const q = trackAt(i, sd * (HW + 2.1 + P.r * sc + far), T1); if (clear(q.x, q.z, P.r * sc)) { addProp(kind, q.x, q.z, rot, sc); ki++; break; } }
  }

  // ----- board ramps: a jump and a burst of speed -----
  RAMPS.length = 0;
  for (const rp of LAY.ramps) {
    const p = trackAt(rp.i, rp.d, T1), base = M4(p.x, 0, p.z, 0, -p.a);
    solid.push({ g: t3Box(4.1, 0.3, 3.4), c: WOOD, m: base.clone().multiply(M4(1.95, 0.52, 0, 0, 0, 0.24)) }, { g: t3Box(0.5, 0.95, 3.2), c: "#b98a52", m: base.clone().multiply(M4(3.55, 0.47, 0)) });
    // two arrows painted on the board, pointing up the ramp
    for (const ax of [1.1, 2.5]) for (const z of [-1, 1]) solid.push({ g: t3Box(1.5, 0.05, 0.34), c: "#c2262c", m: base.clone().multiply(M4(1.95, 0.52, 0, 0, 0, 0.24)).multiply(M4(ax - 1.95, 0.17, z * 0.5, 0, z * 0.75)) });
    soft.quad(...[[-0.2, -1.9], [-0.2, 1.9], [4.6, 1.9], [4.6, -1.9]].map(([lx, lz]) => [p.x + p.tx * lx - p.tz * lz, 0.025, p.z + p.tz * lx + p.tx * lz]), UP, "#000");
    RAMPS.push({ i: rp.i, len: U(3.9), d: rp.d });
  }

  // ----- meshes -----
  g.add(new T.Mesh(soft.build(), W3.mSoft));
  g.add(new T.Mesh(shad.build(), W3.mShadow));
  g.add(new T.Mesh(belt.build(), W3.mBelt), new T.Mesh(rope.build(), W3.mRope), new T.Mesh(flat.build(), W3.mFlat));
  if (sign.p.length) g.add(new T.Mesh(sign.build(), W3.mSign || (W3.mSign = new T.MeshLambertMaterial({ side: T.DoubleSide, map: canvasTex(512, 384, (c, w, h) => {
    c.fillStyle = "#cfa56b"; c.fillRect(0, 0, w, h); c.fillStyle = "rgba(90,55,20,.1)"; for (let y = 0; y < h; y += 7) c.fillRect(0, y, w, 2);
    for (let k = 0; k < 2; k++) {
      const x = k * 256; c.strokeStyle = "#8a6233"; c.lineWidth = 8; c.strokeRect(x + 8, 8, 240, 240);
      c.fillStyle = "#33200f"; c.beginPath();
      const pts = [[206, 76], [118, 76], [118, 44], [44, 104], [118, 164], [118, 132], [206, 132]];
      pts.forEach(([px, py], n) => { const fx = k ? 256 - px : px; n ? c.lineTo(x + fx, py) : c.moveTo(x + fx, py); }); c.closePath(); c.fill();
      c.font = "900 62px 'Trebuchet MS', Arial, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(k ? "Orun" : "Wen", x + 128, 206);
    } }) }))));
  g.add(new T.Mesh(t3Merge(solid), W3.mShiny));
  if (glass.length) g.add(new T.Mesh(t3Merge(glass), W3.mGlass));

  // ----- mystery boxes: rows of three right across the track -----
  BOXROWS.length = 0;
  for (const row of LAY.boxes) {
    const R = { i: row.i, boxes: [] };
    for (const d of [-2.65, 0, 2.65]) {
      const p = trackAt(row.i, d, T1), m = new T.Mesh(W3.geoBox, W3.mBox), s = new T.Mesh(W3.geoBlob, W3.mShadow);
      m.userData.keep = s.userData.keep = true; m.position.set(p.x, 1.25, p.z); s.position.set(p.x + 0.3, 0.04, p.z + 0.25); s.scale.set(2.3, 1, 2.3); g.add(m, s);
      R.boxes.push({ d, x: p.x, z: p.z, mesh: m, sh: s, t: 0, ph: r() * 6 });
    }
    BOXROWS.push(R);
  }
  // ----- sparring gear to knock about (it comes back a few seconds later) -----
  GEAR.length = 0; BAGS.length = 0; OBST.length = 0;
  for (const c of LAY.gear) {
    const p = trackAt(c.i, c.d, T1), sc = GEAR_SIZE[c.kind], m = new T.Mesh(W3.geoGear[c.kind], W3.mShiny), s = new T.Mesh(W3.geoBlob, W3.mShadow);
    m.userData.keep = s.userData.keep = true; m.position.set(p.x, 0, p.z); m.rotation.y = c.ry; m.scale.setScalar(sc); s.position.set(p.x + 0.25, 0.04, p.z + 0.2); s.scale.set(2.5, 1, 2.5); g.add(m, s);
    GEAR.push({ x: p.x, z: p.z, ry: c.ry, mesh: m, sh: s, gone: false, t: 0, fx: 0, fy: 0, fz: 0, vx: 0, vy: 0, vz: 0 });
  }
  // ----- hold-alls: solid -----
  for (const c of LAY.bags) {
    const p = trackAt(c.i, c.d, T1), m = new T.Mesh(W3.geoBag, W3.mShiny), s = new T.Mesh(W3.geoBlob, W3.mShadow);
    m.userData.keep = s.userData.keep = true; m.position.set(p.x, 0, p.z); m.rotation.y = -p.a; s.position.set(p.x + 0.3, 0.04, p.z + 0.2); s.rotation.y = -p.a; s.scale.set(7.2, 1, 4.2); g.add(m, s);
    const o = { i: c.i, d: c.d, gone: false }; BAGS.push(o); OBST.push(o);
  }
  // the map in the corner
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (let i = 0; i < N; i += 4) { x0 = Math.min(x0, TR.X[i]); x1 = Math.max(x1, TR.X[i]); z0 = Math.min(z0, TR.Z[i]); z1 = Math.max(z1, TR.Z[i]); }
  TR.box = { cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, span: Math.max(x1 - x0, z1 - z0) };
}

/* ---------- the cars: chunky toy cars, each with a driver in a white suit and a belt ---------- */
const CARS = [];
const PAINT = ["#e02b2b", "#2a62d8", "#f2c417", "#2fa84a"], HAIR = ["#5a371c", "#241a12", "#6b4423", "#1d1d22"], CAR_NAME = ["You", "Blue", "Yellow", "Green"];
const BELT_MAIN = ["#f4f4f0", "#f4f4f0", "#ffd21f", "#ffd21f", "#18a04a", "#18a04a", "#1f5fe0", "#1f5fe0", "#e02626", "#e02626", "#15151a"];
function carParts(paint, hair) {
  const dark = "#22232b", grey = "#c9ccd6", skin = "#f0c39a", white = "#f6f5f0";
  const p = [
    { g: t3Ex(t3RR(2.0, 0.46, 0.2), 1.06, 0.1), c: paint, m: M4(0, 0.5, 0) },
    { g: t3Box(0.62, 0.2, 0.86), c: paint, m: M4(0.62, 0.78, 0, 0, 0, -0.22) },
    { g: t3Box(0.16, 0.3, 1.1), c: paint, m: M4(-0.92, 0.84, 0) },
    { g: t3Box(0.12, 0.16, 1.16), c: grey, m: M4(1.02, 0.4, 0) },
    { g: t3Box(0.3, 0.3, 0.8), c: "#7a7f8e", m: M4(-0.56, 0.8, 0) },
    { g: t3Box(0.46, 0.6, 0.7), c: white, m: M4(-0.14, 1.06, 0) },
    { g: t3Box(0.2, 0.1, 0.9), c: white, m: M4(-0.14, 1.34, 0) },
    { g: ball(0.34, 16, 12), c: skin, m: M4(-0.1, 1.62, 0) },
    { g: ball(0.36, 16, 12), c: hair, m: M4(-0.15, 1.72, 0, 0, 0, 0, 1.02, 0.78, 1.02) },
    { g: new T.TorusGeometry(0.2, 0.05, 6, 14), c: dark, m: M4(0.44, 1.02, 0, 0, Math.PI / 2, 0.25) },
    { g: t3Box(0.03, 0.07, 0.07), c: dark, m: M4(0.22, 1.66, 0.13) }, { g: t3Box(0.03, 0.07, 0.07), c: dark, m: M4(0.22, 1.66, -0.13) },
  ];
  for (const z of [-1, 1]) {
    p.push({ g: t3Limb([-0.04, 1.2, 0.3 * z], [0.4, 1.04, 0.19 * z], 0.09), c: white }, { g: t3Blob(0.1, 1), c: skin, m: M4(0.42, 1.03, 0.19 * z) }, { g: t3Box(0.5, 0.14, 0.12), c: dark, m: M4(0.05, 0.34, 0.6 * z) });
    for (const x of [-0.62, 0.64]) p.push({ g: t3CylZ(0.31, 0.27, 14), c: dark, m: M4(x, 0.31, 0.63 * z) }, { g: t3CylZ(0.14, 0.29, 10), c: grey, m: M4(x, 0.31, 0.63 * z) });
  }
  for (const [x, z, s] of [[0.1, 0, 1], [0.02, 0.16, 0.8], [0.02, -0.16, 0.8], [-0.12, 0.08, 0.9]]) p.push({ g: new T.ConeGeometry(0.11 * s, 0.26 * s, 6), c: hair, m: M4(-0.15 + x, 1.98, z, 0, 0, -0.5) });
  return p;
}
function buildCars() {
  W3.geoBlob = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  for (let k = 0; k < 4; k++) {
    const g = new T.Group(), body = new T.Mesh(t3Merge(carParts(PAINT[k], HAIR[k])), W3.mShiny);
    const bm = new T.MeshLambertMaterial({ color: "#f4f4f0" }), belt = new T.Mesh(t3Box(0.52, 0.17, 0.76), bm); belt.position.set(-0.14, 0.98, 0);
    const tail = new T.Mesh(t3Box(0.07, 0.34, 0.13), bm); tail.position.set(0.28, -0.16, 0.1); tail.rotation.x = 0.3; const tail2 = tail.clone(); tail2.position.z = -0.1; tail2.rotation.x = -0.3; belt.add(tail, tail2);
    const sh = new T.Mesh(W3.geoBlob, W3.mShadow); sh.scale.set(3.3, 1, 2.3); sh.position.set(0.15, 0.04, 0.12);
    const flame = new T.Mesh(new T.ConeGeometry(0.3, 1.3, 8).rotateZ(Math.PI / 2), new T.MeshBasicMaterial({ color: "#ffb02e", transparent: true, opacity: 0.9, toneMapped: false })); flame.position.set(-1.6, 0.55, 0); flame.visible = false;
    const guard = new T.Mesh(ball(1.35, 16, 12), new T.MeshPhongMaterial({ color: RED, transparent: true, opacity: 0.32, depthWrite: false, shininess: 80 })); guard.position.set(-0.05, 1.0, 0); guard.visible = false;
    body.add(belt); g.add(body, sh, flame, guard); W3.scene.add(g);
    CARS.push({ k, me: k === 0, g, body, belt, sh, flame, gm: guard });
  }
}

/* ---------- shared bits: the box, the gear, flying foot guards, dropped kick shields, and little flying pieces ---------- */
const SHOTS = [], DROPS = [], PARTS = { n: 150, list: [], next: 0 };
function buildPools() {
  W3.geoBox = new T.BoxGeometry(1.38, 1.38, 1.38);
  W3.mBox = new T.MeshLambertMaterial({ map: canvasTex(128, 128, (c, w) => {
    const g = c.createLinearGradient(0, 0, 0, w); g.addColorStop(0, "#ffd94a"); g.addColorStop(1, "#ff9a1a"); c.fillStyle = g; c.fillRect(0, 0, w, w);
    c.strokeStyle = "#b85a00"; c.lineWidth = 10; c.strokeRect(5, 5, w - 10, w - 10);
    c.font = "900 96px 'Trebuchet MS', Arial, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"; c.strokeStyle = "#8a4300"; c.lineWidth = 12; c.strokeText("?", w / 2, w / 2 + 6); c.fillStyle = "#fff"; c.fillText("?", w / 2, w / 2 + 6); }), emissive: "#3a2600" });
W3.geoGear = {}; for (const k in GEAR_SIZE) W3.geoGear[k] = t3Merge(PROPS[k].build()); W3.geoBag = t3Merge(PROPS.holdall.build());
  W3.geoFoot = t3Merge(PROPS.footguard.build()); W3.geoShield = t3Merge(PROPS.shield.build());
  for (let k = 0; k < 4; k++) { const m = new T.Mesh(W3.geoFoot, W3.mShiny); m.scale.setScalar(0.42); m.visible = false; W3.scene.add(m); SHOTS.push({ mesh: m, on: false }); }
  for (let k = 0; k < 6; k++) { const m = new T.Mesh(W3.geoShield, W3.mShiny); m.scale.setScalar(0.55); m.visible = false; W3.scene.add(m); DROPS.push({ mesh: m, on: false, gone: true, i: 0, d: 0 }); }
  const pm = W3.parts = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshLambertMaterial({ color: "#ffffff" }), PARTS.n);
  pm.instanceMatrix.setUsage(T.DynamicDrawUsage); pm.frustumCulled = false; W3.scene.add(pm);
  W3.dummy = new T.Object3D(); W3.pc = new T.Color();
  for (let i = 0; i < PARTS.n; i++) { PARTS.list.push({ life: 0, max: 1 }); W3.dummy.scale.setScalar(0); W3.dummy.updateMatrix(); pm.setMatrixAt(i, W3.dummy.matrix); pm.setColorAt(i, W3.pc.set("#ffffff")); }
}
// n little pieces flying out from a point
function puff(x, y, z, n, colours, speed, up, size, life, grav) {
  const pm = W3.parts; if (!pm) return;
  for (let k = 0; k < n; k++) {
    const i = PARTS.next = (PARTS.next + 1) % PARTS.n, p = PARTS.list[i], a = Math.random() * TAU, v = speed * (0.35 + Math.random() * 0.65);
    p.x = x; p.y = y; p.z = z; p.vx = Math.cos(a) * v; p.vz = Math.sin(a) * v; p.vy = up * (0.4 + Math.random() * 0.6); p.life = p.max = life * (0.6 + Math.random() * 0.4); p.size = size * (0.6 + Math.random() * 0.7); p.grav = grav; p.rot = Math.random() * 6; p.spin = (Math.random() - 0.5) * 14;
    pm.setColorAt(i, W3.pc.set(colours[Math.floor(Math.random() * colours.length)]));
  }
  pm.instanceColor.needsUpdate = true;
}
function stepParts(dt) {
  const pm = W3.parts, d = W3.dummy;
  for (let i = 0; i < PARTS.n; i++) {
    const p = PARTS.list[i]; if (p.life <= 0) continue;
    p.life -= dt; p.vy -= p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rot += p.spin * dt;
    if (p.y < 0.08) { p.y = 0.08; p.vy *= -0.35; p.vx *= 0.7; p.vz *= 0.7; }
    const s = p.life > 0 ? p.size * Math.min(1, p.life / p.max * 2.2) : 0;
    d.position.set(p.x, p.y, p.z); d.rotation.set(p.rot, p.rot * 0.7, 0); d.scale.setScalar(s); d.updateMatrix(); pm.setMatrixAt(i, d.matrix);
  }
  pm.instanceMatrix.needsUpdate = true;
}
