// Google Play wave 2 (Build 25) – extra checks of the app's files as they are inside the APK, on top of quest-smoke.cjs
// (same address, same stubbed bridge, NO internet). APP picks the set:
//   drone   d1 (without SIZES) the code screen's free-demo line in English, हिन्दी and Hinglish ("Gaon ka map, camera drone, free flight")
//           d2 phones held sideways (16:9 and 20:9): the task list of every mission ends above the right stick's
//              PITCH · ROLL label (full version switched on in this browser only with a made-up test code)
//   body    b1 Brain lab on an 800 × 450 phone held sideways in Hinglish: the 8 buttons fit and the step text shows its 4th
//              line whole (it scrolls after that)
//   space   p1 the Venus gallery card is NASA's Mariner 10 view (PIA23791) and the 177-photo count is true; no Venera file
//              is inside the app
// env: ASSETS, WORK, APP, APPVER (as quest-smoke.cjs)
const fs = require('fs'), path = require('path');
const Q = require('./quest-smoke.cjs');
const { open, gate, toDemo, sleep, run, setLang, codeHash } = Q;
const APP = process.env.APP, A = process.env.ASSETS;
const res = []; const ok = (n, c, x = '') => { res.push(c ? 1 : 0); console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${x !== '' ? '  ' + String(x).slice(0, 900) : ''}`); };
// the full version in this browser only: a made-up code's activation in local storage and a test code list that lists it
const GOOD = 'DUET-TEST-ZZZZ-0007', H = codeHash(GOOD);
const full = { store: { 'duet.lic.v1': JSON.stringify({ h: H, u: '2099-12-31', a: [APP], n: 'Test school', k: '0007', t: Date.now() }) },
  route: (ctx) => ctx.route(/^https:\/\/appassets\.androidplatform\.net\/licences\.json/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ codes: { [H]: { u: '2099-12-31', a: [APP], n: 0 } } }) })) };

(async () => {
  const errs = [];
  if (APP === 'drone') {
    if (!process.env.SIZES) { const { ctx, p } = await open({ name: 'x-demo' }); const out = {};
      for (const l of ['en', 'hi', 'hg']) { await setLang(p, l); await p.evaluate((l) => { DuetGate.o.lang = () => l; DuetGate.state = 'need'; DuetGate.open('start'); }, l); await sleep(400); out[l] = (await gate(p)).alt.replace(/\s+/g, ' '); await toDemo(p); }
      ok('d1 the free-demo line on the code screen: en "Village map, camera drone, free flight", hi "गाँव का नक्शा, कैमरा ड्रोन, फ़्री फ़्लाइट", hg "Gaon ka map, camera drone, free flight"',
        /Village map, camera drone, free flight/.test(out.en) && /गाँव का नक्शा, कैमरा ड्रोन, फ़्री फ़्लाइट/.test(out.hi) && /Gaon ka map, camera drone, free flight/.test(out.hg), JSON.stringify(out));
      errs.push(...p.errs); await ctx.close(); }
    // SIZES=800x450,854x480 … (each call on the owner's computer must stay under 3 minutes: two or three sizes a call)
    const sizes = (process.env.SIZES || '').split(',').filter(Boolean).map((x) => x.split('x').map(Number)); const rows = [];
    for (const [w, h] of sizes) {
      const { ctx, p } = await open({ name: 'x-lesson', vp: { width: w, height: h }, dsf: 2, settle: 1500, ...full });
      for (const m of ['lesson', 'inspect', 'rescue', 'race']) {
        const r = await run(p, `const map = { lesson: 'village', inspect: 'solar', rescue: 'valley', race: 'village' }[${JSON.stringify(m)}]; DUET_SIM.loadMap(map); await new Promise((r) => setTimeout(r, 900)); DUET_SIM.S.mission = ${JSON.stringify(m)}; document.getElementById('menu').hidden = false; document.getElementById('bFly').click(); await new Promise((r) => setTimeout(r, 1500));
          const ls = document.getElementById('lesson'), lb = document.getElementById('lblR'), t = document.getElementById('touch');
          if (ls.hidden) return { m: ${JSON.stringify(m)}, hidden: true };
          const a = ls.getBoundingClientRect(), b = lb.getBoundingClientRect();
          return { m: ${JSON.stringify(m)}, n: ls.querySelectorAll('li').length, touch: !t.hidden, bottom: Math.round(a.bottom), right: Math.round(a.right), left: Math.round(a.left), label: Math.round(b.top), labelLeft: Math.round(b.left), gap: Math.round(b.top - a.bottom), scroll: ls.scrollHeight > ls.clientHeight + 1,
            nowSeen: (() => { const n = ls.querySelector('li.now'); if (!n) return true; const r = n.getBoundingClientRect(); return r.top >= a.top - 1 && r.bottom <= a.bottom + 1; })() }`);
        rows.push([w + 'x' + h, r]);
      }
      errs.push(...p.errs); await ctx.close();
    }
    // a task list beside the label (no horizontal overlap) is fine too
    const good = (r) => r && typeof r === 'object' && (r.hidden || (r.touch && (r.gap >= 0 || r.right <= r.labelLeft || r.left >= r.labelLeft + 120) && r.nowSeen));
    if (sizes.length) ok(`d2 phones held sideways (${sizes.map((s) => s.join('×')).join(', ')}; touch sticks on): every mission's task list ends above PITCH · ROLL (or beside it) and the task to do now is in view`,
      rows.every(([, r]) => good(r)), JSON.stringify(rows.map(([s, r]) => [s, r && r.m, r && r.n, r && r.gap, r && r.scroll, good(r) ? 'ok' : 'BAD'])));
  }
  if (APP === 'body') {
    const { ctx, p } = await open({ name: 'x-brain', vp: { width: 800, height: 450 }, dsf: 2, ...full });
    await setLang(p, 'hg');
    const r = await run(p, `await app.openLab('brain'); await new Promise((r) => setTimeout(r, 2500));
      const box = document.getElementById('s-buttons'), txt = document.getElementById('s-text');
      const btns = [...box.querySelectorAll('button')].filter((b) => b.offsetParent);
      const tops = [...new Set(btns.map((b) => Math.round(b.getBoundingClientRect().top)))];
      const bq = box.getBoundingClientRect(), vw = innerWidth, vh = innerHeight;
      const lh = parseFloat(getComputedStyle(txt).lineHeight) || 19.6, ch = txt.clientHeight;
      return { lab: app.labId, lang: app.lang, buttons: btns.length, labels: btns.map((b) => b.textContent.trim()).slice(0, 10), rows: tops.length, boxInside: bq.left >= -1 && bq.right <= vw + 1 && bq.bottom <= vh + 1,
        scrollsSideways: box.scrollWidth > box.clientWidth + 1, lineHeight: Math.round(lh * 10) / 10, textHeight: ch, lines: Math.round(ch / lh * 100) / 100, textScrolls: txt.scrollHeight > ch + 1,
        whole4: ch + 1 >= Math.min(txt.scrollHeight, 4 * lh) && Math.abs(ch / lh - Math.round(ch / lh)) < 0.15 }`);
    ok('b1 Brain lab, 800 × 450, Hinglish: the step buttons are on one row inside the screen (sideways scroll if needed) and the step text shows whole lines, four of them before it scrolls', r && r.lab === 'brain' && r.lang === 'hg' && r.buttons >= 1 && r.rows === 1 && r.boxInside && r.whole4, JSON.stringify(r));
    errs.push(...p.errs); await ctx.close();
  }
  if (APP === 'space') {
    const { ctx, p } = await open({ name: 'x-gallery', ...full });
    const r = await run(p, `location.hash = '#gallery'; await new Promise((r) => setTimeout(r, 1500));
      const v = PHOTOS.filter((x) => /img\\/venus\\//.test(x.file)); const m = PHOTOS.find((x) => x.file === 'img/venus/mariner10-venus.jpg');
      return { n: PHOTOS.length, venus: v.length, mariner: !!m, credit: m ? (m.credit || m.by || m.src || '') + ' ' + (m.title || m.cap || '') : '', venera: PHOTOS.filter((x) => /venera/i.test(x.file)).length,
        shown: document.querySelectorAll('#gallery img, [data-view=gallery] img').length }`);
    const inApp = []; (function walk(d) { for (const n of fs.readdirSync(d)) { const f = path.join(d, n); if (fs.statSync(f).isDirectory()) walk(f); else if (/venera|hayabusa2-[234]|slim-3|philae-[12]/i.test(n)) inApp.push(path.relative(A, f)); } })(path.join(A, 'app'));
    ok('p1 the gallery has 177 photos, Venus 8 with NASA\'s Mariner 10 view (PIA23791), none from Venera; no Venera / Hayabusa2 / SLIM / Philae landing photo file is inside the app',
      r && r.n === 177 && r.venus === 8 && r.mariner && /PIA23791|Mariner/i.test(r.credit) && r.venera === 0 && !inApp.length, JSON.stringify({ r, inApp: inApp.slice(0, 6) }));
    errs.push(...p.errs); await ctx.close();
  }
  ok('x no page errors', !errs.length, errs.slice(0, 5).join(' / '));
  const n = res.filter(Boolean).length; console.log(`${n} passed, ${res.length - n} failed  [wave2-extra ${APP}]`);
})().catch((e) => { console.log('ERR', e.stack || e.message); process.exit(1); });
