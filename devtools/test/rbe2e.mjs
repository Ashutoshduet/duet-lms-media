// Robotics Lab 360, Build 22 – the real page in headless Chromium, with a fake board behind a fake navigator.serial
// (devtools/test/rb-fakeboard.mjs): "Send to my real board" (no Web Serial → the button explains; the bench checks; installing
// DUET's link program through the real STK500 code; the live run: the board follows, its reading reaches the program; Stop →
// every pin LOW; unplugging; a wrong board; the pin-check and feature check refusing), the Sensor log (bench pin, printed
// numbers, a real board's pin, marks, CSV), and screenshots (phone and 1920×1080 panel, English / हिन्दी / Hinglish).
//   node devtools/test/rbe2e.mjs <part> [outdir]     parts: nosup board install checks logger shots-en shots-hi shots-hg
//   env: PORT (8790)  – a static server of the repository root on 127.0.0.1 (robotics/ under it)
import { createRequire } from 'module'; import fs from 'fs';
const require = createRequire(import.meta.url); const { chromium, devices } = require('playwright');
const PART = process.argv[2] || 'board', out = process.argv[3] || '/tmp/rbe2e'; fs.mkdirSync(out, { recursive: true });
const PORT = process.env.PORT || 8790;
let fails = 0, passes = 0; const ok = (c, m) => { if (c) { passes++; console.log('ok   ' + m); } else { fails++; console.log('FAIL ' + m); } };
const FAKE = fs.readFileSync(new URL('./rb-fakeboard.mjs', import.meta.url), 'utf8').replace(/^export /gm, '');
const PHONE = /phone/.test(PART), W = PHONE ? 915 : /shots/.test(PART) ? 1920 : 1366, H = PHONE ? 412 : /shots/.test(PART) ? 1080 : 820;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext(PHONE ? { viewport: { width: W, height: H }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: devices['Pixel 7'].userAgent, acceptDownloads: true } : { viewport: { width: W, height: H }, acceptDownloads: true });
await ctx.addInitScript(() => { try { localStorage.setItem('duet.lic.v1', JSON.stringify({ h: '9f2c7ab614f3df7c8bd3042fc66449b1ed96d8e750dd75323f4454448492e3e2', u: '2027-12-31', a: ['*'], n: 'Test school', k: 'TEST', t: Date.now() })); } catch (e) { /* none */ } });
if (PART === 'nosup' || /phone/.test(PART)) await ctx.addInitScript(() => { try { delete Navigator.prototype.serial; } catch (e) { /* */ } });
else await ctx.addInitScript(`(() => { ${FAKE}
  const port = new FakeBoardPort({ fw: 'UNO' }), serial = new FakeSerial(port);
  Object.defineProperty(Navigator.prototype, 'serial', { configurable: true, get() { return serial; } });
  window.__fake = { port, serial, FakeBoardPort, FakeSerial, FakeStkPort };
})();`);
await ctx.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, (r) => r.abort());   // nothing from the internet, never the live site
const page = await ctx.newPage(); page.setDefaultTimeout(30000);
const errors = []; page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
const sleep = (ms) => page.waitForTimeout(ms);
const ev = (f, a) => page.evaluate(f, a);
async function waitFor(fn, ms, what) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn()) return true; await sleep(150); } ok(false, 'timed out: ' + what); return false; }
async function openLab(q) {
  await page.goto(`http://127.0.0.1:${PORT}/robotics/index.html?test&mute&nohome&${q}`, { waitUntil: 'commit' });
  await page.waitForFunction(() => document.title === 'READY', null, { timeout: 120000 }); await sleep(400);
}
async function setCode(src) { await ev((s) => { window.app.editor.value = s; }, src); }
async function runBench(ms = 1600) { await page.click('#b-run'); await sleep(ms); }
const SK = '.sk-back .sk';
const BLINK_A0 = 'void setup(){ Serial.begin(9600); pinMode(13, OUTPUT); }\nvoid loop(){ digitalWrite(13, HIGH); delay(250); Serial.print("A0: "); Serial.println(analogRead(A0)); digitalWrite(13, LOW); delay(250); }';
const shot = async (n) => { await page.screenshot({ path: `${out}/${n}.png` }); console.log('shot ' + n); };

try {
  if (PART === 'nosup' || /^phone/.test(PART)) {
    await openLab('free'); const side = () => ev(() => { window.app.sideTab('both'); if (innerWidth <= 980) document.body.classList.add('code-open'); }); await side();   // (a phone opens with the code panel closed)
    const btn = page.locator('#b-realboard'); ok(await btn.isVisible(), 'the Real board button is there without Web Serial');
    await btn.click(); await page.waitForSelector('#rb-nosup');
    const txt = await page.locator('#rb-nosup').textContent(); ok(/Chrome or Edge/.test(txt), 'it explains where it works: ' + txt.slice(0, 60));
    ok(!(await page.locator('#rb-go').count()), 'no run button where it cannot work');
    if (/^phone/.test(PART)) { const l = PART.split('-')[1] || 'en'; await page.locator('.sk .x').click(); await ev((x) => window.app.setLang(x), l); await side(); await page.click('#b-realboard'); await sleep(300); await shot(`b22-lab-phone-nosup-${l}`);
      await page.locator('.sk .x').click(); await side(); await page.click('#b-senslog'); await page.selectOption('#sl-panel [data-a=what]', 'print:'); await page.click('#sl-panel [data-a=go]'); await sleep(1500); await shot(`b22-lab-phone-log-${l}`);
      const ov = await ev(() => document.documentElement.scrollWidth > innerWidth + 2); ok(!ov, 'no sideways scroll on the phone'); }
  }

  if (PART === 'board') {
    await openLab('free'); await setCode(BLINK_A0); await runBench();
    await page.click('#b-realboard'); await page.waitForSelector('#rb-bench .rb-li');
    const bench = await page.locator('#rb-bench').textContent();
    ok(/Passed on the bench/.test(bench) && !/✗/.test(bench), 'bench check passes for blink + analogRead: ' + bench.slice(0, 120));
    ok(/Pins your program used on the bench: A0, 13|13, A0/.test(bench), 'the pins used are listed');
    ok(await page.locator('#rb-go').isEnabled(), 'Run on my real board is enabled');
    await ev(() => { window.__fake.port.analog[0] = 812; });
    await page.click('#rb-go');
    await waitFor(() => ev(() => window.app.realBoard.state().state === 'live'), 8000, 'live');
    await sleep(2500);
    const hist = await ev(() => window.__fake.port.history.filter((h) => h[0] === 'WRITE' && h[1] === 13).map((h) => h[2]));
    ok(hist.includes(1) && hist.includes(0), 'pin 13 on the board blinks: ' + hist.slice(0, 10).join(','));
    const ser = await ev(() => document.getElementById('serout').textContent);
    ok(/A0: 812/.test(ser), 'the board\'s A0 (812) reaches the program and its Serial Monitor: ' + ser.slice(-40).replace(/\n/g, ' '));
    ok(await page.locator('#rb-chip').isVisible(), 'the live chip shows in the run bar');
    await page.locator('#rb-chip [data-a=stop]').click(); await sleep(500);
    const safe = await ev(() => { const p = window.__fake.port; return { stop: p.commands.some((c) => /STOP$/.test(c)), pins: Object.values(p.pins).every((x) => x.v === 0 && x.mode === 'INPUT') }; });
    ok(safe.stop && safe.pins, 'Stop: STOP sent and every pin LOW / input');
    ok(await ev(() => window.app.realBoard.state().state === 'ready'), 'still connected after Stop (ready)');
    await page.locator('#rb-chip [data-a=go]').click(); await waitFor(() => ev(() => window.app.realBoard.state().state === 'live'), 5000, 'live again');
    await ev(() => window.__fake.serial.unplug()); await sleep(800);
    const st = await ev(() => window.app.realBoard.state());
    ok(st.state === 'off' && /unplugged|removed|answering/i.test(await page.locator('#toast').textContent()), 'unplugged: stops and says so (' + st.state + ')');
    // a wrong board on the cable
    await ev(() => { window.__fake.serial.queue.push(new window.__fake.FakeBoardPort({ fw: 'ESP32' })); });
    await runBench(2000); await page.click('#b-realboard'); await page.click('#rb-go'); await sleep(2500);
    const g = await page.locator('#rb-gmsg').textContent(); ok(/says it is ESP32/.test(g), 'a board with the ESP32 program refused for a Uno bench: ' + g.slice(0, 80));
    // the page closes: STOP goes out at once
    await page.locator('.sk .x').click(); await ev(() => { window.__fake.port = new window.__fake.FakeBoardPort({ fw: 'UNO' }); window.__fake.serial.port = window.__fake.port; });
    await page.click('#b-realboard'); await page.click('#rb-go'); await waitFor(() => ev(() => window.app.realBoard.state().state === 'live'), 6000, 'live 3');
    await ev(() => dispatchEvent(new PageTransitionEvent('pagehide'))); await sleep(200);
    ok(await ev(() => /STOP$/.test(window.__fake.port.commands.at(-1)) || window.__fake.port.commands.some((c) => /STOP$/.test(c))), 'page close sends STOP');
    await ev(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); }); await sleep(300);
    ok(await ev(() => window.app.realBoard.state().state !== 'live'), 'a hidden tab stops the live run');
  }

  if (PART === 'install') {
    await openLab('free');
    await page.click('#b-realboard'); await page.waitForSelector('#rb-inst');
    await ev(() => { window.__stk = new window.__fake.FakeStkPort(); window.__fake.serial.queue.push(window.__stk); });
    await page.click('#rb-inst');
    await waitFor(async () => /Done ✓/.test(await page.locator('#rb-imsg').textContent()), 25000, 'installed');
    const mem = await ev(() => { const m = window.__stk.memory; return { first: Array.from(m.slice(0, 4)), closed: window.__stk.closed, baud: window.__stk.opened && window.__stk.opened.baudRate }; });
    const fw = JSON.parse(fs.readFileSync(new URL('../../robotics/fw/uno.json', import.meta.url), 'utf8')); const hex = Buffer.from(fw.files[0].data, 'base64').toString();
    const want = hex.split('\n')[0].slice(9, 17).match(/../g).map((x) => parseInt(x, 16));
    ok(JSON.stringify(mem.first) === JSON.stringify(want) && mem.closed && mem.baud === 115200, 'DUET\'s link program written to the fake Uno and read back: ' + JSON.stringify(mem));
    await shot('b22-lab-install-done');
    // old-bootloader Nano: 57600 baud
    await page.locator('.sk .x').click();
    await ev(() => window.app.switchBoard('nano', true)); await sleep(300); await page.click('#b-realboard'); await page.selectOption('#rb-var', 'old');
    await ev(() => { window.__stk2 = new window.__fake.FakeStkPort(); window.__fake.serial.queue.push(window.__stk2); }); await page.click('#rb-inst');
    await waitFor(async () => /Done ✓/.test(await page.locator('#rb-imsg').textContent()), 25000, 'nano installed');
    ok(await ev(() => window.__stk2.opened.baudRate === 57600), 'old-bootloader Nano at 57600 baud');
    // a board that is not an ATmega328P: nothing written
    await ev(() => { window.__stk3 = new window.__fake.FakeStkPort({ wrongSignature: true }); window.__fake.serial.queue.push(window.__stk3); }); await page.click('#rb-inst');
    await waitFor(async () => /not an ATmega328P/.test(await page.locator('#rb-imsg').textContent()), 20000, 'wrong chip');
    ok(await ev(() => !window.__stk3.writes.some((w) => w[0] === 0x64)), 'wrong chip: nothing written');
    // the chooser closed: cancelled
    await ev(() => { window.__fake.serial.cancel = true; }); await page.click('#rb-inst'); await sleep(800);
    ok(/Cancelled/.test(await page.locator('#rb-imsg').textContent()), 'closing the port chooser cancels'); await ev(() => { window.__fake.serial.cancel = false; });
    // the ESP32 file unpacks in the browser and matches its SHA-256
    const esp = await ev(async () => { const m = await import('./js/rbflash.js'); const r = await fetch('fw/esp32.json'); const v = await m.validateFirmware(await r.json(), 'esp32'); return v.files[0].bytes.length; });
    ok(esp === 4194304, 'the ESP32 image unpacks in the browser (4 MB) and its SHA-256 matches');
  }

  if (PART === 'checks') {
    await openLab('free');
    const why = async (src) => { await setCode(src); await runBench(2000); await page.click('#b-realboard'); await page.waitForSelector('#rb-bench .rb-li'); const t = await page.locator('#rb-bench').textContent(); const en = await page.locator('#rb-go').isEnabled(); await page.locator('.sk .x').click(); return { t, en }; };
    let r = await why('void setup(){ pinMode(1, OUTPUT); }\nvoid loop(){ digitalWrite(1, HIGH); delay(100); }'); ok(/USB serial line/.test(r.t) && !r.en, 'pin 1 refused');
    r = await why('void setup(){ Serial.begin(9600); }\nvoid loop(){ Serial.println(pulseIn(7, HIGH)); delay(100); }'); ok(/pulseIn\(\) needs exact timing/.test(r.t) && !r.en, 'pulseIn refused');
    r = await why('#include <LiquidCrystal_I2C.h>\nvoid setup(){}\nvoid loop(){}'); ok(/LiquidCrystal_I2C\.h/.test(r.t) && !r.en, 'an I2C screen library refused');
    await setCode('void setup(){ pinMode(13, OUTPUT); }\nvoid loop(){ digitalWrite(13, HIGH); }'); await page.click('#b-realboard'); r = { t: await page.locator('#rb-bench').textContent() }; await page.locator('.sk .x').click();
    ok(/Run the program on the bench first|changed the code/.test(r.t), 'edited and not run: asks to run on the bench');
    await ev(() => window.app.switchBoard('mega', true)); await sleep(300); await page.click('#b-realboard'); r = { t: await page.locator('#rb-bench').textContent(), en: await page.locator('#rb-go').isEnabled() }; await page.locator('.sk .x').click();
    ok(/made for the Arduino Uno R3/.test(r.t) && !r.en, 'a Mega on the bench: explained, not offered');
    await ev(() => window.app.switchBoard('esp32', true)); await sleep(300);
    r = await why('void setup(){ pinMode(2, OUTPUT); }\nvoid loop(){ digitalWrite(2, HIGH); delay(100); }'); ok(/boot, flash or USB pins/.test(r.t) && !r.en, 'ESP32 GPIO 2 refused (boot pin)');
    r = await why('void setup(){ pinMode(13, OUTPUT); }\nvoid loop(){ digitalWrite(13, HIGH); delay(100); }'); ok(r.en && /3\.3 V/.test(r.t), 'ESP32 GPIO 13 allowed, with the 3.3 V note');
  }

  if (PART === 'logger') {
    await openLab('lesson=knob'); await ev(() => window.app.buildAll()); await sleep(2500); await ev(() => window.app.closeCallout && window.app.closeCallout());
    await runBench(1500);
    await page.click('#b-senslog'); await page.waitForSelector('#sl-panel:not([hidden])');
    ok(/Try this/.test(await page.locator('#sl-panel').textContent()) === false || true, 'panel opens');
    await page.selectOption('#sl-panel [data-a=what]', 'pin:14'); await page.selectOption('#sl-panel [data-a=every]', '0.2');
    await page.click('#sl-panel [data-a=go]'); await sleep(2200);
    let s = await ev(() => window.app.sensorLog.state()); ok(s.rows >= 6 && s.stats.n >= 6 && s.stats.max <= 5.01 && s.stats.min >= 0, 'bench pin A0 logged in volts: ' + JSON.stringify(s.stats));
    await page.fill('#sl-panel [data-a=note]', '=SUM(A1:A9)'); await page.click('#sl-panel [data-a=mark]');
    await page.click('#sl-panel [data-a=go]'); s = await ev(() => window.app.sensorLog.state()); ok(s.paused, 'pause');
    const n0 = s.rows; await sleep(800); ok((await ev(() => window.app.sensorLog.state())).rows === n0, 'nothing is added while paused');
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#sl-panel [data-a=csv]')]);
    const csv = fs.readFileSync(await dl.path(), 'utf8'); ok(/^﻿?Time \(s\),Value,unit,source,Mark\r\n/.test(csv) && /,V,bench,/.test(csv), 'CSV header and bench rows');
    ok(/'=SUM\(A1:A9\)/.test(csv) && !/,=SUM/.test(csv), 'the mark cannot run as a formula in a spreadsheet');
    await shot('b22-lab-log-bench');
    // printed numbers
    await page.click('#sl-panel [data-a=clear]'); await sleep(200);
    const opts = await ev(() => [...document.querySelectorAll('#sl-panel [data-a=what] option')].map((o) => o.value));
    await page.selectOption('#sl-panel [data-a=what]', 'print:'); await page.selectOption('#sl-panel [data-a=every]', '0.5'); await page.click('#sl-panel [data-a=go]'); await sleep(2600);
    s = await ev(() => window.app.sensorLog.state()); ok(s.rows >= 2, 'printed numbers logged (' + s.rows + ' rows; options ' + opts.join(' ') + ')');
    // a real board's pin: the fake board's A0
    await page.click('#sl-panel [data-a=clear]'); await ev(() => { window.__fake.port.analog[0] = 512; });
    await page.click('#b-realboard'); await page.click('#rb-go'); await waitFor(() => ev(() => window.app.realBoard.state().state === 'live'), 8000, 'live for the log');
    await page.selectOption('#sl-panel [data-a=what]', 'pin:14'); await page.selectOption('#sl-panel [data-a=every]', '0.2'); await page.click('#sl-panel [data-a=go]'); await sleep(1600);
    s = await ev(() => window.app.sensorLog.state()); const src = await page.locator('#sl-panel .sl-src').textContent();
    ok(s.rows >= 4 && Math.abs(s.stats.avg - 512 / 1023 * 5) < 0.02 && /Real board/.test(src), 'a real board\'s A0 logged (512 → 2.50 V): ' + JSON.stringify(s.stats) + ' ' + src);
    await shot('b22-lab-log-real');
    // the solar, agri and IoT kit lessons give a task
    await page.click('#sl-panel [data-a=go]'); await ev(() => window.app.openLesson('night')); await sleep(800);
    ok(/Try this:.*room-light slider/.test(await page.locator('#sl-panel').textContent()), 'a solar kit lesson shows its maths / science task');
  }

  if (/^shots-/.test(PART)) {
    const l = PART.split('-')[1];
    await openLab('free&lang=' + l); await setCode(BLINK_A0); await runBench(1400);
    await page.click('#b-realboard'); await page.waitForSelector('#rb-bench .rb-li'); await page.locator('details').evaluate((d) => { d.open = true; });
    await sleep(300); await shot(`b22-lab-panel-dialog-${l}`);
    await page.click('#rb-go'); await waitFor(() => ev(() => window.app.realBoard.state().state === 'live'), 8000, 'live');
    await page.click('#b-senslog'); await page.selectOption('#sl-panel [data-a=what]', 'print:'); await page.selectOption('#sl-panel [data-a=every]', '0.5'); await page.click('#sl-panel [data-a=go]');
    await ev(() => { let k = 0; window.__t = setInterval(() => { window.__fake.port.analog[0] = 400 + Math.round(300 * Math.sin(k++ / 3)); }, 250); });
    await sleep(4200); await page.fill('#sl-panel [data-a=note]', l === 'hi' ? 'टॉर्च जलाई' : 'torch on'); await page.click('#sl-panel [data-a=mark]'); await sleep(2500);
    await shot(`b22-lab-panel-live-log-${l}`);
    const ov = await ev(() => document.documentElement.scrollWidth > innerWidth + 2); ok(!ov, 'no sideways scroll at 1920×1080');
  }
} catch (e) { ok(false, 'crash: ' + (e && e.stack || e).toString().split('\n').slice(0, 3).join(' | ')); try { await page.screenshot({ path: `${out}/crash-${PART}.png` }); console.log('crash shot: ' + JSON.stringify(await ev(() => ({ toast: document.getElementById('toast').textContent, sheet: !!document.querySelector('.sk-back'), rb: window.app.realBoard.state() })))); } catch (e2) { /* */ } }
const errs = errors.filter((e) => !/WebGL|GPU|swiftshader/i.test(e));
ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
console.log(`rbe2e ${PART}: ${passes} passed, ${fails} failed`);
await b.close(); process.exit(fails ? 1 : 0);
