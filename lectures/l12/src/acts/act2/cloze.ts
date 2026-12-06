import {Clock, Stage, P, anchor, bead, bracket, credit, glass, ink, mix, on, trace, travel,
  until, type Point} from './geometry';

const source = 'Paperno et al., 2016 · LAMBADA';
// Short context fragments and the reference word come from the first passage in Paperno et al.
// The target sentence follows the lecturer's spoken wording throughout both shots.
const firstClue = '… lose the baby.', secondClue = '“I was scared too”';

export function lambadaMissingWord(g: Stage, b: Clock) {
  const bench = on(b, 'bench'), name = on(b, 'lambada'), passage = on(b, 'passage');
  const blank = on(b, 'blank'), hood = travel(b, 'hood', 'next');
  glass(g, [232, 205, 763, 502], P.blue, 1);
  anchor(g, '完形填空', 'LAMBADA Cloze Benchmark', 231, 149, 33, name);
  ink(g, 'Context', 272, 255, 25, .86, P.lightCyan, 'left');
  ink(g, firstClue, 273, 315, 36, mix(.63, 1, passage), P.white, 'left', 'sample');
  ink(g, secondClue, 619, 315, 29, mix(.63, 1, passage), P.white, 'left', 'sample');
  g.line([273, 369, 953, 369], P.blue, 1.6, .85, false, true);
  const reading = on(b, 'sentence');
  ink(g, 'Do you honestly think', 273, 427, 45, mix(.65, 1, reading), P.white, 'left', 'sample');
  ink(g, 'I will want you to have a', 273, 493, 45, mix(.65, 1, reading), P.white, 'left', 'sample');
  // The target well is left open. Its bottom measuring bracket survives into the discourse view.
  g.rect([274, 553, 394, 88], P.gold, 1.7, mix(.52, 1, blank), true, true);
  g.line([307, 605, 634, 605], P.gold, 2.4, blank);
  ink(g, '?', 711, 597, 46, mix(.48, 1, reading));
  bracket(g, 274, 668, 664, -11, on(b, 'word'));

  const axisX = 1130, cy = 563;
  g.line([995, cy, 1109, cy], P.gold, 2.4, on(b, 'predict'), true, true);
  bead(g, mix(1010, 1088, travel(b, 'predict', 'word')), cy, 5.5, P.gold, blank * until(b, 'exact'));
  // An open-top chassis gives the reporting cover an unobstructed path up its rails.
  g.path([[axisX, 332], [axisX, 687], [1680, 687], [1680, 332]], P.blue, 2, mix(.65, 1, bench), true);
  const shutterY = mix(337, 187, hood), report = on(b, 'accuracy');
  // The reporting cover lifts on two rails; the prediction rule is uncovered below its trailing edge.
  for (const x of [axisX + 23, 1658]) {
    g.line([x, 233, x, 343], P.blue, 2, report, false, true);
    g.data([x - 6, shutterY + 16, 12, 24], P.lightCyan, .85 * on(b, 'disguise'));
  }
  glass(g, [1144, shutterY, 522, 142], P.purple, report);
  anchor(g, '命中率', 'Reported as Accuracy', 1184, shutterY + 46, 29, report);
  ink(g, 'Exact match', 1184, shutterY + 99, 32, on(b, 'exact'), P.white, 'left');
  const engine = travel(b, 'target', 'next');
  ink(g, 'P(word | passage)', 1165, 418, 41, engine, P.white, 'left');
  ink(g, 'Prediction', 1166, 512, 26, on(b, 'cloze'), P.lightCyan, 'left');
  ink(g, 'Target', 1629, 512, 26, on(b, 'word'), P.gold, 'right');
  glass(g, [1169, 549, 155, 83], P.cyan, on(b, 'predict'));
  glass(g, [1488, 549, 155, 83], P.gold, on(b, 'word'));
  ink(g, 'w', 1246, 590, 43, on(b, 'predict'));
  ink(g, 'w*', 1565, 590, 41, on(b, 'word'));
  ink(g, '=', 1407, 590, 42, on(b, 'exact'), P.white);
  anchor(g, '预测下一词', 'Next-Token Prediction Inside', 1680, 750, 30, on(b, 'target'), 'right');
  credit(g, source, on(b, 'year'));
}

export function distantContext(g: Stage, b: Clock) {
  const passage = on(b, 'filter'), local = on(b, 'local'), clues = on(b, 'clue');
  // The bridge runs above the text. Its return conductor uses the clear gutter beside
  // the target; the terminal stops on the rim of the blank rather than crossing the word.
  const bridge = (u: number): Point => [mix(586, 1600, u), 349 - 178 * Math.sin(Math.PI * u)];
  trace(g, bridge, P.blue, 3, mix(.25, .86, clues), 1, 0, true);
  const progress = travel(b, 'track', 'earlier');
  trace(g, bridge, P.gold, 3.7, on(b, 'track'), progress);
  bead(g, ...bridge(progress), 7, P.gold, on(b, 'track'));
  anchor(g, '跨段线索', 'Long-Range Discourse Clues', 476, 116, 32, on(b, 'track'));

  glass(g, [231, 369, 440, 328], P.blue, mix(.64, 1, passage));
  glass(g, [706, 397, 286, 272], P.blue, mix(.44, .84, passage));
  glass(g, [1028, 369, 650, 328], P.cyan, 1);
  // The torn spaces between neighboring text leaves make the separation in the passage visible.
  for (const [x, y, height] of [[680, 414, 238], [1001, 414, 238]]) {
    g.path([[x + 7, y], [x, y + height * .46], [x + 12, y + height * .54], [x + 4, y + height]],
      P.lightCyan, 1.6, .66, true);
  }
  ink(g, 'Earlier passage', 261, 418, 28, 1, P.lightCyan, 'left');
  ink(g, firstClue, 260, 507, 39, mix(.59, 1, clues), P.white, 'left', 'sample');
  ink(g, secondClue, 261, 605, 29, mix(.58, .90, passage), P.white, 'left', 'sample');
  bracket(g, 259, 520, 562, -9, clues);
  g.path([[586, 350], [586, 562], [520, 562]], P.gold, 2, clues, true);
  ink(g, '…', 849, 447, 35, .8, P.lightCyan);
  ink(g, '“You were?”', 849, 511, 32, mix(.65, 1, passage), P.white, 'center', 'sample');
  ink(g, '“Yes, of course.”', 849, 575, 27, mix(.65, 1, passage), P.white, 'center', 'sample');

  const blank = on(b, 'blank'), answer = on(b, 'earlier', 37);
  ink(g, 'Target sentence', 1061, 418, 28, 1, P.lightCyan, 'left');
  ink(g, 'Do you honestly think', 1060, 478, 37, 1, P.white, 'left', 'sample');
  ink(g, 'I will want you to have a', 1060, 535, 37, 1, P.white, 'left', 'sample');
  g.rect([1063, 571, 376, 80], P.gold, 1.8, mix(.47 + .13 * on(b, 'selection'), 1, blank), true, true);
  g.line([1094, 622, 1407, 622], P.gold, 2, blank * until(b, 'earlier'));
  ink(g, 'miscarriage', 1251, 611, 43, answer, P.gold, 'center', 'sample');
  ink(g, '?', 1474, 610, 40, 1);
  const barred = on(b, 'alone') * until(b, 'earlier', 40);
  g.line([1541, 597, 1568, 624], P.coral, 3.4, barred);
  g.line([1541, 624, 1568, 597], P.coral, 3.4, barred);
  g.path([[1600, 350], [1600, 661], [1460, 661]], P.gold, 2.2, answer, true);
  bracket(g, 1063, 1439, 665, -10 - 8 * on(b, 'lens'), answer);
  anchor(g, '局部语境', 'Local Sentence Not Enough', 1678, 747, 29, local * until(b, 'positions'), 'right');
  const reread = travel(b, 'long', 'reasoning');
  bead(g, ...bridge(reread), 6.5, P.cyan, on(b, 'long') * until(b, 'reasoning'));
  anchor(g, '长程预测', 'Sharpens PPL for Long Context', 230, 747, 31, on(b, 'distant'));
  credit(g, source, on(b, 'lambada'));
}
