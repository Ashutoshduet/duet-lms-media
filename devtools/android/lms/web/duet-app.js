/* DUET STEM LMS – the Android app's layer over the live LMS (Build 8).
   Loaded first in <head> by the DUET STEM LMS app only (the app adds this script to the LMS page it shows from its own
   copy of the front end); on the website, without the app's bridge (window.DuetNative), it does nothing at all.

   What it adds:
   - Offline: every LMS API call goes through here. Online, answers that are needed later (who is signed in, progress,
     lesson overrides, doubts, reports) are kept on the device for this person. Offline, they are answered from that
     copy; lesson progress, quiz scores, time on the LMS, video watch time, the class a student picks and a teacher's
     attendance register are saved on the device and sent when the internet is back – each with a request id, so the
     server does each one exactly once (api/lib/ops.php), and progress is merged with the server's, never overwritten.
   - "Download for offline" for a lesson or a whole course: the videos, photos, 3D models and 360° pictures of the
     lessons are saved by the app (the text, diagrams and quizzes of every lesson are inside the app already). Size first,
     progress, Wi-Fi only, storage used, delete.
   - A clear online/offline bar with "last synced" and Retry; a Downloads panel with settings (Wi-Fi only, text size).
   - Remote / D-pad friendly on classroom panels and TV boxes; Android back closes panels first.
   - Reports (Excel CSV) and handed-in files are saved to the device's Downloads; "Print / save as PDF" uses Android
     printing; other websites open in the browser and the other DUET apps open in their own app when installed.
   - Sign-out on a shared device: this person's saved answers, cached data, lesson code and "hand in" photos leave the
     device (unsent work is sent first; if that is impossible the person is asked before it is deleted).
   - Leaving the app for another website (a link in a lesson, a tap inside a video or 3D player) is never silent: a student
     first passes an adult check (a teacher or parent answers a sum); DUET's own sites and apps open directly.
   No analytics, no ads, nothing sent anywhere but the DUET STEM LMS itself. */
(function () {
  'use strict';
  if (window.DuetApp) return;
  const N = window.DuetNative;
  if (!N || typeof N.post !== 'function') return;          // the website: nothing to do
  // this run's key, given only to this page (never to a frame of another site): every request to the app carries it
  const KEY = String(window.__duetKey || ''); try { delete window.__duetKey; } catch (e) { window.__duetKey = undefined; }

  const VER = 'a3';
  const PRIVACY = 'https://duetpower.in/lms/privacy.html';    // the DUET STEM LMS privacy policy (also the Play Store link)
  const NET_MS = 15000;                                       // no request to the LMS waits longer (lie-fi, captive portals)
  const LMS = new URL('./', location.href).href;           // https://duetpower.in/lms/
  const ofetch = window.fetch.bind(window);

  /* ---------------- words (English, Hindi, Hinglish) ---------------- */
  const S = {
    en: {
      // the app's own few words (toasts, the hand-in chooser), sent to the app in the LMS language (Build 12)
      nBack: 'Press back again to close DUET STEM LMS', nChoose: 'Hand in a photo or a file', nNoBrowser: 'No browser on this device to open the link', nNoApp: 'No app on this device opens this file', nSaved: 'Saved', nNotSaved: 'The file was not saved',
      offBar: 'No internet – downloaded lessons work, your work is saved here', toSend: ' ({n} to send)',
      lastSync: 'Last synced {t}', never: 'not yet', retry: 'Retry', downloads: 'Downloads', offline: 'Offline',
      sending: 'Sending {n} saved changes…', allSent: 'All your offline work is sent ✓', signInAgain: 'Sign in again to send {n} saved changes',
      textReady: 'Text, diagrams and quizzes of every lesson already work offline. Downloading adds the videos, photos and 3D.',
      dlLesson: 'Download this lesson', dlCourse: 'Download all lessons', ready: 'Ready offline', readyN: '{a} of {b} lessons ready offline',
      noMedia: 'Ready offline (no videos or photos to download)', checking: 'Checking size…', size: '{s} · {n} files', sizeMore: ' + some of unknown size',
      waitWifi: 'Waiting for Wi-Fi', useData: 'Use mobile data this time', dling: 'Downloading… {p}%', queued: 'Waiting to download',
      failed: '{n} files did not download – try again', tryAgain: 'Try again', del: 'Delete', delAll: 'Delete all downloads', stop: 'Stop',
      storage: '{u} used by downloads · {f} free on this device', wifiOnly: 'Download only on Wi-Fi', textSize: 'Text size',
      needNet: 'This needs the internet. Connect and try again.', signInNet: 'You are offline. Signing in needs the internet.',
      signOutQ: '{n} changes you made offline are not sent yet. On a shared device they are deleted when you sign out.',
      stay: 'Stay signed in', signOutDel: 'Sign out and delete', stayed: 'Still signed in – connect to the internet to send your work.',
      vidNot: 'This video is not on this device. Connect to the internet, or download the lesson when you are online.',
      needsNet: 'This part needs the internet (video site, 3D site or simulation).', saved: 'Saved in Downloads: {name}', open: 'Open',
      saveFail: 'Could not save the file', noSpace: 'Not enough free space on this device', downloadsH: 'Downloads and offline',
      thisLesson: 'This lesson', thisCourse: 'This course', mine: 'On this device', none: 'Nothing downloaded yet.',
      syncNow: 'Sync now', online: 'Online', privacy: 'No ads and no tracking. Your work goes only to the DUET STEM LMS.',
      close: 'Close', lessons: '{n} lessons', delQ: 'Delete the downloaded videos and photos of “{t}”?', yes: 'Delete', no: 'Keep',
      offlineChip: 'Offline', badNet: 'The internet is very slow – showing what is saved on this device.', settings: 'Settings',
      noSpaceDl: 'Downloads stopped: not enough free space on this device. Delete some downloads or files, then try again.',
      tooBig: 'This file is too big to save from here (more than 10 MB).', noApp: 'No app on this device opens this file',
      privacyL: 'Privacy Policy', leaveH: 'This opens a website outside DUET STEM LMS', leaveQ: 'It goes to {h}. Ask your teacher or a parent.',
      adultQ: 'Grown-up check: {a} × {b} =', adultNo: 'Not right – ask a grown-up.', cancel: 'Cancel', goOn: 'Open',
    },
    hi: {
      nBack: 'DUET STEM LMS बंद करने के लिए फिर से back दबाएँ', nChoose: 'फ़ोटो या फ़ाइल जमा करें', nNoBrowser: 'लिंक खोलने के लिए इस डिवाइस में कोई ब्राउज़र नहीं है', nNoApp: 'यह फ़ाइल खोलने वाला कोई ऐप इस डिवाइस में नहीं है', nSaved: 'सेव हो गया', nNotSaved: 'फ़ाइल सेव नहीं हुई',
      offBar: 'इंटरनेट नहीं है – डाउनलोड किए लेसन चलेंगे, आपका काम यहीं सेव है', toSend: ' ({n} भेजना बाकी)',
      lastSync: 'आख़िरी sync {t}', never: 'अभी नहीं', retry: 'फिर कोशिश करें', downloads: 'डाउनलोड', offline: 'ऑफ़लाइन',
      sending: '{n} सेव बदलाव भेज रहे हैं…', allSent: 'आपका सारा ऑफ़लाइन काम भेज दिया ✓', signInAgain: '{n} सेव बदलाव भेजने के लिए फिर से sign in करें',
      textReady: 'हर लेसन का टेक्स्ट, डायग्राम और क्विज़ पहले से ऑफ़लाइन चलते हैं। डाउनलोड करने से वीडियो, फ़ोटो और 3D भी आ जाते हैं।',
      dlLesson: 'यह लेसन डाउनलोड करें', dlCourse: 'सारे लेसन डाउनलोड करें', ready: 'ऑफ़लाइन तैयार', readyN: '{b} में से {a} लेसन ऑफ़लाइन तैयार',
      noMedia: 'ऑफ़लाइन तैयार (डाउनलोड के लिए वीडियो या फ़ोटो नहीं हैं)', checking: 'साइज़ देख रहे हैं…', size: '{s} · {n} फ़ाइलें', sizeMore: ' + कुछ का साइज़ पता नहीं',
      waitWifi: 'वाई-फ़ाई का इंतज़ार', useData: 'इस बार मोबाइल डेटा से', dling: 'डाउनलोड हो रहा है… {p}%', queued: 'डाउनलोड की लाइन में',
      failed: '{n} फ़ाइलें डाउनलोड नहीं हुईं – फिर कोशिश करें', tryAgain: 'फिर कोशिश करें', del: 'हटाएँ', delAll: 'सारे डाउनलोड हटाएँ', stop: 'रोकें',
      storage: 'डाउनलोड ने {u} लिया · डिवाइस में {f} खाली', wifiOnly: 'सिर्फ़ वाई-फ़ाई पर डाउनलोड', textSize: 'अक्षरों का साइज़',
      needNet: 'इसके लिए इंटरनेट चाहिए। इंटरनेट जोड़कर फिर कोशिश करें।', signInNet: 'आप ऑफ़लाइन हैं। Sign in के लिए इंटरनेट चाहिए।',
      signOutQ: 'ऑफ़लाइन में किए {n} बदलाव अभी भेजे नहीं गए। Shared डिवाइस पर sign out करने से ये मिट जाते हैं।',
      stay: 'Signed in रहें', signOutDel: 'Sign out करें और मिटाएँ', stayed: 'आप अभी signed in हैं – काम भेजने के लिए इंटरनेट जोड़ें।',
      vidNot: 'यह वीडियो इस डिवाइस में नहीं है। इंटरनेट जोड़ें, या ऑनलाइन होने पर लेसन डाउनलोड कर लें।',
      needsNet: 'इस हिस्से के लिए इंटरनेट चाहिए (वीडियो साइट, 3D साइट या सिमुलेशन)।', saved: 'Downloads में सेव हुआ: {name}', open: 'खोलें',
      saveFail: 'फ़ाइल सेव नहीं हुई', noSpace: 'डिवाइस में जगह कम है', downloadsH: 'डाउनलोड और ऑफ़लाइन',
      thisLesson: 'यह लेसन', thisCourse: 'यह कोर्स', mine: 'इस डिवाइस में', none: 'अभी कुछ डाउनलोड नहीं किया।',
      syncNow: 'अभी sync करें', online: 'ऑनलाइन', privacy: 'कोई विज्ञापन नहीं, कोई ट्रैकिंग नहीं। आपका काम सिर्फ़ DUET STEM LMS को जाता है।',
      close: 'बंद करें', lessons: '{n} लेसन', delQ: '“{t}” के डाउनलोड किए वीडियो और फ़ोटो हटाएँ?', yes: 'हटाएँ', no: 'रखें',
      offlineChip: 'ऑफ़लाइन', badNet: 'इंटरनेट बहुत धीमा है – डिवाइस में सेव चीज़ें दिखा रहे हैं।', settings: 'सेटिंग्स',
      noSpaceDl: 'डाउनलोड रुक गए: डिवाइस में जगह कम है। कुछ डाउनलोड या फ़ाइलें हटाकर फिर कोशिश करें।',
      tooBig: 'यह फ़ाइल यहाँ से सेव करने के लिए बहुत बड़ी है (10 MB से ज़्यादा)।', noApp: 'यह फ़ाइल खोलने वाला कोई ऐप इस डिवाइस में नहीं है',
      privacyL: 'प्राइवेसी पॉलिसी', leaveH: 'यह DUET STEM LMS के बाहर की वेबसाइट खोलता है', leaveQ: 'यह {h} पर जाता है। अपने टीचर या माता-पिता से पूछें।',
      adultQ: 'बड़ों के लिए: {a} × {b} =', adultNo: 'सही नहीं – किसी बड़े से पूछें।', cancel: 'रद्द करें', goOn: 'खोलें',
    },
    hng: {
      nBack: 'DUET STEM LMS band karne ke liye phir se back dabao', nChoose: 'Photo ya file jama karo', nNoBrowser: 'Link kholne ke liye is device mein koi browser nahi hai', nNoApp: 'Is device mein yeh file kholne wala koi app nahi hai', nSaved: 'Save ho gaya', nNotSaved: 'File save nahi hui',
      offBar: 'Internet nahi hai – download kiye lessons chalenge, aapka kaam yahin save hai', toSend: ' ({n} bhejna baaki)',
      lastSync: 'Last sync {t}', never: 'abhi nahi', retry: 'Dobara try karo', downloads: 'Downloads', offline: 'Offline',
      sending: '{n} saved changes bhej rahe hain…', allSent: 'Aapka saara offline kaam bhej diya ✓', signInAgain: '{n} saved changes bhejne ke liye dobara sign in karo',
      textReady: 'Har lesson ka text, diagrams aur quiz pehle se offline chalte hain. Download karne se videos, photos aur 3D bhi aa jaate hain.',
      dlLesson: 'Yeh lesson download karo', dlCourse: 'Saare lessons download karo', ready: 'Offline ready', readyN: '{b} mein se {a} lessons offline ready',
      noMedia: 'Offline ready (download ke liye videos ya photos nahi hain)', checking: 'Size dekh rahe hain…', size: '{s} · {n} files', sizeMore: ' + kuch ka size pata nahi',
      waitWifi: 'Wi-Fi ka intezaar', useData: 'Is baar mobile data se', dling: 'Download ho raha hai… {p}%', queued: 'Download ki line mein',
      failed: '{n} files download nahi hui – dobara try karo', tryAgain: 'Dobara try karo', del: 'Hatao', delAll: 'Saare downloads hatao', stop: 'Roko',
      storage: 'Downloads ne {u} liya · device mein {f} khaali', wifiOnly: 'Sirf Wi-Fi par download', textSize: 'Text ka size',
      needNet: 'Iske liye internet chahiye. Internet jodkar dobara try karo.', signInNet: 'Aap offline ho. Sign in ke liye internet chahiye.',
      signOutQ: 'Offline mein kiye {n} changes abhi bheje nahi gaye. Shared device par sign out karne se yeh mit jaate hain.',
      stay: 'Signed in raho', signOutDel: 'Sign out karo aur mitao', stayed: 'Aap abhi signed in ho – kaam bhejne ke liye internet jodo.',
      vidNot: 'Yeh video is device mein nahi hai. Internet jodo, ya online hone par lesson download kar lo.',
      needsNet: 'Is hisse ke liye internet chahiye (video site, 3D site ya simulation).', saved: 'Downloads mein save hua: {name}', open: 'Kholo',
      saveFail: 'File save nahi hui', noSpace: 'Device mein jagah kam hai', downloadsH: 'Downloads aur offline',
      thisLesson: 'Yeh lesson', thisCourse: 'Yeh course', mine: 'Is device mein', none: 'Abhi kuch download nahi kiya.',
      syncNow: 'Abhi sync karo', online: 'Online', privacy: 'Koi ads nahi, koi tracking nahi. Aapka kaam sirf DUET STEM LMS ko jaata hai.',
      close: 'Band karo', lessons: '{n} lessons', delQ: '“{t}” ke download kiye videos aur photos hatayein?', yes: 'Hatao', no: 'Rakho',
      offlineChip: 'Offline', badNet: 'Internet bahut slow hai – device mein save cheezein dikha rahe hain.', settings: 'Settings',
      noSpaceDl: 'Downloads ruk gaye: device mein jagah kam hai. Kuch downloads ya files hatao, phir dobara try karo.',
      tooBig: 'Yeh file yahan se save karne ke liye bahut badi hai (10 MB se zyada).', noApp: 'Is device mein yeh file kholne wala koi app nahi hai',
      privacyL: 'Privacy Policy', leaveH: 'Yeh DUET STEM LMS ke bahar ki website kholta hai', leaveQ: 'Yeh {h} par jaata hai. Apne teacher ya parents se poocho.',
      adultQ: 'Bado ke liye: {a} × {b} =', adultNo: 'Sahi nahi – kisi bade se poocho.', cancel: 'Cancel', goOn: 'Kholo',
    },
  };
  const lang = () => { try { const l = localStorage.getItem('duetlms.lang'); return S[l] ? l : 'hng'; } catch (e) { return 'hng'; } };
  const T = (k, v) => String(S[lang()][k] || S.en[k] || k).replace(/\{(\w+)\}/g, (m, x) => (v && v[x] != null ? v[x] : ''));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const today = () => new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);   // India time, as the server counts days
  const mb = (b) => !b ? '0 MB' : b >= 1e9 ? (b / 1e9).toFixed(1) + ' GB' : b >= 1e6 ? (b / 1e6).toFixed(b >= 1e8 ? 0 : 1) + ' MB' : Math.max(1, Math.round(b / 1e3)) + ' KB';
  const hhmm = (ms) => { if (!ms) return T('never'); const d = new Date(ms), n = new Date(); const t = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); return d.toDateString() === n.toDateString() ? t : d.toLocaleDateString([], { day: 'numeric', month: 'short' }) + ' ' + t; };
  const opId = () => { const a = new Uint8Array(18); crypto.getRandomValues(a); return Array.from(a, (x) => 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'[x & 63]).join(''); };

  /* ---------------- the app's bridge ---------------- */
  let seq = 0; const waits = new Map(); const on = {};
  function call(cmd, args) {
    return new Promise((ok, no) => {
      const id = 'c' + (++seq); waits.set(id, { ok, no });
      try { N.post(KEY, id, cmd, JSON.stringify(args || {})); } catch (e) { waits.delete(id); no(e); }
    });
  }
  function info() { try { return JSON.parse(N.info(KEY) || '{}') || {}; } catch (e) { return {}; } }
  const DuetApp = window.DuetApp = {
    ver: VER,
    _reply(id, r) { const w = waits.get(id); if (!w) return; waits.delete(id); if (r && r.error) w.no(new Error(r.error)); else w.ok(r || {}); },
    _event(name, d) { (on[name] || []).forEach((f) => { try { f(d || {}); } catch (e) { /* keep going */ } }); },
    back() { return backPress(); },
  };
  const listen = (n, f) => { (on[n] = on[n] || []).push(f); };

  /* ---------------- storage on the device (IndexedDB; memory if it is not available) ---------------- */
  const DB = (() => {
    let dbp = null; const mem = { kv: new Map(), q: new Map() }; let mid = 0;
    const rq = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
    function open() {
      if (dbp) return dbp;
      dbp = new Promise((ok) => {
        try {
          const r = indexedDB.open('duet-app', 1);
          r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv'); if (!d.objectStoreNames.contains('q')) d.createObjectStore('q', { keyPath: 'id', autoIncrement: true }); };
          r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); r.onblocked = () => ok(null);
        } catch (e) { ok(null); }
      });
      return dbp;
    }
    const st = async (s, mode) => { const d = await open(); return d ? d.transaction(s, mode || 'readonly').objectStore(s) : null; };
    return {
      async get(k) { const s = await st('kv'); return s ? rq(s.get(k)) : mem.kv.get(k); },
      async set(k, v) { const s = await st('kv', 'readwrite'); if (s) return rq(s.put(v, k)); mem.kv.set(k, v); },
      async del(k) { const s = await st('kv', 'readwrite'); if (s) return rq(s.delete(k)); mem.kv.delete(k); },
      async keys() { const s = await st('kv'); return s ? rq(s.getAllKeys()) : [...mem.kv.keys()]; },
      async qAll() { const s = await st('q'); const a = s ? await rq(s.getAll()) : [...mem.q.values()]; return a.sort((x, y) => x.id - y.id); },
      async qGet(id) { const s = await st('q'); return s ? rq(s.get(id)) : mem.q.get(id); },
      async qAdd(it) { const s = await st('q', 'readwrite'); if (s) return rq(s.add(it)); it.id = ++mid; mem.q.set(it.id, it); return it.id; },
      async qPut(it) { const s = await st('q', 'readwrite'); if (s) return rq(s.put(it)); mem.q.set(it.id, it); },
      async qDel(id) { const s = await st('q', 'readwrite'); if (s) return rq(s.delete(id)); mem.q.delete(id); },
    };
  })();

  /* ---------------- state ---------------- */
  const I0 = info();
  const st = {
    online: I0.online !== false, unmetered: I0.unmetered !== false, wifiOnly: I0.wifiOnly !== false, zoom: I0.zoom || 100,
    uid: '', role: '', uname: '', csrf: '', pending: 0, flushing: false, needLogin: false, lastSync: 0, lastOk: 0,
    stored: new Set(), groups: {}, used: 0, free: 0, sending: null,
  };
  const ready = (async () => {
    const me = await DB.get('me').catch(() => null);
    if (me && me.user) { st.uid = me.user.id; st.role = me.user.role; st.uname = me.user.username || ''; st.csrf = me.csrf || ''; }
    const m = await DB.get('meta').catch(() => null); if (m) st.lastSync = m.lastSync || 0;
    await countPending();
  })();
  async function countPending() { const q = await DB.qAll().catch(() => []); st.pending = q.filter((i) => i.uid === st.uid).length; st.pendingAll = q.length; return st.pending; }
  async function setMeta(o) { const m = (await DB.get('meta').catch(() => null)) || {}; Object.assign(m, o); await DB.set('meta', m).catch(() => {}); }
  function markOnline() { const was = st.online; st.online = true; st.lastOk = Date.now(); if (!was) { render(); soon(flush, 300); } }
  function markOffline() { if (st.online) { st.online = false; render(); } }

  /* ---------------- the LMS API, through here ---------------- */
  const API_RE = /(?:^|\/)api\/(index|school|cert)\.php\?a=([\w.]+)/;
  // answers kept for offline use (per person; content.get is the same for everyone)
  const READS = new Set(['index:me', 'index:progress.get', 'index:content.get', 'index:forum.list', 'index:progress.all',
    'school:sub.mine', 'school:report.get', 'school:att.get', 'school:att.month', 'school:schools.list', 'school:sub.list']);
  const GLOBAL = new Set(['index:content.get']);
  // writes saved on the device when offline and sent later (exactly once)
  const WRITES = new Set(['index:progress.save', 'school:act.ping', 'school:watch.save', 'school:class.set', 'school:att.save', 'school:sub.seen']);
  const ALWAYS_OP = new Set(['school:act.ping', 'school:watch.save']);   // never idempotent: a request id even online

  const json = (o, status, extra) => new Response(JSON.stringify(o), { status: status || 200, headers: Object.assign({ 'Content-Type': 'application/json' }, extra || {}) });
  const offErr = (msg) => json({ error: msg || T('needNet'), code: 'offline' }, 503, { 'X-Duet-Offline': '1' });
  const ckey = (uid, k, body) => 'c|' + uid + '|' + k + '|' + (body || '{}');

  window.fetch = function (input, init) {
    try {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : (input && input.url) || '';
      const m = API_RE.exec(url);
      const method = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();
      if (m && method === 'POST' && new URL(url, location.href).origin === location.origin) return api(m[1], m[2], url, input, init || {});
    } catch (e) { /* never get in the LMS's way */ }
    return ofetch(input, init);
  };

  function headersOf(init) { const h = new Headers(init.headers || {}); return h; }
  function withTimeout(init, ms) {
    const c = new AbortController(); const t = setTimeout(() => c.abort(), ms);
    if (init.signal) { if (init.signal.aborted) c.abort(); else init.signal.addEventListener('abort', () => c.abort()); }
    return { init: Object.assign({}, init, { signal: c.signal }), done: () => clearTimeout(t) };
  }
  /** a request of the app's own (sending saved work, who is signed in, signing out) that never hangs: after NET_MS it
   *  fails like a lost connection, so "Sync now" / Retry are never locked by a captive portal or a dead connection */
  async function tfetch(url, init, ms) {
    const to = withTimeout(init || {}, ms || NET_MS);
    try {
      const r = await ofetch(url, to.init), body = await r.arrayBuffer();          // the whole answer within the time
      return new Response([101, 204, 205, 304].includes(r.status) ? null : body, { status: r.status, statusText: r.statusText, headers: r.headers });
    } finally { to.done(); }
  }

  async function api(ep, a, url, input, init) {
    await ready;
    const k = ep + ':' + a;
    const body = typeof init.body === 'string' ? init.body : null;
    await plReady;
    if (a === 'logout' && ep === 'index') return logout(url, init, body);
    if (st.online && pendingLogout) await doPendingLogout();          // then st.csrf is the new session's token
    const read = READS.has(k), write = WRITES.has(k) && body !== null;
    const h = headersOf(init);
    if (st.csrf && h.has('X-CSRF') && a !== 'me' && a !== 'login') h.set('X-CSRF', st.csrf);   // the newest token this session got
    if (!st.online && (read || write)) return offline(ep, a, k, body, '');
    if (!st.online && (a === 'login' || a === 'profile.enter')) return offErr(T('signInNet'));
    if (!st.online) return offErr();
    // a write that may not be idempotent goes out with a request id: if its answer is lost it is kept and sent again
    // with the same id, and the server does it once
    const op = write && ALWAYS_OP.has(k) ? opId() : '';
    if (op) h.set('X-Duet-Op', op);
    const send = Object.assign({}, init, { headers: h, credentials: init.credentials || 'same-origin' });
    const to = withTimeout(send, read ? 12000 : write ? 20000 : 45000);
    let r;
    try { r = await ofetch(url, to.init); }
    catch (e) {
      to.done();
      if (init.signal && init.signal.aborted) throw e;                 // the page itself gave up
      if (e && e.name === 'AbortError') { if (read || write) return offline(ep, a, k, body, op, true); return offErr(T('badNet')); }
      markOffline();
      if (read || write) return offline(ep, a, k, body, op);
      if (a === 'login' || a === 'profile.enter') return offErr(T('signInNet'));
      return offErr();
    }
    to.done(); markOnline();
    if (r.status === 401 && a !== 'me') {
      const j = await r.clone().json().catch(() => null);
      if (j && j.code === 'csrf') {                                    // the token changed (e.g. after offline use): get the new one, once
        const me = await rawMe().catch(() => null);
        if (me && me.csrf && (me.user ? me.user.id : '') === st.uid) {
          h.set('X-CSRF', me.csrf);
          try { r = await tfetch(url, Object.assign({}, send, { headers: h }), read ? 12000 : NET_MS); }
          catch (e) { if (init.signal && init.signal.aborted) throw e; markOffline(); return write ? offline(ep, a, k, body, op, true) : offErr(); }
        }
      }
    }
    if (write && r.status >= 500) return offline(ep, a, k, body, op, true);   // the server is busy: keep it and send later
    // who is signed in and their token: taken before the page sees the answer, so the page's very next request already
    // goes with the new token (never a "session expired" right after a sign-in)
    if (r.ok) { const pa = after(ep, a, k, body, r.clone()); if (ep === 'index' && (a === 'me' || a === 'login' || a === 'profile.enter')) await pa.catch(() => {}); }
    if (st.pending && !st.flushing) soon(flush, 1500);
    return r;
  }

  /** a good answer: remember who is signed in, keep what is needed offline */
  async function after(ep, a, k, body, r) {
    let j = null; try { j = await r.json(); } catch (e) { return; }
    if (!j || j.error) return;
    if (ep === 'index' && (a === 'me' || a === 'login' || a === 'profile.enter')) {
      if (j.csrf) st.csrf = j.csrf;
      if ('user' in j) await setUser(j.user, j.csrf, a === 'me' ? j : null);
      return;
    }
    if (READS.has(k) && st.uid) await DB.set(ckey(GLOBAL.has(k) ? 'G' : st.uid, k, body), { at: Date.now(), j }).catch(() => {});
    if (k === 'index:content.get') setOv(j);
    if (k === 'school:act.ping' && j.klass !== undefined && st.uid) await DB.set('klass|' + st.uid, j.klass).catch(() => {});
    if (!st.pending && Date.now() - st.lastSync > 60000) { st.lastSync = Date.now(); setMeta({ lastSync: st.lastSync }); render(); }
  }

  async function setUser(u, csrf, full) {
    const prev = st.uid, id = u ? u.id : '';
    const cur = (await DB.get('me').catch(() => null)) || {};
    const me = full ? { installed: full.installed, auto: full.auto, settings: full.settings, user: u, csrf: csrf || st.csrf } : Object.assign({}, cur, { installed: true, user: u, csrf: csrf || st.csrf });
    await DB.set('me', me).catch(() => {});
    if (u && u.role === 'general') await DB.set('gen', { user: u }).catch(() => {});
    st.uid = id; st.role = u ? u.role : ''; st.uname = u ? u.username || '' : '';
    if (prev && prev !== id) await forgetCache(prev);                   // someone else now: the last person's copies go
    st.needLogin = false;
    await countPending(); render(); refreshBadges();
    if (st.pending) soon(flush, 800);
  }

  async function rawMe() {
    const r = await tfetch(LMS + 'api/index.php?a=me', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}', credentials: 'same-origin' });
    const j = await r.json(); markOnline();
    if (j && j.csrf) st.csrf = j.csrf;
    return j;
  }

  /** no internet: answer from the device */
  async function offline(ep, a, k, body, op, slow) {
    if (!slow) markOffline();
    let b = {}; try { b = body ? JSON.parse(body) : {}; } catch (e) { b = {}; }
    if (k === 'index:me') {
      const me = await DB.get('me').catch(() => null);
      if (!me) return offErr();
      return json({ installed: me.installed !== false, auto: false, user: me.user || null, csrf: me.csrf || '', settings: me.settings || { siteName: 'DUET STEM Lab LMS', defaultLang: 'hng' } }, 200, { 'X-Duet-Offline': '1' });
    }
    if (READS.has(k)) {
      if (!st.uid) return offErr();
      const c = await DB.get(ckey(GLOBAL.has(k) ? 'G' : st.uid, k, body)).catch(() => null);
      return c ? json(c.j, 200, { 'X-Duet-Offline': '1' }) : offErr();
    }
    if (!WRITES.has(k) || !st.uid || st.role === 'general') return offErr();
    const res = await save(ep, a, b, op);
    render();
    return json(res, 200, { 'X-Duet-Queued': '1' });
  }

  /**
   * keep one write for later; similar writes are joined. Each saved write has a request id (op) that the server does at
   * most once. A write that went out once ("tried": its answer may have been lost while the server did it) is never
   * changed under its old id: time and watch seconds (added up by the server) go into a new item with a new id; a
   * write that replaces (progress, class, register, "seen") gets a new id with its new content. The one being sent
   * right now is never touched. One change of the saved list at a time (qLock), so sending and saving never mix.
   */
  const ADDS = new Set(['act.ping', 'watch.save']);
  let qChain = Promise.resolve();
  function qLock(fn) { const p = qChain.then(fn, fn); qChain = p.catch(() => {}); return p; }
  function save(ep, a, b, op) { return qLock(() => save0(ep, a, b, op)); }
  async function save0(ep, a, b, op) {
    const uid = st.uid, q = await DB.qAll().catch(() => []);
    // a request that already went out once (op) may have been done by the server: it stays on its own, with its id
    const mine = op ? [] : q.filter((i) => i.uid === uid && i.a === a && i.id !== st.sending && !(ADDS.has(a) && i.tried));
    const put = async (it) => {
      if (it.id) { if (it.tried) { it.op = opId(); it.tried = false; } await DB.qPut(it); }   // changed: a new request id
      else await DB.qAdd(it);
    };
    const item = (key, body) => ({ uid, ep, a, key, body, op: op || opId(), at: Date.now(), tried: !!op });
    let out = { ok: true };
    if (a === 'progress.save') {
      const p = { done: b.done || {}, quiz: b.quiz || {}, last: b.last || null };
      const it = mine[0]; if (it) { it.body = p; it.at = Date.now(); await put(it); } else await put(item('p', p));
      const pg = ckey(uid, 'index:progress.get', null);
      await DB.set(pg, { at: Date.now(), j: { progress: Object.assign({}, p, { updatedAt: Date.now() }) } }).catch(() => {});
    } else if (a === 'act.ping') {
      // one saved item holds at most 30 minutes (the server credits at most that much from one request)
      const day = today(), sec = Math.max(0, Math.min(120, +b.sec || 0));
      if (sec > 0) {
        const it = mine.find((i) => i.key === day && i.body.sec + sec <= 1800);
        if (it) { it.body.sec += sec; await put(it); } else await put(item(day, { sec, off: 1, day }));
      }
      let kl = await DB.get('klass|' + uid).catch(() => null);
      if (kl == null) { const me = await DB.get('me').catch(() => null); kl = (me && me.user && me.user.klass) || ''; }
      out = { ok: true, klass: kl };
    } else if (a === 'watch.save') {
      const key = String(b.lesson) + '|' + String(b.vid), add = Math.max(0, Math.min(120, +b.add || 0));
      const it = mine.find((i) => i.key === key && i.body.add + add <= 120);
      if (it) { it.body.add += add; it.body.dur = Math.max(+it.body.dur || 0, +b.dur || 0); it.body.pct = Math.max(+it.body.pct || 0, +b.pct || 0); await put(it); }
      else await put(item(key, { lesson: b.lesson, vid: b.vid, dur: +b.dur || 0, add, pct: +b.pct || 0 }));
    } else if (a === 'class.set') {
      const it = mine[0]; if (it) { it.body = { klass: b.klass }; await put(it); } else await put(item('k', { klass: b.klass }));
      await DB.set('klass|' + uid, String(b.klass)).catch(() => {});
      out = { ok: true, klass: String(b.klass) };
    } else if (a === 'att.save') {
      const key = [b.school || '', b.klass, b.date].join('|');
      const it = mine.find((i) => i.key === key); if (it) { it.body = b; await put(it); } else await put(item(key, b));
      out = { ok: true, present: (b.present || []).length, absent: (b.absent || []).length };
    } else if (a === 'sub.seen') {
      const it = mine[0]; if (it) { it.body.at = Math.max(+it.body.at || 0, +b.at || 0); await put(it); } else await put(item('s', { at: +b.at || 0 }));
    }
    await countPending();
    return out;
  }

  /* ---------------- sending saved work ---------------- */
  let flushTimer = 0;
  function soon(f, ms) { clearTimeout(flushTimer); flushTimer = setTimeout(f, ms); }
  async function flush() {
    await ready;
    if (st.flushing) return; st.flushing = true; render();
    let sent = 0;
    try {
      if (pendingLogout) await doPendingLogout();
      let q = await DB.qAll();
      if (!q.length) return;
      const me = await rawMe();
      if (!me || !me.user || me.user.role === 'general') { st.needLogin = true; return; }
      if (me.user.id !== st.uid) await setUser(me.user, me.csrf);
      q = q.filter((i) => i.uid === me.user.id);
      for (const it0 of q) {
        // take the newest copy and mark it "tried" before it goes out (its answer may get lost while the server does it)
        const it = await qLock(async () => {
          const cur = await DB.qGet(it0.id).catch(() => null); if (!cur) return null;
          st.sending = cur.id; cur.tried = true; await DB.qPut(cur); return cur;
        });
        if (!it) continue;
        let body = it.body;
        if (it.a === 'progress.save') {
          const g = await post('index', 'progress.get', {});
          if (g.stop) break;
          if (g.ok) body = mergeProgress((g.j && g.j.progress) || null, it.body);
        }
        const r = await post(it.ep, it.a, body, it.op);
        if (r.ok) {
          await qLock(() => DB.qDel(it.id)); sent++;
          if (it.a === 'progress.save') await DB.set(ckey(it.uid, 'index:progress.get', null), { at: Date.now(), j: { progress: Object.assign({}, body, { updatedAt: Date.now() }) } }).catch(() => {});
        } else if (r.drop) { await qLock(() => DB.qDel(it.id)); }       // the server said no (a bad request): never block the rest
        else { st.sending = null; break; }                              // offline, server busy or signed out: next time
        st.sending = null;
      }
      await countPending();
      if (!st.pending) { st.lastSync = Date.now(); await setMeta({ lastSync: st.lastSync }); if (sent) toast(T('allSent')); }
    } catch (e) { markOffline(); }
    finally {
      st.sending = null; st.flushing = false; render();
      // something is still waiting and the phone has a network: try again soon (5 s, 10 s, 20 s … up to 2 minutes)
      if (st.pending && !st.needLogin && info().online !== false) { tries = Math.min(tries + 1, 5); soon(flush, 5000 * Math.pow(2, tries - 1)); } else tries = 0;
    }
  }
  let tries = 0;
  /** one request straight to the server: {ok, j} or {stop} / {drop} */
  async function post(ep, a, body, op) {
    for (let i = 0; i < 2; i++) {
      const h = { 'Content-Type': 'application/json', 'X-CSRF': st.csrf };
      if (op) h['X-Duet-Op'] = op;
      let r;
      try { r = await tfetch(LMS + 'api/' + ep + '.php?a=' + a, { method: 'POST', headers: h, body: JSON.stringify(body || {}), credentials: 'same-origin' }); }
      catch (e) { markOffline(); return { stop: true }; }
      markOnline();
      const j = await r.json().catch(() => null);
      if (r.ok && j && !j.error) return { ok: true, j };
      const code = j && j.code;
      if (r.status === 401 && code === 'csrf' && !i) { await rawMe().catch(() => null); continue; }
      if (r.status === 401 || r.status === 403 && code === 'profile') { st.needLogin = true; return { stop: true }; }
      if (r.status >= 500 || r.status === 429) return { stop: true };
      return { drop: true };
    }
    return { stop: true };
  }
  function mergeProgress(s, l) {
    s = s || { done: {}, quiz: {}, last: null };
    const done = Object.assign({}, s.done || {}, l.done || {});
    const quiz = Object.assign({}, s.quiz || {});
    for (const [k, v] of Object.entries(l.quiz || {})) {
      const o = quiz[k];
      if (!o) { quiz[k] = v; continue; }
      const newer = (+v.at || 0) >= (+o.at || 0) ? v : o;
      quiz[k] = { best: Math.max(+o.best || 0, +v.best || 0), last: +newer.last || 0, tries: Math.max(+o.tries || 0, +v.tries || 0), at: Math.max(+o.at || 0, +v.at || 0) };
    }
    return { done, quiz, last: l.last || s.last || null };
  }

  /* ---------------- signing out: this person's data leaves the device ---------------- */
  let pendingLogout = null;
  const plReady = DB.get('pendingLogout').then((v) => { pendingLogout = v || null; }).catch(() => {});
  // one at a time: the server gives the session a new id at sign-out, and a second request with the old id would end it
  let plP = null;
  function doPendingLogout() {
    if (!pendingLogout) return Promise.resolve();
    if (!plP) plP = (async () => {
      const p = pendingLogout;
      try {
        const r = await tfetch(LMS + 'api/index.php?a=logout', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CSRF': st.csrf }, body: JSON.stringify({ full: !!p.full }), credentials: 'same-origin' });
        if (r.ok || r.status === 401) {
          pendingLogout = null; await DB.del('pendingLogout').catch(() => {});
          // the session got a new id and a new token: take it now, so the next request (a sign-in, "who are you?") works
          await rawMe().catch(() => null);
        }
      } catch (e) { markOffline(); }
    })().finally(() => { plP = null; });
    return plP;
  }
  /** signed out on this device at once: the shared school login comes back (switch) or nobody is signed in */
  async function signedOutHere(sw) {
    const gen = sw ? await DB.get('gen').catch(() => null) : null, back = gen && gen.user ? gen.user : null;
    const cur = (await DB.get('me').catch(() => null)) || {};
    await DB.set('me', Object.assign(cur, { user: back })).catch(() => {});
    st.uid = back ? back.id : ''; st.role = back ? back.role : ''; st.uname = back ? back.username || '' : '';
    return back;
  }
  async function logout(url, init, body) {
    let b = {}; try { b = body ? JSON.parse(body) : {}; } catch (e) { b = {}; }
    const uid = st.uid, person = uid && st.role !== 'general';
    if (person) {
      if (st.online && (await countPending())) await flush();
      const n = await countPending();
      if (n && !(await ask(T('signOutQ', { n }), T('signOutDel'), T('stay')))) { toast(T('stayed')); return json({ error: T('stayed'), code: 'kept' }, 409); }
    }
    let r = null, j = null, done = false, sw = false;
    if (st.online) {
      const h = headersOf(init); if (st.csrf) h.set('X-CSRF', st.csrf);
      try {
        r = await tfetch(url, Object.assign({}, init, { headers: h })); markOnline();
        j = await r.clone().json().catch(() => null);
        if (r.status === 401 && j && j.code === 'csrf') {                // an old token: the newest one, once
          const me = await rawMe().catch(() => null);
          if (me && me.csrf && me.user && me.user.id === uid) { h.set('X-CSRF', me.csrf); r = await tfetch(url, Object.assign({}, init, { headers: h })); j = await r.clone().json().catch(() => null); }
          else if (me && (!me.user || me.user.role === 'general')) { done = true; sw = !!me.user; }   // the server signed them out already
        }
        if (j && j.ok) { done = true; sw = !!j.switch; }
      } catch (e) { markOffline(); }
    }
    if (person) await wipe(uid);
    if (done) {
      // signed out on the server: the device says so at once (before the page asks again), so a child who opens the
      // app next – even with no internet – never finds the last person still signed in
      await signedOutHere(sw);
      render(); return r && j && j.ok ? r : json(sw ? { ok: true, switch: true } : { ok: true });
    }
    // no internet (or no answer): signed out on this device now, and on the server as soon as the app is online again
    pendingLogout = { full: !!b.full, at: Date.now() }; await DB.set('pendingLogout', pendingLogout).catch(() => {});
    const back = await signedOutHere(!b.full && st.role !== 'general');
    render();
    return json(back ? { ok: true, switch: true } : { ok: true }, 200, { 'X-Duet-Offline': '1' });
  }
  /** everything this app keeps about one person: saved work, copies of their data, their lesson code and chats */
  async function wipe(uid) {
    for (const it of await DB.qAll().catch(() => [])) if (it.uid === uid) await DB.qDel(it.id).catch(() => {});
    await forgetCache(uid);
    await call('wipe', {}).catch(() => {});                            // the app's own copies: "hand in" photos, files kept for viewing
    try {
      for (const k of Object.keys(localStorage)) if (k.startsWith('duetlms.') && (k.endsWith('.' + uid) || k.startsWith('duetlms.play.'))) localStorage.removeItem(k);
      for (const k of Object.keys(sessionStorage)) if (k.startsWith('duetlms.ai.')) sessionStorage.removeItem(k);
    } catch (e) { /* storage off */ }
    await countPending();
  }
  async function forgetCache(uid) {
    for (const k of await DB.keys().catch(() => [])) if (typeof k === 'string' && (k.startsWith('c|' + uid + '|') || k === 'klass|' + uid)) await DB.del(k).catch(() => {});
  }
  // saved work of someone who did not sign out (their session ended) waits up to 14 days for them, then goes
  ready.then(async () => { const old = Date.now() - 14 * 864e5; for (const it of await DB.qAll().catch(() => [])) if (it.uid !== st.uid && it.at < old) await DB.qDel(it.id).catch(() => {}); });

  /* ---------------- lessons and their media ---------------- */
  const WM = 'https://upload.wikimedia.org/wikipedia/commons/';
  const dm = (e, t) => (e[0] === '!' ? WM + e.slice(1) : WM + 'thumb/' + e + '/' + (t || 1280) + 'px-' + e.split('/').pop());   // as the LMS builds them
  const MEDIA_EXT = /\.(jpe?g|png|webp|gif|svg|avif|mp4|webm|m4v|ogv|glb|gltf|bin|hdr|mp3|ogg|oga|wav|m4a|pdf|vtt)(?:[?#]|$)/i;
  const MEDIA_HOSTS = /^(duetpower\.in|www\.duetpower\.in|upload\.wikimedia\.org|thumb\.wikimedia\.org|ashutoshduet\.github\.io)$/;
  function absMedia(u) {
    if (typeof u !== 'string' || !u || u.length > 600) return '';
    if (!/^(https?:)?\/\//i.test(u) && !/^\.?\/?media\//.test(u)) return '';
    let x; try { x = new URL(u, LMS); } catch (e) { return ''; }
    if (x.protocol !== 'https:' || !MEDIA_HOSTS.test(x.hostname) || !MEDIA_EXT.test(x.pathname)) return '';
    if (/\/api\/|\/robotics\/lab\//.test(x.pathname)) return '';
    x.hash = ''; return x.href;
  }
  function scan(v, add, depth) {
    if (depth > 6 || v == null) return;
    if (typeof v === 'string') {
      add(v);
      if (v.indexOf('src=') >= 0 || v.indexOf('href=') >= 0) { const re = /(?:src|href)\s*=\s*["']([^"']+)["']/g; let m; while ((m = re.exec(v))) add(m[1]); }
      return;
    }
    if (Array.isArray(v)) { for (const x of v) scan(x, add, depth + 1); return; }
    if (typeof v === 'object') for (const k in v) scan(v[k], add, depth + 1);
  }
  function lessonMedia(C, L) {
    const out = new Set(); const add = (u) => { const a = absMedia(u); if (a) out.add(a); };
    scan(L, add, 0);
    const as = C.assets && C.assets[L.id]; if (Array.isArray(as)) as.forEach((x) => { if (x && x.status !== 'planned') { add(x.src); add(x.big); } });
    if (C.own3d && C.own3d[L.id]) add(C.own3d[L.id].src);
    ((C.realPh && C.realPh[L.id]) || []).forEach((x) => { if (Array.isArray(x) && typeof x[0] === 'string') { add(dm(x[0], 500)); add(dm(x[0], 1280)); } });
    const r = (C.real && C.real[L.id]) || {}; if (r.pano) add(r.pano[0]);
    if (C.videoDefault && C.videoDefault[L.id]) add(C.videoDefault[L.id].url);
    const P = C.plates;
    if (P && P.lessons && P.items) {
      (P.lessons[L.id] || []).map((i) => P.items[i]).filter(Boolean).forEach((it) => (it.pl || []).forEach((p) => { ['.webp', '.m.webp', '.thumb.webp'].forEach((x) => add(P.base + p.f + x)); }));
      if ((P.walk || []).includes(L.id)) { const vb = (P.vbx && P.vbx[L.id]) || P.vbase; add(vb + L.id + '.mp4'); add(vb + L.id + '.jpg'); }
    }
    if (L.kit && Array.isArray(L.kit.pagesImg) && C.kitimg) L.kit.pagesImg.forEach((p) => add(C.kitimg[p]));
    return out;
  }
  // a small index per language (courses, lessons, media); the big content file is let go afterwards
  const IDX = {};
  function index(l) {
    l = l || lang();
    if (IDX[l]) return IDX[l];
    return (IDX[l] = ofetch(LMS + 'content/' + l + '.json').then((r) => r.json()).then((C) => {
      const courses = [], lessons = {};
      for (const c of C.courses || []) {
        const co = { id: c.id, t: c.t, lessons: [] };
        for (const L of c.lessons || []) { const x = { id: L.id, t: L.t, c: c.id, lg: l, ph: L.ph !== undefined ? L.ph : (C.lessonPhoto || {})[L.id], media: [...lessonMedia(C, L)] }; co.lessons.push(x); lessons[L.id] = x; }
        courses.push(co);
      }
      return { courses, lessons, byId: Object.fromEntries(courses.map((c) => [c.id, c])) };
    }).catch((e) => { delete IDX[l]; throw e; }));
  }
  // the lesson changes a teacher saved in the LMS (photos, videos): the last copy of content.get, kept in memory
  let OV = {}, ovSig = '', ovVer = 0; const mcache = new Map();
  function setOv(j) { const s = JSON.stringify(j || {}); if (s !== ovSig) { ovSig = s; OV = j || {}; ovVer++; mcache.clear(); } }
  ready.then(() => DB.get(ckey('G', 'index:content.get', '{}'))).then((o) => { if (o && o.j && !ovSig) setOv(o.j); }).catch(() => {});
  /** every media file one lesson uses (in the current language), with the teacher's changes */
  function mediaOf(L) {
    const key = L.lg + '|' + L.id + '|' + ovVer; let v = mcache.get(key); if (v) return v;
    const s = new Set(L.media), O = OV; const add = (u) => { const a = absMedia(u); if (a) s.add(a); };
    if (L.ph && O.photos && O.photos[L.ph]) add(O.photos[L.ph].url);
    if (O.videos && O.videos[L.id]) add(O.videos[L.id].url);
    ((O.media && O.media[L.id]) || []).forEach((m) => add(m && m.u));
    v = [...s]; mcache.set(key, v); return v;
  }

  /* ---------------- downloads (done by the app) ---------------- */
  async function refreshStore() {
    try { const r = await call('list', {}); st.stored = new Set(r.stored || []); st.groups = {}; for (const g of r.groups || []) if (/^L:/.test(g.id)) st.groups[g.id] = g; st.used = r.used || 0; st.free = r.free || 0; }
    catch (e) { /* keep the last view */ }
  }
  const lessonState = (L) => {
    const urls = mediaOf(L); const have = urls.filter((u) => st.stored.has(u)).length;
    const g = st.groups['L:' + L.id];
    return { urls, have, all: urls.length, ready: have === urls.length, g };
  };
  async function sizes(urls) {
    const r = await call('sizes', { urls }).catch(() => ({ sizes: {} }));
    let b = 0, unk = 0; for (const u of urls) { const z = r.sizes ? r.sizes[u] : -1; if (z >= 0) b += z; else unk++; }
    return { b, unk, n: urls.length };
  }
  const BUSY = /^(run|queued|wait-wifi)$/;
  async function download(lessons, mobile) {
    for (const L of lessons) {
      const s = lessonState(L);
      // a lesson already on the device, or already on its way, is left as it is ("Download all" never starts it again);
      // "use mobile data this time" asks again for every lesson still waiting (for Wi-Fi or in the line behind it)
      if (!s.urls.length || s.ready || (s.g && (mobile ? s.g.st === 'run' : BUSY.test(s.g.st)))) continue;
      const r = await call('dl', { id: 'L:' + L.id, title: L.t, urls: s.urls, data: { c: L.c, l: L.id, lang: lang() }, mobile: !!mobile }).catch((e) => ({ err: String(e.message) }));
      if (r && r.err) { toast(r.err === 'space' ? T('noSpaceDl') : T('needNet')); break; }
    }
    await refreshStore(); refreshBadges(); renderPanel();
  }
  async function remove(ids) { await call('del', { ids }).catch(() => {}); await refreshStore(); refreshBadges(); renderPanel(); }
  let spaceT = 0;
  listen('dl', (g) => {
    if (!g || !/^L:/.test(g.id || '')) return;                          // the app's own viewer files are not a lesson
    st.groups[g.id] = Object.assign(st.groups[g.id] || {}, g);
    if (g.st === 'space' && Date.now() - spaceT > 5000) { spaceT = Date.now(); toast(T('noSpaceDl')); }
    if (g.st === 'done' || g.st === 'err' || g.st === 'space') { refreshStore().then(() => { refreshBadges(); renderPanel(); }); }
    else { refreshBadges(true); renderPanel(true); }
  });
  listen('net', (n) => {
    st.unmetered = n.unmetered !== false;
    if (n.online === false) markOffline();
    else if (n.online === true) { st.online = true; render(); soon(flush, 500); }
    iframes(); renderPanel();
  });
  listen('resume', () => { if (st.online) soon(flush, 500); refreshStore().then(() => { refreshBadges(); renderPanel(); }); });

  /* ---------------- page: styles, the bar, the panel, the download buttons ---------------- */
  const CSS = `
#duet-bar{position:fixed;left:0;right:0;bottom:0;z-index:2200;display:none;align-items:center;gap:10px;flex-wrap:wrap;padding:8px max(14px,env(safe-area-inset-right)) calc(8px + env(safe-area-inset-bottom)) max(14px,env(safe-area-inset-left));
  background:#1B2A41;color:#fff;font:600 14px/1.35 var(--f-body,system-ui,sans-serif);box-shadow:0 -4px 16px rgba(0,0,0,.18)}
#duet-bar.on{display:flex}@media (max-width:600px){#duet-bar{font-size:13px;gap:6px 8px;padding-top:6px}#duet-bar .m{flex-basis:100%}#duet-bar button{min-height:34px;padding:0 12px;font-size:13px}}#duet-bar.ok{background:#1f7a46}#duet-bar .m{flex:1 1 220px;min-width:0}#duet-bar small{display:block;font-weight:500;opacity:.85}
#duet-bar button,#duet-fab,.duet-btn{font:700 14px/1 var(--f-body,system-ui,sans-serif);border-radius:999px;border:0;min-height:40px;padding:0 16px;cursor:pointer}
#duet-bar button{background:#fff;color:#1B2A41}#duet-bar button.g{background:transparent;color:#fff;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.6)}
body.duet-bar-on{padding-bottom:96px}body.duet-bar-on #ds-hand{bottom:calc(76px + env(safe-area-inset-bottom))}
#duet-fab{position:fixed;left:max(16px,env(safe-area-inset-left));bottom:max(16px,env(safe-area-inset-bottom));z-index:60;display:none;align-items:center;gap:8px;min-height:44px;
  background:var(--c-surface,#fff);color:var(--c-ink,#0f1729);box-shadow:0 6px 20px rgba(15,23,41,.22),inset 0 0 0 1px var(--c-line,#d8dbe3)}
#duet-fab.on{display:inline-flex}#duet-fab b{background:var(--c-orange,#e2601b);color:#fff;border-radius:999px;padding:3px 7px;font-size:12px}
.duet-box{margin-top:4px;border-radius:14px;padding:12px 14px;background:var(--c-surface,#fff);color:var(--c-ink,#0f1729);box-shadow:inset 0 0 0 1px var(--c-line,#d8dbe3);
  display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px;font:500 14.5px/1.4 var(--f-body,system-ui,sans-serif);max-width:680px}
.duet-box .t{flex:1 1 240px;min-width:0}.duet-box .t b{display:block;font-size:15px}.duet-box .s{color:var(--c-muted,#5b6475);font-size:13.5px}
.duet-btn{background:var(--c-orange,#e2601b);color:#fff}.duet-btn.g{background:transparent;color:var(--c-ink,#0f1729);box-shadow:inset 0 0 0 1.5px var(--c-line-strong,#b9bfcc)}
.duet-btn:disabled{opacity:.55;cursor:default}.duet-bar2{height:6px;border-radius:9px;background:var(--c-line,#e3e6ee);overflow:hidden;flex:1 1 100%}.duet-bar2 i{display:block;height:100%;background:var(--c-orange,#e2601b);width:0}
.duet-ok{display:inline-flex;align-items:center;gap:4px;margin-left:8px;padding:2px 8px;border-radius:999px;font:700 12px/1.4 var(--f-body,system-ui,sans-serif);background:var(--c-good-soft,#e3f5ea);color:var(--c-good,#1f7a46);vertical-align:middle;white-space:nowrap}
#duet-panel{position:fixed;inset:0;z-index:2300;display:grid;place-items:end center;background:rgba(15,23,41,.45)}
#duet-panel .sh{width:min(640px,100%);max-height:88vh;overflow:auto;background:var(--c-bg,#f6f7fb);color:var(--c-ink,#0f1729);border-radius:18px 18px 0 0;padding:18px 18px calc(18px + env(safe-area-inset-bottom));
  font:500 15px/1.45 var(--f-body,system-ui,sans-serif);box-shadow:0 -10px 40px rgba(0,0,0,.3)}
@media (min-width:760px){#duet-panel{place-items:center}#duet-panel .sh{border-radius:18px}}
#duet-panel h2{font:800 20px/1.2 var(--f-display,system-ui,sans-serif);margin:0 0 10px;display:flex;align-items:center;gap:10px}#duet-panel h2 span{flex:1}
#duet-panel h3{font:800 15px/1.3 var(--f-body,system-ui,sans-serif);margin:16px 0 8px;text-transform:none}
#duet-panel .card{background:var(--c-surface,#fff);border-radius:14px;padding:12px 14px;box-shadow:inset 0 0 0 1px var(--c-line,#d8dbe3);display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;margin-bottom:8px}
#duet-panel .card .t{flex:1 1 220px;min-width:0}#duet-panel .s{color:var(--c-muted,#5b6475);font-size:13.5px}
#duet-panel .row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}#duet-panel label.sw{display:flex;gap:10px;align-items:center;cursor:pointer;min-height:40px}
#duet-panel input[type=checkbox]{width:22px;height:22px;accent-color:var(--c-orange,#e2601b)}
#duet-panel .z button[aria-pressed=true]{background:var(--c-ink,#0f1729);color:var(--c-surface,#fff)}
#duet-ask{position:fixed;inset:0;z-index:2400;display:grid;place-items:center;background:rgba(15,23,41,.5);padding:16px}
#duet-ask .sh{max-width:460px;background:var(--c-surface,#fff);color:var(--c-ink,#0f1729);border-radius:16px;padding:20px;font:500 16px/1.5 var(--f-body,system-ui,sans-serif)}
#duet-ask .row{display:flex;flex-wrap:wrap;gap:10px;justify-content:flex-end;margin-top:16px}
#duet-toast{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(84px + env(safe-area-inset-bottom));z-index:2500;background:#1B2A41;color:#fff;border-radius:12px;padding:10px 14px;
  font:600 14px/1.4 var(--f-body,system-ui,sans-serif);display:flex;gap:12px;align-items:center;max-width:calc(100vw - 32px);box-shadow:0 8px 24px rgba(0,0,0,.25)}
#duet-toast button{background:#fff;color:#1B2A41;border:0;border-radius:999px;min-height:34px;padding:0 12px;font-weight:700}
.duet-nonet{display:grid;place-items:center;min-height:180px;padding:20px;border-radius:12px;background:var(--c-surface-2,#eef0f5);color:var(--c-muted,#5b6475);text-align:center;font:600 15px/1.45 var(--f-body,system-ui,sans-serif)}
html.duet-dpad :focus{outline:4px solid var(--c-orange,#e2601b)!important;outline-offset:3px!important;border-radius:8px}
#duet-priv{position:fixed;right:max(12px,env(safe-area-inset-right));bottom:max(10px,env(safe-area-inset-bottom));z-index:55;display:none;padding:6px 12px;border-radius:999px;
  background:var(--c-surface,#fff);color:var(--c-muted,#5b6475);font:600 13px/1.3 var(--f-body,system-ui,sans-serif);text-decoration:underline;box-shadow:inset 0 0 0 1px var(--c-line,#d8dbe3)}
#duet-priv.on{display:inline-block}body.duet-bar-on #duet-priv{bottom:calc(84px + env(safe-area-inset-bottom))}
body.duet-float-on{padding-bottom:calc(72px + env(safe-area-inset-bottom))}
#duet-ask input{width:96px;min-height:42px;font:700 18px/1 var(--f-body,system-ui,sans-serif);border-radius:10px;border:1.5px solid var(--c-line-strong,#b9bfcc);padding:0 10px;background:var(--c-surface,#fff);color:inherit}
#duet-ask .no{color:var(--c-bad,#b3261e);font-size:14px;min-height:20px;margin-top:6px}
`;
  let bar, fab, priv, panel = null, askEl = null, toastT = 0;
  function el(tag, attrs, html) { const e = document.createElement(tag); for (const k in attrs || {}) e.setAttribute(k, attrs[k]); if (html != null) e.innerHTML = html; return e; }
  function mount() {
    const s = el('style', { id: 'duet-app-css' }); s.textContent = CSS; document.head.appendChild(s);
    bar = el('div', { id: 'duet-bar', role: 'status', 'aria-live': 'polite' }); document.body.appendChild(bar);
    fab = el('button', { id: 'duet-fab', type: 'button' }); fab.onclick = () => openPanel(); document.body.appendChild(fab);
    // the privacy policy, always one tap away on the sign-in and "who are you?" screens (and in the Downloads panel)
    priv = el('a', { id: 'duet-priv', href: PRIVACY }, esc(T('privacyL'))); priv.onclick = (e) => { e.preventDefault(); leave(PRIVACY); }; document.body.appendChild(priv);
    bar.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.k === 'retry') { st.online = true; flush(); } if (b.dataset.k === 'panel') openPanel(); });
    new MutationObserver((ms) => {
      if (ms.every((m) => m.target.closest && m.target.closest('#duet-dl,#duet-bar,#duet-fab,#duet-panel,#duet-toast,.duet-ok'))) return;
      if (!moT) moT = setTimeout(() => { moT = 0; decorate(); }, 250);
    }).observe(document.body, { childList: true, subtree: true });
    addEventListener('hashchange', () => setTimeout(decorate, 50));
    refreshStore().then(() => decorate());
    render();
  }
  let moT = 0;
  function render() {
    if (!bar) return;
    const n = st.pending, signed = st.uid && st.role !== 'general';
    let html = '', cls = 'on';
    if (!st.online) html = `<div class="m">⚡ ${esc(T('offBar'))}${n ? esc(T('toSend', { n })) : ''}.<small>${esc(T('lastSync', { t: hhmm(st.lastSync) }))}</small></div><button type="button" data-k="retry">${esc(T('retry'))}</button><button type="button" class="g" data-k="panel">${esc(T('downloads'))}</button>`;
    else if (n && signed && st.needLogin) html = `<div class="m">${esc(T('signInAgain', { n }))}</div>`;
    else if (n && signed) html = `<div class="m">↻ ${esc(T('sending', { n }))}<small>${esc(T('lastSync', { t: hhmm(st.lastSync) }))}</small></div><button type="button" data-k="retry">${esc(T('retry'))}</button>`;
    else cls = '';
    bar.className = cls; if (bar.innerHTML !== html) bar.innerHTML = html;
    document.body.classList.toggle('duet-bar-on', !!cls);
    const route = location.hash;
    const showFab = !cls && st.uid && /^#\/(course|lesson|courses|classes|class)\b|^#\/?$|^$/.test(route);
    fab.className = showFab ? 'on' : '';
    const fl = `⬇ ${esc(T('downloads'))}${st.pending ? ` <b>${st.pending}</b>` : ''}`; if (fab.innerHTML !== fl) fab.innerHTML = fl;
    const signIn = !st.uid || st.role === 'general' || !!document.querySelector('input[type=password],#who-n');
    priv.className = signIn ? 'on' : ''; if (priv.textContent !== T('privacyL')) priv.textContent = T('privacyL');
    // the page can always be scrolled above the floating Downloads / Privacy Policy buttons (they never cover a title or button)
    document.body.classList.toggle('duet-float-on', !cls && (showFab || signIn));
  }
  function toast(msg, act) {
    let t = document.getElementById('duet-toast'); if (t) t.remove();
    t = el('div', { id: 'duet-toast', role: 'status' }, `<span>${esc(msg)}</span>`);
    if (act) { const b = el('button', { type: 'button' }, esc(act.label)); b.onclick = () => { t.remove(); act.fn(); }; t.appendChild(b); }
    document.body.appendChild(t); clearTimeout(toastT); toastT = setTimeout(() => t.remove(), act ? 7000 : 3500);
  }
  function ask(msg, yes, no) {
    return new Promise((ok) => {
      if (askEl) askEl.remove();
      askEl = el('div', { id: 'duet-ask', role: 'dialog', 'aria-modal': 'true' }, `<div class="sh"><p style="margin:0">${esc(msg)}</p><div class="row"><button type="button" class="duet-btn g" data-v="0">${esc(no)}</button><button type="button" class="duet-btn" data-v="1">${esc(yes)}</button></div></div>`);
      const done = (v) => { if (askEl) { askEl.remove(); askEl = null; } ok(v); };
      askEl.onclick = (e) => { const b = e.target.closest('button'); if (b) done(b.dataset.v === '1'); else if (e.target === askEl) done(false); };
      askEl.cancel = () => done(false);
      document.body.appendChild(askEl); askEl.querySelector('[data-v="0"]').focus();
    });
  }

  /** the adult check before a child leaves the app for another website: a grown-up answers a times-table sum */
  function gate(where) {
    return new Promise((ok) => {
      if (askEl) askEl.cancel ? askEl.cancel() : askEl.remove();
      const a = 6 + Math.floor(Math.random() * 4), b = 6 + Math.floor(Math.random() * 4); let wrong = 0;
      askEl = el('div', { id: 'duet-ask', class: 'gate', role: 'dialog', 'aria-modal': 'true' }, `<div class="sh"><p style="margin:0 0 4px"><b>${esc(T('leaveH'))}</b></p><p style="margin:0">${esc(T('leaveQ', { h: where }))}</p>` +
        `<label style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:12px"><span data-q>${esc(T('adultQ', { a, b }))}</span><input id="duet-gate" type="text" inputmode="numeric" autocomplete="off" maxlength="3"></label><div class="no" aria-live="polite"></div>` +
        `<div class="row"><button type="button" class="duet-btn g" data-v="0">${esc(T('cancel'))}</button><button type="button" class="duet-btn" data-v="1">${esc(T('goOn'))}</button></div></div>`);
      const box = askEl, inp = box.querySelector('#duet-gate');
      const done = (v) => { if (askEl === box) askEl = null; box.remove(); ok(v); };
      const check = () => { if (+String(inp.value).trim() === a * b) return done(true); inp.value = ''; box.querySelector('.no').textContent = T('adultNo'); if (++wrong >= 3) done(false); else inp.focus(); };
      box.onclick = (e) => { const bt = e.target.closest('button'); if (bt) { if (bt.dataset.v === '1') check(); else done(false); } else if (e.target === box) done(false); };
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); check(); } });
      box.cancel = () => done(false);
      document.body.appendChild(box); inp.focus();
    });
  }
  // grown-ups who skip the check: an admin, or a teacher account the admin made (anyone may say "teacher" at a shared login)
  const grownUp = () => st.role === 'admin' || (st.role === 'teacher' && !/^g\./.test(st.uname || ''));
  const DUET_HOST = /^(duetpower\.in|www\.duetpower\.in|ashutoshduet\.github\.io)$/;
  /** leave the app: DUET's own sites and apps at once; any other site (a link in a lesson, a tap inside a video or 3D
   *  player – the app hands those here) only after the adult check for students */
  async function leave(u) {
    let x; try { x = new URL(u, location.href); } catch (e) { return false; }
    if (!/^(https?|mailto|tel):$/.test(x.protocol)) return false;
    const duet = /^https?:$/.test(x.protocol) && DUET_HOST.test(x.hostname);
    if (!duet && !grownUp() && !(await gate(/^https?:$/.test(x.protocol) ? x.hostname : x.href.replace(/^[a-z]+:/, '')))) return false;
    await call('open', { url: x.href }).catch(() => {});
    return true;
  }

  // the download box on a course page and a lesson page, and "✓ Offline" on each ready lesson
  const route = () => { const m = /^#\/(course|lesson)\/([^/?#]+)/.exec(location.hash); return m ? { kind: m[1], id: decodeURIComponent(m[2]) } : null; };
  let decoT = 0, decoBusy = false;
  async function decorate() {
    render();
    if (!st.uid || decoBusy) return; decoBusy = true;
    try {
      const r = route();
      if (!r) { const b = document.getElementById('duet-dl'); if (b) b.remove(); return; }
      const I = await index().catch(() => null); if (!I) return;
      if (r) {
        const host = document.querySelector('main header .mx-auto') || document.querySelector('main header');
        let box = document.getElementById('duet-dl');
        if (host && (!box || box.parentNode !== host || box.dataset.for !== r.kind + ':' + r.id)) {
          if (box) box.remove();
          box = el('div', { id: 'duet-dl', class: 'duet-box', 'data-for': r.kind + ':' + r.id }); host.appendChild(box); box.dataset.sig = '';
          box.addEventListener('click', boxClick);
        }
        if (box) await fillBox(box, r, I);
      } else { const b = document.getElementById('duet-dl'); if (b) b.remove(); }
      await badges(I);
    } finally { decoBusy = false; }
  }
  function refreshBadges(light) { if (light) { if (!decoT) decoT = setTimeout(() => { decoT = 0; decorate(); }, 400); } else { clearTimeout(decoT); decoT = setTimeout(() => { decoT = 0; decorate(); }, 60); } }
  // the element that holds the lesson's title (the deepest one whose text starts with it) – not the lesson number before it
  function titleEl(a, t) {
    const k = String(t || '').slice(0, 12); let best = null;
    if (k) for (const e of a.querySelectorAll('h2,h3,h4,h5,strong,b,p,span,div')) {
      if (e.closest('.duet-ok')) continue;
      if ((e.textContent || '').trim().startsWith(k) && (!best || best.contains(e))) best = e;
    }
    return best || a;
  }
  async function badges(I) {
    for (const a of document.querySelectorAll('main a[href^="#/lesson/"]')) {
      if (a.classList.contains('btn') || a.closest('header,nav')) continue;
      const id = decodeURIComponent(a.getAttribute('href').slice(9).split(/[/?#]/)[0]); const L = I.lessons[id]; if (!L || !a.textContent.includes(L.t.slice(0, 12))) continue;
      const s = lessonState(L); const has = a.querySelector('.duet-ok');
      if (s.ready && s.all && !has) { const c = el('span', { class: 'duet-ok', title: T('ready') }, '✓ ' + esc(T('offlineChip'))); titleEl(a, L.t).appendChild(c); }
      else if ((!s.ready || !s.all) && has) has.remove();
    }
  }
  const sizeCache = new Map();
  async function fillBox(box, r, I) {
    const lessons = r.kind === 'lesson' ? (I.lessons[r.id] ? [I.lessons[r.id]] : []) : ((I.byId[r.id] || {}).lessons || []);
    if (!lessons.length) { box.remove(); return; }
    const states = []; for (const L of lessons) states.push(lessonState(L));
    const urls = [...new Set(states.flatMap((s) => s.urls))], missing = urls.filter((u) => !st.stored.has(u));
    const readyN = states.filter((s) => s.ready).length;
    const run = lessons.map((L) => st.groups['L:' + L.id]).filter((g) => g && (g.st === 'run' || g.st === 'queued' || g.st === 'wait-wifi'));
    const errs = lessons.map((L) => st.groups['L:' + L.id]).filter((g) => g && g.st === 'err');
    const full = lessons.some((L) => { const g = st.groups['L:' + L.id]; return g && g.st === 'space'; });
    let sig = [r.kind, r.id, urls.length, missing.length, readyN, run.map((g) => g.st + (g.b || 0)).join(), errs.length, full, st.unmetered, st.wifiOnly, st.online, lang()].join('|');
    if (box.dataset.sig === sig) return; box.dataset.sig = sig;
    const course = r.kind === 'course';
    let html = '';
    if (!urls.length) html = `<div class="t"><b>✓ ${esc(T('noMedia'))}</b></div>`;
    else if (!missing.length) html = `<div class="t"><b>✓ ${esc(course ? T('readyN', { a: readyN, b: lessons.length }) : T('ready'))}</b><span class="s">${esc(T('textReady'))}</span></div><button type="button" class="duet-btn g" data-k="del">${esc(T('del'))}</button>`;
    else if (run.length) {
      const b = run.reduce((x, g) => x + (g.b || 0), 0), tb = run.reduce((x, g) => x + (g.tb || 0), 0), n = run.reduce((x, g) => x + (g.n || 0), 0), of = run.reduce((x, g) => x + (g.of || 0), 0);
      const p = tb > 0 ? Math.floor(b * 100 / tb) : of ? Math.floor(n * 100 / of) : 0, wifi = run.some((g) => g.st === 'wait-wifi');
      html = `<div class="t"><b>${esc(wifi ? T('waitWifi') : T('dling', { p }))}</b><span class="s">${esc(course ? T('readyN', { a: readyN, b: lessons.length }) : '')}</span></div>` +
        (wifi ? `<button type="button" class="duet-btn" data-k="data">${esc(T('useData'))}</button>` : '') + `<button type="button" class="duet-btn g" data-k="stop">${esc(T('stop'))}</button><div class="duet-bar2"><i style="width:${p}%"></i></div>`;
    } else {
      const key = missing.slice().sort().join('\n'); let z = sizeCache.get(key);
      html = `<div class="t"><b>${esc(course ? T('dlCourse') : T('dlLesson'))}</b><span class="s" data-size>${z ? esc(T('size', { s: mb(z.b), n: z.n }) + (z.unk ? T('sizeMore') : '')) : esc(st.online ? T('checking') : T('needNet'))}</span>` +
        `${course && readyN ? `<span class="s"> · ${esc(T('readyN', { a: readyN, b: lessons.length }))}</span>` : ''}${errs.length ? `<span class="s"> · ${esc(T('failed', { n: errs.reduce((x, g) => x + (g.failed || 0), 0) }))}</span>` : ''}` +
        `${full ? `<span class="s" data-space style="display:block;color:var(--c-bad,#b3261e)">${esc(T('noSpaceDl'))}</span>` : ''}<span class="s" style="display:block">${esc(T('textReady'))}</span></div>` +
        `<button type="button" class="duet-btn" data-k="get"${st.online ? '' : ' disabled'}>⬇ ${esc(errs.length || full ? T('tryAgain') : course ? T('dlCourse') : T('dlLesson'))}</button>`;
      if (!z && st.online) sizes(missing).then((v) => { sizeCache.set(key, v); const s = box.querySelector('[data-size]'); if (s) s.textContent = T('size', { s: mb(v.b), n: v.n }) + (v.unk ? T('sizeMore') : ''); });
    }
    box.innerHTML = html; box._lessons = lessons;
  }
  async function boxClick(e) {
    const b = e.target.closest('button[data-k]'); if (!b) return;
    const box = e.currentTarget, ls = box._lessons || [], k = b.dataset.k;
    b.disabled = true;
    if (k === 'get') await download(ls, false);
    else if (k === 'data') await download(ls, true);
    else if (k === 'stop') { for (const L of ls) await call('stop', { id: 'L:' + L.id }).catch(() => {}); await refreshStore(); }
    else if (k === 'del') { const t = route() && route().kind === 'course' ? ((await index()).byId[route().id] || {}).t : (ls[0] || {}).t; if (await ask(T('delQ', { t }), T('yes'), T('no'))) await remove(ls.map((L) => 'L:' + L.id)); }
    box.dataset.sig = ''; decorate();
  }

  // the Downloads panel: connection, this lesson / course, what is on the device, settings
  let panelT = 0;
  async function openPanel() { if (panel) return; panel = el('div', { id: 'duet-panel', role: 'dialog', 'aria-modal': 'true', 'aria-label': T('downloadsH') }); document.body.appendChild(panel); panel.addEventListener('click', panelClick); await refreshStore(); await renderPanel(); const f = panel.querySelector('button'); if (f) f.focus(); }
  function closePanel() { if (panel) { panel.remove(); panel = null; } }
  async function renderPanel(light) {
    if (!panel) return;
    if (light) { if (!panelT) panelT = setTimeout(() => { panelT = 0; renderPanel(); }, 500); return; }
    const I = await index().catch(() => null);
    const n = st.pending, r = route();
    let h = `<div class="sh"><h2><span>${esc(T('downloadsH'))}</span><button type="button" class="duet-btn g" data-k="close" aria-label="${esc(T('close'))}">✕</button></h2>`;
    h += `<div class="card"><div class="t"><b>${st.online ? '● ' + esc(T('online')) : '⚡ ' + esc(T('offline'))}</b><div class="s">${esc(T('lastSync', { t: hhmm(st.lastSync) }))}${n ? ' · ' + esc(T('toSend', { n }).replace(/[()]/g, '').trim()) : ''}</div></div><button type="button" class="duet-btn" data-k="sync">${esc(T('syncNow'))}</button></div>`;
    if (I && r) {
      const ls = r.kind === 'lesson' ? [I.lessons[r.id]].filter(Boolean) : ((I.byId[r.id] || {}).lessons || []);
      if (ls.length) {
        const sts = []; for (const L of ls) sts.push(lessonState(L));
        const rd = sts.filter((s) => s.ready).length;
        h += `<h3>${esc(r.kind === 'lesson' ? T('thisLesson') : T('thisCourse'))}</h3><div class="card"><div class="t"><b>${esc(r.kind === 'lesson' ? ls[0].t : (I.byId[r.id] || {}).t)}</b><div class="s">${esc(r.kind === 'course' ? T('readyN', { a: rd, b: ls.length }) : rd ? T('ready') : '')}</div></div>` +
          (rd < ls.length ? `<button type="button" class="duet-btn" data-k="get" data-ids="${esc(ls.map((L) => L.id).join(','))}"${st.online ? '' : ' disabled'}>⬇ ${esc(r.kind === 'lesson' ? T('dlLesson') : T('dlCourse'))}</button>` : '') + `</div>`;
      }
    }
    // on this device, by course
    const byC = {};
    for (const g of Object.values(st.groups)) { const c = (g.data && g.data.c) || '?'; (byC[c] = byC[c] || []).push(g); }
    h += `<h3>${esc(T('mine'))}</h3>`;
    const cs = Object.keys(byC);
    if (!cs.length) h += `<p class="s">${esc(T('none'))}</p>`;
    for (const c of cs) {
      const gs = byC[c], b = gs.reduce((x, g) => x + (g.b || 0), 0), t = (I && I.byId[c] && I.byId[c].t) || c;
      const run = gs.find((g) => g.st === 'run' || g.st === 'queued' || g.st === 'wait-wifi');
      h += `<div class="card"><div class="t"><b>${esc(t)}</b><div class="s">${esc(T('lessons', { n: gs.length }))} · ${esc(mb(b))}${run ? ' · ' + esc(run.st === 'wait-wifi' ? T('waitWifi') : T('queued')) : ''}</div></div><button type="button" class="duet-btn g" data-k="delc" data-c="${esc(c)}">${esc(T('del'))}</button></div>`;
    }
    h += `<div class="s" style="margin:6px 2px 0">${esc(T('storage', { u: mb(st.used || 0), f: mb(st.free || 0) }))}</div>`;
    if (cs.length) h += `<div class="row" style="margin-top:8px"><button type="button" class="duet-btn g" data-k="delall">${esc(T('delAll'))}</button></div>`;
    h += `<h3>${esc(T('settings'))}</h3><label class="sw"><input type="checkbox" data-k="wifi"${st.wifiOnly ? ' checked' : ''}> ${esc(T('wifiOnly'))}</label>`;
    h += `<div class="row z" role="group" aria-label="${esc(T('textSize'))}"><span>${esc(T('textSize'))}:</span>${[100, 115, 130, 150].map((z, i) => `<button type="button" class="duet-btn g" data-k="zoom" data-z="${z}" aria-pressed="${st.zoom === z}" style="font-size:${14 + i * 2}px">A${'+'.repeat(i)}</button>`).join('')}</div>`;
    h += `<p class="s" style="margin-top:14px">${esc(T('privacy'))} · <a href="${esc(PRIVACY)}" data-k="privacy" style="color:inherit;text-decoration:underline">${esc(T('privacyL'))}</a> · v${esc(String(I0.app || ''))}</p></div>`;
    panel.innerHTML = h;
  }
  async function panelClick(e) {
    if (e.target === panel) return closePanel();
    const b = e.target.closest('[data-k]'); if (!b) return;
    const k = b.dataset.k;
    if (k === 'privacy') { e.preventDefault(); return leave(PRIVACY); }
    if (k === 'close') return closePanel();
    if (k === 'sync') { st.online = true; await flush(); await refreshStore(); }
    if (k === 'get') { const I = await index(); await download(b.dataset.ids.split(',').map((x) => I.lessons[x]).filter(Boolean), false); }
    if (k === 'delc') { const I = await index().catch(() => null); const c = b.dataset.c; if (await ask(T('delQ', { t: (I && I.byId[c] && I.byId[c].t) || c }), T('yes'), T('no'))) await remove(Object.values(st.groups).filter((g) => ((g.data && g.data.c) || '?') === c).map((g) => g.id)); }
    if (k === 'delall') { if (await ask(T('delQ', { t: T('mine') }), T('yes'), T('no'))) await remove(Object.keys(st.groups)); }
    if (k === 'wifi') { st.wifiOnly = b.checked; await call('set', { wifiOnly: st.wifiOnly }).catch(() => {}); }
    if (k === 'zoom') { st.zoom = +b.dataset.z; await call('set', { zoom: st.zoom }).catch(() => {}); }
    renderPanel();
  }

  /* ---------------- offline: parts that need the internet ---------------- */
  const NEEDS_NET = /^https?:\/\/([\w-]+\.)*(youtube\.com|youtube-nocookie\.com|youtu\.be|sketchfab\.com|phet\.colorado\.edu|tinkercad\.com)\//i;
  function iframes() {
    for (const f of document.querySelectorAll('iframe')) {
      const src = f.getAttribute('src') || ''; if (!NEEDS_NET.test(src)) continue;
      let ph = f.nextElementSibling && f.nextElementSibling.classList.contains('duet-nonet') ? f.nextElementSibling : null;
      if (!st.online) { if (!ph) { ph = el('div', { class: 'duet-nonet', role: 'note' }, esc(T('needsNet'))); f.after(ph); } f.style.display = 'none'; }
      else if (ph) { ph.remove(); f.style.display = ''; }
    }
  }
  document.addEventListener('error', (e) => {
    const v = e.target; if (!v || (v.tagName !== 'VIDEO' && v.tagName !== 'SOURCE')) return;
    const vid = v.tagName === 'SOURCE' ? v.parentElement : v; if (!vid || st.online) return;
    if (vid.nextElementSibling && vid.nextElementSibling.classList.contains('duet-nonet')) return;
    vid.after(el('div', { class: 'duet-nonet', role: 'note' }, esc(T('vidNot'))));
  }, true);

  /* ---------------- remote control / D-pad (classroom panels, TV boxes) ---------------- */
  const FOCUSABLE = 'a[href],button:not([disabled]),input:not([type=hidden]):not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"]),summary,video[controls]';
  const DIRS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
  function visible(e) { const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return null; const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none') return null; return r; }
  function scope() { return document.getElementById('duet-ask') || document.getElementById('duet-panel') || document.querySelector('.ds-modal,.ds-hand-modal,[role=dialog][aria-modal=true]') || document; }
  function nextFocus(key) {
    const [dx, dy] = DIRS[key], cur = document.activeElement && document.activeElement !== document.body ? document.activeElement : null;
    const all = [...scope().querySelectorAll(FOCUSABLE)].map((e) => [e, visible(e)]).filter(([e, r]) => r && e !== cur);
    const vh = innerHeight, vw = innerWidth;
    if (!cur || !visible(cur)) { const inView = all.filter(([, r]) => r.bottom > 0 && r.top < vh && r.right > 0 && r.left < vw); return (inView[0] || all[0] || [])[0]; }
    const c = cur.getBoundingClientRect(), cx = c.left + c.width / 2, cy = c.top + c.height / 2;
    let best = null, bd = Infinity;
    for (const [e, r] of all) {
      if (cur.contains(e) || e.contains(cur)) continue;
      const ex = r.left + r.width / 2, ey = r.top + r.height / 2;
      const along = dx ? (dx > 0 ? r.left - c.right + 1 : c.left - r.right + 1) : (dy > 0 ? r.top - c.bottom + 1 : c.top - r.bottom + 1);
      const along2 = dx ? (ex - cx) * dx : (ey - cy) * dy;
      if (along < -4 && along2 <= 4) continue;                         // not in that direction
      const cross = dx ? Math.max(0, Math.max(r.top - c.bottom, c.top - r.bottom)) : Math.max(0, Math.max(r.left - c.right, c.left - r.right));
      const d = Math.max(0, along) + cross * 3 + Math.abs(dx ? ey - cy : ex - cx) * 0.1;
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }
  // OK / Enter (a remote's centre key) on something that is not a real button – a quiz option or a tab made of a
  // <div role="radio"> – presses it, unless the page handled the key itself (checked when the key has gone all the way)
  const ACT = '[role=radio],[role=tab],[role=menuitem],[role=menuitemradio],[role=menuitemcheckbox],[role=checkbox],[role=option],[role=switch],[role=button],[role=link],[role=treeitem]';
  const NATIVE = /^(A|BUTTON|INPUT|SELECT|TEXTAREA|SUMMARY|VIDEO|AUDIO|OPTION|LABEL|IFRAME)$/;
  addEventListener('keydown', (e) => {
    if (!(e.key === 'Enter' || e.key === ' ' || e.key === 'Select' || e.keyCode === 23) || e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
    const t = e.target;
    if (!t || t.nodeType !== 1 || NATIVE.test(t.tagName) || t.isContentEditable || !t.matches(ACT) || t.getAttribute('aria-disabled') === 'true') return;
    const after = (ev) => { if (ev !== e) return; if (!e.defaultPrevented) { e.preventDefault(); t.click(); } };
    addEventListener('keydown', after, { once: true });                 // window, bubbling: the very last to see the key
    setTimeout(() => removeEventListener('keydown', after), 0);         // someone stopped the key: the page handled it
  }, true);
  addEventListener('keydown', (e) => {
    if (!(e.key in DIRS) || e.altKey || e.ctrlKey || e.metaKey) return;
    const t = e.target;
    // a video or audio player with the focus: left / right seek in it (up / down still move on)
    if (t && (t.tagName === 'VIDEO' || t.tagName === 'AUDIO') && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) return;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) && !/^(checkbox|radio|button|submit)$/.test(t.type || '') || t.closest && t.closest('canvas,[role=slider],[role=application],.cm-editor,.monaco-editor'))) return;
    const n = nextFocus(e.key);
    if (!n) return;                                                     // nothing that way: the page scrolls as usual
    e.preventDefault(); document.documentElement.classList.add('duet-dpad');
    n.focus({ preventScroll: true }); n.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, true);
  addEventListener('pointerdown', () => document.documentElement.classList.remove('duet-dpad'), true);

  /* ---------------- Android back: panels and pop-ups first ---------------- */
  function backPress() {
    if (askEl) { askEl.cancel(); return true; }
    if (panel) { closePanel(); return true; }
    const m = document.querySelector('.ds-modal,.ds-hand-modal,[role=dialog][aria-modal=true]');
    if (m) { const x = m.querySelector('[data-act="close"],[data-x],button[aria-label*="lose"],button[aria-label*="बंद"]'); if (x) x.click(); else document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); return true; }
    const sr = document.querySelector('.ds-view,#ds-view'); if (sr) { const x = sr.querySelector('[data-act="close"]'); if (x) { x.click(); return true; } }
    return false;
  }

  /* ---------------- files to the device, printing, links ---------------- */
  const MAX_BLOB = 10e6;      // a file the page makes itself (a report) goes through the bridge: at most 10 MB
  function b64(blob) { return new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = () => no(r.error); r.readAsDataURL(blob); }); }
  function saved(res, fn) {
    if (res && res.ok) toast(T('saved', { name: res.name || fn }), res.uri ? { label: T('open'), fn: () => call('openFile', { uri: res.uri }) } : null);
    else if (res && res.err === 'cancel') { /* the person closed "save as" */ }
    else toast(res && res.err === 'space' ? T('noSpace') : res && res.err === 'big' ? T('tooBig') : res && res.err === 'offline' ? T('needNet') : T('saveFail'));
  }
  /** a file to the device's Downloads: a file of the LMS is fetched and written by the app itself (with this session's
   *  sign-in, streamed – any size, never through the page's memory); a file the page made (blob:, data:) is passed over
   *  when it is small enough; another site's file is a way out of the app like a link */
  async function saveLink(a) {
    const href = a.href, dl = a.getAttribute('download') || '';
    let x; try { x = new URL(href, location.href); } catch (e) { toast(T('saveFail')); return; }
    if (x.protocol === 'https:' && x.origin === location.origin) { x.hash = ''; saved(await call('saveUrl', { url: x.href, name: dl }).catch(() => null), dl); return; }
    if (x.protocol === 'blob:' || x.protocol === 'data:') {
      try {
        const blob = await (await ofetch(href)).blob();
        if (blob.size > MAX_BLOB) { toast(T('tooBig')); return; }
        const fn = dl || 'DUET-STEM-file';
        saved(await call('save', { name: fn, mime: blob.type || '', b64: await b64(blob) }).catch(() => null), fn);
      } catch (e) { toast(T('saveFail')); }
      return;
    }
    leave(x.href);
  }
  /** a PDF, photo or video of the LMS opened with a tap: the phone's viewer shows it (from the device when downloaded) */
  async function openLmsFile(u) {
    let x; try { x = new URL(u, location.href); } catch (e) { return; }
    x.hash = '';
    const r = await call('openUrl', { url: x.href }).catch(() => null);
    if (!r || !r.ok) toast(r && r.err === 'offline' ? T('needNet') : r && r.err === 'space' ? T('noSpace') : T('noApp'));
  }
  // a file of the LMS that is not a page (as LmsCore.isLmsFile): lesson media, or a document by its type
  const LMS_FILE = /\.(pdf|zip|csv|txt|xlsx?|docx?|pptx?|sb3|ino|py|mp4|m4v|webm|mp3|ogg|wav|m4a|jpe?g|png|webp|gif|svg|glb|gltf)$/i;
  const isLmsFile = (x) => { const base = new URL(LMS).pathname; if (x.origin !== location.origin || !x.pathname.startsWith(base)) return false; const r = x.pathname.slice(base.length); return !/^(api|assets|js|content)\//.test(r) && (/^media\//.test(r) || LMS_FILE.test(r)); };
  // every "download" link, also one a script makes and clicks without putting it on the page
  const aclick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (this.hasAttribute('download') && /^(blob:|data:|https?:)/.test(this.href)) { saveLink(this); return; }
    return aclick.call(this);
  };
  const isLms = (u) => { try { const x = new URL(u, location.href); return x.origin === location.origin && x.pathname.startsWith(new URL(LMS).pathname) && !/\/api\//.test(x.pathname) && !isLmsFile(x); } catch (e) { return false; } };
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button) return;
    const a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
    const href = a.getAttribute('href') || '';
    if (/^(javascript:|#)/i.test(href)) return;
    if (/^(mailto:|tel:)/i.test(href)) { e.preventDefault(); leave(href); return; }
    if (a.hasAttribute('download')) { e.preventDefault(); saveLink(a); return; }
    let x = null; try { x = new URL(a.href); } catch (err) { /* odd link */ }
    if (x && isLmsFile(x)) { e.preventDefault(); openLmsFile(x.href); return; }
    const same = !!x && x.origin === location.origin && x.pathname.startsWith(new URL(LMS).pathname);
    if (!same) { e.preventDefault(); if (x) leave(x.href); return; }
    if (a.target && a.target !== '_self') { e.preventDefault(); location.href = a.href; }
  }, false);
  const wopen = window.open;
  window.open = function (u, t, f) {
    try {
      if (u) {
        const x = new URL(u, location.href);
        if (isLmsFile(x)) { openLmsFile(x.href); return null; }
        if (!isLms(x.href)) { leave(x.href); return null; }
        location.href = x.href; return window;
      }
    } catch (e) { /* fall back */ }
    return wopen.call(window, u, t, f);
  };
  window.print = function () { call('print', { title: document.title }).catch(() => {}); };

  /* ---------------- start ---------------- */
  // the app's toasts and the "hand in" chooser speak the LMS language (Hinglish too): the words go to the app now, and
  // again whenever the LMS changes its language (it sets <html lang>) – the app keeps them for its next start
  let wordsSent = '';
  const sendWords = () => {
    const l = lang(); if (l === wordsSent) return; wordsSent = l;
    const w = {}; for (const k of ['nBack', 'nChoose', 'nNoBrowser', 'nNoApp', 'nSaved', 'nNotSaved']) w[k] = T(k);
    call('set', { lang: l, words: w }).catch(() => { wordsSent = ''; });
  };
  sendWords();
  new MutationObserver(sendWords).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  addEventListener('storage', (e) => { if (e.key === 'duetlms.lang' || e.key === null) sendWords(); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
  new MutationObserver(() => iframes()).observe(document.documentElement, { childList: true, subtree: true });
  addEventListener('online', () => { if (info().online !== false) { st.online = true; render(); soon(flush, 500); } });
  addEventListener('hashchange', render);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && st.pending) soon(flush, 800); });
  setInterval(() => { if (st.pending && !st.flushing && (st.online || info().online)) flush(); }, 45000);
  // for the app's own checks and the tests
  DuetApp._state = () => ({ online: st.online, uid: st.uid, role: st.role, pending: st.pending, lastSync: st.lastSync, needLogin: st.needLogin, flushing: st.flushing });
  DuetApp._flush = flush;
  // from the app: a file the LMS sent as a download (saved by the app with this session's sign-in), a PDF / photo of
  // the LMS opened as a page, and a way out of the app (a frame of another site, a link no part of the page handled)
  DuetApp._download = (u) => { try { const x = new URL(u, location.href); if (x.origin === location.origin) saveLink({ href: x.href, getAttribute: () => null }); else leave(x.href); } catch (e) { /* not an address */ } };
  DuetApp._file = (u) => { openLmsFile(u); };
  DuetApp._out = (u) => { leave(u); };
  DuetApp._mediaOf = async (id) => { const I = await index(); return I.lessons[id] ? mediaOf(I.lessons[id]) : []; };
  DuetApp._store = () => refreshStore().then(() => ({ stored: [...st.stored], groups: st.groups, used: st.used }));
})();
