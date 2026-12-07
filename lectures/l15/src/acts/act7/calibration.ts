import {Stage, Clock, P, on, mix, trace, type Point} from './geometry';

const BASE = 708;
const SIDE = 472;
const ORIGIN = 278;

const chart = (u: number, v: number): Point => [ORIGIN + SIDE * u, BASE - SIDE * v];
const diagonal = (u: number) => chart(u, u);
const pretrained = (u: number) => u + 0.011 * Math.sin(11 * u) * Math.sin(Math.PI * u);
const fitted = (u: number) => u * (0.5 + 0.30 * u * u);

function reliabilityPlot(g: Stage, pointsA: number) {
  // Subtle calibration corridor hugging y = x.
  const bandPts: Point[] = [];
  for (let i = 0; i <= 24; i++) {
    const u = i / 24;
    bandPts.push(chart(u, Math.min(1, u + 0.04)));
  }
  for (let i = 24; i >= 0; i--) {
    const u = i / 24;
    bandPts.push(chart(u, Math.max(0, u - 0.04)));
  }
  g.poly(bandPts, {fill: P.cyan, fill2: P.blue, fillAlpha: 0.12, a: pointsA, main: false});

  // Axes & clean percentage ticks.
  g.line([ORIGIN, BASE, ORIGIN, BASE - SIDE - 30], P.gloss, 2.2, 1, true, true);
  g.line([ORIGIN, BASE, ORIGIN + SIDE + 36, BASE], P.gloss, 2.2, 1, true, true);
  for (const t of [0, 0.5, 1]) {
    const [tx, ty] = diagonal(t);
    const pct = String(Math.round(100 * t)) + '%';
    g.line([ORIGIN - 10, ty, ORIGIN, ty], P.gloss, 2, 1, false, false);
    g.text(pct, ORIGIN - 54, ty, 23, 'number', {font: 'math', color: P.gloss});
    g.line([tx, BASE, tx, BASE + 10], P.gloss, 2, 1, false, false);
    g.text(pct, tx, BASE + 38, 23, 'number', {font: 'math', color: P.gloss});
  }
  g.text('实际准确率', ORIGIN, BASE - SIDE - 58, 26, 'anchor', {color: P.gloss});
  g.text('模型置信度', ORIGIN + SIDE / 2, BASE + 76, 26, 'anchor', {color: P.gloss});

  // Ideal calibration diagonal y = x.
  trace(g, diagonal, P.gloss, 1, 0.85, 2.2, true, 0, true);

  // Pretrained model points hugging the diagonal closely.
  trace(g, u => chart(u, pretrained(u)), P.cyan, 1, 0.72 * pointsA, 3, false, 0, true);
  for (let i = 1; i <= 9; i++) {
    const u = i / 10;
    const [x, y] = chart(u, pretrained(u));
    g.dot(x, y, 6.5, P.cyan, pointsA, true);
  }
}

export function confidence(g: Stage, b: Clock) {
  const data = on(b, 'pretrained', 74);
  const probe = on(b, 'ninety', 72);
  const question = on(b, 'question', 40);

  reliabilityPlot(g, data);

  // 90% confidence vertical probe rising cleanly from horizontal axis toward ideal diagonal.
  const [px, py] = diagonal(0.9);
  const tipY = mix(BASE, py + 34, probe);
  g.line([px, BASE, px, tipY], P.gold, 2.6, probe, false, true, true);
  g.dot(px, tipY, 9.5, P.gold, probe, true, 7);
  g.dot(px, tipY, 4.5, P.white, probe, false);

  // Right focal zone (y = 190..700): strictly clear of bottom-center countdown ring (960, 831..843)!
  const rx = 1365;
  g.gradRect([1045, 200, 640, 4], P.cyan, P.blue, {line: P.cyan, st: 0, a: 0.85, main: true});
  g.tex('y = x', rx, 276, 52, 'formula', {color: P.cyan});
  g.text('理想概率校准', rx, 342, 27, 'anchor', {color: P.gloss});

  g.gradRect([1085, 396, 560, 2], P.cyan, P.gold, {line: P.cyan, st: 0, a: 0.65, main: true});

  g.text('90%', rx, 488, 80, 'number', {font: 'math', color: P.gold, a: probe});
  g.rect([1085, 550, 560, 16], P.axis, 1.4, probe, false);
  g.gradRect([1085, 550, 560 * 0.9 * probe, 16], P.gold, P.orange, {
    line: P.white,
    st: 1,
    a: probe,
    main: true,
  });

  // Concise high-impact question kept cleanly in upper-right focal zone (y = 636, far from (960, 843)).
  g.text('真实正确率仍是 90% 吗？', rx, 636, 32, 'question', {color: P.white, a: question});
}

export function calibration(g: Stage, b: Clock) {
  const drop = on(b, 'open', 72);
  const pre = on(b, 'pre', 38);
  const post = on(b, 'post', 44);
  const study = on(b, 'study', 56);
  const warm = on(b, 'warm', 68);
  const explore = on(b, 'explore', 40);

  reliabilityPlot(g, 1);

  // Translucent overconfidence gap polygon between diagonal y = x and sagging PPO curve.
  const gapPts: Point[] = [];
  for (let i = 0; i <= 32; i++) {
    const u = i / 32;
    gapPts.push(diagonal(u));
  }
  for (let i = 32; i >= 0; i--) {
    const u = i / 32;
    gapPts.push(chart(u, mix(pretrained(u), fitted(u), drop)));
  }
  g.poly(gapPts, {fill: P.coral, fill2: P.orange, fillAlpha: 0.22 * drop, a: 1, main: false});

  // Sagging PPO reliability curve.
  trace(g, u => chart(u, mix(pretrained(u), fitted(u), drop)), P.coral, 1, drop, 4.5, false, 0, true);

  // Live 90% confidence gap drop marker.
  const [px, pyIdeal] = diagonal(0.9);
  const [, pyPost] = chart(0.9, mix(pretrained(0.9), fitted(0.9), drop));
  g.line([px, pyIdeal, px, pyPost], P.gold, 2.4, drop, false, true, true);
  g.dot(px, pyPost, 9.5, P.coral, drop, true, 7);
  g.dot(px, pyPost, 4.5, P.white, drop, false);

  // Upper-right: GPT-4 10x ECE jump rendered as luminous proportional gradient bars (no glass card).
  g.gradRect([980, 152, 760, 4], P.purple, P.coral, {line: P.purple, st: 0, a: 0.85, main: true});
  g.text('GPT-4 期望校准误差', 1360, 198, 30, 'anchor', {color: P.white});

  // Pretrained ECE = 0.007.
  const barX = 1152;
  const maxW = 440;
  g.text('预训练', barX - 24, 266, 25, 'anchor', {align: 'right', color: P.cyan, a: 0.55 + 0.45 * pre});
  g.gradRect([barX, 248, maxW * (0.007 / 0.074), 34], P.cyan, P.blue, {
    line: P.white,
    st: 1.2,
    a: 0.55 + 0.45 * pre,
    main: true,
  });
  g.text('0.007', barX + maxW * (0.007 / 0.074) + 22, 266, 32, 'number', {
    align: 'left',
    font: 'math',
    color: P.cyan,
    a: 0.55 + 0.45 * pre,
  });

  // PPO Post-trained ECE = 0.074 (~10x).
  g.text('PPO 后训练', barX - 24, 336, 25, 'anchor', {align: 'right', color: P.coral, a: post});
  g.gradRect([barX, 318, Math.max(4, maxW * post), 34], P.coral, P.orange, {
    line: P.white,
    st: 1.2,
    a: post,
    main: true,
  });
  g.text('0.074', barX + maxW + 22, 336, 32, 'number', {
    align: 'left',
    font: 'math',
    color: P.coral,
    a: post,
  });

  // Lower-right: Kadavath et al. (2022) 52B 5-shot MMLU temperature recalibration apparatus.
  g.line([980, 408, 1740, 408], P.axis, 1.4, 0.7 * study, false, true);
  g.text('52B 模型 5-shot MMLU', 1360, 456, 28, 'anchor', {color: P.white, a: study});

  // Mini calibration plot lifting cleanly back toward ideal diagonal as T warms from 1.0 -> 2.5.
  const mini = (u: number, v: number): Point => [1028 + 230 * u, 706 - 178 * v];
  g.path([mini(0, 1), mini(0, 0), mini(1, 0)], P.gloss, 2, study, true);
  trace(g, u => mini(u, u), P.gloss, 1, 0.75 * study, 1.5, true, 0, false);
  trace(g, u => mini(u, mix(fitted(u), pretrained(u), warm)), P.green, 1, study, 3.6, false, 0, true);

  // Temperature dial (T = 1.0 -> 2.5).
  const dcx = 1524;
  const dcy = 656;
  const dr = 84;
  const dialPt = (u: number): Point => [dcx + dr * Math.cos(Math.PI * (1 - u)), dcy - dr * Math.sin(Math.PI * u)];
  trace(g, dialPt, P.axis, 1, study, 4, false, 0, true);
  trace(g, u => dialPt(mix(0.16, 0.84, u * warm)), P.gold, 1, study * (0.2 + 0.8 * warm), 5, false, 0, false);
  const tip = dialPt(0.16 + 0.68 * warm);
  g.line([dcx, dcy, tip[0], tip[1]], P.gold, 3.8, study, false, true);
  g.dot(dcx, dcy, 6.5, P.white, study, false);
  g.dot(tip[0], tip[1], 7, P.gold, study, false, 6);
  g.text('T = ' + mix(1.0, 2.5, warm).toFixed(1), dcx, 718, 30, 'number', {
    font: 'math',
    color: P.gold,
    a: study,
  });

  // Footer: source cross-fading cleanly into Lecture 16 exploration handoff.
  g.text('Kadavath et al. (2022)', 1360, 818, 22, 'source', {
    color: P.gloss,
    a: study * (1 - explore),
  });
  g.text('保留策略熵，通向第 16 讲探索', 1360, 818, 27, 'anchor', {
    color: P.green,
    a: explore,
  });
}
