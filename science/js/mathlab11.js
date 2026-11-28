// Maths lab, batch 11: identical paper cups stacked one into another beside a standing ruler (Class 9, Introduction to
// Linear Polynomials: the height of n cups grows by the same step, h = 1.5n + 8.5), and a square of paper of side
// 2 units whose four corners are folded to the centre (Class 9, The World of Numbers: the new square has area 2, so its
// side is √2, which lies between 1.41 and 1.42 and is not a fraction).
// Flat pieces are drawn in (u, v) on the table: u to the right, v away from the student (world x = u, z = -v).
import * as THREE from 'three';
import { Item } from './apparatus.js';
import { canvasTex } from './mats.js';
import { paper, ink, flat, outline, dashed, ease, lerp, clamp01, board, topLabel } from './mathlab2.js';

const at3 = (it, Y) => (u, v, up = 0.02) => it.g.localToWorld(new THREE.Vector3(u, Y + up, -v));
const letter = (t, s = 0.03, color = '#1d2630') => { const m = topLabel(t, s, s, color, 0); m.renderOrder = 4; return m; };
const arc = (k, h) => Math.sin(Math.PI * clamp01(k)) * h;

// ------------------------------------------------------------------ ten paper cups, a standing 30 cm ruler and a card with the table of heights
export function cupStack(o = {}) {
  const it = new Item('mcupstack', { ...o, name: o.name || { en: 'Ten paper cups, a ruler and a table card', hi: 'दस काग़ज़ के कप, एक रूलर और एक टेबल कार्ड', hg: 'Das kaagaz ke cup, ek ruler aur ek table card' } });
  const Y = 0.003, H = 0.1, STEP = 0.015, RB = 0.022, RT = 0.032, NC = 10;
  it.g.add(board(-0.24, -0.11, 0.24, 0.1, '#b98a5a'));
  const PILE = [-0.15, 0.02], STACK = [0.0, 0.0];
  const colors = [0xd8433a, 0x2f7fd0, 0xe2a52a, 0x3aa35a, 0x8a4fc0];
  const cups = [];
  for (let i = 0; i < NC; i++) {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: colors[i % colors.length], roughness: 0.6, side: THREE.DoubleSide });
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(RT, RB, H, 36, 1, true), mat); wall.position.y = H / 2; g.add(wall);
    const bot = new THREE.Mesh(new THREE.CircleGeometry(RB, 32), mat); bot.rotation.x = -Math.PI / 2; bot.position.y = 0.0015; g.add(bot);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(RT, 0.0022, 8, 40), new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.5 })); rim.rotation.x = Math.PI / 2; rim.position.y = H; g.add(rim);
    it.g.add(g); cups.push(g);
  }
  // the ruler stands up behind and to the right of the stack, its face towards the student
  const RL = 0.3, RW = 0.034, RU = STACK[0] + 0.07, RV = STACK[1] + 0.005;
  const rtex = canvasTex(128, 1024, (x, W, Hh) => {
    x.fillStyle = '#f3e3a8'; x.fillRect(0, 0, W, Hh); x.strokeStyle = '#26303a'; x.fillStyle = '#26303a';
    for (let mm = 0; mm <= 300; mm++) { const yy = Hh - (mm / 300) * Hh; const len = mm % 10 === 0 ? 46 : mm % 5 === 0 ? 30 : 16; x.lineWidth = mm % 10 === 0 ? 3 : 1.5; x.beginPath(); x.moveTo(0, yy); x.lineTo(len, yy); x.stroke();
      if (mm % 10 === 0 && mm > 0 && mm < 300) { x.font = '700 30px sans-serif'; x.textAlign = 'right'; x.textBaseline = 'middle'; x.fillText(String(mm / 10), W - 8, yy); } }
  });
  const ruler = new THREE.Group(); ruler.position.set(RU, Y, -RV); it.g.add(ruler);
  const rbody = new THREE.Mesh(new THREE.BoxGeometry(RW, RL, 0.004), new THREE.MeshStandardMaterial({ color: 0xe8d590, roughness: 0.6 })); rbody.position.y = RL / 2; ruler.add(rbody);
  const rface = new THREE.Mesh(new THREE.PlaneGeometry(RW, RL), new THREE.MeshBasicMaterial({ map: rtex })); rface.position.set(0, RL / 2, 0.0021); ruler.add(rface);
  const foot = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.006, 0.03), new THREE.MeshStandardMaterial({ color: 0x6b4a2a, roughness: 0.7 })); foot.position.y = 0.003; ruler.add(foot);
  // a flat red pointer laid across the top of the stack, reaching the ruler
  const ptr = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.0025, 0.012), new THREE.MeshStandardMaterial({ color: 0xc0392b, roughness: 0.5 }));
  ptr.visible = false; it.g.add(ptr);
  // the card of heights stands on the right
  const CU = 0.17, CV = 0.0, CW = 0.12, CH = 0.16;
  const card = new THREE.Mesh(new THREE.PlaneGeometry(CW, CH), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  card.position.set(CU, Y + CH / 2 + 0.004, -CV); card.rotation.y = -0.25; it.g.add(card);
  const back = new THREE.Mesh(new THREE.BoxGeometry(CW + 0.006, CH + 0.006, 0.003), new THREE.MeshStandardMaterial({ color: 0x3d5a73, roughness: 0.7 }));
  back.position.set(0, 0, -0.002); card.add(back);
  let rows = [];
  const drawCard = () => {
    const old = card.material.map;
    card.material.map = canvasTex(384, 512, (x, W, Hh) => {
      x.fillStyle = '#fdfcf6'; x.fillRect(0, 0, W, Hh); x.fillStyle = '#1d2630'; x.textBaseline = 'middle';
      x.font = '700 40px sans-serif'; x.textAlign = 'center'; x.fillText('n', W * 0.27, 44); x.fillText('h (cm)', W * 0.68, 44);
      x.strokeStyle = '#26303a'; x.lineWidth = 3; x.beginPath(); x.moveTo(16, 78); x.lineTo(W - 16, 78); x.moveTo(W * 0.45, 16); x.lineTo(W * 0.45, Hh - 16); x.stroke();
      x.font = '600 42px sans-serif';
      rows.forEach(([n, h], i) => { const yy = 120 + i * 62; x.fillStyle = '#1d2630'; x.fillText(String(n), W * 0.27, yy); x.fillStyle = '#a3221a'; x.fillText(h.toFixed(1), W * 0.68, yy); });
    });
    card.material.needsUpdate = true; old?.dispose?.();
  };
  // place cups: the first `n` are on the stack (bottom first), the rest are in the pile (taken from its top)
  let n = 0;
  const topOf = (count) => (count <= 0 ? 0 : H + (count - 1) * STEP);
  const layout = (count) => {
    for (let i = 0; i < NC; i++) {
      const c = cups[i];
      if (i < count) c.position.set(STACK[0], Y + i * STEP, -STACK[1]);
      else { const j = NC - 1 - i; c.position.set(PILE[0], Y + j * STEP, -PILE[1]); } // cup 0 is the pile's top, cup NC−1 its bottom
    }
  };
  const showPtr = (h) => { ptr.visible = h > 0; const w = RU - STACK[0] + 0.03; ptr.scale.x = w / 0.1; ptr.position.set(STACK[0] + w / 2 - 0.03, Y + h + 0.002, -RV + 0.012); };
  it.hcm = () => topOf(n) * 100; // in cm
  // move the next cup from the pile onto the stack (k: 0 → 1)
  it.addCup = (k) => {
    const i = n, c = cups[i]; if (!c) return;
    const j = NC - 1 - i, from = new THREE.Vector3(PILE[0], Y + j * STEP, -PILE[1]), to = new THREE.Vector3(STACK[0], Y + i * STEP, -STACK[1]);
    const e = ease(clamp01(k)); c.position.lerpVectors(from, to, e); c.position.y += arc(e, 0.07);
    showPtr(topOf(n));
    if (k >= 1) { n += 1; showPtr(topOf(n)); }
  };
  it.record = () => { rows.push([n, topOf(n) * 100]); drawCard(); };
  it.count = () => n;
  it.reset = () => { n = 0; rows = []; layout(0); showPtr(0); drawCard(); };
  const W = at3(it, Y);
  it.at = (q) => {
    if (q === 'top') return W(STACK[0], STACK[1], topOf(n) + 0.02);
    if (q === 'ruler') return W(RU, RV, topOf(n) + 0.01);
    if (q === 'pile') return W(PILE[0], PILE[1], topOf(NC - n) + 0.02);
    if (q === 'card') return W(CU, CV, CH + 0.03);
    if (q === 'rim') return W(STACK[0] - 0.045, STACK[1], topOf(n) - 0.006);
    return W(0, 0, 0.1);
  };
  it.reset();
  it.noGrab = true; it.height = 0.25; it.radius = 0.24; it.grabY = 0.01; return it;
}

// ------------------------------------------------------------------ a square of paper of side 2 units (1 unit = 10 cm): fold its four corners to the centre
export function cornerFold(o = {}) {
  const it = new Item('mcornerfold', { ...o, name: o.name || { en: 'A square sheet of paper (side 20 cm) and a ruler', hi: 'काग़ज़ की एक वर्गाकार शीट (भुजा 20 cm) और एक रूलर', hg: 'Kaagaz ki ek square sheet (side 20 cm) aur ek ruler' } });
  const Y = 0.003, A = 0.1, C = [-0.03, -0.005]; // half side; centre
  it.g.add(board(-0.22, -0.13, 0.22, 0.13, '#b98a5a'));
  const FRONT = 0xf2c94c, BACK = 0xfbfaf4;
  const two = (pts, y = 0) => { // a piece of paper: coloured on top, white underneath
    const g = new THREE.Group();
    g.add(flat(pts, paper(FRONT, { side: THREE.FrontSide }), y));
    g.add(flat(pts, paper(BACK, { side: THREE.BackSide }), y));
    g.add(outline(pts, ink(0x8a7f68), y + 0.0002, true));
    return g;
  };
  const P = (x, y) => [C[0] + x, C[1] + y];
  const mids = [P(0, -A), P(A, 0), P(0, A), P(-A, 0)];
  const corners = [P(A, -A), P(A, A), P(-A, A), P(-A, -A)];
  // the middle diamond stays on the table, with the lines that cut the sheet into 4 unit squares
  const base = new THREE.Group(); base.position.y = Y; it.g.add(base);
  base.add(two(mids));
  const grid = new THREE.Group(); grid.add(dashed([P(-A, 0), P(A, 0)], 0x6b5a2a, 0.0005, 0.004)); grid.add(dashed([P(0, -A), P(0, A)], 0x6b5a2a, 0.0005, 0.004)); base.add(grid);
  // the new square's side, marked in blue when it is measured
  const sideLine = outline([mids[0], mids[1]], new THREE.LineBasicMaterial({ color: 0x1f4f9a }), 0.003, false); sideLine.visible = false; base.add(sideLine);
  // four flaps, each a triangle (corner, mid, mid) turned over its crease
  const flaps = corners.map((cn, i) => {
    const m1 = mids[i], m2 = mids[(i + 1) % 4];
    const mid = [(m1[0] + m2[0]) / 2, (m1[1] + m2[1]) / 2], d = [m2[0] - m1[0], m2[1] - m1[1]], L = Math.hypot(d[0], d[1]); d[0] /= L; d[1] /= L;
    const th = Math.atan2(d[1], d[0]), nz = [Math.sin(th), -Math.cos(th)];
    const loc = (p) => { const q = [p[0] - mid[0], p[1] - mid[1]]; const a = q[0] * d[0] + q[1] * d[1], b = q[0] * nz[0] + q[1] * nz[1]; return [a, -b]; };
    const outer = new THREE.Group(); outer.position.set(mid[0], Y + 0.0012 + i * 0.0003, -mid[1]); outer.rotation.y = th; it.g.add(outer);
    const inner = new THREE.Group(); outer.add(inner);
    inner.add(two([cn, m1, m2].map(loc)));
    const bc = loc(cn)[1] * -1; // the corner's local z
    return { inner, sign: -Math.sign(bc), crease: [m1, m2] };
  });
  const creases = flaps.map((f) => { const l = dashed(f.crease, 0x8a5a10, 0.0035, 0.003); l.visible = false; it.g.add(l); return l; });
  // the ruler laid along the side from mid 0 to mid 1 (the bottom-right side of the new square)
  const RLEN = 0.17, RW = 0.026;
  const rtex = canvasTex(1024, 160, (x, W, Hh) => {
    x.fillStyle = '#f3e3a8'; x.fillRect(0, 0, W, Hh); x.strokeStyle = '#26303a'; x.fillStyle = '#26303a';
    const px = (mm) => 24 + (mm / 160) * (W - 48);
    for (let mm = 0; mm <= 160; mm++) { const len = mm % 10 === 0 ? 70 : mm % 5 === 0 ? 48 : 28; x.lineWidth = mm % 10 === 0 ? 3 : 1.5; x.beginPath(); x.moveTo(px(mm), 0); x.lineTo(px(mm), len); x.stroke();
      if (mm % 10 === 0) { x.font = '700 44px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillText(String(mm / 10), px(mm), Hh - 18); } }
  });
  const ruler = new THREE.Group(); it.g.add(ruler); ruler.visible = false;
  const rb = new THREE.Mesh(new THREE.BoxGeometry(RLEN, 0.003, RW), new THREE.MeshStandardMaterial({ color: 0xe8d590, roughness: 0.6 })); ruler.add(rb);
  const rf = new THREE.Mesh(new THREE.PlaneGeometry(RLEN, RW), new THREE.MeshBasicMaterial({ map: rtex })); rf.rotation.x = -Math.PI / 2; rf.position.y = 0.0016; ruler.add(rf);
  // the ruler's 0 is 24/1024 of its length from its end; its ticks are along its edge nearer the paper
  const s0 = mids[0], s1 = mids[1], sd = [(s1[0] - s0[0]) / Math.hypot(s1[0] - s0[0], s1[1] - s0[1]), (s1[1] - s0[1]) / Math.hypot(s1[0] - s0[0], s1[1] - s0[1])];
  const out = [sd[1], -sd[0]]; // away from the centre
  const z0 = RLEN * (24 / 1024) - RLEN / 2; // the 0 mark, from the ruler's middle
  const rAng = Math.atan2(sd[1], sd[0]);
  const rulerAt = (k) => {
    const cx = s0[0] - sd[0] * z0 + out[0] * (RW / 2 + 0.001), cy = s0[1] - sd[1] * z0 + out[1] * (RW / 2 + 0.001);
    const fx = cx + out[0] * 0.08, fy = cy + out[1] * 0.08, e = ease(clamp01(k));
    ruler.position.set(lerp(fx, cx, e), Y + 0.006 + arc(e, 0.02), -lerp(fy, cy, e)); ruler.rotation.y = rAng;
  };
  it.fold = (i, k) => { const f = flaps[i]; f.inner.rotation.x = f.sign * Math.PI * ease(clamp01(k)); creases[i].visible = k > 0.98; };
  it.measure = (k) => { ruler.visible = k > 0; rulerAt(k); sideLine.visible = k > 0.95; };
  it.reset = () => { flaps.forEach((f, i) => it.fold(i, 0)); it.measure(0); };
  const W = at3(it, Y);
  it.at = (q) => {
    if (q === 'centre') return W(C[0], C[1], 0.01);
    if (q === 'corner') return W(corners[0][0], corners[0][1], 0.01);
    if (q === 'flap0') return W(C[0] + A * 0.35, C[1] - A * 0.35, 0.01);
    if (q === 'unit') return W(C[0] + A / 2, C[1] + A / 2 + 0.02, 0.01);
    if (q === 'side') return W((s0[0] + s1[0]) / 2 + out[0] * 0.035, (s0[1] + s1[1]) / 2 + out[1] * 0.035, 0.01);
    if (q === 'left') return W(C[0] - A - 0.02, C[1] + 0.02, 0.01);
    if (q === 'right') return W(C[0] + A + 0.075, C[1] + 0.06, 0.01);
    if (q === 'rightlow') return W(C[0] + A + 0.075, C[1] - 0.0, 0.01);
    if (q === 'top') return W(C[0], C[1] + A + 0.01, 0.01);
    return W(C[0], C[1]);
  };
  it.reset();
  it.noGrab = true; it.height = 0.01; it.radius = 0.22; it.grabY = 0.005; return it;
}
