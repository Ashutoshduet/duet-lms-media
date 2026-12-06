// Maths lab, batch 15: a rectangular sheet 18 cm × 12 cm folded so that its short side lies along its long side, cut
// into a 12 cm square and a 6 cm strip, and the strip folded and cut into two 6 cm squares (Class 6, Playing with
// Constructions: squares inside a rectangle); and towers of cubes standing in front of an upright grid board, one tower
// of y cubes at each whole-number x with x + y = 6, whose tops lie on one straight thread (Class 9, Two Variables, One Line).
// Flat pieces are drawn in (u, v) on the table: u to the right, v away from the student (world x = u, z = -v).
import * as THREE from 'three';
import { Item } from './apparatus.js';
import { canvasTex } from './mats.js';
import { paper, ink, flat, outline, dashed, ease, lerp, clamp01, board, topLabel } from './mathlab2.js';

const at3 = (it, Y) => (u, v, up = 0.02) => it.g.localToWorld(new THREE.Vector3(u, Y + up, -v));
const arc = (k, h) => Math.sin(Math.PI * clamp01(k)) * h;

// ------------------------------------------------------------------ a sheet 18 cm × 12 cm: fold, cut, a square and two small squares
export function squareFold(o = {}) {
  const it = new Item('msquarefold', { ...o, name: o.name || { en: 'A rectangular sheet of paper (18 cm × 12 cm), a ruler and scissors', hi: 'काग़ज़ की एक आयताकार शीट (18 cm × 12 cm), एक रूलर और कैंची', hg: 'Kaagaz ki ek rectangular sheet (18 cm × 12 cm), ek ruler aur kainchi' } });
  const Y = 0.003, S = 0.01, O = [-0.115, -0.07]; // 1 cm; the sheet's near left corner
  it.g.add(board(-0.2, -0.12, 0.2, 0.12, '#b98a5a'));
  const FRONT = 0x6fb8e6, BACK = 0xfbfaf4;
  const two = (pts, y = 0) => { // a piece of paper: coloured on top, white underneath (edges are drawn separately)
    const g = new THREE.Group();
    g.add(flat(pts, paper(FRONT, { side: THREE.FrontSide }), y));
    g.add(flat(pts, paper(BACK, { side: THREE.BackSide }), y));
    return g;
  };
  const edge = (parent, pts, y = 0.0002) => { const l = outline(pts, ink(0x3d5566), y, true); parent.add(l); return l; };
  const P = (x, y) => [x * S, y * S];
  // a triangle of paper that turns over the crease a → b (k: 0 flat, 1 folded over)
  const flap = (parent, tri, a, b, lift, base, whole) => { // base: the fixed part; whole: the unfolded piece in one sheet (no seam, no shadow line)
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], d = [b[0] - a[0], b[1] - a[1]], L = Math.hypot(d[0], d[1]); d[0] /= L; d[1] /= L;
    const th = Math.atan2(d[1], d[0]), nz = [Math.sin(th), -Math.cos(th)];
    const loc = (p) => { const q = [p[0] - mid[0], p[1] - mid[1]]; return [q[0] * d[0] + q[1] * d[1], -(q[0] * nz[0] + q[1] * nz[1])]; };
    const outer = new THREE.Group(); outer.position.set(mid[0], lift, -mid[1]); outer.rotation.y = th; parent.add(outer);
    const inner = new THREE.Group(); outer.add(inner); inner.add(two(tri.map(loc))); const fe = edge(inner, tri.map(loc), 0.0003); fe.visible = false;
    const c = [(tri[0][0] + tri[1][0] + tri[2][0]) / 3, (tri[0][1] + tri[1][1] + tri[2][1]) / 3], b0 = -loc(c)[1];
    const sign = -Math.sign(b0);
    const crease = dashed([a, b], 0x24506e, lift + 0.0006, 0.004); crease.visible = false; parent.add(crease);
    return { set: (k) => { inner.rotation.x = sign * Math.PI * ease(clamp01(k)); fe.visible = k > 0.01; const flat0 = k <= 0.001; whole.visible = flat0; base.visible = !flat0; outer.visible = !flat0; if (k > 0.98) crease.visible = true; }, crease };
  };
  const sheet = new THREE.Group(); sheet.position.set(O[0], Y, -O[1]); it.g.add(sheet);
  // the 12 cm square: a fixed half and a flap over the crease from (0, 0) to (12, 12)
  const big = new THREE.Group(); sheet.add(big);
  const bigBase = two([P(0, 0), P(12, 0), P(12, 12), P(11.94, 12), P(0, 0.06)]); big.add(bigBase); // a hair past the crease, so no seam shows
  const bigWhole = two([P(0, 0), P(12, 0), P(12, 12), P(0, 12)]); big.add(bigWhole);
  const bigFlap = flap(big, [P(0, 0), P(0, 12), P(12, 12)], P(0, 0), P(12, 12), 0.0012, bigBase, bigWhole);
  // the 6 cm strip: its top square, and its bottom square made of a fixed triangle and a flap
  const strip = new THREE.Group(); sheet.add(strip);
  const top = new THREE.Group(); strip.add(top); top.add(two([P(12, 6), P(18, 6), P(18, 12), P(12, 12)]));
  const low = new THREE.Group(); strip.add(low); const lowBase = two([P(12, 0), P(12.06, 0), P(18, 5.94), P(18, 6), P(12, 6)]); low.add(lowBase);
  const lowWhole = two([P(12, 0), P(18, 0), P(18, 6), P(12, 6)]); low.add(lowWhole);
  const lowFlap = flap(low, [P(12, 0), P(18, 0), P(18, 6)], P(12, 0), P(18, 6), 0.0012, lowBase, lowWhole);
  // the edges of the pieces as they are now: the whole sheet, then the square and the strip, then the strip's two squares
  const E = { sheet: edge(sheet, [P(0, 0), P(18, 0), P(18, 12), P(0, 12)]), big: edge(big, [P(0, 0), P(12, 0), P(12, 12), P(0, 12)]),
    strip: edge(strip, [P(12, 0), P(18, 0), P(18, 12), P(12, 12)]), top: edge(top, [P(12, 6), P(18, 6), P(18, 12), P(12, 12)]), low: edge(low, [P(12, 0), P(18, 0), P(18, 6), P(12, 6)]) };
  const edges = (stage) => { E.sheet.visible = stage === 0; E.big.visible = stage > 0; E.strip.visible = stage === 1; E.top.visible = stage === 2; E.low.visible = stage === 2; };
  // pencil lines where the scissors cut
  const cut1 = dashed([P(12, -0.6), P(12, 12.6)], 0xc0392b, 0.0032, 0.003); sheet.add(cut1);
  const cut2 = dashed([P(11.4, 6), P(18.6, 6)], 0xc0392b, 0.0032, 0.003); strip.add(cut2);
  const STRIP = 0.045, TOP = [0.0, 0.03]; // how far the strip and then its top square are moved apart
  it.fold = (which, k) => (which === 'big' ? bigFlap : lowFlap).set(k);
  it.cutLine = (which, on) => { (which === 1 ? cut1 : cut2).visible = on; };
  // pieces move apart after a cut (k: 0 → 1); join brings them back into the rectangle (k: 0 → 1)
  it.slide = (which, k) => { const e = ease(clamp01(k));
    if (which === 'strip') { edges(1); strip.position.set(STRIP * e, arc(e, 0.012), 0); }
    else { edges(2); top.position.set(TOP[0] * e, arc(e, 0.012), -TOP[1] * e); } };
  it.join = (k) => { const e = ease(clamp01(k)); strip.position.set(STRIP * (1 - e), arc(e, 0.01), 0); top.position.set(TOP[0] * (1 - e), arc(e, 0.008), -TOP[1] * (1 - e)); };
  it.reset = () => { bigFlap.set(0); lowFlap.set(0); bigFlap.crease.visible = false; lowFlap.crease.visible = false; cut1.visible = false; cut2.visible = false; strip.position.set(0, 0, 0); top.position.set(0, 0, 0); edges(0); };
  const W = at3(it, Y);
  const sx = () => strip.position.x, tv = () => -top.position.z;
  it.at = (q) => {
    const c = (x, y, up = 0.01) => W(O[0] + x * S, O[1] + y * S, up);
    if (q === 'long') return c(9, -1.6);
    if (q === 'short') return c(-2.2, 6);
    if (q === 'big') return c(6, 6);
    if (q === 'bigLow') return c(8.2, 3.6);
    if (q === 'bigTop') return c(6, 13.5);
    if (q === 'bigSide') return c(-2.2, 6);
    if (q === 'strip') return W(O[0] + 15 * S + sx(), O[1] + 6 * S, 0.01);
    if (q === 'stripW') return W(O[0] + 15 * S + sx(), O[1] - 1.6 * S, 0.01);
    if (q === 'stripTop') return W(O[0] + 15 * S + sx(), O[1] + 9 * S + tv(), 0.01);
    if (q === 'stripLow') return W(O[0] + 15 * S + sx(), O[1] + 3 * S, 0.01);
    if (q === 'above') return c(9, 14);
    return c(9, 6);
  };
  it.reset();
  it.noGrab = true; it.height = 0.01; it.radius = 0.2; it.grabY = 0.005; return it;
}

// ------------------------------------------------------------------ towers of cubes for x + y = 6 in front of an upright grid board
export function lineTowers(o = {}) {
  const it = new Item('mlinetowers', { ...o, name: o.name || { en: 'Unit cubes, a grid board and a thread', hi: 'इकाई घन (unit cubes), एक ग्रिड बोर्ड और एक धागा', hg: 'Unit cubes, ek grid board aur ek dhaaga' } });
  const Y = 0.003, U = 0.022, BV = 0.03; // cube size; the board stands at v = BV
  const uOf = (x) => (x - 3) * U, hOf = (y) => Y + y * U;
  it.g.add(board(-0.17, -0.09, 0.17, 0.1, '#b98a5a'));
  // the grid board: x from -1.4 to 7.4, y from 0 to 7.6
  const XA = -1.4, XB = 7.4, YB = 7.6, BW = (XB - XA) * U, BH = YB * U;
  const px = 1100, ph = Math.round((px * YB) / (XB - XA));
  const tex = canvasTex(px, ph, (x, Wc, Hc) => {
    const gx = (v) => ((v - XA) / (XB - XA)) * Wc, gy = (v) => Hc - (v / YB) * Hc;
    x.fillStyle = '#fbfbf6'; x.fillRect(0, 0, Wc, Hc);
    x.strokeStyle = '#b9c7d4'; x.lineWidth = 2;
    for (let i = -1; i <= 7; i++) { x.beginPath(); x.moveTo(gx(i), 0); x.lineTo(gx(i), Hc); x.stroke(); }
    for (let j = 1; j <= 7; j++) { x.beginPath(); x.moveTo(0, gy(j)); x.lineTo(Wc, gy(j)); x.stroke(); }
    x.strokeStyle = '#26303a'; x.lineWidth = 6; x.beginPath(); x.moveTo(gx(0), Hc); x.lineTo(gx(0), 6); x.stroke();
    x.fillStyle = '#1d2630'; x.font = '700 44px sans-serif'; x.textAlign = 'right'; x.textBaseline = 'middle';
    for (let j = 1; j <= 7; j++) x.fillText(String(j), gx(-0.62), gy(j));
    x.font = 'italic 700 58px serif'; x.textAlign = 'left'; x.fillText('y', gx(0) + 14, gy(7.35));
  });
  const bd = new THREE.Mesh(new THREE.PlaneGeometry(BW, BH), new THREE.MeshBasicMaterial({ map: tex }));
  bd.position.set(uOf((XA + XB) / 2), Y + BH / 2, -BV); it.g.add(bd);
  const back = new THREE.Mesh(new THREE.BoxGeometry(BW + 0.006, BH + 0.004, 0.006), new THREE.MeshStandardMaterial({ color: 0x6b4a2f, roughness: 0.7 }));
  back.position.set(bd.position.x, Y + BH / 2, -BV - 0.0035); it.g.add(back);
  // x numbers lying on the table in front of each tower, and the x axis along the foot of the board
  for (let i = 0; i <= 7; i++) { const l = topLabel(String(i), 0.022, 0.016, '#1d2630', 0); l.position.set(uOf(i), Y + 0.0006, -(BV - U - 0.011)); it.g.add(l); }
  const xl = topLabel('x', 0.03, 0.02, '#1d2630', 0); xl.position.set(uOf(7.9), Y + 0.0006, -(BV - U - 0.011)); it.g.add(xl);
  const axis = new THREE.Mesh(new THREE.BoxGeometry(BW, 0.0016, 0.0016), new THREE.MeshBasicMaterial({ color: 0x26303a })); axis.position.set(bd.position.x, Y + 0.0008, -BV + 0.001); it.g.add(axis);
  // cubes: tower x holds 6 - x cubes
  const geo = new THREE.BoxGeometry(U * 0.97, U * 0.97, U * 0.97);
  const edges = new THREE.EdgesGeometry(geo);
  const COLS = [0xe2574c, 0xf0a63a, 0xe9cf3d, 0x5cb85c, 0x3fa7d6, 0x7b6fd6, 0xc861b0];
  const towers = [];
  for (let x = 0; x <= 6; x++) {
    const list = [];
    for (let j = 0; j < 6 - x; j++) {
      const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: COLS[x], roughness: 0.5 }));
      m.add(new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: 0x1b1b1b, transparent: true, opacity: 0.35 })));
      m.visible = false; it.g.add(m); list.push(m);
    }
    towers.push(list);
  }
  const home = (x, j) => [uOf(x), hOf(j) + U / 2, -(BV - U / 2 - 0.001)];
  const put = (m, p, lift = 0) => m.position.set(p[0], p[1] + lift, p[2]);
  // points on the board
  const dotGeo = new THREE.SphereGeometry(0.0042, 16, 12);
  const dotAt = (x, y, c) => { const d = new THREE.Mesh(dotGeo, new THREE.MeshStandardMaterial({ color: c, roughness: 0.4, emissive: c, emissiveIntensity: 0.25 })); d.position.set(uOf(x), hOf(y), -BV + 0.004); d.visible = false; it.g.add(d); return d; };
  const dots = [0, 1, 2, 3, 4, 5, 6].map((x) => dotAt(x, 6 - x, 0xb3122e));
  const odd = dotAt(2, 3, 0x1d2630), half = dotAt(2.5, 3.5, 0x1e8a4a);
  // the thread from (-0.4, 6.4) to (6, 0), a little in front of the board
  const A = [-0.4, 6.4], B = [6, 0];
  const th = new THREE.Mesh(new THREE.CylinderGeometry(0.0013, 0.0013, 1, 8), new THREE.MeshStandardMaterial({ color: 0xb3122e, roughness: 0.5 }));
  th.visible = false; it.g.add(th);
  const thread = (k) => {
    const e = ease(clamp01(k)); th.visible = e > 0.01; if (!th.visible) return;
    const p0 = new THREE.Vector3(uOf(A[0]), hOf(A[1]), -BV + 0.006), p1 = new THREE.Vector3(uOf(lerp(A[0], B[0], e)), hOf(lerp(A[1], B[1], e)), -BV + 0.006);
    const d = p1.clone().sub(p0); th.scale.set(1, d.length(), 1); th.position.copy(p0).addScaledVector(d, 0.5);
    th.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  };
  const SIDE = [uOf(8.4), Y + U / 2, -(BV - U / 2 - 0.001) + 0.03]; // where a cube taken off is put down
  // towers rise one cube at a time, tower 0 first (k: 0 → 1)
  it.build = (k) => { const n = 21; let q = 0;
    towers.forEach((list, x) => list.forEach((m, j) => { const e = ease(clamp01(k * (n * 0.5 + 1.5) - q * 0.5)); q++; m.visible = e > 0; put(m, home(x, j), (1 - e) * 0.05); })); };
  it.mark = (k) => { dots.forEach((d, i) => { d.visible = k * 7 > i; }); };
  it.thread = thread;
  // take the top cube off tower 2 and put it beside the board (k: 0 → 1), or back (k: 1 → 0)
  it.takeTop = (k) => { const m = towers[2][3], e = ease(clamp01(k)), h = home(2, 3);
    m.position.set(lerp(h[0], SIDE[0], e), lerp(h[1], SIDE[1], e) + arc(e, 0.05), lerp(h[2], SIDE[2], e)); odd.visible = e > 0.98; };
  it.showHalf = (on) => { half.visible = on; };
  // lift every tower away, so that only the points on the board are left (k: 0 → 1)
  it.clear = (k) => { let q = 0; towers.forEach((list, x) => list.forEach((m, j) => { const e = ease(clamp01(k * 1.6 - x * 0.1)); q++; put(m, home(x, j), e * 0.14); m.visible = e < 0.98; })); };
  it.reset = () => { towers.forEach((list) => list.forEach((m) => { m.visible = false; })); dots.forEach((d) => { d.visible = false; }); odd.visible = false; half.visible = false; thread(0); };
  it.at = (q) => {
    const m = /^p(-?[\d.]+),(-?[\d.]+)$/.exec(q);
    if (m) return it.g.localToWorld(new THREE.Vector3(uOf(+m[1]), hOf(+m[2]), -BV + 0.01));
    if (q === 'side') return it.g.localToWorld(new THREE.Vector3(SIDE[0], SIDE[1] + 0.02, SIDE[2]));
    if (q === 'top') return it.g.localToWorld(new THREE.Vector3(uOf(3.5), hOf(7.9), -BV + 0.01));
    return it.g.localToWorld(new THREE.Vector3(uOf(3), hOf(3), -BV + 0.01));
  };
  it.reset();
  it.noGrab = true; it.height = 0.18; it.radius = 0.18; it.grabY = 0.01; return it;
}
