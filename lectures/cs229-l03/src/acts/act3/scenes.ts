// Stanford CS229 L03 · Act 3 (Binary Classification, OLS Leverage Failure & Sigmoid) — True 3B1B v4 Pure-English Gold.
// 10 scenes (l03_21..l03_30): Zero CJK on canvas, zero bottom banners, zero idle camera jitter,
// living 2D/3D geometry + morphing g.tex formulas + museum-grade 300gsm archival cotton-paper plate on s07.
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
  drawAxes2D,
  drawCurve2D,
  drawGlowDot,
  drawRing,
  drawCross,
  off,
  on,
  onAt,
  phaseSwap,
  safeText,
} from '../../kit';
import {PAPER_INK} from '../../paper-texture';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {
  CLIFF_H,
  CLIFF_HALF,
  CLIFF_SAMPLES,
  TUMOR_FAR_POS,
  TUMOR_NEG_5,
  TUMOR_OLS_BROKEN,
  TUMOR_OLS_CLEAN,
  TUMOR_POS_4,
  arctanSquash,
  cliffProb,
  decisionBoundaryLine3D,
  logisticTumorProb,
  sigmoid,
  sigmoidPrime,
  smoothStepSquash,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Local True 3B1B v4 Vector Glyphs (100% PALETTE / PAPER_INK compliant)
// ---------------------------------------------------------------------------

function clampX(x: number): number {
  return Math.max(76, Math.min(1844, x));
}

function drawEnvelopeGlyph(
  g: Stage,
  cx: number,
  cy: number,
  w: number,
  h: number,
  color: string,
  a: number,
  alert = false,
  glow = 8,
): void {
  if (a <= 0.005) return;
  const x0 = cx - w * 0.5;
  const y0 = cy - h * 0.5;
  g.rect([x0, y0, w, h], color, 2.4, a, true, false, glow);
  g.path(
    [
      [x0, y0],
      [cx, cy + h * 0.12],
      [x0 + w, y0],
    ],
    color,
    2.2,
    a * 0.92,
    false,
    false,
    glow * 0.6,
  );
  if (alert) {
    g.line([cx, cy - h * 0.26, cx, cy + h * 0.04], P.gold, 3.2, a, false, false, false, 10);
    g.dot(cx, cy + h * 0.24, 3.2, P.gold, a, false, 10);
  }
}

function drawCellClusterGlyph(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  color: string,
  a: number,
  malignant = false,
  glow = 8,
): void {
  if (a <= 0.005) return;
  if (!malignant) {
    drawRing(g, cx, cy, r, color, {st: 2.6, a, glow, segs: 32, main: true});
    drawRing(g, cx, cy, r * 0.42, color, {st: 1.6, a: a * 0.65, glow: glow * 0.4, segs: 20});
  } else {
    const pts: Point[] = [];
    const n = 24;
    for (let i = 0; i <= n; i++) {
      const th = (i / n) * Math.PI * 2;
      const rad = r * (i % 2 === 0 ? 1.18 : 0.74);
      pts.push([cx + Math.cos(th) * rad, cy + Math.sin(th) * rad]);
    }
    g.poly(pts, {fill: color, line: color, st: 2.4, a, fillAlpha: 0.22, glow, main: true});
    drawGlowDot(g, cx, cy, r * 0.26, color, {a, glow: 12});
  }
}

function drawPlusGlyph(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  color: string,
  a: number,
  st = 3.2,
  glow = 8,
): void {
  if (a <= 0.005) return;
  g.line([cx - r, cy, cx + r, cy], color, st, a, false, false, false, glow);
  g.line([cx, cy - r, cx, cy + r], color, st, a, false, false, false, glow);
}

function drawMinusGlyph(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  color: string,
  a: number,
  st = 3.2,
  glow = 8,
): void {
  if (a <= 0.005) return;
  g.line([cx - r, cy, cx + r, cy], color, st, a, false, false, false, glow);
}

function drawMiniGaussian(
  g: Stage,
  cx: number,
  baseY: number,
  halfW: number,
  height: number,
  color: string,
  a: number,
): void {
  if (a <= 0.005) return;
  const pts: Point[] = [];
  const steps = 28;
  for (let i = 0; i <= steps; i++) {
    const u = -2.6 + (5.2 * i) / steps;
    const x = cx + (u / 2.6) * halfW;
    const y = baseY - height * Math.exp(-0.5 * u * u);
    pts.push([x, y]);
  }
  g.path(pts, color, 2.0, a * 0.85, false, false, 6);
}

// ===========================================================================
// s01 · l03_21_framework_to_classification
// Horizontal dual-track probability modeling pipeline: Continuous -> Discrete
// ===========================================================================
function frameworkToClassification(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tTwo = on(b, 'twoSteps', 42);
  const tProb = on(b, 'probModel', 46);
  const tMle = on(b, 'mleStep', 44);
  const tGauss = on(b, 'gaussianTrack', 46);
  const tOls = on(b, 'olsBox', 44);
  const tBeam = on(b, 'transferBeam', 56);
  const tBin = on(b, 'binaryTrack', 46);

  // Top unified formula representing the universal 2-step probabilistic blueprint (y = 96)
  if (tProb > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{p(y \\mid x;\\,\\theta)} \\;\\xrightarrow{\\;\\textcolor{${P.gold}}{\\text{MLE}}\\;}\\; \\max_{\\textcolor{${P.gold}}{\\theta}}\\,\\textcolor{${P.purple}}{\\ell(\\theta)}`, 960, 96, 46, 'formula', {a: tProb, write: on(b, 'probModel', 46), glow: 8 * tMle});
  }

  // Three horizontal milestone columns spanning x = 165..1755
  const col1X = 335;
  const col2X = 945;
  const col3X = 1565;

  // Ultra-sparse 1-word column guides (y = 196)
  const colGuideA = Math.max(intro * 0.42, tTwo) * 0.9;
  safeText(g, 'Target', col1X, 196, 23, 'gloss', {color: P.gloss, a: colGuideA});
  safeText(g, 'Assumption', col2X, 196, 23, 'anchor', {color: P.gold, a: Math.max(colGuideA * 0.65, tProb)});
  safeText(g, 'MLE', col3X, 196, 23, 'anchor', {color: P.purple, a: Math.max(colGuideA * 0.65, tMle)});

  // --- UPPER TRACK (y = 338): Continuous Regression (dims gracefully when transferring) ---
  const upY = 338;
  const upA = intro * mix(1.0, 0.32, tBeam * 0.88);
  const boxH = 122;

  // Track 1 Node 1: y in R + continuous number line glyph
  g.gradRect([col1X - 165, upY - boxH * 0.5, 330, boxH], P.blue, P.cyan, {
    dir: 'x',
    line: P.lightCyan,
    st: 1.8,
    a: upA * 0.34,
    main: true,
  });
  g.rect([col1X - 165, upY - boxH * 0.5, 330, boxH], P.lightCyan, 1.8, upA * 0.85, true);
  g.tex(`y \\in \\mathbb{R}`, col1X, upY - 16, 36, 'formula', {color: P.white, a: upA});
  g.line([col1X - 96, upY + 28, col1X + 96, upY + 28], P.lightCyan, 2.0, upA * 0.85, true);
  safeText(g, 'Continuous', col1X, upY + 46, 20, 'gloss', {color: P.lightCyan, a: upA * 0.92});

  // Flow arrow 1 -> 2 (upper)
  const arr1A = upA * Math.max(0.35, tGauss);
  g.line([col1X + 178, upY, col2X - 216, upY], P.lightCyan, 2.6, arr1A, true, true, false, 6);

  // Track 1 Node 2: Gaussian Assumption + mini bell curve
  const gNodeA = upA * Math.max(0.45, tGauss);
  g.gradRect([col2X - 202, upY - boxH * 0.5, 404, boxH], P.purple, P.blue, {
    dir: 'x',
    line: P.purple,
    st: 1.8,
    a: gNodeA * 0.30,
    main: true,
  });
  g.rect([col2X - 202, upY - boxH * 0.5, 404, boxH], P.purple, 1.8, gNodeA * 0.85, true);
  drawMiniGaussian(g, col2X, upY + 34, 86, 26, P.purple, gNodeA * 0.72);
  g.tex(`\\varepsilon^{(i)} \\sim \\mathcal{N}(0,\\,\\sigma^2)`, col2X, upY - 16, 31, 'formula', {
    color: P.white,
    a: gNodeA,
  });
  safeText(g, 'Gaussian', col2X, upY + 46, 20, 'gloss', {color: P.gloss, a: gNodeA * 0.92});

  // Flow arrow 2 -> 3 (upper)
  const arr2A = upA * Math.max(0.35, tOls);
  g.line([col2X + 216, upY, col3X - 192, upY], P.purple, 2.6, arr2A, true, true, false, 6);

  // Track 1 Node 3: Least Squares
  const lsA = upA * Math.max(0.38, tOls);
  g.gradRect([col3X - 180, upY - boxH * 0.5, 360, boxH], P.green, P.cyan, {
    dir: 'x',
    line: P.green,
    st: 1.8,
    a: lsA * 0.28,
    main: true,
  });
  g.rect([col3X - 180, upY - boxH * 0.5, 360, boxH], P.green, 1.8, lsA * 0.85, true);
  g.tex(`\\min_\\theta \\sum (h_\\theta(x)-y)^2`, col3X, upY - 14, 25, 'formula', {color: P.white, a: lsA});
  safeText(g, 'Least Squares', col3X, upY + 42, 20, 'gloss', {color: P.green, a: lsA * 0.92});

  // --- GOLDEN METHODOLOGY TRANSFER RIBBONS (y = 408..618) ---
  const loY = 688;
  if (tBeam > 0.005) {
    g.zoomRibbon([col2X - 138, col2X + 138, upY + 68], [col2X - 168, col2X + 168, loY - 68], P.gold, {
      fill2: P.cyan,
      line: P.gold,
      st: 2.2,
      a: tBeam * 0.88,
      fillAlpha: 0.24,
      t: tBeam,
      glow: 12,
      main: true,
    });
    g.zoomRibbon([col3X - 122, col3X + 122, upY + 68], [col3X - 152, col3X + 152, loY - 68], P.gold, {
      fill2: P.green,
      line: P.gold,
      st: 2.2,
      a: tBeam * 0.88,
      fillAlpha: 0.24,
      t: tBeam,
      glow: 12,
      main: true,
    });
    safeText(g, 'Same Blueprint', 1255, (upY + loY) * 0.5, 23, 'anchor', {
      color: P.gold,
      a: tBeam * 0.96,
      weight: 700,
    });
  }

  // --- LOWER TRACK (y = 688): Discrete Binary Classification -> Logistic Regression ---
  const loBaseA = Math.max(intro * 0.16, tBeam * 0.55, tBin);
  const loHiA = Math.max(tBeam * 0.45, tBin);

  // Track 2 Node 1: y in {0, 1} + discrete class markers
  g.gradRect([col1X - 165, loY - boxH * 0.5, 330, boxH], P.coral, P.green, {
    dir: 'x',
    line: P.cyan,
    st: 2.2,
    a: loBaseA * 0.22,
    glow: 10 * tBin,
    main: true,
  });
  g.rect([col1X - 165, loY - boxH * 0.5, 330, boxH], P.cyan, 2.4, loBaseA * 0.95, true, false, 10 * tBin);
  g.tex(`y \\in \\{\\textcolor{${P.coral}}{0},\\; \\textcolor{${P.green}}{1}\\}`, col1X, loY - 16, 36, 'formula', {
    a: loBaseA,
    write: tBin > 0.01 ? on(b, 'binaryTrack', 44) : 1,
    glow: 8 * tBin,
  });
  drawRing(g, col1X - 66, loY + 34, 7.5, P.coral, {st: 2.4, a: loBaseA * 0.9, glow: 6 * tBin});
  drawGlowDot(g, col1X + 66, loY + 34, 7.5, P.green, {a: loBaseA * 0.95, glow: 8 * tBin});
  safeText(g, 'Discrete', col1X, loY + 34, 20, 'anchor', {color: P.cyan, a: loBaseA * 0.96});

  // Flow arrow 1 -> 2 (lower)
  g.line([col1X + 178, loY, col2X - 216, loY], P.cyan, 3.0, loHiA, true, true, false, 10 * tBin);

  // Track 2 Node 2: New Probability Assumption
  g.gradRect([col2X - 202, loY - boxH * 0.5, 404, boxH], P.cyan, P.purple, {
    dir: 'x',
    line: P.gold,
    st: 2.2,
    a: loHiA * 0.30,
    glow: 10 * tBin,
    main: true,
  });
  g.rect([col2X - 202, loY - boxH * 0.5, 404, boxH], P.gold, 2.2, loHiA * 0.95, true, false, 10 * tBin);
  g.tex(`p(\\textcolor{${P.green}}{y} \\mid \\textcolor{${P.cyan}}{x};\\,\\textcolor{${P.gold}}{\\theta}) = \\,?`, col2X, loY - 16, 34, 'formula', {
    a: loHiA,
    glow: 6 * tBin,
  });
  safeText(g, 'New Model', col2X, loY + 38, 20, 'anchor', {color: P.gold, a: loHiA * 0.96});

  // Flow arrow 2 -> 3 (lower)
  g.line([col2X + 216, loY, col3X - 192, loY], P.gold, 3.0, loHiA, true, true, false, 10 * tBin);

  // Track 2 Node 3: Logistic Regression
  g.gradRect([col3X - 180, loY - boxH * 0.5, 360, boxH], P.cyan, P.green, {
    dir: 'x',
    line: P.green,
    st: 2.4,
    a: loHiA * 0.34,
    glow: 12 * tBin,
    main: true,
  });
  g.rect([col3X - 180, loY - boxH * 0.5, 360, boxH], P.green, 2.4, loHiA * 0.98, true, false, 12 * tBin);
  g.tex(`\\textcolor{${P.cyan}}{h_\\theta(x) = g(\\theta^T x)}`, col3X, loY - 16, 30, 'formula', {
    a: loHiA,
    glow: 8 * tBin,
  });
  safeText(g, 'Logistic Regression', col3X, loY + 38, 20, 'anchor', {
    color: P.green,
    a: loHiA * 0.98,
    weight: 700,
  });
}

// ===========================================================================
// s02 · l03_22_binary_classes_examples
// Borderless twin horizontal tracks for y = 0 (-) and y = 1 (+) + Email & Tumor examples
// ===========================================================================
function binaryClassesExamples(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tSet = on(b, 'binarySet', 44);
  const tNeg = on(b, 'negClass', 42);
  const tPos = on(b, 'posClass', 42);
  const tSamp = on(b, 'sampleLabel', 42);
  const tSpam = on(b, 'spamEx', 46);
  const tTumor = on(b, 'tumorEx', 46);

  // Top centered unified equation (y = 104) with strict phaseSwap
  const setA = Math.max(intro * 0.45, tSet);
  const [setOut, sampIn] = phaseSwap(tSamp);
  if (setOut > 0.005) {
    g.tex(`y \\in \\{\\,\\textcolor{${P.coral}}{0},\\; \\textcolor{${P.green}}{1}\\,\\}`, 960, 104, 54, 'formula', {
      a: setA * setOut,
      write: on(b, 'binarySet', 44),
      glow: 10,
    });
  }
  if (sampIn > 0.005) {
    g.tex(`\\textcolor{${P.white}}{y^{(i)}} \\in \\{\\,\\textcolor{${P.coral}}{0\\,(-)},\\; \\textcolor{${P.green}}{1\\,(+)}\\,\\}`, 960, 104, 52, 'formula', {
      a: sampIn,
      write: 1,
      glow: 10,
    });
  }

  // Twin borderless horizontal tracks spanning y = 370 (0 / -) and y = 655 (1 / +)
  const yNeg = 370;
  const yPos = 655;
  const xStart = 200;
  const xEnd = 1720;

  // --- Negative Track (y = 370): 0 (-) ---
  const negA = Math.max(intro * 0.35, tNeg);
  g.line([xStart + 148, yNeg, xEnd, yNeg], P.coral, 2.4, negA * 0.50, false, true);
  drawRing(g, xStart + 60, yNeg, 46, P.coral, {st: 3.8, a: negA, glow: 12, main: true});
  g.tex(`\\textcolor{${P.coral}}{0}`, xStart + 60, yNeg, 42, 'formula', {a: negA});
  drawMinusGlyph(g, xStart + 122, yNeg - 30, 13, P.coral, negA * 0.92, 3.2, 8);
  safeText(g, 'Negative', xStart + 225, yNeg - 36, 26, 'anchor', {
    color: P.coral,
    a: negA,
    align: 'left',
    weight: 700,
  });

  // --- Positive Track (y = 655): 1 (+) ---
  const posA = Math.max(intro * 0.35, tPos);
  g.line([xStart + 148, yPos, xEnd, yPos], P.green, 2.4, posA * 0.54, false, true);
  g.dot(xStart + 60, yPos, 46, P.green, posA * 0.24, true, 14);
  drawRing(g, xStart + 60, yPos, 46, P.green, {st: 3.8, a: posA, glow: 14, main: true});
  g.tex(`\\textcolor{${P.green}}{1}`, xStart + 60, yPos, 42, 'formula', {a: posA});
  drawPlusGlyph(g, xStart + 122, yPos - 30, 13, P.green, posA * 0.95, 3.2, 10);
  safeText(g, 'Positive', xStart + 225, yPos - 36, 26, 'anchor', {
    color: P.green,
    a: posA,
    align: 'left',
    weight: 700,
  });

  // Subtle vertical dividers organizing the two real-world columns
  const xSpam = 975;
  const xTumor = 1485;
  if (tSpam > 0.01) {
    g.line([725, 228, 725, 785], P.axis, 1.4, tSpam * 0.45, false, false, true);
    safeText(g, 'Email Spam', xSpam, 232, 25, 'anchor', {color: P.cyan, a: tSpam, weight: 700});
    // Normal email on y = 0 track
    drawEnvelopeGlyph(g, xSpam - 68, yNeg, 80, 52, P.coral, tSpam, false, 8);
    safeText(g, 'Non-Spam', xSpam + 64, yNeg - 34, 24, 'anchor', {color: P.white, a: tSpam});
    // Spam email on y = 1 track
    drawEnvelopeGlyph(g, xSpam - 68, yPos, 80, 52, P.green, tSpam, true, 12);
    safeText(g, 'Spam', xSpam + 64, yPos - 34, 24, 'anchor', {color: P.green, a: tSpam, weight: 700});
  }

  if (tTumor > 0.01) {
    g.line([1235, 228, 1235, 785], P.axis, 1.4, tTumor * 0.45, false, false, true);
    safeText(g, 'Tumor Diagnosis', xTumor, 232, 25, 'anchor', {color: P.gold, a: tTumor, weight: 700});
    // Benign tumor on y = 0 track
    drawCellClusterGlyph(g, xTumor - 68, yNeg, 31, P.coral, tTumor, false, 8);
    safeText(g, 'Benign', xTumor + 64, yNeg - 34, 24, 'anchor', {color: P.white, a: tTumor});
    // Malignant tumor on y = 1 track
    drawCellClusterGlyph(g, xTumor - 68, yPos, 31, P.green, tTumor, true, 12);
    safeText(g, 'Malignant', xTumor + 64, yPos - 34, 24, 'anchor', {color: P.green, a: tTumor, weight: 700});
  }
}

// ===========================================================================
// s03 · l03_23_tempting_linear_threshold
// Compact 2D scatter + clean OLS line + 0.5 golden threshold -> seemingly clean split
// ===========================================================================
const S03_AX = createAxes2D({
  x0: 235,
  y0: 755,
  x1: 1685,
  y1: 185,
  xRange: [0, 6.2],
  yRange: [-0.12, 1.18],
});

function temptingLinearThreshold(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tPts = on(b, 'scatter', 40);
  const tOls = on(b, 'olsLine', 56);
  const tThr = on(b, 'thresh05', 46);
  const tReg = on(b, 'predRegions', 46);
  const tSplit = on(b, 'splitPoint', 44);

  // Top floating unified decision rule (y = 88)
  if (tThr > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{h_\\theta(x) = \\theta^T x} \\;\\ge\\; \\textcolor{${P.gold}}{0.5} \\;\\Longrightarrow\\; \\hat{y} = \\textcolor{${P.green}}{1}`, 960, 88, 42, 'formula', {a: tThr, write: on(b, 'thresh05', 44), glow: 8 * tSplit});
  }

  // 2D coordinate axes (y = 0, 0.5, 1)
  drawAxes2D(g, S03_AX, {
    a: intro,
    xTicks: [1, 2, 3, 4, 5, 6],
    yTicks: [0, 0.5, 1],
    yFmt: (v) => (v === 0.5 ? '0.5' : String(v)),
    gridAlpha: 0.12,
    main: true,
  });
  g.tex(`\\textcolor{${P.cyan}}{x}`, S03_AX.x1 + 42, S03_AX.y0, 32, 'formula', {a: intro});
  safeText(g, 'Tumor Size', S03_AX.x1 - 58, S03_AX.y0 + 56, 21, 'gloss', {color: P.gloss, a: intro * 0.88});
  g.tex(`\\textcolor{${P.green}}{y}`, S03_AX.x0 - 22, S03_AX.y1 - 36, 32, 'formula', {a: intro});

  // Subtle horizontal tracks at y = 0 and y = 1
  const sy0 = S03_AX.py(0);
  const sy1 = S03_AX.py(1);
  const syHalf = S03_AX.py(0.5);
  g.line([S03_AX.x0, sy0, S03_AX.x1, sy0], P.coral, 1.3, intro * 0.25, false, false, true);
  g.line([S03_AX.x0, sy1, S03_AX.x1, sy1], P.green, 1.3, intro * 0.25, false, false, true);

  // Soft prediction bands when predRegions enters
  const xStar = TUMOR_OLS_CLEAN.thresholdX; // 3.07
  const sxStar = S03_AX.px(xStar);
  if (tReg > 0.005) {
    g.poly(
      [
        [S03_AX.x0 + 2, sy0],
        [sxStar, sy0],
        [sxStar, syHalf],
        [S03_AX.x0 + 2, syHalf],
      ],
      {fill: P.coral, a: tReg * 0.11, fillAlpha: 1, main: false},
    );
    g.poly(
      [
        [sxStar, syHalf],
        [S03_AX.x1, syHalf],
        [S03_AX.x1, sy1],
        [sxStar, sy1],
      ],
      {fill: P.green, a: tReg * 0.11, fillAlpha: 1, main: false},
    );
    g.tex(`\\hat{y} = \\textcolor{${P.coral}}{0}`, mix(S03_AX.x0, sxStar, 0.48), mix(sy0, syHalf, 0.48), 32, 'formula', {
      a: tReg * 0.92,
    });
    g.tex(`\\hat{y} = \\textcolor{${P.green}}{1}`, mix(sxStar, S03_AX.x1, 0.56), mix(syHalf, sy1, 0.52), 32, 'formula', {
      a: tReg * 0.92,
    });
  }

  // Exact OLS fitted line (TUMOR_OLS_CLEAN)
  if (tOls > 0.005) {
    drawCurve2D(g, S03_AX, TUMOR_OLS_CLEAN.evalAt, {
      color: P.cyan,
      st: 4.0,
      a: tOls,
      t: tOls,
      glow: 12,
      xMin: 1.08,
      xMax: 5.05,
      main: true,
    });
    const lx = S03_AX.px(4.92);
    const ly = S03_AX.py(TUMOR_OLS_CLEAN.evalAt(4.92));
    g.tex(`\\textcolor{${P.cyan}}{h_\\theta(x)}`, lx + 42, ly - 8, 30, 'formula', {a: tOls * 0.95, align: 'left'});
  }

  // Golden horizontal threshold line y = 0.5
  if (tThr > 0.005) {
    const xEndThr = mix(S03_AX.x0, S03_AX.x1, tThr);
    g.line([S03_AX.x0, syHalf, xEndThr, syHalf], P.gold, 2.8, tThr * 0.92, false, true, true, 10);
    safeText(g, 'Threshold 0.5', S03_AX.x1 - 74, syHalf - 26, 21, 'anchor', {color: P.gold, a: tThr * 0.95});
  }

  // Vertical decision split dropping from (x*, 0.5) to x-axis
  if (tSplit > 0.005) {
    const curY = mix(syHalf, S03_AX.y0, tSplit);
    g.line([sxStar, syHalf, sxStar, curY], P.green, 3.4, tSplit, false, true, false, 12);
    drawRing(g, sxStar, syHalf, 13, P.gold, {st: 2.8, a: tSplit, glow: 14});
    g.dot(sxStar, syHalf, 5.4, P.white, tSplit, false, 8);
    g.tex(`x^* = ${xStar.toFixed(2)}`, sxStar + 20, S03_AX.y0 - 38, 26, 'formula', {
      color: P.green,
      a: tSplit,
      align: 'left',
      glow: 8,
    });
  }

  // Data points: 5 coral negative (y=0) + 4 green positive (y=1)
  const ptBaseA = Math.max(intro * 0.45, tPts);
  TUMOR_NEG_5.forEach(([xv, yv], idx) => {
    const pa = clamp(ptBaseA * 1.4 - idx * 0.08);
    drawRing(g, S03_AX.px(xv), S03_AX.py(yv), 12, P.coral, {st: 3.4, a: pa, glow: 10, main: true});
  });
  TUMOR_POS_4.forEach(([xv, yv], idx) => {
    const pa = clamp(ptBaseA * 1.4 - idx * 0.08);
    drawGlowDot(g, S03_AX.px(xv), S03_AX.py(yv), 11, P.green, {a: pa, glow: 12, main: true});
  });
}

// ===========================================================================
// s04 · l03_24_single_point_breaks_ols
// Smoothly widens x-axis -> Far-right positive malignant point acts as a giant lever ->
// Drags OLS line flat -> Sweeps 2 true malignant points into coral false-negative zone!
// ===========================================================================
function singlePointBreaksOls(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tWiden = on(b, 'widenAxis', 96);
  const tFar = on(b, 'farPoint', 48);
  const tValid = on(b, 'stillValid', 42);
  const tPull = on(b, 'residualPull', 56);
  const tTilt = on(b, 'leverTilt', 92);
  const tShift = on(b, 'shiftBound', 64);
  const tFalse = on(b, 'falseNeg', 52);

  // Smooth floating-point x-range expansion: [0, 6.2] -> [0, 18.2]
  const curXMax = mix(6.2, 18.2, tWiden);
  const ax = createAxes2D({
    x0: 195,
    y0: 755,
    x1: 1725,
    y1: 185,
    xRange: [0, curXMax],
    yRange: [-0.15, 1.24],
  });

  // Top floating unified equation using strict mutually exclusive phaseSwap (y = 86)
  const [eqOldA, eqNewA] = phaseSwap(tShift);
  if (eqOldA > 0.005) {
    g.tex(`\\min_{\\theta}\\;\\frac{1}{2}\\sum_{i=1}^{m}\\bigl(\\textcolor{${P.cyan}}{\\theta^T x^{(i)}} - y^{(i)}\\bigr)^2`, 960, 86, 40, 'formula', {a: intro * eqOldA, write: onAt(b, 16, 42)});
  }
  if (eqNewA > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{x^*_0 = ${TUMOR_OLS_CLEAN.thresholdX.toFixed(2)}} \\;\\longrightarrow\\; \\textcolor{${P.green}}{x^*_1 = ${TUMOR_OLS_BROKEN.thresholdX.toFixed(2)}} \\quad (\\textcolor{${P.coral}}{2\\text{ False Negatives}})`, 960, 86, 40, 'formula', {a: eqNewA, write: 1, glow: 10 * tFalse});
  }

  // Axes & dynamic floating-point ticks
  drawAxes2D(g, ax, {
    a: intro,
    xTicks: [2, 4, 6],
    yTicks: [0, 0.5, 1],
    yFmt: (v) => (v === 0.5 ? '0.5' : String(v)),
    gridAlpha: 0.11,
    main: true,
  });
  for (const xt of [8, 10, 12, 14, 16, 18]) {
    const tickA = intro * ease((curXMax - xt + 0.5) / 1.4);
    if (tickA > 0.02 && xt <= curXMax) {
      const sx = ax.px(xt);
      g.line([sx, ax.y0 - 5, sx, ax.y0 + 6], P.gloss, 1.8, tickA * 0.85);
      g.text(String(xt), sx, ax.y0 + 27, 21, 'number', {color: P.gloss, a: tickA * 0.9});
    }
  }
  g.tex(`\\textcolor{${P.cyan}}{x}`, ax.x1 + 40, ax.y0, 32, 'formula', {a: intro});
  g.tex(`\\textcolor{${P.green}}{y}`, ax.x0 - 22, ax.y1 - 36, 32, 'formula', {a: intro});

  const sy0 = ax.py(0);
  const sy1 = ax.py(1);
  const syHalf = ax.py(0.5);
  g.line([ax.x0, syHalf, ax.x1, syHalf], P.gold, 2.4, intro * 0.85, false, true, true, 8);
  safeText(g, '0.5', ax.x1 - 34, syHalf - 26, 21, 'anchor', {color: P.gold, a: intro * 0.9});

  // --- Shaded False-Negative Misclassification Corridor [x0*, x1*] ---
  const xOld = TUMOR_OLS_CLEAN.thresholdX;
  const xNew = TUMOR_OLS_BROKEN.thresholdX;
  const xCur = mix(xOld, xNew, tShift);
  const sxOld = ax.px(xOld);
  const sxCur = ax.px(xCur);

  if (tShift > 0.02) {
    g.poly(
      [
        [sxOld, sy0],
        [sxCur, sy0],
        [sxCur, sy1],
        [sxOld, sy1],
      ],
      {fill: P.coral, a: tShift * 0.16, fillAlpha: 1, main: false},
    );
  }

  // --- Residual Leverage Pull Mechanism on Far-Right Point (16.8, 1) ---
  const [fx, fy] = TUMOR_FAR_POS;
  const pfx = ax.px(fx);
  const pfy = ax.py(fy);

  const curSlope = mix(TUMOR_OLS_CLEAN.slope, TUMOR_OLS_BROKEN.slope, tTilt);
  const curInter = mix(TUMOR_OLS_CLEAN.intercept, TUMOR_OLS_BROKEN.intercept, tTilt);
  const curEval = (x: number) => curInter + curSlope * x;

  if (tPull > 0.01) {
    const lineAtFar = curEval(fx);
    const clampedTopY = Math.max(ax.y1 + 8, ax.py(lineAtFar));
    const pullA = tPull * mix(1.0, 0.58, tFalse);
    if (pfy - clampedTopY > 14) {
      g.line([pfx, clampedTopY, pfx, pfy - 18], P.coral, 3.6, pullA, true, true, false, 14);
      safeText(g, 'Leverage', pfx - 26, clampedTopY + 28, 22, 'anchor', {
        color: P.coral,
        a: pullA * mix(0.95, 0.88, tShift),
        align: 'right',
        weight: 700,
      });
    }
  }

  // --- Original Clean OLS Line (smooth crossfade to dashed ghost, ZERO 1-frame snap) + Dragged Green OLS Line ---
  const [oldLineA, newLineA] = crossfade(tTilt);
  if (oldLineA > 0.005) {
    drawCurve2D(g, ax, TUMOR_OLS_CLEAN.evalAt, {
      color: P.cyan,
      st: 3.6,
      a: intro * oldLineA,
      glow: 10 * oldLineA,
      dashed: false,
      xMin: 1.0,
      xMax: Math.min(curXMax, 5.2),
      main: true,
    });
  }
  if (newLineA > 0.005) {
    drawCurve2D(g, ax, TUMOR_OLS_CLEAN.evalAt, {
      color: P.cyan,
      st: 2.6,
      a: intro * 0.34 * newLineA,
      glow: 0,
      dashed: true,
      xMin: 1.0,
      xMax: Math.min(curXMax, 5.2),
      main: false,
    });
  }

  // Live morphing OLS line transitioning smoothly from cyan -> green
  if (tTilt > 0.005) {
    drawCurve2D(g, ax, curEval, {
      color: P.cyan,
      st: 3.8,
      a: oldLineA * 0.9,
      glow: 8 * oldLineA,
      xMin: 0.4,
      xMax: 17.5,
      main: true,
    });
    drawCurve2D(g, ax, curEval, {
      color: P.green,
      st: 4.2,
      a: newLineA,
      glow: 14 * newLineA,
      xMin: 0.4,
      xMax: 17.5,
      main: true,
    });
    const lblX = ax.px(11.2);
    const lblY = ax.py(curEval(11.2));
    safeText(g, 'Flattened OLS', lblX, lblY + 42, 22, 'anchor', {
      color: P.green,
      a: newLineA * 0.96,
      weight: 700,
    });
  }

  // Original boundary marker & gliding new boundary
  g.line([sxOld, syHalf, sxOld, ax.y0], P.cyan, 2.2, intro * mix(0.92, 0.42, tShift), false, false, true);
  if (tShift > 0.01) {
    g.line([sxCur, syHalf, sxCur, ax.y0], P.coral, 3.6, tShift, false, true, false, 14);
    drawRing(g, sxCur, syHalf, 12, P.gold, {st: 2.8, a: tShift, glow: 14});
    g.dot(sxCur, syHalf, 5, P.white, tShift);
    if (sxCur - sxOld > 18) {
      g.line([sxOld + 6, syHalf + 52, sxCur - 6, syHalf + 52], P.coral, 3.0, tShift, true, false, false, 10);
      safeText(g, 'Shift', sxCur + 20, syHalf + 52, 22, 'anchor', {
        color: P.coral,
        a: tShift,
        align: 'left',
        weight: 700,
      });
    }
  } else {
    drawRing(g, sxOld, syHalf, 11, P.gold, {st: 2.6, a: intro, glow: 10});
  }

  // --- All 9 Original Tumor Points + Far-Right Malignant Point ---
  for (const [xv, yv] of TUMOR_NEG_5) {
    drawRing(g, ax.px(xv), ax.py(yv), 11, P.coral, {st: 3.2, a: intro, glow: 8, main: true});
  }
  for (const [xv, yv] of TUMOR_POS_4) {
    const px = ax.px(xv);
    const py = ax.py(yv);
    const isMis = xv < xNew;
    drawGlowDot(g, px, py, 10, P.green, {a: intro, glow: 10, main: true});
    if (isMis && tFalse > 0.01) {
      drawRing(g, px, py, 20, P.coral, {st: 2.8, a: tFalse, glow: 14});
      drawCross(g, px, py - 34, 11, P.coral, {st: 3.4, a: tFalse, glow: 12});
    }
  }
  if (tFalse > 0.01) {
    const midMisX = ax.px(3.6);
    safeText(g, 'False Negatives', midMisX + 18, sy1 - 72, 23, 'anchor', {
      color: P.coral,
      a: tFalse,
      weight: 700,
    });
  }

  // Far-right legitimate malignant point (16.8, 1) — smooth entrance halo, rock-steady settled state (0 shimmer)
  if (tFar > 0.01) {
    const haloR = mix(34, 22, tFar);
    drawRing(g, pfx, pfy, haloR, P.green, {st: 2.6, a: tFar * 0.85, glow: 16});
    drawGlowDot(g, pfx, pfy, 12.5, P.green, {a: tFar, glow: 18, main: true});
    g.tex(`y = \\textcolor{${P.green}}{1}`, pfx + 10, pfy + 46, 26, 'formula', {
      color: P.white,
      a: tFar,
      align: 'right',
    });
    if (tValid > 0.01) {
      safeText(g, 'Malignant', pfx + 10, pfy + 82, 21, 'gloss', {
        color: P.lightCyan,
        a: tValid * 0.92,
        align: 'right',
      });
    }
  }
}

// ===========================================================================
// s05 · l03_25_unbounded_output_absurdity
// Extended y-range [-0.75, 2.65] showing OLS shooting to -0.4 and 2.3 -> Golden rails lock [0, 1]
// ===========================================================================
const S05_AX = createAxes2D({
  x0: 235,
  y0: 785,
  x1: 1685,
  y1: 170,
  xRange: [-0.4, 9.2],
  yRange: [-0.75, 2.65],
});

function unboundedOutputAbsurdity(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tBand = on(b, 'validBand', 44);
  const tExt = on(b, 'extendLine', 58);
  const tNeg = on(b, 'negOut', 46);
  const tPos = on(b, 'posOut', 46);
  const tRails = on(b, 'lockRails', 56);
  const tEq = on(b, 'boundEq', 46);

  // Top centered target constraint formula (y = 84) using strict phaseSwap (ZERO 1-frame snap)
  const [unbA, bndA] = phaseSwap(tEq);
  if (unbA > 0.005) {
    g.tex(`h_\\theta(x) = \\textcolor{${P.cyan}}{\\theta^T x} \\;\\in\\; (-\\infty,\\, +\\infty)`, 960, 84, 40, 'formula', {
      a: intro * unbA * 0.92,
      write: onAt(b, 14, 42),
    });
  }
  if (bndA > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{0} \\;\\le\\; \\textcolor{${P.cyan}}{h_\\theta(x)} \\;\\le\\; \\textcolor{${P.gold}}{1} \\qquad\\Longleftrightarrow\\qquad \\textcolor{${P.cyan}}{h_\\theta(x)} \\in [\\textcolor{${P.gold}}{0},\\, \\textcolor{${P.gold}}{1}]`, 960, 84, 42, 'formula', {a: bndA, write: 1, glow: 12});
  }

  // Danger zones (y > 1 and y < 0) & Valid [0, 1] corridor
  const sy0 = S05_AX.py(0);
  const sy1 = S05_AX.py(1);
  const dangerA = Math.max(tNeg * 0.85, tPos) * mix(1.0, 0.42, tRails);
  if (dangerA > 0.005) {
    g.poly(
      [
        [S05_AX.x0 + 2, S05_AX.y1],
        [S05_AX.x1, S05_AX.y1],
        [S05_AX.x1, sy1],
        [S05_AX.x0 + 2, sy1],
      ],
      {fill: P.coral, a: dangerA * 0.13, fillAlpha: 1, main: false},
    );
    g.poly(
      [
        [S05_AX.x0 + 2, sy0],
        [S05_AX.x1, sy0],
        [S05_AX.x1, S05_AX.y0],
        [S05_AX.x0 + 2, S05_AX.y0],
      ],
      {fill: P.coral, a: dangerA * 0.13, fillAlpha: 1, main: false},
    );
  }

  // Valid [0, 1] Probability Corridor
  const bandA = Math.max(intro * 0.25, tBand, tRails);
  g.poly(
    [
      [S05_AX.x0 + 2, sy1],
      [S05_AX.x1, sy1],
      [S05_AX.x1, sy0],
      [S05_AX.x0 + 2, sy0],
    ],
    {fill: P.green, a: bandA * mix(0.08, 0.16, tRails), fillAlpha: 1, main: false},
  );

  // Coordinate Axes
  drawAxes2D(g, S05_AX, {
    a: intro,
    xTicks: [0, 2, 4, 6, 8],
    yTicks: [-0.5, 0, 0.5, 1, 1.5, 2, 2.5],
    yFmt: (v) => (Number.isInteger(v) ? String(v) : v.toFixed(1)),
    gridAlpha: 0.11,
    main: true,
  });
  g.tex(`x`, S05_AX.x1 + 38, S05_AX.y0, 30, 'formula', {color: P.cyan, a: intro});
  g.tex(`h_\\theta(x)`, S05_AX.x0 - 16, S05_AX.y1 - 32, 30, 'formula', {color: P.white, a: intro});

  // Compact training points inside [0, 1]
  for (const [xv, yv] of TUMOR_NEG_5) {
    drawRing(g, S05_AX.px(xv), S05_AX.py(yv), 8.5, P.coral, {st: 2.8, a: intro * 0.9, glow: 6, main: true});
  }
  for (const [xv, yv] of TUMOR_POS_4) {
    drawGlowDot(g, S05_AX.px(xv), S05_AX.py(yv), 8.2, P.green, {a: intro * 0.9, glow: 8, main: true});
  }

  // Exact linear function y = -0.5 + (1/3) * x passing cleanly through (0.3, -0.4) and (8.4, 2.3)
  const linFn = (x: number) => -0.5 + x / 3;
  const xMinDraw = mix(1.5, -0.15, tExt);
  const xMaxDraw = mix(4.5, 9.0, tExt);
  drawCurve2D(g, S05_AX, linFn, {
    color: P.cyan,
    st: 3.8,
    a: intro * mix(0.95, 0.35, tRails),
    glow: 10 * (1 - tRails * 0.6),
    xMin: xMinDraw,
    xMax: xMaxDraw,
    main: true,
  });

  // Absurd Negative Probe: (0.3, -0.4)
  if (tNeg > 0.01) {
    const nx = S05_AX.px(0.3);
    const ny = S05_AX.py(-0.4);
    const na = tNeg * mix(1.0, 0.45, tRails);
    g.line([nx, sy0, nx, ny], P.coral, 2.8, na, false, true, true, 10);
    drawGlowDot(g, nx, ny, 9.5, P.coral, {a: na, glow: 14});
    g.tex(`h_\\theta(x) = \\textcolor{${P.coral}}{-0.4 < 0}`, nx + 28, ny + 4, 30, 'formula', {
      a: na,
      align: 'left',
      glow: 8,
    });
  }

  // Absurd Positive Probe: (8.4, 2.3)
  if (tPos > 0.01) {
    const px = S05_AX.px(8.4);
    const py = S05_AX.py(2.3);
    const pa = tPos * mix(1.0, 0.45, tRails);
    g.line([px, sy1, px, py], P.coral, 2.8, pa, false, true, true, 10);
    drawGlowDot(g, px, py, 9.5, P.coral, {a: pa, glow: 14});
    g.tex(`h_\\theta(x) = \\textcolor{${P.coral}}{2.3 > 1}`, px - 28, py + 4, 30, 'formula', {
      a: pa,
      align: 'right',
      glow: 8,
    });
  }

  // Subtle dashed guides at y = 0, 1 transitioning smoothly into glowing golden barrier rails
  const baseRailA = intro * 0.65 * (1 - tRails);
  if (baseRailA > 0.005) {
    g.line([S05_AX.x0, sy1, S05_AX.x1, sy1], P.axis, 1.5, baseRailA, false, false, true);
    g.line([S05_AX.x0, sy0, S05_AX.x1, sy0], P.axis, 1.5, baseRailA, false, false, true);
  }
  if (tRails > 0.005) {
    const railEnd = mix(S05_AX.x0, S05_AX.x1, tRails);
    g.line([S05_AX.x0, sy1, railEnd, sy1], P.gold, 4.2, tRails, false, true, false, 16);
    g.line([S05_AX.x0, sy0, railEnd, sy0], P.gold, 4.2, tRails, false, true, false, 16);
    safeText(g, 'Valid [0, 1]', S05_AX.px(7.0), (sy0 + sy1) * 0.5, 25, 'anchor', {
      color: P.gold,
      a: tRails,
      weight: 700,
    });
  }
}

// ===========================================================================
// s06 · l03_26_sigmoid_definition
// Luminous Squashing Funnel: Unbounded z = theta^T x in R -> Central g(.) -> Bounded (0, 1)
// ===========================================================================
function sigmoidDefinition(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tLog = on(b, 'logReg', 42);
  const tFlow = on(b, 'squashFlow', 64);
  const tOp = on(b, 'gOperator', 46);
  const tH = on(b, 'hFormula', 48);
  const tG = on(b, 'gFormula', 44);
  const tNames = on(b, 'sigNames', 42);
  // Smoothly fade drifting streamline particles out as the scene settles so final window is 0-shimmer
  const particleWindow = off(b, 'sigNames', 42);

  // --- Upper Equation Stage (y = 94 & y = 204) with strict phaseSwap ---
  const [titleOut, hIn] = phaseSwap(tH);
  if (titleOut > 0.005) {
    safeText(g, 'Logistic Regression', 960, 96, 38, 'anchor', {
      color: P.cyan,
      a: Math.max(intro * 0.55, tLog) * titleOut,
      weight: 700,
    });
  }
  if (hIn > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{h_\\theta(x)} = g(\\textcolor{${P.gold}}{\\theta^T x}) = \\frac{1}{1 + e^{-\\textcolor{${P.gold}}{\\theta^T x}}}`, 960, 94, 46, 'formula', {a: hIn, write: 1, glow: 10});
  }

  if (tG > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{g(z)} = \\frac{1}{1 + e^{-\\textcolor{${P.gold}}{z}}}`, 960, 206, 42, 'formula', {
      a: tG,
      write: on(b, 'gFormula', 44),
      glow: 10 * tNames,
    });
  }

  // --- Main Visual Machine (y = 335..785): R -> g(.) -> (0, 1) ---
  const cy = 560;
  const leftX = 320;
  const opX = 960;
  const rightX = 1595;

  // Vertical subtle zoomRibbon connecting the formula zone down into the central g(z) aperture
  if (tOp > 0.01) {
    g.zoomRibbon([opX - 112, opX + 112, 268], [opX - 76, opX + 76, cy - 114], P.cyan, {
      fill2: P.gold,
      line: P.cyan,
      st: 1.6,
      a: tOp * 0.45,
      fillAlpha: 0.16,
      t: tOp,
      glow: 8,
      main: false,
    });
  }

  // 1. Left Unbounded Real Line z = theta^T x in (-inf, +inf)
  const leftTop = 345;
  const leftBot = 775;
  g.line([leftX, leftBot + 16, leftX, leftTop - 18], P.gold, 3.2, intro, true, true, false, 8);
  g.line([leftX, leftTop - 16, leftX, leftBot + 18], P.gold, 3.2, intro, true, false, false, 8);
  g.tex(`+\\infty`, leftX - 46, leftTop - 12, 26, 'formula', {color: P.gold, a: intro * 0.9, align: 'right'});
  g.tex(`-\\infty`, leftX - 46, leftBot + 12, 26, 'formula', {color: P.gold, a: intro * 0.9, align: 'right'});
  g.tex(`z = \\textcolor{${P.gold}}{\\theta^T x} \\in \\mathbb{R}`, leftX, 276, 30, 'formula', {
    color: P.white,
    a: intro * 0.95,
    align: 'center',
  });

  // 2. Right Bounded Open Interval (0, 1)
  const rightTop = 445;
  const rightBot = 675;
  const rightA = Math.max(intro * 0.4, tFlow);
  g.gradRect([rightX - 11, rightTop, 22, rightBot - rightTop], P.green, P.coral, {
    dir: 'y',
    line: P.lightCyan,
    st: 1.6,
    a: rightA * 0.80,
    glow: 10,
    main: true,
  });
  g.line([rightX - 40, rightTop, rightX + 40, rightTop], P.gold, 3.8, rightA, false, true, false, 12);
  g.line([rightX - 40, rightBot, rightX + 40, rightBot], P.gold, 3.8, rightA, false, true, false, 12);
  g.line([rightX - 24, cy, rightX + 24, cy], P.white, 2.0, rightA * 0.85);
  g.text('1', rightX + 56, rightTop, 27, 'number', {color: P.green, a: rightA, align: 'left', weight: 700});
  g.text('0.5', rightX + 56, cy, 24, 'number', {color: P.gold, a: rightA, align: 'left'});
  g.text('0', rightX + 56, rightBot, 27, 'number', {color: P.coral, a: rightA, align: 'left', weight: 700});
  g.tex(`\\textcolor{${P.cyan}}{g(z)} \\in (\\textcolor{${P.coral}}{0},\\, \\textcolor{${P.green}}{1})`, rightX + 12, 276, 30, 'formula', {
    a: rightA,
  });

  // 3. Smooth Compression Bezier Streamlines mapping exact z -> exact sigmoid(z)
  const sampleZs = [-5, -3, -1.5, 0, 1.5, 3, 5];
  const streamT = Math.max(intro * 0.25, tFlow);
  const pulsePhase = (b.frame % 150) / 150;

  sampleZs.forEach((zv) => {
    const ly = mix(leftBot, leftTop, (zv + 5.5) / 11);
    const gv = sigmoid(zv);
    const ry = mix(rightBot, rightTop, gv);
    const col = zv > 0.2 ? P.green : zv < -0.2 ? P.coral : P.gold;

    g.line([leftX - 8, ly, leftX + 8, ly], col, 2.0, intro * 0.85);
    if (Math.abs(zv) === 5 || zv === 0 || Math.abs(zv) === 3) {
      g.text(zv > 0 ? `+${zv}` : String(zv), leftX - 20, ly, 21, 'number', {
        color: P.gloss,
        a: intro * 0.88,
        align: 'right',
      });
    }

    const midY = mix(cy, ly, 0.22);
    g.bezier(
      [leftX + 12, ly],
      [leftX + 235, ly],
      [opX - 245, midY],
      [opX - 108, midY],
      col,
      {st: zv === 0 ? 3.2 : 2.1, a: streamT * (zv === 0 ? 0.95 : 0.64), t: streamT, glow: zv === 0 ? 10 : 5, main: true},
    );

    const outMidY = mix(cy, ry, 0.32);
    g.bezier(
      [opX + 108, outMidY],
      [opX + 245, outMidY],
      [rightX - 225, ry],
      [rightX - 18, ry],
      col,
      {
        st: zv === 0 ? 3.2 : 2.2,
        a: streamT * (zv === 0 ? 0.95 : 0.74),
        t: streamT,
        arrow: zv === 0,
        glow: zv === 0 ? 10 : 6,
        main: true,
      },
    );

    if (streamT > 0.75) {
      const da = ease((streamT - 0.75) / 0.25);
      drawGlowDot(g, rightX, ry, zv === 0 ? 7.0 : 5.2, col, {a: da, glow: 10});
    }

    if (streamT > 0.85 && particleWindow > 0.01 && (zv === -3 || zv === 0 || zv === 3)) {
      const u = (pulsePhase + (zv + 5) * 0.08) % 1;
      const px = u < 0.5 ? mix(leftX + 14, opX - 110, u * 2) : mix(opX + 110, rightX - 20, (u - 0.5) * 2);
      const py = u < 0.5 ? mix(ly, midY, ease(u * 2)) : mix(outMidY, ry, ease((u - 0.5) * 2));
      drawGlowDot(g, px, py, 5.0, P.white, {a: 0.88 * streamT * particleWindow, glow: 12});
    }
  });

  // 4. Central Luminous Sigmoid Operator Aperture (cx = 960, cy = 560)
  const opA = Math.max(intro * 0.6, tOp);
  g.dot(opX, cy, 104, P.cyan, opA * 0.14, true, 20);
  drawRing(g, opX, cy, 104, P.cyan, {st: 3.6, a: opA, glow: 16, segs: 48, main: true});
  drawRing(g, opX, cy, 90, P.gold, {st: 1.6, a: opA * 0.65, glow: 8, segs: 40});

  const miniPts: Point[] = [];
  for (let i = 0; i <= 44; i++) {
    const f = i / 44;
    const zv = mix(-4.5, 4.5, f);
    miniPts.push([mix(opX - 62, opX + 62, f), mix(cy + 48, cy - 48, sigmoid(zv))]);
  }
  g.line([opX - 66, cy, opX + 66, cy], P.axis, 1.2, opA * 0.55);
  g.line([opX, cy - 54, opX, cy + 54], P.axis, 1.2, opA * 0.55);
  g.path(miniPts, P.white, 3.8, opA, true, false, 12);
  g.dot(opX, cy, 5.0, P.gold, opA, false, 10);

  // Sparse 3-word synonymous naming directly below aperture (y = 724)
  if (tNames > 0.01) {
    safeText(g, 'Sigmoid ≡ Logistic', opX, cy + 164, 25, 'anchor', {
      color: P.gold,
      a: tNames,
      weight: 700,
    });
  }
}

// ===========================================================================
// s07 · l03_27_classification_linear_failure — 300gsm ARCHIVAL COTTON PAPER PLATE #2
// Museum-grade archival cotton-rag folio (Ma & Ng, CS229 Notes §2.1, p. 22):
// Zero CJK, PAPER_INK fountain-pen & watercolor palette, booktabs rules, ZERO P.white on paper!
// ===========================================================================
const S07_LEFT_AX = createAxes2D({
  x0: 230,
  y0: 668,
  x1: 882,
  y1: 232,
  xRange: [0, 18.2],
  yRange: [-0.08, 1.15],
});

const S07_RIGHT_AX = createAxes2D({
  x0: 1052,
  y0: 668,
  x1: 1692,
  y1: 232,
  xRange: [-5.2, 5.2],
  yRange: [-0.08, 1.15],
});

function classificationLinearFailurePaper(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tPaper = on(b, 'drawPaper', 46);
  const tComp = on(b, 'compareOls', 48);
  const tPosLim = on(b, 'limPos', 44);
  const tNegLim = on(b, 'focus', 44);
  const tMid = on(b, 'midPoint', 42);
  const tRob = on(b, 'robustOutlier', 48);

  // 300gsm Archival Cotton-Rag Sheet (85.8% wide, 84.5% high <= 86% cap, bottom y = 834 << 890)
  const px = 136;
  const py = 82;
  const pw = 1648;
  const ph = 752;
  g.paper([px, py, pw, ph], intro, 327);

  // Archival Fountain-Pen & Watercolor Inks (NEVER P.white on paper!)
  const ink = PAPER_INK.carbon;
  const sepia = PAPER_INK.sepia;
  const rule = PAPER_INK.faintRule;
  const colSig = PAPER_INK.prussian;
  const colOls = PAPER_INK.vermilion;
  const colPos = PAPER_INK.emerald;
  const colAccent = PAPER_INK.iris;

  // Classic double booktabs top header rule + single bottom footer rule + vertical panel divider
  g.booktabsRule(px + 54, px + pw - 54, py + 42, ink, {a: intro * 0.82, t: intro, double: true, seed: 2701});
  g.booktabsRule(px + 54, px + pw - 54, py + ph - 78, rule, {a: intro * 0.72, t: intro, double: false, seed: 2702});
  g.inkLine([960, py + 66, 960, py + ph - 94], rule, {
    st: 1.3,
    a: intro * 0.45,
    t: intro,
    dashed: true,
    seed: 2703,
    wobble: 0.35,
    wetTip: false,
  });

  // --- LEFT PANEL: Far-Right Outlier Dataset — Broken OLS vs Rock-Solid Sigmoid ---
  const leftA = intro * 0.96;
  g.watercolor([365, py + 84, 380, 12], PAPER_INK.prussianWash, {
    a: leftA * 0.45,
    t: Math.max(0.25, tPaper),
    style: 'underline',
    seed: 2710,
  });
  safeText(g, 'OLS Collapse vs. Sigmoid', 555, py + 74, 25, 'anchor', {
    color: ink,
    a: leftA,
    weight: 700,
  });

  // Subtle watercolor wash along the safe y = 1 upper plateau behind the far-right tumor
  if (tRob > 0.01) {
    const sy1L = S07_LEFT_AX.py(1);
    g.watercolor([S07_LEFT_AX.px(7.0), sy1L - 22, S07_LEFT_AX.px(17.8) - S07_LEFT_AX.px(7.0), 44], PAPER_INK.emeraldWash, {
      a: tRob * 0.36,
      t: tRob,
      style: 'wash',
      seed: 2711,
    });
  }

  // Hand-drawn fountain-pen axes (left panel)
  g.inkLine([S07_LEFT_AX.x0, S07_LEFT_AX.y0, S07_LEFT_AX.x1 + 14, S07_LEFT_AX.y0], ink, {
    st: 2.1,
    a: leftA,
    t: intro,
    arrow: true,
    seed: 2712,
    wobble: 0.45,
    main: true,
  });
  g.inkLine([S07_LEFT_AX.x0, S07_LEFT_AX.y0, S07_LEFT_AX.x0, S07_LEFT_AX.y1 - 14], ink, {
    st: 2.1,
    a: leftA,
    t: intro,
    arrow: true,
    seed: 2713,
    wobble: 0.45,
    main: true,
  });

  for (const xt of [0, 4, 8, 12, 16]) {
    const sx = S07_LEFT_AX.px(xt);
    g.line([sx, S07_LEFT_AX.y0 - 4, sx, S07_LEFT_AX.y0 + 5], ink, 1.5, leftA * 0.85);
    g.text(String(xt), sx, S07_LEFT_AX.y0 + 25, 20, 'number', {color: ink, a: leftA * 0.9});
  }
  for (const yt of [0, 0.5, 1]) {
    const sy = S07_LEFT_AX.py(yt);
    g.line([S07_LEFT_AX.x0 - 5, sy, S07_LEFT_AX.x0 + 4, sy], ink, 1.5, leftA * 0.85);
    g.text(yt === 0.5 ? '0.5' : String(yt), S07_LEFT_AX.x0 - 14, sy, 20, 'number', {
      color: ink,
      a: leftA * 0.9,
      align: 'right',
    });
    if (yt > 0) {
      g.inkLine([S07_LEFT_AX.x0, sy, S07_LEFT_AX.x1, sy], rule, {
        st: 1.1,
        a: leftA * 0.42,
        t: intro,
        dashed: true,
        seed: 2714 + Math.round(yt * 10),
        wobble: 0.25,
        wetTip: false,
      });
    }
  }
  g.tex(`x`, S07_LEFT_AX.x1 + 28, S07_LEFT_AX.y0, 24, 'formula', {color: ink, a: leftA, ink: 'fountain'});
  g.tex(`y`, S07_LEFT_AX.x0 - 14, S07_LEFT_AX.y1 - 30, 24, 'formula', {color: ink, a: leftA, ink: 'fountain'});

  // Broken OLS line (vermilion dashed fountain-pen stroke, clipped cleanly to plot top y = 1.15)
  const compA = Math.max(leftA * 0.55, tComp);
  const olsX0 = 0.4;
  const olsXMaxClip = Math.min(17.6, (1.15 - TUMOR_OLS_BROKEN.intercept) / TUMOR_OLS_BROKEN.slope);
  const olsX1 = mix(olsX0, olsXMaxClip, Math.max(0.25, tComp));
  g.inkLine(
    [S07_LEFT_AX.px(olsX0), S07_LEFT_AX.py(TUMOR_OLS_BROKEN.evalAt(olsX0)), S07_LEFT_AX.px(olsX1), S07_LEFT_AX.py(TUMOR_OLS_BROKEN.evalAt(olsX1))],
    colOls,
    {st: 2.8, a: compA, t: 1, dashed: true, seed: 2716, wobble: 0.55, main: true},
  );

  // Rock-solid Sigmoid curve on the exact same dataset (deep Prussian blue)
  drawCurve2D(g, S07_LEFT_AX, logisticTumorProb, {
    color: colSig,
    st: 3.8,
    a: leftA,
    t: Math.max(0.3, tPaper),
    glow: 0,
    xMin: 0.2,
    xMax: 17.8,
    main: true,
  });

  // Decision boundary vertical markers: Sigmoid (x = 3.10) vs shifted OLS (4.19)
  const sxSig = S07_LEFT_AX.px(3.1);
  const syHalfL = S07_LEFT_AX.py(0.5);
  g.inkLine([sxSig, syHalfL, sxSig, S07_LEFT_AX.y0], colSig, {
    st: 2.3,
    a: leftA * 0.92,
    t: Math.max(0.3, tPaper),
    seed: 2717,
    wobble: 0.4,
  });
  g.dot(sxSig, syHalfL, 5.5, colSig, leftA);

  const sxOls = S07_LEFT_AX.px(TUMOR_OLS_BROKEN.thresholdX);
  g.inkLine([sxOls, syHalfL, sxOls, S07_LEFT_AX.y0], colOls, {
    st: 2.0,
    a: compA * 0.82,
    t: Math.max(0.25, tComp),
    dashed: true,
    seed: 2718,
    wobble: 0.4,
  });

  // All 10 data points in crisp archival fountain-pen inks
  for (const [xv, yv] of TUMOR_NEG_5) {
    drawRing(g, S07_LEFT_AX.px(xv), S07_LEFT_AX.py(yv), 7.5, colOls, {st: 2.6, a: leftA, glow: 0});
  }
  for (const [xv, yv] of TUMOR_POS_4) {
    g.dot(S07_LEFT_AX.px(xv), S07_LEFT_AX.py(yv), 7.2, colPos, leftA);
  }
  const farPx = S07_LEFT_AX.px(TUMOR_FAR_POS[0]);
  const farPy = S07_LEFT_AX.py(TUMOR_FAR_POS[1]);
  g.dot(farPx, farPy, 8.4, colPos, leftA);
  if (tRob > 0.01) {
    drawRing(g, farPx, farPy, 18, colSig, {st: 2.6, a: tRob, glow: 0});
    safeText(g, 'Upper Plateau', farPx + 14, farPy + 46, 20, 'anchor', {
      color: colPos,
      a: tRob,
      align: 'right',
      weight: 700,
    });
  }

  // Inline legend in lower-right open space of left plot
  g.inkLine([615, 560, 672, 560], colSig, {st: 3.4, a: leftA, t: 1, seed: 2719, wobble: 0.35});
  safeText(g, 'Sigmoid', 686, 560, 21, 'anchor', {color: colSig, a: leftA, align: 'left', weight: 700});
  g.inkLine([615, 598, 672, 598], colOls, {st: 2.6, a: compA, t: 1, dashed: true, seed: 2720, wobble: 0.35});
  safeText(g, 'Broken OLS', 686, 598, 21, 'gloss', {color: colOls, a: compA, align: 'left'});

  // --- RIGHT PANEL: Exact Ma & Ng CS229 Notes p. 22 Classic Sigmoid Graph (z in [-5, 5]) ---
  g.watercolor([1215, py + 84, 315, 12], PAPER_INK.ochreWash, {
    a: leftA * 0.42,
    t: Math.max(0.25, tPaper),
    style: 'underline',
    seed: 2721,
  });
  safeText(g, 'Logistic Function', 1372, py + 74, 25, 'anchor', {
    color: ink,
    a: leftA,
    weight: 700,
  });

  const rxZero = S07_RIGHT_AX.px(0);
  const ryZero = S07_RIGHT_AX.py(0);
  const ryHalf = S07_RIGHT_AX.py(0.5);
  const ryOne = S07_RIGHT_AX.py(1);

  // Archival textbook plot frame
  g.rect(
    [S07_RIGHT_AX.x0, S07_RIGHT_AX.y1, S07_RIGHT_AX.x1 - S07_RIGHT_AX.x0, S07_RIGHT_AX.y0 - S07_RIGHT_AX.y1],
    rule,
    1.1,
    leftA * 0.48,
    true,
  );
  // Horizontal asymptotes at 1 (emerald dashed) and 0 (carbon ink)
  g.inkLine([S07_RIGHT_AX.x0, ryOne, S07_RIGHT_AX.x1, ryOne], colPos, {
    st: 1.9,
    a: leftA * 0.80,
    t: intro,
    dashed: true,
    seed: 2722,
    wobble: 0.35,
  });
  g.inkLine([S07_RIGHT_AX.x0, ryZero, S07_RIGHT_AX.x1, ryZero], ink, {
    st: 1.9,
    a: leftA * 0.88,
    t: intro,
    seed: 2723,
    wobble: 0.35,
  });
  // Central vertical axis at z = 0
  g.inkLine([rxZero, S07_RIGHT_AX.y0, rxZero, S07_RIGHT_AX.y1 - 12], ink, {
    st: 1.9,
    a: leftA * 0.88,
    t: intro,
    arrow: true,
    seed: 2724,
    wobble: 0.35,
  });

  for (const zt of [-5, -2.5, 0, 2.5, 5]) {
    const sx = S07_RIGHT_AX.px(zt);
    g.line([sx, S07_RIGHT_AX.y0 - 4, sx, S07_RIGHT_AX.y0 + 5], ink, 1.4, leftA * 0.85);
    g.text(Number.isInteger(zt) ? String(zt) : zt.toFixed(1), sx, S07_RIGHT_AX.y0 + 25, 20, 'number', {
      color: ink,
      a: leftA * 0.9,
    });
  }
  for (const yt of [0, 0.5, 1]) {
    const sy = S07_RIGHT_AX.py(yt);
    g.line([S07_RIGHT_AX.x0 - 5, sy, S07_RIGHT_AX.x0 + 4, sy], ink, 1.4, leftA * 0.85);
    g.text(yt === 0.5 ? '0.5' : String(yt), S07_RIGHT_AX.x0 - 14, sy, 20, 'number', {
      color: ink,
      a: leftA * 0.9,
      align: 'right',
    });
  }
  g.tex(`z`, S07_RIGHT_AX.x1 + 24, ryZero, 24, 'formula', {color: ink, a: leftA, ink: 'fountain'});
  g.tex(`g(z)`, rxZero + 34, S07_RIGHT_AX.y1 - 24, 24, 'formula', {color: colSig, a: leftA, ink: 'fountain'});

  // Main Archival Textbook Sigmoid Curve
  drawCurve2D(g, S07_RIGHT_AX, sigmoid, {
    color: colSig,
    st: 4.2,
    a: leftA,
    t: Math.max(0.2, tPaper),
    glow: 0,
    xMin: -5.0,
    xMax: 5.0,
    main: true,
  });

  // Limit 1: z -> +inf => g(z) -> 1 (generous clearance below Prussian curve in open right pocket)
  if (tPosLim > 0.01) {
    const pxPos = S07_RIGHT_AX.px(4.2);
    const pyPos = S07_RIGHT_AX.py(sigmoid(4.2));
    g.dot(pxPos, pyPos, 6.5, colPos, tPosLim);
    g.tex(`z \\to +\\infty \\;\\Rightarrow\\; g(z) \\to 1`, S07_RIGHT_AX.x1 - 12, ryOne + 104, 20, 'formula', {
      color: ink,
      a: tPosLim,
      align: 'right',
      write: on(b, 'limPos', 42),
      ink: 'fountain',
    });
  }

  // Limit 2: z -> -inf => g(z) -> 0 (generous clearance above Prussian curve in open left pocket)
  if (tNegLim > 0.01) {
    const pxNeg = S07_RIGHT_AX.px(-4.2);
    const pyNeg = S07_RIGHT_AX.py(sigmoid(-4.2));
    g.dot(pxNeg, pyNeg, 6.5, colOls, tNegLim);
    g.tex(`z \\to -\\infty \\;\\Rightarrow\\; g(z) \\to 0`, S07_RIGHT_AX.x0 + 14, ryZero - 104, 20, 'formula', {
      color: ink,
      a: tNegLim,
      align: 'left',
      write: on(b, 'focus', 42),
      ink: 'fountain',
    });
  }

  // Exact Midpoint (0, 0.5) with warm gold watercolor wash highlight
  if (tMid > 0.01) {
    g.watercolor([rxZero - 28, ryHalf - 28, 56, 56], PAPER_INK.goldWash, {
      a: tMid * 0.45,
      t: tMid,
      style: 'wash',
      seed: 2725,
    });
    g.inkLine([S07_RIGHT_AX.x0, ryHalf, rxZero, ryHalf], colAccent, {
      st: 1.9,
      a: tMid * 0.85,
      t: tMid,
      dashed: true,
      seed: 2726,
      wobble: 0.3,
    });
    drawRing(g, rxZero, ryHalf, 11, colAccent, {st: 2.8, a: tMid, glow: 0});
    g.dot(rxZero, ryHalf, 5.2, ink, tMid);
    g.tex(`(0,\\; 0.5)`, rxZero + 68, ryHalf + 28, 24, 'formula', {
      color: ink,
      a: tMid,
      write: on(b, 'midPoint', 40),
      ink: 'fountain',
    });
  }

  // Bottom archival equation & scholarly attribution inside folio margin
  g.tex(`g(z) = \\frac{1}{1 + e^{-z}}, \\quad z \\in [-5,\\, 5]`, 555, py + ph - 38, 26, 'formula', {
    color: ink,
    a: leftA * 0.94,
    ink: 'fountain',
  });
  safeText(g, 'Ma & Ng, CS229 Notes §2.1, p. 22', px + pw - 56, py + ph - 36, 19, 'source', {
    color: sepia,
    a: leftA * 0.94,
    align: 'right',
  });
}

// ===========================================================================
// s08 · l03_28_sigmoid_3d_probability_ramp — CORE 3D FLAGSHIP #2 (cinema3d.ts)
// Rotating 3D stage settling rock-steady on the hero view (maxDelta = 0 on settled window):
// 2D (x1, x2) feature plane -> tilted linear plane -> Sigmoid cliff -> 0.5 slice -> linear boundary
// ===========================================================================
function sigmoid3dProbabilityRamp(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tBase = on(b, 'basePlane', 48);
  const tTilt = on(b, 'tiltPlane', 64);
  const tBend = on(b, 'bendCliff', 96);
  const tSlice = on(b, 'sliceHalf', 64);
  const tProj = on(b, 'projBound', 64);

  // Smooth deterministic 3D orbit settling cleanly by frame 2260 so final reading window [2280..2536] has maxDelta = 0!
  const orbitT = ease(clamp(b.frame / 2260));
  const yaw = mix(-0.84, -0.46, orbitT);
  const pitch = mix(0.41, 0.47, orbitT);
  const cam = makeCam3D({
    yaw,
    pitch,
    dist: 6.65,
    cx: 815,
    cy: 468,
    scale: 910,
    target: [0, 0, 0.54],
    lightDir: [0.44, -0.52, 0.74],
  });

  // Top floating unified equation using strict mutually exclusive phaseSwap (y = 78)
  const [linEqA, sigEqA] = phaseSwap(tBend);
  if (linEqA > 0.005) {
    g.tex(`z = \\textcolor{${P.gold}}{\\theta_0} + \\textcolor{${P.gold}}{\\theta_1}\\textcolor{${P.cyan}}{x_1} + \\textcolor{${P.gold}}{\\theta_2}\\textcolor{${P.cyan}}{x_2} = \\textcolor{${P.gold}}{\\theta^T x}`, 960, 78, 40, 'formula', {a: Math.max(intro * 0.45, tTilt) * linEqA, write: tTilt > 0.01 ? on(b, 'tiltPlane', 46) : 1});
  }
  if (sigEqA > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{h_\\theta(x_1, x_2)} = g(\\textcolor{${P.gold}}{\\theta^T x}) = \\frac{1}{1 + e^{-(\\theta_0 + \\theta_1 x_1 + \\theta_2 x_2)}}`, 960, 78, 38, 'formula', {a: sigEqA, write: 1, glow: 10 * tSlice});
  }

  // --- 1. Base 2D Feature Plane Grid (z = 0) & 3D Axes ---
  const baseA = Math.max(intro * 0.65, tBase);
  drawGrid3D(g, cam, {
    xRange: [-CLIFF_HALF, CLIFF_HALF],
    yRange: [-CLIFF_HALF, CLIFF_HALF],
    z: 0,
    stepX: 0.8,
    stepY: 0.8,
    color: P.blue,
    borderColor: P.cyan,
    a: baseA * 0.30,
    borderAlpha: baseA * 0.84,
    st: 1.2,
    main: true,
  });

  drawAxes3D(g, cam, {
    xRange: [-CLIFF_HALF, CLIFF_HALF],
    yRange: [-CLIFF_HALF, CLIFF_HALF],
    zRange: [0, CLIFF_H * 1.12],
    origin: [-CLIFF_HALF, -CLIFF_HALF, 0],
    ticks: 4,
    color: P.gloss,
    a: baseA * 0.88,
    st: 2.0,
    main: true,
  });

  // 3D Axis labels projected cleanly outside the surface & inside safe bounds
  const pX1 = cam.project([CLIFF_HALF + 0.28, -CLIFF_HALF - 0.08, 0]);
  const pX2 = cam.project([-CLIFF_HALF - 0.34, CLIFF_HALF + 0.34, 0]);
  const pZTop = cam.project([-CLIFF_HALF - 0.14, -CLIFF_HALF - 0.14, CLIFF_H * 1.24]);
  if (pX1.visible && pX1.y <= 845) {
    g.tex(`\\textcolor{${P.cyan}}{x_1}`, clampX(pX1.x), Math.min(840, pX1.y), 28, 'formula', {a: baseA});
  }
  if (pX2.visible && pX2.y <= 845) {
    g.tex(`\\textcolor{${P.cyan}}{x_2}`, clampX(pX2.x), Math.min(840, pX2.y), 28, 'formula', {a: baseA});
  }
  if (pZTop.visible && pZTop.y >= 115 && pZTop.y <= 840) {
    g.tex(`h_\\theta(x)`, clampX(pZTop.x - 66), pZTop.y + 10, 26, 'formula', {
      color: P.green,
      a: baseA,
      align: 'right',
    });
  }

  // --- 2. 2D Feature Scatter on Base Plane (z = 0) ---
  for (const [x1, x2, yv] of CLIFF_SAMPLES) {
    const pr = cam.project([x1, x2, 0.015]);
    if (!pr.visible || pr.y > 855) continue;
    if (yv === 1) {
      drawGlowDot(g, pr.x, pr.y, 6.8, P.green, {a: baseA * 0.94, glow: 10});
    } else {
      drawRing(g, pr.x, pr.y, 7.0, P.coral, {st: 2.6, a: baseA * 0.94, glow: 8});
    }
  }

  // --- 3. Projected Straight Linear Decision Boundary on Base Plane (theta^T x = 0) ---
  const baseLine3D = decisionBoundaryLine3D(0.012, 36);
  const halfLine3D = decisionBoundaryLine3D(0.5 * CLIFF_H, 36);
  if (tProj > 0.01) {
    drawCurve3D(g, cam, baseLine3D, P.gold, {st: 4.4, a: tProj, glow: 16, main: true});
    const dropIndices = [3, 9, 15, 21, 27, 33];
    for (const idx of dropIndices) {
      if (idx >= baseLine3D.length || idx >= halfLine3D.length) continue;
      const topPt = halfLine3D[idx];
      const botPt = baseLine3D[idx];
      const pTop = cam.project(topPt);
      const pCur = cam.project([topPt[0], topPt[1], mix(topPt[2], botPt[2], tProj)]);
      if (pTop.visible && pCur.visible && pCur.y <= 855) {
        g.line([pTop.x, pTop.y, pCur.x, pCur.y], P.gold, 2.0, tProj * 0.85, false, false, true, 8);
      }
    }
  }

  // --- 4. Unified Painter-Sorted 3D Surfaces: Tilted Plane -> Sigmoid Probability Cliff + 0.5 Golden Slice ---
  const surfA = Math.max(intro * 0.22, tTilt);
  if (surfA > 0.01) {
    const surfaces: Surface3DSpec[] = [
      {
        fn: (u: number, v: number): Vec3 => [u, v, cliffProb(u, v, tBend) * CLIFF_H],
        uRange: [-CLIFF_HALF, CLIFF_HALF],
        vRange: [-CLIFF_HALF, CLIFF_HALF],
        opts: {
          nu: 20,
          nv: 20,
          color: P.cyan,
          color2: P.green,
          wireColor: P.lightCyan,
          wireSt: 0.78,
          a: surfA * 0.66,
          shadeStrength: 0.48,
          zClip: [-0.26 * CLIFF_H, 1.18 * CLIFF_H],
          yMaxScreen: 860,
          main: true,
        },
      },
    ];

    if (tSlice > 0.01) {
      surfaces.push({
        fn: (u: number, v: number): Vec3 => [u, v, 0.5 * CLIFF_H],
        uRange: [-CLIFF_HALF, CLIFF_HALF],
        vRange: [-CLIFF_HALF, CLIFF_HALF],
        opts: {
          nu: 8,
          nv: 8,
          color: P.gold,
          wireColor: P.gold,
          wireSt: 0.65,
          a: tSlice * 0.16,
          shadeStrength: 0.12,
          yMaxScreen: 860,
          main: false,
        },
      });
    }

    drawSurfaces3D(g, cam, surfaces);
  }

  // Glowing golden 0.5 level intersection ridge across the Sigmoid cliff face
  if (tSlice > 0.01) {
    drawCurve3D(g, cam, halfLine3D, P.gold, {st: 4.0, a: tSlice, glow: 14, main: true});
  }

  // --- 5. Right-Side Probability Elevation Scale & Linear Boundary Callout ---
  const barX = 1525;
  const barTop = 250;
  const barBot = 670;
  const barMid = (barTop + barBot) * 0.5;
  const barA = intro * 0.94;

  g.gradRect([barX, barTop, 26, barBot - barTop], P.green, P.coral, {
    dir: 'y',
    line: P.lightCyan,
    st: 1.6,
    a: barA * 0.88,
    glow: 10,
    main: true,
  });
  g.tex(`h_\\theta(x)`, barX + 13, barTop - 34, 28, 'formula', {color: P.cyan, a: barA});

  g.line([barX - 14, barTop, barX + 36, barTop], P.green, 2.4, barA);
  safeText(g, '1.0', barX + 52, barTop + 4, 23, 'number', {color: P.green, a: barA, align: 'left', weight: 700});

  g.line([barX - 18, barMid, barX + 40, barMid], P.gold, 3.0, Math.max(barA * 0.65, tSlice), false, false, false, 10 * tSlice);
  safeText(g, '0.5 Slice', barX + 52, barMid, 23, 'anchor', {
    color: P.gold,
    a: Math.max(barA * 0.65, tSlice),
    align: 'left',
    weight: 700,
  });

  g.line([barX - 14, barBot, barX + 36, barBot], P.coral, 2.4, barA);
  safeText(g, '0.0', barX + 52, barBot - 4, 23, 'number', {color: P.coral, a: barA, align: 'left', weight: 700});

  if (tProj > 0.01) {
    g.tex(`\\textcolor{${P.gold}}{\\theta^T x = 0}`, barX + 110, 748, 36, 'formula', {
      a: tProj,
      write: on(b, 'projBound', 44),
      glow: 12,
    });
    safeText(g, 'Linear Boundary', barX + 110, 796, 22, 'gloss', {color: P.white, a: tProj * 0.94});
  }
}

// ===========================================================================
// s09 · l03_29_sigmoid_derivative_proof
// Left: 5-step single-call unified g.tex derivation of g'(z) = g(z)(1 - g(z))
// Right: Live synchronized plot of g(z) & golden bell g'(z) with gliding tangent settling at z = 0
// ===========================================================================
const S09_AX = createAxes2D({
  x0: 1050,
  y0: 745,
  x1: 1820,
  y1: 195,
  xRange: [-5.2, 5.2],
  yRange: [-0.04, 1.08],
});

function sigmoidDerivativeProof(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tDef = on(b, 'setupDef', 44);
  const tPow = on(b, 'stepPower', 42);
  const tChain = on(b, 'stepChain', 48);
  const tSplit = on(b, 'stepSplit', 46);
  const tFact = on(b, 'stepFactor', 46);
  const tFinal = on(b, 'stepFinal', 46);
  const tPeak = on(b, 'peakSlope', 54);

  // Subtle vertical divider separating left symbolic proof & right geometric slope plot
  g.line([968, 110, 968, 800], P.axis, 1.4, intro * 0.42, false, false, true);

  // --- LEFT HALF (x = 104..920): 5-Step Algebraic Proof ---
  const leftX = 128;
  g.line([102, 130, 102, mix(210, 755, Math.max(tChain * 0.35, tSplit * 0.62, tFact * 0.8, tFinal))], P.cyan, 2.2, intro * 0.38, false, true);
  g.dot(102, 152, 4.4, P.cyan, Math.max(intro * 0.55, tDef), true, 8);
  if (tChain > 0.01) g.dot(102, 276, 4.4, P.gold, tChain, true, 8);
  if (tSplit > 0.01) g.dot(102, 412, 4.4, P.gold, tSplit, true, 8);
  if (tFact > 0.01) g.dot(102, 548, 4.4, P.cyan, tFact, true, 8);
  if (tFinal > 0.01) g.dot(102, 712, 5.4, P.gold, tFinal, true, 12);

  const a1 = Math.max(intro * 0.55, tDef) * mix(1.0, 0.56, tChain);
  const a2 = tChain * mix(1.0, 0.58, tSplit);
  const a3 = tSplit * mix(1.0, 0.58, tFact);
  const a4 = tFact * mix(1.0, 0.60, tFinal);

  // Row 1 (y = 152): Definition as (-1) power
  g.tex(`\\textcolor{${P.cyan}}{g(z)} = \\frac{1}{1 + e^{-z}} = \\bigl(1 + e^{-z}\\bigr)^{-1}`, leftX, 152, 34, 'formula', {
    a: a1,
    align: 'left',
    write: on(b, 'setupDef', 44),
    glow: 6 * tPow * (1 - tChain),
  });

  // Row 2 (y = 276): Chain rule & double-negative cancellation
  if (tChain > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{g'(z)} = -\\bigl(1 + e^{-z}\\bigr)^{-2}\\bigl(-e^{-z}\\bigr) = \\frac{\\textcolor{${P.gold}}{e^{-z}}}{\\bigl(1 + e^{-z}\\bigr)^2}`, leftX, 276, 31, 'formula', {a: a2, align: 'left', write: on(b, 'stepChain', 48)});
  }

  // Row 3 (y = 412): Numerator algebraic split
  if (tSplit > 0.005) {
    g.tex(`\\phantom{g'(z)} = \\frac{1}{1 + e^{-z}} \\cdot \\frac{\\textcolor{${P.gold}}{(1 + e^{-z}) - 1}}{1 + e^{-z}}`, leftX, 412, 33, 'formula', {a: a3, align: 'left', write: on(b, 'stepSplit', 46)});
  }

  // Row 4 (y = 548): Factor into product
  if (tFact > 0.005) {
    g.tex(`\\phantom{g'(z)} = \\textcolor{${P.cyan}}{\\frac{1}{1 + e^{-z}}}\\left(1 - \\textcolor{${P.cyan}}{\\frac{1}{1 + e^{-z}}}\\right)`, leftX, 548, 33, 'formula', {a: a4, align: 'left', write: on(b, 'stepFactor', 46)});
  }

  // Row 5 (y = 712): Grand Identity Spotlight
  if (tFinal > 0.005) {
    const barW = 660 * tFinal;
    g.line([leftX, 642, leftX + barW, 642], P.gold, 1.8, tFinal * 0.55, false, true);
    g.tex(`\\textcolor{${P.gold}}{g'(z)} = \\textcolor{${P.cyan}}{g(z)}\\bigl(1 - \\textcolor{${P.cyan}}{g(z)}\\bigr)`, leftX + 345, 712, 48, 'formula', {a: tFinal, write: on(b, 'stepFinal', 46), glow: 14});
    g.line([leftX + 46, 778, leftX + 46 + 600 * tFinal, 778], P.cyan, 2.4, tFinal * 0.78, false, true, false, 10);
  }

  // --- RIGHT HALF (x = 1050..1820): Synchronized g(z) & g'(z) Bell Curve + Gliding Tangent ---
  drawAxes2D(g, S09_AX, {
    a: intro,
    xTicks: [-4, -2, 0, 2, 4],
    yTicks: [0, 0.25, 0.5, 1],
    yFmt: (v) => (v === 0.25 ? '0.25' : v === 0.5 ? '0.5' : String(v)),
    gridAlpha: 0.12,
    main: true,
  });
  g.tex(`z`, S09_AX.x1 + 30, S09_AX.y0, 28, 'formula', {color: P.gloss, a: intro});
  const sx0 = S09_AX.px(0);
  g.line([sx0, S09_AX.y0, sx0, S09_AX.y1], P.axis, 1.4, intro * 0.45, false, false, true);

  // Cyan Sigmoid curve g(z)
  drawCurve2D(g, S09_AX, sigmoid, {
    color: P.cyan,
    st: 4.0,
    a: intro,
    glow: 12,
    xMin: -5.0,
    xMax: 5.0,
    main: true,
  });
  g.tex(`\\textcolor{${P.cyan}}{g(z)}`, S09_AX.px(3.75), S09_AX.py(sigmoid(3.75)) - 34, 28, 'formula', {a: intro});

  // Golden bell-shaped derivative curve g'(z) = g(z)(1 - g(z))
  const derivCurveA = Math.max(intro * 0.32, tChain * 0.75, tFinal);
  drawCurve2D(g, S09_AX, sigmoidPrime, {
    color: P.gold,
    st: 4.0,
    a: derivCurveA,
    t: Math.max(0.25, Math.max(tDef, tChain)),
    glow: 14 * Math.max(tChain, tPeak),
    xMin: -5.0,
    xMax: 5.0,
    main: true,
  });
  g.tex(`\\textcolor{${P.gold}}{g'(z)}`, S09_AX.px(2.65), S09_AX.py(sigmoidPrime(2.65)) - 36, 28, 'formula', {
    a: derivCurveA,
  });

  // Smooth gliding tangent probe sweeping z in [-3.2, 3.2] and locking cleanly at z = 0 on peakSlope (maxDelta = 0!)
  const sweepZ = 3.2 * Math.sin((b.frame / 60) * 0.48);
  const zProbe = mix(sweepZ, 0, tPeak);
  const gVal = sigmoid(zProbe);
  const gpVal = sigmoidPrime(zProbe);
  const psx = S09_AX.px(zProbe);
  const psyG = S09_AX.py(gVal);
  const psyGp = S09_AX.py(gpVal);

  const dz = 1.25;
  const tx0 = S09_AX.px(zProbe - dz);
  const ty0 = S09_AX.py(gVal - gpVal * dz);
  const tx1 = S09_AX.px(zProbe + dz);
  const ty1 = S09_AX.py(gVal + gpVal * dz);
  const tanA = Math.max(intro * 0.45, tChain);
  g.line([tx0, ty0, tx1, ty1], P.gold, 3.4, tanA, false, true, false, 12);

  g.line([psx, psyG, psx, psyGp], P.gold, 2.0, tanA * 0.8, false, false, true, 6);
  drawGlowDot(g, psx, psyG, 7.4, P.cyan, {a: tanA, glow: 12});
  drawGlowDot(g, psx, psyGp, 8.0, P.gold, {a: tanA, glow: 14});

  // Peak slope 0.25 highlight at z = 0
  if (tPeak > 0.01) {
    const syPeak = S09_AX.py(0.25);
    g.line([S09_AX.x0, syPeak, sx0, syPeak], P.gold, 2.0, tPeak * 0.85, false, false, true, 8);
    drawRing(g, sx0, syPeak, 15, P.gold, {st: 2.6, a: tPeak, glow: 14});
    g.tex(`g'(0) = \\textcolor{${P.gold}}{0.25}`, sx0 + 26, syPeak - 40, 29, 'formula', {
      a: tPeak,
      align: 'left',
      glow: 10,
    });
    safeText(g, 'Saturation', S09_AX.px(-3.55), S09_AX.py(0.14), 21, 'gloss', {
      color: P.gloss,
      a: tPeak * 0.92,
    });
  }
}

// ===========================================================================
// s10 · l03_30_why_sigmoid_glm_preview
// Left: 3 smooth monotonic S-curves -> alternatives dim ->
// Right: 2 golden light beams illuminating GLM Exponential Family & Strict Global Concavity
// ===========================================================================
const S10_AX = createAxes2D({
  x0: 115,
  y0: 755,
  x1: 1065,
  y1: 205,
  xRange: [-5.2, 5.2],
  yRange: [-0.06, 1.12],
});

const S10_CONCAVE_AX = createAxes2D({
  x0: 1275,
  y0: 695,
  x1: 1785,
  y1: 525,
  xRange: [-2.4, 2.4],
  yRange: [0, 1.15],
});

function whySigmoidGlmPreview(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tHero = on(b, 'heroSigmoid', 48);
  const tOther = on(b, 'otherCurves', 48);
  const tFocus = on(b, 'focus', 44);
  const tGlm = on(b, 'reasonGlm', 54);
  const tConc = on(b, 'reasonConcave', 54);

  // Top-left hero Sigmoid formula hovering above the curve comparison plot (y = 104)
  if (tHero > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{g(z)} = \\frac{1}{1 + e^{-z}}`, 590, 104, 44, 'formula', {
      a: tHero,
      write: on(b, 'heroSigmoid', 44),
      glow: 12,
    });
  }

  // Left 2D S-curve comparison axes
  drawAxes2D(g, S10_AX, {
    a: intro,
    xTicks: [-4, -2, 0, 2, 4],
    yTicks: [0, 0.5, 1],
    yFmt: (v) => (v === 0.5 ? '0.5' : String(v)),
    gridAlpha: 0.11,
    main: true,
  });
  g.tex(`z`, S10_AX.x1 + 28, S10_AX.y0, 28, 'formula', {color: P.gloss, a: intro});

  const sy1 = S10_AX.py(1);
  g.line([S10_AX.x0, sy1, S10_AX.x1, sy1], P.axis, 1.3, intro * 0.45, false, false, true);

  // Alternative curves dim smoothly when hero Sigmoid takes spotlight
  const altA = Math.max(intro * 0.35, tOther) * mix(1.0, 0.22, tFocus);
  drawCurve2D(g, S10_AX, smoothStepSquash, {
    color: P.purple,
    st: 2.6,
    a: altA,
    t: Math.max(0.25, tOther),
    dashed: true,
    glow: 0,
    xMin: -5.0,
    xMax: 5.0,
    main: true,
  });
  drawCurve2D(g, S10_AX, arctanSquash, {
    color: P.orange,
    st: 2.6,
    a: altA,
    t: Math.max(0.25, tOther),
    glow: 0,
    xMin: -5.0,
    xMax: 5.0,
    main: true,
  });

  if (altA > 0.12) {
    g.tex(`\\frac{1}{\\pi}\\arctan(z)+\\frac{1}{2}`, S10_AX.px(2.35), S10_AX.py(0.68), 23, 'formula', {
      color: P.orange,
      a: altA,
      align: 'left',
    });
    g.tex(`\\frac{1}{2}(1+\\tanh z)`, S10_AX.px(-3.65), S10_AX.py(0.24), 23, 'formula', {
      color: P.purple,
      a: altA,
      align: 'left',
    });
  }

  // Luminous Hero Sigmoid Curve
  drawCurve2D(g, S10_AX, sigmoid, {
    color: P.cyan,
    st: 4.6,
    a: intro,
    glow: 16 * Math.max(0.4, tHero),
    xMin: -5.0,
    xMax: 5.0,
    main: true,
  });
  drawGlowDot(g, S10_AX.px(0), S10_AX.py(0.5), 7.8, P.gold, {a: intro, glow: 14});

  // --- RIGHT HALF: Two Golden Light Beams & Clean Mathematical Insights ---
  const beamSrc: Point = [S10_AX.x1 + 12, S10_AX.py(0.55)];

  // Reason 1 (Upper Right, y = 240..400): GLM Canonical Link
  if (tGlm > 0.005) {
    g.bezier(beamSrc, [1135, 380], [1165, 292], [1230, 292], P.gold, {
      st: 3.0,
      a: tGlm * 0.92,
      t: tGlm,
      arrow: true,
      glow: 12,
      main: true,
    });
    g.gradRect([1248, 252, 166, 80], P.purple, P.blue, {
      dir: 'x',
      line: P.purple,
      st: 1.8,
      a: tGlm * 0.30,
      main: true,
    });
    g.rect([1248, 252, 166, 80], P.purple, 1.8, tGlm * 0.9, true);
    safeText(g, 'Bernoulli', 1331, 292, 23, 'anchor', {color: P.white, a: tGlm, weight: 700});

    g.line([1424, 292, 1488, 292], P.gold, 2.6, tGlm, true, false, false, 8);

    g.gradRect([1498, 252, 130, 80], P.gold, P.cyan, {
      dir: 'x',
      line: P.gold,
      st: 1.8,
      a: tGlm * 0.25,
      main: true,
    });
    g.rect([1498, 252, 130, 80], P.gold, 1.8, tGlm * 0.9, true);
    g.tex(`\\eta = \\theta^T x`, 1563, 292, 25, 'formula', {color: P.white, a: tGlm});

    g.line([1638, 292, 1696, 292], P.cyan, 2.6, tGlm, true, false, false, 8);

    g.tex(`\\textcolor{${P.cyan}}{g(\\eta)}`, 1762, 292, 38, 'formula', {
      a: tGlm,
      write: on(b, 'reasonGlm', 42),
      glow: 12,
    });

    safeText(g, 'GLM Canonical', 1530, 380, 23, 'anchor', {
      color: P.gold,
      a: tGlm,
      weight: 700,
    });
  }

  // Reason 2 (Lower Right, y = 500..785): Strict Global Concavity
  if (tConc > 0.005) {
    g.bezier(beamSrc, [1135, 535], [1165, 610], [1245, 610], P.gold, {
      st: 3.0,
      a: tConc * 0.92,
      t: tConc,
      arrow: true,
      glow: 12,
      main: true,
    });

    const concaveFn = (t: number) => 1.0 - 0.165 * t * t;
    g.line([S10_CONCAVE_AX.x0, S10_CONCAVE_AX.y0, S10_CONCAVE_AX.x1 + 12, S10_CONCAVE_AX.y0], P.gloss, 1.8, tConc * 0.78, true);
    drawCurve2D(g, S10_CONCAVE_AX, concaveFn, {
      color: P.green,
      st: 4.0,
      a: tConc,
      t: tConc,
      glow: 12,
      xMin: -2.25,
      xMax: 2.25,
      main: true,
    });

    const peakX = S10_CONCAVE_AX.px(0);
    const peakY = S10_CONCAVE_AX.py(1.0);
    g.line([peakX, peakY, peakX, S10_CONCAVE_AX.y0], P.gold, 1.8, tConc * 0.75, false, false, true);
    drawRing(g, peakX, peakY, 13, P.gold, {st: 2.6, a: tConc, glow: 14});
    drawGlowDot(g, peakX, peakY, 6.2, P.white, {a: tConc, glow: 12});
    g.tex(`\\max\\,\\textcolor{${P.purple}}{\\ell(\\theta)}`, peakX + 94, peakY - 10, 29, 'formula', {
      a: tConc,
      write: on(b, 'reasonConcave', 42),
      glow: 8,
    });
    g.tex(`\\textcolor{${P.gold}}{\\theta^*}`, peakX, S10_CONCAVE_AX.y0 + 28, 28, 'formula', {a: tConc});

    safeText(g, 'Global Concavity', 1530, 772, 23, 'anchor', {
      color: P.green,
      a: tConc,
      weight: 700,
    });
  }
}

// ---------------------------------------------------------------------------
// Export Act 3 Scene Table
// ---------------------------------------------------------------------------
const scenes: Record<string, Draw> = {
  l03_21_framework_to_classification: frameworkToClassification,
  l03_22_binary_classes_examples: binaryClassesExamples,
  l03_23_tempting_linear_threshold: temptingLinearThreshold,
  l03_24_single_point_breaks_ols: singlePointBreaksOls,
  l03_25_unbounded_output_absurdity: unboundedOutputAbsurdity,
  l03_26_sigmoid_definition: sigmoidDefinition,
  l03_27_classification_linear_failure: classificationLinearFailurePaper,
  l03_28_sigmoid_3d_probability_ramp: sigmoid3dProbabilityRamp,
  l03_29_sigmoid_derivative_proof: sigmoidDerivativeProof,
  l03_30_why_sigmoid_glm_preview: whySigmoidGlmPreview,
};

export const paintAct3 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
