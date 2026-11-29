// DUET Robotics Lab 360: the guide on the step card, so a student always knows where a part or a wire goes and what the
// finished project looks like — the way Tinkercad Circuits shows a circuit, with the bench's own real-looking parts:
//   • on a place or wire step: a picture of just that spot of the finished project (seen from above), the wire to lay
//     glowing from A to B, and its two ends named under it ("A: HC-SR04 TRIG (51f) → B: pin 9")
//   • A and B tags on the bench itself, on the two ends of the wire to lay
//   • 🔌 Diagram: the whole finished project from above, every wire numbered, with the table "from → to" and where
//     every part's pins go
//   • ▶ Show me: does this step for the student (puts the part in, lays the wire, makes the code change, runs it)
//   • ⚡ Build it all: does every step up to the first one the student must do with their own hands (press, turn,
//     move a hand near), then runs it: the actual result, there to try
//   • the project card's "How to connect" gets the picture, and a new tab "Build it for real" (realbuild.js)
import { tx } from './i18n.js';
import * as D from './diagram.js';
import { photo } from './photo.js';
import { sheet, esc } from './schoolkit.js';
import { RB, libsOf, uploadSteps, troubleFor, fileName, expected } from './realbuild.js';

const t3 = (en, hi, hg) => ({ en, hi, hg });
export const G = {
  show: t3('▶ Show me', '▶ करके दिखाइए', '▶ Karke dikhaiye'),
  showT: t3('Do this step for me, so I see where it goes', 'यह क़दम मेरे लिए कीजिए, ताकि मैं देखूँ कि कहाँ लगता है', 'Yeh step mere liye kijiye, taaki main dekhoon kahan lagta hai'),
  all: t3('⚡ Build all', '⚡ पूरा बनाइए', '⚡ Poora banaiye'),
  allT: t3('Build the whole project and run it, to see the result', 'पूरा प्रोजेक्ट बनाकर चलाइए, नतीजा देखने के लिए', 'Poora project banakar chalaiye, result dekhne ke liye'),
  diag: D.DW.btn, where: t3('Where it goes — tap for the whole diagram', 'कहाँ लगेगा — पूरे डायग्राम के लिए छूइए', 'Kahan lagega — poore diagram ke liye touch kijiye'),
  ends: t3('A: {a}  →  B: {b}', 'A: {a}  →  B: {b}', 'A: {a}  →  B: {b}'),
  place: t3('The glowing outline is where it goes.', 'चमकती रेखा वाली जगह पर लगेगा।', 'Chamakti line wali jagah par lagega.'),
  yourTurn: t3('Built and running. Now do this step yourself: {s}', 'बन गया और चल रहा है। अब यह क़दम खुद कीजिए: {s}', 'Ban gaya aur chal raha hai. Ab yeh step khud kijiye: {s}'),
  allDone: t3('Built and running: this is the finished project.', 'बन गया और चल रहा है: यही पूरा प्रोजेक्ट है।', 'Ban gaya aur chal raha hai: yahi poora project hai.'),
  cant: t3('That spot is taken: take away what is there first (or Reset the lesson).', 'वह जगह भरी है: पहले वहाँ से हटाइए (या पाठ फिर से शुरू कीजिए)।', 'Woh jagah bhari hai: pehle wahan se hataiye (ya lesson phir se shuru kijiye).'),
  photoWait: t3('Taking the picture of the finished project…', 'पूरे प्रोजेक्ट की तस्वीर बन रही है…', 'Poore project ki tasveer ban rahi hai…'),
};
const $ = (s) => document.querySelector(s);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CSS = `.g-inset{float:right;width:min(48%,380px);margin:2px 0 4px 12px;border-radius:10px;overflow:hidden;cursor:zoom-in;background:#fff;box-shadow:0 0 0 1px rgba(255,255,255,.12)}
.g-inset svg{display:block;width:100%;height:auto;aspect-ratio:2.4}#c-x:after{content:'';display:block;clear:both}.g-cap{font-size:12.5px;color:#ffcf8a;margin:3px 0 0;font-weight:600}
.g-tag{position:fixed;z-index:4;pointer-events:none;transform:translate(-50%,-140%);background:#ff8a00;color:#fff;font:700 12px/1.2 Inter,system-ui,sans-serif;padding:3px 7px;border-radius:9px;box-shadow:0 2px 8px #0006;white-space:nowrap;display:none}
.g-tag b{display:inline-block;background:#fff;color:#ff8a00;border-radius:50%;width:1.33em;height:1.33em;text-align:center;line-height:1.33em;margin-right:.33em;font-size:.92em}html.duet-board .g-tag{font-size:calc(12px * var(--dbz,1));padding:.25em .6em}
.g-tag:after{content:'';position:absolute;left:50%;bottom:-6px;margin-left:-6px;border:6px solid transparent;border-bottom:0;border-top-color:#ff8a00}
#b-show,#b-all,#b-diag{white-space:nowrap;padding-left:10px;padding-right:10px}#card{max-width:860px}#b-show{background:#2b5d3a;border-color:#3f8a55}.g-big{background:#fff;border-radius:10px;overflow:auto;max-height:64vh}.g-big svg{display:block;width:100%;height:auto}@media (min-width:820px){.g-big svg{min-width:760px}}
.g-zoom{display:flex;gap:6px;margin:6px 0}.g-real ol{padding-left:20px;margin:6px 0}.g-real li{margin:4px 0}.g-real pre{background:#0b0f15;color:#e6e1d6;border-radius:8px;padding:10px;max-height:260px;overflow:auto;font-size:12.5px;white-space:pre}
.g-real h3{margin:14px 0 4px}.g-real .lib{font-family:var(--mono,monospace);font-size:12.5px}${D.DG_CSS}`;

// ------------------------------------------------------------ the pictures
function insetSvg(id, i, ph) { return D.svg(id, { step: i, crop: true, aspect: 2.4, photo: ph || undefined }); }
function capOf(id, i, s) {
  if (s.k === 'place') return tx(G.place);
  const e = D.nowEnds(id, i); return e.length ? tx(G.ends, { a: e[0].name, b: e[1].name }) : '';
}
export function openDiagram(app, id, step) {
  const L = app.rt.lesson && app.rt.lesson.id === id ? app.rt.lesson : null; if (!id) return;
  let zoom = 1;
  const pic = (ph) => D.svg(id, { step, photo: ph || undefined });
  const html = `<h2>${esc(tx(D.DW.title))}</h2><p class="mute">${esc(tx(D.DW.sub))}</p>
    <div class="g-zoom"><button class="btn sm" data-z="-1">−</button><button class="btn sm" data-z="1">+</button><span class="mute" id="g-wait">${esc(tx(G.photoWait))}</span></div>
    <div class="g-big" id="g-big">${pic(null)}</div>${D.tableHTML(id, step)}${D.pinMapHTML(id)}`;
  const box = sheet(html, { wide: true });
  const big = box.querySelector('#g-big');
  const setZoom = () => { const s = big.querySelector('svg'); if (s) s.style.width = (100 * zoom) + '%'; };
  for (const b of box.querySelectorAll('[data-z]')) b.onclick = () => { zoom = Math.max(1, Math.min(4, zoom * (+b.dataset.z > 0 ? 1.5 : 1 / 1.5))); setZoom(); };
  photo(app, id).then((ph) => { const w = box.querySelector('#g-wait'); if (w) w.textContent = ''; if (ph && big.isConnected) { big.innerHTML = pic(ph); setZoom(); } });
  void L;
}

// ------------------------------------------------------------ doing a step for the student
function doStep(app, s) {
  const r = app.rt;
  if (s.k === 'place') { const q = s.place; if (app.lab.byTag(q.tag)) return true; const p = app.lab.addPart(q.type, q.props, q.at, q.rot, q.tag); if (!p) { app.toast(tx(G.cant), 'bad'); return false; } if (app.sound && app.sound.click) app.sound.click(); return true; }
  if (s.k === 'wire') { if (r.conn(s.wire[0], s.wire[1])) return true; const g = r.ghostWire(s.wire); if (!g) { app.toast(tx(G.cant), 'bad'); return false; } app.makeWire(g[0], g[1]); return true; }
  if (s.k === 'edit' && s.set) { let v = app.code(); for (const [re, nv] of s.set) v = v.replace(re, nv); app.editor.value = v; app.onEdit(v); app.run(); return true; }
  if (s.k === 'run') { app.run(); return true; }
  if (s.k === 'check') { app.check(); return true; }
  if (s.k === 'tap' && s.region) { app.tapRegion(s.region); return true; }
  return false;
}
export const canDo = (s) => !!s && ['place', 'wire', 'edit', 'run', 'check', 'tap'].includes(s.k) && !(s.k === 'edit' && !s.set) && !(s.k === 'tap' && !s.region);
async function waitDone(app, ms) { const r = app.rt; const t0 = performance.now(); while (performance.now() - t0 < ms) { if (r.doneSteps.has(r.i) || r.stepDone(r.step)) return true; await sleep(120); } return false; }
async function buildAll(app) {
  const r = app.rt; if (!r.lesson || app._building) return; app._building = true; const Ls = r.lesson; app.renderCard();
  const still = (i) => app.mode === 'lesson' && r.lesson === Ls && r.i >= i; // (the student left the lesson, went back or reset it: stop)
  try {
    for (let guard = 0; guard < 120 && still(r.i); guard++) {
      const s = r.step, i = r.i; if (!s) break;
      if (s.k === 'watch' && !r.stepDone(s)) { // something to watch: the sketch running shows it by itself (a few seconds)
        if (app.lab.mcu && app.lab.mcu.state !== 'running' && app.run) app.run();
        const ok = await waitDone(app, 10000); if (!still(i)) break; if (!ok) { app.toast(tx(G.yourTurn, { s: tx(s.do) }), 'good', 7000); break; }
      }
      if (s.k === 'act' && !r.stepDone(s)) { app.toast(tx(G.yourTurn, { s: tx(s.do) }), 'good', 7000); break; }
      if (!(r.doneSteps.has(r.i) || r.stepDone(s))) {
        if (!canDo(s)) { if (s.do) app.toast(tx(G.yourTurn, { s: tx(s.do) }), 'good', 7000); break; }
        if (!doStep(app, s)) break; if (!(await waitDone(app, s.k === 'run' || s.k === 'edit' ? 4000 : 1500))) break; await sleep(260);
      }
      if (!still(i)) break; if (r.i > i) continue; // (it went on to the next step by itself)
      if (r.i >= Ls.steps.length - 1) { app.toast(tx(G.allDone), 'good', 5000); break; }
      clearTimeout(app._adv); app.next(); await sleep(220); if (!still(i + 1)) break; // (Back or Reset meanwhile: stop)
    }
  } finally { app._building = false; app.renderCard(); }
}

// ------------------------------------------------------------ the project card: How to connect, Build it for real
export function connHTML(app, L) { // the picture (filled in when ready), then the card's own list
  const id = 'g-cp-' + L.id.replace(/\W/g, '');
  setTimeout(() => photo(app, L.id).then((ph) => { const el = document.getElementById(id); if (el && ph) el.innerHTML = D.svg(L.id, { photo: ph }); }), 0);
  return `<div class="g-big" id="${id}" style="max-height:46vh">${D.svg(L.id, {})}</div>${D.pinMapHTML(L.id)}`;
}
export function realHTML(app, L, code, bomRows) {
  const kind = (L.board || 'uno'); void kind;
  if (!code.trim() || L.group === 'circuits') return `<div class="g-real"><p>${esc(tx(RB.noCode))}</p>${D.tableHTML(L.id)}</div>`;
  const libs = libsOf(L, code); const fn = fileName(L); const see = expected(L);
  const blob = 'data:text/plain;charset=utf-8,' + encodeURIComponent(code);
  return `<div class="g-real"><p class="mute">${esc(tx(RB.intro))}</p>
    <h3>${esc(tx(RB.parts))}</h3><ul>${bomRows.map((b) => `<li>${esc(b.name)}${b.n > 1 ? ' × ' + b.n : ''}</li>`).join('')}</ul>
    <h3>${esc(tx(RB.wire))}</h3><p class="mute">${esc(tx(RB.wireTip))}</p>${D.tableHTML(L.id)}${D.pinMapHTML(L.id)}
    <h3>${esc(tx(RB.code))}</h3><div class="row"><button class="btn sm" id="g-copy">${esc(tx(RB.copy))}</button><a class="btn sm" download="${esc(fn)}" href="${blob}">${esc(tx(RB.dl, { f: fn }))}</a></div><pre>${esc(code)}</pre>
    <h3>${esc(tx(RB.upload))}</h3><ol>${uploadSteps(L, code).map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
    <p><b>${esc(tx(RB.libs))}:</b></p>${libs.some(([, v]) => v) ? `<ul>${libs.filter(([, v]) => v).map(([k, v]) => `<li><span class="lib">${esc(k)}</span> → ${esc(v)}</li>`).join('')}</ul>` : `<p class="mute">${esc(tx(RB.libsNone))}</p>`}
    ${see.length ? `<h3>${esc(tx(RB.see))}</h3><ul>${see.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}
    <h3>${esc(tx(RB.trouble))}</h3><ul>${troubleFor(L).map((s) => `<li>${esc(s)}</li>`).join('')}</ul></div>`;
}
export function bindReal(box, code) {
  const b = box.querySelector('#g-copy'); if (!b) return;
  b.onclick = async () => { try { await navigator.clipboard.writeText(code); } catch (e) { const ta = document.createElement('textarea'); ta.value = code; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e2) { /* */ } ta.remove(); } b.textContent = tx(RB.copied); };
}

// ------------------------------------------------------------ in the lab
export function installGuide(app) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const bar = $('#c-b'); if (!bar) return;
  const mk = (id, title, fn) => { const b = document.createElement('button'); b.className = 'btn'; b.id = id; b.onclick = fn; bar.insertBefore(b, $('#b-check')); return b; };
  const bShow = mk('b-show', '', () => { const s = app.rt.step; if (canDo(s)) doStep(app, s); });
  const bAll = mk('b-all', '', () => buildAll(app));
  const bDiag = mk('b-diag', '', () => app.rt.lesson && openDiagram(app, app.rt.lesson.id, app.rt.i));
  const tags = ['A', 'B'].map((k) => { const d = document.createElement('div'); d.className = 'g-tag'; d.innerHTML = `<b>${k}</b><span></span>`; document.body.appendChild(d); return d; });
  let insetKey = '', insetHTML = '';
  const W = (name, f) => { const o = app[name].bind(app); app[name] = (...a) => f(o, ...a); };
  W('renderCard', (o) => {
    o(); const r = app.rt, Ls = r.lesson, s = r.step; if (app.mode !== 'lesson' || !Ls || !s) return;
    bShow.textContent = tx(G.show); bShow.title = tx(G.showT); bShow.style.display = canDo(s) && !(r.doneSteps.has(r.i) || r.stepDone(s)) ? '' : 'none';
    bAll.textContent = tx(G.all); bAll.title = tx(G.allT); bAll.style.display = r.complete ? 'none' : ''; bAll.disabled = !!app._building;
    bDiag.textContent = tx(G.diag); bDiag.title = tx(D.DW.title);
    if ((s.k === 'wire' || s.k === 'place') && !(r.doneSteps.has(r.i) || r.stepDone(s)) && !app.isPhoneish()) {
      const i = r.i, key = Ls.id + '|' + i + '|' + (app.lang || '');
      if (key !== insetKey) {
        insetKey = key; const cap = `<p class="g-cap">${esc(capOf(Ls.id, i, s))}</p>`; insetHTML = `<div class="g-inset" title="${esc(tx(G.where))}">${insetSvg(Ls.id, i, null)}</div>${cap}`;
        photo(app, Ls.id).then((ph) => {
          if (!ph || insetKey !== key) return; const svg2 = insetSvg(Ls.id, i, ph); insetHTML = `<div class="g-inset" title="${esc(tx(G.where))}">${svg2}</div>${cap}`;
          const el = document.querySelector('#c-x .g-inset'); if (el) el.innerHTML = svg2;
        });
      }
      const x = $('#c-x'); const cut = insetHTML.indexOf('<p class="g-cap">'); x.insertAdjacentHTML('afterbegin', insetHTML.slice(0, cut)); x.insertAdjacentHTML('beforeend', insetHTML.slice(cut)); const el = x.querySelector('.g-inset'); if (el) el.onclick = () => openDiagram(app, Ls.id, i);
    }
  });
  // A and B on the bench: the two ends of the wire this step asks for
  let ends = null, endsKey = '';
  W('frame', (o, ...a) => {
    o(...a);
    const r = app.rt, s = r.step; const show = app.mode === 'lesson' && s && s.k === 'wire' && !(app.xr && app.xr.session) && !(r.doneSteps.has(r.i) || r.stepDone(s));
    if (!show) { if (ends) { ends = null; endsKey = ''; for (const t of tags) t.style.display = 'none'; } return; }
    const key = r.lesson.id + '|' + r.i + '|' + app.lab.version;
    if (key !== endsKey) { endsKey = key; const g = r.ghostWire(s.wire); const names = g ? D.liveEnds(app.lab, g) : []; ends = g ? g.map((e, k) => ({ e, name: names[k] ? names[k].name : '' })) : null; if (ends) ends.forEach((x, k) => { tags[k].querySelector('span').textContent = x.name; }); }
    if (!ends) { for (const t of tags) t.style.display = 'none'; return; }
    ends.forEach((x, k) => { const t = tags[k], pos = app.lab.epPos(x.e); if (!pos) { t.style.display = 'none'; return; } const p = app.stage.toScreen(pos); if (p.z > 1) { t.style.display = 'none'; return; } t.style.display = 'block'; t.style.left = p.x + 'px'; t.style.top = p.y + 'px'; });
  });
  app.showMe = () => { const s = app.rt.step; return canDo(s) ? doStep(app, s) : false; };
  app.buildAll = () => buildAll(app);
  app.openDiagram = (step) => app.rt.lesson && openDiagram(app, app.rt.lesson.id, step === undefined ? app.rt.i : step);
}
