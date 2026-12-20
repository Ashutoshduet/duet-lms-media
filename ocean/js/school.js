// DUET Ocean Lab 360 · fish schools: hundreds of fish as one draw. Each fish keeps its own place in the school, follows
// the school as it wanders, wobbles a little on its own, and darts away from you when you swim too close (as real fish do
// round a diver). The whole school turns together.
import * as THREE from 'three';
import { uwMat } from './water.js';
import { rng } from './proc.js';

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0), D = new THREE.Vector3(), T = new THREE.Vector3(), A = new THREE.Vector3();
export class School {
  // o: geo (head +x), map, n, centre (Vector3), path(t) → Vector3 offset of the school's centre, shape [rx, ry, rz] of the school,
  //    speed (m/s cruising), size [min, max] multiplier, avoid (metres from the camera), amp (tail beat), tint (fn i → Color)
  constructor(o) {
    this.o = o; const n = o.n; this.n = n; const r = rng(o.seed || 5);
    this.mat = uwMat({ map: o.map, motion: 'swim', axis: [1, 0, 0], sideAx: [0, 0, 1], centre: [0, 0, 0], half: (o.len || 0.2) / 2, amp: o.amp ?? 0.18, k: 3.2, caus: 0.5, side: THREE.DoubleSide, glow: o.glow, emissive: o.emissive, emissiveMap: o.emissiveMap });
    this.mesh = new THREE.InstancedMesh(o.geo, this.mat, n); this.mesh.frustumCulled = false; this.mesh.name = o.name || 'school';
    this.p = new Float32Array(n * 3); this.v = new Float32Array(n * 3); this.off = new Float32Array(n * 3); this.sz = new Float32Array(n); this.ph = new Float32Array(n);
    const [rx, ry, rz] = o.shape || [3, 1.5, 3];
    const c0 = o.centre.clone().add(o.path(0));
    for (let i = 0; i < n; i++) {
      // a place in the school: a filled ellipsoid, denser in the middle
      let x, y, z; do { x = r() * 2 - 1; y = r() * 2 - 1; z = r() * 2 - 1; } while (x * x + y * y + z * z > 1);
      this.off.set([x * rx, y * ry, z * rz], i * 3);
      this.p.set([c0.x + x * rx, c0.y + y * ry, c0.z + z * rz], i * 3);
      this.sz[i] = (o.size ? o.size[0] + r() * (o.size[1] - o.size[0]) : 0.8 + r() * 0.4); this.ph[i] = r() * 100;
      this.mesh.setColorAt(i, o.tint ? o.tint(i, r) : new THREE.Color().setScalar(0.88 + r() * 0.24));
    }
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    this.t = r() * 50; this.centre = c0.clone(); this.heading = new THREE.Vector3(1, 0, 0);
    this.update(0.016, new THREE.Vector3(1e5, 0, 0));
  }
  update(dt, cam) {
    const o = this.o; dt = Math.min(dt, 0.05); this.t += dt;
    const c = (this._c ||= new THREE.Vector3()).copy(o.centre).add(o.path(this.t)); const nxt = A.copy(o.centre).add(o.path(this.t + 0.5));
    this.heading.copy(nxt).sub(c); const hs = this.heading.length() / 0.5; if (hs > 1e-4) this.heading.normalize(); this.centre.copy(c);
    const spd = Math.max(o.speed || 0.6, hs), avoid = o.avoid ?? 2.2, k = o.pull ?? 1.6;
    // turn the school's shape with its heading (around the vertical)
    const hy = Math.atan2(-this.heading.z, this.heading.x), ch = Math.cos(hy), sh = Math.sin(hy);
    for (let i = 0; i < this.n; i++) {
      const j = i * 3; const ox = this.off[j], oy = this.off[j + 1], oz = this.off[j + 2];
      const wob = this.t * 0.6 + this.ph[i];
      const tx = c.x + ox * ch + oz * sh + Math.sin(wob) * 0.25, ty = c.y + oy + Math.sin(wob * 1.3) * 0.15, tz = c.z - ox * sh + oz * ch + Math.cos(wob * 0.9) * 0.25;
      let vx = this.v[j], vy = this.v[j + 1], vz = this.v[j + 2];
      vx += ((tx - this.p[j]) * k + this.heading.x * spd * 0.6 - vx) * dt * 2.2;
      vy += ((ty - this.p[j + 1]) * k + this.heading.y * spd * 0.6 - vy) * dt * 2.2;
      vz += ((tz - this.p[j + 2]) * k + this.heading.z * spd * 0.6 - vz) * dt * 2.2;
      // keep away from the diver
      const dx = this.p[j] - cam.x, dy = this.p[j + 1] - cam.y, dz = this.p[j + 2] - cam.z, d2 = dx * dx + dy * dy + dz * dz;
      if (d2 < avoid * avoid) { const d = Math.sqrt(d2) + 1e-3, f = (avoid - d) / avoid * 6; vx += dx / d * f * dt * 6; vy += dy / d * f * dt * 3; vz += dz / d * f * dt * 6; }
      const sp = Math.hypot(vx, vy, vz), mx = spd * 2.6 + 0.6; if (sp > mx) { vx *= mx / sp; vy *= mx / sp; vz *= mx / sp; }
      this.v[j] = vx; this.v[j + 1] = vy; this.v[j + 2] = vz;
      this.p[j] += vx * dt; this.p[j + 1] += vy * dt; this.p[j + 2] += vz * dt;
      // face where it swims (level, a little pitch)
      D.set(vx, vy * 0.6, vz); if (D.lengthSq() < 1e-6) D.copy(this.heading); D.normalize(); Q.setFromUnitVectors(X, D);
      S.setScalar(this.sz[i]); M.compose(T.set(this.p[j], this.p[j + 1], this.p[j + 2]), Q, S); this.mesh.setMatrixAt(i, M);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mat.userData.u.uPh.value += dt * (4 + spd * 5);
  }
  dispose() { this.mesh.dispose(); this.mat.dispose(); }
}
