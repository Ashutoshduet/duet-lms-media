// DUET Ocean Lab 360 · puts the extra sea life (life2.js) into each dive site, near where the student starts.
import * as THREE from 'three';
import { wander, cruise } from './places.js';
import { scan } from './models.js';
import { make } from './life2.js';
import { rng, TAU } from './proc.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
// what goes where: [id, count at best quality, how it lives, options]
const PLAN = {
  reef: [['mushroom', 4, 'bottom'], ['bubble', 2, 'bottom'], ['leather', 2, 'bottom'], ['seawhip', 3, 'bottom'], ['organpipe', 2, 'bottom'], ['firecoral', 2, 'bottom'],
    ['halimeda', 4, 'bottom'], ['seagrapes', 3, 'bottom'], ['coralline', 3, 'bottom', { lift: -0.02 }], ['cowrie', 3, 'bottom'], ['cone', 2, 'bottom'], ['triton', 1, 'bottom'],
    ['nudibranch', 4, 'bottom'], ['mantis', 2, 'bottom'], ['featherstar', 3, 'bottom', { lift: 0.05 }], ['treeworm', 3, 'bottom'],
    ['lionfish', 2, 'swim', { a: 0.3, b: 0.9, speed: 0.08 }], ['butterfly', 4, 'swim', { a: 0.5, b: 1.8, speed: 0.3 }], ['angel', 2, 'swim', { a: 0.6, b: 2, speed: 0.25 }], ['trigger', 2, 'swim', { a: 0.4, b: 1.6, speed: 0.3 }],
    ['idol', 3, 'swim', { a: 0.6, b: 2, speed: 0.3 }], ['wrasse', 3, 'swim', { a: 0.2, b: 1, speed: 0.4 }], ['boxfish', 2, 'swim', { a: 0.4, b: 1.4, speed: 0.15 }], ['mandarin', 2, 'swim', { a: 0.05, b: 0.25, speed: 0.06 }],
    ['cuttlefish', 1, 'swim', { a: 0.6, b: 1.4, speed: 0.12 }], ['seasnake', 1, 'swim', { a: 0.3, b: 2.5, speed: 0.35 }], ['hawksbill', 1, 'turtle', { tint: 0xd8a868, c: [3, 2.2, -3], rx: 4, rz: 6 }],
    ['padina', 3, 'bottom'], ['dictyota', 3, 'bottom'], ['valonia', 3, 'bottom'], ['polysiphonia', 2, 'bottom'], ['plankton', 1, 'lens'], ['ascidia', 2, 'bottom']],
  grass: [['seahorse', 3, 'bottom', { lift: 0.12 }], ['chank', 2, 'bottom'], ['scallop', 3, 'bottom'], ['sanddollar', 4, 'bottom'], ['pearloyster', 3, 'bottom'], ['sealettuce', 4, 'bottom'], ['gracilaria', 4, 'bottom'],
    ['seapen', 4, 'bottom'], ['hermitcrab', 3, 'crawl', { speed: 0.03 }], ['stingray', 2, 'crawl', { speed: 0.12, lift: 0.08 }], ['cuttlefish', 1, 'swim', { a: 0.4, b: 1.2, speed: 0.12 }],
    ['halophila', 6, 'bottom'], ['posidonia', 4, 'bottom'], ['acetabularia', 2, 'bottom'], ['padina', 2, 'bottom'], ['kappaphycus', 1, 'raft'],
    ['minis', 1, 'lens'], ['adamsia', 2, 'crawl', { speed: 0.03 }], ['balanoglossus', 3, 'bottom']],
  kelp: [['otter', 2, 'surface'], ['sealion', 2, 'cruise', { c: [0, 4, -4], rx: 8, rz: 5, speed: 1.6 }], ['lobster', 2, 'bottom'], ['nudibranch', 2, 'bottom'], ['sealettuce', 2, 'bottom'], ['laminaria', 4, 'bottom'], ['gelidium', 3, 'bottom'], ['polysiphonia', 2, 'bottom'],
    ['greatwhite', 1, 'cruise', { c: [0, 0.5, -13], rx: 12, rz: 7, speed: 1.1 }]],
  blue: [['orca', 3, 'cruise', { c: [0, 2, -14], rx: 16, rz: 9, speed: 2.2, pod: true }], ['humpback', 1, 'cruise', { c: [0, -6, -22], rx: 24, rz: 12, speed: 1.4 }], ['hammerhead', 3, 'cruise', { c: [0, -3, -10], rx: 10, rz: 8, speed: 1.0, pod: true }],
    ['eagleray', 2, 'cruise', { c: [0, -1, -6], rx: 7, rz: 5, speed: 0.8 }], ['oliveridley', 1, 'turtle', { tint: 0x9aa070, c: [0, 4, -5], rx: 6, rz: 4 }], ['sargassum', 5, 'surface'], ['plankton', 1, 'lens'], ['physalia', 3, 'surface'], ['salpa', 2, 'cruise', { c: [4, -1, -8], rx: 6, rz: 4, speed: 0.25 }]],
  wreck: [['lionfish', 3, 'swim', { a: 0.5, b: 2, speed: 0.08 }], ['lobster', 2, 'bottom'], ['stingray', 1, 'crawl', { speed: 0.12, lift: 0.08 }], ['nudibranch', 2, 'bottom'], ['ascidia', 4, 'bottom'], ['lamprey', 2, 'swim', { a: 0.2, b: 1, speed: 0.3 }]],
  tidepool: [['fucus', 4, 'bottom'], ['porphyra', 4, 'bottom'], ['nereis', 2, 'crawl', { speed: 0.02, lift: 0.01 }]],
  mangrove: [['propagule', 3, 'bottom'], ['nereis', 3, 'crawl', { speed: 0.02, lift: 0.01 }]],
  city: [['lobster', 1, 'bottom'], ['gracilaria', 4, 'bottom'], ['sealettuce', 3, 'bottom'], ['cuttlefish', 1, 'swim', { a: 0.5, b: 1.5, speed: 0.12 }],
    ['scoliodon', 3, 'swim', { a: 0.8, b: 2.5, speed: 0.5 }], ['electricray', 1, 'crawl', { speed: 0.05, lift: 0.06 }]],
};
const FIND = { reef: ['lionfish', 'butterfly', 'angel', 'nudibranch', 'hawksbill', 'seasnake', 'diatom'], grass: ['seahorse', 'stingray', 'chank', 'scallop', 'hermitcrab', 'sanddollar', 'halophila', 'kappaphycus', 'adamsia', 'balanoglossus', 'branchiostoma'], kelp: ['otter', 'sealion', 'lobster', 'laminaria', 'greatwhite'], tidepool: ['fucus', 'nereis'], mangrove: ['propagule', 'nereis'],
  blue: ['orca', 'humpback', 'hammerhead', 'eagleray', 'oliveridley', 'physalia', 'salpa'], wreck: ['lionfish', 'lobster', 'ascidia', 'lamprey'], city: ['lobster', 'gracilaria', 'scoliodon', 'electricray'] };

export function addLife2(P0, site, ctx) {
  const plan = PLAN[site]; if (!plan) return;
  const r = rng(site.length * 97 + 5), k = [0.5, 0.75, 1][ctx.q] ?? 1;
  const ground = P0.solid || P0.floor || (() => -1e5); const st = P0.start.p, yaw = P0.start.yaw || 0;
  const f = V(-Math.sin(yaw), 0, -Math.cos(yaw)), rt = V(Math.cos(yaw), 0, -Math.sin(yaw));
  // spots already taken by corals, rocks' animals and the new things themselves, so nothing grows inside something else
  P0.group.updateMatrixWorld(true); const taken = P0.animals.filter((a) => a.obj && !a.school).map((a) => { const p = a.obj.getWorldPosition(V(0, 0, 0)); return [p.x, p.z, Math.min(a.r, 1.2)]; });
  if (P0.foot2) taken.push(...P0.foot2); // big wrecks and the like
  const free = (x, z, rr) => taken.every(([tx, tz, tr]) => (x - tx) ** 2 + (z - tz) ** 2 > (tr + rr) ** 2);
  const near = (d0 = 2, d1 = 11, side = 6, rr = 0.3) => { let x = 0, z = 0; for (let t = 0; t < 12; t++) { const d = d0 + r() * (d1 - d0), s = (r() - 0.5) * 2 * side; x = st.x + f.x * d + rt.x * s; z = st.z + f.z * d + rt.z * s; if (free(x, z, rr)) break; } taken.push([x, z, rr]); return [x, z]; };
  const add = (id, g, rr) => { P0.add(g); P0.animal(id, g, rr ?? g.userData.r ?? 0.3, g.userData.yc ?? 0.05); };
  for (const [id, n0, mode, o = {}] of plan) {
    const n = Math.max(1, Math.round(n0 * k));
    if (mode === 'turtle') { // a turtle scan, tinted to the species' colour
      const tur = scan('seaturtle', { play: true, onLoad: (h, m) => m.traverse((q) => { for (const mm of [].concat(q.material || [])) if (mm && mm.color) mm.color.multiply(new THREE.Color(o.tint)); }) }); tur.userData.speed = 0.7;
      P0.add(tur); P0.ticks.push(cruise(tur, { c: V(st.x + o.c[0], st.y + o.c[1], st.z + o.c[2]), rx: o.rx, rz: o.rz, speed: 0.45, bob: 0.4, a0: r() * TAU })); P0.animal(id, tur, 0.7); continue;
    }
    if (mode === 'lens') { // plankton, magnified in a glass bubble floating in front of the start; each one inside can be tapped
      const g = make(id); if (!g) continue; g.position.set(st.x + f.x * 2.8 + rt.x * 1.5, st.y - 0.45, st.z + f.z * 2.8 + rt.z * 1.5); P0.add(g); /* a little to the right and below the view, so the reef itself is what you see first */ P0.ticks.push(g.tick); for (const [kid, o2, rr] of g.userData.kids) P0.animal(kid, o2, rr); continue; }
    if (mode === 'raft') { // a seaweed farm raft floating at the surface, a little ahead
      const g = make(id); if (!g) continue; const [x, z] = near(4, 9, 3, 1.6); g.position.set(x, -0.05, z); g.rotation.y = r() * TAU; P0.add(g); P0.ticks.push(g.tick); add(id, g); continue; }
    if (mode === 'cruise') { for (let i = 0; i < n; i++) { const g = make(id); if (!g) break; const c = V(st.x + o.c[0] + (o.pod ? 0 : (r() - 0.5) * 6), st.y + o.c[1] + (o.pod ? i * 1.2 - 1 : (r() - 0.5) * 3), st.z + o.c[2]);
      P0.ticks.push(cruise(g, { c, rx: o.rx + (o.pod ? i * 1.5 : 0), rz: o.rz + (o.pod ? i : 0), speed: o.speed, bob: 0.6, a0: o.pod ? i * 0.35 : r() * TAU, roll: 0.1, pod: o.pod ? site + id : undefined })); add(id, g); } continue; }
    if (mode === 'surface') { for (let i = 0; i < n; i++) { const g = make(id); if (!g) break; const [x, z] = near(3, 18, 10); g.position.set(x, -0.3 - r() * 0.2, z); g.rotation.y = r() * TAU; const ph = r() * 10, x0 = x, z0 = z;
      P0.ticks.push((dt) => { g.tick(dt); const t = performance.now() / 1000 + ph; g.position.x = x0 + Math.sin(t * 0.05) * 1.5; g.position.z = z0 + Math.cos(t * 0.04) * 1.5; g.position.y = -0.3 + Math.sin(t * 0.8) * 0.06; }); add(id, g); } continue; }
    if (mode === 'swim') { const [cx, cz] = near(3, 10, 5); const gy = ground(cx, cz); for (let i = 0; i < n; i++) { const g = make(id); if (!g) break;
      P0.ticks.push(wander(g, { box: [cx - 3, cx + 3, gy + o.a, gy + o.b, cz - 3, cz + 3], speed: o.speed ?? 0.25, floor: ground, above: o.a, seed: 300 + i + id.length * 7, turn: 0.6 })); add(id, g); } continue; }
    if (mode === 'crawl') { for (let i = 0; i < n; i++) { const g = make(id); if (!g) break; const [cx, cz] = near(2, 9, 5); const gy = ground(cx, cz) + (o.lift ?? 0.02);
      const t = wander(g, { box: [cx - 2.5, cx + 2.5, gy, gy + 0.01, cz - 2.5, cz + 2.5], speed: o.speed ?? 0.05, floor: ground, above: o.lift ?? 0.02, seed: 500 + i + id.length * 11, turn: 0.4 });
      P0.ticks.push((dt) => { t(dt); g.position.y = ground(g.position.x, g.position.z) + (o.lift ?? 0.02); g.rotation.z = 0; }); add(id, g); } continue; }
    for (let i = 0; i < n; i++) { const g = make(id); if (!g) break; const [x, z] = near(1.5, 10, 6, (g.userData.r ?? 0.3) * 0.8); g.position.set(x, ground(x, z) + (o.lift ?? 0), z); g.rotation.y = r() * TAU; if (id === 'featherstar' || id === 'treeworm') g.rotation.x = (r() - 0.5) * 0.3; P0.ticks.push(g.tick); add(id, g); }
  }
  for (const id of FIND[site] || []) if (!P0.finds.includes(id)) P0.finds.push(id);
}
