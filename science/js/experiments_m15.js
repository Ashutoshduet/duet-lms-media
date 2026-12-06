// Maths, batch 15: Class 6 a rectangular sheet 18 cm × 12 cm folded so that its short side lies along its long side,
// cut into a 12 cm square and a 6 cm strip, and the strip folded and cut into two 6 cm squares: the rectangle breaks
// into one big and two small squares (Ganita Prakash, Playing with Constructions); Class 9 towers of y cubes at each
// whole-number x with x + y = 6, whose tops all lie on one straight thread on a grid board (Ganita Manjari Part 2,
// Two Variables, One Line).
import { DICT } from './exp_i18n.js';
import { DICT_M15 } from './exp_i18n_m15.js';
import './actions_phys.js';
Object.assign(DICT, DICT_M15);
const X = (en) => ({ en, ...(DICT[en] || {}) });
const N = (en, hi, hg) => ({ en, hi, hg: hg || en });
const V = (K, x, y, z) => new K.THREE.Vector3(x, y, z);
const tl = (K, x) => x[K.app.lang] || x.en;
const tagAt = (K, p, txt, sec = 2.4, dx = 0.05, dy = 0.05) => K.showTag(txt, p, V(K, dx, dy, 0), sec);
const C6 = N('Ch 8 · Playing with Constructions', 'अध्याय 8 · रचनाओं के साथ खेल', 'Ch 8 · Constructions ke saath khel');
const C9 = N('Ch 13 · Two Variables, One Line', 'अध्याय 13 · दो चर, एक रेखा', 'Ch 13 · Do variables, ek line');
// words shown in the 3D labels
const W = {
  sq12: X('A square: all sides 12 cm'), strip: X('A strip 6 cm wide'), two6: X('Two squares of side 6 cm'),
  crease: X('The crease is a diagonal'), notSol: X('2 + 3 = 5, not 6'), onLine: X('All the points are on one line'),
  meetX: X('Meets the x-axis at (6, 0)'), meetY: X('Meets the y-axis at (0, 6)'),
};

export const EXPERIMENTS_M15 = [
  // ------------------------------------------------------------------------------------------------ Class 6, Ch 8
  {
    id: 'm6_square_from_rectangle', subj: 'maths', cls: 6, ch: C6, topic: 'geometry', title: X('Squares from a rectangle by folding and cutting'),
    aim: X('To make a square from a rectangular sheet by folding its short side along its long side, and to break the whole rectangle into squares.'),
    kind: X('Squares and rectangles'),
    setup(K) { const s = K.add(K.MT15.squareFold(), 0, -0.56); s.camView = { p: V(K, 0.0, 0.31, 0.22), t: V(K, 0.0, 0, 0.005) }; return { s }; },
    steps: [
      { do: X('Take a rectangular sheet of paper 18 cm long and 12 cm wide.'), target: 's',
        act: async (K, o) => { o.s.reset(); tagAt(K, o.s.at('long'), '18 cm', 3, 0, 0.0); await tagAt(K, o.s.at('short'), '12 cm', 3, 0, 0.0); K.lab.emit('look', { obj: o.s.id }); }, ev: { type: 'look' },
        see: X('The sheet is a rectangle: all four corners are right angles, but the long sides are longer than the short sides.') },
      { do: X('Fold the sheet so that its short side lies exactly along its long side, and press the crease.'), target: 's',
        act: async (K, o) => { await K.tween(2.4, (k) => o.s.fold('big', k)); K.lab.emit('fold', { obj: o.s.id }); await tagAt(K, o.s.at('bigLow'), tl(K, W.crease), 2.6, 0, 0.0); }, ev: { type: 'fold' },
        see: X('The folded part is a triangle. The crease starts at a corner, and a strip of the sheet on the right is not covered.') },
      { do: X('Cut along the edge of the folded triangle, and move the strip away.'), target: 's',
        act: async (K, o) => { o.s.cutLine(1, true); await K.sleep(0.8); o.s.cutLine(1, false); await K.tween(1.6, (k) => o.s.slide('strip', k)); K.lab.emit('cut', { obj: o.s.id }); await tagAt(K, o.s.at('stripW'), '6 cm', 2.4, 0, 0.0); }, ev: { type: 'cut' },
        see: X('The strip that comes off is 6 cm wide, because 18 − 12 = 6.') },
      { do: X('Unfold the triangle and measure all four sides of the piece.'), target: 's',
        act: async (K, o) => { await K.tween(2.2, (k) => o.s.fold('big', 1 - k)); K.lab.emit('unfold', { obj: o.s.id }); tagAt(K, o.s.at('bigTop'), '12 cm', 3, 0, 0.0); tagAt(K, o.s.at('bigSide'), '12 cm', 3, 0, 0.0); await tagAt(K, o.s.at('big'), tl(K, W.sq12), 3, 0, 0.0); }, ev: { type: 'unfold' },
        see: X('All four sides are 12 cm and all four corners are right angles, so the piece is a square. The crease is its diagonal.'),
        why: X('The fold put the short side exactly on the long side, so the part of the long side under it is also 12 cm. A rectangle with all sides equal is a square.') },
      { do: X('Do the same with the strip: fold its 6 cm side along its long side, cut, and unfold.'), target: 's',
        act: async (K, o) => { await K.tween(2.0, (k) => o.s.fold('strip', k)); o.s.cutLine(2, true); await K.sleep(0.8); o.s.cutLine(2, false); await K.tween(1.4, (k) => o.s.slide('top', k)); await K.tween(1.8, (k) => o.s.fold('strip', 1 - k)); K.lab.emit('fold', { obj: o.s.id }); await tagAt(K, o.s.at('stripLow'), tl(K, W.two6), 3, 0, 0.0); }, ev: { type: 'fold' },
        see: X('The strip 6 cm by 12 cm gives a square of side 6 cm, and the piece left over is also a square of side 6 cm.') },
      { do: X('Put the three squares back together and compare their areas with the area of the rectangle.'), target: 's',
        act: async (K, o) => { await K.tween(2.0, (k) => o.s.join(k)); K.lab.emit('place', { obj: o.s.id }); const p = o.s.at('above'); await tagAt(K, p, '12 × 12 + 6 × 6 + 6 × 6', 2.4, 0, 0.0); await tagAt(K, p, '144 + 36 + 36 = 216 = 18 × 12', 3, 0, 0.0); }, ev: { type: 'place' },
        see: X('They fit back into the rectangle with no gap. 144 + 36 + 36 = 216 cm², which is the area of the rectangle, 18 × 12 = 216 cm².'),
        why: X('Folding the short side onto the long side always cuts off the biggest square that fits. Doing it again on the strip breaks the whole rectangle into squares.') },
    ],
    eq: { word: 'Squares and rectangles', sym: '18 × 12 = 12 × 12 + 6 × 6 + 6 × 6 = 216 cm²' },
    result: { obs: X('Folding the short side of the 18 cm by 12 cm sheet along its long side and cutting gave a square of side 12 cm and a strip 6 cm wide. The strip gave two squares of side 6 cm.'),
      concl: X('A square has all four sides equal and all four angles right angles. Folding the short side of a rectangle onto its long side marks the biggest square inside it, and the rectangle 18 cm by 12 cm breaks into one square of side 12 cm and two squares of side 6 cm.'),
      safety: X('Use scissors with round tips, cut away from your fingers, and hand them to others with the handle first.'),
      viva: [{ q: X('How do you know the piece you get is a square and not just a rectangle?'), a: X('The fold puts one side exactly on the next side, so the two sides are equal. The corners are the right angles of the sheet, and the cut makes the other two sides equal too.') },
        { q: X('A sheet is 20 cm by 12 cm. How wide is the strip left after you cut off the biggest square?'), a: X('20 − 12 = 8 cm.') },
        { q: X('Into what squares does a rectangle 15 cm by 10 cm break?'), a: X('One square of side 10 cm and two squares of side 5 cm.') }] },
  },
  // ------------------------------------------------------------------------------------------------ Class 9, Ch 13
  {
    id: 'm9_two_variable_line', subj: 'maths', cls: 9, ch: C9, topic: 'algebra', title: X('Towers of cubes for x + y = 6: the solutions make a line'),
    aim: X('To show the whole-number solutions of x + y = 6 as towers of cubes, mark them as points on a grid, and see that all the solutions lie on one straight line.'),
    kind: X('Linear equation in two variables'),
    setup(K) { const t = K.add(K.MT15.lineTowers(), 0, -0.56); t.camView = { p: V(K, 0.0, 0.22, 0.42), t: V(K, 0.0, 0.07, -0.03) }; return { t }; },
    steps: [
      { do: X('Two numbers x and y add up to 6. For each whole number x from 0 to 6, stand a tower of y cubes on the mark x, so that x + y = 6.'), target: 't',
        act: async (K, o) => { o.t.reset(); await K.tween(5.0, (k) => o.t.build(k)); K.lab.emit('build', { obj: o.t.id }); await tagAt(K, o.t.at('top'), '0 + 6, 1 + 5, 2 + 4 … 6 + 0', 2.6, 0, 0.0); }, ev: { type: 'build' },
        see: X('The towers have 6, 5, 4, 3, 2, 1 and 0 cubes. Each time x goes up by 1, the tower loses one cube.') },
      { do: X('Mark the top of each tower on the grid board as a point (x, y).'), target: 't',
        act: async (K, o) => { await K.tween(2.4, (k) => o.t.mark(k)); K.lab.emit('mark', { obj: o.t.id }); tagAt(K, o.t.at('p0,6'), '(0, 6)', 2.6, 0.03, 0.02); tagAt(K, o.t.at('p3,3'), '(3, 3)', 2.6, 0.03, 0.02); await tagAt(K, o.t.at('p6,0'), '(6, 0)', 2.6, 0.03, 0.03); }, ev: { type: 'mark' },
        see: X('The points are (0, 6), (1, 5), (2, 4), (3, 3), (4, 2), (5, 1) and (6, 0). Each one is a solution of x + y = 6.') },
      { do: X('Stretch a thread from the point (0, 6) to the point (6, 0).'), target: 't',
        act: async (K, o) => { await K.tween(2.2, (k) => o.t.thread(k)); K.lab.emit('line', { obj: o.t.id }); await tagAt(K, o.t.at('top'), tl(K, W.onLine), 2.8, 0, 0.0); }, ev: { type: 'line' },
        see: X('The thread passes through every marked point. All seven points lie on one straight line.'),
        why: X('Every step of 1 to the right takes away exactly one cube, the same amount each time. So the tops go down evenly, in a straight line.') },
      { do: X('Take the top cube off the tower at x = 2. Is the new top (2, 3) a solution?'), target: 't',
        act: async (K, o) => { await K.tween(1.8, (k) => o.t.takeTop(k)); K.lab.emit('move', { obj: o.t.id }); await tagAt(K, o.t.at('p2,3'), tl(K, W.notSol), 2.8, 0.05, -0.01); }, ev: { type: 'move' },
        see: X('The point (2, 3) is below the thread. 2 + 3 = 5, not 6, so it is not a solution, and it is not on the line.') },
      { do: X('Put the cube back, then lift all the towers away so that only the points stay on the board. Now let x be 2.5. Find y, and mark the point (2.5, y).'), target: 't',
        act: async (K, o) => { await K.tween(1.6, (k) => o.t.takeTop(1 - k)); await K.tween(2.0, (k) => o.t.clear(k)); o.t.showHalf(true); K.lab.emit('mark', { obj: o.t.id }); await tagAt(K, o.t.at('p2.5,3.5'), '2.5 + 3.5 = 6', 2.8, 0.05, 0.01); }, ev: { type: 'mark' },
        see: X('y = 6 − 2.5 = 3.5. The green point (2.5, 3.5) is also on the thread. Between any two of the points there are more solutions, and they all lie on the line.'),
        why: X('A linear equation in two variables has infinitely many solutions. Every solution is a point on the line, and every point on the line is a solution.') },
      { do: X('Find where the line meets the two axes.'), target: 't',
        act: async (K, o) => { tagAt(K, o.t.at('p6,0'), tl(K, W.meetX), 3, 0.02, 0.04); await tagAt(K, o.t.at('p0,6'), tl(K, W.meetY), 3, 0.05, 0.02); K.lab.emit('calc', { obj: o.t.id }); }, ev: { type: 'calc' },
        see: X('The line meets the x-axis at (6, 0), where y = 0, and the y-axis at (0, 6), where x = 0. Two points are enough to draw the whole line.') },
    ],
    eq: { word: 'Linear equation in two variables', sym: 'x + y = 6:  (0, 6), (1, 5), (2, 4), (3, 3), (4, 2), (5, 1), (6, 0)' },
    result: { obs: X('The towers for x + y = 6 had 6, 5, 4, 3, 2, 1 and 0 cubes. Their tops (0, 6) to (6, 0) all touched one straight thread. The point (2, 3) was below the thread, and (2.5, 3.5) was on it.'),
      concl: X('The solutions of a linear equation in two variables, such as x + y = 6, are pairs of numbers (x, y). When they are marked on a grid they all lie on one straight line, and every point on that line is a solution.'),
      safety: X('Stand the towers on a flat desk and build them slowly so that they do not fall over.'),
      viva: [{ q: X('Is (4, 3) a solution of x + y = 6? Is it on the line?'), a: X('No. 4 + 3 = 7, not 6, so the point (4, 3) is not on the line; it is above it.') },
        { q: X('How many solutions does x + y = 6 have?'), a: X('Infinitely many, because x can be any number and then y = 6 − x.') },
        { q: X('Where does the line x + y = 8 meet the axes?'), a: X('At (8, 0) on the x-axis and (0, 8) on the y-axis.') }] },
  },
];
