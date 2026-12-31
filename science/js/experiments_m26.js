// Maths, batch 26: Class 7 decimal blocks on a place-value mat: a whole square of squared paper cut into 10 strips
// (tenths) and one strip cut into 10 small squares (hundredths); 1.25 is built as 1 whole, 2 tenths and 5 hundredths,
// 0.07 is added and 10 hundredths are swapped for 1 tenth to give 1.32 (Ganita Prakash 7 Part 1, Ch 3 A Peek Beyond
// the Point); Class 7 counters arranged in pairs: an even number pairs up fully and an odd number leaves one counter
// alone; pushing groups together shows odd + odd = even, even + odd = odd, and why five odd numbers can never add up to
// 30 (Ganita Prakash 7 Part 1, Ch 6 Number Play, the section on parity).
import { DICT } from './exp_i18n.js';
import { DICT_M26 } from './exp_i18n_m26.js';
import './actions_phys.js';
Object.assign(DICT, DICT_M26);
const X = (en) => ({ en, ...(DICT[en] || {}) });
const N = (en, hi, hg) => ({ en, hi, hg: hg || en });
const tl = (K, x) => x[K.app.lang] || x.en;
const V = (K, x, y, z) => new K.THREE.Vector3(x, y, z);
const tagAt = (K, p, txt, sec = 2.4, dx = 0.05, dy = 0.05) => K.showTag(txt, p, V(K, dx, dy, 0), sec);
const C7p = N('Ch 3 · A Peek Beyond the Point', 'अध्याय 3 · दशमलव के आगे एक झलक', 'Ch 3 · Decimal ke aage ek jhalak');
const C7n = N('Ch 6 · Number Play', 'अध्याय 6 · संख्याओं का खेल', 'Ch 6 · Number play');
// words shown on the apparatus and in the 3D labels
const W = {
  ones: X('Ones'), tenths: X('Tenths'), hundredths: X('Hundredths'), whole: X('1 whole'), twelve: X('12 hundredths'),
  even: X('even'), odd: X('odd'), pairs: X('Every counter has a partner'), alone: X('One counter is alone'),
};
const tween = (K, it, sec) => { it.begin(); return K.tween(sec, (k) => it.go(k)); };

export const EXPERIMENTS_M26 = [
  // ------------------------------------------------------------------------------------------------ Class 7, Ch 3
  {
    id: 'm7_decimal_blocks', subj: 'maths', cls: 7, ch: C7p, topic: 'numbers', title: X('Tenths and hundredths with paper blocks: building 1.25 on a place-value mat'),
    aim: X('To see what a tenth and a hundredth are by cutting a whole square into 10 strips and a strip into 10 small squares, and to use these blocks to build and add decimal numbers.'),
    kind: X('Decimals with blocks'),
    setup(K) { const d = K.add(K.MT26.decimalBlocks(), 0, -0.56); d.heads([tl(K, W.ones), tl(K, W.tenths), tl(K, W.hundredths)]); return { d }; },
    steps: [
      { do: X('Cut a square from squared paper, 10 small squares long and 10 small squares wide. This whole square stands for 1. Put it in the Ones column.'), target: 'd',
        act: async (K, o) => { const d = o.d; d.reset(); d.snap(d.A.whole, d.ONE_U, d.CV + 0.06, 0); d.target(d.A.whole, d.ONE_U, d.CV, 1); await tween(K, d, 1.6);
          K.lab.emit('place', { obj: d.id }); await tagAt(K, d.at('one'), tl(K, W.whole), 2.2, 0.02, 0.02); }, ev: { type: 'place' },
        see: X('One whole square, made of 100 small squares, sits in the Ones column.') },
      { do: X('Cut the whole square along its lines into 10 equal strips, and spread them out a little.'), target: 'd',
        act: async (K, o) => { const d = o.d; d.snap(d.A.whole, d.ONE_U, d.CV, 0); d.A.rods.forEach((b, i) => { d.snap(b, d.tileU(i), d.CV, 1); d.target(b, d.tileU(i, 0.004), d.CV, 1); });
          await tween(K, d, 1.6); K.lab.emit('cut', { obj: d.id }); await tagAt(K, d.at('rod9'), '1/10 = 0.1', 2.6, 0.02, 0.02); }, ev: { type: 'cut' },
        see: X('10 equal strips make the whole, so each strip is one-tenth of it: 1/10, written as 0.1 and read as "zero point one".') },
      { do: X('Move one strip to the Hundredths column and cut it into 10 small squares.'), target: 'd',
        act: async (K, o) => { const d = o.d, r = d.A.rods[9]; d.target(r, d.HUN_U, d.CV, 1); await tween(K, d, 1.4);
          d.snap(r, d.HUN_U, d.CV, 0); d.A.huns.forEach((b, j) => { d.snap(b, d.HUN_U, d.tileV(j), 1); d.target(b, d.HUN_U, d.tileV(j, 0.004), 1); });
          await tween(K, d, 1.4); K.lab.emit('cut', { obj: d.id }); await tagAt(K, d.at('hun'), '1/100 = 0.01', 2.6, 0.02, 0.02); }, ev: { type: 'cut' },
        see: X('Each small square is one-tenth of a strip, and 100 of them make the whole square. So each small square is one-hundredth: 1/100, written as 0.01.'),
        why: X('Cutting a tenth into 10 equal parts gives hundredths, just as cutting a whole into 10 equal parts gives tenths. Each place is one-tenth of the place on its left.') },
      { do: X('Now show 1.25. Put 1 whole square in the Ones column, 2 strips in the Tenths column and 5 small squares in the Hundredths column.'), target: 'd',
        act: async (K, o) => { const d = o.d; [d.A.whole, ...d.A.rods, ...d.A.huns].forEach((b) => d.target(b, b.p[0], b.p[1], 0)); await tween(K, d, 0.9);
          d.snap(d.B.whole, d.ONE_U, d.CV + 0.06, 0); d.target(d.B.whole, d.ONE_U, d.CV, 1);
          d.B.rods.slice(0, 2).forEach((b, i) => { d.snap(b, d.tenU(i), d.CV + 0.06, 0); d.target(b, d.tenU(i), d.CV, 1); });
          d.B.huns.slice(0, 5).forEach((b, i) => { const [u, v] = d.hunPlace(i); d.snap(b, u, v + 0.06, 0); d.target(b, u, v, 1); });
          await tween(K, d, 1.8); d.digits([1, 2, 5]); d.row(0, '1 + 2/10 + 5/100 = 1 + 0.2 + 0.05 = 1.25');
          K.lab.emit('build', { obj: d.id }); await tagAt(K, d.at('ten'), '1.25', 2.4, 0.02, 0.02); }, ev: { type: 'build' },
        see: X('The blocks show 1 whole, 2 tenths and 5 hundredths. Writing the digit of each column, with a point after the ones, gives 1.25.') },
      { do: X('Add 0.07: put 7 more small squares in the Hundredths column. Count the small squares, then swap 10 of them for 1 strip.'), target: 'd',
        act: async (K, o) => { const d = o.d, h = d.B.huns;
          h.slice(5).forEach((b, i) => { const [u, v] = d.hunPlace(i + 5); d.snap(b, 0.23, -0.09, 0); d.target(b, u, v, 1); }); await tween(K, d, 1.8);
          d.row(0, '1.25 + 0.07'); await tagAt(K, d.at('hun'), tl(K, W.twelve), 1.8, 0.02, 0.02);
          h.slice(0, 10).forEach((b, i) => d.target(b, ...d.hunPlace(i, 0), 1)); await tween(K, d, 0.8);
          const r = d.B.rods[2]; h.slice(0, 10).forEach((b) => d.snap(b, b.p[0], b.p[1], 0)); d.snap(r, d.hunPlace(0)[0], d.CV, 1);
          d.target(r, d.tenU(2), d.CV, 1); d.target(h[10], ...d.hunPlace(0), 1); d.target(h[11], ...d.hunPlace(1), 1); await tween(K, d, 1.8);
          d.digits([1, 3, 2]); d.row(0, '1.25 + 0.07 = 1.32'); d.row(1, '10 × 0.01 = 0.1');
          K.lab.emit('regroup', { obj: d.id }); await tagAt(K, d.at('ten'), '1.32', 2.4, 0.02, 0.02); }, ev: { type: 'regroup' },
        see: X('There are 12 small squares. Ten of them make exactly one strip, so 10 hundredths are swapped for 1 tenth. Now there are 1 whole, 3 tenths and 2 hundredths: 1.25 + 0.07 = 1.32.'),
        why: X('Each place is 10 times the place on its right, just like ones, tens and hundreds. So carrying works in the same way when we add decimals.') },
    ],
    eq: { word: 'Decimal place value', sym: '1.25 = 1 + 2/10 + 5/100' },
    result: { obs: X('The whole square was cut into 10 strips, and one strip into 10 small squares. 1 whole, 2 strips and 5 small squares showed 1.25. Adding 7 small squares gave 12 of them; 10 of them were swapped for 1 strip, leaving 1.32.'),
      concl: X('A tenth is one of 10 equal parts of a whole, and a hundredth is one of 10 equal parts of a tenth. In a decimal number, the digits after the point count tenths and hundredths, and 10 of any place make 1 of the place on its left.'),
      safety: X('Cut the paper with blunt-ended scissors, cutting away from your hand.'),
      viva: [{ q: X('How many hundredths make 0.3?'), a: X('30 hundredths, because each tenth is 10 hundredths.') },
        { q: X('Which is bigger, 0.5 or 0.45?'), a: X('0.5. It is 50 hundredths, while 0.45 is only 45 hundredths.') },
        { q: X('Write 3 tenths and 7 hundredths as a decimal.'), a: X('0.37') }] },
  },
  // ------------------------------------------------------------------------------------------------ Class 7, Ch 6
  {
    id: 'm7_parity_counters', subj: 'maths', cls: 7, ch: C7n, topic: 'numbers', title: X('Odd and even with counters in pairs: the parity of a sum'),
    aim: X('To find out, by arranging counters in pairs and pushing groups of them together, whether a sum of numbers is odd or even without adding them.'),
    kind: X('Parity with counters'),
    setup(K) { const c = K.add(K.MT26.parityCounters(), 0, -0.56); return { c }; },
    steps: [
      { do: X('Take 8 counters and arrange them in pairs, two in each column.'), target: 'c',
        act: async (K, o) => { const c = o.c; c.reset(); c.plan([8]); await tween(K, c, 1.6); c.label([`8: ${tl(K, W.even)}`]);
          K.lab.emit('arrange', { obj: c.id }); await tagAt(K, c.at('g0'), tl(K, W.pairs), 2.4, 0.02, 0.02); }, ev: { type: 'arrange' },
        see: X('Every counter has a partner. A number of counters that can be arranged fully in pairs is even.') },
      { do: X('Next to them, arrange 7 counters in pairs.'), target: 'c',
        act: async (K, o) => { const c = o.c; c.plan([8, 7]); await tween(K, c, 1.6); c.label([`8: ${tl(K, W.even)}`, `7: ${tl(K, W.odd)}`]);
          K.lab.emit('arrange', { obj: c.id }); await tagAt(K, c.at('g1'), tl(K, W.alone), 2.4, 0.02, 0.02); }, ev: { type: 'arrange' },
        see: X('One counter is left without a partner; it has a red ring round it. A number that leaves one counter alone is odd. Whether a number is odd or even is called its parity.') },
      { do: X('Now take 7 counters and 5 counters. Both numbers are odd. Push the two groups together.'), target: 'c',
        act: async (K, o) => { const c = o.c; c.plan([7, 5]); await tween(K, c, 1.4); c.label([`7: ${tl(K, W.odd)}`, `5: ${tl(K, W.odd)}`]); await K.sleep(1.2);
          c.label(null); c.merge(); await tween(K, c, 1.8); await K.sleep(0.8); c.settle(); c.label([`7 + 5 = 12: ${tl(K, W.even)}`]);
          K.lab.emit('merge', { obj: c.id }); await tagAt(K, c.at('g0'), tl(K, W.pairs), 2.2, 0.02, 0.02); }, ev: { type: 'merge' },
        see: X('The two counters that were alone become partners of each other, and nothing is left over. So odd + odd is always even.') },
      { do: X('Push 6 counters and 7 counters together: an even number and an odd number.'), target: 'c',
        act: async (K, o) => { const c = o.c; c.plan([6, 7]); await tween(K, c, 1.4); c.label([`6: ${tl(K, W.even)}`, `7: ${tl(K, W.odd)}`]); await K.sleep(1.2);
          c.label(null); c.merge(); await tween(K, c, 1.8); c.settle(); c.label([`6 + 7 = 13: ${tl(K, W.odd)}`]);
          K.lab.emit('merge', { obj: c.id }); await tagAt(K, c.at('g0'), tl(K, W.alone), 2.2, 0.02, 0.02); }, ev: { type: 'merge' },
        see: X('The pairs stay pairs, and the counter that was alone in the 7 still has no partner. So even + odd is always odd.') },
      { do: X('Can five odd numbers add up to 30? Try 1, 3, 5, 7 and 9: lay out each one in pairs, then push them all together.'), target: 'c',
        act: async (K, o) => { const c = o.c; c.plan([1, 3, 5, 7, 9]); await tween(K, c, 1.8); c.label(['1', '3', '5', '7', '9']); await K.sleep(1.4);
          c.label(null); c.merge(); await tween(K, c, 2); await K.sleep(1); c.settle(); c.label([`1 + 3 + 5 + 7 + 9 = 25: ${tl(K, W.odd)}`]);
          const od = tl(K, W.odd); c.row(0, `${[od, od, od, od, od].join(' + ')} = ${od}`); c.row(1, `30: ${tl(K, W.even)}`);
          K.lab.emit('merge', { obj: c.id }); await tagAt(K, c.at('g0'), tl(K, W.alone), 2.4, 0.02, 0.02); }, ev: { type: 'merge' },
        see: X('Each odd number brings one counter that is alone. Five such counters make two pairs and leave one alone, so the sum of any five odd numbers is odd. It can never be 30, which is even.'),
        why: X('Only the counters that are alone matter. An even number of odd numbers adds up to an even number, and an odd number of odd numbers adds up to an odd number.') },
    ],
    eq: { word: 'Parity of a sum', sym: 'odd + odd = even, even + odd = odd' },
    result: { obs: X('8 counters paired up fully and 7 left one alone. 7 and 5 together paired up fully to make 12; 6 and 7 together left one alone to make 13. 1, 3, 5, 7 and 9 together made 25, with one counter alone.'),
      concl: X('An even number can be arranged fully in pairs, and an odd number leaves one alone. Even + even and odd + odd are even, and even + odd is odd. The sum of an odd count of odd numbers is always odd.'),
      safety: X('Keep the small counters away from young children, who might put them in their mouths.'),
      viva: [{ q: X('Is 23 + 37 + 51 odd or even? Answer without adding.'), a: X('Odd: three odd numbers leave one counter alone.') },
        { q: X('Is the sum of 10 odd numbers odd or even?'), a: X('Even: the 10 counters that are alone make 5 pairs.') },
        { q: X('What is the parity of an odd number multiplied by 2?'), a: X('Even: two equal groups always pair up, counter with counter.') }] },
  },
];
