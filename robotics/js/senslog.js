// DUET Robotics Lab 360 – Sensor Log (Build 22): writes down a sensor's readings over time, as a table and a live
// graph, with the lowest, highest and average reading, pause, "mark this moment" and a CSV file to download. It reads
//   · a pin of the bench board (the voltage the 360 bench's circuit puts on it), or the same pin of a real board when one
//     is connected through "Send to my real board" (realboard.js), or
//   · a number the program prints (Serial.print / println), e.g. "Temp: 26.5" – by its label, or the first number.
// The solar, agri-tech and IoT kit lessons open it with a short task that links the readings to maths (average, range,
// rate of change) and science (why the reading changes). Our own panel and words; everything stays on this device.
import { tx } from './i18n.js';
import { esc, t3 } from './schoolkit.js';
import { realBoard } from './rblink.js';
import { reasonText } from './realboard.js';

export const MAX_ROWS = 5000, MIN_EVERY = 0.1;
export const EVERY = [0.1, 0.2, 0.5, 1, 2, 5, 10, 30];
const S = {
  btn: t3('📈 Sensor log', '📈 सेंसर लॉग', '📈 Sensor log'),
  title: t3('Sensor log', 'सेंसर लॉग', 'Sensor log'),
  what: t3('Reading', 'रीडिंग', 'Reading'), every: t3('Every', 'हर', 'Har'), from: t3('From', 'कहाँ से', 'Kahan se'),
  bench: t3('360 bench', '360 बेंच', '360 bench'), real: t3('Real board', 'असली बोर्ड', 'Asli board'), prog: t3('Your program', 'आपका प्रोग्राम', 'Aapka program'),
  pin: t3('Pin {p} (volts)', 'पिन {p} (वोल्ट)', 'Pin {p} (volts)'),
  printed: t3('Printed: first number', 'छपा हुआ: पहली संख्या', 'Print hua: pehla number'),
  printedL: t3('Printed: {l}', 'छपा हुआ: {l}', 'Print hua: {l}'),
  sec: t3('{n} s', '{n} सेकंड', '{n} sec'),
  start: t3('▶ Start', '▶ शुरू', '▶ Shuru'), pause: t3('⏸ Pause', '⏸ रोकिए', '⏸ Rokiye'), resume: t3('▶ Go on', '▶ आगे चलाइए', '▶ Aage chalaiye'),
  mark: t3('📍 Mark', '📍 निशान', '📍 Nishaan'), markPh: t3('note (optional)', 'नोट (चाहें तो)', 'note (chahein to)'),
  csv: t3('⬇ CSV file', '⬇ CSV फ़ाइल', '⬇ CSV file'), clear: t3('Clear', 'मिटाइए', 'Mitaiye'), close: t3('Close', 'बंद कीजिए', 'Band kijiye'),
  now: t3('Now', 'अभी', 'Abhi'), min: t3('Lowest', 'सबसे कम', 'Sabse kam'), max: t3('Highest', 'सबसे ज़्यादा', 'Sabse zyada'), avg: t3('Average', 'औसत', 'Average'), n: t3('Readings', 'रीडिंग', 'Readings'),
  time: t3('Time (s)', 'समय (सेकंड)', 'Time (sec)'), value: t3('Value', 'मान', 'Value'), note: t3('Mark', 'निशान', 'Nishaan'),
  empty: t3('Press Start: a reading is written down every few seconds. Run your program on the bench (or on your real board) at the same time.', '"शुरू" दबाइए: हर कुछ सेकंड में एक रीडिंग लिखी जाती है। साथ में अपना प्रोग्राम बेंच पर (या असली बोर्ड पर) चलाइए।', '"Shuru" dabaiye: har kuch second mein ek reading likhi jaati hai. Saath mein apna program bench par (ya asli board par) chalaiye.'),
  noPins: t3('This board has no analog pins to log: log a printed number instead.', 'इस बोर्ड में लॉग करने के लिए analog पिन नहीं हैं: इसके बजाय छपी हुई संख्या लॉग कीजिए।', 'Is board mein log karne ke liye analog pins nahi hain: iski jagah print hua number log kijiye.'),
  floating: t3('Nothing is connected to this pin on the bench: wire the sensor to it (or pick another pin).', 'बेंच पर इस पिन से कुछ नहीं जुड़ा: सेंसर को इससे जोड़िए (या दूसरा पिन चुनिए)।', 'Bench par is pin se kuch nahi juda: sensor ko isse jodiye (ya doosra pin chuniye).'),
  waitPrint: t3('Waiting for the program to print a number…', 'प्रोग्राम के कोई संख्या छापने का इंतज़ार…', 'Program ke koi number print karne ka intezaar…'),
  full: t3('Only the last {n} readings are kept.', 'सिर्फ़ आख़िरी {n} रीडिंग रखी जाती हैं।', 'Sirf aakhri {n} readings rakhi jaati hain.'),
  realOff: t3('No real board connected: connect one with 🔌 Real board, or log from the 360 bench.', 'कोई असली बोर्ड नहीं जुड़ा: 🔌 असली बोर्ड से जोड़िए, या 360 बेंच से लॉग कीजिए।', 'Koi asli board nahi juda: 🔌 Asli board se jodiye, ya 360 bench se log kijiye.'),
  realErr: t3('The real board did not answer: {why}', 'असली बोर्ड ने जवाब नहीं दिया: {why}', 'Asli board ne jawab nahi diya: {why}'),
  saved: t3('CSV saved: {f}', 'CSV सेव हुई: {f}', 'CSV save hui: {f}'),
  // inside the DUET Android app a web view cannot save a file: the CSV is copied, to paste into a spreadsheet or a note
  csvCopy: t3('⧉ Copy CSV', '⧉ CSV कॉपी कीजिए', '⧉ CSV copy kijiye'),
  copied: t3('CSV copied: paste it into a spreadsheet or a note.', 'CSV कॉपी हो गई: इसे किसी स्प्रेडशीट या नोट में पेस्ट कीजिए।', 'CSV copy ho gayi: ise kisi spreadsheet ya note mein paste kijiye.'),
  copyFail: t3('This phone did not let the app copy the CSV: the table above has the same numbers.', 'इस फ़ोन ने ऐप को CSV कॉपी नहीं करने दी: ऊपर की तालिका में वही संख्याएँ हैं।', 'Is phone ne app ko CSV copy nahi karne di: upar ki table mein wahi numbers hain.'),
  tryH: t3('Try this', 'यह करके देखिए', 'Ye karke dekhiye'),
  taskSolar: t3('Log the reading every second for one minute while you move the room-light slider slowly from dark to bright and back. Maths: find the lowest, highest and average reading, and the range (highest − lowest). Science: why does the reading follow the light? Mark the moment it gets dark enough for the lamp to switch on.', 'रूम-लाइट स्लाइडर को धीरे-धीरे अँधेरे से उजाले और वापस ले जाते हुए एक मिनट तक हर सेकंड रीडिंग लॉग कीजिए। गणित: सबसे कम, सबसे ज़्यादा और औसत रीडिंग, और रेंज (सबसे ज़्यादा − सबसे कम) निकालिए। विज्ञान: रीडिंग रोशनी के साथ क्यों बदलती है? जिस पल इतना अँधेरा हो कि लैंप जल जाए, उस पल पर निशान लगाइए।', 'Room-light slider ko dheere-dheere andhere se ujaale aur wapas le jaate hue ek minute tak har second reading log kijiye. Maths: sabse kam, sabse zyada aur average reading, aur range (sabse zyada − sabse kam) nikaaliye. Science: reading roshni ke saath kyon badalti hai? Jis pal itna andhera ho ki lamp jal jaye, us pal par nishaan lagaiye.'),
  taskAgri: t3('Log the soil (or water) reading every second. Start dry, then "water" the plant (its slider) and mark the moment. Maths: how many seconds from dry to wet, and how fast did the reading change per second? Science: which reading would you choose to start and stop the pump, and why?', 'मिट्टी (या पानी) की रीडिंग हर सेकंड लॉग कीजिए। सूखी मिट्टी से शुरू कीजिए, फिर पौधे को "पानी दीजिए" (उसका स्लाइडर) और उस पल पर निशान लगाइए। गणित: सूखे से गीले तक कितने सेकंड लगे, और हर सेकंड में रीडिंग कितनी बदली? विज्ञान: पंप चालू और बंद करने के लिए आप कौन-सी रीडिंग चुनेंगे, और क्यों?', 'Mitti (ya paani) ki reading har second log kijiye. Sookhi mitti se shuru kijiye, phir paudhe ko "paani dijiye" (uska slider) aur us pal par nishaan lagaiye. Maths: sookhe se geele tak kitne second lage, aur har second mein reading kitni badli? Science: pump on aur off karne ke liye aap kaun si reading chunenge, aur kyon?'),
  taskIot: t3('Log the sensor every 5 seconds for two minutes (temperature, light or the knob). Maths: find the average and the range, and say whether the line goes up, down or stays flat. Science: what in the room makes it change? Download the CSV and draw the graph in your notebook.', 'सेंसर को हर 5 सेकंड पर दो मिनट तक लॉग कीजिए (तापमान, रोशनी या नॉब)। गणित: औसत और रेंज निकालिए, और बताइए कि रेखा ऊपर जाती है, नीचे जाती है या सीधी रहती है। विज्ञान: कमरे में क्या चीज़ इसे बदलती है? CSV डाउनलोड करके अपनी कॉपी में ग्राफ़ बनाइए।', 'Sensor ko har 5 second par do minute tak log kijiye (temperature, roshni ya knob). Maths: average aur range nikaaliye, aur bataiye ki line upar jaati hai, neeche jaati hai ya seedhi rehti hai. Science: kamre mein kya cheez ise badalti hai? CSV download karke apni copy mein graph banaiye.'),
};
// the kit courses' lessons in the lab (DUET LMS, Build 5): Solar Energy Kit, Agri-Tech Kit, ESP32 IoT Kit
export const KIT_LESSONS = {
  solar: ['c_solar', 'knob', 'night', 'c_battlevel', 'f_panelshade_buzzer', 'tracker', 'f_solarpanel_servo', 'f_solarpump_pump'],
  agri: ['f_thirst_led', 'f_thirst_lcd', 'irrigate', 'f_pumprelay_pump', 'kisanws', 'greenhouse', 'f_valve_servo', 'smarttank', 'smartfarm', 'f_waterplant_pump'],
  iot: ['esp_meet', 'esp_hall', 'esp_knob', 'esp_touch', 'esp_wifi', 'smarthome4', 'esp_bt', 'esp_iot', 'wxcloud', 'esp_alarm'],
};
export const kitOf = (id) => (KIT_LESSONS.solar.includes(id) ? 'solar' : KIT_LESSONS.agri.includes(id) ? 'agri' : KIT_LESSONS.iot.includes(id) ? 'iot' : '');

// ------------------------------------------------------------ the numbers (pure: tested without a browser)
/** the numbers in a printed line: [{label, v}] – "Temp: 26.5 C, Hum=60" → Temp 26.5, Hum 60; "512" → '' 512 */
export function numbersIn(line) {
  const out = [], s = String(line || '').slice(0, 200); let m; const re = /([A-Za-zऀ-ॿ][\wऀ-ॿ()%°/.-]{0,24})\s*[:=]\s*(-?\d+(?:\.\d+)?)/g; const used = [];
  while ((m = re.exec(s))) { out.push({ label: m[1].trim().slice(0, 24), v: +m[2] }); used.push([m.index, m.index + m[0].length]); }
  const rest = s.split('').map((c, i) => (used.some(([a, b]) => i >= a && i < b) ? ' ' : c)).join('');
  for (const x of rest.matchAll(/(^|[^\w.])(-?\d+(?:\.\d+)?)(?![\w.])/g)) out.push({ label: '', v: +x[2] });
  return out.filter((x) => Number.isFinite(x.v));
}
export function stats(rows) {
  let n = 0, sum = 0, min = Infinity, max = -Infinity;
  for (const r of rows) if (r.v !== null && Number.isFinite(r.v)) { n++; sum += r.v; if (r.v < min) min = r.v; if (r.v > max) max = r.v; }
  return n ? { n, min, max, avg: sum / n, last: [...rows].reverse().find((r) => Number.isFinite(r.v)).v } : { n: 0, min: null, max: null, avg: null, last: null };
}
/** a cell a spreadsheet will never run as a formula: text that starts with = + - @ (or a tab / return) gets a ' in front */
export function csvCell(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : '';
  let s = String(v == null ? '' : v); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
export function toCsv(rows, head) {
  const lines = [head.map(csvCell).join(',')];
  for (const r of rows) lines.push([+r.t.toFixed(2), r.v === null ? '' : +(+r.v).toFixed(4), r.unit || '', r.src || '', r.mark || ''].map(csvCell).join(','));
  return '﻿' + lines.join('\r\n') + '\r\n';
}
/** a log: rows {t (s from the start), v, unit, src, mark}; at most MAX_ROWS (the oldest go first) */
export class SensorLog {
  constructor() { this.rows = []; this.dropped = 0; }
  add(row) { this.rows.push(row); if (this.rows.length > MAX_ROWS) { this.rows.splice(0, this.rows.length - MAX_ROWS); this.dropped++; } }
  mark(t, note) { const s = String(note || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 40) || '📍'; this.add({ t, v: null, unit: '', src: '', mark: s }); }
  clear() { this.rows = []; this.dropped = 0; }
  get values() { return this.rows.filter((r) => r.v !== null); }
}

// ------------------------------------------------------------ the panel
// the DUET Android app (its web view has no downloads)
const IN_APP = () => typeof window !== 'undefined' && !!window.DuetNative;
/** copy text (the Android web view: the async clipboard first, then a hidden text box); true when it was copied */
export async function copyText(text) {
  try { if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(text); return true; } } catch (e) { /* try the text box */ }
  try { const ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
    document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); return !!ok; } catch (e) { return false; }
}
export function installSensorLog(app) {
  const tabs = document.getElementById('s-tabs'); if (!tabs) return null;
  const btn = document.createElement('button'); btn.id = 'b-senslog'; btn.className = 'tab'; btn.type = 'button';
  const sp = tabs.querySelector('.sp'); tabs.insertBefore(btn, sp);
  const st = document.createElement('style'); st.textContent = `
#sl-panel{position:fixed;left:12px;bottom:76px;z-index:30;width:min(560px,calc(100vw - 24px));max-height:min(520px,calc(100vh - 140px));overflow:auto;display:flex;flex-direction:column;gap:6px;padding:10px 12px;background:rgba(14,18,26,.97);border:1px solid rgba(255,255,255,.13);border-radius:14px;box-shadow:0 14px 40px rgba(0,0,0,.45);color:#f2ede4;font-size:13px}
#sl-panel[hidden]{display:none}#sl-panel .sl-h{display:flex;align-items:center;gap:8px}#sl-panel .sl-h b{font-size:15px}#sl-panel .sl-h .sp{flex:1}
#sl-panel .sl-src{font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px;background:rgba(127,209,255,.16);color:#7fd1ff}#sl-panel .sl-src.real{background:rgba(63,174,90,.2);color:#9fe0ad}
#sl-panel .sl-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
#sl-panel select,#sl-panel input{background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);border-radius:8px;padding:6px 7px;color:#f2ede4;font-size:12.5px;min-width:0}
#sl-panel input{width:110px}#sl-panel .btn{padding:6px 10px;font-size:12.5px;border-radius:9px;background:rgba(255,255,255,.09);border:0;color:#f2ede4;font-weight:700;cursor:pointer}
#sl-panel .btn.go{background:#3fae5a;color:#06140a}#sl-panel .btn:disabled{opacity:.45}
#sl-panel .sl-stats{display:grid;grid-template-columns:repeat(5,1fr);gap:4px}#sl-panel .sl-stats div{background:rgba(255,255,255,.05);border-radius:8px;padding:4px 6px;text-align:center}
#sl-panel .sl-stats span{display:block;font-size:10.5px;color:#a39c90}#sl-panel .sl-stats b{font-size:14px;font-variant-numeric:tabular-nums}
#sl-panel canvas{width:100%;height:140px;background:#0a0d12;border-radius:9px;display:block}
#sl-panel .sl-tab{overflow:auto;max-height:120px;border-radius:8px;background:rgba(255,255,255,.03)}#sl-panel table{width:100%;border-collapse:collapse;font-size:12px;font-variant-numeric:tabular-nums}
#sl-panel th,#sl-panel td{padding:3px 6px;text-align:left;border-top:1px solid rgba(255,255,255,.06)}#sl-panel th{color:#a39c90;position:sticky;top:0;background:#151a23}
#sl-panel tr.mk td{color:#ffd76a}#sl-panel .sl-note{font-size:12px;color:#a39c90;margin:0}#sl-panel .sl-task{font-size:12.5px;line-height:1.45;margin:0;padding:6px 8px;border-left:3px solid #9fd17a;background:rgba(159,209,122,.08);border-radius:6px}
#b-senslog.on{color:#9fd17a}
@media (max-width:640px){#sl-panel{left:8px;right:8px;width:auto;bottom:8px;max-height:62vh}#sl-panel canvas{height:110px}#sl-panel .sl-stats b{font-size:12.5px}}
@media (max-height:520px){#sl-panel{top:58px;bottom:8px;max-height:none;width:min(520px,calc(100vw - 24px))}#sl-panel canvas{height:96px;flex:none}#sl-panel .sl-tab{max-height:none;flex:none}}`;
  document.head.appendChild(st);
  const panel = document.createElement('section'); panel.id = 'sl-panel'; panel.hidden = true; panel.setAttribute('aria-label', 'Sensor log');
  document.body.appendChild(panel);
  for (const k of ['pointerdown', 'pointermove', 'pointerup', 'wheel', 'keydown']) panel.addEventListener(k, (e) => e.stopPropagation());

  const log = new SensorLog();
  const V = { on: false, paused: false, what: '', every: 1, t0: 0, tPaused: 0, timer: 0, labels: [], lastPrinted: null, note: '', busy: false };
  const B = () => app.lab.def;
  const realApi = () => app.realBoard && app.realBoard._R;
  const realOn = () => { const R = realApi(); return !!(R && R.link && R.link.state.status === 'connected' && R.board && R.board.id === B().id); };
  function pinsOf() {
    const def = B(), rb = realBoard(def.id);
    if (rb) return rb.analog.map((p) => ({ p, name: rb.id === 'esp32' ? 'GPIO ' + p : 'A' + (p - 14) }));
    if (def.id === 'mega') return Array.from({ length: 16 }, (_, i) => ({ p: 54 + i, name: 'A' + i }));
    if (def.id === 'esp32') return [32, 33, 34, 35, 36, 39].map((p) => ({ p, name: 'GPIO ' + p }));
    return [];
  }
  function options() {
    const o = pinsOf().map((x) => ['pin:' + x.p, tx(S.pin, { p: x.name })]);
    o.push(['print:', tx(S.printed)]); for (const l of V.labels) o.push(['print:' + l, tx(S.printedL, { l })]);
    return o;
  }
  const fmt = (v) => (v === null || v === undefined || !Number.isFinite(v) ? '—' : Math.abs(v) >= 100 ? v.toFixed(1) : v.toFixed(Math.abs(v) >= 10 ? 2 : 3));
  const now = () => (V.paused ? V.tPaused : (performance.now() - V.t0) / 1000);
  function render() {
    const opts = options(); if (!V.what || !opts.some(([v]) => v === V.what)) V.what = opts[0] ? opts[0][0] : 'print:';
    const kit = app.mode === 'lesson' ? kitOf(app.lessonId) : '';
    const real = realOn() && V.what.startsWith('pin:');
    panel.innerHTML = `<div class="sl-h"><b>📈 ${esc(tx(S.title))}</b><span class="sl-src${real ? ' real' : ''}">${esc(tx(V.what.startsWith('print') ? S.prog : real ? S.real : S.bench))}</span><span class="sp"></span><button class="btn" data-a="x" aria-label="${esc(tx(S.close))}">✕</button></div>
      ${kit ? `<p class="sl-task"><b>${esc(tx(S.tryH))}:</b> ${esc(tx(S['task' + kit[0].toUpperCase() + kit.slice(1)]))}</p>` : ''}
      <div class="sl-row"><label>${esc(tx(S.what))} <select data-a="what">${opts.map(([v, n]) => `<option value="${esc(v)}"${v === V.what ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
        <label>${esc(tx(S.every))} <select data-a="every">${EVERY.map((e) => `<option value="${e}"${e === V.every ? ' selected' : ''}>${esc(tx(S.sec, { n: String(e) }))}</option>`).join('')}</select></label></div>
      <div class="sl-row"><button class="btn${V.on && !V.paused ? '' : ' go'}" data-a="go">${esc(tx(!V.on ? S.start : V.paused ? S.resume : S.pause))}</button>
        <input data-a="note" maxlength="40" placeholder="${esc(tx(S.markPh))}" value="${esc(V.note)}"><button class="btn" data-a="mark"${V.on ? '' : ' disabled'}>${esc(tx(S.mark))}</button>
        <button class="btn" data-a="csv"${log.rows.length ? '' : ' disabled'}>${esc(tx(IN_APP() ? S.csvCopy : S.csv))}</button><button class="btn" data-a="clear"${log.rows.length ? '' : ' disabled'}>${esc(tx(S.clear))}</button></div>
      <div class="sl-stats" id="sl-stats"></div><canvas id="sl-g" width="1060" height="280" aria-hidden="true"></canvas>
      <p class="sl-note" id="sl-msg" role="status"></p><div class="sl-tab"><table><thead><tr><th>${esc(tx(S.time))}</th><th>${esc(tx(S.value))}</th><th>${esc(tx(S.note))}</th></tr></thead><tbody id="sl-rows"></tbody></table></div>`;
    panel.querySelector('[data-a=x]').onclick = () => toggle(false);
    panel.querySelector('[data-a=what]').onchange = (e) => { V.what = e.target.value; V.lastPrinted = null; render(); };
    panel.querySelector('[data-a=every]').onchange = (e) => { V.every = Math.max(MIN_EVERY, +e.target.value || 1); if (V.on && !V.paused) schedule(); };
    panel.querySelector('[data-a=note]').oninput = (e) => { V.note = e.target.value; };
    panel.querySelector('[data-a=go]').onclick = () => { if (!V.on) start(); else if (V.paused) resume(); else pause(); };
    panel.querySelector('[data-a=mark]').onclick = () => { log.mark(now(), V.note); V.note = ''; render(); };
    panel.querySelector('[data-a=csv]').onclick = () => download();
    panel.querySelector('[data-a=clear]').onclick = () => { log.clear(); V.on = false; V.paused = false; clearInterval(V.timer); render(); };
    draw();
  }
  function msg(s) { const m = panel.querySelector('#sl-msg'); if (m) m.textContent = s || ''; }
  function draw() {
    if (panel.hidden) return;
    const vals = log.values, s = stats(vals), unit = V.what.startsWith('pin:') ? ' V' : '';
    const box = panel.querySelector('#sl-stats'); if (!box) return;
    for (const [k, off] of [['csv', !log.rows.length], ['clear', !log.rows.length], ['mark', !V.on]]) { const el = panel.querySelector(`[data-a=${k}]`); if (el && el.disabled !== off) el.disabled = off; }
    box.innerHTML = [[S.now, s.last], [S.min, s.min], [S.max, s.max], [S.avg, s.avg]].map(([k, v]) => `<div><span>${esc(tx(k))}</span><b>${esc(fmt(v))}${v === null ? '' : unit}</b></div>`).join('') + `<div><span>${esc(tx(S.n))}</span><b>${s.n}</b></div>`;
    const rows = panel.querySelector('#sl-rows'); const last = log.rows.slice(-60).reverse();
    rows.innerHTML = last.map((r) => (r.v === null ? `<tr class="mk"><td>${r.t.toFixed(1)}</td><td>📍</td><td>${esc(r.mark)}</td></tr>` : `<tr><td>${r.t.toFixed(1)}</td><td>${esc(fmt(r.v))}${unit}</td><td></td></tr>`)).join('');
    msg(!V.on && !log.rows.length ? tx(S.empty) : log.dropped ? tx(S.full, { n: String(MAX_ROWS) }) : V.on && V.what.startsWith('print') && !vals.length ? tx(S.waitPrint) : '');
    const c = panel.querySelector('#sl-g'), g = c.getContext('2d'); const W = c.width, H = c.height, P = 34;
    g.clearRect(0, 0, W, H); g.fillStyle = '#0a0d12'; g.fillRect(0, 0, W, H);
    if (!vals.length) return;
    const t1 = Math.max(now(), vals[vals.length - 1].t, 1), tA = Math.max(0, log.rows[0].t);
    let lo = s.min, hi = s.max; if (hi - lo < 1e-6) { lo -= 1; hi += 1; } const pad = (hi - lo) * 0.08; lo -= pad; hi += pad;
    const X = (t) => P + (W - P - 8) * (t - tA) / Math.max(1e-6, t1 - tA), Y = (v) => H - 18 - (H - 30) * (v - lo) / (hi - lo);
    g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 1; g.fillStyle = '#a39c90'; g.font = '18px system-ui,sans-serif';
    for (let k = 0; k <= 4; k++) { const v = lo + (hi - lo) * k / 4, y = Y(v); g.beginPath(); g.moveTo(P, y); g.lineTo(W - 8, y); g.stroke(); g.fillText(fmt(v), 2, y + 6); }
    g.strokeStyle = 'rgba(255,215,106,.35)'; g.setLineDash([6, 6]); g.beginPath(); g.moveTo(P, Y(s.avg)); g.lineTo(W - 8, Y(s.avg)); g.stroke(); g.setLineDash([]);
    for (const r of log.rows) if (r.v === null) { const x = X(r.t); g.strokeStyle = '#ffd76a'; g.beginPath(); g.moveTo(x, 6); g.lineTo(x, H - 18); g.stroke(); }
    g.strokeStyle = '#7fd1ff'; g.lineWidth = 3; g.beginPath(); vals.forEach((r, i) => { const x = X(r.t), y = Y(r.v); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke();
    if (vals.length < 120) { g.fillStyle = '#7fd1ff'; for (const r of vals) { g.beginPath(); g.arc(X(r.t), Y(r.v), 3.5, 0, 7); g.fill(); } }
  }
  async function sample() {
    if (!V.on || V.paused || V.busy) return;
    const t = now(), w = V.what;
    if (w.startsWith('print:')) { if (V.lastPrinted !== null) { log.add({ t, v: V.lastPrinted, unit: '', src: 'print', mark: '' }); V.lastPrinted = null; } draw(); return; }
    const p = +w.slice(4), def = B();
    if (realOn()) {
      const R = realApi(), rb = realBoard(def.id); V.busy = true;
      try { const raw = await R.link.readAnalog(p); log.add({ t, v: raw / rb.analogMax * rb.vcc, unit: 'V', src: 'real', mark: '' }); }
      catch (e) { msg(tx(S.realErr, { why: e && e.code ? reasonText(e.code, e.args) : String(e && e.message) })); }
      finally { V.busy = false; }
    } else {
      let v = NaN; try { v = app.lab.readPin(p, app.lab.mcu.t); } catch (e) { /* */ }
      if (!Number.isFinite(v)) { msg(tx(S.floating)); return; }
      log.add({ t, v, unit: 'V', src: 'bench', mark: '' });
    }
    draw();
  }
  function schedule() { clearInterval(V.timer); V.timer = setInterval(sample, Math.max(MIN_EVERY, V.every) * 1000); }
  function start() { if (!log.rows.length) V.t0 = performance.now(); V.on = true; V.paused = false; schedule(); sample(); render(); }
  function pause() { V.tPaused = now(); V.paused = true; clearInterval(V.timer); render(); }
  function resume() { V.t0 = performance.now() - V.tPaused * 1000; V.paused = false; schedule(); render(); }
  function download() {
    const head = [tx(S.time), tx(S.value), 'unit', 'source', tx(S.note)];
    const csv = toCsv(log.rows, head);
    if (IN_APP()) { copyText(csv).then((ok) => app.toast(tx(ok ? S.copied : S.copyFail), ok ? '' : 'bad', 6000)); return csv; }
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const name = `sensor-log-${(app.lessonId || 'free').replace(/[^\w-]/g, '')}-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.csv`;
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); app.toast(tx(S.saved, { f: name }), '', 4000);
    return csv;
  }
  // numbers the program prints: every complete line the Serial Monitor shows at the right speed
  if (app.rt && typeof app.rt.onSerialLine === 'function') {
    const on0 = app.rt.onSerialLine.bind(app.rt);
    app.rt.onSerialLine = function (ln) {
      try {
        const nums = numbersIn(ln); let fresh = false;
        for (const x of nums) if (x.label && !V.labels.includes(x.label) && V.labels.length < 8) { V.labels.push(x.label); fresh = true; }
        if (V.what.startsWith('print:')) { const want = V.what.slice(6); const hit = want ? nums.find((x) => x.label === want) : nums[0]; if (hit) V.lastPrinted = hit.v; }
        if (fresh && !panel.hidden && !V.on) render();
      } catch (e) { /* the log never stops the lab */ }
      return on0(ln);
    };
  }
  function toggle(show) {
    panel.hidden = !show; btn.classList.toggle('on', show); btn.setAttribute('aria-pressed', String(show));
    if (show) render(); else { /* keeps logging while hidden: reopening shows it all */ }
  }
  function label() { btn.textContent = tx(S.btn); if (!panel.hidden) render(); }
  btn.onclick = () => toggle(panel.hidden);
  const renderAll0 = app.renderAll.bind(app); app.renderAll = function () { renderAll0(); label(); };
  for (const f of ['openLesson', 'openFree']) if (typeof app[f] === 'function') { const f0 = app[f].bind(app); app[f] = function (...a) { const r = f0(...a); V.labels = []; if (!panel.hidden) render(); return r; }; }
  setInterval(() => { if (!panel.hidden && V.on && !V.paused) { const s = panel.querySelector('.sl-src'); const real = realOn() && V.what.startsWith('pin:'); if (s && s.classList.contains('real') !== real) render(); } }, 1000);
  label();
  const api = { log, open: () => toggle(true), close: () => toggle(false), start, pause, resume, mark: (n) => { log.mark(now(), n); draw(); }, download, sample, state: () => ({ on: V.on, paused: V.paused, what: V.what, every: V.every, rows: log.rows.length, labels: V.labels.slice(), stats: stats(log.values) }), set: (o) => { Object.assign(V, o); render(); } };
  app.sensorLog = api;
  return api;
}
