// Tests of the class relay (devtools/classrelay/relay.php) through a real PHP server.
// usage: node devtools/test/relaytest.mjs <docroot> <port>
//   <docroot>/classrelay/ gets a copy of relay.php and a test settings file (relay-test-config.php: the test's origin,
//   a data folder, a clock that the test moves, smaller limits); the PHP server must serve <docroot> on <port>
//   (on the owner's computer: node $HOME/b5env/phpserve.mjs <docroot> <port>). Nothing here is ever uploaded.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const [,, root0, port = '8851'] = process.argv; const root = path.resolve(root0 || '/tmp/relayroot');
const here = path.dirname(fileURLToPath(import.meta.url));
const dir = path.join(root, 'classrelay'), data = path.join(root, 'relaydata');
fs.mkdirSync(dir, { recursive: true }); fs.rmSync(data, { recursive: true, force: true }); fs.mkdirSync(data, { recursive: true });
fs.copyFileSync(path.join(here, '../classrelay/relay.php'), path.join(dir, 'relay.php'));
const ORIGIN = 'https://ashutoshduet.github.io', OTHER = 'https://evil.example', ME = `http://127.0.0.1:${port}`;
fs.writeFileSync(path.join(dir, 'relay-test-config.php'), `<?php
$CFG['origins'][] = '${ME}';
$CFG['data'] = ${JSON.stringify(data)};
$o = @file_get_contents(__DIR__ . '/relay-test-now.txt'); if ($o !== false && $o !== '') $CFG['now'] = time() + (int)$o;
$l = json_decode((string)@file_get_contents(__DIR__ . '/relay-test-limits.json'), true); if (is_array($l)) foreach ($l as $k => $v) $CFG[$k] = $v;
`);
const setNow = (s) => fs.writeFileSync(path.join(dir, 'relay-test-now.txt'), String(s));
const setLimits = (o) => fs.writeFileSync(path.join(dir, 'relay-test-limits.json'), JSON.stringify(o));
setNow(0); setLimits({ sweep_p: 1000000 });
const URL0 = `${ME}/classrelay/relay.php`;
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else fail++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
async function req(body, { origin = ORIGIN, method = 'POST', raw = null, query = '' } = {}) {
  const h = {}; if (origin) h.Origin = origin; if (method === 'POST') h['Content-Type'] = 'text/plain';
  const r = await fetch(URL0 + query, { method, headers: h, body: method === 'POST' ? (raw != null ? raw : JSON.stringify(body)) : undefined });
  const txt = await r.text(); let j = null; try { j = JSON.parse(txt); } catch (e) {}
  return { status: r.status, j, h: r.headers, txt };
}
const T = (o) => req({ a: 't', code: '4321', tk: TK, since: 0, ...o });
const TK = 'teacherkey_abcdefghijklmnop', TK2 = 'anotherkey_abcdefghijklmnop';
for (let i = 0; i < 40; i++) { try { await fetch(URL0 + '?ping=1', { headers: { Origin: ORIGIN } }); break; } catch (e) { await new Promise((r) => setTimeout(r, 250)); } }

// ---------------------------------------------------------------- the browser's side: CORS
{ const r = await req(null, { method: 'GET', query: '?ping=1' }); ok(r.status === 200 && r.j && r.j.ok === 1 && r.j.relay === 1, 'ping answers'); ok(r.h.get('access-control-allow-origin') === ORIGIN, 'CORS: our site is allowed (' + r.h.get('access-control-allow-origin') + ')'); }
{ const r = await req(null, { method: 'GET', query: '?ping=1', origin: 'https://duetpower.in' }); ok(r.h.get('access-control-allow-origin') === 'https://duetpower.in', 'CORS: duetpower.in is allowed'); }
{ const r = await req(null, { method: 'GET', query: '?ping=1', origin: OTHER }); ok(r.status === 403 && !r.h.get('access-control-allow-origin'), 'CORS: another site is refused'); }
{ const r = await req({ a: 'open', code: '4321', tk: TK }, { origin: OTHER }); ok(r.status === 403, 'another site cannot open a class'); }
{ const r = await req({ a: 'open', code: '4321', tk: TK }, { origin: '' }); ok(r.status === 403, 'a request without an Origin cannot open a class'); }
{ const r = await req(null, { method: 'GET', query: '?ping=1', origin: '' }); ok(r.status === 200, 'the ping alone may come without an Origin (a page on duetpower.in)'); }
{ const r = await req(null, { method: 'OPTIONS' }); ok(r.status === 204 && /POST/.test(r.h.get('access-control-allow-methods') || ''), 'preflight answered'); }
{ const r = await req(null, { method: 'GET' }); ok(r.status === 404, 'a GET without ping has nothing'); }

// ---------------------------------------------------------------- input checks
{ const r = await req(null, { raw: '{not json' }); ok(r.status === 400 && r.j.err === 'bad', 'bad JSON refused'); }
{ const r = await req(null, { raw: JSON.stringify({ a: 'open', code: '4321', tk: TK, pad: 'x'.repeat(17000) }) }); ok(r.status === 413, 'a request over 16 KB refused'); }
{ const r = await req({ a: 'open', code: '43a1', tk: TK }); ok(r.status === 400, 'a code that is not 4–6 digits refused'); }
{ const r = await req({ a: 'open', code: '4321', tk: 'short' }); ok(r.status === 400, 'a short teacher key refused'); }
{ const r = await req({ a: 'nope', code: '4321' }); ok(r.status === 400, 'an unknown action refused'); }

// ---------------------------------------------------------------- a class
{ const r = await req({ a: 'join', code: '4321', roll: '7', app: 'drone', sid: 'sid_student7a' }); ok(r.status === 404 && r.j.err === 'nocode', 'no class yet: nocode'); }
{ const r = await req({ a: 'open', code: '4321', tk: TK }); ok(r.status === 200 && r.j.ok, 'teacher opens class 4321'); }
{ const r = await req({ a: 'open', code: '4321', tk: TK2 }); ok(r.status === 409 && r.j.err === 'inuse', 'another teacher key: the code is in use'); }
{ const r = await req({ a: 'open', code: '4321', tk: TK }); ok(r.status === 200, 'the same page opens it again (reload)'); }
for (const [roll, why] of [['Riya', 'a name'], ['abc1', 'three letters'], ['123456789', 'more than 8'], ['12 3', 'a space'], ['', 'empty']]) {
  const r = await req({ a: 'join', code: '4321', roll, app: 'drone', sid: 'sid_student7a' }); ok(r.status === 400, `roll "${roll}" refused (${why})`);
}
{ const r = await req({ a: 'join', code: '4321', roll: '7', app: 'notanapp', sid: 'sid_student7a' }); ok(r.status === 400, 'an unknown app refused'); }
{ const r = await req({ a: 'join', code: '4321', roll: '7', app: 'drone', sid: 'sid_student7a' }); ok(r.status === 200 && r.j.ok, 'student 7 joins from the drone app'); }
{ const r = await req({ a: 'join', code: '4321', roll: '8B-12', app: 'robotics', sid: 'sid_student8b' }); ok(r.status === 200 && r.j.ok, 'student 8B-12 joins from robotics'); }

// student 7 sends a status with fields the relay must drop (a name, a title, a picture, typed text)
{ const r = await req({ a: 's', code: '4321', roll: '7', sid: 'sid_student7a', since: 0, up: [
  { t: 'hello', app: 'drone', v: 2, name: 'Riya Sharma', ua: 'Mozilla/5.0 Quest' },
  { t: 'st', s: { act: 'village:race', step: 2, of: 6, mode: 'Lap 3', vr: true, lang: 'hi', help: true, title: 'Race by Riya', name: 'Riya', batt: { l: 77, c: true, extra: 'x' } } },
  { t: 'snap', img: 'data:image/jpeg;base64,AAAA' }, { t: 'ask', q: 'my name is Riya', found: false },
  { t: 'res', r: { rid: 'abc123xyz', kind: 'activity', id: 'village:lesson', app: 'drone', steps: 6, done: 6, ok: true, secs: 95, title: 'x', name: 'Riya', items: [{ q: 'q' }] } },
  { t: 'st', s: { act: '<script>alert(1)</script>', mode: 'Riya ❤', step: 'x' } }] });
  ok(r.status === 200 && r.j.ok && Array.isArray(r.j.down), 'student 7 sends messages'); }
{ const r = await T({ since: 0 }); const up = r.j.up || []; const all = JSON.stringify(up);
  ok(r.status === 200 && up.length === 4, `teacher gets 4 of the 6 messages (picture and tutor question dropped): ${up.length}`);
  ok(!/Riya|Mozilla|alert|script|❤|title|items|"ua"/.test(all), 'no name, title, typed text, device string or markup reaches the teacher');
  const st = up.find((x) => x[1].t === 'st'); ok(st && st[0] === '7' && st[1].s.act === 'village:race' && st[1].s.step === 2 && st[1].s.vr === true && st[1].s.batt.l === 77, 'the status arrives with its numbers and activity id');
  const bad = up.filter((x) => x[1].t === 'st')[1]; ok(bad && bad[1].s.act === undefined && bad[1].s.mode === undefined && bad[1].s.step === undefined, 'a bad activity id, mode and step are left out');
  const res = up.find((x) => x[1].t === 'res'); ok(res && res[1].r.rid === 'abc123xyz' && res[1].r.secs === 95 && res[1].r.ok === true && !res[1].r.items, 'a result arrives without its texts');
  ok(r.j.roster && r.j.roster['7'] && r.j.roster['7'][0] === 'drone' && r.j.roster['8B-12'][0] === 'robotics', 'the roster has both students and their apps');
  globalThis.TSEQ = r.j.seq; }
{ const files = fs.readdirSync(data).map((f) => fs.readFileSync(path.join(data, f), 'utf8')).join('\n');
  ok(!/Riya|Mozilla|127\.0\.0\.1|::1|alert/.test(files), 'nothing stored on the server has a name, typed text, a device string or an IP address'); }

// the teacher's commands
{ const r = await T({ since: TSEQ, down: [
  { to: '*', m: { t: 'cmd', do: 'freeze', p: 3, msg: 'Riya look here' } },
  { to: '7', m: { t: 'cmd', do: 'open', id: 'village:race', app: 'drone' } },
  { to: '8B-12', m: { t: 'cmd', do: 'goapp', app: 'drone', id: 'village:race', title: 'Race · Village' } },
  { to: '7', m: { t: 'cmd', do: 'msg', text: 'Riya, well done' } },
  { to: '7', m: { t: 'cmd', do: 'msg', p: 0, text: 'Well done, everyone!' } },
  { to: '7', m: { t: 'ack', rid: 'abc123xyz' } },
  { to: '7', m: { t: 'watch', every: 1500 } },
  { to: 'Riya', m: { t: 'cmd', do: 'unfreeze' } },
  { to: '*', m: { t: 'cmd', do: 'lang', l: 'hi' } }] });
  ok(r.status === 200, 'teacher sends commands'); }
{ const r = await req({ a: 's', code: '4321', roll: '7', sid: 'sid_student7a', since: 0, up: [] }); const d = r.j.down || []; const all = JSON.stringify(d);
  ok(d.length === 5, `student 7 gets freeze, open, the ready message, the ack and the language (typed text, a picture request and a message to a name are dropped): ${d.length}`);
  ok(!/Riya|"text"|"msg":/.test(all), 'no typed text reaches the student through the relay');
  ok(d[0].do === 'freeze' && d[0].p === 3 && d[1].do === 'open' && d[1].id === 'village:race' && d.some((x) => x.do === 'msg' && x.p === 0) && d.some((x) => x.t === 'ack'), 'the commands arrive in order');
  globalThis.S7 = r.j.seq; }
{ const r = await req({ a: 's', code: '4321', roll: '8B-12', sid: 'sid_student8b', since: 0, up: [] }); const d = r.j.down || [];
  ok(d.length === 3 && d.some((x) => x.do === 'goapp' && x.app === 'drone' && x.id === 'village:race' && !x.title), 'student 8B-12 gets only the messages for everyone and for 8B-12 (goapp without the title text)'); }
{ const r = await req({ a: 's', code: '4321', roll: '7', sid: 'sid_student7a', since: S7, up: [] }); ok((r.j.down || []).length === 0, 'nothing twice: a student only gets messages after "since"'); }

// the same roll number from a second device; lock; bye; wrong key; limits
{ const r = await req({ a: 'join', code: '4321', roll: '7', app: 'space', sid: 'sid_student7b' }); ok(r.status === 200, 'a second device joins as roll 7'); }
{ const r = await req({ a: 's', code: '4321', roll: '7', sid: 'sid_student7a', since: 0, up: [] }); ok(r.status === 409 && r.j.err === 'replaced', 'the first device is told it was replaced'); }
{ const r = await T({ since: 0, lock: true }); ok(r.status === 200, 'teacher locks joining'); }
{ const r = await req({ a: 'join', code: '4321', roll: '9', app: 'drone', sid: 'sid_student9a' }); ok(r.status === 403 && r.j.err === 'locked', 'a new student cannot join a locked class'); }
{ const r = await req({ a: 'join', code: '4321', roll: '7', app: 'space', sid: 'sid_student7b' }); ok(r.status === 200, 'a student already in the class can come back while it is locked'); }
await T({ since: 0, lock: false });
{ const r = await req({ a: 's', code: '4321', roll: '8B-12', sid: 'sid_student8b', since: 0, up: [{ t: 'bye' }], bye: 1 }); ok(r.status === 200, 'student 8B-12 leaves'); }
{ const r = await T({ since: 0 }); ok(r.j.roster && !r.j.roster['8B-12'] && r.j.roster['7'], 'the roster no longer has 8B-12'); }
{ const r = await req({ a: 't', code: '4321', tk: TK2, since: 0 }); ok(r.status === 403 && r.j.err === 'key', 'a wrong teacher key cannot read the class'); }
setLimits({ sweep_p: 1000000, max_students: 2 });
{ await req({ a: 'join', code: '4321', roll: '10', app: 'drone', sid: 'sid_student10' }); const r = await req({ a: 'join', code: '4321', roll: '11', app: 'drone', sid: 'sid_student11' }); ok(r.status === 403 && r.j.err === 'full', 'a full class refuses one more student'); }
setLimits({ sweep_p: 1000000, rate_student: 5 });
{ let last = null; for (let i = 0; i < 7; i++) last = await req({ a: 's', code: '4321', roll: '10', sid: 'sid_student10', since: 0, up: [] }); ok(last.status === 429 && last.j.err === 'slow', 'too many requests a minute from one student: slow down'); }
setLimits({ sweep_p: 1000000, rate_ip: 3 });
{ const r = await req({ a: 's', code: '4321', roll: '7', sid: 'sid_student7b', since: 0, up: [] }); ok(r.status === 429, 'too many requests a minute from one address: slow down'); }
setLimits({ sweep_p: 1000000, max_classes: 1 });
{ const r = await req({ a: 'open', code: '5555', tk: TK2 }); ok(r.status === 503 && r.j.err === 'busy', 'the relay refuses more classes than its limit'); }
setLimits({ sweep_p: 1000000 });
{ const r = await req({ a: 'join', code: '4321', roll: '7', app: 'drone', sid: 'x' }); ok(r.status === 400, 'a too short device id refused'); }

// time: messages, students and classes are forgotten
setNow(61);
{ const r = await T({ since: 0 }); ok(r.status === 200, 'a minute later the class is still there'); }
setNow(11 * 60);
{ const r = await T({ since: 0 }); ok((r.j.up || []).length === 0, 'after 10 minutes old messages are gone'); ok(r.j.roster && Object.keys(r.j.roster).length === 0, 'students who stopped asking for 2 minutes are off the roster'); }
setNow(11 * 60 + 31 * 60);
{ const r = await T({ since: 0 }); ok(r.status === 404 && r.j.err === 'nocode', '30 minutes after the teacher page last asked, the class is gone'); }
setNow(0);
{ const r = await req({ a: 'open', code: '6789', tk: TK }); ok(r.status === 200, 'a new class 6789'); }
for (let m = 20; m <= 240; m += 20) { setNow(m * 60); await req({ a: 't', code: '6789', tk: TK, since: 0 }); }
setNow(4 * 3600 + 120);
{ const r = await req({ a: 't', code: '6789', tk: TK, since: 0 }); ok(r.status === 404, 'a class is gone 4 hours after it was opened, even if still used'); }
setNow(0);
{ const r = await req({ a: 'open', code: '2468', tk: TK }); await req({ a: 'join', code: '2468', roll: '3', app: 'body', sid: 'sid_student3x' }); const c = await req({ a: 'close', code: '2468', tk: TK }); const r2 = await req({ a: 's', code: '2468', roll: '3', sid: 'sid_student3x', since: 0 });
  ok(r.status === 200 && c.status === 200 && r2.status === 404, 'End class deletes the class at once'); ok(!fs.existsSync(path.join(data, 'c2468.json')), 'its file is gone'); }
// the sweep: old classes and minute counters are deleted
setLimits({ sweep_p: 1 }); setNow(6 * 3600);
await req(null, { method: 'POST', raw: JSON.stringify({ a: 'join', code: '1357', roll: '1', app: 'drone', sid: 'sid_sweep_01' }) });
{ const left = fs.readdirSync(data); ok(!left.some((f) => /^c\d+\.json$/.test(f)), 'the sweep removed every expired class: ' + left.filter((f) => f.startsWith('c')).join(',')); ok(left.filter((f) => f.startsWith('r-')).length <= 3, 'and the old minute counters (' + left.filter((f) => f.startsWith('r-')).length + ' left, from this minute)'); }
setNow(0); setLimits({ sweep_p: 1000000 });

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
