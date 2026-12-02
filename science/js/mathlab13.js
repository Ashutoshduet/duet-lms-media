// Maths lab, batch 13: square tiles arranged into rectangles with 1, 2, 3 … equal rows (Class 6, Prime Time: 12 tiles
// make three different rectangles, so 12 is composite; 7 tiles make only a single row, so 7 is prime), and five
// towers of unit cubes put in order and levelled (Class 7, Connecting the Dots: the middle tower is the median, the
// level height is the mean; one very tall tower moves the mean but not the median).
// Flat pieces are drawn in (u, v) on the table: u to the right, v away from the student (world x = u, z = -v).
import * as THREE from 'three';
import { Item } from './apparatus.js';
import { paper, flat, ease, lerp, clamp01, board, topLabel } from './mathlab2.js';

const at3 = (it, Y) => (u, v, up = 0.02) => it.g.localToWorld(new THREE.Vector3(u, Y + up, -v));
const letter = (t, s = 0.03, color = '#1d2630') => { const m = topLabel(t, s, s, color, 0); m.renderOrder = 4; return m; };
const arc = (k, h) => Math.sin(Math.PI * clamp01(k)) * h;

// ------------------------------------------------------------------ 12 blue tiles and 7 orange tiles, laid in equal rows
export function primeTiles(o = {}) {
  const it = new Item('mprimetiles', { ...o, name: o.name || { en: 'Square tiles', hi: 'वर्गाकार टाइलें', hg: 'Square tiles' } });
  const s = 0.022, Y = 0.003, T = 0.005;
  it.g.add(board(-0.2, -0.1, 0.2, 0.11, '#b98a5a'));
  const geo = new THREE.BoxGeometry(s * 0.92, T, s * 0.92), edges = new THREE.EdgesGeometry(geo);
  const RED = 0xd8352a;
  const makeSet = (n, color) => Array.from({ length: n }, () => {
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.5 }));
    m.add(new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: 0x1b1b1b, transparent: true, opacity: 0.45 })));
    m.userData.base = color; m.visible = false; it.g.add(m); return m;
  });
  const sets = { a: makeSet(12, 0x3f8fd8), b: makeSet(7, 0xf0a33a) };
  // where tile t of n goes in r equal rows (any tiles left over make a short extra column, in red), centred at (cu, cv)
  const place = (n, cfg, t) => {
    if (!cfg) return null;
    const r = cfg.r, c = Math.floor(n / r), left = n - r * c, cw = c + (left ? 1 : 0);
    const row = t < r * c ? Math.floor(t / c) : t - r * c, col = t < r * c ? t % c : c;
    return { u: cfg.cu + (col - (cw - 1) / 2) * s, v: cfg.cv + ((r - 1) / 2 - row) * s, red: t >= r * c };
  };
  const state = { a: null, b: null };
  const show = (key, cfg) => { const L = sets[key]; L.forEach((m, t) => { const p = place(L.length, cfg, t); m.visible = !!p; if (!p) return; m.position.set(p.u, Y + T / 2, -p.v); m.material.color.setHex(p.red ? RED : m.userData.base); }); state[key] = cfg; };
  // move set key from its arrangement to cfg; a new set drops in from above
  it.arrange = (key, cfg, k) => {
    const L = sets[key], n = L.length, from = state[key];
    L.forEach((m, t) => {
      const p1 = place(n, cfg, t), p0 = place(n, from, t) || (p1 && { u: p1.u, v: p1.v, red: false, drop: true });
      const e = ease(clamp01(k * 1.6 - (t / n) * 0.6)); m.visible = !!p1 && (!p0.drop || e > 0);
      if (!p1) return;
      m.position.set(lerp(p0.u, p1.u, e), Y + T / 2 + (p0.drop ? (1 - e) * 0.06 : arc(e, 0.03)), -lerp(p0.v, p1.v, e));
      m.material.color.setHex(e > 0.5 && p1.red ? RED : m.userData.base);
    });
    if (k >= 1) show(key, cfg);
  };
  it.reset = () => { show('a', null); show('b', null); };
  const W = at3(it, Y);
  it.at = (q) => {
    if (q === 'a' || q === 'b') { const c = state[q] || { cu: 0, cv: 0, r: 1 }; return W(c.cu, c.cv + (c.r * s) / 2 + 0.012, 0.012); }
    if (q === 'right') return W(0.12, 0.0, 0.02);
    return W(0, 0);
  };
  it.reset();
  it.noGrab = true; it.height = 0.01; it.radius = 0.22; it.grabY = 0.005; return it;
}

// ------------------------------------------------------------------ five towers of unit cubes, one for each friend: put in order, levelled
// friends A–E read 2, 8, 4, 6, 5 books; later B reads 5 more (13)
export function meanTowers(o = {}) {
  const it = new Item('mmeantowers', { ...o, name: o.name || { en: 'Unit cubes for five towers', hi: 'पाँच मीनारों के लिए इकाई घन', hg: 'Paanch towers ke liye unit cubes' } });
  const s = 0.017, Y = 0.003, GAP = 0.048;
  it.g.add(board(-0.16, -0.08, 0.16, 0.06, '#b98a5a'));
  const H = [2, 8, 4, 6, 5], EXTRA = 5, names = ['A', 'B', 'C', 'D', 'E'];
  const COL = [0xe0533a, 0x3f8fd8, 0x3bb36a, 0xf0a33a, 0x9a5fd0];
  const slotU = (k) => (k - 2) * GAP;
  // the middle place, shaded when the towers are in order
  const midPad = flat([[-0.021, -0.062], [0.021, -0.062], [0.021, 0.014], [-0.021, 0.014]], paper(0xffd75e, { transparent: true, opacity: 0.85, depthWrite: false }), Y + 0.0006);
  midPad.visible = false; midPad.renderOrder = 2; it.g.add(midPad);
  const geo = new THREE.BoxGeometry(s * 0.94, s * 0.94, s * 0.94), edges = new THREE.EdgesGeometry(geo);
  const cubes = []; // { m, f, j }: friend f's j-th cube
  H.forEach((h, f) => { for (let j = 0; j < h + (f === 1 ? EXTRA : 0); j++) {
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: COL[f], roughness: 0.55 }));
    m.add(new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: 0x1b1b1b, transparent: true, opacity: 0.4 })));
    m.visible = false; it.g.add(m); cubes.push({ m, f, j });
  } });
  const labels = names.map((t) => { const l = letter(t, 0.038); l.position.y = Y + 0.001; it.g.add(l); return l; });
  // the level line, shown once the towers are level
  const line = new THREE.Mesh(new THREE.BoxGeometry(4 * GAP + 0.04, 0.0015, 0.0015), new THREE.MeshBasicMaterial({ color: 0xc0392b }));
  line.visible = false; it.g.add(line);
  // the places (slot, level) of every cube in each stage; null = not there
  const ORDER = [0, 4, 1, 3, 2]; // slot of each friend once in order: A 2, C 4, E 5, D 6, B 8
  const S = {
    start: (c) => (c.f === 1 && c.j >= 8 ? null : [c.f, c.j]),
    sorted: (c) => (c.f === 1 && c.j >= 8 ? null : [ORDER[c.f], c.j]),
    // three of B's top cubes go onto A, D's top cube onto C: all five are 5 high
    level: (c) => { if (c.f === 1 && c.j >= 8) return null;
      if (c.f === 1 && c.j >= 5) return [0, 2 + (c.j - 5)]; if (c.f === 3 && c.j === 5) return [1, 4]; return [ORDER[c.f], c.j]; },
    tall: (c) => [ORDER[c.f], c.j],
    // 30 cubes: B's cubes from 6 up go to A (4), C (2), E (1): all five are 6 high
    level2: (c) => { if (c.f === 1 && c.j >= 6) { const q = c.j - 6; return q < 4 ? [0, 2 + q] : q < 6 ? [1, 4 + (q - 4)] : [2, 5]; } return [ORDER[c.f], c.j]; },
  };
  let stage = 'start', labelSlot = [0, 1, 2, 3, 4];
  const P = (sl) => new THREE.Vector3(slotU(sl[0]), Y + s * (sl[1] + 0.5), 0);
  const put = (st) => { cubes.forEach((c) => { const sl = S[st](c); c.m.visible = !!sl; if (sl) c.m.position.copy(P(sl)); }); };
  const putLabels = (sl) => labels.forEach((l, f) => { l.position.x = slotU(sl[f]); l.position.z = 0.04; });
  const LEVEL = { level: 5, level2: 6 };
  const showLine = (st) => { line.visible = !!LEVEL[st]; if (LEVEL[st]) line.position.set(0, Y + s * LEVEL[st] + 0.001, s / 2 + 0.002); };
  // build: the towers rise cube by cube
  it.build = (k) => { stage = 'start'; labelSlot = [0, 1, 2, 3, 4]; putLabels(labelSlot); showLine(null); midPad.visible = false;
    const list = cubes.filter((c) => S.start(c)), n = list.length;
    cubes.forEach((c) => { c.m.visible = false; });
    list.sort((a, b) => a.j - b.j || a.f - b.f).forEach((c, q) => { const e = ease(clamp01(k * n - q * 0.9)); c.m.visible = e > 0; c.m.position.copy(P(S.start(c))); c.m.position.y += (1 - e) * 0.05; }); };
  // move from the current stage to stage `to`: cubes that change place move one after another (or all at once)
  it.go = (to, k, together = false) => {
    const from = stage, movers = cubes.filter((c) => { const a = S[from](c), b = S[to](c); return a && b && (a[0] !== b[0] || a[1] !== b[1]); });
    const grow = cubes.filter((c) => !S[from](c) && S[to](c)), gone = cubes.filter((c) => S[from](c) && !S[to](c));
    const n = movers.length + grow.length;
    cubes.forEach((c) => { const a = S[from](c); c.m.visible = !!a; if (a) c.m.position.copy(P(a)); });
    // together: whole towers slide on the table: out of the row (towers going right to the back, going left to the front), across, back in
    const k1 = clamp01(k / 0.25), k2 = ease(clamp01((k - 0.25) / 0.5)), k3 = clamp01((k - 0.75) / 0.25), lane = ease(k1) * (1 - ease(k3));
    movers.forEach((c, q) => { const a = P(S[from](c)), b = P(S[to](c));
      if (together) { c.m.position.lerpVectors(a, b, k2); c.m.position.z += (b.x > a.x ? -0.04 : 0.04) * lane; return; }
      const e = ease(clamp01(k * n - q)); c.m.position.lerpVectors(a, b, e); c.m.position.y += arc(e, 0.06); });
    grow.sort((a, b) => a.j - b.j).forEach((c, q) => { const e = ease(clamp01(k * n - movers.length - q)); c.m.visible = e > 0; c.m.position.copy(P(S[to](c))); c.m.position.y += (1 - e) * 0.05; });
    gone.forEach((c) => { c.m.visible = k < 0.5; });
    if (to === 'sorted' && from === 'start') { labels.forEach((l, f) => { l.position.x = lerp(slotU(f), slotU(ORDER[f]), k2); }); midPad.visible = k >= 1; }
    showLine(k >= 1 ? to : null);
    if (k >= 1) { stage = to; put(to); if (to !== 'start') { labelSlot = ORDER; putLabels(labelSlot); } }
  };
  it.reset = () => { stage = 'start'; cubes.forEach((c) => { c.m.visible = false; }); labelSlot = [0, 1, 2, 3, 4]; putLabels(labelSlot); showLine(null); midPad.visible = false; };
  const W = at3(it, Y);
  it.at = (q) => {
    const m = /^s(\d)$/.exec(q); if (m) { const sl = +m[1]; const h = cubes.filter((c) => { const p = S[stage](c); return p && p[0] === sl; }).length; return W(slotU(sl), 0, h * s + 0.008); }
    if (q === 'line') return W(slotU(4) + 0.035, 0, (LEVEL[stage] || 5) * s);
    if (q === 'front') return W(0, -0.06, 0.01);
    if (q === 'top') return W(0, 0, 0.2);
    return W(0, 0);
  };
  it.reset();
  it.noGrab = true; it.height = 0.27; it.radius = 0.2; it.grabY = 0.01; return it;
}
