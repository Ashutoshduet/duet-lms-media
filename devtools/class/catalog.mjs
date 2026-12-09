// Writes class/catalog.json: every activity the teacher's class page can send students to, or start a quiz on, in all six
// apps (Science Lab, Maths Lab, Human Body, Space Lab, Drone Simulator, Robotics Lab 360).
// Usage: node devtools/class/catalog.mjs <repo>      (run by the pre-commit hook)
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const repo = path.resolve(process.argv[2] || '.');
const part = process.argv[3];
globalThis.localStorage = { getItem() { return null; }, setItem() {}, removeItem() {} };
globalThis.location = { search: '', pathname: '/' };
const two = (o) => (o ? { en: o.en || '', hi: o.hi || o.en || '' } : undefined);

if (part === 'science' || part === 'maths') {
  if (part === 'maths') globalThis.window = { DUET_APP: 'maths' };
  const m = await import(pathToFileURL(path.join(repo, 'science/js/experiments.js')).href);
  const out = m.EXPERIMENTS.filter((e) => !e.id.startsWith('open_') && e.steps && e.steps.length && (part !== 'maths' || m.subjOf(e) === 'maths'))
    .map((e) => ({ id: e.id, s: m.subjOf(e), c: e.cls, ch: two(e.ch), t: two(e.title), v: ((e.result && e.result.viva) || []).length }));
  process.stdout.write(JSON.stringify(out));
} else if (part === 'body') {
  const d = await import(pathToFileURL(path.join(repo, 'body/js/data.js')).href);
  const c = JSON.parse(fs.readFileSync(path.join(repo, 'body/models/content.json'), 'utf8'));
  const lab = fs.readFileSync(path.join(repo, 'body/js/lab.js'), 'utf8');
  const labIds = JSON.parse(lab.match(/LAB_IDS = (\[[^\]]*\])/)[1].replace(/'/g, '"'));
  const labT = (id) => { const m = lab.match(new RegExp(`\\b${id}: \\{[^\\n]*?title: \\{ en: '([^']*)', hi: '([^']*)'`)); return m ? { en: m[1], hi: m[2] } : { en: id, hi: id }; };
  const sysN = {}; for (const p of Object.values(c.parts)) if (p.sys) sysN[p.sys] = (sysN[p.sys] || 0) + 1;
  const SN = { ...d.SYSTEMS, senses: { en: 'Sense organs', hi: 'ज्ञानेंद्रियाँ' }, lymphatic: { en: 'Lymph and immunity', hi: 'लसीका और प्रतिरक्षा' }, endocrine: { en: 'Glands and hormones', hi: 'ग्रंथियाँ और हार्मोन' } };
  const out = [];
  for (const j of d.JOURNEYS) out.push({ id: 'journey:' + j.id, k: 'journey', t: two({ ...j.title, ...((c.journeys || {})[j.id] || {}), en: j.title.en }) });
  for (const id of labIds) out.push({ id: 'lab:' + id, k: 'lab', t: labT(id) });
  // (Build 23: each system's parts, for "Lead the way" on the class page: [id, English, हिन्दी, Hinglish])
  const partsOf = (sys) => Object.entries(c.parts).filter(([, p]) => p.sys === sys && p.name).map(([k, p]) => [k, p.name.en || k, p.name.hi || p.name.en || k, p.name.hg || p.name.en || k]);
  for (const [s, n] of Object.entries(sysN)) if (n >= 4 && SN[s]) out.push({ id: 'sys:' + s, k: 'sys', t: two(SN[s]), n, p: partsOf(s) });
  const split = fs.readFileSync(path.join(repo, 'body/js/split.js'), 'utf8');
  for (const m of split.matchAll(/^  (\w+): \{ groups:.*?name: \{ en: '([^']*)', hi: '([^']*)'/gm)) out.push({ id: 'split:' + m[1], k: 'split', t: { en: m[2], hi: m[3] } });
  process.stdout.write(JSON.stringify(out));
} else if (part === 'space') {
  // Space Lab: the places of its VR hub (the lobby's two lists), with the web page that shows the same on a screen
  const html = fs.readFileSync(path.join(repo, 'space/index.html'), 'utf8');
  const list = (name) => JSON.parse(html.match(new RegExp(`const ${name}=(\\[\\[.*?\\]\\]);`))[1]);
  const out = []; const seen = new Set();
  for (const [grp, name] of [['solar', 'SOLAR'], ['rocket', 'ROCKET']]) for (const [id, en, hi] of list(name)) {
    if (seen.has(id)) continue; seen.add(id); if (!html.includes(`id:"${id}",title:`)) continue; // only places the hub really has
    out.push({ id, k: grp, t: { en: en.replace(/^[^A-Za-z0-9]+/, '').replace(/^🇮🇳\s*/, ''), hi: hi.replace(/^खेल: /, 'खेल: ') }, g: /game/.test(id) || /🎮/.test(en) ? 1 : undefined });
  }
  process.stdout.write(JSON.stringify(out));
} else if (part === 'drone') {
  // Drone Simulator: a mission on a map (map:mission)
  const html = fs.readFileSync(path.join(repo, 'drone/index.html'), 'utf8');
  const MI = {}; for (const m of html.matchAll(/^  (\w+): \['([^']+)', '([^']+)'\],$/gm)) MI[m[1]] = m[2];
  const HI = { free: ['फ़्री फ़्लाइट', 'Free flight'], race: ['रेस', 'Race'], lesson: ['ट्रेनिंग पाठ', 'Training lesson'], inspect: ['सोलर जाँच', 'Solar inspection'], rescue: ['खोज और बचाव', 'Search aur rescue'] };
  const MH = { village: 'गाँव और खेत', solar: 'सोलर पार्क और सबस्टेशन', valley: 'हिमालय की घाटी' };
  const out = [];
  for (const m of html.matchAll(/^const MAP_\w+ = \{\n  key: '(\w+)', name: '([^']+)', short: '([^']+)',[\s\S]*?missions: \[([^\]]+)\]/gm)) {
    const [, key, name, , ms] = m;
    for (const k of ms.match(/'(\w+)'/g).map((x) => x.slice(1, -1))) out.push({ id: `${key}:${k}`, k: key, ch: { en: name, hi: MH[key] || name }, t: { en: MI[k] || k, hi: (HI[k] || [])[0] || MI[k] || k, hg: (HI[k] || [])[1] } });
  }
  process.stdout.write(JSON.stringify(out));
} else if (part === 'robotics') {
  // Robotics Lab 360: every lesson; c = the first class whose course has it (CURRICULUM), g = its group
  const L = await import(pathToFileURL(path.join(repo, 'robotics/js/lessons.js')).href);
  const C = await import(pathToFileURL(path.join(repo, 'robotics/js/curriculum.js')).href);
  const clsOf = {}; for (const [c, list] of Object.entries(C.CURRICULUM)) for (const x of list) if (!clsOf[x.id]) clsOf[x.id] = +c;
  const out = L.LESSONS.map((l) => ({ id: l.id, c: clsOf[l.id], g: l.group || undefined, t: two(l.title), n: l.steps ? l.steps.length : undefined }));
  process.stdout.write(JSON.stringify(out));
} else {
  const run = (p) => { const r = spawnSync(process.execPath, [new URL(import.meta.url).pathname, repo, p], { encoding: 'utf8', maxBuffer: 64e6 }); if (r.status !== 0) { process.stderr.write(r.stderr); process.exit(1); } return JSON.parse(r.stdout); };
  const cat = { v: 2, science: run('science'), maths: run('maths'), body: run('body'), space: run('space'), drone: run('drone'), robotics: run('robotics') };
  const file = path.join(repo, 'class/catalog.json'); const txt = JSON.stringify(cat);
  if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== txt) fs.writeFileSync(file, txt);
  console.log('catalog: ' + Object.keys(cat).filter((k) => k !== 'v').map((k) => `${k} ${cat[k].length}`).join(', '));
}
