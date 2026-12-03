import {type Painter, at, between, block, brackets, ease, face, headings, ink, lettering,
  mix, P, percentAxis, plotY, span, trace} from './marks';

export const proTest: Painter = (g, b) => {
  headings(g, b, ['进阶测验', 'MMLU-Pro'], ['思维链', 'Chain of thought'], 'reason');
  const clean = at(b, 'removed', 54);
  face(g, [1045+94*clean, 296, 475, 79], 'Noisy / trivial', P.coral, 1-clean, 31);
  ink(g, 'Alternatives', 302, 229, 31, {align: 'left'});
  const spread = between(b, 'four', 'ten'), full = at(b, 'ten', 13);
  for (let i = 0; i < 10; i++) {
    const a = i < 4 ? 1 : i === 9 ? full : ease(5*spread-(i-4));
    const x = 313+i*132, y = 296;
    face(g, [x, y, 104, 79], 'ABCDEFGHIJ'[i], P.cyan, a, 38);
    block(g, [x+38, y+104, 28, 7], P.gold, a);
  }
  const end = mix(313+3*132+104, 313+9*132+104, spread);
  span(g, 312, end, 431, P.gold, .93, -10);
  trace(g, [[312,431],[313+3*132+104,431]], between(b,'expand','four'), P.gold);

  const reason = at(b, 'reason', 46), commit = at(b, 'letter', 28);
  face(g, [311, 475, 770, 78], 'Reasoning', P.purple, reason, 34);
  const wire: [number, number][] = [[1098, 514], [1350, 514]];
  g.line([1098, 514, 1350, 514], P.purple, 1.8, reason, true);
  trace(g, wire, between(b, 'reason', 'letter'), P.purple);
  face(g, [1370, 475, 233, 78], 'Letter', P.cyan, at(b,'conditions')*mix(.18,1,commit), 34);

  // A random draw uses 1 of N available choices. Its rail has a fixed unit length.
  const quarter = at(b, 'four', 12);
  const [four, ten] = lettering(ease((b.frame-b.row.cues.ten+12)/26));
  ink(g, 'Chance', 312, 616, 30, {align: 'left'});
  const left = 312, width = 523, y = 674;
  g.rect([left, y, width, 28], P.blue, 1.7, 1, true);
  block(g, [left, y, width*mix(.25, .1, full), 28], P.gold, quarter);
  for (const [n, a] of [[4, four], [10, ten]]) {
    for (let i = 1; i < n; i++) {
      const x = left+width*i/n;
      g.line([x, y+35, x, y+46], P.axis, 1.6, a, false);
    }
  }
  ink(g, '1 / 4', 397, 774, 43, {a: quarter*four, color: P.gold, role: 'formula'});
  ink(g, '1 / 10', 397, 774, 43, {a: ten, color: P.gold, role: 'formula'});

  // This second ruler measures the reported loss of accuracy between exams.
  const report = at(b, 'report', 35), lo = at(b, 'lower', 12), hi = at(b, 'upper', 12);
  ink(g, 'Accuracy drop', 1035, 616, 30, {a: report, align: 'left'});
  const x0 = 1037, scale = 14.2, base = 701;
  g.line([x0, base, 1606, base], P.axis, 1.8, report, false, true);
  g.line([x0, base-9, x0, base+9], P.axis, 1.8, report);
  ink(g, '0', x0, 748, 25, {a: report, role: 'number'});
  const x16 = x0+16*scale, x33 = x0+33*scale;
  const front = mix(x16, x33, between(b, 'lower', 'upper'));
  block(g, [x16, base-7, Math.max(.5, front-x16), 14], P.coral, lo);
  for (const [x, value, a] of [[x16, '16%', lo], [x33, '33%', hi]] as const) {
    g.line([x, base-16, x, base+14], P.coral, 2.2, a);
    ink(g, value, x, 751, 32, {a, role: 'number'});
  }
  span(g, x16, x33, 661, P.gold, at(b, 'harder'), 10);
  brackets(g, [1355, 462, 263, 105], at(b, 'helpful', 38), P.gold, 14);
};

export const movingTarget: Painter = (g, b) => {
  const pan = between(b, 'different', 'web');
  // The focus travels along the unused top edge. The two observations never share a trace.
  g.camera(1, -48*pan, 0);
  const chart = mix(1, .38, pan);
  headings(g, b, ['分数回升', 'Rising scores'], ['防搜索问答', 'GPQA'], 'graduate');
  percentAxis(g, 405, 1100, [0, 50, 100], chart);
  ink(g, 'MMLU-Pro accuracy', 405, 184, 34, {a: chart, align: 'left'});
  for (const [i, cue, value, stamp] of [[0, 'low', 33, 'Early'], [1, 'high', 88, 'Later']] as const) {
    const x = 601 + 331*i, y = plotY(value), a = at(b, cue, 14)*chart;
    const stampA = at(b, i === 0 ? 'early' : 'later', 18)*chart;
    face(g, [x-86, 752, 172, 71], stamp, P.blue, stampA, 28);
    g.line([x, 714, x, y+18], P.gold, 1.5, a*.54, false, false, true);
    block(g, [x-9, y-9, 18, 18], P.gold, a);
    ink(g, '≈ '+value+'%', x, y-48, 40, {a, color: P.gold, role: 'number'});
  }
  const above = at(b, 'ceiling', 34);
  g.path([[1026, plotY(100)], [1040, plotY(100)], [1040, plotY(88)], [1026, plotY(88)]],
    P.gold, 2, above*chart, true);
  const aperture: [number, number][] = [[1054, plotY(100)], [1218, plotY(100)], [1218, 447], [1283, 447]];
  g.path(aperture, P.blue, 2, .27, true);
  trace(g, aperture, pan, P.gold);
  const portal = at(b, 'different', 65);
  // Leave this question face in the position in which the readers find it.
  g.glass([1304, 358, 355, 186], P.blue, mix(.18, .95, portal));
  ink(g, 'Q', 1481, 451, 80, {a: mix(.18, 1, portal), role: 'sample'});
  const [searchable, gpqa] = lettering(at(b, 'graduate', 50));
  ink(g, 'Search access', 1481, 299, 33, {a: at(b, 'outside')*searchable});
  ink(g, 'GPQA', 1481, 299, 37, {a: at(b,'gpqa',13)});
  const lookup = at(b, 'lookup', 60), web = at(b, 'web', 54);
  face(g, [1357, 658, 248, 78], 'Web', P.blue, lookup*(1-.82*gpqa), 32);
  const retrieval: [number, number][] = [[1481, 643], [1481, 560]];
  trace(g, retrieval, lookup, P.lightCyan, 1-.82*gpqa);
  brackets(g, [1290, 345, 383, 212], mix(web, .23, at(b, 'reasoning', 45))*(1-gpqa));
};
