// DUET Ocean Lab 360 · AR and VR on an ordinary phone (no headset, no WebXR needed):
//  - VR box: the screen split in two for a Cardboard-style viewer; turn your head to look round (the phone's gyro).
//    Look at an animal for a moment to learn about it; touch and hold the screen to swim where you look.
//  - Camera AR: the phone's camera picture behind a small reef and its animals, which stay put as you turn the phone.
// The safety reminder (Google Play Families policy) comes first, every time; nothing starts without "OK, start".
import * as THREE from 'three';
import { Panel } from './xr.js';
import { LIFE, UI, STATUS } from './content.js';
import { bookLine } from './books.js';

export const SAFE = { // (also shown inside VR when the Quest app starts straight in VR)
  t: { en: 'Safety first', hi: 'पहले सुरक्षा', hg: 'Pehle safety' },
  l: [
    { en: 'Use AR and VR only with a parent or teacher watching.', hi: 'AR और VR का इस्तेमाल सिर्फ़ माता-पिता या टीचर की निगरानी में करें।', hg: 'AR aur VR sirf parent ya teacher ki nigrani mein use karein.' },
    { en: 'Be aware of your surroundings: stay in a clear, safe space, away from stairs, roads, water, sharp things and other people.', hi: 'अपने आसपास का ध्यान रखें: खुली, सुरक्षित जगह पर रहें — सीढ़ियों, सड़क, पानी, नुकीली चीज़ों और दूसरे लोगों से दूर।', hg: 'Apne aas-paas ka dhyan rakhein: khuli, safe jagah par rahein — seedhiyon, sadak, paani, nukeeli cheezon aur doosre logon se door.' },
    { en: 'Do not walk around while you look at the screen.', hi: 'स्क्रीन देखते हुए इधर-उधर न चलें।', hg: 'Screen dekhte hue idhar-udhar na chalein.' },
    { en: 'Take a break every 10–15 minutes, and stop at once if you feel dizzy or unwell.', hi: 'हर 10–15 मिनट में ब्रेक लें, और चक्कर आए या तबीयत ठीक न लगे तो तुरंत रुक जाएँ।', hg: 'Har 10–15 minute mein break lein, aur chakkar aaye ya tabiyat theek na lage to turant ruk jaayein.' },
  ],
  box: { en: 'Sit down while you use the VR box.', hi: 'VR बॉक्स बैठकर इस्तेमाल करें।', hg: 'VR box baith kar use karein.' },
  ok: { en: 'OK, start', hi: 'ठीक है, शुरू करें', hg: 'Theek hai, shuru karein' },
  no: { en: 'Go back', hi: 'वापस जाएँ', hg: 'Wapas jaayein' },
};
export function xrSafety(lang, mode) {
  return new Promise((resolve) => {
    const L = (o) => o[lang] || o.en;
    const old = document.getElementById('pxr-safe'); if (old) { if (old._cancel) old._cancel(); else old.remove(); }
    const d = document.createElement('div'); d.id = 'pxr-safe'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-labelledby', 'pxr-safe-t');
    d.innerHTML = '<div class="c"><h2 id="pxr-safe-t"><span aria-hidden="true">⚠️</span><span></span></h2><ul></ul><div class="b"><button type="button" class="no"></button><button type="button" class="ok"></button></div></div>';
    d.querySelector('h2 span:last-child').textContent = L(SAFE.t);
    const ul = d.querySelector('ul'); for (const x of SAFE.l.concat(mode === 'box' ? [SAFE.box] : [])) { const li = document.createElement('li'); li.textContent = L(x); ul.appendChild(li); }
    const ok = d.querySelector('.ok'), no = d.querySelector('.no'); ok.textContent = L(SAFE.ok); no.textContent = L(SAFE.no);
    const key = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(false); } };
    const done = (v) => { removeEventListener('keydown', key, true); d.remove(); resolve(v); };
    ok.onclick = () => done(true); no.onclick = () => done(false); d._cancel = () => done(false); addEventListener('keydown', key, true);
    (document.fullscreenElement || document.body).appendChild(d); try { ok.focus(); } catch (e) {}
  });
}

const Z = new THREE.Vector3(0, 0, 1), Q1 = new THREE.Quaternion(-Math.sqrt(0.5), 0, 0, Math.sqrt(0.5));
const DWELL = 1.3;
export class PhoneVR {
  constructor(app) {
    this.app = app; this.on = false; this.mode = null; this.ori = null; this.yaw0 = 0; this.drag = { yaw: 0, pitch: 0 };
    this.stereo = new THREE.StereoCamera(); this.stereo.eyeSep = 0.064;
    this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.qz = new THREE.Quaternion();
    // gaze ring (VR box)
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.010, 0.014, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthTest: false }));
    this.fill = new THREE.Mesh(new THREE.CircleGeometry(0.009, 32), new THREE.MeshBasicMaterial({ color: 0xf0a65a, transparent: true, opacity: 0.95, depthTest: false }));
    for (const m of [this.ring, this.fill]) { m.renderOrder = 99; m.position.z = -0.6; }
    this.card = new Panel(0.62, 0.5, 1100); this.card.mesh.visible = false; this.card.mesh.material.depthTest = false; this.card.mesh.renderOrder = 1001;
    this.onOri = (e) => { if (e.alpha == null && e.beta == null) return; this.ori = e; };
    this.onPop = () => { if (this.on) this.stop(true); };
    const b = document.createElement('div'); b.id = 'pxr'; b.innerHTML = '<button id="pxr-exit" aria-label="Exit">✕</button><button id="pxr-centre" aria-label="Recentre">⟳</button>'; document.body.appendChild(b);
    b.querySelector('#pxr-exit').onclick = () => this.stop(); b.querySelector('#pxr-centre').onclick = () => this.recentre();
  }
  async start(mode) {
    const app = this.app; this.mode = mode; this.box = mode === 'box';
    try { if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') await DeviceOrientationEvent.requestPermission(); } catch (e) {}
    try { await document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }); } catch (e) {}
    if (this.box) { try { await screen.orientation?.lock?.('landscape'); } catch (e) {} }
    if (mode === 'cam') {
      try {
        const st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
        this.stream = st; const v = document.getElementById('camv'); v.srcObject = st; await v.play();
      } catch (e) { if (this.stream) { for (const tr of this.stream.getTracks()) tr.stop(); this.stream = null; } try { if (document.fullscreenElement) document.exitFullscreen(); } catch (er) {} app.toast({ en: 'The camera could not be opened: ' + e.message, hi: 'कैमरा नहीं खुल सका: ' + e.message, hg: 'Camera nahi khul saka: ' + e.message }); return false; }
      app.renderer.setClearColor(0, 0); app.dome.visible = false; app.rays.visible = false;
    }
    addEventListener('deviceorientation', this.onOri, true); this.ori = null;
    this.on = true; document.body.classList.add('pxr-on'); document.body.classList.toggle('pxr-box', this.box); document.body.classList.toggle('pxr-cam', !this.box);
    try { if (window.DuetNative && DuetNative.vrMode) DuetNative.vrMode(this.box); } catch (e) {}
    history.pushState({ pxr: 1 }, ''); addEventListener('popstate', this.onPop);
    app.camera.add(this.ring, this.fill); this.ring.visible = this.fill.visible = this.box; app.scene.add(this.card.mesh);
    if (mode === 'cam') { app.pos.set(0, 1.4, 0.2); }
    this.drag = { yaw: app.yaw, pitch: app.pitch }; this.need0 = true; this.dwell = 0; this.gazeId = null; this.holding = false;
    const el = app.renderer.domElement;
    el.addEventListener('pointerdown', this.pd = (e) => { this.holding = true; this.last = [e.clientX, e.clientY]; this.moved = 0; this.t0 = performance.now(); }, true);
    el.addEventListener('pointermove', this.pm = (e) => { if (!this.holding) return; const dx = e.clientX - this.last[0], dy = e.clientY - this.last[1]; this.last = [e.clientX, e.clientY]; this.moved += Math.abs(dx) + Math.abs(dy); if (this.ori) return; this.drag.yaw -= dx * 0.005; this.drag.pitch = Math.max(-1.4, Math.min(1.4, this.drag.pitch - dy * 0.005)); }, true);
    el.addEventListener('pointerup', this.pu = (e) => { this.holding = false; if (performance.now() - this.t0 < 300 && this.moved < 8) { if (this.box) this.pressGaze(); else { const h = app.pickAt(e.clientX, e.clientY); if (h) { app.showCard(h.id); } } } }, true);
    this.size(); return true;
  }
  stop(fromPop) {
    if (!this.on) return; const app = this.app; this.on = false; const mode = this.mode;
    removeEventListener('deviceorientation', this.onOri, true); removeEventListener('popstate', this.onPop);
    const el = app.renderer.domElement; el.removeEventListener('pointerdown', this.pd, true); el.removeEventListener('pointermove', this.pm, true); el.removeEventListener('pointerup', this.pu, true);
    if (this.stream) { for (const t of this.stream.getTracks()) t.stop(); this.stream = null; document.getElementById('camv').srcObject = null; }
    document.body.classList.remove('pxr-on', 'pxr-box', 'pxr-cam'); app.camera.remove(this.ring, this.fill); app.scene.remove(this.card.mesh); this.card.mesh.visible = false;
    try { if (window.DuetNative && DuetNative.vrMode) DuetNative.vrMode(false); } catch (e) {}
    try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) {}
    try { screen.orientation?.unlock?.(); } catch (e) {}
    if (!fromPop) history.back();
    const r = app.renderer; r.setScissorTest(false); r.setViewport(0, 0, innerWidth, innerHeight);
    app.yaw = this.drag.yaw; app.pitch = this.drag.pitch; app.onPhoneEnd(mode);
  }
  recentre() { this.need0 = true; const st = this.app.place && this.app.place.start; this.drag.pitch = st ? st.pitch || 0 : 0; this.drag.yaw = st ? st.yaw : 0; }
  size() { const app = this.app, r = app.renderer; r.setSize(innerWidth, innerHeight); app.camera.aspect = this.box ? (innerWidth / 2) / innerHeight : innerWidth / innerHeight; app.camera.updateProjectionMatrix(); }
  // where the phone points: the gyro (with the yaw at the start lined up with the view), or dragging without one
  pose() {
    const app = this.app, cam = app.camera;
    if (this.ori) {
      const d2r = Math.PI / 180, a = (this.ori.alpha || 0) * d2r, b = (this.ori.beta || 0) * d2r, g = (this.ori.gamma || 0) * d2r, o = ((screen.orientation && screen.orientation.angle) || window.orientation || 0) * d2r;
      this.e.set(b, a, -g, 'YXZ'); this.q.setFromEuler(this.e); this.q.multiply(Q1); this.q.multiply(this.qz.setFromAxisAngle(Z, -o));
      if (this.need0) { const f = new THREE.Vector3(0, 0, -1).applyQuaternion(this.q); this.yaw0 = this.drag.yaw - Math.atan2(-f.x, -f.z); this.need0 = false; }
      cam.quaternion.copy(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), this.yaw0).multiply(this.q));
      const f = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion); this.drag.yaw = Math.atan2(-f.x, -f.z); this.drag.pitch = Math.asin(Math.max(-1, Math.min(1, f.y)));
    } else cam.rotation.set(this.drag.pitch, this.drag.yaw, 0, 'YXZ');
    cam.position.copy(app.pos);
  }
  pressGaze() { const app = this.app; const h = this.gaze(); if (h) this.showCard(h.id); else this.card.mesh.visible = false; }
  gaze() { const app = this.app; const c = app.camera; c.updateMatrixWorld(); const ray = new THREE.Ray(); c.getWorldPosition(ray.origin); c.getWorldDirection(ray.direction); return app.pickRay(ray); }
  showCard(id) {
    const app = this.app, d = LIFE[id]; if (!d) return; app.onPick(id); const c = this.card, L = (o) => (o ? o[app.lang] || o.en : '');
    c.clear(); let y = 30; y = c.text(L(d.name), 40, y, 56, '#fff', 700, 960); c.text(typeof d.sci === 'string' ? d.sci : L(d.sci), 40, y, 30, '#9fdcff', 400); y += 50;
    for (const [k, v] of [['size', d.size], ['eats', d.eats], ['lives', d.lives], ['at', d.at], ['when', d.when], ['status', d.st ? STATUS[d.st] : null], ['book', bookLine(id)]]) { if (!v) continue; c.text(L(UI[k]) + ':', 40, y, 30, '#f0a34a', 700); y = c.text(L(v), 230, y, 30, '#e8f0f8', 500, 820) + 4; }
    y += 6; c.text(L(UI.fact), 40, y, 32, '#7fe0b0', 700); y += 44; c.text(L(d.fact), 40, y, 31, '#fff', 500, 1000, 1.25); c.done();
    if (!this.box) { app.showCard(id, true); return; } // Camera AR: the screen card only
    const cam = app.camera, p = new THREE.Vector3(), f = new THREE.Vector3(); cam.getWorldPosition(p); cam.getWorldDirection(f); f.y = 0; f.normalize();
    c.mesh.position.copy(p).addScaledVector(f, 1.0); c.mesh.position.y -= 0.05; c.mesh.lookAt(p.x, c.mesh.position.y, p.z); c.mesh.visible = true;
  }
  update(dt) {
    const app = this.app; this.pose();
    // touch and hold: swim where you look (VR box), with the same limits as on the screen
    if (this.box && this.holding && performance.now() - this.t0 > 300 && app.place && !app.place.deep) { const f = new THREE.Vector3(); app.camera.getWorldDirection(f); app.pos.addScaledVector(f, 1.2 * dt); app.clamp(app.pos); }
    if (this.box) {
      const h = this.gaze(); const id = h ? h.id : null;
      if (id && id === this.gazeId) { this.dwell += dt; if (this.dwell >= DWELL) { this.showCard(id); this.dwell = -2; } } else { this.gazeId = id; this.dwell = 0; }
      const k = Math.max(0, Math.min(1, this.dwell / DWELL)); this.fill.scale.setScalar(Math.max(0.001, k)); this.ring.material.color.set(id ? 0xf0a65a : 0xffffff);
    }
  }
  render() {
    const app = this.app, r = app.renderer, cam = app.camera;
    if (!this.box) { r.setScissorTest(false); r.setViewport(0, 0, innerWidth, innerHeight); r.render(app.scene, cam); return; }
    cam.updateMatrixWorld(); this.stereo.aspect = 1; this.stereo.update(cam); // cam.aspect is already one eye's half of the screen
    const w = innerWidth / 2, h = innerHeight; r.setScissorTest(true);
    r.setScissor(0, 0, w, h); r.setViewport(0, 0, w, h); r.render(app.scene, this.stereo.cameraL);
    r.setScissor(w, 0, w, h); r.setViewport(w, 0, w, h); r.render(app.scene, this.stereo.cameraR);
    r.setScissorTest(false);
  }
}
