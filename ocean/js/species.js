// DUET Ocean Lab 360 · Search every living sea species: the names scientists have given to all known sea life.
// The list is the World Register of Marine Species (WoRMS, CC BY 4.0), as exported by ChecklistBank (9 Dec 2026): the
// accepted, living, marine species with their full scientific name (with who named it and when), kingdom → family, and
// English names. The main English name comes from the English Wikipedia article a species' scientific name leads to
// (WoRMS lists every English name ever used, in no order); the others follow. Seaweed names are kept by AlgaeBase and
// are not in this open copy. The file (data/species.tsv.gz, about 4 MB) is fetched the first time you search, and the
// offline worker keeps it, so the search then works without internet.
//   line 1: #DUET-OCEAN-SPECIES v1 <count> …
//   P\t<kingdom>\t<phylum>\t<class>\t<order>\t<family>        (a path; its number is its place among the P lines)
//   <aphiaId>\t<name>\t<author, year>\t<path number>\t<f: also fresh water, t: also on land>\t<English names; …>
import { LIFE } from './content.js';
import { TAX } from './cardtax.js';

let DATA = null, LOADING = null;

export function loadSpecies() {
  if (DATA) return Promise.resolve(DATA);
  return (LOADING ||= (async () => {
    const r = await fetch('data/species.tsv.gz'); if (!r.ok) throw new Error('HTTP ' + r.status);
    const buf = await r.arrayBuffer(), b = new Uint8Array(buf, 0, Math.min(2, buf.byteLength)); let text;
    if (b[0] === 0x1f && b[1] === 0x8b) { // still packed (a server may have unpacked it already)
      if (typeof DecompressionStream === 'undefined') throw new Error('old browser');
      text = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
    } else text = new TextDecoder().decode(buf);
    if (!text.startsWith('#DUET-OCEAN-SPECIES')) throw new Error('not the species list');
    const P = [], id = [], name = [], auth = [], path = [], hab = [], eng = [];
    let i0 = 0;
    while (i0 < text.length) {
      let i1 = text.indexOf('\n', i0); if (i1 < 0) i1 = text.length; const l = text.slice(i0, i1); i0 = i1 + 1;
      if (!l || l[0] === '#') continue;
      const f = l.split('\t');
      if (f[0] === 'P') { P.push(f.slice(1)); continue; }
      id.push(+f[0]); name.push(f[1]); auth.push(f[2] || ''); path.push(+f[3]); hab.push(f[4] || ''); eng.push(f[5] || '');
    }
    const low = name.map((n) => n.toLowerCase()), lowE = eng.map((e) => e.toLowerCase());
    const ID = Uint32Array.from(id), PATH = Uint32Array.from(path); id.length = path.length = 0; // numbers packed small
    // the species that have a card in this app: by the card's WoRMS number (cardtax.js), else by its scientific name
    const byId = new Map(); ID.forEach((v, i) => byId.set(v, i)); const at = new Map(); low.forEach((n, i) => at.set(n, i));
    const card = new Map(), cardNames = new Map(); // species index → LIFE id; → the card's names in every language, lower case
    for (const [k, d] of Object.entries(LIFE)) {
      const tx = TAX[k]; let i = tx && tx[3] === 'species' ? byId.get(tx[0]) : undefined;
      if (i === undefined) { const s = typeof d.sci === 'string' ? d.sci : (d.sci && d.sci.en) || ''; const b = binomial(s); if (b) i = at.get(b); }
      if (i === undefined || card.has(i)) continue; card.set(i, k);
      cardNames.set(i, [...new Set(Object.values(d.name || {}).map((v) => String(v).toLowerCase()))]);
    }
    byId.clear(); at.clear();
    DATA = { P, id: ID, name, auth, path: PATH, hab, eng, low, lowE, card, cardNames, n: ID.length };
    return DATA;
  })().catch((e) => { LOADING = null; throw e; }));
}

// "Chelonia mydas", "Amphioctopus fangsiao (scan)" → "chelonia mydas", "amphioctopus fangsiao"; a genus or a group → ''
export function binomial(s) { const m = /^\s*([A-Z][a-z]+)\s+([a-z][a-z-]+)\b/.exec(String(s || '')); return m && m[2] !== 'sp' && m[2] !== 'spp' ? (m[1] + ' ' + m[2]).toLowerCase() : ''; }

// best matches first: the whole name, then a name that starts with it, then a word that starts with it, then anywhere;
// this app's own cards a little ahead
export function searchSpecies(D, q, max = 60) {
  q = String(q || '').toLowerCase().replace(/\s+/g, ' ').trim(); if (q.length < 2) return { list: [], more: 0 };
  // eight buckets of plain numbers, in this order: a card here named exactly that, any species named exactly that, a card
  // whose name starts with it, a card with a word that starts with it, any name that starts with it, a card that has it
  // anywhere, any word that starts with it, anywhere. (So "turtle" shows this app's sea turtles before "turtleweed".)
  // A two-letter search over all the species makes no big arrays of pairs and sorts only what it shows.
  const B = [[], [], [], [], [], [], [], []], ORD = [[1, 4, 6, 7], [0, 2, 3, 5]]; let total = 0;
  const sep = (c) => c === ' ' || c === ';' || c === '(' || c === ',' || c === '-';
  const score = (s) => { if (!s) return 9; if (s === q) return 0; if (s.startsWith(q)) return 1; let k = s.indexOf(q); if (k < 0) return 9;
    while (k >= 0) { if (sep(s[k - 1])) return 2; k = s.indexOf(q, k + 1); } return 3; }; // a word that starts with it, anywhere
  for (let i = 0; i < D.n; i++) {
    let sc = score(D.low[i]); const e = D.lowE[i];
    if (e && sc > 0 && e.includes(q)) { for (const part of e.split('; ')) { const s2 = score(part); if (s2 < sc) sc = s2; if (sc === 0) break; } }
    const cn = D.cardNames && D.cardNames.get(i); if (cn && sc > 0) for (const s of cn) { const s2 = score(s); if (s2 < sc) sc = s2; } // the card's Hindi / Hinglish name
    if (sc > 3) continue; total++;
    B[ORD[D.card.has(i) ? 1 : 0][sc]].push(i);
  }
  const list = [];
  for (const b of B) { if (list.length >= max) break; if (!b.length) continue; const need = max - list.length;
    let pick = b; if (b.length > need * 4) { // only the shortest names can make the list: find the length that fills it
      const cnt = new Uint32Array(130); for (const i of b) cnt[Math.min(129, D.low[i].length)]++;
      let L = 0, s = 0; while (L < 129 && s + cnt[L] < need) s += cnt[L++]; pick = b.filter((i) => Math.min(129, D.low[i].length) <= L); }
    pick.sort((x, y) => D.low[x].length - D.low[y].length || x - y); for (const i of pick) { if (list.length >= max) break; list.push(i); } }
  return { list, more: Math.max(0, total - list.length) };
}

// kingdom → family, without the empty levels (WoRMS gives no class for turtles, for example)
export function ranks(D, i) { const p = D.P[D.path[i]] || []; return ['kingdom', 'phylum', 'class', 'order', 'family'].map((k, j) => [k, p[j]]).filter((r) => r[1]); }
