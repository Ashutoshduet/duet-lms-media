// DUET Science Lab 360 – Google Play screenshots from the app's content as inside the APK (sci-smoke.cjs serves it at the
// Android app's address, offline). Experiments outside the free demo are opened with the full version switched on in the
// test browser only (no school code is used or needed). SIZES=phone|tab7|tab10, ONLY=<name prefixes>, SHOTS=<out dir>,
// APP=science|physics|chemistry|biology|maths (with PAGE and SUBJS for sci-smoke.cjs's open())
const path = require('path'), fs = require('fs');
const { open, toDemo, sleep } = require('./sci-smoke.cjs');
const OUT = process.env.SHOTS; fs.mkdirSync(OUT, { recursive: true });
// phone: a phone held sideways (800 × 450 CSS px, the app's phone layout: the bench in view, the list behind the menu
// button) at 2.4× = 1920 × 1080; tablets: 1920 × 1200 and 2560 × 1600
const SIZES = { phone: { vp: { width: 800, height: 450 }, dsf: 2.4 }, tab7: { vp: { width: 960, height: 600 }, dsf: 2 }, tab10: { vp: { width: 1280, height: 800 }, dsf: 2 } };
// [name, lang, what, the step to play up to (the experiment runs itself, 4× speed), seconds more]
const PLANS = {
  science: {
    phone: [['1-chem-en', 'en', 'mg_burn', 2, 4], ['2-tyndall-hi', 'hi', 'tyndall', 1, 4], ['3-bio-hg', 'hg', 'bio8_onion_peel', 7, 4], ['4-maths-en', 'en', 'm10_quadratic_tiles', 2, 3],
            ['5-phys-en', 'en', 'p7_torch', 9, 3], ['6-list-hi', 'hi', '#list'], ['7-ask-en', 'en', '#ask'], ['8-code-screen-en', 'en', '#code']],
    tab7: [['1-chem-en', 'en', 'mg_burn', 2, 4], ['2-tyndall-en', 'en', 'tyndall', 1, 4], ['3-bio-en', 'en', 'bio8_onion_peel', 7, 4], ['6-list-en', 'en', '#list']],
    tab10: [['1-chem-en', 'en', 'mg_burn', 2, 4], ['3-bio-en', 'en', 'bio8_onion_peel', 7, 4], ['4-maths-en', 'en', 'm10_quadratic_tiles', 2, 3], ['6-list-en', 'en', '#list']],
    ask: ['mg_burn', 'Why does magnesium burn with a bright white light?'], code: 'chinarose' },
  physics: {
    phone: [['1-torch-en', 'en', 'p7_torch', 9, 3], ['2-compass-hi', 'hi', 'p8_compass_wire', 9, 3], ['3-freefall-hg', 'hg', 'pw9_free_fall', 9, 3], ['4-magnets-en', 'en', 'p6_magnetic_materials', 9, 3],
            ['5-reflection-en', 'en', 'p10_reflection', 3, 3], ['6-list-hi', 'hi', '#list'], ['7-ask-en', 'en', '#ask'], ['8-code-screen-en', 'en', '#code']],
    tab7: [['1-torch-en', 'en', 'p7_torch', 9, 3], ['2-compass-en', 'en', 'p8_compass_wire', 9, 3], ['3-freefall-en', 'en', 'pw9_free_fall', 9, 3], ['6-list-en', 'en', '#list']],
    tab10: [['1-torch-en', 'en', 'p7_torch', 9, 3], ['4-magnets-en', 'en', 'p6_magnetic_materials', 9, 3], ['5-reflection-en', 'en', 'p10_reflection', 3, 3], ['6-list-en', 'en', '#list']],
    ask: ['p7_torch', 'Why does a torch need two cells the right way round?'], code: null },
  chemistry: {
    phone: [['1-magnesium-en', 'en', 'mg_burn', 2, 4], ['2-tyndall-hi', 'hi', 'tyndall', 1, 4], ['3-iron-nail-hg', 'hg', 'fe_cuso4', 9, 3], ['4-turmeric-en', 'en', 'turmeric', 9, 3],
            ['5-electrolysis-en', 'en', 'electrolysis10', 9, 3], ['6-list-hi', 'hi', '#list'], ['7-ask-en', 'en', '#ask'], ['8-code-screen-en', 'en', '#code']],
    tab7: [['1-magnesium-en', 'en', 'mg_burn', 2, 4], ['2-tyndall-en', 'en', 'tyndall', 1, 4], ['3-iron-nail-en', 'en', 'fe_cuso4', 9, 3], ['6-list-en', 'en', '#list']],
    tab10: [['1-magnesium-en', 'en', 'mg_burn', 2, 4], ['4-turmeric-en', 'en', 'turmeric', 9, 3], ['5-electrolysis-en', 'en', 'electrolysis10', 9, 3], ['6-list-en', 'en', '#list']],
    ask: ['mg_burn', 'Why does magnesium burn with a bright white light?'], code: null },
  biology: {
    phone: [['1-onion-cells-en', 'en', 'bio8_onion_peel', 7, 4], ['2-desert-hi', 'hi', 'bw6_desert', 9, 3], ['3-coral-reef-hg', 'hg', 'bw9_reef_phyla', 2, 3], ['4-lotus-pond-en', 'en', 'bw6_pond_adapt', 9, 3],
            ['5-stomata-en', 'en', 'bio10_stomata', 9, 3], ['6-list-hi', 'hi', '#list'], ['7-ask-en', 'en', '#ask'], ['8-code-screen-en', 'en', '#code']],
    tab7: [['1-onion-cells-en', 'en', 'bio8_onion_peel', 7, 4], ['2-desert-en', 'en', 'bw6_desert', 9, 3], ['3-coral-reef-en', 'en', 'bw9_reef_phyla', 2, 3], ['6-list-en', 'en', '#list']],
    tab10: [['1-onion-cells-en', 'en', 'bio8_onion_peel', 7, 4], ['4-lotus-pond-en', 'en', 'bw6_pond_adapt', 9, 3], ['5-stomata-en', 'en', 'bio10_stomata', 9, 3], ['6-list-en', 'en', '#list']],
    ask: ['bio8_onion_peel', 'Why do onion cells have a cell wall?'], code: null }, // (the list shows Class 8: its microscope experiments are in Hindi and Hinglish too since 1.1.1)
  maths: {
    phone: [['1-circle-area-en', 'en', 'w10_circle_rings', 9, 3], ['2-railway-hi', 'hi', 'w7_rail_lines', 9, 3], ['3-train-speed-hg', 'hg', 'w8_train_speed', 9, 3], ['4-flagpole-en', 'en', 'w10_flagpole', 9, 3],
            ['5-mangoes-en', 'en', 'w3_mango_tally', 9, 3], ['6-list-hi', 'hi', '#list'], ['7-ask-en', 'en', '#ask'], ['8-code-screen-en', 'en', '#code']],
    tab7: [['1-circle-area-en', 'en', 'w10_circle_rings', 9, 3], ['2-railway-en', 'en', 'w7_rail_lines', 9, 3], ['3-train-speed-en', 'en', 'w8_train_speed', 9, 3], ['6-list-en', 'en', '#list']],
    tab10: [['1-circle-area-en', 'en', 'w10_circle_rings', 9, 3], ['4-flagpole-en', 'en', 'w10_flagpole', 9, 3], ['5-mangoes-en', 'en', 'w3_mango_tally', 9, 3], ['6-list-en', 'en', '#list']],
    ask: ['w10_circle_rings', 'Why is the area of a circle πr²?'], code: null },
};
const APPN = process.env.APP || 'science'; const PLAN = PLANS[APPN];
async function waitExp(p, id) { for (let i = 0; i < 40; i++) { await sleep(500); if (await p.evaluate(() => app.runner.exp && app.runner.exp.id).catch(() => null) === id) return true; } return false; }
(async () => {
  for (const size of (process.env.SIZES || 'phone').split(',')) {
    const s = SIZES[size]; const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
    for (const [name, lang, what, upTo = 0, secs = 0] of PLAN[size]) {
      if (only && !only.some((o) => name.startsWith(o))) continue;
      const code = what === '#code';
      const { ctx, p } = await open(lang, 'mute&speed=4', { name: 'shot', vp: s.vp, dsf: s.dsf, unlock: !code, settle: 4000 });
      if (code) { await toDemo(p); await p.evaluate(async (c) => { const { BY_ID, subjOf } = await import('./js/experiments.js'); const id = c || Object.values(BY_ID).find((x) => x.cls === 10 && app.isLocked(x.id) && (!window.DUET_APP || subjOf(x) === window.DUET_APP)).id; app.openExp(id); }, PLAN.code); await sleep(1500); }
      else if (what === '#list') { await p.evaluate((c) => { app.ui.setClass(c); app.ui.renderAll(); document.body.classList.add('list-open'); }, PLAN.listClass || 8); await sleep(2500); }
      else if (what === '#ask') { await p.evaluate((i) => app.openExp(i), PLAN.ask[0]); await waitExp(p, PLAN.ask[0]); await p.evaluate(async (q) => { app.cls.openAsk(); await app.cls.ask(q); }, PLAN.ask[1]); await sleep(2000); }
      else { await p.evaluate((i) => app.openExp(i), what); await waitExp(p, what); await sleep(2500); await p.evaluate(() => app.runner.play());
        const last = await p.evaluate((n) => Math.min(n, app.runner.exp.steps.length - 1), upTo); for (let k = 0; k < 120 && (await p.evaluate(() => app.runner.i)) < last; k++) await sleep(500); await sleep(secs * 1000); }
      const f = path.join(OUT, `${size}-${name}.png`); await p.screenshot({ path: f });
      console.log('shot', path.basename(f), p.errs.length ? 'errors: ' + p.errs.slice(0, 2).join(' / ') : '');
      await ctx.close();
    }
  }
})().catch((e) => { console.log('ERR', e.stack || e.message); process.exit(1); });
