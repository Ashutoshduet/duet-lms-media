// Translation-completeness guard for Robotics Lab 360, the Quest class pages and the DUET STEM LMS app (Build 12).
// Run from the repository root: node --test devtools/i18n/i18n-guard.test.mjs
// It fails when a user-visible text exists in one language and not in the other two (English / हिन्दी / Hinglish),
// when the Hindi is just the English copied, when Hinglish is written in Devanagari, or when {placeholders} differ.
// Texts are the t3('English', 'हिन्दी', 'Hinglish') rows of every page script, the challenge's server answers, and the
// LMS app's words (Android resources + the page layer duet-app.js, which sends them to the app in the LMS language).
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync, existsSync} from 'node:fs';

const ROOT = new URL('../../', import.meta.url);
const read = rel => readFileSync(new URL(rel, ROOT), 'utf8');
const DEV = /[ऀ-ॿ]/;
// English that may stay the same in Hindi: names, technical words, code and numbers used as-is in our glossary
const SAME_OK = /^(?:[\s\d{}()[\].,:;·%°…–—\-/+×#?!'"“”’=<>*&|_^~@$\\★☆→←↻✓✕Ω°µ]|\{\w+\}|[A-Z0-9]{1,6}\b|DUET|STEM|Robotics|Lab|Arduino|Nano|Mega|ESP32|ESP8266|micro:bit|Raspberry|Pi|Python|Scratch|Wi-Fi|Bluetooth|USB|Serial|Monitor|OK|ms|mm|cm|kg|Hz|kHz|mA|V|A|W|Jugnu|Hinglish|English|हिन्दी|Quest|Meta|[a-z]+\(\)|[a-zA-Z_]+\.[a-zA-Z_.]+|pinMode|digitalWrite|analogWrite|analogRead|digitalRead|delay|setup|loop|Servo|LED|RGB|IR|PIR|LDR|DHT11|HC-SR04|PWM|GND|VCC|5V|3\.3V)*$/;
// names of boards, parts and pins, and code, that stay the same in every language
const SAME_WORDS = new Set(['Shell (MicroPython)', 'INPUT_PULLUP', '🐍 Python', 'ESP32 DevKit V1 (ESP32-WROOM-32)', 'Raspberry Pi 4 Model B', 'Raspberry Pi Pico (RP2040)', 'Pico', 'Echo', 'Trig', 'WiFi', 'def', '−: GND', 'GND (−)', '− : GND']);
const CODE = /^(?:\{[\w:]+\}[\s=]*)+$|[;{}]\s*$|^\w+\(\)$|^if \(|^".*"$/; // … and "text" a sketch prints on an LCD (English letters only) // Blockly field layouts like "{a} {op:CMP} {b}", code lines, function names
const holes = s => [...String(s).matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort().join(',');
function checkRow(where, en, hi, hg, problems) {
  if (en === '' && hi === '' && hg === '') return; // an intentionally empty text (an optional note) is empty in every language
  if (typeof en !== 'string' || !en.trim()) problems.push(`${where}: English is missing`);
  if (typeof hi !== 'string' || !hi.trim()) { problems.push(`${where}: हिन्दी is missing`); return; }
  if (typeof hg !== 'string' || !hg.trim()) { problems.push(`${where}: Hinglish is missing`); return; }
  // the Hindi may equal the English only when it is a name, code or technical word kept as-is (SAME_OK / SAME_WORDS)
  if (!SAME_OK.test(hi) && !SAME_WORDS.has(hi) && !CODE.test(hi) && (hi === en || !DEV.test(hi))) problems.push(`${where}: the Hindi is the English copied ("${hi.slice(0, 60)}")`);
  if (DEV.test(hg) && !DEV.test(en)) problems.push(`${where}: Hinglish must be in Latin letters ("${hg.slice(0, 60)}")`);
  if (holes(en) !== holes(hi) || holes(en) !== holes(hg)) problems.push(`${where}: {placeholders} differ ("${en.slice(0, 60)}")`);
}
const STR = String.raw`'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"`;
const T3 = new RegExp(`\\bt3\\(\\s*(${STR})\\s*,\\s*(${STR})\\s*,\\s*(${STR})\\s*\\)`, 'g');
const T3_TWO = new RegExp(`\\bt3\\(\\s*(${STR})\\s*,\\s*(${STR})\\s*\\)`, 'g');
const unq = x => new Function(`return ${x}`)();

// the page scripts whose words students and teachers see (lesson and part data included)
const FILES = ['class/teacher.js', 'class/plans.js', ...readdirSync(new URL('robotics/js/', ROOT)).filter(f => f.endsWith('.js')).map(f => `robotics/js/${f}`),
  ...['space/js/classlite.js', 'drone/js/classlite.js', 'robotics/js/classlite.js'].filter(f => existsSync(new URL(f, ROOT)))];

test('every t3() text of Robotics Lab 360 and the Quest class pages has English, हिन्दी and Hinglish', () => {
  const problems = []; let n = 0;
  for (const f of FILES) {
    const src = read(f);
    for (const m of src.matchAll(T3)) { n++; checkRow(`${f} "${unq(m[1]).slice(0, 50)}"`, unq(m[1]), unq(m[2]), unq(m[3]), problems); }
    for (const m of src.matchAll(T3_TWO)) problems.push(`${f}: t3() with only two languages ("${unq(m[1]).slice(0, 50)}")`);
  }
  assert.ok(n > 5000, `only ${n} texts found`);
  assert.deepEqual(problems, []);
});

test('the challenge server answers in Robotics Lab 360 (dcui.js E): every code and key, in all three languages', () => {
  const src = read('robotics/js/dcui.js');
  const start = src.indexOf('const E = {'), end = src.indexOf('\n};', start);
  assert.ok(start > 0 && end > start);
  const E = new Function('t3', `return ${src.slice(start + 10, end + 2)};`)((en, hi, hg) => ({en, hi, hg}));
  const problems = [];
  // the codes challenge.php sends (the same as before Build 12), the server's own answers, and the keys beside the codes
  const codes = ['csrf', 'login', 'profile', 'server', 'db', 'json', 'method', 'origin', 'perm', 'unknown', 'not_installed', 'bad_op', 'forbidden', 'school', 'round', 'student', 'closed', 'soon', 'band', 'task', 'join', 'tries', 'data', 'who', 'score', 'start', 'certs', 'rate', 'sub', 'open', 'late', 'decided', 'named', 'entry', 'name', 'dates', 'tasks', 'type'];
  const keys = ['teachers_only', 'admins_only', 'not_allowed', 'no_school', 'which_school', 'band_pick', 'band_empty', 'task_none', 'task_band', 'tries_left', 'tries_range', 'data_empty', 'code_long', 'circuit_bad', 'data_big', 'rate_day', 'rate_wait', 'rate_lookup', 'started_late', 'certs_sent', 'certs_late', 'certs_after', 'open_after', 'late_list', 'late_wait', 'tasks_max', 'tasks_pick', 'tasks_used', 'json_only'];
  for (const code of [...codes, ...keys]) if (!E[code]) problems.push(`dcui.js E: no words for "${code}"`);
  // the key first, then the code, then the server's own text – our own entries only (Build 13: a code like "constructor"
  // is not a word of ours, so the server's text is shown)
  assert.match(src, /txt: j && \(ownE\(j\.key\) \|\| ownE\(j\.code\)\)/);
  const own = src.match(/\nconst ownE = (.+);\n/); assert.ok(own, 'ownE');
  const ownE = new Function('E', `return ${own[1]};`)(E);
  for (const k of ['constructor', '__proto__', 'toString', 'hasOwnProperty', undefined, null, 7]) assert.equal(ownE(k), undefined, String(k));
  assert.equal(ownE('tries'), E.tries); assert.equal(ownE('tries_left'), E.tries_left);
  for (const [code, r] of Object.entries(E)) checkRow(`dcui.js E.${code}`, r.en, r.hi, r.hg, problems);
  assert.deepEqual(problems, []);
});

test('the LMS app: its own words exist in English, हिन्दी and Hinglish, and the page layer sends exactly the keys the app takes', () => {
  const xml = f => Object.fromEntries([...read(f).matchAll(/<string name="(\w+)">([^<]*)<\/string>/g)].map(m => [m[1], m[2]]));
  const en = xml('devtools/android/app/src/lms/res/values/lms_strings.xml'), hi = xml('devtools/android/app/src/lms/res/values-hi/lms_strings.xml');
  assert.deepEqual(Object.keys(hi).sort(), Object.keys(en).sort());
  const app = read('devtools/android/lms/web/duet-app.js');
  const S = new Function(`return ${app.slice(app.indexOf('{', app.indexOf('const S = {')), app.indexOf('\n  };', app.indexOf('const S = {')) + 4)};`)();
  const problems = [];
  for (const k of new Set([...Object.keys(S.en), ...Object.keys(S.hi), ...Object.keys(S.hng)])) if (typeof S.en[k] === 'string') checkRow(`duet-app.js S.${k}`, S.en[k], S.hi[k], S.hng[k], problems);
  const core = read('devtools/android/app/src/lms/java/in/duetpower/stem/shell/LmsCore.java');
  const keys = [...core.match(/WORD_KEYS = \{([^}]*)\}/)[1].matchAll(/"(\w+)"/g)].map(m => m[1]);
  const sent = [...app.match(/for \(const k of \[([^\]]*)\]\) w\[k\] = T\(k\)/)[1].matchAll(/'(\w+)'/g)].map(m => m[1]);
  assert.deepEqual(sent, keys, 'duet-app.js sends the keys LmsCore takes');
  for (const k of keys) if (!S.en[k] || !S.hi[k] || !S.hng[k]) problems.push(`duet-app.js: ${k} missing in a language`);
  assert.equal(keys.length, Object.keys(en).length, 'one page-layer word for each Android string');
  assert.deepEqual(problems, []);
});
