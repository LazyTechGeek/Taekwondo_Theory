/* =====================================================================
   THE PEOPLE in the middle of the track (3.142, Dave's idea): a class doing line work in the Training Hall, a sparring match in
   Competition Arena. Each person is a jointed figure: say where the hips, hands and feet are and the knees and elbows work themselves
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
    limbL: [{ g: lathe([[-0.12, 0.45], [0.02, 1], [0.85, 0.95], [1.06, 0.6]], 5), c: W }],
    footL: [{ g: t3Box(1.95, 0.8, 0.9), c: W, m: M4(0.45, -0.32, 0) }],      // one plain piece for every arm and leg, stretched to fit
    foot: [{ g: cyl(0.36, 0.33, 1.0, 7), c: W, m: M4(0, 0.25, 0) }, { g: body([[-0.72, 1.2, 0.5, 0.65], [-0.5, 1.28, 0.56, 0.65], [-0.22, 1.05, 0.5, 0.5], [0.1, 0.55, 0.4, 0.05]], 10), c: W }],
    flag: [{ g: cyl(0.09, 0.09, 3.6, 5), c: "#e9e2cf", m: M4(0, 1.6, 0) }], cloth: [{ g: t3Box(0.08, 1.7, 2.3), c: W, m: M4(0, 2.5, 1.2) }],
  };
  const CAP = { ua: 96, fa: 96, hand: 96, th: 96, sh: 96, foot: 96, footL: 128, flag: 20, cloth: 20, limbL: 512 }, MOST = 64;      // (3.150: the competition and the fair have far more people than the class)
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
  // holding a board out for somebody to break (chest height, and lower down for a side kick), and what is left in your hands afterwards
  hold: { y: 8.6, ln: 0.1, L: [3.5, 11.6, -1.25], R: [3.5, 11.6, 1.25], l: [1.6, 0.75, -1.5], r: [-1.9, 0.75, 1.5] },
  held: { y: 8.7, ln: 0.02, L: [2.9, 11.2, -2.6], R: [2.9, 11.2, 2.6], l: [1.6, 0.75, -1.5], r: [-1.9, 0.75, 1.5] },
  holdLow: { y: 8.3, ln: 0.12, L: [3.5, 9.7, -1.25], R: [3.5, 9.7, 1.25], l: [1.7, 0.75, -1.6], r: [-2.0, 0.75, 1.6] },
  heldLow: { y: 8.4, ln: 0.03, L: [2.9, 9.4, -2.6], R: [2.9, 9.4, 2.6], l: [1.7, 0.75, -1.6], r: [-2.0, 0.75, 1.6] },
  // sitting on a hay bale (lower than a bench), standing about, queuing, throwing at the coconuts, jumping on the bouncy castle
  bale: { y: 5.9, ln: -0.04, L: [2.6, 7.4, -1.0], R: [2.6, 7.4, 1.0], l: [4.4, 0.75, -1.15], r: [4.4, 0.75, 1.15] },
  baleClap: { y: 5.9, ln: 0.07, L: [3.3, 9.7, -0.3], R: [3.3, 9.7, 0.3], l: [4.4, 0.75, -1.15], r: [4.4, 0.75, 1.15] },
  baleArms: { y: 5.9, ln: -0.1, L: [1.9, 9.4, 0.7], R: [1.9, 9.0, -0.7], l: [3.9, 0.75, -0.5], r: [4.9, 0.75, 0.6] },
  balePoint: { y: 5.9, ln: 0.05, L: [2.6, 7.4, -1.0], R: [4.6, 12.2, 0.9], l: [4.4, 0.75, -1.15], r: [4.4, 0.75, 1.15] },
  stand: { y: 9.1, L: [0.3, 8.5, -1.75], R: [0.3, 8.5, 1.75], l: [0, 0.75, -1.1], r: [0, 0.75, 1.1] },
  film: { y: 9.1, L: [3.3, 14.3, -0.5], R: [3.3, 14.3, 0.5], l: [0, 0.75, -1.2], r: [0, 0.75, 1.2] },
  wind: { y: 8.6, tw: 0.75, ln: -0.08, L: [2.4, 10.6, -1.4], R: [-2.6, 13.4, 1.9], l: [2.4, 0.75, -1.1], r: [-2.4, 0.75, 1.3] },
  throw: { y: 8.3, tw: -0.5, ln: 0.26, L: [0.4, 8.6, -1.9], R: [5.6, 12.4, 0.3], l: [2.9, 0.75, -1.1], r: [-2.6, 0.75, 1.3] },
  hop: { y: 8.2, L: [1.0, 12.6, -3.2], R: [1.0, 12.6, 3.2], l: [0.2, 0.75, -1.5], r: [0.2, 0.75, 1.5] },
  hopUp: { y: 9.2, L: [0.8, 16.4, -2.4], R: [0.8, 16.4, 2.4], l: [0.5, 1.9, -1.0], r: [-0.3, 2.3, 1.0] },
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
const REFR2 = line([[0, 0.4, "ready", 0], [0.8, 0.4, "ease", 0], [POINT - 0.3, 0.35, "pointL", 0], [15.2, 0.5, "ready", 0]], BOUT);      // (the referee on the far side of the area points the other way to the same fighter)
const BENCHED = line([[0, 0.3, "sit"], [POINT + 0.4, 0.3, "sitClap"], [POINT + 2.7, 0.4, "sit"]], BOUT), BENCHARMS = line([[0, 0.3, "sitArms"]], BOUT);
const WINNER = line([[0, 0.4, "ready"], [1.4, 0.4, "cheer"], [4.2, 0.5, "ready"]], 7.5), SECOND = line([[0, 0.4, "ready"], [3.0, 0.4, "count"], [3.5, 0.25, "count2"], [4.0, 0.25, "count"], [4.6, 0.5, "ready"]], 9), THIRD = line([[0, 0.4, "ease"]], 9);
const SEATED = line([[0, 0.3, "floor", 0], [POINT + 0.3, 0.3, "clap", 0], [15.4, 0.4, "floor", 0]], BOUT), CHAIRED = line([[0, 0.1, "chair", 0]], BOUT);

// THE DISPLAY AT THE FAIR (3.150): one pair breaks a board with a punch, the other with a side kick, and the people on the hay bales clap each time
const DEMO = 14, SNAP = [3.08, 9.52];      // seconds for the whole turn; when each board goes
const PUNCHER = line([[0, 0.5, "bow", -1], [1.0, 0.4, "guard", -1], [2.5, 0.3, "block", -1.2], [3.0, 0.14, "rev", 0], [3.9, 0.35, "guard", -0.6], [5.2, 0.5, "ready", -1], [12.6, 0.5, "ready", -1]], DEMO);
const KICKER = line([[0, 0.5, "bow", -1.2], [1.0, 0.4, "guard", -1.2], [8.9, 0.3, "guard", -0.6], [9.25, 0.2, "cham", 0], [9.45, 0.12, "side", 0], [9.85, 0.3, "guard", -0.8], [11, 0.5, "ready", -1.2]], DEMO);
const HOLDER1 = line([[0, 0.4, "hold"], [SNAP[0] + 0.02, 0.12, "held"], [4.6, 0.5, "ready"], [12.0, 0.5, "hold"]], DEMO), HOLDER2 = line([[0, 0.4, "holdLow"], [SNAP[1] + 0.02, 0.12, "heldLow"], [10.8, 0.5, "ready"], [12.4, 0.5, "holdLow"]], DEMO);
const COMPERE = line([[0, 0.4, "ease"], [2.0, 0.4, "count"], [4.2, 0.4, "ease"], [8.4, 0.4, "count2"], [10.6, 0.4, "ease"]], DEMO);
const AUD = [line([[0, 0.3, "bale"], [3.4, 0.3, "baleClap"], [5.6, 0.4, "bale"], [9.8, 0.3, "baleClap"], [12.0, 0.4, "bale"]], DEMO), line([[0, 0.3, "baleArms"], [9.9, 0.3, "baleClap"], [11.6, 0.4, "baleArms"]], DEMO),
  line([[0, 0.3, "bale"], [3.5, 0.3, "baleClap"], [5.2, 0.4, "bale"], [8.2, 0.4, "balePoint"], [9.8, 0.3, "baleClap"], [12.2, 0.4, "bale"]], DEMO)];
const ONGRASS = line([[0, 0.3, "floor"], [3.4, 0.3, "clap"], [5.6, 0.4, "floor"], [9.8, 0.3, "clap"], [12.0, 0.4, "floor"]], DEMO), FILMING = line([[0, 0.4, "film"]], DEMO), BACKROW = line([[0, 0.4, "stand"], [9.8, 0.3, "cheer"], [11.6, 0.4, "stand"]], DEMO);
const IDLE = [line([[0, 0.4, "stand"]], 9), line([[0, 0.4, "stand"], [4.6, 0.4, "peer"], [7.8, 0.4, "stand"]], 11), line([[0, 0.4, "ease"]], 9)], THROWER = line([[0, 0.4, "stand"], [2.0, 0.5, "wind"], [2.6, 0.14, "throw"], [3.5, 0.5, "stand"]], 6.5), BOUNCE = line([[0, 0.3, "hop"], [0.6, 0.3, "hopUp"]], 1.2);

// THE JOKE ON THE MENU (3.144, Dave's idea; anyone who has been to a competition has heard it): three people sitting round the match get up,
// an official gets out of his chair to tell them, and they sit down again, the last one a bit late
// they are all up before the camera goes over to them. Plays ONCE each time the level is picked, not on a loop
const JOKE = 13, SAY = [5.5, 9.4];
const upDown = (a, b, how) => line([[0, 0.1, "floor", 0], [a, 0.4, "squat", 0], [a + 0.4, 0.45, how, 0], [b, 0.4, "squat", 0], [b + 0.4, 0.4, "floor", 0]], JOKE);
const UPS = [upDown(1.2, 7.1, "peer"), upDown(1.7, 7.5, "cheer"), upDown(2.2, 8.9, "peer")];
const teller = w => line([[0, 0.1, "chair", 0, 0], [4.6, 0.6, "tell", 2.6, w], ...[5.9, 6.9, 8.2, 9.2].flatMap(t => [[t, 0.28, "tell2", 2.6, w], [t + 0.45, 0.28, "tell", 2.6, w]]).slice(0, -1), [9.8, 0.4, "ease", 2.6, w], [10.8, 0.6, "chair", 0, 0]], JOKE);      // w = how far he turns to face them (half turns)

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
  if (B.p === POSE.clap || B.p === POSE.sitClap || B.p === POSE.baleClap) { const u = Math.abs(Math.sin(T0 * 9 + o.seed)) * 0.9; P0.L[2] -= u; P0.R[2] += u; }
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
  const L = lod ? "L" : "", V = FV, p = folkPose(o, time), base = FM.base.makeRotationY(-o.a).scale(V.p.setScalar(o.s)).setPosition(o.x, (o.up || 0) + (o.hop ? Math.abs(Math.sin(time * o.hop[0])) * o.hop[1] : 0), o.z), cw = Math.cos(p.w), sw = Math.sin(p.w), C = o.col;
  const turn = (q, v) => v.set(p.x + q[0] * cw - q[2] * sw, q[1], q[0] * sw + q[2] * cw), tors = FM.t.makeRotationY(-(p.w + p.tw)).multiply(FM.b.makeRotationZ(-p.ln)).setPosition(p.x, p.y, 0);
  const put = (n, m, c) => folkPut(n, FM.c.multiplyMatrices(base, m), c);
  put("torso" + L, tors, C.top); if (o.belt) put("belt" + L, tors, C.belt); if (o.black && !lod) put("collar", tors, C.belt); if (o.suit) put("shirt", tors, null);
  V.a.set(-0.02, 5.15, 0).applyMatrix4(tors); const look = p.w + p.tw * 0.25 + (o.look ? o.look(time) : 0); FM.h.makeRotationY(-look).multiply(FM.b.makeRotationZ(-p.ln * 0.3)).setPosition(V.a); put("head" + L, FM.h, C.skin);
  if (o.guard) { FM.g.copy(base).multiply(FM.h).multiply(FM.b.makeScale(0.6, 0.6, 0.6).setPosition(-0.05, 0.42, 0)); o.guard.matrix.copy(FM.g); } else put((o.tail ? "hairB" : "hairA") + L, FM.h, C.hair);
  for (const s of [-1, 1]) {
    // the arm
    const h = s < 0 ? p.L : p.R, S = V.a.set(0, 4.45, s * 1.62).applyMatrix4(tors), H = turn(h, V.b), el = V.p.set(-0.55 * cw - s * 0.5 * -sw * -1, -1, -0.55 * sw + s * 0.5 * cw);
    if (lod) folkLimb(S, H, LIMB.UA, LIMB.FA, el, base, "limbL", "limbL", C.top, FAR.ua, FAR.fa); else folkLimb(S, H, LIMB.UA, LIMB.FA, el, base, "ua", "fa", C.top); FM.b.setPosition(H);
    if (o.gloves) { const g = o.gloves[s < 0 ? 0 : 1]; V.x.set(0, 1, 0).transformDirection(FM.b); V.z.set(-V.x.z, 0, V.x.x).normalize(); V.y.crossVectors(V.z, V.x); g.geometry = o.far ? g.userData.lo : g.userData.hi; g.matrix.copy(base).multiply(FM.g.makeBasis(V.x, V.y, V.z).setPosition(H.x + V.x.x * 0.1, H.y - 0.5, H.z + V.x.z * 0.1).scale(V.p.set(0.5, 0.5, 0.5 * (s < 0 ? 1 : -1) * 1))); }
    else if (!lod) put("hand", FM.b, C.skin);
    if (o.flags && !(FOLK.joke && o.joke)) { FM.g.makeRotationZ(h[1] > 9 ? 0 : -1.25).setPosition(H); FM.f.multiplyMatrices(FM.f.makeRotationY(-p.w), FM.g); FM.f.setPosition(H); put("flag", FM.f, null); put("cloth", FM.f, s < 0 ? C.f0 : C.f1); }
    // the leg
    const f = s < 0 ? p.l : p.r, J = V.a.set(p.x - sw * s * 0.72 , p.y - 0.35, cw * s * 0.72), A = V.b.set(f[0], f[1], f[2]), up = f[1] > 2;
    const kn = V.p.set(cw - sw * s * 0.28, up ? 0.5 : 0.15, sw + cw * s * 0.28); if (p.out) kn.set(lerp(kn.x, 0.5, p.out), lerp(kn.y, 0.7, p.out), lerp(kn.z, s * 2.2, p.out));
    if (lod) folkLimb(J, A, LIMB.TH, LIMB.SH, kn, base, "limbL", "limbL", C.trs, FAR.th, FAR.sh); else folkLimb(J, A, LIMB.TH, LIMB.SH, kn, base, "th", "sh", C.trs);
    const fy = p.w + s * 0.22; FM.b.makeRotationY(-fy); if (up) FM.b.multiply(FM.g.makeRotationZ(p.toe)); FM.b.setPosition(A);
    if (o.boots) { const bt = o.boots[s < 0 ? 0 : 1]; bt.geometry = o.far ? bt.userData.lo : bt.userData.hi; bt.matrix.copy(base).multiply(FM.b.multiply(FM.g.makeScale(0.56, 0.6, 0.56).setPosition(0.5, -0.75, 0))); } else if (lod < 2 || o.shoe) put(lod ? "footL" : "foot", FM.b, C.foot);
  }
  FM.b.makeScale(5.6, 1, 5.2).setPosition(p.x + 0.4, 0.04 / o.s, 0.3); folkPut("shad", FM.c.multiplyMatrices(base, FM.b));
}
function person(o) {
  const c = q => new T.Color(q), n = FOLK.all.length;
  const q = Object.assign({ s: 0.88, a: 0, lag: 0, seed: n * 1.7, black: o.belt === FBELT.black }, o);
  q.col = { top: c(o.top || "#fbfaf4"), trs: c(o.trs || o.top || "#f6f4ec"), belt: c(o.belt || "#fff"), skin: c(o.skin || SKINS[n * 3 % 5]), hair: c(o.hair || HAIRS[(n * 2 + (n >> 2)) % 5]), foot: c(o.shoe || o.skin || SKINS[n * 3 % 5]), f0: c("#1f5fe0"), f1: c("#e02626") };
  q.x *= BIG; q.z *= BIG; q.s *= BIG; if (q.up) q.up *= BIG; FOLK.all.push(q); return q;      // (they are set out below in the hall's own first scale)
}

/* ---------- who is where ---------- */
function buildFolk(g, solid0, soft, placed0) {
  const S0 = M4(0, 0, 0, 0, 0, 0, BIG), solid = { push: (...a) => { for (const q of a) solid0.push({ ...q, m: S0.clone().multiply(q.m) }); } }, placed = { push: q => placed0.push({ x: q.x * BIG, z: q.z * BIG, r: q.r * BIG }) };
  FOLK.all.length = 0; FOLK.view = null; FOLK.teller = null; FOLK.jt = 0; FOLK.t = 0; FOLK.boards = []; if (!FM) { FM = {}; for (const k of ["b", "c", "t", "h", "g", "f", "base"]) FM[k] = new T.Matrix4(); for (const k in FV) FV[k] = new T.Vector3(); FOLK.fr = new T.Frustum(); FOLK.pm = new T.Matrix4(); FOLK.sp = new T.Sphere(new T.Vector3(), 11); }
  folkMeshes(); const th = TR.def.folk; for (const k in FOLK.m) FOLK.m[k].count = 0; crowdFolk(); if (!th) return;
  if (th === "class") {
    // twenty students in lines, the higher belts at the front, and the instructor facing them
    const B = [FBELT.white, FBELT.yellow, FBELT.green, FBELT.blue, FBELT.red], X = -44, ZR = [61, 47, 33, 19];      // (the track runs between the two middle rows)
    for (let c = 0; c < 5; c++) for (let r = 0; r < 4; r++) { const n = c * 4 + r; person({ x: X + c * 13.5, z: ZR[r], s: [0.8, 0.66, 0.74, 0.62, 0.86, 0.7, 0.64, 0.78][(n * 5 + c) % 8], r: DRILL, belt: B[c === 4 && r === 0 ? 4 : Math.max(0, c - (r === 3 ? 1 : 0))], tail: (n * 7) % 5 < 2, lag: n === 5 ? 0.5 : ((n * 37) % 10) * 0.012 }); }      // (one of them is always half a beat behind)
    const T1 = DRILL.k.filter(k => k.d === 0.4 || k.d === 0.55).map(k => k.t), rows = [[0, 0.3, "ease"]]; for (const t of T1) rows.push([Math.max(0.4, t - 0.25), 0.22, "count2"], [t + 0.35, 0.3, "ease"]);
    person({ x: 46, z: 33, a: Math.PI, s: 0.92, r: line(rows, DRILL.end), belt: FBELT.black, hair: "#2a1b12", skin: SKINS[0] });
    for (let x = -46; x <= 50; x += 12) for (let z = 16; z <= 64; z += 12) placed.push({ x, z, r: 9 });
    // the grown-ups watching from the benches (3.149): they clap the kihap, one waves to somebody in the class now and then, one sits with his arms folded
    const E = DRILL.end, WATCH = line([[0, 0.3, "sit"], [5.75, 0.3, "sitClap"], [7.7, 0.4, "sit"]], E), wave = t => line([[0, 0.3, "sit"], [5.8, 0.3, "sitClap"], [7.4, 0.4, "sit"], [t, 0.35, "sitWave"], [t + 0.5, 0.22, "sitWave2"], [t + 0.9, 0.22, "sitWave"], [t + 1.3, 0.22, "sitWave2"], [t + 1.7, 0.22, "sitWave"], [t + 2.4, 0.5, "sit"]], E), ARMS = line([[0, 0.3, "sitArms"]], E), TOT = line([[0, 0.3, "floor"], [5.6, 0.3, "clap"], [9.5, 0.4, "floor"]], E);
    watchers([[-115, 34, 0, wave(9.5), 0.96, 1], [-115, 42, 0, ARMS, 1.0, 0], [-115, 50, 0, WATCH, 0.94, 1], [-115, 9, 0, WATCH, 0.97, 0], [45, -85, Math.PI / 2, WATCH, 0.95, 1], [58, -85, Math.PI / 2, wave(16), 0.98, 0], [115, -2, Math.PI, ARMS, 0.99, 0], [115, 6, Math.PI, wave(12.5), 0.94, 1]], () => [-17, 40], placed);
    person({ x: -107.5, z: 57, a: -0.5, s: 0.42, r: TOT, top: "#f2c94c", trs: "#3d6fb5", shoe: "#f2f2ee", lag: 0.3 });      // somebody's little brother, on the floor
    FOLK.view = { at: [-29, 5, 68], from: [176, 52, 30] };
  } else if (th === "demo") {
    // THE FAIR (3.150, Dave: a Taekwondo demonstration at a summer fair, with an audience; board breaking is one of the things going on. NO "please sit down" joke here)
    const [x0, z0, x1, z1] = FAIR.stage, MAT = 0.5, on = o => person({ up: MAT, ...o });
    // the two roll-up banners at the back corners of the mats, printed on both sides, turned a little towards the people watching
    for (const [x, a, school] of [[x0 + 6, 0.16, 0], [x1 - 4, -0.16, 1]]) { const z = z0 - 3.4, b = M4(x, 0, z, 0, a); solid.push({ g: t3Box(9.6, 27.6, 0.24), c: "#f4f4f4", m: b.clone().multiply(M4(0, 14.4, 0)) }, { g: t3Box(10.8, 0.8, 2.6), c: "#8e8e96", m: b.clone().multiply(M4(0, 0.4, 0)) });
      for (const e of [0, 1]) { const m = new T.Mesh(new T.PlaneGeometry(9.2 * BIG, 27.6 * BIG), rollMat(school)); m.position.set((x + Math.sin(a) * (e ? -0.16 : 0.16)) * BIG, 14.4 * BIG, (z + Math.cos(a) * (e ? -0.16 : 0.16)) * BIG); m.rotation.y = a + e * Math.PI; g.add(m); } placed.push({ x, z, r: 7 }); }
    // a board in the holder's hands: x, height, z, when it goes (seconds into the turn), when the next one is held up, which way the bits fly
    const wood = W3.geoHalf || (W3.geoHalf = t3Merge([{ g: t3Box(0.32, 3.4, 1.7), c: WOOD }, { g: t3Box(0.34, 3.2, 0.12), c: "#c9945a", m: M4(0, 0, 0.5) }]));
    const board = (x, y, z, snap, next, dir) => { const h = [-1, 1].map(e => { const m = new T.Mesh(wood, W3.mLit); m.userData.keep = true; m.scale.setScalar(BIG); g.add(m); return m; }); FOLK.boards.push({ x: x * BIG, y: y * BIG, z: z * BIG, snap, next, dir, h, was: 0 }); };
    on({ x: -20.4, z: 0, a: 0, s: 0.88, r: PUNCHER, belt: FBELT.black, hair: "#2a1b12" }); on({ x: -12.4, z: 0, a: Math.PI, s: 0.86, r: HOLDER1, belt: FBELT.red, tail: 1 }); board(-15.6, 11.6 * 0.86 + MAT, 0, SNAP[0], 12.4, 1);
    on({ x: 8.4, z: 0, a: 0, s: 0.86, r: KICKER, belt: FBELT.black, hair: "#5a371c", tail: 1 }); on({ x: 18.6, z: 0, a: Math.PI, s: 0.9, r: HOLDER2, belt: FBELT.blue }); board(15.25, 9.7 * 0.9 + MAT, 0, SNAP[1], 12.8, 1);
    // the rest of the team doing line work along the back of the mats, the smallest in the middle, and the instructor at the front corner telling the crowd what they are watching
    [[-22, 0.74, FBELT.green], [-9, 0.66, FBELT.yellow], [4, 0.6, FBELT.white], [17, 0.68, FBELT.yellow], [30, 0.76, FBELT.blue]].forEach(([x, sz, belt], n) => on({ x, z: z0 + 3, a: Math.PI / 2, s: sz, r: DRILL, belt, tail: n % 2, lag: n === 2 ? 0.45 : n * 0.02 }));
    on({ x: x1 - 3.5, z: z1 - 3, a: Math.PI / 2 - 0.25, s: 0.93, r: COMPERE, belt: FBELT.black, hair: "#8d8d92" });
    for (let x = x0 + 4; x < x1; x += 10) for (let z = z0; z <= z1; z += 10) placed.push({ x, z, r: 9 });
    // the audience on the hay bales (bale along, row back, seat left or right, how big, what they do): mums, dads and children in ordinary clothes
    const SEATS = "LR .R L. LR .L  R. LR L. .R LR  LR .. R. LL .R".split(/\s+/).filter(Boolean); let n = 0;
    FAIR.bales.z.forEach((z, row) => FAIR.bales.x.forEach((x, b) => { const q = SEATS[row * 5 + b] || ".."; [-1, 1].forEach((e, k) => { if (q[k] === ".") return; const w = WEAR[(n * 3 + row) % 8], kid = (n * 5 + b) % 4 === 1, sz = kid ? 0.58 + (n % 3) * 0.06 : 0.92 + (n % 4) * 0.025;
      person({ x: x + e * 2.5, z: z - 0.3, a: -Math.PI / 2 + (x + 2) * -0.004, up: Math.max(0, 5.9 * (1 - sz)), s: sz, r: AUD[(n + row) % 3], top: kid ? ["#f2c94c", "#e0356b", "#3d9a55", "#2a62d8"][n % 4] : w[0], trs: w[1], shoe: w[2], tail: (n + b) % 2, lag: (n % 5) * 0.09 }); n++; }); placed.push({ x, z, r: 7 }); }));
    // two children sitting on the grass at the end of the front row, and people standing at the back (one of them filming, of course)
    [[38.5, 22, 0.6, 0], [43, 23.5, 0.52, 1]].forEach(([x, z, sz, t]) => person({ x, z, a: -Math.PI / 2 - 0.35, s: sz, r: ONGRASS, top: ["#e0356b", "#f2c94c"][t], trs: "#3d6fb5", shoe: "#f2f2ee", tail: t, lag: 0.2 + t * 0.15 }));
    [[-18, 43, FILMING, 3], [-6, 44, BACKROW, 5], [10, 43.4, BACKROW, 0], [24, 44, FILMING, 6]].forEach(([x, z, r, w], k) => person({ x, z, a: -Math.PI / 2, s: 0.96 + k * 0.012, r, top: WEAR[w][0], trs: WEAR[w][1], shoe: WEAR[w][2], tail: k % 2, lag: k * 0.2 }));
    for (let x = -22; x <= 28; x += 12) placed.push({ x, z: 43.5, r: 6 }); placed.push({ x: 41, z: 23, r: 6 });
    // round the fair: the queue at the ice cream van, somebody throwing at the coconuts and the man who runs it, the cake and tombola stalls, the bouncy castle
    const plain = (x, z, a, r, sz, w, tail, more) => person({ x, z, a, s: sz, r, top: WEAR[w][0], trs: WEAR[w][1], shoe: WEAR[w][2], tail, lag: (x * 0.37) % 3, ...more });
    const [vx, vz] = FAIR.van; plain(vx + 8, vz - 16, Math.PI / 2, IDLE[0], 0.97, 1, 1); plain(vx + 9.6, vz - 21.5, Math.PI / 2, IDLE[1], 0.6, 3, 0, { top: "#f2c94c" }); plain(vx + 7, vz - 27, Math.PI / 2, IDLE[2], 1.0, 6, 0);
    const [sx, sz2] = FAIR.shy; plain(sx + 3, sz2 + 18.5, -Math.PI / 2, THROWER, 0.95, 2, 0); plain(sx - 21, sz2 + 6, 0.3, IDLE[2], 0.98, 7, 0);
    const [kx, kz] = FAIR.cakes; plain(kx + 1, kz - 6, Math.PI / 2, IDLE[0], 0.94, 4, 1); plain(kx - 4, kz + 8.5, -Math.PI / 2, IDLE[1], 0.96, 0, 0);
    const [tx, tz] = FAIR.tombola; plain(tx + 2, tz - 6, Math.PI / 2, IDLE[2], 0.97, 5, 1);
    const [cx, cz] = FAIR.castle; plain(cx - 8, cz - 3, -1.2, BOUNCE, 0.6, 2, 1, { up: 6.9, hop: [Math.PI / 1.2, 3.6], top: "#e0356b", lag: 0 }); plain(cx + 9, cz + 5, -2.2, BOUNCE, 0.55, 5, 0, { up: 6.9, hop: [Math.PI / 1.2, 4.4], top: "#2fa84a", lag: 0.5 }); plain(cx - 17, cz - 24, Math.PI / 2 - 0.5, IDLE[1], 0.97, 3, 1);
    // keep the loose things off all of it
    for (const [x, z] of [FAIR.cakes, FAIR.tombola, FAIR.club, FAIR.shy]) placed.push({ x, z, r: 21 }); placed.push({ x: sx, z: sz2 + 14, r: 16 }, { x: cx, z: cz, r: 29 }, { x: cx - 12, z: cz - 24, r: 9 }, { x: cx + 8, z: cz - 22, r: 9 }); for (const d of [-22, -8, 6, 20]) placed.push({ x: vx + d, z: vz, r: 13 }); placed.push({ x: vx + 8, z: vz - 21, r: 9 });
    FOLK.view = { at: [4 * BIG, 14, -2 * BIG], from: [-44 * BIG, 46, 66 * BIG] };
  } else if (th === "match") {
    // THE COMPETITION (3.150, Dave: each level is "what is going on", and you should see it as you race).
    // Two areas, each a square of blue mats edged in red with two fighters in sparring gear, a referee and four corner judges with flags.
    // Area 1 is dead ahead of the start: you drive up to it between the people sitting watching, then all the way round it, past every judge's chair
    // and the table with the trophies. Area 2 is in the middle: you come down on it from the far corner and go round two sides. The podium is at the end of the last straight.
    const hx = 25, hz = 14.5, soft2 = new Geo(), mat = (x0, z0, x1, z1, c, y) => soft2.quad([x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0], [0, 1, 0], c);
    const kit = (o, hg, col) => { const M = (k, mat) => { const m = new T.Mesh(FOLK.kit[k], mat || W3.mShiny); m.userData.keep = true; m.userData.hi = FOLK.kit[k]; m.userData.lo = FOLK.kitL[k] || FOLK.kit[k]; m.matrixAutoUpdate = false; g.add(m); return m; }; o.guard = M(hg); o.gloves = [M(col + "g", FOLK.two), M(col + "g", FOLK.two)]; o.boots = [M(col + "b"), M(col + "b")]; o.bits = [o.guard, ...o.gloves, ...o.boots]; };
    if (!FOLK.kit) { const bl = "#1c3fc4"; FOLK.two = new T.MeshPhongMaterial({ vertexColors: true, shininess: 55, specular: "#5a5a5a", side: T.DoubleSide }); FOLK.kit = { headguard: t3Merge(PROPS.headguard.build()), headguard2: t3Merge(PROPS.headguard2.build()), rg: t3Merge(PROPS.glove.build()), bg: t3Merge(PROPS.glove.build(bl)), rb: t3Merge(PROPS.footguard.build(RED)), bb: t3Merge(PROPS.footguard.build(bl)) }; FOLK.kitL = {}; for (const k of ["rg", "bg", "rb", "bb"]) FOLK.kitL[k] = lowOf(FOLK.kit[k]); }      // (gloves and foot guards a long way off are plain rounded lumps of the same size and colour)
    const navy = { top: "#26305c", trs: "#1d2444", shoe: "#f2f1ec", suit: 1 };
    const chair = (x, z, a) => { const b = M4(x, 0, z, 0, -a), p = (q, c, ...m) => solid.push({ g: q, c, m: b.clone().multiply(M4(...m)) }); p(t3Box(3.2, 0.35, 3.4), "#2b2d38", 0.2, 4.0, 0); p(t3Box(0.35, 3.6, 3.4), "#2b2d38", -1.5, 6.6, 0); for (const i of [-1.3, 1.6]) for (const j of [-1.5, 1.5]) p(t3Box(0.25, 4, 0.25), "#9a9da8", i, 2, j); };
    // an area: o.ref = which side the referee stands (+1 = the +z side), o.lag = how far behind the other bout this one runs, o.judges = where the four chairs are, o.teller = which judge gets up in the joke
    const area = (cx, cz, o) => {
      mat(cx - hx - 2.6, cz - hz - 2.6, cx + hx + 2.6, cz + hz + 2.6, "#b3263a", 0.014); mat(cx - hx, cz - hz, cx + hx, cz + hz, "#2450b8", 0.02); for (const e of [-1, 1]) mat(cx + e * 6 - 0.25, cz - 1.8, cx + e * 6 + 0.25, cz + 1.8, "#f4f2ea", 0.026);
      kit(person({ x: cx - 6.3, z: cz, a: 0, s: 0.86, r: BLUE, belt: FBELT.black, bounce: 1, lead: 1, lag: o.lag }), "headguard", "b"); kit(person({ x: cx + 6.3, z: cz, a: Math.PI, s: 0.88, r: REDF, belt: FBELT.black, bounce: 1, lag: o.lag }), "headguard2", "r");
      person({ x: cx + (o.refX || 0), z: cz + o.ref * 9.5, a: -o.ref * Math.PI / 2 + (o.refA || 0), s: 0.92, r: o.ref > 0 ? REFR : REFR2, lag: o.lag, ...navy });
      o.judges.forEach(([x, z], n) => { const a = Math.atan2(cz - z, cx - x); chair(x, z, a); const j = person({ x, z, a, s: 0.9, r: n % 2 ? JUDGE2 : JUDGE, flags: 1, lag: o.lag, joke: n === o.teller ? teller(o.turn) : null, ...navy }); if (n === o.teller) FOLK.teller = j; placed.push({ x, z, r: 5 }); });
      for (let x = cx - hx; x <= cx + hx; x += 10) for (let z = cz - hz + 2; z <= cz + hz; z += 8.5) placed.push({ x, z, r: 7 });
    };
    // people sitting on the floor round an area, facing the middle of it. A few of the first group are the ones who stand up in the joke
    const bl = [FBELT.red, FBELT.green, FBELT.black, FBELT.blue, FBELT.yellow, FBELT.red, FBELT.blue, FBELT.white, FBELT.green, FBELT.yellow], SZ = [0.7, 0.62, 0.86, 0.75, 0.64, 0.8, 0.7, 0.66, 0.78, 0.6];
    let sn = 0; const sat = (list, cx, cz, lag, ups) => list.forEach(([x, z], k) => { const n = sn++; person({ x, z, a: Math.atan2(cz - z, cx - x), s: SZ[n % 10], r: SEATED, joke: ups && ups[k] != null ? UPS[ups[k]] : null, belt: bl[(n * 3) % 10], tail: n % 3 === 1, lag: lag + (n % 7) * 0.11 }); placed.push({ x, z, r: 4 }); });
    const C1 = [50, -30], C2 = [-10, 46];
    area(C1[0], C1[1], { ref: -1, refX: -11.5, refA: -0.35, lag: 0, judges: [[84.1, -6.4], [84.1, -53.6], [15.9, -53.6], [21, -1]], teller: 0, turn: -0.44 });
    area(C2[0], C2[1], { ref: 1, lag: 7.3, judges: [[24.1, 22.4], [-37, 23.5], [26, 59], [-44.1, 69.6]] });
    { const m = new T.Mesh(soft2.build(), W3.mFlat); m.scale.set(BIG, 1, BIG); g.add(m); }
    // either side of the way in to area 1 (the back row of the right-hand lot are the ones who cannot sit still)
    sat([[62, 6], [67.4, 6.4], [72.8, 6], [78.2, 6.5], [64.6, 11.8], [70, 11.4], [75.4, 12]], C1[0], C1[1], 0, { 4: 0, 5: 1, 6: 2 });
    sat([[38, 6], [32.6, 6.4], [27.2, 6], [35.4, 11.8], [30, 11.4]], C1[0], C1[1], 0);
    sat([[-20, 22.5], [-13.6, 23.6], [-7.2, 22.4], [-0.8, 23.4], [5.6, 22.6], [12, 23.5]], C2[0], C2[1], 7.3);
    for (let x = 22; x <= 80; x += 7) if (Math.abs(x - 50) > 9) for (const z of [5, 12]) placed.push({ x, z, r: 6 });
    // the officials' table on the far side of area 1, with the trophies on it, and two officials behind
    const tx = C1[0], tz = -63.5; solid.push({ g: t3Box(17, 6.2, 4.5), c: "#22305f", m: M4(tx, 3.1, tz) }, { g: t3Box(17.4, 0.3, 4.8), c: "#f2efe4", m: M4(tx, 6.3, tz) });
    for (const [x, k] of [[-5.6, 0.8], [-3.2, 1.15], [-0.8, 0.7], [4.6, 0.9]]) solid.push({ g: cyl(0.75 * k, 0.75 * k, 0.6 * k, 10), c: "#3a2616", m: M4(tx + x, 6.45 + 0.3 * k, tz + 0.7) }, { g: cyl(0.16 * k, 0.16 * k, 1.1 * k, 8), c: "#e8b32a", m: M4(tx + x, 6.45 + 1.1 * k, tz + 0.7) }, { g: cyl(0.3 * k, 0.8 * k, 1.5 * k, 12), c: "#f2c23a", m: M4(tx + x, 6.45 + 2.3 * k, tz + 0.7) });
    for (const x of [-4, 4.6]) { chair(tx + x, tz - 4.7, Math.PI / 2); person({ x: tx + x, z: tz - 4.7, a: Math.PI / 2, s: 0.9, r: CHAIRED, tail: x > 0, ...navy }); }
    placed.push({ x: tx - 5, z: tz - 1, r: 8 }, { x: tx + 5, z: tz - 1, r: 8 }); for (let x = -12; x <= 12; x += 4) placed.push({ x: tx + x, z: tz + 5.6, r: 4.5 });      // (no kit in front of the cloth: it hid the logos)
    { const m = new T.Mesh(new T.PlaneGeometry(17.02 * BIG, 6.2 * BIG), clothMat()); m.position.set(tx * BIG, 3.1 * BIG, (tz + 2.28) * BIG); g.add(m); }
    // a board on legs by each area, so that everybody knows where they should be
    { const sg = new Geo(), board = (x, z, a, v0) => { const b = M4(x, 0, z, 0, -a), c = Math.cos(a), sn2 = Math.sin(a), at = (u, y) => [(x + c * 0.36 - sn2 * u) * BIG, y * BIG, (z + sn2 * 0.36 + c * u) * BIG];
        solid.push({ g: t3Box(0.6, 6.4, 11), c: "#f4f1e8", m: b.clone().multiply(M4(0, 8.4, 0)) }, { g: t3Box(0.7, 0.5, 11.6), c: "#22305f", m: b.clone().multiply(M4(0, 11.8, 0)) }); for (const e of [-4.4, 4.4]) solid.push({ g: t3Box(0.5, 5.4, 0.5), c: "#8a8f9c", m: b.clone().multiply(M4(0, 2.7, e)) }, { g: t3Box(4, 0.4, 0.7), c: "#8a8f9c", m: b.clone().multiply(M4(0, 0.2, e)) });
        sg.quad(at(-5.2, 5.5), at(5.2, 5.5), at(5.2, 11.3), at(-5.2, 11.3), [c, 0, sn2], "#fff", [1, v0, 0, v0, 0, v0 + 0.5, 1, v0 + 0.5]); placed.push({ x, z, r: 6 }); };
      board(38, -9.4, Math.PI / 2, 0.5); board(-29.5, 17.5, -2.3, 0);
      FOLK.areaTex = FOLK.areaTex || canvasTex(512, 512, (c, w) => { c.fillStyle = "#f4f1e8"; c.fillRect(0, 0, w, w); c.textAlign = "center"; c.textBaseline = "middle"; c.font = "900 150px 'Trebuchet MS', Arial, sans-serif"; ["AREA 1", "AREA 2"].forEach((t, k) => { c.fillStyle = k ? "#b3263a" : "#22305f"; c.fillText(t, w / 2, 128 + k * 256 + 8, w - 50); }); });
      const m = new T.Mesh(sg.build(), FOLK.mArea || (FOLK.mArea = new T.MeshLambertMaterial({ map: FOLK.areaTex }))); g.add(m); }
    // the podium, at the end of the last straight: first in the middle, second on the left as you look at it, third on the right
    { const px = 81, pz = 66, face = Math.PI, P = [[0, 5.2, "#e8b32a", WINNER, 0.74, FBELT.red, 0], [-6.2, 3.6, "#c9ccd6", SECOND, 0.8, FBELT.blue, 1], [6.2, 2.4, "#b8733a", THIRD, 0.68, FBELT.green, 0]];
      for (const [dz, h, c, r, s, belt, tail] of P) { solid.push({ g: t3Box(6.4, h, 6), c: "#f4f1e8", m: M4(px, h / 2, pz + dz) }, { g: t3Box(0.3, Math.min(2.2, h - 0.6), 3.2), c, m: M4(px - 3.25, h / 2, pz + dz) }); person({ x: px, z: pz + dz, up: h, a: face, s, r, belt, tail, lag: dz * 0.1 }); }
      placed.push({ x: px, z: pz - 6, r: 6 }, { x: px, z: pz, r: 6 }, { x: px, z: pz + 6, r: 6 }); }
    // mums and dads on the benches round the walls, watching whichever area is nearer
    watchers([[115, -18, Math.PI, BENCHED], [115, -9, Math.PI, BENCHARMS], [115, 0, Math.PI, BENCHED], [42, -85, Math.PI / 2, BENCHED], [62, -85, Math.PI / 2, BENCHARMS], [-38, 85, -Math.PI / 2, BENCHED], [-30, 85, -Math.PI / 2, BENCHED], [-21, 85, -Math.PI / 2, BENCHARMS], [-115, -4, 0, BENCHED], [-115, 8, 0, BENCHED], [-115, 40, 0, BENCHARMS]], (x, z) => Math.hypot(x - C1[0], z - C1[1]) < Math.hypot(x - C2[0], z - C2[1]) ? C1 : C2, placed);
    // (the level select looks at area 1 from behind the people sitting on the right; jokeFrom and jokeAt = how far the camera and its aim move over to them for the joke)
    FOLK.view = { at: [C1[0] * BIG, 3, (C1[1] + 10) * BIG], from: [(C1[0] + 46) * BIG, 50, (C1[1] + 86) * BIG], jokeFrom: [-66, -5, -20], jokeAt: [46, 21, 37] };
  }
}
// the people standing round the area when they should be sitting (the "crowd" extra in d.js). Each answers to want / stand(k) as the old figures did:
// told to sit, they get down on the floor; at the start of a race they are back on their feet
const SITDOWN = line([[0, 0.45, "squat"], [0.5, 0.45, "floor"], [9e6, 0.1, "ease"]], 1e7);
const STANDING = [line([[0, 0.3, "ease"]], 9), line([[0, 0.4, "ready"], [2.6, 0.4, "peer"], [6.4, 0.4, "ready"]], 9), line([[0, 0.4, "ready"], [POINT + 0.4, 0.3, "cheer"], [POINT + 2.4, 0.4, "ready"]], BOUT), line([[0, 0.4, "ease"], [4.2, 0.4, "peer"], [7.6, 0.4, "ease"]], 11)];
function crowdFolk() {
  const C = FUN.crowd; if (!C) return;
  const LOOK = [[FBELT.yellow, "#c9a14e", 1], [FBELT.green, "#3a2517", 0], [FBELT.red, "#8d8d92", 1], [FBELT.blue, "#1f1a18", 0]];
  C.list = C.spots.map(q => { const L = LOOK[q.n], up = STANDING[q.n], o = person({ x: q.x / BIG, z: q.z / BIG, a: q.a, s: [0.98, 1.0, 0.95, 1.02][q.n], r: up, belt: L[0], hair: L[1], tail: L[2], lag: q.n * 1.3 }), lag = o.lag;
    return { o, want: 1, k: 1, stand(k) { if (k < 1 && o.r !== SITDOWN) { o.r = SITDOWN; o.lag = FOLK.t; } else if (k >= 1 && o.r !== up) { o.r = up; o.lag = lag; } this.k = k; } }; });
}
// the boards at the display: whole in the holder's hands, in two bits flying off when it is hit, gone until the next one is held up
function stepBoards(dt) {
  for (const b of FOLK.boards) {
    const t = ((FOLK.t % DEMO) + DEMO) % DEMO, u = t - b.snap, held = t < b.snap || t >= b.next, fly = u >= 0 && u < 1.25;
    b.h.forEach((m, k) => { const e = k ? 1 : -1; m.visible = held || fly; if (held) { m.position.set(b.x, b.y, b.z + e * 0.85 * BIG); m.rotation.set(0, 0, 0); } else if (fly) { m.position.set(b.x + b.dir * u * (5 + k * 2.5) * BIG, Math.max(0.3 * BIG, b.y + (2.6 * u - 9.5 * u * u) * BIG), b.z + e * (0.85 + u * (4.2 + k)) * BIG); m.rotation.set(u * 7 * e, u * 5, u * 4 * e); } });
    // the shout and the crack, if you are near enough to hear
    if (b.was < 0 && u >= 0 && G.state === "race" && !P.auto && Math.hypot(P.x - b.x, P.z - b.z) < 150) { voice(b.dir > 0 && b.snap < 5 ? "gs-m-kihap" : "gs-f-kihap", 0.45); hiss(0.07, 0.22, 1500); }
    b.was = u;
  }
}
// a plain rounded lump the size and main colour of a detailed shape, for when it is too far off to tell
function lowOf(geo) {
  geo.computeBoundingBox(); const b = geo.boundingBox, c = geo.attributes.color, n = {}; let best = null, most = 0;
  for (let i = 0; i < c.count; i++) { const k = [c.getX(i), c.getY(i), c.getZ(i)].map(v => Math.round(v * 20)).join(","); n[k] = (n[k] || 0) + 1; if (n[k] > most) { most = n[k]; best = i; } }
  const g = new T.SphereGeometry(0.52, 8, 6).scale(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z).translate((b.max.x + b.min.x) / 2, (b.max.y + b.min.y) / 2, (b.max.z + b.min.z) / 2), col = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < col.length; i += 3) { col[i] = c.getX(best); col[i + 1] = c.getY(best); col[i + 2] = c.getZ(best); } g.setAttribute("color", new T.BufferAttribute(col, 3)); g.deleteAttribute("uv"); return g;
}
// the navy cloth on the officials' table, as on the top table in the Grading Simulator: UK council on the left, the school in the middle, International council on the right.
// The pictures are the simulator's own (MT_LOGOS in the app), so there is only one copy of them. Made once
function clothMat() {
  return FOLK.cloth || (FOLK.cloth = logoMat(1024, 373, (c, L, W, H) => { const q = c.createLinearGradient(0, 0, 0, H); q.addColorStop(0, "#0a2182"); q.addColorStop(1, "#051970"); c.fillStyle = q; c.fillRect(0, 0, W, H);
    badgeOn(c, L.L, 175, H / 2, 130); badgeOn(c, L.R, W - 175, H / 2, 130); if (L.M) { const h = 380 * L.M.height / L.M.width; c.drawImage(L.M, W / 2 - 190, H / 2 - h / 2, 380, h); } }));
}
// the simulator's two white roll-up banners (drawBanner there), one each side of the display at the fair: International council, the tenets, UK council; and the school, the tenets, UK council
function rollMat(school) {
  const k = school ? "rollK" : "rollC"; return FOLK[k] || (FOLK[k] = logoMat(512, 1536, (c, L, W, H) => { const u = W / 19, x = W / 2; c.fillStyle = "#fdfdfd"; c.fillRect(0, 0, W, H);
    if (!school) badgeOn(c, L.R, x, 9 * u, 6.9 * u); else if (L.M) { const d = t3Canvas(L.M.width, L.M.height, (e, w, h) => { e.drawImage(L.M, 0, 0); e.globalCompositeOperation = "source-in"; e.fillStyle = "#16161a"; e.fillRect(0, 0, w, h); }); c.drawImage(d, x - 8.4 * u, 3.6 * u, 16.8 * u, 16.8 * u * d.height / d.width); }
    c.fillStyle = "#33333a"; c.font = "800 " + 1.95 * u + "px 'Trebuchet MS', Arial, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; ["COURTESY", "INTEGRITY", "PERSEVERANCE", "SELF-CONTROL", "INDOMITABLE SPIRIT"].forEach((t, i) => c.fillText(t, x, (21 + i * 3.2) * u, 18 * u)); badgeOn(c, L.L, x, 45.8 * u, 6.6 * u); }));
}
function badgeOn(c, i, x, y, r) { if (!i) return; c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); c.drawImage(i, x - r * 1.02, y - r * 1.02, r * 2.04, r * 2.04); c.restore(); }
// a picture with the club logos on it: painted at once, and again as each logo arrives
function logoMat(W, H, draw) {
  const L = {}, paint = c => { c.imageSmoothingQuality = "high"; draw(c, L, W, H); }, tex = canvasTex(W, H, paint), ctx = tex.image.getContext("2d"); let src = {}; try { src = HOST && HOST.MT_LOGOS ? HOST.MT_LOGOS() : {}; } catch (e) {}
  for (const k in src) { const i = new Image(); i.onload = () => { L[k] = i; paint(ctx); tex.needsUpdate = true; }; i.src = src[k]; }
  return new T.MeshLambertMaterial({ map: tex });
}
// grown-ups in everyday clothes sitting on the long benches: [x, z, which way they face, what they do]. Each turns their head to what "at" says they are watching
const WEAR = [["#3d6fb5", "#2b2f3a", "#f2f2ee"], ["#c94f4f", "#3a3f4d", "#22232b"], ["#5a8f5c", "#53463a", "#f2f2ee"], ["#e0a13a", "#2b3d5c", "#7a4a2a"], ["#7d5ba6", "#2b2f3a", "#22232b"], ["#d9d5c8", "#4a5568", "#f2f2ee"], ["#2f8f8f", "#3a3f4d", "#22232b"], ["#b5533c", "#2b2f3a", "#f2f2ee"]];
function watchers(list, at, placed) {
  list.forEach(([x, z, a, r, s, tail], n) => { const w = WEAR[n % 8], t = at(x, z), tw = angDiff(Math.atan2(t[1] - z, t[0] - x), a) * 0.7; person({ x, z, a, s: s || [0.96, 1.0, 0.94, 0.97, 0.95, 0.98, 0.99, 0.94][n % 8], r, top: w[0], trs: w[1], shoe: w[2], tail: tail == null ? n % 2 : tail, lag: n * 0.13, look: () => tw }); placed.push({ x: x + Math.cos(a) * 3, z: z + Math.sin(a) * 3, r: 6 }); });
}
// what the official says, in a speech bubble over his head
function sayIt(cam) {
  const el = $("say"), t = FOLK.jt, on = FOLK.joke && t > SAY[0] && t < SAY[1]; if (el.classList.contains("on") !== on) el.classList.toggle("on", on); if (!on) return;
  const o = FOLK.teller, p = FV.p.set(o.x + Math.cos(o.a) * 2.6 * o.s, 18.6 * o.s, o.z + Math.sin(o.a) * 2.6 * o.s).project(cam), w = innerWidth, x = (p.x + 1) / 2 * w, y = (1 - p.y) / 2 * innerHeight, h = el.offsetWidth / 2, side = w > innerHeight ? $("title").querySelector("b").getBoundingClientRect().right + 12 + h : 0, c = clamp(Math.max(x, side), h + 8, w - h - 8);      // (beside the title on a phone held sideways)
  el.style.transform = "translate(" + Math.round(c - h) + "px," + Math.round(y - el.offsetHeight - 13) + "px)"; el.style.setProperty("--tip", Math.round(clamp(x - c + h, 18, h * 2 - 18)) + "px");
}
// just before the picture is drawn: work out everybody the camera can see
function drawFolk(cam, dt) {
  if (W3.wheel) W3.wheel.rotation.x += dt * 0.16;      // the big wheel at the fair goes round
  FOLK.joke = G.state === "menu" && !!FOLK.teller; FOLK.jt = FOLK.joke ? Math.min(JOKE - 0.01, FOLK.jt + dt) : JOKE - 0.01; if (FUN.kick) for (const m of [FUN.kick.k.g, FUN.kick.thigh, FUN.kick.shin, FUN.kick.knee, FUN.kick.foot, FUN.kick.sh]) m.visible = !FOLK.joke; if (!FOLK.m) return; FOLK.t += dt; for (const k in FOLK.m) FOLK.m[k].count = 0; if (!FOLK.all.length) return;
  // the class shout on their fourth punch, if you are driving past
  if (TR.def.folk === "class") { const t = FOLK.t % DRILL.end; if (FOLK.was < 5.35 && t >= 5.35 && G.state === "race" && !P.auto && Math.hypot(P.x + 17 * BIG, P.z - 40 * BIG) < 215) { voice("gs-m-kihap", 0.5); voice("gs-f-kihap", 0.5); } FOLK.was = t; }
  cam.updateMatrixWorld(); FOLK.fr.setFromProjectionMatrix(FOLK.pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); FOLK.n = 0;
  for (const o of FOLK.all) {
    const t = FOLK.joke && o.joke ? FOLK.jt : FOLK.t - o.lag, w = Math.cos(o.a) * o.s, near = Math.hypot(cam.position.x - o.x, cam.position.z - o.z); FOLK.sp.center.set(o.x + (o.r === DRILL ? 11 * w : 0), 7 * BIG, o.z); FOLK.sp.radius = (o.r === DRILL ? 20 : 11) * BIG;
    const see = near > 4 * BIG && FOLK.fr.intersectsSphere(FOLK.sp); if (o.bits) for (const b of o.bits) b.visible = see; o.far = near > 120; if (see) { FOLK.n++; folkDraw(o, t, o.bits ? 0 : near > 150 ? 2 : near > 72 ? 1 : 0); }
  }
  sayIt(cam); stepBoards(dt);
  for (const k in FOLK.m) { const m = FOLK.m[k]; m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
}
