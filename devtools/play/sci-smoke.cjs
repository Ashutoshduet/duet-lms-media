// DUET Science Lab 360 – Google Play release smoke test of the app's content as it is inside the APK (assets/app and
// assets/licences.json), served at the Android app's own address (https://appassets.androidplatform.net/app/…) with the
// app's bridge (window.DuetNative) stubbed, and NO internet (every other request is refused), as on a phone offline:
//   s1  the app opens in English, हिन्दी and Hinglish on its code screen (enter a code, or try the free demo), and
//       "Try the free demo" leaves the lab open
//   s2  every free demo experiment (the Open Labs and the first experiment of each class in each subject) opens without
//       the code screen
//   s3  locked experiments (chemistry, physics, maths, biology, several classes) show the code screen, not an error, in
//       3 languages, and "Back to the free demo" closes it; "Enter your DUET STEM code" in the list opens it too
//   s4  the code screen's words in 3 languages: who gives the code, an e-mail for help (its only link, mailto:); no
//       price, buy, pay, renew or subscription words
//   s5  a wrong code typed with no internet gives a message, not an error
//   s6  no page errors in the whole run
//   s7  inside the Android app: no link to another site on the main page, no "coming soon" subjects, the class sheet
//       says the class goes through the DUET STEM relay, Ask has no microphone and never sends a question out (even
//       with a tutor address saved), a teacher's "open another app" message has no link
//   s9  a code already used on all its devices: the message names the number of devices ("3") in English, हिन्दी and
//       Hinglish, on the screen and in the headset's own text – never a raw "{m}"
//   s10 right after a valid code: Burning magnesium ribbon (Class 10 chemistry), Onion peel cells (Class 8 biology) and
//       a locked experiment open, with no code screen (the App access instructions for Google's reviewers)
//   (s9 and s10 use two made-up test codes in a test-only code list served in this browser, and a stubbed device
//    register; no real school code is used or needed)
// env: ASSETS (the APK's assets folder), WORK (browser profiles), APPVER (versionName), PARTS (main = s1–s4, more = s5,
// s7 and s11 (the credits page), codes = s9 and s10; default all – each call on the owner's computer must stay under 3 minutes).
// The one-subject labs made from the same code (Physics, Chemistry, Biology, Maths Lab 360): PAGE (physics/index.html),
// SUBJS (physics), ACCESS (the experiments named in the Play App access text, e.g. p10_lens_images,p8_electromagnet).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const A = process.env.ASSETS, W = process.env.WORK, VER = process.env.APPVER || '1.1.0'; const HOST = 'appassets.androidplatform.net';
const PAGE = process.env.PAGE || 'index.html', SUBJS = (process.env.SUBJS || 'chemistry,physics,maths,biology').split(','), ACCESS = (process.env.ACCESS || 'fe_cuso4,bio9_spirogyra').split(',');
const MIME = { html: 'text/html; charset=utf-8', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', svg: 'image/svg+xml', glb: 'model/gltf-binary', gltf: 'model/gltf+json', bin: 'application/octet-stream', woff2: 'font/woff2', ktx2: 'image/ktx2', hdr: 'application/octet-stream', wasm: 'application/wasm', mp3: 'audio/mpeg', ogg: 'audio/ogg', opus: 'audio/ogg', m4a: 'audio/mp4', mp4: 'video/mp4', webm: 'video/webm', txt: 'text/plain' };
const res = []; const ok = (n, c, x = '') => { res.push(c ? 1 : 0); console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${x !== '' ? '  ' + String(x).slice(0, 400) : ''}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'];
async function serve(ctx, unlock, web, urls) {
  await ctx.route('**/*', async (route) => {
    const u = new URL(route.request().url()); if (urls) urls.push(u.href);
    if (u.host !== HOST) return route.abort('internetdisconnected');
    let p = decodeURIComponent(u.pathname); if (p === '/licences.json' || p === '/app/licences.json') p = '/licences.json';
    const f = path.join(A, p); if (!f.startsWith(A) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return route.fulfill({ status: 404, body: 'not found' });
    return route.fulfill({ status: 200, contentType: MIME[(f.split('.').pop() || '').toLowerCase()] || 'application/octet-stream', body: fs.readFileSync(f), headers: { 'Cache-Control': 'no-store' } });
  });
  await ctx.addInitScript(([unlock, web, ver]) => {
    if (!web) window.DuetNative = { platform: () => 'android', version: () => ver, vrMode() {}, deviceId: () => '0123456789abcdef0123456789abcdef', deviceName: () => 'Test Phone', openChrome(u) { window.__opened = u; }, openExternal(u) { window.__opened = u; } };
  }, [!!unlock, !!web, VER]);
}
async function open(lang, q, o = {}) {
  const dir = path.join(W, 'sci-' + (o.name || 'smoke')); fs.rmSync(dir, { recursive: true, force: true });
  const ctx = await chromium.launchPersistentContext(dir, { viewport: o.vp || { width: 960, height: 540 }, deviceScaleFactor: o.dsf || 1, isMobile: true, hasTouch: true, args: ARGS, locale: lang === 'hi' ? 'hi-IN' : 'en-IN' });
  await serve(ctx, o.unlock, o.web, o.urls); const p = ctx.pages()[0] || await ctx.newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message));
  if (o.store) await p.addInitScript((s) => { for (const [k, v] of Object.entries(s)) try { localStorage.setItem(k, v); } catch (e) {} }, o.store);
  await p.goto(`https://${HOST}/app/${PAGE}?lang=${lang}${q ? '&' + q : ''}`, { waitUntil: 'load' });
  for (let i = 0; i < 180 && !(await p.evaluate(() => !!(window.app && document.body.classList.contains('ready'))).catch(() => false)); i++) await sleep(500);
  await sleep(o.settle || 2500);
  // tests and screenshots only: the full version without a code (as app.demo = false after a real code; no code is used)
  if (o.unlock) { await toDemo(p); await p.evaluate(() => { app.demo = false; app.ui.renderAll(); }); await sleep(500); }
  return { ctx, p };
}
const gate = (p) => p.evaluate(() => { const g = document.getElementById('lic'); const r = g && g.getBoundingClientRect(); return { active: !!g, shown: !!(g && r.width > 0 && r.height > 0 && getComputedStyle(g).display !== 'none'), text: g ? g.innerText : '', alt: g && g.querySelector('.alt') ? g.querySelector('.alt').innerText : '', links: g ? [...g.querySelectorAll('a[href]')].map((a) => a.href) : [] }; });
// the code screen's second button: "Try the free demo" on the first screen, "‹ Back to the free demo" on a locked one
async function toDemo(p) { const b = p.locator('#lic button.alt').first(); if (await b.isVisible().catch(() => false)) await b.click(); await sleep(900); if (await p.evaluate(() => document.body.classList.contains('pick'))) { await p.evaluate(() => app.ui.setClass(0)); await sleep(500); } }
module.exports = { open, gate, toDemo, sleep, HOST, SUBJS, PAGE };

if (require.main === module) (async () => {
  const errs = []; const gtext = {}; const PARTS = (process.env.PARTS || 'main,more,codes').split(','); const has = (x) => PARTS.includes(x);
  for (const lang of has('main') ? ['en', 'hi', 'hg'] : []) {
    const { ctx, p } = await open(lang, '', { name: 'smoke-' + lang });
    const g0 = await gate(p); gtext['start-' + lang] = g0;
    await toDemo(p); const g1 = await gate(p);
    const st = await p.evaluate(() => ({ demo: app.demo, lang: document.documentElement.lang, ids: app.demoSet.size }));
    // the demo line names the Open Labs this app really has: none, one ("Open Lab") or several ("Open Labs")
    const nOpen = await p.evaluate(async (S) => { const { BY_ID, subjOf } = await import('./js/experiments.js'); return [...app.demoSet].filter((i) => i.startsWith('open_') && BY_ID[i] && S.includes(subjOf(BY_ID[i]))).length; }, SUBJS);
    const openOk = lang === 'hi' ? (nOpen ? /ओपन लैब/.test(g0.alt) : !/ओपन लैब/.test(g0.alt)) : nOpen === 0 ? !/Open Lab/i.test(g0.alt) : nOpen === 1 ? /Open Lab\b(?!s)/.test(g0.alt) : /Open Labs/.test(g0.alt);
    ok(`s1 [${lang}] the app opens on its code screen (code or free demo), its demo line names the Open Labs it really has (${nOpen}); "Try the free demo" leaves the lab open`, g0.active && g0.shown && /demo|डेमो/i.test(g0.alt) && openOk && !g1.active && st.demo, JSON.stringify([g0.alt.replace(/\s+/g, ' ').slice(0, 110), st]));
    if (lang === 'en') {
      const ids = await p.evaluate(async (S) => { const { BY_ID, subjOf } = await import('./js/experiments.js'); return [...app.demoSet].filter((i) => BY_ID[i] && S.includes(subjOf(BY_ID[i]))); }, SUBJS); const bad = [];
      for (const id of ids) { await p.evaluate((i) => app.openExp(i), id); let cur = null, g = null; for (let k = 0; k < 30; k++) { await sleep(500); g = await gate(p); cur = await p.evaluate(() => app.runner.exp && app.runner.exp.id); if (g.active || cur === id) break; } if (g.active || cur !== id) bad.push([id, cur, g.active]); if (g.active) await toDemo(p); }
      ok(`s2 every free demo experiment opens without the code screen (${ids.length}: the Open Labs + the first of each class and subject)`, !bad.length && ids.length >= 2 + 5 * SUBJS.length - 3, JSON.stringify({ n: ids.length, bad: bad.slice(0, 5) }));
    }
    // locked experiments: per subject, one from Class 7 and one from Class 10 that the free demo does not open
    const LOCKED = await p.evaluate(async (S) => { const { BY_ID, subjOf } = await import('./js/experiments.js'); const out = [];
      for (const sub of S) for (const c of [7, 10]) { const e = Object.values(BY_ID).find((x) => subjOf(x) === sub && x.cls === c && app.isLocked(x.id)); if (e) out.push(e.id); } return out; }, SUBJS);
    const locked = [];
    for (const id of LOCKED) {
      const before = await p.evaluate(() => app.runner.exp && app.runner.exp.id); await p.evaluate((i) => app.openExp(i), id); await sleep(1200);
      const g = await gate(p); const same = (await p.evaluate(() => app.runner.exp && app.runner.exp.id)) === before;
      if (id === LOCKED[0]) { gtext[lang] = g; }
      locked.push([id, g.active && g.shown && /Back|लौटिए|wapas/i.test(g.alt), same]);
      await toDemo(p); locked.push([id + ' closed', !(await gate(p)).active, true]);
    }
    await p.evaluate(() => app.askCode(null)); await sleep(900); const gc = await gate(p); locked.push(['enter-code button', gc.active && gc.shown, true]); await toDemo(p);
    ok(`s3 [${lang}] locked experiments (${LOCKED.length}: ${SUBJS.join(', ')}; Classes 7 and 10) show the code screen (not an error) and it closes back to the demo`, LOCKED.length >= 2 * SUBJS.length && locked.every(([, a, b]) => a === true && b === true), JSON.stringify(locked));
    errs.push(...p.errs.map((e) => lang + ': ' + e)); await ctx.close();
  }
  const BAD = /₹|\bRs\.?\s?\d|price|\bbuy\b|purchase|\bpay\b|payment|renew|subscri|pricing|ख़रीद|खरीद|कीमत|क़ीमत|मूल्य|भुगतान|सदस्यता|सब्सक्रिप्शन|रिन्यू|नवीनीकरण|kharid|keemat/i;
  const who = { en: /ask your school or DUET STEM/, hi: /विद्यालय या DUET STEM से पूछिए/, hg: /apne school ya DUET STEM se poochiye/ };
  const whoStart = { en: /school receives this code from DUET STEM/, hi: /DUET STEM से मिलता है/, hg: /DUET STEM se milta hai/ };
  const mail = (g) => g.links.length === 1 && /^mailto:info@duetpower\.in/.test(g.links[0]) && /info@duetpower\.in/.test(g.text);
  if (has('main')) ok('s4 the code screen says who gives the code and an e-mail for help, in 3 languages; no price / buy / pay / renew / subscription words; its only link is an e-mail',
    ['en', 'hi', 'hg'].every((l) => gtext[l] && who[l].test(gtext[l].text) && whoStart[l].test(gtext['start-' + l].text) && !BAD.test(gtext[l].text) && !BAD.test(gtext['start-' + l].text) && mail(gtext[l]) && mail(gtext['start-' + l])),
    JSON.stringify({ en: (gtext.en || {}).text, start: ((gtext['start-en'] || {}).text || '').replace(/\s+/g, ' ').slice(0, 200), hg: ((gtext.hg || {}).text || '').replace(/\s+/g, ' ').slice(0, 160) }).replace(/\\n/g, ' ').slice(0, 600));
  // s5: a wrong code with no internet
  if (has('more')) { const { ctx, p } = await open('en', '', { name: 'smoke-code' });
    await p.locator('#lic-in').fill('DUET-ABCD-EFGH-JKMN'); await p.locator('#lic .go').click(); await sleep(4000);
    const msg = (await p.locator('#lic .m').innerText().catch(() => '')).trim();
    ok('s5 a wrong code with no internet gives a message, not an error', /No internet|not valid/i.test(msg) && !p.errs.length, msg + ' ' + p.errs.join(' / '));
    errs.push(...p.errs); await ctx.close(); }
  // s7: inside the Android app
  if (has('more')) { const urls = []; const { ctx, p } = await open('en', '', { name: 'smoke-android', urls, store: { 'duet.class.tutorUrl': JSON.stringify('https://tutor.example.org/ask') } });
    await toDemo(p);
    const Q = SUBJS.includes('chemistry') ? 'What is an acid?' : SUBJS.includes('biology') ? 'What do stomata do?' : SUBJS.includes('physics') ? 'Why does a torch need two cells the right way round?' : 'How do you find the area of a circle?'; // a question of the lab's own subject
    const r = await p.evaluate(async (Q) => {
      const ext = [...document.querySelectorAll('a[href]')].map((a) => a.href).filter((h) => !h.startsWith('https://appassets.androidplatform.net/'));
      const subs = [...document.querySelectorAll('#subjects button')].map((b) => b.className + ':' + b.textContent);
      app.cls.openPage('join'); await new Promise((s) => setTimeout(s, 400)); const join = (document.querySelector('.dc-modal') || {}).innerText || ''; app.cls.closePage();
      app.cls.openAsk(); await new Promise((s) => setTimeout(s, 400)); const mic = !!document.querySelector('.dc-modal [data-a="mic"]');
      await app.cls.ask(Q); await new Promise((s) => setTimeout(s, 600)); const ans = (app.cls.chat || []).slice(-1)[0] || {}; app.cls.closePage();
      app.cls.say('Open the Maths Lab', '💬', true, 'maths'); await new Promise((s) => setTimeout(s, 300));
      const sayLinks = [...document.querySelectorAll('.dc-say a, #dc-say a, .dc-msg a')].length;
      return { ext, subs, join, mic, ans: (ans.text || '').slice(0, 80), sayLinks };
    }, Q);
    const tutorCalls = urls.filter((u) => /tutor\.example\.org/.test(u)); const other = urls.filter((u) => !u.startsWith('https://appassets.androidplatform.net/'));
    ok('s7 inside the Android app: no link to another site, no "coming soon" subjects, the class goes through the DUET STEM relay, Ask has no microphone and sends nothing out, no link to another app',
      !r.ext.length && r.subs.length === SUBJS.length && !r.subs.some((s) => / off:/.test(' ' + s) || /^off/.test(s)) && /through the DUET STEM relay/.test(r.join) && !r.mic && !tutorCalls.length && !other.length && !r.sayLinks && r.ans,
      JSON.stringify({ ext: r.ext.slice(0, 3), subs: r.subs, relay: /through the DUET STEM relay/.test(r.join), mic: r.mic, ans: r.ans, tutorCalls: tutorCalls.length, other: other.slice(0, 3), sayLinks: r.sayLinks }));
    errs.push(...p.errs); await ctx.close(); }
  // s11: the lab's "3D models, photos and their licences" page names this lab and shows only its own parts, each with entries
  if (has('more')) { const { ctx, p } = await open('en', '', { name: 'smoke-credits' }); await toDemo(p);
    const app = await p.evaluate(() => window.DUET_APP || 'science'); const href = await p.evaluate(() => { const a = document.querySelector('a[href*="credits.html"]'); return a ? a.href : null; });
    let c = null; if (href) { await p.goto(href, { waitUntil: 'load' }); await sleep(1500);
      c = await p.evaluate(() => ({ h1: (document.querySelector('h1') || {}).textContent || '', secs: [...document.querySelectorAll('section[data-k]')].map((s) => ({ k: s.dataset.k, rows: s.querySelector('table') ? s.querySelector('table').rows.length - 1 : -1 })), h2: [...document.querySelectorAll('h2')].map((h) => h.textContent.slice(0, 30)), links: document.querySelectorAll('a[href]').length })); }
    const NAME = { science: 'Science Lab 360', physics: 'Physics Lab 360', chemistry: 'Chemistry Lab 360', biology: 'Biology Lab 360', maths: 'Maths Lab 360' }[app];
    const want = { science: ['eco', 'micro', 'bio2', 'phys3', 'lab', 'places'], physics: ['phys3', 'lab', 'places'], chemistry: ['lab'], biology: ['eco', 'micro', 'bio2', 'lab', 'places'], maths: ['maths'] }[app];
    ok(`s11 the credits page names ${NAME} and shows only its own parts (${(want || []).join(', ')}), none of them empty`, !!c && c.h1.startsWith(NAME) && JSON.stringify(c.secs.map((x) => x.k)) === JSON.stringify(want) && c.secs.every((x) => x.rows !== 0) && !p.errs.length, JSON.stringify({ href: href && href.replace(/^.*\/app\//, ''), c }));
    errs.push(...p.errs); await ctx.close(); }
  // s9 / s10: a test-only code list (two made-up codes) and a stubbed device register
  if (has('codes')) { const { ctx, p } = await open('en', '', { name: 'smoke-codes' });
    const USED = 'DUET-TEST-ZZZZ-0003', GOOD = 'DUET-TEST-ZZZZ-0007';
    const [hu, hg] = await p.evaluate(async (c) => { const L = await import('./js/licence.js'); return [await L.codeHash(c[0]), await L.codeHash(c[1])]; }, [USED, GOOD]);
    // (the one-subject labs read the list as app/licences.json)
    await ctx.route(/^https:\/\/appassets\.androidplatform\.net\/(app\/)?licences\.json/, (r) => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Cache-Control': 'no-store' },
      body: JSON.stringify({ claim: 'https://register.test/claim', codes: { [hu]: { u: '2099-12-31', a: ['science'], n: 3 }, [hg]: { u: '2099-12-31', a: ['science'], n: 0 } } }) }));
    await ctx.route('https://register.test/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: false, err: 'used', max: 3 }) }));
    const used = {};
    for (const l of ['en', 'hi', 'hg']) {
      await p.locator(`#lic .lg button[data-l="${l}"]`).click(); await p.evaluate(() => { document.querySelector('#lic .m').textContent = ''; }); await p.locator('#lic-in').fill(USED); await p.locator('#lic .go').click();
      let t = ''; for (let i = 0; i < 20 && !/info@duetpower\.in/.test(t); i++) { await sleep(300); t = (await p.locator('#lic .m').innerText().catch(() => '')).trim(); } used[l] = t;
    }
    const vr = await p.evaluate(async () => { const L = await import('./js/licence.js'); return ['en', 'hi', 'hg'].map((l) => L.licText('used', l, { m: 3 })); });
    const want = { en: /works on 3 device\(s\) only/, hi: /सिर्फ़ 3 डिवाइस/, hg: /sirf 3 device/ };
    ok('s9 a code used on all its devices: the message names "3" devices in 3 languages (screen and headset text), never a raw {m}',
      ['en', 'hi', 'hg'].every((l, i) => want[l].test(used[l]) && want[l].test(vr[i]) && !/\{m\}/.test(used[l] + vr[i])), JSON.stringify({ en: used.en, hg: used.hg }));
    // the App access experiments must be ones the free demo does NOT open, so the reviewer sees what the code adds
    const lockedBefore = await p.evaluate((L) => L.map((i) => !app.demoSet.has(i)), ACCESS);
    await p.locator('#lic .lg button[data-l="en"]').click(); await p.locator('#lic-in').fill(GOOD); await p.locator('#lic .go').click();
    for (let i = 0; i < 20 && (await gate(p)).active; i++) await sleep(400);
    const lockedOne = await p.evaluate(async (S) => { const { BY_ID, subjOf } = await import('./js/experiments.js'); const e = Object.values(BY_ID).find((x) => S.includes(subjOf(x)) && x.cls === 10 && !app.demoSet.has(x.id)); return e && e.id; }, SUBJS);
    const after = []; for (const id of [...ACCESS, lockedOne]) { await p.evaluate((i) => app.openExp(i), id); let cur = null; for (let k = 0; k < 30 && cur !== id; k++) { await sleep(400); cur = await p.evaluate(() => app.runner.exp && app.runner.exp.id); } after.push([id, cur === id, !(await gate(p)).active]); }
    const demo = await p.evaluate(() => app.demo);
    ok(`s10 right after a valid code: ${ACCESS.join(', ')} (App access; locked in the free demo) and a locked experiment open, no code screen`, demo === false && lockedBefore.every(Boolean) && after.length === ACCESS.length + 1 && after.every(([, a, b]) => a && b), JSON.stringify({ lockedBefore, demo, after }));
    errs.push(...p.errs); await ctx.close(); }
  ok('s6 no page errors', !errs.length, errs.slice(0, 5).join(' / '));
  const n = res.filter(Boolean).length; console.log(`${n} passed, ${res.length - n} failed  [sci-smoke]`);
})().catch((e) => { console.log('ERR', e.stack || e.message); process.exit(1); });
