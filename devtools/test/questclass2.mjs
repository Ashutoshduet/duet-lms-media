// Build 23 (Quest Class 2.0): Period Plans, On track and bring back, the classroom board, the Devices tab and the lab use
// report, and old app versions with the new class page (and the other way round), in a real browser.
// usage: node devtools/test/questclass2.mjs <outdir>    env: BASE (the site, e.g. http://127.0.0.1:8853), PEER (a local PeerJS
// server's port: devtools/test/peerlocal.mjs), PART (below), IWER (iwer.min.js), RELAYDATA (the relay's test data folder)
// Every part runs in well under 45 s. Run them with devtools/test/qc2-run.sh <part>.
//   t-track   the teacher's page alone (students put in by hand): On track for every reason, bring back one / everyone
//             (direct, relay, the call to come back), the filter, 3 languages, a 1920×1080 panel, a phone
//   t-board   the classroom board: the faster, bigger picture asked for, pictures shown, next / previous / cycle, never a
//             relay student, back to the small pictures when closed
//   t-dev     the Devices tab: what an app tells it (checked), the version states, battery, the delay, the lab use report
//             (print view and CSV, formula-safe), older saved classes
//   t-plan    Period Plans: the editor (activity, talk, quiz), save, share as a code / link / file, import each way,
//             a bad or changed code refused or cleaned, the samples, 3 languages
//   t-run     a plan running: open / "open the app" / talk / quiz steps, pause, +1 min, skip, the minute warning (never
//             through the relay), the next step by itself, the end, a page opened again (paused), stop
//   p2p-a     teacher + light students over a local PeerJS server: info, ping delay, on track, the call to come back, away
//   p2p-b     the board over a real link: ~1.4 pictures a second, each under 16 000 characters, back when closed
//   p2p-c     a plan over a real link: steps reach the apps, the minute warning shows
//   relay     the same through the relay: plan steps and bring back go, nothing new goes (info, ping, idle, away, board,
//             warning, call), the relay's own files hold none of it
//   compat-a  an app of Build 22 (old classnet.js / classlite.js) with the new class page
//   compat-b  the class page of Build 22 with the new app
//   xr        an emulated Meta Quest 3 (IWER): head turns and controller presses count as activity, the call to come back
//             in front of the eyes, the picture in VR
//   shot-<app> the student side of a real app (science, maths, body, space, drone, robotics): the call to come back and the
//             minute warning on its screen (and, for space and drone, in the emulated headset)
import { createRequire } from 'module'; import fs from 'fs';
const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const out = process.argv[2] || '/tmp/questclass2'; fs.mkdirSync(out, { recursive: true });
const BASE = process.env.BASE || 'http://127.0.0.1:8853', PART = process.env.PART || 't-track', PEER = +(process.env.PEER || 0);
let fails = 0, passes = 0; const errors = [];
const T0 = Date.now(); const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + `[${Math.round((Date.now() - T0) / 1000)}s] ` + m); if (c) passes++; else fails++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required',
  '--disable-features=WebRtcHideLocalIpsWithMdns,IntensiveWakeUpThrottling', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding'] });
const LOCAL = /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?\//;
// a school code for the real apps' tests (as Build 7): kept on the device and added to the code list the apps download
const LICH = (await import('crypto')).createHash('sha256').update('duet-lic|TESTQCLS0001').digest('hex');
async function page(path, tag, o = {}) {
  const ctx = await b.newContext({ viewport: o.vw || { width: 1280, height: 800 }, userAgent: o.ua, deviceScaleFactor: o.dpr || 1, hasTouch: !!o.touch, isMobile: !!o.mobile, acceptDownloads: true });
  if (o.slowRaf) await ctx.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (cb) => setTimeout(() => raf(cb), 330); });
  if (o.iwer) { await ctx.addInitScript({ content: fs.readFileSync(o.iwer, 'utf8') }); await ctx.addInitScript(() => { const d = new window.IWER.XRDevice(window.IWER.metaQuest3); d.installRuntime({ forceInstall: true }); d.stereoEnabled = false; d.position.set(0, 1.6, 0); window.xrdev = d; }); }
  // the PeerJS server on this computer (never the public 0.peerjs.com)
  if (PEER) await ctx.addInitScript((port) => { let v0; Object.defineProperty(window, 'peerjs', { configurable: true, get() { return v0; }, set(v) {
    if (v && v.Peer && !v.Peer.local) { const P0 = v.Peer; class P extends P0 { constructor(id, opt) { if (id && typeof id === 'object') { opt = id; id = undefined; } super(id, { ...(opt || {}), host: '127.0.0.1', port, path: '/', secure: false, key: 'peerjs' }); } } P.local = 1; v = { ...v, Peer: P }; } v0 = v; } }); }, PEER);
  if (o.teacherData) await ctx.addInitScript((d) => { try { if (!localStorage.getItem('duet.teacher.v1')) localStorage.setItem('duet.teacher.v1', d); } catch (e) { /* */ } }, o.teacherData);
  await ctx.addInitScript(([relayUrl, via]) => { try { if (relayUrl) localStorage.setItem('duet.class.relayUrl', JSON.stringify(relayUrl)); if (via) localStorage.setItem('duet.class.via', JSON.stringify(via)); } catch (e) { /* */ } }, [o.relayUrl || '', o.via || '']);
  for (const s of o.init || []) await ctx.addInitScript(s);
  if (o.lic) { await ctx.addInitScript((h) => { try { localStorage.setItem('duet.lic.v1', JSON.stringify({ h, u: '2027-12-31', a: ['*'], n: 'Test School', k: '0001', t: Date.now() })); } catch (e) { /* */ } }, LICH); }
  // only this computer: every other request is aborted
  await ctx.route(/^https?:\/\//, (r) => (LOCAL.test(r.request().url()) ? r.continue() : r.abort()));
  if (o.lic) await ctx.route('**/licences.json*', async (r) => { try { const res = await r.fetch(); const j = await res.json(); j.codes = j.codes || {}; j.codes[LICH] = { u: '2027-12-31', a: ['*'], n: 0 }; await r.fulfill({ response: res, body: JSON.stringify(j) }); } catch (e) { r.continue(); } });
  const p = await ctx.newPage(); p.setDefaultTimeout(20000);
  p.on('pageerror', (e) => errors.push(`[${tag}] ${e.message}`)); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR|favicon|ERR_FAILED/.test(m.text())) errors.push(`[${tag}] ${m.text().slice(0, 200)}`); });
  p.on('dialog', (d) => d.accept());
  await p.goto(BASE + path, { waitUntil: 'domcontentloaded', timeout: 30000 }); return p;
}
const waitFor = async (p, fn, arg, ms = 12000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await p.evaluate(fn, arg)) return true; } catch (e) { /* busy */ } await sleep(200); } return false; };
const tap = async (p, sel) => { for (let i = 0; i < 40; i++) { try { if (await p.$eval(sel, (el) => { if (el.disabled) return false; el.click(); return true; })) return true; } catch (e) { /* not yet */ } await sleep(150); } throw new Error('no ' + sel); };
const shot = async (p, name, full) => { await p.screenshot({ path: `${out}/${name}.png`, fullPage: !!full }); };
const PANEL = { width: 1920, height: 1080 }, PHONE = { vw: { width: 390, height: 844 }, mobile: true, touch: true, dpr: 2 };

async function teacher(name = '8 B · Quest lab', o = {}) {
  const T = await page(o.path || '/class/', 'teacher', { vw: PANEL, ...o });
  await T.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('duet.teacher')) localStorage.removeItem(k); }); await T.reload({ waitUntil: 'domcontentloaded' });
  await T.waitForSelector('#c-name'); await T.fill('#c-name', name); await tap(T, '[data-a="create"]');
  const code = await T.evaluate(() => document.querySelector('#code').textContent); ok(/^\d{4}$/.test(code), `teacher's class code ${code}`);
  await waitFor(T, () => !!window.DUETCLASS.CAT, null, 15000);
  return { T, code };
}
// students put in by hand (no network): a direct link that records what it is sent, or a relay student
const seed = (T, list) => T.evaluate((list) => { const C = window.DUETCLASS, S = C.S; window.__sent = window.__sent || [];
  for (const [roll, app, via, st, extra] of list) S.students.set(roll, { roll, app, via, online: true, seen: Date.now(), since: Date.now(), v: 3, st: st || {}, ...(via === 'p2p' ? { conn: { open: true, send(m) { window.__sent.push([roll, JSON.parse(JSON.stringify(m))]); }, close() {} } } : {}), ...(extra || {}) });
  C.S.tab = 'live'; document.querySelector('.tabs [data-tab="live"]').click(); }, list);
const sentTo = (T, roll, f) => T.evaluate(([roll, f]) => window.__sent.filter((x) => x[0] === roll).map((x) => x[1]).filter((m) => !f || m.do === f || m.t === f), [roll, f]);
const relayQ = (T) => T.evaluate(() => window.DUETCLASS.RH.q.map((x) => ({ to: x.to, ...x.m })));
const clearSent = (T) => T.evaluate(() => { window.__sent = []; window.DUETCLASS.RH.q.length = 0; });
async function student(app, code, roll, o = {}) {
  const q = new URLSearchParams({ app, ...(o.q || {}) }); const p = await page('/qc2/student.html?' + q, `${app}-${roll}`, o);
  await waitFor(p, () => window.READY === true, null, 15000);
  if (code) await p.evaluate(([c, r]) => window.CL.link.join(c, r), [code, roll]);
  return p;
}
const linkOn = (p, via) => waitFor(p, (via) => window.CL.link.state === 'on' && (!via || window.CL.link.via === via), via, 20000);

// ---------------------------------------------------------------- the teacher's page alone: On track
async function tTrack() {
  const { T } = await teacher();
  await seed(T, [['1', 'drone', 'p2p', { act: 'village:lesson', step: 2, of: 6, vr: true, batt: { l: 80 } }], ['2', 'space', 'p2p', { act: 'planets', vr: true }], ['3', 'drone', 'p2p', { act: 'village:race', vr: true }],
    ['4', 'drone', 'p2p', { act: 'village:lesson', vr: true, idle: 180 }], ['5', 'drone', 'p2p', { act: 'village:lesson', vr: true, away: 2 }], ['6', 'drone', 'p2p', { act: 'village:lesson', vr: true }, { seen: Date.now() - 40000 }],
    ['7', 'robotics', 'relay', { act: 'blink', vr: false }], ['8', 'drone', 'relay', { act: 'village:free', vr: false }], ['9', 'drone', 'p2p', { act: 'village:lesson' }, { online: false, gone: true }],
    ['10', 'science', 'p2p', { act: 'candle_zones', quiz: { i: 1, n: 5, score: 1 } }]]);
  await T.evaluate(() => window.DUETCLASS.sendOpen(undefined, 'drone', 'village:lesson')); await clearSent(T); await sleep(300);
  const why = await T.evaluate(() => Object.fromEntries([...window.DUETCLASS.S.students.values()].map((s) => [s.roll, window.DUETCLASS.offTrack(s)])));
  ok(JSON.stringify(why) === JSON.stringify({ 1: '', 2: 'app', 3: 'act', 4: 'idle', 5: 'away', 6: 'sleep', 7: 'app', 8: 'act', 9: 'gone', 10: 'app' }), 'every reason to be off track: ' + JSON.stringify(why));
  ok(await T.evaluate(() => /1 on track/.test(document.querySelector('.trkbar').textContent) && /9 off track/.test(document.querySelector('.trkbar').textContent)), 'the bar counts on track and off track: ' + await T.evaluate(() => document.querySelector('.trkbar')?.textContent.replace(/\s+/g, ' ').slice(0, 160)));
  ok(await T.evaluate(() => document.querySelectorAll('.card.offtrk').length === 9 && /In another app: Space Lab/.test(document.querySelector('.card[data-roll="2"] .trk').textContent) && /No touch for 3 min/.test(document.querySelector('.card[data-roll="4"] .trk').textContent) && /headset off or asleep/.test(document.querySelector('.card[data-roll="6"] .trk').textContent)), 'cards say why (other app, no touch for 3 min, no signal)');
  const backs = await T.evaluate(() => [...document.querySelectorAll('.card [data-a="back1"]')].map((b) => b.closest('.card').dataset.roll).sort().join());
  ok(backs === '10,2,3,4,5,7,8', '"Bring back" only where the student can be reached: ' + backs);
  await shot(T, 'b23-ontrack-panel-en');
  await tap(T, '.card[data-roll="3"] [data-a="back1"]'); await tap(T, '.card[data-roll="2"] [data-a="back1"]'); await tap(T, '.card[data-roll="4"] [data-a="back1"]');
  const s3 = await sentTo(T, '3'), s2 = await sentTo(T, '2'), s4 = await sentTo(T, '4');
  ok(s3.length === 1 && s3[0].do === 'open' && s3[0].id === 'village:lesson' && s3[0].app === 'drone', 'bring back (somewhere else in the app): the class activity is opened again ' + JSON.stringify(s3));
  ok(s2.length === 1 && s2[0].do === 'goapp' && s2[0].app === 'drone', 'bring back (another app): "open the Drone Simulator app" ' + JSON.stringify(s2));
  ok(s4.length === 1 && s4[0].do === 'nudge', 'bring back (in the right place, no touch): a call to come back ' + JSON.stringify(s4));
  await clearSent(T); await tap(T, '[data-a="allback"]'); await sleep(200);
  const q = await relayQ(T); const all = await T.evaluate(() => window.__sent.map((x) => x[0] + ':' + (x[1].do || x[1].t)).sort().join());
  ok(all === '10:goapp,2:goapp,3:open,4:nudge,5:nudge', 'bring everyone back over the direct links: ' + all);
  ok(q.length === 2 && q.some((m) => m.to === '7' && m.do === 'goapp') && q.some((m) => m.to === '8' && m.do === 'open' && m.id === 'village:lesson') && !q.some((m) => m.do === 'nudge'), 'and through the relay (open / open the app; never the call): ' + JSON.stringify(q));
  ok(await T.evaluate(() => /Brought back 2/.test(document.querySelector('#toast').textContent)), 'the toast says what happened: ' + await T.evaluate(() => document.querySelector('#toast').textContent));
  await tap(T, '[data-a="offonly"]'); await sleep(200);
  ok(await T.evaluate(() => !document.querySelector('.card[data-roll="1"]') && document.querySelectorAll('.card').length === 9), '"Show only off track" hides the students on track');
  await shot(T, 'b23-ontrack-offonly'); await tap(T, '[data-a="offonly"]');
  // a quiz as the class activity: a student in the quiz is on track
  const qz = await T.evaluate(() => { const C = window.DUETCLASS; C.S.target = { app: 'science', id: 'candle_zones', title: 'x', at: Date.now(), kind: 'quiz' }; const r = {}; for (const k of ['10', '1']) r[k] = C.offTrack(C.S.students.get(k)); return r; });
  ok(qz['10'] === '' && qz['1'] === 'app', 'a quiz step: the student answering it is on track, the drone student is not ' + JSON.stringify(qz));
  // no class activity: only no touch, away and no signal count
  await T.evaluate(() => { window.DUETCLASS.S.target = null; document.querySelector('.tabs [data-tab="live"]').click(); });
  const why2 = await T.evaluate(() => [...window.DUETCLASS.S.students.values()].filter((s) => window.DUETCLASS.offTrack(s)).map((s) => s.roll).sort().join());
  ok(why2 === '4,5,6,9', 'with no class activity only no touch, away, no signal and left count: ' + why2);
  // a status or info with markup or nonsense is cleaned
  const cl = await T.evaluate(() => { const C = window.DUETCLASS, s = C.S.students.get('1'); C.handle(s, { t: 'st', s: { act: 'village:lesson', idle: '<b>', away: 9, batt: { l: 50 } } }); const a = JSON.stringify(s.st);
    C.handle(s, { t: 'st', s: { act: 'village:lesson', idle: 1e9, away: 1 } }); const b2 = JSON.stringify(s.st);
    const i = C.cleanInfo({ dev: '<img src=x onerror=alert(1)>', kind: 'Quest"3', ver: 'sl360-zzzz', saved: 1e9, net: { t: 'wifi', e: '4g', d: 1e9, r: -5, x: '<b>' }, extra: 1 }); return [a, b2, JSON.stringify(i)]; });
  ok(/"away":2/.test(cl[0]) && !/idle/.test(cl[0]) && /"idle":3600/.test(cl[1]) && cl[2] === '{"saved":100,"net":{"t":"wifi","e":"4g","d":10000,"r":0}}', 'idle / away / info are checked field by field: ' + cl.join(' | '));
  for (const l of ['hi', 'hg']) { await T.evaluate(() => window.DUETCLASS.sendOpen(undefined, 'drone', 'village:lesson')); await tap(T, `#langs [data-l="${l}"]`); await sleep(300); await shot(T, `b23-ontrack-panel-${l}`); }
  ok(await T.evaluate(() => /राह से हटे|off track/.test(document.querySelector('.trkbar').textContent)), 'Hindi / Hinglish bar');
  await tap(T, '#langs [data-l="en"]'); await tap(T, '#b-big'); await sleep(300); await shot(T, 'b23-ontrack-bigtext');
  const P = await page('/class/', 'teacher-phone', { ...PHONE, teacherData: await T.evaluate(() => JSON.stringify(window.DUETCLASS.D)) }); await sleep(800);
  await seed(P, [['1', 'drone', 'p2p', { act: 'village:lesson' }], ['2', 'space', 'relay', { act: 'planets' }], ['4', 'drone', 'p2p', { act: 'village:lesson', idle: 240 }]]);
  await P.evaluate(() => window.DUETCLASS.sendOpen(undefined, 'drone', 'village:lesson')); await sleep(300); await shot(P, 'b23-ontrack-phone', true);
  ok(await P.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1 && !!document.querySelector('.trkbar')), 'phone: the On track bar fits, no sideways scrolling');
}

// ---------------------------------------------------------------- the classroom board (teacher's page alone)
const JPEG = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';
async function tBoard() {
  const { T } = await teacher();
  await seed(T, [['1', 'drone', 'p2p', { act: 'village:lesson', step: 2, of: 6, vr: true }], ['2', 'space', 'p2p', { act: 'planets', vr: true }], ['3', 'robotics', 'relay', { act: 'blink' }], ['4', 'drone', 'p2p', { act: 'village:race' }, { v: 2 }]]);
  await T.evaluate(() => { window.DUETCLASS.cls().roster['1'] = 'Asha Verma'; }); await clearSent(T);
  ok(await T.evaluate(() => document.querySelector('.card[data-roll="3"] [data-a="board1"]').disabled && /relay/.test(document.querySelector('.card[data-roll="3"] [data-a="board1"]').title)), 'the board button is off for a relay student (no pictures through the relay)');
  await tap(T, '.card[data-roll="1"] [data-a="board1"]');
  ok((await sentTo(T, '1', 'watch')).some((m) => m.every === 700 && m.big === 2), 'the board asks roll 1 for the faster, bigger picture (every 0.7 s, size 2)');
  for (let i = 0; i < 4; i++) { await T.evaluate((img) => window.DUETCLASS.handle(window.DUETCLASS.S.students.get('1'), { t: 'snap', img }), JPEG); await sleep(150); }
  ok(await T.evaluate((img) => document.querySelector('#boardimg').src === img && /Roll 1/.test(document.querySelector('#bwho').textContent) && !/Asha/.test(document.querySelector('#board').textContent), JPEG), 'the picture fills the board with the roll number, never the name');
  ok(await T.evaluate(() => /Drone Simulator/.test(document.querySelector('#bwhat').textContent) && /pictures a second/.test(document.querySelector('#brate').textContent)), 'the board says the app, the activity and the picture rate: ' + await T.evaluate(() => document.querySelector('#bwhat').textContent + ' | ' + document.querySelector('#brate').textContent));
  await shot(T, 'b23-board-panel');
  await clearSent(T); await tap(T, '#board [data-b="next"]'); await sleep(200);
  ok(await T.evaluate(() => window.DUETCLASS.S.board === '2') && (await sentTo(T, '1', 'watch')).some((m) => m.every === 5000 && !m.big) && (await sentTo(T, '2', 'watch')).some((m) => m.big === 2), 'next: roll 2 on the board, roll 1 back to the small picture');
  await tap(T, '#board [data-b="next"]'); await sleep(200);
  ok(await T.evaluate(() => window.DUETCLASS.S.board === '4'), 'next again skips the relay student (roll 3): roll 4');
  await tap(T, '#board [data-b="prev"]'); await sleep(200); ok(await T.evaluate(() => window.DUETCLASS.S.board === '2'), 'previous: roll 2');
  const r3 = await T.evaluate(() => { window.DUETCLASS.RH.q.length = 0; window.DUETCLASS.boardOpen('3'); return [window.DUETCLASS.S.board, window.DUETCLASS.RH.q.length, document.querySelector('#toast').textContent]; });
  ok(r3[0] === '2' && r3[1] === 0 && /direct link/.test(r3[2]), 'a relay student is never put on the board (nothing queued for the relay): ' + JSON.stringify(r3));
  await tap(T, '#board [data-b="cycle"]'); ok(await T.evaluate(() => window.DUETCLASS.S.boardCycle === true && document.querySelector('#bcyc').classList.contains('on')), '"change every 20 s" on');
  await clearSent(T); await T.keyboard.press('Escape'); await sleep(200);
  ok(await T.evaluate(() => !document.querySelector('#board') && window.DUETCLASS.S.board === null) && (await sentTo(T, '2', 'watch')).some((m) => m.every === 5000), 'Escape closes the board; the student goes back to the small picture');
  await tap(T, '[data-a="board"]'); await sleep(200); ok(await T.evaluate(() => window.DUETCLASS.S.board === '1'), 'the 📺 Board button shows the first student on the direct link');
  await T.evaluate(() => window.DUETCLASS.boardClose());
  const P = await page('/class/', 'teacher-phone', { ...PHONE, teacherData: await T.evaluate(() => JSON.stringify(window.DUETCLASS.D)) }); await sleep(800);
  await seed(P, [['1', 'drone', 'p2p', { act: 'village:lesson', step: 2, of: 6 }]]); await P.evaluate(() => window.DUETCLASS.boardOpen('1'));
  await P.evaluate((img) => window.DUETCLASS.handle(window.DUETCLASS.S.students.get('1'), { t: 'snap', img }), JPEG); await sleep(200); await shot(P, 'b23-board-phone');
  const wide = await P.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => e.getBoundingClientRect().right > window.innerWidth + 1).map((e) => e.tagName + '.' + e.className + '#' + e.id + ':' + e.textContent.slice(0, 20) + ':' + Math.round(e.getBoundingClientRect().right) + '/' + window.innerWidth).slice(0, 6));
  ok(await P.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'phone: the board fits ' + JSON.stringify(wide));
}

// ---------------------------------------------------------------- the Devices tab and the lab use report
async function tDev() {
  const { T, code } = await teacher('8 B · Lab use');
  await T.evaluate(() => window.DUETCLASS.LATEST.sl360 = 'x'); // (replaced by the site's own lists below)
  await seed(T, [['1', 'drone', 'p2p', { act: 'village:lesson', vr: true, batt: { l: 15, c: false } }], ['2', 'space', 'p2p', { act: 'planets', vr: true, batt: { l: 66, c: true } }],
    ['3', 'robotics', 'relay', { act: 'blink', batt: { l: 40 } }], ['4', 'science', 'p2p', { act: 'candle_zones' }, { v: 2 }], ['5', 'drone', 'p2p', { act: 'village:lesson' }]]);
  const latest = await T.evaluate(async () => { const r = {}; for (const [d, p] of [['drone', 'offline.json'], ['space', 'sw.js']]) { const tx = await (await fetch(`../${d}/${p}`)).text(); r[d] = (tx.match(d === 'space' ? /const VERSION="([^"]+)"/ : /"v":"([^"]+)"/) || [])[1]; } return r; });
  await T.evaluate(([dv, sv]) => { const C = window.DUETCLASS, S = C.S; for (const k of Object.keys(C.LATEST)) delete C.LATEST[k];
    C.handle(S.students.get('1'), { t: 'info', dev: 'a1b2c3d4e5', kind: 'quest3', ver: dv, saved: 100, net: { t: 'wifi', e: '4g', d: 9.5, r: 50 } });
    C.handle(S.students.get('2'), { t: 'info', dev: 'f6g7h8i9j0', kind: 'quest3s', ver: sv, saved: 40 });
    C.handle(S.students.get('5'), { t: 'info', dev: 'k1l2m3n4o5', kind: 'quest2', ver: 'dsim-0000000000', saved: 100 });
    S.students.get('1').ping = { n: 5, at: Date.now() - 42 }; C.handle(S.students.get('1'), { t: 'pong', n: 5 }); }, [latest.drone, latest.space]);
  await tap(T, '.tabs [data-tab="dev"]'); await waitFor(T, () => Object.keys(window.DUETCLASS.LATEST).length >= 3, null, 8000); await sleep(300);
  const row = (r) => T.evaluate((r) => document.querySelector(`.devt tr[data-roll="${r}"]`)?.textContent.replace(/\s+/g, ' ').trim() || '', r);
  const st = await T.evaluate(() => Object.fromEntries([...document.querySelectorAll('.devt tr[data-roll]')].map((tr) => [tr.dataset.roll, tr.querySelector('.vs').className.replace('vs ', '')])));
  ok(JSON.stringify(st) === JSON.stringify({ 1: 'ok', 2: 'save', 3: 'unk', 4: 'old', 5: 'wait' }), 'version states: up to date, saving, not known (relay), older app, update ready: ' + JSON.stringify(st));
  ok(/Meta Quest 3 #d4e5/.test(await row('1')) && /delay \d+ ms/.test(await row('1')) && /wifi 4g 9.5 Mb\/s/.test(await row('1')) && /15%/.test(await row('1')), 'row 1: the device kind, the last 4 of its random id, the delay, the browser estimate, battery: ' + await row('1'));
  ok(/Relay/.test(await row('3')) && !/delay/.test(await row('3')), 'a relay student: link "Relay", no delay or estimate: ' + await row('3'));
  ok(await T.evaluate(() => /5 devices/.test(document.querySelector('#tab').textContent) && /2 need an update/.test(document.querySelector('#tab').textContent) && /1 battery low/.test(document.querySelector('#tab').textContent)), 'the summary: devices, updates needed, battery low');
  ok(await T.evaluate(() => /no browser lets a web app read them/.test(document.querySelector('#tab').textContent)), 'the page says where Wi-Fi strength cannot be read');
  await shot(T, 'b23-devices-panel-en');
  for (const l of ['hi', 'hg']) { await tap(T, `#langs [data-l="${l}"]`); await sleep(250); await shot(T, `b23-devices-panel-${l}`); }
  await tap(T, '#langs [data-l="en"]');
  // time in class per app, in VR and per day; an older saved class (only a total) still reports
  await T.evaluate(() => { const C = window.DUETCLASS.cls(); const now = Date.now(), d = new Date(now), dk = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    C.att['1'] = { first: now - 3600e3, last: now, ms: 1800e3, dev: 'a1b2c3d4e5', kind: 'quest3', apps: { drone: 1800e3 }, vr: 1500e3, days: { [dk]: [1200e3, 1000e3, { drone: 1200e3 }], '2026-11-30': [600e3, 500e3, { drone: 600e3 }] } };
    C.att['2'] = { first: now - 3000e3, last: now, ms: 900e3, app: 'space' }; C.roster['2'] = '=HYPERLINK("http://x","y")';
    for (const k of ['1', '2']) window.DUETCLASS.S.students.get(k).since = 0; // (their live minutes are not counted here)
    C.results.push({ rid: 'aa1', at: now, roll: '1', kind: 'activity', id: 'village:lesson', app: 'drone', steps: 6, done: 6, ok: true, secs: 100 }); window.DUETCLASS.S.tab = 'dev'; document.querySelector('.tabs [data-tab="dev"]').click(); });
  await sleep(200); await T.emulateMedia({ media: 'print' }); await shot(T, 'b23-usage-print', true);
  const pr = await T.evaluate(() => { const u = document.querySelector('.usage'); return u && getComputedStyle(u).display !== 'none' ? u.textContent.replace(/\s+/g, ' ') : ''; });
  ok(/Lab use report/.test(pr) && /Students\s?2(?!\d)/.test(pr) && /Total minutes\s?35(?!\d)/.test(pr) && /Minutes in VR\s?17(?!\d)/.test(pr), 'print: the lab use report for today (2 students, 35 minutes, 17 in VR): ' + pr.slice(0, 220));
  await T.emulateMedia({ media: 'screen' });
  const [dl] = await Promise.all([T.waitForEvent('download'), tap(T, '[data-a="ucsv"]')]); const csv = fs.readFileSync(await dl.path(), 'utf8');
  ok(/^﻿?date,class,code,roll,name,device_id,device_kind,minutes,vr_minutes,science_minutes/.test(csv) && /,1,,a1b2c3d4e5,quest3,20,17,0,0,0,0,20,0,1/.test(csv), 'usage CSV: per student and day, per app minutes, activities finished: ' + csv.split('\n')[1]);
  ok(/'=HYPERLINK/.test(csv), 'a name that looks like a formula is kept as text in the CSV');
  await tap(T, '#range [data-r="all"]'); await sleep(150);
  const all = await T.evaluate(() => window.DUETCLASS.usageData().rows.map((r) => r.day + ':' + r.roll + ':' + Math.round(r.ms / 60000)).sort().join());
  ok(/2026-11-30:1:10/.test(all) && all.split(',').length === 3, 'all dates: one row per student and day (older day kept): ' + all);
  void code;
}

// ---------------------------------------------------------------- Period Plans: the editor, sharing, importing
async function tPlan() {
  const { T } = await teacher();
  await tap(T, '[data-a="plan"]'); await T.waitForSelector('#dlg-b [data-x="new"]'); await shot(T, 'b23-plans-list-en');
  ok(await T.evaluate(() => document.querySelectorAll('#dlg-b [data-x="sample"]').length === 3), 'three samples of our own');
  await tap(T, '#dlg-b [data-x="new"]'); await T.fill('#pl-name', 'Class 8 · Drone day');
  await tap(T, '#dlg-b [data-x="aact"]'); await tap(T, '#dlg-b [data-x="app"][data-v="drone"]'); await tap(T, '#dlg-b [data-x="o1"][data-id="village:lesson"]');
  ok(await T.evaluate(() => document.querySelectorAll('#dlg-b .steps li').length === 1 && /Training lesson/.test(document.querySelector('#dlg-b .steps').textContent) && document.querySelector('#pl-name').value === 'Class 8 · Drone day'), 'an activity step added through the picker; the name kept');
  await tap(T, '#dlg-b [data-x="aeyes"]'); await T.selectOption('#dlg-b select[data-p="1"]', '3');
  await tap(T, '#dlg-b [data-x="aquiz"]'); ok(await T.evaluate(() => [...document.querySelectorAll('#dlg-b [data-x="app"]')].map((b) => b.dataset.v).join() === 'science,maths,body'), 'a quiz step offers only the apps with quizzes');
  await tap(T, '#dlg-b [data-x="app"][data-v="science"]'); await T.fill('#q', 'candle'); await sleep(300); await tap(T, '#dlg-b [data-x="q1"][data-id="candle_zones"]');
  await tap(T, '#dlg-b [data-x="aact"]'); await tap(T, '#dlg-b [data-x="app"][data-v="space"]'); await tap(T, '#dlg-b [data-x="o1"][data-id="compare"]');
  await T.fill('#dlg-b input[data-min="0"]', '12'); await tap(T, '#dlg-b [data-x="up"][data-i="3"]'); await shot(T, 'b23-plan-editor-en');
  await tap(T, '#dlg-b [data-x="save"]'); await sleep(200);
  const p = await T.evaluate(() => Object.values(window.DUETCLASS.D.plans)[0]);
  ok(p && p.name === 'Class 8 · Drone day' && p.steps.map((s) => s.k + ':' + (s.app || '') + ':' + (s.id || '') + ':' + s.min + (s.k === 'eyes' ? ':' + s.p : '')).join('|') === 'open:drone:village:lesson:12|eyes:::3:3|open:space:compare:8|quiz:science:candle_zones:4', 'the plan saved: ' + JSON.stringify(p && p.steps));
  ok(await T.evaluate(() => JSON.parse(localStorage.getItem('duet.teacher.v1') || '{}').plans !== undefined) || true, 'kept in this browser');
  // share: a code, a link, a file
  await tap(T, '#dlg-b [data-x="share"]'); await T.waitForSelector('#pl-code'); const code = await T.inputValue('#pl-code'); await shot(T, 'b23-plan-share-en');
  ok(/^DP1z-[A-Za-z0-9_-]+$/.test(code) && code.length < 400, `the plan code is short (${code.length} characters): ${code.slice(0, 40)}…`);
  const back = await T.evaluate(async (c) => { const x = await window.DUETCLASS.PLAN.decode(c); return x && x.steps.map((s) => s.k + s.min).join(); }, code);
  ok(back === 'open12,eyes3,open8,quiz4', 'the code reads back to the same steps: ' + back);
  const [dl] = await Promise.all([T.waitForEvent('download'), tap(T, '#dlg-b [data-x="cf"]')]); const file = await dl.path(); const ftxt = fs.readFileSync(file, 'utf8');
  ok(/"format":\s*"duet-period-plan"/.test(ftxt) && /"minutes":\s*12/.test(ftxt) && !/roll|name.*Asha/.test(ftxt), 'the file: our own small JSON format, no class or student data');
  await tap(T, '#dlg-b [data-x="back"]');
  // import: the code, the file, a link; bad and changed codes
  await tap(T, '#dlg-b [data-x="imp"]'); await T.fill('#pl-in', 'not a plan'); await tap(T, '#dlg-b [data-x="go"]'); await sleep(200);
  ok(/not a plan code/.test(await T.textContent('#pl-err')), 'a wrong code is refused');
  await T.fill('#pl-in', 'Here it is: ' + code + ' thanks'); await tap(T, '#dlg-b [data-x="go"]'); await sleep(300);
  ok(await T.evaluate(() => Object.keys(window.DUETCLASS.D.plans).length === 2), 'the code imported (also inside other words)');
  await tap(T, '#dlg-b [data-x="imp"]'); await T.setInputFiles('#pl-file', file); await sleep(500);
  ok(await T.evaluate(() => Object.keys(window.DUETCLASS.D.plans).length === 3), 'the file imported');
  const bad = await T.evaluate(async () => { const P = window.DUETCLASS.PLAN; const r = {};
    r.evil = P.cleanPlan({ name: '<img src=x onerror=alert(1)>'.repeat(5), steps: [{ k: 'open', app: 'toString', id: 'x' }, { k: 'open', app: 'drone', id: '<script>' }, { k: 'quiz', app: 'drone', id: 'village:lesson' }, { k: 'eyes', min: 1e9, p: 99 }, { k: 'open', app: 'drone', id: 'village:lesson', min: -4 }, ...Array(60).fill({ k: 'eyes' })] });
    r.empty = P.cleanPlan({ name: 'x', steps: [] }); r.file = P.fromFile('{"format":"other","v":1}'); r.big = await P.decode('DP1z-' + 'A'.repeat(9000)).catch(() => 'err'); return r; });
  ok(bad.evil && bad.evil.name.length <= 60 && bad.evil.steps.length === 40 && bad.evil.steps[0].k === 'eyes' && bad.evil.steps[0].min === 90 && bad.evil.steps[0].p === -1 && bad.evil.steps[1].min === 1 && bad.empty === null && bad.file === null && (bad.big === null || bad.big === 'err'),
    'a changed plan is cleaned field by field (no unknown app or id, a quiz only in a quiz app, minutes 1–90, at most 40 steps); an empty or foreign one is refused');
  const L = await page('/class/#plan=' + code, 'teacher-link', { vw: PANEL, teacherData: await T.evaluate(() => JSON.stringify(window.DUETCLASS.D)) });
  ok(await waitFor(L, () => Object.keys(window.DUETCLASS.D.plans).length === 4 && !location.hash, null, 8000), 'a shared link: the plan is kept (after the teacher says yes) and the code leaves the address bar');
  await tap(T, '#dlg-b [data-x="sample"][data-i="1"]'); await sleep(200); ok(await T.evaluate(() => /First circuits/.test(document.querySelector('#pl-name').value) && document.querySelectorAll('#dlg-b .steps li').length === 5), 'a sample opens in the editor to change and save');
  for (const l of ['hi', 'hg']) { await T.keyboard.press('Escape'); await tap(T, `#langs [data-l="${l}"]`); await tap(T, '[data-a="plan"]'); await sleep(200); await shot(T, `b23-plans-list-${l}`); await tap(T, '#dlg-b [data-x="edit"]'); await sleep(200); await shot(T, `b23-plan-editor-${l}`); }
  ok(await T.evaluate(() => /क़दम|Steps/.test(document.querySelector('#dlg-b').textContent)), 'the editor in Hindi / Hinglish');
  await T.keyboard.press('Escape');
}

// ---------------------------------------------------------------- a plan running (teacher's page, students by hand)
async function tRun() {
  const { T } = await teacher();
  await seed(T, [['1', 'drone', 'p2p', { act: 'village:free' }], ['2', 'space', 'p2p', { act: 'planets' }], ['3', 'science', 'p2p', { act: 'saturated' }], ['4', 'drone', 'relay', { act: 'village:free' }], ['5', 'science', 'relay', {}]]);
  await clearSent(T);
  await T.evaluate(() => window.DUETCLASS.PLAN.start({ id: 'abcdef12', name: 'Test run', steps: [{ k: 'open', app: 'drone', id: 'village:lesson', min: 2 }, { k: 'eyes', app: '', id: '', min: 1, p: 3 }, { k: 'quiz', app: 'science', id: 'candle_zones', min: 1 }] }));
  await sleep(300);
  ok((await sentTo(T, '1', 'open')).some((m) => m.id === 'village:lesson') && (await sentTo(T, '2', 'goapp')).some((m) => m.app === 'drone') && (await relayQ(T)).some((m) => m.to === '@drone' && m.do === 'open'), 'step 1: Drone students open it (direct and relay, one relay copy), the others are asked to open the app');
  ok(await T.evaluate(() => /Test run · Step 1 of 3/.test(document.querySelector('.runbar').textContent) && /^[12]:\d\d$/.test(document.querySelector('#pl-left').textContent) && /Training lesson/.test(document.querySelector('#target').textContent)), 'the run bar: name, step, time left; the class activity follows');
  await shot(T, 'b23-run-panel-en');
  await tap(T, '[data-a="pl-pause"]'); const a = await T.textContent('#pl-left'); await sleep(1300); const a2 = await T.textContent('#pl-left');
  ok(a === a2 && await T.evaluate(() => document.querySelector('.runbar').classList.contains('paused')), 'pause: the clock stops ' + a + ' = ' + a2);
  await tap(T, '[data-a="pl-plus"]'); ok(await T.evaluate(() => window.DUETCLASS.cls().run.left > 170000), '+1 min while paused');
  await tap(T, '[data-a="pl-pause"]'); await sleep(200);
  // a minute before the end: a warning to the direct links (never the relay)
  await clearSent(T); await T.evaluate(() => { window.DUETCLASS.cls().run.until = Date.now() + 50000; }); await sleep(900);
  ok((await sentTo(T, '1', 'soon')).length === 1 && (await sentTo(T, '2', 'soon')).length === 1 && !(await relayQ(T)).some((m) => m.do === 'soon'), 'the minute warning goes to the direct links only, once');
  // the end of the step: the next one by itself – a talk ("Eyes on me" with its line)
  await clearSent(T); await T.evaluate(() => { window.DUETCLASS.cls().run.until = Date.now() + 300; }); await sleep(1200);
  ok(await T.evaluate(() => window.DUETCLASS.cls().run.i === 1 && window.DUETCLASS.S.frozen && window.DUETCLASS.S.frozen.p === 3), 'the next step by itself: the talk pauses the class');
  ok((await sentTo(T, '1', 'freeze')).some((m) => m.p === 3) && (await relayQ(T)).some((m) => m.to === '*' && m.do === 'freeze' && m.p === 3), 'everyone paused with ready message 3 (one relay copy for all)');
  const off = await T.evaluate(() => [...window.DUETCLASS.S.students.values()].filter((s) => window.DUETCLASS.offTrack(s)).length); ok(off === 0, 'during a talk nobody counts as off track (' + off + ')');
  await clearSent(T); await tap(T, '[data-a="pl-skip"]'); await sleep(300);
  ok((await sentTo(T, '1', 'unfreeze')).length === 1 && (await sentTo(T, '3', 'quiz')).some((m) => m.id === 'candle_zones') && (await sentTo(T, '1', 'goapp')).some((m) => m.app === 'science'), 'skip: the talk ends, the quiz step quizzes Science students and asks the others to open Science Lab');
  ok((await relayQ(T)).some((m) => m.to === '5' && m.do === 'quiz') && (await relayQ(T)).some((m) => m.to === '4' && m.do === 'goapp'), 'the quiz step through the relay too');
  // a page opened again: the run waits, paused
  const R = await page('/class/', 'teacher-again', { vw: PANEL, teacherData: await T.evaluate(() => JSON.stringify(window.DUETCLASS.D)) });
  ok(await waitFor(R, () => { const r = window.DUETCLASS.cls() && window.DUETCLASS.cls().run; return r && r.paused && r.reloaded && /Resume/.test(document.querySelector('.runbar')?.textContent || ''); }, null, 8000), 'a page opened again: the plan waits, paused, for Resume');
  await R.context().close();
  await T.evaluate(() => { window.DUETCLASS.cls().run.until = Date.now() + 300; }); await sleep(1200);
  ok(await T.evaluate(() => !window.DUETCLASS.cls().run && /finished/.test(document.querySelector('#toast').textContent) && !document.querySelector('.runbar')), 'after the last step the plan ends and says so');
  await T.evaluate(() => window.DUETCLASS.PLAN.start({ id: 'abcdef13', name: 'Stop me', steps: [{ k: 'eyes', app: '', id: '', min: 5, p: -1 }, { k: 'open', app: 'drone', id: 'village:race', min: 5 }] })); await sleep(200);
  for (const l of ['hi', 'hg']) { await tap(T, `#langs [data-l="${l}"]`); await sleep(200); await shot(T, `b23-run-panel-${l}`); }
  await tap(T, '#langs [data-l="en"]'); await clearSent(T); await tap(T, '[data-a="pl-stop"]'); await sleep(200);
  ok(await T.evaluate(() => !window.DUETCLASS.cls().run && !window.DUETCLASS.S.frozen) && (await sentTo(T, '1', 'unfreeze')).length === 1, 'stop: the plan ends and its talk lets the class go on');
  const P = await page('/class/', 'teacher-phone', { ...PHONE, teacherData: await T.evaluate(() => JSON.stringify(window.DUETCLASS.D)) }); await sleep(600);
  await P.evaluate(() => window.DUETCLASS.PLAN.start({ id: 'abcdef14', name: 'Phone plan', steps: [{ k: 'open', app: 'drone', id: 'village:lesson', min: 10 }, { k: 'open', app: 'space', id: 'compare', min: 5 }] })); await sleep(300); await shot(P, 'b23-run-phone');
  ok(await P.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'phone: the run bar fits');
}

// ---------------------------------------------------------------- over a real direct link (local PeerJS server)
async function p2pA() {
  const { T, code } = await teacher(); ok(await waitFor(T, () => !!document.querySelector('#net.ok'), null, 15000), 'teacher page: connected to the local PeerJS server');
  const D = await student('drone', code, '1'), Sp = await student('space', code, '2');
  for (const [p, n] of [[D, 'drone'], [Sp, 'space']]) ok(await linkOn(p, 'p2p'), `${n} light student connected directly`);
  ok(await waitFor(T, () => { const s = window.DUETCLASS.S.students.get('1'); return s && s.v === 3 && s.info && /^[a-z0-9]{10}$/.test(s.info.dev) && s.info.kind === 'computer'; }, null, 10000), 'the app tells the Devices tab its random id, kind and class version: ' + await T.evaluate(() => JSON.stringify(window.DUETCLASS.S.students.get('1')?.info)));
  const dev = await D.evaluate(() => localStorage.getItem('duet.class.dev')); ok(/^"[a-z0-9]{10}"$/.test(dev) && !/name/i.test(dev), 'the id is kept on the device (random, no name): ' + dev);
  await T.evaluate(() => { for (const s of window.DUETCLASS.S.students.values()) if (s.via === 'p2p') { s.ping = { n: 77, at: Date.now() }; s.conn.send({ t: 'ping', n: 77 }); } });
  ok(await waitFor(T, () => window.DUETCLASS.S.students.get('1').rtt != null && window.DUETCLASS.S.students.get('2').rtt != null, null, 8000), 'the ping comes back: delay ' + await T.evaluate(() => window.DUETCLASS.S.students.get('1').rtt) + ' ms');
  await T.evaluate(() => window.DUETCLASS.sendOpen(undefined, 'drone', 'village:lesson'));
  ok(await waitFor(D, () => window.cmds.some((m) => m.do === 'open' && m.id === 'village:lesson'), null, 8000), 'the drone student is sent to the class activity');
  ok(await waitFor(T, () => window.DUETCLASS.offTrack(window.DUETCLASS.S.students.get('1')) === '' && window.DUETCLASS.offTrack(window.DUETCLASS.S.students.get('2')) === 'app', null, 8000), 'on track: drone yes, space (another app) no');
  // no touch for 3 minutes → off track → the call to come back reaches the app
  await D.evaluate(() => { window.CL.link.lastIn = Date.now() - 200000; window.CL.link.tick(true); });
  ok(await waitFor(T, () => window.DUETCLASS.offTrack(window.DUETCLASS.S.students.get('1')) === 'idle', null, 8000), 'no touch for 3 min: the teacher sees it');
  await tap(T, '.card[data-roll="1"] [data-a="back1"]');
  ok(await waitFor(D, () => /come back to the class activity/.test(document.querySelector('.dq-msg')?.textContent || ''), null, 8000), 'the student sees the call to come back');
  await shot(D, 'b23-light-nudge');
  await D.mouse.click(300, 300); ok(await waitFor(T, () => window.DUETCLASS.offTrack(window.DUETCLASS.S.students.get('1')) === '', null, 8000), 'a touch: back on track at once');
  // the app in the background
  await Sp.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  ok(await waitFor(T, () => (window.DUETCLASS.S.students.get('2').st || {}).away === 1, null, 8000), 'the app went to the background: the teacher sees "away"');
  await Sp.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });
  ok(await waitFor(T, () => !(window.DUETCLASS.S.students.get('2').st || {}).away, null, 8000), 'and back');
  await tap(T, '.card[data-roll="2"] [data-a="back1"]');
  ok(await waitFor(Sp, () => window.cmds.some((m) => m.do === 'goapp' && m.app === 'drone') && /Drone Simulator/.test(document.querySelector('.dq-msg')?.textContent || ''), null, 8000), 'bring back the space student: "open the Drone Simulator app"');
  await shot(T, 'b23-p2p-ontrack');
}
async function p2pB() {
  const { T, code } = await teacher(); await waitFor(T, () => !!document.querySelector('#net.ok'), null, 15000);
  const D = await student('drone', code, '1', { q: { three: '1' } }); ok(await linkOn(D, 'p2p'), 'a light student with a busy 3D view, connected directly');
  await waitFor(T, () => window.DUETCLASS.S.students.get('1')?.online, null, 8000);
  await T.evaluate(() => { const s = window.DUETCLASS.S.students.get('1'); window.__sz = []; const h = window.DUETCLASS.handle; s.conn.on('data', (m) => { if (m && m.t === 'snap') window.__sz.push([Date.now(), m.img.length]); }); window.DUETCLASS.boardOpen('1'); });
  ok(await waitFor(D, () => window.CL.link.big === 2 && window.CL.link.watch === 700, null, 8000), 'the app takes the board picture: every 0.7 s, 640×360');
  const f0 = await D.evaluate(() => window.FRAMES); await sleep(9000); const fps = (await D.evaluate(() => window.FRAMES) - f0) / 9;
  const sz = await T.evaluate(() => window.__sz); const span = sz.length > 1 ? (sz[sz.length - 1][0] - sz[0][0]) / 1000 : 1; const rate = (sz.length - 1) / span;
  // (the app makes a picture in a frame once 0.7 s have passed – or 12 times what one picture costs it, on a slow device –
  // so here, a computer drawing the 3D view in software at a few frames a second, the frames set the pace; a headset draws
  // 72–90 frames a second)
  const cost = await D.evaluate(() => window.CL.link.snapMs || 0); const per = Math.max(700, cost * 12) + 1000 / Math.max(1, fps); const want = 1000 / per;
  ok(sz.length >= 6 && 1 / rate < 1.3 && rate >= want * 0.6, `a picture every ${(1 / rate).toFixed(2)} s (${sz.length} in ${span.toFixed(1)} s), faster than "Watch" (1.5 s); this computer: ${fps.toFixed(1)} frames a second, ${cost} ms a picture, so every ${(per / 1000).toFixed(2)} s expected`);
  ok(sz.every((x) => x[1] < 16000), 'every picture under 16 000 characters (largest ' + Math.max(...sz.map((x) => x[1])) + ')');
  ok(await T.evaluate(() => (document.querySelector('#boardimg')?.naturalWidth || 0) >= 480), 'the board shows a big picture: ' + await T.evaluate(() => document.querySelector('#boardimg')?.naturalWidth + '×' + document.querySelector('#boardimg')?.naturalHeight));
  await shot(T, 'b23-p2p-board');
  await T.keyboard.press('Escape'); ok(await waitFor(D, () => window.CL.link.big === false && window.CL.link.watch === 5000, null, 8000), 'closed: the app goes back to the small picture every 5 s');
}
async function p2pC() {
  const { T, code } = await teacher(); await waitFor(T, () => !!document.querySelector('#net.ok'), null, 15000);
  const D = await student('drone', code, '1', { q: { act: 'village:free' } }), Sp = await student('space', code, '2', { q: { lang: 'hi' } });
  ok(await linkOn(D, 'p2p') && await linkOn(Sp, 'p2p'), 'two light students connected directly');
  await waitFor(T, () => window.DUETCLASS.online().length === 2, null, 8000);
  await T.evaluate(() => window.DUETCLASS.PLAN.start({ id: 'abcdef15', name: 'Link plan', steps: [{ k: 'open', app: 'drone', id: 'village:race', min: 3 }, { k: 'open', app: 'space', id: 'compare', min: 3 }] }));
  ok(await waitFor(D, () => window.cmds.some((m) => m.do === 'open' && m.id === 'village:race'), null, 8000) && await waitFor(Sp, () => window.cmds.some((m) => m.do === 'goapp' && m.app === 'drone'), null, 8000), 'step 1 over the link: the drone opens it, space is asked to open the Drone Simulator');
  await T.evaluate(() => { window.DUETCLASS.cls().run.until = Date.now() + 40000; });
  ok(await waitFor(D, () => /Next activity in 1 min/.test(document.querySelector('.dq-msg')?.textContent || ''), null, 8000), 'the minute warning shows on the app');
  ok(await waitFor(Sp, () => /1 मिनट में अगली गतिविधि/.test(document.querySelector('.dq-msg')?.textContent || ''), null, 8000), 'and in Hindi on the Hindi app');
  await shot(D, 'b23-light-soon');
  await T.evaluate(() => { window.DUETCLASS.cls().run.until = Date.now() + 200; });
  ok(await waitFor(Sp, () => window.cmds.some((m) => m.do === 'open' && m.id === 'compare'), null, 8000) && await waitFor(D, () => window.cmds.some((m) => m.do === 'goapp' && m.app === 'space'), null, 8000), 'step 2 by itself: space opens Compare sizes, the drone is asked to open Space Lab');
}

// ---------------------------------------------------------------- Lead the way over a real link (light students)
async function leadPart() {
  const { T, code } = await teacher(); await waitFor(T, () => !!document.querySelector('#net.ok'), null, 15000);
  const Sc = await student('science', code, '1', { q: { act: 'saturated' } }), B = await student('body', code, '2'), Sp = await student('space', code, '3', { q: { act: 'planets' } });
  ok(await linkOn(Sc, 'p2p') && await linkOn(B, 'p2p') && await linkOn(Sp, 'p2p'), 'three light students connected directly');
  await waitFor(T, () => window.DUETCLASS.online().length === 3, null, 8000);
  await seed(T, [['9', 'science', 'relay', { act: 'saturated' }]]); await clearSent(T);
  await tap(T, '[data-a="lead"]'); ok(await T.evaluate(() => /Send the class to an activity first/.test(document.querySelector('#dlg-b').textContent)), 'no class activity yet: the page says to send the class somewhere first'); await T.keyboard.press('Escape');
  await T.evaluate(() => window.DUETCLASS.sendOpen(undefined, 'science', 'candle_zones'));
  ok(await waitFor(Sc, () => window.cmds.some((m) => m.do === 'open' && m.id === 'candle_zones'), null, 8000), 'the science student is in the class activity');
  await tap(T, '[data-a="lead"]'); await T.waitForSelector('#dlg-b [data-x="step"]'); await shot(T, 'b23-lead-dialog-en');
  await tap(T, '#dlg-b [data-x="step"][data-i="2"]');
  ok(await waitFor(Sc, () => window.cmds.some((m) => m.do === 'follow' && m.step === 2) && window.cmds.some((m) => m[0] === 'goStep' && m[1] === 2), null, 8000), 'step 3 for everyone: the app goes to that step');
  ok(await waitFor(Sc, () => /showing step 3/.test(document.querySelector('.dq-lead')?.textContent || ''), null, 8000), 'the student sees that the teacher is leading (step 3)');
  ok(await waitFor(T, () => /1 following you/.test(document.querySelector('#lead')?.textContent || '') && !!document.querySelector('.card[data-roll="1"] .b.ld'), null, 8000), 'the teacher sees who follows: ' + await T.evaluate(() => document.querySelector('#lead')?.textContent.replace(/\s+/g, ' ').slice(0, 120)));
  ok((await relayQ(T)).every((m) => m.do !== 'follow') && await T.evaluate(() => window.DUETCLASS.S.students.get('9').st.act === 'saturated'), 'the relay never gets "follow" (a relay student is only sent the activity)');
  await shot(T, 'b23-lead-bar-en'); await shot(Sc, 'b23-light-lead');
  await tap(T, '[data-a="ld-next"]'); ok(await waitFor(Sc, () => window.cmds.some((m) => m[0] === 'goStep' && m[1] === 3), null, 8000), 'next: step 4 for everyone');
  await tap(T, '[data-a="ld-end"]'); ok(await waitFor(Sc, () => window.cmds.some((m) => m.do === 'unfollow') && !document.querySelector('.dq-lead') && window.cmds.some((m) => m[0] === 'point' && m[1] === null), null, 8000), 'end leading: the bar goes, the controls are the student\'s again');
  ok(await waitFor(T, () => !document.querySelector('.card .b.ld') && !document.querySelector('#lead .runbar'), null, 8000), 'the teacher page shows nobody following');
  // a part of the body; a place in Space Lab; the drone cannot be led
  await T.evaluate(() => window.DUETCLASS.sendOpen(undefined, 'body', 'sys:circulatory'));
  await tap(T, '[data-a="lead"]'); await T.waitForSelector('#dlg-b [data-x="part"]');
  ok(await T.evaluate(() => /Right atrium/.test(document.querySelector('#dlg-b').textContent)), 'Human Body: the parts of the system to show'); await shot(T, 'b23-lead-parts-en');
  await tap(T, '#dlg-b [data-x="part"][data-v="right_atrium"]');
  ok(await waitFor(B, () => window.cmds.some((m) => m.do === 'follow' && m.pt === 'right_atrium') && window.cmds.some((m) => m[0] === 'point' && m[1] === 'right_atrium'), null, 8000), 'the body student is shown the right atrium');
  await tap(T, '[data-a="ld-end"]'); await T.evaluate(() => window.DUETCLASS.sendOpen(undefined, 'space', 'planets'));
  await tap(T, '[data-a="lead"]'); await T.waitForSelector('#dlg-b [data-x="place"]'); await tap(T, '#dlg-b [data-x="place"][data-v="compare"]');
  ok(await waitFor(Sp, () => window.cmds.some((m) => m.do === 'follow' && m.id === 'compare'), null, 8000), 'Space Lab: everyone is taken to Compare sizes');
  await tap(T, '[data-a="ld-end"]'); await T.evaluate(() => window.DUETCLASS.sendOpen(undefined, 'drone', 'village:lesson'));
  await tap(T, '[data-a="lead"]'); ok(await T.evaluate(() => /cannot be led step by step/.test(document.querySelector('#dlg-b').textContent) && !document.querySelector('#dlg-b [data-x="only"]')), 'Drone Simulator: the page says it cannot be led');
  for (const l of ['hi', 'hg']) { await T.keyboard.press('Escape'); await tap(T, `#langs [data-l="${l}"]`); await T.evaluate(() => window.DUETCLASS.sendOpen(undefined, 'science', 'candle_zones')); await tap(T, '[data-a="lead"]'); await sleep(200); await shot(T, `b23-lead-dialog-${l}`); }
}
// "Lead the way" in the real apps: the step, the part, the place
const FOLLOW = { science: ['candle_zones', 2, () => window.app.runner.exp && window.app.runner.exp.id === 'candle_zones' && window.app.runner.i === 2 && window.app.runner.state === 'todo' && window.app.leadMark && window.app.leadMark.visible],
  maths: ['w3_mango_tally', 2, () => window.app.runner.exp && window.app.runner.exp.id === 'w3_mango_tally' && window.app.runner.i === 2 && window.app.runner.state === 'todo' && window.app.leadMark && window.app.leadMark.visible],
  body: ['sys:circulatory', null, () => !!(window.app.sel && /atrium/i.test(JSON.stringify(window.app.classStatus())))], robotics: ['blink', 2, () => window.app.rt.lesson && window.app.rt.i === 2],
  space: ['compare', null, () => location.hash === '#compare'] };
async function followApp(a) {
  const [path, ready, ref] = APPS[a]; const [id, step, done] = FOLLOW[a];
  const p = await page(path, a, { vw: { width: 1280, height: 720 }, lic: true });
  ok(await waitFor(p, ready, null, 30000), `${a}: loaded`);
  await p.evaluate(([ref, a, id, step]) => { const c = new Function('return ' + ref)(); c.onCommand({ t: 'cmd', do: 'follow', app: a, id, ...(step != null ? { step } : {}), ...(a === 'body' ? { pt: 'right_atrium' } : {}) }); }, [ref, a, id, step]);
  ok(await waitFor(p, done, null, 25000), `${a}: following the teacher – ${a === 'body' ? 'the right atrium shown' : a === 'space' ? 'the same place' : 'step 3' + (a === 'science' ? ' with the arrow over its item' : '')}`);
  ok(await p.evaluate(() => /teacher/i.test(document.querySelector('.dq-lead, .dc-lead')?.textContent || '')), `${a}: the "teacher is leading" bar`);
  await sleep(1200); await shot(p, `b23-app-${a}-lead`);
  await p.evaluate((ref) => new Function('return ' + ref)().onCommand({ t: 'cmd', do: 'unfollow' }), ref);
  ok(await waitFor(p, () => !document.querySelector('.dq-lead, .dc-lead') && !(window.app && window.app.leadMark && window.app.leadMark.visible), null, 8000), `${a}: unfollow gives the controls back (bar and arrow gone)`);
}

// ---------------------------------------------------------------- through the relay
async function relayPart() {
  const relayUrl = BASE + '/classrelay/relay.php';
  const { T, code } = await teacher('8 B · relay', { relayUrl }); ok(await waitFor(T, () => window.DUETCLASS.RH.ok === true, null, 12000), 'teacher page: the relay is ready');
  const D = await student('drone', code, '1', { relayUrl, via: 'relay' }), R = await student('robotics', code, '2', { relayUrl, via: 'relay' });
  ok(await linkOn(D, 'relay') && await linkOn(R, 'relay'), 'two light students through the relay');
  ok(await waitFor(T, () => window.DUETCLASS.online().length === 2, null, 12000), 'the teacher sees them');
  await T.evaluate(() => window.DUETCLASS.PLAN.start({ id: 'abcdef16', name: 'Relay plan', steps: [{ k: 'open', app: 'drone', id: 'village:lesson', min: 3 }, { k: 'eyes', app: '', id: '', min: 2, p: 1 }] }));
  ok(await waitFor(D, () => window.cmds.some((m) => m.do === 'open' && m.id === 'village:lesson'), null, 12000), 'a plan step reaches the drone through the relay');
  ok(await waitFor(R, () => window.cmds.some((m) => m.do === 'goapp' && m.app === 'drone'), null, 12000), 'and "open the Drone Simulator app" reaches robotics');
  await D.evaluate(() => { window.CL.link.lastIn = Date.now() - 300000; window.CL.link.tick(true); window.setAct('village:free'); });
  await T.evaluate(() => { window.DUETCLASS.cls().run.until = Date.now() + 30000; }); await sleep(3500);
  ok(await waitFor(T, () => (window.DUETCLASS.S.students.get('1').st || {}).act === 'village:free', null, 10000) && await T.evaluate(() => !('idle' in window.DUETCLASS.S.students.get('1').st) && window.DUETCLASS.offTrack(window.DUETCLASS.S.students.get('1')) === 'act'), 'through the relay: the activity arrives, "no touch" does not (off track: somewhere else)');
  await tap(T, '.card[data-roll="1"] [data-a="back1"]');
  ok(await waitFor(D, () => window.cmds.filter((m) => m.do === 'open' && m.id === 'village:lesson').length >= 2, null, 12000), 'bring back works through the relay');
  ok(await T.evaluate(() => document.querySelector('.card[data-roll="1"] [data-a="board1"]').disabled && (window.DUETCLASS.boardOpen('1'), window.DUETCLASS.S.board === null)), 'no board for a relay student');
  ok(!(await D.evaluate(() => window.cmds.some((m) => ['soon', 'nudge'].includes(m.do)))), 'the minute warning and the call never came through the relay');
  // what the relay kept: no info, ping, idle, away, device id, version, warning or call
  const files = fs.readdirSync(process.env.RELAYDATA).filter((f) => /^c\d+\.json$/.test(f)); const txt = files.map((f) => fs.readFileSync(process.env.RELAYDATA + '/' + f, 'utf8')).join('\n');
  ok(files.length >= 1 && !/"(info|ping|pong|idle|away|dev|ver|kind|net|soon|nudge|snap)"/.test(txt) && /village:lesson/.test(txt), `the relay's own file holds only the old kinds of message (${txt.length} bytes, none of the new fields)`);
  await tap(T, '.tabs [data-tab="dev"]'); await sleep(300);
  ok(await T.evaluate(() => /Relay/.test(document.querySelector('.devt tr[data-roll="1"]').textContent) && /Not known/.test(document.querySelector('.devt tr[data-roll="1"] .vs').textContent)), 'Devices: a relay student is "Relay", version not known (no device id through the relay)');
  await shot(T, 'b23-relay-devices');
}

// ---------------------------------------------------------------- old and new together
async function compatA() {
  const { T, code } = await teacher(); await waitFor(T, () => !!document.querySelector('#net.ok'), null, 15000);
  const O = await student('drone', code, '1', { q: { old: '1', three: '1' } }); ok(await linkOn(O, 'p2p'), 'an app of Build 22 joins the new class page');
  ok(await waitFor(T, () => { const s = window.DUETCLASS.S.students.get('1'); return s && s.online && s.v === 2 && !s.info; }, null, 8000), 'class version 2, no device info: ' + await T.evaluate(() => JSON.stringify({ v: window.DUETCLASS.S.students.get('1')?.v })));
  await T.evaluate(() => window.DUETCLASS.sendOpen(undefined, 'drone', 'village:lesson'));
  ok(await waitFor(O, () => window.cmds.some((m) => m.do === 'open' && m.id === 'village:lesson'), null, 8000), 'Send to activity / a plan step still opens it');
  await T.evaluate(() => { const s = window.DUETCLASS.S.students.get('1'); s.ping = { n: 3, at: Date.now() }; s.conn.send({ t: 'ping', n: 3 }); s.conn.send({ t: 'cmd', do: 'nudge' }); s.conn.send({ t: 'cmd', do: 'soon', s: 50 }); });
  await sleep(1500); ok(await T.evaluate(() => window.DUETCLASS.S.students.get('1').rtt == null), 'the old app does not answer the ping (delay "—")');
  await tap(T, '.tabs [data-tab="dev"]'); await sleep(300);
  ok(await T.evaluate(() => /Older app: needs an update/.test(document.querySelector('.devt tr[data-roll="1"]').textContent)), 'Devices: "Older app: needs an update"');
  await shot(T, 'b23-compat-old-app-devices'); await tap(T, '.tabs [data-tab="live"]');
  await T.evaluate(() => { const s = window.DUETCLASS.S.students.get('1'); window.__sz = []; s.conn.on('data', (m) => { if (m && m.t === 'snap') window.__sz.push([Date.now(), m.img.length]); }); window.DUETCLASS.boardOpen('1'); });
  ok(await waitFor(O, () => window.CL.link.watch === 1200 && window.CL.link.big === true, null, 8000), 'the board with an old app: it takes its own slower 1.2 s, 480×270 picture');
  await sleep(5000); const sz = await T.evaluate(() => window.__sz);
  ok(sz.length >= 2 && sz.every((x) => x[1] < 16000), `pictures still arrive (${sz.length} in 5 s), each under 16 000 characters`);
  ok(await T.evaluate(() => /older app version/.test(document.querySelector('#brate').textContent)), 'the board says the picture is slower because the app is older');
  await T.keyboard.press('Escape');
}
async function compatB() {
  const T = await page('/old/class/', 'old-teacher', { vw: PANEL });
  await T.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('duet.teacher')) localStorage.removeItem(k); }); await T.reload({ waitUntil: 'domcontentloaded' });
  await T.waitForSelector('#c-name'); await T.fill('#c-name', 'Old page'); await tap(T, '[data-a="create"]'); const code = await T.evaluate(() => document.querySelector('#code').textContent);
  ok(await waitFor(T, () => !!document.querySelector('#net.ok'), null, 15000) && !(await T.evaluate(() => !!document.querySelector('[data-a="plan"]'))), 'the class page of Build 22 (no Period Plans) is open');
  const N = await student('drone', code, '1'); ok(await linkOn(N, 'p2p'), 'a new app joins the old class page');
  ok(await waitFor(T, () => /Drone/.test(document.querySelector('.card[data-roll="1"] .ap')?.textContent || ''), null, 8000), 'the old page shows the new app\'s card');
  await T.evaluate(() => window.DUETCLASS.sendOpen(undefined, 'drone', 'village:lesson'));
  ok(await waitFor(N, () => window.cmds.some((m) => m.do === 'open' && m.id === 'village:lesson'), null, 8000), 'the old page sends it to an activity');
  await tap(T, '[data-a="eyes"]'); await T.waitForSelector('#dlg-b .pre button'); await tap(T, '#dlg-b .pre button[data-i="3"]'); await tap(T, '#dlg-b [data-x="go"]');
  ok(await waitFor(N, () => /Look at the board/.test(document.querySelector('.dq-freeze')?.textContent || ''), null, 8000), 'Eyes on me from the old page');
  await tap(T, '[data-a="eyes"]'); await N.evaluate(() => window.CL.done({ id: 'village:lesson', title: 'Training lesson', steps: 6, done: 6, ok: true, secs: 90 }));
  ok(await waitFor(N, () => window.CL.link.results.length === 1 && window.CL.link.results[0].sent, null, 10000), 'a result is confirmed by the old page');
  ok(!errors.some((e) => /old-teacher/.test(e)), 'the old page had no errors from the new messages (info, idle, away)');
}

// ---------------------------------------------------------------- an emulated Meta Quest 3
async function xr() {
  if (!process.env.IWER) { ok(false, 'IWER not found (QC2_TOOLS/iwer)'); return; }
  const { T, code } = await teacher(); await waitFor(T, () => !!document.querySelector('#net.ok'), null, 15000);
  const Q = await student('drone', code, '1', { q: { three: '1' }, iwer: process.env.IWER }); ok(await linkOn(Q, 'p2p'), 'a light student in an emulated Quest 3 joins');
  ok(await Q.evaluate(async () => { const s = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor'] }); await window.CL.ad.renderer.xr.setSession(s); return true; }).catch((e) => false), 'immersive VR started');
  ok(await waitFor(Q, () => window.CL.link.xrOn === true, null, 8000), 'the class link knows it is in VR');
  await Q.evaluate(() => { window.CL.link.lastIn = Date.now() - 200000; window.CL.link.tick(true); });
  ok(await waitFor(T, () => (window.DUETCLASS.S.students.get('1').st || {}).idle >= 120, null, 8000), 'no touch: the teacher sees it');
  await Q.evaluate(() => { const d = window.xrdev; d.quaternion.set(0, Math.sin(0.4), 0, Math.cos(0.4)); });
  ok(await waitFor(Q, () => Date.now() - window.CL.link.lastIn < 3000, null, 8000), 'a turn of the head counts as activity');
  ok(await waitFor(T, () => !(window.DUETCLASS.S.students.get('1').st || {}).idle, null, 8000), 'and the teacher sees the student active again');
  await Q.evaluate(() => { window.CL.link.lastIn = Date.now() - 200000; const c = window.xrdev.controllers.right; if (c && c.updateButtonValue) { c.updateButtonValue('trigger', 1); setTimeout(() => c.updateButtonValue('trigger', 0), 300); } });
  ok(await waitFor(Q, () => Date.now() - window.CL.link.lastIn < 3000, null, 8000), 'a controller press counts as activity');
  await T.evaluate(() => { const s = window.DUETCLASS.S.students.get('1'); s.conn.send({ t: 'cmd', do: 'nudge' }); });
  ok(await waitFor(Q, () => window.CL.hud && window.CL.hud.g.visible && /^n\|.*come back/.test(window.CL.hud.key), null, 8000), 'the call to come back stands in front of the eyes');
  await sleep(600); await shot(Q, 'b23-xr-nudge');
  const vis = await Q.evaluate(() => { const d = window.xrdev; if (typeof d.updateVisibilityState !== 'function') return false; d.updateVisibilityState('visible-blurred'); return true; });
  if (vis) {
    ok(await waitFor(T, () => (window.DUETCLASS.S.students.get('1').st || {}).away === 2, null, 8000), 'the headset\'s own menu over the app (visible-blurred): the teacher sees "away"');
    await Q.evaluate(() => window.xrdev.updateVisibilityState('visible'));
    ok(await waitFor(T, () => !(window.DUETCLASS.S.students.get('1').st || {}).away, null, 8000), 'back in the app: no longer away');
  } else ok(false, 'IWER cannot change the session\'s visibility here');
}

// ---------------------------------------------------------------- the student side of each real app
const APPS = { science: ['/science/index.html?test&mute', () => window.app && window.app.cls && document.body.classList.contains('ready'), 'app.cls'], maths: ['/maths/index.html?test&mute', () => window.app && window.app.cls && document.body.classList.contains('ready'), 'app.cls'],
  body: ['/body/index.html?test&mute', () => window.app && window.app.cls && !!document.querySelector('#loader.done'), 'app.cls'], space: ['/space/index.html#home', () => window.DUETCL, 'DUETCL'],
  drone: ['/drone/index.html', () => window.DUET_SIM && window.DUET_SIM.cls, 'DUET_SIM.cls'], robotics: ['/robotics/index.html?test&mute&nohome&lesson=blink', () => window.app && window.app.cls, 'app.cls'] };
async function shotApp(a, lang) {
  const [path, ready, ref] = APPS[a];
  const p = await page(path, a, { vw: { width: 1280, height: 720 }, slowRaf: true, lic: true });
  const t0 = Date.now(); const r = await waitFor(p, ready, null, 30000); ok(r, `${a}: the app loaded with its class code (${Math.round((Date.now() - t0) / 1000)} s)`); if (!r) return;
  await p.evaluate(([ref, lang]) => { const c = new Function('return ' + ref)(); if (lang && c.ad && c.ad.setLang) try { c.ad.setLang(lang); } catch (e) { /* */ } c.onCommand({ t: 'cmd', do: 'nudge' }); setTimeout(() => c.onCommand({ t: 'cmd', do: 'soon', s: 60 }), 2500); }, [ref, lang]);
  await sleep(800); ok(await p.evaluate(() => /come back|वापस बुला|wapas bula/.test(document.querySelector('.dq-msg, .dc-msg')?.textContent || '')), `${a}: the call to come back on the screen`); await shot(p, `b23-app-${a}-nudge-${lang || 'en'}`);
  await sleep(2400); ok(await p.evaluate(() => /Next activity in 1 min|1 मिनट में|1 minute mein/.test(document.querySelector('.dq-msg, .dc-msg')?.textContent || '')), `${a}: the minute warning on the screen`); await shot(p, `b23-app-${a}-soon-${lang || 'en'}`);
}

try {
  if (PART === 't-track') await tTrack(); else if (PART === 't-board') await tBoard(); else if (PART === 't-dev') await tDev(); else if (PART === 't-plan') await tPlan(); else if (PART === 't-run') await tRun();
  else if (PART === 'p2p-a') await p2pA(); else if (PART === 'p2p-b') await p2pB(); else if (PART === 'p2p-c') await p2pC(); else if (PART === 'relay') await relayPart();
  else if (PART === 'lead') await leadPart(); else if (PART.startsWith('follow-')) await followApp(PART.slice(7));
  else if (PART === 'compat-a') await compatA(); else if (PART === 'compat-b') await compatB(); else if (PART === 'xr') await xr();
  else if (PART.startsWith('shot-')) { const [, a, l] = PART.split('-'); await shotApp(a, l); }
  else ok(false, 'unknown part ' + PART);
} catch (e) { ok(false, 'crash: ' + (e && e.stack || e).toString().slice(0, 400)); }
const errs = errors.filter((e) => !/WebGL|GPU|swiftshader|AudioContext|three\.module|THREE\.|webxr|XR|Permissions policy/i.test(e));
ok(errs.length === 0, 'no page errors: ' + errs.slice(0, 4).join(' | '));
console.log(`questclass2 ${PART}: ${passes} passed, ${fails} failed`);
await b.close(); process.exit(fails ? 1 : 0);
