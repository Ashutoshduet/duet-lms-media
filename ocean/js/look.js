// DUET Ocean Lab 360 · "Look closer": a still copy of an animal, a coral or the ship floats in front of you, and you
// turn it round and zoom in to see it from every side.
//   Computer: drag to turn it, scroll to zoom, arrow keys / + − too, Esc closes.
//   Phone: drag with a finger to turn it, pinch to zoom.
//   Headset (Meta Quest): hold the grip button and turn your hand (the copy turns with it, and comes with your hand);
//   right stick: left/right turns it, up/down zooms; left stick up/down tips it; A or X closes. You can also lean or
//   walk round it.
// The copy uses the animal's own shapes and materials (nothing new is loaded, nothing is held after closing), so a fish
// keeps its gentle swimming wiggle; an animal with a skeleton is copied in the pose it had when you picked it.
import * as THREE from 'three';
import { LIFE, UI } from './content.js';
import { Panel } from './xr.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);

// an animal with a skeleton: its present pose, baked into a plain shape of its own (freed again on closing)
function bakePose(sm) {
  const g = sm.geometry, n = g.attributes.position.count, pos = new Float32Array(n * 3), v = V();
  for (let i = 0; i < n; i++) { sm.getVertexPosition(i, v); pos[i * 3] = v.x; pos[i * 3 + 1] = v.y; pos[i * 3 + 2] = v.z; }
  // every buffer its own copy: freeing this shape on closing must never free the live animal's buffers on the graphics card
  const out = new THREE.BufferGeometry(); if (g.index) out.setIndex(g.index.clone());
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  for (const k of ['uv', 'uv1', 'color']) if (g.attributes[k]) out.setAttribute(k, g.attributes[k].clone());
  for (const gr of g.groups) out.addGroup(gr.start, gr.count, gr.materialIndex);
  out.computeVertexNormals(); out.userData.lookOwn = true; return out;
}

// what a record is drawn with: an empty tap spot (a wreck's cannon, the ship) names its drawing in userData.look
export const lookSrc = (a) => (a.obj ? a.obj.userData.look || a.obj : null);

// the copy of one animal record (a.obj, or one fish of a school) as plain meshes, in the animal's own frame
export function buildCopy(a) {
  const root = new THREE.Group();
  if (a.school) { const s = a.school; const m = new THREE.Mesh(s.mesh.geometry, s.mesh.material); m.frustumCulled = false; m.renderOrder = 41; root.add(m); return root; }
  const src = lookSrc(a); if (!src) return null;
  src.updateMatrixWorld(true); const inv = src.matrixWorld.clone().invert(), im = new THREE.Matrix4(), ip = V(); let ref = null;
  src.traverseVisible((o) => {
    if (!o.isMesh || o.userData.noLook || (o.isInstancedMesh && !o.count)) return;
    const m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
    if (o.isInstancedMesh) { // a field of the same thing: one of them is enough (the first one, with all its parts)
      o.getMatrixAt(0, im); ip.setFromMatrixPosition(im).applyMatrix4(o.matrixWorld); if (!ref) ref = ip.clone(); else if (ip.distanceToSquared(ref) > 1e-4) return; m.multiply(im); }
    const geo = o.isSkinnedMesh ? bakePose(o) : o.geometry;
    const c = new THREE.Mesh(geo, o.material); c.matrixAutoUpdate = false; c.matrix.copy(m); c.frustumCulled = false; c.renderOrder = 41; root.add(c); // after the dimming
  });
  return root.children.length ? root : null;
}

export class Look {
  constructor(app) {
    this.app = app; this.on = false; this.rec = null; this.id = null; this.copy = null;
    this.stage = new THREE.Group(); this.stage.name = 'look';
    this.pivot = new THREE.Group(); this.stage.add(this.pivot); // turns (quaternion) and zooms (scale) the copy
    this.zoom = 1; this.fit = 0.5; this.spin = true; this.grab = null; this.pts = new Map(); this._ab = [false, false];
    // the world behind the copy dims a little, so the copy stands out (a dark ball round your head, 4 m away)
    this.dim = new THREE.Mesh(new THREE.SphereGeometry(4, 32, 16), new THREE.MeshBasicMaterial({ color: 0x03101a, transparent: true, opacity: 0.55, side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false }));
    this.dim.renderOrder = 40; this.dim.frustumCulled = false; this.dim.userData.keep = true; this.dim.geometry.userData.keep = true; this.dim.material.userData.keep = true;
    this.hint = null; // the headset's small panel under the copy (made on first use)
  }
  L(o) { return this.app.L(o); }
  // can this record be looked at closer? (something drawn, already loaded, and visible)
  can(a) { if (!a || !LIFE[a.id]) return false; if (a.school) return !!a.school.mesh; const src = lookSrc(a); if (!src || src.userData.dead) return false; let ok = false; src.traverseVisible((o) => { if (o.isMesh && !o.userData.noLook && !(o.isInstancedMesh && !o.count)) ok = true; }); return ok; }
  record(id, prefer) { const p = this.app.place; if (!p) return null; if (prefer && prefer.id === id && this.can(prefer)) return prefer; return p.animals.find((x) => x.id === id && this.can(x)) || null; }

  open(a) {
    const app = this.app; if (!this.can(a)) return false;
    const copy = buildCopy(a); if (!copy) return false;
    if (this.on) this.close(true);
    this.on = true; this.rec = a; this.id = a.id; this.copy = copy;
    // centre it, and size it to fit: about half a metre (a whale and a shell both become a model you can hold)
    copy.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(copy); const size = box.getSize(V()), c = box.getCenter(V());
    copy.position.copy(c).multiplyScalar(-1); this.pivot.add(copy);
    const maxD = Math.max(size.x, size.y, size.z, 1e-3), xr = app.xr.on;
    // on a screen it fills most of the view (1 m away: the view is 1.4 m high, 1.4 m × the screen's shape wide)
    const vh = 2 * Math.tan(THREE.MathUtils.degToRad(app.camera.fov / 2)), vw = vh * app.camera.aspect;
    this.fit = (xr ? 0.42 : Math.min(0.62 * vw, 0.72 * vh)) / maxD; this.zoom = 1;
    // seen from the side first: its long side across your view
    // flat things (a ray, a starfish, a crab, a cannon on its patch of sand) are seen a little from above
    const hMax = Math.max(size.x, size.z), hMin = Math.min(size.x, size.z), flat = size.y < 0.22 * hMax && hMin > 0.35 * hMax;
    this.pivot.quaternion.setFromAxisAngle(UP, size.z > size.x ? Math.PI / 2 : 0); this.pivot.rotateX(flat ? 0.62 : 0.12);
    this.spin = true; this.grab = null; this.pts.clear();
    if (xr) { // in the world, in front of you at chest height: you can lean and walk round it
      const cam = app.camera, p = V(), q = new THREE.Quaternion(); cam.getWorldPosition(p); cam.getWorldQuaternion(q);
      const f = V(0, 0, -1).applyQuaternion(q); f.y = 0; if (f.lengthSq() < 1e-4) f.set(0, 0, -1); f.normalize();
      this.stage.position.copy(p).addScaledVector(f, 0.62); this.stage.position.y -= 0.18; this.stage.quaternion.setFromUnitVectors(V(0, 0, -1), f); app.scene.add(this.stage);
      this.drawHint(); this.hint.mesh.visible = true; this.placeHint();
    } else { this.stage.position.set(0, 0.05, -1); this.stage.quaternion.identity(); app.camera.add(this.stage); } // a little high: the bar is below
    this.dim.material.opacity = xr && app.xr.mode === 'ar' ? 0.35 : 0.55; app.camera.add(this.dim);
    this.applyZoom(); app.onLook(true); return true;
  }
  close(swap) {
    if (!this.on) return; this.on = false; const app = this.app;
    if (this.copy) { this.copy.traverse((o) => { if (o.isMesh && o.geometry && o.geometry.userData.lookOwn) o.geometry.dispose(); }); this.pivot.remove(this.copy); this.copy = null; }
    if (this.stage.parent) this.stage.parent.remove(this.stage); if (this.dim.parent) this.dim.parent.remove(this.dim);
    if (this.hint) this.hint.mesh.visible = false; this.grab = null; this.rec = null; this.pts.clear();
    if (!swap) app.onLook(false);
  }
  applyZoom() { this.zoom = Math.min(3, Math.max(0.4, this.zoom)); this.pivot.scale.setScalar(this.fit * this.zoom); }
  // turn the copy about your up and right (as you see it)
  turn(yaw, pitch) {
    if (!this.on) return; this.spin = false; const q = new THREE.Quaternion();
    if (this.stage.parent === this.app.camera) { q.setFromAxisAngle(UP, yaw); this.pivot.quaternion.premultiply(q); q.setFromAxisAngle(V(1, 0, 0), pitch); this.pivot.quaternion.premultiply(q); return; }
    // in the world: about the world's up, and the right of the line from your eyes to the copy (in the stage's own frame)
    const inv = this.stage.quaternion.clone().invert(); q.setFromAxisAngle(UP.clone().applyQuaternion(inv), yaw); this.pivot.quaternion.premultiply(q);
    const eye = V(); this.app.camera.getWorldPosition(eye); const to = this.stage.position.clone().sub(eye); to.y = 0; if (to.lengthSq() < 1e-6) to.set(0, 0, -1); to.normalize();
    const right = V(-to.z, 0, to.x).applyQuaternion(inv).normalize(); q.setFromAxisAngle(right, pitch); this.pivot.quaternion.premultiply(q);
  }
  zoomBy(f) { if (!this.on) return; this.spin = false; this.zoom *= f; this.applyZoom(); }

  // ---------------------------------------------------------------- screen: mouse and touch (called from main.js)
  down(e) { this.pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); this._pinch = null; if (this.pts.size === 2) { const [a, b] = [...this.pts.values()]; this._pinch = Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)); } }
  movePtr(e) {
    const p = this.pts.get(e.pointerId); if (!p) return;
    if (this.pts.size >= 2) { // two fingers: pinch to zoom
      p.x = e.clientX; p.y = e.clientY; const [a, b] = [...this.pts.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (this._pinch) this.zoomBy(d / this._pinch); this._pinch = Math.max(1, d); return;
    }
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; this.turn(dx * 0.009, dy * 0.009);
  }
  up(e) { this.pts.delete(e.pointerId); this._pinch = null; }
  key(code) {
    const s = 0.18; if (code === 'ArrowLeft' || code === 'KeyA') this.turn(-s, 0); else if (code === 'ArrowRight' || code === 'KeyD') this.turn(s, 0);
    else if (code === 'ArrowUp' || code === 'KeyW') this.turn(0, -s); else if (code === 'ArrowDown' || code === 'KeyS') this.turn(0, s);
    else if (code === 'Equal' || code === 'NumpadAdd' || code === 'KeyE') this.zoomBy(1.15); else if (code === 'Minus' || code === 'NumpadSubtract' || code === 'KeyQ') this.zoomBy(1 / 1.15);
    else return false; return true;
  }

  // ---------------------------------------------------------------- headset (called from xr.js)
  grabStart(st) { if (!this.on) return; st.grip.updateMatrixWorld(); const hq = new THREE.Quaternion(), hp = V(); st.grip.getWorldQuaternion(hq); st.grip.getWorldPosition(hp);
    this.spin = false; this.grab = { st, hq0: hq.invert(), pq0: this.stage.quaternion.clone().multiply(this.pivot.quaternion), hp0: hp, sp0: this.stage.position.clone() }; }
  grabEnd(st) { if (this.grab && this.grab.st === st) this.grab = null; }
  stick(ax, ay, side, dt) { // right: x turns, y zooms; left: y tips it
    if (!this.on) return; const dz = (v) => (Math.abs(v) < 0.2 ? 0 : v);
    if (side === 'right') { if (dz(ax)) this.turn(dz(ax) * 2.2 * dt, 0); if (dz(ay)) this.zoomBy(Math.exp(dz(ay) * 1.2 * dt)); } // stick up: closer
    else if (dz(ay)) this.turn(0, -dz(ay) * 1.8 * dt);
  }
  drawHint() {
    if (!this.hint) { this.hint = new Panel(0.5, 0.11, 1100); this.app.xr.panels.push(this.hint); }
    const h = this.hint, d = LIFE[this.id]; h.clear('rgba(6,12,20,0.88)');
    h.text('🔍 ' + (d ? this.L(d.name) : ''), 30, 16, 44, '#ffffff', 700, 820); h.text(this.L(UI.lookHintVR), 30, 84, 28, '#9fdcff', 500, 820, 1.25);
    h.button('lclose', '✕ ' + this.L(UI.close), 880, 30, 190, 86, { cb: () => this.close() }); h.done();
  }
  placeHint() { const h = this.hint; if (!h) return; if (!h.mesh.parent) this.app.scene.add(h.mesh); const p = this.stage.position, eye = V(); this.app.camera.getWorldPosition(eye);
    h.mesh.position.set(p.x, p.y - 0.31, p.z).lerp(eye, 0.12); h.mesh.lookAt(eye.x, h.mesh.position.y + 0.15, eye.z); }

  update(dt) {
    if (!this.on) return;
    if (this.rec && this.rec.obj && !this.rec.obj.parent && !this.rec.school) { this.close(); return; } // its place has gone (a copy never outlives it)
    if (this.spin) { const q = new THREE.Quaternion().setFromAxisAngle(UP, dt * 0.35); this.pivot.quaternion.premultiply(q); } // a slow turn until you touch it
    const g = this.grab; if (g) { // the copy turns and moves with the hand that holds it
      const hq = new THREE.Quaternion(), hp = V(); g.st.grip.getWorldQuaternion(hq); g.st.grip.getWorldPosition(hp);
      const world = hq.multiply(g.hq0).multiply(g.pq0); this.pivot.quaternion.copy(this.stage.quaternion).invert().multiply(world);
      this.stage.position.copy(g.sp0).add(hp.sub(g.hp0)); this.placeHint();
    }
  }
}
