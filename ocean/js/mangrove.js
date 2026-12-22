// DUET Ocean Lab 360 · the mangrove forest (like the Sundarbans): shallow tea-brown water among arching prop roots, breathing
// roots poking out of the mud, mudskippers and fiddler crabs at the water's edge, archerfish under the surface, young mullet
// hiding in the roots, a horseshoe crab and a mud crab on the mud, and a saltwater crocodile gliding past at the surface.
import * as THREE from 'three';
import { uwMat } from './water.js';
import { scan } from './models.js';
import * as P from './proc.js';
import { base, school, keep, cruise, wander, creature } from './places.js';
const crawl = (obj, o) => { const t = wander(obj, o); return (dt) => { t(dt); obj.position.y = o.floor(obj.position.x, obj.position.z) + (o.above ?? 0); obj.rotation.z = 0; }; }; // walkers on the floor: no nose-diving
import { merge } from './things.js';

const { TAU, rng, fbm, canvasTex, loftBody, finGeo, FV0 } = P;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TEX = {}; const tex = (k, f) => TEX[k] || (TEX[k] = keep(f()));
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// a texture painted round a lofted body: v = 0 belly, 0.5 back, 1 belly again; the rows above FV0 are for fins
const bodyTex = (w, h, paint) => canvasTex(w, h, (x, W, H) => paint(x, W, H, (v) => H * (1 - v * FV0)));

function barkTex() {
  return canvasTex(256, 256, (x, W, H) => { const r = rng(71); x.fillStyle = '#5c4c3e'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 260; i++) { x.fillStyle = r() < 0.5 ? 'rgba(40,30,22,0.35)' : 'rgba(150,130,110,0.25)'; x.fillRect(r() * W, r() * H, 1 + r() * 2, 8 + r() * 40); } // bark streaks
    for (let i = 0; i < 300; i++) { x.fillStyle = 'rgba(200,185,160,0.5)'; x.fillRect(r() * W, r() * H, 2 + r() * 2, 1); } }, { repeat: [1, 3] }); // lenticels
}
function leafTex() {
  return canvasTex(64, 128, (x, W, H) => { x.clearRect(0, 0, W, H); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(W / 2, H / 2, W * 0.42, H * 0.46, 0, 0, TAU); x.fill();
    x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = 2; x.beginPath(); x.moveTo(W / 2, 4); x.lineTo(W / 2, H - 4); x.stroke(); });
}
// --------------------------------------------------------------------------- animals made in code
function crocGeo(L = 4.2) {
  const st = [[0, 0.003, 0.005, 0.01], [0.08, 0.009, 0.022, 0.008], [0.2, 0.022, 0.04, 0.004], [0.35, 0.045, 0.056, 0], [0.5, 0.075, 0.06, 0], [0.62, 0.085, 0.06, 0], [0.74, 0.07, 0.055, 0],
    [0.8, 0.055, 0.048, 0.002], [0.86, 0.056, 0.044, 0.004], [0.93, 0.032, 0.022, -0.004], [1, 0.018, 0.014, -0.008]].map(([s, w, h, y]) => [s, w * L, h * L, y * L]);
  const parts = [loftBody(st, L, 12, 34)];
  const uvAt = (g, u, v) => { const n = g.attributes.position.count, a = new Float32Array(n * 2); for (let i = 0; i < n; i++) { a[2 * i] = u; a[2 * i + 1] = v; } g.setAttribute('uv', new THREE.BufferAttribute(a, 2)); return g; };
  for (let i = 0; i < 22; i++) { const s = 0.06 + i * 0.022; const hh = (0.03 + 0.03 * sstep(0, 0.5, s)) * L; for (const sd of [-1, 1]) { const c = new THREE.ConeGeometry(0.006 * L, 0.014 * L, 4); c.translate((s - 0.5) * L, hh + 0.002 * L, sd * (s < 0.3 ? 0.005 : 0.014) * L); parts.push(uvAt(c, s, 0.45)); } } // the tail's double crest of scutes
  for (const sd of [-1, 1]) { const e = new THREE.SphereGeometry(0.014 * L, 8, 6); e.translate(0.37 * L, 0.05 * L, sd * 0.03 * L); parts.push(uvAt(e, 0.87, 0.4)); // eyes on top of the head
    const n = new THREE.SphereGeometry(0.008 * L, 6, 4); n.translate(0.495 * L, 0.012 * L, sd * 0.008 * L); parts.push(uvAt(n, 0.99, 0.45)); // nostrils at the tip
    for (const [s, len] of [[0.74, 0.13], [0.5, 0.15]]) { const l = new THREE.CapsuleGeometry(0.013 * L, len * L, 3, 8); l.scale(1, 1, 0.7); l.rotateZ(Math.PI / 2 - 0.12); l.rotateY(sd * 0.18); l.translate((s - 0.5 - len * 0.45) * L, -0.025 * L, sd * (s > 0.6 ? 0.07 : 0.078) * L); parts.push(uvAt(l, s, 0.2)); } } // legs folded back while swimming
  return merge(parts);
}
function crocTex() {
  return bodyTex(512, 128, (x, W, H, Y) => { const r = rng(81); x.fillStyle = '#3e4232'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#cfc6a4'; for (const v of [0, 1]) { x.beginPath(); x.ellipse(W * 0.55, Y(v), W * 0.5, H * 0.14, 0, 0, TAU); x.fill(); } // pale belly
    x.fillStyle = 'rgba(20,22,14,0.55)'; for (let i = 0; i < 12; i++) { const u = W * (0.03 + i * 0.04); x.fillRect(u, Y(0.75), W * 0.016, Y(0.25) - Y(0.75)); } // dark bands on the tail
    for (let i = 0; i < 700; i++) { const u = r() * W, v = 0.2 + r() * 0.6; x.fillStyle = r() < 0.5 ? 'rgba(18,20,12,0.4)' : 'rgba(120,118,80,0.35)'; x.fillRect(u, Y(v), 3 + r() * 4, 2 + r() * 3); } // scales
    x.fillStyle = '#e8c840'; for (const v of [0.4, 0.6]) { x.beginPath(); x.arc(W * 0.87, Y(v), 2, 0, TAU); x.fill(); } });
}
function mudskipperGeo(L = 0.13) {
  const st = [[0, 0.01, 0.035, 0], [0.3, 0.05, 0.065, 0], [0.6, 0.09, 0.085, 0.005], [0.8, 0.11, 0.095, 0.01], [0.95, 0.09, 0.07, 0.005], [1, 0.04, 0.03, 0]].map(([s, w, h, y]) => [s, w * L, h * L, y * L]);
  const parts = [loftBody(st, L, 10, 16)];
  parts.push(finGeo([[0.05 * L, 0.08 * L], [0.12 * L, 0.26 * L], [0.2 * L, 0.08 * L]])); // the tall first dorsal fin, like a sail
  parts.push(finGeo([[-0.3 * L, 0.05 * L], [-0.25 * L, 0.13 * L], [0.0, 0.12 * L], [0.02 * L, 0.07 * L]]));
  parts.push(finGeo([[-0.5 * L, 0], [-0.62 * L, 0.06 * L], [-0.62 * L, -0.05 * L]]));
  for (const sd of [-1, 1]) { parts.push(finGeo([[0.22 * L, 0], [0.32 * L, -0.12 * L], [0.18 * L, -0.12 * L]], 0, new THREE.Matrix4().makeRotationX(sd * 0.7).premultiply(new THREE.Matrix4().makeTranslation(0, -0.03 * L, sd * 0.08 * L)))); // pectoral fins: its "arms"
    const e = new THREE.SphereGeometry(0.045 * L, 8, 6); e.translate(0.36 * L, 0.11 * L, sd * 0.035 * L); const n = e.attributes.position.count, a = new Float32Array(n * 2).fill(0.02); e.setAttribute('uv', new THREE.BufferAttribute(a, 2)); parts.push(e); } // eyes on top
  return merge(parts);
}
function mudskipperTex() {
  return bodyTex(128, 64, (x, W, H, Y) => { const r = rng(83); x.fillStyle = '#7a7056'; x.fillRect(0, 0, W, H); x.fillStyle = '#b8ae90'; x.fillRect(0, Y(0.12), W, Y(0) - Y(0.12)); x.fillRect(0, Y(1), W, Y(0.88) - Y(1));
    for (let i = 0; i < 70; i++) { x.fillStyle = r() < 0.6 ? 'rgba(70,170,230,0.85)' : 'rgba(30,26,18,0.5)'; x.beginPath(); x.arc(r() * W, Y(0.2 + r() * 0.6), 0.8 + r() * 1.2, 0, TAU); x.fill(); }
    x.fillStyle = '#1a1a14'; x.fillRect(0, 0, 3, 3); });
}
function horseshoeGeo(S = 0.3) {
  const shell = new THREE.SphereGeometry(S * 0.5, 22, 10, 0, TAU, 0, Math.PI / 2); shell.scale(1, 0.34, 1.05); shell.translate(S * 0.12, 0, 0);
  const abd = new THREE.SphereGeometry(S * 0.28, 14, 6, 0, TAU, 0, Math.PI / 2); abd.scale(1, 0.32, 0.9); abd.translate(-S * 0.3, 0, 0);
  const tail = new THREE.ConeGeometry(S * 0.025, S * 0.7, 6); tail.rotateZ(Math.PI / 2); tail.translate(-S * 0.88, S * 0.02, 0);
  return merge([shell, abd, tail]);
}
function fiddler(matBody, matClaw, big) {
  const g = new THREE.Group(); const S = 0.025;
  const body = new THREE.SphereGeometry(S, 12, 8); body.scale(1.5, 0.55, 1); const parts = [body];
  for (const sd of [-1, 1]) { for (let k = 0; k < 4; k++) { const l = new THREE.CylinderGeometry(0.0025, 0.0018, S * 1.6, 4); l.rotateX(sd * 1.1); l.translate((k - 1.5) * S * 0.45, -S * 0.25, sd * S * 1.25); parts.push(l); }
    const st = new THREE.CylinderGeometry(0.0015, 0.0015, S * 0.8, 4); st.translate(S * 0.9, S * 0.55, sd * S * 0.35); parts.push(st); const ey = new THREE.SphereGeometry(0.003, 5, 4); ey.translate(S * 0.9, S * 0.95, sd * S * 0.35); parts.push(ey); }
  const small = new THREE.SphereGeometry(S * 0.3, 6, 4); small.scale(1.4, 0.6, 0.6); small.translate(S * 1.3, -S * 0.1, -big * S * 0.9); parts.push(small);
  g.add(new THREE.Mesh(merge(parts), matBody));
  const arm = new THREE.Group(); arm.position.set(S * 0.9, 0, big * S * 0.95); const claw = new THREE.SphereGeometry(S * 0.9, 10, 6); claw.scale(1.6, 0.8, 0.55); claw.translate(S * 1.1, S * 0.2, 0);
  const finger = new THREE.ConeGeometry(S * 0.25, S * 1.6, 5); finger.rotateZ(-Math.PI / 2); finger.translate(S * 2.4, S * 0.05, 0); arm.add(new THREE.Mesh(merge([claw, finger]), matClaw)); g.add(arm);
  g.userData.arm = arm; return g;
}

export async function mangrove(ctx) {
  const P0 = base('mangrove', 'mangrove'); P0.roam = 1; const r = rng(131); const Qm = ctx.q;
  P0.finds = ['mangrove', 'breathingroots', 'mudskipper', 'archerfish', 'mullet', 'fiddler', 'horseshoe', 'mudcrab', 'crocodile', 'sundari', 'nypa'];
  // a channel 2.3 m deep between mud banks: the bank ahead comes up out of the water at z ≈ −10.5, the side banks near x = ±12
  const floor = P0.floor = (x, z) => -2.3 + fbm(x * 0.12, 4.1, z * 0.12, 3) * 0.22 + 2.6 * sstep(7, 11.5, -z) + 2.4 * sstep(9, 15, Math.abs(x));
  P0.keepIn = (p) => { if (p.z < -9.2) p.z = -9.2; if (Math.abs(p.x) > 11.5) p.x = Math.sign(p.x) * 11.5; // stay in the water: back off wherever the mud comes up too far (the corners too)
    for (let i = 0; i < 30 && floor(p.x, p.z) > -0.95; i++) { p.x *= 0.92; p.z += (2 - p.z) * 0.08; } };
  const bark = tex('bark', barkTex);
  // ---- red mangrove trees: trunks rising out of the water, prop roots arching down into the mud
  const rootGeo = [], trunkGeo = [], trees = [];
  const spots = [[-4.2, -3], [4.8, -5.5], [-7.5, 2.5], [7.2, 2], [-2, -8.6], [3, -9.4], [-8.8, -6.5], [9.2, -7.5], [-10.5, 0], [10.6, -1.5], [0.5, -11.5], [-5.5, -11], [6.5, -11.2], [-11, 5.5], [11, 6]];
  for (const [tx, tz] of spots.slice(0, [9, 12, 15][Qm])) {
    const t0 = 0.9 + r() * 0.5; trees.push([tx, tz]);
    const tr = new THREE.CylinderGeometry(0.13, 0.19, 7, 9, 1, true); tr.translate(tx, t0 + 3.5, tz); trunkGeo.push(tr);
    const n = 9 + Math.floor(r() * 5);
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU + r() * 0.5, d = 1.1 + r() * 1.6, y0 = t0 + 0.2 + r() * 1.2; const dx = Math.cos(a) * d, dz = Math.sin(a) * d;
      const fy = floor(tx + dx, tz + dz) - 0.2; const c = new THREE.CatmullRomCurve3([V(tx + dx * 0.05, y0, tz + dz * 0.05), V(tx + dx * 0.35, y0 + 0.2, tz + dz * 0.35), V(tx + dx * 0.72, (y0 + fy) * 0.5 + 0.25, tz + dz * 0.72), V(tx + dx * 0.95, fy + 0.25, tz + dz * 0.95), V(tx + dx, fy, tz + dz)]);
      rootGeo.push(new THREE.TubeGeometry(c, 18, 0.03 + r() * 0.02, 6)); }
  }
  // the roots under water are crusted with barnacles and oysters near the surface and furry with algae lower down
  const roots = merge(rootGeo); { const p = roots.attributes.position, col = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const y = p.getY(i); let c = [1, 1, 1];
    if (y < 0.25 && y > -0.35) c = [1.45, 1.4, 1.3]; else if (y <= -0.35) c = [0.7, 0.85, 0.6]; col.set(c.map((v) => v * (0.9 + 0.2 * Math.sin(i * 1.7))), i * 3); } roots.setAttribute('color', new THREE.BufferAttribute(col, 3)); }
  const rootMat = uwMat({ map: bark, caus: 0.5, vertexColors: true }); P0.add(new THREE.Mesh(roots, rootMat));
  P0.add(new THREE.Mesh(merge(trunkGeo), uwMat({ map: bark, caus: 0.2, color: 0x5a4c40 })));
  for (const [tx, tz] of trees.filter((t, i) => i % 3 === 0)) { const o = new THREE.Object3D(); o.position.set(tx, -0.8, tz); P0.add(o); P0.animal('mangrove', o, 1.2); }
  // ---- grey mangrove breathing roots: pencils of root sticking up out of the mud, thickest towards the banks
  const M = new THREE.Matrix4(), Qq = new THREE.Quaternion(), E = new THREE.Euler();
  const pnGeo = new THREE.ConeGeometry(0.012, 1, 5, 1, true); pnGeo.translate(0, 0.5, 0);
  const nP = [260, 420, 650][Qm]; const pn = new THREE.InstancedMesh(pnGeo, uwMat({ map: bark, caus: 0.5, color: 0xa89878 }), nP); let k = 0;
  const pnCentres = [[-6, -7], [5, -7.5], [-9, -2], [8.5, -3], [0, -9]];
  for (let i = 0; i < nP; i++) { const c = pnCentres[i % pnCentres.length]; const x = c[0] + (r() - 0.5) * 6, z = c[1] + (r() - 0.5) * 4; const h = 0.12 + r() * 0.22;
    Qq.setFromEuler(E.set((r() - 0.5) * 0.25, 0, (r() - 0.5) * 0.25)); M.compose(V(x, floor(x, z) - 0.02, z), Qq, V(1 + r() * 0.5, h, 1 + r() * 0.5)); pn.setMatrixAt(k, M); pn.setColorAt(k, new THREE.Color().setScalar(0.75 + r() * 0.45)); k++; }
  pn.computeBoundingSphere(); P0.add(pn);
  for (const [x, z] of pnCentres.slice(0, 3)) { const o = new THREE.Object3D(); o.position.set(x, floor(x, z) + 0.15, z); P0.add(o); P0.animal('breathingroots', o, 1.4); }
  // ---- Sundari trees (Heritiera fomes) on the banks, with short peg roots in the mud round them
  { const tg = [], cg = [], pg = []; const lt0 = tex('mleaf', leafTex); const sun = [[-12.6, -8.5], [12.9, -9.6], [-3.2, -13.2]];
    for (const [x, z] of sun) { const y0 = floor(x, z) - 0.2; const tr = new THREE.CylinderGeometry(0.16, 0.32, 9, 9, 1, true); tr.translate(x, y0 + 4.5, z); tg.push(tr);
      for (let k = 0; k < 7; k++) { const a = r() * TAU, d = r() * 1.4; const b = new THREE.IcosahedronGeometry(1.1 + r() * 0.6, 1); b.scale(1, 0.6, 1); b.translate(x + Math.cos(a) * d, y0 + 8.4 + r() * 1.4, z + Math.sin(a) * d); cg.push(b); }
      for (let k = 0; k < 40; k++) { const a = r() * TAU, d = 0.5 + r() * 2.2; const c = new THREE.ConeGeometry(0.02, 0.18 + r() * 0.15, 5); const px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; c.translate(px, floor(px, pz) + 0.08, pz); pg.push(c); }
      const o = new THREE.Object3D(); o.position.set(x, Math.max(y0 + 1.2, -0.4), z); P0.add(o); P0.animal('sundari', o, 1.6); }
    P0.add(new THREE.Mesh(merge(tg.concat(pg)), uwMat({ map: bark, caus: 0.3, color: 0x6a5a48 })));
    P0.add(new THREE.Mesh(merge(cg), uwMat({ map: lt0, caus: 0, color: 0x3e6a2e, side: THREE.DoubleSide }))); }
  // ---- Nipa palms (Nypa fruticans): no trunk above ground, huge feather leaves rising straight from the mud at the water's edge
  { const fg = [], lg = []; const nip = [[-9.6, -9.6], [9.9, -9.0], [11.6, 3.6]];
    for (const [x, z] of nip) { const y0 = Math.max(floor(x, z), -0.3);
      for (let f = 0; f < 9; f++) { const a = (f / 9) * TAU + r() * 0.3, L = 4.5 + r() * 2.5, lean = 0.35 + r() * 0.25; const pts = []; for (let k = 0; k <= 8; k++) { const t = k / 8; pts.push(V(x + Math.cos(a) * L * lean * t * t, y0 + L * t * (1 - lean * 0.5 * t), z + Math.sin(a) * L * lean * t * t)); }
        const cur = new THREE.CatmullRomCurve3(pts); fg.push(new THREE.TubeGeometry(cur, 12, 0.035, 5));
        for (let k = 3; k < 30; k++) { const t = k / 30, p = cur.getPoint(t), T = cur.getTangent(t); const side = V(-Math.sin(a), 0, Math.cos(a)); for (const sd of [-1, 1]) { const len = 0.7 * Math.sin(Math.PI * t) + 0.2; const q = p.clone().addScaledVector(side, sd * len).addScaledVector(V(0, -1, 0), 0.15 * len);
            const g = new THREE.BufferGeometry(); const w = 0.04; g.setAttribute('position', new THREE.Float32BufferAttribute([p.x, p.y, p.z, q.x, q.y + w, q.z, q.x, q.y - w, q.z, p.x + T.x * 0.06, p.y + T.y * 0.06, p.z + T.z * 0.06], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0.5, 1, 0.6, 1, 0.4, 0, 0.55], 2)); g.setIndex([0, 1, 2, 0, 3, 1]); g.computeVertexNormals(); lg.push(g); } } }
      const o = new THREE.Object3D(); o.position.set(x, y0 + 0.6, z); P0.add(o); P0.animal('nypa', o, 1.4); }
    P0.add(new THREE.Mesh(merge(fg), uwMat({ map: bark, caus: 0.2, color: 0x6a7a3a })));
    P0.add(new THREE.Mesh(merge(lg), uwMat({ color: 0x4a7a32, caus: 0, side: THREE.DoubleSide }))); }
  // ---- fallen leaves on the mud and floating on the surface
  const lt = tex('mleaf', leafTex); const leafGeo = new THREE.PlaneGeometry(0.05, 0.1); leafGeo.rotateX(-Math.PI / 2);
  const nL = [150, 240, 360][Qm]; const lit = new THREE.InstancedMesh(leafGeo, uwMat({ map: lt, alphaTest: 0.5, side: THREE.DoubleSide, caus: 0.25 }), nL);
  for (let i = 0; i < nL; i++) { const x = (r() - 0.5) * 22, z = 6 - r() * 16; Qq.setFromEuler(E.set((r() - 0.5) * 0.3, r() * TAU, (r() - 0.5) * 0.3)); M.compose(V(x, floor(x, z) + 0.01, z), Qq, V(1, 1, 1)); lit.setMatrixAt(i, M); lit.setColorAt(i, new THREE.Color().setHSL(0.07 + r() * 0.05, 0.5, 0.1 + r() * 0.12)); }
  lit.computeBoundingSphere(); P0.add(lit);
  const nF = [50, 80, 120][Qm]; const flo = new THREE.InstancedMesh(leafGeo, uwMat({ map: lt, alphaTest: 0.5, side: THREE.DoubleSide, caus: 0 }), nF); const fl = [];
  for (let i = 0; i < nF; i++) fl.push([(r() - 0.5) * 22, 6 - r() * 16, r() * TAU, r() * 10]);
  const placeFloat = (t) => { fl.forEach(([x, z, a, ph], i) => { Qq.setFromEuler(E.set(0, a + Math.sin(t * 0.1 + ph) * 0.3, 0)); M.compose(V(x + Math.sin(t * 0.05 + ph) * 0.4, -0.01, z), Qq, V(1, 1, 1)); flo.setMatrixAt(i, M); }); flo.instanceMatrix.needsUpdate = true; };
  for (let i = 0; i < nF; i++) flo.setColorAt(i, new THREE.Color().setHSL(0.16 + r() * 0.06, 0.4, 0.08 + r() * 0.1)); placeFloat(0); flo.computeBoundingSphere(); P0.add(flo);
  let ft = 0; P0.ticks.push((dt) => { ft += dt; if (Math.floor(ft * 10) !== Math.floor((ft - dt) * 10)) placeFloat(ft); });
  // ---- the mud
  P0.add(P.seabed({ size: 90, seg: [60, 90, 120][Qm], height: floor, map: P.deepTex('mud'), tint: 0x9c8a66, ripple: 0.15, repeat: 34 }).mesh);
  // ---- animals
  // mudskippers resting at the water's edge, now and then skipping a step on their fins
  const msGeo = mudskipperGeo(0.13), msTex = tex('mudsk', mudskipperTex); const edgeZ = (x) => { for (let z = -8; z > -14; z -= 0.05) if (floor(x, z) > -0.03) return z; return -10.5; };
  for (let i = 0; i < [4, 6, 8][Qm]; i++) { const m = creature(msGeo, { map: msTex, motion: 'swim', amp: 0.04, rate: 0.6 }); let x = -5 + i * 1.5 + (r() - 0.5) * 0.8, z = edgeZ(x) + (r() - 0.5) * 0.3; let a = -Math.PI / 2 + (r() - 0.5) * 2.5, hop = -1, wait = 1 + r() * 5, x0 = x, z0 = z;
    m.position.set(x, floor(x, z), z); m.rotation.y = a; P0.add(m); P0.animal('mudskipper', m, 0.15, 0.03);
    P0.ticks.push((dt) => { m.tick(dt * (hop >= 0 ? 4 : 0.3)); if (hop < 0) { wait -= dt; if (wait < 0) { hop = 0; x0 = m.position.x; z0 = m.position.z; const tx = x0 + Math.cos(a) * 0.22, tz = z0 - Math.sin(a) * 0.22; const fy = floor(tx, tz); if (fy < -0.2 || fy > 0.3) a += Math.PI * (0.6 + r() * 0.8); m.rotation.y = a; } return; }
      hop += dt / 0.35; const t = Math.min(1, hop); const x1 = x0 + Math.cos(a) * 0.22 * t, z1 = z0 - Math.sin(a) * 0.22 * t; m.position.set(x1, floor(x1, z1) + Math.sin(t * Math.PI) * 0.1, z1); if (hop >= 1) { hop = -1; wait = 2 + r() * 6; } }); }
  // fiddler crabs on the wet mud just out of the water, waving their one big claw
  const fb = uwMat({ color: 0x4e5866, caus: 0.3 }), fc = uwMat({ color: 0xe8702a, caus: 0.3, emissive: 0x2a0c00 });
  for (let i = 0; i < [4, 6, 8][Qm]; i++) { const big = i % 2 ? 1 : -1; const f = fiddler(fb, fc, big); const x = -4.5 + i * 1.3 + (r() - 0.5) * 0.6; let z = edgeZ(x) + 0.05 + r() * 0.2; f.position.set(x, floor(x, z) + 0.012, z); f.rotation.y = -Math.PI / 2 + (r() - 0.5) * 1.2; P0.add(f); P0.animal('fiddler', f, 0.12, 0.02);
    const ph = r() * 10; P0.ticks.push(() => { const t = performance.now() / 1000 + ph; const w = Math.max(0, Math.sin(t * 1.6)); f.userData.arm.rotation.z = w * 0.9; f.userData.arm.rotation.x = big * w * 0.2; }); }
  // archerfish just under the surface; every few seconds one shoots a jet of water at an insect above
  const afTex = tex('archer', () => bodyTex(256, 64, (x, W, H, Y) => { const g = x.createLinearGradient(0, Y(1), 0, Y(0)); g.addColorStop(0, '#d8dcd2'); g.addColorStop(0.5, '#9aa294'); g.addColorStop(1, '#d8dcd2'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.fillStyle = 'rgba(14,16,12,0.9)'; for (const u of [0.26, 0.42, 0.56, 0.7, 0.83]) { x.beginPath(); x.ellipse(W * u, Y(0.5), W * 0.028, (Y(0.32) - Y(0.68)) * 0.5, 0, 0, TAU); x.fill(); } }));
  const jetMat = new THREE.MeshBasicMaterial({ color: 0xe8f4ff, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }); const jetGeo = new THREE.CylinderGeometry(0.003, 0.007, 1, 6, 1, true); jetGeo.translate(0, 0.5, 0);
  for (let i = 0; i < [2, 3, 4][Qm]; i++) { const fsh = creature(P.fishGeo('deep', 0.2), { map: afTex, motion: 'swim', amp: 0.07, rate: 1.0 }); P0.add(fsh);
    P0.ticks.push(wander(fsh, { box: [-4 + i * 2, -1 + i * 2, -0.38, -0.14, -6, -1], speed: 0.25, seed: 140 + i, turn: 0.6 })); P0.animal('archerfish', fsh, 0.18);
    const jet = new THREE.Mesh(jetGeo, jetMat); jet.visible = false; P0.add(jet); let next = 3 + r() * 6, on = 0;
    P0.ticks.push((dt) => { next -= dt; if (next < 0) { next = 5 + r() * 7; on = 0.3; } if (on > 0) { on -= dt; const h = fsh.localToWorld(V(0.1, 0.015, 0)), fwd = fsh.localToWorld(V(1, 0, 0)).sub(fsh.getWorldPosition(V(0, 0, 0))).setY(0).normalize();
      jet.position.copy(h); jet.quaternion.setFromUnitVectors(V(0, 1, 0), V(fwd.x * 0.45, 1, fwd.z * 0.45).normalize()); jet.scale.set(1, 1.4 * Math.min(1, (0.3 - on) / 0.08), 1); jet.visible = true; } else jet.visible = false; }); }
  // young grey mullet in a shoal among the roots
  school(P0, 'mullet', { geo: P.fishGeo('slim', 0.12), map: tex('mullet', () => P.fishTex('sardine')), n: [30, 45, 70][Qm], centre: V(-2, -1.3, -3), path: (t) => V(Math.sin(t * 0.09) * 3, Math.sin(t * 0.3) * 0.25, Math.cos(t * 0.07) * 2), shape: [1.8, 0.4, 1.2], speed: 0.4, avoid: 1.2, len: 0.12, size: [0.8, 1.3] });
  // a horseshoe crab and a mud crab working over the mud
  const hc = creature(horseshoeGeo(0.32), { map: tex('hshoe', () => canvasTex(128, 128, (x, W, H) => { const g = x.createRadialGradient(W / 2, H / 2, 4, W / 2, H / 2, W * 0.6); g.addColorStop(0, '#7a6440'); g.addColorStop(1, '#3e3020'); x.fillStyle = g; x.fillRect(0, 0, W, H); })), motion: 'swim', amp: 0.01, rate: 0.2 });
  P0.add(hc); P0.ticks.push(crawl(hc, { box: [-2, 3, -2.3, -2.29, -4, 1], speed: 0.05, floor, above: 0.01, seed: 151, turn: 0.3 })); P0.animal('horseshoe', hc, 0.25, 0.04);
  const mc = scan('crab', { face: [1, -0.3], k: 1.2, onLoad: (h, m) => m.traverse((q) => { for (const mm of [].concat(q.material || [])) if (mm && mm.color) mm.color.multiply(new THREE.Color(0x6a7a52)); }) });
  P0.add(mc); P0.ticks.push(crawl(mc, { box: [2, 5, -2.3, -2.29, -7, -3], speed: 0.06, floor, above: 0.0, seed: 152, turn: 0.4 })); P0.animal('mudcrab', mc, 0.22, 0.05);
  // a saltwater crocodile cruising the channel with only its eyes, nostrils and back at the surface
  const cr = scan('crocodile', { play: true, centreY: true, len: 4.2 }); cr.userData.speed = 0.8; P0.add(cr); // an animator's model of a Nile crocodile (a close relative), with its own swimming
  P0.ticks.push(cruise(cr, { c: V(0.5, -0.2, -3.5), rx: 7, rz: 3.8, speed: 0.45, bob: 0.03, a0: 2.2 })); P0.animal('crocodile', cr, 1.6, 0);
  P0.start = { p: V(0, -1.1, 6), yaw: 0, pitch: -0.08 }; P0.bounds = { r: 22, top: -0.3, bottom: -1.7 };
  return P0;
}
