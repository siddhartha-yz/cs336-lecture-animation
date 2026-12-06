import {Clock, Stage, P, anchor, axes, bead, bracket, check, glass, ink, mix, on, ring,
  trace, travel, until, type Color, type Point} from './geometry';

function auditLock(g: Stage, x: number, y: number, color: Color, close: number) {
  const shackleY = y - 25 - 11 * (1 - close);
  trace(g, u => [x - 19 * Math.cos(Math.PI * u), shackleY - 20 * Math.sin(Math.PI * u)],
    color, 3, 1);
  g.line([x - 19, shackleY, x - 19, y - 10], color, 3);
  g.line([x + 19, shackleY, x + 19, shackleY + 15], color, 3);
  glass(g, [x - 31, y - 10, 62, 48], color);
  g.line([x, y + 7, x, y + 21], P.white, 2);
}

export function outputsVsBounds(g: Stage, b: Clock) {
  const inspect = on(b, 'inspect'), vae = on(b, 'vae'), proof = on(b, 'proof');
  const downstream = on(b, 'downstream'), answer = on(b, 'response'), grade = on(b, 'grade');
  // Two different obligations on one audit rail. The probability identity checks the
  // implementation; the separately latched inequality certifies what a VAE may report.
  ink(g, 'Distribution / Bound', 231, 147, 42, 1, P.white, 'left');
  g.line([293, 260, 293, 650], P.blue, 2.4, .82, false, true);
  for (const [y, color, a] of [[304, P.cyan, inspect], [558, P.purple, proof]] as const) {
    g.line([324, y, 381, y], color, 2, 1, false, true);
    auditLock(g, 293, y, color, a);
  }
  glass(g, [386, 221, 477, 168], P.blue);
  ink(g, 'Code audit', 416, 265, 29, mix(.64, 1, inspect), P.lightCyan, 'left');
  g.tex('\\sum_{v} P(v \\mid c) = 1', 416, 335, 34, 'formula', {align: 'left', color: P.white, a: mix(.60, 1, on(b, 'normalize'))});
  const audited = on(b, 'code', 42);
  for (let i = 0; i < 6; i++) {
    const fill = Math.min(1, Math.max(0, audited * 6 - i));
    g.data([692 + 22 * i, 255, 22 * fill, 15], P.green, .86 * fill);
  }
  glass(g, [386, 475, 477, 170], P.purple, mix(.39, 1, vae));
  ink(g, 'VAE', 416, 518, 29, vae, P.white, 'left');
  g.tex('\\operatorname{ELBO} \\le \\ln P(x)', 416, 590, 36, 'formula', {align: 'left', color: P.white, a: on(b, 'bound'), write: on(b, 'bound')});
  bracket(g, 391, 858, 675, -12, on(b, 'math'), P.purple);
  anchor(g, '核查似然界', 'Bounds Need Math Verification', 232, 739, 28, proof);
  g.line([945, 196, 945, 686], P.axis, 1.5, .81, false, true, true);

  anchor(g, '下游看回答', 'Downstream Grades Outputs', 1045, 149, 30, downstream);
  ink(g, 'Prompt', 1043, 203, 25, mix(.60, 1, downstream), P.lightCyan, 'left');
  glass(g, [1044, 242, 639, 93], P.cyan, mix(.43, 1, downstream));
  ink(g, 'When was Stanford founded?', 1076, 290, 36, on(b, 'prompt'), P.white, 'left', 'sample');
  g.path([[1121, 338], [1121, 391], [1172, 391]], P.cyan, 2, downstream, true);
  g.line([1142, 391, 1173, 391], P.cyan, 2.1, on(b, 'hand'), true, true);
  glass(g, [1191, 355, 290, 76], P.blue, mix(.42, 1, downstream));
  ink(g, 'Black-box API', 1336, 393, 30, mix(.56, 1, on(b, 'api')));
  g.path([[1482, 391], [1595, 391], [1595, 436]], P.green, 2, downstream, true);
  g.line([1595, 416, 1595, 437], P.green, 2, downstream, true, true);
  glass(g, [1044, 459, 639, 172], P.green, mix(.43, 1, downstream));
  ink(g, 'Response', 1080, 503, 27, mix(.58, 1, downstream), P.lightCyan, 'left');
  ink(g, 'Reference', 1429, 503, 27, mix(.56, 1, grade), P.lightCyan, 'left');
  ink(g, '1885', 1080, 578, 55, answer, P.white, 'left', 'sample');
  ink(g, '=', 1328, 578, 47, grade, P.green);
  ink(g, '1885', 1428, 578, 50, grade, P.white, 'left', 'sample');
  check(g, 1625, 579, on(b, 'direct'));
  bracket(g, 1044, 1683, 670, -11, grade, P.green);
  anchor(g, '无需内部概率', 'No Internal Prob Trust Needed', 1682, 739, 27, on(b, 'trust'), 'right');
}

function examFolio(g: Stage, b: Clock, a: number) {
  const leaf = on(b, 'bench'), open = on(b, 'real', 55), chosen = on(b, 'exams', 17);
  // The stacked forms open sideways, behind a fixed and fully legible face sheet.
  for (let i = 2; i > 0; i--) {
    const x = 1180 + i * 21 * open, y = 415 - i * 19 * open;
    const clipX = x + 446 - 21 * open, clipY = y + 19 * open;
    // Only the exposed edges of the rear leaves are visible through this angle.
    g.path([[x, clipY], [x, y], [x + 446, y], [x + 446, y + 291], [clipX, y + 291]],
      P.blue, 1.8, .83 * a, true);
  }
  glass(g, [1180, 415, 446, 291], P.blue, a);
  ink(g, 'Exam', 1211, 462, 36, a, P.white, 'left');
  ink(g, 'Stanford was founded in', 1210, 529, 29, leaf, P.white, 'left', 'sample');
  g.line([1213, 582, 1435, 582], P.gold, 2.2, leaf, false, true);
  ink(g, '.', 1459, 570, 31, leaf);
  for (let i = 0; i < 4; i++) {
    const xx = 1227 + i * 95;
    ring(g, xx, 649, 9, P.lightCyan, leaf, 1.7);
    ink(g, 'ABCD'[i], xx + 41, 649, 24, leaf);
  }
  bracket(g, 1171, 1635, 727, -11, chosen);
  anchor(g, '标准考卷', 'Next: Exam Benchmarks', 1681, 786, 31, on(b, 'next'), 'right');
}

export function smoothSignal(g: Stage, b: Clock) {
  const smooth = on(b, 'smooth'), fit = on(b, 'fit'), task = on(b, 'task');
  const route = (u: number): Point => [mix(279, 1023, u), 276 + 167 * (1 - Math.exp(-2.6 * u))];
  axes(g, 236, 1080, 223, 473);
  ink(g, 'Log loss', 235, 165, 40, 1, P.white, 'left');
  ink(g, 'Compute', 1078, 528, 27, 1, P.white, 'right');
  const reach = .18 + .42 * travel(b, 'engineering', 'scale') + .40 * travel(b, 'loss', 'compute');
  trace(g, route, P.blue, 4.7, 1, reach);
  for (const u of [.08, .25, .45, .68, .91]) {
    const [x, y] = route(u);
    g.line([x, 474, x, 484], P.axis, 1.5);
    g.line([x, y + 11, x, 460], P.blue, 1.3, .60 * smooth, false, true, true);
  }
  bead(g, ...route(reach), 7, P.cyan);
  anchor(g, '平滑缩放', 'Smooth Signal for Scaling', 236, 102, 31, on(b, 'scale'));
  glass(g, [1179, 168, 487, 149], P.green, mix(.52, 1, on(b, 'dev')));
  ink(g, 'Internal development', 1210, 211, 32, mix(.59, 1, on(b, 'dev')), P.white, 'left');
  g.tex('L(C) - L_\\infty \\propto C^{-\\alpha}', 1210, 273, 34, 'formula', {align: 'left', color: P.white, a: on(b, 'power'), write: on(b, 'power')});
  check(g, 1620, 272, fit);
  // Accuracy on a finite set can stay on a plateau while the loss continues to fall.
  g.line([237, 701, 1032, 701], P.axis, 1.8, 1, true, true);
  ink(g, 'Task accuracy', 236, 577, 29, mix(.6, 1, task), P.white, 'left');
  const plateau = (u: number): Point => [mix(273, 799, u), 638];
  trace(g, plateau, P.purple, 4, .82, mix(.18, 1, travel(b, 'fit', 'skeptic')));
  bead(g, ...plateau(1), 7, P.purple, task);
  ink(g, '?', 953, 640, 54, on(b, 'low'), P.gold);
  anchor(g, '低损失难服众', 'Hard to Convince Skeptics', 236, 766, 30, on(b, 'users'));
  // A power law above an irreducible floor straightens on these two log axes.
  // The exam folio uses the same footprint after the fitted line has cleared.
  const inset = on(b, 'dev') * until(b, 'real', 42);
  axes(g, 1219, 1645, 414, 663, inset);
  g.tex('\\log(L - L_\\infty)', 1198, 365, 28, 'formula', {align: 'left', color: P.white, a: inset});
  g.tex('\\log C', 1644, 711, 26, 'formula', {align: 'right', color: P.white, a: inset});
  const fitLine = (u: number): Point => [mix(1253, 1598, u), mix(454, 608, u)];
  const span = travel(b, 'scale', 'fit');
  trace(g, fitLine, P.blue, 3.7, inset, span);
  for (const t of [.12, .55]) {
    const [x1, y1] = fitLine(t), [x2, y2] = fitLine(t + .27);
    g.path([[x1, y1], [x2, y1], [x2, y2]], P.gold, 1.7, inset * fit, true);
  }
  const real = on(b, 'real');
  g.line([1037, 636, 1155, 636], P.gold, 2.6, on(b, 'convince'), true, true);
  examFolio(g, b, real);
  ink(g, 'Power-law fit', 695, 215, 27, fit * until(b, 'low'), P.lightCyan);
}
