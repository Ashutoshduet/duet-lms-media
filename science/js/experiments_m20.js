// Maths, batch 20: Class 7 a jug of 1.5 L of mango juice poured into glasses of 0.25 L fills 6 of them, so
// 1.5 ÷ 0.25 = 6; multiplying both numbers by 100 gives 150 ÷ 25 = 6, and 6 × 0.25 = 1.5 checks it (Ganita Prakash
// Part 2, Another Peek Beyond the Point, division with a decimal divisor); Class 10 three right triangles of card with
// the same 30° angle laid on each other and measured: BC ÷ AB = 0.5 and AC ÷ AB ≈ 0.87 in every one, so the ratios
// depend only on the angle (NCERT Class 10, Introduction to Trigonometry, trigonometric ratios).
import { DICT } from './exp_i18n.js';
import { DICT_M20 } from './exp_i18n_m20.js';
import './actions_phys.js';
Object.assign(DICT, DICT_M20);
const X = (en) => ({ en, ...(DICT[en] || {}) });
const N = (en, hi, hg) => ({ en, hi, hg: hg || en });
const V = (K, x, y, z) => new K.THREE.Vector3(x, y, z);
const tl = (K, x) => x[K.app.lang] || x.en;
const tagAt = (K, p, txt, sec = 2.4, dx = 0.05, dy = 0.05) => K.showTag(txt, p, V(K, dx, dy, 0), sec);
const C7d = N('Part 2 · Ch 4 · Another Peek Beyond the Point', 'भाग 2 · अध्याय 4 · दशमलव के आगे एक और झलक', 'Part 2 · Ch 4 · Decimal ke aage ek aur jhalak');
const C10i = N('Ch 8 · Introduction to Trigonometry', 'अध्याय 8 · त्रिकोणमिति का परिचय', 'Ch 8 · Trigonometry ka parichay');
// words shown in the 3D labels
const W = { glasses: X('6 glasses'), left: X('2 glasses left empty'), same: X('Same angle, different sizes') };

export const EXPERIMENTS_M20 = [
  // ------------------------------------------------------------------------------------------------ Class 7, Part 2 Ch 4
  {
    id: 'm7_juice_glasses', subj: 'maths', cls: 7, ch: C7d, topic: 'numbers', title: X('How many 0.25 L glasses does 1.5 L of juice fill? Dividing by a decimal'),
    aim: X('To pour a jug of 1.5 L of mango juice into glasses that hold 0.25 L each, count the glasses, and see why 1.5 ÷ 0.25 is the same as 150 ÷ 25.'),
    kind: X('Division with a decimal divisor'),
    setup(K) { const j = K.add(K.MT20.juiceGlasses(), 0, -0.56); return { j }; },
    steps: [
      { do: X('Look at the jug and the glasses. The jug has 1.5 L of mango juice. Each glass holds 0.25 L up to its line. Guess how many glasses the juice will fill.'), target: 'j',
        act: async (K, o) => { o.j.reset(); tagAt(K, o.j.at('jug'), '1.5 L', 2.6, 0.02, 0.0); await tagAt(K, o.j.at('glass0'), '0.25 L', 2.6, 0, 0.02); K.lab.emit('look', { obj: o.j.id }); }, ev: { type: 'look' },
        see: X('We want to know how many times 0.25 L fits into 1.5 L. That is the division 1.5 ÷ 0.25.') },
      { do: X('Pour juice from the jug into the first glass, up to the line.'), target: 'j',
        act: async (K, o) => { await K.tween(4.4, (k) => o.j.pour(0, k)); K.lab.emit('pour', { obj: o.j.id }); await tagAt(K, o.j.at('glass0'), '0.25 L', 2.2, 0, 0.02); }, ev: { type: 'pour' },
        see: X('One glass is full. The jug now has 1.5 − 0.25 = 1.25 L left.') },
      { do: X('Keep filling the glasses, one after another, until the jug is empty. Count the full glasses.'), target: 'j',
        act: async (K, o) => { for (let i = 1; i < 6; i++) await K.tween(2.6, (k) => o.j.pour(i, k)); K.lab.emit('pour', { obj: o.j.id });
          tagAt(K, o.j.at('glass2'), tl(K, W.glasses), 2.8, 0, 0.03); await tagAt(K, o.j.at('empty'), tl(K, W.left), 2.8, 0, 0.03); }, ev: { type: 'pour' },
        see: X('The jug is empty after 6 glasses: 0.25, 0.5, 0.75, 1, 1.25, 1.5 litres. So 1.5 ÷ 0.25 = 6.') },
      { do: X('Write both amounts in millilitres, then divide.'), target: 'j',
        act: async (K, o) => { K.lab.emit('calc', { obj: o.j.id }); await tagAt(K, o.j.at('note'), '1.5 L = 1500 mL,   0.25 L = 250 mL', 2.8, 0, 0.02);
          await tagAt(K, o.j.at('note'), '1500 ÷ 250 = 150 ÷ 25 = 6', 2.6, 0, 0.02); o.j.note(0); }, ev: { type: 'calc' },
        see: X('1500 ÷ 250 = 6, the same answer. Writing in millilitres multiplies both numbers by 1000, and 1500 ÷ 250 is the same as 150 ÷ 25.'),
        why: X('If we multiply the dividend and the divisor by the same number, the quotient does not change. So we multiply by 10 or 100 until the divisor is a whole number, and then divide.') },
      { do: X('Check the answer by multiplying: 6 glasses of 0.25 L each.'), target: 'j',
        act: async (K, o) => { K.lab.emit('check', { obj: o.j.id }); o.j.note(1); await tagAt(K, o.j.at('glass5'), '6 × 0.25 = 1.5', 2.6, 0, 0.03); }, ev: { type: 'check' },
        see: X('6 × 0.25 = 1.5. Quotient × divisor gives back the dividend, so 6 is right.') },
      { do: X('Now suppose each glass held 0.5 L. Put the glasses in pairs: how many 0.5 L glasses would the juice fill?'), target: 'j',
        act: async (K, o) => { o.j.pairs(true); K.lab.emit('group', { obj: o.j.id }); await tagAt(K, o.j.at('glass2'), '1.5 ÷ 0.5 = 15 ÷ 5 = 3', 2.8, 0, 0.03);
          await tagAt(K, o.j.at('glass3'), '1.5 ÷ 0.1 = 15 ÷ 1 = 15', 2.8, 0, 0.03); }, ev: { type: 'group' },
        see: X('Only 3 glasses of 0.5 L. The bigger the glass, the fewer glasses. With tiny cups of 0.1 L, the juice would fill 15.'),
        why: X('When we divide by a number less than 1, the quotient is more than the number we divide: 1.5 ÷ 0.25 = 6, and 6 is more than 1.5.') },
    ],
    eq: { word: 'Division with a decimal divisor', sym: '1.5 ÷ 0.25 = 150 ÷ 25 = 6' },
    result: { obs: X('The 1.5 L of juice filled exactly 6 glasses of 0.25 L and left 2 glasses empty. With 0.5 L glasses it would fill 3.'),
      concl: X('1.5 ÷ 0.25 = 6. To divide by a decimal, multiply the dividend and the divisor by the same power of 10 so the divisor becomes a whole number: 150 ÷ 25 = 6. Dividing by a number less than 1 gives a quotient bigger than the dividend.'),
      safety: X('Pour slowly over a tray and wipe up spills at once. Use clean glasses if you want to drink the juice afterwards.'),
      viva: [{ q: X('Textbooks 2.5 cm thick are put on a shelf 160 cm long. How many fit?'), a: X('160 ÷ 2.5 = 1600 ÷ 25 = 64 books.') },
        { q: X('Is 2.46 ÷ 0.15 the same as 246 ÷ 15?'), a: X('Yes. Both numbers were multiplied by 100, so the quotient is the same, 16.4.') },
        { q: X('Without dividing, say which is bigger: 3 ÷ 0.5 or 3 ÷ 5.'), a: X('3 ÷ 0.5 is bigger. Dividing by a number less than 1 gives more than 3; it is 6. 3 ÷ 5 is only 0.6.') }] },
  },
  // ------------------------------------------------------------------------------------------------ Class 10, Ch 8
  {
    id: 'm10_trig_triangles', subj: 'maths', cls: 10, ch: C10i, topic: 'geometry', title: X('Same angle, any size: sin 30° and cos 30° from three paper triangles'),
    aim: X('To lay three right triangles with the same 30° angle on top of each other, measure their sides with a ruler, and see that BC ÷ AB and AC ÷ AB are the same in all three.'),
    kind: X('Trigonometric ratios'),
    setup(K) { const t = K.add(K.MT20.trigTriangles(), 0, -0.56); return { t }; },
    steps: [
      { do: X('Take the three right triangles of card: small, medium and large. Each has a 30° angle. Lay them on top of each other with the 30° corners together at A.'), target: 't',
        act: async (K, o) => { o.t.reset(); await K.tween(3.2, (k) => o.t.place(k)); K.lab.emit('place', { obj: o.t.id }); await tagAt(K, o.t.at('A'), tl(K, W.same), 2.6, 0.02, 0.02); }, ev: { type: 'place' },
        see: X('The three triangles share the corner A and the side along the bottom. Their right angles C and their top corners B lie on two straight lines.') },
      { do: X('Measure the small triangle: the side BC opposite the 30° angle, and the hypotenuse AB.'), target: 't',
        act: async (K, o) => { await K.tween(1.6, (k) => o.t.measure(0, 'opp', k)); await tagAt(K, o.t.at('opp0'), 'BC = 5 cm', 2, 0.02, 0);
          await K.tween(1.6, (k) => o.t.measure(0, 'hyp', k)); await tagAt(K, o.t.at('hyp0'), 'AB = 10 cm', 2, 0, 0.02);
          o.t.show(0, 0); K.lab.emit('measure', { obj: o.t.id }); await tagAt(K, o.t.at('table'), '5 ÷ 10 = 0.5', 2, 0, 0.02); }, ev: { type: 'measure' },
        see: X('BC is 5 cm and AB is 10 cm. BC ÷ AB = 5 ÷ 10 = 0.5.') },
      { do: X('Measure BC and AB of the medium and the large triangle too.'), target: 't',
        act: async (K, o) => { for (const i of [1, 2]) { const h = [10, 20, 30][i];
          await K.tween(1.3, (k) => o.t.measure(i, 'opp', k)); await tagAt(K, o.t.at('opp' + i), `BC = ${h / 2} cm`, 1.6, 0.02, 0);
          await K.tween(1.3, (k) => o.t.measure(i, 'hyp', k)); await tagAt(K, o.t.at('hyp' + i), `AB = ${h} cm`, 1.6, 0, 0.02); o.t.show(i, 0); }
          K.lab.emit('measure', { obj: o.t.id }); }, ev: { type: 'measure' },
        see: X('10 ÷ 20 = 0.5 and 15 ÷ 30 = 0.5. The triangles are bigger, but BC ÷ AB is still 0.5.') },
      { do: X('Now measure the side AC next to the 30° angle in each triangle, and divide it by AB.'), target: 't',
        act: async (K, o) => { for (const i of [0, 1, 2]) { await K.tween(1.2, (k) => o.t.measure(i, 'adj', k)); await tagAt(K, o.t.at('adj' + i), `AC = ${[8.7, 17.3, 26][i]} cm`, 1.5, 0, 0.0); o.t.show(i, 1); }
          o.t.putAway(); K.lab.emit('measure', { obj: o.t.id }); await tagAt(K, o.t.at('table'), '≈ 0.87', 2, 0.06, 0.02); }, ev: { type: 'measure' },
        see: X('AC ÷ AB is about 0.87 in all three triangles: 8.7 ÷ 10, 17.3 ÷ 20 and 26 ÷ 30.') },
      { do: X('Give these ratios their names for the angle A = 30°.'), target: 't',
        act: async (K, o) => { K.lab.emit('name', { obj: o.t.id }); await tagAt(K, o.t.at('table'), 'sin 30° = BC ÷ AB = 1/2', 2.6, 0, 0.02);
          await tagAt(K, o.t.at('table'), 'cos 30° = AC ÷ AB ≈ 0.87', 2.6, 0, 0.02); await tagAt(K, o.t.at('table'), 'tan 30° = BC ÷ AC ≈ 0.58', 2.6, 0, 0.02); }, ev: { type: 'name' },
        see: X('Side opposite ÷ hypotenuse is sin A, side adjacent ÷ hypotenuse is cos A, and opposite ÷ adjacent is tan A. For 30°: sin 30° = ½, cos 30° is about 0.87 and tan 30° is about 0.58.'),
        why: X('The three triangles have the same angles, 30°, 60° and 90°, so they are similar and their sides are in the same ratio. That is why a trigonometric ratio depends only on the angle, not on the size of the triangle.') },
    ],
    eq: { word: 'Trigonometric ratios of 30°', sym: 'sin 30° = 5/10 = 10/20 = 15/30 = 1/2' },
    result: { obs: X('In the three triangles BC was 5, 10 and 15 cm and AB was 10, 20 and 30 cm. BC ÷ AB was 0.5 every time, and AC ÷ AB was about 0.87 every time.'),
      concl: X('For a fixed angle, the ratios of the sides of a right triangle do not depend on its size. For 30°, sin 30° = ½ and cos 30° is about 0.87, which is √3 ÷ 2.'),
      safety: X('Cut the card with scissors held away from your body, and keep the sharp corners away from your eyes.'),
      viva: [{ q: X('If the hypotenuse of a right triangle with a 30° angle is 14 cm, how long is the side opposite the 30° angle?'), a: X('sin 30° = ½, so the side is half of 14 cm, which is 7 cm.') },
        { q: X('Why are the three triangles similar?'), a: X('Each has a 90° angle and a 30° angle, so the third angle is 60° in every one. Triangles with equal angles are similar (AA similarity).') },
        { q: X('Can sin A ever be more than 1?'), a: X('No. The hypotenuse is the longest side, so the opposite side divided by the hypotenuse is always less than 1 for an acute angle.') }] },
  },
];
