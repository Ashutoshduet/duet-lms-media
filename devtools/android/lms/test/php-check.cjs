// DUET STEM LMS – server checks for the Android app's offline queue (api/lib/ops.php, school.php act.ping), no browser.
// usage: node php-check.cjs http://127.0.0.1:<port> '<accounts JSON from testdb.php>'   (a LOCAL test copy only)
// env PHP: command that runs a PHP file (dbcheck.php reads the local test database)
const http = require('http'), cp = require('child_process'), path = require('path');
const BASE = process.argv[2], ACC = JSON.parse(process.argv[3]);
const STU = ACC.stu2 || ACC.stu;   // a student of its own (the caps it reaches never touch the browser test's student)
const PHP = (process.env.PHP || 'node ' + process.env.HOME + '/b5env/phpcli.mjs').split(' ');
const SITE = process.env.SITE || process.env.HOME + '/b8/site/lms';
let pass = 0, fail = 0;
const ok = (n, c, x = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${x !== '' ? '  ' + String(x).slice(0, 300) : ''}`); };
// what the local test database holds for one person (through the local test server when DBURL is set: quicker)
const db = async (u) => (process.env.DBURL ? JSON.parse(await get(process.env.DBURL + '?u=' + encodeURIComponent(u))) : JSON.parse(cp.execFileSync(PHP[0], [...PHP.slice(1), path.join(__dirname, 'dbcheck.php'), SITE, u], { encoding: 'utf8' })))[0];
const get = (u) => new Promise((ok, no) => http.get(u, (s) => { const c = []; s.on('data', (x) => c.push(x)); s.on('end', () => ok(Buffer.concat(c).toString())); }).on('error', no));
const day = (d) => new Date(Date.now() + 330 * 60000 + d * 864e5).toISOString().slice(0, 10);
const rnd = () => require('crypto').randomBytes(18).toString('base64').replace(/[+/=]/g, 'x');

function req(p, body, h = {}) {
  return new Promise((ok2, no) => {
    const u = new URL(BASE + p), b = Buffer.from(JSON.stringify(body || {}));
    const q = http.request({ host: u.hostname, port: u.port, path: u.pathname + u.search, method: 'POST', headers: Object.assign({ 'content-type': 'application/json', 'content-length': b.length }, h) }, (s) => {
      const c = []; s.on('data', (x) => c.push(x)); s.on('end', () => { let j = null; try { j = JSON.parse(Buffer.concat(c).toString()); } catch (e) {} ok2({ status: s.statusCode, j, cookie: (s.headers['set-cookie'] || []).map((x) => x.split(';')[0]) }); });
    });
    q.on('error', no); q.write(b); q.end();
  });
}
const APP_UA = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/140 Mobile Safari/537.36 DuetStemLmsApp/1.0.0';
const secsToday = () => { const n = new Date(Date.now() + 330 * 60000); return n.getUTCHours() * 3600 + n.getUTCMinutes() * 60 + n.getUTCSeconds(); };
const sum = (o) => Object.values(o || {}).reduce((x, v) => x + (+v || 0), 0);
(async () => {
  let r = await req('/lms/api/index.php?a=login', { username: STU.u, password: STU.p });
  const cookie = r.cookie.join('; '), csrf = r.j && r.j.csrf, sid = r.j && r.j.user && r.j.user.id;
  ok('p1 signed in (local test copy)', r.status === 200 && csrf, r.status);
  const H = (op, ua) => Object.assign({ cookie, 'x-csrf': csrf, 'user-agent': ua || APP_UA }, op ? { 'x-duet-op': op } : {});
  const sch = (a, b, op, ua) => req('/lms/api/school.php?a=' + a, b, H(op, ua));
  const s0 = await db(STU.u); const d0 = (s0.act && s0.act.d) || {}, o0 = (s0.act && s0.act.o) || {};
  const y = day(-1), opA = rnd();
  r = await sch('act.ping', { sec: 600, off: 1, day: y }, opA);
  const s1 = await db(STU.u);
  ok('p2 time used offline yesterday counts for yesterday (600 s in one request) and is kept apart as offline time (act.o)', r.j && r.j.ok && (s1.act.d[y] || 0) - (d0[y] || 0) === 600 && (s1.act.o[y] || 0) - (o0[y] || 0) === 600, JSON.stringify(s1.act));
  r = await sch('act.ping', { sec: 600, off: 1, day: y }, opA);
  const s2 = await db(STU.u);
  ok('p3 the same request id again: "dup", nothing added', r.j && r.j.dup === true && s2.act.d[y] === s1.act.d[y] && s2.act.o[y] === s1.act.o[y], JSON.stringify(r.j));
  r = await sch('act.ping', { sec: 600, off: 1, day: y });
  const s3 = await db(STU.u);
  ok('p4 "off" without a request id is an ordinary live minute (today, at most 120 s, two-tabs rule)', s3.act.d[y] === s2.act.d[y] && (s3.act.d[day(0)] || 0) - ((s2.act.d[day(0)]) || 0) <= 120 && sum(s3.act.o) === sum(s2.act.o), JSON.stringify(s3.act.d));
  await new Promise((ok2) => setTimeout(ok2, 1500));
  r = await sch('act.ping', { sec: 900, off: 1, day: y }, rnd(), 'Mozilla/5.0 (X11; Linux x86_64) Chrome/140 Safari/537.36');
  const s3b = await db(STU.u);
  ok('p4b [#10] "off" with a request id from an ordinary browser (not the app) is only a live minute: never offline credit', r.j && r.j.ok && s3b.act.d[y] === s3.act.d[y] && sum(s3b.act.o) === sum(s3.act.o) && (s3b.act.d[day(0)] || 0) - (s3.act.d[day(0)] || 0) <= 120, JSON.stringify(s3b.act.o));
  const old = day(-40), mid = day(-20), fut = day(+2);
  for (const d of [old, mid, fut, 'garbage']) await sch('act.ping', { sec: 50, off: 1, day: d }, rnd());
  const s4 = await db(STU.u);
  ok('p5 [#10] a day more than 14 days back, in the future or not a date counts for today (offline credit stays in the window)', !s4.act.d[old] && !s4.act.d[mid] && !s4.act.d[fut] && (s4.act.o[day(0)] || 0) - (s3b.act.o[day(0)] || 0) === 200, JSON.stringify(s4.act.o));
  const d2 = day(-2), d3 = day(-3), had2 = (s4.act.d[d2] || 0), had3 = (s4.act.d[d3] || 0);
  for (let i = 0; i < 12; i++) await sch('act.ping', { sec: 3600 + 500, off: 1, day: d2 }, rnd());
  r = await sch('act.ping', { sec: 5000, off: 1, day: d3 }, rnd());
  const s5 = await db(STU.u);
  ok('p6 [#10] offline time is capped: at most 30 minutes from one request, 4 hours a day', s5.act.o[d2] === 14400 && s5.act.d[d2] - had2 === 14400 && s5.act.d[d3] - had3 === 1800 && s5.act.o[d3] === 1800, JSON.stringify([s5.act.o[d2], s5.act.d[d3] - had3]));
  for (let i = 0; i < 10; i++) await sch('act.ping', { sec: 1800, off: 1, day: day(0) }, rnd());
  const s5b = await db(STU.u), want = Math.min(14400, secsToday());
  ok('p6b [#10] offline time for today is never more than the time since midnight (and at most 4 hours)', Math.abs((s5b.act.o[day(0)] || 0) - want) <= 10, `${s5b.act.o[day(0)]} s, ${want} s possible`);
  { const s6 = await db(STU.u);
    ok('p6c [r2 #2] offline time from long ago (60 days) is kept as long as its day, after new offline and live minutes (a term or year report never counts it as live)',
      !!ACC.old && s6.act.o[ACC.old] === 600 && s6.act.d[ACC.old] === 900, JSON.stringify({ d: s6.act.d[ACC.old], o: s6.act.o[ACC.old] })); }
  r = await sch('act.ping', { sec: 10 }, 'bad id!');
  ok('p7 a malformed request id is refused (400)', r.status === 400 && r.j && r.j.code === 'bad_op', JSON.stringify(r.j));
  const w0 = (await db(STU.u)).watch || {}, wk = 'php-check|v1.mp4';
  const opW = rnd();
  await sch('watch.save', { lesson: 'php-check', vid: '/x/v1.mp4', dur: 100, add: 40, pct: 40 }, opW);
  await Promise.all([1, 2, 3, 4, 5].map(() => sch('watch.save', { lesson: 'php-check', vid: '/x/v1.mp4', dur: 100, add: 40, pct: 40 }, opW)));
  const w1 = (await db(STU.u)).watch;
  ok('p8 watch time with one request id, sent 6 times (5 at the same moment): counted once', w1[wk].s - ((w0[wk] && w0[wk].s) || 0) === 40, w1[wk].s);
  await sch('watch.save', { lesson: 'php-check', vid: '/x/v1.mp4', dur: 100, add: 10, pct: 50 });
  await sch('watch.save', { lesson: 'php-check', vid: '/x/v1.mp4', dur: 100, add: 10, pct: 50 });
  const w2 = (await db(STU.u)).watch;
  ok('p9 without request ids nothing changed: two saves add twice (as before Build 8)', w2[wk].s - w1[wk].s === 20, w2[wk].s);
  const opP = rnd(), body = { done: { 'php-x': 1 }, quiz: { 'php-x': { best: 80, last: 80, tries: 1, at: 1 } }, last: 'php-x' };
  const p1 = await req('/lms/api/index.php?a=progress.save', body, H(opP)), p2 = await req('/lms/api/index.php?a=progress.save', body, H(opP));
  const pr = (await db(STU.u)).progress;
  ok('p10 the main API (index.php) does request ids too', p1.j && p1.j.ok && !p1.j.dup && p2.j && p2.j.dup && pr.quiz['php-x'].best === 80, JSON.stringify([p1.j, p2.j]));
  const ops = (await db(STU.u)).ops;
  const anon = await req('/lms/api/school.php?a=act.ping', { sec: 5 }, { 'x-duet-op': rnd() });
  ok('p11 not signed in: refused, nothing kept', anon.status === 401 && (await db(STU.u)).ops === ops, anon.status);
  ok('p12 the server keeps the request ids of this person', ops >= 30, ops);
  // #18: a read with a request id answers with its data, every time (request ids only for the writes the app queues)
  const opR = rnd();
  const g1 = await req('/lms/api/index.php?a=progress.get', {}, H(opR)), g2 = await req('/lms/api/index.php?a=progress.get', {}, H(opR));
  const m1 = await sch('report.get', {}, rnd());
  ok('p13 [#18] a read (progress.get) sent twice with the same request id gets its data both times (never {dup}), and no id is kept for it',
    g1.j && g1.j.progress && !g1.j.dup && g2.j && g2.j.progress && !g2.j.dup && (await db(STU.u)).ops === ops && m1.status === 403, JSON.stringify([g1.j && Object.keys(g1.j), g2.j && Object.keys(g2.j), m1.status]));
  // #10: the class report tells live minutes (seen by the server) from minutes the app sent later (offline, self-reported)
  const t = await req('/lms/api/index.php?a=login', { username: ACC.tea.u, password: ACC.tea.p });
  const tc = t.cookie.join('; '), tcs = t.j && t.j.csrf;
  const rep = await req('/lms/api/school.php?a=report.get', {}, { cookie: tc, 'x-csrf': tcs });
  const row = rep.j && (rep.j.rows || []).find((x) => x.uid === sid), act = (await db(STU.u)).act;
  ok('p14 [#10] the class report gives offline minutes apart from live minutes (offMins + liveMins = mins)', row && row.offMins === Math.round(sum(act.o) / 60) && row.liveMins === Math.round((sum(act.d) - sum(act.o)) / 60) && Math.abs(row.offMins + row.liveMins - row.mins) <= 1,
    row && JSON.stringify({ mins: row.mins, offMins: row.offMins, liveMins: row.liveMins }));
  console.log(`${pass} passed, ${fail} failed  [php]`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.log('FAIL  crashed:', e.message); process.exit(2); });
