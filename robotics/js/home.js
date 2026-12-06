// DUET Robotics Lab 360: 🏠 Home, the lesson library. Instead of hunting along one long line of lessons, a student or a
// teacher picks the class (1 to 12), then either that class's course (its sessions in order) or the projects for that
// class, narrowed by topic (what the project senses: light, motion, temperature… or robots, battery circuits…), by board
// (Arduino, ESP32, Pico, Raspberry Pi, micro:bit) and by what it drives (a screen, a phone, a motor…); or types a word.
// Opened by the 🏠 button at the top (always there), the ☰ button on a phone, the "All lessons" chip in the lesson strip,
// and by itself the first time the lab is opened. Works with a mouse, a finger, on a phone and on the class's panel.
import { tx } from './i18n.js';
import { LESSONS, BY_ID } from './lessons.js';
import { CURRICULUM } from './curriculum.js';
import { esc } from './schoolkit.js';

const t3 = (en, hi, hg) => ({ en, hi, hg });
export const HW = {
  home: t3('Home', 'होम', 'Home'),
  title: t3('Choose a lesson', 'पाठ चुनिए', 'Lesson chuniye'),
  back: t3('Back to the lab', 'लैब पर वापस', 'Lab par wapas'),
  search: t3('Search a lesson: LED, soil, ESP32…', 'पाठ खोजिए: LED, मिट्टी, ESP32…', 'Lesson khojiye: LED, soil, ESP32…'),
  cls: t3('Class', 'कक्षा', 'Class'), clsN: t3('Class {n}', 'कक्षा {n}', 'Class {n}'), all: t3('All', 'सभी', 'Sab'),
  course: t3('📘 Class {n} course · {k} sessions', '📘 कक्षा {n} का कोर्स · {k} सत्र', '📘 Class {n} ka course · {k} session'),
  projects: t3('🧩 Projects · {k}', '🧩 प्रोजेक्ट · {k}', '🧩 Projects · {k}'),
  dc: t3('🏆 Challenge practice', '🏆 चैलेंज अभ्यास', '🏆 Challenge practice'), // the DUET STEM Challenge's practice tasks (dcui.js; offline too)
  topic: t3('Topic', 'विषय', 'Topic'), board: t3('Board', 'बोर्ड', 'Board'), out: t3('Makes', 'क्या चलाता है', 'Kya chalata hai'),
  allT: t3('All', 'सभी', 'Sab'),
  more: t3('Show more ({k} more)', 'और दिखाइए ({k} और)', 'Aur dikhaiye ({k} aur)'),
  none: t3('No lesson matches. Try another word, or press All.', 'कोई पाठ नहीं मिला। दूसरा शब्द लिखिए या "सभी" दबाइए।', 'Koi lesson nahi mila. Doosra shabd likhiye ya "Sab" dabaiye.'),
  found: t3('{k} lessons', '{k} पाठ', '{k} lesson'),
  session: t3('Session {n}', 'सत्र {n}', 'Session {n}'),
  now: t3('Now open', 'अभी खुला है', 'Abhi khula hai'),
  done: t3('Done', 'पूरा', 'Poora'),
  pick: t3('Pick your class to begin.', 'शुरू करने के लिए अपनी कक्षा चुनिए।', 'Shuru karne ke liye apni class chuniye.'),
  allLessons: t3('🏠 All lessons', '🏠 सभी पाठ', '🏠 Sab lessons'),
  moreN: t3('＋ {k} more projects', '＋ {k} और प्रोजेक्ट', '＋ {k} aur projects'),
  fold: t3('Fold the step card', 'स्टेप कार्ड छोटा कीजिए', 'Step card chhota kijiye'), unfold: t3('Open the step card', 'स्टेप कार्ड खोलिए', 'Step card kholiye'),
};

// what a project senses (factory.js: factory.inp), in families a teacher would name
const TOPICS = [
  ['buttons', '🔘', t3('Buttons & knobs', 'बटन और नॉब', 'Button aur knob'), ['button', 'pot', 'tilt', 'tilt6']],
  ['light', '☀️', t3('Light', 'रोशनी', 'Roshni'), ['ldr', 'ldrb', 'lux', 'uv']],
  ['motion', '🏃', t3('Motion & distance', 'हलचल और दूरी', 'Halchal aur doori'), ['ir', 'pir', 'sonar', 'radar', 'tof', 'vibe']],
  ['temp', '🌡️', t3('Temperature', 'तापमान', 'Taapmaan'), ['lm35', 'cold', 'hot', 'ntc', 'probewarm', 'probehot', 'probecold']],
  ['weather', '🌦️', t3('Weather & air', 'मौसम और हवा', 'Mausam aur hawa'), ['hum', 'dht', 'rain', 'storm', 'alt', 'air']],
  ['water', '💧', t3('Water & soil', 'पानी और मिट्टी', 'Paani aur mitti'), ['soil', 'water']],
  ['fire', '🔥', t3('Fire & gas', 'आग और गैस', 'Aag aur gas'), ['flame', 'gas', 'alcohol']],
  ['sound', '🎤', t3('Sound', 'आवाज़', 'Awaaz'), ['sound']],
  ['force', '⚖️', t3('Force & weight', 'बल और वज़न', 'Bal aur wazan'), ['force', 'weight', 'weightlow', 'weightsmall', 'flex']],
  ['magnet', '🧲', t3('Magnets', 'चुंबक', 'Chumbak'), ['hall', 'reed']],
  ['time', '⏰', t3('Time', 'समय', 'Samay'), ['clock']],
];
// the lessons made by hand: their section is their topic
const GROUPS = {
  basics: ['🔰', t3('Arduino basics', 'Arduino की शुरुआत', 'Arduino basics')], robots: ['🤖', t3('Robots', 'रोबोट', 'Robots')],
  circuits: ['🔋', t3('Battery circuits', 'बैटरी सर्किट', 'Battery circuits')], modules: ['🧪', t3('School-lab projects', 'स्कूल लैब प्रोजेक्ट', 'School-lab projects')],
  projects: ['🛠️', t3('Arduino projects', 'Arduino प्रोजेक्ट', 'Arduino projects')], boards: ['🔌', t3('Nano · Mega · ESP32', 'Nano · Mega · ESP32', 'Nano · Mega · ESP32')],
  microbit: ['▦', t3('micro:bit · Python', 'micro:bit · Python', 'micro:bit · Python')], pi: ['🍓', t3('Raspberry Pi · Python', 'Raspberry Pi · Python', 'Raspberry Pi · Python')],
};
const OUTS = [
  ['phone', '📱', t3('Phone (Bluetooth, Wi-Fi, SMS)', 'फ़ोन (ब्लूटूथ, वाई-फ़ाई, SMS)', 'Phone (Bluetooth, Wi-Fi, SMS)'), ['bt', 'web', 'sms']],
  ['screen', '🖥️', t3('Screens', 'स्क्रीन', 'Screen'), ['lcd', 'oled', 'icon']],
  ['lights', '💡', t3('Lights', 'लाइट', 'Light'), ['led', 'rgb', 'neo']],
  ['buzz', '🔊', t3('Buzzer & speaker', 'बज़र और स्पीकर', 'Buzzer aur speaker'), ['buzzer', 'speaker']],
  ['motor', '⚙️', t3('Motors, pumps & relays', 'मोटर, पंप और रिले', 'Motor, pump aur relay'), ['relay', 'servo', 'pump']],
  ['radio', '📡', t3('Radio', 'रेडियो', 'Radio'), ['radio']],
];
const BOARDS = [
  ['uno', t3('Arduino', 'Arduino', 'Arduino')], ['esp32', t3('ESP32', 'ESP32', 'ESP32')], ['pico', t3('Pico', 'Pico', 'Pico')],
  ['pi4', t3('Raspberry Pi', 'Raspberry Pi', 'Raspberry Pi')], ['microbit', t3('micro:bit', 'micro:bit', 'micro:bit')], ['none', t3('Battery only', 'सिर्फ़ बैटरी', 'Sirf battery')],
];
const IN_FAM = {}; for (const [k, , , ins] of TOPICS) for (const i of ins) IN_FAM[i] = k;
const OUT_FAM = {}; for (const [k, , , os] of OUTS) for (const o of os) OUT_FAM[o] = k;

export function boardOf(l) {
  const b = (l.factory && l.factory.board) || l.board || (l.group === 'microbit' ? 'microbit' : l.group === 'pi' ? 'pi4' : l.group === 'circuits' ? 'none' : 'uno');
  return b === 'nano' || b === 'mega' ? 'uno' : b;
}
export function topicOf(l) { return l.factory ? (IN_FAM[l.factory.inp] || 'other') : 'g:' + (l.group || 'basics'); }
function outOf(l) { return l.factory ? OUT_FAM[l.factory.out] || null : null; }
const rangeOf = (l) => { const m = /(\d+)(?:\s*[–-]\s*(\d+))?/.exec(String(l.cls || '')); return m ? [+m[1], +(m[2] || m[1])] : null; };
export function fitsClass(l, k) { const r = rangeOf(l); return !!r && +k >= r[0] && +k <= r[1]; }
// worked out once for every lesson (3800+): its topic, board, output, classes and words to search, so a tap re-filters fast
const META = new Map();
for (const l of LESSONS) {
  const tp = topicOf(l); const tdef = tp.startsWith('g:') ? GROUPS[tp.slice(2)] : TOPICS.find(([v]) => v === tp);
  META.set(l, { topic: tp, board: boardOf(l), out: outOf(l), cls: rangeOf(l), ic: tdef ? (tp.startsWith('g:') ? tdef[0] : tdef[1]) : (l.icon || '🔧'),
    words: ['en', 'hi', 'hg'].map((g) => String((l.title && l.title[g]) || '')).join(' ').toLowerCase() });
}
const COURSE = {}; for (const k of Object.keys(CURRICULUM)) COURSE[k] = new Set(CURRICULUM[k].map((x) => x.id));
const inCls = (l, k) => { const r = META.get(l).cls; return !!r && +k >= r[0] && +k <= r[1]; };
export const CLASSES = Object.keys(CURRICULUM).filter((k) => CURRICULUM[k].length || LESSONS.some((l) => inCls(l, k)));
const TOPIC_OPTS = TOPICS.concat([['other', '✳️', t3('Other', 'अन्य', 'Aur')]]).concat(Object.entries(GROUPS).map(([g, [ic, name]]) => ['g:' + g, ic, name]));
const BOARD_OPTS = BOARDS.map(([v, n]) => [v, '', n]);
// a board typed by name in the search box ("arduino", "raspberry", "battery"…)
const boardWords = (w) => new Set(BOARDS.filter(([v, n]) => v === w || (w.length >= 3 && ['en', 'hi', 'hg'].some((g) => n[g].toLowerCase().includes(w)))).map(([v]) => v));

export function installHome(app) {
  const $ = (s, r = document) => r.querySelector(s);
  const st = { open: false, cls: null, tab: 'course', topic: '', board: '', out: '', q: '', shown: 60, list: [], back: null };
  const el = document.createElement('div'); el.id = 'home'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'hm-title');
  el.innerHTML = '<div class="hm-box" data-dbz><div class="hm-head"><img src="brand/duet-stem-logo-light.png" alt="DUET STEM"><b class="hm-t" id="hm-title"></b><span class="hm-sp"></span>'
    + '<input type="search" class="hm-q" autocomplete="off" enterkeyhint="search"><button type="button" class="hm-dc btn"></button><button type="button" class="hm-x btn"></button></div>'
    + '<div class="hm-cls"></div><div class="hm-tabs"></div><div class="hm-fs"></div><div class="hm-n" aria-live="polite"></div><div class="hm-grid"></div><button type="button" class="hm-more btn"></button></div>';
  document.body.appendChild(el);
  const q = $('.hm-q', el), grid = $('.hm-grid', el);
  q.setAttribute('aria-label', tx(HW.search));
  q.oninput = () => { clearTimeout(st._qt); st._qt = setTimeout(() => { if (!st.open) return; const nq = q.value.trim(); if (nq !== st.q) st.topic = st.board = st.out = ''; st.q = nq; st.shown = 60; render(); }, 200); }; // a new word: in every topic and board (the chips then narrow it)
  // one listener for everything in the library (its buttons are drawn again and again)
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || !el.contains(b)) return;
    if (b.classList.contains('hm-x')) return close();
    if (b.classList.contains('hm-dc')) { location.href = '?dc=practice&lang=' + encodeURIComponent(app.lang); return; }
    if (b.classList.contains('hm-more')) { st.shown += 60; return cards(true); }
    if (b.classList.contains('hm-card')) { close(); return app.openLesson(b.dataset.id); }
    if (b.classList.contains('hm-k')) { st.cls = b.dataset.k || null; st.tab = st.cls ? 'course' : 'proj'; st.topic = st.board = st.out = ''; st.shown = 60; app.clsF = st.cls || ''; try { localStorage.setItem('rl360.cls', app.clsF); } catch (x) { /* private */ } app.renderStrip(); return render({ focus: '.hm-k[data-k="' + (st.cls || '') + '"]' }); }
    if (b.classList.contains('hm-tab')) { st.tab = b.dataset.tab; st.shown = 60; return render({ focus: '.hm-tab[data-tab="' + st.tab + '"]' }); }
    if (b.classList.contains('hm-c')) { const f = b.parentNode.dataset.f; st[f] = b.dataset.v; st.shown = 60; return render({ focus: `.hm-row[data-f="${f}"] .hm-c[data-v="${b.dataset.v}"]` }); }
  });
  el.addEventListener('pointerdown', (e) => { if (e.target === el) close(); }); // a tap outside the box
  addEventListener('keydown', (e) => {
    if (!st.open) return;
    if (e.key === 'Escape') { e.stopPropagation(); close(); return; }
    if (e.key === 'Tab') { // the keyboard stays inside the library while it is open
      const f = [...el.querySelectorAll('button:not([hidden]),input')].filter((x) => x.offsetParent !== null); if (!f.length) return;
      const a = f[0], z = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === a || !el.contains(document.activeElement))) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && (document.activeElement === z || !el.contains(document.activeElement))) { e.preventDefault(); a.focus(); }
    }
  }, true);

  const curCls = () => (CLASSES.includes(String(app.clsF)) ? String(app.clsF) : '');
  // the lessons the library shows now: a class's course, or the projects (for a class, or all), then the filters
  function pool() {
    const k = st.cls;
    if (k && st.tab === 'course' && !st.q) return (CURRICULUM[k] || []).map((x) => BY_ID[x.id] ? { l: BY_ID[x.id], n: x.n } : null).filter(Boolean);
    const inCourse = (k && COURSE[k]) || new Set();
    let list = LESSONS.filter((l) => !k || (st.q ? inCls(l, k) || inCourse.has(l.id) : inCls(l, k) && !inCourse.has(l.id)));
    if (st.q) { const w = st.q.toLowerCase(); const bws = boardWords(w); list = list.filter((l) => META.get(l).words.includes(w) || bws.has(META.get(l).board)); }
    return list.map((l) => ({ l, n: null }));
  }
  const pass = (m, skip) => (skip === 'topic' || !st.topic || m.topic === st.topic) && (skip === 'board' || !st.board || m.board === st.board) && (skip === 'out' || !st.out || m.out === st.out);
  function chips(kind, label, opts, items) {
    let n = 0; const cnt = {};
    for (const it of items) { const m = META.get(it.l); if (!pass(m, kind)) continue; n++; const v = m[kind]; if (v) cnt[v] = (cnt[v] || 0) + 1; }
    const cur = st[kind]; const shown = opts.filter(([v]) => cnt[v] || v === cur); if (shown.length < 2 && !cur) return '';
    return `<div class="hm-row" data-f="${kind}" role="group" aria-label="${esc(tx(label))}"><span class="hm-l">${esc(tx(label))}</span><button type="button" class="hm-c${cur ? '' : ' on'}" data-v="" aria-pressed="${!cur}">${esc(tx(HW.allT))} <small>${n}</small></button>`
      + shown.map(([v, ic, name]) => `<button type="button" class="hm-c${cur === v ? ' on' : ''}" data-v="${esc(v)}" aria-pressed="${cur === v}">${ic ? ic + ' ' : ''}${esc(tx(name))} <small>${cnt[v] || 0}</small></button>`).join('') + '</div>';
  }
  function card({ l, n }) {
    const m = META.get(l); const prog = app.progress || {};
    const locked = !l.free && !app.licensed; const cur = l.id === app.lessonId && app.mode === 'lesson';
    const bn = BOARDS.find(([v]) => v === m.board);
    return `<button type="button" class="hm-card${cur ? ' cur' : ''}${prog[l.id] ? ' ok' : ''}${locked ? ' lock' : ''}" data-id="${esc(l.id)}">`
      + `<span class="hm-i" aria-hidden="true">${n ? esc(String(n)) : m.ic}</span><span class="hm-tx"><span class="hm-tt">${esc(tx(l.title))}</span>`
      + `<span class="hm-m">${n ? esc(tx(HW.session, { n })) + ' · ' : ''}${bn ? esc(tx(bn[1])) : ''}${prog[l.id] ? ' · ✓ ' + esc(tx(HW.done)) : ''}${cur ? ' · ' + esc(tx(HW.now)) : ''}${locked ? ' · 🔒' : ''}</span></span></button>`;
  }
  // the cards: all of them again, or (Show more) only the next ones at the end
  function cards(more) {
    const list = st.list;
    if (more) grid.insertAdjacentHTML('beforeend', list.slice(st.shown - 60, st.shown).map(card).join(''));
    else grid.innerHTML = list.length ? list.slice(0, st.shown).map(card).join('') : `<div class="hm-none">${esc(tx(HW.none))}</div>`;
    const left = list.length - st.shown; const mb = $('.hm-more', el); mb.hidden = left <= 0; mb.textContent = tx(HW.more, { k: left });
    if (more) { const nx = grid.children[st.shown - 60]; if (nx) nx.focus({ preventScroll: true }); }
  }
  function render(opt = {}) {
    if (!st.open) return;
    $('.hm-t', el).textContent = tx(HW.title); q.placeholder = tx(HW.search); q.setAttribute('aria-label', tx(HW.search)); $('.hm-x', el).textContent = '✕ ' + tx(HW.back); $('.hm-dc', el).textContent = tx(HW.dc);
    $('.hm-cls', el).innerHTML = `<span class="hm-l">${esc(tx(HW.cls))}</span>` + CLASSES.map((k) => `<button type="button" class="hm-k${st.cls === k ? ' on' : ''}" data-k="${k}" aria-pressed="${st.cls === k}" aria-label="${esc(tx(HW.clsN, { n: k }))}">${k}</button>`).join('')
      + `<button type="button" class="hm-k all${!st.cls ? ' on' : ''}" data-k="" aria-pressed="${!st.cls}">${esc(tx(HW.all))}</button>`;
    const k = st.cls; const nCourse = k ? (CURRICULUM[k] || []).length : 0; if (st.tab === 'course' && !nCourse) st.tab = 'proj';
    let nProj = 0; if (!k) nProj = LESSONS.length; else for (const l of LESSONS) if (inCls(l, k) && !COURSE[k].has(l.id)) nProj++;
    $('.hm-tabs', el).innerHTML = st.q ? '' : (k && nCourse ? `<button type="button" class="hm-tab${st.tab === 'course' ? ' on' : ''}" data-tab="course" aria-pressed="${st.tab === 'course'}">${esc(tx(HW.course, { n: k, k: nCourse }))}</button>` : '')
      + `<button type="button" class="hm-tab${st.tab === 'proj' ? ' on' : ''}" data-tab="proj" aria-pressed="${st.tab === 'proj'}">${esc(tx(HW.projects, { k: nProj }))}</button>`;
    const items = pool(); const course = k && st.tab === 'course' && !st.q;
    $('.hm-fs', el).innerHTML = course ? '' : chips('topic', HW.topic, TOPIC_OPTS, items) + chips('board', HW.board, BOARD_OPTS, items) + chips('out', HW.out, OUTS, items);
    st.list = course ? items : items.filter((it) => pass(META.get(it.l)));
    $('.hm-n', el).textContent = st.list.length ? tx(HW.found, { k: st.list.length }) : '';
    const top = grid.scrollTop; cards(false);
    if (opt.keep) grid.scrollTop = top;
    else { grid.scrollTop = 0; const on = grid.querySelector('.hm-card.cur'); if (on) grid.scrollTop = Math.max(0, on.offsetTop - grid.offsetTop - 60); }
    if (opt.focus) { const f = el.querySelector(opt.focus); if (f) f.focus({ preventScroll: true }); } // the key that was pressed keeps the keyboard
  }
  function open(opts = {}) {
    clearTimeout(st._qt); if (!st.open) st.back = document.activeElement;
    st.open = true; el.hidden = false; document.body.classList.add('home-open');
    st.cls = opts.cls !== undefined ? opts.cls : curCls() || null; st.tab = opts.tab || (st.cls ? 'course' : 'proj');
    st.topic = st.board = st.out = ''; st.q = ''; q.value = ''; st.shown = 60;
    if (app.cancelDrag) app.cancelDrag();
    render();
    setTimeout(() => { if (!st.open) return; if (!matchMedia('(pointer: coarse)').matches) q.focus(); else { const f = el.querySelector('.hm-k.on'); if (f) f.focus({ preventScroll: true }); } }, 50);
  }
  function close() {
    if (!st.open) return; clearTimeout(st._qt);
    st.open = false; el.hidden = true; document.body.classList.remove('home-open');
    const b = st.back; st.back = null; if (b && b.focus && document.contains(b)) try { b.focus({ preventScroll: true }); } catch (e) { /* gone */ }
  }
  app.home = { open, close, get isOpen() { return st.open; }, render: () => render({ keep: true }) };
  // the language changes: the library too
  const ra = app.renderAll.bind(app); app.renderAll = function () { ra(); if (st.open) render({ keep: true }); };
}
