// Maths, batch 12: Class 9 a paper quadrilateral whose side midpoints are found by folding and joined, giving a
// parallelogram whose sides are parallel to the diagonals and half of them (Quadrilaterals); Class 9 the peel of an
// orange of radius 4 cm laid in circles of the same radius, filling exactly four of them, so the surface of a sphere
// is 4πr² (Math of Space: Surface Area and Volume). Both chapters are in Ganita Manjari Part 2 (2026–27).
import { DICT } from './exp_i18n.js';
import { DICT_M12 } from './exp_i18n_m12.js';
import './actions_phys.js';
Object.assign(DICT, DICT_M12);
const X = (en) => ({ en, ...(DICT[en] || {}) });
const N = (en, hi, hg) => ({ en, hi, hg: hg || en });
const V = (K, x, y, z) => new K.THREE.Vector3(x, y, z);
const tl = (K, x) => x[K.app.lang] || x.en;
const tagAt = (K, p, txt, sec = 2.4, dx = 0.05, dy = 0.05) => K.showTag(txt, p, V(K, dx, dy, 0), sec);
const C9q = N('Ch 12 · Quadrilaterals', 'अध्याय 12 · चतुर्भुज', 'Ch 12 · Quadrilaterals (chaturbhuj)');
const C9s = N('Ch 14 · Math of Space: Surface Area and Volume', 'अध्याय 14 · स्थान का गणित: पृष्ठीय क्षेत्रफल और आयतन', 'Ch 14 · Math of Space: surface area aur volume');
// words shown in the 3D labels
const W = {
  par: X('PQ ∥ SR and PQ = SR'), par2: X('QR ∥ PS and QR = PS'), pgram: X('PQRS is a parallelogram'),
  diam: X('Diameter = 8 cm'), rad: X('r = 4 cm'), circle: X('Area of each circle = πr²'), full: X('Full!'), four: X('Peel = 4 circles'),
};

export const EXPERIMENTS_M12 = [
  // ------------------------------------------------------------------------------------------------ Class 9, Ch 12
  {
    id: 'm9_midpoint_quad', subj: 'maths', cls: 9, ch: C9q, topic: 'geometry', title: X('Joining the midpoints of a quadrilateral'),
    aim: X('To find the midpoints of the sides of any quadrilateral by folding, join them in order, and check that they always make a parallelogram.'),
    kind: X('Mid-point theorem'),
    setup(K) { const q = K.add(K.MT12.midQuad(), 0, -0.56); q.camView = { p: V(K, 0.0, 0.36, 0.3), t: V(K, 0.0, 0, 0.05) }; return { q }; },
    steps: [
      { do: X('Cut out any quadrilateral ABCD from a sheet of paper. Do not make it a special one: no equal or parallel sides.'), target: 'q',
        act: async (K, o) => { o.q.reset(); await tagAt(K, o.q.at('top'), 'ABCD', 2.6, 0, 0.0); K.lab.emit('look', { obj: o.q.id }); }, ev: { type: 'look' },
        see: X('ABCD is an ordinary quadrilateral. Its four sides have different lengths.') },
      { do: X('Fold side AB so that A falls exactly on B, and press only at the edge. The crease marks the midpoint P of AB.'), target: 'q',
        act: async (K, o) => { await K.tween(1.8, (k) => o.q.mark(0, k)); K.lab.emit('fold', { obj: o.q.id }); await tagAt(K, o.q.at('P'), 'AP = PB', 2.6, 0.0, 0.02); }, ev: { type: 'fold' },
        see: X('When A lies on B, the crease is exactly halfway between them, so AP = PB.') },
      { do: X('In the same way, fold to find the midpoint Q of BC, R of CD and S of DA.'), target: 'q',
        act: async (K, o) => { for (let i = 1; i < 4; i++) await K.tween(1.4, (k) => o.q.mark(i, k)); K.lab.emit('fold', { obj: o.q.id }); await K.sleep(0.6); }, ev: { type: 'fold' },
        see: X('Each side now has its midpoint marked: P, Q, R and S.') },
      { do: X('Join the midpoints in order with a ruler: P to Q, Q to R, R to S and S to P.'), target: 'q',
        act: async (K, o) => { for (let i = 0; i < 4; i++) await K.tween(1.0, (k) => o.q.join(i, k)); K.lab.emit('draw', { obj: o.q.id }); await tagAt(K, o.q.at('centre'), 'PQRS', 2.6, 0, 0.0); }, ev: { type: 'draw' },
        see: X('Inside ABCD there is a new quadrilateral PQRS. It looks like a parallelogram, even though ABCD is not a special shape.') },
      { do: X('Trace PQ on tracing paper. Slide the tracing, without turning it, until P lies on S.'), target: 'q',
        act: async (K, o) => { await K.tween(2.4, (k) => o.q.slide(0, k)); K.lab.emit('slide', { obj: o.q.id }); await tagAt(K, o.q.at('SR'), tl(K, W.par), 3.2, 0.0, 0.03); }, ev: { type: 'slide' },
        see: X('The traced PQ falls exactly on SR. So PQ and SR are equal, and since the tracing was not turned, they are also parallel.') },
      { do: X('Now trace QR and slide it, without turning, until Q lies on P.'), target: 'q',
        act: async (K, o) => { await K.tween(2.4, (k) => o.q.slide(1, k)); K.lab.emit('slide', { obj: o.q.id }); await tagAt(K, o.q.at('PS'), tl(K, W.par2), 3.0, -0.02, 0.03); await tagAt(K, o.q.at('top'), tl(K, W.pgram), 3.0, 0, 0.0); }, ev: { type: 'slide' },
        see: X('QR also falls exactly on PS. Both pairs of opposite sides are equal and parallel, so PQRS is a parallelogram.') },
      { do: X('Draw the diagonal AC and measure it, and measure PQ.'), target: 'q',
        act: async (K, o) => { await K.tween(1.6, (k) => o.q.diagonal(k)); K.lab.emit('measure', { obj: o.q.id }); await tagAt(K, o.q.at('AC'), 'AC = 20 cm', 2.6, 0.0, 0.02); await tagAt(K, o.q.at('PQ'), 'PQ = 10 cm', 3.0, 0.03, 0.02); }, ev: { type: 'measure' },
        see: X('AC is 20 cm and PQ is 10 cm. PQ and SR both run parallel to AC and are half as long.'),
        why: X('In triangle ABC, P and Q are the midpoints of two sides, so PQ is parallel to AC and half of it. This is the mid-point theorem. In triangle ADC, S and R do the same, so PQ and SR are equal and parallel.') },
    ],
    eq: { word: 'Mid-point theorem', sym: 'PQ ∥ AC,  PQ = ½ AC = SR' },
    result: { obs: X('The midpoints P, Q, R and S of the sides of quadrilateral ABCD, joined in order, made PQRS. A tracing of PQ fitted exactly on SR, and a tracing of QR on PS. AC measured 20 cm and PQ 10 cm.'),
      concl: X('The figure formed by joining the midpoints of the sides of any quadrilateral, in order, is a parallelogram. Each of its sides is parallel to a diagonal of the quadrilateral and half as long, by the mid-point theorem.'),
      safety: X('Use safety scissors to cut the paper, and keep the ruler edge away from your fingers.'),
      viva: [{ q: X('What do you get when you join the midpoints of the sides of any quadrilateral in order?'), a: X('A parallelogram.') },
        { q: X('If the diagonal AC is 16 cm long, how long is PQ?'), a: X('Half of it: 8 cm.') },
        { q: X('What does the mid-point theorem say?'), a: X('The line joining the midpoints of two sides of a triangle is parallel to the third side and half of it.') }] },
  },
  // ------------------------------------------------------------------------------------------------ Class 9, Ch 14
  {
    id: 'm9_orange_peel', subj: 'maths', cls: 9, ch: C9s, topic: 'mensuration', title: X('Orange peel: the surface area of a sphere'),
    aim: X('To peel an orange, lay the peel in circles of the same radius as the orange, and find that the surface area of a sphere is 4πr².'),
    kind: X('Surface area of a sphere'),
    setup(K) { const op = K.add(K.MT12.orangePeel(), 0, -0.56); op.camView = { p: V(K, 0.0, 0.42, 0.36), t: V(K, -0.01, 0.01, 0.0) }; return { op }; },
    steps: [
      { do: X('Hold the orange between two wooden blocks on a ruler and read its diameter.'), target: 'op',
        act: async (K, o) => { o.op.reset(); await K.tween(1.8, (k) => o.op.measure(k)); K.lab.emit('measure', { obj: o.op.id }); await tagAt(K, o.op.at('ruler'), tl(K, W.diam), 2.4, 0.0, 0.03); await tagAt(K, o.op.at('orange'), tl(K, W.rad), 2.6, 0.0, 0.0); }, ev: { type: 'measure' },
        see: X('The blocks are 8 cm apart, so the diameter of the orange is 8 cm and its radius r is 4 cm.') },
      { do: X('On a sheet of paper, draw four circles, each with radius 4 cm, the same as the orange.'), target: 'op',
        act: async (K, o) => { o.op.measure(0); for (let i = 0; i < 4; i++) await K.tween(1.0, (k) => o.op.draw(i, k)); K.lab.emit('draw', { obj: o.op.id }); await tagAt(K, o.op.at('sheet'), tl(K, W.circle), 3.0, 0.0, 0.02); }, ev: { type: 'draw' },
        see: X('Four equal circles, each with the same radius as the orange. The area of each circle is πr².') },
      { do: X('Peel the orange carefully, in small pieces, without tearing or stretching the peel.'), target: 'op',
        act: async (K, o) => { await K.tween(2.0, (k) => o.op.peel(k)); K.lab.emit('peel', { obj: o.op.id }); await K.sleep(0.8); }, ev: { type: 'peel' },
        see: X('The peel comes away as a thin skin. Together, the pieces covered the whole surface of the orange.') },
      { do: X('Lay the pieces of peel flat inside the first circle, fitting them closely, until the circle is full.'), target: 'op',
        act: async (K, o) => { await K.tween(2.4, (k) => o.op.fill(0, k)); K.lab.emit('fill', { obj: o.op.id }); await tagAt(K, o.op.at('c0'), tl(K, W.full), 1.8, 0.0, 0.02); }, ev: { type: 'fill' },
        see: X('One circle is full, and much of the peel is still left on the orange.') },
      { do: X('Go on filling the second, third and fourth circles with the rest of the peel.'), target: 'op',
        act: async (K, o) => { for (let c = 1; c < 4; c++) await K.tween(2.0, (k) => o.op.fill(c, k)); K.lab.emit('fill', { obj: o.op.id }); await tagAt(K, o.op.at('right'), tl(K, W.four), 3.0, 0.0, 0.03); }, ev: { type: 'fill' },
        see: X('The peel fills exactly four circles. Nothing is left over and no circle is left empty.'),
        why: X('The peel is the curved surface of the sphere. It covers 4 circles of the same radius, so its area is 4 × πr².') },
      { do: X('Work out the surface area of the orange.'), target: 'op',
        act: async (K, o) => { const p = o.op.at('right'); await tagAt(K, p, 'S = 4πr²', 2.0, 0, 0.03); await tagAt(K, p, '4 × 3.14 × 4 × 4', 2.0, 0, 0.03); await tagAt(K, p, '≈ 201 cm²', 2.6, 0, 0.03); K.lab.emit('write', { obj: o.op.id }); }, ev: { type: 'write' },
        see: X('The surface area of the orange is 4πr² = 4 × 3.14 × 4 × 4, which is about 201 cm².') },
    ],
    eq: { word: 'Surface area of a sphere', sym: 'S = 4πr²' },
    result: { obs: X('The orange had a diameter of 8 cm and a radius of 4 cm. Its peel filled exactly four circles of radius 4 cm.'),
      concl: X('The surface area of a sphere is four times the area of a circle of the same radius: S = 4πr². For an orange of radius 4 cm, it is about 201 cm².'),
      safety: X('Peel the orange with your fingers, not a knife, and wash your hands afterwards. Do not eat food used in the lab.'),
      viva: [{ q: X('How many circles of the same radius does the peel of an orange fill?'), a: X('Four.') },
        { q: X('What is the surface area of a ball of radius 7 cm? Take π = 22/7.'), a: X('4 × 22/7 × 7 × 7 = 616 cm².') },
        { q: X('What happens to the surface area of a sphere when its radius is doubled?'), a: X('It becomes 4 times as much, because it depends on r².') }] },
  },
];
