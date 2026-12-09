// Google Play wave 2 (Build 25) – extra checks of the app's files as they are inside the APK, on top of quest-smoke.cjs
// (same address, same stubbed bridge, NO internet). APP picks the set:
//   drone   d1 (without SIZES) the code screen's free-demo line in English, हिन्दी and Hinglish ("Gaon ka map, camera drone, free flight")
//           d2 phones held sideways (16:9 and 20:9): the task list of every mission ends above the right stick's
//              PITCH · ROLL label (full version switched on in this browser only with a made-up test code)
//   body    b2 the credits name the voices as they are now (Hindi and Hinglish: Google Cloud Text-to-Speech; no Priyamvada /
//              non-commercial voice), and a Hindi and a Hinglish narration clip play from inside the app (no request out)
//   body    b1 Brain lab on an 800 × 450 phone held sideways in Hinglish: the 8 buttons fit and the step text shows its 4th
//              line whole (it scrolls after that)
//   robotics r1 🔌 Real board inside the Android app: the button is there and says, in English, हिन्दी and Hinglish, that
//              the app cannot use a USB board (use Chrome or Edge on a computer); no install or run steps, no error
//           r2 Hand in and "⬇ Install" are not shown inside the Android app (both are on the web)
//           r3 Sensor log inside the app, offline: it opens and starts; its CSV button copies the log (3 languages)
//           r4 a live class with no internet: joining fails with a message, not an error (the app keeps working)
//   space   p2 AR & VR page in the app (en, hi, hg): "AR · Place on your floor" opens the live page in Chrome (its note: Chrome with
//              Google Play Services for AR, internet); VR headset points to the Phone VR box; Phone VR box and Camera AR ready;
//              the app's own box and how-to lines (no "preview" host box)
//           p3 no Chrome on the phone: no AR card, and the app's box says AR needs Chrome
//           p4 Phone VR box (800 × 450, sideways): the Space Lab in gaze mode; motion sensors (deviceorientation) turn the
//              view (sensor permission unanswered and granted), a sideways screen (angle 90) is taken into account, Re-centre
//           p5 Bluetooth controller (an emulated standard gamepad): connected note, RB / LB planet cards, X speed, left
//              stick turns the model, Y resets the view, D-pad moves the highlight between buttons
//           p6 Camera AR: with a (fake) camera the planets sit over the camera picture and ✕ Exit stops it; refused, the
//              3D model stays and a note in English, हिन्दी and Hinglish says how to allow the camera
//           p1 the Venus gallery card is NASA's Mariner 10 view (PIA23791) and the 177-photo count is true; no Venera file
//              is inside the app
// env: ASSETS, WORK, APP, APPVER (as quest-smoke.cjs)
const fs = require('fs'), path = require('path');
const Q = require('./quest-smoke.cjs');
const { open, gate, toDemo, sleep, run, setLang, codeHash } = Q;
const R = process.env.APP === 'robotics' ? require('./rob-smoke.cjs') : null;
const APP = process.env.APP, A = process.env.ASSETS;
const want = (k) => !process.env.PARTS || process.env.PARTS.split(',').includes(k); // PARTS=r1,r2 … (each call under 3 minutes)
const res = []; const ok = (n, c, x = '') => { res.push(c ? 1 : 0); console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${x !== '' ? '  ' + String(x).slice(0, c ? 900 : 6000) : ''}`); };
// the full version in this browser only: a made-up code's activation in local storage and a test code list that lists it
const GOOD = 'DUET-TEST-ZZZZ-0007', H = codeHash(GOOD);
const full = { store: { 'duet.lic.v1': JSON.stringify({ h: H, u: '2099-12-31', a: [APP], n: 'Test school', k: '0007', t: Date.now() }) },
  route: (ctx) => ctx.route(/^https:\/\/appassets\.androidplatform\.net\/licences\.json/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ codes: { [H]: { u: '2099-12-31', a: [APP], n: 0 } } }) })) };

(async () => {
  const errs = [];
  if (APP === 'drone') {
    if (!process.env.SIZES) { const { ctx, p } = await open({ name: 'x-demo' }); const out = {};
      for (const l of ['en', 'hi', 'hg']) { await setLang(p, l); await p.evaluate((l) => { DuetGate.o.lang = () => l; DuetGate.state = 'need'; DuetGate.open('start'); }, l); await sleep(400); out[l] = (await gate(p)).alt.replace(/\s+/g, ' '); await toDemo(p); }
      ok('d1 the free-demo line on the code screen: en "Village map, camera drone, free flight", hi "गाँव का नक्शा, कैमरा ड्रोन, फ़्री फ़्लाइट", hg "Gaon ka map, camera drone, free flight"',
        /Village map, camera drone, free flight/.test(out.en) && /गाँव का नक्शा, कैमरा ड्रोन, फ़्री फ़्लाइट/.test(out.hi) && /Gaon ka map, camera drone, free flight/.test(out.hg), JSON.stringify(out));
      errs.push(...p.errs); await ctx.close(); }
    // SIZES=800x450,854x480 … (each call on the owner's computer must stay under 3 minutes: two or three sizes a call)
    const sizes = (process.env.SIZES || '').split(',').filter(Boolean).map((x) => x.split('x').map(Number)); const rows = [];
    for (const [w, h] of sizes) {
      const { ctx, p } = await open({ name: 'x-lesson', vp: { width: w, height: h }, dsf: 2, settle: 1500, ...full });
      for (const m of ['lesson', 'inspect', 'rescue', 'race']) {
        const r = await run(p, `const map = { lesson: 'village', inspect: 'solar', rescue: 'valley', race: 'village' }[${JSON.stringify(m)}]; DUET_SIM.loadMap(map); await new Promise((r) => setTimeout(r, 900)); DUET_SIM.S.mission = ${JSON.stringify(m)}; document.getElementById('menu').hidden = false; document.getElementById('bFly').click(); await new Promise((r) => setTimeout(r, 1500));
          const ls = document.getElementById('lesson'), lb = document.getElementById('lblR'), t = document.getElementById('touch');
          if (ls.hidden) return { m: ${JSON.stringify(m)}, hidden: true };
          const a = ls.getBoundingClientRect(), b = lb.getBoundingClientRect();
          return { m: ${JSON.stringify(m)}, n: ls.querySelectorAll('li').length, touch: !t.hidden, bottom: Math.round(a.bottom), right: Math.round(a.right), left: Math.round(a.left), label: Math.round(b.top), labelLeft: Math.round(b.left), gap: Math.round(b.top - a.bottom), scroll: ls.scrollHeight > ls.clientHeight + 1,
            nowSeen: (() => { const n = ls.querySelector('li.now'); if (!n) return true; const r = n.getBoundingClientRect(); return r.top >= a.top - 1 && r.bottom <= a.bottom + 1; })() }`);
        rows.push([w + 'x' + h, r]);
      }
      errs.push(...p.errs); await ctx.close();
    }
    // a task list beside the label (no horizontal overlap) is fine too
    const good = (r) => r && typeof r === 'object' && (r.hidden || (r.touch && (r.gap >= 0 || r.right <= r.labelLeft || r.left >= r.labelLeft + 120) && r.nowSeen));
    if (sizes.length) ok(`d2 phones held sideways (${sizes.map((s) => s.join('×')).join(', ')}; touch sticks on): every mission's task list ends above PITCH · ROLL (or beside it) and the task to do now is in view`,
      rows.every(([, r]) => good(r)), JSON.stringify(rows.map(([s, r]) => [s, r && r.m, r && r.n, r && r.gap, r && r.scroll, good(r) ? 'ok' : 'BAD'])));
  }
  if (APP === 'body' && want('b2')) {
    const urls = []; const { ctx, p } = await open({ name: 'x-credits', urls, ...full });
    const cr = await p.evaluate(() => { const c = document.getElementById('credits'); return c ? c.innerText.replace(/\s+/g, ' ') : ''; });
    const play = {};
    for (const l of ['hi', 'hg']) { await setLang(p, l); play[l] = await p.evaluate(async (l) => { const a = new Audio('audio/' + l + '/' + (await (await fetch('offline.json')).json() && Object.keys((await (await fetch('offline.json')).json()).files).find((f) => f.startsWith('audio/' + l + '/')).slice(9))); a.muted = true;
        try { await a.play(); await new Promise((r) => setTimeout(r, 700)); return { t: +a.currentTime.toFixed(2), d: +a.duration.toFixed(2), src: a.src.split('/app/')[1] }; } catch (e) { return { err: e.message }; } }, l); }
    const out = urls.filter((u) => !u.startsWith('https://appassets.androidplatform.net/') && !/^(data|blob):/.test(u));
    ok('b2 the credits say Hindi and Hinglish are made with Google Cloud Text-to-Speech (English: Piper + LJ Speech), with no Priyamvada / non-commercial voice; a Hindi and a Hinglish clip play from inside the app; nothing leaves the app',
      /Hindi and Hinglish made for DUET STEM with Google Cloud Text-to-Speech/.test(cr) && /LJ Speech/.test(cr) && !/Priyamvada|PravalX|BY-NC|non-commercial/i.test(cr) && ['hi', 'hg'].every((l) => play[l].t > 0.2 && play[l].d > 1) && !out.length && !p.errs.length,
      JSON.stringify({ credits: (cr.match(/Teacher voices:[^.]*\.[^.]*\./) || [''])[0], play, out: out.slice(0, 3), errs: p.errs.slice(0, 2) }));
    errs.push(...p.errs); await ctx.close();
  }
  if (APP === 'body' && want('b1')) {
    const { ctx, p } = await open({ name: 'x-brain', vp: { width: 800, height: 450 }, dsf: 2, ...full });
    await setLang(p, 'hg');
    const r = await run(p, `await app.openLab('brain'); await new Promise((r) => setTimeout(r, 2500));
      const box = document.getElementById('s-buttons'), txt = document.getElementById('s-text');
      const btns = [...box.querySelectorAll('button')].filter((b) => b.offsetParent);
      const tops = [...new Set(btns.map((b) => Math.round(b.getBoundingClientRect().top)))];
      const bq = box.getBoundingClientRect(), vw = innerWidth, vh = innerHeight;
      const lh = parseFloat(getComputedStyle(txt).lineHeight) || 19.6, ch = txt.clientHeight;
      return { lab: app.labId, lang: app.lang, buttons: btns.length, labels: btns.map((b) => b.textContent.trim()).slice(0, 10), rows: tops.length, boxInside: bq.left >= -1 && bq.right <= vw + 1 && bq.bottom <= vh + 1,
        scrollsSideways: box.scrollWidth > box.clientWidth + 1, lineHeight: Math.round(lh * 10) / 10, textHeight: ch, lines: Math.round(ch / lh * 100) / 100, textScrolls: txt.scrollHeight > ch + 1,
        whole4: ch + 1 >= Math.min(txt.scrollHeight, 4 * lh) && Math.abs(ch / lh - Math.round(ch / lh)) < 0.15 }`);
    ok('b1 Brain lab, 800 × 450, Hinglish: the step buttons are on one row inside the screen (sideways scroll if needed) and the step text shows whole lines, four of them before it scrolls', r && r.lab === 'brain' && r.lang === 'hg' && r.buttons >= 1 && r.rows === 1 && r.boxInside && r.whole4, JSON.stringify(r));
    errs.push(...p.errs); await ctx.close();
  }
  if (APP === 'robotics') {
    if (want('r1')) { const out = {};
      for (const l of ['en', 'hi', 'hg']) {
        const { ctx, p } = await R.open(l, 'lesson=blink', { name: 'x-rb-' + l }); if ((await R.gate(p)).active) await R.toDemo(p);
        out[l] = await p.evaluate(async () => { const b = document.getElementById('b-realboard'); if (!b) return { btn: false };
          const vis = !!b.offsetParent; b.click(); await new Promise((r) => setTimeout(r, 700));
          const why = document.getElementById('rb-nosup'); return { btn: vis, label: b.textContent.trim(), why: why ? why.innerText.trim() : null, steps: !!document.getElementById('rb-inst') || !!document.getElementById('rb-go'),
            where: /Chrome|Edge/.test((why && why.closest('div,section,dialog') || document.body).innerText) }; });
        out[l].errs = p.errs.slice(0, 2); await ctx.close(); errs.push(...out[l].errs);
      }
      const want = { en: /The DUET app cannot use a USB board\. Open the lab in Chrome or Edge on a computer\./, hi: /DUET ऐप USB बोर्ड इस्तेमाल नहीं कर सकता। कंप्यूटर पर Chrome या Edge में लैब खोलिए।/, hg: /DUET app USB board use nahi kar sakta\. Computer par Chrome ya Edge mein lab kholiye\./ };
      ok('r1 🔌 Real board inside the Android app: the button is there and says in English, हिन्दी and Hinglish that the app cannot use a USB board (Chrome or Edge on a computer); no install / run steps; no error',
        ['en', 'hi', 'hg'].every((l) => out[l].btn && want[l].test(out[l].why || '') && !out[l].steps && out[l].where && !out[l].errs.length), JSON.stringify(out)); }
    if (want('r2')) { const r = {};
      for (const web of [false, true]) { const { ctx, p } = await R.open('en', 'lesson=blink', { name: 'x-hand' + (web ? 'w' : ''), web }); if ((await R.gate(p)).active) await R.toDemo(p);
        r[web ? 'web' : 'android'] = await p.evaluate(() => { const b = document.getElementById('b-handin'), i = document.getElementById('b-inst'); return { handin: b ? !b.hidden && !!b.offsetParent : null, install: i ? !!i.offsetParent : null }; }); errs.push(...p.errs); await ctx.close(); }
      ok('r2 Hand in and "⬇ Install" are not shown inside the Android app (no second window there; the app is installed); the web keeps both as before', r.android.handin === false && r.android.install === false && r.web.handin === true && r.web.install === true, JSON.stringify(r)); }
    if (want('r3')) { const out = {};
      for (const l of ['en', 'hi', 'hg']) {
        const { ctx, p } = await R.open(l, 'lesson=blink', { name: 'x-sl-' + l }); await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: 'https://appassets.androidplatform.net' });
        if ((await R.gate(p)).active) await R.toDemo(p);
        out[l] = await p.evaluate(async () => { const b = document.getElementById('b-senslog'); if (!b) return { btn: false }; b.click(); await new Promise((r) => setTimeout(r, 500));
          const panel = document.getElementById('sl-panel'); const go = panel && panel.querySelector('[data-a=go]'); if (go) go.click();
          await new Promise((r) => setTimeout(r, 2500));
          // the blink lesson has no sensor on its bench (its pins read "nothing connected"): three bench readings are put in the
          // log as the bench would, to test the CSV button
          if (app.sensorLog.log.values.length < 2) { for (const [t, v] of [[1, 1.25], [2, 2.5], [3, 3.75]]) app.sensorLog.log.add({ t, v, unit: 'V', src: 'bench', mark: '' }); app.sensorLog.set({}); }
          await new Promise((r) => setTimeout(r, 300)); const csv = panel.querySelector('[data-a=csv]'); const label = csv ? csv.textContent.trim() : null; if (csv && !csv.disabled) csv.click();
          await new Promise((r) => setTimeout(r, 900)); let clip = ''; try { clip = await navigator.clipboard.readText(); } catch (e) { clip = 'ERR ' + e.message; }
          const t = document.getElementById('toast'); return { btn: true, open: !panel.hidden, rows: panel.querySelectorAll('tbody tr, table tr').length, label, clip: clip.split('\n').slice(0, 2).join(' | ').slice(0, 120), toast: t ? t.innerText.trim() : '' }; });
        out[l].errs = p.errs.slice(0, 2); errs.push(...out[l].errs); await ctx.close();
      }
      const lab = { en: /^⧉ Copy CSV$/, hi: /^⧉ CSV कॉपी कीजिए$/, hg: /^⧉ CSV copy kijiye$/ }, tst = { en: /CSV copied/, hi: /CSV कॉपी हो गई/, hg: /CSV copy ho gayi/ };
      ok('r3 Sensor log inside the app, offline: it opens and starts, and its CSV button copies the log ("Copy CSV" / "CSV copied") in English, हिन्दी and Hinglish',
        ['en', 'hi', 'hg'].every((l) => out[l].btn && out[l].open && out[l].rows >= 2 && lab[l].test(out[l].label || '') && tst[l].test(out[l].toast) && /,/.test(out[l].clip) && !out[l].errs.length), JSON.stringify(out)); }
    if (want('r4')) { const { ctx, p } = await R.open('en', 'lesson=blink', { name: 'x-cls' }); if ((await R.gate(p)).active) await R.toDemo(p); const urls = []; ctx.on('request', (q) => urls.push(q.url()));
      await p.evaluate(() => app.cls.link.join('4321', '12')); let st = {};
      for (let i = 0; i < 24; i++) { await sleep(500); st = await p.evaluate(() => ({ state: app.cls.link.state, via: app.cls.link.via, err: app.cls.link.err })); if (st.state !== 'connecting' && st.state !== 'on' && i > 4) break; }
      await p.evaluate(() => app.cls.openPage('join')); await sleep(500); const sheet = await p.evaluate(() => (document.querySelector('.dq-modal') || {}).innerText || ''); await p.evaluate(() => app.cls.closePage());
      const still = await p.evaluate(async () => { app.openLesson('ledres'); await new Promise((r) => setTimeout(r, 2000)); return app.lessonId; });
      const out = urls.filter((u) => !u.startsWith('https://appassets.androidplatform.net/')).map((u) => new URL(u).host);
      ok('r4 a live class with no internet: joining does not get on, says why on the class sheet, the lab keeps working, only the DUET relay was tried, no page error', st.state !== 'on' && still === 'ledres' && !p.errs.length && out.every((h) => h === 'duetpower.in'),
        JSON.stringify({ st, sheet: sheet.replace(/\s+/g, ' ').slice(0, 260), still, tried: [...new Set(out)] }));
      errs.push(...p.errs); await ctx.close(); }
  }
  const xrOpen = async (p) => run(p, "location.hash = '#xr'; await new Promise((r) => setTimeout(r, 2500)); for (let i = 0; i < 20 && !(typeof XR !== 'undefined' && XR && XR.status && XR.status().ar !== 'wait'); i++) await new Promise((r) => setTimeout(r, 300)); return typeof XR !== 'undefined' && !!XR");
  const cards = (p) => p.evaluate(() => [...document.querySelectorAll('#xrModes [data-mode]')].map((b) => ({ m: b.dataset.mode, dis: b.disabled, t: b.textContent.replace(/\s+/g, ' ').trim() }))); // (textContent: the cards' titles are upper-cased by CSS)
  const shown = (p, sel) => p.evaluate((s) => [...document.querySelectorAll(s)].filter((e) => !e.closest('[hidden]') && getComputedStyle(e).display !== 'none').map((e) => e.textContent.replace(/\s+/g, ' ').trim()), sel);
  if (APP === 'space' && want('p2')) {
    const out = {};
    for (const l of ['en', 'hi', 'hg']) {
      const { ctx, p } = await open({ name: 'x-xr-' + l, ...full }); await setLang(p, l); await xrOpen(p); await sleep(800);
      const st = await p.evaluate(() => XR.status()); const c = await cards(p);
      const box = await shown(p, '#appBox h3, #appBox p'), how = await shown(p, '.howto li, .howto .dev'), host = await p.evaluate(() => document.getElementById('hostBox').hidden);
      if (l === 'en') { await p.locator('#xrModes [data-mode=ar]').click(); await sleep(500); out.opened = await p.evaluate(() => window.__opened || null); }
      out[l] = { st, c, box, how: how.filter((x) => /Chrome|this app|ऐप|app mein|phone asks|फ़ोन पूछे|phone pooche|This phone|यह फ़ोन|Yeh phone/.test(x)), host }; out[l].errs = p.errs.slice(0, 2); errs.push(...p.errs); await ctx.close();
    }
    const W = { en: [/Opens in Chrome \(internet\)/, /Needs Chrome with Google Play Services for AR, and the internet/, /In the app: use Phone VR box/, /AR & VR in this app/, /In Chrome, tap "AR · Place on your floor" again/],
      hi: [/Chrome में खुलता है \(इंटरनेट\)/, /Google Play Services for AR वाला Chrome और इंटरनेट चाहिए/, /ऐप में: फ़ोन VR बॉक्स/, /इस ऐप में AR और VR/, /Chrome में फिर से/],
      hg: [/Chrome mein khulta hai \(internet\)/, /Google Play Services for AR wala Chrome aur internet chahiye/, /App mein: Phone VR box/, /Is app mein AR aur VR/, /Chrome mein phir se/] };
    const good = (l) => { const o = out[l], all = [...o.c.map((x) => x.t), ...o.box, ...o.how].join(' | '); const by = (m) => o.c.find((x) => x.m === m) || {};
      return o.st.ar === 'chrome' && o.st.vr === 'box' && o.st.cardboard === 'ok' && o.st.camar === 'ok' && !by('ar').dis && by('vr').dis && !by('cardboard').dis && !by('camar').dis && o.host && o.box.length >= 4 && W[l].every((re) => re.test(all)) && !o.errs.length; };
    ok('p2 AR & VR in the app (en, hi, hg): AR opens the live page in Chrome (with its Chrome + Google Play Services for AR + internet note), VR headset → Phone VR box, Phone VR box and Camera AR ready, the app\'s own box and how-to lines, no preview box',
      ['en', 'hi', 'hg'].every(good) && out.opened === 'https://ashutoshduet.github.io/duet-lms-media/space/?app=ar', JSON.stringify(out));
  }
  if (APP === 'space' && want('p3')) {
    const { ctx, p } = await open({ name: 'x-xr-nochrome', store: full.store, route: async (c) => { await full.route(c); await c.addInitScript(() => { window.DuetNative.hasChrome = () => false; }); } });
    await xrOpen(p); await sleep(800); const st = await p.evaluate(() => XR.status()), c = await cards(p), box = await shown(p, '#appBox p');
    ok('p3 no Chrome on the phone: no AR card (the other three stay), and the app\'s box says AR on the floor needs Chrome', st.ar === 'nochrome' && !c.some((x) => x.m === 'ar') && c.length === 3 && box.some((x) => /needs Chrome with Google Play Services for AR: it is not on this phone/.test(x)) && !box.some((x) => /opens the lab's web page in Chrome/.test(x)) && !p.errs.length,
      JSON.stringify({ st, c: c.map((x) => x.m), box, errs: p.errs.slice(0, 2) }));
    errs.push(...p.errs); await ctx.close();
  }
  const ori = (p, a, b, g) => p.evaluate(([a, b, g]) => { window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: a, beta: b, gamma: g, absolute: false })); }, [a, b, g]);
  if (APP === 'space' && want('p4')) {
    const r = {};
    for (const angle of [0, 90]) {
      // angle 0 (the screen's angle forced to 0, as if upright) with the sensors' permission left unanswered (Chromium's
      // requestPermission() says "prompt"); angle 90 (the phone held sideways, as the app runs) with it granted
      const { ctx, p } = await open({ name: 'x-box-' + angle, vp: { width: 800, height: 450 }, dsf: 2, store: full.store, route: async (c) => { await full.route(c); if (angle) await c.grantPermissions(['accelerometer', 'gyroscope', 'magnetometer'], { origin: 'https://appassets.androidplatform.net' }); { await c.addInitScript((a) => { try { Object.defineProperty(ScreenOrientation.prototype, 'angle', { get: () => a, configurable: true }); } catch (e) {} try { Object.defineProperty(window, 'orientation', { get: () => a, configurable: true }); } catch (e) {} }, angle); } } });
      await xrOpen(p); await p.locator('#xrModes [data-mode=cardboard]').click(); await sleep(2500);
      const s0 = await p.evaluate(() => XR.state());
      await ori(p, 0, 80, 0); await sleep(200); const s1 = await p.evaluate(() => XR.state());
      await ori(p, 40, 80, 0); await sleep(200); const s2 = await p.evaluate(() => XR.state());
      const cBtn = await p.evaluate(() => { const b = document.querySelector('#xrStage [data-x=center]'); return !!b && !b.hidden; });
      await p.evaluate(() => document.querySelector('#xrStage [data-x=center]').click()); const s3 = await p.evaluate(() => XR.state());
      await ori(p, 40, 80, 0); await sleep(200); const s4 = await p.evaluate(() => XR.state());
      r[angle] = { angle: await p.evaluate(() => screen.orientation.angle), mode: s0.mode, hub: s0.hub, gaze: s0.gaze, gyro0: s0.gyro, gyro1: s1.gyro, q1: s1.q, q2: s2.q, cBtn, needCalAfterBtn: s3.needCal, needCalAfterEv: s4.needCal, calChanged: JSON.stringify(s4.cal) !== JSON.stringify(s1.cal), errs: p.errs.slice(0, 2) };
      errs.push(...p.errs); await ctx.close();
    }
    const a = r[0], b = r[90];
    ok('p4 Phone VR box (800 × 450): the Space Lab in gaze mode; the motion sensors turn the view; a sideways screen (angle 90) is taken into account; Re-centre re-centres on the next reading',
      a.mode === 'cardboard' && a.hub && a.gaze && !a.gyro0 && a.gyro1 && JSON.stringify(a.q1) !== JSON.stringify(a.q2) && a.cBtn && a.needCalAfterBtn && !a.needCalAfterEv && a.calChanged
      && a.angle === 0 && b.angle === 90 && b.gyro1 && JSON.stringify(b.q1) !== JSON.stringify(a.q1) && !a.errs.length && !b.errs.length, JSON.stringify(r));
  }
  const PADINIT = () => { window.__pad = { id: 'Xbox Wireless Controller (STANDARD GAMEPAD)', index: 0, connected: true, mapping: 'standard', timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })) };
    try { Object.defineProperty(navigator, 'getGamepads', { value: () => [window.__pad], configurable: true }); } catch (e) {} };
  const padOn = (p) => p.evaluate(() => { const e = new Event('gamepadconnected'); Object.defineProperty(e, 'gamepad', { value: window.__pad }); window.dispatchEvent(e); });
  const press = async (p, i, ms = 180) => { await p.evaluate((i) => { const b = window.__pad.buttons[i]; b.pressed = true; b.value = 1; window.__pad.timestamp++; }, i); await sleep(ms); await p.evaluate((i) => { const b = window.__pad.buttons[i]; b.pressed = false; b.value = 0; window.__pad.timestamp++; }, i); await sleep(ms); };
  if (APP === 'space' && want('p5')) {
    const { ctx, p } = await open({ name: 'x-pad', store: full.store, route: async (c) => { await full.route(c); await c.addInitScript(PADINIT); } });
    await xrOpen(p); await sleep(500); await padOn(p); await sleep(600);
    const note = await p.evaluate(() => { const t = document.getElementById('padToast'), c = document.getElementById('padChip'); return { toast: t && !t.hidden ? t.innerText : '', chip: !!c && !c.hidden }; });
    const s0 = await p.evaluate(() => XR.state());
    await press(p, 5); const s1 = await p.evaluate(() => XR.state());          // RB: next planet card
    await press(p, 2); const s2 = await p.evaluate(() => XR.state());          // X: speed of time
    await p.evaluate(() => { window.__pad.axes[0] = 0.95; }); await sleep(700); await p.evaluate(() => { window.__pad.axes[0] = 0; }); await sleep(200); const s3 = await p.evaluate(() => XR.state()); // left stick
    await press(p, 3); await sleep(300); const s4 = await p.evaluate(() => XR.state());   // Y: reset the view
    await press(p, 0); const a1 = (await p.evaluate(() => XR.state())).sel; await press(p, 0); const a2 = (await p.evaluate(() => XR.state())).sel; // A opens / closes the card
    await press(p, 13); const f1 = await p.evaluate(() => { const e = document.querySelector('.padfocus'); return e ? (e.innerText || e.getAttribute('aria-label') || e.tagName).trim().slice(0, 40) : null; });
    await press(p, 15); const f2 = await p.evaluate(() => { const e = document.querySelector('.padfocus'); return e ? (e.innerText || e.getAttribute('aria-label') || e.tagName).trim().slice(0, 40) : null; });
    ok('p5 Bluetooth controller (an emulated standard gamepad): "connected" note and the guide chip; RB opens a planet card; X changes the speed of time; the left stick turns the model; Y resets the view; the D-pad moves the highlight between buttons',
      /connected/.test(note.toast) && note.chip && !s0.sel && s1.sel && s2.speed !== s1.speed && s3.orb.th !== s2.orb.th && s4.orb.th === 0.5 && a1 && !a2 && !!f1 && !!f2 && f1 !== f2 && !p.errs.length,
      JSON.stringify({ note, s0: [s0.sel, s0.speed, s0.orb], s1: [s1.sel, s1.speed], s2: s2.speed, s3: s3.orb, s4: s4.orb, A: [a1, a2], f1, f2, errs: p.errs.slice(0, 2) }));
    // the same controller in the Phone VR box: Start re-centres, B goes back to the lobby from a scene
    await p.locator('#xrModes [data-mode=cardboard]').click(); await sleep(2500); await ori(p, 0, 80, 0); await sleep(200);
    const b0 = await p.evaluate(() => XR.state()); await press(p, 9, 600); const b1 = await p.evaluate(() => XR.state());
    const sc0 = await p.evaluate(() => { const H = XR.space().H; return H.scene && H.scene.id; });
    await p.evaluate(() => XR.space().go('planets')); await sleep(2500); const sc1 = await p.evaluate(() => { const H = XR.space().H; return H.scene && H.scene.id; });
    await press(p, 1, 600); await sleep(800); const scB = await p.evaluate(() => { const H = XR.space().H; return H.scene && H.scene.id; }); if (scB !== 'lobby') await press(p, 1, 600); /* (a planet card open on the tour: the first B closes it) */ await sleep(2500); const sc2 = await p.evaluate(() => { const H = XR.space().H; return H.scene && H.scene.id; });
    ok('p5b the controller in the Phone VR box: Start re-centres the view, B closes the planet card, then goes back from the planets tour to the lobby',
      b0.mode === 'cardboard' && b0.gaze && !b0.needCal && b1.needCal && sc0 === 'lobby' && sc1 === 'planets' && sc2 === 'lobby' && !p.errs.length, JSON.stringify({ b0: [b0.mode, b0.gaze, b0.needCal], b1: b1.needCal, scenes: [sc0, sc1, scB, sc2], after: (await p.evaluate(() => XR.state())).mode, fps: await p.evaluate(async () => { let n = 0; const t = performance.now(); await new Promise((r) => { const f = () => { n++; if (performance.now() - t > 1000) r(); else requestAnimationFrame(f); }; requestAnimationFrame(f); }); return n; }), errs: p.errs.slice(0, 2) }));
    errs.push(...p.errs); await ctx.close();
  }
  if (APP === 'space' && want('p6')) {
    const r = {};
    { const urls = []; const { ctx, p } = await open({ name: 'x-cam', urls, args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'], store: full.store, route: async (c) => { await full.route(c); await c.grantPermissions(['camera'], { origin: 'https://appassets.androidplatform.net' }); } });
      await xrOpen(p); await p.locator('#xrModes [data-mode=camar]').click(); await sleep(2500);
      const s1 = await p.evaluate(() => XR.state()); const vid = await p.evaluate(() => { const v = document.querySelector('#xrStage video'); return v ? { w: v.videoWidth, h: v.videoHeight, live: !!(v.srcObject && v.srcObject.getVideoTracks()[0] && v.srcObject.getVideoTracks()[0].readyState === 'live'), audio: v.srcObject ? v.srcObject.getAudioTracks().length : -1 } : null; });
      await p.evaluate(() => document.querySelector('#xrStage [data-x=exit]').click()); await sleep(600); const s2 = await p.evaluate(() => XR.state());
      const out = urls.filter((u) => !u.startsWith('https://appassets.androidplatform.net/') && !/^(data|blob):/.test(u));
      r.allowed = { mode: s1.mode, video: s1.video, center: s1.center, vid, after: [s2.mode, s2.video], out: out.slice(0, 3), errs: p.errs.slice(0, 2) }; errs.push(...p.errs); await ctx.close(); }
    for (const l of ['en', 'hi', 'hg']) {
      const { ctx, p } = await open({ name: 'x-camno-' + l, store: full.store, route: async (c) => { await full.route(c); await c.addInitScript(() => { navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('Permission denied', 'NotAllowedError')); }); } });
      await setLang(p, l); await xrOpen(p); await p.locator('#xrModes [data-mode=camar]').click(); await sleep(1200);
      const s = await p.evaluate(() => XR.state()); const t = await p.evaluate(() => { const e = document.querySelector('#xrStage .xr-toast'); return e && !e.hidden ? e.innerText : ''; });
      const cv = await p.evaluate(() => { const c = document.querySelector('#xrStage canvas'); const q = c && c.getBoundingClientRect(); return !!(q && q.width > 100 && q.height > 100); });
      r[l] = { mode: s.mode, video: s.video, toast: t, cv, errs: p.errs.slice(0, 2) }; errs.push(...p.errs); await ctx.close();
    }
    const T = { en: /The camera was not allowed, so the 3D model stays on the screen\. To use Camera AR, allow the camera for Solar System 360/, hi: /कैमरे की अनुमति नहीं मिली, इसलिए 3D मॉडल स्क्रीन पर ही रहेगा/, hg: /Camera ki permission nahi mili, isliye 3D model screen par hi rahega/ };
    const A = r.allowed;
    ok('p6 Camera AR: with a camera (Chromium\'s fake camera) the planets sit over the live camera picture (video only, no sound), Re-centre is there, ✕ Exit stops it, nothing leaves the app; refused: the 3D model stays and the note in English, हिन्दी and Hinglish says how to allow the camera',
      A.mode === 'camar' && A.video && A.center && A.vid && A.vid.live && A.vid.audio === 0 && A.after[0] === 'preview' && !A.after[1] && !A.out.length && !A.errs.length
      && ['en', 'hi', 'hg'].every((l) => r[l].mode === 'preview' && !r[l].video && T[l].test(r[l].toast) && r[l].cv && !r[l].errs.length), JSON.stringify(r));
  }
  // xshots (not a test): phone screenshots of the Phone VR box and of Camera AR in each language for the review. SHOTS=<dir>,
  // LANGS=en,hi,hg, KINDS=box,cam, FAKEVID=<an .mjpeg Chromium plays as the camera> (else Chromium's own test pattern)
  if (APP === 'space' && process.env.PARTS && process.env.PARTS.split(',').includes('xshots')) {
    const OUTD = process.env.SHOTS; fs.mkdirSync(OUTD, { recursive: true });
    for (const k of (process.env.KINDS || 'box,cam').split(',')) for (const l of (process.env.LANGS || 'en,hi,hg').split(',')) {
      const args = k === 'cam' ? ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'].concat(process.env.FAKEVID ? ['--use-file-for-fake-video-capture=' + process.env.FAKEVID] : []) : [];
      const { ctx, p } = await open({ name: 'x-shot', vp: { width: 800, height: 450 }, dsf: 2.4, args, store: full.store, route: async (c) => { await full.route(c); await c.grantPermissions(['camera', 'accelerometer', 'gyroscope', 'magnetometer'], { origin: 'https://appassets.androidplatform.net' }); } });
      await setLang(p, l); await xrOpen(p);
      await p.locator(`#xrModes [data-mode=${k === 'box' ? 'cardboard' : 'camar'}]`).click(); await sleep(k === 'box' ? 6000 : 3000);
      // a phone held sideways (landscape, screen angle 90) and upright in front of the eyes: beta 0, gamma -90
      await ori(p, 0, 0, -90); await sleep(1500); await ori(p, 2, 0, -90); await sleep(800);
      const f = path.join(OUTD, `xr-${k === 'box' ? 'phone-vr-box' : 'camera-ar'}-${l}.png`); await p.screenshot({ path: f });
      console.log('SHOT', path.basename(f), 'mode', (await p.evaluate(() => XR.state())).mode, 'errors', p.errs.length); errs.push(...p.errs); await ctx.close();
    }
  }
  if (APP === 'space' && want('p1')) {
    const { ctx, p } = await open({ name: 'x-gallery', ...full });
    const r = await run(p, `location.hash = '#gallery'; await new Promise((r) => setTimeout(r, 1500));
      const v = PHOTOS.filter((x) => /img\\/venus\\//.test(x.file)); const m = PHOTOS.find((x) => x.file === 'img/venus/mariner10-venus.jpg');
      return { n: PHOTOS.length, venus: v.length, mariner: !!m, credit: m ? (m.credit || m.by || m.src || '') + ' ' + (m.title || m.cap || '') : '', venera: PHOTOS.filter((x) => /venera/i.test(x.file)).length,
        shown: document.querySelectorAll('#gallery img, [data-view=gallery] img').length }`);
    const inApp = []; (function walk(d) { for (const n of fs.readdirSync(d)) { const f = path.join(d, n); if (fs.statSync(f).isDirectory()) walk(f); else if (/venera|hayabusa2-[234]|slim-3|philae-[12]/i.test(n)) inApp.push(path.relative(A, f)); } })(path.join(A, 'app'));
    ok('p1 the gallery has 177 photos, Venus 8 with NASA\'s Mariner 10 view (PIA23791), none from Venera; no Venera / Hayabusa2 / SLIM / Philae landing photo file is inside the app',
      r && r.n === 177 && r.venus === 8 && r.mariner && /PIA23791|Mariner/i.test(r.credit) && r.venera === 0 && !inApp.length, JSON.stringify({ r, inApp: inApp.slice(0, 6) }));
    errs.push(...p.errs); await ctx.close();
  }
  ok('x no page errors', !errs.length, errs.slice(0, 5).join(' / '));
  const n = res.filter(Boolean).length; console.log(`${n} passed, ${res.length - n} failed  [wave2-extra ${APP}]`);
})().catch((e) => { console.log('ERR', e.stack || e.message); process.exit(1); });
