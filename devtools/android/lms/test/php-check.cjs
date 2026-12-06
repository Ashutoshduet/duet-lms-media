// DUET STEM LMS – server checks for the Android app's offline queue (api/lib/ops.php, school.php act.ping), no browser.
// usage: node php-check.cjs http://127.0.0.1:<port> '<accounts JSON from testdb.php>'   (a LOCAL test copy only)
// env PHP: command that runs a PHP file (dbcheck.php reads the local test database)
const http = require('http'), cp = require('child_process'), path = require('path');
const BASE = process.argv[2], ACC = JSON.parse(process.argv[3]);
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
(async () => {
  let r = await req('/lms/api/index.php?a=login', { username: ACC.stu.u, password: ACC.stu.p });
  const cookie = r.cookie.join('; '), csrf = r.j && r.j.csrf;
  ok('p1 signed in (local test copy)', r.status === 200 && csrf, r.status);
  const H = (op) => Object.assign({ cookie, 'x-csrf': csrf }, op ? { 'x-duet-op': op } : {});
  const sch = (a, b, op) => req('/lms/api/school.php?a=' + a, b, H(op));
  const s0 = await db(ACC.stu.u); const d0 = (s0.act && s0.act.d) || {};
  const y = day(-1), opA = rnd();
  r = await sch('act.ping', { sec: 600, off: 1, day: y }, opA);
  const s1 = await db(ACC.stu.u);
  ok('p2 time used offline yesterday counts for yesterday (600 s in one request)', r.j && r.j.ok && (s1.act.d[y] || 0) - (d0[y] || 0) === 600, JSON.stringify(s1.act.d));
  r = await sch('act.ping', { sec: 600, off: 1, day: y }, opA);
  const s2 = await db(ACC.stu.u);
  ok('p3 the same request id again: "dup", nothing added', r.j && r.j.dup === true && s2.act.d[y] === s1.act.d[y], JSON.stringify(r.j));
  r = await sch('act.ping', { sec: 600, off: 1, day: y });
  const s3 = await db(ACC.stu.u);
  ok('p4 "off" without a request id is an ordinary live minute (today, at most 120 s, two-tabs rule)', s3.act.d[y] === s2.act.d[y] && (s3.act.d[day(0)] || 0) - ((s2.act.d[day(0)]) || 0) <= 120, JSON.stringify(s3.act.d));
  const old = day(-40), fut = day(+2);
  await sch('act.ping', { sec: 50, off: 1, day: old }, rnd()); await sch('act.ping', { sec: 50, off: 1, day: fut }, rnd()); await sch('act.ping', { sec: 50, off: 1, day: 'garbage' }, rnd());
  const s4 = await db(ACC.stu.u);
  ok('p5 a day too old, in the future or not a date counts for today', !s4.act.d[old] && !s4.act.d[fut] && (s4.act.d[day(0)] || 0) - (s3.act.d[day(0)] || 0) === 150, JSON.stringify(s4.act.d));
  const d2 = day(-2);
  for (let i = 0; i < 12; i++) await sch('act.ping', { sec: 3600 + 500, off: 1, day: d2 }, rnd());
  const s5 = await db(ACC.stu.u);
  ok('p6 offline time is capped: 1 hour a request, 10 hours a day', s5.act.d[d2] === 36000, s5.act.d[d2]);
  r = await sch('act.ping', { sec: 10 }, 'bad id!');
  ok('p7 a malformed request id is refused (400)', r.status === 400 && r.j && r.j.code === 'bad_op', JSON.stringify(r.j));
  const w0 = (await db(ACC.stu.u)).watch || {}, wk = 'php-check|v1.mp4';
  const opW = rnd();
  await sch('watch.save', { lesson: 'php-check', vid: '/x/v1.mp4', dur: 100, add: 40, pct: 40 }, opW);
  await Promise.all([1, 2, 3, 4, 5].map(() => sch('watch.save', { lesson: 'php-check', vid: '/x/v1.mp4', dur: 100, add: 40, pct: 40 }, opW)));
  const w1 = (await db(ACC.stu.u)).watch;
  ok('p8 watch time with one request id, sent 6 times (5 at the same moment): counted once', w1[wk].s - ((w0[wk] && w0[wk].s) || 0) === 40, w1[wk].s);
  await sch('watch.save', { lesson: 'php-check', vid: '/x/v1.mp4', dur: 100, add: 10, pct: 50 });
  await sch('watch.save', { lesson: 'php-check', vid: '/x/v1.mp4', dur: 100, add: 10, pct: 50 });
  const w2 = (await db(ACC.stu.u)).watch;
  ok('p9 without request ids nothing changed: two saves add twice (as before Build 8)', w2[wk].s - w1[wk].s === 20, w2[wk].s);
  const opP = rnd(), body = { done: { 'php-x': 1 }, quiz: { 'php-x': { best: 80, last: 80, tries: 1, at: 1 } }, last: 'php-x' };
  const p1 = await req('/lms/api/index.php?a=progress.save', body, H(opP)), p2 = await req('/lms/api/index.php?a=progress.save', body, H(opP));
  const pr = (await db(ACC.stu.u)).progress;
  ok('p10 the main API (index.php) does request ids too', p1.j && p1.j.ok && !p1.j.dup && p2.j && p2.j.dup && pr.quiz['php-x'].best === 80, JSON.stringify([p1.j, p2.j]));
  const ops = (await db(ACC.stu.u)).ops;
  const anon = await req('/lms/api/school.php?a=act.ping', { sec: 5 }, { 'x-duet-op': rnd() });
  ok('p11 not signed in: refused, nothing kept', anon.status === 401 && (await db(ACC.stu.u)).ops === ops, anon.status);
  ok('p12 the server keeps the request ids of this person', ops >= 17, ops);
  console.log(`${pass} passed, ${fail} failed  [php]`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.log('FAIL  crashed:', e.message); process.exit(2); });
