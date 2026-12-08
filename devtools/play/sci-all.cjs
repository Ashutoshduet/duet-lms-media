// DUET Science Lab 360 (and the one-subject labs) – every experiment of the full version opens inside the APK's files
// (offline, the app's own address, the app bridge stubbed; the full version switched on in this test browser only), with
// no page error, and shows the language picked: with UI_LANG=hi or UI_LANG=hg the card's title, chapter and first step are
// the Hindi / Hinglish texts themselves, never the English ones in their place.
// s12 (part 1, any UI_LANG): every experiment of every subject has Hindi and Hinglish for its title, chapter, kind, aim,
// steps, observation, conclusion, safety note and viva; and every line the narrator reads in this lab (title, aim, steps,
// conclusion) has its English and Hindi clip inside the app (Hinglish students hear the Hindi clips).
// env: ASSETS, WORK, PART (e.g. 2/4: the second quarter of the list), UI_LANG (en | hi | hg) – run the parts one after another
const fs = require('fs'), path = require('path');
const { open, sleep, SUBJS } = require('./sci-smoke.cjs');
const A = process.env.ASSETS, LANG = /^(en|hi|hg)$/.test(process.env.UI_LANG || '') ? process.env.UI_LANG : 'en';
(async () => {
  const [k, n] = (process.env.PART || '1/1').split('/').map(Number);
  const { ctx, p } = await open(LANG, '', { name: 'all', unlock: true, settle: 2000 });
  if (k === 1) {
    const r = await p.evaluate(async (S) => {
      const { ALL_EXPERIMENTS, subjOf } = await import('./js/experiments.js');
      const vkey = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };
      const words = (t) => /[A-Za-z]{4,}/.test(String(t || '').replace(/\b(Ch|NCERT|CBSE)\b/g, '')); // a formula needs no translation
      const gaps = []; const chk = (o, what, id) => { if (!o) return; if (typeof o === 'string') { if (words(o)) gaps.push(id + ' ' + what + ' (English only)'); return; } if (!words(o.en)) return;
        if (!o.hi || !/[ऀ-ॿ]/.test(o.hi)) gaps.push(id + ' ' + what + ' hi'); if (!o.hg) gaps.push(id + ' ' + what + ' hg'); };
      const clips = new Set(); const say = (o, end = '') => { if (!o) return; for (const L of ['en', 'hi']) { const t = (o[L] || o.en || '') + end; if (t !== end) clips.add(L + '/' + vkey(t)); } };
      for (const e of ALL_EXPERIMENTS) {
        chk(e.title, 'title', e.id); chk(e.ch, 'chapter', e.id); chk(e.kind, 'kind', e.id); chk(e.aim, 'aim', e.id);
        e.steps.forEach((s, i) => { chk(s.do, 'step ' + (i + 1) + ' do', e.id); chk(s.see, 'step ' + (i + 1) + ' see', e.id); chk(s.why, 'step ' + (i + 1) + ' why', e.id); });
        const R = e.result || {}; chk(R.obs, 'observation', e.id); chk(R.concl, 'conclusion', e.id); chk(R.safety, 'safety', e.id); (R.viva || []).forEach((v, i) => { chk(v.q, 'viva ' + (i + 1), e.id); chk(v.a, 'viva ' + (i + 1), e.id); });
        if (!S.includes(subjOf(e))) continue; // narration: only this lab's own experiments travel with it
        say(e.title, '.'); say(e.aim); say(R.concl); for (const s of e.steps) { say(s.do); say(s.see); say(s.why); }
      }
      const urls = [...clips].map((c) => [c, new URL('voice/' + c + '.mp3', document.baseURI).pathname]);
      return { n: ALL_EXPERIMENTS.length, gaps, urls, listed: app.voiceSet ? [...clips].filter((c) => !app.voiceSet.has(c)) : null };
    }, SUBJS);
    const noFile = r.urls.filter(([, u]) => !fs.existsSync(path.join(A, decodeURIComponent(u)))).map(([c]) => c);
    const ok = !r.gaps.length && !noFile.length && r.listed && !r.listed.length;
    console.log(`${ok ? 'PASS' : 'FAIL'}  s12 all ${r.n} experiments of every subject have Hindi and Hinglish texts (title, chapter, kind, aim, steps, result, safety, viva); this lab's ${r.urls.length} narration lines (${SUBJS.join(', ')}) all have their English and Hindi clips in the app${ok ? '' : '  ' + JSON.stringify({ gaps: r.gaps.slice(0, 8), nGaps: r.gaps.length, noFile: noFile.slice(0, 6), nNoFile: noFile.length, notInManifest: (r.listed || ['no manifest']).slice(0, 6) })}`);
  }
  const ids = await p.evaluate(async (S) => { const { BY_ID, subjOf } = await import('./js/experiments.js'); return Object.keys(BY_ID).filter((i) => S.includes(subjOf(BY_ID[i]))); }, SUBJS); // (a one-subject lab: its own subject's experiments)
  const per = Math.ceil(ids.length / n); const mine = ids.slice((k - 1) * per, k * per); const bad = []; let opened = 0; const t0 = Date.now();
  for (const id of mine) {
    const before = p.errs.length;
    try { await p.evaluate((i) => app.openExp(i), id); } catch (e) { bad.push(id + ': ' + e.message.slice(0, 120)); continue; }
    let cur = null; for (let i = 0; i < 24; i++) { await sleep(250); cur = await p.evaluate(() => app.runner.exp && app.runner.exp.id).catch(() => null); if (cur === id) break; }
    if (cur === id) opened++; else bad.push(id + ': did not open (' + cur + ')');
    if (LANG !== 'en' && cur === id) { // the card shows this language's own texts, not English put in their place
      const c = await p.evaluate((L) => { const e = app.runner.exp; const g = (s) => (document.querySelector(s) || {}).textContent || ''; const s0 = e.steps[0] && e.steps[0].do;
        return { title: !!(e.title[L] && g('#s-title').includes(e.title[L])), chapter: !!(e.ch[L] && g('#s-kicker').includes(e.ch[L])), step: !s0 || !!(s0[L] && g('#s-text').includes(s0[L])), dev: L !== 'hi' || /[ऀ-ॿ]/.test(g('#s-title')) }; }, LANG);
      if (!(c.title && c.chapter && c.step && c.dev)) bad.push(id + ': ' + LANG + ' card ' + JSON.stringify(c));
    }
    if (p.errs.length > before) bad.push(id + ': ' + p.errs.slice(before).join(' / ').slice(0, 160));
  }
  const locked = await p.evaluate(() => !!document.getElementById('lic'));
  console.log(`${!bad.length && !locked ? 'PASS' : 'FAIL'}  s8 [part ${k}/${n}${LANG !== 'en' ? ', ' + LANG : ''}] every experiment opens with no page error${LANG !== 'en' ? ' and its card in ' + LANG + ' (title, chapter, first step)' : ''}: ${opened}/${mine.length} of ${ids.length} (${Math.round((Date.now() - t0) / 1000)} s)${bad.length ? '  ' + bad.slice(0, 6).join(' | ') : ''}${locked ? '  code screen shown' : ''}`);
  await ctx.close();
})().catch((e) => { console.log('ERR', e.stack || e.message); process.exit(1); });
