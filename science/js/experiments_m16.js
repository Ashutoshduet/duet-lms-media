// Maths, batch 16: Class 7 an open box 36 cm × 18 cm × 12 cm tried with cubes of side 4 cm, 9 cm and 6 cm: only the
// 6 cm cubes fill it exactly, and 6 is the HCF of 36, 18 and 12 (Ganita Prakash Part 2, Finding Common Ground);
// Class 8 four shapes of six squares folded along their creases: two close into a cube, two overlap and leave a side
// open (Ganita Prakash Part 2, Exploring Some Geometric Themes: nets of a cube).
import { DICT } from './exp_i18n.js';
import { DICT_M16 } from './exp_i18n_m16.js';
import './actions_phys.js';
Object.assign(DICT, DICT_M16);
const X = (en) => ({ en, ...(DICT[en] || {}) });
const N = (en, hi, hg) => ({ en, hi, hg: hg || en });
const V = (K, x, y, z) => new K.THREE.Vector3(x, y, z);
const tl = (K, x) => x[K.app.lang] || x.en;
const tagAt = (K, p, txt, sec = 2.4, dx = 0.05, dy = 0.05) => K.showTag(txt, p, V(K, dx, dy, 0), sec);
const C7 = N('Part 2 · Ch 3 · Finding Common Ground', 'भाग 2 · अध्याय 3 · साझा आधार की खोज', 'Part 2 · Ch 3 · Common ground ki khoj');
const C8 = N('Part 2 · Ch 4 · Exploring Some Geometric Themes', 'भाग 2 · अध्याय 4 · कुछ ज्यामितीय विषयों की खोज', 'Part 2 · Ch 4 · Kuch geometric themes ki khoj');
// words shown in the 3D labels
const W = {
  gap2: X('2 cm left over'), gap3: X('3 cm left over'),
  cube: X('A closed cube'), overlap: X('Two squares on top of each other'), open: X('This side is open'),
  opp: X('Same colour: opposite faces'), six: X('6 squares'), common: X('Common factors: 1, 2, 3, 6'),
};

export const EXPERIMENTS_M16 = [
  // ------------------------------------------------------------------------------------------------ Class 7, Part 2 Ch 3
  {
    id: 'm7_box_cubes', subj: 'maths', cls: 7, ch: C7, topic: 'numbers', title: X('The biggest cube that fills a box exactly: HCF'),
    aim: X('To try cubes of different sizes in a box 36 cm long, 18 cm wide and 12 cm high, find the biggest cube that fills it with no gap, and see that its side is the HCF of 36, 18 and 12.'),
    kind: X('HCF: the highest common factor'),
    setup(K) { const b = K.add(K.MT16.boxCubes(), 0, -0.56); return { b }; },
    steps: [
      { do: X('Look at the open box. It is 36 cm long, 18 cm wide and 12 cm high. We want to fill it with equal cubes, leaving no gap.'), target: 'b',
        act: async (K, o) => { o.b.reset(); tagAt(K, o.b.at('len'), '36 cm', 3, 0, 0.0); tagAt(K, o.b.at('wid'), '18 cm', 3, 0.03, 0.0); await tagAt(K, o.b.at('hgt'), '12 cm', 3, -0.045, -0.005); K.lab.emit('look', { obj: o.b.id }); }, ev: { type: 'look' },
        see: X('A cube fits along a side with no gap only if its side goes into that length an exact number of times.') },
      { do: X('Try cubes of side 4 cm. Lay a row along the length, a row along the width and a pile up the height.'), target: 'b',
        act: async (K, o) => { await K.tween(4.0, (k) => o.b.four(k)); K.lab.emit('place', { obj: o.b.id }); tagAt(K, o.b.at('len'), '36 ÷ 4 = 9', 2.8, 0, 0.0); tagAt(K, o.b.at('hgt'), '12 ÷ 4 = 3', 2.8, -0.045, -0.005); await tagAt(K, o.b.at('gap4'), tl(K, W.gap2), 3, 0.0, 0.03); }, ev: { type: 'place' },
        see: X('9 cubes fit along the length and 3 fit up the height. But along the width, 4 cubes make 16 cm and 2 cm are left over, so 4 cm cubes cannot fill the box.'),
        why: X('4 is a factor of 36 and of 12, but not of 18.') },
      { do: X('Take out the 4 cm cubes and try bigger cubes, of side 9 cm.'), target: 'b',
        act: async (K, o) => { await K.tween(1.6, (k) => o.b.four(1 - k)); await K.tween(1.8, (k) => o.b.nine(k)); K.lab.emit('place', { obj: o.b.id }); await tagAt(K, o.b.at('gap9'), tl(K, W.gap3), 3, 0.0, 0.03); }, ev: { type: 'place' },
        see: X('Two 9 cm cubes fit exactly across the 18 cm width, and four would fit along the 36 cm length. But the box is 12 cm high, so 3 cm of space is left above them.'),
        why: X('9 is a factor of 36 and of 18, but not of 12.') },
      { do: X('Take out the 9 cm cubes and fill the box with cubes of side 6 cm.'), target: 'b',
        act: async (K, o) => { await K.tween(1.4, (k) => o.b.nine(1 - k)); await K.tween(5.0, (k) => o.b.six(k)); K.lab.emit('fill', { obj: o.b.id });
          tagAt(K, o.b.at('len'), '36 ÷ 6 = 6', 3, 0, 0.0); tagAt(K, o.b.at('wid'), '18 ÷ 6 = 3', 3, 0.03, 0.0); await tagAt(K, o.b.at('hgt'), '12 ÷ 6 = 2', 3, -0.045, -0.005); await tagAt(K, o.b.at('top'), '6 × 3 × 2 = 36', 2.6, 0, 0.0); }, ev: { type: 'fill' },
        see: X('The 6 cm cubes fill the box exactly: 6 along the length, 3 across the width and 2 layers high. That is 36 cubes, with no gap anywhere.'),
        why: X('6 is a common factor of 36, 18 and 12: it goes into all three lengths an exact number of times.') },
      { do: X('Is there a cube bigger than 6 cm that also fits? Write the factors of 12, 18 and 36, and find the ones they have in common.'), target: 'b',
        act: async (K, o) => { const p = o.b.at('six'); await tagAt(K, p, '12: 1, 2, 3, 4, 6, 12', 2.2, 0, 0.0); await tagAt(K, p, '18: 1, 2, 3, 6, 9, 18', 2.2, 0, 0.0); await tagAt(K, p, '36: 1, 2, 3, 4, 6, 9, 12, 18, 36', 2.4, 0, 0.0); K.lab.emit('calc', { obj: o.b.id }); await tagAt(K, p, tl(K, W.common), 2.8, 0, 0.0); }, ev: { type: 'calc' },
        see: X('The common factors of 12, 18 and 36 are 1, 2, 3 and 6. The greatest of them is 6, so no cube bigger than 6 cm can fill the box.') },
      { do: X('Check it with prime factorisation: write each length as a product of primes and take the primes common to all three.'), target: 'b',
        act: async (K, o) => { const p = o.b.at('six'); await tagAt(K, p, '12 = 2 × 2 × 3', 1.8, 0, 0.0); await tagAt(K, p, '18 = 2 × 3 × 3', 1.8, 0, 0.0); await tagAt(K, p, '36 = 2 × 2 × 3 × 3', 1.8, 0, 0.0); K.lab.emit('calc', { obj: o.b.id }); await tagAt(K, p, 'HCF = 2 × 3 = 6', 3, 0, 0.0); }, ev: { type: 'calc' },
        see: X('One 2 and one 3 are in all three numbers, so the HCF is 2 × 3 = 6. Cubes of side 1, 2 or 3 cm would also fill the box, but you would need many more of them.'),
        why: X('The side of a cube that fills the box exactly must be a factor of the length, the width and the height. The biggest such cube has the highest common factor as its side.') },
    ],
    eq: { word: 'HCF: the highest common factor', sym: 'HCF(36, 18, 12) = 6;   6 × 3 × 2 = 36' },
    result: { obs: X('Cubes of side 4 cm left 2 cm across the width, and cubes of side 9 cm left 3 cm at the top. Cubes of side 6 cm filled the box exactly: 6 by 3 by 2, that is 36 cubes.'),
      concl: X('A cube fills a box exactly only when its side is a common factor of the length, the width and the height. The biggest such cube has the HCF as its side: for 36 cm, 18 cm and 12 cm it is 6 cm.'),
      safety: X('Put the cubes into the box gently, one at a time, and keep the box on a flat desk.'),
      viva: [{ q: X('Why can cubes of side 4 cm not fill the box?'), a: X('4 does not divide 18 exactly: four cubes make 16 cm and 2 cm are left across the width.') },
        { q: X('How many cubes of side 3 cm would fill the same box?'), a: X('12 × 6 × 4 = 288 cubes, because 36 ÷ 3 = 12, 18 ÷ 3 = 6 and 12 ÷ 3 = 4.') },
        { q: X('A box is 20 cm by 30 cm by 50 cm. What is the biggest cube that fills it exactly?'), a: X('A cube of side 10 cm, because 10 is the HCF of 20, 30 and 50.') }] },
  },
  // ------------------------------------------------------------------------------------------------ Class 8, Part 2 Ch 4
  {
    id: 'm8_cube_nets', subj: 'maths', cls: 8, ch: C8, topic: 'geometry', title: X('Which shapes of six squares fold into a cube?'),
    aim: X('To fold four shapes made of six equal squares along their creases, find which of them close into a cube, and see why the others do not.'),
    kind: X('Nets of a cube'),
    setup(K) { const n = K.add(K.MT16.cubeNets(), 0, -0.56); n.camView = { p: V(K, -0.02, 0.27, 0.245), t: V(K, -0.02, 0.0, 0.025) }; return { n }; },
    steps: [
      { do: X('Look at the four shapes A, B, C and D. Each one is made of six equal squares of card. Guess which ones will fold into a closed cube.'), target: 'n',
        act: async (K, o) => { o.n.reset(); for (const s of ['A', 'B', 'C', 'D']) tagAt(K, o.n.at(s), tl(K, W.six), 2.6, 0, 0.02); await K.sleep(2.6); K.lab.emit('look', { obj: o.n.id }); }, ev: { type: 'look' },
        see: X('A cube has six square faces, so every shape has just enough squares to cover a cube once, if it folds the right way.') },
      { do: X('Fold shape A up along all its creases.'), target: 'n',
        act: async (K, o) => { await K.tween(3.0, (k) => o.n.fold('A', k)); o.n.check('A', true); K.lab.emit('fold', { obj: o.n.id }); await tagAt(K, o.n.at('Atop'), tl(K, W.cube), 3, 0.045, 0.0); }, ev: { type: 'fold' },
        see: X('The column of four squares wraps all the way round, and the two squares on its sides close the two open ends. Shape A is a net of a cube.') },
      { do: X('Fold shape B, the staircase, in the same way.'), target: 'n',
        act: async (K, o) => { await K.tween(3.0, (k) => o.n.fold('B', k)); o.n.check('B', true); K.lab.emit('fold', { obj: o.n.id }); await tagAt(K, o.n.at('Btop'), tl(K, W.cube), 3, 0.045, 0.0); }, ev: { type: 'fold' },
        see: X('B also closes into a cube, with no overlap and no gap. A net of a cube does not need four squares in a line.') },
      { do: X('Now fold shape C: five squares in a row, with one square on the side. Turn it round and look at every side.'), target: 'n',
        act: async (K, o) => { await K.tween(3.0, (k) => o.n.fold('C', k)); o.n.check('C', true); await K.tween(3.0, (k) => o.n.spin('C', k)); K.lab.emit('fold', { obj: o.n.id }); tagAt(K, o.n.at('Cclash'), tl(K, W.overlap), 3.2, 0.02, 0.04); await tagAt(K, o.n.at('Chole'), tl(K, W.open), 3.2, 0.07, -0.012); }, ev: { type: 'fold' },
        see: X('The first and the last squares of the row land on the same face, one on top of the other, and one side of the cube is left open. C is not a net of a cube.'),
        why: X('Four squares in a row already go once round the cube. A fifth square in the same row can only cover a face that is already covered.') },
      { do: X('Fold shape D: four squares in a row, with both side squares on the same side of the row. Turn it round too.'), target: 'n',
        act: async (K, o) => { await K.tween(3.0, (k) => o.n.fold('D', k)); o.n.check('D', true); await K.tween(3.0, (k) => o.n.spin('D', k)); K.lab.emit('fold', { obj: o.n.id }); tagAt(K, o.n.at('Dclash'), tl(K, W.overlap), 3.2, 0.0, 0.045); await tagAt(K, o.n.at('Dhole'), tl(K, W.open), 3.2, 0.03, -0.03); }, ev: { type: 'fold' },
        see: X('Both side squares close the same end of the cube, so they overlap, and the other end is left open. D is not a net of a cube.'),
        why: X('When four squares in a row wrap round, the two squares that close the ends must be on opposite sides of the row.') },
      { do: X('Open shape A out flat again, and colour each pair of opposite faces of the cube with the same colour.'), target: 'n',
        act: async (K, o) => { await K.tween(2.4, (k) => o.n.fold('A', 1 - k)); o.n.pairs('A', true); K.lab.emit('unfold', { obj: o.n.id }); await tagAt(K, o.n.at('A'), tl(K, W.opp), 3.2, 0.03, 0.05); }, ev: { type: 'unfold' },
        see: X('Squares of the same colour never share an edge in the net. In the column of four, two squares with one square between them become opposite faces, like the 1 and the 6 on a dice.'),
        why: X('Opposite faces of a cube do not touch, so in a net they cannot be next to each other.') },
    ],
    eq: { word: 'Nets of a cube', sym: 'A ✓   B ✓   C ✗   D ✗' },
    result: { obs: X('Shapes A and B folded into closed cubes. In shape C the two end squares of the row of five overlapped, and in shape D the two side squares overlapped; each left one side of the cube open.'),
      concl: X('A net of a cube is a shape of six squares that folds into a cube with no overlap and no gap. Having six squares is not enough: the squares must be joined so that each face of the cube is covered exactly once.'),
      safety: X('Cut the card with scissors with round tips, and fold along the creases gently.'),
      viva: [{ q: X('Why is a row of six squares not a net of a cube?'), a: X('Four squares in a row go once round the cube, so the fifth and sixth squares cover faces that are already covered, and two faces stay open.') },
        { q: X('How many different nets does a cube have?'), a: X('11, not counting nets that are only turned over or turned round.') },
        { q: X('In a net, can two squares that share an edge be opposite faces of the cube?'), a: X('No. Squares that share an edge become faces that meet at an edge of the cube, so they are next to each other, not opposite.') }] },
  },
];
