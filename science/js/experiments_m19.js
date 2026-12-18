// Maths, batch 19: Class 8 three bottles of 600 mL of water poured into jars whose bases are 50, 100 and 150 cm²: the water
// stands 12, 6 and 4 cm high; base × height stays 600, so height is inversely proportional to base area (Ganita Prakash
// Part 2, Proportional Reasoning-2, inverse proportion); Class 8 a 2 × 2 frame on a month's calendar: the dates are
// a, a + 1, a + 7, a + 8, the sum is 4a + 16 and the diagonals have equal sums, so the sum alone tells us the dates
// (Ganita Prakash Part 2, Algebra Play, calendar grids).
import { DICT } from './exp_i18n.js';
import { DICT_M19 } from './exp_i18n_m19.js';
import './actions_phys.js';
Object.assign(DICT, DICT_M19);
const X = (en) => ({ en, ...(DICT[en] || {}) });
const N = (en, hi, hg) => ({ en, hi, hg: hg || en });
const V = (K, x, y, z) => new K.THREE.Vector3(x, y, z);
const tl = (K, x) => x[K.app.lang] || x.en;
const tagAt = (K, p, txt, sec = 2.4, dx = 0.05, dy = 0.05) => K.showTag(txt, p, V(K, dx, dy, 0), sec);
const C8r = N('Part 2 · Ch 3 · Proportional Reasoning-2', 'भाग 2 · अध्याय 3 · अनुपातिक तर्क-2', 'Part 2 · Ch 3 · Proportional reasoning-2');
const C8x = N('Part 2 · Ch 6 · Algebra Play', 'भाग 2 · अध्याय 6 · बीजगणित का खेल', 'Part 2 · Ch 6 · Algebra play');
// words shown in the 3D labels
const W = { same: X('Same water in each bottle'), half: X('Twice the base, half the height'), third: X('Three times the base, a third of the height'), hidden: X('Sum = 80. Where is the frame?') };
const pourStep = (i, doEn, seeEn, why) => ({
  do: X(doEn), target: 'j',
  act: async (K, o) => { await K.tween(4.4, (k) => o.j.pour(i, k)); K.lab.emit('pour', { obj: o.j.id }); o.j.show(i, 'h');
    await tagAt(K, o.j.at('jar' + i), `h = ${[12, 6, 4][i]} cm`, 2.6, 0.04, 0.0);
    if (i > 0) await tagAt(K, o.j.at('jar' + i), tl(K, i === 1 ? W.half : W.third), 2.8, 0.04, 0.03); },
  ev: { type: 'pour' }, see: X(seeEn), ...(why ? { why: X(why) } : {}),
});

export const EXPERIMENTS_M19 = [
  // ------------------------------------------------------------------------------------------------ Class 8, Part 2 Ch 3
  {
    id: 'm8_inverse_jars', subj: 'maths', cls: 8, ch: C8r, topic: 'numbers', title: X('Same water, wider jar: height and base area in inverse proportion'),
    aim: X('To pour the same amount of water, 600 mL, into jars whose bases are 50, 100 and 150 cm², measure how high the water stands, and see that the height is inversely proportional to the area of the base.'),
    kind: X('Inverse proportion'),
    setup(K) { const j = K.add(K.MT19.inverseJars(), 0, -0.56); return { j }; },
    steps: [
      { do: X('Look at the three bottles and the three empty jars. Each bottle has 600 mL of water. The bases of the jars A, B and C have areas of 50, 100 and 150 cm².'), target: 'j',
        act: async (K, o) => { o.j.reset(); tagAt(K, o.j.at('bottle1'), tl(K, W.same), 3, 0, 0.02); await tagAt(K, o.j.at('row2'), '50 : 100 : 150 = 1 : 2 : 3', 3, 0, 0.02); K.lab.emit('look', { obj: o.j.id }); }, ev: { type: 'look' },
        see: X('Jar B has twice the base of jar A, and jar C has three times the base of jar A.') },
      pourStep(0, 'Pour the first bottle into jar A and read the height of the water on the scale.',
        'In jar A, with a base of 50 cm², the water stands 12 cm high.'),
      pourStep(1, 'Pour the second bottle into jar B, whose base is twice as big, and read the height.',
        'In jar B the water stands only 6 cm high: twice the base, half the height.'),
      pourStep(2, 'Pour the third bottle into jar C, whose base is three times as big, and read the height.',
        'In jar C the water stands only 4 cm high: three times the base, one third of the height.'),
      { do: X('For each jar, multiply the area of the base by the height of the water.'), target: 'j',
        act: async (K, o) => { K.lab.emit('calc', { obj: o.j.id }); for (let i = 0; i < 3; i++) { o.j.show(i, 'p'); await tagAt(K, o.j.at('row' + i), [`50 × 12 = 600`, `100 × 6 = 600`, `150 × 4 = 600`][i], 1.8, 0, 0.02); } }, ev: { type: 'calc' },
        see: X('The product is 600 every time. Base area × height = 600 cm³, which is 600 mL, the water we poured.'),
        why: X('When one quantity becomes 2 or 3 times as big and the other becomes a half or a third, so that their product stays the same, the two quantities are in inverse proportion.') },
      { do: X('Predict: how high would the 600 mL stand in a jar whose base is 200 cm²?'), target: 'j',
        act: async (K, o) => { K.lab.emit('predict', { obj: o.j.id }); await tagAt(K, o.j.at('mid'), '200 × h = 600   →   h = 600 ÷ 200 = 3 cm', 3.6, 0, 0.0); }, ev: { type: 'predict' },
        see: X('Base area × height must still be 600, so the height is 600 ÷ 200 = 3 cm.') },
    ],
    eq: { word: 'Inverse proportion', sym: '50 × 12 = 100 × 6 = 150 × 4 = 600' },
    result: { obs: X('The same 600 mL of water stood 12 cm high on a base of 50 cm², 6 cm high on 100 cm² and 4 cm high on 150 cm².'),
      concl: X('For a fixed amount of water, the height is inversely proportional to the area of the base: base area × height stays the same, 600. When the base becomes 2 or 3 times as big, the height becomes a half or a third.'),
      safety: X('Pour slowly over the tray and wipe up any water on the floor at once, so nobody slips.'),
      viva: [{ q: X('Is the height of the water in direct or inverse proportion to the amount of water, if we use the same jar?'), a: X('Direct proportion. In the same jar, twice the water stands twice as high.') },
        { q: X('Four taps fill a tank in 6 hours. How long would 3 taps take?'), a: X('The number of taps and the time are in inverse proportion: 4 × 6 = 24, so 3 taps take 24 ÷ 3 = 8 hours.') },
        { q: X('If base area and height were in direct proportion, what would happen to the height in jar B?'), a: X('It would be 24 cm, twice the height in jar A. But we saw 6 cm, so they are not in direct proportion.') }] },
  },
  // ------------------------------------------------------------------------------------------------ Class 8, Part 2 Ch 6
  {
    id: 'm8_calendar_square', subj: 'maths', cls: 8, ch: C8x, topic: 'algebra', title: X('Calendar magic: the sum of four dates in a 2 × 2 square'),
    aim: X('To put a 2 × 2 frame on a calendar, add the four dates inside it, explain the pattern with algebra, and use it to find the dates from their sum alone.'),
    kind: X('Algebra with calendar grids'),
    setup(K) { const c = K.add(K.MT19.calendarGrid(), 0, -0.56); return { c }; },
    steps: [
      { do: X('Put the red frame on the calendar so that it covers a square of four dates.'), target: 'c',
        act: async (K, o) => { o.c.reset(); o.c.frameAt(8); await K.tween(1, (k) => o.c.lift(k)); K.lab.emit('place', { obj: o.c.id }); await tagAt(K, o.c.at('frame'), '8, 9, 15, 16', 2.6, 0, 0.02); }, ev: { type: 'place' },
        see: X('The frame covers 8 and 9, and below them 15 and 16.') },
      { do: X('Add the four dates. Then add the two dates on each diagonal.'), target: 'c',
        act: async (K, o) => { K.lab.emit('calc', { obj: o.c.id }); await tagAt(K, o.c.at('sum'), '8 + 9 + 15 + 16 = 48', 2.6, 0, 0.02);
          await tagAt(K, o.c.at('sum'), '8 + 16 = 24,   9 + 15 = 24', 2.6, 0, 0.02); }, ev: { type: 'calc' },
        see: X('The four dates add up to 48. Both diagonals add up to 24, the same.') },
      { do: X('Slide the frame to another square and add again.'), target: 'c',
        act: async (K, o) => { o.c.lift(0); await K.tween(1.8, (k) => o.c.moveFrame(8, 20, k)); await K.tween(0.8, (k) => o.c.lift(k)); K.lab.emit('move', { obj: o.c.id });
          await tagAt(K, o.c.at('sum'), '20 + 21 + 27 + 28 = 96', 2.6, 0, 0.02); await tagAt(K, o.c.at('sum'), '20 + 28 = 48,   21 + 27 = 48', 2.4, 0, 0.02); }, ev: { type: 'move' },
        see: X('Now the sum is 96, and again both diagonals have the same sum, 48. Is this always true?') },
      { do: X('Call the top-left date a. Write the other three dates in terms of a.'), target: 'c',
        act: async (K, o) => { o.c.notes(true); K.lab.emit('label', { obj: o.c.id }); await tagAt(K, o.c.at('tr'), '+1', 1.6, 0.02, 0.02); await tagAt(K, o.c.at('bl'), '+7', 1.6, -0.03, 0.02); }, ev: { type: 'label' },
        see: X('The date to the right of a is a + 1. The date below a is a + 7, because a week has 7 days. The last one is a + 8.') },
      { do: X('Add a, a + 1, a + 7 and a + 8, and add the diagonals.'), target: 'c',
        act: async (K, o) => { K.lab.emit('calc', { obj: o.c.id }); await tagAt(K, o.c.at('sum'), 'a + (a + 1) + (a + 7) + (a + 8) = 4a + 16', 3, 0, 0.02);
          await tagAt(K, o.c.at('sum'), 'a + (a + 8) = (a + 1) + (a + 7) = 2a + 8', 3, 0, 0.02); }, ev: { type: 'calc' },
        see: X('The sum is always 4a + 16, and both diagonals always add up to 2a + 8. For a = 20: 4 × 20 + 16 = 96.'),
        why: X('Algebra lets us check every square of the calendar at once: whatever the date a is, the four dates add up to 4a + 16.') },
      { do: X('Your friend hides the frame and tells you only the sum: 80. Find the four dates.'), target: 'c',
        act: async (K, o) => { o.c.notes(false); o.c.lift(0); o.c.hide(); await tagAt(K, o.c.at('mid'), tl(K, W.hidden), 2.6, 0, 0.02);
          await tagAt(K, o.c.at('mid'), '4a + 16 = 80   →   4a = 64   →   a = 16', 3, 0, 0.02);
          o.c.frameAt(16); await K.tween(0.8, (k) => o.c.lift(k)); K.lab.emit('solve', { obj: o.c.id });
          await tagAt(K, o.c.at('sum'), '16 + 17 + 23 + 24 = 80', 2.8, 0, 0.02); }, ev: { type: 'solve' },
        see: X('a = 16, so the dates are 16, 17, 23 and 24. They add up to 80, just as your friend said.') },
    ],
    eq: { word: 'Sum of a 2 × 2 square of dates', sym: 'a + (a + 1) + (a + 7) + (a + 8) = 4a + 16' },
    result: { obs: X('The squares 8, 9, 15, 16 and 20, 21, 27, 28 added up to 48 and 96. In each, the two diagonals had the same sum.'),
      concl: X('In any 2 × 2 square of a calendar the dates are a, a + 1, a + 7 and a + 8. Their sum is 4a + 16 and each diagonal adds up to 2a + 8. So from the sum we can find a, and then all four dates.'),
      safety: X('No special care is needed. Use an old calendar or draw one, so you do not spoil the family calendar.'),
      viva: [{ q: X('Can four dates in a 2 × 2 square add up to 50?'), a: X('No. 4a + 16 = 50 gives a = 8.5, which is not a whole number, so no square has the sum 50.') },
        { q: X('Is the sum of a 2 × 2 square always a multiple of 4?'), a: X('Yes. 4a + 16 = 4 × (a + 4), so it is always 4 times a whole number.') },
        { q: X('For a 3 × 3 square with the middle date m, what is the sum of the nine dates?'), a: X('9m. The dates pair up around the middle: m − 8 with m + 8, m − 7 with m + 7, and so on, and each pair adds up to 2m.') }] },
  },
];
