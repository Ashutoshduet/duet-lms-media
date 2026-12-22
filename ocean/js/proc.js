// DUET Ocean Lab 360 · things made in code: the sea floor, rocks, corals, plants, and the animals for which no open-licence
// scan exists (whale shark, manta ray, dugong, clownfish, schooling fish, deep-sea animals). Shapes follow the real
// animals' proportions; colours and patterns are painted from reference photos (described in devtools/OCEAN.md).
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { uwMat } from './water.js';

export const TAU = Math.PI * 2;
export function rng(seed = 1) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ----------------------------------------------------------------------------- noise
const P = new Uint8Array(512); { const r = rng(7); const p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) P[i] = p[i & 255]; }
const grad = (h, x, y, z) => { const u = h < 8 ? x : y, v = h < 4 ? y : h === 12 || h === 14 ? x : z; return ((h & 1) ? -u : u) + ((h & 2) ? -v : v); };
const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
export function noise3(x, y, z) {
  const X = Math.floor(x) & 255, Y = Math.floor(y) & 255, Z = Math.floor(z) & 255; x -= Math.floor(x); y -= Math.floor(y); z -= Math.floor(z);
  const u = fade(x), v = fade(y), w = fade(z); const A = P[X] + Y, AA = P[A] + Z, AB = P[A + 1] + Z, B = P[X + 1] + Y, BA = P[B] + Z, BB = P[B + 1] + Z;
  return lerp(lerp(lerp(grad(P[AA] & 15, x, y, z), grad(P[BA] & 15, x - 1, y, z), u), lerp(grad(P[AB] & 15, x, y - 1, z), grad(P[BB] & 15, x - 1, y - 1, z), u), v),
    lerp(lerp(grad(P[AA + 1] & 15, x, y, z - 1), grad(P[BA + 1] & 15, x - 1, y, z - 1), u), lerp(grad(P[AB + 1] & 15, x, y - 1, z - 1), grad(P[BB + 1] & 15, x - 1, y - 1, z - 1), u), v), w);
}
export const fbm = (x, y, z, o = 4) => { let a = 0, f = 1, m = 0.5; for (let i = 0; i < o; i++) { a += noise3(x * f, y * f, z * f) * m; f *= 2.03; m *= 0.5; } return a; };

// ----------------------------------------------------------------------------- canvas textures
export function canvasTex(w, h, paint, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); paint(x, w, h);
  if (o.fan) { // cut-out leaves: the colour runs out past the edges (no dark fringe when filtered), alpha from the drawing
    const im = x.getImageData(0, 0, w, h).data, d = new Uint8Array(w * h * 4);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const s = ((h - 1 - j) * w + i) * 4, t = (j * w + i) * 4; d[t] = d[t + 1] = d[t + 2] = 235; d[t + 3] = im[s + 3]; }
    const t = new THREE.DataTexture(d, w, h); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = o.data ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = 4;
  if (o.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...o.repeat); }
  return t;
}
// a normal map from a height function h(u, v) on a tiling square
export function normalTex(N, h, strength = 2, repeat) {
  return canvasTex(N, N, (x) => {
    const H = new Float32Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) H[j * N + i] = h(i / N, j / N);
    const im = x.createImageData(N, N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const dx = (H[j * N + ((i + 1) % N)] - H[j * N + ((i - 1 + N) % N)]) * strength, dy = (H[((j + 1) % N) * N + i] - H[((j - 1 + N) % N) * N + i]) * strength;
      const l = Math.hypot(dx, dy, 1), k = (j * N + i) * 4; im.data[k] = (-dx / l * 0.5 + 0.5) * 255; im.data[k + 1] = (dy / l * 0.5 + 0.5) * 255; im.data[k + 2] = (1 / l * 0.5 + 0.5) * 255; im.data[k + 3] = 255;
    }
    x.putImageData(im, 0, 0);
  }, { data: true, repeat });
}
const tileNoise = (u, v, f, z = 0) => { // tiling noise on the square (4D torus trick, cheap version: blend of shifted copies)
  const a = noise3(u * f, v * f, z), b = noise3((u - 1) * f, v * f, z), c = noise3(u * f, (v - 1) * f, z), d = noise3((u - 1) * f, (v - 1) * f, z);
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
};

// sand ripples (the wave-made ridges on a sandy floor), as a normal map
let RIPPLE = null;
export const rippleNormal = () => RIPPLE || (RIPPLE = keepT(normalTex(256, (u, v) => {
  const w = tileNoise(u, v, 3) * 0.6; const r = Math.sin((u * 7 + w) * TAU) ; return Math.pow(0.5 + 0.5 * r, 1.6) * 0.8 + tileNoise(u, v, 24, 3) * 0.25;
}, 3.2, [3, 3])));
function keepT(t) { t.userData.keep = true; return t; }

// ----------------------------------------------------------------------------- the sea floor
// size: metres square; height(x, z) gives the floor height; returns { mesh, height }
export function seabed({ size = 160, seg = 128, height, map, tint = 0xffffff, ripple = 1, repeat = 22, blend, map2, normal2, map2Rep = 1, normal, tri, ao }) {
  const g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)));
  g.computeVertexNormals();
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * repeat, uv.getY(i) * repeat);
  // the ripples use a second, finer repeat: put them in the normal map at the same uv (the sand map repeats the same)
  if (blend) { const b = new Float32Array(p.count); for (let i = 0; i < p.count; i++) b[i] = blend(p.getX(i), p.getZ(i), p.getY(i)); g.setAttribute('blend', new THREE.BufferAttribute(b, 1)); }
  if (ao) { const c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const k = ao(p.getX(i), p.getZ(i), p.getY(i)); c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = k; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
  const nm = normal || (ripple ? rippleNormal() : null);
  const m = new THREE.Mesh(g, uwMat({ vertexColors: !!ao, map, color: tint, normalMap: nm, normalScale: ripple * 0.6, caus: 1, map2: blend ? map2 : null, normalMap2: normal2, map2Rep, tri: blend ? tri : 0 }));
  m.name = 'seabed'; m.renderOrder = 1;
  return { mesh: m, height };
}

// ----------------------------------------------------------------------------- rocks (reef rock, boulders)
// the dive's ground textures, made once and kept for every visit (they took seconds to paint each time)
const DEEPT = {};
export function deepTex(k) {
  if (DEEPT[k]) return DEEPT[k];
  let t;
  if (k === 'rock') t = rockTex('deep', 9);
  else if (k === 'rock10') { t = deepTex('rock').clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 10); t.needsUpdate = true; }
  else t = canvasTex(256, 256, (x, W, H) => { const im = x.createImageData(W, H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const u = i / W, v = j / H; const n = (tileNoise(u, v, 5) * 0.6 + tileNoise(u, v, 16, 2) * 0.3) * 0.5 + 0.5, q = (j * W + i) * 4; const c = 70 + n * 50; im.data[q] = c; im.data[q + 1] = c * 0.92; im.data[q + 2] = c * 0.8; im.data[q + 3] = 255; } x.putImageData(im, 0, 0); }, { repeat: [8, 8] });
  t.userData.keep = true; return (DEEPT[k] = t);
}
export function rockTex(kind = 'reef', seed = 3) {
  return canvasTex(512, 512, (x, W, H) => {
    const im = x.createImageData(W, H), r = rng(seed);
    const base = kind === 'reef' ? [[92, 84, 76], [120, 98, 104], [70, 88, 60], [150, 128, 112]] : kind === 'deep' ? [[52, 46, 42], [38, 34, 32], [70, 62, 54], [30, 28, 28]] : [[96, 92, 86], [70, 68, 64], [120, 114, 104], [84, 80, 72]];
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const u = i / W, v = j / H; const n1 = tileNoise(u, v, 6) * 0.5 + 0.5, n2 = tileNoise(u, v, 20, 2) * 0.5 + 0.5, n3 = tileNoise(u, v, 60, 5) * 0.5 + 0.5;
      let c = base[0].map((b, k) => lerp(b, base[3][k], n2));
      if (kind === 'reef') { // pink coralline algae crusts and green turf algae patches
        const pink = smooth(0.58, 0.68, n1), green = smooth(0.62, 0.72, tileNoise(u, v, 9, 7) * 0.5 + 0.5);
        c = c.map((b, k) => lerp(b, base[1][k] * 1.25, pink)); c = c.map((b, k) => lerp(b, base[2][k], green * 0.8));
      }
      const pits = n3 < 0.3 ? 0.65 : 1; const k = (j * W + i) * 4;
      im.data[k] = c[0] * pits * (0.85 + n3 * 0.3); im.data[k + 1] = c[1] * pits * (0.85 + n3 * 0.3); im.data[k + 2] = c[2] * pits * (0.85 + n3 * 0.3); im.data[k + 3] = 255;
    }
    x.putImageData(im, 0, 0);
    if (kind === 'reef') for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(${200 + r() * 55},${180 + r() * 60},${170 + r() * 40},${0.25 + r() * 0.3})`; x.beginPath(); x.arc(r() * W, r() * H, 1 + r() * 3, 0, TAU); x.fill(); }
  }, { repeat: [1, 1] });
}
// a lumpy boulder: an icosphere pushed out by noise, flattened at the base
export function rockGeo(seed = 1, detail = 3, rough = 0.35, flat = 0.55) {
  // smooth (shared) vertices, so the boulder is lit as one round lump and not as flat facets
  let g = new THREE.IcosahedronGeometry(1, detail); g.deleteAttribute('normal'); g.deleteAttribute('uv'); g = mergeVertices(g);
  const p = g.attributes.position, v = new THREE.Vector3(); const o = seed * 13.7; const pit = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const n = fbm(v.x * 1.3 + o, v.y * 1.3, v.z * 1.3 - o, 4); const d = 1 + n * rough * 2 + fbm(v.x * 5 + o, v.y * 5, v.z * 5, 2) * rough * 0.35;
    v.multiplyScalar(d); if (v.y < 0) v.y *= flat * 0.5; v.y *= flat * 1.3; p.setXYZ(i, v.x, v.y, v.z); pit[i] = n;
  }
  g.computeVertexNormals();
  // baked shade: the underside and the hollows get much less light (40–65% darker in the deepest cracks)
  const col = new Float32Array(p.count * 3), hTop = flat * 1.3 * (1 + rough);
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / hTop; const k = (0.38 + 0.62 * smooth(-0.25, 0.75, y)) * (1 - 0.5 * smooth(0.0, -0.35, pit[i])); col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = k; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  // uv from a box projection (rocks are seen from all sides)
  const n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const k = i * 2; if (ay > ax && ay > az) { uv[k] = x * 0.5; uv[k + 1] = z * 0.5; } else if (ax > az) { uv[k] = z * 0.5; uv[k + 1] = y * 0.5; } else { uv[k] = x * 0.5; uv[k + 1] = y * 0.5; } }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

// ----------------------------------------------------------------------------- a fish body, made of rings along its length
// st: [[s, halfWidth, halfHeight, centreY]] from tail (s = 0) to snout (s = 1), length L. Fins added flat. UV: u along the body,
// v round it (0.5 on the back). The fin strip of the texture is v 0.92..1.
const FV0 = 0.9;
function loftBody(st, L, N = 10, along = 18) {
  const pos = [], uv = [], idx = [];
  // resample the stations smoothly
  const at = (s) => { for (let i = 0; i < st.length - 1; i++) if (s <= st[i + 1][0]) { const k = (s - st[i][0]) / (st[i + 1][0] - st[i][0]); const e = 0.5 - 0.5 * Math.cos(k * Math.PI); return st[i].map((x, j) => lerp(x, st[i + 1][j], e)); } return st[st.length - 1]; };
  for (let a = 0; a <= along; a++) {
    const s = a / along, [, w, h, yc] = at(s);
    for (let r = 0; r <= N; r++) { const th = (r / N) * TAU - Math.PI / 2; // start at the belly
      pos.push((s - 0.5) * L, yc + Math.sin(th) * h, Math.cos(th) * w); uv.push(s, (r / N) * FV0); }
  }
  for (let a = 0; a < along; a++) for (let r = 0; r < N; r++) { const i0 = a * (N + 1) + r, i1 = i0 + N + 1; idx.push(i0, i1, i0 + 1, i1, i1 + 1, i0 + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  g.computeVertexNormals(); return g;
}
// a flat fin from an outline [[x, y]] (metres, in the body's side plane z = zc), uv into the fin strip
function finGeo(outline, zc = 0, tilt = null) {
  const sh = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y))); const g = new THREE.ShapeGeometry(sh);
  const p = g.attributes.position, uv = g.attributes.uv; const xs = outline.map((q) => q[0]), ys = outline.map((q) => q[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  for (let i = 0; i < p.count; i++) { p.setZ(i, zc); uv.setXY(i, (p.getX(i) - x0) / Math.max(1e-6, x1 - x0), FV0 + 0.02 + 0.06 * (p.getY(i) - y0) / Math.max(1e-6, y1 - y0)); }
  if (tilt) g.applyMatrix4(tilt); g.computeVertexNormals(); return g.toNonIndexed();
}
const ensure = (g) => { if (!g.index) return g; return g; };
// kind: 'slim' (sardine, fusilier), 'deep' (anthias, tang, damsel), 'clown', 'tang'; L metres. Head at +x.
export function fishGeo(kind = 'slim', L = 0.2, o = {}) {
  const D = { slim: 0.1, deep: 0.17, clown: 0.16, tang: 0.26, round: 0.2, eel: 0.05, barra: 0.075, jack: 0.17, tuna: 0.13, pomfret: 0.3, hilsa: 0.14, remora: 0.06 }[kind] ?? 0.12; // half body depth / length
  const W = { slim: 0.055, deep: 0.06, clown: 0.07, tang: 0.05, round: 0.11, eel: 0.04, barra: 0.045, jack: 0.06, tuna: 0.085, pomfret: 0.05, hilsa: 0.05, remora: 0.05 }[kind] ?? 0.06;
  const H = D * L, Wd = W * L;
  const st = [[0, Wd * 0.12, H * 0.2, 0], [0.12, Wd * 0.25, H * 0.32, 0], [0.35, Wd * 0.8, H * 0.82, 0], [0.6, Wd, H, H * 0.03], [0.82, Wd * 0.85, H * 0.82, 0], [0.95, Wd * 0.45, H * 0.45, -H * 0.05], [1, Wd * 0.05, H * 0.08, -H * 0.1]];
  const parts = [loftBody(st, L, o.N ?? 10, o.along ?? 16)];
  const t0 = -0.5 * L; // tail end
  const fork = { slim: 0.6, clown: 0.0, tang: 0.25, jack: 0.75, tuna: 0.8, pomfret: 0.7, hilsa: 0.65, remora: 0.3 }[kind] ?? 0.4;
  const tl = (kind === 'tang' ? 0.2 : kind === 'tuna' ? 0.2 : kind === 'pomfret' ? 0.2 : 0.24) * L, th = (kind === 'clown' ? 0.42 : kind === 'tuna' ? 0.95 : kind === 'jack' ? 0.7 : kind === 'pomfret' ? 0.45 : 0.55) * H * 2;
  const tail = [[t0 + 0.02 * L, 0.03 * H], [t0 - tl, th * 0.55], [t0 - tl * (1 - fork * 0.55), 0], [t0 - tl, -th * 0.55], [t0 + 0.02 * L, -0.03 * H]];
  if (kind === 'clown') tail.splice(2, 1, [t0 - tl * 1.05, th * 0.2], [t0 - tl * 1.08, 0], [t0 - tl * 1.05, -th * 0.2]);
  parts.push(finGeo(tail));
  // dorsal and anal fins
  const dTop = H * 0.95; if (kind !== 'eel') {
    parts.push(finGeo([[-0.25 * L, dTop * 0.7], [-0.1 * L, dTop + H * (kind === 'tang' ? 0.25 : kind === 'deep' ? 0.5 : 0.35)], [0.18 * L, dTop + H * 0.2], [0.22 * L, dTop * 0.95]]));
    if (!o.cheap) parts.push(finGeo([[-0.3 * L, -dTop * 0.6], [-0.18 * L, -dTop - H * 0.3], [0.0, -dTop * 0.85]]));
  }
  // pectoral fins, angled out from the sides
  const pect = (side) => finGeo([[0.12 * L, 0], [0.02 * L, H * 0.25], [-0.04 * L, H * 0.15], [0.0, -H * 0.15]], 0, new THREE.Matrix4().makeRotationX(side * 1.1).premultiply(new THREE.Matrix4().makeTranslation(0, -H * 0.15, side * Wd * 0.9)));
  if (!o.cheap) parts.push(pect(1), pect(-1));
  if (o.extra) parts.push(...o.extra(L, H, Wd));
  const g = mergeGeometries(parts.map((x) => x.index ? x.toNonIndexed() : x)); g.computeBoundingBox(); return g;
}

// a shark drawn with few triangles, for a big group seen at a distance (the close ones are scans): a long body, a tall back
// fin, a tail with a longer top lobe, wide side fins. hammer: the wide flat head of a hammerhead.
export function sharkGeo(L = 1.8, o = {}) {
  const H = 0.1 * L, Wd = 0.085 * L;
  const st = [[0, Wd * 0.1, H * 0.15, H * 0.1], [0.15, Wd * 0.3, H * 0.4, H * 0.05], [0.45, Wd * 0.85, H * 0.9, 0], [0.62, Wd, H, 0], [0.82, Wd * 0.8, H * 0.8, -H * 0.05], [0.95, Wd * 0.4, H * 0.42, -H * 0.12], [1, Wd * 0.05, H * 0.08, -H * 0.18]];
  const parts = [loftBody(st, L, o.N ?? 8, o.along ?? 10)];
  const t0 = -0.5 * L;
  parts.push(finGeo([[t0 + 0.03 * L, H * 0.12], [t0 - 0.2 * L, H * 2.3], [t0 - 0.17 * L, H * 1.9], [t0 - 0.02 * L, -H * 0.05], [t0 - 0.09 * L, -H * 1.0], [t0 + 0.02 * L, -H * 0.2]])); // tail, top lobe longer
  parts.push(finGeo([[0.12 * L, H * 0.85], [-0.02 * L, H * 2.3], [-0.06 * L, H * 2.2], [-0.04 * L, H * 0.8]])); // first back fin
  parts.push(finGeo([[-0.28 * L, H * 0.55], [-0.33 * L, H * 0.95], [-0.36 * L, H * 0.45]])); // second back fin
  const pect = (side) => finGeo([[0.22 * L, 0], [0.08 * L, -H * 0.2], [-0.04 * L, -H * 1.6], [0.12 * L, -H * 0.9]], 0, new THREE.Matrix4().makeRotationX(side * 1.25).premultiply(new THREE.Matrix4().makeTranslation(0, -H * 0.45, side * Wd * 0.7)));
  parts.push(pect(1), pect(-1));
  if (o.hammer) { const hm = new THREE.BoxGeometry(L * 0.06, H * 0.35, L * 0.3, 1, 1, 2); hm.translate(L * 0.47, H * 0.08, 0); setUV(hm, 0.97, FV0 * 0.45); parts.push(hm.toNonIndexed()); }
  const g = mergeGeometries(parts.map((x) => x.index ? x.toNonIndexed() : x)); g.computeBoundingBox(); return g;
}
// schooling bannerfish: a deep butterflyfish body with a long white streamer trailing from the back fin
export function bannerGeo(L = 0.18, o = {}) { return fishGeo('deep', L, { ...o, extra: (L, H) => [finGeo([[0.1 * L, H * 1.05], [-0.05 * L, H * 3.4], [-0.32 * L, H * 3.9], [-0.1 * L, H * 2.6], [-0.08 * L, H * 1.0]])] }); }
// flyingfish: a slim body with huge side fins spread like wings
export function flyingGeo(L = 0.28, o = {}) { return fishGeo('slim', L, { ...o, cheap: true, extra: (L, H, Wd) => [1, -1].map((sd) => finGeo([[0.18 * L, 0], [0.05 * L, H * 0.3], [-0.25 * L, H * 4.2], [-0.32 * L, H * 3.4], [-0.02 * L, -H * 0.1]], 0, new THREE.Matrix4().makeRotationX(sd * Math.PI / 2 * 0.92).premultiply(new THREE.Matrix4().makeTranslation(0, H * 0.25, sd * Wd)))) }); }
// blue whale: the biggest animal that has ever lived. Long and slim, a broad flat head, a small back fin far back, level flukes.
export function blueWhaleGeo(L = 24) {
  const k = L * 0.1, st = [[0, 0.04, 0.07, 0], [0.12, 0.12, 0.22, 0.01], [0.3, 0.42, 0.45, 0], [0.5, 0.6, 0.6, 0], [0.7, 0.65, 0.6, 0], [0.85, 0.66, 0.48, -0.03], [0.95, 0.56, 0.28, -0.06], [1, 0.4, 0.1, -0.08]].map(([s, w, h, y]) => [s, w * k, h * k, y * k]);
  const parts = [loftBody(st, L, 14, 24)], t0 = -0.5 * L, H = 0.45 * k;
  const fl = finGeo([[t0 + 0.03 * L, 0], [t0 - 0.02 * L, 0.06 * L], [t0 - 0.09 * L, 0.125 * L], [t0 - 0.075 * L, 0.07 * L], [t0 - 0.06 * L, 0], [t0 - 0.075 * L, -0.07 * L], [t0 - 0.09 * L, -0.125 * L], [t0 - 0.02 * L, -0.06 * L]]);
  fl.applyMatrix4(new THREE.Matrix4().makeRotationX(Math.PI / 2)); parts.push(fl); // flukes lie flat: whales beat them up and down
  parts.push(finGeo([[-0.21 * L, H * 0.92], [-0.25 * L, H * 1.22], [-0.28 * L, H * 1.2], [-0.26 * L, H * 0.88]])); // the small back fin, three quarters of the way back
  for (const sd of [-1, 1]) parts.push(finGeo([[0.3 * L, 0], [0.24 * L, 0.12 * L], [0.17 * L, 0.08 * L], [0.27 * L, 0.01 * L]], 0, new THREE.Matrix4().makeRotationX(sd * (Math.PI / 2 + 0.35)).premultiply(new THREE.Matrix4().makeTranslation(0, -0.35 * k, sd * 0.55 * k)))); // flippers about 3 m long, angled out and down
  const g = mergeGeometries(parts.map((x) => x.index ? x.toNonIndexed() : x)); g.computeBoundingBox(); return g;
}
export function blueWhaleTex() { return canvasTex(1024, 256, (x, W, H) => { const BH = H * FV0; const g = x.createLinearGradient(0, 0, 0, BH);
  g.addColorStop(0, '#b8c4cc'); g.addColorStop(0.2, '#8a9aa8'); g.addColorStop(0.4, '#5a6e82'); g.addColorStop(0.5, '#4e6276'); g.addColorStop(0.6, '#5a6e82'); g.addColorStop(0.8, '#8a9aa8'); g.addColorStop(1, '#b8c4cc'); x.fillStyle = g; x.fillRect(0, 0, W, BH);
  const r = rng(91); for (let i = 0; i < 2600; i++) { const v = r(); x.fillStyle = `rgba(${r() < 0.5 ? '200,212,220' : '40,54,66'},${0.12 + r() * 0.22})`; x.beginPath(); x.ellipse(r() * W, BH * v, 2 + r() * 7, 1.5 + r() * 4, 0, 0, TAU); x.fill(); } // the mottled "blue" skin
  x.strokeStyle = 'rgba(70,82,92,0.5)'; x.lineWidth = 1.2; for (let i = 0; i < 14; i++) for (const [a, b] of [[0, 0.14], [0.86, 1]]) { const v = a + (b - a) * (i / 13); x.beginPath(); x.moveTo(W * 0.6, BH * v); x.lineTo(W * 0.99, BH * v); x.stroke(); } // the throat grooves that stretch when it gulps
  x.fillStyle = '#5a6e82'; x.fillRect(0, BH, W, H - BH); }); }
// giant oarfish: a long silver ribbon with a red fin all along its back and a red crest on its head
export function oarfishGeo(L = 7) {
  const st = [[0, 0.002, 0.01, 0], [0.3, 0.006, 0.03, 0], [0.7, 0.009, 0.045, 0], [0.92, 0.01, 0.05, 0], [1, 0.006, 0.025, -0.005]].map(([s, w, h, y]) => [s, w * L, h * L, y * L]);
  const parts = [loftBody(st, L, 6, 40)];
  const fin = []; for (let i = 0; i <= 20; i++) { const s = i / 20; fin.push([(s - 0.5) * L * 0.96, 0.045 * L * Math.min(1, 0.4 + s) + 0.012 * L]); } for (let i = 20; i >= 0; i--) { const s = i / 20; fin.push([(s - 0.5) * L * 0.96, 0.04 * L * Math.min(1, 0.4 + s) - 0.002 * L]); }
  parts.push(finGeo(fin)); // the long red back fin
  parts.push(finGeo([[0.46 * L, 0.04 * L], [0.43 * L, 0.16 * L], [0.41 * L, 0.15 * L], [0.44 * L, 0.04 * L]]), finGeo([[0.47 * L, 0.035 * L], [0.47 * L, 0.13 * L], [0.455 * L, 0.125 * L], [0.455 * L, 0.035 * L]])); // the crest
  const g = mergeGeometries(parts.map((x) => x.index ? x.toNonIndexed() : x)); g.computeBoundingBox(); return g;
}
// largetooth sawfish: a flat shark-like ray with a long toothed saw for a snout
export function sawfishGeo(L = 5) {
  const g0 = sharkGeo(L * 0.78, { N: 10, along: 12 }); g0.scale(1, 0.7, 1.15); g0.translate(-L * 0.11, 0, 0);
  const parts = [g0], rx = L * 0.28, xs = L * 0.28;
  const saw = new THREE.BoxGeometry(rx, L * 0.012, L * 0.05); saw.translate(xs + rx / 2 - L * 0.02, 0, 0); setUV(saw, 0.97, FV0 * 0.45); parts.push(saw.toNonIndexed());
  for (let i = 0; i < 16; i++) for (const sd of [-1, 1]) { const x = xs + rx * (i / 16); const t = finGeo([[x, 0], [x + L * 0.006, L * 0.022], [x + L * 0.012, 0]]); t.rotateX(sd * Math.PI / 2); t.translate(0, 0, sd * L * 0.024); parts.push(t); } // the teeth along both edges
  const g = mergeGeometries(parts.map((x) => x.index ? x.toNonIndexed() : x)); g.computeBoundingBox(); return g;
}
// ----------------------------------------------------------------------------- new fish of the open sea (Dec 2026)
// Indo-Pacific sailfish: a slim body, a long spear of a bill and the huge blue sail of a back fin (raised when it hunts)
export function sailfishGeo(L = 2.4, o = {}) {
  return fishGeo('barra', L, { ...o, extra: (L, H, Wd) => {
    const bill = new THREE.ConeGeometry(Wd * 0.35, L * 0.22, 6, 1, true); bill.rotateZ(-Math.PI / 2); bill.translate(L * 0.5 + L * 0.1, H * 0.05, 0); setUV(bill, 0.98, 0.3);
    const sail = finGeo([[0.3 * L, H * 0.8], [0.26 * L, H * 4.6], [0.0, H * 5.0], [-0.2 * L, H * 3.4], [-0.28 * L, H * 0.9]]);
    return [bill.toNonIndexed(), sail]; } });
}
// ocean sunfish (Mola mola): a tall flat disc with a tall fin above and below and no real tail (a frilly "clavus")
export function molaGeo(L = 1.8) {
  const H = L * 0.48, Wd = L * 0.1;
  const st = [[0, Wd * 0.25, H * 0.35, 0], [0.12, Wd * 0.6, H * 0.75, 0], [0.4, Wd, H, 0], [0.75, Wd * 0.85, H * 0.95, 0], [0.92, Wd * 0.55, H * 0.85, 0], [1, Wd * 0.2, H * 0.6, 0]];
  const body = loftBody(st, L * 0.82, 10, 10); body.translate(L * 0.09, 0, 0);
  const t0 = -0.32 * L;
  const parts = [body, finGeo([[0.0, H * 0.85], [-0.12 * L, H * 2.0], [-0.24 * L, H * 1.85], [-0.2 * L, H * 0.75]]), finGeo([[0.0, -H * 0.85], [-0.12 * L, -H * 2.0], [-0.24 * L, -H * 1.85], [-0.2 * L, -H * 0.75]]),
    finGeo([[t0 + 0.02 * L, H * 0.75], [t0 - 0.06 * L, H * 0.5], [t0 - 0.08 * L, 0], [t0 - 0.06 * L, -H * 0.5], [t0 + 0.02 * L, -H * 0.75]])];
  const g = mergeGeometries(parts.map((x) => x.index ? x.toNonIndexed() : x)); g.computeBoundingBox(); return g;
}
export function molaTex() { return canvasTex(256, 160, (x, W, H) => { const BH = H * FV0; const g = x.createLinearGradient(0, 0, 0, BH); g.addColorStop(0, '#d8dcdc'); g.addColorStop(0.5, '#8a9496'); g.addColorStop(1, '#d8dcdc'); x.fillStyle = g; x.fillRect(0, 0, W, BH);
  const r = rng(77); for (let i = 0; i < 220; i++) { x.fillStyle = `rgba(${r() < 0.5 ? '240,244,244' : '90,100,104'},${0.15 + r() * 0.25})`; x.beginPath(); x.ellipse(r() * W, r() * BH, 4 + r() * 12, 3 + r() * 8, r() * 3, 0, TAU); x.fill(); }
  x.fillStyle = '#e8e0c8'; for (const vy of [0.3, 0.7]) { x.beginPath(); x.arc(W * 0.9, BH * vy, 6, 0, TAU); x.fill(); } x.fillStyle = '#0a0a0a'; for (const vy of [0.3, 0.7]) { x.beginPath(); x.arc(W * 0.9, BH * vy, 3.5, 0, TAU); x.fill(); }
  x.fillStyle = '#9aa2a4'; x.fillRect(0, BH, W, H - BH); }); }
// spinetail devil ray (Mobula mobular): a smaller cousin of the manta that swims in big groups; few triangles, as there are many
export function mobulaTex() { return canvasTex(256, 128, (x, W, H) => { const g = x.createLinearGradient(0, 0, W * 0.5, 0); g.addColorStop(0, '#0e1420'); g.addColorStop(0.42, '#22344a'); g.addColorStop(0.5, '#1a2636'); x.fillStyle = g; x.fillRect(0, 0, W * 0.5, H);
  x.fillStyle = '#0a0e16'; x.fillRect(0, 0, W * 0.06, H); x.fillRect(W * 0.44, 0, W * 0.06, H); // dark wing tips above
  const b = x.createLinearGradient(W * 0.5, 0, W, 0); b.addColorStop(0, '#5a6066'); b.addColorStop(0.12, '#eef0f0'); b.addColorStop(0.88, '#eef0f0'); b.addColorStop(1, '#5a6066'); x.fillStyle = b; x.fillRect(W * 0.5, 0, W * 0.5, H); }); }

// fish textures: drawn on the body's (u, v) – u tail→snout, v 0 belly, 0.45 back, 0.9 belly; fin strip above 0.9
export function fishTex(species) {
  return canvasTex(256, 160, (x, W, H) => {
    const BH = H * FV0; const sym = (v0, v1, col) => { x.fillStyle = col; x.fillRect(0, v0 * BH, W, (v1 - v0) * BH); x.fillRect(0, (1 - v1) * BH, W, (v1 - v0) * BH); };
    const grad = (cols) => { const g = x.createLinearGradient(0, 0, 0, BH); cols.forEach(([k, c]) => g.addColorStop(k, c)); x.fillStyle = g; x.fillRect(0, 0, W, BH); };
    const r = rng(species.length * 31);
    const S = {
      sardine: () => { grad([[0, '#e8eef0'], [0.25, '#c9d4da'], [0.4, '#5d7f93'], [0.5, '#2c4a5e'], [0.6, '#5d7f93'], [0.75, '#c9d4da'], [1, '#e8eef0']]);
        for (let i = 0; i < 7; i++) { x.fillStyle = 'rgba(20,30,40,0.55)'; x.beginPath(); x.arc(W * (0.45 + i * 0.06), BH * 0.36, 3, 0, TAU); x.arc(W * (0.45 + i * 0.06), BH * 0.64, 3, 0, TAU); x.fill(); }
        x.fillStyle = 'rgba(255,255,255,0.25)'; x.fillRect(0, BH * 0.3, W, 3); x.fillRect(0, BH * 0.7 - 3, W, 3); },
      fusilier: () => { grad([[0, '#f2f0f5'], [0.28, '#cfd6ea'], [0.36, '#3f7fd8'], [0.43, '#f3d12a'], [0.5, '#f5d52f'], [0.57, '#f3d12a'], [0.64, '#3f7fd8'], [0.72, '#cfd6ea'], [1, '#f2f0f5']]); },
      anthias: () => { grad([[0, '#ffb07a'], [0.3, '#ff8a5c'], [0.45, '#f2604a'], [0.55, '#f2604a'], [0.7, '#ff8a5c'], [1, '#ffb07a']]);
        x.strokeStyle = 'rgba(160,90,230,0.8)'; x.lineWidth = 3; x.beginPath(); x.moveTo(W * 0.78, BH * 0.36); x.lineTo(W * 0.98, BH * 0.43); x.moveTo(W * 0.78, BH * 0.64); x.lineTo(W * 0.98, BH * 0.57); x.stroke(); },
      tang: () => { grad([[0, '#1a3a86'], [0.22, '#2552b2'], [0.5, '#3a72cc'], [0.78, '#2552b2'], [1, '#1a3a86']]); // darker along the back
        for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(10,20,60,${r() * 0.18})`; x.fillRect(r() * W, r() * BH, 2, 2); } // mottling, so it is not one flat blue
        x.fillStyle = '#0b1328'; x.filter = 'blur(1.5px)'; // the black "palette" mark, with soft edges
        const blob = (vy) => { x.beginPath(); x.moveTo(W * 0.2, BH * vy); x.bezierCurveTo(W * 0.45, BH * (vy - 0.12), W * 0.8, BH * (vy - 0.05), W * 0.86, BH * vy); x.bezierCurveTo(W * 0.6, BH * (vy + 0.08), W * 0.4, BH * (vy + 0.05), W * 0.2, BH * vy); x.fill(); };
        blob(0.36); blob(0.64); x.filter = 'none'; const tg = x.createLinearGradient(0, 0, W * 0.1, 0); tg.addColorStop(0, '#e6c21e'); tg.addColorStop(1, 'rgba(230,194,30,0)'); x.fillStyle = tg; x.fillRect(0, 0, W * 0.1, BH); },
      clown: () => { x.fillStyle = '#f2741e'; x.fillRect(0, 0, W, BH); const bar = (u, w) => { x.fillStyle = '#16130f'; x.fillRect(W * u - 3, 0, W * w + 6, BH); x.fillStyle = '#fbfbf6'; x.fillRect(W * u, 0, W * w, BH); };
        bar(0.78, 0.07); bar(0.48, 0.09); bar(0.14, 0.05); x.fillStyle = 'rgba(255,190,120,0.35)'; x.fillRect(0, 0, W, BH * 0.12); x.fillRect(0, BH * 0.88, W, BH * 0.12); },
      garibaldi: () => { grad([[0, '#ff8a1a'], [0.5, '#ff6a00'], [1, '#ff8a1a']]); },
      damsel: () => { grad([[0, '#bfe9f5'], [0.5, '#4fc4e8'], [1, '#bfe9f5']]); },
      lantern: () => { grad([[0, '#9aa6b0'], [0.3, '#5e6a74'], [0.45, '#1a222a'], [0.55, '#1a222a'], [0.7, '#5e6a74'], [1, '#9aa6b0']]); },
      shrimp: () => { grad([[0, '#f0e6dc'], [0.5, '#d8c4b4'], [1, '#f0e6dc']]); },
      snail: () => { grad([[0, '#f2d6d2'], [0.5, '#e8b8b4'], [1, '#f2d6d2']]); },
      grouper: () => { grad([[0, '#c8b49a'], [0.3, '#8a6a4a'], [0.5, '#5e4632'], [0.7, '#8a6a4a'], [1, '#c8b49a']]);
        for (let i = 0; i < 70; i++) { x.fillStyle = `rgba(${200 + r() * 40},${180 + r() * 40},${140 + r() * 30},${0.25 + r() * 0.3})`; x.beginPath(); x.ellipse(r() * W, BH * (0.15 + r() * 0.7), 4 + r() * 9, 3 + r() * 6, r() * 3, 0, TAU); x.fill(); }
        for (let i = 0; i < 160; i++) { x.fillStyle = 'rgba(40,24,14,0.35)'; x.beginPath(); x.arc(r() * W, BH * r(), 1.5 + r() * 2, 0, TAU); x.fill(); } },
      sweeper: () => { grad([[0, '#f2d2b0'], [0.3, '#d8955c'], [0.5, '#b8703c'], [0.7, '#d8955c'], [1, '#f2d2b0']]); x.fillStyle = 'rgba(255,240,220,0.3)'; x.fillRect(0, BH * 0.25, W, BH * 0.5); },
      barracuda: () => { grad([[0, '#f0f4f6'], [0.25, '#c8d4da'], [0.4, '#7a8e9a'], [0.5, '#3e5260'], [0.6, '#7a8e9a'], [0.75, '#c8d4da'], [1, '#f0f4f6']]);
        for (let i = 0; i < 18; i++) { x.fillStyle = 'rgba(30,44,54,0.5)'; const u = W * (0.12 + i * 0.045); x.beginPath(); x.moveTo(u, BH * 0.32); x.lineTo(u + 10, BH * 0.46); x.lineTo(u + 15, BH * 0.46); x.lineTo(u + 5, BH * 0.32); x.fill(); x.beginPath(); x.moveTo(u, BH * 0.68); x.lineTo(u + 10, BH * 0.54); x.lineTo(u + 15, BH * 0.54); x.lineTo(u + 5, BH * 0.68); x.fill(); } },
      moray: () => { x.fillStyle = '#6a6230'; x.fillRect(0, 0, W, BH); for (let i = 0; i < 400; i++) { x.fillStyle = r() < 0.5 ? 'rgba(30,28,10,0.6)' : 'rgba(200,190,110,0.5)'; x.beginPath(); x.arc(r() * W, r() * BH, 1.5 + r() * 3.5, 0, TAU); x.fill(); } },
      hatchet: () => { grad([[0, '#e8eef2'], [0.2, '#c8d6de'], [0.38, '#8a9aa6'], [0.47, '#202830'], [0.53, '#202830'], [0.62, '#8a9aa6'], [0.8, '#c8d6de'], [1, '#e8eef2']]);
        for (let i = 0; i < 12; i++) { x.fillStyle = '#0c1014'; x.beginPath(); x.arc(W * (0.2 + i * 0.055), BH * 0.05, 2.5, 0, TAU); x.arc(W * (0.2 + i * 0.055), BH * 0.95, 2.5, 0, TAU); x.fill(); } },
      batfish: () => { grad([[0, '#e4e6e4'], [0.5, '#b8bcbc'], [1, '#e4e6e4']]); for (const [u, w] of [[0.82, 0.05], [0.6, 0.06]]) { x.fillStyle = 'rgba(30,30,32,0.75)'; x.fillRect(W * u, 0, W * w, BH); } },
      lion: () => { x.fillStyle = '#f2e6d8'; x.fillRect(0, 0, W, BH); for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#8a1e14' : '#c84a2a'; x.fillRect(W * (0.04 + i * 0.058), 0, W * 0.03, BH); } },
      butterfly: () => { grad([[0, '#fff6c8'], [0.5, '#f5d23a'], [1, '#fff6c8']]); x.fillStyle = '#16130f'; x.fillRect(W * 0.84, 0, W * 0.05, BH); x.beginPath(); x.arc(W * 0.18, BH * 0.4, 7, 0, TAU); x.arc(W * 0.18, BH * 0.6, 7, 0, TAU); x.fill(); x.strokeStyle = 'rgba(200,140,40,0.6)'; x.lineWidth = 2; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(W * (0.3 + i * 0.05), 0); x.lineTo(W * (0.25 + i * 0.05), BH); x.stroke(); } },
      angel: () => { x.fillStyle = '#1d3a9a'; x.fillRect(0, 0, W, BH); x.strokeStyle = '#f5d02a'; x.lineWidth = 3; for (let i = 0; i < 14; i++) { x.beginPath(); x.moveTo(W * (0.1 + i * 0.05), 0); x.bezierCurveTo(W * (0.2 + i * 0.05), BH * 0.3, W * (0.15 + i * 0.05), BH * 0.7, W * (0.2 + i * 0.05), BH); x.stroke(); } x.fillStyle = '#0c1430'; x.fillRect(W * 0.86, BH * 0.2, W * 0.05, BH * 0.6); x.fillStyle = '#f5d02a'; x.fillRect(0, 0, W * 0.07, BH); },
      trigger: () => { grad([[0, '#e8e2d0'], [0.5, '#c8b890'], [1, '#e8e2d0']]); x.fillStyle = '#20283a'; x.fillRect(W * 0.35, BH * 0.38, W * 0.4, BH * 0.24); x.fillStyle = '#3a8ad8'; for (let i = 0; i < 4; i++) x.fillRect(W * (0.55 + i * 0.07), BH * 0.12, 4, BH * 0.76); x.fillStyle = '#f0a030'; x.fillRect(W * 0.9, BH * 0.42, W * 0.08, BH * 0.16); },
      idol: () => { x.fillStyle = '#f4f2ea'; x.fillRect(0, 0, W, BH); x.fillStyle = '#121212'; x.fillRect(W * 0.62, 0, W * 0.14, BH); x.fillRect(W * 0.18, 0, W * 0.16, BH); x.fillStyle = '#f2cc2a'; x.fillRect(W * 0.36, 0, W * 0.24, BH); x.fillStyle = '#f08a2a'; x.fillRect(W * 0.9, BH * 0.4, W * 0.08, BH * 0.2); },
      wrasse: () => { grad([[0, '#a8d8f0'], [0.5, '#3a7ad0'], [1, '#a8d8f0']]); x.fillStyle = '#0c0c14'; x.fillRect(0, BH * 0.44, W, BH * 0.12); },
      boxfish: () => { x.fillStyle = '#f2d21e'; x.fillRect(0, 0, W, BH); for (let i = 0; i < 90; i++) { x.fillStyle = '#111'; x.beginPath(); x.arc(r() * W, r() * BH, 2.5, 0, TAU); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(r() * W, r() * BH, 1.2, 0, TAU); x.fill(); } },
      mandarin: () => { x.fillStyle = '#1a4ab0'; x.fillRect(0, 0, W, BH); x.strokeStyle = '#f08a1a'; x.lineWidth = 5; for (let i = 0; i < 24; i++) { x.beginPath(); x.moveTo(r() * W, r() * BH); x.bezierCurveTo(r() * W, r() * BH, r() * W, r() * BH, r() * W, r() * BH); x.stroke(); } x.strokeStyle = '#2ad0a0'; x.lineWidth = 2; for (let i = 0; i < 18; i++) { x.beginPath(); x.moveTo(r() * W, r() * BH); x.lineTo(r() * W, r() * BH); x.stroke(); } },
      hammer: () => { grad([[0, '#e6e4dc'], [0.28, '#a8a69a'], [0.42, '#6a6a5e'], [0.5, '#5c5c50'], [0.58, '#6a6a5e'], [0.72, '#a8a69a'], [1, '#e6e4dc']]); }, // bronze-grey back, white belly
      bluestripe: () => { grad([[0, '#fff3c8'], [0.3, '#f5c83a'], [0.5, '#f0b828'], [0.7, '#f5c83a'], [1, '#fff3c8']]);
        x.fillStyle = '#3a7ad8'; for (const v of [0.2, 0.3, 0.4, 0.6, 0.7, 0.8]) x.fillRect(W * 0.05, BH * v - 2, W * 0.9, 3); },
      // bigeye trevally: dark blue-grey back, bright silver sides, a small dark spot on the gill cover
      trevally: () => { grad([[0, '#eef2f2'], [0.22, '#d2dade'], [0.36, '#8a9ca8'], [0.46, '#3c4e5c'], [0.54, '#3c4e5c'], [0.64, '#8a9ca8'], [0.78, '#d2dade'], [1, '#eef2f2']]);
        x.fillStyle = 'rgba(20,26,30,0.8)'; for (const vy of [0.33, 0.67]) { x.beginPath(); x.ellipse(W * 0.8, BH * vy, 5, 4, 0, 0, TAU); x.fill(); }
        x.fillStyle = 'rgba(200,190,120,0.25)'; x.fillRect(0, BH * 0.28, W * 0.25, BH * 0.44); },
      // Indian mackerel (bangda, ayala): blue-green back with rows of dark spots, a golden line, silver belly
      mackerel: () => { grad([[0, '#f2f4f2'], [0.24, '#c9d2cc'], [0.33, '#c8b45a'], [0.37, '#6f9a96'], [0.47, '#2e5a62'], [0.53, '#2e5a62'], [0.63, '#6f9a96'], [0.67, '#c8b45a'], [0.76, '#c9d2cc'], [1, '#f2f4f2']]);
        x.fillStyle = 'rgba(14,30,34,0.7)'; for (let i = 0; i < 16; i++) for (const vy of [0.42, 0.58]) { x.beginPath(); x.arc(W * (0.2 + i * 0.045), BH * vy, 2.2, 0, TAU); x.fill(); } },
      // yellowfin tuna: dark metallic blue back, a yellow band along the side, silver belly
      tuna: () => { grad([[0, '#eef0f2'], [0.2, '#c6ccd4'], [0.32, '#e8c838'], [0.36, '#6a7a96'], [0.46, '#1a2848'], [0.54, '#1a2848'], [0.64, '#6a7a96'], [0.68, '#e8c838'], [0.8, '#c6ccd4'], [1, '#eef0f2']]);
        x.fillStyle = 'rgba(255,255,255,0.22)'; for (let i = 0; i < 14; i++) { x.fillRect(W * (0.15 + i * 0.05), BH * 0.14, 2, BH * 0.14); x.fillRect(W * (0.15 + i * 0.05), BH * 0.72, 2, BH * 0.14); } },
      // sailfish: dark blue back with about 20 pale blue bars, silver belly
      sailfish: () => { grad([[0, '#eef0f2'], [0.24, '#b8c4d0'], [0.38, '#3a5a8a'], [0.47, '#14244a'], [0.53, '#14244a'], [0.62, '#3a5a8a'], [0.76, '#b8c4d0'], [1, '#eef0f2']]);
        x.fillStyle = 'rgba(140,190,240,0.55)'; for (let i = 0; i < 20; i++) { const u = W * (0.12 + i * 0.038); x.fillRect(u, BH * 0.26, 3, BH * 0.18); x.fillRect(u, BH * 0.56, 3, BH * 0.18); } },
      // hilsa (ilish): bright silver with a violet-gold sheen and a dark spot behind the gill
      hilsa: () => { grad([[0, '#f4f2f6'], [0.25, '#dcd6e6'], [0.38, '#a8a2c4'], [0.47, '#5c6a8a'], [0.53, '#5c6a8a'], [0.62, '#a8a2c4'], [0.75, '#dcd6e6'], [1, '#f4f2f6']]);
        x.fillStyle = 'rgba(30,34,50,0.7)'; for (const vy of [0.36, 0.64]) { x.beginPath(); x.arc(W * 0.76, BH * vy, 5, 0, TAU); x.fill(); }
        x.fillStyle = 'rgba(230,200,140,0.18)'; x.fillRect(0, BH * 0.3, W, BH * 0.4); },
      // silver pomfret: pale silver-grey all over, freckled with tiny dark dots
      pomfret: () => { grad([[0, '#f2f4f6'], [0.3, '#dde2e6'], [0.5, '#b6bec6'], [0.7, '#dde2e6'], [1, '#f2f4f6']]);
        for (let i = 0; i < 700; i++) { x.fillStyle = `rgba(60,70,80,${0.15 + r() * 0.3})`; x.fillRect(r() * W, r() * BH, 1.5, 1.5); } },
      // bumphead parrotfish: dark green-grey, the big forehead and beak paler
      bumphead: () => { grad([[0, '#8aa090'], [0.5, '#4e6256'], [1, '#8aa090']]); const hg = x.createLinearGradient(W * 0.78, 0, W, 0); hg.addColorStop(0, 'rgba(180,210,180,0)'); hg.addColorStop(1, 'rgba(190,220,190,0.85)'); x.fillStyle = hg; x.fillRect(W * 0.78, 0, W * 0.22, BH);
        for (let i = 0; i < 300; i++) { x.fillStyle = `rgba(20,30,24,${r() * 0.25})`; x.fillRect(r() * W, r() * BH, 3, 2); } },
      // Indo-Pacific sergeant: pale yellow-green back, silver-white sides, five black bars
      sergeant: () => { grad([[0, '#f2f4ee'], [0.3, '#e6eee0'], [0.42, '#d8e08a'], [0.5, '#c8d070'], [0.58, '#d8e08a'], [0.7, '#e6eee0'], [1, '#f2f4ee']]); x.fillStyle = 'rgba(20,22,24,0.85)'; for (let i = 0; i < 5; i++) x.fillRect(W * (0.18 + i * 0.14), 0, W * 0.05, BH); },
      // schooling bannerfish: white with two broad black bands, yellow back and tail
      bannerfish: () => { x.fillStyle = '#f4f4ee'; x.fillRect(0, 0, W, BH); x.fillStyle = '#141414'; x.fillRect(W * 0.66, 0, W * 0.12, BH); x.fillRect(W * 0.32, 0, W * 0.16, BH); x.fillStyle = '#f2d22a'; x.fillRect(0, 0, W * 0.2, BH); x.fillRect(0, BH * 0.4, W * 0.3, BH * 0.2); },
      // humphead wrasse: green-blue with dark wavy lines on the head
      napoleon: () => { grad([[0, '#5a8a7a'], [0.5, '#2e6a64'], [1, '#5a8a7a']]); x.strokeStyle = 'rgba(10,40,40,0.55)'; x.lineWidth = 2; for (let i = 0; i < 26; i++) { x.beginPath(); x.moveTo(W * (0.15 + i * 0.03), 0); x.lineTo(W * (0.13 + i * 0.03), BH); x.stroke(); }
        x.strokeStyle = 'rgba(240,200,90,0.6)'; x.lineWidth = 1.5; for (let i = 0; i < 10; i++) { x.beginPath(); x.moveTo(W * 0.82, BH * (0.1 + i * 0.08)); x.bezierCurveTo(W * 0.86, BH * (0.05 + i * 0.08), W * 0.9, BH * (0.15 + i * 0.08), W * 0.97, BH * (0.1 + i * 0.08)); x.stroke(); } },
      // yellowfin goatfish: white with a yellow stripe along the side
      goatfish: () => { grad([[0, '#f6f2ea'], [0.32, '#efe6d8'], [0.37, '#f2c830'], [0.42, '#e8dcc8'], [0.5, '#d8c8b0'], [0.58, '#e8dcc8'], [0.63, '#f2c830'], [0.68, '#efe6d8'], [1, '#f6f2ea']]); },
      // oriental sweetlips: black and white stripes along the body, yellow lips
      sweetlips: () => { x.fillStyle = '#f4f2ea'; x.fillRect(0, 0, W, BH); x.fillStyle = '#1a1a1c'; for (const v of [0.1, 0.22, 0.34, 0.46, 0.54, 0.66, 0.78, 0.9]) x.fillRect(0, BH * v - 3, W * 0.92, 6); x.fillStyle = '#f2c82a'; x.fillRect(W * 0.95, BH * 0.3, W * 0.05, BH * 0.4); },
      // convict surgeonfish: pale green-white with six thin black bars
      convict: () => { grad([[0, '#f2f4ea'], [0.5, '#d6e0c8'], [1, '#f2f4ea']]); x.fillStyle = '#18181a'; for (let i = 0; i < 6; i++) x.fillRect(W * (0.12 + i * 0.14), 0, 4, BH); },
      // flyingfish: dark blue back, silver belly
      flyingfish: () => { grad([[0, '#eef2f6'], [0.3, '#c8d4e0'], [0.42, '#3a5a90'], [0.5, '#1e3466'], [0.58, '#3a5a90'], [0.7, '#c8d4e0'], [1, '#eef2f6']]); },
      shark: () => { grad([[0, '#f0f2f2'], [0.3, '#e6e8e8'], [0.36, '#8a9096'], [0.46, '#62686e'], [0.54, '#62686e'], [0.64, '#8a9096'], [0.7, '#e6e8e8'], [1, '#f0f2f2']]); },
      hammerhead: () => { grad([[0, '#eeeee8'], [0.3, '#e0e0d8'], [0.36, '#9a988a'], [0.46, '#6e6c60'], [0.54, '#6e6c60'], [0.64, '#9a988a'], [0.7, '#e0e0d8'], [1, '#eeeee8']]); },
      // coelacanth: steel blue with white blotches
      coelacanth: () => { grad([[0, '#4a5c78'], [0.5, '#2a3a54'], [1, '#4a5c78']]); for (let i = 0; i < 70; i++) { x.fillStyle = `rgba(230,236,240,${0.5 + r() * 0.4})`; x.beginPath(); x.ellipse(r() * W * 0.95, r() * BH, 3 + r() * 8, 2 + r() * 6, r() * 3, 0, TAU); x.fill(); } },
      // giant oarfish: bright silver, faint dark streaks and spots
      oarfish: () => { grad([[0, '#e8ecf0'], [0.5, '#c6ccd4'], [1, '#e8ecf0']]); x.strokeStyle = 'rgba(80,90,100,0.35)'; x.lineWidth = 1; for (let i = 0; i < 60; i++) { const u = r() * W; x.beginPath(); x.moveTo(u, BH * 0.25); x.lineTo(u - 6, BH * 0.65); x.stroke(); } for (let i = 0; i < 120; i++) { x.fillStyle = 'rgba(40,46,56,0.5)'; x.fillRect(r() * W, BH * (0.3 + r() * 0.4), 2, 2); } },
      // sawfish: olive-grey back, pale belly
      sawfish: () => { grad([[0, '#eae6da'], [0.3, '#dcd6c4'], [0.38, '#8a8468'], [0.5, '#6e6a52'], [0.62, '#8a8468'], [0.7, '#dcd6c4'], [1, '#eae6da']]); },
      // tiger shark: grey back with dark vertical bars, white belly
      tigershark: () => { grad([[0, '#f0f0ea'], [0.3, '#e2e2da'], [0.37, '#8a8e86'], [0.5, '#6a6e66'], [0.63, '#8a8e86'], [0.7, '#e2e2da'], [1, '#f0f0ea']]); x.fillStyle = 'rgba(40,44,40,0.45)'; for (let i = 0; i < 18; i++) { const u = W * (0.1 + i * 0.045); x.fillRect(u, BH * 0.33, 5, BH * 0.34); } },
      // stonefish: lumpy rock colours, algae greens and rust
      stonefish: () => { x.fillStyle = '#6a5a48'; x.fillRect(0, 0, W, BH); for (let i = 0; i < 380; i++) { const c = ['rgba(120,100,70,0.6)', 'rgba(60,70,50,0.6)', 'rgba(150,80,50,0.5)', 'rgba(170,160,130,0.5)', 'rgba(40,36,30,0.6)'][Math.floor(r() * 5)]; x.fillStyle = c; x.beginPath(); x.ellipse(r() * W, r() * BH, 3 + r() * 9, 2 + r() * 7, r() * 3, 0, TAU); x.fill(); } },
      // great white shark: slate-grey back meeting a white belly in a sharp, uneven line
      greatwhite: () => { grad([[0, '#f4f4f2'], [0.32, '#eeeeec'], [0.345, '#6e767c'], [0.42, '#5a6268'], [0.58, '#5a6268'], [0.655, '#6e767c'], [0.68, '#eeeeec'], [1, '#f4f4f2']]); x.fillStyle = '#f0f0ee'; for (let i = 0; i < 30; i++) { const u = r() * W; x.beginPath(); x.ellipse(u, BH * 0.34, 6 + r() * 8, 2 + r() * 3, 0, 0, TAU); x.ellipse(u, BH * 0.66, 6 + r() * 8, 2 + r() * 3, 0, 0, TAU); x.fill(); } },
      // spadenose shark: bronze-grey back, pale belly
      scoliodon: () => { grad([[0, '#f0ece4'], [0.3, '#e2dcd0'], [0.38, '#9a9284'], [0.5, '#7c7668'], [0.62, '#9a9284'], [0.7, '#e2dcd0'], [1, '#f0ece4']]); },
      // sea lamprey: olive-brown back marbled darker, pale belly
      lamprey: () => { grad([[0, '#d8d0b8'], [0.25, '#b0a47e'], [0.45, '#6a5e3a'], [0.55, '#6a5e3a'], [0.75, '#b0a47e'], [1, '#d8d0b8']]); for (let i = 0; i < 220; i++) { x.fillStyle = `rgba(40,32,16,${0.25 + r() * 0.4})`; x.beginPath(); x.ellipse(r() * W, BH * (0.25 + r() * 0.5), 3 + r() * 7, 2 + r() * 4, r() * 3, 0, TAU); x.fill(); } },
      // hagfish: pinkish grey, paler underneath
      hagfish: () => { grad([[0, '#ecd4cc'], [0.3, '#d6b0a8'], [0.5, '#b88e88'], [0.7, '#d6b0a8'], [1, '#ecd4cc']]); },
      // live sharksucker (remora): a dark stripe from snout to tail, edged white
      remora: () => { grad([[0, '#c8ccc8'], [0.32, '#9aa09a'], [0.4, '#f2f2ee'], [0.43, '#262a2a'], [0.57, '#262a2a'], [0.6, '#f2f2ee'], [0.68, '#9aa09a'], [1, '#c8ccc8']]); },
    };
    (S[species] || S.sardine)();
    // scale glints and noise
    for (let i = 0; i < 500; i++) { x.fillStyle = `rgba(255,255,255,${r() * 0.12})`; x.fillRect(r() * W, r() * BH, 2, 1); }
    // the eye, near the snout on both sides
    for (const vy of [0.25, 0.65]) { x.fillStyle = '#e8e0c8'; x.beginPath(); x.arc(W * 0.93, BH * (vy + 0.05), 5, 0, TAU); x.fill(); x.fillStyle = '#0a0a0a'; x.beginPath(); x.arc(W * 0.93, BH * (vy + 0.05), 3.2, 0, TAU); x.fill(); }
    // fin strip
    const fin = { sawfish: ['#8a8468', '#5a5644'], tigershark: ['#7a7e76', '#4a4e48'], stonefish: ['#6a5a48', '#4a3e32'], oarfish: ['#e0302a', '#ff6a4a'], coelacanth: ['#3a4c68', '#5a6c88'], bannerfish: ['#f4f4ee', '#ffffff'], sweetlips: ['#f2c82a', '#e0b020'], napoleon: ['#3e7a70', '#2a5a54'], flyingfish: ['#5a7ab0', '#c8d8f0'], goatfish: ['#f2d040', '#f6e8a0'], clown: ['#f2741e', '#111'], tang: ['#1d56c8', '#0d1630'], garibaldi: ['#ff7a10', '#ff9a40'], anthias: ['#ff9a6c', '#ffcf9a'], fusilier: ['#f5d52f', '#e8e0f0'], tuna: ['#e8c838', '#c8a828'], sailfish: ['#1c3060', '#0a1430'], mackerel: ['#c8c070', '#9aa8a0'], bumphead: ['#4a5c50', '#2a3830'], remora: ['#3a3e3e', '#c8ccc8'], shark: ['#7a8288', '#141618'], greatwhite: ['#5e666c', '#24282c'], scoliodon: ['#8c8678', '#6a6458'], lamprey: ['#7a6e4a', '#5a5034'], hagfish: ['#c89c94', '#b08880'], hammerhead: ['#8a887c', '#5a5850'], trevally: ['#9aa8b0', '#4a5a66'] }[species] || ['rgba(220,228,232,1)', 'rgba(160,175,185,1)'];
    const g = x.createLinearGradient(0, H * FV0, 0, H); g.addColorStop(0, fin[0]); g.addColorStop(1, fin[1]); x.fillStyle = g; x.fillRect(0, H * FV0, W, H * (1 - FV0));
  });
}

// ----------------------------------------------------------------------------- manta ray (Mobula birostris), wingspan ~4.5 m
export function mantaGeo(span = 4.5, NC = 34, NS = 26) {
  const half = span / 2, chord = span * 0.55;
  const outline = (c) => { // half-span at chord position c (−1 tail … +1 front)
    const lead = c > -0.15 ? Math.pow(Math.max(0, 1 - (c + 0.15) / 1.12), 0.85) : Math.pow(Math.max(0, 1 - (-0.15 - c) / 0.62), 2.2);
    const body = c > -0.85 && c < 0.98 ? 0.22 * Math.sqrt(Math.max(0, 1 - Math.pow((c - 0.05) / 0.95, 2))) : 0;
    return Math.max(lead, body);
  };
  const top = [], bot = [], uvT = [], uvB = [];
  for (let a = 0; a <= NC; a++) {
    const c = 1 - (a / NC) * 1.85; const hs = outline(c);
    for (let b = 0; b <= NS; b++) {
      const s = (b / NS) * 2 - 1; const z = s * hs * half, x = c * chord * 0.5;
      const bodyT = Math.max(0, 1 - Math.abs(z) / (0.24 * half)); const thick = 0.12 * span * 0.12 * Math.pow(bodyT, 1.4) * Math.max(0, 1 - Math.pow(c, 4));
      const droop = -Math.pow(Math.abs(s * hs), 2) * 0.04 * span; // wing tips curve down a little at rest
      const e = 0.004 * span; top.push(x, thick * 0.9 + droop + e, z); bot.push(x, -thick * 0.6 + droop - e, z); // a little thickness, so the dark back and the white belly never fight on the thin wings
      uvT.push(0.5 + z / span * 0.98, 0.5 + x / chord * 0.98); uvB.push(0.5 + z / span * 0.98, 0.5 + x / chord * 0.98);
    }
  }
  const mk = (pos, uv, flip, u0) => { const idx = []; for (let a = 0; a < NC; a++) for (let b = 0; b < NS; b++) { const i0 = a * (NS + 1) + b, i1 = i0 + NS + 1; if (flip) idx.push(i0, i0 + 1, i1, i1, i0 + 1, i1 + 1); else idx.push(i0, i1, i0 + 1, i1, i1 + 1, i0 + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv.map((v, i) => (i % 2 === 0 ? v * 0.5 + u0 : v)), 2)); g.setIndex(idx); g.computeVertexNormals(); return g.toNonIndexed(); };
  const parts = [mk(top, uvT, false, 0), mk(bot, uvB, true, 0.5)];
  // cephalic fins (the two rolled "horns" at the front) and the whip-like tail
  const hk = NC < 30 ? 0.6 : 1; for (const sd of [-1, 1]) { const g = new THREE.CylinderGeometry(0.035 * span * hk, 0.05 * span * hk, 0.16 * span * hk, NC < 30 ? 5 : 8, 1, true); g.rotateZ(Math.PI / 2 + 0.15); g.translate(chord * 0.5 + 0.06 * span, 0.0, sd * 0.11 * span); setUV(g, 0.02, 0.98); parts.push(g.toNonIndexed()); }
  const tail = new THREE.CylinderGeometry(0.004 * span, 0.018 * span, 0.35 * span, 6, 1, true); tail.rotateZ(Math.PI / 2); tail.translate(-chord * 0.5 * 0.85 - 0.17 * span, 0, 0); setUV(tail, 0.02, 0.98); parts.push(tail.toNonIndexed());
  const g = mergeGeometries(parts); g.computeBoundingBox(); return g;
}
function setUV(g, u, v) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, u, v); }
export function mantaTex() {
  return canvasTex(1024, 512, (x, W, H) => {
    // left half: the back (black, with the white "shoulder" chevrons of the giant oceanic manta); right half: the belly
    x.fillStyle = '#17191c'; x.fillRect(0, 0, W / 2, H);
    const sh = x.createRadialGradient(W * 0.25, H * 0.62, 10, W * 0.25, H * 0.62, H * 0.5);
    for (const sd of [-1, 1]) { x.fillStyle = 'rgba(225,228,230,0.95)'; x.beginPath(); x.moveTo(W * 0.25 + sd * W * 0.05, H * 0.72); x.quadraticCurveTo(W * 0.25 + sd * W * 0.14, H * 0.66, W * 0.25 + sd * W * 0.2, H * 0.5); x.quadraticCurveTo(W * 0.25 + sd * W * 0.12, H * 0.6, W * 0.25 + sd * W * 0.04, H * 0.62); x.fill(); }
    const r = rng(9); for (let i = 0; i < 2500; i++) { x.fillStyle = `rgba(${60 + r() * 40},${64 + r() * 40},${70 + r() * 40},${r() * 0.15})`; x.fillRect(r() * W / 2, r() * H, 2, 2); }
    // belly: white with dark spots (each manta's own pattern) and grey edges
    const g = x.createRadialGradient(W * 0.75, H * 0.5, 40, W * 0.75, H * 0.5, W * 0.3); g.addColorStop(0, '#eceeef'); g.addColorStop(0.75, '#d8dcdf'); g.addColorStop(1, '#3a3e44'); x.fillStyle = g; x.fillRect(W / 2, 0, W / 2, H);
    for (let i = 0; i < 26; i++) { x.fillStyle = 'rgba(30,32,36,0.8)'; x.beginPath(); x.ellipse(W * (0.7 + r() * 0.1), H * (0.35 + r() * 0.3), 3 + r() * 9, 3 + r() * 6, r() * 3, 0, TAU); x.fill(); }
    x.fillStyle = '#2a2d31'; x.fillRect(W * 0.745, H * 0.62, W * 0.01, H * 0.06); // the gill slits area (dark)
    // tail and horns: dark
    x.fillStyle = '#1b1d20'; x.fillRect(0, H - 24, 24, 24);
  });
}

// ----------------------------------------------------------------------------- whale shark (Rhincodon typus), ~9 m
export function whaleSharkGeo(L = 9) {
  const st = [[0, 0.03, 0.08, 0.05], [0.15, 0.09, 0.16, 0.05], [0.35, 0.33, 0.42, 0.0], [0.6, 0.5, 0.55, -0.02], [0.82, 0.55, 0.45, -0.04], [0.94, 0.52, 0.3, -0.06], [1, 0.42, 0.18, -0.08]].map(([s, w, h, y]) => [s, w * L * 0.11, h * L * 0.11, y * L * 0.11]);
  const parts = [loftBody(st, L, 18, 30)];
  const t0 = -0.5 * L, H = 0.55 * L * 0.11;
  parts.push(finGeo([[t0 + 0.05 * L, 0.05 * H], [t0 - 0.12 * L, 1.9 * H], [t0 - 0.06 * L, 0.2 * H], [t0 - 0.09 * L, -0.9 * H], [t0 + 0.04 * L, -0.08 * H]])); // tail: upper lobe longer
  parts.push(finGeo([[-0.12 * L, H * 0.9], [-0.02 * L, H * 1.9], [0.06 * L, H * 0.95]])); // first dorsal fin
  parts.push(finGeo([[-0.33 * L, H * 0.45], [-0.28 * L, H * 0.95], [-0.24 * L, H * 0.45]])); // second dorsal
  for (const sd of [-1, 1]) parts.push(finGeo([[0.18 * L, 0], [0.06 * L, -0.02 * L], [-0.02 * L, -0.01 * L], [0.12 * L, 0.02 * L]], 0, new THREE.Matrix4().makeRotationX(sd * (Math.PI / 2 - 0.35)).premultiply(new THREE.Matrix4().makeTranslation(0.05 * L, -H * 0.55, sd * H * 0.85))));
  const g = mergeGeometries(parts.map((x) => x.index ? x.toNonIndexed() : x)); g.computeBoundingBox(); return g;
}
export function whaleSharkTex() {
  return canvasTex(1024, 512, (x, W, H) => {
    const BH = H * FV0; const g = x.createLinearGradient(0, 0, 0, BH);
    g.addColorStop(0, '#e9ece9'); g.addColorStop(0.2, '#d9dedc'); g.addColorStop(0.3, '#5d6d78'); g.addColorStop(0.45, '#3a4a56'); g.addColorStop(0.55, '#3a4a56'); g.addColorStop(0.7, '#5d6d78'); g.addColorStop(0.8, '#d9dedc'); g.addColorStop(1, '#e9ece9');
    x.fillStyle = g; x.fillRect(0, 0, W, BH);
    const r = rng(17);
    // the checkerboard of pale stripes and spots: each whale shark's own "fingerprint"
    for (let u = 0.04; u < 0.98; u += 0.035) { const vx = W * u; x.strokeStyle = 'rgba(225,232,236,0.55)'; x.lineWidth = 3;
      for (const sd of [0, 1]) { x.beginPath(); for (let v = 0.28; v < 0.5; v += 0.01) { const yy = sd ? BH * (1 - v) : BH * v; v === 0.28 ? x.moveTo(vx + Math.sin(v * 20) * 2, yy) : x.lineTo(vx + Math.sin(v * 20) * 2, yy); } x.stroke(); } }
    for (let i = 0; i < 1400; i++) { const u = r(), v = 0.27 + r() * 0.23; const sz = 2 + r() * (u > 0.75 ? 2.5 : 4.5); x.fillStyle = `rgba(232,238,240,${0.6 + r() * 0.35})`;
      x.beginPath(); x.arc(W * u, BH * v, sz, 0, TAU); x.arc(W * u + 3, BH * (1 - v), sz, 0, TAU); x.fill(); }
    // the wide mouth at the snout (dark line along the front lower edge) and the five gill slits
    x.fillStyle = '#1a2026'; x.fillRect(W * 0.985, BH * 0.08, W * 0.015, BH * 0.84);
    for (let i = 0; i < 5; i++) { x.fillStyle = 'rgba(40,48,56,0.85)'; x.fillRect(W * (0.84 + i * 0.016), BH * 0.15, 3, BH * 0.15); x.fillRect(W * (0.84 + i * 0.016), BH * 0.7, 3, BH * 0.15); }
    x.fillStyle = '#4a5a66'; x.fillRect(0, H * FV0, W, H * (1 - FV0));
    for (let i = 0; i < 300; i++) { x.fillStyle = 'rgba(225,232,236,0.7)'; x.beginPath(); x.arc(r() * W, H * FV0 + r() * H * (1 - FV0), 2, 0, TAU); x.fill(); }
  });
}

// ----------------------------------------------------------------------------- dugong (Dugong dugon), ~2.8 m
export function dugongGeo(L = 2.8) {
  const st = [[0, 0.03, 0.03, 0.0], [0.12, 0.06, 0.05, 0.0], [0.3, 0.16, 0.14, 0.01], [0.55, 0.22, 0.2, 0.02], [0.78, 0.18, 0.17, 0.01], [0.9, 0.12, 0.12, -0.02], [0.97, 0.09, 0.1, -0.05], [1, 0.07, 0.06, -0.08]].map(([s, w, h, y]) => [s, w * L * 0.5, h * L * 0.5, y * L * 0.5]);
  const parts = [loftBody(st, L, 14, 24)];
  const t0 = -0.5 * L;
  // the fluke: horizontal, like a whale's tail, with a notch in the middle
  const fl = finGeo([[t0 + 0.04 * L, 0.02 * L], [t0 - 0.06 * L, 0.2 * L], [t0 - 0.1 * L, 0.18 * L], [t0 - 0.06 * L, 0.0], [t0 - 0.1 * L, -0.18 * L], [t0 - 0.06 * L, -0.2 * L], [t0 + 0.04 * L, -0.02 * L]], 0, new THREE.Matrix4().makeRotationX(Math.PI / 2));
  parts.push(fl);
  for (const sd of [-1, 1]) parts.push(finGeo([[0.22 * L, 0], [0.12 * L, -0.02 * L], [0.1 * L, 0.0], [0.2 * L, 0.03 * L]], 0, new THREE.Matrix4().makeRotationX(sd * (Math.PI / 2 - 0.5)).premultiply(new THREE.Matrix4().makeTranslation(0, -0.06 * L, sd * 0.09 * L))));
  const g = mergeGeometries(parts.map((x) => x.index ? x.toNonIndexed() : x)); g.computeBoundingBox(); return g;
}
export function dugongTex() {
  return canvasTex(512, 256, (x, W, H) => {
    const BH = H * FV0; const g = x.createLinearGradient(0, 0, 0, BH); g.addColorStop(0, '#b9aea2'); g.addColorStop(0.3, '#8d8277'); g.addColorStop(0.45, '#6e655d'); g.addColorStop(0.55, '#6e655d'); g.addColorStop(0.7, '#8d8277'); g.addColorStop(1, '#b9aea2');
    x.fillStyle = g; x.fillRect(0, 0, W, BH); const r = rng(5);
    for (let i = 0; i < 160; i++) { x.strokeStyle = `rgba(230,225,215,${0.15 + r() * 0.25})`; x.lineWidth = 1 + r(); const px = r() * W, py = r() * BH; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (r() - 0.5) * 30, py + (r() - 0.5) * 6); x.stroke(); } // scars
    // the snout: a broad, down-turned bristly disc
    x.fillStyle = '#7a6e63'; x.fillRect(W * 0.96, 0, W * 0.04, BH);
    for (const vy of [0.3, 0.6]) { x.fillStyle = '#1a1612'; x.beginPath(); x.arc(W * 0.9, BH * (vy + 0.05), 2.5, 0, TAU); x.fill(); }
    x.fillStyle = '#7d7268'; x.fillRect(0, H * FV0, W, H * (1 - FV0));
  });
}

// ----------------------------------------------------------------------------- deep-sea anglerfish (Melanocetus), ~0.15 m
export function anglerGeo(L = 0.18) {
  const st = [[0, 0.02, 0.03, 0], [0.2, 0.06, 0.08, 0], [0.5, 0.3, 0.36, 0.02], [0.75, 0.36, 0.42, 0.03], [0.92, 0.3, 0.36, 0], [1, 0.22, 0.26, -0.02]].map(([s, w, h, y]) => [s, w * L * 0.5, h * L * 0.5, y * L * 0.5]);
  const parts = [loftBody(st, L, 14, 18)];
  const t0 = -0.5 * L; parts.push(finGeo([[t0 + 0.02 * L, 0.02 * L], [t0 - 0.12 * L, 0.08 * L], [t0 - 0.13 * L, -0.08 * L], [t0 + 0.02 * L, -0.02 * L]]));
  // teeth: thin cones around the mouth
  for (let i = 0; i < 16; i++) { const a = (i / 15) * Math.PI - Math.PI / 2; const t = new THREE.ConeGeometry(0.004 * L * 4, 0.04 * L, 4); t.rotateZ(i < 8 ? Math.PI : 0);
    t.translate(0.5 * L, (i < 8 ? -0.03 : 0.03) * L, Math.sin(a) * 0.1 * L); setUV(t, 0.99, 0.95); parts.push(t.toNonIndexed()); }
  // the fishing rod (illicium) arching forward over the head
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0.25 * L, 0.2 * L, 0), new THREE.Vector3(0.45 * L, 0.45 * L, 0), new THREE.Vector3(0.65 * L, 0.32 * L, 0));
  const rod = new THREE.TubeGeometry(curve, 10, 0.006 * L, 4); setUV(rod, 0.5, 0.45); parts.push(rod.toNonIndexed());
  const g = mergeGeometries(parts.map((x) => x.index ? x.toNonIndexed() : x)); g.userData.lure = new THREE.Vector3(0.66 * L, 0.31 * L, 0); return g;
}
export function anglerTex() { return canvasTex(256, 160, (x, W, H) => { x.fillStyle = '#121012'; x.fillRect(0, 0, W, H); const r = rng(3); for (let i = 0; i < 400; i++) { x.fillStyle = `rgba(60,50,55,${r() * 0.5})`; x.fillRect(r() * W, r() * H, 2, 2); }
  x.fillStyle = '#2a0e10'; x.fillRect(W * 0.985, 0, W * 0.015, H * FV0); x.fillStyle = '#e8e4dc'; x.fillRect(W * 0.98, H * 0.94, W * 0.02, H * 0.06); x.fillStyle = '#1c1a1c'; x.fillRect(0, H * FV0, W * 0.97, H * (1 - FV0)); }); }

// ----------------------------------------------------------------------------- dumbo octopus (Grimpoteuthis), ~0.3 m
export function dumboGeo(L = 0.3) {
  const parts = [];
  const bell = new THREE.SphereGeometry(0.5 * L, 18, 14); bell.scale(1, 1.15, 1); bell.translate(0, 0.25 * L, 0); parts.push(bell.toNonIndexed());
  // the webbed skirt of arms, scalloped at the edge
  const sk = new THREE.CylinderGeometry(0.42 * L, 0.9 * L, 0.5 * L, 24, 3, true); const p = sk.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < -0.2 * L) { const a = Math.atan2(p.getZ(i), p.getX(i)); const k = 1 + 0.18 * Math.cos(a * 8); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); p.setY(i, y - 0.1 * L * Math.abs(Math.cos(a * 4))); } }
  sk.translate(0, -0.1 * L, 0); sk.computeVertexNormals(); parts.push(sk.toNonIndexed());
  for (const sd of [-1, 1]) { const ear = finGeo([[0, 0], [0.18 * L, 0.32 * L], [0.36 * L, 0.18 * L], [0.12 * L, -0.05 * L]], 0, new THREE.Matrix4().makeRotationY(sd * Math.PI / 2).premultiply(new THREE.Matrix4().makeTranslation(0, 0.4 * L, sd * 0.42 * L))); parts.push(ear); }
  const g = mergeGeometries(parts); g.computeBoundingBox(); return g;
}
export function dumboTex() { return canvasTex(128, 128, (x, W, H) => { const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#f2b38a'); g.addColorStop(1, '#e0805e'); x.fillStyle = g; x.fillRect(0, 0, W, H); const r = rng(2); for (let i = 0; i < 200; i++) { x.fillStyle = `rgba(255,220,200,${r() * 0.4})`; x.fillRect(r() * W, r() * H, 2, 2); } }); }

// ----------------------------------------------------------------------------- snailfish (Pseudoliparis), pale and soft, ~0.25 m
export function snailfishGeo(L = 0.25) {
  const st = [[0, 0.01, 0.04, 0], [0.3, 0.05, 0.12, 0], [0.6, 0.13, 0.2, 0.02], [0.85, 0.2, 0.22, 0.01], [1, 0.16, 0.14, -0.02]].map(([s, w, h, y]) => [s, w * L * 0.5, h * L * 0.5, y * L * 0.5]);
  const parts = [loftBody(st, L, 12, 18)];
  for (const sd of [-1, 1]) parts.push(finGeo([[0.2 * L, 0], [0.05 * L, 0.06 * L], [-0.02 * L, 0.02 * L], [0.1 * L, -0.04 * L]], 0, new THREE.Matrix4().makeRotationX(sd * 0.9).premultiply(new THREE.Matrix4().makeTranslation(0, -0.02 * L, sd * 0.07 * L))));
  parts.push(finGeo([[-0.5 * L, 0], [-0.1 * L, 0.06 * L], [0.15 * L, 0.05 * L], [0.15 * L, -0.05 * L], [-0.1 * L, -0.06 * L]], 0));
  const g = mergeGeometries(parts.map((x) => x.index ? x.toNonIndexed() : x)); g.computeBoundingBox(); return g;
}

// ----------------------------------------------------------------------------- deep-sea sea cucumber (Enypniastes, "swimming")
export function cucumberGeo(L = 0.25) {
  const st = [[0, 0.1, 0.06, 0], [0.2, 0.25, 0.14, 0], [0.6, 0.28, 0.17, 0.01], [0.9, 0.3, 0.12, 0], [1, 0.4, 0.05, 0.02]].map(([s, w, h, y]) => [s, w * L * 0.5, h * L * 0.5, y * L * 0.5]);
  const g = loftBody(st, L, 12, 16).toNonIndexed(); g.computeBoundingBox(); return g;
}

// ----------------------------------------------------------------------------- sea anemone with tentacles (for clownfish)
export function anemoneGeo(R = 0.35, n = 90, seed = 4) {
  // a host anemone (like Heteractis magnifica, where clownfish live): a low column under a dense carpet of thin,
  // finger-like tentacles that curve outwards and end in rounded tips, the outer ones longer and leaning further
  const r = rng(seed), parts = [];
  const col = new THREE.CylinderGeometry(R * 0.6, R * 0.7, R * 0.16, 18, 1, false); col.translate(0, R * 0.08, 0); setUV(col, 0.1, 0.5); parts.push(col.toNonIndexed());
  const T = new THREE.Vector3(), M = new THREE.Matrix4();
  for (let i = 0, N = Math.round(n * 2.6); i < N; i++) {
    const a = r() * TAU, d = Math.sqrt(r()) * R * 0.98, f = d / R, len = R * (0.11 + r() * 0.1 + f * 0.08), rad = R * (0.015 + r() * 0.007);
    const t = new THREE.CylinderGeometry(rad * 0.6, rad, len, 5, 4, true); t.translate(0, len / 2, 0);
    const p = t.attributes.position, uv = t.attributes.uv, bend = (0.12 + r() * 0.3) * len;
    for (let k = 0; k < p.count; k++) { const y = Math.max(0, Math.min(1, p.getY(k) / len)); p.setX(k, p.getX(k) + bend * y * y); uv.setXY(k, 0.6 + uv.getX(k) * 0.1, 0.04 + y * 0.9); }
    const tip = new THREE.SphereGeometry(rad * 0.72, 5, 3); tip.translate(bend, len, 0); const tu = tip.attributes.uv; for (let k = 0; k < tu.count; k++) tu.setXY(k, 0.65, 0.985);
    const g1 = mergeGeometries([t.toNonIndexed(), tip.toNonIndexed()]);
    g1.rotateY(-a); // the curve now points outwards
    T.set(-Math.sin(a), 0, Math.cos(a)); g1.applyMatrix4(M.makeRotationAxis(T, -(0.05 + f * 0.55 + (r() - 0.5) * 0.35))); // lean outwards a little, more at the rim
    g1.translate(Math.cos(a) * d, R * 0.14, Math.sin(a) * d); parts.push(g1);
  }
  const g = mergeGeometries(parts); g.computeBoundingBox(); return g;
}
export function anemoneTex() { return canvasTex(128, 128, (x, W, H) => { x.fillStyle = '#9a2a3a'; x.fillRect(0, 0, W * 0.5, H); const g = x.createLinearGradient(0, H, 0, 0); g.addColorStop(0, '#5a4a2c'); g.addColorStop(0.35, '#8a7650'); g.addColorStop(0.75, '#b8a47a'); g.addColorStop(0.95, '#cdbd96'); g.addColorStop(0.975, '#c99ab4'); g.addColorStop(1, '#b97aa8'); x.fillStyle = g; x.fillRect(W * 0.5, 0, W * 0.5, H); }); }

// ----------------------------------------------------------------------------- staghorn coral (Acropora): branching, pale tips
export function staghornGeo(seed = 1, size = 0.8) {
  const r = rng(seed), parts = [];
  const branch = (p, dir, len, rad, depth) => {
    const end = p.clone().addScaledVector(dir, len);
    const c = new THREE.CylinderGeometry(rad * 0.7, rad, len, 5, 1, true); c.translate(0, len / 2, 0);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); c.applyQuaternion(q); c.translate(p.x, p.y, p.z);
    const uv = c.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k), depth / 4 + uv.getY(k) * 0.25); parts.push(c.toNonIndexed());
    if (depth >= 3 || len < 0.035) { const tip = new THREE.SphereGeometry(rad * 0.75, 5, 4); tip.translate(end.x, end.y, end.z); setUV(tip, 0.5, 0.99); parts.push(tip.toNonIndexed()); return; }
    const k = 2 + (r() < 0.4 ? 1 : 0);
    for (let i = 0; i < k; i++) { const nd = dir.clone().add(new THREE.Vector3((r() - 0.5) * 1.2, r() * 0.5, (r() - 0.5) * 1.2)).normalize(); if (nd.y < 0.15) nd.y = 0.15; nd.normalize(); branch(end, nd, len * (0.6 + r() * 0.25), rad * 0.72, depth + 1); }
  };
  for (let i = 0; i < 5; i++) { const a = r() * TAU; branch(new THREE.Vector3(Math.cos(a) * 0.04, 0, Math.sin(a) * 0.04), new THREE.Vector3(Math.cos(a) * 0.6, 1, Math.sin(a) * 0.6).normalize(), size * 0.26, size * 0.032, 0); }
  const g = mergeGeometries(parts); g.computeBoundingBox(); return g;
}
export function coralTex(base = '#b59a6a', tip = '#efe6c8') { return canvasTex(64, 256, (x, W, H) => { const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, base); g.addColorStop(0.75, base); g.addColorStop(1, tip); x.fillStyle = g; x.fillRect(0, 0, W, H); const r = rng(8); for (let i = 0; i < 600; i++) { x.fillStyle = `rgba(255,255,240,${r() * 0.25})`; x.fillRect(r() * W, r() * H, 1, 1); } }); }

// table coral: a flat plate on a short stem (Acropora table)
export function tableCoralGeo(R = 0.9, seed = 2) {
  const r = rng(seed); const parts = [];
  const plate = new THREE.CircleGeometry(R, 40, 0, TAU); plate.rotateX(-Math.PI / 2); const p = plate.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x, z) / R; const a = Math.atan2(z, x); const rr = 1 + 0.12 * Math.sin(a * 5 + seed) + 0.06 * Math.sin(a * 13);
    p.setX(i, x * rr); p.setZ(i, z * rr); p.setY(i, d * d * 0.08 * R + fbm(x * 3, z * 3, seed, 2) * 0.03); }
  plate.computeVertexNormals(); const uv = plate.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i), uv.getY(i)); plate.translate(0, R * 0.42, 0); parts.push(plate.toNonIndexed());
  const under = plate.clone(); under.scale(1, 1, 1); under.translate(0, -0.03, 0); const idx = under.toNonIndexed(); // underside: flip winding
  const pa = idx.attributes.position; for (let i = 0; i < pa.count; i += 3) { const tx = pa.getX(i), ty = pa.getY(i), tz = pa.getZ(i); pa.setXYZ(i, pa.getX(i + 1), pa.getY(i + 1), pa.getZ(i + 1)); pa.setXYZ(i + 1, tx, ty, tz); }
  idx.computeVertexNormals(); parts.push(idx);
  const stem = new THREE.CylinderGeometry(R * 0.08, R * 0.16, R * 0.42, 8); stem.translate(0, R * 0.21, 0); setUV(stem, 0.5, 0.1); parts.push(stem.toNonIndexed());
  const g = mergeGeometries(parts); g.computeBoundingBox(); return g;
}
export function tableTex() { return canvasTex(256, 256, (x, W, H) => { const g = x.createRadialGradient(W / 2, H / 2, 5, W / 2, H / 2, W / 2); g.addColorStop(0, '#8a7a52'); g.addColorStop(0.9, '#a99a6c'); g.addColorStop(1, '#d8d0a8'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.strokeStyle = 'rgba(70,60,40,0.35)'; x.lineWidth = 1; for (let i = 0; i < 160; i++) { const a = (i / 160) * TAU; x.beginPath(); x.moveTo(W / 2, H / 2); x.lineTo(W / 2 + Math.cos(a) * W / 2, H / 2 + Math.sin(a) * H / 2); x.stroke(); }
  const r = rng(4); for (let i = 0; i < 2000; i++) { x.fillStyle = `rgba(240,235,210,${r() * 0.3})`; x.fillRect(r() * W, r() * H, 1, 1); } }); }

// sea fan (gorgonian): a flat lacy fan, see-through gaps
export function seaFanTex(col = '#e8e8e8') {
  return canvasTex(512, 512, (x, W, H) => { x.clearRect(0, 0, W, H); const r = rng(6);
    // the outline: a wide, uneven fan
    const edge = (a) => H * (0.86 + 0.08 * Math.sin(a * 7 + 1) + 0.05 * Math.sin(a * 17));
    x.save(); x.beginPath(); x.moveTo(W / 2, H); for (let i = 0; i <= 60; i++) { const a = Math.PI * (0.06 + 0.88 * i / 60); const R = edge(a); x.lineTo(W / 2 - Math.cos(a) * R * 0.62, H - Math.sin(a) * R); } x.closePath(); x.clip();
    // fine lace
    x.strokeStyle = col; x.globalAlpha = 0.9; x.lineWidth = 1.3;
    for (let i = 0; i < 2600; i++) { const px = r() * W, py = r() * H; const a = r() * TAU; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * 9, py + Math.sin(a) * 9); x.stroke(); }
    // main veins from the base, forking
    x.globalAlpha = 1; const br = (px, py, a, len, w, d) => { const ex = px + Math.cos(a) * len, ey = py - Math.sin(a) * len; x.lineWidth = w; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo((px + ex) / 2 + (r() - 0.5) * 8, (py + ey) / 2, ex, ey); x.stroke();
      if (d < 6) { br(ex, ey, a + 0.18 + r() * 0.15, len * 0.82, w * 0.72, d + 1); br(ex, ey, a - 0.18 - r() * 0.15, len * 0.82, w * 0.72, d + 1); } };
    for (const a0 of [0.9, 1.35, 1.8, 2.25]) br(W / 2, H, a0, H * 0.16, 6, 0);
    x.restore();
  }, { fan: true });
}

// ----------------------------------------------------------------------------- plants: giant kelp, seagrass
export function kelpGeo(H = 14, seed = 1) {
  const r = rng(seed), parts = [];
  const stipe = new THREE.CylinderGeometry(0.02, 0.03, H, 5, 12, true); stipe.translate(0, H / 2, 0); setUV(stipe, 0.05, 0.5); parts.push(stipe.toNonIndexed());
  // blades on short stalks, each with a gas float (pneumatocyst) at its base, all the way up
  for (let y = 0.4; y < H; y += 0.2 + r() * 0.14) {
    const a = r() * TAU, len = 0.8 + r() * 0.6, w = 0.14 + r() * 0.1;
    const b = new THREE.PlaneGeometry(w, len, 1, 4); const p = b.attributes.position;
    for (let i = 0; i < p.count; i++) { const v = (p.getY(i) + len / 2) / len; p.setX(i, p.getX(i) * Math.sin(Math.min(1, v * 1.2) * Math.PI) * 1.2 + Math.sin(v * 9) * 0.01); p.setZ(i, Math.sin(v * 6 + a) * 0.04); }
    b.translate(0, len / 2 + 0.04, 0); b.rotateZ(-0.9 - r() * 0.4); b.rotateY(a); b.translate(0, y, 0);
    const uv = b.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.2 + uv.getX(i) * 0.8, uv.getY(i)); parts.push(b.toNonIndexed());
    const f = new THREE.OctahedronGeometry(0.022, 0); /* 8 triangles: a 2 cm float needs no more */ f.scale(1, 1.4, 1); f.translate(Math.cos(a) * 0.05, y + 0.03, -Math.sin(a) * 0.05); setUV(f, 0.1, 0.9); parts.push(f.index ? f.toNonIndexed() : f);
  }
  const g = mergeGeometries(parts); g.computeBoundingBox(); return g;
}
export function kelpTex() { return canvasTex(128, 256, (x, W, H) => { x.fillStyle = '#5a4a1e'; x.fillRect(0, 0, W * 0.2, H); const g = x.createLinearGradient(W * 0.2, 0, W, 0); g.addColorStop(0, '#8c6a22'); g.addColorStop(0.5, '#b08a2e'); g.addColorStop(1, '#8c6a22'); x.fillStyle = g; x.fillRect(W * 0.2, 0, W * 0.8, H);
  x.strokeStyle = 'rgba(70,50,20,0.4)'; for (let i = 0; i < 40; i++) { x.beginPath(); x.moveTo(W * 0.6, i * 7); x.lineTo(W * 0.25, i * 7 + 12); x.moveTo(W * 0.6, i * 7); x.lineTo(W * 0.95, i * 7 + 12); x.stroke(); } }); }

export function grassClumpGeo(seed = 1, n = 10, h = 0.45) {
  const r = rng(seed), parts = [];
  for (let i = 0; i < n; i++) { const len = h * (0.6 + r() * 0.6), w = 0.009 + r() * 0.006; const b = new THREE.PlaneGeometry(w, len, 1, 2); const p = b.attributes.position;
    for (let k = 0; k < p.count; k++) { const v = (p.getY(k) + len / 2) / len; p.setZ(k, v * v * 0.06 * (r() - 0.3)); }
    b.translate(0, len / 2, 0); b.rotateY(r() * TAU); b.translate((r() - 0.5) * 0.1, 0, (r() - 0.5) * 0.1); parts.push(b.toNonIndexed()); }
  const g = mergeGeometries(parts); g.computeBoundingBox(); return g;
}
export function grassTex() { return canvasTex(32, 128, (x, W, H) => { const g = x.createLinearGradient(0, H, 0, 0); g.addColorStop(0, '#3f5a22'); g.addColorStop(0.6, '#6f8a32'); g.addColorStop(1, '#a59a52'); x.fillStyle = g; x.fillRect(0, 0, W, H); x.fillStyle = 'rgba(30,40,20,0.3)'; x.fillRect(W / 2 - 1, 0, 2, H); }); }

// sea urchin: a ball of long spines
export function urchinGeo(R = 0.06, seed = 3) {
  const r = rng(seed), parts = [new THREE.SphereGeometry(R, 8, 6).toNonIndexed()];
  for (let i = 0; i < 60; i++) { const v = new THREE.Vector3(r() - 0.5, r() * 0.8 - 0.1, r() - 0.5).normalize(); const len = R * (2.2 + r() * 1.4); const c = new THREE.ConeGeometry(R * 0.06, len, 3); c.translate(0, len / 2 + R * 0.8, 0); c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v)); parts.push(c.toNonIndexed()); }
  const g = mergeGeometries(parts); g.translate(0, R * 0.6, 0); return g;
}

// ----------------------------------------------------------------------------- the deep: vents, tube worms, nodules
export function ventGeo(H = 5, seed = 5) {
  const pts = []; const r = rng(seed); for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push(new THREE.Vector2((1.3 - t * 1.0) * (0.85 + r() * 0.3) * (t > 0.9 ? 0.8 : 1), t * H)); }
  const g = new THREE.LatheGeometry(pts, 16); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const n = fbm(x * 1.5, y * 1.2, z * 1.5 + seed, 3) * 0.45; const d = Math.hypot(x, z) || 1; p.setX(i, x + x / d * n); p.setZ(i, z + z / d * n); }
  g.computeVertexNormals(); return g;
}
export function tubewormGeo(seed = 2, n = 26) {
  const r = rng(seed), parts = [];
  for (let i = 0; i < n; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 0.6, h = 0.6 + r() * 1.2;
    const t = new THREE.CylinderGeometry(0.025, 0.03, h, 6, 1, true); t.translate(0, h / 2, 0); setUV(t, 0.25, 0.5);
    const plume = new THREE.SphereGeometry(0.05, 6, 5); plume.scale(1, 1.8, 1); plume.translate(0, h + 0.05, 0); setUV(plume, 0.75, 0.5);
    for (const g of [t, plume]) { g.rotateZ((r() - 0.5) * 0.4); g.rotateX((r() - 0.5) * 0.4); g.translate(Math.cos(a) * d, 0, Math.sin(a) * d); parts.push(g.toNonIndexed()); } }
  const g = mergeGeometries(parts); g.computeBoundingBox(); return g;
}
export function tubewormTex() { return canvasTex(64, 16, (x, W, H) => { x.fillStyle = '#e8e2d2'; x.fillRect(0, 0, W / 2, H); x.fillStyle = '#c81e2a'; x.fillRect(W / 2, 0, W / 2, H); }); }

// ----------------------------------------------------------------------------- giant clam (Tridacna): wavy shell, bright mantle
export function clamGeo(L = 0.35, seed = 1) {
  const parts = [];
  for (const sd of [-1, 1]) { // the two halves of the shell, with the big wavy ribs, gaping open
    const g = new THREE.SphereGeometry(L / 2, 28, 10, 0, Math.PI, 0, Math.PI / 2); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const a = Math.atan2(z, x); const rib = 1 + 0.12 * Math.max(0, Math.sin(a * 6)) * (1 - y / (L / 2));
      p.setXYZ(i, x * rib, y * 0.75, z * rib * 0.55); }
    g.rotateX(Math.PI / 2 * sd); g.rotateZ(Math.PI / 2); g.translate(0, L * 0.22, sd * L * 0.04); g.computeVertexNormals();
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.5, uv.getY(i)); parts.push(g.toNonIndexed());
  }
  // the mantle filling the gap, frilled at the edge
  const m = new THREE.PlaneGeometry(L * 0.95, L * 0.16, 24, 2); const p = m.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setY(i, p.getY(i) + Math.sin(x / L * 40) * L * 0.015); p.setZ(i, Math.cos(x / L * 30) * L * 0.02); }
  m.rotateX(-Math.PI / 2); m.translate(0, L * 0.42, 0); const uv = m.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + uv.getX(i) * 0.5, uv.getY(i)); m.computeVertexNormals(); parts.push(m.toNonIndexed());
  const g = mergeGeometries(parts); g.computeBoundingBox(); return g;
}
export function clamTex(hue = 0.58) {
  return canvasTex(512, 256, (x, W, H) => { // left: shell (pale, ridged); right: mantle (iridescent blue/green/purple with spots)
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#d8d0bc'); g.addColorStop(1, '#a89e88'); x.fillStyle = g; x.fillRect(0, 0, W / 2, H);
    x.strokeStyle = 'rgba(90,80,60,0.35)'; for (let i = 0; i < 30; i++) { x.beginPath(); x.moveTo(0, i * 9); x.lineTo(W / 2, i * 9 + 4); x.stroke(); }
    const c1 = `hsl(${hue * 360},80%,45%)`, c2 = `hsl(${(hue + 0.12) * 360},70%,35%)`; const m = x.createLinearGradient(W / 2, 0, W, 0); m.addColorStop(0, c2); m.addColorStop(0.5, c1); m.addColorStop(1, c2); x.fillStyle = m; x.fillRect(W / 2, 0, W / 2, H);
    const r = rng(Math.round(hue * 100)); for (let i = 0; i < 260; i++) { x.fillStyle = `hsla(${(hue + 0.05 + r() * 0.1) * 360},90%,${60 + r() * 25}%,0.8)`; x.beginPath(); x.arc(W / 2 + r() * W / 2, r() * H, 1.5 + r() * 4, 0, TAU); x.fill(); }
  });
}


// ----------------------------------------------------------------------------- whales of the deep: sperm whale (~14 m) and Cuvier's beaked whale (~6 m)
// stations are fractions of the length; head at +x. 'sperm': the huge square head; 'beaked': rounded melon and a short beak.
export function deepWhaleGeo(kind = 'sperm', L = 14) {
  const S = { sperm: [[0, 0.012, 0.03, 0], [0.08, 0.03, 0.05, 0], [0.2, 0.06, 0.08, 0], [0.4, 0.1, 0.11, 0.005], [0.6, 0.11, 0.12, 0.01], [0.75, 0.105, 0.125, 0.012], [0.92, 0.1, 0.12, 0.014], [0.985, 0.092, 0.11, 0.014], [1, 0.03, 0.05, 0.01]],
    beaked: [[0, 0.012, 0.025, 0], [0.1, 0.03, 0.045, 0], [0.3, 0.07, 0.08, 0], [0.55, 0.085, 0.095, 0], [0.75, 0.08, 0.085, 0], [0.88, 0.065, 0.07, 0.005], [0.95, 0.04, 0.045, 0], [0.975, 0.022, 0.022, -0.01], [1, 0.01, 0.01, -0.012]],
    orca: [[0, 0.012, 0.03, 0], [0.1, 0.035, 0.055, 0], [0.32, 0.085, 0.1, 0], [0.55, 0.1, 0.11, 0], [0.75, 0.095, 0.1, 0], [0.9, 0.07, 0.075, 0], [0.97, 0.04, 0.04, -0.005], [1, 0.015, 0.015, -0.008]],
    humpback: [[0, 0.012, 0.025, 0], [0.1, 0.03, 0.045, 0], [0.3, 0.08, 0.085, 0], [0.55, 0.11, 0.11, -0.005], [0.75, 0.1, 0.1, -0.01], [0.9, 0.07, 0.065, -0.012], [0.98, 0.04, 0.03, -0.012], [1, 0.02, 0.012, -0.012]],
    // Arctic whales with no dorsal fin: the beluga's round "melon" forehead, the narwhal's blunt head, the bowhead's huge bow-shaped head
    beluga: [[0, 0.012, 0.025, 0], [0.1, 0.035, 0.05, 0], [0.3, 0.09, 0.1, 0], [0.55, 0.115, 0.12, 0], [0.75, 0.105, 0.11, 0], [0.86, 0.08, 0.085, 0.004], [0.93, 0.072, 0.085, 0.014], [0.975, 0.05, 0.06, 0.006], [1, 0.018, 0.018, -0.012]],
    narwhal: [[0, 0.012, 0.025, 0], [0.1, 0.03, 0.045, 0], [0.3, 0.08, 0.085, 0], [0.55, 0.1, 0.1, 0], [0.75, 0.095, 0.095, 0], [0.9, 0.075, 0.075, 0.003], [0.97, 0.052, 0.055, 0.002], [1, 0.015, 0.018, 0]],
    bowhead: [[0, 0.012, 0.025, 0], [0.1, 0.04, 0.05, 0], [0.3, 0.11, 0.11, 0], [0.5, 0.14, 0.14, 0], [0.64, 0.13, 0.135, 0.01], [0.8, 0.105, 0.125, 0.016], [0.93, 0.075, 0.1, 0.01], [1, 0.025, 0.035, -0.006]] }[kind];
  const st = S.map(([s, w, h, y]) => [s, w * L, h * L, y * L]);
  const parts = [loftBody(st, L, 16, 30)];
  const t0 = -0.5 * L, span = (kind === 'sperm' ? 0.27 : 0.25) * L;
  // the flukes: flat and wide, with a notch in the middle
  parts.push(finGeo([[t0 + 0.03 * L, 0.012 * L], [t0 - 0.05 * L, span / 2], [t0 - 0.09 * L, span / 2 - 0.02 * L], [t0 - 0.05 * L, 0], [t0 - 0.09 * L, -span / 2 + 0.02 * L], [t0 - 0.05 * L, -span / 2], [t0 + 0.03 * L, -0.012 * L]], 0, new THREE.Matrix4().makeRotationX(Math.PI / 2)));
  const top = ({ sperm: 0.105, orca: 0.1, humpback: 0.1 }[kind] ?? 0.09) * L;
  if (kind === 'sperm') parts.push(finGeo([[-0.2 * L, top * 0.6], [-0.15 * L, top * 0.85], [-0.1 * L, top * 0.62]])); // a low hump, not a fin
  else if (kind === 'orca') parts.push(finGeo([[-0.06 * L, top * 0.85], [-0.01 * L, top * 2.6], [0.06 * L, top * 0.9]])); // the tall dorsal fin
  else if (kind === 'humpback') { parts.push(finGeo([[-0.25 * L, top * 0.7], [-0.22 * L, top * 0.95], [-0.18 * L, top * 0.75]])); for (const sd of [-1, 1]) parts.push(finGeo([[0.18 * L, 0], [-0.08 * L, -0.06 * L], [-0.12 * L, -0.04 * L], [0.14 * L, 0.02 * L]], 0, new THREE.Matrix4().makeRotationX(sd * (Math.PI / 2 - 0.25)).premultiply(new THREE.Matrix4().makeTranslation(0.1 * L, -0.05 * L, sd * 0.09 * L)))); } // the long white flippers
  else if (!['beluga', 'narwhal', 'bowhead'].includes(kind)) parts.push(finGeo([[-0.22 * L, top * 0.75], [-0.17 * L, top * 1.1], [-0.12 * L, top * 0.8]]));
  for (const sd of [-1, 1]) parts.push(finGeo([[0.2 * L, 0], [0.12 * L, -0.03 * L], [0.09 * L, -0.02 * L], [0.17 * L, 0.01 * L]], 0, new THREE.Matrix4().makeRotationX(sd * (Math.PI / 2 - 0.6)).premultiply(new THREE.Matrix4().makeTranslation(0.08 * L, -0.07 * L, sd * 0.08 * L))));
  if (kind === 'sperm') { // the narrow lower jaw under the front of the head
    const jaw = new THREE.CylinderGeometry(0.018 * L, 0.012 * L, 0.3 * L, 8, 1); jaw.rotateZ(Math.PI / 2); jaw.translate(0.33 * L, -0.085 * L, 0); setUV(jaw, 0.95, 0.05); parts.push(jaw);
  }
  const g = mergeGeometries(parts.map((x) => x.index ? x.toNonIndexed() : x)); g.computeBoundingBox(); return g;
}
export function deepWhaleTex(kind = 'sperm') {
  return canvasTex(1024, 256, (x, W, H) => {
    const BH = H * FV0, r = rng(kind === 'sperm' ? 41 : 43);
    const g = x.createLinearGradient(0, 0, 0, BH);
    const c = kind === 'sperm' ? ['#6a6866', '#4a4848', '#3a3a3c'] : ['#a89c8c', '#6e6254', '#5a4e42'];
    g.addColorStop(0, c[0]); g.addColorStop(0.3, c[1]); g.addColorStop(0.5, c[2]); g.addColorStop(0.7, c[1]); g.addColorStop(1, c[0]); x.fillStyle = g; x.fillRect(0, 0, W, BH);
    if (kind === 'sperm') { // wrinkled skin behind the head, round scars from the suckers of giant squid
      x.strokeStyle = 'rgba(20,20,22,0.35)'; x.lineWidth = 2; for (let i = 0; i < 90; i++) { const yy = r() * BH; x.beginPath(); x.moveTo(W * r() * 0.6, yy); x.bezierCurveTo(W * (0.2 + r() * 0.4), yy + 6, W * (0.3 + r() * 0.3), yy - 6, W * (0.4 + r() * 0.25), yy); x.stroke(); }
      x.strokeStyle = 'rgba(210,205,200,0.5)'; x.lineWidth = 2; for (let i = 0; i < 60; i++) { x.beginPath(); x.arc(W * (0.55 + r() * 0.42), BH * (0.15 + r() * 0.7), 3 + r() * 6, 0, TAU); x.stroke(); }
      x.fillStyle = 'rgba(230,226,220,0.8)'; x.fillRect(W * 0.98, 0, W * 0.02, BH * 0.25); x.fillRect(W * 0.98, BH * 0.75, W * 0.02, BH * 0.25); // pale lips
    } else { // a pale head and long paired scars from other males' teeth
      const hg = x.createLinearGradient(W * 0.7, 0, W, 0); hg.addColorStop(0, 'rgba(220,212,196,0)'); hg.addColorStop(1, 'rgba(226,218,204,0.9)'); x.fillStyle = hg; x.fillRect(W * 0.7, 0, W * 0.3, BH);
      x.strokeStyle = 'rgba(236,232,224,0.75)'; x.lineWidth = 2.5; for (let i = 0; i < 26; i++) { const u = W * (0.15 + r() * 0.65), v = BH * (0.2 + r() * 0.6), a = (r() - 0.5) * 0.6, L2 = 40 + r() * 90; for (const o of [0, 6]) { x.beginPath(); x.moveTo(u, v + o); x.lineTo(u + Math.cos(a) * L2, v + o + Math.sin(a) * L2); x.stroke(); } }
    }
    for (let i = 0; i < 2000; i++) { x.fillStyle = `rgba(255,255,255,${r() * 0.05})`; x.fillRect(r() * W, r() * BH, 2, 2); }
    x.fillStyle = c[2]; x.fillRect(0, BH, W, H - BH);
  });
}
// ----------------------------------------------------------------------------- vampire squid (Vampyroteuthis infernalis), ~0.28 m; mantle up (+y), the webbed cape below
export function vampireGeo(L = 0.28) {
  const k = L / 0.28, parts = [];
  const prof = [[0.001, 0.16], [0.022, 0.155], [0.04, 0.13], [0.05, 0.09], [0.048, 0.05], [0.052, 0.0]].map(([rr, y]) => new THREE.Vector2(rr * k, y * k));
  const mantle = new THREE.LatheGeometry(prof, 20); setUV(mantle, 0.5, 0.3); parts.push(mantle);
  // the web between the eight arms: a scalloped cape
  const NA = 48, NR = 6, pos = [], idx = [];
  for (let i = 0; i <= NR; i++) { const t = i / NR; for (let j = 0; j <= NA; j++) { const th = j / NA * TAU; const rr = (0.05 + (0.13 * (0.82 + 0.18 * Math.cos(8 * th)) - 0.05) * t) * k; pos.push(Math.cos(th) * rr, -0.11 * Math.pow(t, 0.8) * k, Math.sin(th) * rr); } }
  for (let i = 0; i < NR; i++) for (let j = 0; j < NA; j++) { const a = i * (NA + 1) + j, b = a + NA + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const web = new THREE.BufferGeometry(); web.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); web.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0.5), 2)); web.setIndex(idx); web.computeVertexNormals(); parts.push(web);
  for (let a = 0; a < 8; a++) { const th = (a + 0.5) / 8 * TAU; const arm = new THREE.CylinderGeometry(0.004 * k, 0.0015 * k, 0.15 * k, 5, 1); arm.translate(0, -0.075 * k, 0); arm.rotateZ(-1.0); arm.rotateY(-th); setUV(arm, 0.5, 0.5); parts.push(arm); }
  for (const sd of [-1, 1]) { const fin = new THREE.CircleGeometry(0.03 * k, 12); fin.scale(1, 0.6, 1); fin.rotateY(Math.PI / 2); fin.translate(0, 0.12 * k, sd * 0.06 * k); setUV(fin, 0.5, 0.5); parts.push(fin); }
  const g = mergeGeometries(parts.map((x) => x.index ? x.toNonIndexed() : x)); g.computeBoundingBox(); return g;
}

export { loftBody, finGeo, setUV, FV0 };
