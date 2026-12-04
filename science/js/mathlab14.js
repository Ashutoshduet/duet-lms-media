// Maths lab, batch 14: a light stick marked 0 to 12 resting on a wedge, with one coin on each data value (Class 8,
// Tales by Dots and Lines: the stick balances only when the wedge is under the mean), and algebra tiles x², x and 1
// that make a rectangle for x² + 5x + 6 (Class 10, Quadratic Equations: the sides x + 3 and x + 2 are its factors).
// Flat pieces are drawn in (u, v) on the table: u to the right, v away from the student (world x = u, z = -v).
import * as THREE from 'three';
import { Item } from './apparatus.js';
import { canvasTex } from './mats.js';
import { ease, lerp, clamp01, board } from './mathlab2.js';

const at3 = (it, Y) => (u, v, up = 0.02) => it.g.localToWorld(new THREE.Vector3(u, Y + up, -v));
const arc = (k, h) => Math.sin(Math.PI * clamp01(k)) * h;

// ------------------------------------------------------------------ a light stick on a wedge, coins on the data values
export function meanBalance(o = {}) {
  const it = new Item('mmeanbalance', { ...o, name: o.name || { en: 'Balancing stick and coins', hi: 'संतुलन की डंडी और सिक्के', hg: 'Balance wali dandi aur sikke' } });
  const Y = 0.003, UNIT = 0.024, L = 13 * UNIT, T = 0.005, D = 0.034, R = 0.024, H = 1.5 * R;
  const uOf = (m) => (m - 6) * UNIT;
  it.g.add(board(-0.2, -0.09, 0.2, 0.1, '#b98a5a'));
  // the wedge: a triangular prism, its edge along v
  const wg = new THREE.CylinderGeometry(R, R, 0.05, 3); wg.rotateX(-Math.PI / 2);
  const wedge = new THREE.Mesh(wg, new THREE.MeshStandardMaterial({ color: 0x6b4a2f, roughness: 0.6 }));
  wedge.position.y = Y + R / 2; it.g.add(wedge);
  // the stick turns about the top edge of the wedge
  const pivot = new THREE.Group(); pivot.position.y = Y + H; it.g.add(pivot);
  const stick = new THREE.Group(); pivot.add(stick);
  const sm = new THREE.Mesh(new THREE.BoxGeometry(L, T, D), new THREE.MeshStandardMaterial({ color: 0xf3e2b3, roughness: 0.6 })); sm.position.y = T / 2; stick.add(sm);
  const tex = canvasTex(1300, 136, (x, W, Hc) => {
    x.fillStyle = '#f3e2b3'; x.fillRect(0, 0, W, Hc); x.strokeStyle = '#2a2a2a'; x.fillStyle = '#1d2630'; x.textAlign = 'center'; x.textBaseline = 'top';
    x.font = '700 62px sans-serif';
    for (let m = 0; m <= 12; m++) { const px = ((m + 0.5) / 13) * W; x.lineWidth = 5; x.beginPath(); x.moveTo(px, Hc); x.lineTo(px, Hc - 44); x.stroke(); x.fillText(String(m), px, 4); }
  });
  const top = new THREE.Mesh(new THREE.PlaneGeometry(L, D), new THREE.MeshBasicMaterial({ map: tex })); top.rotation.x = -Math.PI / 2; top.position.y = T + 0.0003; stick.add(top);
  // coins, one on each value
  const coinGeo = new THREE.CylinderGeometry(0.0095, 0.0095, 0.003, 28);
  const coins = [0, 1, 2, 3].map(() => { const c = new THREE.Mesh(coinGeo, new THREE.MeshStandardMaterial({ color: 0xd9a93a, metalness: 0.6, roughness: 0.35 })); c.visible = false; stick.add(c); return c; });
  const st = { marks: [2, 3, 4, 7], f: 6, ang: 0, shown: 0 };
  const putCoin = (i, mark, lift = 0) => { coins[i].position.set(uOf(mark), T + 0.0018 + lift, 0.0075); }; // on the ticks, so the numbers stay readable
  it.setF = (f) => { st.f = f; pivot.position.x = uOf(f); wedge.position.x = uOf(f); stick.position.x = -uOf(f); };
  it.setAngle = (a) => { st.ang = a; pivot.rotation.z = a; };
  it.angle = () => st.ang; it.fulcrum = () => st.f;
  // the angle at which the heavier end touches the table (0 when the turning effects cancel)
  it.target = () => {
    const tq = st.marks.slice(0, st.shown).reduce((s, m) => s + (m - st.f), 0);
    if (Math.abs(tq) < 1e-6) return 0;
    const arm = tq > 0 ? uOf(12.5) - uOf(st.f) : uOf(st.f) - uOf(-0.5);
    return -Math.sign(tq) * Math.asin(Math.min(1, H / arm));
  };
  // coins drop onto their marks one after another (k: 0 → 1)
  it.drop = (k) => { st.shown = 4; coins.forEach((c, i) => { const e = ease(clamp01(k * 4 - i * 0.9)); c.visible = e > 0; putCoin(i, st.marks[i], (1 - e) * 0.05); }); };
  // coin i slides along the stick to a new mark
  it.slideCoin = (i, from, to, k) => { const e = ease(clamp01(k)); putCoin(i, lerp(from, to, e), arc(e, 0.02)); if (k >= 1) st.marks[i] = to; };
  it.marks = () => st.marks.slice();
  it.reset = () => { st.marks = [2, 3, 4, 7]; st.shown = 0; coins.forEach((c) => { c.visible = false; }); it.setF(6); it.setAngle(0); };
  const W = at3(it, Y);
  it.at = (q) => {
    if (q === 'wedge') return W(uOf(st.f), 0.03, 0.0);
    if (q === 'left') return W(uOf(2), 0.0, H + 0.03);
    if (q === 'right') return W(uOf(9), 0.0, H + 0.03);
    if (q === 'top') return W(0, 0.0, H + 0.08);
    const m = /^c(\d)$/.exec(q); if (m) return coins[+m[1]].getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.01, 0));
    return W(0, 0, H);
  };
  it.reset();
  it.noGrab = true; it.height = 0.05; it.radius = 0.2; it.grabY = 0.01; return it;
}

// ------------------------------------------------------------------ algebra tiles for x² + 5x + 6, made into the rectangle (x + 3)(x + 2)
export function factorTiles(o = {}) {
  const it = new Item('mfactortiles', { ...o, name: o.name || { en: 'Algebra tiles', hi: 'बीजगणित टाइलें', hg: 'Algebra tiles' } });
  const X = 0.09, U = 0.026, T = 0.004, Y = 0.004, F = [-0.02, -0.075];
  it.g.add(board(-0.2, -0.1, 0.17, 0.11, '#b98a5a'));
  const COL = { sq: 0x3f8fd8, x: 0x55b36a, one: 0xf0c040 };
  // a bold letter lying on a tile
  const label = (text, w, d, color) => {
    const px = 256, ph = Math.max(64, Math.round((px * d) / w));
    const t = canvasTex(px, ph, (x, Wc, Hc) => { x.clearRect(0, 0, Wc, Hc); x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `700 ${Math.round(Math.min(Hc * 0.85, Wc * 0.6))}px sans-serif`; x.fillText(text, Wc / 2, Hc / 2 + 2); });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; return m;
  };
  const tile = (w, d, c, lab, inkc = '#ffffff') => {
    const g = new THREE.Group(); const geo = new THREE.BoxGeometry(w - 0.0008, T, d - 0.0008);
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: c, roughness: 0.55 })); m.position.y = T / 2; g.add(m);
    m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: 0x1b1b1b, transparent: true, opacity: 0.4 })));
    const s = Math.min(w, d); const lb = label(lab, s * (lab === 'x²' ? 0.6 : 0.95), s * (lab === 'x²' ? 0.45 : 0.95), inkc); lb.position.y = T + 0.0004; g.add(lb);
    g.visible = false; it.g.add(g); return g;
  };
  // pieces with their tray place (from) and rectangle place (to), as [u, v, quarter turns]
  const P = [];
  P.push({ g: tile(X, X, COL.sq, 'x²'), from: [-0.147, 0.055, 0], to: [F[0] + X / 2, F[1] + X / 2, 0], kind: 'sq' });
  // five x strips stand side by side in the tray; 3 stay standing on the right of the square, 2 turn to lie on its top
  for (let i = 0; i < 5; i++) {
    const right = i < 3;
    P.push({ g: tile(X, U, COL.x, 'x'), from: [-0.178 + i * (U + 0.006), -0.045, 1], to: right ? [F[0] + X + U * (i + 0.5), F[1] + X / 2, 1] : [F[0] + X / 2, F[1] + X + U * (i - 3 + 0.5), 0], kind: 'x' });
  }
  for (let i = 0; i < 6; i++) {
    P.push({ g: tile(U, U, COL.one, '1', '#3a2a00'), from: [-0.08 + (i % 2) * (U + 0.006), 0.09 - Math.floor(i / 2) * (U + 0.006), 0], to: [F[0] + X + U * ((i % 3) + 0.5), F[1] + X + U * (Math.floor(i / 3) + 0.5), 0], kind: 'one' });
  }
  const setP = (p, a, b, e) => { p.g.position.set(lerp(a[0], b[0], e), Y + arc(e, 0.035), -lerp(a[1], b[1], e)); p.g.rotation.y = lerp(a[2], b[2], e) * Math.PI / 2; };
  // the pieces of one kind drop into the tray
  it.lay = (k) => { P.forEach((p, i) => { const e = ease(clamp01(k * 1.5 - (i / P.length) * 0.5)); p.g.visible = e > 0; p.g.position.set(p.from[0], Y + (1 - e) * 0.05, -p.from[1]); p.g.rotation.y = p.from[2] * Math.PI / 2; }); };
  // move the pieces of `kind` from the tray into the rectangle, one after another
  it.place = (kind, k) => { const L = P.filter((p) => p.kind === kind), n = L.length; L.forEach((p, q) => { setP(p, p.from, p.to, ease(clamp01(k * n - q * 0.85))); }); };
  it.reset = () => { P.forEach((p) => { p.g.visible = false; p.g.position.set(p.from[0], Y, -p.from[1]); p.g.rotation.y = p.from[2] * Math.PI / 2; }); };
  // side marks of the finished rectangle
  const W = at3(it, Y);
  const AT = { sq: [-0.147, 0.055], strips: [-0.12, -0.045], ones: [-0.055, 0.06], rect: [F[0] + (X + 3 * U) / 2, F[1] + (X + 2 * U) / 2],
    bottom: [F[0] + (X + 3 * U) / 2, F[1] - 0.014], side: [F[0] + X + 3 * U + 0.01, F[1] + (X + 2 * U) / 2], above: [F[0] + (X + 3 * U) / 2, F[1] + X + 2 * U + 0.02] };
  it.at = (q) => W(AT[q][0], AT[q][1]);
  it.reset();
  it.noGrab = true; it.height = 0.01; it.radius = 0.2; it.grabY = 0.005; return it;
}
