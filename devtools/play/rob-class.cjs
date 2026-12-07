// DUET Robotics Lab 360 – the live class (4-digit code) in the Android app goes ONLY through the DUET STEM class relay on
// duetpower.in, never through the public PeerJS server or public STUN servers (Google Play review, Dec 2026).
// The app's files as inside the APK, at the app's own address, with the app bridge (window.DuetNative), no internet
// (rob-smoke.cjs); the relay is the repo's own relay.php on a local PHP server (node $HOME/b5env/phpserve.mjs), reached
// at its real address https://duetpower.in/classrelay/relay.php with the page's real Origin, so relay.php's list of
// allowed sites is tested too; this script plays the teacher's class page over the relay's own protocol.
//   c1  the class sheet says the class goes through the DUET STEM relay, in English, हिन्दी and Hinglish
//   c2  joining in the Android app: on through the relay; no request for the PeerJS library, the PeerJS server or STUN
//   c3  the teacher sees roll number 12 in Robotics Lab 360 with the open lesson and step – and no name anywhere
//   c4  the teacher's ready message reaches the app in its language; "Eyes on me" pauses the app and lets it go
//   c5  "Leave the class" tells the teacher and the app is out of the class
//   c6  on the web (the same files without window.DuetNative) the app still tries the direct link first (PeerJS)
//   c7  no page errors
// env: ASSETS, WORK, RELAY (http://127.0.0.1:<port>/classrelay/relay.php)
const { open, toDemo, sleep } = require('./rob-smoke.cjs');
const RELAY = process.env.RELAY; const CODE = String(4000 + Math.floor(Math.random() * 999)), TK = 'teacherkey_' + Date.now() + '_abcdefghij';
const res = []; const ok = (n, c, x = '') => { res.push(c ? 1 : 0); console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${x !== '' ? '  ' + String(x).slice(0, 300) : ''}`); };
async function teacher(body) { // the teacher's page (class/teacher.js) runs on duetpower.in
  const r = await fetch(RELAY, { method: 'POST', headers: { Origin: 'https://duetpower.in', 'Content-Type': 'text/plain' }, body: JSON.stringify(body) });
  return r.json().catch(() => null);
}
async function relayRoute(ctx, seen) { // https://duetpower.in/classrelay/relay.php → the local relay, with the page's own Origin
  await ctx.route('https://duetpower.in/classrelay/**', async (route) => {
    const q = route.request(); const h = await q.allHeaders(); const u = new URL(q.url()); seen.push(q.method() + ' ' + (h.origin || '-'));
    const hd = { 'Content-Type': h['content-type'] || 'text/plain' }; if (h.origin) hd.Origin = h.origin;
    try {
      const r = await fetch(RELAY + u.search, { method: q.method(), headers: hd, body: q.method() === 'POST' ? q.postData() : undefined });
      const out = {}; r.headers.forEach((v, k) => { out[k] = v; });
      return route.fulfill({ status: r.status, headers: out, body: Buffer.from(await r.arrayBuffer()) });
    } catch (e) { return route.abort('connectionfailed'); }
  });
}
const watch = (ctx, urls) => ctx.on('request', (q) => urls.push(q.url()));
(async () => {
  const errs = []; let seq = 0; const up = []; let roster = {};
  const poll = async (down = []) => { const r = await teacher({ a: 't', code: CODE, tk: TK, since: seq, down }); if (r && r.ok) { seq = r.seq || seq; up.push(...(r.up || [])); roster = r.roster || {}; } return r; };
  const o = await teacher({ a: 'open', code: CODE, tk: TK }); if (!o || !o.ok) { console.log('ERR the local relay did not open a class', JSON.stringify(o)); process.exit(1); }
  { // ---- the Android app
    const { ctx, p } = await open('en', 'lesson=meet', { name: 'class-android', settle: 3000 }); const urls = [], seen = []; watch(ctx, urls); await relayRoute(ctx, seen);
    await toDemo(p);
    const sheet = {};
    for (const l of ['hi', 'hg', 'en']) { await p.evaluate((x) => app.setLang(x), l); await sleep(500); await p.evaluate(() => app.cls.openPage('join')); await sleep(400);
      sheet[l] = await p.evaluate(() => (document.querySelector('.dq-modal') || {}).innerText || ''); await p.evaluate(() => app.cls.closePage()); }
    ok('c1 the class sheet says the class goes through the DUET STEM relay (en, hi, hg)', /through the DUET STEM relay on duetpower\.in/.test(sheet.en) && /DUET STEM रिले से/.test(sheet.hi) && /DUET STEM relay se/.test(sheet.hg) && !/school Wi-Fi \(if/.test(sheet.en),
      JSON.stringify({ en: (sheet.en.match(/The app talks[^.]*\./) || [''])[0] }));
    await p.evaluate((c) => app.cls.link.join(c, '12'), CODE);
    let st = {}; for (let i = 0; i < 40; i++) { await poll(); st = await p.evaluate(() => ({ state: app.cls.link.state, via: app.cls.link.via, err: app.cls.link.err })); if (st.state === 'on' && st.via === 'relay' && roster['12']) break; await sleep(500); }
    const peer = urls.filter((u) => /peerjs|0\.peerjs\.com|stun:/i.test(u)); const other = urls.filter((u) => { const h = new URL(u).host; return h && h !== 'appassets.androidplatform.net' && h !== 'duetpower.in'; });
    ok('c2 the Android app joins through the relay only (no PeerJS library, no PeerJS server, no other site)', st.state === 'on' && st.via === 'relay' && !peer.length && !other.length && seen.some((x) => x.endsWith('https://appassets.androidplatform.net')),
      JSON.stringify({ st, peer: peer.slice(0, 3), other: other.slice(0, 3), relayRequests: seen.length, origins: [...new Set(seen)] }));
    for (let i = 0; i < 10 && !up.some(([, m]) => m.t === 'st' && m.s && m.s.act); i++) { await sleep(1000); await poll(); }
    const hello = up.find(([r, m]) => r === '12' && m.t === 'hello'), stat = up.filter(([r, m]) => r === '12' && m.t === 'st').pop(); const raw = JSON.stringify(up);
    ok('c3 the teacher sees roll 12 in Robotics Lab 360 with its lesson and step, and no name', !!hello && hello[1].app === 'robotics' && roster['12'] && roster['12'][0] === 'robotics' && stat && stat[1].s.act === 'meet' && !/"name"/.test(raw),
      JSON.stringify({ hello: hello && hello[1], st: stat && stat[1], roster }));
    await poll([{ to: '*', m: { t: 'cmd', do: 'msg', p: 2 } }]);
    let msg = ''; for (let i = 0; i < 20 && !msg; i++) { await sleep(700); msg = await p.evaluate(() => (app.cls.link.msg && app.cls.link.msg.text) || ''); }
    await poll([{ to: '*', m: { t: 'cmd', do: 'freeze', p: 3 } }]);
    let fr = null; for (let i = 0; i < 20 && !fr; i++) { await sleep(700); fr = await p.evaluate(() => app.cls.link.frozen); }
    await poll([{ to: '*', m: { t: 'cmd', do: 'unfreeze' } }]);
    let un = false; for (let i = 0; i < 20 && !un; i++) { await sleep(700); un = await p.evaluate(() => !app.cls.link.frozen); }
    ok('c4 a ready message reaches the app ("5 minutes left."); "Eyes on me" pauses it and lets it go', msg === '5 minutes left.' && !!fr && /Look at the board/.test(fr.msg || '') && un, JSON.stringify({ msg, fr }));
    await p.evaluate(() => app.cls.link.leave()); let bye = false; for (let i = 0; i < 10 && !bye; i++) { await sleep(800); await poll(); bye = up.some(([r, m]) => r === '12' && m.t === 'bye'); }
    ok('c5 "Leave the class" tells the teacher; the app is out of the class', bye && (await p.evaluate(() => app.cls.link.state)) === 'off');
    errs.push(...p.errs); await ctx.close();
  }
  { // ---- the same files on the web (no app bridge): the direct link first, as before
    const { ctx, p } = await open('en', 'lesson=meet', { name: 'class-web', settle: 3000, web: true }); const urls = [], seen = []; watch(ctx, urls); await relayRoute(ctx, seen);
    if (await p.evaluate(() => !!(window.DuetGate && DuetGate.active))) await toDemo(p);
    await p.evaluate((c) => app.cls.link.join(c, '13'), CODE); await sleep(4000);
    const peer = urls.filter((u) => /peerjs/i.test(u));
    ok('c6 on the web (no window.DuetNative) the app still tries the direct link first (the PeerJS library is loaded)', peer.some((u) => /lib\/peerjs\.min\.js/.test(u)), JSON.stringify(peer.slice(0, 3)));
    await p.evaluate(() => app.cls.link.leave(true)); errs.push(...p.errs); await ctx.close();
  }
  await teacher({ a: 't', code: CODE, tk: TK, since: seq, down: [], end: 1 }).catch(() => null);
  ok('c7 no page errors', !errs.length, errs.slice(0, 4).join(' / '));
  const n = res.filter(Boolean).length; console.log(`${n} passed, ${res.length - n} failed  [rob-class]`);
})().catch((e) => { console.log('ERR', e.stack || e.message); process.exit(1); });
