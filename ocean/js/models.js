// DUET Ocean Lab 360 · the scanned animals and corals (real specimens scanned by museums and scientists, CC0 / CC BY,
// credited in credits.html and models/credits.json): loading, real size, the water material, swimming.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { uwize, uwMat } from './water.js';

// real length (len, metres, nose to tail) or height (h), and where the head points in the file ([x, z])
export const SCAN = {
  anglerfish: { len: 0.3, head: [-1, 0] }, braincoral: { len: 0.9 }, braincoral_lo: { len: 0.9 }, brittlestar: { len: 0.3 },
  crab: { len: 0.25, head: [0, -1] }, dolphin: { len: 2.6, head: [0, 1], clip: 1 }, fingercoral_lo: { h: 0.4 },
  halibut: { len: 0.6, head: [-1, 0] }, jellyfish: { h: 0.55 }, lanternfish: { len: 0.14, head: [-1, 0] }, octopus: { len: 0.6, head: [1, 0] },
  parrotfish: { len: 0.5, head: [-1, 0] }, pinkcoral_lo: { h: 0.5 }, puffer: { len: 0.22, head: [-1, 0] }, redcoral_lo: { h: 0.45 },
  sardine_lo: { len: 0.2, head: [-1, 0] }, seaturtle: { len: 1.0, head: [0, 1], clip: 1 }, shark: { len: 1.8, head: [-1, 0], clip: 1 },
  sponge: { h: 0.45 }, squid: { len: 0.45, head: [-1, 0] }, starfish: { len: 0.22 }, turban: { len: 0.1 }, whale: { len: 15, head: [0, 1], clip: 1 },
  // big animals from museum scans and artists' models (CC BY / CC BY-SA / CC0, see credits.json); anim: which clip to play,
  // pose: put a skinned model back in the shape it was modelled in (its file is saved mid-leap)
  beluga: { len: 4.0, head: [1, 0], double: true }, narwhal: { len: 6.2, head: [0, 1] }, emperor: { len: 1.15, head: [-1, 0] }, orca: { len: 7, head: [0, 1], clip: 1 },
  humpback: { len: 14, head: [0, 1] }, bowhead: { len: 15, head: [0, 1] }, leopardseal: { len: 3.0, head: [0, -1] }, seal: { len: 2.5, head: [1, 0] },
  spermwhale: { len: 13, head: [0, -1], clip: 1 }, polarbear: { len: 2.2, head: [0, 1], clip: 1 }, crocodile: { len: 4.5, head: [0, 1], clip: 1, anim: 'Swim' },
  irrawaddy: { len: 2.3, head: [1, 0], pose: true, rot: [0, 0, -Math.PI / 2] },
  // the reef (21 Dec): an artist's clownfish, butterflyfish and manta, an underwater scan of a living boulder star coral, a scanned rock with anemones
  clownfish: { len: 0.1, head: [0, 1] }, butterfly_lined: { len: 0.2, head: [-1, 0] }, manta: { len: 5, head: [0, -1] },
  bouldercoral: { len: 1.6 }, anemone_pink: { len: 0.8 }, braincoral2: { len: 1.2 }, lettucecoral: { len: 1.6 }, starcoral: { len: 1.8 },
  seakrait: { len: 1.3, head: [0, 1], clip: 1 },
  // the wreck site: real underwater scans by maritime archaeologists (the Dalarö wreck, Sweden; a cannon of the Klein Hollandia, England)
  dalarowreck: { len: 24 }, dutchcannon: { len: 4.5 }, walrus: { len: 3.0, head: [-0.55, 0.85], double: true }, hammerhead: { len: 3.5, head: [0, 1], clip: 1 },
};
for (const n of ['emperor', 'narwhal', 'beluga', 'walrus']) SCAN[n + '_far'] = { ...SCAN[n] }; // lighter copies (meshoptimizer, about a fifth of the triangles) for animals seen far off above the waves
let GL = null; const CACHE = {};
// lighter copies (about a quarter of the triangles, made with gltfpack) for the Quest and phones
const LIGHT = new Set(['parrotfish', 'puffer', 'octopus', 'sponge', 'starfish', 'crab', 'halibut', 'turban', 'squid', 'lanternfish', 'brittlestar', 'seaturtle', 'shark', 'dolphin', 'whale']);
let QUALITY = 2; export const setQuality = (q) => { QUALITY = q; };
export const BASE = new URL('../', import.meta.url).href;
export function loadScan(name) {
  if (!CACHE[name]) { GL ||= new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    CACHE[name] = GL.loadAsync(BASE + 'models/' + name + (QUALITY < 2 && LIGHT.has(name) ? '_q' : '') + '.glb').then((g) => { g.scene.traverse((o) => { if (o.geometry) o.geometry.userData.keep = true; }); return g; }); } // kept for the next visit
  return CACHE[name];
}
export const preload = (names) => Promise.all(names.map((n) => loadScan(n).catch((e) => { console.warn('scan', n, e); return null; })));

const ang = (x, z) => Math.atan2(-z, x);
const BOX = new Map(), UP = new THREE.Vector3(0, 1, 0);
// a holder (Group) that gets the real scan when it has loaded, sized, centred, facing +X (o.face to turn), sitting on y=0
// (o.centreY: centred on y=0 instead). o: k (extra scale), motion options for the material (swim / sway / pulse), play (clip)
export function scan(name, o = {}) {
  const hold = new THREE.Group(); hold.name = 'scan-' + name; const S = SCAN[name] || {};
  hold.userData.mixer = null; hold.userData.ready = false; hold.userData.mats = [];
  hold.tick = (dt) => {
    if (hold.userData.mixer) hold.userData.mixer.update(dt * (hold.userData.speed ?? 1));
    for (const m of hold.userData.mats) { const u = m.userData.u; if (u) u.uPh.value += dt * Math.PI * 2 * (m.userData.rate || 1) * (hold.userData.beat ?? 1); }
  };
  loadScan(name).then((g) => {
    if (hold.userData.dead) return; // the dive site was left before the scan arrived
    let skinned = false; g.scene.traverse((m) => { if (m.isSkinnedMesh) skinned = true; });
    const m = skinned ? skClone(g.scene) : g.scene.clone(true);
    const turn = new THREE.Group(); turn.add(m);
    if (S.clip && o.play !== false && g.animations.length) {
      const mx = new THREE.AnimationMixer(m); const a = mx.clipAction((S.anim && g.animations.find((c) => c.name === S.anim)) || g.animations[0]); a.play(); a.time = Math.random() * a.getClip().duration; hold.userData.mixer = mx; mx.update(0);
    }
    if (S.pose) m.traverse((x) => { if (x.isSkinnedMesh) x.skeleton.pose(); });
    if (S.rot) m.rotation.set(...S.rot); // a model saved standing on end
    const head = S.head || [1, 0], face = o.face || [1, 0], th = ang(face[0], face[1]) - ang(head[0], head[1]);
    let b0 = BOX.get(name); if (!b0) { turn.updateMatrixWorld(true); b0 = new THREE.Box3().setFromObject(turn, true); BOX.set(name, b0); }
    const s = b0.getSize(new THREE.Vector3()), want = o.h ?? S.h, len = o.len ?? S.len;
    const k = (want ? want / Math.max(1e-6, s.y) : len ? len / Math.max(1e-6, s.x, s.z) : 1) * (o.k ?? 1);
    const c = b0.getCenter(new THREE.Vector3()).applyAxisAngle(UP, th).multiplyScalar(k);
    turn.rotation.y = th; turn.scale.setScalar(k); turn.position.set(-c.x, o.centreY ? -c.y : -b0.min.y * k, -c.z);
    // swimming: the wave runs along the body axis in the file's own frame
    let mo = {};
    if (o.motion === 'swim') {
      const ax = new THREE.Vector3(head[0], 0, head[1]).normalize(); const cc = b0.getCenter(new THREE.Vector3());
      const half = (Math.abs(ax.x) * s.x + Math.abs(ax.z) * s.z) / 2;
      mo = { motion: 'swim', axis: [ax.x, 0, ax.z], sideAx: [-ax.z, 0, ax.x], centre: [cc.x, cc.y, cc.z], half, amp: o.amp ?? 0.1, k: o.k2 ?? 3 };
    } else if (o.motion === 'flap') { // rays: the wings beat up and down, more towards their tips
      const ax = new THREE.Vector3(head[0], 0, head[1]).normalize(), sd = new THREE.Vector3(-ax.z, 0, ax.x), cc = b0.getCenter(new THREE.Vector3());
      mo = { motion: 'flap', axis: [ax.x, 0, ax.z], sideAx: [sd.x, 0, sd.z], centre: [cc.x, cc.y, cc.z], half: (Math.abs(sd.x) * s.x + Math.abs(sd.z) * s.z) / 2, amp: o.amp ?? 0.3 };
    } else if (o.motion === 'pulse') {
      mo = { motion: 'pulse', centre: [0, b0.min.y, 0], half: s.y, amp: o.amp ?? 0.18 };
    } else if (o.motion === 'sway') {
      mo = { motion: 'sway', centre: [0, b0.min.y, 0], half: s.y, amp: o.amp ?? 0.05 };
    }
    uwize(m, { ...mo, caus: o.caus ?? 0.5, transparent: o.transparent, opacity: o.opacity, double: o.double ?? S.double, emissive: o.emissive, glow: o.glow, depthWrite: o.depthWrite });
    m.traverse((x) => { if (x.isMesh) for (const mt of [].concat(x.material)) { if (o.rate) mt.userData.rate = o.rate; if (!hold.userData.mats.includes(mt)) hold.userData.mats.push(mt); } });
    hold.add(turn); hold.userData.model = m; hold.userData.size = s.clone().multiplyScalar(k); hold.userData.ready = true;
    if (o.onLoad) o.onLoad(hold, m);
  }).catch((e) => console.warn('scan', name, e));
  return hold;
}

// many copies of one (unskinned) scan as one draw: corals, sponges, starfish. Returns an InstancedMesh per part of the
// scan (usually one). place(i) → { p: Vector3, s: size multiplier, ry: turn, tint: Color? }
export async function scanInstances(name, count, place, o = {}) {
  const g = await loadScan(name); const S = SCAN[name] || {};
  const root = g.scene.clone(true); root.updateMatrixWorld(true);
  const b0 = new THREE.Box3().setFromObject(root, true); const s = b0.getSize(new THREE.Vector3());
  const k = (o.h ?? S.h) ? (o.h ?? S.h) / s.y : (o.len ?? S.len ?? 1) / Math.max(s.x, s.z);
  const c = b0.getCenter(new THREE.Vector3());
  const fix = new THREE.Matrix4().makeScale(k, k, k).multiply(new THREE.Matrix4().makeTranslation(-c.x, -b0.min.y + (o.sink ?? 0) * s.y, -c.z));
  const out = new THREE.Group(); out.name = 'inst-' + name;
  const meshes = []; root.traverse((x) => { if (x.isMesh) meshes.push(x); });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), SC = new THREE.Vector3(), E = new THREE.Euler();
  const items = Array.from({ length: count }, (_, i) => place(i));
  // split into patches of ground (12 m) so the headset only draws the patches in view
  const cells = new Map(); items.forEach((it, i) => { const k = Math.floor(it.p.x / (o.chunk || 12)) + ',' + Math.floor(it.p.z / (o.chunk || 12)); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(it); });
  for (const mesh of meshes) {
    // the scans are stored quantised (16-bit, scaled by their node): turn them into plain floats before moving them,
    // or the numbers are clipped and the coral shrinks to nothing
    const geo = dequantise(mesh.geometry.clone()); geo.userData.keep = false; /* this copy belongs to the site, not the cache */ geo.applyMatrix4(mesh.matrixWorld); geo.applyMatrix4(fix);
    const om = mesh.material; const mat = uwMat({ map: om.map || null, color: om.color ? om.color.getHex() : 0xffffff, caus: o.caus ?? 0.7, motion: o.motion, amp: o.amp, centre: [0, 0, 0], half: (o.h ?? S.h ?? 0.5) });
    if (om.map) om.map.anisotropy = 4;
    for (const list of cells.values()) {
      const im = new THREE.InstancedMesh(geo, mat, list.length); im.name = name;
      list.forEach((it, i) => {
        E.set(it.rx || 0, it.ry || 0, it.rz || 0); Q.setFromEuler(E); SC.setScalar(it.s ?? 1); if (it.sy) SC.y *= it.sy;
        M.compose(it.p, Q, SC); im.setMatrixAt(i, M); if (it.tint) im.setColorAt(i, it.tint);
      });
      im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.computeBoundingSphere(); out.add(im);
    }
  }
  out.userData.items = items;
  return out;
}

// a fish school drawn with a scanned fish: the scan's shape (head +X, centred, len long) and texture, made once and kept
const SG = {};
export function schoolGeo(name, len) {
  return (SG[name + ':' + len] ||= loadScan(name).then((g) => {
    const S = SCAN[name] || {}, root = g.scene.clone(true); root.updateMatrixWorld(true); const parts = []; let map = null;
    root.traverse((x) => { if (!x.isMesh) return; const geo = dequantise(x.geometry.clone()); geo.applyMatrix4(x.matrixWorld);
      for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k);
      if (!geo.attributes.uv || !geo.attributes.normal) return; parts.push(geo.index ? geo.toNonIndexed() : geo); map ||= [].concat(x.material)[0]?.map || null; });
    if (!parts.length) throw new Error('empty school geo: ' + name);
    const geo = mergeGeometries(parts); if (!geo) throw new Error('school geo does not merge: ' + name); const head = S.head || [1, 0]; geo.rotateY(-ang(head[0], head[1]));
    geo.computeBoundingBox(); const b = geo.boundingBox, c = b.getCenter(new THREE.Vector3()); geo.translate(-c.x, -c.y, -c.z);
    const k = len / Math.max(1e-6, b.max.x - b.min.x); geo.scale(k, k, k); geo.computeBoundingSphere(); geo.userData.keep = true;
    return { geo, map };
  }));
}
// swap a school's drawn fish for the scan once it has loaded (the school keeps swimming meanwhile)
export function upgradeSchool(sc, name, len) {
  schoolGeo(name, len).then(({ geo, map }) => {
    if (sc.dead || !sc.mesh || sc.mesh.userData.dead) return; // the site was left before the scan arrived
    const old = sc.mesh.geometry; sc.mesh.geometry = geo;
    if (old && old !== geo && !old.userData.keep) old.dispose(); // the drawn fish it replaces
    if (map) { sc.mat.map = map; sc.mat.needsUpdate = true; }
  }).catch((e) => console.warn('school scan', name, e));
}

export function dequantise(geo) {
  for (const k of Object.keys(geo.attributes)) {
    const a = geo.attributes[k]; if (a.array instanceof Float32Array && !a.isInterleavedBufferAttribute && !a.normalized) continue;
    const n = a.count, sz = a.itemSize, out = new Float32Array(n * sz), get = [(i) => a.getX(i), (i) => a.getY(i), (i) => a.getZ(i), (i) => a.getW(i)];
    for (let i = 0; i < n; i++) for (let j = 0; j < sz; j++) out[i * sz + j] = get[j](i);
    geo.setAttribute(k, new THREE.BufferAttribute(out, sz));
  }
  return geo;
}
