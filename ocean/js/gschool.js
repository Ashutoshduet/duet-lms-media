// DUET Ocean Lab 360 · big schools: hundreds to thousands of fish as one draw, every fish moved by the graphics chip.
// What real footage shows (devtools/OCEAN.md, "schools"): sardines and jacks circle in a mill or a tornado round an empty
// middle, the inner fish going round faster; a bait ball is a tight sphere of milling fish; mackerel and fusiliers pass
// as a long river; anthias and chromis hover over the coral, all facing into the current. Silver flanks flash as fish
// bank. When a diver or a hunter comes close the fish open a hole round it and turn away, and close up again behind it.
// Same use as School (school.js): mesh, centre, heading, update(dt, cam), p (fish positions, for finding a fish), dispose.
import * as THREE from 'three';
import { uwMat } from './water.js';
import { rng } from './proc.js';

const MODES = { mill: 1, stream: 2, cloud: 3 };
const TAU = Math.PI * 2;

// the motion, in the vertex shader. aOff and aG hold each fish's own numbers; uGT is the school's clock.
//  mill:   aOff = (radius, height, start angle)          uGP = (speed m/s, ±, up-down drift m, breathing 0..1, 0)
//  stream: aOff = (across, up, along the river m)        uGP = (half length A, half width B, rise H, speed m/s), uGL = path length
//  cloud:  aOff = (home x, y, z)                         uGP = (wander m, turn, 0, 0), uGD = the current's direction
//  aG = (own speed factor, size, own beat rate, phase)
const GLSL_DECL = (mode) => `
#ifdef USE_INSTANCING
attribute vec3 aOff; attribute vec4 aG;
uniform float uGT, uGL, uGF; uniform vec3 uGC, uGD; uniform vec4 uGP, uAv0, uAv1, uAv2;
mat4 gsM; float gsFlash;
#define instanceMatrix gsM
#define GS_MODE ${mode}
vec3 gsAvoid(vec3 q, inout vec3 f, vec4 av, float ph) {
  if (av.w <= 0.0) return q;
  vec3 d = q - av.xyz; float L = length(d);
  if (L >= av.w) return q;
  vec3 n = d / max(L, 1e-3); float k = av.w - L;
  vec3 mf = mix(f, n, clamp(k / av.w * 1.6, 0.0, 0.85)); if (dot(mf, mf) > 1e-8) f = normalize(mf); // it turns away (never a zero-length direction)
  return q + n * k * (0.72 + 0.28 * fract(ph * 7.13));                // and gets out of the way: a hole opens round the hunter
}
#endif`;
const GLSL_MAIN = `
#ifdef USE_INSTANCING
{
  float t = uGT * aG.x, ph = aG.w; vec3 p, f;
#if GS_MODE == 1
  float r = max(0.25, aOff.x * (1.0 + uGP.z * sin(uGT * 0.37 + aOff.y * 0.6)));
  float th = aOff.z + uGP.x * t / r;
  float bob = sin(t * 0.3 + ph);
  p = vec3(cos(th) * r, aOff.y + uGP.y * bob, sin(th) * r);
  float dirS = uGP.x >= 0.0 ? 1.0 : -1.0;
  f = normalize(vec3(-sin(th), 0.0, cos(th)) * dirS + vec3(0.0, uGP.y * 0.3 * cos(t * 0.3 + ph) / max(abs(uGP.x), 0.1), 0.0));
#elif GS_MODE == 2
  float u = (aOff.z + uGP.w * t) / uGL * 6.2831853;
  vec3 E = vec3(uGP.x * cos(u), uGP.z * sin(2.0 * u), uGP.y * sin(u));
  vec3 T = normalize(vec3(-uGP.x * sin(u), 2.0 * uGP.z * cos(2.0 * u), uGP.y * cos(u)));
  vec3 N = normalize(cross(T, vec3(0.0, 1.0, 0.0)));
  float w = 1.0 + 0.35 * sin(u * 3.0 + uGT * 0.21);                    // the river narrows and widens as it goes
  p = E + N * aOff.x * w + vec3(0.0, aOff.y * (1.0 + 0.25 * sin(u * 2.0 - uGT * 0.17)), 0.0);
  f = T;
#else
  p = aOff + uGP.x * vec3(sin(t * 0.31 + ph), 0.5 * sin(t * 0.43 + ph * 1.7), cos(t * 0.27 + ph * 0.6));
  float yaw = uGP.y * sin(t * 0.17 + ph * 2.0); float cy = cos(yaw), sy = sin(yaw);
  f = normalize(vec3(uGD.x * cy - uGD.z * sy, 0.15 * sin(t * 0.5 + ph), uGD.x * sy + uGD.z * cy));
#endif
  vec3 q = uGC + p;
  q = gsAvoid(q, f, uAv0, ph); q = gsAvoid(q, f, uAv1, ph); q = gsAvoid(q, f, uAv2, ph);
  vec3 up = vec3(0.0, 1.0, 0.0); if (abs(f.y) > 0.97) f = normalize(vec3(f.x + 0.05, f.y * 0.95, f.z));
  up = normalize(up - f * dot(up, f)); vec3 sd = cross(f, up);
  float roll = 0.38 * sin(t * 1.3 + ph * 3.1);                         // fish bank a little as they swim
#if GS_MODE == 1
  roll += 0.22 * dirS;                                                  // and lean into the turn
#endif
  vec3 up2 = up * cos(roll) + sd * sin(roll); sd = cross(f, up2);
  gsFlash = smoothstep(0.22, 0.55, abs(sd.y));                          // a silver flank turned to the light flashes
  float s = aG.y;
  gsM = mat4(vec4(f * s, 0.0), vec4(up2 * s, 0.0), vec4(sd * s, 0.0), vec4(q, 1.0));
#ifdef USE_INSTANCING_COLOR
  vColor.rgb *= 1.0 + gsFlash * uGF;
#endif
}
#endif`;

function patch(mat, mode) {
  const base = mat.onBeforeCompile, own = mat.userData.u;
  Object.assign(own, { uGT: { value: 0 }, uGL: { value: 1 }, uGF: { value: 0.6 }, uGC: { value: new THREE.Vector3() }, uGD: { value: new THREE.Vector3(-1, 0, 0) }, uGP: { value: new THREE.Vector4() },
    uAv0: { value: new THREE.Vector4() }, uAv1: { value: new THREE.Vector4() }, uAv2: { value: new THREE.Vector4() } });
  mat.onBeforeCompile = (sh, r) => {
    base(sh, r); Object.assign(sh.uniforms, own);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\n' + GLSL_DECL(mode))
      .replace('#include <beginnormal_vertex>', GLSL_MAIN + '\n#include <beginnormal_vertex>')
      .replace('iph += dot(instanceMatrix[3].xyz, vec3(1.71, 2.37, 3.13));', 'iph += aG.w * 6.0 + uGT * aG.z;'); // each fish beats its tail at its own pace
  };
  const key = mat.customProgramCacheKey ? mat.customProgramCacheKey.bind(mat) : () => '';
  mat.customProgramCacheKey = () => key() + '|gs' + mode;
}

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const gauss = (r) => (r() + r() + r() - 1.5) / 1.5; // about -1..1, most near 0

export class GSchool {
  // o: mode ('mill' | 'stream' | 'cloud'), geo (head +x), map, n, centre (Vector3), path(t) (offset of the centre, optional),
  //    len (fish length m), size [min, max], amp (tail beat), tint (fn i, r → Color), avoid (metres round the camera), hunters [{ obj, r }]
  //    mill:   form 'ball' | 'tornado' | 'ring', R (radius; tornado: R at the top), Rb (tornado: radius at the bottom), H (height),
  //            hollow (0..1, the empty middle), thick (ring), speed (m/s; negative goes the other way), drift (m), breathe (0..1)
  //    stream: A, B (half length and half width of the loop it follows), rise (m up and down), speed, band (m of river), W, Hs (half width and height of the river)
  //    cloud:  shape [rx, ry, rz], wander (m), turn (rad), dir (the current, Vector3)
  constructor(o) {
    this.o = { ...o, geo: undefined }; const n = this.n = o.n, mode = MODES[o.mode] || 3; this.mode = mode; const r = rng(o.seed || 7);
    this.mat = uwMat({ map: o.map, motion: o.motion || 'swim', axis: [1, 0, 0], sideAx: [0, 0, 1], centre: [0, 0, 0], half: o.half ?? (o.len || 0.2) / 2, amp: o.amp ?? 0.18, k: o.k ?? 3.2, caus: 0.5, side: THREE.DoubleSide, glow: o.glow, emissive: o.emissive, emissiveMap: o.emissiveMap });
    patch(this.mat, mode); const u = this.u = this.mat.userData.u; u.uGF.value = o.flash ?? 0.6;
    const off = new Float32Array(n * 3), g = new Float32Array(n * 4); let ext = 1;
    for (let i = 0; i < n; i++) {
      let a, b, c;
      if (mode === 1) {
        const form = o.form || 'ball', R = o.R ?? 3, H = o.H ?? R * 2, hol = o.hollow ?? 0.25;
        if (form === 'tornado') { const y = (r() - 0.5) * H, k = (y / H + 0.5), Rm = (o.Rb ?? R * 0.4) + (R - (o.Rb ?? R * 0.4)) * k; a = Rm * (hol + (1 - hol) * Math.sqrt(r())); b = y; }
        else if (form === 'ring') { a = R + gauss(r) * (o.thick ?? R * 0.25); b = gauss(r) * (o.H ?? R * 0.3) * 0.5; }
        else { let x, y, z; do { x = r() * 2 - 1; y = r() * 2 - 1; z = r() * 2 - 1; } while (x * x + y * y + z * z > 1); const rr = Math.hypot(x, z); a = Math.max(hol * R * Math.sqrt(Math.max(0, 1 - y * y)), rr * R); b = y * (o.H ?? R * 2) * 0.5; }
        c = r() * TAU; ext = Math.max(ext, Math.hypot(Math.abs(a) * (1 + (o.breathe ?? 0.06)), Math.abs(b) + (o.drift ?? 0.4)) + (o.len || 0.2) * 0.5 + 0.5);
      } else if (mode === 2) {
        const W = o.W ?? 2, Hs = o.Hs ?? 1; a = gauss(r) * W; b = gauss(r) * Hs; c = r() * (o.band ?? 30);
      } else {
        const [rx, ry, rz] = o.shape || [3, 1.5, 3]; let x, y, z; do { x = r() * 2 - 1; y = r() * 2 - 1; z = r() * 2 - 1; } while (x * x + y * y + z * z > 1);
        a = x * rx; b = y * ry; c = z * rz; ext = Math.max(rx, ry, rz) + (o.wander ?? 0.4) + 1;
      }
      off.set([a, b, c], i * 3);
      const sz = o.size ? o.size[0] + r() * (o.size[1] - o.size[0]) : 0.85 + r() * 0.3;
      g.set([0.88 + r() * 0.24, sz, 0.6 + r() * 0.8, r() * 100], i * 4);
    }
    if (mode === 2) { const A = o.A ?? 30, B = o.B ?? 20; u.uGL.value = Math.PI * (3 * (A + B) - Math.sqrt((3 * A + B) * (A + 3 * B))); ext = Math.hypot(Math.max(A, B) + (o.W ?? 2) * 1.35, (o.rise ?? 1) + (o.Hs ?? 1) * 1.25) + 1; }
    u.uGP.value.set(...(mode === 1 ? [o.speed ?? 1.2, o.drift ?? 0.4, o.breathe ?? 0.06, 0] : mode === 2 ? [o.A ?? 30, o.B ?? 20, o.rise ?? 1, o.speed ?? 1.5] : [o.wander ?? 0.4, o.turn ?? 0.7, 0, 0]));
    if (o.dir) u.uGD.value.copy(o.dir).setY(0).normalize();
    const geo = o.geo.clone(); geo.setAttribute('aOff', new THREE.InstancedBufferAttribute(off, 3)); geo.setAttribute('aG', new THREE.InstancedBufferAttribute(g, 4));
    this.off = off; this.g = g;
    this.mesh = new THREE.InstancedMesh(geo, this.mat, n); this.mesh.name = o.name || 'gschool';
    const col = new THREE.Color(); for (let i = 0; i < n; i++) this.mesh.setColorAt(i, o.tint ? o.tint(i, r) : col.setScalar(0.86 + r() * 0.26));
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    this.R = ext + (o.avoid ?? 2); this.mesh.boundingSphere = new THREE.Sphere(V(), this.R); this.mesh.frustumCulled = true; // only drawn when it can be seen
    this.t = r() * 50; this.centre = V(); this.heading = V(1, 0, 0); this._c = V(); this._n = V();
    this.update(0.016, V(1e5, 0, 0));
  }
  update(dt, cam) {
    const o = this.o, u = this.u; dt = Math.min(dt, 0.05); this.t += dt; u.uGT.value = this.t;
    const c = this._c.copy(o.centre); if (o.path) c.add(o.path(this.t));
    if (o.path) { this._n.copy(o.centre).add(o.path(this.t + 0.5)).sub(c); if (this._n.lengthSq() > 1e-8) this.heading.copy(this._n).normalize(); }
    u.uGC.value.copy(c); this.mesh.boundingSphere.center.copy(c); this.centre.copy(c);
    if (this.mode === 2) { const P = u.uGP.value, uu = ((o.band ?? 30) * 0.5 + P.w * this.t) / u.uGL.value * TAU; this.centre.set(c.x + P.x * Math.cos(uu), c.y + P.z * Math.sin(2 * uu), c.z + P.y * Math.sin(uu)); }
    u.uAv0.value.set(cam.x, cam.y, cam.z, o.avoid ?? 2);
    const hs = o.hunters || []; for (let k = 0; k < 2; k++) { const h = hs[k], av = k ? u.uAv2.value : u.uAv1.value; if (h && h.obj && h.obj.visible) { const p = h.obj.position; av.set(p.x, p.y + (h.dy || 0), p.z, h.r ?? 1.8); } else av.w = 0; }
    this.mat.userData.u.uPh.value += dt * (4 + Math.abs(o.speed ?? 1) * 4);
  }
  // where each fish is now (the same sums as the shader, without the little extras), for finding a fish under a pointer
  get p() {
    if (this._pt === this.t && this._p) return this._p; this._pt = this.t;
    const n = this.n, out = this._p ||= new Float32Array(n * 3), P = this.u.uGP.value, c = this.u.uGC.value, T = this.t, avs = [this.u.uAv0.value, this.u.uAv1.value, this.u.uAv2.value];
    for (let i = 0; i < n; i++) {
      const a = this.off[i * 3], b = this.off[i * 3 + 1], z = this.off[i * 3 + 2], t = T * this.g[i * 4], ph = this.g[i * 4 + 3]; let x, y, w;
      if (this.mode === 1) { const r = Math.max(0.25, a * (1 + P.z * Math.sin(T * 0.37 + b * 0.6))), th = z + P.x * t / r; x = Math.cos(th) * r; y = b + P.y * Math.sin(t * 0.3 + ph); w = Math.sin(th) * r; }
      else if (this.mode === 2) { const uu = (z + P.w * t) / this.u.uGL.value * TAU, tx = -P.x * Math.sin(uu), tz = P.y * Math.cos(uu), tl = Math.hypot(tx, tz) || 1, k = 1 + 0.35 * Math.sin(uu * 3 + T * 0.21);
        x = P.x * Math.cos(uu) - tz / tl * a * k; y = P.z * Math.sin(2 * uu) + b; w = P.y * Math.sin(uu) + tx / tl * a * k; }
      else { x = a + P.x * Math.sin(t * 0.31 + ph); y = b + P.x * 0.5 * Math.sin(t * 0.43 + ph * 1.7); w = z + P.x * Math.cos(t * 0.27 + ph * 0.6); }
      let qx = c.x + x, qy = c.y + y, qz = c.z + w;
      for (const av of avs) { if (av.w <= 0) continue; const dx = qx - av.x, dy = qy - av.y, dz = qz - av.z, L = Math.hypot(dx, dy, dz); if (L >= av.w) continue; const k = (av.w - L) * (0.72 + 0.28 * ((ph * 7.13) % 1)) / Math.max(L, 1e-3); qx += dx * k; qy += dy * k; qz += dz * k; }
      if (this.g[i * 4 + 1] === 0) qy = -1e6; // a fish that is not drawn cannot be pointed at
      out[i * 3] = qx; out[i * 3 + 1] = qy; out[i * 3 + 2] = qz;
    }
    return out;
  }
  // keep every fish out of the rock and sand (g(x, z): the top of what is there): each fish is followed along its way for
  // a while and, if it would go into the reef anywhere, its own height is raised once by that much (at most 3 m)
  clearFloor(g, margin = 0.3, top = -0.3) {
    if (!g) return 0; const n = this.n, o = this.o, u = this.u, t0 = this.t, c0 = u.uGC.value.clone(), lift = new Float32Array(n), hi = new Float32Array(n).fill(-1e9);
    const lap = this.mode === 2 ? u.uGL.value / Math.max(0.2, Math.abs(u.uGP.value.w)) : this.mode === 1 ? TAU * Math.max(1, o.R ?? 3) / Math.max(0.2, Math.abs(o.speed ?? 1.2)) : 60;
    const S = o.path ? 64 : 40, span = Math.min(400, Math.max(lap * 1.8, o.path ? 240 : 0)); for (let k = 0; k < S; k++) { this.t = t0 + (k / S) * span; u.uGC.value.copy(o.centre); if (o.path) u.uGC.value.add(o.path(this.t)); this._pt = null;
      const p = this.p; for (let i = 0; i < n; i++) { const d = g(p[i * 3], p[i * 3 + 2]) + margin - p[i * 3 + 1]; if (d > lift[i]) lift[i] = d; if (p[i * 3 + 1] > hi[i]) hi[i] = p[i * 3 + 1]; } }
    this.t = t0; u.uGC.value.copy(c0); this._pt = null; let m = 0;
    let hid = 0; for (let i = 0; i < n; i++) { if (!(lift[i] > 0)) continue; const room = top - 0.2 - hi[i], L = Math.min(3, lift[i]); // never up out of the water
      if (L <= room) { this.off[i * 3 + 1] += L; m++; } else { this.g[i * 4 + 1] = 0; hid++; } } // a fish that cannot be cleared is not drawn
    if (m) this.mesh.geometry.getAttribute('aOff').needsUpdate = true; if (hid) this.mesh.geometry.getAttribute('aG').needsUpdate = true; return m + hid;
  }
  dispose() { this.mesh.geometry.dispose(); this.mesh.dispose(); this.mat.dispose(); }
}
