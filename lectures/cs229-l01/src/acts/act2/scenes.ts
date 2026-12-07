// Stanford CS229 L01 · Act 2 (Supervised Learning) — Refined 3B1B Cinema v3 Benchmark Act.
// 8 scenes: Portland Housing, Regression Morph, Breast Cancer Classification, 2D->1D Symbol Collapse,
// Multi-Feature Boundary & 6D Vector, Q#1 Infinite SVM Paradox, 3D SVM Kernel Lifting, CMU ALVINN.
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurfaces3D,
  makeCam3D,
  type Surface3DSpec,
  type Vec3,
} from '../../cinema3d';
import {
  bilingualAnchor,
  breatheCam,
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawBracket,
  drawCross,
  drawCurve2D,
  drawGlowDot,
  drawProbe2D,
  drawRing,
  on,
  onAt,
  phaseSwap,
  safeText,
  windowAt,
} from '../../kit';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {
  CANCER_FEATURES_6,
  CANCER_POINTS,
  HYPERPLANE_Z,
  KERNEL_POINTS,
  PARABOLOID_K,
  PORTLAND_47,
  alvinnRoadSteer,
  cancerBoundaryAge,
  cancerSigmoid,
  housingLinear,
  housingQuadraticClear,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// Shared Portland 47-house coordinate system for seamless s01 -> s02 continuity
const HOUSING_AX = createAxes2D({
  x0: 145,
  y0: 765,
  x1: 1065,
  y1: 165,
  xRange: [500, 3500],
  yRange: [100, 620],
});

// ===========================================================================
// s01 · housing_price_mapping (2141f)
// ===========================================================================
function housingPriceMapping(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 2.0});
  const intro = b.intro(0.6);
  const tPort = on(b, 'portland', 54);
  const t2104 = on(b, 'p2104', 36);
  const t1600 = on(b, 'p1600', 36);
  const t3000 = on(b, 'p3000', 36);
  const tX = on(b, 'xAxis', 38);
  const tY = on(b, 'yAxis', 38);
  const tSet = on(b, 'trainSet', 36);
  const wNot = on(b, 'notation', 48);
  const wHyp = on(b, 'hyp', 48);
  const tHyp = on(b, 'hyp', 34);
  const tQ = on(b, 'query', 48);

  // Axis highlight pulses when x and y are spoken
  const xPulse = tX * (1 - 0.55 * on(b, 'trainSet', 45));
  const yPulse = tY * (1 - 0.55 * on(b, 'trainSet', 45));

  drawAxes2D(g, HOUSING_AX, {
    a: intro,
    xTicks: [1000, 1500, 2000, 2500, 3000, 3500],
    yTicks: [200, 300, 400, 500, 600],
    xFmt: v => String(v),
    yFmt: v => `$${v}k`,
    gridAlpha: 0.13,
    xGlowColor: P.cyan,
    xGlow: xPulse * 0.9,
    yGlowColor: P.green,
    yGlow: yPulse * 0.9,
    main: true,
  });

  // Clean axis labels (no PPT banner, crisp vector math symbols)
  g.tex(`\\textcolor{${P.cyan}}{x}`, HOUSING_AX.x1 + 42, HOUSING_AX.y0, 32, 'formula', {
    a: intro * mix(0.65, 1, tX),
    align: 'left',
  });
  safeText(g, '房屋面积 · ft²', (HOUSING_AX.x0 + HOUSING_AX.x1) * 0.5, HOUSING_AX.y0 + 62, 22, 'gloss', {
    color: P.gloss,
    a: intro * mix(0.6, 1, tX),
  });
  g.tex(`\\textcolor{${P.green}}{y}`, HOUSING_AX.x0, HOUSING_AX.y1 - 44, 32, 'formula', {
    a: intro * mix(0.65, 1, tY),
  });
  safeText(g, '房价 ($k)', HOUSING_AX.x0 + 92, HOUSING_AX.y1 - 42, 21, 'gloss', {
    color: P.gloss,
    a: intro * mix(0.6, 1, tY),
    align: 'left',
  });

  // 47 authentic Portland houses blossoming smoothly in a cyan-blue wave
  PORTLAND_47.forEach(([area, price, landmark], idx) => {
    const delay = (idx / PORTLAND_47.length) * 0.55;
    const appear = ease((tPort - delay) / 0.45);
    if (appear <= 0.005) return;
    const sx = HOUSING_AX.px(area);
    const sy = HOUSING_AX.py(price);
    const r = mix(2.0, landmark ? 6.6 : 5.2, appear);
    drawGlowDot(g, sx, sy, r, landmark ? P.lightCyan : P.cyan, {
      a: appear * (landmark ? 0.95 : 0.78),
      glow: landmark ? 10 : 6,
      coreRatio: landmark ? 0.4 : 0.28,
    });
    // Subtle gold halo on the 2 secondary main_notes p.7 points (2400, 369) and (1416, 232)
    if (landmark && area !== 2104 && area !== 1600 && area !== 3000) {
      drawRing(g, sx, sy, 10.5, P.gold, {st: 1.8, a: appear * 0.45, glow: 4});
    }
  });

  // Three spoken landmark houses from CS229 main_notes.pdf p.7 with smooth drop lines & crisp callouts
  const landmarks: readonly [number, number, number, string, number, number][] = [
    [2104, 400, t2104, '(2104, $400k)', 18, -32],
    [1600, 330, t1600, '(1600, $330k)', -128, -34],
    [3000, 540, t3000, '(3000, $540k)', -134, -34],
  ];
  for (const [area, price, ta, lbl, ox, oy] of landmarks) {
    if (ta <= 0.005) continue;
    const sx = HOUSING_AX.px(area);
    const sy = HOUSING_AX.py(price);
    const settle = 1 - 0.55 * on(b, 'trainSet', 48);
    g.line([sx, HOUSING_AX.y0, sx, sy], P.gold, 1.5, ta * 0.45 * settle, false, false, true);
    g.line([HOUSING_AX.x0, sy, sx, sy], P.gold, 1.5, ta * 0.45 * settle, false, false, true);
    drawRing(g, sx, sy, mix(18, 12, ta), P.gold, {st: 2.6, a: ta * mix(0.65, 1, settle), glow: 12});
    g.dot(sx, sy, 5.8, P.gold, ta, false, 8);
    safeText(g, lbl, sx + ox, sy + oy, 20, 'number', {
      color: P.gold,
      a: ta * mix(0.55, 0.96, settle),
      align: 'left',
      minX: HOUSING_AX.x0 + 12,
      maxX: HOUSING_AX.x1 + 24,
    });
  }

  // Query house probe at x = 1250 ft² rising smoothly at `query@1956`
  if (tQ > 0.005) {
    const qArea = 1250;
    const qPrice = housingLinear(qArea);
    const vProg = ease(tQ / 0.62);
    const hProg = ease((tQ - 0.52) / 0.48);
    drawProbe2D(g, HOUSING_AX, qArea, qPrice, {
      a: clamp(tQ * 1.4),
      vProgress: vProg,
      hProgress: hProg,
      color: P.gold,
      glow: 12,
    });
    safeText(g, '1250', HOUSING_AX.px(qArea), HOUSING_AX.y0 - 24, 21, 'number', {
      color: P.gold,
      a: ease(tQ / 0.4),
    });
    if (hProg > 0.2) {
      g.tex(`\\textcolor{${P.gold}}{\\hat{y}}`, HOUSING_AX.x0 + 28, HOUSING_AX.py(qPrice) - 22, 28, 'formula', {
        a: ease((hProg - 0.2) / 0.6),
        align: 'left',
        glow: 8,
      });
    }
  }

  // Right Floating Mathematical Stage (pure black velvet, ZERO cards, unified color-coded g.tex)
  const rx = 1515;
  if (tSet > 0.005) {
    bilingualAnchor(g, 'Training Set', '训练集 · n = 47', rx, 205, tSet * 0.92, {
      size: 24,
      enColor: P.lightCyan,
      zhColor: P.gloss,
    });
  }
  if (wNot > 0.005) {
    g.tex(
      `\\left\\{\\, (\\textcolor{${P.cyan}}{x^{(i)}},\\, \\textcolor{${P.green}}{y^{(i)}}) \\,\\right\\}_{i=1}^{n}`,
      rx,
      292,
      44,
      'formula',
      {a: clamp(wNot * 1.6), write: wNot, glow: 8},
    );
  }
  if (wHyp > 0.005) {
    g.tex(
      `\\textcolor{${P.gold}}{h} : \\textcolor{${P.cyan}}{\\mathcal{X}} \\;\\mapsto\\; \\textcolor{${P.green}}{\\mathcal{Y}}`,
      rx,
      426,
      46,
      'formula',
      {a: clamp(wHyp * 1.6), write: wHyp, glow: 10},
    );
    bilingualAnchor(g, 'Hypothesis', '假设函数', rx, 488, tHyp * 0.9, {
      size: 23,
      enColor: P.gold,
      zhColor: P.gloss,
    });
  }

  // Minimalist glowing dataflow: x  --->  h  --->  y_hat (zero glass cards!)
  if (tHyp > 0.01) {
    const fy = 626;
    const xNode = 1265;
    const hBoxX = 1445;
    const hBoxW = 140;
    const hBoxH = 78;
    const yNode = 1765;

    // Input node x
    drawRing(g, xNode, fy, 36, P.cyan, {st: 2.8, a: tHyp, glow: mix(6, 14, tQ), main: true});
    g.tex(`\\textcolor{${P.cyan}}{x}`, xNode, fy, 34, 'formula', {a: tHyp});
    if (tQ > 0.05) {
      safeText(g, '1250 ft²', xNode, fy + 62, 20, 'number', {color: P.cyan, a: ease(tQ / 0.5)});
    }

    // Arrow x -> h
    g.bezier([xNode + 44, fy], [xNode + 88, fy], [hBoxX - 46, fy], [hBoxX - 10, fy], P.cyan, {
      st: 2.8,
      a: tHyp * 0.92,
      t: ease(tHyp / 0.8),
      arrow: true,
      glow: mix(4, 12, tQ),
    });

    // Hypothesis operator h (clean geometric gradRect, NO glass, sharp 0px corners)
    g.gradRect([hBoxX, fy - hBoxH * 0.5, hBoxW, hBoxH], P.gold, P.orange, {
      dir: 'x',
      line: P.gold,
      st: 2.2,
      a: tHyp * 0.22,
      glow: mix(4, 12, tQ),
      main: true,
    });
    g.rect([hBoxX, fy - hBoxH * 0.5, hBoxW, hBoxH], P.gold, 2.4, tHyp * 0.95, true, false, mix(6, 14, tQ));
    g.tex(`\\textcolor{${P.gold}}{h}`, hBoxX + hBoxW * 0.5, fy, 40, 'formula', {a: tHyp, glow: 6});

    // Arrow h -> y_hat
    const outFlow = ease((tHyp - 0.15) / 0.85);
    g.bezier(
      [hBoxX + hBoxW + 10, fy],
      [hBoxX + hBoxW + 52, fy],
      [yNode - 84, fy],
      [yNode - 44, fy],
      P.green,
      {
        st: 2.8,
        a: outFlow * 0.92,
        t: outFlow,
        arrow: true,
        glow: mix(4, 14, tQ),
      },
    );

    // Output node y_hat
    drawRing(g, yNode, fy, 36, P.green, {st: 2.8, a: outFlow, glow: mix(6, 16, tQ), main: true});
    g.tex(`\\textcolor{${P.green}}{\\hat{y}}`, yNode, fy, 34, 'formula', {a: outFlow});
    if (tQ > 0.35) {
      safeText(g, '$240k', yNode, fy + 62, 21, 'number', {
        color: P.gold,
        a: ease((tQ - 0.35) / 0.5),
      });
    }
  }
}

// ===========================================================================
// s02 · line_curve_and_regression (1891f)
// ===========================================================================
function lineCurveAndRegression(g: Stage, b: Clock) {
  const tLin = on(b, 'linear', 54);
  const tRead = on(b, 'readout', 42);
  const tQuad = on(b, 'quad', 66);
  const tCmp = on(b, 'compare', 40);
  const wReg = on(b, 'reg', 48);
  const tRegTerm = on(b, 'regTerm', 36);
  const tPi = windowAt(b, 1632, 1850, 26, 28);

  // Smooth gentle push-in toward the scatter plot, preserving full y<=885 margin
  const push = ease(b.frame / 180) * 0.014;
  breatheCam(g, b, {scale: 1 + push, ampScale: 0.004, ampY: 1.8, pivot: [680, 460]});

  drawAxes2D(g, HOUSING_AX, {
    a: 1,
    xTicks: [1000, 1500, 2000, 2500, 3000, 3500],
    yTicks: [200, 300, 400, 500, 600],
    xFmt: v => String(v),
    yFmt: v => `$${v}k`,
    gridAlpha: 0.12,
    main: true,
  });
  g.tex(`\\textcolor{${P.cyan}}{x}`, HOUSING_AX.x1 + 42, HOUSING_AX.y0, 32, 'formula', {align: 'left'});
  safeText(g, '房屋面积 · ft²', (HOUSING_AX.x0 + HOUSING_AX.x1) * 0.5, HOUSING_AX.y0 + 60, 22, 'gloss', {
    color: P.gloss,
    a: 0.85,
  });
  g.tex(`\\textcolor{${P.green}}{y}`, HOUSING_AX.x0, HOUSING_AX.y1 - 42, 32, 'formula');

  // Same 47 Portland houses (seamless continuity from s01!)
  for (const [area, price, landmark] of PORTLAND_47) {
    drawGlowDot(g, HOUSING_AX.px(area), HOUSING_AX.py(price), landmark ? 6.0 : 4.8, landmark ? P.lightCyan : P.cyan, {
      a: landmark ? 0.92 : 0.72,
      glow: landmark ? 8 : 5,
      coreRatio: 0.3,
    });
  }

  // Subtle oscillation spotlight between linear and quadratic during model comparison
  const cmpOsc = tCmp * (0.5 + 0.5 * Math.sin((b.frame - 756) * 0.045));
  const linAlpha = mix(1, mix(0.32, 0.72, cmpOsc), tQuad);
  const quadAlpha = tQuad * mix(1, mix(1, 0.58, cmpOsc), tCmp * 0.6);

  // Linear fit h_1(x) sweeping smoothly from left to right
  drawCurve2D(g, HOUSING_AX, housingLinear, {
    color: P.cyan,
    st: 3.8,
    a: linAlpha,
    t: tLin,
    glow: 12 * linAlpha,
    xMin: 620,
    xMax: 3420,
    main: true,
  });

  // Quadratic curve h_2(x) continuously morphing out of h_1(x)!
  if (tQuad > 0.005) {
    const morphedFn = (x: number) => mix(housingLinear(x), housingQuadraticClear(x), tQuad);
    drawCurve2D(g, HOUSING_AX, morphedFn, {
      color: P.gold,
      st: 4.0,
      a: clamp(tQuad * 1.5) * mix(1, 0.88, tCmp * 0.4) * Math.max(0.5, quadAlpha),
      t: 1,
      glow: 14 * tQuad,
      xMin: 620,
      xMax: 3420,
      main: true,
    });
  }

  // Live 1250 ft² readout probe gliding smoothly from linear ($240k) up to quadratic ($262k)
  if (tRead > 0.005) {
    const qArea = 1250;
    const yCur = mix(housingLinear(qArea), housingQuadraticClear(qArea), tQuad);
    const vProg = ease(tRead / 0.55);
    const hProg = ease((tRead - 0.4) / 0.6);
    drawProbe2D(g, HOUSING_AX, qArea, yCur, {
      a: clamp(tRead * 1.4),
      vProgress: vProg,
      hProgress: hProg,
      color: P.gold,
      glow: 12,
    });
    const [aCyan, aGold] = crossfade(tQuad);
    const pyCur = HOUSING_AX.py(yCur);
    if (hProg > 0.3) {
      const ha = ease((hProg - 0.3) / 0.5);
      safeText(g, '$240k', HOUSING_AX.x0 + 22, pyCur - 24, 21, 'number', {
        color: P.cyan,
        a: ha * aCyan,
        align: 'left',
      });
      safeText(g, `$${Math.round(yCur)}k`, HOUSING_AX.x0 + 22, pyCur - 24, 21, 'number', {
        color: P.gold,
        a: ha * aGold,
        align: 'left',
      });
    }
    safeText(g, '1250', HOUSING_AX.px(qArea), HOUSING_AX.y0 - 24, 20, 'number', {
      color: P.gold,
      a: ease(tRead / 0.45),
    });
  }

  // Right Floating Mathematical Stage (borderless black velvet)
  const rx = 1510;
  // Candidate models cleanly stacked with generous vertical breathing room
  if (tLin > 0.15) {
    const la = ease((tLin - 0.15) / 0.6);
    g.tex(`\\textcolor{${P.cyan}}{h_1(x)} = \\theta_0 + \\theta_1 x`, rx, 215, 36, 'formula', {
      a: la * mix(1, 0.55, tQuad * (1 - cmpOsc * 0.6)),
      glow: 6,
    });
  }
  if (tQuad > 0.12) {
    const qa = ease((tQuad - 0.12) / 0.6);
    g.tex(`\\textcolor{${P.gold}}{h_2(x)} = \\theta_0 + \\theta_1 x + \\theta_2 x^2`, rx, 305, 36, 'formula', {
      a: qa,
      glow: 8,
    });
  }

  // Continuous target space y \in R + Regression anchor + Real-number continuum band
  if (wReg > 0.005) {
    g.tex(`\\textcolor{${P.green}}{y} \\in \\mathbb{R}`, rx, 468, 52, 'formula', {
      a: clamp(wReg * 1.6),
      write: wReg,
      glow: 12,
    });
  }
  if (tRegTerm > 0.005) {
    bilingualAnchor(g, 'Regression', '回归问题 · 连续输出', rx, 542, tRegTerm, {
      size: 24,
      enColor: P.green,
      zhColor: P.gloss,
    });

    // Sleek continuous real-number gradient spectrum bar (jewel gradRect, main:true)
    const bx = 1215;
    const bw = 590;
    const by = 626;
    const bh = 16;
    g.gradRect([bx, by, bw * tRegTerm, bh], P.blue, P.green, {
      dir: 'x',
      line: P.lightCyan,
      st: 1.2,
      a: tRegTerm * 0.9,
      glow: 10,
      main: true,
    });
    // Left & right continuum arrows
    g.line([bx - 22, by + bh * 0.5, bx, by + bh * 0.5], P.blue, 2, tRegTerm * 0.75);
    g.line([bx + bw, by + bh * 0.5, bx + bw + 24, by + bh * 0.5], P.green, 2, tRegTerm * 0.75, true);
    g.tex('-\\infty', bx - 30, by + bh * 0.5, 22, 'formula', {color: P.gloss, a: tRegTerm * 0.75, align: 'right'});
    g.tex('+\\infty', bx + bw + 34, by + bh * 0.5, 22, 'formula', {color: P.gloss, a: tRegTerm * 0.75, align: 'left'});

    // Continuously gliding cursor dot along the real continuum
    const glide = 0.5 + 0.34 * Math.sin((b.frame - 1428) * 0.032);
    const gx = bx + bw * glide;
    drawGlowDot(g, gx, by + bh * 0.5, 7, P.white, {a: tRegTerm * (1 - tPi * 0.65), glow: 10});

    // Humorous subtle pi * 10^6 tick floating cleanly above the continuum band
    if (tPi > 0.005) {
      const pxPi = bx + bw * 0.64;
      g.line([pxPi, by - 26, pxPi, by - 4], P.gold, 2.2, tPi, false, false, false, 8);
      drawGlowDot(g, pxPi, by + bh * 0.5, 7.5, P.gold, {a: tPi, glow: 12});
      g.tex(`\\textcolor{${P.gold}}{\\pi \\times 10^6}`, pxPi, by - 52, 30, 'formula', {
        a: tPi,
        glow: 8,
      });
    }
  }
}

// ===========================================================================
// s03 · breast_cancer_classification (1854f)
// ===========================================================================
const CANCER_AX = createAxes2D({
  x0: 150,
  y0: 710,
  x1: 1065,
  y1: 215,
  xRange: [0, 1],
  yRange: [-0.15, 1.15],
});

function breastCancerClassification(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.8});
  const intro = b.intro(0.5);
  const tMed = on(b, 'medical', 36);
  const tX = on(b, 'xTumor', 36);
  const tDisc = on(b, 'discreteY', 40);
  const tY0 = on(b, 'y0', 42);
  const tY1 = on(b, 'y1', 42);
  const tPat = on(b, 'newPat', 42);
  const tProb = on(b, 'prob', 54);
  const tMulti = on(b, 'multiK', 60);
  const tCls = on(b, 'clsTerm', 36);

  const y0Px = CANCER_AX.py(0); // ~645
  const y1Px = CANCER_AX.py(1); // ~280

  drawAxes2D(g, CANCER_AX, {
    a: intro,
    xTicks: [],
    yTicks: [],
    gridAlpha: 0,
    xGlowColor: P.lightCyan,
    xGlow: tX * (1 - 0.6 * tY0),
    yGlowColor: P.gold,
    yGlow: tDisc * (1 - 0.6 * tPat),
    main: true,
  });

  // Axis labels
  g.tex(`\\textcolor{${P.cyan}}{x}`, CANCER_AX.x1 + 38, CANCER_AX.y0, 32, 'formula', {
    a: intro,
    align: 'left',
  });
  safeText(g, 'Tumor Size · 肿瘤尺寸', (CANCER_AX.x0 + CANCER_AX.x1) * 0.5, CANCER_AX.y0 + 52, 23, 'gloss', {
    color: P.gloss,
    a: intro * mix(0.65, 1, tX),
  });
  g.tex(`\\textcolor{${P.gold}}{y}`, CANCER_AX.x0, CANCER_AX.y1 - 42, 32, 'formula', {a: intro});

  // Two luminous discrete horizontal rails at y = 0 (cyan) and y = 1 (coral)
  const rail0A = intro * mix(0.25, 0.85, tDisc);
  const rail1A = intro * mix(0.25, 0.85, tDisc);
  g.line([CANCER_AX.x0 - 8, y0Px, CANCER_AX.x1, y0Px], P.cyan, 1.8, rail0A * 0.55, false, true, true);
  g.line([CANCER_AX.x0 - 8, y1Px, CANCER_AX.x1, y1Px], P.coral, 1.8, rail1A * 0.55, false, true, true);

  // Explicit crisp 0 and 1 tick labels
  g.text('0', CANCER_AX.x0 - 24, y0Px, 28, 'number', {
    color: P.cyan,
    a: intro * mix(0.45, 1, tY0),
    align: 'right',
    weight: 700,
  });
  g.text('1', CANCER_AX.x0 - 24, y1Px, 28, 'number', {
    color: P.coral,
    a: intro * mix(0.45, 1, tY1),
    align: 'right',
    weight: 700,
  });
  if (tY0 > 0.05) {
    safeText(g, '良性 · Benign', CANCER_AX.x1, y0Px - 26, 20, 'gloss', {
      color: P.cyan,
      a: tY0 * 0.9,
      align: 'right',
    });
  }
  if (tY1 > 0.05) {
    safeText(g, '恶性 · Malignant', CANCER_AX.x1, y1Px - 32, 20, 'gloss', {
      color: P.coral,
      a: tY1 * 0.9,
      align: 'right',
    });
  }

  // 14 shared breast cancer points (7 benign on y=0, 7 malignant on y=1)
  CANCER_POINTS.forEach(([size, label], idx) => {
    const baseT = label === 0 ? tY0 : tY1;
    const localIdx = label === 0 ? idx : idx - 7;
    const appear = ease((baseT - localIdx * 0.08) / 0.42);
    if (appear <= 0.005) return;
    const sx = CANCER_AX.px(size);
    const sy = label === 0 ? y0Px : y1Px;
    drawGlowDot(g, sx, sy, mix(2, 8.5, appear), label === 0 ? P.cyan : P.coral, {
      a: appear,
      glow: 10,
      coreRatio: 0.35,
      main: true,
    });
  });

  // Smooth S-shaped sigmoid probability curve & new patient diagnostic probe at x = 0.56
  if (tProb > 0.005) {
    drawCurve2D(g, CANCER_AX, cancerSigmoid, {
      color: P.gold,
      st: 3.4,
      a: tProb * 0.92,
      t: tProb,
      glow: 12,
      xMin: 0.04,
      xMax: 0.96,
      main: true,
    });
  }
  if (tPat > 0.005) {
    const xPat = 0.56;
    const pPat = cancerSigmoid(xPat);
    const probeTopY = mix(0.5, pPat, tProb);
    drawProbe2D(g, CANCER_AX, xPat, probeTopY, {
      a: clamp(tPat * 1.4),
      vProgress: ease(tPat / 0.65),
      hProgress: ease((tProb - 0.35) / 0.55),
      color: P.gold,
      glow: 12,
    });
    safeText(g, '新患者样本', CANCER_AX.px(xPat), CANCER_AX.y0 - 24, 20, 'gloss', {
      color: P.gold,
      a: ease(tPat / 0.5),
    });
    if (tProb > 0.55) {
      const pa = ease((tProb - 0.55) / 0.45);
      g.tex(
        `P(\\textcolor{${P.coral}}{y=1}\\mid x) \\approx 0.73`,
        CANCER_AX.px(xPat) + 34,
        CANCER_AX.py(pPat) + 42,
        27,
        'formula',
        {a: pa, align: 'left', color: P.gold, glow: 8},
      );
    }
  }

  // Right Floating Mathematical Stage (strict mutually exclusive phaseSwap: {0,1} -> {1,...,K})
  const rx = 1525;
  const [binOut, multiIn] = phaseSwap(tMulti);
  const binA = tY0 * binOut;
  if (binA > 0.005) {
    g.tex(
      `\\textcolor{${P.white}}{y} \\in \\{\\, \\textcolor{${P.cyan}}{0},\\; \\textcolor{${P.coral}}{1} \\,\\}`,
      rx,
      268,
      46,
      'formula',
      {a: binA, glow: 8},
    );
  }
  if (multiIn > 0.005) {
    g.tex(
      `\\textcolor{${P.white}}{y} \\in \\{\\, 1, 2, \\dots, \\textcolor{${P.gold}}{K} \\,\\}`,
      rx,
      268,
      44,
      'formula',
      {a: multiIn, glow: 10},
    );
  }

  // Discrete class columns: smoothly expand from 2 binary classes to 5 discrete cancer types
  const barBaseY = 670;
  const cols: readonly [string, number, string, string][] = [
    ['0', 110, P.cyan, P.blue],
    ['1', 165, P.coral, P.orange],
    ['2', 130, P.gold, P.orange],
    ['3', 92, P.green, P.cyan],
    ['4', 148, P.purple, P.magenta],
  ];
  const barW = 78;
  const gap = 36;
  const startX = rx - (5 * barW + 4 * gap) * 0.5;
  if (tMed > 0.05) {
    cols.forEach(([kLbl, hMax, c1, c2], i) => {
      const colAppear = i < 2 ? (i === 0 ? tY0 : tY1) : ease((tMulti - (i - 2) * 0.14) / 0.5);
      if (colAppear <= 0.005) return;
      const bx = startX + i * (barW + gap);
      const bh = hMax * colAppear;
      g.gradRect([bx, barBaseY - bh, barW, bh], c1, c2, {
        dir: 'y',
        line: c1,
        st: 1.8,
        a: colAppear * 0.88,
        glow: 8,
        main: true,
      });
      g.text(kLbl, bx + barW * 0.5, barBaseY + 28, 22, 'number', {
        color: c1,
        a: colAppear * 0.95,
        weight: 700,
      });
    });
    // Baseline under discrete bars
    const lineEnd = mix(startX + 2 * barW + gap + 12, startX + 5 * barW + 4 * gap + 12, tMulti);
    g.line([startX - 12, barBaseY, lineEnd, barBaseY], P.axis, 2, Math.max(tY0, tMulti) * 0.85, false, true);
    if (tMulti > 0.35) {
      safeText(g, '5 类癌症分型 · K Classes', rx, 456, 22, 'gloss', {
        color: P.gold,
        a: ease((tMulti - 0.35) / 0.5),
      });
    }
  }

  // Understated bilingual anchor
  const clsA = Math.max(tDisc * 0.75, tCls);
  if (clsA > 0.01) {
    bilingualAnchor(g, 'Classification', '分类问题 · 离散输出', rx, 765, clsA, {
      size: 24,
      enColor: P.gold,
      zhColor: P.gloss,
    });
  }
}

// ===========================================================================
// s04 · collapse_to_1d_symbols (1848f) — Signature 3B1B Geometric Metamorphosis!
// ===========================================================================
function collapseTo1DSymbols(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.8});
  const tTwo = on(b, 'twoLevels', 38);
  const tProj = on(b, 'project', 96);
  const tSym = on(b, 'symbols', 64);
  const tO = on(b, 'circleO', 42);
  const tX = on(b, 'crossX', 42);
  const tComp = on(b, 'compress', 44);
  const tFree = on(b, 'freed', 68);

  // Smoothly recenter from s03 left plot into grand full-canvas theater
  const recenter = ease(b.frame / 90);
  const x0 = mix(150, 260, recenter);
  const x1 = mix(1065, 1660, recenter);
  const y0Base = 680;
  const y1Top = 210;
  const yLine = 585; // 1D projection baseline -> leaves spacious upper half-plane [155..545]!
  const y0Rail = 650;
  const y1Rail = 270;

  // Old Y-axis smoothly dissolves as points project down to 1D
  const oldYAlpha = 1 - ease((tProj - 0.35) / 0.55);

  const ax = createAxes2D({
    x0,
    y0: mix(y0Base, yLine, tProj),
    x1,
    y1: y1Top,
    xRange: [0, 1],
    yRange: [0, 1],
  });

  // Horizontal axis stays rock-solid while vertical Y-axis fades out
  drawAxes2D(g, ax, {
    a: 1,
    xAxisAlpha: 1,
    yAxisAlpha: oldYAlpha,
    gridAlpha: 0,
    xGlowColor: P.cyan,
    xGlow: tComp * 0.75,
    main: true,
  });

  // Old y=0 and y=1 horizontal rails fading smoothly away
  if (oldYAlpha > 0.01) {
    const railGlow = 0.55 + 0.35 * tTwo * oldYAlpha;
    g.line([x0, y0Rail, x1, y0Rail], P.cyan, 1.8, oldYAlpha * railGlow, false, true, true);
    g.line([x0, y1Rail, x1, y1Rail], P.coral, 1.8, oldYAlpha * railGlow, false, true, true);
    g.text('0', x0 - 26, y0Rail, 28, 'number', {color: P.cyan, a: oldYAlpha, align: 'right', weight: 700});
    g.text('1', x0 - 26, y1Rail, 28, 'number', {color: P.coral, a: oldYAlpha, align: 'right', weight: 700});
    g.tex(`\\textcolor{${P.gloss}}{y}`, x0, y1Top - 40, 30, 'formula', {a: oldYAlpha});
  }

  // Horizontal axis label
  const curAxisY = mix(y0Base, yLine, tProj);
  g.tex(`\\textcolor{${P.cyan}}{x}`, x1 + 42, curAxisY, 34, 'formula', {align: 'left'});
  safeText(g, 'Tumor Size · 肿瘤尺寸', (x0 + x1) * 0.5, curAxisY + 54, 24, 'gloss', {
    color: P.gloss,
    a: 0.9,
  });

  // 14 shared breast cancer points morphing from filled dots -> luminous O / × & collapsing vertically!
  CANCER_POINTS.forEach(([size, label], idx) => {
    const sx = mix(x0, x1, size);
    const startY = label === 0 ? y0Rail : y1Rail;
    // Slight graceful stagger across points during vertical drop
    const pStagger = ease((tProj - (idx % 7) * 0.035) / 0.75);
    const sy = mix(startY, yLine, pStagger);

    // Subtle vertical projection trail during descent
    const trailA = pStagger * (1 - pStagger) * 2.2;
    if (trailA > 0.01) {
      g.line([sx, startY, sx, sy], label === 0 ? P.cyan : P.coral, 1.6, trailA * 0.55, false, false, true);
    }

    // Smooth filled-dot -> hollow O / cross × metamorphosis (dual-layer fade, zero hard cut)
    const dotA = 1 - tSym;
    const symA = tSym;
    const isO = label === 0;
    const col = isO ? P.cyan : P.coral;

    // Spotlight pulse when speaker explains O and ×
    const oBoost = isO ? tO * (1 - 0.6 * tX) : 0;
    const xBoost = !isO ? tX * (1 - 0.55 * tComp) : 0;
    const boost = oBoost + xBoost;

    if (dotA > 0.01) {
      drawGlowDot(g, sx, sy, mix(9.5, 4.0, tSym), col, {a: dotA, glow: 10, main: true});
    }
    if (symA > 0.01) {
      const rSym = mix(9, 15.5, symA) + boost * 3.5;
      if (isO) {
        drawRing(g, sx, sy, rSym, P.cyan, {st: 3.4 + boost * 1.1, a: symA, glow: 8 + boost * 10, main: true});
      } else {
        drawCross(g, sx, sy, rSym, P.coral, {st: 3.6 + boost * 1.1, a: symA, glow: 8 + boost * 10, main: true});
      }
    }
  });

  // Crisp borderless symbol legend below the 1D number line (y = 740, plenty of clearance above 890)
  if (tO > 0.01) {
    const lx = 560;
    const ly = 742;
    drawRing(g, lx - 118, ly, 13, P.cyan, {st: 3.2, a: tO, glow: 10});
    g.tex(`\\textcolor{${P.cyan}}{y = 0}`, lx - 72, ly, 28, 'formula', {a: tO, align: 'left'});
    safeText(g, '良性负例 · Benign', lx + 28, ly, 22, 'gloss', {color: P.gloss, a: tO * 0.92, align: 'left'});
  }
  if (tX > 0.01) {
    const rx = 1230;
    const ry = 742;
    drawCross(g, rx - 118, ry, 13, P.coral, {st: 3.4, a: tX, glow: 10});
    g.tex(`\\textcolor{${P.coral}}{y = 1}`, rx - 72, ry, 28, 'formula', {a: tX, align: 'left'});
    safeText(g, '恶性正例 · Malignant', rx + 28, ry, 22, 'gloss', {color: P.gloss, a: tX * 0.92, align: 'left'});
  }

  // Freed vertical axis rising majestically into the empty upper half-plane at `freed@1686`!
  if (tFree > 0.005) {
    const topY = mix(yLine, 175, tFree);
    g.line([x0, yLine, x0, topY], P.gold, 3.4, tFree, true, true, false, 14);
    // Subtle luminous upward chevrons cleanly below the anchor in the freed space
    for (let k = 0; k < 3; k++) {
      const cy = mix(yLine - 75, 405, (k + 0.5) / 3) - 10 * Math.sin((b.frame - 1686) * 0.06 + k * 0.9);
      const ca = tFree * (0.48 - k * 0.08);
      g.path(
        [
          [922, cy + 14],
          [960, cy],
          [998, cy + 14],
        ],
        P.gold,
        2.4,
        ca,
        false,
        false,
        8,
      );
    }
    // Delicate golden bounding guide across freed space (main: true keeps stableFrame height ~50%)
    g.line([x0 + 26, 205, x1 - 20, 205], P.gold, 1.2, tFree * 0.24, false, true, true);
    g.tex(`\\textcolor{${P.gold}}{x_2}`, x0 - 44, topY + 12, 34, 'formula', {a: ease((tFree - 0.3) / 0.6), glow: 10});
    bilingualAnchor(g, 'Freed Vertical Axis', '释放纵轴 · 迎接新特征', 960, 315, tFree, {
      size: 28,
      enColor: P.gold,
      zhColor: P.white,
    });
  }
}

// ===========================================================================
// s05 · multi_features_boundary (2017f)
// ===========================================================================
const FEAT_2D_AX = createAxes2D({
  x0: 155,
  y0: 745,
  x1: 985,
  y1: 165,
  xRange: [0, 1],
  yRange: [15, 85],
});

function multiFeaturesBoundary(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.8});
  const intro = b.intro(0.45);
  const tVec = on(b, 'vecIntro', 38);
  const tAge = on(b, 'ageAxis', 48);
  const tScat = on(b, 'scatter2d', 64);
  const tBnd = on(b, 'boundary', 56);
  const tClump = on(b, 'fClump', 34);
  const tSize = on(b, 'fSize', 34);
  const tShape = on(b, 'fShape', 34);
  const tAdh = on(b, 'fAdh', 34);
  const t3D = on(b, 'dim3d', 66);

  // Smooth crossfade from 2D plane -> 3D cinema3d cube when dimension exceeds 3D/4D
  const [a2D, a3D] = crossfade(t3D);
  const stage2DA = intro * a2D;

  // --- Left Stage A: 1D -> 2D Scatter & Logistic Regression Linear Boundary ---
  if (stage2DA > 0.005) {
    drawAxes2D(g, FEAT_2D_AX, {
      a: stage2DA,
      xAxisAlpha: 1,
      yAxisAlpha: Math.max(0.01, tAge),
      yGrow: tAge,
      xTicks: [],
      yTicks: [20, 40, 60, 80],
      gridAlpha: 0.12 * tAge,
      yGlowColor: P.gold,
      yGlow: tAge * (1 - 0.65 * tBnd),
      main: true,
    });

    g.tex(`\\textcolor{${P.cyan}}{x_1}`, FEAT_2D_AX.x1 + 36, FEAT_2D_AX.y0, 30, 'formula', {
      a: stage2DA,
      align: 'left',
    });
    safeText(g, 'Tumor Size · 肿瘤尺寸', (FEAT_2D_AX.x0 + FEAT_2D_AX.x1) * 0.5, FEAT_2D_AX.y0 + 50, 22, 'gloss', {
      color: P.gloss,
      a: stage2DA * 0.9,
    });

    if (tAge > 0.05) {
      g.tex(`\\textcolor{${P.gold}}{x_2}`, FEAT_2D_AX.x0, FEAT_2D_AX.y1 - 38, 30, 'formula', {
        a: stage2DA * tAge,
      });
      safeText(g, 'Age · 年龄', FEAT_2D_AX.x0 + 86, FEAT_2D_AX.y1 - 36, 21, 'gloss', {
        color: P.gold,
        a: stage2DA * tAge * 0.92,
        align: 'left',
      });
    }

    // Translucent opposing decision half-spaces flanking the linear boundary
    if (tBnd > 0.1) {
      const ha = stage2DA * ease((tBnd - 0.1) / 0.7);
      const xTop = 0.07; // age = 84.7
      const xBot = 0.97; // age = 16.3
      const pTop: Point = [FEAT_2D_AX.px(xTop), FEAT_2D_AX.py(cancerBoundaryAge(xTop))];
      const pBot: Point = [FEAT_2D_AX.px(xBot), FEAT_2D_AX.py(cancerBoundaryAge(xBot))];
      g.poly(
        [
          [FEAT_2D_AX.x0, FEAT_2D_AX.y0],
          pBot,
          pTop,
          [FEAT_2D_AX.x0, FEAT_2D_AX.y1],
        ],
        {fill: P.cyan, a: ha, fillAlpha: 0.07, main: false},
      );
      g.poly(
        [
          pTop,
          pBot,
          [FEAT_2D_AX.x1, FEAT_2D_AX.y0],
          [FEAT_2D_AX.x1, FEAT_2D_AX.y1],
        ],
        {fill: P.coral, a: ha, fillAlpha: 0.07, main: false},
      );
    }

    // 14 shared breast cancer symbols soaring smoothly from y=baseline up to their 2D (Size, Age) coordinates!
    CANCER_POINTS.forEach(([size, label, age], idx) => {
      const sx = FEAT_2D_AX.px(size);
      const riseT = ease((tScat - (idx % 7) * 0.04) / 0.72);
      const sy = mix(FEAT_2D_AX.y0, FEAT_2D_AX.py(age), riseT);
      if (label === 0) {
        drawRing(g, sx, sy, 13.5, P.cyan, {st: 3.2, a: stage2DA, glow: 8, main: true});
      } else {
        drawCross(g, sx, sy, 13.5, P.coral, {st: 3.4, a: stage2DA, glow: 8, main: true});
      }
    });

    // Luminous golden linear decision boundary sweeping across 2D plane
    if (tBnd > 0.005) {
      drawCurve2D(g, FEAT_2D_AX, cancerBoundaryAge, {
        color: P.gold,
        st: 4.0,
        a: stage2DA * tBnd,
        t: tBnd,
        glow: 14,
        xMin: 0.07,
        xMax: 0.97,
        main: true,
      });
      if (tBnd > 0.45) {
        const ba = stage2DA * ease((tBnd - 0.45) / 0.5);
        bilingualAnchor(g, 'Logistic Regression', '线性决策边界', 640, 210, ba, {
          size: 22,
          enColor: P.gold,
          zhColor: P.gloss,
        });
      }
    }
  }

  // --- Left Stage B: cinema3d.ts 3D Scatter -> Dissolving High-Dim Constellation ---
  if (a3D > 0.005) {
    const yaw = -0.58 + (b.frame - 1788) * 0.0065;
    const cam = makeCam3D({
      yaw,
      pitch: 0.40,
      dist: 4.8,
      cx: 565,
      cy: 430,
      scale: 820,
      target: [0, 0, 0.35],
    });
    // Axes subtly fade once we pass 4D to visualize human visualization limit
    const beyond = ease((b.frame - 1895) / 85);
    const axes3DA = a3D * mix(0.9, 0.35, beyond);

    drawGrid3D(g, cam, {
      xRange: [-1.1, 1.1],
      yRange: [-1.1, 1.1],
      z: -0.6,
      stepX: 0.55,
      stepY: 0.55,
      color: P.blue,
      borderColor: P.cyan,
      a: axes3DA * 0.28,
      borderAlpha: axes3DA * 0.72,
      main: true,
    });
    drawAxes3D(g, cam, {
      xRange: [-1.1, 1.1],
      yRange: [-1.1, 1.1],
      zRange: [-0.6, 1.35],
      origin: [-1.1, -1.1, -0.6],
      ticks: 4,
      color: P.white,
      a: axes3DA,
      main: true,
    });

    // Translucent golden separating plane inside the 3D feature cube
    drawSurfaces3D(g, cam, [
      {
        fn: (u, v) => [u, v, 0.36 + 0.32 * u - 0.18 * v],
        uRange: [-0.95, 0.95],
        vRange: [-0.95, 0.95],
        opts: {
          nu: 10,
          nv: 10,
          color: P.gold,
          color2: P.orange,
          wireColor: P.gold,
          wireSt: 0.6,
          a: a3D * 0.24 * (1 - 0.4 * beyond),
          yMaxScreen: 840,
          main: true,
        },
      },
    ]);

    // 14 points in 3D space (Size, Age, Clump Thickness)
    for (const [size, label, age, clump] of CANCER_POINTS) {
      const p3: Vec3 = [(size - 0.5) * 1.9, ((age - 50) / 30) * 1.0, -0.5 + clump * 1.7];
      const pr = cam.project(p3);
      if (!pr.visible || pr.y > 840) continue;
      if (label === 0) {
        drawRing(g, pr.x, pr.y, 10.5, P.cyan, {st: 2.8, a: a3D, glow: 8, main: true});
      } else {
        drawCross(g, pr.x, pr.y, 10.5, P.coral, {st: 3.0, a: a3D, glow: 8, main: true});
      }
    }

    safeText(g, '3D → 4D → 6D+', 565, 148, 28, 'number', {
      color: P.gold,
      a: a3D * 0.95,
      weight: 700,
    });
    safeText(g, '超越三维直观 · Beyond 3D Geometry', 565, 822, 22, 'gloss', {
      color: P.gloss,
      a: a3D * 0.9,
    });
  }

  // --- Right Stage: Clean Mathematical 6D Feature Column Vector x = [x1 ... x6]^T ---
  const vx0 = 1220;
  const vx1 = 1825;
  const vyTop = 175;
  const rowH = 88;
  const vyBot = vyTop + 6 * rowH - 12; // 691

  if (tVec > 0.005) {
    // Prefix x =
    g.tex(`\\textcolor{${P.cyan}}{x} =`, vx0 - 26, (vyTop + vyBot) * 0.5, 40, 'formula', {
      a: tVec,
      align: 'right',
      glow: 8,
    });

    // Crisp vector square brackets `[ ... ]` (NO glass card!)
    drawBracket(g, vx0, vyTop, vyBot, 'left', {color: P.white, st: 2.8, a: tVec * 0.9, hook: 16, main: true});
    drawBracket(g, vx1, vyTop, vyBot, 'right', {color: P.white, st: 2.8, a: tVec * 0.9, hook: 16, main: true});

    const rowActivations = [
      tVec,
      tAge,
      tClump,
      tSize,
      tShape,
      tAdh,
    ];
    const rowColors: readonly [string, string][] = [
      [P.cyan, P.blue],
      [P.gold, P.orange],
      [P.lightCyan, P.blue],
      [P.green, P.cyan],
      [P.purple, P.blue],
      [P.magenta, P.purple],
    ];

    CANCER_FEATURES_6.forEach((feat, idx) => {
      const ra = rowActivations[idx];
      if (ra <= 0.005) return;
      const ry = vyTop + 14 + idx * rowH;
      const [c1, c2] = rowColors[idx];
      const barX = vx0 + 26;
      const barMaxW = 148;
      const barW = barMaxW * feat.norm * ra;

      // Subscript index x_k via g.tex (zero raw ASCII math!)
      g.tex(`\\textcolor{${c1}}{x_${idx + 1}}`, barX + 18, ry + 30, 26, 'formula', {a: ra});

      // Sleek jewel magnitude bar
      g.gradRect([barX + 52, ry + 18, barW, 24], c1, c2, {
        dir: 'x',
        line: c1,
        st: 1.2,
        a: ra * 0.85,
        glow: 6,
        main: true,
      });

      // Clean two-line bilingual feature name with generous clearance inside vx1 (<= 1810)
      const txtX = barX + 52 + barMaxW + 22;
      safeText(g, feat.en, txtX, ry + 17, 21, 'anchor', {
        color: P.white,
        a: ra * 0.96,
        align: 'left',
        maxX: vx1 - 16,
      });
      safeText(g, `${feat.zh} (${feat.val})`, txtX, ry + 45, 20, 'gloss', {
        color: P.gloss,
        a: ra * 0.86,
        align: 'left',
        maxX: vx1 - 16,
      });
    });

    // Dimensionality readout below bracket (`x \in R^2` -> phaseSwap -> `x \in R^6`)
    const [r2Out, r6In] = phaseSwap(tClump);
    const dimX = (vx0 + vx1) * 0.5;
    if (tAge * r2Out > 0.005) {
      g.tex(`\\textcolor{${P.cyan}}{x} \\in \\mathbb{R}^{\\textcolor{${P.gold}}{2}}`, dimX, 756, 36, 'formula', {
        a: tAge * r2Out,
        glow: 8,
      });
    }
    if (r6In > 0.005) {
      g.tex(`\\textcolor{${P.cyan}}{x} \\in \\mathbb{R}^{\\textcolor{${P.gold}}{6}}`, dimX, 756, 36, 'formula', {
        a: r6In,
        glow: 10,
      });
    }
  }
}

// ===========================================================================
// s06 · infinite_features_question (1894f + 180f Q#1 hold)
// CRITICAL: Keep (960, 831) completely empty for 180f #FFD43B countdown ring!
// ===========================================================================
function infiniteFeaturesQuestion(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.5});
  const intro = b.intro(0.5);
  const tSvm = on(b, 'svm', 40);
  const tScale = on(b, 'scaleNums', 44);
  const wInf = on(b, 'infVec', 48);
  const tInf = on(b, 'infVec', 56);
  const tRam = on(b, 'ramWall', 46);
  const tOver = on(b, 'overflow', 54);
  const tQ = on(b, 'question', 42);

  // Top center floating master formula (pure velvet black, ZERO card)
  if (wInf > 0.005) {
    g.tex(
      `\\textcolor{${P.cyan}}{x} \\;\\mapsto\\; \\textcolor{${P.gold}}{\\phi(x)} \\in \\mathbb{R}^{\\textcolor{${P.gold}}{\\infty}}`,
      960,
      138,
      50,
      'formula',
      {a: clamp(wInf * 1.6), write: wInf, glow: 12},
    );
  }
  if (tSvm > 0.005) {
    bilingualAnchor(g, 'Support Vector Machine (SVM)', '支持向量机 · 无限维特征空间', 960, 214, tSvm, {
      size: 25,
      enColor: P.lightCyan,
      zhColor: P.gloss,
    });
  }

  // --- Left: Strictly Finite RAM & CPU Silicon Die (x: 135..575, y: 275..630) ---
  const dieX = 140;
  const dieY = 275;
  const dieW = 425;
  const dieH = 355;
  const dieA = intro * mix(0.65, 1, tRam);

  // Outer silicon frame & pins
  g.rect([dieX, dieY, dieW, dieH], P.lightCyan, 2.6, dieA * 0.92, true, false, mix(4, 12, tRam));
  for (let p = 0; p < 7; p++) {
    const py = mix(dieY + 34, dieY + dieH - 34, p / 6);
    g.line([dieX - 24, py, dieX, py], P.axis, 2.2, dieA * 0.7);
  }

  // Strictly finite 8 x 5 memory register grid inside the silicon die
  const cols = 8;
  const rows = 5;
  const padX = 24;
  const padY = 26;
  const cellW = (dieW - padX * 2) / cols;
  const cellH = (dieH - padY * 2) / rows;
  const fillCount = Math.min(cols * rows, (cols * rows) * (0.25 + 0.75 * tRam));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const cellFill = clamp(fillCount - idx);
      const cx = dieX + padX + c * cellW + 3;
      const cy = dieY + padY + r * cellH + 3;
      const cw = cellW - 6;
      const ch = cellH - 6;
      // Smoothly crossfade memory cells from calm cyan -> coral saturation under overflow
      const [cCalm, cFull] = crossfade(tOver);
      if (cCalm > 0.01) {
        g.gradRect([cx, cy, cw, ch], P.blue, P.cyan, {
          dir: 'y',
          line: P.lightCyan,
          st: 1,
          a: dieA * mix(0.22, 0.78, cellFill) * cCalm,
          main: false,
        });
      }
      if (cFull > 0.01) {
        g.gradRect([cx, cy, cw, ch], P.coral, P.orange, {
          dir: 'y',
          line: P.coral,
          st: 1,
          a: dieA * mix(0.28, 0.86, cellFill) * cFull,
          glow: 4 * cFull,
          main: false,
        });
      }
    }
  }

  // Finite hardware barrier wall on the right edge of RAM (x = 595)
  const wallX = 595;
  g.line([wallX, dieY - 18, wallX, dieY + dieH + 18], P.coral, 4.5, Math.max(dieA * 0.45, tRam), false, true, false, 14 * tRam);
  // Smooth dual-layer crossfade for finite RAM caption (ZERO hard cut!)
  const [ramCalm, ramAlert] = crossfade(tOver);
  safeText(g, 'Finite RAM & CPU · 有限内存与算力', dieX + dieW * 0.5, dieY + dieH + 38, 22, 'anchor', {
    color: P.lightCyan,
    a: dieA * ramCalm,
  });
  safeText(g, 'Finite RAM & CPU · 有限内存与算力', dieX + dieW * 0.5, dieY + dieH + 38, 22, 'anchor', {
    color: P.coral,
    a: dieA * ramAlert,
  });

  // --- Right: Infinite-Dimensional Feature Vector Streaming to Horizon (x: 690..1855) ---
  const vecY = 452;
  const vecH = 190;
  const vecX0 = 695;

  // Escalating dimension scale markers along the top of the vector (1 -> 2 -> 100 -> 10^6 -> inf)
  const milestones: readonly {latex: string; mx: number; ma: number; isInf?: boolean}[] = [
    {latex: '1', mx: 735, ma: onAt(b, 774, 24)},
    {latex: '2', mx: 820, ma: onAt(b, 792, 24)},
    {latex: '100', mx: 960, ma: onAt(b, 822, 26)},
    {latex: '10^6', mx: 1170, ma: onAt(b, 882, 28)},
    {latex: '\\infty', mx: 1710, ma: tInf, isInf: true},
  ];
  for (const {latex, mx, ma, isInf} of milestones) {
    if (ma <= 0.005) continue;
    g.tex(`\\textcolor{${isInf ? P.gold : P.lightCyan}}{${latex}}`, mx, isInf ? vecY : 316, isInf ? 48 : 28, 'formula', {
      a: ma * 0.95,
      glow: isInf ? 14 : 4,
    });
  }

  // Perspective-diminishing glowing vector slots stretching out to infinity
  const maxSlots = 22;
  const visibleSpan = mix(3, maxSlots, clamp(tScale * 0.35 + tInf * 0.65));
  let curX = vecX0;
  for (let i = 0; i < maxSlots; i++) {
    const slotA = clamp(visibleSpan - i);
    if (slotA <= 0.005) continue;
    const shrink = Math.pow(0.915, i);
    const sw = Math.max(12, 62 * shrink);
    const sh = vecH * mix(1, 0.42, i / maxSlots);
    const sy = vecY - sh * 0.5;
    const distFade = Math.pow(0.935, i);
    const wave = 0.72 + 0.28 * Math.sin(b.frame * 0.055 - i * 0.48);

    g.gradRect([curX, sy, sw - 5, sh], P.cyan, P.gold, {
      dir: 'y',
      line: P.gold,
      st: 1.3,
      a: slotA * distFade * wave * 0.85,
      glow: i < 8 ? 8 * wave : 4,
      main: i < 16,
    });
    if (i < 4) {
      g.tex(`\\phi_${i + 1}`, curX + (sw - 5) * 0.5, vecY, 21, 'formula', {
        color: P.white,
        a: slotA * 0.92,
      });
    }
    curX += sw;
    if (curX > 1835) break;
  }

  // Starfield infinity dots trailing past the right vector edge
  if (tInf > 0.1) {
    const sa = ease((tInf - 0.1) / 0.6);
    for (let k = 0; k < 18; k++) {
      const u = ((b.frame * 0.006 + k / 18) % 1);
      const sx = mix(1420, 1855, u);
      const sy = vecY + Math.sin(k * 2.7) * 58 * (1 - 0.4 * u);
      g.dot(sx, sy, mix(3.2, 1.4, u), k % 2 === 0 ? P.gold : P.cyan, sa * (1 - u) * 0.8, false, 6);
    }
    safeText(g, 'Infinite-Dim Feature Vector · 无限维特征向量', 1275, dieY + dieH + 38, 22, 'gloss', {
      color: P.gold,
      a: sa * 0.92,
    });
  }

  // Collision energy streams & golden-coral shockwave ripples hitting the finite RAM wall!
  if (tOver > 0.01) {
    const streams = [-64, 0, 64];
    for (const dy of streams) {
      g.bezier(
        [vecX0 - 8, vecY + dy],
        [vecX0 - 44, vecY + dy],
        [wallX + 42, vecY + dy * 0.55],
        [wallX + 8, vecY + dy * 0.55],
        P.gold,
        {st: 2.8, a: tOver * 0.85, t: tOver, arrow: true, glow: 10},
      );
    }
    // Concentric shockwave ripples radiating from the finite wall
    for (let k = 0; k < 3; k++) {
      const rp = ((b.frame - 1464) / 75 + k / 3) % 1;
      const rr = 14 + rp * 74;
      const ra = tOver * (1 - rp) * 0.78;
      if (ra > 0.01) {
        drawRing(g, wallX + 4, vecY, rr, k % 2 === 0 ? P.coral : P.gold, {st: 2.2, a: ra, glow: 8});
      }
    }
  }

  // Concise question anchor at y = 742 (gives >= 40px clearance above the (960, 831) r=34 countdown ring!)
  if (tQ > 0.005) {
    safeText(g, '有限算力，如何驾驭无限维特征？', 960, 744, 30, 'question', {
      color: P.gold,
      a: tQ,
      weight: 700,
    });
  }
}

// ===========================================================================
// s07 · kernel_trick_reveal (1688f) — Act 2 Cinema v3 3D Showpiece!
// ===========================================================================
function kernelTrickReveal(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tTitle = on(b, 'kernelTitle', 36);
  const tLift = on(b, 'noExpand', 96);
  const wKern = on(b, 'innerProd', 48);
  const tKern = on(b, 'innerProd', 36);
  const tShort = on(b, 'shortcut', 54);
  const tPlane = on(b, 'hyperplane', 66);

  // Smooth orbital camera: glides from near top-down 2D view -> dramatic 3D perspective as paraboloid lifts!
  const pitch = mix(0.76, 0.36, tLift);
  const yaw = -0.68 + (b.frame / 1688) * 0.56;
  const cam = makeCam3D({
    yaw,
    pitch,
    dist: 5.3,
    cx: 600,
    cy: 455,
    scale: 820,
    target: [0, 0, mix(0.05, 0.72, tLift)],
    lightDir: [0.45, -0.52, 0.72],
  });

  // Base z=0 2D input plane grid & 3D axes
  drawGrid3D(g, cam, {
    xRange: [-1.55, 1.55],
    yRange: [-1.55, 1.55],
    z: 0,
    stepX: 0.62,
    stepY: 0.62,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.30,
    borderAlpha: intro * 0.78,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [-1.55, 1.55],
    yRange: [-1.55, 1.55],
    zRange: [0, 2.05],
    origin: [-1.55, -1.55, 0],
    ticks: 4,
    color: P.gloss,
    a: intro * mix(0.5, 0.88, tLift),
    main: true,
  });

  // Failed 2D linear cut on z=0 plane before lifting (proves non-linear separability in 2D!)
  const failA = windowAt(b, 80, 440, 30, 42);
  if (failA > 0.005) {
    const ang = -0.45 + Math.sin(b.frame * 0.03) * 0.35;
    const dx = Math.cos(ang) * 1.48;
    const dy = Math.sin(ang) * 1.48;
    drawCurve3D(g, cam, [[-dx, -dy, 0.02], [dx, dy, 0.02]], P.coral, {
      st: 3.0,
      a: failA * 0.85,
      dashed: true,
      glow: 8,
    });
  }

  // Painter-sorted 3D surfaces: Glowing Paraboloid Bowl + Translucent Golden Max-Margin Hyperplane!
  const surfaces: Surface3DSpec[] = [];
  if (tLift > 0.02) {
    const bowlFn = (u: number, v: number): Vec3 => {
      const r2 = u * u + v * v;
      return [u, v, tLift * PARABOLOID_K * r2];
    };
    surfaces.push({
      fn: bowlFn,
      uRange: [-1.42, 1.42],
      vRange: [-1.42, 1.42],
      opts: {
        nu: 18,
        nv: 18,
        color: P.cyan,
        color2: P.purple,
        wireColor: P.lightCyan,
        wireSt: 0.65,
        a: tLift * 0.34,
        shadeStrength: 0.52,
        zClip: [0, 2.05],
        yMaxScreen: 855,
        opacityFn: (u, v, _z, shade) => {
          const r = Math.hypot(u, v);
          if (r > 1.48) return 0;
          const rimFade = 1 - ease((r - 1.28) / 0.2);
          return tLift * 0.34 * shade * rimFade;
        },
        main: true,
      },
    });
  }
  const planeA = Math.max(tPlane, ease((b.frame - 980) / 110) * 0.55);
  if (planeA > 0.01) {
    surfaces.push({
      fn: (u, v): Vec3 => [u, v, HYPERPLANE_Z],
      uRange: [-1.48, 1.48],
      vRange: [-1.48, 1.48],
      opts: {
        nu: 12,
        nv: 12,
        color: P.gold,
        color2: P.orange,
        wireColor: P.gold,
        wireSt: 0.7,
        a: planeA * 0.28,
        shadeStrength: 0.3,
        yMaxScreen: 855,
        main: true,
      },
    });
  }
  if (surfaces.length > 0) {
    drawSurfaces3D(g, cam, surfaces);
  }

  // Glowing golden intersection decision ring on the hyperplane + projected circle on z=0 floor!
  if (planeA > 0.05) {
    const rCut = Math.sqrt(HYPERPLANE_Z / PARABOLOID_K);
    const ring3D: Vec3[] = [];
    const shadow3D: Vec3[] = [];
    const segs = 56;
    for (let i = 0; i <= segs; i++) {
      const th = (i / segs) * Math.PI * 2;
      const cu = Math.cos(th) * rCut;
      const cv = Math.sin(th) * rCut;
      ring3D.push([cu, cv, HYPERPLANE_Z]);
      shadow3D.push([cu, cv, 0.01]);
    }
    drawCurve3D(g, cam, shadow3D, P.gold, {st: 2.2, a: planeA * 0.65, dashed: true, glow: 6});
    drawCurve3D(g, cam, ring3D, P.gold, {st: 3.6, a: planeA * 0.96, glow: 14, main: true});
  }

  // 28 concentric points lifting along z = lift * k * (u^2 + v^2), depth-sorted back-to-front
  const projectedPts = KERNEL_POINTS.map(([u, v, label]) => {
    const z = tLift * PARABOLOID_K * (u * u + v * v);
    const pr = cam.project([u, v, z]);
    const prBase = cam.project([u, v, 0]);
    return {u, v, label, z, pr, prBase};
  }).sort((a, c) => c.pr.depth - a.pr.depth);

  for (const pt of projectedPts) {
    if (!pt.pr.visible || pt.pr.y > 855) continue;
    const col = pt.label === 0 ? P.cyan : P.coral;
    // Vertical lift stem from z=0 floor to lifted 3D point
    if (tLift > 0.05 && pt.prBase.visible && pt.prBase.y <= 855) {
      g.line([pt.prBase.x, pt.prBase.y, pt.pr.x, pt.pr.y], col, 1.3, tLift * 0.34, false, false, true);
      g.dot(pt.prBase.x, pt.prBase.y, 2.8, col, tLift * 0.32, false, 0);
    }
    const r = mix(10.5, 8.2, clamp((pt.pr.depth - 3.6) / 2.8));
    if (pt.label === 0) {
      drawRing(g, pt.pr.x, pt.pr.y, r, P.cyan, {st: 3.0, a: intro, glow: 10, main: true});
    } else {
      drawCross(g, pt.pr.x, pt.pr.y, r, P.coral, {st: 3.2, a: intro, glow: 10, main: true});
    }
  }

  // 3D lifted-axis label at top of Z axis
  const zTip = cam.project([-1.55, -1.55, 2.22]);
  if (zTip.visible && tLift > 0.25 && zTip.y >= 65) {
    g.tex(`\\textcolor{${P.purple}}{\\phi(x)}`, zTip.x, zTip.y - 12, 28, 'formula', {
      a: ease((tLift - 0.25) / 0.5),
      glow: 8,
    });
  }

  // --- Right Floating Mathematical Stage (Pure Velvet Black, ZERO Cards!) ---
  const rx = 1525;
  if (tTitle > 0.005) {
    bilingualAnchor(g, 'Kernel Trick', '核技巧 · Kernels', rx, 175, tTitle, {
      size: 28,
      enColor: P.gold,
      zhColor: P.white,
      weight: 700,
    });
  }

  // Master Kernel Equation (unified single-call color-coded g.tex!)
  if (wKern > 0.005) {
    g.tex(
      `\\textcolor{${P.gold}}{K}(\\textcolor{${P.cyan}}{x}, \\textcolor{${P.coral}}{z}) = \\langle \\textcolor{${P.purple}}{\\phi(x)},\\, \\textcolor{${P.purple}}{\\phi(z)} \\rangle`,
      rx,
      292,
      40,
      'formula',
      {a: clamp(wKern * 1.6), write: wKern, glow: 10},
    );
  }

  // Commutative Kernel Shortcut Diagram (y = 435..745, pure vector geometry + bezier arcs)
  const diagA = Math.max(tLift * 0.85, tKern);
  if (diagA > 0.01) {
    const leftX = 1275;
    const rightX = 1775;
    const midX = 1525;
    const botY = 638;
    const topY = 468;

    // Upper detour: Explicit Infinite Expansion (clean >= 28px clearance around \phi(x), \phi(z) \in R^\infty!)
    const detourDim = mix(0.84, 0.42, tShort);
    g.bezier([leftX + 34, botY - 38], [leftX + 52, topY + 6], [midX - 156, topY], [midX - 134, topY], P.purple, {
      st: 2.2,
      a: diagA * detourDim,
      dashed: true,
      arrow: true,
    });
    g.bezier([midX + 134, topY], [midX + 156, topY], [rightX - 52, topY + 6], [rightX - 34, botY - 38], P.purple, {
      st: 2.2,
      a: diagA * detourDim,
      dashed: true,
      arrow: true,
    });
    g.tex(`\\textcolor{${P.purple}}{\\phi(x),\\, \\phi(z) \\in \\mathbb{R}^{\\infty}}`, midX, topY - 2, 26, 'formula', {
      a: diagA * detourDim,
    });
    // Crisp bypass marker above the infinite detour (zero text occlusion!)
    if (tShort > 0.15) {
      const xA = ease((tShort - 0.15) / 0.5);
      drawCross(g, midX - 88, topY - 46, 10, P.coral, {st: 2.8, a: xA * 0.9, glow: 6});
      safeText(g, '绕过显式展开', midX + 14, topY - 46, 20, 'gloss', {color: P.coral, a: xA * 0.92});
    }

    // Bottom-left node: low-dim input (x, z)
    drawRing(g, leftX, botY, 44, P.cyan, {st: 2.6, a: diagA, glow: 8, main: true});
    g.tex(`(\\textcolor{${P.cyan}}{x}, \\textcolor{${P.coral}}{z})`, leftX, botY, 27, 'formula', {a: diagA});
    safeText(g, '低维输入', leftX, botY + 66, 20, 'gloss', {color: P.gloss, a: diagA * 0.85});

    // Bottom-right node: scalar inner product result
    drawRing(g, rightX, botY, 44, P.gold, {st: 2.6, a: diagA, glow: mix(6, 14, tShort), main: true});
    g.tex(`\\in \\mathbb{R}`, rightX, botY, 27, 'formula', {color: P.gold, a: diagA});
    safeText(g, '等价内积', rightX, botY + 66, 20, 'gloss', {color: P.gold, a: diagA * 0.9});

    // Blazing golden direct Kernel Shortcut Arc from (x, z) -> R!
    if (tShort > 0.005) {
      g.bezier(
        [leftX + 52, botY + 4],
        [midX - 95, botY + 46],
        [midX + 95, botY + 46],
        [rightX - 52, botY + 4],
        P.gold,
        {st: 4.2, a: tShort, t: tShort, arrow: true, glow: 14, main: true},
      );
      g.tex(`\\textcolor{${P.gold}}{K(x, z)}`, midX, botY + 66, 30, 'formula', {
        a: ease((tShort - 0.2) / 0.6),
        glow: 10,
      });
    }
  }

  if (tPlane > 0.1) {
    bilingualAnchor(g, 'Implicit Inner Product', '隐式高维内积 · 完美线性可分', rx, 778, ease((tPlane - 0.1) / 0.6), {
      size: 22,
      enColor: P.gold,
      zhColor: P.gloss,
    });
  }
}

// ===========================================================================
// s08 · alvinn_autonomous_driving (2083f)
// ===========================================================================
function alvinnAutonomousDriving(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.6});
  const intro = b.intro(0.5);
  const tAlv = on(b, 'alvinn', 36);
  const tHum = on(b, 'humanDrive', 36);
  const tCam = on(b, 'cam10hz', 40);
  const tSteer = on(b, 'steerY', 40);
  const tFog = on(b, 'grayFog', 40);
  const tBp = on(b, 'backprop', 46);
  const tSharp = on(b, 'sharpen', 120);
  const tHands = on(b, 'handsOff', 44);
  const tArb = on(b, 'arb', 52);

  // Live curving road steering signal in [-0.72, +0.72]
  const steer = alvinnRoadSteer(b.frame);

  // --- Zone 1 (Left): Live Perspective Road + 10 Hz Low-Res Grayscale Matrix ---
  const roadX = 115;
  const roadY = 145;
  const roadW = 420;
  const roadH = 215;
  const horizonY = roadY + 42;
  const vanishX = roadX + roadW * 0.5 + steer * 110;

  // Perspective road horizon & luminous curving lane edges (clean geometry, NO glass card)
  g.rect([roadX, roadY, roadW, roadH], P.axis, 1.8, intro * 0.85, true);
  g.line([roadX, horizonY, roadX + roadW, horizonY], P.axis, 1.2, intro * 0.55);

  const leftPts: Point[] = [];
  const rightPts: Point[] = [];
  const centerPts: Point[] = [];
  const roadSteps = 18;
  for (let i = 0; i <= roadSteps; i++) {
    const u = i / roadSteps; // 0 = horizon, 1 = bottom foreground
    const py = mix(horizonY, roadY + roadH, u * u * 0.35 + u * 0.65);
    const halfW = mix(14, 155, u);
    const curveShift = steer * 110 * (1 - u) * (1 - u);
    const cx = roadX + roadW * 0.5 + curveShift;
    leftPts.push([cx - halfW, py]);
    rightPts.push([cx + halfW, py]);
    centerPts.push([cx, py]);
  }
  const roadPoly: Point[] = [...leftPts, ...[...rightPts].reverse()];
  g.poly(roadPoly, {fill: P.blue, fill2: P.cyan, a: intro, fillAlpha: 0.16, main: false});
  g.path(leftPts, P.lightCyan, 2.8, intro * 0.92, false, false, 8);
  g.path(rightPts, P.lightCyan, 2.8, intro * 0.92, false, false, 8);
  // Scrolling dashed center road line
  const dashPhase = (b.frame * 0.08) % 1;
  for (let d = 0; d < 5; d++) {
    const u0 = clamp((d + dashPhase) / 5);
    const u1 = clamp(u0 + 0.09);
    if (u1 <= u0 + 0.01) continue;
    const pA = centerPts[Math.min(roadSteps, Math.round(u0 * roadSteps))];
    const pB = centerPts[Math.min(roadSteps, Math.round(u1 * roadSteps))];
    g.line([pA[0], pA[1], pB[0], pB[1]], P.gold, mix(1.4, 3.6, u0), intro * mix(0.25, 0.9, u0));
  }
  // Horizon vanishing point glow
  g.dot(vanishX, horizonY, 3.5, P.gold, intro * 0.65, false, 8);
  safeText(g, '前方路面视野 · Forward Camera', roadX + roadW * 0.5, roadY - 22, 21, 'gloss', {
    color: P.gloss,
    a: intro * 0.9,
  });

  // Translucent zoomRibbon funneling road camera down into 10x8 grayscale sensor matrix
  const matX = 165;
  const matY = 415;
  const matW = 320;
  const matH = 192;
  g.zoomRibbon([roadX + 90, roadX + roadW - 90, roadY + roadH], [matX, matX + matW, matY], P.cyan, {
    fill2: P.blue,
    line: P.lightCyan,
    st: 1.5,
    a: intro * mix(0.45, 0.92, tCam),
    fillAlpha: 0.18,
    main: false,
  });

  // Live 10 x 8 low-res grayscale pixel matrix dynamically sampled from roadCurve(t)!
  const gCols = 10;
  const gRows = 8;
  const cw = matW / gCols;
  const ch = matH / gRows;
  // 10 Hz sampling pulse (6 frames = 0.1s @ 60fps -> smooth sine wave at 10Hz-inspired visual cadence)
  const hzPulse = 0.5 + 0.5 * Math.sin((b.frame / 60) * Math.PI * 6);
  for (let r = 0; r < gRows; r++) {
    const v = r / (gRows - 1);
    const roadCenterNorm = 0.5 + steer * 0.28 * (1 - v) * (1 - v);
    const roadHalfNorm = mix(0.08, 0.38, v);
    for (let c = 0; c < gCols; c++) {
      const u = (c + 0.5) / gCols;
      const dist = Math.abs(u - roadCenterNorm);
      const onRoad = 1 - clamp((dist - roadHalfNorm * 0.72) / (roadHalfNorm * 0.45));
      const edge = Math.exp(-Math.pow((dist - roadHalfNorm) / 0.06, 2));
      const bright = clamp(0.14 + 0.48 * onRoad + 0.36 * edge);
      const col = bright > 0.62 ? P.white : bright > 0.34 ? P.lightCyan : P.axis;
      g.data(
        [matX + c * cw + 2, matY + r * ch + 2, cw - 4, ch - 4],
        col,
        intro * mix(0.22, 0.92, bright) * mix(0.85, 1, tCam * hzPulse),
      );
    }
  }
  g.rect([matX, matY, matW, matH], P.cyan, 2.2, intro * mix(0.6, 1, tCam), true, false, 10 * tCam * hzPulse);
  g.tex(`\\textcolor{${P.cyan}}{x}`, matX - 28, matY + matH * 0.5, 32, 'formula', {
    a: intro * mix(0.65, 1, tCam),
    align: 'right',
    glow: 8,
  });
  safeText(g, '10 Hz 灰度像素 · Grayscale Input', matX + matW * 0.5, matY + matH + 30, 20, 'gloss', {
    color: P.lightCyan,
    a: intro * mix(0.55, 0.95, tCam),
  });

  // --- Zone 2 (Center): Feedforward Neural Network + Backprop Coral Gradient Pulses ---
  const layerXs = [665, 865, 1065];
  const layerCounts = [6, 5, 7];
  const netY0 = 185;
  const netY1 = 585;
  const nodePos = (layerIdx: number, nodeIdx: number): Point => {
    const n = layerCounts[layerIdx];
    const y = mix(netY0 + 20, netY1 - 20, nodeIdx / Math.max(1, n - 1));
    return [layerXs[layerIdx], y];
  };

  // Sensor matrix -> Input layer flowing filaments
  for (let i = 0; i < layerCounts[0]; i++) {
    const p1 = nodePos(0, i);
    const sy = mix(matY + 18, matY + matH - 18, i / (layerCounts[0] - 1));
    g.bezier([matX + matW + 6, sy], [matX + matW + 68, sy], [p1[0] - 70, p1[1]], [p1[0] - 14, p1[1]], P.cyan, {
      st: 1.8,
      a: intro * 0.55,
      glow: 4,
    });
  }

  // Active backprop window (coral backward pulses during training, fading once handsOff!)
  const bpWindow = tBp * (1 - tHands);
  const netActive = intro * mix(0.45, 0.95, Math.max(tFog, tBp));

  // Synaptic connections between layers
  for (let l = 0; l < 2; l++) {
    const nA = layerCounts[l];
    const nB = layerCounts[l + 1];
    for (let i = 0; i < nA; i++) {
      const pA = nodePos(l, i);
      for (let j = 0; j < nB; j++) {
        const pB = nodePos(l + 1, j);
        // Stronger learned weights align with active steering band after sharpening
        const targetNode = clamp((steer + 0.85) / 1.7) * (nB - 1);
        const alignBoost = l === 1 ? Math.exp(-Math.pow((j - targetNode) / 1.3, 2)) : 0.6;
        const wAlpha = mix(0.18, 0.22 + 0.55 * alignBoost, tSharp);
        g.line([pA[0], pA[1], pB[0], pB[1]], P.blue, mix(1.0, 2.3, tSharp * alignBoost), netActive * wAlpha);

        // Smooth floating-point forward pulse particle
        if ((i + j) % 2 === 0) {
          const fp = ((b.frame * 0.016 + i * 0.19 + j * 0.27) % 1);
          const fx = mix(pA[0], pB[0], fp);
          const fy = mix(pA[1], pB[1], fp);
          g.dot(fx, fy, 3.0, P.cyan, netActive * 0.65 * Math.sin(fp * Math.PI), false, 6);
        }

        // Coral backpropagation gradient pulses flowing RIGHT-to-LEFT during training!
        if (bpWindow > 0.02 && (i + j) % 2 === 1) {
          const bp = ((b.frame * 0.022 + i * 0.23 + j * 0.17) % 1);
          const bx = mix(pB[0], pA[0], bp);
          const by = mix(pB[1], pA[1], bp);
          g.dot(bx, by, 4.2, P.coral, bpWindow * 0.9 * Math.sin(bp * Math.PI), false, 10);
        }
      }
    }
  }

  // Network layer nodes
  const layerColors = [P.cyan, P.lightCyan, P.green];
  for (let l = 0; l < 3; l++) {
    for (let i = 0; i < layerCounts[l]; i++) {
      const [nx, ny] = nodePos(l, i);
      drawGlowDot(g, nx, ny, 9.5, layerColors[l], {
        a: intro * 0.92,
        glow: 8 + 6 * bpWindow,
        main: true,
      });
    }
  }
  // Smooth mutually-exclusive phase crossfade for neural network status caption
  const [baseOut, bpIn] = phaseSwap(tBp);
  const [bpOut, handsIn] = phaseSwap(tHands);
  const baseCapA = intro * mix(0.6, 0.95, tAlv) * baseOut;
  const bpCapA = bpIn * bpOut;
  if (baseCapA > 0.005) {
    safeText(g, 'ALVINN Neural Network', 865, 148, 21, 'gloss', {color: P.gloss, a: baseCapA});
  }
  if (bpCapA > 0.005) {
    safeText(g, '← 反向传播 · Backprop', 865, 148, 21, 'anchor', {color: P.coral, a: bpCapA * 0.95});
  }
  if (handsIn > 0.005) {
    safeText(g, '自主控制 · Autonomous', 865, 148, 21, 'anchor', {color: P.gold, a: handsIn * 0.95});
  }

  // --- Zone 3 (Right): Dual High-Contrast Steering Distribution Tracks (y vs y_hat) ---
  const trX = 1225;
  const trW = 585;
  const bins = 30;
  const binW = trW / bins;
  const steerNorm = clamp((steer + 0.85) / 1.7); // 0 = hard left, 0.5 = straight, 1 = hard right

  // Output layer -> Steering tracks connectors
  const topBaseY = 342;
  const botBaseY = 568;
  g.bezier([layerXs[2] + 16, 320], [1145, 320], [1165, 290], [trX - 16, 290], P.green, {
    st: 2.0,
    a: intro * mix(0.3, 0.75, tSteer) * (1 - 0.5 * tHands),
    arrow: true,
  });
  g.bezier([layerXs[2] + 16, 455], [1145, 455], [1165, 510], [trX - 16, 510], P.cyan, {
    st: 2.4,
    a: intro * mix(0.35, 0.9, tFog),
    arrow: true,
    glow: 6 * tSharp,
  });

  // Track 1 (Top): Human Steering Label y (sharp white-green Gaussian peak following road!)
  const humTrackA = intro * mix(0.35, 1, Math.max(tHum, tSteer)) * mix(1, 0.34, tHands);
  g.line([trX, topBaseY, trX + trW, topBaseY], P.axis, 2, humTrackA, false, true);
  for (let k = 0; k < bins; k++) {
    const u = (k + 0.5) / bins;
    const peak = Math.exp(-Math.pow((u - steerNorm) / 0.068, 2));
    const h = 12 + peak * 116;
    g.gradRect([trX + k * binW + 2, topBaseY - h, binW - 4, h], P.white, P.green, {
      dir: 'y',
      line: peak > 0.5 ? P.white : P.green,
      st: 1,
      a: humTrackA * mix(0.22, 0.96, peak),
      glow: peak > 0.6 ? 10 : 0,
      main: k === 0 || k === bins - 1,
    });
  }
  g.tex(`\\textcolor{${P.green}}{y}`, trX + trW + 22, topBaseY - 62, 30, 'formula', {a: humTrackA, align: 'left'});
  safeText(g, 'Human Steering · 人类转向标签', trX + trW * 0.5, 185, 22, 'anchor', {
    color: P.green,
    a: humTrackA * 0.95,
  });

  // Track 2 (Bottom): Network Output y_hat (uniform gray fog -> razor-sharp cyan-gold peak!)
  const netTrackA = intro * mix(0.35, 1, tFog);
  g.line([trX, botBaseY, trX + trW, botBaseY], P.axis, 2, netTrackA, false, true);
  // Sigma smoothly decays from 0.58 (flat uniform fog) -> 0.072 (sharp locked peak)
  const sigma = mix(0.58, 0.072, tSharp);
  const netCenter = mix(0.5, steerNorm, tSharp);
  const [fogLayer, sharpLayer] = crossfade(tSharp);

  for (let k = 0; k < bins; k++) {
    const u = (k + 0.5) / bins;
    const gVal = Math.exp(-Math.pow((u - netCenter) / sigma, 2));
    const fogNoise = 0.28 + 0.09 * Math.sin(k * 1.7 + b.frame * 0.04);
    const val = mix(fogNoise, gVal, tSharp);
    const h = 14 + val * 116;
    const bx = trX + k * binW + 2;
    const by = botBaseY - h;
    const bw = binW - 4;

    if (fogLayer > 0.01) {
      g.gradRect([bx, by, bw, h], P.gloss, P.axis, {
        dir: 'y',
        line: P.gloss,
        st: 0.8,
        a: netTrackA * 0.55 * fogLayer,
        main: k === 0 || k === bins - 1,
      });
    }
    if (sharpLayer > 0.01) {
      g.gradRect([bx, by, bw, h], P.gold, P.cyan, {
        dir: 'y',
        line: val > 0.55 ? P.gold : P.cyan,
        st: 1.1,
        a: netTrackA * mix(0.24, 0.96, val) * sharpLayer,
        glow: val > 0.6 ? 12 * sharpLayer : 0,
        main: k === 0 || k === bins - 1,
      });
    }
  }
  g.tex(`\\textcolor{${P.cyan}}{\\hat{y}}`, trX + trW + 22, botBaseY - 62, 30, 'formula', {a: netTrackA, align: 'left'});
  safeText(g, 'Network Output · 神经网络转向输出', trX + trW * 0.5, 412, 22, 'anchor', {
    color: P.cyan,
    a: netTrackA * 0.95,
  });
  safeText(g, '◀ Left', trX + 4, botBaseY + 28, 20, 'gloss', {color: P.gloss, a: netTrackA * 0.78, align: 'left'});
  safeText(g, 'Straight', trX + trW * 0.5, botBaseY + 28, 20, 'gloss', {color: P.gloss, a: netTrackA * 0.78});
  safeText(g, 'Right ▶', trX + trW - 4, botBaseY + 28, 20, 'gloss', {color: P.gloss, a: netTrackA * 0.78, align: 'right'});

  // --- Bottom Strip (y = 668..792): 1-Lane / 2-Lane Dual Model Arbitrator ---
  if (tArb > 0.005) {
    const lane1Y = 702;
    const lane2Y = 768;
    const arbY = 735;
    const mX = 635;
    const mW = 240;
    const arbX = 1165;
    const outX = 1495;

    // Smooth continuous blending weight oscillating between 1-Lane and 2-Lane
    const w2 = 0.5 + 0.5 * Math.sin((b.frame - 1878) * 0.045);
    const w1 = 1 - w2;

    // 1-Lane model node
    g.rect([mX, lane1Y - 22, mW, 44], P.cyan, 2.0, tArb * mix(0.45, 0.95, w1), true, false, 8 * w1);
    safeText(g, '1-Lane · 单车道', mX + mW * 0.5, lane1Y, 20, 'anchor', {color: P.cyan, a: tArb * mix(0.6, 1, w1)});

    // 2-Lane model node
    g.rect([mX, lane2Y - 22, mW, 44], P.purple, 2.0, tArb * mix(0.45, 0.95, w2), true, false, 8 * w2);
    safeText(g, '2-Lane · 双车道', mX + mW * 0.5, lane2Y, 20, 'anchor', {color: P.purple, a: tArb * mix(0.6, 1, w2)});

    // Smooth bezier merge into Golden Arbitrator
    g.bezier([mX + mW + 8, lane1Y], [mX + mW + 90, lane1Y], [arbX - 115, arbY - 8], [arbX - 58, arbY - 8], P.cyan, {
      st: 2.6,
      a: tArb * mix(0.35, 0.95, w1),
      t: tArb,
      arrow: true,
      glow: 8 * w1,
    });
    g.bezier([mX + mW + 8, lane2Y], [mX + mW + 90, lane2Y], [arbX - 115, arbY + 8], [arbX - 58, arbY + 8], P.purple, {
      st: 2.6,
      a: tArb * mix(0.35, 0.95, w2),
      t: tArb,
      arrow: true,
      glow: 8 * w2,
    });

    // Golden Arbitrator node
    g.gradRect([arbX - 52, arbY - 30, 210, 60], P.gold, P.orange, {
      dir: 'x',
      line: P.gold,
      st: 2.4,
      a: tArb * 0.22,
      main: true,
    });
    g.rect([arbX - 52, arbY - 30, 210, 60], P.gold, 2.4, tArb * 0.96, true, false, 12);
    safeText(g, 'Arbitrator · 仲裁器', arbX + 53, arbY, 21, 'anchor', {color: P.gold, a: tArb, weight: 700});

    // Arbitrator output arrow -> Smooth Steering Control
    g.bezier([arbX + 166, arbY], [arbX + 220, arbY], [outX - 40, arbY], [outX - 8, arbY], P.gold, {
      st: 3.0,
      a: tArb * 0.95,
      t: tArb,
      arrow: true,
      glow: 10,
    });
    safeText(g, '平滑控制输出', outX + 10, arbY, 21, 'gloss', {color: P.white, a: tArb * 0.92, align: 'left'});
  }

  // Understated academic credit at bottom-left (strictly y <= 842 << 890)
  if (tAlv > 0.05) {
    safeText(g, 'ALVINN · CMU (Pomerleau, 1989)', 115, 838, 19, 'source', {
      color: P.gloss,
      a: tAlv * 0.72,
      align: 'left',
    });
  }
}

// ===========================================================================
// Exported Act 2 Painter Map
// ===========================================================================
const scenes: Record<string, Draw> = {
  housing_price_mapping: housingPriceMapping,
  line_curve_and_regression: lineCurveAndRegression,
  breast_cancer_classification: breastCancerClassification,
  collapse_to_1d_symbols: collapseTo1DSymbols,
  multi_features_boundary: multiFeaturesBoundary,
  infinite_features_question: infiniteFeaturesQuestion,
  kernel_trick_reveal: kernelTrickReveal,
  alvinn_autonomous_driving: alvinnAutonomousDriving,
};

export const paintAct2 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
