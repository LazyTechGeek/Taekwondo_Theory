/* =====================================================================
   THE PEOPLE in the middle of the track (3.142, Dave's idea): a class doing line work in the Training Hall, a sparring match in
   Sparring Squiggle. Each person is a jointed figure: say where the hips, hands and feet are and the knees and elbows work themselves
   out. Everybody shares the same few body-part meshes (drawn many at a time), and only people in view are worked out at all.
   In a person's own terms they face +x, their left is -z, and a grown-up is about 17 tall.
   ===================================================================== */
const FOLK = { all: [], m: null, t: 0, n: 0, was: 0, view: null };
const LIMB = { UA: 2.7, FA: 2.55, TH: 4.05, SH: 3.95 }, FAR = { ua: [0.62, 2.75], fa: [0.62, 2.6], th: [1.0, 4.1], sh: [0.86, 3.7] };      // (FAR = how thick and how long the plain far-away piece is for each)
const SKINS = ["#f0c39a", "#e8b48a", "#c98d62", "#8d5a3a", "#f3cba8"], HAIRS = ["#2a1b12", "#5a371c", "#1a1714", "#b98a4a", "#7a3f1e"];
const FBELT = { white: "#f4f4f0", yellow: "#ffd21f", green: "#18a04a", blue: "#1f5fe0", red: "#e02626", black: "#1a1a20" };

function folkMeshes() {
  if (FOLK.m) return FOLK.m;
  const W = "#ffffff", F = "#dedbd0", lathe = (tb, seg, sz) => skin(tb.map(([y, r]) => Array.from({ length: seg }, (_, k) => { const a = k / seg * TAU; return [Math.cos(a) * r, y, Math.sin(a) * r * (sz || 1)]; })));
  const body = (tb, seg) => skin(tb.map(([y, rx, rz, ox]) => Array.from({ length: seg }, (_, k) => { const a = k / seg * TAU; return [(ox || 0) + spow(Math.cos(a), 0.85) * rx, y, spow(Math.sin(a), 0.85) * rz]; })));
  const G = {
    torso: [{ g: body([[-1.75, 1.12, 1.5], [-0.7, 1.05, 1.42], [0.2, 0.92, 1.28], [1.8, 1.08, 1.48], [3.4, 1.16, 1.68], [4.5, 0.98, 1.72], [5.05, 0.7, 1.15], [5.3, 0.45, 0.55]], 14), c: W },
      ...[-1, 1].map(z => ({ g: t3Box(0.07, 3.6, 0.3), c: F, m: M4(1.12, 3.05, z * 0.5, z * 0.3, 0, 0.03) })), { g: t3Box(0.07, 1.7, 0.09), c: F, m: M4(1.12, -0.85, 0.35) }],
    collar: [-1, 1].map(z => ({ g: t3Box(0.09, 3.7, 0.34), c: W, m: M4(1.13, 3.05, z * 0.5, z * 0.3, 0, 0.03) })).concat({ g: new T.TorusGeometry(0.55, 0.13, 5, 12).rotateX(Math.PI / 2), c: W, m: M4(-0.02, 5.1, 0, 0, 0, -0.15) }),
    // an official's shirt and tie, showing between the lapels of the blazer
    shirt: [{ g: exL(t3Poly([[-0.62, 5.0], [0.62, 5.0], [0, 1.9]]), 0.06), c: "#f7f6f1", m: M4(1.13, 0.12, 0, 0, Math.PI / 2, 0) }, { g: t3Box(0.09, 2.5, 0.3), c: "#151b3a", m: M4(1.2, 3.75, 0) }, { g: t3Box(0.06, 0.55, 0.5), c: "#d9b24a", m: M4(1.14, 3.6, -0.95) }, ...[0.4, 1.3].map(y => ({ g: ball(0.11, 6, 5), c: "#e3bb4e", m: M4(1.14, y, 0.25) }))],
    belt: [{ g: body([[-0.02, 1.02, 1.38], [0.24, 1.04, 1.4], [0.5, 1.02, 1.4]], 14), c: W }, { g: t3Box(0.3, 0.55, 0.6), c: F, m: M4(1.12, 0.22, 0) }, { g: t3Box(0.12, 1.7, 0.34), c: W, m: M4(1.22, -0.75, 0.35, -0.22) }, { g: t3Box(0.12, 1.5, 0.34), c: W, m: M4(1.22, -0.65, -0.35, 0.26) }],
    // the head turns about the neck: the middle of the face is 1.75 up
    head: [{ g: cyl(0.48, 0.42, 1.0, 8), c: W, m: M4(0, 0.3, 0) }, { g: ball(1.24, 14, 11), c: W, m: M4(0.08, 1.8, 0, 0, 0, 0, 0.98, 1.1, 0.95) }, { g: ball(0.16, 6, 5), c: "#f2dfd2", m: M4(1.3, 1.68, 0) }, { g: t3Box(0.06, 0.09, 0.5), c: "#9a5548", m: M4(1.17, 1.15, 0) },
      ...[-1, 1].flatMap(z => [{ g: ball(0.17, 7, 6), c: "#2b1c14", m: M4(1.2, 1.95, z * 0.44, 0, 0, 0, 0.5, 1.15, 0.8) }, { g: t3Box(0.08, 0.1, 0.42), c: "#5a3a28", m: M4(1.17, 2.32, z * 0.46, z * 0.12) }, { g: ball(0.26, 7, 5), c: "#f3e2d6", m: M4(0.02, 1.75, z * 1.18, 0, 0, 0, 0.8, 1.2, 0.5) }])],
    hairA: [{ g: ball(1.34, 13, 9), c: W, c2: "#b9b9b9", m: M4(-0.17, 2.18, 0, 0, 0, 0.18, 1, 0.98, 0.99) }, ...[[0.75, 3.15, 0.35, -1.0], [0.6, 3.2, -0.4, -0.9], [-0.2, 3.45, 0, -0.2], [0.95, 2.95, -0.05, -1.2]].map(([x, y, z, r]) => ({ g: new T.ConeGeometry(0.42, 0.9, 6), c: "#e6e6e6", m: M4(x, y, z, 0, 0, r) }))],
    hairB: [{ g: ball(1.36, 13, 9), c: W, c2: "#b9b9b9", m: M4(-0.15, 2.13, 0, 0, 0, 0.2, 1, 1, 1) }, { g: ball(0.42, 8, 6), c: W, m: M4(-1.5, 2.6, 0) }, { g: limbL([-1.55, 2.55, 0], [-2.05, 0.9, 0], 0.34), c: "#dedede" }],
    // arms and legs run up the y axis from the joint nearer the body
    ua: [{ g: lathe([[-0.45, 0.3], [-0.1, 0.62], [1.2, 0.62], [2.6, 0.55], [3.05, 0.3]], 7), c: W }],
    fa: [{ g: lathe([[-0.4, 0.25], [0, 0.54], [1.3, 0.6], [2.02, 0.68], [2.0, 0.4]], 7), c: W }],
    hand: [{ g: cyl(0.27, 0.27, 1.0, 7), c: W, m: M4(0, -0.6, 0) }, { g: t3Blob(0.5, 1), c: W, m: M4(0, 0.1, 0, 0, 0, 0, 0.95, 1.05, 1.05) }],
    th: [{ g: lathe([[-0.6, 0.45], [-0.1, 1.0], [1.4, 0.98], [3.7, 0.8], [4.5, 0.42]], 8), c: W }],
    sh: [{ g: lathe([[-0.5, 0.4], [0, 0.78], [1.6, 0.82], [3.3, 0.92], [3.28, 0.5]], 8), c: W }],
    // the same people a long way off (3.149: from low down you see right across the hall, so far more of them at once): plain shapes nobody can tell apart at that size
    torsoL: [{ g: body([[-1.75, 1.12, 1.5], [0.2, 0.92, 1.28], [3.4, 1.16, 1.68], [4.5, 0.98, 1.72], [5.3, 0.45, 0.55]], 8), c: W }],
    headL: [{ g: cyl(0.48, 0.42, 1.0, 5), c: W, m: M4(0, 0.3, 0) }, { g: ball(1.24, 9, 7), c: W, m: M4(0.08, 1.8, 0, 0, 0, 0, 0.98, 1.1, 0.95) }, ...[-1, 1].map(z => ({ g: t3Box(0.1, 0.36, 0.26), c: "#2b1c14", m: M4(1.2, 1.95, z * 0.44) }))],
    hairAL: [{ g: ball(1.34, 9, 6), c: W, c2: "#b9b9b9", m: M4(-0.17, 2.18, 0, 0, 0, 0.18, 1, 0.98, 0.99) }, ...[[0.7, 3.15, 0.2, -1.0], [-0.2, 3.45, 0, -0.2]].map(([x, y, z, r]) => ({ g: new T.ConeGeometry(0.5, 0.9, 5), c: "#e6e6e6", m: M4(x, y, z, 0, 0, r) }))],
    hairBL: [{ g: ball(1.36, 9, 6), c: W, c2: "#b9b9b9", m: M4(-0.15, 2.13, 0, 0, 0, 0.2, 1, 1, 1) }, { g: t3Box(0.6, 2.0, 0.6), c: "#dedede", m: M4(-1.75, 1.75, 0, 0, 0, -0.28) }],
    beltL: [{ g: body([[-0.02, 1.03, 1.4], [0.5, 1.03, 1.42]], 8), c: W }],
    limbL: [{ g: lathe([[-0.12, 0.45], [0.02, 1], [0.85, 0.95], [1.06, 0.6]], 5), c: W }],      // one plain piece for every arm and leg, stretched to fit
    foot: [{ g: cyl(0.36, 0.33, 1.0, 7), c: W, m: M4(0, 0.25, 0) }, { g: body([[-0.72, 1.2, 0.5, 0.65], [-0.5, 1.28, 0.56, 0.65], [-0.22, 1.05, 0.5, 0.5], [0.1, 0.55, 0.4, 0.05]], 10), c: W }],
    flag: [{ g: cyl(0.09, 0.09, 3.6, 5), c: "#e9e2cf", m: M4(0, 1.6, 0) }], cloth: [{ g: t3Box(0.08, 1.7, 2.3), c: W, m: M4(0, 2.5, 1.2) }],
  };
  const CAP = { ua: 72, fa: 72, hand: 72, th: 72, sh: 72, foot: 72, flag: 12, cloth: 12, limbL: 288 }, MOST = 36;
  FOLK.white = new T.Color("#fff"); FOLK.m = {}; for (const k in G) { const m = FOLK.m[k] = new T.InstancedMesh(t3Merge(G[k]), W3.mLit, CAP[k] || MOST); m.frustumCulled = false; m.userData.keep = true; m.setColorAt(0, new T.Color("#fff")); m.count = 0; W3.scene.add(m); }
  const s = FOLK.m.shad = new T.InstancedMesh(W3.geoBlob, W3.mShadow, MOST); s.frustumCulled = false; s.count = 0; W3.scene.add(s);
  return FOLK.m;
}

/* ---------- poses: y = height of the hips, tw = shoulders turned (+ = to the right), ln = leaning forward, L R = hands, l r = ankles ---------- */
const GU = { L: [2.9, 12.0, -0.9], R: [1.7, 11.4, 0.9] };      // a guard
const POSE = {
  ready: { y: 9.1, L: [1.75, 8.6, -0.6], R: [1.75, 8.6, 0.6], l: [0, 0.75, -1.45], r: [0, 0.75, 1.45] },
  // walking stance, left foot in front (the right-foot ones are made by swapping sides)
  punch: { y: 7.75, tw: 0.32, L: [5.4, 12.0, -0.15], R: [-0.4, 9.0, 1.75], l: [3.3, 0.75, -1.4], r: [-3.3, 0.75, 1.4] },
  low: { y: 7.75, tw: 0.5, L: [3.5, 8.0, -1.5], R: [-0.4, 9.0, 1.75], l: [3.3, 0.75, -1.4], r: [-3.3, 0.75, 1.4] },
  rise: { y: 7.75, tw: 0.4, L: [2.3, 15.0, 0.5], R: [-0.4, 9.0, 1.75], l: [3.3, 0.75, -1.4], r: [-3.3, 0.75, 1.4] },
  guard: { y: 8.3, tw: 0.45, ...GU, l: [1.9, 0.75, -0.9], r: [-1.9, 0.75, 1.1] },
  knee: { y: 9.0, tw: 0.1, ...GU, l: [0.2, 0.75, -0.8], r: [2.3, 6.6, 0.8], toe: 0.7 },
  front: { y: 9.0, tw: -0.1, ln: -0.22, ...GU, l: [0, 0.75, -0.8], r: [7.3, 10.2, 0.4], toe: 1.3 },
  // sparring (the kicks with the back leg)
  cham: { y: 8.5, tw: -0.5, ln: -0.15, ...GU, l: [0.3, 0.75, -0.5], r: [1.6, 8.6, 1.8], toe: 0.6 },
  turn: { y: 8.5, tw: -0.9, ln: -0.42, L: [1.6, 11.6, -1.5], R: [-0.6, 10.2, 1.9], l: [0.3, 0.75, -0.3], r: [6.6, 12.4, -0.2], toe: 1.35 },
  side: { y: 8.5, tw: -1.3, ln: -0.4, L: [0.6, 11.8, -1.4], R: [1.6, 10.6, 1.4], l: [0.2, 0.75, -0.3], r: [7.4, 9.6, 0.1], toe: 0.2 },
  rev: { y: 7.9, tw: -0.5, ln: 0.12, L: [0.6, 10.4, -1.7], R: [5.6, 11.7, -0.2], l: [3.1, 0.75, -1.2], r: [-3.1, 0.75, 1.3] },
  block: { y: 8.0, tw: 0.7, ln: -0.18, L: [2.6, 13.2, -0.7], R: [1.4, 10.4, 1.0], l: [1.6, 0.75, -0.9], r: [-2.6, 0.75, 1.2] },
  hit: { y: 7.9, tw: 0.2, ln: -0.35, L: [1.8, 10.6, -1.7], R: [1.4, 10.0, 1.7], l: [1.2, 0.75, -1.2], r: [-2.8, 0.75, 1.4] },
  bow: { y: 9.0, ln: 0.62, L: [1.6, 8.0, -1.7], R: [1.6, 8.0, 1.7], l: [0, 0.75, -0.6], r: [0, 0.75, 0.6] },
  ease: { y: 9.1, L: [-1.5, 8.7, -0.45], R: [-1.5, 8.7, 0.45], l: [0, 0.75, -1.35], r: [0, 0.75, 1.35] },      // hands behind the back
  count: { y: 9.1, L: [-1.5, 8.7, -0.45], R: [3.6, 14.2, 1.6], l: [0, 0.75, -1.35], r: [0, 0.75, 1.35] },
  chair: { y: 5.1, L: [2.9, 6.6, -1.1], R: [2.9, 6.6, 1.1], l: [3.7, 0.75, -1.2], r: [3.7, 0.75, 1.2] },
  chairL: { y: 5.1, L: [1.6, 13.4, -2.2], R: [2.9, 6.6, 1.1], l: [3.7, 0.75, -1.2], r: [3.7, 0.75, 1.2] },
  chairR: { y: 5.1, L: [2.9, 6.6, -1.1], R: [1.6, 13.4, 2.2], l: [3.7, 0.75, -1.2], r: [3.7, 0.75, 1.2] },
  floor: { y: 1.5, ln: 0.08, L: [2.5, 2.9, -2.1], R: [2.5, 2.9, 2.1], l: [2.5, 0.7, 0.9], r: [2.0, 0.7, -0.9], out: 1 },
  clap: { y: 1.5, ln: 0.02, L: [2.9, 5.4, -0.3], R: [2.9, 5.4, 0.3], l: [2.5, 0.7, 0.9], r: [2.0, 0.7, -0.9], out: 1 },
  // on one of the long benches (higher than a chair), watching
  sit: { y: 6.9, ln: -0.05, L: [2.7, 8.5, -1.0], R: [2.7, 8.5, 1.0], l: [4.7, 0.75, -1.15], r: [4.7, 0.75, 1.15] },
  sitWave: { y: 6.9, ln: -0.02, L: [2.7, 8.5, -1.0], R: [1.8, 16.0, 3.0], l: [4.7, 0.75, -1.15], r: [4.7, 0.75, 1.15] },
  sitWave2: { y: 6.9, ln: -0.02, L: [2.7, 8.5, -1.0], R: [1.8, 16.2, 1.5], l: [4.7, 0.75, -1.15], r: [4.7, 0.75, 1.15] },
  sitClap: { y: 6.9, ln: 0.06, L: [3.4, 10.6, -0.3], R: [3.4, 10.6, 0.3], l: [4.7, 0.75, -1.15], r: [4.7, 0.75, 1.15] },
  sitArms: { y: 6.9, ln: -0.1, L: [1.9, 10.4, 0.7], R: [1.9, 10.0, -0.7], l: [4.2, 0.75, -0.5], r: [5.2, 0.75, 0.6] },      // arms folded, ankles crossed
  // getting up off the floor for a better look, and the official who has seen it
  squat: { y: 4.3, ln: 0.42, L: [2.8, 3.4, -1.5], R: [2.8, 3.4, 1.5], l: [0.5, 0.75, -1.25], r: [0.3, 0.75, 1.25] },
  peer: { y: 9.0, ln: 0.12, tw: 0.15, L: [1.4, 8.2, -1.5], R: [2.3, 14.6, 0.9], l: [0, 0.75, -1.2], r: [0, 0.75, 1.2] },
  cheer: { y: 9.1, L: [1.2, 16.6, -2.2], R: [1.2, 16.6, 2.2], l: [0, 0.75, -1.3], r: [0, 0.75, 1.3] },
  // both hands out in front, patting the air: down you go
  tell: { y: 9.1, ln: 0.06, L: [4.3, 12.4, -1.5], R: [4.3, 12.4, 1.5], l: [0, 0.75, -1.3], r: [0, 0.75, 1.3] },
  tell2: { y: 9.05, ln: 0.12, L: [4.2, 9.3, -1.6], R: [4.2, 9.3, 1.6], l: [0, 0.75, -1.3], r: [0, 0.75, 1.3] },
  pointL: { y: 9.1, L: [1.2, 14.6, -6.2], R: [-0.2, 8.3, 1.9], l: [0, 0.75, -1.3], r: [0, 0.75, 1.3] },
};
const swap = p => { const f = q => [q[0], q[1], -q[2]]; return { ...p, tw: -(p.tw || 0), L: f(p.R), R: f(p.L), l: f(p.r), r: f(p.l), lead: 1 }; };
for (const k of ["punch", "low", "rise", "knee", "front", "pointL", "count"]) POSE[k + "2"] = swap(POSE[k]);
// a routine: [when it starts, how long the move takes, pose, how far forward from where you began, which way you face (half turns)]
const line = (rows, end) => ({ end, k: rows.map(([t, d, p, x, w]) => ({ t, d, p: POSE[p], x: x || 0, w: (w || 0) * Math.PI })) });
const DRILL = (() => {
  // line work: four punches forwards, turn, four blocks back, turn, front kicks on the spot, back to ready
  const r = [[0, 0.3, "ready", 0, 0]]; let t = 2.2, x = 3.3; const C = 1.0, M = 0.4;      // a punch each second, so that they punch on Hanna, Dool, Seth and Si-jak while you are counted in (FOLK.t is set in start)
 
  for (let k = 0; k < 4; k++) { r.push([t, M, k % 2 ? "punch2" : "punch", x, 0]); x += 6.6; t += C; } x -= 6.6; t += 0.5;
  r.push([t, 0.55, "low", x, 1]); t += C + 0.1; for (let k = 0; k < 3; k++) { x -= 6.6; r.push([t, M, k % 2 ? "rise" : "rise2", x, 1]); t += C; } t += 0.5;
  r.push([t, 0.55, "low", x, 2]); t += C; r.push([t, 0.45, "guard", 1.5, 2]); t += 1;
  for (let k = 0; k < 4; k++) { const e = k % 2 ? "2" : ""; r.push([t, 0.24, "knee" + e, 1.5, 2], [t + 0.26, 0.15, "front" + e, 1.5, 2], [t + 0.52, 0.2, "knee" + e, 1.5, 2], [t + 0.76, 0.3, "guard", 1.5, 2]); t += 1.5; }
  r.push([t, 0.5, "ready", 0, 2]); return line(r, t + 2.4);
})();
const BOUT = 17;      // seconds from bow to bow
const BLUE = line([[0, 0.5, "bow", -1.5], [0.9, 0.4, "guard", -1.5], [2.0, 0.35, "guard", 0], [2.7, 0.22, "cham", 0.6], [2.94, 0.16, "turn", 1.2], [3.3, 0.24, "guard", 0], [4.3, 0.2, "block", -1.4], [4.8, 0.3, "guard", -1.8], [5.7, 0.35, "guard", 0.2], [6.3, 0.18, "rev", 1.6], [6.7, 0.3, "guard", -0.4], [7.9, 0.22, "cham", 0.4], [8.12, 0.16, "side", 1.0], [8.5, 0.3, "guard", -0.6], [9.6, 0.3, "guard", 0], [10.4, 0.12, "hit", -1.6], [10.9, 0.4, "guard", -1.6], [12.2, 0.6, "ready", -1.5], [15.6, 0.4, "ready", -1.5]], BOUT);
const REDF = line([[0, 0.5, "bow", -1.5], [0.9, 0.4, "guard", -1.5], [2.3, 0.35, "guard", 0], [2.9, 0.18, "block", -1.2], [3.5, 0.3, "guard", -0.4], [4.0, 0.2, "cham", 0.8], [4.22, 0.16, "side", 1.4], [4.6, 0.3, "guard", 0.4], [6.3, 0.16, "block", -0.6], [6.9, 0.3, "guard", -0.8], [8.05, 0.18, "block", -1.4], [8.6, 0.35, "guard", -0.4], [9.9, 0.2, "cham", 0.8], [10.22, 0.16, "turn", 1.4], [10.7, 0.3, "guard", 0], [12.2, 0.6, "ready", -1.5], [15.6, 0.4, "ready", -1.5]], BOUT);
const POINT = 12.6;      // when the flags go up (red's turning kick landed)
const REFR = line([[0, 0.4, "ready", 0], [0.8, 0.4, "ease", 0], [POINT - 0.3, 0.35, "pointL2", 0], [15.2, 0.5, "ready", 0]], BOUT), JUDGE = line([[0, 0.1, "chair", 0], [POINT, 0.25, "chairR", 0], [14.8, 0.4, "chair", 0]], BOUT), JUDGE2 = line([[0, 0.1, "chair", 0], [POINT + 0.25, 0.25, "chairR", 0], [14.6, 0.4, "chair", 0]], BOUT);
const SEATED = line([[0, 0.3, "floor", 0], [POINT + 0.3, 0.3, "clap", 0], [15.4, 0.4, "floor", 0]], BOUT), CHAIRED = line([[0, 0.1, "chair", 0]], BOUT);

// THE JOKE ON THE MENU (3.144, Dave's idea; anyone who has been to a competition has heard it): three people sitting round the match get up,
// an official gets out of his chair to tell them, and they sit down again, the last one a bit late
// they are all up before the camera goes over to them. Plays ONCE each time the level is picked, not on a loop
const JOKE = 13, SAY = [5.5, 9.4];
const upDown = (a, b, how) => line([[0, 0.1, "floor", 0], [a, 0.4, "squat", 0], [a + 0.4, 0.45, how, 0], [b, 0.4, "squat", 0], [b + 0.4, 0.4, "floor", 0]], JOKE);
const UPS = [upDown(1.2, 7.1, "peer"), upDown(1.7, 7.5, "cheer"), upDown(2.2, 8.9, "peer")];
const TELLER = line([[0, 0.1, "chair", 0, 0], [4.6, 0.6, "tell", 2.6, 0.24], [5.9, 0.28, "tell2", 2.6, 0.24], [6.35, 0.28, "tell", 2.6, 0.24], [6.9, 0.28, "tell2", 2.6, 0.24], [7.35, 0.28, "tell", 2.6, 0.24], [8.2, 0.28, "tell2", 2.6, 0.24], [8.65, 0.28, "tell", 2.6, 0.24], [9.2, 0.28, "tell2", 2.6, 0.24], [9.8, 0.4, "ease", 2.6, 0.24], [10.8, 0.6, "chair", 0, 0]], JOKE);

/* ---------- working out one person ---------- */
const FV = {}; for (const k of ["a", "b", "c", "d", "e", "x", "y", "z", "p"]) FV[k] = null;
const mix3 = (a, b, e) => [lerp(a[0], b[0], e), lerp(a[1], b[1], e), lerp(a[2], b[2], e)];
function folkPose(o, T0) {
  const R = FOLK.joke && o.joke || o.r, t = ((T0 % R.end) + R.end) % R.end; let k = R.k.length - 1; while (k > 0 && R.k[k].t > t) k--;
  const B = R.k[k], A = k ? R.k[k - 1] : R.k[R.k.length - 1], q = clamp((t - B.t) / B.d, 0, 1), e = q * q * (3 - 2 * q), wa = k ? A.w : A.w % TAU, x = lerp(A.x, B.x, e), w = lerp(wa, B.w, e);
  const at = (S, sw, f) => { const c = Math.cos(sw), s = Math.sin(sw); return [S.x + f[0] * c - f[2] * s, f[1], f[0] * s + f[2] * c]; };      // feet are planted on the floor, so they go from place to place
  const foot = n => { const a = at(A, wa, A.p[n]), b = at(B, B.w, B.p[n]), f = mix3(a, b, e), far = Math.hypot(a[0] - b[0], a[2] - b[2]); if (far > 0.5 && a[1] < 1 && b[1] < 1) f[1] += Math.sin(q * Math.PI) * Math.min(0.9, far * 0.16); return f; };
  const P0 = { x, w, y: lerp(A.p.y, B.p.y, e), tw: lerp(A.p.tw || 0, B.p.tw || 0, e), ln: lerp(A.p.ln || 0, B.p.ln || 0, e), L: mix3(A.p.L, B.p.L, e), R: mix3(A.p.R, B.p.R, e), l: foot("l"), r: foot("r"), toe: lerp(A.p.toe || 0, B.p.toe || 0, e), out: lerp(A.p.out || 0, B.p.out || 0, e) };
  if (o.bounce && (B.p === POSE.guard)) { const u = Math.abs(Math.sin(T0 * 5.4 + o.seed)) * 0.45 * e; P0.y += u; P0.L[1] += u; P0.R[1] += u; P0.l[1] += u * 0.7; P0.r[1] += u * 0.7; }
  if (B.p === POSE.clap || B.p === POSE.sitClap) { const u = Math.abs(Math.sin(T0 * 9 + o.seed)) * 0.9; P0.L[2] -= u; P0.R[2] += u; }
  P0.y += Math.sin(T0 * 1.7 + o.seed) * 0.05; return P0;      // breathing
}
let FM = null;
function folkPut(name, m, col) { const im = FOLK.m[name], n = im.count; if (n >= im.instanceMatrix.count) return; im.setMatrixAt(n, m); im.setColorAt(n, col || FOLK.white); im.count = n + 1; }
// a two-part limb from a to b; pole = which way the joint in the middle points. Returns the matrices of both parts, and b as it could be reached
function folkLimb(a, b, l1, l2, pole, base, n1, n2, col, s1, s2) {
  const V = FV, d = V.d.copy(b).sub(a); let D = d.length(); d.divideScalar(D || 1); if (D > l1 + l2 - 0.02) { D = l1 + l2 - 0.02; b.copy(a).addScaledVector(d, D); }
  const k = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)), pp = V.e.copy(pole).addScaledVector(d, -pole.dot(d)).normalize(), mid = V.c.copy(a).addScaledVector(d, k).addScaledVector(pp, h);
  for (const [p, q, n, sc] of [[a, mid, n1, s1], [mid, b, n2, s2]]) { V.y.copy(q).sub(p).normalize(); V.z.crossVectors(pp, V.y).normalize(); V.x.crossVectors(V.y, V.z); FM.b.makeBasis(V.x, V.y, V.z).setPosition(p); if (sc) FM.b.scale(V.x.set(sc[0], sc[1], sc[0])); folkPut(n, FM.c.multiplyMatrices(base, FM.b), col); }
}
function folkDraw(o, time, lod) {
  const L = lod ? "L" : "", V = FV, p = folkPose(o, time), base = FM.base.makeRotationY(-o.a).scale(V.p.setScalar(o.s)).setPosition(o.x, 0, o.z), cw = Math.cos(p.w), sw = Math.sin(p.w), C = o.col;
  const turn = (q, v) => v.set(p.x + q[0] * cw - q[2] * sw, q[1], q[0] * sw + q[2] * cw), tors = FM.t.makeRotationY(-(p.w + p.tw)).multiply(FM.b.makeRotationZ(-p.ln)).setPosition(p.x, p.y, 0);
  const put = (n, m, c) => folkPut(n, FM.c.multiplyMatrices(base, m), c);
  put("torso" + L, tors, C.top); if (o.belt) put("belt" + L, tors, C.belt); if (o.black && !lod) put("collar", tors, C.belt); if (o.suit) put("shirt", tors, null);
  V.a.set(-0.02, 5.15, 0).applyMatrix4(tors); const look = p.w + p.tw * 0.25 + (o.look ? o.look(time) : 0); FM.h.makeRotationY(-look).multiply(FM.b.makeRotationZ(-p.ln * 0.3)).setPosition(V.a); put("head" + L, FM.h, C.skin);
  if (o.guard) { FM.g.copy(base).multiply(FM.h).multiply(FM.b.makeScale(0.6, 0.6, 0.6).setPosition(-0.05, 0.42, 0)); o.guard.matrix.copy(FM.g); } else put((o.tail ? "hairB" : "hairA") + L, FM.h, C.hair);
  for (const s of [-1, 1]) {
    // the arm
    const h = s < 0 ? p.L : p.R, S = V.a.set(0, 4.45, s * 1.62).applyMatrix4(tors), H = turn(h, V.b), el = V.p.set(-0.55 * cw - s * 0.5 * -sw * -1, -1, -0.55 * sw + s * 0.5 * cw);
    if (lod) folkLimb(S, H, LIMB.UA, LIMB.FA, el, base, "limbL", "limbL", C.top, FAR.ua, FAR.fa); else folkLimb(S, H, LIMB.UA, LIMB.FA, el, base, "ua", "fa", C.top); FM.b.setPosition(H);
    if (o.gloves) { const g = o.gloves[s < 0 ? 0 : 1]; V.x.set(0, 1, 0).transformDirection(FM.b); V.z.set(-V.x.z, 0, V.x.x).normalize(); V.y.crossVectors(V.z, V.x); g.matrix.copy(base).multiply(FM.g.makeBasis(V.x, V.y, V.z).setPosition(H.x + V.x.x * 0.1, H.y - 0.5, H.z + V.x.z * 0.1).scale(V.p.set(0.5, 0.5, 0.5 * (s < 0 ? 1 : -1) * 1))); }
    else if (!lod) put("hand", FM.b, C.skin);
    if (o.flags && !(FOLK.joke && o.joke)) { FM.g.makeRotationZ(h[1] > 9 ? 0 : -1.25).setPosition(H); FM.f.multiplyMatrices(FM.f.makeRotationY(-p.w), FM.g); FM.f.setPosition(H); put("flag", FM.f, null); put("cloth", FM.f, s < 0 ? C.f0 : C.f1); }
    // the leg
    const f = s < 0 ? p.l : p.r, J = V.a.set(p.x - sw * s * 0.72 , p.y - 0.35, cw * s * 0.72), A = V.b.set(f[0], f[1], f[2]), up = f[1] > 2;
    const kn = V.p.set(cw - sw * s * 0.28, up ? 0.5 : 0.15, sw + cw * s * 0.28); if (p.out) kn.set(lerp(kn.x, 0.5, p.out), lerp(kn.y, 0.7, p.out), lerp(kn.z, s * 2.2, p.out));
    if (lod) folkLimb(J, A, LIMB.TH, LIMB.SH, kn, base, "limbL", "limbL", C.trs, FAR.th, FAR.sh); else folkLimb(J, A, LIMB.TH, LIMB.SH, kn, base, "th", "sh", C.trs);
    const fy = p.w + s * 0.22; FM.b.makeRotationY(-fy); if (up) FM.b.multiply(FM.g.makeRotationZ(p.toe)); FM.b.setPosition(A);
    if (o.boots) o.boots[s < 0 ? 0 : 1].matrix.copy(base).multiply(FM.b.multiply(FM.g.makeScale(0.56, 0.6, 0.56).setPosition(0.5, -0.75, 0))); else if (lod < 2 || o.shoe) put("foot", FM.b, C.foot);
  }
  FM.b.makeScale(5.6, 1, 5.2).setPosition(p.x + 0.4, 0.04 / o.s, 0.3); folkPut("shad", FM.c.multiplyMatrices(base, FM.b));
}
function person(o) {
  const c = q => new T.Color(q), n = FOLK.all.length;
  const q = Object.assign({ s: 0.88, a: 0, lag: 0, seed: n * 1.7, black: o.belt === FBELT.black }, o);
  q.col = { top: c(o.top || "#fbfaf4"), trs: c(o.trs || o.top || "#f6f4ec"), belt: c(o.belt || "#fff"), skin: c(o.skin || SKINS[n * 3 % 5]), hair: c(o.hair || HAIRS[(n * 2 + (n >> 2)) % 5]), foot: c(o.shoe || o.skin || SKINS[n * 3 % 5]), f0: c("#1f5fe0"), f1: c("#e02626") };
  q.x *= BIG; q.z *= BIG; q.s *= BIG; FOLK.all.push(q); return q;      // (they are set out below in the hall's own first scale)
}

/* ---------- who is where ---------- */
function buildFolk(g, solid0, soft, placed0) {
  const S0 = M4(0, 0, 0, 0, 0, 0, BIG), solid = { push: (...a) => { for (const q of a) solid0.push({ ...q, m: S0.clone().multiply(q.m) }); } }, placed = { push: q => placed0.push({ x: q.x * BIG, z: q.z * BIG, r: q.r * BIG }) };
  FOLK.all.length = 0; FOLK.view = null; FOLK.teller = null; FOLK.jt = 0; FOLK.t = 0; if (!FM) { FM = {}; for (const k of ["b", "c", "t", "h", "g", "f", "base"]) FM[k] = new T.Matrix4(); for (const k in FV) FV[k] = new T.Vector3(); FOLK.fr = new T.Frustum(); FOLK.pm = new T.Matrix4(); FOLK.sp = new T.Sphere(new T.Vector3(), 11); }
  folkMeshes(); const th = TR.def.folk; for (const k in FOLK.m) FOLK.m[k].count = 0; if (!th) return;
  if (th === "class") {
    // twenty students in lines, the higher belts at the front, and the instructor facing them
    const B = [FBELT.white, FBELT.yellow, FBELT.green, FBELT.blue, FBELT.red], X = -44, ZR = [61, 47, 33, 19];      // (the track runs between the two middle rows)
    for (let c = 0; c < 5; c++) for (let r = 0; r < 4; r++) { const n = c * 4 + r; person({ x: X + c * 13.5, z: ZR[r], s: [0.8, 0.66, 0.74, 0.62, 0.86, 0.7, 0.64, 0.78][(n * 5 + c) % 8], r: DRILL, belt: B[c === 4 && r === 0 ? 4 : Math.max(0, c - (r === 3 ? 1 : 0))], tail: (n * 7) % 5 < 2, lag: n === 5 ? 0.5 : ((n * 37) % 10) * 0.012 }); }      // (one of them is always half a beat behind)
    const T1 = DRILL.k.filter(k => k.d === 0.4 || k.d === 0.55).map(k => k.t), rows = [[0, 0.3, "ease"]]; for (const t of T1) rows.push([Math.max(0.4, t - 0.25), 0.22, "count2"], [t + 0.35, 0.3, "ease"]);
    person({ x: 46, z: 33, a: Math.PI, s: 0.92, r: line(rows, DRILL.end), belt: FBELT.black, hair: "#2a1b12", skin: SKINS[0] });
    for (let x = -46; x <= 50; x += 12) for (let z = 16; z <= 64; z += 12) placed.push({ x, z, r: 9 });
    // the grown-ups watching from the benches (3.149): they clap the kihap, one waves to somebody in the class now and then, one sits with his arms folded
    const E = DRILL.end, WATCH = line([[0, 0.3, "sit"], [5.75, 0.3, "sitClap"], [7.7, 0.4, "sit"]], E), wave = t => line([[0, 0.3, "sit"], [5.8, 0.3, "sitClap"], [7.4, 0.4, "sit"], [t, 0.35, "sitWave"], [t + 0.5, 0.22, "sitWave2"], [t + 0.9, 0.22, "sitWave"], [t + 1.3, 0.22, "sitWave2"], [t + 1.7, 0.22, "sitWave"], [t + 2.4, 0.5, "sit"]], E), ARMS = line([[0, 0.3, "sitArms"]], E), TOT = line([[0, 0.3, "floor"], [5.6, 0.3, "clap"], [9.5, 0.4, "floor"]], E);
    const WEAR = [["#3d6fb5", "#2b2f3a", "#f2f2ee"], ["#c94f4f", "#3a3f4d", "#22232b"], ["#5a8f5c", "#53463a", "#f2f2ee"], ["#e0a13a", "#2b3d5c", "#7a4a2a"], ["#7d5ba6", "#2b2f3a", "#22232b"], ["#d9d5c8", "#4a5568", "#f2f2ee"], ["#2f8f8f", "#3a3f4d", "#22232b"], ["#b5533c", "#2b2f3a", "#f2f2ee"]];
    [[-115, 34, 0, wave(9.5), 0.96, 1], [-115, 42, 0, ARMS, 1.0, 0], [-115, 50, 0, WATCH, 0.94, 1], [-115, 9, 0, WATCH, 0.97, 0], [45, -85, Math.PI / 2, WATCH, 0.95, 1], [58, -85, Math.PI / 2, wave(16), 0.98, 0], [115, -2, Math.PI, ARMS, 0.99, 0], [115, 6, Math.PI, wave(12.5), 0.94, 1]].forEach(([x, z, a, r, s, tail], n) => {
      const w = WEAR[n], to = Math.atan2(40 - z, -17 - x), tw = angDiff(to, a) * 0.7; person({ x, z, a, s, r, top: w[0], trs: w[1], shoe: w[2], tail, lag: n * 0.13, look: () => tw }); placed.push({ x: x + Math.cos(a) * 3, z: z + Math.sin(a) * 3, r: 6 }); });
    person({ x: -107.5, z: 57, a: -0.5, s: 0.42, r: TOT, top: "#f2c94c", trs: "#3d6fb5", shoe: "#f2f2ee", lag: 0.3 });      // somebody's little brother, on the floor
    FOLK.view = { at: [-29, 5, 68], from: [176, 52, 30] };
  } else {
    // the match: a square of blue mats edged in red, two fighters in sparring gear, a referee, four corner judges with flags, a table with the trophies, and people sitting watching
    const cx = 2, cz = -27, hx = 25, hz = 14.5, mat = (x0, z0, x1, z1, c, y) => soft2.quad([x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0], [0, 1, 0], c), soft2 = new Geo();
    mat(cx - hx - 2.6, cz - hz - 2.6, cx + hx + 2.6, cz + hz + 2.6, "#b3263a", 0.014); mat(cx - hx, cz - hz, cx + hx, cz + hz, "#2450b8", 0.02); for (const e of [-1, 1]) mat(cx + e * 6 - 0.25, cz - 1.8, cx + e * 6 + 0.25, cz + 1.8, "#f4f2ea", 0.026); { const m = new T.Mesh(soft2.build(), W3.mFlat); m.scale.set(BIG, 1, BIG); g.add(m); }
    const kit = (o, hg, col) => { const M = (geo, mat) => { const m = new T.Mesh(geo, mat || W3.mShiny); m.matrixAutoUpdate = false; g.add(m); return m; }; o.guard = M(FOLK.kit[hg]); o.gloves = [M(FOLK.kit[col + "g"], FOLK.two), M(FOLK.kit[col + "g"], FOLK.two)]; o.boots = [M(FOLK.kit[col + "b"]), M(FOLK.kit[col + "b"])]; o.bits = [o.guard, ...o.gloves, ...o.boots]; };
    if (!FOLK.kit) { const bl = "#1c3fc4"; FOLK.two = new T.MeshPhongMaterial({ vertexColors: true, shininess: 55, specular: "#5a5a5a", side: T.DoubleSide }); FOLK.kit = { headguard: t3Merge(PROPS.headguard.build()), headguard2: t3Merge(PROPS.headguard2.build()), rg: t3Merge(PROPS.glove.build()), bg: t3Merge(PROPS.glove.build(bl)), rb: t3Merge(PROPS.footguard.build(RED)), bb: t3Merge(PROPS.footguard.build(bl)) }; }
    kit(person({ x: cx - 6.3, z: cz, a: 0, s: 0.86, r: BLUE, belt: FBELT.black, bounce: 1, lead: 1 }), "headguard", "b"); kit(person({ x: cx + 6.3, z: cz, a: Math.PI, s: 0.88, r: REDF, belt: FBELT.black, bounce: 1 }), "headguard2", "r");
    const navy = { top: "#26305c", trs: "#1d2444", shoe: "#f2f1ec", suit: 1 };
    person({ x: cx, z: cz + 9.5, a: -Math.PI / 2, s: 0.92, r: REFR, ...navy });
    const chair = (x, z, a) => { const b = M4(x, 0, z, 0, -a), p = (q, c, ...m) => solid.push({ g: q, c, m: b.clone().multiply(M4(...m)) }); p(t3Box(3.2, 0.35, 3.4), "#2b2d38", 0.2, 4.0, 0); p(t3Box(0.35, 3.6, 3.4), "#2b2d38", -1.5, 6.6, 0); for (const i of [-1.3, 1.6]) for (const j of [-1.5, 1.5]) p(t3Box(0.25, 4, 0.25), "#9a9da8", i, 2, j); };
    let n = 0; for (const i of [-1, 1]) for (const j of [-1, 1]) { const x = cx + i * (hx + 5.5), z = cz + j * (hz + 3), a = Math.atan2(cz - z, cx - x); chair(x, z, a); person({ x, z, a, s: 0.9, r: n++ % 2 ? JUDGE2 : JUDGE, flags: 1, joke: i > 0 && j < 0 ? TELLER : null, ...navy }); if (i > 0 && j < 0) FOLK.teller = FOLK.all[FOLK.all.length - 1]; placed.push({ x, z, r: 5 }); }
    const tx = cx + hx + 13; solid.push({ g: t3Box(4.5, 6.2, 15), c: "#22305f", m: M4(tx, 3.1, cz) }, { g: t3Box(4.8, 0.3, 15.4), c: "#f2efe4", m: M4(tx, 6.3, cz) });
    for (const [z, k] of [[-5, 0.8], [-2.6, 1.15], [-0.2, 0.7]]) solid.push({ g: cyl(0.75 * k, 0.75 * k, 0.6 * k, 10), c: "#3a2616", m: M4(tx + 0.6, 6.45 + 0.3 * k, cz + z) }, { g: cyl(0.16 * k, 0.16 * k, 1.1 * k, 8), c: "#e8b32a", m: M4(tx + 0.6, 6.45 + 1.1 * k, cz + z) }, { g: cyl(0.3 * k, 0.8 * k, 1.5 * k, 12), c: "#f2c23a", m: M4(tx + 0.6, 6.45 + 2.3 * k, cz + z) });
    chair(tx + 4.6, cz + 3.6, Math.PI); person({ x: tx + 4.6, z: cz + 3.6, a: Math.PI, s: 0.9, r: CHAIRED, ...navy });
    const bl = [FBELT.red, FBELT.green, FBELT.black, FBELT.blue, FBELT.yellow, FBELT.red, FBELT.blue];
    for (let k = 0; k < 7; k++) { const x = cx - 21 + k * 7, z = cz - hz - 8.5 - (k % 2) * 1.2; person({ x, z, a: Math.PI / 2 + (cx - x) * -0.008, s: [0.7, 0.62, 0.86, 0.75, 0.64, 0.8, 0.7][k], r: SEATED, joke: UPS[{ 5: 0, 3: 1, 2: 2 }[k]], belt: bl[k], tail: k % 3 === 1, lag: k * 0.11 }); }
    for (let x = cx - hx - 7; x <= cx + hx + 19; x += 9) for (let z = cz - hz - 9; z <= cz + hz + 5; z += 9) placed.push({ x, z, r: 7 });
    FOLK.view = { at: [10, 3, cz * BIG], from: [-136, 53, (cz - 8) * BIG] };
  }
}
// what the official says, in a speech bubble over his head
function sayIt(cam) {
  const el = $("say"), t = FOLK.jt, on = FOLK.joke && t > SAY[0] && t < SAY[1]; if (el.classList.contains("on") !== on) el.classList.toggle("on", on); if (!on) return;
  const o = FOLK.teller, p = FV.p.set(o.x + Math.cos(o.a) * 2.6 * o.s, 18.6 * o.s, o.z + Math.sin(o.a) * 2.6 * o.s).project(cam), w = innerWidth, x = (p.x + 1) / 2 * w, y = (1 - p.y) / 2 * innerHeight, h = el.offsetWidth / 2, side = w > innerHeight ? $("title").querySelector("b").getBoundingClientRect().right + 12 + h : 0, c = clamp(Math.max(x, side), h + 8, w - h - 8);      // (beside the title on a phone held sideways)
  el.style.transform = "translate(" + Math.round(c - h) + "px," + Math.round(y - el.offsetHeight - 13) + "px)"; el.style.setProperty("--tip", Math.round(clamp(x - c + h, 18, h * 2 - 18)) + "px");
}
// just before the picture is drawn: work out everybody the camera can see
function drawFolk(cam, dt) {
  FOLK.joke = G.state === "menu" && !!FOLK.teller; FOLK.jt = FOLK.joke ? Math.min(JOKE - 0.01, FOLK.jt + dt) : JOKE - 0.01; if (FUN.kick) for (const m of [FUN.kick.k.g, FUN.kick.thigh, FUN.kick.shin, FUN.kick.knee, FUN.kick.foot, FUN.kick.sh]) m.visible = !FOLK.joke; if (!FOLK.m) return; FOLK.t += dt; for (const k in FOLK.m) FOLK.m[k].count = 0; if (!FOLK.all.length) return;
  // the class shout on their fourth punch, if you are driving past
  if (TR.def.folk === "class") { const t = FOLK.t % DRILL.end; if (FOLK.was < 5.35 && t >= 5.35 && G.state === "race" && !P.auto && Math.hypot(P.x + 17 * BIG, P.z - 40 * BIG) < 215) { voice("gs-m-kihap", 0.5); voice("gs-f-kihap", 0.5); } FOLK.was = t; }
  cam.updateMatrixWorld(); FOLK.fr.setFromProjectionMatrix(FOLK.pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); FOLK.n = 0;
  for (const o of FOLK.all) {
    const t = FOLK.joke && o.joke ? FOLK.jt : FOLK.t - o.lag, w = Math.cos(o.a) * o.s, near = Math.hypot(cam.position.x - o.x, cam.position.z - o.z); FOLK.sp.center.set(o.x + (o.r === DRILL ? 11 * w : 0), 7 * BIG, o.z); FOLK.sp.radius = (o.r === DRILL ? 20 : 11) * BIG;
    const see = near > 4 * BIG && FOLK.fr.intersectsSphere(FOLK.sp); if (o.bits) for (const b of o.bits) b.visible = see; if (see) { FOLK.n++; folkDraw(o, t, o.bits ? 0 : near > 150 ? 2 : near > 72 ? 1 : 0); }
  }
  sayIt(cam);
  for (const k in FOLK.m) { const m = FOLK.m[k]; m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
}
