// DUET Ocean Lab 360 · sea birds above the waves (used by surface.js). Each bird is drawn here from simple shapes: a body,
// a head and bill, a tail, and two wings hinged at the shoulders so they can flap, glide, bank and fold. Each kind lives
// the way it really does:
//   albatross: glides low over the swell in long swoops, almost never flapping (dynamic soaring)
//   frigatebird: circles high on still wings, its long forked tail opening and closing
//   booby and gannet: circle, fold their wings and plunge-dive into the sea, then bob up and fly off again
//   Arctic tern: flies on light wing-beats, hovers, and dips to the surface for small fish
//   gull: follows the boat round and round
//   puffin: rests on the sea in groups, dives, and whirrs past low with fast wing-beats
//   flamingo and pelican: fly past in long lines and V shapes (flamingos with necks and legs stretched out)
// Shapes, textures and materials are made once per kind and kept, so going from ocean to ocean does not pile them up.
import * as THREE from 'three';
import { uwMat } from './water.js';
import { canvasTex, loftBody, rng, TAU } from './proc.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const keep = (o) => { o.userData.keep = true; return o; };
// L: bill tip to tail (m); S: half the wingspan; c: wing width at the body; th: body thickness; bill: [length, colour]
// wing: shape of the wing; cols: body [back, belly, head, headTo (how far back the head colour goes, 0..1)], wing [base,
// tip, tipFrom (0..1 along the wing), trailing edge], tail colour; extra parts in build()
const SP = {
  albatross: { L: 1.15, S: 1.55, c: 0.2, th: 0.1, bill: [0.16, '#f0b4a0'], wing: 'long', cols: { back: '#f4f4f0', belly: '#f8f8f4', head: '#f8f8f4', headTo: 0.8, w: '#f2f2ee', tip: '#262626', tipFrom: 0.62, edge: '#3a3a3a', tail: '#f0f0ec' } },
  frigatebird: { L: 1.0, S: 1.12, c: 0.24, th: 0.08, bill: [0.13, '#8a8e96'], wing: 'angled', cols: { back: '#16181c', belly: '#1c1e22', head: '#16181c', headTo: 0.8, w: '#1a1c20', tip: '#101214', tipFrom: 0.7, edge: '#101214', tail: '#14161a' } },
  booby: { L: 0.8, S: 0.8, c: 0.2, th: 0.1, bill: [0.11, '#e8c84a'], wing: 'pointed', cols: { back: '#f6f6f2', belly: '#f8f8f4', head: '#f6f6f2', headTo: 0.8, mask: '#1a1a1a', w: '#f4f4f0', tip: '#1c1c1c', tipFrom: 0.62, edge: '#1c1c1c', tail: '#1c1c1c' } },
  gannet: { L: 0.95, S: 0.9, c: 0.21, th: 0.1, bill: [0.12, '#a8b4bc'], wing: 'pointed', cols: { back: '#f6f6f2', belly: '#f8f8f4', head: '#f0dc9a', headTo: 0.84, w: '#f6f6f2', tip: '#1c1c1c', tipFrom: 0.74, edge: '#f0f0ec', tail: '#f4f4f0' } },
  arctictern: { L: 0.35, S: 0.4, c: 0.08, th: 0.075, bill: [0.045, '#d8282a'], wing: 'pointed', tail: 'fork', cols: { back: '#d8dce2', belly: '#eef0f2', head: '#141414', headTo: 0.84, w: '#d6dae0', tip: '#9aa0a8', tipFrom: 0.8, edge: '#c8ccd2', tail: '#f2f2f2' } },
  gull: { L: 0.42, S: 0.52, c: 0.11, th: 0.08, bill: [0.05, '#b8302a'], wing: 'medium', cols: { back: '#c8ced6', belly: '#f6f6f4', head: '#6a4a32', headTo: 0.84, w: '#c6ccd4', tip: '#1a1a1a', tipFrom: 0.78, edge: '#f2f2f2', tail: '#f6f6f4', mirror: true } },
  puffin: { L: 0.3, S: 0.28, c: 0.07, th: 0.12, bill: [0.045, '#ec6a2a'], wing: 'short', cols: { back: '#141416', belly: '#f6f6f4', head: '#141416', headTo: 0.82, face: '#f0f0ee', w: '#18181a', tip: '#101012', tipFrom: 0.8, edge: '#101012', tail: '#141416' } },
  flamingo: { L: 0.55, S: 0.78, c: 0.18, th: 0.11, bill: [0.1, '#f2b6b0'], wing: 'medium', neck: 0.55, legs: 0.75, cols: { back: '#f2c2c0', belly: '#f6d2cc', head: '#f2c2c0', headTo: 0.9, w: '#f08a8e', tip: '#1a1a1a', tipFrom: 0.55, edge: '#1a1a1a', tail: '#f2c2c0' } },
  pelican: { L: 1.5, S: 1.45, c: 0.36, th: 0.12, bill: [0.38, '#f2c25a'], wing: 'broad', pouch: true, cols: { back: '#f6eeea', belly: '#faf4f0', head: '#f6eeea', headTo: 0.84, w: '#f4ece8', tip: '#1c1c1c', tipFrom: 0.5, edge: '#2a2a2a', tail: '#f4ece8' } },
};
// the oceans each bird is shown in above the waves (the first is where "Meet it" takes you)
export const SEA_FOR = { albatross: 'southern', arctictern: 'arctic', puffin: 'arctic', booby: 'indian', frigatebird: 'indian', gull: 'indian', flamingo: 'indian', pelican: 'indian', gannet: 'atlantic' };

// ---------------------------------------------------------------------------- shapes
// a wing seen from above in (span, chord): span 0 at the shoulder → 1 at the tip; chord +front / −back, in units of c
const WING = {
  long: [[0, 0.4], [0.35, 0.42], [0.75, 0.3], [1, -0.05], [0.92, -0.32], [0.6, -0.5], [0.25, -0.58], [0, -0.6]],
  angled: [[0, 0.4], [0.38, 0.55], [0.55, 0.3], [1, -0.55], [0.9, -0.62], [0.55, -0.3], [0.35, -0.5], [0, -0.6]],
  pointed: [[0, 0.4], [0.4, 0.45], [0.7, 0.25], [1, -0.25], [0.88, -0.38], [0.55, -0.45], [0.25, -0.55], [0, -0.6]],
  medium: [[0, 0.4], [0.4, 0.45], [0.75, 0.3], [1, -0.1], [0.9, -0.35], [0.6, -0.48], [0.25, -0.56], [0, -0.6]],
  short: [[0, 0.4], [0.45, 0.42], [0.85, 0.25], [1, -0.1], [0.85, -0.4], [0.45, -0.52], [0, -0.6]],
  broad: [[0, 0.4], [0.45, 0.45], [0.85, 0.38], [0.95, 0.3], [1, 0.1], [0.98, -0.2], [0.94, -0.42], [0.6, -0.55], [0.25, -0.6], [0, -0.62]],
};
function wingGeo(s) {
  const sh = new THREE.Shape(WING[s.wing].map(([u, v]) => new THREE.Vector2(u * s.S, v * s.c)));
  const g = new THREE.ShapeGeometry(sh, 3); const p = g.attributes.position, uv = g.attributes.uv; let y0 = Infinity, y1 = -Infinity;
  for (let i = 0; i < p.count; i++) { y0 = Math.min(y0, p.getY(i)); y1 = Math.max(y1, p.getY(i)); }
  // the shape's (x, y) is (span, chord): lay it flat, chord along the bird's length (+x forward), span out to the right (+z)
  for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), u = X / s.S; uv.setXY(i, u, (Y - y0) / (y1 - y0)); p.setXYZ(i, Y, -0.004 * Math.sin(u * Math.PI) * s.S * 4, X); }
  g.computeVertexNormals(); return g;
}
const strip = (u) => [u, 0.95]; // a place in the top strip of the body texture: bill, legs, tail, pouch
const setUVAll = (g, [u, v]) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, u, v); return g; };
const ni = (g) => (g.index ? g.toNonIndexed() : g);
function bodyGeo(s) {
  const L = s.L, t = s.th, parts = [];
  const st = [[0, t * 0.12, t * 0.1, 0], [0.18, t * 0.55, t * 0.5, 0], [0.5, t, t * 0.95, 0], [0.72, t * 0.8, t * 0.82, t * 0.05], [0.84, t * 0.5, t * 0.55, t * 0.18], [0.92, t * 0.42, t * 0.46, t * 0.22], [1, t * 0.1, t * 0.12, t * 0.2]].map(([a, w, h, y]) => [a, w * L, h * L, y * L]);
  let body = loftBody(st, L * (s.neck ? 0.75 : 1), 10, 14); if (s.neck) body.translate(-L * 0.1, 0, 0); parts.push(ni(body));
  const headX = s.neck ? L * 0.3 + s.neck * L * 0.85 : L * 0.5, headY = s.neck ? L * 0.05 : t * 0.2 * L;
  if (s.neck) { // a long thin neck stretched forward, a little dip in the middle (flamingo in flight)
    const pts = []; for (let k = 0; k <= 10; k++) { const a = k / 10; pts.push(V(L * 0.26 + a * (headX - L * 0.26), t * 0.1 * L - Math.sin(a * Math.PI) * 0.04 * L + a * 0.03 * L, 0)); }
    const neck = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, t * 0.16 * L, 6); setUVAll(neck, [0.55, 0.55]); parts.push(ni(neck));
    const head = new THREE.SphereGeometry(t * 0.3 * L, 8, 6); head.translate(headX, headY + 0.03 * L, 0); setUVAll(head, [0.95, 0.5]); parts.push(ni(head)); }
  // bill: a cone pointing forward (a flamingo's bends down at its tip; a pelican's is long and flat over a pouch)
  const [bl] = s.bill, br = s.pouch ? t * 0.16 * L : t * 0.22 * L;
  const bill = new THREE.ConeGeometry(br, bl, 8); bill.rotateZ(-Math.PI / 2); if (s.pouch) bill.scale(1, 0.45, 1.2);
  const bx = (s.neck ? headX + t * 0.2 * L : L * 0.5) + bl / 2 - 0.01 * L, by = s.neck ? headY + 0.02 * L : headY;
  bill.translate(bx, by, 0); setUVAll(bill, strip(0.12)); parts.push(ni(bill));
  if (s.neck) { const tipc = new THREE.ConeGeometry(br * 0.7, bl * 0.45, 8); tipc.rotateZ(-Math.PI / 2 - 0.9); tipc.translate(bx + bl * 0.45, by - bl * 0.18, 0); setUVAll(tipc, strip(0.62 + 0.25)); parts.push(ni(tipc)); }
  if (s.pouch) { const po = new THREE.SphereGeometry(1, 10, 6); po.scale(bl * 0.42, t * 0.12 * L, t * 0.13 * L); po.translate(bx - bl * 0.05, by - t * 0.1 * L, 0); setUVAll(po, strip(0.87)); parts.push(ni(po)); }
  // tail: a flat fan behind the body; forked and long for the frigatebird and the tern
  const tx0 = -L * 0.5 * (s.neck ? 0.75 : 1) - (s.neck ? L * 0.1 : 0), tl = (s.tail === 'fork' ? 0.42 : s.wing === 'angled' ? 0.45 : 0.18) * L, tw = t * 0.7 * L;
  const fork = s.tail === 'fork' || s.wing === 'angled';
  const tshape = fork ? [[0, -tw * 0.4], [-tl, -tw * 0.9], [-tl * 0.45, 0], [-tl, tw * 0.9], [0, tw * 0.4]] : [[0, -tw * 0.5], [-tl * 0.8, -tw * 0.8], [-tl, 0], [-tl * 0.8, tw * 0.8], [0, tw * 0.5]];
  const tg = new THREE.ShapeGeometry(new THREE.Shape(tshape.map(([x, z]) => new THREE.Vector2(x, z)))); const tp = tg.attributes.position; for (let i = 0; i < tp.count; i++) tp.setXYZ(i, tx0 + tp.getX(i) + 0.02 * L, 0, tp.getY(i));
  tg.computeVertexNormals(); setUVAll(tg, strip(0.62)); parts.push(ni(tg));
  if (s.legs) for (const sd of [-1, 1]) { const lg = new THREE.CylinderGeometry(0.006 * L / 0.55, 0.008 * L / 0.55, s.legs * L, 5); lg.rotateZ(Math.PI / 2); lg.translate(tx0 - s.legs * L * 0.42, -0.02 * L, sd * 0.02 * L); setUVAll(lg, strip(0.37)); parts.push(ni(lg)); }
  if (s.wing === 'angled') { const thr = new THREE.SphereGeometry(t * 0.22 * L, 8, 6); thr.scale(1.3, 0.8, 0.9); thr.translate(L * 0.36, -t * 0.25 * L, 0); setUVAll(thr, strip(0.87)); parts.push(ni(thr)); }
  const g = mergeAll(parts); g.computeBoundingBox(); return g;
}
function mergeAll(parts) { // merge non-indexed position/normal/uv geometries
  let n = 0; for (const p of parts) { if (!p.attributes.normal) p.computeVertexNormals(); n += p.attributes.position.count; }
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2); let o = 0;
  for (const p of parts) { pos.set(p.attributes.position.array, o * 3); nor.set(p.attributes.normal.array, o * 3); uv.set(p.attributes.uv.array, o * 2); o += p.attributes.position.count; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}
// body texture: u tail → bill, v round the body (belly at the edges, back in the middle; the canvas is flipped, so v 0.9 is
// near the top); the top strip holds the bill, leg, tail and pouch colours
function bodyTex(s) {
  const c = s.cols; return canvasTex(128, 64, (x, W, H) => {
    const B0 = H * 0.1; const g = x.createLinearGradient(0, B0, 0, H); g.addColorStop(0, c.belly); g.addColorStop(0.3, c.back); g.addColorStop(0.7, c.back); g.addColorStop(1, c.belly); x.fillStyle = g; x.fillRect(0, B0, W, H - B0);
    x.fillStyle = c.head; x.fillRect(W * c.headTo, B0, W * (1 - c.headTo), H - B0);
    if (c.face) { x.fillStyle = c.face; x.fillRect(W * (c.headTo + 0.05), B0 + (H - B0) * 0.62, W, (H - B0) * 0.36); x.fillRect(W * (c.headTo + 0.05), B0, W, (H - B0) * 0.12); }
    if (c.mask) { x.fillStyle = c.mask; x.fillRect(W * 0.92, B0, W * 0.08, H - B0); }
    x.fillStyle = s.bill[1]; x.fillRect(0, 0, W * 0.25, B0); x.fillStyle = s.legs ? '#e88a96' : '#d8783a'; x.fillRect(W * 0.25, 0, W * 0.25, B0);
    x.fillStyle = c.tail; x.fillRect(W * 0.5, 0, W * 0.25, B0); x.fillStyle = s.pouch ? '#f0a84a' : s.legs ? '#1a1a1a' : '#d0202a'; x.fillRect(W * 0.75, 0, W * 0.25, B0);
    // the eye, on both sides near the front
    x.fillStyle = '#0a0a0a'; for (const vy of [0.32, 0.6]) { x.beginPath(); x.arc(W * 0.95, B0 + (H - B0) * vy, 1.6, 0, TAU); x.fill(); }
  });
}
// wing texture: u shoulder → tip (left → right), v trailing edge (canvas bottom) → leading edge (top)
function wingTex(s) {
  const c = s.cols; return canvasTex(128, 64, (x, W, H) => {
    x.fillStyle = c.w; x.fillRect(0, 0, W, H);
    const r = rng(s.L * 100); x.strokeStyle = 'rgba(0,0,0,0.08)'; x.lineWidth = 1; for (let i = 0; i < 40; i++) { const u = r() * W; x.beginPath(); x.moveTo(u, H); x.lineTo(u + 4, H * 0.45); x.stroke(); }
    x.fillStyle = c.edge; x.fillRect(0, H * 0.8, W, H * 0.2);
    const g = x.createLinearGradient(W * (c.tipFrom - 0.05), 0, W * c.tipFrom, 0); g.addColorStop(0, c.w); g.addColorStop(1, c.tip); x.fillStyle = g; x.fillRect(W * (c.tipFrom - 0.05), 0, W, H);
    if (c.mirror) { x.fillStyle = '#f4f4f4'; x.beginPath(); x.ellipse(W * 0.9, H * 0.5, 5, 7, 0, 0, TAU); x.fill(); }
  });
}
const KEPT = {};
function parts(kind) {
  if (KEPT[kind]) return KEPT[kind]; const s = SP[kind];
  const wingR = keep(wingGeo(s)), wingL = keep(wingR.clone()); wingL.scale(1, 1, -1);
  // the mirror turns the triangles inside out: put their corners back in order so the top faces up again
  const ix = wingL.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } wingL.index.needsUpdate = true; wingL.computeVertexNormals();
  const mat = keep(uwMat({ map: keep(bodyTex(s)), caus: 0, side: THREE.DoubleSide })), wmat = keep(uwMat({ map: keep(wingTex(s)), caus: 0, side: THREE.DoubleSide }));
  return (KEPT[kind] = { body: keep(bodyGeo(s)), wingR, wingL, mat, wmat });
}
// one bird: a group (+x forward, +y up, +z to its right) with two wing hinges; pose(up, sweep) sets both wings
export function bird(kind) {
  const s = SP[kind], k = parts(kind), g = new THREE.Group(); g.rotation.order = 'YZX'; g.add(new THREE.Mesh(k.body, k.mat));
  const shoulderX = s.neck ? s.L * 0.02 : s.L * 0.08, shoulderY = s.th * s.L * 0.35, shoulderZ = s.th * s.L * 0.55;
  const hinge = [1, -1].map((sd) => { const h = new THREE.Object3D(); h.position.set(shoulderX, shoulderY, sd * shoulderZ); h.rotation.order = 'YXZ'; h.add(new THREE.Mesh(sd > 0 ? k.wingR : k.wingL, k.wmat)); g.add(h); return h; });
  g.pose = (up, sweep = 0) => { hinge[0].rotation.set(-up, -sweep, 0); hinge[1].rotation.set(up, sweep, 0); };
  g.userData.kind = kind; g.userData.span = s.S * 2; return g;
}

// ---------------------------------------------------------------------------- how each kind moves
// p: {x, y, z}; returns heading, pitch and roll from the last step so the bird faces where it goes, banking in turns
function steer(b, nx, ny, nz, dt, bank) {
  const vx = (nx - b.x) / dt, vy = (ny - b.y) / dt, vz = (nz - b.z) / dt, hv = Math.hypot(vx, vz);
  if (hv > 0.05) { const hd = Math.atan2(-vz, vx); let d = hd - b.hd; d = Math.atan2(Math.sin(d), Math.cos(d)); b.turn = d / dt; b.hd += d; }
  b.pitch += (Math.max(-1.4, Math.min(0.9, Math.atan2(vy, Math.max(0.5, hv)))) - b.pitch) * Math.min(1, dt * 3);
  // a turn to the left (heading growing, towards -z) banks the left wing down, which is a negative roll about +x
  b.roll += (Math.max(-0.9, Math.min(0.9, -(b.turn || 0) * (bank ?? 0.35))) - b.roll) * Math.min(1, dt * 2.5);
  b.x = nx; b.y = ny; b.z = nz; b.g.position.set(nx, ny, nz); b.g.rotation.set(b.roll, b.hd, b.pitch);
}
// the wings: flapping (freq beats a second, amp radians) or held (up = dihedral), with a sweep back to fold them
function wings(b, dt, freq, amp, up = 0.05, sweep = 0) { b.ph += dt * TAU * freq; b.g.pose(up + (freq > 0 ? amp * Math.sin(b.ph) : 0.02 * Math.sin(b.t * 1.3)), sweep); }

export function addBirds(P0, sp, ocean) {
  const r = rng(ocean.length * 31 + 7), sea = (x, z) => (P0.waveAt ? P0.waveAt(x, z) : 0), list = [];
  const make = (kind, n, mode, o, pick = 2) => {
    for (let i = 0; i < n; i++) { const g = bird(kind); P0.add(g); const b = { g, kind, mode, o, i, t: r() * 50, ph: r() * TAU, x: 0, y: 5, z: -30, hd: 0, pitch: 0, roll: 0, th: r() * TAU, st: 'fly', st_t: 0, next: 6 + r() * 10 };
      if (i < pick) P0.animal(kind, g, Math.max(0.7, SP[kind].S * (o.far ? 2 : 1)), 0); list.push(b); } };
  if (ocean === 'southern') {
    make('albatross', 2, 'glide', { c: [-8, -42], R: 26, h0: 3.5, A: 3, v: 10 });
    make('arctictern', 6, 'tern', { c: [14, -24], R: 7, h0: 5, v: 6 });
  } else if (ocean === 'arctic') {
    make('puffin', 9, 'float', { c: [7, -17], w: 9 }); make('puffin', 3, 'whirr', { c: [-4, -26], R: 14, h0: 1.6, v: 13 }, 0);
    make('arctictern', 5, 'tern', { c: [-8, -20], R: 6, h0: 5, v: 6 });
  } else if (ocean === 'indian') {
    make('booby', 4, 'plunge', { c: [12, -34], R: 11, h0: 13, v: 9 });
    make('frigatebird', 3, 'soar', { c: [-14, -46], R: 22, h0: 34, v: 7, far: true });
    make('gull', 4, 'follow', { c: [0, 1.2], R: 8, h0: 5, v: 6 });
    make('flamingo', 12, 'line', { a: [-170, -95], b: [170, -70], h: 13, v: 13, gap: 2.2, freq: 3, far: true });
    make('pelican', 5, 'line', { a: [160, -120], b: [-160, -90], h: 22, v: 10, gap: 3.6, freq: 1.4, glide: true, far: true });
  } else if (ocean === 'pacific') {
    make('frigatebird', 3, 'soar', { c: [10, -40], R: 20, h0: 32, v: 7, far: true });
    make('booby', 3, 'plunge', { c: [-12, -30], R: 10, h0: 12, v: 9 });
  } else if (ocean === 'atlantic') {
    make('gannet', 6, 'plunge', { c: [-6, -38], R: 14, h0: 18, v: 11 });
  }
  for (const b of list) start(b, r);
  P0.ticks.push((dt) => { for (const b of list) step(b, Math.max(1e-3, dt), sp, sea); });
  for (const b of list) if (!P0.finds.includes(b.kind)) P0.finds.push(b.kind);
}
function start(b, r) { const o = b.o; b.th = (b.i / 3) * TAU * 0.37 + b.th * 0.2;
  if (o.c) { b.x = o.c[0] + Math.cos(b.th) * (o.R || 4); b.z = o.c[1] + Math.sin(b.th) * (o.R || 4) * 0.7; b.y = o.h0 ?? 0; }
  if (b.mode === 'line') b.y = o.h;
  if (b.mode === 'float') { b.x = o.c[0] + (r() - 0.5) * o.w; b.z = o.c[1] + (r() - 0.5) * o.w * 0.6; b.hd = r() * TAU; }
  b.g.position.set(b.x, b.y, b.z); }
function step(b, dt, sp, sea) {
  const o = b.o; b.t += dt; b.st_t += dt;
  if (b.mode === 'glide') { // long swoops low over the waves, rising and banking at each turn; a few flaps now and then
    b.th += (o.v / o.R) * dt; const y = Math.max(sea(b.x, b.z) + 0.8, o.h0 + o.A * Math.sin(b.th * 3 + b.i));
    steer(b, o.c[0] + Math.cos(b.th) * o.R, y, o.c[1] + Math.sin(b.th) * o.R * 0.6, dt, 0.5); wings(b, dt, Math.sin(b.t * 0.2 + b.i) > 0.97 ? 1.6 : 0, 0.25, -0.02);
  } else if (b.mode === 'soar') { // slow wide circles high up on still wings
    b.th += (o.v / o.R) * dt; steer(b, o.c[0] + Math.cos(b.th + b.i * 2.1) * (o.R + b.i * 4), o.h0 + b.i * 3 + Math.sin(b.t * 0.3) * 1.5, o.c[1] + Math.sin(b.th + b.i * 2.1) * (o.R + b.i * 4) * 0.7, dt, 0.4); wings(b, dt, 0, 0, 0.08);
  } else if (b.mode === 'follow') { // round and round the boat, flapping a little and hanging in the wind
    b.th += (o.v / o.R) * dt * (b.i % 2 ? 1 : -1); const R = o.R + b.i * 1.5; steer(b, o.c[0] + Math.cos(b.th + b.i) * R, o.h0 + b.i * 0.8 + Math.sin(b.t * 0.7 + b.i) * 1.2, o.c[1] + Math.sin(b.th + b.i) * R * 0.8, dt, 0.4);
    const fl = Math.sin(b.t * 0.6 + b.i) > 0.2; wings(b, dt, fl ? 2.6 : 0, 0.5, 0.06);
  } else if (b.mode === 'whirr') { // puffins flying past low over the sea on fast whirring wings
    b.th += (o.v / o.R) * dt; steer(b, o.c[0] + Math.cos(b.th + b.i * 0.25) * o.R, sea(b.x, b.z) + o.h0 + b.i * 0.2, o.c[1] + Math.sin(b.th + b.i * 0.25) * o.R * 0.6, dt, 0.3); wings(b, dt, 7, 0.65, 0.05);
  } else if (b.mode === 'float') { // resting on the sea, riding the swell; now and then a dive, and up again a little way off
    if (b.st === 'fly') b.st = 'sit';
    if (b.st === 'sit') { b.g.visible = true; b.hd += Math.sin(b.t * 0.2 + b.i) * 0.1 * dt; b.y = sea(b.x, b.z) + 0.02; b.g.position.set(b.x, b.y, b.z); b.g.rotation.set(Math.sin(b.t * 1.1 + b.i) * 0.08, b.hd, 0.1 + Math.sin(b.t * 0.9) * 0.05); b.g.pose(0.15, 1.35);
      if (b.st_t > b.next) { b.st = 'under'; b.st_t = 0; b.g.visible = false; sp.splash(V(b.x, 0, b.z), false); } }
    else if (b.st === 'under' && b.st_t > 6 + (b.i % 3) * 2) { b.st = 'sit'; b.st_t = 0; b.next = 10 + ((b.i * 7) % 9); b.x += Math.cos(b.hd) * 2; b.z -= Math.sin(b.hd) * 2; }
  } else if (b.mode === 'tern') { // light, buoyant flight; a hover on fast wings, then a quick dip to the surface
    if (b.st === 'fly') { b.th += (o.v / o.R) * dt; steer(b, o.c[0] + Math.cos(b.th + b.i * 1.1) * (o.R + b.i), o.h0 + Math.sin(b.t * 0.8 + b.i) * 1.2, o.c[1] + Math.sin(b.th + b.i * 1.1) * (o.R + b.i) * 0.7, dt, 0.5); wings(b, dt, 3, 0.6, 0.1);
      if (b.st_t > b.next) { b.st = 'hover'; b.st_t = 0; } }
    else if (b.st === 'hover') { b.roll = 0; b.g.position.y = b.y + Math.sin(b.t * 6) * 0.03; b.g.rotation.x = 0; b.g.rotation.z = 0.35; wings(b, dt, 6, 0.8, 0.2); if (b.st_t > 2) { b.st = 'dip'; b.st_t = 0; } }
    else if (b.st === 'dip') { const s = sea(b.x, b.z); const y = b.st_t < 0.6 ? b.y - (b.y - s - 0.1) * (b.st_t / 0.6) ** 2 : s + 0.1 + (b.st_t - 0.6) * 4; if (b.st_t >= 0.6 && b.st_t - dt < 0.6) sp.splash(V(b.x, 0, b.z), false);
      b.g.position.set(b.x, y, b.z); b.g.rotation.x = 0; b.g.rotation.z = b.st_t < 0.6 ? -1.1 : 0.6; wings(b, dt, b.st_t < 0.6 ? 0 : 5, 0.7, b.st_t < 0.6 ? 0.6 : 0.1, b.st_t < 0.6 ? 0.5 : 0);
      if (y >= o.h0) { b.st = 'fly'; b.st_t = 0; b.next = 5 + ((b.i * 5) % 7); b.y = y; } }
  } else if (b.mode === 'plunge') { // circle, fold the wings back and plunge in head first, bob on the sea, then fly up again
    if (b.st === 'fly') { b.th += (o.v / o.R) * dt; const tx = o.c[0] + Math.cos(b.th + b.i * 1.6) * (o.R + b.i * 2), tz = o.c[1] + Math.sin(b.th + b.i * 1.6) * (o.R + b.i * 2) * 0.7, ty = o.h0 + b.i * 1.5 + Math.sin(b.t * 0.5) * 1;
      const k = Math.min(1, dt * 1.5); steer(b, b.x + (tx - b.x) * k, b.y + (ty - b.y) * k, b.z + (tz - b.z) * k, dt, 0.45); wings(b, dt, Math.sin(b.t * 0.9 + b.i) > 0 ? 2.2 : 0, 0.5, 0.05);
      if (b.st_t > b.next) { b.st = 'dive'; b.st_t = 0; b.vy = 0; } }
    else if (b.st === 'dive') { b.vy -= 14 * dt; const fx = Math.cos(b.hd), fz = -Math.sin(b.hd); b.x += fx * 3 * dt; b.z += fz * 3 * dt; b.y += b.vy * dt;
      b.g.position.set(b.x, b.y, b.z); b.pitch = -1.35; b.g.rotation.set(0, b.hd, b.pitch); b.g.pose(0.1, 1.25);
      if (b.y <= sea(b.x, b.z)) { sp.splash(V(b.x, 0, b.z), false); b.g.visible = false; b.st = 'under'; b.st_t = 0; } }
    else if (b.st === 'under') { if (b.st_t > 1.8) { b.st = 'sit'; b.st_t = 0; b.g.visible = true; } }
    else if (b.st === 'sit') { b.y = sea(b.x, b.z) + 0.03; b.pitch = 0.1; b.g.position.set(b.x, b.y, b.z); b.g.rotation.set(0, b.hd, b.pitch); b.g.pose(0.12, 1.3); if (b.st_t > 3) { b.st = 'climb'; b.st_t = 0; } }
    else if (b.st === 'climb') { const fx = Math.cos(b.hd), fz = -Math.sin(b.hd); steer(b, b.x + fx * 7 * dt, b.y + 2.6 * dt, b.z + fz * 7 * dt, dt, 0.3); wings(b, dt, 3.2, 0.75, 0.05);
      if (b.y > o.h0 * 0.6) { b.st = 'fly'; b.st_t = 0; b.next = 8 + ((b.i * 3) % 6) + (b.t % 6); } }
  } else if (b.mode === 'line') { // a long line or V flying past across the sky, then round again from the start out of sight
    const len = Math.hypot(o.b[0] - o.a[0], o.b[1] - o.a[1]), dx = (o.b[0] - o.a[0]) / len, dz = (o.b[1] - o.a[1]) / len;
    // the first bird leads; the rest keep their places behind it
    if (b.i === 0) o.lead = ((o.lead ?? 0.2) + (o.v * dt) / len) % 1; const lead = o.lead ?? 0.2;
    const back = Math.ceil(b.i / 2) * o.gap, side = (b.i % 2 ? 1 : -1) * Math.ceil(b.i / 2) * o.gap * 0.55, d = lead * len - back;
    const x = o.a[0] + dx * d - dz * side, z = o.a[1] + dz * d + dx * side, y = o.h + Math.sin(b.t * 0.4 + b.i) * 0.4;
    // back at the start after a lap: jump there without swinging round
    if (Math.abs(x - b.x) > 20 || Math.abs(z - b.z) > 20) { b.x = x - dx * 0.1; b.z = z - dz * 0.1; }
    steer(b, x, y, z, dt, 0.2);
    const beat = o.glide ? (Math.sin(b.t * 0.5 - b.i * 0.35) > -0.2) : true; wings(b, dt, beat ? o.freq : 0, o.glide ? 0.45 : 0.55, 0.04);
  }
}
