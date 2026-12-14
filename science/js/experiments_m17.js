// Maths, batch 17: Class 6 six children of different heights stand in a line and each says how many of their
// neighbours are taller; rearranging them shows which number lists are possible (Ganita Prakash, Number Play: numbers
// can tell us things); Class 9 a paper rectangle 60 cm × 16 cm from which the biggest square is cut off again and
// again: the last square, 4 cm, is the HCF, found with Euclid's algorithm (Ganita Manjari, The World of Algorithms).
import { DICT } from './exp_i18n.js';
import { DICT_M17 } from './exp_i18n_m17.js';
import './actions_phys.js';
Object.assign(DICT, DICT_M17);
const X = (en) => ({ en, ...(DICT[en] || {}) });
const N = (en, hi, hg) => ({ en, hi, hg: hg || en });
const V = (K, x, y, z) => new K.THREE.Vector3(x, y, z);
const tl = (K, x) => x[K.app.lang] || x.en;
const tagAt = (K, p, txt, sec = 2.4, dx = 0.05, dy = 0.05) => K.showTag(txt, p, V(K, dx, dy, 0), sec);
const C6 = N('Ch 3 · Number Play', 'अध्याय 3 · संख्याओं का खेल', 'Ch 3 · Number play');
const C9 = N('Ch 11 · The World of Algorithms', 'अध्याय 11 · एल्गोरिदम की दुनिया', 'Ch 11 · Algorithms ki duniya');
// words shown in the 3D labels
const W = {
  end: X('An end: only one neighbour'), tallest: X('The tallest: always 0'), shortest: X('The shortest: never 0'),
  noTwo: X('At an end: never 2'), left: X('Left to cut'), none: X('Nothing left over'),
};
// walk the children into a new order, then show their cards
const walkTo = async (K, o, order, sec = 3.2) => { o.k.setOrder(order); await K.tween(sec, (k) => o.k.walk(k)); o.k.say(true); };

export const EXPERIMENTS_M17 = [
  // ------------------------------------------------------------------------------------------------ Class 6, Ch 3
  {
    id: 'm6_taller_neighbours', subj: 'maths', cls: 6, ch: C6, topic: 'numbers', title: X('How many neighbours are taller? Numbers that tell us things'),
    aim: X('To stand six children of different heights in a line, let each say how many of their neighbours are taller, and find out by rearranging them which lists of numbers are possible and which are not.'),
    kind: X('Numbers can tell us things'),
    setup(K) { const k = K.add(K.MT17.tallerLine(), 0, -0.56); return { k }; },
    steps: [
      { do: X('Six children of different heights stand in a line. Each child looks at the children just next to them and holds up the number of neighbours who are taller.'), target: 'k',
        act: async (K, o) => { o.k.reset(); await walkTo(K, o, [3, 5, 1, 6, 2, 4], 3.6); K.lab.emit('look', { obj: o.k.id }); await tagAt(K, o.k.at('left'), tl(K, W.end), 3, 0.0, -0.03); }, ev: { type: 'look' },
        see: X('The cards say 1, 0, 2, 0, 2, 0. A child at either end has only one neighbour, so can say only 0 or 1. A child in the middle has two neighbours and can say 0, 1 or 2.') },
      { do: X('Now ask the children to stand from the shortest to the tallest.'), target: 'k',
        act: async (K, o) => { await walkTo(K, o, [1, 2, 3, 4, 5, 6]); K.lab.emit('arrange', { obj: o.k.id }); o.k.mark(6, true); await tagAt(K, o.k.at('foot6'), tl(K, W.tallest), 3.2, -0.03, -0.03); }, ev: { type: 'arrange' },
        see: X('Each child except the tallest says 1, because the next child in the line is taller. The tallest child, at the end, says 0.') },
      { do: X('Can all six children say 1? Move the tallest child into the middle of the line and look at her card.'), target: 'k',
        act: async (K, o) => { await walkTo(K, o, [1, 2, 6, 3, 4, 5]); K.lab.emit('arrange', { obj: o.k.id }); await tagAt(K, o.k.at('foot6'), tl(K, W.tallest), 3.2, 0, -0.03); }, ev: { type: 'arrange' },
        see: X('The cards now say 1, 1, 0, 2, 1, 0. Wherever the tallest child stands, nobody next to her is taller, so she always says 0. So 1, 1, 1, 1, 1, 1 is not possible.'),
        why: X('The tallest child has no taller neighbour anywhere in the line.') },
      { do: X('Can all six children say 0? Look at the shortest child.'), target: 'k',
        act: async (K, o) => { o.k.mark(6, false); o.k.mark(1, true); K.lab.emit('look', { obj: o.k.id }); await tagAt(K, o.k.at('foot1'), tl(K, W.shortest), 3.2, 0.03, -0.03); }, ev: { type: 'look' },
        see: X('Every other child is taller than the shortest child, so her neighbour is always taller. She says 1 or 2, never 0. So 0, 0, 0, 0, 0, 0 is not possible either.') },
      { do: X('Make the children stand tall, short, tall, short, tall, short, so that the most children say 2.'), target: 'k',
        act: async (K, o) => { o.k.mark(1, false); await walkTo(K, o, [4, 1, 5, 2, 6, 3], 3.8); K.lab.emit('arrange', { obj: o.k.id }); await tagAt(K, o.k.at('sfoot5'), tl(K, W.noTwo), 3.2, -0.03, -0.03); }, ev: { type: 'arrange' },
        see: X('The cards say 0, 2, 0, 2, 0, 1. Each short child in the middle has a taller child on both sides and says 2. The short child at the end has only one neighbour, so the list cannot end in 2.'),
        why: X('The number a child says depends only on who is just next to them, so we can work out from the numbers how the line must look, without seeing it.') },
    ],
    eq: { word: 'Numbers can tell us things', sym: '1, 0, 2, 0, 2, 0   →   1, 1, 1, 1, 1, 0   →   0, 2, 0, 2, 0, 1' },
    result: { obs: X('Shortest to tallest, the cards said 1, 1, 1, 1, 1, 0. The tallest child always said 0 and the shortest child never said 0. Children at the ends said only 0 or 1.'),
      concl: X('In any line of children of different heights, at least one child says 0 and at least one child says 1 or 2, and the children at the ends never say 2. So some lists of numbers are possible and some can never happen.'),
      safety: X('When children change places in a real line, walk slowly and do not push.'),
      viva: [{ q: X('Can the child at an end of the line say 2?'), a: X('No. A child at an end has only one neighbour, so at most one neighbour can be taller.') },
        { q: X('Five children of different heights say 1, 1, 1, 1, 0. How are they standing?'), a: X('From the shortest to the tallest, with the tallest at the end that says 0.') },
        { q: X('Why can everyone not say 1?'), a: X('The tallest child has no taller neighbour, so she always says 0.') }] },
  },
  // ------------------------------------------------------------------------------------------------ Class 9, Ch 11
  {
    id: 'm9_euclid_squares', subj: 'maths', cls: 9, ch: C9, topic: 'numbers', title: X('Cutting the biggest squares: Euclid\'s algorithm for the HCF'),
    aim: X('To cut a paper rectangle 60 cm by 16 cm into the biggest possible squares, again and again until nothing is left, and see that the side of the last square is the HCF of 60 and 16.'),
    kind: X('Euclid\'s algorithm'),
    setup(K) { const r = K.add(K.MT17.euclidStrip(), 0, -0.56); return { r }; },
    steps: [
      { do: X('Look at the paper rectangle. It is 60 cm long and 16 cm wide. The rule is: cut off the biggest square you can, and repeat with the piece that is left, until nothing is left.'), target: 'r',
        act: async (K, o) => { o.r.reset(); o.r.frame(0); tagAt(K, o.r.at('len'), '60 cm', 3, 0, 0.0); await tagAt(K, o.r.at('wid'), '16 cm', 3, -0.02, 0.03); K.lab.emit('look', { obj: o.r.id }); }, ev: { type: 'look' },
        see: X('The biggest square we can cut has a side equal to the shorter side, 16 cm.') },
      { do: X('Mark and cut off squares of side 16 cm from the long side, as many as you can.'), target: 'r',
        act: async (K, o) => { o.r.lines(0, true); await K.sleep(1.0); await K.tween(3.0, (k) => o.r.cut(0, k)); o.r.frame(1); K.lab.emit('cut', { obj: o.r.id });
          tagAt(K, o.r.at('g0'), '60 − 16 − 16 − 16 = 12', 3, 0, 0.0); await tagAt(K, o.r.at('left1'), tl(K, W.left), 3, -0.03, 0.05); }, ev: { type: 'cut' },
        see: X('Three squares of 16 cm come off, and a rectangle 16 cm by 12 cm is left.'),
        why: X('This is repeated subtraction: 60 minus 16, three times, leaves 12. In one line, 60 = 16 × 3 + 12.') },
      { do: X('Now the piece left is 16 cm by 12 cm. Cut off the biggest square from it.'), target: 'r',
        act: async (K, o) => { o.r.lines(1, true); await K.sleep(1.0); await K.tween(1.8, (k) => o.r.cut(1, k)); o.r.frame(2); K.lab.emit('cut', { obj: o.r.id });
          tagAt(K, o.r.at('g1'), '16 − 12 = 4', 3, -0.03, -0.04); await tagAt(K, o.r.at('left2'), tl(K, W.left), 3, -0.03, 0.04); }, ev: { type: 'cut' },
        see: X('One square of 12 cm comes off, and a strip 12 cm by 4 cm is left. 16 = 12 × 1 + 4.') },
      { do: X('Cut the 12 cm by 4 cm strip into squares of side 4 cm.'), target: 'r',
        act: async (K, o) => { o.r.lines(2, true); await K.sleep(1.0); await K.tween(2.4, (k) => o.r.cut(2, k)); o.r.frame(-1); K.lab.emit('cut', { obj: o.r.id });
          tagAt(K, o.r.at('g2'), '12 = 4 × 3 + 0', 3, -0.03, 0.04); await tagAt(K, o.r.at('g1'), tl(K, W.none), 3, -0.03, -0.04); }, ev: { type: 'cut' },
        see: X('Exactly three squares of 4 cm come off, and nothing is left over. The algorithm stops here. The last square has a side of 4 cm.') },
      { do: X('Check: draw a grid of 4 cm squares over the whole rectangle.'), target: 'r',
        act: async (K, o) => { o.r.grid(true); K.lab.emit('check', { obj: o.r.id }); tagAt(K, o.r.at('len'), '60 ÷ 4 = 15', 3, 0, 0.0); await tagAt(K, o.r.at('wid'), '16 ÷ 4 = 4', 3, -0.02, 0.03); await tagAt(K, o.r.at('all'), 'HCF(60, 16) = 4', 3, 0, 0.03); }, ev: { type: 'check' },
        see: X('The 4 cm squares fill every piece exactly, so they fill the whole rectangle: 15 along the length and 4 along the width. So 4 divides both 60 and 16, and it is their HCF.'),
        why: X('A square that fills the whole rectangle also fills each piece that is left after cutting, and the other way round. So the HCF stays the same at every step: HCF(60, 16) = HCF(16, 12) = HCF(12, 4) = 4.') },
      { do: X('Count the squares of each size: 3 of 16 cm, 1 of 12 cm, 3 of 4 cm. Write each cut as a division.'), target: 'r',
        act: async (K, o) => { o.r.grid(false); K.lab.emit('calc', { obj: o.r.id }); const p = o.r.at('all');
          await tagAt(K, p, '60 = 16 × 3 + 12', 1.8, 0, 0.03); await tagAt(K, p, '16 = 12 × 1 + 4', 1.8, 0, 0.03); await tagAt(K, p, '12 = 4 × 3 + 0', 2.4, 0, 0.03); }, ev: { type: 'calc' },
        see: X('The number of squares of each size is the quotient, and the piece left over is the remainder. Dividing in place of subtracting again and again makes the algorithm faster.'),
        why: X('This faster way, where the larger number is replaced by its remainder, is the division algorithm that Āryabhaṭa used. Both ways always stop, because the pieces keep getting smaller.') },
    ],
    eq: { word: 'Euclid\'s algorithm', sym: '60 = 16 × 3 + 12;   16 = 12 × 1 + 4;   12 = 4 × 3 + 0;   HCF(60, 16) = 4' },
    result: { obs: X('From the 60 cm by 16 cm rectangle we cut three squares of 16 cm, one square of 12 cm and three squares of 4 cm, with nothing left over. A grid of 4 cm squares filled the whole rectangle.'),
      concl: X('Cutting off the biggest square again and again is Euclid\'s algorithm. It always stops, and the side of the last square is the HCF of the two sides: here HCF(60, 16) = 4.'),
      safety: X('Use scissors with round tips and cut away from your fingers.'),
      viva: [{ q: X('Why does the HCF not change when we cut off a square?'), a: X('Any number that divides both sides also divides their difference, and the other way round, so the two pairs have the same common factors.') },
        { q: X('Use the same method for a rectangle 21 cm by 6 cm.'), a: X('Three squares of 6 cm leave 6 by 3; two squares of 3 cm leave nothing. So the HCF of 21 and 6 is 3.') },
        { q: X('What do we get if the two sides have no common factor except 1?'), a: X('The cutting goes on until the last squares are of side 1 cm, so the HCF is 1.') }] },
  },
];
