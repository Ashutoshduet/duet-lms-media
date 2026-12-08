// Google Play screenshots of the DUET Quest apps (Drone Simulator, Human Body 360, Solar System 360) from the app's own
// files as they are inside the APK (quest-smoke.cjs serves them offline at the Android app's address, bridge stubbed).
// The full version is switched on in this test browser only: a made-up code's activation in local storage and a
// test-only code list that lists it (no real school code is used or needed).
// env: ASSETS, WORK, APP, OUT (folder for the PNGs), SIZE (phone 1920×1080 | tab7 1920×1200 | tab10 2560×1600),
// SCENES (comma list of scene names, default all of the app's), UILANG (UI language where the app has one)
const { open, gate, sleep, run, setLang, codeHash } = require('./quest-smoke.cjs');
const fs = require('fs'), path = require('path');
const APP = process.env.APP, OUT = process.env.OUT, SIZE = process.env.SIZE || 'phone';
// phone: 960 × 540 CSS px (the earlier DUET packs); phone2: 800 × 450 CSS px, the size of a real phone held sideways
// (apps that switch to their phone layout below 520 px of height, such as Human Body 360, show it)
const VP = { phone: [{ width: 960, height: 540 }, 2], phone2: [{ width: 800, height: 450 }, 2.4], tab7: [{ width: 960, height: 600 }, 2], tab10: [{ width: 1280, height: 800 }, 2] }[SIZE];
const key = async (p, k, ms = 80) => { await p.keyboard.down(k); await sleep(ms); await p.keyboard.up(k); };
// the drone: climb by holding the throttle until it is h metres above the ground (camera drone: auto take-off first)
const climb = async (p, h, maxS = 25) => { for (let i = 0; i < maxS * 5; i++) { const y = await p.evaluate(() => { const D = DUET_SIM; return D.drone.pos.y - D.terrainH(D.drone.pos.x, D.drone.pos.z); }); if (y >= h) break; await p.keyboard.down('KeyW'); await sleep(200); } await p.keyboard.up('KeyW'); };
const fly = async (p, map, drone, mission, view) => {
  await run(p, `DUET_SIM.loadMap('${map}'); DUET_SIM.selectDrone('${drone}'); DUET_SIM.mission.start('${mission}'); DUET_SIM.S.mission = '${mission}'; document.getElementById('bFly').click(); return true`); await sleep(2500);
};
const SCENES = {
  // Drone Simulator: [name, what to do, UI language] (English, हिन्दी and Hinglish across the set)
  drone: [
    ['1-village-chase', async (p) => { await fly(p, 'village', 'camera', 'free'); await key(p, 'KeyT'); await sleep(3000); await climb(p, 14); await p.keyboard.down('ArrowUp'); await sleep(1800); await p.keyboard.up('ArrowUp'); await sleep(2500); }, 'en'],
    ['2-camera-screen', async (p) => { await fly(p, 'village', 'camera', 'free'); await key(p, 'KeyT'); await sleep(3000); await climb(p, 22); await run(p, "DUET_SIM.S.view = 'fpv'; return true"); await p.keyboard.down('ArrowUp'); await sleep(1500); await p.keyboard.up('ArrowUp'); await sleep(2500); }, 'hi'],
    ['3-solar-inspection', async (p) => { await fly(p, 'solar', 'camera', 'inspect'); await key(p, 'KeyT'); await sleep(3000); await climb(p, 18); await p.keyboard.down('ArrowUp'); await sleep(2500); await p.keyboard.up('ArrowUp'); await sleep(2500); }, 'hg'],
    ['4-fpv-race', async (p) => { await fly(p, 'village', 'racer', 'race'); await sleep(7000); }, 'en'],
    ['5-valley-rescue', async (p) => { await fly(p, 'valley', 'camera', 'rescue'); await key(p, 'KeyT'); await sleep(3000); await climb(p, 25); await sleep(2000); }, 'hi'],
    ['6-menu', async (p) => { await run(p, "DUET_SIM.loadMap('solar'); DUET_SIM.selectDrone('camera'); DUET_SIM.S.mission = 'inspect'; DUET_SIM.mission.start('inspect'); document.getElementById('menu').hidden = false; document.getElementById('bMenu') && 0; return true"); await sleep(2500); await run(p, "document.getElementById('menu').hidden = false; window.scrollTo(0, 0); return true"); await sleep(800); }, 'hi'],
    ['7-lesson', async (p) => { await fly(p, 'village', 'camera', 'lesson'); await sleep(2500); }, 'hg'],
    ['8-code-screen', async (p) => { await run(p, "DuetGate.state = 'need'; DuetGate.open('locked'); return true"); await sleep(800); }, 'hi'],
  ],
  // Human Body 360: [name, what to do, UI language]
  body: [
    ['1-heart-lab', async (p) => { await run(p, "await app.openLab('heart', 2, false); return true"); await sleep(5000); }, 'en'],
    ['2-breathing', async (p) => { await run(p, "app.startJourney('breathing', 5, false); return true"); await sleep(5000); }, 'hi'],
    ['3-brain-lab', async (p) => { await run(p, "await app.openLab('brain', 1, false); return true"); await sleep(5000); }, 'hg'],
    ['4-explore-part', async (p) => { await run(p, "app.explore(); app.selectPart('femur', { from: 'list' }); return true"); await sleep(4000); }, 'en'],
    ['5-take-apart', async (p) => { await run(p, "app.startDismantle('organs'); return true"); await sleep(5000); }, 'hi'],
    ['6-put-back-game', async (p) => { await run(p, "app.startGame('organs'); return true"); await sleep(4000); }, 'en'],
    ['7-ask', async (p) => { await run(p, "app.cls.openAsk(); await new Promise((r) => setTimeout(r, 400)); await app.cls.ask('What does the heart do?'); return true"); await sleep(1500); }, 'en'],
    ['8-code-screen', async (p) => { await run(p, "DuetGate.state = 'need'; DuetGate.open('locked'); return true"); await sleep(800); }, 'hi'],
  ],
  // Solar System 360 (its screens are English; the code screen follows the narration language)
  // Solar System 360: [name, what to do, UI language] (English, हिन्दी and Hinglish across the set)
  space: [
    ['1-solar-system', async (p) => { await run(p, "location.hash = '#home'; return true"); await sleep(6000); }, 'en'],
    ['2-jupiter', async (p) => { await run(p, "location.hash = '#jupiter'; return true"); await sleep(6000); }, 'hi'],
    ['3-spacecraft', async (p) => { await run(p, "location.hash = '#craft-jwst'; return true"); await sleep(9000); }, 'hg'],
    ['4-chandrayaan3-landing', async (p) => { await run(p, "location.hash = '#land-chandrayaan3'; await new Promise((r) => setTimeout(r, 2500)); document.querySelector('#landDetail').scrollIntoView({ block: 'start' }); return true"); await sleep(3000); }, 'en'],
    ['5-milky-way', async (p) => { await run(p, "location.hash = '#sky'; return true"); await sleep(8000); }, 'hi'],
    ['6-ar-vr', async (p) => { await run(p, "location.hash = '#xr'; return true"); await sleep(6000); }, 'hg'],
    ['7-gallery', async (p) => { await run(p, "location.hash = '#gallery'; return true"); await sleep(5000); }, 'en'],
    ['8-code-screen', async (p) => { await run(p, "try { localStorage.setItem('ss360-narr', 'hi'); } catch (e) {} DuetGate.state = 'need'; DuetGate.open('locked'); return true"); await sleep(800); }, 'hi'],
  ],
};
(async () => {
  const GOOD = 'DUET-TEST-ZZZZ-0007', h = codeHash(GOOD);
  const store = { 'duet.lic.v1': JSON.stringify({ h, u: '2099-12-31', a: [APP], n: '', k: '0007', t: Date.now() }) };
  const route = (ctx) => ctx.route(/^https:\/\/appassets\.androidplatform\.net\/licences\.json/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ codes: { [h]: { u: '2099-12-31', a: [APP], n: 0 } } }) }));
  const want = (process.env.SCENES || '').split(',').filter(Boolean); fs.mkdirSync(OUT, { recursive: true });
  for (const [name, fn, lang0] of SCENES[APP]) { const lang = lang0 || process.env.UILANG || 'en';
    if (want.length && !want.some((w) => name.startsWith(w))) continue;
    const t0 = Date.now(); const { ctx, p } = await open({ name: 'shot', store, route, vp: VP[0], dsf: VP[1], settle: 3000 });
    if (lang !== 'en') await setLang(p, lang);
    await fn(p); const g = await gate(p);
    const f = path.join(OUT, `${name}-${lang}.png`); await p.screenshot({ path: f });
    console.log(`SHOT ${path.basename(f)} ${SIZE} ${((Date.now() - t0) / 1000).toFixed(0)}s gate=${g.shown} errors=${p.errs.length}${p.errs.length ? ' ' + p.errs[0].slice(0, 120) : ''}`);
    await ctx.close();
  }
})().catch((e) => { console.log('ERR', e.stack || e.message); process.exit(1); });
