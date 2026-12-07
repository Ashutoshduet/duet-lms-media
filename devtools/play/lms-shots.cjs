// DUET STEM LMS – Google Play screenshots from the real app: the LMS front end inside the app's page layer
// (duet-app.js, with the app's native side emulated by devtools/android/lms/test/emu.cjs), against a LOCAL test copy of
// the LMS with made-up demo people (lms-shots-db.php). Lesson pictures are the real ones (fetched from the internet and
// kept in a cache); the API, sign-in and everything personal stay on this computer.
//   SIZES=phone|tab7|tab10 (comma list)  SHOTS=<out dir>  plus the env of app-e2e.cjs (SITE, LOCAL, APPJS, WORK, VIDEO)
//   and DEMO (JSON of the demo accounts). Each picture is a PNG at the size Google Play asks for.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), https = require('https'), crypto = require('crypto');
const { Emu, LMS } = require(process.env.EMU || './emu.cjs');
const W = process.env.WORK, SITE = process.env.SITE, DEMO = JSON.parse(process.env.DEMO || '{}'), OUT = process.env.SHOTS;
const CACHE = path.join(W, 'realcache'); fs.mkdirSync(CACHE, { recursive: true }); fs.mkdirSync(OUT, { recursive: true });
const SIZES = { phone: { vp: { width: 360, height: 640 }, dsf: 3, mobile: true }, tab7: { vp: { width: 960, height: 600 }, dsf: 2, mobile: true }, tab10: { vp: { width: 1280, height: 800 }, dsf: 2, mobile: true } };
const REAL = /^https:\/\/(duetpower\.in\/lms\/media\/(?!covers\/)|upload\.wikimedia\.org\/|commons\.wikimedia\.org\/|cdnjs\.cloudflare\.com\/|cdn\.jsdelivr\.net\/|ashutoshduet\.github\.io\/)/;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function real(u, n = 0) {   // the real file, once (kept in the cache)
  const f = path.join(CACHE, crypto.createHash('sha1').update(u).digest('hex'));
  if (fs.existsSync(f + '.json')) return Promise.resolve({ body: fs.readFileSync(f), type: JSON.parse(fs.readFileSync(f + '.json', 'utf8')).type, status: 200 });
  return new Promise((ok) => {
    https.get(u, { headers: { 'User-Agent': 'DUET-STEM-LMS-screenshots' }, timeout: 30000 }, (r) => {
      if (r.statusCode >= 300 && r.statusCode < 400 && r.headers.location && n < 4) { r.resume(); return ok(real(new URL(r.headers.location, u).href, n + 1)); }
      const c = []; r.on('data', (x) => c.push(x)); r.on('end', () => { const body = Buffer.concat(c), type = r.headers['content-type'] || 'application/octet-stream';
        if (r.statusCode === 200) { fs.writeFileSync(f, body); fs.writeFileSync(f + '.json', JSON.stringify({ type })); } ok({ body, type, status: r.statusCode }); });
    }).on('error', () => ok({ status: 502, body: Buffer.alloc(0), type: 'text/plain' })).on('timeout', function () { this.destroy(); });
  });
}
async function open(size, profile, lang) {
  const s = SIZES[size]; const dir = path.join(W, 'shots-' + profile + '-' + size); fs.rmSync(dir, { recursive: true, force: true });
  const ctx = await chromium.launchPersistentContext(dir, { viewport: s.vp, deviceScaleFactor: s.dsf, isMobile: s.mobile, hasTouch: true, proxy: { server: 'http://127.0.0.1:9' }, locale: lang === 'hi' ? 'hi-IN' : 'en-IN' });
  const emu = new Emu({ appDir: SITE, appJs: process.env.APPJS, local: process.env.LOCAL, storeDir: path.join(W, 'shots-store-' + profile + '-' + size), video: process.env.VIDEO, online: true, unmetered: true });
  await emu.attach(ctx);
  await ctx.route(REAL, async (route) => { const r = await real(route.request().url()); await route.fulfill({ status: r.status, contentType: r.type, body: r.body, headers: { 'Access-Control-Allow-Origin': '*' } }); });
  const p = emu.page(ctx.pages()[0] || await ctx.newPage()); p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message));
  p.lang0 = lang;
  return { ctx, emu, p };
}
async function dismiss(p) { for (let i = 0; i < 3; i++) for (const s of ['.ds-modal [data-later]', '#ds-toast [data-x]', '.ds-modal [data-act=close]', '[role=dialog] [data-later]']) if (await p.locator(s).first().isVisible().catch(() => false)) { await p.locator(s).first().click().catch(() => {}); await sleep(300); } }
async function setLang(p, l) { await p.evaluate((x) => { localStorage.setItem('duetlms.lang', x); }, l); await p.reload({ waitUntil: 'networkidle' }); await sleep(1500); await dismiss(p); }
async function signIn(p, a) {
  await p.goto(LMS, { waitUntil: 'networkidle' }); await setLang(p, p.lang0);
  await p.locator('input:not([type=password])').first().fill(a.u); await p.locator('input[type=password]').fill(a.p); await p.locator('input[type=password]').press('Enter');
  await sleep(3000); await dismiss(p);
}
async function go(p, hash, wait = 2500) { await p.evaluate((h) => { location.hash = h; }, hash); await sleep(wait); await dismiss(p); await p.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' })); await sleep(300); }
async function shot(p, size, name) { const f = path.join(OUT, `${size}-${name}.png`); await p.screenshot({ path: f }); console.log('shot', path.basename(f)); }
// a lesson: its tabs and content at the top (the download box above them shows sizes of this test copy's stand-in files)
async function toTabs(p) { await sleep(800); const y = await p.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; const n = document.querySelector('main nav button.subtab'); const t = n && n.closest('nav'); if (t) { t.scrollIntoView({ block: 'start', behavior: 'instant' }); window.scrollBy({ top: -8, behavior: 'instant' }); } return Math.round(window.scrollY); }); await sleep(800); console.log('  scrolled to', y); }
// the biggest picture on the page (a lesson's diagram) just under the sticky header and tab row
async function toFigure(p) { await sleep(1200); const y = await p.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; const big = [...document.querySelectorAll('main svg, main canvas, main img')].map((e) => [e, e.getBoundingClientRect()]).filter(([, r]) => r.width > 200 && r.height > 120).sort((a, b) => b[1].width * b[1].height - a[1].width * a[1].height)[0]; if (!big) return -1; big[0].scrollIntoView({ block: 'start', behavior: 'instant' }); window.scrollBy({ top: -150, behavior: 'instant' }); return Math.round(window.scrollY); }); await sleep(800); console.log('  figure at', y); }
// the first element in the page whose own text matches, just under the sticky header and tab row
async function toText(p, src) { await sleep(800); const y = await p.evaluate((src) => { document.documentElement.style.scrollBehavior = 'auto'; const re = new RegExp(src);
  const el = [...document.querySelectorAll('main *')].find((e) => [...e.childNodes].some((n) => n.nodeType === 3 && re.test(n.textContent.trim())));
  if (!el) return -1; el.scrollIntoView({ block: 'start', behavior: 'instant' }); window.scrollBy({ top: -130, behavior: 'instant' }); return Math.round(window.scrollY); }, src); await sleep(700); console.log('  text', src, 'at', y); }
async function tab(p, re) { const b = p.locator('main nav button.subtab').filter({ hasText: re }).first(); if (await b.isVisible().catch(() => false)) { await b.click(); await sleep(1500); return true; } return false; }

async function candidates() {   // CAND=1: a few lesson views to choose from (phone, English)
  const size = 'phone'; const { ctx, p } = await open(size, 'cand', 'en'); await signIn(p, DEMO.s3);
  for (const [id, re] of [['trk-py-b-01', null], ['trk-py-b-03', /Code|Check|Practice|Try/i], ['elec-ohm', null], ['ard-blink', /Code/i]]) {
    await go(p, '#/lesson/' + id, 3000); if (re) await tab(p, re); await toTabs(p);
    console.log('  tabs of', id, JSON.stringify(await p.$$eval('main nav button.subtab', (b) => b.map((x) => x.textContent.trim()))));
    await shot(p, size, 'cand-' + id + (re ? '-tab' : ''));
    await p.evaluate(() => window.scrollBy({ top: 420, behavior: 'instant' })); await sleep(500); await shot(p, size, 'cand-' + id + (re ? '-tab' : '') + '-down');
  }
  await ctx.close();
}
(async () => {
  if (process.env.CAND) return candidates();
  for (const size of (process.env.SIZES || 'phone').split(',')) {
    const phone = size === 'phone';
    // a student, in English: home, a course, a lesson; then Hindi and Hinglish
    { const { ctx, p } = await open(size, 'stu', 'en'); await signIn(p, DEMO.s1);
      await go(p, '#/'); await shot(p, size, '1-home-en');
      // (the course page's download box shows the sizes of this test copy's stand-in files: only on a phone, where it is below the fold)
      // DUET Code Paths: Python in the lesson ("Try it": write, run, Code Check)
      await go(p, '#/lesson/trk-py-b-03', 3000); await tab(p, /^\s*Try it\s*$/); await toTabs(p);
      await toText(p, 'main\\.py'); await shot(p, size, '2-python-en');
      if (phone) await setLang(p, 'hi');
      await go(p, '#/lesson/elec-ohm', 3500); await toTabs(p); await toText(p, '^(What is it\\?|यह क्या है\\?|Ye kya hai\\?)$'); await shot(p, size, phone ? '3-lesson-hi' : '3-lesson-en');
      if (phone) {
        await go(p, '#/course/c7-sci'); await shot(p, size, '8-class7-science-hi');
        await setLang(p, 'hng');
        await go(p, '#/lesson/elec-led', 3000); await tab(p, /Quiz|क्विज़/i); await toTabs(p);
        const opt = p.locator('main [role=radio], main .quiz button, main button.opt').first(); if (await opt.isVisible().catch(() => false)) { await opt.click().catch(() => {}); await sleep(800); }
        await shot(p, size, '4-quiz-hng');
      }
      if (p.errs.length) console.log('page errors', p.errs.slice(0, 3).join(' / '));
      await ctx.close(); }
    // the student's phone with no internet: a downloaded course works (the app's own layer: offline bar, ✓ Offline)
    if (phone) { const { ctx, emu, p } = await open(size, 'off', 'en'); await signIn(p, DEMO.s2);
      await go(p, '#/course/sens'); await p.waitForSelector('#duet-dl', { timeout: 15000 }).catch(() => {});
      const get = p.locator('#duet-dl button[data-k=get]'); if (await get.isVisible().catch(() => false)) { await get.click(); for (let i = 0; i < 120 && !(await p.locator('#duet-dl button[data-k=del]').count()); i++) await sleep(500); }
      await emu.setOnline(false); await p.reload({ waitUntil: 'load' }); await sleep(3500); await go(p, '#/course/sens');
      await sleep(800); console.log('  offline marks', await p.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; const all = document.querySelectorAll('main .duet-ok'); const ok = all[0]; const row = ok && (ok.closest('a') || ok.parentElement); if (row) row.scrollIntoView({ block: 'center', behavior: 'instant' }); return all.length + ' at y ' + Math.round(window.scrollY); })); await sleep(800);
      await shot(p, size, '5-offline-en'); await ctx.close(); }
    // the teacher: Class Pulse (the class report)
    { const { ctx, p } = await open(size, 'tea', 'en'); await signIn(p, DEMO.tea);
      await go(p, '#/teacher'); const b = p.locator('[data-ds-btn]').first(); if (await b.isVisible().catch(() => false)) { await b.click(); await sleep(3000); }
      await shot(p, size, '6-class-pulse-en'); await ctx.close(); }
    // the School Admin: the school's teachers and students
    { const lang = phone ? 'hi' : 'en'; const { ctx, p } = await open(size, 'sa', lang); await signIn(p, DEMO.sa);
      await go(p, '#/school-admin', 3500); await shot(p, size, '7-school-admin-' + lang); await ctx.close(); }
  }
})().catch((e) => { console.log('ERR', e.stack || e.message); process.exit(1); });
