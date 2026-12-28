// Maths lab, batch 24: a board of number tiles 1 to 50 for the Sieve of Eratosthenes: 1 is turned grey, the multiples of
// 2, 3, 5 and 7 are pushed down and crossed in four colours, and the 15 tiles left standing are the primes (Class 6, Prime
// Time); and a pegboard with a coordinate grid, two pegs A(1, 1) and B(7, 4), a string between them with knots that cut it
// into three equal parts, and dashed steps under it for the section formula (Class 10, Coordinate Geometry).
// Flat pieces are drawn in (u, v) on the table: u to the right, v away from the student (world x = u, z = -v).
import * as THREE from 'three';
import { Item } from './apparatus.js';
import { canvasTex } from './mats.js';
import { paper, flat, ease, clamp01, rect, board, dashed } from './mathlab2.js';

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

// ------------------------------------------------------------------ Sieve of Eratosthenes: number tiles 1 to 50
const TP = 0.045, TS = 0.04, TH = 0.008; // tile pitch, size and thickness
const COLS = 10, ROWS = 5;
// the colour each prime crosses its multiples with
export const SIEVE = { 2: '#1e88e5', 3: '#fb8c00', 5: '#8e24aa', 7: '#e53935' };
const tileUV = (n) => { const i = n - 1, c = i % COLS, r = Math.floor(i / COLS); return [-((COLS - 1) * TP) / 2 + c * TP, 0.1 - r * TP]; };
export function sieveBoard(o = {}) {
  const it = new Item('msieve', { ...o, name: o.name || { en: 'Number tiles from 1 to 50 for the Sieve of Eratosthenes', hi: 'इरैटोस्थनीज़ की छलनी के लिए 1 से 50 तक की संख्या टाइलें', hg: 'Eratosthenes ki chhalni ke liye 1 se 50 tak ki number tiles' } });
  const Y = 0.003;
  it.g.add(board(-0.25, -0.16, 0.25, 0.135, '#b98a5a'));
  it.g.add(flat(rect(-0.24, -0.15, 0.24, 0.125), paper(0xf3ecd8), Y + 0.0002));
  it.g.add(flat(rect(-0.235, -0.148, 0.235, -0.1), paper(0xfff8e1), Y + 0.0004));
  const rows = [0, 1].map((i) => { const l = fitLabel('', 0.44, 0.02, '#1b5e20', Y + 0.0009); l.position.set(0, Y + 0.0009, 0.112 + i * 0.022); l.visible = false; it.g.add(l); return l; });
  const geo = new THREE.BoxGeometry(TS, TH, TS);
  const side = new THREE.MeshStandardMaterial({ color: 0xe9dcc0, roughness: 0.7 });
  const tiles = [];
  for (let n = 1; n <= 50; n++) {
    const t = canvasTex(128, 128, () => {});
    const top = new THREE.MeshStandardMaterial({ map: t, roughness: 0.65 });
    const m = new THREE.Mesh(geo, [side, side, top, side, side, side]);
    const [u, v] = tileUV(n), home = V(u, Y + 0.0006 + TH / 2, -v); m.position.copy(home); it.g.add(m);
    const tile = { n, m, t, home, state: 'n', col: null };
    // states: 'n' standing, 'x' crossed (pushed down, greyed, slashed in the colour of the prime that crossed it), 'p' prime (ringed in green), 'one'
    tile.draw = () => {
      const x = t.image.getContext('2d'), W = 128, H = 128, s = tile.state;
      x.fillStyle = s === 'x' || s === 'one' ? '#b9b4aa' : s === 'p' ? '#dcf5d6' : '#fffaf0'; x.fillRect(0, 0, W, H);
      x.strokeStyle = '#8d7b5c'; x.lineWidth = 4; x.strokeRect(2, 2, W - 4, H - 4);
      x.fillStyle = s === 'x' || s === 'one' ? '#6d6a64' : '#1d2630'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 ${n > 9 ? 64 : 72}px ${FONT}`; x.fillText(String(n), W / 2, H / 2 + 4);
      if (s === 'x' || s === 'one') { x.strokeStyle = s === 'one' ? '#4e4a44' : tile.col; x.lineWidth = 11; x.lineCap = 'round'; x.beginPath(); x.moveTo(20, 108); x.lineTo(108, 20); x.stroke(); }
      if (s === 'p') { x.strokeStyle = '#2e7d32'; x.lineWidth = 9; x.beginPath(); x.arc(W / 2, H / 2 + 2, 52, 0, Math.PI * 2); x.stroke(); }
      t.needsUpdate = true;
    };
    tile.set = (s, col) => { tile.state = s; if (col) tile.col = col; tile.draw(); m.position.y = home.y - (s === 'x' || s === 'one' ? TH * 0.6 : 0); };
    tile.draw(); tiles.push(tile);
  }
  const T = (n) => tiles[n - 1];
  // the multiples of p (from p × p) that are still standing
  it.multiples = (p) => { const out = []; for (let n = p * p; n <= 50; n += p) if (T(n).state === 'n') out.push(n); return out; };
  it.standing = () => tiles.filter((q) => q.state === 'n').map((q) => q.n);
  it.primes = () => tiles.filter((q) => q.state === 'p').map((q) => q.n);
  // lift tile n, hop it and set its state half-way (k: 0 → 1)
  const hop = (tile, k, s, col) => { const e = clamp01(k); if (e <= 0) return; tile.m.position.y = tile.home.y + arc(e, 0.02); if (e >= 0.5 && tile.state !== s) { tile.set(s, col); tile.m.position.y = tile.home.y + arc(e, 0.02) - TH * (s === 'x' || s === 'one' ? 0.6 : 0); }
    if (e >= 1) tile.set(s, col); };
  it.one = (k) => hop(T(1), k, 'one');
  it.ring = (n, k) => hop(T(n), k, 'p');
  // cross a list of tiles one after another (k: 0 → 1) in the colour of p
  it.cross = (list, p, k) => { const n = list.length, g = 0.5; list.forEach((m, i) => hop(T(m), k * (n * g + 1) - i * g, 'x', SIEVE[p])); };
  // ring every tile still standing, one after another
  it.ringAll = (list, k) => { const n = list.length, g = 0.4; list.forEach((m, i) => hop(T(m), k * (n * g + 1) - i * g, 'p')); };
  it.row = (i, txt, c) => { rows[i].visible = !!txt; if (txt) rows[i].setText(txt, c); };
  it.reset = () => { tiles.forEach((q) => { q.col = null; q.set('n'); q.m.position.copy(q.home); }); rows.forEach((_, i) => it.row(i, null)); };
  const W = (u, y, v) => it.g.localToWorld(V(u, Y + y, -v));
  // 'n12': just above tile 12; 'row0' / 'row1': at the result lines in front
  it.at = (q) => {
    const m = /^n(\d+)$/.exec(q); if (m) { const [u, v] = tileUV(+m[1]); return W(u, TH + 0.008, v); }
    if (q === 'row0') return W(0, 0.01, -0.112); if (q === 'row1') return W(0, 0.01, -0.134);
    return W(0, 0.1, 0);
  };
  it.camView = { p: V(0, 0.5, 0.5), t: V(0, 0.02, 0.01) };
  it.reset();
  it.noGrab = true; it.height = 0.05; it.radius = 0.26; it.grabY = 0.01; return it;
}

// ------------------------------------------------------------------ pegboard with a coordinate grid: dividing a string in a ratio
const U = 0.04, GX = 8, GY = 5; // one unit on the grid, and the grid size
const U0 = -0.175, V0 = -0.075; // where the origin is on the board
const SH = 0.014; // height of the string above the board
const gUV = (x, y) => [U0 + x * U, V0 + y * U];
export function sectionPegboard(o = {}) {
  const it = new Item('msectionpeg', { ...o, name: o.name || { en: 'A pegboard with a coordinate grid, two pegs and a string with knots', hi: 'निर्देशांक ग्रिड वाला पेगबोर्ड, दो खूँटियाँ और गाँठों वाली डोरी', hg: 'Coordinate grid wala pegboard, do khoontiyan aur gaanthon wali dori' } });
  const Y = 0.003;
  it.g.add(board(-0.25, -0.17, 0.25, 0.165, '#b98a5a'));
  // the grid: a paper sheet with lines at every unit, the axes in bold and numbers along them
  const mu = 0.035, mv = 0.03, gw = GX * U + mu + 0.02, gd = GY * U + mv + 0.034;
  const gt = canvasTex(1024, Math.round((1024 * gd) / gw), (x, W, H) => {
    const s = W / gw, px = (xx) => (mu + xx * U) * s, py = (yy) => H - (mv + yy * U) * s;
    x.fillStyle = '#fbfaf3'; x.fillRect(0, 0, W, H);
    for (let i = 0; i <= GX * 2; i++) { x.strokeStyle = i % 2 ? '#d6e4ea' : '#9fbccb'; x.lineWidth = i % 2 ? 1.5 : 2.5; x.beginPath(); x.moveTo(px(i / 2), py(0)); x.lineTo(px(i / 2), py(GY)); x.stroke(); }
    for (let j = 0; j <= GY * 2; j++) { x.strokeStyle = j % 2 ? '#d6e4ea' : '#9fbccb'; x.lineWidth = j % 2 ? 1.5 : 2.5; x.beginPath(); x.moveTo(px(0), py(j / 2)); x.lineTo(px(GX), py(j / 2)); x.stroke(); }
    x.strokeStyle = '#1d2630'; x.lineWidth = 5; x.beginPath(); x.moveTo(px(0), py(GY)); x.lineTo(px(0), py(0)); x.lineTo(px(GX), py(0)); x.stroke();
    x.fillStyle = '#1d2630'; x.font = `700 ${Math.round(s * 0.017)}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'top';
    for (let i = 0; i <= GX; i++) x.fillText(String(i), px(i), py(0) + 6);
    x.textAlign = 'right'; x.textBaseline = 'middle'; for (let j = 1; j <= GY; j++) x.fillText(String(j), px(0) - 8, py(j));
    x.font = `italic 700 ${Math.round(s * 0.02)}px ${FONT}`; x.textAlign = 'left'; x.fillText('x', px(GX) + 8, py(0)); x.textAlign = 'center'; x.fillText('y', px(0), py(GY) - s * 0.019);
  });
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(gw, gd), new THREE.MeshStandardMaterial({ map: gt, roughness: 0.9 }));
  sheet.rotation.x = -Math.PI / 2; sheet.position.set(U0 - mu + gw / 2, Y + 0.0003, -(V0 - mv + gd / 2)); it.g.add(sheet);
  // a strip in front for the working
  it.g.add(flat(rect(-0.235, -0.163, 0.235, -0.112), paper(0xfff8e1), Y + 0.0004));
  const rows = [0, 1].map((i) => { const l = fitLabel('', 0.44, 0.02, '#0d47a1', Y + 0.0009); l.position.set(0, Y + 0.0009, 0.125 + i * 0.023); l.visible = false; it.g.add(l); return l; });
  const W3 = (x, y, h = 0) => { const [u, v] = gUV(x, y); return V(u, Y + h, -v); };
  // pegs at A and B
  const pegMat = new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.5 });
  const pegs = {}, PEG = { A: [1, 1], B: [7, 4] };
  for (const k of ['A', 'B']) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.026, 16), pegMat); const h = W3(...PEG[k]); p.position.set(h.x, Y + 0.013, h.z); p.visible = false; it.g.add(p); pegs[k] = { m: p, h }; }
  // the string from A to B, and knots that can be shown on it
  const str = new THREE.Mesh(new THREE.CylinderGeometry(0.0013, 0.0013, 1, 8), new THREE.MeshStandardMaterial({ color: 0xc62828, roughness: 0.6 }));
  str.visible = false; it.g.add(str);
  const KCOL = { P: 0x1565c0, Q: 0x2e7d32, M: 0xf9a825 };
  const knots = {};
  for (const k of ['P', 'Q', 'M']) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.005, 16, 12), new THREE.MeshStandardMaterial({ color: KCOL[k], roughness: 0.4 })); s.visible = false; it.g.add(s); knots[k] = s; }
  // name labels lying on the grid next to each point
  const names = {};
  const NAME = { A: [[1, 1], 'A(1, 1)', -0.6, -0.45], B: [[7, 4], 'B(7, 4)', 0.85, -0.2], P: [[3, 2], 'P(3, 2)', -0.55, 0.45], Q: [[5, 3], 'Q(5, 3)', -0.55, 0.45], M: [[4, 2.5], 'M(4, 2.5)', 0.95, -0.25] };
  for (const [k, [[x, y], txt, dx, dy]] of Object.entries(NAME)) { const l = fitLabel(txt, 0.06, 0.014, '#1d2630', Y + 0.001); const [u, v] = gUV(x + dx, y + dy); l.position.set(u, Y + 0.001, -v); l.visible = false; it.g.add(l); names[k] = l; }
  // dashed steps under the string: A → (3, 1) → P and P → (7, 2) → B, with their lengths
  const steps = [];
  const stepLine = (pts, col) => { const l = dashed(pts.map(([x, y]) => gUV(x, y)), col, Y + 0.0012, 0.005); l.visible = false; it.g.add(l); steps.push(l); return l; };
  stepLine([[1, 1], [3, 1], [3, 2]], 0x1565c0); stepLine([[3, 2], [7, 2], [7, 4]], 0x6a1b9a);
  const lens = [[[2, 0.78], '2'], [[3.32, 1.5], '1'], [[5, 1.78], '4'], [[7.32, 3], '2']].map(([[x, y], txt], i) => { const l = fitLabel(txt, 0.02, 0.014, i < 2 ? '#1565c0' : '#6a1b9a', Y + 0.0012); const [u, v] = gUV(x, y); l.position.set(u, Y + 0.0012, -v); l.visible = false; it.g.add(l); return l; });
  // put a peg in (k: 0 → 1): it comes down from above
  it.peg = (k, kk) => { const p = pegs[k]; p.m.visible = kk > 0; p.m.position.y = Y + 0.013 + (1 - ease(clamp01(kk))) * 0.05; if (kk >= 1) names[k].visible = true; };
  // stretch the string from A towards B (k: 0 → 1)
  it.stretch = (k) => { const a = W3(1, 1, SH), b = W3(7, 4, SH), e = ease(clamp01(k)), end = a.clone().lerp(b, e), len = a.distanceTo(end);
    str.visible = len > 0.002; str.scale.set(1, Math.max(0.001, len), 1); str.position.copy(a.clone().add(end).multiplyScalar(0.5));
    str.quaternion.setFromUnitVectors(V(0, 1, 0), end.clone().sub(a).normalize()); };
  // tie a knot at the point (x, y) of the string (k: 0 → 1: it grows)
  const KP = { P: [3, 2], Q: [5, 3], M: [4, 2.5] };
  it.knot = (k, kk) => { const s = knots[k], h = W3(...KP[k], SH); s.position.copy(h); const e = clamp01(kk); s.visible = e > 0; s.scale.setScalar(Math.max(0.01, e < 0.7 ? e / 0.7 * 1.3 : 1.3 - (e - 0.7) * 1)); if (e >= 1) names[k].visible = true; };
  it.steps = (on) => { steps.forEach((l) => { l.visible = on; }); lens.forEach((l) => { l.visible = on; }); };
  it.row = (i, txt, c) => { rows[i].visible = !!txt; if (txt) rows[i].setText(txt, c); };
  it.reset = () => { for (const k in pegs) { pegs[k].m.visible = false; } for (const k in knots) knots[k].visible = false; for (const k in names) names[k].visible = false; str.visible = false; it.steps(false); rows.forEach((_, i) => it.row(i, null)); };
  const W = (u, y, v) => it.g.localToWorld(V(u, Y + y, -v));
  // 'A', 'B', 'P', 'Q', 'M': just above that point; 'row0' / 'row1': at the working in front
  it.at = (q) => {
    const all = { ...PEG, ...KP }; if (all[q]) { const [u, v] = gUV(...all[q]); return W(u, SH + 0.01, v); }
    if (q === 'row0') return W(0, 0.01, -0.125); if (q === 'row1') return W(0, 0.01, -0.148);
    return W(0, 0.1, 0);
  };
  it.camView = { p: V(0, 0.5, 0.5), t: V(0, 0.02, 0.0) };
  it.reset();
  it.noGrab = true; it.height = 0.05; it.radius = 0.26; it.grabY = 0.01; return it;
}
