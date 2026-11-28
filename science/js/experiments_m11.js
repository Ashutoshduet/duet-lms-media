// Maths, batch 11: Class 9 paper cups stacked beside a ruler, where every new cup adds the same 1.5 cm, so the height
// of n cups is the linear polynomial 1.5n + 8.5 (Introduction to Linear Polynomials); Class 9 a square of side 2 units
// whose four corners are folded to the centre, giving a square of area 2 whose side √2 is not a fraction
// (The World of Numbers).
import { DICT } from './exp_i18n.js';
import { DICT_M11 } from './exp_i18n_m11.js';
import './actions_phys.js';
Object.assign(DICT, DICT_M11);
const X = (en) => ({ en, ...(DICT[en] || {}) });
const N = (en, hi, hg) => ({ en, hi, hg: hg || en });
const V = (K, x, y, z) => new K.THREE.Vector3(x, y, z);
const tl = (K, x) => x[K.app.lang] || x.en;
const tagAt = (K, p, txt, sec = 2.4, dx = 0.05, dy = 0.05) => K.showTag(txt, p, V(K, dx, dy, 0), sec);
const C9p = N('Ch 2 · Introduction to Linear Polynomials', 'अध्याय 2 · रैखिक बहुपदों का परिचय', 'Ch 2 · Linear polynomials ka parichay');
const C9n = N('Ch 3 · The World of Numbers', 'अध्याय 3 · संख्याओं की दुनिया', 'Ch 3 · Numbers ki duniya');
// words shown in the 3D labels
const W = {
  one: X('1 cup: 10 cm'), step: X('+1.5 cm for each cup'), predict: X('Predicted: 23.5 cm'),
  area4: X('Area = 4 square units'), area2: X('Area = 2 square units'), unit: X('1 unit = 10 cm'), half: X('Half of a unit square'), side: X('≈ 14.1 cm = 1.41 units'),
};
const cm = (K, o) => `${o.cs.hcm().toFixed(1)} cm`;

export const EXPERIMENTS_M11 = [
  // ------------------------------------------------------------------------------------------------ Class 9, Ch 2
  {
    id: 'm9_cup_stack', subj: 'maths', cls: 9, ch: C9p, topic: 'algebra', title: X('Stacking cups: height as a linear polynomial'),
    aim: X('To stack identical paper cups one into another, measure the height each time, and write the height of n cups as a linear polynomial in n.'),
    kind: X('Linear polynomial'),
    setup(K) { const cs = K.add(K.MT11.cupStack(), 0, -0.56); cs.camView = { p: V(K, 0.02, 0.36, 0.64), t: V(K, 0.02, 0.13, 0.0) }; return { cs }; },
    steps: [
      { do: X('Stand one paper cup next to the ruler and measure its height.'), target: 'cs',
        act: async (K, o) => { o.cs.reset(); await K.tween(1.6, (k) => o.cs.addCup(k)); o.cs.record(); K.lab.emit('measure', { obj: o.cs.id }); await tagAt(K, o.cs.at('top'), tl(K, W.one), 3, -0.02, 0.02); }, ev: { type: 'measure' },
        see: X('One cup is 10 cm tall. We write it in the table: n = 1, h = 10 cm.') },
      { do: X('Put a second cup into the first one and measure the height of the stack again.'), target: 'cs',
        act: async (K, o) => { await K.tween(1.6, (k) => o.cs.addCup(k)); o.cs.record(); K.lab.emit('measure', { obj: o.cs.id }); await tagAt(K, o.cs.at('top'), cm(K, o), 3, -0.02, 0.02); }, ev: { type: 'measure' },
        see: X('The stack of 2 cups is 11.5 cm tall, not 20 cm. Only the rim of the second cup sticks out above the first one.'),
        why: X('The second cup sits inside the first one, so it adds only 1.5 cm to the height.') },
      { do: X('Add a third, a fourth and a fifth cup, one at a time, and measure the height after each cup.'), target: 'cs',
        act: async (K, o) => { for (let i = 0; i < 3; i++) { await K.tween(1.4, (k) => o.cs.addCup(k)); o.cs.record(); await tagAt(K, o.cs.at('top'), cm(K, o), 1.4, -0.02, 0.02); } K.lab.emit('measure', { obj: o.cs.id }); }, ev: { type: 'measure' },
        see: X('The heights are 13 cm, 14.5 cm and 16 cm. Every new cup makes the stack 1.5 cm taller.') },
      { do: X('Look at the table of heights and find how the height changes from one row to the next.'), target: 'cs',
        act: async (K, o) => { await tagAt(K, o.cs.at('card'), tl(K, W.step), 3.6, -0.03, 0.0); K.lab.emit('look', { obj: o.cs.id }); }, ev: { type: 'look' },
        see: X('The height goes up by the same amount, 1.5 cm, for every cup. It grows in equal steps.') },
      { do: X('Write the height h of a stack of n cups using n.'), target: 'cs',
        act: async (K, o) => { await tagAt(K, o.cs.at('top'), 'h = 10 + 1.5(n − 1)', 2.4, -0.06, 0.03); await tagAt(K, o.cs.at('top'), 'h = 1.5n + 8.5', 3.4, -0.06, 0.03); K.lab.emit('write', { obj: o.cs.id }); }, ev: { type: 'write' },
        see: X('The first cup gives 10 cm, and each of the other n − 1 cups adds 1.5 cm. So h = 10 + 1.5(n − 1) = 1.5n + 8.5.'),
        why: X('The height is 1.5 times n, plus a fixed 8.5 cm. The highest power of n is 1, so this is a linear polynomial in n.') },
      { do: X('Use the polynomial to predict the height of 10 cups, then stack 10 cups and check.'), target: 'cs',
        act: async (K, o) => { await tagAt(K, o.cs.at('card'), tl(K, W.predict), 2.6, -0.03, 0.0); for (let i = 0; i < 5; i++) await K.tween(0.9, (k) => o.cs.addCup(k)); o.cs.record(); K.lab.emit('check', { obj: o.cs.id }); await tagAt(K, o.cs.at('top'), cm(K, o), 3.4, -0.02, 0.02); }, ev: { type: 'check' },
        see: X('The polynomial gives 1.5 × 10 + 8.5 = 23.5 cm, and the stack of 10 cups measures 23.5 cm on the ruler.') },
    ],
    eq: { word: 'Height of a stack of n cups', sym: 'h(n) = 1.5n + 8.5' },
    result: { obs: X('The heights of 1, 2, 3, 4 and 5 cups were 10 cm, 11.5 cm, 13 cm, 14.5 cm and 16 cm. Each new cup added 1.5 cm. The stack of 10 cups was 23.5 cm tall.'),
      concl: X('When a quantity goes up by the same amount at every step, it can be written as a linear polynomial. The height of n cups is h = 1.5n + 8.5, and it predicts the height of any number of cups.'),
      safety: X('Stack the cups on a flat table and keep a tall stack away from the edge.'),
      viva: [{ q: X('What do the numbers 1.5 and 8.5 in h = 1.5n + 8.5 mean?'), a: X('1.5 cm is the height each new cup adds; 8.5 cm is the height of one cup, 10 cm, minus one step of 1.5 cm.') },
        { q: X('How tall is a stack of 20 cups?'), a: X('1.5 × 20 + 8.5 = 38.5 cm.') },
        { q: X('Why is h = 1.5n + 8.5 called linear?'), a: X('Because the highest power of n in it is 1.') }] },
  },
  // ------------------------------------------------------------------------------------------------ Class 9, Ch 3
  {
    id: 'm9_fold_root2', subj: 'maths', cls: 9, ch: C9n, topic: 'numbers', title: X('Folding a square: a side of length √2'),
    aim: X('To fold the four corners of a square of side 2 units to its centre, get a square of area 2 square units, and see that its side √2 is not a fraction.'),
    kind: X('Irrational numbers'),
    setup(K) { const sq = K.add(K.MT11.cornerFold(), 0, -0.56); sq.camView = { p: V(K, 0.0, 0.47, 0.33), t: V(K, 0.0, 0, 0.0) }; return { sq }; },
    steps: [
      { do: X('Take a square sheet of paper of side 20 cm. Take 10 cm as 1 unit, so its side is 2 units. The dotted lines cut it into 4 unit squares.'), target: 'sq',
        act: async (K, o) => { o.sq.reset(); tagAt(K, o.sq.at('top'), tl(K, W.unit), 3, 0, 0.0); await tagAt(K, o.sq.at('unit'), tl(K, W.area4), 3, 0, 0.0); K.lab.emit('look', { obj: o.sq.id }); }, ev: { type: 'look' },
        see: X('The area of the sheet is 2 × 2 = 4 square units.') },
      { do: X('Fold one corner of the sheet so that it touches the centre, and press the crease.'), target: 'sq',
        act: async (K, o) => { await K.tween(2.2, (k) => o.sq.fold(0, k)); K.lab.emit('fold', { obj: o.sq.id }); await tagAt(K, o.sq.at('flap0'), tl(K, W.half), 3, 0.03, 0.0); }, ev: { type: 'fold' },
        see: X('The folded corner is a triangle. It covers exactly half of one unit square.'),
        why: X('The crease joins the midpoints of two sides, so it is a diagonal of the unit square in that corner.') },
      { do: X('Fold the other three corners to the centre in the same way.'), target: 'sq',
        act: async (K, o) => { for (let i = 1; i < 4; i++) await K.tween(1.6, (k) => o.sq.fold(i, k)); K.lab.emit('fold', { obj: o.sq.id }); await tagAt(K, o.sq.at('right'), tl(K, W.area2), 3.4, 0, 0.0); }, ev: { type: 'fold' },
        see: X('The folded paper is a new, smaller square. Its area is half of the sheet: 4 − 4 × ½ = 2 square units.') },
      { do: X('Measure the side of the new square with a ruler.'), target: 'sq',
        act: async (K, o) => { await K.tween(2, (k) => o.sq.measure(k)); K.lab.emit('measure', { obj: o.sq.id }); await tagAt(K, o.sq.at('side'), tl(K, W.side), 3.4, 0.0, 0.0); }, ev: { type: 'measure' },
        see: X('The side is a little more than 14.1 cm, that is about 1.41 units. Its square must be 2, so the side is √2 units.'),
        why: X('A square of area 2 has a side s with s × s = 2, and we write s = √2.') },
      { do: X('Try to find a decimal that gives exactly 2 when it is squared.'), target: 'sq',
        act: async (K, o) => { const p = o.sq.at('right'); await tagAt(K, p, '1.4² = 1.96', 1.8, 0, 0.03); await tagAt(K, p, '1.5² = 2.25', 1.8, 0, 0.03); await tagAt(K, p, '1.41² = 1.9881', 1.8, 0, 0.03); await tagAt(K, p, '1.42² = 2.0164', 2.2, 0, 0.03); K.lab.emit('try', { obj: o.sq.id }); }, ev: { type: 'try' },
        see: X('1.41 squared is a little less than 2, and 1.42 squared is a little more than 2. So √2 lies between 1.41 and 1.42, but neither of them is exact.') },
      { do: X('Write down what kind of number √2 is.'), target: 'sq',
        act: async (K, o) => { await tagAt(K, o.sq.at('right'), '√2 = 1.41421356…', 4, 0, 0.0); K.lab.emit('write', { obj: o.sq.id }); }, ev: { type: 'write' },
        see: X('However many decimal places we try, the square is never exactly 2. The decimal of √2 goes on forever without repeating, so √2 cannot be written as a fraction p/q. It is an irrational number.') },
    ],
    eq: { word: 'Side of a square of area 2', sym: 's² = 2,  s = √2 ≈ 1.414' },
    result: { obs: X('Folding the four corners of a square of area 4 square units to its centre gave a square of area 2 square units. Its side measured about 14.1 cm, that is about 1.41 units.'),
      concl: X('The side of a square of area 2 is √2. It lies between 1.41 and 1.42, its decimal never ends or repeats, and it is not a fraction, so √2 is an irrational number. It still has an exact length, which we can make by folding.'),
      safety: X('Fold the paper on a clean, flat table and press the creases with your fingernail, not a blade.'),
      viva: [{ q: X('What is the area of the square you get by folding the corners to the centre?'), a: X('Half of the sheet: 2 square units.') },
        { q: X('Between which two decimals with two places does √2 lie?'), a: X('Between 1.41 and 1.42.') },
        { q: X('Is √2 a rational number?'), a: X('No. It cannot be written as p/q, so it is irrational.') }] },
  },
];
