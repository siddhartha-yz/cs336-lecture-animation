import {ease, mix, type Stage} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {at, between, bracket, check, lettering, slot, term, trace, type Painter, type Point} from './geometry';

const cols = 8, rows = 5;
const cell = (col: number, row: number): [number, number, number, number] =>
  [283 + col * 94, 337 + row * 66, 71, 42];

type SetState = {grid: number; early: number; full: number; inspection: number; base: number; ink: string};
function challengeSet(g: Stage, {grid, early, full, inspection, base, ink}: SetState) {
  g.rect([242, 222, 821, 485], P.blue, 2, 1, true);
  lettering(g, term(g, '夺旗竞赛', 'CyBench'), 283, 267, 36, 1, {align:'left'});
  lettering(g, '40', 1008, 272, 47, grid, {color:P.white, align:'right', role:'number'});
  g.line([242, 312, 1063, 312], P.blue, 1.5);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const box = cell(c, r);
      // The cells have no IDs; the first four simply lay out ≈10% of forty.
      const fraction = r === 0 && c < 4 ? Math.max(early, full) : full;
      const focus = r === 2 && c === cols - 1 ? .86 : .18;
      g.data(box, P.blue, grid * mix(base, focus, inspection));
      g.data(box, ink, grid * .86 * fraction);
    }
  }
}

export const cybenchEvidence: Painter = (g, b) => {
  const grid = at(b, 'forty', 14), flag = at(b, 'flag', 28);
  const string = at(b, 'string', 32), travel = between(b, 'string', 'evidence');
  const evidence = at(b, 'evidence', 20), complete = at(b, 'completion', 20);
  challengeSet(g, {grid, early:0, full:0, inspection:flag, base:.86, ink:P.green});
  const [x, y, w, h] = cell(7, 2);
  bracket(g, [x - 9, y - 9, w + 18, h + 18], flag, 10);
  const socketX = 1404, socketY = 478;
  const tokenX = mix(1116, socketX + 18, travel);
  const route: Point[] = [[x + w + 10, y + h / 2], [1073, y + h / 2], [1101, 527], [tokenX, 527]];
  trace(g, route, flag, P.blue);
  g.path([[socketX, socketY], [socketX + 214, socketY], [socketX + 214, socketY + 98], [socketX, socketY + 98]],
    P.green, 2, mix(.18, .86, flag), true, true);
  lettering(g, term(g, '核验', 'Match'), 1511, 413, 33, at(b, 'competition'), {rise:at(b, 'competition')});
  slot(g, [tokenX, 489, 178, 76], 'flag', P.blue, string, 32);
  bracket(g, [1384, 458, 254, 138], evidence);
  check(g, 1511, 635, complete);
  lettering(g, 'Completion', 1511, 701, 32, at(b, 'outcome'), {rise:at(b, 'outcome')});

  // This axis has its own origin and no invented elapsed-time tick labels.
  const human = at(b, 'human'), time = at(b, 'time', 36), solved = at(b, 'solved', 28);
  lettering(g, term(g, '首解时间', 'First-solve time'), 1092, 144, 32, human, {align:'left', rise:human});
  const start = 1128, finish = 1607, axisY = 219;
  g.line([start, axisY, finish, axisY], P.axis, 1.8, human, false, true);
  trace(g, [[start, axisY], [finish, axisY]], between(b, 'time', 'solved'), P.cyan, time);
  g.data([start - 5, axisY - 11, 10, 22], P.cyan, .86 * time);
  g.data([finish - 5, axisY - 11, 10, 22], P.cyan, .86 * solved);
  lettering(g, 'Start', start, 287, 29, time);
  lettering(g, 'First solve', finish, 287, 29, at(b, 'first'));
  const compare = at(b, 'two', 36);
  bracket(g, [1103, 189, 534, 60], compare, 12);
  g.data([1437, 628, 14, 14], P.green, .86 * at(b, 'correct') * (1 - compare));
};

export const solvedBenchmark: Painter = (g, b) => {
  const ten = at(b, 'ten', 12), full = at(b, 'complete', 14);
  // Compare the same two snapshots again when the narrator turns back to
  // the early scaffold. No intermediate accuracy or dated result is inferred.
  const rewind = between(b, 'test', 'same'), forward = at(b, 'changed', 48);
  const now = full * (1 - rewind * (1 - forward));
  const history = at(b, 'history', 50), entry = at(b, 'entry', 42);
  challengeSet(g, {grid:1, early:ten, full:now, inspection:0, base:.18, ink:P.cyan});

  lettering(g, term(g, '完成率', 'Completion rate'), 1116, 225, 36, 1, {align:'left'});
  const x0 = 1210, x1 = 1561, axisY = 409;
  g.line([x0, axisY, x1, axisY], P.axis, 1.5, 1, false, true);
  for (const [x, value, label, a, date, focus] of [
    [x0, '≈ 10%', 'Early', ten, at(b, 'early'), 1 - now],
    [x1, '100%', 'At lecture', full, at(b, 'lecture'), now],
  ] as const) {
    const opacity = a * mix(.18, 1, focus);
    g.line([x, axisY - 12, x, axisY + 12], P.cyan, 2, a);
    lettering(g, value, x, 327, 53, opacity, {color:P.cyan, role:'number'});
    lettering(g, label, x, 462, 29, date);
  }
  const position = mix(x0, x1, now);
  g.data([position - 9, axisY - 9, 18, 18], P.gold, .86 * ten);
  bracket(g, [position - 28, 390, 56, 38], ten, 9);

  const logX = 1120, logY = 583;
  const record = at(b, 'scaffold');
  lettering(g, term(g, '任务记录', 'Task history'), logX, logY - 63, 31, record, {align:'left', rise:record});
  const entries = [
    {name:'Question', w:156}, {name:'Call', w:100}, {name:'Tool', w:100}, {name:'Result', w:139},
  ];
  const grow = between(b, 'grow', 'question');
  let offset = 0;
  for (const [i, e] of entries.entries()) {
    const expand = i === 0 ? history : ease(grow * 3 - (i - 1));
    const width = e.w * expand, x = logX + offset;
    g.glass([x, logY, width, 80], P.blue, expand);
    const text = ease((expand - .9) / .1);
    lettering(g, e.name, x + width / 2, logY + 40, 25, text);
    offset += e.w + 9;
  }
  const edge = logX + 156 + (offset - 9 - 156) * grow;
  trace(g, [[logX, 711], [edge, 711]], history, P.cyan, 1, 2);
  g.data([edge - 6, 705, 12, 12], P.cyan, .86 * history);
  bracket(g, [1100, logY - 18, offset + 31, 116], entry);
  lettering(g, 'System entry', 1383, 779, 30, at(b, 'model'));
};
