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
// the DUET Android apps (their pages come from appassets.androidplatform.net inside the app; there the class goes only
// through this relay)
{ const A = 'https://appassets.androidplatform.net'; const r = await req(null, { method: 'GET', query: '?ping=1', origin: A }); ok(r.status === 200 && r.h.get('access-control-allow-origin') === A, 'CORS: the DUET Android apps are allowed (' + r.h.get('access-control-allow-origin') + ')'); }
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
{ const r = await T({ since: 0 }); ok((r.j.up || []).length === 0, 'after 10 minutes old messages are gone'); const ro = r.j.roster || {};
  ok(Object.keys(ro).length > 0 && Object.values(ro).every((x) => x[1] >= 120), 'students who stopped asking for 2 minutes stay on the roster, shown as away (' + JSON.stringify(ro) + ')'); }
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

// ---------------------------------------------------------------- review 1 (Build 7)
const files = () => fs.readdirSync(data);
const S = (code, roll, sid, o = {}) => req({ a: 's', code, roll, sid, since: 0, up: [], ...o });
// finding 2: the sweep never deletes a class that is being written; a file it cannot read goes only when it is old
{ await req({ a: 'open', code: '3141', tk: TK }); fs.writeFileSync(path.join(data, 'c3142.json'), ''); fs.writeFileSync(path.join(data, 'c3143.json'), '{"half":');
  setLimits({ sweep_p: 1 });
  let lost = 0; for (let i = 0; i < 12; i++) { const r = await req({ a: i % 2 ? 'join' : 't', code: '3141', tk: TK, roll: String(40 + i), app: 'space', sid: 'sid_sweeprace' + i, since: 0 }); if (r.status !== 200) lost++; }
  ok(lost === 0 && fs.existsSync(path.join(data, 'c3141.json')), 'a sweep on every request (12 requests) never removes the live class');
  ok(fs.existsSync(path.join(data, 'c3142.json')) && fs.existsSync(path.join(data, 'c3143.json')), 'an empty or half-written class file that is new is kept by the sweep (it may be being written)');
  setNow(31 * 60); await req({ a: 'join', code: '9998', roll: '1', app: 'drone', sid: 'sid_sweep_02' });
  ok(!fs.existsSync(path.join(data, 'c3142.json')) && !fs.existsSync(path.join(data, 'c3143.json')), 'once nobody has written them for 30 minutes, unreadable class files are removed');
  setNow(0); setLimits({ sweep_p: 1000000 }); }
// finding 3: back after a Wi-Fi drop of more than 2 minutes, even when joining is locked
{ await req({ a: 'open', code: '2718', tk: TK }); const j = await req({ a: 'join', code: '2718', roll: '21', app: 'drone', sid: 'sid_rejoin21' });
  await req({ a: 'join', code: '2718', roll: '22', app: 'space', sid: 'sid_rejoin22' });
  setNow(3 * 60); await req({ a: 't', code: '2718', tk: TK, since: 0 });
  const r = await S('2718', '21', 'sid_rejoin21'); ok(j.status === 200 && r.status === 200 && r.j.ok, 'a student back after 3 minutes without Wi-Fi goes on (no "bad")');
  const ro = (await req({ a: 't', code: '2718', tk: TK, since: 0, lock: true })).j.roster; ok(ro['21'][1] === 0 && ro['21'][0] === 'drone' && ro['22'][1] >= 180, 'the roster shows 21 back in Drone and 22 away');
  setNow(8 * 60); await req({ a: 't', code: '2718', tk: TK, since: 0, lock: true });
  const r2 = await S('2718', '22', 'sid_rejoin22'); ok(r2.status === 200, 'joining is locked, but a student away for 8 minutes comes back');
  const r3 = await req({ a: 'join', code: '2718', roll: '22', app: 'body', sid: 'sid_rejoin22b' }); ok(r3.status === 200, 'and may join again from another app while locked');
  const r4 = await S('2718', '23', 'sid_rejoin23', { app: 'drone' }); ok(r4.status === 403 && r4.j.err === 'locked', 'a new roll number is still kept out while locked');
  await req({ a: 't', code: '2718', tk: TK, since: 0, lock: false });
  const r5 = await S('2718', '24', 'sid_rejoin24'); ok(r5.status === 400, 'an unknown roll with no app is refused (the apps now send their app every time)');
  const r6 = await S('2718', '24', 'sid_rejoin24', { app: 'maths' }); ok(r6.status === 200, 'with its app it is let in');
  setNow(0); }
// only students who asked in the last 2 minutes count towards the limit
{ setLimits({ sweep_p: 1000000, max_students: 2 }); await req({ a: 'open', code: '1618', tk: TK });
  await req({ a: 'join', code: '1618', roll: '1', app: 'drone', sid: 'sid_full_0001' }); await req({ a: 'join', code: '1618', roll: '2', app: 'drone', sid: 'sid_full_0002' });
  setNow(3 * 60); await req({ a: 't', code: '1618', tk: TK, since: 0 });
  const a = await req({ a: 'join', code: '1618', roll: '3', app: 'drone', sid: 'sid_full_0003' }), b = await req({ a: 'join', code: '1618', roll: '4', app: 'drone', sid: 'sid_full_0004' });
  ok(a.status === 200 && b.status === 200, 'students away for 3 minutes do not fill the class');
  const c = await S('1618', '1', 'sid_full_0001'); ok(c.status === 403 && c.j.err === 'full', 'but one of them cannot come back while 2 others are active (full)');
  setNow(0); setLimits({ sweep_p: 1000000 }); }
// finding 4: one message for everyone ("*") with 80 students; one app ("@drone"); 100 messages a request
{ await req({ a: 'open', code: '8080', tk: TK }); const apps = ['drone', 'space', 'robotics', 'science']; let joined = 0;
  for (let i = 1; i <= 80; i++) { const r = await req({ a: 'join', code: '8080', roll: String(i), app: apps[i % 4], sid: 'sid_eighty' + String(i).padStart(3, '0') }); if (r.status === 200) joined++; }
  ok(joined === 80, '80 students join: ' + joined);
  const x81 = await req({ a: 'join', code: '8080', roll: '81', app: 'drone', sid: 'sid_eighty081' }); ok(x81.status === 403 && x81.j.err === 'full', 'the 81st is refused');
  const t1 = await req({ a: 't', code: '8080', tk: TK, since: 0, down: [{ to: '*', m: { t: 'cmd', do: 'end' } }, { to: '@drone', m: { t: 'cmd', do: 'open', id: 'village:race', app: 'drone' } }, { to: '@nope', m: { t: 'cmd', do: 'unfreeze' } }, { to: '@', m: { t: 'cmd', do: 'unfreeze' } }] });
  const cf = JSON.parse(fs.readFileSync(path.join(data, 'c8080.json'), 'utf8'));
  ok(t1.status === 200 && cf.dn.length === 2 && cf.dn[0][2] === '*' && cf.dn[1][2] === '@drone', 'End class for 80 students is stored once ("*"), an app message once ("@drone"); a bad app target is dropped');
  let got = 0, drone = 0, wrong = 0;
  for (let i = 1; i <= 80; i++) { const d = (await S('8080', String(i), 'sid_eighty' + String(i).padStart(3, '0'))).j.down || [];
    if (d.some((m) => m.do === 'end')) got++; const op = d.some((m) => m.do === 'open'); if (op && apps[i % 4] === 'drone') drone++; if (op && apps[i % 4] !== 'drone') wrong++; }
  ok(got === 80, 'every one of the 80 students gets "End class": ' + got);
  ok(drone === 20 && wrong === 0, 'only the 20 Drone students get the Drone message: ' + drone + ' (others ' + wrong + ')');
  const many = Array.from({ length: 120 }, (_, i) => ({ to: String(i % 80 + 1), m: { t: 'cmd', do: 'msg', p: i % 10 } }));
  const before = cf.seq, t2 = await req({ a: 't', code: '8080', tk: TK, since: 0, down: many }); const cf2 = JSON.parse(fs.readFileSync(path.join(data, 'c8080.json'), 'utf8'));
  ok(t2.status === 200 && cf2.seq - before === 100, '100 messages are taken in one request (the rest wait for the next): ' + (cf2.seq - before));
  ok(fs.statSync(path.join(data, 'c8080.json')).size < 60000, 'the class file stays small: ' + fs.statSync(path.join(data, 'c8080.json')).size + ' bytes'); }
// finding 8: a class is not taken over while its teacher's laptop sleeps
{ await req({ a: 'open', code: '1492', tk: TK }); setNow(5 * 60); const r = await req({ a: 'open', code: '1492', tk: TK2 }); ok(r.status === 409 && r.j.err === 'inuse', 'after 5 minutes without the teacher the code is still in use for another key');
  setNow(25 * 60); const r1 = await req({ a: 'open', code: '1492', tk: TK2 }); ok(r1.status === 409, 'and after 25 minutes');
  setNow(31 * 60); const r2 = await req({ a: 'open', code: '1492', tk: TK2 }); ok(r2.status === 200, 'only when the class has expired (30 minutes) may another key use the code');
  const r3 = await req({ a: 't', code: '1492', tk: TK, since: 0 }); ok(r3.status === 403 && r3.j.err === 'key', 'the old page then gets "key" (it shows an error)'); setNow(0); }
// finding 12: no counter files for classes that do not exist; storage only outside the web folder
{ const n0 = files().filter((f) => f.startsWith('r-')).length; let st = [];
  for (let i = 0; i < 15; i++) { st.push((await req({ a: 't', code: '7070', tk: 'madeupkey_' + i + '_abcdefghijk', since: 0 })).status); st.push((await S('7071', String(i + 1), 'sid_madeup_' + i)).status); st.push((await req({ a: 'join', code: '7072', roll: '5', app: 'drone', sid: 'sid_madeupj' + i })).status); }
  const n1 = files().filter((f) => f.startsWith('r-')).length;
  ok(st.every((x) => x === 404) && n1 - n0 <= 1, `45 requests with made-up codes, keys and devices make no counter files (${n0} -> ${n1}, only the address counter)`); }
{ setLimits({ sweep_p: 1000000, data: path.join(dir, 'data') }); const r = await req({ a: 'open', code: '4444', tk: TK }); const p = await req(null, { method: 'GET', query: '?ping=1' });
  ok(r.status === 503 && r.j.err === 'storage' && p.status === 503, 'a data folder inside the web folder is refused: the relay is off (503)');
  ok(!fs.existsSync(path.join(dir, 'data', 'c4444.json')), 'and nothing was written there'); fs.rmSync(path.join(dir, 'data'), { recursive: true, force: true });
  setLimits({ sweep_p: 1000000, data: null }); const r2 = await req({ a: 'open', code: '4444', tk: TK }); const p2 = await req(null, { method: 'GET', query: '?ping=1' });
  ok(r2.status === 503 && p2.status === 503 && !fs.existsSync(path.join(dir, 'data')), 'with no private folder next to the web folder: 503, and no ./data folder is made');
  setLimits({ sweep_p: 1000000 }); }

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
