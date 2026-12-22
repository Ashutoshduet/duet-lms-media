// DUET Ocean Lab 360 · Above the waves: the five oceans seen from the surface. You stand on the deck of a small research
// boat, the sea moving round you to the horizon, and watch what lives at the top of each ocean:
//   Southern Ocean: icebergs and the white cliffs of the Antarctic ice shelf, emperor penguins on an ice floe, Weddell and
//     leopard seals hauled out, a group of humpback whales blowing, diving and leaping, orcas cruising past.
//   Arctic Ocean: broken pack ice, a polar bear walking on a floe, walruses resting, narwhals and belugas coming up for air
//     in the leads, a bowhead whale blowing.
//   Indian Ocean: warm blue sea, an atoll low on the horizon, humpbacks and a sperm whale blowing, spinner dolphins leaping.
//   Pacific Ocean: a big humpback group leaping and slapping, orcas, dolphins, a volcanic island far off.
//   Atlantic Ocean: right whales with their V-shaped blow, a pod of common dolphins leaping.
// Sea birds fly over each ocean too (birds.js): albatrosses and Arctic terns in the south, puffins and terns in the Arctic,
// boobies, frigatebirds, gulls, flamingos and pelicans over the Arabian Sea, frigatebirds and boobies by Hawaii, gannets
// off Cape Cod.
// The sky and the sea are drawn here (no pictures): the waves are four Gerstner waves that move the surface, with the sky
// mirrored in them, the sun's glitter, foam on the crests and haze to the horizon. Blows and splashes are particles.
// The animals are the app's real 3D models (models.js); tap one to learn about it, or Look closer.
import * as THREE from 'three';
import { uwMat, setWater } from './water.js';
import { scan } from './models.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import * as P from './proc.js';
import { base, keep } from './places.js';
import { addBirds } from './birds.js';
const ICE = {}; const keepM = (m) => { m.userData.keep = true; return m; };

const { TAU, rng, fbm } = P;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp01 = (v) => Math.min(1, Math.max(0, v));

// each ocean's light, sea and sky
export const OCEANS = {
  southern: { sky: ['#5f9cd4', '#dfeaf2'], sea: ['#0b3550', '#1e6a86'], sun: [0.6, 0.32, -0.74], haze: '#d8e4ec', waves: 0.9, cloud: 0.35, dive: ['polar', 'mcmurdo'] },
  arctic: { sky: ['#7f9db6', '#e4e8ea'], sea: ['#0d3040', '#2a5a68'], sun: [-0.7, 0.18, -0.69], haze: '#dfe3e6', waves: 0.25, cloud: 0.7, dive: ['arctic', 'svalbard'] },
  indian: { sky: ['#2f7fd0', '#cfe6f4'], sea: ['#08456e', '#1a8aa8'], sun: [0.3, 0.62, -0.72], haze: '#cfe2ee', waves: 0.7, cloud: 0.4, dive: ['blue', 'indian'] },
  pacific: { sky: ['#2a72c8', '#d4e6f2'], sea: ['#083c66', '#16769c'], sun: [-0.35, 0.55, -0.76], haze: '#d2e2ee', waves: 1.0, cloud: 0.45, dive: ['blue', 'pacific'] },
  atlantic: { sky: ['#56809f', '#d6dee4'], sea: ['#0a3346', '#245a6c'], sun: [0.45, 0.38, -0.8], haze: '#d4dde3', waves: 1.1, cloud: 0.65, dive: ['blue', 'atlantic'] },
};

// ---------------------------------------------------------------------------- the waves (shared by the sea's look and
// by the animals and floes, which ride them)
function wavesOf(s) { // [dirX, dirZ, steepness, wavelength]
  return [[1, 0.3, 0.16, 38], [0.6, -0.8, 0.12, 21], [-0.3, 1, 0.1, 12], [0.9, 0.5, 0.08, 7]].map(([x, z, st, L]) => { const l = Math.hypot(x, z); return [x / l, z / l, st * s, L]; });
}
function waveHeight(W, x, z, t) { let y = 0; for (const [dx, dz, st, L] of W) { const k = TAU / L, c = Math.sqrt(9.8 / k), a = st / k; y += a * Math.sin(k * (dx * x + dz * z - c * t)); } return y; }

const SEA_VS = `
uniform float uT; uniform vec4 uW[4]; uniform vec3 uCam; uniform sampler2D uIce; varying vec3 vW; varying vec3 vN; varying float vH; varying float vFoam;
void main() {
  vec3 p = position; p.xz += floor(uCam.xz / 4.0) * 4.0;
  float dist = length(p.xz - uCam.xz); float fade = (1.0 - smoothstep(120.0, 420.0, dist)) * (1.0 - 0.9 * texture2D(uIce, p.xz / 320.0 + 0.5).r); // pack ice calms the sea round it
  vec3 q = p; vec3 tx = vec3(1.0, 0.0, 0.0), tz = vec3(0.0, 0.0, 1.0); float h = 0.0, crest = 0.0;
  for (int i = 0; i < 4; i++) {
    vec4 w = uW[i]; float k = 6.2831853 / w.w, c = sqrt(9.8 / k), a = w.z / k * fade; vec2 d = w.xy;
    float f = k * (dot(d, p.xz) - c * uT); float co = cos(f), si = sin(f);
    q.x += d.x * a * co; q.z += d.y * a * co; q.y += a * si; h += a * si; crest += max(0.0, si) * w.z * fade;
    tx += vec3(-d.x * d.x * w.z * si * fade, d.x * w.z * co * fade, -d.x * d.y * w.z * si * fade);
    tz += vec3(-d.x * d.y * w.z * si * fade, d.y * w.z * co * fade, -d.y * d.y * w.z * si * fade);
  }
  vN = normalize(cross(tz, tx)); vW = q; vH = h; vFoam = crest;
  gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.0);
}`;
const SEA_FS = `
uniform vec3 uDeep, uShallow, uSkyTop, uSkyHor, uSunDir, uHaze; uniform float uT;
varying vec3 vW; varying vec3 vN; varying float vH; varying float vFoam;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
void main() {
  vec3 toC = cameraPosition - vW; float dist = length(toC); vec3 v = toC / dist;
  // small ripples on top of the big waves
  vec2 rp = vW.xz * 0.9; float e = 0.12;
  float r0 = noise(rp + uT * 0.6) + 0.5 * noise(rp * 2.3 - uT * 0.9);
  float rx = noise(rp + vec2(e, 0.0) + uT * 0.6) + 0.5 * noise((rp + vec2(e, 0.0)) * 2.3 - uT * 0.9);
  float rz = noise(rp + vec2(0.0, e) + uT * 0.6) + 0.5 * noise((rp + vec2(0.0, e)) * 2.3 - uT * 0.9);
  float rip = 0.35 * (1.0 - smoothstep(20.0, 160.0, dist));
  vec3 n = normalize(vN + vec3(r0 - rx, 0.0, r0 - rz) * rip / e * 0.12);
  float fres = 0.02 + 0.98 * pow(clamp(1.0 - dot(n, v), 0.0, 1.0), 5.0);
  vec3 r = reflect(-v, n); r.y = abs(r.y);
  vec3 sky = mix(uSkyHor, uSkyTop, pow(clamp(r.y, 0.0, 1.0), 0.55));
  vec3 body = mix(uDeep, uShallow, clamp(0.35 + vH * 0.25 + max(0.0, n.y - 0.85) * 1.5, 0.0, 1.0));
  vec3 col = mix(body, sky, clamp(fres, 0.0, 1.0));
  float sp = pow(max(dot(r, uSunDir), 0.0), 420.0) * 6.0 + pow(max(dot(r, uSunDir), 0.0), 30.0) * 0.25; col += vec3(1.0, 0.96, 0.88) * sp;
  float foam = smoothstep(0.55, 1.1, vFoam * 3.2 + noise(vW.xz * 0.35 + uT * 0.2) * 0.6 - 0.3) * (1.0 - smoothstep(60.0, 260.0, dist));
  col = mix(col, vec3(0.92, 0.95, 0.97), foam * 0.75);
  col = mix(col, uHaze, 1.0 - exp(-dist * 0.0032));
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const SKY_VS = `varying vec3 vD; void main() { vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`;
const SKY_FS = `
uniform vec3 uTop, uHor, uSunDir, uHaze; uniform float uCloud, uT; varying vec3 vD;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * noise(p); p *= 2.03; a *= 0.5; } return s; }
void main() {
  vec3 d = normalize(vD); float h = max(d.y, 0.0);
  vec3 col = mix(uHor, uTop, pow(h, 0.45));
  float s = max(dot(d, uSunDir), 0.0); col += vec3(1.0, 0.95, 0.85) * (pow(s, 900.0) * 30.0 + pow(s, 12.0) * 0.25);
  if (d.y > 0.0) { vec2 cp = d.xz / (d.y + 0.12) * 1.6 + vec2(uT * 0.004, uT * 0.002); float c = smoothstep(1.0 - uCloud * 0.9, 1.25 - uCloud * 0.6, fbm(cp) + 0.25);
    vec3 cc = mix(vec3(0.78, 0.81, 0.85), vec3(1.0), clamp(fbm(cp * 1.7 + 3.0) * 1.4, 0.0, 1.0)) + vec3(1.0, 0.95, 0.85) * pow(s, 6.0) * 0.3;
    col = mix(col, cc, c * smoothstep(0.0, 0.18, d.y)); }
  col = mix(col, uHaze, (1.0 - smoothstep(0.0, 0.08, d.y)) * 0.8); if (d.y < 0.0) col = uHaze;
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const lin = (hex) => new THREE.Color(hex);

// ---------------------------------------------------------------------------- blows and splashes: one particle system
class Spray {
  constructor(n = 1600) {
    this.n = n; this.i = 0; const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(n * 3); this.vel = new Float32Array(n * 3); this.age = new Float32Array(n).fill(9); this.life = new Float32Array(n).fill(1); this.size = new Float32Array(n);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('aAge', new THREE.BufferAttribute(this.age, 1)); g.setAttribute('aLife', new THREE.BufferAttribute(this.life, 1)); g.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1));
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uScale: { value: 600 } },
      vertexShader: `attribute float aAge, aLife, aSize; uniform float uScale; varying float vA; void main() { float t = aAge / aLife; vA = t < 1.0 ? (1.0 - t) * smoothstep(0.0, 0.08, t) : 0.0; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = t < 1.0 ? aSize * (0.6 + t * 1.6) * uScale / -mv.z : 0.0; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying float vA; void main() { vec2 c = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.1, length(c)) * vA * 0.55; if (a < 0.01) discard; gl_FragColor = vec4(0.95, 0.97, 1.0, a); }` });
    this.points = new THREE.Points(g, this.mat); this.points.frustumCulled = false; this.points.renderOrder = 30;
  }
  emit(p, v, spread, life, size, count) {
    for (let k = 0; k < count; k++) { const i = this.i = (this.i + 1) % this.n, j = i * 3;
      this.pos[j] = p.x + (Math.random() - 0.5) * spread * 0.3; this.pos[j + 1] = p.y; this.pos[j + 2] = p.z + (Math.random() - 0.5) * spread * 0.3;
      this.vel[j] = v.x + (Math.random() - 0.5) * spread; this.vel[j + 1] = v.y * (0.6 + Math.random() * 0.5); this.vel[j + 2] = v.z + (Math.random() - 0.5) * spread;
      this.age[i] = 0; this.life[i] = life * (0.7 + Math.random() * 0.6); this.size[i] = size * (0.6 + Math.random() * 0.8); }
  }
  blow(p, h = 1, vShape = false) { // a whale's breath: a column of mist (a right whale's splits into a V)
    if (vShape) { for (const s of [-1, 1]) this.emit(p, V(s * 1.6, 7 * h, 0), 0.9, 2.2, 1.2, 40); } else this.emit(p, V(0, 8 * h, 0), 1.4, 2.4, 1.3, 70);
  }
  splash(p, big) { this.emit(p, V(0, big ? 9 : 4, 0), big ? 7 : 3, big ? 2.6 : 1.4, big ? 2.2 : 0.9, big ? 260 : 40); }
  update(dt, wind) {
    for (let i = 0; i < this.n; i++) { if (this.age[i] >= this.life[i]) continue; const j = i * 3; this.age[i] += dt;
      this.vel[j + 1] -= 9.8 * dt * 0.55; this.vel[j] = this.vel[j] * (1 - dt * 0.8) + wind.x * dt; this.vel[j + 2] = this.vel[j + 2] * (1 - dt * 0.8) + wind.z * dt;
      this.pos[j] += this.vel[j] * dt; this.pos[j + 1] += this.vel[j + 1] * dt; this.pos[j + 2] += this.vel[j + 2] * dt; if (this.pos[j + 1] < -0.5) this.age[i] = this.life[i]; }
    const g = this.points.geometry; g.attributes.position.needsUpdate = true; g.attributes.aAge.needsUpdate = true; g.attributes.aLife.needsUpdate = true; g.attributes.aSize.needsUpdate = true;
  }
}

// ---------------------------------------------------------------------------- ice
function icebergGeo(seed, tabular, size) {
  const r = rng(seed); let g;
  if (tabular) { // a flat-topped berg broken off an ice shelf: steep cliffs, a flat snowy top
    const sh = new THREE.Shape(), N = 18; for (let i = 0; i < N; i++) { const a = (i / N) * TAU, rr = size * (0.7 + r() * 0.45) * (i % 2 ? 1 : 0.92); const x = Math.cos(a) * rr * 1.5, z = Math.sin(a) * rr; i ? sh.lineTo(x, z) : sh.moveTo(x, z); }
    g = new THREE.ExtrudeGeometry(sh, { depth: size * 0.55, bevelEnabled: true, bevelSize: size * 0.08, bevelThickness: size * 0.06, bevelSegments: 2, curveSegments: 2, steps: 4 }); g.rotateX(-Math.PI / 2); g.translate(0, -size * 0.12, 0);
  } else { g = new THREE.IcosahedronGeometry(size, 3); g.scale(1.1, 1.5, 0.9); }
  if (g.index) g = g.toNonIndexed(); const p = g.attributes.position, v = V();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = fbm(v.x * 0.07 + seed, v.y * 0.09, v.z * 0.07, 4) - 0.5;
    if (tabular) { if (v.y > size * 0.3) v.y += n * size * 0.05; else { v.x += n * size * 0.25; v.z += n * size * 0.25; } } else v.multiplyScalar(1 + n * 0.55);
    if (v.y < -1) v.y = -1 - (v.y + 1) * 0.15; p.setXYZ(i, v.x, v.y, v.z); }
  g = toCreasedNormals(g, tabular ? 0.45 : 0.9); // rounded ice reads smooth, cliff edges and flat tops stay sharp (no flat facets)
  { const p2 = g.attributes.position, nn = g.attributes.normal, col = new Float32Array(p2.count * 3), top = tabular ? size * 0.42 : size * 1.2;
    for (let i = 0; i < p2.count; i++) { const y = p2.getY(i), up = nn.getY(i), h = clamp01(y / top), n = fbm(p2.getX(i) * 0.12 + seed, y * 0.2, p2.getZ(i) * 0.12, 3);
      const snow = clamp01((up - 0.55) * 3) * (0.85 + h * 0.15), blue = (1 - snow) * (0.35 + (1 - h) * 0.4 + n * 0.25); // snow on what faces up; old glacier ice shows blue in the cliffs, bluer low down
      col.set([1 - blue * 0.42, 1 - blue * 0.16, 1 - blue * 0.02].map((c) => c * (0.9 + n * 0.16)), i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); }
  return g;
}
function iceTexture() { // wind-packed snow: soft drifts, fine grain and the odd glint; seamless (the noise wraps round)
  return P.canvasTex(128, 128, (x, W, H) => { const r = rng(11), im = x.createImageData(W, H), d = im.data, N = (u, v, f) => fbm(u * f, 3.7 + f, v * f, 3), T = (u, v, f) => { const a = (1 - u) * (1 - v), b = u * (1 - v), c = (1 - u) * v, e = u * v; return (N(u, v, f) * a + N(u - 1, v, f) * b + N(u, v - 1, f) * c + N(u - 1, v - 1, f) * e) / Math.sqrt(a * a + b * b + c * c + e * e); }; // seamless by blending four shifted copies, rescaled so the grain is as strong in the middle of a tile as at its edges (no grid)
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const u = i / W, v = j / H, drift = T(u, v, 3), grain = T(u, v, 14) * 0.8, k = (j * W + i) * 4;
      const b = 0.93 + drift * 0.24 + grain * 0.14 + (r() - 0.5) * 0.04, blue = Math.max(0, -drift) * 0.3; // fbm is centred on 0: hollows between drifts lie in blue shade
      d[k] = 255 * Math.min(1, b - blue * 0.9); d[k + 1] = 255 * Math.min(1, b - blue * 0.35); d[k + 2] = 255 * Math.min(1, b + 0.04); d[k + 3] = 255; if (r() < 0.004) d[k] = d[k + 1] = d[k + 2] = 255; }
    x.putImageData(im, 0, 0); });
}
const iceTex4 = () => { const t = iceTexture(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.25, 0.25); t.needsUpdate = true; return t; }; // tiled (not clamped: a clamped edge smears into streaks), one tile every 4 m
function floeGeo(seed, w, d) { // a flat floe of sea ice
  const r = rng(seed), sh = new THREE.Shape(), N = 14; for (let i = 0; i < N; i++) { const a = (i / N) * TAU, rr = 0.75 + r() * 0.35; const x = Math.cos(a) * w * rr, z = Math.sin(a) * d * rr; i ? sh.lineTo(x, z) : sh.moveTo(x, z); }
  let g = new THREE.ExtrudeGeometry(sh, { depth: 0.7, bevelEnabled: true, bevelSize: 0.25, bevelThickness: 0.2, bevelSegments: 2, curveSegments: 1 }); g.rotateX(-Math.PI / 2); g.translate(0, -0.25, 0); g = toCreasedNormals(g, 0.3); { const p = g.attributes.position, nn = g.attributes.normal; let top = -1e9; for (let i = 0; i < p.count; i++) top = Math.max(top, p.getY(i)); for (let i = 0; i < p.count; i++) if (p.getY(i) > top - 0.005) nn.setXYZ(i, 0, 1, 0); } // the flat top lit as one flat face (its few long triangles would show any bend as streaks); its top about 0.65 m out of the water
  { const p = g.attributes.position, nn = g.attributes.normal, col = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const up = nn.getY(i), n = fbm(p.getX(i) * 0.3 + seed, 0.5, p.getZ(i) * 0.3, 3), side = clamp01(1 - up * 1.4), wet = clamp01(0.4 - p.getY(i)) * 1.5;
    const k = up > 0.8 ? 1 : 0.88 + n * 0.2; col.set([1 - side * 0.3 - wet * 0.15, 1 - side * 0.1 - wet * 0.05, 1 - wet * 0.02].map((c) => c * k), i * 3); } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); } // snow on top (one colour: the top is a few long triangles, so its detail comes from the texture), blue-green ice in the sides, darker where the sea washes it
  return g;
}
// a long line of white ice cliffs or snowy mountains far off, closing part of the horizon
function farRange(seed, R, h, arc0, arc1, col) {
  const r = rng(seed), N = 160, pos = [], idx = [];
  for (let i = 0; i <= N; i++) { const a = arc0 + (arc1 - arc0) * (i / N), x = Math.cos(a) * R, z = Math.sin(a) * R; const top = h * (0.55 + fbm(i * 0.05 + seed, 0, 0, 4) * 0.9) * Math.sin(Math.PI * i / N) ** 0.3;
    pos.push(x, -2, z, x, top, z); if (i < N) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, fog: false }); return new THREE.Mesh(g, m);
}
// the boat you stand on: a small grey research boat's bow and deck
function boat() {
  const g = new THREE.Group(); const hullM = uwMat({ color: 0xd8dde2, caus: 0 }), deckM = uwMat({ color: 0x6b7178, caus: 0 }), railM = uwMat({ color: 0xe9a23b, caus: 0 });
  const sh = new THREE.Shape(); sh.moveTo(-2.2, -3); sh.lineTo(2.2, -3); sh.lineTo(2.0, 2.2); sh.quadraticCurveTo(0, 5.5, -2.0, 2.2); sh.lineTo(-2.2, -3);
  const deck = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.25, bevelEnabled: false }), deckM); deck.rotation.x = -Math.PI / 2; deck.position.y = 0.95; g.add(deck);
  const hull = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 1.6, bevelEnabled: true, bevelSize: 0.15, bevelThickness: 0.1, bevelSegments: 1 }), hullM); hull.rotation.x = -Math.PI / 2; hull.position.y = -0.7; g.add(hull);
  const rail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-2.1, 1.9, 3), V(-1.9, 1.9, -2.2), V(0, 1.9, -3.75), V(1.9, 1.9, -2.2), V(2.1, 1.9, 3)]), 60, 0.04, 6), railM); g.add(rail);
  for (const [x, z] of [[-2.05, 2.5], [-2, 0], [-1.9, -2.2], [-1, -3.3], [0, -3.7], [1, -3.3], [1.9, -2.2], [2, 0], [2.05, 2.5]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.95, 5), railM); p.position.set(x, 1.45, z); g.add(p); }
  return g;
}

// ---------------------------------------------------------------------------- animals at the surface
// a whale that cruises with its back just breaking the water, blows, dives with its tail up, and now and then leaps
function whaleLife(P0, sp, o) {
  const w = scan(o.model, { play: true, centreY: true }); P0.add(w); const L = o.len, r = rng(o.seed);
  w.rotation.order = 'YZX'; let st = 'cruise', t = r() * 6, next = 6 + r() * 8, x = o.x, z = o.z, hd = o.hd, vy = 0, y = -L * 0.12, roll = 0, blowT = 2 + r() * 3;
  const fwd = () => V(Math.cos(hd), 0, -Math.sin(hd));
  P0.ticks.push((dt) => {
    t += dt; const sp0 = o.speed;
    if (st === 'cruise') { // a slow roll of the back through the surface; a blow each time the head comes up
      const ph = t * 0.6; y = -L * 0.1 + Math.sin(ph) * L * 0.05; w.rotation.z = Math.cos(ph) * 0.06; roll *= 0.97;
      blowT -= dt; if (blowT < 0 && Math.sin(ph) > 0.6) { blowT = 5 + r() * 6; const h = w.localToWorld(V(L * 0.32, L * 0.05, 0)); h.y = 0.3; sp.blow(h, o.blowH || 1, o.vBlow); }
      x += fwd().x * sp0 * dt; z += fwd().z * sp0 * dt; hd += Math.sin(t * 0.13 + o.seed) * 0.05 * dt;
      const d = Math.hypot(x - o.x, z - o.z); if (d > o.roam) hd += 0.4 * dt; // stay near its spot
      if (t > next) { t = 0; st = o.leap && r() < o.leap ? 'deep' : 'dive'; }
    } else if (st === 'dive') { // the tail lifts out of the water as it goes down, then it is gone a while
      const k = Math.min(1, t / 4); w.rotation.z = -k * 1.1; y = -L * 0.1 - k * k * L * 0.6;
      x += fwd().x * sp0 * dt * (1 - k * 0.5); z += fwd().z * sp0 * dt * (1 - k * 0.5);
      if (t > 4) { w.visible = false; } if (t > 14 + r() * 4) { w.visible = true; st = 'cruise'; t = 0; next = 8 + r() * 10; w.rotation.z = 0; }
    } else if (st === 'deep') { // below, getting ready to leap
      w.visible = false; if (t > 3) { st = 'leap'; t = 0; vy = Math.sqrt(2 * 9.8 * L * 0.7); y = -L * 0.42; w.visible = true; roll = 0; } // a breach: most of the body clears the water
    } else if (st === 'leap') { // up out of the water, twisting on its side, and back in with a great splash
      const was = y; vy -= 9.8 * dt; y += vy * dt; x += fwd().x * 2.5 * dt; z += fwd().z * 2.5 * dt;
      w.rotation.z = Math.atan2(vy, 3.0) * 0.9; roll = Math.min(1.5, roll + dt * 1.1); w.rotation.x = roll;
      if (was < 0 && y >= 0) sp.splash(V(x, 0, z), false);
      if (was > -L * 0.1 && y <= -L * 0.1 && vy < 0) { sp.splash(V(x, 0, z).addScaledVector(fwd(), L * 0.2), true); }
      if (y < -L * 0.5) { st = 'cruise'; t = 0; next = 10 + r() * 12; w.rotation.x = 0; roll = 0; }
    }
    const db = Math.hypot(x, z); if (db < 22) { if (db > 0.01) { x *= 22 / db; z *= 22 / db; } else { x = 22; z = 0; } hd += 0.6 * dt; } // never through the boat
    w.rotation.y = hd; w.position.set(x, y, z);
  });
  (P0.whales ||= []).push({ w, leap: () => { if (o.leap !== 0) { st = 'deep'; t = 3; } }, blow: () => { blowT = 0; } }); // (tests: make it leap now)
  P0.animal(o.id, w, L * 0.4); return w;
}
// dolphins leaping in a line: each arcs out of the water and back, over and over
function dolphinPod(P0, sp, o) {
  const r = rng(o.seed); const list = [];
  for (let i = 0; i < o.n; i++) { const d = scan(o.model || 'dolphin', { play: true, centreY: true }); d.rotation.order = 'YZX'; P0.add(d); list.push({ d, off: V((r() - 0.5) * o.spread, 0, (r() - 0.5) * o.spread * 0.6), ph: r() * TAU, sp: 0.9 + r() * 0.25, was: 0 }); if (i < 2) P0.animal(o.id, d, 1.2); }
  let t = 0; P0.ticks.push((dt) => {
    t += dt; const c = V(o.x + Math.cos(t * o.turn) * o.r, 0, o.z + Math.sin(t * o.turn) * o.r * 0.6), hd = Math.atan2(-(Math.cos(t * o.turn) * o.r * 0.6 * o.turn), -Math.sin(t * o.turn) * o.r * o.turn);
    for (const q of list) { const ph = t * 2.2 * q.sp + q.ph, s = Math.sin(ph); const y = s > 0 ? s * o.jump : s * 0.8 - 0.3, vy = Math.cos(ph);
      const p = c.clone().add(q.off.clone().applyAxisAngle(V(0, 1, 0), hd)); q.d.position.set(p.x, y, p.z); q.d.rotation.y = hd; q.d.rotation.z = s > 0 ? vy * 0.7 : vy * 0.25;
      if ((q.was < 0) !== (y < 0)) sp.splash(V(p.x, 0, p.z), false); q.was = y; }
  });
}
// orcas, narwhals, belugas: they come up to breathe, dorsal fins or backs cutting the surface, then sink again
function surfacers(P0, sp, o) {
  const r = rng(o.seed); for (let i = 0; i < o.n; i++) {
    const a = scan(o.model, { play: true, centreY: true }); a.rotation.order = 'YZX'; P0.add(a); if (i < 2) P0.animal(o.id, a, o.len * 0.4);
    const off = V((r() - 0.5) * o.spread, 0, (r() - 0.5) * o.spread), ph0 = r() * TAU; let blown = 0;
    P0.ticks.push((dt) => { const t = (P0._t || 0), hd = o.hd + Math.sin(t * 0.03 + i) * 0.3; const dir = V(Math.cos(hd), 0, -Math.sin(hd)); const s = ((t * o.speed + i * 7) % o.path) - o.path / 2;
      const ph = t * 0.7 + ph0, up = Math.sin(ph); a.position.set(o.x + dir.x * s + off.x, -o.len * 0.14 + Math.max(-0.6, up) * o.len * 0.1, o.z + dir.z * s + off.z); a.rotation.y = hd; a.rotation.z = Math.cos(ph) * 0.12;
      if (o.blow && up > 0.85 && t - blown > 6) { blown = t; const h = a.localToWorld(V(o.len * 0.3, o.len * 0.06, 0)); h.y = 0.2; sp.blow(h, o.blow); } });
  }
}
// a raft: a floe and whatever rests on it rise and fall with the swell at its middle
function raft(P0, x, z) { const g = new THREE.Group(); P0.add(g); P0.ticks.push(() => { g.position.y = P0.waveAt ? P0.waveAt(x, z) : 0; }); return g; }
// ice you can stand on: a floe (riding the swell) or a flat-topped berg; its outline is a slightly shrunk ellipse
function walkable(P0, x, z, w, d, rot, top, swell = true) { (P0.ice ||= []).push({ x, z, w: w * 0.72, d: d * 0.72, c: Math.cos(rot), s: Math.sin(rot), top, swell, R2: Math.max(w, d) ** 2 }); }
// animals resting on a floe or berg
function onIce(P0, model, id, n, o) {
  const r = rng(o.seed); for (let i = 0; i < n; i++) { let a = scan(model, { play: o.play !== false, k: o.k ?? 1 });
    if (o.stand) { const g = new THREE.Group(); a.rotation.z = Math.PI / 2; a.position.set(o.stand[1] || 0, o.stand[0] / 2, 0); g.add(a); a = g; } // the scan is laid flat to swim (head +x, feet at its middle): stood on its feet, belly forward; o.stand = [length, body depth / 2] (the scan arrives later, so no box yet)
    a.position.set(o.x + (r() - 0.5) * o.w, o.y, o.z + (r() - 0.5) * o.d); a.rotation.y = r() * TAU; (o.raft || P0).add(a); if (i < 3) P0.animal(id, a, o.r || 0.8, o.yc || 0.4);
    if (o.walk && i < o.walk) { // it wanders its floe: walks to a spot, stops to look round or sniff, turns and walks on
      const w = a, tg = V(), sp0 = (o.walkSp ?? 0.5) * (0.8 + r() * 0.4); let rest = r() * 3, yaw = w.rotation.y, step = 0;
      const pick = () => { const an = r() * TAU, q = Math.sqrt(r()); tg.set(o.x + Math.cos(an) * o.walkR * q, 0, o.z + Math.sin(an) * o.walkR * 0.6 * q); };
      pick(); P0.ticks.push((dt) => { dt = Math.min(dt, 0.1); const dx = tg.x - w.position.x, dz = tg.z - w.position.z, L = Math.hypot(dx, dz);
        if (rest > 0) { rest -= dt; w.rotation.z = 0; if (rest <= 0) pick(); return; }
        if (L < 0.3) { rest = 1.5 + r() * 5; return; }
        let dy = Math.atan2(-dz, dx) - yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); yaw += Math.max(-dt * 1.2, Math.min(dt * 1.2, dy)); w.rotation.y = yaw; // turn first, then walk
        if (Math.abs(dy) < 0.6) { const v = sp0 * dt; w.position.x += Math.cos(yaw) * v; w.position.z -= Math.sin(yaw) * v; step += v * 6; w.rotation.z = Math.sin(step) * 0.04; } }); } }
}

// ---------------------------------------------------------------------------- each ocean
function southern(P0, sp, r, iceM) {
  P0.add(farRange(3, 420, 26, -2.2, -0.6, '#eef4f8')); // the white cliffs of the ice shelf, far off
  for (let i = 0; i < 7; i++) { const tab = i % 3 !== 2, s = tab ? 18 + r() * 22 : 9 + r() * 8, a = -1.9 + i * 0.55 + r() * 0.2, d = 120 + r() * 220; const b = new THREE.Mesh(icebergGeo(20 + i, tab, s), iceM); b.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); b.rotation.y = r() * TAU; P0.add(b); if (tab) walkable(P0, b.position.x, b.position.z, s * 0.75 * 1.5, s * 0.75, b.rotation.y, s * 0.45, false); } // only the flat-topped bergs can be stood on
  const R1 = raft(P0, -10, -19), floe = new THREE.Mesh(floeGeo(5, 12, 7), iceM.userData.floeM); floe.position.set(-10, 0.05, -19); R1.add(floe); walkable(P0, -10, -19, 12, 7, 0, 0.7); // the penguins' floe
  onIce(P0, 'emperor_far', 'emperor', 26, { x: -10, y: 0.68, z: -19, w: 14, d: 6, seed: 7, walk: 6, walkR: 4.5, walkSp: 0.3, r: 0.6, yc: 0.6, stand: [1.15, 0.2], play: false, raft: R1 });
  const R2 = raft(P0, 15, -26), floe2 = new THREE.Mesh(floeGeo(6, 9, 6), iceM.userData.floeM); floe2.position.set(15, 0.05, -26); R2.add(floe2); walkable(P0, 15, -26, 9, 6, 0, 0.7);
  onIce(P0, 'seal', 'weddell', 2, { x: 15, y: 0.62, z: -26, w: 8, d: 4, seed: 9, r: 1.2, yc: 0.3, raft: R2 });
  onIce(P0, 'leopardseal', 'leopardseal', 1, { x: 18, y: 0.62, z: -24, w: 2, d: 2, seed: 10, r: 1.2, yc: 0.3, raft: R2 });
  for (let i = 0; i < 4; i++) whaleLife(P0, sp, { model: 'humpback', id: 'humpback', len: 14, x: -36 + i * 24, z: -52 - (i % 2) * 26, hd: 0.3 + i * 0.4, speed: 1.6, roam: 34, seed: 30 + i, leap: 0.65, blowH: 0.8 });
  surfacers(P0, sp, { model: 'orca', id: 'orca', n: 3, len: 7, x: -40, z: -38, hd: 2.6, speed: 2.2, path: 140, spread: 10, seed: 40, blow: 0.5 });
  P0.finds = ['emperor', 'humpback', 'orca', 'weddell', 'leopardseal'];
}
function arctic(P0, sp, r, iceM) {
  P0.add(farRange(4, 430, 34, 2.4, 3.9, '#e6ebee')); // snowy Svalbard mountains far off
  for (let i = 0; i < 46; i++) { const a = r() * TAU, d = 18 + r() * 200, fw = 3 + r() * 12, fd = 2 + r() * 8; if (Math.abs(Math.atan2(Math.sin(a + 1.57), Math.cos(a + 1.57))) < 0.35 && d < 90) continue; // a lead of open water ahead of you
    if (d - Math.max(fw, fd) * 1.1 < 9) continue; // none touching the boat
    const f = new THREE.Mesh(floeGeo(50 + i, fw, fd), iceM.userData.floeM); f.position.set(Math.cos(a) * d, 0.05, Math.sin(a) * d); f.rotation.y = r() * TAU; raft(P0, f.position.x, f.position.z).add(f); walkable(P0, f.position.x, f.position.z, fw, fd, f.rotation.y, 0.7); }
  const R1 = raft(P0, -13, -21), big = new THREE.Mesh(floeGeo(90, 12, 8), iceM.userData.floeM); big.position.set(-13, 0.05, -21); R1.add(big); walkable(P0, -13, -21, 12, 8, 0, 0.7);
  onIce(P0, 'polarbear', 'polarbear', 1, { x: -13, y: 0.68, z: -21, w: 4, d: 3, seed: 3, walk: 1, walkR: 7, walkSp: 0.7, r: 1.4, yc: 0.7, raft: R1 });
  const R2 = raft(P0, 18, -28), wf = new THREE.Mesh(floeGeo(91, 10, 7), iceM.userData.floeM); wf.position.set(18, 0.05, -28); R2.add(wf); walkable(P0, 18, -28, 10, 7, 0, 0.7);
  onIce(P0, 'walrus_far', 'walrus', 4, { x: 18, y: 0.62, z: -28, w: 9, d: 5, seed: 4, r: 1.6, yc: 0.5, raft: R2 });
  surfacers(P0, sp, { model: 'narwhal_far', id: 'narwhal', n: 4, len: 6, x: 0, z: -48, hd: 1.57, speed: 1.4, path: 120, spread: 8, seed: 5 });
  surfacers(P0, sp, { model: 'beluga_far', id: 'beluga', n: 4, len: 4, x: 6, z: -32, hd: -1.2, speed: 1.2, path: 100, spread: 9, seed: 6, blow: 0.35 });
  whaleLife(P0, sp, { model: 'bowhead', id: 'bowhead', len: 15, x: 40, z: -80, hd: 2.4, speed: 1.0, roam: 30, seed: 7, leap: 0, blowH: 1, vBlow: true });
  P0.finds = ['polarbear', 'walrus', 'narwhal', 'beluga', 'bowhead'];
}
function warm(P0, sp, r, which) {
  const land = which === 'indian' ? ['#7f9a6e', 6, 0.35, 0.65] : which === 'pacific' ? ['#4f6a5a', 40, -2.6, -2.2] : null; // a low atoll / a volcanic island far off
  if (land) P0.add(farRange(which === 'indian' ? 8 : 9, 440, land[1], land[2], land[3], land[0]));
  if (which === 'indian') {
    for (let i = 0; i < 3; i++) whaleLife(P0, sp, { model: 'humpback', id: 'humpback', len: 14, x: -40 + i * 30, z: -55 - i * 14, hd: 0.8 + i * 0.3, speed: 1.4, roam: 32, seed: 60 + i, leap: 0.6 });
    whaleLife(P0, sp, { model: 'spermwhale', id: 'spermwhale', len: 15, x: 50, z: -95, hd: 2.8, speed: 1.0, roam: 30, seed: 66, leap: 0, blowH: 0.7 });
    dolphinPod(P0, sp, { id: 'dolphin', n: 12, x: 0, z: -30, r: 18, turn: 0.08, spread: 14, jump: 1.6, seed: 61 });
    P0.finds = ['humpback', 'spermwhale', 'dolphin'];
  } else if (which === 'pacific') {
    for (let i = 0; i < 6; i++) whaleLife(P0, sp, { model: 'humpback', id: 'humpback', len: 14, x: -65 + i * 26, z: -50 - (i % 3) * 20, hd: 0.2 + i * 0.5, speed: 1.6, roam: 34, seed: 70 + i, leap: 0.65 });
    surfacers(P0, sp, { model: 'orca', id: 'orca', n: 4, len: 7, x: 30, z: -36, hd: 2.9, speed: 2.4, path: 170, spread: 12, seed: 75, blow: 0.5 });
    dolphinPod(P0, sp, { id: 'dolphin', n: 10, x: -14, z: -28, r: 20, turn: -0.07, spread: 12, jump: 1.5, seed: 76 });
    P0.finds = ['humpback', 'orca', 'dolphin'];
  } else {
    for (let i = 0; i < 3; i++) whaleLife(P0, sp, { model: 'whale', id: 'whale', len: 15, x: -30 + i * 35, z: -55 - i * 16, hd: 0.6 + i * 0.5, speed: 1.1, roam: 30, seed: 80 + i, leap: 0.4, vBlow: true });
    dolphinPod(P0, sp, { id: 'dolphin', n: 14, x: 8, z: -30, r: 20, turn: 0.09, spread: 16, jump: 1.7, seed: 81 });
    P0.finds = ['whale', 'dolphin'];
  }
}

export async function surface(ctx) {
  const P0 = base('surface', 'air'); P0.air = true; P0.noRays = true;
  P0.start = { p: V(0, 1.2 + 1.6, 1.2), yaw: 0, pitch: -0.06 }; // your eyes on the boat's deck
  P0.bounds = { r: 160, top: 40, bottom: 1.6 };
  // what you stand on (your eyes 1.6 m above it): the boat's deck, any floe or flat berg, or else you hover low over the
  // open sea (eyes 2.4 m up, like on a low deck); the camera sits 0.6 m above the "floor", so each is 1.0 m under the eyes' rest
  P0.onIce = (x, z) => (P0.ice || []).some((s) => { const dx = x - s.x, dz = z - s.z; if (dx * dx + dz * dz > s.R2) return false; const lx = dx * s.c - dz * s.s, lz = dx * s.s + dz * s.c; return (lx / s.w) ** 2 + (lz / s.d) ** 2 < 1; });
  P0.floor = (x, z) => { let f = 1.8; if (Math.abs(x) < 2.1 && z > 1.2 - 3.6 && z < 1.2 + 2.9) f = 2.2;
    for (const s of P0.ice || []) { const dx = x - s.x, dz = z - s.z; if (dx * dx + dz * dz > s.R2) continue; const lx = dx * s.c - dz * s.s, lz = dx * s.s + dz * s.c;
      if ((lx / s.w) ** 2 + (lz / s.d) ** 2 < 1) f = Math.max(f, s.top + (s.swell && P0.waveAt ? P0.waveAt(x, z) : 0) + 1.0); }
    return f; };
  const sp = new Spray(ctx.q >= 2 ? 1800 : 1100); P0.add(sp.points);
  // where the floes are (a 128 × 128 map of the 320 m round you): the sea's waves die down there, as they do in pack ice,
  // so the floes ride a gentle swell and the sea never washes over their tops
  const ICEN = 128; if (!ICE.map) { ICE.data = new Uint8Array(ICEN * ICEN * 4); ICE.map = keep(new THREE.DataTexture(ICE.data, ICEN, ICEN)); ICE.map.magFilter = ICE.map.minFilter = THREE.LinearFilter; } // one map for every visit (kept, so none pile up)
  const iceData = ICE.data, iceMap = ICE.map; iceMap.needsUpdate = true;
  const calm = (x, z) => { const u = (x / 320 + 0.5) * ICEN - 0.5, v = (z / 320 + 0.5) * ICEN - 0.5; if (u < 0 || v < 0 || u >= ICEN - 1 || v >= ICEN - 1) return 0; const i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, g = (a, b) => iceData[((j + b) * ICEN + i + a) * 4] / 255;
    return (g(0, 0) * (1 - fu) + g(1, 0) * fu) * (1 - fv) + (g(0, 1) * (1 - fu) + g(1, 1) * fu) * fv; };
  const drawIce = () => { iceData.fill(0); for (const s of P0.ice || []) { if (!s.swell) continue; const W0 = s.w / 0.72, D0 = s.d / 0.72, R = Math.max(W0, D0) + 6, c0 = Math.floor((s.x - R) / 320 * ICEN + ICEN / 2), c1 = Math.ceil((s.x + R) / 320 * ICEN + ICEN / 2), r0 = Math.floor((s.z - R) / 320 * ICEN + ICEN / 2), r1 = Math.ceil((s.z + R) / 320 * ICEN + ICEN / 2);
      for (let j = Math.max(1, r0); j <= Math.min(ICEN - 2, r1); j++) for (let i = Math.max(1, c0); i <= Math.min(ICEN - 2, c1); i++) { /* the map's border stays 0: its edge is stretched out to the horizon */ const x = ((i + 0.5) / ICEN - 0.5) * 320, z = ((j + 0.5) / ICEN - 0.5) * 320, dx = x - s.x, dz = z - s.z, lx = dx * s.c - dz * s.s, lz = dx * s.s + dz * s.c;
        const e = Math.hypot(lx / W0, lz / D0), cov = Math.min(1, Math.max(0, 1 - (e - 1) * Math.max(W0, D0) / 6)), k = (j * ICEN + i) * 4; iceData[k] = Math.max(iceData[k], Math.round(cov * 255)); } }
    iceMap.needsUpdate = true; };
  const seaU = { uT: { value: 0 }, uW: { value: [] }, uCam: { value: V() }, uIce: { value: iceMap }, uDeep: { value: lin('#0b3550') }, uShallow: { value: lin('#1e6a86') }, uSkyTop: { value: lin('#5f9cd4') }, uSkyHor: { value: lin('#dfeaf2') }, uSunDir: { value: V(0, 1, 0) }, uHaze: { value: lin('#d8e4ec') } };
  const seg = ctx.q >= 2 ? 220 : ctx.q >= 1 ? 160 : 110; const seaG = new THREE.PlaneGeometry(900, 900, seg, seg); seaG.rotateX(-Math.PI / 2);
  // more rows near you than far off: squeeze the grid towards the middle
  { const p = seaG.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / 450, z = p.getZ(i) / 450; const f = (v) => Math.sign(v) * Math.pow(Math.abs(v), 2.2) * 450; p.setXYZ(i, f(x), 0, f(z)); } }
  const sea = new THREE.Mesh(seaG, new THREE.ShaderMaterial({ uniforms: seaU, vertexShader: SEA_VS, fragmentShader: SEA_FS })); sea.frustumCulled = false; sea.userData.noLook = true; P0.add(sea);
  const skyU = { uTop: { value: lin('#5f9cd4') }, uHor: { value: lin('#dfeaf2') }, uSunDir: { value: V(0, 1, 0) }, uHaze: { value: lin('#d8e4ec') }, uCloud: { value: 0.4 }, uT: { value: 0 } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 48, 24), new THREE.ShaderMaterial({ uniforms: skyU, vertexShader: SKY_VS, fragmentShader: SKY_FS, side: THREE.BackSide, depthWrite: false }));
  sky.renderOrder = -20; sky.frustumCulled = false; sky.userData.noLook = true; P0.add(sky);
  // the ice materials are made once and shared by every visit (kept when the place is left, so none pile up)
  const iceM = ICE.m ||= keepM(uwMat({ map: keep(iceTex4()), color: 0xf4f9fc, caus: 0, emissive: 0x222a30, vertexColors: true }));
  ICE.floe ||= keepM(uwMat({ map: iceM.map, color: 0xffffff, caus: 0, emissive: 0x262e34, vertexColors: true })); iceM.userData.floeM = ICE.floe; // sea ice: snow on top, whiter than the bergs' old blue ice
  const me = boat(); me.position.set(0, 0, 1.2); P0.add(me);
  const oceanGroup = new THREE.Group(); P0.add(oceanGroup);
  let W = wavesOf(1), wind = V(1.2, 0, 0.4), cur = null, made = [];
  P0.onSite = (id) => {
    const o = OCEANS[id] || OCEANS.southern; if (cur === id) return; cur = id;
    // take away the last ocean's things (the shapes made here are freed with it; the models' shapes are shared and kept)
    for (const m of made) { oceanGroup.remove(m); m.traverse((x) => { x.userData.dead = true; if (x.isSkinnedMesh && x.skeleton) x.skeleton.dispose(); /* its bone texture */ if (!x.isMesh) return; if (x.geometry && !x.geometry.userData.keep) x.geometry.dispose(); for (const mt of [].concat(x.material || [])) if (mt && mt !== iceM && !mt.userData.keep) mt.dispose(); }); }
    made = []; P0.ticks.length = 0; P0.animals.length = 0; P0.whales = []; P0.ice = [];
    const before = new Set(P0.group.children); const add0 = P0.add; P0.add = (x) => { oceanGroup.add(x); made.push(x); return x; };
    W = wavesOf(o.waves); seaU.uW.value = W.map((w) => new THREE.Vector4(...w));
    seaU.uDeep.value.set(o.sea[0]); seaU.uShallow.value.set(o.sea[1]); seaU.uSkyTop.value.set(o.sky[0]); seaU.uSkyHor.value.set(o.sky[1]); seaU.uHaze.value.set(o.haze);
    skyU.uTop.value.set(o.sky[0]); skyU.uHor.value.set(o.sky[1]); skyU.uHaze.value.set(o.haze); skyU.uCloud.value = o.cloud;
    const sd = V(...o.sun).normalize(); seaU.uSunDir.value.copy(sd); skyU.uSunDir.value.copy(sd); P0.sunDir = sd; P0.haze = o.haze;
    P0.waterNow = { K: [0.02, 0.01, 0.008], C: [0.0011, 0.001, 0.0009], water: o.haze, up: o.sky[1], down: o.sea[0], refD: 0, sun: 1, caus: 0, snow: 0 }; setWater(P0.waterNow); // only the haze of distance on the animals and ice
    const r = rng(id.length * 17 + 3);
    if (id === 'southern') southern(P0, sp, r, iceM); else if (id === 'arctic') arctic(P0, sp, r, iceM); else warm(P0, sp, r, id);
    addBirds(P0, sp, id); // the sea birds of this ocean (birds.js)
    drawIce();
    P0.add = add0; P0.dive = o.dive; P0.oceanId = id; void before;
    if (P0.onFinds) P0.onFinds();
  };
  const camP = V();
  P0.update = (dt, cam) => {
    dt = Math.min(dt, 0.1); // a stalled frame must not throw the whales or the spray
    P0._t = (P0._t || 0) + dt; seaU.uT.value = P0._t; skyU.uT.value = P0._t; if (cam) { seaU.uCam.value.copy(cam); sky.position.copy(cam); camP.copy(cam); }
    for (const t of P0.ticks) t(dt); sp.update(dt, wind);
    me.position.y = waveHeight(W, 0, 1.2, P0._t) * 0.35; me.rotation.z = Math.sin(P0._t * 0.7) * 0.02; me.rotation.x = Math.sin(P0._t * 0.5 + 1) * 0.015; // the boat rides the swell
  };
  P0.waveAt = (x, z) => waveHeight(W, x, z, P0._t || 0) * (1 - 0.9 * calm(x, z));
  return P0;
}
