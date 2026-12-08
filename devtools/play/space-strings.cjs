// Records the short texts Solar System 360 shows on its pages inside the Android app (visible DOM text up to 90
// characters, button tips, words drawn on canvases): the list its Hindi / Hinglish screens (space/js/i18n.js) are made
// for. Uses quest-smoke.cjs's offline server and stub. env: ASSETS, WORK, APP=space, OUT (json)
const { open, sleep, run, codeHash } = require('./quest-smoke.cjs');
const fs = require('fs');
(async () => {
  const h = codeHash('DUET-TEST-ZZZZ-0007');
  const store = { 'duet.lic.v1': JSON.stringify({ h, u: '2099-12-31', a: ['space'], n: '', k: '0007', t: Date.now() }) };
  const route = (ctx) => ctx.route(/^https:\/\/appassets\.androidplatform\.net\/licences\.json/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ codes: { [h]: { u: '2099-12-31', a: ['space'], n: 0 } } }) }));
  const { ctx, p } = await open({ name: 'strings', store, route, vp: { width: 960, height: 540 }, dsf: 1, settle: 1500 });
  await p.evaluate(() => {
    const S = window.__seen = new Map(); window.__add = (t, where) => { t = String(t || '').replace(/\s+/g, ' ').trim(); if (t && t.length <= 90 && /[A-Za-z]{2}/.test(t) && !S.has(t)) S.set(t, where); };
    const ft = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (t, ...a) { window.__add(t, 'canvas'); return ft.call(this, t, ...a); };
  });
  const grab = () => p.evaluate(() => { const vis = (e) => e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const e = n.parentElement; if (e && !/^(SCRIPT|STYLE)$/.test(e.tagName) && vis(e)) window.__add(n.data, 'dom:' + location.hash); }
    for (const e of document.querySelectorAll('[title],[aria-label],[placeholder]')) if (vis(e)) for (const a of ['title', 'aria-label', 'placeholder']) if (e.getAttribute(a)) window.__add(e.getAttribute(a), 'attr'); });
  const pages = (process.env.PAGES || 'home,sun,mercury,venus,earth,moon,mars,jupiter,saturn,uranus,neptune,planets,moons,sky,craft,land,land-chandrayaan3,land-apollo11,land-perseverance,compare,gallery,missions,tools,xr').split(',');
  for (const pg of pages) { await run(p, `location.hash = '#${pg}'; return true`); await sleep(1800); await grab(); }
  const out = await p.evaluate(() => [...window.__seen.entries()]);
  let prev = []; try { prev = JSON.parse(fs.readFileSync(process.env.OUT, 'utf8')); } catch (e) {}
  const all = new Map(prev); for (const [k, v] of out) if (!all.has(k)) all.set(k, v);
  fs.writeFileSync(process.env.OUT, JSON.stringify([...all.entries()], null, 0)); console.log('strings', out.length, 'total', all.size, 'errors', p.errs.length, p.errs.slice(0, 3).join(' / '));
  await ctx.close();
})().catch((e) => { console.log('ERR', e.stack || e.message); process.exit(1); });
