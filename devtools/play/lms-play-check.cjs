// DUET STEM LMS app – Play release checks of the Build 15B frame inside the app's page layer (duet-app.js, with the
// app's native side emulated by devtools/android/lms/test/emu.cjs), against a LOCAL test copy of the LMS:
//   p1  the official DUET STEM logo in the header comes from the app's own copy (js/duet-stem-logo-light.png, 1024 px wide)
//   p2  "Delete my account" is in the account menu / drawer and on the Account page, in English, हिन्दी and Hinglish
//   p3  tapping it opens delete-account.html INSIDE the app (same site: no browser, no adult check), in the page's language
//   p4  Android back returns to the LMS
//   p5  no page errors
// env: as app-e2e.cjs (SITE with delete-account.html in it, LOCAL, APPJS, WORK, VIDEO, ACC) and EMU (path of emu.cjs)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const { Emu, LMS } = require(process.env.EMU || './emu.cjs');
const W = process.env.WORK, SITE = process.env.SITE, ACC = JSON.parse(process.env.ACC || '{}');
const res = []; const ok = (n, c, x = '') => { res.push(c ? 1 : 0); console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${x !== '' ? '  ' + String(x).slice(0, 300) : ''}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const dir = path.join(W, 'playcheck'); fs.rmSync(dir, { recursive: true, force: true });
  const ctx = await chromium.launchPersistentContext(dir, { viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, proxy: { server: 'http://127.0.0.1:9' } });
  const emu = new Emu({ appDir: SITE, appJs: process.env.APPJS, local: process.env.LOCAL, storeDir: path.join(W, 'store-playcheck'), video: process.env.VIDEO, online: true, unmetered: true });
  await emu.attach(ctx); const p = emu.page(ctx.pages()[0] || await ctx.newPage()); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(LMS, { waitUntil: 'networkidle' });
  await p.locator('input:not([type=password])').first().fill(ACC.stu.u); await p.locator('input[type=password]').fill(ACC.stu.p); await p.locator('input[type=password]').press('Enter');
  await sleep(3000);
  for (const s of ['.ds-modal [data-later]', '#ds-toast [data-x]']) if (await p.locator(s).first().isVisible().catch(() => false)) await p.locator(s).first().click().catch(() => {});
  const logo = await p.evaluate(() => [...document.querySelectorAll('img')].filter((i) => /duet-stem-logo-light\.png/.test(i.src) && i.offsetParent).map((i) => [i.naturalWidth, i.naturalHeight, i.closest('header,nav,aside,footer') ? i.closest('header,nav,aside,footer').tagName : '']));
  ok('p1 the official logo is shown in the header, loaded from the app (1024 x 165)', logo.some((l) => l[0] === 1024 && l[1] === 165), JSON.stringify(logo));
  const words = { en: /Delete my account/, hi: /मेरा अकाउंट मिटाएँ/, hng: /Mera account delete karo/ };
  const seen = {};
  for (const l of ['en', 'hi', 'hng']) {
    await p.evaluate((x) => { localStorage.setItem('duetlms.lang', x); location.hash = '#/account'; }, l); await p.reload({ waitUntil: 'networkidle' }); await sleep(2500);
    // the phone's menu drawer (the LMS draws it only when it is opened)
    const menu = p.locator('header button[aria-label], header [role=button][aria-label]').filter({ hasNotText: /\S{20,}/ });
    for (let i = 0, n = await menu.count(); i < n; i++) {
      const b = menu.nth(i); const lab = (await b.getAttribute('aria-label')) || '';
      if (/menu|मेनू|मेन्यू/i.test(lab)) { await b.click().catch(() => {}); await sleep(1200); break; }
    }
    seen[l] = await p.evaluate(() => [...document.querySelectorAll('a[href="delete-account.html"]')].map((a) => (a.textContent || '').trim() + (a.closest('#dsh-del') ? ' [account page]' : ' [menu]')));
    await p.keyboard.press('Escape').catch(() => {}); await sleep(500);
  }
  ok('p2 "Delete my account" is in the menu and on the Account page, in English, हिन्दी and Hinglish',
    ['en', 'hi', 'hng'].every((l) => seen[l].some((t) => words[l].test(t) && /account page/.test(t)) && seen[l].some((t) => words[l].test(t) && /\[menu\]/.test(t))), JSON.stringify(seen));
  // Hinglish is the last language set: tap the Account page's button
  const k0 = emu.calls.length;
  await p.reload({ waitUntil: 'networkidle' }); await sleep(2500);
  await p.locator('#dsh-del a[href="delete-account.html"]').click(); await sleep(2500);
  const out = emu.calls.slice(k0).filter((c) => c.cmd === 'open' || c.cmd === 'leave');
  const h1 = await p.locator('article.on h1').innerText().catch(() => '');
  ok('p3 it opens https://duetpower.in/lms/delete-account.html inside the app (no browser, no adult check), in Hinglish', p.url() === LMS + 'delete-account.html' && !out.length && /Apna DUET STEM LMS account delete kijiye/.test(h1), p.url() + ' | ' + h1 + ' | ' + JSON.stringify(out));
  const backed = await p.evaluate(() => (window.DuetApp && DuetApp.back) ? 'app' : 'none').catch(() => 'none');
  if (backed === 'app') { const handled = await p.evaluate(() => DuetApp.back()).catch(() => false); if (!handled) await p.goBack(); } else await p.goBack();
  await sleep(2500);
  ok('p4 Android back returns to the LMS', p.url().startsWith(LMS + '#/') || p.url() === LMS, p.url());
  ok('p5 no page errors', !errs.length, errs.join(' / '));
  await ctx.close();
  const n = res.filter(Boolean).length; console.log(`${n} passed, ${res.length - n} failed  [play-check]`);
})().catch((e) => { console.log('ERR', e.stack || e.message); process.exit(1); });
