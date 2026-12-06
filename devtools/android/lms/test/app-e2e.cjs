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
  const ctx = await chromium.launchPersistentContext(path.join(W, profile), { viewport: o.vp || { width: 1280, height: 860 }, isMobile: !!o.mobile, hasTouch: !!o.mobile, deviceScaleFactor: 1 });
  const emu = new Emu({ appDir: SITE, appJs: process.env.APPJS, local: process.env.LOCAL, storeDir: path.join(W, 'store-' + profile), video: process.env.VIDEO, online: o.online !== false, unmetered: o.unmetered !== false });
  await emu.attach(ctx);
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

const PARTS = (process.env.PART || 'a,b,c,d,e').split(',');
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
    ok('d6 sign-out wipes this person\'s copies, saved work, progress copy, lesson code and AI chat from the device', !keys.some((k) => String(k).includes('|' + st1.uid + '|') || k === 'klass|' + st1.uid) && !q.some((i) => i.uid === st1.uid) && !ls.some((k) => k.includes(st1.uid) || k.startsWith('duetlms.play.')) && !ss.some((k) => k.startsWith('duetlms.ai.')), JSON.stringify({ keys, ls }));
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
    // delete the course's downloads from the panel
    const nBefore = Object.keys(emu.idx.files).length;
    await p.locator('#duet-panel [data-k=delc]').first().click(); await p.locator('#duet-ask [data-v="1"]').click(); await p.waitForTimeout(1500);
    ok('e6 deleting a course frees its files', Object.keys(emu.idx.files).length < nBefore, `${nBefore} → ${Object.keys(emu.idx.files).length}`);
    await p.evaluate(() => DuetApp.back());
    // the class report: "Download for Excel" saves a CSV in Downloads; "Print / save as PDF" goes to Android printing
    await p.evaluate(() => { location.hash = '#/teacher'; }); await p.waitForTimeout(2000);
    const rep = p.locator('button, a', { hasText: /School report|स्कूल रिपोर्ट|School report/i }).first();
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
    const labTab = p.locator('main nav button.subtab', { hasText: /virtual|Virtual/i }).first(); if (await labTab.isVisible().catch(() => false)) await labTab.click();
    await p.waitForTimeout(800);
    const lab = p.locator('main a[href*="robotics/lab"]').first();
    if (await lab.isVisible().catch(() => false)) await lab.click();
    await p.waitForTimeout(800);
    const op = emu.calls.find((c) => c.cmd === 'open');
    ok('e9 a Robotics Lab 360 link goes to the app (installed app, else the browser) and the LMS stays open', op && /duetpower\.in\/robotics\/lab\/\?lesson=/.test(op.a.url) && /#\/lesson\/kc-arm-01/.test(p.url()), op && op.a.url);
    // a page of another site in a frame (as a YouTube or Sketchfab player is) sees the bridge object (Android puts it in
    // every frame) but has no key: whatever it asks is refused
    emu.pagesOut = { 'https://www.youtube.com/embed/b8test': '<script>let r = "no parent key"; try { r = String(parent.__duetKey); } catch (e) {} ' +
      'window.__duetPost("", "z1", "save", JSON.stringify({ name: "x.bat", b64: "QUJD" })); window.__duetPost("guess", "z2", "del", JSON.stringify({ ids: ["L:elec-ohm"] })); window.__duetPost(r, "z3", "open", JSON.stringify({ url: "https://evil.example/" }));</script>' };
    const saves = emu.calls.length;
    await p.evaluate(() => { const f = document.createElement('iframe'); f.src = 'https://www.youtube.com/embed/b8test'; document.body.appendChild(f); });
    await p.waitForTimeout(2000);
    ok('e12 a page of another site in a frame cannot use the app bridge (no key: refused)', emu.refused >= 3 && emu.calls.length === saves, `${emu.refused} refused, ${emu.calls.length - saves} done`);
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
  const n = res.filter((x) => x).length;
  console.log(`${n} passed, ${res.length - n} failed  [${PARTS.join(',')}] ${Math.round((Date.now() - t0) / 1000)}s`);
  process.exit(res.length - n ? 1 : 0);
})().catch((e) => { console.log('FAIL  crashed:', e.message.split('\n')[0], (e.stack || '').split('\n').find((l) => l.includes('app-e2e')) || ''); process.exit(2); });

function fetchLocal(p, body, headers) {
  return new Promise((ok, no) => {
    const u = new URL(process.env.LOCAL); const b = Buffer.from(typeof body === 'string' ? body : JSON.stringify(body || {}));
    const q = http.request({ host: u.hostname, port: u.port, path: p, method: 'POST', headers: Object.assign({ 'content-type': 'application/json', 'content-length': b.length }, headers) }, (s) => { const c = []; s.on('data', (x) => c.push(x)); s.on('end', () => { const t = Buffer.concat(c).toString('utf8'); ok({ json: async () => JSON.parse(t) }); }); });
    q.on('error', no); q.write(b); q.end();
  });
}
