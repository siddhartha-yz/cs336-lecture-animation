import {texWithGloss} from '../../instruments';
import {Clock, Stage, mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {along, arcPoints, credit, type Point} from './drawing';

// Scene 9: helpful_truthful_harmless — Luminous Barycentric HHH Triad & Real-Query Tension.
export function criteria(g: Stage, b: Clock) {
  const appendixA = b.fade('appendix', 0.8);
  const rubricA = b.fade('rubric', 0.9);
  const helpfulA = b.fade('helpful', 0.9);
  const clarityA = b.fade('clarity', 0.7);
  const contextA = b.fade('context', 0.7);
  const conciseA = b.fade('concise', 0.7);
  const truthA = b.fade('truth', 0.9);
  const safeA = b.fade('safe', 0.9);
  const balanceA = b.fade('balance', 2.0);
  const messyA = b.fade('messy', 1.1);

  const top: Point = [960, 198];
  const left: Point = [410, 728];
  const right: Point = [1510, 728];
  const corners = [top, left, right] as const;
  const colors = [P.cyan, P.green, P.gold] as const;
  const weights = [helpfulA, truthA, safeA] as const;
  const center: Point = [960, (top[1] + 2 * left[1]) / 3];

  // Soft translucent vertex wash polygons inside the simplex (zero glass boxes!).
  const midTL = along(top, left, 0.5);
  const midTR = along(top, right, 0.5);
  const midLR = along(left, right, 0.5);
  g.poly([top, midTL, center, midTR], {
    fill: P.blue,
    fill2: P.cyan,
    a: 0.14 + 0.16 * helpfulA,
    fillAlpha: 0.65,
    main: false,
  });
  g.poly([left, midLR, center, midTL], {
    fill: P.green,
    fill2: P.blue,
    a: 0.14 + 0.16 * truthA,
    fillAlpha: 0.65,
    main: false,
  });
  g.poly([right, midTR, center, midLR], {
    fill: P.gold,
    fill2: P.orange,
    a: 0.14 + 0.16 * safeA,
    fillAlpha: 0.65,
    main: false,
  });

  // Barycentric contour gridlines & crisp outer simplex frame (main apparatus).
  for (let i = 0; i < 3; i++) {
    const aPt = corners[i];
    const cPt = corners[(i + 1) % 3];
    const dPt = corners[(i + 2) % 3];
    g.path([aPt, cPt], P.gloss, 2.2, 0.85, true);
    for (const frac of [0.25, 0.5, 0.75]) {
      g.path([along(aPt, cPt, frac), along(aPt, dPt, frac)], colors[i], 1.1, 0.18 + 0.22 * weights[i]);
    }
  }

  // Dynamic equilibrium cursor pulled sequentially by Helpful -> Truthful -> Harmless, then oscillating under messy queries.
  const pulled = along(
    along(along(along(center, top, 0.62 * helpfulA), left, 0.64 * truthA), right, 0.62 * safeA),
    center,
    0.92 * balanceA,
  );
  const oscX = 28 * Math.sin(b.frame * 0.065) * messyA;
  const oscY = 20 * Math.cos(b.frame * 0.092) * messyA;
  const cursor: Point = [pulled[0] + oscX, pulled[1] + oscY];

  // Curved tension arcs from each active vertex to the moving balance point.
  corners.forEach((cPt, i) => {
    const midC = along(cPt, cursor, 0.5);
    const ctrl: Point = [midC[0] + (i === 1 ? -28 : i === 2 ? 28 : 0), midC[1] - 18];
    g.bezier(cPt, ctrl, ctrl, cursor, colors[i], {
      st: 3.0,
      a: weights[i],
      t: weights[i],
      main: false,
    });
    g.dot(cPt[0], cPt[1], 11, colors[i], 0.42 + 0.58 * weights[i], true);
  });

  // Focal hero equilibrium dot with restrained glow.
  g.path(arcPoints(cursor[0], cursor[1], 20, 0, 2 * Math.PI, 36), P.white, 1.4, 0.48 * rubricA, false);
  g.dot(cursor[0], cursor[1], 8.5, P.gold, rubricA, false, 7);

  // Clean vertex titles (no middot spam, ample breathing room).
  g.text('有用性', 960, 114, 34, 'anchor', {color: P.lightCyan, a: 0.55 + 0.45 * helpfulA});
  g.text('Helpful', 960, 152, 22, 'gloss', {font: 'math', color: P.gloss, a: 0.55 + 0.45 * helpfulA});

  g.text('真实性', 370, 760, 32, 'anchor', {align: 'right', color: P.green, a: 0.55 + 0.45 * truthA});
  g.text('避免事实幻觉', 370, 798, 22, 'gloss', {align: 'right', color: P.gloss, a: truthA});

  g.text('无害性', 1550, 760, 32, 'anchor', {align: 'left', color: P.gold, a: 0.55 + 0.45 * safeA});
  g.text('稳妥拒绝风险', 1550, 798, 22, 'gloss', {align: 'left', color: P.gloss, a: safeA});

  // Three clean right-flank Helpfulness sub-criteria ticks.
  const subItems: readonly [string, number, number][] = [
    ['清晰表达', 228, clarityA],
    ['国际语境', 274, contextA],
    ['简洁简练', 320, conciseA],
  ];
  subItems.forEach(([lbl, sy, sa]) => {
    if (sa <= 0) return;
    g.line([1215, sy - 10, 1215, sy + 10], P.cyan, 3.5, sa);
    g.text(lbl, 1235, sy, 24, 'gloss', {align: 'left', color: P.white, a: sa});
  });

  credit(g, 'Ouyang et al., 2022 — InstructGPT Appendix', appendixA);
}

// Scene 10: bard_uses_a_scale — Shared Values Crown -> Diverging Optical Measurement Stage (ZERO g.glass).
export function bard(g: Stage, b: Clock) {
  const commonA = b.fade('common', 0.85);
  const accA = b.fade('accuracy', 0.7);
  const cohA = b.fade('coherence', 0.7);
  const conA = b.fade('concise', 0.7);
  const ordA = b.fade('ordinal', 1.0);
  const binA = b.fade('binary', 1.0);
  const sigA = b.fade('signal', 0.85);

  // Top shared rubric values crown (y=120..202).
  const values: readonly [string, string, number, number][] = [
    ['事实准确', 'Accuracy', 480, accA],
    ['逻辑连贯', 'Coherence', 960, cohA],
    ['简洁易读', 'Concise readability', 1440, conA],
  ];
  values.forEach(([cn, en, vx, va]) => {
    const a = 0.45 + 0.55 * va;
    g.text(cn, vx, 124, 28, 'anchor', {color: P.white, a});
    g.text(en, vx, 158, 20, 'gloss', {font: 'math', color: P.gloss, a});
    g.gradRect([vx - 130, 184, 260, 5], P.purple, P.cyan, {
      dir: 'x',
      line: P.purple,
      st: 0,
      a: 0.35 + 0.65 * va,
      main: true,
    });
  });

  // Two diverging optical zoomRibbons splitting shared prose values into two different data signals.
  g.zoomRibbon([760, 950, 204], [430, 620, 326], P.purple, {
    fill2: P.magenta,
    line: P.purple,
    st: 1.8,
    a: 0.75 * commonA,
    fillAlpha: 0.2,
    t: commonA,
    main: false,
  });
  g.zoomRibbon([970, 1160, 204], [1300, 1490, 326], P.cyan, {
    fill2: P.blue,
    line: P.cyan,
    st: 1.8,
    a: 0.75 * commonA,
    fillAlpha: 0.2,
    t: commonA,
    main: false,
  });

  // LEFT STAGE: Google Bard — Ascending 5-Level Ordinal Likert Staircase.
  g.text('Google Bard', 525, 366, 30, 'anchor', {font: 'math', color: P.purple, a: 0.6 + 0.4 * ordA});
  g.text('有序李克特量表', 525, 402, 22, 'gloss', {color: P.gloss, a: ordA});

  const baseY = 678;
  g.line([230, baseY, 820, baseY], P.gloss, 1.8, 0.85, false, true);
  for (let i = 0; i < 5; i++) {
    const cx = 305 + i * 110;
    const h = (44 + i * 38) * (0.35 + 0.65 * ordA);
    g.gradRect([cx - 34, baseY - h, 68, h], P.pink, P.purple, {
      dir: 'y',
      line: P.purple,
      st: 1.3,
      a: 0.32 + 0.62 * ordA,
      main: true,
    });
    g.tex(String(i + 1), cx, baseY + 32, 26, 'formula', {color: P.white, a: 0.45 + 0.55 * ordA});
  }
  // Smooth floating gold dot gliding across the 5 ordered rungs.
  const rungU = mix(0, 3.6, ordA);
  const dotX = 305 + rungU * 110;
  const dotY = baseY - (44 + rungU * 38) - 18;
  g.dot(dotX, dotY, 7.5, P.gold, ordA, false, 6);

  // RIGHT STAGE: InstructGPT — Binary Pairwise Head-to-Head Choice.
  g.text('InstructGPT', 1395, 366, 30, 'anchor', {font: 'math', color: P.cyan, a: 0.6 + 0.4 * binA});
  g.text('成对两两比较', 1395, 402, 22, 'gloss', {color: P.gloss, a: binA});

  g.line([1100, baseY, 1690, baseY], P.gloss, 1.8, 0.85, false, true);
  const hA = mix(145, 205, binA);
  const hB = mix(145, 118, binA);
  g.gradRect([1190, baseY - hA, 146, hA], P.green, P.cyan, {
    dir: 'y',
    line: P.green,
    st: 1.8,
    a: 0.48 + 0.48 * binA,
    main: true,
  });
  g.gradRect([1454, baseY - hB, 146, hB], P.blue, P.purple, {
    dir: 'y',
    line: P.gloss,
    st: 1.2,
    a: 0.42 + 0.44 * binA,
    main: true,
  });
  g.tex('A', 1263, baseY - hA * 0.5, 42, 'formula', {color: P.white, a: 0.6 + 0.4 * binA});
  g.tex('B', 1527, baseY - hB * 0.5, 42, 'formula', {color: P.white, a: 0.6 + 0.4 * binA});
  g.tex('\\succ', 1395, baseY - 125, 36, 'formula', {color: P.gold, a: binA});
  g.dot(1263, baseY - hA - 18, 7.5, P.gold, binA, false, 6);

  // Bottom statistical information contrast (unified LaTeX, zero raw ASCII!).
  g.tex(`\\textcolor{${P.purple}}{1 < 2 < 3 < 4 < 5}`, 525, 788, 34, 'formula', {a: sigA, write: sigA});
  g.text('绝对分档信号', 525, 836, 22, 'gloss', {color: P.gloss, a: sigA});

  g.tex('\\ne', 960, 788, 38, 'formula', {color: P.gold, a: sigA});

  g.tex(`\\textcolor{${P.green}}{A} \\;\\succ\\; \\textcolor{${P.gloss}}{B}`, 1395, 788, 36, 'formula', {
    a: sigA,
    write: sigA,
  });
  g.text('相对排序信号', 1395, 836, 22, 'gloss', {color: P.gloss, a: sigA});
}

// Scene 11: who_does_the_work — Outlier Demographic Spectrum + Bifurcated Wage Pyramid.
export function workforce(g: Stage, b: Clock) {
  const workA = b.fade('workforce', 0.8);
  const pyrA = b.fade('pyramid', 1.25);
  const survA = b.fade('survey', 0.85);
  const degA = b.fade('degree', 1.1);
  const baA = b.fade('bachelor', 1.0);
  const maA = b.fade('master', 1.0);
  const ageA = b.fade('age', 0.8);
  const modA = b.fade('modal', 1.1);
  const stageA = b.fade('stagecraft', 0.8);
  const payA = b.fade('pay', 0.85);
  const expA = b.fade('experts', 0.85);
  const baseA = b.fade('base', 0.85);

  // Subtle vertical spine separating survey demographics (left) and wage pyramid (right).
  g.line([960, 145, 960, 775], P.axis, 1.2, 0.7, false, true);

  // LEFT COLUMN: Oxford Economics / Outlier Platform Demographics.
  const left = 180;
  const barW = 700;
  g.line([left, 134, left, 160], P.cyan, 4, 0.7 + 0.3 * survA);
  g.text('Outlier 平台问卷', left + 18, 147, 28, 'anchor', {
    align: 'left',
    color: P.lightCyan,
    a: 0.7 + 0.3 * survA,
  });

  // Education track (texWithGloss fixes legacy raw ASCII `学历 n = 911`!).
  texWithGloss(g, '学历分布', 'n = 911', left, 232, 26, {
    align: 'left',
    glossColor: P.white,
    texColor: P.lightCyan,
    a: 0.45 + 0.55 * survA,
  });
  g.rect([left, 278, barW, 56], P.gloss, 1.5, 0.85, true);
  // 44% Bachelor's (blue -> cyan) + 32% Master's / Professional (purple -> magenta).
  if (baA > 0) {
    g.gradRect([left, 278, barW * 0.44 * baA, 56], P.blue, P.cyan, {
      dir: 'x',
      line: P.lightCyan,
      st: 1.2,
      a: 0.92 * baA,
      main: true,
    });
  }
  if (maA > 0) {
    g.gradRect([left + barW * 0.44, 278, barW * 0.32 * maA, 56], P.purple, P.magenta, {
      dir: 'x',
      line: P.pink,
      st: 1.2,
      a: 0.92 * maA,
      main: true,
    });
  }
  // 76% union bracket cleanly beneath the bar.
  const end76 = left + barW * 0.76;
  g.path(
    [
      [left, 348],
      [left, 364],
      [end76, 364],
      [end76, 348],
    ],
    P.gold,
    1.8,
    degA,
  );
  g.text('76%', (left + end76) / 2, 398, 34, 'number', {font: 'math', color: P.gold, a: degA});
  g.dot(end76, 306, 6.5, P.gold, degA, false, 5);

  // Clean non-overlapping education breakdown legend.
  g.gradRect([left, 444, 18, 18], P.blue, P.cyan, {dir: 'x', line: P.lightCyan, st: 0.6, a: baA, main: false});
  g.text('学士 44%', left + 28, 453, 24, 'anchor', {align: 'left', color: P.white, a: baA});
  g.gradRect([left + 235, 444, 18, 18], P.purple, P.magenta, {dir: 'x', line: P.pink, st: 0.6, a: maA, main: false});
  g.text('硕士或专业学位 32%', left + 263, 453, 24, 'anchor', {align: 'left', color: P.white, a: maA});

  // Age track (texWithGloss fixes legacy raw ASCII `年龄 n = 914` and middot spam!).
  texWithGloss(g, '年龄分布', 'n = 914', left, 558, 26, {
    align: 'left',
    glossColor: P.white,
    texColor: P.green,
    a: 0.4 + 0.6 * ageA,
  });
  g.rect([left, 604, barW, 48], P.gloss, 1.5, 0.85, true);
  if (modA > 0) {
    g.gradRect([left, 604, barW * 0.34 * modA, 48], P.green, P.cyan, {
      dir: 'x',
      line: P.green,
      st: 1.2,
      a: 0.92 * modA,
      main: true,
    });
  }
  g.text('34%', left + barW * 0.34 + 24, 628, 34, 'number', {
    align: 'left',
    font: 'math',
    color: P.green,
    a: modA,
  });
  g.text('35–44 岁最大众数档', left, 694, 25, 'anchor', {align: 'left', color: P.gloss, a: modA});

  // RIGHT COLUMN: Bifurcated Three-Tier Wage Pyramid (luminous architectural gradient polygons!).
  const apex: Point = [1370, 206];
  const baseL: Point = [1045, 748];
  const baseR: Point = [1695, 748];
  g.line([1045, 134, 1045, 160], P.gold, 4, 0.7 + 0.3 * workA);
  g.text('标注劳动力分层', 1063, 147, 28, 'anchor', {
    align: 'left',
    color: P.gold,
    a: 0.7 + 0.3 * workA,
  });

  const t1 = 0.36;
  const t2 = 0.68;
  const l1 = along(apex, baseL, t1);
  const r1 = along(apex, baseR, t1);
  const l2 = along(apex, baseL, t2);
  const r2 = along(apex, baseR, t2);

  // Tier 1 (Apex): > $100/hr doctors, lawyers & domain specialists.
  g.poly([apex, r1, l1], {
    fill: P.gold,
    fill2: P.orange,
    line: P.gold,
    st: 2.0,
    a: 0.25 + 0.72 * Math.max(pyrA * 0.5, expA),
    fillAlpha: 0.32 + 0.36 * expA,
    main: false,
  });
  // Tier 2 (Middle): >= $50/hr white-collar Project Stagecraft.
  g.poly([l1, r1, r2, l2], {
    fill: P.purple,
    fill2: P.blue,
    line: P.purple,
    st: 2.0,
    a: 0.25 + 0.72 * Math.max(pyrA * 0.5, stageA),
    fillAlpha: 0.26 + 0.32 * Math.max(stageA, payA),
    main: false,
  });
  // Tier 3 (Base): Low-wage crowd outsourcing tier.
  g.poly([l2, r2, baseR, baseL], {
    fill: P.axis,
    line: P.gloss,
    st: 1.8,
    a: 0.28 + 0.64 * Math.max(pyrA * 0.5, baseA),
    fillAlpha: 0.24 + 0.22 * baseA,
    main: false,
  });

  // Crisp outer pyramid wireframe & tier seams (main apparatus).
  g.path([baseL, apex, baseR, baseL], P.white, 2.2, 0.45 + 0.48 * pyrA, true);
  g.line([l1[0], l1[1], r1[0], r1[1]], P.gold, 2.0, 0.5 + 0.45 * pyrA);
  g.line([l2[0], l2[1], r2[0], r2[1]], P.purple, 2.0, 0.5 + 0.45 * pyrA);
  g.dot(apex[0], apex[1], 7, P.gold, expA, false, 6);

  // Clean tier readouts with LaTeX dollar figures.
  g.tex('> \\$100/\\text{hr}', 1370, 344, 28, 'formula', {color: P.gold, a: expA});
  g.line([1455, 294, 1525, 272], P.gold, 1.8, expA);
  g.text('医生与律师专家', 1538, 272, 24, 'anchor', {align: 'left', color: P.gold, a: expA});

  g.text('Project Stagecraft', 1370, 462, 25, 'anchor', {font: 'math', color: P.white, a: stageA});
  g.tex('\\ge \\$50/\\text{hr}', 1370, 514, 30, 'formula', {color: P.lightCyan, a: payA});

  g.text('底层低薪众包外包', 1370, 666, 26, 'anchor', {color: P.gloss, a: baseA});

  credit(g, 'Oxford Economics — Business Insider', survA);
}

// Scene 12: the_cost_of_checking — Dual Verification Leak & <1 Min Fact-Check Pressure Dial.
export function cost(g: Stage, b: Clock) {
  const trustA = b.fade('trust', 0.85);
  const checkA = b.fade('check', 0.85);
  const pasteA = b.fade('paste', 1.15);
  const timeA = b.fade('time', 0.85);
  const disputeA = b.fade('dispute', 0.85);
  const reviewA = b.fade('review', 2.4);
  const minA = b.fade('minute', 1.1);
  const drainA = b.fade('minute', 2.6);
  const corruptA = b.fade('corrupt', 0.65);
  const nextA = b.fade('next', 0.5);
  const judgesA = b.fade('judges', 0.7);

  // Center vertical divider.
  g.line([960, 155, 960, 725], P.axis, 1.2, 0.72, false, true);

  // LEFT STAGE: Authenticity Leak — Prompt -> ChatGPT Shortcut vs Human Verification.
  g.text('真实人工核验', 520, 162, 30, 'anchor', {color: P.purple, a: 0.6 + 0.4 * trustA});

  // Left Prompt pillar (open gradient strip, ZERO g.glass!).
  g.gradRect([186, 344, 154, 192], P.blue, P.cyan, {
    dir: 'y',
    line: P.lightCyan,
    st: 1.8,
    a: 0.34 + 0.56 * trustA,
    main: true,
  });
  g.text('Prompt', 263, 420, 28, 'anchor', {font: 'math', color: P.white, a: 0.75 + 0.25 * trustA});
  g.text('待标注提示', 263, 458, 22, 'gloss', {color: P.lightCyan, a: 0.75 + 0.25 * trustA});

  // Legitimate upper verification route (green).
  g.bezier([346, 392], [440, 260], [600, 260], [696, 392], P.green, {
    st: 3.0,
    a: 0.82 * checkA,
    t: checkA,
    arrow: true,
    main: true,
  });
  g.text('人工审读', 520, 272, 24, 'anchor', {color: P.green, a: checkA});

  // Illicit lower paste-into-ChatGPT shortcut route (coral dashed + moving alert dot).
  g.bezier([346, 488], [440, 610], [600, 610], [696, 488], P.coral, {
    st: 3.2,
    a: pasteA,
    t: pasteA,
    arrow: true,
    dashed: true,
    main: true,
  });
  const leakU = pasteA;
  const leakX =
    (1 - leakU) ** 3 * 346 +
    3 * (1 - leakU) ** 2 * leakU * 440 +
    3 * (1 - leakU) * leakU ** 2 * 600 +
    leakU ** 3 * 696;
  const leakY =
    (1 - leakU) ** 3 * 488 +
    3 * (1 - leakU) ** 2 * leakU * 610 +
    3 * (1 - leakU) * leakU ** 2 * 610 +
    leakU ** 3 * 488;
  g.dot(leakX, leakY, 8, P.gold, pasteA, false, 7);

  // Right ChatGPT node (open coral outline + subtle gradient accent).
  g.gradRect([704, 344, 166, 192], P.orange, P.coral, {
    dir: 'y',
    line: P.coral,
    st: 1.8,
    a: 0.22 + 0.68 * pasteA,
    main: true,
  });
  g.text('ChatGPT', 787, 420, 28, 'anchor', {font: 'math', color: P.white, a: 0.35 + 0.65 * pasteA});
  g.text('模型代答风险', 787, 458, 22, 'gloss', {color: P.gold, a: pasteA});

  g.text('严防模型代答', 520, 658, 26, 'anchor', {color: P.coral, a: pasteA});

  // RIGHT STAGE: Impossible < 1 min Fact-Check Pressure vs Multi-Paragraph Response.
  g.text('事实核查时限压榨', 1400, 162, 30, 'anchor', {color: P.coral, a: 0.45 + 0.55 * timeA});

  // Multi-paragraph claim stack (articulated factual claim dots + luminous segments, NO grey box!).
  const stackX = 1046;
  const claimYs = [256, 294, 332, 396, 434, 472, 536, 574, 612] as const;
  const claimLens = [235, 196, 250, 224, 260, 188, 242, 210, 172];
  const scanY = mix(248, 376, reviewA);

  claimYs.forEach((cy, i) => {
    const checked = Math.max(0, Math.min(1, (scanY - (cy - 16)) / 24)) * reviewA;
    const baseColor = i < 3 ? P.green : P.coral;
    const baseA = 0.45 + 0.5 * Math.max(timeA, disputeA);
    // Unchecked base track.
    g.gradRect([stackX + 26, cy - 5, claimLens[i], 10], P.gloss, P.axis, {
      dir: 'x',
      line: P.axis,
      st: 0,
      a: 0.52 * baseA,
      main: i === 0 || i === claimYs.length - 1,
    });
    // Verified green overlay on top rows reached by scanner.
    if (checked > 0) {
      g.gradRect([stackX + 26, cy - 5, claimLens[i], 10], P.green, P.cyan, {
        dir: 'x',
        line: P.green,
        st: 0,
        a: 0.88 * checked,
        main: false,
      });
    }
    // Smooth cross-fading claim status anchor dot (zero ternary color flip).
    g.dot(stackX + 8, cy, 5, baseColor, baseA * (1 - checked));
    g.dot(stackX + 8, cy, 5.5, P.green, baseA * checked);
  });

  // Moving golden fact-check scanner bar stalling early in the sprawling response.
  g.line([stackX - 4, scanY, stackX + 296, scanY], P.gold, 3.2, reviewA);
  g.text('长回复事实核查', stackX + 148, 668, 23, 'gloss', {color: P.gloss, a: Math.max(disputeA, reviewA)});

  // Precision circular 60-second countdown dial (x=1580, y=428, r=122).
  const dialX = 1580;
  const dialY = 428;
  const dialR = 120;
  const dialA = 0.35 + 0.65 * Math.max(timeA, minA);
  g.path(arcPoints(dialX, dialY, dialR, 0, 2 * Math.PI, 64), P.axis, 5.0, 0.72 * dialA, true);
  // Subtle 12-tick clock face.
  for (let k = 0; k < 12; k++) {
    const ang = -Math.PI / 2 + (2 * Math.PI * k) / 12;
    const p1: Point = [dialX + (dialR - 14) * Math.cos(ang), dialY + (dialR - 14) * Math.sin(ang)];
    const p2: Point = [dialX + (dialR - 4) * Math.cos(ang), dialY + (dialR - 4) * Math.sin(ang)];
    g.line([p1[0], p1[1], p2[0], p2[1]], P.gloss, k % 3 === 0 ? 2.4 : 1.4, 0.7 * dialA);
  }
  // Draining coral arc representing < 1 minute countdown.
  const remain = Math.max(0.06, 1 - 0.88 * drainA);
  const startA = -Math.PI / 2;
  const endA = startA + 2 * Math.PI * remain;
  g.path(arcPoints(dialX, dialY, dialR, startA, endA, 56), P.coral, 6.5, minA, true);
  const tipX = dialX + dialR * Math.cos(endA);
  const tipY = dialY + dialR * Math.sin(endA);
  g.dot(tipX, tipY, 8.5, P.gold, minA, false, 7);

  g.tex('< 1\\;\\text{min}', dialX, dialY, 36, 'formula', {color: P.white, a: minA, write: minA});
  g.text('Bard 合同工争议', dialX, 668, 23, 'gloss', {color: P.coral, a: disputeA});

  // Bottom synthesis: strictly non-overlapping sequential handoff (`corrupt` clears completely on `next` before `judges` rises!).
  const corruptOnlyA = corruptA * (1 - nextA);
  g.text('标注信号被源头污染', 960, 804, 30, 'anchor', {color: P.coral, a: corruptOnlyA});

  if (judgesA > 0) {
    g.text('换一批评审员', 860, 804, 30, 'anchor', {align: 'right', color: P.lightCyan, a: judgesA});
    g.line([886, 804, 1034, 804], P.gold, 2.8, judgesA, true);
    g.text('改写偏好信号', 1060, 804, 30, 'anchor', {align: 'left', color: P.gold, a: judgesA});
  }
}
