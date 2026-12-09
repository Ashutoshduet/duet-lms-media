// The Hindi and Hinglish narration lines of Human Body 360 (body/) and Solar System 360 (space/), for gen_gcloud.py:
// writes quest-jobs.json next to this file. Run on the owner's computer: node quest_jobs.mjs
//
// Human Body 360: every clip named in body/models/content.json "audio" (551 ids × hi, hg), with the words the app itself
// passes to its narrator for that id (body/js/main.js narrate(): a journey or Organ Lab step = its title + ". " + its text;
// a part = its name + ". Function: " + its job + " How it works: " + its process, with the labels in that language; the
// ui-… clips = the hint texts of body/js/content.js), taken from the app's own content files through its own content.js.
// Hindi is in Devanagari; Hinglish is the app's Roman-letter Hinglish. A Hinglish clip is a copy of the Hindi clip
// ({ copyOf: 'hi' }, no characters) when the app gives the same words for both, when its Hinglish text is in Devanagari
// (the Organ Lab steps and parts added by devtools/labs2 and labs3, where "Hinglish plays the Hindi recording"), or when
// the two mp3 files are the same today. (The texts decide first: after a partial run the files may differ.)
// gen_gcloud.py --body-hg-copy makes every Human Body 360 Hinglish clip a copy, if the pilot says Roman Hinglish sounds poor.
// Solar System 360: the 140 narration texts of space/audio/<lang>/<id>.mp3 in space_narration.json (Hindi and Hinglish in
// Devanagari, numbers written as words: the texts the clips were narrated from; they were kept in the Nov 2026 working
// snapshot db32671f, not in the app) and ui-countdown, a "Ten … Liftoff!" countdown put on the launch pad's beats.
import fs from 'fs';
const HERE = new URL('./', import.meta.url), REPO = new URL('../../', HERE);
const jobs = [];
// ---- Human Body 360
{
  const ROOT = new URL('body/', REPO);
  globalThis.fetch = async (u) => { const t = fs.readFileSync(new URL(u, ROOT), 'utf8'); return { ok: true, json: async () => JSON.parse(t) }; };
  const C = await import(new URL('js/content.js', ROOT)); const { T } = await import(new URL('js/data.js', ROOT));
  if (!(await C.loadContent(new URL('models/content.json', ROOT).href))) throw new Error('body/models/content.json not read');
  const tx = C.tx; const HINT = { 'ui-dismantle': 'dismantleHint', 'ui-together': 'togetherHint', 'ui-assemble': 'assembleHint', 'ui-museum': 'museumHint', 'ui-welldone': 'wellDone' };
  const same = (a, b) => { try { return fs.readFileSync(a).equals(fs.readFileSync(b)); } catch (e) { return false; } };
  const textOf = (id, L) => {
    if (id.startsWith('part-')) { const p = C.partInfo(id.slice(5), L); return p && `${p.name}. ${tx(T.fnLabel, L)}: ${p.job} ${tx(T.howLabel, L)}: ${p.process}`; }
    if (HINT[id]) return tx(T[HINT[id]], L);
    const s = C.C.steps[id]; return s && tx(s.title, L) + '. ' + tx(s.text, L);
  };
  for (const [id, langs] of Object.entries(C.C.audio)) {
    const hiText = langs.includes('hi') ? textOf(id, 'hi') : null;
    for (const L of ['hi', 'hg']) {
      if (!langs.includes(L)) continue;
      const text = L === 'hi' ? hiText : textOf(id, L);
      if (!text) throw new Error('no text for body ' + id + ' ' + L);
      const out = `body/audio/${L}/${id}.mp3`, deva = /[ऀ-ॿ]/.test(text);
      const copy = L === 'hg' && hiText !== null && (text === hiText || deva || same(new URL(`body/audio/hg/${id}.mp3`, REPO), new URL(`body/audio/hi/${id}.mp3`, REPO)));
      jobs.push({ app: 'body', lang: L, id, text, out, script: L === 'hg' && !deva ? 'roman' : 'deva', ...(copy ? { copyOf: 'hi' } : {}), bitrate: '24k' });
    }
  }
}
// ---- Solar System 360
{
  const S = JSON.parse(fs.readFileSync(new URL('space_narration.json', HERE), 'utf8'));
  for (const L of ['hi', 'hg']) {
    for (const [id, text] of Object.entries(S[L])) jobs.push({ app: 'space', lang: L, id, text, out: `space/audio/${L}/${id}.mp3`, script: 'deva', bitrate: '40k' });
    jobs.push({ app: 'space', lang: L, id: 'ui-countdown', words: S.countdown[L], text: S.countdown[L].join(' '), out: `space/audio/${L}/ui-countdown.mp3`, script: 'deva', bitrate: '40k' });
  }
}
// every clip the apps carry today must have a job, so no old Piper clip is left behind
{
  const have = new Set(jobs.map((j) => j.out)), left = [];
  for (const d of ['body/audio/hi', 'body/audio/hg', 'space/audio/hi', 'space/audio/hg']) {
    for (const f of fs.readdirSync(new URL(d + '/', REPO))) if (f.endsWith('.mp3') && !have.has(`${d}/${f}`)) left.push(`${d}/${f}`);
  }
  if (left.length) throw new Error(`${left.length} Hindi / Hinglish clips have no job (they would keep the old voice): ${left.slice(0, 12).join(', ')}`);
}
fs.writeFileSync(new URL('quest-jobs.json', HERE), JSON.stringify(jobs));
const n = (a, l, f = () => true) => jobs.filter((j) => j.app === a && j.lang === l && f(j)).length;
console.log(`quest-jobs.json: ${jobs.length} clips – body hi ${n('body', 'hi')}, body hg ${n('body', 'hg')} (${n('body', 'hg', (j) => j.copyOf)} copies of the Hindi clip), space hi ${n('space', 'hi')}, space hg ${n('space', 'hg')}; every clip in body/audio and space/audio (hi, hg) has a job`);
