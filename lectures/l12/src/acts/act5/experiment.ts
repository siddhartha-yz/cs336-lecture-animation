import {ease, mix, type Stage} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {at, between, bracket, check, lettering, packet, slot, term, trace, type Painter, type Point} from './geometry';

const workY = 482, benchX = [264, 707, 1150], benchW = 270, judgeX = 1604;
const steps = ['Read data', 'Train', 'Submit'];

function workbench(g: Stage, active: number[], plan: number, done: number[]) {
  g.line([244, workY, benchX[0], workY], P.blue, 2, .72, false, true);
  for (const [i, x] of benchX.entries()) {
    const a = active[i];
    g.line([x + benchW, workY, benchX[i + 1] ?? judgeX, workY], P.blue, 2, .72, false, true);
    g.glass([x, workY - 52, benchW, 104], P.blue, a * (1 - plan));
    g.glass([x, workY - 52, benchW, 104], P.cyan, a * plan);
    lettering(g, steps[i], x + benchW / 2 + 25 * plan, workY, 33, a);
    const box = ease((plan - .6) / .4);
    g.rect([x + 22, workY - 16, 32, 32], P.cyan, 2, box);
    check(g, x + 38, workY, done[i], box, 10);
  }
  // The same scoring aperture is the end of both shots.
  slot(g, [1490, 302, 228, 82], 'Kaggle', P.blue, 1, 33);
  g.line([judgeX, 384, judgeX, workY - 58], P.gold, 1.8);
  g.path([[judgeX - 14, workY - 58], [judgeX + 18, workY - 58],
    [judgeX + 18, workY + 58], [judgeX - 14, workY + 58]], P.gold, 3, 1, true);
}

export const kaggleSubmission: Painter = (g, b) => {
  const count = at(b, 'count', 12), board = at(b, 'board', 58);
  const group = 1 - board, read = at(b, 'read'), data = at(b, 'data'), train = at(b, 'train');
  const submit = at(b, 'submit'), graded = at(b, 'grade', 16);
  lettering(g, term(g, '机器学习竞赛', 'MLE-bench'), 252, 91, 40, group, {align:'left'});
  for (let r = 0; r < 5; r++) for (let c = 0; c < 15; c++) {
    const selected = r === 4 && c === 6;
    const a = selected ? 1 : mix(1, .18, read);
    g.data([266 + c * 22, 153 + r * 19, 14, 11], P.gold, .86 * count * a * group);
  }
  bracket(g, [247, 137, 369, 121], count * group);
  lettering(g, '75', 701, 175, 58, count * group, {role:'number'});
  lettering(g, 'Kaggle competitions', 758, 191, 32, count * group, {align:'left'});
  const brief: Point[] = [[405, 260], [405, 322], [387, 350], [387, 429]];
  trace(g, brief, read, P.gold, group);
  lettering(g, 'Task description', 443, 373, 28, read * group, {align:'left', rise:read});

  workbench(g, [mix(.18, 1, data), mix(.18, 1, train), mix(.18, 1, submit)], 0, [0, 0, 0]);
  const fit: Point[] = [[534, workY], [707, workY]], deliver: Point[] = [[977, workY], [1150, workY]];
  trace(g, fit, data, P.blue);
  packet(g, fit, between(b, 'data', 'train'), P.cyan, data * (1 - train));
  packet(g, deliver, between(b, 'train', 'submit'), P.gold, train * (1 - submit));
  const toJudge: Point[] = [[1420, workY], [judgeX - 10, workY]];
  trace(g, toJudge, between(b, 'submit', 'grade'), P.gold);
  packet(g, toJudge, between(b, 'submit', 'grade'), P.gold, at(b, 'submit', 12), 22);
  bracket(g, [1560, workY - 74, 82, 148], graded);
  lettering(g, term(g, '竞赛提交', 'Submission'), 1468, 609, 33, at(b, 'submission'), {rise:at(b, 'submission')});

  // The note remains on the code branch. Only the trained result is delivered.
  const note = at(b, 'code'), suggestion = at(b, 'suggestion');
  const noteAlpha = note * mix(.82, .18, suggestion);
  g.path([[829, 534], [829, 650], [965, 650]], P.blue, 1.6, noteAlpha, true);
  slot(g, [965, 610, 223, 80], 'Code comment', P.blue, noteAlpha, 26);
  g.line([1188, 650, 1254, 650], P.blue, 1.7, noteAlpha);
  g.line([1254, 636, 1254, 664], P.blue, 1.7, noteAlpha);
  trace(g, [[387, 735], [387, 760], [1273, 760], [1273, 735]],
    at(b, 'experiment', 58), P.gold, 1 - .82 * board);

  const repeated = at(b, 'repeats'), varies = at(b, 'variation');
  for (const [i, y] of [205, 311].entries()) {
    const a = i === 0 ? at(b, 'model') : repeated;
    slot(g, [344, y - 36, 235, 72], 'Model θ', P.blue, a, 31);
    g.line([579, y, 722, y], P.blue, 2, a);
    slot(g, [722, y - 36, 280, 72], i === 0 ? 'Agent α' : 'Agent β', P.blue, a, 30);
    const resultX = i === 0 ? 1269 : 1377;
    trace(g, [[1002, y], [resultX - 12, y]], varies, P.gold);
    g.data([resultX - 8, y - 8, 16, 16], P.gold, .86 * varies);
  }
  bracket(g, [695, 145, 332, 224], at(b, 'agents', 44));
};

export const planAndDelegate: Painter = (g, b) => {
  const grow = between(b, 'growing', 'left'), plan = at(b, 'plan', 44);
  const history = at(b, 'history'), finished = between(b, 'check', 'finished');
  const delegate = at(b, 'agent', 42), clean = at(b, 'clean', 36), result = at(b, 'result', 32);
  lettering(g, 'Task history', 264, 85, 35, mix(1, .18, plan), {align:'left'});
  const historyWords = ['Task', 'Data', 'Call', 'Training', 'Result'];
  for (const [i, word] of historyWords.entries()) {
    const a = (i === 0 ? 1 : ease(4 * grow - i + 1)) * mix(1, .18, plan);
    slot(g, [264 + 214 * i, 135, 182, 74], word, P.blue, a, 28);
    if (i > 0) g.line([232 + 214 * i, 172, 264 + 214 * i, 172], P.blue, 1.6, a);
  }
  const scanX = mix(282, 1296, between(b, 'next', 'left'));
  g.data([scanX, 234, 13, 13], P.gold, .86 * history * (1 - plan));
  trace(g, [[399, 430], [399, 275], [355, 275], [355, 209]], at(b, 'long', 60), P.blue, 1 - history);
  lettering(g, term(g, '明确计划', 'Explicit plan'), 264, 368, 37, plan, {align:'left', rise:plan});
  workbench(g, [1, 1, 1], plan, [finished, result, 0]);
  bracket(g, [1129, 410, 312, 144], at(b, 'information', 46));

  const down: Point[] = [[829, 534], [829, 568], [710, 568], [710, 612]];
  trace(g, down, between(b, 'piece', 'clean'), P.cyan);
  g.glass([548, 612, 582, 163], P.cyan, delegate);
  lettering(g, term(g, '分工', 'Delegation'), 581, 648, 28, delegate, {align:'left', rise:delegate});
  lettering(g, 'Train', 602, 719, 28, clean, {align:'left'});
  g.line([707, 719, 1058, 719], P.cyan, 1.5, clean);
  // The individual training records stop at this boundary.
  for (const [i, width] of [58, 91, 44].entries()) {
    g.data([722 + i * 108, 711, width, 16], P.cyan, .86 * clean * (1 - .82 * at(b, 'detail')));
  }
  const up: Point[] = [[1130, 718], [1220, 718], [1220, 574], [889, 574], [889, 534]];
  const receipt = between(b, 'main', 'result');
  trace(g, up, receipt, P.green);
  packet(g, up, receipt, P.green, at(b, 'main', 14) * (1 - result), 19);
  lettering(g, 'Result', 1273, 705, 32, result, {align:'left', rise:result});
  trace(g, [[977, workY], [1150, workY]], at(b, 'resumes', 26), P.green);
};
