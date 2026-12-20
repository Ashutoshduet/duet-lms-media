// Maths lab, batch 20: a jug of 1.5 L of mango juice poured into glasses of 0.25 L: it fills 6 of them, so
// 1.5 ÷ 0.25 = 6 = 150 ÷ 25, and with glasses of 0.5 L it would fill 3 (Class 7, Another Peek Beyond the Point: division
// with a decimal divisor); and three right triangles of card with the same 30° angle laid on top of each other and
// measured with a ruler: BC ÷ AB is always 0.5 and AC ÷ AB always about 0.87 (Class 10, Introduction to Trigonometry).
// Flat pieces are drawn in (u, v) on the table: u to the right, v away from the student (world x = u, z = -v).
import * as THREE from 'three';
import { Item } from './apparatus.js';
import { canvasTex } from './mats.js';
import { paper, ink, outline, flat, ease, lerp, clamp01, board } from './mathlab2.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const arc = (k, h) => Math.sin(Math.PI * clamp01(k)) * h;
const glassMat = () => new THREE.MeshPhysicalMaterial({ color: 0xe8f4ff, roughness: 0.08, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false });
// a label standing upright on a vessel (faces the student)
function sideLabel(text, w, h, bg = '#fffdf4', fg = '#1d2630') {
  const t = canvasTex(256, Math.round((256 * h) / w), (x, W, H) => { x.fillStyle = bg; x.fillRect(0, 0, W, H); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `700 ${Math.round(Math.min(H * 0.62, (W * 1.6) / Math.max(3, text.length)))}px sans-serif`; x.fillText(text, W / 2, H / 2 + 2); });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide }));
}

// a text label lying flat on the table whose text is shrunk to fit its width (w × d metres)
function fitLabel(text, w, d, color = '#1d2630', y = 0.0004) {
  const pw = 512, ph = Math.max(48, Math.round((pw * d) / w));
  const t = canvasTex(pw, ph, (x, W, H) => {
    x.clearRect(0, 0, W, H); x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle';
    let f = Math.round(H * 0.7); x.font = `700 ${f}px sans-serif`; const m = x.measureText(text).width; if (m > W * 0.96) { f = Math.floor((f * W * 0.96) / m); x.font = `700 ${f}px sans-serif`; }
    x.fillText(text, W / 2, H / 2 + 2);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = y; return m;
}
// a rectangular border of flat strips (thicker and easier to see than a line)
function frameRect(u0, v0, u1, v1, col, y, t = 0.003) {
  const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide });
  for (const r of [[u0, v0 - t, u1, v0], [u0, v1, u1, v1 + t], [u0 - t, v0 - t, u0, v1 + t], [u1, v0 - t, u1 + t, v1 + t]]) g.add(flat([[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]], mat, y));
  return g;
}

// ------------------------------------------------------------------ 1.5 L of juice into glasses of 0.25 L
const JUICE = 0xffa726, NG = 8, GR = 0.03, GH = 0.1, GML = 250, GV = -0.02, GDU = 0.066;
const JR = 0.055, JH = 0.19, JML = 1500, JV = 0.13;
const gU = (i) => (i - (NG - 1) / 2) * GDU;
export function juiceGlasses(o = {}) {
  const it = new Item('mjuiceglasses', { ...o, name: o.name || { en: 'A jug of 1.5 L of mango juice and glasses of 0.25 L', hi: '1.5 लीटर आम के जूस का जग और 0.25 लीटर के गिलास', hg: '1.5 L aam ke juice ka jug aur 0.25 L ke glass' } });
  const Y = 0.003;
  it.g.add(board(-0.285, -0.165, 0.285, 0.2, '#b98a5a'));
  const juiceMat = () => new THREE.MeshStandardMaterial({ color: JUICE, roughness: 0.35, transparent: true, opacity: 0.88 });
  const vessel = (u, v, r, h, mat) => {
    const g = new THREE.Group(); g.position.set(u, Y, -v); it.g.add(g);
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 40, 1, true), mat); wall.position.y = h / 2; wall.renderOrder = 3; g.add(wall);
    const bot = new THREE.Mesh(new THREE.CircleGeometry(r, 40), mat); bot.rotation.x = -Math.PI / 2; bot.position.y = 0.0015; g.add(bot);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.0016, 6, 40), new THREE.MeshStandardMaterial({ color: 0xd9e6ee, roughness: 0.25 })); rim.rotation.x = Math.PI / 2; rim.position.y = h; g.add(rim);
    const liq = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.95, r * 0.95, 1, 40), juiceMat()); liq.visible = false; liq.renderOrder = 1; g.add(liq);
    const perMl = 1e-6 / (Math.PI * r * r);
    const s = { g, r, h, ml: 0, home: V(u, Y, -v) };
    s.set = (ml) => { s.ml = Math.max(0, ml); const lv = Math.min(h * 0.99, s.ml * perMl); liq.visible = lv > 0.0006; liq.scale.y = Math.max(0.0001, lv); liq.position.y = 0.0018 + lv / 2; };
    s.level = () => s.ml * perMl;
    return s;
  };
  // the jug, with a handle and a label
  const jug = vessel(0, JV, JR, JH, glassMat());
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.006, 8, 24, Math.PI), new THREE.MeshStandardMaterial({ color: 0xcfdde6, roughness: 0.3, transparent: true, opacity: 0.6 }));
  handle.rotation.z = -Math.PI / 2; handle.position.set(JR + 0.001, JH * 0.55, 0); jug.g.add(handle);
  const jl = sideLabel('1.5 L', 0.05, 0.02); jl.position.set(0, JH * 0.9, JR + 0.002); jug.g.add(jl);
  // a 0.25 L glass, eight of them in a row, with a line at 0.25 L and a number in front
  const glasses = [], totals = [];
  for (let i = 0; i < NG; i++) {
    const s = vessel(gU(i), GV, GR, GH, glassMat());
    const mark = new THREE.Mesh(new THREE.TorusGeometry(GR + 0.0004, 0.0007, 4, 40), new THREE.MeshBasicMaterial({ color: 0x37474f })); mark.rotation.x = Math.PI / 2; mark.position.y = 0.0018 + GML * 1e-6 / (Math.PI * GR * GR); s.g.add(mark);
    glasses.push(s);
    const n = fitLabel(String(i + 1), 0.03, 0.02, '#1d2630', Y + 0.0008); n.position.set(gU(i), Y + 0.0008, -(GV - GR - 0.014)); it.g.add(n);
    const t = fitLabel(`${String(+(0.25 * (i + 1)).toFixed(2))} L`, 0.062, 0.02, '#0d47a1', Y + 0.0009); t.position.set(gU(i), Y + 0.0009, -(GV - GR - 0.038)); t.visible = false; it.g.add(t); totals.push(t);
  }
  const each = sideLabel('0.25 L', 0.05, 0.016); each.position.set(0, GH * 0.62, GR + 0.002); glasses[0].g.add(each);
  // a paper strip in front for the working
  it.g.add(flat([[-0.27, -0.155], [0.27, -0.155], [0.27, -0.1], [-0.27, -0.1]], paper(0xfbf8ee), Y + 0.0003));
  const notes = ['1.5 ÷ 0.25 = 150 ÷ 25 = 6', '6 × 0.25 = 1.5'].map((t, i) => { const l = fitLabel(t, i ? 0.17 : 0.3, 0.032, i ? '#1b5e20' : '#b71c1c', Y + 0.0009); l.position.set(i ? 0.165 : -0.1, Y + 0.0009, 0.128); l.visible = false; it.g.add(l); return l; });
  // rings that pair the glasses: two glasses of 0.25 L make one of 0.5 L
  const pairs = [0, 1, 2].map((p) => {
    const u0 = gU(2 * p) - GR - 0.006, u1 = gU(2 * p + 1) + GR + 0.006, v0 = GV - GR - 0.006, v1 = GV + GR + 0.006;
    const l = frameRect(u0, v0, u1, v1, 0x8e24aa, Y + 0.0012); l.visible = false; it.g.add(l);
    return l;
  });
  const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0028, 1, 10), juiceMat()); stream.visible = false; it.g.add(stream);
  // pour 250 mL from the jug into glass i (k: 0 → 1): lift, carry behind the glass, tip towards the student, pour, bring back
  it.pour = (i, k) => {
    const j = glasses[i], start = JML - GML * i, tilt0 = 1.05 + 0.07 * i;
    const c = Math.cos(tilt0), sn = Math.sin(tilt0), lz = JR * c + JH * sn, ly = -JR * sn + JH * c;
    const P = V(j.home.x, Y + GH + 0.016 - ly, j.home.z - GR * 0.3 - lz);
    const fa = clamp01(k / 0.28), fb = clamp01((k - 0.28) / 0.54), fc = clamp01((k - 0.82) / 0.18);
    const p = new THREE.Vector3().lerpVectors(jug.home, P, ease(fa)); p.y += arc(fa, 0.015);
    const tilt = tilt0 * ease(clamp01(fb * 3)) * (fc > 0 ? 1 - ease(fc) : 1);
    if (fc > 0) { p.lerpVectors(P, jug.home, ease(fc)); p.y += arc(fc, 0.015); }
    jug.g.position.copy(p); jug.g.rotation.set(tilt, 0, 0);
    const out = clamp01((fb - 0.25) / 0.75);
    jug.set(start - GML * out); j.set(GML * out);
    const flowing = fb > 0.25 && fb < 1 && fc === 0; stream.visible = flowing;
    if (flowing) { jug.g.updateMatrix(); const lip = V(0, JH, JR).applyMatrix4(jug.g.matrix), bottom = Y + 0.002 + j.level(); const len = Math.max(0.005, lip.y - bottom); stream.scale.set(1, len, 1); stream.position.set(lip.x, bottom + len / 2, lip.z + 0.004); }
    if (k >= 1) { jug.g.position.copy(jug.home); jug.g.rotation.set(0, 0, 0); jug.set(start - GML); j.set(GML); stream.visible = false; totals[i].visible = true; }
  };
  it.note = (i, on = true) => { notes[i].visible = on; };
  it.pairs = (on = true) => pairs.forEach((l) => { l.visible = on; });
  it.filled = () => glasses.filter((g) => g.ml > GML - 1).length;
  it.reset = () => {
    jug.set(JML); jug.g.position.copy(jug.home); jug.g.rotation.set(0, 0, 0); glasses.forEach((g) => g.set(0)); totals.forEach((t) => { t.visible = false; });
    notes.forEach((n) => { n.visible = false; }); it.pairs(false); stream.visible = false;
  };
  const W = (u, y, v) => it.g.localToWorld(V(u, Y + y, -v));
  // 'jug': beside the jug; 'glass0'…'glass7': just above that glass; 'empty': above the two glasses left over; 'note': above the paper strip
  it.at = (q) => {
    if (q === 'jug') return W(JR + 0.05, JH * 0.8, JV);
    const m = /^glass(\d)$/.exec(q); if (m) return W(gU(+m[1]), GH + 0.012, GV);
    if (q === 'empty') return W((gU(6) + gU(7)) / 2, GH + 0.015, GV);
    if (q === 'note') return W(0, 0.03, -0.128);
    return W(0, 0.2, 0.05);
  };
  it.camView = { p: V(0, 0.66, 0.6), t: V(0, 0.15, 0.1) };
  it.reset();
  it.noGrab = true; it.height = 0.2; it.radius = 0.3; it.grabY = 0.01; return it;
}

// ------------------------------------------------------------------ three right triangles with the same 30° angle
// A is the common corner (30°), C the right angle, B the top; hypotenuses 10, 20 and 30 cm (1 cm = 0.01 m)
const A = [-0.165, -0.095], ANG = Math.PI / 6, HYP = [0.1, 0.2, 0.3];
const TRI = HYP.map((h, i) => {
  const adj = h * Math.cos(ANG), opp = h * Math.sin(ANG);
  return { h, adj, opp, C: [A[0] + adj, A[1]], B: [A[0] + adj, A[1] + opp], col: [0x90caf9, 0xa5d6a7, 0xffcc80][i], ink: ['#0d47a1', '#1b5e20', '#e65100'][i] };
});
// a 30 cm ruler; its measuring edge lies along the local x axis from the zero mark at x = 0; the body is on +z, or on −z if flip
function ruler(flip) {
  const L = 0.33, Wd = 0.028, Z0 = 0.012;
  const t = canvasTex(2048, 174, (x, W, H) => {
    x.fillStyle = '#fff3c4'; x.fillRect(0, 0, W, H); x.strokeStyle = '#1d2630'; x.fillStyle = '#1d2630'; x.textAlign = 'center';
    const px = W / L, e = flip ? H : 0, s = flip ? -1 : 1;
    for (let mm = 0; mm <= 300; mm++) { const X = (Z0 + mm / 1000) * px, len = mm % 10 === 0 ? 62 : mm % 5 === 0 ? 42 : 26; x.lineWidth = mm % 10 === 0 ? 4 : 2; x.beginPath(); x.moveTo(X, e); x.lineTo(X, e + s * len); x.stroke(); }
    x.font = '700 50px sans-serif'; x.textBaseline = 'middle';
    for (let cm = 0; cm <= 30; cm++) x.fillText(String(cm), (Z0 + cm / 100) * px, flip ? H - 98 : 98);
    x.strokeRect(1, 1, W - 2, H - 2);
  });
  const m = new THREE.Mesh(new THREE.BoxGeometry(L, 0.002, Wd), [0, 0, new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }), 0, 0, 0].map((q) => q || new THREE.MeshStandardMaterial({ color: 0xe8d9a0 })));
  m.position.set(L / 2 - Z0, 0.001, flip ? -Wd / 2 : Wd / 2);
  const g = new THREE.Group(); g.add(m); return g;
}
export function trigTriangles(o = {}) {
  const it = new Item('mtrigtriangles', { ...o, name: o.name || { en: 'Three right triangles of card with a 30° angle, and a ruler', hi: '30° कोण वाले गत्ते के तीन समकोण त्रिभुज और एक स्केल', hg: '30° angle wale gatte ke teen right triangle aur ek scale' } });
  const Y = 0.003;
  it.g.add(board(-0.25, -0.175, 0.25, 0.17, '#b98a5a'));
  // each triangle is a group whose origin is A, so it can slide in and land with its 30° corner on A
  const tris = TRI.map((t, i) => {
    const g = new THREE.Group(); it.g.add(g);
    const pts = [[0, 0], [t.adj, 0], [t.adj, t.opp]];
    const y0 = 0.0012 * (3 - i);
    g.add(flat(pts, paper(t.col), y0));
    g.add(outline(pts, ink(0x37474f), y0 + 0.0004));
    const q = 0.012; g.add(outline([[t.adj - q, 0], [t.adj - q, q], [t.adj, q]], ink(0x37474f), y0 + 0.0005, false));
    const lb = fitLabel('B', 0.024, 0.024, t.ink, y0 + 0.0008); lb.position.set(t.adj + 0.012, y0 + 0.0008, -(t.opp + 0.006)); g.add(lb);
    const lc = fitLabel('C', 0.024, 0.024, t.ink, y0 + 0.0008); lc.position.set(t.adj + 0.004, y0 + 0.0008, 0.014); g.add(lc);
    return { g, home: V(A[0], Y, -A[1]), from: V(A[0] + [0.27, 0.2, 0][i], Y + [0.06, 0.04, 0][i], -(A[1] + [0.17, 0.12, 0][i])), y0 };
  });
  // the 30° corner A: a small arc and the letter
  const arcPts = []; for (let s = 0; s <= 16; s++) { const a = (ANG * s) / 16; arcPts.push([A[0] + 0.03 * Math.cos(a), A[1] + 0.03 * Math.sin(a)]); }
  const arcLine = outline(arcPts, ink(0xb71c1c), Y + 0.005, false); it.g.add(arcLine);
  const la = fitLabel('A', 0.026, 0.026, '#1d2630', Y + 0.005); la.position.set(A[0] - 0.016, Y + 0.005, -(A[1] - 0.004)); it.g.add(la);
  const l30 = fitLabel('30°', 0.034, 0.02, '#b71c1c', Y + 0.005); l30.position.set(A[0] + 0.05, Y + 0.005, -(A[1] + 0.009)); it.g.add(l30);
  // a table of results in the free corner above the hypotenuse
  it.g.add(flat([[-0.24, 0.04], [-0.02, 0.04], [-0.02, 0.16], [-0.24, 0.16]], paper(0xfbf8ee), Y + 0.0003));
  [['BC ÷ AB', -0.17], ['AC ÷ AB', -0.075]].map(([t, u]) => { const l = fitLabel(t, 0.085, 0.02, '#37474f', Y + 0.0009); l.position.set(u, Y + 0.0009, -0.143); it.g.add(l); return l; });
  const cell = (r, c, t, col) => { const l = fitLabel(t, 0.095, 0.02, col, Y + 0.0009); l.position.set(c ? -0.075 : -0.17, Y + 0.0009, -(0.115 - r * 0.027)); l.visible = false; it.g.add(l); return l; };
  const rows = TRI.map((t, r) => {
    const o = Math.round(t.opp * 100), h = Math.round(t.h * 100), a = (t.adj * 100).toFixed(1);
    return [cell(r, 0, `${o} ÷ ${h} = 0.5`, t.ink), cell(r, 1, `${a} ÷ ${h} ≈ 0.87`, t.ink)];
  });
  // the ruler, resting at the front of the board; it.measure puts its zero on p and its edge along p → q
  const rulers = [ruler(false), ruler(true)]; rulers.forEach((r) => { r.visible = false; it.g.add(r); });
  const rest = { p: V(-0.165, Y + 0.008, 0.14), a: 0 };
  let cur = null;
  it.measure = (i, side, k) => {
    const t = TRI[i]; let p, q, fl = false;
    if (side === 'opp') { p = t.C; q = t.B; } else if (side === 'adj') { p = A; q = t.C; } else { p = A; q = t.B; fl = true; }
    const r = rulers[fl ? 1 : 0]; rulers[fl ? 0 : 1].visible = false; r.visible = true; cur = r;
    const ang = Math.atan2(q[1] - p[1], q[0] - p[0]), e = ease(clamp01(k)), to = V(p[0], Y + 0.0062, -p[1]);
    r.position.lerpVectors(rest.p, to, e); r.position.y += arc(k, 0.04); r.rotation.y = lerp(rest.a, ang, e);
  };
  it.putAway = () => { rulers.forEach((r) => { r.visible = false; }); cur = null; };
  it.place = (k) => tris.forEach((t, i) => { const e = ease(clamp01(k * 1.6 - (2 - i) * 0.3)); t.g.position.lerpVectors(t.from, t.home, e); t.g.position.y += arc(e, 0.03); });
  it.show = (r, c, on = true) => { rows[r][c].visible = on; };
  it.reset = () => { it.place(0); it.putAway(); rows.forEach((rw) => rw.forEach((l) => { l.visible = false; })); };
  const W = (u, y, v) => it.g.localToWorld(V(u, Y + y, -v));
  // 'opp0'…: beside the middle of BC of triangle i; 'hyp0'…: above the middle of AB; 'adj0'…: below the middle of AC; 'A'; 'table'
  it.at = (q) => {
    const m = /^(opp|hyp|adj)(\d)$/.exec(q);
    if (m) { const t = TRI[+m[2]]; if (m[1] === 'opp') return W(t.C[0] + 0.035, 0.02, A[1] + t.opp / 2); if (m[1] === 'adj') return W(A[0] + t.adj / 2, 0.02, A[1] - 0.035); return W(A[0] + t.adj / 2 - 0.02, 0.025, A[1] + t.opp / 2 + 0.03); }
    if (q === 'A') return W(A[0] + 0.02, 0.03, A[1]);
    if (q === 'table') return W(-0.13, 0.03, 0.1);
    return W(0.02, 0.05, 0);
  };
  it.camView = { p: V(0, 0.54, 0.34), t: V(0, 0.13, 0.1) };
  it.reset();
  it.noGrab = true; it.height = 0.03; it.radius = 0.26; it.grabY = 0.01; return it;
}
