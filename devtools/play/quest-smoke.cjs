// DUET Quest apps (Drone Simulator, Human Body 360, Solar System 360) – Google Play release smoke test of the app's content
// as it is inside the APK (assets/app and assets/licences.json), served at the Android app's own address
// (https://appassets.androidplatform.net/app/…) with the app's bridge (window.DuetNative) stubbed, and NO internet (every
// other request is refused and listed), as on a phone offline:
//   s1  the app opens on its code screen (enter a code, or try the free demo); "Try the free demo" leaves the app open
//   s2  the free demo parts open without the code screen
//   s3  locked parts show the code screen (not an error) and "Back to the free demo" closes it, in every UI language
//   s4  the code screen's words in English, हिन्दी and Hinglish: who gives the code, an e-mail for help (its only link,
//       mailto:); no price, buy, pay, renew or subscription words
//   s5  a wrong code typed with no internet gives a message, not an error
//   s7  inside the Android app: links only to https pages outside the app (opened in the phone's browser), mailto: or
//       tel: – none to DUET Jugnu or another app; the class sheet says the class goes only through the DUET STEM relay;
//       nothing asks for the camera where the app has no camera (Drone); no request leaves the app's own address
//   s8  every screen of the app in each of its UI languages opens with no page error (APP-specific list)
//   s9  a code already used on all its devices: the message names the number of devices ("3") in 3 languages
//   s10 right after a valid code: the App access parts (locked in the free demo) open, no code screen
//   s6  no page errors in the whole run
//   (s9 and s10 use two made-up test codes in a test-only code list served in this browser, and a stubbed device
//    register; no real school code is used or needed)
// env: ASSETS (the APK's assets folder), WORK (browser profiles), APP (drone | body | space), APPVER (versionName),
// PARTS (main = s1–s4, more = s5, s7, s8, codes = s9 and s10; default all – each call on the owner's computer must stay
// under 3 minutes), LANGS (s8: the UI languages to go through, default the app's own).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const A = process.env.ASSETS, W = process.env.WORK, VER = process.env.APPVER || '1.1.0', APP = process.env.APP || 'drone'; const HOST = 'appassets.androidplatform.net';
const MIME = { html: 'text/html; charset=utf-8', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', svg: 'image/svg+xml', glb: 'model/gltf-binary', gltf: 'model/gltf+json', bin: 'application/octet-stream', woff2: 'font/woff2', woff: 'font/woff', ttf: 'font/ttf', ktx2: 'image/ktx2', hdr: 'application/octet-stream', wasm: 'application/wasm', mp3: 'audio/mpeg', ogg: 'audio/ogg', m4a: 'audio/mp4', mp4: 'video/mp4', webm: 'video/webm', txt: 'text/plain', webmanifest: 'application/manifest+json' };
const res = []; const ok = (n, c, x = '') => { res.push(c ? 1 : 0); console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${x !== '' ? '  ' + String(x).slice(0, 500) : ''}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'];
// the same hash as duetgate.js (codeHash): sha256('duet-lic|' + the code's 12 letters)
const ALPHA = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const norm = (s) => { let t = String(s || '').toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1'); if (t.startsWith('DUET')) t = t.slice(4); return [...t].filter((c) => ALPHA.includes(c)).join(''); };
const codeHash = (c) => crypto.createHash('sha256').update('duet-lic|' + norm(c)).digest('hex');

// what each app's free demo opens, what it locks, and the two locked parts named in Play Console's App access
// (each "go" runs in the page and returns true when that part is open)
const CFG = {
  drone: { page: 'index.html', langs: ['en', 'hi', 'hg'], camera: false,
    ready: '!!(window.__duetReady && window.DUET_SIM)', setLang: (l) => `DuetI18n.set('${l}'); return DuetI18n.lang === '${l}'`,
    // in हिन्दी: no text on the start menu, the controls, the settings or the flight screen's bar is left in English when it
    // has a Hindi version (js/i18n.js), and the code screen follows the language
    check7: ['the start menu, controls, settings and top bar in हिन्दी', "DuetI18n.set('hi'); await new Promise((r) => setTimeout(r, 300)); const left = []; const look = (root) => { const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const t = n.nodeValue; if (t.trim() && DuetI18n.tr(t) !== t && !n.parentElement.closest('[data-noi18n]')) left.push(t.trim().slice(0, 40)); } };"
      + " document.getElementById('menu').hidden = false; look(document.getElementById('menu')); look(document.getElementById('bar')); document.getElementById('bHelp').click(); await new Promise((r) => setTimeout(r, 300)); look(document.getElementById('help')); document.getElementById('bHelpClose').click();"
      + " document.getElementById('bSet2').click(); await new Promise((r) => setTimeout(r, 300)); look(document.getElementById('settings')); document.getElementById('bSetClose').click();"
      + " const h1 = document.querySelector('#menu h1').textContent, fly = document.getElementById('bFly').textContent; DuetI18n.set('en'); await new Promise((r) => setTimeout(r, 300)); const back = document.querySelector('#menu h1').textContent;"
      + " return (left.length === 0 && h1 === 'ड्रोन सिम्युलेटर' && fly === 'उड़ाइए' && back === 'Drone Simulator') || JSON.stringify({ left: left.slice(0, 8), h1, fly, back })"],
    free: [['Village & Fields map', "DUET_SIM.loadMap('village'); return DUET_SIM.S.map === 'village'"], ['Camera Drone', "DUET_SIM.selectDrone('camera'); return DUET_SIM.S.drone === 'camera'"], ['Free flight', "DUET_SIM.mission.start('free'); return DUET_SIM.mission.type === 'free'"]],
    locked: [['Solar Park & Substation map', "DUET_SIM.loadMap('solar'); return DUET_SIM.S.map === 'solar'"], ['Himalayan Valley map', "DUET_SIM.loadMap('valley'); return DUET_SIM.S.map === 'valley'"], ['FPV Racer 5″', "DUET_SIM.selectDrone('racer'); return DUET_SIM.S.drone === 'racer'"], ['Tiny Whoop', "DUET_SIM.selectDrone('whoop'); return DUET_SIM.S.drone === 'whoop'"], ['Race', "DUET_SIM.mission.start('race'); return DUET_SIM.mission.type === 'race'"], ['Training lesson', "DUET_SIM.mission.start('lesson'); return DUET_SIM.mission.type === 'lesson'"]],
    access: [['Solar Park & Substation → Solar inspection', "DUET_SIM.loadMap('solar'); DUET_SIM.mission.start('inspect'); return DUET_SIM.S.map === 'solar' && DUET_SIM.mission.type === 'inspect'"], ['FPV Racer 5″', "DUET_SIM.selectDrone('racer'); return DUET_SIM.S.drone === 'racer'"]],
    screens: [['start menu', "document.getElementById('menu').hidden = false; return !document.getElementById('menu').hidden"], ['controls', "document.getElementById('bHelp').click(); await new Promise((r) => setTimeout(r, 300)); const ok = !document.getElementById('help').hidden; document.getElementById('bHelpClose').click(); return ok"],
      ['settings', "document.getElementById('bSet2').click(); await new Promise((r) => setTimeout(r, 300)); const ok = !document.getElementById('settings').hidden && document.querySelectorAll('#setBody .sec').length > 2; document.getElementById('bSetClose').click(); return ok"],
      ['fly (free flight)', "document.getElementById('bFly').click(); await new Promise((r) => setTimeout(r, 1200)); return document.getElementById('menu').hidden"], ['gallery', "document.getElementById('bGal').click(); await new Promise((r) => setTimeout(r, 300)); const ok = !document.getElementById('gallery').hidden; document.getElementById('bGalClose').click(); return ok"],
      ['class sheet', "const b = [...document.querySelectorAll('#bar button')].find((x) => /Class|क्लास/.test(x.textContent)); if (!b) return false; b.click(); await new Promise((r) => setTimeout(r, 400)); return !!document.querySelector('.dq-small')"]] },
  body: { page: 'index.html', langs: ['en', 'hi', 'hg'], camera: true,
    ready: "!!(window.app && document.querySelector('#loader.done'))", setLang: (l) => `app.setLang('${l}'); return app.lang === '${l}'`,
    free: [['Heart: Organ Lab', "await app.openLab('heart'); return app.mode === 'lab' && app.labId === 'heart'"], ['Heart: journey', "app.startJourney('heart'); return app.mode === 'journey' && app.journey && app.journey.id === 'heart'"], ['Heart: a part', "app.explore && app.explore(); app.selectPart('left_ventricle', { from: 'list' }); return !!app.sel"]],
    locked: [['Brain: Organ Lab', "await app.openLab('brain'); return app.mode === 'lab' && app.labId === 'brain'"], ['Digestion: journey', "app.startJourney('digestion'); return app.mode === 'journey' && app.journey && app.journey.id === 'digestion'"], ['Take apart', "app.startDismantle('organs'); return app.mode === 'dismantle'"], ['Put back game', "app.startGame('organs'); return app.mode === 'game'"]],
    access: [['Brain: Organ Lab', "await app.openLab('brain'); return app.mode === 'lab' && app.labId === 'brain'"], ['Digestion: food from mouth to energy (journey)', "app.startJourney('digestion'); return app.mode === 'journey' && app.journey && app.journey.id === 'digestion'"]],
    // the Android app offers only English, हिंदी and Hinglish (the 🌐 menu lists three, a machine-translated language is refused)
    check7: ['only English, हिंदी and Hinglish', "const b = document.getElementById('lang-more'); b.click(); await new Promise((r) => setTimeout(r, 300)); const n = document.querySelectorAll('.dl-menu button').length; b.click(); app.setLang('ta'); await new Promise((r) => setTimeout(r, 800)); return n === 3 && app.lang !== 'ta' && !document.querySelector('.dl-menu p')"] },
  space: { page: 'index.html', langs: ['en', 'hi', 'hg'], camera: true, setLang: (l) => `DuetI18n.set('${l}'); return DuetI18n.lang === '${l}'`,
    check7: ['the 10 landing photos whose licences are non-commercial (Hayabusa2 ×3, SLIM ×1, Philae ×2, Venera ×4) are not shown and the Venus air-brake card shows NASA\'s Magellan view instead; the gallery has 177 photos, none from Venera (NASA\'s Mariner 10 view of Venus instead of the Venera 13 panorama); the top bar switches to हिन्दी and back', "return NOT_IN_APP.size === 10 && LANDINGS.some((m) => m.id === 'venera-13') && LANDINGS.every((m) => m.photos.every((x) => !NOT_IN_APP.has(x.file))) && METHODS.every((m) => !NOT_IN_APP.has(m.img)) && METHODS.some((m) => m.img === 'img/venus/magellan-radar-globe.jpg') && PHOTOS.length === 177 && !PHOTOS.some((p) => /venera/.test(p.file)) && PHOTOS.some((p) => p.file === 'img/venus/mariner10-venus.jpg') && await (async () => { DuetI18n.set('hi'); await new Promise((r) => setTimeout(r, 300)); const t = document.querySelector('a[data-nav=planets]').textContent, ok = t === 'ग्रह' && document.documentElement.lang === 'hi'; DuetI18n.set('en'); await new Promise((r) => setTimeout(r, 300)); return ok && document.querySelector('a[data-nav=planets]').textContent === 'Planets'; })()"],
    ready: "document.readyState === 'complete' && typeof route === 'function' && !!document.querySelector('#orreryCanvas')",
    free: [['3D Solar System (home)', "location.hash = '#home'; await new Promise((r) => setTimeout(r, 900)); return view === 'home'"], ['Earth', "location.hash = '#earth'; await new Promise((r) => setTimeout(r, 900)); return view === 'body'"], ['the Moon', "location.hash = '#moon'; await new Promise((r) => setTimeout(r, 900)); return view === 'body'"]],
    locked: [['Mars', "location.hash = '#mars'; await new Promise((r) => setTimeout(r, 900)); return view === 'body' && location.hash === '#mars'"], ['Spacecraft 3D', "location.hash = '#craft'; await new Promise((r) => setTimeout(r, 900)); return view === 'craft'"], ['Landings', "location.hash = '#land'; await new Promise((r) => setTimeout(r, 900)); return view === 'land'"], ['Astronomy gallery', "location.hash = '#gallery'; await new Promise((r) => setTimeout(r, 900)); return view === 'gallery'"]],
    access: [['Mars (planet page)', "location.hash = '#mars'; await new Promise((r) => setTimeout(r, 1200)); return view === 'body' && location.hash === '#mars'"], ['Spacecraft 3D', "location.hash = '#craft'; await new Promise((r) => setTimeout(r, 1500)); return view === 'craft'"]],
    // every page of the site; a landing with YouTube films (Chandrayaan-3) shows cards, not players; "Original sources" is
    // not inside the Android app (it opens the home page)
    screens: [['home', 'home'], ['jupiter', 'body'], ['moons', 'moons'], ['sky', 'sky'], ['craft', 'craft'], ['land', 'land'], ['land-chandrayaan3', 'land', "!document.querySelector('.ytf, iframe[src*=youtube]') && !!document.querySelector('#landDetail video')"], ['land-apollo11', 'land', "!document.querySelector('.ytf, iframe[src*=youtube]') && /YouTube/.test(document.querySelector('#landDetail .ld-novid').textContent)"], ['land-venera-13', 'land', "!document.querySelector('#landDetail .ld-phwrap')"], ['land-philae', 'land', "!document.querySelector('#landDetail .ld-phwrap')"], ['compare', 'compare'], ['gallery', 'gallery'], ['missions', 'missions'], ['tools', 'tools'], ['xr', 'xr'], ['sources', 'home', "!document.querySelector('a[href=\"#sources\"]:not([hidden])') || [...document.querySelectorAll('a[href=\"#sources\"]')].every((a) => a.closest('[hidden]'))"]]
      .map(([h, v, extra]) => [h, `location.hash = '#${h}'; await new Promise((r) => setTimeout(r, 1500)); return view === '${v}'${extra ? ' && ' + extra : ''}`]) },
}[APP];
const run = (p, code) => p.evaluate(`(async () => { ${code} })()`).catch((e) => 'ERR ' + e.message);

async function serve(ctx, o) {
  await ctx.route('**/*', async (route) => {
    const u = new URL(route.request().url()); if (o.urls) o.urls.push(u.href);
    if (u.protocol === 'data:' || u.protocol === 'blob:') return route.continue();
    if (u.host !== HOST) return route.abort('internetdisconnected');
    let p = decodeURIComponent(u.pathname);
    const f = path.join(A, p); if (!f.startsWith(A) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return route.fulfill({ status: 404, body: 'not found' });
    return route.fulfill({ status: 200, contentType: MIME[(f.split('.').pop() || '').toLowerCase()] || 'application/octet-stream', body: fs.readFileSync(f), headers: { 'Cache-Control': 'no-store' } });
  });
  await ctx.addInitScript(([ver]) => {
    window.DuetNative = { platform: () => 'android', version: () => ver, vrMode() {}, deviceId: () => '0123456789abcdef0123456789abcdef', deviceName: () => 'Test Phone', openChrome(u) { window.__opened = u; }, openExternal(u) { window.__opened = u; } };
    window.__cam = 0; try { const md = navigator.mediaDevices; if (md && md.getUserMedia) { const g = md.getUserMedia.bind(md); md.getUserMedia = (...a) => { window.__cam++; return g(...a); }; } } catch (e) {}
  }, [VER]);
}
async function open(o = {}) {
  const dir = path.join(W, 'q3-' + APP + '-' + (o.name || 'smoke')); fs.rmSync(dir, { recursive: true, force: true });
  const ctx = await chromium.launchPersistentContext(dir, { viewport: o.vp || { width: 960, height: 540 }, deviceScaleFactor: o.dsf || 1, isMobile: true, hasTouch: true, args: ARGS.concat(o.args || []), locale: 'en-IN' }); // (o.args: e.g. a fake camera)
  await serve(ctx, o); if (o.route) await o.route(ctx); // (Playwright: the route added last is tried first)
  const p = ctx.pages()[0] || await ctx.newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message));
  if (o.store) await p.addInitScript((s) => { for (const [k, v] of Object.entries(s)) try { if (!localStorage.getItem('__seeded')) localStorage.setItem(k, v); } catch (e) {} try { localStorage.setItem('__seeded', '1'); } catch (e) {} }, o.store);
  await p.goto(`https://${HOST}/app/${CFG.page}${o.q || ''}`, { waitUntil: 'load' });
  for (let i = 0; i < 240 && !(await p.evaluate(CFG.ready).catch(() => false)); i++) await sleep(500);
  await sleep(o.settle || 2500);
  return { ctx, p };
}
const gate = (p) => p.evaluate(() => { const g = document.getElementById('duet-gate'); const r = g && g.getBoundingClientRect(); const shown = !!(g && r.width > 0 && r.height > 0 && getComputedStyle(g).display !== 'none');
  return { active: !!(window.DuetGate && DuetGate.active), shown, text: shown ? g.innerText : '', alt: shown && g.querySelector('.alt') ? g.querySelector('.alt').innerText : '', links: shown ? [...g.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')) : [] }; });
async function toDemo(p) { const b = p.locator('#duet-gate button.alt').first(); if (await b.isVisible().catch(() => false)) await b.click(); await sleep(700); }
async function setLang(p, l) { if (CFG.setLang) { const r = await run(p, CFG.setLang(l)); await sleep(600); return r === true; } return l === 'en'; }
module.exports = { open, gate, toDemo, sleep, run, setLang, CFG, HOST, codeHash };

if (require.main === module) (async () => {
  const errs = []; const PARTS = (process.env.PARTS || 'main,more,codes').split(','); const has = (x) => PARTS.includes(x); const gtext = {};
  if (has('main')) {
    const { ctx, p } = await open({ name: 'main' });
    const g0 = await gate(p); await toDemo(p); const g1 = await gate(p);
    ok('s1 the app opens on its code screen (a code, or the free demo, with what the demo opens); "Try the free demo" leaves the app open', g0.shown && /demo|डेमो/i.test(g0.alt) && g0.alt.split('\n').length >= 2 && !g1.shown && !g1.active, JSON.stringify([g0.alt.replace(/\s+/g, ' ').slice(0, 120)]));
    const bad = []; for (const [n, code] of CFG.free) { const r = await run(p, code); await sleep(1500); const g = await gate(p); if (r !== true || g.shown) bad.push([n, r, g.shown]); if (g.shown) await toDemo(p); }
    ok(`s2 the free demo parts open without the code screen (${CFG.free.map((x) => x[0]).join('; ')})`, !bad.length, JSON.stringify(bad));
    for (const l of CFG.langs) {
      if (!(await setLang(p, l))) { ok(`s3 [${l}] language switch`, false); continue; }
      const locked = [];
      for (const [n, code] of CFG.locked) { const r = await run(p, code); await sleep(1200); const g = await gate(p); if (!gtext[l]) gtext[l] = g; locked.push([n, r === false && g.shown && /Back|लौटिए|wapas/i.test(g.alt)]); await toDemo(p); locked.push([n + ' closed', !(await gate(p)).shown]); }
      ok(`s3 [${l}] locked parts (${CFG.locked.map((x) => x[0]).join('; ')}) show the code screen, not an error, and it closes back to the demo`, locked.every(([, a]) => a === true), JSON.stringify(locked.filter(([, a]) => a !== true)));
    }
    await setLang(p, 'en');
    // the code screen in all three languages (the words duetgate.js shows; an English-only app shows them when the student
    // or the class sets a language: DuetGate follows the app's lang())
    for (const l of ['en', 'hi', 'hg']) { await p.evaluate((l) => { DuetGate.o.lang = () => l; DuetGate.open('locked'); }, l); await sleep(400); gtext['locked-' + l] = await gate(p); await toDemo(p);
      await p.evaluate((l) => { DuetGate.state = 'need'; DuetGate.open('start'); }, l); await sleep(400); gtext['start-' + l] = await gate(p); await toDemo(p); }
    const BAD = /₹|\bRs\.?\s?\d|price|\bbuy\b|purchase|\bpay\b|payment|renew|subscri|pricing|ख़रीद|खरीद|कीमत|क़ीमत|मूल्य|भुगतान|सदस्यता|सब्सक्रिप्शन|रिन्यू|नवीनीकरण|kharid|keemat/i;
    const who = { en: /school gets this code from DUET STEM/, hi: /DUET STEM से मिलता है/, hg: /DUET STEM se milta hai/ };
    const mail = (g) => g.links.length === 1 && /^mailto:info@duetpower\.in/.test(g.links[0]) && /info@duetpower\.in/.test(g.text);
    ok('s4 the code screen says who gives the code and an e-mail for help, in English, हिन्दी and Hinglish; no price / buy / pay / renew / subscription words; its only link is an e-mail',
      ['en', 'hi', 'hg'].every((l) => who[l].test(gtext['start-' + l].text) && !BAD.test(gtext['start-' + l].text) && !BAD.test(gtext['locked-' + l].text) && mail(gtext['start-' + l]) && mail(gtext['locked-' + l])),
      JSON.stringify({ en: gtext['locked-en'].text, hi: gtext['start-hi'].text, links: gtext['start-en'].links }).replace(/\\n/g, ' ').slice(0, 700));
    errs.push(...p.errs.map((e) => 'main: ' + e)); await ctx.close();
  }
  if (has('more')) {
    { const { ctx, p } = await open({ name: 'code' });
      await p.locator('#duet-gate input').fill('DUET-ABCD-EFGH-JKMN'); await p.locator('#duet-gate .go').click(); await sleep(4000);
      const msg = (await p.locator('#duet-gate .m').innerText().catch(() => '')).trim();
      ok('s5 a wrong code with no internet gives a message, not an error', /No internet|not valid/i.test(msg) && !p.errs.length, msg + ' ' + p.errs.join(' / '));
      errs.push(...p.errs); await ctx.close(); }
    { const urls = []; const { ctx, p } = await open({ name: 'android', urls, store: { 'duet.class.tutorUrl': JSON.stringify('https://tutor.example.org/ask') } }); await toDemo(p);
      const r = await p.evaluate(async () => {
        const hrefs = [...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href'));
        const abs = hrefs.map((h) => { try { return new URL(h, location.href).href; } catch (e) { return h; } });
        const out = abs.filter((h) => !h.startsWith('https://appassets.androidplatform.net/'));
        const bad = out.filter((h) => !/^(https:\/\/|mailto:|tel:)/.test(h) || /duetblox|jugnu|play\.google\.com|market:|intent:/i.test(h));
        return { n: hrefs.length, out: [...new Set(out.map((h) => h.replace(/^(https:\/\/[^/]+).*$/, '$1')))].slice(0, 12), bad, cam: window.__cam };
      });
      // the class sheet (ClassLite / ClassUI): the Android app joins only through the DUET STEM relay
      const cls = await p.evaluate(async () => { const c = window.DUETCL || (window.DUET_SIM && window.DUET_SIM.cls) || (window.app && window.app.cls);
        if (!c) return { none: true }; try { if (c.openJoin) c.openJoin(); else if (c.openPage) c.openPage('join'); else if (c.open) c.open(); } catch (e) { return { err: e.message }; }
        await new Promise((s) => setTimeout(s, 500)); const t = [...document.querySelectorAll('.dq-small, .dc-modal, .dq')].map((e) => e.innerText).join(' '); return { t: t.slice(0, 400), relay: /through the DUET STEM relay|DUET STEM relay/i.test(t) }; });
      // Ask (Human Body 360): no microphone button, an answer from the notes inside the app, and no question sent out even
      // with a tutor address saved
      const ask = await p.evaluate(async () => { const c = window.app && window.app.cls; if (!c || !c.openAsk) return null; c.openAsk(); await new Promise((s) => setTimeout(s, 400));
        const mic = !!document.querySelector('.dc-modal [data-a="mic"]'); await c.ask('What does the heart do?'); await new Promise((s) => setTimeout(s, 700)); const a = (c.chat || []).slice(-1)[0] || {}; c.closePage(); return { mic, ans: (a.text || '').slice(0, 90) }; });
      if (ask) cls.ask = ask;
      const c7 = CFG.check7 ? await run(p, CFG.check7[1]) : true; if (CFG.check7) cls[CFG.check7[0]] = c7;
      const other = urls.filter((u) => !u.startsWith('https://' + HOST + '/') && !/^(data|blob):/.test(u));
      const camOk = CFG.camera || r.cam === 0;
      ok(`s7 inside the Android app: links only to https pages (phone's browser), mailto: or tel: (none to DUET Jugnu or another app); the class goes only through the DUET STEM relay; ${CFG.camera ? '' : 'the camera is never asked for; '}Ask (where the app has it) has no microphone and answers on the device; ${CFG.check7 ? CFG.check7[0] + '; ' : ''}no request leaves the app`,
        !r.bad.length && cls.relay && camOk && !other.length && (!ask || (!ask.mic && !!ask.ans)) && c7 === true, JSON.stringify({ links: r.n, outside: r.out, bad: r.bad, cls, cam: r.cam, other: [...new Set(other.map((u) => u.slice(0, 90)))].slice(0, 8) }));
      errs.push(...p.errs); await ctx.close(); }
    // s8: every screen in each UI language, with the full version switched on in this browser only (a made-up code's
    // activation in local storage and a test code list that lists it; no real code)
    { const GOOD = 'DUET-TEST-ZZZZ-0007', h = codeHash(GOOD);
      const store = { 'duet.lic.v1': JSON.stringify({ h, u: '2099-12-31', a: [APP], n: 'Test school', k: '0007', t: Date.now() }) };
      const route = (ctx) => ctx.route(/^https:\/\/appassets\.androidplatform\.net\/licences\.json/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ codes: { [h]: { u: '2099-12-31', a: [APP], n: 0 } } }) }));
      const urls = []; const { ctx, p } = await open({ name: 'screens', store, route, urls });
      const langs = (process.env.LANGS || CFG.langs.join(',')).split(','); const out = [];
      for (const l of langs) { await setLang(p, l); const shots = CFG.screens || CFG.access.concat(CFG.locked).concat(CFG.free);
        for (const [n, code] of shots) { const r = await run(p, code); await sleep(900); const g = await gate(p); out.push([l, n, r === true && !g.shown]); } }
      const other = [...new Set(urls.filter((u) => !u.startsWith('https://' + HOST + '/') && !/^(data|blob):/.test(u)).map((u) => u.slice(0, 80)))];
      ok(`s8 every screen opens in ${langs.join(', ')} with the full version (no code screen, no error, no request out of the app): ${out.length} checks`, out.every((x) => x[2]) && !p.errs.length && !other.length, JSON.stringify(out.filter((x) => !x[2]).concat(p.errs.slice(0, 3)).concat(other.slice(0, 5))));
      errs.push(...p.errs); await ctx.close(); }
  }
  if (has('codes')) {
    const USED = 'DUET-TEST-ZZZZ-0003', GOOD = 'DUET-TEST-ZZZZ-0007'; const hu = codeHash(USED), hg = codeHash(GOOD);
    const route = async (ctx) => {
      await ctx.route(/^https:\/\/appassets\.androidplatform\.net\/licences\.json/, (r) => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Cache-Control': 'no-store' },
        body: JSON.stringify({ claim: 'https://register.test/claim', codes: { [hu]: { u: '2099-12-31', a: [APP], n: 3 }, [hg]: { u: '2099-12-31', a: [APP], n: 0 } } }) }));
      await ctx.route('https://register.test/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: false, err: 'used', max: 3 }) }));
    };
    const { ctx, p } = await open({ name: 'codes', route });
    const used = {};
    for (const l of ['en', 'hi', 'hg']) { await p.evaluate((l) => { DuetGate.o.lang = () => l; DuetGate.state = 'need'; DuetGate.open('start'); document.querySelector('#duet-gate .m').textContent = ''; }, l); await sleep(300);
      await p.locator('#duet-gate input').fill(USED); await p.locator('#duet-gate .go').click();
      let t = ''; for (let i = 0; i < 25 && !/info@duetpower\.in/.test(t); i++) { await sleep(300); t = (await p.locator('#duet-gate .m').innerText().catch(() => '')).trim(); } used[l] = t; }
    const want = { en: /works on 3 device\(s\) only/, hi: /सिर्फ़ 3 डिवाइस/, hg: /sirf 3 device/ };
    ok('s9 a code used on all its devices: the message names "3" devices in English, हिन्दी and Hinglish, never a raw {m}', ['en', 'hi', 'hg'].every((l) => want[l].test(used[l]) && !/\{m\}/.test(used[l])), JSON.stringify(used));
    await p.evaluate(() => { DuetGate.o.lang = () => 'en'; }); await toDemo(p);
    const before = []; for (const [n, code] of CFG.access) { const r = await run(p, code); await sleep(1200); const g = await gate(p); before.push([n, r === false && g.shown]); await toDemo(p); }
    await p.evaluate(() => { DuetGate.state = 'need'; DuetGate.open('start'); }); await sleep(300);
    await p.locator('#duet-gate input').fill(GOOD); await p.locator('#duet-gate .go').click();
    for (let i = 0; i < 25 && (await gate(p)).shown; i++) await sleep(400);
    const lic = await p.evaluate(() => DuetGate.state);
    const after = []; for (const [n, code] of CFG.access) { const r = await run(p, code); await sleep(1500); after.push([n, r === true && !(await gate(p)).shown]); }
    ok(`s10 right after a valid code: ${CFG.access.map((x) => x[0]).join(' and ')} (App access; locked in the free demo) open, no code screen`, before.every((x) => x[1]) && lic === 'ok' && after.every((x) => x[1]), JSON.stringify({ before, lic, after }));
    errs.push(...p.errs); await ctx.close();
  }
  ok('s6 no page errors', !errs.length, errs.slice(0, 5).join(' / '));
  const n = res.filter(Boolean).length; console.log(`${n} passed, ${res.length - n} failed  [quest-smoke ${APP}]`);
})().catch((e) => { console.log('ERR', e.stack || e.message); process.exit(1); });
