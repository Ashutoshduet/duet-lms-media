// DUET STEM LMS Android app – end-to-end test of the offline layer (duet-app.js + the app's native side, emulated by
// emu.cjs with the app's own rules) against a LOCAL copy of the LMS (PHP + SQLite). Chromium through Playwright.
// Runs in pieces (each well under 3 minutes) that share a browser profile and a download store, like the app across restarts:
//   PART=a  sign in, download a whole course (size first), lessons marked "Offline"
//   PART=b  restart with no internet: signed-in home, course, lesson photos + video from the device, quiz, mark complete,
//           time on the LMS; everything saved on the device, nothing reached the server
//   PART=c  internet back, with the first answer lost on the way: everything reaches the server exactly once;
//           sending the same requests again changes nothing
//   PART=d  shared school login ("who are you?"), unsent work kept when the person stays, sign-out wipes this person's data
//           (online, and offline with the server told later)
//   PART=e  remote control / D-pad, Android back, report saved to Downloads, print, links out, Wi-Fi only, text size,
//           delete downloads; phone and 75" panel screenshots
//   Build 8, Google AI Studio review 1:
//   PART=f  [#1] answers lost on the way, then new offline work: nothing lost, everything counted exactly once;
//           [#9] a request that never answers (lie-fi) gives up after 15 s and "Sync now" works again
//   PART=g  [#2] shared login: online sign-out, the network drops before the page asks again, the app is closed –
//           reopened offline it is NOT the last student; [#4] offline sign-out, then the next person signs in at once
//   PART=h  [#16] privacy policy link (sign-in screen, panel), adult check before another website (a lesson link, a
//           video player's link); [#6] lesson PDF opens in a viewer (from the device when downloaded); [#18] any
//           download link, also one a script makes; [#12] big page-made files refused, LMS files saved by the app;
//           [#13] remote OK on quiz options made of divs, left/right seek in a video; [#15] "Download all" skips ready
//           lessons; [#8] a full device stops the downloads
//   Build 24 (LMS app 2.0):
//   PART=i  reminders: off until turned on (the notification question only then), "Work due tomorrow" / "Teacher checked
//           your work" from the student's own synced hand-ins and due dates, class times, quiet hours, 3 languages,
//           notifications refused, sign-out clears them
//   PART=j  several children on one phone: own session, store, browser storage and downloads list; parent PIN (wrong PIN
//           asked again); removing a child signs them out and removes their data
//   PART=k  classroom share: the teacher's screen (code, address, our own QR address), only lesson files; a student's
//           device with no internet finds the teacher, a wrong code is refused, every lesson comes from the teacher's
//           device; the share QR opens the join screen filled in
//   PART=l  sheet codes in the app: a worksheet link opens its lesson, a lab chart its Robotics Lab 360 project, a typed code
//   PART=m  screenshots: the panel (children, reminders, classroom share) and the join screen, phone / tablet / panel, 3 languages
// env: SITE (local LMS dir with api/), LOCAL (its http://127.0.0.1:port), APPJS (duet-app.js), WORK (profile, store,
//      state), VIDEO (a short WebM), ACC (JSON of the test accounts from testdb.php), PHP (command that runs a PHP file),
//      SHOTS (screenshot dir)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), cp = require('child_process'), http = require('http');
const { Emu, LMS } = require('./emu.cjs');

const W = process.env.WORK, SITE = process.env.SITE, ACC = JSON.parse(process.env.ACC || '{}');
const SHOTS = process.env.SHOTS || path.join(W, 'shots'); fs.mkdirSync(SHOTS, { recursive: true });
const STATE = path.join(W, 'state.json');
const state = fs.existsSync(STATE) ? JSON.parse(fs.readFileSync(STATE, 'utf8')) : {};
const keep = () => fs.writeFileSync(STATE, JSON.stringify(state, null, 1));
const res = []; const ok = (n, c, x = '') => { res.push(c ? 1 : 0); console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${x !== '' ? '  ' + String(x).slice(0, 400) : ''}`); };
const PHPCMD = (process.env.PHP || 'php').split(' ');
// what the local test database holds for one person (through the local test server when DBURL is set: quicker)
const db = async (user) => process.env.DBURL ? JSON.parse(await get(process.env.DBURL + '?u=' + encodeURIComponent(user))) : JSON.parse(cp.execFileSync(PHPCMD[0], [...PHPCMD.slice(1), path.join(__dirname, 'dbcheck.php'), SITE, user], { encoding: 'utf8' }) || '[]');
const get = (u) => new Promise((ok, no) => http.get(u, (s) => { const c = []; s.on('data', (x) => c.push(x)); s.on('end', () => ok(Buffer.concat(c).toString())); }).on('error', no));
const COURSE = 'act', LESSON = 'act-l298';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function open(profile, o = {}) {
  // every request of the page is answered by the emulator (the app's rules, the local LMS); the proxy goes nowhere, so
  // nothing the browser might send around the interception can ever reach the real duetpower.in (a live session cookie
  // from there once replaced the local one in a test run)
  const ctx = await chromium.launchPersistentContext(path.join(W, profile), { viewport: o.vp || { width: 1280, height: 860 }, isMobile: !!o.mobile, hasTouch: !!o.mobile, deviceScaleFactor: 1, proxy: { server: 'http://127.0.0.1:9' } });
  const emu = new Emu({ appDir: SITE, appJs: process.env.APPJS, local: process.env.LOCAL, storeDir: path.join(W, 'store-' + profile), video: process.env.VIDEO, online: o.online !== false, unmetered: o.unmetered !== false });
  await emu.attach(ctx); global.__lastEmu = emu;
  const p = emu.page(ctx.pages()[0] || await ctx.newPage());
  p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message));
  if (o.lang) await p.addInitScript((l) => { try { localStorage.setItem('duetlms.lang', l); } catch (e) {} }, o.lang);
  return { ctx, emu, p };
}
async function signIn(p, a) {
  await p.goto(LMS, { waitUntil: 'networkidle' });
  if (!(await p.locator('input[type=password]').isVisible().catch(() => false))) return;
  await p.locator('input:not([type=password])').first().fill(a.u); await p.locator('input[type=password]').fill(a.p); await p.locator('input[type=password]').press('Enter');
  await p.waitForTimeout(2500);
  for (const s of ['.ds-modal [data-later]', '#ds-toast [data-x]']) if (await p.locator(s).isVisible().catch(() => false)) await p.locator(s).click().catch(() => {});
}
const queue = (p) => p.evaluate(() => new Promise((ok) => { const r = indexedDB.open('duet-app'); r.onsuccess = () => { const q = r.result.transaction('q').objectStore('q').getAll(); q.onsuccess = () => ok(q.result); }; r.onerror = () => ok([]); }));
const idbKeys = (p) => p.evaluate(() => new Promise((ok) => { const r = indexedDB.open('duet-app'); r.onsuccess = () => { const q = r.result.transaction('kv').objectStore('kv').getAllKeys(); q.onsuccess = () => ok(q.result); }; r.onerror = () => ok([]); }));
const tab = (p, re) => p.locator('main nav button.subtab', { hasText: re }).first();
// a tap in the middle of the screen (the offline bar at the bottom may cover the lowest line, as on a phone)
async function press(l) { await l.evaluate((e) => e.scrollIntoView({ block: 'center' })); await l.click(); }
async function waitFor(fn, ms = 20000, step = 300) { const t = Date.now(); while (Date.now() - t < ms) { if (await fn()) return true; await sleep(step); } return false; }

const PARTS = (process.env.PART || 'a,b,c,d,e,f,g,h').split(',');
// Build 24: a staff member of the local LMS over plain HTTP (sign-in, then requests with the session and the CSRF token)
async function staff(acc) {
  const u = new URL(process.env.LOCAL); let cookie = '', csrf = '';
  const req = (path, body) => new Promise((ok, no) => {
    const b = Buffer.from(JSON.stringify(body || {}));
    const q = http.request({ host: u.hostname, port: u.port, path, method: 'POST', headers: { 'content-type': 'application/json', 'content-length': b.length, cookie, 'x-csrf': csrf } }, (s) => {
      const c = []; s.on('data', (x) => c.push(x)); s.on('end', () => { for (const h of [].concat(s.headers['set-cookie'] || [])) { const m = /^(duetlms2=[^;]+)/.exec(h); if (m) cookie = m[1]; } let j = null; try { j = JSON.parse(Buffer.concat(c).toString('utf8')); } catch (e) { j = { error: 'not json' }; } if (j && j.csrf) csrf = j.csrf; ok(j); });
    }); q.on('error', no); q.write(b); q.end();
  });
  await req('/lms/api/index.php?a=me', {}); await req('/lms/api/index.php?a=login', { username: acc.u, password: acc.p }); await req('/lms/api/index.php?a=me', {});
  return { post: (ep, a, body) => req(`/lms/api/${ep}.php?a=${a}`, body) };
}
// the LMS keeps the language of the person who signs in: the Build 24 parts check English words, so English it is
const en = (p) => p.evaluate(() => { localStorage.setItem('duetlms.lang', 'en'); document.documentElement.lang = 'en'; }).then(() => p.waitForTimeout(300));
// a day in India time (as the LMS counts days), n days from today
const istDay = (n) => new Date(Date.now() + 330 * 60000 + n * 864e5).toISOString().slice(0, 10);
(async () => {
  const t0 = Date.now();
  if (PARTS.includes('a')) {
    const { ctx, emu, p } = await open('stu');
    await signIn(p, ACC.stu);
    ok('a1 signed in through the app page (https://duetpower.in/lms/, cookie on that site)', (await ctx.cookies()).some((c) => c.name === 'duetlms2' && c.domain === 'duetpower.in'), JSON.stringify((await p.evaluate(() => DuetApp._state()))));
    const before = (await db(ACC.stu.u))[0]; state.base = { act: before.act, watch: before.watch, progress: before.progress }; keep();
    await p.goto(LMS + '#/course/' + COURSE); await p.waitForSelector('#duet-dl', { timeout: 15000 });
    const sized = await waitFor(async () => /\d+(\.\d)? (KB|MB) · \d+/.test(await p.locator('#duet-dl').innerText()));
    const boxText = (await p.locator('#duet-dl').innerText()).replace(/\n/g, ' | ');
    ok('a2 course page shows the download size before downloading', sized, boxText);
    const all = []; for (const id of ['act-bo', 'act-l298', 'act-relay', 'act-servo']) all.push(...await p.evaluate((i) => DuetApp._mediaOf(i), id));
    const uniq = [...new Set(all)];
    ok('a3 each lesson has its videos, photos and plates listed', uniq.filter((u) => /\.mp4/.test(u)).length >= 4 && uniq.filter((u) => /\.(jpe?g|png|webp)/.test(u)).length >= 10, uniq.length + ' files');
    await p.locator('#duet-dl button[data-k=get]').click();
    const done = await waitFor(async () => (await p.locator('#duet-dl button[data-k=del]').count()) > 0, 90000, 500);
    ok('a4 "Download all lessons" finishes: box says ready offline', done, (await p.locator('#duet-dl').innerText().catch(() => '')).replace(/\n/g, ' | '));
    const stored = Object.keys(emu.idx.files);
    ok('a5 every media file of the course is on the device', uniq.every((u) => stored.includes(u)), `${uniq.filter((u) => stored.includes(u)).length}/${uniq.length}`);
    await p.waitForTimeout(800);
    ok('a6 each lesson row is marked "✓ Offline"', (await p.locator('main a[href^="#/lesson/act-"] .duet-ok').count()) >= 4, await p.locator('.duet-ok').count());
    const okPlace = await p.evaluate(() => [...document.querySelectorAll('main a[href^="#/lesson/act-"] .duet-ok')].map((b) => (b.parentElement.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40)));
    ok('a6b [phone] the "✓ Offline" mark sits with the lesson title, not inside the lesson number', okPlace.length >= 4 && okPlace.every((t) => !/^\d+\s*✓/.test(t) && t.length > 12), JSON.stringify(okPlace.slice(0, 3)));
    await p.screenshot({ path: path.join(SHOTS, 'a-course-ready.png') });
    ok('a7 no page errors', !p.errs.length, p.errs.join(' / '));
    state.uniq = uniq; keep();
    await ctx.close();
  }
  if (PARTS.includes('b')) {
    const { ctx, emu, p } = await open('stu', { online: false });
    await p.goto(LMS, { waitUntil: 'load' }); await p.waitForTimeout(3500);
    ok('b1 app starts with no internet, the student is still signed in (no sign-in form)', !(await p.locator('input[type=password]').isVisible().catch(() => false)) && (await p.evaluate(() => DuetApp._state().uid)) !== '');
    const bar = (await p.locator('#duet-bar').innerText().catch(() => '')).replace(/\n/g, ' | ');
    ok('b2 the offline bar is shown with "last synced" and Retry', /internet/i.test(bar) && /sync/i.test(bar) && /try|कोशिश/i.test(bar), bar);
    await p.goto(LMS + '#/course/' + COURSE); await p.waitForTimeout(2500);
    ok('b3 course page opens offline with its lessons, each marked offline', (await p.locator('main a[href^="#/lesson/act-"]').count()) >= 4 && (await p.locator('.duet-ok').count()) >= 4);
    await p.screenshot({ path: path.join(SHOTS, 'b-course-offline.png') });
    await p.goto(LMS + '#/lesson/' + LESSON); await p.waitForTimeout(2500);
    await press(tab(p, /Photo/)); await p.waitForTimeout(2000);
    const imgs = await p.evaluate(() => [...document.querySelectorAll('main img')].filter((i) => /^https:/.test(i.currentSrc)).map((i) => [i.currentSrc, i.naturalWidth]));
    ok('b4 lesson photos show from the device', imgs.length >= 2 && imgs.every(([, w]) => w > 0), JSON.stringify(imgs.map(([u, w]) => w + ' ' + u.slice(-40))));
    await press(tab(p, /^Video/)); await p.waitForTimeout(1500);
    const vids = await p.evaluate(() => [...document.querySelectorAll('main video')].map((v) => v.currentSrc || v.src));
    ok('b5 the lesson videos are on the device', vids.length >= 1 && vids.every((u) => state.uniq.includes(u)), JSON.stringify(vids));
    await p.evaluate(async () => { const v = document.querySelector('main video'); v.muted = true; await v.play(); });
    await p.waitForTimeout(7000);
    const vt = await p.evaluate(() => { const v = document.querySelector('main video'); return [v.currentTime, v.paused, v.error && v.error.code]; });
    await p.evaluate(() => document.querySelector('main video').pause()); await p.waitForTimeout(1000);
    ok('b6 the video plays offline (watched ~7 s)', vt[0] > 4 && !vt[2], JSON.stringify(vt));
    state.watched = Math.floor(vt[0]); keep();
    await press(tab(p, /^Quiz/)); await p.waitForTimeout(1000);
    // answer every question right (the answers come from the lesson's own content), one question at a time
    const C = JSON.parse(fs.readFileSync(path.join(SITE, 'content', 'hng.json'), 'utf8'));
    const QS = C.courses.flatMap((c) => c.lessons).find((l) => l.id === LESSON).q;
    let asked = 0;
    for (let i = 0; i < 3 * QS.length + 2; i++) {
      const rg = p.locator('main [role=radiogroup]').first();
      if (await rg.count() && !(await rg.locator('[role=radio][aria-checked=true]').count())) {
        const txt = await p.locator('main').innerText(); const q = QS.find((x) => txt.includes(x[0])) || QS[asked];
        const opt = rg.locator('[role=radio]', { hasText: q[1][q[2]] }).first();
        await press((await opt.count()) ? opt : rg.locator('[role=radio]').first()); asked++;
      }
      const pb = p.locator('main button.btn.primary:not([disabled])').last();
      if (!(await pb.count()) || /Dobara|again|फिर/i.test(await pb.innerText())) break;
      await press(pb); await p.waitForTimeout(500);
    }
    const score = await p.locator('main').innerText();
    ok('b7 quiz answered offline (' + asked + ' questions, all right)', asked === QS.length && new RegExp(`${QS.length} / ${QS.length}`).test(score), (score.match(/\d+ \/ \d+[^\n]*/) || [''])[0]);
    const mc = p.locator('main header button', { hasText: /complete|पूरा|poora/i }).first();
    if (await mc.isVisible().catch(() => false)) await mc.click();
    await p.waitForTimeout(1500);
    // the time-on-LMS counter sends what it counted when the page goes to the background (as when the app is left)
    await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
    await p.waitForTimeout(1500);
    await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true }); });
    const q = await queue(p), kinds = [...new Set(q.map((i) => i.a))].sort();
    ok('b8 progress, quiz, watch time and time-on-LMS are saved on the device', ['act.ping', 'progress.save', 'watch.save'].every((k) => kinds.includes(k)), JSON.stringify(q.map((i) => [i.a, i.body.sec || i.body.add || Object.keys(i.body.quiz || {}).join()])));
    const pq = q.find((i) => i.a === 'progress.save');
    ok('b9 the saved progress has the quiz score and the lesson done', pq && pq.body.quiz && pq.body.quiz[LESSON] && pq.body.done && pq.body.done[LESSON], pq && JSON.stringify(pq.body).slice(0, 300));
    const now = (await db(ACC.stu.u))[0];
    ok('b10 nothing reached the server while offline', JSON.stringify(now.watch) === JSON.stringify(state.base.watch) && !(now.progress && now.progress.quiz && now.progress.quiz[LESSON]));
    ok('b11 no request left the device while offline (only blocked tries)', emu.net.every((x) => x.startsWith('X ')), emu.net.filter((x) => !x.startsWith('X ')).join(' / '));
    state.queued = q.map((i) => ({ a: i.a, op: i.op, body: i.body })); keep();
    await p.screenshot({ path: path.join(SHOTS, 'b-lesson-offline.png') });
    ok('b12 no page errors', !p.errs.length, p.errs.join(' / '));
    await ctx.close();
  }
  if (PARTS.includes('c')) {
    const { ctx, emu, p } = await open('stu', { online: false });
    // the page's own live minute counter is kept at zero here (page "in the background"), so the server's day total
    // changes only by what was saved offline
    await p.addInitScript(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); });
    await p.goto(LMS + '#/lesson/' + LESSON, { waitUntil: 'load' }); await p.waitForTimeout(2500);
    const n0 = (await p.evaluate(() => DuetApp._state())).pending;
    state.base = (await db(ACC.stu.u))[0];                                   // the server just before the internet comes back
    emu.drop = /school\.php\?a=watch\.save/;                      // the server does it, the phone never hears back
    await emu.setOnline(true);
    const sent = await waitFor(async () => (await p.evaluate(() => DuetApp._state())).pending === 0, 60000, 500);
    ok('c1 internet back: the saved work is sent (' + n0 + ' items) – even with one answer lost on the way', sent && emu.net.some((x) => x.startsWith('LOST')), emu.net.filter((x) => /api\//.test(x)).join(' / '));
    const after = (await db(ACC.stu.u))[0];
    const wk = Object.keys(after.watch || {}).find((k) => k.startsWith(LESSON + '|'));
    const base = (state.base.watch && state.base.watch[wk] && state.base.watch[wk].s) || 0;
    const ws = wk ? after.watch[wk].s - base : 0;
    ok('c2 video watch time reached the server exactly once', wk && ws >= state.watched - 2 && ws <= state.watched + 2, `${ws} s on the server, ${state.watched} s watched`);
    const day = new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
    const actS = ((after.act && after.act.d && after.act.d[day]) || 0) - ((state.base.act && state.base.act.d && state.base.act.d[day]) || 0);
    const qsec = state.queued.filter((i) => i.a === 'act.ping').reduce((x, i) => x + i.body.sec, 0);
    ok('c3 time on the LMS reached the server for the right day, once', actS === qsec && qsec > 0, `${actS} s added for ${day}, ${qsec} s saved offline`);
    ok('c4 progress on the server has the quiz score and the lesson done', after.progress && after.progress.quiz[LESSON] && after.progress.done[LESSON], JSON.stringify(after.progress && after.progress.quiz[LESSON]));
    // the same requests once more (a second phone answer, a retry storm): the server says "done already"
    const cookie = (await ctx.cookies()).filter((c) => c.domain === 'duetpower.in').map((c) => c.name + '=' + c.value).join('; ');
    const csrf = (await (await fetchLocal('/lms/api/index.php?a=me', '{}', { cookie })).json()).csrf;
    const replies = [];
    for (const i of emu.ops) replies.push(await (await fetchLocal(`/lms/api/${i.a === 'progress.save' ? 'index' : 'school'}.php?a=${i.a}`, i.body, { cookie, 'x-csrf': csrf, 'x-duet-op': i.op })).json());
    const again = (await db(ACC.stu.u))[0];
    ok('c5 sending every request again changes nothing (' + emu.ops.length + ' requests answered "dup")', emu.ops.length >= 2 && replies.every((r) => r.dup) && JSON.stringify(again.watch) === JSON.stringify(after.watch) && JSON.stringify(again.act.d) === JSON.stringify(after.act.d), JSON.stringify(replies));
    const bar = await p.locator('#duet-bar').isVisible();
    ok('c6 the bar goes away when everything is sent', !bar);
    ok('c7 no page errors', !p.errs.length, p.errs.join(' / '));
    await ctx.close();
  }
  if (PARTS.includes('d')) {
    for (const d of ['shared', 'store-shared']) fs.rmSync(path.join(W, d), { recursive: true, force: true });   // a new device
    const { ctx, emu, p } = await open('shared');
    // pop-ups of a new person: the class question (answered: class 6) and the teacher-checked note
    const dismiss = async () => { for (const s of ['.ds-modal [data-k="6"]', '.ds-modal [data-later]', '#ds-toast [data-x]']) if (await p.locator(s).first().isVisible().catch(() => false)) { await p.locator(s).first().click().catch(() => {}); await p.waitForTimeout(400); } };
    const who = async (name) => { await p.locator('#who-n').fill(name); await p.locator('form button.btn.lg').first().click(); await p.locator('form button[type=submit]').click(); await p.waitForTimeout(4000); await dismiss(); };
    const signOut = async () => { await p.locator('header button[aria-haspopup=menu]').last().click(); await p.waitForTimeout(400); await p.locator('[role=menuitem]', { hasText: /Log ?out|लॉग आउट/i }).first().click(); };
    await signIn(p, ACC.school);
    ok('d0 the shared school login asks "who are you?"', await p.locator('#who-n').isVisible());
    const RIYA = 'Riya ' + Math.random().toString(36).slice(2, 7), KABIR = 'Kabir ' + Math.random().toString(36).slice(2, 7);   // new people every run
    await who(RIYA);
    const st1 = await p.evaluate(() => DuetApp._state());
    ok('d1 after name + role the person (a student) is signed in', st1.uid && st1.role === 'student', JSON.stringify(st1));
    await p.goto(LMS + '#/lesson/act-bo'); await p.waitForTimeout(2500); await dismiss();
    await emu.setOnline(false); await p.waitForTimeout(500);
    await press(p.locator('main header button', { hasText: /complete|पूरा|poora/i }).first()); await p.waitForTimeout(1500);
    const q2 = await queue(p);
    ok('d2 offline work by this person is saved on the device', q2.some((i) => i.a === 'progress.save' && i.body.done['act-bo']), JSON.stringify(q2.map((i) => [i.a, i.body])));
    // sign out while offline with unsent work: asked first; "Stay signed in" keeps everything
    await signOut(); await p.waitForTimeout(1000);
    const asked = await p.locator('#duet-ask').isVisible().catch(() => false);
    ok('d3 signing out with unsent work asks first', asked, asked ? (await p.locator('#duet-ask').innerText()).replace(/\n/g, ' | ') : '');
    if (asked) await p.locator('#duet-ask [data-v="0"]').click();
    await p.waitForTimeout(2500);
    const st2 = await p.evaluate(() => DuetApp._state());
    ok('d4 "Stay signed in" keeps the person and the unsent work', st2.uid === st1.uid && st2.pending >= 1, JSON.stringify(st2));
    await emu.setOnline(true);
    const flushed = await waitFor(async () => (await p.evaluate(() => DuetApp._state())).pending === 0, 30000, 500);
    if (process.env.DEBUG) console.log('flushed', flushed, JSON.stringify(await p.evaluate(() => DuetApp._state())), JSON.stringify(await queue(p)));
    const sv = (await db(RIYA)).find((u) => u.role === 'student');
    ok('d5 back online: the work reaches the server under this person', sv && sv.progress && sv.progress.done && sv.progress.done['act-bo'], JSON.stringify(await db(RIYA)) + ' ' + emu.net.filter((x) => /api\//.test(x)).join(' / '));
    await p.evaluate(() => { localStorage.setItem('duetlms.play.act-bo', 'print(1)'); sessionStorage.setItem('duetlms.ai.act-bo', '[]'); });
    ok('d5b before sign-out the device holds this person\'s copies', (await idbKeys(p)).some((k) => String(k).includes('|' + st1.uid + '|')) && (await p.evaluate((u) => Object.keys(localStorage).some((k) => k.endsWith('.' + u)), st1.uid)));
    await signOut(); await p.waitForTimeout(3000);
    const keys = await idbKeys(p), ls = await p.evaluate(() => Object.keys(localStorage)), ss = await p.evaluate(() => Object.keys(sessionStorage)), q = await queue(p);
    ok('d6 sign-out wipes this person\'s copies, saved work, progress copy, lesson code and AI chat from the device, and the app\'s own copies (camera photos: "wipe")', !keys.some((k) => String(k).includes('|' + st1.uid + '|') || k === 'klass|' + st1.uid) && !q.some((i) => i.uid === st1.uid) && !ls.some((k) => k.includes(st1.uid) || k.startsWith('duetlms.play.')) && !ss.some((k) => k.startsWith('duetlms.ai.')) && emu.calls.some((c) => c.cmd === 'wipe'), JSON.stringify({ keys, ls }));
    const st3 = await p.evaluate(() => DuetApp._state());
    ok('d7 the shared device goes back to the school login ("who are you?")', st3.role === 'general' && await p.locator('#who-n').isVisible(), JSON.stringify(st3));
    // offline sign-out: signed out on the device at once, and on the server as soon as there is internet
    await who(KABIR);
    const k1 = await p.evaluate(() => DuetApp._state());
    await emu.setOnline(false); await p.waitForTimeout(300);
    await signOut(); await p.waitForTimeout(3000);
    const k2 = await p.evaluate(() => DuetApp._state());
    ok('d8 offline sign-out signs the person out on the device (back to "who are you?")', k1.role === 'student' && k2.uid !== k1.uid && await p.locator('#who-n').isVisible(), JSON.stringify([k1, k2]));
    await emu.setOnline(true); await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(4000);
    const k3 = await p.evaluate(() => DuetApp._state());
    ok('d9 …and on the server once online (the person does not come back)', k3.uid !== k1.uid && k3.role === 'general' && emu.net.some((x) => /a=logout/.test(x)), JSON.stringify(k3) + ' ' + emu.net.filter((x) => /api\/|---/.test(x)).slice(-16).join(' / '));
    if (process.env.DEBUG) console.log(emu.net.filter((x) => /api\/|---/.test(x)).slice(-14).join('\n'));
    await p.screenshot({ path: path.join(SHOTS, 'd-who-after-signout.png') });
    ok('d10 no page errors', !p.errs.length, p.errs.join(' / '));
    await ctx.close();
  }
  if (PARTS.includes('e')) {
    for (const d of ['tea', 'store-tea']) fs.rmSync(path.join(W, d), { recursive: true, force: true });
    const { ctx, emu, p } = await open('tea', { vp: { width: 1920, height: 1080 } });
    await signIn(p, ACC.tea);
    await p.goto(LMS + '#/course/elec'); await p.waitForSelector('#duet-dl', { timeout: 15000 }); await p.waitForTimeout(1000);
    // remote control: arrows move the focus between things that can be pressed
    await p.evaluate(() => document.activeElement && document.activeElement.blur());
    const seen = new Set();
    for (const k of ['ArrowDown', 'ArrowDown', 'ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp']) { await p.keyboard.press(k); seen.add(await p.evaluate(() => document.activeElement ? document.activeElement.tagName + ':' + (document.activeElement.textContent || '').trim().slice(0, 20) : '')); }
    ok('e1 remote control arrows move the focus (focus ring on)', seen.size >= 3 && await p.evaluate(() => document.documentElement.classList.contains('duet-dpad')), [...seen].join(' / '));
    await p.keyboard.press('Escape');
    await p.screenshot({ path: path.join(SHOTS, 'e-panel-1920-course.png') });
    // Android back: the Downloads panel closes first, then the page's own history
    await p.locator('#duet-fab').click(); await p.waitForSelector('#duet-panel');
    await p.screenshot({ path: path.join(SHOTS, 'e-panel-1920-downloads.png') });
    const b1 = await p.evaluate(() => DuetApp.back()), b2 = await p.evaluate(() => DuetApp.back());
    ok('e2 Android back closes the Downloads panel first, then lets the page go back', b1 === true && b2 === false && !(await p.locator('#duet-panel').count()));
    // Wi-Fi only on mobile data: waits, and "use mobile data this time" goes on
    emu.unmetered = false; await emu.setOnline(true, false);
    await p.locator('#duet-dl button[data-k=get]').click();
    const waits = await waitFor(async () => /Wi-Fi|वाई-फ़ाई/.test(await p.locator('#duet-dl').innerText()), 15000);
    ok('e3 on mobile data with "Wi-Fi only", the download waits for Wi-Fi', waits, (await p.locator('#duet-dl').innerText()).replace(/\n/g, ' | '));
    if (await p.locator('#duet-dl button[data-k=data]').isVisible().catch(() => false)) await p.locator('#duet-dl button[data-k=data]').click();
    const went = await waitFor(async () => (await p.locator('#duet-dl button[data-k=del]').count()) > 0, 90000, 500);
    ok('e4 "Use mobile data this time" downloads the course', went);
    await emu.setOnline(true, true);
    // settings in the panel: Wi-Fi only and text size go to the app
    await p.locator('#duet-fab').click(); await p.waitForSelector('#duet-panel');
    await p.locator('#duet-panel [data-k=wifi]').click(); await p.locator('#duet-panel [data-k=zoom][data-z="130"]').click(); await p.waitForTimeout(500);
    ok('e5 Wi-Fi only and big text are saved by the app', emu.wifiOnly === false && emu.zoom === 130, JSON.stringify(emu.calls.filter((c) => c.cmd === 'set')));
    // Build 12: the app's toasts and the "hand in" chooser title follow the LMS language, Hinglish too (words from duet-app.js)
    const wSets = () => emu.calls.filter((c) => c.cmd === 'set' && c.a.words);
    const w0 = wSets().pop();
    await p.evaluate(() => { localStorage.setItem('duetlms.lang', 'hng'); document.documentElement.setAttribute('lang', 'en-IN'); });
    const gotHng = await waitFor(async () => { const w = wSets().pop(); return !!w && w.a.lang === 'hng'; }, 5000, 100);
    const w1 = wSets().pop();
    await p.evaluate(() => { localStorage.setItem('duetlms.lang', 'hi'); document.documentElement.setAttribute('lang', 'hi'); });
    await waitFor(async () => { const w = wSets().pop(); return !!w && w.a.lang === 'hi'; }, 5000, 100);
    const w2 = wSets().pop();
    await p.evaluate(() => { localStorage.setItem('duetlms.lang', 'en'); document.documentElement.setAttribute('lang', 'en'); });
    await waitFor(async () => { const w = wSets().pop(); return !!w && w.a.lang === 'en'; }, 5000, 100);
    ok('e5b [Build 12] the app gets its toast and chooser words in the LMS language: on start, then Hinglish, हिन्दी and English when the LMS switches',
      !!w0 && gotHng && /dabao/.test(w1.a.words.nBack) && /jama karo/i.test(w1.a.words.nChoose) && /जमा करें/.test(w2.a.words.nChoose) && /Hand in a photo/.test(wSets().pop().a.words.nChoose) && Object.keys(w1.a.words).length === 9 && /minute mein class/i.test(w1.a.words.nRemClass),   // Build 24: + the 3 reminder words
      JSON.stringify([w1 && w1.a, w2 && w2.a.words.nChoose]));
    // delete the course's downloads from the panel
    const nBefore = Object.keys(emu.idx.files).length;
    await p.locator('#duet-panel [data-k=delc]').first().click(); await p.locator('#duet-ask [data-v="1"]').click(); await p.waitForTimeout(1500);
    ok('e6 deleting a course frees its files', Object.keys(emu.idx.files).length < nBefore, `${nBefore} → ${Object.keys(emu.idx.files).length}`);
    await p.evaluate(() => DuetApp.back());
    // the class report: "Download for Excel" saves a CSV in Downloads; "Print / save as PDF" goes to Android printing
    await p.evaluate(() => { location.hash = '#/teacher'; }); await p.waitForTimeout(2000);
    // the report opens from the Teacher Panel's button (Build 11 named it Class Pulse; [data-ds-btn] in every language)
    const rep = p.locator('[data-ds-btn]').first();
    if (await rep.isVisible().catch(() => false)) { await rep.click(); await p.waitForTimeout(2500); }
    const csvBtn = p.locator('[data-act=csv]').first();
    if (await csvBtn.isVisible().catch(() => false)) { await csvBtn.click(); await p.waitForTimeout(2000); }
    const sv = emu.calls.find((c) => c.cmd === 'save');
    ok('e7 the class report (CSV for Excel) is saved to the device', sv && /\.csv$/.test(sv.a.name) && Buffer.from(sv.data, 'base64').toString('utf8').length > 10, sv && sv.a.name);
    const pr = p.locator('[data-act=print]').first(); if (await pr.isVisible().catch(() => false)) { await pr.click(); await p.waitForTimeout(500); }
    ok('e8 "Print / save as PDF" uses Android printing', emu.calls.some((c) => c.cmd === 'print'));
    await p.evaluate(() => DuetApp.back()); await p.waitForTimeout(500);
    // links out: the Robotics Lab opens in its app or the browser, never inside the LMS page
    await p.goto(LMS + '#/lesson/kc-arm-01'); await p.waitForTimeout(2000);
    // the lesson's lab tab (Build 11/12: "Test on the 360 bench" / "360 बेंच पर आज़माएँ" / "360 bench par aazmao")
    const labTab = p.locator('main nav button.subtab', { hasText: /virtual|360/i }).first(); if (await labTab.isVisible().catch(() => false)) await labTab.click();
    await p.waitForTimeout(800);
    const lab = p.locator('main a[href*="robotics/lab"]').first();
    if (await lab.isVisible().catch(() => false)) await lab.click();
    await p.waitForTimeout(800);
    const op = emu.calls.find((c) => c.cmd === 'open');
    ok('e9 a Robotics Lab 360 link goes to the app (installed app, else the browser) and the LMS stays open', op && /duetpower\.in\/robotics\/lab\/\?lesson=/.test(op.a.url) && /#\/lesson\/kc-arm-01/.test(p.url()), op && op.a.url);
    // a page of another site in a frame (as a YouTube or Sketchfab player is) sees the bridge object (Android puts it in
    // every frame) but has no key: whatever it asks is refused
    emu.pagesOut = { 'https://www.youtube.com/embed/b8test': '<script>let r = "no parent key"; try { r = String(parent.__duetKey); } catch (e) {} ' +
      'window.__infoSeen = DuetNative.info("") + "|" + DuetNative.info("guess") + "|" + DuetNative.info(r); ' +
      'window.__duetPost("", "z1", "save", JSON.stringify({ name: "x.bat", b64: "QUJD" })); window.__duetPost("guess", "z2", "del", JSON.stringify({ ids: ["L:elec-ohm"] })); window.__duetPost(r, "z3", "open", JSON.stringify({ url: "https://evil.example/" }));</script>' };
    const saves = emu.calls.length;
    await p.evaluate(() => { const f = document.createElement('iframe'); f.src = 'https://www.youtube.com/embed/b8test'; document.body.appendChild(f); });
    await p.waitForTimeout(2000);
    const fr = p.frames().find((f) => /youtube\.com\/embed\/b8test/.test(f.url()));
    const infoSeen = fr ? await fr.evaluate(() => window.__infoSeen).catch(() => "x") : "no frame";
    ok('e12 a page of another site in a frame cannot use the app bridge (no key: refused) and [#17] learns nothing from info()', emu.refused >= 3 && emu.calls.length === saves && infoSeen === "{}|{}|{}", `${emu.refused} refused, ${emu.calls.length - saves} done, info: ${infoSeen}`);
    ok('e10 no page errors', !p.errs.length, p.errs.join(' / '));
    await ctx.close();
    // a phone: the bar and the download box fit
    const ph = await open('stu', { vp: { width: 390, height: 844 }, mobile: true, online: false });
    await ph.p.goto(LMS + '#/course/' + COURSE, { waitUntil: 'load' }); await ph.p.waitForTimeout(3000);
    const fit = await ph.p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
    await ph.p.screenshot({ path: path.join(SHOTS, 'e-phone-390-course-offline.png') });
    ok('e11 phone (390 px): no sideways scrolling with the offline bar and download box', fit);
    await ph.ctx.close();
  }
  const api = (p, ep, a, body) => p.evaluate(([e, x, b]) => fetch('api/' + e + '.php?a=' + x, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CSRF': 'page' }, body: JSON.stringify(b) }).then((r) => r.json()).catch((er) => ({ err: String(er) })), [ep, a, body]);
  if (PARTS.includes('f')) {
    const { ctx, emu, p } = await open('stu');
    // the page's own minute counter is kept at zero (page "in the background"): only the work below is counted
    await p.addInitScript(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); });
    await p.goto(LMS + '#/course/' + COURSE, { waitUntil: 'load' }); await p.waitForTimeout(2500);
    await waitFor(async () => (await p.evaluate(() => DuetApp._state())).pending === 0, 30000, 500);
    const day = new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10), WK = 'f-les|f.mp4';
    const base = (await db(ACC.stu.u))[0], o0 = (base.act && base.act.o && base.act.o[day]) || 0, w0 = (base.watch && base.watch[WK] && base.watch[WK].s) || 0;
    await emu.setOnline(false); await p.waitForTimeout(300);
    await api(p, 'index', 'progress.save', { done: { 'f-l1': 1 }, quiz: {}, last: 'f-l1' });
    await api(p, 'school', 'watch.save', { lesson: 'f-les', vid: '/v/f.mp4', dur: 100, add: 30, pct: 30 });
    await api(p, 'school', 'act.ping', { sec: 60 });
    const q0 = await queue(p); const opP = (q0.find((i) => i.a === 'progress.save') || {}).op;
    // round 1: the answer to progress.save is lost (the server did it); the phone is offline again at once
    emu.drop = /index\.php\?a=progress\.save/;
    await emu.setOnline(true);
    await waitFor(async () => emu.net.some((x) => x.startsWith('LOST')), 20000, 100);
    emu.online = false; await emu.setOnline(false);
    await waitFor(async () => !(await p.evaluate(() => DuetApp._state())).flushing, 20000, 200);
    const q1 = await queue(p), p1 = q1.find((i) => i.a === 'progress.save');
    ok('f1 [#1] a write whose answer was lost stays, marked "tried", with its request id', p1 && p1.tried === true && p1.op === opP, JSON.stringify(q1.map((i) => [i.a, i.op.slice(0, 6), i.tried])));
    // new offline work: the next lesson done, more video watched
    await api(p, 'index', 'progress.save', { done: { 'f-l1': 1, 'f-l2': 1 }, quiz: {}, last: 'f-l2' });
    const q2 = await queue(p), p2 = q2.find((i) => i.a === 'progress.save');
    ok('f2 [#1] new progress after that goes out under a NEW request id (the old one is spent on the server)', p2 && p2.op !== opP && !p2.tried && p2.body.done['f-l2'] && q2.filter((i) => i.a === 'progress.save').length === 1, JSON.stringify(q2.map((i) => [i.a, i.op.slice(0, 6), i.tried])));
    // round 2: progress goes through, the answer to watch.save is lost; then 25 s more watched offline
    const opW = (q2.find((i) => i.a === 'watch.save') || {}).op;
    emu.drop = /school\.php\?a=watch\.save/; emu.net.length = 0;
    await emu.setOnline(true);
    await waitFor(async () => emu.net.some((x) => x.startsWith('LOST')), 20000, 100);
    emu.online = false; await emu.setOnline(false);
    await waitFor(async () => !(await p.evaluate(() => DuetApp._state())).flushing, 20000, 200);
    await api(p, 'school', 'watch.save', { lesson: 'f-les', vid: '/v/f.mp4', dur: 100, add: 25, pct: 55 });
    const q3 = await queue(p), ws = q3.filter((i) => i.a === 'watch.save');
    ok('f3 [#1] watch time after a lost answer is never added to the "tried" item: a new item with a new id', ws.length === 2 && ws.some((i) => i.op === opW && i.tried && i.body.add === 30) && ws.some((i) => i.op !== opW && !i.tried && i.body.add === 25), JSON.stringify(ws.map((i) => [i.op.slice(0, 6), i.tried, i.body.add])));
    await emu.setOnline(true);
    const sent = await waitFor(async () => (await p.evaluate(() => DuetApp._state())).pending === 0, 40000, 500);
    const after = (await db(ACC.stu.u))[0];
    const wdiff = ((after.watch && after.watch[WK] && after.watch[WK].s) || 0) - w0, odiff = ((after.act && after.act.o && after.act.o[day]) || 0) - o0;
    ok('f4 [#1] everything reached the server exactly once: both lessons done, 30 + 25 s of video, 60 s offline time', sent && after.progress.done['f-l1'] && after.progress.done['f-l2'] && wdiff === 55 && odiff === 60, JSON.stringify({ sent, wdiff, odiff, done: Object.keys(after.progress.done).filter((k) => k.startsWith('f-')) }));
    // #9: lie-fi – the server never answers; the app gives up after 15 s and Retry / Sync now work again
    await emu.setOnline(false); await p.waitForTimeout(300);
    await api(p, 'school', 'act.ping', { sec: 30 });
    emu.hang = /api\/index\.php\?a=me/; emu.net.length = 0;
    await emu.setOnline(true);
    await waitFor(async () => emu.net.some((x) => x.startsWith('HANG')), 15000, 100);
    const t1 = Date.now();
    const gaveUp = await waitFor(async () => !(await p.evaluate(() => DuetApp._state())).flushing, 30000, 250);
    const waited = Date.now() - t1, stH = await p.evaluate(() => DuetApp._state());
    ok('f5 [#9] a request that never answers gives up after about 15 s (sending is not locked), the work stays saved', gaveUp && waited < 20000 && stH.pending === 1, `${waited} ms, ${JSON.stringify(stH)}`);
    emu.hang = null;
    await p.evaluate(() => DuetApp._flush());
    const again = await waitFor(async () => (await p.evaluate(() => DuetApp._state())).pending === 0, 45000, 300);
    ok('f6 [#9] when the server answers again, "Sync now" sends it', again);
    ok('f7 no page errors', !p.errs.length, p.errs.join(' / '));
    await ctx.close();
  }
  if (PARTS.includes('g')) {
    for (const d of ['shared2', 'store-shared2']) fs.rmSync(path.join(W, d), { recursive: true, force: true });
    let { ctx, emu, p } = await open('shared2');
    const dismiss = async () => { for (const s of ['.ds-modal [data-k="6"]', '.ds-modal [data-later]', '#ds-toast [data-x]']) if (await p.locator(s).first().isVisible().catch(() => false)) { await p.locator(s).first().click().catch(() => {}); await p.waitForTimeout(400); } };
    const who = async (name) => { await p.locator('#who-n').fill(name); await p.locator('form button.btn.lg').first().click(); await p.locator('form button[type=submit]').click(); await p.waitForTimeout(4000); await dismiss(); };
    const signOut = async () => { await p.locator('header button[aria-haspopup=menu]').last().click(); await p.waitForTimeout(400); await p.locator('[role=menuitem]', { hasText: /Log ?out|लॉग आउट/i }).first().click(); };
    await signIn(p, ACC.school);
    const A1 = 'Meera ' + Math.random().toString(36).slice(2, 7);
    await who(A1);
    const sA = await p.evaluate(() => DuetApp._state());
    // the network drops just after the server's "signed out" answer, before the page asks who is signed in now
    emu.afterLogout = true;
    const fwd = emu.forward.bind(emu);
    emu.forward = async (r, url) => { const out = await fwd(r, url); if (emu.afterLogout && /a=logout/.test(url)) { emu.afterLogout = false; emu.online = false; emu.net.push('--- dropped after logout'); } return out; };
    await signOut(); await p.waitForTimeout(2500);
    await ctx.close();                                                   // the app is closed
    ({ ctx, emu, p } = await open('shared2', { online: false }));         // the next child opens it, no internet
    await p.goto(LMS, { waitUntil: 'load' }); await p.waitForTimeout(3500);
    const sB = await p.evaluate(() => DuetApp._state());
    ok('g1 [#2] shared login: signed out online, network lost before the page asked again, app closed – reopened offline it is NOT the last student (back to "who are you?")', sA.role === 'student' && sB.uid !== sA.uid && sB.role === 'general' && await p.locator('#who-n').isVisible().catch(() => false), JSON.stringify([sA, sB]));
    await p.screenshot({ path: path.join(SHOTS, 'g-reopened-offline.png') });
    // #4: offline sign-out, then the next person signs in as soon as the internet is back (no reload)
    await emu.setOnline(true); await p.waitForTimeout(1500);
    const B1 = 'Arjun ' + Math.random().toString(36).slice(2, 7), C1 = 'Sara ' + Math.random().toString(36).slice(2, 7);
    await who(B1);
    const sC = await p.evaluate(() => DuetApp._state());
    await emu.setOnline(false); await p.waitForTimeout(300);
    await signOut(); await p.waitForTimeout(2500);
    const sD = await p.evaluate(() => DuetApp._state());
    emu.net.length = 0;
    await emu.setOnline(true); await p.waitForTimeout(800);
    await who(C1);
    const sE = await p.evaluate(() => DuetApp._state()), log = emu.net.filter((x) => /api\//.test(x));
    ok('g2 [#4] offline sign-out, internet back, the next person signs in at once: the server is told, the new token taken, no "session expired" (401) on the way',
      sC.role === 'student' && sD.role === 'general' && sE.role === 'student' && sE.uid !== sC.uid && log.some((x) => /^200 .*a=logout/.test(x)) && log.some((x) => /^200 .*a=profile\.enter/.test(x)) && !log.some((x) => /^401 /.test(x)), JSON.stringify([sC.role, sD.role, sE.role]) + ' ' + log.join(' / '));
    const who3 = (await db(C1)).find((u) => u.role === 'student');
    ok('g3 [#4] the new person exists on the server under their own name', !!who3 && who3.id === sE.uid, JSON.stringify(who3));
    ok('g4 no page errors', !p.errs.length, p.errs.join(' / '));
    await ctx.close();
  }
  if (PARTS.includes('h')) {
    // #16: the privacy policy on the sign-in screen
    for (const d of ['anon', 'store-anon']) fs.rmSync(path.join(W, d), { recursive: true, force: true });
    const an = await open('anon');
    await an.p.goto(LMS, { waitUntil: 'networkidle' }); await an.p.waitForTimeout(1500);
    const pv = an.p.locator('#duet-priv');
    const pvOn = await pv.isVisible().catch(() => false), pvT = pvOn ? await pv.innerText() : '';
    // real-phone check: the page can scroll above the floating link, so it never covers the last card or button
    const room = await an.p.evaluate(() => ({ on: document.body.classList.contains('duet-float-on'), pad: parseFloat(getComputedStyle(document.body).paddingBottom) || 0, h: (document.getElementById('duet-priv') || {}).offsetHeight || 0 }));
    if (pvOn) await pv.click(); await an.p.waitForTimeout(500);
    ok('h1b [phone] the page has room under the floating Privacy Policy link (nothing is covered at the end of the page)', room.on && room.pad >= room.h + 16, JSON.stringify(room));
    ok('h1 [#16] the sign-in screen shows a Privacy Policy link; it opens the policy (DUET\'s own site: no adult check)', pvOn && /Privacy/i.test(pvT) && an.emu.calls.some((c) => c.cmd === 'open' && c.a.url === 'https://duetpower.in/lms/privacy.html') && !(await an.p.locator('#duet-ask').count()), pvT);
    await an.p.screenshot({ path: path.join(SHOTS, 'h-signin-privacy.png') });
    await an.ctx.close();
    const { ctx, emu, p } = await open('stu');
    await signIn(p, ACC.stu);
    await p.goto(LMS + '#/lesson/' + LESSON, { waitUntil: 'load' }); await p.waitForTimeout(3000);
    await p.locator('#duet-fab').click().catch(() => {}); await p.waitForTimeout(800);
    const panelPriv = await p.locator('#duet-panel [data-k=privacy]').isVisible().catch(() => false);
    await p.evaluate(() => DuetApp.back());
    ok('h2 [#16] the Downloads panel has the Privacy Policy link; signed in, the floating link is not in the way', panelPriv && !(await p.locator('#duet-priv').isVisible()));
    const room2 = await p.evaluate(() => ({ fab: (document.getElementById('duet-fab') || {}).className, on: document.body.classList.contains('duet-float-on'), pad: parseFloat(getComputedStyle(document.body).paddingBottom) || 0, h: (document.getElementById('duet-fab') || {}).offsetHeight || 0 }));
    ok('h2b [phone] with the floating Downloads button the page also has room under it (no lesson title covered)', room2.fab !== 'on' || (room2.on && room2.pad >= room2.h + 16), JSON.stringify(room2));
    // #16: leaving the app for another website – a student passes the adult check first
    const inject = (html) => p.evaluate((h) => { const d = document.createElement('div'); d.className = 't-box'; d.innerHTML = h; document.querySelector('main').prepend(d); }, html);
    await inject('<a id="t-ext" href="https://en.wikipedia.org/wiki/Robot">Robot</a> <a id="t-pdf" href="https://duetpower.in/lms/media/library/b8-guide.pdf">Guide</a>');
    const opens = () => emu.calls.filter((c) => c.cmd === 'open').length;
    let n0 = opens();
    const tap = (sel) => p.evaluate((x) => document.querySelector(x).click(), sel);
    await tap('#t-ext'); await p.waitForTimeout(500);
    const g1 = await p.locator('#duet-ask.gate').isVisible().catch(() => false);
    await p.locator('#duet-gate').fill('1'); await p.locator('#duet-ask [data-v="1"]').click(); await p.waitForTimeout(300);
    const wrongStays = await p.locator('#duet-ask.gate').isVisible().catch(() => false) && opens() === n0;
    const qtxt = await p.locator('#duet-ask [data-q]').innerText(); const m = /(\d+)\s*×\s*(\d+)/.exec(qtxt);
    await p.locator('#duet-gate').fill(String(+m[1] * +m[2])); await p.locator('#duet-ask [data-v="1"]').click(); await p.waitForTimeout(500);
    const op1 = emu.calls.filter((c) => c.cmd === 'open').pop();
    ok('h3 [#16] a student tapping a link to another website gets the adult check first; a wrong answer opens nothing, the right one opens it', g1 && wrongStays && opens() === n0 + 1 && op1.a.url === 'https://en.wikipedia.org/wiki/Robot' && /#\/lesson\//.test(p.url()), qtxt);
    await p.screenshot({ path: path.join(SHOTS, 'h-adult-check.png') });
    n0 = opens();
    await p.evaluate(() => DuetApp._out('https://www.youtube.com/watch?v=b8test'));   // as LmsActivity does for a frame's link out
    await p.waitForTimeout(400);
    const g2 = await p.locator('#duet-ask.gate').isVisible().catch(() => false);
    await p.evaluate(() => DuetApp.back()); await p.waitForTimeout(300);
    ok('h4 [#5][#16] a link out from inside a video player (handed over by the app) also asks first; Back cancels it and nothing opens', g2 && opens() === n0 && !(await p.locator('#duet-ask').count()));
    // #6: a lesson PDF link opens in the phone's viewer (the app fetches it), the LMS page stays
    await tap('#t-pdf'); await p.waitForTimeout(500);
    const ou = emu.calls.filter((c) => c.cmd === 'openUrl').pop();
    ok('h5 [#6] a lesson PDF link is opened by the app in a viewer (not the browser, not a page change)', ou && ou.a.url === 'https://duetpower.in/lms/media/library/b8-guide.pdf' && /#\/lesson\//.test(p.url()) && !emu.calls.some((c) => c.cmd === 'open' && /b8-guide/.test(c.a.url)));
    const stored = Object.keys(emu.idx.files).find((u) => u.startsWith('https://duetpower.in/lms/'));
    await emu.setOnline(false); await p.waitForTimeout(300);
    await tap('#t-pdf'); await p.waitForTimeout(600);
    const toastOff = await p.locator('#duet-toast').innerText().catch(() => '');
    let fromDevice = true;
    await p.evaluate(() => { const t = document.getElementById('duet-toast'); if (t) t.remove(); });
    if (stored) { const k = emu.calls.length; await p.evaluate((u) => DuetApp._file(u), stored); await p.waitForTimeout(500); const c = emu.calls.slice(k).find((x) => x.cmd === 'openUrl'); fromDevice = !!c && !(await p.locator('#duet-toast').innerText().catch(() => '')).includes('internet'); }
    ok('h6 [#6] offline: a PDF not on the device says it needs the internet; a downloaded lesson file opens from the device', /internet|इंटरनेट/i.test(toastOff) && fromDevice, toastOff + ' | stored: ' + (stored || 'none'));
    await emu.setOnline(true); await p.waitForTimeout(300);
    // #18 / #12: every download link – also one a script makes and clicks without adding it to the page
    let k0 = emu.calls.length;
    await p.evaluate(() => { const a = document.createElement('a'); a.href = 'https://duetpower.in/lms/media/covers/b8-test.svg'; a.download = 'b8 cover.svg'; a.click(); });
    await p.waitForTimeout(500);
    const su = emu.calls.slice(k0).find((c) => c.cmd === 'saveUrl');
    ok('h7 [#18][#12] a download link of the LMS made by a script (never on the page) is saved: the app fetches it itself (only its address crosses the bridge)', su && su.a.url === 'https://duetpower.in/lms/media/covers/b8-test.svg' && su.a.name === 'b8 cover.svg' && !emu.calls.slice(k0).some((c) => c.cmd === 'save'), JSON.stringify(su && su.a));
    k0 = emu.calls.length;
    await p.evaluate(() => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['name,score\nRiya,9\n'], { type: 'text/csv' })); a.download = 'b8.csv'; a.click(); });
    await p.waitForTimeout(800);
    const sb = emu.calls.slice(k0).find((c) => c.cmd === 'save');
    await p.evaluate(() => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([new Uint8Array(11e6)])); a.download = 'big.bin'; a.click(); });
    await p.waitForTimeout(1500);
    const bigToast = await p.locator('#duet-toast').innerText().catch(() => '');
    ok('h8 [#18][#12] a small file the page made is saved; one over 10 MB is refused in the page (never 50 MB of text through the bridge)', sb && sb.a.name === 'b8.csv' && Buffer.from(sb.data, 'base64').toString().includes('Riya') && !emu.calls.slice(k0).some((c) => c.cmd === 'save' && c.a.name === 'big.bin') && /10 MB/.test(bigToast), bigToast);
    // #13: remote control OK on a quiz option made of a <div role=radio>; a page that handles the key itself is pressed once; left/right seek in a video
    await inject('<div id="t-r" role="radio" tabindex="0" aria-checked="false" onclick="this.setAttribute(\'aria-checked\',\'true\')">Option A</div>' +
      '<div id="t-c" role="checkbox" tabindex="0" data-n="0" onclick="this.dataset.n=+this.dataset.n+1" onkeydown="if(event.key===\'Enter\'){event.preventDefault();this.click()}">Own keys</div>' +
      '<video id="t-v" controls muted width="160" height="90"></video>');
    await p.focus('#t-r'); await p.keyboard.press('Enter');
    await p.focus('#t-c'); await p.keyboard.press('Enter');
    await p.evaluate(() => { window.__arrowPrevented = null; addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') window.__arrowPrevented = e.defaultPrevented; }); });
    await p.focus('#t-v'); await p.keyboard.press('ArrowRight');
    const dp = await p.evaluate(() => ({ r: document.querySelector('#t-r').getAttribute('aria-checked'), c: document.querySelector('#t-c').dataset.n, v: document.activeElement && document.activeElement.id, prevented: window.__arrowPrevented }));
    ok('h9 [#13] remote OK presses a <div role=radio> quiz option; a page\'s own key handling is not doubled; left/right stay with a focused video (seeking)', dp.r === 'true' && dp.c === '1' && dp.v === 't-v' && dp.prevented === false, JSON.stringify(dp));
    await p.evaluate(() => document.querySelectorAll('.t-box').forEach((x) => x.remove()));
    // #15: "Download all lessons" leaves lessons already on the device alone
    await p.goto(LMS + '#/course/' + COURSE); await p.waitForTimeout(2000);
    const only = await p.evaluate(() => DuetApp._mediaOf('act-bo'));
    const others = []; for (const id of ['act-l298', 'act-relay', 'act-servo']) others.push(...await p.evaluate((i) => DuetApp._mediaOf(i), id));
    const mine = only.filter((u) => !others.includes(u));
    emu.del(['L:act-bo']); for (const u of mine) delete emu.idx.files[u]; emu.save();
    await p.reload({ waitUntil: 'load' }); await p.waitForSelector('#duet-dl button[data-k=get]', { timeout: 15000 });
    k0 = emu.calls.length;
    await p.locator('#duet-dl button[data-k=get]').click();
    await waitFor(async () => (await p.locator('#duet-dl button[data-k=del]').count()) > 0, 60000, 500);
    const dls = emu.calls.slice(k0).filter((c) => c.cmd === 'dl').map((c) => c.a.id);
    ok('h10 [#15] "Download all lessons" with 3 of 4 ready asks only for the missing one', dls.length === 1 && dls[0] === 'L:act-bo', JSON.stringify(dls));
    // #8: a full device stops the downloads at once and says so; with room again "Try again" finishes
    emu.del(['L:act-bo']); for (const u of mine) delete emu.idx.files[u]; emu.save();
    emu.free = 50 * 1024 * 1024 + 1000;
    await p.reload({ waitUntil: 'load' }); await p.waitForSelector('#duet-dl button[data-k=get]', { timeout: 15000 });
    await p.locator('#duet-dl button[data-k=get]').click();
    const full = await waitFor(async () => /space|जगह|jagah/i.test(await p.locator('#duet-dl').innerText()), 15000, 300);
    const gst = (emu.idx.groups['L:act-bo'] || {}).st;
    await p.screenshot({ path: path.join(SHOTS, 'h-no-space.png') });
    ok('h11 [#8] not enough free space: the download stops at once ("space") and the box says so with Try again', full && gst === 'space' && !emu.queue.length, (await p.locator('#duet-dl').innerText()).replace(/\n/g, ' | '));
    emu.free = 5e9;
    await p.locator('#duet-dl button[data-k=get]').click();
    const fin = await waitFor(async () => (await p.locator('#duet-dl button[data-k=del]').count()) > 0, 60000, 500);
    ok('h12 [#8] with room again, "Try again" finishes the lesson', fin && (emu.idx.groups['L:act-bo'] || {}).st === 'done');
    ok('h13 no page errors', !p.errs.length, p.errs.join(' / '));
    await ctx.close();
  }
  /* ======================= Build 24 (LMS app 2.0) ======================= */
  if (PARTS.includes('i')) {
    // reminders: worked out from what the app synced (the student's hand-ins and due dates) and from class times typed here
    const tea = await staff(ACC.tea), tomorrow = istDay(1);
    const d = await tea.post('school', 'due.set', { klass: '7', lesson: 'act-relay', date: tomorrow });
    const { ctx, emu, p } = await open('b24i', { mobile: true, vp: { width: 412, height: 915 }, lang: 'en' });
    await signIn(p, ACC.stu); await en(p);
    const h = await p.evaluate(async () => { const me = await (await fetch('api/index.php?a=me', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })).json(); const r = await fetch('api/school.php?a=sub.save', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CSRF': me.csrf }, body: JSON.stringify({ lesson: 'act-servo', note: 'My servo sweeps from 0 to 180 degrees' }) }); return [me.user.id, await r.json()]; });
    const m = await tea.post('school', 'sub.mark', { uid: h[0], lesson: 'act-servo', st: 'ok', stars: 4, cm: 'Good work' });
    ok('i0 set-up: the teacher sets a due date for tomorrow (class 7); the student hands in a lesson and the teacher checks it', d.ok && h[1].ok && m.ok, JSON.stringify([d, h[1], m]).slice(0, 300));
    await p.goto(LMS + '#/courses'); await p.waitForTimeout(1500);
    ok('i1 reminders are off until a person turns them on: no notification question, no plan', emu.permAsked === 0 && !emu.b24.rem.on && !((emu.b24.plans.p0 || {}).items || []).length);
    await p.locator('#duet-fab').click(); await p.waitForSelector('#duet-panel details[data-sec=rem]', { timeout: 10000 });
    await p.locator('#duet-panel details[data-sec=rem] summary').click();
    await p.locator('#duet-panel [data-k=remon]').click();
    const planned = await waitFor(async () => ((emu.b24.plans.p0 || {}).items || []).length >= 2, 15000);
    const pl = emu.b24.plans.p0 || { items: [] };
    const due = pl.items.find((x) => x.id === 'd:act-relay:' + tomorrow), mk = pl.items.find((x) => /^m:act-servo:\d+$/.test(x.id));
    ok('i2 turning reminders on asks for the notification permission once, then the plan reaches the app', emu.permAsked === 1 && planned && emu.b24.rem.on, JSON.stringify(pl.items.map((x) => x.id)));
    ok('i3 "Work due tomorrow": the lesson due tomorrow, at 17:00 the day before (device time), opening that lesson', due && new Date(due.at).getHours() === 17 && due.lesson === 'act-relay' && /tomorrow/i.test(due.text) && /due tomorrow/i.test(due.title), JSON.stringify(due));
    ok('i4 "Teacher checked your work" for the checked hand-in', mk && /checked/i.test(mk.text) && mk.lesson === 'act-servo', JSON.stringify(mk));
    ok('i5 a lesson already handed in is never reminded as due', !pl.items.some((x) => x.id.startsWith('d:act-servo')));
    await p.locator('#duet-panel [data-k=ttadd]').click(); await p.waitForSelector('#duet-panel [data-row="0"]');
    await p.locator('#duet-panel [data-row="0"] [data-k=ttt]').fill('10:30'); await p.locator('#duet-panel [data-row="0"] [data-k=ttn]').fill('Science');
    await p.locator('#duet-panel [data-row="0"] [data-k=ttn]').press('Tab'); await p.waitForTimeout(400);
    await p.locator('#duet-panel [data-row="0"] [data-k=ttday][data-d="6"]').click();
    await waitFor(async () => { const x = emu.b24.plans.p0; return x && x.tt.length === 1 && x.tt[0].n === 'Science' && x.tt[0].t === '10:30' && x.tt[0].days === 126; }, 8000);
    const tt = (emu.b24.plans.p0.tt || [])[0] || {};
    ok('i6 a class time (days Mon–Sat, 10:30, "Science") reaches the app for "Class starts in 10 minutes"', tt.t === '10:30' && tt.n === 'Science' && tt.days === 126, JSON.stringify(tt));
    await p.locator('#duet-panel [data-k=qfrom]').fill('22:00'); await p.locator('#duet-panel [data-k=qfrom]').press('Tab'); await p.waitForTimeout(800);
    ok('i7 quiet hours changed in the panel are kept by the app', emu.b24.rem.qFrom === 22 * 60 && emu.b24.rem.qOn, JSON.stringify(emu.b24.rem));
    await p.screenshot({ path: path.join(SHOTS, 'b24-i-reminders-en.png'), fullPage: false });
    for (const [l, hl, re, wre] of [['hi', 'hi', /कल/, /मिनट/], ['hng', 'en-IN', /kal jama/i, /minute mein class/i]]) {
      const before = (emu.b24.plans.p0 || {}).at || 0;
      await p.evaluate(([x, y]) => { localStorage.setItem('duetlms.lang', x); document.documentElement.lang = y; }, [l, hl]);
      await waitFor(async () => ((emu.b24.plans.p0 || {}).at || 0) > before, 8000);
      const dd = ((emu.b24.plans.p0 || {}).items || []).find((x) => x.id.startsWith('d:')), w = emu.calls.filter((c) => c.cmd === 'set' && c.a.words).pop();
      ok(`i8 [${l}] the reminder texts and the app's own notification words follow the LMS language`, dd && re.test(dd.text) && w && wre.test(w.a.words.nRemClass || ''), JSON.stringify([dd && dd.text, w && w.a.words.nRemClass]));
    }
    await p.evaluate(() => { localStorage.setItem('duetlms.lang', 'en'); document.documentElement.lang = 'en'; });
    // an Android 13+ phone whose person said no: the panel says so and opens the app's notification settings
    emu.perm = false; await p.locator('#duet-panel [data-k=remon]').click(); await p.waitForTimeout(300); emu.permAnswer = false; await p.locator('#duet-panel [data-k=remon]').click(); await p.waitForTimeout(800);
    const off = await p.locator('#duet-panel [data-k=remperm]').isVisible().catch(() => false);
    if (off) await p.locator('#duet-panel [data-k=remperm]').click();
    ok('i9 notifications refused: the panel says they are off and opens Android settings', off && emu.settingsOpened === 1);
    await p.evaluate(async () => { await fetch('api/index.php?a=logout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }); });
    await p.waitForTimeout(1200);
    const after = emu.b24.plans.p0 || {};
    ok('i10 signing out clears this child\'s reminders (the plan and the class times)', !(after.items || []).length && !(after.tt || []).length, JSON.stringify(after).slice(0, 200));
    ok('i11 no page errors', !p.errs.length, p.errs.join(' / '));
    await ctx.close();
  }
  if (PARTS.includes('j')) {
    // several children on one phone: own sign-in, own store, own downloads list, parent PIN, removing a child
    const { ctx, emu, p } = await open('b24j', { mobile: true, vp: { width: 412, height: 915 }, lang: 'en' });
    await signIn(p, ACC.stu); await en(p);
    await p.evaluate(() => localStorage.setItem('duetlms.b24test', 'asha-only'));
    await p.locator('#duet-fab').click(); await p.waitForSelector('#duet-panel details[data-sec=kids]');
    await p.locator('#duet-panel details[data-sec=kids] summary').click();
    await p.locator('#duet-panel [data-k=kadd]').click();
    await p.locator('#duet-ask.form input').fill('Asha'); await p.locator('#duet-ask.form button[type=submit]').click();
    await p.locator('#duet-ask.form input').fill('Bina'); await p.locator('#duet-ask.form button[type=submit]').click();
    await p.waitForSelector('#duet-ask button[data-v="1"]'); await p.screenshot({ path: path.join(SHOTS, 'b24-j-add-child-en.png') });
    await p.locator('#duet-ask button[data-v="1"]').click();
    await p.waitForTimeout(2500);
    const bina = emu.b24.list.find((x) => x.name === 'Bina');
    ok('j1 a second child is added and switched to: the app keeps Asha\'s session and starts Bina signed out', bina && emu.b24.active === bina.id && !!emu.b24.ck.p0 && await p.locator('input[type=password]').isVisible().catch(() => false), JSON.stringify(emu.profJson()));
    const ls = await p.evaluate(() => ({ live: localStorage.getItem('duetlms.b24test'), kept: localStorage.getItem('duetapp.p.p0.duetlms.b24test'), mk: localStorage.getItem('duetapp.prof') }));
    ok('j2 Asha\'s browser storage is put aside for her (never seen by Bina)', ls.live === null && ls.kept === 'asha-only' && ls.mk === bina.id, JSON.stringify(ls));
    await signIn(p, ACC.stu2); await en(p);
    const dbs = await p.evaluate(async () => (indexedDB.databases ? (await indexedDB.databases()).map((x) => x.name) : []));
    const binaMe = await p.evaluate((n) => new Promise((ok) => { const r = indexedDB.open(n); r.onsuccess = () => { const q = r.result.transaction('kv').objectStore('kv').get('me'); q.onsuccess = () => ok(q.result && q.result.user && q.result.user.username); }; r.onerror = () => ok(null); }), 'duet-app-' + bina.id);
    const ashaMe = await p.evaluate(() => new Promise((ok) => { const r = indexedDB.open('duet-app'); r.onsuccess = () => { const q = r.result.transaction('kv').objectStore('kv').get('me'); q.onsuccess = () => ok(q.result && q.result.user && q.result.user.username); }; r.onerror = () => ok(null); }));
    ok('j3 each child has their own store on the phone (Asha: duet-app, Bina: duet-app-<id>), each with their own sign-in', dbs.includes('duet-app-' + bina.id) && binaMe === ACC.stu2.u && ashaMe === ACC.stu.u, JSON.stringify([dbs, binaMe, ashaMe]));
    await p.goto(LMS + '#/course/act'); await p.waitForSelector('#duet-dl button[data-k=get]', { timeout: 15000 });
    await p.evaluate(() => DuetApp._store()); const binaL = (await p.evaluate(() => DuetApp._mediaOf('act-bo')));
    await p.evaluate(() => { const b = document.querySelector('#duet-dl'); b && b.scrollIntoView(); });
    // only one lesson for Bina (from its lesson page)
    await p.goto(LMS + '#/lesson/act-bo'); await p.waitForSelector('#duet-dl button[data-k=get]', { timeout: 15000 }); await p.locator('#duet-dl button[data-k=get]').click();
    await waitFor(async () => (emu.idx.groups['L:act-bo@' + bina.id] || {}).st === 'done', 60000, 500);
    ok('j4 Bina\'s download is in her own list ("L:act-bo@<id>"), the files once on the phone', (emu.idx.groups['L:act-bo@' + bina.id] || {}).st === 'done' && binaL.every((u) => emu.idx.files[u]), Object.keys(emu.idx.groups).join(','));
    // the parent lock
    await p.locator('#duet-fab').click(); await p.waitForSelector('#duet-panel details[data-sec=kids]');
    await p.locator('#duet-panel details[data-sec=kids] summary').click(); await p.locator('#duet-panel [data-k=lset]').click();
    const pins = p.locator('#duet-ask.form input'); await pins.nth(0).fill('2468'); await pins.nth(1).fill('2468'); await p.locator('#duet-ask.form button[type=submit]').click();
    await waitFor(async () => emu.b24.lock === '2468', 5000);
    ok('j5 a parent PIN is set (the app keeps it; LmsCore keeps only a PBKDF2 hash – JVM test)', emu.b24.lock === '2468');
    await p.locator('#duet-panel [data-k=kgo]').first().click();
    await p.waitForSelector('#duet-ask.form input[type=password]'); await p.locator('#duet-ask.form input').fill('1111'); await p.locator('#duet-ask.form button[type=submit]').click();
    await p.waitForTimeout(600);
    const reAsk = await p.locator('#duet-ask.form').innerText().catch(() => '');
    ok('j6 switching with the lock on asks for the PIN; a wrong PIN is refused and asked again', /wrong/i.test(reAsk) && emu.b24.active === bina.id, reAsk.replace(/\n/g, ' | '));
    await p.locator('#duet-ask.form input').fill('2468'); await p.locator('#duet-ask.form button[type=submit]').click();
    await p.waitForTimeout(3000);
    const state1 = await p.evaluate(() => DuetApp._state());
    ok('j7 the right PIN switches back to Asha: her session comes back (signed in, no sign-in form) and her storage too', emu.b24.active === 'p0' && state1.uid && !(await p.locator('input[type=password]').isVisible().catch(() => false)) && (await p.evaluate(() => localStorage.getItem('duetlms.b24test'))) === 'asha-only', JSON.stringify(state1));
    await p.locator('#duet-fab').click(); await p.waitForSelector('#duet-panel');
    const mine = await p.locator('#duet-panel').innerText();
    const ashaG = Object.keys(await p.evaluate(() => DuetApp._store().then((s) => s.groups)));
    ok('j8 Asha\'s Downloads list does not show Bina\'s lesson (her own list only)', !ashaG.some((x) => x.includes('@')) && !!emu.idx.groups['L:act-bo@' + bina.id], JSON.stringify(ashaG) + ' | ' + mine.slice(0, 120).replace(/\n/g, ' | '));
    await p.screenshot({ path: path.join(SHOTS, 'b24-j-children-en.png') });
    // review r1 (#2): a reminder of Bina tapped while Asha is shown – the switch is offered; a cancelled parent PIN leaves no
    // page to open later; with the PIN, Bina is shown and her reminder's lesson opens
    await p.locator('#duet-panel [data-k=close]').click().catch(() => {});
    const go = 'https://duetpower.in/lms/?go=l.act-relay';
    await emu.event('remTap', { pid: bina.id, go }); await p.waitForSelector('#duet-toast button', { timeout: 5000 });
    const tapNote = await p.locator('#duet-toast').innerText();
    await p.locator('#duet-toast button').click(); await p.waitForSelector('#duet-ask.form input[type=password]');
    await p.locator('#duet-ask.form button[data-v="0"]').click(); await p.waitForTimeout(800);
    const after0 = await p.evaluate(() => localStorage.getItem('duetapp.after'));
    ok('j11 [review r1] a reminder of another child: the switch is offered; a cancelled parent PIN keeps Asha and leaves no lesson to open later', /Bina/.test(tapNote) && after0 === null && emu.b24.active === 'p0', JSON.stringify([tapNote, after0, emu.b24.active]));
    await emu.event('remTap', { pid: bina.id, go }); await p.waitForSelector('#duet-toast button', { timeout: 5000 });
    await p.locator('#duet-toast button').click(); await p.waitForSelector('#duet-ask.form input[type=password]');
    await p.locator('#duet-ask.form input').fill('2468'); await p.locator('#duet-ask.form button[type=submit]').click();
    await waitFor(async () => emu.b24.active === bina.id && /#\/lesson\/act-relay/.test(await p.evaluate(() => location.hash).catch(() => '')), 15000, 300);
    ok('j12 [review r1] with the PIN, Bina is shown and her reminder\'s lesson opens (once: nothing kept)', emu.b24.active === bina.id && /#\/lesson\/act-relay/.test(await p.evaluate(() => location.hash)) && (await p.evaluate(() => localStorage.getItem('duetapp.after'))) === null, await p.evaluate(() => location.href));
    // remove Bina (she is shown now): remove (PIN asked once more), she is signed out and her data leaves the phone
    await p.locator('#duet-fab').click(); await p.waitForSelector('#duet-panel details[data-sec=kids]'); await p.locator('#duet-panel details[data-sec=kids] summary').click();
    await p.locator('#duet-panel [data-k=krem]').click(); await p.locator('#duet-ask button[data-v="1"]').click();
    await p.waitForSelector('#duet-ask.form input'); await p.locator('#duet-ask.form input').fill('2468'); await p.locator('#duet-ask.form button[type=submit]').click();
    await p.waitForTimeout(4000);
    const dbs2 = await p.evaluate(async () => (indexedDB.databases ? (await indexedDB.databases()).map((x) => x.name) : []));
    const left = await p.evaluate((id) => Object.keys(localStorage).filter((k) => k.startsWith('duetapp.p.' + id + '.')), bina.id);
    ok('j9 removing Bina: signed out, her session, store, storage and downloads list leave the phone; Asha is back', emu.b24.active === 'p0' && !emu.b24.list.some((x) => x.id === bina.id) && !emu.b24.ck[bina.id] && !dbs2.includes('duet-app-' + bina.id) && !left.length && !emu.idx.groups['L:act-bo@' + bina.id], JSON.stringify([emu.profJson(), dbs2, left]));
    // review r1 (#3): the page lets go of its store at once when the store is deleted (removing a child is never held up)
    const del = await p.evaluate(() => new Promise((ok) => { const r = indexedDB.deleteDatabase('duet-app'); let blocked = false; r.onblocked = () => { blocked = true; }; r.onsuccess = () => ok(blocked ? 'blocked-then-done' : 'done'); r.onerror = () => ok('error'); setTimeout(() => ok(blocked ? 'blocked' : 'timeout'), 5000); }));
    const st2 = await p.evaluate(() => DuetApp._state());
    ok('j13 [review r1] deleting a child\'s store while the page has it open is not blocked; the page goes on', del === 'done' && !!st2.uid, JSON.stringify([del, st2.uid]));
    ok('j10 no page errors', !p.errs.length, p.errs.join(' / '));
    await ctx.close();
  }
  if (PARTS.includes('k')) {
    // classroom share: the teacher's device shares a downloaded course; a student's device with no internet joins
    let teacherFiles = [];
    {
      const { ctx, emu, p } = await open('b24kt', { vp: { width: 1920, height: 1080 }, lang: 'en' });
      await signIn(p, ACC.tea); await en(p);
      await p.goto(LMS + '#/course/' + COURSE); await p.waitForSelector('#duet-dl button[data-k=get]', { timeout: 15000 });
      await p.locator('#duet-dl button[data-k=get]').click();
      await waitFor(async () => (await p.locator('#duet-dl button[data-k=del]').count()) > 0, 90000, 500);
      await p.locator('#duet-dl button[data-k=share]').click();
      await p.waitForSelector('#duet-share [data-code]', { timeout: 15000 });
      const view = await p.evaluate(() => ({ code: document.querySelector('#duet-share [data-code]').textContent, qr: (document.querySelector('#duet-share svg[data-text]') || {}).getAttribute && document.querySelector('#duet-share svg[data-text]').getAttribute('data-text'), txt: document.querySelector('#duet-share').innerText }));
      ok('k1 the teacher\'s share screen: the code, the address and a QR to our own address on duetpower.in', view.code === 'ACDE-FH34' && view.qr === 'https://duetpower.in/lms/go/?s=192.168.1.5:8765&k=ACDEFH34' && /192\.168\.1\.5:8765/.test(view.txt), JSON.stringify(view).slice(0, 300));
      const sh = emu.calls.filter((c) => c.cmd === 'share.start').pop(), stored = Object.keys(emu.idx.files);
      ok('k2 only the course\'s downloaded lesson files are offered (pictures, video, models – never a page or an SVG)', sh && sh.a.c === COURSE && sh.a.urls.length >= 10 && sh.a.urls.every((u) => stored.includes(u)), sh && sh.a.urls.length);
      teacherFiles = emu.share.urls.map((u) => ({ u, z: emu.idx.files[u].z }));
      await p.screenshot({ path: path.join(SHOTS, 'b24-k-share-teacher-panel-en.png') });
      await p.locator('#duet-share [data-k=stop]').click(); await p.waitForTimeout(500);
      ok('k3 "Stop sharing" ends it', !emu.share && !(await p.locator('#duet-share').count()));
      await ctx.close();
    }
    const { ctx, emu, p } = await open('b24ks', { mobile: true, vp: { width: 412, height: 915 }, lang: 'en' });
    await signIn(p, ACC.stu2); await en(p);
    await emu.setOnline(false); await p.waitForTimeout(500);
    emu.teacher = { host: '192.168.1.5', port: 8765, raw: 'ACDEFH34', sid: 'a1b2c3d4e5f6', c: COURSE, t: 'Actuators', files: teacherFiles };
    emu.found = [{ name: 'DUET LMS A1B2', host: '192.168.1.5', port: 8765, t: 'Actuators' }];
    // offline the bar at the bottom has the Downloads button (the floating one is hidden then)
    await p.locator('#duet-bar [data-k=panel]').click(); await p.waitForSelector('#duet-panel details[data-sec=share]');
    await p.locator('#duet-panel details[data-sec=share] summary').click(); await p.locator('#duet-panel [data-k=join]').click();
    await p.waitForSelector('#duet-share [data-k=pick]', { timeout: 10000 }); await p.locator('#duet-share [data-k=pick]').click();
    await p.locator('#duet-share [data-in=code]').fill('ACDE-FH33'); await p.locator('#duet-share [data-k=join]').click(); await p.waitForTimeout(600);
    const bad = await p.locator('#duet-share .no').innerText();
    ok('k4 the student finds the teacher\'s device; a wrong code is refused with a clear note', /does not match/i.test(bad) && (await p.locator('#duet-share [data-in=addr]').inputValue()) === '192.168.1.5:8765', bad);
    await p.locator('#duet-share [data-in=code]').fill('acde fh34'); await p.locator('#duet-share [data-k=join]').click();
    await p.waitForSelector('#duet-share [data-k=course]', { timeout: 15000 });
    await p.screenshot({ path: path.join(SHOTS, 'b24-k-share-student-en.png') });
    const all = await waitFor(async () => ['act-bo', 'act-l298', 'act-relay', 'act-servo'].every((l) => (emu.idx.groups['L:' + l] || {}).st === 'done'), 60000, 500);
    const offNet = emu.net.slice(emu.net.lastIndexOf('--- offline'));
    const lan = offNet.filter((x) => x.startsWith('LAN ')).length, out = offNet.filter((x) => /^(200|404) https:\/\/(?!duetpower\.in\/lms\/api)/.test(x)).length;
    ok('k5 joined with no internet: every lesson of the course comes from the teacher\'s device (via the share), none from the internet', all && lan >= teacherFiles.length && out === 0 && emu.calls.filter((c) => c.cmd === 'dl').every((c) => c.a.via === 'a1b2c3d4e5f6'), `${lan} LAN, ${out} internet`);
    await p.locator('#duet-share [data-k=course]').click(); await p.waitForTimeout(1500);
    ok('k6 the course shows every lesson "✓ Offline"', (await p.locator('main a[href^="#/lesson/act-"] .duet-ok').count()) >= 4);
    await p.goto(LMS + '?go=s.192.168.1.5:8765.ACDEFH34'); await p.waitForSelector('#duet-share [data-in=code]', { timeout: 10000 });
    const pre = [await p.locator('#duet-share [data-in=addr]').inputValue(), await p.locator('#duet-share [data-in=code]').inputValue(), await p.evaluate(() => location.search)];
    ok('k7 a share QR (…/lms/go/?s=…&k=…, opened by the app as …/lms/?go=s.…) opens the join screen filled in, and the address bar is cleaned', pre[0] === '192.168.1.5:8765' && pre[1] === 'ACDE-FH34' && pre[2] === '', JSON.stringify(pre));
    ok('k8 no page errors', !p.errs.length, p.errs.join(' / '));
    await ctx.close();
  }
  if (PARTS.includes('l')) {
    // sheet codes inside the app (duet-qr.js of the front end + the app)
    const { ctx, emu, p } = await open('b24l', { lang: 'en' });
    await signIn(p, ACC.stu); await en(p);
    await p.goto(LMS + '?go=l.act-relay'); await waitFor(async () => /#\/lesson\/act-relay/.test(await p.evaluate(() => location.hash)), 10000);
    ok('l1 a worksheet\'s link (…/lms/?go=l.<lesson>) opens that lesson', /#\/lesson\/act-relay/.test(await p.evaluate(() => location.hash)) && !(await p.evaluate(() => location.search)));
    const k0 = emu.calls.length;
    await p.goto(LMS + '?go=r.c_solar'); await p.waitForTimeout(2500);
    const op = emu.calls.slice(k0).find((c) => c.cmd === 'open');
    ok('l2 a lab chart\'s link opens the Robotics Lab 360 project (the app opens its own Robotics Lab 360 app when installed)', op && /^https:\/\/duetpower\.in\/robotics\/lab\/\?lesson=c_solar&lang=/.test(op.a.url), JSON.stringify(op));
    const code = await p.evaluate(() => window.DuetQr && DuetQr.showCode(DuetQr.codeOf('L:act-servo')));
    await p.locator('#duet-fab').click(); await p.waitForSelector('#duet-panel [data-k=sheet]'); await p.locator('#duet-panel [data-k=sheet]').click();
    await p.waitForSelector('#dqr-code input'); await p.locator('#dqr-code input').fill('ZZZ-ZZZ'); await p.locator('#dqr-code button[type=submit]').click(); await p.waitForTimeout(800);
    const badC = await p.locator('#dqr-code .dqr-bad').innerText();
    await p.locator('#dqr-code input').fill(code.toLowerCase()); await p.locator('#dqr-code button[type=submit]').click();
    await waitFor(async () => /#\/lesson\/act-servo/.test(await p.evaluate(() => location.hash)), 10000);
    ok('l3 the "Open a sheet code" box: an unknown code says so, a typed code (any case) opens its lesson', /No sheet|कोई शीट नहीं|koi sheet nahi/i.test(badC) && /#\/lesson\/act-servo/.test(await p.evaluate(() => location.hash)), `${code} ${badC}`);
    ok('l4 no page errors', !p.errs.length, p.errs.join(' / '));
    await ctx.close();
  }
  if (PARTS.includes('m')) {
    // screenshots of the Build 24 screens: phone, 10" tablet, 1920×1080 panel, in English, हिन्दी and Hinglish
    for (const [l, hl] of [['en', 'en'], ['hi', 'hi'], ['hng', 'en-IN']]) {
      for (const [vp, nm, mobile] of [[{ width: 412, height: 915 }, 'phone', true], [{ width: 800, height: 1280 }, 'tablet', true], [{ width: 1920, height: 1080 }, 'panel', false]]) {
        const { ctx, emu, p } = await open('b24m-' + nm, { vp, mobile, lang: l });
        emu.b24.list = [{ id: 'p0', name: 'Asha', c: 0 }, { id: 'pbina01', name: 'Bina', c: 1 }]; emu.b24.lock = '2468'; emu.b24.rem = { on: true, qOn: true, qFrom: 1260, qTo: 420 }; emu.perm = true; emu.saveB24();
        await signIn(p, ACC.stu);
        await p.evaluate(([x, y]) => { localStorage.setItem('duetlms.lang', x); document.documentElement.lang = y; }, [l, hl]);
        await p.evaluate(() => new Promise((ok) => { const r = indexedDB.open('duet-app'); r.onsuccess = () => { const t = r.result.transaction('kv', 'readwrite'); t.objectStore('kv').put([{ days: 62, t: '10:30', n: 'Science' }, { days: 20, t: '14:00', n: 'Robotics club' }], 'tt'); t.oncomplete = ok; }; }));
        await p.goto(LMS + '#/course/' + COURSE); await p.waitForTimeout(2500);
        await p.locator('#duet-fab').click(); await p.waitForSelector('#duet-panel details[data-sec=kids]');
        for (const sec of ['kids', 'rem', 'share']) await p.locator(`#duet-panel details[data-sec=${sec}] summary`).click().catch(() => {});
        await p.waitForTimeout(800);
        await p.screenshot({ path: path.join(SHOTS, `b24-m-panel-${nm}-${l}.png`) });
        await p.locator('#duet-panel [data-k=close]').click().catch(() => {});
        emu.teacher = null; emu.found = [{ name: 'DUET LMS A1B2', host: '192.168.1.5', port: 8765, t: 'Motors & Actuators' }];
        await p.goto(LMS + '?go=s.192.168.1.5:8765.ACDEFH34'); await p.waitForSelector('#duet-share [data-in=code]', { timeout: 10000 }).catch(() => {});
        await p.screenshot({ path: path.join(SHOTS, `b24-m-join-${nm}-${l}.png`) });
        ok(`m1 [${l} ${nm}] screens drawn without page errors`, !p.errs.length, p.errs.join(' / '));
        await ctx.close();
      }
    }
  }
  const n = res.filter((x) => x).length;
  console.log(`${n} passed, ${res.length - n} failed  [${PARTS.join(',')}] ${Math.round((Date.now() - t0) / 1000)}s`);
  process.exit(res.length - n ? 1 : 0);
})().catch((e) => {
  console.log('FAIL  crashed:', e.message.split('\n')[0], (e.stack || '').split('\n').find((l) => l.includes('app-e2e')) || '');
  try { if (global.__lastEmu) fs.writeFileSync(path.join(W, 'crash-net.txt'), global.__lastEmu.net.join('\n')); } catch (x) { /* only for looking into it */ }
  process.exit(2);
});

function fetchLocal(p, body, headers) {
  return new Promise((ok, no) => {
    const u = new URL(process.env.LOCAL); const b = Buffer.from(typeof body === 'string' ? body : JSON.stringify(body || {}));
    const q = http.request({ host: u.hostname, port: u.port, path: p, method: 'POST', headers: Object.assign({ 'content-type': 'application/json', 'content-length': b.length }, headers) }, (s) => { const c = []; s.on('data', (x) => c.push(x)); s.on('end', () => { const t = Buffer.concat(c).toString('utf8'); ok({ json: async () => JSON.parse(t) }); }); });
    q.on('error', no); q.write(b); q.end();
  });
}
