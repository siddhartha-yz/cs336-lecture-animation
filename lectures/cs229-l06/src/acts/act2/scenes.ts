// Act 2 (l06_11..l06_20): Multinomial Event MLE, Engineering Methodology & High-Dim Lift toward SVM
// True 3Blue1Brown v4 Pure-English Standard (VISUAL_CONSTITUTION_v4.md):
// Zero CJK, zero bottom banners, zero PPT headers, zero idle camera drift, zero shimmer on settled windows.
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurfaces3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {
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
  drawTurnkeyDial,
  paraboloidZ,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// s11 (#11): l06_11_multinomial_joint_likelihood (2964f)
// Variable-length email token ribbons flow into the Multinomial Joint Likelihood & Log-Sum MLE
// ---------------------------------------------------------------------------
function s11MultinomialJointLikelihood(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const emailsT = on(b, 'emails', 60);
  const eqT = on(b, 'eq', 56);
  const outerT = on(b, 'outer', 48);
  const priorT = on(b, 'prior', 44);
  const innerT = on(b, 'focus', 48);
  const innerSweep = on(b, 'focus', 150);
  const logT = on(b, 'log', 56);
  const closedT = on(b, 'closed', 48);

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
      y: 230,
      idx: 1,
      yVal: 1,
      len: 4,
      c1: P.coral,
      c2: P.purple,
      tokens: ['1600', '800', '1600', '6200'],
    },
    {
      y: 410,
      idx: 2,
      yVal: 0,
      len: 12,
      c1: P.blue,
      c2: P.cyan,
    },
    {
      y: 590,
      idx: 3,
      yVal: 0,
      len: 7,
      c1: P.blue,
      c2: P.lightCyan,
    },
  ];

  // Subtle vertical spine connecting training examples i = 1..m
  g.line([112, 190, 112, 685], P.axis, 1.8, 0.55 * intro, false, true);
  g.tex('i = 1, \\dots, m', 112, 725, 24, 'formula', {color: P.gloss, a: 0.9 * intro});

  // Finite single-pass scan highlight across tokens during `focus`, settling cleanly to 0
  const sweepEnv = innerSweep > 0 && innerSweep < 1
    ? ease(innerSweep / 0.14) * (1 - ease((innerSweep - 0.84) / 0.16))
    : 0;

  for (let ei = 0; ei < emails.length; ei++) {
    const em = emails[ei];
    const rowA = intro * mix(0.62, 1, onAt(b, 40 + ei * 65, 42));
    const revT = clamp(emailsT * 1.35 - ei * 0.14);
    const tileW = em.len === 4 ? 86 : em.len === 12 ? 34 : 50;
    const gap = em.len === 4 ? 10 : em.len === 12 ? 5 : 8;
    const totalW = em.len * tileW + (em.len - 1) * gap;
    const startX = 145;

    // Email index & variable length labels above ribbon
    g.tex(`y^{(${em.idx})} = ${em.yVal}`, startX, em.y - 34, 23, 'formula', {
      color: em.idx === 1 ? P.coral : P.cyan,
      a: rowA,
      align: 'left',
    });
    g.tex(`n_{${em.idx}} = ${em.len}`, startX + Math.max(220, totalW), em.y - 34, 23, 'formula', {
      color: P.gold,
      a: rowA * mix(0.55, 1, emailsT),
      align: 'right',
    });

    // Variable-length token tiles
    for (let j = 0; j < em.len; j++) {
      const tx = startX + j * (tileW + gap);
      const tileA = rowA * mix(0.35, 1, ease(clamp(revT * 1.4 - (j / em.len) * 0.45)));
      const frac = em.len > 1 ? j / (em.len - 1) : 0.5;
      const bell = sweepEnv * Math.exp(-Math.pow((frac - innerSweep) * 4.2, 2));
      g.gradRect([tx, em.y - 12, tileW, 52], em.c1, em.c2, {
        dir: 'x',
        line: em.c2,
        st: 1.2,
        a: tileA * (0.72 + 0.26 * bell),
        glow: 6 + 8 * bell,
        main: true,
      });
      if (em.tokens && em.tokens[j]) {
        g.text(em.tokens[j], tx + tileW * 0.5, em.y + 14, 20, 'number', {
          color: P.white,
          a: tileA * 0.95,
          font: 'mono',
        });
      }
    }

    // Flowing luminous bezier filament from each email sequence into the likelihood stage
    const endX = startX + totalW + 16;
    const flowT = ease(clamp(eqT * 1.25 - ei * 0.1));
    if (flowT > 0.01) {
      g.bezier(
        [endX, em.y + 14],
        [endX + 125, em.y + 14],
        [690, 290],
        [785, 290],
        em.idx === 1 ? P.coral : P.cyan,
        {st: 2.2, a: 0.74 * flowT, t: flowT, arrow: true, glow: 8, main: true},
      );
    }
  }

  // Ellipsis dots below email 3
  for (let d = 0; d < 3; d++) {
    g.dot(320, 668 + d * 18, 3.2, P.gloss, 0.55 * intro);
  }

  // Right zone: Unified Joint Likelihood formula (single g.tex with \textcolor)
  const eqX = 1315;
  const eqY = 285;
  if (eqT > 0.01) {
    g.tex(`\\mathcal{L}(\\phi_y,\\phi_{k|y=0},\\phi_{k|y=1}) = \\textcolor{${P.gold}}{\\prod_{i=1}^{m}} \\left( \\textcolor{${P.purple}}{\\prod_{j=1}^{n_i}} p(\\textcolor{${P.cyan}}{x_j^{(i)}} \\mid y^{(i)}) \\right) \\textcolor{${P.green}}{p(y^{(i)})}`,
      eqX,
      eqY,
      32,
      'formula',
      {color: P.white, a: intro * clamp(eqT * 2), write: eqT, glow: 6},
    );
  }

  // Color-linked luminous braces aligned beneath the 3 structural parts of L
  if (outerT > 0.02) {
    drawBraceH(g, 1260, 1332, 348, 1, P.gold, {a: outerT * 0.92, depth: 12, glow: 8, main: true});
    g.text('m emails', 1296, 392, 21, 'gloss', {color: P.gold, a: outerT * 0.92});
  }
  if (innerT > 0.02) {
    drawBraceH(g, 1348, 1564, 348, 1, P.purple, {a: innerT * 0.92, depth: 12, glow: 8, main: true});
    g.text('variable tokens', 1456, 392, 21, 'gloss', {color: P.purple, a: innerT * 0.92});
  }
  if (priorT > 0.02) {
    drawBraceH(g, 1582, 1684, 348, 1, P.green, {a: priorT * 0.92, depth: 12, glow: 8, main: true});
    g.text('class prior', 1633, 392, 21, 'gloss', {color: P.green, a: priorT * 0.92});
  }

  // Logarithm wave zoomRibbon transforming products into clean sums
  if (logT > 0.02) {
    g.zoomRibbon([1260, 1684, 424], [1070, 1615, 512], P.green, {
      fill2: P.gold,
      line: P.green,
      st: 1.6,
      a: 0.85 * logT,
      fillAlpha: 0.16,
      t: logT,
      glow: 8,
      main: true,
    });
    g.tex('\\log', 1405, 466, 26, 'formula', {color: P.gold, a: logT, glow: 6});
    g.tex(`\\ell = \\textcolor{${P.gold}}{\\sum_{i=1}^{m}} \\left( \\textcolor{${P.purple}}{\\sum_{j=1}^{n_i}} \\log p(\\textcolor{${P.cyan}}{x_j^{(i)}} \\mid y^{(i)}) + \\textcolor{${P.green}}{\\log p(y^{(i)})} \\right)`,
      eqX,
      580,
      32,
      'formula',
      {color: P.white, a: clamp(logT * 2), write: logT, glow: 6},
    );
  }

  // Closed-form MLE climax at bottom right
  if (closedT > 0.02) {
    g.line([1055, 676, 1575, 676], P.green, 2.2, 0.72 * closedT, false, true, false, 8);
    g.tex(`\\nabla \\ell = 0`, 1215, 730, 30, 'formula', {
      color: P.gold,
      a: clamp(closedT * 2),
      write: closedT,
      glow: 8,
    });
    g.text('Closed-Form MLE', 1320, 730, 24, 'anchor', {
      color: P.green,
      a: closedT,
      align: 'left',
    });
  }
}

// ---------------------------------------------------------------------------
// s12 (#12): l06_12_multinomial_mle_meaning (2814f)
// Intuitive meaning of Multinomial MLE + 200 / 100,000 classroom example + Indicator 1{.}
// ---------------------------------------------------------------------------
function s12MultinomialMleMeaning(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const eqW = onAt(b, 20, 56);
  const denomT = on(b, 'denom', 48);
  const numerT = on(b, 'focus', 48);
  const exT = on(b, 'example', 52);
  const ratioT = on(b, 'ratio', 48);
  const ind1T = on(b, 'ind', 48);
  const ind2T = on(b, 'ind2', 48);

  // Top hero formula (single unified g.tex)
  g.tex(`\\textcolor{${P.purple}}{\\phi_{k \\mid y=0}} = \\frac{\\textcolor{${P.gold}}{\\sum_{i=1}^{m} \\mathbf{1}\\{y^{(i)}=0\\} \\sum_{j=1}^{n_i} \\mathbf{1}\\{x_j^{(i)}=k\\}}}{\\textcolor{${P.cyan}}{\\sum_{i=1}^{m} \\mathbf{1}\\{y^{(i)}=0\\}\\, n_i}}`,
    780,
    210,
    42,
    'formula',
    {color: P.white, a: intro, write: eqW, glow: 6},
  );

  // Floating numerator & denominator callout filaments to right side
  if (numerT > 0.02) {
    g.bezier([1260, 158], [1325, 148], [1375, 144], [1435, 144], P.gold, {
      st: 2.2,
      a: 0.85 * numerT,
      t: numerT,
      arrow: true,
      glow: 8,
      main: true,
    });
    g.text('Word k Count', 1460, 144, 25, 'anchor', {color: P.gold, a: numerT, align: 'left'});
  }
  if (denomT > 0.02) {
    g.bezier([1178, 264], [1280, 274], [1365, 278], [1435, 278], P.cyan, {
      st: 2.2,
      a: 0.85 * denomT,
      t: denomT,
      arrow: true,
      glow: 8,
      main: true,
    });
    g.text('Non-Spam Tokens', 1460, 278, 25, 'anchor', {color: P.cyan, a: denomT, align: 'left'});
  }

  // Lower-left proportional token pool (100,000 tokens in y = 0 emails)
  const poolX = 130;
  const poolY = 455;
  const poolW = 1000;
  const poolH = 82;
  const poolA = intro * mix(0.45, 1, denomT);

  g.text('Non-Spam Pool', poolX, poolY - 34, 24, 'anchor', {
    color: P.cyan,
    a: poolA,
    align: 'left',
  });
  g.text('100,000 tokens', poolX + poolW, poolY - 34, 24, 'number', {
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
    const sliceX = poolX + 350;
    const sliceW = 26;
    g.gradRect([sliceX, poolY - 4, sliceW, poolH + 8], P.gold, P.yellow, {
      dir: 'y',
      line: P.white,
      st: 1.8,
      a: exT,
      glow: 14,
      main: true,
    });

    // Zoom ribbon fanning down from the 200-token golden slice into magnified strip
    const magX0 = 260;
    const magX1 = 610;
    const magY = 635;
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
    g.gradRect([magX0, magY, magX1 - magX0, 52], P.gold, P.orange, {
      dir: 'x',
      line: P.gold,
      st: 1.6,
      a: 0.92 * exT,
      glow: 10,
      main: true,
    });
    g.text('"drugs" · 200', (magX0 + magX1) * 0.5, magY + 26, 24, 'number', {
      color: P.bg,
      a: exT,
      weight: 700,
    });
  }

  // Direct numeric MLE estimate readout beside magnified strip
  if (ratioT > 0.02) {
    g.tex(`\\hat{\\phi}_{\\text{drugs} \\mid y=0} = \\frac{\\textcolor{${P.gold}}{200}}{\\textcolor{${P.cyan}}{100{,}000}} = \\textcolor{${P.green}}{0.002}`,
      890,
      664,
      34,
      'formula',
      {color: P.white, a: clamp(ratioT * 2), write: ratioT, glow: 8},
    );
  }

  // Right-bottom Indicator function switch mini-apparatus (1{2 = 1 + 1} = 1, 1{3 = 5} = 0)
  if (ind1T > 0.02) {
    g.line([1245, 435, 1245, 760], P.axis, 1.4, 0.55 * ind1T, false, true);
    g.text('Indicator', 1535, 456, 24, 'anchor', {color: P.white, a: ind1T});

    // Switch 1: True -> 1
    g.line([1295, 590, 1780, 590], P.green, 1.8, 0.45 * ind1T, false, true);
    drawGlowDot(g, 1320, 554, 10, P.green, {a: ind1T, glow: 14, main: true});
    g.tex(`\\mathbf{1}\\{\\,2 = 1 + 1\\,\\} = \\textcolor{${P.green}}{1}`, 1525, 554, 33, 'formula', {
      color: P.white,
      a: clamp(ind1T * 2),
      write: ind1T,
      glow: 6,
    });
    g.text('True', 1765, 554, 21, 'gloss', {color: P.green, a: ind1T, align: 'right'});
  }

  if (ind2T > 0.02) {
    // Switch 2: False -> 0
    g.line([1295, 712, 1780, 712], P.coral, 1.8, 0.45 * ind2T, false, true);
    drawRing(g, 1320, 676, 10, P.coral, {st: 2.8, a: ind2T, glow: 12, main: true});
    g.tex(`\\mathbf{1}\\{\\,3 = 5\\,\\} = \\textcolor{${P.coral}}{0}`, 1525, 676, 33, 'formula', {
      color: P.white,
      a: clamp(ind2T * 2),
      write: ind2T,
      glow: 6,
    });
    g.text('False', 1765, 676, 21, 'gloss', {color: P.coral, a: ind2T, align: 'right'});
  }
}

// ---------------------------------------------------------------------------
// s13 (#13): l06_13_multinomial_vs_bernoulli_contrast (2749f)
// Split-stage direct contrast: Per-Document (Bernoulli) vs Per-Token (Multinomial)
// ---------------------------------------------------------------------------
function s13MultinomialVsBernoulliContrast(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const bernT = on(b, 'bern', 52);
  const capT = on(b, 'cap', 46);
  const multiT = on(b, 'multi', 52);
  const testT = on(b, 'test', 46);
  const winT = on(b, 'win', 48);

  // Subtle vertical spine splitting the two models cleanly
  g.line([960, 96, 960, 795], P.axis, 1.5, 0.55 * intro, false, true);

  // Sparse 2-word column labels
  g.text('Per-Document', 495, 114, 26, 'anchor', {color: P.cyan, a: intro, weight: 700});
  g.text('Per-Token', 1425, 114, 26, 'anchor', {
    color: P.purple,
    a: intro * mix(0.45, 1, multiT),
    weight: 700,
  });

  // Top formulas on each half
  if (bernT > 0.01) {
    g.tex(`\\phi_{j \\mid y=0} = \\frac{\\sum_{i=1}^{m} \\mathbf{1}\\{x_j^{(i)}=1 \\wedge y^{(i)}=0\\}}{\\textcolor{${P.cyan}}{\\sum_{i=1}^{m} \\mathbf{1}\\{y^{(i)}=0\\}}}`,
      495,
      218,
      32,
      'formula',
      {color: P.white, a: clamp(bernT * 2), write: bernT, glow: 5},
    );
  }
  if (multiT > 0.01) {
    g.tex(`\\phi_{k \\mid y=0} = \\frac{\\sum_{i=1}^{m} \\mathbf{1}\\{y^{(i)}=0\\} \\sum_{j=1}^{n_i} \\mathbf{1}\\{x_j^{(i)}=k\\}}{\\textcolor{${P.purple}}{\\sum_{i=1}^{m} \\mathbf{1}\\{y^{(i)}=0\\}\\, n_i}}`,
      1425,
      218,
      31,
      'formula',
      {color: P.white, a: clamp(multiT * 2), write: multiT, glow: 5},
    );
  }

  // Middle bar comparison: 3 emails containing "drugs" 1x, 5x, and 10x
  const cases = [
    {label: '1× drugs', count: 1, y: 360},
    {label: '5× drugs', count: 5, y: 450},
    {label: '10× drugs', count: 10, y: 540},
  ] as const;

  // Left half: Bernoulli caps ALL three at 1 doc
  const bBaseX = 275;
  const bUnitW = 148;
  const bA = intro * mix(0.55, 1, bernT);
  for (const row of cases) {
    g.text(row.label, bBaseX - 24, row.y + 22, 22, 'number', {color: P.gloss, a: bA, align: 'right', font: 'mono'});
    g.line([bBaseX, row.y + 44, 880, row.y + 44], P.axis, 1, 0.32 * bA);
    const [aCyan, aCoral] = crossfade(capT);
    if (aCyan > 0.01) {
      g.gradRect([bBaseX, row.y, bUnitW, 42], P.blue, P.cyan, {
        dir: 'x',
        line: P.cyan,
        st: 1.4,
        a: bA * aCyan * 0.88,
        glow: 6,
        main: true,
      });
    }
    if (aCoral > 0.01) {
      g.gradRect([bBaseX, row.y, bUnitW, 42], P.coral, P.orange, {
        dir: 'x',
        line: P.coral,
        st: 1.5,
        a: bA * aCoral * 0.9,
        glow: 8,
        main: true,
      });
    }
    g.text('= 1 doc', bBaseX + bUnitW + 24, row.y + 22, 23, 'number', {
      color: P.white,
      a: bA,
      align: 'left',
    });
  }

  // Hard coral cap ceiling line at x = bBaseX + bUnitW
  if (capT > 0.02) {
    const capX = bBaseX + bUnitW;
    g.line([capX, 336, capX, 608], P.coral, 2.8, 0.9 * capT, false, true, true, 10);
    g.text('Cap = 1', capX + 18, 612, 22, 'gloss', {color: P.coral, a: capT, align: 'left'});
  }

  // Right half: Multinomial scales proportionally 1x, 5x, 10x
  const mBaseX = 1195;
  const mMaxW = 550;
  const mA = intro * mix(0.32, 1, multiT);
  for (let idx = 0; idx < cases.length; idx++) {
    const row = cases[idx];
    const barW = (row.count / 10) * mMaxW * mix(0.18, 1, multiT);
    g.text(row.label, mBaseX - 24, row.y + 22, 22, 'number', {color: P.gloss, a: mA, align: 'right', font: 'mono'});
    g.line([mBaseX, row.y + 44, 1815, row.y + 44], P.axis, 1, 0.32 * mA);
    g.gradRect([mBaseX, row.y, barW, 42], P.purple, P.gold, {
      dir: 'x',
      line: P.gold,
      st: 1.4,
      a: mA * 0.92,
      glow: 8 + idx * 2,
      main: true,
    });
    if (multiT > 0.4) {
      const tickA = ease((multiT - 0.4) / 0.6) * mA * 0.55;
      for (let t = 1; t < row.count; t++) {
        const tx = mBaseX + (t / 10) * mMaxW * mix(0.18, 1, multiT);
        g.line([tx, row.y + 4, tx, row.y + 38], P.bg, 1.5, tickA);
      }
    }
    g.text(`${row.count}×`, mBaseX + barW + 18, row.y + 22, 23, 'number', {
      color: P.gold,
      a: mA,
      align: 'left',
    });
  }

  // Bottom test-time likelihood weighting comparison
  if (testT > 0.02) {
    g.text('Test Likelihood', 140, 682, 22, 'gloss', {color: P.gloss, a: testT, align: 'left'});
    g.tex(`\\text{2× / 5×} \\;\\Rightarrow\\; \\textcolor{${P.coral}}{\\phi^1}`, 485, 742, 32, 'formula', {
      color: P.white,
      a: testT,
    });
    g.gradRect([665, 724, 120, 36], P.coral, P.orange, {
      dir: 'x',
      line: P.coral,
      st: 1.4,
      a: testT * 0.78,
      main: true,
    });

    g.text('Frequency Weighting', 1055, 682, 22, 'gloss', {color: P.green, a: testT, align: 'left'});
    g.tex(`\\text{2×} \\Rightarrow \\textcolor{${P.cyan}}{\\phi^2}`, 1155, 742, 30, 'formula', {
      color: P.white,
      a: testT,
    });
    g.gradRect([1280, 726, 130 * testT, 32], P.blue, P.cyan, {
      dir: 'x',
      line: P.cyan,
      st: 1.4,
      a: testT * 0.85,
      main: true,
    });

    g.tex(`\\text{5×} \\Rightarrow \\textcolor{${P.gold}}{\\phi^5}`, 1535, 742, 30, 'formula', {
      color: P.white,
      a: testT,
      glow: 8 * winT,
    });
    g.gradRect([1660, 726, 165 * mix(0.65, 1, winT), 32], P.green, P.gold, {
      dir: 'x',
      line: P.gold,
      st: 1.6,
      a: testT * 0.95,
      glow: 10 + 8 * winT,
      main: true,
    });
  }
}

// ---------------------------------------------------------------------------
// s14 (#14): l06_14_oov_and_unk_token (2538f)
// Out-of-Vocabulary (OOV) rare token bifurcates into Ignore vs Top 10,000 + UNK
// ---------------------------------------------------------------------------
function s14OovAndUnkToken(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const oovT = on(b, 'oov', 48);
  const splitT = on(b, 'split', 42);
  const dropT = on(b, 'drop', 48);
  const top10kT = on(b, 'top10k', 48);
  const unkT = on(b, 'unk', 54);
  const smoothT = on(b, 'smooth', 48);

  // Left incoming token stream rail (y = 445)
  g.line([110, 445, 625, 445], P.axis, 2.2, 0.65 * intro, false, true);
  const streamTokens: readonly {text: string; x: number; oov?: boolean}[] = [
    {text: 'buy', x: 175},
    {text: 'free', x: 310},
    {text: 'OOV', x: 485, oov: true},
  ];
  for (const tk of streamTokens) {
    if (tk.oov) {
      // Crisp finite arrival ring expansion (0 idle sine oscillation)
      const ringR = mix(36, 48, oovT);
      const oa = intro * mix(0.45, 1, oovT);
      drawRing(g, tk.x, 445, ringR, P.coral, {st: 2.6, a: oa * 0.85, glow: 14, main: true});
      g.gradRect([tk.x - 42, 419, 84, 52], P.coral, P.orange, {
        dir: 'x',
        line: P.gold,
        st: 1.8,
        a: oa * 0.92,
        glow: 12,
        main: true,
      });
      g.text('OOV', tk.x, 445, 23, 'number', {color: P.white, a: oa, font: 'mono', weight: 700});
      g.tex(`x_j \\notin V`, tk.x, 366, 28, 'formula', {color: P.coral, a: oovT, glow: 6});
      g.text('Out-of-Vocabulary', tk.x, 524, 21, 'gloss', {color: P.coral, a: oovT});
    } else {
      g.gradRect([tk.x - 44, 421, 88, 48], P.blue, P.cyan, {
        dir: 'x',
        line: P.lightCyan,
        st: 1.4,
        a: intro * 0.82,
        glow: 6,
        main: true,
      });
      g.text(tk.text, tk.x, 445, 22, 'sample', {color: P.white, a: intro, font: 'mono'});
    }
  }

  // Bifurcation junction node at (625, 445)
  drawGlowDot(g, 625, 445, 8, P.gold, {a: intro * mix(0.4, 1, splitT), glow: 12, main: true});

  // Upper Branch: Ignore & Skip (y = 225)
  const upA = intro * mix(0.22, 1, dropT);
  const upPathT = ease(clamp(splitT * 0.55 + dropT * 0.65));
  g.bezier([625, 445], [720, 445], [740, 225], [860, 225], P.coral, {
    st: 2.6,
    a: 0.82 * upA,
    t: Math.max(0.12, upPathT),
    dashed: true,
    arrow: true,
    glow: 8,
    main: true,
  });

  g.text('Ignore Token', 895, 162, 25, 'anchor', {color: P.coral, a: upA, align: 'left'});
  const ghostX = mix(920, 1020, dropT);
  g.rect([ghostX - 38, 198, 76, 48], P.coral, 2.0, upA * mix(0.8, 0.24, dropT), true, true);
  g.text('OOV', ghostX, 222, 21, 'sample', {color: P.coral, a: upA * mix(0.85, 0.28, dropT), font: 'mono'});
  drawStrike(g, ghostX - 42, 248, ghostX + 42, 194, P.coral, dropT, {a: upA, st: 2.6, glow: 8});

  if (dropT > 0.02) {
    g.tex(`\\prod_{j:\\, \\textcolor{${P.cyan}}{x_j \\in V}} p(x_j \\mid y)`,
      1410,
      228,
      36,
      'formula',
      {color: P.white, a: clamp(dropT * 2), write: dropT, glow: 6},
    );
    g.text('Skip in Product', 1410, 296, 22, 'gloss', {color: P.gloss, a: dropT * 0.9});
  }

  // Lower Branch: Top 10,000 Vocabulary + #10,001 UNK Special Slot (y = 555)
  const loA = intro * mix(0.24, 1, top10kT);
  const loPathT = ease(clamp(splitT * 0.45 + top10kT * 0.65));
  g.bezier([625, 445], [725, 445], [745, 558], [875, 558], P.purple, {
    st: 2.8,
    a: 0.88 * loA,
    t: Math.max(0.12, loPathT),
    arrow: true,
    glow: 10,
    main: true,
  });

  g.text('Map to UNK', 895, 464, 25, 'anchor', {
    color: P.purple,
    a: loA,
    align: 'left',
  });

  // Top 10,000 vocabulary ribbon
  const vX = 895;
  const vY = 514;
  const vW = 620;
  const vH = 72;
  g.gradRect([vX, vY, vW, vH], P.blue, P.cyan, {
    dir: 'x',
    line: P.lightCyan,
    st: 1.6,
    a: loA * 0.84,
    glow: 8,
    main: true,
  });
  g.text('Top 10,000  (1 ... 10,000)', vX + vW * 0.5, vY + 36, 23, 'number', {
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
  g.text('#10,001 · UNK', unkX + unkW * 0.5, vY + 36, 24, 'number', {
    color: P.bg,
    a: unkGlowA,
    font: 'mono',
    weight: 700,
  });

  // Curved rare-word funnel streaming directly into UNK slot at unkT
  if (unkT > 0.02) {
    g.bezier([525, 472], [810, 642], [1340, 642], [unkX + unkW * 0.5, vY + vH + 10], P.gold, {
      st: 2.6,
      a: 0.9 * unkT,
      t: unkT,
      arrow: true,
      glow: 12,
      main: true,
    });
  }

  // Smooth spam vs non-spam UNK probability meters with Laplace +1 protection
  if (smoothT > 0.02) {
    const my1 = 682;
    const my2 = 746;
    g.tex(`\\phi_{\\text{UNK} \\mid y=1}`, 1010, my1, 26, 'formula', {color: P.coral, a: smoothT, align: 'right'});
    g.gradRect([1040, my1 - 16, 360 * smoothT, 32], P.coral, P.orange, {
      dir: 'x',
      line: P.coral,
      st: 1.4,
      a: smoothT * 0.9,
      glow: 8,
      main: true,
    });
    g.text('Spam', 1425, my1, 22, 'gloss', {color: P.coral, a: smoothT, align: 'left'});

    g.tex(`\\phi_{\\text{UNK} \\mid y=0}`, 1010, my2, 26, 'formula', {color: P.cyan, a: smoothT, align: 'right'});
    g.gradRect([1040, my2 - 16, 165 * smoothT, 32], P.blue, P.cyan, {
      dir: 'x',
      line: P.cyan,
      st: 1.4,
      a: smoothT * 0.9,
      glow: 6,
      main: true,
    });
    g.text('Non-Spam + Laplace', 1230, my2, 22, 'gloss', {color: P.green, a: smoothT, align: 'left'});
  }
}

// ---------------------------------------------------------------------------
// s15 (#15): l06_15_multinomial_laplace_question (2401f + 180f hold, QUESTION #1)
// Keep (960, 831)/(960, 843) spotless for #FFD43B countdown ring!
// Visuals end strictly at y <= 730. Zero MathJax \boxed{}, zero Math.sin jitter (maxDelta = 0)!
// ---------------------------------------------------------------------------
function s15MultinomialLaplaceQuestion(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const eqW = onAt(b, 20, 56);
  const plus1T = on(b, 'plus1', 42);
  const focusT = on(b, 'focus', 44);
  const vocabT = on(b, 'vocab', 44);
  const indexkT = on(b, 'indexk', 44);
  const indexGlide = on(b, 'indexk', 120);
  const sumT = on(b, 'sum', 48);
  const blankT = on(b, 'blank', 46);

  // Hero Question Formula centered left-of-center (x = 760, y = 335)
  g.tex(`\\phi_{\\textcolor{${P.purple}}{k} \\mid y=0} = \\frac{\\textcolor{${P.green}}{1} + \\sum_{i=1}^{m}\\sum_{j=1}^{n_i}\\mathbf{1}\\{x_j^{(i)}=\\textcolor{${P.purple}}{k} \\wedge y^{(i)}=0\\}}{\\textcolor{${P.gold}}{\\;\\,?\\;\\,} + \\sum_{i=1}^{m}\\mathbf{1}\\{y^{(i)}=0\\}\\,n_i}`,
    760,
    335,
    46,
    'formula',
    {color: P.white, a: intro, write: eqW, glow: 6},
  );

  // Steady glowing golden dashed frame centered dead-on denominator '?' slot (0 shimmer, clean clearance below fraction bar)
  const boxX = 602;
  const boxY = 359;
  const boxW = 58;
  const boxH = 60;
  const frameA = intro * mix(0.55, 1, focusT);
  g.rect([boxX, boxY, boxW, boxH], P.gold, 3.0, frameA, true, true, 14);
  if (blankT > 0.02) {
    g.rect([boxX - 7, boxY - 7, boxW + 14, boxH + 14], P.gold, 1.8, blankT * 0.72, false, false, 16);
  }

  // Numerator +1 emerald buoyancy lift callout aligned directly above '1'
  if (plus1T > 0.02) {
    g.line([493, 245, 493, 202], P.green, 2.6, plus1T * 0.9, true, true, false, 10);
    g.text('Zero-Count Floor', 493, 174, 22, 'gloss', {color: P.green, a: plus1T});
  }

  // Left subtle visual anchor rail so main:true bounding box is balanced across the whole stage
  g.line([145, 165, 145, 585], P.axis, 1.6, 0.45 * intro, false, true);
  g.dot(145, 165, 4.5, P.green, intro * mix(0.45, 1, plus1T), true, 8);
  g.dot(145, 585, 4.5, P.gold, intro * mix(0.45, 1, focusT), true, 8);

  // Right Context Column: Vertical 10,000-word vocabulary scale (x = 1420..1780, y = 165..585)
  const barX = 1420;
  const barY = 165;
  const barH = 420;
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
    g.text('Vocab Size', 1625, 318, 22, 'gloss', {color: P.gloss, a: vocabT * 0.9});
  }

  // Smooth finite glide to a settled word index k in {1, ..., 10,000} (0 idle sine oscillation)
  if (indexkT > 0.02) {
    const py = mix(barY + 34, barY + barH * 0.62, ease(indexGlide));
    drawGlowDot(g, barX + 9, py, 8.5, P.purple, {a: indexkT, glow: 14, main: true});
    g.line([barX + 20, py, 1495, 430], P.purple, 2.0, 0.72 * indexkT, false, false, true, 6);
    g.tex(`k \\in \\{1, \\dots, 10{,}000\\}`, 1635, 430, 26, 'formula', {
      color: P.purple,
      a: clamp(indexkT * 2),
      write: indexkT,
      glow: 6,
    });
    g.text('Word Index', 1635, 472, 22, 'gloss', {color: P.purple, a: indexkT * 0.92});
  }

  // Normalization constraint cleanly at y = 605 (leaves y = 700..890 spotless for countdown ring!)
  if (sumT > 0.02) {
    g.tex(`\\sum_{k=1}^{|V|} \\phi_{k \\mid y=0} = \\textcolor{${P.gold}}{1}`, 760, 605, 36, 'formula', {
      color: P.white,
      a: clamp(sumT * 2),
      write: sumT,
      glow: 8,
    });
    g.bezier([745, 550], [715, 496], [655, 476], [632, 438], P.gold, {
      st: 2.2,
      a: 0.78 * sumT,
      t: sumT,
      arrow: true,
      dashed: true,
      glow: 8,
      main: true,
    });
  }
}

// ---------------------------------------------------------------------------
// s16 (#16): l06_16_multinomial_laplace_answer (2507f)
// Reveal |V| = 10,000, cross out traps 2 and k, lift 10,000-word spectrum by +1 to sum = 1
// ---------------------------------------------------------------------------
function s16MultinomialLaplaceAnswer(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const eqW = onAt(b, 18, 50);
  const ansT = on(b, 'ans', 38);
  const trapsT = on(b, 'traps', 44);
  const clashT = on(b, 'clash', 44);
  const sampleT = on(b, 'sample', 56);
  const sumupT = on(b, 'sumup', 52);
  const normT = on(b, 'norm', 52);

  // Top resolved Laplace smoothing formula with glowing emerald |V|
  g.tex(`\\phi_{\\textcolor{${P.purple}}{k} \\mid y=0} = \\frac{\\textcolor{${P.green}}{1} + \\sum_{i=1}^{m}\\sum_{j=1}^{n_i}\\mathbf{1}\\{x_j^{(i)}=\\textcolor{${P.purple}}{k} \\wedge y^{(i)}=0\\}}{\\textcolor{${P.green}}{|V|} + \\sum_{i=1}^{m}\\mathbf{1}\\{y^{(i)}=0\\}\\,n_i}`,
    960,
    198,
    45,
    'formula',
    {color: P.white, a: intro, write: eqW, glow: 6},
  );

  // Subtle green callout highlight beneath |V|
  if (ansT > 0.02) {
    g.tex(`|V| = 10{,}000`, 830, 314, 32, 'formula', {
      color: P.green,
      a: clamp(ansT * 2),
      write: ansT,
      glow: 10,
    });
    drawCheckMark(g, 984, 314, 15, P.green, ansT, {a: ansT, glow: 10, main: true});
  }

  // Right-side Trap Rejection Strip (crosses out 2 and k cleanly)
  if (trapsT > 0.02) {
    g.line([1315, 365, 1315, 765], P.axis, 1.4, 0.5 * trapsT, false, true);
    g.text('Not Valid Here', 1560, 388, 24, 'anchor', {color: P.coral, a: trapsT});

    // Trap 1: 2 (Binary only)
    g.tex(`2`, 1405, 458, 36, 'formula', {color: P.coral, a: trapsT});
    drawStrike(g, 1380, 480, 1430, 434, P.coral, trapsT, {a: trapsT, st: 3.0, glow: 10, main: true});
    g.text('Binary Model', 1465, 458, 22, 'gloss', {color: P.gloss, a: trapsT, align: 'left'});
  }
  if (clashT > 0.02) {
    // Trap 2: k (word index, not vocab size)
    g.tex(`k`, 1405, 542, 36, 'formula', {color: P.coral, a: clashT});
    drawStrike(g, 1380, 564, 1430, 518, P.coral, clashT, {a: clashT, st: 3.0, glow: 10, main: true});
    g.text('Word Index', 1465, 542, 22, 'gloss', {color: P.coral, a: clashT, align: 'left'});
  }

  // Left-bottom 10,000-word vocabulary probability lift spectrum (32 representative bars)
  const spX = 135;
  const spW = 1110;
  const baseY = 740;
  const maxBarH = 225;
  const barGap = 6;
  const nBars = VOCAB_COUNTS.length;
  const barW = (spW - (nBars - 1) * barGap) / nBars;
  const liftH = 42 * sampleT;
  const spA = intro * mix(0.55, 1, on(b, 'focus', 44));

  g.line([spX - 10, baseY, spX + spW + 10, baseY], P.gloss, 2.0, spA * 0.85, false, true);
  g.text('k = 1', spX, baseY + 30, 20, 'number', {color: P.gloss, a: spA, align: 'left', font: 'mono'});
  g.text('10,000 Vocabulary Words', spX + spW * 0.5, baseY + 30, 21, 'gloss', {color: P.cyan, a: spA});
  g.text('k = 10,000', spX + spW, baseY + 30, 20, 'number', {color: P.gloss, a: spA, align: 'right', font: 'mono'});

  for (let i = 0; i < nBars; i++) {
    const cnt = VOCAB_COUNTS[i];
    const x = spX + i * (barW + barGap);
    const rawH = (cnt / 22) * (maxBarH - 46);
    if (rawH > 0.5) {
      g.gradRect([x, baseY - liftH - rawH, barW, rawH], P.blue, P.cyan, {
        dir: 'y',
        line: P.lightCyan,
        st: 1.0,
        a: spA * 0.85,
        main: true,
      });
    } else if (sampleT < 0.95) {
      g.dot(x + barW * 0.5, baseY - 6, 4.2, P.coral, spA * (1 - sampleT), false, 8);
    }

    // Rising +1 Laplace pseudocount floor across every single word
    if (liftH > 0.6) {
      g.gradRect([x, baseY - liftH, barW, liftH], P.green, P.gold, {
        dir: 'y',
        line: P.green,
        st: 1.0,
        a: sampleT * 0.92,
        glow: 6,
        main: true,
      });
    }
  }

  // Horizontal summation brace noting +1 x 10,000 = +10,000
  if (sumupT > 0.05) {
    const sa = ease((sumupT - 0.05) / 0.95);
    drawBraceH(g, spX, spX + spW, 452, -1, P.green, {a: sa * 0.9, depth: 12, glow: 8, main: true});
    g.tex(`+1 \\times 10{,}000 = \\textcolor{${P.green}}{+10{,}000}`, spX + spW * 0.5, 412, 28, 'formula', {
      color: P.white,
      a: clamp(sa * 2),
      write: sa,
      glow: 6,
    });
  }

  // Right-bottom strict normalization proof
  if (normT > 0.02) {
    g.tex(`\\sum_{k=1}^{|V|} \\phi_{k \\mid y=0} = \\frac{\\textcolor{${P.green}}{10{,}000} + N_0}{\\textcolor{${P.green}}{10{,}000} + N_0} = \\textcolor{${P.gold}}{1}`,
      1575,
      686,
      30,
      'formula',
      {color: P.white, a: clamp(normT * 2), write: normT, glow: 8},
    );
  }
}

// ---------------------------------------------------------------------------
// s17 (#17): l06_17_quick_and_dirty_engineering (2747f)
// Anti-pattern (10,000 LOC -> compile error) vs Quick Baseline + Error Analysis Funnel (3-6 mo branches)
// ---------------------------------------------------------------------------
function s17QuickAndDirtyEngineering(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const compT = on(b, 'compare', 44);
  const fastT = on(b, 'fast', 46);
  const antiT = on(b, 'focus', 56);
  const loopT = on(b, 'loop', 52);
  const casesT = on(b, 'cases', 48);
  const costT = on(b, 'cost', 48);

  // UPPER TRACK (y = 200): Anti-Pattern — Write 10,000 lines before first compile
  const upY = 200;
  const upA = intro * mix(0.32, 1, antiT);
  g.text('10,000 Lines · First Compile', 155, 138, 24, 'anchor', {
    color: P.coral,
    a: upA,
    align: 'left',
  });
  const barProgress = mix(0.24, 1, antiT);
  const trackX0 = 155;
  const trackW = 1350;
  g.gradRect([trackX0, upY - 18, trackW * barProgress, 36], P.axis, P.coral, {
    dir: 'x',
    line: P.coral,
    st: 1.5,
    a: upA * 0.85,
    glow: 8 * antiT,
    main: true,
  });
  g.text('10,000 LOC', trackX0 + trackW * 0.45, upY, 22, 'number', {
    color: P.white,
    a: upA * 0.92,
    font: 'mono',
  });

  // Settled crash burst at the far right (0 idle sine oscillation)
  const crashX = trackX0 + trackW + 46;
  const crashR = mix(20, 30, antiT);
  drawRing(g, crashX, upY, crashR, P.coral, {st: 2.6, a: antiT * 0.9, glow: 14, main: true});
  drawCross(g, crashX, upY, 14, P.coral, {st: 3.4, a: antiT, glow: 12});
  g.text('Compile Error', crashX + 44, upY, 22, 'anchor', {
    color: P.coral,
    a: antiT,
    align: 'left',
    font: 'mono',
  });

  // Subtle horizontal divider separating anti-pattern from disciplined ML loop
  g.line([155, 310, 1765, 310], P.axis, 1.2, 0.4 * intro);

  // LOWER TRACK (y = 370..775): Quick Baseline -> Error Analysis Funnel -> Prioritized Branches
  g.text('Quick Baseline', 155, 364, 25, 'anchor', {
    color: P.green,
    a: intro * mix(0.55, 1, compT),
    align: 'left',
  });

  // Node 1: Fast Baseline (Naive Bayes / GDA)
  const n1X = 275;
  const n1Y = 568;
  const n1A = intro * mix(0.65, 1, fastT);
  drawRing(g, n1X, n1Y, 94, P.green, {st: 3.0, a: n1A * 0.92, glow: 14, main: true});
  drawRing(g, n1X, n1Y, 82, P.cyan, {st: 1.6, a: n1A * 0.65, glow: 6});
  g.text('NB / GDA', n1X, n1Y - 14, 26, 'anchor', {color: P.white, a: n1A, weight: 700});
  g.text('0 iterations', n1X, n1Y + 20, 20, 'number', {color: P.green, a: n1A, font: 'mono'});
  g.text('Non-Iterative', n1X, n1Y + 126, 22, 'gloss', {color: P.green, a: n1A});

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
    [fnX0, 466],
    [fnX1, 524],
    [fnX1, 612],
    [fnX0, 670],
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
  g.text('Error', (fnX0 + fnX1) * 0.5, 552, 25, 'anchor', {color: P.white, a: fnA, weight: 700});
  g.text('Analysis', (fnX0 + fnX1) * 0.5, 586, 24, 'gloss', {color: P.gold, a: fnA * 0.95});

  // Quiet downward exit for correctly classified emails
  if (loopT > 0.2) {
    const okA = ease((loopT - 0.2) / 0.8);
    g.bezier([715, 650], [715, 704], [715, 720], [715, 762], P.green, {
      st: 2.0,
      a: 0.65 * okA,
      t: okA,
      dashed: true,
      arrow: true,
    });
    g.text('Correct', 742, 742, 21, 'gloss', {color: P.green, a: okA * 0.88, align: 'left'});
  }

  // Node 3: Three anti-spam engineering branches (each 3-6 mo effort)
  const branches: readonly {
    y: number;
    code: string;
    color: string;
    errShare: number;
    priority?: boolean;
  }[] = [
    {y: 446, code: 'M0RTGAGE', color: P.gold, errShare: 0.92, priority: true},
    {y: 568, code: 'Spoofed Headers', color: P.cyan, errShare: 0.44},
    {y: 690, code: 'Malicious URLs', color: P.purple, errShare: 0.30},
  ];

  for (let i = 0; i < branches.length; i++) {
    const br = branches[i];
    const brT = ease(clamp(casesT * 1.35 - i * 0.16));
    if (brT <= 0.01) continue;
    const isFocus = Boolean(br.priority);
    const dim = isFocus ? 1 : mix(1, 0.46, costT);
    const brA = brT * dim;

    // Graceful bezier stream from funnel output to branch
    g.bezier([fnX1 + 8, 568], [945, 568], [960, br.y], [1070, br.y], br.color, {
      st: isFocus ? 3.2 : 2.2,
      a: 0.88 * brA,
      t: brT,
      arrow: true,
      glow: isFocus ? 12 : 6,
      main: true,
    });

    // Proportional error-share bar
    const barW = 360 * br.errShare * brT;
    g.gradRect([1095, br.y - 22, barW, 44], br.color, isFocus ? P.green : P.blue, {
      dir: 'x',
      line: br.color,
      st: isFocus ? 2.0 : 1.3,
      a: brA * 0.9,
      glow: isFocus ? 12 : 5,
      main: true,
    });

    // Branch labels (mono for M0RTGAGE, clean Arabic 3-6 mo)
    g.text(br.code, 1105, br.y - 40, 23, 'anchor', {
      color: br.color,
      a: brA,
      align: 'left',
      font: 'mono',
      weight: isFocus ? 700 : 400,
    });
    g.text('3–6 mo', 1520, br.y, 23, 'number', {
      color: isFocus ? P.gold : P.gloss,
      a: brA * mix(0.55, 1, costT),
      align: 'left',
      font: 'mono',
    });

    if (isFocus && costT > 0.05) {
      drawCheckMark(g, 1665, br.y, 16, P.green, costT, {a: costT, glow: 12, main: true});
    }
  }
}

// ---------------------------------------------------------------------------
// s18 (#18): l06_18_word_embeddings_and_nonlinear_need (2616f)
// Left: Isolated discrete words -> 3D Word Embeddings clusters; Right: 2D Nonlinear rings defeat linear line
// ---------------------------------------------------------------------------
function s18WordEmbeddingsAndNonlinearNeed(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const pairsT = on(b, 'pairs', 48);
  const embedT = on(b, 'embed', 110);
  const orbitT = on(b, 'embed', 200); // Smooth finite 3D orbit settling cleanly well before stableFrame 1550
  const pivotT = on(b, 'pivot', 48);
  const ringsT = on(b, 'rings', 56);
  const sweepT = on(b, 'rings', 240);
  const failT = on(b, 'fail', 80);

  // Subtle vertical divider between Left (Embeddings) and Right (Nonlinear 2D plane)
  g.line([920, 102, 920, 795], P.axis, 1.4, 0.5 * intro, false, true);

  // ---------------- LEFT STAGE: Isolated Words -> 3D Semantic Embedding Space ----------------
  const [isoTitleA, embTitleA] = phaseSwap(embedT);
  if (isoTitleA > 0.01) {
    g.text('Isolated Words', 475, 112, 25, 'anchor', {color: P.gloss, a: intro * isoTitleA});
  }
  if (embTitleA > 0.01) {
    g.text('Word Embeddings', 475, 112, 25, 'anchor', {color: P.purple, a: intro * embTitleA, weight: 700});
  }

  // Isolation dashed walls fade out smoothly as embedT rises 0 -> 1
  const wallA = intro * (1 - embedT);
  if (wallA > 0.01) {
    g.line([405, 175, 405, 700], P.axis, 1.8, wallA * 0.65, false, true, true);
    g.line([115, 345, 735, 345], P.axis, 1.8, wallA * 0.65, false, false, true);
    g.line([115, 525, 735, 525], P.axis, 1.8, wallA * 0.65, false, false, true);
  }

  // Lightweight 3D semantic vector space with finite settled orbit (maxDelta = 0 when settled)
  const camEmb = makeCam3D({
    yaw: mix(-0.74, -0.32, ease(orbitT)),
    pitch: 0.34,
    dist: 6.6,
    cx: 475,
    cy: 450,
    scale: 850,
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
    const sy = mix(w.isoSlot[1] + 15, pr.y, ease(embedT));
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
  g.text('Nonlinear Boundary', 1390, 112, 25, 'anchor', {color: P.coral, a: rA, weight: 700});

  const ax = createAxes2D({
    x0: 1025,
    y0: 760,
    x1: 1765,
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

  // Finite sweep of hopeless linear decision boundary w^T x + b = 0, settling cleanly by failT
  const theta = mix(0.45, 2.38, ease(sweepT)) + 0.18 * ease(failT);
  const nx = Math.cos(theta);
  const ny = Math.sin(theta);
  const lineBias = mix(0.0, 0.34, ease(failT));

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
      g.tex(`\\theta^T x = 0`, 1170, 222, 28, 'formula', {color: P.coral, a: failT, glow: 8});
      g.text('Linear Fails', 1170, 262, 21, 'gloss', {color: P.coral, a: failT});
    }
  }
}

// ---------------------------------------------------------------------------
// s19 (#19): l06_19_high_dim_lift_motivation (2570f)
// cinema3d.ts FLAGSHIP 3D STAGE #1: 2D rings lift onto 3D Paraboloid z = x1^2 + x2^2 & gold plane slices cleanly!
// ---------------------------------------------------------------------------
function s19HighDimLiftMotivation(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const phiT = on(b, 'phi', 56);
  const polyT = on(b, 'poly', 48);
  const liftT = on(b, 'lift', 160);
  const sliceT = on(b, 'slice', 76);
  const painT = on(b, 'pain', 52);
  const infT = on(b, 'inf', 52);

  // Top unified feature-map equation (single g.tex)
  if (phiT > 0.01) {
    g.tex(`\\textcolor{${P.purple}}{\\phi(x)} = \\big[\\,\\textcolor{${P.cyan}}{x_1},\\; \\textcolor{${P.cyan}}{x_2},\\; \\textcolor{${P.gold}}{x_1^2},\\; \\textcolor{${P.gold}}{x_2^2},\\; \\textcolor{${P.purple}}{x_1 x_2},\\; \\dots\\,\\big]^T`,
      960,
      94,
      36,
      'formula',
      {color: P.white, a: clamp(phiT * 2), write: phiT, glow: 6},
    );
  }

  // Smooth finite 3D camera choreography: tilts & orbits during lift/slice, then locks rock-steady!
  const liftE = ease(liftT);
  const sliceE = ease(sliceT);
  const painE = ease(painT);
  const orbitYaw = mix(-0.48, -0.90, liftE) - 0.14 * sliceE;
  const camCx = mix(960, 705, painE);
  const cam = makeCam3D({
    yaw: orbitYaw,
    pitch: mix(0.84, 0.32, liftE),
    dist: mix(9.4, 7.65, liftE),
    cx: camCx,
    cy: mix(430, 446, liftE),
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
    a: 0.22 * intro * mix(0.85, 1, polyT),
    borderAlpha: 0.54 * intro,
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

  // Axis labels projected cleanly outside the separating plane
  const px1 = cam.project([2.68, 0, 0]);
  const px2 = cam.project([0, 2.68, 0]);
  const pz = cam.project([0, 0, 2.26]);
  if (px1.visible && px1.y < 855) g.tex('x_1', px1.x, px1.y, 24, 'formula', {color: P.lightCyan, a: 0.95 * intro, glow: 4});
  if (px2.visible && px2.y < 855) g.tex('x_2', px2.x, px2.y, 24, 'formula', {color: P.lightCyan, a: 0.95 * intro, glow: 4});
  if (pz.visible && liftE > 0.35) {
    const za = ease((liftE - 0.35) / 0.65);
    g.tex('z = x_1^2 + x_2^2', pz.x + 14, pz.y - 10, 24, 'formula', {color: P.gold, a: za, align: 'left', glow: 6});
  }

  // Unified painter-sorted 3D surfaces: Translucent Paraboloid Bowl + Golden Separating Hyperplane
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
        yMaxScreen: 865,
        opacityFn: (r: number, _th: number, _z: number, shade: number) =>
          clamp(0.38 * liftE * shade * (0.35 + 0.65 * (r / 2.02))),
        main: true,
      },
    });
  }
  if (sliceT > 0.02) {
    const pSpan = 1.98 * sliceE;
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
        yMaxScreen: 865,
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
    for (let k = 0; k < 6; k++) {
      const th = (k / 6) * Math.PI * 2 + 0.3;
      const rx = LIFT_RCUT * Math.cos(th);
      const ry = LIFT_RCUT * Math.sin(th);
      const pTop = cam.project([rx, ry, LIFT_ZCUT]);
      const pBot = cam.project([rx, ry, 0]);
      if (pTop.visible && pBot.visible && pTop.y < 865 && pBot.y < 865) {
        g.line([pTop.x, pTop.y, pBot.x, pBot.y], P.gold, 1.3, 0.36 * sliceT, false, false, true);
      }
    }
  }

  // Painter-sorted 3D data points lifting cleanly off z = 0 onto the paraboloid
  const projPts = RING_SAMPLES.map(s => {
    const z = liftE * paraboloidZ(s.x1, s.x2);
    const pr = cam.project([s.x1, s.x2, z]);
    const prBase = cam.project([s.x1, s.x2, 0]);
    return {s, z, pr, prBase};
  }).sort((a, b) => b.pr.depth - a.pr.depth);

  for (const item of projPts) {
    if (!item.pr.visible || item.pr.y > 865) continue;
    if (liftE > 0.1 && item.s.y === -1 && item.prBase.visible && item.prBase.y < 865) {
      g.line([item.prBase.x, item.prBase.y, item.pr.x, item.pr.y], P.coral, 1.1, 0.22 * liftE);
    }
    const r = clamp(9.5 - item.pr.depth * 0.32) * 0.5 + 5.2;
    if (item.s.y === 1) {
      drawGlowDot(g, item.pr.x, item.pr.y, r, P.cyan, {a: intro, glow: 11, main: true});
    } else {
      drawGlowDot(g, item.pr.x, item.pr.y, r, P.coral, {a: intro, glow: 11, main: true});
    }
  }

  // Clean external callout with golden pointer to the left edge of the separating hyperplane
  if (sliceT > 0.15) {
    const pLeft = cam.project([-1.98, 0.4, LIFT_ZCUT]);
    if (pLeft.visible) {
      const sa = ease((sliceT - 0.15) / 0.85);
      const lblX = Math.max(210, camCx - 540);
      const lblY = 278;
      g.bezier([lblX, lblY + 26], [lblX + 45, lblY + 80], [pLeft.x - 45, pLeft.y - 30], [pLeft.x - 10, pLeft.y - 4], P.gold, {
        st: 2.0,
        a: 0.85 * sa,
        t: sa,
        arrow: true,
        glow: 8,
        main: true,
      });
      g.text('Flat Hyperplane', lblX, lblY, 23, 'anchor', {
        color: P.gold,
        a: sa,
      });
    }
  }

  // Right-side Manual Feature Engineering Pain + Vision toward R^infinity
  if (painT > 0.02) {
    const rx = 1585;
    g.line([1315, 220, 1315, 760], P.axis, 1.4, 0.48 * painT, false, true);
    g.text('Manual Features', rx, 255, 25, 'anchor', {color: P.coral, a: painT, weight: 700});

    g.tex(`\\textcolor{${P.coral}}{\\sqrt{x_1}}\\; ?`, rx, 360, 36, 'formula', {
      color: P.white,
      a: clamp(painT * 2),
      write: painT,
      glow: 6,
    });
    g.tex(`\\textcolor{${P.orange}}{x_1\\, x_2^{2/3}}\\; ?`, rx, 452, 36, 'formula', {
      color: P.white,
      a: clamp(painT * 2),
      write: painT,
      glow: 6,
    });
    g.tex(`\\textcolor{${P.purple}}{x_1^3\\, x_2}\\; ?`, rx, 542, 34, 'formula', {
      color: P.white,
      a: clamp(painT * 2),
      write: painT,
      glow: 6,
    });
  }

  if (infT > 0.02) {
    const rx = 1585;
    g.line([1375, 620, 1795, 620], P.gold, 1.8, 0.72 * infT, false, true, false, 8);
    g.tex(`\\mathbb{R}^{2} \\;\\to\\; \\mathbb{R}^{100{,}000} \\;\\to\\; \\textcolor{${P.gold}}{\\mathbb{R}^{\\infty}}`,
      rx,
      684,
      31,
      'formula',
      {color: P.purple, a: clamp(infT * 2), write: infT, glow: 10},
    );
    g.text('Infinite Space', rx, 738, 22, 'gloss', {color: P.gold, a: infT});
  }
}

// ---------------------------------------------------------------------------
// s20 (#20): l06_20_svm_roadmap_and_turnkey (2614f)
// Real-World ML Toolbox Constellation, Three Luminous Architectural Arches & Turnkey Convergence Dial
// ---------------------------------------------------------------------------
function s20SvmRoadmapAndTurnkey(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const svmT = on(b, 'svm', 42);
  const toolT = on(b, 'toolbox', 48);
  const turnT = on(b, 'focus', 52);
  const s1T = on(b, 'step1', 44);
  const s2T = on(b, 'step2', 44);
  const s3T = on(b, 'step3', 38);

  // Top Real-World ML Toolbox Constellation (y = 140 — zero PPT title banner)
  const tools: readonly {x: number; label: string; color: string; hero?: boolean}[] = [
    {x: 340, label: 'Deep Learning', color: P.gloss},
    {x: 740, label: 'SVM', color: P.gold, hero: true},
    {x: 1150, label: 'Naive Bayes', color: P.cyan},
    {x: 1560, label: 'Factor Analysis', color: P.purple},
  ];
  const tbA = intro * mix(0.28, 1, Math.max(svmT * 0.55, toolT));
  for (let i = 0; i < tools.length - 1; i++) {
    g.line([tools[i].x + 22, 148, tools[i + 1].x - 22, 148], P.axis, 1.4, tbA * 0.48);
  }
  for (const t of tools) {
    const dim = t.hero ? 1 : mix(0.88, 0.56, turnT);
    const nodeA = t.hero ? intro * mix(0.5, 1, svmT) : tbA * dim;
    drawGlowDot(g, t.x, 148, t.hero ? 11 : 7, t.color, {a: nodeA, glow: t.hero ? 16 : 6, main: true});
    g.text(t.label, t.x, 112, t.hero ? 26 : 21, 'anchor', {
      color: t.color,
      a: nodeA,
      weight: t.hero ? 700 : 400,
    });
  }

  // Three Luminous Architectural Arches (x = 435, 960, 1485, baseY = 590)
  const archBaseY = 590;
  const archHalfW = 210;
  const archH = 315;
  const baseArchA = intro * mix(0.28, 0.45, turnT);

  // Arch 1: Optimal Margin (GOLD — Today's Core Focus)
  const a1 = Math.max(baseArchA, s1T);
  drawArchPortal(g, 435, archBaseY, archHalfW, archH, P.gold, {
    fill2: P.bg,
    a: a1,
    fillAlpha: mix(0.05, 0.16, s1T),
    st: mix(2.0, 3.4, s1T),
    glow: 8 + 10 * s1T,
    main: true,
  });
  const mCx = 435;
  const mCy = 460;
  g.line([mCx - 110, mCy + 60, mCx + 110, mCy - 60], P.gold, 3.2, a1, false, true, false, 12);
  g.line([mCx - 128, mCy + 28, mCx + 92, mCy - 92], P.green, 2.0, a1 * 0.85, false, false, true, 6);
  g.line([mCx - 92, mCy + 92, mCx + 128, mCy - 28], P.green, 2.0, a1 * 0.85, false, false, true, 6);
  drawGlowDot(g, mCx - 50, mCy - 18, 7.5, P.cyan, {a: a1, glow: 10});
  drawGlowDot(g, mCx + 14, mCy - 50, 7.5, P.cyan, {a: a1, glow: 10});
  drawRing(g, mCx + 44, mCy + 18, 8, P.coral, {st: 2.6, a: a1, glow: 9});
  drawRing(g, mCx - 16, mCy + 54, 8, P.coral, {st: 2.6, a: a1, glow: 9});
  g.text('Today', mCx, 332, 20, 'gloss', {color: P.gold, a: a1});
  g.text('Optimal Margin', mCx, 632, 25, 'anchor', {color: P.gold, a: a1, weight: 700});

  // Arch 2: Kernels -> R^100,000 -> R^infinity (PURPLE — Next Lecture)
  const a2 = Math.max(baseArchA * 0.85, s2T);
  drawArchPortal(g, 960, archBaseY, archHalfW, archH, P.purple, {
    fill2: P.bg,
    a: a2,
    fillAlpha: mix(0.04, 0.14, s2T),
    st: mix(1.8, 3.0, s2T),
    glow: 6 + 10 * s2T,
    main: true,
  });
  g.text('Next Lecture', 960, 332, 20, 'gloss', {color: P.purple, a: a2});
  if (s2T > 0.02) {
    g.tex(`\\mathbb{R}^{100{,}000} \\to \\textcolor{${P.gold}}{\\mathbb{R}^{\\infty}}`, 960, 444, 30, 'formula', {
      color: P.purple,
      a: clamp(s2T * 2),
      write: s2T,
      glow: 8,
    });
    g.tex(`K(x, z)`, 960, 518, 34, 'formula', {
      color: P.cyan,
      a: clamp(s2T * 2),
      write: s2T,
      glow: 8,
    });
  }
  g.text('Kernels', 960, 632, 25, 'anchor', {color: P.purple, a: a2, weight: 700});

  // Arch 3: Soft Margin / Non-Separable (CYAN — Next Lecture)
  const a3 = Math.max(baseArchA * 0.85, s3T);
  drawArchPortal(g, 1485, archBaseY, archHalfW, archH, P.cyan, {
    fill2: P.bg,
    a: a3,
    fillAlpha: mix(0.04, 0.14, s3T),
    st: mix(1.8, 3.0, s3T),
    glow: 6 + 10 * s3T,
    main: true,
  });
  g.text('Next Lecture', 1485, 332, 20, 'gloss', {color: P.cyan, a: a3});
  g.line([1395, 512, 1575, 422], P.cyan, 2.8, a3, false, false, false, 8);
  g.line([1380, 485, 1560, 395], P.gloss, 1.6, a3 * 0.65, false, false, true);
  g.line([1410, 539, 1590, 449], P.gloss, 1.6, a3 * 0.65, false, false, true);
  drawGlowDot(g, 1455, 432, 7, P.cyan, {a: a3, glow: 8});
  drawRing(g, 1520, 500, 7.5, P.coral, {st: 2.5, a: a3, glow: 8});
  drawRing(g, 1485, 450, 8.5, P.gold, {st: 2.4, a: a3, glow: 10});
  if (s3T > 0.02) {
    g.tex(`\\xi_i \\ge 0`, 1485, 548, 28, 'formula', {
      color: P.gold,
      a: clamp(s3T * 2),
      write: s3T,
      glow: 6,
    });
  }
  g.text('Soft Margin', 1485, 632, 25, 'anchor', {color: P.cyan, a: a3, weight: 700});

  // Subtle connecting arrows between the 3 arches
  g.line([660, 460, 735, 460], P.gold, 2.2, 0.72 * s1T, true, false, false, 6);
  g.line([1185, 460, 1260, 460], P.purple, 2.2, 0.72 * s2T, true, false, false, 6);

  // Bottom-left / lower turnkey geometric convergence dial (no alpha tuning)
  if (turnT > 0.02) {
    const ty = 758;
    drawTurnkeyDial(g, 330, ty + 8, 42, turnT, {a: turnT, main: true});
    g.text('Turnkey Solver', 402, ty, 24, 'anchor', {
      color: P.green,
      a: turnT,
      align: 'left',
      weight: 700,
    });

    drawRing(g, 670, ty, 24, P.coral, {st: 2.2, a: turnT * 0.85, glow: 8, main: true});
    g.tex('\\alpha', 670, ty, 26, 'formula', {color: P.coral, a: turnT});
    drawStrike(g, 648, ty + 20, 692, ty - 20, P.coral, turnT, {a: turnT, st: 2.8, glow: 8});
    g.text('No Rate Tuning', 716, ty, 22, 'gloss', {
      color: P.gloss,
      a: turnT,
      align: 'left',
    });
    drawCheckMark(g, 922, ty, 14, P.green, turnT, {a: turnT, glow: 10});
  }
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
