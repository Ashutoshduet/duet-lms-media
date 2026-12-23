// DUET Ocean Lab 360 · the app: the screen, the dive sites, moving about, finding animals, VR / AR / VR box / Camera AR.
import * as THREE from 'three';
import { U, makeDome, makeGodRays, makeSnow, setWater, WATERS } from './water.js';
import { BUILDERS, arRoom } from './places.js';
import { deep } from './deep.js';
import { PLACES, LIFE, UI, STATUS, STOPS, ZONES, NUMBERS, GROUPS, HOME, SEA_OF, tempAt, zoneAt } from './content.js';
import { SUNKEN, SUNKEN_BY } from './sunken.js';
import { PHOTO } from './photos.js';
import { XR } from './xr.js';
import { PhoneVR, xrSafety } from './phone.js';
import { Sound } from './audio.js';
import { setQuality } from './models.js';
import { addLife2 } from './extras.js';
import { SEA_FOR } from './birds.js';
import { LESSONS, LUI } from './lessons.js';
import { bookLine } from './books.js';
import { Look } from './look.js';
import { loadSpecies, searchSpecies, ranks } from './species.js';
import { TAX } from './cardtax.js';

const ua = navigator.userAgent;
const QUEST = /OculusBrowser|Quest/i.test(ua);
const PHONE = !QUEST && (!!window.DuetNative || /Android|iPhone|iPad|iPod|Mobi/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1));
const qArg = /[?&]q=(\d)/.exec(location.search);
const Q = qArg ? Math.min(2, Math.max(0, +qArg[1] || 0)) : PHONE ? 0 : QUEST ? (/Quest 3/i.test(ua) ? 2 : 1) : 2;
const TEST = /[?&](test|shot)\b/.test(location.search);
const QUEST_APP = /[?&]app=vr\b/.test(location.search); // opened as the DUET Ocean Lab 360 app on a Meta Quest: the dive starts in VR
setQuality(Q);
const $ = (s) => document.querySelector(s);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

class App {
  constructor() {
    this.lang = (() => { try { return localStorage.getItem('duet.ocean.lang') || 'en'; } catch (e) { return 'en'; } })();
    if (!['en', 'hi', 'hg'].includes(this.lang)) this.lang = 'en';
    const c = $('#c');
    const R = this.renderer = new THREE.WebGLRenderer({ canvas: c, antialias: !PHONE, alpha: true, powerPreference: 'high-performance' });
    if (window.DuetPerf) DuetPerf.watch(R); else R.setPixelRatio(Math.min(devicePixelRatio, 2));
    R.setSize(innerWidth, innerHeight); R.toneMapping = THREE.NeutralToneMapping; R.toneMappingExposure = 1.25; R.outputColorSpace = THREE.SRGBColorSpace;
    R.xr.enabled = true; R.setClearColor(0x000000, 1);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.03, 600);
    this.player = new THREE.Group(); this.player.add(this.camera); this.scene.add(this.player);
    // daylight from above and the dim glow from below; the water code takes away what depth and distance take away
    this.hemi = new THREE.HemisphereLight(0xc8ecff, 0x8a8c7c, 2.5); this.sun = new THREE.DirectionalLight(0xfff8ea, 2.6); this.sun.position.set(-0.25, 1, -0.15);
    this.scene.add(this.hemi, this.sun);
    this.dome = makeDome(); this.snow = makeSnow(PHONE ? 1400 : 2600); this.rays = makeGodRays(Q > 1 ? 9 : 6);
    this.scene.add(this.dome, this.snow, this.rays);
    this.pos = V(0, -5, 8); this.yaw = 0; this.pitch = -0.15; this.vel = V(); this.keys = {}; this.joy = { x: 0, y: 0, up: 0 };
    this.place = null; this.placeId = null; this.site = {}; this.clock = new THREE.Clock(); this.ray = new THREE.Raycaster();
    this.sound = new Sound(); this.xr = new XR(this); this.phone = new PhoneVR(this); this.look = new Look(this);
    if (window.DuetGate) DuetGate.attachVR({ THREE, renderer: this.renderer, scene: this.scene, parent: this.player, camera: this.camera }); // in the headset the school-code screen is a panel there
    this.foundSet = (() => { try { return JSON.parse(localStorage.getItem('duet.ocean.found') || '{}'); } catch (e) { return {}; } })();
    this.ui(); this.input();
    addEventListener('resize', () => this.resize());
    R.setAnimationLoop(() => this.frame());
    const first = (location.hash.slice(1) || '').split('/')[0];
    const firstTrip = this.goPlace(PLACES.some((p) => p.id === first) ? first : 'reef', true);
    if (QUEST_APP) firstTrip.then(() => this.autoXR()); // the Quest app: the safety note, then straight into VR
    else if (!first && !/[?&]nohome\b/.test(location.search)) this.openHome(); // a fresh visit starts at Home, with the reef moving behind it
  }
  L(o) { return o ? (o[this.lang] || o.en) : ''; }
  licensed() { return !window.DuetGate || DuetGate.state === 'ok'; }
  toast(o, ms = 3500) { const t = $('#toast'); t.textContent = typeof o === 'string' ? o : this.L(o); t.classList.add('on'); clearTimeout(this._tt); this._tt = setTimeout(() => t.classList.remove('on'), ms); }
  resize() { if (this.phone.on) return this.phone.size(); this.camera.aspect = innerWidth / innerHeight; this.camera.updateProjectionMatrix(); this.renderer.setSize(innerWidth, innerHeight); }
  setBio(v) { this.snow.material.uniforms.uBio.value = v; }

  // ------------------------------------------------------------------ the screen
  ui() {
    const langBtns = $('#lang'); langBtns.innerHTML = [['en', 'EN', 'English'], ['hi', 'हिं', 'हिन्दी'], ['hg', 'Hg', 'Hinglish']].map(([k, t, n]) => `<button data-l="${k}" aria-label="${n}" lang="${k === 'hi' ? 'hi' : 'en'}">${t}</button>`).join('');
    langBtns.onclick = (e) => { const b = e.target.closest('button'); if (b) this.setLang(b.dataset.l); };
    $('#snd').onclick = () => this.toggleSound();
    $('#menuBtn').onclick = () => document.body.classList.toggle('side-on');
    $('#homeBtn').onclick = () => this.openHome(); $('#home').onclick = (e) => this.homeClick(e);
    { const side = $('#side'), sync = () => { side.inert = !document.body.classList.contains('side-on'); }; sync(); new MutationObserver(sync).observe(document.body, { attributes: true, attributeFilter: ['class'] }); } // closed menu: out of the Tab order
    $('#side').onclick = (e) => { const b = e.target.closest('[data-p]'); if (b) { document.body.classList.remove('side-on'); this.goPlace(b.dataset.p); } };
    $('#card .x').onclick = () => this.closeCard();
    $('#dChart').onclick = () => this.openChart(); $('#sideChart').onclick = () => { document.body.classList.remove('side-on'); this.openChart(); };
    $('#chart .x').onclick = () => this.closeChart();
    // on phones the depth list sits above the dive panel: keep its bottom clear of the panel, whatever height the panel has
    const fitGauge = () => { const g = $('#gaugeBox'), h = $('#hud'); if (!g || !h) return; if (innerWidth <= 760 && document.body.classList.contains('deep')) { const r = h.getBoundingClientRect(); if (r.height) g.style.bottom = Math.max(110, Math.round(innerHeight - r.top + 8)) + 'px'; const t = $('#top'); if (t) g.style.top = Math.round(t.getBoundingClientRect().bottom + 6) + 'px'; } else { g.style.bottom = ''; g.style.top = ''; }
      const box = $('#stops'), b = box && box.querySelector('button.on'); if (b && box.scrollHeight > box.clientHeight) box.scrollTop = Math.max(0, b.offsetTop - (box.clientHeight - b.offsetHeight) / 2); };
    try { const ro = new ResizeObserver(fitGauge); ro.observe($('#hud')); ro.observe($('#top')); } catch (e) { /* older browsers: the CSS default stays */ } addEventListener('resize', fitGauge);
    $('#allBtn').onclick = () => this.openAll(); $('#sideAll').onclick = () => { document.body.classList.remove('side-on'); this.openAll(); };
    $('#lesBtn').onclick = () => this.openLessons(); $('#sideLes').onclick = () => { document.body.classList.remove('side-on'); this.openLessons(); }; $('#les').onclick = (e) => this.lessonClick(e);
    $('#all').onclick = (e) => { if (e.target.closest('.x')) return this.closeAll(); const c = e.target.closest('[data-c]'); if (c) { this.closeAll(); this.showCard(c.dataset.c); return; } const b = e.target.closest('[data-s]'); if (b) { this.closeAll(); this.meet(b.dataset.i, b.dataset.s); } };
    $('#chart tbody').onclick = async (e) => { const b = e.target.closest('[data-g]'); if (!b) return; const i = +b.dataset.g; this.closeChart(); if (!(this.place && this.place.deep)) await this.goPlace('deep'); if (this.place && this.place.deep) { this.place.goStop(i); this.drawDeep(true); } };
    $('#card .go').onclick = () => { this.look.close(); this.goTo(this.cardId); };
    $('#card .look').onclick = () => this.lookAt(this.cardId, this.cardRec);
    $('#bSea').onclick = () => this.seaUpDown();
    $('#bJump').onclick = () => this.jumpIn(); $('#dMode').onclick = () => { const p = this.place; if (p && p.setMode) this.setDiveMode(p.mode === 'dive' ? 'sub' : 'dive'); };
    $('#bGal').onclick = () => this.openGal(); $('#gal').onclick = (e) => { if (e.target.closest('.x')) this.closeGal(); };
    { const sq = $('#sq'); let t = 0; sq.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => this.renderSearch(sq.value), 160); });
      sq.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (sq.value) { sq.value = ''; this.renderSearch(''); } else this.closeAll(); } }); }
    $('#look').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const k = b.className;
      if (k === 'x') this.look.close(); else if (k === 'l') this.look.turn(-0.35, 0); else if (k === 'r') this.look.turn(0.35, 0); else if (k === 'in') this.look.zoomBy(1.2); else if (k === 'out') this.look.zoomBy(1 / 1.2);
      else if (k === 'info' && this.look.id) this.showCard(this.look.id, true, this.look.rec); };
    $('#site').onchange = (e) => this.setSite(e.target.value);
    $('#bVR').onclick = () => this.startXR('vr'); $('#bAR').onclick = () => this.startXR('ar');
    $('#bBox').onclick = () => this.startPhone('box'); $('#bCam').onclick = () => this.startPhone('cam');
    $('#help').onclick = () => this.toast(PHONE ? UI.moveTouch : UI.move, 7000);
    $('#dDown').onclick = () => this.deepGo(1); $('#dUp').onclick = () => this.deepGo(-1); $('#dLamp').onclick = () => this.toggleLamp();
    $('#stops').onclick = (e) => { const b = e.target.closest('[data-s]'); if (b && this.place && this.place.deep) { this.place.goStop(+b.dataset.s); this.drawDeep(true); } };
    $('#finds').onclick = (e) => { const bt = e.target.closest('[data-b]'); if (bt) return this.backToBoat(); const b = e.target.closest('[data-f]'); if (!b) return; if (this.place && this.place.air) this.goTo(b.dataset.f); this.showCard(b.dataset.f); }; // above the waves a name takes you there: onto its ice, or beside it in the sea
    // XR buttons only where they can work
    if (navigator.xr) { navigator.xr.isSessionSupported('immersive-vr').then((ok) => { $('#bVR').hidden = !ok; }).catch(() => {}); navigator.xr.isSessionSupported('immersive-ar').then((ok) => { $('#bAR').hidden = !ok; }).catch(() => {}); }
    const touch = matchMedia('(pointer: coarse)').matches || PHONE; $('#bBox').hidden = $('#bCam').hidden = !touch; document.body.classList.toggle('touch', touch);
    this.drawUI();
    // the screen buttons fade away while you explore, and come back when the mouse goes near them (or you touch them)
    this.lastUI = performance.now();
    const wake = () => { this.lastUI = performance.now(); document.body.classList.remove('calm'); };
    for (const sel of ['#top', '#finds', '#card', '#side', '#hud', '#gaugeBox']) { const el = $(sel); if (el) { el.addEventListener('pointerenter', wake); el.addEventListener('pointerdown', wake); el.addEventListener('focusin', wake); } }
    addEventListener('mousemove', (e) => { if (e.clientY < 90 || e.clientY > innerHeight - 150) wake(); });
  }
  setLang(l) { this.lang = l; try { localStorage.setItem('duet.ocean.lang', l); } catch (e) {} document.documentElement.lang = l === 'hi' ? 'hi' : 'en'; this.drawUI(); if (this.cardId) this.showCard(this.cardId, true); if (this.xr.on) { this.xr.drawWrist(); this.xr.drawHud(this.place && this.place.deep ? this.place : null); } }
  drawUI() {
    for (const b of document.querySelectorAll('#lang button')) { b.classList.toggle('on', b.dataset.l === this.lang); b.setAttribute('aria-pressed', b.dataset.l === this.lang ? 'true' : 'false'); }
    $('#title').textContent = this.L(UI.title); $('#tag').textContent = this.L(UI.tag);
    $('#sideT').textContent = this.L(UI.places); $('#side').setAttribute('aria-label', this.L(UI.places)); $('#menuBtn').setAttribute('aria-label', this.L(UI.places)); $('#snd').setAttribute('aria-label', this.L(UI.sound)); $('#help').setAttribute('aria-label', this.L(UI.help)); for (const x of document.querySelectorAll('.x')) x.setAttribute('aria-label', this.L(UI.close));
    $('#side .list').innerHTML = PLACES.map((p) => `<button data-p="${p.id}" class="pl${p.id === this.placeId ? ' on' : ''}"><span class="ic">${p.icon}</span><span class="tx"><b>${this.L(p.name)}</b><small>${this.L(p.blurb)}</small></span><span class="lk">${p.free ? this.L(UI.free) : this.licensed() ? '' : '🔒'}</span></button>`).join('');
    $('#bVR').textContent = '🥽 ' + this.L(UI.vr); $('#bAR').textContent = '🏠 ' + this.L(UI.ar); $('#bBox').textContent = '📦 ' + this.L(UI.box); $('#bCam').textContent = '📷 ' + this.L(UI.cam);
    $('#homeBtn').setAttribute('aria-label', this.L(UI.home)); $('#homeBtn').title = this.L(UI.home); if ($('#home').classList.contains('on')) this.drawHome();
    $('#snd').textContent = this.sound.on ? '🔊' : '🔇'; $('#snd').title = this.L(UI.sound); $('#help').title = this.L(UI.help);
    $('#credits').textContent = this.L(UI.credits); $('#dDown').textContent = '▼ ' + this.L(UI.down); $('#dUp').textContent = '▲ ' + this.L(UI.up); $('#dLamp').textContent = '💡 ' + this.L(UI.lamp); $('#dChart').textContent = '📏 ' + this.L(UI.chart); $('#sideChart').textContent = '📏 ' + this.L(UI.chart) + ' · ' + this.L(UI.numbers); $('#sideAll').textContent = '📚 ' + this.L(UI.allLife); $('#sideLes').textContent = '📖 ' + this.L(LUI.title); $('#lesBtn').title = this.L(LUI.title); $('#lesBtn').setAttribute('aria-label', this.L(LUI.title)); if ($('#les').classList.contains('on')) this.drawLessons(this._les); $('#allBtn').title = this.L(UI.allLife); $('#allBtn').setAttribute('aria-label', this.L(UI.allLife)); if ($('#all').classList.contains('on')) this.drawAll(); if ($('#chart').classList.contains('on')) this.drawChart();
    $('#loading .t').textContent = this.L(UI.loading);
    const pl = PLACES.find((p) => p.id === this.placeId);
    if (pl) {
      $('#pname').textContent = pl.icon + ' ' + this.L(pl.name); $('#whereT').textContent = this.L(UI.where);
      const cur = this.site[pl.id] || pl.sites[0].id; $('#site').innerHTML = pl.sites.map((s) => `<option value="${s.id}"${s.id === cur ? ' selected' : ''}>${this.L(s.name)}</option>`).join('');
      this.drawFinds(); this.drawSea(); this.drawGalBtn(); this.drawJumpBtn(); if ($('#gal').classList.contains('on')) this.drawGal(); if (this.xr.gal && this.xr.gal.mesh.visible) this.xr.drawGal();
      if (this.place && this.place.deep) { $('#stops').innerHTML = STOPS.map((s, i) => `<button data-s="${i}">${s.d.toLocaleString('en-IN')} m · ${this.stopName(s)}</button>`).join(''); this.drawDeep(true); }
    }
  }
  drawFinds() {
    const p = this.place; if (!p) return; const f = this.foundSet[p.id] || []; const n = p.finds.filter((id) => f.includes(id)).length;
    $('#finds').innerHTML = `<div class="h">${this.L(p.air ? UI.goAbove : UI.find)} <b>${n}/${p.finds.length}</b></div>` + (p.air ? `<button data-b="1">🚤 ${this.L(UI.boat)}</button>` : '') + p.finds.map((id) => `<button data-f="${id}" class="${f.includes(id) ? 'got' : ''}">${f.includes(id) ? '✓ ' : ''}${this.L(LIFE[id].name)}</button>`).join('');
    $('#finds').hidden = !p.finds.length; // Real 360° photos have nothing to find
  }
  found() { const p = this.place; if (!p) return '0/0'; const f = this.foundSet[p.id] || []; return p.finds.filter((id) => f.includes(id)).length + '/' + p.finds.length; }
  setSite(id) { const pl = PLACES.find((p) => p.id === this.placeId); this.site[pl.id] = id; this.drawSea(); if ($('#site').value !== id) $('#site').value = id; const s = pl.sites.find((x) => x.id === id); if (s) this.toast(s.fact, 9000); if (this.place && this.place.onSite) { if (this.place.air) { this.closeCard(); if (this.look.on) this.look.close(); if (this.xr.card) this.xr.card.mesh.visible = false; } this.place.onSite(id); if (this.place.air) { this.drawFinds(); this.drawSea(); } } }

  // ------------------------------------------------------------------ the dive sites
  async goPlace(id, first = false) { if (this._vel) this._vel.set(0, 0, 0); this._push = 0;
    if (this._homeOn && this._homeOn()) this.closeHome(); // any trip to a place leaves Home
    const pl = PLACES.find((p) => p.id === id); if (!pl && id !== 'ar') return;
    if (pl && window.DuetGate && !DuetGate.allow(!!pl.free)) { if (!this.place && id !== 'reef') return this.goPlace('reef', first); return; }
    if (id !== 'city') { if ($('#gal').classList.contains('on')) this.closeGal(); if (this.xr.gal) this.xr.gal.mesh.visible = false; } // the real photos belong to the Sunken City
    const ask = this._ask = (this._ask || 0) + 1; // a newer tap replaces this one while we wait
    for (let i = 0; this.loadingNow && i < 300; i++) await new Promise((r) => setTimeout(r, 100)); // one site at a time
    if (ask !== this._ask) return;
    this.loadingNow = true; document.body.classList.add('loading');
    this.closeCard();
    this.look.close(); this.cardRec = null; if (this.place) { this.scene.remove(this.place.group); disposeTree(this.place.group); this.place = null; }
    const ctx = { q: Q, setBio: (v) => this.setBio(v) };
    try {
      this.place = id === 'deep' ? await deep(ctx) : id === 'ar' ? await arRoom(ctx) : await BUILDERS[id](ctx);
      if (BUILDERS[id] && !this.place.photo && !this.place.air) addLife2(this.place, id, ctx); // the extra shells, corals, seaweeds and animals
      if (this.place.onSite && pl) { const sid = this.site[pl.id] || pl.sites[0].id; this.place.onSite(sid); const s = pl.sites.find((x) => x.id === sid); if (s) setTimeout(() => { if (this.placeId === id) this.toast(s.fact, 9000); }, 600); } // Real 360° photos: the chosen photo, and its credit
    } catch (e) { console.error(e); this.toast('Error: ' + e.message, 8000); this.loadingNow = false; document.body.classList.remove('loading'); return; }
    this.placeId = id; this.scene.add(this.place.group);
    if (id !== 'ar') { this.lastPlace = id; history.replaceState(null, '', '#' + id); }
    setWater(this.place.waterNow || WATERS[this.place.water] || WATERS.reef); U.uSurf.value = this.place.surf ?? 0; U.uLamp.value = 0; this.setBio(0);
    const s = this.place.start; this.pos.copy(s.p); this.yaw = s.yaw; this.pitch = s.pitch; this.vel.set(0, 0, 0);
    const deepNow = !!this.place.deep; document.body.classList.toggle('deep', deepNow); document.body.classList.toggle('uw', !this.place.air && !this.place.photo && id !== 'ar'); document.body.classList.toggle('dive', !!(deepNow && this.place.mode === 'dive'));
    this.rays.visible = !deepNow && id !== 'ar' && !this.place.noRays; this.dome.visible = !(id === 'ar' && (this.xr.on || this.phone.on)) && !this.place.photo && !this.place.air;
    this.sound.mode(id);
    if (this.xr.on) this.xrPlace();
    this.drawUI();
    // let the scans arrive before lifting the curtain (they pop in later on a slow phone)
    await new Promise((r) => setTimeout(r, first ? 900 : 300));
    document.body.classList.remove('loading'); this.loadingNow = false;
    if (pl && !first) this.toast(this.L(pl.blurb), 4500);
    if (this.place && this.place.air) { const tok = this._surfTok = {}; setTimeout(() => { if (this.placeId === id && this._surfTok === tok && !this.xr.on && !this.phone.on) this.toast(document.body.classList.contains('touch') ? UI.surfTipT : UI.surfTip, 10000); }, 9800); } // how to get onto the ice
    if (first && !TEST && !this._homeOn()) this.toast(PHONE ? UI.moveTouch : UI.move, 7000); // Home shows how to move instead
  }

  // ------------------------------------------------------------------ finding animals
  centre(a, out) {
    if (a.school) { out.copy(a.school.centre); if (a.hold) a.hold.localToWorld(out); return out; }
    a.obj.getWorldPosition(out); const sz = a.obj.userData.size; out.y += sz ? Math.min(sz.y / 2, a.r) : a.yc; return out;
  }
  pickRay(ray) {
    const p = this.place; if (!p) return null; let best = null; const c = V();
    for (const a of p.animals) {
      if (!LIFE[a.id]) continue; // nothing to show: not pickable
      if (a.obj && !visibleUp(a.obj)) continue; if (a.hold && !a.hold.visible) continue;
      if (a.school) { // a school is hit where its fish are, so it never hides what swims behind it
        const P = a.school.p, q = V(); let hit = -1;
        for (let i = 0; i < P.length; i += 3) { q.set(P[i], P[i + 1], P[i + 2]); if (a.hold) a.hold.localToWorld(q); const t = q.clone().sub(ray.origin).dot(ray.direction); if (t < 0 || t > 60) continue; if (ray.distanceSqToPoint(q) < 0.36 && (hit < 0 || t < hit)) hit = t; }
        if (hit >= 0 && (!best || hit < best.t)) best = { id: a.id, t: hit, a }; continue;
      }
      this.centre(a, c); const t = c.clone().sub(ray.origin).dot(ray.direction); if (t < 0 || t > 60) continue;
      const d2 = ray.distanceSqToPoint(c), rr = a.r * 1.15; if (d2 < rr * rr && (!best || t < best.t)) best = { id: a.id, t, a };
    }
    if (!best && p.kelpPos) { for (const k of p.kelpPos) { const dx = ray.direction.x, dz = ray.direction.z; const L2 = dx * dx + dz * dz; if (L2 < 1e-6) continue; const t = ((k.x - ray.origin.x) * dx + (k.z - ray.origin.z) * dz) / L2; if (t < 0 || t > 25) continue;
      const px = ray.origin.x + dx * t - k.x, pz = ray.origin.z + dz * t - k.z, py = ray.origin.y + ray.direction.y * t; if (px * px + pz * pz < 0.25 && py > k.y && py < -0.3 && (!best || t < best.t)) best = { id: 'kelp', t }; } }
    if (!best && p.floorItem && ray.direction.y < -0.05) { const t = (p.floor(ray.origin.x, ray.origin.z) + 0.25 - ray.origin.y) / ray.direction.y; if (t > 0 && t < 12) best = { id: p.floorItem, t }; }
    return best;
  }
  onPick(id) {
    const p = this.place; if (!p || !LIFE[id]) return; this.sound.click();
    if (p.finds.includes(id)) { const f = this.foundSet[p.id] ||= []; if (!f.includes(id)) { f.push(id); try { localStorage.setItem('duet.ocean.found', JSON.stringify(this.foundSet)); } catch (e) {} this.drawFinds(); if (this.xr.on) this.xr.drawWrist();
      if (p.finds.every((x) => f.includes(x))) setTimeout(() => this.toast(UI.allFound, 6000), 800); } }
  }
  showCard(id, keep, rec) {
    const d = LIFE[id]; if (!d) return; if (id !== this.cardId || rec) this.cardRec = rec || null; this.cardId = id; const c = $('#card');
    c.querySelector('h2').textContent = this.L(d.name);
    // the full scientific name (who named it, and when) and its place in the tree of life, from WoRMS (js/cardtax.js)
    const tx = TAX[id], tax = c.querySelector('.tax'); tax.replaceChildren(); tax.hidden = !tx;
    c.querySelector('.sci').textContent = tx ? tx[1] + (tx[2] ? ' ' + tx[2] : '') + (tx[3] !== 'species' && UI.rk[tx[3]] ? ' · ' + this.L(UI.aGroup) + ' ' + this.L(UI.rk[tx[3]]).toLowerCase() : '') : typeof d.sci === 'string' ? d.sci : this.L(d.sci);
    if (tx) { tax.setAttribute('aria-label', this.L(UI.tree)); const steps = [['kingdom', tx[4]], ['phylum', tx[5]], ['class', tx[6]], ['order', tx[7]], ['family', tx[8]], ['genus', tx[9]]];
      if (tx[3] === 'species') steps.push(['species', tx[1]]); else if (UI.rk[tx[3]] && !steps.some((s) => s[0] === tx[3] && s[1])) steps.push([tx[3], tx[1]]);
      for (const [k, v] of steps) { if (!v) continue; const s = document.createElement('span'), e = document.createElement('em'); e.textContent = this.L(UI.rk[k]); s.append(e, ' ', v); tax.append(s); } }
    // a real photo from Wikimedia Commons, with its author and licence under it (the licences ask for that credit)
    const ph = PHOTO[id], fig = c.querySelector('.ph'), img = fig.querySelector('img'), cap = fig.querySelector('figcaption');
    fig.hidden = !ph;
    if (ph) {
      img.onerror = () => { fig.hidden = true; }; img.alt = this.L(d.name); img.src = 'photos/' + id + '.webp';
      cap.textContent = ''; cap.append(this.L(UI.photo) + ': ' + ph.by + ' · ' + ph.lic + ' · ');
      const a = document.createElement('a'); a.href = ph.src; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Wikimedia Commons'; cap.append(a);
    }
    const rows = [['size', d.size], ['eats', d.eats], ['lives', d.lives], ['at', d.at], ['when', d.when], ['status', d.st ? STATUS[d.st] : null], ['book', bookLine(id)]].filter((r) => r[1]);
    c.querySelector('dl').innerHTML = rows.map(([k, v]) => `<dt>${this.L(UI[k])}</dt><dd>${this.L(v)}</dd>`).join('');
    c.querySelector('.fact b').textContent = this.L(UI.fact); c.querySelector('.fact p').textContent = this.L(d.fact);
    c.querySelector('.go').textContent = this.L(UI.go); c.querySelector('.go').hidden = !!(this.place && this.place.deep) || this.phone.on || !this.place || !this.place.animals.some((a) => a.id === id);
    const lk = c.querySelector('.look'); icon(lk, '🔍', this.L(UI.look)); lk.hidden = this.phone.on || !this.look.record(id, this.cardRec);
    c.inert = false; c.classList.add('on'); if (!keep) this.onPick(id);
  }
  // ⬆ Surface: from a dive site up to the top of its ocean; ⬇ Dive: from the surface down to a dive in that ocean
  seaOf() { const p = this.placeId; if (!p || p === 'deep' || p === 'ar' || p === 'real360') return null; if (p === 'surface') return 'surface'; const pl = PLACES.find((x) => x.id === p); return pl ? SEA_OF[this.site[p] || pl.sites[0].id] || null : null; }
  seaUpDown() { const s = this.seaOf(); if (!s) return;
    if (s === 'surface') { const d = this.place && this.place.dive; if (!d) return; this.site[d[0]] = d[1]; this.goPlace(d[0]); }
    else { this.site.surface = s; this.goPlace('surface'); } }
  drawSea() { const b = $('#bSea'), s = this.seaOf(); b.hidden = !s || this.phone.on; if (!s) return; const up = s !== 'surface';
    b.textContent = (up ? '⬆ ' : '⬇ ') + this.L(up ? UI.goUp : UI.goDown); b.title = this.L(up ? UI.upTip : UI.downTip); b.setAttribute('aria-label', b.title); }
  // Look closer: open it for the animal on the card (the one you picked, or the first of its kind here)
  lookAt(id, rec) { const a = this.look.record(id, rec); if (!a) return; if (!this.xr.on) this.closeCard(); this.look.open(a); }
  onLook(on) {
    document.body.classList.toggle('looking', on); const b = $('#look'); b.hidden = !on; b.inert = !on;
    if (on) { const d = LIFE[this.look.id]; b.querySelector('.nm').textContent = d ? this.L(d.name) : ''; b.querySelector('.sz').textContent = d && d.size ? this.L(UI.size) + ': ' + this.L(d.size) : '';
      b.querySelector('.hint').textContent = this.L(UI.lookHint); icon(b.querySelector('.info'), 'ℹ', this.L(UI.about)); b.setAttribute('aria-label', this.L(UI.look) + (d ? ': ' + this.L(d.name) : ''));
      for (const [k, s] of [['l', 'turnL'], ['r', 'turnR'], ['in', 'zoomIn'], ['out', 'zoomOut'], ['x', 'close']]) { const e = b.querySelector('.' + k); e.setAttribute('aria-label', this.L(UI[s])); e.title = this.L(UI[s]); }
      this.vel.set(0, 0, 0); this.glide = null; if (!this.xr.on) { const f = document.activeElement; this._lookFrom = f && f !== document.body && !b.contains(f) ? f : null; b.querySelector('.x').focus({ preventScroll: true }); } }
    else { const f = this._lookFrom; this._lookFrom = null; if (!this.xr.on) { const t = $('#card').classList.contains('on') ? $('#card .x') : (f && document.body.contains(f) && f.offsetParent ? f : null); if (t) t.focus({ preventScroll: true }); } }
    if (this.xr.on && this.xr.card.mesh.visible && this.xr.cardId) this.xr.showCard(this.xr.cardId, false); // its Look closer button on or off
    this.renderer.domElement.style.cursor = on ? 'grab' : '';
  }
  closeCard() { const c = $('#card'); c.classList.remove('on'); c.inert = true; this.cardId = null; this.cardRec = null; }
  stopName(s) { const t = this.L(s.name).replace(/^[\d,.]+\s*(m|मी|मीटर)\s*:\s*/, '').replace(/,\s*[\d,.]+\s*(m|मी|मीटर)$/, ''); return t.charAt(0).toUpperCase() + t.slice(1); } // the depth is shown beside it already
  // the ocean in numbers and what lives at each depth, with the pressure there
  // ------------------------------------------------------------------ Home: every dive site and the lessons on one page
  openHome() { if (this.xr.on || this.phone.on) return; for (const [d, f] of [['#les', 'closeLessons'], ['#all', 'closeAll'], ['#chart', 'closeChart'], ['#gal', 'closeGal']]) if ($(d).classList.contains('on')) this[f]();
    if (!this._homeOn()) { const f = document.activeElement; this._homeFrom = f && f !== document.body && !$('#home').contains(f) ? f : null; }
    document.body.classList.remove('side-on'); if (this.cardId) this.closeCard(); this.look.close(); this.drawHome(); $('#home').classList.add('on'); if (!this._inertWas) { this._inertWas = new Map(); for (const el of this._homeBehind()) { this._inertWas.set(el, el.inert); el.inert = true; } } /* a real dialog: nothing behind it takes focus (each one's own state comes back on closing) */ requestAnimationFrame(() => { const on = $('#home .st.on') || $('#home .st'); if (on && this._homeOn()) on.focus({ preventScroll: true }); }); }
  _homeOn() { return document.getElementById('home').classList.contains('on'); }
  _homeBehind() { return [...document.body.children].filter((el) => el.id !== 'home' && !['SCRIPT', 'STYLE'].includes(el.tagName) && !(el.id || '').startsWith('duet') && el.id !== 'toast'); }
  closeHome() { const was = this._homeOn(); $('#home').classList.remove('on'); if (this._inertWas) { for (const [el, v] of this._inertWas) el.inert = el.id === 'side' ? !document.body.classList.contains('side-on') : v; this._inertWas = null; } if (!was) return; const f = this._homeFrom; this._homeFrom = null; if (f && f.focus && document.body.contains(f) && f.offsetParent) f.focus(); else { const c = $('#c'); if (c) c.focus(); } }
  drawHome() { const L = (o) => this.L(o), esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
    $('#homeT').textContent = L(UI.title); $('#home .sub').textContent = L(UI.homeSub); $('#home .hs').textContent = L(UI.homeSites); $('#home .hl').textContent = L(UI.homeLearn);
    $('#home .x').setAttribute('aria-label', L(UI.close || UI.homeBack)); $('#home .back').textContent = '🤿 ' + L(UI.homeBack); $('#home .tip').textContent = L(document.body.classList.contains('touch') ? UI.homeTipT : UI.homeTip);
    $('#home .sites').innerHTML = PLACES.map((p) => `<button class="st${p.id === this.placeId ? ' on' : ''}" data-p="${p.id}"><span class="ic" aria-hidden="true">${p.icon}</span><span><b>${esc(L(p.name))}</b><small>${esc(L(p.blurb))}</small></span><span class="lk">${p.free ? esc(L(UI.free)) : this.licensed() ? '' : '🔒'}</span></button>`).join('');
    $('#home .acts').innerHTML = [['les', '📖', LUI.title], ['all', '📚', UI.allLife], ['chart', '📏', UI.chart]].map(([k, i, t]) => `<button data-a="${k}">${i} ${esc(L(t))}</button>`).join(''); }
  homeClick(e) { if (e.target === $('#home')) return this.closeHome(); if (e.target.closest('.x') || e.target.closest('.back')) return this.closeHome();
    const p = e.target.closest('[data-p]'); if (p) { this.closeHome(); if (p.dataset.p !== this.placeId) this.goPlace(p.dataset.p); return; }
    const a = e.target.closest('[data-a]'); if (a) { this.closeHome(); if (a.dataset.a === 'les') this.openLessons(); else if (a.dataset.a === 'all') this.openAll(); else this.openChart(); } }
  openChart() { if ($('#les').classList.contains('on')) this.closeLessons(); if ($('#all').classList.contains('on')) this.closeAll(); if ($('#gal').classList.contains('on')) this.closeGal(); this._chartFrom = document.activeElement; this.drawChart(); $('#chart').classList.add('on'); $('#chart .x').focus(); }
  closeChart() { $('#chart').classList.remove('on'); const f = this._chartFrom; this._chartFrom = null; if (f && f.focus && document.body.contains(f) && f.offsetParent) f.focus(); }
  drawChart() {
    const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    $('#numT').textContent = this.L(UI.numbers); $('#chartT').textContent = this.L(UI.chartT); $('#cD').textContent = this.L(UI.colDepth); $('#cP').textContent = this.L(UI.colPress); $('#cL').textContent = this.L(UI.colLife);
    $('#chart .nums').innerHTML = NUMBERS.map(([ic, big, txt]) => `<div><span aria-hidden="true">${ic}</span><b>${esc(this.L(big))}</b>${esc(this.L(txt))}</div>`).join('');
    let z = ''; const rows = [];
    STOPS.forEach((s, i) => { if (s.zone !== z) { z = s.zone; rows.push(`<tr class="z"><td colspan="4">${esc(this.L(ZONES[z]))}</td></tr>`); }
      rows.push(`<tr><td class="d">${s.d.toLocaleString('en-IN')} m</td><td class="p">≈ ${Math.round(1 + s.d / 10).toLocaleString('en-IN')} ${esc(this.L(UI.atm))}<br><small>${tempAt(s.d).toFixed(1)} °C</small></td><td><b>${esc(this.stopName(s))}</b><small>${esc(this.L(s.life || ''))}</small></td><td><button class="g" data-g="${i}">${esc(this.L(UI.goStop))}</button></td></tr>`); });
    $('#chart tbody').innerHTML = rows.join('');
  }
  // every kind of living thing in the app, by group, with the dive sites where each one can be met
  // from the boat, straight into the sea as a diver
  drawJumpBtn() { const b = $('#bJump'); b.hidden = this.placeId !== 'surface' || this.phone.on; icon(b, '🤿', this.L(UI.jumpIn)); b.title = this.L(UI.jumpTip); }
  async jumpIn() { await this.goPlace('deep'); const p = this.place; if (this.placeId !== 'deep' || !p || !p.setMode) return; p.depth = p.target = 1.5; p.stop = 0; p.diveTime = 0; p._seen = 0; this.setDiveMode('dive'); }
  // real photos of real sunken places, from the Sunken City (sunken.js)
  drawGalBtn() { const b = $('#bGal'); b.hidden = this.placeId !== 'city' || this.phone.on; icon(b, '📷', this.L(UI.galBtn)); b.title = this.L(UI.galT); }
  openGal() { if ($('#all').classList.contains('on')) this.closeAll(); if ($('#chart').classList.contains('on')) this.closeChart(); this._galFrom = document.activeElement; this.drawGal(); $('#gal').classList.add('on'); $('#gal .x').focus(); }
  closeGal() { $('#gal').classList.remove('on'); const f = this._galFrom; this._galFrom = null; if (f && f.focus && document.body.contains(f) && f.offsetParent) f.focus(); }
  drawGal() {
    const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
    $('#galT').textContent = this.L(UI.galT); $('#gal .big').textContent = this.L(UI.galSub);
    const had = $('#gal .gl').contains(document.activeElement); // (a link inside is about to be replaced)
    $('#gal .gl').replaceChildren(...SUNKEN.map((s) => { const f = el('figure'); f.setAttribute('role', 'listitem'); const by = SUNKEN_BY[s.id] || ['', '', ''];
      const im = el('img'); im.src = 'real-photos/' + s.id + '.webp'; im.width = s.w; im.height = s.h; im.loading = 'lazy'; im.decoding = 'async'; im.alt = this.L(s.title) + ' — ' + this.L(s.where);
      const fc = el('figcaption'); fc.append(el('b', null, this.L(s.title)), el('span', 'wh', this.L(s.where)), el('p', null, this.L(s.text)));
      const sm = el('small', null, this.L(UI.photo) + ': ' + by[0] + ' · '); const lk = (t, u) => { const a = el('a', null, t); a.href = u; a.target = '_blank'; a.rel = 'noopener noreferrer'; return a; };
      sm.append(by[3] ? lk(by[1], by[3]) : by[1], ' · ', lk('Wikimedia Commons', 'https://commons.wikimedia.org/wiki/' + by[2]), ' · ' + this.L(UI.resized)); fc.append(sm);
      f.append(im, fc); return f; }));
    if (had) $('#gal .x').focus();
  }
  openAll() { if ($('#les').classList.contains('on')) this.closeLessons(); if ($('#chart').classList.contains('on')) this.closeChart(); if ($('#gal').classList.contains('on')) this.closeGal(); this._allFrom = document.activeElement; this.drawAll(); $('#all').classList.add('on'); $('#all .x').focus(); }
  closeAll() { $('#all').classList.remove('on'); const f = this._allFrom; this._allFrom = null; if (f && f.focus && document.body.contains(f) && f.offsetParent) f.focus(); }
  drawAll() {
    const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const where = {}; for (const [s, ids] of Object.entries(HOME)) for (const i of ids) (where[i] = where[i] || []).push(s);
    const pl = Object.fromEntries(PLACES.map((p) => [p.id, p])); const living = GROUPS.filter((g) => g.id !== 'thing').reduce((n, g) => n + g.ids.length, 0);
    $('#allT').textContent = '📚 ' + this.L(UI.allLife); $('#all .big').innerHTML = `<b>${living}</b>${esc(this.L(UI.living))}`;
    this._where = where; const sq = $('#sq'); sq.placeholder = '🔎 ' + this.L(UI.sPh); sq.setAttribute('aria-label', this.L(UI.sPh)); this.renderSearch(sq.value);
    $('#all .body').innerHTML = GROUPS.map((g) => `<div class="grp">${g.icon} ${esc(this.L(g.name))} · ${g.ids.length}</div><div class="items">` + g.ids.filter((i) => LIFE[i]).map((i) => `<div class="it"><button class="n" data-c="${i}">${esc(this.L(LIFE[i].name))}</button>` +
      (where[i] || []).filter((s) => pl[s]).map((s) => { const t = esc(this.L(UI.meetAt) + ': ' + this.L(pl[s].name)); return `<button class="s" data-i="${i}" data-s="${s}" title="${t}" aria-label="${t}">${pl[s].icon}</button>`; }).join('') + '</div>').join('') + '</div>').join('');
  }
  // search every living sea species (js/species.js): the list comes the first time you search
  renderSearch(q) {
    const box = $('#sres'), info = $('#sinfo'), body = $('#all .body'), D = this.species; q = String(q || '');
    const on = q.trim().length >= 2; body.hidden = on;
    if (!on) { box.replaceChildren(); info.textContent = (D ? D.n.toLocaleString('en-IN') + ' ' + this.L(UI.sCount) + ' · ' : '') + this.L(UI.sSrc); if (!D) this.preloadSpecies(); return; }
    if (!D) { info.textContent = this.L(UI.sLoading); this.preloadSpecies(() => { if ($('#sq').value === q) this.renderSearch(q); }); return; }
    const { list, more } = searchSpecies(D, q, 60);
    info.textContent = list.length ? (list.length + more).toLocaleString('en-IN') + ' ' + this.L(UI.sFound) + (more ? ' · ' + this.L(UI.sMore) : '') : this.L(UI.sNone);
    box.replaceChildren(...list.map((i) => this.speciesItem(D, i)));
  }
  preloadSpecies(then) { loadSpecies().then((D) => { const first = !this.species; this.species = D; if (then) then(); else if (first && !$('#sq').value.trim()) this.renderSearch(''); }).catch(() => { $('#sinfo').textContent = this.L(UI.sFail); }); }
  speciesItem(D, i) {
    const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
    const card = D.card.get(i), names = D.eng[i] ? D.eng[i].split('; ') : [], it = el('div', 'sr' + (card ? ' card' : '')); it.setAttribute('role', 'listitem');
    const title = card ? this.L(LIFE[card].name) : names[0] ? names[0].charAt(0).toUpperCase() + names[0].slice(1) : '';
    if (title) it.append(el('div', 't', title));
    const sc = el('div', 'sc'); const sn = el('i', null, D.name[i]); if (!title) { sn.className = 't'; } sc.append(sn); if (D.auth[i]) sc.append(' ', el('small', null, this.L(UI.sNamed) + ': ' + D.auth[i])); it.append(sc);
    const rk = el('div', 'rks'); for (const [k, v] of [...ranks(D, i), ['genus', D.name[i].split(' ')[0]]]) { const s = el('span'); s.append(el('em', null, this.L(UI.rk[k])), ' ', v); rk.append(s); } it.append(rk);
    const other = names.filter((n) => n.toLowerCase() !== title.toLowerCase()); if (other.length) it.append(el('div', 'al', this.L(UI.sAlso) + ': ' + other.join(', ')));
    const hb = [D.hab[i].includes('f') && this.L(UI.sFresh), D.hab[i].includes('t') && this.L(UI.sLand)].filter(Boolean); if (hb.length) it.append(el('div', 'hb', hb.join(' · ')));
    const ac = el('div', 'ac');
    if (card) { const b = el('button', 'c', '📖 ' + this.L(UI.sCard)); b.dataset.c = card; ac.append(b);
      const pl = (this._plById ||= Object.fromEntries(PLACES.map((p) => [p.id, p]))); for (const s of (this._where && this._where[card]) || []) { if (!pl[s]) continue; const t = this.L(UI.meetAt) + ': ' + this.L(pl[s].name); const b2 = el('button', 's', pl[s].icon); b2.dataset.i = card; b2.dataset.s = s; b2.title = t; b2.setAttribute('aria-label', t); ac.append(b2); } }
    const a = el('a', null, this.L(UI.sWorms) + ' ↗'); a.href = 'https://www.marinespecies.org/aphia.php?p=taxdetails&id=' + (D.id[i] >>> 0); a.target = '_blank'; a.rel = 'noopener noreferrer'; ac.append(a);
    it.append(ac); return it;
  }
  // go to a dive site and swim up to one kind of animal there
  // ---- Ocean lessons (js/lessons.js): the list, one lesson with its diagram and quiz, and "See it in 3D"
  openLessons(id = null) { if ($('#all').classList.contains('on')) this.closeAll(); if ($('#chart').classList.contains('on')) this.closeChart(); if ($('#gal').classList.contains('on')) this.closeGal();
    this._lesFrom = this._lesFrom || document.activeElement; this.drawLessons(id); $('#les').classList.add('on'); $('#les .x').focus(); }
  closeLessons() { $('#les').classList.remove('on'); const f = this._lesFrom; this._lesFrom = null; if (f && f.focus && document.body.contains(f) && f.offsetParent) f.focus(); }
  drawLessons(id = null) {
    const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); const L = (o) => this.L(o);
    const les = LESSONS.find((x) => x.id === id) || null; this._les = les ? les.id : null; this._quiz = les ? (this._quiz && this._quiz.id === les.id ? this._quiz : { id: les.id, got: {} }) : null;
    $('#lesT').textContent = '📖 ' + (les ? L(les.title) : L(LUI.title)); const body = $('#les .body');
    if (!les) { body.innerHTML = `<p class="sub">${esc(L(LUI.sub))}</p><div class="cards">` + LESSONS.map((x) => `<button class="lc" data-l="${x.id}"><span class="ic" aria-hidden="true">${x.icon}</span><span><b>${esc(L(x.title))}</b><small>${esc(L(x.book))}</small></span></button>`).join('') + '</div>'; return; }
    const got = this._quiz.got, score = Object.values(got).filter((v) => v.ok).length;
    body.innerHTML = `<button class="back" data-back="1">← ${esc(L(LUI.back))}</button><p class="bk">📘 ${esc(L(LUI.book))}: ${esc(L(les.book))}</p><p class="intro">${esc(L(les.intro))}</p>`
      + `<div class="dia">${les.draw(L)}</div><ul class="pts">${les.points.map((p) => `<li>${esc(L(p))}</li>`).join('')}</ul><button class="see" data-see="1">🤿 ${esc(L(LUI.see))}</button>`
      + `<div class="qz"><h3>✏️ ${esc(L(LUI.quiz))}</h3>` + les.quiz.map((qq, i) => { const g = got[i];
        return `<div class="qq"><p>${i + 1}. ${esc(L(qq.q))}</p><div class="opts">` + qq.a.map((a, j) => `<button class="opt${g ? (j === qq.ok ? ' ok' : j === g.pick ? ' no' : '') : ''}" data-q="${i}" data-a="${j}"${g ? ' disabled' : ''}>${esc(L(a))}</button>`).join('') + '</div>'
          + (g ? `<p class="why" tabindex="-1" data-why="${i}"><b>${esc(L(g.ok ? LUI.right : LUI.wrong))}</b> ${esc(L(qq.why))}</p>` : '') + '</div>'; }).join('')
      + (Object.keys(got).length ? `<p class="sc" role="status">${esc(L(LUI.score))}: ${score} / ${les.quiz.length}</p>` : '') + '</div>';
  }
  lessonClick(e) {
    if (e.target.closest('.x')) return this.closeLessons();
    const c = e.target.closest('[data-l]'); if (c) { this._quiz = null; this.drawLessons(c.dataset.l); $('#les').scrollTop = 0; return; }
    if (e.target.closest('[data-back]')) { this.drawLessons(null); $('#les').scrollTop = 0; return; }
    const les = LESSONS.find((x) => x.id === this._les); if (!les) return;
    if (e.target.closest('[data-see]')) { this.lessonSee(les.see); return; }
    const o = e.target.closest('[data-q]'); if (o && !o.disabled) { const i = +o.dataset.q, j = +o.dataset.a; this._quiz.got[i] = { pick: j, ok: j === les.quiz[i].ok }; const top = $('#les').scrollTop; this.drawLessons(les.id); $('#les').scrollTop = top; const w = $('#les').querySelector(`[data-why="${i}"]`); if (w) w.focus({ preventScroll: true }); }
  }
  async lessonSee(see) {
    this.closeLessons();
    if (see.place === 'surface' && see.site) { if (this.placeId === 'surface') { if (this.place && this.place.oceanId !== see.site) this.setSite(see.site); } else this.site.surface = see.site; }
    if (this.placeId !== see.place) await this.goPlace(see.place); if (this.placeId !== see.place || !this.place) return;
    if (see.stop != null && this.place.deep) { let bi = 0; STOPS.forEach((s, i) => { if (Math.abs(s.d - see.stop) < Math.abs(STOPS[bi].d - see.stop)) bi = i; }); this.place.goStop(bi); this.drawDeep(true); }
  }
  async meet(id, site) {
    if (site === 'surface' && SEA_FOR[id]) { if (this.placeId === 'surface') { if (this.place && this.place.oceanId !== SEA_FOR[id]) this.setSite(SEA_FOR[id]); } else this.site.surface = SEA_FOR[id]; } // a sea bird: the ocean it flies over
    if (this.placeId !== site) await this.goPlace(site); if (this.placeId !== site || !this.place) return;
    const a = this.place.animals.find((x) => x.id === id);
    if (this.place.deep) { let o = a && (a.obj || a.hold || null), d = null; while (o && d == null) { d = o.userData.d ?? null; o = o.parent; }
      if (d != null) { let bi = 0; STOPS.forEach((s, i) => { if (Math.abs(s.d - d) < Math.abs(STOPS[bi].d - d)) bi = i; }); this.place.goStop(bi); this.drawDeep(true); } }
    else if (a && !this.phone.on && !this.xr.on) this.goTo(id);
    this.showCard(id);
  }
  // glide to a spot in front of an animal and look at it
  backToBoat() { const P0 = this.place; if (!P0 || !P0.air) return; this.closeCard(); const s = P0.start, aim = new THREE.Object3D(); aim.position.set(s.p.x - Math.sin(s.yaw) * 30, s.p.y - 2, s.p.z - Math.cos(s.yaw) * 30); aim.updateMatrixWorld();
    this.glide = { from: this.pos.clone(), to: s.p.clone(), look: { obj: aim, yc: 0, r: 1 }, t: 0, dur: Math.max(2.2, Math.min(7, s.p.distanceTo(this.pos) / 10)) }; }
  goTo(id) {
    const a = this.place && this.place.animals.find((x) => x.id === id); if (!a) return; const c = this.centre(a, V());
    if (this.place.air) { // above the waves: stand back a few metres at eye height; an animal on the ice is met on its ice
      const P0 = this.place, dir = this.pos.clone().sub(c).setY(0); if (dir.lengthSq() < 1e-6) dir.set(0, 0, 1); dir.normalize(); let dist = Math.max(3, Math.min(16, a.r * 3.2)); const t = V();
      const ice = P0.onIce && P0.onIce(c.x, c.z); for (let n = 0; n < 12; n++) { t.copy(c).addScaledVector(dir, dist); if (!ice || P0.onIce(t.x, t.z) || dist <= 1.6) break; dist -= 0.6; }
      t.y = Math.max(c.y + 1.2, P0.floor(t.x, t.z) + 0.6); this.glide = { from: this.pos.clone(), to: t, look: a, t: 0, dur: Math.max(2.2, Math.min(7, t.distanceTo(this.pos) / 10)) }; return; }
    const dir = this.pos.clone().sub(c); dir.y = Math.max(0.15, Math.min(0.6, dir.y / Math.max(1e-3, dir.length()))) * dir.length(); dir.normalize(); const dist = Math.max(a.r < 0.2 ? 0.6 : a.r < 0.35 ? 0.9 : 1.4, a.r * 3.4); // small shells and slugs need a closer look
    const to = c.clone().addScaledVector(dir, dist); this.glide = { from: this.pos.clone(), to, look: a, t: 0, dur: Math.max(2.2, Math.min(7, to.distanceTo(this.pos) / 10)) }; // far trips (above the waves) take longer
  }

  // ------------------------------------------------------------------ the deep dive
  deepGo(dir) { const p = this.place; if (!p || !p.deep) return; if (p.mode === 'dive' && STOPS[Math.max(0, Math.min(STOPS.length - 1, p.stop + dir))].d > p.LIMIT) { this.toast(UI.diveLimit, 9000); return; } p.goStop(p.stop + dir); this.sound.click(); this.drawDeep(true); }
  // you are the diver: breathe (in, out with bubbles past the mask), and hear what each depth holds as you pass it
  diverTick(dt) {
    const p = this.place; this._br = (this._br || 0) + dt; const cyc = 5.2;
    if (this._br >= cyc) this._br -= cyc; const b = this._br, was = this._brWas || 0; this._brWas = b;
    if (was > b || (was < 0.05 && b >= 0.05 && !this._brIn)) { this._brIn = true; this.sound.breathIn(); }
    if (was < 2.3 && b >= 2.3) { this._brIn = false; this.sound.breathOut(); p.exhale(this.camera); setTimeout(() => { if (this.place === p && p.mode === 'dive') p.exhale(this.camera); }, 650); }
    let i = 0; for (let j = 0; j < STOPS.length; j++) if (STOPS[j].d <= p.depth + 0.5) i = j; // the deepest point passed so far
    if (!p.moving && i !== p.stop) { p.stop = i; this.drawDeep(true); } // the stop follows the depth only when the buttons are not taking you somewhere
    if (p._seen === undefined) p._seen = i;
    if (i !== p._seen) { if (i > p._seen) this.toast(this.L(STOPS[i].name) + ' — ' + this.L(STOPS[i].text), 11000); p._seen = i; } // a note for each depth passed going down
  }
  toggleLamp() { const p = this.place; if (!p || !p.deep) return; p.lampOn = !p.lampOn; this.drawDeep(true); }
  drawDeep(force) {
    const p = this.place; if (!p || !p.deep) { if (this.xr.on) this.xr.drawHud(null); return; } const now = performance.now(); if (!force && now - (this._dd || 0) < 120) return; this._dd = now;
    const d = p.depth; $('#dDepth').textContent = Math.round(d).toLocaleString('en-IN') + ' m';
    $('#dZone').textContent = this.L(ZONES[zoneAt(d)]);
    const light = 100 * Math.exp(-0.035 * d); $('#dLight').textContent = `☀ ${this.L(UI.light)}: ${light < 1e-3 ? this.L(UI.noSun) : (light < 1 ? light.toFixed(3) : light.toFixed(0)) + '%'}`;
    $('#dPress').textContent = `⬇ ${this.L(UI.pressure)}: ≈ ${Math.round(1 + d / 10).toLocaleString('en-IN')} ${this.L(UI.atm)}`;
    $('#dTemp').textContent = `🌡 ${this.L(UI.temp)}: ${tempAt(d).toFixed(1)} °C`;
    { const cut = [10, 40, 100, 150, 1000]; $('#dCol .lab').textContent = '🎨 ' + this.L(UI.colours) + ': '; $('#dCol').querySelectorAll('i').forEach((el, i) => el.classList.toggle('gone', d > cut[i])); const left = UI.colNames.filter((c, i) => d <= cut[i]).map((c) => this.L(c)); $('#dCol .sr').textContent = left.length ? left.join(', ') : this.L(UI.noSun); } // which colours of sunlight still reach this depth
    const st = STOPS[p.stop]; $('#dStop').textContent = this.L(st.name); $('#dText').textContent = this.L(st.text);
    $('#dLamp').classList.toggle('on', p.lampOn);
    { const dv = p.mode === 'dive', m = $('#dMode'); m.hidden = !p.setMode || (!dv && d > p.LIMIT + 0.5); icon(m, dv ? '🚢' : '🤿', this.L(dv ? UI.toSub : UI.swimOut));
      const t = Math.floor(p.diveTime || 0); $('#dTime').textContent = dv ? `⏱ ${this.L(UI.diveTime)}: ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}` : ''; }
    for (const b of document.querySelectorAll('#stops button')) { const on = +b.dataset.s === p.stop; if (on && !b.classList.contains('on')) { const box = $('#stops'); if (box && box.scrollHeight > box.clientHeight) box.scrollTop = Math.max(0, b.offsetTop - (box.clientHeight - b.offsetHeight) / 2); } b.classList.toggle('on', on); } // keep the current stop in view when the list scrolls
    $('#gauge i').style.top = Math.min(100, (Math.log10(1 + d) / Math.log10(11000)) * 100) + '%';
    if (this.xr.on) this.xr.drawHud(p);
  }

  // ------------------------------------------------------------------ moving about
  input() {
    const c = this.renderer.domElement; let down = null, moved = 0;
    c.addEventListener('pointerdown', (e) => { this.sound.unlock(); if (this.phone.on) return; if (this.look.on) { this.look.down(e); try { c.setPointerCapture(e.pointerId); } catch (er) { /* the pointer has already gone */ } return; } down = { x: e.clientX, y: e.clientY, id: e.pointerId }; moved = 0; try { c.setPointerCapture(e.pointerId); } catch (er) { /* the pointer has already gone */ } });
    c.addEventListener('pointermove', (e) => {
      if (this.phone.on) return; if (this.look.on) { this.look.movePtr(e); return; }
      if (down && down.id === e.pointerId) { const dx = e.clientX - down.x, dy = e.clientY - down.y; moved += Math.abs(dx) + Math.abs(dy); down.x = e.clientX; down.y = e.clientY;
        this.yaw -= dx * 0.0042; this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch - dy * 0.0042)); this.glide = null; }
      else if (!PHONE && e.pointerType === 'mouse') { const now = performance.now(); if (now - (this._hv || 0) > 80) { this._hv = now; const h = this.pickAt(e.clientX, e.clientY); c.style.cursor = h ? 'pointer' : 'grab'; } }
    });
    c.addEventListener('pointerup', (e) => { this.look.up(e); if (!down || down.id !== e.pointerId) return; if (this.look.on) { down = null; return; } if (moved < 8) { const h = this.pickAt(e.clientX, e.clientY); if (h) this.showCard(h.id, false, h.a); } down = null; });
    c.addEventListener('pointercancel', (e) => { this.look.up(e); if (down && down.id === e.pointerId) down = null; });
    c.addEventListener('wheel', (e) => { e.preventDefault(); if (this.look.on) { this.look.zoomBy(e.deltaY < 0 ? 1.1 : 1 / 1.1); return; } if (this.place && this.place.deep) return; const f = this.forward(); this.pos.addScaledVector(f, -Math.sign(e.deltaY) * 0.6); this.clamp(this.pos); }, { passive: false });
    // while "All sea life" or the depth chart is open, Tab and Shift+Tab stay inside it
    addEventListener('keydown', (e) => {
      if (e.key !== 'Tab') return; const box = ['#gal', '#all', '#chart'].map((s) => $(s)).find((b) => b && b.classList.contains('on')); if (!box) return;
      const f = [...box.querySelectorAll('input,button,a[href],[tabindex]:not([tabindex="-1"])')].filter((x) => !x.disabled && x.offsetParent !== null); if (!f.length) return;
      const i = f.indexOf(document.activeElement);
      if (e.shiftKey ? i <= 0 : (i < 0 || i === f.length - 1)) { e.preventDefault(); (e.shiftKey ? f[f.length - 1] : f[0]).focus(); }
    });
    addEventListener('keydown', (e) => { if (e.target.closest && e.target.closest('input,select,textarea')) return; this.sound.unlock();
      if (this.look.on && !['Escape', 'Tab', 'Enter', 'Space', 'NumpadEnter'].includes(e.code)) { if (this.look.key(e.code)) e.preventDefault(); return; } // while looking closer the keys turn the copy
      this.keys[e.code] = true; if (e.code === 'Escape') { if ($('#home').classList.contains('on')) this.closeHome(); else if (this.look.on) this.look.close(); else if ($('#gal').classList.contains('on')) this.closeGal(); else if ($('#all').classList.contains('on')) this.closeAll(); else if ($('#les').classList.contains('on')) this.closeLessons(); else if ($('#chart').classList.contains('on')) this.closeChart(); else if (document.body.classList.contains('side-on')) document.body.classList.remove('side-on'); else this.closeCard(); } });
    addEventListener('keyup', (e) => { this.keys[e.code] = false; });
    // the round pad on touch screens
    const pad = $('#joy'), knob = $('#joy i'); let pid = null, cx = 0, cy = 0;
    pad.addEventListener('pointerdown', (e) => { pid = e.pointerId; const r = pad.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; pad.setPointerCapture(pid); mv(e); this.sound.unlock(); });
    const mv = (e) => { if (e.pointerId !== pid) return; let dx = (e.clientX - cx) / 50, dy = (e.clientY - cy) / 50; const L = Math.hypot(dx, dy); if (L > 1) { dx /= L; dy /= L; } this.joy.x = dx; this.joy.y = -dy; knob.style.transform = `translate(${dx * 34}px,${dy * 34}px)`; };
    pad.addEventListener('pointermove', mv); const up = (e) => { if (e.pointerId !== pid) return; pid = null; this.joy.x = this.joy.y = 0; knob.style.transform = ''; }; pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);
    for (const [sel, v] of [['#jUp', 1], ['#jDn', -1]]) { const b = $(sel); b.addEventListener('pointerdown', (e) => { e.preventDefault(); this.joy.up = v; }); for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, () => { this.joy.up = 0; }); }
  }
  pickAt(x, y) { const nd = new THREE.Vector2((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1); this.camera.updateMatrixWorld(); this.ray.setFromCamera(nd, this.camera); return this.pickRay(this.ray.ray); }
  forward() { return V(-Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), -Math.cos(this.yaw) * Math.cos(this.pitch)); }
  clamp(p) {
    const P0 = this.place; if (!P0) return p; const b = P0.bounds; const r = Math.hypot(p.x, p.z); if (r > b.r) { p.x *= b.r / r; p.z *= b.r / r; }
    if (P0.keepIn) P0.keepIn(p); p.y = Math.min(b.top, Math.max(b.bottom, p.y)); const f = (P0.solid || P0.floor)(p.x, p.z) + 0.6; if (p.y < f) p.y = f; return p;
  }
  move(dt) {
    const diving = this.place && this.place.mode === 'dive';
    if (!this.place || (this.place.deep && !diving) || this.look.on || this._homeOn()) { this.vel.set(0, 0, 0); return; }
    const k = this.keys; const f = this.forward(), rgt = V(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    let fw = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0) + this.joy.y, st = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0) + this.joy.x, up = (k.KeyE || k.Space ? 1 : 0) - (k.KeyQ || k.ShiftLeft ? 1 : 0) + this.joy.up;
    const sp = 1.8 * (k.ShiftRight ? 2 : 1); const want = V().addScaledVector(f, fw * sp).addScaledVector(rgt, st * sp); want.y += up * sp * 0.8;
    if (fw || st || up) this.glide = null;
    this.vel.lerp(want, Math.min(1, dt * 2.5));
    if (diving) { this.pos.x += this.vel.x * dt; this.pos.z += this.vel.z * dt; this.diveBy(this.vel.y * dt, Math.abs(this.vel.y) > 0.05); this.clamp(this.pos); return; } // up and down are the depth
    this.pos.addScaledVector(this.vel, dt);
    if (this.glide) { const g = this.glide; g.t = Math.min(1, g.t + dt / (g.dur || 2.2)); const e = g.t * g.t * (3 - 2 * g.t); this.pos.lerpVectors(g.from, g.to, e); const c = this.centre(g.look, V()).sub(this.pos);
      const ty = Math.atan2(-c.x, -c.z), tp = Math.atan2(c.y, Math.hypot(c.x, c.z)); let dy = ty - this.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); this.yaw += dy * Math.min(1, dt * 3); this.pitch += (tp - this.pitch) * Math.min(1, dt * 3); if (g.t >= 1) g.hold = (g.hold || 0) + dt; if (g.t >= 1 && (Math.abs(dy) < 0.01 || g.hold > 1.5)) this.glide = null; /* an animal on the move: stop turning after a moment */ }
    this.clamp(this.pos);
  }
  // headset: left stick swims where you look; right stick turns / rises
  // swimming in VR glides: it speeds up and slows down smoothly (as a diver does), and holding the stick fully over goes faster
  vrMove(x, y, dt) {
    dt = Math.min(dt, 0.05); const diving = this.place && this.place.mode === 'dive', v = this._vel ||= V();
    if (!this.place || (this.place.deep && !diving) || this.xr.mode === 'ar') { v.set(0, 0, 0); this._push = 0; return; }
    const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } // a diagonal is no faster than straight on
    const on = Math.abs(x) >= 0.15 || Math.abs(y) >= 0.15, want = V();
    this._push = on && m > 0.9 ? (this._push || 0) + dt : 0; const boost = 1 + Math.min(0.8, Math.max(0, this._push - 0.8) * 0.6); // held fully over: up to 1.8 times (about 4 m/s)
    if (on) { const q = new THREE.Quaternion(); this.camera.getWorldQuaternion(q); const f = V(0, 0, -1).applyQuaternion(q), r = V(1, 0, 0).applyQuaternion(q); r.y = 0; r.normalize(); want.addScaledVector(f, y).addScaledVector(r, x).multiplyScalar(2.2 * boost); }
    v.lerp(want, 1 - Math.exp(-dt * (on ? 5 : 14))); if (!on && v.lengthSq() < 0.01) { v.set(0, 0, 0); return; } // letting go stops you within a few tenths of a second
    const d = v.clone().multiplyScalar(dt);
    if (diving) { this.diveBy(d.y, on); d.y = 0; } this.shiftPlayer(d);
  }
  vrRise(v, dt) { if (!this.place || this.xr.mode === 'ar') return; if (this.place.mode === 'dive') { this.diveBy(v * dt, Math.abs(v) > 0.15); return; } if (this.place.deep) return; this.shiftPlayer(V(0, v * 1.6 * dt, 0)); }
  // the diver going up (dy > 0) or down: deeper is faster, as you would sink once past the first metres; never deeper
  // than any person has dived in a suit (P0.LIMIT): there the submarine takes over
  diveBy(dy, active) {
    const p = this.place; if (!p || p.mode !== 'dive' || !active) return; const k = 1 + p.depth / 70;
    let d = p.depth - dy * k; if (d > p.LIMIT) { d = p.LIMIT; if (!this._limitT || performance.now() - this._limitT > 8000) { this._limitT = performance.now(); this.toast(UI.diveLimit, 9000); } }
    p.depth = p.target = Math.max(0.6, d);
  }
  setDiveMode(m) { // the diver and the submarine: the same dive, two ways of going down
    const p = this.place; if (!p || !p.setMode) return; if (!p.setMode(m)) { this.toast(UI.diveLimit, 9000); return; }
    document.body.classList.toggle('dive', m === 'dive'); this.pos.set(0, 0, 0); this.vel.set(0, 0, 0); this.pitch = m === 'dive' ? -0.05 : -0.18;
    if (m === 'dive') { this._br = this._brWas = 0; this._brIn = false; p._seen = undefined; } // breathing starts with a breath in
    if (this.xr.on) this.xrPlace(); this.sound.click(); this.drawDeep(true); if (m === 'dive') this.toast(UI.diveHint, 7000);
  }
  shiftPlayer(d) { const eye = V(); this.camera.getWorldPosition(eye); const want = eye.clone().add(d); this.clamp(want); this.player.position.add(want.sub(eye)); }
  snapTurn(a) { const eye = V(); this.camera.getWorldPosition(eye); this.player.position.sub(eye).applyAxisAngle(V(0, 1, 0), a).add(eye); this.player.rotation.y += a; if (this._vel) this._vel.applyAxisAngle(V(0, 1, 0), a); this.sound.click(); } // a glide keeps its way relative to you

  // ------------------------------------------------------------------ VR / AR, VR box, Camera AR
  // the session (and the phone's fullscreen) starts straight from the "OK, start" press, while the browser still counts it
  // as the user's own action; the room for AR is built after that
  // the Quest app (?app=vr) opens in the Quest's VR window, where a page dialog cannot be seen: start VR at once (that window
  // allows it without a tap) and show the safety note inside VR; the school-code screen, if needed, also shows inside VR.
  // If VR cannot start, the flat screen with Home and the 🥽 button is left.
  async autoXR() {
    const ok = navigator.xr && await navigator.xr.isSessionSupported('immersive-vr').catch(() => false); if (!ok || this.xr.on) { if (!this.xr.on) this.openHome(); return; }
    const gate = () => !!(window.DuetGate && DuetGate.active), nap = () => new Promise((r) => setTimeout(r, 500));
    this.closeHome(); this.sound.unlock();
    if (!(await this.xr.start('vr'))) { while (gate()) await nap(); this.openHome(); return; } // Home after the code screen
    const s = this.renderer.xr.getSession(), hid = gate() ? this.xr.hidePanels() : [];
    while (gate() && this.renderer.xr.getSession() === s) await nap(); // the code screen first, if it is up
    if (s && this.renderer.xr.getSession() === s) this.xr.showSafety(hid, () => this.xr.toggleMenu(true)); } // after OK: the menu, so the places and sites are in front of you
  async startXR(mode) {
    if (!(await xrSafety(this.lang, mode === 'ar' ? 'ar' : 'vr'))) return; this.closeHome();
    this.sound.unlock(); if (mode === 'ar') this.preAR = this.placeId;
    const ok = await this.xr.start(mode); if (ok && mode === 'ar') await this.goPlace('ar');
  }
  onXRStart(mode) {
    this.look.close();
    document.body.classList.add('xr');
    if (mode === 'ar') { this.dome.visible = false; this.rays.visible = false; this.renderer.setClearColor(0, 0); this.scene.background = null; }
    this.xrPlace();
  }
  xrPlace() {
    // put the player's feet so the eyes are where the screen camera was (the headset adds your real height)
    this.player.rotation.set(0, this.yaw, 0);
    if (this.xr.mode === 'ar') { this.player.position.set(0, 0, 0); this.player.rotation.set(0, 0, 0); }
    else if (this.place && this.place.deep) this.player.position.set(0, this.place.mode === 'dive' ? -1.6 : -1.2, 0.2);
    else this.player.position.copy(this.pos).add(V(0, -1.6, 0));
    this.camera.position.set(0, 0, 0); this.camera.rotation.set(0, 0, 0);
    this.drawDeep(true); this.xr.drawWrist(); if (this.xr.on) this.xr.placePanels();
  }
  onXREnd() {
    this.look.close(); if (this._vel) this._vel.set(0, 0, 0); this._push = 0;
    document.body.classList.remove('xr'); this.renderer.setClearColor(0, 1); this.player.position.set(0, 0, 0); this.player.rotation.set(0, 0, 0);
    if (this.placeId === 'ar') this.goPlace(this.preAR || 'reef'); else { this.dome.visible = !(this.place && (this.place.photo || this.place.air)); this.rays.visible = !(this.place && (this.place.deep || this.place.noRays)); }
    this.resize();
  }
  async startPhone(mode) {
    if (mode === 'box' && this.place && this.place.deep) return; this.closeHome();
    if (!(await xrSafety(this.lang, mode))) return;
    this.look.close(); this.sound.unlock(); if (mode === 'cam') this.preAR = this.placeId;
    const ok = await this.phone.start(mode); if (ok && mode === 'cam') { await this.goPlace('ar'); this.pos.set(0, 1.4, 0.2); if (this.phone.on) this.phone.recentre(); }
  }
  onPhoneEnd(mode) { if (mode === 'cam') { this.renderer.setClearColor(0, 1); this.dome.visible = true; this.goPlace(this.preAR || 'reef'); } this.resize(); }
  toggleSound() { this.sound.toggle(); this.drawUI(); }

  // ------------------------------------------------------------------ every frame
  frame() {
    const dt = Math.min(0.05, this.clock.getDelta()); U.uTime.value += dt;
    if (!this.xr.on && !this.phone.on) { this.move(dt); this.camera.position.copy(this.pos); this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ'); }
    if (this.phone.on) this.phone.update(dt);
    this.xr.update(dt); this.look.update(dt);
    const cam = V(); this.camera.getWorldPosition(cam); const q = new THREE.Quaternion(); this.camera.getWorldQuaternion(q); U.uCamFwd.value.set(0, 0, -1).applyQuaternion(q);
    if (this.place) { this.place.update(dt, cam); if (this.place.deep) this.drawDeep(false); if (this.place.mode === 'dive') this.diverTick(dt); }
    if (this.rays.visible) this.rays.update(cam, dt);
    this.sound.update(dt, this.place);
    const calm = !TEST && performance.now() - this.lastUI > 4500 && !this.cardId && !document.body.classList.contains('side-on') && !(this.place && this.place.deep);
    if (calm !== document.body.classList.contains('calm')) document.body.classList.toggle('calm', calm);
    if (this.phone.on) this.phone.render(); else this.renderer.render(this.scene, this.camera);
  }
}
// a button's picture (hidden from screen readers) and its words
const icon = (el, pic, text) => { const s = document.createElement('span'); s.setAttribute('aria-hidden', 'true'); s.textContent = pic + ' '; el.replaceChildren(s, document.createTextNode(text)); };
const visibleUp = (o) => { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true; };
function disposeTree(g) {
  // geometries, materials and the textures made for this site go; shared ones (marked keep) and the scans' own stay
  g.traverse((o) => { o.userData.dead = true; if (o.isSkinnedMesh && o.skeleton) o.skeleton.dispose(); /* its bone texture */ if (o.isMesh || o.isPoints || o.isLine || o.isSprite) { if (o.geometry && !o.isSprite && !o.geometry.userData.keep) o.geometry.dispose(); const ms = [].concat(o.material || []).filter((x) => x && !x.userData.keep);
    for (const m of ms) { if (!m) continue; for (const k of ['map', 'emissiveMap', 'alphaMap', 'normalMap']) { const t = m[k]; if (t && (t.isCanvasTexture || t.isDataTexture || t.userData.own) && !t.userData.keep) t.dispose(); } m.dispose(); } } if (o.isInstancedMesh) o.dispose(); });
}

// saved on the device for use without internet (sw.js lists every file; duetoffline.js shows the progress)
if ('serviceWorker' in navigator && !TEST && !window.DuetNative && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('./sw.js').catch(() => {});

// start once the page and the school-code check are ready
function boot() { window.app = new App(); }
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
