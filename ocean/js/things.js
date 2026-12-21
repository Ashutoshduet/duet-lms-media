// DUET Ocean Lab 360 · things in the sea that are not alive: shipwrecks, cannons, anchors, treasure, jars, sunken ruins,
// stone anchors and the skeleton of a whale fall. All built in code at real size (metres), drawn with the water material.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { uwMat } from './water.js';
import { canvasTex, rng, fbm, TAU } from './proc.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ni = (g) => { const q = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k); if (!q.attributes.uv) q.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2)); return q; };
export const merge = (parts) => { const g = mergeGeometries(parts.map(ni)); g.computeBoundingBox(); g.computeBoundingSphere(); return g; };
const place = (g, p, r = [0, 0, 0], s = 1) => { const m = new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), typeof s === 'number' ? V(s, s, s) : s); g.applyMatrix4(m); return g; };

// ----------------------------------------------------------------------------- textures
// old ship's timber: planks with seams and grain, grey-brown from the sea, crusted with white and green growth.
// holes: planks that have rotted away are left transparent (drawn with alphaTest), so the ribs show through.
export function woodTex(holes = 0, seed = 3) {
  return canvasTex(512, 512, (x, W, H) => {
    const r = rng(seed); const P = 16; // planks per texture height
    for (let i = 0; i < P; i++) { const l = 70 + r() * 30; x.fillStyle = `rgb(${l + 14},${l + 4},${l - 10})`; x.fillRect(0, i * H / P, W, H / P); }
    x.strokeStyle = 'rgba(40,30,20,0.25)'; x.lineWidth = 1; for (let i = 0; i < 260; i++) { const y = r() * H; x.beginPath(); x.moveTo(0, y); for (let u = 0; u <= W; u += 32) x.lineTo(u, y + Math.sin(u * 0.03 + i) * 1.5); x.stroke(); }
    x.fillStyle = 'rgba(20,14,10,0.85)'; for (let i = 0; i <= P; i++) x.fillRect(0, i * H / P - 1, W, 2);
    for (let i = 0; i < P; i++) { let u = r() * 120; while (u < W) { x.fillRect(u, i * H / P, 2, H / P); u += 120 + r() * 180; } }
    for (let i = 0; i < 260; i++) { const g = r() < 0.6; x.fillStyle = g ? `rgba(${120 + r() * 40},${150 + r() * 40},${110 + r() * 30},${0.25 + r() * 0.3})` : `rgba(230,226,214,${0.25 + r() * 0.35})`; x.beginPath(); x.ellipse(r() * W, r() * H, 3 + r() * 16, 2 + r() * 9, r() * 3, 0, TAU); x.fill(); }
    if (holes > 0) for (let i = 0; i < P; i++) { let u = r() * 200; while (u < W) { const len = 40 + r() * 180; if (r() < holes * (0.4 + i / P)) x.clearRect(u, i * H / P + 1, len, H / P - 1); u += len + 60 + r() * 200; } }
  }, { repeat: [1, 1] });
}
// rusted steel: orange-brown with dark runs, flakes of black hull paint, rows of portholes optional
export function rustTex(portholes = false, seed = 5) {
  return canvasTex(512, 512, (x, W, H) => {
    const r = rng(seed); const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#6a3e24'); g.addColorStop(0.5, '#5a3420'); g.addColorStop(1, '#4a2c1c'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 220; i++) { x.fillStyle = r() < 0.5 ? `rgba(20,14,12,${0.2 + r() * 0.4})` : `rgba(${150 + r() * 60},${80 + r() * 40},${30 + r() * 20},${0.2 + r() * 0.35})`; x.beginPath(); x.ellipse(r() * W, r() * H, 4 + r() * 30, 3 + r() * 14, r() * 3, 0, TAU); x.fill(); }
    x.strokeStyle = 'rgba(30,18,12,0.35)'; for (let i = 0; i < 140; i++) { const u = r() * W, y0 = r() * H; x.lineWidth = 1 + r() * 3; x.beginPath(); x.moveTo(u, y0); x.lineTo(u + (r() - 0.5) * 6, y0 + 20 + r() * 120); x.stroke(); }
    x.strokeStyle = 'rgba(20,12,8,0.5)'; x.lineWidth = 2; for (let v = 0; v < H; v += 64) { x.beginPath(); x.moveTo(0, v); x.lineTo(W, v); x.stroke(); } for (let u = 0; u < W; u += 128) { x.beginPath(); x.moveTo(u, 0); x.lineTo(u, H); x.stroke(); }
    if (portholes) for (const v of [0.3, 0.55]) for (let u = 24; u < W; u += 64) { x.fillStyle = '#0a0806'; x.beginPath(); x.arc(u, H * v, 9, 0, TAU); x.fill(); x.strokeStyle = 'rgba(160,110,60,0.7)'; x.lineWidth = 3; x.beginPath(); x.arc(u, H * v, 11, 0, TAU); x.stroke(); }
    for (let i = 0; i < 160; i++) { x.fillStyle = `rgba(225,220,205,${0.15 + r() * 0.3})`; x.beginPath(); x.arc(r() * W, r() * H, 1 + r() * 5, 0, TAU); x.fill(); }
  }, { repeat: [1, 1] });
}
// blue-and-white porcelain, as carried by trading ships from China
export function porcelainTex() {
  return canvasTex(128, 128, (x, W, H) => {
    x.fillStyle = '#eef0ec'; x.fillRect(0, 0, W, H); x.strokeStyle = '#2a4a9a'; x.lineWidth = 3;
    for (const rr of [60, 52, 22]) { x.beginPath(); x.arc(64, 64, rr, 0, TAU); x.stroke(); }
    x.lineWidth = 2; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; x.beginPath(); x.ellipse(64 + Math.cos(a) * 37, 64 + Math.sin(a) * 37, 9, 4, a, 0, TAU); x.stroke(); }
    x.fillStyle = 'rgba(120,140,110,0.35)'; const r = rng(2); for (let i = 0; i < 40; i++) { x.beginPath(); x.arc(r() * W, r() * H, 1 + r() * 4, 0, TAU); x.fill(); }
  });
}
// orange bacterial fuzz and bone-eating worms on whale bones
function boneTex() {
  return canvasTex(256, 128, (x, W, H) => {
    x.fillStyle = '#d8d0bc'; x.fillRect(0, 0, W, H); const r = rng(8);
    for (let i = 0; i < 220; i++) { x.fillStyle = r() < 0.35 ? `rgba(${160 + r() * 40},${70 + r() * 30},${50 + r() * 20},${0.2 + r() * 0.3})` : r() < 0.5 ? `rgba(120,110,90,${0.2 + r() * 0.3})` : `rgba(250,250,245,${0.3 + r() * 0.4})`; x.beginPath(); x.arc(r() * W, r() * H, 1 + r() * 4, 0, TAU); x.fill(); }
  }, { repeat: [1, 1] });
}

// ----------------------------------------------------------------------------- a wooden sailing ship (a galleon or an East Indiaman), lying broken on the sand
// x along the ship (stern −L/2, bow +L/2), y up, z across. Returns a Group; the caller sinks it into the sand.
export function galleonWreck(L = 26, seed = 4) {
  const r = rng(seed), B = L * 0.27, Hh = L * 0.2; const grp = new THREE.Group();
  const halfBeam = (s) => B / 2 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.18 + s * 0.85)), 0.7) * (s > 0.85 ? 1 - (s - 0.85) * 3.5 : 1);
  const sheer = (s) => Hh * (0.75 + 0.35 * Math.pow(1 - s, 3) + 0.25 * Math.pow(s, 4)); // the deck rises at the stern castle and the bow
  const section = (s, t) => { const w = Math.max(0.15, halfBeam(s)), h = sheer(s), ph = t * Math.PI / 2; return [w * Math.pow(Math.sin(ph), 0.75), -h * 0.62 + h * (1 - Math.cos(ph)) * 1.0]; };
  // the planking: both sides, with a collapsed stretch on the starboard side amidships
  const NS = 44, NT = 14, pos = [], uv = [];
  const arc = (s, t) => { let d = 0, p = section(s, 0); for (let i = 1; i <= Math.round(t * NT); i++) { const q = section(s, i / NT); d += Math.hypot(q[0] - p[0], q[1] - p[1]); p = q; } return d; };
  for (const sd of [-1, 1]) for (let i = 0; i < NS; i++) for (let j = 0; j < NT; j++) {
    const s0 = i / NS, s1 = (i + 1) / NS, t0 = j / NT, t1 = (j + 1) / NT;
    if (sd > 0 && t0 > 0.62 && s0 > 0.32 && s1 < 0.72) continue; // fallen away
    if (sd > 0 && t0 > 0.82 && s0 > 0.2 && s1 < 0.85) continue;
    const q = [[s0, t0], [s1, t0], [s1, t1], [s0, t1]].map(([s, t]) => { const [z, y] = section(s, t); return [(s - 0.5) * L, y, z * sd, (s - 0.5) * L / 4, arc(s, t) / 2]; });
    const tri = sd > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]; for (const k of tri) { pos.push(q[k][0], q[k][1], q[k][2]); uv.push(q[k][3], q[k][4]); }
  }
  const hull = new THREE.BufferGeometry(); hull.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); hull.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); hull.computeVertexNormals();
  const holeTex = woodTex(0.2, seed); holeTex.wrapS = holeTex.wrapT = THREE.RepeatWrapping;
  grp.add(new THREE.Mesh(hull, uwMat({ map: holeTex, side: THREE.DoubleSide, alphaTest: 0.5, caus: 0.8 })));
  // ribs (frames) every 0.9 m, the keel, stem and stern posts, a few deck beams, the broken masts
  const wood = woodTex(0, seed + 1); wood.wrapS = wood.wrapT = THREE.RepeatWrapping; const parts = [];
  for (let s = 0.06; s < 0.95; s += 0.9 / L) { for (const sd of [-1, 1]) { if (sd > 0 && s > 0.32 && s < 0.72 && r() < 0.35) continue; const pts = []; const tMax = sd > 0 && s > 0.32 && s < 0.72 ? 0.7 + r() * 0.28 : 0.98; for (let k = 0; k <= 10; k++) { const [z, y] = section(s, k / 10 * tMax); pts.push(V((s - 0.5) * L, y, z * sd * 0.97)); }
    parts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.09, 5, false)); } }
  parts.push(place(new THREE.BoxGeometry(L * 0.96, 0.35, 0.4), V(0, -sheer(0.5) * 0.62 - 0.1, 0)));
  parts.push(place(new THREE.BoxGeometry(0.4, Hh * 1.05, 0.4), V(L * 0.47, -Hh * 0.1, 0), [0, 0, -0.35]));
  parts.push(place(new THREE.BoxGeometry(0.45, Hh * 1.1, 0.45), V(-L * 0.49, 0, 0)));
  for (let s = 0.05; s < 0.25; s += 0.04) { const [z, y] = section(s, 1); parts.push(place(new THREE.BoxGeometry(0.3, 0.25, z * 2), V((s - 0.5) * L, y - 0.15, 0))); } // stern deck beams
  for (let i = 0; i < 10; i++) { const s = 0.06 + i * 0.016; const [z, y] = section(s, 1); parts.push(place(new THREE.BoxGeometry(0.6, 0.06, z * 2 * (0.4 + r() * 0.6)), V((s - 0.5) * L, y, (r() - 0.5) * z * 0.6))); } // deck planks left at the stern
  parts.push(place(new THREE.CylinderGeometry(0.28, 0.33, 3.2, 10), V(L * 0.05, -Hh * 0.35 + 1.4, 0), [0.15, 0, 0.25])); // main mast stump
  parts.push(place(new THREE.CylinderGeometry(0.22, 0.3, L * 0.62, 10), V(L * 0.12, -Hh * 0.62 + 0.15, B * 0.95), [Math.PI / 2, 0.55, 0])); // the fallen mainmast on the sand
  parts.push(place(new THREE.CylinderGeometry(0.12, 0.14, L * 0.4, 8), V(L * 0.25, -Hh * 0.62 + 0.2, B * 1.25), [Math.PI / 2, -0.3, 0])); // a yard
  grp.add(new THREE.Mesh(merge(parts), uwMat({ map: wood, caus: 0.8 })));
  grp.userData.size = V(L, Hh, B); grp.userData.section = section; grp.userData.L = L;
  return grp;
}

// ----------------------------------------------------------------------------- cannons, anchors, treasure, jars, barrels, plates
export function cannonGeo(Lc = 2.4) {
  const p = [[0, 0], [0.16, 0], [0.18, 0.05], [0.17, 0.12], [0.2, 0.14], [0.19, 0.3], [0.16, 0.34], [0.165, 0.38], [0.14, 0.75], [0.125, 0.92], [0.14, 0.95], [0.14, 1.0], [0.08, 1.0], [0.07, 0.97]].map(([rr, y]) => new THREE.Vector2(rr * Lc / 2.4 + 0.001, y * Lc));
  const barrel = new THREE.LatheGeometry(p, 16); const knob = place(new THREE.SphereGeometry(0.08 * Lc / 2.4, 8, 6), V(0, -0.06 * Lc, 0));
  const trun = place(new THREE.CylinderGeometry(0.06, 0.06, 0.5 * Lc / 2.4, 8), V(0, 0.42 * Lc, 0), [Math.PI / 2, 0, 0]);
  return place(merge([barrel, knob, trun]), V(-Lc / 2, 0, 0), [0, 0, -Math.PI / 2]); // lies along +x, muzzle at +x
}
export function anchorGeo(S = 3) {
  const parts = [];
  parts.push(place(new THREE.CylinderGeometry(0.07 * S / 3, 0.09 * S / 3, S, 8), V(0, S / 2, 0))); // shank
  parts.push(place(new THREE.TorusGeometry(0.22 * S / 3, 0.04 * S / 3, 6, 14), V(0, S + 0.18 * S / 3, 0))); // ring
  parts.push(place(new THREE.BoxGeometry(0.16 * S / 3, 0.16 * S / 3, S * 0.95), V(0, S * 0.88, 0))); // stock, across the arms
  const arm = new THREE.TorusGeometry(S * 0.33, 0.07 * S / 3, 6, 12, Math.PI * 0.42); arm.rotateZ(Math.PI * 1.29); arm.translate(0, S * 0.33, 0); parts.push(arm);
  for (const sd of [-1, 1]) { const f = new THREE.ConeGeometry(0.16 * S / 3, 0.4 * S / 3, 3); f.rotateZ(sd * 0.9 + Math.PI); f.scale(1, 1, 0.3); f.translate(sd * S * 0.3, S * 0.2, 0); parts.push(f); }
  return merge(parts);
}
export function chestGroup(open = 0.9, seed = 6) {
  const g = new THREE.Group(); const wood = woodTex(0, seed); const W = 0.95, D = 0.55, H = 0.5;
  const metal = uwMat({ color: 0x3a3028, caus: 0.6 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), uwMat({ map: wood, caus: 0.7 })); body.position.y = H / 2; g.add(body);
  const bands = merge([0.3, -0.3].map((u) => place(new THREE.BoxGeometry(0.06, H + 0.02, D + 0.02), V(u, H / 2, 0)))); g.add(new THREE.Mesh(bands, metal));
  const lidG = new THREE.CylinderGeometry(D / 2, D / 2, W, 16, 1, false, 0, Math.PI); lidG.rotateZ(Math.PI / 2); lidG.rotateX(-Math.PI / 2);
  const lid = new THREE.Group(); const lm = new THREE.Mesh(lidG, uwMat({ map: wood, caus: 0.7, side: THREE.DoubleSide })); lm.position.z = D / 2; lid.add(lm); lid.position.set(0, H, -D / 2); lid.rotation.x = -open; g.add(lid);
  // a heap of gold coins and a few gems spilling over the rim
  const coinG = new THREE.CylinderGeometry(0.017, 0.017, 0.004, 10); const r = rng(seed); const n = 240; const gold = uwMat({ color: 0xd8aa3a, emissive: 0x4a3000, caus: 1.2, lampMul: 1.6 });
  const coins = new THREE.InstancedMesh(coinG, gold, n); const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  for (let i = 0; i < n; i++) { const a = r() * TAU, d = Math.sqrt(r()); const x = Math.cos(a) * d * (W / 2 - 0.05), z = Math.sin(a) * d * (D / 2 - 0.05); const y = H - 0.02 + (1 - d * d) * 0.12 + r() * 0.02; Q.setFromEuler(E.set(r() - 0.5, r() * 3, r() - 0.5)); M.compose(V(x, y, z), Q, V(1, 1, 1)); coins.setMatrixAt(i, M); }
  coins.computeBoundingSphere(); g.add(coins);
  const gemG = new THREE.OctahedronGeometry(0.025, 0); for (const [c, x, z] of [[0xd02040, 0.1, 0.05], [0x20b060, -0.15, -0.04], [0x3060e0, 0.25, -0.1], [0xd02040, -0.3, 0.1]]) { const m = new THREE.Mesh(gemG, uwMat({ color: c, emissive: c, glow: 0.4, caus: 1.2 })); m.position.set(x, H + 0.1, z); m.rotation.set(0.5, x * 9, 0.3); g.add(m); }
  g.userData.size = V(W, H + 0.3, D);
  return g;
}
export function coinsAround(n, spread, floor, seed = 7) { // gold coins scattered on the sand round a wreck
  const r = rng(seed); const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.017, 0.017, 0.004, 10), uwMat({ color: 0xc89a30, emissive: 0x3a2400, caus: 1.2, lampMul: 1.6 }), n); const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  for (let i = 0; i < n; i++) { const a = r() * TAU, d = Math.pow(r(), 0.7) * spread; const x = Math.cos(a) * d, z = Math.sin(a) * d; Q.setFromEuler(E.set((r() - 0.5) * 0.6, r() * 3, (r() - 0.5) * 0.6)); M.compose(V(x, floor(x, z) + 0.004, z), Q, V(1, 1, 1)); im.setMatrixAt(i, M); }
  im.computeBoundingSphere(); return im;
}
export function amphoraGeo(Hh = 0.8) {
  const p = [[0.001, 0], [0.03, 0.02], [0.08, 0.12], [0.17, 0.35], [0.18, 0.5], [0.15, 0.68], [0.07, 0.8], [0.055, 0.92], [0.07, 0.95], [0.065, 1.0], [0.05, 1.0]].map(([rr, y]) => new THREE.Vector2(rr * Hh, y * Hh));
  const body = new THREE.LatheGeometry(p, 14);
  const parts = [body]; for (const sd of [-1, 1]) { const h = new THREE.TorusGeometry(0.08 * Hh, 0.015 * Hh, 5, 8, Math.PI); h.rotateZ(sd > 0 ? -Math.PI / 2 : Math.PI / 2); h.translate(sd * 0.07 * Hh, 0.86 * Hh, 0); parts.push(h); }
  return merge(parts);
}
export function barrelGeo(Hh = 1.0) {
  const p = []; for (let i = 0; i <= 10; i++) { const t = i / 10; p.push(new THREE.Vector2(0.28 * Hh + Math.sin(t * Math.PI) * 0.06 * Hh, t * Hh)); }
  const parts = [new THREE.LatheGeometry(p, 16), place(new THREE.CircleGeometry(0.28 * Hh, 16), V(0, Hh, 0), [-Math.PI / 2, 0, 0])];
  for (const t of [0.12, 0.35, 0.65, 0.88]) parts.push(place(new THREE.TorusGeometry(0.28 * Hh + Math.sin(t * Math.PI) * 0.06 * Hh + 0.005, 0.012, 4, 20), V(0, t * Hh, 0), [Math.PI / 2, 0, 0]));
  return merge(parts);
}
export const plateGeo = () => merge([new THREE.CylinderGeometry(0.12, 0.08, 0.025, 20)]);

// ----------------------------------------------------------------------------- the bow of a big steel ship (like the Titanic's, or a cargo steamer's)
// x: the stem at +x, the torn end at x = 0; y: up from the mud line; z: across. Returns a Group.
export function steelBow(L = 36, B = 22, Hh = 12, o = {}) {
  const grp = new THREE.Group(); const NS = 36, NY = 10, pos = [], uv = [];
  const hb = (s) => B / 2 * (1 - Math.pow(s, 2.4)) + 0.2; // half-beam: s = 0 at the break, 1 at the stem
  const top = (s) => Hh * (1 + 0.18 * s * s); // the deck sheers up towards the bow
  const pt = (s, v, sd) => [s * L, v * top(s), sd * hb(s) * (0.88 + 0.12 * v)];
  for (const sd of [-1, 1]) for (let i = 0; i < NS; i++) for (let j = 0; j < NY; j++) {
    const q = [[i / NS, j / NY], [(i + 1) / NS, j / NY], [(i + 1) / NS, (j + 1) / NY], [i / NS, (j + 1) / NY]].map(([s, v]) => [...pt(s, v, sd), s * L / 8, v * top(s) / 8]);
    const tri = sd > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]; for (const k of tri) { pos.push(q[k][0], q[k][1], q[k][2]); uv.push(q[k][3], q[k][4]); }
  }
  const sides = new THREE.BufferGeometry(); sides.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sides.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); sides.computeVertexNormals();
  const rust = rustTex(true, o.seed || 5); rust.wrapS = rust.wrapT = THREE.RepeatWrapping;
  grp.add(new THREE.Mesh(sides, uwMat({ map: rust, side: THREE.DoubleSide, caus: o.caus ?? 0, lampMul: 1.2 })));
  // the deck, its railings and a fallen mast; anchor in the hawse pipe
  const deckPos = [], deckUv = []; for (let i = 0; i < NS; i++) { const s0 = i / NS, s1 = (i + 1) / NS; const a = [s0 * L, top(s0), -hb(s0)], b = [s1 * L, top(s1), -hb(s1)], c = [s1 * L, top(s1), hb(s1)], d = [s0 * L, top(s0), hb(s0)];
    for (const p of [a, c, b, a, d, c]) { deckPos.push(...p); deckUv.push(p[0] / 8, p[2] / 8); } }
  const deck = new THREE.BufferGeometry(); deck.setAttribute('position', new THREE.Float32BufferAttribute(deckPos, 3)); deck.setAttribute('uv', new THREE.Float32BufferAttribute(deckUv, 2)); deck.computeVertexNormals();
  const deckTex = rustTex(false, (o.seed || 5) + 3); deckTex.wrapS = deckTex.wrapT = THREE.RepeatWrapping;
  grp.add(new THREE.Mesh(deck, uwMat({ map: deckTex, side: THREE.DoubleSide, caus: o.caus ?? 0 })));
  const rails = []; for (const sd of [-1, 1]) { const pts = []; for (let i = 2; i <= NS; i++) { const s = i / NS; pts.push(V(s * L, top(s) + 1.1, sd * hb(s) * 0.98)); } rails.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.05, 4, false));
    for (let i = 2; i <= NS; i += 1) { const s = i / NS; rails.push(place(new THREE.CylinderGeometry(0.035, 0.035, 1.1, 4), V(s * L, top(s) + 0.55, sd * hb(s) * 0.98))); } }
  rails.push(place(new THREE.CylinderGeometry(0.3, 0.4, 18, 10), V(L * 0.45, top(0.45) + 0.4, 1.5), [Math.PI / 2, 0.4, Math.PI / 2])); // the fallen foremast
  rails.push(place(new THREE.CylinderGeometry(0.9, 0.9, 2.5, 12), V(L * 0.55, top(0.55) + 1.2, -3))); // a capstan / winch housing
  rails.push(place(new THREE.CylinderGeometry(0.7, 0.7, 2.2, 12), V(L * 0.55, top(0.55) + 1.1, 3)));
  grp.add(new THREE.Mesh(merge(rails), uwMat({ color: 0x5a3a26, caus: o.caus ?? 0, lampMul: 1.2 })));
  const anc = new THREE.Mesh(anchorGeo(3.2), uwMat({ color: 0x3e2a1c, caus: o.caus ?? 0 })); anc.position.set(L * 0.86, top(0.86) * 0.55, hb(0.86) + 0.25); anc.rotation.set(0, 0, 0.1); grp.add(anc);
  // rusticles: icicles of rust hanging from every edge
  if (o.rusticles !== false) { const r = rng(9); const n = o.n || 260; const im = new THREE.InstancedMesh(new THREE.ConeGeometry(0.09, 1, 5), uwMat({ color: 0x9a4a22, caus: 0, lampMul: 1.3 }), n); const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
    for (let i = 0; i < n; i++) { const s = 0.05 + r() * 0.9, sd = r() < 0.5 ? -1 : 1, v = r() < 0.5 ? 1 : 0.3 + r() * 0.4; const len = 0.3 + r() * 1.4; Q.setFromEuler(E.set(Math.PI + (r() - 0.5) * 0.2, 0, (r() - 0.5) * 0.2)); M.compose(V(s * L, v * top(s) - len / 2, sd * (hb(s) * (0.88 + 0.12 * v) + 0.06)), Q, V(1 + r(), len, 1 + r())); im.setMatrixAt(i, M); }
    im.computeBoundingSphere(); grp.add(im); }
  grp.userData.top = top; grp.userData.hb = hb;
  return grp;
}
export function propellerGeo(R = 2.8) {
  const hub = new THREE.CylinderGeometry(0.45 * R / 2.8, 0.55 * R / 2.8, 1.2, 14); hub.rotateX(Math.PI / 2); const parts = [hub]; // hub along z
  for (let i = 0; i < 4; i++) { const sh = new THREE.Shape(); sh.moveTo(0, 0.3); sh.bezierCurveTo(0.9, 0.5, R * 0.43, R * 0.75, 0.25, R); sh.bezierCurveTo(-0.6, R * 0.8, -0.5, 0.6, 0, 0.3);
    const b = new THREE.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: false }); b.rotateY(0.5); b.rotateZ(i / 4 * TAU); parts.push(b); }
  const g = merge(parts); g.rotateY(Math.PI / 2); return g; // axis along x
}

// ----------------------------------------------------------------------------- sunken ruins: dressed stone blocks, steps, pillars, carved lintels; stone anchors
export function blockGeo(w = 1, h = 0.5, d = 0.6, seed = 1) {
  let g = new THREE.BoxGeometry(w, h, d, 3, 2, 2); g.deleteAttribute('normal'); g.deleteAttribute('uv'); g = mergeVertices(g);
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const n = fbm(x * 2 + seed, y * 2, z * 2, 2) * 0.06; p.setXYZ(i, x * (1 + n), y * (1 + n * 0.6), z * (1 + n)); }
  g.computeVertexNormals(); const uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) + p.getZ(i); uv[i * 2 + 1] = p.getY(i); } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}
export function pillarGeo(Hh = 3, R = 0.32, broken = 0) {
  const top = Hh * (1 - broken); const parts = [place(new THREE.BoxGeometry(R * 3, 0.3, R * 3), V(0, 0.15, 0)), place(new THREE.CylinderGeometry(R, R * 1.08, top - 0.3, 16, 4), V(0, 0.3 + (top - 0.3) / 2, 0))];
  for (let k = 0; k < 4; k++) parts.push(place(new THREE.TorusGeometry(R * 1.05, 0.03, 4, 16), V(0, 0.5 + k * (top - 0.6) / 4, 0), [Math.PI / 2, 0, 0])); // carved rings
  if (!broken) parts.push(place(new THREE.BoxGeometry(R * 2.8, 0.35, R * 2.8), V(0, Hh + 0.17, 0)));
  return merge(parts);
}
// a carved lintel: a frieze of lotus petals in relief, as on old temple stones
export function friezeTex() {
  return canvasTex(512, 128, (x, W, H) => {
    x.fillStyle = '#8a8070'; x.fillRect(0, 0, W, H); x.fillStyle = 'rgba(40,34,28,0.6)'; x.fillRect(0, 14, W, 4); x.fillRect(0, H - 18, W, 4);
    for (let u = 32; u < W; u += 64) { for (let k = -2; k <= 2; k++) { x.save(); x.translate(u, H * 0.75); x.rotate(k * 0.35); x.fillStyle = 'rgba(30,26,20,0.55)'; x.beginPath(); x.ellipse(1.5, -28, 7, 26, 0, 0, TAU); x.fill(); x.fillStyle = 'rgba(190,180,160,0.6)'; x.beginPath(); x.ellipse(-1, -30, 6, 24, 0, 0, TAU); x.fill(); x.restore(); } }
    const r = rng(4); for (let i = 0; i < 260; i++) { x.fillStyle = r() < 0.5 ? `rgba(120,150,100,${0.2 + r() * 0.3})` : `rgba(230,225,210,${0.2 + r() * 0.3})`; x.beginPath(); x.arc(r() * W, r() * H, 1 + r() * 5, 0, TAU); x.fill(); }
  });
}
// stone anchors like those found off Dwarka: 'tri' (triangular, three holes), 'ring' (ring-stone), 'grapnel' (block with holes for wooden flukes)
export function stoneAnchorGeo(kind = 'tri', S = 0.8) {
  const sh = new THREE.Shape(); const holes = [];
  if (kind === 'tri') { sh.moveTo(-S * 0.35, 0); sh.lineTo(S * 0.35, 0); sh.quadraticCurveTo(S * 0.42, 0.04, S * 0.3, S * 0.2); sh.lineTo(S * 0.08, S * 0.9); sh.quadraticCurveTo(0, S, -S * 0.08, S * 0.9); sh.lineTo(-S * 0.3, S * 0.2); sh.quadraticCurveTo(-S * 0.42, 0.04, -S * 0.35, 0);
    for (const [hx, hy, hr] of [[0, S * 0.8, S * 0.06], [-S * 0.16, S * 0.15, S * 0.055], [S * 0.16, S * 0.15, S * 0.055]]) { const h = new THREE.Path(); h.absarc(hx, hy, hr, 0, TAU, true); holes.push(h); } }
  else if (kind === 'ring') { sh.absarc(0, 0, S * 0.45, 0, TAU, false); const h = new THREE.Path(); h.absarc(0, 0, S * 0.13, 0, TAU, true); holes.push(h); }
  else { sh.moveTo(-S * 0.25, 0); sh.lineTo(S * 0.25, 0); sh.lineTo(S * 0.2, S); sh.lineTo(-S * 0.2, S); sh.lineTo(-S * 0.25, 0); for (const hy of [0.18, 0.5, 0.85]) { const h = new THREE.Path(); h.absarc(0, S * hy, S * 0.05, 0, TAU, true); holes.push(h); } }
  sh.holes = holes; const g = new THREE.ExtrudeGeometry(sh, { depth: S * 0.16, bevelEnabled: true, bevelThickness: S * 0.03, bevelSize: S * 0.03, bevelSegments: 2, curveSegments: 14 });
  g.rotateX(-Math.PI / 2); g.translate(0, S * 0.1, 0); // lying flat
  const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) + p.getY(i), p.getZ(i));
  return ni(g);
}

// ----------------------------------------------------------------------------- a whale fall: the bones of a great whale on the deep sea floor (about 16 m)
export function whaleSkeleton(L = 16, seed = 3) {
  const r = rng(seed); const parts = [];
  const spine = []; for (let i = 0; i <= 40; i++) { const t = i / 40; spine.push(V(-L / 2 + t * L * 0.75, 0.35 + Math.sin(t * 2.2) * 0.12, Math.sin(t * 3.1) * 0.5)); }
  const curve = new THREE.CatmullRomCurve3(spine);
  for (let i = 0; i < 44; i++) { const t = i / 44; const p = curve.getPoint(t), tg = curve.getTangent(t); const rr = 0.12 + 0.18 * Math.sin(Math.min(1, t * 1.3) * Math.PI * 0.9);
    const v = new THREE.CylinderGeometry(rr, rr, 0.16 + rr * 0.4, 8); v.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), tg)); v.translate(p.x, p.y, p.z); parts.push(v);
    const sp = new THREE.ConeGeometry(rr * 0.35, rr * 2.2, 4); sp.translate(p.x, p.y + rr * 1.3, p.z); parts.push(sp); }
  // ribs arching down into the mud, some fallen flat
  for (let i = 0; i < 13; i++) { const t = 0.48 + i * 0.028; const p = curve.getPoint(t); const span = 1.3 + Math.sin((i / 13) * Math.PI) * 0.9; for (const sd of [-1, 1]) { const fallen = r() < 0.35;
    const pts = fallen ? [V(p.x, 0.08, p.z + sd * 0.3), V(p.x + 0.3, 0.06, p.z + sd * span * 0.9), V(p.x + 0.5, 0.05, p.z + sd * span * 1.6)] : [V(p.x, p.y, p.z + sd * 0.15), V(p.x + 0.15, p.y + 0.35, p.z + sd * span * 0.7), V(p.x + 0.3, 0.2, p.z + sd * span * 1.15), V(p.x + 0.35, -0.1, p.z + sd * span * 1.25)];
    parts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.06, 5, false)); } }
  // the skull: long and flat, with the two jawbones spread on the mud
  const sk = new THREE.SphereGeometry(1, 16, 10); sk.scale(L * 0.13, 0.32, 0.75); sk.translate(L * 0.3, 0.18, 0); parts.push(sk); const rost = new THREE.ConeGeometry(0.45, L * 0.18, 10); rost.rotateZ(-Math.PI / 2); rost.scale(1, 0.5, 1); rost.translate(L * 0.47, 0.15, 0); parts.push(rost);
  for (const sd of [-1, 1]) { const pts = [V(L * 0.18, 0.15, sd * 0.7), V(L * 0.32, 0.12, sd * 1.25), V(L * 0.46, 0.1, sd * 0.9)]; parts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.13, 6, false)); }
  for (const sd of [-1, 1]) for (let k = 0; k < 4; k++) parts.push(place(new THREE.CylinderGeometry(0.06, 0.07, 0.6 - k * 0.1, 6), V(L * 0.08 + k * 0.5, 0.05, sd * (1.6 + k * 0.25)), [Math.PI / 2, 0.3 * sd, 0])); // flipper bones
  const bt = boneTex(); bt.wrapS = bt.wrapT = THREE.RepeatWrapping;
  const g = new THREE.Group(); g.add(new THREE.Mesh(merge(parts), uwMat({ map: bt, caus: 0, lampMul: 1.2 })));
  // white bacterial mats on the mud round the bones
  const matTex = canvasTex(128, 128, (x, W, H) => { const gr = x.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, '#fff'); gr.addColorStop(0.6, '#888'); gr.addColorStop(1, '#000'); x.fillStyle = gr; x.fillRect(0, 0, W, H); }, { data: true });
  const mm = uwMat({ color: 0xf2f0e6, transparent: true, depthWrite: false, caus: 0 }); mm.alphaMap = matTex; mm.polygonOffset = true; mm.polygonOffsetFactor = -2;
  for (let i = 0; i < 6; i++) { const pl = new THREE.Mesh(new THREE.PlaneGeometry(2.5 + r() * 3, 1.5 + r() * 2), mm); pl.rotation.x = -Math.PI / 2; pl.rotation.z = r() * 3; pl.position.set(-L * 0.4 + i * L * 0.16, 0.02, (r() - 0.5) * 2); g.add(pl); }
  g.userData.size = V(L, 1.2, 4);
  return g;
}
