// Maths, batch 13: Class 6 square tiles laid in equal rows: 12 tiles make three different rectangles, 7 tiles only
// one, so 12 is composite and 7 is prime (Ganita Prakash, Prime Time); Class 7 five towers of cubes for the books
// five friends read, put in order to find the median and levelled to find the mean, then one tower made much
// taller: the mean goes up, the median stays (Ganita Prakash Part 2, Connecting the Dots…).
import { DICT } from './exp_i18n.js';
import { DICT_M13 } from './exp_i18n_m13.js';
import './actions_phys.js';
Object.assign(DICT, DICT_M13);
const X = (en) => ({ en, ...(DICT[en] || {}) });
const N = (en, hi, hg) => ({ en, hi, hg: hg || en });
const V = (K, x, y, z) => new K.THREE.Vector3(x, y, z);
const tl = (K, x) => x[K.app.lang] || x.en;
const tagAt = (K, p, txt, sec = 2.4, dx = 0.05, dy = 0.05) => K.showTag(txt, p, V(K, dx, dy, 0), sec);
const C6 = N('Ch 5 · Prime Time', 'अध्याय 5 · अभाज्य समय', 'Ch 5 · Prime Time (abhajya samay)');
const C7 = N('Part 2 · Ch 5 · Connecting the Dots…', 'भाग 2 · अध्याय 5 · बिंदुओं को जोड़ना…', 'Part 2 · Ch 5 · Connecting the Dots…');
// words shown in the 3D labels
const W = {
  left1: X('1 tile left over'), left2: X('2 tiles left over'),
  f12: X('Factors of 12: 1, 2, 3, 4, 6, 12'), f7: X('Factors of 7: 1, 7'), prime: X('7 is a prime number'), comp: X('12 is a composite number'),
  total: X('Total = 25 books'), median: X('Median = 5'), mean: X('Mean = 5'), mean6: X('Mean = 6'), still: X('Median is still 5'), more: X('B reads 5 more'),
};
const A1 = { r: 1, cu: 0, cv: 0.02 };
const A2 = { r: 2, cu: 0, cv: 0.02 };
const A3 = { r: 3, cu: 0, cv: 0.02 };
const A5 = { r: 5, cu: 0, cv: 0.02 };
const APARK = { r: 3, cu: -0.14, cv: 0.06 };
const B1 = { r: 1, cu: 0.04, cv: -0.03 };
const B2 = { r: 2, cu: 0.04, cv: -0.03 };
const B3 = { r: 3, cu: 0.04, cv: -0.03 };
const arrange = (K, o, key, cfg, sec = 2.0) => K.tween(sec, (k) => o.t.arrange(key, cfg, k));

export const EXPERIMENTS_M13 = [
  // ------------------------------------------------------------------------------------------------ Class 6, Ch 5
  {
    id: 'm6_prime_rectangles', subj: 'maths', cls: 6, ch: C6, topic: 'numbers', title: X('Prime or composite? Making rectangles with tiles'),
    aim: X('To arrange a number of square tiles into rectangles, and find that a prime number of tiles makes only one rectangle, a single row.'),
    kind: X('Prime and composite numbers'),
    setup(K) { const t = K.add(K.MT13.primeTiles(), 0, -0.56); t.camView = { p: V(K, 0.0, 0.34, 0.27), t: V(K, 0.0, 0, 0.02) }; return { t }; },
    steps: [
      { do: X('Take 12 square tiles and lay them all in one row.'), target: 't',
        act: async (K, o) => { o.t.reset(); await arrange(K, o, 'a', A1, 2.2); K.lab.emit('arrange', { obj: o.t.id }); await tagAt(K, o.t.at('a'), '1 × 12', 2.4, 0, 0.0); }, ev: { type: 'arrange' },
        see: X('The 12 tiles make a long rectangle: 1 row of 12 tiles.') },
      { do: X('Now arrange the same 12 tiles in 2 equal rows.'), target: 't',
        act: async (K, o) => { await arrange(K, o, 'a', A2); K.lab.emit('arrange', { obj: o.t.id }); await tagAt(K, o.t.at('a'), '2 × 6', 2.4, 0, 0.0); }, ev: { type: 'arrange' },
        see: X('2 rows of 6 tiles. This is another rectangle, because 2 × 6 = 12.') },
      { do: X('Try 3 equal rows.'), target: 't',
        act: async (K, o) => { await arrange(K, o, 'a', A3); K.lab.emit('arrange', { obj: o.t.id }); await tagAt(K, o.t.at('a'), '3 × 4', 2.4, 0, 0.0); }, ev: { type: 'arrange' },
        see: X('3 rows of 4 tiles. A third rectangle, because 3 × 4 = 12. Turned round, these are also 4 rows of 3, 6 rows of 2 and 12 rows of 1.') },
      { do: X('Try 5 equal rows.'), target: 't',
        act: async (K, o) => { await arrange(K, o, 'a', A5); K.lab.emit('arrange', { obj: o.t.id }); await tagAt(K, o.t.at('a'), tl(K, W.left2), 2.4, 0.06, 0.0); await tagAt(K, o.t.at('right'), tl(K, W.f12), 3.2, 0, 0.0); await tagAt(K, o.t.at('right'), tl(K, W.comp), 2.8, 0, 0.0); }, ev: { type: 'arrange' },
        see: X('5 rows of 2 tiles use only 10 tiles, and 2 tiles are left over. This is not a rectangle, so 5 is not a factor of 12.'),
        why: X('The numbers of rows that make a rectangle are exactly the factors of 12: 1, 2, 3, 4, 6 and 12. A number with more than two factors is a composite number.') },
      { do: X('Put the 12 tiles aside. Take 7 tiles and lay them in one row.'), target: 't',
        act: async (K, o) => { await arrange(K, o, 'a', APARK, 1.6); await arrange(K, o, 'b', B1, 1.8); K.lab.emit('arrange', { obj: o.t.id }); await tagAt(K, o.t.at('b'), '1 × 7', 2.4, 0, 0.0); }, ev: { type: 'arrange' },
        see: X('The 7 tiles make a rectangle of 1 row of 7 tiles.') },
      { do: X('Try to arrange the 7 tiles in 2 equal rows.'), target: 't',
        act: async (K, o) => { await arrange(K, o, 'b', B2); K.lab.emit('arrange', { obj: o.t.id }); await tagAt(K, o.t.at('b'), tl(K, W.left1), 2.6, 0.05, 0.0); }, ev: { type: 'arrange' },
        see: X('2 rows of 3 tiles use 6 tiles, and 1 tile is left over. Not a rectangle.') },
      { do: X('Now try 3 equal rows, then put the tiles back in one row.'), target: 't',
        act: async (K, o) => { await arrange(K, o, 'b', B3); await tagAt(K, o.t.at('b'), tl(K, W.left1), 2.2, 0.05, 0.0); await arrange(K, o, 'b', B1, 1.6); K.lab.emit('arrange', { obj: o.t.id }); await tagAt(K, o.t.at('b'), tl(K, W.f7), 2.6, 0, 0.0); await tagAt(K, o.t.at('b'), tl(K, W.prime), 2.8, 0, 0.0); }, ev: { type: 'arrange' },
        see: X('3 rows of 2 tiles also leave 1 tile over. With 4, 5 or 6 rows it is the same. 7 tiles make only one rectangle: a single row of 7.'),
        why: X('7 has only two factors, 1 and 7 itself. A number with exactly two factors is a prime number.') },
    ],
    eq: { word: 'Prime and composite numbers', sym: '12 = 1 × 12 = 2 × 6 = 3 × 4,   7 = 1 × 7' },
    result: { obs: X('12 tiles made rectangles of 1 × 12, 2 × 6 and 3 × 4, and 5 rows left 2 tiles over. 7 tiles made only a single row; 2 rows and 3 rows each left 1 tile over.'),
      concl: X('A number of tiles that can be laid as a rectangle in only one way, a single row, is a prime number: it has exactly two factors, 1 and itself. A number that makes more than one rectangle is a composite number.'),
      safety: X('Keep the tiles flat on the desk and pick them up one at a time, so that they do not fall and break.'),
      viva: [{ q: X('How many different rectangles can you make with 12 tiles, if a rectangle and its turned copy count as the same?'), a: X('Three: 1 × 12, 2 × 6 and 3 × 4.') },
        { q: X('Can 11 tiles make any rectangle other than a single row?'), a: X('No. 11 is a prime number; its only factors are 1 and 11.') },
        { q: X('Why is 1 neither prime nor composite?'), a: X('1 has only one factor, itself. A prime needs exactly two factors.') }] },
  },
  // ------------------------------------------------------------------------------------------------ Class 7, Part 2 Ch 5
  {
    id: 'm7_mean_median_towers', subj: 'maths', cls: 7, ch: C7, topic: 'data', title: X('Mean and median with towers of cubes'),
    aim: X('To show data as towers of cubes, find the median by putting the towers in order and the mean by levelling them, and see how one very large value changes each.'),
    kind: X('Mean and median'),
    setup(K) { const m = K.add(K.MT13.meanTowers(), 0, -0.56); m.camView = { p: V(K, 0.0, 0.42, 0.58), t: V(K, 0.0, 0.08, 0.1) }; return { m }; },
    steps: [
      { do: X('Five friends, A, B, C, D and E, read 2, 8, 4, 6 and 5 books in a month. Build a tower of cubes for each friend, one cube for each book.'), target: 'm',
        act: async (K, o) => { o.m.reset(); await K.tween(3.0, (k) => o.m.build(k)); K.lab.emit('build', { obj: o.m.id }); await tagAt(K, o.m.at('top'), tl(K, W.total), 2.6, 0, 0.0); }, ev: { type: 'build' },
        see: X('Five towers of different heights: 2, 8, 4, 6 and 5 cubes. Together they have 25 cubes.') },
      { do: X('Put the towers in order, from the shortest to the tallest.'), target: 'm',
        act: async (K, o) => { await K.tween(2.2, (k) => o.m.go('sorted', k, true)); K.lab.emit('order', { obj: o.m.id }); await tagAt(K, o.m.at('s2'), tl(K, W.median), 2.8, 0, 0.02); }, ev: { type: 'order' },
        see: X('In order the towers are 2, 4, 5, 6 and 8. The middle tower, E, has 5 cubes, so the median is 5 books.'),
        why: X('The median is the middle value when the data is put in order. Two friends read fewer books than it and two read more.') },
      { do: X('Now make the towers level: move cubes from the taller towers to the shorter ones, one at a time, until all are the same height.'), target: 'm',
        act: async (K, o) => { await K.tween(3.2, (k) => o.m.go('level', k)); K.lab.emit('level', { obj: o.m.id }); await tagAt(K, o.m.at('line'), tl(K, W.mean), 2.8, 0.04, 0.0); }, ev: { type: 'level' },
        see: X('Three cubes went from B to A and one from D to C. Now every tower is 5 cubes high, so the mean is 5 books.'),
        why: X('Levelling shares the total equally, without adding or removing any cube. The mean is this fair share: the total divided by the number of friends.') },
      { do: X('Check the mean by working it out.'), target: 'm',
        act: async (K, o) => { const p = o.m.at('top'); await tagAt(K, p, '2 + 4 + 5 + 6 + 8 = 25', 2.4, 0, 0.0); await tagAt(K, p, '25 ÷ 5 = 5', 2.4, 0, 0.0); K.lab.emit('write', { obj: o.m.id }); }, ev: { type: 'write' },
        see: X('The total of 25 books divided by 5 friends is 5. The calculation gives the same mean as levelling.') },
      { do: X('Put the cubes back on their own towers. B then reads 5 more books: add 5 cubes to B’s tower.'), target: 'm',
        act: async (K, o) => { await K.tween(3.0, (k) => o.m.go('tall', k)); K.lab.emit('add', { obj: o.m.id }); await tagAt(K, o.m.at('s4'), tl(K, W.more), 2.4, 0.05, 0.0); await tagAt(K, o.m.at('s2'), tl(K, W.still), 2.8, 0, 0.02); }, ev: { type: 'add' },
        see: X('B’s tower is now 13 cubes, much taller than the rest. The towers in order are 2, 4, 5, 6 and 13, and the middle one is still 5, so the median does not change.') },
      { do: X('Level the towers again.'), target: 'm',
        act: async (K, o) => { await K.tween(3.6, (k) => o.m.go('level2', k)); K.lab.emit('level', { obj: o.m.id }); await tagAt(K, o.m.at('line'), tl(K, W.mean6), 2.6, 0.04, 0.0); await tagAt(K, o.m.at('top'), '30 ÷ 5 = 6', 2.6, 0, 0.0); }, ev: { type: 'level' },
        see: X('Seven cubes from B fill up the other towers. Every tower is now 6 cubes high: the mean went up from 5 to 6, but the median stayed 5.'),
        why: X('The mean uses every value, so one very large value pulls it up. The median only looks at the middle value, so it hardly changes.') },
    ],
    eq: { word: 'Mean and median', sym: 'Mean = 25 ÷ 5 = 5,  30 ÷ 5 = 6;  Median = 5' },
    result: { obs: X('The towers of 2, 8, 4, 6 and 5 cubes, put in order, had 5 cubes in the middle tower. Levelled, every tower was 5 cubes high. With 5 more cubes on B, the middle tower was still 5, but the level towers were 6 high.'),
      concl: X('The median is the middle value of the data put in order. The mean is the level height when the total is shared equally: the sum divided by the number of values. One very large value raises the mean but leaves the median almost the same.'),
      safety: X('Build the towers on a flat desk and keep them away from the edge, so that they do not fall.'),
      viva: [{ q: X('What is the median of 3, 9, 1, 7 and 5?'), a: X('In order: 1, 3, 5, 7, 9. The middle value is 5.') },
        { q: X('What is the mean of 3, 9, 1, 7 and 5?'), a: X('The total is 25, and 25 ÷ 5 = 5.') },
        { q: X('Which one changes more when one value is very large, the mean or the median?'), a: X('The mean. The median stays near the middle of the data.') }] },
  },
];
