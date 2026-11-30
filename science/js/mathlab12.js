// Maths lab, batch 12: a paper quadrilateral whose side midpoints are found by folding and joined, with a tracing of
// one side slid onto the opposite side (Class 9, Quadrilaterals: the midpoints of any quadrilateral make a
// parallelogram, each side parallel to a diagonal and half of it), and an orange of radius 4 cm whose peel is laid in
// four circles of the same radius (Class 9, Math of Space: Surface Area and Volume: the surface of a sphere is 4πr²).
// Flat pieces are drawn in (u, v) on the table: u to the right, v away from the student (world x = u, z = -v).
import * as THREE from 'three';
import { Item } from './apparatus.js';
import { canvasTex } from './mats.js';
import { paper, ink, flat, outline, dashed, ease, lerp, clamp01, board, topLabel } from './mathlab2.js';

const at3 = (it, Y) => (u, v, up = 0.02) => it.g.localToWorld(new THREE.Vector3(u, Y + up, -v));
const letter = (t, s = 0.03, color = '#1d2630') => { const m = topLabel(t, s, s, color, 0); m.renderOrder = 4; return m; };
const arc = (k, h) => Math.sin(Math.PI * clamp01(k)) * h;
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

// a flat coloured strip on the table from p to q (only the first fraction k of it is shown)
function strip(color, w = 0.0028) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(1, 0.0008, w), new THREE.MeshBasicMaterial({ color }));
  m.renderOrder = 3; m.visible = false;
  m.span = (p, q, k = 1, y = 0.001) => {
    const e = clamp01(k), dx = (q[0] - p[0]) * e, dv = (q[1] - p[1]) * e, L = Math.hypot(dx, dv);
    m.visible = L > 1e-4; if (!m.visible) return;
    m.scale.x = L; m.position.set(p[0] + dx / 2, y, -(p[1] + dv / 2)); m.rotation.y = Math.atan2(dv, dx);
  };
  return m;
}
function dot(color, r = 0.0045) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.0016, 20), new THREE.MeshBasicMaterial({ color }));
  m.renderOrder = 4; m.visible = false; return m;
}

// ------------------------------------------------------------------ a paper quadrilateral ABCD: midpoints by folding, PQRS, a tracing slid onto the opposite side
export function midQuad(o = {}) {
  const it = new Item('mmidquad', { ...o, name: o.name || { en: 'A paper quadrilateral, tracing paper and a ruler', hi: 'काग़ज़ का एक चतुर्भुज, ट्रेसिंग पेपर और एक रूलर', hg: 'Kaagaz ka ek quadrilateral, tracing paper aur ek ruler' } });
  const Y = 0.003;
  it.g.add(board(-0.2, -0.12, 0.2, 0.12, '#b98a5a'));
  // AC is 20 cm (a 4 : 3 slope), so each side of PQRS next to it is 10 cm
  const A = [-0.09, -0.06], B = [0.1, -0.075], C = [0.07, 0.06], D = [-0.07, 0.07];
  const Vx = [A, B, C, D], names = ['A', 'B', 'C', 'D'];
  const M = [mid(A, B), mid(B, C), mid(C, D), mid(D, A)], mnames = ['P', 'Q', 'R', 'S'];
  const sheet = new THREE.Group(); sheet.position.y = Y; it.g.add(sheet);
  sheet.add(flat(Vx, paper(0xbfe0f2), 0));
  sheet.add(outline(Vx, ink(0x1d3a52), 0.0004, true));
  const cen = [(A[0] + B[0] + C[0] + D[0]) / 4, (A[1] + B[1] + C[1] + D[1]) / 4];
  const away = (p, d) => { const x = p[0] - cen[0], y = p[1] - cen[1], L = Math.hypot(x, y); return [p[0] + (x / L) * d, p[1] + (y / L) * d]; };
  Vx.forEach((p, i) => { const q = away(p, 0.017), l = letter(names[i], 0.034); l.position.set(q[0], 0.001, -q[1]); sheet.add(l); });
  // the parallelogram PQRS, shaded when it is complete
  const fill = flat(M, paper(0xffd75e, { transparent: true, opacity: 0.75, depthWrite: false }), 0.0006); fill.visible = false; fill.renderOrder = 2; sheet.add(fill);
  // the diagonal AC
  const diag = dashed([A, C], 0x7a2f8f, 0.0012, 0.005); diag.visible = false; sheet.add(diag);
  const diagS = strip(0x7a2f8f, 0.0016); sheet.add(diagS);
  // folding: two red marks run in from both ends of a side and meet at its middle, which is marked with a dot and a letter
  const runA = dot(0xc0392b, 0.0035), runB = dot(0xc0392b, 0.0035); sheet.add(runA, runB);
  const mdots = M.map(() => { const d = dot(0xc0392b); sheet.add(d); return d; });
  const mlets = M.map((p, i) => { const q = away(p, 0.016), l = letter(mnames[i], 0.032, '#b0170c'); l.position.set(q[0], 0.0014, -q[1]); l.visible = false; sheet.add(l); return l; });
  const sides = M.map(() => { const s = strip(0xc0392b); sheet.add(s); return s; });
  // two tracings: a sheet of tracing paper with a copy of PQ (blue) and of QR (green)
  const trace = (p, q, color) => {
    const g = new THREE.Group(); g.visible = false; sheet.add(g);
    const dx = q[0] - p[0], dv = q[1] - p[1], L = Math.hypot(dx, dv), ang = Math.atan2(dv, dx);
    const tp = new THREE.Mesh(new THREE.BoxGeometry(L + 0.03, 0.0006, 0.03), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.45, roughness: 0.4, depthWrite: false }));
    tp.position.set(p[0] + dx / 2, 0.0024, -(p[1] + dv / 2)); tp.rotation.y = ang; tp.renderOrder = 5; g.add(tp);
    const ln = strip(color, 0.0034); ln.span(p, q, 1, 0.0032); ln.renderOrder = 6; g.add(ln);
    return { g, p, q };
  };
  const tr = [trace(M[0], M[1], 0x1f5fbf), trace(M[1], M[2], 0x1d8a3a)];
  const shift = [[M[3][0] - M[0][0], M[3][1] - M[0][1]], [M[0][0] - M[1][0], M[0][1] - M[1][1]]]; // PQ → SR, QR → PS
  it.mark = (i, k) => {
    const a = Vx[i], b = Vx[(i + 1) % 4], m = M[i], e = ease(clamp01(k));
    runA.visible = runB.visible = k > 0 && k < 1;
    const pa = [lerp(a[0], m[0], e), lerp(a[1], m[1], e)], pb = [lerp(b[0], m[0], e), lerp(b[1], m[1], e)];
    runA.position.set(pa[0], 0.0018 + arc(e, 0.012), -pa[1]); runB.position.set(pb[0], 0.0018 + arc(e, 0.012), -pb[1]);
    mdots[i].visible = mlets[i].visible = k >= 1; mdots[i].position.set(m[0], 0.0018, -m[1]);
  };
  it.join = (i, k) => { sides[i].span(M[i], M[(i + 1) % 4], k, 0.0012); if (i === 3) fill.visible = k >= 1; };
  it.slide = (j, k) => { const t = tr[j], e = ease(clamp01(k)); t.g.visible = k > 0; t.g.position.set(shift[j][0] * e, arc(e, 0.03), -shift[j][1] * e); };
  it.diagonal = (k) => { diagS.span(A, C, k, 0.0011); diag.visible = false; if (k > 0) tr.forEach((t) => { t.g.visible = false; }); };
  it.reset = () => { for (let i = 0; i < 4; i++) { it.mark(i, 0); mdots[i].visible = mlets[i].visible = false; it.join(i, 0); sides[i].visible = false; } fill.visible = false; tr.forEach((t) => { t.g.visible = false; t.g.position.set(0, 0, 0); }); diagS.visible = false; };
  const W = at3(it, Y);
  it.at = (q) => {
    const i = names.indexOf(q); if (i >= 0) { const p = away(Vx[i], 0.02); return W(p[0], p[1], 0.01); }
    const j = mnames.indexOf(q); if (j >= 0) return W(M[j][0], M[j][1], 0.01);
    if (q === 'PQ') { const p = mid(M[0], M[1]); return W(p[0], p[1], 0.01); }
    if (q === 'SR') { const p = mid(M[3], M[2]); return W(p[0], p[1], 0.01); }
    if (q === 'QR') { const p = mid(M[1], M[2]); return W(p[0], p[1], 0.01); }
    if (q === 'PS') { const p = mid(M[3], M[0]); return W(p[0], p[1], 0.01); }
    if (q === 'AC') { const p = mid(A, C); return W(p[0], p[1], 0.01); }
    if (q === 'centre') return W(cen[0], cen[1], 0.01);
    if (q === 'right') return W(0.12, 0.0, 0.01);
    if (q === 'top') return W(cen[0], 0.09, 0.01);
    return W(cen[0], cen[1]);
  };
  it.reset();
  it.noGrab = true; it.height = 0.01; it.radius = 0.22; it.grabY = 0.005; return it;
}

// ------------------------------------------------------------------ an orange (radius 4 cm), a ruler with two blocks, and four circles of radius 4 cm on paper
export function orangePeel(o = {}) {
  const it = new Item('morangepeel', { ...o, name: o.name || { en: 'An orange, a ruler, two blocks and a sheet with four circles', hi: 'एक संतरा, एक रूलर, दो गुटके और चार वृत्तों वाली एक शीट', hg: 'Ek santra, ek ruler, do blocks aur chaar circles wali ek sheet' } });
  const Y = 0.003, R = 0.04;
  it.g.add(board(-0.22, -0.12, 0.22, 0.12, '#b98a5a'));
  const OC = [-0.13, 0.01]; // the orange's centre on the table
  const CC = [[0.03, 0.05], [0.13, 0.05], [0.03, -0.05], [0.13, -0.05]]; // circle centres
  // the paper sheet for the circles
  it.g.add(flat([[-0.03, -0.105], [0.19, -0.105], [0.19, 0.105], [-0.03, 0.105]], paper(0xfbfaf4), Y + 0.0004));
  // circles: drawn as a ring that grows round
  const rings = CC.map((c) => { const m = new THREE.Mesh(new THREE.RingGeometry(R - 0.0009, R + 0.0009, 72, 1, 0, 0.001), new THREE.MeshBasicMaterial({ color: 0x26303a, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.set(c[0], Y + 0.0012, -c[1]); m.visible = false; m.renderOrder = 4; it.g.add(m); return m; });
  const radii = CC.map((c) => { const l = dashed([c, [c[0] + R, c[1]]], 0x26303a, Y + 0.0013, 0.003); l.visible = false; it.g.add(l); return l; });
  const cdots = CC.map((c) => { const d = dot(0x26303a, 0.0018); d.position.set(c[0], Y + 0.0012, -c[1]); it.g.add(d); return d; });
  const nums = CC.map((c, i) => { const l = letter(String(i + 1), 0.022, '#5a4a2a'); const s = i % 2 ? 1 : -1; l.position.set(c[0] + s * (R + 0.012), Y + 0.0014, -(c[1] + (i < 2 ? 1 : -1) * (R - 0.004))); l.visible = false; it.g.add(l); return l; });
  // the fruit inside (pale), and the peel as 16 pieces: 2 halves × 8 slices, each from a pole to the equator
  const oy = Y + R + 0.001;
  const fruit = new THREE.Mesh(new THREE.SphereGeometry(R * 0.955, 40, 28), new THREE.MeshStandardMaterial({ color: 0xf6c27a, roughness: 0.8 }));
  fruit.position.set(OC[0], oy, -OC[1]); it.g.add(fruit);
  const NS = 6, NT = 10, peelMat = new THREE.MeshStandardMaterial({ color: 0xf08a1c, emissive: 0x6a2a00, roughness: 0.62, side: THREE.DoubleSide });
  const idx = []; for (let b = 0; b < NT; b++) for (let a = 0; a < NS; a++) { const p0 = b * (NS + 1) + a; idx.push(p0, p0 + NS + 1, p0 + 1, p0 + 1, p0 + NS + 1, p0 + NS + 2); }
  const pieces = [];
  for (let n = 0; n < 16; n++) {
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((NS + 1) * (NT + 1) * 3), 3)); geo.setIndex(idx);
    const m = new THREE.Mesh(geo, peelMat); it.g.add(m);
    const top = n < 8, j = n % 8, c = Math.floor(n / 4), q = n % 4;
    pieces.push({ m, top, j, c, q, lift: 0, k: 0 });
  }
  const pos = (pc, a, b, out) => {
    // on the orange
    const phi = (pc.j + a) * (Math.PI / 4), th = b * (Math.PI / 2), rr = R * (1.0 + 0.12 * pc.lift);
    const sx = OC[0] + rr * Math.sin(th) * Math.cos(phi), sy = oy + (pc.top ? 1 : -1) * rr * Math.cos(th), sz = -OC[1] + rr * Math.sin(th) * Math.sin(phi);
    // flat in its quarter of circle c
    const ang = (pc.q + a) * (Math.PI / 2), r = b * R * 0.985, cc = CC[pc.c];
    const fx = cc[0] + r * Math.cos(ang), fy = Y + 0.0016 + pc.q * 0.0001, fz = -(cc[1] + r * Math.sin(ang));
    const e = ease(clamp01(pc.k)), h = arc(e, 0.08);
    out[0] = lerp(sx, fx, e); out[1] = lerp(sy, fy, e) + h; out[2] = lerp(sz, fz, e);
  };
  const tmp = [0, 0, 0];
  const update = (pc) => {
    const arr = pc.m.geometry.attributes.position.array; let w = 0;
    for (let b = 0; b <= NT; b++) for (let a = 0; a <= NS; a++) { pos(pc, a / NS, b / NT, tmp); arr[w++] = tmp[0]; arr[w++] = tmp[1]; arr[w++] = tmp[2]; }
    pc.m.geometry.attributes.position.needsUpdate = true; pc.m.geometry.computeVertexNormals(); pc.m.geometry.computeBoundingSphere();
  };
  // the ruler in front of the orange, with a block touching each side of it
  const RLEN = 0.15 * 1024 / 976, RW = 0.026, RV = OC[1] - R - RW / 2 - 0.004;
  const rtex = canvasTex(1024, 160, (x, Wd, Hh) => {
    x.fillStyle = '#f3e3a8'; x.fillRect(0, 0, Wd, Hh); x.strokeStyle = '#26303a'; x.fillStyle = '#26303a';
    const px = (mm) => 24 + (mm / 150) * (Wd - 48);
    for (let mm = 0; mm <= 150; mm++) { const len = mm % 10 === 0 ? 70 : mm % 5 === 0 ? 48 : 28; x.lineWidth = mm % 10 === 0 ? 3 : 1.5; x.beginPath(); x.moveTo(px(mm), 0); x.lineTo(px(mm), len); x.stroke();
      if (mm % 10 === 0) { x.font = '700 44px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillText(String(mm / 10), px(mm), Hh - 18); } }
  });
  const ruler = new THREE.Group(); it.g.add(ruler); ruler.visible = false;
  const rb = new THREE.Mesh(new THREE.BoxGeometry(RLEN, 0.003, RW), new THREE.MeshStandardMaterial({ color: 0xe8d590, roughness: 0.6 })); ruler.add(rb);
  const rf = new THREE.Mesh(new THREE.PlaneGeometry(RLEN, RW), new THREE.MeshBasicMaterial({ map: rtex })); rf.rotation.x = -Math.PI / 2; rf.position.y = 0.0016; ruler.add(rf);
  // the ruler's 0 is 24/1024 of its length from its left end and its 15 cm span real 15 cm; its 2 cm mark is under the orange's left edge
  const cmU = (RLEN * (1024 - 48) / 1024) / 150 * 10, u0 = -RLEN / 2 + RLEN * 24 / 1024;
  const rx = (OC[0] - R) - (u0 + 2 * cmU);
  ruler.position.set(rx, Y + 0.0015, -RV);
  const blockMat = new THREE.MeshStandardMaterial({ color: 0x8a5a32, roughness: 0.7 });
  const blocks = [-1, 1].map((s) => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.07, 0.04), blockMat); b.visible = false; it.g.add(b); return { b, s }; });
  const dline = strip(0xc0392b, 0.002); it.g.add(dline);
  it.measure = (k) => {
    const e = ease(clamp01(k)); ruler.visible = k > 0;
    blocks.forEach(({ b, s }) => { b.visible = k > 0; const tu = OC[0] + s * (R + 0.006), fu = tu + s * 0.05; b.position.set(lerp(fu, tu, e), Y + 0.035, -(OC[1] - 0.006)); });
    if (k >= 1) dline.span([OC[0] - R, RV + RW / 2 + 0.002], [OC[0] + R, RV + RW / 2 + 0.002], 1, Y + 0.004); else dline.visible = false;
  };
  it.draw = (i, k) => {
    const m = rings[i], e = clamp01(k); m.visible = e > 0; m.geometry.dispose(); m.geometry = new THREE.RingGeometry(R - 0.0009, R + 0.0009, 72, 1, 0, Math.max(0.001, e * Math.PI * 2));
    radii[i].visible = cdots[i].visible = nums[i].visible = e >= 1;
  };
  it.peel = (k) => { pieces.forEach((pc) => { if (pc.k === 0) { pc.lift = clamp01(k); update(pc); } }); };
  it.fill = (c, k) => { pieces.filter((pc) => pc.c === c).forEach((pc, i) => { pc.k = clamp01(k * 1.6 - i * 0.2); update(pc); }); };
  it.reset = () => {
    pieces.forEach((pc) => { pc.k = 0; pc.lift = 0; update(pc); });
    for (let i = 0; i < 4; i++) it.draw(i, 0);
    it.measure(0); blocks.forEach(({ b }) => { b.visible = false; });
  };
  const W = at3(it, Y);
  it.at = (q) => {
    if (q === 'orange') return W(OC[0], OC[1], 2 * R + 0.01);
    if (q === 'ruler') return W(OC[0], RV, 0.01);
    if (q === 'sheet') return W(0.08, 0.1, 0.01);
    if (q === 'right') return W(0.08, 0.0, 0.02);
    const m = /^c(\d)$/.exec(q); if (m) { const c = CC[+m[1]]; return W(c[0], c[1], 0.01); }
    return W(0, 0);
  };
  it.reset();
  it.noGrab = true; it.height = 0.09; it.radius = 0.23; it.grabY = 0.01; return it;
}
