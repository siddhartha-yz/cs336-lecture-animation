// Stanford CS229 L03 · Act 3 (Binary Classification, OLS Leverage Failure & Sigmoid) — Refined 3B1B Cinema v3.
// 10 scenes (l03_21..l03_30): Probabilistic pipeline reuse -> Binary classes 0/1 examples ->
// Linear thresholding temptation -> Far-right positive point leverage breaking OLS ->
// Unbounded output absurdity (-0.4, 2.3) -> Sigmoid squashing machine ->
// Archival #F2F1EC paper card comparing OLS vs Sigmoid & Ma & Ng p. 22 asymptotes ->
// 3D Sigmoid probability cliff over 2D feature space (cinema3d.ts) ->
// Exact algebraic proof g'(z) = g(z)(1 - g(z)) with live tangent slope ->
// Why Sigmoid (GLM canonical link & global concavity preview).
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
  drawCurve2D,
  drawGlowDot,
  drawRing,
  drawCross,
  on,
  onAt,
  phaseSwap,
  safeText,
} from '../../kit';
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
// Local Cinema v3 Vector Glyphs (100% PALETTE compliant, zero glass cards)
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
    // Crisp exclamation mark on spam envelope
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
    // Smooth benign boundary with calm nucleus
    drawRing(g, cx, cy, r, color, {st: 2.6, a, glow, segs: 32, main: true});
    drawRing(g, cx, cy, r * 0.42, color, {st: 1.6, a: a * 0.65, glow: glow * 0.4, segs: 20});
  } else {
    // Irregular spiky malignant boundary with bright active core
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

// ===========================================================================
// s01 · l03_21_framework_to_classification (1450f)
// Horizontal dual-track probability modeling pipeline: Continuous -> Discrete
// ===========================================================================
function frameworkToClassification(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.6});
  const intro = b.intro(0.5);
  const tTwo = on(b, 'twoSteps', 42);
  const tProb = on(b, 'probModel', 46);
  const tMle = on(b, 'mleStep', 44);
  const tGauss = on(b, 'gaussianTrack', 46);
  const tBeam = on(b, 'transferBeam', 56);
  const tBin = on(b, 'binaryTrack', 52);

  // Top unified formula representing the universal 2-step probabilistic skeleton (y = 90)
  if (tProb > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{p(y \\mid x;\\,\\theta)} \\;\\xrightarrow{\\;\\textcolor{${P.gold}}{\\text{MLE}}\\;}\\; \\max_{\\textcolor{${P.gold}}{\\theta}}\\,\\textcolor{${P.purple}}{\\ell(\\theta)}`, 960, 90, 44, 'formula', {a: tProb, write: on(b, 'probModel', 46), glow: 8 * tMle});
  }

  // Three horizontal milestone columns across the canvas
  const col1X = 330; // Target space y
  const col2X = 940; // Step 1: Probabilistic Assumption
  const col3X = 1560; // Step 2: MLE -> Algorithm

  // Column backbone header ticks (minimal borderless typographic guides, no PPT bar)
  const colGuideA = Math.max(intro * 0.45, tTwo) * 0.85;
  safeText(g, '目标空间 · Target', col1X, 182, 22, 'gloss', {color: P.gloss, a: colGuideA});
  safeText(g, '① 概率假设 · Assumption', col2X, 182, 22, 'anchor', {color: P.gold, a: Math.max(colGuideA * 0.7, tProb)});
  safeText(g, '② 极大似然 · MLE Algorithm', col3X, 182, 22, 'anchor', {color: P.purple, a: Math.max(colGuideA * 0.7, tMle)});

  // --- UPPER TRACK (y = 305): Continuous Regression (dims gracefully when transferring to classification) ---
  const upY = 305;
  const upA = intro * mix(1.0, 0.34, tBeam * 0.85);
  const boxH = 104;

  // Track 1 Node 1: y in R (continuous number line glyph inside gradient accent bar)
  g.gradRect([col1X - 155, upY - boxH * 0.5, 310, boxH], P.blue, P.cyan, {
    dir: 'x',
    line: P.lightCyan,
    st: 1.8,
    a: upA * 0.36,
    main: true,
  });
  g.rect([col1X - 155, upY - boxH * 0.5, 310, boxH], P.lightCyan, 1.8, upA * 0.85, true);
  g.tex(`y \\in \\mathbb{R}`, col1X, upY - 12, 34, 'formula', {color: P.white, a: upA});
  safeText(g, '连续实数 · Continuous', col1X, upY + 28, 20, 'gloss', {color: P.lightCyan, a: upA * 0.92});

  // Flow arrow 1 -> 2 (upper)
  const arr1A = upA * Math.max(0.35, tGauss);
  g.line([col1X + 168, upY, col2X - 208, upY], P.lightCyan, 2.6, arr1A, true, true, false, 6);

  // Track 1 Node 2: Gaussian Assumption
  const gNodeA = upA * Math.max(0.45, tGauss);
  g.gradRect([col2X - 195, upY - boxH * 0.5, 390, boxH], P.purple, P.blue, {
    dir: 'x',
    line: P.purple,
    st: 1.8,
    a: gNodeA * 0.32,
    main: true,
  });
  g.rect([col2X - 195, upY - boxH * 0.5, 390, boxH], P.purple, 1.8, gNodeA * 0.85, true);
  g.tex(`\\varepsilon^{(i)} \\sim \\mathcal{N}(0,\\,\\sigma^2)`, col2X, upY - 12, 30, 'formula', {color: P.white, a: gNodeA});
  safeText(g, '高斯误差假设 · Gaussian', col2X, upY + 28, 20, 'gloss', {color: P.gloss, a: gNodeA * 0.92});

  // Flow arrow 2 -> 3 (upper)
  g.line([col2X + 208, upY, col3X - 188, upY], P.purple, 2.6, gNodeA, true, true, false, 6);

  // Track 1 Node 3: Least Squares
  const lsA = upA * Math.max(0.38, tGauss);
  g.gradRect([col3X - 175, upY - boxH * 0.5, 350, boxH], P.green, P.cyan, {
    dir: 'x',
    line: P.green,
    st: 1.8,
    a: lsA * 0.3,
    main: true,
  });
  g.rect([col3X - 175, upY - boxH * 0.5, 350, boxH], P.green, 1.8, lsA * 0.85, true);
  g.tex(`\\min_\\theta \\sum (h_\\theta(x)-y)^2`, col3X, upY - 12, 24, 'formula', {color: P.white, a: lsA});
  safeText(g, '最小二乘回归 · Least Squares', col3X, upY + 28, 20, 'gloss', {color: P.green, a: lsA * 0.92});

  // --- GOLDEN METHODOLOGY TRANSFER RIBBONS (y = 365..555) ---
  const loY = 615;
  if (tBeam > 0.005) {
    // Two vertical luminous golden zoomRibbons porting Step 1 & Step 2 to the discrete battlefield!
    g.zoomRibbon([col2X - 135, col2X + 135, upY + 58], [col2X - 165, col2X + 165, loY - 58], P.gold, {
      fill2: P.cyan,
      line: P.gold,
      st: 2.2,
      a: tBeam * 0.88,
      fillAlpha: 0.24,
      t: tBeam,
      glow: 12,
      main: true,
    });
    g.zoomRibbon([col3X - 120, col3X + 120, upY + 58], [col3X - 150, col3X + 150, loY - 58], P.gold, {
      fill2: P.green,
      line: P.gold,
      st: 2.2,
      a: tBeam * 0.88,
      fillAlpha: 0.24,
      t: tBeam,
      glow: 12,
      main: true,
    });
    safeText(g, '复用同一套两步方法论', 1250, (upY + loY) * 0.5, 22, 'anchor', {
      color: P.gold,
      a: tBeam * 0.96,
      weight: 700,
    });
  }

  // --- LOWER TRACK (y = 615): Discrete Binary Classification -> Logistic Regression ---
  const loBaseA = Math.max(intro * 0.16, tBeam * 0.55, tBin);
  const loHiA = Math.max(tBeam * 0.45, tBin);

  // Track 2 Node 1: y in {0, 1}
  g.gradRect([col1X - 155, loY - boxH * 0.5, 310, boxH], P.coral, P.green, {
    dir: 'x',
    line: P.cyan,
    st: 2.2,
    a: loBaseA * 0.2,
    glow: 10 * tBin,
    main: true,
  });
  g.rect([col1X - 155, loY - boxH * 0.5, 310, boxH], P.cyan, 2.4, loBaseA * 0.95, true, false, 10 * tBin);
  g.tex(`y \\in \\{\\textcolor{${P.coral}}{0},\\; \\textcolor{${P.green}}{1}\\}`, col1X, loY - 12, 34, 'formula', {
    a: loBaseA,
    write: tBin > 0.01 ? on(b, 'binaryTrack', 44) : 1,
    glow: 8 * tBin,
  });
  safeText(g, '离散二分类 · Discrete', col1X, loY + 28, 20, 'anchor', {color: P.cyan, a: loBaseA * 0.96});

  // Flow arrow 1 -> 2 (lower)
  g.line([col1X + 168, loY, col2X - 208, loY], P.cyan, 3.0, loHiA, true, true, false, 10 * tBin);

  // Track 2 Node 2: New Probability Assumption
  g.gradRect([col2X - 195, loY - boxH * 0.5, 390, boxH], P.cyan, P.purple, {
    dir: 'x',
    line: P.gold,
    st: 2.2,
    a: loHiA * 0.32,
    glow: 10 * tBin,
    main: true,
  });
  g.rect([col2X - 195, loY - boxH * 0.5, 390, boxH], P.gold, 2.2, loHiA * 0.95, true, false, 10 * tBin);
  g.tex(`p(\\textcolor{${P.green}}{y} \\mid \\textcolor{${P.cyan}}{x};\\,\\textcolor{${P.gold}}{\\theta}) = \\,?`, col2X, loY - 12, 32, 'formula', {a: loHiA, glow: 6 * tBin});
  safeText(g, '新离散概率假设 · New Model', col2X, loY + 28, 20, 'anchor', {color: P.gold, a: loHiA * 0.96});

  // Flow arrow 2 -> 3 (lower)
  g.line([col2X + 208, loY, col3X - 188, loY], P.gold, 3.0, loHiA, true, true, false, 10 * tBin);

  // Track 2 Node 3: Logistic Regression
  g.gradRect([col3X - 175, loY - boxH * 0.5, 350, boxH], P.cyan, P.green, {
    dir: 'x',
    line: P.green,
    st: 2.4,
    a: loHiA * 0.36,
    glow: 12 * tBin,
    main: true,
  });
  g.rect([col3X - 175, loY - boxH * 0.5, 350, boxH], P.green, 2.4, loHiA * 0.98, true, false, 12 * tBin);
  g.tex(`\\textcolor{${P.cyan}}{h_\\theta(x) = g(\\theta^T x)}`, col3X, loY - 12, 29, 'formula', {a: loHiA, glow: 8 * tBin});
  safeText(g, '逻辑回归 · Logistic Regression', col3X, loY + 28, 20, 'anchor', {color: P.green, a: loHiA * 0.98, weight: 700});

  // Bottom understated bilingual anchor (y = 834 << 890)
  bilingualAnchor(g, 'Probabilistic Framework', '从连续回归到离散二分类', 960, 834, intro * 0.92, {
    size: 24,
    enColor: P.cyan,
    zhColor: P.gloss,
  });
}

// ===========================================================================
// s02 · l03_22_binary_classes_examples (1360f)
// Borderless twin horizontal tracks for y = 0 (-) and y = 1 (+) + Email & Tumor examples
// ===========================================================================
function binaryClassesExamples(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.5});
  const intro = b.intro(0.5);
  const tSet = on(b, 'binarySet', 44);
  const tNeg = on(b, 'negClass', 42);
  const tPos = on(b, 'posClass', 42);
  const tSamp = on(b, 'sampleLabel', 42);
  const tSpam = on(b, 'spamEx', 46);
  const tTumor = on(b, 'tumorEx', 46);

  // Top centered unified equation (y = 98)
  const setA = Math.max(intro * 0.45, tSet);
  const [setOut, sampIn] = phaseSwap(tSamp);
  if (setOut > 0.005) {
    g.tex(`y \\in \\{\\,\\textcolor{${P.coral}}{0},\\; \\textcolor{${P.green}}{1}\\,\\}`, 960, 98, 52, 'formula', {
      a: setA * setOut,
      write: on(b, 'binarySet', 44),
      glow: 10,
    });
  }
  if (sampIn > 0.005) {
    g.tex(`\\textcolor{${P.white}}{y^{(i)}} \\in \\{\\,\\textcolor{${P.coral}}{0\\,(-)},\\; \\textcolor{${P.green}}{1\\,(+)}\\,\\}`, 960, 98, 50, 'formula', {
      a: sampIn,
      write: 1,
      glow: 10,
    });
  }

  // Twin borderless horizontal tracks (y = 335 for 0/-, y = 595 for 1/+)
  const yNeg = 335;
  const yPos = 595;
  const xStart = 210;
  const xEnd = 1710;

  // --- Negative Track (y = 335): 0 (-) ---
  const negA = Math.max(intro * 0.35, tNeg);
  g.line([xStart + 140, yNeg, xEnd, yNeg], P.coral, 2.2, negA * 0.48, false, true);
  drawRing(g, xStart + 58, yNeg, 42, P.coral, {st: 3.6, a: negA, glow: 12, main: true});
  g.tex(`\\textcolor{${P.coral}}{0}`, xStart + 58, yNeg, 38, 'formula', {a: negA});
  drawMinusGlyph(g, xStart + 114, yNeg - 28, 12, P.coral, negA * 0.9, 3.0, 8);
  safeText(g, '负类 · Negative', xStart + 215, yNeg - 34, 24, 'anchor', {
    color: P.coral,
    a: negA,
    align: 'left',
    weight: 700,
  });
  safeText(g, '记作减号', xStart + 215, yNeg + 30, 20, 'gloss', {
    color: P.gloss,
    a: negA * 0.88,
    align: 'left',
  });

  // --- Positive Track (y = 595): 1 (+) ---
  const posA = Math.max(intro * 0.35, tPos);
  g.line([xStart + 140, yPos, xEnd, yPos], P.green, 2.2, posA * 0.52, false, true);
  g.dot(xStart + 58, yPos, 42, P.green, posA * 0.24, true, 14);
  drawRing(g, xStart + 58, yPos, 42, P.green, {st: 3.6, a: posA, glow: 14, main: true});
  g.tex(`\\textcolor{${P.green}}{1}`, xStart + 58, yPos, 38, 'formula', {a: posA});
  drawPlusGlyph(g, xStart + 114, yPos - 28, 12, P.green, posA * 0.95, 3.0, 10);
  safeText(g, '正类 · Positive', xStart + 215, yPos - 34, 24, 'anchor', {
    color: P.green,
    a: posA,
    align: 'left',
    weight: 700,
  });
  safeText(g, '记作加号', xStart + 215, yPos + 30, 20, 'gloss', {
    color: P.gloss,
    a: posA * 0.88,
    align: 'left',
  });

  // Subtle vertical dividers organizing the two real-world columns (Email Spam & Breast Cancer)
  const xSpam = 955;
  const xTumor = 1465;
  if (tSpam > 0.01) {
    g.line([715, 215, 715, 725], P.axis, 1.4, tSpam * 0.45, false, false, true);
    bilingualAnchor(g, 'Email Spam', '垃圾邮件过滤', xSpam, 218, tSpam, {
      size: 23,
      enColor: P.cyan,
      zhColor: P.white,
    });
    // Normal email on y = 0 track
    drawEnvelopeGlyph(g, xSpam - 72, yNeg, 74, 48, P.coral, tSpam, false, 8);
    safeText(g, '正常邮件', xSpam + 64, yNeg - 14, 23, 'anchor', {color: P.white, a: tSpam});
    safeText(g, 'Normal Mail', xSpam + 64, yNeg + 20, 20, 'gloss', {color: P.coral, a: tSpam * 0.9});
    // Spam email on y = 1 track
    drawEnvelopeGlyph(g, xSpam - 72, yPos, 74, 48, P.green, tSpam, true, 12);
    safeText(g, '垃圾邮件', xSpam + 64, yPos - 14, 23, 'anchor', {color: P.white, a: tSpam});
    safeText(g, 'Spam Mail', xSpam + 64, yPos + 20, 20, 'gloss', {color: P.green, a: tSpam * 0.95});
  }

  if (tTumor > 0.01) {
    g.line([1215, 215, 1215, 725], P.axis, 1.4, tTumor * 0.45, false, false, true);
    bilingualAnchor(g, 'Tumor Diagnosis', '乳腺癌良恶性', xTumor, 218, tTumor, {
      size: 23,
      enColor: P.gold,
      zhColor: P.white,
    });
    // Benign tumor on y = 0 track
    drawCellClusterGlyph(g, xTumor - 74, yNeg, 28, P.coral, tTumor, false, 8);
    safeText(g, '良性肿瘤', xTumor + 64, yNeg - 14, 23, 'anchor', {color: P.white, a: tTumor});
    safeText(g, 'Benign', xTumor + 64, yNeg + 20, 20, 'gloss', {color: P.coral, a: tTumor * 0.9});
    // Malignant tumor on y = 1 track
    drawCellClusterGlyph(g, xTumor - 74, yPos, 28, P.green, tTumor, true, 12);
    safeText(g, '恶性肿瘤', xTumor + 64, yPos - 14, 23, 'anchor', {color: P.white, a: tTumor});
    safeText(g, 'Malignant', xTumor + 64, yPos + 20, 20, 'gloss', {color: P.green, a: tTumor * 0.95});
  }

  // Bottom bilingual anchor (y = 834)
  bilingualAnchor(g, 'Binary Classification Labels', '样本标签非 0 即 1', 960, 834, intro * 0.92, {
    size: 24,
    enColor: P.gold,
    zhColor: P.gloss,
  });
}

// ===========================================================================
// s03 · l03_23_tempting_linear_threshold (1238f)
// Compact 2D scatter + clean OLS line + 0.5 golden threshold -> seemingly clean split
// ===========================================================================
const S03_AX = createAxes2D({
  x0: 255,
  y0: 702,
  x1: 1655,
  y1: 200,
  xRange: [0, 6.2],
  yRange: [-0.12, 1.18],
});

function temptingLinearThreshold(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.5});
  const intro = b.intro(0.5);
  const tPts = on(b, 'scatter', 40);
  const tOls = on(b, 'olsLine', 56);
  const tThr = on(b, 'thresh05', 46);
  const tReg = on(b, 'predRegions', 46);
  const tSplit = on(b, 'splitPoint', 44);

  // Top floating unified decision rule (y = 86)
  if (tThr > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{h_\\theta(x) = \\theta^T x} \\;\\ge\\; \\textcolor{${P.gold}}{0.5} \\;\\Longrightarrow\\; \\hat{y} = \\textcolor{${P.green}}{1}`, 960, 86, 40, 'formula', {a: tThr, write: on(b, 'thresh05', 44), glow: 8 * tSplit});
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
  g.tex(`\\textcolor{${P.cyan}}{x}`, S03_AX.x1 + 42, S03_AX.y0, 30, 'formula', {a: intro});
  safeText(g, '肿瘤大小', S03_AX.x1 - 54, S03_AX.y0 + 54, 21, 'gloss', {color: P.gloss, a: intro * 0.88});
  g.tex(`\\textcolor{${P.green}}{y}`, S03_AX.x0 - 20, S03_AX.y1 - 36, 30, 'formula', {a: intro});

  // Subtle horizontal tracks at y = 0 and y = 1
  const sy0 = S03_AX.py(0);
  const sy1 = S03_AX.py(1);
  const syHalf = S03_AX.py(0.5);
  g.line([S03_AX.x0, sy0, S03_AX.x1, sy0], P.coral, 1.3, intro * 0.25, false, false, true);
  g.line([S03_AX.x0, sy1, S03_AX.x1, sy1], P.green, 1.3, intro * 0.25, false, false, true);

  // Soft prediction bands along baseline when predRegions enters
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
    g.tex(`\\hat{y} = \\textcolor{${P.coral}}{0}`, mix(S03_AX.x0, sxStar, 0.48), mix(sy0, syHalf, 0.48), 30, 'formula', {
      a: tReg * 0.92,
    });
    g.tex(`\\hat{y} = \\textcolor{${P.green}}{1}`, mix(sxStar, S03_AX.x1, 0.56), mix(syHalf, sy1, 0.52), 30, 'formula', {
      a: tReg * 0.92,
    });
  }

  // Exact OLS fitted line (TUMOR_OLS_CLEAN)
  if (tOls > 0.005) {
    drawCurve2D(g, S03_AX, TUMOR_OLS_CLEAN.evalAt, {
      color: P.cyan,
      st: 3.8,
      a: tOls,
      t: tOls,
      glow: 12,
      xMin: 1.08,
      xMax: 5.05,
      main: true,
    });
    // Clean label along upper right of OLS line
    const lx = S03_AX.px(4.9);
    const ly = S03_AX.py(TUMOR_OLS_CLEAN.evalAt(4.9));
    g.tex(`\\textcolor{${P.cyan}}{h_\\theta(x)}`, lx + 46, ly - 10, 28, 'formula', {a: tOls * 0.95, align: 'left'});
  }

  // Golden horizontal threshold line y = 0.5
  if (tThr > 0.005) {
    const xEndThr = mix(S03_AX.x0, S03_AX.x1, tThr);
    g.line([S03_AX.x0, syHalf, xEndThr, syHalf], P.gold, 2.6, tThr * 0.92, false, true, true, 10);
    safeText(g, '门槛 0.5', S03_AX.x1 - 54, syHalf - 24, 21, 'anchor', {color: P.gold, a: tThr * 0.95});
  }

  // Vertical decision split dropping from (x*, 0.5) to x-axis
  if (tSplit > 0.005) {
    const curY = mix(syHalf, S03_AX.y0, tSplit);
    g.line([sxStar, syHalf, sxStar, curY], P.green, 3.2, tSplit, false, true, false, 12);
    drawRing(g, sxStar, syHalf, 12, P.gold, {st: 2.8, a: tSplit, glow: 14});
    g.dot(sxStar, syHalf, 5.2, P.white, tSplit, false, 8);
    g.tex(`x^* = ${xStar.toFixed(2)}`, sxStar + 18, S03_AX.y0 - 34, 24, 'formula', {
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
    const px = S03_AX.px(xv);
    const py = S03_AX.py(yv);
    drawRing(g, px, py, 11.5, P.coral, {st: 3.4, a: pa, glow: 10, main: true});
  });
  TUMOR_POS_4.forEach(([xv, yv], idx) => {
    const pa = clamp(ptBaseA * 1.4 - idx * 0.08);
    const px = S03_AX.px(xv);
    const py = S03_AX.py(yv);
    drawGlowDot(g, px, py, 10.5, P.green, {a: pa, glow: 12, main: true});
  });

  // Bottom bilingual anchor (y = 834)
  bilingualAnchor(g, 'Linear Thresholding', '线性回归加 0.5 门槛 · 紧凑样本暂可切开', 960, 834, intro * 0.92, {
    size: 24,
    enColor: P.cyan,
    zhColor: P.gloss,
  });
}

// ===========================================================================
// s04 · l03_24_single_point_breaks_ols (1925f) — SHOWCASE PNG #1
// Smoothly widens x-axis -> Far-right positive malignant point acts as a giant lever ->
// Drags OLS line flat -> Sweeps 2 true malignant points into coral false-negative zone!
// ===========================================================================
function singlePointBreaksOls(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.4});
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
    x0: 205,
    y0: 702,
    x1: 1715,
    y1: 196,
    xRange: [0, curXMax],
    yRange: [-0.15, 1.24],
  });

  // Top floating unified equation using strict mutually exclusive phaseSwap (y = 82)
  const [eqOldA, eqNewA] = phaseSwap(tShift);
  if (eqOldA > 0.005) {
    g.tex(`\\min_{\\theta}\\;\\frac{1}{2}\\sum_{i=1}^{m}\\bigl(\\textcolor{${P.cyan}}{\\theta^T x^{(i)}} - y^{(i)}\\bigr)^2`, 960, 82, 38, 'formula', {a: intro * eqOldA, write: onAt(b, 16, 42)});
  }
  if (eqNewA > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{x^*_0 = ${TUMOR_OLS_CLEAN.thresholdX.toFixed(2)}} \\;\\longrightarrow\\; \\textcolor{${P.green}}{x^*_1 = ${TUMOR_OLS_BROKEN.thresholdX.toFixed(2)}} \\quad (\\textcolor{${P.coral}}{2\\text{ False Negatives}})`, 960, 82, 38, 'formula', {a: eqNewA, write: 1, glow: 10 * tFalse});
  }

  // Axes & dynamic floating-point ticks (base ticks always visible; extended ticks fade smoothly in)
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
  g.tex(`\\textcolor{${P.cyan}}{x}`, ax.x1 + 40, ax.y0, 30, 'formula', {a: intro});
  g.tex(`\\textcolor{${P.green}}{y}`, ax.x0 - 20, ax.y1 - 36, 30, 'formula', {a: intro});

  const sy0 = ax.py(0);
  const sy1 = ax.py(1);
  const syHalf = ax.py(0.5);
  g.line([ax.x0, syHalf, ax.x1, syHalf], P.gold, 2.2, intro * 0.85, false, true, true, 8);
  safeText(g, '0.5 门槛', ax.x1 - 52, syHalf - 24, 20, 'anchor', {color: P.gold, a: intro * 0.9});

  // --- Shaded False-Negative Misclassification Corridor [x0*, x1*] ---
  const xOld = TUMOR_OLS_CLEAN.thresholdX;
  const xNew = TUMOR_OLS_BROKEN.thresholdX;
  const xCur = mix(xOld, xNew, tShift);
  const sxOld = ax.px(xOld);
  const sxNew = ax.px(xNew);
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

  // Interpolated OLS line between clean and broken
  const curSlope = mix(TUMOR_OLS_CLEAN.slope, TUMOR_OLS_BROKEN.slope, tTilt);
  const curInter = mix(TUMOR_OLS_CLEAN.intercept, TUMOR_OLS_BROKEN.intercept, tTilt);
  const curEval = (x: number) => curInter + curSlope * x;

  if (tPull > 0.01) {
    // Vertical coral leverage spring pulling the extrapolated line down toward (16.8, 1)!
    const lineAtFar = curEval(fx);
    const clampedTopY = Math.max(ax.y1 + 8, ax.py(lineAtFar));
    const pullA = tPull * mix(1.0, 0.55, tFalse);
    if (pfy - clampedTopY > 14) {
      g.line([pfx, clampedTopY, pfx, pfy - 18], P.coral, 3.6, pullA, true, true, false, 14);
      safeText(g, '长杠杆下拉力', pfx - 26, clampedTopY + 26, 22, 'anchor', {
        color: P.coral,
        a: pullA * mix(0.95, 0.88, tShift),
        align: 'right',
        weight: 700,
      });
    }
  }

  // --- Original Clean OLS Line (stays as dimmed dashed ghost after tilt) + Dragged Green OLS Line ---
  const [oldLineA, newLineA] = crossfade(tTilt);
  // Original steep cyan line
  drawCurve2D(g, ax, TUMOR_OLS_CLEAN.evalAt, {
    color: P.cyan,
    st: 3.6,
    a: intro * Math.max(0.28, oldLineA),
    glow: 10 * oldLineA,
    dashed: tTilt > 0.5,
    xMin: 1.0,
    xMax: Math.min(curXMax, 5.2),
    main: true,
  });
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
      st: 4.0,
      a: newLineA,
      glow: 14 * newLineA,
      xMin: 0.4,
      xMax: 17.5,
      main: true,
    });
    // Crisp label neatly below green OLS line in wide open space
    const lblX = ax.px(10.8);
    const lblY = ax.py(curEval(10.8));
    safeText(g, '被拽平的新 OLS 直线', lblX, lblY + 38, 22, 'anchor', {
      color: P.green,
      a: newLineA * 0.96,
      weight: 700,
    });
  }

  // Original boundary marker (ghost dashed) & gliding new boundary
  g.line([sxOld, syHalf, sxOld, ax.y0], P.cyan, 2.2, intro * mix(0.92, 0.42, tShift), false, false, true);
  if (tShift > 0.01) {
    g.line([sxCur, syHalf, sxCur, ax.y0], P.coral, 3.4, tShift, false, true, false, 14);
    drawRing(g, sxCur, syHalf, 12, P.gold, {st: 2.8, a: tShift, glow: 14});
    g.dot(sxCur, syHalf, 5, P.white, tShift);
    // Horizontal boundary-shift arrow
    if (sxCur - sxOld > 18) {
      g.line([sxOld + 6, syHalf + 48, sxCur - 6, syHalf + 48], P.coral, 3.0, tShift, true, false, false, 10);
      safeText(g, '边界右移', (sxOld + sxCur) * 0.5 + 88, syHalf + 48, 21, 'anchor', {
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
    drawRing(g, ax.px(xv), ax.py(yv), 10.5, P.coral, {st: 3.2, a: intro, glow: 8, main: true});
  }
  for (const [xv, yv] of TUMOR_POS_4) {
    const px = ax.px(xv);
    const py = ax.py(yv);
    const isMis = xv < xNew; // 3.4 and 3.8!
    drawGlowDot(g, px, py, 9.8, P.green, {a: intro, glow: 10, main: true});
    if (isMis && tFalse > 0.01) {
      // Glowing coral false-negative alert ring + X marker!
      drawRing(g, px, py, 20, P.coral, {st: 2.8, a: tFalse, glow: 14});
      drawCross(g, px, py - 34, 11, P.coral, {st: 3.4, a: tFalse, glow: 12});
    }
  }
  if (tFalse > 0.01) {
    const midMisX = ax.px(3.6);
    safeText(g, '误判为 0（假阴性）', midMisX + 18, sy1 - 68, 22, 'anchor', {
      color: P.coral,
      a: tFalse,
      weight: 700,
    });
  }

  // Far-right legitimate malignant point (16.8, 1)
  if (tFar > 0.01) {
    const pulse = 1 + 0.14 * Math.sin(b.frame * 0.11);
    drawRing(g, pfx, pfy, 22 * pulse, P.green, {st: 2.4, a: tFar * 0.85, glow: 16});
    drawGlowDot(g, pfx, pfy, 12.5, P.green, {a: tFar, glow: 18, main: true});
    safeText(g, '新增远端正样本 (y = 1)', pfx + 14, pfy + 48, 22, 'anchor', {
      color: P.green,
      a: tFar,
      align: 'right',
      weight: 700,
    });
    if (tValid > 0.01) {
      safeText(g, '肿瘤极大 · 绝非错标', pfx + 14, pfy + 82, 20, 'gloss', {
        color: P.lightCyan,
        a: tValid * 0.92,
        align: 'right',
      });
    }
  }

  // Bottom bilingual anchor (y = 834)
  bilingualAnchor(g, 'Single-Point Leverage Breaks OLS', '单点杠杆压平最小二乘直线 · 绝不用线性回归做分类', 960, 834, intro * 0.94, {
    size: 24,
    enColor: P.coral,
    zhColor: P.white,
  });
}

// ===========================================================================
// s05 · l03_25_unbounded_output_absurdity (1701f)
// Extended y-range [-0.75, 2.65] showing OLS shooting to -0.4 and 2.3 -> Golden rails lock [0, 1]
// ===========================================================================
const S05_AX = createAxes2D({
  x0: 250,
  y0: 745,
  x1: 1665,
  y1: 175,
  xRange: [-0.4, 9.2],
  yRange: [-0.75, 2.65],
});

function unboundedOutputAbsurdity(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.4});
  const intro = b.intro(0.5);
  const tBand = on(b, 'validBand', 44);
  const tExt = on(b, 'extendLine', 58);
  const tNeg = on(b, 'negOut', 46);
  const tPos = on(b, 'posOut', 46);
  const tRails = on(b, 'lockRails', 56);
  const tEq = on(b, 'boundEq', 46);

  // Top centered target constraint formula (y = 84)
  if (tEq > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{0} \\;\\le\\; \\textcolor{${P.cyan}}{h_\\theta(x)} \\;\\le\\; \\textcolor{${P.gold}}{1} \\qquad\\Longleftrightarrow\\qquad \\textcolor{${P.cyan}}{h_\\theta(x)} \\in [\\textcolor{${P.gold}}{0},\\, \\textcolor{${P.gold}}{1}]`, 960, 84, 40, 'formula', {a: tEq, write: on(b, 'boundEq', 46), glow: 12});
  } else {
    g.tex(`h_\\theta(x) = \\textcolor{${P.cyan}}{\\theta^T x} \\;\\in\\; (-\\infty,\\, +\\infty)`, 960, 84, 38, 'formula', {
      a: intro * (1 - tEq) * 0.92,
      write: onAt(b, 14, 42),
    });
  }

  // Danger zones (y > 1 and y < 0) & Valid [0, 1] corridor
  const sy0 = S05_AX.py(0);
  const sy1 = S05_AX.py(1);
  const dangerA = Math.max(tNeg * 0.85, tPos) * mix(1.0, 0.42, tRails);
  if (dangerA > 0.005) {
    // Upper danger zone y > 1
    g.poly(
      [
        [S05_AX.x0 + 2, S05_AX.y1],
        [S05_AX.x1, S05_AX.y1],
        [S05_AX.x1, sy1],
        [S05_AX.x0 + 2, sy1],
      ],
      {fill: P.coral, a: dangerA * 0.13, fillAlpha: 1, main: false},
    );
    // Lower danger zone y < 0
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
  g.tex(`x`, S05_AX.x1 + 36, S05_AX.y0, 28, 'formula', {color: P.cyan, a: intro});
  g.tex(`h_\\theta(x)`, S05_AX.x0 - 16, S05_AX.y1 - 32, 28, 'formula', {color: P.white, a: intro});

  // Compact training points inside [0, 1]
  for (const [xv, yv] of TUMOR_NEG_5) {
    drawRing(g, S05_AX.px(xv), S05_AX.py(yv), 8.5, P.coral, {st: 2.8, a: intro * 0.9, glow: 6, main: true});
  }
  for (const [xv, yv] of TUMOR_POS_4) {
    drawGlowDot(g, S05_AX.px(xv), S05_AX.py(yv), 8.0, P.green, {a: intro * 0.9, glow: 8, main: true});
  }

  // Exact linear function y = -0.5 + (1/3) * x passing cleanly through (0.3, -0.4) and (8.4, 2.3)!
  const linFn = (x: number) => -0.5 + x / 3;
  const xMinDraw = mix(1.5, -0.15, tExt);
  const xMaxDraw = mix(4.5, 9.0, tExt);
  drawCurve2D(g, S05_AX, linFn, {
    color: P.cyan,
    st: 3.6,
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
    g.line([nx, sy0, nx, ny], P.coral, 2.6, na, false, true, true, 10);
    drawGlowDot(g, nx, ny, 9.5, P.coral, {a: na, glow: 14});
    g.tex(`h_\\theta(x) = \\textcolor{${P.coral}}{-0.4 < 0}`, nx + 26, ny + 4, 28, 'formula', {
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
    g.line([px, sy1, px, py], P.coral, 2.6, pa, false, true, true, 10);
    drawGlowDot(g, px, py, 9.5, P.coral, {a: pa, glow: 14});
    g.tex(`h_\\theta(x) = \\textcolor{${P.coral}}{2.3 > 1}`, px - 28, py + 4, 28, 'formula', {
      a: pa,
      align: 'right',
      glow: 8,
    });
  }

  // Glowing Golden Barrier Rails locking y = 0 and y = 1!
  if (tRails > 0.005) {
    const railEnd = mix(S05_AX.x0, S05_AX.x1, tRails);
    g.line([S05_AX.x0, sy1, railEnd, sy1], P.gold, 4.0, tRails, false, true, false, 16);
    g.line([S05_AX.x0, sy0, railEnd, sy0], P.gold, 4.0, tRails, false, true, false, 16);
    safeText(g, '合法概率区间 [0, 1]', S05_AX.px(6.9), (sy0 + sy1) * 0.5, 25, 'anchor', {
      color: P.gold,
      a: tRails,
      weight: 700,
    });
  } else {
    g.line([S05_AX.x0, sy1, S05_AX.x1, sy1], P.axis, 1.5, intro * 0.65, false, false, true);
    g.line([S05_AX.x0, sy0, S05_AX.x1, sy0], P.axis, 1.5, intro * 0.65, false, false, true);
  }

  // Bottom bilingual anchor (y = 834)
  bilingualAnchor(g, 'Bounded Probability Constraint', '无界输出 −0.4 与 2.3 违背语义 · 必须约束在 [0, 1]', 960, 834, intro * 0.92, {
    size: 24,
    enColor: P.gold,
    zhColor: P.gloss,
  });
}

// ===========================================================================
// s06 · l03_26_sigmoid_definition (1838f)
// Luminous Squashing Funnel: Unbounded z = theta^T x in R -> Central g(.) -> Bounded (0, 1)
// ===========================================================================
function sigmoidDefinition(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.5});
  const intro = b.intro(0.5);
  const tLog = on(b, 'logReg', 42);
  const tFlow = on(b, 'squashFlow', 64);
  const tOp = on(b, 'gOperator', 46);
  const tH = on(b, 'hFormula', 48);
  const tG = on(b, 'gFormula', 44);
  const tNames = on(b, 'sigNames', 42);

  // --- Upper Equation Stage (y = 92 & y = 198, zero collision!) ---
  if (tH > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{h_\\theta(x)} = g(\\textcolor{${P.gold}}{\\theta^T x}) = \\frac{1}{1 + e^{-\\textcolor{${P.gold}}{\\theta^T x}}}`, 960, 94, 44, 'formula', {a: tH, write: on(b, 'hFormula', 48), glow: 10});
  } else {
    safeText(g, 'Logistic Regression · 逻辑回归', 960, 96, 36, 'anchor', {
      color: P.cyan,
      a: Math.max(intro * 0.55, tLog) * (1 - tH),
      weight: 700,
    });
  }

  if (tG > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{g(z)} = \\frac{1}{1 + e^{-\\textcolor{${P.gold}}{z}}}`, 960, 204, 40, 'formula', {a: tG, write: on(b, 'gFormula', 44), glow: 10 * tNames});
  }

  // --- Main Visual Machine (y = 325..745): R -> g(.) -> (0, 1) ---
  const cy = 535;
  const leftX = 330;
  const opX = 960;
  const rightX = 1585;

  // Vertical subtle zoomRibbon connecting the formula zone down into the central g(z) aperture
  if (tOp > 0.01) {
    g.zoomRibbon([opX - 110, opX + 110, 256], [opX - 72, opX + 72, cy - 108], P.cyan, {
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
  const leftTop = 330;
  const leftBot = 740;
  g.line([leftX, leftBot + 16, leftX, leftTop - 18], P.gold, 3.0, intro, true, true, false, 8);
  g.line([leftX, leftTop - 16, leftX, leftBot + 18], P.gold, 3.0, intro, true, false, false, 8);
  g.tex(`+\\infty`, leftX - 44, leftTop - 12, 24, 'formula', {color: P.gold, a: intro * 0.9, align: 'right'});
  g.tex(`-\\infty`, leftX - 44, leftBot + 12, 24, 'formula', {color: P.gold, a: intro * 0.9, align: 'right'});
  g.tex(`z = \\textcolor{${P.gold}}{\\theta^T x} \\in \\mathbb{R}`, leftX, 266, 28, 'formula', {
    color: P.white,
    a: intro * 0.95,
    align: 'center',
  });

  // 2. Right Bounded Open Interval (0, 1)
  const rightTop = 425; // corresponds to 1
  const rightBot = 645; // corresponds to 0
  const rightA = Math.max(intro * 0.4, tFlow);
  g.gradRect([rightX - 10, rightTop, 20, rightBot - rightTop], P.green, P.coral, {
    dir: 'y',
    line: P.lightCyan,
    st: 1.6,
    a: rightA * 0.78,
    glow: 10,
    main: true,
  });
  // Glowing golden caps locking 1 and 0
  g.line([rightX - 38, rightTop, rightX + 38, rightTop], P.gold, 3.6, rightA, false, true, false, 12);
  g.line([rightX - 38, rightBot, rightX + 38, rightBot], P.gold, 3.6, rightA, false, true, false, 12);
  g.line([rightX - 22, cy, rightX + 22, cy], P.white, 2.0, rightA * 0.85);
  g.text('1', rightX + 54, rightTop, 26, 'number', {color: P.green, a: rightA, align: 'left', weight: 700});
  g.text('0.5', rightX + 54, cy, 24, 'number', {color: P.gold, a: rightA, align: 'left'});
  g.text('0', rightX + 54, rightBot, 26, 'number', {color: P.coral, a: rightA, align: 'left', weight: 700});
  g.tex(`\\textcolor{${P.cyan}}{g(z)} \\in (\\textcolor{${P.coral}}{0},\\, \\textcolor{${P.green}}{1})`, rightX + 12, 266, 28, 'formula', {
    a: rightA,
  });

  // 3. Smooth Compression Bezier Streamlines mapping exact z values -> exact sigmoid(z) values!
  const sampleZs = [-5, -3, -1.5, 0, 1.5, 3, 5];
  const streamT = Math.max(intro * 0.25, tFlow);
  const pulsePhase = (b.frame % 150) / 150;

  sampleZs.forEach((zv) => {
    const ly = mix(leftBot, leftTop, (zv + 5.5) / 11);
    const gv = sigmoid(zv);
    const ry = mix(rightBot, rightTop, gv);
    const col = zv > 0.2 ? P.green : zv < -0.2 ? P.coral : P.gold;

    // Left tick & value
    g.line([leftX - 8, ly, leftX + 8, ly], col, 2.0, intro * 0.85);
    if (Math.abs(zv) === 5 || zv === 0 || Math.abs(zv) === 3) {
      g.text(zv > 0 ? `+${zv}` : String(zv), leftX - 20, ly, 20, 'number', {
        color: P.gloss,
        a: intro * 0.88,
        align: 'right',
      });
    }

    // Left-to-Aperture compression ray
    const midY = mix(cy, ly, 0.22);
    g.bezier(
      [leftX + 12, ly],
      [leftX + 230, ly],
      [opX - 240, midY],
      [opX - 102, midY],
      col,
      {st: zv === 0 ? 3.2 : 2.0, a: streamT * (zv === 0 ? 0.95 : 0.62), t: streamT, glow: zv === 0 ? 10 : 5, main: true},
    );

    // Aperture-to-Right output ray
    const outMidY = mix(cy, ry, 0.32);
    g.bezier(
      [opX + 102, outMidY],
      [opX + 240, outMidY],
      [rightX - 220, ry],
      [rightX - 18, ry],
      col,
      {st: zv === 0 ? 3.2 : 2.2, a: streamT * (zv === 0 ? 0.95 : 0.72), t: streamT, arrow: zv === 0, glow: zv === 0 ? 10 : 6, main: true},
    );

    // Mapped output dot on (0, 1)
    if (streamT > 0.75) {
      const da = ease((streamT - 0.75) / 0.25);
      drawGlowDot(g, rightX, ry, zv === 0 ? 6.8 : 5.0, col, {a: da, glow: 10});
    }

    // Drifting particle along streamline (pure floating-point cubic evaluation)
    if (streamT > 0.85 && (zv === -3 || zv === 0 || zv === 3)) {
      const u = (pulsePhase + (zv + 5) * 0.08) % 1;
      const px = u < 0.5 ? mix(leftX + 14, opX - 104, u * 2) : mix(opX + 104, rightX - 20, (u - 0.5) * 2);
      const py = u < 0.5 ? mix(ly, midY, ease(u * 2)) : mix(outMidY, ry, ease((u - 0.5) * 2));
      drawGlowDot(g, px, py, 4.8, P.white, {a: 0.85 * streamT, glow: 12});
    }
  });

  // 4. Central Luminous Sigmoid Operator Aperture (cx = 960, cy = 535)
  const opA = Math.max(intro * 0.6, tOp);
  g.dot(opX, cy, 98, P.cyan, opA * 0.14, true, 20);
  drawRing(g, opX, cy, 98, P.cyan, {st: 3.4, a: opA, glow: 16, segs: 48, main: true});
  drawRing(g, opX, cy, 86, P.gold, {st: 1.6, a: opA * 0.65, glow: 8, segs: 40});

  // Live crisp S-curve drawn right inside the central aperture!
  const miniPts: Point[] = [];
  for (let i = 0; i <= 40; i++) {
    const f = i / 40;
    const zv = mix(-4.5, 4.5, f);
    miniPts.push([mix(opX - 58, opX + 58, f), mix(cy + 46, cy - 46, sigmoid(zv))]);
  }
  g.line([opX - 62, cy, opX + 62, cy], P.axis, 1.2, opA * 0.55);
  g.line([opX, cy - 52, opX, cy + 52], P.axis, 1.2, opA * 0.55);
  g.path(miniPts, P.white, 3.6, opA, true, false, 12);
  g.dot(opX, cy, 4.8, P.gold, opA, false, 10);

  // Understated Sigmoid / Logistic synonymous naming directly below aperture
  if (tNames > 0.01) {
    bilingualAnchor(g, 'Sigmoid ≡ Logistic Function', '两者完全同义', opX, cy + 144, tNames, {
      size: 23,
      enColor: P.gold,
      zhColor: P.white,
      weight: 700,
    });
  }

  // Bottom bilingual anchor (y = 834)
  bilingualAnchor(g, 'Squashing ℝ → (0, 1)', '将任意实数得分光滑压缩至 (0, 1)', 960, 834, intro * 0.92, {
    size: 24,
    enColor: P.cyan,
    zhColor: P.gloss,
  });
}

// ===========================================================================
// s07 · l03_27_classification_linear_failure (1717f) — WARM PAPER CARD #2 · SHOWCASE PNG #2
// Archival #F2F1EC paper sheet reproducing Ma & Ng CS229 Notes §2.1 (p. 22):
// Left: Far-right malignant dataset comparing broken OLS vs rock-solid Sigmoid
// Right: Classic z in [-5, 5] Sigmoid curve with asymptotes 0, 1 and exact midpoint (0, 0.5)
// ===========================================================================
const S07_LEFT_AX = createAxes2D({
  x0: 230,
  y0: 660,
  x1: 880,
  y1: 230,
  xRange: [0, 18.2],
  yRange: [-0.08, 1.15],
});

const S07_RIGHT_AX = createAxes2D({
  x0: 1055,
  y0: 660,
  x1: 1690,
  y1: 230,
  xRange: [-5.2, 5.2],
  yRange: [-0.08, 1.15],
});

function classificationLinearFailurePaper(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.003, ampY: 1.2});
  const intro = b.intro(0.55);
  const tPaper = on(b, 'drawPaper', 46);
  const tComp = on(b, 'compareOls', 48);
  const tPosLim = on(b, 'limPos', 44);
  const tNegLim = on(b, 'focus', 44);
  const tMid = on(b, 'midPoint', 42);
  const tRob = on(b, 'robustOutlier', 48);

  // Warm Scholarly Archival Paper Sheet (#F2F1EC, 85.4% wide, 83.4% high <= 86% cap!)
  const px = 140;
  const py = 92;
  const pw = 1640;
  const ph = 742;
  g.paper([px, py, pw, ph], intro);

  // High-contrast dark scholarly ink palette (ZERO light-on-light text!)
  const ink = P.bg; // #000000
  const muted = P.axis; // #666666
  const colSig = P.blue; // #29ABCA
  const colOls = P.coral; // #E84C5C
  const colPos = P.green; // #2EC492
  const colAccent = P.purple; // #B87BFF

  // Top archival rule & centered vertical panel hairline
  g.line([px + 50, py + 34, px + pw - 50, py + 34], muted, 1.1, intro * 0.35);
  g.line([960, py + 62, 960, py + ph - 58], muted, 1.2, intro * 0.32, false, false, true);

  // --- LEFT PANEL: Far-Right Outlier Dataset — Broken OLS vs Rock-Solid Sigmoid ---
  const leftA = intro * 0.96;
  safeText(g, '线性回归崩坏 vs Sigmoid 稳健边界', 555, py + 76, 25, 'anchor', {
    color: ink,
    a: leftA,
    weight: 700,
  });

  // Left plot frame & crisp dark-ink axes
  g.line([S07_LEFT_AX.x0, S07_LEFT_AX.y0, S07_LEFT_AX.x1 + 14, S07_LEFT_AX.y0], ink, 2.0, leftA, true, true);
  g.line([S07_LEFT_AX.x0, S07_LEFT_AX.y0, S07_LEFT_AX.x0, S07_LEFT_AX.y1 - 14], ink, 2.0, leftA, true, true);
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
      g.line([S07_LEFT_AX.x0, sy, S07_LEFT_AX.x1, sy], muted, 1.1, leftA * 0.35, false, false, true);
    }
  }
  g.tex(`x`, S07_LEFT_AX.x1 + 28, S07_LEFT_AX.y0, 24, 'formula', {color: ink, a: leftA});
  g.tex(`y`, S07_LEFT_AX.x0 - 14, S07_LEFT_AX.y1 - 30, 24, 'formula', {color: ink, a: leftA});

  // Broken OLS line (coral dashed)
  const compA = Math.max(leftA * 0.55, tComp);
  drawCurve2D(g, S07_LEFT_AX, TUMOR_OLS_BROKEN.evalAt, {
    color: colOls,
    st: 2.8,
    a: compA,
    t: Math.max(0.25, tComp),
    glow: 0,
    dashed: true,
    xMin: 0.4,
    xMax: 17.6,
    main: true,
  });

  // Rock-solid Sigmoid curve on the exact same dataset (deep blue solid!)
  drawCurve2D(g, S07_LEFT_AX, logisticTumorProb, {
    color: colSig,
    st: 3.6,
    a: leftA,
    t: Math.max(0.3, tPaper),
    glow: 0,
    xMin: 0.2,
    xMax: 17.8,
    main: true,
  });

  // Decision boundary vertical marker for Sigmoid (rock-solid at x = 3.10) vs shifted OLS (4.19)
  const sxSig = S07_LEFT_AX.px(3.1);
  const syHalfL = S07_LEFT_AX.py(0.5);
  g.line([sxSig, syHalfL, sxSig, S07_LEFT_AX.y0], colSig, 2.2, leftA * 0.9, false, false, false);
  g.dot(sxSig, syHalfL, 5.5, colSig, leftA);

  const sxOls = S07_LEFT_AX.px(TUMOR_OLS_BROKEN.thresholdX);
  g.line([sxOls, syHalfL, sxOls, S07_LEFT_AX.y0], colOls, 2.0, compA * 0.78, false, false, true);

  // All 10 data points in crisp high-contrast ink
  for (const [xv, yv] of TUMOR_NEG_5) {
    drawRing(g, S07_LEFT_AX.px(xv), S07_LEFT_AX.py(yv), 7.5, colOls, {st: 2.6, a: leftA, glow: 0});
  }
  for (const [xv, yv] of TUMOR_POS_4) {
    g.dot(S07_LEFT_AX.px(xv), S07_LEFT_AX.py(yv), 7.0, colPos, leftA);
  }
  // Far-right malignant point (16.8, 1) — sits calmly on Sigmoid's y = 1 plateau!
  const farPx = S07_LEFT_AX.px(TUMOR_FAR_POS[0]);
  const farPy = S07_LEFT_AX.py(TUMOR_FAR_POS[1]);
  g.dot(farPx, farPy, 8.2, colPos, leftA);
  if (tRob > 0.01) {
    drawRing(g, farPx, farPy, 18, colSig, {st: 2.6, a: tRob, glow: 0});
    safeText(g, '已贴近 1 · 不拽偏边界', farPx + 18, farPy + 44, 20, 'anchor', {
      color: ink,
      a: tRob,
      align: 'right',
      weight: 700,
    });
  }

  // Inline legend inside left plot open space (bottom right above x-axis)
  g.line([595, 558, 645, 558], colSig, 3.4, leftA);
  safeText(g, 'Sigmoid（边界稳健）', 658, 558, 20, 'anchor', {color: ink, a: leftA, align: 'left', weight: 700});
  g.line([595, 594, 645, 594], colOls, 2.6, compA, false, false, true);
  safeText(g, 'OLS（被远点拽偏）', 658, 594, 20, 'gloss', {color: colOls, a: compA, align: 'left'});

  // --- RIGHT PANEL: Exact Ma & Ng CS229 Notes p. 22 Classic Sigmoid Graph (z in [-5, 5]) ---
  safeText(g, '经典 Sigmoid 函数曲线', 1372, py + 76, 25, 'anchor', {
    color: ink,
    a: leftA,
    weight: 700,
  });

  // Centered z = 0 vertical axis + y = 0 horizontal axis (exact textbook style!)
  const rxZero = S07_RIGHT_AX.px(0);
  const ryZero = S07_RIGHT_AX.py(0);
  const ryHalf = S07_RIGHT_AX.py(0.5);
  const ryOne = S07_RIGHT_AX.py(1);

  // Subtle textbook grid box
  g.rect(
    [S07_RIGHT_AX.x0, S07_RIGHT_AX.y1, S07_RIGHT_AX.x1 - S07_RIGHT_AX.x0, S07_RIGHT_AX.y0 - S07_RIGHT_AX.y1],
    muted,
    1.1,
    leftA * 0.42,
    true,
  );
  // Horizontal asymptotes at 0 and 1
  g.line([S07_RIGHT_AX.x0, ryOne, S07_RIGHT_AX.x1, ryOne], colPos, 1.8, leftA * 0.78, false, false, true);
  g.line([S07_RIGHT_AX.x0, ryZero, S07_RIGHT_AX.x1, ryZero], ink, 1.8, leftA * 0.85);
  // Central vertical axis at z = 0
  g.line([rxZero, S07_RIGHT_AX.y0, rxZero, S07_RIGHT_AX.y1 - 12], ink, 1.8, leftA * 0.85, true);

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
  g.tex(`z`, S07_RIGHT_AX.x1 + 24, ryZero, 24, 'formula', {color: ink, a: leftA});
  g.tex(`g(z)`, rxZero + 32, S07_RIGHT_AX.y1 - 24, 24, 'formula', {color: colSig, a: leftA});

  // Main Textbook Sigmoid Curve
  drawCurve2D(g, S07_RIGHT_AX, sigmoid, {
    color: colSig,
    st: 4.0,
    a: leftA,
    t: Math.max(0.2, tPaper),
    glow: 0,
    xMin: -5.0,
    xMax: 5.0,
    main: true,
  });

  // Limit 1: z -> +inf => g(z) -> 1 (upper right — generous clearance from blue Sigmoid curve!)
  if (tPosLim > 0.01) {
    const pxPos = S07_RIGHT_AX.px(4.2);
    const pyPos = S07_RIGHT_AX.py(sigmoid(4.2));
    g.dot(pxPos, pyPos, 6.5, colPos, tPosLim);
    g.tex(`z \\to +\\infty \\;\\Rightarrow\\; g(z) \\to 1`, S07_RIGHT_AX.x1 - 14, ryOne + 74, 21, 'formula', {
      color: ink,
      a: tPosLim,
      align: 'right',
      write: on(b, 'limPos', 42),
    });
  }

  // Limit 2: z -> -inf => g(z) -> 0 (lower left — generous clearance from blue Sigmoid curve!)
  if (tNegLim > 0.01) {
    const pxNeg = S07_RIGHT_AX.px(-4.2);
    const pyNeg = S07_RIGHT_AX.py(sigmoid(-4.2));
    g.dot(pxNeg, pyNeg, 6.5, colOls, tNegLim);
    g.tex(`z \\to -\\infty \\;\\Rightarrow\\; g(z) \\to 0`, S07_RIGHT_AX.x0 + 16, ryZero - 74, 21, 'formula', {
      color: ink,
      a: tNegLim,
      align: 'left',
      write: on(b, 'focus', 42),
    });
  }

  // Exact Midpoint (0, 0.5)
  if (tMid > 0.01) {
    g.line([S07_RIGHT_AX.x0, ryHalf, rxZero, ryHalf], colAccent, 1.8, tMid * 0.85, false, false, true);
    drawRing(g, rxZero, ryHalf, 11, colAccent, {st: 2.8, a: tMid, glow: 0});
    g.dot(rxZero, ryHalf, 5.2, ink, tMid);
    g.tex(`(0,\\; 0.5)`, rxZero + 62, ryHalf + 26, 24, 'formula', {
      color: ink,
      a: tMid,
      write: on(b, 'midPoint', 40),
    });
  }

  // Bottom archival equation & scholarly source attribution inside paper margin (y = 772..804)
  g.tex(`g(z) = \\frac{1}{1 + e^{-z}}, \\quad z \\in [-5,\\, 5]`, 555, py + ph - 52, 26, 'formula', {
    color: ink,
    a: leftA * 0.92,
  });
  safeText(g, 'Ma & Ng, CS229 Notes §2.1', px + pw - 56, py + ph - 44, 19, 'source', {
    color: muted,
    a: leftA * 0.92,
    align: 'right',
  });
}

// ===========================================================================
// s08 · l03_28_sigmoid_3d_probability_ramp (1931f) — CORE 3D FLAGSHIP #2 · SHOWCASE PNG #3
// cinema3d.ts rotating 3D stage: 2D (x1, x2) feature plane -> tilted linear plane ->
// smooth Sigmoid probability cliff g(theta^T x) in (0, 1) -> 0.5 golden slicing plane ->
// straight linear decision boundary theta^T x = 0 projected onto base plane!
// ===========================================================================
function sigmoid3dProbabilityRamp(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tBase = on(b, 'basePlane', 48);
  const tTilt = on(b, 'tiltPlane', 64);
  const tBend = on(b, 'bendCliff', 96);
  const tSlice = on(b, 'sliceHalf', 64);
  const tProj = on(b, 'projBound', 64);

  // Smooth cinematic camera orbit keeping the cliff face dramatically readable with bottom clearance
  const progress = clamp(b.frame / b.row.frames);
  const yaw = mix(-0.84, -0.44, ease(progress));
  const pitch = mix(0.42, 0.48, ease(progress));
  const cam = makeCam3D({
    yaw,
    pitch,
    dist: 6.75,
    cx: 805,
    cy: 432,
    scale: 865,
    target: [0, 0, 0.56],
    lightDir: [0.44, -0.52, 0.74],
  });

  // Top floating unified equation using strict mutually exclusive phaseSwap (y = 76)
  const [linEqA, sigEqA] = phaseSwap(tBend);
  if (linEqA > 0.005) {
    g.tex(`z = \\textcolor{${P.gold}}{\\theta_0} + \\textcolor{${P.gold}}{\\theta_1}\\textcolor{${P.cyan}}{x_1} + \\textcolor{${P.gold}}{\\theta_2}\\textcolor{${P.cyan}}{x_2} = \\textcolor{${P.gold}}{\\theta^T x}`, 960, 76, 38, 'formula', {a: Math.max(intro * 0.45, tTilt) * linEqA, write: tTilt > 0.01 ? on(b, 'tiltPlane', 46) : 1});
  }
  if (sigEqA > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{h_\\theta(x_1, x_2)} = g(\\textcolor{${P.gold}}{\\theta^T x}) = \\frac{1}{1 + e^{-(\\theta_0 + \\theta_1 x_1 + \\theta_2 x_2)}}`, 960, 76, 36, 'formula', {a: sigEqA, write: 1, glow: 10 * tSlice});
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
    a: baseA * 0.3,
    borderAlpha: baseA * 0.82,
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
  if (pX1.visible && pX1.y <= 820) {
    g.tex(`\\textcolor{${P.cyan}}{x_1}`, clampX(pX1.x), Math.min(815, pX1.y), 28, 'formula', {a: baseA});
  }
  if (pX2.visible && pX2.y <= 820) {
    g.tex(`\\textcolor{${P.cyan}}{x_2}`, clampX(pX2.x), Math.min(815, pX2.y), 28, 'formula', {a: baseA});
  }
  if (pZTop.visible && pZTop.y >= 115 && pZTop.y <= 820) {
    g.tex(`h_\\theta(x)`, clampX(pZTop.x - 66), pZTop.y + 10, 24, 'formula', {
      color: P.green,
      a: baseA,
      align: 'right',
    });
  }

  // --- 2. 2D Feature Scatter on Base Plane (z = 0) ---
  for (const [x1, x2, yv] of CLIFF_SAMPLES) {
    const pr = cam.project([x1, x2, 0.015]);
    if (!pr.visible || pr.y > 850) continue;
    if (yv === 1) {
      drawGlowDot(g, pr.x, pr.y, 6.6, P.green, {a: baseA * 0.94, glow: 10});
    } else {
      drawRing(g, pr.x, pr.y, 6.8, P.coral, {st: 2.6, a: baseA * 0.94, glow: 8});
    }
  }

  // --- 3. Projected Straight Linear Decision Boundary on Base Plane (theta^T x = 0) ---
  const baseLine3D = decisionBoundaryLine3D(0.012, 36);
  const halfLine3D = decisionBoundaryLine3D(0.5 * CLIFF_H, 36);
  if (tProj > 0.01) {
    drawCurve3D(g, cam, baseLine3D, P.gold, {st: 4.2, a: tProj, glow: 16, main: true});
    // Vertical dashed golden projection rays dropping from the 0.5 cliff ridge down to the base plane!
    const dropIndices = [3, 9, 15, 21, 27, 33];
    for (const idx of dropIndices) {
      if (idx >= baseLine3D.length || idx >= halfLine3D.length) continue;
      const topPt = halfLine3D[idx];
      const botPt = baseLine3D[idx];
      const pTop = cam.project(topPt);
      const pCur = cam.project([
        topPt[0],
        topPt[1],
        mix(topPt[2], botPt[2], tProj),
      ]);
      if (pTop.visible && pCur.visible && pCur.y <= 850) {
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
          yMaxScreen: 855,
          main: true,
        },
      },
    ];

    // Translucent golden horizontal slicing plane at probability height 0.5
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
          yMaxScreen: 855,
          main: false,
        },
      });
    }

    drawSurfaces3D(g, cam, surfaces);
  }

  // Glowing golden 0.5 level intersection ridge across the Sigmoid cliff face
  if (tSlice > 0.01) {
    drawCurve3D(g, cam, halfLine3D, P.gold, {st: 3.8, a: tSlice, glow: 14, main: true});
  }

  // --- 5. Right-Side Probability Elevation Scale & Decision Boundary Callout ---
  const barX = 1480;
  const barTop = 240;
  const barBot = 650;
  const barMid = (barTop + barBot) * 0.5;
  const barA = intro * 0.94;

  g.gradRect([barX, barTop, 24, barBot - barTop], P.green, P.coral, {
    dir: 'y',
    line: P.lightCyan,
    st: 1.5,
    a: barA * 0.88,
    glow: 10,
    main: true,
  });
  g.tex(`h_\\theta(x)`, barX + 12, barTop - 32, 26, 'formula', {color: P.cyan, a: barA});

  // Ticks: 1.0, 0.5, 0.0
  g.line([barX - 14, barTop, barX + 34, barTop], P.green, 2.4, barA);
  safeText(g, '1.0 · 正类高置信', barX + 46, barTop + 4, 21, 'anchor', {color: P.green, a: barA, align: 'left'});

  g.line([barX - 18, barMid, barX + 38, barMid], P.gold, 3.0, Math.max(barA * 0.65, tSlice), false, false, false, 10 * tSlice);
  safeText(g, '0.5 · 等高切面', barX + 46, barMid, 22, 'anchor', {
    color: P.gold,
    a: Math.max(barA * 0.65, tSlice),
    align: 'left',
    weight: 700,
  });

  g.line([barX - 14, barBot, barX + 34, barBot], P.coral, 2.4, barA);
  safeText(g, '0.0 · 负类高置信', barX + 46, barBot - 4, 21, 'anchor', {color: P.coral, a: barA, align: 'left'});

  // Clean decision boundary identity beneath elevation bar when projected
  if (tProj > 0.01) {
    g.tex(`\\textcolor{${P.gold}}{\\theta^T x = 0}`, barX + 140, 725, 34, 'formula', {
      a: tProj,
      write: on(b, 'projBound', 44),
      glow: 12,
    });
    safeText(g, '笔直的线性决策边界', barX + 140, 768, 21, 'gloss', {color: P.white, a: tProj * 0.94});
  }

  // Bottom bilingual anchor (y = 834)
  bilingualAnchor(g, '3D Sigmoid Probability Cliff', '三维 S 形概率悬崖 · 0.5 横切投射直线边界', 960, 834, intro * 0.94, {
    size: 24,
    enColor: P.cyan,
    zhColor: P.gloss,
  });
}

// ===========================================================================
// s09 · l03_29_sigmoid_derivative_proof (2334f) — SHOWCASE PNG #4
// Left: 5-step single-call unified g.tex derivation of g'(z) = g(z)(1 - g(z))
// Right: Live synchronized plot of g(z) & golden bell g'(z) with gliding tangent line & peak 0.25!
// ===========================================================================
const S09_AX = createAxes2D({
  x0: 1055,
  y0: 695,
  x1: 1815,
  y1: 205,
  xRange: [-5.2, 5.2],
  yRange: [-0.04, 1.08],
});

function sigmoidDerivativeProof(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.4});
  const intro = b.intro(0.5);
  const tDef = on(b, 'setupDef', 44);
  const tPow = on(b, 'stepPower', 42);
  const tChain = on(b, 'stepChain', 48);
  const tSplit = on(b, 'stepSplit', 46);
  const tFact = on(b, 'stepFactor', 46);
  const tFinal = on(b, 'stepFinal', 46);
  const tPeak = on(b, 'peakSlope', 54);

  // Subtle vertical divider separating left symbolic proof & right geometric slope plot
  g.line([968, 115, 968, 765], P.axis, 1.4, intro * 0.42, false, false, true);

  // --- LEFT HALF (x = 104..920): Clean 5-Step Algebraic Proof (each line 1 unified g.tex!) ---
  const leftX = 126;
  // Subtle vertical derivation rail anchoring the left proof zone alongside the right plot
  g.line([104, 128, 104, mix(205, 720, Math.max(tChain * 0.35, tSplit * 0.62, tFact * 0.8, tFinal))], P.cyan, 2.2, intro * 0.38, false, true);
  g.dot(104, 148, 4.2, P.cyan, Math.max(intro * 0.55, tDef), true, 8);
  if (tChain > 0.01) g.dot(104, 266, 4.2, P.gold, tChain, true, 8);
  if (tSplit > 0.01) g.dot(104, 394, 4.2, P.gold, tSplit, true, 8);
  if (tFact > 0.01) g.dot(104, 522, 4.2, P.cyan, tFact, true, 8);
  if (tFinal > 0.01) g.dot(104, 676, 5.2, P.gold, tFinal, true, 12);
  // Active spotlight dimming so viewer's eye tracks the exact step being spoken
  const a1 = Math.max(intro * 0.55, tDef) * mix(1.0, 0.56, tChain);
  const a2 = tChain * mix(1.0, 0.58, tSplit);
  const a3 = tSplit * mix(1.0, 0.58, tFact);
  const a4 = tFact * mix(1.0, 0.60, tFinal);

  // Row 1 (y = 148): Definition as (-1) power
  g.tex(`\\textcolor{${P.cyan}}{g(z)} = \\frac{1}{1 + e^{-z}} = \\bigl(1 + e^{-z}\\bigr)^{-1}`, leftX, 148, 33, 'formula', {a: a1, align: 'left', write: on(b, 'setupDef', 44), glow: 6 * tPow * (1 - tChain)});

  // Row 2 (y = 266): Chain rule & double-negative cancellation
  if (tChain > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{g'(z)} = -\\bigl(1 + e^{-z}\\bigr)^{-2}\\bigl(-e^{-z}\\bigr) = \\frac{\\textcolor{${P.gold}}{e^{-z}}}{\\bigl(1 + e^{-z}\\bigr)^2}`, leftX, 266, 30, 'formula', {a: a2, align: 'left', write: on(b, 'stepChain', 48)});
  }

  // Row 3 (y = 394): Numerator algebraic split: e^{-z} = (1 + e^{-z}) - 1
  if (tSplit > 0.005) {
    g.tex(`\\phantom{g'(z)} = \\frac{1}{1 + e^{-z}} \\cdot \\frac{\\textcolor{${P.gold}}{(1 + e^{-z}) - 1}}{1 + e^{-z}}`, leftX, 394, 32, 'formula', {a: a3, align: 'left', write: on(b, 'stepSplit', 46)});
  }

  // Row 4 (y = 522): Split into product of two clean terms
  if (tFact > 0.005) {
    g.tex(`\\phantom{g'(z)} = \\textcolor{${P.cyan}}{\\frac{1}{1 + e^{-z}}}\\left(1 - \\textcolor{${P.cyan}}{\\frac{1}{1 + e^{-z}}}\\right)`, leftX, 522, 32, 'formula', {a: a4, align: 'left', write: on(b, 'stepFactor', 46)});
  }

  // Row 5 (y = 668): Grand Identity Spotlight!
  if (tFinal > 0.005) {
    const barW = 640 * tFinal;
    g.line([leftX, 608, leftX + barW, 608], P.gold, 1.8, tFinal * 0.55, false, true);
    g.tex(`\\textcolor{${P.gold}}{g'(z)} = \\textcolor{${P.cyan}}{g(z)}\\bigl(1 - \\textcolor{${P.cyan}}{g(z)}\\bigr)`, leftX + 340, 676, 46, 'formula', {a: tFinal, write: on(b, 'stepFinal', 46), glow: 14});
    g.line([leftX + 50, 738, leftX + 50 + 580 * tFinal, 738], P.cyan, 2.4, tFinal * 0.78, false, true, false, 10);
  }

  // --- RIGHT HALF (x = 1055..1815): Synchronized g(z) & g'(z) Bell Curve + Gliding Tangent ---
  drawAxes2D(g, S09_AX, {
    a: intro,
    xTicks: [-4, -2, 0, 2, 4],
    yTicks: [0, 0.25, 0.5, 1],
    yFmt: (v) => (v === 0.25 ? '0.25' : v === 0.5 ? '0.5' : String(v)),
    gridAlpha: 0.12,
    main: true,
  });
  g.tex(`z`, S09_AX.x1 + 30, S09_AX.y0, 26, 'formula', {color: P.gloss, a: intro});
  // Highlight vertical center z = 0 line
  const sx0 = S09_AX.px(0);
  g.line([sx0, S09_AX.y0, sx0, S09_AX.y1], P.axis, 1.4, intro * 0.45, false, false, true);

  // Cyan Sigmoid curve g(z)
  drawCurve2D(g, S09_AX, sigmoid, {
    color: P.cyan,
    st: 3.8,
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
    st: 3.8,
    a: derivCurveA,
    t: Math.max(0.25, Math.max(tDef, tChain)),
    glow: 14 * Math.max(tChain, tPeak),
    xMin: -5.0,
    xMax: 5.0,
    main: true,
  });
  g.tex(`\\textcolor{${P.gold}}{g'(z)}`, S09_AX.px(2.65), S09_AX.py(sigmoidPrime(2.65)) - 34, 28, 'formula', {
    a: derivCurveA,
  });

  // Smooth gliding tangent probe sweeping z in [-3.4, 3.4] and settling cleanly at z = 0 on peakSlope!
  const sweepZ = 3.2 * Math.sin((b.frame / 60) * 0.48);
  const zProbe = mix(sweepZ, 0, tPeak);
  const gVal = sigmoid(zProbe);
  const gpVal = sigmoidPrime(zProbe);
  const psx = S09_AX.px(zProbe);
  const psyG = S09_AX.py(gVal);
  const psyGp = S09_AX.py(gpVal);

  // Geometric tangent segment on g(z) with exact slope gpVal
  const dz = 1.25;
  const tx0 = S09_AX.px(zProbe - dz);
  const ty0 = S09_AX.py(gVal - gpVal * dz);
  const tx1 = S09_AX.px(zProbe + dz);
  const ty1 = S09_AX.py(gVal + gpVal * dz);
  const tanA = Math.max(intro * 0.45, tChain);
  g.line([tx0, ty0, tx1, ty1], P.gold, 3.2, tanA, false, true, false, 12);

  // Vertical dashed link connecting (z, g(z)) to (z, g'(z))
  g.line([psx, psyG, psx, psyGp], P.gold, 2.0, tanA * 0.8, false, false, true, 6);
  drawGlowDot(g, psx, psyG, 7.2, P.cyan, {a: tanA, glow: 12});
  drawGlowDot(g, psx, psyGp, 7.8, P.gold, {a: tanA, glow: 14});

  // Peak slope 0.25 highlight at z = 0
  if (tPeak > 0.01) {
    const syPeak = S09_AX.py(0.25);
    g.line([S09_AX.x0, syPeak, sx0, syPeak], P.gold, 2.0, tPeak * 0.85, false, false, true, 8);
    drawRing(g, sx0, syPeak, 15, P.gold, {st: 2.6, a: tPeak, glow: 14});
    g.tex(`g'(0) = \\textcolor{${P.gold}}{0.25}`, sx0 + 26, syPeak - 38, 28, 'formula', {
      a: tPeak,
      align: 'left',
      glow: 10,
    });
    safeText(g, '两端饱和 → 0', S09_AX.px(-3.55), S09_AX.py(0.14), 21, 'gloss', {
      color: P.gloss,
      a: tPeak * 0.92,
    });
  }

  // Bottom bilingual anchor (y = 834)
  bilingualAnchor(g, 'Sigmoid Derivative Identity', '导数可完全用自身表达 · 原点峰值斜率 0.25', 960, 834, intro * 0.94, {
    size: 24,
    enColor: P.gold,
    zhColor: P.gloss,
  });
}

// ===========================================================================
// s10 · l03_30_why_sigmoid_glm_preview (1592f)
// Left: 3 smooth monotonic S-curves (tanh, arctan, hero Sigmoid) -> alternatives dim ->
// Right: 2 golden light beams illuminating GLM Exponential Family & Strict Global Concavity
// ===========================================================================
const S10_AX = createAxes2D({
  x0: 120,
  y0: 700,
  x1: 1060,
  y1: 210,
  xRange: [-5.2, 5.2],
  yRange: [-0.06, 1.12],
});

const S10_CONCAVE_AX = createAxes2D({
  x0: 1280,
  y0: 660,
  x1: 1775,
  y1: 505,
  xRange: [-2.4, 2.4],
  yRange: [0, 1.15],
});

function whySigmoidGlmPreview(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.4});
  const intro = b.intro(0.5);
  const tOther = on(b, 'otherCurves', 48);
  const tHero = on(b, 'heroSigmoid', 48);
  const tFocus = on(b, 'focus', 44);
  const tGlm = on(b, 'reasonGlm', 54);
  const tConc = on(b, 'reasonConcave', 54);

  // Top-left hero Sigmoid formula hovering above the curve comparison plot (y = 104)
  if (tHero > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{g(z)} = \\frac{1}{1 + e^{-z}}`, 590, 108, 42, 'formula', {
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
  g.tex(`z`, S10_AX.x1 + 28, S10_AX.y0, 26, 'formula', {color: P.gloss, a: intro});

  // Asymptotes 0 and 1
  const sy1 = S10_AX.py(1);
  g.line([S10_AX.x0, sy1, S10_AX.x1, sy1], P.axis, 1.3, intro * 0.45, false, false, true);

  // Alternative curves dim smoothly when hero Sigmoid takes spotlight
  const altA = Math.max(intro * 0.4, tOther) * mix(1.0, 0.22, tFocus);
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

  // Subtle curve labels for alternatives before they dim
  if (altA > 0.12) {
    g.tex(`\\frac{1}{\\pi}\\arctan(z)+\\frac{1}{2}`, S10_AX.px(2.4), S10_AX.py(0.68), 22, 'formula', {
      color: P.orange,
      a: altA,
      align: 'left',
    });
    g.tex(`\\frac{1}{2}(1+\\tanh z)`, S10_AX.px(-3.6), S10_AX.py(0.24), 22, 'formula', {
      color: P.purple,
      a: altA,
      align: 'left',
    });
  }

  // Luminous Hero Sigmoid Curve!
  drawCurve2D(g, S10_AX, sigmoid, {
    color: P.cyan,
    st: 4.4,
    a: intro,
    glow: 16 * Math.max(0.4, tHero),
    xMin: -5.0,
    xMax: 5.0,
    main: true,
  });
  drawGlowDot(g, S10_AX.px(0), S10_AX.py(0.5), 7.5, P.gold, {a: intro, glow: 14});

  // --- RIGHT HALF: Two Golden Light Beams & Clean Mathematical Insights ---
  const beamSrc: Point = [S10_AX.x1 + 12, S10_AX.py(0.55)];

  // Reason 1 (Upper Right, y = 175..410): GLM & Bernoulli Exponential Family
  if (tGlm > 0.005) {
    g.bezier(beamSrc, [1135, 360], [1165, 280], [1230, 280], P.gold, {
      st: 3.0,
      a: tGlm * 0.92,
      t: tGlm,
      arrow: true,
      glow: 12,
      main: true,
    });
    // Clean borderless horizontal mathematical flow: Bernoulli -> eta -> g(eta)
    g.gradRect([1250, 240, 162, 78], P.purple, P.blue, {
      dir: 'x',
      line: P.purple,
      st: 1.8,
      a: tGlm * 0.3,
      main: true,
    });
    g.rect([1250, 240, 162, 78], P.purple, 1.8, tGlm * 0.9, true);
    safeText(g, 'Bernoulli', 1331, 266, 22, 'anchor', {color: P.white, a: tGlm, weight: 700});
    safeText(g, '伯努利指数族', 1331, 298, 20, 'gloss', {color: P.purple, a: tGlm * 0.95});

    g.line([1422, 279, 1485, 279], P.gold, 2.6, tGlm, true, false, false, 8);

    g.gradRect([1495, 240, 128, 78], P.gold, P.cyan, {
      dir: 'x',
      line: P.gold,
      st: 1.8,
      a: tGlm * 0.25,
      main: true,
    });
    g.rect([1495, 240, 128, 78], P.gold, 1.8, tGlm * 0.9, true);
    g.tex(`\\eta = \\theta^T x`, 1559, 279, 24, 'formula', {color: P.white, a: tGlm});

    g.line([1633, 279, 1690, 279], P.cyan, 2.6, tGlm, true, false, false, 8);

    g.tex(`\\textcolor{${P.cyan}}{g(\\eta)}`, 1756, 279, 36, 'formula', {
      a: tGlm,
      write: on(b, 'reasonGlm', 42),
      glow: 12,
    });

    bilingualAnchor(g, 'GLM Canonical Link', '广义线性模型 · 自然响应函数', 1528, 368, tGlm, {
      size: 22,
      enColor: P.gold,
      zhColor: P.white,
    });
  }

  // Reason 2 (Lower Right, y = 470..750): Strictly Concave Log-Likelihood (Zero Local Optima!)
  if (tConc > 0.005) {
    g.bezier(beamSrc, [1135, 515], [1165, 585], [1245, 585], P.gold, {
      st: 3.0,
      a: tConc * 0.92,
      t: tConc,
      arrow: true,
      glow: 12,
      main: true,
    });

    // Subtle mini concave arch plot l(theta)
    const concaveFn = (t: number) => 1.0 - 0.165 * t * t;
    g.line([S10_CONCAVE_AX.x0, S10_CONCAVE_AX.y0, S10_CONCAVE_AX.x1 + 12, S10_CONCAVE_AX.y0], P.gloss, 1.8, tConc * 0.78, true);
    drawCurve2D(g, S10_CONCAVE_AX, concaveFn, {
      color: P.green,
      st: 3.8,
      a: tConc,
      t: tConc,
      glow: 12,
      xMin: -2.25,
      xMax: 2.25,
      main: true,
    });

    // Radiant single global maximum theta* at the peak (0, 1.0)
    const peakX = S10_CONCAVE_AX.px(0);
    const peakY = S10_CONCAVE_AX.py(1.0);
    g.line([peakX, peakY, peakX, S10_CONCAVE_AX.y0], P.gold, 1.8, tConc * 0.75, false, false, true);
    drawRing(g, peakX, peakY, 13, P.gold, {st: 2.6, a: tConc, glow: 14});
    drawGlowDot(g, peakX, peakY, 6.2, P.white, {a: tConc, glow: 12});
    g.tex(`\\max\\,\\textcolor{${P.purple}}{\\ell(\\theta)}`, peakX + 92, peakY - 10, 28, 'formula', {
      a: tConc,
      write: on(b, 'reasonConcave', 42),
      glow: 8,
    });
    g.tex(`\\textcolor{${P.gold}}{\\theta^*}`, peakX, S10_CONCAVE_AX.y0 + 26, 26, 'formula', {a: tConc});

    bilingualAnchor(g, 'Strict Global Concavity', '对数似然全局严格凹 · 无局部极值', 1505, 738, tConc, {
      size: 22,
      enColor: P.green,
      zhColor: P.white,
    });
  }

  // Bottom bilingual anchor (y = 834)
  bilingualAnchor(g, 'Canonical Choice', '为何偏偏选用 Sigmoid · 指数族与全局凹性', 960, 834, intro * 0.94, {
    size: 24,
    enColor: P.cyan,
    zhColor: P.gloss,
  });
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
