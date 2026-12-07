// DUET Robotics Lab 360 – Google Play screenshots from the app's content as inside the APK (rob-smoke.cjs serves it at
// the Android app's address, offline). Lessons outside the free demo are opened with the full version switched on in
// the test browser only (no school code is used or needed). SIZES=phone|tab7|tab10, SHOTS=<out dir>, ASSETS, WORK.
const path = require('path'), fs = require('fs');
const { open, toDemo, sleep } = require('./rob-smoke.cjs');
const OUT = process.env.SHOTS; fs.mkdirSync(OUT, { recursive: true });
const SIZES = { phone: { vp: { width: 960, height: 540 }, dsf: 2 }, tab7: { vp: { width: 960, height: 600 }, dsf: 2 }, tab10: { vp: { width: 1280, height: 800 }, dsf: 2 } };
const PLAN = {
  phone: [['1-blink-en', 'en', 'blink'], ['2-ledres-hi', 'hi', 'ledres'], ['3-linecar-en', 'en', 'linecar'], ['4-arm-hg', 'hg', 'arm4'],
          ['5-esp32-en', 'en', 'esp_meet'], ['6-pi4-en', 'en', 'pi_linecar'], ['7-library-hi', 'hi', '#home'], ['8-code-screen-en', 'en', '#gate']],
  tab7: [['1-blink-en', 'en', 'blink'], ['3-linecar-en', 'en', 'linecar'], ['4-arm-en', 'en', 'arm4'], ['7-library-en', 'en', '#home']],
  tab10: [['1-blink-en', 'en', 'blink'], ['3-linecar-en', 'en', 'linecar'], ['5-esp32-en', 'en', 'esp_meet'], ['7-library-en', 'en', '#home']],
};
(async () => {
  for (const size of (process.env.SIZES || 'phone').split(',')) {
    const s = SIZES[size]; const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
    for (const [name, lang, what] of PLAN[size]) {
      if (only && !only.some((o) => name.startsWith(o))) continue;
      const gate = what === '#gate';
      const { ctx, p } = await open(lang, 'lesson=' + (what.startsWith('#') ? 'meet' : what), { name: 'shot', vp: s.vp, dsf: s.dsf, unlock: !gate, settle: 6000 });
      if (!gate) { const g = await p.evaluate(() => !!(window.DuetGate && DuetGate.active)); if (g) await toDemo(p); }
      if (!what.startsWith('#')) { const cur = await p.evaluate(() => app.lessonId); if (cur !== what) { await p.evaluate((i) => app.openLesson(i), what); await sleep(6000); } }
      if (what === '#home') { await p.evaluate(() => app.home.open()); await sleep(2500); }
      if (gate) { await toDemo(p); await p.evaluate(() => app.openLesson('linecar')); await sleep(1500); }
      const f = path.join(OUT, `${size}-${name}.png`); await p.screenshot({ path: f });
      console.log('shot', path.basename(f), p.errs.length ? 'errors: ' + p.errs.slice(0, 2).join(' / ') : '');
      await ctx.close();
    }
  }
})().catch((e) => { console.log('ERR', e.stack || e.message); process.exit(1); });
