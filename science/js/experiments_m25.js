// Maths, batch 25: Class 9 two sticks crossed as the diagonals of a quadrilateral with a thread round their ends: equal
// sticks at right angles make a square, but turning one makes a rectangle, so the converse "equal diagonals, so a square"
// is false; sticks that cut each other in half always make a parallelogram, so that converse is true, and sliding one
// stick off its middle breaks it (Ganita Manjari 9 Part 2, Ch 9 Propositions and their Converses);
// Class 10 paper strips 3, 5, 7, 9 and 11 cm long pasted side by side on squared paper: every strip sticks out 2 cm above
// the one before and their tops lie on a straight line, unlike strips 1, 2, 4 and 8 cm long; then a₁₀ = a + 9d
// (NCERT 10, Arithmetic Progressions, the lab-manual paper-cutting activity).
import { DICT } from './exp_i18n.js';
import { DICT_M25 } from './exp_i18n_m25.js';
import './actions_phys.js';
Object.assign(DICT, DICT_M25);
const X = (en) => ({ en, ...(DICT[en] || {}) });
const N = (en, hi, hg) => ({ en, hi, hg: hg || en });
const tl = (K, x) => x[K.app.lang] || x.en;
const V = (K, x, y, z) => new K.THREE.Vector3(x, y, z);
const tagAt = (K, p, txt, sec = 2.4, dx = 0.05, dy = 0.05) => K.showTag(txt, p, V(K, dx, dy, 0), sec);
const C9 = N('Ch 9 · Propositions and their Converses', 'अध्याय 9 · प्रतिज्ञप्तियाँ और उनके विलोम', 'Ch 9 · Propositions aur unke converse');
const C10 = N('Ch 5 · Arithmetic Progressions', 'अध्याय 5 · समांतर श्रेढ़ियाँ', 'Ch 5 · Arithmetic Progressions (samantar shredhiyan)');
// words shown on the apparatus and in the 3D labels
const W = {
  square: X('Square'), rect: X('Rectangle: equal diagonals, not a square'), para: X('Parallelogram'), notPara: X('Not a parallelogram'),
  rhombus: X('Rhombus'), counter: X('Counterexample'), apT: X('AP: 3, 5, 7, 9, 11'), naT: X('Not an AP: 1, 2, 4, 8'), straight: X('Tops on a straight line'),
  bent: X('Tops bend upwards'), sides: X('Sides'), diag: X('Diagonals'),
};
// write the sides and the angles of the quadrilateral the thread makes on the two lines in front
const measureRows = (K, o) => { const m = o.q.measure();
  o.q.row(0, `${tl(K, W.sides)}: AB = ${m.s[0]}, BC = ${m.s[1]}, CD = ${m.s[2]}, DA = ${m.s[3]} cm`);
  o.q.row(1, `∠A = ${m.a[0]}°, ∠B = ${m.a[1]}°, ∠C = ${m.a[2]}°, ∠D = ${m.a[3]}° · ${tl(K, W.diag)}: ${m.d[0]} cm, ${m.d[1]} cm`); };
const go = async (K, o, name, sec) => { o.q.go(name, 0); await K.tween(sec, (k) => { o.q.go(name, k); measureRows(K, o); }); o.q.go(name, 1); measureRows(K, o); };

export const EXPERIMENTS_M25 = [
  // ------------------------------------------------------------------------------------------------ Class 9, Ch 9
  {
    id: 'm9_diagonal_converse', subj: 'maths', cls: 9, ch: C9, topic: 'geometry', title: X('Two sticks and a thread: testing a proposition and its converse with the diagonals of a quadrilateral'),
    aim: X('To test two propositions about the diagonals of a quadrilateral, and their converses, by crossing two sticks and tying a thread round their ends, and to see that a true proposition can have a false converse.'),
    kind: X('Propositions and converses'),
    setup(K) { const q = K.add(K.MT25.diagonalSticks(), 0, -0.56); return { q }; },
    steps: [
      { do: X('Proposition P: if a quadrilateral is a square, its diagonals are equal. Cross two 20 cm sticks at their middles, at right angles, and tie a thread round their four ends.'), target: 'q',
        act: async (K, o) => { o.q.reset(); await K.sleep(0.6); o.q.thread(true); o.q.sides(true); measureRows(K, o);
          K.lab.emit('build', { obj: o.q.id }); await tagAt(K, o.q.at('O'), tl(K, W.square), 2.4, 0.03, 0.03); }, ev: { type: 'build' },
        see: X('The thread makes a square ABCD: all four sides are 14.1 cm and all four angles are 90°. Its diagonals are the two sticks, both 20 cm long, so P is true.') },
      { do: X('Now its converse Q: if the diagonals of a quadrilateral are equal, it is a square. Keep the sticks crossed at their middles and turn one until they meet at 55°.'), target: 'q',
        act: async (K, o) => { await go(K, o, 'rect60', 2.4); K.lab.emit('turn', { obj: o.q.id }); await tagAt(K, o.q.at('O'), `${tl(K, W.counter)}: ${tl(K, W.rect)}`, 3, 0.03, 0.03); }, ev: { type: 'turn' },
        see: X('The diagonals are still both 20 cm, but the thread now makes a rectangle with sides 9.2 cm and 17.7 cm. It is not a square. One counterexample is enough: the converse Q is false.'),
        why: X('A proposition and its converse are different statements. Proving one does not prove the other, and a true proposition can have a false converse.') },
      { do: X('Proposition R: if a quadrilateral is a parallelogram, its diagonals bisect each other. Test its converse: cross a 22 cm stick and a 13 cm stick at their middles, and turn one of them.'), target: 'q',
        act: async (K, o) => { await go(K, o, 'para', 2.2); tagAt(K, o.q.at('O'), tl(K, W.para), 1.8, 0.03, 0.03); await K.sleep(1.2); await go(K, o, 'para2', 2.4);
          K.lab.emit('turn', { obj: o.q.id }); await tagAt(K, o.q.at('O'), tl(K, W.para), 2.4, 0.03, 0.03); }, ev: { type: 'turn' },
        see: X('At every angle the thread makes a parallelogram: the opposite sides stay equal and the opposite angles stay equal. If the diagonals bisect each other, the quadrilateral is a parallelogram, so this converse is true.'),
        why: X('Triangles AOB and COD are congruent by SAS: OA = OC, OB = OD, and the vertically opposite angles at O are equal. So AB = CD, and AB is parallel to CD. Trying a few angles only suggests this; the proof shows it for every quadrilateral.') },
      { do: X('Slide the short stick along so that O is no longer its middle: OB becomes 2.6 cm and OD becomes 10.4 cm.'), target: 'q',
        act: async (K, o) => { await go(K, o, 'kite', 2.2); K.lab.emit('slide', { obj: o.q.id }); await tagAt(K, o.q.at('O'), tl(K, W.notPara), 2.6, 0.03, 0.03); }, ev: { type: 'slide' },
        see: X('The opposite sides are no longer equal, so the thread does not make a parallelogram any more. Crossing is not enough: each diagonal must cut the other in half.') },
      { do: X('Can the false converse Q be made true by adding conditions? Put O back at the middle of both sticks and turn them to 90°. Then swap in the two 20 cm sticks.'), target: 'q',
        act: async (K, o) => { await go(K, o, 'rhombus', 2); tagAt(K, o.q.at('O'), tl(K, W.rhombus), 1.8, 0.03, 0.03); await K.sleep(1.4); await go(K, o, 'square', 2);
          K.lab.emit('turn', { obj: o.q.id }); await tagAt(K, o.q.at('O'), tl(K, W.square), 2.4, 0.03, 0.03); }, ev: { type: 'turn' },
        see: X('Diagonals that bisect each other at right angles make a rhombus. When they are also equal, the thread makes a square again. If the diagonals of a quadrilateral are equal, bisect each other and are at right angles, it is a square: that statement is true.') },
    ],
    eq: { word: 'Converse', sym: 'OA = OC, OB = OD ⇒ AB = CD, AB ∥ CD' },
    result: { obs: X('Equal diagonals gave a square only when they also bisected each other at right angles; at 55° they gave a rectangle. Diagonals that bisected each other always gave a parallelogram, at every angle, and stopped doing so when one stick was slid off its middle.'),
      concl: X('The converse of a proposition swaps what is given with what is concluded. "A square has equal diagonals" is true, but its converse "a quadrilateral with equal diagonals is a square" is false: a rectangle is a counterexample. "A parallelogram has diagonals that bisect each other" and its converse are both true.'),
      safety: X('Use sticks with smooth, rounded ends, and keep them low on the table so they do not poke anyone.'),
      viva: [{ q: X('What is the converse of "if a quadrilateral is a rectangle, its diagonals are equal"? Is it true?'), a: X('"If the diagonals of a quadrilateral are equal, it is a rectangle." It is false: an isosceles trapezium also has equal diagonals.') },
        { q: X('How many counterexamples do you need to show that a statement is false?'), a: X('Just one.') },
        { q: X('Diagonals of a quadrilateral bisect each other at right angles. What can you say about it?'), a: X('It is a rhombus: all four sides are equal.') }] },
  },
  // ------------------------------------------------------------------------------------------------ Class 10, Ch 5
  {
    id: 'm10_ap_strips', subj: 'maths', cls: 10, ch: C10, topic: 'numbers', title: X('Paper strips on squared paper: checking whether a list of numbers is an AP'),
    aim: X('To check whether a list of numbers forms an arithmetic progression by pasting paper strips of those lengths side by side, and to find a later term with the formula aₙ = a + (n − 1)d.'),
    kind: X('Arithmetic progression with paper strips'),
    setup(K) { const s = K.add(K.MT25.apStrips(), 0, -0.56); return { s }; },
    steps: [
      { do: X('Cut paper strips 2 cm wide and 3, 5, 7, 9 and 11 cm long. Paste them side by side on squared paper, all standing on the same base line.'), target: 's',
        act: async (K, o) => { o.s.reset(); await K.tween(3.5, (k) => o.s.paste('ap', k)); o.s.title('ap', tl(K, W.apT)); K.lab.emit('paste', { obj: o.s.id }); await tagAt(K, o.s.at('ap4'), '11 cm', 2, 0.02, 0.02); }, ev: { type: 'paste' },
        see: X('The strips make a staircase that climbs from left to right.') },
      { do: X('Look at the piece of each strip that sticks out above the strip before it. Colour that piece yellow and measure it.'), target: 's',
        act: async (K, o) => { o.s.jumps('ap', true); K.lab.emit('mark', { obj: o.s.id }); await tagAt(K, o.s.at('ap2'), 'd = 2 cm', 2.6, 0.02, 0.02); }, ev: { type: 'mark' },
        see: X('Every yellow piece is 2 cm: each term is 2 more than the term before it. The difference is the same all along, so 3, 5, 7, 9, 11 is an arithmetic progression with first term a = 3 and common difference d = 2.') },
      { do: X('Lay a ruler along the tops of the strips.'), target: 's',
        act: async (K, o) => { o.s.tops('ap', true); K.lab.emit('ruler', { obj: o.s.id }); await tagAt(K, o.s.at('ap3'), tl(K, W.straight), 2.6, 0.02, 0.03); }, ev: { type: 'ruler' },
        see: X('The tops of all five strips lie on one straight line, because every step goes one strip across and 2 cm up.') },
      { do: X('Now paste strips 1, 2, 4 and 8 cm long next to them, and colour their pieces that stick out in the same way.'), target: 's',
        act: async (K, o) => { await K.tween(2.8, (k) => o.s.paste('na', k)); o.s.title('na', tl(K, W.naT)); o.s.jumps('na', true); o.s.tops('na', true);
          K.lab.emit('paste', { obj: o.s.id }); await tagAt(K, o.s.at('na3'), tl(K, W.bent), 2.6, -0.02, 0.03); }, ev: { type: 'paste' },
        see: X('The pieces that stick out are 1, 2 and 4 cm: they keep growing, and the tops bend upwards instead of lying on a straight line. The differences are not equal, so 1, 2, 4, 8 is not an AP.') },
      { do: X('Without cutting any more strips, find how long the 10th strip of the AP would be.'), target: 's',
        act: async (K, o) => { o.s.row(0, 'aₙ = a + (n − 1)d'); await K.sleep(1); o.s.row(1, 'a₁₀ = 3 + (10 − 1) × 2 = 3 + 18 = 21 cm');
          K.lab.emit('calc', { obj: o.s.id }); await tagAt(K, o.s.at('ap4'), 'a₁₀ = 21 cm', 2.6, 0.02, 0.02); }, ev: { type: 'calc' },
        see: X('a₁₀ is 3 plus 9 times 2, which is 21. The 10th strip would be 21 cm long: the first strip and 9 equal pieces of 2 cm on top of it.') },
    ],
    eq: { word: 'nth term of an AP', sym: 'aₙ = a + (n − 1)d' },
    result: { obs: X('Each strip of 3, 5, 7, 9 and 11 cm stuck out 2 cm above the one before, and the tops were in a straight line. The strips of 1, 2, 4 and 8 cm stuck out by 1, 2 and 4 cm, and their tops bent upwards.'),
      concl: X('A list of numbers is an arithmetic progression when every term differs from the one before it by the same amount, the common difference d. Then the strips rise in equal steps, and the nth term is a + (n − 1)d.'),
      safety: X('Cut the strips with blunt-ended scissors, cutting away from your hand, and wipe off any extra glue.'),
      viva: [{ q: X('Is 2, 6, 10, 14 an AP? What is d?'), a: X('Yes. Each term is 4 more than the one before, so d = 4.') },
        { q: X('Strips of 15, 12, 9 and 6 cm are pasted in that order. Is it an AP?'), a: X('Yes, with d = −3. The staircase goes down in equal steps.') },
        { q: X('Find the 20th term of 3, 5, 7, 9, …'), a: X('a₂₀ = 3 + 19 × 2 = 41.') }] },
  },
];
