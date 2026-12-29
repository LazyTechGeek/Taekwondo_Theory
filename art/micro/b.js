
/* =====================================================================
   ONE CIRCUIT: belts and string along both edges, the start line and banner, signs, boxes, ramps, cones and the
   giant things round the outside. Built once when a circuit is chosen.
   ===================================================================== */
let LAY = null;
const T1 = {}, T2 = {};
const BOXROWS = [], GEAR = [], BAGS = [], RAMPS = [], OBST = [];
const BELTS = ["#ffffff", "#f3c623", "#2f9e44", "#2b5fd0", "#d4322f", "#1c1c22"];
function buildWorld(def) {
  CFG.LAPS = def.laps || 2; setPlace(def.theme); TR = makeTrack(def); LAY = layout();
  if (W3.world) { W3.scene.remove(W3.world); W3.world.traverse(o => { if (o.geometry && !o.userData.keep) o.geometry.dispose(); }); }
  const g = W3.world = new T.Group(); W3.scene.add(g);
  const N = TR.N, U = TR.units, r = rng(def.seed * 7 + 1), HW = CFG.HALF_W, UP = [0, 1, 0];
  const belts = Array.from({ length: 10 }, () => new Geo()), flat = new Geo(), soft = new Geo(), shad = new Geo(), sign = new Geo(), solid = [], glass = [], placed = [];

  // ----- the edges: belts laid end to end by hand, held down with crooked bits of tape (no rope: Dave wants only the belts).
  // Each is about as long as a real one (3 metres), with its own wander, a knot here and there, and loose ends -----
  r(); r();                                                    // (keeps everything placed further down where it was)
  const q2 = rng(def.seed * 31 + 7), rr = (a, b) => a + (b - a) * q2();
  // a flat band along a line of points {x, y, z}; hw = half its width. Rounded edges, and it bends and lifts with the line
  function band(G2, pts, hw, thick, col, u0, uk, side, thin) {
    const n = pts.length, F = [], dk = shade(col, 0.6), mid = shade(col, 0.93); let u = u0 || 0;
    for (let k = 0; k < n; k++) {
      const a = pts[Math.max(0, k - 1)], b = pts[Math.min(n - 1, k + 1)], tx = b.x - a.x, ty = b.y - a.y, tz = b.z - a.z, l = Math.hypot(tx, ty, tz) || 1, h = Math.hypot(tx, tz) || 1;
      const S = side || [-tz / h, 0, tx / h], N = [S[1] * tz - S[2] * ty, S[2] * tx - S[0] * tz, S[0] * ty - S[1] * tx].map(v => v / l), f = N[1] < 0 ? -1 : 1, c = pts[k], w = c.w || 1, t = c.roll || 0;
      const at2 = (e, y) => [c.x + S[0] * hw * w * e + N[0] * f * y, c.y + S[1] * hw * w * e + N[1] * f * y + t * e * hw, c.z + S[2] * hw * w * e + N[2] * f * y];
      if (k) u += Math.hypot(c.x - pts[k - 1].x, c.y - pts[k - 1].y, c.z - pts[k - 1].z) * (uk || 0.42);
      F.push({ u, N: N.map(v => v * f), S, p: [at2(-1, 0), at2(-0.94, thick * 0.72), at2(-0.6, thick), at2(0.6, thick), at2(0.94, thick * 0.72), at2(1, 0)] });
    }
    const V = [0, 0.04, 0.2, 0.8, 0.96, 1], tilt = [-1, -0.5, 0, 0.5, 1], cols = [dk, mid, col, mid, dk];
    if (thin) { for (let k = 0; k + 1 < n; k++) { const A = F[k], B = F[k + 1]; G2.quad(A.p[0], A.p[5], B.p[5], B.p[0], A.N, col, [A.u, 0, A.u, 1, B.u, 1, B.u, 0]); } return; }      // (a strip of tape: flat, no rounded edges)
    for (let k = 0; k + 1 < n; k++) { const A = F[k], B = F[k + 1]; for (let e = 0; e < 5; e++) { const m = tilt[e], up = 1 - Math.abs(m) * 0.55; G2.quad(A.p[e], A.p[e + 1], B.p[e + 1], B.p[e], [A.N[0] * up + A.S[0] * m, A.N[1] * up + A.S[1] * m, A.N[2] * up + A.S[2] * m], cols[e], [A.u, V[e], A.u, V[e + 1], B.u, V[e + 1], B.u, V[e]]); } }
    for (const [K, d] of [[F[0], -1], [F[n - 1], 1]]) G2.quad(K.p[0], K.p[1], K.p[4], K.p[5], [K.S[2] * d, 0.3, -K.S[0] * d], dk, [0, 0, 0, 0.1, 0.5, 0.1, 0.5, 0]);
  }
  const UL = TR.L, SI = N / UL;                                // s = distance round the lap; SI = track points per unit
  for (const side of [-1, 1]) {
    const pt = (sd, off, y) => { const p = trackAt(((sd % UL) + UL) % UL * SI, side * (HW + off), {}); return { x: p.x, y, z: p.z }; };
    // a strip of tape across a belt, never quite straight
    const tape = (sd, belt) => {
      const sk = rr(-0.45, 0.45), o0 = belt - rr(0.6, 0.85), o1 = belt + rr(0.6, 0.95), P2 = [];
      for (let k = 0; k <= 9; k++) { const o = lerp(o0, o1, k / 9), y = (Math.abs(o - belt) < 0.47 ? 0.25 : 0.035) + rr(0, 0.025); if (k % 2 === 0 || k === 9) P2.push(pt(sd + (o - o0) * sk, o, y)); }      // (3.149: six points and one flat strip, a sixth of the work)
      band(flat, P2, rr(0.26, 0.42), 0.015, ["#eee5cd", "#e4dac0", "#f3ecd9"][Math.floor(q2() * 3)], 0, 0, null, true);
    };
    let sd = rr(0.5, 2), last = -1;
    while (sd < UL - 6) {
      const belt = belts[Math.min(9, Math.floor(sd / UL * 10))];
      let len = rr(40, 58); if (UL - sd - len < 14) len = UL - 0.4 - sd; let ci; do ci = Math.floor(q2() * BELTS.length); while (ci === last); last = ci;
      const col = BELTS[ci], oA = rr(0.42, 0.62), oB = rr(0.42, 0.62), bow = rr(0.05, 0.16), wv = rr(0.2, 0.34), rip = rr(0.5, 0.9), pr = q2() * 6, hw = rr(0.4, 0.46), kn = q2() < 0.6 ? rr(0.28, 0.75) : -1, kink = kn > 0 ? rr(-0.22, 0.22) : 0;
      const offAt = f => lerp(oA, oB, f) + bow * Math.sin(f * len * wv + pr * 1.7) + (kn > 0 ? kink * Math.max(0, 1 - Math.abs(f - kn) * len / 3) : 0) + 0.045 * Math.sin(f * len * 1.3 + pr);
      const flare = [q2() < 0.35 ? rr(0.3, 0.7) : 0, q2() < 0.35 ? rr(0.3, 0.7) : 0];      // some ends wander off outwards
      const line = (f0, f1b, dy, dof, wob) => { const P2 = [], m = Math.max(3, Math.round((f1b - f0) * len * 1.25)); for (let k = 0; k <= m; k++) { const f = lerp(f0, f1b, k / m), e0 = Math.max(0, 1 - f * len / 3), e1 = Math.max(0, 1 - (1 - f) * len / 3), near = kn > 0 ? Math.max(0, 1 - Math.abs(f - kn) * len / 1.1) : 0; P2.push(Object.assign(pt(sd + f * len, offAt(f) + dof + flare[0] * e0 * e0 + flare[1] * e1 * e1, 0.02 + dy + Math.max(0, Math.sin(f * len * rip + pr + wob)) * 0.07 + near * 0.1), { w: 1 - near * 0.24, roll: 0.13 * Math.sin(f * len * 0.8 + pr * 2 + wob) })); } return P2; };
      band(belt, line(0, 1, 0, 0, 0), hw, 0.13, col, q2() * 4);      // laid out singly (Dave: a second layer looked as if they were folded in half)
      const ns = Math.round(len / 1.3); for (let k = 0; k < ns; k++) { const a = k / ns, b = (k + 1) / ns, v = (f, d) => { const o = pt(sd + f * len, offAt(f) + d, 0.016); return [o.x, o.y, o.z]; }; soft.quad(v(a, -0.6), v(a, 0.72), v(b, 0.72), v(b, -0.6), UP, "#000"); }
      if (kn > 0) {
        // the knot: a loop wrapped over the belt, and an end or two poking out of it
        const ks = sd + kn * len, ko = offAt(kn), lp = [], sl = rr(-0.45, 0.45);
        for (let k = 0; k <= 8; k++) { const a = k / 8 * Math.PI; lp.push(pt(ks + Math.cos(a) * sl * 0.6, ko - Math.cos(a) * 0.54, 0.03 + Math.sin(a) * 0.5)); }
        band(belt, lp, rr(0.32, 0.4), 0.09, shade(col, 1.06), q2() * 4);
        for (const dir of q2() < 0.6 ? [q2() < 0.5 ? -1 : 1] : [-1, 1]) { const tl = [], ln = rr(1.5, 2.7), an = rr(0.25, 0.75), cv = rr(-0.3, 0.3); for (let k = 0; k <= 6; k++) { const f = k / 6; tl.push(Object.assign(pt(ks + dir * (0.15 + f * ln * Math.cos(an + cv * f)), ko + 0.12 + f * ln * Math.sin(an + cv * f), 0.05 + 0.32 * (1 - f) * (1 - f)), { roll: 0.12 * Math.sin(f * 4 + an * 9) })); } band(belt, tl, hw * 0.94, 0.11, shade(col, 1.03), q2() * 4); }
      }
      tape(sd + rr(0.4, 0.9), offAt(0.02) + flare[0] * 0.6); if (q2() < 0.7) tape(sd + len - rr(0.4, 0.9), offAt(0.98) + flare[1] * 0.6);
      for (let t = rr(7, 12); t < len - 6; t += rr(9, 14)) if (kn < 0 || Math.abs(t - kn * len) > 2.5) tape(sd + t, offAt(t / len));
      const gap = q2() < 0.45 ? rr(-1.1, -0.2) : rr(0.1, 0.9);      // the next one starts close by, or a little on top of this one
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

  // ----- start line, and the banner tied between two kick shields stood on end -----
  const a0 = TR.ANG[0];
  const line = new T.Mesh(new T.PlaneGeometry(HW * 2, 1.9).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ map: W3.lineTex || (W3.lineTex = canvasTex(256, 64, (c, w, h) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) % 2 ? "#17171c" : "#f4f1e8"; c.fillRect(i * 16, j * 16, 16, 16); } })) }));
  line.position.set(TR.X[0], 0.03, TR.Z[0]); line.rotation.y = -(a0 + Math.PI / 2); g.add(line);
  for (const s of [-1, 1]) { const p = trackAt(0, s * (HW + 4.6), T1); addProp("shieldup", p.x, p.z, -a0, BIG); }
  const ban = W3.banner = new T.Mesh(new T.PlaneGeometry((HW + 4.6) * 2, 2.3), new T.MeshLambertMaterial({ map: W3.banTex || (W3.banTex = canvasTex(1024, 128, (c, w, h) => {
    c.fillStyle = "#f6f2e6"; c.fillRect(0, 0, w, h); c.fillStyle = "#d4322f"; c.fillRect(0, 0, 70, h); c.fillStyle = "#2b5fd0"; c.fillRect(w - 70, 0, 70, h);
    c.fillStyle = "#12183a"; c.font = "900 92px 'Trebuchet MS', Arial, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("MICRO TAEKWONDO", w / 2, h / 2 + 6, w - 190); })) }));
  ban.position.set(TR.X[0], 9, TR.Z[0]); ban.rotation.y = -(a0 + Math.PI / 2); g.add(ban); const back = new T.Mesh(ban.geometry, ban.material); back.rotation.y = Math.PI; ban.add(back);      // reads the right way round from both sides

  buildFun(g, solid, soft, placed);
  buildFolk(g, solid, soft, placed);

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

  // ----- things beside the track, all their true size: close together, some near the edge, some further off -----
  const kinds = THEMES[def.theme].props;
  let ki = 0;
  for (let i = U(10); i < N - U(8); i += U(def.tidy ? 17 : 8.5)) {
    const first = r() < 0.5 ? -1 : 1, kind = kinds[ki % kinds.length], P = PROPS[kind], sc = PS[kind] * (0.96 + r() * 0.08), far = r() * r() * 9, rot = r() * TAU;
    for (const sd of [first, -first]) { const q = trackAt(i, sd * (HW + 1.9 + P.r * sc + far), T1); if (clear(q.x, q.z, P.r * sc)) { addProp(kind, q.x, q.z, kind.startsWith("headguard") ? -TR.ANG[i] + Math.PI + (rot / TAU - 0.5) * 1.4 : rot, sc); ki++; break; } }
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

  // ----- what belongs to the place itself -----
  if (def.theme === "wood") {
    // the lines of a sports hall, painted on the boards
    const RX = CFG.ROOM_X / BIG, RZ = CFG.ROOM_Z / BIG, W = 0.28 * BIG, ln = (x0, z0, x1, z1, c, y) => { x0 *= BIG; z0 *= BIG; x1 *= BIG; z1 *= BIG; const l = Math.hypot(x1 - x0, z1 - z0) || 1, nx = -(z1 - z0) / l * W, nz = (x1 - x0) / l * W; flat.quad([x0 - nx, y, z0 - nz], [x0 + nx, y, z0 + nz], [x1 + nx, y, z1 + nz], [x1 - nx, y, z1 - nz], UP, c); };
    const ring = (x, z, q, c, y, a0, a1) => { const n = 40; for (let k = 0; k < n; k++) { const a = lerp(a0, a1, k / n), b = lerp(a0, a1, (k + 1) / n); ln(x + Math.cos(a) * q, z + Math.sin(a) * q, x + Math.cos(b) * q, z + Math.sin(b) * q, c, y); } }, X = RX - 14, Z = RZ - 14, w = "#f3efe2", b = "#2f66c4", gr = "#3d9a55";
    for (const e of [-1, 1]) { ln(-X, e * Z, X, e * Z, w, 0.012); ln(e * X, -Z, e * X, Z, w, 0.012); ring(e * X, 0, 56, w, 0.012, e > 0 ? Math.PI / 2 : -Math.PI / 2, e > 0 ? Math.PI * 1.5 : Math.PI / 2); ln(e * X, -20, e * (X - 48), -20, b, 0.013); ln(e * X, 20, e * (X - 48), 20, b, 0.013); ln(e * (X - 48), -20, e * (X - 48), 20, b, 0.013); ln(-X * 0.8, e * Z * 0.55, X * 0.8, e * Z * 0.55, gr, 0.014); ln(e * X * 0.8, -Z * 0.55, e * X * 0.8, Z * 0.55, gr, 0.014); }
    ln(0, -Z, 0, Z, w, 0.012); ring(0, 0, 20, w, 0.012, 0, TAU);
  }
  if (def.theme === "field") {
    // daisies in the grass, and longer tufts where the mower missed
    const day = new Geo(), tuft = new Geo(), [cx, cz] = FAIR.castle, [vx, vz] = FAIR.van, S = FAIR.stage, BOXES = [[S[0] - 1, S[1] - 1, S[2] + 1, S[3] + 1], [cx - 24, cz - 26, cx + 24, cz + 19], [vx - 29, vz - 11, vx + 25, vz + 11]].map(q => q.map(v => v * BIG));
    const under = (x, z) => BOXES.some(q => x > q[0] && x < q[2] && z > q[1] && z < q[3]);      // (nothing grows up through the mats, the bouncy castle or the van)
    for (let k = 0; k < 900; k++) { const x = (r() * 2 - 1) * (CFG.ROOM_X - 6), z = (r() * 2 - 1) * (CFG.ROOM_Z - 6), q = (0.2 + r() * 0.13) * BIG, on = trackDist(x, z) < HW + 1.6; if (on && r() < 0.6) continue; const y = on ? 0.06 : 0.35 + r() * 0.2; if (under(x, z)) continue; day.quad([x - q, y, z - q], [x - q, y, z + q], [x + q, y + 0.06, z + q], [x + q, y + 0.06, z - q], UP, "#fff", [0, 0, 0, 1, 1, 1, 1, 0]); }
    for (let k = 0; k < 1100; k++) { const x = (r() * 2 - 1) * (CFG.ROOM_X - 5), z = (r() * 2 - 1) * (CFG.ROOM_Z - 5), h = (0.7 + r() * 0.9) * BIG; if (trackDist(x, z) < HW + 2.3 || under(x, z)) continue; for (let v = 0; v < 2; v++) { const a = r() * 3, dx = Math.cos(a) * h * 0.75, dz = Math.sin(a) * h * 0.75; tuft.quad([x - dx, 0, z - dz], [x + dx, 0, z + dz], [x + dx * 1.1, h, z + dz * 1.1], [x - dx * 1.1, h, z - dz * 1.1], UP, "#fff", [0, 0, 1, 0, 1, 1, 0, 1]); } }
    W3.mDaisy = W3.mDaisy || new T.MeshLambertMaterial({ side: T.DoubleSide, alphaTest: 0.5, map: canvasTex(64, 64, c => { c.fillStyle = "#fff"; for (let k = 0; k < 12; k++) { c.save(); c.translate(32, 32); c.rotate(k / 12 * TAU); c.beginPath(); c.ellipse(20, 0, 11, 4.6, 0, 0, TAU); c.fill(); c.restore(); } c.fillStyle = "#f5b921"; c.beginPath(); c.arc(32, 32, 10, 0, TAU); c.fill(); }) });
    W3.mTuft = W3.mTuft || new T.MeshLambertMaterial({ side: T.DoubleSide, alphaTest: 0.45, map: canvasTex(128, 128, c => { const q = rng(4); for (let k = 0; k < 26; k++) { const x = 14 + q() * 100, t = x + (x - 64) * (0.3 + q() * 0.4), y = 4 + q() * 60, w = 4 + q() * 4; c.fillStyle = ["#4d8a2f", "#6aa83f", "#3f7626", "#8cc052"][Math.floor(q() * 4)]; c.beginPath(); c.moveTo(x - w, 128); c.quadraticCurveTo(x - w * 0.4, 70, t, y); c.quadraticCurveTo(x + w * 0.8, 70, x + w, 128); c.fill(); } }) });
    g.add(new T.Mesh(day.build(), W3.mDaisy), new T.Mesh(tuft.build(), W3.mTuft));
  }

  // ----- meshes -----
  g.add(new T.Mesh(soft.build(), W3.mSoft));
  g.add(new T.Mesh(shad.build(), W3.mShadow));
  // (cut into pieces by where they are, so that only what is in view gets drawn)
  for (const b of belts) if (b.p.length) g.add(new T.Mesh(b.build(), W3.mBelt));
  g.add(new T.Mesh(flat.build(), W3.mFlat));
  if (sign.p.length) g.add(new T.Mesh(sign.build(), W3.mSign || (W3.mSign = new T.MeshLambertMaterial({ side: T.DoubleSide, map: canvasTex(512, 384, (c, w, h) => {
    c.fillStyle = "#cfa56b"; c.fillRect(0, 0, w, h); c.fillStyle = "rgba(90,55,20,.1)"; for (let y = 0; y < h; y += 7) c.fillRect(0, y, w, 2);
    for (let k = 0; k < 2; k++) {
      const x = k * 256; c.strokeStyle = "#8a6233"; c.lineWidth = 8; c.strokeRect(x + 8, 8, 240, 240);
      c.fillStyle = "#33200f"; c.beginPath();
      const pts = [[206, 76], [118, 76], [118, 44], [44, 104], [118, 164], [118, 132], [206, 132]];
      pts.forEach(([px, py], n) => { const fx = k ? 256 - px : px; n ? c.lineTo(x + fx, py) : c.moveTo(x + fx, py); }); c.closePath(); c.fill();
      c.font = "900 62px 'Trebuchet MS', Arial, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(k ? "Orun" : "Wen", x + 128, 206);
    } }) }))));
  inPieces(g, solid, W3.mShiny, 62);
  if (glass.length) g.add(new T.Mesh(t3Merge(glass), W3.mGlass));

  // ----- mystery boxes: rows of three right across the track -----
  // (all the boxes are drawn in one go: W3.boxes; a box that has been taken, b.t > 0, shrinks to nothing until it comes back)
  BOXROWS.length = 0; W3.boxes = new T.InstancedMesh(W3.geoBox, W3.mBox, LAY.boxes.length * 3); W3.boxes.userData.keep = true; W3.boxes.frustumCulled = false; g.add(W3.boxes);
  for (const row of LAY.boxes) {
    const R = { i: row.i, boxes: [] };
    for (const d of [-2.65, 0, 2.65]) {
      const p = trackAt(row.i, d, T1), s = new T.Mesh(W3.geoBlob, W3.mShadow);
      s.userData.keep = true; s.position.set(p.x + 0.3, 0.04, p.z + 0.25); s.scale.set(2.3, 1, 2.3); g.add(s);
      R.boxes.push({ d, x: p.x, z: p.z, sh: s, t: 0, ph: r() * 6 });
    }
    BOXROWS.push(R);
  }
  // ----- sparring gear to knock about (it comes back a few seconds later) -----
  GEAR.length = 0; BAGS.length = 0; OBST.length = 0;
  for (const c of LAY.gear) {
    const p = trackAt(c.i, c.d, T1), sc = PS[c.kind], ry = c.kind.startsWith("headguard") ? -p.a + Math.PI + (c.ry / TAU - 0.5) : c.ry, m = new T.Mesh(W3.geoGear[c.kind], W3.mShiny), s = new T.Mesh(W3.geoBlob, W3.mShadow);
    m.userData.keep = s.userData.keep = true; m.position.set(p.x, 0, p.z); m.rotation.y = ry; m.scale.setScalar(sc); s.position.set(p.x + 0.25, 0.04, p.z + 0.2); s.scale.set(PROPS[c.kind].r * sc * 2, 1, PROPS[c.kind].r * sc * 2); g.add(m, s);
    GEAR.push({ r: 0.55 + PROPS[c.kind].r * sc * 0.42, x: p.x, z: p.z, ry, mesh: m, sh: s, gone: false, t: 0, fx: 0, fy: 0, fz: 0, vx: 0, vy: 0, vz: 0 });
  }
  // ----- hold-alls: solid -----
  for (const c of LAY.bags) {
    const p = trackAt(c.i, c.d, T1), m = new T.Mesh(W3.geoBag, W3.mShiny), s = new T.Mesh(W3.geoBlob, W3.mShadow);
    m.userData.keep = s.userData.keep = true; m.position.set(p.x, 0, p.z); m.rotation.y = -p.a; m.scale.setScalar(PS.holdall); s.position.set(p.x + 0.3, 0.04, p.z + 0.2); s.rotation.y = -p.a; s.scale.set(7.2 * BIG, 1, 4.2 * BIG); g.add(m, s);
    const o = { i: c.i, d: c.d, w: 0.8, gone: false }; BAGS.push(o); OBST.push(o);
  }
  // the map in the corner
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (let i = 0; i < N; i += 4) { x0 = Math.min(x0, TR.X[i]); x1 = Math.max(x1, TR.X[i]); z0 = Math.min(z0, TR.Z[i]); z1 = Math.max(z1, TR.Z[i]); }
  TR.box = { cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, span: Math.max(x1 - x0, z1 - z0) };
}

/* ---------- the cars: chunky toy cars, each with a driver in a white suit and a belt ---------- */
const CARS = [];
const shade = (c, k) => new T.Color().set(c).multiplyScalar(k);
const PAINT = ["#e02b2b", "#2a62d8", "#f2c417", "#2fa84a"], HAIR = ["#5a371c", "#241a12", "#6b4423", "#1d1d22"], CAR_NAME = ["You", "Blue", "Yellow", "Green"];
const BELT_MAIN = ["#f4f4f0", "#f4f4f0", "#ffd21f", "#ffd21f", "#18a04a", "#18a04a", "#1f5fe0", "#1f5fe0", "#e02626", "#e02626", "#15151a"];
const BELT_TAG = [null, "#ffd21f", null, "#18a04a", null, "#1f5fe0", null, "#e02626", null, "#15151a", null];      // by grade, 10th Kup first
const TUFTS = [[0.12, 4], [0.55, 6], [1.0, 4], [1.45, 1]], SPIKES = TUFTS.reduce((a, t) => a + t[1], 0);      // the spikes come last in the list of parts
function carParts(paint, hair, k) {
  // an open go-kart (Dave: you must see the whole driver, waist and belt too): a flat floor, a low nose and side pods, bare
  // wheels on axles, and a shallow seat. x = forwards
  const dark = "#1f2028", grey = "#c9ccd6", lo = shade(paint, 0.72), side = p2 => t3Poly(p2, true);
  const p = [
    { g: exL(t3RR(2.0, 0.13, 0.06), 0.82, 0.05), c: dark, m: M4(0, 0.3, 0) },                                                        // floor
    { g: exL(side([[0.62, 0.24], [0.6, 0.56], [0.86, 0.62], [1.32, 0.42], [1.36, 0.2], [0.9, 0.16]]), 0.86, 0.1), c: paint, c2: lo },      // nose
    { g: exL(t3RR(0.2, 0.18, 0.08), 1.3, 0.07), c: paint, c2: lo, m: M4(1.3, 0.28, 0) },                                              // front bumper
    { g: t3CylZ(0.055, 1.25, 8), c: grey, m: M4(0.74, 0.31, 0) }, { g: t3CylZ(0.065, 1.3, 8), c: grey, m: M4(-0.74, 0.36, 0) },        // axles
    { g: exL(side([[-0.72, 0.34], [-0.84, 0.74], [-0.68, 0.8], [-0.52, 0.46], [0.02, 0.42], [0.04, 0.32]]), 0.68, 0.08), c: dark },  // seat
    { g: exL(t3RR(0.34, 0.26, 0.07), 0.5, 0.05), c: "#4a4d5a", m: M4(-1.0, 0.46, 0) }, { g: t3CylZ(0.055, 1.02, 8), c: paint, m: M4(-1.24, 0.42, 0) },      // engine, back bumper
    { g: new T.TorusGeometry(0.2, 0.05, 6, 16), c: dark, m: M4(0.42, 0.98, 0, 0, Math.PI / 2, 0.5) }, { g: limbL([0.42, 0.97, 0], [0.78, 0.5, 0], 0.045), c: grey },
  ];
  for (const z of [-1, 1]) {
    p.push({ g: exL(t3RR(0.92, 0.27, 0.12), 0.3, 0.09), c: paint, c2: lo, m: M4(0, 0.38, 0.55 * z) }, { g: t3Box(0.55, 0.02, 0.06), c: "#ffffff", m: M4(0, 0.52, 0.55 * z) }, { g: ball(0.09, 8, 6), c: "#fff3c4", m: M4(1.3, 0.42, 0.3 * z, 0, 0, 0, 0.6, 1, 1.2) });
    p.push({ g: t3CylX(0.065, 0.3, 10), c: grey, m: M4(-1.22, 0.56, 0.15 * z) }, { g: limbL([-1.24, 0.42, 0.48 * z], [-0.9, 0.34, 0.36 * z], 0.05), c: paint });
    for (const [x, r, w] of [[-0.74, 0.36, 0.38], [0.76, 0.31, 0.3]]) { const zz = 0.72 * z; p.push({ g: t3CylZ(r, w * 0.72, 14), c: dark, m: M4(x, r, zz) }, { g: t3CylZ(r * 0.92, w, 14), c: "#2c2d37", m: M4(x, r, zz) }, { g: t3CylZ(r * 0.52, w + 0.03, 12), c: grey, m: M4(x, r, zz) }, { g: t3CylZ(r * 0.2, w + 0.07, 8), c: paint, m: M4(x, r, zz) }); }
  }
  // the driver: big head, spiky hair, white dobok. Sits right up on the kart
  const skin = "#f0c39a", white = "#fbfaf5", fold = "#d8d6cc", H = 1.86, q = rng(40 + k * 7);
  p.push({ g: exL(side([[-0.54, 0.46], [-0.46, 0.95], [-0.48, 1.5], [0.0, 1.52], [0.1, 1.1], [0.0, 0.94], [0.12, 0.46]]), 0.68, 0.13), c: white, c2: "#e2e0d6" });
  p.push({ g: limbL([-0.2, 1.4, -0.27], [-0.2, 1.4, 0.27], 0.13), c: white }, { g: cyl(0.12, 0.12, 0.2, 10), c: skin, m: M4(-0.18, 1.53, 0) }, { g: t3Box(0.02, 0.34, 0.03), c: fold, m: M4(-0.485, 1.28, 0) });
  p.push({ g: ball(0.41, 16, 12), c: skin, m: M4(-0.12, H, 0, 0, 0, 0, 0.97, 0.98, 1) });
  for (const z of [-1, 1]) {
    p.push({ g: limbL([-0.16, 1.36, 0.34 * z], [0.1, 1.1, 0.39 * z], 0.115), c: white }, { g: limbL([0.1, 1.1, 0.39 * z], [0.33, 1.05, 0.24 * z], 0.1), c: white }, { g: t3Blob(0.1, 1), c: skin, m: M4(0.42, 1.04, 0.19 * z) });
    p.push({ g: limbL([-0.1, 0.6, 0.18 * z], [0.42, 0.76, 0.27 * z], 0.15), c: white }, { g: limbL([0.42, 0.76, 0.27 * z], [0.82, 0.62, 0.22 * z], 0.125), c: white }, { g: ball(0.12, 8, 6), c: skin, m: M4(0.94, 0.68, 0.22 * z, 0, 0, 0, 0.9, 1.25, 0.8) }, { g: ball(0.085, 7, 5), c: skin, m: M4(-0.14, H - 0.03, 0.41 * z) });
    p.push({ g: ball(0.062, 7, 5), c: "#20160f", m: M4(0.255, H + 0.0, 0.14 * z, 0, 0, 0, 0.45, 1.0, 0.75) }, { g: t3Box(0.04, 0.035, 0.15), c: hair, m: M4(0.268, H + 0.13, 0.14 * z, -0.28 * z) });
  }
  // hair: a cap down to the neck at the back, then spikes swept back and up, every one a bit different
  p.push({ g: ball(0.435, 14, 10), c: hair, c2: shade(hair, 0.7), m: M4(-0.18, H + 0.07, 0, 0, 0, 0.12, 0.98, 0.93, 1.02) });
  // (chunky tufts, not a hedgehog)
  const tuft = (a, e, l, w) => { const d = new T.Vector3(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)), lean = d.clone().add(new T.Vector3(-0.3, 0.55, 0)).normalize(), g = new T.ConeGeometry(w, l, 6, 1).scale(1, 1, 0.8).translate(0, l * 0.25, 0); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), lean)); g.translate(-0.17 + d.x * 0.34, H + 0.06 + d.y * 0.33, d.z * 0.35); p.push({ g, c: shade(hair, 0.95 + q() * 0.4), c2: shade(hair, 0.75) }); };
  for (const [e, n] of TUFTS) for (let m = 0; m < n; m++) { const low = e < 0.3, a = low ? Math.PI + (m / (n - 1) - 0.5) * 2.6 : (m + q() * 0.4) / n * TAU; tuft(a, !low && e < 0.6 && Math.cos(a) > 0.6 ? 0.8 : e + (q() - 0.5) * 0.14, 0.36 + q() * 0.12, 0.2 + q() * 0.04); }
  return p;
}
function buildCars() {
  W3.geoBlob = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  W3.geoWorn = t3Merge(PROPS.headguard.build(RED).slice(0, -1)).translate(0, -2.38, 0);      // (without its loose strap)
  for (let k = 0; k < 4; k++) {
    const g = new T.Group(), body = new T.Mesh(t3Merge(carParts(PAINT[k], HAIR[k], k)), k ? W3.mCar.clone() : W3.mCar);      // (each rival has its own, so that it can fade)
    // the belt, tied at the front with its ends hanging; and the black collar that only a black belt has
    const bm = new T.MeshLambertMaterial({ color: "#f4f4f0" }), one = q => { const g = t3Merge(q.map(x => Object.assign({ c: "#ffffff" }, x))); g.deleteAttribute("color"); return g; };
    const belt = new T.Mesh(one([{ g: exL(t3RR(0.68, 0.27, 0.09), 0.84, 0.05), m: M4(-0.2, 0.94, 0) }, { g: t3Box(0.12, 0.18, 0.2), m: M4(0.14, 0.93, 0) }, { g: t3Box(0.05, 0.3, 0.1), m: M4(0.18, 0.79, 0.12, 0.45) }, { g: t3Box(0.05, 0.3, 0.1), m: M4(0.18, 0.79, -0.12, -0.45) }, { g: t3Box(0.1, 0.31, 0.82), m: M4(-0.53, 0.99, 0) }]), bm);
    // a "tag" grade is a stripe of the next colour along the MIDDLE of the belt, all the way round and down both ends (Dave), never a patch on the end
    const tag = new T.Mesh(one([{ g: exL(t3RR(0.72, 0.09, 0.03), 0.88, 0.02), m: M4(-0.2, 0.94, 0) }, { g: t3Box(0.11, 0.105, 0.83), m: M4(-0.535, 0.99, 0) }, { g: t3Box(0.13, 0.19, 0.07), m: M4(0.145, 0.93, 0) }, { g: t3Box(0.06, 0.305, 0.036), m: M4(0.18, 0.79, 0.12, 0.45) }, { g: t3Box(0.06, 0.305, 0.036), m: M4(0.18, 0.79, -0.12, -0.45) }]), bm.clone()); tag.visible = false;
    const collar = new T.Mesh(one([{ g: new T.TorusGeometry(0.19, 0.045, 6, 16).rotateX(Math.PI / 2), m: M4(-0.17, 1.5, 0, 0, 0, -0.25) }, { g: limbL([0.02, 1.47, 0.13], [0.09, 1.12, -0.04], 0.035) }, { g: limbL([0.02, 1.47, -0.13], [0.09, 1.12, 0.04], 0.035) }]), new T.MeshLambertMaterial({ color: "#15151a" }));
    const sh = new T.Mesh(W3.geoBlob, W3.mShadow); sh.scale.set(3.3, 1, 2.3); sh.position.set(0.15, 0.04, 0.12);
    const flame = new T.Mesh(new T.ConeGeometry(0.3, 1.3, 8).rotateZ(Math.PI / 2), new T.MeshBasicMaterial({ color: "#ffb02e", transparent: true, opacity: 0.9, toneMapped: false })); flame.position.set(-1.6, 0.55, 0); flame.visible = false;
    // the head guard power-up is WORN (3.156, Dave): the real thing on the driver's head, over a second body without the spikes,
    // and a loose copy that flies off when it takes a hit
    const guard = new T.Mesh(W3.geoWorn, k ? W3.mShiny.clone() : W3.mShiny), hat = new T.Mesh(W3.geoWorn, W3.mShiny); guard.scale.setScalar(0.212); hat.scale.setScalar(0.212); guard.position.set(-0.13, 1.89, 0); guard.visible = hat.visible = false;
    body.add(belt, tag, collar, guard); g.add(body, sh, flame); W3.scene.add(g, hat);
    CARS.push({ k, me: k === 0, g, body, belt, tag, collar, sh, flame, gm: guard, hat, hatT: 0, hatV: new T.Vector3(), geoHair: body.geometry, geoFlat: t3Merge(carParts(PAINT[k], HAIR[k], k).slice(0, -SPIKES)) });
  }
  // the arrow over your own head
  W3.me = new T.Sprite(new T.SpriteMaterial({ depthTest: false, depthWrite: false, transparent: true, toneMapped: false, map: canvasTex(128, 128, c => { c.lineJoin = "round"; c.beginPath(); c.moveTo(18, 14); c.lineTo(110, 14); c.lineTo(110, 66); c.lineTo(88, 66); c.lineTo(64, 116); c.lineTo(40, 66); c.lineTo(18, 66); c.closePath(); c.lineWidth = 14; c.strokeStyle = "#12183a"; c.stroke(); c.fillStyle = "#ffd23d"; c.fill(); c.fillStyle = "#12183a"; c.font = "900 44px 'Trebuchet MS', Arial, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("ME", 64, 42); }) })); W3.me.scale.set(1.5, 1.5, 1); W3.me.renderOrder = 20; W3.scene.add(W3.me);
}

/* ---------- shared bits: the box, the gear, flying foot guards, dropped kick shields, and little flying pieces ---------- */
const SHOTS = [], DROPS = [], PARTS = { n: 150, list: [], next: 0 };
function buildPools() {
  W3.geoBox = new T.BoxGeometry(1.38, 1.38, 1.38);
  W3.mBox = new T.MeshLambertMaterial({ map: canvasTex(128, 128, (c, w) => {
    const g = c.createLinearGradient(0, 0, 0, w); g.addColorStop(0, "#ffd94a"); g.addColorStop(1, "#ff9a1a"); c.fillStyle = g; c.fillRect(0, 0, w, w);
    c.strokeStyle = "#b85a00"; c.lineWidth = 10; c.strokeRect(5, 5, w - 10, w - 10);
    c.font = "900 96px 'Trebuchet MS', Arial, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"; c.strokeStyle = "#8a4300"; c.lineWidth = 12; c.strokeText("?", w / 2, w / 2 + 6); c.fillStyle = "#fff"; c.fillText("?", w / 2, w / 2 + 6); }), emissive: "#3a2600" });
W3.geoGear = {}; for (const k of new Set(Object.values(THEMES).flatMap(t => t.gear))) W3.geoGear[k] = t3Merge(PROPS[k].build()); W3.geoBag = t3Merge(PROPS.holdall.build());
  W3.geoFoot = t3Merge(PROPS.footguard2.build()); W3.geoShield = t3Merge(PROPS.shield.build());
  for (let k = 0; k < 4; k++) { const m = new T.Mesh(W3.geoFoot, W3.mShiny); m.scale.setScalar(0.42); m.visible = false; W3.scene.add(m); SHOTS.push({ mesh: m, on: false }); }
  for (let k = 0; k < 6; k++) { const m = new T.Mesh(W3.geoShield, W3.mShiny); m.scale.setScalar(0.62); m.visible = false; W3.scene.add(m); DROPS.push({ mesh: m, on: false, gone: true, i: 0, d: 0 }); }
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
