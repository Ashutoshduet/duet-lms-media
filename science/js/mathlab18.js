// Maths lab, batch 18: a bowl of 500 mL of jaggery water at 10% and a glass of 200 mL at 20% poured into one measuring
// jug, with a number line on which blocks of 100 mL show the mixture as a weighted mean (Class 9, How Quantities Combine:
// Understanding Data, mixtures); and a bulb above a table, a cardboard quadrilateral held parallel to the table and its
// shadow, which has the same shape and twice the size (Class 10, Triangles: similar figures).
// Flat pieces are drawn in (u, v) on the table: u to the right, v away from the student (world x = u, z = -v).
import * as THREE from 'three';
import { Item } from './apparatus.js';
import { canvasTex } from './mats.js';
import { paper, ink, outline, flat, ease, lerp, clamp01, board, topLabel } from './mathlab2.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const arc = (k, h) => Math.sin(Math.PI * clamp01(k)) * h;
const glassMat = () => new THREE.MeshPhysicalMaterial({ color: 0xe8f4ff, roughness: 0.08, transparent: true, opacity: 0.26, side: THREE.DoubleSide, depthWrite: false });
// a label standing up and leaning back a little, so it can be read from the student's side
function standLabel(text, w, h, bg = '#fffdf4', fg = '#1d2630') {
  const t = canvasTex(256, Math.round((256 * h) / w), (x, W, H) => {
    x.fillStyle = bg; x.fillRect(0, 0, W, H); x.strokeStyle = '#26303a'; x.lineWidth = 5; x.strokeRect(2.5, 2.5, W - 5, H - 5);
    x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `700 ${Math.round(Math.min(H * 0.62, (W * 1.7) / Math.max(4, text.length)))}px sans-serif`; x.fillText(text, W / 2, H / 2 + 3);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide }));
  m.rotation.x = -0.45; return m;
}

// ------------------------------------------------------------------ mixing jaggery water: 500 mL at 10% and 200 mL at 20%
const WATER = new THREE.Color(0xf0dfae), GUR = new THREE.Color(0x5e2a06);
const JPM = 0.000088; // rise of the jug's level for 1 mL, in metres
const tint = (c) => WATER.clone().lerp(GUR, clamp01(c * 5)); // c: grams of jaggery in each mL (10% → 0.1 → half way)
export function jaggeryMix(o = {}) {
  const it = new Item('mjaggerymix', { ...o, name: o.name || { en: 'A bowl and a glass of jaggery water, a measuring jug and a number line', hi: 'गुड़ के पानी का एक कटोरा और एक गिलास, एक नापने वाला जग और एक संख्या रेखा', hg: 'Gud ke paani ka ek katora aur ek glass, ek naapne wala jug aur ek number line' } });
  const Y = 0.003;
  it.g.add(board(-0.25, -0.135, 0.24, 0.15, '#b98a5a'));
  // a vessel: open wall, bottom, rim and a liquid cylinder scaled to its level (level in metres for ml)
  const vessel = (u, v, r, rb, h, perMl, mat) => {
    const g = new THREE.Group(); g.position.set(u, Y, -v); it.g.add(g);
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(r, rb, h, 40, 1, true), mat); wall.position.y = h / 2; wall.renderOrder = 3; g.add(wall);
    const bot = new THREE.Mesh(new THREE.CircleGeometry(rb, 40), mat); bot.rotation.x = -Math.PI / 2; bot.position.y = 0.0015; g.add(bot);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.0016, 6, 48), new THREE.MeshStandardMaterial({ color: 0xd9e6ee, roughness: 0.25 })); rim.rotation.x = Math.PI / 2; rim.position.y = h; g.add(rim);
    const liq = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 40), new THREE.MeshStandardMaterial({ color: WATER, roughness: 0.6 })); liq.visible = false; liq.renderOrder = 1; g.add(liq);
    const s = { g, r, rb, h, liq, ml: 0, gur: 0, home: V(u, Y, -v) };
    s.set = (ml, gur) => {
      s.ml = Math.max(0, ml); s.gur = Math.max(0, gur); const lv = Math.min(h * 0.98, s.ml * perMl);
      liq.visible = lv > 0.0006; const rt = rb + ((r - rb) * lv) / h;
      liq.scale.set(1, Math.max(0.0001, lv), 1); liq.geometry.dispose(); liq.geometry = new THREE.CylinderGeometry(rt * 0.96, rb * 0.96, 1, 40);
      liq.position.y = 0.0018 + lv / 2; if (s.ml > 0) liq.material.color.copy(tint(s.gur / s.ml));
    };
    return s;
  };
  const bowl = vessel(-0.165, 0.06, 0.062, 0.045, 0.048, 0.044 / 500, new THREE.MeshStandardMaterial({ color: 0xc9cfd4, metalness: 0.75, roughness: 0.28, side: THREE.DoubleSide }));
  const glass = vessel(-0.055, 0.085, 0.03, 0.026, 0.095, 0.068 / 200, glassMat());
  const jug = vessel(0.09, 0.055, 0.06, 0.06, 0.11, JPM, glassMat());
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.004, 8, 24, Math.PI), new THREE.MeshStandardMaterial({ color: 0xd9e6ee, roughness: 0.3, transparent: true, opacity: 0.7 }));
  handle.rotation.z = -Math.PI / 2; handle.position.set(0.06, 0.06, 0); jug.g.add(handle);
  // the jug's marks, every 100 mL, with numbers every 200 mL on the student's side
  for (let ml = 100; ml <= 1000; ml += 100) {
    const y = 0.0018 + ml * JPM, big = ml % 200 === 0;
    const a0 = Math.PI * 0.62, a1 = Math.PI * (big ? 0.38 : 0.44), pts = [];
    for (let i = 0; i <= 8; i++) { const a = lerp(a0, a1, i / 8); pts.push(V(Math.cos(a) * 0.0605, y, Math.sin(a) * 0.0605)); }
    jug.g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), ink(0x1d2630)));
    if (big) { const l = topLabel(String(ml), 0.034, 0.014, '#1d2630', 0); l.rotation.set(-0.6, 0, 0); l.position.set(0.036, y + 0.002, 0.058); jug.g.add(l); }
  }
  // name cards in front of the bowl and the glass
  const cards = [[bowl, '500 mL · 10%'], [glass, '200 mL · 20%']].map(([s, t]) => { const c = standLabel(t, 0.075, 0.02); c.position.set(s.home.x, Y + 0.014, s.home.z + s.r + 0.022); it.g.add(c); return c; });
  cards[1].position.x += 0.012;
  // the stream of liquid while pouring
  const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0022, 1, 10), new THREE.MeshStandardMaterial({ color: WATER, roughness: 0.3 })); stream.visible = false; it.g.add(stream);
  // the number line of concentration, 8% to 22%, at the front of the board
  const NL = { u0: -0.2, u1: 0.2, v: -0.09, c0: 8, c1: 22 }, cu = (c) => NL.u0 + ((c - NL.c0) / (NL.c1 - NL.c0)) * (NL.u1 - NL.u0);
  const strip = flat([[NL.u0 - 0.015, NL.v - 0.022], [NL.u1 + 0.015, NL.v - 0.022], [NL.u1 + 0.015, NL.v + 0.012], [NL.u0 - 0.015, NL.v + 0.012]], paper(0xfbf8ee), Y + 0.0004); it.g.add(strip);
  it.g.add(outline([[NL.u0, NL.v], [NL.u1, NL.v]], ink(0x1d2630), Y + 0.0009, false));
  for (let c = NL.c0; c <= NL.c1; c++) {
    const big = c % 5 === 0; it.g.add(outline([[cu(c), NL.v - (big ? 0.006 : 0.003)], [cu(c), NL.v + (big ? 0.006 : 0.003)]], ink(0x1d2630), Y + 0.0009, false));
    if (c === 10 || c === 15 || c === 20) { const l = topLabel(c + '%', 0.05, 0.018, '#1d2630', Y + 0.001); l.position.x = cu(c); l.position.z = -(NL.v - 0.014); it.g.add(l); }
  }
  // markers: a grey one for the plain average (15%) and a red one for the mixture, pointing down at the line
  const marker = (c) => { const m = new THREE.Mesh(new THREE.ConeGeometry(0.0055, 0.014, 16), new THREE.MeshStandardMaterial({ color: c, roughness: 0.5 })); m.rotation.x = Math.PI; m.visible = false; it.g.add(m); return m; };
  const avg = marker(0x8a929c), mix = marker(0xd32f2f);
  const putMarker = (m, c, on = true) => { m.visible = on; m.position.set(cu(c), Y + 0.012, -NL.v); };
  // blocks of 100 mL stacked on the line: 5 on 10%, 2 on 20%
  const blocks = [];
  const bgeo = new THREE.BoxGeometry(0.014, 0.0095, 0.014);
  for (const [c, n, col] of [[10, 5, tint(0.1)], [20, 2, tint(0.2)]]) for (let i = 0; i < n; i++) {
    const b = new THREE.Mesh(bgeo, new THREE.MeshStandardMaterial({ color: col, roughness: 0.6 })); b.add(new THREE.LineSegments(new THREE.EdgesGeometry(bgeo), new THREE.LineBasicMaterial({ color: 0x1b1b1b, transparent: true, opacity: 0.4 })));
    b.userData.p = V(cu(c), Y + 0.0055 + i * 0.0098, -(NL.v + 0.006)); b.userData.i = blocks.length; b.visible = false; it.g.add(b); blocks.push(b);
  }
  it.blocks = (k) => { const e = clamp01(k); blocks.forEach((b, i) => { const f = ease(clamp01(e * (blocks.length * 0.6 + 0.4) - i * 0.6)); b.visible = f > 0.01; b.position.copy(b.userData.p); b.position.y += (1 - f) * 0.04; }); };
  it.marker = (which, c, on = true) => putMarker(which === 'avg' ? avg : mix, c, on);
  // pour a vessel into the jug (k: 0 → 1): lift and carry to the jug, tip, pour, bring back
  const TILT = 1.25;
  const pourPose = (s) => { const c = Math.cos(TILT), sn = Math.sin(TILT), lx = s.r * c + s.h * sn, ly = -s.r * sn + s.h * c; return V(jug.home.x - 0.012 - lx, Y + jug.h + 0.012 - ly, jug.home.z + 0.004); };
  it.pour = (name, k) => {
    const s = name === 'bowl' ? bowl : glass, ML = name === 'bowl' ? 500 : 200, G0 = name === 'bowl' ? 50 : 40;
    const startMl = it.jugStart[0], startG = it.jugStart[1];
    const fa = clamp01(k / 0.3), fb = clamp01((k - 0.3) / 0.5), fc = clamp01((k - 0.8) / 0.2);
    const P = pourPose(s), p = new THREE.Vector3().lerpVectors(s.home, P, ease(fa)); p.y += arc(fa, 0.015);
    let tilt = TILT * ease(clamp01(fb * 3)) * (fc > 0 ? 1 - ease(fc) : 1);
    if (fc > 0) { p.lerpVectors(P, s.home, ease(fc)); p.y += arc(fc, 0.015); }
    s.g.position.copy(p); s.g.rotation.set(0, 0, -tilt);
    const out = clamp01((fb - 0.25) / 0.75); // the part of it already poured
    s.set(ML * (1 - out), G0 * (1 - out)); jug.set(startMl + ML * out, startG + G0 * out);
    const flowing = fb > 0.25 && fb < 1 && fc === 0;
    stream.visible = flowing;
    if (flowing) {
      s.g.updateMatrix(); const lip = V(s.r, s.h, 0).applyMatrix4(s.g.matrix), bottom = Y + 0.002 + Math.min(jug.h, jug.ml * JPM);
      const len = Math.max(0.005, lip.y - bottom); stream.scale.set(1, len, 1); stream.position.set(lip.x + 0.004, bottom + len / 2, lip.z); stream.material.color.copy(tint(G0 / ML));
    }
    if (k >= 1) { s.g.position.copy(s.home); s.g.rotation.set(0, 0, 0); s.set(0, 0); jug.set(startMl + ML, startG + G0); stream.visible = false; it.jugStart = [jug.ml, jug.gur]; s.g.visible = true; }
  };
  it.jugStart = [0, 0];
  it.jug = () => ({ ml: jug.ml, gur: jug.gur });
  it.reset = () => {
    bowl.set(500, 50); glass.set(200, 40); jug.set(0, 0); it.jugStart = [0, 0]; stream.visible = false;
    for (const s of [bowl, glass]) { s.g.position.copy(s.home); s.g.rotation.set(0, 0, 0); }
    it.blocks(0); avg.visible = false; mix.visible = false;
  };
  const W = (u, y, v) => it.g.localToWorld(V(u, Y + y, -v));
  // 'bowl', 'glass', 'jug': above each; 'jugside': beside the jug's level; 'c10', 'c15', 'c20', 'mix': above the number line
  it.at = (q) => {
    if (q === 'bowl') return W(-0.165, 0.07, 0.06); if (q === 'glass') return W(-0.055, 0.12, 0.085);
    if (q === 'jug') return W(0.09, 0.13, 0.055); if (q === 'jugside') return W(0.16, 0.01 + jug.ml * JPM, 0.055);
    const m = /^c(\d+)$/.exec(q); if (m) return W(cu(+m[1]), 0.03, NL.v);
    if (q === 'mix') return W(cu(90 / 7), 0.03, NL.v);
    return W(0, 0.05, 0);
  };
  it.camView = { p: V(0, 0.62, 0.44), t: V(0, 0.26, 0.18) };
  it.reset();
  it.noGrab = true; it.height = 0.16; it.radius = 0.24; it.grabY = 0.01; return it;
}

// ------------------------------------------------------------------ a bulb above the table, a cardboard quadrilateral and its shadow
// the quadrilateral in cm, around the point just below the bulb
const QUAD = [[-4, -3], [4, -3], [3, 2], [-4, 4]], QN = ['A', 'B', 'C', 'D'];
const CM = 0.01, HB = 0.3; // 1 cm, and the bulb 30 cm above the table
export function bulbShadow(o = {}) {
  const it = new Item('mbulbshadow', { ...o, name: o.name || { en: 'A bulb above the table, a cardboard quadrilateral and white paper', hi: 'मेज़ के ऊपर एक बल्ब, गत्ते का एक चतुर्भुज और सफ़ेद कागज़', hg: 'Mez ke upar ek bulb, gatte ka ek chaturbhuj aur safed kaagaz' } });
  const Y = 0.003, P0 = [0, 0.0]; // the point on the table just below the bulb
  it.g.add(board(-0.24, -0.13, 0.24, 0.14, '#b98a5a'));
  it.g.add(flat([[-0.13, -0.1], [0.13, -0.1], [0.13, 0.11], [-0.13, 0.11]], paper(0xfbfaf6), Y));
  const steel = new THREE.MeshStandardMaterial({ color: 0x8d969f, metalness: 0.7, roughness: 0.35 });
  const rod = (a, b, r = 0.0035, mat = steel) => { const d = new THREE.Vector3().subVectors(b, a), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 12), mat); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.clone().normalize()); return m; };
  // the lamp: a heavy base on the left, a pole and an arm over P0, a holder and the bulb hanging below it
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.034, 0.012, 32), new THREE.MeshStandardMaterial({ color: 0x37474f, roughness: 0.5 })); base.position.set(-0.19, Y + 0.006, -0.06); it.g.add(base);
  it.g.add(rod(V(-0.19, Y, -0.06), V(-0.19, Y + HB + 0.045, -0.06)));
  it.g.add(rod(V(-0.19, Y + HB + 0.045, -0.06), V(P0[0], Y + HB + 0.045, -P0[1])));
  it.g.add(rod(V(P0[0], Y + HB + 0.045, -P0[1]), V(P0[0], Y + HB + 0.016, -P0[1]), 0.0015, new THREE.MeshStandardMaterial({ color: 0x222222 })));
  const holder = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.009, 0.016, 20), new THREE.MeshStandardMaterial({ color: 0xeeeeee, roughness: 0.5 })); holder.position.set(P0[0], Y + HB + 0.009, -P0[1]); it.g.add(holder);
  const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfff6d8, emissive: 0x000000, roughness: 0.2, transparent: true, opacity: 0.92 });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.011, 24, 16), bulbMat); bulb.position.set(P0[0], Y + HB, -P0[1]); it.g.add(bulb);
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.024, 24, 16), new THREE.MeshBasicMaterial({ color: 0xfff1a0, transparent: true, opacity: 0.25, depthWrite: false })); glow.position.copy(bulb.position); glow.visible = false; it.g.add(glow);
  // the cardboard, held flat by a clamp stand on the right; its height h above the table can change
  const cardUV = QUAD.map(([u, v]) => [P0[0] + u * CM, P0[1] + v * CM]);
  const card = new THREE.Group(); it.g.add(card);
  const shape = new THREE.Shape(QUAD.map(([u, v]) => new THREE.Vector2(u * CM, v * CM)));
  const cg = new THREE.ExtrudeGeometry(shape, { depth: 0.0025, bevelEnabled: false }); cg.rotateX(-Math.PI / 2);
  card.add(new THREE.Mesh(cg, new THREE.MeshStandardMaterial({ color: 0xc8a06a, roughness: 0.9 })));
  card.add(outline(QUAD.map(([u, v]) => [u * CM, v * CM]), ink(0x4a2f14), 0.0027));
  QN.forEach((n, i) => { const [u, v] = QUAD[i], l = topLabel(n, 0.022, 0.022, '#2a1a08', 0.0029); l.position.x = u * CM * 0.72; l.position.z = -v * CM * 0.72; card.add(l); });
  card.position.set(P0[0], 0, -P0[1]);
  const sBase = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.01, 0.06), new THREE.MeshStandardMaterial({ color: 0x37474f, roughness: 0.5 })); sBase.position.set(0.2, Y + 0.005, -0.0); it.g.add(sBase);
  it.g.add(rod(V(0.2, Y, 0), V(0.2, Y + 0.24, 0)));
  const arm = rod(V(0.2, 0, 0), V(0.04, 0, 0), 0.0025); it.g.add(arm);
  const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.012), new THREE.MeshStandardMaterial({ color: 0x546e7a })); it.g.add(clamp);
  // the shadow on the paper, its pencil outline, the rays and the letters A′ B′ C′ D′
  const shMat = new THREE.MeshBasicMaterial({ color: 0x2b2f36, transparent: true, opacity: 0, depthWrite: false });
  const shadow = new THREE.Mesh(new THREE.BufferGeometry(), shMat); shadow.renderOrder = 2; it.g.add(shadow);
  const pencil = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x1d2630 })); pencil.visible = false; it.g.add(pencil);
  const rays = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xf0a000 })); rays.visible = false; it.g.add(rays);
  const primes = QN.map((n) => { const l = topLabel(n + '′', 0.03, 0.024, '#1d2630', Y + 0.0012); l.visible = false; it.g.add(l); return l; });
  let h = 0.15, lit = false;
  const scale = () => HB / (HB - h); // the shadow is the cardboard enlarged from P0 by this
  const shadowUV = () => cardUV.map(([u, v]) => [P0[0] + (u - P0[0]) * scale(), P0[1] + (v - P0[1]) * scale()]);
  const draw = () => {
    card.position.y = Y + h; arm.position.y = Y + h + 0.004; clamp.position.set(0.04, Y + h + 0.004, 0); // the arm holds the cardboard at its right edge
    const S = shadowUV();
    const sh = new THREE.Shape(S.map(([u, v]) => new THREE.Vector2(u, v))), g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); g.translate(0, Y + 0.0006, 0);
    shadow.geometry.dispose(); shadow.geometry = g;
    pencil.geometry.dispose(); pencil.geometry = new THREE.BufferGeometry().setFromPoints([...S, S[0]].map(([u, v]) => V(u, Y + 0.0009, -v)));
    const rp = []; cardUV.forEach(([u, v], i) => { rp.push(V(P0[0], Y + HB, -P0[1]), V(S[i][0], Y + 0.001, -S[i][1])); });
    rays.geometry.dispose(); rays.geometry = new THREE.BufferGeometry().setFromPoints(rp);
    S.forEach(([u, v], i) => { const du = u - P0[0], dv = v - P0[1], L = Math.hypot(du, dv) || 1; primes[i].position.set(u + (du / L) * 0.018, Y + 0.0012, -(v + (dv / L) * 0.018)); });
  };
  it.light = (k) => { const e = clamp01(k); lit = e > 0; bulbMat.emissive.setRGB(e, e * 0.9, e * 0.5); glow.visible = e > 0.05; glow.material.opacity = 0.25 * e; shMat.opacity = 0.55 * e; };
  it.mark = (on) => { pencil.visible = on; primes.forEach((l) => { l.visible = on; }); };
  it.rays = (on) => { rays.visible = on; };
  it.setH = (hh) => { h = hh; draw(); };
  it.h = () => h; it.scale = scale;
  // the angles of ABCD in degrees and its sides in cm (the same for every height)
  const ang = (i) => { const p = QUAD[i], a = QUAD[(i + 3) % 4], b = QUAD[(i + 1) % 4]; const x1 = a[0] - p[0], y1 = a[1] - p[1], x2 = b[0] - p[0], y2 = b[1] - p[1]; return (Math.acos((x1 * x2 + y1 * y2) / (Math.hypot(x1, y1) * Math.hypot(x2, y2))) * 180) / Math.PI; };
  const side = (i) => { const p = QUAD[i], q = QUAD[(i + 1) % 4]; return Math.hypot(q[0] - p[0], q[1] - p[1]); };
  it.angle = (i) => Math.round(ang(i)); it.side = (i) => Math.round(side(i) * 10) / 10;
  it.reset = () => { it.setH(0.15); it.light(0); it.mark(false); it.rays(false); };
  const W = (u, y, v) => it.g.localToWorld(V(u, Y + y, -v));
  // 'bulb'; 'A'…'D': a corner of the cardboard; "A'"…"D'": a corner of the shadow; 'AB'…'DA': the middle of a side (card), 'A\'B\''…: of the shadow
  it.at = (q) => {
    if (q === 'bulb') return W(P0[0], HB + 0.02, P0[1]);
    if (q === 'card') return W(cardUV[2][0], h + 0.01, cardUV[2][1]);
    const i = QN.indexOf(q[0]); if (i < 0) return W(0, 0.1, 0);
    if (q.length === 1) return W(cardUV[i][0], h + 0.006, cardUV[i][1]);
    if (q === q[0] + '\'') { const S = shadowUV(); return W(S[i][0], 0.004, S[i][1]); }
    // 'ABx' or "A'B'x": just outside the middle of that side of the shadow
    if (q.endsWith('x')) { const S = shadowUV(), j = (i + 1) % 4, mu = (S[i][0] + S[j][0]) / 2, mv = (S[i][1] + S[j][1]) / 2, L = Math.hypot(mu - P0[0], mv - P0[1]) || 1;
      return W(mu + ((mu - P0[0]) / L) * 0.012, 0.004, mv + ((mv - P0[1]) / L) * 0.012); }
    return W(0, 0.1, 0);
  };
  it.camView = { p: V(0, 0.68, 0.46), t: V(0, 0.28, 0.14) };
  it.reset();
  it.noGrab = true; it.height = 0.36; it.radius = 0.25; it.grabY = 0.01; return it;
}
