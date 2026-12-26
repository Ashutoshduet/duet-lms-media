// Maths lab, batch 23: staircases of cube towers for sums of consecutive numbers: 7 = 3 + 4, 15 = 7 + 8 = 4 + 5 + 6 =
// 1 + 2 + 3 + 4 + 5, while 8 and 16 cannot be built (Class 8, Number Play); and a jug of juice poured into a 200 mL glass
// and a 300 mL glass with per cent scales: 150 mL fills 75% of the small glass and 210 mL only 70% of the big one, so the
// glass with less juice is fuller (Class 8, Part 2, Fractions in Disguise).
// Flat pieces are drawn in (u, v) on the table: u to the right, v away from the student (world x = u, z = -v).
import * as THREE from 'three';
import { Item } from './apparatus.js';
import { canvasTex } from './mats.js';
import { paper, flat, ease, clamp01, rect, board } from './mathlab2.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const arc = (k, h) => Math.sin(Math.PI * clamp01(k)) * h;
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

// ------------------------------------------------------------------ staircases of cube towers: sums of consecutive numbers
const C = 0.022, CS = 0.0195; // tower pitch and cube size
const SLOTU = [-0.165, -0.04, 0.12]; // the middle of the three places where a staircase is built
const SV = 0.03; // the line the towers stand on
const COLS = [0x42a5f5, 0xffb300, 0x66bb6a, 0xef5350, 0xab47bc];
export const OK = '#1b5e20', NO = '#b71c1c';
export function cubeStairs(o = {}) {
  const it = new Item('mcubestairs', { ...o, name: o.name || { en: 'Unit cubes for building staircases of towers', hi: 'टावरों की सीढ़ियाँ बनाने के लिए इकाई घन', hg: 'Towers ki seedhiyan banane ke liye unit cubes' } });
  const Y = 0.003;
  it.g.add(board(-0.25, -0.17, 0.25, 0.12, '#b98a5a'));
  it.g.add(flat(rect(-0.24, -0.16, 0.24, 0.11), paper(0xf3ecd8), Y + 0.0002));
  // a strip in front for what each staircase adds up to, and a card for the number we are trying to make
  it.g.add(flat(rect(-0.235, -0.155, 0.235, -0.095), paper(0xfff8e1), Y + 0.0004));
  const sums = SLOTU.map((u) => { const l = fitLabel('', 0.15, 0.024, OK, Y + 0.0009); l.position.set(u, Y + 0.0009, 0.112); l.visible = false; it.g.add(l); return l; });
  const goal = fitLabel('', 0.2, 0.026, '#37474f', Y + 0.0009); goal.position.set(-0.03, Y + 0.0009, 0.14); goal.visible = false; it.g.add(goal);
  const geo = new THREE.BoxGeometry(CS, CS, CS), edges = new THREE.EdgesGeometry(geo);
  const mats = COLS.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 }));
  const lineMat = new THREE.LineBasicMaterial({ color: 0x263238, transparent: true, opacity: 0.4 });
  const pool = []; // cubes are reused
  const take = () => { let c = pool.find((m) => !m.userData.used); if (!c) { c = new THREE.Mesh(geo, mats[0]); c.add(new THREE.LineSegments(edges, lineMat)); it.g.add(c); pool.push(c); } c.userData.used = true; c.visible = true; return c; };
  const slots = SLOTU.map(() => ({ parts: [], cubes: [] }));
  // build a staircase of towers in a slot: parts = heights of the towers, from left to right
  it.build = (s, parts) => {
    it.clear(s); const sl = slots[s]; sl.parts = parts.slice(); const n = parts.length, u0 = SLOTU[s] - ((n - 1) * C) / 2;
    parts.forEach((h, i) => { for (let j = 0; j < h; j++) { const c = take(); c.material = mats[i % mats.length];
      const home = V(u0 + i * C, Y + 0.0006 + CS / 2 + j * C * 0.92, -SV); c.position.copy(home); c.visible = false; sl.cubes.push({ c, home, i, j }); } });
  };
  // drop the cubes of a slot onto the table one after another (k: 0 → 1), tower by tower from the bottom up
  it.drop = (s, k) => { const cs = slots[s].cubes, n = cs.length; cs.forEach((q, idx) => { const kk = clamp01(k * (n * 0.35 + 1) - idx * 0.35), e = ease(kk);
    q.c.visible = kk > 0; q.c.position.set(q.home.x, q.home.y + (1 - e) * 0.06, q.home.z); }); };
  it.clear = (s) => { const sl = slots[s]; sl.cubes.forEach((q) => { q.c.visible = false; q.c.userData.used = false; }); sl.cubes = []; sl.parts = []; sums[s].visible = false; };
  it.sum = (s, txt, ok = true) => { sums[s].visible = !!txt; if (txt) sums[s].setText(txt, ok ? OK : NO); };
  it.goal = (txt) => { goal.visible = !!txt; if (txt) goal.setText(txt); };
  it.reset = () => { slots.forEach((_, s) => it.clear(s)); it.goal(null); };
  const W = (u, y, v) => it.g.localToWorld(V(u, Y + y, -v));
  // 'slot0'…'slot2': just above the tallest tower of that staircase; 'sum0'…: at its sum in front; 'goal': at the card
  it.at = (q) => {
    let m = /^slot(\d)$/.exec(q); if (m) { const sl = slots[+m[1]], h = Math.max(1, ...sl.parts); return W(SLOTU[+m[1]], h * C * 0.92 + 0.012, SV); }
    m = /^sum(\d)$/.exec(q); if (m) return W(SLOTU[+m[1]], 0.01, -0.112);
    if (q === 'goal') return W(-0.03, 0.01, -0.14);
    return W(0, 0.1, 0);
  };
  it.camView = { p: V(0, 0.52, 0.66), t: V(0, 0.06, 0.02) };
  it.reset();
  it.noGrab = true; it.height = 0.2; it.radius = 0.26; it.grabY = 0.01; return it;
}

// ------------------------------------------------------------------ which glass is fuller? juice and per cent scales
const glassMat = () => new THREE.MeshPhysicalMaterial({ color: 0xe8f4ff, roughness: 0.08, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false });
const JUICE = 0xff9800;
const GH = 0.1; // both glasses are 10 cm tall, so how full they are can be seen from the level
const GLASSES = [{ n: 'A', ml: 200, u: -0.12 }, { n: 'B', ml: 300, u: 0.11 }];
const GV = 0.0, JV = 0.13, JR = 0.045, JHT = 0.13, JML = 600;
// a vertical per cent scale, 0 to 100, for the side of a glass
function percentStrip(h) {
  const t = canvasTex(96, 768, (x, W, H) => {
    x.fillStyle = '#fffdf4'; x.fillRect(0, 0, W, H); x.strokeStyle = '#1d2630'; x.fillStyle = '#1d2630'; x.textBaseline = 'middle'; x.font = '700 34px sans-serif';
    for (let p = 0; p <= 100; p += 5) { const y = H - (p / 100) * (H - 16) - 8; const big = p % 10 === 0; x.lineWidth = big ? 4 : 3; x.beginPath(); x.moveTo(0, y); x.lineTo(big ? 26 : 14, y); x.stroke();
      if (big && p > 0) x.fillText(String(p), 30, y + 2); }
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(0.026, h), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide }));
}
export function percentGlasses(o = {}) {
  const it = new Item('mpercentglasses', { ...o, name: o.name || { en: 'A jug of juice, a 200 mL glass and a 300 mL glass with per cent scales', hi: 'जूस का जग, 200 mL और 300 mL के गिलास, जिन पर प्रतिशत के निशान हैं', hg: 'Juice ka jug, 200 mL aur 300 mL ke glass, jin par percent ke nishaan hain' } });
  const Y = 0.003;
  it.g.add(board(-0.25, -0.13, 0.25, 0.2, '#b98a5a'));
  const juiceMat = () => new THREE.MeshStandardMaterial({ color: JUICE, roughness: 0.35, transparent: true, opacity: 0.85 });
  const vessel = (u, v, r, h) => {
    const mat = glassMat(), g = new THREE.Group(); g.position.set(u, Y, -v); it.g.add(g);
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.92, h, 48, 1, true), mat); wall.position.y = h / 2; wall.renderOrder = 3; g.add(wall);
    const bot = new THREE.Mesh(new THREE.CircleGeometry(r * 0.92, 48), mat); bot.rotation.x = -Math.PI / 2; bot.position.y = 0.0015; g.add(bot);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.0015, 6, 48), new THREE.MeshStandardMaterial({ color: 0xd9e6ee, roughness: 0.25 })); rim.rotation.x = Math.PI / 2; rim.position.y = h; g.add(rim);
    const liq = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.93, r * 0.93, 1, 48), juiceMat()); liq.visible = false; liq.renderOrder = 1; g.add(liq);
    const s = { g, r, h, liq, ml: 0, cap: 0, home: V(u, Y, -v) };
    // level grows in proportion to the juice: full (cap mL) reaches the 100 mark
    s.set = (ml) => { s.ml = Math.max(0, ml); const lv = Math.min(h * 0.995, (s.ml / s.cap) * (h - 0.002)); liq.visible = lv > 0.0006; liq.scale.y = Math.max(0.0001, lv); liq.position.y = 0.0018 + lv / 2; };
    s.level = () => Math.min(h, (s.ml / s.cap) * (h - 0.002));
    return s;
  };
  const glasses = GLASSES.map((q) => {
    const r = Math.sqrt((q.ml * 1e-6) / (Math.PI * GH)) * 1.04, s = vessel(q.u, GV, r, GH); s.cap = q.ml;
    const st = percentStrip(GH - 0.002), a = q.u < 0 ? 0.45 : -0.45; st.position.set(Math.sin(a) * (r + 0.003), (GH - 0.002) / 2 + 0.0018, Math.cos(a) * (r + 0.003)); st.rotation.y = a; s.g.add(st);
    const lab = fitLabel(`${q.n} · ${q.ml} mL`, 0.1, 0.022, '#1d2630', Y + 0.0008); lab.position.set(q.u, Y + 0.0008, -(GV - r - 0.016)); it.g.add(lab);
    return { ...q, r, s, front: GV - r - 0.016 };
  });
  const jug = vessel(0, JV, JR, JHT); jug.cap = 900; // the jug is drawn with room to spare
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.005, 8, 24, Math.PI), new THREE.MeshStandardMaterial({ color: 0xd9e6ee, roughness: 0.3 }));
  handle.rotation.z = -Math.PI / 2; handle.position.set(JR + 0.001, JHT * 0.55, 0); jug.g.add(handle);
  // a paper strip in front with what each glass works out to
  it.g.add(flat(rect(-0.235, -0.122, 0.235, -0.066), paper(0xfbf8ee), Y + 0.0003));
  const rows = glasses.map((q) => { const l = fitLabel('', 0.2, 0.024, '#b71c1c', Y + 0.0009); l.position.set(q.u, Y + 0.0009, 0.081); l.visible = false; it.g.add(l);
    const l2 = fitLabel('', 0.2, 0.022, '#0d47a1', Y + 0.0009); l2.position.set(q.u, Y + 0.0009, 0.106); l2.visible = false; it.g.add(l2); return [l, l2]; });
  const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.0032, 0.0026, 1, 10), juiceMat()); stream.visible = false; it.g.add(stream);
  // pour ml from the jug into glass i (k: 0 → 1): the jug goes behind the glass, tips towards the student, pours, comes back
  const TILT = 1.2;
  it.pour = (i, ml, k) => {
    const b = jug, j = glasses[i].s;
    if (!it._from) it._from = { jug: b.ml, glass: j.ml };
    const f0 = it._from;
    const c = Math.cos(TILT), sn = Math.sin(TILT), lz = b.r * c + b.h * sn, ly = -b.r * sn + b.h * c;
    const P = V(j.home.x, Y + j.h + 0.016 - ly, j.home.z - j.r * 0.3 - lz);
    const fa = clamp01(k / 0.28), fb = clamp01((k - 0.28) / 0.54), fc = clamp01((k - 0.82) / 0.18);
    const p = new THREE.Vector3().lerpVectors(b.home, P, ease(fa)); p.y += arc(fa, 0.012);
    const tilt = TILT * ease(clamp01(fb * 3)) * (fc > 0 ? 1 - ease(fc) : 1);
    if (fc > 0) { p.lerpVectors(P, b.home, ease(fc)); p.y += arc(fc, 0.012); }
    b.g.position.copy(p); b.g.rotation.set(tilt, 0, 0);
    const out = clamp01((fb - 0.25) / 0.75);
    b.set(f0.jug - ml * out); j.set(f0.glass + ml * out);
    const flowing = fb > 0.25 && fb < 1 && fc === 0; stream.visible = flowing;
    if (flowing) { b.g.updateMatrix(); const lip = V(0, b.h, b.r).applyMatrix4(b.g.matrix), bottom = Y + 0.002 + j.level(); const len = Math.max(0.005, lip.y - bottom); stream.scale.set(1, len, 1); stream.position.set(lip.x, bottom + len / 2, lip.z + 0.004); }
    if (k >= 1) { b.g.position.copy(b.home); b.g.rotation.set(0, 0, 0); b.set(f0.jug - ml); j.set(f0.glass + ml); stream.visible = false; it._from = null; }
  };
  it.row = (i, a, b) => { rows[i][0].visible = !!a; if (a) rows[i][0].setText(a); rows[i][1].visible = !!b; if (b) rows[i][1].setText(b); };
  it.ml = (i) => glasses[i].s.ml;
  it.reset = () => { jug.set(JML); jug.g.position.copy(jug.home); jug.g.rotation.set(0, 0, 0); glasses.forEach((q) => q.s.set(0)); rows.forEach((_, i) => it.row(i, null, null)); stream.visible = false; it._from = null; };
  const W = (u, y, v) => it.g.localToWorld(V(u, Y + y, -v));
  // 'glass0' / 'glass1': just right of the juice level in that glass; 'top0' / 'top1': above that glass; 'row0' / 'row1': at its result; 'jug'
  it.at = (q) => {
    let m = /^glass(\d)$/.exec(q); if (m) { const g = glasses[+m[1]]; return W(g.u + g.r * 0.7, Math.max(0.015, g.s.level()) + 0.004, GV + g.r * 0.3); }
    m = /^top(\d)$/.exec(q); if (m) { const g = glasses[+m[1]]; return W(g.u, GH + 0.02, GV); }
    m = /^row(\d)$/.exec(q); if (m) { const g = glasses[+m[1]]; return W(g.u, 0.01, -0.081); }
    if (q === 'jug') return W(0, JHT + 0.03, JV);
    return W(0, 0.15, 0.05);
  };
  it.camView = { p: V(0, 0.44, 0.5), t: V(0, 0.06, 0.03) };
  it.reset();
  it.noGrab = true; it.height = 0.14; it.radius = 0.26; it.grabY = 0.01; return it;
}
