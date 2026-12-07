// Act 2 (l06_11..l06_20): Multinomial Event MLE, Engineering Methodology & High-Dim Lift toward SVM
// Refined 3B1B Cinema v3 (100% VISUAL_CONSTITUTION_v3 compliant, zero cards/headers/hard-cuts).
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurfaces3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {texWithGloss} from '../../instruments';
import {
  bilingualAnchor,
  breatheCam,
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawCross,
  drawGlowDot,
  drawRing,
  on,
  onAt,
  phaseSwap,
} from '../../kit';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {
  EMBED_WORDS,
  LIFT_RCUT,
  LIFT_ZCUT,
  RING_SAMPLES,
  VOCAB_COUNTS,
  circle3D,
  drawArchPortal,
  drawBraceH,
  drawCheckMark,
  drawStrike,
  paraboloidZ,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// s11 (#11): l06_11_multinomial_joint_likelihood (1882f)
// Variable-length email sequences flow into the Multinomial Joint Likelihood & Log-Sum MLE
// ---------------------------------------------------------------------------
function s11MultinomialJointLikelihood(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 2.0});
  const intro = b.intro(0.5);
  const emailsT = on(b, 'emails', 60);
  const outerT = on(b, 'outer', 54);
  const innerT = on(b, 'focus', 48);
  const priorT = on(b, 'prior', 48);
  const logT = on(b, 'log', 54);
  const closedT = on(b, 'closed', 42);

  // Left zone: 3 variable-length email token ribbons (n_1 = 4, n_2 = 12, n_3 = 7)
  const emails: readonly {
    y: number;
    idx: number;
    yVal: 0 | 1;
    len: number;
    c1: string;
    c2: string;
    tokens?: readonly string[];
  }[] = [
    {
      y: 235,
      idx: 1,
      yVal: 1,
      len: 4,
      c1: P.coral,
      c2: P.purple,
      tokens: ['1600', '800', '1600', '6200'],
    },
    {
      y: 390,
      idx: 2,
      yVal: 0,
      len: 12,
      c1: P.blue,
      c2: P.cyan,
    },
    {
      y: 545,
      idx: 3,
      yVal: 0,
      len: 7,
      c1: P.blue,
      c2: P.lightCyan,
    },
  ];

  // Subtle vertical spine connecting training examples i = 1..m
  g.line([118, 200, 118, 635], P.axis, 1.8, 0.55 * intro, false, true);
  g.tex('i = 1, \\dots, m', 118, 672, 23, 'formula', {color: P.gloss, a: 0.88 * intro});

  for (let ei = 0; ei < emails.length; ei++) {
    const em = emails[ei];
    const rowA = intro * mix(0.62, 1, onAt(b, 40 + ei * 65, 42));
    const revT = clamp((emailsT * 1.35) - ei * 0.14);
    const tileW = em.len === 4 ? 82 : em.len === 12 ? 32 : 48;
    const gap = em.len === 4 ? 10 : em.len === 12 ? 5 : 7;
    const totalW = em.len * tileW + (em.len - 1) * gap;
    const startX = 148;

    // Email index & class label above ribbon
    g.tex(`y^{(${em.idx})} = ${em.yVal}`, startX, em.y - 30, 22, 'formula', {
      color: em.idx === 1 ? P.coral : P.cyan,
      a: rowA,
      align: 'left',
    });
    g.tex(`n_{${em.idx}} = ${em.len}`, startX + Math.max(210, totalW), em.y - 30, 22, 'formula', {
      color: P.gold,
      a: rowA * mix(0.55, 1, emailsT),
      align: 'right',
    });

    // Draw variable-length token tiles
    for (let j = 0; j < em.len; j++) {
      const tx = startX + j * (tileW + gap);
      const tileA = rowA * mix(0.35, 1, ease(clamp(revT * 1.4 - (j / em.len) * 0.45)));
      const scanWave = innerT > 0 ? 0.5 + 0.5 * Math.sin(b.frame * 0.08 - j * 0.55 - ei * 1.2) : 0;
      g.gradRect([tx, em.y - 12, tileW, 48], em.c1, em.c2, {
        dir: 'x',
        line: em.c2,
        st: 1.2,
        a: tileA * (0.68 + 0.28 * scanWave * innerT),
        glow: 6 + 6 * scanWave * innerT,
        main: true,
      });
      if (em.tokens && em.tokens[j]) {
        g.text(em.tokens[j], tx + tileW * 0.5, em.y + 12, 20, 'number', {
          color: P.white,
          a: tileA * 0.95,
          font: 'mono',
        });
      }
    }

    // Flowing luminous bezier filament from each email sequence into the likelihood stage
    const endX = startX + totalW + 14;
    const flowT = ease(clamp(outerT * 1.25 - ei * 0.1));
    if (flowT > 0.01) {
      g.bezier(
        [endX, em.y + 12],
        [endX + 120, em.y + 12],
        [680, 315],
        [780, 315],
        em.idx === 1 ? P.coral : P.cyan,
        {st: 2.2, a: 0.72 * flowT, t: flowT, arrow: true, glow: 8, main: true},
      );
    }
  }

  // Ellipsis dots below email 3
  for (let d = 0; d < 3; d++) {
    g.dot(310, 616 + d * 18, 3.2, P.gloss, 0.55 * intro);
  }

  // Right zone: Unified Joint Likelihood formula (single g.tex with \textcolor)
  const eqX = 1295;
  const eqY = 305;
  if (outerT > 0.01) {
    g.tex(`\\mathcal{L}(\\phi_y,\\phi_{k|y=0},\\phi_{k|y=1}) = \\textcolor{${P.gold}}{\\prod_{i=1}^{m}} \\left( \\textcolor{${P.purple}}{\\prod_{j=1}^{n_i}} p(\\textcolor{${P.cyan}}{x_j^{(i)}} \\mid y^{(i)}) \\right) \\textcolor{${P.green}}{p(y^{(i)})}`,
      eqX,
      eqY,
      30,
      'formula',
      {color: P.white, a: intro * clamp(outerT * 2), write: outerT, glow: 6},
    );
  }

  // Color-linked luminous braces aligned dead-center beneath the 3 structural parts of L
  if (outerT > 0.7) {
    const ba = ease((outerT - 0.7) / 0.3);
    drawBraceH(g, 1245, 1312, 362, 1, P.gold, {a: ba * 0.9, depth: 12, glow: 8, main: true});
    g.text('m 封样本', 1278, 404, 21, 'gloss', {color: P.gold, a: ba * 0.92});
  }
  if (innerT > 0.05) {
    drawBraceH(g, 1326, 1528, 362, 1, P.purple, {a: innerT * 0.92, depth: 12, glow: 8, main: true});
    g.text('每封 n 词连乘', 1427, 404, 21, 'gloss', {color: P.purple, a: innerT * 0.92});
  }
  if (priorT > 0.05) {
    drawBraceH(g, 1545, 1640, 362, 1, P.green, {a: priorT * 0.92, depth: 12, glow: 8, main: true});
    g.text('类别先验', 1593, 404, 21, 'gloss', {color: P.green, a: priorT * 0.92});
  }

  // Logarithm wave zoomRibbon transforming products into clean sums
  if (logT > 0.02) {
    g.zoomRibbon([1245, 1640, 428], [1065, 1585, 502], P.green, {
      fill2: P.gold,
      line: P.green,
      st: 1.6,
      a: 0.85 * logT,
      fillAlpha: 0.16,
      t: logT,
      glow: 8,
      main: true,
    });
    g.tex('\\log', 1385, 464, 24, 'formula', {color: P.gold, a: logT, glow: 6});
    g.tex(`\\ell = \\textcolor{${P.gold}}{\\sum_{i=1}^{m}} \\left( \\textcolor{${P.purple}}{\\sum_{j=1}^{n_i}} \\log p(\\textcolor{${P.cyan}}{x_j^{(i)}} \\mid y^{(i)}) + \\textcolor{${P.green}}{\\log p(y^{(i)})} \\right)`,
      eqX,
      565,
      30,
      'formula',
      {color: P.white, a: clamp(logT * 2), write: logT, glow: 6},
    );
  }

  // Closed-form derivative badge at bottom right
  if (closedT > 0.02) {
    g.line([1045, 650, 1550, 650], P.green, 2.2, 0.72 * closedT, false, true, false, 8);
    texWithGloss(g, '闭式求导 · 无需迭代', '\\nabla \\ell = 0', 1295, 695, 25, {
      glossColor: P.green,
      texColor: P.gold,
      a: closedT,
      write: closedT,
    });
  }

  // Understated floating bilingual anchors above y=890
  bilingualAnchor(g, 'Variable Lengths', '变长文档集合', 360, 825, intro * mix(0.45, 1, emailsT), {size: 22, enColor: P.cyan});
  bilingualAnchor(g, 'Joint Likelihood', '联合似然', 960, 825, intro * mix(0.35, 1, outerT), {size: 22, enColor: P.gold});
  bilingualAnchor(g, 'Closed-Form MLE', '闭式求解', 1560, 825, intro * mix(0.25, 1, logT), {size: 22, enColor: P.green});
}

// ---------------------------------------------------------------------------
// s12 (#12): l06_12_multinomial_mle_meaning (1869f)
// Intuitive meaning of Multinomial MLE + 200 / 100,000 classroom example + Indicator 1{.}
// ---------------------------------------------------------------------------
function s12MultinomialMleMeaning(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 2.0});
  const intro = b.intro(0.5);
  const eqW = onAt(b, 18, 56);
  const denomT = on(b, 'denom', 48);
  const numerT = on(b, 'focus', 48);
  const exT = on(b, 'example', 52);
  const ratioT = on(b, 'ratio', 48);
  const ind1T = on(b, 'ind', 48);
  const ind2T = on(b, 'ind', 48, 90);

  // Top hero formula (single unified g.tex)
  g.tex(`\\textcolor{${P.purple}}{\\phi_{k \\mid y=0}} = \\frac{\\textcolor{${P.gold}}{\\sum_{i=1}^{m} \\mathbf{1}\\{y^{(i)}=0\\} \\sum_{j=1}^{n_i} \\mathbf{1}\\{x_j^{(i)}=k\\}}}{\\textcolor{${P.cyan}}{\\sum_{i=1}^{m} \\mathbf{1}\\{y^{(i)}=0\\}\\, n_i}}`,
    785,
    210,
    40,
    'formula',
    {color: P.white, a: intro, write: eqW, glow: 6},
  );

  // Floating numerator & denominator callout filaments to right side
  if (numerT > 0.02) {
    g.bezier([1245, 162], [1310, 152], [1355, 148], [1415, 148], P.gold, {
      st: 2.2,
      a: 0.85 * numerT,
      t: numerT,
      arrow: true,
      glow: 8,
      main: true,
    });
    g.text('词 k 出现的总次数', 1438, 138, 25, 'anchor', {color: P.gold, a: numerT, align: 'left'});
    g.text('Total Count of Word k', 1438, 170, 21, 'gloss', {color: P.gloss, a: numerT * 0.9, align: 'left'});
  }
  if (denomT > 0.02) {
    g.bezier([1165, 260], [1265, 270], [1345, 274], [1415, 274], P.cyan, {
      st: 2.2,
      a: 0.85 * denomT,
      t: denomT,
      arrow: true,
      glow: 8,
      main: true,
    });
    g.text('正常邮件总词数', 1438, 264, 25, 'anchor', {color: P.cyan, a: denomT, align: 'left'});
    g.text('All Tokens in Non-Spam (y = 0)', 1438, 296, 21, 'gloss', {color: P.gloss, a: denomT * 0.9, align: 'left'});
  }

  // Middle-left proportional token pool (100,000 tokens in y = 0 emails)
  const poolX = 140;
  const poolY = 440;
  const poolW = 980;
  const poolH = 74;
  const poolA = intro * mix(0.45, 1, denomT);

  g.text('全部正常邮件词元池 (y = 0)', poolX, poolY - 30, 24, 'anchor', {
    color: P.cyan,
    a: poolA,
    align: 'left',
  });
  g.text('100,000 tokens', poolX + poolW, poolY - 30, 23, 'number', {
    color: P.lightCyan,
    a: poolA * mix(0.45, 1, exT),
    align: 'right',
    font: 'mono',
  });

  // Main cyan gradient pool bar
  g.gradRect([poolX, poolY, poolW, poolH], P.blue, P.cyan, {
    dir: 'x',
    line: P.lightCyan,
    st: 1.6,
    a: poolA * 0.86,
    glow: 10,
    main: true,
  });

  // Document partition ticks inside the 100,000-token pool (representing variable n_i)
  const cuts = [0.09, 0.21, 0.30, 0.44, 0.56, 0.67, 0.78, 0.89];
  for (const frac of cuts) {
    const sx = poolX + frac * poolW;
    g.line([sx, poolY + 4, sx, poolY + poolH - 4], P.bg, 1.8, poolA * 0.55);
  }

  // Golden 200-token "drugs" highlight band + zoomRibbon callout downward
  if (exT > 0.02) {
    const sliceX = poolX + 340;
    const sliceW = 24;
    g.gradRect([sliceX, poolY - 4, sliceW, poolH + 8], P.gold, P.yellow, {
      dir: 'y',
      line: P.white,
      st: 1.8,
      a: exT,
      glow: 14,
      main: true,
    });

    // Zoom ribbon fanning down from the 200-token golden slice into magnified strip
    const magX0 = 270;
    const magX1 = 620;
    const magY = 605;
    g.zoomRibbon([sliceX, sliceX + sliceW, poolY + poolH + 4], [magX0, magX1, magY], P.gold, {
      fill2: P.orange,
      line: P.gold,
      st: 1.8,
      a: 0.9 * exT,
      fillAlpha: 0.24,
      t: exT,
      glow: 8,
      main: true,
    });
    g.gradRect([magX0, magY, magX1 - magX0, 48], P.gold, P.orange, {
      dir: 'x',
      line: P.gold,
      st: 1.6,
      a: 0.92 * exT,
      glow: 10,
      main: true,
    });
    g.text('"drugs" · 200 次', (magX0 + magX1) * 0.5, magY + 24, 24, 'number', {
      color: P.bg,
      a: exT,
      weight: 700,
    });
  }

  // Direct numeric MLE estimate readout beside magnified strip
  if (ratioT > 0.02) {
    g.tex(`\\hat{\\phi}_{\\text{drugs} \\mid y=0} = \\frac{\\textcolor{${P.gold}}{200}}{\\textcolor{${P.cyan}}{100{,}000}} = \\textcolor{${P.green}}{0.002}`,
      890,
      635,
      34,
      'formula',
      {color: P.white, a: clamp(ratioT * 2), write: ratioT, glow: 8},
    );
  }

  // Right-bottom Indicator function switch mini-apparatus (1{2 = 1 + 1} = 1, 1{3 = 5} = 0)
  if (ind1T > 0.02) {
    // Subtle vertical separator
    g.line([1245, 420, 1245, 725], P.axis, 1.4, 0.55 * ind1T, false, true);
    g.text('指示函数 · Indicator', 1530, 442, 24, 'anchor', {color: P.white, a: ind1T});

    // Switch 1: True -> 1 (clean underline rail below text, zero strike-through)
    g.line([1295, 568, 1770, 568], P.green, 1.8, 0.45 * ind1T, false, true);
    drawGlowDot(g, 1320, 534, 10, P.green, {a: ind1T, glow: 14, main: true});
    g.tex(`\\mathbf{1}\\{\\,2 = 1 + 1\\,\\} = \\textcolor{${P.green}}{1}`, 1525, 534, 32, 'formula', {
      color: P.white,
      a: clamp(ind1T * 2),
      write: ind1T,
      glow: 6,
    });
    g.text('True', 1755, 534, 21, 'gloss', {color: P.green, a: ind1T, align: 'right'});
  }

  if (ind2T > 0.02) {
    // Switch 2: False -> 0 (clean underline rail below text, zero strike-through)
    g.line([1295, 682, 1770, 682], P.coral, 1.8, 0.45 * ind2T, false, true);
    drawRing(g, 1320, 648, 10, P.coral, {st: 2.8, a: ind2T, glow: 12, main: true});
    g.tex(`\\mathbf{1}\\{\\,3 = 5\\,\\} = \\textcolor{${P.coral}}{0}`, 1525, 648, 32, 'formula', {
      color: P.white,
      a: clamp(ind2T * 2),
      write: ind2T,
      glow: 6,
    });
    g.text('False', 1755, 648, 21, 'gloss', {color: P.coral, a: ind2T, align: 'right'});
  }

  bilingualAnchor(g, '200 / 100,000', '词元总频次', 360, 825, intro * mix(0.4, 1, exT), {size: 22, enColor: P.gold});
  bilingualAnchor(g, 'Total Tokens (y = 0)', '正常邮件总词数', 960, 825, intro * mix(0.4, 1, denomT), {size: 22, enColor: P.cyan});
  bilingualAnchor(g, 'Indicator 1{·}', '指示开关', 1560, 825, intro * mix(0.25, 1, ind1T), {size: 22, enColor: P.green});
}

// ---------------------------------------------------------------------------
// s13 (#13): l06_13_multinomial_vs_bernoulli_contrast (2022f)
// Split-stage direct contrast: Per-Document (Bernoulli) vs Per-Token (Multinomial)
// ---------------------------------------------------------------------------
function s13MultinomialVsBernoulliContrast(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 2.0});
  const intro = b.intro(0.5);
  const bernT = on(b, 'bern', 52);
  const capT = on(b, 'cap', 46);
  const multiT = on(b, 'multi', 52);
  const testT = on(b, 'test', 46);
  const winT = on(b, 'win', 48);

  // Subtle vertical spine splitting the two models cleanly (no cards)
  g.line([960, 96, 960, 755], P.axis, 1.5, 0.55 * intro, false, true);

  // Column anchors
  bilingualAnchor(g, 'Multivariate Bernoulli', '多元伯努利 · 按封计数', 495, 108, intro, {
    size: 24,
    enColor: P.cyan,
  });
  bilingualAnchor(g, 'Multinomial Event', '多项事件 · 按词计数', 1425, 108, intro * mix(0.45, 1, multiT), {
    size: 24,
    enColor: P.purple,
  });

  // Top formulas on each half (written cleanly on their spoken cues, never half-written on stableFrames)
  if (bernT > 0.01) {
    g.tex(`\\phi_{j \\mid y=0} = \\frac{\\sum_{i=1}^{m} \\mathbf{1}\\{x_j^{(i)}=1 \\wedge y^{(i)}=0\\}}{\\textcolor{${P.cyan}}{\\sum_{i=1}^{m} \\mathbf{1}\\{y^{(i)}=0\\}}}`,
      495,
      208,
      30,
      'formula',
      {color: P.white, a: clamp(bernT * 2), write: bernT, glow: 5},
    );
  }
  if (multiT > 0.01) {
    g.tex(`\\phi_{k \\mid y=0} = \\frac{\\sum_{i=1}^{m} \\mathbf{1}\\{y^{(i)}=0\\} \\sum_{j=1}^{n_i} \\mathbf{1}\\{x_j^{(i)}=k\\}}{\\textcolor{${P.purple}}{\\sum_{i=1}^{m} \\mathbf{1}\\{y^{(i)}=0\\}\\, n_i}}`,
      1425,
      208,
      29,
      'formula',
      {color: P.white, a: clamp(multiT * 2), write: multiT, glow: 5},
    );
  }

  // Middle bar comparison: 3 emails containing "drugs" 1x, 5x, and 10x
  const cases = [
    {label: '1× "drugs"', count: 1, y: 345},
    {label: '5× "drugs"', count: 5, y: 428},
    {label: '10× "drugs"', count: 10, y: 511},
  ] as const;

  // Left half: Bernoulli caps ALL three at 1 doc!
  const bBaseX = 270;
  const bUnitW = 140;
  const bA = intro * mix(0.55, 1, bernT);
  for (const row of cases) {
    g.text(row.label, bBaseX - 24, row.y + 20, 22, 'number', {color: P.gloss, a: bA, align: 'right', font: 'mono'});
    g.line([bBaseX, row.y + 42, 875, row.y + 42], P.axis, 1, 0.32 * bA);
    // Capped bar (always width = 1 doc)
    const [aCyan, aCoral] = crossfade(capT);
    if (aCyan > 0.01) {
      g.gradRect([bBaseX, row.y, bUnitW, 40], P.blue, P.cyan, {
        dir: 'x',
        line: P.cyan,
        st: 1.4,
        a: bA * aCyan * 0.88,
        glow: 6,
        main: true,
      });
    }
    if (aCoral > 0.01) {
      g.gradRect([bBaseX, row.y, bUnitW, 40], P.coral, P.orange, {
        dir: 'x',
        line: P.coral,
        st: 1.5,
        a: bA * aCoral * 0.9,
        glow: 8,
        main: true,
      });
    }
    g.text('= 1 封', bBaseX + bUnitW + 24, row.y + 20, 23, 'number', {
      color: P.white,
      a: bA,
      align: 'left',
    });
  }

  // Hard coral cap ceiling line at x = bBaseX + bUnitW
  if (capT > 0.02) {
    const capX = bBaseX + bUnitW;
    g.line([capX, 322, capX, 574], P.coral, 2.8, 0.9 * capT, false, true, true, 10);
    g.text('二值封顶 · Cap = 1', capX + 18, 578, 21, 'gloss', {color: P.coral, a: capT, align: 'left'});
  }

  // Right half: Multinomial scales proportionally 1x, 5x, 10x!
  const mBaseX = 1195;
  const mMaxW = 550;
  const mA = intro * mix(0.32, 1, multiT);
  for (let idx = 0; idx < cases.length; idx++) {
    const row = cases[idx];
    const barW = (row.count / 10) * mMaxW * mix(0.18, 1, multiT);
    g.text(row.label, mBaseX - 24, row.y + 20, 22, 'number', {color: P.gloss, a: mA, align: 'right', font: 'mono'});
    g.line([mBaseX, row.y + 42, 1810, row.y + 42], P.axis, 1, 0.32 * mA);
    g.gradRect([mBaseX, row.y, barW, 40], P.purple, P.gold, {
      dir: 'x',
      line: P.gold,
      st: 1.4,
      a: mA * 0.92,
      glow: 8 + idx * 2,
      main: true,
    });
    // Token tick divisions inside the proportional bar
    if (multiT > 0.4) {
      const tickA = ease((multiT - 0.4) / 0.6) * mA * 0.55;
      for (let t = 1; t < row.count; t++) {
        const tx = mBaseX + (t / 10) * mMaxW * mix(0.18, 1, multiT);
        g.line([tx, row.y + 4, tx, row.y + 36], P.bg, 1.5, tickA);
      }
    }
    g.text(`${row.count} 次`, mBaseX + barW + 18, row.y + 20, 23, 'number', {
      color: P.gold,
      a: mA,
      align: 'left',
    });
  }

  // Bottom test-time likelihood weighting comparison (appears cleanly at testT)
  if (testT > 0.02) {
    // Left Bernoulli: flat single factor phi^1
    g.text('测试邮件连乘权重', 140, 646, 22, 'gloss', {color: P.gloss, a: testT, align: 'left'});
    g.tex(`\\text{2× / 5× drugs} \\;\\Rightarrow\\; \\textcolor{${P.coral}}{\\phi^1}`, 495, 704, 30, 'formula', {
      color: P.white,
      a: testT,
    });
    g.gradRect([690, 686, 110, 34], P.coral, P.orange, {
      dir: 'x',
      line: P.coral,
      st: 1.4,
      a: testT * 0.78,
      main: true,
    });

    // Right Multinomial: sharp exponential amplification phi^2 vs phi^5
    g.text('强信号词连乘放大', 1055, 646, 22, 'gloss', {color: P.green, a: testT, align: 'left'});
    g.tex(`\\text{2×} \\Rightarrow \\textcolor{${P.cyan}}{\\phi^2}`, 1160, 704, 28, 'formula', {
      color: P.white,
      a: testT,
    });
    g.gradRect([1290, 688, 130 * testT, 30], P.blue, P.cyan, {
      dir: 'x',
      line: P.cyan,
      st: 1.4,
      a: testT * 0.85,
      main: true,
    });

    g.tex(`\\text{5×} \\Rightarrow \\textcolor{${P.gold}}{\\phi^5}`, 1545, 704, 28, 'formula', {
      color: P.white,
      a: testT,
      glow: 8 * winT,
    });
    g.gradRect([1675, 688, 155 * mix(0.65, 1, winT), 30], P.green, P.gold, {
      dir: 'x',
      line: P.gold,
      st: 1.6,
      a: testT * 0.95,
      glow: 10 + 8 * winT,
      main: true,
    });
  }

  bilingualAnchor(g, 'Per-Document Count', '按文档计数', 360, 825, intro * mix(0.4, 1, bernT), {size: 22, enColor: P.cyan});
  bilingualAnchor(g, 'Per-Token Count', '按词元计数', 960, 825, intro * mix(0.35, 1, multiT), {size: 22, enColor: P.purple});
  bilingualAnchor(g, 'Frequency Weighting', '词频倍率放大', 1560, 825, intro * mix(0.25, 1, testT), {size: 22, enColor: P.gold});
}

// ---------------------------------------------------------------------------
// s14 (#14): l06_14_oov_and_unk_token (1744f)
// Out-of-Vocabulary (OOV) rare token bifurcates into Strategy 1 (Ignore) vs Strategy 2 (Top 10,000 + UNK)
// ---------------------------------------------------------------------------
function s14OovAndUnkToken(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 2.0});
  const intro = b.intro(0.5);
  const oovT = on(b, 'oov', 44);
  const splitT = on(b, 'split', 42);
  const dropT = on(b, 'drop', 48);
  const top10kT = on(b, 'top10k', 48);
  const unkT = on(b, 'unk', 54);
  const smoothT = on(b, 'smooth', 48);

  // Left incoming token stream rail (y = 430)
  g.line([110, 430, 625, 430], P.axis, 2.2, 0.65 * intro, false, true);
  const streamTokens: readonly {text: string; x: number; oov?: boolean}[] = [
    {text: 'buy', x: 175},
    {text: 'free', x: 310},
    {text: 'OOV', x: 485, oov: true},
  ];
  for (const tk of streamTokens) {
    if (tk.oov) {
      // Unfamiliar out-of-vocabulary token pulsing with coral warning halo
      const pulse = 1 + 0.14 * Math.sin(b.frame * 0.09);
      const oa = intro * mix(0.45, 1, oovT);
      drawRing(g, tk.x, 430, 46 * pulse, P.coral, {st: 2.6, a: oa * 0.85, glow: 14, main: true});
      g.gradRect([tk.x - 42, 404, 84, 52], P.coral, P.orange, {
        dir: 'x',
        line: P.gold,
        st: 1.8,
        a: oa * 0.92,
        glow: 12,
        main: true,
      });
      g.text('OOV', tk.x, 430, 23, 'number', {color: P.white, a: oa, font: 'mono', weight: 700});
      g.tex(`x_j \\notin V`, tk.x, 354, 27, 'formula', {color: P.coral, a: oovT, glow: 6});
      g.text('未登录生僻词', tk.x, 510, 22, 'gloss', {color: P.coral, a: oovT});
    } else {
      g.gradRect([tk.x - 44, 406, 88, 48], P.blue, P.cyan, {
        dir: 'x',
        line: P.lightCyan,
        st: 1.4,
        a: intro * 0.82,
        glow: 6,
        main: true,
      });
      g.text(tk.text, tk.x, 430, 22, 'sample', {color: P.white, a: intro, font: 'mono'});
    }
  }

  // Bifurcation junction node at (625, 430)
  drawGlowDot(g, 625, 430, 8, P.gold, {a: intro * mix(0.4, 1, splitT), glow: 12, main: true});

  // Upper Branch: Strategy 1 — Ignore & Drop (y = 215)
  const upA = intro * mix(0.22, 1, dropT);
  const upPathT = ease(clamp(splitT * 0.55 + dropT * 0.65));
  g.bezier([625, 430], [720, 430], [740, 225], [860, 225], P.coral, {
    st: 2.6,
    a: 0.82 * upA,
    t: Math.max(0.12, upPathT),
    dashed: true,
    arrow: true,
    glow: 8,
    main: true,
  });

  // Ghosted fading OOV token + skip arc above product
  g.text('策略 1 · 直接忽略丢弃', 895, 165, 25, 'anchor', {color: P.coral, a: upA, align: 'left'});
  const ghostX = mix(920, 1020, dropT);
  g.rect([ghostX - 38, 198, 76, 48], P.coral, 2.0, upA * mix(0.8, 0.24, dropT), true, true);
  g.text('OOV', ghostX, 222, 21, 'sample', {color: P.coral, a: upA * mix(0.85, 0.28, dropT), font: 'mono'});
  drawStrike(g, ghostX - 42, 248, ghostX + 42, 194, P.coral, dropT, {a: upA, st: 2.6, glow: 8});

  if (dropT > 0.02) {
    g.tex(`\\prod_{j:\\, \\textcolor{${P.cyan}}{x_j \\in V}} p(x_j \\mid y)`,
      1410,
      228,
      34,
      'formula',
      {color: P.white, a: clamp(dropT * 2), write: dropT, glow: 6},
    );
    g.text('跳过不进入连乘', 1410, 294, 22, 'gloss', {color: P.gloss, a: dropT * 0.9});
  }

  // Lower Branch: Strategy 2 — Top 10,000 Vocabulary + #10,001 UNK Special Slot (y = 545)
  const loA = intro * mix(0.24, 1, top10kT);
  const loPathT = ease(clamp(splitT * 0.45 + top10kT * 0.65));
  g.bezier([625, 430], [725, 430], [745, 550], [875, 550], P.purple, {
    st: 2.8,
    a: 0.88 * loA,
    t: Math.max(0.12, loPathT),
    arrow: true,
    glow: 10,
    main: true,
  });

  g.text('策略 2 · 高频前 10,000 词 + 未知词元 UNK', 895, 458, 25, 'anchor', {
    color: P.purple,
    a: loA,
    align: 'left',
  });

  // Top 10,000 vocabulary ribbon
  const vX = 895;
  const vY = 508;
  const vW = 620;
  const vH = 68;
  g.gradRect([vX, vY, vW, vH], P.blue, P.cyan, {
    dir: 'x',
    line: P.lightCyan,
    st: 1.6,
    a: loA * 0.84,
    glow: 8,
    main: true,
  });
  g.text('高频词表 · Top 10,000 (1 ... 10,000)', vX + vW * 0.5, vY + 34, 23, 'number', {
    color: P.white,
    a: loA,
  });

  // Special #10,001 UNK glowing purple-gold slot
  const unkX = vX + vW + 22;
  const unkW = 215;
  const unkGlowA = loA * mix(0.45, 1, unkT);
  g.gradRect([unkX, vY - 4, unkW, vH + 8], P.purple, P.gold, {
    dir: 'x',
    line: P.gold,
    st: 2.2,
    a: unkGlowA * 0.94,
    glow: 10 + 10 * unkT,
    main: true,
  });
  g.text('#10,001 · UNK', unkX + unkW * 0.5, vY + 34, 24, 'number', {
    color: P.bg,
    a: unkGlowA,
    font: 'mono',
    weight: 700,
  });

  // Curved rare-word funnel streaming directly into UNK slot at unkT
  if (unkT > 0.02) {
    g.bezier([525, 456], [810, 625], [1340, 625], [unkX + unkW * 0.5, vY + vH + 10], P.gold, {
      st: 2.6,
      a: 0.9 * unkT,
      t: unkT,
      arrow: true,
      glow: 12,
      main: true,
    });
  }

  // Smooth spam vs ham UNK probability meters with Laplace +1 protection
  if (smoothT > 0.02) {
    const my1 = 656;
    const my2 = 716;
    g.tex(`\\phi_{\\text{UNK} \\mid y=1}`, 1010, my1, 25, 'formula', {color: P.coral, a: smoothT, align: 'right'});
    g.gradRect([1040, my1 - 15, 360 * smoothT, 30], P.coral, P.orange, {
      dir: 'x',
      line: P.coral,
      st: 1.4,
      a: smoothT * 0.9,
      glow: 8,
      main: true,
    });
    g.text('垃圾邮件生僻词占比', 1425, my1, 21, 'gloss', {color: P.coral, a: smoothT, align: 'left'});

    g.tex(`\\phi_{\\text{UNK} \\mid y=0}`, 1010, my2, 25, 'formula', {color: P.cyan, a: smoothT, align: 'right'});
    g.gradRect([1040, my2 - 15, 165 * smoothT, 30], P.blue, P.cyan, {
      dir: 'x',
      line: P.cyan,
      st: 1.4,
      a: smoothT * 0.9,
      glow: 6,
      main: true,
    });
    g.text('正常邮件 + 拉普拉斯平滑保护', 1230, my2, 21, 'gloss', {color: P.green, a: smoothT, align: 'left'});
  }

  bilingualAnchor(g, 'Out-of-Vocabulary', '未登录词', 360, 825, intro * mix(0.45, 1, oovT), {size: 22, enColor: P.coral});
  bilingualAnchor(g, 'Ignore Token', '忽略丢弃', 960, 825, intro * mix(0.35, 1, dropT), {size: 22, enColor: P.gold});
  bilingualAnchor(g, 'Map to UNK', '未知词元映射', 1560, 825, intro * mix(0.3, 1, unkT), {size: 22, enColor: P.purple});
}

// ---------------------------------------------------------------------------
// s15 (#15): l06_15_multinomial_laplace_question (1378f + 180f hold, QUESTION #1)
// Keep (960, 831) r~70px halo 100% SPOTLESS for story.ts #FFD43B countdown ring!
// Everything kept cleanly above y <= 730. Zero MathJax \boxed{}!
// ---------------------------------------------------------------------------
function s15MultinomialLaplaceQuestion(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.0035, ampY: 1.6});
  const intro = b.intro(0.5);
  const eqW = onAt(b, 18, 56);
  const plus1T = on(b, 'plus1', 42);
  const focusT = on(b, 'focus', 40);
  const vocabT = on(b, 'vocab', 40);
  const indexkT = on(b, 'indexk', 40);
  const sumT = on(b, 'blank', 44, -80); // 1192..1236, done cleanly before stableFrame 1340
  const blankT = on(b, 'blank', 42);

  // Subtle top pause prompt (zero PPT bar, floating quiet typography)
  bilingualAnchor(g, 'Pause & Think', '思考时间', 960, 102, intro * mix(0.35, 1, focusT), {
    size: 24,
    enColor: P.gold,
  });

  // Hero Question Formula centered left-of-center (x = 760, y = 340)
  // NEVER use MathJax \boxed{} — draw hollow pulsing golden dashed rectangle around '?' on canvas!
  g.tex(`\\phi_{\\textcolor{${P.purple}}{k} \\mid y=0} = \\frac{\\textcolor{${P.green}}{1} + \\sum_{i=1}^{m}\\sum_{j=1}^{n_i}\\mathbf{1}\\{x_j^{(i)}=\\textcolor{${P.purple}}{k} \\wedge y^{(i)}=0\\}}{\\textcolor{${P.gold}}{\\;\\,?\\;\\,} + \\sum_{i=1}^{m}\\mathbf{1}\\{y^{(i)}=0\\}\\,n_i}`,
    760,
    340,
    46,
    'formula',
    {color: P.white, a: intro, write: eqW, glow: 6},
  );

  // Pulsing hollow golden canvas frame centered dead-on denominator '?' slot
  const pulse = 0.72 + 0.28 * Math.sin(b.frame * 0.09);
  const boxX = 598;
  const boxY = 356;
  const boxW = 64;
  const boxH = 68;
  const frameA = intro * mix(0.55, 1, focusT) * pulse;
  g.rect([boxX, boxY, boxW, boxH], P.gold, 3.0, frameA, true, true, 14);
  if (blankT > 0.02) {
    // Extra outer breathing halo on final question cue
    g.rect([boxX - 7, boxY - 7, boxW + 14, boxH + 14], P.gold, 1.8, blankT * 0.55 * pulse, false, false, 16);
  }

  // Numerator +1 emerald buoyancy lift callout aligned directly above '1'
  if (plus1T > 0.02) {
    g.line([493, 250, 493, 210], P.green, 2.6, plus1T * 0.9, true, true, false, 10);
    g.text('零频词托出水面 (+1)', 493, 184, 22, 'gloss', {color: P.green, a: plus1T});
  }

  // Left subtle visual anchor rail so main:true bounding box is balanced across the whole stage
  g.line([145, 185, 145, 555], P.axis, 1.6, 0.45 * intro, false, true);
  g.dot(145, 185, 4.5, P.green, intro * mix(0.45, 1, plus1T), true, 8);
  g.dot(145, 555, 4.5, P.gold, intro * mix(0.45, 1, focusT), true, 8);

  // Right Context Column: Vertical 10,000-word vocabulary scale (x = 1410..1780, y = 175..560)
  const barX = 1420;
  const barY = 175;
  const barH = 385;
  const barA = intro * mix(0.38, 1, vocabT);
  g.gradRect([barX, barY, 18, barH], P.cyan, P.purple, {
    dir: 'y',
    line: P.lightCyan,
    st: 1.4,
    a: barA * 0.92,
    glow: 10,
    main: true,
  });
  g.text('1', barX + 34, barY + 10, 21, 'number', {color: P.cyan, a: barA, align: 'left', font: 'mono'});
  g.text('10,000', barX + 34, barY + barH - 6, 21, 'number', {color: P.purple, a: barA, align: 'left', font: 'mono'});

  // |V| = 10,000 readout
  if (vocabT > 0.02) {
    g.tex(`|V| = 10{,}000`, 1625, 275, 34, 'formula', {
      color: P.cyan,
      a: clamp(vocabT * 2),
      write: vocabT,
      glow: 8,
    });
    g.text('词典总词数', 1625, 318, 22, 'gloss', {color: P.gloss, a: vocabT * 0.9});
  }

  // Sliding index pointer k in {1, ..., 10,000}
  if (indexkT > 0.02) {
    const scanFrac = 0.25 + 0.5 * (0.5 + 0.5 * Math.sin((b.frame - 900) * 0.032));
    const py = mix(barY + 26, barY + barH - 26, scanFrac);
    drawGlowDot(g, barX + 9, py, 8.5, P.purple, {a: indexkT, glow: 14, main: true});
    g.line([barX + 20, py, 1495, 420], P.purple, 2.0, 0.72 * indexkT, false, false, true, 6);
    g.tex(`k \\in \\{1, \\dots, 10{,}000\\}`, 1635, 420, 26, 'formula', {
      color: P.purple,
      a: clamp(indexkT * 2),
      write: indexkT,
      glow: 6,
    });
    g.text('当前词编号索引', 1635, 462, 22, 'gloss', {color: P.purple, a: indexkT * 0.92});
  }

  // Normalization constraint cleanly at y = 588 (leaves y = 730..890 spotless for countdown ring!)
  if (sumT > 0.02) {
    g.tex(`\\sum_{k=1}^{|V|} \\phi_{k \\mid y=0} = \\textcolor{${P.gold}}{1}`, 760, 588, 34, 'formula', {
      color: P.white,
      a: clamp(sumT * 2),
      write: sumT,
      glow: 8,
    });
    g.bezier([745, 538], [715, 492], [655, 474], [630, 434], P.gold, {
      st: 2.2,
      a: 0.78 * sumT,
      t: sumT,
      arrow: true,
      dashed: true,
      glow: 8,
      main: true,
    });
  }

  // Flank bilingual anchors at y = 695 (x=370 & x=1550 ONLY — center x in [780..1140] and y > 730 100% SPOTLESS!)
  bilingualAnchor(g, 'Vocabulary |V| = 10,000', '词表规模', 370, 695, intro * mix(0.4, 1, vocabT), {
    size: 22,
    enColor: P.cyan,
  });
  bilingualAnchor(g, 'Denominator Term', '分母补项', 1550, 695, intro * mix(0.4, 1, focusT), {
    size: 22,
    enColor: P.gold,
  });
}

// ---------------------------------------------------------------------------
// s16 (#16): l06_16_multinomial_laplace_answer (1680f)
// Reveal |V| = 10,000, cross out traps 2 and k, lift 10,000-word spectrum by +1 to sum = 1.00
// ---------------------------------------------------------------------------
function s16MultinomialLaplaceAnswer(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 2.0});
  const intro = b.intro(0.5);
  const eqW = onAt(b, 18, 50);
  const ansT = on(b, 'ans', 36);
  const trapsT = on(b, 'traps', 44);
  const clashT = on(b, 'clash', 44);
  const sampleT = on(b, 'sample', 44);
  const sumupT = on(b, 'sumup', 62);
  const normT = on(b, 'norm', 52);

  // Top resolved Laplace smoothing formula with glowing emerald |V|
  g.tex(`\\phi_{\\textcolor{${P.purple}}{k} \\mid y=0} = \\frac{\\textcolor{${P.green}}{1} + \\sum_{i=1}^{m}\\sum_{j=1}^{n_i}\\mathbf{1}\\{x_j^{(i)}=\\textcolor{${P.purple}}{k} \\wedge y^{(i)}=0\\}}{\\textcolor{${P.green}}{|V|} + \\sum_{i=1}^{m}\\mathbf{1}\\{y^{(i)}=0\\}\\,n_i}`,
    960,
    205,
    44,
    'formula',
    {color: P.white, a: intro, write: eqW, glow: 6},
  );

  // Subtle green callout highlight beneath |V|
  if (ansT > 0.02) {
    g.tex(`|V| = 10{,}000`, 830, 316, 30, 'formula', {
      color: P.green,
      a: clamp(ansT * 2),
      write: ansT,
      glow: 10,
    });
    drawCheckMark(g, 978, 316, 15, P.green, ansT, {a: ansT, glow: 10, main: true});
  }

  // Right-side Trap Rejection Strip (crosses out 2 and k cleanly)
  if (trapsT > 0.02) {
    g.line([1315, 365, 1315, 725], P.axis, 1.4, 0.5 * trapsT, false, true);
    g.text('常见误区辨析', 1560, 385, 24, 'anchor', {color: P.coral, a: trapsT});

    // Trap 1: 2 (Bernoulli only)
    g.tex(`2`, 1405, 452, 34, 'formula', {color: P.coral, a: trapsT});
    drawStrike(g, 1380, 474, 1430, 428, P.coral, trapsT, {a: trapsT, st: 3.0, glow: 10, main: true});
    g.text('仅适用二值伯努利', 1460, 452, 22, 'gloss', {color: P.gloss, a: trapsT, align: 'left'});
  }
  if (clashT > 0.02) {
    // Trap 2: k (symbol clash — k is word index, not vocab size!)
    g.tex(`k`, 1405, 532, 34, 'formula', {color: P.coral, a: clashT});
    drawStrike(g, 1380, 554, 1430, 508, P.coral, clashT, {a: clashT, st: 3.0, glow: 10, main: true});
    g.text('k 是词编号，非词表数', 1460, 532, 22, 'gloss', {color: P.coral, a: clashT, align: 'left'});
  }

  // Left-bottom 10,000-word vocabulary probability lift spectrum (32 representative bars)
  const spX = 135;
  const spW = 1110;
  const baseY = 710;
  const maxBarH = 215;
  const barGap = 6;
  const nBars = VOCAB_COUNTS.length;
  const barW = (spW - (nBars - 1) * barGap) / nBars;
  const liftH = 38 * sumupT;
  const spA = intro * mix(0.55, 1, sampleT);

  g.line([spX - 10, baseY, spX + spW + 10, baseY], P.gloss, 2.0, spA * 0.85, false, true);
  g.text('k = 1', spX, baseY + 28, 20, 'number', {color: P.gloss, a: spA, align: 'left', font: 'mono'});
  g.text('全词表 10,000 个候选词', spX + spW * 0.5, baseY + 28, 21, 'gloss', {color: P.cyan, a: spA});
  g.text('k = 10,000', spX + spW, baseY + 28, 20, 'number', {color: P.gloss, a: spA, align: 'right', font: 'mono'});

  for (let i = 0; i < nBars; i++) {
    const cnt = VOCAB_COUNTS[i];
    const x = spX + i * (barW + barGap);
    const rawH = (cnt / 22) * (maxBarH - 42);
    // Raw count bar sits above the rising +1 emerald floor!
    if (rawH > 0.5) {
      g.gradRect([x, baseY - liftH - rawH, barW, rawH], P.blue, P.cyan, {
        dir: 'y',
        line: P.lightCyan,
        st: 1.0,
        a: spA * 0.85,
        main: true,
      });
    } else if (sumupT < 0.95) {
      // Zero-count gap marker fades out smoothly as +1 lifts it
      g.dot(x + barW * 0.5, baseY - 6, 4, P.coral, spA * (1 - sumupT), false, 8);
    }

    // Rising +1 Laplace pseudocount floor across every single word!
    if (liftH > 0.6) {
      g.gradRect([x, baseY - liftH, barW, liftH], P.green, P.gold, {
        dir: 'y',
        line: P.green,
        st: 1.0,
        a: sumupT * 0.92,
        glow: 6,
        main: true,
      });
    }
  }

  // Horizontal summation ribbon noting +1 x 10,000 = +10,000
  if (sumupT > 0.15) {
    const sa = ease((sumupT - 0.15) / 0.85);
    drawBraceH(g, spX, spX + spW, 435, -1, P.green, {a: sa * 0.9, depth: 12, glow: 8, main: true});
    g.text('每词分子 +1 × 10,000 词 = 多出整整 10,000', spX + spW * 0.5, 400, 23, 'number', {
      color: P.green,
      a: sa,
    });
  }

  // Right-bottom strict normalization proof
  if (normT > 0.02) {
    g.tex(`\\sum_{k=1}^{|V|} \\phi_{k \\mid y=0} = \\frac{\\textcolor{${P.green}}{10{,}000} + N_0}{\\textcolor{${P.green}}{10{,}000} + N_0} = \\textcolor{${P.gold}}{1.00}`,
      1575,
      658,
      29,
      'formula',
      {color: P.white, a: clamp(normT * 2), write: normT, glow: 8},
    );
  }

  bilingualAnchor(g, 'Add |V| = 10,000', '加上词表规模', 360, 825, intro * mix(0.45, 1, ansT), {size: 22, enColor: P.green});
  bilingualAnchor(g, 'Index k ≠ Count |V|', '避免符号撞车', 960, 825, intro * mix(0.35, 1, clashT), {size: 22, enColor: P.coral});
  bilingualAnchor(g, 'Sums to 1', '严格归一', 1560, 825, intro * mix(0.25, 1, normT), {size: 22, enColor: P.gold});
}

// ---------------------------------------------------------------------------
// s17 (#17): l06_17_quick_and_dirty_engineering (2014f)
// Anti-pattern (10,000 LOC -> compile crash) vs Quick Baseline + Error Analysis Funnel (3-6 mo branches)
// ---------------------------------------------------------------------------
function s17QuickAndDirtyEngineering(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 2.0});
  const intro = b.intro(0.5);
  const compT = on(b, 'compare', 44);
  const fastT = on(b, 'fast', 46);
  const antiT = on(b, 'focus', 56);
  const loopT = on(b, 'loop', 52);
  const casesT = on(b, 'cases', 48);
  const costT = on(b, 'cost', 48);

  // UPPER TRACK (y = 215): Anti-Pattern — Write 10,000 lines before first compile
  const upY = 215;
  const upA = intro * mix(0.35, 1, antiT);
  g.text('反面教材 · 写满 10,000 行才首次编译', 155, 152, 24, 'anchor', {
    color: P.coral,
    a: upA,
    align: 'left',
  });
  const barProgress = mix(0.28, 1, antiT);
  const trackX0 = 155;
  const trackW = 1360;
  g.gradRect([trackX0, upY - 18, trackW * barProgress, 36], P.axis, P.coral, {
    dir: 'x',
    line: P.coral,
    st: 1.5,
    a: upA * 0.85,
    glow: 8 * antiT,
    main: true,
  });
  g.text('10,000 LOC · 零中间检验', trackX0 + trackW * 0.45, upY, 22, 'number', {
    color: P.white,
    a: upA * 0.92,
  });
  // Crash burst at the far right
  const crashX = trackX0 + trackW + 46;
  const crashPulse = 1 + 0.12 * Math.sin(b.frame * 0.12);
  drawRing(g, crashX, upY, 28 * crashPulse, P.coral, {st: 2.6, a: antiT * 0.9, glow: 14, main: true});
  drawCross(g, crashX, upY, 14, P.coral, {st: 3.4, a: antiT, glow: 12});
  g.text('Compile Error', crashX + 42, upY, 22, 'anchor', {
    color: P.coral,
    a: antiT,
    align: 'left',
    font: 'mono',
  });

  // Subtle horizontal divider separating anti-pattern from disciplined ML loop
  g.line([155, 318, 1765, 318], P.axis, 1.2, 0.4 * intro);

  // LOWER TRACK (y = 370..735): Disciplined Quick Baseline -> Error Analysis Funnel -> Prioritized Branches
  g.text('应用机器学习闭环 · 快速基线驱动误差分析', 155, 368, 25, 'anchor', {
    color: P.green,
    a: intro * mix(0.55, 1, compT),
    align: 'left',
  });

  // Node 1: Fast Baseline (Naive Bayes / GDA) — generous ring radius so '0 iterations' has ample breathing room
  const n1X = 275;
  const n1Y = 555;
  const n1A = intro * mix(0.65, 1, fastT);
  drawRing(g, n1X, n1Y, 92, P.green, {st: 3.0, a: n1A * 0.92, glow: 14, main: true});
  drawRing(g, n1X, n1Y, 80, P.cyan, {st: 1.6, a: n1A * 0.65, glow: 6});
  g.text('NB / GDA', n1X, n1Y - 14, 26, 'anchor', {color: P.white, a: n1A, weight: 700});
  g.text('0 iterations', n1X, n1Y + 20, 20, 'number', {color: P.green, a: n1A, font: 'mono'});
  g.text('极速落地基线', n1X, n1Y + 122, 22, 'gloss', {color: P.green, a: n1A});

  // Connecting flow from Baseline into Error Analysis Funnel
  const flow1T = ease(clamp(fastT * 0.45 + loopT * 0.7));
  g.bezier([n1X + 98, n1Y], [448, n1Y], [482, n1Y], [575, n1Y], P.green, {
    st: 3.0,
    a: 0.88 * n1A,
    t: Math.max(0.18, flow1T),
    arrow: true,
    glow: 10,
    main: true,
  });

  // Node 2: Error Analysis Funnel (trapezoid polygon via g.poly)
  const fnX0 = 595;
  const fnX1 = 835;
  const fnA = intro * mix(0.4, 1, loopT);
  const funnelPts: Point[] = [
    [fnX0, 455],
    [fnX1, 512],
    [fnX1, 598],
    [fnX0, 655],
  ];
  g.poly(funnelPts, {
    fill: P.blue,
    fill2: P.gold,
    line: P.gold,
    st: 2.2,
    a: fnA,
    fillAlpha: 0.24,
    glow: 10 * loopT,
    main: true,
  });
  g.text('误差分析', (fnX0 + fnX1) * 0.5, 540, 25, 'anchor', {color: P.white, a: fnA, weight: 700});
  g.text('Error Funnel', (fnX0 + fnX1) * 0.5, 574, 20, 'gloss', {color: P.gold, a: fnA * 0.92});

  // Quiet downward exit for correctly classified emails
  if (loopT > 0.2) {
    const okA = ease((loopT - 0.2) / 0.8);
    g.bezier([715, 635], [715, 685], [715, 700], [715, 738], P.green, {
      st: 2.0,
      a: 0.65 * okA,
      t: okA,
      dashed: true,
      arrow: true,
    });
    g.text('已分对样本', 742, 718, 20, 'gloss', {color: P.green, a: okA * 0.85, align: 'left'});
  }

  // Node 3: Three anti-spam engineering branches (each 3-6 mo effort!)
  const branches: readonly {
    y: number;
    code: string;
    zh: string;
    color: string;
    errShare: number;
    priority?: boolean;
  }[] = [
    {y: 440, code: 'M0RTGAGE', zh: '故意拼写变形', color: P.gold, errShare: 0.88, priority: true},
    {y: 555, code: 'Forged Headers', zh: '伪造邮件头', color: P.cyan, errShare: 0.42},
    {y: 670, code: 'Malicious URLs', zh: '恶意外链抓取', color: P.purple, errShare: 0.28},
  ];

  for (let i = 0; i < branches.length; i++) {
    const br = branches[i];
    const brT = ease(clamp(casesT * 1.35 - i * 0.16));
    if (brT <= 0.01) continue;
    const isFocus = Boolean(br.priority);
    const dim = isFocus ? 1 : mix(1, 0.46, costT);
    const brA = brT * dim;

    // Graceful bezier stream from funnel output to branch
    g.bezier([fnX1 + 8, 555], [945, 555], [960, br.y], [1070, br.y], br.color, {
      st: isFocus ? 3.2 : 2.2,
      a: 0.88 * brA,
      t: brT,
      arrow: true,
      glow: isFocus ? 12 : 6,
      main: true,
    });

    // Proportional error-share bar
    const barW = 290 * br.errShare * brT;
    g.gradRect([1095, br.y - 22, barW, 44], br.color, isFocus ? P.green : P.blue, {
      dir: 'x',
      line: br.color,
      st: isFocus ? 2.0 : 1.3,
      a: brA * 0.9,
      glow: isFocus ? 12 : 5,
      main: true,
    });

    // Branch labels (mono for M0RTGAGE, clean Arabic 3-6 mo)
    g.text(br.code, 1110, br.y - 38, 22, 'anchor', {
      color: br.color,
      a: brA,
      align: 'left',
      font: 'mono',
      weight: isFocus ? 700 : 400,
    });
    g.text(br.zh, 1412, br.y - 6, 22, 'anchor', {color: P.white, a: brA, align: 'left'});
    g.text('3–6 mo', 1625, br.y - 6, 22, 'number', {
      color: isFocus ? P.gold : P.gloss,
      a: brA * mix(0.55, 1, costT),
      align: 'left',
      font: 'mono',
    });

    if (isFocus && costT > 0.05) {
      drawCheckMark(g, 1742, br.y - 4, 15, P.green, costT, {a: costT, glow: 12, main: true});
    }
  }

  bilingualAnchor(g, 'Quick Baseline', '快速朴素基线', 360, 825, intro * mix(0.45, 1, fastT), {size: 22, enColor: P.green});
  bilingualAnchor(g, 'Error Analysis', '误差分析驱动', 960, 825, intro * mix(0.35, 1, loopT), {size: 22, enColor: P.gold});
  bilingualAnchor(g, 'Focus Where Errors Live', '优先级排序', 1560, 825, intro * mix(0.25, 1, costT), {size: 22, enColor: P.cyan});
}

// ---------------------------------------------------------------------------
// s18 (#18): l06_18_word_embeddings_and_nonlinear_need (1699f)
// Left: Isolated discrete words -> 3D Word Embeddings clusters; Right: 2D Nonlinear rings defeat linear line
// ---------------------------------------------------------------------------
function s18WordEmbeddingsAndNonlinearNeed(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 2.0});
  const intro = b.intro(0.5);
  const pairsT = on(b, 'pairs', 48);
  const embedT = on(b, 'embed', 100); // 726..826 -> complete well before stableFrame 880!
  const pivotT = on(b, 'pivot', 48);
  const ringsT = on(b, 'rings', 52);
  const failT = on(b, 'fail', 48);

  // Subtle vertical divider between Left (Embeddings) and Right (Nonlinear 2D plane)
  g.line([920, 110, 920, 755], P.axis, 1.4, 0.5 * intro, false, true);

  // ---------------- LEFT STAGE: Isolated Words -> 3D Semantic Embedding Space ----------------
  const [isoTitleA, embTitleA] = phaseSwap(embedT);
  if (isoTitleA > 0.01) {
    bilingualAnchor(g, 'Independent Words', '孤立词汇符号', 485, 108, intro * isoTitleA, {
      size: 23,
      enColor: P.gloss,
    });
  }
  if (embTitleA > 0.01) {
    bilingualAnchor(g, 'Word Embeddings', '词嵌入语义空间', 485, 108, intro * embTitleA, {
      size: 23,
      enColor: P.purple,
    });
  }

  // Isolation dashed walls fade out smoothly as embedT rises 0 -> 1
  const wallA = intro * (1 - embedT);
  if (wallA > 0.01) {
    g.line([405, 175, 405, 680], P.axis, 1.8, wallA * 0.65, false, true, true);
    g.line([115, 335, 725, 335], P.axis, 1.8, wallA * 0.65, false, false, true);
    g.line([115, 515, 725, 515], P.axis, 1.8, wallA * 0.65, false, false, true);
  }

  // Lightweight 3D semantic vector space fades in smoothly as embedT rises
  const camEmb = makeCam3D({
    yaw: -0.58 + (b.frame / 1699) * 0.45,
    pitch: 0.34,
    dist: 6.4,
    cx: 485,
    cy: 455,
    scale: 880,
    target: [0, 0, 0],
  });
  if (embedT > 0.02) {
    drawGrid3D(g, camEmb, {
      xRange: [-1.8, 1.8],
      yRange: [-1.8, 1.8],
      z: -1.35,
      stepX: 0.9,
      stepY: 0.9,
      color: P.purple,
      borderColor: P.blue,
      a: 0.22 * embedT,
      borderAlpha: 0.48 * embedT,
      st: 1.0,
      main: true,
    });
    drawAxes3D(g, camEmb, {
      xRange: [-1.7, 1.7],
      yRange: [-1.7, 1.7],
      zRange: [-1.35, 1.65],
      origin: [0, 0, 0],
      ticks: 3,
      tickSize: 0.1,
      color: P.gloss,
      a: 0.55 * embedT,
      st: 1.6,
      main: true,
    });
  }

  // Interpolate each of the 6 exact lecture words from isolated slots into 3D embedding clusters
  const embPos: [number, number][] = [];
  for (const w of EMBED_WORDS) {
    const pr = camEmb.project(w.vec3);
    const sx = mix(w.isoSlot[0], pr.x, ease(embedT));
    const sy = mix(w.isoSlot[1], pr.y, ease(embedT));
    embPos.push([sx, sy]);
  }

  // Semantic pair connection filaments appear once embedded
  if (embedT > 0.3) {
    const linkA = ease((embedT - 0.3) / 0.7);
    const pairIdx: readonly [number, number][] = [[0, 1], [2, 3], [4, 5]];
    for (const [ia, ib] of pairIdx) {
      const pa = embPos[ia];
      const pb = embPos[ib];
      g.line([pa[0], pa[1], pb[0], pb[1]], EMBED_WORDS[ia].color, 2.6, linkA * 0.85, false, true, false, 10);
    }
  }

  for (let i = 0; i < EMBED_WORDS.length; i++) {
    const w = EMBED_WORDS[i];
    const [sx, sy] = embPos[i];
    const [aDim, aCol] = crossfade(pairsT);
    if (aDim > 0.01) {
      drawGlowDot(g, sx, sy, 9, P.gloss, {a: intro * aDim, glow: 4, main: true});
    }
    if (aCol > 0.01) {
      drawGlowDot(g, sx, sy, 10, w.color, {a: intro * aCol, glow: 12, main: true});
    }
    // Clean radial label offset away from dots so zero characters touch any glowing node (pure float mix, zero snap)
    const dx = mix(0, w.labelDx, ease(embedT));
    const dy = mix(i % 2 === 0 ? -30 : 30, w.labelDy, ease(embedT));
    g.text(w.word, sx + dx, sy + dy, 24, 'sample', {
      color: P.white,
      a: intro * 0.96,
      font: 'mono',
      weight: 700,
    });
  }

  // ---------------- RIGHT STAGE: 2D Nonlinear Concentric Rings vs Linear Decision Line ----------------
  const rA = intro * mix(0.28, 1, pivotT);
  bilingualAnchor(g, 'Nonlinear Boundary', '线性决策面失效', 1390, 108, rA, {
    size: 23,
    enColor: P.coral,
  });

  const ax = createAxes2D({
    x0: 1030,
    y0: 715,
    x1: 1750,
    y1: 185,
    xRange: [-2.4, 2.4],
    yRange: [-2.4, 2.4],
  });
  drawAxes2D(g, ax, {
    a: rA * 0.82,
    xTicks: [-2, -1, 0, 1, 2],
    yTicks: [-2, -1, 0, 1, 2],
    gridAlpha: 0.12,
    main: true,
  });
  g.tex('x_1', ax.x1 + 36, ax.y0, 24, 'formula', {color: P.gloss, a: rA});
  g.tex('x_2', ax.x0, ax.y1 - 36, 24, 'formula', {color: P.gloss, a: rA});

  // Subtle dashed ideal elliptical ring showing the true nonlinear boundary
  const ringPts: Point[] = [];
  for (let i = 0; i <= 64; i++) {
    const th = (i / 64) * Math.PI * 2;
    ringPts.push([ax.px(LIFT_RCUT * 1.05 * Math.cos(th)), ax.py(LIFT_RCUT * 0.95 * Math.sin(th))]);
  }
  g.path(ringPts, P.gold, 2.0, rA * mix(0.15, 0.55, ringsT), false, true, 6);

  // Rotating hopeless linear decision boundary w^T x + b = 0
  const theta = 0.55 + (b.frame - 1278) * 0.011 * ringsT;
  const nx = Math.cos(theta);
  const ny = Math.sin(theta);
  const lineBias = 0.35 * Math.sin((b.frame - 1400) * 0.016) * failT;

  // Plot inner cyan '+' and outer coral 'O' samples
  const ptA = rA * mix(0.45, 1, ringsT);
  for (const s of RING_SAMPLES) {
    const sx = ax.px(s.x1);
    const sy = ax.py(s.x2);
    const side = nx * s.x1 + ny * s.x2 + lineBias;
    const misA = failT * 0.62 * clamp(-side * s.y * 3.5);
    if (s.y === 1) {
      drawGlowDot(g, sx, sy, 7.5, P.cyan, {a: ptA, glow: 10, main: true});
    } else {
      drawRing(g, sx, sy, 8.2, P.coral, {st: 2.8, a: ptA, glow: 9, main: true});
    }
    if (misA > 0.02) {
      drawRing(g, sx, sy, 14, P.gold, {st: 1.6, a: misA, glow: 6});
    }
  }

  // Draw the failing straight decision line clipped inside the 2D box
  if (ringsT > 0.05) {
    const lA = ease((ringsT - 0.05) / 0.95) * mix(0.55, 1, failT);
    const tx = -ny;
    const ty = nx;
    const cx0 = -nx * lineBias;
    const cy0 = -ny * lineBias;
    const segPts: Point[] = [];
    for (let k = -40; k <= 40; k++) {
      const t = (k / 40) * 2.35;
      const vx = cx0 + tx * t;
      const vy = cy0 + ty * t;
      if (Math.abs(vx) <= 2.28 && Math.abs(vy) <= 2.28) {
        segPts.push([ax.px(vx), ax.py(vy)]);
      }
    }
    if (segPts.length >= 2) {
      g.path(segPts, P.coral, 3.2, lA, true, false, 12);
    }
    if (failT > 0.05) {
      g.tex(`\\theta^T x = 0`, 1670, 222, 26, 'formula', {color: P.coral, a: failT, glow: 8});
      g.text('单一直线无法切开', 1670, 258, 21, 'gloss', {color: P.coral, a: failT});
    }
  }

  bilingualAnchor(g, 'Independent Words', '词义孤立', 360, 825, intro * mix(0.8, 0.45, embedT), {size: 22, enColor: P.gloss});
  bilingualAnchor(g, 'Word Embeddings', '词嵌入视角', 960, 825, intro * mix(0.35, 1, embedT), {size: 22, enColor: P.purple});
  bilingualAnchor(g, 'Nonlinear Boundary', '非线性边界', 1560, 825, intro * mix(0.3, 1, ringsT), {size: 22, enColor: P.coral});
}

// ---------------------------------------------------------------------------
// s19 (#19): l06_19_high_dim_lift_motivation (1898f)
// cinema3d.ts CORE 3D STAGE #1: 2D rings lift onto 3D Paraboloid z = x1^2 + x2^2 & golden plane slices cleanly!
// ---------------------------------------------------------------------------
function s19HighDimLiftMotivation(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.0035, ampY: 1.8});
  const intro = b.intro(0.5);
  const phiT = on(b, 'phi', 56); // 312..368
  const polyT = on(b, 'poly', 48); // 474..522
  const liftT = on(b, 'lift', 160); // 750..910 -> complete well before stableFrame 1120!
  const sliceT = on(b, 'slice', 64); // 942..1006 -> complete well before stableFrame 1120!
  const painT = on(b, 'pain', 44); // 1338..1382 -> complete well before stableFrame 1800!
  const infT = on(b, 'inf', 44); // 1716..1760 -> complete well before stableFrame 1800!

  // Top unified feature-map equation (single g.tex)
  if (phiT > 0.01) {
    g.tex(`\\textcolor{${P.purple}}{\\phi(x)} = \\big[\\,\\textcolor{${P.cyan}}{x_1},\\; \\textcolor{${P.cyan}}{x_2},\\; \\textcolor{${P.gold}}{x_1^2},\\; \\textcolor{${P.gold}}{x_2^2},\\; \\textcolor{${P.purple}}{x_1 x_2},\\; \\dots\\,\\big]^T`,
      960,
      98,
      34,
      'formula',
      {color: P.white, a: clamp(phiT * 2), write: phiT, glow: 6},
    );
  }

  // Smooth camera transition from steep 2D view into dramatic 3D oblique orbit
  const liftE = ease(liftT);
  const orbitYaw = -0.58 - (b.frame / 1898) * 0.52 * mix(0.25, 1, liftE);
  const camCx = mix(960, 725, painT);
  const cam = makeCam3D({
    yaw: orbitYaw,
    pitch: mix(0.84, 0.34, liftE),
    dist: mix(9.4, 7.65, liftE),
    cx: camCx,
    cy: mix(418, 438, liftE),
    scale: 1140,
    target: [0, 0, 0.54 * liftE],
  });

  // Base 2D feature floor grid at z = 0
  drawGrid3D(g, cam, {
    xRange: [-2.22, 2.22],
    yRange: [-2.22, 2.22],
    z: 0,
    stepX: 0.74,
    stepY: 0.74,
    color: P.blue,
    borderColor: P.cyan,
    a: 0.22 * intro,
    borderAlpha: 0.52 * intro,
    st: 1.1,
    main: true,
  });

  // 3D Coordinate axes (z grows upward smoothly as liftE rises)
  const zTop = Math.max(0.05, 2.1 * liftE);
  drawAxes3D(g, cam, {
    xRange: [-2.22, 2.28],
    yRange: [-2.22, 2.28],
    zRange: [0, zTop],
    origin: [0, 0, 0],
    ticks: 4,
    tickSize: 0.12,
    color: P.gloss,
    a: 0.68 * intro,
    st: 1.9,
    main: true,
  });

  // Axis labels projected in 3D space
  const px1 = cam.project([2.44, 0, 0]);
  const px2 = cam.project([0, 2.44, 0]);
  const pz = cam.project([0, 0, 2.24]);
  if (px1.visible) g.tex('x_1', px1.x, px1.y, 23, 'formula', {color: P.cyan, a: 0.85 * intro});
  if (px2.visible) g.tex('x_2', px2.x, px2.y, 23, 'formula', {color: P.cyan, a: 0.85 * intro});
  if (pz.visible && liftE > 0.35) {
    const za = ease((liftE - 0.35) / 0.65);
    g.tex('z = x_1^2 + x_2^2', pz.x + 12, pz.y - 10, 23, 'formula', {color: P.gold, a: za, align: 'left', glow: 6});
  }

  // Unified painter-sorted 3D surfaces: Translucent Paraboloid Bowl + Golden Separating Hyperplane!
  const surfaces = [];
  if (liftE > 0.03) {
    surfaces.push({
      fn: (r: number, th: number): Vec3 => {
        const x = r * Math.cos(th);
        const y = r * Math.sin(th);
        return [x, y, liftE * paraboloidZ(x, y)];
      },
      uRange: [0.06, 2.02] as readonly [number, number],
      vRange: [0, Math.PI * 2] as readonly [number, number],
      opts: {
        nu: 14,
        nv: 28,
        color: P.purple,
        color2: P.blue,
        wireColor: P.lightCyan,
        wireSt: 0.55,
        a: 0.44 * liftE,
        shadeStrength: 0.48,
        yMaxScreen: 850,
        opacityFn: (r: number, _th: number, _z: number, shade: number) =>
          clamp(0.36 * liftE * shade * (0.35 + 0.65 * (r / 2.02))),
        main: true,
      },
    });
  }
  if (sliceT > 0.02) {
    const pSpan = 1.98 * ease(sliceT);
    surfaces.push({
      fn: (u: number, v: number): Vec3 => [u, v, LIFT_ZCUT],
      uRange: [-pSpan, pSpan] as readonly [number, number],
      vRange: [-pSpan, pSpan] as readonly [number, number],
      opts: {
        nu: 12,
        nv: 12,
        color: P.gold,
        color2: P.yellow,
        wireColor: P.gold,
        wireSt: 0.7,
        a: 0.34 * sliceT,
        shadeStrength: 0.25,
        yMaxScreen: 850,
        main: true,
      },
    });
  }
  if (surfaces.length > 0) {
    drawSurfaces3D(g, cam, surfaces);
  }

  // Floor elliptical boundary shadow at z = 0 (always crisp, shows curved 2D boundary)
  drawCurve3D(g, cam, circle3D(LIFT_RCUT, 0, 56, 1.04, 0.96), P.gold, {
    st: 2.2,
    a: intro * mix(0.75, 0.5, liftE),
    dashed: true,
    glow: 6,
  });

  // Glowing golden intersection ring on the separating plane z = LIFT_ZCUT
  if (sliceT > 0.04) {
    drawCurve3D(g, cam, circle3D(LIFT_RCUT, LIFT_ZCUT, 56), P.gold, {
      st: 3.2,
      a: sliceT * 0.95,
      glow: 14,
      main: true,
    });
    // Subtle vertical projection drop-lines linking plane intersection back down to 2D ellipse
    for (let k = 0; k < 6; k++) {
      const th = (k / 6) * Math.PI * 2 + 0.3;
      const rx = LIFT_RCUT * Math.cos(th);
      const ry = LIFT_RCUT * Math.sin(th);
      const pTop = cam.project([rx, ry, LIFT_ZCUT]);
      const pBot = cam.project([rx, ry, 0]);
      if (pTop.visible && pBot.visible) {
        g.line([pTop.x, pTop.y, pBot.x, pBot.y], P.gold, 1.3, 0.36 * sliceT, false, false, true);
      }
    }
  }

  // Painter-sorted 3D data points lifting cleanly off z = 0 onto the paraboloid!
  const projPts = RING_SAMPLES.map(s => {
    const z = liftE * paraboloidZ(s.x1, s.x2);
    const pr = cam.project([s.x1, s.x2, z]);
    const prBase = cam.project([s.x1, s.x2, 0]);
    return {s, z, pr, prBase};
  }).sort((a, b) => b.pr.depth - a.pr.depth);

  for (const item of projPts) {
    if (!item.pr.visible || item.pr.y > 855) continue;
    // Delicate vertical lift trail for outer coral points soaring above the golden plane
    if (liftE > 0.1 && item.s.y === -1 && item.prBase.visible) {
      g.line([item.prBase.x, item.prBase.y, item.pr.x, item.pr.y], P.coral, 1.1, 0.22 * liftE);
    }
    const r = clamp(9.5 - item.pr.depth * 0.32) * 0.5 + 5.2;
    if (item.s.y === 1) {
      drawGlowDot(g, item.pr.x, item.pr.y, r, P.cyan, {a: intro, glow: 11, main: true});
    } else {
      drawGlowDot(g, item.pr.x, item.pr.y, r, P.coral, {a: intro, glow: 11, main: true});
    }
  }

  // Clean external callout with golden pointer to the left edge of the separating hyperplane (zero bowl overlap!)
  if (sliceT > 0.15) {
    const pLeft = cam.project([-1.98, 0.4, LIFT_ZCUT]);
    if (pLeft.visible) {
      const sa = ease((sliceT - 0.15) / 0.85);
      const lblX = Math.max(235, camCx - 535);
      const lblY = 290;
      g.bezier([lblX, lblY + 26], [lblX + 45, lblY + 80], [pLeft.x - 45, pLeft.y - 30], [pLeft.x - 10, pLeft.y - 4], P.gold, {
        st: 2.0,
        a: 0.85 * sa,
        t: sa,
        arrow: true,
        glow: 8,
        main: true,
      });
      g.text('高维线性超平面一刀切开', lblX, lblY, 22, 'anchor', {
        color: P.gold,
        a: sa,
      });
    }
  }

  // Right-side Manual Feature Engineering Pain + Vision toward R^infinity
  if (painT > 0.02) {
    const rx = 1585;
    g.line([1315, 225, 1315, 735], P.axis, 1.4, 0.48 * painT, false, true);
    g.text('手工挑特征的痛点', rx, 255, 25, 'anchor', {color: P.coral, a: painT});
    g.text('Hard to Guess Manually', rx, 290, 20, 'gloss', {color: P.gloss, a: painT * 0.88});

    g.tex(`\\textcolor{${P.coral}}{\\sqrt{x_1}}\\; ?`, rx, 372, 34, 'formula', {
      color: P.white,
      a: clamp(painT * 2),
      write: painT,
      glow: 6,
    });
    g.tex(`\\textcolor{${P.orange}}{x_1\\, x_2^{2/3}}\\; ?`, rx, 456, 34, 'formula', {
      color: P.white,
      a: clamp(painT * 2),
      write: painT,
      glow: 6,
    });
    g.tex(`\\textcolor{${P.purple}}{x_1^3\\, x_2}\\; ?`, rx, 538, 32, 'formula', {
      color: P.white,
      a: clamp(painT * 2),
      write: painT,
      glow: 6,
    });
  }

  if (infT > 0.02) {
    const rx = 1585;
    g.line([1375, 608, 1795, 608], P.gold, 1.8, 0.72 * infT, false, true, false, 8);
    g.tex(`\\mathbb{R}^{2} \\;\\to\\; \\mathbb{R}^{100{,}000} \\;\\to\\; \\textcolor{${P.gold}}{\\mathbb{R}^{\\infty}}`,
      rx,
      668,
      30,
      'formula',
      {color: P.purple, a: clamp(infT * 2), write: infT, glow: 10},
    );
    g.text('自动跃入极高维与无穷维', rx, 718, 22, 'gloss', {color: P.gold, a: infT});
  }

  bilingualAnchor(g, 'Feature Map φ(x)', '高维特征映射', 360, 830, intro * mix(0.45, 1, polyT), {size: 22, enColor: P.purple});
  bilingualAnchor(g, 'Curved to Linear', '弯曲变平直', 960, 830, intro * mix(0.35, 1, sliceT), {size: 22, enColor: P.gold});
  bilingualAnchor(g, 'Manual Feature Pain', '手工选特征之痛', 1560, 830, intro * mix(0.25, 1, painT), {size: 22, enColor: P.coral});
}

// ---------------------------------------------------------------------------
// s20 (#20): l06_20_svm_roadmap_and_turnkey (1855f)
// SVM Debut, Real-World ML Toolbox Constellation, Turnkey Convergence (no alpha tuning) & 3 Architectural Arches
// ---------------------------------------------------------------------------
function s20SvmRoadmapAndTurnkey(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 2.0});
  const intro = b.intro(0.5);
  const svmT = on(b, 'svm', 42);
  const toolT = on(b, 'toolbox', 48);
  const turnT = on(b, 'focus', 44);
  const s1T = on(b, 'step1', 44);
  const s2T = on(b, 'step2', 44);
  const s3T = on(b, 'step3', 38);

  // Radiant floating debut typography (zero PPT bar)
  g.text('Support Vector Machines · 支持向量机 (SVM)', 960, 96, 32, 'anchor', {
    color: P.gold,
    a: intro * mix(0.4, 1, svmT),
    weight: 700,
  });

  // Real-world ML toolbox constellation (y = 188)
  const tools: readonly {x: number; en: string; zh: string; color: string; hero?: boolean}[] = [
    {x: 340, en: 'Deep Learning', zh: '深度学习', color: P.gloss},
    {x: 740, en: 'SVM', zh: '支持向量机', color: P.gold, hero: true},
    {x: 1150, en: 'Naive Bayes', zh: '朴素贝叶斯', color: P.cyan},
    {x: 1560, en: 'Factor Analysis', zh: '制造业 · 因子分析', color: P.purple},
  ];
  const tbA = intro * mix(0.25, 1, toolT);
  // Connecting constellation filaments
  for (let i = 0; i < tools.length - 1; i++) {
    g.line([tools[i].x + 22, 182, tools[i + 1].x - 22, 182], P.axis, 1.4, tbA * 0.48);
  }
  for (const t of tools) {
    const dim = t.hero ? 1 : mix(0.88, 0.62, turnT);
    drawGlowDot(g, t.x, 182, t.hero ? 10 : 7, t.color, {a: tbA * dim, glow: t.hero ? 14 : 6, main: true});
    g.text(t.en, t.x, 152, t.hero ? 24 : 21, 'anchor', {
      color: t.color,
      a: tbA * dim,
      weight: t.hero ? 700 : 400,
    });
    g.text(t.zh, t.x, 214, 20, 'gloss', {color: P.gloss, a: tbA * dim * 0.9});
  }

  // Three Luminous Architectural Arches (x = 435, 960, 1485, baseY = 588)
  const archBaseY = 588;
  const archHalfW = 200;
  const archH = 290;
  const baseArchA = intro * mix(0.28, 0.45, turnT);

  // Arch 1: Optimal Margin Classifier & Duality (GOLD — Today's Core Focus!)
  const a1 = Math.max(baseArchA, s1T);
  drawArchPortal(g, 435, archBaseY, archHalfW, archH, P.gold, {
    fill2: P.bg,
    a: a1,
    fillAlpha: mix(0.05, 0.16, s1T),
    st: mix(2.0, 3.4, s1T),
    glow: 8 + 10 * s1T,
    main: true,
  });
  // Inside Arch 1: Crisp mini maximum-margin street icon
  const mCx = 435;
  const mCy = 468;
  g.line([mCx - 105, mCy + 58, mCx + 105, mCy - 58], P.gold, 3.2, a1, false, true, false, 12);
  g.line([mCx - 122, mCy + 28, mCx + 88, mCy - 88], P.green, 2.0, a1 * 0.85, false, false, true, 6);
  g.line([mCx - 88, mCy + 88, mCx + 122, mCy - 28], P.green, 2.0, a1 * 0.85, false, false, true, 6);
  drawGlowDot(g, mCx - 48, mCy - 18, 7.5, P.cyan, {a: a1, glow: 10});
  drawGlowDot(g, mCx + 12, mCy - 48, 7.5, P.cyan, {a: a1, glow: 10});
  drawRing(g, mCx + 42, mCy + 18, 8, P.coral, {st: 2.6, a: a1, glow: 9});
  drawRing(g, mCx - 16, mCy + 52, 8, P.coral, {st: 2.6, a: a1, glow: 9});
  g.text('今日主攻 · 线性可分', mCx, 355, 20, 'gloss', {color: P.gold, a: a1});
  g.text('最优间隔与拉格朗日对偶', mCx, 624, 24, 'anchor', {color: P.gold, a: a1, weight: 700});
  g.text('Optimal Margin & Duality', mCx, 656, 20, 'gloss', {color: P.gloss, a: a1 * 0.9});

  // Arch 2: Kernel Trick -> R^100,000 -> R^infinity (PURPLE — Next Lecture)
  const a2 = Math.max(baseArchA * 0.85, s2T);
  drawArchPortal(g, 960, archBaseY, archHalfW, archH, P.purple, {
    fill2: P.bg,
    a: a2,
    fillAlpha: mix(0.04, 0.14, s2T),
    st: mix(1.8, 3.0, s2T),
    glow: 6 + 10 * s2T,
    main: true,
  });
  g.text('下一讲 · 核技巧', 960, 355, 20, 'gloss', {color: P.purple, a: a2});
  if (s2T > 0.02) {
    g.tex(`\\mathbb{R}^{100{,}000} \\to \\textcolor{${P.gold}}{\\mathbb{R}^{\\infty}}`, 960, 452, 29, 'formula', {
      color: P.purple,
      a: clamp(s2T * 2),
      write: s2T,
      glow: 8,
    });
    g.tex(`K(x, z)`, 960, 520, 32, 'formula', {
      color: P.cyan,
      a: clamp(s2T * 2),
      write: s2T,
      glow: 8,
    });
  }
  g.text('核技巧 · 无穷维映射', 960, 624, 24, 'anchor', {color: P.purple, a: a2, weight: 700});
  g.text('Kernel Trick', 960, 656, 20, 'gloss', {color: P.gloss, a: a2 * 0.9});

  // Arch 3: Soft Margin / Non-Separable (CYAN-CORAL — Next Lecture)
  const a3 = Math.max(baseArchA * 0.85, s3T);
  drawArchPortal(g, 1485, archBaseY, archHalfW, archH, P.cyan, {
    fill2: P.bg,
    a: a3,
    fillAlpha: mix(0.04, 0.14, s3T),
    st: mix(1.8, 3.0, s3T),
    glow: 6 + 10 * s3T,
    main: true,
  });
  g.text('下一讲 · 线性不可分', 1485, 355, 20, 'gloss', {color: P.cyan, a: a3});
  // Inside Arch 3: Soft-margin boundary with one gentle slack violation point
  g.line([1395, 515, 1575, 425], P.cyan, 2.8, a3, false, false, false, 8);
  g.line([1380, 488, 1560, 398], P.gloss, 1.6, a3 * 0.65, false, false, true);
  g.line([1410, 542, 1590, 452], P.gloss, 1.6, a3 * 0.65, false, false, true);
  drawGlowDot(g, 1455, 435, 7, P.cyan, {a: a3, glow: 8});
  drawRing(g, 1520, 502, 7.5, P.coral, {st: 2.5, a: a3, glow: 8});
  // Gentle slack-margin outlier dot with golden tolerance halo
  drawRing(g, 1485, 452, 8.5, P.gold, {st: 2.4, a: a3, glow: 10});
  if (s3T > 0.02) {
    g.tex(`\\xi_i \\ge 0`, 1485, 550, 27, 'formula', {
      color: P.gold,
      a: clamp(s3T * 2),
      write: s3T,
      glow: 6,
    });
  }
  g.text('软间隔与不可分情形', 1485, 624, 24, 'anchor', {color: P.cyan, a: a3, weight: 700});
  g.text('Soft-Margin SVM', 1485, 656, 20, 'gloss', {color: P.gloss, a: a3 * 0.9});

  // Subtle connecting golden arrows between the 3 arches
  g.line([655, 468, 740, 468], P.gold, 2.2, 0.72 * s1T, true, false, false, 6);
  g.line([1180, 468, 1265, 468], P.purple, 2.2, 0.72 * s2T, true, false, false, 6);

  // Lower-center Turnkey Feature Strip (no alpha tuning!)
  if (turnT > 0.02) {
    const ty = 735;
    drawRing(g, 610, ty, 24, P.coral, {st: 2.2, a: turnT * 0.85, glow: 8, main: true});
    g.tex('\\alpha', 610, ty, 26, 'formula', {color: P.coral, a: turnT});
    drawStrike(g, 588, ty + 20, 632, ty - 20, P.coral, turnT, {a: turnT, st: 2.8, glow: 8});
    g.text('无需反复微调学习率 · 开箱即用稳健收敛', 658, ty, 24, 'anchor', {
      color: P.green,
      a: turnT,
      align: 'left',
    });
    drawCheckMark(g, 1148, ty, 14, P.green, turnT, {a: turnT, glow: 10});
  }

  bilingualAnchor(g, 'Turnkey Classifier', '开箱即用', 360, 830, intro * mix(0.4, 1, turnT), {size: 22, enColor: P.green});
  bilingualAnchor(g, 'Optimal Margin', '最优间隔基石', 960, 830, intro * mix(0.35, 1, s1T), {size: 22, enColor: P.gold});
  bilingualAnchor(g, 'Toward Infinite Dimensions', '通往无穷维', 1560, 830, intro * mix(0.25, 1, s2T), {size: 22, enColor: P.purple});
}

const scenes: Record<string, Draw> = {
  l06_11_multinomial_joint_likelihood: s11MultinomialJointLikelihood,
  l06_12_multinomial_mle_meaning: s12MultinomialMleMeaning,
  l06_13_multinomial_vs_bernoulli_contrast: s13MultinomialVsBernoulliContrast,
  l06_14_oov_and_unk_token: s14OovAndUnkToken,
  l06_15_multinomial_laplace_question: s15MultinomialLaplaceQuestion,
  l06_16_multinomial_laplace_answer: s16MultinomialLaplaceAnswer,
  l06_17_quick_and_dirty_engineering: s17QuickAndDirtyEngineering,
  l06_18_word_embeddings_and_nonlinear_need: s18WordEmbeddingsAndNonlinearNeed,
  l06_19_high_dim_lift_motivation: s19HighDimLiftMotivation,
  l06_20_svm_roadmap_and_turnkey: s20SvmRoadmapAndTurnkey,
};

export const paintAct2 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
