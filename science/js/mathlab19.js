// Maths lab, batch 19: three bottles of 600 mL of water poured into three jars whose bases are 50, 100 and 150 cm²: the
// water stands 12, 6 and 4 cm high, and base × height is always 600 (Class 8, Proportional Reasoning-2: inverse
// proportion); and a month's calendar with a 2 × 2 frame: the four dates are a, a + 1, a + 7, a + 8, their sum is 4a + 16,
// so from the sum alone we can find the dates (Class 8, Algebra Play: calendar grids).
// Flat pieces are drawn in (u, v) on the table: u to the right, v away from the student (world x = u, z = -v).
import * as THREE from 'three';
import { Item } from './apparatus.js';
import { canvasTex } from './mats.js';
import { paper, flat, ease, clamp01, board, topLabel } from './mathlab2.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const arc = (k, h) => Math.sin(Math.PI * clamp01(k)) * h;
const glassMat = () => new THREE.MeshPhysicalMaterial({ color: 0xe8f4ff, roughness: 0.08, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false });
const WATER = 0x4fa3e0;

// ------------------------------------------------------------------ same water, wider jar: inverse proportion
// jars: base area in cm², position on the board; 1 cm = 0.01 m, so 1 mL raises the level by 1 / (area in cm²) cm
const JARS = [{ n: 'A', area: 50, u: -0.16 }, { n: 'B', area: 100, u: -0.035 }, { n: 'C', area: 150, u: 0.13 }];
const ML = 600, JH = 0.15, JV = 0.0, BV = 0.135, BR = 0.045, BH = 0.115;
// a vertical scale in cm, 0 to 15, for the front of a jar
function scaleStrip() {
  const t = canvasTex(64, 768, (x, W, H) => {
    x.fillStyle = '#fffdf4'; x.fillRect(0, 0, W, H); x.strokeStyle = '#1d2630'; x.fillStyle = '#1d2630'; x.textBaseline = 'middle'; x.font = '700 30px sans-serif';
    for (let c = 0; c <= 15; c++) { const y = H - (c / 15) * H * 0.985 - 4; x.lineWidth = c % 2 ? 3 : 4; x.beginPath(); x.moveTo(0, y); x.lineTo(c % 2 ? 16 : 26, y); x.stroke(); if (c % 2 === 0 && c > 0) x.fillText(String(c), 29, y + 2); }
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.013, JH), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide })); return m;
}
// a label standing upright on a vessel (faces the student)
function sideLabel(text, w, h, bg = '#fffdf4', fg = '#1d2630') {
  const t = canvasTex(256, Math.round((256 * h) / w), (x, W, H) => { x.fillStyle = bg; x.fillRect(0, 0, W, H); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `700 ${Math.round(H * 0.6)}px sans-serif`; x.fillText(text, W / 2, H / 2 + 2); });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide }));
}
export function inverseJars(o = {}) {
  const it = new Item('minversejars', { ...o, name: o.name || { en: 'Three bottles of 600 mL of water and three jars with different bases', hi: '600 mL पानी की तीन बोतलें और अलग-अलग तले वाले तीन जार', hg: '600 mL paani ki teen bottles aur alag-alag tale wale teen jar' } });
  const Y = 0.003;
  it.g.add(board(-0.25, -0.16, 0.25, 0.19, '#b98a5a'));
  const waterMat = () => new THREE.MeshStandardMaterial({ color: WATER, roughness: 0.3, transparent: true, opacity: 0.8 });
  // a straight vessel: wall, bottom, rim and a water cylinder scaled to the level
  const vessel = (u, v, r, h, mat) => {
    const g = new THREE.Group(); g.position.set(u, Y, -v); it.g.add(g);
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 48, 1, true), mat); wall.position.y = h / 2; wall.renderOrder = 3; g.add(wall);
    const bot = new THREE.Mesh(new THREE.CircleGeometry(r, 48), mat); bot.rotation.x = -Math.PI / 2; bot.position.y = 0.0015; g.add(bot);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.0016, 6, 48), new THREE.MeshStandardMaterial({ color: 0xd9e6ee, roughness: 0.25 })); rim.rotation.x = Math.PI / 2; rim.position.y = h; g.add(rim);
    const liq = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.96, r * 0.96, 1, 48), waterMat()); liq.visible = false; liq.renderOrder = 1; g.add(liq);
    const perMl = 1e-6 / (Math.PI * r * r);
    const s = { g, r, h, liq, ml: 0, home: V(u, Y, -v) };
    s.set = (ml) => { s.ml = Math.max(0, ml); const lv = Math.min(h * 0.99, s.ml * perMl); liq.visible = lv > 0.0006; liq.scale.y = Math.max(0.0001, lv); liq.position.y = 0.0018 + lv / 2; };
    s.level = () => s.ml * perMl;
    return s;
  };
  const jars = JARS.map((j) => {
    const r = Math.sqrt((j.area * 1e-4) / Math.PI), s = vessel(j.u, JV, r, JH, glassMat());
    const st = scaleStrip(), a = 0.55; st.position.set(Math.sin(a) * (r + 0.0025), JH / 2 + 0.0015, Math.cos(a) * (r + 0.0025)); st.rotation.y = a; s.g.add(st);
    const lab = topLabel(`${j.n} · ${j.area} cm²`, 0.09, 0.022, '#1d2630', Y + 0.0008); lab.position.set(j.u, Y + 0.0008, -(JV - r - 0.016)); it.g.add(lab);
    return { ...j, r, s, front: JV - r - 0.016 };
  });
  const bottles = JARS.map((j) => {
    const s = vessel(j.u, BV, BR, BH, glassMat());
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(BR * 0.45, BR, 0.02, 32, 1, true), glassMat()); neck.position.y = BH + 0.01; s.g.add(neck);
    const l = sideLabel('600 mL', 0.05, 0.016); l.position.set(0, BH * 0.78, BR + 0.002); s.g.add(l);
    return s;
  });
  // under each jar: its height and then base × height, shown when found
  const rows = jars.map((j) => {
    const h = ML / j.area;
    const mk = (t, dv, col) => { const l = topLabel(t, 0.11, 0.022, col, Y + 0.0009); l.position.set(j.u, Y + 0.0009, -(j.front - dv)); l.visible = false; it.g.add(l); return l; };
    return { h: mk(`h = ${h} cm`, 0.026, '#0d47a1'), p: mk(`${j.area} × ${h} = 600`, 0.052, '#b71c1c') };
  });
  // a strip of paper under the results
  it.g.add(flat([[-0.235, -0.155], [0.235, -0.155], [0.235, -0.088], [-0.235, -0.088]], paper(0xfbf8ee), Y + 0.0003));
  const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0028, 1, 10), waterMat()); stream.visible = false; it.g.add(stream);
  // pour bottle i into jar i (k: 0 → 1): lift, carry to the left of the jar, tip, pour, bring back
  const TILT = 1.25;
  it.pour = (i, k) => {
    const b = bottles[i], j = jars[i].s;
    // the bottle stands behind its jar and tips towards the student (about the x axis), so it never leaves the view
    const c = Math.cos(TILT), sn = Math.sin(TILT), lz = b.r * c + b.h * sn, ly = -b.r * sn + b.h * c;
    const P = V(j.home.x, Y + j.h + 0.014 - ly, j.home.z - j.r * 0.3 - lz);
    const fa = clamp01(k / 0.28), fb = clamp01((k - 0.28) / 0.54), fc = clamp01((k - 0.82) / 0.18);
    const p = new THREE.Vector3().lerpVectors(b.home, P, ease(fa)); p.y += arc(fa, 0.012);
    const tilt = TILT * ease(clamp01(fb * 3)) * (fc > 0 ? 1 - ease(fc) : 1);
    if (fc > 0) { p.lerpVectors(P, b.home, ease(fc)); p.y += arc(fc, 0.012); }
    b.g.position.copy(p); b.g.rotation.set(tilt, 0, 0);
    const out = clamp01((fb - 0.25) / 0.75);
    b.set(ML * (1 - out)); j.set(ML * out);
    const flowing = fb > 0.25 && fb < 1 && fc === 0; stream.visible = flowing;
    if (flowing) { b.g.updateMatrix(); const lip = V(0, b.h, b.r).applyMatrix4(b.g.matrix), bottom = Y + 0.002 + j.level(); const len = Math.max(0.005, lip.y - bottom); stream.scale.set(1, len, 1); stream.position.set(lip.x, bottom + len / 2, lip.z + 0.004); }
    if (k >= 1) { b.g.position.copy(b.home); b.g.rotation.set(0, 0, 0); b.set(0); j.set(ML); stream.visible = false; }
  };
  it.show = (i, which, on = true) => { rows[i][which].visible = on; };
  it.reset = () => {
    bottles.forEach((b) => { b.set(ML); b.g.position.copy(b.home); b.g.rotation.set(0, 0, 0); }); jars.forEach((j) => j.s.set(0));
    rows.forEach((r) => { r.h.visible = false; r.p.visible = false; }); stream.visible = false;
  };
  const W = (u, y, v) => it.g.localToWorld(V(u, Y + y, -v));
  // 'jar0'…'jar2': just right of the water level in that jar; 'bottle0'…: above a bottle; 'row0'…: at its result; 'mid': above the middle
  it.at = (q) => {
    let m = /^jar(\d)$/.exec(q); if (m) { const j = jars[+m[1]]; return W(j.u + j.r * 0.6, Math.max(0.02, j.s.level()) + 0.004, JV + j.r * 0.3); }
    m = /^bottle(\d)$/.exec(q); if (m) return W(JARS[+m[1]].u, BH + 0.04, BV);
    m = /^row(\d)$/.exec(q); if (m) { const j = jars[+m[1]]; return W(j.u, 0.02, j.front - 0.04); }
    return W(0, 0.2, 0.05);
  };
  it.camView = { p: V(0, 0.6, 0.53), t: V(0, 0.215, 0.15) };
  it.reset();
  it.noGrab = true; it.height = 0.18; it.radius = 0.26; it.grabY = 0.01; return it;
}

// ------------------------------------------------------------------ a month's calendar and a 2 × 2 frame
const OFF = 2, DAYS = 31, CELL = 0.05, U0 = -0.15, V0 = 0.075; // the 1st is a Wednesday
const cellUV = (d) => { const i = d - 1 + OFF; return [U0 + (i % 7) * CELL, V0 - Math.floor(i / 7) * CELL]; };
export function calendarGrid(o = {}) {
  const it = new Item('mcalendargrid', { ...o, name: o.name || { en: 'A month\'s calendar and a 2 × 2 frame', hi: 'एक महीने का कैलेंडर और 2 × 2 का फ़्रेम', hg: 'Ek mahine ka calendar aur 2 × 2 ka frame' } });
  const Y = 0.003;
  it.g.add(board(-0.195, -0.155, 0.195, 0.16, '#b98a5a'));
  it.g.add(flat([[-0.182, -0.142], [0.182, -0.142], [0.182, 0.148], [-0.182, 0.148]], paper(0xfbfaf6), Y));
  // the row of weekdays
  it.g.add(flat([[-0.177, 0.104], [0.177, 0.104], [0.177, 0.144], [-0.177, 0.144]], paper(0xc62828), Y + 0.0004));
  ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].forEach((d, i) => { const l = topLabel(d, 0.05, 0.03, '#ffffff', Y + 0.0009); l.position.set(U0 + i * CELL, Y + 0.0009, -0.124); it.g.add(l); });
  // a tile for every date
  const geo = new THREE.BoxGeometry(CELL * 0.92, 0.005, CELL * 0.92), tiles = {};
  for (let d = 1; d <= DAYS; d++) {
    const [u, v] = cellUV(d), g = new THREE.Group(); g.position.set(u, Y, -v); it.g.add(g);
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 }), m = new THREE.Mesh(geo, mat); m.position.y = 0.0025; g.add(m);
    m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: 0x9aa3ad })));
    const l = topLabel(String(d), CELL * 0.9, CELL * 0.9, (d - 1 + OFF) % 7 === 6 ? '#c62828' : '#1d2630', 0.0055); g.add(l);
    tiles[d] = { g, mat };
  }
  // the frame: a red square border round 2 × 2 dates; its top-left date is a
  const frame = new THREE.Group(); it.g.add(frame);
  const fmat = new THREE.MeshStandardMaterial({ color: 0xd32f2f, roughness: 0.5 }), S = CELL * 2, T = 0.005;
  for (const [x, z, w, d] of [[0, -S / 2, S + T, T], [0, S / 2, S + T, T], [-S / 2, 0, T, S + T], [S / 2, 0, T, S + T]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.008, d), fmat); b.position.set(x, 0.004, z); frame.add(b); }
  frame.visible = false;
  let a = 8;
  const fpos = (aa) => { const [u, v] = cellUV(aa); return V(u + CELL / 2, Y + 0.004, -(v - CELL / 2)); };
  const inFrame = (aa) => [aa, aa + 1, aa + 7, aa + 8];
  // sticky notes that cover the four dates with a, a + 1, a + 7, a + 8
  const NOTE = ['a', 'a + 1', 'a + 7', 'a + 8'];
  const notes = NOTE.map((t) => {
    const g = new THREE.Group(); g.add(flat([[-0.022, -0.022], [0.022, -0.022], [0.022, 0.022], [-0.022, 0.022]], paper(0xffe082), 0));
    const l = topLabel(t, 0.044, 0.03, '#4a2c00', 0.0006); g.add(l); g.visible = false; it.g.add(g); return g;
  });
  const placeNotes = () => inFrame(a).forEach((d, i) => { const [u, v] = cellUV(d); notes[i].position.set(u, Y + 0.0145, -v); });
  it.frameAt = (aa) => { a = aa; frame.visible = true; frame.position.copy(fpos(aa)); placeNotes(); };
  it.moveFrame = (a0, a1, k) => { const e = ease(clamp01(k)); frame.visible = true; frame.position.lerpVectors(fpos(a0), fpos(a1), e); frame.position.y += arc(k, 0.03); if (k >= 1) it.frameAt(a1); };
  // lift the four dates in the frame a little and colour them (k: 0 → 1)
  let lifted = [];
  it.lift = (k) => {
    const e = ease(clamp01(k)); lifted = inFrame(a);
    for (let d = 1; d <= DAYS; d++) { const on = lifted.includes(d), f = on ? e : 0; tiles[d].g.position.y = Y + f * 0.008; tiles[d].mat.color.setRGB(1, 1 - 0.1 * f, 1 - 0.55 * f); }
  };
  it.notes = (on) => { placeNotes(); notes.forEach((n) => { n.visible = on; }); };
  it.hide = () => { frame.visible = false; };
  it.a = () => a; it.dates = () => inFrame(a);
  it.reset = () => { frame.visible = false; a = 8; it.lift(0); it.notes(false); };
  const W = (u, y, v) => it.g.localToWorld(V(u, Y + y, -v));
  // 'frame': above the middle of the frame; 'sum': to the right of the frame; 'tl', 'tr', 'bl', 'br': above one of its dates
  it.at = (q) => {
    const [u, v] = cellUV(a);
    if (q === 'frame') return W(u + CELL / 2, 0.03, v - CELL / 2);
    if (q === 'sum') return W(Math.max(0.06, u + CELL / 2 + 0.16), 0.03, v - CELL / 2);
    const k = ['tl', 'tr', 'bl', 'br'].indexOf(q); if (k >= 0) return W(u + (k % 2) * CELL, 0.025, v - Math.floor(k / 2) * CELL);
    return W(0, 0.05, 0);
  };
  it.camView = { p: V(0, 0.6, 0.36), t: V(0, 0.16, 0.12) };
  it.reset();
  it.noGrab = true; it.height = 0.03; it.radius = 0.22; it.grabY = 0.01; return it;
}
