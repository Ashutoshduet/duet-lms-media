// DUET Science Lab 360 – every experiment of the full version opens inside the APK's files (offline, the app's own
// address, the app bridge stubbed; the full version switched on in this test browser only), with no page error.
// env: ASSETS, WORK, PART (e.g. 2/4: the second quarter of the list) – run the parts one after another
const { open, sleep, SUBJS } = require('./sci-smoke.cjs');
(async () => {
  const [k, n] = (process.env.PART || '1/1').split('/').map(Number);
  const { ctx, p } = await open('en', '', { name: 'all', unlock: true, settle: 2000 });
  const ids = await p.evaluate(async (S) => { const { BY_ID, subjOf } = await import('./js/experiments.js'); return Object.keys(BY_ID).filter((i) => S.includes(subjOf(BY_ID[i]))); }, SUBJS); // (a one-subject lab: its own subject's experiments)
  const per = Math.ceil(ids.length / n); const mine = ids.slice((k - 1) * per, k * per); const bad = []; let opened = 0; const t0 = Date.now();
  for (const id of mine) {
    const before = p.errs.length;
    try { await p.evaluate((i) => app.openExp(i), id); } catch (e) { bad.push(id + ': ' + e.message.slice(0, 120)); continue; }
    let cur = null; for (let i = 0; i < 24; i++) { await sleep(250); cur = await p.evaluate(() => app.runner.exp && app.runner.exp.id).catch(() => null); if (cur === id) break; }
    if (cur === id) opened++; else bad.push(id + ': did not open (' + cur + ')');
    if (p.errs.length > before) bad.push(id + ': ' + p.errs.slice(before).join(' / ').slice(0, 160));
  }
  const locked = await p.evaluate(() => !!document.getElementById('lic'));
  console.log(`${!bad.length && !locked ? 'PASS' : 'FAIL'}  s8 [part ${k}/${n}] every experiment opens with no page error: ${opened}/${mine.length} of ${ids.length} (${Math.round((Date.now() - t0) / 1000)} s)${bad.length ? '  ' + bad.slice(0, 6).join(' | ') : ''}${locked ? '  code screen shown' : ''}`);
  await ctx.close();
})().catch((e) => { console.log('ERR', e.stack || e.message); process.exit(1); });
