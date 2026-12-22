// DUET Ocean Lab 360 · where a card turns up in the NCERT school books (current rationalised textbooks).
// bookOf(id) → { book: T3, named: 'Pristis' | null } or null. The book comes from the card's place in the tree of life
// (js/cardtax.js); "named" is set when the book itself gives this genus as an example.
import { T3 } from './content.js';
import { TAX } from './cardtax.js';

const B = {
  ak: T3('Class 11 Biology · Animal Kingdom', 'कक्षा 11 जीव विज्ञान · प्राणि जगत', 'Class 11 Biology · Animal Kingdom'),
  pk: T3('Class 11 Biology · Plant Kingdom (algae)', 'कक्षा 11 जीव विज्ञान · वनस्पति जगत (शैवाल)', 'Class 11 Biology · Plant Kingdom (algae)'),
  bc: T3('Class 11 Biology · Biological Classification', 'कक्षा 11 जीव विज्ञान · जीव जगत का वर्गीकरण', 'Class 11 Biology · Biological Classification'),
  mf: T3('Class 11 Biology · Morphology of Flowering Plants', 'कक्षा 11 जीव विज्ञान · पुष्पी पादपों की आकारिकी', 'Class 11 Biology · Morphology of Flowering Plants'),
};
// genera the NCERT Class 11 Biology book gives by name as examples (Animal Kingdom, Plant Kingdom, Morphology)
const NAMED = new Set(('Sycon Scypha Euspongia Physalia Adamsia Pennatula Gorgonia Meandrina Aurelia Obelia Pleurobrachia Ctenoplana Nereis Limulus '
  + 'Pinctada Sepia Loligo Octopus Aplysia Dentalium Chaetopleura Asterias Echinus Antedon Cucumaria Ophiura Balanoglossus Saccoglossus Ascidia Salpa '
  + 'Doliolum Branchiostoma Petromyzon Myxine Scoliodon Pristis Carcharodon Trygon Torpedo Exocoetus Hippocampus Chelone Crocodylus Aptenodytes '
  + 'Delphinus Balaenoptera Laminaria Fucus Dictyota Ectocarpus Sargassum Porphyra Polysiphonia Gracilaria Gelidium Rhizophora').split(' '));
const PHYLUM = { Rhodophyta: 'pk', Chlorophyta: 'pk', Ochrophyta: 'pk', Heterokontophyta: 'bc', Bacillariophyta: 'bc', Myzozoa: 'bc', Cyanobacteria: 'bc', Tracheophyta: 'mf' };
// cards with no tree-of-life row of their own, or whose idea (not genus) is the one in the book
const EXTRA = { breathingroots: 'mf' };
// cards whose animal the book names under an older genus name than today's (WoRMS): Chelone for the green turtle, Adamsia for the cloak anemone
const AS = { turtle: 'Chelone', adamsia: 'Adamsia' };

export function bookOf(id) {
  const t = TAX[id];
  let k = EXTRA[id] || null;
  if (!k && t) k = t[4] === 'Animalia' ? 'ak' : PHYLUM[t[5]] || null;
  if (!k) return null;
  const genus = t ? (t[9] || (t[3] === 'genus' ? t[1] : '')) : '';
  return { book: B[k], named: AS[id] || (NAMED.has(genus) ? genus : null) };
}
// the same as one line in each language, ready for a card's row: "Class 11 Biology · Animal Kingdom (named there: Pristis)"
const NM = T3('named there', 'वहाँ नाम दिया है', 'wahan naam diya hai');
export function bookLine(id) {
  const b = bookOf(id); if (!b) return null;
  const o = {}; for (const l of ['en', 'hi', 'hg']) o[l] = b.book[l] + (b.named ? ` (${NM[l]}: ${b.named})` : '');
  return o;
}
