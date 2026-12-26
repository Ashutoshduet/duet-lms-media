// Maths, batch 23: Class 8 staircases of cube towers for sums of consecutive numbers: 7 = 3 + 4, every odd number is
// n + (n + 1), 10 = 1 + 2 + 3 + 4, 12 = 3 + 4 + 5, 15 = 7 + 8 = 4 + 5 + 6 = 1 + 2 + 3 + 4 + 5, but no staircase makes
// 8 or 16, the powers of 2 (Ganita Prakash 8, Number Play, sums of consecutive numbers);
// Class 8 a jug of juice poured into a 200 mL glass and a 300 mL glass with per cent scales: 150 mL is 75% of the small
// glass and 210 mL is only 70% of the big one, so the glass with less juice is fuller; 75% of 300 mL is 225 mL
// (Ganita Prakash 8 Part 2, Fractions in Disguise, percentages).
import { DICT } from './exp_i18n.js';
import { DICT_M23 } from './exp_i18n_m23.js';
import './actions_phys.js';
Object.assign(DICT, DICT_M23);
const X = (en) => ({ en, ...(DICT[en] || {}) });
const N = (en, hi, hg) => ({ en, hi, hg: hg || en });
const tl = (K, x) => x[K.app.lang] || x.en;
const V = (K, x, y, z) => new K.THREE.Vector3(x, y, z);
const tagAt = (K, p, txt, sec = 2.4, dx = 0.05, dy = 0.05) => K.showTag(txt, p, V(K, dx, dy, 0), sec);
const C8p = N('Ch 5 · Number Play', 'अध्याय 5 · संख्याओं का खेल', 'Ch 5 · Number play');
const C8f = N('Part 2 · Ch 1 · Fractions in Disguise', 'भाग 2 · अध्याय 1 · भेस बदले भिन्न', 'Part 2 · Ch 1 · Fractions in disguise');
// words shown on the apparatus and in the 3D labels
const W = {
  make: X('Make'), tooSmall: X('too small'), tooBig: X('too big'), noWay: X('No staircase makes 8'), noWay16: X('No staircase makes 16'),
  fuller: X('A is fuller'), same: X('Now both are 75% full'),
};
const sumTxt = (p) => `${p.join(' + ')} = ${p.reduce((a, b) => a + b, 0)}`;
// build a staircase in a slot, drop its cubes and write its sum
const stair = async (K, s, slot, parts, ok = true, sec = 2.2) => { s.build(slot, parts); await K.tween(sec, (k) => s.drop(slot, k)); s.sum(slot, sumTxt(parts), ok); };
// try a staircase that does not make the goal: write its sum in red with 'too small' or 'too big'
const miss = async (K, s, slot, parts, goal) => { await stair(K, s, slot, parts, false, 1.4); const t = parts.reduce((a, b) => a + b, 0);
  await tagAt(K, s.at('slot' + slot), `${t}: ${tl(K, t < goal ? W.tooSmall : W.tooBig)}`, 1.6, 0, 0.01); };

export const EXPERIMENTS_M23 = [
  // ------------------------------------------------------------------------------------------------ Class 8, Ch 5
  {
    id: 'm8_consecutive_sums', subj: 'maths', cls: 8, ch: C8p, topic: 'numbers', title: X('Staircases of cubes: which numbers are sums of consecutive numbers?'),
    aim: X('To build staircases of cube towers that grow by one cube at a time, find which numbers can be written as a sum of consecutive numbers, and find the numbers that never can.'),
    kind: X('Sums of consecutive numbers'),
    setup(K) { const s = K.add(K.MT23.cubeStairs(), 0, -0.56); return { s }; },
    steps: [
      { do: X('Make 7 as a sum of two consecutive numbers. Build a tower of 3 cubes and, next to it, a tower of 4 cubes.'), target: 's',
        act: async (K, o) => { o.s.reset(); o.s.goal(`${tl(K, W.make)} 7`); await stair(K, o.s, 0, [3, 4]); K.lab.emit('build', { obj: o.s.id }); await tagAt(K, o.s.at('slot0'), '3 + 4 = 7', 2.2, 0, 0.01); }, ev: { type: 'build' },
        see: X('The two towers make a staircase of 7 cubes. 3 and 4 are consecutive numbers, so 7 = 3 + 4.') },
      { do: X('Now build 9 and 11 with two towers each, the second tower one cube taller than the first.'), target: 's',
        act: async (K, o) => { o.s.goal(`${tl(K, W.make)} 9, 11`); await stair(K, o.s, 1, [4, 5]); await stair(K, o.s, 2, [5, 6]); K.lab.emit('build', { obj: o.s.id });
          await tagAt(K, o.s.at('slot2'), 'n + (n + 1) = 2n + 1', 2.8, 0, 0.01); }, ev: { type: 'build' },
        see: X('9 = 4 + 5 and 11 = 5 + 6. Two towers of n and n + 1 cubes always make 2n + 1, so every odd number is a sum of two consecutive numbers.'),
        why: X('The two towers have the same n cubes each and one extra cube, and a number that is double a number plus 1 is odd.') },
      { do: X('Can even numbers be made too? Clear the table, then build 10 with four towers and 12 with three towers.'), target: 's',
        act: async (K, o) => { o.s.reset(); o.s.goal(`${tl(K, W.make)} 10, 12`); await stair(K, o.s, 0, [1, 2, 3, 4], true, 2.6); await stair(K, o.s, 2, [3, 4, 5], true, 2.4);
          K.lab.emit('build', { obj: o.s.id }); await tagAt(K, o.s.at('slot0'), '1 + 2 + 3 + 4 = 10', 2.2, 0, 0.01); }, ev: { type: 'build' },
        see: X('10 = 1 + 2 + 3 + 4 and 12 = 3 + 4 + 5. Some even numbers can be made, but they need three or more towers.') },
      { do: X('Make 15 in as many ways as you can: with two towers, with three towers and with five towers.'), target: 's',
        act: async (K, o) => { o.s.reset(); o.s.goal(`${tl(K, W.make)} 15`); await stair(K, o.s, 0, [7, 8], true, 2.4); await stair(K, o.s, 1, [4, 5, 6], true, 2.4); await stair(K, o.s, 2, [1, 2, 3, 4, 5], true, 2.6);
          K.lab.emit('build', { obj: o.s.id }); await tagAt(K, o.s.at('slot1'), '15 = 7 + 8 = 4 + 5 + 6 = 1 + 2 + 3 + 4 + 5', 3.2, 0, 0.01); }, ev: { type: 'build' },
        see: X('15 = 7 + 8 = 4 + 5 + 6 = 1 + 2 + 3 + 4 + 5. The same number can be a sum of consecutive numbers in three different ways.') },
      { do: X('Now try to make 8. Try two towers, three towers and four towers, starting at different heights.'), target: 's',
        act: async (K, o) => { o.s.reset(); o.s.goal(`${tl(K, W.make)} 8`);
          await miss(K, o.s, 0, [3, 4], 8); await miss(K, o.s, 0, [4, 5], 8); await miss(K, o.s, 1, [1, 2, 3], 8); await miss(K, o.s, 1, [2, 3, 4], 8); await miss(K, o.s, 2, [1, 2, 3, 4], 8);
          K.lab.emit('try', { obj: o.s.id }); await tagAt(K, o.s.at('goal'), tl(K, W.noWay), 2.6, 0, 0.03); }, ev: { type: 'try' },
        see: X('Two towers give 7 or 9, three towers give 6 or 9, and four towers give at least 10. No staircase of consecutive towers makes 8.') },
      { do: X('Try 16 in the same way. Then look at the numbers that could not be made: 2, 4, 8 and 16.'), target: 's',
        act: async (K, o) => { o.s.reset(); o.s.goal(`${tl(K, W.make)} 16`);
          await miss(K, o.s, 0, [7, 8], 16); await miss(K, o.s, 0, [8, 9], 16); await miss(K, o.s, 1, [4, 5, 6], 16); await miss(K, o.s, 1, [5, 6, 7], 16); await miss(K, o.s, 2, [2, 3, 4, 5], 16); await miss(K, o.s, 2, [3, 4, 5, 6], 16);
          K.lab.emit('try', { obj: o.s.id }); await tagAt(K, o.s.at('goal'), tl(K, W.noWay16), 2.2, 0, 0.03); await tagAt(K, o.s.at('slot1'), '2, 4, 8, 16 = 2¹, 2², 2³, 2⁴', 3, 0, 0.01); }, ev: { type: 'try' },
        see: X('16 cannot be made either. 2, 4, 8 and 16 are all powers of 2, made only by doubling. Every number that is not a power of 2 can be built as a staircase of consecutive towers.'),
        why: X('A sum of consecutive numbers always has an odd factor bigger than 1 hidden in it, and the powers of 2 have no odd factor except 1.') },
    ],
    eq: { word: 'Sums of consecutive numbers', sym: '15 = 7 + 8 = 4 + 5 + 6 = 1 + 2 + 3 + 4 + 5' },
    result: { obs: X('7, 9 and 11 were made with two towers, 10 with four towers, 12 with three towers and 15 in three ways. No staircase made 8 or 16.'),
      concl: X('Every odd number is a sum of two consecutive numbers, and many even numbers are sums of three or more. The numbers that can never be written as a sum of consecutive numbers are the powers of 2: 2, 4, 8, 16 and so on.'),
      safety: X('Build the towers on a flat table and keep the cubes in a box when you finish, so nobody steps on them.'),
      viva: [{ q: X('Write 21 as a sum of consecutive numbers in two ways.'), a: X('21 = 10 + 11 and 21 = 6 + 7 + 8. Also 21 = 1 + 2 + 3 + 4 + 5 + 6.') },
        { q: X('Can 32 be written as a sum of consecutive numbers?'), a: X('No. 32 is 2 × 2 × 2 × 2 × 2, a power of 2.') },
        { q: X('Why does a sum of three consecutive numbers always divide by 3?'), a: X('(n − 1) + n + (n + 1) = 3n: the extra cube in the tallest tower fills the gap in the shortest, leaving three towers of n.') }] },
  },
  // ------------------------------------------------------------------------------------------------ Class 8, Part 2 Ch 1
  {
    id: 'm8_percent_glasses', subj: 'maths', cls: 8, ch: C8f, topic: 'numbers', title: X('Which glass is fuller? Comparing with percentages'),
    aim: X('To pour juice into a 200 mL glass and a 300 mL glass, write each amount as a fraction of its glass and as a percentage, and find which glass is fuller.'),
    kind: X('Percentages to compare parts of different wholes'),
    setup(K) { const g = K.add(K.MT23.percentGlasses(), 0, -0.56); return { g }; },
    steps: [
      { do: X('Look at the two glasses. Glass A holds 200 mL and glass B holds 300 mL. Both are 10 cm tall and have a per cent scale from 0 to 100.'), target: 'g',
        act: async (K, o) => { o.g.reset(); K.lab.emit('look', { obj: o.g.id }); tagAt(K, o.g.at('top0'), '200 mL = 100%', 2.6, 0, 0.01); await tagAt(K, o.g.at('top1'), '300 mL = 100%', 2.6, 0, 0.01); }, ev: { type: 'look' },
        see: X('A full glass is 100 per cent of that glass, whatever its size.') },
      { do: X('Pour 150 mL of juice into glass A. Write it as a fraction of the glass and read the scale.'), target: 'g',
        act: async (K, o) => { await K.tween(4.2, (k) => o.g.pour(0, 150, k)); o.g.row(0, '150/200 = 3/4 = 75/100', '75%'); K.lab.emit('pour', { obj: o.g.id }); await tagAt(K, o.g.at('glass0'), '75%', 2.4, 0.04, 0); }, ev: { type: 'pour' },
        see: X('150 out of 200 is three quarters, which is 75 out of 100. The juice reaches the 75 mark: glass A is 75 per cent full.') },
      { do: X('Pour 210 mL of juice into glass B and do the same.'), target: 'g',
        act: async (K, o) => { await K.tween(4.2, (k) => o.g.pour(1, 210, k)); o.g.row(1, '210/300 = 7/10 = 70/100', '70%'); K.lab.emit('pour', { obj: o.g.id }); await tagAt(K, o.g.at('glass1'), '70%', 2.4, 0.04, 0); }, ev: { type: 'pour' },
        see: X('210 out of 300 is 7 out of 10, which is 70 out of 100. Glass B is 70 per cent full.') },
      { do: X('Glass B has more juice. Which glass is fuller?'), target: 'g',
        act: async (K, o) => { K.lab.emit('compare', { obj: o.g.id }); tagAt(K, o.g.at('row1'), '210 mL > 150 mL', 2.6, 0, 0.02); await K.sleep(1.4); await tagAt(K, o.g.at('row0'), `75% > 70%  →  ${tl(K, W.fuller)}`, 3, 0, 0.02); }, ev: { type: 'compare' },
        see: X('Glass A is fuller, even though it has less juice: 75 per cent is more than 70 per cent.'),
        why: X('The two glasses are different wholes. A percentage turns each part into a part of 100, so parts of different wholes can be compared fairly.') },
      { do: X('How much more juice must go into glass B to make it 75 per cent full, like glass A? Find 75 per cent of 300 mL and pour.'), target: 'g',
        act: async (K, o) => { await tagAt(K, o.g.at('row1'), '75% × 300 = 3/4 × 300 = 225 mL', 2.8, 0, 0.02); await K.tween(3.4, (k) => o.g.pour(1, 15, k));
          o.g.row(1, '225/300 = 3/4 = 75/100', '75%'); K.lab.emit('pour', { obj: o.g.id }); tagAt(K, o.g.at('glass1'), '225 − 210 = 15 mL', 2.4, 0.04, 0); await tagAt(K, o.g.at('top0'), tl(K, W.same), 2.6, 0.1, 0.02); }, ev: { type: 'pour' },
        see: X('75 per cent of 300 mL is 225 mL, so we pour 15 mL more. Now the juice stands at the same height in both glasses: both are three quarters full.') },
    ],
    eq: { word: 'Percentage', sym: '150/200 = 3/4 = 75/100 = 75%' },
    result: { obs: X('150 mL filled glass A to the 75 mark and 210 mL filled glass B only to the 70 mark. With 225 mL, glass B also reached 75.'),
      concl: X('A percentage is a fraction with 100 as the denominator. 150 out of 200 is 75 per cent and 210 out of 300 is 70 per cent, so glass A is fuller although it holds less juice. Percentages let us compare parts of wholes of different sizes.'),
      safety: X('Pour slowly over a tray and wipe up spilt juice at once. Do not drink from glasses used in the lab.'),
      viva: [{ q: X('Riya scored 36 out of 40 and Amit scored 45 out of 50. Who did better?'), a: X('Riya: 36 out of 40 is 90 per cent. Amit: 45 out of 50 is also 90 per cent. They did equally well.') },
        { q: X('Write 3/5 as a percentage.'), a: X('3/5 = 60/100 = 60%.') },
        { q: X('What is 40% of 250 mL?'), a: X('40/100 × 250 = 100 mL.') }] },
  },
];
