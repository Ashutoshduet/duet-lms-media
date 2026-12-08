// Maths lab, batch 16: an open box 36 cm × 18 cm × 12 cm packed with equal cubes of side 4 cm, 6 cm and 9 cm, where
// only a cube whose side divides all three lengths fills it exactly (Class 7, Finding Common Ground: HCF); and four
// shapes made of six squares of card that fold up along their creases, two into a closed cube and two that overlap and
// leave a side open (Class 8, Exploring Some Geometric Themes: nets of a cube).
// Flat pieces are drawn in (u, v) on the table: u to the right, v away from the student (world x = u, z = -v).
import * as THREE from 'three';
import { Item } from './apparatus.js';
import { paper, ink, outline, ease, clamp01, board, topLabel } from './mathlab2.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ------------------------------------------------------------------ a box 36 cm × 18 cm × 12 cm packed with equal cubes
export function boxCubes(o = {}) {
  const it = new Item('mboxcubes', { ...o, name: o.name || { en: 'An open box (36 cm × 18 cm × 12 cm) and wooden cubes of side 4 cm, 6 cm and 9 cm', hi: 'एक खुला डिब्बा (36 cm × 18 cm × 12 cm) और 4 cm, 6 cm और 9 cm भुजा वाले लकड़ी के घन', hg: 'Ek khula dabba (36 cm × 18 cm × 12 cm) aur 4 cm, 6 cm aur 9 cm side wale lakdi ke cubes' } });
  const Y = 0.003, S = 0.0042; // 1 cm on the model
  const L = 36 * S, W = 18 * S, H = 12 * S, T = 0.0016;
  it.g.add(board(-0.17, -0.1, 0.17, 0.1, '#b98a5a'));
  const X0 = -L / 2, V0 = -W / 2; // the inside of the box: x from X0, v from V0 (front) to -V0 (back), y from Y
  const pos = (cx, cv, cy) => V(X0 + cx * S, Y + cy * S, -(V0 + cv * S)); // a point inside the box, in cm from its front-left-bottom corner
  // the box: a floor and four card walls (the two the student looks through are more see-through)
  const card = (op) => new THREE.MeshStandardMaterial({ color: 0xc9a46a, roughness: 0.85, transparent: op < 1, opacity: op, depthWrite: op >= 1, side: THREE.DoubleSide });
  const panel = (w, h, d, x, y, z, op) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), card(op)); m.position.set(x, y, z); it.g.add(m); return m; };
  panel(L + 2 * T, T, W + 2 * T, 0, Y - T / 2, 0, 1);
  panel(L + 2 * T, H, T, 0, Y + H / 2, -(W / 2 + T / 2), 0.85); // back
  panel(T, H, W, -(L / 2 + T / 2), Y + H / 2, 0, 0.6); // left
  panel(T, H, W, L / 2 + T / 2, Y + H / 2, 0, 0.35); // right
  panel(L + 2 * T, H, T, 0, Y + H / 2, W / 2 + T / 2, 0.22); // front
  const rim = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(L + 2 * T, H, W + 2 * T)), new THREE.LineBasicMaterial({ color: 0x6b4a2f }));
  rim.position.set(0, Y + H / 2, 0); it.g.add(rim);
  // cubes
  const cubeMesh = (a, col) => { const g = new THREE.BoxGeometry(a * S * 0.97, a * S * 0.97, a * S * 0.97); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: col, roughness: 0.55 }));
    m.add(new THREE.LineSegments(new THREE.EdgesGeometry(g), new THREE.LineBasicMaterial({ color: 0x1b1b1b, transparent: true, opacity: 0.4 }))); m.visible = false; it.g.add(m); return m; };
  const set = (a, cells, col) => cells.map(([i, j, l]) => ({ m: cubeMesh(a, col), p: pos((i + 0.5) * a, (j + 0.5) * a, (l + 0.5) * a) }));
  // 4 cm: a row along the back (9), a row forward along the width at the right end (4, then 2 cm are left over at the
  // front, where the student can see the gap) and a pile up the height in the back left corner (3); centres in cm
  const at4 = [...[...Array(9)].map((_, i) => [2 + 4 * i, 16, 2]), [34, 12, 2], [34, 8, 2], [34, 4, 2], [2, 16, 6], [2, 16, 10]];
  const four = at4.map(([x, v, y]) => ({ m: cubeMesh(4, 0xf0a63a), p: pos(x, v, y) }));
  // 6 cm: the whole box, 6 × 3 × 2 = 36 cubes, bottom layer first
  const six = []; for (let l = 0; l < 2; l++) for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) six.push([i, j, l]);
  const sixC = set(6, six, 0x3fa7d6);
  // 9 cm: two cubes side by side at the front; 3 cm are left above them
  const nine = set(9, [[0, 0, 0], [1, 0, 0]], 0x5cb85c);
  // red blocks that show the space left over
  const gapMat = new THREE.MeshBasicMaterial({ color: 0xe0483e, transparent: true, opacity: 0.6, depthWrite: false });
  const gapBox = (w, d, hh, at) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w * S, hh * S, d * S), gapMat); m.position.copy(at); m.visible = false; it.g.add(m); return m; };
  const gap4 = gapBox(4, 2, 4, pos(34, 1, 2)), gap9 = gapBox(18, 9, 3, pos(9, 4.5, 10.5));
  // cubes drop in one after another (k: 0 → 1), or lift out (k: 1 → 0)
  const drop = (list, k) => { const n = list.length; list.forEach((c, i) => { const e = ease(clamp01(k * (n * 0.35 + 1) - i * 0.35)); c.m.visible = e > 0.001; c.m.position.copy(c.p); c.m.position.y += (1 - e) * 0.06; }); };
  it.four = (k) => { drop(four, k); gap4.visible = k >= 1; };
  it.six = (k) => drop(sixC, k);
  it.nine = (k) => { drop(nine, k); gap9.visible = k >= 1; };
  it.reset = () => { drop(four, 0); drop(sixC, 0); drop(nine, 0); gap4.visible = gap9.visible = false; };
  it.at = (q) => {
    const P = { len: [18, -3.5, 0], wid: [39, 9, 0], hgt: [-1, 17, 12], gap4: [34, 0, 4], gap9: [9, 4.5, 13], top: [18, 9, 17], six: [27, 9, 13] }[q] || [18, 9, 12];
    return it.g.localToWorld(pos(...P));
  };
  it.camView = { p: V(-0.02, 0.25, 0.27), t: V(-0.02, 0.0, 0.015) };
  it.reset();
  it.noGrab = true; it.height = H; it.radius = 0.18; it.grabY = 0.01; return it;
}

// ------------------------------------------------------------------ four shapes of six squares that fold along their creases
// cells are [column, row]: column to the right, row away from the student; the root square stays on the table
const NETS = {
  A: { cells: [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2], [1, 3]], root: [1, 1], c: [-0.085, 0.042], col: 0x6fb8e6 },
  B: { cells: [[0, 0], [1, 0], [1, 1], [2, 1], [2, 2], [3, 2]], root: [1, 1], c: [0.085, 0.042], col: 0x7ccf8a },
  C: { cells: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [1, 1]], root: [2, 0], c: [-0.085, -0.064], col: 0xf2b05e },
  D: { cells: [[0, 0], [1, 0], [2, 0], [3, 0], [0, 1], [2, 1]], root: [1, 0], c: [0.085, -0.064], col: 0xb79be6 },
};
export function cubeNets(o = {}) {
  const it = new Item('mcubenets', { ...o, name: o.name || { en: 'Six-square shapes cut from card, with creases', hi: 'कार्ड से कटी छह वर्गों वाली आकृतियाँ, मोड़ के निशानों के साथ', hg: 'Card se kati chhah squares wali shapes, crease ke nishaanon ke saath' } });
  const Y = 0.003, A = 0.025, h = A / 2;
  it.g.add(board(-0.175, -0.11, 0.175, 0.11, '#b98a5a'));
  const nets = {};
  const RED = 0xe0483e, PAIR = [0xf26b5b, 0xf4d03f, 0x4fc3c9];
  for (const [name, d] of Object.entries(NETS)) {
    const cs = d.cells, cu = (Math.min(...cs.map((c) => c[0])) + Math.max(...cs.map((c) => c[0]))) / 2, cv = (Math.min(...cs.map((c) => c[1])) + Math.max(...cs.map((c) => c[1]))) / 2;
    const net = new THREE.Group(); net.position.set(d.c[0] + (d.root[0] - cu) * A, Y, -(d.c[1] + (d.root[1] - cv) * A)); it.g.add(net);
    const key = (c) => c[0] + ',' + c[1], has = new Set(cs.map(key));
    const faces = [], pivots = [];
    const mkFace = (parent, depth) => {
      const f = new THREE.Group(); parent.add(f);
      const mat = paper(d.col); const s = A * 0.985;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), mat); m.rotation.x = -Math.PI / 2; m.position.y = 0.0005 + 0.0005 * depth; f.add(m);
      const e = outline([[-s / 2, -s / 2], [s / 2, -s / 2], [s / 2, s / 2], [-s / 2, s / 2]], ink(0x2c3e50), 0.0008 + 0.0005 * depth); f.add(e);
      faces.push({ f, mat, base: d.col, m, e, y0: m.position.y }); return f;
    };
    // breadth-first from the root: each square hangs on a hinge along the edge it shares with its parent
    const seen = new Set([key(d.root)]), queue = [[d.root, mkFace(net, 0)]];
    while (queue.length) {
      const [c, f] = queue.shift();
      for (const [du, dv] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const n = [c[0] + du, c[1] + dv]; if (!has.has(key(n)) || seen.has(key(n))) continue; seen.add(key(n));
        const dx = du, dz = -dv, pv = new THREE.Group(); pv.position.set(dx * h, 0, dz * h); f.add(pv); pivots.push({ pv, dx, dz });
        const child = mkFace(pv, faces.length); child.position.set(dx * h, 0, dz * h); queue.push([n, child]);
      }
    }
    const fold = (k) => { const th = (Math.PI / 2) * ease(clamp01(k)); for (const p of pivots) { if (p.dx) p.pv.rotation.z = p.dx * th; else p.pv.rotation.x = -p.dz * th; } };
    // where each square ends up when folded: find squares on top of each other and the side left open
    fold(1); net.updateMatrixWorld(true);
    const inv = net.matrixWorld.clone().invert(), cube = V(0, h, 0);
    const ends = faces.map((x) => x.f.getWorldPosition(V(0, 0, 0)).applyMatrix4(inv).sub(cube));
    const rk = (p) => [p.x, p.y, p.z].map((a) => Math.round(a / h)).join(',');
    const count = {}; ends.forEach((p) => { count[rk(p)] = (count[rk(p)] || 0) + 1; });
    const clash = ends.map((p) => count[rk(p)] > 1);
    const first = new Set(), outer = ends.map((p, i) => clash[i] && (first.has(rk(p)) || !first.add(rk(p)))); // the second square on a face is drawn a little outside the first
    const sides = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map(([x, y, z]) => V(x * h, y * h, z * h));
    const open = sides.filter((s) => !count[rk(s)]);
    const pair = ends.map((p) => (Math.abs(p.x) > h / 2 ? 0 : Math.abs(p.y) > h / 2 ? 1 : 2));
    fold(0);
    // a red frame where a side is left open
    const holes = open.map((s) => {
      const g = new THREE.Group(); g.position.copy(s).add(cube); net.add(g);
      const q = A * 0.96, sq = [[-q / 2, -q / 2], [q / 2, -q / 2], [q / 2, q / 2], [-q / 2, q / 2]];
      const fr = outline(sq, new THREE.LineBasicMaterial({ color: RED }), 0, true); g.add(fr);
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(q, q), new THREE.MeshBasicMaterial({ color: RED, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false })); pl.rotation.x = -Math.PI / 2; g.add(pl);
      if (Math.abs(s.x) > 0.0001) g.rotation.z = Math.PI / 2; else if (Math.abs(s.z) > 0.0001) g.rotation.x = Math.PI / 2;
      g.visible = false; return g;
    });
    const lab = topLabel(name, 0.034, 0.034, '#1d2630', 0.0008);
    const minU = Math.min(...cs.map((c) => c[0])), lu = d.c[0] + (minU - cu) * A - A * 0.95;
    lab.position.set(lu, Y, -d.c[1]); it.g.add(lab);
    nets[name] = { net, faces, fold, clash, outer, open, holes, pair, ok: !clash.some(Boolean) && !open.length, centre: () => net.localToWorld(cube.clone()), hole: () => (holes[0] ? holes[0].getWorldPosition(V(0, 0, 0)) : null) };
  }
  // fold a shape up (k: 0 → 1) or open it out again (k: 1 → 0)
  it.fold = (name, k) => { const n = nets[name]; n.fold(k); if (k < 0.97) it.check(name, false); };
  // after folding: colour the squares that lie on top of each other red and show the open side
  it.check = (name, on) => { const n = nets[name]; n.faces.forEach((x, i) => { x.mat.color.setHex(on && n.clash[i] ? RED : x.base); const d = on && n.outer[i] ? -0.004 : 0; x.m.position.y = x.y0 + d; x.e.position.y = d; }); n.holes.forEach((g) => { g.visible = on; }); };
  // turn a folded shape once round, so that every side of it can be seen (k: 0 → 1)
  it.spin = (name, k) => { nets[name].net.rotation.y = 2 * Math.PI * ease(clamp01(k)); };
  // colour the squares of a shape by opposite pairs: squares that end up opposite each other get the same colour
  it.pairs = (name, on) => { const n = nets[name]; n.faces.forEach((x, i) => { x.mat.color.setHex(on ? PAIR[n.pair[i]] : x.base); }); };
  it.ok = (name) => nets[name].ok;
  it.reset = () => { for (const name of Object.keys(nets)) { nets[name].fold(0); it.check(name, false); it.spin(name, 0); } };
  it.at = (q) => {
    const m = /^([A-D])(hole|top|clash)?$/.exec(q);
    if (m) { const n = nets[m[1]]; if (m[2] === 'hole' && n.hole()) return n.hole(); const ci = n.outer.indexOf(true); if (m[2] === 'clash' && ci >= 0) return n.faces[ci].m.getWorldPosition(V(0, 0, 0)); const c = n.centre(); if (m[2] === 'top') c.y += A * 0.9; return c; }
    return it.g.localToWorld(V(0, Y + 0.04, 0));
  };
  it.reset();
  it.noGrab = true; it.height = 0.03; it.radius = 0.2; it.grabY = 0.01; return it;
}
