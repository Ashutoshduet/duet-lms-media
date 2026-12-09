// The teacher's class page with Space Lab, Drone Simulator and Robotics Lab 360 (Build 7), in a real browser.
// usage: node devtools/test/questclass.mjs <outdir>     env: BASE (default http://127.0.0.1:8852), PART (see below)
//   PART=teacher   the teacher's page alone: start screen, students' cards, large text, Hindi / Hinglish, a phone, the
//                  activity picker for every app (screenshots; students are put in by hand, no network)
//   PART=p2p       a teacher and three students (Drone, Robotics, Space) over the real public PeerJS server
//   PART=relay     the same through the DUET STEM relay (BASE must serve classrelay/relay.php with a test config that
//                  allows BASE's origin; the students are told to use only the relay)
//   PART=panels    the class pages on the headset panels of the three apps (pictures of the panel canvases)
//   PART=sci       Science Lab and Human Body: joining asks no name, the roll number is checked, the relay path
//   PART=relayd    the relay with light "students" (classnet.js alone in a page, no 3D app): one message for everyone,
//                  one per app, joining a paused class, back after more than 2 minutes away (also when locked), a
//                  locked class, the relay switched off (Robotics rule), auto-rejoin giving up, a code clash, the
//                  "key" error, End class when the page is closed (env RELAYDIR, RELAYDATA: the relay's test folders)
// The site is served with the PHP server (static files + relay): node $HOME/b5env/phpserve.mjs <site> 8852
import { createRequire } from 'module'; import fs from 'fs'; import { webcrypto as crypto } from 'crypto';
const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const out = process.argv[2] || '/tmp/questclass'; fs.mkdirSync(out, { recursive: true });
const BASE = process.env.BASE || 'http://127.0.0.1:8852', PART = process.env.PART || 'p2p', SLOW = +(process.env.SLOW || 1), PEER = +(process.env.PEER || 0);
let fails = 0, passes = 0; const errors = [];
const T0 = Date.now(); const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + `[${Math.round((Date.now() - T0) / 1000)}s] ` + m); if (c) passes++; else fails++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// a school code for the test (as roboschool.mjs): saved on the device and added to the code list the apps download
const sha = async (s) => Buffer.from(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))).toString('hex');
const H = await sha('duet-lic|' + 'TESTQCLS0001');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required',
  '--disable-features=WebRtcHideLocalIpsWithMdns,IntensiveWakeUpThrottling', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding'] });
async function page(path, tag, o = {}) {
  const ctx = await b.newContext({ viewport: o.vw || { width: 1280, height: 800 }, userAgent: o.ua, deviceScaleFactor: o.dpr || 1, hasTouch: !!o.touch, isMobile: !!o.mobile });
  // the 3D apps drawn in software on a small machine: at most ~4 frames a second each, so three of them and the teacher's
  // page all stay responsive (a real device draws at the screen's rate)
  if (!o.fullSpeed) await ctx.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (cb) => setTimeout(() => raf(cb), 330); });
  // a Meta Quest 3 emulated by IWER (the Immersive Web Emulation Runtime, MIT): WebXR sessions with controllers, in this browser
  if (o.iwer) { await ctx.addInitScript({ content: fs.readFileSync(o.iwer, 'utf8') }); await ctx.addInitScript(() => { const d = new window.IWER.XRDevice(window.IWER.metaQuest3); d.installRuntime({ forceInstall: true }); d.stereoEnabled = false; d.position.set(0, 1.6, 0); window.xrdev = d; }); }
  if (o.teacherData) await ctx.addInitScript((d) => { try { if (!localStorage.getItem('duet.teacher.v1')) localStorage.setItem('duet.teacher.v1', d); } catch (e) { /* */ } }, o.teacherData);
  await ctx.addInitScript(([h, relayUrl, via]) => { try {
    localStorage.setItem('duet.lic.v1', JSON.stringify({ h, u: '2027-12-31', a: ['*'], n: 'Test School', k: '0001', t: Date.now() }));
    if (relayUrl) localStorage.setItem('duet.class.relayUrl', JSON.stringify(relayUrl)); if (via) localStorage.setItem('duet.class.via', JSON.stringify(via));
  } catch (e) { /* */ } }, [H, o.relayUrl || '', o.via || '']);
  // Build 23: PEER = a PeerJS server on this computer (devtools/test/peerlocal.mjs): the apps and the class page use it instead
  // of the public 0.peerjs.com, and every request that is not to this computer is aborted
  if (PEER) await ctx.addInitScript((port) => { let v0; Object.defineProperty(window, 'peerjs', { configurable: true, get() { return v0; }, set(v) {
    if (v && v.Peer && !v.Peer.local) { const P0 = v.Peer; class P extends P0 { constructor(id, opt) { if (id && typeof id === 'object') { opt = id; id = undefined; } super(id, { ...(opt || {}), host: '127.0.0.1', port, path: '/', secure: false, key: 'peerjs' }); } } P.local = 1; v = { ...v, Peer: P }; } v0 = v; } }); }, PEER);
  // only this site (and, without PEER, the public PeerJS server and its STUN servers): nothing else from the internet
  await ctx.route(/^https?:\/\//, (r) => { const u = r.request().url(); if (u.startsWith(BASE) || /^https?:\/\/127\.0\.0\.1:/.test(u) || (!PEER && /peerjs\.com/.test(u))) return r.continue(); return r.abort(); });
  // (a route added later is asked first)
  await ctx.route('**/licences.json*', async (r) => { try { const res = await r.fetch(); const j = await res.json(); j.codes = j.codes || {}; j.codes[H] = { u: '2027-12-31', a: ['*'], n: 0 }; await r.fulfill({ response: res, body: JSON.stringify(j) }); } catch (e) { r.continue(); } });
  for (const [pat, fn] of o.routes || []) await ctx.route(pat, fn);
  const p = await ctx.newPage(); p.setDefaultTimeout(60000 * SLOW);
  p.on('pageerror', (e) => errors.push(`[${tag}] ${e.message}`)); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR|favicon/.test(m.text())) errors.push(`[${tag}] ${m.text().slice(0, 200)}`); });
  await p.goto(BASE + path, { waitUntil: 'domcontentloaded', timeout: 120000 * SLOW }); return p;
}
const waitFor = async (p, fn, arg, ms = 30000) => { const t0 = Date.now(); while (Date.now() - t0 < ms * SLOW) { try { if (await p.evaluate(fn, arg)) return true; } catch (e) { /* page busy */ } await sleep(300); } return false; };
const tap = async (p, sel) => { for (let i = 0; i < 80; i++) { try { if (await p.$eval(sel, (el) => { if (el.disabled) return false; el.click(); return true; })) return true; } catch (e) { /* not yet */ } await sleep(250); } throw new Error('no ' + sel); };
const shot = async (p, name, full) => { await p.screenshot({ path: `${out}/${name}.png`, fullPage: !!full }); };
const png = async (p, expr, name) => { const d = await p.evaluate(expr); if (d) fs.writeFileSync(`${out}/${name}.png`, Buffer.from(d.split(',')[1], 'base64')); return !!d; };
const STUDENTS = [['drone', '/drone/index.html', () => window.DUET_SIM && window.DUET_SIM.cls], ['robotics', '/robotics/index.html?test&mute&nohome&lesson=blink', () => window.app && window.app.cls], ['space', '/space/index.html#home', () => window.DUETCL]];
const LINK = { drone: 'DUET_SIM.cls', robotics: 'app.cls', space: 'DUETCL' };

async function teacher(name, o = {}) {
  const T = await page('/class/', 'teacher', { vw: { width: 1366, height: 900 }, ...o });
  await T.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('duet.teacher')) localStorage.removeItem(k); }); await T.reload({ waitUntil: 'domcontentloaded' });
  await T.waitForSelector('#c-name'); await T.fill('#c-name', name); await tap(T, '[data-a="create"]');
  const code = await T.evaluate(() => document.querySelector('#code').textContent); ok(/^\d{4}$/.test(code), `teacher's class code ${code}`);
  return { T, code };
}
async function students(code, o = {}, only = null) {
  const S = [];
  // the drone (the busiest page: physics and a big world) loads last, so the others load on a quiet machine
  for (const app of ['robotics', 'space', 'drone']) { const i = STUDENTS.findIndex((x) => x[0] === app); const [, path, ready] = STUDENTS[i]; if (only && !only.includes(app)) continue;
    const p = await page(path, app, o); const t0 = Date.now(); const r = await waitFor(p, ready, null, 150000);
    ok(r, `${app}: the app loaded with its class button (${Math.round((Date.now() - t0) / 1000)} s)`);
    S.push({ p, app, roll: String(i + 1), L: LINK[app], i });
  }
  return S.sort((a, b) => a.i - b.i);
}
const linkEval = (s, body) => s.p.evaluate(new Function(`const L = ${s.L}; ${body}`));

// ---------------------------------------------------------------- the class, either way
async function liveClass(mode, half) {
  const relayUrl = mode === 'relay' ? BASE + '/classrelay/relay.php' : '';
  const { T, code } = await teacher('8 B · Quest lab', { relayUrl });
  if (mode === 'relay') ok(await waitFor(T, () => window.DUETCLASS.RH.ok === true, null, 20000), 'teacher page: the relay is ready');
  else ok(await waitFor(T, () => !!document.querySelector('#net.ok'), null, 40000), 'teacher page: connected to the PeerJS server');
  const S = await students(code, { relayUrl, via: mode === 'relay' ? 'relay' : '' }, half === 'b' ? ['drone', 'robotics'] : null);
  const D = S[0];
  if (half === 'b') return liveClassB(mode, T, code, S, D);
  // the drone student joins through the dialog (code and roll only); the others through the link
  await tap(D.p, '[data-classchip]'); await D.p.waitForSelector('#dq-code');
  ok(!(await D.p.$('#dq-name')) && (await D.p.$$('.dq-card input')).length === 2, 'the join dialog asks only for the class code and the roll number');
  await D.p.fill('#dq-roll', 'Riya'); await D.p.fill('#dq-code', code); await tap(D.p, '[data-q="join"]');
  ok(/roll number/i.test(await D.p.textContent('.dq-err')), 'a name typed as the roll number is refused');
  await D.p.fill('#dq-roll', '1'); await tap(D.p, '[data-q="join"]'); await shot(D.p, `${mode}-drone-joined`);
  for (const s of S.slice(1)) await linkEval(s, `L.link.join('${code}', '${s.roll}')`);
  for (const s of S) ok(await waitFor(s.p, new Function(`return ${s.L}.link.state === 'on'`), null, 45000), `${s.app} student ${s.roll} connected ${mode === 'relay' ? 'through the relay' : 'directly'} (${await linkEval(s, 'return L.link.state + " " + L.link.via + " " + L.link.err')})`);
  for (const s of S) ok(await linkEval(s, `return L.link.via === '${mode === 'relay' ? 'relay' : 'p2p'}'`), `${s.app}: link is ${mode}`);
  ok(await waitFor(T, () => document.querySelectorAll('.card:not(.off)').length >= 3, null, 30000), 'teacher sees the 3 students');
  ok(await T.evaluate(() => !/Riya/.test(document.body.textContent)), 'the name typed in the roll box never reached the teacher');
  const card = (r) => T.evaluate((r) => { const c = document.querySelector(`.card[data-roll="${r}"]`); return c ? { ap: c.querySelector('.ap').textContent, act: c.querySelector('.act').textContent, st: c.querySelector('.st').textContent, b: c.querySelector('.thumb').textContent } : null; }, r);
  ok(await waitFor(T, () => /Drone/.test(document.querySelector('.card[data-roll="1"] .ap')?.textContent || '') && /Free flight/.test(document.querySelector('.card[data-roll="1"] .act')?.textContent || ''), null, 20000), 'card 1: Drone Simulator, Free flight · Village: ' + JSON.stringify(await card('1')));
  ok(await waitFor(T, () => /Robotics/.test(document.querySelector('.card[data-roll="2"] .ap')?.textContent || '') && /Blink/.test(document.querySelector('.card[data-roll="2"] .act')?.textContent || '') && /Step \d+ of \d+/.test(document.querySelector('.card[data-roll="2"] .st')?.textContent || ''), null, 20000), 'card 2: Robotics Lab, the lesson and its step: ' + JSON.stringify(await card('2')));
  ok(await waitFor(T, () => /Space/.test(document.querySelector('.card[data-roll="3"] .ap')?.textContent || '') && /Orrery/.test(document.querySelector('.card[data-roll="3"] .st')?.textContent || ''), null, 20000), 'card 3: Space Lab, the page it is on: ' + JSON.stringify(await card('3')));
  ok(await T.evaluate((m) => [...document.querySelectorAll('.card')].every((c) => /Screen/.test(c.querySelector('.thumb').textContent) && (m !== 'relay' || /Relay/.test(c.querySelector('.thumb').textContent))), mode), `cards show Screen${mode === 'relay' ? ' and the relay badge' : ''}`);
  ok(await T.evaluate(() => /🚁 1/.test(document.querySelector('#apps').textContent) && /🤖 1/.test(document.querySelector('#apps').textContent)), 'the code bar counts students per app');
  await shot(T, `${mode}-teacher-live`);

  if (half !== 'c') { // (through the relay, each half on its own: the test PHP server answers one request at a time)
  // the same activity on every headset: Drone → Training lesson, chosen once for everyone
  await tap(T, '[data-a="send"]'); await T.waitForSelector('#dlg-b [data-x="app"]');
  await tap(T, '#dlg-b [data-x="app"][data-v="drone"]'); await sleep(300); await shot(T, `${mode}-teacher-picker-drone`);
  await tap(T, '#dlg-b [data-x="o1"][data-id="village:lesson"]');
  ok(await waitFor(D.p, () => DUET_SIM.mission.type === 'lesson', null, 20000), 'the drone student is now in the Training lesson');
  for (const s of S.slice(1)) ok(await waitFor(s.p, () => /Drone Simulator/.test(document.querySelector('.dq-msg')?.textContent || ''), null, 20000), `the ${s.app} student is asked to open the Drone Simulator: "${await s.p.evaluate(() => document.querySelector('.dq-msg')?.textContent || '')}"`);
  await shot(S[1].p, `${mode}-robotics-goapp`);
  ok(await T.evaluate(() => /Training lesson/.test(document.querySelector('#target')?.textContent || '')), 'the teacher page shows the class activity');
  ok(await waitFor(T, () => /Step 1 of 6/.test(document.querySelector('.card[data-roll="1"] .st')?.textContent || ''), null, 20000), 'card 1 shows the lesson step: ' + JSON.stringify(await card('1')));
  // one student: a robotics lesson, a space place
  await tap(T, '.card[data-roll="2"] [data-a="send1"]'); await T.waitForSelector('#q'); await T.fill('#q', 'traffic'); await sleep(400);
  await tap(T, '#dlg-b [data-x="o1"][data-id="traffic"]');
  ok(await waitFor(S[1].p, () => app.lessonId === 'traffic', null, 20000), 'robotics student 2 opened the lesson the teacher sent');
  await tap(T, '.card[data-roll="3"] [data-a="send1"]'); await T.waitForSelector('#dlg-b [data-x="app"][data-v="space"].on'); await shot(T, `${mode}-teacher-picker-space`);
  await tap(T, '#dlg-b [data-x="o1"][data-id="compare"]');
  ok(await waitFor(S[2].p, () => location.hash === '#compare', null, 20000), 'space student 3 is on Compare sizes');
  ok(await waitFor(T, () => /Compare/.test(document.querySelector('.card[data-roll="3"] .act')?.textContent || ''), null, 20000), 'card 3 follows: ' + JSON.stringify(await card('3')));

  }
  if (half === 'c' || mode === 'p2p') {
  // raised hand, eyes on me, a ready message, the language
  await linkEval(D, 'L.link.raiseHand(true)');
  ok(await waitFor(T, () => !!document.querySelector('.card.help[data-roll="1"]'), null, 15000), 'the raised hand shows on the teacher page');
  await tap(T, '.card.help [data-a="lower"]'); ok(await waitFor(D.p, () => !DUET_SIM.cls.link.help, null, 15000), 'the teacher lowers it');
  await tap(T, '[data-a="eyes"]'); await T.waitForSelector('#dlg-b .pre button'); await tap(T, '#dlg-b .pre button[data-i="3"]'); await tap(T, '#dlg-b [data-x="go"]');
  for (const s of S) ok(await waitFor(s.p, () => /Look at the board/.test(document.querySelector('.dq-freeze')?.textContent || ''), null, 20000), `${s.app}: "eyes on your teacher" with the line`);
  ok(await D.p.evaluate(() => DUET_SIM.sim.paused), 'the drone stops while the class is paused');
  await shot(S[2].p, `${mode}-space-frozen`);
  await tap(T, '[data-a="eyes"]'); for (const s of S) ok(await waitFor(s.p, () => !document.querySelector('.dq-freeze'), null, 20000), `${s.app}: resumed`);
  await tap(T, '[data-a="msg"]'); await T.waitForSelector('#dlg-b .pre button'); if (mode === 'relay') ok(await T.evaluate(() => /relay/.test(document.querySelector('#dlg-b .warnline')?.textContent || '')), 'the message box says relay students get only ready messages');
  await shot(T, `${mode}-teacher-message`); await tap(T, '#dlg-b .pre button[data-i="0"]');
  for (const s of S) ok(await waitFor(s.p, () => /Well done, everyone/.test(document.querySelector('.dq-msg')?.textContent || ''), null, 20000), `${s.app}: the ready message arrives`);
  await tap(T, '[data-a="lang"]'); await tap(T, '#dlg-b [data-x="l"][data-v="hi"]');
  ok(await waitFor(S[1].p, () => document.documentElement.lang === 'hi', null, 20000), 'robotics switches to Hindi');
  ok(await waitFor(D.p, () => DUET_SIM.cls.L() === 'hi' && /क्लास/.test(document.querySelector('[data-classchip]').textContent), null, 20000), 'the drone class button speaks Hindi');
  ok(await waitFor(S[2].p, () => localStorage.getItem('ss360-narr') === 'hi', null, 20000), 'space narration set to Hindi');
  await shot(D.p, `${mode}-drone-hindi`);
  await tap(T, '[data-a="msg"]'); await T.waitForSelector('#dlg-b .pre button'); await tap(T, '#dlg-b .pre button[data-i="2"]');
  ok(await waitFor(D.p, () => /5 मिनट बचे हैं/.test(document.querySelector('.dq-msg')?.textContent || ''), null, 20000), 'a ready message reaches the Hindi student in Hindi');
  if (mode === 'p2p') {
    await tap(T, '[data-a="msg"]'); await T.waitForSelector('#mtxt'); await T.fill('#mtxt', 'Fly to the pond'); await tap(T, '#dlg-b [data-x="go"]');
    ok(await waitFor(D.p, () => /Fly to the pond/.test(document.querySelector('.dq-msg')?.textContent || ''), null, 20000), 'a typed message reaches a student on the direct link');
  }
  }

}

// the second half (Drone and Robotics students only): results, names, the live picture, a late joiner, the end
async function liveClassB(mode, T, code, S, D) {
  for (const s of S) await linkEval(s, `L.link.join('${code}', '${s.roll}')`);
  for (const s of S) ok(await waitFor(s.p, new Function(`return ${s.L}.link.state === 'on' && ${s.L}.link.via === '${mode === 'relay' ? 'relay' : 'p2p'}'`), null, 45000), `${s.app} student ${s.roll} connected (${mode})`);
  ok(await waitFor(T, () => document.querySelectorAll('.card:not(.off)').length >= 2, null, 30000), 'teacher sees the 2 students');
  await T.evaluate(() => DUETCLASS.sendOpen(undefined, 'drone', 'village:lesson'));
  ok(await waitFor(D.p, () => DUET_SIM.mission.type === 'lesson', null, 20000), 'the class activity: the drone student is in the Training lesson');
  // results: a mission and a lesson finished, kept until the teacher's page confirms them
  await D.p.evaluate(() => { const m = DUET_SIM.mission; m.finish.call({ insp: { t0: DUET_SIM.sim.time - 95 }, type: 'inspect' }, 'Inspection'); });
  await S[1].p.evaluate(() => app.onLessonComplete(app.rt.lesson));
  ok(await waitFor(T, () => DUETCLASS.cls().results.some((r) => r.roll === '1' && r.app === 'drone' && /inspect/.test(r.id)), null, 20000), 'the drone mission result reaches the teacher');
  ok(await waitFor(T, () => DUETCLASS.cls().results.some((r) => r.roll === '2' && r.app === 'robotics' && r.id === 'blink'), null, 20000), 'the robotics lesson result reaches the teacher');
  ok(await waitFor(D.p, () => DUET_SIM.cls.link.results.length && DUET_SIM.cls.link.results.every((r) => r.sent), null, 20000), 'the teacher page confirms the result to the drone app');
  ok(await T.evaluate(() => JSON.stringify(DUETCLASS.cls().results).indexOf('Riya') < 0), 'no name in the results');
  if (mode === 'p2p') { // review 1: what a (changed) app sends over a real direct link is checked on the teacher's page
    await S[1].p.evaluate(() => { const c = app.cls.link.conn; c.send({ t: 'snap', img: 'data:image/jpeg" onerror="window.__xss=1" x="' }); c.send({ t: 'st', s: { act: 'traffic', batt: { l: '<img src=x onerror="window.__xss=2">' }, step: 1e9 } });
      c.send({ t: 'res', r: { rid: 'evilrid01', id: 'traffic', app: 'robotics', ok: true, stars: 1e9, title: '<img src=x onerror="window.__xss=3">' } }); c.send({ t: 'res', r: [1] }); });
    ok(await waitFor(T, () => DUETCLASS.cls().results.some((r) => r.rid === 'evilrid01' && r.stars === 3), null, 20000), 'a result with 10⁹ stars arrives with 3');
    ok(await T.evaluate(() => !window.__xss && !document.querySelector('[onerror]') && !DUETCLASS.S.students.get('2').img && document.querySelectorAll('.card').length >= 2), 'the picture, status and result payloads did not run; the cards still draw');
  }
  if (mode === 'relay' && process.env.RELAYDIR) { // review 1: back on the relay after more than 2 minutes away, while joining is locked
    const R = S[1]; const ctx = R.p.context(); const blk = (r) => r.abort(); await ctx.route('**/classrelay/relay.php*', blk);
    ok(await waitFor(R.p, () => app.cls.link.state === 'lost', null, 30000), 'robotics: the Wi-Fi is gone (its relay requests fail)');
    fs.writeFileSync(process.env.RELAYDIR + '/relay-test-now.txt', '200'); // (the relay's clock: 3 min 20 s later)
    ok(await waitFor(T, () => document.querySelector('.card[data-roll="2"]')?.classList.contains('off'), null, 20000), 'the teacher sees roll 2 away');
    await tap(T, '[data-a="lock"]'); await sleep(2500);
    await ctx.unroute('**/classrelay/relay.php*', blk);
    ok(await waitFor(R.p, () => app.cls.link.state === 'on' && app.cls.link.via === 'relay', null, 30000), 'back on Wi-Fi after 3 minutes, in a locked class: robotics goes on through the relay (' + await R.p.evaluate(() => app.cls.link.state + ' ' + app.cls.link.err) + ')');
    ok(await waitFor(T, () => !document.querySelector('.card[data-roll="2"]')?.classList.contains('off'), null, 20000), 'and the teacher sees roll 2 back');
    await tap(T, '[data-a="lock"]'); fs.writeFileSync(process.env.RELAYDIR + '/relay-test-now.txt', '0');
  }
  await tap(T, '.tabs [data-tab="att"]'); await T.waitForSelector('[data-roster="1"]'); await T.fill('[data-roster="1"]', 'Asha Verma'); await T.press('[data-roster="1"]', 'Tab'); await sleep(300); await shot(T, `${mode}-teacher-attendance`);
  await tap(T, '.tabs [data-tab="results"]'); await sleep(400); await shot(T, `${mode}-teacher-results`, true);
  ok(await T.evaluate(() => document.querySelectorAll('.sc').length >= 2), 'the results table has both results');
  await tap(T, '.tabs [data-tab="live"]'); await sleep(300);
  ok(await T.evaluate(() => /Asha Verma/.test(document.querySelector('.card[data-roll="1"]').textContent)), 'the name typed by the teacher shows on the card (only on this page)');
  if (mode === 'p2p') { // the live picture
    await tap(T, '.card[data-roll="1"] [data-a="watch"]');
    ok(await waitFor(T, () => (document.querySelector('#bigimg')?.naturalWidth || 0) >= 400, null, 40000), 'watch: a big live picture of the drone student\'s view');
    await shot(T, `${mode}-teacher-watch`); await T.keyboard.press('Escape');
  } else ok(await T.evaluate(() => document.querySelector('.card[data-roll="1"] [data-a="watch"]').disabled), 'watch is off for a student on the relay (no pictures through it)');
  // a late joiner of the class activity's app goes there by itself; joining a class in "eyes on me" pauses the app at once
  await linkEval(D, 'L.link.leave()'); ok(await waitFor(T, () => document.querySelector('.card[data-roll="1"]').classList.contains('off'), null, 30000), 'the drone student left');
  await D.p.evaluate(() => { DUET_SIM.mission.start('free'); });
  await T.evaluate(() => { DUETCLASS.S.frozen = { p: 3 }; DUETCLASS.broadcast({ t: 'cmd', do: 'freeze', p: 3 }); });
  await linkEval(D, `L.link.join('${code}', '1')`);
  ok(await waitFor(D.p, () => DUET_SIM.CL.frozen && !!document.querySelector('.dq-freeze'), null, 45000), 'joining a paused class: the drone pauses at once ("eyes on your teacher")');
  ok(await waitFor(D.p, () => DUET_SIM.mission.type === 'lesson', null, 45000), 'joining again, the drone student is sent to the class activity');
  await T.evaluate(() => { DUETCLASS.S.frozen = null; DUETCLASS.broadcast({ t: 'cmd', do: 'unfreeze' }); });
  ok(await waitFor(D.p, () => !DUET_SIM.CL.frozen && !document.querySelector('.dq-freeze'), null, 20000), 'and goes on when the teacher resumes');
  if (mode === 'relay') { // review 1: the relay no longer allowed (Robotics: a headset or VR) → the app leaves it and goes on directly
    await S[1].p.evaluate(() => { app.cls.link.o.relay = () => false; });
    ok(await waitFor(S[1].p, () => app.cls.link.via !== 'relay', null, 8000), 'robotics leaves the relay at once when it is no longer allowed');
    ok(await waitFor(S[1].p, () => app.cls.link.state === 'on' && app.cls.link.via === 'p2p', null, 40000), 'and goes on over the direct link (' + await S[1].p.evaluate(() => app.cls.link.state + ' ' + app.cls.link.via) + ')');
    ok(await waitFor(T, () => { const s = DUETCLASS.S.students.get('2'); return s && s.online && s.via === 'p2p'; }, null, 20000), 'the teacher page has roll 2 on the direct link');
  }
  // end
  T.on('dialog', (d) => d.accept()); await tap(T, '[data-a="end"]');
  for (const s of S) ok(await waitFor(s.p, new Function(`return ${s.L}.link.state === 'off'`), null, 25000), `${s.app}: the class has ended`);
  await shot(S[1].p, `${mode}-robotics-ended`);
}

// ---------------------------------------------------------------- the teacher's page alone
async function teacherPage() {
  const { T } = await teacher('8 B · Science');
  await T.evaluate(() => { const S = DUETCLASS.S; const add = (roll, app, st, extra = {}) => S.students.set(roll, { roll, app, via: extra.via || 'relay', online: true, seen: Date.now(), since: Date.now(), st, ...extra });
    add('1', 'drone', { act: 'village:lesson', step: 2, of: 6, mode: 'Camera Drone', vr: true, batt: { l: 82, c: false } });
    add('2', 'robotics', { act: 'traffic', step: 3, of: 9, vr: true, batt: { l: 41, c: true }, help: true });
    add('3', 'space', { act: 'sgame', step: 5, of: 8, vr: true, batt: { l: 67, c: false } });
    add('4', 'science', { act: 'solubility', step: 1, of: 7, vr: false }, { via: 'p2p', conn: { open: true, send() {} } });
    add('5', 'body', { act: 'lab:heart', vr: true, quiz: { i: 2, n: 5, score: 2 } }, { via: 'p2p', conn: { open: true, send() {} } });
    add('6', 'maths', { mode: '' }, { online: false, seen: Date.now() - 300000 });
    DUETCLASS.cls().roster['2'] = 'Asha'; DUETCLASS.cls().results.push({ rid: 'r1', at: Date.now(), roll: '1', kind: 'activity', id: 'village:lesson', app: 'drone', steps: 6, done: 6, ok: true, secs: 140 }, { rid: 'r2', at: Date.now(), roll: '2', kind: 'activity', id: 'traffic', app: 'robotics', steps: 9, done: 9, ok: true, stars: 3, secs: 300 });
    document.querySelector('.tabs [data-tab="live"]').click(); });
  await sleep(500); await shot(T, 'teacher-live-en');
  ok(await T.evaluate(() => document.querySelectorAll('.card').length === 6 && /Camera Drone/.test(document.body.textContent) && /Step 4 of 9/.test(document.body.textContent)), 'six cards, one per app, with their steps');
  ok(await T.evaluate(() => !document.querySelector('.card[data-roll="1"] [data-a="quiz1"]') && !!document.querySelector('.card[data-roll="4"] [data-a="quiz1"]')), 'the quiz button only where the app has quizzes');
  const over = await T.evaluate(() => { const bad = []; for (const el of document.querySelectorAll('.card *')) { if (el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).overflow === 'visible' && el.children.length === 0) bad.push(el.className + ':' + el.textContent.slice(0, 20)); } return bad; });
  ok(over.length === 0, 'no text runs out of a card: ' + over.slice(0, 5).join(' | '));
  for (const l of ['hi', 'hg']) { await tap(T, `#langs [data-l="${l}"]`); await sleep(300); await shot(T, `teacher-live-${l}`); }
  ok(await T.evaluate(() => /Activity par bhejo/.test(document.body.textContent)), 'Hinglish buttons');
  await tap(T, '#langs [data-l="en"]'); await tap(T, '#b-big'); await sleep(300); await shot(T, 'teacher-live-big');
  ok(await T.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.controls .btn')).fontSize) >= 19), 'large text for a headset browser');
  for (const a of ['drone', 'robotics', 'space', 'science']) { await tap(T, '[data-a="send"]'); await tap(T, `#dlg-b [data-x="app"][data-v="${a}"]`); await sleep(300); await shot(T, `teacher-picker-${a}`);
    ok(await T.evaluate(() => document.querySelectorAll('#dlg-b [data-x="o1"]').length > 3), `the picker lists ${a} activities`); await T.keyboard.press('Escape'); }
  await tap(T, '[data-a="send"]'); await tap(T, '#dlg-b [data-x="app"][data-v="robotics"]'); await T.fill('#q', 'smart'); await sleep(400);
  { const n = await T.evaluate(() => document.querySelectorAll('#dlg-b [data-x="o1"]').length); ok(n >= 5, `searching "smart" finds robotics lessons, the project bank too (${n})`); } await T.keyboard.press('Escape');
  await tap(T, '[data-a="quiz"]'); await sleep(300); ok(await T.evaluate(() => [...document.querySelectorAll('#dlg-b [data-x="app"]')].map((b) => b.dataset.v).join() === 'science,maths,body'), 'quizzes: only the apps that have them'); await T.keyboard.press('Escape');
  await tap(T, '[data-a="msg"]'); await sleep(300); await shot(T, 'teacher-message-big'); await T.keyboard.press('Escape');
  // a phone
  const P = await page('/class/', 'teacher-phone', { vw: { width: 390, height: 844 }, mobile: true, touch: true, dpr: 2, teacherData: await T.evaluate(() => JSON.stringify(DUETCLASS.D)) }); await sleep(1200);
  await P.evaluate(() => { const S = DUETCLASS.S; S.students.set('2', { roll: '2', app: 'robotics', via: 'relay', online: true, seen: Date.now(), since: Date.now(), st: { act: 'traffic', step: 3, of: 9, vr: true, help: true, batt: { l: 41 } } }); S.students.set('3', { roll: '3', app: 'space', via: 'relay', online: true, seen: Date.now(), since: Date.now(), st: { act: 'sgame', vr: true } }); document.querySelector('.tabs [data-tab="live"]').click(); });
  await sleep(500); await shot(P, 'teacher-phone', true);
  ok(await P.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'phone: no sideways scrolling');
  await tap(P, '[data-a="send"]'); await sleep(400); await shot(P, 'teacher-phone-picker');
  ok(await P.evaluate(() => { const d = document.querySelector('dialog'); return d.getBoundingClientRect().right <= window.innerWidth + 1; }), 'phone: the picker fits the screen');
  // the start screen
  const N = await page('/class/', 'teacher-new', { vw: { width: 1280, height: 800 } }); await sleep(500); await shot(N, 'teacher-start');
  ok(await N.evaluate(() => /Drone Simulator/.test(document.body.textContent) && /Robotics Lab/.test(document.body.textContent)), 'the start screen names all six apps');
  await N.context().close(); await P.context().close();
  await review1Teacher(T);
}
// review 1 (Build 7): what comes from an app is checked before it is kept or shown; a big class; the panel's tools
async function review1Teacher(T) {
  T.on('dialog', (d) => d.accept());
  // a direct link silent for 100 s: the 10-second check marks it away (checked at the end)
  await T.evaluate(() => { window.__sent = []; const fake = (tag) => ({ open: true, send(m) { window.__sent.push([tag, m]); }, close() { window.__sent.push([tag, 'closed']); window.__closed[tag] = 1; } }); window.__fake = fake; window.__closed = {};
    DUETCLASS.S.students.set('p9', { roll: 'p9', app: 'space', via: 'p2p', online: true, seen: Date.now() - 100000, since: Date.now(), st: {}, conn: fake('p9') }); });
  const rv = await T.evaluate(() => {
    const C = DUETCLASS, S = C.S, r = {}; window.__xss = 0;
    const s = { roll: '9', app: 'drone', via: 'p2p', online: true, seen: Date.now(), since: Date.now(), st: {}, conn: window.__fake('9') }; S.students.set('9', s);
    C.handle(s, { t: 'snap', img: 'data:image/jpeg" onerror="window.__xss=1" x="' }); r.badImg = s.img == null;
    C.handle(s, { t: 'snap', img: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=' }); r.svg = s.img == null;
    C.handle(s, { t: 'snap', img: 'data:image/png;base64,' + 'A'.repeat(30000) }); r.big = s.img == null;
    C.handle(s, { t: 'snap', img: ['data:image/png;base64,AAAA'] }); r.arr = s.img == null;
    C.handle(s, { t: 'snap', img: 'data:image/png;base64,iVBORw0KGgo=' }); r.good = s.img === 'data:image/png;base64,iVBORw0KGgo=';
    C.handle(s, { t: 'st', s: { act: 'village:race', step: 1e9, of: 'x', batt: { l: '<img src=x onerror="window.__xss=2">', c: 1 }, quiz: { i: '<b>', n: 1e9, score: -5 }, state: '<i>', help: 'yes', title: { toString: 1 }, extra: '<script>' } });
    r.st = JSON.stringify(s.st);
    C.handle(s, { t: 'st', s: { act: 'village:race', batt: { l: 7.6, c: false } } }); r.batt = !!(s.st.batt && s.st.batt.l === 8 && s.st.batt.c === false);
    C.handle(s, { t: 'st', s: [1, 2] }); r.stArr = JSON.stringify(s.st) === '{}';
    C.handle(s, { t: 'st', s: { act: 'village:race', batt: { l: 7.6, c: false } } });
    const n0 = C.cls().results.length;
    C.handle(s, { t: 'res', r: [1, 2] }); C.handle(s, { t: 'res', r: 'x' }); C.handle(s, { t: 'res', r: null });
    C.handle(s, { t: 'res', r: { rid: 'x'.repeat(45), id: 'a', stars: 1e9 } });
    C.handle(s, { t: 'res', r: { rid: 'goodrid01', id: 'village:race', app: 'drone', stars: 1e9, ok: true, secs: 1e12, items: [null, 5, { q: '<b>q</b>' }], title: '<img src=x onerror="window.__xss=3">' } });
    C.handle(s, { t: 'res', r: { rid: 'goodrid01', id: 'village:race', app: 'drone', stars: 2, ok: true } });
    const kept = C.cls().results.slice(n0); r.kept = kept.length; r.stars = kept[0] && kept[0].stars; r.items = kept[0] && kept[0].items.length; r.secs = kept[0] && kept[0].secs;
    r.last = s.lastRes === kept[0]; r.acks = window.__sent.filter((x) => x[1].t === 'ack').map((x) => x[1].rid).join();
    return r; });
  ok(rv.badImg && rv.svg && rv.big && rv.arr && rv.good, 'a picture is kept only as a small JPEG/PNG/WebP in base64: a quote, SVG, 30 KB or a list is dropped ' + JSON.stringify(rv));
  ok(!/[<>]/.test(rv.st) && /"step":999/.test(rv.st) && !/batt|extra|title|state|"of"/.test(rv.st) && /"quiz":\{"i":0,"n":99,"score":0,"done":false\}/.test(rv.st) && /"help":true/.test(rv.st), 'a status is cleaned when it arrives (numbers in range, no markup, unknown fields dropped): ' + rv.st);
  ok(rv.batt && rv.stArr, 'battery rounded to a whole number; a status that is a list counts as empty');
  ok(rv.kept === 1 && rv.stars === 3 && rv.items === 1 && rv.secs === 86400 && rv.last, `a result is cleaned before it is kept: once, stars at most 3, bad items dropped (${rv.kept}, ${rv.stars}, ${rv.items})`);
  ok(rv.acks === 'goodrid01,goodrid01', 'the clean result id is confirmed to the app (each time it comes): ' + rv.acks);
  await tap(T, '.tabs [data-tab="results"]'); await sleep(300); await tap(T, '.tabs [data-tab="live"]'); await sleep(400);
  await T.evaluate(() => { const s = DUETCLASS.S.students.get('9'); s.img = 'data:image/jpeg" onerror="window.__xss=4" x="'; document.querySelector('.tabs [data-tab="live"]').click(); }); await sleep(300);
  ok(await T.evaluate(() => !window.__xss && !document.querySelector('[onerror]') && !!document.querySelector('.card[data-roll="9"]')), 'no payload ran or reached the page; the Live and Results tabs still draw');
  await T.evaluate(() => { DUETCLASS.S.students.get('9').img = 'data:image/png;base64,iVBORw0KGgo='; }); await tap(T, '.card[data-roll="9"] [data-a="watch"]'); await sleep(300);
  ok(await T.evaluate(() => document.querySelector('#bigimg').getAttribute('src') === 'data:image/png;base64,iVBORw0KGgo=' && !window.__xss), 'watch: the picture is shown escaped'); await T.keyboard.press('Escape'); await sleep(200);
  ok(await T.evaluate(() => !!document.querySelector('.card[data-roll="9"] .b.bt.low') && /8%/.test(document.querySelector('.card[data-roll="9"] .b.bt').textContent)), 'battery under 20 % (not charging) is shown in red');
  // raised hands first, "Lower all hands"
  ok(await T.evaluate(() => document.querySelector('#grid .card').dataset.roll === '2'), 'the raised hand (roll 2) is the first card');
  await T.evaluate(() => DUETCLASS.handle(DUETCLASS.S.students.get('9'), { t: 'st', s: { act: 'village:race', help: true, batt: { l: 8 } } })); await sleep(300);
  ok(await T.evaluate(() => [...document.querySelectorAll('#grid .card')].slice(0, 2).map((c) => c.dataset.roll).join() === '2,9'), 'a new raised hand moves its card to the front');
  await T.evaluate(() => { DUETCLASS.RH.q.length = 0; window.__sent.length = 0; }); await tap(T, '[data-a="lowerall"]'); await sleep(300);
  ok(await T.evaluate(() => !document.querySelector('.card.help') && DUETCLASS.RH.q.length === 1 && DUETCLASS.RH.q[0].to === '*' && DUETCLASS.RH.q[0].m.do === 'help_off' && window.__sent.some((x) => x[0] === '9' && x[1].do === 'help_off')), '"Lower all hands": every hand down, one relay message for all');
  await shot(T, 'review-teacher-live');
  // a filter by app
  await tap(T, '[data-a="appf"][data-v="drone"]'); await sleep(200);
  ok(await T.evaluate(() => [...document.querySelectorAll('#grid .card')].map((c) => c.dataset.roll).join() === '1,9'), 'filter: only the Drone students');
  await shot(T, 'review-teacher-filter'); await tap(T, '[data-a="appf"][data-v=""]'); await sleep(200);
  ok(await T.evaluate(() => document.querySelectorAll('#grid .card').length === DUETCLASS.S.students.size), 'filter off: everyone again');
  // labels for the icon buttons
  ok(await T.evaluate(() => [...document.querySelectorAll('.card .ca button')].filter((b) => !/[A-Za-z]{3}/.test(b.textContent)).every((b) => (b.getAttribute('aria-label') || '').length > 3 && b.title) && !!document.querySelector('#b-big').getAttribute('aria-label') && !!document.querySelector('#dlg-x').getAttribute('aria-label') && !!document.querySelector('.card.off [data-a="forget"][title]')),
    'every icon button (💬 📤 📝 ⏏ ✕, A+, the dialog ✕) has a label and a title');
  // remove a student who is online
  await tap(T, '.card[data-roll="9"] [data-a="remove"]'); await sleep(900);
  ok(await T.evaluate(() => !document.querySelector('.card[data-roll="9"]') && window.__sent.some((x) => x[0] === '9' && x[1].do === 'end') && window.__sent.some((x) => x[0] === '9' && x[1] === 'closed')), 'remove: the student\'s app is told the class ended, the card goes');
  // "eyes on me" warns about relay students
  await tap(T, '[data-a="eyes"]'); await T.waitForSelector('#dlg-b .pre button');
  ok(await T.evaluate(() => /relay/.test(document.querySelector('#dlg-b .warnline')?.textContent || '')), '"Eyes on me" says relay students see only ready messages'); await T.keyboard.press('Escape'); await sleep(200);
  // a relay student and a direct link: the relay wins only when the direct link is silent or the app says hello on the relay
  const sup = await T.evaluate(() => { const C = DUETCLASS, S = C.S, r = {};
    S.students.set('p7', { roll: 'p7', app: 'space', via: 'p2p', online: true, seen: Date.now() - 15000, since: Date.now(), st: {}, conn: window.__fake('p7') });
    S.students.set('p8', { roll: 'p8', app: 'space', via: 'p2p', online: true, seen: Date.now(), since: Date.now(), st: {}, conn: window.__fake('p8') });
    const a = C.relayCome('p7', 'space'); r.silent = !!a && a.via === 'relay' && a.conn === null && window.__sent.some((x) => x[0] === 'p7' && x[1] === 'closed');
    r.alive = C.relayCome('p8', 'space') === null && S.students.get('p8').via === 'p2p';
    const b = C.relayCome('p8', 'space', true); r.hello = !!b && b.via === 'relay'; return r; });
  ok(sup.silent && sup.alive && sup.hello, 'the relay takes over from a direct link silent for 15 s, or on a relay hello; not from a live one ' + JSON.stringify(sup));
  // 80 relay students: one message for all, one per app
  const big = await T.evaluate(async () => { const C = DUETCLASS, S = C.S, apps = ['drone', 'space', 'robotics', 'science']; await C.catLoad();
    for (let i = 101; i <= 180; i++) S.students.set(String(i), { roll: String(i), app: apps[i % 4], via: 'relay', online: true, seen: Date.now(), since: Date.now(), st: {} });
    C.RH.q.length = 0; const n = C.broadcast({ t: 'cmd', do: 'freeze', p: 1 }); const q1 = C.RH.q.map((x) => x.to).join();
    C.RH.q.length = 0; C.sendOpen(undefined, 'drone', 'village:lesson'); const q2 = C.RH.q.map((x) => x.to + ':' + x.m.do).sort().join();
    C.RH.q.length = 0; C.broadcast({ t: 'cmd', do: 'msg', text: 'typed' }); const q3 = C.RH.q.length;
    for (let i = 101; i <= 180; i++) S.students.delete(String(i)); C.RH.q.length = 0; S.target = null; return { n, q1, q2, q3 }; });
  ok(big.n >= 80 && big.q1 === '*', `"Eyes on me" for 80 relay students: one relay message for everyone (${big.q1}), sent to ${big.n}`);
  ok(/@drone:open/.test(big.q2) && /@space:goapp/.test(big.q2) && /@robotics:goapp/.test(big.q2) && /@science:goapp/.test(big.q2) && !/\d:/.test(big.q2), 'Send to activity for 80: one relay message per app (open in Drone, "open the app" for the others): ' + big.q2);
  ok(big.q3 === 0, 'typed text never goes to the relay');
  // Maths activities in Science Lab
  const mo = await T.evaluate(() => { const C = DUETCLASS, K = C.CAT; const both = [...K.by.maths.keys()].find((k) => K.by.science.has(k)), only = [...K.by.maths.keys()].find((k) => !K.by.science.has(k)), sci = [...K.by.science.values()].find((i) => i.s === 'physics').id;
    return { both: C.canOpen({ app: 'science' }, 'maths', both), only: C.canOpen({ app: 'science' }, 'maths', only), sci: C.canOpen({ app: 'maths' }, 'science', sci), item: !!C.itemOf('science', both) }; });
  ok(mo.both === true && mo.only === false && mo.sci === true && mo.item, 'Science Lab opens a maths activity only when it has it; Maths Lab opens the science ones ' + JSON.stringify(mo));
  // delete an old class
  await T.evaluate(() => { DUETCLASS.D.classes['9999'] = { name: 'Old class', created: 1, last: Date.now() - 40 * 86400e3, roster: { 1: 'X' }, results: [], att: {}, tk: 'k'.repeat(24) }; });
  await tap(T, '#b-classes'); await T.waitForSelector('#dlg-b [data-x="del"][data-c="9999"]');
  ok(await T.evaluate(() => !document.querySelector(`#dlg-b [data-x="del"][data-c="${DUETCLASS.D.cur}"]`) && !!document.querySelector('#dlg-b [data-x="del"][aria-label]')), 'old classes have a delete button (not the class that is open)');
  await shot(T, 'review-teacher-classes'); await tap(T, '#dlg-b [data-x="del"][data-c="9999"]'); await sleep(600);
  ok(await T.evaluate(() => !DUETCLASS.D.classes['9999'] && !/Old class/.test(localStorage.getItem('duet.teacher.v1'))), 'deleted, also from the browser\'s storage'); await T.keyboard.press('Escape');
  ok(await waitFor(T, () => { const s = DUETCLASS.S.students.get('p9'); return s && !s.online && !s.conn; }, null, 15000) && await T.evaluate(() => !!window.__closed.p9), 'a direct link silent for over 90 s is closed and the student shown as away');
  // names kept by an older version are removed at once; the activity list is loaded again when it failed
  let cat = 0; const old = JSON.stringify({ lang: 'en', cur: '4242', classes: { 4242: { name: 'Old', created: Date.now(), last: Date.now(), roster: {}, att: {}, tk: 'k'.repeat(24), results: [{ rid: 'r1old', at: Date.now(), roll: '3', name: 'Riya Sharma', kind: 'activity', id: 'traffic', app: 'robotics', steps: 9, done: 9, ok: true }] } } });
  const O = await page('/class/', 'teacher-old', { teacherData: old, routes: [['**/class/catalog.json*', (r) => (cat++ === 0 ? r.abort() : r.continue())]] }); await sleep(1500);
  ok(await O.evaluate(() => !/Riya/.test(localStorage.getItem('duet.teacher.v1')) && /r1old/.test(localStorage.getItem('duet.teacher.v1'))), 'a name in an old result is removed from the browser\'s storage at once (the result stays)');
  ok(await O.evaluate(() => DUETCLASS.CAT === null), 'the activity list failed to load the first time');
  await tap(O, '[data-a="send"]'); ok(await waitFor(O, () => document.querySelectorAll('#dlg-b [data-x="o1"]').length > 3, null, 15000), `Send to activity loads it again and shows it (${cat} tries)`);
  await O.context().close();
}

// ---------------------------------------------------------------- the headset panels
async function panels() {
  // Drone: the headset menu with the Class button, and the class pages drawn on it
  const D = await page('/drone/index.html', 'drone'); ok(await waitFor(D, () => window.DUET_SIM && DUET_SIM.cls, null, 150000), 'drone loaded');
  const dm = () => DUET_SIM.xrMenu.material.map.image.toDataURL('image/png');
  await D.evaluate(() => DUET_SIM.drawXRMenu()); await png(D, dm, 'vr-drone-menu');
  ok(await D.evaluate(() => DUET_SIM.XRM.buttons.some((b) => b.id === 'class')), 'drone headset menu has the Class button');
  await D.evaluate(() => DUET_SIM.xrAction('class')); await png(D, dm, 'vr-drone-join');
  ok(await D.evaluate(() => DUET_SIM.XRM.buttons.filter((b) => /^cl:k_\d$/.test(b.id)).length === 10), 'the keypad has 10 digit keys');
  await D.evaluate(() => { for (const k of ['1', '2', '3', '4', 'go', '1', '7']) DUET_SIM.xrAction('cl:k_' + k); DUET_SIM.drawXRMenu(); }); await png(D, dm, 'vr-drone-join-typed');
  ok(await D.evaluate(() => DUET_SIM.cls.keypad.code === '1234' && DUET_SIM.cls.keypad.roll === '17'), 'typed on the keypad: code 1234, roll 17');
  await D.evaluate(() => { DUET_SIM.xrAction('cl:k_go'); DUET_SIM.drawXRMenu(); }); await sleep(500); await png(D, dm, 'vr-drone-class');
  ok(await D.evaluate(() => DUET_SIM.cls.vrPage === 'class' && DUET_SIM.cls.link.inClass), 'join pressed: the class page shows');
  await D.evaluate(() => { DUET_SIM.cls.link.report({ kind: 'activity', id: 'village:lesson', title: 'Training lesson', steps: 6, done: 6, ok: true }); DUET_SIM.xrAction('cl:results'); }); await png(D, dm, 'vr-drone-results');
  await D.evaluate(() => { const c = DUET_SIM.cls; c.link.leave(); c.vrClose(); c.link.frozen = { msg: 'Look at the board.' }; c.makeHud(c.ad.THREE, DUET_SIM.scene); c.drawHud(true, null); }); await png(D, () => DUET_SIM.cls.hud.c.toDataURL(), 'vr-hud-eyes');
  await D.evaluate(() => { const c = DUET_SIM.cls; c.link.frozen = null; c.drawHud(false, { from: true, icon: '📲', text: 'Your teacher has opened Robotics Lab 360: Traffic lights. Open the Robotics Lab 360 app to join in. Press the Meta button, open Robotics Lab 360 from your Library and join with the same code.' }); }); await png(D, () => DUET_SIM.cls.hud.c.toDataURL(), 'vr-hud-goapp');
  // review 1: a welcome into a paused class pauses the drone; while paused no headset button works; goapp only for our apps
  const fr = await D.evaluate(() => { const c = DUET_SIM.cls, X = DUET_SIM.XRM, r = {}; c.vrClose(); DUET_SIM.drawXRMenu();
    c.link.onData({ t: 'welcome', name: '8 B', frozen: { p: 3 } }); r.frozen = DUET_SIM.CL.frozen && !!c.link.frozen && !!document.querySelector('.dq-freeze');
    X.menuOpen = true; X.focus = X.buttons.findIndex((b) => b.id === 'class'); const f0 = X.focus; DUET_SIM.xrPadPress(); r.pad = !c.vrOn;
    DUET_SIM.xrPadNav('left'); DUET_SIM.xrPadNav('right'); r.nav = X.focus === f0; r.sel = DUET_SIM.onXRSelect({ visible: true }) === false;
    c.link.onData({ t: 'welcome', name: '8 B' }); r.goesOn = !DUET_SIM.CL.frozen && !c.link.frozen && !document.querySelector('.dq-freeze');
    X.focus = X.buttons.findIndex((b) => b.id === 'class'); DUET_SIM.xrPadPress(); r.padAfter = c.vrOn;
    c.link.onData({ t: 'cmd', do: 'freeze', p: 1 }); c.link.leave(); r.leaveFree = !DUET_SIM.CL.frozen;
    c.prompt = null; c.onCommand({ t: 'cmd', do: 'goapp', app: 'toString' }); c.onCommand({ t: 'cmd', do: 'goapp', app: '__proto__' }); r.bad = !c.prompt;
    c.onCommand({ t: 'cmd', do: 'goapp', app: 'robotics' }); r.good = !!c.prompt && !!document.querySelector('.dq-msg a[href="../robotics/"]');
    c.vrOpen('join'); DUET_SIM.drawXRMenu(); X.focus = 3; DUET_SIM.xrAction('cl:k_1'); r.focus = X.focus; c.vrClose(); X.menuOpen = false; return r; });
  ok(fr.frozen && fr.goesOn, 'drone: a welcome into a paused class pauses it at once; a welcome without it lets it go on ' + JSON.stringify(fr));
  ok(fr.pad && fr.nav && fr.sel && fr.padAfter, 'drone: while paused the headset menu takes no select, pad press or pad move; afterwards it does');
  ok(fr.leaveFree, 'drone: leaving a paused class never leaves the drone paused');
  ok(fr.bad && fr.good, 'drone: "open the app" only for one of our six apps (not "toString" or "__proto__")');
  ok(fr.focus === -1, 'drone: a class keypad press clears the pad focus');
  // Robotics: the 👥 tab of the headset panel
  const R = await page('/robotics/index.html?test&mute&nohome&lesson=traffic', 'robotics'); ok(await waitFor(R, () => window.app && app.cls && app.xr && app.xr.ui, null, 150000), 'robotics loaded');
  const rp = () => app.xr.ui.cv.toDataURL('image/png');
  await R.evaluate(() => { app.xr.ui.sig = ''; app.xr.ui.draw(); }); await png(R, rp, 'vr-robotics-panel');
  ok(await R.evaluate(() => app.xr.ui.items.some((i) => i.id === 'tab:class')), 'robotics headset panel has the class tab');
  ok(await R.evaluate(() => { const k = app.cls.link; const a = k.relayAllowed; app.xr.session = {}; const b = k.relayAllowed; app.xr.session = null; return a === true && b === false; }), 'robotics on a computer may use the relay, but not while a VR session is on');
  await R.evaluate(() => { app.xr.ui.items.find((i) => i.id === 'tab:class').act(); app.xr.ui.sig = ''; app.xr.ui.draw(); }); await png(R, rp, 'vr-robotics-join');
  await R.evaluate(() => { for (const k of ['5', '6', '7', '8', 'go', '2', '1']) app.cls.vrPress('cl:k_' + k); app.xr.ui.sig = ''; app.xr.ui.draw(); }); await png(R, rp, 'vr-robotics-join-typed');
  await R.evaluate(() => { app.xr.ui.items.find((i) => i.id === 'cl:k_go').act(); app.xr.ui.sig = ''; app.xr.ui.draw(); }); await png(R, rp, 'vr-robotics-class');
  ok(await R.evaluate(() => app.cls.link.inClass && app.xr.ui.tab === 'class'), 'robotics: joined from the panel');
  await R.evaluate(() => { app.setLang('hi'); app.xr.ui.sig = ''; app.xr.ui.draw(); }); await png(R, rp, 'vr-robotics-class-hi');
  await R.evaluate(() => { app.setLang('hg'); app.cls.link.leave(); app.cls.vrOpen('join'); app.xr.ui.sig = ''; app.xr.ui.draw(); }); await png(R, rp, 'vr-robotics-join-hg');
}
async function panels2() {
  // Space: the VR hub in a phone VR box (the same panels as the headset): the lobby button, the hand menu, the class panel
  const S = await page('/space/index.html?app=box', 'space'); ok(await waitFor(S, () => window.DUETCL && document.querySelector('#boxGo'), null, 150000), 'space loaded');
  await S.evaluate(() => { document.querySelector('#boxStart').hidden = false; document.querySelector('#boxGo').click(); });
  ok(await waitFor(S, () => window.duetHub && duetHub.scene && duetHub.scene.id === 'lobby', null, 60000), 'space VR hub open (lobby)'); await sleep(2500); await shot(S, 'vr-space-lobby');
  await S.evaluate(() => duetHub.menu.redraw()); await png(S, () => duetHub.menu.c.toDataURL('image/png'), 'vr-space-handmenu');
  ok(await S.evaluate(() => duetHub.menu.buttons.some((b) => b.id === 'cls')), 'space hand menu has the Class row');
  await S.evaluate(() => duetHub.classOpen()); await sleep(300); await png(S, () => duetHub.classPanel.c.toDataURL('image/png'), 'vr-space-join');
  ok(await S.evaluate(() => duetHub.classPanel.mesh.visible && duetHub.classPanel.buttons.filter((b) => /^cl:k_\d$/.test(b.id)).length === 10), 'space class panel: keypad shown');
  await S.evaluate(() => { for (const k of ['2', '4', '6', '8', 'go', '9']) duetHub.classPanel.onPress('cl:k_' + k); duetHub.classPanel.onPress('cl:k_go'); }); await sleep(800);
  await png(S, () => duetHub.classPanel.c.toDataURL('image/png'), 'vr-space-class'); await shot(S, 'vr-space-class-view');
  ok(await S.evaluate(() => DUETCL.link.code === '2468' && DUETCL.link.roll === '9'), 'space: joined from the panel: ' + await S.evaluate(() => [DUETCL.link.state, DUETCL.link.code, DUETCL.link.roll, DUETCL.vrPage].join(' ')));
  await S.evaluate(() => { DUETCL.link.leave(); DUETCL.vrClose(); });
  // review 1: while paused, a trigger (or a tap in the VR box) presses nothing in Space Lab
  const sf = await S.evaluate(() => { const h = duetHub, sc = h.scene, e0 = sc.empty; let n = 0; sc.empty = () => { n++; }; const c = new THREE.Object3D(); c.userData = {};
    DUETCL.link.onData({ t: 'cmd', do: 'freeze', p: 3 }); h.hubSelect(c); const blocked = n === 0 && !!document.querySelector('.dq-freeze');
    DUETCL.link.onData({ t: 'cmd', do: 'unfreeze' }); h.hubSelect(c); const works = n === 1; sc.empty = e0; return { blocked, works }; });
  ok(sf.blocked && sf.works, 'space: a select does nothing while paused, and works again after ' + JSON.stringify(sf));
  // the screen dialogs on a phone
  const PH = await page('/drone/index.html', 'drone-phone', { vw: { width: 390, height: 844 }, mobile: true, touch: true, dpr: 2 }); await waitFor(PH, () => window.DUET_SIM && DUET_SIM.cls, null, 150000);
  await PH.evaluate(() => document.querySelector('[data-classchip]').click()); await sleep(400); await shot(PH, 'phone-drone-join');
  ok(await PH.evaluate(() => { const r = document.querySelector('.dq-card').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && document.documentElement.scrollWidth <= innerWidth + 1; }), 'phone: the join card fits');
  ok(await PH.evaluate(() => { const c = document.querySelector('[data-classchip]').getBoundingClientRect(); return c.right <= innerWidth && c.width > 30; }), 'phone: the class button is on the screen');
}

// ---------------------------------------------------------------- Science Lab and Human Body
async function sci() {
  const relayUrl = BASE + '/classrelay/relay.php';
  const { T, code } = await teacher('8 B · Science', { relayUrl }); await waitFor(T, () => window.DUETCLASS.RH.ok === true, null, 20000);
  const p = await page('/science/index.html?test&mute&fast', 'science', { relayUrl, via: 'relay' });
  ok(await waitFor(p, () => document.title === 'READY' && window.app && app.cls, null, 170000), 'science app loaded');
  await p.evaluate(() => { app.renderer.setAnimationLoop(null); setInterval(() => { try { app.frame(); } catch (e) { /* */ } }, 700); });
  await p.evaluate(() => app.cls.openPage('join')); await sleep(300); await shot(p, 'sci-join');
  ok(!(await p.$('#dc-name')), 'science: the join dialog has no name box');
  await p.fill('#dc-code', code); await p.fill('#dc-roll', 'Ravi'); await tap(p, '[data-a="join"]'); ok(/roll/i.test(await p.textContent('.dc-err')), 'science: a name as roll number is refused');
  await p.fill('#dc-roll', '12'); await tap(p, '[data-a="join"]');
  ok(await waitFor(p, () => app.cls.link.state === 'on' && app.cls.link.via === 'relay', null, 40000), 'science student joins through the relay');
  await p.evaluate(() => app.openExp('bw10_pond_chain'));
  ok(await waitFor(T, () => /pond/i.test(document.querySelector('.card[data-roll="12"] .act')?.textContent || ''), null, 30000), 'teacher sees the science activity through the relay');
  await tap(T, '[data-a="quiz"]'); await tap(T, '#dlg-b [data-x="cur"]');
  ok(await waitFor(p, () => !!app.cls.quiz, null, 20000), 'a quiz started through the relay');
  await p.evaluate(async () => { const z = app.cls.quiz; while (z.state !== 'done') { app.cls.pick(z.cur.right); await new Promise((r) => setTimeout(r, 100)); app.cls.qNext(); } });
  ok(await waitFor(T, () => DUETCLASS.cls().results.some((r) => r.kind === 'quiz' && r.roll === '12' && r.score > 0), null, 20000), 'the quiz score reaches the teacher (without the questions, through the relay)');
  ok(await waitFor(p, () => app.cls.link.results.every((r) => r.sent), null, 20000), 'and is confirmed');
  const ga = await p.evaluate(() => { const c = app.cls; const html = () => document.querySelector('.dc-msg')?.innerHTML || ''; const h0 = html();
    c.onCommand({ t: 'cmd', do: 'goapp', app: '__proto__' }); c.onCommand({ t: 'cmd', do: 'goapp', app: 'toString' }); const same = html() === h0;
    c.onCommand({ t: 'cmd', do: 'goapp', app: 'drone', title: 'Race' }); return { same, link: !!document.querySelector('.dc-msg a[href="../drone/"]'), text: document.querySelector('.dc-msg').textContent }; });
  ok(ga.same && ga.link, 'science: "open the app" only for our apps, with a link to it on the screen (as in the other apps): ' + ga.text); await shot(p, 'sci-goapp');
  T.on('dialog', (d) => d.accept()); await tap(T, '[data-a="end"]'); ok(await waitFor(p, () => app.cls.link.state === 'off', null, 25000), 'science: the class ended');
}

// Science Lab and Human Body on the direct link (nothing changed for them but the join box and the link underneath)
async function sci2() {
  const { T, code } = await teacher('8 B · Biology');
  ok(await waitFor(T, () => !!document.querySelector('#net.ok'), null, 40000), 'teacher page: connected to the PeerJS server');
  const sp = await page('/science/index.html?test&mute&fast', 'science'); ok(await waitFor(sp, () => document.title === 'READY' && window.app && app.cls, null, 120000), 'science app loaded');
  const bp = await page('/body/index.html?shot=20', 'body'); ok(await waitFor(bp, () => window.app && app.cls, null, 120000), 'human body app loaded');
  await sp.evaluate((c) => app.cls.link.join(c, '4'), code); await bp.evaluate((c) => app.cls.link.join(c, '5'), code);
  ok(await waitFor(sp, () => app.cls.link.state === 'on' && app.cls.link.via === 'p2p', null, 45000), 'science student 4 connected directly');
  ok(await waitFor(bp, () => app.cls.link.state === 'on' && app.cls.link.via === 'p2p', null, 45000), 'body student 5 connected directly');
  await sp.evaluate(() => app.openExp('bw10_pond_chain'));
  ok(await waitFor(T, () => /pond/i.test(document.querySelector('.card[data-roll="4"] .act')?.textContent || ''), null, 30000), 'teacher sees the science activity');
  await tap(T, '.card[data-roll="5"] [data-a="send1"]'); await T.waitForSelector('#dlg-b [data-x="app"][data-v="body"].on'); await T.fill('#q', 'heart'); await sleep(400); await tap(T, '#dlg-b [data-x="o1"]');
  ok(await waitFor(bp, () => app.mode === 'lab' || !!app.journey || !!(app.splitter && app.splitter.set), null, 30000), 'body student opened what the teacher sent');
  await tap(T, '.card[data-roll="4"] [data-a="quiz1"]'); await tap(T, '#dlg-b [data-x="cur"]');
  ok(await waitFor(sp, () => !!app.cls.quiz, null, 20000), 'a quiz on the science student');
  await sp.evaluate(async () => { const z = app.cls.quiz; while (z.state !== 'done') { app.cls.pick(z.cur.right); await new Promise((r) => setTimeout(r, 100)); app.cls.qNext(); } });
  ok(await waitFor(T, () => DUETCLASS.cls().results.some((r) => r.kind === 'quiz' && r.roll === '4' && r.items.length > 0), null, 20000), 'the quiz result with its answers reaches the teacher (direct link)');
  await tap(T, '.card[data-roll="4"] [data-a="watch"]');
  ok(await waitFor(T, () => (document.querySelector('#bigimg')?.naturalWidth || 0) >= 400, null, 40000), 'watch: a big live picture of the science student\'s view'); await shot(T, 'sci-teacher-watch'); await T.keyboard.press('Escape');
  T.on('dialog', (d) => d.accept()); await tap(T, '[data-a="end"]');
  ok(await waitFor(sp, () => app.cls.link.state === 'off', null, 25000) && await waitFor(bp, () => app.cls.link.state === 'off', null, 25000), 'end class: both apps leave');
}

// in a headset (WebXR on an emulated Quest 3): the class page on each app's panel and "eyes on your teacher" in front of the eyes
async function xr() {
  const iwer = process.env.IWER || new URL('../../test/iwer.min.js', import.meta.url).pathname; if (!fs.existsSync(iwer)) { ok(false, 'IWER (iwer.min.js) not found at ' + iwer); return; }
  const hudOk = (p, expr) => p.evaluate(new Function(`const c = ${expr}; if (!c.hud) return 'no hud'; const cam = c.xrCam(); const a = new c.ad.THREE.Vector3(), b = new c.ad.THREE.Vector3(); cam.getWorldPosition(a); c.hud.card.getWorldPosition(b); return c.hud.g.visible && c.hud.dark.visible && a.distanceTo(b) > 0.8 && a.distanceTo(b) < 1.5 ? 'ok' : 'visible ' + c.hud.g.visible + ' d ' + a.distanceTo(b).toFixed(2);`));
  // Drone
  const D = await page('/drone/index.html', 'drone-xr', { iwer, vw: { width: 960, height: 720 } }); ok(await waitFor(D, () => window.DUET_SIM && DUET_SIM.cls, null, 120000), 'drone loaded with the emulated Quest');
  await D.evaluate(() => DUET_SIM.startXR('vr').then(() => DUET_SIM.openXRMenu()));
  ok(await waitFor(D, () => DUET_SIM.renderer.xr.isPresenting, null, 30000), 'drone: in VR');
  await D.evaluate(() => DUET_SIM.xrAction('class')); await sleep(2500); await shot(D, 'xr-drone-class-panel');
  ok(await D.evaluate(() => DUET_SIM.cls.vrOn && DUET_SIM.cls.status().vr === true), 'drone: the class page is on the headset menu; status says VR');
  await D.evaluate(() => { const c = DUET_SIM.cls; c.link.frozen = { msg: 'Look at the board.' }; c.refresh(); }); await sleep(2500);
  ok((await hudOk(D, 'DUET_SIM.cls')) === 'ok', 'drone: "eyes on your teacher" covers the view, the card 1.15 m in front: ' + await hudOk(D, 'DUET_SIM.cls')); await shot(D, 'xr-drone-eyes');
  await D.evaluate(() => { const c = DUET_SIM.cls; c.link.frozen = null; c.say('Your teacher has opened Space Lab. Open the Space Lab app to join in.', '📲', true); }); await sleep(2000); await shot(D, 'xr-drone-message');
  await D.context().close(); // (one 3D app at a time on this small machine)
  // Robotics
  const R = await page('/robotics/index.html?test&mute&nohome&lesson=traffic', 'robotics-xr', { iwer, vw: { width: 960, height: 720 } }); ok(await waitFor(R, () => window.app && app.cls && document.title === 'READY', null, 120000), 'robotics loaded with the emulated Quest');
  ok(await waitFor(R, () => app.cls.link.relayAllowed === false, null, 10000), 'robotics: a device that can start VR counts as a headset, whatever its browser name: no relay');
  await R.evaluate(() => app.cls.openPage('join')); ok(await R.evaluate(() => /straight to your teacher/.test(document.querySelector('.dq-card').textContent) && !/relay/i.test(document.querySelector('.dq-card').textContent)), 'its join page says the class goes straight to the teacher (no relay)');
  await shot(R, 'xr-robotics-join-norelay'); await R.evaluate(() => app.cls.closePage());
  await R.click('#b-vr', { timeout: 20000 }).catch(() => R.evaluate(() => app.xr.enter()));
  ok(await waitFor(R, () => !!app.xr.session, null, 30000), 'robotics: in VR');
  ok(await waitFor(R, () => app.xr.ui.items.some((i) => i.id === 'tab:class'), null, 20000), 'robotics: the headset panel has the class tab');
  await R.evaluate(() => { app.xr.ui.items.find((i) => i.id === 'tab:class').act(); app.xr.ui.sig = ''; }); await sleep(2500); await shot(R, 'xr-robotics-class-tab');
  ok(await R.evaluate(() => app.xr.ui.tab === 'class' && app.cls.status().vr === true), 'robotics: the class tab on the panel; status says VR');
  await R.evaluate(() => { const c = app.cls; c.link.frozen = { msg: 'Look at the board.' }; c.refresh(); }); await sleep(2500);
  ok((await hudOk(R, 'app.cls')) === 'ok', 'robotics: "eyes on your teacher" in front of the eyes: ' + await hudOk(R, 'app.cls')); await shot(R, 'xr-robotics-eyes');
  await R.evaluate(() => { app.cls.link.frozen = null; app.cls.refresh(); }); await R.context().close();
  // Space (the Quest app opens straight into VR: ?app=vr)
  const S = await page('/space/index.html?app=vr', 'space-xr', { iwer, vw: { width: 960, height: 720 } });
  ok(await waitFor(S, () => window.DUETCL && window.duetHub && duetHub.R.xr.isPresenting && duetHub.scene, null, 120000), 'space: the VR Space Lab is open in the headset');
  await S.evaluate(() => duetHub.go('compare')); ok(await waitFor(S, () => duetHub.scene && duetHub.scene.id === 'compare', null, 30000), 'space: in Compare sizes');
  await sleep(9000); // (in the headset a new place fades in once its frames are quick: on this machine that takes up to 9 s)
  ok(await S.evaluate(() => DUETCL.status().act === 'compare' && DUETCL.status().vr === true), 'space: status says the VR place and VR');
  await S.evaluate(() => duetHub.classOpen()); await sleep(2500); await shot(S, 'xr-space-class-panel');
  ok(await S.evaluate(() => duetHub.classPanel.mesh.visible && DUETCL.vrOn), 'space: the class panel stands in front of the student');
  await S.evaluate(() => { DUETCL.vrClose(); DUETCL.link.frozen = { msg: 'Look at the board.' }; DUETCL.refresh(); }); await sleep(2500);
  ok((await hudOk(S, 'DUETCL')) === 'ok', 'space: "eyes on your teacher" in front of the eyes: ' + await hudOk(S, 'DUETCL')); await shot(S, 'xr-space-eyes');
  await S.evaluate(() => { DUETCL.link.frozen = null; DUETCL.refresh(); DUETCL.ad.open('pad'); }); ok(await waitFor(S, () => duetHub.scene && duetHub.scene.id === 'pad', null, 30000), 'space: the teacher\'s "open" goes to the VR place (Launch pad)');
}

// ---------------------------------------------------------------- the relay with light students (review 1)
// each "student" is classnet.js's ClassLink alone in a page (as every app uses it), so many fit on a small machine
async function relayD() {
  const relayUrl = BASE + '/classrelay/relay.php', RD = process.env.RELAYDATA, RDIR = process.env.RELAYDIR;
  if (!RD || !RDIR) { ok(false, 'RELAYDATA and RELAYDIR must name the relay\'s test folders'); return; }
  const cfile = (c) => { try { return JSON.parse(fs.readFileSync(`${RD}/c${c}.json`, 'utf8')); } catch (e) { return null; } };
  fs.writeFileSync(RDIR + '/relay-test-now.txt', '0');
  const { T, code } = await teacher('9 A · Relay', { relayUrl }); ok(await waitFor(T, () => window.DUETCLASS.RH.ok === true, null, 20000), 'teacher page: the relay is ready');
  T.on('dialog', (d) => d.accept());
  const stubs = async (tag, pre) => {
    const p = await page('/tutor.json', tag, { relayUrl, via: 'relay', fullSpeed: true });
    await p.evaluate(async (pre) => { if (pre) for (const [k, v] of Object.entries(pre)) localStorage.setItem('duet.class.' + k, JSON.stringify(v));
      window.CN = await import('/science/js/classnet.js'); window.K = {};
      window.mk = (roll, app, relay = true) => { const k = { cmds: [] }; k.link = new CN.ClassLink({ app, relay, lang: () => 'en', status: () => ({ act: app === 'drone' ? 'village:free' : 'home', mode: 'stub' }), command: (m) => k.cmds.push(m.do), changed: () => {}, snap: () => null }); K[roll] = k; return k; };
      window.join = (code, roll, app, relay) => { localStorage.setItem('duet.class.in', '0'); mk(roll, app, relay).link.join(code, roll); }; }, pre || null);
    return p; };
  const P = await stubs('stubs'); const rolls = [['11', 'drone'], ['12', 'drone'], ['13', 'drone'], ['14', 'space'], ['15', 'space']];
  for (const [r, a] of rolls) await P.evaluate(([c, r, a]) => join(c, r, a), [code, r, a]);
  ok(await waitFor(P, () => Object.values(K).every((k) => k.link.state === 'on' && k.link.via === 'relay'), null, 30000), '5 light students joined through the relay');
  ok(await waitFor(T, () => document.querySelectorAll('.card:not(.off)').length === 5, null, 20000), 'the teacher sees the 5');
  // "eyes on me": one message for everyone in the relay's file; every student pauses; one who joins now pauses at once
  await T.evaluate(() => { DUETCLASS.S.frozen = { p: 3 }; DUETCLASS.broadcast({ t: 'cmd', do: 'freeze', p: 3 }); });
  ok(await waitFor(P, () => Object.values(K).every((k) => k.cmds.includes('freeze') && k.link.frozen), null, 20000), 'every student pauses');
  { const c = cfile(code); const fz = (c && c.dn || []).filter((x) => x[3].do === 'freeze'); ok(fz.length === 1 && fz[0][2] === '*', `the relay keeps "eyes on me" once, for everyone ("*"): ${fz.map((x) => x[2]).join()}`); }
  await P.evaluate((c) => join(c, '16', 'space'), code);
  ok(await waitFor(P, () => K['16'].link.state === 'on' && K['16'].cmds.includes('freeze') && !!K['16'].link.frozen, null, 20000), 'a student who joins the paused class through the relay pauses at once (welcome)');
  await T.evaluate(() => { DUETCLASS.S.frozen = null; DUETCLASS.broadcast({ t: 'cmd', do: 'unfreeze' }); });
  ok(await waitFor(P, () => Object.values(K).every((k) => !k.link.frozen), null, 20000), 'all go on');
  // back after more than 2 minutes away, in a locked class (its own page: only its requests fail)
  const P2 = await stubs('stub21'); await P2.evaluate((c) => join(c, '21', 'drone'), code);
  ok(await waitFor(P2, () => K['21'].link.state === 'on', null, 20000), 'student 21 joined');
  const blk = (r) => r.abort(); await P2.context().route('**/classrelay/relay.php*', blk);
  ok(await waitFor(P2, () => K['21'].link.state === 'lost', null, 30000), 'student 21 loses the Wi-Fi');
  fs.writeFileSync(RDIR + '/relay-test-now.txt', '200');
  ok(await waitFor(T, () => document.querySelector('.card[data-roll="21"]')?.classList.contains('off'), null, 20000), 'the teacher sees 21 away');
  await tap(T, '[data-a="lock"]'); await sleep(2500);
  await P2.context().unroute('**/classrelay/relay.php*', blk);
  ok(await waitFor(P2, () => K['21'].link.state === 'on' && K['21'].link.via === 'relay', null, 30000), 'after 3 min 20 s away, with joining locked, 21 goes on through the relay: ' + await P2.evaluate(() => K['21'].link.state + ' ' + K['21'].link.err));
  ok(await waitFor(T, () => !document.querySelector('.card[data-roll="21"]')?.classList.contains('off'), null, 20000), 'the teacher sees 21 back');
  fs.writeFileSync(RDIR + '/relay-test-now.txt', '0');
  // a new roll number in the locked class: told so, not shown as connected
  await P.evaluate((c) => join(c, '17', 'drone'), code);
  ok(await waitFor(P, () => K['17'].link.err === 'locked' && K['17'].link.state !== 'on', null, 20000), 'a new student in a locked class is told it is locked: ' + await P.evaluate(() => K['17'].link.state + ' ' + K['17'].link.err));
  await P.evaluate(() => K['17'].link.leave()); await tap(T, '[data-a="lock"]');
  // one message per app
  await T.evaluate(() => DUETCLASS.sendOpen(undefined, 'drone', 'village:lesson'));
  ok(await waitFor(P, () => ['11', '12', '13'].every((r) => K[r].cmds.includes('open')) && ['14', '15', '16'].every((r) => K[r].cmds.includes('goapp')), null, 20000), 'Send to activity: the Drone students open it, the Space students are asked to open the Drone app');
  { const c = cfile(code); const op = (c && c.dn || []).filter((x) => x[3].do === 'open' || x[3].do === 'goapp').map((x) => x[2]); ok(op.includes('@drone') && op.includes('@space') && !op.some((x) => /^\d/.test(x)), 'the relay keeps one message per app, not per student: ' + op.join()); }
  // the relay switched off for one student (the Robotics headset rule): it leaves the relay and goes on directly
  await P.evaluate((c) => { window.allow = true; join(c, '31', 'robotics', () => window.allow); }, code);
  ok(await waitFor(P, () => K['31'].link.state === 'on' && K['31'].link.via === 'relay', null, 20000), 'student 31 (relay allowed for now) is on the relay');
  await P.evaluate(() => { window.allow = false; });
  ok(await waitFor(P, () => K['31'].link.via !== 'relay', null, 8000), 'relay switched off: 31 leaves it within a request');
  ok(await waitFor(P, () => K['31'].link.state === 'on' && K['31'].link.via === 'p2p', null, 40000), 'and goes on over the direct link: ' + await P.evaluate(() => K['31'].link.state + ' ' + K['31'].link.via));
  ok(await waitFor(T, () => { const s = DUETCLASS.S.students.get('31'); return s && s.online && s.via === 'p2p'; }, null, 20000), 'the teacher has 31 on the direct link');
  // auto-rejoin after the app was reopened: the 3 hours are not renewed, and it stops when the class is not there (twice)
  const t0 = Date.now() - 60000;
  const P3 = await stubs('stub-old', { code: '9876', roll: '5', in: t0, results: [{ rid: 'oldres01', name: 'Riya Sharma', roll: '5', app: 'drone', id: 'village:race', at: t0, code: '' }] });
  await P3.evaluate(() => { mk('5', 'drone'); });
  ok(await P3.evaluate(() => !/Riya/.test(localStorage.getItem('duet.class.results')) && /oldres01/.test(localStorage.getItem('duet.class.results'))), 'a name kept by an older version is removed from the device at once');
  await sleep(1500); ok(await P3.evaluate((t0) => JSON.parse(localStorage.getItem('duet.class.in')) === t0 && K['5'].link.state !== 'off', t0), 'the app rejoins by itself, without renewing its 3 hours');
  ok(await waitFor(P3, () => K['5'].link.state === 'off' && K['5'].link.err === 'nocode' && JSON.parse(localStorage.getItem('duet.class.in')) === 0, null, 25000), 'class 9876 is not there: after 2 answers it stops trying');
  // a code taken by another class: a new class moves to a new code; the "key" error is shown; End class when the page is closed
  const T2 = await page('/class/', 'teacher2', { relayUrl, vw: { width: 1280, height: 800 } }); await T2.waitForSelector('#c-name');
  await T2.evaluate((c) => DUETCLASS.startClass('Clash', c), code);
  ok(await waitFor(T2, () => DUETCLASS.D.cur && /already in use/.test(document.querySelector('#toast').textContent), null, 20000) && await T2.evaluate((c) => DUETCLASS.D.cur !== c && !DUETCLASS.D.classes[c], code), 'a brand-new class whose code is taken moves to a new code by itself: ' + await T2.evaluate(() => DUETCLASS.D.cur + ' · ' + document.querySelector('#toast').textContent));
  const code2 = await T2.evaluate(() => DUETCLASS.D.cur); ok(await waitFor(T2, () => DUETCLASS.RH.ok === true, null, 20000) && !!cfile(code2), `the new code ${code2} is open on the relay`);
  await shot(T2, 'relayd-teacher-recoded');
  const tk = await T2.evaluate(() => { const C = DUETCLASS.cls(), k = C.tk; C.tk = 'z'.repeat(30); return k; });
  ok(await waitFor(T2, () => /another class/.test(document.querySelector('#rnet')?.textContent || '') && document.querySelector('#rnet').classList.contains('bad'), null, 20000), 'a relay class that now belongs to another key: the page says so (' + await T2.evaluate(() => document.querySelector('#rnet').textContent) + ')');
  await shot(T2, 'relayd-teacher-key');
  await T2.evaluate((k) => { DUETCLASS.cls().tk = k; DUETCLASS.endClass(); }, tk); await sleep(150); await T2.close({ runBeforeUnload: true });
  ok(await (async () => { for (let i = 0; i < 30; i++) { if (!cfile(code2)) return true; await sleep(300); } return false; })(), 'End class, then the page closed at once: the relay class is deleted all the same');
  // End class: every relay student ends, the class is deleted
  await tap(T, '[data-a="end"]');
  ok(await waitFor(P, () => ['11', '12', '13', '14', '15', '16'].every((r) => K[r].link.state === 'off'), null, 25000) && await waitFor(P2, () => K['21'].link.state === 'off', null, 25000), 'End class reaches every relay student (one message for all)');
  ok(await (async () => { for (let i = 0; i < 40; i++) { if (!cfile(code)) return true; await sleep(300); } return false; })(), 'and the relay class is deleted');
}

try {
  if (PART === 'teacher') await teacherPage();
  else if (PART === 'relayd') await relayD();
  else if (PART === 'xr') await xr();
  else if (PART === 'sci2') await sci2();
  else if (PART === 'p2p' || PART === 'relay') await liveClass(PART, 'a');
  else if (PART === 'p2pb' || PART === 'relayb') await liveClass(PART.slice(0, -1), 'b');
  else if (PART === 'relayc') await liveClass('relay', 'c');
  else if (PART === 'panels') await panels();
  else if (PART === 'panels2') await panels2();
  else if (PART === 'sci') await sci();
} catch (e) { ok(false, 'stopped: ' + (e && e.message || e).toString().slice(0, 300)); }
const errs = errors.filter((e) => !/peerjs|WebSocket|ERR_|licences|Could not connect|Lost connection|webgl|GPU stall|THREE.WebGLRenderer|deprecated/i.test(e));
console.log(errs.length ? '\npage errors:\n' + errs.slice(0, 15).join('\n') : '\nno page errors');
if (errs.length) ok(false, `${errs.length} page errors`);
console.log(`\n[${PART}] ${passes} passed, ${fails} failed`);
setTimeout(() => process.exit(fails ? 1 : 0), 4000); await b.close().catch(() => {}); process.exit(fails ? 1 : 0);
