// DUET Ocean Lab 360 · the dive sites, built in code at real size (metres; the sea surface at y = 0).
// Each returns { group, animals, update(dt, cam), start, water, floor(x, z), bounds, finds, pickExtra(ray) }.
import * as THREE from 'three';
import { U, uwMat } from './water.js';
import { scan, scanInstances, upgradeSchool, BASE } from './models.js';
import { School } from './school.js';
import { GSchool } from './gschool.js';
import * as P from './proc.js';
import * as T from './things.js';
import { merge } from './things.js';
import { mangrove } from './mangrove.js';
import { polar } from './polar.js';
import { tidepool } from './tidepool.js';
import { arctic } from './arctic.js';
import { odisha } from './odisha.js';
import { real360 } from './real360.js';
import { surface } from './surface.js';

const { TAU, rng, fbm } = P;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
let SAND = null;
export function sandTex() { if (!SAND) { SAND = new THREE.TextureLoader().load(BASE + 'models/seabed_sand.webp'); SAND.colorSpace = THREE.SRGBColorSpace; SAND.wrapS = SAND.wrapT = THREE.RepeatWrapping; SAND.anisotropy = 8; keep(SAND); } return SAND; }
const TEX = {}; const tex = (k, f) => TEX[k] || (TEX[k] = keep(f()));
export const keep = (t) => { if (t) t.userData.keep = true; return t; }; // shared textures: kept when a dive site is left
// photo textures (Poly Haven, CC0): colour in sRGB, normal maps linear; all repeat
export function photo(name, normal = false) { return tex('ph-' + name + (normal ? '-n' : ''), () => { const t = new THREE.TextureLoader().load(BASE + 'tex/' + name + (normal ? '_n' : '') + '.webp'); t.colorSpace = normal ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }); }

// ----------------------------------------------------------------------------- movement helpers
// The site being built: the free movers below read its size, floor and walls while they run (bounds are set when the
// build ends). P0.roam says how far past its home oval a big animal may roam (open water 1.6, under ice or in a creek 1).
let CUR = null; let PODS = {}; // pods: the first animal of a pod leads, the rest keep their places beside it
const inSite = (P, obj) => P && obj.parent === P.group; // a mover held by something else (the deep dive's depth holds) keeps its own frame
// swim freely: a big animal wanders the water around its home oval (centre c, radii rx/rz, metres per second), never the
// same way twice. It heads for one spot after another, at its own changing pace and depth, faces where it goes and banks
// into its turns; it keeps out of the floor, the walls and the site's edge.
export function cruise(obj, o) {
  const P = CUR, r = rng(o.seed ?? Math.floor(Math.random() * 1e6)); const dir = o.dir ?? 1, R = (o.rx + o.rz) / 2, bob = o.bob ?? 0.3;
  let a = o.a0 ?? Math.random() * TAU; const pos = V(o.c.x + Math.cos(a) * o.rx, o.c.y, o.c.z + Math.sin(a) * o.rz);
  const h = V(-Math.sin(a) * o.rx * dir, 0, Math.cos(a) * o.rz * dir).normalize(); const tgt = V(), d = V();
  let k = null, tT = 0, sp = o.speed, spT = o.speed, yaw = Math.atan2(-h.z, h.x), roll = 0, t = r() * 100;
  const clr = () => o.clear ?? Math.max(0.4, R * 0.08), ceil = () => (inSite(P, obj) && !P.air && P.bounds.top < 0 && (o.c.y < P.bounds.top || o.pod) ? P.bounds.top - (o.clearTop ?? 0.45) : 1e9); /* (pod members set a little above their leader count too; a bear or a crocodile at the surface does not) */ // a back or a tusk must not reach the ice
  const lid = () => { const c = ceil(); return c < 1e9 || !inSite(P, obj) || P.air ? c : o.c.y + bob * 1.5 + Math.min(0.2, bob * 3 + 0.05); }; // the highest it may go: under the ice or surface, or, for a swimmer at the surface (bear, crocodile), its own level
  const open = (x, z) => { if (!inSite(P, obj)) return true; const g = P.solid || P.floor; return !g || g(x, z) + clr() < lid() - 0.3; }; // enough water there to swim in (no reef top or rock breaking the surface)
  const pick = () => { for (let n = 0; n < 8; n++) { const an = r() * TAU, q = Math.sqrt(0.1 + 0.9 * r()); tgt.set(o.c.x + Math.cos(an) * o.rx * k * q, o.c.y + (r() * 2 - 1) * bob * 1.5, o.c.z + Math.sin(an) * o.rz * k * q); if (open(tgt.x, tgt.z)) break; } tT = (R * 0.8 + 4) / Math.max(0.2, o.speed) * (0.5 + r()); };
  obj.position.copy(pos); obj.rotation.set(0, yaw, 0, 'YXZ'); obj.userData.cruise = o; // where it starts, before its first step (the test reads o)
  let lead = null, off = null; if (o.pod) { const L0 = PODS[o.pod]; if (!L0) PODS[o.pod] = { obj, h, sp: () => sp }; else { lead = L0; const lp = L0.obj.position, lh = L0.h; const dx = pos.x - lp.x, dz = pos.z - lp.z; off = V(dx * lh.x + dz * lh.z, pos.y - lp.y, -dx * lh.z + dz * lh.x); const m = off.length(), mx = 2 + R * 0.35; if (m > mx) off.multiplyScalar(mx / m); } }
  const tick = (dt) => {
    if (k === null) { k = o.k ?? (inSite(P, obj) ? P.roam ?? 1 : 1); pick(); }
    t += dt; tT -= dt;
    if (lead) { const lp = lead.obj.position, lh = lead.h; tgt.set(lp.x + lh.x * off.x - lh.z * off.z, lp.y + off.y, lp.z + lh.z * off.x + lh.x * off.z).addScaledVector(lh, 1.5); // its place in the pod, a little ahead
      spT = Math.max(o.speed * 0.5, Math.min(o.speed * 2.2, lead.sp() + (d.copy(tgt).sub(pos).dot(h)) * 0.8)); sp += (spT - sp) * Math.min(1, dt * 2); }
    else { if (tT <= 0 || d.copy(tgt).sub(pos).lengthSq() < (0.3 + R * 0.2) ** 2) pick();
      if (r() < dt * 0.12) spT = o.speed * (0.6 + r() * 0.75); sp += (spT - sp) * Math.min(1, dt * 0.4); } // its pace drifts: cruising, idling, hurrying
    d.copy(tgt).sub(pos); if (d.lengthSq() > 1e-6) d.normalize(); else d.copy(h); const turn = Math.min(1, dt * (lead ? 2 : 1) * (o.turn ?? Math.max(0.25, Math.min(1.6, sp / Math.max(0.6, R * 0.3))))); // big, slow animals turn wide; pod members turn tighter to keep their places
    h.lerp(d, turn); h.y = Math.max(-0.35, Math.min(0.35, h.y)); h.normalize(); const px = pos.x, pz = pos.z; pos.addScaledVector(h, sp * dt);
    if (!open(pos.x, pos.z) && !open(px, pz)) { tgt.set(o.c.x, o.c.y, o.c.z); tT = 3; } // already in a shallow spot (pushed or started there): swim on towards home water, no wheeling
    else if (!open(pos.x, pos.z)) { pos.x = px; pos.z = pz; const c = Math.cos(dt * 2.2), sn = Math.sin(dt * 2.2), hx = h.x; h.x = hx * c + h.z * sn; h.z = h.z * c - hx * sn; // a rock or reef top in the way: wheel round, on the spot, until there is water ahead
      if (!lead) { tgt.copy(pos).addScaledVector(h, 3 + R); tT = 2; } }
    if (inSite(P, obj)) { const b = P.bounds, rr = Math.hypot(pos.x, pos.z), lim = Math.max(4, b.r - 3); if (rr > lim) { pos.x *= lim / rr; pos.z *= lim / rr; tT = 0; }
      if (P.keepIn && !P.air) { const x0 = pos.x, z0 = pos.z; P.keepIn(pos); if (x0 !== pos.x || z0 !== pos.z) tT = 0; }
      const g = P.solid || P.floor; if (g) { const f = g(pos.x, pos.z) + clr(); if (pos.y < f) { pos.y = f; if (tgt.y < f + 0.5) tgt.y = f + 0.5 + r(); } }
      pos.y = Math.min(pos.y, lid()); }
    pos.y = Math.max(pos.y, o.c.y - bob * 1.5 - Math.min(0.3, bob * 3 + 0.05)); // no deeper than its own depth band (a turn must not take a surface swimmer under)
    const y2 = Math.atan2(-h.z, h.x); let dy = y2 - yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); yaw = y2;
    roll += (Math.max(-0.5, Math.min(0.5, (dy / Math.max(dt, 1e-3)) * (o.roll ? 2.2 : 0.8))) - roll) * Math.min(1, dt * 2);
    obj.position.set(pos.x, Math.min(pos.y + Math.sin(t * 0.5 * (o.bobK ?? 2) + (o.bobP ?? 0)) * bob * 0.3, ceil()), pos.z);
    obj.rotation.set(roll, yaw, Math.asin(h.y) * 0.6, 'YXZ');
    if (obj.tick) obj.tick(dt);
  };
  return tick;
}
// wander between spots, turning smoothly (reef fish, garibaldi, puffers): mostly round its home patch (the box), now and then
// off on a longer trip and back, at a pace that changes; swimmers stop to hover now and then
export function wander(obj, o) {
  const P = CUR, r = rng(o.seed || Math.floor(Math.random() * 1e6)); const box = o.box; const pick = () => V(box[0] + r() * (box[1] - box[0]), box[2] + r() * (box[3] - box[2]), box[4] + r() * (box[5] - box[4]));
  const swims = (o.above ?? 0.3) > 0.06 && box[3] - box[2] > 0.05; let tgt = pick(); const h = V(1, 0, 0); obj.position.copy(pick()); obj.userData.wander = o; let sp = o.speed ?? 0.3, rest = 0; // (the test reads o)
  let tl = 0; const next = () => { tgt = pick(); sp = (o.speed ?? 0.3) * (0.6 + r() * 0.8); tl = 15 + r() * 10; // a spot it cannot reach (round a rock, or circling it) is given up after a while
    if (inSite(P, obj) && (P.roam ?? 1) > 1 && r() < (swims ? 0.3 : 0.15)) { // a trip: up to three times its patch away
      const hx = (box[1] - box[0]) / 2, hz = (box[5] - box[4]) / 2, m = swims ? 3 : 1.6; tgt.x += (r() * 2 - 1) * hx * m; tgt.z += (r() * 2 - 1) * hz * m;
      const lim = Math.max(4, P.bounds.r - 4), rr = Math.hypot(tgt.x, tgt.z); if (rr > lim) { tgt.x *= lim / rr; tgt.z *= lim / rr; } if (P.keepIn && !P.air) P.keepIn(tgt); }
    if (o.floor) tgt.y = Math.max(tgt.y, o.floor(tgt.x, tgt.z) + (o.above ?? 0.3) + 0.1); // never a spot under the sand (it would never be reached)
    if (swims && r() < 0.2) rest = 0.8 + r() * 2.2; };
  const tick = (dt) => {
    if (tl === 0) next(); tl -= dt; /* the first spot goes through next() too: above the floor, in the walls */ const d = tgt.clone().sub(obj.position); const L = d.length(); if (L < 0.4 || tl < 0) next();
    if (rest > 0) { rest -= dt; if (obj.tick) obj.tick(dt * 0.4); return; } // hovering: fins only
    d.normalize(); h.lerp(d, Math.min(1, dt * (o.turn ?? 0.8))).normalize();
    obj.position.addScaledVector(h, sp * dt);
    if (inSite(P, obj) && P.keepIn && !P.air) P.keepIn(obj.position);
    if (o.floor) { const f = o.floor(obj.position.x, obj.position.z) + (o.above ?? 0.3); if (obj.position.y < f) obj.position.y = f; }
    obj.rotation.set(0, Math.atan2(-h.z, h.x), Math.asin(Math.max(-0.5, Math.min(0.5, h.y))) * 0.8, 'YXZ');
    if (obj.tick) obj.tick(dt);
  };
  return tick;
}
// a school's slow drift round the site, on top of its own path: smooth, and never the same way twice
function roamPath(o) {
  const P = CUR; if (!P || o.stay || !o.path || o.mode === 'stream') return; const p0 = o.path;
  let ext = 0; for (let t = 0; t < 240; t += 6) { const q = p0(t); ext = Math.max(ext, Math.abs(q.x), Math.abs(q.z)); }
  if (ext < 1.2) return; // fish that keep to one coral head or anemone stay there
  const A = Math.min(7, ext * 1.4) * (P.roam ?? 1) / 1.6, r = rng(Math.round(o.centre.x * 13 + o.centre.z * 7 + 99)), ph = [0, 0, 0, 0, 0].map(() => r() * TAU); const sy = (o.shape || [2, 1, 2])[1];
  o.path = (t) => { const q = p0(t); q.x += A * (0.62 * Math.sin(t * 0.021 + ph[0]) + 0.38 * Math.sin(t * 0.037 + ph[1])); q.z += A * (0.62 * Math.sin(t * 0.017 + ph[2]) + 0.38 * Math.sin(t * 0.043 + ph[3])); q.y += A * 0.08 * Math.sin(t * 0.029 + ph[4]);
    const b = P.bounds, g = P.solid || P.floor, top = b && b.top < 0 ? b.top - sy * 0.5 : 1e9, q0 = p0(t); let x = 0, z = 0, f = -1e9;
    for (const k of [1, 0.7, 0.4, 0]) { // where the drift would take it into shallows, the site's edge or a wall, drift less
      x = o.centre.x + q0.x + (q.x - q0.x) * k; z = o.centre.z + q0.z + (q.z - q0.z) * k; const v = new THREE.Vector3(x, 0, z), rr = Math.hypot(x, z); if (P.keepIn && !P.air) P.keepIn(v);
      f = g ? g(x, z) + sy + 0.4 : -1e9; if ((k === 0) || (rr < b.r - 3 && v.x === x && v.z === z && f < top)) break; }
    q.x = x - o.centre.x; q.z = z - o.centre.z; if (o.centre.y + q.y < f) q.y = f - o.centre.y; if (f < top && o.centre.y + q.y > top) q.y = top - o.centre.y; return q; };
}

// a procedural creature on the water material
export function creature(geo, o) {
  const b = geo.boundingBox || (geo.computeBoundingBox(), geo.boundingBox); const s = b.getSize(V()), c = b.getCenter(V());
  const mat = uwMat({ map: o.map, motion: o.motion, axis: o.axis || [1, 0, 0], sideAx: o.sideAx || [0, 0, 1], centre: [c.x, c.y, c.z], half: o.half ?? Math.max(s.x, s.z) / 2,
    amp: o.amp ?? 0.1, k: o.k ?? 3, side: o.side ?? THREE.DoubleSide, caus: o.caus ?? 0.5, transparent: o.transparent, opacity: o.opacity, emissive: o.emissive, emissiveMap: o.emissiveMap, glow: o.glow, color: o.color, depthWrite: o.depthWrite });
  mat.userData.rate = o.rate ?? 1.5;
  const m = new THREE.Mesh(geo, mat); const g = new THREE.Group(); g.add(m); g.userData.mats = [mat]; g.userData.size = s;
  g.tick = (dt) => { mat.userData.u.uPh.value += dt * TAU * mat.userData.rate; };
  return g;
}

// gaussian bumps on the floor
const bumps = (list) => (x, z) => { let h = 0; for (const [bx, bz, r, hh] of list) { const d2 = ((x - bx) ** 2 + (z - bz) ** 2) / (r * r); if (d2 < 9) h += hh * Math.exp(-d2); } return h; };

export function base(id, water) {
  const group = new THREE.Group(); group.name = 'place-' + id;
  const P0 = { id, group, animals: [], ticks: [], schools: [], water, start: { p: V(0, -5, 8), yaw: 0, pitch: -0.15 }, bounds: { r: 45, top: -1.2, bottom: -40 }, finds: [], roam: 1.6 }; CUR = P0; PODS = {};
  P0.add = (o) => { group.add(o); return o; };
  P0.animal = (id, obj, r, yc = 0) => { P0.animals.push({ id, obj, r, yc }); return obj; };
  P0.update = (dt, cam) => { for (const t of P0.ticks) t(dt); for (const s of P0.schools) s.update(dt, cam); };
  return P0;
}
// a big school moved by the graphics chip (gschool.js): thousands of fish for the cost of one
export function gschool(P0, id, o) { roamPath(o); const s = new GSchool(o); if (!P0.air && o.floorOK !== true) s.clearFloor(P0.solid || P0.floor, 0.3, P0.bounds && P0.bounds.top < 0 ? P0.bounds.top : -0.3); P0.schools.push(s); P0.add(s.mesh); P0.animals.push({ id, school: s, r: Math.min(6, s.R) }); return s; }
export function school(P0, id, o) { roamPath(o); const s = new School(o); if (o.scan) upgradeSchool(s, o.scan, o.len || 0.2); // o.scan: draw the fish with a scanned model once it loads
  P0.schools.push(s); P0.add(s.mesh); const r = Math.max(...(o.shape || [3, 2, 3])) + 0.5; P0.animals.push({ id, school: s, r }); return s; }

// rocks scattered as instanced boulders (3 shapes); list [[x, y, z, scale, ry]]
const ROCK = { reef: 'reefrock', coral: 'coralline', grey: 'darkrock', deep: 'basalt' };
// rough and flattening of the rock shapes: lumps, ledges, flat slabs, tall heads
const SHAPES = [[0.33, 0.6], [0.45, 0.5], [0.25, 0.78], [0.42, 0.4], [0.3, 0.92], [0.5, 0.56]];
const rockMats = {};
function rockMat(kind) { const nm = ROCK[kind] || 'reefrock'; if (!rockMats[nm]) { rockMats[nm] = uwMat({ map: photo(nm), tri: 1.8, caus: 0.9, color: 0xffffff, vertexColors: true }); rockMats[nm].userData.keep = true; } return rockMats[nm]; }
// the top surface of each rock shape, as a height map over its own x/z (so corals sit exactly on the rock)
const TOPS = new Map();
function topMap(geo, key) {
  if (TOPS.has(key)) return TOPS.get(key); const N = 32, R = 1.6, H = new Float32Array(N * N).fill(-1e9); const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const gx = Math.round((p.getX(i) / R * 0.5 + 0.5) * (N - 1)), gz = Math.round((p.getZ(i) / R * 0.5 + 0.5) * (N - 1)); if (gx < 0 || gz < 0 || gx >= N || gz >= N) continue; const k = gz * N + gx; H[k] = Math.max(H[k], p.getY(i)); }
  for (let pass = 0; pass < 2; pass++) { const H2 = H.slice(); for (let z = 1; z < N - 1; z++) for (let x = 1; x < N - 1; x++) { const k = z * N + x; if (H[k] > -1e8) continue; let m = -1e9; for (const d of [-1, 1, -N, N]) m = Math.max(m, H[k + d]); H2[k] = m; } H.set(H2); }
  const f = (lx, lz) => { const gx = Math.round((lx / R * 0.5 + 0.5) * (N - 1)), gz = Math.round((lz / R * 0.5 + 0.5) * (N - 1)); if (gx < 0 || gz < 0 || gx >= N || gz >= N) return null; const h = H[gz * N + gx]; return h > -1e8 ? h : null; };
  TOPS.set(key, f); return f;
}
function rocks(P0, list, kind, seed = 1, detail = 3, tints) {
  const mat = rockMat(kind); const n = SHAPES.length;
  const geos = SHAPES.map(([ro, fl], i) => P.rockGeo(seed * 7 + i, detail, ro, fl));
  geos.forEach((g, k) => {
    const mine = list.filter((_, i) => i % n === k); if (!mine.length) return;
    const top = topMap(g, kind + seed + '-' + k + '-' + detail); for (const e of mine) e.top = top;
    // patches of 18 m, so only the rocks in view are drawn
    const cells = new Map(); for (const e of mine) { const c = Math.floor(e[0] / 18) + ',' + Math.floor(e[2] / 18); if (!cells.has(c)) cells.set(c, []); cells.get(c).push(e); }
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
    for (const part of cells.values()) {
      const im = new THREE.InstancedMesh(g, mat, part.length);
      part.forEach(([x, y, z, s, ry, sy], i) => { Q.setFromEuler(E.set(0, ry || 0, 0)); M.compose(V(x, y, z), Q, V(s, s * (sy ?? 1), s)); im.setMatrixAt(i, M); im.setColorAt(i, new THREE.Color(tints ? tints[(i * 7 + k) % tints.length] : 0xffffff)); });
      im.computeBoundingSphere(); P0.add(im);
    }
  });
}
// the height of the rock surface under (wx, wz) for one rock entry, or null if (wx, wz) is off the rock
function rockTop(e, wx, wz) { const [x, y, z, s, ry, sy] = e; const dx = (wx - x) / s, dz = (wz - z) / s, c = Math.cos(ry || 0), sn = Math.sin(ry || 0);
  const lx = dx * c - dz * sn, lz = dx * sn + dz * c; const h = e.top && e.top(lx, lz); return h == null ? null : y + h * s * (sy ?? 1); }
// shade baked into the floor round the foot of every rock (contact shadow), from a grid of the rocks
function rockAO(list, reach = 1.0) {
  const cell = 4, grid = new Map(); for (const r of list) { const k = Math.floor(r[0] / cell) + ',' + Math.floor(r[2] / cell); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(r); }
  return (x, z) => { let ao = 1; const cx = Math.floor(x / cell), cz = Math.floor(z / cell);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const g = grid.get((cx + i) + ',' + (cz + j)); if (!g) continue;
      for (const [rx, , rz, s] of g) { const d2 = ((x - rx) ** 2 + (z - rz) ** 2) / ((s * reach) ** 2); if (d2 < 2.2) ao *= 1 - 0.5 * Math.exp(-d2 * 1.6); } }
    return Math.max(0.35, ao); };
}
// small broken coral and stones scattered round the reef's foot
function rubble(P0, kind, pts, seed = 9) {
  const r = rng(seed); const mat = rockMat(kind); const geo = P.rockGeo(seed, 1, 0.45, 0.55);
  const im = new THREE.InstancedMesh(geo, mat, pts.length); const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  pts.forEach((p, i) => { Q.setFromEuler(E.set(r() * 3, r() * 3, r() * 3)); const s = 0.03 + r() * 0.1; M.compose(p, Q, V(s, s * (0.5 + r() * 0.5), s)); im.setMatrixAt(i, M); im.setColorAt(i, new THREE.Color().setScalar(0.7 + r() * 0.5)); });
  im.computeBoundingSphere(); P0.add(im);
}
// a soft dark patch on the floor under a swimming animal (15–30%, fading as it rises)
let BLOB = null;
export function blobShadow(P0, obj, size, floor) {
  BLOB ||= keep(P.canvasTex(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(1, '#000'); x.fillStyle = '#000'; x.fillRect(0, 0, 64, 64); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }, { data: true }));
  const m = uwMat({ color: 0x000000, transparent: true, depthWrite: false, caus: 0 }); m.alphaMap = BLOB; m.polygonOffset = true; m.polygonOffsetFactor = -2;
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); pl.rotation.x = -Math.PI / 2; pl.renderOrder = 2; P0.add(pl);
  const w = V(); P0.ticks.push(() => { obj.getWorldPosition(w); const f = floor(w.x, w.z); const h = Math.max(0, w.y - f); pl.position.set(w.x, f + 0.03, w.z); const k = Math.max(0, 1 - h / 5); m.opacity = 0.3 * k; pl.scale.setScalar(size * (1 + h * 0.25)); pl.visible = k > 0.02; });
}

// ============================================================================= CORAL REEF
export async function reef(ctx) {
  const P0 = base('reef', 'reef'); const r = rng(11); const Qm = ctx.q; // quality 0 low, 1 mid, 2 high
  P0.finds = ['turtle', 'clownfish', 'anemone', 'parrotfish', 'bumphead', 'shark', 'anthias', 'chromis', 'tang', 'fusilier', 'clam', 'braincoral', 'staghorn', 'tablecoral', 'seafan', 'octopus', 'puffer', 'sponge', 'starfish'];
  // the reef: you hang in a sandy channel between two reef walls (spur and groove), with a reef wall across the far end
  // and coral heads (bommies) on the sand; more reef further out
  const mounds = [];
  for (let z = -30; z <= 14; z += 2.4) {
    mounds.push([-6.2 + Math.sin(z * 0.21) * 1.6 + (r() - 0.5), z + (r() - 0.5), 3 + r() * 1.2, 1.1 + r() * 0.7]);
    mounds.push([6.4 + Math.cos(z * 0.17) * 1.6 + (r() - 0.5), z + (r() - 0.5), 3 + r() * 1.2, 1.0 + r() * 0.7]);
  }
  for (let x = -10; x <= 10; x += 2.6) mounds.push([x + (r() - 0.5), -19 + Math.sin(x * 0.4) * 1.5, 3.2 + r(), 1.2 + r() * 0.7]);
  for (let i = 0; i < 26; i++) { const a = r() * TAU, d = 16 + r() * 30; mounds.push([Math.cos(a) * d, Math.sin(a) * d - 6, 3 + r() * 3, 1.5 + r() * 2]); }
  const bommies = [[-1.8, -3], [2.2, -8], [-0.5, -13], [1.5, 2.5]];
  for (const [x, z] of bommies) mounds.push([x, z, 1.1 + r() * 0.4, 0.9 + r() * 0.4]);
  const bump = bumps(mounds);
  const floor = P0.floor = (x, z) => -8 + fbm(x * 0.035, 0.3, z * 0.035, 3) * 0.9 + bump(x, z);
  // the reef rock: rocks of many shapes and sizes (0.4–2.5 m) packed over the mounds, more of them near you
  const S0 = V(0, -5.2, 6), rl = [];
  // near you the reef is mostly coral on low rock; further away bigger rocks give the reef its outline
  for (const [x, z, rad, h] of mounds) { const dist = Math.hypot(x - S0.x, z - S0.z), near = dist < 14; const n = Math.round(rad * (near ? 1.3 : dist < 24 ? 2 : 1.1));
    for (let k = 0; k < n; k++) { const a = r() * TAU, d = Math.sqrt(r()) * rad * 0.85, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; const s = (near ? 0.3 + Math.pow(r(), 2) * 0.8 : 0.35 + Math.pow(r(), 2) * 1.9) * Math.min(1.3, rad / 2.6); rl.push([px, floor(px, pz) - s * 0.3, pz, s, r() * TAU, 0.5 + r() * 0.6]); } }
  const AO = rockAO(rl);
  P0.add(P.seabed({ size: 220, seg: [90, 130, 170][Qm], height: floor, map: sandTex(), repeat: 34, tint: 0xf2ead8,
    blend: (x, z) => Math.min(1, Math.max(0, (bump(x, z) - 0.35) * 1.4)), map2: photo('reefrock'), normal2: photo('reefrock', true), map2Rep: 3.2, tri: 2.2, ao: (x, z) => AO(x, z) }).mesh);
  { const T = [0xffffff, 0xe8d8e0, 0xd8e0c0, 0xf0dcc8, 0xd8d0c8, 0xf8f0e0]; const nearR = rl.filter((e) => Math.hypot(e[0] - S0.x, e[2] - S0.z) < 16), farR = rl.filter((e) => Math.hypot(e[0] - S0.x, e[2] - S0.z) >= 16);
    rocks(P0, nearR, 'reef', 3, Qm > 1 ? 3 : 2, T); rocks(P0, farR, 'reef', 3, Qm > 1 ? 2 : 1, T); }
  { const pts = []; for (let i = 0; i < [150, 300, 450][Qm]; i++) { const x = S0.x + (r() - 0.5) * 30, z = S0.z - 8 + (r() - 0.5) * 34; const b = bump(x, z); if (b > 0.1 && b < 1.2) pts.push(V(x, floor(x, z) - 0.01, z)); } rubble(P0, 'reef', pts); }
  // the top of whatever is at (x, z): the reef floor or the highest rock there
  const surfaceAt = P0.solid = (x, z) => { let y = floor(x, z); for (const o of rl) { if (Math.abs(o[0] - x) > o[3] * 1.6 || Math.abs(o[2] - z) > o[3] * 1.6) continue; const t = rockTop(o, x, z); if (t != null && t > y) y = t; } return y; };
  // places for corals: on rock tops and on the reef slopes, nearest first (the reef round you is the richest)
  const spots = [];
  for (const e of rl) { const [x, , z, s] = e; const k = 1 + (r() < 0.6 ? 1 : 0); for (let j = 0; j < k; j++) { const a = r() * TAU, d = r() * s * 0.5, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d;
    let top = rockTop(e, px, pz); if (top == null) continue; for (const o of rl) { if (o === e || Math.abs(o[0] - px) > o[3] * 1.6 || Math.abs(o[2] - pz) > o[3] * 1.6) continue; const t2 = rockTop(o, px, pz); if (t2 != null && t2 > top) top = t2; }
    spots.push(V(px, top - 0.04, pz)); } }
  for (let i = 0; i < 700; i++) { const m = mounds[Math.floor(r() * mounds.length)]; const a = r() * TAU, d = Math.sqrt(r()) * m[2]; const x = m[0] + Math.cos(a) * d, z = m[1] + Math.sin(a) * d; if (bump(x, z) <= 0.5) continue; let y = floor(x, z); for (const o of rl) { if (Math.abs(o[0] - x) > o[3] * 1.6 || Math.abs(o[2] - z) > o[3] * 1.6) continue; const t2 = rockTop(o, x, z); if (t2 != null && t2 > y) y = t2; } spots.push(V(x, y - 0.05, z)); }
  const F0 = V(0, -6, -1); // the coral garden is richest where you look first, ahead of you
  const keyD = new Map(spots.map((p) => [p, Math.min(Math.hypot(p.x - F0.x, (p.z - F0.z) * 0.6), Math.hypot(p.x - S0.x, p.z - S0.z) + 3) + r() * 3]));
  spots.sort((p, q) => keyD.get(p) - keyD.get(q));
  let si = 0; const take = () => spots[(si++) % spots.length];
  const C = (h) => new THREE.Color(h);
  // scanned corals (brain, pencil, branching), many copies each
  const nBrain = [6, 10, 30][Qm], nFinger = [6, 10, 30][Qm], nPink = [6, 10, 30][Qm];
  const brainTints = [0xd0a878, 0xc4a472, 0xd8b890, 0xb89c6c, 0xc89a80] /* tan, honey and brown, like living brain corals */, fingerTints = [0xe8d090, 0xd8b868, 0xc8b8a0, 0xb8c088], pinkTints = [0xd89078, 0xb88aa0, 0xe0a070, 0xc87860, 0xd8c0a8];
  const add = async (name, n, tints, sMin, sMax, o = {}) => { const g = await scanInstances(name, n, () => ({ p: take(), s: sMin + r() * (sMax - sMin), ry: r() * TAU, tint: C(tints[Math.floor(r() * tints.length)]).multiplyScalar(1.3) }), o); P0.add(g); return g; };
  // the scanned corals take the places nearest to you first (they are the most real)
  const brainP = add('braincoral_lo', nBrain, brainTints, 0.7, 1.6), fingerP = add('fingercoral_lo', nFinger, fingerTints, 0.9, 1.8), pinkP = add('pinkcoral_lo', nPink, pinkTints, 0.9, 1.9, { motion: 'sway', amp: 0.02 });
  await Promise.all([brainP, fingerP, pinkP]);
  // big heads of boulder star coral (an underwater scan of a living colony) and rocks crusted with small anemones (a scan)
  // and underwater scans of living reef pieces: a brain coral on its rock, lettuce coral, lobed star coral
  { const jobs = [['bouldercoral', [1, 2, 3][Qm]], ['braincoral2', [1, 1, 2][Qm]], ['lettucecoral', [1, 1, 2][Qm]], ['starcoral', [0, 1, 2][Qm]]].filter(([, n]) => n)
      .map(([nm, n]) => { const at = Array.from({ length: n }, () => ({ p: take(), s: 0.7 + r() * 0.5, ry: r() * TAU })); return scanInstances(nm, n, (i) => at[i]); }); // places taken in a fixed order, loaded together
    for (const g of await Promise.all(jobs)) P0.add(g); }
  for (let i = 0; i < [1, 2, 2][Qm]; i++) { const ap = scan('anemone_pink', { k: 0.85 + r() * 0.3 }); ap.position.copy(take()); ap.rotation.y = r() * TAU; P0.add(ap); }
  // staghorn thickets
  const stagTex = tex('stag', () => P.coralTex('#a8865a', '#efe2c4')); const stagMat = uwMat({ map: stagTex, caus: 0.9 });
  const stagGeos = [1, 2, 3].map((s) => P.staghornGeo(s, 0.9));
  const nStag = [8, 12, 28][Qm]; const stagPos = []; const M = new THREE.Matrix4(), Qq = new THREE.Quaternion(), E = new THREE.Euler();
  stagGeos.forEach((g, k) => { const n = Math.ceil(nStag / 3); const im = new THREE.InstancedMesh(g, stagMat, n);
    for (let i = 0; i < n; i++) { const p = take(); stagPos.push(p); Qq.setFromEuler(E.set(0, r() * TAU, 0)); const s = 0.8 + r() * 0.9; M.compose(p, Qq, V(s, s, s)); im.setMatrixAt(i, M); im.setColorAt(i, C([0xffffff, 0xd8c8b8, 0xd8e0c0, 0xf0e0c8, 0xc8c0d0][Math.floor(r() * 5)])); }
    im.computeBoundingSphere(); P0.add(im); });
  for (const p of stagPos) { const o = new THREE.Object3D(); o.position.copy(p).add(V(0, 0.3, 0)); P0.add(o); P0.animal('staghorn', o, 0.6); }
  // table corals
  const tabMat = uwMat({ map: tex('table', () => P.tableTex()), caus: 1, side: THREE.DoubleSide }); const tabGeo = P.tableCoralGeo(1, 3);
  /* one table coral only: made in code it cannot match the scanned corals' realism */ const nTab = 1; const tabIm = new THREE.InstancedMesh(tabGeo, tabMat, nTab); const tabPos = [];
  for (let i = 0; i < nTab; i++) { const p = take(); tabPos.push(p); Qq.setFromEuler(E.set(0, r() * TAU, 0)); const s = 0.45 + r() * 0.45; M.compose(p, Qq, V(s, s, s)); tabIm.setMatrixAt(i, M); tabIm.setColorAt(i, C([0xe8d8c0, 0xd8c8b0, 0xf0d8c8][i % 3])); }
  tabIm.computeBoundingSphere(); P0.add(tabIm);
  const tabRef = new THREE.Object3D(); tabRef.position.copy(tabPos[0]).add(V(0, 0.5, 0)); P0.add(tabRef); P0.animal('tablecoral', tabRef, 0.9);
  // sea fans across the current (lacy, see-through)
  const fanG = new THREE.PlaneGeometry(1, 1, 4, 4); fanG.translate(0, 0.5, 0);
  const fanMat = uwMat({ map: tex('fan', () => P.seaFanTex('#e8e8e8')), side: THREE.DoubleSide, alphaTest: 0.35, transparent: false, motion: 'sway', centre: [0, 0, 0], half: 1, amp: 0.05, caus: 0.4 });
  const nFan = [8, 12, 16][Qm]; const fanIm = new THREE.InstancedMesh(fanG, fanMat, nFan); const fanPos = [];
  for (let i = 0; i < nFan; i++) { const p = take(); fanPos.push(p); Qq.setFromEuler(E.set(0, (r() - 0.5) * 0.5, 0)); const s = 0.9 + r() * 0.8; M.compose(p, Qq, V(s * 1.2, s, s)); fanIm.setMatrixAt(i, M); fanIm.setColorAt(i, C([0x9a3a4a, 0xc8642a, 0x7a3a6a, 0xc8a040, 0xb85a3a][i % 5])); }
  fanIm.computeBoundingSphere(); P0.add(fanIm);
  for (const p of fanPos) { const o = new THREE.Object3D(); o.position.copy(p).add(V(0, 0.6, 0)); P0.add(o); P0.animal('seafan', o, 0.65); }
  // giant clams set into the reef, mantles open to the sun
  for (let i = 0; i < [2, 3, 4][Qm]; i++) { const hue = [0.58, 0.45, 0.75, 0.52][i]; const cl = creature(P.clamGeo(0.3 + r() * 0.15, i), { map: tex('clam' + i, () => P.clamTex(hue)), side: THREE.DoubleSide, caus: 1 });
    const p = take(); cl.position.copy(p).add(V(0, -0.06, 0)); cl.rotation.y = r() * TAU; P0.add(cl); P0.animal('clam', cl, 0.25, 0.12); }
  // long-spined sea urchins in the cracks
  const urch = new THREE.InstancedMesh(P.urchinGeo(0.05, 4), uwMat({ color: 0x1a1418, caus: 0.3 }), 24);
  for (let i = 0; i < 24; i++) { const p = take(); Qq.identity(); M.compose(p, Qq, V(1, 1, 1)); urch.setMatrixAt(i, M); } urch.computeBoundingSphere(); P0.add(urch);
  // sponges, starfish, octopus (scans)
  for (let i = 0; i < (Qm ? 2 : 1); i++) { const sp = scan('sponge', { k: 1 + r() * 0.8 }); sp.position.copy(take()); sp.rotation.y = r() * TAU; P0.add(sp); P0.animal('sponge', sp, 0.35, 0.2); }
  for (let i = 0; i < (Qm ? 2 : 1); i++) { const x = (r() - 0.5) * 3, z = 1 + r() * 4; const st = scan('starfish'); st.position.set(x, surfaceAt(x, z) - 0.01, z); st.rotation.y = r() * TAU; P0.add(st); P0.animal('starfish', st, 0.18, 0.02); }
  const octoAt = V(-2.6, 0, 1.0); octoAt.y = surfaceAt(octoAt.x, octoAt.z); const oc = scan('octopus', { motion: 'swim', amp: 0.04, k2: 6, rate: 0.35, face: [0.3, 1] }); oc.position.copy(octoAt); P0.add(oc); P0.animal('octopus', oc, 0.35, 0.1); P0.ticks.push((dt) => oc.tick(dt));
  // the anemone with its clownfish, on the nearest bommie
  const anemAt = V(-1.4, 0, -2.4); anemAt.y = surfaceAt(-1.4, -2.4) + 0.03;
  const anem = creature(P.anemoneGeo(0.42, [90, 180, 280][Qm]), { map: tex('anem', () => P.anemoneTex()), motion: 'sway', axis: [0, 1, 0], half: 0.5, amp: 0.12, rate: 0.5, side: THREE.FrontSide });
  anem.children[0].material.userData.u.uCtr.value.set(0, 0.1, 0); anem.position.copy(anemAt); P0.add(anem); P0.animal('anemone', anem, 0.45, 0.25);
  const clownGeo = P.fishGeo('clown', 0.09); const clownTex = tex('clown', () => P.fishTex('clown'));
  school(P0, 'clownfish', { geo: clownGeo, map: clownTex, scan: 'clownfish', n: 3, centre: anemAt.clone().add(V(0, 0.45, 0)), path: (t) => V(Math.sin(t * 0.4) * 0.12, Math.sin(t * 0.7) * 0.06, Math.cos(t * 0.33) * 0.12), shape: [0.25, 0.1, 0.25], speed: 0.1, avoid: 0.5, len: 0.09, amp: 0.25, pull: 3 });
  // reef fish
  const anthTex = tex('anth', () => P.fishTex('anthias'));
  const reefCheap = (k, L) => P.fishGeo(k, L, Qm < 2 ? { N: 4, along: 5, cheap: true } : { N: 5, along: 7, cheap: true }), current = V(-1, 0, 0.35), anthGeo = reefCheap('deep', 0.12), damGeo0 = reefCheap('deep', 0.08);
  for (const [x, z] of [[2.2, -8], [-0.5, -13], [-4.2, -1], [4.4, -4]]) { const y = floor(x, z) + 1.3; gschool(P0, 'anthias', { mode: 'cloud', geo: anthGeo, map: anthTex, n: [60, 150, 260][Qm], centre: V(x, y, z), path: (t) => V(Math.sin(t * 0.05) * 0.4, Math.sin(t * 0.09) * 0.15, Math.cos(t * 0.04) * 0.4), shape: [2.3, 1.0, 2.3], wander: 0.35, turn: 0.55, dir: current, avoid: 1.4, len: 0.11, amp: 0.2, size: [0.7, 1.2], flash: 0.2, seed: (x * 10 | 0) + 300, tint: (i, rr) => rr() < 0.18 ? new THREE.Color().setHSL(0.8 + rr() * 0.05, 0.55, 0.62) : new THREE.Color().setHSL(0.04 + rr() * 0.04, 0.9, 0.7 + rr() * 0.12) }); } // a few purple males among the orange females
  // blue-green chromis hovering over the branching corals (they dive into the branches when you come close)
  const damTex = tex('dam', () => P.fishTex('damsel'));
  for (const [x, z] of [[-1.2, 1.5], [1.6, -3.5], [-2.5, -6.5]].slice(0, Qm ? 3 : 2)) { const y = floor(x, z) + 0.75; gschool(P0, 'chromis', { mode: 'cloud', geo: damGeo0, map: damTex, n: [40, 90, 180][Qm], centre: V(x, y, z), shape: [1.0, 0.45, 1.0], wander: 0.18, turn: 0.8, dir: current, avoid: 1.2, len: 0.08, amp: 0.22, flash: 0.3, seed: ((x * 31) | 0) + 400 }); }
  const tangTex = tex('tang', () => P.fishTex('tang'));
  school(P0, 'tang', { geo: P.fishGeo('tang', 0.26), map: tangTex, n: [10, 14, 18][Qm], centre: V(0, -6.3, -5), path: (t) => V(Math.cos(t * 0.11) * 3, Math.sin(t * 0.21) * 0.5, Math.sin(t * 0.11) * 7), shape: [2.2, 0.7, 1.6], speed: 0.9, avoid: 2.2, len: 0.26, size: [0.8, 1.1] });
  const fusTex = tex('fus', () => P.fishTex('fusilier'));
  gschool(P0, 'fusilier', { mode: 'stream', geo: reefCheap('slim', 0.26), map: fusTex, A: 16, B: 24, rise: 0.8, speed: 1.4, band: 22, W: 2.6, Hs: 0.9, n: [150, 480, 900][Qm], centre: V(0, -3.4, -8), avoid: 2.6, len: 0.26, size: [0.8, 1.2], flash: 0.5, seed: 410 });
  // more reef fish, each where it lives on a real reef: sergeants by the rocks, bannerfish schooling up in the blue, goatfish over the
  // sand, sweetlips resting under a ledge facing the current, a grazing school of convict surgeonfish, and a big humphead wrasse
  { const R2 = (k, L) => P.fishGeo(k, L, Qm < 2 ? { N: 4, along: 5, cheap: true } : { N: 6, along: 8 });
    const sgGeo = R2('deep', 0.15), sgTex = tex('sgt', () => P.fishTex('sergeant'));
    for (const [x, z] of [[-2.5, -4], [3, -10]]) gschool(P0, 'sergeant', { mode: 'cloud', geo: sgGeo, map: sgTex, n: [10, 20, 35][Qm], centre: V(x, floor(x, z) + 0.8, z), shape: [1.4, 0.5, 1.4], wander: 0.3, turn: 1.0, dir: current, avoid: 1.2, len: 0.15, amp: 0.2, flash: 0.2, seed: (x * 17 | 0) + 800 });
    gschool(P0, 'bannerfish', { mode: 'cloud', geo: P.bannerGeo(0.18, Qm < 2 ? { N: 4, along: 5, cheap: true } : { N: 6, along: 8 }), map: tex('bann', () => P.fishTex('bannerfish')), n: [12, 26, 45][Qm], centre: V(0.5, floor(0.5, -9) + 3.6, -9), path: (t) => V(Math.sin(t * 0.04) * 1.2, Math.sin(t * 0.11) * 0.3, Math.cos(t * 0.03) * 0.8), shape: [2.6, 1.0, 2.2], wander: 0.4, turn: 0.5, dir: current, avoid: 1.6, len: 0.18, amp: 0.18, flash: 0.15, seed: 810 });
    gschool(P0, 'goatfish', { mode: 'cloud', geo: R2('slim', 0.3), map: tex('goat', () => P.fishTex('goatfish')), n: [8, 16, 30][Qm], centre: V(1, floor(1, -2) + 0.45, -2), path: (t) => V(Math.sin(t * 0.05) * 1.5, 0, Math.cos(t * 0.04) * 1), shape: [1.6, 0.25, 1.0], wander: 0.3, turn: 0.4, dir: current, avoid: 1.4, len: 0.3, size: [0.8, 1.15], flash: 0.3, seed: 820 });
    gschool(P0, 'sweetlips', { mode: 'cloud', geo: P.fishGeo('deep', 0.6, { N: 6, along: 8 }), map: tex('swl', () => P.fishTex('sweetlips')), n: [4, 6, 9][Qm], centre: V(-4.6, floor(-4.6, -7) + 0.55, -7), shape: [1.2, 0.25, 0.7], wander: 0.12, turn: 0.15, dir: current, avoid: 1.6, len: 0.6, amp: 0.08, size: [0.85, 1.15], flash: 0, seed: 830 });
    gschool(P0, 'convict', { mode: 'stream', geo: R2('tang', 0.22), map: tex('conv', () => P.fishTex('convict')), A: 7, B: 5, rise: 0.3, speed: 0.6, band: 6, W: 1.2, Hs: 0.35, n: [30, 70, 140][Qm], centre: V(0.5, floor(0.5, -6) + 0.9, -6), avoid: 1.6, len: 0.22, flash: 0.25, seed: 840 });
    const sto = creature(P.fishGeo('round', 0.4, { N: 10, along: 10 }), { map: tex('stone', () => P.fishTex('stonefish')), motion: 'swim', amp: 0.01, k: 1, rate: 0.2 }); // a stonefish, still as a rock beside the coral
    { const sx = anemAt.x + 0.9, sz = anemAt.z + 0.8; sto.position.set(sx, surfaceAt(sx, sz) + 0.06, sz); } sto.rotation.y = 0.7; sto.scale.set(1, 0.75, 1.25); P0.add(sto); P0.ticks.push((dt) => sto.tick(dt)); P0.animal('stonefish', sto, 0.25, 0.05); // on the rubble just beside the clownfish anemone
    const nap = creature(P.fishGeo('round', 1.6, { N: 12, along: 16 }), { map: tex('nap', () => P.fishTex('napoleon')), motion: 'swim', amp: 0.07, k: 2.6, rate: 0.6 }); P0.add(nap);
    P0.ticks.push(wander(nap, { box: [-6, 6, -6.6, -5.2, -14, 2], speed: 0.35, floor: surfaceAt, above: 1.0, seed: 852 })); P0.animal('napoleon', nap, 0.9, 0.2); }
  // a herd of bumphead parrotfish grazing along the reef: the biggest parrotfish, over a metre long, crunching coral
  school(P0, 'bumphead', { geo: P.fishGeo('round', 1.0, { N: 12, along: 16 }), map: tex('bump', () => P.fishTex('bumphead')), n: [4, 7, 11][Qm], centre: V(-5, -6.1, -9), path: (t) => V(Math.sin(t * 0.03) * 5, Math.sin(t * 0.11) * 0.2, Math.cos(t * 0.025) * 4), shape: [2.6, 0.5, 1.6], speed: 0.35, avoid: 2.5, len: 1.0, amp: 0.1, size: [0.8, 1.15] });
  // the big animals: a green turtle, two blacktip sharks, parrotfish, a puffer
  const tur = scan('seaturtle', { play: true }); tur.userData.speed = 0.7; P0.add(tur); P0.ticks.push(cruise(tur, { c: V(0, -5.4, -5), rx: 3.2, rz: 8.5, speed: 0.4, bob: 0.5, a0: 0.3 })); P0.animal('turtle', tur, 0.7, 0); blobShadow(P0, tur, 1.4, floor);
  for (let i = 0; i < 2; i++) { const sh = scan('shark', { play: true }); sh.userData.speed = 0.9; P0.add(sh); P0.ticks.push(cruise(sh, { c: V(0, -6 + i * 1.2, -14), rx: 5 + i * 3, rz: 16 + i * 4, speed: 0.9, a0: i * 2.5, dir: i ? -1 : 1, bob: 0.4, roll: 0.15 })); P0.animal('shark', sh, 1.0, 0); blobShadow(P0, sh, 1.8, floor); }
  for (let i = 0; i < (Qm ? 3 : 2); i++) { const pf = scan('parrotfish', { motion: 'swim', amp: 0.09, rate: 1.6 }); P0.add(pf); P0.ticks.push(wander(pf, { box: [-3, 3, -7.4, -5.2, -14, 3], speed: 0.45, floor: surfaceAt, above: 0.6, seed: 31 + i })); P0.animal('parrotfish', pf, 0.35, 0.1); }
  const pu = scan('puffer', { motion: 'swim', amp: 0.05, rate: 3 }); P0.add(pu); P0.ticks.push(wander(pu, { box: [-2, 2, -7.3, -6.2, -4, 4], speed: 0.18, floor: surfaceAt, above: 0.5, seed: 77 })); P0.animal('puffer', pu, 0.2, 0.06);
  // brain coral: the nearest one is pickable
  for (const it of (await brainP).userData.items) { const o = new THREE.Object3D(); o.position.copy(it.p).add(V(0, 0.3 * it.s, 0)); P0.add(o); P0.animal('braincoral', o, 0.5 * it.s); }
  await Promise.all([fingerP, pinkP]);
  P0.start = { p: S0.clone(), yaw: 0, pitch: -0.22 };
  P0.bounds = { r: 50, top: -1.0, bottom: -20 };
  return P0;
}

// ============================================================================= KELP FOREST
export async function kelp(ctx) {
  const P0 = base('kelp', 'kelp'); const r = rng(23); const Qm = ctx.q;
  P0.finds = ['kelp', 'garibaldi', 'urchin', 'sardine', 'halibut', 'turban', 'starfish', 'octopus', 'crab'];
  const boulders = []; for (let i = 0; i < 40; i++) boulders.push([(r() - 0.5) * 90, (r() - 0.5) * 90, 2 + r() * 4, 0.6 + r() * 1.4]);
  const bump = bumps(boulders);
  const floor = P0.floor = (x, z) => -13 + fbm(x * 0.05, 1.1, z * 0.05, 3) * 1.8 + bump(x, z) * 0.6;
  const rl = []; for (const [x, z, rad, h] of boulders) { const n = 2 + Math.round(rad); for (let k = 0; k < n; k++) { const a = r() * TAU, d = r() * rad * 0.7, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, s = 0.5 + Math.pow(r(), 1.5) * 2; rl.push([px, floor(px, pz) - s * 0.3, pz, s, r() * TAU, 0.6 + r() * 0.4]); } }
  const AO = rockAO(rl);
  P0.add(P.seabed({ size: 200, seg: [80, 110, 140][Qm], height: floor, map: sandTex(), repeat: 30, tint: 0xa8a090, ripple: 0.6, ao: (x, z) => AO(x, z),
    blend: (x, z) => Math.min(1, Math.max(0, bump(x, z) * 0.6 - 0.2 + fbm(x * 0.2, 4, z * 0.2, 2))), map2: photo('rubble'), normal2: photo('rubble', true), map2Rep: 2.6, tri: 2.4 }).mesh);
  rocks(P0, rl, 'grey', 5, Qm > 0 ? 3 : 2, [0xffffff, 0xd8e0c8, 0xe8d8c8]);
  // the forest: tall kelp from holdfasts on the rocks up to the surface
  const kelpMat = uwMat({ map: tex('kelp', () => P.kelpTex()), emissiveMap: tex('kelp', () => P.kelpTex()), side: THREE.DoubleSide, motion: 'sway', centre: [0, 0, 0], half: 14, amp: 0.045, caus: 0.3, emissive: 0x6a5222 }); // sunlight comes through the thin blades: golden, not black
  const kGeos = [1, 2, 3].map((s) => P.kelpGeo(13.5 + s * 0.4, s));
  const nK = [40, 60, 120][Qm]; const kelpPos = [];
  kGeos.forEach((g, k) => { const n = Math.ceil(nK / 3); const im = new THREE.InstancedMesh(g, kelpMat, n); const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
    for (let i = 0; i < n; i++) { let x, z; do { x = (r() - 0.5) * 52; z = (r() - 0.5) * 52 - 4; } while (Math.hypot(x, z - 6) < 3.5); const y = floor(x, z); kelpPos.push(V(x, y, z));
      const s = (Math.abs(y) - 0.3) / (13.5 + (k + 1) * 0.4); Q.setFromEuler(E.set(0, r() * TAU, 0)); M.compose(V(x, y, z), Q, V(1, s, 1)); im.setMatrixAt(i, M); im.setColorAt(i, new THREE.Color().setHSL(0.11 + r() * 0.03, 0.55, 0.5 + r() * 0.15)); }
    im.computeBoundingSphere(); P0.add(im); });
  P0.kelpPos = kelpPos;
  // urchins on the rocks
  const urch = new THREE.InstancedMesh(P.urchinGeo(0.045, 7), uwMat({ color: 0x5a2a6a, caus: 0.5 }), [20, 35, 50][Qm]); const M = new THREE.Matrix4(), Qq = new THREE.Quaternion();
  const used = new Set(); for (let i = 0; i < urch.count; i++) { const bi = Math.floor(r() * rl.length), b = rl[bi]; used.add(bi); const a = r() * TAU, d = r() * b[3] * 0.4; const x = b[0] + Math.cos(a) * d, z = b[2] + Math.sin(a) * d; M.compose(V(x, b[1] + b[3] * 0.62 * (b[5] ?? 1), z), Qq, V(1, 1, 1)); urch.setMatrixAt(i, M); }
  urch.computeBoundingSphere(); P0.add(urch);
  for (const bi of used) { const b = rl[bi], uRef = new THREE.Object3D(); uRef.position.set(b[0], b[1] + b[3] * 0.62 * (b[5] ?? 1), b[2]); P0.add(uRef); P0.animal('urchin', uRef, Math.max(0.4, b[3] * 0.45)); }
  // animals
  const garTex = tex('gar', () => P.fishTex('garibaldi')); const garGeo = P.fishGeo('deep', 0.3);
  for (let i = 0; i < 4; i++) { const g = creature(garGeo, { map: garTex, motion: 'swim', amp: 0.14, rate: 1.8 }); P0.add(g); P0.ticks.push(wander(g, { box: [-12, 12, -12, -8, -12, 6], speed: 0.4, floor, above: 0.8, seed: 50 + i })); P0.animal('garibaldi', g, 0.25); }
  gschool(P0, 'sardine', { mode: 'stream', geo: P.fishGeo('slim', 0.18, Qm < 2 ? { N: 4, along: 4, cheap: true } : { N: 4, along: 6, cheap: true }), map: tex('sard', () => P.fishTex('sardine')), A: 18, B: 12, rise: 1.5, speed: 1.6, band: 24, W: 2.4, Hs: 1.2, n: [250, 700, 1600][Qm], centre: V(0, -6, -6), avoid: 2.6, len: 0.18, size: [0.8, 1.2], seed: 501 }); // a river of sardines winding through the kelp
  const hal = scan('halibut', { face: [0.4, 1] }); hal.position.set(2.5, floor(2.5, 3) - 0.02, 3); P0.add(hal); P0.animal('halibut', hal, 0.35, 0.03);
  for (let i = 0; i < 3; i++) { const b = rl[3 + i * 5]; const t = scan('turban'); t.position.set(b[0] + 0.2, b[1] + b[3] * 0.6 * (b[5] ?? 1), b[2]); t.rotation.y = r() * TAU; P0.add(t); P0.animal('turban', t, 0.1, 0.05); }
  const st = scan('starfish', { k: 1.2 }); { const b = rl[7]; st.position.set(b[0], b[1] + b[3] * 0.6 * (b[5] ?? 1), b[2]); } P0.add(st); P0.animal('starfish', st, 0.2, 0.02);
  const oc = scan('octopus', { motion: 'swim', amp: 0.05, k2: 6, rate: 0.3 }); oc.position.set(-3, floor(-3, 1), 1); P0.add(oc); P0.ticks.push((dt) => oc.tick(dt)); P0.animal('octopus', oc, 0.35, 0.1);
  const cr = scan('crab', { face: [1, 0.4] }); cr.position.set(1.2, floor(1.2, 5.2), 5.2); P0.add(cr); P0.animal('crab', cr, 0.2, 0.05);
  P0.start = { p: V(0, -8, 9), yaw: 0, pitch: -0.05 }; P0.bounds = { r: 40, top: -1, bottom: -12.5 };
  return P0;
}

// ============================================================================= SEAGRASS MEADOW
export async function grass(ctx) {
  const P0 = base('grass', 'grass'); const r = rng(37); const Qm = ctx.q;
  P0.finds = ['dugong', 'seagrass', 'turtle', 'crab', 'puffer', 'starfish', 'sardine'];
  const floor = P0.floor = (x, z) => -5.2 + fbm(x * 0.03, 2.2, z * 0.03, 3) * 0.8;
  P0.add(P.seabed({ size: 200, seg: [70, 100, 130][Qm], height: floor, map: sandTex(), repeat: 32, tint: 0xe8dcc0 }).mesh);
  // the meadow: thousands of clumps, thick in patches, thin over sandy gaps
  const gMat = uwMat({ map: tex('grass', () => P.grassTex()), side: THREE.DoubleSide, motion: 'sway', centre: [0, 0, 0], half: 0.5, amp: 0.22, caus: 0.6 });
  const nG = [1400, 2000, 5000][Qm]; const geos = [1, 2, 3].map((s) => P.grassClumpGeo(s, Qm < 2 ? 7 : 10, 0.4 + s * 0.05));
  geos.forEach((g) => { const n = Math.ceil(nG / 3); const im = new THREE.InstancedMesh(g, gMat, n); const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(); let i = 0;
    while (i < n) { const x = (r() - 0.5) * 34, z = (r() - 0.5) * 34 - 3; const dens = fbm(x * 0.08, 5, z * 0.08, 2) + 0.35; if (dens < 0 || r() > dens * 2.0) continue;
      Q.setFromEuler(E.set(0, r() * TAU, 0)); const s = 0.8 + r() * 0.8; M.compose(V(x, floor(x, z) - 0.02, z), Q, V(s * 1.6, s, s * 1.6)); im.setMatrixAt(i, M); im.setColorAt(i, new THREE.Color().setHSL(0.2 + r() * 0.06, 0.5, 0.55 + r() * 0.2)); i++; }
    im.computeBoundingSphere(); P0.add(im); });
  P0.floorItem = 'seagrass';
  // a dugong grazing slowly along the meadow, tail beating up and down; a green turtle
  const dg = creature(P.dugongGeo(2.8), { map: tex('dug', () => P.dugongTex()), motion: 'swim', sideAx: [0, 1, 0], amp: 0.08, k: 2.2, rate: 0.45, side: THREE.DoubleSide });
  P0.add(dg); P0.ticks.push(cruise(dg, { c: V(0, -4.3, -6), rx: 9, rz: 5, speed: 0.4, bob: 0.25, bobK: 3 })); P0.animal('dugong', dg, 1.4);
  const tur = scan('seaturtle', { play: true }); tur.userData.speed = 0.6; P0.add(tur); P0.ticks.push(cruise(tur, { c: V(3, -3.6, -2), rx: 7, rz: 9, speed: 0.4, dir: -1, bob: 0.4 })); P0.animal('turtle', tur, 0.7);
  const cr = scan('crab', { face: [1, -0.3] }); P0.add(cr); P0.ticks.push(wander(cr, { box: [-3, 3, -6, -5, 2, 6], speed: 0.08, floor, above: 0.0, seed: 4 })); P0.animal('crab', cr, 0.2, 0.05);
  const pu = scan('puffer', { motion: 'swim', amp: 0.05, rate: 3 }); P0.add(pu); P0.ticks.push(wander(pu, { box: [-5, 5, -4.8, -3.5, -2, 5], speed: 0.15, floor, above: 0.4, seed: 9 })); P0.animal('puffer', pu, 0.2, 0.06);
  for (let i = 0; i < 2; i++) { const x = -2 + i * 3.5, z = 4 + i; const st = scan('starfish'); st.position.set(x, floor(x, z), z); st.rotation.y = r() * TAU; P0.add(st); P0.animal('starfish', st, 0.18, 0.02); }
  // a largetooth sawfish gliding low over the sand between the grass, and a tiger shark patrolling the meadow (they hunt turtles here)
  const saw = creature(P.sawfishGeo(4.5), { map: tex('saw', () => P.fishTex('sawfish')), motion: 'swim', amp: 0.07, k: 2.4, rate: 0.5 }); P0.add(saw);
  P0.ticks.push(wander(saw, { box: [-9, 9, -4.9, -4.5, -14, 4], speed: 0.35, floor, above: 0.3, seed: 61 })); P0.animal('sawfish', saw, 1.6, 0.1);
  const tig = creature(P.sharkGeo(3.6, { N: 10, along: 14 }), { map: tex('tig', () => P.fishTex('tigershark')), motion: 'swim', amp: 0.09, k: 2.4, rate: 0.6 }); P0.add(tig);
  P0.ticks.push(cruise(tig, { c: V(1, -3.2, -9), rx: 13, rz: 9, speed: 1.0, a0: 2.2, bob: 0.4, roll: 0.15 })); P0.animal('tigershark', tig, 1.4, 0.2);
  gschool(P0, 'sardine', { mode: 'stream', geo: P.fishGeo('slim', 0.12, Qm < 2 ? { N: 4, along: 4, cheap: true } : { N: 4, along: 6, cheap: true }), map: tex('sard', () => P.fishTex('sardine')), A: 10, B: 7, rise: 0.4, speed: 1.1, band: 14, W: 1.6, Hs: 0.6, n: [150, 400, 900][Qm], centre: V(-4, -3, -4), avoid: 2.2, len: 0.12, seed: 502 });
  P0.start = { p: V(0, -3.2, 8), yaw: 0, pitch: -0.25 }; P0.bounds = { r: 40, top: -0.8, bottom: -4.9 };
  return P0;
}

// ============================================================================= OPEN OCEAN
export async function blue(ctx) {
  const P0 = base('blue', 'blue'); const r = rng(53); const Qm = ctx.q;
  P0.finds = ['whale', 'dolphin', 'whaleshark', 'manta', 'shark', 'sardine', 'jellyfish', 'squid', 'trevally', 'mackerel', 'tuna', 'mobula', 'sailfish', 'molamola', 'remora'];
  P0.floor = () => -400;
  // a southern right whale passing slowly below; dolphins; a whale shark; a giant manta; a bait ball with sharks
  const wh = scan('whale', { play: true }); wh.userData.speed = 0.45; P0.add(wh); P0.ticks.push(cruise(wh, { c: V(0, -24, -22), rx: 34, rz: 22, speed: 1.6, bob: 1.2, a0: 1.2 })); P0.animal('whale', wh, 7, 1.5);
  for (let i = 0; i < [2, 3, 4][Qm]; i++) { const d = scan('dolphin', { play: true }); d.userData.speed = 1.3; P0.add(d); const off = i * 0.12; P0.ticks.push(cruise(d, { c: V(0, -8 - (i % 2) * 1.2, -8), rx: 16 + i, rz: 11 + (i % 2) * 2, speed: 3, a0: 0.4 + off, bob: 1.2, bobP: i, roll: 0.25 })); P0.animal('dolphin', d, 1.3, 0.3); }
  const ws = creature(P.whaleSharkGeo(9), { map: tex('ws', () => P.whaleSharkTex()), motion: 'swim', amp: 0.07, k: 2.4, rate: 0.35, side: THREE.DoubleSide });
  P0.add(ws); P0.ticks.push(cruise(ws, { c: V(4, -12, -4), rx: 20, rz: 16, speed: 1.1, dir: -1, bob: 0.6, a0: 3.5 })); P0.animal('whaleshark', ws, 4.5);
  const mt = scan('manta', { motion: 'flap', amp: 0.3, rate: 0.3, centreY: true, double: true }); // an artist's model of a giant manta
  P0.add(mt); P0.ticks.push(cruise(mt, { c: V(-3, -15, -10), rx: 15, rz: 12, speed: 1.0, bob: 1.5, a0: 5.2, roll: 0.25 })); P0.animal('manta', mt, 2.4);
  // the bait ball (devtools/OCEAN.md "schools"): thousands of sardines milling in a tight ball; two sharks and a sailfish
  // dive through it and the fish open a hole round each one; a crowd of blacktip sharks circles further out
  const ball = V(-10, -10, -20); const hunters = [];
  for (let i = 0; i < 2; i++) { const sh = scan('shark', { play: true }); sh.userData.speed = 1.0; P0.add(sh); P0.ticks.push(cruise(sh, { c: ball.clone().add(V(0, i * 1.4 - 0.7, 0)), rx: 2.6 + i * 1.6, rz: 2.2 + i * 1.2, speed: 1.9, a0: i * 3, dir: i ? -1 : 1, bob: 1.1, roll: 0.25 })); P0.animal('shark', sh, 1.0); if (!i) hunters.push({ obj: sh, r: 1.6 }); }
  const sail = creature(P.sailfishGeo(2.4), { map: tex('sailf', () => P.fishTex('sailfish')), motion: 'swim', amp: 0.06, k: 2.6, rate: 1.4 }); P0.add(sail);
  P0.ticks.push(cruise(sail, { c: ball.clone().add(V(0, 0.4, 0)), rx: 3.4, rz: 2.8, speed: 3.2, a0: 1.6, bob: 1.4, bobK: 3, roll: 0.35 })); P0.animal('sailfish', sail, 1.2); hunters.push({ obj: sail, r: 1.8 });
  const cheap = (k, L) => P.fishGeo(k, L, Qm < 2 ? { N: 4, along: 4, cheap: true } : { N: 4, along: 6, cheap: true }); // small and many: body, tail and back fin are enough
  gschool(P0, 'sardine', { mode: 'mill', form: 'ball', R: 3.0, H: 5.0, hollow: 0.18, flash: 1.1, tint: (i, rr) => new THREE.Color().setScalar(0.5 + rr() * 0.32), n: [500, 1300, 2400][Qm], centre: ball, path: (t) => V(Math.cos(t * 0.11) * 1.2, Math.sin(t * 0.07) * 0.6, Math.sin(t * 0.09) * 1.2),
    speed: 1.5, drift: 0.3, breathe: 0.08, geo: cheap('slim', 0.2), map: tex('sard', () => P.fishTex('sardine')), len: 0.2, size: [0.85, 1.15], avoid: 2.2, hunters, seed: 101 });
  gschool(P0, 'shark', { mode: 'mill', form: 'ring', R: 10, H: 7, thick: 3, n: [6, 14, 24][Qm], centre: ball.clone().add(V(0, -1.5, 0)), speed: -1.7, drift: 1.2, geo: P.sharkGeo(1.8, Qm < 2 ? { N: 6, along: 8 } : {}), map: tex('sharkp', () => P.fishTex('shark')), len: 1.8, amp: 0.12, size: [0.75, 1.25], flash: 0, avoid: 3, seed: 102 });
  // a tornado of bigeye trevally: hundreds of jacks circling round an empty middle, the inner ones faster
  gschool(P0, 'trevally', { mode: 'mill', form: 'tornado', R: 4.6, Rb: 1.8, H: 14, hollow: 0.45, n: [120, 330, 600][Qm], centre: V(17, -17, -6), path: (t) => V(Math.sin(t * 0.05) * 2, 0, Math.cos(t * 0.04) * 2), speed: 1.1, drift: 0.6,
    geo: cheap('jack', 0.6), map: tex('trev', () => P.fishTex('trevally')), len: 0.6, size: [0.8, 1.2], avoid: 2.6, seed: 103 });
  // a river of Indian mackerel that sweeps round the whole area; yellowfin tuna racing past; a squadron of devil rays
  gschool(P0, 'mackerel', { mode: 'stream', A: 34, B: 22, rise: 1.6, speed: 2.3, band: 26, W: 2.3, Hs: 1.0, n: [200, 600, 1100][Qm], centre: V(0, -7, -5), geo: cheap('slim', 0.25), map: tex('mack', () => P.fishTex('mackerel')), len: 0.25, size: [0.85, 1.15], avoid: 2.2, seed: 104 });
  gschool(P0, 'tuna', { mode: 'stream', A: 26, B: 18, rise: 3, speed: 5, band: 12, W: 2, Hs: 1.2, n: [10, 22, 40][Qm], centre: V(5, -14, -15), geo: P.fishGeo('tuna', 1.4, { N: 6, along: 8 }), map: tex('tuna', () => P.fishTex('tuna')), len: 1.4, amp: 0.08, size: [0.8, 1.2], flash: 0.35, avoid: 3, seed: 105 });
  gschool(P0, 'mobula', { mode: 'stream', A: 30, B: 20, rise: 0.8, speed: 1.6, band: 18, W: 4, Hs: 0.7, n: [8, 16, 40][Qm], centre: V(-6, -4.5, 4), geo: P.mantaGeo(1.8, 18, 10), map: tex('mobula', () => P.mobulaTex()), motion: 'flap', half: 0.9, amp: 0.22, k: 1, len: 1.8, size: [0.8, 1.15], flash: 0, avoid: 3, seed: 106 });
  // a blue whale gliding past below: 24 m long, the biggest animal that has ever lived (its flukes beat up and down)
  const bw = creature(P.blueWhaleGeo(24), { map: tex('bwhale', () => P.blueWhaleTex()), motion: 'swim', sideAx: [0, 1, 0], amp: 0.035, k: 2, rate: 0.22 }); P0.add(bw);
  P0.ticks.push(cruise(bw, { c: V(-4, -27, -14), rx: 46, rz: 32, speed: 1.7, a0: 4.2, bob: 1.5, dir: -1 })); P0.animal('bluewhale', bw, 6, 0.5);
  // flyingfish skimming just under the surface, ready to burst out and glide away from the tuna
  gschool(P0, 'flyingfish', { mode: 'stream', A: 24, B: 17, rise: 0.15, speed: 3.2, band: 9, W: 2, Hs: 0.25, n: [12, 30, 60][Qm], centre: V(2, -0.9, -2), geo: P.flyingGeo(0.28), map: tex('flyf', () => P.fishTex('flyingfish')), len: 0.28, amp: 0.1, size: [0.85, 1.15], flash: 0.4, avoid: 2.5, seed: 107 });
  // remoras riding under the whale shark and the manta
  const remGeo = P.fishGeo('remora', 0.45), remTex = tex('remora', () => P.fishTex('remora'));
  for (const [host, list] of [[ws, [[1.2, -0.75, 0.35], [-0.6, -0.7, -0.3]]], [mt, [[0.2, -0.25, 0.25]]]]) for (const [x, y, z] of list) { const rm = creature(remGeo, { map: remTex, motion: 'swim', amp: 0.12, rate: 1 }); rm.position.set(x, y, z); host.add(rm); P0.ticks.push((dt) => rm.tick(dt)); P0.animal('remora', rm, 0.3); }
  // an ocean sunfish drifting near the surface, the biggest bony fish
  const mola = creature(P.molaGeo(1.8), { map: tex('mola', () => P.molaTex()), motion: 'swim', amp: 0.03, k: 1.5, rate: 0.5 }); P0.add(mola); P0.ticks.push(cruise(mola, { c: V(8, -3.2, 6), rx: 9, rz: 7, speed: 0.4, a0: 2, bob: 0.3 })); P0.animal('molamola', mola, 1.1);
  // drifting jellyfish and a small group of squid
  for (let i = 0; i < [2, 3, 7][Qm]; i++) { const j = scan('jellyfish', { motion: 'pulse', amp: 0.16, rate: 0.45, transparent: true, opacity: 0.6, double: true, emissive: 0x1a2a38, depthWrite: false, centreY: true }); const p = V((r() - 0.5) * 16, -4 - r() * 8, -2 - r() * 14); j.position.copy(p);
    const ph = r() * TAU; P0.ticks.push((dt) => { j.tick(dt); j.position.y += Math.sin(U.uTime.value * 0.4 + ph) * 0.004; j.position.x += dt * 0.05; }); P0.add(j); P0.animal('jellyfish', j, 0.35); }
  for (let i = 0; i < (Qm > 1 ? 3 : 1); i++) { const s = scan('squid', { motion: 'swim', amp: 0.05, rate: 1.2 }); P0.add(s); P0.ticks.push(cruise(s, { c: V(6 + i * 0.5, -6 - i * 0.3, 2 + i * 0.4), rx: 3, rz: 2, speed: 0.4, a0: i * 0.3, bob: 0.2 })); P0.animal('squid', s, 0.3); }
  P0.start = { p: V(0, -10, 10), yaw: 0, pitch: -0.1 }; P0.bounds = { r: 60, top: -1, bottom: -60 };
  return P0;
}


// ============================================================================= OCEAN IN MY ROOM (AR: headset passthrough or phone camera)
// A small patch of reef on your floor in front of you, clownfish in their anemone, a swarm of sea goldies over it, a green
// turtle swimming round you, a jellyfish drifting at eye height. The water is almost clear (it is your room).
export async function arRoom(ctx) {
  const P0 = base('ar', 'reef'); const r = rng(91); const Qm = ctx.q;
  P0.finds = ['turtle', 'clownfish', 'anemone', 'anthias', 'tang', 'braincoral', 'jellyfish'];
  P0.surf = 2.6; P0.floor = () => 0; P0.bounds = { r: 50, top: 50, bottom: -50 };
  P0.water = 'room';
  const C0 = V(0, 0, -1.4);
  // sand disc with a soft edge
  const sandMat = uwMat({ map: sandTex(), caus: 1, transparent: true, depthWrite: false, alphaMap: null });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.95, 48), sandMat); disc.rotation.x = -Math.PI / 2; disc.position.copy(C0).add(V(0, 0.005, 0));
  const fadeTex = P.canvasTex(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 30, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(1, '#000'); x.fillStyle = '#000'; x.fillRect(0, 0, 128, 128); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }, { data: true });
  sandMat.alphaMap = fadeTex; sandMat.needsUpdate = true; P0.add(disc);
  const rl = [[C0.x - 0.2, -0.1, C0.z - 0.1, 0.45, 0.4, 0.8], [C0.x + 0.35, -0.08, C0.z + 0.15, 0.32, 1.2, 0.7], [C0.x - 0.05, -0.06, C0.z + 0.4, 0.25, 2.1, 0.6]];
  rocks(P0, rl, 'reef', 3, 3);
  const spot = (i) => { const b = rl[i % rl.length]; for (let t = 0; t < 8; t++) { const a = r() * TAU, d = r() * b[3] * 0.4, x = b[0] + Math.cos(a) * d, z = b[2] + Math.sin(a) * d; const y = rockTop(b, x, z); if (y != null) return V(x, y - 0.02, z); } return V(b[0], b[1] + b[3] * 0.6, b[2]); };
  const C = (h) => new THREE.Color(h);
  P0.add(await scanInstances('braincoral_lo', 2, (i) => ({ p: spot(i), s: 0.35 + r() * 0.2, ry: r() * TAU, tint: C(0xc9b48a) })));
  P0.add(await scanInstances('fingercoral_lo', 3, (i) => ({ p: spot(i + 1), s: 0.6 + r() * 0.3, ry: r() * TAU, tint: C([0xf2e070, 0xc8a0e0][i % 2]) })));
  P0.add(await scanInstances('pinkcoral_lo', 3, (i) => ({ p: spot(i + 2), s: 0.6 + r() * 0.3, ry: r() * TAU, tint: C([0xf0a0c0, 0xffb080, 0xd890f0][i]) }), { motion: 'sway', amp: 0.02 }));
  const bref = new THREE.Object3D(); bref.position.copy(spot(0)).add(V(0, 0.1, 0)); P0.add(bref); P0.animal('braincoral', bref, 0.25);
  const anemAt = C0.clone().add(V(0.3, 0.02, -0.35));
  const anem = creature(P.anemoneGeo(0.22, [50, 70, 90][Qm]), { map: tex('anem', () => P.anemoneTex()), motion: 'sway', axis: [0, 1, 0], half: 0.3, amp: 0.12, rate: 0.5, side: THREE.FrontSide });
  anem.children[0].material.userData.u.uCtr.value.set(0, 0.05, 0); anem.position.copy(anemAt); P0.add(anem); P0.animal('anemone', anem, 0.25, 0.12);
  school(P0, 'clownfish', { geo: P.fishGeo('clown', 0.08), map: tex('clown', () => P.fishTex('clown')), scan: 'clownfish', n: 3, centre: anemAt.clone().add(V(0, 0.25, 0)), path: (t) => V(Math.sin(t * 0.4) * 0.08, Math.sin(t * 0.7) * 0.04, Math.cos(t * 0.33) * 0.08), shape: [0.15, 0.06, 0.15], speed: 0.08, avoid: 0.25, len: 0.08, amp: 0.25, pull: 3 });
  school(P0, 'anthias', { geo: P.fishGeo('deep', 0.1), map: tex('anth', () => P.fishTex('anthias')), n: [16, 24, 32][Qm], centre: C0.clone().add(V(0, 0.75, 0)), path: (t) => V(Math.sin(t * 0.1) * 0.2, Math.sin(t * 0.13) * 0.1, Math.cos(t * 0.08) * 0.2), shape: [0.6, 0.3, 0.6], speed: 0.1, avoid: 0.5, len: 0.1, size: [0.7, 1.1] });
  school(P0, 'tang', { geo: P.fishGeo('tang', 0.22), map: tex('tang', () => P.fishTex('tang')), n: 6, centre: V(0, 1.25, 0), path: (t) => V(Math.cos(t * 0.25) * 2.2, Math.sin(t * 0.4) * 0.15, Math.sin(t * 0.25) * 2.2), shape: [0.5, 0.2, 0.4], speed: 0.6, avoid: 0.7, len: 0.22 });
  const tur = scan('seaturtle', { play: true, k: 0.8 }); tur.userData.speed = 0.6; P0.add(tur); P0.ticks.push(cruise(tur, { c: V(0, 1.05, -0.2), rx: 2.1, rz: 1.8, speed: 0.35, dir: -1, bob: 0.15 })); P0.animal('turtle', tur, 0.5);
  const j = scan('jellyfish', { motion: 'pulse', amp: 0.16, rate: 0.45, transparent: true, opacity: 0.6, double: true, emissive: 0x1a2a38, depthWrite: false, centreY: true, k: 0.6 }); j.position.set(0.9, 1.5, -1.2);
  P0.ticks.push((dt) => { j.tick(dt); j.position.y = 1.5 + Math.sin(U.uTime.value * 0.4) * 0.1; }); P0.add(j); P0.animal('jellyfish', j, 0.2);
  P0.start = { p: V(0, 1.5, 0.6), yaw: 0, pitch: -0.35 };
  return P0;
}


// ============================================================================= SHIPWRECK & TREASURE
// an old wooden sailing ship broken open on the sand (cannons, anchor, a chest of gold, jars and barrels), and the bow of a
// steel steamer with its huge propeller further off; groupers, a moray, barracudas, batfish and sweepers live round them.
export async function wreck(ctx) {
  const P0 = base('wreck', 'wreck'); const r = rng(37); const Qm = ctx.q;
  P0.finds = ['galleon', 'treasure', 'cannon', 'anchor', 'amphora', 'steamer', 'propeller', 'grouper', 'moray', 'barracuda', 'sweeper', 'batfish', 'turtle'];
  const G = { x: 2, z: -6, yaw: 0.5 };
  const dunes = []; for (let i = 0; i < 26; i++) dunes.push([(r() - 0.5) * 110, (r() - 0.5) * 110, 5 + r() * 9, 0.3 + r() * 0.6]);
  const bump = bumps(dunes);
  const F0 = -16; const floor = P0.floor = (x, z) => F0 + fbm(x * 0.035, 2.2, z * 0.035, 3) * 1.4 + bump(x, z) * 0.5 - 0.4 * Math.exp(-((x - G.x) ** 2 + (z - G.z) ** 2) / 90);
  const rl = []; for (let i = 0; i < 22; i++) { const a = r() * TAU, d = 24 + r() * 26; const x = Math.cos(a) * d, z = Math.sin(a) * d - 6, s = 0.8 + r() * 2.2; rl.push([x, floor(x, z) - s * 0.35, z, s, r() * TAU, 0.6 + r() * 0.4]); }
  const AO = rockAO(rl);
  const local = (x, z, o) => { const dx = x - o.x, dz = z - o.z, c = Math.cos(o.yaw), s = Math.sin(o.yaw); return [dx * c - dz * s, dx * s + dz * c]; };
  const hullAO = (x, z) => { const [lx, lz] = local(x, z, G); return 1 - 0.5 * Math.exp(-(Math.pow(lx / 13, 4) + Math.pow(lz / 4.6, 2))); };
  P0.add(P.seabed({ size: 200, seg: [80, 110, 150][Qm], height: floor, map: sandTex(), repeat: 30, tint: 0xe6dccb, ripple: 0.8, ao: (x, z) => AO(x, z) * hullAO(x, z) }).mesh);
  rocks(P0, rl, 'coral', 7, Qm > 0 ? 3 : 2, [0xffffff, 0xe8d8c8, 0xd8e8d0]);
  // the wooden ship, listing to starboard, its keel deep in the sand
  const gal = T.galleonWreck(26, 4); gal.rotation.set(0.26, G.yaw, 0, 'YXZ'); gal.position.set(G.x, floor(G.x, G.z) + 1.7, G.z); P0.add(gal); gal.updateMatrixWorld(true); P0.foot2 = [-8, 0, 8].map((o) => [G.x + Math.cos(G.yaw) * o, G.z - Math.sin(G.yaw) * o, 4.8]); // the hull's footprint, kept clear of small life
  const shipW = (lx, ly, lz) => gal.localToWorld(V(lx, ly, lz)); const pick = (id, p, rr, look) => { const o = new THREE.Object3D(); o.position.copy(p); if (look) o.userData.look = look; P0.add(o); P0.animal(id, o, rr); return o; };
  const galSpots = [-9, -2, 5].map((lx) => pick('galleon', shipW(lx, 0.5, -1), 4.5)); // the whole length of the ship
  const M = new THREE.Matrix4(), Qq = new THREE.Quaternion(), E = new THREE.Euler();
  const onSand = (lx, lz, dy = 0) => { const w = shipW(lx, 0, lz); w.y = floor(w.x, w.z) + dy; return w; };
  // the ship you see is a real underwater scan of the Dalarö wreck (a 17th-century ship off Sweden, 30 m down, masts still
  // standing; scanned by the Swedish National Maritime Museums), in place of the drawn hull, which stays only as the frame the
  // things on the sand are laid out in. Hull about 18 m, masts about 14 m, so their tips stay below the surface.
  const fanG = new THREE.PlaneGeometry(1, 1, 4, 4); fanG.translate(0, 0.5, 0); // sea fans (on the steamer further off)
  const fanMat = uwMat({ map: tex('fan', () => P.seaFanTex('#e8e8e8')), side: THREE.DoubleSide, alphaTest: 0.35, motion: 'sway', centre: [0, 0, 0], half: 1, amp: 0.05, caus: 0.4 });
  gal.visible = false; const dal = scan('dalarowreck'); dal.rotation.y = G.yaw; dal.position.set(G.x, floor(G.x, G.z) - 1.6, G.z); P0.add(dal); // keel and lower hull in the sand
  for (const o of galSpots) o.userData.look = dal; // Look closer shows the real ship
  for (let i = 0; i < (Qm ? 2 : 1); i++) { const sp = scan('sponge', { k: 0.8 + r() * 0.5 }); sp.position.copy(onSand(-6 + i * 9, 5.2 - i * 10.6, -0.05)); P0.add(sp); P0.animal('sponge', sp, 0.6, 0.3); }
  // cannons spilled on the sand (most on the side that fell open)
  // each is a real scanned cannon of a 17th-century Dutch warship (Klein Hollandia), with the patch of seabed it lay in,
  // levelled and turned sand-coloured so the patch melts into this sand and only the cannon shows
  const cList = [[-8, 5.6], [-3.5, 6.4], [1.5, 6.0], [6, 5.4], [-6, -5.6], [4, -6.0], [11, 7.6]].slice(0, [4, 6, 7][Qm]);
  const guns = P0.add(await scanInstances('dutchcannon', cList.length, (i) => ({ p: onSand(cList[i][0], cList[i][1], -0.22), s: 0.85 + r() * 0.3, ry: r() * TAU })));
  for (const [lx, lz] of cList) pick('cannon', onSand(lx, lz, 0.3), 0.9, guns);
  // the anchor by the bow, lying on its side with the stock pointing up
  const anc = new THREE.Mesh(T.anchorGeo(3), uwMat({ map: tex('rustA', () => T.rustTex(false, 13)), color: 0x7a6a5a, caus: 0.8 })); const aw = onSand(16.5, 3, 0.12);
  anc.position.copy(aw); anc.rotation.set(-Math.PI / 2 + 0.1, G.yaw + 0.7, 0, 'YXZ'); P0.add(anc); pick('anchor', aw.clone().add(V(0, 0.4, 0)), 1.8, anc);
  // the treasure chest by the stern, gold coins and blue-and-white plates round it
  const cw = onSand(-15.5, -1.4, -0.1); const chest = T.chestGroup(0.95, 6); chest.position.copy(cw); chest.rotation.set(0.08, G.yaw + 0.6, -0.05); P0.add(chest); pick('treasure', cw.clone().add(V(0, 0.45, 0)), 0.9, chest);
  const coins = T.coinsAround([60, 90, 140][Qm], 2.4, (x, z) => floor(cw.x + x, cw.z + z), 7); coins.position.set(cw.x, 0, cw.z); P0.add(coins);
  const nP = [8, 12, 16][Qm]; const plates = new THREE.InstancedMesh(T.plateGeo(), uwMat({ map: tex('porc', () => T.porcelainTex()), caus: 1 }), nP);
  for (let i = 0; i < nP; i++) { const w = onSand(-13 + r() * 5, (r() - 0.5) * 6, 0.012); Qq.setFromEuler(E.set((r() - 0.5) * 0.3, r() * TAU, (r() - 0.5) * 0.3)); M.compose(w, Qq, V(1, 1, 1)); plates.setMatrixAt(i, M); }
  plates.computeBoundingSphere(); P0.add(plates);
  // clay jars (amphorae) and barrels from the hold
  const clay = tex('clay', () => P.canvasTex(128, 128, (x, W, H) => { x.fillStyle = '#a8684a'; x.fillRect(0, 0, W, H); const q = rng(3); for (let i = 0; i < 500; i++) { x.fillStyle = q() < 0.5 ? `rgba(60,36,24,${q() * 0.3})` : `rgba(230,220,200,${q() * 0.35})`; x.beginPath(); x.arc(q() * W, q() * H, 1 + q() * 3, 0, TAU); x.fill(); } }, { repeat: [1, 1] }));
  const amList = []; for (let i = 0; i < 9; i++) { const up = i % 3 === 0; amList.push([-2 + r() * 6, 3.6 + r() * 3.2, up]); }
  const am = new THREE.InstancedMesh(T.amphoraGeo(0.8), uwMat({ map: clay, caus: 0.9 }), amList.length);
  amList.forEach(([lx, lz, up], i) => { const w = onSand(lx, lz, up ? -0.25 : 0.15); Qq.setFromEuler(up ? E.set((r() - 0.5) * 0.3, r() * TAU, (r() - 0.5) * 0.3) : E.set(Math.PI / 2, 0, r() * TAU, 'YXZ')); M.compose(w, Qq, V(1, 1, 1)); am.setMatrixAt(i, M); });
  am.computeBoundingSphere(); P0.add(am); pick('amphora', onSand(1, 5, 0.4), 1.8, am);
  const ba = new THREE.InstancedMesh(T.barrelGeo(0.9), uwMat({ map: tex('woodB', () => T.woodTex(0, 23)), caus: 0.8 }), 4);
  for (let i = 0; i < 4; i++) { const w = onSand(-11.5 - i * 0.6, (i % 2 ? 1 : -1) * (2.6 + r()), 0.3); Qq.setFromEuler(E.set(0, r() * TAU, Math.PI / 2, 'YXZ')); M.compose(w, Qq, V(1, 1, 1)); ba.setMatrixAt(i, M); }
  ba.computeBoundingSphere(); P0.add(ba);
  // the steel steamer's bow and its propeller, further off
  const S0 = { x: -27, z: -26, yaw: 2.3 }; const st = T.steelBow(24, 10, 7, { caus: 0.7, rusticles: false, seed: 12 }); st.rotation.set(0, S0.yaw, 0.12, 'YXZ'); st.position.set(S0.x, floor(S0.x, S0.z) - 0.7, S0.z); P0.add(st); st.updateMatrixWorld(true); P0.foot2.push(...[4, 12, 20].map((o) => [S0.x + Math.cos(S0.yaw) * o, S0.z - Math.sin(S0.yaw) * o, 4.2]));
  pick('steamer', st.localToWorld(V(12, 4, 0)), 6, st);
  const pw = st.localToWorld(V(-5, 0, 3.5)); pw.y = floor(pw.x, pw.z) + 2.1; const prop = new THREE.Mesh(T.propellerGeo(2.8), uwMat({ map: tex('rustP', () => T.rustTex(false, 17)), color: 0xa08050, caus: 0.8 })); prop.position.copy(pw); prop.rotation.set(0, S0.yaw + 0.9, 0.35, 'YXZ'); P0.add(prop); pick('propeller', pw, 2.4, prop);
  { const top = st.userData.top, hb = st.userData.hb; const nF2 = [4, 6, 8][Qm]; const f2 = new THREE.InstancedMesh(fanG, fanMat, nF2); for (let i = 0; i < nF2; i++) { const s = 0.15 + i / nF2 * 0.7, sd = i % 2 ? 1 : -1; const p = st.localToWorld(V(s * 24, top(s) + 0.05, sd * hb(s) * 0.9)); Qq.setFromEuler(E.set(0, r() * TAU, 0)); const sc = 0.8 + r() * 0.6; M.compose(p, Qq, V(sc * 1.2, sc, sc)); f2.setMatrixAt(i, M); f2.setColorAt(i, new THREE.Color([0xc8642a, 0x9a3a4a, 0xc8a040][i % 3])); } f2.computeBoundingSphere(); P0.add(f2); }
  // life round the wrecks
  gschool(P0, 'sweeper', { mode: 'cloud', geo: P.fishGeo('deep', 0.13, Qm < 2 ? { N: 4, along: 4, cheap: true } : { N: 4, along: 6, cheap: true }), map: tex('sweep', () => P.fishTex('sweeper')), n: [120, 300, 700][Qm], centre: shipW(-3, -0.6, 0), path: (t) => V(Math.sin(t * 0.06) * 0.8, Math.sin(t * 0.2) * 0.15, Math.cos(t * 0.05) * 0.3), shape: [3.6, 0.8, 1.4], wander: 0.25, turn: 1.2, dir: V(1, 0, 0), avoid: 1.3, len: 0.13, size: [0.8, 1.2], flash: 0.4, seed: 503 }); // a cloud of sweepers inside the hull, as on real wrecks
  gschool(P0, 'barracuda', { mode: 'mill', form: 'tornado', R: 3.4, Rb: 2.4, H: 6, hollow: 0.5, geo: P.fishGeo('barra', 1.0, Qm < 2 ? { N: 6, along: 8 } : { N: 8, along: 12 }), map: tex('barra', () => P.fishTex('barracuda')), n: [40, 90, 180][Qm], centre: V(G.x, F0 + 9, G.z), path: (t) => V(Math.cos(t * 0.03) * 4, Math.sin(t * 0.09) * 0.8, Math.sin(t * 0.03) * 3), speed: 0.7, drift: 0.4, avoid: 3, len: 1.0, amp: 0.1, size: [0.8, 1.15], flash: 0.4, seed: 504 }); // a slow barracuda tornado over the wreck
  const grpTex = tex('grp', () => P.fishTex('grouper')); const grpGeo = P.fishGeo('round', 1.1);
  for (let i = 0; i < 2; i++) { const g = creature(grpGeo, { map: grpTex, motion: 'swim', amp: 0.08, rate: 0.7 }); P0.add(g); P0.ticks.push(wander(g, { box: [G.x - 12, G.x + 12, F0 + 1, F0 + 4, G.z - 8, G.z + 8], speed: 0.25, floor, above: 0.9, seed: 80 + i, turn: 0.5 })); P0.animal('grouper', g, 0.7); }
  { const head = onSand(2.6, 4.9, 0.3); const mo = creature(P.fishGeo('eel', 1.2), { map: tex('moray', () => P.fishTex('moray')), motion: 'swim', amp: 0.1, rate: 0.5 });
    const dir = V(Math.sin(G.yaw), 0, Math.cos(G.yaw)); mo.position.copy(head).addScaledVector(dir, -0.4); mo.rotation.y = G.yaw - Math.PI / 2; P0.add(mo); const ry0 = mo.rotation.y; P0.ticks.push((dt) => { mo.tick(dt); mo.rotation.y = ry0 + Math.sin(U.uTime.value * 0.4) * 0.25; }); P0.animal('moray', mo, 0.5); }
  const batTex = tex('bat', () => P.fishTex('batfish')); const batGeo = P.fishGeo('tang', 0.4);
  for (let i = 0; i < 4; i++) { const b = creature(batGeo, { map: batTex, motion: 'swim', amp: 0.1, rate: 1.0 }); P0.add(b); P0.ticks.push(wander(b, { box: [G.x - 8, G.x + 8, F0 + 4, F0 + 8, G.z - 5, G.z + 5], speed: 0.3, seed: 90 + i })); P0.animal('batfish', b, 0.35); }
  const tur = scan('seaturtle', { play: true }); tur.userData.speed = 0.7; P0.add(tur); P0.ticks.push(cruise(tur, { c: V(G.x, F0 + 5.5, G.z), rx: 12, rz: 9, speed: 0.45, bob: 0.5, a0: 1.5 })); P0.animal('turtle', tur, 0.7); blobShadow(P0, tur, 1.4, floor);
  P0.start = { p: V(G.x + 6, F0 + 5, G.z + 13), yaw: 0.35, pitch: -0.25 }; P0.bounds = { r: 48, top: -1.5, bottom: F0 + 0.8 };
  return P0;
}

// ============================================================================= SUNKEN CITY
// dressed stone blocks, walls, a platform with steps, temple pillars and a carved lintel, and old stone anchors, in murky
// green coastal water like that off Dwarka and Mahabalipuram.
export async function city(ctx) {
  const P0 = base('city', 'coast'); const r = rng(53); const Qm = ctx.q;
  P0.finds = ['ruins', 'pillar', 'steps', 'frieze', 'stoneanchor', 'bluestripe', 'grouper', 'octopus', 'starfish', 'sardine'];
  const floor = P0.floor = (x, z) => -8.5 + fbm(x * 0.06, 3.3, z * 0.06, 3) * 0.7;
  const stone = uwMat({ map: photo('reefrock'), tri: 1.3, caus: 0.8, color: 0xd8d2c4 });
  const M = new THREE.Matrix4(), Qq = new THREE.Quaternion(), E = new THREE.Euler();
  const pick = (id, p, rr) => { const o = new THREE.Object3D(); o.position.copy(p); P0.add(o); P0.animal(id, o, rr); };
  const blocks = (geo, list) => { const im = new THREE.InstancedMesh(geo, stone, list.length); list.forEach(([x, y, z, ry, rx = 0, rz = 0], i) => { Qq.setFromEuler(E.set(rx, ry, rz)); M.compose(V(x, y, z), Qq, V(1, 1, 1)); im.setMatrixAt(i, M); im.setColorAt(i, new THREE.Color().setScalar(0.75 + r() * 0.35)); }); im.computeBoundingSphere(); P0.add(im); return im; };
  const bA = T.blockGeo(1.2, 0.45, 0.8, 1), bB = T.blockGeo(0.9, 0.5, 0.6, 2), bC = T.blockGeo(1.6, 0.55, 0.9, 3);
  const PL = { x: 0, z: -6, y: floor(0, -6) + 0.1 }; // the platform's centre and top-of-sand height
  const A = [], B = [], C = [], foot = [];
  // the platform: a grid of flat blocks, a few missing or tipped
  for (let i = 0; i < 8; i++) for (let k = 0; k < 6; k++) { if (r() < 0.12) continue; const x = PL.x - 4.2 + i * 1.2, z = PL.z - 2.4 + k * 0.85; const tip = r() < 0.12; A.push([x + (r() - 0.5) * 0.08, PL.y + 0.2 + (tip ? 0.15 : 0), z, (r() - 0.5) * 0.06, tip ? (r() - 0.5) * 0.4 : 0, tip ? (r() - 0.5) * 0.3 : 0]); }
  foot.push([PL.x, 0, PL.z, 4.5]);
  // steps up to the platform on its front
  for (let s = 0; s < 3; s++) for (let i = 0; i < 4; i++) B.push([PL.x - 1.35 + i * 0.9, PL.y + 0.2 - s * 0.3, PL.z + 2.9 + s * 0.6, (r() - 0.5) * 0.05]); // each step 0.3 m lower and 0.6 m further out
  pick('steps', V(PL.x, PL.y + 0.3, PL.z + 3.4), 1.6);
  // an L-shaped wall, partly fallen, on the left; a curved bastion on the right
  for (let c = 0; c < 3; c++) { const n = 7 - c * 2; for (let i = 0; i < 7; i++) { if (c > 0 && r() < 0.25 + c * 0.2) continue; const off = c % 2 ? 0.6 : 0; C.push([-11 + i * 1.6 + off, floor(-11 + i * 1.6, -11) + 0.28 + c * 0.55, -11, (r() - 0.5) * 0.04]); } for (let i = 0; i < 4; i++) { if (c > 0 && r() < 0.3 + c * 0.2) continue; C.push([-11.5, floor(-11.5, -9.4 + i * 1.6) + 0.28 + c * 0.55, -9.4 + i * 1.6, Math.PI / 2]); } }
  for (let i = 0; i < 7; i++) { const x = -9 + r() * 8, z = -9 + r() * 3; C.push([x, floor(x, z) + 0.15, z, r() * TAU, (r() - 0.5) * 0.8, (r() - 0.5) * 0.8]); } // fallen from the wall
  foot.push([-7, 0, -11, 3.5], [-11.5, 0, -7, 2.5]); pick('ruins', V(-8, floor(-8, -11) + 1.2, -10.5), 3);
  for (let c = 0; c < 2; c++) for (let i = 0; i < 12; i++) { if (c && r() < 0.35) continue; const a = -0.3 + i / 11 * Math.PI * 1.05, x = 9 + Math.cos(a) * 3, z = -8 - Math.sin(a) * 3; B.push([x, floor(x, z) + 0.25 + c * 0.5, z, -a + Math.PI / 2]); }
  foot.push([9, 0, -9, 3]);
  // scattered dressed stones, half buried
  const nS = [30, 45, 70][Qm]; for (let i = 0; i < nS; i++) { const a = r() * TAU, d = 5 + r() * 18; const x = Math.cos(a) * d, z = Math.sin(a) * d - 6; (i % 2 ? A : B).push([x, floor(x, z) + 0.08, z, r() * TAU, (r() - 0.5) * 0.6, (r() - 0.5) * 0.6]); }
  blocks(bA, A); blocks(bB, B); blocks(bC, C);
  // pillars: three standing, one broken, two fallen in pieces; a gateway with a carved lintel at the front
  const colGeo = T.pillarGeo(3, 0.32, 0), brokeGeo = T.pillarGeo(3, 0.32, 0.5), drumGeo = merge([new THREE.CylinderGeometry(0.32, 0.33, 0.9, 16, 2)]);
  const cols = [[-3, -7.6], [0, -7.6], [3, -7.6]]; const colIm = new THREE.InstancedMesh(colGeo, stone, cols.length);
  cols.forEach(([x, z], i) => { Qq.setFromEuler(E.set((r() - 0.5) * 0.06, r(), (r() - 0.5) * 0.06)); M.compose(V(x, PL.y + 0.42, z), Qq, V(1, 1, 1)); colIm.setMatrixAt(i, M); pick('pillar', V(x, PL.y + 2, z), 0.8); });
  colIm.computeBoundingSphere(); P0.add(colIm);
  const br = new THREE.Mesh(brokeGeo, stone); br.position.set(-3, PL.y + 0.42, -4.8); P0.add(br); pick('pillar', V(-3, PL.y + 1.2, -4.8), 0.8);
  const drums = []; for (let i = 0; i < 3; i++) drums.push([3.2 + i * 0.95, PL.y + 0.75, -4.4 + i * 0.1, 0.1, 0, Math.PI / 2]); for (let i = 0; i < 3; i++) { const x = 6 + i * 1.0, z = -1 + i * 0.4; drums.push([x, floor(x, z) + 0.3, z, 0.4, 0, Math.PI / 2]); }
  blocks(drumGeo, drums);
  const gate = [[-1.7, -3.1], [1.7, -3.1]]; const gIm = new THREE.InstancedMesh(colGeo, stone, 2); gate.forEach(([x, z], i) => { M.compose(V(x, PL.y + 0.42, z), new THREE.Quaternion(), V(1, 1, 1)); gIm.setMatrixAt(i, M); }); gIm.computeBoundingSphere(); P0.add(gIm);
  const frieze = uwMat({ map: tex('frieze', () => T.friezeTex()), caus: 0.8 });
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.55, 0.7), [stone, stone, stone, stone, frieze, stone]); lintel.position.set(0, PL.y + 0.42 + 3.35 + 0.27, -3.1); lintel.rotation.z = 0.03; P0.add(lintel); pick('frieze', lintel.position.clone(), 1.6);
  // stone anchors in the old harbour channel, front right
  const anMat = uwMat({ map: photo('darkrock'), tri: 0.8, caus: 0.9, color: 0xc8c0b0 });
  for (const [kind, n, S] of [['tri', 5, 0.85], ['ring', 3, 0.7], ['grapnel', 2, 0.8]]) { const im = new THREE.InstancedMesh(T.stoneAnchorGeo(kind, S), anMat, n);
    for (let i = 0; i < n; i++) { const x = 3 + r() * 8, z = 2 + r() * 7; Qq.setFromEuler(E.set((r() - 0.5) * 0.3, r() * TAU, (r() - 0.5) * 0.3)); M.compose(V(x, floor(x, z) - 0.02, z), Qq, V(1, 1, 1)); im.setMatrixAt(i, M); pick('stoneanchor', V(x, floor(x, z) + 0.2, z), 0.6); }
    im.computeBoundingSphere(); P0.add(im); }
  // the sea floor, darker round the stones; seaweed in tufts
  const AO = rockAO(foot, 1.0);
  P0.add(P.seabed({ size: 160, seg: [70, 100, 130][Qm], height: floor, map: sandTex(), repeat: 26, tint: 0x9c9a84, ripple: 0.7, ao: (x, z) => AO(x, z), blend: (x, z) => Math.min(1, Math.max(0, fbm(x * 0.15, 6, z * 0.15, 2) * 1.6 + 0.2)), map2: photo('rubble'), normal2: photo('rubble', true), map2Rep: 2.4, tri: 2.2 }).mesh);
  const gMat = uwMat({ map: tex('grass', () => P.grassTex()), side: THREE.DoubleSide, motion: 'sway', centre: [0, 0, 0], half: 0.5, amp: 0.08, caus: 0.5 }); const gGeo = P.grassClumpGeo(4, 8, 0.4);
  const nG = [40, 70, 110][Qm]; const grass = new THREE.InstancedMesh(gGeo, gMat, nG); for (let i = 0; i < nG; i++) { const x = (r() - 0.5) * 34, z = (r() - 0.5) * 30 - 4; Qq.setFromEuler(E.set(0, r() * TAU, 0)); const s = 0.7 + r() * 0.8; M.compose(V(x, floor(x, z), z), Qq, V(s, s, s)); grass.setMatrixAt(i, M); grass.setColorAt(i, new THREE.Color().setHSL(0.2 + r() * 0.06, 0.4, 0.4 + r() * 0.2)); }
  grass.computeBoundingSphere(); P0.add(grass);
  // fish and animals
  gschool(P0, 'bluestripe', { mode: 'cloud', geo: P.fishGeo('slim', 0.25, Qm < 2 ? { N: 4, along: 4, cheap: true } : { N: 4, along: 6, cheap: true }), map: tex('bstripe', () => P.fishTex('bluestripe')), n: [80, 200, 450][Qm], centre: V(1, -6.0, -5), path: (t) => V(Math.sin(t * 0.05) * 1.5, Math.sin(t * 0.17) * 0.2, Math.cos(t * 0.04) * 1), shape: [2.8, 0.9, 1.8], wander: 0.4, turn: 0.6, dir: V(1, 0, 0.25), avoid: 1.8, len: 0.25, size: [0.85, 1.15], flash: 0.3, seed: 505 });
  gschool(P0, 'sardine', { mode: 'stream', geo: P.fishGeo('slim', 0.16, Qm < 2 ? { N: 4, along: 4, cheap: true } : { N: 4, along: 6, cheap: true }), map: tex('sard', () => P.fishTex('sardine')), A: 14, B: 9, rise: 0.8, speed: 1.4, band: 18, W: 2, Hs: 0.9, n: [200, 500, 1200][Qm], centre: V(0, -3.5, -7), avoid: 2.4, len: 0.16, seed: 506 });
  const gr = creature(P.fishGeo('round', 1.0), { map: tex('grp', () => P.fishTex('grouper')), motion: 'swim', amp: 0.08, rate: 0.7 }); P0.add(gr); P0.ticks.push(wander(gr, { box: [-11, -4, -8.3, -7, -10, -6], speed: 0.2, floor, above: 0.6, seed: 61, turn: 0.4 })); P0.animal('grouper', gr, 0.6);
  const oc = scan('octopus', { motion: 'swim', amp: 0.04, k2: 6, rate: 0.3, face: [0.3, 1] }); oc.position.set(1.2, PL.y + 0.45, PL.z + 0.8); P0.add(oc); P0.ticks.push((dt) => oc.tick(dt)); P0.animal('octopus', oc, 0.35, 0.1);
  for (let i = 0; i < 2; i++) { const s2 = scan('starfish'); s2.position.set(-1.8 + i * 3.6, PL.y + 0.43, PL.z - 1 + i); s2.rotation.y = r() * TAU; P0.add(s2); P0.animal('starfish', s2, 0.18, 0.02); }
  P0.start = { p: V(0, -6.2, 9), yaw: 0, pitch: -0.2 }; P0.bounds = { r: 34, top: -1, bottom: -7.8 };
  return P0;
}

export const BUILDERS = { reef, kelp, grass, blue, wreck, city, mangrove, polar, tidepool, arctic, odisha, real360, surface };
