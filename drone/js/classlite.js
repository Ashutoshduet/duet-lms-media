// The live class in the apps without quizzes: Space Lab, Drone Simulator and Robotics Lab 360 (master copy here; the
// pre-commit hook copies it to space/js, drone/js and robotics/js). The link is classnet.js; this is what the student
// sees: the 👥 Class button, joining with the class code and roll number (on the screen, or on a keypad in the headset),
// the raised hand, "eyes on your teacher", the teacher's messages, "open this app" prompts and the student's results.
// No import of three.js: an app that has a headset view passes its own THREE (and renderer, scene, camera).
//
// ad: { app, lang(): 'en'|'hi'|'hg'|…, setLang(l)?, mount?: element for the button, status(): { act, step, of, state, mode },
//       open(id): bool, freeze(on)?, dirty()?, relay?: bool | () => bool (asked before every relay request), THREE?, renderer?, scene?, camera?, titleOf?(id) }
// In the headset the app draws the class page on its own panel: drawVR(ctx, x, y, w, h) gives the buttons it drew
// ({ id, x, y, w, h }); a press on one goes to vrPress(id). The app calls frame(dt) every frame and done(r) when the
// student finishes something (r: { id, title, steps, done, ok, secs, stars? }).
import { ClassLink, cstore, cleanRoll, cleanCode, APP_NAMES, APPS, relay, RELAY_ONLY } from './classnet.js';

const FONT = '"Noto Sans Devanagari", "Noto Sans", "IBM Plex Sans", system-ui, sans-serif';
const W = {
  cls: { en: 'Class', hi: 'क्लास', hg: 'Class' },
  join: { en: 'Join your class', hi: 'अपनी क्लास से जुड़िए', hg: 'Apni class se judiye' },
  joinSub: { en: 'Your teacher opens the class page and tells you the 4-digit class code.', hi: 'टीचर क्लास पेज खोलकर आपको 4 अंकों का क्लास कोड बताएँगे।', hg: 'Teacher class page kholkar aapko 4 digit ka class code batayenge.' },
  code: { en: 'Class code', hi: 'क्लास कोड', hg: 'Class code' },
  roll: { en: 'Roll number', hi: 'रोल नंबर', hg: 'Roll number' },
  rollHow: { en: 'Only your roll number is sent: your teacher sees your name on their own screen.', hi: 'सिर्फ़ आपका रोल नंबर जाता है: आपका नाम टीचर अपनी स्क्रीन पर देखते हैं।', hg: 'Sirf aapka roll number jaata hai: aapka naam teacher apni screen par dekhte hain.' },
  joinBtn: { en: 'Join', hi: 'जुड़िए', hg: 'Join karo' }, next: { en: 'Next', hi: 'आगे', hg: 'Aage' },
  cancel: { en: 'Cancel', hi: 'रद्द करें', hg: 'Cancel' }, close: { en: 'Close', hi: 'बंद करें', hg: 'Band karo' }, back: { en: 'Back', hi: 'पीछे', hg: 'Back' },
  privacy: { en: 'The app talks to your teacher’s screen over the school Wi-Fi (if the network blocks that, through the DUET STEM relay: only the roll number and what you are doing). Your results are also kept on this device.', hi: 'ऐप स्कूल के Wi-Fi से आपके टीचर की स्क्रीन से बात करता है (नेटवर्क रोके तो DUET STEM रिले से: सिर्फ़ रोल नंबर और आप क्या कर रहे हैं)। आपके नतीजे इस डिवाइस पर भी रखे जाते हैं।', hg: 'App school ke Wi-Fi se aapke teacher ki screen se baat karta hai (network roke to DUET STEM relay se: sirf roll number aur aap kya kar rahe ho). Aapke results is device par bhi rakhe jaate hain.' },
  on: { en: 'Connected to your teacher', hi: 'टीचर से जुड़े हैं', hg: 'Teacher se connected' },
  connecting: { en: 'Connecting…', hi: 'जुड़ रहे हैं…', hg: 'Connect ho raha hai…' },
  lost: { en: 'Not connected. Trying again…', hi: 'जुड़े नहीं हैं। फिर कोशिश कर रहे हैं…', hg: 'Connected nahi. Phir try kar rahe hain…' },
  nocode: { en: 'No class is open with this code. Check the code, or ask your teacher to open the class page.', hi: 'इस कोड की कोई क्लास खुली नहीं है। कोड जाँचिए, या टीचर से क्लास पेज खोलने को कहिए।', hg: 'Is code ki koi class khuli nahi hai. Code check kariye, ya teacher se class page kholne ko kahiye.' },
  offline: { en: 'Cannot reach the internet. Trying again…', hi: 'इंटरनेट नहीं मिल रहा। फिर कोशिश कर रहे हैं…', hg: 'Internet nahi mil raha. Phir try kar rahe hain…' },
  slow: { en: 'Your teacher’s screen is not answering. Trying again…', hi: 'टीचर की स्क्रीन जवाब नहीं दे रही। फिर कोशिश कर रहे हैं…', hg: 'Teacher ki screen jawab nahi de rahi. Phir try kar rahe hain…' },
  locked: { en: 'Your teacher has closed joining for now.', hi: 'टीचर ने अभी जुड़ना बंद किया है।', hg: 'Teacher ne abhi judna band kiya hai.' },
  replaced: { en: 'Another device joined with your roll number, so this one left the class.', hi: 'आपके रोल नंबर से दूसरा डिवाइस जुड़ गया, इसलिए यह क्लास से हट गया।', hg: 'Aapke roll number se doosra device jud gaya, isliye ye class se hat gaya.' },
  badroll: { en: 'Type your roll number (digits, like 12 or 8B-12).', hi: 'अपना रोल नंबर लिखिए (अंक, जैसे 12 या 8B-12)।', hg: 'Apna roll number likhiye (digits, jaise 12 ya 8B-12).' },
  badcode: { en: 'The class code has 4 digits.', hi: 'क्लास कोड 4 अंकों का होता है।', hg: 'Class code 4 digits ka hota hai.' },
  privacyRelay: { en: 'The app talks to your teacher’s screen through the DUET STEM relay on duetpower.in: only the roll number and what you are doing (no names, no pictures; it forgets the class within hours). Your results are also kept on this device.', hi: 'ऐप duetpower.in पर DUET STEM रिले से आपके टीचर की स्क्रीन से बात करता है: सिर्फ़ रोल नंबर और आप क्या कर रहे हैं (कोई नाम नहीं, कोई तस्वीर नहीं; रिले कुछ घंटों में क्लास भूल जाता है)। आपके नतीजे इस डिवाइस पर भी रखे जाते हैं।', hg: 'App duetpower.in par DUET STEM relay se aapke teacher ki screen se baat karta hai: sirf roll number aur aap kya kar rahe ho (koi naam nahi, koi picture nahi; relay kuch ghanton mein class bhool jaata hai). Aapke results is device par bhi rakhe jaate hain.' },
  privacyP2P: { en: 'The app talks straight to your teacher’s screen over the school Wi-Fi (only the roll number and what you are doing; no server keeps it). Your results are also kept on this device.', hi: 'ऐप स्कूल के Wi-Fi से सीधे आपके टीचर की स्क्रीन से बात करता है (सिर्फ़ रोल नंबर और आप क्या कर रहे हैं; कोई सर्वर इसे नहीं रखता)। आपके नतीजे इस डिवाइस पर भी रखे जाते हैं।', hg: 'App school ke Wi-Fi se seedha aapke teacher ki screen se baat karta hai (sirf roll number aur aap kya kar rahe ho; koi server ise nahi rakhta). Aapke results is device par bhi rakhe jaate hain.' },
  relay: { en: 'through the DUET STEM relay', hi: 'DUET STEM रिले से', hg: 'DUET STEM relay se' },
  hand: { en: 'Raise hand', hi: 'हाथ उठाइए', hg: 'Haath uthao' }, handDown: { en: 'Lower hand', hi: 'हाथ नीचे', hg: 'Haath neeche' },
  handUp: { en: 'Your hand is up. Your teacher can see it.', hi: 'आपका हाथ उठा है। टीचर इसे देख सकते हैं।', hg: 'Aapka haath utha hai. Teacher ise dekh sakte hain.' },
  results: { en: 'My results', hi: 'मेरे नतीजे', hg: 'Mere results' },
  noResults: { en: 'No results yet. Finish a lesson, a mission or a game.', hi: 'अभी कोई नतीजा नहीं। कोई पाठ, मिशन या खेल पूरा कीजिए।', hg: 'Abhi koi result nahi. Koi lesson, mission ya game poora kijiye.' },
  leave: { en: 'Leave class', hi: 'क्लास छोड़िए', hg: 'Class chhodiye' },
  sentT: { en: 'sent to your teacher', hi: 'टीचर को भेजा गया', hg: 'teacher ko bheja gaya' }, keptT: { en: 'kept on this device', hi: 'इस डिवाइस पर रखा है', hg: 'is device par rakha hai' },
  eyes: { en: 'Eyes on your teacher', hi: 'टीचर की ओर देखिए', hg: 'Teacher ki taraf dekhiye' },
  eyesSub: { en: 'Your teacher has paused the class. Take off the headset or look up and listen.', hi: 'टीचर ने क्लास रोकी है। हेडसेट उतारिए या ऊपर देखकर सुनिए।', hg: 'Teacher ne class roki hai. Headset utaariye ya upar dekhkar suniye.' },
  fromT: { en: 'Message from your teacher', hi: 'टीचर का संदेश', hg: 'Teacher ka message' },
  ended: { en: 'Your teacher has ended the class.', hi: 'टीचर ने क्लास ख़त्म कर दी है।', hg: 'Teacher ne class khatam kar di hai.' },
  opened: { en: 'Your teacher opened: {t}', hi: 'टीचर ने खोला: {t}', hg: 'Teacher ne khola: {t}' },
  goapp: { en: 'Your teacher has opened {a}: {t}. Open the {a} app to join in.', hi: 'टीचर ने {a} खोला है: {t}। साथ आने के लिए {a} ऐप खोलिए।', hg: 'Teacher ne {a} khola hai: {t}. Saath aane ke liye {a} app kholiye.' },
  goapp0: { en: 'Your teacher has opened {a}. Open the {a} app to join in.', hi: 'टीचर ने {a} खोला है। साथ आने के लिए {a} ऐप खोलिए।', hg: 'Teacher ne {a} khola hai. Saath aane ke liye {a} app kholiye.' },
  goappVR: { en: 'Press the Meta button, open {a} from your Library and join with the same code.', hi: 'Meta बटन दबाइए, लाइब्रेरी से {a} खोलिए और इसी कोड से जुड़िए।', hg: 'Meta button dabaiye, Library se {a} kholiye aur isi code se judiye.' },
  openApp: { en: 'Open {a}', hi: '{a} खोलिए', hg: '{a} kholiye' },
  cantOpen: { en: 'Your teacher opened something this app cannot open here.', hi: 'टीचर ने कुछ ऐसा खोला जो यह ऐप यहाँ नहीं खोल सकता।', hg: 'Teacher ne kuch aisa khola jo ye app yahan nahi khol sakta.' },
  soon: { en: 'Next activity in {n} min', hi: '{n} मिनट में अगली गतिविधि', hg: '{n} minute mein agli activity' },
  lead: { en: 'Your teacher is leading: follow along', hi: 'टीचर आगे ले जा रहे हैं: साथ चलिए', hg: 'Teacher aage le ja rahe hain: saath chaliye' },
  leadStep: { en: 'Your teacher is showing step {n}', hi: 'टीचर क़दम {n} दिखा रहे हैं', hg: 'Teacher step {n} dikha rahe hain' },
  leadEnd: { en: 'You can go on by yourself now.', hi: 'अब आप ख़ुद आगे बढ़ सकते हैं।', hg: 'Ab aap khud aage badh sakte hain.' },
  nudge: { en: 'Your teacher is asking you to come back to the class activity.', hi: 'टीचर आपको क्लास की गतिविधि पर वापस बुला रहे हैं।', hg: 'Teacher aapko class ki activity par wapas bula rahe hain.' },
  noQuiz: { en: 'Your teacher started a quiz: it runs in Science Lab, Maths Lab and Human Body.', hi: 'टीचर ने क्विज़ शुरू किया: यह साइंस लैब, मैथ्स लैब और ह्यूमन बॉडी में चलता है।', hg: 'Teacher ne quiz shuru kiya: ye Science Lab, Maths Lab aur Human Body mein chalta hai.' },
  done: { en: 'done', hi: 'पूरा', hg: 'poora' },
};
// a JPEG under 16 000 characters: PeerJS (1.5) drops a JSON message of 16 300 bytes or more ("message too big"). A big,
// busy picture (the classroom board's 640×360) that does not fit even at low quality is sent smaller.
// The board's bigger picture: WebP first where the browser makes it (Chromium, Meta Quest Browser: about a third smaller);
// when a busy view does not fit even so, the next pictures skip it for a while (no time spent on a picture that is not sent).
const WEBP = { miss: 0, n: 0 };
const smallJpeg = (cv) => {
  if (cv.width >= 600 && (WEBP.miss < 2 || ++WEBP.n % 12 === 0)) {
    for (const q of [0.55, 0.35]) { const d = cv.toDataURL('image/webp', q); if (d.startsWith('data:image/webp') && d.length < 16000) { WEBP.miss = 0; return d; } }
    WEBP.miss++;
  }
  for (const q of [0.62, 0.45, 0.3, 0.2]) { const d = cv.toDataURL('image/jpeg', q); if (d.length < 16000) return d; }
  if (cv.width < 400) return null; const c2 = document.createElement('canvas'); c2.width = Math.round(cv.width * 0.75); c2.height = Math.round(cv.height * 0.75);
  c2.getContext('2d').drawImage(cv, 0, 0, c2.width, c2.height); for (const q of [0.45, 0.3, 0.2]) { const d = c2.toDataURL('image/jpeg', q); if (d.length < 16000) return d; } return null;
};
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const tx = (o, L) => (o && (o[L] || o.en)) || '';
// two soft notes, so a student whose eyes are elsewhere hears the teacher's call (Build 23)
export function chime() { try { const a = new AudioContext(), g = a.createGain(); g.gain.value = 0.07; g.connect(a.destination); [660, 880].forEach((f, i) => { const o = a.createOscillator(); o.frequency.value = f; o.connect(g); o.start(a.currentTime + i * 0.18); o.stop(a.currentTime + i * 0.18 + 0.16); }); setTimeout(() => a.close(), 900); } catch (e) { /* no sound here */ } }
const HEADSET = typeof navigator !== 'undefined' && /OculusBrowser|Quest|Pico|Vive|Wolvic/i.test(navigator.userAgent || '');
// the apps' own web addresses (same site), for "open the other app" on a screen; in a headset the student opens it from the Library
const APP_URL = { science: '../science/', maths: '../maths/', body: '../body/', space: '../space/', drone: '../drone/', robotics: '../robotics/' };

const CSS = `
.dq-chip{display:inline-flex;align-items:center;gap:6px;min-height:34px;padding:0 12px;border-radius:10px;border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.08);color:#f3eee6;font:600 14px/1 ${FONT};cursor:pointer;white-space:nowrap}
.dq-chip:hover{background:rgba(255,255,255,.16)}.dq-chip i{width:9px;height:9px;border-radius:50%;background:#7a8290;display:inline-block}
.dq-chip.on i{background:#6fd16f}.dq-chip.connecting i,.dq-chip.lost i{background:#f0a65a}.dq-chip.hand{background:#f0a65a;color:#14100a}
.dq-chip.float{position:fixed;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:8000;min-height:42px;background:rgba(14,18,26,.92);box-shadow:0 6px 20px rgba(0,0,0,.35)}
.dq-modal{position:fixed;inset:0;z-index:9000;background:rgba(5,8,12,.62);display:flex;align-items:center;justify-content:center;padding:16px;backdrop-filter:blur(3px)}
.dq-card{background:#141922;color:#f3eee6;border:1px solid rgba(255,255,255,.14);border-radius:18px;max-width:560px;width:100%;max-height:calc(100vh - 32px);overflow:auto;padding:22px 22px 18px;box-shadow:0 24px 70px rgba(0,0,0,.55);font:16px/1.5 ${FONT};box-sizing:border-box;text-align:left}
.dq-card h2{margin:0 0 4px;font-size:22px;color:#f3eee6}.dq-card p{margin:6px 0}.dq-card .sub{color:#b9c0cc}
.dq-card label{display:block;margin:12px 0 0;font-weight:600;font-size:14px;color:#c9d0db}
.dq-card input{display:block;width:100%;box-sizing:border-box;margin-top:5px;height:48px;border-radius:10px;border:1px solid rgba(255,255,255,.22);background:#0b0f17;color:#fff;font:600 20px ${FONT};padding:0 12px}
.dq-card input.code{letter-spacing:.3em;font-size:26px;text-align:center}
.dq-row{display:flex;gap:10px;flex-wrap:wrap;margin-top:16px}.dq-row button,.dq-row a{flex:1 1 auto;min-height:48px;border-radius:12px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.08);color:#f3eee6;font:600 16px ${FONT};padding:8px 14px;cursor:pointer;text-align:center;text-decoration:none;display:inline-flex;align-items:center;justify-content:center}
.dq-row .pri{background:#7fd1ff;color:#0b1520;border-color:#7fd1ff}.dq-row .warn{background:#f0a65a;color:#14100a;border-color:#f0a65a}
.dq-err{color:#ff9b8a;min-height:1.4em;margin-top:8px;font-weight:600}.dq-small{font-size:13px;color:#9aa3b0}
.dq-st{display:flex;align-items:center;gap:8px;font-weight:600}.dq-st i{width:11px;height:11px;border-radius:50%;background:#7a8290;flex:none}.dq-st.on i{background:#6fd16f}.dq-st.connecting i,.dq-st.lost i{background:#f0a65a}
.dq-list{list-style:none;padding:0;margin:8px 0}.dq-list li{padding:9px 0;border-top:1px solid rgba(255,255,255,.1)}.dq-list small{color:#9aa3b0}
.dq-freeze{position:fixed;inset:0;z-index:9500;background:rgba(6,9,14,.95);display:flex;flex-direction:column;align-items:center;justify-content:center;color:#f3eee6;text-align:center;font:600 18px/1.5 ${FONT};padding:24px}
.dq-freeze h1{font-size:40px;margin:10px 0;color:#f3eee6}.dq-freeze .e{font-size:64px}
.dq-msg{position:fixed;left:50%;top:70px;transform:translateX(-50%);z-index:9400;width:max-content;max-width:min(560px,calc(100vw - 32px));box-sizing:border-box;background:#1d2633;border:2px solid #7fd1ff;color:#f3eee6;border-radius:14px;padding:12px 16px;font:600 16px/1.45 ${FONT};box-shadow:0 12px 40px rgba(0,0,0,.45)}
.dq-msg small{display:block;color:#7fd1ff;font-size:12px;text-transform:uppercase;letter-spacing:.06em}.dq-msg a{color:#7fd1ff;font-weight:800;margin-left:6px}
.dq-lead{position:fixed;left:50%;bottom:calc(14px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:9300;background:#2a1d0c;border:2px solid #f0a65a;color:#ffe3c2;border-radius:999px;padding:8px 18px;font:700 15px/1.3 ${FONT};box-shadow:0 8px 30px rgba(0,0,0,.45);max-width:calc(100vw - 32px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none}
@media (max-width:520px){.dq-card{padding:16px}.dq-freeze h1{font-size:30px}}
`;

export class ClassLite {
  constructor(ad) {
    this.ad = ad; this.page = null; this.vrPage = null; this.keypad = null; this.note = null; this.prompt = null;
    this.link = new ClassLink({ app: ad.app, relay: typeof ad.relay === 'function' ? ad.relay : ad.relay !== false, lang: () => this.L(), status: () => this.status(), command: (m) => this.onCommand(m),
      snap: (w, h) => this.snap(w, h), changed: () => this.refresh() });
    if (typeof document === 'undefined') return;
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    this.chip = document.createElement('button'); this.chip.type = 'button'; this.chip.className = 'dq-chip'; this.chip.dataset.classchip = '1';
    this.chip.onclick = () => this.openPage(this.link.inClass ? 'class' : 'join');
    if (ad.mount && ad.mountEnd) ad.mount.appendChild(this.chip); else if (ad.mount) ad.mount.insertBefore(this.chip, ad.mount.firstChild); else { this.chip.classList.add('float'); (document.body || document.documentElement).appendChild(this.chip); }
    this.renderChip();
  }
  L() { let l = ''; try { l = this.ad.lang && this.ad.lang(); } catch (e) {} if (!W.cls[l]) l = cstore.get('lang', '') || 'en'; return W.cls[l] ? l : 'en'; }
  t(k) { return tx(W[k], this.L()); }
  get xr() { const r = this.ad.renderer; return !!(r && r.xr && r.xr.isPresenting) || !!(this.ad.inVR && this.ad.inVR()); }
  status() {
    let s = {}; try { s = (this.ad.status && this.ad.status()) || {}; } catch (e) {}
    s.vr = this.xr; s.lang = this.L(); if (this.lead) s.lead = 1; return s; // (lead: following the teacher – Build 23, direct link only)
  }
  refresh() { this.renderChip(); if (this.page) this.renderPage(); this.renderFreeze(); this.dirty(); }
  dirty() { try { this.ad.dirty && this.ad.dirty(); } catch (e) {} }
  statusText() {
    const k = this.link; if (k.state === 'on') return this.t('on') + (k.via === 'relay' ? ` (${this.t('relay')})` : '') + (k.className ? ` · ${k.className}` : '');
    if (k.state === 'connecting') return this.t('connecting'); return k.err && W[k.err] ? this.t(k.err) : this.t('lost');
  }
  chipLabel() { const k = this.link; return k.inClass ? `${k.help ? '✋ ' : k.state === 'on' ? '● ' : '○ '}${this.t('cls')} ${k.code}` : `👥 ${this.t('cls')}`; }
  renderChip() {
    if (!this.chip) return; const k = this.link; this.chip.className = `dq-chip ${k.state}${k.help ? ' hand' : ''}${this.ad.mount ? '' : ' float'}`;
    this.chip.innerHTML = k.inClass ? `<i></i>${k.help ? '✋ ' : ''}${esc(this.t('cls'))} ${esc(k.code)}` : `👥 ${esc(this.t('cls'))}`;
    this.chip.title = k.inClass ? this.statusText() : this.t('join');
  }
  // ------------------------------------------------------------ the teacher's commands
  onCommand(m) {
    const L = this.L();
    if (m.do === 'freeze') { this.ad.freeze && this.ad.freeze(true); }
    else if (m.do === 'unfreeze') { this.ad.freeze && this.ad.freeze(false); }
    else if (m.do === 'open' && m.id) {
      let ok = false; try { ok = this.ad.open && this.ad.open(m.id) !== false; } catch (e) { ok = false; }
      const ti = (this.ad.titleOf && this.ad.titleOf(m.id)) || m.title || m.id;
      this.say(ok ? this.t('opened').replace('{t}', ti) : this.t('cantOpen'), ok ? '📤' : '⚠', true);
    }
    else if (m.do === 'goapp' && APPS.includes(m.app)) { // (only our six apps: never a name that is not one)
      const an = tx(APP_NAMES[m.app], L) || m.app; const ti = String(m.title || '').slice(0, 80);
      this.prompt = { app: m.app, text: this.t(m.title ? 'goapp' : 'goapp0').split('{a}').join(an).replace('{t}', ti), at: Date.now() }; // (through the relay no title comes)
      this.say(this.prompt.text + (this.xr || HEADSET ? ' ' + this.t('goappVR').split('{a}').join(an) : ''), '📲', true, !this.xr && !HEADSET ? m.app : null);
    }
    else if (m.do === 'quiz') this.say(this.t('noQuiz'), 'ℹ', true);
    else if (m.do === 'follow') this.follow(m); else if (m.do === 'unfollow') this.unfollow();
    else if (m.do === 'nudge') { this.say(this.t('nudge'), '👋', true); chime(); } // (Build 23: "Bring back" for a student in the right place but idle or away)
    else if (m.do === 'soon') this.say(this.t('soon').replace('{n}', String(Math.max(1, Math.min(60, Math.round((+m.s || 60) / 60))))), '⏱', true); // (Build 23: the teacher's Period Plan moves on soon)
    else if (m.do === 'lang' && m.l) { if (W.cls[m.l]) cstore.set('lang', m.l); this.ad.setLang && this.ad.setLang(m.l); }
    else if (m.do === 'msg') this.say(this.link.msg ? this.link.msg.text : '', '💬', true);
    else if (m.do === 'ended') { this.say(this.t('ended'), '👋'); this.ad.freeze && this.ad.freeze(false); if (this.page === 'class') this.closePage(); if (this.vrPage === 'class') this.vrPage = null; if (this.lead) { this.lead = null; try { this.ad.point && this.ad.point(null); } catch (e) {} this.renderLead(); } }
    this.refresh();
  }
  // ------------------------------------------------------------ Build 23: the teacher leads the class ("Lead the way")
  // follow: { app, id, step?, pt? } – the same activity, the same step (an app that can go to a step: ad.goStep), the same
  // place or part (ad.point); a bar says the teacher is leading until "unfollow" gives the student the controls back
  follow(m) {
    if (!APPS.includes(m.app) || !m.id) return; let cur = ''; try { cur = (this.ad.status && this.ad.status() || {}).act || ''; } catch (e) {}
    let ok = true; if (cur !== m.id) { try { ok = this.ad.open && this.ad.open(m.id) !== false; } catch (e) { ok = false; } }
    const st = Number.isInteger(m.step) && m.step >= 0 ? m.step : null;
    if (ok && st != null && this.ad.goStep) setTimeout(() => { try { this.ad.goStep(st); } catch (e) {} }, cur !== m.id ? 900 : 0);
    if (ok && m.pt && this.ad.point) setTimeout(() => { try { this.ad.point(String(m.pt).slice(0, 80)); } catch (e) {} }, cur !== m.id ? 900 : 0);
    this.lead = ok ? { id: m.id, step: st, at: Date.now() } : null;
    this.say(ok ? (st != null ? this.t('leadStep').replace('{n}', String(st + 1)) : this.t('lead')) : this.t('cantOpen'), ok ? '🧭' : '⚠', true); this.renderLead(); this.link.tick(true);
  }
  unfollow() { if (!this.lead) return; this.lead = null; try { this.ad.point && this.ad.point(null); } catch (e) {} this.say(this.t('leadEnd'), '🧭', true); this.renderLead(); this.link.tick(true); }
  renderLead() {
    if (typeof document === 'undefined') return; let el = document.querySelector('.dq-lead');
    if (!this.lead) { if (el) el.remove(); return; } if (!el) { el = document.createElement('div'); el.className = 'dq-lead'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.textContent = '🧭 ' + (this.lead.step != null ? this.t('leadStep').replace('{n}', String(this.lead.step + 1)) : this.t('lead'));
  }
  // a message: a banner on the screen; in the headset a card in front of the eyes for a few seconds
  say(text, icon = '💬', fromTeacher = false, appLink = null) {
    if (!text) return; const ms = fromTeacher ? 14000 : 7000; this.note = { text, icon, from: fromTeacher, until: performance.now() + ms };
    if (typeof document === 'undefined') return;
    let el = document.querySelector('.dq-msg'); if (!el) { el = document.createElement('div'); el.className = 'dq-msg'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    if (appLink && !APPS.includes(appLink)) appLink = null; const an = appLink ? tx(APP_NAMES[appLink], this.L()) : '';
    el.innerHTML = `${fromTeacher ? `<small>${esc(this.t('fromT'))}</small>` : ''}${esc(icon)} ${esc(text)}${appLink && !RELAY_ONLY() ? `<a href="${esc(APP_URL[appLink])}">${esc(this.t('openApp').replace('{a}', an))} ›</a>` : ''}`; el.style.display = '';
    clearTimeout(this._mt); this._mt = setTimeout(() => { el.style.display = 'none'; }, ms); this.dirty();
  }
  renderFreeze() {
    if (typeof document === 'undefined') return; const f = this.link.frozen; let el = document.querySelector('.dq-freeze');
    if (!f) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('div'); el.className = 'dq-freeze'; document.body.appendChild(el); }
    el.innerHTML = `<div class="e">👀</div><h1>${esc(this.t('eyes'))}</h1>${f.msg ? `<p style="font-size:22px;color:#f0a65a">${esc(f.msg)}</p>` : ''}<p style="color:#b9c0cc">${esc(this.t('eyesSub'))}</p>`;
  }
  // ------------------------------------------------------------ results (kept on the device, sent to the teacher)
  done(r) {
    if (!r || !r.id) return null; const last = this._last; if (last && last.id === r.id && Date.now() - last.at < 4000) return null; this._last = { id: r.id, at: Date.now() };
    return this.link.report({ kind: 'activity', id: String(r.id).slice(0, 80), title: String(r.title || r.id).slice(0, 120), steps: r.steps | 0, done: r.done | 0, ok: !!r.ok, secs: r.secs | 0, ...(r.stars != null ? { stars: r.stars | 0 } : {}), ...(r.score != null ? { score: r.score | 0, total: r.total | 0 } : {}), lang: this.L() });
  }
  // ------------------------------------------------------------ screen pages
  openPage(p) {
    if (this.xr) { this.vrOpen(p); return; }
    this.page = p; this.renderPage();
  }
  closePage() { this.page = null; const m = typeof document !== 'undefined' && document.querySelector('.dq-modal'); if (m) m.remove(); }
  renderPage() {
    if (!this.page || typeof document === 'undefined') return;
    let m = document.querySelector('.dq-modal'); if (!m) { m = document.createElement('div'); document.body.appendChild(m);
      m.addEventListener('click', (e) => { if (e.target === m) { this.closePage(); return; } const b = e.target.closest('[data-q]'); if (b && !b.disabled) this.act(b.dataset.q); }); }
    m.className = 'dq-modal'; const k = this.link; let h = '';
    if (this.page === 'join') {
      h = `<h2>👥 ${esc(this.t('join'))}</h2><p class="sub">${esc(this.t('joinSub'))}</p>
        <label>${esc(this.t('code'))}<input class="code" id="dq-code" inputmode="numeric" autocomplete="off" maxlength="6" value="${esc(k.code)}"></label>
        <label>${esc(this.t('roll'))}<input id="dq-roll" inputmode="numeric" autocomplete="off" maxlength="8" value="${esc(this.rollGuess())}"></label>
        <p class="dq-small">${esc(this.t('rollHow'))}</p>
        <div class="dq-err">${k.err && W[k.err] && k.state !== 'on' ? esc(this.statusText()) : ''}</div>
        <div class="dq-row"><button class="pri" data-q="join">${esc(this.t('joinBtn'))}</button><button data-q="close">${esc(this.t('cancel'))}</button></div>
        <p class="dq-small">${esc(this.t(RELAY_ONLY() ? 'privacyRelay' : this.link.relayAllowed ? 'privacy' : 'privacyP2P'))}</p>`;
    } else if (this.page === 'class') {
      h = `<h2>👥 ${esc(this.t('cls'))} ${esc(k.code)}</h2>
        <p class="dq-st ${k.state}"><i></i>${esc(this.statusText())}</p><p class="sub">${esc(this.t('roll'))}: ${esc(k.roll)}</p>
        ${k.help ? `<p style="color:#f0a65a;font-weight:700">✋ ${esc(this.t('handUp'))}</p>` : ''}
        ${this.prompt && Date.now() - this.prompt.at < 600e3 ? `<p style="color:#7fd1ff;font-weight:600">📲 ${esc(this.prompt.text)}</p>` : ''}
        <div class="dq-row"><button class="${k.help ? 'warn' : 'pri'}" data-q="hand">✋ ${esc(k.help ? this.t('handDown') : this.t('hand'))}</button><button data-q="results">📊 ${esc(this.t('results'))}</button></div>
        <div class="dq-row"><button data-q="leave">${esc(this.t('leave'))}</button><button data-q="close">${esc(this.t('close'))}</button></div>`;
    } else if (this.page === 'results') {
      const rs = k.results.slice(-30).reverse();
      h = `<h2>📊 ${esc(this.t('results'))}</h2>${rs.length ? `<ul class="dq-list">${rs.map((r) => `<li><b>${esc(r.title || r.id)}</b> — ${esc(this.scoreTxt(r))}<br><small>${new Date(r.at).toLocaleString()} · ${esc(r.sent ? this.t('sentT') : this.t('keptT'))}</small></li>`).join('')}</ul>` : `<p class="sub">${esc(this.t('noResults'))}</p>`}
        <div class="dq-row"><button data-q="${k.inClass ? 'toclass' : 'close'}">‹ ${esc(this.t('back'))}</button></div>`;
    }
    m.innerHTML = `<div class="dq-card" role="dialog" aria-modal="true" aria-label="${esc(this.t('cls'))}">${h}</div>`;
    if (this.page === 'join') { const c = m.querySelector('#dq-code'); if (!k.code && !matchMedia('(pointer:coarse)').matches) c.focus(); m.querySelectorAll('input').forEach((i) => i.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') this.act('join'); })); m.querySelectorAll('input').forEach((i) => i.addEventListener('keyup', (e) => e.stopPropagation())); }
  }
  scoreTxt(r) { return r.stars ? '★'.repeat(r.stars) : r.kind === 'quiz' ? `${r.score}/${r.total}` : r.ok ? '✓ ' + this.t('done') : `${r.done || 0}/${r.steps || 0}`; }
  act(a) {
    const k = this.link;
    if (a === 'close') this.closePage();
    else if (a === 'join') { const c = cleanCode(document.querySelector('#dq-code').value), r = cleanRoll(document.querySelector('#dq-roll').value);
      const er = document.querySelector('.dq-err'); if (c.length < 4) { er.textContent = this.t('badcode'); return; } if (!r) { er.textContent = this.t('badroll'); return; }
      k.join(c, r); this.page = 'class'; this.renderPage(); }
    else if (a === 'hand') k.raiseHand();
    else if (a === 'results') { this.page = 'results'; this.renderPage(); }
    else if (a === 'toclass') { this.page = 'class'; this.renderPage(); }
    else if (a === 'leave') { k.leave(); this.closePage(); }
    this.renderChip();
  }
  // ------------------------------------------------------------ headset: the class page drawn on the app's own panel
  vrOpen(p = this.link.inClass ? 'class' : 'join') { const r = this.rollGuess(); this.vrPage = p; if (p === 'join') this.keypad = { f: this.link.code ? 'roll' : 'code', code: this.link.code || '', roll: /^\d+$/.test(r) ? r : '' }; this.dirty(); }
  rollGuess() { let r = this.link.roll || ''; if (!r && this.ad.defaultRoll) { try { r = cleanRoll(this.ad.defaultRoll()); } catch (e) {} } return r || ''; }
  // changes whenever the headset class page would look different (an app that redraws its panel only on change compares it)
  vrSig() { const k = this.link, kp = this.keypad || {}; return [this.vrPage, kp.f, kp.code, kp.roll, k.state, k.err, k.help, k.code, k.via, k.results.length, k.results.filter((r) => r.sent).length, this.prompt && this.prompt.at, this.L()].join('|'); }
  vrClose() { this.vrPage = null; this.dirty(); }
  get vrOn() { return !!this.vrPage; }
  // the label for the app's own "Class" button on its headset menu
  vrChip() { return this.chipLabel(); }
  // draws the open class page into (x, y, w, h) of the canvas context X; returns the buttons [{ id, x, y, w, h }]
  drawVR(X, x0, y0, Wd, Hh, o = {}) {
    const B = []; const k = this.link, pg = this.vrPage || 'class'; const acc = o.accent || '#7fd1ff';
    const font = (w, s) => { X.font = `${w} ${s}px ${FONT}`; };
    const text = (t, x, y, s, col, w = 600, align = 'left') => { font(w, s); X.fillStyle = col; X.textAlign = align; X.textBaseline = 'top'; X.fillText(t, x, y); X.textAlign = 'left'; };
    const wrap = (t, maxW) => { const out = []; let cur = ''; for (const wd of String(t).split(/\s+/)) { const tt = cur ? cur + ' ' + wd : wd; if (X.measureText(tt).width > maxW && cur) { out.push(cur); cur = wd; } else cur = tt; } if (cur) out.push(cur); return out; };
    const para = (t, x, y, s, col, w, maxW, maxL) => { font(w, s); const ls = wrap(t, maxW).slice(0, maxL); ls.forEach((l, i) => text(l, x, y + i * s * 1.3, s, col, w)); return y + ls.length * s * 1.3; };
    const rr = (x, y, w, h, r) => { X.beginPath(); if (X.roundRect) X.roundRect(x, y, w, h, r); else X.rect(x, y, w, h); };
    const btn = (id, x, y, w, h, label, st = {}) => {
      const hov = o.hover === id; rr(x, y, w, h, 16);
      X.fillStyle = st.primary ? (hov ? '#a8e2ff' : acc) : st.active ? (hov ? 'rgba(240,166,90,.5)' : 'rgba(240,166,90,.3)') : st.dim ? 'rgba(255,255,255,.03)' : hov ? 'rgba(127,209,255,.25)' : 'rgba(255,255,255,.08)'; X.fill();
      X.lineWidth = hov ? 4 : 2; X.strokeStyle = st.primary ? acc : st.active ? '#f0a65a' : hov ? acc : 'rgba(255,255,255,.22)'; X.stroke();
      let s = st.size || 32; font(st.weight || 700, s); while (s > 18 && X.measureText(label).width > w - 24) { s -= 2; font(st.weight || 700, s); }
      X.fillStyle = st.primary ? '#0b1520' : st.dim ? 'rgba(255,255,255,.3)' : '#f3eee6'; X.textAlign = 'center'; X.textBaseline = 'middle'; X.fillText(label, x + w / 2, y + h / 2 + 1); X.textAlign = 'left'; X.textBaseline = 'top';
      if (!st.dim) B.push({ id: 'cl:' + id, x, y, w, h });
    };
    X.save(); rr(x0, y0, Wd, Hh, 24); X.fillStyle = o.bg || 'rgba(14,19,27,0.97)'; X.fill(); X.lineWidth = 4; X.strokeStyle = acc; X.stroke(); X.clip();
    const P = 32, x = x0 + P, w = Wd - 2 * P; let y = y0 + 26;
    if (pg === 'join') {
      const kp = this.keypad || (this.keypad = { f: 'code', code: '', roll: '' });
      text('👥 ' + this.t('join'), x, y, 40, '#f3eee6', 800); y += 58;
      y = para(this.t('joinSub'), x, y, 26, '#c9d0db', 500, w, 2) + 12;
      const fh = Math.min(92, Math.max(76, (Hh - 540) / 3));
      for (const f of ['code', 'roll']) { const on = kp.f === f; rr(x, y, w, fh, 16); X.fillStyle = '#0b0f17'; X.fill(); X.strokeStyle = on ? acc : 'rgba(255,255,255,.2)'; X.lineWidth = on ? 4 : 2; X.stroke();
        text(this.t(f), x + 22, y + 10, 22, on ? acc : '#a9b3c2', 700); text((kp[f] || '') + (on ? '_' : ''), x + 22, y + fh * 0.42, Math.round(fh * 0.4), '#ffffff', 800); B.push({ id: 'cl:f_' + f, x, y, w, h: fh }); y += fh + 12; }
      if (k.err && W[k.err] && k.state !== 'on') y = para(this.statusText(), x, y, 24, '#ff9b8a', 600, w, 2) + 6;
      const kh = Math.min(92, Math.max(70, (Hh - (y - y0) - 140) / 3 - 12)), kw = (w - 4 * 12) / 5;
      '1234567890'.split('').forEach((d, i) => btn('k_' + d, x + (i % 5) * (kw + 12), y + Math.floor(i / 5) * (kh + 12), kw, kh, d, { size: 42 }));
      y += 2 * (kh + 12);
      const go = kp.f === 'code' ? kp.code.length >= 4 : !!kp.roll && kp.code.length >= 4;
      btn('k_del', x, y, kw * 1.6, kh, '⌫', { size: 40 });
      btn('k_go', x + kw * 1.6 + 12, y, w - kw * 1.6 - 12, kh, kp.f === 'code' ? this.t('next') + ' ›' : this.t('joinBtn') + ' ›', { primary: go, dim: !go, size: 34 });
      y += kh + 16;
      btn('close', x, Math.min(y, y0 + Hh - 92), w, 76, '‹ ' + this.t('cancel'), { size: 30 });
    } else if (pg === 'class') {
      text(`👥 ${this.t('cls')} ${k.code || ''}`, x, y, 42, '#f3eee6', 800); y += 64;
      X.fillStyle = k.state === 'on' ? '#6fd16f' : '#f0a65a'; X.beginPath(); X.arc(x + 12, y + 17, 11, 0, 7); X.fill();
      y = para(this.statusText(), x + 36, y, 28, '#e2dccf', 600, w - 36, 2) + 4;
      text(`${this.t('roll')}: ${k.roll || ''}`, x, y, 28, '#a9b3c2', 600); y += 48;
      if (k.help) y = para('✋ ' + this.t('handUp'), x, y, 26, '#f0a65a', 700, w, 2) + 6;
      if (this.prompt && Date.now() - this.prompt.at < 600e3) y = para('📲 ' + this.prompt.text, x, y, 26, acc, 600, w, 3) + 6;
      if (k.inClass) {
        const bh = Math.min(100, Math.max(80, (y0 + Hh - y - 40) / 3 - 14));
        btn('hand', x, y, w, bh, '✋ ' + (k.help ? this.t('handDown') : this.t('hand')), { primary: !k.help, active: k.help, size: 36 }); y += bh + 14;
        btn('results', x, y, w, bh, '📊 ' + this.t('results'), { size: 32 }); y += bh + 14;
        btn('leave', x, y, (w - 14) / 2, bh, this.t('leave'), { size: 28 }); btn('close', x + (w - 14) / 2 + 14, y, (w - 14) / 2, bh, '‹ ' + this.t('back'), { size: 28 });
      } else { btn('rejoin', x, y, w, 96, '👥 ' + this.t('join'), { primary: true, size: 34 }); y += 110; btn('close', x, y, w, 84, '‹ ' + this.t('back'), { size: 28 }); }
    } else if (pg === 'results') {
      text('📊 ' + this.t('results'), x, y, 40, '#f3eee6', 800); y += 64; const rs = k.results.slice(-8).reverse();
      if (!rs.length) para(this.t('noResults'), x, y, 28, '#c9d0db', 500, w, 3);
      for (const r of rs) { if (y > y0 + Hh - 190) break; font(600, 28); let t = r.title || r.id; while (X.measureText(t).width > w - 200 && t.length > 6) t = t.slice(0, -2);
        text(t, x, y, 28, '#f3eee6', 600); text(this.scoreTxt(r), x + w, y, 28, acc, 800, 'right'); text(`${new Date(r.at).toLocaleString()} · ${r.sent ? this.t('sentT') : this.t('keptT')}`, x, y + 38, 20, '#8f97a5', 500); y += 80; }
      btn(k.inClass ? 'toclass' : 'close', x, y0 + Hh - 108, w, 80, '‹ ' + this.t('back'), { size: 30 });
    }
    X.restore(); return B;
  }
  vrPress(id) {
    if (!id || !id.startsWith('cl:')) return false; const k = this.link; const a = id.slice(3);
    if (a === 'close') this.vrPage = null;
    else if (a === 'open') this.vrOpen();
    else if (a === 'rejoin') this.vrOpen('join');
    else if (a.startsWith('f_')) { if (this.keypad) this.keypad.f = a.slice(2); }
    else if (a.startsWith('k_')) { const kp = this.keypad, d = a.slice(2); if (!kp) return true;
      if (d === 'del') kp[kp.f] = kp[kp.f].slice(0, -1);
      else if (d === 'go') { if (kp.f === 'code') { if (kp.code.length >= 4) kp.f = 'roll'; } else if (kp.roll && kp.code.length >= 4) { if (k.join(kp.code, kp.roll)) this.vrPage = 'class'; } }
      else if (kp[kp.f].length < (kp.f === 'code' ? 4 : 6)) kp[kp.f] += d; }
    else if (a === 'hand') k.raiseHand();
    else if (a === 'results') this.vrPage = 'results';
    else if (a === 'toclass') this.vrPage = 'class';
    else if (a === 'leave') { k.leave(); this.vrPage = null; }
    this.renderChip(); this.dirty(); return true;
  }
  // ------------------------------------------------------------ the teacher's small picture of the view (direct link only)
  snap(w, h) {
    const T = this.ad.THREE, R = this.ad.renderer, S = this.ad.scene, cam0 = this.ad.camera; if (!T || !R || !S || !cam0) return null;
    try {
      const Z = this._snap || (this._snap = { cam: new T.PerspectiveCamera(70, 16 / 9, 0.02, 3000) });
      if (!Z.rt || Z.rt.width !== w) { if (Z.rt) Z.rt.dispose(); Z.rt = new T.WebGLRenderTarget(w, h); if ('colorSpace' in Z.rt.texture) Z.rt.texture.colorSpace = T.SRGBColorSpace; else Z.rt.texture.encoding = T.sRGBEncoding; Z.px = new Uint8Array(w * h * 4); Z.cv = document.createElement('canvas'); Z.cv.width = w; Z.cv.height = h; }
      const xr = R.xr, live = xr && xr.enabled && xr.isPresenting; const src = live ? this.xrCam() : (typeof cam0 === 'function' ? cam0() : cam0);
      const C = Z.cam; src.updateMatrixWorld(); C.position.setFromMatrixPosition(src.matrixWorld); C.quaternion.setFromRotationMatrix(new T.Matrix4().extractRotation(src.matrixWorld));
      C.fov = live ? 80 : src.fov || 70; C.aspect = w / h; C.near = src.near || 0.05; C.far = Math.min(src.far || 1000, 3000); C.updateProjectionMatrix(); C.updateMatrixWorld(true);
      const prev = R.getRenderTarget(), en = xr ? xr.enabled : false, sh = R.shadowMap.autoUpdate;
      if (xr) xr.enabled = false; R.shadowMap.autoUpdate = false; R.setRenderTarget(Z.rt); R.clear(); R.render(S, C);
      R.readRenderTargetPixels(Z.rt, 0, 0, w, h, Z.px); R.setRenderTarget(prev); if (xr) xr.enabled = en; R.shadowMap.autoUpdate = sh;
      const X = Z.cv.getContext('2d'), im = X.createImageData(w, h);
      for (let y = 0; y < h; y++) im.data.set(Z.px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); // the picture comes out upside down
      X.putImageData(im, 0, 0); return smallJpeg(Z.cv);
    } catch (e) { return null; }
  }
  // ------------------------------------------------------------ every frame: the link, and in the headset "eyes on me" and messages
  frame(dt) {
    this.link.frame();
    const T = this.ad.THREE, R = this.ad.renderer, S = this.ad.scene; if (!T || !R || !S || !R.xr) return;
    try { this.link.xrTick(R, R.xr.isPresenting ? this.xrCam() : null); } catch (e) {} // (Build 23: activity and "away" in the headset)
    const xr = R.xr.isPresenting, f = !!this.link.frozen, nt = this.note && performance.now() < this.note.until ? this.note : null;
    if (!xr || (!f && !nt)) { if (this.hud) this.hud.g.visible = false; return; }
    const H = this.hud || this.makeHud(T, S);
    const key = f ? 'f|' + this.link.frozen.msg + '|' + this.L() : 'n|' + nt.text;
    if (H.key !== key) { H.key = key; this.drawHud(f, nt); }
    H.g.visible = true; H.dark.visible = f;
    const cam = this.xrCam(); const p = new T.Vector3(), q = new T.Quaternion(); cam.matrixWorld.decompose(p, q, new T.Vector3());
    const fw = new T.Vector3(0, 0, -1).applyQuaternion(q); fw.y = 0; if (fw.lengthSq() < 1e-4) fw.set(0, 0, -1); fw.normalize();
    const goal = p.clone().addScaledVector(fw, f ? 1.15 : 1.0); goal.y = p.y - (f ? 0.02 : 0.2);
    if (H.g.parent !== S) S.add(H.g);
    if (!H.placed || H.card.position.distanceTo(goal) > 0.5) { H.card.position.copy(goal); H.placed = true; } else H.card.position.lerp(goal, Math.min(1, (dt || 0.016) * 3));
    H.card.lookAt(p.x, H.card.position.y, p.z); H.dark.position.copy(p);
  }
  // the head in the headset: three.js r150+ has renderer.xr.getCamera(); an older one (Space Lab: r128) wants the scene's
  // camera, which the renderer has already moved to the head
  xrCam() { const R = this.ad.renderer, c0 = this.ad.camera; return R.xr.getCamera.length ? (typeof c0 === 'function' ? c0() : c0) : R.xr.getCamera(); }
  makeHud(T, S) {
    const g = new T.Group(); g.name = 'class-hud';
    const dark = new T.Mesh(new T.SphereGeometry(0.6, 24, 16), new T.MeshBasicMaterial({ color: 0x05080c, transparent: true, opacity: 0.93, side: T.BackSide, depthTest: false, depthWrite: false }));
    dark.renderOrder = 1990; dark.frustumCulled = false;
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const tex = new T.CanvasTexture(c); if ('colorSpace' in tex) tex.colorSpace = T.SRGBColorSpace; else tex.encoding = T.sRGBEncoding;
    const card = new T.Mesh(new T.PlaneGeometry(0.8, 0.4), new T.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
    card.renderOrder = 1995; card.frustumCulled = false; dark.userData.noHit = card.userData.noHit = true; dark.raycast = card.raycast = () => {};
    g.add(dark, card); S.add(g); this.hud = { g, dark, card, c, tex, key: '' }; return this.hud;
  }
  drawHud(f, nt) {
    const H = this.hud, X = H.c.getContext('2d'), L = this.L(); X.clearRect(0, 0, 1024, 512);
    X.fillStyle = 'rgba(20,26,36,0.97)'; X.beginPath(); if (X.roundRect) X.roundRect(8, 8, 1008, 496, 36); else X.rect(8, 8, 1008, 496); X.fill(); X.strokeStyle = f ? '#f0a65a' : '#7fd1ff'; X.lineWidth = 8; X.stroke();
    const lines = (t, y, size, col, w = 700, max = 3) => { X.font = `${w} ${size}px ${FONT}`; X.fillStyle = col; X.textAlign = 'center'; X.textBaseline = 'top'; const ws = String(t).split(' '); const out = []; let cur = '';
      for (const wd of ws) { const tt = cur ? cur + ' ' + wd : wd; if (X.measureText(tt).width > 920 && cur) { out.push(cur); cur = wd; } else cur = tt; } out.push(cur);
      out.slice(0, max).forEach((l, i) => X.fillText(l, 512, y + i * size * 1.25)); return y + Math.min(max, out.length) * size * 1.25; };
    if (f) { let y = lines('👀', 34, 86, '#fff'); y = lines(tx(W.eyes, L), y + 4, 56, '#f3eee6'); if (this.link.frozen.msg) y = lines(this.link.frozen.msg, y + 10, 36, '#f0a65a', 700, 2); lines(tx(W.eyesSub, L), y + 14, 28, '#b9c0cc', 500, 2); }
    else { let y = 46; if (nt.from) y = lines(tx(W.fromT, L).toUpperCase(), y, 26, '#7fd1ff', 800); lines(`${nt.icon} ${nt.text}`, y + 16, 38, '#f3eee6', 700, 6); }
    H.tex.needsUpdate = true;
  }
}
export { relay, cstore };
