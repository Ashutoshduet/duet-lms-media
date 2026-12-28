// Maths, batch 24: Class 6 the Sieve of Eratosthenes on number tiles 1 to 50: 1 is turned grey, 2 is ringed and its
// multiples pushed down, then 3, 5 and 7; 11 × 11 = 121 is beyond 50, so the 15 tiles still standing are the primes
// (Ganita Prakash 6, Prime Time, 5.2 Prime numbers);
// Class 10 a string between pegs A(1, 1) and B(7, 4) on a coordinate pegboard, with knots P(3, 2) and Q(5, 3) that cut it
// into three equal parts; the dashed steps 2 across, 1 up and 4 across, 2 up are similar triangles, the section formula
// gives P again, and the ratio 1 : 1 gives the mid-point M(4, 2.5) (NCERT 10, Coordinate Geometry, 7.3 Section formula).
import { DICT } from './exp_i18n.js';
import { DICT_M24 } from './exp_i18n_m24.js';
import './actions_phys.js';
Object.assign(DICT, DICT_M24);
const X = (en) => ({ en, ...(DICT[en] || {}) });
const N = (en, hi, hg) => ({ en, hi, hg: hg || en });
const tl = (K, x) => x[K.app.lang] || x.en;
const V = (K, x, y, z) => new K.THREE.Vector3(x, y, z);
const tagAt = (K, p, txt, sec = 2.4, dx = 0.05, dy = 0.05) => K.showTag(txt, p, V(K, dx, dy, 0), sec);
const C6 = N('Ch 5 · Prime Time', 'अध्याय 5 · अभाज्य समय', 'Ch 5 · Prime Time (abhajya samay)');
const C10g = N('Ch 7 · Coordinate Geometry', 'अध्याय 7 · निर्देशांक ज्यामिति', 'Ch 7 · Coordinate geometry');
// words shown on the apparatus and in the 3D labels
const W = {
  neither: X('1: neither prime nor composite'), primes15: X('15 primes from 1 to 50'), beyond: X('beyond 50'),
  ratio12: X('AP : PB = 1 : 2'), ratio21: X('AQ : QB = 2 : 1'), similar: X('Similar triangles: 2 : 4 = 1 : 2'), same: X('Same point as the knot'),
};
const PRIMES = '2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47';

export const EXPERIMENTS_M24 = [
  // ------------------------------------------------------------------------------------------------ Class 6, Ch 5
  {
    id: 'm6_sieve_primes', subj: 'maths', cls: 6, ch: C6, topic: 'numbers', title: X('The Sieve of Eratosthenes: finding the primes up to 50 with number tiles'),
    aim: X('To find all the prime numbers from 1 to 50 by pushing down the multiples of 2, 3, 5 and 7 on a board of number tiles, the way Eratosthenes did more than 2,000 years ago.'),
    kind: X('Prime numbers with a sieve'),
    setup(K) { const s = K.add(K.MT24.sieveBoard(), 0, -0.56); return { s }; },
    steps: [
      { do: X('Look at the board of tiles from 1 to 50. 1 has only one factor, itself, so turn tile 1 grey.'), target: 's',
        act: async (K, o) => { o.s.reset(); await K.tween(1.2, (k) => o.s.one(k)); K.lab.emit('cross', { obj: o.s.id }); await tagAt(K, o.s.at('n1'), tl(K, W.neither), 2.6, 0, 0.01); }, ev: { type: 'cross' },
        see: X('Tile 1 goes down. 1 is neither prime nor composite, because a prime has exactly two factors: 1 and itself.') },
      { do: X('2 is the first prime. Ring tile 2, then push down every multiple of 2 after it: 4, 6, 8 and so on up to 50.'), target: 's',
        act: async (K, o) => { await K.tween(0.9, (k) => o.s.ring(2, k)); const m = o.s.multiples(2); await K.tween(5.5, (k) => o.s.cross(m, 2, k));
          K.lab.emit('cross', { obj: o.s.id }); await tagAt(K, o.s.at('n2'), '4, 6, 8, … 50', 2.6, 0, 0.01); }, ev: { type: 'cross' },
        see: X('24 tiles go down with a blue cross. Every even number after 2 has 2 as a factor, so none of them is prime.') },
      { do: X('The next tile still standing is 3. Ring it, then push down the multiples of 3 that are still standing.'), target: 's',
        act: async (K, o) => { await K.tween(0.9, (k) => o.s.ring(3, k)); const m = o.s.multiples(3); await K.tween(3.2, (k) => o.s.cross(m, 3, k));
          K.lab.emit('cross', { obj: o.s.id }); await tagAt(K, o.s.at('n3'), m.join(', '), 2.6, 0, 0.01); }, ev: { type: 'cross' },
        see: X('6, 12 and 18 were already down, because they are also multiples of 2. Only 7 more tiles go down in orange: 9, 15, 21, 27, 33, 39 and 45.') },
      { do: X('The next tile standing is 5. Ring it and push down its multiples that are left. Then do the same with 7.'), target: 's',
        act: async (K, o) => { await K.tween(0.9, (k) => o.s.ring(5, k)); const m5 = o.s.multiples(5); await K.tween(1.6, (k) => o.s.cross(m5, 5, k)); tagAt(K, o.s.at('n5'), m5.join(', '), 2.2, 0, 0.01);
          await K.tween(0.9, (k) => o.s.ring(7, k)); const m7 = o.s.multiples(7); await K.tween(1.2, (k) => o.s.cross(m7, 7, k));
          K.lab.emit('cross', { obj: o.s.id }); await tagAt(K, o.s.at('n7'), m7.join(', '), 2.2, 0, 0.01); }, ev: { type: 'cross' },
        see: X('5 pushes down only 25 and 35, and 7 pushes down only 49. All their other multiples had already gone down with a smaller factor.') },
      { do: X('The next tile standing is 11. Are any multiples of 11 still standing? Then ring every tile that is still standing.'), target: 's',
        act: async (K, o) => { await tagAt(K, o.s.at('n11'), `11 × 11 = 121: ${tl(K, W.beyond)}`, 2.4, 0, 0.01); const left = o.s.standing(); await K.tween(4, (k) => o.s.ringAll(left, k));
          o.s.row(0, PRIMES, '#1b5e20'); o.s.row(1, tl(K, W.primes15), '#37474f'); K.lab.emit('ring', { obj: o.s.id }); await tagAt(K, o.s.at('row0'), tl(K, W.primes15), 2.6, 0, 0.02); }, ev: { type: 'ring' },
        see: X('22, 33 and 44 are already down, and 11 × 11 = 121 is more than 50, so nothing is left to cross. The 15 tiles still standing are the primes from 1 to 50. 2 is the only even prime.'),
        why: X('A composite number up to 50 always has a factor of 7 or less, since 11 × 11 = 121. So the multiples of 2, 3, 5 and 7 remove them all.') },
    ],
    eq: { word: 'Sieve of Eratosthenes', sym: '2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47' },
    result: { obs: X('2 pushed down 24 tiles, 3 pushed down 7, 5 pushed down 2 and 7 pushed down 1. With tile 1, that is 35 tiles down and 15 tiles left standing.'),
      concl: X('Crossing out the multiples of each prime in turn leaves only the primes. There are 15 primes from 1 to 50: 2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43 and 47. 1 is neither prime nor composite, and 2 is the only even prime.'),
      safety: X('Keep the small tiles away from very young children, and put them back in their box after the activity.'),
      viva: [{ q: X('Why do we not need to cross the multiples of 11 on a board up to 50?'), a: X('Its smaller multiples 22, 33 and 44 are already crossed by 2 or 3, and 11 × 11 = 121 is beyond 50.') },
        { q: X('Find two pairs of primes from the board that differ by 2.'), a: X('3 and 5, 5 and 7, 11 and 13, 17 and 19, 29 and 31, 41 and 43. These are called twin primes.') },
        { q: X('Up to 100, which primes would you need to cross out multiples of?'), a: X('Only 2, 3, 5 and 7, because 11 × 11 = 121 is more than 100.') }] },
  },
  // ------------------------------------------------------------------------------------------------ Class 10, Ch 7
  {
    id: 'm10_section_string', subj: 'maths', cls: 10, ch: C10g, topic: 'geometry', title: X('A string between two pegs on a grid: dividing it in the ratio 1 : 2 with the section formula'),
    aim: X('To divide a string stretched from A(1, 1) to B(7, 4) on a coordinate pegboard into three equal parts, read the point that divides it in the ratio 1 : 2, and check it with the section formula.'),
    kind: X('Section formula'),
    setup(K) { const b = K.add(K.MT24.sectionPegboard(), 0, -0.56); return { b }; },
    steps: [
      { do: X('Fix a peg at A(1, 1) and another at B(7, 4) on the pegboard, and stretch a string from A to B.'), target: 'b',
        act: async (K, o) => { o.b.reset(); await K.tween(1, (k) => o.b.peg('A', k)); await K.tween(1, (k) => o.b.peg('B', k)); await K.tween(2, (k) => o.b.stretch(k));
          K.lab.emit('build', { obj: o.b.id }); await tagAt(K, o.b.at('B'), 'AB', 2, 0.02, 0.02); }, ev: { type: 'build' },
        see: X('The string makes the line segment AB, which rises 3 units while it goes 6 units to the right.') },
      { do: X('The string has two knots that cut it into three equal parts. Call the knot nearer A, P, and the other knot, Q.'), target: 'b',
        act: async (K, o) => { await K.tween(1, (k) => o.b.knot('P', k)); tagAt(K, o.b.at('P'), tl(K, W.ratio12), 2.6, -0.02, 0.03); await K.tween(1, (k) => o.b.knot('Q', k));
          K.lab.emit('knot', { obj: o.b.id }); await tagAt(K, o.b.at('Q'), tl(K, W.ratio21), 2.6, 0.02, 0.03); }, ev: { type: 'knot' },
        see: X('P sits at (3, 2) and Q at (5, 3). AP is one part and PB is two parts, so P divides AB in the ratio 1 : 2. Q divides it in the ratio 2 : 1.') },
      { do: X('Draw steps under the string from A to P and from P to B: first along the x-axis, then straight up.'), target: 'b',
        act: async (K, o) => { o.b.steps(true); K.lab.emit('draw', { obj: o.b.id }); await tagAt(K, o.b.at('row0'), tl(K, W.similar), 2.8, 0, 0.03); }, ev: { type: 'draw' },
        see: X('From A to P the string goes 2 across and 1 up. From P to B it goes 4 across and 2 up, exactly double. The two step triangles are similar, with sides in the ratio 1 : 2.'),
        why: X('The string has the same slope all along, so the two triangles have the same angles. Similar triangles have their sides in the same ratio as AP to PB.') },
      { do: X('Now find P with the section formula, using the ratio 1 : 2 and the points A(1, 1) and B(7, 4).'), target: 'b',
        act: async (K, o) => { o.b.row(0, 'x = (1 × 7 + 2 × 1) / (1 + 2) = 9/3 = 3'); await K.sleep(1.2); o.b.row(1, 'y = (1 × 4 + 2 × 1) / (1 + 2) = 6/3 = 2');
          K.lab.emit('calc', { obj: o.b.id }); await tagAt(K, o.b.at('P'), `P(3, 2): ${tl(K, W.same)}`, 2.8, -0.02, 0.03); }, ev: { type: 'calc' },
        see: X('x is 1 × 7 plus 2 × 1, divided by 3, which is 3. y is 1 × 4 plus 2 × 1, divided by 3, which is 2. The formula gives P(3, 2), the same point as the knot.') },
      { do: X('Find the mid-point M of AB: fold the string in half, or use the section formula with the ratio 1 : 1.'), target: 'b',
        act: async (K, o) => { await K.tween(1.2, (k) => o.b.knot('M', k)); o.b.row(0, 'M = ((1 + 7)/2, (1 + 4)/2) = (4, 2.5)'); o.b.row(1, 'P(3, 2) · M(4, 2.5) · Q(5, 3)');
          K.lab.emit('knot', { obj: o.b.id }); await tagAt(K, o.b.at('M'), 'M(4, 2.5)', 2.4, 0.02, 0.03); }, ev: { type: 'knot' },
        see: X('The middle of the string is at (4, 2.5), between P and Q. With the ratio 1 : 1 the section formula becomes the mid-point formula: the average of the x-coordinates and the average of the y-coordinates.') },
    ],
    eq: { word: 'Section formula', sym: 'P = ((m₁x₂ + m₂x₁)/(m₁ + m₂), (m₁y₂ + m₂y₁)/(m₁ + m₂))' },
    result: { obs: X('The knots fell at P(3, 2) and Q(5, 3) and the middle of the string at M(4, 2.5). The steps under AP were 2 and 1, and under PB they were 4 and 2.'),
      concl: X('The point that divides the segment from (x₁, y₁) to (x₂, y₂) in the ratio m₁ : m₂ is found with the section formula. For A(1, 1), B(7, 4) and the ratio 1 : 2 it gives P(3, 2), exactly where the knot is. For the ratio 1 : 1 it gives the mid-point.'),
      safety: X('Push the pegs in gently with your palm, not your thumb, and keep the string short so nobody trips over it.'),
      viva: [{ q: X('Find the point that divides the segment from A(1, 1) to B(7, 4) in the ratio 2 : 1.'), a: X('x = (2 × 7 + 1 × 1)/3 = 5 and y = (2 × 4 + 1 × 1)/3 = 3, so the point is Q(5, 3).') },
        { q: X('What are the coordinates of the mid-point of (2, 6) and (8, 2)?'), a: X('((2 + 8)/2, (6 + 2)/2) = (5, 4).') },
        { q: X('Why are the two step triangles under the string similar?'), a: X('Their angles are equal: both have a right angle, and the string makes the same angle with the horizontal step in both.') }] },
  },
];
