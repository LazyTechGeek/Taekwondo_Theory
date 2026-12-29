
/* =====================================================================
   THE RACE
   ===================================================================== */
const G = { state: "menu", clock: 0, t: 0, ts: 1, raceT: 0, cd: 0, cdStep: -1, q: null, sinceQ: 0, boxes: 0, pool: [], all: [], right: 0, asked: 0, camH: 0, doneClock: 0, paused: false, frame: 0 };
const INPUT = { l: false, r: false, ptr: new Map() };
let P = null;                                                // your car

function resetCar(c, slot) {
  const back = TR.units(3.4 + slot * 3.3), i = TR.N - back, p = trackAt(i, slot % 2 ? -1.75 : 1.75, T1);
  Object.assign(c, { x: p.x, z: p.z, h: p.a, hv: p.a, v: 0, y: 0, vy: 0, steer: 0, i, d: 0, f: 0, prog: -back, pp: -back, lap: 1, auto: true, lane: slot % 2 ? -1.75 : 1.75, laneT: slot % 2 ? -1.75 : 1.75, laneClock: 1 + Math.random() * 3,
    skill: 1, band: 1, boost: 0, boostK: 1, spin: 0, spinA: 0, bump: 0, scrape: 0, guard: 0, item: null, itemClock: 0, done: false, doneT: 0, wrong: 0, stuck: 0, onRamp: false, fly: null, wantJump: false, mercy: 0, shove: 0, bagT: 0, hold: 0, holdS: 0, place: slot + 1, go: 0 });
  locate(c, true); c.prog = -back; c.pp = c.prog + c.f;
}
// line the cars up behind the start line; you start at the back
// your driver wears the belt (and tag) of the grade picked in Settings (3.157, Dave); the rivals have other colours
function belts() {
  let g = 0; try { g = HOST.MT_INFO().grade | 0; } catch (e) {}
  const mine = clamp(g, 0, 10), others = shuffle([0, 2, 4, 6, 8, 10].filter(b => b !== (mine & ~1)));
  CARS.forEach((c, k) => { const b = k ? others[k - 1] : mine; c.belt.material.color.set(BELT_MAIN[b]); c.tag.visible = !!BELT_TAG[b]; if (BELT_TAG[b]) c.tag.material.color.set(BELT_TAG[b]); c.collar.visible = b === 10; });
}
function grid(attract) {
  if (!CUP) belts();                                         // (in a championship the rivals keep theirs)
  const order = attract ? [0, 1, 2, 3] : [3, 0, 1, 2];        // slot for car k (you are car 0)
  CARS.forEach((c, k) => { resetCar(c, order[k]); c.hatT = 0; c.skill = k ? CFG.AI_SKILL[k - 1] : 1; c.go = k ? 0.1 + Math.random() * 0.35 : 0; });
  if (attract) CARS.forEach((c, k) => { c.skill = 0.86 + k * 0.03; });
  SHOTS.forEach(s => { s.on = false; s.mesh.visible = false; }); DROPS.forEach(d => { d.on = false; d.gone = true; d.mesh.visible = false; });
  OBST.length = 0; GEAR.forEach(c => { c.gone = false; c.t = 0; c.sh.visible = true; c.mesh.position.set(c.x, 0, c.z); c.mesh.rotation.set(0, c.ry, 0); }); BAGS.forEach(b => OBST.push(b)); DROPS.forEach(d => OBST.push(d));
  BOXROWS.forEach(R => R.boxes.forEach(b => { b.t = 0; }));
  G.camH = P.h; resetFun();
}
// where the car is along the track (nearest point), how far across it, and how far it has come
function locate(c, wide) {
  const N = TR.N, a = wide ? 0 : -12, b = wide ? N : 34; let best = 1e9, bi = c.i;
  for (let k = a; k < b; k++) { const j = TR.w(c.i + k), dx = c.x - TR.X[j], dz = c.z - TR.Z[j], q = dx * dx + dz * dz; if (q < best) { best = q; bi = j; } }
  let di = bi - c.i; if (di > N / 2) di -= N; else if (di < -N / 2) di += N;
  c.i = bi; c.prog += di;
  const dx = c.x - TR.X[bi], dz = c.z - TR.Z[bi];
  c.d = -dx * TR.TZ[bi] + dz * TR.TX[bi]; c.f = (dx * TR.TX[bi] + dz * TR.TZ[bi]) / (TR.L / N);
}
const total = c => c.prog + c.f;
const crossed = (c, i) => Math.floor((total(c) - i) / TR.N) > Math.floor((c.pp - i) / TR.N);      // did the car pass track point i this frame?
const ahead = (from, to) => { let d = to - from; const N = TR.N; d = ((d % N) + N) % N; return d > N / 2 ? d - N : d; };  // points from one place on the lap to another, the short way

/* ---------- a computer driver: aim at a point a little way down the track, in its own lane ---------- */
function aiSteer(c) {
  const p = trackAt(c.i + c.f + (7 + c.v * 0.34) / STEP, c.lane, T2);
  return clamp(angDiff(Math.atan2(p.z - c.z, p.x - c.x), c.h) * 2.4, -1, 1);
}
function aiThink(c, dt) {
  c.laneClock -= dt;
  if (c.laneClock <= 0) { c.laneClock = 2.5 + Math.random() * 4; c.laneT = (Math.random() * 2 - 1) * 2.7; }
  let want = c.laneT;
  for (const o of OBST) { if (o.gone) continue; const ds = ahead(c.i, o.i); if (ds > 0 && ds < TR.units(16) && Math.abs(o.d - c.lane) < 2 + (o.w || 0)) want = o.d > 0 ? o.d - 2.7 - (o.w || 0) : o.d + 2.7 + (o.w || 0); }
  if (c.wantJump && FUN.jump && ahead(c.i, FUN.jump.i) > -FUN.jump.len) want = FUN.jump.d;
  c.lane += (clamp(want, -3, 3) - c.lane) * Math.min(1, dt * 3);
  if (c.me || G.state !== "race") return;
  // stay in touch with you: ease off when well ahead, push on when behind
  const gap = (total(c) - total(P)) * STEP;
  c.band = clamp(1 - gap / 260, 0.84, 1.15);
  if (c.item) {
    c.itemClock -= dt;
    if (c.itemClock <= 0) {
      const front = CARS.some(o => o !== c && !o.done && total(o) > total(c) && (total(o) - total(c)) * STEP < 32), behind = CARS.some(o => o !== c && total(o) < total(c) && (total(c) - total(o)) * STEP < 14);
      if (c.item === "boost" || c.item === "guard" || (c.item === "foot" && front) || (c.item === "shield" && behind)) useItem(c); else c.itemClock = 0.6;
    }
  }
}

/* ---------- moving one car ---------- */
function stepCar(c, dt) {
  c.pp = total(c);
  if (c.fly) { stepFly(c, dt); if (c.boost > 0) c.boost -= dt; return; }
  const racing = G.state !== "count" && G.t >= c.go;
  let steerIn = 0;
  const mine = c.me && !c.auto;
  if (racing && c.spin <= 0) steerIn = c.auto ? aiSteer(c) : (INPUT.r ? 1 : 0) - (INPUT.l ? 1 : 0);
  if (mine) {
    // a tap nudges, holding turns harder; and the more you already point at the belt, the less it turns that way
    if (steerIn !== c.holdS) { c.holdS = steerIn; c.hold = 0; } else if (steerIn) c.hold += dt;
    const off = angDiff(c.h, TR.ANG[c.i]) * steerIn;
    steerIn *= lerp(CFG.TAP, 1, Math.min(1, c.hold / CFG.HOLD_T)) * clamp((CFG.MAX_OFF - off) / 0.35, 0, 1);
  }
  c.steer += (steerIn - c.steer) * Math.min(1, dt * (mine ? 12 : 10));
  let top = racing ? CFG.VMAX * c.skill * c.band * (G.last ? CFG.LAST : 1) : 0;
  if (c.boost > 0) top *= c.boostK;
  if (c.spin > 0) top *= 0.2; else if (c.bump > 0) top *= 0.4;
  if (c.scrape > 0) top *= mine ? 0.85 : 0.7;
  if (c.done) top *= 0.6;
  top *= 1 - 0.1 * Math.abs(c.steer);
  const acc = c.v < top ? (c.boost > 0 ? 34 : CFG.ACC) : 30;
  c.v += clamp(top - c.v, -acc * dt, acc * dt);
  c.h += c.steer * (mine ? CFG.MY_TURN : CFG.TURN) * dt * clamp(c.v / 7, 0, 1);
  if (mine && racing && c.spin <= 0) {
    const rel = angDiff(c.h, TR.ANG[c.i]);
    if (Math.abs(rel) < 1.4) { c.h += TR.K[c.i] * c.v * dt * CFG.HELP; if (!c.holdS) c.h -= rel * Math.min(1, dt * CFG.STRAIGHTEN); }
  }
  if (c.shove) { const i = c.i, q = c.shove * dt; c.x -= TR.TZ[i] * q; c.z += TR.TX[i] * q; c.shove *= Math.max(0, 1 - dt * 5); if (Math.abs(c.shove) < 0.3) c.shove = 0; }
  c.hv += angDiff(c.h, c.hv) * Math.min(1, dt * CFG.GRIP);
  c.x += Math.cos(c.hv) * c.v * dt; c.z += Math.sin(c.hv) * c.v * dt;
  if (c.y > 0 || c.vy > 0) { c.vy -= 27 * dt; c.y += c.vy * dt; if (c.y <= 0) { c.y = 0; c.vy = 0; if (c.me && !c.auto) sfx.land(); puff(c.x, 0.2, c.z, 5, ["#efe6cf", "#ffffff"], 3, 1.5, 0.22, 0.4, 6); } }
  for (const k of ["boost", "bump", "scrape"]) if (c[k] > 0) c[k] -= dt;
  if (c.spin > 0) { c.spin -= dt; c.spinA += dt * 15; if (c.spin <= 0) c.spinA = 0; }
  locate(c);
  // the belts at the edge: push the car back in, turn it along the track and scrub off some speed
  const lim = CFG.HALF_W - CFG.CAR_R;
  if (Math.abs(c.d) > lim) {
    const s = Math.sign(c.d), over = Math.abs(c.d) - lim, i = c.i, ta = TR.ANG[i], rel = angDiff(c.hv, ta);
    c.x += TR.TZ[i] * s * over; c.z -= TR.TX[i] * s * over; c.d = s * lim;
    if (Math.sin(rel) * s > 0) {                                            // heading outwards
      if (c.scrape <= 0) { c.v *= 1 - Math.min(mine ? 0.2 : 0.35, Math.abs(Math.sin(rel)) * (mine ? 0.3 : 0.6)); if (c.me && !c.auto && c.v > 6) sfx.scrape(); }
      const way = Math.cos(rel) < 0 ? -1 : 1, base = way < 0 ? ta + Math.PI : ta;        // along the belt, whichever way the car is going
      c.hv = base - angDiff(c.hv, base) * 0.2;
      c.h += angDiff(base - s * way * 0.1, c.h) * Math.min(1, dt * 6);
      c.scrape = 0.3;
      if (c.v > 6 && Math.random() < dt * 30) puff(c.x - TR.TZ[i] * s * 0.6, 0.2, c.z + TR.TX[i] * s * 0.6, 1, ["#efe6cf", "#ffffff"], 2, 1.2, 0.2, 0.35, 5);
    }
  }
}
function rescue(c) {
  const p = trackAt(c.i, clamp(c.d, -2.4, 2.4), T1);
  c.x = p.x; c.z = p.z; c.h = c.hv = p.a; c.v = 7; c.spin = 0; c.spinA = 0; c.wrong = 0; c.stuck = 0; locate(c);
}

/* ---------- things that happen to cars ---------- */
// the head guard stays on until something hits you; it takes that one hit and flies off (3.156, Dave). Rivals wear one too
function loseGuard(c) {
  c.guard = 0; c.mercy = Math.max(c.mercy, 1.2); c.hatT = 1.7;
  c.hat.position.set(c.x, c.y + 2.1, c.z); c.hat.rotation.set(0, -c.h, 0); c.hat.scale.setScalar(0.212);
  const s = Math.random() < 0.5 ? -1 : 1; c.hatV.set(Math.cos(c.hv) * c.v * 0.85 - Math.sin(c.hv) * 3.2 * s, 9.5, Math.sin(c.hv) * c.v * 0.85 + Math.cos(c.hv) * 3.2 * s);
  puff(c.x, 1.9, c.z, 10, ["#ffd23d", "#ffffff"], 6, 5, 0.25, 0.5, 14); if (c.me) { pop("Head guard saved you!"); sfx.item(); }
}
function stepHats(dt) {
  for (const c of CARS) if (c.hatT > 0) {
    const h = c.hat, v = c.hatV; c.hatT -= dt; v.y -= 22 * dt; h.position.addScaledVector(v, dt);
    if (h.position.y < 0.5) { h.position.y = 0.5; v.y *= -0.45; v.x *= 0.7; v.z *= 0.7; }
    h.rotation.x += dt * 7; h.rotation.z += dt * 5; h.scale.setScalar(0.212 * clamp(c.hatT / 0.3, 0.01, 1));
  }
}
function knock(c, why) {                 // spun round: by a foot guard, a wrong answer, or something on the track
  if (c.guard) { loseGuard(c); return false; }
  c.spin = CFG.SPIN_T; c.v *= 0.45; c.boost = 0;
  puff(c.x, 0.4, c.z, 14, ["#7cc4ee", "#cfe9f8", "#ffffff"], 7, 6, 0.24, 0.6, 16);
  if (c.me) sfx.spin();
  return true;
}
function giveBoost(c, k, t) { if (c.boost <= 0 || k >= c.boostK) c.boostK = k; c.boost = Math.max(c.boost, t); }
function pickItem() { let u = Math.random() * Object.values(CFG.ITEMS).reduce((a, b) => a + b, 0); for (const k in CFG.ITEMS) { u -= CFG.ITEMS[k]; if (u <= 0) return k; } return "boost"; }
const ITEM_NAME = { boost: "Boost!", foot: "Foot guard!", shield: "Kick shield!", guard: "Head guard!" };
function giveItem(c) {
  c.item = pickItem(); if (c.guard && c.item === "guard") c.item = "boost";      // (already wearing one)
  c.itemClock = 0.8 + Math.random() * 2.5;
  if (c.me) { showItem(); pop(ITEM_NAME[c.item]); sfx.item(); }
}
function useItem(c) {
  const it = c.item; if (!it || c.spin > 0) return;
  c.item = null;
  if (it === "boost") { giveBoost(c, CFG.BOOST, CFG.BOOST_T); if (c.me) sfx.boost(); }
  else if (it === "guard") { c.guard = 1; if (c.me) sfx.item(); }
  else if (it === "foot") { const s = SHOTS.find(s => !s.on); if (s) { s.on = true; s.own = c; s.prog = total(c) + 3 / STEP; s.d = c.d; s.t = 0; s.mesh.visible = true; } if (c.me) sfx.shoot(); }
  else if (it === "shield") { const d = DROPS.find(d => !d.on); if (d) { const i = TR.w(c.i - TR.units(3.6)), p = trackAt(i, clamp(c.d, -3, 3), T1); d.x0 = c.x; d.z0 = c.z; d.land = false; d.on = true; d.gone = false; d.own = c; d.i = i; d.d = clamp(c.d, -3, 3); d.x = p.x; d.z = p.z; d.t = 0; d.mesh.visible = true; d.ry = -p.a + Math.PI / 2; d.mesh.position.set(c.x, 1.5, c.z); if (c.me) pop("Shield dropped!"); } if (c.me) sfx.drop(); }
  if (c.me) showItem();
}
// a car has driven into a mystery box
function openBox(c, b) {
  b.t = c.me ? 2.4 : 0.7;
  puff(b.x, 1.2, b.z, 14, ["#ffd94a", "#ff9a1a", "#ffffff"], 7, 7, 0.3, 0.6, 18);
  if (G.state !== "race" || G.q) return;                                   // behind the start screen, after the finish, or while you are answering: just a pop
  if (!c.me) { if (Math.random() < 0.7 && !c.item) giveItem(c); return; }
  sfx.box(); G.boxes++;
  const canQ = G.all.length > 0 && !G.q, u = Math.random();
  let kind = "item";
  if (canQ && G.sinceQ >= CFG.PITY) kind = "q";
  else if (u < CFG.P_QUESTION && canQ && G.sinceQ > 0) kind = "q";
  G.sinceQ = kind === "q" ? 0 : G.sinceQ + 1;
  if (kind === "q") ask();
  else giveItem(c);
}

/* ---------- a question box: the race slows right down and your car steers itself while you read and answer ---------- */
function ask() {
  if (!G.pool.length) G.pool = shuffle(G.all);
  const q = G.pool.pop(), wrong = q.w[Math.floor(Math.random() * q.w.length)], opts = Math.random() < 0.5 ? [q.a, wrong] : [wrong, q.a];
  G.q = { q, opts, t: CFG.Q_TIME, state: "ask", hold: 0 }; G.asked++;
  P.auto = true; P.laneT = P.lane = clamp(P.d, -2.6, 2.6); INPUT.ptr.clear(); INPUT.l = INPUT.r = false;
  $("qText").textContent = q.q; $("qNote").textContent = ""; $("qNote").className = "";
  opts.forEach((o, k) => { const b = $("ans" + k); b.textContent = o; b.className = "ans"; });
  $("qBar").firstElementChild.style.width = "100%";
  $("msg").classList.remove("on"); $("pop").classList.remove("on");
  $("qBtns").classList.add("wait"); $("qa").hidden = false; $("hud").classList.add("asking");
}
function answer(k) {
  const Q = G.q; if (!Q || Q.state !== "ask" || (k >= 0 && Q.t > CFG.Q_TIME - CFG.Q_GUARD)) return;
  const ok = k >= 0 && Q.opts[k] === Q.q.a; Q.state = "show"; Q.ok = ok; Q.hold = ok ? 1.0 : 2.1;
  Q.opts.forEach((o, j) => { const b = $("ans" + j); b.classList.add(o === Q.q.a ? "ok" : j === k ? "no" : "dim"); });
  const n = $("qNote"); n.className = ok ? "ok" : "no"; n.textContent = ok ? "Correct! Super boost!" : (k < 0 ? "Time's up! " : "") + "The answer is: " + Q.q.a;
  if (ok) { G.right++; sfx.right(); try { if (HOST && HOST.MT_TP) HOST.MT_TP(1); } catch (e) {} } else sfx.wrong();
}
function stepQuestion(raw) {
  const Q = G.q; if (!Q) return;
  if (Q.state === "ask") { Q.t -= raw; $("qBtns").classList.toggle("wait", Q.t > CFG.Q_TIME - CFG.Q_GUARD); $("qBar").firstElementChild.style.width = Math.max(0, Q.t / CFG.Q_TIME * 100) + "%"; if (Q.t <= 0) answer(-1); }
  else { Q.hold -= raw; if (Q.hold <= 0) closeQuestion(); }
}
function closeQuestion() {
  const Q = G.q; if (!Q) return; G.q = null;
  $("qa").hidden = true; $("hud").classList.remove("asking");
  if (G.state === "race") { P.auto = false; if (Q.ok) { giveBoost(P, CFG.SUPER, CFG.SUPER_T); sfx.boost(); pop("Super boost!"); } else if (knock(P)) pop("Wrong answer!", true); P.mercy = Math.max(P.mercy, 2); }
}

/* ---------- one step of the whole race ---------- */
function update(raw) {
  G.frame++; G.clock += raw;
  const want = G.q ? CFG.Q_SLOW : 1; G.ts += (want - G.ts) * Math.min(1, raw * 9);
  const dt = raw * G.ts;
  if (G.state === "count") stepCount(raw);
  if (G.state === "race") { G.t += dt; G.raceT += dt; } else if (G.state === "menu" || G.state === "done") G.t += dt;
  stepQuestion(raw);
  for (const c of CARS) { if (c.auto) aiThink(c, dt); stepCar(c, dt); }
  stepFun(dt);
  // cars bumping each other
  for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) {
    const p = CARS[a], q = CARS[b], dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz), min = CFG.CAR_R * 2;
    if (d < min && d > 0.001 && p.y < 0.6 && q.y < 0.6) { const k = (min - d) / d * 0.5; p.x -= dx * k; p.z -= dz * k; q.x += dx * k; q.z += dz * k; (total(p) < total(q) ? p : q).v *= 0.985; }
  }
  for (const c of CARS) {
    // boxes: the row is right across the track, so you take whichever of the three you are nearest
    for (const R of BOXROWS) if (crossed(c, R.i)) { let best = null; for (const b of R.boxes) if ((b.t <= 0 || c.me) && Math.abs(b.d - c.d) < 1.5 && (!best || Math.abs(b.d - c.d) < Math.abs(best.d - c.d))) best = b; if (best && c.y < 1) openBox(c, best); }
    // board ramps
    let on = false;
    for (const rp of RAMPS) { const k = ahead(rp.i, c.i); if (k >= 0 && k <= rp.len && Math.abs(c.d - rp.d) < 1.8) on = true; }
    if (on && !c.onRamp && c.y <= 0 && c.v > 8) { c.vy = 8.8; c.y = 0.01; giveBoost(c, CFG.RAMP, CFG.RAMP_T); if (c.me && !c.auto) { sfx.jump(); pop("Board jump!"); } }
    c.onRamp = on;
    // sparring gear: just sent flying, it does not slow you
    if (c.y < 0.9) for (const o of GEAR) if (!o.gone && Math.hypot(o.x - c.x, o.z - c.z) < o.r) {
      const v = c.v * 0.75 + 4, side = Math.sign(Math.sin(Math.atan2(o.z - c.z, o.x - c.x) - c.hv)) || 1;
      o.gone = true; o.t = 6; o.fx = o.x; o.fy = 0.3; o.fz = o.z; o.vx = Math.cos(c.hv) * v - Math.sin(c.hv) * side * 7; o.vz = Math.sin(c.hv) * v + Math.cos(c.hv) * side * 7; o.vy = 9 + Math.random() * 4; o.sh.visible = false;
      if (c.me && !c.auto) sfx.thud();
    }
    // a hold-all: solid. You bounce off it towards the open side
    for (const b of BAGS) if (!c.fly && c.y < 1.6) {
      const u = ahead(b.i, c.i) * STEP + c.f * STEP, side = b.d > 0 ? -1 : 1, edge = b.d + side * 2.35;
      if (Math.abs(u) < 4.9 && (c.d - edge) * side < 0.45) {
        const out = clamp(0.5 - (c.d - edge) * side, 0, 0.5) * side; c.x -= TR.TZ[c.i] * out; c.z += TR.TX[c.i] * out; c.shove = side * 8;
        if (!(c.bagT > 0) && c.guard) { loseGuard(c); c.v *= 0.6; }
        else if (!(c.bagT > 0)) { c.v *= 0.3; c.bump = 0.7; c.vy = 4; c.y = 0.01; puff(c.x, 0.8, c.z, 12, ["#343846", "#ffffff", "#efe6cf"], 6, 5, 0.28, 0.5, 14); if (c.me && !c.auto) { pop("Mind the bag!", true); sfx.bump(); } }
        c.bagT = 1.2;
      }
    }
    if (c.bagT > 0) c.bagT -= dt;
    // kick shields left on the track
    for (const d of DROPS) if (d.on && c.y < 0.8 && (d.t > 1.2 || d.own !== c) && d.t > 0.45 && Math.hypot(d.x - c.x, d.z - c.z) < 1.55) {
      d.on = false; d.gone = true; d.mesh.visible = false; puff(d.x, 0.8, d.z, 12, [RED, DARK, "#ffffff"], 7, 6, 0.28, 0.6, 16);
      if (d.own.me && !c.me) { pop(CAR_NAME[c.k] + " hit your shield!"); sfx.item(); }
      if (c.guard) loseGuard(c); else { c.bump = CFG.BUMP_T; c.vy = 5; c.y = 0.01; c.v *= 0.5; if (c.me) sfx.bump(); }
    }
    // laps and the finish
    const lap = Math.floor(total(c) / TR.N) + 1;
    if (G.state === "race" && lap > c.lap && lap > 1) {
      c.lap = lap;
      if (lap > CFG.LAPS) { if (!c.done) { c.done = true; c.doneT = G.raceT; if (c.me) finish(); } }
      else if (c.me) { msg(lap === CFG.LAPS ? "Final lap!" : "Lap " + lap, lap === CFG.LAPS ? "Everything speeds up!" : "", lap === CFG.LAPS ? 1700 : 1300); sfx.lap(); }
    }
  }
  // flying foot guards: they follow the track and steer towards the car in front
  for (const s of SHOTS) if (s.on) {
    s.t += dt; s.prog += 54 / STEP * dt;
    let tgt = null; for (const c of CARS) if (c !== s.own && total(c) > s.prog - 2 && (!tgt || total(c) < total(tgt))) tgt = c;
    if (tgt && (total(tgt) - s.prog) * STEP < 40) s.d += clamp(tgt.d - s.d, -9 * dt, 9 * dt);
    const p = trackAt(s.prog, s.d, T1); s.mesh.position.set(p.x, 0.75, p.z); s.mesh.rotation.set(0, -p.a, s.t * 14);
    for (const c of CARS) if (c !== s.own && s.t > 0.08 && Math.hypot(c.x - p.x, c.z - p.z) < 1.35 && c.spin <= 0 && c.y < 1.6) { const got = knock(c); if (s.own.me) pop(got ? "Got them!" : "Their head guard came off!"); s.t = 9; break; }
    if (s.t > 3.2) { s.on = false; s.mesh.visible = false; if (s.t < 9) puff(p.x, 0.7, p.z, 6, [RED, "#ffffff"], 4, 4, 0.22, 0.4, 14); }
  }
  for (const d of DROPS) if (d.on) {
    // tossed over your shoulder: up, tumbling, and down with a thump behind you
    const u = Math.min(1, d.t / 0.55); d.mesh.position.set(lerp(d.x0, d.x, u), 1.5 * (1 - u) + 3.4 * 4 * u * (1 - u), lerp(d.z0, d.z, u)); d.mesh.rotation.set((1 - u) * -6.3, d.ry, 0);
    if (u >= 1 && !d.land) { d.land = true; puff(d.x, 0.2, d.z, 14, ["#efe6cf", "#ffffff", RED], 7, 3, 0.32, 0.55, 8); if (d.own.me) sfx.land(); }
  }
  stepHats(dt);
  for (const d of DROPS) if (d.on) { d.t += dt; if (d.t > 30) { d.on = false; d.gone = true; d.mesh.visible = false; } }
  for (const o of GEAR) if (o.gone) {
    o.t -= dt; o.vy -= 22 * dt; o.fx += o.vx * dt; o.fy += o.vy * dt; o.fz += o.vz * dt; if (o.fy < 0.3) { o.fy = 0.3; o.vy *= -0.45; o.vx *= 0.75; o.vz *= 0.75; }
    const roll = Math.hypot(o.vx, o.vz) > 0.6 || o.vy > 1; if (roll) { o.mesh.rotation.x += dt * 9; o.mesh.rotation.z += dt * 6; } o.mesh.position.set(o.fx, o.fy, o.fz);
    if (o.t <= 0 && CARS.every(c => Math.hypot(c.x - o.x, c.z - o.z) > 45)) { o.gone = false; o.mesh.position.set(o.x, 0, o.z); o.mesh.rotation.set(0, o.ry, 0); o.sh.visible = true; }
  }
  { const D = W3.dummy; let n = 0;
    for (const R of BOXROWS) for (const b of R.boxes) {
      if (b.t > 0) b.t -= dt;
      D.position.set(b.x, 1.3 + Math.sin(G.clock * 3 + b.ph) * 0.16, b.z); D.rotation.set(0.25, G.clock * 1.3 + b.ph, 0); D.scale.setScalar(b.t > 0 ? 0 : 1); D.updateMatrix(); W3.boxes.setMatrixAt(n++, D.matrix);
    }
    W3.boxes.instanceMatrix.needsUpdate = true; }
  // places
  const order = CARS.slice().sort((a, b) => (b.done ? 1e9 - b.doneT : total(b)) - (a.done ? 1e9 - a.doneT : total(a)));
  order.forEach((c, k) => c.place = k + 1);
  // you: wrong way round, or stuck
  if (G.state === "race" && !P.auto && !P.fly) {
    const back = Math.cos(angDiff(P.h, TR.ANG[P.i])) < -0.25;
    P.wrong = back ? P.wrong + raw : 0; P.stuck = P.v < 2.5 && P.spin <= 0 ? P.stuck + raw : 0;
    if (P.wrong > 0.8 && P.wrong - raw <= 0.8) msg("Wrong way!", "", 1200);
    if (P.wrong > 2.2 || P.stuck > 2.6) rescue(P);
  }
  if (G.state === "race") for (const c of CARS) if (c.auto && !c.fly && !c.done && G.t > c.go + 1) { c.stuck = c.v < 2.5 && c.spin <= 0 ? c.stuck + raw : 0; if (c.stuck > 2.5) rescue(c); }      // a rival that has got itself stuck
  if (G.state === "done") { G.doneClock += raw; if (G.doneClock > 2.7 && $("end").hidden) showEnd(); }
  stepParts(dt);
  // boost flames, sparks and dust
  for (const c of CARS) {
    if (c.boost > 0 && Math.random() < dt * 40) puff(c.x - Math.cos(c.h) * 1.2, 0.5 + c.y, c.z - Math.sin(c.h) * 1.2, 1, ["#ffb02e", "#ffe27a", "#ff6a2a"], 2, 2, 0.24, 0.3, 4);
    if (Math.abs(angDiff(c.h, c.hv)) > 0.2 && c.v > 12 && c.y <= 0 && Math.random() < dt * 22) puff(c.x - Math.cos(c.h), 0.15, c.z - Math.sin(c.h), 1, ["#efe6cf", "#ffffff"], 1.5, 1, 0.2, 0.35, 4);
  }
}

/* ---------- the start: counted in in Korean ---------- */
const COUNT = [["Hanna", "1", "hanna"], ["Dool", "2", "dool"], ["Seth", "3", "seth"], ["Si-jak!", "Start", "si-jak"]];
function stepCount(raw) {
  G.cd += raw;
  const k = Math.floor((G.cd - 0.7) / 1.0);
  if (k > G.cdStep && k >= 0 && k < 4) {
    G.cdStep = k; msg(COUNT[k][0], COUNT[k][1], k === 3 ? 1100 : 800); voice(COUNT[k][2]); k === 3 ? sfx.go() : sfx.tick();
    if (k === 3) { G.state = "race"; G.t = 0; G.raceT = 0; music(true); }
  }
}
/* CHAMPIONSHIP (3.157, Dave): all the levels one after the other against the same three rivals, points for each finish, a trophy at the end.
   QUICK RACE is one level on its own. Leaving part way ends the championship; nothing about it is saved except how many you have won */
let CUP = null; const CUP_PTS = [10, 6, 3, 1];
function startCup() { CUP = { n: 0, pts: [0, 0, 0, 0], got: [0, 0, 0, 0] }; if (TR.def !== TRACKS[0]) buildWorld(TRACKS[0]); belts(); startRace(); }
function cupScore() {                    // the finishing order: those already home, then the rest as they stand on the track
  const T0 = c => c.done ? c.doneT + (c.me ? 1e-3 : 0) : 1e6 - total(c), o = CARS.slice().sort((a, b) => T0(a) - T0(b));
  o.forEach((c, k) => { CUP.got[c.k] = CUP_PTS[k]; CUP.pts[c.k] += CUP_PTS[k]; });
  CUP.table = CARS.slice().sort((a, b) => CUP.pts[b.k] - CUP.pts[a.k] || CUP.got[b.k] - CUP.got[a.k]);      // level on points: the better last race
  CUP.over = CUP.n === TRACKS.length - 1; CUP.place = CUP.table.indexOf(P) + 1;
  if (CUP.over && CUP.place === 1) { SAVE.cups = (SAVE.cups | 0) + 1; store(); }
}
function nextRace() {
  if (CUP && !CUP.over) { CUP.n++; buildWorld(TRACKS[CUP.n]); startRace(); } else if (CUP) startCup(); else startRace();
}
const TROPHY = c => '<svg viewBox="0 0 64 64"><g stroke="#12183a" stroke-width="3" stroke-linejoin="round" fill="' + c + '"><path d="M17 13H6c0 12 5 18 14 19M47 13h11c0 12-5 18-14 19" fill="none" stroke="#12183a" stroke-width="8"/><path d="M17 13H6c0 12 5 18 14 19M47 13h11c0 12-5 18-14 19" fill="none" stroke="' + c + '" stroke-width="3"/><path d="M16 6h32v14c0 12-6 19-16 19S16 32 16 20z"/><path d="M28 38h8v9h-8z"/><path d="M19 47h26v10H19z" fill="#6b4423"/></g><path d="M22 11v9c0 6 2 9 4 11" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/></svg>';
function showCup() {
  const pl = CUP.place;
  $("endHead").textContent = !CUP.over ? "Race " + (CUP.n + 1) + " of " + TRACKS.length : pl === 1 ? "You are the champion!" : "Championship over";
  if (CUP.over) $("endPlace").innerHTML = pl <= 3 ? TROPHY(["#ffd23d", "#d5dbe8", "#d9924e"][pl - 1]) : "4<sup>TH</sup>";
  $("endLines").innerHTML = '<div id="cupTab">' + CUP.table.map((c, k) => '<div' + (c.me ? ' class="me"' : "") + '><i>' + (k + 1) + '</i><u style="background:' + PAINT[c.k] + '"></u><span>' + CAR_NAME[c.k] + '</span><em>+' + CUP.got[c.k] + '</em><b>' + CUP.pts[c.k] + '</b></div>').join("") + '</div>' + (CUP.over ? "" : "Next: <b>" + TRACKS[CUP.n + 1].name + "</b>");
}
function startRace() {
  try { G.all = HOST && HOST.MT_MAKE ? HOST.MT_MAKE() : []; } catch (e) { G.all = []; }
  G.pool = shuffle(G.all); G.q = null; G.sinceQ = 1; G.boxes = 0; G.right = 0; G.asked = 0; G.ts = 1;
  G.state = "count"; G.cd = INTRO.FROM; FOLK.t = 1.4 + G.cd; msg(TR.def.name, CUP ? "Race " + (CUP.n + 1) + " of " + TRACKS.length : "Can you spot the karts?", 1150); G.cdStep = -1; G.t = 0; G.raceT = 0; G.doneClock = 0;
  grid(false); P.auto = false;
  INPUT.ptr.clear(); INPUT.l = INPUT.r = false;
  for (const id of ["menu", "end", "how", "qa"]) $(id).hidden = true;
  $("hud").hidden = false; $("hud").classList.remove("asking"); showItem(); hud(true);
  $("pop").classList.remove("on"); audio();
}
function finish() {
  G.state = "done"; G.doneClock = 0; P.auto = true; P.laneT = 0; closeQuestion();
  const place = CARS.filter(c => c.done).length;
  P.place = place; G.place = place;
  music(false); msg("Goman!", "Stop", 2200); voice("goman"); sfx.finish();
  if (place === 1) for (let k = 0; k < 5; k++) setTimeout(() => puff(P.x + (Math.random() - 0.5) * 8, 3 + Math.random() * 3, P.z + (Math.random() - 0.5) * 8, 16, ["#ffd23d", "#3de0ff", "#ff5d7a", "#8dff5a", "#ffffff"], 6, 7, 0.3, 1.4, 9), k * 260);
  if (CUP) cupScore();
  const id = bestId(TR.def), old = SAVE.best[id]; G.newBest = !old || G.raceT < old; if (G.newBest) { SAVE.best[id] = Math.round(G.raceT * 10) / 10; store(); }
}
const bestId = t => t.id + "-" + (t.v || "c");      // (best times are kept for the route as it is now)
const clock = t => Math.floor(t / 60) + ":" + (t % 60 < 10 ? "0" : "") + (t % 60).toFixed(1);
const ORD = ["", "ST", "ND", "RD", "TH"];
function showEnd() {
  $("hud").hidden = true; $("end").hidden = false;
  $("endHead").textContent = G.place === 1 ? "You won!" : G.place <= 3 ? "Well driven!" : "Race over";
  $("endPlace").innerHTML = G.place + "<sup>" + ORD[G.place] + "</sup>";
  const best = SAVE.best[bestId(TR.def)];
  $("endLines").innerHTML = "Time <b>" + clock(G.raceT) + "</b>" + (G.newBest ? " · new best!" : best ? " · best " + clock(best) : "") + "<br>" +
    (G.asked ? "Question boxes: <b>" + G.right + " of " + G.asked + "</b> right" : "No question boxes this time");
  if (CUP) showCup();
  $("end").classList.toggle("cup", !!CUP); $("end").classList.toggle("over", !!CUP && CUP.over);
  $("againBtn").textContent = !CUP ? "PLAY AGAIN" : CUP.over ? "NEW CHAMPIONSHIP" : "NEXT RACE"; $("tracksBtn").textContent = CUP ? CUP.over ? "Quick race" : "Leave championship" : "Change circuit"; $("quitBtn").hidden = !!CUP && !CUP.over;
}
function showMenu() {
  CUP = null; const pick = TRACKS.find(t => t.id === SAVE.track) || TRACKS[0]; if (TR.def !== pick) buildWorld(pick);
  G.state = "menu"; G.t = 0; W3.scene.fog.near = 260; W3.scene.fog.far = 760; W3.cam.fov = W3.fov0; W3.cam.updateProjectionMatrix(); closeQuestion(); music(false);
  for (const id of ["hud", "end", "how", "qa"]) $(id).hidden = true;
  $("menu").hidden = false; grid(true); renderMenu();
}
function leave() { music(false); try { if (HOST && HOST.MT_EXIT) HOST.MT_EXIT(); } catch (e) {} }
function no3d() { for (const id of ["hud", "end", "how", "qa", "menu"]) $(id).hidden = true; $("no3d").hidden = false; }

/* =====================================================================
   THE PICTURE: camera, cars, and the bits of the screen drawn over the top
   ===================================================================== */
// the race opens on the whole hall, circuit and all, then zooms right down to four karts the size of a computer mouse (Dave: so you see how tiny they are)
const INTRO = { FROM: -2.8, HOLD: -1.7, END: 3.35, FOV: 68 };
function introCam(cam, c, wide) {
  const q = clamp((G.cd - INTRO.HOLD) / (INTRO.END - INTRO.HOLD), 0, 1), e = q * q * (3 - 2 * q); const fg = W3.scene.fog; if (e >= 1) { fg.near = 260; fg.far = 760; if (cam.fov !== W3.fov0) { cam.fov = W3.fov0; cam.updateProjectionMatrix(); } return; }
  const p = cam.position, to = W3.la || (W3.la = new T.Vector3()), fov = wide ? W3.fov0 : lerp(INTRO.FOV, W3.fov0, e), tv = Math.tan((wide ? W3.fov0 : INTRO.FOV) * Math.PI / 360), th = tv * cam.aspect, long = 112 * BIG, short = 80 * BIG;
  cam.fov = fov; cam.updateProjectionMatrix();
  // where the driving camera is, seen from what it looks at; and the map: the long side of the hall up the screen (or across it, on a phone held sideways)
  const fx = Math.cos(G.camH), fz = Math.sin(G.camH), K = wide ? CFG.CAM.wide : CFG.CAM.tall, fwd = K.ahead, tx = c.x + fx * fwd, tz = c.z + fz * fwd, dx = p.x - tx, dy = p.y - K.up, dz = p.z - tz, d1 = Math.hypot(dx, dy, dz), el1 = Math.asin(dy / d1), az1 = Math.atan2(dz, dx);
  const d0 = Math.max((wide ? short : long) / tv, (wide ? long : short) / th) * 1.04, el0 = 1.13; let az0 = wide ? Math.PI / 2 : 0; if (Math.cos(az1 - az0) < 0) az0 += Math.PI;
  const d = d0 * Math.pow(d1 / d0, e); fg.near = 260 + d * 1.2; fg.far = 760 + d * 2;      // (no haze over the map)
  const f = clamp((d - d1) / (d0 - d1), 0, 1), el = lerp(el1, el0, Math.pow(f, 0.45)), az = az0 + angDiff(az1, az0) * (1 - Math.pow(f, 0.6)) + Math.sin(Math.PI * q) * 0.12;
  to.set(lerp(tx, 0, f), K.up, lerp(tz, 0, f)); p.set(to.x + Math.cos(az) * Math.cos(el) * d, K.up + Math.sin(el) * d, to.z + Math.sin(az) * Math.cos(el) * d); cam.lookAt(to);
}
function draw(raw) {
  for (const c of CARS) {
    c.g.position.set(c.x, c.y, c.z); c.g.rotation.y = -(c.h + c.spinA);
    c.body.rotation.x = c.steer * 0.1 * clamp(c.v / CFG.VMAX, 0, 1); c.body.rotation.z = c.y > 0 ? clamp(c.vy * 0.03, -0.25, 0.25) : 0;
    c.body.position.y = Math.abs(Math.sin(G.clock * 34 + c.k)) * 0.02 * clamp(c.v / 10, 0, 1);
    c.sh.position.y = 0.04 - c.y; const k = 1 / (1 + c.y * 0.5); c.sh.scale.set(3.3 * k, 1, 2.3 * k);
    c.flame.visible = c.boost > 0; if (c.flame.visible) c.flame.scale.set(0.7 + Math.random() * 0.7, 1, 1);
    if (c.gm.visible !== !!c.guard) { c.gm.visible = !!c.guard; c.body.geometry = c.guard ? c.geoFlat : c.geoHair; } c.hat.visible = c.hatT > 0;
  }
  const cam = W3.cam;
  if (G.state === "menu") {
    // behind the start screen: a slow look round the hall while the cars drive themselves
    const c = CARS[0], a = G.clock * 0.12 + 0.8, V = FOLK.view;
    if (V) { cam.position.set(V.from[0] + Math.sin(G.clock * 0.13) * 7, V.from[1] - 5, V.from[2] + Math.sin(G.clock * 0.17) * 16); const jt = FOLK.joke ? FOLK.jt : 0, j = clamp((jt - 3.1) / 1.4, 0, 1) * clamp((12.6 - jt) / 1.8, 0, 1), k = j * j * (3 - 2 * j);      // (a look across at the people who have stood up)
      const J = V.jokeFrom || [40, 0, 6], A = V.jokeAt || [0, 15, -30]; cam.position.x += J[0] * k; cam.position.y += J[1] * k; cam.position.z += J[2] * k; cam.lookAt(V.at[0] + A[0] * k, V.at[1] - 12 + A[1] * k, V.at[2] + A[2] * k); W3.banner.visible = true; } else {
    cam.position.set(c.x + Math.cos(a) * 40, 30, c.z + Math.sin(a) * 40); cam.lookAt(c.x, -5, c.z); W3.banner.visible = true; }
  } else {
    // low and from behind (3.149, Dave: as in the old arcade racers round a house): you look across the floor at the hall and the people in it
    const c = P;
    G.camH += angDiff(c.h, G.camH) * Math.min(1, raw * 3.4);
    const wide = cam.aspect > 1, fx = Math.cos(G.camH), fz = Math.sin(G.camH), K = wide ? CFG.CAM.wide : CFG.CAM.tall, hop = c.fly ? c.y : 0;
    cam.position.set(c.x - fx * K.back, K.h + hop * 0.32, c.z - fz * K.back);      // (in the air the camera stays low, so that the kart sails up the screen and its shadow stays on the floor)
    cam.lookAt(c.x + fx * K.ahead, K.up + hop * 0.5, c.z + fz * K.ahead);
    if (G.state === "count") introCam(cam, c, wide);
    // the banner would hide the track as you drive up to it, so it steps aside
    const toLine = ahead(c.i, 0) * STEP; W3.banner.visible = G.state === "count" ? G.cd < 2.5 : toLine > 30 || toLine < -17;
  }
  // a rival so close to the camera that it would fill the screen fades out (it is still there, and you can still be bumped)
  for (const o of CARS) if (!o.me) { const a = G.state === "menu" ? 1 : clamp((Math.hypot(o.x - cam.position.x, o.y + 1 - cam.position.y, o.z - cam.position.z) - 7) / 4, 0, 1); if (a !== o.alpha) { o.alpha = a; for (const m of [o.body, o.belt, o.tag, o.collar, o.gm]) { m.material.transparent = a < 1; m.material.opacity = a; } o.body.visible = a > 0.02; o.sh.visible = a > 0.4; } }
  // the soft shadow under a box or a piece of gear cannot be seen from far off at this low angle, so it is not drawn there
  { const cx = cam.position.x, cz = cam.position.z, R2 = 120 * 120, nearBy = (x, z) => (x - cx) * (x - cx) + (z - cz) * (z - cz) < R2;
    for (const R of BOXROWS) for (const b of R.boxes) b.sh.visible = b.t <= 0 && nearBy(b.x, b.z); for (const o of GEAR) o.sh.visible = !o.gone && nearBy(o.x, o.z); }
  // a giant the camera would pass through steps out of the picture
  if (FUN.crowd) { const m = FUN.crowd.w; m.g.visible = Math.hypot(m.g.position.x - cam.position.x, m.g.position.z - cam.position.z) > 6.5 * BIG; }
  for (const B of FUN.breakers) B.pair.visible = Math.hypot(B.x - cam.position.x, B.z - cam.position.z) > 11 * BIG;
  const mk = clamp(Math.hypot(cam.position.x - P.x, cam.position.y - P.y, cam.position.z - P.z) / 27, 1, 9); W3.ms = W3.ms || W3.me.scale.clone(); W3.me.scale.copy(W3.ms).multiplyScalar(mk);      // (big enough to find yourself on the map)
  const meA = G.state === "count" ? 1 : G.state === "race" ? clamp(4.5 - G.raceT, 0, 1) : 0; W3.me.visible = meA > 0; W3.me.material.opacity = meA; W3.me.position.set(P.x, P.y + 1.9 + 1.45 * mk + Math.sin(G.clock * 6) * 0.13, P.z);
  if (FUN.swing) FUN.swing.piv.visible = Math.hypot(FUN.swing.p.x - cam.position.x, FUN.swing.p.z - cam.position.z) > 9 * BIG;
  if (FUN.chop) FUN.chop.at.visible = Math.hypot(FUN.chop.p.x - cam.position.x, FUN.chop.p.z - cam.position.z) > 9 * BIG;
  drawFolk(cam, G.q ? raw * CFG.Q_SLOW : raw);
  W3.r.render(W3.scene, cam);
}

let msgTimer = 0, popTimer = 0;
function msg(text, small, ms) { const m = $("msg"); m.innerHTML = ""; m.append(text); if (small) { const s = document.createElement("small"); s.textContent = small; m.append(s); } m.classList.add("on"); clearTimeout(msgTimer); msgTimer = setTimeout(() => m.classList.remove("on"), ms || 1000); }
function pop(text, bad) { const p = $("pop"); p.textContent = text; p.className = "out on" + (bad ? " bad" : ""); clearTimeout(popTimer); popTimer = setTimeout(() => p.classList.remove("on"), 1100); }
const ICON = {
  boost: '<svg viewBox="0 0 64 64"><g fill="#e23b2e" stroke="#12183a" stroke-width="3" stroke-linejoin="round"><path d="M32 6 52 30H40l-8-9-8 9H12z"/><path d="M32 28 52 52H40l-8-9-8 9H12z"/></g></svg>',
  foot: '<svg viewBox="0 0 64 64"><g stroke="#12183a" stroke-width="3" stroke-linejoin="round"><path d="M14 10h17v24l17 6c6 2 9 6 9 11v3H12c-3 0-5-2-5-5V17c0-4 3-7 7-7z" fill="#e23b2e"/><path d="M8 38h26v-8l-3-4H8z" fill="#22232b"/><path d="M12 10h20v9H12z" fill="#22232b"/></g></svg>',
  shield: '<svg viewBox="0 0 64 64"><g stroke="#12183a" stroke-width="3" stroke-linejoin="round"><rect x="6" y="14" width="52" height="36" rx="9" fill="#e23b2e"/><rect x="6" y="14" width="12" height="36" rx="5" fill="#22232b"/><rect x="46" y="14" width="12" height="36" rx="5" fill="#22232b"/><path d="M24 26h16M24 38h16" fill="none" stroke-linecap="round"/></g></svg>',
  guard: '<svg viewBox="0 0 64 64"><g stroke="#12183a" stroke-width="3" stroke-linejoin="round"><path d="M10 54V30C10 16 20 7 32 7s22 9 22 23v24H40v-9H24v9z" fill="#e23b2e"/><path d="M22 28h20v13H22z" fill="#3a1114"/><circle cx="22" cy="17" r="2" fill="#3a1114"/><circle cx="32" cy="14" r="2" fill="#3a1114"/><circle cx="42" cy="17" r="2" fill="#3a1114"/></g></svg>',
};
function showItem() { const b = $("itemBtn"), it = P.item; b.innerHTML = it ? ICON[it] : ""; b.classList.toggle("empty", !it); if (it) { b.classList.remove("got"); void b.offsetWidth; b.classList.add("got"); } }
const HUDC = { lap: -1, place: -1, guard: null, l: null, r: null };
function hud(force) {
  if ($("hud").hidden) return;
  const lap = clamp(P.lap, 1, CFG.LAPS);
  if (force || lap !== HUDC.lap) { HUDC.lap = lap; $("lapNo").textContent = lap + "/" + CFG.LAPS; }
  if (force || P.place !== HUDC.place) { HUDC.place = P.place; $("placeNo").textContent = P.place; $("placeSuf").textContent = ORD[P.place]; }
  const gd = !!P.guard; if (gd !== HUDC.guard) { HUDC.guard = gd; $("shield").hidden = !gd; }
  if (INPUT.l !== HUDC.l) { HUDC.l = INPUT.l; $("btnL").classList.toggle("on", INPUT.l); }
  if (INPUT.r !== HUDC.r) { HUDC.r = INPUT.r; $("btnR").classList.toggle("on", INPUT.r); }
  if (G.frame % 2 === 0) drawMap($("map"), true);
}
// the little map: the circuit, the start line and a dot for each car
function drawMap(cv, cars) {
  const c = cv.getContext("2d"), w = cv.width, h = cv.height, b = TR.box, k = Math.min(w, h) * 0.78 / b.span, X = x => w / 2 + (x - b.cx) * k, Z = z => h / 2 + (z - b.cz) * k;
  c.clearRect(0, 0, w, h); c.lineJoin = c.lineCap = "round";
  c.beginPath(); for (let i = 0; i < TR.N; i += 6) c.lineTo(X(TR.X[i]), Z(TR.Z[i])); c.closePath();
  c.strokeStyle = "#0b1226"; c.lineWidth = w * 0.085; c.stroke(); c.strokeStyle = "#ffffff"; c.lineWidth = w * 0.045; c.stroke();
  c.fillStyle = "#ffd23d"; c.fillRect(X(TR.X[0]) - w * 0.035, Z(TR.Z[0]) - w * 0.035, w * 0.07, w * 0.07);
  if (!cars) return;
  for (let j = 3; j >= 0; j--) { const car = CARS[j]; c.beginPath(); c.arc(X(car.x), Z(car.z), w * (j ? 0.045 : 0.06), 0, TAU); c.fillStyle = PAINT[j]; c.fill(); c.lineWidth = w * 0.014; c.strokeStyle = j ? "#0b1226" : "#ffffff"; c.stroke(); }
}
function renderMenu() {
  const row = $("trackRow"); row.innerHTML = "";
  for (const t of TRACKS) {
    const b = document.createElement("button"); b.className = "trk" + (t.id === TR.def.id ? " on" : "");
    const cv = document.createElement("canvas"); cv.width = 128; cv.height = 96; const keep = TR; TR = t === keep.def ? keep : Object.assign(makeTrack(t), {}); if (!TR.box) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < TR.N; i += 4) { x0 = Math.min(x0, TR.X[i]); x1 = Math.max(x1, TR.X[i]); z0 = Math.min(z0, TR.Z[i]); z1 = Math.max(z1, TR.Z[i]); } TR.box = { cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, span: Math.max(x1 - x0, (z1 - z0) * 4 / 3) }; } drawMap(cv, false); TR = keep;
    const n = document.createElement("b"); n.textContent = t.name; const s = document.createElement("small"); s.textContent = SAVE.best[bestId(t)] ? "Best " + clock(SAVE.best[bestId(t)]) : "";
    b.append(cv, n, s); b.onclick = () => { if (t.id === TR.def.id) return; SAVE.track = t.id; store(); buildWorld(t); grid(true); renderMenu(); sfx.tick(); };
    row.append(b);
  }
  $("cupNote").textContent = SAVE.cups ? "Won " + (SAVE.cups === 1 ? "once" : SAVE.cups === 2 ? "twice" : SAVE.cups + " times") : "All " + TRACKS.length + " circuits";
  $("sndBtn").textContent = SAVE.snd ? "Sound on" : "Sound off"; $("sndBtn").classList.toggle("off", !SAVE.snd);
  $("musBtn").textContent = SAVE.music ? "Music on" : "Music off"; $("musBtn").classList.toggle("off", !SAVE.music);
}

/* =====================================================================
   SOUND: little made-up effects, the app's recorded Korean words for the count-in, (the tune is in m.js)
   ===================================================================== */
let actx = null;
function audio() { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === "suspended") actx.resume(); } catch (e) {} return actx; }
function tone(f, dur, type, vol, to, delay) {
  if (!SAVE.snd || !audio()) return;
  try { const t = actx.currentTime + (delay || 0), o = actx.createOscillator(), g = actx.createGain(); o.type = type || "square"; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(vol || 0.06, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + dur + 0.02); } catch (e) {}
}
function hiss(dur, vol, freq) {
  if (!SAVE.snd || !audio()) return;
  try { const n = Math.floor(actx.sampleRate * dur), buf = actx.createBuffer(1, n, actx.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain(); s.buffer = buf; f.type = "bandpass"; f.frequency.value = freq || 1200; g.gain.value = vol || 0.08; s.connect(f); f.connect(g); g.connect(actx.destination); s.start(); } catch (e) {}
}
const sfx = {
  tick: () => tone(520, 0.09, "square", 0.05), go: () => { tone(784, 0.3, "square", 0.07); tone(1175, 0.35, "square", 0.05, 0, 0.08); },
  box: () => { tone(660, 0.07, "square", 0.05); tone(990, 0.1, "square", 0.05, 0, 0.06); }, item: () => { tone(880, 0.08, "triangle", 0.09); tone(1320, 0.14, "triangle", 0.09, 0, 0.08); },
  boost: () => { hiss(0.5, 0.1, 900); tone(220, 0.45, "sawtooth", 0.05, 660); }, shoot: () => tone(700, 0.2, "square", 0.06, 180), drop: () => tone(300, 0.12, "triangle", 0.09, 150),
  spin: () => { tone(500, 0.6, "sawtooth", 0.06, 120); hiss(0.4, 0.07, 2400); }, bump: () => { tone(130, 0.14, "square", 0.09, 70); hiss(0.12, 0.08, 500); }, scrape: () => hiss(0.16, 0.05, 700),
  thud: () => { tone(180, 0.1, "triangle", 0.12, 90); hiss(0.07, 0.05, 900); },
  jump: () => tone(300, 0.25, "triangle", 0.09, 760), land: () => tone(110, 0.1, "triangle", 0.1, 60), lap: () => { tone(660, 0.1, "square", 0.06); tone(880, 0.16, "square", 0.06, 0, 0.1); },
  right: () => { tone(660, 0.1, "triangle", 0.11); tone(880, 0.1, "triangle", 0.11, 0, 0.09); tone(1320, 0.22, "triangle", 0.11, 0, 0.18); }, wrong: () => tone(196, 0.4, "sawtooth", 0.07, 110),
  finish: () => [523, 659, 784, 1047].forEach((f, k) => tone(f, 0.22, "square", 0.07, 0, k * 0.12)),
};
const VO = {};
function voice(name, vol) { if (!SAVE.snd) return; try { const a = VO[name] || (VO[name] = new Audio("mp3/" + name + ".mp3")); a.currentTime = 0; a.volume = vol || 1; const p = a.play(); if (p && p.catch) p.catch(() => {}); } catch (e) {} }
/* =====================================================================
   CONTROLS AND BUTTONS
   ===================================================================== */
function steerFromPointers() { let l = false, r = false; for (const s of INPUT.ptr.values()) { if (s < 0) l = true; else r = true; } INPUT.l = l || KEYS.l; INPUT.r = r || KEYS.r; }
const KEYS = { l: false, r: false };
addEventListener("pointerdown", e => {
  if (G.state !== "race" && G.state !== "count") return;
  if (G.q || (e.target.closest && e.target.closest("button:not(.steer)"))) return;
  INPUT.ptr.set(e.pointerId, e.clientX < innerWidth / 2 ? -1 : 1); steerFromPointers(); e.preventDefault();
}, { passive: false });
for (const ev of ["pointerup", "pointercancel"]) addEventListener(ev, e => { INPUT.ptr.delete(e.pointerId); steerFromPointers(); });
addEventListener("blur", () => { INPUT.ptr.clear(); KEYS.l = KEYS.r = false; steerFromPointers(); });
addEventListener("keydown", e => {
  const k = e.key.toLowerCase(); if (e.repeat && G.q) return;
  if (k === "arrowleft" || k === "a") { KEYS.l = true; if (G.q) answer(0); } else if (k === "arrowright" || k === "d") { KEYS.r = true; if (G.q) answer(1); }
  else if (k === " " || k === "arrowup" || k === "enter") { if (G.state === "race" && !G.q) useItem(P); e.preventDefault(); }
  steerFromPointers();
});
addEventListener("keyup", e => { const k = e.key.toLowerCase(); if (k === "arrowleft" || k === "a") KEYS.l = false; else if (k === "arrowright" || k === "d") KEYS.r = false; steerFromPointers(); });
addEventListener("contextmenu", e => e.preventDefault());
$("itemBtn").addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); if (G.state === "race" && !G.q) useItem(P); });
$("ans0").onclick = () => answer(0); $("ans1").onclick = () => answer(1);
$("startBtn").onclick = () => { audio(); CUP = null; startRace(); };
$("cupBtn").onclick = () => { audio(); startCup(); };
$("againBtn").onclick = () => { audio(); nextRace(); };
$("tracksBtn").onclick = showMenu; $("exitBtn").onclick = showMenu;
$("backBtn").onclick = leave; $("quitBtn").onclick = leave; $("no3dBtn").onclick = leave;
$("howBtn").onclick = () => { $("how").hidden = false; }; $("howOk").onclick = () => { $("how").hidden = true; };
$("sndBtn").onclick = () => { SAVE.snd = !SAVE.snd; store(); renderMenu(); sfx.tick(); };
$("musBtn").onclick = () => { SAVE.music = !SAVE.music; store(); renderMenu(); if (SAVE.music) dashMake(() => {}); };
addEventListener("resize", size);
document.addEventListener("visibilitychange", () => { G.paused = document.hidden; try { if (actx) document.hidden ? actx.suspend() : actx.resume(); } catch (e) {} });

// a tap during the map hurries it along
addEventListener("pointerdown", () => { if (G.state === "count" && G.cd > INTRO.FROM + 0.3 && G.cd < INTRO.HOLD) { FOLK.t += INTRO.HOLD - G.cd; G.cd = INTRO.HOLD; } });
/* ---------- go ---------- */
let lastT = 0; const PACE = { t: 0, n: 0, bad: 0 };
function frame(now) {
  requestAnimationFrame(frame);
  const raw = Math.min(0.05, (now - lastT) / 1000 || 0); lastT = now;
  if (!W3.ok || G.paused) return;
  update(raw); draw(raw); hud(false);
  // a slow phone gets a slightly less sharp picture, a little at a time, so the race stays smooth (two slow spells running, not one hiccup)
  if (G.state !== "race") { PACE.t = PACE.n = 0; return; }
  PACE.t += raw; if (++PACE.n >= 45) { PACE.bad = PACE.t / PACE.n > 0.0195 ? PACE.bad + 1 : 0; if (PACE.bad >= 2 && W3.pr > 1) { W3.pr = Math.max(1, W3.pr - 0.25); size(); PACE.bad = 0; } PACE.t = 0; PACE.n = 0; }
}
W3.pr = Math.min(window.devicePixelRatio || 1, 2);
if (init3d()) {
  P = CARS[0];
  buildWorld(TRACKS.find(t => t.id === SAVE.track) || TRACKS[0]);
  showMenu();
  if (SAVE.music) setTimeout(() => dashMake(() => {}), 500);      // get the tune ready behind the start screen
  requestAnimationFrame(frame);
} else no3d();
