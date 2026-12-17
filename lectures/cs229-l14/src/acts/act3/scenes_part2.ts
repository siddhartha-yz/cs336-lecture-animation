// CS229 L14 Act 3 Part 2: s26..s30 (True 3B1B v4 Gold · 100% Pure English Canvas)
import {texWithGloss} from '../../instruments';
import {
  createAxes2D,
  drawAxes2D,
  drawCurve2D,
  drawGlowDot,
  drawProbe2D,
  drawRing,
  onAt,
  phaseSwap,
} from '../../kit';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {
  BATCH_GLYPHS,
  drawMiniGlyph,
  drawSampleTile,
  drawSimMatrix,
  SIM_MATRIX_6,
  sparseTag,
  texRow,
} from './helpers';

// ---------------------------------------------------------------------------
// s26 — Monotonicity Proof: Pushing Off-Diagonals Down (frames=2363, stable=[1108, 2009])
// ---------------------------------------------------------------------------
export function paintS26(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);

  // Top definitions: A = exp(S_ii) > 0 (writes 815..875, done before 1108)
  const defAW = onAt(b, 815, 60);
  if (defAW > 0.01) {
    g.tex('\\textcolor{' + P.green + '}{A} = \\exp(S_{ii}) > 0', 515, 102, 34, 'formula', {
      color: P.white,
      a: intro,
      write: defAW,
    });
  }
  // B_neg = sum exp(S_ij) > 0 (writes 1130..1195, strictly after 1108 and well before 2009)
  const defBW = onAt(b, 1130, 65);
  if (defBW > 0.01) {
    g.tex('\\textcolor{' + P.coral + '}{B_{\\mathrm{neg}}} = \\sum_{j \\neq i} \\exp(S_{ij}) > 0', 1385, 102, 34, 'formula', {
      color: P.white,
      a: intro,
      write: defBW,
    });
  }

  // Hero collapsed loss equation (writes 1575..1645, strictly between 1108 and 2009)
  const heroW = onAt(b, 1575, 70);
  if (heroW > 0.01) {
    g.tex(
      '\\ell_i = -\\log \\frac{\\textcolor{' + P.green + '}{A}}{\\textcolor{' + P.green + '}{A} + \\textcolor{' + P.coral + '}{B_{\\mathrm{neg}}}}',
      960,
      216,
      44,
      'formula',
      {color: P.white, a: intro, write: heroW},
    );
  }

  // 3-Stage Synchronized Curve Chain: B_neg in [0.4, 6.0], fixed A = 2.0
  const AVal = 2.0;
  const sweepT = onAt(b, 1910, 390);
  const bNegCur = mix(1.0, 5.2, sweepT);
  const ratioCur = AVal / (AVal + bNegCur);
  const logCur = Math.log(ratioCur);
  const lossCur = -logCur;

  const plotsA = onAt(b, 140, 65) * intro;
  const curveT = onAt(b, 260, 85);
  const probeA = onAt(b, 1760, 48) * intro;

  // Stage 1: Ratio r = A / (A + B_neg) — strictly DECREASING
  const ax1 = createAxes2D({x0: 145, y0: 725, x1: 545, y1: 370, xRange: [0, 6], yRange: [0, 1.05]});
  drawAxes2D(g, ax1, {
    a: plotsA,
    xTicks: [0, 2, 4, 6],
    yTicks: [0, 0.5, 1],
    gridAlpha: 0.14,
    main: true,
  });
  drawCurve2D(g, ax1, bn => AVal / (AVal + bn), {
    color: P.cyan,
    st: 3.4,
    a: plotsA,
    t: curveT,
    glow: 10,
    main: true,
  });
  g.tex('\\frac{A}{A + B_{\\mathrm{neg}}} \\;\\downarrow', 345, 336, 28, 'formula', {color: P.cyan, a: plotsA});
  g.tex('B_{\\mathrm{neg}}', 572, 725, 22, 'formula', {color: P.coral, a: plotsA, align: 'left'});
  if (probeA > 0.01) {
    drawProbe2D(g, ax1, bNegCur, ratioCur, {a: probeA, vProgress: 1, hProgress: 1, color: P.gold, glow: 9});
    g.text(ratioCur.toFixed(2), ax1.px(bNegCur) + 16, ax1.py(ratioCur) - 24, 22, 'number', {
      color: P.gold,
      a: probeA,
      align: 'left',
      weight: 700,
    });
  }

  // Stage 2: Log(r) — strictly DECREASING (negative values)
  const ax2 = createAxes2D({x0: 760, y0: 725, x1: 1160, y1: 370, xRange: [0, 6], yRange: [-1.6, 0.1]});
  drawAxes2D(g, ax2, {
    a: plotsA,
    xTicks: [0, 2, 4, 6],
    yTicks: [-1.5, -1, -0.5, 0],
    gridAlpha: 0.14,
    main: true,
  });
  drawCurve2D(g, ax2, bn => Math.log(AVal / (AVal + bn)), {
    color: P.purple,
    st: 3.4,
    a: plotsA,
    t: curveT,
    glow: 10,
    main: true,
  });
  g.tex('\\log\\!\\left(\\frac{A}{A + B_{\\mathrm{neg}}}\\right) \\;\\downarrow', 960, 336, 26, 'formula', {
    color: P.purple,
    a: plotsA,
  });
  g.tex('B_{\\mathrm{neg}}', 1186, 725, 22, 'formula', {color: P.coral, a: plotsA, align: 'left'});
  if (probeA > 0.01) {
    drawProbe2D(g, ax2, bNegCur, logCur, {a: probeA, vProgress: 1, hProgress: 1, color: P.gold, glow: 9});
    g.text(logCur.toFixed(2), ax2.px(bNegCur) + 16, ax2.py(logCur) - 24, 22, 'number', {
      color: P.gold,
      a: probeA,
      align: 'left',
      weight: 700,
    });
  }

  // Stage 3: Negative Log Loss — strictly INCREASING!
  const ax3 = createAxes2D({x0: 1375, y0: 725, x1: 1775, y1: 370, xRange: [0, 6], yRange: [0, 1.6]});
  drawAxes2D(g, ax3, {
    a: plotsA,
    xTicks: [0, 2, 4, 6],
    yTicks: [0, 0.5, 1, 1.5],
    gridAlpha: 0.14,
    main: true,
  });
  drawCurve2D(g, ax3, bn => -Math.log(AVal / (AVal + bn)), {
    color: P.coral,
    st: 3.8,
    a: plotsA,
    t: curveT,
    glow: 12,
    main: true,
  });
  g.tex('-\\log\\!\\left(\\frac{A}{A + B_{\\mathrm{neg}}}\\right) \\;\\uparrow', 1575, 336, 26, 'formula', {
    color: P.coral,
    a: plotsA,
  });
  g.tex('B_{\\mathrm{neg}}', 1800, 725, 22, 'formula', {color: P.coral, a: plotsA, align: 'left'});
  if (probeA > 0.01) {
    drawProbe2D(g, ax3, bNegCur, lossCur, {a: probeA, vProgress: 1, hProgress: 1, color: P.gold, glow: 10});
    g.text(lossCur.toFixed(2), ax3.px(bNegCur) - 18, ax3.py(lossCur) - 26, 22, 'number', {
      color: P.gold,
      a: probeA,
      align: 'right',
      weight: 700,
    });
  }

  // Connecting implication arrows between panels
  const impA = plotsA * onAt(b, 420, 48);
  g.line([590, 548, 695, 548], P.gold, 2.8, impA, true, false, false, 6);
  g.line([1205, 548, 1310, 548], P.gold, 2.8, impA, true, false, false, 6);

  // Sparse bottom conclusion label (pure English, <= 40 chars)
  texWithGloss(g, 'Repulsion Proof · Increasing in', 'B_{\\mathrm{neg}}', 960, 822, 26, {
    glossColor: P.gloss,
    texColor: P.coral,
    a: intro * onAt(b, 1850, 50),
    weight: 700,
  });
}

// ---------------------------------------------------------------------------
// s27 — Monotonicity Proof: Pulling Diagonals Up (frames=2688, stable=[1258, 2285])
// ---------------------------------------------------------------------------
export function paintS27(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);

  // Top Hero Equation with Phase-Exclusive Algebraic Rewrite (1080..1190, settled BEFORE stableFrame 1258!)
  const [oldEqA, newEqA] = phaseSwap(onAt(b, 1080, 110));
  if (oldEqA > 0.01) {
    g.tex(
      '\\ell_i = -\\log \\frac{\\textcolor{' + P.green + '}{A}}{\\textcolor{' + P.green + '}{A} + \\textcolor{' + P.coral + '}{B_{\\mathrm{neg}}}}',
      960,
      130,
      44,
      'formula',
      {color: P.white, a: intro * oldEqA},
    );
  }
  if (newEqA > 0.01) {
    g.tex(
      '\\ell_i = -\\log\\!\\left(1 - \\frac{\\textcolor{' + P.coral + '}{B_{\\mathrm{neg}}}}{\\textcolor{' + P.green + '}{A} + \\textcolor{' + P.coral + '}{B_{\\mathrm{neg}}}}\\right)',
      960,
      130,
      44,
      'formula',
      {color: P.white, a: intro * newEqA},
    );
  }

  // Sweep A upward across 1566..2510 (fixed B_neg = 2.0)
  const bNeg = 2.0;
  const sweepA = onAt(b, 1566, 940);
  const aCur = mix(0.8, 6.8, sweepA);
  const negFrac = bNeg / (aCur + bNeg); // decreases 0.71 -> 0.23
  const oneMinus = 1 - negFrac; // increases 0.29 -> 0.77
  const logVal = Math.log(oneMinus); // increases -1.25 -> -0.26
  const lossVal = -logVal; // decreases 1.25 -> 0.26

  // Left Half: 4-Step Live Monotonic Gauge Bars (x=115..865, y=275..735)
  const leftA = intro;
  const barX = 435;
  const barMaxW = 360;
  const rows: readonly {
    y: number;
    tex: string;
    valText: string;
    frac: number;
    col: string;
    col2: string;
    dir: string;
    reveal: number;
  }[] = [
    {
      y: 315,
      tex: '\\frac{B_{\\mathrm{neg}}}{A + B_{\\mathrm{neg}}}',
      valText: negFrac.toFixed(2),
      frac: clamp(negFrac),
      col: P.coral,
      col2: P.orange,
      dir: '\\downarrow',
      reveal: onAt(b, 140, 50),
    },
    {
      y: 435,
      tex: '1 - \\frac{B_{\\mathrm{neg}}}{A + B_{\\mathrm{neg}}}',
      valText: oneMinus.toFixed(2),
      frac: clamp(oneMinus),
      col: P.cyan,
      col2: P.green,
      dir: '\\uparrow',
      reveal: onAt(b, 260, 50),
    },
    {
      y: 555,
      tex: '\\log\\!\\left(1 - \\tfrac{B_{\\mathrm{neg}}}{A + B_{\\mathrm{neg}}}\\right)',
      valText: logVal.toFixed(2),
      frac: clamp((logVal + 1.5) / 1.5),
      col: P.blue,
      col2: P.lightCyan,
      dir: '\\uparrow',
      reveal: onAt(b, 380, 50),
    },
    {
      y: 675,
      tex: '\\ell_i = -\\log(\\cdots)',
      valText: lossVal.toFixed(2),
      frac: clamp(lossVal / 1.5),
      col: P.green,
      col2: P.gold,
      dir: '\\downarrow',
      reveal: onAt(b, 500, 50),
    },
  ];

  for (const r of rows) {
    const ra = leftA * r.reveal;
    if (ra <= 0.01) continue;
    g.tex(r.tex, barX - 24, r.y, 26, 'formula', {color: r.col, a: ra, align: 'right'});
    g.line([barX, r.y + 22, barX + barMaxW, r.y + 22], P.axis, 1.4, ra * 0.65);
    const w = Math.max(8, barMaxW * r.frac);
    g.gradRect([barX, r.y - 16, w, 34], r.col, r.col2, {
      dir: 'x',
      line: r.col,
      st: 1.5,
      a: ra * 0.9,
      glow: 6,
      main: true,
    });
    g.text(r.valText, barX + barMaxW + 18, r.y, 24, 'number', {color: r.col, a: ra, align: 'left', weight: 700});
    g.tex(r.dir, barX + barMaxW + 96, r.y, 28, 'formula', {color: r.col, a: ra * onAt(b, 1580, 48)});
  }

  // Right Half: Smooth Decreasing Loss Surface ell_i(A) (x=1015..1790, y=275..735)
  const ax = createAxes2D({
    x0: 1035,
    y0: 725,
    x1: 1785,
    y1: 285,
    xRange: [0.2, 7.6],
    yRange: [0, 2.45],
  });
  drawAxes2D(g, ax, {
    a: intro,
    xTicks: [1, 2, 3, 4, 5, 6, 7],
    yTicks: [0, 0.5, 1.0, 1.5, 2.0],
    gridAlpha: 0.14,
    main: true,
  });

  // Subtle shaded area under curve
  const curveT = onAt(b, 200, 80);
  if (curveT > 0.05) {
    const polyPts: Point[] = [[ax.px(0.4), ax.py(0)]];
    const xEnd = mix(0.4, 7.4, curveT);
    for (let k = 0; k <= 48; k++) {
      const xv = mix(0.4, xEnd, k / 48);
      const yv = -Math.log(xv / (xv + bNeg));
      polyPts.push([ax.px(xv), Math.max(ax.y1, ax.py(yv))]);
    }
    polyPts.push([ax.px(xEnd), ax.py(0)]);
    g.poly(polyPts, {fill: P.green, fill2: P.cyan, a: intro * 0.16, fillAlpha: 1, main: false});
  }

  drawCurve2D(g, ax, a => -Math.log(a / (a + bNeg)), {
    xMin: 0.4,
    xMax: 7.4,
    color: P.green,
    st: 4.0,
    a: intro,
    t: curveT,
    glow: 12,
    main: true,
  });

  // Live Emerald Slider & Golden Probe
  const probeA = intro * onAt(b, 760, 50);
  if (probeA > 0.01) {
    drawProbe2D(g, ax, aCur, lossVal, {a: probeA, vProgress: 1, hProgress: 1, color: P.gold, glow: 12});
    g.tex(`A = ${aCur.toFixed(1)},\\; \\ell_i = ${lossVal.toFixed(2)}`, ax.px(5.1), ax.py(2.05), 30, 'formula', {
      color: P.green,
      a: probeA,
    });
  }
  g.tex('A = \\exp(S_{ii})', 1785, 782, 24, 'formula', {color: P.green, a: intro, align: 'right'});
  g.tex('\\ell_i', 1010, 272, 28, 'formula', {color: P.gold, a: intro, align: 'right'});

  // Sparse bottom label
  texWithGloss(g, 'Attraction Proof · Decreasing in', 'A = \\exp(S_{ii})', 960, 828, 26, {
    glossColor: P.gloss,
    texColor: P.green,
    a: intro * onAt(b, 2150, 50),
    weight: 700,
  });
}

// ---------------------------------------------------------------------------
// s28 — Softmax Multi-Class Classification Lens (frames=2531, stable=[1180, 2151])
// ---------------------------------------------------------------------------
export function paintS28(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);

  // Top Hero Softmax -> Cross-Entropy Identity (writes 510..585, done well before 1180)
  const eqW = onAt(b, 510, 75);
  if (eqW > 0.01) {
    g.tex(`p_i = \\frac{\\textcolor{${P.gold}}{\\exp(S_{ii})}}{\\sum_{j=1}^{B} \\exp(S_{ij})} \\quad\\Longrightarrow\\quad \\ell_i = -\\log \\textcolor{${P.gold}}{p_i}`, 960, 108, 40, 'formula', {color: P.white, a: intro, write: eqW});
  }

  // Left Stage: 6x6 Similarity Matrix with Anchor Row i = 3 (index 2) Illuminated
  const focusRow = 2;
  const rowHighlight = onAt(b, 200, 60);
  const matX = 165;
  const matY = 260;
  const cell = 64;
  const gap = 5;
  const mat = drawSimMatrix(g, matX, matY, {
    n: 6,
    cell,
    gap,
    a: intro,
    fillProgress: 1,
    diagGlow: 0.75,
    activeRow: focusRow,
    dimOthers: rowHighlight,
    showValues: true,
    showHeaders: true,
    valueScale: 1,
    main: true,
  });

  // Glowing frame around Row i=3
  const [r0x, r0y] = mat.cellRect(focusRow, 0);
  g.rect([r0x - 6, r0y - 6, mat.w + 12, cell + 12], P.gold, 2.6, intro * rowHighlight, false, false, 10);

  // Extraction Zoom Ribbon from Row i=3 to Right Logit/Softmax Bar Chart
  const extractT = onAt(b, 520, 65);
  g.bezier([r0x + mat.w + 10, r0y + cell * 0.5], [655, r0y + cell * 0.5], [690, 480], [770, 480], P.cyan, {
    st: 3.0,
    a: intro * extractT * 0.85,
    t: extractT,
    arrow: true,
    glow: 8,
  });

  // Right Stage: Morphing Logits -> Softmax Probabilities Bar Chart (x=790..1800, y=245..705)
  const rawLogits = SIM_MATRIX_6[focusRow]; // [0.23, 0.06, 0.93, 0.09, 0.14, 0.11]
  // Temperature-scaled softmax for crisp visual probability contrast (sums to 1.00)
  const tau = 3.6;
  const exps = rawLogits.map(v => Math.exp(tau * v));
  const sumExp = exps.reduce((acc, v) => acc + v, 0);
  const probs = exps.map(v => v / sumExp);

  const softT = onAt(b, 1010, 120); // settles at f=1130, well before stableFrame 1180!
  const baseLineY = 672;
  const chartTopY = 268;
  const chartH = baseLineY - chartTopY;
  const chartX0 = 810;
  const chartW = 975;
  const slotW = chartW / 6;
  const barW = 92;

  // Baseline & y=1.0 dashed reference
  g.line([chartX0 - 15, baseLineY, chartX0 + chartW + 10, baseLineY], P.axis, 2.2, intro, false, true);
  g.line([chartX0 - 15, chartTopY, chartX0 + chartW + 10, chartTopY], P.axis, 1.2, intro * 0.45, false, false, true);
  g.text('1.0', chartX0 - 26, chartTopY, 20, 'number', {color: P.gloss, a: intro * 0.8, align: 'right'});
  g.text('0.0', chartX0 - 26, baseLineY, 20, 'number', {color: P.gloss, a: intro * 0.8, align: 'right'});

  // Phase-exclusive stage label above bars: Logits -> Softmax Distribution
  const [logitLblA, softLblA] = phaseSwap(softT);
  if (logitLblA > 0.01) {
    sparseTag(g, 'Similarity Logits', chartX0 + chartW * 0.5, 224, P.cyan, intro * logitLblA, 'center', 26);
  }
  if (softLblA > 0.01) {
    sparseTag(g, 'B-Way Softmax', chartX0 + chartW * 0.5, 224, P.gold, intro * softLblA, 'center', 26);
  }

  let truePartnerX = chartX0;
  let truePartnerTopY = baseLineY;

  for (let j = 0; j < 6; j++) {
    const cx = chartX0 + j * slotW + slotW * 0.5;
    const isMatch = j === focusRow;
    const curVal = mix(rawLogits[j], probs[j], softT);
    const barH = Math.max(12, curVal * chartH);
    const by = baseLineY - barH;

    if (isMatch) {
      truePartnerX = cx;
      truePartnerTopY = by;
    }

    // Smooth dual-layer color crossfade (cyan logits -> golden peak for j=i, dim blue for j!=i)
    const c1 = isMatch ? P.cyan : P.blue;
    const c2 = isMatch ? P.gold : P.axis;
    g.gradRect([cx - barW * 0.5, by, barW, barH], c1, P.lightCyan, {
      dir: 'y',
      line: c1,
      st: 1.6,
      a: intro * (1 - softT * (isMatch ? 1 : 0.6)),
      glow: isMatch ? 6 : 0,
      main: true,
    });
    if (softT > 0.01) {
      g.gradRect([cx - barW * 0.5, by, barW, barH], c2, isMatch ? P.orange : P.blue, {
        dir: 'y',
        line: isMatch ? P.gold : P.axis,
        st: isMatch ? 2.4 : 1.4,
        a: intro * softT * (isMatch ? 1 : 0.72),
        glow: isMatch ? 14 : 0,
        main: true,
      });
    }

    // Value readout above bar
    g.text(curVal.toFixed(2), cx, by - 22, 22, 'number', {
      color: isMatch ? P.gold : P.gloss,
      a: intro,
      weight: isMatch ? 700 : 400,
    });

    // Candidate tile label below baseline
    g.tex(`\\tilde{x}^{(${j + 1})}`, cx, baseLineY + 34, 24, 'formula', {
      color: isMatch ? P.gold : P.lightCyan,
      a: intro,
    });
    if (isMatch && softT > 0.3) {
      sparseTag(g, 'Class i', cx, baseLineY + 72, P.gold, intro * ease((softT - 0.3) / 0.7), 'center', 22);
    }
  }

  // Anchor -> True Augmented Partner Matching Beam (f=1560..2480)
  // Ring cleanly centered around hat-x^(3); beam launches from top-right of Row i=3 box so it NEVER crosses matrix headers!
  const matchT = onAt(b, 1560, 75);
  if (matchT > 0.01) {
    const ancX = matX - 42;
    const ancY = r0y + cell * 0.5;
    drawRing(g, ancX, ancY, 29, P.gold, {st: 2.6, a: intro * matchT, glow: 10});
    g.bezier(
      [r0x + mat.w + 8, r0y + 4],
      [740, 220],
      [1040, 175],
      [truePartnerX, truePartnerTopY - 46],
      P.gold,
      {st: 2.8, a: intro * matchT * 0.92, t: matchT, arrow: true, glow: 12},
    );
  }

  // Bottom sparse tags
  sparseTag(g, 'Cross-Entropy', 360, 818, P.cyan, intro * onAt(b, 1380, 48), 'center', 26);
  g.tex('\\sum_{j=1}^{B} p_{ij} = 1', 1640, 818, 28, 'formula', {color: P.gold, a: intro * softT});
}

// ---------------------------------------------------------------------------
// s29 — Summing Over All B Anchors & On-the-Fly Seeds (frames=2287, stable=[1072, 1944])
// ---------------------------------------------------------------------------
export function paintS29(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);

  // Left Half (x=115..900): Full Mini-Batch Row Scanline Accumulator
  const sumW = onAt(b, 30, 65); // completes at f=95, well before 1072
  if (sumW > 0.01) {
    g.tex('L_{\\mathrm{pre}}(\\theta) = \\sum_{i=1}^{B} \\ell_i', 485, 114, 40, 'formula', {
      color: P.white,
      a: intro,
      write: sumW,
    });
  }

  // Continuous floating-point scanline sweeping smoothly across rows 0..5 (f=110..880)
  const scanProg = onAt(b, 110, 770);
  const scanRowF = mix(0, 5, scanProg);
  const matX = 185;
  const matY = 235;
  const cell = 72;
  const gap = 6;
  const step = cell + gap;

  const mat = drawSimMatrix(g, matX, matY, {
    n: 6,
    cell,
    gap,
    a: intro,
    fillProgress: 1,
    diagGlow: 0.85,
    showValues: true,
    showHeaders: true,
    valueScale: 1,
    main: true,
  });

  // Smooth golden scanline band gliding continuously without snapping
  const bandY = matY + scanRowF * step;
  const bandA = intro * (1 - 0.55 * onAt(b, 920, 60));
  g.gradRect([matX - 10, bandY - 4, mat.w + 20, cell + 8], P.gold, P.orange, {
    dir: 'x',
    line: P.gold,
    st: 2.6,
    a: bandA * 0.42,
    glow: 12,
    main: false,
  });

  // Accumulated per-anchor loss blocks ell_1 .. ell_6 on the right of the matrix
  const stackX = matX + mat.w + 48;
  for (let i = 0; i < 6; i++) {
    const cy = matY + i * step;
    const reached = ease((scanRowF - (i - 0.45)) / 0.55);
    if (reached > 0.01) {
      g.gradRect([stackX, cy + 8, 128, cell - 16], P.cyan, P.gold, {
        dir: 'x',
        line: P.gold,
        st: 1.6,
        a: intro * reached * 0.88,
        glow: 6 * reached,
        main: true,
      });
      g.tex(`\\ell_${i + 1}`, stackX + 64, cy + cell * 0.5, 26, 'formula', {
        color: P.white,
        a: intro * reached,
      });
      if (i > 0) {
        g.tex('+', stackX + 148, cy + 2, 22, 'formula', {color: P.gold, a: intro * reached * 0.85});
      }
    }
  }

  texWithGloss(g, 'Sum Over', 'i = 1, \\dots, B', 485, 782, 26, {
    glossColor: P.gloss,
    texColor: P.gold,
    a: intro,
    weight: 700,
  });

  // Subtle vertical divider between left and right halves
  g.line([965, 130, 965, 795], P.axis, 1.4, intro * 0.45, false, false, true);

  // Right Half (x=1040..1810): Cyclic On-the-Fly Augmentation Epoch Ring
  const ringA = intro * mix(0.45, 1.0, onAt(b, 1280, 60));
  const rCx = 1430;
  const rCy = 460;
  const rRad = 212;

  sparseTag(g, 'Random Seeds', rCx, 114, P.cyan, ringA, 'center', 28);

  // Outer orbit ring + subtle inner dashed guide
  drawRing(g, rCx, rCy, rRad, P.cyan, {st: 2.8, a: ringA * 0.78, glow: 8, segs: 64, main: true});
  drawRing(g, rCx, rCy, rRad - 22, P.blue, {st: 1.2, a: ringA * 0.32, segs: 48});

  // Center raw image tile x
  drawSampleTile(g, rCx - 54, rCy - 54, 108, 108, 'cat', P.white, ringA, {glow: 6, main: true, fillAlpha: 0.14});
  g.tex('x', rCx, rCy + 82, 26, 'formula', {color: P.gloss, a: ringA});

  // 4 Orbital Augmentation Stations (Crop, Flip, Blur, Color) at cardinal angles
  const augNodes: readonly {
    angle: number;
    label: string;
    col: string;
    opts: {crop?: boolean; flipX?: boolean; blur?: boolean; shift?: boolean};
    cue: number;
  }[] = [
    {angle: -Math.PI * 0.5, label: 'Crop', col: P.gold, opts: {crop: true}, cue: 1790},
    {angle: 0, label: 'Flip', col: P.cyan, opts: {flipX: true}, cue: 1835},
    {angle: Math.PI * 0.5, label: 'Blur', col: P.purple, opts: {blur: true}, cue: 1875},
    {angle: Math.PI, label: 'Color', col: P.magenta, opts: {shift: true}, cue: 1915},
  ];

  // Continuous orbiting seed particle sweeping around the epoch ring (f=1310..2220)
  const orbitT = onAt(b, 1310, 910);
  const orbAngle = -Math.PI * 0.5 + orbitT * Math.PI * 4.0;
  const orbX = rCx + Math.cos(orbAngle) * rRad;
  const orbY = rCy + Math.sin(orbAngle) * rRad;

  for (const nd of augNodes) {
    const nx = rCx + Math.cos(nd.angle) * rRad;
    const ny = rCy + Math.sin(nd.angle) * rRad;
    const active = onAt(b, nd.cue, 42);

    // Tile + glyph at orbital node
    drawSampleTile(g, nx - 40, ny - 40, 80, 80, 'cat', nd.col, ringA * mix(0.65, 1, active), {
      ...nd.opts,
      glow: 10 * active,
      main: true,
      fillAlpha: 0.22,
    });
    // Outward clean 1-word English label
    const lx = rCx + Math.cos(nd.angle) * (rRad + 76);
    const ly = rCy + Math.sin(nd.angle) * (rRad + 68);
    sparseTag(g, nd.label, lx, ly, nd.col, ringA * mix(0.6, 1, active), 'center', 22);
  }

  // Orbiting glowing seed indicator
  if (orbitT > 0.01) {
    drawGlowDot(g, orbX, orbY, 10, P.gold, {a: ringA, glow: 16});
    g.line([rCx, rCy, orbX, orbY], P.gold, 1.6, ringA * 0.45, false, false, true);
  }

  // Epoch pass counter along bottom right
  const passNum = orbitT < 0.34 ? 1 : orbitT < 0.68 ? 2 : 3;
  g.text(`Pass ${passNum} · Fresh Views`, rCx, 804, 24, 'anchor', {
    color: P.lightCyan,
    a: ringA * onAt(b, 1460, 48),
    weight: 700,
  });
}

// ---------------------------------------------------------------------------
// s30 — Compute Cost: 2B Billion-Param Passes vs O(B^2) Matrix (frames=2515, stable=[1162, 2138])
// ---------------------------------------------------------------------------
export function paintS30(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);

  const baseY = 732;
  // Shared baseline across left + center compute bars
  g.line([145, baseY, 1345, baseY], P.axis, 2.4, intro, false, true);

  // Left Towering Column: 2B Billion-Parameter Encoder Forward & Backward Passes
  const encGrow = onAt(b, 850, 90);
  const colW = 360;
  const colX = 235;
  const fullH = 572;
  const curH = mix(340, fullH, encGrow);
  const topY = baseY - curH;

  g.gradRect([colX, topY, colW, curH], P.cyan, P.blue, {
    dir: 'y',
    line: P.lightCyan,
    st: 2.4,
    a: intro * 0.88,
    glow: 12 * encGrow,
    main: true,
  });

  // 12 internal transformer/network layer strata lines conveying billion-parameter depth
  const layers = 12;
  const pulseProg = onAt(b, 1010, 480);
  for (let l = 1; l < layers; l++) {
    const ly = mix(topY, baseY, l / layers);
    const waveDist = Math.abs(l / layers - pulseProg);
    const pulse = Math.max(0, 1 - waveDist * 5) * encGrow;
    g.line([colX + 14, ly, colX + colW - 14, ly], P.white, 1.2 + pulse * 2.0, intro * (0.24 + pulse * 0.65));
  }

  // Forward / Backward directional arrows alongside encoder monolith
  const fbA = onAt(b, 1040, 48) * intro;
  if (fbA > 0.01) {
    g.line([colX - 28, baseY - 40, colX - 28, topY + 40], P.cyan, 2.8, fbA, true, false, false, 8);
    g.line([colX + colW + 28, topY + 40, colX + colW + 28, baseY - 40], P.gold, 2.8, fbA, true, false, false, 8);
  }

  // Equation & labels on encoder column
  texRow(
    g,
    [
      {kind: 'tex', latex: '2B', color: P.cyan, size: 34},
      {kind: 'text', value: 'Encoder Passes', color: P.white, size: 26, weight: 700},
    ],
    colX + colW * 0.5,
    102,
    26,
    {a: intro},
  );
  g.tex('2B \\times \\phi_\\theta(\\cdot)', colX + colW * 0.5, topY + curH * 0.44, 34, 'formula', {
    color: P.white,
    a: intro,
  });
  sparseTag(g, 'Billions of Params', colX + colW * 0.5, topY + curH * 0.55, P.white, intro * 0.92 * onAt(b, 1220, 48), 'center', 24);
  sparseTag(g, 'Dominant Cost', colX + colW * 0.5, 792, P.cyan, intro * onAt(b, 1450, 48), 'center', 26);

  // Center-Right: Compact Golden O(B^2 m) Dot-Product Slab + Matrix Multiply Diagram
  const dotA = intro;
  const bar2X = 925;
  const bar2W = 340;
  const bar2H = 36;
  const bar2Y = baseY - bar2H;

  g.gradRect([bar2X, bar2Y, bar2W, bar2H], P.gold, P.orange, {
    dir: 'x',
    line: P.gold,
    st: 2.2,
    a: dotA,
    glow: 12,
    main: true,
  });

  // Compact O(B^2 m) formula (writes 1920..1975, strictly between 1162 and 2138)
  const ob2W = onAt(b, 1920, 55);
  if (ob2W > 0.01) {
    g.tex('O(B^2 m)', bar2X + bar2W * 0.5, bar2Y - 42, 36, 'formula', {
      color: P.gold,
      a: dotA,
      write: ob2W,
    });
  }

  // Matrix multiply geometry above the tiny bar: (B x m) * (m x B) = (B x B)
  const mmA = onAt(b, 1740, 60) * intro;
  if (mmA > 0.01) {
    const mmY = 415;
    // Left tall matrix B x m
    g.gradRect([865, mmY, 72, 130], P.cyan, P.blue, {dir: 'y', line: P.cyan, st: 1.8, a: mmA * 0.85, main: true});
    g.tex('B \\times m', 901, mmY + 158, 22, 'formula', {color: P.cyan, a: mmA});
    g.tex('\\times', 964, mmY + 65, 28, 'formula', {color: P.gloss, a: mmA});

    // Middle wide matrix m x B
    g.gradRect([992, mmY + 29, 130, 72], P.lightCyan, P.blue, {dir: 'x', line: P.lightCyan, st: 1.8, a: mmA * 0.85, main: true});
    g.tex('m \\times B', 1057, mmY + 132, 22, 'formula', {color: P.lightCyan, a: mmA});
    g.tex('=', 1148, mmY + 65, 28, 'formula', {color: P.gloss, a: mmA});

    // Right square matrix B x B
    g.gradRect([1174, mmY + 12, 108, 108], P.gold, P.orange, {dir: 'x', line: P.gold, st: 2.0, a: mmA * 0.88, glow: 8, main: true});
    g.tex('B \\times B', 1228, mmY + 148, 22, 'formula', {color: P.gold, a: mmA});
  }

  texRow(
    g,
    [
      {kind: 'tex', latex: 'O(B^2)', color: P.gold, size: 30},
      {kind: 'text', value: 'Dot Products', color: P.gloss, size: 24, weight: 700},
    ],
    bar2X + bar2W * 0.5,
    792,
    24,
    {a: dotA},
  );

  // Far-Right Reward Panel (f=2110..2515): Sweeping Ribbon -> B(B - 1) Free Negatives!
  const negA = onAt(b, 2110, 65) * intro;
  if (negA > 0.01) {
    // Arcing golden highlight ribbon from compact dot-product slab to off-diagonal matrix grid
    g.bezier([bar2X + bar2W + 10, bar2Y + 16], [1395, 705], [1400, 560], [1465, 515], P.gold, {
      st: 3.0,
      a: negA * 0.92,
      t: negA,
      arrow: true,
      glow: 12,
    });

    // Mini 5x5 grid showing all B(B - 1) off-diagonal negatives lit in gold/coral
    const gx = 1485;
    const gy = 395;
    const gCell = 52;
    const gGap = 6;
    const gStep = gCell + gGap;
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        const isDiag = r === c;
        const cx = gx + c * gStep;
        const cy = gy + r * gStep;
        g.poly(
          [
            [cx, cy],
            [cx + gCell, cy],
            [cx + gCell, cy + gCell],
            [cx, cy + gCell],
          ],
          {
            fill: isDiag ? P.cyan : P.gold,
            line: isDiag ? P.cyan : P.gold,
            st: isDiag ? 1.4 : 2.0,
            a: negA * (isDiag ? 0.45 : 0.95),
            fillAlpha: isDiag ? 0.14 : 0.34,
            glow: isDiag ? 0 : 8,
            main: true,
          },
        );
      }
    }

    const rewardCx = gx + (5 * gStep - gGap) * 0.5;
    g.tex('B(B - 1)', rewardCx, 275, 44, 'formula', {color: P.gold, a: negA, glow: 10});
    sparseTag(g, 'Free Negatives', rewardCx, 336, P.gold, negA, 'center', 26);
  }
}

void drawMiniGlyph;
void BATCH_GLYPHS;
void drawSampleTile;
void drawGlowDot;
void drawRing;
