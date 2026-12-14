// Maths lab, batch 17: six peg children of different heights standing in a line, each holding up a card with the number
// of neighbours taller than them, who can be rearranged (Class 6, Number Play: numbers can tell us things); and a paper
// rectangle 60 cm × 16 cm from which the biggest possible square is cut again and again until nothing is left, the last
// square giving the HCF (Class 9, The World of Algorithms: Euclid's algorithm).
// Flat pieces are drawn in (u, v) on the table: u to the right, v away from the student (world x = u, z = -v).
import * as THREE from 'three';
import { Item } from './apparatus.js';
import { canvasTex } from './mats.js';
import { paper, ink, outline, dashed, ease, clamp01, board, topLabel } from './mathlab2.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// a card standing up, facing the student, with a number or short text on it
function card(text, w, h, bg, fg) {
  const t = canvasTex(128, Math.round((128 * h) / w), (x, W, H) => {
    x.fillStyle = bg; x.fillRect(0, 0, W, H); x.strokeStyle = '#26303a'; x.lineWidth = 6; x.strokeRect(3, 3, W - 6, H - 6);
    x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 ${Math.round(H * 0.72)}px sans-serif`; x.fillText(text, W / 2, H / 2 + 4);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide }));
  m.rotation.x = -0.35; return m;
}

// ------------------------------------------------------------------ six children in a line: how many taller neighbours?
// children are known by their height rank: 1 is the shortest, 6 the tallest
const KID_COL = [0xe57373, 0xffb74d, 0x81c784, 0x4fc3f7, 0x9575cd, 0xf06292];
const SAY_COL = ['#cfd8dc', '#64b5f6', '#ffb74d'];
export function tallerLine(o = {}) {
  const it = new Item('mtallerline', { ...o, name: o.name || { en: 'Six peg children of different heights, with number cards', hi: 'अलग-अलग लंबाई के छह खूँटी वाले बच्चे, नंबर कार्ड के साथ', hg: 'Alag-alag height ke chhah peg bachche, number cards ke saath' } });
  const Y = 0.003, GAP = 0.05, N = 6;
  it.g.add(board(-0.165, -0.06, 0.165, 0.06, '#b98a5a'));
  const slotX = (i) => (i - (N - 1) / 2) * GAP;
  for (let i = 0; i < N; i++) { const d = new THREE.Mesh(new THREE.CircleGeometry(0.016, 28), new THREE.MeshStandardMaterial({ color: 0xe8dcc2, roughness: 0.9 })); d.rotation.x = -Math.PI / 2; d.position.set(slotX(i), Y + 0.0003, 0); it.g.add(d); }
  const kids = [];
  for (let r = 1; r <= N; r++) {
    const g = new THREE.Group(); it.g.add(g);
    const H = 0.034 + r * 0.0075, hb = H - 0.017; // body then head
    const mat = new THREE.MeshStandardMaterial({ color: KID_COL[r - 1], roughness: 0.6 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.011, hb, 20), mat); body.position.y = Y + hb / 2; g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.0082, 20, 14), new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.7 })); head.position.y = Y + hb + 0.0082; g.add(head);
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2.2), new THREE.MeshStandardMaterial({ color: 0x2b1d14, roughness: 0.8 })); hair.position.y = Y + hb + 0.0088; g.add(hair);
    // a ring on the floor to mark a child, and three cards (0, 1, 2), one shown at a time
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.017, 0.022, 32), new THREE.MeshBasicMaterial({ color: 0xffd400, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = Y + 0.0008; ring.visible = false; g.add(ring);
    const cards = [0, 1, 2].map((n) => { const c = card(String(n), 0.024, 0.022, SAY_COL[n], '#1d2630'); c.position.set(0, Y + H + 0.02, 0); c.visible = false; g.add(c); return c; });
    kids.push({ r, g, H, ring, cards, slot: 0, from: 0, to: 0 });
  }
  let order = [1, 2, 3, 4, 5, 6]; // order[slot] = rank of the child standing there
  const place = () => order.forEach((r, i) => { const k = kids[r - 1]; k.slot = i; k.g.position.set(slotX(i), 0, 0); });
  // how many neighbours are taller, for the child in each slot
  it.counts = () => order.map((r, i) => (i > 0 && order[i - 1] > r ? 1 : 0) + (i < N - 1 && order[i + 1] > r ? 1 : 0));
  it.say = (on) => { const c = it.counts(); order.forEach((r, i) => kids[r - 1].cards.forEach((m, n) => { m.visible = on && n === c[i]; })); };
  // walk to a new order (k: 0 → 1): children going right pass behind, children going left pass in front
  it.setOrder = (next) => { kids.forEach((k) => { k.from = k.slot; }); next.forEach((r, i) => { kids[r - 1].to = i; }); order = next.slice(); it.say(false); };
  it.walk = (k) => {
    const e = ease(clamp01(k));
    for (const kd of kids) {
      if (kd.from === kd.to) continue; const x = slotX(kd.from) + (slotX(kd.to) - slotX(kd.from)) * e;
      kd.g.position.set(x, Math.abs(Math.sin(e * Math.PI * 6)) * 0.004, Math.sin(e * Math.PI) * 0.032 * (kd.to > kd.from ? -1 : 1));
    }
    if (k >= 1) place();
  };
  it.mark = (rank, on) => { kids[rank - 1].ring.visible = on; };
  it.order = () => order.slice();
  it.reset = () => { order = [1, 2, 3, 4, 5, 6]; place(); it.say(false); kids.forEach((k) => { k.ring.visible = false; }); };
  // 'slot0'…'slot5': above the card in that place; 'kid1'…'kid6': above that child; 'mid': above the line
  it.at = (q) => {
    let m = /^slot(\d)$/.exec(q); if (m) { const kd = kids[order[+m[1]] - 1]; return it.g.localToWorld(V(slotX(+m[1]), Y + kd.H + 0.034, 0)); }
    m = /^kid(\d)$/.exec(q); if (m) { const kd = kids[+m[1] - 1]; return it.g.localToWorld(V(slotX(kd.slot), Y + kd.H + 0.034, 0)); }
    m = /^foot(\d)$/.exec(q); if (m) { const kd = kids[+m[1] - 1]; return it.g.localToWorld(V(slotX(kd.slot), Y + 0.002, 0.03)); }
    m = /^sfoot(\d)$/.exec(q); if (m) return it.g.localToWorld(V(slotX(+m[1]), Y + 0.002, 0.03));
    if (q === 'left') return it.g.localToWorld(V(slotX(0), Y + 0.005, 0.03));
    if (q === 'right') return it.g.localToWorld(V(slotX(N - 1), Y + 0.005, 0.03));
    return it.g.localToWorld(V(0, Y + 0.1, 0));
  };
  it.camView = { p: V(0, 0.19, 0.33), t: V(0, 0.05, 0.0) };
  it.reset();
  it.noGrab = true; it.height = 0.1; it.radius = 0.18; it.grabY = 0.01; return it;
}

// ------------------------------------------------------------------ a 60 × 16 rectangle cut into the biggest squares, again and again
// pieces in cm from the bottom-left corner: three 16-squares, one 12-square, three 4-squares
const PIECES = [
  { s: 0, u: [0, 16], v: [0, 16] }, { s: 0, u: [16, 32], v: [0, 16] }, { s: 0, u: [32, 48], v: [0, 16] },
  { s: 1, u: [48, 60], v: [0, 12] },
  { s: 2, u: [48, 52], v: [12, 16] }, { s: 2, u: [52, 56], v: [12, 16] }, { s: 2, u: [56, 60], v: [12, 16] },
];
const GROUP_COL = [0xf2a541, 0x6cc070, 0x4fa3e0];
export function euclidStrip(o = {}) {
  const it = new Item('meuclidstrip', { ...o, name: o.name || { en: 'A paper rectangle 60 cm × 16 cm, a ruler and scissors', hi: '60 cm × 16 cm का कागज़ का आयत, स्केल और कैंची', hg: '60 cm × 16 cm ka kaagaz ka rectangle, scale aur kainchi' } });
  const Y = 0.0035, S = 0.0045, U0 = -30 * S, V0 = -0.03;
  it.g.add(board(-0.17, -0.085, 0.17, 0.085, '#b98a5a'));
  const P = (u, v) => [U0 + u * S, V0 + v * S];
  const white = 0xf6f2e6, wc = new THREE.Color(white);
  const pieces = PIECES.map((p) => {
    const w = (p.u[1] - p.u[0]) * S, d = (p.v[1] - p.v[0]) * S, [cu, cv] = P((p.u[0] + p.u[1]) / 2, (p.v[0] + p.v[1]) / 2);
    const g = new THREE.Group(); g.position.set(cu, Y, -cv); it.g.add(g);
    const mat = paper(white); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); m.rotation.x = -Math.PI / 2; g.add(m);
    const e = outline([[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]], ink(0x2c3e50), 0.0005); e.visible = false; g.add(e);
    const side = p.u[1] - p.u[0], lab = topLabel(String(side), Math.min(w * 0.8, 0.05), Math.min(d * 0.6, 0.034), '#1d2630', 0.0007); lab.visible = false; g.add(lab);
    return { ...p, g, mat, e, lab, col: new THREE.Color(GROUP_COL[p.s]) };
  });
  const rim = outline([P(0, 0), P(60, 0), P(60, 16), P(0, 16)], ink(0x2c3e50), Y + 0.0006); it.g.add(rim);
  // dashed cut lines, shown before each cut
  const cutLines = [
    [[P(16, 0), P(16, 16)], [P(32, 0), P(32, 16)], [P(48, 0), P(48, 16)]],
    [[P(48, 12), P(60, 12)]],
    [[P(52, 12), P(52, 16)], [P(56, 12), P(56, 16)]],
  ].map((ls) => ls.map((l) => { const x = dashed(l, 0xd32f2f, Y + 0.0009, 0.004); x.visible = false; it.g.add(x); return x; }));
  // a 4 cm grid over the whole rectangle
  const grid = new THREE.Group(); grid.visible = false; it.g.add(grid);
  const gm = ink(0x1565c0);
  for (let u = 4; u < 60; u += 4) grid.add(outline([P(u, 0), P(u, 16)], gm, Y + 0.0012, false));
  for (let v = 4; v < 16; v += 4) grid.add(outline([P(0, v), P(60, v)], gm, Y + 0.0012, false));
  // the red frame around what is left to cut: [u0, v0, u1, v1] after each cut
  const LEFT = [[0, 0, 60, 16], [48, 0, 60, 16], [48, 12, 60, 16]];
  const frames = LEFT.map(([a, b, c, d]) => { const f = outline([P(a, b), P(c, b), P(c, d), P(a, d)], new THREE.LineBasicMaterial({ color: 0xd32f2f }), Y + 0.0015); f.visible = false; it.g.add(f); return f; });
  it.frame = (i) => frames.forEach((f, j) => { f.visible = j === i; });
  it.lines = (gi, on) => cutLines[gi].forEach((l) => { l.visible = on; });
  // cut off the squares of one size (k: 0 → 1): each lifts a little, takes its colour and is moved a little apart
  it.cut = (gi, k) => {
    const list = pieces.filter((p) => p.s === gi), n = list.length;
    list.forEach((p, i) => {
      const e = ease(clamp01(k * (n * 0.5 + 0.5) - i * 0.5));
      p.g.position.y = Y + Math.sin(e * Math.PI) * 0.018; p.g.scale.setScalar(1 - 0.07 * e);
      p.mat.color.copy(wc).lerp(p.col, e); p.e.visible = e > 0.02; p.lab.visible = e > 0.98;
    });
    if (k >= 1) it.lines(gi, false);
  };
  it.grid = (on) => { grid.visible = on; };
  it.reset = () => { for (let gi = 0; gi < 3; gi++) { it.cut(gi, 0); it.lines(gi, false); } pieces.forEach((p) => { p.e.visible = false; p.lab.visible = false; }); it.grid(false); it.frame(-1); };
  // 'len' / 'wid': the two sides; 'g0'…'g2': above a group of squares; 'left0'…'left2': above what is left
  it.at = (q) => {
    const L = { len: [30, -2.5], wid: [62.5, 8], g0: [24, 8], g1: [54, 6], g2: [54, 14], left0: [30, 8], left1: [54, 8], left2: [54, 14], all: [30, 8] }[q] || [30, 8];
    const [u, v] = P(...L); return it.g.localToWorld(V(u, Y + 0.004, -v));
  };
  it.camView = { p: V(0, 0.3, 0.27), t: V(0, 0.0, -0.01) };
  it.reset();
  it.noGrab = true; it.height = 0.02; it.radius = 0.19; it.grabY = 0.01; return it;
}
