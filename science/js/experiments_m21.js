// Maths, batch 21: Class 6 a pictograph of how 80 children come to school (walk 30, bus 25, cycle 15, car 10) built
// on a chart with picture cards: with the key "1 picture = 5 children" the rows need 6, 5, 3 and 2 cards; with
// "1 picture = 10 children" they need 3, 2½, 1½ and 1, so two cards are cut in half (Ganita Prakash, Data Handling and
// Presentation: pictographs and their scale); Class 10 the family sizes of 20 households on numbered blocks sorted into
// towers over the class intervals 1–3, 3–5, …, 9–11: the tallest tower is the modal class 3–5, and
// mode = l + (f1 − f0) ÷ (2f1 − f0 − f2) × h = 3 + 1/7 × 2 ≈ 3.29 (NCERT Class 10, Statistics: mode of grouped data).
import { DICT } from './exp_i18n.js';
import { DICT_M21 } from './exp_i18n_m21.js';
import './actions_phys.js';
Object.assign(DICT, DICT_M21);
const X = (en) => ({ en, ...(DICT[en] || {}) });
const N = (en, hi, hg) => ({ en, hi, hg: hg || en });
const V = (K, x, y, z) => new K.THREE.Vector3(x, y, z);
const tl = (K, x) => x[K.app.lang] || x.en;
const tagAt = (K, p, txt, sec = 2.4, dx = 0.05, dy = 0.05) => K.showTag(txt, p, V(K, dx, dy, 0), sec);
const C6d = N('Ch 4 · Data Handling and Presentation', 'अध्याय 4 · आँकड़ों का प्रबंधन और प्रस्तुतीकरण', 'Ch 4 · Data handling aur presentation');
const C10s = N('Ch 13 · Statistics', 'अध्याय 13 · सांख्यिकी', 'Ch 13 · Statistics');
// words shown on the chart and in the 3D labels
const W = {
  walk: X('Walk'), bus: X('Bus'), cycle: X('Cycle'), car: X('Car'), children: X('children'),
  key: X('Key'), survey: X('Survey: 80 children'), more: X('4 pictures more = 20 children more'), half: X('Half a picture = 5 children'),
  modal: X('Modal class'), mode: X('Mode'), sorted: X('20 households'),
};

export const EXPERIMENTS_M21 = [
  // ------------------------------------------------------------------------------------------------ Class 6, Ch 4
  {
    id: 'm6_pictograph_key', subj: 'maths', cls: 6, ch: C6d, topic: 'data', title: X('A pictograph with a key: one picture for 5 children, then for 10'),
    aim: X('To show how 80 children come to school as a pictograph with picture cards, read it, and see what changes when one picture stands for 10 children instead of 5.'),
    kind: X('Pictographs and their key'),
    setup(K) {
      const p = K.add(K.MT21.pictograph(), 0, -0.56);
      p.words = () => [tl(K, W.walk), tl(K, W.bus), tl(K, W.cycle), tl(K, W.car), tl(K, W.children)]; p.relabel();
      return { p };
    },
    steps: [
      { do: X('Read the survey card. 80 children told us how they come to school: 30 walk, 25 come by bus, 15 by cycle and 10 by car.'), target: 'p',
        act: async (K, o) => { o.p.reset(); K.lab.emit('look', { obj: o.p.id }); await tagAt(K, o.p.at('table'), tl(K, W.survey), 2.8, 0, 0.02); }, ev: { type: 'look' },
        see: X('Drawing 80 small pictures, one for each child, would take a long time and the chart would be crowded.') },
      { do: X('Choose a key for the chart: one picture card stands for 5 children.'), target: 'p',
        act: async (K, o) => { o.p.keyMark(true); K.lab.emit('key', { obj: o.p.id }); await tagAt(K, o.p.at('key'), `${tl(K, W.key)}: 1 = 5`, 2.6, 0, 0.02); o.p.keyMark(false); }, ev: { type: 'key' },
        see: X('The key is written at the top of the chart. Anyone who reads the pictograph needs the key to know what one picture means.') },
      { do: X('30 children walk. Put picture cards in the Walk row: one card for every 5 children.'), target: 'p',
        act: async (K, o) => { await K.tween(3.6, (k) => o.p.layRow(0, k)); K.lab.emit('place', { obj: o.p.id }); await tagAt(K, o.p.at('row0'), '30 ÷ 5 = 6', 2.4, 0.02, 0.01); }, ev: { type: 'place' },
        see: X('30 ÷ 5 = 6, so the Walk row has 6 picture cards.') },
      { do: X('Now fill the other rows: Bus 25, Cycle 15 and Car 10 children.'), target: 'p',
        act: async (K, o) => { for (const r of [1, 2, 3]) { await K.tween(r === 1 ? 3 : 2, (k) => o.p.layRow(r, k)); tagAt(K, o.p.at('row' + r), `${[30, 25, 15, 10][r]} ÷ 5 = ${[6, 5, 3, 2][r]}`, 1.8, 0.02, 0.01); }
          K.lab.emit('place', { obj: o.p.id }); await K.sleep(1.4); }, ev: { type: 'place' },
        see: X('The Bus row has 5 cards, the Cycle row 3 and the Car row 2. The longest row shows at once that walking is the most common way.') },
      { do: X('Read the pictograph. How many more children walk than come by car?'), target: 'p',
        act: async (K, o) => { o.p.sum('6 − 2 = 4,   4 × 5 = 20'); K.lab.emit('read', { obj: o.p.id }); await tagAt(K, o.p.at('row3'), tl(K, W.more), 2.8, 0.02, 0.02);
          await tagAt(K, o.p.at('table'), '16 × 5 = 80', 2.2, 0, 0.02); }, ev: { type: 'read' },
        see: X('The Walk row has 4 pictures more than the Car row, so 4 × 5 = 20 more children walk. All 16 pictures together stand for 16 × 5 = 80 children.') },
      { do: X('Change the key: now one picture card stands for 10 children. Lay out the cards again.'), target: 'p',
        act: async (K, o) => { o.p.sum(null); await K.tween(5.5, (k) => o.p.relay10(k)); o.p.keyMark(true); K.lab.emit('key', { obj: o.p.id });
          await tagAt(K, o.p.at('end1'), '25 ÷ 10 = 2½', 2.4, 0.03, 0.01); o.p.keyMark(false); }, ev: { type: 'key' },
        see: X('Walk needs 3 cards and Car needs 1. But 25 ÷ 10 = 2½ and 15 ÷ 10 = 1½: the Bus and Cycle rows need half a picture.') },
      { do: X('Cut the last card of the Bus row and of the Cycle row in half with scissors. Keep the left half.'), target: 'p',
        act: async (K, o) => { await K.tween(2.2, (k) => o.p.cut(5, k)); await K.tween(2.2, (k) => o.p.cut(7, k)); K.lab.emit('cut', { obj: o.p.id });
          await tagAt(K, o.p.at('card5'), tl(K, W.half), 2.8, 0.02, 0.02); }, ev: { type: 'cut' },
        see: X('Now the rows show 3, 2½, 1½ and 1 pictures. The chart is shorter, but half pictures are harder to read exactly.'),
        why: X('A bigger key makes the pictograph smaller and quicker to draw, but numbers that are not a multiple of the key need parts of a picture. Choose a key that suits the numbers.') },
    ],
    eq: { word: 'Number of pictures in a row', sym: '25 ÷ 5 = 5,   25 ÷ 10 = 2½' },
    result: { obs: X('With 1 picture = 5 children the rows had 6, 5, 3 and 2 pictures. With 1 picture = 10 children they had 3, 2½, 1½ and 1, and two cards were cut in half.'),
      concl: X('A pictograph shows data with pictures, and its key tells how many each picture stands for. Number of pictures = number of children ÷ key. A bigger key gives a smaller chart but may need parts of a picture.'),
      safety: X('Use scissors with rounded tips, cut away from your fingers, and put the scissors down closed.'),
      viva: [{ q: X('In a pictograph with 1 picture = 10 children, a row has 4½ pictures. How many children is that?'), a: X('4½ × 10 = 45 children.') },
        { q: X('Why must every pictograph have a key?'), a: X('Without the key we cannot tell whether one picture means 1, 5, 10 or 100, so the chart cannot be read.') },
        { q: X('Which key would you choose for 40, 60 and 35 children: 5 or 10?'), a: X('5, because 35 is a multiple of 5 but not of 10, so every row is whole pictures: 8, 12 and 7.') }] },
  },
  // ------------------------------------------------------------------------------------------------ Class 10, Ch 13
  {
    id: 'm10_grouped_mode', subj: 'maths', cls: 10, ch: C10s, topic: 'data', title: X('Mode of grouped data: sorting family sizes into towers'),
    aim: X('To sort the family sizes of 20 households into class intervals by stacking numbered blocks, find the modal class from the tallest tower, and find the mode with the formula.'),
    kind: X('Mode of grouped data'),
    setup(K) { const m = K.add(K.MT21.modeTowers(), 0, -0.56); return { m }; },
    steps: [
      { do: X('Look at the 20 blocks. Each block shows the number of members in one household. Below them is a number line split into the class intervals 1–3, 3–5, 5–7, 7–9 and 9–11.'), target: 'm',
        act: async (K, o) => { o.m.reset(); K.lab.emit('look', { obj: o.m.id }); await tagAt(K, o.m.at('grid'), tl(K, W.sorted), 2.4, 0, 0.02); await tagAt(K, o.m.at('line'), 'h = 2', 2.2, 0, 0.02); }, ev: { type: 'look' },
        see: X('Every class interval has a width of 2. A family of 3 goes in the class 3–5, not 1–3: the upper limit belongs to the next class.') },
      { do: X('Pick up the blocks one by one and stack each on its class interval.'), target: 'm',
        act: async (K, o) => { await K.tween(9, (k) => o.m.sort(k)); K.lab.emit('sort', { obj: o.m.id }); }, ev: { type: 'sort' },
        see: X('The blocks make five towers over the number line, like the bars of a histogram.') },
      { do: X('Count the blocks in each tower and write the frequencies.'), target: 'm',
        act: async (K, o) => { o.m.showFreq(true); K.lab.emit('count', { obj: o.m.id }); await K.sleep(1); o.m.markModal(true); await tagAt(K, o.m.at('tower1'), tl(K, W.modal), 2.8, 0.03, 0.01); }, ev: { type: 'count' },
        see: X('The frequencies are 7, 8, 2, 2 and 1, which add up to 20. The tallest tower stands on 3–5, so 3–5 is the modal class.') },
      { do: X('Read the values for the formula from the towers: the lower limit l of the modal class, the class size h, and the frequencies f1 of the modal class, f0 of the class before it and f2 of the class after it.'), target: 'm',
        act: async (K, o) => { K.lab.emit('read', { obj: o.m.id }); tagAt(K, o.m.at('f1'), 'f1 = 8', 2.6, 0.03, 0.02); tagAt(K, o.m.at('f0'), 'f0 = 7', 2.6, -0.03, 0.02);
          await tagAt(K, o.m.at('f2'), 'f2 = 2', 2.6, 0.03, 0.02); await tagAt(K, o.m.at('line'), 'l = 3,   h = 2', 2.4, 0, 0.02); }, ev: { type: 'read' },
        see: X('l = 3, h = 2, f1 = 8, f0 = 7 and f2 = 2.') },
      { do: X('Put the values in the formula for the mode, and mark the mode on the number line.'), target: 'm',
        act: async (K, o) => { K.lab.emit('calc', { obj: o.m.id }); await tagAt(K, o.m.at('tower2'), '3 + (8 − 7) ÷ (16 − 7 − 2) × 2', 2.8, 0.04, 0.02);
          await K.tween(1.6, (k) => o.m.pin(k)); await tagAt(K, o.m.at('mode'), `${tl(K, W.mode)} = 3 + 2/7 ≈ 3.29`, 2.8, 0.03, 0.01); }, ev: { type: 'calc' },
        see: X('Mode = 3 + 1/7 × 2 = 3.29 roughly. The pin stands inside the modal class, closer to 3 than to 5.'),
        why: X('The class before the modal class has 7 households and the class after it has only 2, so the mode is pulled towards the taller neighbour, to the left of the middle of 3–5.') },
    ],
    eq: { word: 'Mode of grouped data', sym: 'l + (f1 − f0) ÷ (2f1 − f0 − f2) × h = 3 + 2/7 ≈ 3.29' },
    result: { obs: X('The towers had 7, 8, 2, 2 and 1 blocks. The tallest was over 3–5, and the formula gave a mode of about 3.29.'),
      concl: X('For grouped data, the modal class is the class with the highest frequency. The mode lies inside it and is found with mode = l + (f1 − f0) ÷ (2f1 − f0 − f2) × h. Here the mode family size is about 3.29 members.'),
      safety: X('Stack the blocks gently on a flat table so the towers do not fall on the floor.'),
      viva: [{ q: X('Why can we not just read the mode as one value from grouped data?'), a: X('In grouped data we only know how many values are in each class, not the exact values, so we first find the modal class and then estimate the mode with the formula.') },
        { q: X('If f0 and f2 were equal, where would the mode be?'), a: X('Exactly at the middle of the modal class, because both neighbours pull equally. Here that would be 4.') },
        { q: X('Can a set of grouped data have more than one modal class?'), a: X('Yes. If two classes have the same highest frequency, the data has two modal classes.') }] },
  },
];
