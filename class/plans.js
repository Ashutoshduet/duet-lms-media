// DUET STEM Class — Period Plans (Build 23): a run of activities across the six apps, each with its own minutes, that the
// class page then runs by itself. Each step opens its activity on every headset (students in another app get the usual
// "open the X app" prompt), runs a quiz in Science Lab / Maths Lab / Human Body, or pauses the class for a talk ("Eyes on
// me"). The teacher can pause, skip and add a minute; a minute before a step ends the students on the direct link see
// "next activity in 1 minute".
// Plans are kept in this browser only (with the rest of the class page). They are shared without any account or server:
// as a short code (the plan packed and written in letters and digits), a link with that code after "#" (the part of an
// address the browser never sends to a server), or a small .json file. An imported plan is checked field by field.
const t3 = (en, hi, hg) => ({ en, hi, hg });
const W = {
  plans: t3('Period Plan', 'पीरियड प्लान', 'Period Plan'), plansH: t3('Period Plans', 'पीरियड प्लान', 'Period Plans'),
  plansSub: t3('A run of activities for one period: each step has its minutes, and the class moves on by itself. Kept in this browser; share it as a code, a link or a file.',
    'एक पीरियड की गतिविधियों का क्रम: हर क़दम के अपने मिनट, और क्लास अपने आप आगे बढ़ती है। इसी ब्राउज़र में रहता है; कोड, लिंक या फ़ाइल से साझा कीजिए।',
    'Ek period ki activities ka kram: har step ke apne minute, aur class apne aap aage badhti hai. Isi browser mein rehta hai; code, link ya file se share kijiye.'),
  newP: t3('New plan', 'नया प्लान', 'Naya plan'), importP: t3('Import a plan', 'प्लान लाएँ', 'Plan import karo'), none: t3('No plans yet.', 'अभी कोई प्लान नहीं।', 'Abhi koi plan nahi.'),
  run: t3('Run', 'चलाएँ', 'Chalao'), edit: t3('Edit', 'बदलें', 'Badlo'), share: t3('Share', 'साझा करें', 'Share karo'), del: t3('Delete', 'हटाएँ', 'Delete'),
  delQ: t3('Delete the plan "{n}" from this browser?', 'प्लान "{n}" इस ब्राउज़र से हटाएँ?', 'Plan "{n}" is browser se delete karein?'),
  samples: t3('Start from a sample', 'किसी नमूने से शुरू करें', 'Kisi sample se shuru karo'), copy: t3('Copy', 'कॉपी करें', 'Copy karo'),
  name: t3('Plan name', 'प्लान का नाम', 'Plan ka naam'), nameP: t3('e.g. Class 8 · Light and shadows', 'जैसे कक्षा 8 · प्रकाश और छाया', 'jaise Class 8 · Light aur shadows'),
  steps: t3('Steps', 'क़दम', 'Steps'), noSteps: t3('Add the first step below.', 'नीचे से पहला क़दम जोड़िए।', 'Neeche se pehla step jodiye.'),
  addAct: t3('Activity', 'गतिविधि', 'Activity'), addQuiz: t3('Quiz', 'क्विज़', 'Quiz'), addEyes: t3('Talk (Eyes on me)', 'बातचीत (मेरी ओर देखो)', 'Baat-cheet (Meri taraf dekho)'),
  add: t3('Add', 'जोड़ें', 'Jodo'), min: t3('min', 'मिनट', 'min'), total: t3('Total: {n} min', 'कुल: {n} मिनट', 'Total: {n} min'),
  save: t3('Save', 'सहेजें', 'Save karo'), cancel: t3('Cancel', 'रद्द करें', 'Cancel'), up: t3('Move up', 'ऊपर', 'Upar'), down: t3('Move down', 'नीचे', 'Neeche'), remove: t3('Remove', 'हटाएँ', 'Hatao'),
  talk: t3('Talk: Eyes on me', 'बातचीत: मेरी ओर देखो', 'Baat-cheet: Meri taraf dekho'), quizOn: t3('Quiz: {t}', 'क्विज़: {t}', 'Quiz: {t}'), noLine: t3('no line', 'कोई पंक्ति नहीं', 'koi line nahi'),
  missing: t3('not in this version of the apps', 'ऐप के इस संस्करण में नहीं', 'apps ke is version mein nahi'), needName: t3('Give the plan a name and at least one step.', 'प्लान को नाम और कम से कम एक क़दम दीजिए।', 'Plan ko naam aur kam se kam ek step dijiye.'),
  code: t3('Plan code', 'प्लान कोड', 'Plan code'), codeSub: t3('Send this code, the link or the file to another teacher: they import it on their own class page. Nothing goes to any server.',
    'यह कोड, लिंक या फ़ाइल दूसरे टीचर को भेजिए: वे इसे अपने क्लास पेज पर लाते हैं। कुछ भी किसी सर्वर पर नहीं जाता।',
    'Ye code, link ya file doosre teacher ko bhejiye: wo ise apne class page par import karte hain. Kuch bhi kisi server par nahi jaata.'),
  copyCode: t3('Copy code', 'कोड कॉपी करें', 'Code copy karo'), copyLink: t3('Copy link', 'लिंक कॉपी करें', 'Link copy karo'), file: t3('Download file', 'फ़ाइल डाउनलोड करें', 'File download karo'),
  copied: t3('Copied', 'कॉपी हो गया', 'Copy ho gaya'), pasteSub: t3('Paste a plan code or link, or choose a plan file.', 'प्लान कोड या लिंक चिपकाइए, या प्लान फ़ाइल चुनिए।', 'Plan code ya link paste kijiye, ya plan file chuniye.'),
  chooseFile: t3('Choose a file', 'फ़ाइल चुनें', 'File chuno'), doImport: t3('Import', 'लाएँ', 'Import karo'), bad: t3('This is not a plan code or plan file.', 'यह प्लान कोड या प्लान फ़ाइल नहीं है।', 'Ye plan code ya plan file nahi hai.'),
  imported: t3('Imported: {n}', 'लाया गया: {n}', 'Import hua: {n}'), sharedQ: t3('A shared Period Plan: "{n}" ({s} steps). Keep it in this browser?', 'साझा किया गया पीरियड प्लान: "{n}" ({s} क़दम)। इस ब्राउज़र में रखें?', 'Share kiya gaya Period Plan: "{n}" ({s} steps). Is browser mein rakhein?'),
  step: t3('Step {i} of {n}', 'क़दम {i} / {n}', 'Step {i} / {n}'), next: t3('Next: {t}', 'अगला: {t}', 'Agla: {t}'), last: t3('Last step', 'आख़िरी क़दम', 'Aakhri step'),
  pause: t3('Pause', 'रोकें', 'Roko'), resume: t3('Resume', 'फिर शुरू', 'Phir shuru'), skip: t3('Skip', 'छोड़ें', 'Chhodo'), plus1: t3('+1 min', '+1 मिनट', '+1 min'), stop: t3('Stop plan', 'प्लान रोकें', 'Plan roko'),
  paused: t3('paused', 'रुका है', 'ruka hai'), reloaded: t3('The page was opened again: press Resume to go on.', 'पेज फिर खुला: आगे बढ़ने के लिए "फिर शुरू" दबाइए।', 'Page phir khula: aage badhne ke liye "Phir shuru" dabaiye.'),
  started: t3('Period Plan started: {n}', 'पीरियड प्लान शुरू: {n}', 'Period Plan shuru: {n}'), done: t3('Period Plan finished: {n}', 'पीरियड प्लान पूरा: {n}', 'Period Plan poora: {n}'),
  stopQ: t3('Stop the Period Plan? The class stays where it is.', 'पीरियड प्लान रोकें? क्लास जहाँ है वहीं रहेगी।', 'Period Plan rokein? Class jahan hai wahin rahegi.'),
  soonT: t3('1 minute to the next step', 'अगले क़दम में 1 मिनट', 'Agle step mein 1 minute'), needClass: t3('Start a class first.', 'पहले क्लास शुरू कीजिए।', 'Pehle class shuru kijiye.'),
  quizApps: t3('A quiz step runs in Science Lab, Maths Lab or Human Body; students in other apps are asked to open that app.', 'क्विज़ वाला क़दम साइंस लैब, मैथ्स लैब या ह्यूमन बॉडी में चलता है; दूसरे ऐप वालों से वह ऐप खोलने को कहा जाता है।', 'Quiz wala step Science Lab, Maths Lab ya Human Body mein chalta hai; doosre app walon se wo app kholne ko kaha jaata hai.'),
  s1: t3('Sample · Our Solar System', 'नमूना · हमारा सौरमंडल', 'Sample · Hamara Solar System'), s2: t3('Sample · First circuits', 'नमूना · पहले सर्किट', 'Sample · Pehle circuits'),
  s3: t3('Sample · Mixed lab period', 'नमूना · मिला-जुला लैब पीरियड', 'Sample · Mila-jula lab period'),
};
// our own sample plans (activity ids from class/catalog.json; a step whose activity is missing is shown as such)
const SAMPLES = [
  { n: 's1', steps: [['open', 'space', 'planets', 7], ['eyes', '', '', 3, 3], ['open', 'space', 'compare', 6], ['open', 'space', 'sgame', 7], ['eyes', '', '', 2, 0]] },
  { n: 's2', steps: [['open', 'robotics', 'meet', 6], ['open', 'robotics', 'blink', 10], ['eyes', '', '', 3, 4], ['open', 'robotics', 'traffic', 12], ['eyes', '', '', 2, 9]] },
  { n: 's3', steps: [['open', 'science', 'candle_zones', 10], ['quiz', 'science', 'candle_zones', 5], ['open', 'drone', 'village:lesson', 12], ['eyes', '', '', 3, 0]] },
];
const KINDS = ['open', 'quiz', 'eyes'];
const RX_ID = /^[A-Za-z0-9_:.\-]{1,80}$/;
const int = (v, lo, hi) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : undefined);
const rid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
// base64 with - and _ (safe in a link), no padding
const b64u = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64u = (s) => { const b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
async function pipe(u8, T) { const r = new Blob([u8]).stream().pipeThrough(T).getReader(); const out = []; let n = 0; for (;;) { const { done, value } = await r.read(); if (done) break; n += value.length; if (n > 20000) throw new Error('big'); out.push(value); } const u = new Uint8Array(n); let o = 0; for (const v of out) { u.set(v, o); o += v.length; } return u; }

export function makePlans(X) {
  const { S, D, APPS, QUIZ_APPS, PRESETS, ICON, esc, L2, appName } = X;
  D.plans = D.plans && typeof D.plans === 'object' && !Array.isArray(D.plans) ? D.plans : {};
  const w = (k, v = {}) => { let s = W[k] ? (W[k][D.lang] || W[k].en) : k; for (const [a, b] of Object.entries(v)) s = s.split('{' + a + '}').join(b); return s; };
  const $ = (s) => document.querySelector(s);
  // ---------------------------------------------------------------- a plan, checked field by field (also every imported one)
  // step: { k: 'open' | 'quiz' | 'eyes', app, id, min (1–90), p (a ready message for a talk, or -1) }
  function cleanStep(x) {
    if (!x || typeof x !== 'object') return null; const k = KINDS.includes(x.k) ? x.k : null; if (!k) return null;
    const min = int(x.min, 1, 90) || 5;
    if (k === 'eyes') return { k, app: '', id: '', min, p: Number.isInteger(x.p) && x.p >= 0 && x.p < PRESETS.length ? x.p : -1 }; // (a number out of range: no line, never another message)
    const app = APPS.includes(x.app) ? x.app : null; const id = typeof x.id === 'string' && RX_ID.test(x.id) ? x.id : null;
    if (!app || !id || (k === 'quiz' && !QUIZ_APPS.includes(app))) return null; return { k, app, id, min };
  }
  function cleanPlan(x) {
    if (!x || typeof x !== 'object') return null; const name = typeof x.name === 'string' ? x.name.trim().slice(0, 60) : '';
    const steps = (Array.isArray(x.steps) ? x.steps : []).slice(0, 200).map(cleanStep).filter(Boolean).slice(0, 40);
    return name && steps.length ? { id: typeof x.id === 'string' && /^[a-z0-9]{6,24}$/.test(x.id) ? x.id : rid(), name, steps, at: int(x.at, 0, 9e12) || Date.now() } : null;
  }
  for (const [k, p] of Object.entries(D.plans)) { const c = cleanPlan(p); if (c && c.id === k) D.plans[k] = c; else delete D.plans[k]; }
  const total = (p) => p.steps.reduce((a, s) => a + s.min, 0);
  const stepTitle = (st) => st.k === 'eyes' ? w('talk') + (st.p >= 0 ? ` · “${L2(PRESETS[st.p])}”` : '') : st.k === 'quiz' ? w('quizOn', { t: X.titleOf(st.id, st.id, st.app) }) : X.titleOf(st.id, st.id, st.app);
  const stepIcon = (st) => (st.k === 'eyes' ? '👀' : st.k === 'quiz' ? '📝' : ICON[st.app] || '•');
  const known = (st) => st.k === 'eyes' || !X.CAT || !!X.itemOf(st.app, st.id);

  // ---------------------------------------------------------------- sharing: a code, a link, a file
  const PFX = 'DP1';
  async function encode(p) {
    const j = JSON.stringify([1, p.name, p.steps.map((s) => [KINDS.indexOf(s.k), s.app ? APPS.indexOf(s.app) : -1, s.id || '', s.min, s.k === 'eyes' ? s.p : -1])]);
    let u = new TextEncoder().encode(j), z = '0';
    if (typeof CompressionStream !== 'undefined') { try { u = await pipe(u, new CompressionStream('deflate-raw')); z = 'z'; } catch (e) { u = new TextEncoder().encode(j); } }
    return PFX + z + '-' + b64u(u);
  }
  async function decode(text) {
    const m = String(text || '').match(/DP1([0z])-([A-Za-z0-9_-]{4,8000})/); if (!m) return null;
    let u = unb64u(m[2]); if (m[1] === 'z') { if (typeof DecompressionStream === 'undefined') return null; u = await pipe(u, new DecompressionStream('deflate-raw')); }
    const a = JSON.parse(new TextDecoder().decode(u)); if (!Array.isArray(a) || a[0] !== 1 || !Array.isArray(a[2])) return null;
    return cleanPlan({ name: a[1], steps: a[2].map((s) => Array.isArray(s) ? { k: KINDS[s[0]], app: APPS[s[1]], id: s[2], min: s[3], p: s[4] } : null) });
  }
  const fileOf = (p) => JSON.stringify({ format: 'duet-period-plan', v: 1, name: p.name, steps: p.steps.map((s) => ({ kind: s.k, app: s.app || undefined, id: s.id || undefined, minutes: s.min, message: s.k === 'eyes' ? s.p : undefined })) }, null, 1);
  function fromFile(txt) {
    let j = null; try { j = JSON.parse(String(txt).slice(0, 200000)); } catch (e) { return null; }
    if (!j || j.format !== 'duet-period-plan' || j.v !== 1) return null;
    return cleanPlan({ name: j.name, steps: (Array.isArray(j.steps) ? j.steps : []).map((s) => s && typeof s === 'object' ? { k: s.kind, app: s.app, id: s.id, min: s.minutes, p: s.message } : null) });
  }
  const linkOf = (code) => location.origin + location.pathname + '#plan=' + code;
  const copyText = (s) => { try { navigator.clipboard.writeText(s).then(() => X.toast(w('copied')), () => X.toast(s.slice(0, 60))); } catch (e) { X.toast(s.slice(0, 60)); } };
  function keep(p) { const c = cleanPlan({ ...p, id: undefined }); if (!c) return null; D.plans[c.id] = c; X.save(); return c; }

  // ---------------------------------------------------------------- dialogs: the list, the editor, sharing, importing
  function listDlg() {
    const ps = Object.values(D.plans).sort((a, b) => b.at - a.at);
    X.openDlg('⏱ ' + w('plansH'), `<p class="mute">${esc(w('plansSub'))}</p>
      <div class="row"><button class="btn pri" data-x="new">＋ ${esc(w('newP'))}</button><button class="btn" data-x="imp">⤵ ${esc(w('importP'))}</button></div>
      ${ps.length ? ps.map((p) => `<div class="it"><div class="t"><b>${esc(p.name)}</b><small>${p.steps.map(stepIcon).join(' ')} · ${esc(w('total', { n: total(p) }))}</small></div>
        <button class="btn sm pri" data-x="run" data-id="${esc(p.id)}">▶ ${esc(w('run'))}</button><button class="btn sm" data-x="edit" data-id="${esc(p.id)}" aria-label="${esc(w('edit'))} · ${esc(p.name)}">✎</button>
        <button class="btn sm" data-x="share" data-id="${esc(p.id)}" aria-label="${esc(w('share'))} · ${esc(p.name)}">⤴</button><button class="btn sm bad" data-x="del" data-id="${esc(p.id)}" aria-label="${esc(w('del'))} · ${esc(p.name)}">🗑</button></div>`).join('')
        : `<p class="mute">${esc(w('none'))}</p>`}
      <div class="chh">${esc(w('samples'))}</div>${SAMPLES.map((s, i) => `<div class="it"><div class="t">${esc(w(s.n))}<small>${s.steps.map((x) => stepIcon({ k: x[0], app: x[1] })).join(' ')} · ${esc(w('total', { n: s.steps.reduce((a, x) => a + x[3], 0) }))}</small></div><button class="btn sm" data-x="sample" data-i="${i}">${esc(w('copy'))} ›</button></div>`).join('')}`,
      (x, b) => {
        const p = b.dataset.id && D.plans[b.dataset.id];
        if (x === 'new') editDlg({ name: '', steps: [] }); else if (x === 'imp') importDlg('');
        else if (x === 'run' && p) { X.closeDlg(); start(p); } else if (x === 'edit' && p) editDlg(JSON.parse(JSON.stringify(p))); else if (x === 'share' && p) shareDlg(p);
        else if (x === 'del' && p && confirm(w('delQ', { n: p.name }))) { delete D.plans[p.id]; X.save(); listDlg(); }
        else if (x === 'sample') { const s = SAMPLES[+b.dataset.i]; if (s) editDlg({ name: w(s.n), steps: s.steps.map(([k, app, id, min, pp]) => ({ k, app, id, min, p: pp ?? -1 })) }); }
      });
  }
  function editDlg(draft) {
    const sync = () => { const n = $('#pl-name'); if (n) draft.name = n.value; document.querySelectorAll('#dlg-b input[data-min]').forEach((i) => { const s = draft.steps[+i.dataset.min]; if (s) s.min = int(+i.value, 1, 90) || s.min; });
      document.querySelectorAll('#dlg-b select[data-p]').forEach((i) => { const s = draft.steps[+i.dataset.p]; if (s) s.p = +i.value; }); };
    const body = () => `<label for="pl-name"><b>${esc(w('name'))}</b></label><input type="text" id="pl-name" maxlength="60" value="${esc(draft.name)}" placeholder="${esc(w('nameP'))}">
      <div class="chh">${esc(w('steps'))} · ${esc(w('total', { n: draft.steps.reduce((a, s) => a + (s.min || 0), 0) }))}</div>
      ${draft.steps.length ? `<ol class="steps">${draft.steps.map((s, i) => `<li><span>${i + 1}.</span><span aria-hidden="true">${stepIcon(s)}</span><div class="t">${s.k === 'eyes' ? esc(w('talk')) : esc(stepTitle(s))}<small>${s.app ? esc(appName(s.app)) : ''}${known(s) ? '' : ' · ⚠ ' + esc(w('missing'))}</small>
        ${s.k === 'eyes' ? `<select data-p="${i}" aria-label="${esc(w('talk'))}"><option value="-1">— ${esc(w('noLine'))}</option>${PRESETS.map((x, k) => `<option value="${k}" ${s.p === k ? 'selected' : ''}>${esc(L2(x))}</option>`).join('')}</select>` : ''}</div>
        <input type="number" min="1" max="90" value="${s.min}" data-min="${i}" aria-label="${esc(w('min'))} · ${i + 1}"> <span class="mute">${esc(w('min'))}</span>
        <button class="btn sm" data-x="up" data-i="${i}" aria-label="${esc(w('up'))}" title="${esc(w('up'))}" ${i ? '' : 'disabled'}>↑</button><button class="btn sm" data-x="dn" data-i="${i}" aria-label="${esc(w('down'))}" title="${esc(w('down'))}" ${i < draft.steps.length - 1 ? '' : 'disabled'}>↓</button><button class="btn sm bad" data-x="rm" data-i="${i}" aria-label="${esc(w('remove'))}" title="${esc(w('remove'))}">✕</button></li>`).join('')}</ol>` : `<p class="mute">${esc(w('noSteps'))}</p>`}
      <div class="row"><span class="mute">${esc(w('add'))}:</span><button class="btn sm" data-x="aact">📤 ${esc(w('addAct'))}</button><button class="btn sm" data-x="aquiz">📝 ${esc(w('addQuiz'))}</button><button class="btn sm" data-x="aeyes">👀 ${esc(w('addEyes'))}</button></div>
      <p class="mute small">${esc(w('quizApps'))}</p><p class="warnline" id="pl-err"></p>
      <div class="row"><button class="btn pri" data-x="save">${esc(w('save'))}</button><button class="btn" data-x="back">${esc(w('cancel'))}</button></div>`;
    const draw = () => X.openDlg('⏱ ' + (draft.name || w('newP')), body(), (x, b) => {
      sync(); const i = +b.dataset.i;
      if (x === 'up' && i > 0) { [draft.steps[i - 1], draft.steps[i]] = [draft.steps[i], draft.steps[i - 1]]; draw(); }
      else if (x === 'dn' && i < draft.steps.length - 1) { [draft.steps[i + 1], draft.steps[i]] = [draft.steps[i], draft.steps[i + 1]]; draw(); }
      else if (x === 'rm') { draft.steps.splice(i, 1); draw(); }
      else if (x === 'aeyes') { draft.steps.push({ k: 'eyes', app: '', id: '', min: 3, p: -1 }); draw(); }
      else if (x === 'aact' || x === 'aquiz') X.picker(x === 'aquiz' ? 'qpick' : 'pick', null, (app, id) => { if (app && id) draft.steps.push({ k: x === 'aquiz' ? 'quiz' : 'open', app, id, min: x === 'aquiz' ? 4 : 8 }); draw(); });
      else if (x === 'save') { const c = cleanPlan({ ...draft, at: Date.now() }); if (!c) { $('#pl-err').textContent = w('needName'); return; } if (draft.id && D.plans[draft.id]) c.id = draft.id; D.plans[c.id] = c; X.save(); listDlg(); }
      else if (x === 'back') listDlg();
    });
    draw();
  }
  async function shareDlg(p) {
    const code = await encode(p);
    X.openDlg('⤴ ' + p.name, `<p class="mute">${esc(w('codeSub'))}</p><label for="pl-code"><b>${esc(w('code'))}</b></label><textarea id="pl-code" class="pcode" readonly>${esc(code)}</textarea>
      <div class="row"><button class="btn pri" data-x="cc">${esc(w('copyCode'))}</button><button class="btn" data-x="cl">🔗 ${esc(w('copyLink'))}</button><button class="btn" data-x="cf">⬇ ${esc(w('file'))}</button><button class="btn" data-x="back">‹ ${esc(w('cancel'))}</button></div>`,
      (x) => {
        if (x === 'cc') copyText(code); else if (x === 'cl') copyText(linkOf(code)); else if (x === 'back') listDlg();
        else if (x === 'cf') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([fileOf(p)], { type: 'application/json' })); a.download = `duet-period-plan-${p.name.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'plan'}.json`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }
      });
  }
  async function readAny(txt) { const s = String(txt || '').trim(); if (!s) return null; if (s.startsWith('{')) return fromFile(s); try { return await decode(s); } catch (e) { return null; } }
  function importDlg(pre) {
    X.openDlg('⤵ ' + w('importP'), `<p class="mute">${esc(w('pasteSub'))}</p><textarea id="pl-in" class="pcode" aria-label="${esc(w('code'))}">${esc(pre)}</textarea>
      <div class="row"><button class="btn pri" data-x="go">${esc(w('doImport'))}</button><label class="btn">📄 ${esc(w('chooseFile'))}<input type="file" id="pl-file" accept=".json,application/json,.txt" hidden></label><button class="btn" data-x="back">‹ ${esc(w('cancel'))}</button></div><p class="warnline" id="pl-err"></p>`,
      async (x) => {
        if (x === 'back') { listDlg(); return; } if (x !== 'go') return;
        const p = await readAny($('#pl-in').value); if (!p) { $('#pl-err').textContent = w('bad'); return; }
        const c = keep(p); X.toast(w('imported', { n: c.name })); listDlg();
      });
    const f = $('#pl-file'); if (f) f.addEventListener('change', () => { const file = f.files && f.files[0]; if (!file || file.size > 200000) { $('#pl-err').textContent = w('bad'); return; }
      file.text().then(async (txt) => { const p = await readAny(txt); if (!p) { $('#pl-err').textContent = w('bad'); return; } const c = keep(p); X.toast(w('imported', { n: c.name })); listDlg(); }); });
  }
  // a link with #plan=… opened this page: offer to keep the plan, then take the code out of the address bar
  async function fromLink() {
    const h = location.hash; if (!/^#plan=DP1/.test(h)) return;
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* (file://) */ }
    let p = null; try { p = await decode(h.slice(6)); } catch (e) { p = null; }
    if (!p) { X.toast(w('bad')); return; }
    if (confirm(w('sharedQ', { n: p.name, s: p.steps.length }))) { const c = keep(p); X.toast(w('imported', { n: c.name })); }
  }

  // ---------------------------------------------------------------- running a plan
  // The run is kept with the class (D.classes[code].run), so a page opened again finds it – paused, for the teacher to resume.
  const R = () => { const C = X.cls(); return (C && C.run) || null; };
  function start(p) {
    const C = X.cls(); if (!C) { X.toast(w('needClass')); return; }
    stop(true); C.run = { pid: p.id, name: p.name, steps: p.steps.map((s) => ({ ...s })), i: -1, until: 0, left: null, paused: false, soon: false };
    X.toast(w('started', { n: p.name })); go(0);
  }
  function endEyes() { if (S.frozen && S.byPlan) { S.frozen = null; S.byPlan = false; X.broadcast({ t: 'cmd', do: 'unfreeze' }); X.render(); } }
  function apply(st) {
    if (st.k === 'open') { X.sendOpen(undefined, st.app, st.id); return; }
    if (st.k === 'quiz') { // the quiz where the app has it; the others are asked to open that app
      const at = Date.now(); let n = 0, m = 0; X.S.target = { app: st.app, id: st.id, title: X.titleOf(st.id, st.id, st.app), at, kind: 'quiz' };
      for (const s of X.online()) { if (X.canOpen(s, st.app, st.id)) { if (X.send(s, { t: 'cmd', do: 'quiz', id: st.id, app: st.app })) n++; } else if (X.sendOpen1(s, st.app, st.id, X.S.target.title) === 'ask') { m++; s.askedFor = at; } }
      X.renderTarget(); X.toast(X.t('sentTo', { n }) + (m ? ' · ' + X.t('askedApp', { m, a: appName(st.app) }) : '')); return;
    }
    // a talk: "Eyes on me" for the whole class, with its line in each student's own language
    S.frozen = st.p >= 0 ? { p: st.p } : {}; S.byPlan = true; S.target = { app: '', id: '', title: w('talk'), at: Date.now(), kind: 'eyes' };
    X.broadcast({ t: 'cmd', do: 'freeze', ...S.frozen }); X.render();
  }
  function go(i) {
    const r = R(); if (!r) return; const prev = r.steps[r.i]; if (prev && prev.k === 'eyes') endEyes();
    if (i < 0) i = 0;
    if (i >= r.steps.length) { const n = r.name; X.cls().run = null; X.save(); X.toast(w('done', { n })); renderRun(); return; }
    r.i = i; const st = r.steps[i]; r.until = Date.now() + st.min * 60000; r.left = null; r.paused = false; r.soon = false; r.reloaded = false; X.save();
    apply(st); renderRun();
  }
  function stop(quiet) { const r = R(); if (!r) return; const st = r.steps[r.i]; if (st && st.k === 'eyes') endEyes(); X.cls().run = null; X.save(); if (!quiet) renderRun(); }
  const leftMs = (r) => (r.paused ? r.left || 0 : r.until - Date.now());
  function click(a) {
    const r = R(); if (!r) return;
    if (a === 'pl-pause') { if (r.paused) { if (r.reloaded) { const st = r.steps[r.i]; r.reloaded = false; apply(st); } r.until = Date.now() + (r.left || 0); r.paused = false; r.left = null; } else { r.left = Math.max(0, r.until - Date.now()); r.paused = true; } }
    else if (a === 'pl-skip') { go(r.i + 1); return; }
    else if (a === 'pl-plus') { if (r.paused) r.left = (r.left || 0) + 60000; else r.until += 60000; if (leftMs(r) > 60000) r.soon = false; }
    else if (a === 'pl-stop') { if (confirm(w('stopQ'))) stop(); return; }
    X.save(); renderRun();
  }
  const mmss = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  function runHTML() {
    const r = R(); if (!r || r.i < 0) return ''; const st = r.steps[r.i], nx = r.steps[r.i + 1], left = leftMs(r);
    return `<div class="runbar ${r.paused ? 'paused' : ''}" role="region" aria-label="${esc(w('plans'))}"><span class="rt ${left <= 60000 ? 'soon' : ''}" id="pl-left" aria-live="off">${mmss(left)}</span>
      <div class="ri"><b>⏱ ${esc(r.name)} · ${esc(w('step', { i: r.i + 1, n: r.steps.length }))}${r.paused ? ' · ' + esc(w('paused')) : ''}</b><br>${stepIcon(st)} ${st.app ? esc(appName(st.app)) + ' · ' : ''}${esc(stepTitle(st))}
      <small>${nx ? esc(w('next', { t: `${stepTitle(nx)} (${nx.min} ${w('min')})` })) : esc(w('last'))}${r.reloaded ? ' · ' + esc(w('reloaded')) : ''}</small></div>
      <div class="rb"><button class="btn sm ${r.paused ? 'pri' : ''}" data-a="pl-pause">${r.paused ? '▶ ' + esc(w('resume')) : '⏸ ' + esc(w('pause'))}</button><button class="btn sm" data-a="pl-skip">⏭ ${esc(w('skip'))}</button><button class="btn sm" data-a="pl-plus">${esc(w('plus1'))}</button><button class="btn sm bad" data-a="pl-stop">■ ${esc(w('stop'))}</button></div></div>`;
  }
  function renderRun() { const el = $('#run'); if (el) el.innerHTML = runHTML(); }
  // the clock: twice a second; a minute before a step ends the students hear about it (direct link; the relay drops it)
  setInterval(() => {
    const r = R(); if (!r || r.i < 0 || r.paused) return; const left = r.until - Date.now();
    if (left <= 60000 && !r.soon && r.i < r.steps.length - 1) { r.soon = true; X.broadcast({ t: 'cmd', do: 'soon', s: Math.max(1, Math.round(left / 1000)) }); X.toast(w('soonT')); X.save(); }
    if (left <= 0) { go(r.i + 1); return; }
    const el = $('#pl-left'); if (el) { el.textContent = mmss(left); el.classList.toggle('soon', left <= 60000); } else renderRun();
  }, 500);
  // a run found when the page opens: it waits, paused, until the teacher resumes it
  function onOpen() { const r = R(); if (r && r.i >= 0 && !r.paused) { r.left = Math.max(0, r.until - Date.now()); r.paused = true; r.reloaded = true; X.save(); } }
  return { word: w, open: listDlg, renderRun, stop, click, onOpen, fromLink, start, encode, decode, fromFile, cleanPlan, W };
}
