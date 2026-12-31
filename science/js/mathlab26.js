// Maths lab, batch 26: decimal blocks on a place-value mat — a whole square cut into 10 strips (tenths) and a strip cut
// into 10 small squares (hundredths); 1.25 is built with them, 0.07 is added, and 10 hundredths are swapped for 1 tenth
// (Class 7, A Peek Beyond the Point); and counters laid out in pairs, where an even number has a partner for every
// counter and an odd number leaves one alone; groups are pushed together to see the parity of a sum (Class 7, Number Play).
// Flat pieces are drawn in (u, v) on the table: u to the right, v away from the student (world x = u, z = -v).
import * as THREE from 'three';
import { Item } from './apparatus.js';
import { canvasTex } from './mats.js';
import { paper, flat, ease, clamp01, rect, board } from './mathlab2.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lerp = (a, b, k) => a + (b - a) * k;
const FONT = '"Noto Sans Devanagari", "Noto Sans", system-ui, sans-serif';

// a text label lying flat on the table; its text is shrunk to fit and can be changed with .setText(text, colour)
function fitLabel(text, w, d, color = '#1d2630', y = 0.0004) {
  const pw = 512, ph = Math.max(48, Math.round((pw * d) / w));
  const t = canvasTex(pw, ph, () => {});
  let col = color;
  const draw = (s, c) => {
    if (c) col = c;
    const x = t.image.getContext('2d'), W = t.image.width, H = t.image.height;
    x.clearRect(0, 0, W, H); x.fillStyle = col; x.textAlign = 'center'; x.textBaseline = 'middle';
    let f = Math.round(H * 0.7); x.font = `700 ${f}px ${FONT}`; const m = x.measureText(s).width; if (m > W * 0.96) { f = Math.floor((f * W * 0.96) / m); x.font = `700 ${f}px ${FONT}`; }
    x.fillText(s, W / 2, H / 2 + 2); t.needsUpdate = true;
  };
  draw(text);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = y; m.renderOrder = 2; m.setText = draw; return m;
}
// the writing strip in front of a board, with two lines of text
function frontRows(it, Y) {
  it.g.add(flat(rect(-0.24, -0.165, 0.24, -0.106), paper(0xfff8e1), Y + 0.0004));
  const rows = [0, 1].map((i) => { const l = fitLabel('', 0.46, 0.022, '#0d47a1', Y + 0.0009); l.position.set(0, Y + 0.0009, 0.12 + i * 0.026); l.visible = false; it.g.add(l); return l; });
  it.row = (i, txt, c) => { rows[i].visible = !!txt; if (txt) rows[i].setText(txt, c); };
  return rows;
}

// ------------------------------------------------------------------ decimal blocks on a place-value mat
const S = 0.15, T = S / 10; // side of the whole square, and of one hundredth
const BH = 0.005; // thickness of a block
const CV = 0.03; // the v of the middle of the blocks
const COL = { one: [-0.24, -0.04], ten: [-0.03, 0.11], hun: [0.12, 0.24] };
const ONE_U = -0.14, TEN_U0 = 0.0, HUN_U = 0.155;
// a block's top: a coloured face with grid lines (n × m cells)
function blockMat(col, nx, ny, line) {
  const pw = 256, ph = Math.max(16, Math.round((256 * ny) / nx));
  const t = canvasTex(pw, ph, (x, W, H) => {
    x.fillStyle = col; x.fillRect(0, 0, W, H); x.strokeStyle = line; x.lineWidth = Math.max(1.5, W / (nx === 1 && ny === 1 ? 24 : 128));
    for (let i = 0; i <= nx; i++) { const px = Math.min(W - 1, Math.max(1, (i * W) / nx)); x.beginPath(); x.moveTo(px, 0); x.lineTo(px, H); x.stroke(); }
    for (let j = 0; j <= ny; j++) { const py = Math.min(H - 1, Math.max(1, (j * H) / ny)); x.beginPath(); x.moveTo(0, py); x.lineTo(W, py); x.stroke(); }
  });
  const side = new THREE.MeshStandardMaterial({ color: col, roughness: 0.7 });
  const top = new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 });
  return [side, side, top, side, side, side];
}
export function decimalBlocks(o = {}) {
  const it = new Item('mdecblocks', { ...o, name: o.name || { en: 'Decimal blocks on a place-value mat: a whole, tenths and hundredths', hi: 'स्थानीय मान (place value) चार्ट पर दशमलव ब्लॉक: एक पूरा, दहाई भाग और सौवें भाग', hg: 'Place value mat par decimal blocks: ek poora, tenths aur hundredths' } });
  const Y = 0.003;
  it.g.add(board(-0.25, -0.17, 0.25, 0.165, '#b98a5a'));
  // the mat: three columns with headings, and a decimal point between ones and tenths
  const heads = [];
  [['one', 0xe3f2fd, 'Ones'], ['ten', 0xe8f5e9, 'Tenths'], ['hun', 0xfff3e0, 'Hundredths']].forEach(([k, c, h]) => {
    const [u0, u1] = COL[k]; it.g.add(flat(rect(u0, -0.1, u1, 0.155), paper(c), Y + 0.0002));
    const l = fitLabel(h, u1 - u0 - 0.01, 0.017, '#37474f', Y + 0.0006); l.position.set((u0 + u1) / 2, Y + 0.0006, -0.138); it.g.add(l); heads.push(l);
  });
  const digits = ['one', 'ten', 'hun'].map((k) => { const [u0, u1] = COL[k]; const l = fitLabel('', 0.05, 0.028, '#b71c1c', Y + 0.0008); l.position.set((u0 + u1) / 2, Y + 0.0008, 0.078); l.visible = false; it.g.add(l); return l; });
  const point = new THREE.Mesh(new THREE.CircleGeometry(0.0045, 20), new THREE.MeshBasicMaterial({ color: 0xb71c1c }));
  point.rotation.x = -Math.PI / 2; point.position.set(-0.035, Y + 0.0008, 0.07); point.visible = false; it.g.add(point);
  frontRows(it, Y);
  // the blocks
  const matW = blockMat('#90caf9', 10, 10, '#1e5a8a'), matT = blockMat('#a5d6a7', 1, 10, '#2e6b31'), matH = blockMat('#ffcc80', 1, 1, '#8a5a12');
  const mk = (w, d, mat) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, BH, d), mat); m.visible = false; it.g.add(m);
    const b = { m, p: [0, 0], q: [0, 0], from: [0, 0], s: 0, s0: 0, s1: 0 }; return b; };
  // set A: the whole that is cut; set B: the blocks for 1.25 + 0.07
  const A = { whole: mk(S, S, matW), rods: [...Array(10)].map(() => mk(T, S, matT)), huns: [...Array(10)].map(() => mk(T, T, matH)) };
  const B = { whole: mk(S, S, matW), rods: [...Array(3)].map(() => mk(T, S, matT)), huns: [...Array(12)].map(() => mk(T, T, matH)) };
  const all = [A.whole, ...A.rods, ...A.huns, B.whole, ...B.rods, ...B.huns];
  const put = (b) => { b.m.visible = b.s > 0.001; const s = Math.max(0.001, b.s); b.m.scale.set(s, 1, s); b.m.position.set(b.p[0], Y + 0.0015 + BH / 2, -b.p[1]); };
  // plan a move: each block gets a target place and size; then it.go(k) moves them all
  it.target = (b, u, v, s = 1) => { b.q = [u, v]; b.s1 = s; };
  it.snap = (b, u, v, s = 1) => { b.p = [u, v]; b.q = [u, v]; b.s = s; b.s1 = s; put(b); };
  it.begin = () => all.forEach((b) => { b.from = [...b.p]; b.s0 = b.s; });
  it.go = (k) => { const e = ease(clamp01(k)); all.forEach((b) => { b.p = [lerp(b.from[0], b.q[0], e), lerp(b.from[1], b.q[1], e)]; b.s = lerp(b.s0, b.s1, e); put(b); }); };
  it.A = A; it.B = B;
  // where things go: the whole in the ones column, rods side by side in the tenths column, small squares in a column
  // in the hundredths column (touching, so that 10 of them make the shape of a rod)
  it.tileU = (i, gap = 0) => ONE_U - S / 2 + T / 2 + i * (T + gap) - (gap * 9) / 2; // rod i of a whole cut into 10
  it.tileV = (j, gap = 0) => CV + S / 2 - T / 2 - j * (T + gap) + (gap * 9) / 2; // square j of a rod cut into 10, from the top
  it.ONE_U = ONE_U; it.HUN_U = HUN_U; it.CV = CV;
  it.tenU = (i) => TEN_U0 + i * 0.026;
  it.hunPlace = (i, gap = 0.0025) => [HUN_U - 0.013 + Math.floor(i / 10) * 0.026, it.tileV(i % 10, gap)];
  it.heads = (texts) => heads.forEach((l, i) => l.setText(texts[i]));
  it.digits = (d) => { point.visible = !!d; digits.forEach((l, i) => { l.visible = !!d; if (d) l.setText(String(d[i])); }); };
  it.reset = () => { all.forEach((b) => it.snap(b, 0, 0, 0)); it.digits(null); it.row(0, null); it.row(1, null); };
  const W = (u, y, v) => it.g.localToWorld(V(u, Y + y, -v));
  // 'one', 'ten', 'hun': above the blocks in that column; 'rod9': above the last rod of set A; 'row0' / 'row1': the writing
  it.at = (q) => {
    if (q === 'one') return W(ONE_U, 0.02, CV + 0.03); if (q === 'ten') return W(TEN_U0 + 0.026, 0.02, CV + 0.05); if (q === 'hun') return W(HUN_U, 0.02, CV + 0.06);
    if (q === 'rod9') return W(A.rods[9].p[0], 0.02, A.rods[9].p[1] + 0.05);
    if (q === 'row0') return W(0, 0.01, -0.12); if (q === 'row1') return W(0, 0.01, -0.146);
    return W(0, 0.1, 0);
  };
  it.camView = { p: V(0, 0.5, 0.5), t: V(0, 0.02, 0.0) };
  it.reset();
  it.noGrab = true; it.height = 0.05; it.radius = 0.26; it.grabY = 0.01; return it;
}

// ------------------------------------------------------------------ counters in pairs: even and odd
const R = 0.012, P = 0.028, GAP = 0.012; // counter radius, pitch, gap between groups
const ROWV = [0.045, 0.015]; // the two rows of a pair
const GCOL = [0xffca28, 0x42a5f5, 0x66bb6a, 0xab47bc, 0xff7043];
export function parityCounters(o = {}) {
  const it = new Item('mparity', { ...o, name: o.name || { en: 'Counters arranged in pairs', hi: 'जोड़ियों में रखे काउंटर', hg: 'Jodiyon mein rakhe counters' } });
  const Y = 0.003;
  it.g.add(board(-0.25, -0.17, 0.25, 0.165, '#b98a5a'));
  it.g.add(flat(rect(-0.24, -0.1, 0.24, 0.155), paper(0xf3efe2), Y + 0.0002));
  frontRows(it, Y);
  const N = 25;
  const cs = [...Array(N)].map(() => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.004, 24), new THREE.MeshStandardMaterial({ color: GCOL[0], roughness: 0.5 }));
    const ring = new THREE.Mesh(new THREE.RingGeometry(R * 1.15, R * 1.5, 28), new THREE.MeshBasicMaterial({ color: 0xd32f2f, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.visible = false; it.g.add(m, ring);
    return { m, ring, p: [0, 0.2], q: [0, 0.2], from: [0, 0.2], s: 0, s0: 0, s1: 0, g: -1, lone: false };
  });
  const labels = [...Array(6)].map(() => { const l = fitLabel('', 0.3, 0.022, '#1d2630', Y + 0.0008); l.visible = false; it.g.add(l); return l; });
  const put = (c) => { const s = Math.max(0.001, c.s); c.m.visible = c.s > 0.001; c.m.scale.set(s, 1, s); c.m.position.set(c.p[0], Y + 0.0022, -c.p[1]);
    c.ring.visible = c.lone && c.s > 0.5; c.ring.position.set(c.p[0], Y + 0.0006, -c.p[1]); };
  const pos = (u0, i) => [u0 + Math.floor(i / 2) * P, ROWV[i % 2]];
  let groups = []; // [{n, u0, idx: [counter indices]}]
  const centre = (g) => g.u0 + (Math.ceil(g.n / 2) - 1) * P / 2;
  // lay out groups of n counters, left to right, centred on the board; unused counters shrink away
  it.plan = (ns) => {
    const widths = ns.map((n) => Math.ceil(n / 2) * P); const total = widths.reduce((a, b) => a + b, 0) + GAP * (ns.length - 1);
    let u = -total / 2 + P / 2, k = 0; groups = [];
    ns.forEach((n, gi) => { const g = { n, u0: u, idx: [] };
      for (let i = 0; i < n; i++, k++) { const c = cs[k]; g.idx.push(k); c.g = gi; c.m.material.color.setHex(GCOL[gi % GCOL.length]); c.lone = n % 2 === 1 && i === n - 1;
        if (c.s < 0.01) { const p = pos(u, i); c.p = [p[0], p[1] + 0.06]; c.from = [...c.p]; } c.q = pos(u, i); c.s1 = 1; }
      groups.push(g); u += widths[gi] + GAP; });
    for (; k < N; k++) { cs[k].s1 = 0; cs[k].lone = false; cs[k].g = -1; }
  };
  // push all the groups together: the paired counters first, then the counters that were alone pair up with each other
  it.merge = () => {
    const order = [], lone = [];
    groups.forEach((g) => { const pairs = g.n - (g.n % 2); g.idx.forEach((ci, i) => (i < pairs ? order : lone).push(ci)); });
    const list = [...order, ...lone], n = list.length, u0 = -(Math.ceil(n / 2) - 1) * P / 2;
    list.forEach((ci, i) => { cs[ci].q = pos(u0, i); cs[ci].s1 = 1; cs[ci].lone = i >= order.length; });
    groups = [{ n, u0, idx: list, merged: true }];
    return { n, left: n % 2 };
  };
  it.begin = () => cs.forEach((c) => { c.from = [...c.p]; c.s0 = c.s; });
  it.go = (k) => { const e = ease(clamp01(k)); cs.forEach((c) => { c.p = [lerp(c.from[0], c.q[0], e), lerp(c.from[1], c.q[1], e)]; c.s = lerp(c.s0, c.s1, e); put(c); }); };
  // after a merge: only the one counter left without a partner (if any) keeps its red ring
  it.settle = () => { const g = groups[0]; g.idx.forEach((ci, i) => { cs[ci].lone = g.n % 2 === 1 && i === g.n - 1; put(cs[ci]); }); };
  it.label = (texts) => { labels.forEach((l, i) => { const g = groups[i], t = texts && texts[i]; l.visible = !!(g && t); if (l.visible) { l.setText(t); l.position.set(centre(g), Y + 0.0008, 0.02); } }); };
  it.reset = () => { cs.forEach((c) => { c.s = 0; c.s1 = 0; c.lone = false; put(c); }); groups = []; it.label(null); it.row(0, null); it.row(1, null); };
  const W = (u, y, v) => it.g.localToWorld(V(u, Y + y, -v));
  // 'g0' … 'g4': above that group; 'row0' / 'row1': the writing in front
  it.at = (q) => {
    const m = /^g(\d)$/.exec(q); if (m && groups[+m[1]]) { const g = groups[+m[1]]; return W(centre(g), 0.02, ROWV[0] + 0.02); }
    if (q === 'row0') return W(0, 0.01, -0.12); if (q === 'row1') return W(0, 0.01, -0.146);
    return W(0, 0.1, 0);
  };
  it.camView = { p: V(0, 0.5, 0.5), t: V(0, 0.02, 0.0) };
  it.reset();
  it.noGrab = true; it.height = 0.05; it.radius = 0.26; it.grabY = 0.01; return it;
}
