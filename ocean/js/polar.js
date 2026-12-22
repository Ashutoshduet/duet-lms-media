// DUET Ocean Lab 360 · under the Antarctic sea ice: a ceiling of ice with a crack and a breathing hole letting the light in,
// brown ice algae on its underside, a brinicle hanging to the sea floor, emperor penguins diving, Weddell, leopard and
// crabeater seals, a swarm of krill under the ice, and on the floor an icefish, giant sea spiders and red sea stars.
import * as THREE from 'three';
import { uwMat } from './water.js';
import { scan } from './models.js';
import * as P from './proc.js';
import { base, school, gschool, keep, cruise, wander, creature } from './places.js';
import { merge } from './things.js';

const { TAU, rng, fbm, canvasTex, loftBody, finGeo, FV0 } = P;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TEX = {}; const tex = (k, f) => TEX[k] || (TEX[k] = keep(f()));
const bodyTex = (w, h, paint) => canvasTex(w, h, (x, W, H) => paint(x, W, H, (v) => H * (1 - v * FV0))); // v: 0 belly, 0.5 back
const uvAt = (g, u, v) => { const n = g.attributes.position.count, a = new Float32Array(n * 2); for (let i = 0; i < n; i++) { a[2 * i] = u; a[2 * i + 1] = v; } g.setAttribute('uv', new THREE.BufferAttribute(a, 2)); return g; };
const crawl = (obj, o) => { const t = wander(obj, o); return (dt) => { t(dt); obj.position.y = o.floor(obj.position.x, obj.position.z) + (o.above ?? 0); obj.rotation.z = 0; }; };

// ---------------------------------------------------------------------------- shapes
function penguinGeo(L = 1.1) { // head at +x
  const st = [[0, 0.02, 0.02, 0], [0.12, 0.09, 0.1, 0], [0.4, 0.17, 0.19, 0], [0.62, 0.15, 0.17, 0.005], [0.8, 0.09, 0.1, 0.01], [0.88, 0.08, 0.085, 0.015], [0.95, 0.06, 0.06, 0.015], [1, 0.01, 0.01, 0.01]].map(([s, w, h, y]) => [s, w * L, h * L, y * L]);
  const beak = new THREE.ConeGeometry(0.02 * L, 0.13 * L, 8); beak.rotateZ(-Math.PI / 2); beak.translate(0.55 * L, 0.012 * L, 0);
  const tail = finGeo([[-0.5 * L, 0.0], [-0.6 * L, 0.03 * L], [-0.6 * L, -0.03 * L]], 0, new THREE.Matrix4().makeRotationX(Math.PI / 2));
  return merge([loftBody(st, L, 14, 24), uvAt(beak, 0.99, 0.5), tail]);
}
function penguinTex() {
  return bodyTex(256, 128, (x, W, H, Y) => { x.fillStyle = '#16181c'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#f4f2ec'; for (const v of [0, 1]) { x.beginPath(); x.ellipse(W * 0.48, Y(v), W * 0.42, H * 0.3, 0, 0, TAU); x.fill(); } // white front
    const g = (u, v) => { const gr = x.createRadialGradient(W * u, Y(v), 1, W * u, Y(v), W * 0.05); gr.addColorStop(0, '#ffb020'); gr.addColorStop(1, 'rgba(255,200,60,0)'); x.fillStyle = gr; x.beginPath(); x.arc(W * u, Y(v), W * 0.05, 0, TAU); x.fill(); };
    g(0.86, 0.3); g(0.86, 0.7); // the golden ear patches
    x.fillStyle = 'rgba(255,214,120,0.6)'; for (const v of [0.12, 0.88]) x.fillRect(W * 0.74, Y(v) - 3, W * 0.12, 6); // pale yellow on the upper chest
    x.fillStyle = '#e0702a'; x.fillRect(W * 0.975, 0, W * 0.025, H); });
}
function flipperGeo(L = 1.1) { const g = finGeo([[0, 0], [-0.04 * L, -0.06 * L], [-0.3 * L, -0.03 * L], [-0.32 * L, 0], [-0.04 * L, 0.02 * L]]); return g; }
export function sealGeo(L, o = {}) { // head at +x; o.head: head length share, o.snout: snout width
  const hd = o.head ?? 0.14, sn = o.snout ?? 0.035;
  const st = [[0, 0.01, 0.01, 0], [0.08, 0.04, 0.035, 0], [0.3, 0.12, 0.1, 0], [0.55, 0.14, 0.12, 0.005], [0.78, 0.09, 0.08, 0.012], [1 - hd, 0.07, 0.065, 0.016], [1 - hd * 0.4, sn + 0.015, 0.045, 0.012], [1, sn * 0.5, 0.02, 0.008]].map(([s, w, h, y]) => [s, w * L, h * L, y * L]);
  const parts = [loftBody(st, L, 14, 28)];
  for (const sd of [-1, 1]) {
    parts.push(finGeo([[0.12 * L, 0], [0.04 * L, -0.08 * L], [-0.02 * L, -0.07 * L], [0.08 * L, 0.005 * L]], 0, new THREE.Matrix4().makeRotationX(sd * (Math.PI / 2 - 0.5)).premultiply(new THREE.Matrix4().makeTranslation(0.18 * L, -0.06 * L, sd * 0.11 * L)))); // fore flippers
    parts.push(finGeo([[-0.44 * L, 0.005 * L * sd], [-0.6 * L, 0.08 * L * sd], [-0.62 * L, 0.02 * L * sd], [-0.48 * L, 0]], 0, new THREE.Matrix4().makeRotationX(Math.PI / 2))); // hind flippers held together like a tail
  }
  return merge(parts);
}
export function sealTex(base, spots, belly, seed) {
  return bodyTex(256, 128, (x, W, H, Y) => { const r = rng(seed); x.fillStyle = base; x.fillRect(0, 0, W, H);
    if (belly) { x.fillStyle = belly; for (const v of [0, 1]) { x.beginPath(); x.ellipse(W * 0.5, Y(v), W * 0.5, H * 0.18, 0, 0, TAU); x.fill(); } }
    for (let i = 0; i < spots.n; i++) { x.fillStyle = spots.c; x.beginPath(); x.ellipse(r() * W, Y(0.1 + r() * 0.8), 1 + r() * spots.s, 1 + r() * spots.s * 0.7, r() * 3, 0, TAU); x.fill(); }
    x.fillStyle = '#0c0c0e'; for (const v of [0.4, 0.6]) { x.beginPath(); x.arc(W * 0.93, Y(v), 2.5, 0, TAU); x.fill(); } }); // dark eyes
}
function krillGeo(L = 0.05, cheap = false) {
  const st = [[0, 0.02, 0.03, 0], [0.3, 0.07, 0.09, 0], [0.7, 0.1, 0.12, 0.01], [1, 0.03, 0.04, 0.01]].map(([s, w, h, y]) => [s, w * L, h * L, y * L]);
  if (cheap) return loftBody(st, L, 4, 4); // a swarm of thousands: the body is enough
  const parts = [loftBody(st, L, 6, 8)];
  for (let k = 0; k < 5; k++) { const l = new THREE.CylinderGeometry(0.0015 * L / 0.05, 0.001 * L / 0.05, 0.03 * L / 0.05, 3); l.translate((0.05 - k * 0.15) * L, -0.08 * L, 0); parts.push(uvAt(l, 0.5, 0.05)); }
  const an = new THREE.CylinderGeometry(0.0008, 0.0005, L * 0.8, 3); an.rotateZ(-1.2); an.translate(0.75 * L, 0.06 * L, 0); parts.push(uvAt(an, 0.9, 0.5));
  return merge(parts);
}
function seaSpider(mat, span = 0.3) { // a tiny body on eight long jointed legs
  const g = new THREE.Group(); const parts = []; const b = new THREE.CylinderGeometry(0.012, 0.01, 0.08, 6); b.rotateZ(Math.PI / 2); parts.push(b);
  const pr = new THREE.ConeGeometry(0.008, 0.05, 6); pr.rotateZ(-Math.PI / 2); pr.translate(0.06, 0, 0); parts.push(pr);
  for (let i = 0; i < 8; i++) { const sd = i < 4 ? 1 : -1, k = i % 4; const ax = -0.03 + k * 0.02; const a0 = sd * (0.5 + k * 0.45 - 0.2);
    const p1 = V(ax, 0.01, sd * 0.012), dir = V(Math.sin(a0) * 0.3 * (k - 1.5), 0, Math.cos(a0) * sd).normalize();
    const p2 = p1.clone().addScaledVector(dir, span * 0.25).add(V(0, span * 0.18, 0)), p3 = p2.clone().addScaledVector(dir, span * 0.3).add(V(0, -span * 0.05, 0)), p4 = p3.clone().addScaledVector(dir, span * 0.12).add(V(0, -span * 0.16, 0));
    const leg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([p1, p2, p3, p4], false, 'catmullrom', 0.1), 10, 0.0035, 4); parts.push(leg); }
  g.add(new THREE.Mesh(merge(parts), mat)); return g;
}
// a rough wall of ice along one or more edges x = f(z), from the underside of the ice (iceUnder) up past the surface
export function iceWall(edges, iceUnder, Z0, Z1, step = 0.5) {
  const pos = [], uv = [], col = [], ind = []; let n = 0; const ROWS = 4;
  for (const f of edges) { const start = n, cols = Math.floor((Z1 - Z0) / step) + 1;
    for (let c = 0; c < cols; c++) { const z = Z0 + c * step, x0 = f(z), bot = iceUnder(x0, z);
      for (let k = 0; k <= ROWS; k++) { const t = k / ROWS, y = 0.3 + (bot - 0.3) * t; const jag = (fbm(z * 1.7, y * 2.1, x0, 2) - 0.3) * 0.22 * Math.sin(t * Math.PI + 0.3); pos.push(x0 + jag, y, z); uv.push(z * 0.25, t * 0.7); const v = 1 - t * 0.35; col.push(v * 0.92, v, v * 1.02); n++; } }
    for (let c = 0; c < cols - 1; c++) for (let k = 0; k < ROWS; k++) { const a = start + c * (ROWS + 1) + k, b = a + ROWS + 1; ind.push(a, a + 1, b, a + 1, b + 1, b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ind); g.computeVertexNormals(); return g;
}
export function iceTex() {
  return canvasTex(256, 256, (x, W, H) => { const r = rng(41); x.fillStyle = '#d8eef4'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 1400; i++) { x.fillStyle = r() < 0.5 ? 'rgba(170,210,226,0.35)' : 'rgba(250,255,255,0.4)'; x.fillRect(r() * W, r() * H, 1 + r() * 6, 1 + r() * 2); }
    x.strokeStyle = 'rgba(150,190,210,0.5)'; x.lineWidth = 1; for (let i = 0; i < 40; i++) { x.beginPath(); let px = r() * W, py = r() * H; x.moveTo(px, py); for (let k = 0; k < 5; k++) { px += (r() - 0.5) * 40; py += (r() - 0.5) * 40; x.lineTo(px, py); } x.stroke(); } }, { repeat: [10, 10] });
}

export async function polar(ctx) {
  const P0 = base('polar', 'polar'); P0.roam = 1.4; const r = rng(211); const Qm = ctx.q;
  P0.finds = ['emperor', 'weddell', 'leopardseal', 'crabeater', 'krill', 'icefish', 'seaspider', 'redstar', 'icealgae', 'brinicle', 'seaice'];
  P0.noRays = true; // light comes through the ice, not in shafts from an open surface
  const floor = P0.floor = (x, z) => -20 + fbm(x * 0.05, 7.7, z * 0.05, 3) * 1.6 + Math.max(0, -z - 10) * 0.18; // the floor rises towards the shore ahead
  // ---- the sea ice: about 1.5–2.5 m thick, rough underneath, with a crack (a "lead") and a breathing hole letting the light in
  const HOLE = { x: 3, z: -4, r: 0.75 }, crackX = (z) => -6 + Math.sin(z * 0.15) * 1.5;
  const iceUnder = (x, z) => -1.6 - fbm(x * 0.09, 2.2, z * 0.09, 4) * 0.9 - fbm(x * 0.5, 5.1, z * 0.5, 2) * 0.12;
  const S = 90, N = [70, 100, 140][Qm]; const ig = new THREE.PlaneGeometry(S, S, N, N); ig.rotateX(Math.PI / 2); // faces down
  { const p = ig.attributes.position, col = new Float32Array(p.count * 3);
    const cell = S / N, cw = Math.max(0.35, 0.55 * cell);
    for (let i = 0; i < p.count; i++) { let x = p.getX(i), z = p.getZ(i);
      // pull the vertices next to the crack and the hole onto their edges, so the cut edges are smooth instead of stepped
      const dx = x - crackX(z); if (Math.abs(dx) < cw + cell * 0.9 && z > -30 && z < 20) { x = crackX(z) + Math.sign(dx || 1) * (cw + fbm(z * 0.8, 1.1, 0, 2) * 0.05); p.setX(i, x); }
      const hx = x - HOLE.x, hz = z - HOLE.z, hd = Math.hypot(hx, hz); if (hd < HOLE.r + cell * 0.9) { const k = (HOLE.r + 0.01) / Math.max(1e-3, hd); x = HOLE.x + hx * k; p.setX(i, x); p.setZ(i, HOLE.z + hz * k); }
      p.setY(i, iceUnder(x, p.getZ(i)));
      const al = Math.max(0, fbm(x * 0.07, 9.3, z * 0.07, 3) * 1.8 - 0.35); // patches of brown ice algae
      const th = Math.min(1, Math.max(0, (-1.6 - p.getY(i)) / 1.0)), sn = fbm(x * 0.035, 3.3, z * 0.035, 2), L = (1.32 - th * 0.62) * (0.72 + sn * 0.56); // thin ice and bare patches glow, thick ice under snow is dim
      col.set([(1 - al * 0.45) * L, (1 - al * 0.55) * L, (1 - al * 0.75) * L], i * 3); }
    ig.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const idx = ig.index.array, keepIdx = []; // cut the hole and the crack out of the ice
    for (let t = 0; t < idx.length; t += 3) { let cx = 0, cz = 0; for (let k = 0; k < 3; k++) { cx += p.getX(idx[t + k]) / 3; cz += p.getZ(idx[t + k]) / 3; }
      const inHole = (cx - HOLE.x) ** 2 + (cz - HOLE.z) ** 2 < HOLE.r ** 2, inCrack = Math.abs(cx - crackX(cz)) < cw && cz > -30 && cz < 20;
      if (!inHole && !inCrack) keepIdx.push(idx[t], idx[t + 1], idx[t + 2]); }
    ig.setIndex(keepIdx); ig.computeVertexNormals(); }
  const iceMat = uwMat({ map: tex('ice', iceTex), vertexColors: true, emissiveVC: true, caus: 0.15, emissive: 0x5a909e, side: THREE.DoubleSide });
  P0.add(new THREE.Mesh(ig, iceMat));
  // the crack's walls: the thickness of the ice, from its underside up through the surface, rough and bluer lower down
  P0.add(new THREE.Mesh(iceWall([(z) => crackX(z) - Math.max(0.35, 0.55 * S / N), (z) => crackX(z) + Math.max(0.35, 0.55 * S / N)], iceUnder, -30, 20), uwMat({ map: tex('ice', iceTex), vertexColors: true, caus: 0.1, emissive: 0x24505c, side: THREE.DoubleSide })));
  { const wall = new THREE.CylinderGeometry(HOLE.r, HOLE.r * 1.1, 2.2, 20, 1, true); wall.translate(HOLE.x, -1.1, HOLE.z); P0.add(new THREE.Mesh(wall, iceMat)); } // the hole's walls
  // platelet ice: loose flat crystals clinging under the ice
  { const n = [150, 260, 400][Qm]; const pg = new THREE.PlaneGeometry(0.06, 0.04); const im = new THREE.InstancedMesh(pg, uwMat({ color: 0xe8f6fa, transparent: true, opacity: 0.7, side: THREE.DoubleSide, caus: 0, emissive: 0x204048, depthWrite: false }), n);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
    for (let i = 0; i < n; i++) { const x = (r() - 0.5) * 30, z = (r() - 0.5) * 30 - 2; Q.setFromEuler(E.set(r() * 3, r() * 3, r() * 3)); M.compose(V(x, iceUnder(x, z) - 0.03 - r() * 0.15, z), Q, V(1, 1, 1)); im.setMatrixAt(i, M); }
    im.computeBoundingSphere(); P0.add(im); }
  for (const [x, z] of [[0, 4], [-3, -6], [5, 1]]) { const o = new THREE.Object3D(); o.position.set(x, iceUnder(x, z) - 0.3, z); P0.add(o); P0.animal(z === 4 ? 'seaice' : 'icealgae', o, 2.5); }
  // ---- a brinicle: a tube of ice grown down from the sea ice by sinking cold brine, freezing the floor where it lands
  { const bx = 7, bz = -9, top = iceUnder(bx, bz), bot = floor(bx, bz); const pts = []; for (let i = 0; i <= 16; i++) { const t = i / 16; pts.push(V(bx + Math.sin(t * 7) * 0.12, top + (bot - top) * t, bz + Math.cos(t * 5) * 0.1)); }
    const tg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.12, 8); { const p = tg.attributes.position; for (let i = 0; i < p.count; i++) { const t = (top - p.getY(i)) / (top - bot); const k = 1.6 - t * 1.1 + Math.sin(i * 0.7) * 0.08; p.setX(i, bx + (p.getX(i) - bx) * k); p.setZ(i, bz + (p.getZ(i) - bz) * k); } tg.computeVertexNormals(); }
    const bm = uwMat({ color: 0xf0fbff, transparent: true, opacity: 0.6, caus: 0.1, emissive: 0x2a4a54, depthWrite: false, side: THREE.DoubleSide });
    P0.add(new THREE.Mesh(tg, bm)); const web = new THREE.Mesh(new THREE.CircleGeometry(1.3, 24), uwMat({ color: 0xf4fcff, transparent: true, opacity: 0.55, caus: 0, depthWrite: false })); web.rotation.x = -Math.PI / 2; web.position.set(bx, bot + 0.03, bz); P0.add(web);
    const o = new THREE.Object3D(); o.position.set(bx, (top + bot) / 2, bz); P0.add(o); P0.animal('brinicle', o, 1.2); }
  // ---- the sea floor: grey gravel and boulders, sponges, red sea stars, giant sea spiders, an icefish waiting
  P0.add(P.seabed({ size: 120, seg: [60, 90, 120][Qm], height: floor, map: P.deepTex('rock'), tint: 0xc4c8ca, ripple: 0.2, repeat: 28 }).mesh);
  { const n = [20, 35, 50][Qm]; const geo = P.rockGeo(23, 1, 0.5, 0.6); const im = new THREE.InstancedMesh(geo, uwMat({ map: P.deepTex('rock'), caus: 0.2, color: 0x9aa0a4 }), n);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
    for (let i = 0; i < n; i++) { const x = (r() - 0.5) * 50, z = (r() - 0.5) * 40 - 6, s = 0.3 + r() * 1.1; Q.setFromEuler(E.set(r(), r() * 3, r())); M.compose(V(x, floor(x, z) - s * 0.2, z), Q, V(s, s * 0.7, s)); im.setMatrixAt(i, M); }
    im.computeBoundingSphere(); P0.add(im); }
  for (let i = 0; i < [2, 3, 4][Qm]; i++) { const sp = scan('sponge', { k: 0.9 + r() * 0.6 }); const x = -6 + i * 4 + (r() - 0.5) * 2, z = -6 - r() * 6; sp.position.set(x, floor(x, z), z); P0.add(sp); P0.animal('sponge', sp, 0.5, 0.3); }
  for (let i = 0; i < [3, 5, 7][Qm]; i++) { const st = scan('starfish', { onLoad: (h, m) => m.traverse((q) => { for (const mm of [].concat(q.material || [])) if (mm && mm.color) mm.color.multiply(new THREE.Color(0xff5040)); }) }); const x = -5 + r() * 10, z = -2 - r() * 8; st.position.set(x, floor(x, z) - 0.01, z); st.rotation.y = r() * TAU; P0.add(st); P0.animal('redstar', st, 0.18, 0.02); }
  const spMat = uwMat({ color: 0xd8c8a8, caus: 0.3 });
  for (let i = 0; i < [2, 3, 4][Qm]; i++) { const sp = seaSpider(spMat, 0.28 + r() * 0.1); P0.add(sp); P0.ticks.push(crawl(sp, { box: [-4 + i * 3, -2 + i * 3, -20, -19.99, -6, -2], speed: 0.03, floor, above: 0.07, seed: 230 + i, turn: 0.3 })); P0.animal('seaspider', sp, 0.2, 0.05); }
  { const ice = creature(P.fishGeo('slim', 0.45), { color: 0xdfe6e4, transparent: true, opacity: 0.82, motion: 'swim', amp: 0.03, rate: 0.2, caus: 0.3 });
    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.1, 6), ice.userData.mats[0]); snout.rotation.z = -Math.PI / 2; snout.scale.set(1, 1, 0.5); snout.position.set(0.26, -0.005, 0); ice.add(snout); // its flat "crocodile" snout
    const x = 1.5, z = -4.5; ice.position.set(x, floor(x, z) + 0.06, z); ice.rotation.y = 0.8; P0.add(ice); P0.ticks.push(ice.tick); P0.animal('icefish', ice, 0.25, 0.03); }
  // ---- krill: a swarm grazing under the ice
  gschool(P0, 'krill', { mode: 'cloud', geo: krillGeo(0.05, true), map: tex('krill', () => canvasTex(32, 16, (x, W, H) => { x.fillStyle = '#f0906a'; x.fillRect(0, 0, W, H); x.fillStyle = '#ffd0b0'; x.fillRect(0, H * 0.6, W, H * 0.4); x.fillStyle = '#202020'; x.fillRect(W * 0.85, H * 0.3, 2, 2); })),
    n: [500, 1200, 3500][Qm], centre: V(-2, -3.6, -6), path: (t) => V(Math.sin(t * 0.05) * 4, Math.sin(t * 0.2) * 0.3, Math.cos(t * 0.04) * 3), shape: [4.5, 1.0, 3.4], wander: 0.3, turn: 1.4, dir: V(1, 0, 0.3), avoid: 1.2, len: 0.05, amp: 0.3, size: [0.8, 1.3], flash: 0, seed: 601 }); // a swarm of thousands grazing under the ice
  // ---- seals: a Weddell seal near its breathing hole, a crabeater, a leopard seal on the prowl
  const tintM = (c) => (h, m) => m.traverse((q) => { for (const mm of [].concat(q.material || [])) if (mm && mm.color) mm.color.multiply(new THREE.Color(c)); });
  const wed = scan('seal', { len: 2.9, motion: 'swim', amp: 0.07, rate: 0.35, centreY: true, onLoad: tintM(0x8a929c) }); P0.add(wed); // an artist's seal model, darkened to a Weddell seal's grey
  P0.ticks.push(cruise(wed, { c: V(HOLE.x, -4.6, HOLE.z + 1), rx: 5, rz: 3.5, speed: 0.9, bob: 0.9, a0: 0.4 })); P0.animal('weddell', wed, 1.2);
  const wed2 = scan('seal', { len: 2.6, motion: 'swim', amp: 0.03, rate: 0.2, centreY: true, onLoad: tintM(0x8a929c) }); // a second Weddell seal breathing at the hole, nose up
  wed2.position.set(HOLE.x, -1.35, HOLE.z); wed2.rotation.z = Math.PI / 2 - 0.15; P0.add(wed2); P0.ticks.push((dt) => { wed2.tick(dt); wed2.position.y = -1.38 + Math.sin(performance.now() / 1700) * 0.06; }); P0.animal('weddell', wed2, 1.2);
  const crab = scan('seal', { len: 2.4, motion: 'swim', amp: 0.07, rate: 0.45, centreY: true, onLoad: tintM(0xd8ccb0) }); P0.add(crab); // paler: crabeaters are silvery-tan
  P0.ticks.push(cruise(crab, { c: V(-4, -5.5, -5), rx: 7, rz: 4, speed: 1.3, bob: 0.8, a0: 2.5, dir: -1 })); P0.animal('crabeater', crab, 1.1);
  const leo = scan('leopardseal', { len: 3.3, motion: 'swim', amp: 0.08, rate: 0.4, centreY: true }); P0.add(leo); // an artist's leopard seal model
  P0.ticks.push(cruise(leo, { c: V(1, -9, -9), rx: 11, rz: 6, speed: 1.6, bob: 1.5, a0: 4.0 })); P0.animal('leopardseal', leo, 1.4);
  // ---- emperor penguins: fast loops from the crack down to hunt and back, beating their flippers like wings
  for (let i = 0; i < [3, 5, 7][Qm]; i++) { const p = scan('emperor', { motion: 'swim', amp: 0.04, rate: 1.4, centreY: true }); // a museum specimen scan, laid flat to swim
    P0.add(p); const ph = r() * 10; P0.ticks.push(cruise(p, { c: V(-5 + (i % 3) * 3, -6 - (i % 2) * 2, -3 - i), rx: 6 + i, rz: 4 + (i % 3), speed: 2.2 + r() * 0.8, bob: 2.4, bobK: 1, bobP: i, a0: i * 1.3, roll: 0.15 })); P0.animal('emperor', p, 0.6); }
  P0.start = { p: V(0, -6, 9), yaw: 0, pitch: 0.05 }; P0.bounds = { r: 34, top: -3.2, bottom: -19 };
  return P0;
}
