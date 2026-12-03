import {Clock, Stage, mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {before, corners, gridLines, tag, term, type Point} from './ink';

// Row/column transcription of the paired grids in CS336 lecture_12.py L256:
// https://arcprize.org/media/images/arc-task-grids.jpg
// M is an occupied source cell. Y marks the output-only difference.
const referenceA = ['.......', '.MY....', '.MM....', '....MM.', '....YM.', '.......', '.......'];
const referenceB = ['....MM.', '....YM.', '..MY...', '..MM...', '.......', '...YM..', '...MM..'];
const test = ['.....MM', 'MM...YM', 'MY.....', '...MY..', '...MM..', 'YM.....', 'MM.....'];
const pitch = 34;
const referenceY = 218, testY = 558;
const pairs = [[248, 558], [1124, 1434]] as const;

function cells(g: Stage, rows: string[], x: number, y: number, step: number, a: number,
               color: string, filled: number, known = 1, restore = 0) {
  gridLines(g, x, y, rows[0].length, rows.length, step, a);
  rows.forEach((row, r) => [...row].forEach((cell, c) => {
    if (cell === '.') return;
    const alpha = .86 * a * (cell === 'M' ? known : filled);
    const box: [number,number,number,number] = [x + c*step + 2,y + r*step + 2,step-4,step-4];
    const overlay = cell === 'M' ? alpha*restore : 0;
    // Keep total coverage constant when the observation tint gives way to the source colour.
    g.data(box,cell === 'M' ? color : P.yellow,(alpha-overlay)/(1-overlay));
    if (overlay>0) g.data(box,P.magenta,overlay);
  }));
}

function references(g: Stage, color: string, restore = 0) {
  [referenceA, referenceB].forEach((rows, i) => {
    const [input, output] = pairs[i];
    cells(g, rows, input, referenceY, pitch, 1, color, 0, 1, restore);
    cells(g, rows, output, referenceY, pitch, 1, color, 1, 1, restore);
    g.line([input + 252, referenceY + 119, output - 14, referenceY + 119], P.white, 2.4, 1, true);
    tag(g, i ? 'Pair B' : 'Pair A', (input + output + 238) / 2, 175, 146, 1, 26, 64);
  });
}

function rowStrip(g: Stage, x: number, a: number, color: string, scan: number) {
  cells(g, [referenceA[2]], x, 632, 60, a, color, 0);
  corners(g, [x + 60 * scan - 3, 629, 66, 66], a, 12);
}

function correspondingRows(g: Stage, a: number, scan: number) {
  rowStrip(g, 362, a, P.cyan, scan);
  rowStrip(g, 1138, a, P.cyan, scan);
  tag(g, 'Input A', 572, 549, 168, a, 27, 68);
  tag(g, 'Output A', 1348, 549, 178, a, 27, 68);
  g.line([817,662,1103,662], P.lightCyan, 2.2, a, true);
}

export function reasoningWithoutFacts(g: Stage, b: Clock) {
  const novel = b.fade('unfamiliar'), corpus = b.fade('corpus'), later = b.fade('previous', .65);
  const initial = before(b, 'corpus');
  term(g, '陌生规则', 'Novel rule', initial);
  term(g, '抽象与推理', 'ARC-AGI', corpus);
  references(g, P.cyan, later);
  const scan = 1 + novel + b.fade('recall', .9) - b.fade('person', 1.1) + b.fade('direct', .35);
  for (const x of pairs[0])
    corners(g, [x - 3, referenceY + 2*pitch - 3, 244, pitch+6], b.fade('knowledge')*(1-later), 11);
  // Both enlarged strips are row 3 of the same training pair.
  correspondingRows(g, 1-.82*later, scan);
  g.text('2019', 1669, 100, 45, 'number', {align:'right', font:'math', color:P.gold, a:b.fade('year', .24)});
}

function testPair(g: Stage, input: number, target: number, known = 0, yellow = 0) {
  const [x, out] = pairs[1];
  cells(g, test, x, testY, pitch, input, P.magenta, 0);
  cells(g, test, out, testY, pitch, target, P.magenta, yellow, known);
  tag(g, 'Test', (x+out+238)/2, 507, 126, Math.max(input,target), 26, 60);
  g.line([x+252,testY+119,out-14,testY+119], P.white, 2.4, input, true);
}

function exampleDetail(g: Stage, a: number, col: number, row: number) {
  // Magnify the first given input/output pair; the unseen test output stays empty.
  const fragment = ['MY','MM'];
  const pos = [340, 613];
  for (const [i,x] of pos.entries()) {
    cells(g, fragment, x, 599, 69, a, P.magenta, i);
    corners(g, [x + 69*col - 4, 595 + 69*row, 77, 77], a, 12);
  }
  g.line([499,668,590,668], P.lightCyan, 2.2, a, true);
  tag(g, 'Pair A', 546, 515, 146, a, 26, 62);
}

export function gridPrediction(g: Stage, b: Clock) {
  const look = b.fade('across', .72), stay = b.fade('stay', .55), change = b.fade('color', .47);
  const missing = b.fade('missing', .4), last = b.fade('lastInput', .65);
  term(g, '输入输出对', 'Input–output pair', before(b,'lastInput'));
  term(g, '待补图格', 'Missing output', last);
  references(g, P.magenta);
  correspondingRows(g, .18*before(b,'input'), 3);
  testPair(g, b.fade('input'), missing);
  const paired = b.fade('pairs', .32)*before(b,'input');
  for (const [x,out] of pairs)
    g.path([[x,referenceY+250],[x,referenceY+264],[out+238,referenceY+264],
      [out+238,referenceY+250]],P.gold,2,paired);
  const detail = b.fade('examples') * (1 - .82*b.fade('same', .7));
  const col = 1 + change, row = 2 - stay;
  exampleDetail(g, detail, col-1, row-1);
  for (const [i,x] of pairs[0].entries()) {
    corners(g, [x + pitch*col-3, referenceY+pitch*row-3, pitch+6, pitch+6],
      b.fade('objects') * (1 - .82*last), 9);
    // The observer travels between matching cell coordinates in the pair.
    g.line([x + col*pitch + pitch/2,referenceY-18,x + col*pitch + pitch/2,referenceY-5],
      P.gold, 2.3, look * (i ? 1 : .7) * (1-last));
  }
  corners(g, [pairs[1][1]-7,testY-7,252,252], missing * (.32+.68*b.fade('output')), 21);
}

const changes: Point[] = [[5,1],[1,2],[4,3],[0,5]];
export function yellowRectangle(g: Stage, b: Clock) {
  const fill = b.fade('yellow', .58), check = b.fade('inspect', .48);
  const compare = b.fade('compare', .65), see = b.fade('visual', .55);
  const detail = b.fade('altered', .5);
  term(g, '待补图格', 'Missing output', before(b,'change'));
  term(g, '补全矩形', 'Complete the rectangle', b.fade('yellow')*before(b,'altered'));
  term(g, '改动格', 'Changed cells', detail);
  references(g, P.magenta);
  testPair(g, 1, 1, b.fade('change', .45), fill);
  exampleDetail(g,.18*before(b,'change'),1,0);
  corners(g, [pairs[1][1]-7,testY-7,252,252], 1-.82*check, 21);
  corners(g,[pairs[1][1]+5*pitch-3,testY-3,2*pitch+6,2*pitch+6],
    b.fade('rectangle',.35)*(1-check),12);
  // Each open corner encloses exactly one yellow difference, in the original coordinates.
  const anchors = ['altered','cell','answer','examples'];
  let [col,row] = changes[0];
  changes.slice(1).forEach(([c,r],i) => {
    const travel = b.fade(anchors[i+1], .54);
    col = mix(col,c,travel);
    row = mix(row,r,travel);
  });
  // A difference grid: blank cells carry no change; positions stay registered to the output.
  const diff = test.map(row => row.replaceAll('M','.'));
  cells(g, diff, 429, testY, pitch, detail, P.magenta, 1);
  tag(g, 'Difference', 548, 507, 204, detail, 26, 60);
  for (const x of [429,pairs[1][1]]) {
    corners(g,[x+pitch*col-3,testY+pitch*row-3,pitch+6,pitch+6],detail*(1-.78*see),9);
  }
  g.line([875,677,917,677],P.gold,3,detail);
  g.line([896,656,896,698],P.gold,3,detail);
  // Register the two outputs along their shared right edge, outside the grids.
  const edge = pairs[1][1]+7*pitch;
  const correspondence = compare*(1-.82*b.fade('english',.68));
  g.path([[edge+10,referenceY+6*pitch],[edge+29,referenceY+6*pitch],
    [edge+29,testY+6*pitch],[edge+10,testY+6*pitch]], P.gold, 2, correspondence);
  const y = referenceY + pitch*mix(2,5,b.fade('relationships',1.3));
  g.line([edge+8,y,edge+29,y], P.gold, 3, correspondence);
  g.line([edge+8,y+testY-referenceY,edge+29,y+testY-referenceY],P.gold,3,correspondence);
  corners(g, [429-7,testY-7,252,252], b.fade('whichCells')*(1-.82*see), 18);
}

export function priorGrid(g: Stage, x: number, y: number, notation: number, a: number) {
  const step = 64, rows = referenceA;
  gridLines(g, x, y, 7, 7, step, a * (1-.78*notation));
  g.glass([x,y,7*step,7*step],P.blue,.95*a*notation);
  rows.forEach((row,r) => [...row].forEach((cell,c) => {
    const occupied = cell==='M';
    if (occupied) g.data([x+c*step+2,y+r*step+2,step-4,step-4],P.cyan,.86*a*(1-notation));
    g.text(occupied ? 'x' : '·', x+(c+.5)*step, y+(r+.5)*step, 30, 'sample',
      {font:'mono', a:a*notation*(occupied ? 1 : .42), rise:notation});
  }));
}
