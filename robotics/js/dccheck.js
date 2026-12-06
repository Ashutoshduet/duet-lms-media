// DUET STEM Challenge (Build 9): the automatic checker of Robotics Lab 360 tasks. Pure logic, no page: it runs in the
// lab (Check my work), in dcverify.html (the organiser's re-verify page, in the organiser's browser) and in node tests.
// A submission is the bench as data plus the sketch:  {circuit: {v, board, parts: [{type, props, at, rot}], wires:
// [{a, b}]}, code}. The checker builds a fresh bench from it with the lab's own engine (sim.js: the netlist, the circuit
// solver, the simulated Uno) and runs short experiments:
//   wiring probes   – the checker's own tiny sketches: "pin 9 HIGH: which LED lights?", "tone on pin 8: does a buzzer
//                     sound?", "press the button: does pin 2 read LOW?" – the lab's own circuit decides, so any correct
//                     layout passes, wherever the parts sit on the breadboard;
//   behaviour runs  – the student's sketch on that bench, with the inputs a test sets (a distance, the room light, a
//                     button press at a time), watching the outputs every 10 ms of simulated time.
// The simulated clock never depends on the device's speed (the wall-clock budget is switched off here), so the same
// submission and seed always give the same result. Results: {score 0-100, tests: [{id, ok, pts, max, why}], cv}.
import { Lab } from './sim.js';
import { compile } from './cpp.js';
import { BOARDS } from './boards.js';
import { PARTS } from './parts.js';
import { L as LANG, msg } from './i18n.js';

export const DC_LAB_ENGINE = 1;           // the checker's version (with the task's own v: "lab-1.<v>")
const MAX_PARTS = 80, MAX_WIRES = 200, MAX_CODE = 30000;
const MAX_SERIAL = 65536; // what one run keeps of the Serial Monitor (a sketch printing without a pause stops being read there)
const t3 = (en, hi, hg) => ({ en, hi, hg });
export { t3 };

/* ---------------------------------------------------------------- the bench as data */
/** The live bench (app.lab) as plain data: parts in their order, wires with free parts' terminals as T:#<index>:<pin>. */
export function snapshot(lab) {
  const idx = new Map(lab.parts.map((p, i) => [p.uid, i]));
  const ep = (e) => String(e).replace(/^T:([^:]+):/, (m, uid) => (idx.has(uid) ? 'T:#' + idx.get(uid) + ':' : m));
  return {
    v: 1, board: (lab.def && lab.def.id) || 'uno',
    parts: lab.parts.map((p) => ({ type: p.type, props: Object.assign({}, p.props), at: Object.assign({}, p.at), rot: p.rot || 0 })),
    wires: lab.wires.map((w) => ({ a: ep(w.a), b: ep(w.b) })),
  };
}
const clean = (s, n) => String(s == null ? '' : s).slice(0, n);
/** A fresh bench from the data (anything unknown or too big is left out; a part that does not fit is left out too). */
export function buildLab(circuit) {
  const c = circuit && typeof circuit === 'object' ? circuit : {};
  const lab = new Lab(boardOf(c));
  lab.mcu.budget = 1e9; // the simulated time is the same on every device
  loadInto(lab, c);
  return lab;
}
/** the board a circuit asks for: a C++ board of the lab, else the Uno (Python boards have no challenge tasks) */
export const boardOf = (c) => (c && BOARDS[c.board] && !BOARDS[c.board].compile ? c.board : 'uno');
/** puts the circuit's parts and wires on a bench that is empty (the checker's own, or the lab's for a replay) */
export function loadInto(lab, circuit) {
  const c = circuit && typeof circuit === 'object' ? circuit : {};
  const map = [];
  const parts = Array.isArray(c.parts) ? c.parts.slice(0, MAX_PARTS) : [];
  parts.forEach((p, i) => {
    if (!p || !PARTS[p.type]) { map[i] = null; return; }
    const props = {}; for (const [k, v] of Object.entries(p.props || {})) if (typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean') props[clean(k, 24)] = typeof v === 'string' ? clean(v, 40) : v;
    const at = p.at && typeof p.at === 'object' ? (p.at.hole !== undefined ? { hole: clean(p.at.hole, 8) } : { x: +p.at.x || 0, z: +p.at.z || 0 }) : { x: 0, z: 160 };
    const q = lab.addPart(p.type, props, at, (+p.rot | 0) & 3);
    map[i] = q ? q.uid : null;
  });
  const fix = (e) => { const s = clean(e, 40); const m = /^T:#(\d+):(.+)$/.exec(s); if (!m) return s; const u = map[+m[1]]; return u ? 'T:' + u + ':' + m[2] : null; };
  const wires = Array.isArray(c.wires) ? c.wires.slice(0, MAX_WIRES) : [];
  for (const w of wires) { if (!w) continue; const a = fix(w.a), b = fix(w.b); if (a && b && /^[BHT]:/.test(a) && /^[BHT]:/.test(b)) lab.addWire(a, b); }
  lab.partOf = (i) => (map[i] ? lab.parts.find((p) => p.uid === map[i]) || null : null);
}

/* ---------------------------------------------------------------- a seeded random number (tests that vary) */
export function rng(seed) { let a = (seed >>> 0) || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/* ---------------------------------------------------------------- one checking session */
const serialOf = (lab) => { let s = ''; for (const o of lab.mcu.ser.take()) s += String.fromCharCode(...o.bytes); return s; };
const pinName = (p) => (typeof p === 'string' ? p : String(p));

export class Ctx {
  constructor(sub, seed) {
    this.sub = sub && typeof sub === 'object' ? sub : {};
    this.circuit = this.sub.circuit || {};
    this.code = clean(this.sub.code, MAX_CODE);
    this.r = rng(seed || 1); this.cache = new Map();
  }
  pick(list) { return list[Math.floor(this.r() * list.length) % list.length]; }
  between(a, b) { return Math.round(a + this.r() * (b - a)); }
  fresh() { return buildLab(this.circuit); }
  board() { const l = this.fresh(); return l.def; }
  /** the student's sketch compiled for the bench's board: {ok, errors} (errors with their text in 3 languages) */
  compiled() {
    if (this.cache.has('cc')) return this.cache.get('cc');
    const r = compile(this.code, this.board());
    if (!r.ok) {
      const e = r.errors[0] || {}; const keep = LANG.lang; const why = {};
      for (const l of ['en', 'hi', 'hg']) { LANG.lang = l; try { why[l] = msg(e); } catch (x) { why[l] = String(e.code || 'error'); } }
      LANG.lang = keep; if (!why.en || !why.en.trim() || !r.errors.length) Object.assign(why, NO_CODE); r.why = why;
    }
    this.cache.set('cc', r); return r;
  }
  /** runs a sketch on a fresh bench: ms of simulated time in 10 ms steps; each(lab, t) sets the inputs; returns a trace */
  runOn(src, ms, each, setup) {
    const lab = this.fresh(); if (setup) setup(lab);
    const c = typeof src === 'string' ? compile(src, lab.def) : src;
    if (!c.ok) return { ok: false, errors: c.errors };
    lab.run(c);
    const tr = { ok: true, lab, frames: [], serial: '', burnt: false, fuse: false, err: null };
    lab.on((type, d) => { if (type === 'burn') tr.burnt = true; if (type === 'fuse') tr.fuse = true; if (type === 'error' && !tr.err) tr.err = d; });
    for (let t = 0; t < ms; t += 10) {
      if (each) each(lab, t);
      lab.step(10);
      const out = serialOf(lab); // (always taken from the board, so nothing piles up there)
      if (tr.serial.length < MAX_SERIAL) tr.serial += out.slice(0, MAX_SERIAL - tr.serial.length);
      tr.frames.push(this.sample(lab, t + 10));
    }
    return tr;
  }
  sample(lab, t) {
    const f = { t, led: {}, ledb: {}, tone: 0, servo: {}, motor: {}, rgb: {} };
    lab.parts.forEach((p, i) => {
      if (p.type === 'led') { const o = lab.obs.leds[p.uid]; f.led[i] = o && o.on && !p.state.burnt ? 1 : 0; f.ledb[i] = p.state.burnt ? 0 : Math.round((p.state.b || 0) * 1000) / 1000; }
      else if (p.type === 'rgb') { const ch = p.state.ch || {}; f.rgb[i] = { R: (ch.R || 0) > 0.0015, G: (ch.G || 0) > 0.0015, B: (ch.B || 0) > 0.0015 }; }
      else if (p.type === 'servo') f.servo[i] = Math.round(p.state.angle * 10) / 10;
      else if (p.type === 'motor') f.motor[i] = Math.abs(p.state.w || 0);
    });
    for (const s of lab.sounds) if (s.kind === 'tone') f.tone = Math.max(f.tone, s.f);
    return f;
  }
  /** the student's sketch: same as runOn, with a compile check first */
  run(ms, each, setup) { const c = this.compiled(); if (!c.ok) return { ok: false, compile: c }; return this.runOn(c, ms, each, setup); }

  /* -------- wiring probes (the checker's own sketches; cached) -------- */
  memo(k, fn) { if (!this.cache.has(k)) this.cache.set(k, fn()); return this.cache.get(k); }
  /** index of an LED (of this colour, when given) that lights with the pin HIGH and is dark with it LOW; -1 if none */
  led(pin, color) {
    return this.memo('led' + pin + (color || ''), () => {
      const hi = this.runOn(`void setup(){ pinMode(${pin}, OUTPUT); digitalWrite(${pin}, HIGH); } void loop(){}`, 300);
      const lo = this.runOn(`void setup(){ pinMode(${pin}, OUTPUT); digitalWrite(${pin}, LOW); } void loop(){}`, 300);
      if (!hi.ok || !lo.ok) return -1;
      const a = hi.frames[hi.frames.length - 1], b = lo.frames[lo.frames.length - 1];
      for (const [i, on] of Object.entries(a.led)) {
        const p = hi.lab.parts[+i];
        if (on && !b.led[i] && !p.state.burnt && (!color || p.props.color === color)) return +i;
      }
      return -1;
    });
  }
  /** an LED on the pin that burnt out when the pin went HIGH (no resistor) */
  ledBurns(pin) {
    return this.memo('burn' + pin, () => { const hi = this.runOn(`void setup(){ pinMode(${pin}, OUTPUT); digitalWrite(${pin}, HIGH); } void loop(){}`, 300); return hi.ok && hi.lab.parts.some((p) => (p.type === 'led' || p.type === 'rgb') && p.state.burnt); });
  }
  /** which colours of an RGB LED each pin lights: {R: i|-1, G, B} for pins {R: 9, G: 10, B: 11} */
  rgb(pins) {
    return this.memo('rgb' + JSON.stringify(pins), () => {
      const out = {};
      for (const [c, pin] of Object.entries(pins)) {
        const hi = this.runOn(`void setup(){ pinMode(${pin}, OUTPUT); digitalWrite(${pin}, HIGH); } void loop(){}`, 300);
        const f = hi.ok ? hi.frames[hi.frames.length - 1] : null; out[c] = -1;
        if (f) for (const [i, ch] of Object.entries(f.rgb)) if (ch[c] && !Object.entries(ch).some(([k, v]) => k !== c && v)) out[c] = +i;
      }
      return out;
    });
  }
  /** a buzzer sounds when the pin plays a tone */
  buzzer(pin) { return this.memo('bz' + pin, () => { const r = this.runOn(`void setup(){ tone(${pin}, 1000); } void loop(){}`, 200); return r.ok && r.frames.slice(-5).some((f) => f.tone > 900 && f.tone < 1100); }); }
  /** index of a servo that follows the pin (write 30, then 150); -1 if none */
  servo(pin) {
    return this.memo('sv' + pin, () => {
      const r = this.runOn(`#include <Servo.h>\nServo s; void setup(){ s.attach(${pin}); s.write(30); delay(700); s.write(150); } void loop(){}`, 1500);
      if (!r.ok) return -1;
      const a = r.frames[60], b = r.frames[r.frames.length - 1];
      for (const i of Object.keys(b.servo)) if (Math.abs(a.servo[i] - 30) < 6 && Math.abs(b.servo[i] - 150) < 6) return +i;
      return -1;
    });
  }
  /** index of a motor that spins with the pin HIGH and stays still with it LOW; -1 if none */
  motor(pin) {
    return this.memo('mo' + pin, () => {
      const hi = this.runOn(`void setup(){ pinMode(${pin}, OUTPUT); digitalWrite(${pin}, HIGH); } void loop(){}`, 1000);
      const lo = this.runOn(`void setup(){ pinMode(${pin}, OUTPUT); digitalWrite(${pin}, LOW); } void loop(){}`, 1000);
      if (!hi.ok || !lo.ok) return -1;
      const a = hi.frames[hi.frames.length - 1], b = lo.frames[lo.frames.length - 1];
      for (const i of Object.keys(a.motor)) if (a.motor[i] > 150 && b.motor[i] < 40) return +i;
      return -1;
    });
  }
  /** index of a push button that pulls the pin LOW when pressed (pin with INPUT_PULLUP, or an outside pull-up/-down
      resistor: pressing it changes what the pin reads); -1 if none */
  button(pin) {
    return this.memo('bt' + pin, () => {
      const src = (mode) => `void setup(){ Serial.begin(115200); pinMode(${pin}, ${mode}); } void loop(){ Serial.print(digitalRead(${pin})); delay(20); }`;
      const btns = (this.fresh().parts).map((p, i) => (p.type === 'button' ? i : -1)).filter((i) => i >= 0);
      for (const i of btns) for (const mode of ['INPUT_PULLUP', 'INPUT']) {
        const r = this.runOn(src(mode), 1200, (lab, t) => { const b = lab.parts[i]; const want = t >= 600; if (!!b.state.pressed !== want) { b.state.pressed = want; lab.rebuild(); } });
        if (!r.ok) continue;
        const s = r.serial; const a = s.slice(5, 25), b = s.slice(-20);
        if (a.length >= 10 && b.length >= 10 && /^0+$|^1+$/.test(a) && /^0+$|^1+$/.test(b) && a[0] !== b[0]) return i;
      }
      return -1;
    });
  }
  /** analogRead(ach) while one input changes: [{x, v}] for the values xs (kind: 'pot' | 'light' | 'temp'); null when the
      pin is not driven by anything (a pin connected to nothing picks up the room's hum: its readings jump about, so a
      floating pin can never pass for a sensor by chance) */
  analog(ach, kind, xs) {
    return this.memo('an' + ach + kind + xs.join(','), () => {
      const out = [];
      for (const x of xs) {
        const r = this.runOn(`void setup(){ Serial.begin(115200); } void loop(){ Serial.println(analogRead(${ach})); delay(50); }`, 400, null, (lab) => setInput(lab, kind, x));
        if (!r.ok) return null;
        const vals = r.serial.trim().split(/\r?\n/).map(Number).filter((n) => !Number.isNaN(n));
        const tail = vals.slice(-4);
        if (tail.length >= 2 && Math.max(...tail) - Math.min(...tail) > 8) return null;
        out.push({ x, v: vals.length ? vals[vals.length - 1] : -1 });
      }
      return out;
    });
  }
  /** the HC-SR04 measures a distance through trig/echo: true when 30 cm reads 28-32 */
  sonar(trig, echo) {
    return this.memo('so' + trig + echo, () => {
      const src = `void setup(){ Serial.begin(115200); pinMode(${trig}, OUTPUT); pinMode(${echo}, INPUT); } void loop(){ digitalWrite(${trig}, LOW); delayMicroseconds(2); digitalWrite(${trig}, HIGH); delayMicroseconds(10); digitalWrite(${trig}, LOW); long t = pulseIn(${echo}, HIGH, 30000); Serial.println(t * 0.034 / 2); delay(60); }`;
      const r = this.runOn(src, 600, null, (lab) => setInput(lab, 'dist', 30));
      if (!r.ok) return false;
      const v = r.serial.trim().split(/\r?\n/).map(Number).filter((n) => !Number.isNaN(n));
      return v.length > 0 && Math.abs(v[v.length - 1] - 30) <= 2;
    });
  }
  /** a knob's position for "x of the way up": up = the way analogRead(ach) grows, however the knob is wired */
  knob(ach, x) { const r = this.analog(ach, 'pot', [0.1, 0.9]); return r && r[1].v < r[0].v ? 1 - x : x; }
  /** a part of this type in the circuit: its index, or -1 */
  has(type) { const ps = Array.isArray(this.circuit.parts) ? this.circuit.parts : []; return ps.findIndex((p) => p && p.type === type); }
}

/** sets one input of the bench: kind 'dist' (cm, every HC-SR04), 'light' (0..1 room light), 'temp' (°C), 'pot' (0..1,
    every knob), 'ir' (cm in front of every IR sensor) */
export function setInput(lab, kind, x) {
  if (kind === 'light') { lab.env.light = x; }
  else if (kind === 'temp') { lab.env.temp = x; }
  else for (const p of lab.parts) {
    if (kind === 'dist' && (p.type === 'hcsr04' || p.type === 'hcsr04f')) p.state.dist = x;
    if (kind === 'pot' && p.type === 'pot') p.state.pos = x;
    if (kind === 'ir' && p.type === 'ir') p.state.dist = x;
  }
  lab.stateV++; lab.instKey = null;
}
export function press(lab, i, on) { const b = lab.parts[i]; if (b && !!b.state.pressed !== on) { b.state.pressed = on; lab.rebuild(); } }

/* ---------------------------------------------------------------- trace helpers (for the tasks' tests) */
/** the on/off runs of a signal over the frames: [{v, t0, t1}] (t in ms) */
export function runs(frames, get) {
  const out = []; let cur = null;
  for (const f of frames) { const v = get(f) ? 1 : 0; if (!cur || cur.v !== v) { if (cur) cur.t1 = f.t - 10; cur = { v, t0: f.t - 10, t1: f.t }; out.push(cur); } else cur.t1 = f.t; }
  return out;
}
export const near = (a, b, tol) => Math.abs(a - b) <= tol;
export const lastOf = (frames, ms) => frames.filter((f) => f.t > frames[frames.length - 1].t - ms);
export const at = (frames, ms) => frames[Math.min(frames.length - 1, Math.max(0, Math.round(ms / 10) - 1))];

/* ---------------------------------------------------------------- the check */
const NO_CODE = t3('it needs void setup() { } and void loop() { }.', 'इसमें void setup() { } और void loop() { } चाहिए।', 'Ismein void setup() { } aur void loop() { } chahiye.');
const FAIL_CODE = t3('Your code does not build: {why}', 'आपका कोड नहीं बनता: {why}', 'Aapka code build nahi hota: {why}');
const FAIL_CRASH = t3('This test stopped with an error in the checker.', 'यह टेस्ट जाँचने वाले में गड़बड़ी से रुक गया।', 'Yeh test checker mein error se ruk gaya.');
/** Checks a submission against a task: every test of the task, its points, and why it failed (3 languages). */
export function checkLab(task, sub, seed = 1) {
  // the lab's own small randomness (sensor noise, a floating pin's hum) comes from the seed during a check, so the same
  // submission and seed always give the same result; the check runs in one go, so nothing else sees this Math.random
  const keep = Math.random; Math.random = rng((seed ^ 0x9e3779b9) >>> 0);
  try { return checkWith(task, sub, seed); } finally { Math.random = keep; }
}
function checkWith(task, sub, seed) {
  const t0 = Date.now(); const K = new Ctx(sub, seed);
  const tests = []; let score = 0;
  const cc = K.compiled();
  for (const T of task.tests) {
    let why = null;
    if (T.code !== false && !cc.ok) why = { t: FAIL_CODE, a: cc.why };
    else {
      try { const r = T.run(K); why = r ? (r.t ? r : { t: r }) : null; }
      catch (e) { why = { t: FAIL_CRASH }; if (typeof console !== 'undefined') console.warn('dc check', task.id, T.id, e); }
    }
    const ok = !why; if (ok) score += T.pts;
    tests.push({ id: T.id, ok, pts: ok ? T.pts : 0, max: T.pts, label: T.label, why: why ? fillWhy(why) : null });
  }
  return { score: Math.min(100, score), tests, cv: 'lab-' + DC_LAB_ENGINE + '.' + (task.v || 1), seed, ms: Date.now() - t0 };
}
/** a failure message with its {placeholders} filled, per language ({a: {why: {en, hi, hg}}} or plain values) */
function fillWhy(w) {
  const out = {};
  for (const l of ['en', 'hi', 'hg']) {
    const src = (w.t && (w.t[l] || w.t.en)) || '';
    out[l] = String(src).replace(/\{(\w+)\}/g, (m, k) => { const v = w.a && w.a[k]; return v == null ? '' : typeof v === 'object' ? (v[l] || v.en || '') : String(v); });
  }
  return out;
}
export { pinName };
