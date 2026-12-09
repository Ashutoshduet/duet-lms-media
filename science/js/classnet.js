// DUET classroom link: the student's side of a live class, for all six DUET apps (Science Lab, Maths Lab, Human Body,
// Space Lab, Drone Simulator, Robotics Lab 360). No three.js and no other import, so every app can use it.
// science/js/classnet.js is the master copy; the pre-commit hook copies it to body/js, space/js, drone/js, robotics/js.
//
// A teacher opens the class page (duet-lms-media/class/) and gets a 4-digit class code. Each student types the code and a
// roll number (no name: names stay in the teacher's browser, where the teacher types them). Two ways to reach the
// teacher's page:
//  1. Direct (WebRTC through PeerJS): the free public PeerJS server only introduces the two; the data then goes over the
//     school's own Wi-Fi. Everything works this way: status, raised hand, the small live picture, results, the tutor.
//  2. The relay (only when 1 fails, e.g. a school network that keeps devices apart): a small service of ours on
//     duetpower.in passes short messages both ways. It carries the class code, roll numbers, the app, activity ids,
//     numbers (step, battery, scores) and the teacher's commands, nothing else: no names, no typed text, no pictures.
//     It forgets a class within hours. relayUp() / relayDown() below cut every message down to that before it is sent.
// In the Android apps (the DUET app shell gives the page window.DuetNative) only way 2 is used: the public PeerJS server
// and the public STUN servers are never contacted there (Google Play review, Dec 2026). There the teacher sees no live
// picture and sends only the ready messages, as for any student on the relay.
// The status goes out on a timer, results are kept on the device and sent again until the teacher's page confirms them,
// and the app joins again by itself when it is reopened within 3 hours.
// Build 23 (CLASS_VER 3), direct link only (the relay and an older teacher's page simply never see these): an "info"
// message for the teacher's Devices tab (a random id made on this device – never a name –, the kind of device, the app's
// saved version, the browser's own network estimate), how long nobody has touched the app and whether it is in the
// background (for "On track"), an answer to the teacher's ping (the delay of the link), and a bigger, faster picture
// while the teacher shows this student on the classroom board ("big" 2: still under 16 000 characters a picture).

export const CLASS_VER = 3;
const PREFIX = 'duetstem-class-v1-';
export const classPeerId = (code) => PREFIX + String(code).replace(/\D/g, '');
export const ICE = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }] };
export const RELAY_URL = 'https://duetpower.in/classrelay/relay.php';
// the Android apps: the relay only (see the top of this file)
export const RELAY_ONLY = () => typeof window !== 'undefined' && !!window.DuetNative;
export const APPS = ['science', 'maths', 'body', 'space', 'drone', 'robotics'];
export const APP_NAMES = {
  science: { en: 'Science Lab 360', hi: 'साइंस लैब 360', hg: 'Science Lab 360' }, maths: { en: 'Maths Lab 360', hi: 'मैथ्स लैब 360', hg: 'Maths Lab 360' },
  body: { en: 'Human Body 360', hi: 'ह्यूमन बॉडी 360', hg: 'Human Body 360' }, space: { en: 'Space Lab', hi: 'स्पेस लैब', hg: 'Space Lab' },
  drone: { en: 'Drone Simulator', hi: 'ड्रोन सिम्युलेटर', hg: 'Drone Simulator' }, robotics: { en: 'Robotics Lab 360', hi: 'रोबोटिक्स लैब 360', hg: 'Robotics Lab 360' },
};
// the teacher's ready messages: sent as a number, shown in each student's own language (the only messages the relay carries)
export const PRESETS = [
  { en: 'Well done, everyone!', hi: 'शाबाश, सबने अच्छा किया!', hg: 'Shabash, sabne achha kiya!' },
  { en: 'Take off your headset now.', hi: 'अब हेडसेट उतार दीजिए।', hg: 'Ab headset utaar dijiye.' },
  { en: '5 minutes left.', hi: '5 मिनट बचे हैं।', hg: '5 minute bache hain.' },
  { en: 'Look at the board.', hi: 'बोर्ड की ओर देखिए।', hg: 'Board ki taraf dekhiye.' },
  { en: 'Raise your hand if you need help.', hi: 'मदद चाहिए तो हाथ उठाइए।', hg: 'Help chahiye to haath uthaiye.' },
  { en: 'Finish this step, then wait.', hi: 'यह क़दम पूरा कीजिए, फिर रुकिए।', hg: 'Ye step poora kijiye, phir rukiye.' },
  { en: 'Work with your partner.', hi: 'अपने साथी के साथ काम कीजिए।', hg: 'Apne partner ke saath kaam kijiye.' },
  { en: 'Stand still and look around you.', hi: 'एक जगह खड़े होकर चारों ओर देखिए।', hg: 'Ek jagah khade hokar chaaron taraf dekhiye.' },
  { en: 'Try it once more.', hi: 'एक बार फिर कोशिश कीजिए।', hg: 'Ek baar phir try kijiye.' },
  { en: 'Time to stop. Save your work.', hi: 'अब रुकिए। अपना काम सहेज लीजिए।', hg: 'Ab rukiye. Apna kaam save kar lijiye.' },
];

const LS = 'duet.class.';
export const cstore = {
  get(k, d) { try { const v = localStorage.getItem(LS + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(LS + k, JSON.stringify(v)); } catch (e) {} },
};
export const rid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const sidOf = () => { let s = ''; try { const a = new Uint8Array(12); crypto.getRandomValues(a); s = [...a].map((x) => x.toString(36).padStart(2, '0')).join(''); } catch (e) { s = rid() + rid(); } return s.slice(0, 24); };
const LOCAL = typeof location !== 'undefined' && /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
// a random id for this install of the app (made here, kept here; never a name, never sent through the relay): the
// teacher's Devices tab tells two headsets apart with it
export function deviceId() {
  let d = cstore.get('dev', ''); if (typeof d === 'string' && /^[a-z0-9]{10}$/.test(d)) return d;
  d = sidOf().replace(/[^a-z0-9]/g, '').slice(0, 10).padEnd(10, '0'); cstore.set('dev', d); return d;
}
// the kind of device, from the browser's name (no model number beyond the headset family, nothing that names anyone)
export function deviceKind() {
  if (typeof navigator === 'undefined') return ''; const ua = navigator.userAgent || '';
  if (RELAY_ONLY()) return /Quest|Oculus/i.test(ua) ? 'questapp' : 'androidapp';
  if (/Quest 3S/i.test(ua)) return 'quest3s'; if (/Quest 3/i.test(ua)) return 'quest3'; if (/Quest Pro/i.test(ua)) return 'questpro'; if (/Quest 2/i.test(ua)) return 'quest2';
  if (/OculusBrowser|Quest/i.test(ua)) return 'quest'; if (/Pico/i.test(ua)) return 'pico'; if (/iPhone|iPad/i.test(ua)) return 'ios';
  if (/Android/i.test(ua)) return /Mobile/i.test(ua) ? 'phone' : 'tablet'; if (/CrOS/.test(ua)) return 'chromebook'; if (/Windows|Macintosh|Linux/i.test(ua)) return 'computer'; return '';
}
// the browser's own estimate of the network (Chrome-based browsers, Meta Quest Browser too; not Safari or Firefox). No
// browser lets a web page read the Wi-Fi signal itself: the teacher's page also measures the delay of the link (ping).
export function netInfo() {
  const c = typeof navigator !== 'undefined' && navigator.connection; if (!c) return null;
  const o = { t: typeof c.type === 'string' && /^[a-z]{1,12}$/.test(c.type) ? c.type : undefined, e: typeof c.effectiveType === 'string' && /^[a-z0-9-]{1,8}$/.test(c.effectiveType) ? c.effectiveType : undefined,
    d: Number.isFinite(c.downlink) ? Math.round(c.downlink * 10) / 10 : undefined, r: Number.isFinite(c.rtt) ? Math.round(c.rtt) : undefined };
  for (const k of Object.keys(o)) if (o[k] === undefined) delete o[k]; return Object.keys(o).length ? o : null;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// a roll number: 1–8 letters, digits or "-", with a digit and at most 2 letters ("12", "8B-12"): never a name
export function cleanRoll(s) {
  s = String(s == null ? '' : s).trim().replace(/\s+/g, '').slice(0, 8);
  return /^[0-9A-Za-z-]{1,8}$/.test(s) && /\d/.test(s) && (s.match(/[A-Za-z]/g) || []).length <= 2 ? s : '';
}
export const cleanCode = (s) => String(s == null ? '' : s).replace(/\D/g, '').slice(0, 6);

// PeerJS (MIT) is loaded only when a class is joined
let peerLib = null;
export function loadPeer(src) {
  if (typeof window !== 'undefined' && window.peerjs) return Promise.resolve(window.peerjs);
  if (!peerLib) peerLib = new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = src || new URL('../lib/peerjs.min.js', import.meta.url).href;
    s.onload = () => (window.peerjs ? ok(window.peerjs) : no(new Error('peerjs'))); s.onerror = () => { peerLib = null; no(new Error('peerjs')); };
    document.head.appendChild(s);
  });
  return peerLib;
}

// ---------------------------------------------------------------- what may go through the relay (the same rules as relay.php)
const RX = { act: /^[A-Za-z0-9_:.\-]{1,80}$/, tok: /^[a-z]{1,12}$/, lang: /^[a-z]{2}$/, mode: /^[A-Za-z0-9 .:+\-/]{0,24}$/, rid: /^[a-z0-9]{6,24}$/ };
const int = (x, lo, hi) => { const n = Math.round(+x); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : undefined; };
const tok = (x, re) => (typeof x === 'string' && re.test(x) ? x : undefined);
const app = (x) => (APPS.includes(x) ? x : undefined);
const clean = (o) => { for (const k of Object.keys(o)) if (o[k] === undefined) delete o[k]; return o; };
export function relayUp(m) { // student → teacher
  if (!m || typeof m !== 'object') return null;
  if (m.t === 'hello') return clean({ t: 'hello', app: app(m.app), v: int(m.v, 0, 99), sub: tok(m.sub, RX.tok) });
  if (m.t === 'bye') return { t: 'bye' };
  if (m.t === 'st') {
    const s = m.s || {}, q = s.quiz;
    return { t: 'st', s: clean({ act: tok(s.act, RX.act), step: int(s.step, 0, 999), of: int(s.of, 0, 999), state: tok(s.state, RX.tok), mode: tok(s.mode, RX.mode), vr: !!s.vr, lang: tok(s.lang, RX.lang),
      help: !!s.help, frozen: !!s.frozen, batt: s.batt ? { l: int(s.batt.l, 0, 100), c: !!s.batt.c } : undefined,
      quiz: q ? { i: int(q.i, 0, 99), n: int(q.n, 0, 99), score: int(q.score, 0, 99), done: !!q.done } : undefined }) };
  }
  if (m.t === 'res') {
    const r = m.r || {}; if (!tok(r.rid, RX.rid)) return null;
    return { t: 'res', r: clean({ rid: r.rid, kind: r.kind === 'quiz' ? 'quiz' : 'activity', id: tok(r.id, RX.act), app: app(r.app), score: int(r.score, 0, 9999), total: int(r.total, 0, 9999), steps: int(r.steps, 0, 999),
      done: int(r.done, 0, 999), ok: !!r.ok, secs: int(r.secs, 0, 86400), stars: int(r.stars, 0, 3), lang: tok(r.lang, RX.lang), at: int(r.at, 0, 9e12) }) };
  }
  return null; // pictures, the tutor's questions and anything else: direct link only
}
export function relayDown(m) { // teacher → student
  if (!m || typeof m !== 'object') return null;
  if (m.t === 'ack') return tok(m.rid, RX.rid) ? { t: 'ack', rid: m.rid } : null;
  if (m.t === 'welcome') return clean({ t: 'welcome', watch: 0, frozen: m.frozen ? clean({ p: int(m.frozen.p, 0, PRESETS.length - 1) }) : undefined });
  if (m.t !== 'cmd') return null;
  const d = m.do;
  if (['unfreeze', 'end', 'help_off'].includes(d)) return { t: 'cmd', do: d };
  if (d === 'freeze' || d === 'msg') { const p = int(m.p, 0, PRESETS.length - 1); if (d === 'msg' && p === undefined) return null; return clean({ t: 'cmd', do: d, p }); }
  if (d === 'open' || d === 'goapp' || d === 'quiz') { const x = clean({ t: 'cmd', do: d, id: tok(m.id, RX.act), app: app(m.app) }); return d === 'quiz' || x.id ? x : null; }
  if (d === 'lang') return tok(m.l, RX.lang) ? { t: 'cmd', do: 'lang', l: m.l } : null;
  return null;
}

// ---------------------------------------------------------------- the relay (HTTP, a few short requests a second for the whole class)
export const relay = {
  url() { return (LOCAL && cstore.get('relayUrl', '')) || RELAY_URL; },
  _ok: null, _at: 0,
  // (keepalive: the request still goes when the page is being closed, as for "End class")
  async post(body, ms = 12000, keepalive = false) {
    try {
      const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null; const tm = ctl ? setTimeout(() => ctl.abort(), ms) : 0;
      // text/plain: a "simple" request, so the browser does not ask first (one request, not two)
      const r = await fetch(this.url(), { method: 'POST', headers: { 'content-type': 'text/plain' }, body: JSON.stringify(body), cache: 'no-store', credentials: 'omit', keepalive: !!keepalive, signal: ctl ? ctl.signal : undefined });
      clearTimeout(tm); const j = await r.json().catch(() => null); return j && typeof j === 'object' ? j : null; // (errors come as JSON too: { err })
    } catch (e) { return null; }
  },
  // is the relay there? (asked once, again after 10 minutes if it was not; before it is uploaded the answer is no)
  async available() {
    if (this._ok !== null && Date.now() - this._at < (this._ok ? 3600e3 : 600e3)) return this._ok;
    let ok = false; try { const r = await fetch(this.url() + '?ping=1', { cache: 'no-store', credentials: 'omit' }); const j = r.ok ? await r.json() : null; ok = !!(j && j.ok && j.relay === 1); } catch (e) {}
    this._ok = ok; this._at = Date.now(); return ok;
  },
};

// ---------------------------------------------------------------- the student's side
// o: { app, sub?, status(): {...}, command(msg), snap(w,h): dataURL|null, changed(), relay: true|false|() => bool }
// (relay as a function is asked again before every relay request: Robotics answers false in a headset and in VR)
export class ClassLink {
  constructor(o) {
    this.o = o; this.state = 'off'; this.err = ''; this.help = false; this.watch = 0; this.className = ''; this.frozen = null; this.msg = null; this.via = '';
    this.code = cstore.get('code', ''); this.roll = cleanRoll(cstore.get('roll', ''));
    this.results = cstore.get('results', []); // every result of this device, newest last; .sent once the teacher confirmed it
    // (an older version kept the name typed at joining: it is not sent any more, and is removed from this device now)
    let had = false; for (const r of this.results) if (r && 'name' in r) { delete r.name; had = true; } if (had) cstore.set('results', this.results);
    if (cstore.get('name', '')) cstore.set('name', '');
    this.batt = null; this.retry = 0; this.rq = []; this.sid = sidOf();
    // Build 23: when the student last touched the app (screen, keys, controller, head turned), the app's saved version
    this.lastIn = Date.now(); this.xrAway = 0; this.ver = ''; this.saved = null;
    if (typeof document !== 'undefined' && document.addEventListener) {
      const poke = () => this.activity(); for (const ev of ['pointerdown', 'keydown', 'touchstart', 'wheel']) document.addEventListener(ev, poke, { capture: true, passive: true });
      document.addEventListener('visibilitychange', () => { if (!document.hidden) this.activity(); this.tick(true); });
    }
    this.askVersion();
    if (typeof navigator !== 'undefined' && navigator.getBattery) navigator.getBattery().then((b) => { const f = () => { this.batt = { l: Math.round(b.level * 100), c: b.charging }; }; f(); b.addEventListener('levelchange', f); b.addEventListener('chargingchange', f); }).catch(() => {});
    // still in a class when the app opened again within 3 hours of the last time it was connected: join again by itself
    // (this does not renew the 3 hours; it stops after the class code is not found twice)
    const was = cstore.get('in', 0); if (this.code && this.roll && was && Date.now() - was < 3 * 3600e3) setTimeout(() => { if (this.state === 'off') this.join(this.code, this.roll, true); }, 600);
  }
  get on() { return this.state === 'on'; }
  // the student did something (the apps also call this for a controller press or a turn of the head in VR)
  activity() { const was = this.idleS(); this.lastIn = Date.now(); if (was) this.tick(true); }
  idleS() { return Math.min(3600, Math.floor((Date.now() - this.lastIn) / 30000) * 30); } // (in steps of 30 s: the status changes at most twice a minute)
  // the version of the app saved on this device: the offline worker says it (or, in the Android app, its own file list)
  askVersion() {
    if (typeof navigator === 'undefined') return;
    try {
      const SW = navigator.serviceWorker;
      if (SW && SW.addEventListener && !RELAY_ONLY()) {
        SW.addEventListener('message', (e) => { const d = e.data || {}; if (typeof d.v !== 'string' || !/^[a-z0-9]{2,16}-[a-f0-9]{6,16}$/.test(d.v)) return;
          const sv = d.ready ? 100 : d.total ? Math.floor(((d.bytesTotal ? d.bytes / d.bytesTotal : (d.have || d.done || 0) / d.total)) * 100) : null;
          if (d.v !== this.ver || sv !== this.saved) { this.ver = d.v; this.saved = sv; this.sendInfo(true); } });
        const ask = () => { try { if (SW.controller) SW.controller.postMessage('status'); } catch (e) {} };
        ask(); if (SW.ready) SW.ready.then(ask).catch(() => {});
      } else if (RELAY_ONLY() && typeof fetch !== 'undefined') fetch('offline.json', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((j) => { if (j && typeof j.v === 'string' && /^[a-z0-9]{2,16}-[a-f0-9]{6,16}$/.test(j.v)) { this.ver = j.v; this.saved = 100; } }).catch(() => {});
    } catch (e) {}
  }
  // called every frame by the app's class code with its renderer and the head's camera: a controller press or a turn of the
  // head counts as activity; the headset's own menu over the app, or the headset off the face, counts as "away"
  xrTick(renderer, head) {
    const xr = renderer && renderer.xr; const on = !!(xr && xr.isPresenting); this.xrOn = on;
    const ses = on && xr.getSession ? xr.getSession() : null;
    if (ses !== this._ses) {
      this._ses = ses; this.xrAway = 0; this._fw = null;
      if (ses && ses.addEventListener) { const poke = () => this.activity(); ses.addEventListener('selectstart', poke); ses.addEventListener('squeezestart', poke);
        ses.addEventListener('visibilitychange', () => { if (this._ses !== ses) return; this.xrAway = ses.visibilityState && ses.visibilityState !== 'visible' ? 2 : 0; if (!this.xrAway) this.activity(); this.tick(true); }); }
    }
    const e = on && head && head.matrixWorld && head.matrixWorld.elements; if (!e) return;
    const f = [e[8], e[9], e[10]], l = this._fw; // the head's own axis: a turn of more than about 20° is the student doing something
    if (!l) this._fw = f; else if (l[0] * f[0] + l[1] * f[1] + l[2] * f[2] < 0.94) { this._fw = f; this.activity(); }
  }
  // for the teacher's Devices tab (direct link only; an older teacher's page ignores it)
  // (sent when it changes – at most every 15 s, at once for a new version – and once a minute anyway)
  sendInfo(force) {
    if (this.state !== 'on' || this.via !== 'p2p') return;
    const m = { t: 'info', dev: deviceId(), kind: deviceKind(), ver: this.ver || undefined, saved: this.saved == null ? undefined : this.saved, net: netInfo() || undefined };
    const j = JSON.stringify(m), age = Date.now() - (this._infoT || 0); if (!force && age < (j === this._info ? 60000 : 15000)) return;
    this._info = j; this._infoT = Date.now(); this.send(m);
  }
  get inClass() { return this.state !== 'off'; }
  get relayAllowed() { const r = this.o.relay; try { return typeof r === 'function' ? !!r() : r !== false; } catch (e) { return false; } }
  changed() { this.o.changed && this.o.changed(); }
  join(code, roll, auto) {
    code = cleanCode(code); roll = cleanRoll(roll);
    if (code.length < 4 || !roll) { this.err = roll ? 'badcode' : 'badroll'; this.changed(); return false; }
    this.leave(true); this.code = code; this.roll = roll; cstore.set('code', code); cstore.set('roll', roll); if (!auto) cstore.set('in', Date.now()); cstore.set('name', '');
    this.auto = !!auto; this.nocodes = 0;
    this.state = 'connecting'; this.err = ''; this.retry = 0; this.gen = (this.gen || 0) + 1; this.changed();
    this.attempt(this.gen, LOCAL ? cstore.get('via', '') : ''); return true;
  }
  // one try: direct first; the relay when the direct link has not opened after 9 s (or cannot start at all)
  // (in the Android apps: the relay only; while the app may not use it – VR – the class waits and tries again later)
  attempt(gen, prefer) {
    if (gen !== this.gen) return;
    if (RELAY_ONLY()) { if (this.relayAllowed) this.tryRelay(gen, true); else { this.err = this.err || 'offline'; this.lost(gen); } return; }
    if (prefer === 'relay' && this.relayAllowed) { this.tryRelay(gen, true); return; }
    clearTimeout(this._fb); if (this.relayAllowed) this._fb = setTimeout(() => { if (gen === this.gen && this.state !== 'on') this.tryRelay(gen); }, 9000);
    if (this.peer && !this.peer.destroyed && !this.peer.disconnected) { this.connect(gen); return; }
    if (this.peer && !this.peer.destroyed && this.peer.disconnected) { try { this.peer.reconnect(); } catch (e) {} setTimeout(() => this.connect(gen), 1500); return; }
    loadPeer().then((P) => { if (gen === this.gen) this.open(P, gen); }).catch(() => { if (gen !== this.gen) return; this.err = 'offline'; if (this.relayAllowed) this.tryRelay(gen); this.lost(gen); });
  }
  open(P, gen) {
    const peer = this.peer = new P.Peer(undefined, { config: ICE, debug: 0 });
    peer.on('open', () => { if (gen !== this.gen || this.via === 'relay') return; this.connect(gen); });
    peer.on('error', (e) => { if (gen !== this.gen || this.via === 'relay') return;
      this.err = e.type === 'peer-unavailable' ? 'nocode' : e.type === 'network' || e.type === 'server-error' || e.type === 'socket-error' || e.type === 'socket-closed' ? 'offline' : e.type || 'error';
      if (this.state !== 'on') { if (this.err === 'offline' && this.relayAllowed) this.tryRelay(gen); this.lost(gen); } });
    peer.on('disconnected', () => { if (gen === this.gen && !peer.destroyed && this.via !== 'relay') setTimeout(() => { try { if (gen === this.gen && !peer.destroyed) peer.reconnect(); } catch (e) {} }, 1500); });
  }
  connect(gen) {
    if (gen !== this.gen || !this.peer || this.peer.destroyed || this.via === 'relay') return;
    if (this.conn) { try { this.conn.close(); } catch (e) {} }
    const c = this.conn = this.peer.connect(classPeerId(this.code), { reliable: true, serialization: 'json', metadata: { roll: this.roll, app: this.o.app, v: CLASS_VER } });
    const t = setTimeout(() => { if (gen === this.gen && c === this.conn && !c.open && this.via !== 'relay') { this.err = this.err || 'slow'; if (this.relayAllowed) this.tryRelay(gen); this.lost(gen); } }, 15000);
    c.on('open', () => { clearTimeout(t); if (gen !== this.gen || c !== this.conn || this.via === 'relay') { try { c.close(); } catch (e) {} return; }
      this.via = 'p2p'; this.up(gen); });
    c.on('data', (m) => { if (gen === this.gen && c === this.conn && this.via === 'p2p') this.onData(m); });
    c.on('close', () => { clearTimeout(t); if (gen !== this.gen || c !== this.conn || this.via !== 'p2p') return; this.via = ''; this.lost(gen); });
    c.on('error', () => {});
  }
  // connected (either way): say hello, send the status and every unconfirmed result
  up(gen) {
    clearTimeout(this._fb); this.state = 'on'; this.err = ''; this.retry = 0; this.auto = false; cstore.set('in', Date.now());
    this.send({ t: 'hello', roll: this.roll, app: this.o.app, sub: this.o.sub, v: CLASS_VER }); // (no device details: the roll number and the app only)
    this.sendInfo(true); // (Build 23, direct link only: the random device id, the kind of device, the saved version)
    this.lastSt = ''; this.tick(true); this.flush(); this.changed();
    clearInterval(this._iv); this._iv = setInterval(() => { if (gen === this.gen) this.tick(false); }, 1000); // the status goes out on a timer, so it keeps going while the page is hidden
  }
  lost(gen) {
    if (gen !== this.gen) return;
    // joined again by itself after the app was reopened, but the class is not there any more (twice): stop asking
    if (this.auto && this.err === 'nocode' && ++this.nocodes >= 2) { this.leave(true); this.auto = false; cstore.set('in', 0); this.err = 'nocode'; this.changed(); return; }
    if (this.state === 'on' || this.state === 'connecting') { this.state = 'lost'; } this.changed(); this.later(gen);
  }
  later(gen) { // try again, a little later each time (3 s … 20 s)
    clearTimeout(this._rt); const d = Math.min(20000, 3000 * (1 + this.retry++));
    this._rt = setTimeout(() => { if (gen !== this.gen || this.state === 'on') return; this.attempt(gen, this.via === 'relay' || (this.retry % 2 === 0 && this.relayAllowed && relay._ok) ? 'relay' : ''); }, d);
  }
  // ------------------------------------------------------------ the relay
  async tryRelay(gen, forced) {
    if (gen !== this.gen || this.via === 'p2p' || this._rtry || !this.relayAllowed) return; this._rtry = true;
    try {
      // (not there, or no class with this code there: the direct try goes on, and fails or retries by itself)
      if (!(await relay.available())) { if (forced && gen === this.gen && this.state !== 'on') { this.err = this.err || 'offline'; this.lost(gen); } return; }
      if (gen !== this.gen || this.via === 'p2p') return;
      if (!this.relayAllowed) { if (forced) this.attempt(gen, ''); return; } // (the relay was ruled out meanwhile, e.g. VR started: go on direct)
      const r = await relay.post({ a: 'join', code: this.code, roll: this.roll, app: this.o.app, sid: this.sid });
      if (gen !== this.gen || this.via === 'p2p') return;
      if (!this.relayAllowed) { if (forced) this.attempt(gen, ''); return; }
      if (!r || !r.ok) { this.err = r && r.err === 'nocode' ? 'nocode' : r && r.err === 'locked' ? 'locked' : this.err || 'offline'; if (forced) this.lost(gen); else this.changed(); return; }
      if (this.peer) { const p = this.peer; this.peer = this.conn = null; setTimeout(() => { try { p.destroy(); } catch (e) {} }, 300); }
      this.via = 'relay'; this.rseq = r.seq || 0; this.rq = []; this.up(gen); this.relayLoop(gen);
    } finally { this._rtry = false; }
  }
  async relayLoop(gen) {
    let fails = 0;
    // a request that did not get through: its results, hello and the newest status go again with the next one
    const again = (up) => { const newer = this.rq.some((q) => q.t === 'st'); this.rq.unshift(...up.filter((m) => m.t === 'res' || m.t === 'hello' || (m.t === 'st' && !newer))); if (this.rq.length > 60) this.rq = this.rq.slice(-60); };
    while (gen === this.gen && this.via === 'relay') {
      if (!this.relayAllowed) { this.dropRelay(); return; }
      const up = this.rq.splice(0, 20);
      // (the app goes with every request: back after a long Wi-Fi drop, the relay knows where the student is)
      const r = await relay.post({ a: 's', code: this.code, roll: this.roll, sid: this.sid, app: this.o.app, since: this.rseq || 0, up });
      if (gen !== this.gen || this.via !== 'relay') return;
      if (!this.relayAllowed) { this.dropRelay(); return; }
      if (!r) { again(up); if (++fails >= 3 && this.state === 'on') { this.state = 'lost'; this.err = 'offline'; this.changed(); } await sleep(Math.min(15000, 2500 * fails)); continue; }
      if (r.err) {
        if (r.err === 'replaced') { this.err = 'replaced'; this.leave(true); this.state = 'off'; cstore.set('in', 0); this.changed(); return; }
        if (r.err === 'nocode' || r.err === 'gone') { this.via = ''; this.err = 'nocode'; this.lost(gen); return; } // the class has closed (or expired): try both ways again
        // locked (a new roll number), full, or a request the relay cannot read: this way does not work now; try again later
        if (r.err === 'locked' || r.err === 'full' || r.err === 'bad') { this.via = ''; this.err = r.err === 'bad' ? 'offline' : r.err; this.rq = []; this.lost(gen); return; }
        again(up); await sleep(r.err === 'slow' ? 5000 : 3000); continue; // (busy for a moment: nothing is lost)
      }
      if (fails || this.state !== 'on') { fails = 0; this.state = 'on'; this.err = ''; this.changed(); }
      this.rseq = r.seq || this.rseq; for (const m of r.down || []) this.onData(m);
      await sleep(this.rq.length ? 400 : performance.now() < (this.fastUntil || 0) ? 1200 : 2500);
    }
  }
  // the relay may not be used any more (Robotics: a headset, or VR has started): leave it now and go on direct only
  dropRelay() {
    if (this.via !== 'relay') return; const gen = this.gen; this.via = ''; this.rq = [];
    if (this.state === 'on') this.state = 'lost'; this.changed(); this.attempt(gen, '');
  }
  leave(quiet) {
    this.gen = (this.gen || 0) + 1; clearTimeout(this._rt); clearTimeout(this._fb); clearInterval(this._iv);
    if (!quiet && this.state === 'on') { if (this.via === 'relay') relay.post({ a: 's', code: this.code, roll: this.roll, sid: this.sid, since: this.rseq || 0, up: [{ t: 'bye' }], bye: 1 }); else this.send({ t: 'bye' }); }
    const p = this.peer; this.peer = this.conn = null; if (p) setTimeout(() => { try { p.destroy(); } catch (e) {} }, 300);
    this.via = ''; this.rq = [];
    if (!quiet) { cstore.set('in', 0); const was = this.frozen; this.frozen = null; this.watch = 0; this.help = false; this.className = ''; this.err = '';
      if (was && this.o.command) this.o.command({ t: 'cmd', do: 'unfreeze' }); } // (out of the class, the app is never left paused)
    this.state = 'off'; if (!quiet) this.changed();
  }
  send(m) {
    if (this.via === 'relay') { const x = relayUp(m); if (!x) return false; if (x.t === 'st') this.rq = this.rq.filter((q) => q.t !== 'st'); this.rq.push(x); if (this.rq.length > 60) this.rq = this.rq.slice(-60); return true; }
    const c = this.conn; if (!c || !c.open) return false; try { c.send(m); return true; } catch (e) { return false; }
  }
  onData(m) {
    if (!m || typeof m !== 'object') return;
    if (m.t === 'ack') { const r = this.results.find((x) => x.rid === m.rid); if (r && !r.sent) { r.sent = 1; cstore.set('results', this.results); this.changed(); } return; }
    if (m.t === 'welcome') {
      this.className = String(m.name || '').slice(0, 60); if (m.watch != null) this.setWatch(m.watch, m.big);
      // joining a class that is in "Eyes on me": the app pauses at once (as for the command); back in a class that has gone on: it goes on
      if (m.frozen && typeof m.frozen === 'object') { this.frozen = { msg: this.textOf(m.frozen) }; this.o.command && this.o.command({ ...m.frozen, t: 'cmd', do: 'freeze' }); this.tick(true); }
      else if (this.frozen) { this.frozen = null; this.o.command && this.o.command({ t: 'cmd', do: 'unfreeze' }); this.tick(true); }
      this.changed(); return;
    }
    if (m.t === 'watch') { this.setWatch(m.every || 0, m.big); return; }
    if (m.t === 'ping') { if (this.via === 'p2p' && Number.isFinite(m.n)) this.send({ t: 'pong', n: m.n }); this.sendInfo(); return; } // (Build 23: the teacher's page times the link)
    if (m.t === 'cmd') {
      this.fastUntil = performance.now() + 20000; // the teacher is busy: on the relay, look for the next command sooner
      if (m.do === 'freeze') this.frozen = { msg: this.textOf(m) };
      else if (m.do === 'unfreeze') this.frozen = null;
      else if (m.do === 'end') { this.leave(); this.o.command && this.o.command({ do: 'ended' }); return; }
      else if (m.do === 'msg') { const text = this.textOf(m); if (!text) return; this.msg = { text, at: Date.now() }; }
      else if (m.do === 'help_off') this.help = false;
      this.o.command && this.o.command(m); this.tick(true); this.changed();
    }
  }
  // a teacher's line: typed (direct link only) or one of the ready messages, in this app's language
  textOf(m) {
    if (m && typeof m.text === 'string' && m.text.trim()) return m.text.trim().slice(0, 300);
    if (m && typeof m.msg === 'string' && m.msg.trim()) return m.msg.trim().slice(0, 300);
    const p = m && PRESETS[m.p]; if (!p) return ''; const L = (this.o.lang && this.o.lang()) || 'en'; return p[L] || p.en;
  }
  // big: true = the teacher's bigger picture (480×270); 2 = the classroom board (up to 640×360, faster; Build 23)
  setWatch(ms, big) { this.big = big === 2 ? 2 : !!big; this.watch = ms && this.via !== 'relay' ? Math.max(this.big === 2 ? 600 : 1200, ms) : 0; this.nextSnap = 0; }
  raiseHand(on = !this.help) { this.help = on; this.tick(true); this.changed(); }
  // called by the app every frame (cheap): the picture of what the student sees, while the teacher's page asks for it
  frame() {
    if (this.state !== 'on' || this.via !== 'p2p') return; const now = performance.now();
    if (this.watch && now > (this.nextSnap || 0)) {
      const big = this.big; this.nextSnap = now + this.watch; if (!this.o.snap) return;
      let img = this.o.snap(big === 2 ? 640 : big ? 480 : 192, big === 2 ? 360 : big ? 270 : 108); if (!img && big === 2) img = this.o.snap(480, 270);
      // a slow device makes its pictures less often, so the app itself stays smooth (in VR above all)
      const cost = performance.now() - now; this.snapMs = Math.round(cost); this.nextSnap = now + Math.max(this.watch, cost * (this.xrOn ? 20 : 12));
      if (img && img.length < 16000) this.send({ t: 'snap', img }); // (PeerJS drops a message of 16 300 bytes or more)
    }
  }
  tick(force) {
    if (this.state !== 'on') return;
    let s = {}; try { s = this.o.status() || {}; } catch (e) {}
    s.help = this.help; s.batt = this.batt; s.frozen = !!this.frozen;
    // Build 23: seconds without a touch (steps of 30 s), and in the background (1: the app is hidden; 2: the headset's own
    // menu is over it or the headset is off the face). The relay drops both (relayUp below): direct link only.
    const idle = this.idleS(); if (idle) s.idle = idle; const away = typeof document !== 'undefined' && document.hidden ? 1 : this.xrAway ? 2 : 0; if (away) s.away = away;
    const j = JSON.stringify(s); const now = Date.now(); this.sendInfo();
    if (!force && j === this.lastSt && now - (this.lastStT || 0) < 10000) return;
    this.lastSt = j; this.lastStT = now; this.send({ t: 'st', s });
  }
  // a finished quiz or activity: kept on this device and sent to the teacher (again and again until confirmed)
  report(r) {
    const x = { ...r, rid: rid(), at: Date.now(), roll: this.roll || '', app: this.o.app, code: this.inClass ? this.code : '' }; delete x.name;
    this.results.push(x); if (this.results.length > 300) this.results = this.results.slice(-300); cstore.set('results', this.results);
    if (x.code) this.send({ t: 'res', r: x }); this.changed(); return x;
  }
  flush() { for (const r of this.results) if (!r.sent && r.code === this.code) this.send({ t: 'res', r }); }
}
