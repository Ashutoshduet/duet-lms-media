// DUET Robotics Lab 360 – Play release smoke test of the app's content as it is inside the APK (assets/app and
// assets/licences.json), served at the Android app's own address (https://appassets.androidplatform.net/app/…) with the
// app's bridge (window.DuetNative) stubbed, and NO internet (every other request is refused), as on a phone offline:
//   s1  the app opens in English, हिन्दी and Hinglish on its first screen (enter a code, or try the free demo), and
//       "Try the free demo" leaves free lesson 1 open
//   s2  the free demo lessons (meet, blink, ledres, and Meet the micro:bit) open without the code screen
//   s3  locked lessons (a robot car, the robot arm, an ESP32 and a Raspberry Pi lesson) show the code screen, not an
//       error, and "Back to the free demo" closes it; Free build shows it too
//   s4  the code screen's words in 3 languages: who gives the code, an e-mail for help (a mailto: link inside the app);
//       no price, buy, pay, renew or subscription words, no link to any web page
//   s5  a wrong code typed with no internet gives a message, not an error
//   s6  no page errors in the whole run
//   s7  the DUET STEM Challenge practice (3 tasks, checked on the device) opens in the free demo, offline
//   s8  the student's own page has no DUET Jugnu web link inside the Android app (the web keeps it); links that others
//       open (portfolio, class QR) use the lab's public web address, not the app-only appassets address
//   s9  the teacher's dashboard (teacher.html) inside the Android app: no link to another site, no PeerJS, no request
//       to any other site on opening; its online-class join QR code and "Copy link" are built from the lab's public
//       address (shareBase), not from the app-only page address
// env: ASSETS (the APK's assets folder), WORK (browser profiles)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const A = process.env.ASSETS, W = process.env.WORK; const HOST = 'appassets.androidplatform.net';
const MIME = { html: 'text/html; charset=utf-8', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', svg: 'image/svg+xml', glb: 'model/gltf-binary', woff2: 'font/woff2', ktx2: 'image/ktx2', hdr: 'application/octet-stream', wasm: 'application/wasm', mp3: 'audio/mpeg', ogg: 'audio/ogg' };
const res = []; const ok = (n, c, x = '') => { res.push(c ? 1 : 0); console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${x !== '' ? '  ' + String(x).slice(0, 400) : ''}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const VER = process.env.APPVER || '1.1.3'; // the versionName of the build under test (the app bridge's version())
const ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
async function serve(ctx, unlock, web) {
  await ctx.route('**/*', async (route) => {
    const u = new URL(route.request().url());
    if (u.host !== HOST) return route.abort('internetdisconnected');
    let p = decodeURIComponent(u.pathname); if (p === '/licences.json' || p === '/app/licences.json') p = '/licences.json';
    const f = path.join(A, p); if (!f.startsWith(A) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return route.fulfill({ status: 404, body: 'not found' });
    return route.fulfill({ status: 200, contentType: MIME[(f.split('.').pop() || '').toLowerCase()] || 'application/octet-stream', body: fs.readFileSync(f), headers: { 'Cache-Control': 'no-store' } });
  });
  await ctx.addInitScript(([unlock, web, ver]) => {
    if (!web) window.DuetNative = { platform: () => 'android', version: () => ver, vrMode() {}, deviceId: () => '0123456789abcdef0123456789abcdef', deviceName: () => 'Test Phone', openChrome(u) { window.__opened = u; }, openExternal(u) { window.__opened = u; } };
    if (unlock) setInterval(() => { const g = window.DuetGate; if (g && !g.__u) { g.__u = 1; g.allow = () => true; g.licensedFor = () => true; } if (g) g.state = 'ok'; }, 50);   // screenshots only: the full version without a code
  }, [!!unlock, !!web, VER]);
}
async function open(lang, q, o = {}) {
  const dir = path.join(W, 'rob-' + (o.name || 'smoke')); fs.rmSync(dir, { recursive: true, force: true });
  const ctx = await chromium.launchPersistentContext(dir, { viewport: o.vp || { width: 960, height: 540 }, deviceScaleFactor: o.dsf || 1, isMobile: true, hasTouch: true, args: ARGS, locale: lang === 'hi' ? 'hi-IN' : 'en-IN' });
  await serve(ctx, o.unlock, o.web); /* (o.web: the same files without the app bridge, as on the web) */ const p = ctx.pages()[0] || await ctx.newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message));
  await p.goto(`https://${HOST}/app/index.html?lang=${lang}${q ? '&' + q : ''}`, { waitUntil: 'load' });
  for (let i = 0; i < 120 && !(await p.evaluate(() => !!(window.app && window.app.lab)).catch(() => false)); i++) await sleep(500);
  await sleep(o.settle || 2500);
  return { ctx, p };
}
const gate = (p) => p.evaluate(() => { const g = document.getElementById('duet-gate'); const r = g && g.getBoundingClientRect(); return { active: !!(window.DuetGate && DuetGate.active), mode: window.DuetGate ? DuetGate.mode : '', shown: !!(g && getComputedStyle(g).display !== 'none' && getComputedStyle(g).visibility !== 'hidden' && r.width > 0 && r.height > 0), text: g ? g.innerText : '', links: g ? [...g.querySelectorAll('a[href]')].map((a) => a.href) : [] }; });
// the code screen's second button: "Try the free demo" on the first screen, "‹ Back to the free demo" on a locked part
async function toDemo(p) { const b = p.locator('#duet-gate button.alt').first(); if (await b.isVisible().catch(() => false)) await b.click(); else await p.keyboard.press('Escape'); await sleep(900); }
module.exports = { open, gate, toDemo, sleep, HOST };

if (require.main === module) (async () => {
  const errs = [];
  // s1, s2, s3, s4 in each language
  const gtext = {};
  for (const lang of ['en', 'hi', 'hg']) {
    const { ctx, p } = await open(lang, 'lesson=meet', { name: 'smoke-' + lang });
    const g0 = await gate(p); gtext['start-' + lang] = g0.text;
    await toDemo(p);
    const st = await p.evaluate(() => ({ mode: app.mode, id: app.lessonId, lang: document.documentElement.lang })); const g1 = await gate(p);
    ok(`s1 [${lang}] the app opens on its first screen (code or free demo); "Try the free demo" leaves free lesson 1 open`, g0.active && g0.shown && g0.mode === 'start' && !g1.active && st.mode === 'lesson' && st.id === 'meet' && st.lang === lang, JSON.stringify([g0.mode, g0.shown, st]));
    if (lang === 'en') {
      const free = [];
      for (const id of ['blink', 'ledres', 'mbmeet']) { await p.evaluate((i) => app.openLesson(i), id); await sleep(2500); const g = await gate(p); free.push([id, await p.evaluate(() => app.lessonId), g.active]); }
      ok('s2 the free demo lessons open without the code screen (meet, blink, ledres, mbmeet)', free.every(([id, got, act]) => id === got && !act), JSON.stringify(free));
    }
    const locked = [];
    for (const id of ['linecar', 'arm4', 'esp_meet', 'pi_linecar']) {
      const before = await p.evaluate(() => app.lessonId); await p.evaluate((i) => app.openLesson(i), id); await sleep(1500);
      const g = await gate(p); locked.push([id, g.active && g.shown, (await p.evaluate(() => app.lessonId)) === before]);
      if (id === 'linecar') { gtext['links-' + lang] = g.links; gtext[lang] = g.text; }
      await toDemo(p); locked.push([id + ' closed', !(await gate(p)).active, true]);
    }
    await p.evaluate(() => app.openFree()); await sleep(1200); const gf = await gate(p); locked.push(['free build', gf.active && gf.shown, true]);
    ok(`s3 [${lang}] locked lessons and Free build show the code screen (not an error) and it closes back to the demo`, locked.every(([, a, b]) => a && b), JSON.stringify(locked));
    errs.push(...p.errs.map((e) => lang + ': ' + e)); await ctx.close();
  }
  const BAD = /₹|\bRs\.?\s?\d|price|\bbuy\b|purchase|\bpay\b|payment|renew|subscri|pricing|ख़रीद|खरीद|कीमत|क़ीमत|मूल्य|भुगतान|सदस्यता|नवीनीकरण|kharid|keemat/i;
  const who = { en: /ask your school or DUET STEM/, hi: /विद्यालय या DUET STEM से पूछिए/, hg: /apne school ya DUET STEM se poochiye/ };
  const whoStart = { en: /school gets this code from DUET STEM/, hi: /DUET STEM से मिलता है/, hg: /DUET STEM se milta hai/ };
  ok('s4 the code screen says who gives the code and an e-mail for help, in 3 languages; no price / buy / pay / renew / subscription words; its only link is an e-mail',
    ['en', 'hi', 'hg'].every((l) => gtext[l] && who[l].test(gtext[l]) && whoStart[l].test(gtext['start-' + l] || '') && /info@duetpower\.in/.test(gtext[l]) && !BAD.test(gtext[l]) && !BAD.test(gtext['start-' + l] || '')
      && (gtext['links-' + l] || []).length === 1 && /^mailto:info@duetpower\.in/.test(gtext['links-' + l][0])),
    JSON.stringify({ en: (gtext.en || '').replace(/\s+/g, ' ').slice(0, 260), start: (gtext['start-en'] || '').replace(/\s+/g, ' ').slice(0, 200), links: gtext['links-en'] }));
  // s5: a wrong code with no internet
  { const { ctx, p } = await open('en', 'lesson=meet', { name: 'smoke-code' });
    await toDemo(p); await p.evaluate(() => app.openLesson('linecar')); await sleep(1200);
    const inp = p.locator('#duet-gate input').first(); await inp.fill('DUET-ABCD-EFGH-JKMN'); await p.locator('#duet-gate button.go').first().click(); await sleep(4000);
    const msg = (await p.locator('#duet-gate .m').first().innerText().catch(() => '')).trim();
    ok('s5 a wrong code with no internet gives a message, not an error', /No internet|not valid/i.test(msg) && !p.errs.length, msg + ' ' + p.errs.join(' / '));
    errs.push(...p.errs); await ctx.close(); }
  // s7: Challenge practice in the free demo
  { const { ctx, p } = await open('en', 'dc=practice', { name: 'smoke-dc', settle: 4000 });
    if ((await gate(p)).active) await toDemo(p); await sleep(1500);
    const r = await p.evaluate(() => { const e = document.getElementById('dcp'); const b = e && e.getBoundingClientRect(); return { shown: !!(b && b.width > 0 && b.height > 0), text: e ? e.innerText : '', mode: window.app && app.mode }; });
    const g = await gate(p);
    ok('s7 the Challenge practice (3 tasks) opens in the free demo, offline', r.shown && !g.active && r.mode === 'dc' && ['Nova', 'Orbit', 'Zenith'].every((t) => r.text.includes(t)) && !p.errs.length, r.text.replace(/\s+/g, ' ').slice(0, 200));
    errs.push(...p.errs); await ctx.close(); }
  // s8: the DUET Jugnu web link: not inside the Android app (window.DuetNative), still on the web
  { const has = {};
    for (const web of [false, true]) {
      const { ctx, p } = await open('en', 'lesson=meet', { name: 'smoke-me' + (web ? 'w' : ''), web, settle: 3000 });
      if ((await gate(p)).active) await toDemo(p);
      await p.click('#b-me'); await sleep(700); await p.fill('#sk-n', 'Test Student'); await p.click('#sk-go'); await sleep(1200);
      has[web ? 'web' : 'android'] = await p.evaluate(async () => ({ blox: !!document.querySelector('a[href*="duetblox"]'), teacher: !!document.querySelector('a[href="teacher.html"]'), share: (await import('./js/schoolkit.js')).shareBase() }));
      errs.push(...p.errs); await ctx.close();
    }
    ok('s8 no DUET Jugnu web link inside the Android app (the web keeps it); shared links use the public web address', has.android.teacher && !has.android.blox && has.web.teacher && has.web.blox && has.android.share === 'https://ashutoshduet.github.io/duet-lms-media/robotics/', JSON.stringify(has)); }
  // s9: the teacher's dashboard inside the Android app
  { const { ctx, p } = await open('en', 'lesson=meet', { name: 'smoke-teacher', settle: 2000 }); const urls = []; ctx.on('request', (q) => urls.push(q.url()));
    await p.goto(`https://${HOST}/app/teacher.html?lang=en`, { waitUntil: 'load' }); await sleep(3000);
    const r = await p.evaluate(async () => { const src = await (await fetch('js/teacher.js')).text(); return { title: document.title, links: [...document.querySelectorAll('a[href]')].map((a) => a.href), peer: !!window.peerjs,
      share: /const LAB = new URL\('index\.html', shareBase\(\)\)\.href/.test(src) && /const link = LAB \+ '\?join=' \+ code;/.test(src) && /\$\('#t-cl'\)\.onclick = async \(\) => \{ await copyText\(link\)/.test(src) && /qrSvg\(link\)/.test(src),
      base: (await import('./js/schoolkit.js')).shareBase() }; });
    const ext = r.links.filter((h) => !h.startsWith('https://appassets.androidplatform.net/')); const other = urls.filter((u) => !u.startsWith('https://appassets.androidplatform.net/'));
    ok('s9 teacher.html in the app: no link to another site, no PeerJS, no request to another site; the join QR and "Copy link" use the public address', /Teacher dashboard/.test(r.title) && !ext.length && !r.peer && !urls.some((u) => /peerjs/i.test(u)) && !other.length && r.share && r.base === 'https://ashutoshduet.github.io/duet-lms-media/robotics/',
      JSON.stringify({ title: r.title, links: r.links.length, ext, other: other.slice(0, 3), share: r.share, base: r.base }));
    errs.push(...p.errs); await ctx.close(); }
  ok('s6 no page errors', !errs.length, errs.slice(0, 5).join(' / '));
  const n = res.filter(Boolean).length; console.log(`${n} passed, ${res.length - n} failed  [rob-smoke]`);
})().catch((e) => { console.log('ERR', e.stack || e.message); process.exit(1); });
