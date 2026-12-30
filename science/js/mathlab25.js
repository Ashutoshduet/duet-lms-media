// Maths lab, batch 25: two sticks laid crossing each other as the diagonals of a quadrilateral, with a thread tied round
// their four ends; the sticks can be turned about the crossing and slid along each other, and the thread shows the
// quadrilateral they make, with its sides and angles written in front (Class 9, Propositions and their Converses);
// and paper strips pasted side by side on a sheet of squared paper, a staircase whose every step rises by the same
// amount (an AP) next to one whose steps keep growing (not an AP) (Class 10, Arithmetic Progressions).
// Flat pieces are drawn in (u, v) on the table: u to the right, v away from the student (world x = u, z = -v).
import * as THREE from 'three';
import { Item } from './apparatus.js';
import { canvasTex } from './mats.js';
import { paper, flat, ease, clamp01, rect, board, dashed } from './mathlab2.js';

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

// ------------------------------------------------------------------ two sticks as diagonals, a thread round their ends
// The state of the sticks: AC lies along the u axis (turned by turnA), BD is turned by ang from AC; tA and tB say where
// along each stick the crossing point O is (0.5: the middle). Lengths are in metres (1 cm = 0.01).
const O0 = [0, 0.03]; // the crossing point on the board
const SY = 0.006; // height of the sticks' axes
export const QUADS = {
  square: { la: 0.2, lb: 0.2, ang: 90, tA: 0.5, tB: 0.5, turnA: 0 },
  rect60: { la: 0.2, lb: 0.2, ang: 55, tA: 0.5, tB: 0.5, turnA: 0 },
  para: { la: 0.22, lb: 0.13, ang: 55, tA: 0.5, tB: 0.5, turnA: 0 },
  para2: { la: 0.22, lb: 0.13, ang: 120, tA: 0.5, tB: 0.5, turnA: 0 },
  kite: { la: 0.22, lb: 0.13, ang: 120, tA: 0.5, tB: 0.2, turnA: 0 },
  rhombus: { la: 0.22, lb: 0.13, ang: 90, tA: 0.5, tB: 0.5, turnA: 0 },
};
export function diagonalSticks(o = {}) {
  const it = new Item('mdiagsticks', { ...o, name: o.name || { en: 'Two sticks as the diagonals of a quadrilateral, with a thread round their ends', hi: 'चतुर्भुज के विकर्णों की तरह रखी दो डंडियाँ, सिरों पर बँधे धागे के साथ', hg: 'Quadrilateral ke diagonals ki tarah rakhi do dandiyan, siron par bandhe dhaage ke saath' } });
  const Y = 0.003;
  it.g.add(board(-0.25, -0.17, 0.25, 0.165, '#b98a5a'));
  it.g.add(flat(rect(-0.24, -0.1, 0.24, 0.155), paper(0xf6f1e3), Y + 0.0002));
  it.g.add(flat(rect(-0.24, -0.165, 0.24, -0.106), paper(0xfff8e1), Y + 0.0004));
  const rows = [0, 1].map((i) => { const l = fitLabel('', 0.46, 0.022, '#0d47a1', Y + 0.0009); l.position.set(0, Y + 0.0009, 0.12 + i * 0.026); l.visible = false; it.g.add(l); return l; });
  // the two sticks: AC light wood, BD dark wood, with coloured tips
  const stick = (col) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.0032, 0.0032, 1, 12), new THREE.MeshStandardMaterial({ color: col, roughness: 0.6 })); it.g.add(m); return m; };
  const sA = stick(0xd7a45f), sB = stick(0x6d4c41);
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.012, 16), new THREE.MeshStandardMaterial({ color: 0x546e7a, metalness: 0.4, roughness: 0.4 }));
  it.g.add(pin);
  // the thread round the four ends, and a light fill inside it
  const thread = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(0, 0, 0), V(0, 0, 0), V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)]), new THREE.LineBasicMaterial({ color: 0xc62828 }));
  thread.frustumCulled = false; it.g.add(thread);
  const fillMat = new THREE.MeshBasicMaterial({ color: 0xffcdd2, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide });
  const fillGeo = new THREE.BufferGeometry(); fillGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(18), 3));
  const fill = new THREE.Mesh(fillGeo, fillMat); fill.frustumCulled = false; fill.renderOrder = 1; it.g.add(fill);
  // corner names and side lengths lying on the paper
  const names = ['A', 'B', 'C', 'D'].map((n) => { const l = fitLabel(n, 0.018, 0.018, '#1d2630', Y + 0.001); it.g.add(l); return l; });
  const sides = [0, 1, 2, 3].map(() => { const l = fitLabel('', 0.05, 0.013, '#b71c1c', Y + 0.0011); it.g.add(l); return l; });
  const oName = fitLabel('O', 0.014, 0.014, '#37474f', Y + 0.001); it.g.add(oName);
  // a small square marking a right angle at O
  const rmark = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)]), new THREE.LineBasicMaterial({ color: 0x1565c0 })); rmark.frustumCulled = false; it.g.add(rmark);
  let st = { ...QUADS.square }, threadOn = false, sideOn = false;
  const pts = () => {
    const a = (st.turnA * Math.PI) / 180, b = a + (st.ang * Math.PI) / 180;
    const ua = [Math.cos(a), Math.sin(a)], ub = [Math.cos(b), Math.sin(b)];
    const P = (u, l, t) => [O0[0] + u[0] * l * t, O0[1] + u[1] * l * t];
    // A and C at the ends of the first stick, B and D of the second
    return { A: P(ua, st.la, -st.tA), C: P(ua, st.la, 1 - st.tA), B: P(ub, st.lb, -st.tB), D: P(ub, st.lb, 1 - st.tB), ua, ub };
  };
  const place = (m, p, q) => { const a = V(p[0], Y + SY, -p[1]), b = V(q[0], Y + SY, -q[1]); m.position.copy(a.clone().add(b).multiplyScalar(0.5)); m.scale.set(1, a.distanceTo(b) + 0.012, 1); m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); };
  const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  const angAt = (p, q, r) => { const a = [q[0] - p[0], q[1] - p[1]], b = [r[0] - p[0], r[1] - p[1]]; return (Math.acos(Math.max(-1, Math.min(1, (a[0] * b[0] + a[1] * b[1]) / (Math.hypot(...a) * Math.hypot(...b))))) * 180) / Math.PI; };
  const draw = () => {
    const p = pts(), Q = [p.A, p.B, p.C, p.D];
    place(sA, p.A, p.C); place(sB, p.B, p.D);
    pin.position.set(O0[0], Y + SY, -O0[1]);
    const ty = Y + SY + 0.0035;
    const tp = [...Q, Q[0]].map(([u, v]) => V(u, ty, -v));
    thread.geometry.setFromPoints(tp); thread.visible = threadOn;
    const f = fillGeo.attributes.position.array, tri = [0, 1, 2, 0, 2, 3]; tri.forEach((i, j) => { f[j * 3] = Q[i][0]; f[j * 3 + 1] = Y + 0.0006; f[j * 3 + 2] = -Q[i][1]; });
    fillGeo.attributes.position.needsUpdate = true; fillGeo.computeBoundingSphere(); fill.visible = threadOn;
    // names just outside each corner, side lengths just outside each side
    Q.forEach((q, i) => { const d = [q[0] - O0[0], q[1] - O0[1]], n = Math.hypot(...d) || 1; names[i].position.set(q[0] + (d[0] / n) * 0.016, Y + 0.001, -(q[1] + (d[1] / n) * 0.016)); });
    oName.position.set(O0[0] + 0.012, Y + 0.001, -(O0[1] - 0.012));
    const cx = (Q[0][0] + Q[1][0] + Q[2][0] + Q[3][0]) / 4, cy = (Q[0][1] + Q[1][1] + Q[2][1] + Q[3][1]) / 4;
    for (let i = 0; i < 4; i++) {
      const a = Q[i], b = Q[(i + 1) % 4], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], d = [m[0] - cx, m[1] - cy], n = Math.hypot(...d) || 1;
      sides[i].position.set(m[0] + (d[0] / n) * 0.016, Y + 0.0011, -(m[1] + (d[1] / n) * 0.016)); sides[i].setText(`${(dist(a, b) * 100).toFixed(1)} cm`); sides[i].visible = sideOn && threadOn;
    }
    const right = Math.abs(st.ang - 90) < 0.5, s = 0.012;
    if (right) { const a = [O0[0] + p.ua[0] * s, O0[1] + p.ua[1] * s], c = [a[0] + p.ub[0] * s, a[1] + p.ub[1] * s], b = [O0[0] + p.ub[0] * s, O0[1] + p.ub[1] * s];
      rmark.geometry.setFromPoints([a, c, b].map(([u, v]) => V(u, Y + 0.0012, -v))); }
    rmark.visible = right;
  };
  // move smoothly from the current state to a named one (k: 0 → 1); call with k = 0 first
  let from = { ...st };
  it.go = (name, k) => { if (k <= 0) from = { ...st }; const to = QUADS[name], e = ease(clamp01(k)); for (const key in to) st[key] = lerp(from[key], to[key], e); draw(); };
  it.thread = (on) => { threadOn = on; draw(); };
  it.sides = (on) => { sideOn = on; draw(); };
  // the sides, angles and diagonals of the quadrilateral now
  it.measure = () => { const p = pts(), Q = [p.A, p.B, p.C, p.D];
    return { s: Q.map((q, i) => +(dist(q, Q[(i + 1) % 4]) * 100).toFixed(1)), a: Q.map((q, i) => Math.round(angAt(q, Q[(i + 3) % 4], Q[(i + 1) % 4]))), d: [+(st.la * 100).toFixed(1), +(st.lb * 100).toFixed(1)] }; };
  it.row = (i, txt, c) => { rows[i].visible = !!txt; if (txt) rows[i].setText(txt, c); };
  it.reset = () => { st = { ...QUADS.square }; threadOn = false; sideOn = false; rows.forEach((_, i) => it.row(i, null)); draw(); };
  const W = (u, y, v) => it.g.localToWorld(V(u, Y + y, -v));
  // 'A' … 'D', 'O': just above that point; 'row0' / 'row1': at the writing in front
  it.at = (q) => {
    const p = pts(); if (p[q]) return W(p[q][0], 0.02, p[q][1]); if (q === 'O') return W(O0[0], 0.02, O0[1]);
    if (q === 'row0') return W(0, 0.01, -0.12); if (q === 'row1') return W(0, 0.01, -0.146);
    return W(0, 0.1, 0);
  };
  it.camView = { p: V(0, 0.5, 0.5), t: V(0, 0.02, 0.0) };
  it.reset();
  it.noGrab = true; it.height = 0.05; it.radius = 0.26; it.grabY = 0.01; return it;
}

// ------------------------------------------------------------------ paper strips pasted on squared paper: an AP staircase
const CM = 0.015; // 1 cm on the squared paper (drawn a little larger than life so the numbers can be read)
const SW = 2 * CM, SP = 2.6 * CM; // strip width (2 cm) and pitch
const BASE = -0.085; // where the strips stand on the sheet (v)
export const AP = [3, 5, 7, 9, 11], NOTAP = [1, 2, 4, 8];
const AP_U0 = -0.21, NA_U0 = 0.055;
const stripU = (set, i) => (set === 'ap' ? AP_U0 : NA_U0) + i * SP;
export function apStrips(o = {}) {
  const it = new Item('mapstrips', { ...o, name: o.name || { en: 'Paper strips pasted side by side on squared paper', hi: 'ग्राफ़ पेपर पर साथ-साथ चिपकाई काग़ज़ की पट्टियाँ', hg: 'Graph paper par saath-saath chipkaai kaagaz ki pattiyan' } });
  const Y = 0.003;
  it.g.add(board(-0.25, -0.17, 0.25, 0.165, '#b98a5a'));
  // squared paper with 1 cm squares
  const gw = 0.48, gd = 0.255, g0v = -0.1;
  const gt = canvasTex(1024, Math.round((1024 * gd) / gw), (x, W, H) => {
    const s = W / gw; x.fillStyle = '#fbfaf3'; x.fillRect(0, 0, W, H);
    const mn = CM / 2, off = (BASE - g0v) % CM, uoff = (gw / 2 + AP_U0 - SW / 2) % CM;
    for (let i = 0; uoff + i * mn <= gw + 1e-6; i++) { x.strokeStyle = i % 2 ? '#e3ecf0' : '#b5cbd6'; x.lineWidth = i % 2 ? 1 : 1.8; const px = (uoff + i * mn) * s; x.beginPath(); x.moveTo(px, 0); x.lineTo(px, H); x.stroke(); }
    for (let j = 0; off + j * mn <= gd + 1e-6; j++) { x.strokeStyle = j % 2 ? '#e3ecf0' : '#b5cbd6'; x.lineWidth = j % 2 ? 1 : 1.8; const py = H - (off + j * mn) * s; x.beginPath(); x.moveTo(0, py); x.lineTo(W, py); x.stroke(); }
  });
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(gw, gd), new THREE.MeshStandardMaterial({ map: gt, roughness: 0.9 }));
  sheet.rotation.x = -Math.PI / 2; sheet.position.set(0, Y + 0.0003, -(g0v + gd / 2)); it.g.add(sheet);
  // the base line the strips stand on
  it.g.add(dashed([[-0.235, BASE], [0.235, BASE]], 0x37474f, Y + 0.0008, 0.006));
  it.g.add(flat(rect(-0.24, -0.165, 0.24, -0.106), paper(0xfff8e1), Y + 0.0004));
  const rows = [0, 1].map((i) => { const l = fitLabel('', 0.46, 0.022, '#0d47a1', Y + 0.0009); l.position.set(0, Y + 0.0009, 0.12 + i * 0.026); l.visible = false; it.g.add(l); return l; });
  // titles under each group
  const titles = [[stripU('ap', 2), '#1b5e20'], [(stripU('na', 0) + stripU('na', 3)) / 2, '#b71c1c']].map(([u, col]) => { const l = fitLabel('', 0.2, 0.016, col, Y + 0.001); l.position.set(u, Y + 0.001, -(BASE - 0.012)); l.visible = false; it.g.add(l); return l; });
  // a strip: a thin paper box standing from the base line; its top piece (the jump over the strip before) can be coloured
  const mk = (set, n, i, col) => {
    const g = new THREE.Group(); const u = stripU(set, i);
    const body = new THREE.Mesh(new THREE.BoxGeometry(SW, 0.0008, 1), new THREE.MeshStandardMaterial({ color: col, roughness: 0.85 }));
    const jump = new THREE.Mesh(new THREE.BoxGeometry(SW, 0.0009, 1), new THREE.MeshStandardMaterial({ color: 0xffca28, roughness: 0.8 }));
    jump.visible = false; g.add(body, jump);
    const num = fitLabel(String(n), 0.03, 0.016, '#1d2630', 0); g.add(num);
    const jl = fitLabel('', SW * 0.9, 0.013, '#6d2c00', 0); jl.visible = false; g.add(jl);
    g.position.set(u, Y + 0.0012, 0); it.g.add(g);
    const s = { set, n, i, g, body, jump, num, jl, k: 0, prev: i ? (set === 'ap' ? AP : NOTAP)[i - 1] : 0 };
    s.draw = () => { const h = Math.max(0.0005, n * CM * s.k); body.scale.z = h; body.position.set(0, 0, -(BASE + h / 2)); g.visible = s.k > 0;
      num.position.set(0, 0.0012, -(BASE + h + 0.01)); num.visible = s.k >= 1;
      const jh = (n - s.prev) * CM; jump.scale.z = jh; jump.position.set(0, 0.0003, -(BASE + n * CM - jh / 2)); jl.position.set(0, 0.0014, -(BASE + n * CM - jh / 2)); };
    s.draw(); return s;
  };
  const ap = AP.map((n, i) => mk('ap', n, i, [0x81c784, 0x66bb6a, 0x4caf50, 0x43a047, 0x388e3c][i]));
  const na = NOTAP.map((n, i) => mk('na', n, i, [0xef9a9a, 0xe57373, 0xef5350, 0xe53935][i]));
  const set = (s) => (s === 'ap' ? ap : na);
  // the line along the tops of the strips
  const topLine = { ap: null, na: null };
  for (const s of ['ap', 'na']) { const arr = s === 'ap' ? AP : NOTAP; const l = dashed(arr.map((n, i) => [stripU(s, i), BASE + n * CM]), s === 'ap' ? 0x1b5e20 : 0xb71c1c, Y + 0.0025, 0.004); l.visible = false; it.g.add(l); topLine[s] = l; }
  // paste the strips of one set one after another (k: 0 → 1)
  it.paste = (s, k) => { const a = set(s), n = a.length, g = 0.6; a.forEach((q, i) => { q.k = ease(clamp01(k * (n * g + 1) - i * g)); q.draw(); }); };
  // colour the piece of each strip that sticks out above the one before, and write how much it is
  it.jumps = (s, on) => { set(s).forEach((q) => { if (!q.i) return; q.jump.visible = on; q.jl.visible = on; q.jl.setText(`+${q.n - q.prev}`); }); };
  it.tops = (s, on) => { topLine[s].visible = on; };
  it.title = (s, txt) => { const l = titles[s === 'ap' ? 0 : 1]; l.visible = !!txt; if (txt) l.setText(txt); };
  it.row = (i, txt, c) => { rows[i].visible = !!txt; if (txt) rows[i].setText(txt, c); };
  it.reset = () => { [...ap, ...na].forEach((q) => { q.k = 0; q.jump.visible = false; q.jl.visible = false; q.draw(); }); it.tops('ap', false); it.tops('na', false); it.title('ap', null); it.title('na', null); rows.forEach((_, i) => it.row(i, null)); };
  const W = (u, y, v) => it.g.localToWorld(V(u, Y + y, -v));
  // 'ap2', 'na3': just above the top of that strip; 'row0' / 'row1': at the writing in front
  it.at = (q) => {
    const m = /^(ap|na)(\d)$/.exec(q); if (m) { const arr = m[1] === 'ap' ? AP : NOTAP; return W(stripU(m[1], +m[2]), 0.012, BASE + arr[+m[2]] * CM + 0.016); }
    if (q === 'row0') return W(0, 0.01, -0.12); if (q === 'row1') return W(0, 0.01, -0.146);
    return W(0, 0.1, 0);
  };
  it.camView = { p: V(0, 0.5, 0.5), t: V(0, 0.02, 0.0) };
  it.reset();
  it.noGrab = true; it.height = 0.05; it.radius = 0.26; it.grabY = 0.01; return it;
}
