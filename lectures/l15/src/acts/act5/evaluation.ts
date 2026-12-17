import {
  P,
  caption,
  clamp,
  crossMark,
  gradBar,
  heroDot,
  mix,
  node,
  number,
  panelGrad,
  sourceNote,
  subtleCamera,
  tick,
  type Point,
  type Scene,
} from './geometry';

export const lawyer: Scene = (g, b) => {
  subtleCamera(g, b, 1.012);
  const recruit = b.fade('recruit', 0.9);
  const exp = b.fade('expertise', 0.9);
  const cite = b.fade('cite', 0.9);
  const rule = b.fade('bluebook', 1.0);
  const err = b.fade('generalist', 0.9);
  const vetted = b.fade('vetted', 0.9);
  const fraud = b.fade('fraud', 1.0);
  const human = b.fade('human', 1.0);
  const script = b.fade('script', 1.0);

  // Upper Stage: Open Bluebook Legal Folio + Precision Pinpoint Citation Ruler.
  const leftPage: Point[] = [
    [165, 185], [470, 152], [548, 178], [548, 466], [470, 442], [165, 474],
  ];
  const rightPage: Point[] = [
    [548, 178], [626, 152], [925, 170], [925, 456], [626, 440], [548, 466],
  ];
  g.poly(leftPage, {fill: P.blue, fill2: P.cyan, line: P.lightCyan, st: 2.2, a: 0.72 + 0.28 * exp, fillAlpha: 0.16, main: true});
  g.poly(rightPage, {fill: P.cyan, fill2: P.blue, line: P.lightCyan, st: 2.2, a: 0.72 + 0.28 * exp, fillAlpha: 0.14, main: true});
  g.line([548, 178, 548, 466], P.lightCyan, 2.2, 0.88, false, true);

  caption(g, 'The Bluebook', 352, 265, 32, 0.95, 'center', P.white);
  caption(g, '法律引证蓝皮书', 352, 336, 26, 0.85, 'center', P.lightCyan);
  caption(g, '隐性专业知识', 352, 396, 22, 0.4 + 0.6 * exp, 'center', P.gold);

  // Citation anatomy on the right page.
  number(g, 'v.', 634, 272, 34, 0.95, P.gold);
  number(g, 'U.S.', 782, 272, 34, 0.95, P.cyan);
  g.line([592, 324, 882, 324], P.axis, 2, 0.9, false, true);
  caption(g, '案名', 634, 372, 23, 0.85, 'center', P.gloss);
  caption(g, '判例集缩写', 782, 372, 23, 0.85, 'center', P.lightCyan);

  // Clean horizontal magnification beam from the folio citation to the verification ruler.
  g.poly(
    [
      [925, 250],
      [1055, 224],
      [1055, 294],
      [925, 314],
    ],
    {fill: P.blue, fill2: P.cyan, a: 0.24 + 0.45 * cite, fillAlpha: 0.14, main: false},
  );
  g.bezier([925, 250], [978, 240], [1005, 232], [1055, 224], P.lightCyan, {st: 1.4, a: 0.35 + 0.5 * cite, t: clamp(0.25 + 0.75 * cite), dashed: true});
  g.bezier([925, 314], [978, 306], [1005, 298], [1055, 294], P.lightCyan, {st: 1.4, a: 0.35 + 0.5 * cite, t: clamp(0.25 + 0.75 * cite), dashed: true});

  // Right Upper: Citation Verification Ruler.
  caption(g, '核验位置', 1055, 168, 26, 0.88, 'left', P.white);
  g.line([1055, 294, 1755, 294], P.gloss, 2.2, 0.92, false, true);
  for (let i = 0; i <= 20; i++) {
    const tx = 1055 + i * 35;
    const h = i % 5 === 0 ? 28 : 13;
    g.line([tx, 294, tx, 294 - h], P.gloss, i % 5 === 0 ? 2 : 1.3, 0.8, false, false);
  }
  caption(g, '缩写', 1230, 342, 24, 0.85, 'center', P.coral);
  caption(g, '页码与效力', 1580, 342, 24, 0.85, 'center', P.green);

  // Generalist cursor stops short at surface abbreviation.
  const genX = mix(1075, 1230, cite);
  g.poly(
    [[genX - 10, 246], [genX + 10, 246], [genX, 264]],
    {fill: P.coral, line: P.coral, st: 1.5, a: cite, fillAlpha: 0.9, main: false},
  );

  // Practicing lawyer cursor locks accurately onto pinpoint page rule + focal hero dot #1.
  const lawX = mix(1110, 1580, rule);
  g.poly(
    [[lawX - 11, 238], [lawX + 11, 238], [lawX, 258]],
    {fill: P.green, line: P.green, st: 1.5, a: rule, fillAlpha: 0.9, main: false},
  );
  heroDot(g, lawX, 294, 7.5, P.green, rule, 7);

  // Comparison badges (clean panelGrad, zero g.glass).
  panelGrad(g, [1055, 392, 315, 76], P.coral, P.orange, P.coral, 0.4 + 0.6 * err, 'x', 0.16);
  caption(g, '普通众包', 1090, 430, 25, 0.55 + 0.45 * err, 'left', P.white);
  crossMark(g, 1325, 430, P.coral, err, 1.0);

  panelGrad(g, [1415, 392, 340, 76], P.green, P.blue, P.green, 0.4 + 0.6 * rule, 'x', 0.18);
  caption(g, '执业律师', 1450, 430, 25, 0.55 + 0.45 * rule, 'left', P.white);
  tick(g, 1705, 430, P.green, rule, 1.1);

  // Horizontal Separator.
  g.line([165, 524, 1755, 524], P.axis, 1.2, 0.65, false, true);

  // Lower Stage: Anti-Fraud Verification Barrier.
  panelGrad(g, [165, 610, 325, 118], P.coral, P.orange, P.coral, 0.45 + 0.55 * script, 'x', 0.22);
  caption(g, '廉价模型脚本', 327, 669, 29, 0.55 + 0.45 * script, 'center', P.white);

  // Incoming script traffic blocked at the shield.
  for (let i = 0; i < 3; i++) {
    const sy = 640 + i * 29;
    g.bezier([490, sy], [610, sy], [690, 669], [790, 669], P.coral, {
      st: 2.4,
      a: 0.3 + 0.7 * script,
      t: clamp(0.25 + 0.75 * script),
      dashed: true,
      arrow: i === 1,
      main: true,
    });
  }

  // Vector Security Shield (g.poly translucent fill + crisp outline).
  const shield: Point[] = [
    [905, 578], [978, 604], [970, 686], [944, 728], [905, 756],
    [866, 728], [840, 686], [832, 604],
  ];
  g.poly(shield, {
    fill: P.green,
    fill2: P.blue,
    line: P.green,
    st: 3,
    a: 0.45 + 0.55 * fraud,
    fillAlpha: 0.2,
    main: true,
  });
  tick(g, 905, 666, P.green, 0.35 + 0.65 * fraud, 1.85);
  caption(g, '背景核验防线', 905, 796, 25, 0.45 + 0.55 * vetted, 'center', P.green);

  // Clean verified human path to expert judgment panel + focal hero dot #2.
  g.bezier([982, 669], [1085, 669], [1145, 669], [1238, 669], P.green, {
    st: 3.2,
    a: 0.3 + 0.7 * human,
    t: clamp(0.2 + 0.8 * human),
    arrow: true,
    main: true,
  });
  heroDot(g, mix(988, 1230, human), 669, 7, P.green, human, 6);

  panelGrad(g, [1255, 610, 500, 118], P.green, P.cyan, P.green, 0.45 + 0.55 * Math.max(recruit, human), 'x', 0.22);
  caption(g, '博士、医生与执业律师', 1505, 648, 25, 0.45 + 0.55 * recruit, 'center', P.lightCyan);
  caption(g, '专家独立判断', 1505, 694, 30, 0.5 + 0.5 * human, 'center', P.white);
};

export const ranks: Scene = (g, b) => {
  subtleCamera(g, b, 1.012);
  const cost = b.fade('cost', 0.9);
  const comp = b.fade('compare', 1.2);
  const spear = b.fade('spearman', 0.9);
  const val = b.fade('value', 0.9);
  const inspect = b.fade('inspect', 1.0);
  const avg = b.fade('average', 0.9);
  const pair = b.fade('pair', 1.6);

  // Left Stage: System-Level Spearman Rank Correlation Plot (AlpacaFarm).
  caption(g, '模型评审胜率', 165, 148, 27, 0.9, 'left', P.white);
  g.tex('\\rho = 0.98', 815, 148, 42, 'formula', {color: P.gold, a: 0.2 + 0.8 * Math.max(spear, val), write: val});

  // Subtle 1/10 cost badge using pure LaTeX + Chinese gloss.
  g.tex('\\approx \\tfrac{1}{10}', 485, 148, 30, 'formula', {color: P.green, a: cost, write: cost});
  caption(g, '成本', 575, 148, 24, cost, 'left', P.green);

  // Plot axes.
  g.line([230, 705, 230, 215], P.white, 2.2, 0.9, true, true);
  g.line([230, 705, 895, 705], P.white, 2.2, 0.9, true, true);
  for (let i = 1; i <= 4; i++) {
    const gy = 705 - i * 108;
    g.line([230, gy, 885, gy], P.axis, 1, 0.4, false, true, true);
  }
  caption(g, '人类评审胜率', 890, 754, 24, 0.88, 'right', P.gloss);

  // Luminous diagonal rank corridor (g.poly) + regression line.
  const x0 = 285, y0 = 648, dx = 76, dy = 52;
  const corridor: Point[] = [
    [x0 - 24, y0 - 24],
    [x0 + dx * 7 + 22, y0 - dy * 7 - 54],
    [x0 + dx * 7 + 22, y0 - dy * 7 + 26],
    [x0 - 24, y0 + 48],
  ];
  g.poly(corridor, {fill: P.blue, fill2: P.cyan, a: 0.35 + 0.45 * comp, fillAlpha: 0.14, main: true});
  g.line([x0 - 18, y0 + 12, x0 + dx * 7 + 20, y0 - dy * 7 - 14], P.cyan, 2.6, 0.4 + 0.6 * comp, false, true);

  const systemRanks = [0, 1, 2, 4, 3, 5, 6, 7];
  systemRanks.forEach((r, i) => {
    const px = x0 + dx * i;
    const py = y0 - r * dy;
    node(g, px, py, 9, P.cyan, 0.35 + 0.65 * comp);
  });

  // Focal hero dot #1 gliding smoothly along the diagonal rank trend.
  const hIdx = mix(0.5, 6, comp);
  heroDot(g, x0 + dx * hIdx, y0 - dy * hIdx, 8, P.gold, comp * (1 - inspect * 0.45), 7);

  // Highlight one single system node (i = 6) and expand it cleanly into the 10x10 matrix.
  const sx = x0 + dx * 6;
  const sy = y0 - dy * 6;
  g.rect([sx - 20, sy - 20, 40, 40], P.gold, 2.4, inspect, true);
  g.poly(
    [
      [sx + 20, sy - 18],
      [1152, 212],
      [1152, 663],
      [sx + 20, sy + 18],
    ],
    {fill: P.gold, fill2: P.cyan, a: inspect * 0.78, fillAlpha: 0.1, main: false},
  );
  g.bezier([sx + 20, sy - 18], [955, sy - 42], [1035, 212], [1152, 212], P.gold, {
    st: 1.8,
    a: inspect * 0.85,
    t: inspect,
    dashed: true,
    main: true,
  });
  g.bezier([sx + 20, sy + 18], [955, sy + 42], [1035, 663], [1152, 663], P.gold, {
    st: 1.8,
    a: inspect * 0.85,
    t: inspect,
    dashed: true,
    main: true,
  });

  // Right Stage: 10x10 Individual Response-Pair Matrix (luminous gradBars).
  caption(g, '单个系统的逐对判断记录', 1425, 148, 28, 0.45 + 0.55 * inspect, 'center', P.white);
  caption(g, '多提示平均排序', 555, 794, 22, avg, 'center', P.lightCyan);

  const gx = 1155;
  const gy = 212;
  const step = 46;
  const cellW = 37;
  for (let r = 0; r < 10; r++) {
    const rowOn = clamp((pair * 1.4 - r * 0.05) * 1.6);
    for (let c = 0; c < 10; c++) {
      const agree = (r * 7 + c * 13 + r * c) % 11 >= 3;
      const cx = gx + c * step;
      const cy = gy + r * step;
      g.rect([cx, cy, cellW, cellW], P.axis, 1, 0.48, true);
      if (rowOn > 0.01) {
        gradBar(
          g,
          [cx + 1, cy + 1, cellW - 2, cellW - 2],
          agree ? P.green : P.coral,
          agree ? P.blue : P.orange,
          0.86 * rowOn,
          'y',
          '',
        );
      }
    }
  }

  // Crisp legend & LaTeX warning below matrix.
  node(g, 1180, 718, 8, P.green, 0.45 + 0.55 * pair);
  caption(g, '一致', 1204, 718, 24, 0.55 + 0.45 * pair, 'left', P.white);
  node(g, 1340, 718, 8, P.coral, 0.45 + 0.55 * pair);
  caption(g, '分歧', 1364, 718, 24, 0.55 + 0.45 * pair, 'left', P.white);

  g.tex('\\rho = 0.98 \\neq 98\\%', 1625, 718, 30, 'formula', {
    color: P.coral,
    a: pair,
    write: pair,
  });

  sourceNote(g, 'AlpacaFarm (Dubois et al., 2023)', 165, 845, 0.4 + 0.6 * cost, 'left');
  sourceNote(g, '逐对记录为示例', 1730, 845, inspect, 'right');
};
