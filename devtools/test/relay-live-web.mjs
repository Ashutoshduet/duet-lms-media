// Live: the teacher's page and Science Lab on GitHub Pages with the PeerJS server blocked (a school network without
// WebRTC), so the class runs on duetpower.in's relay. Run on the owner's computer after uploading the relay:
//   NODE_PATH=$HOME/b5env/node_modules node devtools/test/relay-live-web.mjs
import { createRequire } from 'module'; import { webcrypto as crypto } from 'crypto';
const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const BASE = process.env.BASE || 'https://ashutoshduet.github.io/duet-lms-media'; let P = 0, F = 0; const T0 = Date.now(); const errors = [];
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + `[${Math.round((Date.now() - T0) / 1000)}s] ` + m); c ? P++ : F++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sha = async (s) => Buffer.from(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))).toString('hex');
const H = await sha('duet-lic|' + 'TESTQCLS0001'); let blockedPeer = 0, relayReq = 0;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
async function page(path, tag, vw) {
  const ctx = await b.newContext({ viewport: vw || { width: 1280, height: 800 } });
  await ctx.addInitScript((h) => { try { localStorage.setItem('duet.lic.v1', JSON.stringify({ h, u: '2027-12-31', a: ['*'], n: 'Test School', k: '0001', t: Date.now() })); } catch (e) { /* */ } }, H);
  await ctx.route(/^https?:\/\//, (r) => { const u = r.request().url();
    if (/peerjs\.com/.test(u)) { blockedPeer++; return r.abort(); }
    if (u.startsWith('https://duetpower.in/classrelay/')) { relayReq++; return r.continue(); }
    if (u.startsWith(BASE)) return r.continue(); return r.abort(); });
  await ctx.route('**/licences.json*', async (r) => { try { const res = await r.fetch(); const j = await res.json(); j.codes = j.codes || {}; j.codes[H] = { u: '2027-12-31', a: ['*'], n: 0 }; await r.fulfill({ response: res, body: JSON.stringify(j) }); } catch (e) { r.continue(); } });
  const p = await ctx.newPage(); p.setDefaultTimeout(60000);
  p.on('pageerror', (e) => errors.push(`[${tag}] ${e.message}`)); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR|favicon/.test(m.text())) errors.push(`[${tag}] ${m.text().slice(0, 200)}`); });
  await p.goto(BASE + path, { waitUntil: 'domcontentloaded', timeout: 90000 }); return p;
}
const waitFor = async (p, fn, arg, ms = 30000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await p.evaluate(fn, arg)) return true; } catch (e) { /* busy */ } await sleep(400); } return false; };
const tap = async (p, sel) => { for (let i = 0; i < 80; i++) { try { if (await p.$eval(sel, (el) => { if (el.disabled) return false; el.click(); return true; })) return true; } catch (e) { /* not yet */ } await sleep(250); } throw new Error('no ' + sel); };
try {
  const sp = await page('/science/index.html?test&mute&fast', 'science');
  const T = await page('/class/', 'teacher', { width: 1366, height: 900 });
  await T.waitForSelector('#c-name'); await T.fill('#c-name', 'Live relay check'); await tap(T, '[data-a="create"]');
  const code = await T.evaluate(() => document.querySelector('#code').textContent); ok(/^\d{4}$/.test(code), `teacher's class code ${code}`);
  ok(await waitFor(T, () => window.DUETCLASS.RH.ok === true, null, 30000), 'teacher page (GitHub Pages): the duetpower.in relay is ready');
  ok(await waitFor(sp, () => document.title === 'READY' && window.app && app.cls, null, 100000), 'science app loaded');
  await sp.evaluate(() => { try { app.renderer.setAnimationLoop(null); setInterval(() => { try { app.frame(); } catch (e) { /* */ } }, 700); } catch (e) { /* */ } });
  await sp.evaluate((c) => app.cls.link.join(c, '12'), code);
  ok(await waitFor(sp, () => app.cls.link.state === 'on' && app.cls.link.via === 'relay', null, 45000), 'PeerJS blocked: the science student joins through the relay (' + await sp.evaluate(() => app.cls.link.state + '/' + app.cls.link.via) + ')');
  ok(await waitFor(T, () => !!document.querySelector('.card[data-roll="12"]'), null, 25000), 'teacher sees student 12');
  await sp.evaluate(() => app.openExp('bw10_pond_chain'));
  ok(await waitFor(T, () => /pond/i.test(document.querySelector('.card[data-roll="12"] .act')?.textContent || ''), null, 30000), 'teacher sees the science activity through the relay');
  await T.evaluate(() => { DUETCLASS.S.frozen = { p: 3 }; DUETCLASS.broadcast({ t: 'cmd', do: 'freeze', p: 3 }); });
  ok(await waitFor(sp, () => !!app.cls.link.frozen, null, 25000), 'eyes on me reaches the student through the relay');
  await T.evaluate(() => { DUETCLASS.S.frozen = null; DUETCLASS.broadcast({ t: 'cmd', do: 'unfreeze' }); });
  ok(await waitFor(sp, () => !app.cls.link.frozen, null, 25000), 'and the class goes on');
  await tap(T, '[data-a="quiz"]'); await tap(T, '#dlg-b [data-x="cur"]');
  ok(await waitFor(sp, () => !!app.cls.quiz, null, 25000), 'a quiz started through the relay');
  await sp.evaluate(async () => { const z = app.cls.quiz; while (z.state !== 'done') { app.cls.pick(z.cur.right); await new Promise((r) => setTimeout(r, 100)); app.cls.qNext(); } });
  ok(await waitFor(T, () => DUETCLASS.cls().results.some((r) => r.kind === 'quiz' && r.roll === '12' && r.score > 0), null, 25000), 'the quiz score reaches the teacher through the relay');
  ok(await waitFor(sp, () => app.cls.link.results.every((r) => r.sent), null, 25000), 'and is confirmed (ack)');
  T.on('dialog', (d) => d.accept()); await tap(T, '[data-a="end"]');
  ok(await waitFor(sp, () => app.cls.link.state === 'off', null, 30000), 'End class: the student leaves');
  ok(blockedPeer > 0 && relayReq > 0, `the direct link was blocked (${blockedPeer} PeerJS requests stopped) and ${relayReq} relay requests were made`);
  let st = ''; for (let i = 0; i < 25 && !/^404/.test(st); i++) { if (i) await sleep(1000); st = await T.evaluate(async (c) => { const r = await fetch('https://duetpower.in/classrelay/relay.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ a: 's', code: c, roll: '12', sid: 'checkafterend1', app: 'science' }) }); return r.status + ' ' + await r.text(); }, code); }
  ok(/^404 .*nocode/.test(st), 'the relay class is deleted after End class (the page first lets every student get "end"): ' + st);
} catch (e) { ok(false, 'stopped: ' + String(e && e.message || e).slice(0, 300)); }
const errs = errors.filter((e) => !/peerjs|WebSocket|ERR_|licences|Could not connect|Lost connection|webgl|GPU stall|THREE.WebGLRenderer|deprecated/i.test(e));
console.log(errs.length ? 'page errors:\n' + errs.slice(0, 10).join('\n') : 'no page errors'); if (errs.length) ok(false, errs.length + ' page errors');
console.log(`[relay-live-web] ${P} passed, ${F} failed`); setTimeout(() => process.exit(F ? 1 : 0), 3000); await b.close().catch(() => {}); process.exit(F ? 1 : 0);
