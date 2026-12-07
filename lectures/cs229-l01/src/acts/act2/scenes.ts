// Stanford CS229 L01 · Act 2 (Supervised Learning) — TRUE 3Blue1Brown v4 Pure-English Gold Standard.
// Principles:
//   1) ZERO Chinese characters on canvas (`on_screen_terms: "en"` / `[V4-NO-ON-SCREEN-CJK]`).
//   2) ZERO animation jitter: 0 idle camera breathing, 0 micro-oscillation on text/axes/2D lines.
//   3) TRUE 3B1B ultra-minimal text: ZERO PPT headers, ZERO 3-col footers, ZERO explanatory prose;
//      pure commanding geometry (85-90% of canvas) + big color-linked g.tex + ultra-sparse 1-2 word English labels.
//   4) Museum-grade 300gsm archival cotton-paper + watercolor wash + fountain-pen ink plate on s07!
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
  createAxes2D,
  crossfade,
  cueFrame,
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
import {PAPER_INK} from '../../paper-texture';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {measureTex} from '../../tex';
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

// Shared commanding Portland 47-house coordinate system for seamless s01 -> s02 continuity
const HOUSING_AX = createAxes2D({
  x0: 140,
  y0: 765,
  x1: 1120,
  y1: 145,
  xRange: [500, 3500],
  yRange: [100, 620],
});

// Representative subset of Portland houses for clean living residual segments in s02
const RESIDUAL_INDICES = [0, 1, 2, 3, 4, 5, 7, 13, 18, 22, 26, 29, 34, 41, 45] as const;

// ===========================================================================
// s01 · housing_price_mapping (3259f)
// ===========================================================================
function housingPriceMapping(g: Stage, b: Clock) {
  const intro = b.intro(0.6);
  const tQ = on(b, 'query', 48);
  const tPort = on(b, 'portland', 54);
  const t2104 = on(b, 'p2104', 36);
  const t1600 = on(b, 'p1600', 36);
  const t3000 = on(b, 'p3000', 36);
  const wNot = on(b, 'notation', 48);
  const tX = on(b, 'xAxis', 38);
  const tY = on(b, 'yAxis', 38);
  const tSet = on(b, 'trainSet', 36);
  const wHyp = on(b, 'hyp', 48);
  const tHyp = on(b, 'hyp', 36);

  const xPulse = tX * (1 - 0.55 * on(b, 'trainSet', 45));
  const yPulse = tY * (1 - 0.55 * on(b, 'trainSet', 45));

  drawAxes2D(g, HOUSING_AX, {
    a: intro,
    xTicks: [1000, 1500, 2000, 2500, 3000, 3500],
    yTicks: [200, 300, 400, 500, 600],
    xFmt: v => String(v),
    yFmt: v => `$${v}k`,
    gridAlpha: 0.12,
    xGlowColor: P.cyan,
    xGlow: xPulse * 0.9,
    yGlowColor: P.green,
    yGlow: yPulse * 0.9,
    main: true,
  });

  // Ultra-minimal axis labels: math symbol + 1-word English noun
  g.tex(`\\textcolor{${P.cyan}}{x}`, HOUSING_AX.x1 + 38, HOUSING_AX.y0, 34, 'formula', {
    a: intro * mix(0.7, 1, tX),
    align: 'left',
  });
  safeText(g, 'Area', (HOUSING_AX.x0 + HOUSING_AX.x1) * 0.5, HOUSING_AX.y0 + 62, 24, 'gloss', {
    color: P.gloss,
    a: intro * mix(0.65, 1, tX),
  });
  g.tex(`\\textcolor{${P.green}}{y}`, HOUSING_AX.x0, HOUSING_AX.y1 - 44, 34, 'formula', {
    a: intro * mix(0.7, 1, tY),
  });
  safeText(g, 'Price', HOUSING_AX.x0 + 46, HOUSING_AX.y1 - 42, 23, 'gloss', {
    color: P.gloss,
    a: intro * mix(0.65, 1, tY),
    align: 'left',
  });

  // 47 authentic Portland houses blossoming in a crisp cyan wave
  PORTLAND_47.forEach(([area, price, landmark], idx) => {
    const delay = (idx / PORTLAND_47.length) * 0.55;
    const appear = ease((tPort - delay) / 0.45);
    if (appear <= 0.005) return;
    const sx = HOUSING_AX.px(area);
    const sy = HOUSING_AX.py(price);
    const r = mix(2.0, landmark ? 7.0 : 5.4, appear);
    drawGlowDot(g, sx, sy, r, landmark ? P.lightCyan : P.cyan, {
      a: appear * (landmark ? 0.96 : 0.78),
      glow: landmark ? 10 : 6,
      coreRatio: landmark ? 0.42 : 0.28,
    });
    if (landmark && area !== 2104 && area !== 1600 && area !== 3000) {
      drawRing(g, sx, sy, 11, P.gold, {st: 1.8, a: appear * 0.45, glow: 4});
    }
  });

  // 3 spoken landmark houses from CS229 main_notes.pdf p.7
  const landmarks: readonly [number, number, number, string, number, number][] = [
    [2104, 400, t2104, '(2104, $400k)', 18, -32],
    [1600, 330, t1600, '(1600, $330k)', -156, -34],
    [3000, 540, t3000, '(3000, $540k)', -158, -34],
  ];
  for (const [area, price, ta, lbl, ox, oy] of landmarks) {
    if (ta <= 0.005) continue;
    const sx = HOUSING_AX.px(area);
    const sy = HOUSING_AX.py(price);
    const settle = 1 - 0.55 * on(b, 'trainSet', 48);
    g.line([sx, HOUSING_AX.y0, sx, sy], P.gold, 1.5, ta * 0.42 * settle, false, false, true);
    g.line([HOUSING_AX.x0, sy, sx, sy], P.gold, 1.5, ta * 0.42 * settle, false, false, true);
    drawRing(g, sx, sy, mix(18, 12.5, ta), P.gold, {st: 2.6, a: ta * mix(0.65, 1, settle), glow: 12});
    g.dot(sx, sy, 6.0, P.gold, ta, false, 8);
    safeText(g, lbl, sx + ox, sy + oy, 20, 'number', {
      color: P.gold,
      a: ta * mix(0.55, 0.96, settle),
      align: 'left',
      minX: HOUSING_AX.x0 + 12,
      maxX: HOUSING_AX.x1 + 24,
    });
  }

  // Query house probe at x = 1250 (rises when Andrew asks about 1,250 sq ft; reads out y_hat with hypothesis h)
  if (tQ > 0.005) {
    const qArea = 1250;
    const qPrice = housingLinear(qArea);
    const vProg = ease(tQ / 0.62);
    const hProg = tHyp;
    drawProbe2D(g, HOUSING_AX, qArea, qPrice, {
      a: clamp(tQ * 1.4),
      vProgress: vProg,
      hProgress: hProg,
      color: P.gold,
      glow: 12,
    });
    safeText(g, '1250', HOUSING_AX.px(qArea), HOUSING_AX.y0 - 26, 21, 'number', {
      color: P.gold,
      a: ease(tQ / 0.4),
    });
    if (tHyp > 0.2) {
      g.tex(`\\textcolor{${P.gold}}{\\hat{y}}`, HOUSING_AX.x0 + 28, HOUSING_AX.py(qPrice) - 24, 30, 'formula', {
        a: ease((tHyp - 0.2) / 0.6),
        align: 'left',
        glow: 8,
      });
    }
  }

  // Right Floating Mathematical Stage — pure centered LaTeX + geometric morphism arc (ZERO cards/boxes/prose)
  const rx = 1545;
  if (tSet > 0.005) {
    safeText(g, 'Training Set', rx, 202, 22, 'gloss', {color: P.lightCyan, a: tSet * 0.88});
  }
  if (wNot > 0.005) {
    g.tex(
      `\\left\\{\\, (\\textcolor{${P.cyan}}{x^{(i)}},\\, \\textcolor{${P.green}}{y^{(i)}}) \\,\\right\\}_{i=1}^{n}`,
      rx,
      284,
      48,
      'formula',
      {a: clamp(wNot * 1.6), write: wNot, glow: 8},
    );
  }
  if (wHyp > 0.005) {
    g.tex(
      `\\textcolor{${P.gold}}{h} : \\textcolor{${P.cyan}}{\\mathcal{X}} \\;\\mapsto\\; \\textcolor{${P.green}}{\\mathcal{Y}}`,
      rx,
      452,
      54,
      'formula',
      {a: clamp(wHyp * 1.6), write: wHyp, glow: 10},
    );
  }

  // Pure 3B1B geometric mapping arc: (x) ~~~ h ~~~> (y_hat) (NO filled boxes!)
  if (tHyp > 0.01) {
    const fy = 646;
    const xNode = 1320;
    const yNode = 1770;
    const outFlow = ease((tHyp - 0.14) / 0.86);

    drawRing(g, xNode, fy, 40, P.cyan, {st: 2.8, a: tHyp, glow: mix(6, 14, tHyp), main: true});
    g.tex(`\\textcolor{${P.cyan}}{x}`, xNode, fy, 36, 'formula', {a: tHyp});
    safeText(g, '1250', xNode, fy + 66, 22, 'number', {color: P.cyan, a: ease(tHyp / 0.5)});

    g.bezier(
      [xNode + 52, fy - 12],
      [rx - 100, fy - 72],
      [rx + 100, fy - 72],
      [yNode - 52, fy - 12],
      P.gold,
      {
        st: 3.4,
        a: tHyp * 0.94,
        t: ease(tHyp / 0.85),
        arrow: true,
        glow: mix(6, 14, tHyp),
        main: true,
      },
    );
    g.tex(`\\textcolor{${P.gold}}{h}`, rx, fy - 86, 40, 'formula', {a: tHyp, glow: 8});

    drawRing(g, yNode, fy, 40, P.green, {st: 2.8, a: outFlow, glow: mix(6, 16, tHyp), main: true});
    g.tex(`\\textcolor{${P.green}}{\\hat{y}}`, yNode, fy, 36, 'formula', {a: outFlow});
    if (outFlow > 0.25) {
      safeText(g, '$240k', yNode, fy + 66, 22, 'number', {
        color: P.gold,
        a: ease((outFlow - 0.25) / 0.55),
      });
    }
  }
}

// ===========================================================================
// s02 · line_curve_and_regression (2582f)
// ===========================================================================
function lineCurveAndRegression(g: Stage, b: Clock) {
  const tLin = on(b, 'linear', 54);
  const tRead = on(b, 'readout', 42);
  const tQuad = on(b, 'quad', 72);
  const tCmp = on(b, 'compare', 44);
  const wReg = on(b, 'reg', 48);
  const tRegTerm = on(b, 'regTerm', 40);
  const tPi = windowAt(b, cueFrame(b, 'piJoke') - 18, 2560, 28, 28);

  drawAxes2D(g, HOUSING_AX, {
    a: 1,
    xTicks: [1000, 1500, 2000, 2500, 3000, 3500],
    yTicks: [200, 300, 400, 500, 600],
    xFmt: v => String(v),
    yFmt: v => `$${v}k`,
    gridAlpha: 0.11,
    main: true,
  });
  g.tex(`\\textcolor{${P.cyan}}{x}`, HOUSING_AX.x1 + 38, HOUSING_AX.y0, 34, 'formula', {align: 'left'});
  safeText(g, 'Area', (HOUSING_AX.x0 + HOUSING_AX.x1) * 0.5, HOUSING_AX.y0 + 62, 24, 'gloss', {
    color: P.gloss,
    a: 0.85,
  });
  g.tex(`\\textcolor{${P.green}}{y}`, HOUSING_AX.x0, HOUSING_AX.y1 - 44, 34, 'formula');
  safeText(g, 'Price', HOUSING_AX.x0 + 46, HOUSING_AX.y1 - 42, 23, 'gloss', {
    color: P.gloss,
    a: 0.85,
    align: 'left',
  });

  // Living vertical residual error segments dynamically adapting during linear -> quadratic morph!
  const resFadeIn = ease((tLin - 0.35) / 0.55);
  const resAlpha = resFadeIn * mix(0.84, 0.46, tRegTerm);
  if (resAlpha > 0.01) {
    for (const idx of RESIDUAL_INDICES) {
      const [area, price] = PORTLAND_47[idx];
      const pred = mix(housingLinear(area), housingQuadraticClear(area), tQuad);
      const sx = HOUSING_AX.px(area);
      const syData = HOUSING_AX.py(price);
      const syPred = HOUSING_AX.py(pred);
      g.line([sx, syData, sx, syPred], P.coral, 2.0, resAlpha * 0.78, false, false, false, 5);
    }
  }

  // Same 47 Portland houses (seamless continuity from s01!)
  for (const [area, price, landmark] of PORTLAND_47) {
    drawGlowDot(g, HOUSING_AX.px(area), HOUSING_AX.py(price), landmark ? 6.4 : 5.0, landmark ? P.lightCyan : P.cyan, {
      a: landmark ? 0.94 : 0.74,
      glow: landmark ? 8 : 5,
      coreRatio: 0.32,
    });
  }

  // Smooth one-way emphasis (NO endless sine oscillation -> 0 static shimmer!)
  const linAlpha = mix(1, mix(0.42, 0.68, tCmp), tQuad);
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

  if (tQuad > 0.005) {
    const morphedFn = (x: number) => mix(housingLinear(x), housingQuadraticClear(x), tQuad);
    drawCurve2D(g, HOUSING_AX, morphedFn, {
      color: P.gold,
      st: 4.2,
      a: clamp(tQuad * 1.5),
      t: 1,
      glow: 14 * tQuad,
      xMin: 620,
      xMax: 3420,
      main: true,
    });
  }

  // Live 1250 readout probe gliding smoothly from linear ($240k) -> quadratic ($261k)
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
    safeText(g, '1250', HOUSING_AX.px(qArea), HOUSING_AX.y0 - 26, 20, 'number', {
      color: P.gold,
      a: ease(tRead / 0.45),
    });
  }

  // Right Floating Mathematical Stage — pure equations + 1-word label `Regression`
  const rx = 1545;
  if (tLin > 0.15) {
    const la = ease((tLin - 0.15) / 0.6);
    g.tex(`\\textcolor{${P.cyan}}{h_1(x)} = \\theta_0 + \\theta_1 x`, rx, 205, 40, 'formula', {
      a: la * mix(1, mix(0.62, 0.85, tCmp), tQuad),
      glow: 6,
    });
  }
  if (tQuad > 0.12) {
    const qa = ease((tQuad - 0.12) / 0.6);
    g.tex(`\\textcolor{${P.gold}}{h_2(x)} = \\theta_0 + \\theta_1 x + \\theta_2 x^2`, rx, 302, 40, 'formula', {
      a: qa,
      glow: 8,
    });
  }

  if (wReg > 0.005) {
    g.tex(`\\textcolor{${P.green}}{y} \\in \\mathbb{R}`, rx, 474, 58, 'formula', {
      a: clamp(wReg * 1.6),
      write: wReg,
      glow: 12,
    });
  }
  if (tRegTerm > 0.005) {
    safeText(g, 'Regression', rx, 536, 28, 'anchor', {
      color: P.green,
      a: tRegTerm * 0.95,
      weight: 700,
    });

    // Sleek continuous real-number gradient spectrum bar (settles cleanly — 0 jitter!)
    const bx = 1265;
    const bw = 560;
    const by = 632;
    const bh = 16;
    g.gradRect([bx, by, bw * tRegTerm, bh], P.blue, P.green, {
      dir: 'x',
      line: P.lightCyan,
      st: 1.2,
      a: tRegTerm * 0.92,
      glow: 10,
      main: true,
    });
    g.line([bx - 22, by + bh * 0.5, bx, by + bh * 0.5], P.blue, 2, tRegTerm * 0.78);
    g.line([bx + bw, by + bh * 0.5, bx + bw + 24, by + bh * 0.5], P.green, 2, tRegTerm * 0.78, true);
    g.tex('-\\infty', bx - 30, by + bh * 0.5, 22, 'formula', {color: P.gloss, a: tRegTerm * 0.78, align: 'right'});
    g.tex('+\\infty', bx + bw + 34, by + bh * 0.5, 22, 'formula', {color: P.gloss, a: tRegTerm * 0.78, align: 'left'});

    // One-way smooth glide along the real line, settling cleanly at 0.64 (ZERO idle sine bounce!)
    const glideT = on(b, 'regTerm', 72);
    const gx = bx + bw * mix(0.22, 0.64, glideT);
    drawGlowDot(g, gx, by + bh * 0.5, 7.5, P.white, {a: tRegTerm * (1 - tPi * 0.75), glow: 10});

    if (tPi > 0.005) {
      const pxPi = bx + bw * 0.64;
      g.line([pxPi, by - 28, pxPi, by - 4], P.gold, 2.2, tPi, false, false, false, 8);
      drawGlowDot(g, pxPi, by + bh * 0.5, 8.0, P.gold, {a: tPi, glow: 12});
      g.tex(`\\textcolor{${P.gold}}{\\pi \\times 10^6}`, pxPi, by - 54, 32, 'formula', {
        a: tPi,
        glow: 8,
      });
    }
  }
}

// ===========================================================================
// s03 · breast_cancer_classification (2654f)
// ===========================================================================
const CANCER_AX = createAxes2D({
  x0: 145,
  y0: 715,
  x1: 1110,
  y1: 195,
  xRange: [0, 1],
  yRange: [-0.15, 1.15],
});

function breastCancerClassification(g: Stage, b: Clock) {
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

  const y0Px = CANCER_AX.py(0);
  const y1Px = CANCER_AX.py(1);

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

  g.tex(`\\textcolor{${P.cyan}}{x}`, CANCER_AX.x1 + 38, CANCER_AX.y0, 34, 'formula', {
    a: intro,
    align: 'left',
  });
  safeText(g, 'Tumor Size', (CANCER_AX.x0 + CANCER_AX.x1) * 0.5, CANCER_AX.y0 + 54, 24, 'gloss', {
    color: P.gloss,
    a: intro * mix(0.65, 1, tX),
  });
  g.tex(`\\textcolor{${P.gold}}{y}`, CANCER_AX.x0, CANCER_AX.y1 - 44, 34, 'formula', {a: intro});

  // Discrete horizontal rails at y = 0 & y = 1
  const railA = intro * mix(0.25, 0.85, tDisc);
  g.line([CANCER_AX.x0 - 8, y0Px, CANCER_AX.x1, y0Px], P.cyan, 1.8, railA * 0.55, false, true, true);
  g.line([CANCER_AX.x0 - 8, y1Px, CANCER_AX.x1, y1Px], P.coral, 1.8, railA * 0.55, false, true, true);

  g.text('0', CANCER_AX.x0 - 24, y0Px, 30, 'number', {
    color: P.cyan,
    a: intro * mix(0.45, 1, tY0),
    align: 'right',
    weight: 700,
  });
  g.text('1', CANCER_AX.x0 - 24, y1Px, 30, 'number', {
    color: P.coral,
    a: intro * mix(0.45, 1, tY1),
    align: 'right',
    weight: 700,
  });
  if (tY0 > 0.05) {
    safeText(g, 'Benign', CANCER_AX.x1, y0Px - 28, 22, 'gloss', {
      color: P.cyan,
      a: tY0 * 0.92,
      align: 'right',
    });
  }
  if (tY1 > 0.05) {
    safeText(g, 'Malignant', CANCER_AX.x1, y1Px - 32, 22, 'gloss', {
      color: P.coral,
      a: tY1 * 0.92,
      align: 'right',
    });
  }

  // 14 shared breast cancer points
  CANCER_POINTS.forEach(([size, label], idx) => {
    const baseT = label === 0 ? tY0 : tY1;
    const localIdx = label === 0 ? idx : idx - 7;
    const appear = ease((baseT - localIdx * 0.08) / 0.42);
    if (appear <= 0.005) return;
    const sx = CANCER_AX.px(size);
    const sy = label === 0 ? y0Px : y1Px;
    drawGlowDot(g, sx, sy, mix(2, 9.0, appear), label === 0 ? P.cyan : P.coral, {
      a: appear,
      glow: 10,
      coreRatio: 0.36,
      main: true,
    });
  });

  // Luminous golden sigmoid curve & clean diagnostic probe at x = 0.56
  if (tProb > 0.005) {
    drawCurve2D(g, CANCER_AX, cancerSigmoid, {
      color: P.gold,
      st: 3.6,
      a: tProb * 0.94,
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
    if (tProb > 0.55) {
      const pa = ease((tProb - 0.55) / 0.45);
      g.tex(
        `P(\\textcolor{${P.coral}}{y=1}\\mid x) \\approx 0.73`,
        CANCER_AX.px(xPat) + 34,
        CANCER_AX.py(pPat) + 46,
        29,
        'formula',
        {a: pa, align: 'left', color: P.gold, glow: 8},
      );
    }
  }

  // Right Floating Stage — clean phaseSwap {0,1} -> {1,...,K} + jewel bars + 1-word `Classification`
  const rx = 1545;
  const [binOut, multiIn] = phaseSwap(tMulti);
  const binA = tY0 * binOut;
  if (binA > 0.005) {
    g.tex(
      `\\textcolor{${P.white}}{y} \\in \\{\\, \\textcolor{${P.cyan}}{0},\\; \\textcolor{${P.coral}}{1} \\,\\}`,
      rx,
      268,
      50,
      'formula',
      {a: binA, glow: 8},
    );
  }
  if (multiIn > 0.005) {
    g.tex(
      `\\textcolor{${P.white}}{y} \\in \\{\\, 1, 2, \\dots, \\textcolor{${P.gold}}{K} \\,\\}`,
      rx,
      268,
      48,
      'formula',
      {a: multiIn, glow: 10},
    );
  }

  const barBaseY = 664;
  const cols: readonly [string, number, string, string][] = [
    ['0', 115, P.cyan, P.blue],
    ['1', 175, P.coral, P.orange],
    ['2', 136, P.gold, P.orange],
    ['3', 98, P.green, P.cyan],
    ['4', 154, P.purple, P.magenta],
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
        a: colAppear * 0.9,
        glow: 8,
        main: true,
      });
      g.text(kLbl, bx + barW * 0.5, barBaseY + 28, 22, 'number', {
        color: c1,
        a: colAppear * 0.95,
        weight: 700,
      });
    });
    const lineEnd = mix(startX + 2 * barW + gap + 12, startX + 5 * barW + 4 * gap + 12, tMulti);
    g.line([startX - 12, barBaseY, lineEnd, barBaseY], P.axis, 2, Math.max(tY0, tMulti) * 0.85, false, true);
  }

  const clsA = Math.max(tDisc * 0.78, tCls);
  if (clsA > 0.01) {
    safeText(g, 'Classification', rx, 756, 28, 'anchor', {
      color: P.gold,
      a: clsA,
      weight: 700,
    });
  }
}

// ===========================================================================
// s04 · collapse_to_1d_symbols (2708f) — Signature 3B1B Geometric Metamorphosis!
// ===========================================================================
function collapseTo1DSymbols(g: Stage, b: Clock) {
  const tTwo = on(b, 'twoLevels', 38);
  const tProj = on(b, 'project', 96);
  const tSym = on(b, 'symbols', 64);
  const tO = on(b, 'circleO', 42);
  const tX = on(b, 'crossX', 42);
  const tComp = on(b, 'compress', 44);
  const tFree = on(b, 'freed', 64);

  // Smoothly recenter from s03 left plot into grand full-canvas theater
  const recenter = ease(b.frame / 90);
  const x0 = mix(145, 240, recenter);
  const x1 = mix(1110, 1680, recenter);
  const y0Base = 685;
  const y1Top = 195;
  const yLine = 595;
  const y0Rail = 650;
  const y1Rail = 265;

  const oldYAlpha = 1 - ease((tProj - 0.35) / 0.55);

  const ax = createAxes2D({
    x0,
    y0: mix(y0Base, yLine, tProj),
    x1,
    y1: y1Top,
    xRange: [0, 1],
    yRange: [0, 1],
  });

  drawAxes2D(g, ax, {
    a: 1,
    xAxisAlpha: 1,
    yAxisAlpha: oldYAlpha,
    gridAlpha: 0,
    xGlowColor: P.cyan,
    xGlow: tComp * 0.78,
    main: true,
  });

  if (oldYAlpha > 0.01) {
    const railGlow = 0.55 + 0.35 * tTwo * oldYAlpha;
    g.line([x0, y0Rail, x1, y0Rail], P.cyan, 1.8, oldYAlpha * railGlow, false, true, true);
    g.line([x0, y1Rail, x1, y1Rail], P.coral, 1.8, oldYAlpha * railGlow, false, true, true);
    g.text('0', x0 - 26, y0Rail, 28, 'number', {color: P.cyan, a: oldYAlpha, align: 'right', weight: 700});
    g.text('1', x0 - 26, y1Rail, 28, 'number', {color: P.coral, a: oldYAlpha, align: 'right', weight: 700});
    g.tex(`\\textcolor{${P.gloss}}{y}`, x0, y1Top - 40, 32, 'formula', {a: oldYAlpha});
  }

  // Freed golden 2D space unfurling softly above the 1D line (PURE GEOMETRY, ZERO BANNER TEXT!)
  if (tFree > 0.005) {
    const topY = mix(yLine, 155, tFree);
    const gridA = tFree * 0.16;
    for (let k = 1; k <= 4; k++) {
      const gy = mix(yLine, 165, k / 4);
      if (gy >= topY) {
        g.line([x0, gy, x1, gy], P.gold, 1.1, gridA, false, k === 4, true);
      }
    }
    for (let k = 1; k <= 5; k++) {
      const gx = mix(x0, x1, k / 5);
      g.line([gx, yLine, gx, topY], P.gold, 1.0, gridA * 0.75, false, false, true);
    }
    g.line([x0, yLine, x0, topY], P.gold, 3.6, tFree, true, true, false, 14);
    g.tex(`\\textcolor{${P.gold}}{x_2}`, x0 - 46, topY + 12, 38, 'formula', {
      a: ease((tFree - 0.25) / 0.65),
      glow: 10,
    });
  }

  const curAxisY = mix(y0Base, yLine, tProj);
  g.tex(`\\textcolor{${P.cyan}}{x}`, x1 + 42, curAxisY, 36, 'formula', {align: 'left'});
  safeText(g, 'Tumor Size', (x0 + x1) * 0.5, curAxisY + 56, 24, 'gloss', {
    color: P.gloss,
    a: 0.9,
  });

  // 14 points projecting onto the 1D axis & morphing smoothly into O / X
  CANCER_POINTS.forEach(([size, label], idx) => {
    const sx = mix(x0, x1, size);
    const startY = label === 0 ? y0Rail : y1Rail;
    const pStagger = ease((tProj - (idx % 7) * 0.035) / 0.75);
    const sy = mix(startY, yLine, pStagger);

    const trailA = pStagger * (1 - pStagger) * 2.2;
    if (trailA > 0.01) {
      g.line([sx, startY, sx, sy], label === 0 ? P.cyan : P.coral, 1.6, trailA * 0.55, false, false, true);
    }

    const dotA = 1 - tSym;
    const symA = tSym;
    const isO = label === 0;
    const col = isO ? P.cyan : P.coral;

    const oBoost = isO ? tO * (1 - 0.6 * tX) : 0;
    const xBoost = !isO ? tX * (1 - 0.55 * tComp) : 0;
    const boost = oBoost + xBoost;

    if (dotA > 0.01) {
      drawGlowDot(g, sx, sy, mix(9.5, 4.0, tSym), col, {a: dotA, glow: 10, main: true});
    }
    if (symA > 0.01) {
      const rSym = mix(9, 16.5, symA) + boost * 3.5;
      if (isO) {
        drawRing(g, sx, sy, rSym, P.cyan, {st: 3.5 + boost * 1.1, a: symA, glow: 8 + boost * 10, main: true});
      } else {
        drawCross(g, sx, sy, rSym, P.coral, {st: 3.7 + boost * 1.1, a: symA, glow: 8 + boost * 10, main: true});
      }
    }
  });

  // Ultra-minimal legend below the 1D line (ONLY symbol + math + 1-word English)
  if (tO > 0.01) {
    const lx = 630;
    const ly = 744;
    drawRing(g, lx - 86, ly, 13, P.cyan, {st: 3.2, a: tO, glow: 10});
    g.tex(`\\textcolor{${P.cyan}}{y = 0}`, lx - 48, ly, 28, 'formula', {a: tO, align: 'left'});
    safeText(g, 'Benign', lx + 56, ly, 23, 'gloss', {color: P.gloss, a: tO * 0.92, align: 'left'});
  }
  if (tX > 0.01) {
    const rx = 1230;
    const ry = 744;
    drawCross(g, rx - 86, ry, 13, P.coral, {st: 3.4, a: tX, glow: 10});
    g.tex(`\\textcolor{${P.coral}}{y = 1}`, rx - 48, ry, 28, 'formula', {a: tX, align: 'left'});
    safeText(g, 'Malignant', rx + 56, ry, 23, 'gloss', {color: P.gloss, a: tX * 0.92, align: 'left'});
  }
}

// ===========================================================================
// s05 · multi_features_boundary (2661f)
// ===========================================================================
const FEAT_2D_AX = createAxes2D({
  x0: 145,
  y0: 750,
  x1: 1030,
  y1: 155,
  xRange: [0, 1],
  yRange: [15, 85],
});

function multiFeaturesBoundary(g: Stage, b: Clock) {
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

  const [a2D, a3D] = crossfade(t3D);
  const stage2DA = intro * a2D;

  // --- Left Stage A: Commanding 2D Scatter & Linear Decision Boundary ---
  if (stage2DA > 0.005) {
    drawAxes2D(g, FEAT_2D_AX, {
      a: stage2DA,
      xAxisAlpha: 1,
      yAxisAlpha: Math.max(0.01, tAge),
      yGrow: tAge,
      xTicks: [],
      yTicks: [20, 40, 60, 80],
      gridAlpha: 0.11 * tAge,
      yGlowColor: P.gold,
      yGlow: tAge * (1 - 0.65 * tBnd),
      main: true,
    });

    g.tex(`\\textcolor{${P.cyan}}{x_1}`, FEAT_2D_AX.x1 + 36, FEAT_2D_AX.y0, 32, 'formula', {
      a: stage2DA,
      align: 'left',
    });
    safeText(g, 'Tumor Size', (FEAT_2D_AX.x0 + FEAT_2D_AX.x1) * 0.5, FEAT_2D_AX.y0 + 52, 23, 'gloss', {
      color: P.gloss,
      a: stage2DA * 0.9,
    });

    if (tAge > 0.05) {
      g.tex(`\\textcolor{${P.gold}}{x_2}`, FEAT_2D_AX.x0, FEAT_2D_AX.y1 - 40, 32, 'formula', {
        a: stage2DA * tAge,
      });
      safeText(g, 'Age', FEAT_2D_AX.x0 + 48, FEAT_2D_AX.y1 - 38, 22, 'gloss', {
        color: P.gold,
        a: stage2DA * tAge * 0.92,
        align: 'left',
      });
    }

    if (tBnd > 0.1) {
      const ha = stage2DA * ease((tBnd - 0.1) / 0.7);
      const xTop = 0.07;
      const xBot = 0.97;
      const pTop: Point = [FEAT_2D_AX.px(xTop), FEAT_2D_AX.py(cancerBoundaryAge(xTop))];
      const pBot: Point = [FEAT_2D_AX.px(xBot), FEAT_2D_AX.py(cancerBoundaryAge(xBot))];
      g.poly(
        [
          [FEAT_2D_AX.x0, FEAT_2D_AX.y0],
          pBot,
          pTop,
          [FEAT_2D_AX.x0, FEAT_2D_AX.y1],
        ],
        {fill: P.cyan, a: ha, fillAlpha: 0.08, main: false},
      );
      g.poly(
        [
          pTop,
          pBot,
          [FEAT_2D_AX.x1, FEAT_2D_AX.y0],
          [FEAT_2D_AX.x1, FEAT_2D_AX.y1],
        ],
        {fill: P.coral, a: ha, fillAlpha: 0.08, main: false},
      );
    }

    CANCER_POINTS.forEach(([size, label, age], idx) => {
      const sx = FEAT_2D_AX.px(size);
      const riseT = ease((tScat - (idx % 7) * 0.04) / 0.72);
      const sy = mix(FEAT_2D_AX.y0, FEAT_2D_AX.py(age), riseT);
      if (label === 0) {
        drawRing(g, sx, sy, 14.5, P.cyan, {st: 3.3, a: stage2DA, glow: 8, main: true});
      } else {
        drawCross(g, sx, sy, 14.5, P.coral, {st: 3.5, a: stage2DA, glow: 8, main: true});
      }
    });

    if (tBnd > 0.005) {
      drawCurve2D(g, FEAT_2D_AX, cancerBoundaryAge, {
        color: P.gold,
        st: 4.2,
        a: stage2DA * tBnd,
        t: tBnd,
        glow: 14,
        xMin: 0.07,
        xMax: 0.97,
        main: true,
      });
    }
  }

  // --- Left Stage B: Larger Commanding 3D Feature Cube (`cinema3d.ts`) ---
  if (a3D > 0.005) {
    const dim3dF = cueFrame(b, 'dim3d');
    const yaw = -0.58 + Math.max(0, b.frame - dim3dF) * 0.0055;
    const cam = makeCam3D({
      yaw,
      pitch: 0.40,
      dist: 4.6,
      cx: 590,
      cy: 455,
      scale: 910,
      target: [0, 0, 0.35],
    });
    const beyond = on(b, 'dim3d', 85, 65);
    const axes3DA = a3D * mix(0.92, 0.42, beyond);

    drawGrid3D(g, cam, {
      xRange: [-1.1, 1.1],
      yRange: [-1.1, 1.1],
      z: -0.6,
      stepX: 0.55,
      stepY: 0.55,
      color: P.blue,
      borderColor: P.cyan,
      a: axes3DA * 0.3,
      borderAlpha: axes3DA * 0.78,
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

    drawSurfaces3D(g, cam, [
      {
        fn: (u, v) => [u, v, 0.36 + 0.32 * u - 0.18 * v],
        uRange: [-0.95, 0.95],
        vRange: [-0.95, 0.95],
        opts: {
          nu: 12,
          nv: 12,
          color: P.gold,
          color2: P.orange,
          wireColor: P.gold,
          wireSt: 0.65,
          a: a3D * 0.28 * (1 - 0.35 * beyond),
          yMaxScreen: 845,
          main: true,
        },
      },
    ]);

    for (const [size, label, age, clump] of CANCER_POINTS) {
      const p3: Vec3 = [(size - 0.5) * 1.9, ((age - 50) / 30) * 1.0, -0.5 + clump * 1.7];
      const pr = cam.project(p3);
      if (!pr.visible || pr.y > 845) continue;
      if (label === 0) {
        drawRing(g, pr.x, pr.y, 11.5, P.cyan, {st: 3.0, a: a3D, glow: 8, main: true});
      } else {
        drawCross(g, pr.x, pr.y, 11.5, P.coral, {st: 3.2, a: a3D, glow: 8, main: true});
      }
    }

    g.tex(`\\textcolor{${P.gold}}{\\mathbb{R}^3 \\;\\to\\; \\mathbb{R}^6}`, 590, 128, 36, 'formula', {
      a: a3D * 0.95,
      glow: 8,
    });
  }

  // --- Right Stage: Ultra-Clean Mathematical 6D Column Vector (1-2 word English labels ONLY!) ---
  const vx0 = 1265;
  const vx1 = 1815;
  const vyTop = 175;
  const rowH = 88;
  // Bracket smoothly expands vertically from 2 rows -> 6 rows as extra clinical features enter!
  const visibleRows = 2 + tClump + tSize + tShape + tAdh;
  const vyBot = vyTop + visibleRows * rowH - 12;

  if (tVec > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{x} =`, vx0 - 28, (vyTop + vyBot) * 0.5, 44, 'formula', {
      a: tVec,
      align: 'right',
      glow: 8,
    });

    drawBracket(g, vx0, vyTop, vyBot, 'left', {color: P.white, st: 2.8, a: tVec * 0.92, hook: 16, main: true});
    drawBracket(g, vx1, vyTop, vyBot, 'right', {color: P.white, st: 2.8, a: tVec * 0.92, hook: 16, main: true});

    const rowActivations = [tVec, tAge, tClump, tSize, tShape, tAdh];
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
      const barX = vx0 + 28;
      const barMaxW = 205;
      const barW = barMaxW * feat.norm * ra;

      g.tex(`\\textcolor{${c1}}{x_${idx + 1}}`, barX + 18, ry + 30, 30, 'formula', {a: ra});
      g.gradRect([barX + 58, ry + 17, barW, 26], c1, c2, {
        dir: 'x',
        line: c1,
        st: 1.2,
        a: ra * 0.88,
        glow: 6,
        main: true,
      });
      safeText(g, feat.en, barX + 58 + barMaxW + 24, ry + 30, 22, 'gloss', {
        color: P.gloss,
        a: ra * 0.92,
        align: 'left',
        maxX: vx1 - 16,
      });
    });

    const [r2Out, r6In] = phaseSwap(tClump);
    const dimX = (vx0 + vx1) * 0.5;
    const dimY = vyBot + 66;
    if (tAge * r2Out > 0.005) {
      g.tex(`\\textcolor{${P.cyan}}{x} \\in \\mathbb{R}^{\\textcolor{${P.gold}}{2}}`, dimX, dimY, 40, 'formula', {
        a: tAge * r2Out,
        glow: 8,
      });
    }
    if (r6In > 0.005) {
      g.tex(`\\textcolor{${P.cyan}}{x} \\in \\mathbb{R}^{\\textcolor{${P.gold}}{6}}`, dimX, dimY, 40, 'formula', {
        a: r6In,
        glow: 10,
      });
    }
  }
}

// ===========================================================================
// s06 · infinite_features_question (2743f + 180f Q#1 hold)
// CRITICAL: Keep (960, 831) 100% spotless for 180f #FFD43B countdown ring!
// ZERO sine shimmer so the contemplation tableau locks rock-solid before hold!
// ===========================================================================
function infiniteFeaturesQuestion(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tSvm = on(b, 'svm', 40);
  const tScale = on(b, 'scaleNums', 44);
  const wInf = on(b, 'infVec', 48);
  const tInf = on(b, 'infVec', 56);
  const tRam = on(b, 'ramWall', 46);
  const tOver = on(b, 'overflow', 54);
  const tQ = on(b, 'question', 42);

  // Commanding top-center formula (ZERO bilingual subtitle!)
  if (wInf > 0.005) {
    g.tex(
      `\\textcolor{${P.cyan}}{x} \\;\\mapsto\\; \\textcolor{${P.gold}}{\\phi(x)} \\in \\mathbb{R}^{\\textcolor{${P.gold}}{\\infty}}`,
      960,
      142,
      58,
      'formula',
      {a: clamp(wInf * 1.6), write: wInf, glow: 12},
    );
  }
  if (tSvm > 0.005) {
    g.tex(`\\text{SVM}`, 960, 224, 28, 'formula', {
      color: P.lightCyan,
      a: tSvm * 0.85,
    });
  }

  // --- Left: Strictly Finite Silicon Memory Array (x: 135..565, y: 280..635) ---
  const dieX = 135;
  const dieY = 280;
  const dieW = 430;
  const dieH = 355;
  const dieA = intro * mix(0.65, 1, tRam);

  g.rect([dieX, dieY, dieW, dieH], P.lightCyan, 2.6, dieA * 0.92, true, false, mix(4, 12, tRam));
  for (let p = 0; p < 7; p++) {
    const py = mix(dieY + 34, dieY + dieH - 34, p / 6);
    g.line([dieX - 24, py, dieX, py], P.axis, 2.2, dieA * 0.72);
  }

  const cols = 8;
  const rows = 5;
  const padX = 24;
  const padY = 26;
  const cellW = (dieW - padX * 2) / cols;
  const cellH = (dieH - padY * 2) / rows;
  const fillCount = Math.min(cols * rows, cols * rows * (0.25 + 0.75 * tRam));
  const [cCalm, cFull] = crossfade(tOver);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const cellFill = clamp(fillCount - idx);
      const cx = dieX + padX + c * cellW + 3;
      const cy = dieY + padY + r * cellH + 3;
      const cw = cellW - 6;
      const ch = cellH - 6;
      if (cCalm > 0.01) {
        g.gradRect([cx, cy, cw, ch], P.blue, P.cyan, {
          dir: 'y',
          line: P.lightCyan,
          st: 1,
          a: dieA * mix(0.22, 0.8, cellFill) * cCalm,
          main: false,
        });
      }
      if (cFull > 0.01) {
        g.gradRect([cx, cy, cw, ch], P.coral, P.orange, {
          dir: 'y',
          line: P.coral,
          st: 1,
          a: dieA * mix(0.28, 0.88, cellFill) * cFull,
          glow: 4 * cFull,
          main: false,
        });
      }
    }
  }

  // Finite barrier wall (x = 595)
  const wallX = 595;
  g.line([wallX, dieY - 18, wallX, dieY + dieH + 18], P.coral, 4.6, Math.max(dieA * 0.45, tRam), false, true, false, 14 * tRam);

  safeText(g, 'Finite Memory', dieX + dieW * 0.5, dieY + dieH + 40, 24, 'anchor', {
    color: P.lightCyan,
    a: dieA * cCalm,
  });
  safeText(g, 'Finite Memory', dieX + dieW * 0.5, dieY + dieH + 40, 24, 'anchor', {
    color: P.coral,
    a: dieA * cFull,
  });

  // --- Right: Perspective-Diminishing Infinite Feature Vector (x: 695..1845) ---
  const vecY = 458;
  const vecH = 194;
  const vecX0 = 695;

  // Synced to exact spoken English words: one@1272, two@1290, hundred@1380, million@1458, infinite@1560
  const milestones: readonly {latex: string; mx: number; ma: number; isInf?: boolean}[] = [
    {latex: '1', mx: 735, ma: onAt(b, 1272, 24)},
    {latex: '2', mx: 820, ma: onAt(b, 1290, 24)},
    {latex: '100', mx: 960, ma: onAt(b, 1380, 26)},
    {latex: '10^6', mx: 1170, ma: onAt(b, 1458, 28)},
    {latex: '\\infty', mx: 1715, ma: tInf, isInf: true},
  ];
  for (const {latex, mx, ma, isInf} of milestones) {
    if (ma <= 0.005) continue;
    g.tex(`\\textcolor{${isInf ? P.gold : P.lightCyan}}{${latex}}`, mx, isInf ? vecY : 318, isInf ? 54 : 30, 'formula', {
      a: ma * 0.96,
      glow: isInf ? 14 : 4,
    });
  }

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

    g.gradRect([curX, sy, sw - 5, sh], P.cyan, P.gold, {
      dir: 'y',
      line: P.gold,
      st: 1.3,
      a: slotA * distFade * 0.86,
      glow: i < 8 ? 7 : 3,
      main: i < 16,
    });
    if (i < 4) {
      g.tex(`\\phi_${i + 1}`, curX + (sw - 5) * 0.5, vecY, 22, 'formula', {
        color: P.white,
        a: slotA * 0.94,
      });
    }
    curX += sw;
    if (curX > 1835) break;
  }

  // Crisp perspective constellation dots trailing cleanly to \infty (deterministic, locked static once tInf=1!)
  if (tInf > 0.1) {
    const sa = ease((tInf - 0.1) / 0.6);
    for (let k = 0; k < 14; k++) {
      const u = (k + 0.5) / 14;
      const sx = mix(1425, 1655, u);
      const sy = vecY + Math.sin(k * 2.35) * 46 * (1 - 0.55 * u);
      g.dot(sx, sy, mix(3.4, 1.8, u), k % 2 === 0 ? P.gold : P.cyan, sa * mix(0.85, 0.3, u), false, 6);
    }
    safeText(g, 'Infinite Dimensions', 1275, dieY + dieH + 40, 24, 'gloss', {
      color: P.gold,
      a: sa * 0.94,
    });
  }

  // Crisp static overflow collision arcs & concentric impact rings against the finite wall (settles smoothly!)
  if (tOver > 0.01) {
    const streams = [-64, 0, 64];
    for (const dy of streams) {
      g.bezier(
        [vecX0 - 8, vecY + dy],
        [vecX0 - 44, vecY + dy],
        [wallX + 42, vecY + dy * 0.55],
        [wallX + 8, vecY + dy * 0.55],
        P.gold,
        {st: 3.0, a: tOver * 0.88, t: tOver, arrow: true, glow: 10},
      );
    }
    const ringRadii = [22, 46, 72];
    ringRadii.forEach((rr, k) => {
      const ra = ease((tOver - k * 0.14) / 0.72) * (0.72 - k * 0.18);
      if (ra > 0.01) {
        drawRing(g, wallX + 4, vecY, rr * mix(0.55, 1, tOver), k % 2 === 0 ? P.coral : P.gold, {
          st: 2.2,
          a: ra,
          glow: 8,
        });
      }
    });
  }

  // Ultra-concise golden question at y = 742 (>= 40px clearance above (960, 831) hold ring!)
  if (tQ > 0.005) {
    safeText(g, 'Finite Memory, Infinite Features?', 960, 742, 32, 'question', {
      color: P.gold,
      a: tQ,
      weight: 700,
    });
  }
}

// ===========================================================================
// s07 · kernel_trick_reveal (2408f) — 300gsm ARCHIVAL COTTON PAPER + WATERCOLOR + INK PLATE!
// ===========================================================================
function kernelTrickReveal(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tTitle = on(b, 'kernelTitle', 40);
  const tLift = on(b, 'noExpand', 96);
  const wKern = on(b, 'innerProd', 48);
  const tKern = on(b, 'innerProd', 36);
  const tShort = on(b, 'shortcut', 60);
  const tPlane = on(b, 'hyperplane', 68);

  // Tactile 300gsm cotton sheet physical settle over first 48f, then 100% locked identity (0 jitter!)
  const settle = ease(clamp(b.frame / 48));
  if (settle < 0.9999) {
    g.camera(mix(1.015, 1.0, settle), 0, mix(-8, 0, settle), [960, 457]);
  }

  // 300gsm Arches archival cotton rag sheet (84.2% wide, 83.4% high, ends at y=828 << 890)
  const px = 152;
  const py = 86;
  const pw = 1616;
  const ph = 742;
  g.paper([px, py, pw, ph], intro, 22907);

  const ink = PAPER_INK.carbon;
  const sepia = PAPER_INK.sepia;
  const ruleInk = PAPER_INK.faintRule;

  // --- Refined Scholarly Masthead + Hand-Ruled Double Booktabs Rule ---
  const headA = Math.max(intro * 0.72, tTitle);
  safeText(g, 'Kernel Trick', 960, 140, 30, 'anchor', {color: ink, a: headA, weight: 700});
  g.booktabsRule(248, 1672, 174, ruleInk, {
    a: intro * 0.84,
    t: ease(clamp(b.frame / 48)),
    double: true,
    seed: 701,
  });

  // --- Hero Fountain-Pen Master Theorem + Organic Watercolor Highlighter Washes ---
  const heroTex = `K(x, z) \\;=\\; \\langle\\, \\phi(x),\\, \\phi(z) \\,\\rangle`;
  const heroSize = 52;
  const heroY = 256;
  const heroM = measureTex(heroTex, heroSize);
  const heroLeft = 960 - heroM.width * 0.5;
  const wLhs = measureTex(`K(x, z)`, heroSize).width;
  const wRhs = measureTex(`\\langle\\, \\phi(x),\\, \\phi(z) \\,\\rangle`, heroSize).width;

  if (tShort > 0.005 && wKern > 0.65) {
    g.watercolor([heroLeft - 10, heroY - 34, wLhs + 20, 68], PAPER_INK.ochreWash, {
      a: 0.78,
      t: tShort,
      style: 'wash',
      seed: 711,
      pooling: 0.9,
    });
  }
  if (tKern > 0.005 && wKern > 0.65) {
    g.watercolor([960 + heroM.width * 0.5 - wRhs - 10, heroY - 34, wRhs + 20, 68], PAPER_INK.prussianWash, {
      a: 0.72,
      t: ease((tKern - 0.1) / 0.9),
      style: 'wash',
      seed: 719,
      pooling: 0.88,
    });
  }
  if (wKern > 0.005) {
    g.tex(heroTex, 960, heroY, heroSize, 'formula', {
      color: ink,
      a: clamp(wKern * 2.2),
      write: wKern,
      ink: 'fountain',
    });
  }

  // Subtle single booktabs rule separating master theorem from twin archival plates
  g.booktabsRule(248, 1672, 330, ruleInk, {
    a: intro * 0.58,
    t: ease(clamp((b.frame - 20) / 52)),
    double: false,
    seed: 709,
  });

  // --- Lower-Left Plate (x: 215..925, y: 345..790): Hand-Inked 3D Kernel Lifting Sketch ---
  // Smooth ease-out yaw finishing cleanly before stableFrame=2240 (ZERO late-scene drift!)
  const noExpF = cueFrame(b, 'noExpand');
  const yawProgress = ease(clamp((b.frame - noExpF) / 1150));
  const yaw = mix(-0.72, -0.26, yawProgress);
  const pitch = mix(0.76, 0.38, tLift);
  const cam = makeCam3D({
    yaw,
    pitch,
    dist: 5.5,
    cx: 565,
    cy: 582,
    scale: 610,
    target: [0, 0, mix(0.05, 0.68, tLift)],
    lightDir: [0.45, -0.52, 0.72],
  });

  drawGrid3D(g, cam, {
    xRange: [-1.45, 1.45],
    yRange: [-1.45, 1.45],
    z: 0,
    stepX: 0.58,
    stepY: 0.58,
    color: ruleInk,
    borderColor: PAPER_INK.prussian,
    a: intro * 0.34,
    borderAlpha: intro * 0.68,
    st: 1.0,
    main: false,
  });
  drawAxes3D(g, cam, {
    xRange: [-1.45, 1.45],
    yRange: [-1.45, 1.45],
    zRange: [0, 1.95],
    origin: [-1.45, -1.45, 0],
    ticks: 4,
    color: sepia,
    a: intro * mix(0.55, 0.85, tLift),
    main: false,
  });

  // Hand-drafted 3D paraboloid + translucent ochre watercolor separating plane
  const surfaces: Surface3DSpec[] = [];
  if (tLift > 0.02) {
    surfaces.push({
      fn: (u, v): Vec3 => [u, v, tLift * PARABOLOID_K * (u * u + v * v)],
      uRange: [-1.36, 1.36],
      vRange: [-1.36, 1.36],
      opts: {
        nu: 16,
        nv: 16,
        color: PAPER_INK.prussianWash,
        color2: PAPER_INK.irisWash,
        wireColor: PAPER_INK.prussian,
        wireSt: 0.6,
        a: tLift * 0.24,
        shadeStrength: 0.45,
        zClip: [0, 1.95],
        yMaxScreen: 795,
        opacityFn: (u, v, _z, shade) => {
          const r = Math.hypot(u, v);
          if (r > 1.42) return 0;
          return tLift * 0.24 * shade * (1 - ease((r - 1.22) / 0.2));
        },
        main: false,
      },
    });
  }
  const planeA = Math.max(tPlane, on(b, 'shortcut', 110, 60) * 0.55);
  if (planeA > 0.01) {
    surfaces.push({
      fn: (u, v): Vec3 => [u, v, HYPERPLANE_Z],
      uRange: [-1.42, 1.42],
      vRange: [-1.42, 1.42],
      opts: {
        nu: 10,
        nv: 10,
        color: PAPER_INK.ochreWash,
        color2: PAPER_INK.goldWash,
        wireColor: PAPER_INK.ochre,
        wireSt: 0.65,
        a: planeA * 0.34,
        shadeStrength: 0.28,
        yMaxScreen: 795,
        main: false,
      },
    });
  }
  if (surfaces.length > 0) {
    drawSurfaces3D(g, cam, surfaces);
  }

  // Archival ochre intersection circle + projected shadow on z=0
  if (planeA > 0.05) {
    const rCut = Math.sqrt(HYPERPLANE_Z / PARABOLOID_K);
    const ring3D: Vec3[] = [];
    const shadow3D: Vec3[] = [];
    for (let i = 0; i <= 52; i++) {
      const th = (i / 52) * Math.PI * 2;
      const cu = Math.cos(th) * rCut;
      const cv = Math.sin(th) * rCut;
      ring3D.push([cu, cv, HYPERPLANE_Z]);
      shadow3D.push([cu, cv, 0.01]);
    }
    drawCurve3D(g, cam, shadow3D, PAPER_INK.ochre, {st: 1.8, a: planeA * 0.58, dashed: true, glow: 0});
    drawCurve3D(g, cam, ring3D, PAPER_INK.ochre, {st: 3.0, a: planeA * 0.94, glow: 0, main: false});
  }

  // 28 fountain-pen Prussian O & Vermilion X points lifting cleanly off the paper grid
  const projectedPts = KERNEL_POINTS.map(([u, v, label]) => {
    const z = tLift * PARABOLOID_K * (u * u + v * v);
    const pr = cam.project([u, v, z]);
    const prBase = cam.project([u, v, 0]);
    return {label, pr, prBase};
  }).sort((a, c) => c.pr.depth - a.pr.depth);

  for (const pt of projectedPts) {
    if (!pt.pr.visible || pt.pr.y > 795 || pt.pr.y < 342) continue;
    const col = pt.label === 0 ? PAPER_INK.prussian : PAPER_INK.vermilion;
    if (tLift > 0.05 && pt.prBase.visible && pt.prBase.y <= 795) {
      g.line([pt.prBase.x, pt.prBase.y, pt.pr.x, pt.pr.y], col, 1.1, tLift * 0.35, false, false, true);
    }
    const r = mix(8.8, 6.8, clamp((pt.pr.depth - 3.8) / 2.8));
    if (pt.label === 0) {
      drawRing(g, pt.pr.x, pt.pr.y, r, col, {st: 2.6, a: intro * 0.94, glow: 0});
    } else {
      drawCross(g, pt.pr.x, pt.pr.y, r, col, {st: 2.8, a: intro * 0.94, glow: 0});
    }
  }

  const zTip = cam.project([-1.45, -1.45, 2.26]);
  if (zTip.visible && tLift > 0.25 && zTip.y >= 344 && zTip.y <= 790) {
    g.tex(`\\textcolor{${PAPER_INK.iris}}{\\phi(x)}`, zTip.x - 16, zTip.y - 10, 26, 'formula', {
      a: ease((tLift - 0.25) / 0.5),
      ink: 'fountain',
    });
  }

  // Subtle vertical hand-ruled margin separating left 3D sketch & right commutative shortcut
  g.inkLine([952, 362, 952, 782], ruleInk, {
    st: 1.2,
    a: intro * 0.55,
    t: ease(clamp((b.frame - 36) / 60)),
    wobble: 0.45,
    wetTip: false,
    seed: 727,
  });

  // --- Lower-Right Plate (x: 985..1695, y: 360..790): Hand-Inked Commutative Kernel Shortcut ---
  const leftX = 1095;
  const rightX = 1585;
  const midX = 1340;
  const botY = 612;
  const topY = 468;
  const diagA = Math.max(tLift * 0.85, tKern);

  if (diagA > 0.01) {
    const detourDim = mix(0.88, 0.45, tShort);

    // Upper dashed iris fountain-pen detour into R^\infty
    g.inkBezier([leftX + 34, botY - 40], [leftX + 54, topY + 6], [midX - 144, topY], [midX - 122, topY], PAPER_INK.iris, {
      st: 2.1,
      a: diagA * detourDim,
      t: clamp(diagA * 1.2),
      arrow: true,
      dashed: true,
      seed: 733,
      wobble: 0.9,
      wetTip: true,
    });
    g.inkBezier([midX + 122, topY], [midX + 144, topY], [rightX - 54, topY + 6], [rightX - 34, botY - 40], PAPER_INK.iris, {
      st: 2.1,
      a: diagA * detourDim,
      t: clamp(diagA * 1.2),
      arrow: true,
      dashed: true,
      seed: 739,
      wobble: 0.9,
      wetTip: true,
    });

    g.tex(`\\phi(x),\\, \\phi(z) \\in \\mathbb{R}^{\\infty}`, midX, topY - 2, 26, 'formula', {
      color: PAPER_INK.iris,
      a: diagA * detourDim,
      ink: 'fountain',
    });

    // Vermilion fountain-pen bypass mark above the detour (clean, zero text overlap!)
    if (tShort > 0.15) {
      const xA = ease((tShort - 0.15) / 0.55);
      g.inkLine([midX - 92, topY - 52, midX - 74, topY - 34], PAPER_INK.vermilion, {
        st: 2.6, a: xA * 0.92, t: xA, wobble: 0.4, wetTip: true, seed: 743,
      });
      g.inkLine([midX - 74, topY - 52, midX - 92, topY - 34], PAPER_INK.vermilion, {
        st: 2.6, a: xA * 0.92, t: xA, wobble: 0.4, wetTip: true, seed: 749,
      });
      safeText(g, 'No Expansion', midX - 58, topY - 42, 22, 'gloss', {
        color: PAPER_INK.vermilion,
        a: xA * 0.92,
        align: 'left',
        weight: 700,
      });
    }

    // Bottom-left node: low-dim input (x, z)
    g.watercolor([leftX - 30, botY - 28, 60, 56], PAPER_INK.prussianWash, {
      a: diagA * 0.42, t: clamp(diagA * 1.3), style: 'wash', seed: 751, pooling: 0.65,
    });
    drawRing(g, leftX, botY, 44, PAPER_INK.prussian, {st: 2.5, a: diagA * 0.94, glow: 0});
    g.tex(`(x, z)`, leftX, botY, 28, 'formula', {color: ink, a: diagA, ink: 'fountain'});
    safeText(g, 'Low-Dim Input', leftX, botY + 64, 21, 'gloss', {color: sepia, a: diagA * 0.88});

    // Bottom-right node: scalar inner product in R
    g.watercolor([rightX - 30, botY - 28, 60, 56], PAPER_INK.ochreWash, {
      a: diagA * 0.45, t: clamp(diagA * 1.3), style: 'wash', seed: 757, pooling: 0.65,
    });
    drawRing(g, rightX, botY, 44, PAPER_INK.ochre, {st: 2.5, a: diagA * 0.94, glow: 0});
    g.tex(`\\in \\mathbb{R}`, rightX, botY, 28, 'formula', {color: PAPER_INK.ochre, a: diagA, ink: 'fountain'});
    safeText(g, 'Inner Product', rightX, botY + 64, 21, 'gloss', {color: sepia, a: diagA * 0.9});

    // Bold burnt-ochre fountain-pen shortcut arc + organic gold watercolor underline!
    if (tShort > 0.005) {
      g.inkBezier(
        [leftX + 52, botY + 4],
        [midX - 90, botY + 42],
        [midX + 90, botY + 42],
        [rightX - 52, botY + 4],
        PAPER_INK.ochre,
        {st: 3.8, a: tShort * 0.96, t: tShort, arrow: true, seed: 761, wobble: 0.85, wetTip: true},
      );
      const kLabelA = ease((tShort - 0.2) / 0.6);
      if (kLabelA > 0.01) {
        g.watercolor([midX - 56, botY + 80, 112, 9], PAPER_INK.goldWash, {
          a: 0.88, t: kLabelA, style: 'underline', seed: 769, pooling: 0.85,
        });
        g.tex(`K(x, z)`, midX, botY + 64, 30, 'formula', {
          color: PAPER_INK.ochre,
          a: kLabelA,
          ink: 'fountain',
        });
      }
    }
  }

  // Bottom-right scholarly summary ribbon (emerald watercolor bar + wash + concise math)
  if (tPlane > 0.05) {
    const noteA = ease((tPlane - 0.05) / 0.65);
    g.watercolor([1018, 730, 7.5, 52], PAPER_INK.emerald, {
      a: 0.94, t: noteA, style: 'bar', seed: 773, pooling: 0.9,
    });
    g.watercolor([1032, 728, 616, 56], PAPER_INK.emeraldWash, {
      a: 0.56, t: noteA, style: 'wash', seed: 787, pooling: 0.6,
    });
    g.tex(
      `\\mathcal{O}(d) \\;\\equiv\\; \\langle\\, \\phi(x),\\, \\phi(z) \\,\\rangle_{\\mathbb{R}^{\\infty}}`,
      1340,
      756,
      29,
      'formula',
      {color: ink, a: noteA, ink: 'fountain'},
    );
  }
}

// ===========================================================================
// s08 · alvinn_autonomous_driving (2617f)
// ===========================================================================
function alvinnAutonomousDriving(g: Stage, b: Clock) {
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

  const steer = alvinnRoadSteer(b.frame);

  // --- Zone 1 (Left): Commanding Live Perspective Road + 10 Hz Grayscale Sensor Matrix ---
  const roadX = 100;
  const roadY = 126;
  const roadW = 435;
  const roadH = 228;
  const horizonY = roadY + 44;
  const vanishX = roadX + roadW * 0.5 + steer * 112;

  const roadPoint = (u: number): [cx: number, py: number, halfW: number] => {
    const py = mix(horizonY, roadY + roadH, u * u * 0.35 + u * 0.65);
    const halfW = mix(15, 160, u);
    const cx = roadX + roadW * 0.5 + steer * 112 * (1 - u) * (1 - u);
    return [cx, py, halfW];
  };

  g.rect([roadX, roadY, roadW, roadH], P.axis, 1.8, intro * 0.85, true);
  g.line([roadX, horizonY, roadX + roadW, horizonY], P.axis, 1.2, intro * 0.55);

  const leftPts: Point[] = [];
  const rightPts: Point[] = [];
  const roadSteps = 20;
  for (let i = 0; i <= roadSteps; i++) {
    const [cx, py, halfW] = roadPoint(i / roadSteps);
    leftPts.push([cx - halfW, py]);
    rightPts.push([cx + halfW, py]);
  }
  const roadPoly: Point[] = [...leftPts, ...[...rightPts].reverse()];
  g.poly(roadPoly, {fill: P.blue, fill2: P.cyan, a: intro, fillAlpha: 0.16, main: false});
  g.path(leftPts, P.lightCyan, 2.8, intro * 0.94, false, false, 8);
  g.path(rightPts, P.lightCyan, 2.8, intro * 0.94, false, false, 8);

  // Pure floating-point scrolling dashed center line (ZERO Math.round snap!)
  const dashPhase = (b.frame * 0.075) % 1;
  for (let d = 0; d < 5; d++) {
    const u0 = clamp((d + dashPhase) / 5);
    const u1 = clamp(u0 + 0.085);
    if (u1 <= u0 + 0.01) continue;
    const [xA, yA] = roadPoint(u0);
    const [xB, yB] = roadPoint(u1);
    g.line([xA, yA, xB, yB], P.gold, mix(1.4, 3.8, u0), intro * mix(0.25, 0.92, u0));
  }
  g.dot(vanishX, horizonY, 3.6, P.gold, intro * 0.7, false, 8);

  // Translucent zoomRibbon funneling camera view -> 10x8 sensor matrix
  const matX = 148;
  const matY = 414;
  const matW = 340;
  const matH = 204;
  g.zoomRibbon([roadX + 95, roadX + roadW - 95, roadY + roadH], [matX, matX + matW, matY], P.cyan, {
    fill2: P.blue,
    line: P.lightCyan,
    st: 1.5,
    a: intro * mix(0.45, 0.92, tCam),
    fillAlpha: 0.18,
    main: false,
  });

  // Smooth continuous grayscale brightness (ZERO hard threshold popping!)
  const gCols = 10;
  const gRows = 8;
  const cw = matW / gCols;
  const ch = matH / gRows;
  for (let r = 0; r < gRows; r++) {
    const v = r / (gRows - 1);
    const roadCenterNorm = 0.5 + steer * 0.28 * (1 - v) * (1 - v);
    const roadHalfNorm = mix(0.08, 0.38, v);
    for (let c = 0; c < gCols; c++) {
      const u = (c + 0.5) / gCols;
      const dist = Math.abs(u - roadCenterNorm);
      const onRoad = 1 - clamp((dist - roadHalfNorm * 0.72) / (roadHalfNorm * 0.45));
      const edge = Math.exp(-Math.pow((dist - roadHalfNorm) / 0.06, 2));
      const bright = clamp(0.12 + 0.48 * onRoad + 0.38 * edge);
      const bx = matX + c * cw + 2;
      const by = matY + r * ch + 2;
      g.data([bx, by, cw - 4, ch - 4], P.lightCyan, intro * mix(0.12, 0.62, bright));
      if (bright > 0.42) {
        g.data([bx, by, cw - 4, ch - 4], P.white, intro * ease((bright - 0.42) / 0.58) * 0.72);
      }
    }
  }
  g.rect([matX, matY, matW, matH], P.cyan, 2.2, intro * mix(0.65, 1, tCam), true, false, 8 * tCam);
  g.tex(`\\textcolor{${P.cyan}}{x}`, matX - 28, matY + matH * 0.5, 36, 'formula', {
    a: intro * mix(0.68, 1, tCam),
    align: 'right',
    glow: 8,
  });
  safeText(g, '10 Hz', matX + matW * 0.5, matY + matH + 30, 21, 'number', {
    color: P.lightCyan,
    a: intro * mix(0.55, 0.92, tCam),
  });

  // --- Zone 2 (Center): Tall Glowing Neural Network + Backprop Gradient Waves ---
  const layerXs = [680, 880, 1080];
  const layerCounts = [6, 5, 7];
  const netY0 = 165;
  const netY1 = 595;
  const nodePos = (layerIdx: number, nodeIdx: number): Point => {
    const n = layerCounts[layerIdx];
    const y = mix(netY0 + 18, netY1 - 18, nodeIdx / Math.max(1, n - 1));
    return [layerXs[layerIdx], y];
  };

  for (let i = 0; i < layerCounts[0]; i++) {
    const p1 = nodePos(0, i);
    const sy = mix(matY + 18, matY + matH - 18, i / (layerCounts[0] - 1));
    g.bezier([matX + matW + 6, sy], [matX + matW + 70, sy], [p1[0] - 70, p1[1]], [p1[0] - 14, p1[1]], P.cyan, {
      st: 1.8,
      a: intro * 0.56,
      glow: 4,
    });
  }

  const bpWindow = tBp * (1 - tHands);
  const netActive = intro * mix(0.45, 0.96, Math.max(tFog, tBp));

  for (let l = 0; l < 2; l++) {
    const nA = layerCounts[l];
    const nB = layerCounts[l + 1];
    for (let i = 0; i < nA; i++) {
      const pA = nodePos(l, i);
      for (let j = 0; j < nB; j++) {
        const pB = nodePos(l + 1, j);
        const targetNode = clamp((steer + 0.85) / 1.7) * (nB - 1);
        const alignBoost = l === 1 ? Math.exp(-Math.pow((j - targetNode) / 1.3, 2)) : 0.6;
        const wAlpha = mix(0.18, 0.22 + 0.56 * alignBoost, tSharp);
        g.line([pA[0], pA[1], pB[0], pB[1]], P.blue, mix(1.0, 2.4, tSharp * alignBoost), netActive * wAlpha);

        if ((i + j) % 2 === 0) {
          const fp = (b.frame * 0.016 + i * 0.19 + j * 0.27) % 1;
          g.dot(mix(pA[0], pB[0], fp), mix(pA[1], pB[1], fp), 3.0, P.cyan, netActive * 0.68 * Math.sin(fp * Math.PI), false, 6);
        }
        if (bpWindow > 0.02 && (i + j) % 2 === 1) {
          const bp = (b.frame * 0.022 + i * 0.23 + j * 0.17) % 1;
          g.dot(mix(pB[0], pA[0], bp), mix(pB[1], pA[1], bp), 4.4, P.coral, bpWindow * 0.92 * Math.sin(bp * Math.PI), false, 10);
        }
      }
    }
  }

  const layerColors = [P.cyan, P.lightCyan, P.green];
  for (let l = 0; l < 3; l++) {
    for (let i = 0; i < layerCounts[l]; i++) {
      const [nx, ny] = nodePos(l, i);
      drawGlowDot(g, nx, ny, 10.0, layerColors[l], {
        a: intro * 0.94,
        glow: 8 + 6 * bpWindow,
        main: true,
      });
    }
  }

  // --- Zone 3 (Right): Dual Steering Distribution Tracks (ONLY y/Human & y_hat/Network!) ---
  const trX = 1235;
  const trW = 580;
  const bins = 30;
  const binW = trW / bins;
  const steerNorm = clamp((steer + 0.85) / 1.7);

  const topBaseY = 338;
  const botBaseY = 576;
  g.bezier([layerXs[2] + 16, 316], [1155, 316], [1175, 286], [trX - 16, 286], P.green, {
    st: 2.0,
    a: intro * mix(0.3, 0.78, tSteer) * (1 - 0.55 * tHands),
    arrow: true,
  });
  g.bezier([layerXs[2] + 16, 460], [1155, 460], [1175, 514], [trX - 16, 514], P.cyan, {
    st: 2.5,
    a: intro * mix(0.35, 0.92, tFog),
    arrow: true,
    glow: 6 * tSharp,
  });

  // Track 1: Human Steering Label y
  const humTrackA = intro * mix(0.35, 1, Math.max(tHum, tSteer)) * mix(1, 0.34, tHands);
  g.line([trX, topBaseY, trX + trW, topBaseY], P.axis, 2, humTrackA, false, true);
  for (let k = 0; k < bins; k++) {
    const u = (k + 0.5) / bins;
    const peak = Math.exp(-Math.pow((u - steerNorm) / 0.068, 2));
    const h = 12 + peak * 124;
    g.gradRect([trX + k * binW + 2, topBaseY - h, binW - 4, h], P.white, P.green, {
      dir: 'y',
      line: P.green,
      st: 1,
      a: humTrackA * mix(0.22, 0.96, peak),
      glow: peak > 0.6 ? 10 : 0,
      main: k === 0 || k === bins - 1,
    });
  }
  g.tex(`\\textcolor{${P.green}}{y}`, trX + trW + 22, topBaseY - 64, 34, 'formula', {a: humTrackA, align: 'left'});
  safeText(g, 'Human', trX + 6, topBaseY - 146, 22, 'anchor', {
    color: P.green,
    a: humTrackA * 0.92,
    align: 'left',
  });

  // Track 2: Network Steering Output y_hat (gray fog -> sharp cyan-gold peak!)
  const netTrackA = intro * mix(0.35, 1, tFog);
  g.line([trX, botBaseY, trX + trW, botBaseY], P.axis, 2, netTrackA, false, true);
  const sigma = mix(0.58, 0.072, tSharp);
  const netCenter = mix(0.5, steerNorm, tSharp);
  const [fogLayer, sharpLayer] = crossfade(tSharp);

  for (let k = 0; k < bins; k++) {
    const u = (k + 0.5) / bins;
    const gVal = Math.exp(-Math.pow((u - netCenter) / sigma, 2));
    const fogVal = 0.28 + 0.07 * Math.sin(k * 1.7 + b.frame * 0.035);
    const val = mix(fogVal, gVal, tSharp);
    const h = 14 + val * 124;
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
        line: P.cyan,
        st: 1.1,
        a: netTrackA * mix(0.24, 0.96, val) * sharpLayer,
        glow: val > 0.6 ? 12 * sharpLayer : 0,
        main: k === 0 || k === bins - 1,
      });
    }
  }
  g.tex(`\\textcolor{${P.cyan}}{\\hat{y}}`, trX + trW + 22, botBaseY - 64, 34, 'formula', {a: netTrackA, align: 'left'});
  safeText(g, 'Network', trX + 6, botBaseY - 146, 22, 'anchor', {
    color: P.cyan,
    a: netTrackA * 0.92,
    align: 'left',
  });
  g.tex(`\\leftarrow`, trX + 16, botBaseY + 26, 24, 'formula', {color: P.gloss, a: netTrackA * 0.72});
  g.tex(`\\rightarrow`, trX + trW - 16, botBaseY + 26, 24, 'formula', {color: P.gloss, a: netTrackA * 0.72});

  // --- Minimalist Bottom Arbitrator Merge (ZERO verbose banners!) ---
  if (tArb > 0.005) {
    const lane1Y = 708;
    const lane2Y = 774;
    const arbY = 741;
    const mX = 695;
    const mW = 148;
    const arbX = 1140;
    const arbW = 172;

    g.rect([mX, lane1Y - 20, mW, 40], P.cyan, 2.0, tArb * 0.88, true, false, 6);
    safeText(g, '1-Lane', mX + mW * 0.5, lane1Y, 21, 'anchor', {color: P.cyan, a: tArb * 0.94});

    g.rect([mX, lane2Y - 20, mW, 40], P.purple, 2.0, tArb * 0.88, true, false, 6);
    safeText(g, '2-Lane', mX + mW * 0.5, lane2Y, 21, 'anchor', {color: P.purple, a: tArb * 0.94});

    g.bezier([mX + mW + 8, lane1Y], [mX + mW + 86, lane1Y], [arbX - 96, arbY - 8], [arbX - 52, arbY - 8], P.cyan, {
      st: 2.6, a: tArb * 0.86, t: tArb, arrow: true, glow: 6,
    });
    g.bezier([mX + mW + 8, lane2Y], [mX + mW + 86, lane2Y], [arbX - 96, arbY + 8], [arbX - 52, arbY + 8], P.purple, {
      st: 2.6, a: tArb * 0.86, t: tArb, arrow: true, glow: 6,
    });

    g.gradRect([arbX - 46, arbY - 28, arbW, 56], P.gold, P.orange, {
      dir: 'x', line: P.gold, st: 2.4, a: tArb * 0.24, main: true,
    });
    g.rect([arbX - 46, arbY - 28, arbW, 56], P.gold, 2.4, tArb * 0.96, true, false, 12);
    safeText(g, 'Arbitrator', arbX - 46 + arbW * 0.5, arbY, 23, 'anchor', {color: P.gold, a: tArb, weight: 700});

    g.bezier([arbX - 46 + arbW + 10, arbY], [arbX - 46 + arbW + 78, arbY], [arbX - 46 + arbW + 138, arbY], [arbX - 46 + arbW + 196, arbY], P.gold, {
      st: 3.2, a: tArb * 0.95, t: tArb, arrow: true, glow: 10,
    });
  }

  // Quiet academic credit at bottom-left
  if (tAlv > 0.05) {
    safeText(g, 'ALVINN · CMU 1989', 100, 838, 19, 'source', {
      color: P.gloss,
      a: tAlv * 0.68,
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
