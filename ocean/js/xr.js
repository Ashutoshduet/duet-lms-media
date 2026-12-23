// DUET Ocean Lab 360 · in a headset (Meta Quest): VR (you float in the sea) and AR ("ocean in my room", passthrough).
// Left stick: swim where you look. Right stick: left/right turns you (30° steps), up/down rises and sinks.
// Trigger (or pinch): point at an animal to learn about it, or press a button on a panel. Menu: the panel on your left
// hand, or the ☰ / Y button. Grip: point at an animal and squeeze to Look closer (a still copy floats in front of you; hold
// the grip and turn your hand to turn it; right stick turns and zooms it, left stick tips it, A or X puts it back). The panels are drawn on canvases in the scene (no HTML in a headset).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { PLACES, LIFE, UI, STATUS, STOPS, ZONES, SAFE, tempAt, zoneAt } from './content.js';
import { BASE } from './models.js';
import { TAX } from './cardtax.js';
import { bookLine } from './books.js';
import { SUNKEN, SUNKEN_BY } from './sunken.js';

const FONT = '"Noto Sans Devanagari", "Noto Sans", system-ui, sans-serif';
const TAU = Math.PI * 2;

// a flat panel drawn on a canvas; buttons are rectangles in canvas pixels
export class Panel {
  constructor(wM, hM, px = 1200) {
    this.c = document.createElement('canvas'); this.c.width = px; this.c.height = Math.round(px * hM / wM); this.x = this.c.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(wM, hM), new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthTest: true, toneMapped: false }));
    this.mesh.renderOrder = 50; this.mesh.userData.panel = this; this.btns = []; this.hover = null;
  }
  get W() { return this.c.width; } get H() { return this.c.height; }
  clear(bg = 'rgba(10,18,28,0.92)') { const x = this.x; this.btns = []; x.clearRect(0, 0, this.W, this.H); x.fillStyle = bg; rr(x, 0, 0, this.W, this.H, 36); x.fill(); x.strokeStyle = 'rgba(120,200,255,0.35)'; x.lineWidth = 3; rr(x, 2, 2, this.W - 4, this.H - 4, 34); x.stroke(); }
  text(t, x0, y0, size = 40, col = '#eef6ff', weight = 600, maxW = 0, lh = 1.3) {
    const x = this.x; x.font = `${weight} ${size}px ${FONT}`; x.fillStyle = col; x.textBaseline = 'top';
    if (!maxW) { x.fillText(t, x0, y0); return y0 + size * lh; }
    const words = String(t).split(' '); let line = '', y = y0;
    for (const w of words) { const tt = line ? line + ' ' + w : w; if (x.measureText(tt).width > maxW && line) { x.fillText(line, x0, y); line = w; y += size * lh; } else line = tt; }
    if (line) { x.fillText(line, x0, y); y += size * lh; } return y;
  }
  button(id, label, x0, y0, w, h, o = {}) {
    const x = this.x; const on = this.hover === id;
    x.fillStyle = o.active ? '#d9631e' : on ? 'rgba(80,160,220,0.55)' : 'rgba(255,255,255,0.10)'; rr(x, x0, y0, w, h, 22); x.fill();
    if (o.locked) { x.fillStyle = 'rgba(0,0,0,0.35)'; rr(x, x0, y0, w, h, 22); x.fill(); }
    x.font = `600 ${o.size || 38}px ${FONT}`; x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.textAlign = 'center'; x.fillText(label, x0 + w / 2, y0 + h / 2 + 2); x.textAlign = 'left';
    this.btns.push({ id, x: x0, y: y0, w, h, cb: o.cb });
  }
  at(uv) { const px = uv.x * this.W, py = (1 - uv.y) * this.H; return this.btns.find((b) => px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) || null; }
  done() { this.tex.needsUpdate = true; }
}
function rr(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }

export class XR {
  constructor(app) {
    this.app = app; const R = app.renderer; this.R = R; this.mode = null; this.ctrls = []; this.turnLock = [false, false];
    this.ray = new THREE.Raycaster(); this.tmpM = new THREE.Matrix4();
    // the panels
    this.wrist = new Panel(0.22, 0.12, 700); this.menu = new Panel(0.9, 0.62, 1400); this.card = new Panel(0.62, 0.5, 1200); this.hud = new Panel(0.7, 0.26, 1300); this.gal = new Panel(1.1, 0.86, 1400); this.galI = 0; this.galImg = {};
    this.menu.mesh.visible = false; this.card.mesh.visible = false; this.hud.mesh.visible = false; this.gal.mesh.visible = false;
    this.panels = [this.wrist, this.menu, this.card, this.hud, this.gal];
    this.tag = new Panel(0.34, 0.075, 640); this.tag.mesh.visible = false; this.tag.mesh.material.depthTest = false; this.tag.mesh.renderOrder = 45; this._tagN = 0; // the name of what you point at
    const GL = new GLTFLoader(); this.models = {};
    for (const h of ['left', 'right']) GL.load(BASE + 'lib/xr/touch-' + h + '.glb', (g) => { this.models[h] = g.scene; this.attachModels(); }, undefined, () => {});
    for (let i = 0; i < 2; i++) {
      const c = R.xr.getController(i), grip = R.xr.getControllerGrip(i);
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -1)]), new THREE.LineBasicMaterial({ color: 0x9fdcff, transparent: true, opacity: 0.7 }));
      line.scale.z = 4; c.add(line);
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.008, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false })); dot.renderOrder = 1001; dot.visible = false; app.scene.add(dot); // drawn over the panels, so you see where you point
      const st = { c, grip, line, dot, src: null, hand: null };
      c.addEventListener('connected', (e) => { st.src = e.data; st.hand = e.data.handedness; line.visible = true; line.scale.z = 4; this.attachModels(); if (st.hand === 'left') { grip.add(this.wrist.mesh); this.wrist.mesh.position.set(0, 0.06, 0.02); this.wrist.mesh.rotation.set(-1.0, 0, 0); } });
      c.addEventListener('disconnected', () => { st.src = null; this.app.look.grabEnd(st); });
      c.addEventListener('selectstart', () => this.select(st));
      c.addEventListener('squeezestart', () => this.squeeze(st, true)); c.addEventListener('squeezeend', () => this.squeeze(st, false));
      this.ctrls.push(st);
    }
  }
  attachModels() {
    for (const st of this.ctrls) {
      const g = st.grip, old = g.userData.model;
      if (old && old.userData.side !== st.hand) { g.remove(old); g.userData.model = null; } // the hands swapped: wrong model
      if (g.userData.model) { g.userData.model.visible = !st.src?.hand; continue; } // hidden while a real hand is tracked
      if (!st.hand || st.src?.hand) continue; const m = this.models[st.hand]; if (!m) continue;
      const mm = m.clone(true); mm.userData.side = st.hand; g.add(mm); g.userData.model = mm;
    }
  }
  get on() { return !!this.R.xr.getSession(); }
  async start(mode) {
    const app = this.app; if (!navigator.xr) return false;
    const type = mode === 'ar' ? 'immersive-ar' : 'immersive-vr';
    let s; try { s = await navigator.xr.requestSession(type, { requiredFeatures: ['local-floor'], optionalFeatures: ['hand-tracking', 'layers'] }); } catch (e) { app.toast({ en: 'Could not start: ' + e.message, hi: 'शुरू नहीं हो सका: ' + e.message, hg: 'Shuru nahi ho saka: ' + e.message }); return false; }
    this.mode = mode; this.R.xr.setReferenceSpaceType('local-floor'); await this.R.xr.setSession(s);
    for (const st of this.ctrls) { app.player.add(st.c); app.player.add(st.grip); st.c.visible = st.grip.visible = true; } this.wrist.mesh.visible = true;
    for (const p of [this.menu, this.card, this.hud, this.gal, this.tag]) app.scene.add(p.mesh);
    s.addEventListener('end', () => { this.mode = null; this.perf = null; if (this.vig) { this.vig.material.opacity = 0; this.vig.visible = false; } this.safeOn = false; this.card.mesh.material.depthTest = true; this.card.mesh.renderOrder = 50; if (this._again) this._again.clear(); for (const p of [this.menu, this.card, this.hud, this.gal, this.tag]) { p.mesh.visible = false; app.scene.remove(p.mesh); } this._tagId = null; this.galImg = {}; /* the photos' pictures, freed */
      for (const st of this.ctrls) { st.c.visible = st.grip.visible = st.dot.visible = false; } this.wrist.mesh.visible = false; this._hudKey = ''; app.onXREnd(); });
    app.onXRStart(mode); this.drawWrist(); this.placePanels(); return true;
  }
  end() { const s = this.R.xr.getSession(); if (s) s.end(); }
  // the safety note inside VR (the Quest app starts straight in VR, where a page dialog cannot be seen)
  // while it is up nothing else answers (no picking, moving or other panels): "OK, start" goes on, "Go back" leaves VR for Home
  get busy() { return !!this.safeOn || !!(window.DuetGate && DuetGate.active); }
  hidePanels() { const was = [this.menu, this.hud, this.gal].filter((p) => p.mesh.visible); for (const p of [this.menu, this.card, this.hud, this.gal]) p.mesh.visible = false; return was; }
  showSafety(hid, after) { const c = this.card, was = (hid || []).concat(this.hidePanels()); this.cardId = null; this.safeOn = true; c.clear(); let y = 40;
    y = c.text('⚠️ ' + this.L(SAFE.t), 44, y, 60, '#ffd27a', 700, 1100) + 16;
    for (const l of SAFE.l) y = c.text('• ' + this.L(l), 44, y, 36, '#eef6ff', 500, 1100, 1.25) + 12;
    const ks = y > c.H - 430 ? 24 : 29; y = c.text(this.L(SAFE.keysT), 44, y + 10, ks + 5, '#7fe0b0', 700, 1100) + 4; for (const k of SAFE.keys) y = c.text('· ' + this.L(k), 44, y, ks, '#dfeaf5', 500, 1110, 1.2) + 4; // smaller if the safety points ran long
    c.text(this.L(SAFE.vrHint), 44, Math.max(y + 8, c.H - 195), 29, '#9fdcff', 600, 1110, 1.2);
    for (const st of this.ctrls) { st.okDown = true; st.noDown = true; } // A / X and B / Y count only after they are let go
    this.safeAt = performance.now(); c.mesh.material.depthTest = false; c.mesh.renderOrder = 1000; // nothing in the scene can hide it
    const shut = () => { this.safeOn = false; c.mesh.visible = false; c.mesh.material.depthTest = true; c.mesh.renderOrder = 50; };
    c.button('ok', this.L(SAFE.ok), 44, c.H - 140, 640, 104, { size: 40, active: true, cb: () => { shut(); for (const p of was) p.mesh.visible = true; if (was.length) this.placePanels(); if (after) after(); } });
    c.button('no', this.L(SAFE.no), 720, c.H - 140, c.W - 764, 104, { size: 40, cb: () => { shut(); const s = this.R.xr.getSession(); if (!s) return; s.addEventListener('end', () => setTimeout(() => this.app.openHome(), 0), { once: true }); this.end(); } });
    c.done(); c.mesh.visible = true; this.placePanels('card'); }
  safeBtn(id) { const b = this.card.btns.find((x) => x.id === id); if (b && b.cb) { b.cb(); this.app.sound.click(); } }
  // the safety note stays in front of the eyes: when you look well away from it, it comes back in front
  followSafety() { const cam = this.app.camera, p = new THREE.Vector3(), f = new THREE.Vector3(), d = new THREE.Vector3(); cam.getWorldPosition(p); cam.getWorldDirection(f);
    this.card.mesh.getWorldPosition(d).sub(p); if (d.lengthSq() < 1e-6 || d.normalize().dot(f) < 0.85) this._placeNow('card'); }
  // panels: the menu and the card in front of you (where you look when they open), the dive HUD under the window
  // placed now, and again on the next frames: the headset pose and a teleport only reach the camera after a frame
  placePanels(which) { this.app.player.updateMatrixWorld(true); this._placeNow(which); (this._again ||= new Map()).set(which || '*', 3); }
  _placeNow(which) {
    const cam = this.app.camera, p = new THREE.Vector3(), q = new THREE.Quaternion(); cam.getWorldPosition(p); cam.getWorldQuaternion(q);
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(q); fwd.y = 0; if (fwd.lengthSq() < 1e-4) fwd.set(0, 0, -1); fwd.normalize();
    const put = (panel, dist, side, dy) => { const right = new THREE.Vector3(-fwd.z, 0, fwd.x); panel.mesh.position.copy(p).addScaledVector(fwd, dist).addScaledVector(right, side); panel.mesh.position.y += dy; panel.mesh.lookAt(p.x, panel.mesh.position.y, p.z); };
    if (!which || which === 'menu') put(this.menu, 0.95, 0, -0.1);
    if (!which || which === 'card') put(this.card, 0.9, 0.45, -0.05);
    if (!which || which === 'hud') put(this.hud, 0.85, 0, -0.42);
    if (!which || which === 'gal') put(this.gal, 1.05, 0, 0.02);
  }
  // ------------------------------------------------------------------ drawing
  L(o) { return o ? (o[this.app.lang] || o.en) : ''; }
  drawWrist() {
    const w = this.wrist, app = this.app; w.clear(); const pl = PLACES.find((x) => x.id === app.placeId);
    w.text(pl ? pl.icon + ' ' + this.L(pl.name) : 'DUET', 24, 18, 40, '#ffffff', 700, 640);
    w.button('menu', '☰ ' + this.L(UI.menu), 24, 100, 310, 90, { cb: () => this.toggleMenu() });
    w.button('exit', this.L(UI.exitVR), 360, 100, 310, 90, { cb: () => this.end() });
    w.text(app.found() + ' ' + this.L(UI.found), 24, 210, 32, '#9fdcff', 600); w.done();
  }
  toggleMenu(v) { const m = this.menu.mesh; m.visible = v ?? !m.visible; if (m.visible) { this.drawMenu(); this.placePanels('menu'); } }
  drawMenu() {
    const m = this.menu, app = this.app; m.clear(); m.text(this.L(UI.places), 50, 36, 52, '#fff', 700);
    // the places in three columns (14 places: five rows), their names cut to fit; then language and sound; then this place's sites
    const cut = (t, n) => (t.length > n ? t.slice(0, n - 1) + '…' : t);
    if (this.mode !== 'ar') PLACES.forEach((pl, i) => { const col = i % 3, row = Math.floor(i / 3); const locked = !pl.free && !app.licensed();
      m.button('p-' + pl.id, pl.icon + ' ' + cut(this.L(pl.name), 20) + (locked ? ' 🔒' : ''), 50 + col * 440, 120 + row * 100, 420, 88, { active: app.placeId === pl.id, locked, size: 30, cb: () => { this.toggleMenu(false); app.goPlace(pl.id); } }); });
    const y = 120 + Math.ceil(PLACES.length / 3) * 100 + 10; m.text(this.L(UI.lang), 50, y, 32, '#9fdcff'); // below the last row of places
    [['en', 'English'], ['hi', 'हिंदी'], ['hg', 'Hinglish']].forEach(([k, lab], i) => m.button('l-' + k, lab, 50 + i * 290, y + 44, 270, 84, { active: app.lang === k, cb: () => { app.setLang(k); this._tagId = null; this.drawMenu(); this.drawWrist(); } }));
    m.button('snd', (app.sound.on ? '🔊 ' : '🔇 ') + this.L(UI.sound), 940, y + 44, 410, 84, { cb: () => { app.toggleSound(); this.drawMenu(); } });
    const here = this.mode !== 'ar' && PLACES.find((p) => p.id === app.placeId);
    if (here && here.sites.length > 1) { const ys = y + 146, n = here.sites.length, w = Math.floor((1300 - (n - 1) * 10) / n), cur = app.site[here.id] || here.sites[0].id;
      m.text(this.L(UI.sites) + ':', 50, ys, 28, '#9fdcff');
      here.sites.forEach((s, i) => m.button('s-' + s.id, cut(this.L(s.name).split(',')[0], Math.max(8, Math.floor(w / 17))), 50 + i * (w + 10), ys + 38, w, 74, { active: cur === s.id, size: 26, cb: () => { app.setSite(s.id); app.drawUI(); this.drawMenu(); this.drawWrist(); } })); }
    m.button('close', '✕ ' + this.L(UI.close), 940, 36, 410, 80, { cb: () => this.toggleMenu(false) });
    const gi = PLACES.length; // the photos button takes the next free place slot (there is room while the places fill fewer than five rows)
    if (this.mode !== 'ar' && app.placeId === 'city' && gi < 15) m.button('gal', '📷 ' + cut(this.L(UI.galBtn), 20), 50 + (gi % 3) * 440, 120 + Math.floor(gi / 3) * 100, 420, 88, { size: 30, cb: () => { this.toggleMenu(false); this.showGal(0); } }); // in the free slot after the places
    const sea = this.mode !== 'ar' && app.seaOf(); // up to the ocean's surface, or down into its dive (as on the screen)
    if (sea) { const up = sea !== 'surface'; m.button('sea', (up ? '⬆ ' : '⬇ ') + this.L(up ? UI.goUp : UI.goDown), 510, 36, 410, 80, { cb: () => { this.toggleMenu(false); app.seaUpDown(); } }); }
    m.done();
  }
  showCard(id, move = true) {
    const c = this.card, d = LIFE[id]; if (!d) return; this.cardId = id; c.clear(); let y = 34;
    const lk = this.app.look, rec = lk.record(id, this.app.cardRec);
    y = c.text(this.L(d.name), 44, y, 58, '#fff', 700, rec ? 600 : 1050);
    const tx = TAX[id]; y = c.text(tx ? tx[1] + (tx[2] ? ' ' + tx[2] : '') : typeof d.sci === 'string' ? d.sci : this.L(d.sci), 44, y, 32, '#9fdcff', 400, 1100) + 2; // (wraps: carry on below it)
    if (tx) y = c.text([tx[4], tx[5], tx[6], tx[7], tx[8], tx[9]].filter(Boolean).join(' › '), 44, y, 24, '#b8c8d8', 400, 1100) + 9; else y += 10;
    const row = (k, v) => { if (!v) return; c.text(this.L(UI[k]) + ':', 44, y, 32, '#f0a34a', 700); y = c.text(this.L(v), 260, y, 32, '#e8f0f8', 500, 880) + 6; };
    row('size', d.size); row('eats', d.eats); row('lives', d.lives); row('at', d.at); row('when', d.when); if (d.st) row('status', STATUS[d.st]); row('book', bookLine(id));
    y += 6; c.text(this.L(UI.fact), 44, y, 34, '#7fe0b0', 700); y += 46; c.text(this.L(d.fact), 44, y, 34, '#ffffff', 500, 1100, 1.28);
    c.button('close', '✕', c.W - 130, 24, 100, 90, { cb: () => { c.mesh.visible = false; } });
    if (rec) c.button('look', '🔍 ' + this.L(UI.look), c.W - 540, 24, 390, 90, { size: 36, active: lk.on && lk.id === id, cb: () => { const a = lk.record(id, this.app.cardRec); if (a) lk.open(a); this.showCard(id, false); } });
    c.done();
    c.mesh.visible = true; if (move) this.placePanels('card');
  }
  drawHud(dv) {
    const h = this.hud, app = this.app; if (!dv) { h.mesh.visible = false; return; } if (!h.mesh.visible) { h.mesh.visible = true; this.placePanels('hud'); }
    const key = [Math.round(dv.depth), dv.stop, dv.lampOn, dv.mode, app.lang, h.hover].join('|'); if (key === this._hudKey) return; this._hudKey = key; h.clear('rgba(6,10,16,0.9)');
    const d = dv.depth; const z = zoneAt(d);
    h.text(Math.round(d).toLocaleString('en-IN') + ' m', 40, 26, 84, '#ffffff', 700); h.text(this.L(ZONES[z]), 40, 130, 34, '#9fdcff', 600, 580);
    const light = 100 * Math.exp(-0.035 * d); h.text(`☀ ${light < 1e-3 ? this.L(UI.noSun) : light.toFixed(light < 1 ? 3 : 0) + '%'}`, 40, 190, 32, '#e8f0f8', 500, 580); h.text(`⬇ ${Math.round(1 + d / 10).toLocaleString('en-IN')} ${this.L(UI.atm)}`, 40, 240, 32, '#e8f0f8', 500, 580); h.text(`🌡 ${tempAt(d).toFixed(1)} °C`, 40, 290, 32, '#e8f0f8', 500, 580);
    h.button('up', '▲ ' + this.L(UI.up), 640, 24, 300, 100, { cb: () => app.deepGo(-1) }); h.button('down', '▼ ' + this.L(UI.down), 960, 24, 310, 100, { active: true, cb: () => app.deepGo(1) });
    h.button('lamp', '💡 ' + this.L(UI.lamp), 640, 140, 300, 90, { active: dv.lampOn, cb: () => app.toggleLamp() });
    if (dv.setMode && (dv.mode === 'dive' || dv.depth <= dv.LIMIT + 0.5)) h.button('mode', (dv.mode === 'dive' ? '🚢 ' + this.L(UI.toSub) : '🤿 ' + this.L(UI.swimOut)), 640, 250, 630, 90, { size: 32, cb: () => app.setDiveMode(dv.mode === 'dive' ? 'sub' : 'dive') });
    const st = STOPS[dv.stop]; h.text(this.L(st.name), 960, 158, 30, '#f0a34a', 700, 320); h.done();
  }
  // ------------------------------------------------------------------ pointing and pressing
  panelHit(raycaster) { const vis = this.panels.filter((p) => p.mesh.visible && p.mesh.parent).map((p) => p.mesh); const hits = raycaster.intersectObjects(vis, false); return hits[0] || null; }
  select(st) {
    if (!this.on || (window.DuetGate && DuetGate.active)) return; this.lastSel = st; this.setRay(st); const h = this.panelHit(this.ray);
    if (this.safeOn) { const b = h && h.object === this.card.mesh ? this.card.at(h.uv) : null; if (b && b.cb) { b.cb(); this.app.sound.click(); } else if (performance.now() - this.safeAt > 1500) this.safeBtn('ok'); else this.placePanels('card'); return; } // the safety note answers alone: its buttons, or the trigger anywhere once it has been up 1.5 s
    if (h) { const b = h.object.userData.panel.at(h.uv); if (b && b.cb) { b.cb(); this.app.sound.click(); } return; }
    const hit = this.app.pickRay(this.ray.ray); if (hit) { this.app.cardRec = hit.a || null; this.app.onPick(hit.id); this.showCard(hit.id); }
  }
  // grip: point and squeeze to Look closer; while looking, squeeze to hold the copy and turn it with your hand
  squeeze(st, on) {
    if (!this.on) return; const lk = this.app.look;
    if (!on) { lk.grabEnd(st); return; }
    if (this.busy) return;
    if (lk.on) { lk.grabStart(st); return; }
    this.setRay(st); if (this.panelHit(this.ray)) return;
    const hit = this.app.pickRay(this.ray.ray); if (!hit) return; const a = lk.record(hit.id, hit.a); if (!a) return;
    this.app.cardRec = a; if (lk.open(a)) { this.app.onPick(hit.id); this.showCard(hit.id); this.app.sound.click(); }
  }
  setRay(st) { st.c.updateMatrixWorld(); this.tmpM.identity().extractRotation(st.c.matrixWorld); this.ray.ray.origin.setFromMatrixPosition(st.c.matrixWorld); this.ray.ray.direction.set(0, 0, -1).applyMatrix4(this.tmpM); }
  update(dt) {
    if (!this.on) { if (this.mask && this.mask.parent) this.diverMask(false); return; } const app = this.app;
    { const pf = this.perf ||= { n: 0, slow: 0, ema: 1 / 72, worst: 0 }; pf.n++; if (dt > 0.02) pf.slow++; if (dt > pf.worst && pf.n > 30) pf.worst = dt; pf.ema += (Math.min(dt, 0.2) - pf.ema) * 0.02; pf.fps = Math.round(1 / pf.ema); } // how smooth VR runs (read by the DUET check scripts)
    this.diverMask(!!(app.place && app.place.mode === 'dive' && this.mode !== 'ar'));
    if (this._again && this._again.size) { app.player.updateMatrixWorld(true); for (const [w, n] of [...this._again]) { this._placeNow(w === '*' ? undefined : w); if (n <= 1) this._again.delete(w); else this._again.set(w, n - 1); } }
    if (this.safeOn) this.followSafety();
    const hov = new Map();
    for (const st of this.ctrls) {
      if (!st.src) { st.dot.visible = false; continue; }
      this.setRay(st); const h = this.panelHit(this.ray);
      if (h) { st.dot.visible = true; st.dot.position.copy(h.point); st.line.scale.z = h.distance; const p = h.object.userData.panel, b = p.at(h.uv); if (!hov.has(p) || b) hov.set(p, b ? b.id : null); }
      else { st.dot.visible = false; st.line.scale.z = 4; }
      if (this.safeOn) { const g = st.src.gamepad, ab = !!(g && g.buttons[4] && g.buttons[4].pressed), by = !!(g && g.buttons[5] && g.buttons[5].pressed); // A / X: OK, start; B / Y: Go back
        if (ab && !st.okDown) this.safeBtn('ok'); else if (by && !st.noDown) this.safeBtn('no'); st.okDown = ab; st.noDown = by; continue; }
      if (this.busy) continue; // no moving while the safety note or the code screen is up
      const gp = st.src.gamepad; if (!gp || !gp.axes) continue; const ax = gp.axes.length >= 4 ? [gp.axes[2], gp.axes[3]] : [gp.axes[0], gp.axes[1]];
      const ab = !!(gp.buttons[4] && gp.buttons[4].pressed); if (ab && !st.abDown && app.look.on) app.look.close(); st.abDown = ab; // A / X: put the copy back
      if (app.look.on) { app.look.stick(ax[0], -ax[1], st.hand, dt); if (st.hand === 'left') { if (gp.buttons[5] && gp.buttons[5].pressed && !st.yDown) this.toggleMenu(); st.yDown = gp.buttons[5] && gp.buttons[5].pressed; } continue; }
      if (st.hand === 'left') { app.vrMove(ax[0], -ax[1], dt); if (gp.buttons[5] && gp.buttons[5].pressed && !st.yDown) { this.toggleMenu(); } st.yDown = gp.buttons[5] && gp.buttons[5].pressed; }
      if (st.hand === 'right') {
        const i = 1; if (Math.abs(ax[0]) > 0.7 && !this.turnLock[i]) { this.turnLock[i] = true; app.snapTurn(ax[0] > 0 ? -Math.PI / 6 : Math.PI / 6); } if (Math.abs(ax[0]) < 0.3) this.turnLock[i] = false;
        if (Math.abs(ax[1]) > 0.2) app.vrRise(-ax[1], dt);
      }
    }
    for (const p of this.panels) { const id = hov.has(p) ? hov.get(p) : null; if (p.hover !== id) { p.hover = id; this.redraw(p); } }
    this.tagUpdate(); this.comfort();
  }
  // swimming fast in VR: the edges of the view darken a little (a comfort vignette), so the rush past the eyes is gentler
  comfort() {
    const sp = this.app._vel ? this.app._vel.length() : 0, k = Math.min(0.55, Math.max(0, (sp - 1.6) / 4)); let g = this.vig;
    if (!g) { if (k <= 0) return; const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), gr = x.createRadialGradient(128, 128, 40, 128, 128, 128); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.55, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,1)'); x.fillStyle = gr; x.fillRect(0, 0, 256, 256);
      const t = new THREE.CanvasTexture(c); g = this.vig = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0, depthTest: false, depthWrite: false, toneMapped: false })); g.position.set(0, 0, -0.45); g.renderOrder = 40; g.frustumCulled = false; this.app.camera.add(g); }
    g.material.opacity += (k - g.material.opacity) * 0.15; g.visible = g.material.opacity > 0.01;
  }
  // pointing at an animal shows its name over it, so you know the trigger will open its card (looked up a few times a second)
  tagUpdate() {
    const t = this.tag, st = (this.lastSel && this.lastSel.src ? this.lastSel : null) || this.ctrls.find((c) => c.src && c.hand === 'right') || this.ctrls.find((c) => c.src), eye = this._eye ||= new THREE.Vector3();
    if (!st || this.busy || this.app.look.on || this.ctrls.some((c) => c.dot.visible)) { t.mesh.visible = false; this._tagId = null; return; }
    this.app.camera.getWorldPosition(eye); this._tagN = (this._tagN + 1) % 6; if (this._tagN) { if (t.mesh.visible) t.mesh.lookAt(eye); return; }
    this.setRay(st); const hit = this.app.pickRay(this.ray.ray), d = hit && LIFE[hit.id];
    if (!d) { t.mesh.visible = false; this._tagId = null; return; }
    if (this._tagId !== hit.id) { this._tagId = hit.id; t.clear(); t.text(this.L(d.name), 26, 16, 40, '#ffffff', 700, 590, 1.1); t.done(); }
    const dist = Math.max(0.6, hit.t - 0.3); this.ray.ray.at(dist, t.mesh.position); t.mesh.position.y += 0.08 * Math.max(1, dist / 1.6);
    t.mesh.scale.setScalar(Math.min(12, Math.max(1, dist / 1.6))); t.mesh.lookAt(eye); t.mesh.visible = true;
  }
  diverMask(on) {
    if (on && !this.mask) { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); const g = x.createRadialGradient(256, 250, 150, 256, 250, 300);
      g.addColorStop(0, 'rgba(2,6,9,0)'); g.addColorStop(0.62, 'rgba(2,6,9,0)'); g.addColorStop(0.85, 'rgba(2,6,9,0.55)'); g.addColorStop(1, 'rgba(2,5,7,0.95)'); x.fillStyle = g; x.fillRect(0, 0, 512, 512);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; this.mask = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.7), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
      this.mask.position.set(0, -0.025, -0.5); this.mask.renderOrder = 30; this.mask.frustumCulled = false; } // half a metre out (no double image, clear of the near plane), drawn under the panels
    if (!this.mask) return; if (on && this.mask.parent !== this.app.camera) this.app.camera.add(this.mask); if (!on && this.mask.parent) this.mask.parent.remove(this.mask);
  }
  redraw(p) { if (p === this.menu) this.drawMenu(); else if (p === this.wrist) this.drawWrist(); else if (p === this.hud) this.drawHud(this.app.place && this.app.place.deep ? this.app.place : null); else if (p === this.card && this.cardId && p.mesh.visible) this.showCard(this.cardId, false); else if (p === this.gal && p.mesh.visible) this.drawGal(); }
  // real photos of real sunken places (sunken.js), one at a time on a big panel, from the menu in the Sunken City
  showGal(i = 0) { this.galI = (i + SUNKEN.length) % SUNKEN.length; this.gal.mesh.visible = true; this.drawGal(); this.placePanels('gal'); }
  drawGal() {
    const g = this.gal, s = SUNKEN[this.galI], by = SUNKEN_BY[s.id] || ['', '', '']; g.clear();
    let im = this.galImg[s.id]; if (!im) { im = this.galImg[s.id] = new Image(); im.onload = () => { if (g.mesh.visible && SUNKEN[this.galI] === s) this.drawGal(); }; im.src = 'real-photos/' + s.id + '.webp'; }
    const bw = g.W - 80, bh = 520; if (im.complete && im.naturalWidth) { const k = Math.min(bw / im.naturalWidth, bh / im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k; g.x.drawImage(im, 40 + (bw - w) / 2, 30 + (bh - h) / 2, w, h); }
    let y = g.text(this.L(s.title), 40, 572, 40, '#fff', 700, g.W - 80) + 2;
    y = g.text(this.L(s.where) + '  ·  ' + this.L(UI.photo) + ': ' + by[0] + ' · ' + by[1] + ' · Wikimedia Commons · ' + this.L(UI.resized), 40, y, 24, '#9fdcff', 400, g.W - 80) + 8;
    g.text(this.L(s.text), 40, y, 25, '#dfe9f2', 400, g.W - 80);
    const yb = g.H - 112; g.button('g-prev', '◀', 40, yb, 200, 84, { cb: () => this.showGal(this.galI - 1) }); g.button('g-next', '▶', 260, yb, 200, 84, { cb: () => this.showGal(this.galI + 1) });
    g.text((this.galI + 1) + ' / ' + SUNKEN.length, 490, yb + 24, 32, '#9fdcff', 600); g.button('g-close', '✕ ' + this.L(UI.close), g.W - 450, yb, 410, 84, { cb: () => { g.mesh.visible = false; } }); g.done();
  }
}
