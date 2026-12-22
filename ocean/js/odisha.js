// DUET Ocean Lab 360 · the Odisha coast in the nesting season: shallow, sandy, greenish water off a river mouth in the Bay of
// Bengal, olive ridley turtles everywhere heading for the beach (one pair mating on the way), jellyfish for them to eat,
// a shoal of sardines and a pair of round-headed Irrawaddy dolphins.
import * as THREE from 'three';
import { uwMat } from './water.js';
import { scan } from './models.js';
import * as P from './proc.js';
import { base, school, gschool, keep, cruise, creature, sandTex, photo } from './places.js';

const { TAU, rng, fbm, canvasTex, finGeo, FV0 } = P;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TEX = {}; const tex = (k, f) => TEX[k] || (TEX[k] = keep(f()));
const olive = (h, m) => m.traverse((q) => { for (const mm of [].concat(q.material || [])) if (mm && mm.color) mm.color.multiply(new THREE.Color(0xa8b07a)); });

export async function odisha(ctx) {
  const P0 = base('odisha', 'odisha'); const r = rng(331); const Qm = ctx.q;
  P0.finds = ['oliveridley', 'arribada', 'irrawaddy', 'sardine', 'hilsa', 'pomfret', 'jellyfish'];
  // the floor shelves up towards the beach ahead (-z)
  const floor = P0.floor = (x, z) => -6.5 + fbm(x * 0.06, 2.4, z * 0.06, 3) * 0.5 + Math.max(0, -z - 8) * 0.12 + Math.sin(x * 1.3 + z * 0.4) * 0.04;
  P0.add(P.seabed({ size: 140, seg: [70, 100, 130][Qm], height: floor, map: sandTex(), tint: 0xc8b890, ripple: 1.2, repeat: 30, map2: photo('rubble'), normal2: photo('rubble', true), map2Rep: 3, blend: (x, z) => Math.min(1, Math.max(0, fbm(x * 0.08, 5, z * 0.08, 2) * 1.2 - 0.2)) }).mesh);
  // shells and a few washed-in sticks
  { const n = [60, 100, 160][Qm]; const g = new THREE.SphereGeometry(0.03, 8, 4, 0, TAU, 0, Math.PI / 2); g.scale(1, 0.4, 0.85); const im = new THREE.InstancedMesh(g, uwMat({ color: 0xeadfca, caus: 0.8, side: THREE.DoubleSide }), n);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
    for (let i = 0; i < n; i++) { const x = (r() - 0.5) * 24, z = 6 - r() * 22; Q.setFromEuler(E.set(r() < 0.5 ? Math.PI : 0, r() * TAU, 0)); M.compose(V(x, floor(x, z) + 0.01, z), Q, V(1, 1, 1).multiplyScalar(0.6 + r() * 0.8)); im.setMatrixAt(i, M); }
    im.computeBoundingSphere(); P0.add(im); }
  // ---- olive ridleys: loops that sweep in towards the beach and back out
  const nT = [6, 10, 16][Qm];
  for (let i = 0; i < nT; i++) { const t = scan('seaturtle', { play: true, k: 0.62 + r() * 0.12, onLoad: olive }); t.userData.speed = 0.6 + r() * 0.3; P0.add(t);
    P0.ticks.push(cruise(t, { c: V(-8 + (i % 5) * 4, -2.4 - (i % 3) * 1.1, -6 - (i % 4) * 1.5), rx: 3 + (i % 3), rz: 7 + (i % 4) * 2, speed: 0.45 + r() * 0.2, bob: 0.4, bobP: i, a0: i * 0.9, dir: i % 2 ? 1 : -1 }));
    P0.animal('oliveridley', t, 0.45, 0); }
  // a mating pair swimming together, the male on top
  { const pair = new THREE.Group(); const f = scan('seaturtle', { play: true, k: 0.7, onLoad: olive }), m = scan('seaturtle', { play: true, k: 0.64, onLoad: olive }); m.position.set(-0.05, 0.22, 0); m.rotation.z = 0.05; pair.add(f, m); f.userData.speed = 0.35; m.userData.speed = 0.25;
    pair.tick = (dt) => { f.tick(dt); m.tick(dt); }; P0.add(pair); P0.ticks.push(cruise(pair, { c: V(2, -3.2, -2), rx: 2.5, rz: 3.5, speed: 0.25, bob: 0.2, a0: 1.2 })); P0.animal('oliveridley', pair, 0.6, 0.1); }
  { const o = new THREE.Object3D(); o.position.set(0, -2.5, -12); P0.add(o); P0.animal('arribada', o, 3); } // where the turtles all head: the beach
  // ---- jellyfish drifting (turtle food)
  for (let i = 0; i < [3, 5, 7][Qm]; i++) { const j = scan('jellyfish', { motion: 'pulse', amp: 0.16, rate: 0.5, transparent: true, opacity: 0.6, double: true, depthWrite: false, centreY: true, emissive: 0x2a3a3a, k: 0.5 + r() * 0.3 }); const c = V(-6 + r() * 12, -2.2 - r() * 2.5, -3 - r() * 8); j.position.copy(c); P0.add(j); const ph = r() * 10;
    P0.ticks.push((dt) => { j.tick(dt); const tt = performance.now() / 1000 + ph; j.position.set(c.x + Math.sin(tt * 0.07) * 1.2, c.y + Math.sin(tt * 0.4) * 0.12, c.z + Math.cos(tt * 0.05) * 1.0); }); if (i < 2) P0.animal('jellyfish', j, 0.3); }
  // ---- a shoal of sardines
  const CH = Qm < 2 ? { N: 4, along: 4, cheap: true } : { N: 4, along: 6, cheap: true };
  gschool(P0, 'sardine', { mode: 'stream', geo: P.fishGeo('slim', 0.16, CH), map: tex('sard', () => P.fishTex('sardine')), A: 10, B: 7, rise: 0.4, speed: 1.3, band: 16, W: 1.8, Hs: 0.6, n: [250, 600, 1400][Qm], centre: V(4, -3.4, -6), avoid: 2.4, len: 0.16, seed: 701 });
  // ---- hilsa (ilish) on their way to the river mouths to spawn, and silver pomfret near the floor
  gschool(P0, 'hilsa', { mode: 'stream', geo: P.fishGeo('hilsa', 0.4, CH), map: tex('hilsa', () => P.fishTex('hilsa')), A: 12, B: 8, rise: 0.3, speed: 1.7, band: 10, W: 1.4, Hs: 0.45, n: [60, 160, 360][Qm], centre: V(-2, -2.6, -4), avoid: 2.4, len: 0.4, size: [0.85, 1.15], seed: 702 });
  gschool(P0, 'pomfret', { mode: 'cloud', geo: P.fishGeo('pomfret', 0.3, { N: 6, along: 6 }), map: tex('pomf', () => P.fishTex('pomfret')), n: [14, 30, 60][Qm], centre: V(3, -4.7, -3), path: (t) => V(Math.sin(t * 0.04) * 3, 0, Math.cos(t * 0.03) * 2), shape: [2, 0.4, 1.5], wander: 0.6, turn: 0.9, dir: V(1, 0, 0.2), avoid: 1.8, len: 0.3, size: [0.85, 1.15], flash: 0.4, seed: 703 });
  // ---- Irrawaddy dolphins: round heads, no beak, a small rounded dorsal fin
  {
    for (let i = 0; i < 2; i++) { const d = scan('irrawaddy', { motion: 'swim', amp: 0.06, rate: 0.7, centreY: true }); // an artist's model of a pesut (Irrawaddy dolphin)
      if (i) d.scale.setScalar(0.85); P0.add(d);
      P0.ticks.push(cruise(d, { c: V(-3, -3.4 + i * 0.5, -5), rx: 7, rz: 6, speed: 1.6, bob: 0.6, bobK: 3, a0: 0.5 + i * 0.4, roll: 0.08, pod: 'irrawaddy' })); P0.animal('irrawaddy', d, 0.9); } }
  P0.start = { p: V(0, -3.5, 7), yaw: 0, pitch: -0.05 }; P0.bounds = { r: 22, top: -0.5, bottom: -5.8 };
  return P0;
}
