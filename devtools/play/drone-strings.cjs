// Records every text the Drone Simulator shows on a phone (DOM text, titles and the on-screen display drawn on canvases)
// while it goes through its screens, maps, drones, missions and key commands – the list the Hindi / Hinglish texts
// (drone/js/i18n.js) are made for. Uses quest-smoke.cjs's offline server and stub. env: ASSETS, WORK, APP=drone, OUT (json)
const { open, sleep, run, codeHash } = require('./quest-smoke.cjs');
const fs = require('fs');
(async () => {
  const h = codeHash('DUET-TEST-ZZZZ-0007');
  const store = { 'duet.lic.v1': JSON.stringify({ h, u: '2099-12-31', a: ['drone'], n: '', k: '0007', t: Date.now() }) };
  const route = (ctx) => ctx.route(/^https:\/\/appassets\.androidplatform\.net\/licences\.json/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ codes: { [h]: { u: '2099-12-31', a: ['drone'], n: 0 } } }) }));
  const PH = process.env.PHASE || 'menus';
  const { ctx, p } = await open({ name: 'strings', store, route, vp: { width: 800, height: 450 }, dsf: 1, settle: 1500 });
  await p.evaluate(() => {
    const S = window.__seen = new Map(); const add = (t, where) => { t = String(t || '').replace(/\s+/g, ' ').trim(); if (t && /[A-Za-z]{2}/.test(t)) S.set(t, S.get(t) || where); };
    const walk = (n) => { if (n.nodeType === 3) { const pe = n.parentElement; if (pe && !/^(SCRIPT|STYLE)$/.test(pe.tagName)) add(n.data, 'dom'); return; } if (n.nodeType !== 1) return; for (const a of ['title', 'aria-label', 'placeholder']) if (n.getAttribute && n.getAttribute(a)) add(n.getAttribute(a), 'attr'); n.childNodes.forEach(walk); };
    walk(document.body); new MutationObserver((ms) => ms.forEach((m) => { if (m.type === 'characterData') add(m.target.data, 'dom'); m.addedNodes.forEach(walk); if (m.type === 'attributes') walk(m.target); })).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['title', 'aria-label', 'placeholder'] });
    const ft = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (t, ...a) { add(t, 'canvas'); return ft.call(this, t, ...a); };
    const st = CanvasRenderingContext2D.prototype.strokeText; CanvasRenderingContext2D.prototype.strokeText = function (t, ...a) { add(t, 'canvas'); return st.call(this, t, ...a); };
  });
  const D = (code) => run(p, code);
  const key = async (k, ms = 120) => { await p.keyboard.down(k); await sleep(ms); await p.keyboard.up(k); await sleep(250); };
  if (PH === 'menus') for (const m of ['village', 'solar', 'valley']) {
    await D(`DUET_SIM.loadMap('${m}'); return true`); await sleep(800);
    for (const d of ['racer', 'camera', 'whoop']) {
      await D(`DUET_SIM.selectDrone('${d}'); document.getElementById('menu').hidden = false; return true`);
      await p.evaluate(() => { const b = document.querySelector('#missionSeg button'); if (b) b.click(); }); await sleep(300);
      const ms = await p.evaluate(() => [...document.querySelectorAll('#missionSeg button')].map((b) => b.dataset.m));
      for (const x of ms) { await p.evaluate((x) => { const b = document.querySelector(`#missionSeg button[data-m="${x}"]`); if (b) b.click(); }, x); await sleep(250);
        const modes = await p.evaluate(() => [...document.querySelectorAll('#modeSeg button')].map((b) => b.dataset.m));
        for (const md of modes) { await p.evaluate((md) => { const b = document.querySelector(`#modeSeg button[data-m="${md}"]`); if (b) b.click(); }, md); await sleep(150); } }
      await p.evaluate(() => { document.getElementById('bSet2').click(); }); await sleep(400); await p.evaluate(() => document.getElementById('bSetClose').click());
    }
  }
  if (PH === 'menus') { await p.evaluate(() => { document.getElementById('bHelp').click(); }); await sleep(300); await p.evaluate(() => document.getElementById('bHelpClose').click());
  await p.evaluate(() => { document.getElementById('bGal').click(); }); await sleep(300); await p.evaluate(() => document.getElementById('bGalClose').click()); }
  // flights: every mission with the camera drone and the racer, and the key commands
  const FL = [['village', 'free', 'camera'], ['village', 'lesson', 'camera'], ['village', 'race', 'racer'], ['solar', 'inspect', 'camera'], ['valley', 'rescue', 'camera'], ['village', 'free', 'racer'], ['village', 'free', 'whoop']];
  for (const [m, x, d] of PH.startsWith('fly:') ? [FL[+PH.slice(4)]] : []) {
    await D(`DUET_SIM.loadMap('${m}'); DUET_SIM.selectDrone('${d}'); DUET_SIM.S.mission = '${x}'; DUET_SIM.mission.start('${x}'); document.getElementById('bFly').click(); return true`); await sleep(1500);
    for (const k of ['Enter', 'KeyT', 'KeyW', 'KeyC', 'KeyC', 'KeyC', 'KeyC', 'KeyK', 'KeyJ', 'KeyJ', 'Space', 'KeyH', 'KeyL', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'KeyB', 'KeyB', 'KeyI', 'KeyI', 'KeyG', 'KeyG', 'KeyN', 'KeyN', 'KeyO', 'KeyO', 'KeyZ', 'KeyZ', 'BracketLeft', 'BracketRight', 'KeyM', 'KeyM', 'KeyP', 'KeyP', 'KeyX', 'KeyV', 'KeyV', 'KeyR', 'KeyE']) await key(k, k === 'KeyW' ? 1500 : 120);
    await sleep(600); await p.evaluate(() => { document.getElementById('bMenu').click(); }); await sleep(500);
  }
  // the class sheet and the code screen
  if (PH === 'menus') await p.evaluate(() => { const c = window.DUET_SIM.cls; if (c) c.openPage('join'); }); await sleep(400); await p.evaluate(() => { const c = window.DUET_SIM.cls; if (c) c.closePage(); });
  if (PH === 'menus') { await p.evaluate(() => { DuetGate.state = 'need'; DuetGate.open('locked'); }); await sleep(300); }
  let prev = []; try { prev = JSON.parse(fs.readFileSync(process.env.OUT, 'utf8')); } catch (e) {}
  const out = await p.evaluate(() => [...window.__seen.entries()]);
  const all = new Map(prev); for (const [k, v] of out) if (!all.has(k)) all.set(k, v);
  fs.writeFileSync(process.env.OUT, JSON.stringify([...all.entries()], null, 0)); console.log(PH, 'strings', out.length, 'total', all.size, 'errors', p.errs.length, p.errs.slice(0, 3).join(' / '));
  await ctx.close();
})().catch((e) => { console.log('ERR', e.stack || e.message); process.exit(1); });
