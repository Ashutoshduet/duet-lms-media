// DUET Science Lab 360 and the one-subject labs (Physics, Chemistry, Biology, Maths Lab 360) – Build 26: the Hindi
// narration made with Google Cloud Text-to-Speech plays from inside the APK's files (offline, the app's own address,
// the app bridge stubbed, no internet), and the credits say so.
//   v1 [hi] and [hg]: after "Try the free demo", a free demo experiment of this lab opens and its narration plays the
//      Hindi clip of its first line (voice/hi/<key>.mp3, the key of the line's Hindi text) from the app's own files:
//      it is playing (time moving, no media error); Hinglish students hear the same Hindi clips; nothing leaves the app
//   v2 the credits page names the read-aloud voices as they are now: English Piper + LJ Speech, Hindi and Hinglish made
//      for DUET STEM with Google Cloud Text-to-Speech; no Priyamvada / PravalX / BY-NC / non-commercial voice
// env as sci-smoke.cjs: ASSETS (the APK's assets folder), WORK, APPVER, PAGE, SUBJS
const { open, toDemo, sleep, SUBJS, HOST } = require('./sci-smoke.cjs');
const res = []; const ok = (n, c, x = '') => { res.push(c ? 1 : 0); console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${x !== '' ? '  ' + String(x).slice(0, 500) : ''}`); };
(async () => {
  const errs = [];
  for (const lang of ['hi', 'hg']) {
    const urls = []; const { ctx, p } = await open(lang, '', { name: 'voice-' + lang, urls });
    await toDemo(p);
    const id = await p.evaluate(async (S) => { const { BY_ID, subjOf } = await import('./js/experiments.js');
      const ids = [...app.demoSet].filter((i) => BY_ID[i] && S.includes(subjOf(BY_ID[i])));
      return ids.find((i) => !i.startsWith('open_')) || ids[0]; }, SUBJS);
    await p.evaluate((i) => { app.audio.voice = true; app.openExp(i); }, id);
    let r = null;
    for (let k = 0; k < 24; k++) {
      await sleep(500);
      r = await p.evaluate(() => { const a = app.audio.na; const e = app.runner.exp; const L = app.voiceLang();
        const first = e ? app.voiceUrl(`${app.runner.text('title', L)}.`) : null;
        return { exp: e && e.id, voiceLang: L, src: a.src.replace(/^.*\/app\//, ''), first, t: +a.currentTime.toFixed(2), d: +(a.duration || 0).toFixed(2), paused: a.paused, err: a.error ? a.error.code : 0 }; });
      if (r.src.includes('voice/hi/') && r.t > 0.6) break;
    }
    const clip = urls.find((u) => /\/voice\/hi\/[0-9a-z]+\.mp3$/.test(u)); const out = urls.filter((u) => !u.startsWith(`https://${HOST}/`) && !/^(data|blob):/.test(u));
    ok(`v1 [${lang}] a free demo experiment (${id}) opens and its Hindi narration plays from the app's own files (Hinglish hears the Hindi clips); nothing leaves the app`,
      r && r.exp === id && r.voiceLang === 'hi' && /voice\/hi\/[0-9a-z]+\.mp3$/.test(r.src) && !!r.first && r.src.endsWith(r.first) && r.t > 0.6 && r.d > 1 && !r.err && !!clip && !out.length && !p.errs.length,
      JSON.stringify({ r, clip: clip && clip.replace(/^.*\/app\//, ''), out: out.slice(0, 3), errs: p.errs.slice(0, 2) }));
    if (lang === 'hi') {
      const cr = await p.evaluate(async () => { const r = await fetch('credits.html'); return r.ok ? (await r.text()).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ') : ''; });
      const m = (cr.match(/Read-aloud voices:[^.]*\./) || [''])[0];
      ok('v2 the credits page: English read with Piper TTS and the LJ Speech voice, Hindi and Hinglish made for DUET STEM with Google Cloud Text-to-Speech; no Priyamvada / non-commercial voice',
        /Hindi and Hinglish made for DUET STEM with Google Cloud Text-to-Speech/.test(cr) && /LJ Speech/.test(cr) && !/Priyamvada|PravalX|AI4Bharat|BY-NC|non-commercial/i.test(cr), m);
    }
    errs.push(...p.errs); await ctx.close();
  }
  console.log(`${res.filter(Boolean).length}/${res.length} passed${errs.length ? ' · page errors: ' + errs.slice(0, 3).join(' | ') : ''}`);
  process.exit(res.every(Boolean) ? 0 : 1);
})().catch((e) => { console.log('ERR', e && e.stack || e); process.exit(2); });
