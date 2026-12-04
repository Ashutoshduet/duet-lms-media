// Maths, batch 14: Class 8 a light stick marked 0 to 12 with a coin on each data value, balanced on a wedge: it
// balances only with the wedge under the mean, and moving one coin far out moves the balance point but not the
// median (Ganita Prakash Part 2, Tales by Dots and Lines); Class 10 algebra tiles for x² + 5x + 6 made into a
// rectangle with sides x + 3 and x + 2, giving the roots −3 and −2 (Quadratic Equations, solution by factorisation).
import { DICT } from './exp_i18n.js';
import { DICT_M14 } from './exp_i18n_m14.js';
import './actions_phys.js';
Object.assign(DICT, DICT_M14);
const X = (en) => ({ en, ...(DICT[en] || {}) });
const N = (en, hi, hg) => ({ en, hi, hg: hg || en });
const V = (K, x, y, z) => new K.THREE.Vector3(x, y, z);
const tl = (K, x) => x[K.app.lang] || x.en;
const tagAt = (K, p, txt, sec = 2.4, dx = 0.05, dy = 0.05) => K.showTag(txt, p, V(K, dx, dy, 0), sec);
const lerp = (a, b, k) => a + (b - a) * k;
const easeOut = (k) => 1 - (1 - k) * (1 - k);
const C8 = N('Part 2 · Ch 5 · Tales by Dots and Lines', 'भाग 2 · अध्याय 5 · बिंदुओं और रेखाओं की कहानियाँ', 'Part 2 · Ch 5 · Tales by Dots and Lines');
const C10 = N('Ch 4 · Quadratic Equations', 'अध्याय 4 · द्विघात समीकरण', 'Ch 4 · Quadratic equations (dvighaat samikaran)');
// words shown in the 3D labels
const W = {
  tipsL: X('Tips to the left'), tipsR: X('Tips to the right'), bal: X('Balanced!'),
  mean4: X('Mean = 4'), mean5: X('Mean = 5'), med: X('Median = 3.5, it does not change'),
  dist: X('Distances: left 2 + 1 = 3, right 3'), one: X('6 small squares'), strips: X('5 strips'), sq: X('1 big square'),
  roots: X('Roots: x = −3 or x = −2'),
};
// the stick tips (or settles level) from where it is to where the coins make it go
const release = async (K, o, sec = 1.1) => { const a0 = o.b.angle(), a1 = o.b.target(); await K.tween(sec, (k) => o.b.setAngle(lerp(a0, a1, easeOut(k)))); };
const levelUp = (K, o, sec = 0.8) => { const a0 = o.b.angle(); return K.tween(sec, (k) => o.b.setAngle(lerp(a0, 0, k))); };
const wedgeTo = (K, o, f1, sec = 1.4) => { const f0 = o.b.fulcrum(); return K.tween(sec, (k) => o.b.setF(lerp(f0, f1, k))); };
const tipTag = (K, o) => { const a = o.b.angle(); return tagAt(K, o.b.at(a > 0 ? 'left' : a < 0 ? 'right' : 'top'), tl(K, a > 0 ? W.tipsL : a < 0 ? W.tipsR : W.bal), 2.2, 0, 0.02); };

export const EXPERIMENTS_M14 = [
  // ------------------------------------------------------------------------------------------------ Class 8, Part 2 Ch 5
  {
    id: 'm8_balance_mean', subj: 'maths', cls: 8, ch: C8, topic: 'data', title: X('The mean as a balance point: coins on a stick'),
    aim: X('To put one coin on a light stick at each data value, find the point where the stick balances, and see that this balance point is the mean.'),
    kind: X('Mean as a balance point'),
    setup(K) { const b = K.add(K.MT14.meanBalance(), 0, -0.56); b.camView = { p: V(K, 0.0, 0.3, 0.34), t: V(K, 0.0, 0.03, 0.04) }; return { b }; },
    steps: [
      { do: X('Four seedlings grew 2, 3, 4 and 7 cm in a week. Hold a light stick marked 0 to 12 level on a wedge under the mark 6, and put one coin on each of these marks.'), target: 'b',
        act: async (K, o) => { o.b.reset(); await K.tween(2.4, (k) => o.b.drop(k)); K.lab.emit('place', { obj: o.b.id }); await tagAt(K, o.b.at('top'), '2, 3, 4, 7', 2.2, 0, 0.0); }, ev: { type: 'place' },
        see: X('The coins sit on the stick like the dots of a dot plot: three close together on the left, one further out at 7.') },
      { do: X('Let go of the stick.'), target: 'b',
        act: async (K, o) => { await release(K, o); K.lab.emit('release', { obj: o.b.id }); await tipTag(K, o); }, ev: { type: 'release' },
        see: X('The stick tips down on the left, the side with more coins. The wedge at 6 is too far to the right.') },
      { do: X('Hold the stick level again, move the wedge to the mark 5, and let go.'), target: 'b',
        act: async (K, o) => { await levelUp(K, o); await wedgeTo(K, o, 5); await release(K, o); K.lab.emit('release', { obj: o.b.id }); await tipTag(K, o); }, ev: { type: 'release' },
        see: X('It still tips to the left, but the wedge is getting closer to the balance point.') },
      { do: X('Hold it level, move the wedge to the mark 4, and let go.'), target: 'b',
        act: async (K, o) => { await levelUp(K, o); await wedgeTo(K, o, 4); await release(K, o); K.lab.emit('release', { obj: o.b.id }); await tipTag(K, o); }, ev: { type: 'release' },
        see: X('The stick stays level. It balances when the wedge is under 4.') },
      { do: X('Work out the mean of 2, 3, 4 and 7, and compare it with the balance point.'), target: 'b',
        act: async (K, o) => { const p = o.b.at('top'); await tagAt(K, p, '2 + 3 + 4 + 7 = 16', 2.2, 0, 0.0); await tagAt(K, p, '16 ÷ 4 = 4', 2.2, 0, 0.0); await tagAt(K, p, tl(K, W.dist), 3.0, 0, 0.0); K.lab.emit('calc', { obj: o.b.id }); }, ev: { type: 'calc' },
        see: X('The mean is 16 ÷ 4 = 4, exactly the balance point. The coins on the left are 2 and 1 away from 4, a total of 3, and the coin on the right is also 3 away.'),
        why: X('At the mean, the distances of the values below it add up to the same as the distances of the values above it. So the two sides balance.') },
      { do: X('Now the fourth seedling had grown 11 cm, not 7. Slide its coin from 7 to 11 and let go.'), target: 'b',
        act: async (K, o) => { await K.tween(1.6, (k) => o.b.slideCoin(3, 7, 11, k)); await release(K, o); await tipTag(K, o); K.lab.emit('move', { obj: o.b.id }); }, ev: { type: 'move' },
        see: X('One coin far out on the right is enough to tip the stick to the right.') },
      { do: X('Hold it level and find the new balance point by moving the wedge.'), target: 'b',
        act: async (K, o) => { await levelUp(K, o); await wedgeTo(K, o, 5, 1.6); await release(K, o); K.lab.emit('release', { obj: o.b.id }); await tipTag(K, o); const p = o.b.at('top'); await tagAt(K, p, tl(K, W.mean5), 2.2, 0, 0.0); await tagAt(K, p, tl(K, W.med), 3.0, 0, 0.0); }, ev: { type: 'release' },
        see: X('The stick balances at 5. The mean is now 20 ÷ 4 = 5, but the median is still 3.5, the middle of 3 and 4.'),
        why: X('Moving one value far away changes the mean, because the mean uses every value. The median only depends on the middle values, so it stays the same.') },
    ],
    eq: { word: 'Mean as a balance point', sym: '(2 + 3 + 4 + 7) ÷ 4 = 4,   (2 + 3 + 4 + 11) ÷ 4 = 5' },
    result: { obs: X('With coins at 2, 3, 4 and 7, the stick tipped to the left with the wedge at 6 and 5 and balanced with the wedge at 4. With the last coin at 11 it balanced at 5.'),
      concl: X('The mean is the balance point of the data: the total distance of the values on one side of the mean equals the total distance on the other side. One value far from the rest moves the mean, but not the median.'),
      safety: X('Use a light stick and small coins, and keep the wedge on a flat desk so that nothing slides off.'),
      viva: [{ q: X('Where does a stick with coins at 1, 5 and 6 balance?'), a: X('At the mean, (1 + 5 + 6) ÷ 3 = 4.') },
        { q: X('If you add a coin exactly at the balance point, does the stick still balance?'), a: X('Yes. That coin is 0 away from the mean, so it adds nothing to either side, and the mean stays the same.') },
        { q: X('Which changes when one value is moved far away, the mean or the median?'), a: X('The mean. The median stays at the middle of the data.') }] },
  },
  // ------------------------------------------------------------------------------------------------ Class 10, Ch 4
  {
    id: 'm10_quadratic_tiles', subj: 'maths', cls: 10, ch: C10, topic: 'algebra', title: X('Solving x² + 5x + 6 = 0 with algebra tiles'),
    aim: X('To make a rectangle with the algebra tiles for x² + 5x + 6, read its factors from the sides of the rectangle, and use them to find the roots of x² + 5x + 6 = 0.'),
    kind: X('Solution of a quadratic equation by factorisation'),
    setup(K) { const t = K.add(K.MT14.factorTiles(), 0, -0.56); t.camView = { p: V(K, -0.015, 0.34, 0.3), t: V(K, -0.015, 0, 0.045) }; return { t }; },
    steps: [
      { do: X('Show x² + 5x + 6 with algebra tiles: one big square for x², five strips for 5x and six small squares for 6.'), target: 't',
        act: async (K, o) => { o.t.reset(); await K.tween(2.4, (k) => o.t.lay(k)); K.lab.emit('lay', { obj: o.t.id }); tagAt(K, o.t.at('sq'), tl(K, W.sq), 2.4, 0, 0.02); tagAt(K, o.t.at('strips'), tl(K, W.strips), 2.4, 0, 0.02); await tagAt(K, o.t.at('ones'), tl(K, W.one), 2.4, 0, 0.03); }, ev: { type: 'lay' },
        see: X('The big blue square has side x. Each green strip is x long and 1 wide, and each yellow square is 1 by 1.') },
      { do: X('Put the big square in a corner. Stand three strips along its right side and lay two strips along its top.'), target: 't',
        act: async (K, o) => { await K.tween(1.3, (k) => o.t.place('sq', k)); await K.tween(3.0, (k) => o.t.place('x', k)); K.lab.emit('place', { obj: o.t.id }); }, ev: { type: 'place' },
        see: X('The strips make an L shape around the square, with a gap 3 wide and 2 high in the corner.'),
        why: X('We split 5x into 3x and 2x, because 3 + 2 = 5 and 3 × 2 = 6. Then the gap holds exactly 6 small squares. This is splitting the middle term.') },
      { do: X('Fill the corner gap with the six small squares.'), target: 't',
        act: async (K, o) => { await K.tween(3.0, (k) => o.t.place('one', k)); K.lab.emit('place', { obj: o.t.id }); }, ev: { type: 'place' },
        see: X('The six small squares fill the gap exactly. All twelve tiles now make one rectangle, with no gap and no tile left over.') },
      { do: X('Read the length and the breadth of the rectangle.'), target: 't',
        act: async (K, o) => { tagAt(K, o.t.at('bottom'), 'x + 3', 3.2, 0, 0.0); await tagAt(K, o.t.at('side'), 'x + 2', 3.2, 0.03, 0.0); await tagAt(K, o.t.at('above'), 'x² + 5x + 6 = (x + 3)(x + 2)', 3.0, 0, 0.02); K.lab.emit('measure', { obj: o.t.id }); }, ev: { type: 'measure' },
        see: X('The rectangle is x + 3 long and x + 2 wide. Its area is the same tiles as before, so x² + 5x + 6 = (x + 3)(x + 2).') },
      { do: X('Now solve x² + 5x + 6 = 0, that is (x + 3)(x + 2) = 0.'), target: 't',
        act: async (K, o) => { const p = o.t.at('above'); await tagAt(K, p, 'x + 3 = 0  →  x = −3', 2.4, 0, 0.02); await tagAt(K, p, 'x + 2 = 0  →  x = −2', 2.4, 0, 0.02); await tagAt(K, p, tl(K, W.roots), 2.6, 0, 0.02); K.lab.emit('solve', { obj: o.t.id }); }, ev: { type: 'solve' },
        see: X('A product of two numbers is zero only when one of them is zero. So x + 3 = 0 or x + 2 = 0, which gives x = −3 or x = −2. These are the two roots.') },
      { do: X('Check the root x = −2 by putting it in x² + 5x + 6.'), target: 't',
        act: async (K, o) => { const p = o.t.at('above'); await tagAt(K, p, '(−2)² + 5 × (−2) + 6', 2.2, 0, 0.02); await tagAt(K, p, '4 − 10 + 6 = 0', 2.4, 0, 0.02); K.lab.emit('check', { obj: o.t.id }); }, ev: { type: 'check' },
        see: X('It gives 4 − 10 + 6 = 0, so −2 is a root. For x = −3 it gives 9 − 15 + 6 = 0, so −3 is a root too.') },
    ],
    eq: { word: 'Solution by factorisation', sym: 'x² + 5x + 6 = (x + 3)(x + 2) = 0  →  x = −3, −2' },
    result: { obs: X('The tiles for x² + 5x + 6 made a rectangle of length x + 3 and breadth x + 2, with the three strips on one side, two on the other and six small squares in the corner.'),
      concl: X('x² + 5x + 6 = (x + 3)(x + 2), so the roots of x² + 5x + 6 = 0 are x = −3 and x = −2. The middle term is split into two parts whose sum is 5 and whose product is 6.'),
      safety: X('Keep the tiles flat on the desk and pick them up one at a time.'),
      viva: [{ q: X('Factorise x² + 7x + 12.'), a: X('3 + 4 = 7 and 3 × 4 = 12, so x² + 7x + 12 = (x + 3)(x + 4).') },
        { q: X('What are the roots of x² + 7x + 12 = 0?'), a: X('x = −3 and x = −4.') },
        { q: X('Can the tiles for x² + 5x + 7 make a rectangle?'), a: X('No. With 3 strips and 2 strips the gap holds 6 small squares, so one is left over. There are no two whole numbers with sum 5 and product 7.') }] },
  },
];
