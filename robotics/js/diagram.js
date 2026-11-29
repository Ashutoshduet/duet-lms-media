// DUET Robotics Lab 360: the wiring diagram, drawn the way Tinkercad Circuits shows a circuit: a flat view from above
// of the finished bench, every board pin in use named (D9, 5V, GND), every part with its pins named, every wire in its
// own colour with a number, and a table of the same numbers: "from this pin → to that pin". The wire (or part) the
// current step asks for glows, so a student sees where it goes before laying it.
// Made from the lesson itself: the bench is built once, out of sight, exactly as the lesson's steps build it (the setup,
// then every place and wire step at its ghost), so every lesson in every batch has one.
//   model(id)                    the finished bench (cached): board, breadboard, parts, wires with their step numbers
//   svg(id, { step, crop, w })   the drawing as an SVG string; step: the step to light up; crop: only around that step
//   rows(id, step)               the table: { n, from, to, color, state: 'ready' | 'done' | 'now' | 'todo' }
//   pinMap(id)                   for every part: each pin and the board pin (or part) it ends up joined to
import { Lab } from './sim.js';
import { LessonRT } from './lessonrt.js';
import { BOARDS, BB, holeAt } from './boards.js';
import { PARTS, pinsOf, fmtOhm } from './parts.js';
import { BY_ID } from './lessons.js';
import { tx } from './i18n.js';

const t3 = (en, hi, hg) => ({ en, hi, hg });
export const DW = {
  title: t3('🔌 Wiring diagram', '🔌 वायरिंग डायग्राम', '🔌 Wiring diagram'),
  btn: t3('🔌 Diagram', '🔌 डायग्राम', '🔌 Diagram'),
  sub: t3('The finished circuit, seen from above. Each wire has a number: lay them in that order. The one that glows is this step\'s.',
    'पूरा सर्किट, ऊपर से। हर तार पर एक नंबर है: इसी क्रम में लगाइए। जो चमक रहा है, वह इस क़दम का है।',
    'Poora circuit, upar se. Har wire par ek number hai: isi order mein lagaiye. Jo chamak raha hai, woh is step ka hai.'),
  n: t3('#', '#', '#'), from: t3('From', 'कहाँ से', 'Kahan se'), to: t3('To', 'कहाँ तक', 'Kahan tak'), col: t3('Wire', 'तार', 'Wire'),
  ready: t3('already on the bench', 'बेंच पर पहले से', 'bench par pehle se'), done: t3('✓ done', '✓ हो गया', '✓ ho gaya'),
  now: t3('▶ this step', '▶ यह क़दम', '▶ yeh step'), todo: t3('to do', 'करना है', 'karna hai'),
  pins: t3('Where each part\'s pins go', 'हर पुर्ज़े के पिन कहाँ जाते हैं', 'Har part ke pin kahan jaate hain'),
  part: t3('Part', 'पुर्ज़ा', 'Part'), pin: t3('Its pin', 'उसका पिन', 'Uska pin'), goes: t3('Joined to', 'किससे जुड़ा', 'Kisse juda'),
  nothing: t3('— (not joined yet)', '— (अभी नहीं जुड़ा)', '— (abhi nahi juda)'),
  placeHere: t3('Put it here', 'यहाँ लगाइए', 'Yahan lagaiye'),
  noWires: t3('No wires in this project: the parts plug straight into the board.', 'इस प्रोजेक्ट में तार नहीं: पुर्ज़े सीधे बोर्ड में लगते हैं।', 'Is project mein wire nahi: parts seedhe board mein lagte hain.'),
  colours: { black: t3('black', 'काला', 'kaala'), red: t3('red', 'लाल', 'laal'), yellow: t3('yellow', 'पीला', 'peela'), green: t3('green', 'हरा', 'hara'), blue: t3('blue', 'नीला', 'neela'), orange: t3('orange', 'नारंगी', 'naarangi'), white: t3('white', 'सफ़ेद', 'safed'), purple: t3('purple', 'बैंगनी', 'baingani') },
  rail: { tp: t3('top + rail', 'ऊपर की + रेल', 'upar ki + rail'), tn: t3('top − rail', 'ऊपर की − रेल', 'upar ki − rail'), bp: t3('bottom + rail', 'नीचे की + रेल', 'neeche ki + rail'), bn: t3('bottom − rail', 'नीचे की − रेल', 'neeche ki − rail') },
  hole: t3('breadboard {h}', 'ब्रेडबोर्ड {h}', 'breadboard {h}'),
  pinOf: t3('{b} pin {p}', '{b} पिन {p}', '{b} pin {p}'),
};
const HEX = { black: '#26262b', red: '#d8342c', yellow: '#f0c419', green: '#2e9e44', blue: '#2369d8', orange: '#f07c1a', white: '#f4f4f4', purple: '#8a43d0' };
const hexOf = (c) => HEX[c] || (typeof c === 'string' && c[0] === '#' ? c : typeof c === 'number' ? '#' + c.toString(16).padStart(6, '0') : '#f0c419');
const SHORT_TAG = { uno: 'Uno', nano: 'Nano', mega: 'Mega', esp32: 'ESP32', pico: 'Pico', pi4: 'Pi' };
const SHORT = { uno: 'Arduino Uno', nano: 'Arduino Nano', mega: 'Arduino Mega', esp32: 'ESP32', pico: 'Raspberry Pi Pico', pi4: 'Raspberry Pi 4' };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const nm = (o) => tx(o).split(' (')[0];

// ------------------------------------------------------------ the finished bench
const CACHE = new Map();
export function model(id) { const M0 = model0(id); if (M0) wordsFor(M0.lab.def); return M0; }
function wordsFor(def) { BOARDWORD = def && !/^(uno|nano|mega)$/.test(def.id) ? SHORT[def.id] || nm(def.name) : null; } // (set again by each call that writes words)
function model0(id) {
  if (CACHE.has(id)) return CACHE.get(id);
  const L = BY_ID[id]; if (!L) return null;
  let M = null;
  try {
    const lab = new Lab(); const app = { lab, code: () => L.code || '', world: null, onStepDone() {}, onLessonComplete() {} };
    const rt = new LessonRT(app); rt.open(id);
    const wires = []; const parts = new Map(); // uid -> step index (-1: already on the bench)
    for (const p of lab.parts) parts.set(p.uid, -1);
    (L.setup.wires || []).forEach(([a, b], k) => { const w = lab.wires[k]; if (w) wires.push({ w, step: -1, spec: [a, b] }); });
    L.steps.forEach((s, i) => {
      if (s.k === 'place') { const q = s.place; if (!lab.byTag(q.tag)) { const p = lab.addPart(q.type, q.props, q.at, q.rot, q.tag); if (p) parts.set(p.uid, i); } }
      if (s.k === 'wire') { const g = rt.ghostWire(s.wire); if (g) { const w = lab.addWire(g[0], g[1]); if (w) wires.push({ w, step: i, spec: s.wire }); } }
    });
    M = { L, lab, wires, parts, board: lab.def };
    // free parts (a servo, a motor, a robot) far out on the mat come closer, so the board and breadboard are not shrunk
    // to fit the empty mat in between (moved on this copy of the bench only; their wires follow them)
    const [dx, dz] = [0, 0]; void shift; // (kept where they are on the bench: the same picture as the student's own bench)
    if (dx || dz) for (const p of lab.parts) if (PARTS[p.type] && PARTS[p.type].mount === 'free') lab.movePart(p, Object.assign({}, p.at, { x: p.at.x + dx, z: p.at.z + dz }));
  } catch (e) { console.warn('diagram', id, e); M = null; }
  CACHE.set(id, M); if (CACHE.size > 40) CACHE.delete(CACHE.keys().next().value);
  return M;
}

// ------------------------------------------------------------ names
function partLabel(p) { const def = PARTS[p.type]; if (!def) return p.type; let n = nm(def.name); if (p.type === 'resistor' && p.props && p.props.ohms) n += ' ' + fmtOhm(p.props.ohms); if (p.type === 'led' && p.props && p.props.color) n += ' (' + p.props.color + ')'; return n; }
let BOARDWORD = null; // the board the words are for: "Arduino" in a part's pin name reads "ESP32" on an ESP32 lesson
function boardify(s) { return BOARDWORD && typeof s === 'string' ? s.replace(/Arduino(?! (Uno|Nano|Mega))/g, BOARDWORD) : s; }
function pinLabel(def, pid) { const pin = def && def.pins.find((q) => q.id === pid); return pin ? boardify(tx(pin.name).split(':')[0]) : pid; }
export function epName(M, ep) { // a lab endpoint in words: "Arduino Uno pin 9", "breadboard 50j", "top + rail", "HC-SR04 · Trig"
  const lab = M.lab, def = lab.def, bn = SHORT[def.id] || nm(def.name); wordsFor(def);
  if (ep.startsWith('B:')) { const pin = def.pins.find((p) => p.id === ep.slice(2)); return tx(DW.pinOf, { b: bn, p: pin ? pin.label || pin.id : ep.slice(2) }); }
  if (ep.startsWith('H:')) {
    const h = holeAt(ep.slice(2)); if (!h) return ep;
    const owner = holeOwner(M, ep.slice(2)); if (owner) return owner;
    if (h.rail) return tx(DW.rail[h.rail]);
    const bp = boardPinInStrip(M, h); if (bp) return tx(DW.pinOf, { b: bn, p: bp }) + (bp.hole === h.id ? '' : ' · ' + tx(DW.hole, { h: h.col + h.row }));
    const mate = stripOwner(M, h); if (mate) return mate + ' · ' + tx(DW.hole, { h: h.col + h.row });
    return tx(DW.hole, { h: h.col + h.row });
  }
  if (ep.startsWith('T:')) { const [, uid, pid] = ep.split(':'); const p = lab.parts.find((x) => x.uid === uid); return p ? partLabel(p) + ' · ' + pinLabel(PARTS[p.type], pid) : ep; }
  return ep;
}
function boardPinInStrip(M, h) { // a board standing on the breadboard: its pin in this strip of five ("D27"), or null
  const lab = M.lab, def = lab.def; if (!def.bb || !h || h.rail) return null;
  for (const [pid, hid] of lab.bbMap().pin) { const o = holeAt(hid); if (o && o.strip === h.strip) { const pin = def.pins.find((p) => p.id === pid); const l = new String(pin ? pin.label || pid : pid); l.hole = hid; return l; } }
  return null;
}
function stripOwner(M, h) { // a part's leg in the same strip of five (the wire joins it there)
  for (const p of M.lab.parts) for (const [pid, hid] of Object.entries(p.holes || {})) { const o = holeAt(hid); if (o && o.strip === h.strip) return partLabel(p) + ' ' + pinLabel(PARTS[p.type], pid); }
  return null;
}
function holeOwner(M, hid) { // a part's leg in this very hole
  for (const p of M.lab.parts) for (const [pid, h] of Object.entries(p.holes || {})) if (h === hid) return partLabel(p) + ' · ' + pinLabel(PARTS[p.type], pid) + ` (${holeAt(h).col}${holeAt(h).row})`;
  return null;
}

function shortName(M, ep) { // on the drawing: "pin 9", "5V", "+ rail", "HC-SR04 VCC", "50f"
  const lab = M.lab, def = lab.def; wordsFor(def);
  if (ep.startsWith('B:')) { const pin = def.pins.find((p) => p.id === ep.slice(2)); const l = pin ? pin.label || pin.id : ep.slice(2); return /^\d+$/.test(l) ? 'pin ' + l : l; }
  if (ep.startsWith('H:')) { const h = holeAt(ep.slice(2)); if (!h) return ep; if (h.rail) return (h.rail.endsWith('p') ? '+' : '−') + ' rail';
    const bp = boardPinInStrip(M, h); if (bp) return (SHORT_TAG[def.id] || def.short || '') + ' ' + bp + ' (' + h.col + h.row + ')';
    for (const p of lab.parts) for (const [pid, hid] of Object.entries(p.holes || {})) { const o = holeAt(hid); if (o && o.strip === h.strip) return shortPart(p) + ' ' + pid + ' (' + h.col + h.row + ')'; }
    return h.col + h.row; }
  if (ep.startsWith('T:')) { const [, uid, pid] = ep.split(':'); const p = lab.parts.find((x) => x.uid === uid); return p ? shortPart(p) + ' ' + pid : ep; }
  return ep;
}
function ownerPart(M, ep) { // the part whose leg is at (or in the same strip as) this end
  const lab = M.lab;
  if (ep.startsWith('T:')) { const uid = ep.split(':')[1]; return lab.parts.find((x) => x.uid === uid) || null; }
  if (ep.startsWith('H:')) { const h = holeAt(ep.slice(2)); if (!h || h.rail) return null; for (const p of lab.parts) for (const hid of Object.values(p.holes || {})) { const o = holeAt(hid); if (o && o.strip === h.strip) return p; } }
  return null;
}
// the two ends a wire step asks for on the student's own bench (the holes it would take there), in words
export function liveEnds(lab, eps) { const M = { lab }; return (eps || []).map((e, k) => ({ k: k ? 'B' : 'A', name: shortName(M, e), long: epName(M, e) })); }
// the two ends of the step's wire, for the line under the drawing: [{ k: 'A', name }, { k: 'B', name }]
export function nowEnds(id, step) { const M = model(id); if (!M) return []; const x = M.wires.find((w) => w.step === step); return x ? [{ k: 'A', name: shortName(M, x.w.a), long: epName(M, x.w.a) }, { k: 'B', name: shortName(M, x.w.b), long: epName(M, x.w.b) }] : []; }
function shortPart(p) { const n = partLabel(p); const m = /\b([A-Z]{2,}[\w-]*\d[\w-]*)\b/.exec(n); return m ? m[1] : n.split(' ').slice(0, 2).join(' '); }

// ------------------------------------------------------------ the table and the pin map
export function rows(id, step) {
  const M = model(id); if (!M) return [];
  return M.wires.map(({ w, step: si }, k) => ({
    n: k + 1, from: epName(M, w.a), to: epName(M, w.b), color: w.color, hex: hexOf(w.color),
    state: si < 0 ? 'ready' : step === undefined ? 'todo' : si < step ? 'done' : si === step ? 'now' : 'todo', step: si,
  }));
}
export function pinMap(id) { // { part, pins: [{ pin, to }] } for every part: what each pin is joined to (board pins first)
  const M = model(id); if (!M) return [];
  const lab = M.lab, uf = lab.uf, def = lab.def, bn = SHORT[def.id] || nm(def.name); const out = []; wordsFor(def);
  const boardOn = (key) => { const r = uf.find(key); const got = []; const seen = new Set();
    for (const p of def.pins) { if (uf.find('B:' + p.id) !== r || /^(IOREF|NC)$/.test(p.id)) continue; const lbl = /^GND/.test(p.id) || p.net === 'GND' ? 'GND' : p.label || p.id; if (!seen.has(lbl)) { seen.add(lbl); got.push(lbl); } }
    return got; };
  for (const p of lab.parts) {
    const pdef = PARTS[p.type]; if (!pdef || !p.ep) continue;
    const pins = pdef.pins.map((q) => {
      const key = p.ep[q.id]; const b = boardOn(key);
      let to = b.length ? tx(DW.pinOf, { b: bn, p: b.join(' / ') }) : '';
      if (!to) { const r = uf.find(key); const others = []; for (const o of lab.parts) { if (o === p || !o.ep) continue; for (const [k2, e2] of Object.entries(o.ep)) if (uf.find(e2) === r) others.push(partLabel(o) + ' · ' + pinLabel(PARTS[o.type], k2)); } to = others.slice(0, 2).join(', '); }
      return { pin: boardify(tx(q.name)), to: to || tx(DW.nothing) };
    });
    out.push({ part: partLabel(p), pins });
  }
  return out;
}

// ------------------------------------------------------------ the drawing
const PAD = 7;
function boardBox(M) { // the board's outline in bench mm: a polygon
  const lab = M.lab, def = lab.def;
  if (def.bb) { const pts = def.pins.map((p) => lab.epPos('B:' + p.id)); return rectAround(pts, 3.2); }
  const [w, d] = def.size || [68.58, 53.34]; const bx = lab.board.x, bz = lab.board.z;
  if (def.outline) return def.outline.map(([x, y]) => [bx + x - w / 2, bz + d / 2 - y]);
  return [[bx - w / 2, bz - d / 2], [bx + w / 2, bz - d / 2], [bx + w / 2, bz + d / 2], [bx - w / 2, bz + d / 2]];
}
function rectAround(pts, m) { let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const p of pts) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[2] ?? p[1]); z1 = Math.max(z1, p[2] ?? p[1]); } return [[x0 - m, z0 - m], [x1 + m, z0 - m], [x1 + m, z1 + m], [x0 - m, z1 + m]]; }
function partPins(M, p) { const def = PARTS[p.type]; return def.pins.map((q) => { const ep = def.mount === 'bb' ? 'H:' + p.holes[q.id] : 'T:' + p.uid + ':' + q.id; const pos = posOf(M, ep); return { id: q.id, x: pos[0], z: pos[2], label: q.id }; }); }
// where to draw an endpoint: as on the bench, but free parts (a servo, a motor, a robot) far out on the mat are drawn
// closer, so the board and breadboard are not shrunk to fit the empty mat in between
function posOf(M, ep) { return M.lab.epPos(ep); }
function shift(M) {
  const lab = M.lab; const bench = boardBox(M).slice(); if (usesBB(M)) { const [w, d] = BB.size; bench.push([lab.bb.x - w / 2, lab.bb.z - d / 2], [lab.bb.x + w / 2, lab.bb.z + d / 2]); }
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const [x, z] of bench) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  let f0 = Infinity, f1 = -Infinity, g0 = Infinity, g1 = -Infinity, any = false;
  const take = (x, z) => { any = true; f0 = Math.min(f0, x); f1 = Math.max(f1, x); g0 = Math.min(g0, z); g1 = Math.max(g1, z); };
  for (const p of lab.parts) { if (!PARTS[p.type] || PARTS[p.type].mount === 'bb') continue; take(p.at.x - 22, p.at.z - 22); take(p.at.x + 22, p.at.z + 22); for (const q of PARTS[p.type].pins) { const e = lab.epPos('T:' + p.uid + ':' + q.id); take(e[0], e[2]); } }
  const GAP = 22; let dx = 0, dz = 0;
  if (any) { if (g0 > z1 + GAP) dz = z1 + GAP - g0; else if (g1 < z0 - GAP) dz = z0 - GAP - g1; if (f0 > x1 + GAP) dx = x1 + GAP - f0; else if (f1 < x0 - GAP) dx = x0 - GAP - f1; }
  return [dx, dz];
}
const usesBB = (M) => M.lab.def.bb || M.lab.parts.some((p) => PARTS[p.type] && PARTS[p.type].mount === 'bb') || M.wires.some(({ w }) => w.a.startsWith('H:') || w.b.startsWith('H:'));

// the full drawing's frame [x0, z0, w, h] in bench mm (the photo of the bench is taken of exactly this)
export function frame(id) { const s0 = svg(id, { frameOnly: true }); return s0; }
function placer() { // labels that would sit on an earlier label move up (then down) by a line
  const got = [];
  return (x, y, text, size, anchor = 'middle') => {
    const w = String(text).length * size * 0.56, h = size * 1.1; const box = (yy) => { const x0 = anchor === 'middle' ? x - w / 2 : x; return [x0, yy - h, x0 + w, yy]; };
    const hit = (b) => got.some((g) => b[0] < g[2] && b[2] > g[0] && b[1] < g[3] && b[3] > g[1]);
    for (const dy of [0, -h, -2 * h, h, 2 * h, -3 * h]) { const b = box(y + dy); if (!hit(b)) { got.push(b); return y + dy; } }
    got.push(box(y)); return y;
  };
}
export function svg(id, opt = {}) {
  const M = model(id); if (!M) return '';
  const lab = M.lab, def = lab.def, step = opt.step;
  const S = M.L.steps[step]; const nowWire = M.wires.find((x) => x.step === step && step !== undefined);
  const nowPart = S && S.k === 'place' ? lab.byTag(S.place.tag) : null;
  const bb = usesBB(M); const ph = opt.photo || null; // ph: { url, box, mids } from photo.js: the real-looking bench is the picture
  const els = []; const top = []; const box = []; const fit = placer();
  if (ph) { const [px, pz, pw, phh] = ph.box; els.push(`<image href="${ph.url}" x="${px}" y="${pz}" width="${pw}" height="${phh}" preserveAspectRatio="none"/>`); box.push([px, pz], [px + pw, pz + phh]); }
  const grow = (x, z) => box.push([x, z]);
  // the breadboard
  if (bb && !ph) {
    const [w, d] = BB.size; const x0 = lab.bb.x - w / 2, z0 = lab.bb.z - d / 2; grow(x0, z0); grow(x0 + w, z0 + d);
    els.push(`<rect x="${x0}" y="${z0}" width="${w}" height="${d}" rx="2" fill="#f7f4ec" stroke="#cfc7b6" stroke-width=".4"/>`);
    for (const [k, z] of Object.entries(BB.rails)) { const zz = lab.bb.z + z * BB.P + (k.endsWith('p') ? -1.4 : 1.4) * (k[0] === 't' ? 1 : -1) * 0; const col = k.endsWith('p') ? '#e0473f' : '#3b6fd8'; els.push(`<line x1="${x0 + 6}" x2="${x0 + w - 6}" y1="${lab.bb.z + z * BB.P + (k[0] === 't' ? (k.endsWith('p') ? -1.5 : 1.5) : (k.endsWith('p') ? -1.5 : 1.5))}" y2="${lab.bb.z + z * BB.P + (k[0] === 't' ? (k.endsWith('p') ? -1.5 : 1.5) : (k.endsWith('p') ? -1.5 : 1.5))}" stroke="${col}" stroke-width=".35" opacity=".8"/>`); els.push(`<text x="${x0 + 2.2}" y="${lab.bb.z + z * BB.P + 1}" font-size="2.6" fill="${col}" font-weight="700">${k.endsWith('p') ? '+' : '−'}</text>`); void zz; }
    let dots = '';
    for (const h of BB.holes.values()) dots += `M${(lab.bb.x + h.x - 0.45).toFixed(2)} ${(lab.bb.z + h.z - 0.45).toFixed(2)}h.9v.9h-.9z`;
    els.push(`<path d="${dots}" fill="#b9b0a0"/>`);
    for (let c = 1; c <= 63; c++) if (c === 1 || c % 5 === 0) { const h = holeAt('a' + c), h2 = holeAt('j' + c); els.push(`<text x="${lab.bb.x + h.x}" y="${lab.bb.z + h.z - 1.6}" font-size="1.7" text-anchor="middle" fill="#8a8170">${c}</text><text x="${lab.bb.x + h2.x}" y="${lab.bb.z + h2.z + 2.9}" font-size="1.7" text-anchor="middle" fill="#8a8170">${c}</text>`); }
    for (const r of BB.rows) { const h = holeAt(r + 1); els.push(`<text x="${lab.bb.x + h.x - 2.6}" y="${lab.bb.z + h.z + 0.6}" font-size="1.7" text-anchor="middle" fill="#8a8170">${r}</text>`); }
  }
  // the board
  const poly = boardBox(M); for (const [x, z] of poly) grow(x, z);
  const bcol = def.color || (def.id === 'pi4' ? '#0f5c33' : '#1a6aa8');
  if (!ph) els.push(`<polygon points="${poly.map((p) => p.join(',')).join(' ')}" fill="${bcol}" stroke="#0b2540" stroke-width=".5" opacity="${def.bb ? 0.9 : 1}"/>`);
  if (!ph) { const cx = poly.reduce((s, p) => s + p[0], 0) / poly.length, cz = poly.reduce((s, p) => s + p[1], 0) / poly.length; els.push(`<text x="${cx}" y="${cz + 1.5}" font-size="${def.bb ? 3 : 4.2}" fill="#fff" text-anchor="middle" font-weight="700" opacity=".9">${esc(SHORT[def.id] || nm(def.name))}</text>`); }
  const usedB = new Set(); for (const { w } of M.wires) for (const e of [w.a, w.b]) if (e.startsWith('B:')) usedB.add(e.slice(2));
  if (def.bb) { const strips = new Set(); for (const { w } of M.wires) for (const e of [w.a, w.b]) { const h = e.startsWith('H:') && holeAt(e.slice(2)); if (h && !h.rail) strips.add(h.strip); }
    for (const p of def.pins) { const h = holeAt(lab.bbMap().pin.get(p.id) || ''); if (h && strips.has(h.strip)) usedB.add(p.id); } } // (a pin is in use when a wire ends in its own strip)
  for (const p of def.pins) {
    const pos = lab.epPos('B:' + p.id); const used = usedB.has(p.id);
    if (!def.bb && !ph) els.push(`<rect x="${pos[0] - 0.9}" y="${pos[2] - 0.9}" width="1.8" height="1.8" fill="${used ? '#ffd76a' : '#222'}" stroke="#000" stroke-width=".2"/>`);
    if (used || (!def.bb && def.pins.length <= 40 && !ph)) {
      const below = pos[2] > lab.board.z; const lbl = esc(p.label || p.id); const fs = used ? (ph ? 2.8 : 2.3) : 1.3; const ly = used ? fit(pos[0], pos[2] + (below ? -1.6 : 3.0), p.label || p.id, fs) : pos[2] + (below ? -1.6 : 3.0);
      top.push(`<text x="${pos[0]}" y="${ly}" font-size="${fs}" text-anchor="middle" fill="${used ? '#fff' : '#cfe3f5'}" font-weight="${used ? 700 : 400}" ${used ? 'paint-order="stroke" stroke="#0b2540" stroke-width=".6"' : ''}>${lbl}</text>`);
    }
  }
  // the parts
  for (const p of lab.parts) {
    const pdef = PARTS[p.type]; if (!pdef) continue;
    const pins = partPins(M, p); if (!pins.length) continue;
    const r = rectAround(pins.map((q) => [q.x, q.z]), pdef.mount === 'bb' ? 2.2 : 4.5); for (const [x, z] of r) grow(x, z);
    const now = p === nowPart; const x0 = r[0][0], z0 = r[0][1], w = r[1][0] - x0, d = r[2][1] - z0;
    const fill = { in: '#e7f2ff', out: '#fff1dc', move: '#efe6ff', power: '#ffe3e3' }[pdef.cat] || '#eef0f3';
    if (!ph || now) els.push(`<rect x="${x0}" y="${z0}" width="${w}" height="${d}" rx="1.2" fill="${ph ? 'none' : fill}" fill-opacity="${pdef.mount === 'bb' ? 0.85 : 1}" stroke="${now ? '#ff8a00' : '#59606b'}" stroke-width="${now ? 0.9 : 0.35}" ${now ? 'stroke-dasharray="2 1"' : ''}>${now ? '<animate attributeName="stroke-opacity" values=".3;1;.3" dur="1.2s" repeatCount="indefinite"/>' : ''}</rect>`);
    const pl = partLabel(p) + (now ? ' ← ' + tx(DW.placeHere) : ''); const py = fit(x0 + w / 2, z0 - 1.2, pl, 2.2);
    top.push(`<text x="${x0 + w / 2}" y="${py}" font-size="2.2" text-anchor="middle" fill="#1d2430" font-weight="700" paint-order="stroke" stroke="#fff" stroke-width=".7">${esc(partLabel(p))}${now ? ' ← ' + esc(tx(DW.placeHere)) : ''}</text>`);
    const tight = pins.length > 1 && Math.min(...pins.map((q, i) => (i ? Math.hypot(q.x - pins[i - 1].x, q.z - pins[i - 1].z) : 99))) < 4;
    for (const q of pins) { if (!ph) els.push(`<circle cx="${q.x}" cy="${q.z}" r=".75" fill="#59606b"/>`); if (!ph || now) top.push(`<text x="${q.x}" y="${q.z + 2.4}" font-size="1.7" ${tight ? `transform="rotate(55 ${q.x} ${q.z + 2.4})" text-anchor="start"` : 'text-anchor="middle"'} fill="#1d2430" font-weight="600" paint-order="stroke" stroke="#fff" stroke-width=".55">${esc(q.label.slice(0, 8))}</text>`); }
  }
  // the wires
  M.wires.forEach(({ w, step: si }, k) => {
    const a = posOf(M, w.a), b = posOf(M, w.b); grow(a[0], a[2]); grow(b[0], b[2]);
    const dx = b[0] - a[0], dz = b[2] - a[2], len = Math.hypot(dx, dz) || 1; const bend = Math.min(5, len * 0.07) * (k % 2 ? 1 : -1);
    let mx = (a[0] + b[0]) / 2 - dz / len * bend, mz = (a[2] + b[2]) / 2 + dx / len * bend;
    const top3 = ph && ph.mids && ph.mids[w.uid]; if (top3) { mx = 2 * top3[0] - (a[0] + b[0]) / 2; mz = 2 * top3[1] - (a[2] + b[2]) / 2; } // (a curve through the wire's highest point)
    const d = `M${a[0]} ${a[2]} Q${mx} ${mz} ${b[0]} ${b[2]}`; const now = nowWire && nowWire.w === w; const col = hexOf(w.color);
    if (now) els.push(`<path d="${d}" fill="none" stroke="#ff9a1f" stroke-width="3.2" stroke-linecap="round" opacity=".55"><animate attributeName="opacity" values=".2;.75;.2" dur="1.2s" repeatCount="indefinite"/></path>`);
    if (!ph) {
      els.push(`<path d="${d}" fill="none" stroke="#1b1b1b" stroke-width="${now ? 1.6 : 1.15}" stroke-linecap="round" opacity="${nowWire && !now && si >= 0 && si > step ? 0.35 : 0.9}"/>`);
      els.push(`<path d="${d}" fill="none" stroke="${col}" stroke-width="${now ? 1.1 : 0.75}" stroke-linecap="round" opacity="${nowWire && !now && si >= 0 && si > step ? 0.35 : 1}"/>`);
      for (const e of [a, b]) els.push(`<circle cx="${e[0]}" cy="${e[2]}" r="${now ? 1.2 : 0.75}" fill="${col}" stroke="#111" stroke-width=".3"/>`);
    }
    const tx2 = 0.25 * a[0] + 0.5 * mx + 0.25 * b[0], tz = 0.25 * a[2] + 0.5 * mz + 0.25 * b[2];
    top.push(`<circle cx="${tx2}" cy="${tz}" r="${now ? 2.3 : 1.8}" fill="${now ? '#ff8a00' : '#fff'}" stroke="${now ? '#7a3a00' : '#333'}" stroke-width=".35"/><text x="${tx2}" y="${tz + 0.75}" font-size="${now ? 2.3 : 2}" text-anchor="middle" font-weight="700" fill="${now ? '#fff' : '#222'}">${k + 1}</text>`);
    if (now) [[a, b], [b, a]].forEach(([e, o], j) => { // A and B: the two ends, named under the drawing
      top.push(`<circle cx="${e[0]}" cy="${e[2]}" r="2.6" fill="none" stroke="#ff8a00" stroke-width=".6"><animate attributeName="r" values="1.6;3.4;1.6" dur="1.2s" repeatCount="indefinite"/></circle>`);
      const ux = e[0] - o[0], uz = e[2] - o[2], ul = Math.hypot(ux, uz) || 1; const lx = e[0] + ux / ul * 4.6, lz = e[2] + uz / ul * 4.6;
      top.push(`<circle cx="${lx}" cy="${lz}" r="2.2" fill="#ff8a00" stroke="#fff" stroke-width=".5"/><text x="${lx}" y="${lz + 0.9}" font-size="2.6" text-anchor="middle" font-weight="800" fill="#fff">${'AB'[j]}</text>`);
    });
  });
  // the frame: all of it, or only around this step
  let pts = box;
  if (ph && !opt.crop) pts = [[ph.box[0], ph.box[1]], [ph.box[0] + ph.box[2], ph.box[1] + ph.box[3]]];
  if (opt.crop) {
    if (nowWire) { pts = []; for (const ep of [nowWire.w.a, nowWire.w.b]) { const a = posOf(M, ep); pts.push([a[0], a[2]]); const op = ownerPart(M, ep); if (op) for (const q of partPins(M, op)) pts.push([q.x, q.z]); } }
    else if (nowPart) pts = partPins(M, nowPart).map((q) => [q.x, q.z]);
    else pts = box;
  }
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const [x, z] of pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  const m = opt.crop ? 6 : ph ? 0 : PAD; x0 -= m; x1 += m; z0 -= m; z1 += m;
  if (opt.crop) {
    const want = opt.aspect || 2.2; const W2 = x1 - x0, H2 = z1 - z0; if (W2 / H2 < want) { const c = (x0 + x1) / 2, nw = H2 * want; x0 = c - nw / 2; x1 = c + nw / 2; } else { const c = (z0 + z1) / 2, nh = W2 / want; z0 = c - nh / 2; z1 = c + nh / 2; }
    if (ph) { // inside the picture: slide the window back in (and shrink it, keeping its shape, if it is bigger than the picture)
      const [px, pz, pw, phh] = ph.box; let w2 = x1 - x0, h2 = z1 - z0; const k = Math.min(1, pw / w2, phh / h2); if (k < 1) { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; w2 *= k; h2 *= k; x0 = cx - w2 / 2; x1 = cx + w2 / 2; z0 = cz - h2 / 2; z1 = cz + h2 / 2; }
      if (x0 < px) { x1 += px - x0; x0 = px; } if (x1 > px + pw) { x0 -= x1 - (px + pw); x1 = px + pw; } if (z0 < pz) { z1 += pz - z0; z0 = pz; } if (z1 > pz + phh) { z0 -= z1 - (pz + phh); z1 = pz + phh; }
    }
  }
  const W = x1 - x0, H = z1 - z0;
  if (opt.frameOnly) return [x0, z0, W, H];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0.toFixed(2)} ${z0.toFixed(2)} ${W.toFixed(2)} ${H.toFixed(2)}" width="${opt.w || '100%'}" ${opt.h ? `height="${opt.h}"` : ''} font-family="Inter, system-ui, sans-serif" style="background:#ffffff;border-radius:10px;display:block">${els.join('')}${top.join('')}</svg>`;
}

// the table as HTML (the sheet, the project card)
export function tableHTML(id, step) {
  const R = rows(id, step); if (!R.length) return `<p class="mute">${esc(tx(DW.noWires))}</p>`;
  const st = (s) => ({ ready: tx(DW.ready), done: tx(DW.done), now: tx(DW.now), todo: tx(DW.todo) }[s]);
  return `<table class="dg-t"><tr><th>${esc(tx(DW.n))}</th><th>${esc(tx(DW.from))}</th><th>${esc(tx(DW.to))}</th><th>${esc(tx(DW.col))}</th><th></th></tr>${R.map((r) => `<tr class="${r.state}"><td><b>${r.n}</b></td><td>${esc(r.from)}</td><td>${esc(r.to)}</td><td><span class="sw" style="background:${r.hex}"></span> ${esc(tx(DW.colours[r.color] || { en: String(r.color) }))}</td><td class="st">${esc(st(r.state))}</td></tr>`).join('')}</table>`;
}
export function pinMapHTML(id) {
  const P = pinMap(id); if (!P.length) return '';
  return `<h3>${esc(tx(DW.pins))}</h3><table class="dg-t"><tr><th>${esc(tx(DW.part))}</th><th>${esc(tx(DW.pin))}</th><th>${esc(tx(DW.goes))}</th></tr>${P.map((p) => p.pins.map((q, i) => `<tr>${i === 0 ? `<td rowspan="${p.pins.length}"><b>${esc(p.part)}</b></td>` : ''}<td>${esc(q.pin)}</td><td>${esc(q.to)}</td></tr>`).join('')).join('')}</table>`;
}
export const DG_CSS = `.dg-t{width:100%;border-collapse:collapse;font-size:14px;margin:8px 0}.dg-t th,.dg-t td{padding:5px 7px;border-bottom:1px solid rgba(255,255,255,.08);text-align:left;vertical-align:top}.dg-t th{color:#a39c90;font-weight:600;font-size:12px}.dg-t tr.now td{background:rgba(255,138,0,.16)}.dg-t tr.done td,.dg-t tr.ready td{opacity:.7}.dg-t .st{white-space:nowrap;font-size:12px;color:#a39c90}.dg-t tr.now .st{color:#ffb04a;font-weight:700}.dg-t .sw{display:inline-block;width:14px;height:14px;border-radius:3px;border:1px solid #0006;vertical-align:-2px}.dg-zoom{overflow:auto;max-height:62vh;border-radius:10px;background:#fff;touch-action:pan-x pan-y pinch-zoom}`;
