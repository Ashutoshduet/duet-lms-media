// Maths, batch 22: Class 7 square flower beds of 1, 2 and 3 green tiles a side, each with a border of yellow tiles:
// the borders need 8, 12 and 16 tiles, and 4 sides of n tiles plus 4 corners give the rule 4n + 4, which equals
// (n + 2) × (n + 2) − n × n and gives 44 tiles for n = 10 (Ganita Prakash 7, Expressions using Letter-Numbers);
// Class 7 multiplying integers with positive and negative tokens in groups: 3 × (+2) = +6, 3 × (−2) = −6, and with
// 6 zero pairs on the tray, taking away 3 groups of 2 negative tokens gives (−3) × (−2) = +6 and taking away 3 groups
// of 2 positive tokens gives (−3) × (+2) = −6 (Ganita Prakash 7 Part 2, Operations with Integers).
import { DICT } from './exp_i18n.js';
import { DICT_M22 } from './exp_i18n_m22.js';
import './actions_phys.js';
Object.assign(DICT, DICT_M22);
const X = (en) => ({ en, ...(DICT[en] || {}) });
const N = (en, hi, hg) => ({ en, hi, hg: hg || en });
const V = (K, x, y, z) => new K.THREE.Vector3(x, y, z);
const tl = (K, x) => x[K.app.lang] || x.en;
const tagAt = (K, p, txt, sec = 2.4, dx = 0.05, dy = 0.05) => K.showTag(txt, p, V(K, dx, dy, 0), sec);
const range = (a, b) => Array.from({ length: b - a }, (_, i) => a + i);
const C7e = N('Ch 4 · Expressions using Letter-Numbers', 'अध्याय 4 · अक्षर-संख्याओं वाले व्यंजक', 'Ch 4 · Letter-numbers wale expressions');
const C7i = N('Part 2 · Ch 2 · Operations with Integers', 'भाग 2 · अध्याय 2 · पूर्णांकों पर संक्रियाएँ', 'Part 2 · Ch 2 · Integers par operations');
// words shown on the apparatus and in the 3D labels
const W = {
  border: X('Border tiles'), rule: X('Rule'), corners: X('4 corners'), sides: X('n tiles on each side'),
  tray: X('Value on the tray'), pairs: X('6 zero pairs'), none: X('No negative tokens to take away'),
};
// moves for the token tray: put tokens i of a row on the tray, or take them off into the dish
const put = (row, ids) => ids.map((i) => ({ t: row, i, to: 'tray' }));
const off = (row, ids) => ids.map((i) => ({ t: row, i, to: 'bin' }));

export const EXPERIMENTS_M22 = [
  // ------------------------------------------------------------------------------------------------ Class 7, Ch 4
  {
    id: 'm7_border_tiles', subj: 'maths', cls: 7, ch: C7e, topic: 'algebra', title: X('Tiles round a square flower bed: the rule 4n + 4'),
    aim: X('To lay borders of tiles round square flower beds of different sizes, count the tiles, and find a rule with the letter-number n that gives the border for a bed of any size.'),
    kind: X('Finding a rule with a letter-number'),
    setup(K) { const b = K.add(K.MT22.borderTiles(), 0, -0.56); b.words = () => [tl(K, W.border), tl(K, W.rule)]; b.relabel(); return { b }; },
    steps: [
      { do: X('A gardener makes square flower beds of green tiles. Lay three beds with 1, 2 and 3 green tiles along a side.'), target: 'b',
        act: async (K, o) => { o.b.reset(); await K.tween(3, (k) => o.b.layBed(k)); K.lab.emit('lay', { obj: o.b.id }); await tagAt(K, o.b.at('bed2'), '3 × 3 = 9', 2.4, 0.02, 0.02); }, ev: { type: 'lay' },
        see: X('The beds have 1, 4 and 9 green tiles. We call the number of green tiles along one side n.') },
      { do: X('Put yellow tiles all round the smallest bed, along its sides and at its corners. Count them.'), target: 'b',
        act: async (K, o) => { await K.tween(2.4, (k) => o.b.layBorder(0, k)); o.b.row(0, 1, '8'); K.lab.emit('border', { obj: o.b.id }); await tagAt(K, o.b.at('bed0'), '8', 2.2, 0.02, 0.02); }, ev: { type: 'border' },
        see: X('A bed of side 1 needs 8 yellow tiles round it.') },
      { do: X('Now put a border round the beds of side 2 and side 3, and write the counts in the table.'), target: 'b',
        act: async (K, o) => { await K.tween(2.6, (k) => o.b.layBorder(1, k)); o.b.row(1, 2, '12'); tagAt(K, o.b.at('bed1'), '12', 1.8, 0.02, 0.02);
          await K.tween(3, (k) => o.b.layBorder(2, k)); o.b.row(2, 3, '16'); K.lab.emit('border', { obj: o.b.id }); await tagAt(K, o.b.at('bed2'), '16', 2.2, 0.02, 0.02); }, ev: { type: 'border' },
        see: X('The bed of side 2 needs 12 border tiles and the bed of side 3 needs 16. Each time the side grows by 1, the border needs 4 more tiles.') },
      { do: X('Look for a rule that works for any bed. Colour the tiles along each side of the border blue and the corner tiles red.'), target: 'b',
        act: async (K, o) => { await K.tween(1.6, (k) => o.b.split(k)); await K.tween(1.4, (k) => o.b.liftCorners(k)); K.lab.emit('group', { obj: o.b.id });
          tagAt(K, o.b.at('side2'), tl(K, W.sides), 2.8, -0.02, 0.03); await tagAt(K, o.b.at('corner2'), tl(K, W.corners), 2.8, 0.05, 0.05); }, ev: { type: 'group' },
        see: X('Every border has 4 sides with n blue tiles each, and 4 red corners. So the number of border tiles is 4 × n + 4.'),
        why: X('The sides of the border grow with the bed, but there are always exactly 4 corners.') },
      { do: X('Write the rule with the letter-number n, and check it on all three beds.'), target: 'b',
        act: async (K, o) => { o.b.rule('4n + 4'); K.lab.emit('rule', { obj: o.b.id }); tagAt(K, o.b.at('bed0'), '4 × 1 + 4 = 8', 2.8, 0.0, 0.03);
          tagAt(K, o.b.at('bed1'), '4 × 2 + 4 = 12', 2.8, 0.03, 0.08); await tagAt(K, o.b.at('bed2'), '4 × 3 + 4 = 16', 2.8, 0.05, 0.03); }, ev: { type: 'rule' },
        see: X('4 × 1 + 4 = 8, 4 × 2 + 4 = 12 and 4 × 3 + 4 = 16. The rule gives every count in the table.') },
      { do: X('Count the border in another way. With its border, a bed of side n is a big square with n + 2 tiles along a side. Take the green tiles away from it.'), target: 'b',
        act: async (K, o) => { o.b.bigSquare(true); K.lab.emit('square', { obj: o.b.id }); await tagAt(K, o.b.at('bed2'), '5 × 5 − 3 × 3 = 25 − 9 = 16', 3.2, 0.02, 0.03); }, ev: { type: 'square' },
        see: X('For n = 3 the big square has 25 tiles and the bed has 9, so the border has 25 − 9 = 16 tiles, the same as 4 × 3 + 4.'),
        why: X('(n + 2) × (n + 2) − n × n and 4n + 4 look different, but they give the same number for every n. They are equal expressions.') },
      { do: X('Use the rule: how many border tiles does a bed with 10 green tiles along a side need?'), target: 'b',
        act: async (K, o) => { o.b.bigSquare(false); o.b.row(3, 10, '4 × 10 + 4 = 44'); K.lab.emit('use', { obj: o.b.id }); await tagAt(K, o.b.at('table'), '44', 2.6, 0.03, 0.02); }, ev: { type: 'use' },
        see: X('4 × 10 + 4 = 44 border tiles. The rule gives the answer without laying a single tile.') },
    ],
    eq: { word: 'Border tiles for a bed of side n', sym: '4n + 4 = (n + 2) × (n + 2) − n × n' },
    result: { obs: X('The beds of side 1, 2 and 3 needed 8, 12 and 16 border tiles. Each border was 4 sides of n tiles and 4 corner tiles.'),
      concl: X('The number of border tiles round a square bed of side n is 4n + 4. A letter-number lets one short expression give the answer for every size; for a bed of side 10 it gives 44 tiles.'),
      safety: X('Tiles can have sharp edges. Carry a few at a time and lay them down gently.'),
      viva: [{ q: X('How many border tiles does a bed of side 25 need?'), a: X('4 × 25 + 4 = 104 tiles.') },
        { q: X('A border has 60 tiles. What is the side of the bed?'), a: X('4n + 4 = 60, so 4n = 56 and n = 14.') },
        { q: X('Why is the rule not simply 4 × n?'), a: X('4 × n counts only the tiles along the four sides. The 4 corner tiles are not on any side of the bed, so we add 4.') }] },
  },
  // ------------------------------------------------------------------------------------------------ Class 7, Part 2 Ch 2
  {
    id: 'm7_integer_times', subj: 'maths', cls: 7, ch: C7i, topic: 'numbers', title: X('Multiplying integers with tokens: 3 × (−2) and (−3) × (−2)'),
    aim: X('To multiply integers with positive and negative tokens: a positive multiplier puts equal groups on the tray, and a negative multiplier takes equal groups away.'),
    kind: X('Multiplying integers with a token model'),
    setup(K) { const t = K.add(K.MT22.integerGroups(), 0, -0.56); t.words = () => [tl(K, W.tray)]; t.camView = { p: V(K, 0, 0.42, 0.36), t: V(K, 0, 0, 0.0) }; return { t }; },
    steps: [
      { do: X('Find 3 × (+2). Put 3 groups of 2 positive tokens on the tray.'), target: 't',
        act: async (K, o) => { o.t.reset(); o.t.expr('3 × (+2)'); o.t.plan(put('p', range(0, 6))); await K.tween(2.4, (k) => o.t.go(k)); o.t.groups('p'); o.t.value(6);
          K.lab.emit('place', { obj: o.t.id }); await tagAt(K, o.t.at('pos'), '(+2) + (+2) + (+2) = +6', 2.8, 0, 0.02); }, ev: { type: 'place' },
        see: X('There are 6 positive tokens, so 3 × (+2) = +6. Multiplying by 3 means putting the group on the tray 3 times.') },
      { do: X('Clear the tray. Now find 3 × (−2): put 3 groups of 2 negative tokens on the tray.'), target: 't',
        act: async (K, o) => { o.t.groups(null); o.t.plan(off('p', range(0, 6))); await K.tween(1.2, (k) => o.t.go(k)); o.t.expr('3 × (−2)'); o.t.value(0);
          o.t.plan(put('n', range(0, 6))); await K.tween(2.4, (k) => o.t.go(k)); o.t.groups('n'); o.t.value(-6);
          K.lab.emit('place', { obj: o.t.id }); await tagAt(K, o.t.at('neg'), '(−2) + (−2) + (−2) = −6', 2.8, 0, 0.02); }, ev: { type: 'place' },
        see: X('There are 6 negative tokens, so 3 × (−2) = −6.') },
      { do: X('Clear the tray again. A negative multiplier means taking groups away. For (−3) × (−2) we must take away 3 groups of 2 negative tokens.'), target: 't',
        act: async (K, o) => { o.t.groups(null); o.t.plan(off('n', range(0, 6))); await K.tween(1.2, (k) => o.t.go(k)); o.t.expr('(−3) × (−2) = ?'); o.t.value(0);
          K.lab.emit('look', { obj: o.t.id }); await tagAt(K, o.t.at('neg'), tl(K, W.none), 2.8, 0, 0.02); }, ev: { type: 'look' },
        see: X('The empty tray has a value of 0, and there are no negative tokens on it to take away.') },
      { do: X('Put 6 zero pairs on the tray: 6 positive and 6 negative tokens.'), target: 't',
        act: async (K, o) => { o.t.plan(range(0, 6).flatMap((i) => [...put('p', [i]), ...put('n', [i])])); await K.tween(3, (k) => o.t.go(k)); o.t.value(0);
          K.lab.emit('add', { obj: o.t.id }); await tagAt(K, o.t.at('g1'), tl(K, W.pairs), 2.6, 0, 0.03); }, ev: { type: 'add' },
        see: X('The value of the tray is still 0, because a positive and a negative token together make a zero pair.') },
      { do: X('Now take away 3 groups of 2 negative tokens.'), target: 't',
        act: async (K, o) => { o.t.groups('n'); await K.sleep(0.8); o.t.plan(off('n', range(0, 6))); await K.tween(2.4, (k) => o.t.go(k)); o.t.groups(null); o.t.value(6); o.t.expr('(−3) × (−2) = +6');
          K.lab.emit('remove', { obj: o.t.id }); await tagAt(K, o.t.at('pos'), '+6', 2.4, 0, 0.02); }, ev: { type: 'remove' },
        see: X('6 positive tokens are left on the tray. So (−3) × (−2) = +6.'),
        why: X('Taking away negative tokens leaves their positive partners from the zero pairs behind, so the product of two negative integers is positive.') },
      { do: X('Last, find (−3) × (+2). Make 6 zero pairs again, then take away 3 groups of 2 positive tokens.'), target: 't',
        act: async (K, o) => { o.t.expr('(−3) × (+2) = ?'); o.t.plan(put('n', range(0, 6))); await K.tween(1.6, (k) => o.t.go(k)); o.t.value(0);
          o.t.groups('p'); await K.sleep(0.8); o.t.plan(off('p', range(0, 6))); await K.tween(2.4, (k) => o.t.go(k)); o.t.groups(null); o.t.value(-6); o.t.expr('(−3) × (+2) = −6');
          K.lab.emit('remove', { obj: o.t.id }); await tagAt(K, o.t.at('neg'), '−6', 2.4, 0, 0.02); }, ev: { type: 'remove' },
        see: X('6 negative tokens are left, so (−3) × (+2) = −6. When both integers have the same sign the product is positive; when the signs are different it is negative.') },
    ],
    eq: { word: 'Product of two negative integers', sym: '(−3) × (−2) = +6' },
    result: { obs: X('3 × (+2) left 6 positive tokens and 3 × (−2) left 6 negative tokens. Taking 3 groups of 2 negative tokens away from 6 zero pairs left 6 positive tokens, and taking away 3 groups of 2 positive tokens left 6 negative tokens.'),
      concl: X('3 × (+2) = +6, 3 × (−2) = −6, (−3) × (+2) = −6 and (−3) × (−2) = +6. The product of two integers with the same sign is positive, and with different signs it is negative.'),
      safety: X('Small tokens can be bottle caps or paper circles marked + and −. Keep them away from your mouth and count them back into the box.'),
      viva: [{ q: X('Find (−4) × (−3) with tokens.'), a: X('Put 12 zero pairs on the tray and take away 4 groups of 3 negative tokens. 12 positive tokens are left, so the answer is +12.') },
        { q: X('Why do we put zero pairs on the tray before taking groups away?'), a: X('An empty tray has nothing to take away. Zero pairs add tokens without changing the value 0, so we can then take groups away.') },
        { q: X('Is (−5) × 2 the same as 2 × (−5)?'), a: X('Yes. Both are −10: multiplying integers in either order gives the same product.') }] },
  },
];
