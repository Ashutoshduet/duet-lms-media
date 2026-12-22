// Maths lab, batch 21: a pictograph of how 80 children come to school, built on a chart with picture cards: with the
// key "1 picture = 5 children" the rows need 6, 5, 3 and 2 cards; with "1 picture = 10 children" they need 3, 2½, 1½
// and 1, so two cards are cut in half (Class 6, Data Handling and Presentation); and 20 numbered blocks, the family
// sizes of 20 households, sorted into towers over the class intervals 1–3, 3–5, …, 9–11 of a number line: the
// tallest tower is the modal class, and the mode 3 + (8 − 7) ÷ (16 − 7 − 2) × 2 ≈ 3.29 is marked on the line
// (Class 10, Statistics: mode of grouped data).
// Flat pieces are drawn in (u, v) on the table: u to the right, v away from the student (world x = u, z = -v).
import * as THREE from 'three';
import { Item } from './apparatus.js';
import { canvasTex } from './mats.js';
import { paper, flat, ease, clamp01, board } from './mathlab2.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const arc = (k, h) => Math.sin(Math.PI * clamp01(k)) * h;
const FONT = '"Noto Sans Devanagari", "Noto Sans", system-ui, sans-serif';

// a text label lying flat on the table; its text is shrunk to fit and can be changed with .setText()
function fitLabel(text, w, d, color = '#1d2630', y = 0.0004, align = 'center') {
  const pw = 512, ph = Math.max(48, Math.round((pw * d) / w));
  const t = canvasTex(pw, ph, () => {});
  const draw = (s) => {
    const x = t.image.getContext('2d'), W = t.image.width, H = t.image.height;
    x.clearRect(0, 0, W, H); x.fillStyle = color; x.textAlign = align; x.textBaseline = 'middle';
    let f = Math.round(H * 0.7); x.font = `700 ${f}px ${FONT}`; const m = x.measureText(s).width; if (m > W * 0.96) { f = Math.floor((f * W * 0.96) / m); x.font = `700 ${f}px ${FONT}`; }
    x.fillText(s, align === 'left' ? W * 0.02 : W / 2, H / 2 + 2); t.needsUpdate = true;
  };
  draw(text);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = y; m.setText = draw; return m;
}
// a rectangular border of flat strips
function frameRect(u0, v0, u1, v1, col, y, t = 0.003) {
  const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide });
  for (const r of [[u0, v0 - t, u1, v0], [u0, v1, u1, v1 + t], [u0 - t, v0 - t, u0, v1 + t], [u1, v0 - t, u1 + t, v1 + t]]) g.add(flat([[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]], mat, y));
  return g;
}

// ------------------------------------------------------------------ a pictograph with picture cards
// how 80 children come to school: walk 30, bus 25, cycle 15, car 10
const COUNTS = [30, 25, 15, 10], COLS = ['#2e7d32', '#f9a825', '#1565c0', '#c62828'];
const CW = 0.036, CD = 0.044, CT = 0.0016, PITCH = 0.042, U0 = -0.125, ROWV = [0.105, 0.045, -0.015, -0.075];
const PILE = [0.215, -0.095], NCARD = 16;
// a child drawn on a white card; each half of the card is its own texture, so a card can be cut in two
const halfTex = {};
function childHalf(col, right) {
  const k = col + right; if (halfTex[k]) return halfTex[k];
  // each half is 64 × 160 px; the right half draws the same child shifted left by half a card
  return (halfTex[k] = canvasTex(64, 160, (x, W, H) => {
    x.fillStyle = '#fffdf6'; x.fillRect(0, 0, W, H); x.save(); if (right) x.translate(-W, 0);
    const cx = W, s = H / 100; x.fillStyle = col; x.strokeStyle = col; x.lineCap = 'round';
    x.beginPath(); x.arc(cx, 22 * s, 12 * s * 0.8, 0, Math.PI * 2); x.fill();
    x.beginPath(); x.moveTo(cx - 13 * s * 0.8, 66 * s); x.lineTo(cx + 13 * s * 0.8, 66 * s); x.lineTo(cx + 9 * s * 0.8, 37 * s); x.lineTo(cx - 9 * s * 0.8, 37 * s); x.closePath(); x.fill();
    x.lineWidth = 6 * s * 0.8; x.beginPath(); x.moveTo(cx - 7 * s, 40 * s); x.lineTo(cx - 17 * s, 58 * s); x.moveTo(cx + 7 * s, 40 * s); x.lineTo(cx + 17 * s, 58 * s);
    x.moveTo(cx - 5 * s, 66 * s); x.lineTo(cx - 8 * s, 90 * s); x.moveTo(cx + 5 * s, 66 * s); x.lineTo(cx + 8 * s, 90 * s); x.stroke();
    x.restore(); x.strokeStyle = '#9e9e9e'; x.lineWidth = 3; x.beginPath();
    if (right) { x.moveTo(0, 1.5); x.lineTo(W - 1.5, 1.5); x.lineTo(W - 1.5, H - 1.5); x.lineTo(0, H - 1.5); } else { x.moveTo(W, 1.5); x.lineTo(1.5, 1.5); x.lineTo(1.5, H - 1.5); x.lineTo(W, H - 1.5); }
    x.stroke();
  }));
}
export function pictograph(o = {}) {
  const it = new Item('mpictograph', { ...o, name: o.name || { en: 'A chart, picture cards and scissors for a pictograph', hi: 'पिक्टोग्राफ़ के लिए चार्ट, चित्र-कार्ड और कैंची', hg: 'Pictograph ke liye chart, picture cards aur kainchi' } });
  const Y = 0.003;
  it.g.add(board(-0.285, -0.165, 0.285, 0.2, '#b98a5a'));
  // the chart paper with four rows and a key at the top
  it.g.add(flat([[-0.275, -0.11], [0.135, -0.11], [0.135, 0.19], [-0.275, 0.19]], paper(0xfbf8ee), Y + 0.0003));
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xb0bec5, side: THREE.DoubleSide });
  for (const v of [0.135, 0.075, 0.015, -0.045]) it.g.add(flat([[-0.27, v - 0.0012], [0.13, v - 0.0012], [0.13, v + 0.0012], [-0.27, v + 0.0012]], lineMat, Y + 0.0005));
  it.g.add(flat([[-0.152, -0.105], [-0.149, -0.105], [-0.149, 0.135], [-0.152, 0.135]], lineMat, Y + 0.0005));
  const names = ROWV.map((v, i) => { const l = fitLabel('', 0.11, 0.026, COLS[i], Y + 0.0009, 'left'); l.position.set(-0.212, Y + 0.0009, -v); it.g.add(l); return l; });
  // the key: one picture card and its value
  const keyCard = new THREE.Group(); keyCard.position.set(-0.25, Y + 0.0012, -0.162); it.g.add(keyCard);
  [0, 1].forEach((r) => { const b = new THREE.Mesh(new THREE.BoxGeometry(CW * 0.6 / 2, CT, CD * 0.6), [0, 0, new THREE.MeshStandardMaterial({ map: childHalf('#455a64', r), roughness: 0.8 }), 0, 0, 0].map((q) => q || new THREE.MeshStandardMaterial({ color: 0xf2efe6 }))); b.position.x = (r - 0.5) * CW * 0.3; keyCard.add(b); });
  const keyText = fitLabel('', 0.2, 0.026, '#37474f', Y + 0.0009, 'left'); keyText.position.set(-0.12, Y + 0.0009, -0.162); it.g.add(keyText);
  const keyFrame = frameRect(-0.27, 0.145, 0.0, 0.18, 0xe53935, Y + 0.0007, 0.0025); keyFrame.visible = false; it.g.add(keyFrame);
  // the survey: a card on the right with the numbers
  it.g.add(flat([[0.15, 0.0], [0.278, 0.0], [0.278, 0.19], [0.15, 0.19]], paper(0xfff8e1), Y + 0.0003));
  const tab = ROWV.map((_, i) => { const l = fitLabel('', 0.118, 0.03, COLS[i], Y + 0.0009, 'left'); l.position.set(0.214, Y + 0.0009, -(0.165 - i * 0.042)); it.g.add(l); return l; });
  // working shown on the chart, below the rows
  const sum = fitLabel('', 0.4, 0.024, '#b71c1c', Y + 0.0009); sum.position.set(-0.07, Y + 0.0009, 0.135); sum.visible = false; it.g.add(sum);
  // the picture cards: each is a left half and a right half, so a card can be cut in two
  const cards = [];
  for (let n = 0; n < NCARD; n++) {
    const g = new THREE.Group(); it.g.add(g);
    const halves = [0, 1].map((r) => { const h = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(CW / 2, CT, CD), [0, 0, new THREE.MeshStandardMaterial({ map: childHalf('#455a64', r), roughness: 0.8 }), 0, 0, 0].map((q) => q || new THREE.MeshStandardMaterial({ color: 0xf2efe6 }))); b.position.x = (r - 0.5) * CW / 2; h.add(b); g.add(h); return { h, b }; });
    cards.push({ g, halves, pos: V(0, 0, 0), row: -1 });
  }
  const recolor = (c, row) => { c.row = row; c.halves.forEach((h, r) => { h.b.material[2].map = childHalf(row < 0 ? '#455a64' : COLS[row], r); h.b.material[2].needsUpdate = true; }); };
  const pileP = (n) => V(PILE[0], Y + 0.001 + CT / 2 + n * CT * 1.1, -PILE[1]);
  const slotP = (row, j) => V(U0 + j * PITCH, Y + 0.0012 + CT / 2, -ROWV[row]);
  // the scissors (two blades) that cut a card along the middle
  const sc = new THREE.Group(); sc.visible = false; it.g.add(sc);
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0xb0bec5, metalness: 0.7, roughness: 0.3 }), ringMat = new THREE.MeshStandardMaterial({ color: 0xe53935, roughness: 0.5 });
  const blades = [1, -1].map((s) => { const b = new THREE.Group(); const m = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.0015, 0.05), bladeMat); m.position.z = -0.025; b.add(m);
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.008, 0.0022, 6, 16), ringMat); r.rotation.x = Math.PI / 2; r.position.set(s * 0.006, 0, 0.012); b.add(r); sc.add(b); return b; });
  // layouts: which slot each card goes to for "1 picture = 5" and "1 picture = 10"
  const lay5 = [], lay10 = [];
  { let n = 0; COUNTS.forEach((c, row) => { for (let j = 0; j < c / 5; j++) lay5.push({ n: n++, row, j, half: false }); }); }
  { let n = 0; COUNTS.forEach((c, row) => { const q = c / 10; for (let j = 0; j < Math.ceil(q); j++) lay10.push({ n: n++, row, j, half: q - j < 1 }); }); }
  it.lay5 = lay5; it.lay10 = lay10;
  it.words = () => ['Walk', 'Bus', 'Cycle', 'Car', 'children'];
  let key = 5;
  it.relabel = () => {
    const w = it.words(); names.forEach((l, i) => l.setText(w[i])); tab.forEach((l, i) => l.setText(`${w[i]}   ${COUNTS[i]}`));
    keyText.setText(`= ${key} ${w[4]}`);
  };
  it.setKey = (k) => { key = k; it.relabel(); };
  it.keyMark = (on = true) => { keyFrame.visible = on; };
  it.sum = (t) => { sum.visible = !!t; if (t) sum.setText(t); };
  // move card n from where it is to p (k: 0 → 1), with a small hop
  const from = new Map();
  it.fly = (n, p, k) => { const c = cards[n]; if (!from.has(n) || k === 0) from.set(n, c.g.position.clone()); const f = from.get(n), e = ease(clamp01(k)); c.g.position.lerpVectors(f, p, e); c.g.position.y += arc(k, 0.05); if (k >= 1) from.delete(n); };
  // lay the cards of one row (key 5) from the pile: k from 0 to 1 over all its cards
  it.layRow = (row, k) => {
    const list = lay5.filter((s) => s.row === row), m = list.length;
    list.forEach((s, i) => { const kk = clamp01(k * m - i); if (kk > 0 && cards[s.n].row !== row) recolor(cards[s.n], row); if (kk > 0) it.fly(s.n, slotP(row, s.j), kk); });
  };
  // change to the key "1 picture = 10": back to the pile, then the new layout, then cut the half cards
  it.relay10 = (k) => {
    const a = clamp01(k / 0.35), b = clamp01((k - 0.4) / 0.6);
    if (a > 0 && a <= 1 && k <= 0.4) lay5.forEach((s, i) => it.fly(s.n, pileP(NCARD - 1 - i), a));
    if (k > 0.35 && key !== 10) { it.setKey(10); from.clear(); lay5.forEach((s, i) => { cards[s.n].g.position.copy(pileP(NCARD - 1 - i)); recolor(cards[s.n], -1); }); }
    if (b > 0) lay10.forEach((s, i) => { const kk = clamp01(b * ((lay10.length - 1) * 0.7 + 1) - i * 0.7); if (kk > 0 && cards[s.n].row !== s.row) recolor(cards[s.n], s.row); if (kk > 0) it.fly(s.n, slotP(s.row, s.j), kk); });
  };
  // cut card n along its middle: the scissors close down the card, then the right half goes back to the pile
  it.cut = (n, k) => {
    const c = cards[n], p = c.g.position, a = clamp01(k / 0.6), b = clamp01((k - 0.6) / 0.4);
    sc.visible = k < 0.62; sc.position.set(p.x, p.y + 0.004 + arc(a, 0.01), p.z + CD * 0.7 - a * CD * 0.9); sc.rotation.y = 0;
    const open = 0.35 * Math.abs(Math.cos(a * Math.PI * 3)); blades[0].rotation.y = open; blades[1].rotation.y = -open;
    const r = c.halves[1].h;
    r.position.set(b * 0.03, arc(b, 0.03), 0); r.visible = b < 1;
  };
  it.cardAt = (n) => cards[n].g.position.clone();
  it.reset = () => {
    key = 5; it.relabel(); it.keyMark(false); it.sum(null); sc.visible = false; from.clear();
    cards.forEach((c, n) => { c.g.position.copy(pileP(n)); recolor(c, -1); c.halves[1].h.position.set(0, 0, 0); c.halves[1].h.visible = true; });
  };
  const W = (u, y, v) => it.g.localToWorld(V(u, Y + y, -v));
  // 'row0'…'row3': at the end of that row (key 5); 'end0'… : just after the last card of the row in the key-10 layout;
  // 'key'; 'pile'; 'table': above the survey card; 'card0'…: above card n
  it.at = (q) => {
    let m = /^row(\d)$/.exec(q); if (m) return W(U0 + (COUNTS[+m[1]] / 5 - 1) * PITCH + 0.03, 0.02, ROWV[+m[1]]);
    m = /^end(\d)$/.exec(q); if (m) return W(U0 + Math.ceil(COUNTS[+m[1]] / 10 - 1) * PITCH + 0.03, 0.02, ROWV[+m[1]]);
    m = /^card(\d+)$/.exec(q); if (m) { const p = cards[+m[1]].g.position; return it.g.localToWorld(V(p.x, p.y + 0.02, p.z)); }
    if (q === 'key') return W(-0.1, 0.02, 0.162);
    if (q === 'pile') return W(PILE[0], 0.03, PILE[1]);
    if (q === 'table') return W(0.214, 0.02, 0.1);
    return W(0, 0.05, 0.05);
  };
  it.camView = { p: V(0, 0.66, 0.6), t: V(0, 0.15, 0.1) };
  it.reset();
  it.noGrab = true; it.height = 0.02; it.radius = 0.3; it.grabY = 0.01; return it;
}

// ------------------------------------------------------------------ mode of grouped data with towers of blocks
// family sizes of 20 households: 1–3: 7, 3–5: 8, 5–7: 2, 7–9: 2, 9–11: 1 (a value equal to a class's upper limit goes to the next class)
const SIZES = [4, 2, 3, 6, 1, 4, 2, 8, 3, 2, 4, 10, 2, 5, 4, 1, 3, 7, 4, 2];
const S = 0.024, NL0 = -0.2, NLX = 0.04; // block size; number line: value x is at u = NL0 + (x − 1) × NLX
const xu = (x) => NL0 + (x - 1) * NLX;
const CLS = [1, 3, 5, 7, 9].map((l) => ({ l, u: xu(l + 1) }));
const TOWERV = 0.02, GRIDV = 0.135;
const clsOf = (x) => Math.min(4, Math.floor((x - 1) / 2));
const numTex = {};
function blockTex(n) {
  if (numTex[n]) return numTex[n];
  return (numTex[n] = canvasTex(128, 128, (x, W, H) => { x.fillStyle = '#fff8e1'; x.fillRect(0, 0, W, H); x.strokeStyle = '#8d6e63'; x.lineWidth = 6; x.strokeRect(3, 3, W - 6, H - 6); x.fillStyle = '#3e2723'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `700 84px ${FONT}`; x.fillText(String(n), W / 2, H / 2 + 4); }));
}
export function modeTowers(o = {}) {
  const it = new Item('mmodetowers', { ...o, name: o.name || { en: '20 numbered blocks and a number line with class intervals', hi: '20 नंबर वाले ब्लॉक और वर्ग अंतराल वाली संख्या रेखा', hg: '20 number wale blocks aur class intervals wali number line' } });
  const Y = 0.003;
  it.g.add(board(-0.285, -0.165, 0.285, 0.2, '#b98a5a'));
  // the number line strip with ticks 1 … 11, class intervals shaded in turn
  it.g.add(flat([[-0.24, -0.075], [0.24, -0.075], [0.24, -0.012], [-0.24, -0.012]], paper(0xfbf8ee), Y + 0.0003));
  const bands = CLS.map((c, i) => { const m = flat([[xu(c.l), -0.03], [xu(c.l + 2), -0.03], [xu(c.l + 2), -0.014], [xu(c.l), -0.014]], new THREE.MeshBasicMaterial({ color: i % 2 ? 0xd7ccc8 : 0xefebe9, side: THREE.DoubleSide }), Y + 0.0005); it.g.add(m); return m; });
  const tickMat = new THREE.MeshBasicMaterial({ color: 0x37474f, side: THREE.DoubleSide });
  it.g.add(flat([[xu(1), -0.0315], [xu(11), -0.0315], [xu(11), -0.0295], [xu(1), -0.0295]], tickMat, Y + 0.0007));
  for (let x = 1; x <= 11; x++) {
    const big = x % 2 === 1; it.g.add(flat([[xu(x) - 0.0008, big ? -0.04 : -0.036], [xu(x) + 0.0008, big ? -0.04 : -0.036], [xu(x) + 0.0008, -0.022], [xu(x) - 0.0008, -0.022]], tickMat, Y + 0.0007));
    if (big) { const l = fitLabel(String(x), 0.03, 0.02, '#263238', Y + 0.0009); l.position.set(xu(x), Y + 0.0009, 0.053); it.g.add(l); }
  }
  // frequencies, written in front of each class once counted
  const fLab = fitLabel('f', 0.03, 0.02, '#6a1b9a', Y + 0.0009); fLab.position.set(-0.262, Y + 0.0009, 0.066); fLab.visible = false; it.g.add(fLab);
  const freqs = CLS.map((c) => { const l = fitLabel('', 0.03, 0.02, '#6a1b9a', Y + 0.0009); l.position.set(c.u, Y + 0.0009, 0.066); l.visible = false; it.g.add(l); return l; });
  // a frame round the modal class and the tower above it
  const modal = frameRect(xu(3) + 0.002, -0.04, xu(5) - 0.002, TOWERV + S / 2 + 0.006, 0xe53935, Y + 0.0011, 0.0025); modal.visible = false; it.g.add(modal);
  // the mode: a red pin on the number line
  const pin = new THREE.Group(); pin.visible = false; it.g.add(pin);
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.0012, 0.0012, 0.05, 8), new THREE.MeshStandardMaterial({ color: 0x546e7a })); stick.position.y = 0.025; pin.add(stick);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 16, 12), new THREE.MeshStandardMaterial({ color: 0xe53935, roughness: 0.4 })); head.position.y = 0.05; pin.add(head);
  const MODE = 3 + ((8 - 7) / (16 - 7 - 2)) * 2;
  it.mode = MODE;
  // the 20 blocks: on a 5 × 4 grid at the back, numbers on top and in front
  const geo = new THREE.BoxGeometry(S, S, S), edges = new THREE.EdgesGeometry(geo), side = new THREE.MeshStandardMaterial({ color: 0xffe0b2, roughness: 0.6 });
  const towerCols = [0xa5d6a7, 0xef9a9a, 0x90caf9, 0xfff59d, 0xce93d8];
  const blocks = SIZES.map((n, i) => {
    const top = new THREE.MeshStandardMaterial({ map: blockTex(n), roughness: 0.6 }), front = new THREE.MeshStandardMaterial({ map: blockTex(n), roughness: 0.6 });
    const sideM = side.clone();
    const m = new THREE.Mesh(geo, [sideM, sideM, top, sideM, front, sideM]); m.add(new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: 0x4e342e, transparent: true, opacity: 0.45 }))); it.g.add(m);
    const home = V(-0.225 + (i % 10) * 0.05, Y + S / 2, -(GRIDV + 0.035 - Math.floor(i / 10) * 0.06));
    return { m, n, home, sideM, c: clsOf(n) };
  });
  // where block i lands: on top of the tower of its class
  const height = [0, 0, 0, 0, 0], slot = [];
  blocks.forEach((b, i) => { slot[i] = height[b.c]++; });
  it.freq = height.slice();
  const towerP = (i) => V(CLS[blocks[i].c].u, Y + S / 2 + slot[i] * S, -TOWERV);
  // sort all blocks (k: 0 → 1), one after another, in their grid order
  it.sort = (k) => blocks.forEach((b, i) => { const kk = clamp01(k * (19 * 0.55 + 1) - i * 0.55); const e = ease(kk); b.m.position.lerpVectors(b.home, towerP(i), e); b.m.position.y += arc(kk, 0.06); if (kk >= 1) b.sideM.color.setHex(towerCols[b.c]); });
  it.showFreq = (on = true) => { fLab.visible = on; freqs.forEach((l, i) => { l.setText(String(height[i])); l.visible = on; }); };
  it.markModal = (on = true) => { modal.visible = on; bands[1].material.color.setHex(on ? 0xffcdd2 : 0xd7ccc8); };
  it.pin = (k) => { pin.visible = k > 0; const e = ease(clamp01(k)); pin.position.set(xu(4) + (xu(MODE) - xu(4)) * e, Y + 0.0008 + arc(k, 0.03), 0.022); };
  it.reset = () => { blocks.forEach((b) => { b.m.position.copy(b.home); b.sideM.color.setHex(0xffe0b2); }); it.showFreq(false); it.markModal(false); pin.visible = false; };
  const W = (u, y, v) => it.g.localToWorld(V(u, Y + y, -v));
  // 'grid': above the blocks at the back; 'tower0'…'tower4': above the top of that tower; 'f0'…: beside that frequency;
  // 'line': above the number line; 'mode': above the pin
  it.at = (q) => {
    let m = /^tower(\d)$/.exec(q); if (m) return W(CLS[+m[1]].u, height[+m[1]] * S + 0.015, TOWERV);
    m = /^f(\d)$/.exec(q); if (m) return W(CLS[+m[1]].u, 0.01, -0.066);
    if (q === 'grid') return W(0.0, 0.05, GRIDV);
    if (q === 'line') return W(0.06, 0.015, -0.03);
    if (q === 'mode') return W(xu(MODE), 0.06, -0.022);
    return W(0, 0.1, 0.05);
  };
  it.camView = { p: V(0, 0.6, 0.62), t: V(0, 0.16, 0.08) };
  it.reset();
  it.noGrab = true; it.height = 0.2; it.radius = 0.3; it.grabY = 0.01; return it;
}
