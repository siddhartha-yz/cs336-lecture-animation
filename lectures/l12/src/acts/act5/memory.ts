import {ease, mix, type Bounds, type Stage} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {at, between, bracket, lettering, slot, term, trace, type Painter, type Point} from './geometry';

function gridEdge(g: Stage, box: Bounds, t: number) {
  const [x, y, w, h] = box;
  const side = h;
  // Hand off the empty edges of the next act's two 7×7 input/output pairs.
  for (const left of [x, x + w - side]) {
    g.rect([left, y, side, side], P.lightCyan, 1.6, .79 * t, true);
    for (let i = 1; i < 7; i++) {
      const offset = side * i / 7;
      trace(g, [[left + offset, y], [left + offset, y + side]], t, P.axis, t, 1.25);
      trace(g, [[left, y + offset], [left + side, y + offset]], t, P.axis, t, 1.25);
    }
  }
}

export const memoryAndSystem: Painter = (g, b) => {
  const write = between(b, 'write', 'file'), read = between(b, 'read', 'needed');
  const memory = at(b, 'memory'), window = at(b, 'window', 48);
  const combine = at(b, 'combination', 50);
  const exit = between(b, 'possibilities', 'realizes');
  const content = 1 - ease(exit / .33), grid = ease((exit - .38) / .62);
  const boxes: Bounds[] = [
    [mix(244, 248, grid), mix(212, 218, grid), mix(580, 548, grid), mix(317, 238, grid)],
    [mix(1024, 1124, grid), mix(212, 218, grid), mix(640, 548, grid), mix(317, 238, grid)],
  ];
  for (const [i, box] of boxes.entries()) {
    g.glass(box, P.blue, (1 - grid) * (i === 0 ? mix(.18, 1, memory) : 1));
    gridEdge(g, box, grid);
  }
  lettering(g, term(g, '持久记忆', 'Persistent memory'), 275, 160, 37, memory * content,
    {align:'left', rise:memory});
  lettering(g, 'File', 278, 262, 35, memory * content, {align:'left'});
  lettering(g, 'Context window', 1058, 262, 35, content, {align:'left'});
  const west = 299, east = 1100, recordY = 383;
  const offsets = [0, 115, 296], widths = [88, 154, 102], inks = [P.blue, P.cyan, P.gold];
  for (const [i, offset] of offsets.entries()) {
    // One saved record, with three regions. The right-hand capacity is fixed.
    g.rect([east + offset - 8, recordY - 16, widths[i] + 16, 63], P.lightCyan, 1.5, .42 * content);
    g.data([mix(east, west, write) + offset, recordY, widths[i], 31], inks[i], .86 * content);
  }
  lettering(g, 'Training result', west + 202, 471, 28, write * content);
  const select = at(b, 'read', 22);
  const selectedX = west + offsets[2], returnX = east + offsets[2];
  // Preserve the entire file while a copy of its relevant region goes back.
  g.data([mix(selectedX, returnX, read), recordY, widths[2], 31], P.gold, .86 * select * content);
  bracket(g, [selectedX - 12, recordY - 13, widths[2] + 24, 57], select * content, 8);
  lettering(g, 'Result', returnX + 51, 471, 29, at(b, 'needed') * content, {rise:at(b, 'needed')});
  g.path([[1049, 508], [1049, 491], [1070, 491]], P.cyan, 2, window * content);
  g.path([[1624, 491], [1645, 491], [1645, 508]], P.cyan, 2, window * content);
  bracket(g, [1005, 193, 678, 354], at(b, 'experiment') * (1 - at(b, 'delegate')), 14);

  const controls = [
    {x:463, name:'Delegate', cue:'delegate'},
    {x:725, name:'Strategy', cue:'strategy'},
    {x:989, name:'Keep', cue:'preserve'},
  ];
  const tune = at(b, 'tune', 52);
  for (const {x, name, cue} of controls) {
    const a = at(b, cue) * (1 - combine) * content;
    lettering(g, name, x, 563, 26, a);
    g.line([x, 607, x, 628], P.cyan, 1.6, a);
    g.data([x - 5, 600, 10, 10], P.cyan, .86 * a);
  }
  const bus: Point[] = [[463, 628], [1144, 628], [1144, 658]];
  trace(g, bus, tune, P.cyan, (1 - combine) * content);

  const model = at(b, 'model'), score = at(b, 'score', 38);
  slot(g, [578, 658, 283, 99], 'Model θ', P.blue, mix(.18, 1, model) * content, 38);
  slot(g, [1001, 658, 286, 99], 'Scaffold', P.blue, mix(.18, 1, tune) * content, 36);
  g.line([861, 708, 1001, 708], P.blue, 2, combine * content);
  const scoreBox: Bounds = [mix(552, 238, grid), mix(637, 207, grid),
    mix(764, 568, grid), mix(143, 260, grid)];
  bracket(g, scoreBox, score, 21);
  const output: Point[] = [[1318, 708], [1551, 708]];
  trace(g, output, combine, P.gold, content);
  g.data([1552, 698, 20, 20], P.gold, .86 * combine * content);
  lettering(g, term(g, '系统评测', 'System evaluation'), 1510, 596, 30, combine * content,
    {rise:combine});
  trace(g, [[720, 757], [720, 806], [1120, 806]], at(b, 'possible', 53), P.blue, content);
  trace(g, [[1144, 757], [1144, 806], [1508, 806]], at(b, 'scaffold', 53), P.gold, content);
};
