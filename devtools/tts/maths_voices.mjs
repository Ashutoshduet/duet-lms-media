// The narration clips the Maths Lab app uses (its activities and the shared lines), written to maths/voices.json so the
// Maths Lab's offline worker saves only those (the Science Lab's full set is over 100 MB), and the 360° photos its
// activities show, written to maths/places.json (maths/places/ also holds the photos of the Science, Physics and Biology
// Labs' real places; the Maths Lab app carries only its own).
import fs from 'fs';
const ROOT = new URL('../../science/', import.meta.url);
const { ALL_EXPERIMENTS: EXPERIMENTS, subjOf } = await import(new URL('js/experiments.js', ROOT));
const { T, tx } = await import(new URL('js/strings.js', ROOT));
const vkey = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };
const t = (o, L) => (o ? (o[L] || o.en || '') : '');
// place name -> photo, read from the code (places.js and the files that add places of their own), as subject_voices.mjs
const IMG = {}, BUILT = new Set();
for (const f of fs.readdirSync(new URL('js/', ROOT))) {
  if (!f.endsWith('.js')) continue;
  const src = fs.readFileSync(new URL('js/' + f, ROOT), 'utf8');
  for (const m of src.matchAll(/(?:^|[\s{,])(?:PLACES\.)?([a-z_][a-z0-9_]*)\s*[:=]\s*\{\s*(build:\s*\w+,\s*)?img:\s*'([^']+)'/gm)) { IMG[m[1]] = m[3]; if (m[2]) BUILT.add(m[1]); }
}
const places = new Set();
for (const e of EXPERIMENTS) {
  if (subjOf(e) !== 'maths' || !e.place || BUILT.has(e.place)) continue; // no place: the classroom, built in 3D
  if (!IMG[e.place]) throw new Error(`${e.id}: place "${e.place}" has no photo in the code`);
  places.add(IMG[e.place]);
}
const out = new Set();
const add = (L, s) => { if (s) out.add(L + '/' + vkey(s)); };
for (const L of ['en', 'hi']) {
  add(L, tx(T.finished, L) + '.');
  for (const e of EXPERIMENTS) {
    if (subjOf(e) !== 'maths') continue;
    add(L, t(e.title, L) + '.'); add(L, t(e.aim, L)); add(L, t(e.result.concl, L));
    for (const s of e.steps) { add(L, t(s.do, L)); add(L, t(s.see, L)); add(L, t(s.why, L)); }
  }
}
fs.writeFileSync(new URL('../../maths/voices.json', import.meta.url), JSON.stringify([...out].sort()));
fs.writeFileSync(new URL('../../maths/places.json', import.meta.url), JSON.stringify([...places].sort()));
console.log(out.size, 'maths narration clips, places:', [...places].sort().join(' '));
