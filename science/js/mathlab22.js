// Maths lab, batch 22: square flower beds of 1, 2 and 3 green tiles a side with a border of yellow tiles round each;
// the borders need 8, 12 and 16 tiles, and splitting each border into 4 sides of n tiles and 4 corners gives the rule
// 4n + 4 (Class 7, Expressions using Letter-Numbers); and positive and negative tokens put on or taken off a tray in
// equal groups to multiply integers: 3 × (−2) = −6, and (−3) × (−2) = +6 by taking 3 groups of 2 negative tokens
// away from 6 zero pairs (Class 7, Part 2, Operations with Integers).
// Flat pieces are drawn in (u, v) on the table: u to the right, v away from the student (world x = u, z = -v).
import * as THREE from 'three';
import { Item } from './apparatus.js';
import { canvasTex } from './mats.js';
import { paper, flat, ease, lerp, clamp01, rect, board } from './mathlab2.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const arc = (k, h) => Math.sin(Math.PI * clamp01(k)) * h;
const FONT = '"Noto Sans Devanagari", "Noto Sans", system-ui, sans-serif';

// a text label lying flat on the table; its text is shrunk to fit and can be changed with .setText()
function fitLabel(text, w, d, color = '#1d2630', y = 0.0004, align = 'center') {
  const pw = 512, ph = Math.max(48, Math.round((pw * d) / w));
  const t = canvasTex(pw, ph, () => {});
  const draw = (s) => {
    const x = t.image.getContext('2d'), W = t.image.width, H = t.image.height;
    x.clearRect(0, 0, W, H); x.fillStyle = color; x.textAlign = align; x.textBaseline = 'middle';
    let f = Math.round(H * 0.7); x.font = `700 ${f}px ${FONT}`; const m = x.measureText(s).width; if (m > W * 0.96) { f = Math.floor((f * W * 0.96) / m); x.font = `700 ${f}px ${FONT}`; }
    x.fillText(s, align === 'left' ? W * 0.02 : W / 2, H / 2 + 2); t.needsUpdate = true;
  };
  draw(text);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = y; m.renderOrder = 2; m.setText = draw; return m;
}
// a rectangular border of flat strips
function frameRect(u0, v0, u1, v1, col, y, t = 0.003) {
  const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide });
  for (const r of [[u0, v0 - t, u1, v0], [u0, v1, u1, v1 + t], [u0 - t, v0 - t, u0, v1 + t], [u1, v0 - t, u1 + t, v1 + t]]) g.add(flat([[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]], mat, y));
  return g;
}

// ------------------------------------------------------------------ border tiles round square flower beds
const T = 0.024, TS = 0.021, TH = 0.005; // tile pitch, tile size, tile thickness
const BEDS = [1, 2, 3], BEDU = [-0.234, -0.12, 0.018], BEDV = 0.03;
const COL = { bed: 0x43a047, border: 0xfdd835, side: 0x42a5f5, corner: 0xe53935 };
export function borderTiles(o = {}) {
  const it = new Item('mbordertiles', { ...o, name: o.name || { en: 'Green and yellow square tiles for flower beds', hi: 'क्यारियों के लिए हरी और पीली चौकोर टाइलें', hg: 'Kyaariyon ke liye hari aur peeli square tiles' } });
  const Y = 0.003;
  it.g.add(board(-0.285, -0.165, 0.285, 0.2, '#b98a5a'));
  it.g.add(flat(rect(-0.275, -0.155, 0.09, 0.19), paper(0xf3ecd8), Y + 0.0002)); // the mat the beds are laid on
  // the table card on the right: n and the number of border tiles
  it.g.add(flat(rect(0.105, -0.155, 0.278, 0.19), paper(0xfff8e1), Y + 0.0002));
  const head = [fitLabel('n', 0.04, 0.026, '#37474f', Y + 0.0009), fitLabel('', 0.11, 0.026, '#37474f', Y + 0.0009)];
  head[0].position.set(0.13, Y + 0.0009, -0.165); head[1].position.set(0.215, Y + 0.0009, -0.165); head.forEach((l) => it.g.add(l));
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xb0bec5, side: THREE.DoubleSide });
  it.g.add(flat(rect(0.112, 0.148, 0.272, 0.1505), lineMat, Y + 0.0005));
  it.g.add(flat(rect(0.149, -0.015, 0.1515, 0.18), lineMat, Y + 0.0005));
  const ROWV = [0.125, 0.085, 0.045, 0.0];
  const rows = ROWV.map((v) => { const a = fitLabel('', 0.04, 0.026, '#1d2630', Y + 0.0009), b = fitLabel('', 0.115, 0.026, '#1d2630', Y + 0.0009, 'left');
    a.position.set(0.13, Y + 0.0009, -v); b.position.set(0.215, Y + 0.0009, -v); a.visible = b.visible = false; it.g.add(a); it.g.add(b); return { a, b }; });
  const rule = fitLabel('', 0.16, 0.03, '#b71c1c', Y + 0.0009); rule.position.set(0.191, Y + 0.0009, 0.05); rule.visible = false; it.g.add(rule);
  const ruleFrame = frameRect(0.112, -0.068, 0.272, -0.032, 0xe53935, Y + 0.0007, 0.0022); ruleFrame.visible = false; it.g.add(ruleFrame);
  // names under the beds
  BEDS.forEach((n, i) => { const l = fitLabel(`n = ${n}`, 0.07, 0.024, '#2e3b46', Y + 0.0009); l.position.set(BEDU[i], Y + 0.0009, -(BEDV - (n + 2) * T / 2 - 0.022)); it.g.add(l); });
  // the tiles of each bed: n × n green tiles in the middle, a ring of (n + 2)² − n² yellow tiles round them
  const geo = new THREE.BoxGeometry(TS, TH, TS), edges = new THREE.EdgesGeometry(geo);
  const beds = BEDS.map((n, i) => {
    const m = n + 2, c0 = BEDU[i] - ((m - 1) * T) / 2, r0 = BEDV - ((m - 1) * T) / 2, bed = [], ring = [];
    for (let r = 0; r < m; r++) for (let c = 0; c < m; c++) {
      const inner = r > 0 && r < m - 1 && c > 0 && c < m - 1, corner = (r === 0 || r === m - 1) && (c === 0 || c === m - 1);
      const mat = new THREE.MeshStandardMaterial({ color: inner ? COL.bed : COL.border, roughness: 0.7 });
      const mesh = new THREE.Mesh(geo, mat); mesh.add(new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: 0x3e2723, transparent: true, opacity: 0.35 })));
      const home = V(c0 + c * T, Y + 0.0004 + TH / 2, -(r0 + r * T)); mesh.position.copy(home); mesh.visible = false; it.g.add(mesh);
      (inner ? bed : ring).push({ mesh, mat, home, corner, r, c });
    }
    const frame = frameRect(c0 - T / 2 - 0.002, r0 - T / 2 - 0.002, c0 + (m - 0.5) * T + 0.002, r0 + (m - 0.5) * T + 0.002, 0x6a1b9a, Y + 0.0006, 0.0022); frame.visible = false; it.g.add(frame);
    // walk the ring in order round the bed, so tiles go down one after another
    ring.sort((a, b) => ang(a, m) - ang(b, m));
    return { n, m, bed, ring, frame };
  });
  function ang(t, m) { const h = (m - 1) / 2; return Math.atan2(t.r - h, t.c - h + 1e-6); }
  const drop = (t, k) => { t.mesh.visible = k > 0; const e = ease(clamp01(k)); t.mesh.position.set(t.home.x, t.home.y + (1 - e) * 0.05, t.home.z); };
  it.layBed = (k) => { const all = beds.flatMap((b) => b.bed), n = all.length; all.forEach((t, i) => drop(t, clamp01(k * (n * 0.5 + 1) - i * 0.5))); };
  it.layBorder = (i, k) => { const r = beds[i].ring, n = r.length; r.forEach((t, j) => drop(t, clamp01(k * (n * 0.45 + 1) - j * 0.45))); };
  it.words = () => ['Border tiles', 'Rule'];
  it.relabel = () => { const w = it.words(); head[1].setText(w[0]); };
  it.row = (j, n, txt) => { rows[j].a.setText(String(n)); rows[j].b.setText(txt); rows[j].a.visible = rows[j].b.visible = true; };
  it.rule = (txt) => { rule.visible = ruleFrame.visible = !!txt; if (txt) rule.setText(txt); };
  // colour each border: the n tiles along each side blue, the 4 corners red (k: 0 → 1 fades the colours in)
  it.split = (k) => { const e = clamp01(k), a = new THREE.Color(COL.border); beds.forEach((b) => b.ring.forEach((t) => t.mat.color.copy(a).lerp(new THREE.Color(t.corner ? COL.corner : COL.side), e))); };
  // lift the 4 corner tiles of every bed a little, to show them apart from the sides
  it.liftCorners = (k) => beds.forEach((b) => b.ring.forEach((t) => { if (t.corner) t.mesh.position.y = t.home.y + arc(k, 0.025); }));
  it.bigSquare = (on = true) => beds.forEach((b) => { b.frame.visible = on; });
  it.reset = () => { beds.forEach((b) => { [...b.bed, ...b.ring].forEach((t) => { t.mesh.visible = false; t.mesh.position.copy(t.home); }); }); it.split(0); it.bigSquare(false); rows.forEach((r) => { r.a.visible = r.b.visible = false; }); it.rule(null); it.relabel(); };
  const W = (u, y, v) => it.g.localToWorld(V(u, Y + y, -v));
  // 'bed0'…'bed2': above that bed; 'side2': above the top side of the biggest bed; 'corner2': above its back-right corner;
  // 'table': above the table card; 'rule': above the rule on the card
  it.at = (q) => {
    let m = /^bed(\d)$/.exec(q); if (m) { const b = beds[+m[1]]; return W(BEDU[+m[1]], 0.02, BEDV + (b.m * T) / 2); }
    if (q === 'side2') return W(BEDU[2], 0.02, BEDV + 2 * T);
    if (q === 'corner2') return W(BEDU[2] + 2 * T, 0.03, BEDV + 2 * T);
    if (q === 'table') return W(0.19, 0.02, 0.1);
    if (q === 'rule') return W(0.19, 0.02, -0.03);
    return W(0, 0.05, 0.05);
  };
  it.camView = { p: V(0, 0.54, 0.48), t: V(0, 0.12, 0.08) };
  it.reset();
  it.noGrab = true; it.height = 0.02; it.radius = 0.3; it.grabY = 0.01; return it;
}

// ------------------------------------------------------------------ multiplying integers with tokens in groups
// a round face with a sign on it (the top of a token): blue +, red −, as in the Class 6 tokens
const faceTex = (sign, bg) => canvasTex(128, 128, (x, W, H) => { x.fillStyle = bg; x.fillRect(0, 0, W, H);
  x.strokeStyle = 'rgba(255,255,255,0.75)'; x.lineWidth = 7; x.beginPath(); x.arc(W / 2, H / 2, W / 2 - 12, 0, Math.PI * 2); x.stroke();
  x.fillStyle = '#ffffff'; const t = 13, L = 38; x.fillRect(W / 2 - L, H / 2 - t / 2, 2 * L, t); if (sign > 0) x.fillRect(W / 2 - t / 2, H / 2 - L, t, 2 * L); });
export function integerGroups(o = {}) {
  const it = new Item('mintgroups', { ...o, name: o.name || { en: 'Positive and negative tokens on a tray', hi: 'ट्रे पर धनात्मक और ऋणात्मक टोकन', hg: 'Tray par positive aur negative tokens' } });
  const Y = 0.003, R = 0.0115, H = 0.0045, S = 0.029, GW = 0.078, U0 = -0.165, VP = 0.05, VN = 0.002, BIN = [0.14, 0.06];
  it.g.add(board(-0.22, -0.13, 0.22, 0.13, '#b98a5a'));
  it.g.add(flat(rect(-0.208, -0.118, 0.208, 0.118), paper(0xf3ecd8), Y - 0.0004));
  // the dish at the right for tokens taken off the tray
  const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.036, 0.006, 40, 1, true), new THREE.MeshStandardMaterial({ color: 0x8a96a3, roughness: 0.5, side: THREE.DoubleSide }));
  dish.position.set(BIN[0], Y + 0.003, -BIN[1]); it.g.add(dish);
  const dishBase = new THREE.Mesh(new THREE.CircleGeometry(0.036, 40), new THREE.MeshBasicMaterial({ color: 0xd5dbe0 })); dishBase.rotation.x = -Math.PI / 2; dishBase.position.set(BIN[0], Y + 0.0001, -BIN[1]); it.g.add(dishBase);
  // a frame round each group of 2 tokens, one row of frames for positive and one for negative tokens
  const frames = { p: [], n: [] };
  for (const row of ['p', 'n']) for (let g = 0; g < 3; g++) {
    const cu = U0 + g * GW + S / 2, hw = S / 2 + R + 0.004, u0 = cu - hw, u1 = cu + hw, v = row === 'p' ? VP : VN;
    const f = frameRect(u0, v - 0.018, u1, v + 0.018, row === 'p' ? 0x1f5fb8 : 0xc8322a, Y + 0.0002, 0.002); f.visible = false; it.g.add(f); frames[row].push(f);
  }
  // the multiplication being done and the value of the tokens on the tray, written on the mat in front
  const expr = fitLabel('', 0.3, 0.032, '#1d2630', Y + 0.0006); expr.position.set(-0.05, Y + 0.0006, 0.055); it.g.add(expr);
  const val = fitLabel('', 0.3, 0.026, '#6a1b9a', Y + 0.0006); val.position.set(-0.05, Y + 0.0006, 0.092); it.g.add(val);
  const geo = new THREE.CylinderGeometry(R, R, H, 32), side = { p: new THREE.MeshStandardMaterial({ color: 0x1f5fb8, roughness: 0.45 }), n: new THREE.MeshStandardMaterial({ color: 0xc8322a, roughness: 0.45 }) };
  const top = { p: new THREE.MeshStandardMaterial({ map: faceTex(1, '#2a72d4'), roughness: 0.5 }), n: new THREE.MeshStandardMaterial({ map: faceTex(-1, '#d63a2f'), roughness: 0.5 }) };
  const mk = (kind) => { const m = new THREE.Mesh(geo, [side[kind], top[kind], side[kind]]); m.rotation.y = Math.PI / 2; m.visible = false; it.g.add(m); return { m, kind, u: 0, v: 0, s: 0 }; }; // turned so the − lies across
  const P = Array.from({ length: 6 }, () => mk('p')), Nn = Array.from({ length: 6 }, () => mk('n'));
  const draw = (t, u, v, s, lift = 0) => { t.m.visible = s > 0.02; t.m.scale.setScalar(Math.max(0.02, s)); t.m.position.set(u, Y + H / 2 + lift, -v); };
  const set = (t, u, v, s) => { Object.assign(t, { u, v, s }); draw(t, u, v, s); };
  // place i (0 … 5) of a row: 3 groups of 2
  it.spot = (i, row) => [U0 + Math.floor(i / 2) * GW + (i % 2) * S, row === 'n' ? VN : VP];
  // a token waits off the tray behind it, small, before it is put on
  const offP = (i, row) => [U0 + i * 0.03, (row === 'n' ? VN : VP) + 0.09];
  it.clear = () => { P.forEach((t, i) => set(t, ...offP(i, 'p'), 0)); Nn.forEach((t, i) => set(t, ...offP(i, 'n'), 0)); it.groups(null); };
  // moves: [{ t: 'p' | 'n', i, to: 'tray' | 'bin' }] made over k: 0 → 1, one group of 2 after another
  let plan = [];
  it.plan = (list) => { plan = list.map((p, j) => { const t = (p.t === 'n' ? Nn : P)[p.i];
    if (p.to === 'tray' && t.s < 0.5) { const f = offP(p.i, p.t); Object.assign(t, { u: f[0], v: f[1] }); }
    const to = p.to === 'bin' ? [BIN[0] + ((j * 37) % 11 - 5) * 0.004, BIN[1] + ((j * 23) % 9 - 4) * 0.004] : it.spot(p.i, p.t);
    return { t, j: Math.floor(j / 2), a: [t.u, t.v, t.s], b: [to[0], to[1], p.to === 'bin' ? 0 : 1] }; }); };
  it.go = (k) => { const ng = Math.max(1, ...plan.map((p) => p.j + 1));
    for (const { t, j, a, b } of plan) { const kk = clamp01(k * ng - j), e = ease(kk); const u = lerp(a[0], b[0], e), v = lerp(a[1], b[1], e);
      const s = b[2] > a[2] ? Math.min(1, 0.02 + kk * 3) : lerp(a[2], b[2], clamp01((kk - 0.6) / 0.4));
      draw(t, u, v, s, arc(kk, 0.03)); if (k >= 1) Object.assign(t, { u: b[0], v: b[1], s: b[2] }); } };
  it.groups = (row) => { for (const r of ['p', 'n']) frames[r].forEach((f) => { f.visible = r === row; }); };
  it.words = () => ['Value on the tray'];
  it.expr = (t) => { expr.visible = !!t; if (t) expr.setText(t); };
  it.value = (n) => { val.visible = n !== null && n !== undefined; if (val.visible) val.setText(`${it.words()[0]}: ${n > 0 ? '+' + n : n === 0 ? '0' : '−' + -n}`); };
  it.reset = () => { it.clear(); it.expr(null); it.value(null); };
  it.reset();
  const W = (u, v, up = 0.02) => it.g.localToWorld(V(u, Y + up, -v));
  // 'pos' / 'neg': above the middle of that row; 'g0'…'g2': above that group; 'bin': above the dish; 'expr': above the writing
  it.at = (q) => { const m = /^g(\d)$/.exec(q); if (m) return W(U0 + +m[1] * GW + S / 2, VP + 0.03);
    if (q === 'pos') return W(U0 + GW + S / 2, VP + 0.025); if (q === 'neg') return W(U0 + GW + S / 2, VN + 0.02);
    if (q === 'bin') return W(BIN[0], BIN[1] + 0.03, 0.03); if (q === 'expr') return W(-0.05, -0.04); return W(0, 0.05); };
  it.noGrab = true; it.height = 0.01; it.radius = 0.22; it.grabY = 0.005; return it;
}
