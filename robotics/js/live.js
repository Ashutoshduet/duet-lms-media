// DUET Robotics Lab 360: 👁 What's happening. While the sketch runs, a student sees what is going on and why, as it
// happens, on a laptop, a phone or the class's interactive flat panel (touch):
//   • the wires light up: a wire glows while it carries a voltage (5 V or 3.3 V bright, a PWM pin in between) and stays
//     dark at 0 V; so "pin 13 HIGH → the LED's wire lights → the LED glows" can be seen on the bench itself
//   • a tag on every board pin in use: HIGH / LOW / PWM 47% / pulses / the voltage it reads
//   • a panel: the line of code running now, every pin in use (what it is joined to, out or in, its level and a strip of
//     the last three seconds, like a logic analyser), every part's live values, and "Just now": the last things that
//     changed, in words ("Pin 9 (Servo signal) → PWM", "Servo SG90 turned to 90°")
// Toggled from the tool bar (and opened by itself the first time Run is pressed, unless the student closed it once).
import { tx } from './i18n.js';
import { PARTS } from './parts.js';
import { esc } from './schoolkit.js';
import * as THREE from 'three';
import { wireMaterial } from './models.js';

const t3 = (en, hi, hg) => ({ en, hi, hg });
export const LW = {
  btn: t3('👁 What\'s happening', '👁 क्या हो रहा है', '👁 Kya ho raha hai'),
  idle: t3('Press Run. Then this shows what every pin and part is doing, as it happens, and the wires with voltage light up.', 'चलाइए दबाइए। फिर यहाँ दिखेगा कि हर पिन और पुर्ज़ा उसी पल क्या कर रहा है, और जिन तारों में वोल्टेज है वे चमकेंगे।', 'Run dabaiye. Phir yahan dikhega ki har pin aur part usi pal kya kar raha hai, aur jin wires mein voltage hai woh chamkenge.'),
  run: t3('Running', 'चल रहा है', 'Chal raha hai'), stop: t3('Stopped', 'रुका है', 'Ruka hai'),
  line: t3('Code now · line {n}', 'अभी कोड · लाइन {n}', 'Abhi code · line {n}'),
  pins: t3('Pins in use', 'काम में लगे पिन', 'Kaam mein lage pin'),
  parts: t3('Parts', 'पुर्ज़े', 'Parts'),
  log: t3('Just now', 'अभी-अभी', 'Abhi-abhi'),
  nolog: t3('Nothing has changed yet.', 'अभी तक कुछ नहीं बदला।', 'Abhi tak kuch nahi badla.'),
  out: t3('the board sends', 'बोर्ड भेजता है', 'board bhejta hai'), inn: t3('the board reads', 'बोर्ड पढ़ता है', 'board padhta hai'),
  pulses: t3('pulses {n}/s', 'पल्स {n}/s', 'pulse {n}/s'), pulseIn: t3('pulse {ms} ms', 'पल्स {ms} ms', 'pulse {ms} ms'), floating: t3('floating (not set)', 'फ़्लोटिंग (तय नहीं)', 'floating (tay nahi)'),
  glow: t3('Light running along a wire: it has a voltage on it now, and the current goes that way. A wire with no light is at 0 V.', 'जिस तार पर रोशनी दौड़ रही है उसमें अभी वोल्टेज है, और करंट उसी तरफ़ जा रहा है। बिना रोशनी वाला तार 0 V पर है।', 'Jis wire par roshni daud rahi hai usmein abhi voltage hai, aur current usi taraf ja raha hai. Bina roshni wala wire 0 V par hai.'),
  on: t3('on', 'चालू', 'on'), off: t3('off', 'बंद', 'band'),
  turned: t3('{p} turned to {a}', '{p} {a} पर घूमा', '{p} {a} par ghooma'),
  became: t3('{p}: {s}', '{p}: {s}', '{p}: {s}'),
  pinTo: t3('Pin {p} ({w}) → {s}', 'पिन {p} ({w}) → {s}', 'Pin {p} ({w}) → {s}'),
  ago: t3('{n} s ago', '{n} s पहले', '{n} s pehle'), now: t3('now', 'अभी', 'abhi'),
  close: t3('Close', 'बंद करें', 'Band karein'),
  ledL: t3('LED "L" on the board', 'बोर्ड पर लगी एलईडी "L"', 'Board par lagi LED "L"'),
  ser: t3('Serial Monitor: the last line', 'सीरियल मॉनिटर: आख़िरी लाइन', 'Serial Monitor: aakhri line'),
  tab: t3('👁 Live', '👁 लाइव', '👁 Live'),
};
const KEY = 'duet.robo.live.v1';
const store = { get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }, set(v) { try { localStorage.setItem(KEY, v); } catch (e) { /* private window */ } } };
const CSS = `#livepane{display:none;flex-direction:column;min-height:0;overflow:auto;border-top:1px solid var(--line,#2a3342);padding:8px 12px 12px;font:13px/1.35 Inter,system-ui,sans-serif;color:#f2ede4;-webkit-overflow-scrolling:touch}
#side.lv #livepane{display:flex;flex:0 0 52%}#side.lv #serpane{display:none!important}#side.lv #codepane{display:flex!important}
#livepane h4{margin:10px 0 4px;font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:#a39c90}#livepane .lv-h{display:flex;align-items:center;gap:8px}
#livepane .lv-h b{flex:1;font-size:14px}#livepane .lv-x{background:#232c3a;border:0;color:#f2ede4;border-radius:10px;min-width:40px;min-height:40px;font-size:18px;cursor:pointer}
#livepane .lv-st{font-size:12px;color:#9fd17a}#livepane .lv-st.off{color:#a39c90}#livepane .lv-code{background:#0b0f15;border-radius:8px;padding:6px 8px;font:12.5px/1.3 "Plex Mono",ui-monospace,monospace;color:#ffcf8a;white-space:pre;overflow:hidden;text-overflow:ellipsis;margin-top:4px}
#livepane .lv-p{display:grid;grid-template-columns:38px 1fr auto;gap:2px 8px;align-items:center;padding:4px 0;border-top:1px solid #1f2733}
#livepane .lv-n{font-weight:700;text-align:center;background:#232c3a;border-radius:6px;padding:3px 0}#livepane .lv-w{font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#livepane .lv-w i{font-style:normal;color:#ffcf8a;font-weight:700}
#livepane .lv-v{font-weight:700;font-size:12.5px;text-align:right;white-space:nowrap}#livepane .lv-v.hi{color:#ffb24a}#livepane .lv-v.lo{color:#7f8a9c}#livepane .lv-v.in{color:#7fd1ff}#livepane .lv-p svg{grid-column:2/4;width:100%;height:18px;display:block}
#livepane .lv-pt{font-size:12.5px;padding:2px 0}#livepane .lv-pt span{color:#7fd1ff}#livepane .lv-l{font-size:12.5px;padding:2px 0;color:#e8e2d6}#livepane .lv-l i{font-style:normal;color:#a39c90;margin-right:6px}
#livepane .lv-tip{font-size:12px;color:#a39c90;margin-top:6px}#livepane .lv-ser{font:12.5px/1.3 "Plex Mono",ui-monospace,monospace;color:#9ff0b0;background:#06080b;border-radius:8px;padding:5px 8px;white-space:pre-wrap;word-break:break-all}
.lv-tag{position:fixed;z-index:3;pointer-events:none;transform:translate(-50%,-150%);font:700 11px/1.2 Inter,system-ui,sans-serif;padding:2px 6px;border-radius:8px;white-space:nowrap;display:none;box-shadow:0 2px 6px #0007}
.lv-tag.hi{background:#ff9d2e;color:#1a1206}.lv-tag.lo{background:#3a4456;color:#e8e2d6}.lv-tag.in{background:#2d6f9e;color:#fff}
html.duet-board .lv-tag{font-size:calc(11px * var(--dbz,1))}`;

export function installLive(app) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const side = document.getElementById('side');
  const box = document.createElement('div'); box.id = 'livepane'; box.setAttribute('aria-live', 'off');
  const serpane = document.getElementById('serpane'); if (side) { if (serpane && serpane.parentNode === side) side.insertBefore(box, serpane.nextSibling); else side.appendChild(box); } else document.body.appendChild(box);
  // the side's own tabs: "Serial Monitor" or "Code" closes it (the tool bar's button and the pane's × open and close it)
  const tabs = document.getElementById('s-tabs'); const tab = null;
  if (tabs) for (const b of tabs.querySelectorAll('.tab')) b.addEventListener('click', () => { if (on) show(false, true); });
  const bar = document.getElementById('bar'); let btn = null;
  if (bar) { btn = document.createElement('button'); btn.className = 'tb'; btn.id = 'b-live'; const lab = document.getElementById('r-light'); bar.insertBefore(btn, lab ? lab.closest('label') : null); btn.onclick = () => show(!on, true); }
  let on = false, pins = [], pinsKey = '', tags = [], glowOn = false, last = {}, log = [], tSample = 0, tPanel = 0, tGlow = 0, built = '';
  const COL = { red: t3('red', 'लाल', 'laal'), yellow: t3('yellow', 'पीली', 'peeli'), green: t3('green', 'हरी', 'hari'), blue: t3('blue', 'नीली', 'neeli'), white: t3('white', 'सफ़ेद', 'safed'), orange: t3('orange', 'नारंगी', 'naarangi') };
  const nm = (p) => { const d = PARTS[p.type]; const n = d ? tx(d.name) : p.type; const c = p.props && p.props.color; return c && p.type === 'led' ? n + ' ' + (COL[c] ? tx(COL[c]) : c) : n; };
  const pinNm = (p, pid) => { const d = PARTS[p.type]; const q = d && d.pins.find((x) => x.id === pid); return q ? tx(q.name).split(':')[0].replace(/\s*\(.*\)\s*$/, '') : pid; };
  const vcc = () => app.lab.def.vcc || 5;

  function show(v, byHand) {
    on = !!v; if (side) side.classList.toggle('lv', on); if (btn) btn.classList.toggle('on', on); if (tab) tab.classList.toggle('on', on);
    if (byHand) store.set(on ? '1' : '0');
    if (on) { document.body.classList.remove('side-off'); if (innerWidth <= 980 && byHand) document.body.classList.add('code-open'); }
    if (app.layout) app.layout();
    if (!on) { glow(false); for (const t of tags) t.style.display = 'none'; } else { built = ''; render(true); }
  }
  // ---------------------------------------------------------------- what is joined to each board pin
  function findPins() {
    const lab = app.lab, def = lab.def, out = [], seen = new Set();
    for (const p of def.pins) {
      if (p.gpio === undefined || seen.has(p.gpio)) continue;
      const r = lab.uf.find('B:' + p.id); let who = null;
      for (const q of lab.parts) { if (!q.ep) continue; for (const [pid, e] of Object.entries(q.ep)) if (lab.uf.find(e) === r) { who = { part: q, pin: pid }; break; } if (who) break; }
      if (!who) continue; seen.add(p.gpio);
      out.push({ id: p.id, gpio: p.gpio, label: p.label || p.id, who: nm(who.part) + ' ' + pinNm(who.part, who.pin), hist: new Float32Array(90), hi: 0, edges: [], lvl: null, word: '' });
    }
    if (def.led !== undefined && !seen.has(def.led) && app.mode === 'lesson') { const lp = def.pins.find((q) => q.gpio === def.led); const mp = lab.mcu.pins && lab.mcu.pins[def.led]; if (lp && mp && mp.mode === 1) out.unshift({ id: lp.id, gpio: def.led, label: lp.label || lp.id, who: tx(LW.ledL), hist: new Float32Array(90), edges: [], lvl: null, word: '' }); }
    return out.slice(0, 10);
  }
  // ---------------------------------------------------------------- the state of a pin now
  // (a pin's short pulses, a microsecond trigger say, are too quick for the bench's picture: the board's own writes and
  // pulse readings are counted as they happen)
  const W8 = {}; // gpio -> { lv, sec (when this second began), cur, prev (rising writes this second, the second before), spike, pulse: { us, at } }
  const wOf = (g) => W8[g] || (W8[g] = { lv: 0, sec: 0, cur: 0, prev: 0, spike: false, pulse: null });
  const roll = (x, n) => { if (n - x.sec >= 1000) { x.prev = n - x.sec < 2000 ? x.cur : 0; x.cur = 0; x.sec = n; } };
  const clearW8 = () => { for (const k of Object.keys(W8)) delete W8[k]; };
  function hook() {
    const lab = app.lab; if (!lab || lab._liveHooked) return; lab._liveHooked = true;
    const ow = lab.onWrite.bind(lab); lab.onWrite = (pin, lv, t) => { const x = wOf(pin); if (lv && !x.lv) { roll(x, performance.now()); x.cur++; x.spike = true; } x.lv = lv ? 1 : 0; return ow(pin, lv, t); };
    const op = lab.pulse.bind(lab); lab.pulse = (pin, lv, t, timeout) => { const r = op(pin, lv, t, timeout); if (r && r.end > r.start) wOf(pin).pulse = { us: r.end - r.start, at: performance.now() }; return r; };
  }
  function sample(P, now) {
    const lab = app.lab, m = lab.mcu, mp = m.pins && m.pins[P.gpio]; if (!mp) return; const x = wOf(P.gpio);
    let v = 0, dir = 'in';
    P.servo = mp.servo && mp.servo.pin === P.gpio ? mp.servo : null;
    if (P.servo) { v = Math.max(0, Math.min(1, P.servo.angle() / 180)); dir = 'out'; }
    else if (mp.mode === 1) { const s = lab.pinStateFrame(P.gpio); v = s && s.out ? s.duty : 0; dir = 'out'; }
    else { const u = lab.voltageAt('B:' + P.id); P.floating = u === null; v = P.floating ? 0 : Math.max(0, Math.min(1, u / vcc())); }
    if (dir === 'out') P.floating = false;
    P.dir = dir; P.v = v; P.hist.copyWithin(0, 1); P.hist[P.hist.length - 1] = x.spike && !P.servo ? 1 : v; x.spike = false;
    roll(x, now); P.ups = Math.max(x.cur, x.prev); if (v >= 0.5) P.sawHi = now; // (a pin that went HIGH and was seen HIGH: not a too-short pulse)
    const d = v > 0.5 ? 1 : 0; if (P.lvl !== null && d !== P.lvl) { P.edges.push(now); } P.lvl = d;
    while (P.edges.length && now - P.edges[0] > 1000) P.edges.shift();
    P.pulse = x.pulse && now - x.pulse.at < 1500 ? x.pulse.us : null;
  }
  function wordOf(P) {
    if (P.servo) return { s: 'SERVO ' + Math.round(P.servo.angle()) + '°', c: 'hi' };
    const n = Math.max(P.ups || 0, Math.round(P.edges.length / 2));
    if (P.dir === 'out') { if (n >= 6 || (n >= 1 && P.v < 0.04 && !(P.sawHi && performance.now() - P.sawHi < 3500))) return { s: tx(LW.pulses, { n: Math.max(1, n) }), c: 'hi' }; if (P.v > 0.04 && P.v < 0.96) return { s: 'PWM ' + Math.round(P.v * 100) + '%', c: 'hi' }; return P.v >= 0.5 ? { s: 'HIGH', c: 'hi' } : { s: 'LOW', c: 'lo' }; }
    if (P.pulse) return { s: tx(LW.pulseIn, { ms: (P.pulse / 1000).toFixed(1) }), c: 'in' };
    if (P.floating) return { s: tx(LW.floating), c: 'lo' };
    const u = P.v * vcc(); if (P.edges.length >= 6) return { s: tx(LW.pulses, { n: Math.round(P.edges.length / 2) }), c: 'in' }; return { s: (u >= vcc() * 0.6 ? 'HIGH ' : u <= vcc() * 0.3 ? 'LOW ' : '') + u.toFixed(1) + ' V', c: 'in' };
  }
  // ---------------------------------------------------------------- what changed, in words
  function partWord(p) {
    const s = p.state || {};
    if (s.burnt) return '🔥';
    switch (p.type) {
      case 'led': return (s.b || 0) > 0.12 ? tx(LW.on) : tx(LW.off);
      case 'servo': case 'mg996r': return Math.round((s.angle || 0) / 10) * 10 + '°';
      case 'buzzer': return s.on ? '♪ ' + tx(LW.on) : tx(LW.off);
      case 'motor': case 'bomotor': return Math.abs(s.w || 0) > 1 ? tx(LW.on) : tx(LW.off);
    }
    if (typeof s.on === 'boolean') return s.on ? tx(LW.on) : tx(LW.off);
    if (typeof s.lit === 'boolean') return s.lit ? tx(LW.on) : tx(LW.off);
    if (typeof s.angle === 'number') return Math.round(s.angle / 10) * 10 + '°';
    return null;
  }
  function watchChanges(now) {
    const m = app.lab.mcu; if (m.state !== 'running') return;
    for (const p of app.lab.parts) {
      const w = partWord(p); if (w === null) continue; const k = 'p:' + p.uid; const L0 = last[k];
      if (!L0) { last[k] = { w, since: now, said: w }; continue; }
      if (w !== L0.w) { L0.w = w; L0.since = now; continue; }
      if (w !== L0.said && now - L0.since > 180) { L0.said = w; add(/°$/.test(w) ? tx(LW.turned, { p: nm(p), a: w }) : tx(LW.became, { p: nm(p), s: w }), now); }
    }
    for (const P of pins) {
      if (P.edges.length >= 4 || (P.ups || 0) >= 2 || P.servo || P.pulse) continue; // (a pin that pulses, a servo's signal, an echo: its row says so; the log keeps to slow changes)
      const w = wordOf(P).s; const k = 'g:' + P.gpio; const L0 = last[k];
      if (!L0) { last[k] = { w, since: now, said: w }; continue; }
      if (w !== L0.w) { L0.w = w; L0.since = now; continue; }
      if (w !== L0.said && now - L0.since > 150 && !/V$/.test(w)) { L0.said = w; add(tx(LW.pinTo, { p: P.label, w: P.who, s: w }), now); }
    }
  }
  function add(s, now) { log.unshift({ s, t: now }); if (log.length > 6) log.pop(); }

  // ---------------------------------------------------------------- the wires light up
  // (a wire is drawn as a few merged meshes: the coloured tube is the one with the wire's own colour material). A wire with
  // a voltage on it gets bright dashes running along it, away from the board's pin (the current going out to the part),
  // faster and brighter with more voltage: "the electricity goes this way".
  let dashTex = null;
  function dashes() {
    if (dashTex) return dashTex;
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 4; const c = cv.getContext('2d');
    const g = c.createLinearGradient(0, 0, 64, 0); g.addColorStop(0, 'rgba(255,240,170,0)'); g.addColorStop(0.35, 'rgba(255,244,190,1)'); g.addColorStop(0.55, 'rgba(255,250,220,1)'); g.addColorStop(0.75, 'rgba(255,240,170,0)'); g.addColorStop(1, 'rgba(255,240,170,0)');
    c.fillStyle = g; c.fillRect(0, 0, 64, 4); dashTex = new THREE.CanvasTexture(cv); dashTex.wrapS = THREE.RepeatWrapping; dashTex.colorSpace = THREE.SRGBColorSpace; return dashTex;
  }
  const flows = new Map(); // wire uid -> { o (the wire's object), ov (the dashes), m (their material), dir }
  const isTube = (mesh, w) => mesh.isMesh && mesh.material === wireMaterial(w.color);
  function dropFlow(uid) { const f = flows.get(uid); if (!f) return; if (f.ov.parent) f.ov.parent.remove(f.ov); f.m.map.dispose(); f.m.dispose(); flows.delete(uid); }
  function glow(want) {
    if (!want) for (const uid of [...flows.keys()]) dropFlow(uid);
    glowOn = want; app.stage.kick && app.stage.kick();
  }
  function glowLevels(now) {
    const lab = app.lab, view = app.view; if (!view || !view.wires) return; const run = lab.mcu.state === 'running' && lab.powered; const alive = new Set();
    for (const w of lab.wires) {
      const o = view.wires.get(w.uid); if (!o) continue; const u = lab.voltageAt(w.a); const lv = run && u !== null ? Math.max(0, Math.min(1, u / vcc())) : 0;
      let f = flows.get(w.uid); if (f && f.o !== o) { dropFlow(w.uid); f = null; } // (the wire was laid again: its object is new)
      if (lv < 0.03) { if (f) { f.ov.visible = false; alive.add(w.uid); } continue; } // (a blinking LED's wire: the dashes wait, hidden)
      if (!f) {
        let tube = null; o.traverse((mesh) => { if (!tube && isTube(mesh, w)) tube = mesh; }); if (!tube) continue;
        const pa = lab.epPos(w.a), pb = lab.epPos(w.b); const len = pa && pb ? Math.hypot(pa[0] - pb[0], pa[1] - pb[1], pa[2] - pb[2]) * 1.35 + 20 : 80;
        const map = dashes().clone(); map.needsUpdate = true; map.repeat.set(Math.max(2, len / 9), 1);
        const m = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
        const ov = new THREE.Group(); const dm = new THREE.Mesh(tube.geometry, m); dm.renderOrder = 5; dm.raycast = () => {}; ov.add(dm); o.add(ov); // (beside the wire's own meshes, which stay hidden: the view draws all wires as one batch; a group, so the batch leaves it alone)
        const fromB = w.b.startsWith('B:') && !w.a.startsWith('B:'); f = { o, ov, m, dir: fromB ? 1 : -1 }; flows.set(w.uid, f); // (u runs from end a to end b: the dashes move away from the board's end)
      }
      alive.add(w.uid); f.ov.visible = true;
      f.m.opacity = 0.35 + 0.65 * lv; f.m.map.offset.x = (f.m.map.offset.x + f.dir * (0.012 + 0.03 * lv)) % 1;
    }
    for (const uid of [...flows.keys()]) if (!alive.has(uid)) dropFlow(uid);
    if (app.stage.kick && [...flows.values()].some((f) => f.ov.visible)) app.stage.kick(); // (draw again: the dashes moved)
  }
  // ---------------------------------------------------------------- the pins' tags on the bench
  const hide = (t) => { if (t.style.display !== 'none') t.style.display = 'none'; };
  function placeTags() {
    const run = app.lab.mcu.state === 'running';
    if (!run) { for (const t of tags) hide(t); return; }
    while (tags.length < pins.length) { const d = document.createElement('div'); d.className = 'lv-tag'; d.style.display = 'none'; document.body.appendChild(d); tags.push(d); }
    const placed = [];
    tags.forEach((t, k) => {
      const P = pins[k]; if (!P) { hide(t); return; }
      const pos = app.lab.epPos('B:' + P.id); if (!pos) { hide(t); return; } const p = app.stage.toScreen(pos);
      if (p.z > 1 || p.x < 0 || p.y < 0 || p.x > innerWidth || p.y > innerHeight) { hide(t); return; }
      const w = wordOf(P); const txt = P.label + ' · ' + w.s, cls = 'lv-tag ' + w.c; let dirty = false;
      if (t.textContent !== txt) { t.textContent = txt; dirty = true; } if (t.className !== cls) t.className = cls; if (t.style.display !== 'block') { t.style.display = 'block'; dirty = true; }
      if (dirty || !t._tw) { t._tw = t.offsetWidth || 60; t._th = t.offsetHeight || 18; } // (measured only when its words change)
      const tw = t._tw, th = t._th; let y = p.y; // (neighbouring pins: their tags stack up, never on top of each other)
      for (let k2 = 0; k2 < 8 && placed.some((r) => Math.abs(r.x - p.x) < (r.w + tw) / 2 + 4 && Math.abs(r.y - y) < th + 2); k2++) y -= th + 3;
      placed.push({ x: p.x, y, w: tw }); t.style.left = p.x + 'px'; t.style.top = y + 'px';
    });
  }
  // ---------------------------------------------------------------- the panel
  function spark(svg, P) {
    const pl = svg.firstElementChild; if (!pl) return; let pts = '';
    for (let i = 0; i < P.hist.length; i++) pts += i + ',' + (18 - P.hist[i] * 16).toFixed(1) + ' ';
    pl.setAttribute('points', pts); pl.setAttribute('stroke', P.dir === 'out' ? '#ffb24a' : '#7fd1ff');
  }
  function render(force) {
    const lab = app.lab, m = lab.mcu, run = m.state === 'running', now = performance.now();
    const key = [run, pins.map((P) => P.gpio).join(), app.lang || '', app.lessonId].join('|');
    if (force || key !== built) {
      built = key;
      box.innerHTML = `<div class="lv-h"><b>${esc(tx(LW.btn))}</b><span class="lv-st" id="lv-st"></span><button class="lv-x" aria-label="${esc(tx(LW.close))}">×</button></div><div id="lv-code"></div>
        ${run ? '' : `<p class="lv-tip">${esc(tx(LW.idle))}</p>`}
        ${pins.length ? `<h4>${esc(tx(LW.pins))}</h4><div class="lv-tip" style="margin:0 0 4px">→ ${esc(tx(LW.out))} · ← ${esc(tx(LW.inn))}</div>${pins.map((P, k) => `<div class="lv-p"><span class="lv-n">${esc(P.label)}</span><span class="lv-w" id="lv-w${k}"></span><span class="lv-v" id="lv-v${k}"></span><svg id="lv-c${k}" viewBox="0 0 89 20" preserveAspectRatio="none"><polyline fill="none" stroke-width="1.6" vector-effect="non-scaling-stroke"></polyline></svg></div>`).join('')}` : ''}
        <h4>${esc(tx(LW.parts))}</h4><div id="lv-parts"></div><h4>${esc(tx(LW.log))}</h4><div id="lv-log"></div><div id="lv-ser"></div>${run ? `<p class="lv-tip">${esc(tx(LW.glow))}</p>` : ''}`;
      box.querySelector('.lv-x').onclick = () => show(false, true);
    }
    const stEl = box.querySelector('#lv-st'); if (stEl) { stEl.textContent = '● ' + tx(run ? LW.run : LW.stop); stEl.className = 'lv-st' + (run ? '' : ' off'); }
    const code = box.querySelector('#lv-code');
    if (code) { const L = run && m.L ? m.L : 0; const src = L ? (app.code().split('\n')[L - 1] || '').trim() : ''; code.innerHTML = L && src ? `<div class="lv-tip" style="margin:6px 0 0">${esc(tx(LW.line, { n: L }))}</div><div class="lv-code">${esc(src)}</div>` : ''; }
    pins.forEach((P, k) => {
      const w = box.querySelector('#lv-w' + k), v = box.querySelector('#lv-v' + k), cv = box.querySelector('#lv-c' + k); if (!w) return;
      const word = run ? wordOf(P) : { s: '—', c: 'lo' };
      w.innerHTML = `<i>${P.dir === 'out' ? '→' : '←'}</i> ${esc(P.who)}`; w.title = tx(P.dir === 'out' ? LW.out : LW.inn); v.textContent = word.s; v.className = 'lv-v ' + word.c; if (cv) spark(cv, P);
    });
    const pe = box.querySelector('#lv-parts');
    if (pe) { const rows = []; for (const p of lab.parts) { let s = ''; try { s = app.partLive(p); } catch (e) { s = ''; } if (s) rows.push(`<div class="lv-pt"><b>${esc(nm(p))}</b> · <span>${esc(s)}</span></div>`); if (rows.length >= 8) break; } pe.innerHTML = rows.join('') || '<div class="lv-pt" style="color:#a39c90">—</div>'; }
    const se = box.querySelector('#lv-ser');
    if (se) { const lines = String(app.serText || '').split('\n').map((x) => x.trim()).filter(Boolean); const lastL = lines[lines.length - 1]; se.innerHTML = lastL ? `<h4>${esc(tx(LW.ser))}</h4><div class="lv-ser">${esc(lastL.slice(0, 120))}</div>` : ''; }
    const le = box.querySelector('#lv-log');
    if (le) le.innerHTML = log.length ? log.map((x) => { const s = Math.round((now - x.t) / 1000); return `<div class="lv-l"><i>${esc(s < 1 ? tx(LW.now) : tx(LW.ago, { n: s }))}</i>${esc(x.s)}</div>`; }).join('') : `<div class="lv-l" style="color:#a39c90">${esc(tx(LW.nolog))}</div>`;
  }

  // ---------------------------------------------------------------- every frame
  const o = app.frame.bind(app);
  app.frame = (dt) => {
    o(dt);
    const now = performance.now(), lab = app.lab;
    if (app.xr && app.xr.session) { // in a headset: the light running along the wires only (it is part of the 3D bench), always while the sketch runs
      for (const t of tags) hide(t);
      if (now - tGlow > 33) { tGlow = now; if (lab.mcu.state === 'running') { if (!glowOn) glow(true); glowLevels(now); } else if (glowOn) glow(false); }
      return;
    }
    if (!on) { if (glowOn) glow(false); return; }
    hook();
    const lp = lab.mcu.pins && lab.def.led !== undefined ? lab.mcu.pins[lab.def.led] : null;
    const pk = lab.def.id + '|' + lab.parts.map((q) => q.uid).join() + '|' + lab.wires.map((w) => w.uid + w.a + w.b).join() + '|' + (lp ? lp.mode : ''); // (not lab.version: a pressed button rebuilds too)
    if (pk !== pinsKey) { pinsKey = pk; pins = findPins(); last = {}; built = ''; }
    if (now - tSample > 33) { tSample = now; for (const P of pins) sample(P, now); watchChanges(now); }
    if (now - tGlow > 33) { tGlow = now; if (lab.mcu.state === 'running') { if (!glowOn) glow(true); glowLevels(now); } else if (glowOn) glow(false); }
    placeTags();
    if (now - tPanel > 220) { tPanel = now; render(false); }
  };
  // the first Run opens it (unless the student closed it before); a new lesson starts a new "Just now"
  const r0 = app.run.bind(app);
  app.run = (...a) => { const res = r0(...a); log = []; last = {}; clearW8(); if (!on && store.get() !== '0' && !app.isPhoneish()) show(true, false); return res; };
  const ol = app.openLesson && app.openLesson.bind(app);
  if (ol) app.openLesson = (...a) => { log = []; last = {}; clearW8(); if (glowOn) glow(false); return ol(...a); };
  const lang = () => { if (btn) btn.innerHTML = esc(tx(LW.btn)); if (tab) tab.textContent = tx(LW.tab); pinsKey = ''; built = ''; }; // (the pins' names again, in the new language)
  lang(); const sl = app.setLang && app.setLang.bind(app); if (sl) app.setLang = (...a) => { const r = sl(...a); lang(); if (on) render(true); return r; };
  app.live = { show, info: () => ({ on, pins: pins.map((P) => ({ pin: P.label, who: P.who, dir: P.dir, v: P.v, word: wordOf(P).s })), log: log.map((x) => x.s), glow: glowOn }) };
}
