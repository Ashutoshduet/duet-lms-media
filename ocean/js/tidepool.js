// DUET Ocean Lab 360 · a rocky shore at mid tide: clear, bright, shallow water between boulders whose tops break the
// surface. Barnacles crowd the band near the waterline, mussel beds sit below them with ochre sea stars eating into them;
// limpets and chitons graze the rock, anemones, urchins, a crab and an octopus fill the pools, rockskippers wait on the
// rocks and a sea hare puffs purple ink when it is bothered.
import * as THREE from 'three';
import { uwMat } from './water.js';
import { scan } from './models.js';
import * as P from './proc.js';
import { base, keep, wander, creature, photo, sandTex } from './places.js';
import { merge } from './things.js';
import * as L2 from './life2.js';

const { TAU, rng, fbm, canvasTex, loftBody, finGeo, FV0 } = P;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TEX = {}; const tex = (k, f) => TEX[k] || (TEX[k] = keep(f()));
const crawl = (obj, o) => { const t = wander(obj, o); return (dt) => { t(dt); obj.position.y = o.floor(obj.position.x, obj.position.z) + (o.above ?? 0); obj.rotation.z = 0; }; };
const UP = V(0, 1, 0);

function chitonGeo(L = 0.07) { // eight overlapping plates on an oval girdle
  const parts = []; const gir = new THREE.SphereGeometry(1, 16, 6, 0, TAU, 0, Math.PI / 2); gir.scale(L * 0.5, L * 0.12, L * 0.3); parts.push(gir);
  for (let k = 0; k < 8; k++) { const x = (-0.5 + (k + 0.5) / 8) * L * 0.85, w = Math.sqrt(Math.max(0.05, 1 - (x / (L * 0.48)) ** 2)) * L * 0.24;
    const b = new THREE.BoxGeometry(L * 0.115, L * 0.05, w * 2); b.translate(x, L * 0.12 * Math.sqrt(Math.max(0, 1 - (x / (L * 0.5)) ** 2)), 0); b.rotateZ(0.12); parts.push(b); }
  return merge(parts);
}
function seaHareGeo(L = 0.2) {
  const st = [[0, 0.03, 0.03, 0], [0.25, 0.16, 0.16, 0.03], [0.55, 0.2, 0.22, 0.05], [0.8, 0.12, 0.12, 0.03], [0.95, 0.07, 0.07, 0.02], [1, 0.03, 0.03, 0.01]].map(([s, w, h, y]) => [s, w * L, h * L, y * L]);
  const parts = [loftBody(st, L, 10, 16)];
  for (const sd of [-1, 1]) { const ear = new THREE.ConeGeometry(0.012 * L / 0.2, 0.06 * L / 0.2, 6); ear.rotateZ(-0.5); ear.translate(0.42 * L, 0.09 * L, sd * 0.03 * L); parts.push(ear); // the "rabbit ears" (rhinophores)
    const flap = finGeo([[-0.2 * L, 0.05 * L], [0.1 * L, 0.13 * L * 1.2], [0.2 * L, 0.05 * L]], 0, new THREE.Matrix4().makeRotationX(sd * 0.5)); parts.push(flap); }
  return merge(parts);
}

const PROBE_MAT = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); // only for ray tests against the rocks; never drawn

export async function tidepool(ctx) {
  const P0 = base('tidepool', 'shore'); const r = rng(311); const Qm = ctx.q;
  P0.finds = ['barnacle', 'mussel', 'limpet', 'chiton', 'ochrestar', 'rockskipper', 'seahare', 'anemone', 'urchin', 'crab', 'octopus'];
  const sand = (x, z) => -2.3 + fbm(x * 0.2, 1.3, z * 0.2, 3) * 0.35;
  // boulders around the pool: [x, z, size]; their tops come up to or out of the surface
  const B = [[-4, -4, 2.4], [3.5, -5, 2.8], [-6.5, 1, 2.0], [6, 0, 2.2], [0, -8.5, 3.2], [-2, -1.5, 1.2], [2.2, -1, 1.0], [-7, -6, 2.6], [7.5, -6.5, 2.5], [-3.5, 4.5, 1.6], [4.5, 4, 1.7], [0.5, -4, 1.4]];
  // four rock shapes; each boulder gets its own copy so the shore's bands can be painted on it by height
  const SH = [[41, 0.3, 0.62], [57, 0.38, 0.55], [63, 0.26, 0.7], [77, 0.34, 0.6]].map(([sd, ro, fl]) => { const g = P.rockGeo(sd, 3, ro, fl); g.computeBoundingBox(); g.computeBoundingSphere(); return g; });
  const probe = new THREE.Mesh(SH[0], PROBE_MAT); probe.matrixAutoUpdate = false; const ray = new THREE.Raycaster(); const NM = new THREE.Matrix3();
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3();
  const boulders = B.map(([x, z, s], i) => { const b = { x, z, s, y: sand(x, z) + s * 0.22, ys: 0.8 + (i % 3) * 0.1 }; b.m = new THREE.Matrix4().compose(V(b.x, b.y, b.z), Q.setFromEuler(E.set(0, r() * TAU, 0)), V(s, s * b.ys, s)); b.c = V(b.x, b.y, b.z); b.geo = SH[i % 4].clone(); b.top = b.y + b.geo.boundingBox.max.y * s * b.ys; return b; });
  // the zones of a rocky shore, by height: bare rock at the top, a pale band of barnacles at the waterline, dark blue mussel
  // beds under it, and pink coralline crusts with green and brown weed in the always-wet zone at the bottom
  const BAND = { top: [0.95, 0.92, 0.86], barn: [1.6, 1.55, 1.42], mus: [0.2, 0.22, 0.32], low: [1.3, 0.68, 0.78], weed: [0.68, 1.0, 0.52] };
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const W = V(0, 0, 0);
  for (const b of boulders) { const p = b.geo.attributes.position, c = b.geo.attributes.color;
    for (let i = 0; i < p.count; i++) { W.fromBufferAttribute(p, i).applyMatrix4(b.m); const n1 = fbm(W.x * 1.7, W.y * 1.7, W.z * 1.7, 3), n2 = fbm(W.x * 4 + 9, W.y * 4, W.z * 4, 2);
      const y = W.y + n1 * 0.18; const kBarn = sm(-0.8, -0.6, y) * (1 - sm(0.3, 0.5, y)) * sm(-0.45, -0.1, n2 + 0.2), kMus = sm(-1.5, -1.3, y) * (1 - sm(-0.75, -0.55, y)) * sm(-0.4, -0.05, n1 + 0.15), kLow = 1 - sm(-1.5, -1.25, y);
      const col = [0, 1, 2].map((j) => { let v = BAND.top[j]; v += (BAND.barn[j] - v) * kBarn; v += (BAND.mus[j] - v) * kMus; v += ((n2 > 0 ? BAND.low[j] : BAND.weed[j]) - v) * kLow * 0.8; return v; });
      c.setXYZ(i, c.getX(i) * col[0], c.getY(i) * col[1], c.getZ(i) * col[2]); } }
  // where a ray from the boulder's centre outwards along dir leaves the rock: { p, n, R }
  const hitRock = (b, dir, from = b.c) => { probe.geometry = b.geo; probe.matrixWorld.copy(b.m); ray.set(from, dir); ray.far = b.s * 3; const h = ray.intersectObject(probe, false); if (!h.length) return null; const k = h[h.length - 1]; NM.getNormalMatrix(b.m); return { p: k.point, n: k.face.normal.clone().applyMatrix3(NM).normalize(), R: k.distance, dir: dir.clone() }; };
  const floor = P0.floor = sand;
  // the camera stays in the water and at least 35 cm from the rock
  const tmp = V(0, 0, 0);
  // the gap between p and the nearest rock surface (negative = inside a rock); for tests
  P0.rocks = boulders; P0.hitRock = hitRock;
  P0.rockGap = (p) => { let g = 1e9; for (const b of boulders) { if (Math.hypot(p.x - b.x, p.z - b.z) > b.s * 2) continue; tmp.copy(p).sub(b.c); const d = tmp.length(); const h = hitRock(b, tmp.multiplyScalar(1 / Math.max(1e-3, d))); if (h) g = Math.min(g, d - h.R); } return g; };
  // pushed sideways at its own height, so the depth limits applied after this cannot put it back inside
  const o = V(0, 0, 0);
  P0.keepIn = (p) => { const bd = P0.bounds; p.y = Math.min(bd.top, Math.max(bd.bottom, p.y, sand(p.x, p.z) + 0.6));
    for (let pass = 0; pass < 4; pass++) for (const b of boulders) { if (p.y > b.top + 0.4) continue; tmp.set(p.x - b.x, 0, p.z - b.z); const d = tmp.length(); if (d > b.s * 2 || d < 1e-3) continue; tmp.multiplyScalar(1 / d); o.set(b.x, p.y, b.z);
      const h = hitRock(b, tmp, o); if (h && d < h.R + 0.35) { p.x = b.x + tmp.x * (h.R + 0.35); p.z = b.z + tmp.z * (h.R + 0.35); } }
    // where rocks touch, pushing out of one can put it into the next: then it moves towards the open sand in the middle
    for (let t = 0; t < 40 && P0.rockGap(p) < 0.1; t++) { p.x += (0 - p.x) * 0.12; p.z += (2 - p.z) * 0.12; } };
  const rockMat = uwMat({ map: photo('reefrock'), tri: 1.6, caus: 1.0, color: 0xcfc4b0, vertexColors: true });
  for (const b of boulders) { const m = new THREE.Mesh(b.geo, rockMat); m.matrixAutoUpdate = false; m.matrix.copy(b.m); P0.add(m); }
  // a point on a boulder's surface between two heights, with the rock's normal there
  const onRock = (b, y0, y1) => { for (let t = 0; t < 24; t++) { const a = r() * TAU, ny = -0.35 + r() * 1.25; const h = hitRock(b, V(Math.cos(a), ny, Math.sin(a)).normalize()); if (h && h.p.y > y0 && h.p.y < y1 && h.p.y > sand(h.p.x, h.p.z) + 0.04) return h; } return null; };
  // is (x, z) on open sand, at least m from every rock?
  const free = (x, z, m = 0.25) => { for (const b of boulders) { if (Math.hypot(x - b.x, z - b.z) > b.s * 2) continue; const q = V(x, sand(x, z) + 0.08, z).sub(b.c), d = q.length(); const h = hitRock(b, q.multiplyScalar(1 / d)); if (!h || d < h.R + m) return false; } return Math.abs(x) < 12 && z < 7 && z > -11; };
  const spot = (m = 0.25, x0 = 0, z0 = -2, w = 12, dz = 9) => { for (let t = 0; t < 60; t++) { const x = x0 + (r() - 0.5) * w, z = z0 + (r() - 0.5) * dz; if (free(x, z, m)) return [x, z]; } return null; };
  const stick = (im, i, hit, s, spin = r() * TAU, sx = 1, sz = 1) => { Q.setFromUnitVectors(UP, hit.n); const Q2 = new THREE.Quaternion().setFromAxisAngle(UP, spin); Q.multiply(Q2); M.compose(hit.p, Q, S.set(s * sx, s, s * sz)); im.setMatrixAt(i, M); };
  const big = boulders.filter((b) => b.s > 1.5);
  // barnacles: the band near the waterline
  { const n = [500, 900, 1400][Qm]; const g = new THREE.CylinderGeometry(0.005, 0.014, 0.011, 7, 1, false); g.translate(0, 0.0055, 0); { const p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const top = p.getY(i) > 0.01, rr = Math.hypot(p.getX(i), p.getZ(i)); const v = top && rr < 0.004 ? 0.25 : top ? 0.85 : 1; c.set([v, v * 0.97, v * 0.92], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
    const im = new THREE.InstancedMesh(g, uwMat({ color: 0xc8c0b0, caus: 0.8, vertexColors: true }), n); let k = 0;
    for (let i = 0; i < n * 3 && k < n; i++) { const hit = onRock(big[i % big.length], -0.65, 0.4); if (!hit) continue; stick(im, k, hit, 0.6 + r() * 0.7); im.setColorAt(k, new THREE.Color().setScalar(0.75 + r() * 0.35)); k++; }
    im.count = k; im.computeBoundingSphere(); P0.add(im); for (const b of big.slice(0, 3)) { const h = onRock(b, -0.5, 0.0); if (h) { const o = new THREE.Object3D(); o.position.copy(h.p); P0.add(o); P0.animal('barnacle', o, 0.5); } } }
  // mussel beds just below the barnacles
  const musselAt = [];
  { const n = [260, 450, 700][Qm]; const g = new THREE.SphereGeometry(0.03, 10, 6); g.scale(1, 0.42, 0.48); { const p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const x = p.getX(i), t = 1 - 0.55 * Math.max(0, x / 0.03); p.setY(i, p.getY(i) * t); p.setZ(i, p.getZ(i) * t); const edge = Math.abs(p.getY(i)) < 0.003 ? 1 : 0; c.set(edge ? [0.42, 0.34, 0.28] : [0.09, 0.095, 0.13], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); } g.translate(0, 0.01, 0);
    const im = new THREE.InstancedMesh(g, uwMat({ color: 0xffffff, caus: 0.35, vertexColors: true }), n); let k = 0;
    for (let c = 0; c < 9 && k < n; c++) { const b = big[c % big.length]; const seed = onRock(b, -1.35, -0.7); if (!seed) continue; seed.b = b; musselAt.push(seed);
      for (let i = 0, got = 0; i < n / 4 && got < n / 9 && k < n; i++) { const hit = hitRock(b, seed.dir.clone().add(V((r() - 0.5) * 0.36, (r() - 0.5) * 0.22, (r() - 0.5) * 0.36)).normalize()); if (hit) got++; if (!hit || hit.p.y < sand(hit.p.x, hit.p.z) + 0.04 || hit.p.distanceTo(seed.p) > 0.6) continue; stick(im, k, hit, 0.6 + r() * 0.8, r() * TAU, 1.0 + r() * 0.6); im.setColorAt(k, new THREE.Color().setHSL(0.62, 0.25, 0.12 + r() * 0.12)); k++; } }
    im.count = k; im.computeBoundingSphere(); P0.add(im); for (const s of musselAt.slice(0, 3)) { const o = new THREE.Object3D(); o.position.copy(s.p); P0.add(o); P0.animal('mussel', o, 0.45); } }
  // limpets grazing the rock
  { const n = [40, 70, 110][Qm]; const g = new THREE.ConeGeometry(0.03, 0.018, 12); g.translate(0, 0.009, 0); const im = new THREE.InstancedMesh(g, uwMat({ map: tex('limpet', () => canvasTex(64, 64, (x, W, H) => { x.fillStyle = '#a8957a'; x.fillRect(0, 0, W, H); x.strokeStyle = 'rgba(60,50,40,0.6)'; x.lineWidth = 2; for (let i = 0; i < 14; i++) { x.beginPath(); x.moveTo(W / 2, 0); x.lineTo(i * W / 13, H); x.stroke(); } })), caus: 0.8 }), n); let k = 0;
    for (let i = 0; i < n * 3 && k < n; i++) { const hit = onRock(boulders[i % boulders.length], -1.6, 0.3); if (!hit) continue; stick(im, k, hit, 0.7 + r() * 0.7); k++; }
    im.count = k; im.computeBoundingSphere(); P0.add(im); }
  for (let i = 0; i < 2; i++) { const hit = onRock(big[i + 1], -1.2, -0.2); if (!hit) continue; const o = new THREE.Object3D(); o.position.copy(hit.p); P0.add(o); P0.animal('limpet', o, 0.3); }
  // chitons
  { const g = chitonGeo(0.09); const m = uwMat({ map: tex('chiton', () => canvasTex(64, 32, (x, W, H) => { x.fillStyle = '#5a4a3a'; x.fillRect(0, 0, W, H); x.fillStyle = 'rgba(210,180,120,0.6)'; for (let i = 0; i < 8; i++) x.fillRect(i * W / 8 + 2, 4, 3, H - 8); })), caus: 0.8 });
    for (let i = 0; i < [3, 4, 6][Qm]; i++) { const hit = onRock(boulders[(i * 5) % boulders.length], -1.6, -0.3); if (!hit) continue; const c = new THREE.Mesh(g, m); c.position.copy(hit.p); c.quaternion.setFromUnitVectors(UP, hit.n); c.rotateY(r() * TAU); P0.add(c); P0.animal('chiton', c, 0.12, 0.02); } }
  // pink coralline crusts and seaweeds (the first of each kind is tappable, so its card and "Meet it" work)
  const seen = new Set(), named = (id, o) => { if (seen.has(id)) return; seen.add(id); P0.animal(id, o, 0.45); };
  for (let i = 0; i < [4, 6, 9][Qm]; i++) { const hit = onRock(big[i % big.length], -1.8, -0.9); if (!hit) continue; const c = L2.make('coralline'); c.position.copy(hit.p); c.quaternion.setFromUnitVectors(UP, hit.n); P0.add(c); P0.ticks.push(c.tick); named('coralline', c); }
  for (let i = 0; i < [4, 7, 10][Qm]; i++) { const hit = onRock(boulders[(i * 7) % boulders.length], -2.2, -1.2); if (!hit) continue; const g = L2.make('sargassum'); g.position.copy(hit.p); g.quaternion.setFromUnitVectors(UP, V(hit.n.x * 0.4, 1, hit.n.z * 0.4).normalize()); P0.add(g); P0.ticks.push(g.tick); named('sargassum', g); }
  for (const [id, n] of [['sealettuce', [4, 6, 9][Qm]], ['gracilaria', [3, 5, 7][Qm]]]) for (let i = 0; i < n; i++) { const at = spot(0.2); if (!at) break; const g = L2.make(id); const [x, z] = at; g.position.set(x, sand(x, z), z); g.rotation.y = r() * TAU; P0.add(g); P0.ticks.push(g.tick); named(id, g); }
  // ochre sea stars working through the mussel beds, purple and orange
  for (let i = 0; i < [3, 4, 6][Qm]; i++) { const base0 = musselAt[i % Math.max(1, musselAt.length)]; if (!base0) break; let near = null; for (let t = 0; t < 12 && !near; t++) { const h = hitRock(base0.b, base0.dir.clone().add(V((r() - 0.5) * 0.4, 0.15 + r() * 0.3, (r() - 0.5) * 0.4)).normalize()); if (h && h.n.y > 0.25) near = h; } near = near || base0; const col = i % 2 ? 0xc87ae0 : 0xffb070;
    const st = scan('starfish', { k: 1.35, onLoad: (h, m) => m.traverse((q) => { for (const mm of [].concat(q.material || [])) if (mm && mm.color) mm.color.multiply(new THREE.Color(col)); }) });
    st.position.copy(near.p).addScaledVector(near.n, 0.035); st.quaternion.setFromUnitVectors(UP, near.n); st.rotateY(r() * TAU); P0.add(st); P0.animal('ochrestar', st, 0.2, 0.02); }
  // anemones and urchins in the pool
  { const an = creature(P.anemoneGeo(0.2, [140, 220, 320][Qm], 7), { map: tex('anemG', () => canvasTex(128, 128, (x, W, H) => { x.fillStyle = '#3f7a4e'; x.fillRect(0, 0, W * 0.5, H); const g = x.createLinearGradient(0, H, 0, 0); g.addColorStop(0, '#4e8e60'); g.addColorStop(0.6, '#9ed8a8'); g.addColorStop(0.9, '#d8f0d0'); g.addColorStop(1, '#e8b8d0'); x.fillStyle = g; x.fillRect(W * 0.5, 0, W * 0.5, H); })), motion: 'sway', axis: [0, 1, 0], half: 0.3, amp: 0.15, rate: 0.6, side: THREE.FrontSide }); // a green anemone: green disc, pale green tentacles with pink tips
    an.children[0].material.userData.u.uCtr.value.set(0, 0.1, 0); const [x, z] = spot(0.4, 0, 0.5, 4, 4) || [0, 2]; an.position.set(x, sand(x, z), z); P0.add(an); P0.ticks.push(an.tick); P0.animal('anemone', an, 0.35, 0.2); }
  { const n = [10, 16, 24][Qm]; const im = new THREE.InstancedMesh(P.urchinGeo(0.04, 4), uwMat({ color: 0x5a2a6a, caus: 0.5 }), n); let k = 0, first = null;
    for (let i = 0; i < n * 3 && k < n; i++) { const b = boulders[i % boulders.length]; const hit = onRock(b, -5, sand(b.x, b.z) + 0.3); if (!hit) continue; stick(im, k++, hit, 0.8 + r() * 0.5); if (!first || hit.p.distanceTo(V(0, -2, 1)) < first.p.distanceTo(V(0, -2, 1))) first = hit; }
    im.count = k; im.computeBoundingSphere(); P0.add(im); if (first) { const o = new THREE.Object3D(); o.position.copy(first.p); P0.add(o); P0.animal('urchin', o, 0.4); } }
  { const cr = scan('crab', { face: [1, -0.3] }); P0.add(cr); P0.ticks.push(crawl(cr, { box: [-0.8, 0.8, -2.3, -2.29, 0.5, 2.2], speed: 0.07, floor: sand, above: 0, seed: 321 })); P0.animal('crab', cr, 0.2, 0.05); }
  { const oc = scan('octopus', { motion: 'swim', amp: 0.04, k2: 6, rate: 0.3, face: [0.3, 1], k: 0.7 }); const b = boulders[11]; const h = hitRock(b, V(0.8, -0.25, 0.55).normalize()); const x = (h ? h.p.x : b.x + 2) + 0.2, z = (h ? h.p.z : b.z) + 0.15; oc.position.set(x, sand(x, z), z); oc.rotation.y = -0.6; P0.add(oc); P0.ticks.push((dt) => oc.tick(dt)); P0.animal('octopus', oc, 0.3, 0.1); }
  // rockskippers resting on the rocks at the waterline, skipping now and then
  { const g = P.fishGeo('slim', 0.1), map = tex('rskip', () => canvasTex(128, 64, (x, W, H) => { const Y = (v) => H * (1 - v * FV0); x.fillStyle = '#8a8470'; x.fillRect(0, 0, W, H); x.fillStyle = '#c8c2aa'; x.fillRect(0, Y(0.15), W, Y(0) - Y(0.15)); x.fillRect(0, Y(1), W, Y(0.85) - Y(1)); x.strokeStyle = 'rgba(40,36,28,0.7)'; x.lineWidth = 1.5; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(W * (0.1 + i * 0.09), Y(0.3)); x.lineTo(W * (0.13 + i * 0.09), Y(0.7)); x.stroke(); } }));
    for (let i = 0; i < [3, 4, 6][Qm]; i++) { const f = creature(g, { map, motion: 'swim', amp: 0.05, rate: 0.5 }); let hit = null; for (let t = 0; t < 8 && !hit; t++) hit = onRock(big[(i + t) % big.length], -0.25, 0.1); if (!hit) continue;
      f.position.copy(hit.p).addScaledVector(hit.n, 0.015); f.rotation.y = r() * TAU; P0.add(f); P0.animal('rockskipper', f, 0.1, 0.02); const p0 = f.position.clone(); let next = 2 + r() * 6, hop = -1;
      P0.ticks.push((dt) => { f.tick(dt * (hop >= 0 ? 4 : 0.2)); if (hop < 0) { next -= dt; if (next < 0) { hop = 0; } return; } hop += dt / 0.4; const t = Math.min(1, hop); f.position.set(p0.x + Math.sin(t * Math.PI) * 0.05, p0.y + Math.sin(t * Math.PI) * 0.12, p0.z); f.rotation.y += dt * 3; if (hop >= 1) { hop = -1; next = 3 + r() * 7; f.position.copy(p0); } }); } }
  // a sea hare grazing on the sand; every so often it puffs a cloud of purple ink
  { const sh = creature(seaHareGeo(0.22), { map: tex('share', () => canvasTex(128, 64, (x, W, H) => { const rr = rng(7); x.fillStyle = '#6a5a3a'; x.fillRect(0, 0, W, H); for (let i = 0; i < 260; i++) { x.fillStyle = rr() < 0.5 ? 'rgba(200,190,150,0.5)' : 'rgba(40,34,20,0.5)'; x.beginPath(); x.arc(rr() * W, rr() * H, 1 + rr() * 2.5, 0, TAU); x.fill(); } })), motion: 'swim', amp: 0.03, rate: 0.3 });
    P0.add(sh); P0.ticks.push(crawl(sh, { box: [-1.2, 0.6, -2.3, -2.29, 2.6, 4.4], speed: 0.03, floor: sand, above: 0.02, seed: 331, turn: 0.3 })); P0.animal('seahare', sh, 0.18, 0.04);
    const ink = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex('inkS', () => canvasTex(64, 64, (x, W, H) => { const g = x.createRadialGradient(W / 2, H / 2, 2, W / 2, H / 2, W / 2); g.addColorStop(0, 'rgba(150,40,170,0.9)'); g.addColorStop(1, 'rgba(120,30,150,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); })), transparent: true, depthWrite: false }));
    ink.visible = false; P0.add(ink); let nextInk = 10 + r() * 8, age = -1;
    P0.ticks.push((dt) => { nextInk -= dt; if (nextInk < 0 && age < 0) { age = 0; ink.position.copy(sh.position).add(V(0, 0.08, 0)); nextInk = 14 + r() * 10; } if (age >= 0) { age += dt; const t = age / 4; ink.visible = true; ink.scale.setScalar(0.1 + t * 0.9); ink.material.opacity = Math.max(0, 0.8 * (1 - t)); ink.position.y += dt * 0.05; if (t >= 1) { age = -1; ink.visible = false; } } }); }
  // the sea floor
  P0.add(P.seabed({ size: 70, seg: [50, 80, 110][Qm], height: sand, map: sandTex(), tint: 0xd8ccb0, ripple: 0.6, repeat: 22, map2: photo('rubble'), normal2: photo('rubble', true), map2Rep: 2, blend: (x, z) => Math.min(1, Math.max(0, fbm(x * 0.2, 4, z * 0.2, 2) * 1.5 + 0.3)), tri: 2 }).mesh);
  P0.start = { p: V(0, -1.2, 6), yaw: 0, pitch: -0.12 }; P0.bounds = { r: 14, top: -0.35, bottom: -1.75 };
  return P0;
}
