// DUET Ocean Lab 360 · under the Arctic pack ice: a long lead of open water through the ice where a polar bear paddles at
// the surface and narwhals and belugas travel; polar cod under the ice, a bowhead whale passing in the distance, lion's mane
// jellyfish drifting, walruses rooting for clams on the sea floor and a slow Greenland shark cruising just above it.
import * as THREE from 'three';
import { uwMat } from './water.js';
import { scan } from './models.js';
import * as P from './proc.js';
import { base, school, keep, cruise, wander, creature, sandTex, photo } from './places.js';
import { merge } from './things.js';
import { sealGeo, iceTex, iceWall } from './polar.js';

const { TAU, rng, fbm, canvasTex, loftBody, finGeo, FV0 } = P;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TEX = {}; const tex = (k, f) => TEX[k] || (TEX[k] = keep(f()));
const bodyTex = (w, h, paint) => canvasTex(w, h, (x, W, H) => paint(x, W, H, (v) => H * (1 - v * FV0))); // v: 0 belly, 0.5 back
const crawl = (obj, o) => { const t = wander(obj, o); return (dt) => { t(dt); obj.position.y = o.floor(obj.position.x, obj.position.z) + (o.above ?? 0); obj.rotation.z = 0; }; };

// ---------------------------------------------------------------------------- textures
function narwhalTex() { // pale belly, back mottled with dark grey blotches that join up along the spine
  return bodyTex(512, 128, (x, W, H, Y) => { const r = rng(61); x.fillStyle = '#c9cbcc'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 2600; i++) { const v = 0.12 + r() * 0.76, back = 1 - Math.abs(v - 0.5) * 2.0; if (r() > back + 0.1) continue; x.fillStyle = `rgba(46,50,56,${0.25 + r() * 0.45})`; x.beginPath(); x.ellipse(r() * W, Y(v), 1 + r() * 3, 0.8 + r() * 1.8, r() * 3, 0, TAU); x.fill(); }
    { const g = x.createLinearGradient(0, Y(0.5), 0, Y(0.2)); g.addColorStop(0, 'rgba(60,64,70,0.45)'); g.addColorStop(1, 'rgba(60,64,70,0)'); x.fillStyle = g; x.fillRect(0, Y(0.5), W, Y(0.2) - Y(0.5)); const g2 = x.createLinearGradient(0, Y(0.5), 0, Y(0.8)); g2.addColorStop(0, 'rgba(60,64,70,0.45)'); g2.addColorStop(1, 'rgba(60,64,70,0)'); x.fillStyle = g2; x.fillRect(0, Y(0.8), W, Y(0.5) - Y(0.8)); } // darker along the back
    x.fillStyle = 'rgba(40,44,50,0.5)'; x.fillRect(0, Y(0.62), W * 0.15, Y(0.38) - Y(0.62)); // the dark tail stock
    x.fillStyle = '#3a3e44'; x.fillRect(0, 0, W, H * (1 - FV0) + 1); }); // flippers and flukes
}
function belugaTex(grey) {
  return bodyTex(512, 128, (x, W, H, Y) => { const r = rng(grey ? 63 : 62); x.fillStyle = grey ? '#8e959c' : '#e9ecea'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 300; i++) { x.fillStyle = grey ? 'rgba(60,66,72,0.15)' : 'rgba(200,196,180,0.18)'; x.fillRect(r() * W, r() * H, 3 + r() * 20, 1 + r() * 3); } // faint scratches and yellowish patches
    x.fillStyle = '#20242a'; for (const v of [0.38, 0.62]) { x.beginPath(); x.arc(W * 0.9, Y(v), 2, 0, TAU); x.fill(); } }); // small eyes
}
function bowheadTex() {
  return bodyTex(1024, 256, (x, W, H, Y) => { const r = rng(64); x.fillStyle = '#16181c'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#e6e4de'; for (const v of [0, 1]) { x.beginPath(); x.ellipse(W * 0.93, Y(v), W * 0.07, H * 0.12, 0, 0, TAU); x.fill(); } // the white chin
    for (let i = 0; i < 40; i++) { x.fillStyle = 'rgba(230,228,222,0.7)'; x.beginPath(); x.arc(W * (0.86 + r() * 0.04), Y(r() < 0.5 ? r() * 0.15 : 0.85 + r() * 0.15), 1 + r() * 3, 0, TAU); x.fill(); } // its ragged edge
    x.fillStyle = 'rgba(200,200,196,0.5)'; x.fillRect(W * 0.05, Y(0.65), W * 0.06, Y(0.35) - Y(0.65)); }); // pale band near the tail stock
}
function tuskTex() { // ivory with a left-handed spiral groove
  return canvasTex(64, 256, (x, W, H) => { x.fillStyle = '#e6dcc2'; x.fillRect(0, 0, W, H); x.strokeStyle = 'rgba(120,100,70,0.55)'; x.lineWidth = 3;
    for (let k = -6; k < 12; k++) { x.beginPath(); x.moveTo(0, k * 24); x.lineTo(W, k * 24 + 30); x.stroke(); } });
}
function furTex(base, light, seed, face = false) {
  return canvasTex(256, 128, (x, W, H) => { const r = rng(seed); x.fillStyle = base; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 2600; i++) { x.fillStyle = r() < 0.5 ? light : 'rgba(150,140,120,0.18)'; x.fillRect(r() * W, r() * H, 1, 2 + r() * 4); }
    if (face) { const Y = (v) => H * (1 - v * FV0); x.fillStyle = '#121212'; x.fillRect(W * 0.995, 0, W * 0.005, H); for (const v of [0.4, 0.6]) { x.beginPath(); x.arc(W * 0.955, Y(v), 1.6, 0, TAU); x.fill(); } } });
}

// ---------------------------------------------------------------------------- shapes
function tuskGeo(L = 2.3) { const g = new THREE.CylinderGeometry(0.012, 0.045, L, 10, 1); g.rotateZ(-Math.PI / 2); g.translate(L / 2, 0, 0); return g; } // points along +x
function bearGeo(L = 2.1) { // head at +x: heavy hindquarters, long neck, small head with a tapering snout
  const st = [[0, 0.05, 0.06, 0], [0.08, 0.15, 0.18, 0], [0.3, 0.22, 0.25, 0.01], [0.52, 0.2, 0.23, 0.02], [0.64, 0.15, 0.17, 0.035], [0.75, 0.11, 0.12, 0.055], [0.84, 0.1, 0.11, 0.07], [0.91, 0.08, 0.085, 0.072], [0.97, 0.05, 0.05, 0.066], [1, 0.022, 0.022, 0.062]].map(([s, w, h, y]) => [s, w * L, h * L, y * L]);
  const parts = [loftBody(st, L, 14, 30)];
  for (const sd of [-1, 1]) { const e = new THREE.SphereGeometry(0.022 * L, 8, 6); e.scale(0.6, 1, 1); e.translate(0.36 * L, 0.125 * L, sd * 0.055 * L); P.setUV(e, 0.86, 0.5); parts.push(e); } // small round ears
  const nose = new THREE.SphereGeometry(0.018 * L, 8, 6); nose.scale(1, 0.8, 1.2); nose.translate(0.5 * L, 0.066 * L, 0); P.setUV(nose, 0.999, 0.5); parts.push(nose);
  return merge(parts);
}
function sharkGeo(L = 4.4) { // a thick, slow sleeper shark: small fins, short rounded snout; head at +x
  const st = [[0, 0.012, 0.03, 0], [0.12, 0.035, 0.055, 0], [0.4, 0.085, 0.095, 0], [0.62, 0.1, 0.105, 0], [0.82, 0.085, 0.085, 0], [0.94, 0.055, 0.05, -0.004], [1, 0.015, 0.015, -0.01]].map(([s, w, h, y]) => [s, w * L, h * L, y * L]);
  const parts = [loftBody(st, L, 14, 28)];
  const t0 = -0.5 * L; parts.push(finGeo([[t0 + 0.05 * L, 0.01 * L], [t0 - 0.06 * L, 0.12 * L], [t0 - 0.09 * L, 0.1 * L], [t0 - 0.03 * L, 0], [t0 - 0.06 * L, -0.06 * L], [t0 + 0.04 * L, -0.01 * L]])); // the tail: upper lobe longer
  parts.push(finGeo([[0.02 * L, 0.1 * L], [-0.03 * L, 0.15 * L], [-0.08 * L, 0.095 * L]])); parts.push(finGeo([[-0.2 * L, 0.07 * L], [-0.24 * L, 0.11 * L], [-0.28 * L, 0.065 * L]])); // two small dorsal fins
  for (const sd of [-1, 1]) parts.push(finGeo([[0.25 * L, 0], [0.12 * L, -0.06 * L], [0.1 * L, -0.04 * L], [0.2 * L, 0.01 * L]], 0, new THREE.Matrix4().makeRotationX(sd * (Math.PI / 2 - 0.5)).premultiply(new THREE.Matrix4().makeTranslation(0, -0.06 * L, sd * 0.07 * L))));
  return merge(parts);
}
function jellyGeo(R = 0.45, T = 4, n = 90, seed = 5) { // a wide, lobed bell and a mane of long thin tentacles, hanging down from y = 0
  const r = rng(seed), parts = [];
  const bell = new THREE.SphereGeometry(R, 32, 10, 0, TAU, 0, Math.PI * 0.42); { const p = bell.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)); const k = 1 + 0.06 * Math.cos(a * 8); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); p.setY(i, p.getY(i) * 0.6); } bell.computeVertexNormals(); }
  P.setUV(bell, 0.5, 0.9); parts.push(bell);
  for (let i = 0; i < n; i++) { const a = r() * TAU, rr = R * (0.5 + r() * 0.5), L = T * (0.35 + r() * 0.65), sp = 0.6 + r() * 0.9; const pts = []; for (let k = 0; k <= 10; k++) { const t = k / 10; const w = Math.sin(t * (4 + r() * 2) + i) * 0.18 * t; pts.push(V(Math.cos(a) * rr * (1 + t * sp) + Math.cos(a + 1.6) * w, -t * L, Math.sin(a) * rr * (1 + t * sp) + Math.sin(a + 1.6) * w)); }
    const tg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, 0.004 + r() * 0.004, 3); P.setUV(tg, 0.5, 0.2); parts.push(tg); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; const pts = []; for (let k = 0; k <= 6; k++) { const t = k / 6; pts.push(V(Math.cos(a) * R * 0.25 * (1 + t), -t * T * 0.35, Math.sin(a) * R * 0.25 * (1 + t))); } const og = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, 0.05 * (1 - 0.3), 6); P.setUV(og, 0.5, 0.5); parts.push(og); } // frilly mouth arms
  return merge(parts);
}

export async function arctic(ctx) {
  const P0 = base('arctic', 'arctic'); const r = rng(271); const Qm = ctx.q;
  P0.finds = ['narwhal', 'beluga', 'polarbear', 'walrus', 'greenlandshark', 'polarcod', 'bowhead', 'lionsmane', 'brittlestar', 'icealgae', 'arcticice'];
  P0.noRays = true;
  const floor = P0.floor = (x, z) => -15 + fbm(x * 0.05, 3.1, z * 0.05, 3) * 1.2 + Math.max(0, -z - 14) * 0.15;
  // ---- the pack ice, with a lead (a long crack of open water) running through it
  const leadX = (z) => 2 + Math.sin(z * 0.06) * 0.6, leadW = (z) => 3 + Math.sin(z * 0.17 + 1) * 0.5;
  const iceUnder = (x, z) => -1.5 - fbm(x * 0.08, 6.2, z * 0.08, 4) * 0.9 - fbm(x * 0.5, 1.7, z * 0.5, 2) * 0.12;
  const S = 90, N = [70, 100, 140][Qm]; const ig = new THREE.PlaneGeometry(S, S, N, N); ig.rotateX(Math.PI / 2);
  { const p = ig.attributes.position, col = new Float32Array(p.count * 3);
    const cell = S / N;
    for (let i = 0; i < p.count; i++) { let x = p.getX(i); const z = p.getZ(i); const dx = x - leadX(z); // snap vertices next to the lead onto its edges: smooth, not stepped
      if (Math.abs(dx) < leadW(z) + cell * 0.9) { x = leadX(z) + Math.sign(dx || 1) * (leadW(z) + 0.01); p.setX(i, x); } p.setY(i, iceUnder(x, z)); const al = Math.max(0, fbm(x * 0.06, 4.4, z * 0.06, 3) * 1.8 - 0.3); col.set([1 - al * 0.45, 1 - al * 0.5, 1 - al * 0.72], i * 3); }
    ig.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const idx = ig.index.array, keepIdx = [];
    for (let t = 0; t < idx.length; t += 3) { let cx = 0, cz = 0; for (let k = 0; k < 3; k++) { cx += p.getX(idx[t + k]) / 3; cz += p.getZ(idx[t + k]) / 3; } if (Math.abs(cx - leadX(cz)) > leadW(cz)) keepIdx.push(idx[t], idx[t + 1], idx[t + 2]); }
    ig.setIndex(keepIdx); ig.computeVertexNormals(); }
  const iceMat = uwMat({ map: tex('ice', iceTex), vertexColors: true, caus: 0.15, emissive: 0x4a7a8a, side: THREE.DoubleSide });
  P0.add(new THREE.Mesh(ig, iceMat));
  // the lead's ice walls: rough, from the underside of the ice up through the surface, bluer lower down
  P0.add(new THREE.Mesh(iceWall([(z) => leadX(z) - leadW(z), (z) => leadX(z) + leadW(z)], iceUnder, -45, 45), uwMat({ map: tex('ice', iceTex), vertexColors: true, caus: 0.1, emissive: 0x24505c, side: THREE.DoubleSide })));
  // broken blocks of ice floating along the edges of the lead
  { const n = [6, 10, 16][Qm], bg = P.rockGeo(19, 1, 0.25, 0.45); const im = new THREE.InstancedMesh(bg, uwMat({ map: tex('ice', iceTex), caus: 0.15, emissive: 0x3a6a78 }), n); const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
    for (let i = 0; i < n; i++) { const z = -20 + r() * 34, sd = r() < 0.5 ? -1 : 1, x = leadX(z) + sd * (leadW(z) - 0.4 - r() * 1.2), sc = 0.4 + r() * 0.8; Q.setFromEuler(E.set(r() * 0.4, r() * TAU, r() * 0.4)); M.compose(V(x, -0.15 * sc, z), Q, V(sc * 1.4, sc * 0.6, sc)); im.setMatrixAt(i, M); }
    im.computeBoundingSphere(); P0.add(im); }
  for (const [x, z, id] of [[-4, 3, 'arcticice'], [-7, -6, 'icealgae'], [9, -2, 'icealgae']]) { const o = new THREE.Object3D(); o.position.set(x, iceUnder(x, z) - 0.3, z); P0.add(o); P0.animal(id, o, 2.5); }
  // ---- the sea floor: grey mud and gravel, empty clam shells where the walruses have fed, brittle stars, white anemones
  P0.add(P.seabed({ size: 120, seg: [60, 90, 120][Qm], height: floor, map: sandTex(), tint: 0x9c9a90, ripple: 0.2, repeat: 26, map2: photo('rubble'), normal2: photo('rubble', true), map2Rep: 3, blend: (x, z) => Math.min(1, Math.max(0, fbm(x * 0.1, 2, z * 0.1, 2) * 1.4 + 0.4)) }).mesh);
  { const n = [120, 220, 350][Qm]; const g = new THREE.SphereGeometry(0.035, 8, 4, 0, TAU, 0, Math.PI / 2); g.scale(1, 0.35, 0.8); const im = new THREE.InstancedMesh(g, uwMat({ color: 0xe8e2d6, caus: 0.4, side: THREE.DoubleSide }), n);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
    for (let i = 0; i < n; i++) { const x = (r() - 0.5) * 12, z = -2 - r() * 10; Q.setFromEuler(E.set(r() < 0.5 ? Math.PI : 0, r() * TAU, (r() - 0.5) * 0.4)); M.compose(V(x, floor(x, z) + 0.01, z), Q, V(1, 1, 1).multiplyScalar(0.7 + r() * 0.7)); im.setMatrixAt(i, M); }
    im.computeBoundingSphere(); P0.add(im); }
  for (let i = 0; i < [4, 6, 9][Qm]; i++) { const b = scan('brittlestar', { k: 1.1 }); const x = -6 + r() * 12, z = -1 - r() * 9; b.position.set(x, floor(x, z), z); b.rotation.y = r() * TAU; P0.add(b); if (i < 2) P0.animal('brittlestar', b, 0.25, 0.02); }
  for (let i = 0; i < [3, 4, 6][Qm]; i++) { const an = creature(P.anemoneGeo(0.14, 70, 11 + i), { map: tex('anemA', () => P.anemoneTex()), motion: 'sway', axis: [0, 1, 0], half: 0.25, amp: 0.1, rate: 0.4, side: THREE.FrontSide, color: 0xfff0e8 });
    an.children[0].material.userData.u.uCtr.value.set(0, 0.05, 0); const x = -8 + r() * 16, z = -3 - r() * 9; an.position.set(x, floor(x, z), z); an.scale.set(1.2, 1.6, 1.2); P0.add(an); P0.ticks.push(an.tick); }
  // ---- walruses rooting for clams, nose down, a puff of mud now and then
  const wmap = tex('walrus', () => bodyTex(256, 128, (x, W, H, Y) => { const rr = rng(65); x.fillStyle = '#a77560'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 160; i++) { x.strokeStyle = 'rgba(90,55,40,0.35)'; x.lineWidth = 1; x.beginPath(); const px = rr() * W, py = rr() * H; x.moveTo(px, py); x.lineTo(px + (rr() - 0.5) * 6, py + 8 + rr() * 10); x.stroke(); } // wrinkles
    x.fillStyle = '#c9a48c'; for (const v of [0.35, 0.65]) { x.beginPath(); x.ellipse(W * 0.95, Y(v), W * 0.04, H * 0.08, 0, 0, TAU); x.fill(); } })); // the pale whisker pad
  const tuskM = uwMat({ map: tex('tusk', tuskTex), caus: 0.4 });
  const puffMap = tex('mud', () => canvasTex(64, 64, (x, W, H) => { const g = x.createRadialGradient(W / 2, H / 2, 2, W / 2, H / 2, W / 2); g.addColorStop(0, 'rgba(120,110,90,0.8)'); g.addColorStop(1, 'rgba(120,110,90,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); }));
  for (let i = 0; i < [1, 2, 2][Qm]; i++) { const L = 3.0 - i * 0.4; const wg = sealGeo(L, { head: 0.15, snout: 0.085 }); wg.scale(1, 1.45, 1.5); wg.computeBoundingBox(); const w = creature(wg, { map: wmap, motion: 'swim', amp: 0.05, rate: 0.3 });
    for (const sd of [-1, 1]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.007 * L, 0.02 * L, 0.24 * L, 8), tuskM); t.position.set(0.47 * L, -0.15 * L, sd * 0.035 * L); t.rotation.z = 0.25; w.add(t); } // two long tusks pointing down
    const pivot = new THREE.Group(); w.rotation.z = -0.35; pivot.add(w); pivot.tick = (dt) => w.tick(dt); P0.add(pivot);
    P0.ticks.push(crawl(pivot, { box: [-4 + i * 4, -1 + i * 4, -15, -14.99, -9, -3], speed: 0.25, floor, above: 0.3 * L * 0.5 + 0.2, seed: 270 + i, turn: 0.4 }));
    const puff = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffMap, transparent: true, depthWrite: false })); puff.visible = false; P0.add(puff); let next = 3 + r() * 4, age = -1;
    P0.ticks.push((dt) => { next -= dt; if (next < 0 && age < 0) { age = 0; next = 5 + r() * 5; const f = V(Math.cos(pivot.rotation.y), 0, -Math.sin(pivot.rotation.y)); puff.position.copy(pivot.position).addScaledVector(f, L * 0.5); puff.position.y = floor(puff.position.x, puff.position.z) + 0.2; }
      if (age >= 0) { age += dt; const t = age / 3; puff.visible = true; puff.scale.setScalar(0.3 + t * 1.5); puff.material.opacity = Math.max(0, 0.7 * (1 - t)); puff.position.y += dt * 0.08; if (t >= 1) { age = -1; puff.visible = false; } } });
    P0.animal('walrus', pivot, L * 0.45); }
  // ---- a Greenland shark cruising slowly just above the floor, a copepod hanging from one eye
  { const L = 4.4; const sh = creature(sharkGeo(L), { map: tex('gshark', () => bodyTex(512, 128, (x, W, H, Y) => { const rr = rng(66); x.fillStyle = '#5e5a54'; x.fillRect(0, 0, W, H); for (let i = 0; i < 700; i++) { x.fillStyle = rr() < 0.5 ? 'rgba(30,28,26,0.35)' : 'rgba(150,146,138,0.25)'; x.fillRect(rr() * W, rr() * H, 1 + rr() * 3, 1 + rr() * 2); } x.fillStyle = '#7a766e'; for (const v of [0, 1]) { x.beginPath(); x.ellipse(W * 0.5, Y(v), W * 0.5, H * 0.08, 0, 0, TAU); x.fill(); } x.fillStyle = '#101010'; for (const v of [0.36, 0.64]) { x.beginPath(); x.arc(W * 0.9, Y(v), 2.5, 0, TAU); x.fill(); } })), motion: 'swim', amp: 0.06, rate: 0.25, k: 2.5 });
    const cop = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.01, 0.07, 5), uwMat({ color: 0xf2efe6, caus: 0.3, emissive: 0x202020 })); cop.position.set(0.41 * L, 0.02 * L, -0.055 * L); cop.rotation.x = 0.4; sh.add(cop);
    P0.add(sh); P0.ticks.push(cruise(sh, { c: V(-2, -12.6, -6), rx: 9, rz: 6, speed: 0.33, bob: 0.25, a0: 1.0 })); P0.animal('greenlandshark', sh, 1.6); }
  // ---- narwhals travelling up and down the lead, the males with tusks; belugas a little deeper
  { const geo = P.deepWhaleGeo('narwhal', 4.2), map = tex('narwhal', narwhalTex), tg = tuskGeo(2.3);
    for (let i = 0; i < [3, 4, 5][Qm]; i++) { const L = 4.2; const nw = creature(geo, { map, motion: 'swim', amp: 0.06, rate: 0.5 });
      if (i % 3 !== 2) { const t = new THREE.Mesh(tg, tuskM); t.position.set(0.5 * L - 0.02, 0.0, -0.025 * L); nw.add(t); } // most males carry a tusk; females almost never do
      nw.scale.setScalar(0.9 + r() * 0.2); P0.add(nw);
      P0.ticks.push(cruise(nw, { c: V(leadX(-6), -3.6 - (i % 2) * 0.8, -6 + i * 1.5), rx: 1.4, rz: 13, speed: 1.6, bob: 0.4, bobK: 3, bobP: i, a0: i * 0.5, roll: 0.1 })); P0.animal('narwhal', nw, 1.8); } }
  { const geo = P.deepWhaleGeo('beluga', 4.0);
    for (let i = 0; i < [3, 4, 5][Qm]; i++) { const young = i === 1; const bl = creature(geo, { map: tex(young ? 'belugaG' : 'beluga', () => belugaTex(young)), motion: 'swim', amp: 0.06, rate: 0.45 }); if (young) bl.scale.setScalar(0.62); P0.add(bl);
      P0.ticks.push(cruise(bl, { c: V(-1, -6.5 - (i % 3) * 0.6, -7), rx: 8, rz: 9, speed: 1.3, bob: 0.6, a0: 3 + i * 0.35, dir: -1 })); P0.animal('beluga', bl, young ? 1.1 : 1.6); } }
  // ---- a bowhead whale passing far off
  { const bw = creature(P.deepWhaleGeo('bowhead', 15), { map: tex('bowhead', bowheadTex), motion: 'swim', amp: 0.04, rate: 0.15 }); P0.add(bw);
    P0.ticks.push(cruise(bw, { c: V(0, -8.5, -14), rx: 24, rz: 14, speed: 1.4, bob: 0.4, a0: 2.2 })); P0.animal('bowhead', bw, 5); }
  // ---- a polar bear paddling across the lead at the surface, big front paws pulling, back legs trailing
  { const L = 2.1, fur = uwMat({ map: tex('bear', () => furTex('#efe8d6', 'rgba(255,252,240,0.4)', 67)), caus: 0.6 });
    const bear = creature(bearGeo(L), { map: tex('bearF', () => furTex('#efe8d6', 'rgba(255,252,240,0.4)', 67, true)), motion: 'swim', amp: 0.01, rate: 0.4 });
    const legG = merge([(() => { const g = new THREE.CylinderGeometry(0.21, 0.13, 0.7, 12, 3); g.translate(0, -0.3, 0); return g; })(), (() => { const g = new THREE.SphereGeometry(0.21, 12, 8); g.translate(0, 0.05, 0); return g; })(), (() => { const g = new THREE.SphereGeometry(0.16, 12, 8); g.scale(1.25, 0.62, 1.1); g.translate(0.05, -0.66, 0); return g; })()]); const legs = [];
    for (const [x, sd, front] of [[0.16 * L, 1, 1], [0.16 * L, -1, 1], [-0.3 * L, 1, 0], [-0.3 * L, -1, 0]]) { const lg = new THREE.Mesh(legG, fur); lg.position.set(x, -0.26, sd * 0.2); bear.add(lg); legs.push([lg, sd, front]); } // shoulders and hips, under the body
    const pivot = new THREE.Group(); bear.rotation.z = 0.12; pivot.add(bear); pivot.tick = (dt) => bear.tick(dt); P0.add(pivot); let t = 0;
    P0.ticks.push(cruise(pivot, { c: V(leadX(-4), -0.3, -4), rx: 0.8, rz: 7, speed: 0.6, bob: 0.04, a0: 0.3 }));
    P0.ticks.push((dt) => { t += dt; for (const [lg, sd, front] of legs) lg.rotation.z = front ? Math.sin(t * 2.4 + (sd > 0 ? 0 : Math.PI)) * 0.9 - 0.2 : -0.9 + Math.sin(t * 2.4 + (sd > 0 ? 1 : 1 + Math.PI)) * 0.25; });
    P0.animal('polarbear', pivot, 1.1); }
  // ---- polar cod: a school sheltering under the ice
  school(P0, 'polarcod', { geo: P.fishGeo('slim', 0.2), map: tex('pcod', () => canvasTex(128, 64, (x, W, H) => { const Y = (v) => H * (1 - v * FV0); x.fillStyle = '#c8ccc8'; x.fillRect(0, 0, W, H); x.fillStyle = '#6a6458'; x.fillRect(0, Y(0.62), W, Y(0.38) - Y(0.62)); x.fillStyle = 'rgba(50,46,40,0.6)'; for (let i = 0; i < 60; i++) x.fillRect(Math.random() * W, Y(0.4 + Math.random() * 0.2), 1.5, 1.5); x.fillStyle = '#9a9a92'; x.fillRect(0, 0, W, H * (1 - FV0) + 1); })),
    n: [60, 100, 160][Qm], centre: V(-5, -3.8, -3), path: (tt) => V(Math.sin(tt * 0.06) * 4, Math.sin(tt * 0.2) * 0.25, Math.cos(tt * 0.05) * 3), shape: [3, 0.6, 2.5], speed: 0.4, avoid: 1.5, len: 0.2, amp: 0.22, size: [0.8, 1.25] });
  // ---- lion's mane jellyfish drifting, their manes trailing
  for (let i = 0; i < [1, 2, 3][Qm]; i++) { const R = 0.45 + i * 0.12, T = 3.5 + i; const g = jellyGeo(R, T, [50, 80, 120][Qm], 7 + i);
    const j = creature(g, { color: 0xe0844a, motion: 'pulse', half: T + R * 0.6, amp: 0.18, rate: 0.35, transparent: true, opacity: 0.6, emissive: 0x281008, depthWrite: false });
    j.children[0].material.userData.u.uCtr.value.set(0, -T, 0); const c = V(-7 + i * 7, -5.5 - i * 0.8, -9 + i * 3); j.position.copy(c); P0.add(j); const ph = r() * 10;
    P0.ticks.push((dt) => { j.tick(dt); const tt = performance.now() / 1000 + ph; j.position.set(c.x + Math.sin(tt * 0.05) * 1.5, c.y + Math.sin(tt * 0.35) * 0.15, c.z + Math.cos(tt * 0.04) * 1.2); });
    P0.animal('lionsmane', j, R + 0.3, -0.3); }
  P0.start = { p: V(-3, -6, 10), yaw: 0, pitch: 0.15 }; P0.bounds = { r: 34, top: -3.0, bottom: -14 };
  return P0;
}
