// Maths, batch 18: Class 9 a bowl of 500 mL of jaggery water at 10% and a glass of 200 mL at 20% poured together:
// the mixture is about 12.9%, not 15%, because the bowl gives more liquid; the number line shows it as a weighted mean
// (Ganita Manjari, How Quantities Combine: Understanding Data); Class 10 a bulb 30 cm above the table, a cardboard
// quadrilateral held parallel to the table and the outline of its shadow: equal angles, sides in the same ratio, so the
// shadow is similar to the cardboard (rationalised NCERT, Triangles, Activity 1).
import { DICT } from './exp_i18n.js';
import { DICT_M18 } from './exp_i18n_m18.js';
import './actions_phys.js';
Object.assign(DICT, DICT_M18);
const X = (en) => ({ en, ...(DICT[en] || {}) });
const N = (en, hi, hg) => ({ en, hi, hg: hg || en });
const V = (K, x, y, z) => new K.THREE.Vector3(x, y, z);
const tl = (K, x) => x[K.app.lang] || x.en;
const tagAt = (K, p, txt, sec = 2.4, dx = 0.05, dy = 0.05) => K.showTag(txt, p, V(K, dx, dy, 0), sec);
const C9 = N('Ch 10 · How Quantities Combine: Understanding Data', 'अध्याय 10 · मात्राएँ कैसे मिलती हैं: आँकड़ों को समझना', 'Ch 10 · Quantities kaise milti hain: data ko samajhna');
const C10 = N('Ch 6 · Triangles', 'अध्याय 6 · त्रिभुज', 'Ch 6 · Triangles (tribhuj)');
// words shown in the 3D labels
const W = {
  bowl: X('50 g of jaggery'), glass: X('40 g of jaggery'), guess: X('Mixture: 15%?'),
  same: X('Same colour as the bowl'), lit: X('The bulb is on'),
};
const ANG = ['A', 'B', 'C', 'D'];

export const EXPERIMENTS_M18 = [
  // ------------------------------------------------------------------------------------------------ Class 9, Ch 10
  {
    id: 'm9_jaggery_mix', subj: 'maths', cls: 9, ch: C9, topic: 'data', title: X('Mixing two jaggery drinks: is the mixture the average?'),
    aim: X('To pour 500 mL of jaggery water at 10% and 200 mL of jaggery water at 20% into one jug, find how strong the mixture is, and see why it is not simply the average of 10% and 20%.'),
    kind: X('Mixtures and the weighted mean'),
    setup(K) { const j = K.add(K.MT18.jaggeryMix(), 0, -0.56); return { j }; },
    steps: [
      { do: X('Look at the bowl and the glass. The bowl has 500 mL of jaggery water at 10%, which means 10 g of jaggery in every 100 mL. The glass has 200 mL at 20%.'), target: 'j',
        act: async (K, o) => { o.j.reset(); tagAt(K, o.j.at('bowl'), tl(K, W.bowl), 3.2, 0, 0.0); await tagAt(K, o.j.at('glass'), tl(K, W.glass), 3.2, 0.02, 0.02); K.lab.emit('look', { obj: o.j.id }); }, ev: { type: 'look' },
        see: X('The bowl has 5 × 10 = 50 g of jaggery and the glass has 2 × 20 = 40 g. The glass is darker because it is stronger.') },
      { do: X('Before mixing, guess: will the mixture be 15%, more than 15% or less than 15%?'), target: 'j',
        act: async (K, o) => { o.j.marker('avg', 15); K.lab.emit('guess', { obj: o.j.id }); await tagAt(K, o.j.at('c15'), tl(K, W.guess), 3.4, 0, 0.02); }, ev: { type: 'guess' },
        see: X('15% is the plain average of 10% and 20%, halfway between them on the number line. But the bowl and the glass do not hold the same amount.') },
      { do: X('Pour all the jaggery water from the bowl into the measuring jug.'), target: 'j',
        act: async (K, o) => { await K.tween(4.2, (k) => o.j.pour('bowl', k)); K.lab.emit('pour', { obj: o.j.id }); tagAt(K, o.j.at('jugside'), '500 mL', 3, 0.02, 0.0); await tagAt(K, o.j.at('jug'), tl(K, W.same), 3, 0, 0.02); }, ev: { type: 'pour' },
        see: X('The jug shows 500 mL. It has 50 g of jaggery, so it is still 10%.') },
      { do: X('Now pour the glass of 20% jaggery water into the same jug and stir.'), target: 'j',
        act: async (K, o) => { await K.tween(3.6, (k) => o.j.pour('glass', k)); K.lab.emit('pour', { obj: o.j.id }); await tagAt(K, o.j.at('jugside'), '700 mL', 3.2, 0.02, 0.0); }, ev: { type: 'pour' },
        see: X('The jug shows 700 mL. The colour is between the two, but much closer to the light colour of the bowl than to the dark glass.') },
      { do: X('Work out the concentration of the mixture: the jaggery in it divided by the total amount of liquid.'), target: 'j',
        act: async (K, o) => { K.lab.emit('calc', { obj: o.j.id }); const p = o.j.at('jug');
          await tagAt(K, p, '50 g + 40 g = 90 g', 2.2, 0, 0.02); await tagAt(K, p, '500 mL + 200 mL = 700 mL', 2.2, 0, 0.02);
          o.j.marker('mix', 90 / 7); await tagAt(K, p, '90 ÷ 700 ≈ 0.129 = 12.9%', 3, 0, 0.02); }, ev: { type: 'calc' },
        see: X('The mixture is about 12.9%. That is less than 15%, nearer to 10%.') },
      { do: X('Show each 100 mL as a block on the number line: 5 blocks at 10% for the bowl, 2 blocks at 20% for the glass.'), target: 'j',
        act: async (K, o) => { await K.tween(2.6, (k) => o.j.blocks(k)); K.lab.emit('balance', { obj: o.j.id });
          await tagAt(K, o.j.at('mix'), '(10 × 500 + 20 × 200) ÷ 700 ≈ 12.9', 3.6, 0, 0.03); }, ev: { type: 'balance' },
        see: X('The red mark at 12.9% is the balance point of the blocks. Five blocks pull it towards 10% and only two pull it towards 20%.'),
        why: X('This is a weighted mean: each concentration is multiplied by its amount, the products are added, and the sum is divided by the total amount. The plain average 15% would be right only if we mixed equal amounts.') },
    ],
    eq: { word: 'Weighted mean', sym: '(10 × 500 + 20 × 200) ÷ (500 + 200) = 9000 ÷ 700 ≈ 12.9%' },
    result: { obs: X('500 mL at 10% and 200 mL at 20% gave 700 mL of jaggery water with 90 g of jaggery. Its colour was closer to the bowl\'s colour.'),
      concl: X('The concentration of a mixture is the total jaggery divided by the total liquid, here about 12.9%. It is the weighted mean of 10% and 20%, with the amounts as weights, so it lies nearer to the concentration of the larger amount.'),
      safety: X('Use clean vessels and clean water if you want to drink it, and wipe up any spills at once.'),
      viva: [{ q: X('When would the mixture be exactly 15%?'), a: X('When equal amounts are mixed, for example 200 mL at 10% and 200 mL at 20%.') },
        { q: X('Can a mixture of 10% and 20% drinks ever be 25%?'), a: X('No. The mixture is always between the two concentrations, because it is a weighted mean of them.') },
        { q: X('Section A has 30 students with an average of 72 marks and section B has 25 students with an average of 76. Is the average of all 55 students 74?'), a: X('No. It is (72 × 30 + 76 × 25) ÷ 55 ≈ 73.8, nearer to 72 because section A is larger.') }] },
  },
  // ------------------------------------------------------------------------------------------------ Class 10, Ch 6
  {
    id: 'm10_bulb_shadow', subj: 'maths', cls: 10, ch: C10, topic: 'geometry', title: X('The shadow of a cardboard quadrilateral: similar figures'),
    aim: X('To hold a cardboard quadrilateral ABCD parallel to the table below a lighted bulb, mark its shadow A′B′C′D′, and check that the two have equal angles and sides in the same ratio.'),
    kind: X('Similar figures'),
    setup(K) { const s = K.add(K.MT18.bulbShadow(), 0, -0.56); return { s }; },
    steps: [
      { do: X('A bulb hangs 30 cm above a sheet of white paper on the table. A clamp holds a cardboard quadrilateral ABCD flat, parallel to the table, 15 cm above it, right under the bulb.'), target: 's',
        act: async (K, o) => { o.s.reset(); tagAt(K, o.s.at('bulb'), '30 cm', 3, 0.03, 0.0); await tagAt(K, o.s.at('card'), '15 cm', 3, 0.03, 0.0); K.lab.emit('look', { obj: o.s.id }); }, ev: { type: 'look' },
        see: X('The cardboard is halfway between the bulb and the table.') },
      { do: X('Switch on the bulb and draw the outline of the shadow on the paper with a pencil. Name its corners A′, B′, C′ and D′.'), target: 's',
        act: async (K, o) => { await K.tween(1.4, (k) => o.s.light(k)); await K.sleep(0.6); o.s.mark(true); K.lab.emit('light', { obj: o.s.id }); await tagAt(K, o.s.at("C'"), tl(K, W.lit), 2.6, 0.03, 0.02); }, ev: { type: 'light' },
        see: X('The shadow A′B′C′D′ has the same shape as the cardboard, but it is bigger.') },
      { do: X('Stretch a thread from the bulb through each corner of the cardboard down to the paper.'), target: 's',
        act: async (K, o) => { o.s.rays(true); K.lab.emit('look', { obj: o.s.id }); await tagAt(K, o.s.at("A'"), 'A → A′', 2.6, -0.03, 0.02); }, ev: { type: 'look' },
        see: X('Each thread passes through a corner of the cardboard and ends at the matching corner of the shadow: A goes to A′, B to B′, and so on.'),
        why: X('Light travels in straight lines, so the shadow of each corner is on the straight line from the bulb through that corner.') },
      { do: X('Measure the angles of the cardboard and of the shadow with a protractor.'), target: 's',
        act: async (K, o) => { o.s.rays(false); K.lab.emit('measure', { obj: o.s.id });
          for (let i = 0; i < 4; i++) await tagAt(K, o.s.at(ANG[i] + '\''), `∠${ANG[i]} = ∠${ANG[i]}′ = ${o.s.angle(i)}°`, 1.7, i % 3 ? 0.03 : -0.03, 0.02); }, ev: { type: 'measure' },
        see: X('Each angle of the shadow is equal to the matching angle of the cardboard.') },
      { do: X('Measure the sides of the cardboard and of the shadow with a ruler, and divide each side of the shadow by the matching side of the cardboard.'), target: 's',
        act: async (K, o) => { K.lab.emit('measure', { obj: o.s.id });
          for (let i = 0; i < 4; i++) { const a = ANG[i], b = ANG[(i + 1) % 4], s = o.s.side(i);
            await tagAt(K, o.s.at(a + b + 'x'), `${a}′${b}′ ÷ ${a}${b} = ${Math.round(s * 20) / 10} ÷ ${s} = 2`, 1.9, 0, 0.02); } }, ev: { type: 'measure' },
        see: X('Every side of the shadow is twice the matching side of the cardboard. The sides are in the same ratio, 2.'),
        why: X('Equal angles and sides in the same ratio together make the two quadrilaterals similar. We write ABCD ∼ A′B′C′D′.') },
      { do: X('Lower the cardboard to 10 cm above the table and look at the shadow again.'), target: 's',
        act: async (K, o) => { o.s.mark(false); await K.tween(2.6, (k) => o.s.setH(0.15 - 0.05 * k)); K.lab.emit('move', { obj: o.s.id });
          tagAt(K, o.s.at('card'), '10 cm', 3, 0.03, 0.0); await tagAt(K, o.s.at("A'B'x"), 'A′B′ ÷ AB = 12 ÷ 8 = 1.5', 3.2, 0, 0.02); }, ev: { type: 'move' },
        see: X('The shadow is smaller now, but it still has the same shape. Each side of the shadow is now 1.5 times the matching side of the cardboard.'),
        why: X('The ratio is the height of the bulb divided by the distance from the bulb to the cardboard: 30 ÷ 15 = 2 before, and 30 ÷ 20 = 1.5 now.') },
    ],
    eq: { word: 'Similar quadrilaterals', sym: '∠A = ∠A′, ∠B = ∠B′, ∠C = ∠C′, ∠D = ∠D′;   A′B′ ÷ AB = B′C′ ÷ BC = C′D′ ÷ CD = D′A′ ÷ DA' },
    result: { obs: X('With the cardboard 15 cm below a bulb 30 cm above the table, every angle of the shadow equalled the matching angle of the cardboard, and every side of the shadow was twice as long. Lower down, the ratio became 1.5.'),
      concl: X('The shadow A′B′C′D′ is similar to the cardboard ABCD: their matching angles are equal and their matching sides are in the same ratio. Similar figures have the same shape, but not always the same size.'),
      safety: X('Do not touch a bulb that has been on for a while: it gets hot. Keep the wire away from water.'),
      viva: [{ q: X('Are a square and a rectangle similar? Their angles are all 90°.'), a: X('No, unless the rectangle is also a square. Their angles are equal, but their sides are not in the same ratio. For quadrilaterals, equal angles are not enough.') },
        { q: X('Are any two circles similar?'), a: X('Yes. All circles have the same shape, so any two circles are similar.') },
        { q: X('Where must the cardboard be held for the shadow to be three times as big?'), a: X('At 20 cm above the table, so that it is 10 cm from the bulb: 30 ÷ 10 = 3.') }] },
  },
];
