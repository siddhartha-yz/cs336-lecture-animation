// Stanford CS229 Lecture 5 (cs229-l05) — Act 6 (Scenes 51–60)
// Laplace Smoothing, Bernoulli vs. Multinomial Event Models, Generative Panorama & SVM Bridge.
// 100% Refined 3B1B Cinema v3 (VISUAL_CONSTITUTION_v3 compliant).
import {
  drawCurve3D,
  drawGrid3D,
  drawSurface3D,
  drawSurfaces3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {texWithGloss} from '../../instruments';
import {
  bilingualAnchor,
  breatheCam,
  crossfade,
  drawBracket,
  drawGlowDot,
  drawRing,
  on,
  onAt,
  phaseSwap,
  safeText,
} from '../../kit';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {
  MINI_SPAM_DOCS,
  MULT_EMAIL_TOKENS,
  NEURIPS_CHAIN,
  SIMPLEX_COLORS,
  SIMPLEX_COUNTS,
  SIMPLEX_K,
  SIMPLEX_M,
  SPAM_FIVE_BUYS,
  SVM_NEG_PTS,
  SVM_POS_PTS,
  VOCAB_SLOTS,
  drawPillars3D,
  gauss2D,
  lerpPt,
  sigmoidCliff,
  simplexProbs,
  type Pillar3D,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Scene 51: l05_51_zero_over_zero_collapse (2203f)
// 3D dual-track Naive Bayes probability chain crashing into the #35,000 Zero Wall -> 0 / 0
// ---------------------------------------------------------------------------
function s51_zero_over_zero_collapse(g: Stage, b: Clock) {
  const intro = onAt(b, 0, 36);
  const prodT = on(b, 'prod', 44);
  const cluesT = on(b, 'clues', 52);
  const zeroWallT = on(b, 'zeroFactor', 48);
  const posCrashT = on(b, 'posZero', 52);
  const negCrashT = on(b, 'focus', 52);
  const [eq1Out, eq2In] = phaseSwap(on(b, 'bayesCrash', 62));
  const zeroGlowT = on(b, 'zeroOverZero', 44);
  const [anchOut, anchIn] = phaseSwap(on(b, 'overfit', 56));

  breatheCam(g, b, {ampScale: 0.004, ampY: 1.8, periodSec: 15});

  // Top unified LaTeX equation (strictly mutually exclusive phaseSwap)
  if (eq1Out > 0.01 && prodT > 0) {
    g.tex(`p(x \\mid y) = \\prod_{j=1}^{50000} p(x_j \\mid y) = \\cdots \\cdot \\textcolor{${P.cyan}}{p(x_{14210} \\mid y)} \\cdot \\textcolor{${P.coral}}{p(x_{35000} \\mid y)} \\cdots`,
      960,
      112,
      36,
      'formula',
      {a: eq1Out * clamp(prodT * 1.4), write: prodT, glow: zeroWallT * 4},
    );
  }
  if (eq2In > 0.01) {
    const w2 = on(b, 'bayesCrash', 48, 34);
    g.tex(`p(y=1 \\mid x) = \\frac{\\textcolor{${P.coral}}{0} \\cdot p(y=1)}{\\textcolor{${P.coral}}{0} \\cdot p(y=1) + \\textcolor{${P.coral}}{0} \\cdot p(y=0)} = \\frac{\\textcolor{${P.coral}}{0}}{\\textcolor{${P.coral}}{0 + 0}} = \\textcolor{${P.coral}}{\\frac{0}{0}}`,
      960,
      116,
      38,
      'formula',
      {a: eq2In, write: w2, glow: 6 + zeroGlowT * 10},
    );
  }

  // 3D perspective stage: dual likelihood tracks (y=1 spam back, y=0 non-spam front)
  const yaw = -0.34 + 0.06 * Math.sin((b.frame / 900) * Math.PI * 2);
  const cam = makeCam3D({
    yaw,
    pitch: 0.44,
    dist: 6.4,
    cx: 950,
    cy: 515,
    scale: 1020,
    target: [0, 0, 0.35],
  });

  drawGrid3D(g, cam, {
    xRange: [-2.85, 2.85],
    yRange: [-1.35, 1.35],
    z: 0,
    stepX: 0.95,
    stepY: 0.675,
    color: P.blue,
    borderColor: P.cyan,
    a: 0.24 * intro,
    borderAlpha: 0.65 * intro,
    main: true,
  });

  // Track labels anchored cleanly on left edge of 3D stage
  const spamLbl = cam.project([-3.12, 0.72, 0.14]);
  const hamLbl = cam.project([-3.12, -0.72, 0.14]);
  if (spamLbl.visible) {
    g.tex('y = 1', Math.max(90, spamLbl.x - 14), spamLbl.y - 6, 26, 'formula', {
      color: P.cyan,
      a: intro * 0.92,
      align: 'right',
    });
  }
  if (hamLbl.visible) {
    g.tex('y = 0', Math.max(90, hamLbl.x - 14), hamLbl.y + 4, 26, 'formula', {
      color: P.lightCyan,
      a: intro * 0.92,
      align: 'right',
    });
  }

  // Build 3D probability pillars along both tracks
  const pillars: Pillar3D[] = [];
  const xs = NEURIPS_CHAIN.map((_, i) => mix(-2.25, 2.25, i / (NEURIPS_CHAIN.length - 1)));
  const neuripsIdx = 4; // #35000 "neurips"
  const xWall = xs[neuripsIdx];

  for (let i = 0; i < NEURIPS_CHAIN.length; i++) {
    const cw = NEURIPS_CHAIN[i];
    const x = xs[i];
    const afterWall = i > neuripsIdx;
    const grow = onAt(b, 40 + i * 26, 40);

    // Spam track (y3 = +0.72)
    const spamDim = afterWall ? mix(1, 0.22, posCrashT) : mix(1, 0.55, posCrashT * 0.5);
    if (!cw.unseen) {
      pillars.push({
        cx: x,
        cy: 0.72,
        w: 0.44,
        d: 0.42,
        z0: 0,
        z1: cw.pSpam * 1.48 * grow * (afterWall ? mix(1, 0.12, posCrashT) : 1),
        fillTop: P.lightCyan,
        fillFront: P.cyan,
        fillSide: P.blue,
        line: P.white,
        a: intro * spamDim * 0.92,
        main: true,
      });
    }

    // Non-spam track (y3 = -0.72)
    const hamDim = afterWall ? mix(1, 0.22, negCrashT) : mix(1, 0.55, negCrashT * 0.5);
    if (!cw.unseen) {
      pillars.push({
        cx: x,
        cy: -0.72,
        w: 0.44,
        d: 0.42,
        z0: 0,
        z1: cw.pHam * 1.48 * grow * (afterWall ? mix(1, 0.12, negCrashT) : 1),
        fillTop: P.cyan,
        fillFront: P.blue,
        fillSide: P.purple,
        line: P.lightCyan,
        a: intro * hamDim * 0.92,
        main: true,
      });
    }
  }
  drawPillars3D(g, cam, pillars);

  // Translucent glowing coral Zero Wall plane at x = xWall (#35000 "neurips")
  if (zeroWallT > 0.01) {
    drawSurface3D(
      g,
      cam,
      (u, v) => [xWall, u, v],
      [-1.32, 1.32],
      [0, 1.55 * zeroWallT],
      {
        nu: 12,
        nv: 10,
        color: P.coral,
        color2: P.orange,
        wireColor: P.coral,
        wireSt: 0.85,
        a: 0.42 * zeroWallT,
        shadeStrength: 0.25,
        main: true,
      },
    );

    // Highlight empty zero slots on floor at #35000
    for (const ty of [0.72, -0.72]) {
      const p0 = cam.project([xWall, ty, 0.02]);
      if (p0.visible) {
        drawRing(g, p0.x, p0.y, 14 * zeroWallT, P.coral, {
          st: 3.0,
          a: zeroWallT,
          glow: 12,
        });
      }
    }
  }

  // Flowing product energy ribbon racing left -> right, slamming into Zero Wall and flatlining at z=0
  const racePos = mix(-2.75, 2.72, ease((b.frame - 280) / 560));
  const drawSignalTrack = (y3: number, col: string, crashT: number) => {
    const pts: Vec3[] = [];
    const steps = 44;
    for (let s = 0; s <= steps; s++) {
      const xv = mix(-2.75, racePos, s / steps);
      const pastWall = xv >= xWall;
      let zv = 0.62 + 0.16 * Math.sin(xv * 2.4 + b.frame * 0.06);
      if (pastWall) {
        const drop = clamp((xv - xWall) / 0.28);
        zv = mix(zv, 0.02, clamp(drop * crashT));
      }
      pts.push([xv, y3, zv]);
    }
    const [okA, deadA] = crossfade(crashT);
    if (okA > 0.01 && cluesT > 0) {
      drawCurve3D(g, cam, pts, col, {st: 3.4, a: cluesT * okA * 0.9, glow: 10});
    }
    if (deadA > 0.01) {
      // Split into pre-wall healthy segment and post-wall collapsed coral zero line
      const prePts = pts.filter(p => p[0] <= xWall + 0.02);
      const postPts = pts.filter(p => p[0] >= xWall - 0.02);
      if (prePts.length >= 2) {
        drawCurve3D(g, cam, prePts, col, {st: 3.0, a: deadA * 0.72, glow: 6});
      }
      if (postPts.length >= 2) {
        drawCurve3D(g, cam, postPts, P.coral, {st: 3.6, a: deadA * 0.95, glow: 12});
      }
    }
  };
  drawSignalTrack(0.72, P.cyan, posCrashT);
  drawSignalTrack(-0.72, P.lightCyan, negCrashT);

  // Clean word labels below front edge of 3D grid (generous clearance below blue perimeter)
  for (let i = 0; i < NEURIPS_CHAIN.length; i++) {
    const cw = NEURIPS_CHAIN[i];
    const lp = cam.project([xs[i], -1.78, 0]);
    if (!lp.visible) continue;
    const isZero = Boolean(cw.unseen);
    const [normA, alertA] = isZero ? crossfade(zeroWallT) : [1, 0];
    if (normA > 0.01) {
      safeText(g, cw.word, lp.x, Math.min(790, lp.y + 18), 22, 'anchor', {
        color: P.gloss,
        a: intro * normA * 0.9,
      });
    }
    if (alertA > 0.01) {
      safeText(g, '"neurips"', lp.x, Math.min(780, lp.y + 14), 24, 'anchor', {
        color: P.coral,
        a: intro * alertA,
        weight: 700,
      });
      safeText(g, '#35,000  (= 0)', lp.x, Math.min(812, lp.y + 44), 20, 'number', {
        color: P.coral,
        a: intro * alertA * 0.95,
      });
    }
  }

  // Callout above the Zero Wall with crisp clearance
  const wallTop = cam.project([xWall, 0, 1.72]);
  if (wallTop.visible && zeroWallT > 0.01) {
    g.tex(`p(x_{35000}=1 \\mid y) = 0`, wallTop.x, Math.max(204, wallTop.y - 38), 28, 'formula', {
      color: P.coral,
      a: zeroWallT,
      glow: 6,
    });
  }

  // Restrained bottom bilingual anchors (strictly y <= 845, well above y=890 subtitle band)
  bilingualAnchor(g, 'Single Zero Annihilates Product', '一票否决', 470, 842, intro * 0.92, {
    size: 22,
    enColor: P.cyan,
    zhColor: P.gloss,
  });
  if (anchOut > 0.01) {
    bilingualAnchor(g, '0 / 0 Singularity', '零除零崩溃', 1430, 842, zeroWallT * anchOut, {
      size: 22,
      enColor: P.coral,
      zhColor: P.gloss,
    });
  }
  if (anchIn > 0.01) {
    bilingualAnchor(g, 'Finite-Sample Overfitting', '有限样本过拟合', 1430, 842, anchIn, {
      size: 22,
      enColor: P.gold,
      zhColor: P.gloss,
    });
  }
}

// ---------------------------------------------------------------------------
// Scene 52: l05_52_laplace_smoothing_card (2143f) — Scholarly #F2F1EC Paper Card #3
// SHOWCASE PNG #52: General k-class (+1/+k) & Binary Naive Bayes (+1/+2)
// ---------------------------------------------------------------------------
function s52_laplace_smoothing_card(g: Stage, b: Clock) {
  const cardIn = onAt(b, 0, 40);
  const titleT = on(b, 'titleIn', 36);
  const genT = on(b, 'general', 40);
  const mleT = on(b, 'mle', 42);
  const lapT = on(b, 'focus', 44);
  const addOneT = on(b, 'addOne', 36);
  const addKT = on(b, 'addK', 36);
  const binT = on(b, 'binary', 40);
  const k2T = on(b, 'k2', 36);
  const nbT = on(b, 'nbFormulas', 48);

  // Subtle camera stillness for scholarly manuscript plate
  breatheCam(g, b, {ampScale: 0.0025, ampY: 1.2, periodSec: 18});

  // #F2F1EC warm scholarly paper sheet: 84% width (1612px), 83.1% height (y = 76..816, spotless y=890..1080)
  const px = 154;
  const py = 76;
  const pw = 1612;
  const ph = 740;
  g.paper([px, py, pw, ph], cardIn);

  // Top scholarly epigraph & fine 1px hairline rule
  const headA = cardIn * mix(0.25, 1, titleT);
  bilingualAnchor(g, 'Laplace Smoothing', '拉普拉斯平滑', 960, 120, headA, {
    size: 32,
    enColor: P.bg,
    zhColor: P.axis,
    weight: 700,
  });
  g.line([px + 68, 152, px + pw - 68, 152], P.axis, 1.2, cardIn * 0.42);

  // ---- UPPER SECTION: General k-Class Multinomial (+1 / +k) ----
  const sec1A = cardIn * genT;
  if (sec1A > 0.01) {
    bilingualAnchor(g, 'Multinomial Variable', '通用多项随机变量', px + 72, 188, sec1A, {
      size: 24,
      enColor: P.bg,
      zhColor: P.axis,
      align: 'left',
      weight: 700,
    });
    g.tex('z \\in \\{1, 2, \\dots, k\\}', px + pw - 72, 188, 28, 'formula', {
      color: P.axis,
      a: sec1A,
      align: 'right',
    });
  }

  // Left: Unsmoothed MLE (dims smoothly to P.axis once Laplace smoothing arrives)
  if (mleT > 0.01) {
    const [freshA, dimA] = crossfade(lapT);
    const mleLatex = '\\phi_j = \\frac{\\sum_{i=1}^{m} \\mathbf{1}\\{z^{(i)} = j\\}}{m}';
    if (freshA > 0.01) {
      g.tex(mleLatex, 495, 316, 38, 'formula', {
        color: P.bg,
        a: mleT * freshA,
        write: mleT,
      });
    }
    if (dimA > 0.01) {
      g.tex(mleLatex, 495, 316, 38, 'formula', {
        color: P.axis,
        a: mleT * dimA * 0.85,
      });
    }
    safeText(g, 'Standard MLE · 传统极大似然', 495, 408, 21, 'gloss', {
      color: P.axis,
      a: mleT * 0.85,
    });
  }

  // Horizontal transformation arrow (MLE -> Laplace Smoothed)
  if (lapT > 0.01) {
    const ax0 = 750;
    const ax1 = mix(ax0, 882, lapT);
    g.line([ax0, 316, ax1, 316], P.coral, 2.8, lapT, true, false);
    safeText(g, '+1 / +k', 816, 288, 22, 'number', {
      color: P.coral,
      a: lapT,
      weight: 700,
    });
  }

  // Right: Laplace-smoothed general k-class MLE
  if (lapT > 0.01) {
    g.tex(`\\phi_j = \\frac{\\textcolor{${P.coral}}{1} + \\sum_{i=1}^{m} \\mathbf{1}\\{z^{(i)} = j\\}}{\\textcolor{${P.purple}}{k} + m}`,
      1295,
      316,
      44,
      'formula',
      {
        color: P.bg,
        a: lapT,
        write: lapT,
      },
    );

    // Subtle scholarly callout lines highlighting +1 (numerator) and +k (denominator)
    if (addOneT > 0.01) {
      g.line([1156, 256, 1112, 224], P.coral, 1.8, addOneT * 0.85);
      g.dot(1156, 256, 4.2, P.coral, addOneT);
      safeText(g, '+1 pseudo-count · 分子加 1', 1098, 222, 21, 'anchor', {
        color: P.coral,
        a: addOneT,
        align: 'right',
        weight: 700,
      });
    }
    if (addKT > 0.01) {
      g.line([1294, 378, 1332, 412], P.purple, 1.8, addKT * 0.85);
      g.dot(1294, 378, 4.2, P.purple, addKT);
      safeText(g, '+k classes · 分母加类别数 k', 1346, 414, 21, 'anchor', {
        color: P.purple,
        a: addKT,
        align: 'left',
        weight: 700,
      });
    }
  }

  // Center delicate horizontal hairline separator
  g.line([px + 68, 460, px + pw - 68, 460], P.axis, 1.2, cardIn * mix(0.2, 0.55, binT));

  // ---- LOWER SECTION: Binary Naive Bayes (k = 2, +1 / +2) ----
  const sec2A = cardIn * binT;
  if (sec2A > 0.01) {
    bilingualAnchor(g, 'Binary Naive Bayes', '二值朴素贝叶斯', px + 72, 498, sec2A, {
      size: 24,
      enColor: P.bg,
      zhColor: P.axis,
      align: 'left',
      weight: 700,
    });
    g.tex(`k = \\textcolor{${P.purple}}{2} \\quad (x_j \\in \\{0, 1\\})`,
      px + pw - 72,
      498,
      28,
      'formula',
      {
        color: P.bg,
        a: sec2A * mix(0.45, 1, k2T),
        align: 'right',
      },
    );
  }

  // Two side-by-side binary Naive Bayes Laplace-smoothed MLE formulas
  if (nbT > 0.01) {
    // Left: Spam (y = 1)
    safeText(g, 'Spam · y = 1', 562, 552, 22, 'anchor', {
      color: P.blue,
      a: nbT,
      weight: 700,
    });
    g.tex(`\\phi_{j \\mid y=1} = \\frac{\\textcolor{${P.coral}}{1} + \\sum_{i=1}^{m} \\mathbf{1}\\{x_j^{(i)}=1 \\wedge y^{(i)}=1\\}}{\\textcolor{${P.purple}}{2} + \\sum_{i=1}^{m} \\mathbf{1}\\{y^{(i)}=1\\}}`,
      562,
      648,
      32,
      'formula',
      {
        color: P.bg,
        a: nbT,
        write: nbT,
      },
    );

    // Subtle vertical divider between spam & non-spam estimators
    g.line([960, 544, 960, 738], P.axis, 1.1, nbT * 0.4);

    // Right: Non-spam (y = 0)
    safeText(g, 'Non-Spam · y = 0', 1358, 552, 22, 'anchor', {
      color: P.coral,
      a: nbT,
      weight: 700,
    });
    g.tex(`\\phi_{j \\mid y=0} = \\frac{\\textcolor{${P.coral}}{1} + \\sum_{i=1}^{m} \\mathbf{1}\\{x_j^{(i)}=1 \\wedge y^{(i)}=0\\}}{\\textcolor{${P.purple}}{2} + \\sum_{i=1}^{m} \\mathbf{1}\\{y^{(i)}=0\\}}`,
      1358,
      648,
      32,
      'formula',
      {
        color: P.bg,
        a: nbT,
        write: nbT,
      },
    );
  }

  // Bottom citation on paper card (scholarly Ma & Ng attribution, y = 792)
  safeText(g, 'Ma & Ng, CS229 Notes §4.2.1, pp. 46–47', px + pw - 42, 792, 19, 'source', {
    color: P.axis,
    a: cardIn * 0.88,
    align: 'right',
  });
}

// ---------------------------------------------------------------------------
// Scene 53: l05_53_laplace_properties_and_simplex (2050f)
// 3D probability pillar array lifted by translucent emerald Laplace floor + live Sum = 1.00 gauge
// ---------------------------------------------------------------------------
function s53_laplace_properties_and_simplex(g: Stage, b: Clock) {
  const intro = onAt(b, 0, 36);
  const liftT = on(b, 'twoRules', 72); // smooth floor lift +1 / re-normalization by k+m
  const rule1W = on(b, 'rule1', 48);
  const sumHitT = on(b, 'focus', 44);
  const [eq1Out, eq2In] = phaseSwap(on(b, 'rule2', 56));
  const [eq2Out, eq3In] = phaseSwap(on(b, 'prior', 56));

  breatheCam(g, b, {ampScale: 0.004, ampY: 1.8, periodSec: 15});

  // Top unified formula with clean 3-phase mutually exclusive handoff
  const eq1A = eq1Out * clamp(rule1W * 1.4);
  if (eq1A > 0.01 && rule1W > 0) {
    g.tex(`\\sum_{j=1}^{k} \\phi_j = \\frac{\\textcolor{${P.green}}{k} + \\textcolor{${P.cyan}}{m}}{\\textcolor{${P.purple}}{k} + \\textcolor{${P.cyan}}{m}} = \\textcolor{${P.gold}}{1.00}`,
      960,
      108,
      44,
      'formula',
      {a: eq1A, write: rule1W, glow: sumHitT * 10},
    );
  }
  const eq2A = eq2In * eq2Out;
  if (eq2A > 0.01) {
    const w2 = on(b, 'rule2', 46, 32);
    g.tex(`\\forall j \\in \\{1, \\dots, k\\}, \\quad \\phi_j = \\frac{\\textcolor{${P.green}}{1} + c_j}{\\textcolor{${P.purple}}{k} + m} \\ge \\frac{1}{k + m} \\; \\textcolor{${P.green}}{> 0}`,
      960,
      108,
      38,
      'formula',
      {a: eq2A, write: w2, glow: 8},
    );
  }
  if (eq3In > 0.01) {
    const w3 = on(b, 'prior', 46, 32);
    g.tex(`\\phi_y = \\frac{\\sum_{i=1}^{m} \\mathbf{1}\\{y^{(i)}=1\\}}{m} \\approx \\frac{1 + \\sum_{i=1}^{m} \\mathbf{1}\\{y^{(i)}=1\\}}{2 + m}`,
      960,
      108,
      36,
      'formula',
      {a: eq3In, write: w3, glow: 5},
    );
  }

  // Left-Center 3D Simplex Pillar Stage (k = 6 classes, m = 10 empirical counts)
  const yaw = -0.36 + 0.07 * Math.sin((b.frame / 850) * Math.PI * 2);
  const cam = makeCam3D({
    yaw,
    pitch: 0.44,
    dist: 6.2,
    cx: 690,
    cy: 535,
    scale: 940,
    target: [0, 0, 0.52],
  });

  drawGrid3D(g, cam, {
    xRange: [-2.6, 2.6],
    yRange: [-0.95, 0.95],
    z: 0,
    stepX: 0.866,
    stepY: 0.475,
    color: P.blue,
    borderColor: P.cyan,
    a: 0.26 * intro,
    borderAlpha: 0.65 * intro,
    main: true,
  });

  // Compute live probabilities as smoothT goes 0 -> 1
  const probs = simplexProbs(liftT);
  const denom = SIMPLEX_M + liftT * SIMPLEX_K;
  const floorZ = (liftT / denom) * 3.6; // scaled height for crisp 3D readability

  // Translucent glowing emerald Laplace Floor sheet lifting all pillars
  if (liftT > 0.01) {
    drawSurface3D(
      g,
      cam,
      (u, v) => [u, v, floorZ],
      [-2.52, 2.52],
      [-0.86, 0.86],
      {
        nu: 14,
        nv: 6,
        color: P.green,
        color2: P.lightCyan,
        wireColor: P.green,
        wireSt: 0.75,
        a: 0.28 * liftT,
        shadeStrength: 0.22,
        main: false,
      },
    );
  }

  // 3D stacked pillars: green Laplace +1 base slice [0..floorZ] + cyan empirical upper block [floorZ..totalZ]
  const pillars: Pillar3D[] = [];
  for (let j = 0; j < SIMPLEX_K; j++) {
    const x = mix(-2.05, 2.05, j / (SIMPLEX_K - 1));
    const empH = (SIMPLEX_COUNTS[j] / denom) * 3.6;
    const isZeroBin = SIMPLEX_COUNTS[j] === 0;

    if (floorZ > 0.01) {
      pillars.push({
        cx: x,
        cy: 0,
        w: 0.5,
        d: 0.56,
        z0: 0,
        z1: floorZ,
        fillTop: P.green,
        fillFront: P.green,
        fillSide: P.blue,
        line: P.white,
        a: intro * clamp(liftT * 1.4) * (isZeroBin ? 1.0 : 0.92),
        glow: isZeroBin ? 10 * eq2In : 0,
        main: true,
      });
    }
    if (empH > 0.01) {
      pillars.push({
        cx: x,
        cy: 0,
        w: 0.5,
        d: 0.56,
        z0: floorZ,
        z1: floorZ + empH,
        fillTop: P.lightCyan,
        fillFront: P.cyan,
        fillSide: P.blue,
        line: P.white,
        a: intro * 0.92,
        main: true,
      });
    }
  }
  drawPillars3D(g, cam, pillars);

  // Pillar labels & live probability readouts above tops
  for (let j = 0; j < SIMPLEX_K; j++) {
    const x = mix(-2.05, 2.05, j / (SIMPLEX_K - 1));
    const totalZ = probs[j] * 3.6;
    const topP = cam.project([x, 0, totalZ + 0.16]);
    const botP = cam.project([x, -1.16, 0]);
    const isZeroBin = SIMPLEX_COUNTS[j] === 0;
    if (topP.visible) {
      const [zColOut, zColIn] = isZeroBin ? crossfade(liftT) : [0, 1];
      const txt = probs[j].toFixed(2);
      if (isZeroBin && zColOut > 0.01) {
        safeText(g, txt, topP.x, topP.y - 16, 22, 'number', {color: P.coral, a: intro * zColOut});
      }
      if (zColIn > 0.01) {
        safeText(g, txt, topP.x, topP.y - 16, 22, 'number', {
          color: isZeroBin ? P.green : P.white,
          a: intro * zColIn,
          weight: isZeroBin ? 700 : 400,
        });
      }
    }
    if (botP.visible) {
      g.tex(`z=${j + 1}`, botP.x, Math.min(776, botP.y + 8), 22, 'formula', {
        color: P.gloss,
        a: intro * 0.9,
      });
    }
  }

  // Right Side: Live Simplex Conservation Bar (stacked probability column pinned to Sum = 1.00)
  const bx = 1480;
  const bw = 132;
  const byBot = 744;
  const byTop = 264;
  const bh = byBot - byTop;

  // Gold ceiling line at 1.00 (ends cleanly before 1.00 label!) and baseline at 0.00
  g.line([bx - 36, byTop, bx + bw + 34, byTop], P.gold, 2.4, intro * 0.95, false, true, false, sumHitT * 10);
  g.line([bx - 36, byBot, bx + bw + 34, byBot], P.axis, 1.8, intro * 0.85, false, true);
  safeText(g, '1.00', bx + bw + 50, byTop, 26, 'number', {
    color: P.gold,
    a: intro,
    align: 'left',
    weight: 700,
  });
  safeText(g, '0.00', bx + bw + 50, byBot, 22, 'number', {color: P.gloss, a: intro * 0.8, align: 'left'});

  let accY = byBot;
  for (let j = 0; j < SIMPLEX_K; j++) {
    const segH = probs[j] * bh;
    if (segH > 1.5) {
      const col = SIMPLEX_COLORS[j];
      const nextCol = j % 2 === 0 ? P.blue : P.cyan;
      g.gradRect([bx, accY - segH, bw, segH - 1.5], col, nextCol, {
        dir: 'x',
        line: P.white,
        st: 1.0,
        a: intro * 0.92,
        main: true,
      });
      if (segH >= 28) {
        g.tex(`\\phi_${j + 1}`, bx + bw * 0.5, accY - segH * 0.5, 22, 'formula', {
          color: P.bg,
          a: intro * 0.92,
        });
      }
    }
    accY -= segH;
  }

  // Sum readout above conservation column
  g.tex('\\sum \\phi_j = 1.00', bx + bw * 0.5, byTop - 36, 26, 'formula', {
    color: P.gold,
    a: intro,
    glow: sumHitT * 8,
  });

  // Bottom restrained bilingual anchors (y = 840, well clear of y = 890)
  bilingualAnchor(g, 'Strictly Positive', '严格为正', 420, 840, intro * clamp(liftT * 1.4), {
    size: 22,
    enColor: P.green,
    zhColor: P.gloss,
  });
  bilingualAnchor(g, 'Sum Equals 1.00', '概率守恒', 1020, 840, intro * 0.92, {
    size: 22,
    enColor: P.gold,
    zhColor: P.gloss,
  });
  bilingualAnchor(g, 'Prior Safe', '先验远离零', 1545, 840, eq3In * 0.95, {
    size: 22,
    enColor: P.lightCyan,
    zhColor: P.gloss,
  });
}

// ---------------------------------------------------------------------------
// Scene 54: l05_54_neurips_rescued_walkthrough (1694f) — 3D Climax
// SHOWCASE PNG #54: Zero Wall Dissolves, Laplace Floor Lifts #35,000, Posterior Restored
// ---------------------------------------------------------------------------
function s54_neurips_rescued_walkthrough(g: Stage, b: Clock) {
  const intro = onAt(b, 0, 36);
  const floorT = on(b, 'floorLift', 64);
  const spamEqT = on(b, 'focus', 40);
  const hamEqT = on(b, 'nonSpamProb', 40);
  const [eq1Out, eq2In] = phaseSwap(on(b, 'wallVanish', 56));
  const wallGoneT = on(b, 'wallVanish', 56);
  const restoredT = on(b, 'restored', 56);

  breatheCam(g, b, {ampScale: 0.004, ampY: 1.8, periodSec: 15});

  // Top unified formula (phaseSwap between lifted +1/+2 estimates and restored Bayes posterior)
  const w1 = on(b, 'floorLift', 46);
  if (eq1Out > 0.01 && w1 > 0) {
    g.tex(`\\phi_{35000 \\mid y=1} = \\frac{\\textcolor{${P.green}}{1}}{\\textcolor{${P.gold}}{2} + m_1} > 0 \\qquad \\phi_{35000 \\mid y=0} = \\frac{\\textcolor{${P.green}}{1}}{\\textcolor{${P.gold}}{2} + m_0} > 0`,
      960,
      108,
      36,
      'formula',
      {a: eq1Out * clamp(w1 * 1.4), write: w1, glow: 4 + (spamEqT + hamEqT) * 3},
    );
  }
  if (eq2In > 0.01) {
    const w2 = on(b, 'wallVanish', 46, 32);
    g.tex(`p(y=1 \\mid x) = \\frac{\\textcolor{${P.cyan}}{\\prod p(x_j \\mid y=1)p(y=1)}}{\\textcolor{${P.cyan}}{\\prod p(x_j \\mid y=1)p(y=1)} + \\textcolor{${P.green}}{\\prod p(x_j \\mid y=0)p(y=0)}} \\in (0, 1)`,
      960,
      110,
      33,
      'formula',
      {a: eq2In, write: w2, glow: 6 + restoredT * 6},
    );
  }

  // Left-Center 3D dual-track stage (callback to s51, now rescued!)
  const yaw = -0.32 + 0.06 * Math.sin((b.frame / 800) * Math.PI * 2);
  const cam = makeCam3D({
    yaw,
    pitch: 0.44,
    dist: 6.4,
    cx: 745,
    cy: 520,
    scale: 940,
    target: [0, 0, 0.35],
  });

  drawGrid3D(g, cam, {
    xRange: [-2.75, 2.75],
    yRange: [-1.32, 1.32],
    z: 0,
    stepX: 0.916,
    stepY: 0.66,
    color: P.blue,
    borderColor: P.cyan,
    a: 0.24 * intro,
    borderAlpha: 0.65 * intro,
    main: true,
  });

  // Rising emerald Laplace floor sheet across entire 3D grid
  const liftZ = 0.28 * floorT;
  if (floorT > 0.01) {
    drawSurface3D(
      g,
      cam,
      (u, v) => [u, v, liftZ],
      [-2.7, 2.7],
      [-1.26, 1.26],
      {
        nu: 14,
        nv: 8,
        color: P.green,
        color2: P.lightCyan,
        wireColor: P.green,
        wireSt: 0.7,
        a: 0.25 * floorT,
        shadeStrength: 0.22,
        main: false,
      },
    );
  }

  const xs = NEURIPS_CHAIN.map((_, i) => mix(-2.15, 2.15, i / (NEURIPS_CHAIN.length - 1)));
  const neuripsIdx = 4;
  const xWall = xs[neuripsIdx];

  // Track labels
  const sLbl = cam.project([-3.0, 0.72, 0.16]);
  const hLbl = cam.project([-3.0, -0.72, 0.16]);
  if (sLbl.visible) {
    g.tex('y=1', Math.max(84, sLbl.x - 10), sLbl.y - 4, 24, 'formula', {color: P.cyan, a: intro * 0.92, align: 'right'});
  }
  if (hLbl.visible) {
    g.tex('y=0', Math.max(84, hLbl.x - 10), hLbl.y + 4, 24, 'formula', {color: P.green, a: intro * 0.92, align: 'right'});
  }

  // Pillars: #35000 "neurips" rises cleanly out of zero into luminous emerald pedestals!
  const pillars: Pillar3D[] = [];
  for (let i = 0; i < NEURIPS_CHAIN.length; i++) {
    const cw = NEURIPS_CHAIN[i];
    const x = xs[i];
    const isNeurips = Boolean(cw.unseen);

    // Spam y=1 track
    const sBase = liftZ;
    const sTop = isNeurips ? liftZ + 0.08 * floorT : liftZ + cw.pSpam * 1.28;
    if (sTop > 0.02) {
      pillars.push({
        cx: x,
        cy: 0.72,
        w: 0.42,
        d: 0.4,
        z0: isNeurips ? 0 : sBase,
        z1: sTop,
        fillTop: isNeurips ? P.green : P.lightCyan,
        fillFront: isNeurips ? P.green : P.cyan,
        fillSide: P.blue,
        line: P.white,
        a: intro * 0.92,
        glow: isNeurips ? 12 * floorT : 0,
        main: true,
      });
    }
    if (!isNeurips && liftZ > 0.01) {
      pillars.push({
        cx: x,
        cy: 0.72,
        w: 0.42,
        d: 0.4,
        z0: 0,
        z1: liftZ,
        fillTop: P.green,
        fillFront: P.green,
        fillSide: P.blue,
        a: intro * floorT * 0.85,
        main: false,
      });
    }

    // Non-spam y=0 track
    const hTop = isNeurips ? liftZ + 0.10 * floorT : liftZ + cw.pHam * 1.32;
    if (hTop > 0.02) {
      pillars.push({
        cx: x,
        cy: -0.72,
        w: 0.42,
        d: 0.4,
        z0: isNeurips ? 0 : liftZ,
        z1: hTop,
        fillTop: isNeurips ? P.green : P.cyan,
        fillFront: isNeurips ? P.green : P.blue,
        fillSide: P.purple,
        line: P.lightCyan,
        a: intro * 0.92,
        glow: isNeurips ? 12 * floorT : 0,
        main: true,
      });
    }
    if (!isNeurips && liftZ > 0.01) {
      pillars.push({
        cx: x,
        cy: -0.72,
        w: 0.42,
        d: 0.4,
        z0: 0,
        z1: liftZ,
        fillTop: P.green,
        fillFront: P.green,
        fillSide: P.blue,
        a: intro * floorT * 0.85,
        main: false,
      });
    }
  }
  drawPillars3D(g, cam, pillars);

  // Coral Zero Wall dissolving away smoothly as Laplace floor lifts & wallVanish hits
  const wallAlpha = intro * (1 - clamp(floorT * 0.55 + wallGoneT * 0.45));
  if (wallAlpha > 0.02) {
    drawSurface3D(
      g,
      cam,
      (u, v) => [xWall, u, v],
      [-1.25, 1.25],
      [0, 1.48 * wallAlpha],
      {
        nu: 10,
        nv: 8,
        color: P.coral,
        wireColor: P.coral,
        wireSt: 0.8,
        a: 0.4 * wallAlpha,
        shadeStrength: 0.25,
        main: false,
      },
    );
  }

  // Smoothly flowing luminous evidence trajectories sailing cleanly over lifted #35000!
  const flowProg = clamp(mix(0.68, 1.0, wallGoneT));
  const drawRescuedCurve = (y3: number, col: string) => {
    const pts: Vec3[] = [];
    const steps = 42;
    const xEnd = mix(-2.65, 2.7, flowProg);
    for (let s = 0; s <= steps; s++) {
      const xv = mix(-2.65, xEnd, s / steps);
      const dip = Math.exp(-Math.pow((xv - xWall) / 0.36, 2));
      const baseZ = 0.68 + 0.14 * Math.sin(xv * 2.2 + b.frame * 0.06);
      const zv = mix(baseZ, liftZ + 0.14, dip * mix(0.95, 0.45, floorT));
      pts.push([xv, y3, zv]);
    }
    drawCurve3D(g, cam, pts, col, {st: 3.4, a: intro * (0.45 + 0.52 * floorT), glow: 10});
    if (wallGoneT > 0.05) {
      const phase = (b.frame * 0.012) % 1;
      const px3 = mix(-2.6, 2.65, phase);
      const dip = Math.exp(-Math.pow((px3 - xWall) / 0.36, 2));
      const pz3 = mix(0.68 + 0.14 * Math.sin(px3 * 2.2 + b.frame * 0.06), liftZ + 0.14, dip * 0.45);
      const pr = cam.project([px3, y3, pz3]);
      if (pr.visible) {
        drawGlowDot(g, pr.x, pr.y, 7.5, P.gold, {a: wallGoneT, glow: 14});
      }
    }
  };
  drawRescuedCurve(0.72, P.cyan);
  drawRescuedCurve(-0.72, P.green);

  // Word labels along front edge (generous clearance below blue 3D perimeter)
  for (let i = 0; i < NEURIPS_CHAIN.length; i++) {
    const cw = NEURIPS_CHAIN[i];
    const lp = cam.project([xs[i], -1.78, 0]);
    if (!lp.visible) continue;
    const isNeurips = Boolean(cw.unseen);
    if (isNeurips) {
      const [cOut, gIn] = crossfade(floorT);
      if (cOut > 0.01) {
        safeText(g, '"neurips"', lp.x, Math.min(768, lp.y + 10), 23, 'anchor', {color: P.coral, a: intro * cOut, weight: 700});
      }
      if (gIn > 0.01) {
        safeText(g, '"neurips"', lp.x, Math.min(768, lp.y + 10), 23, 'anchor', {color: P.green, a: intro * gIn, weight: 700});
        safeText(g, '#35,000 (+1/+2)', lp.x, Math.min(800, lp.y + 40), 20, 'number', {color: P.green, a: intro * gIn * 0.92});
      }
    } else {
      safeText(g, cw.word, lp.x, Math.min(768, lp.y + 10), 21, 'anchor', {color: P.gloss, a: intro * 0.88});
    }
  }

  // Right Side: Restored Posterior Gauge (shows clean valid non-spam vs spam posterior in (0, 1))
  const gx = 1430;
  const gw = 340;
  const gBaseY = 696;
  const gMaxH = 380;
  const gaugeA = intro * clamp(0.25 + 0.75 * floorT);

  // Delicate baseline & top reference line
  g.line([gx, gBaseY, gx + gw, gBaseY], P.axis, 2, gaugeA, false, true);
  g.line([gx, gBaseY - gMaxH, gx + gw, gBaseY - gMaxH], P.axis, 1.2, gaugeA * 0.45, false, false, true);
  safeText(g, 'Posterior · 后验概率', gx + gw * 0.5, gBaseY - gMaxH - 36, 24, 'anchor', {
    color: P.white,
    a: gaugeA,
    weight: 700,
  });

  // Two bars: Spam (y=1) small valid positive vs Non-Spam (y=0) tall decisive posterior
  const risePosterior = ease(wallGoneT * 0.85 + restoredT * 0.15);
  const spamH = gMaxH * mix(0.0, 0.14, risePosterior);
  const hamH = gMaxH * mix(0.0, 0.86, risePosterior);
  const barW = 92;
  const xSpamBar = gx + 48;
  const xHamBar = gx + 196;

  if (spamH > 2) {
    g.gradRect([xSpamBar, gBaseY - spamH, barW, spamH], P.cyan, P.blue, {
      dir: 'y',
      line: P.lightCyan,
      st: 1.4,
      a: gaugeA,
      main: true,
    });
  }
  if (hamH > 2) {
    g.gradRect([xHamBar, gBaseY - hamH, barW, hamH], P.green, P.lightCyan, {
      dir: 'y',
      line: P.white,
      st: 1.6,
      a: gaugeA,
      glow: 10 * risePosterior,
      main: true,
    });
  }

  // Labels under posterior bars
  g.tex('p(y=1 \\mid x)', xSpamBar + barW * 0.5, gBaseY + 34, 22, 'formula', {color: P.cyan, a: gaugeA});
  g.tex('p(y=0 \\mid x)', xHamBar + barW * 0.5, gBaseY + 34, 22, 'formula', {color: P.green, a: gaugeA});

  // Before wall vanishes, show soft "0/0" warning in gauge center; crossfade out cleanly!
  const crashWarnA = intro * (1 - clamp(floorT * 1.2));
  if (crashWarnA > 0.01) {
    g.tex('\\frac{0}{0}', gx + gw * 0.5, gBaseY - gMaxH * 0.5, 48, 'formula', {
      color: P.coral,
      a: crashWarnA,
      glow: 8,
    });
  }
  if (wallGoneT > 0.1) {
    safeText(g, 'Non-Spam · 正常投稿', xHamBar + barW * 0.5, gBaseY - hamH - 28, 21, 'anchor', {
      color: P.green,
      a: ease((wallGoneT - 0.1) / 0.9),
      weight: 700,
    });
  }

  // Bottom bilingual anchors
  bilingualAnchor(g, 'Zero Floor Lifted', '零地板抬升', 480, 842, intro * floorT, {
    size: 22,
    enColor: P.green,
    zhColor: P.gloss,
  });
  bilingualAnchor(g, 'Posterior Restored', '恢复稳健推断', 1420, 842, intro * wallGoneT, {
    size: 22,
    enColor: P.gold,
    zhColor: P.gloss,
  });
}

// ---------------------------------------------------------------------------
// Scene 55: l05_55_bernoulli_event_model_review (2104f)
// Multivariate Bernoulli generative coin-flip vocabulary sweep + 5x "buy" crushed to single 1
// ---------------------------------------------------------------------------
function s55_bernoulli_event_model_review(g: Stage, b: Clock) {
  const intro = onAt(b, 0, 36);
  const priorT = on(b, 'priorCoin', 44);
  const sweepProg = ease((b.frame - 948) / 420); // smooth floating-point scan across vocabulary!
  const [topAncOut, topEqIn] = phaseSwap(on(b, 'jointFormula', 56));
  const blindT = on(b, 'blindspot', 46);
  const fiveT = on(b, 'repeatFive', 42);

  breatheCam(g, b, {ampScale: 0.0035, ampY: 1.6, periodSec: 16});

  // Top zone: understated title anchor cleanly swaps out before unified joint formula writes in
  if (topAncOut > 0.01) {
    bilingualAnchor(g, 'Multivariate Bernoulli Event Model', '多元伯努利事件模型', 960, 102, intro * topAncOut, {
      size: 32,
      enColor: P.cyan,
      zhColor: P.gloss,
      weight: 700,
    });
  }
  if (topEqIn > 0.01) {
    const wEq = on(b, 'jointFormula', 44, 32);
    g.tex(`p(x, y) = \\textcolor{${P.gold}}{p(y)} \\prod_{j=1}^{\\textcolor{${P.purple}}{|V|}} \\textcolor{${P.cyan}}{p(x_j \\mid y)} \\qquad x_j \\in \\{0, 1\\}`,
      960,
      106,
      40,
      'formula',
      {a: topEqIn, write: wEq, glow: 5},
    );
  }

  // ---- UPPER-MIDDLE TIER: Generative Vocabulary Sweep (y = 205..470) ----
  const coinX = 240;
  const coinY = 326;
  drawRing(g, coinX, coinY, 64, P.gold, {st: 3.4, a: intro * (0.35 + 0.65 * priorT), glow: 12 * priorT, main: true});
  g.dot(coinX, coinY, 54, P.gold, intro * 0.14 * priorT);
  g.tex('p(y)', coinX, coinY - 8, 34, 'formula', {color: P.gold, a: intro * (0.45 + 0.55 * priorT)});
  safeText(g, 'y = 1 (Spam)', coinX, coinY + 90, 21, 'anchor', {color: P.gold, a: intro * priorT * 0.9});

  // Smooth bezier flow from prior coin into the vocabulary tape
  g.bezier([coinX + 74, coinY], [360, coinY], [385, coinY], [442, coinY], P.gold, {
    st: 2.8,
    a: intro * priorT * 0.85,
    t: priorT,
    arrow: true,
    glow: 6,
  });

  // Horizontal dictionary slots (8 representative words across 1..50,000) + coin bias meters
  const tapeX0 = 468;
  const tapeW = 1320;
  const slotStep = tapeW / VOCAB_SLOTS.length;
  const cellW = slotStep - 16;
  const cellY = 232;
  const cellH = 148;
  const coinBiases = [0.78, 0.04, 0.03, 0.86, 0.12, 0.02, 0.72, 0.03];

  // Floating-point scanner beam sweeping smoothly across the vocabulary
  const scanX = mix(tapeX0, tapeX0 + tapeW - 16, sweepProg);
  if (sweepProg > 0.01 && sweepProg < 0.99) {
    g.line([scanX, cellY - 22, scanX, cellY + cellH + 62], P.gold, 2.8, 0.85 * Math.sin(sweepProg * Math.PI), false, false, false, 12);
  }

  for (let i = 0; i < VOCAB_SLOTS.length; i++) {
    const slot = VOCAB_SLOTS[i];
    const sx = tapeX0 + i * slotStep;
    const cx = sx + cellW * 0.5;
    const slotReached = ease((sweepProg * VOCAB_SLOTS.length - i + 0.4) / 0.8);
    const active = slot.bit === 1;

    if (active) {
      g.gradRect([sx, cellY, cellW, cellH], P.cyan, P.blue, {
        dir: 'y',
        line: P.lightCyan,
        st: 1.8,
        a: intro * (0.28 + 0.68 * slotReached),
        glow: slot.highlight ? 12 * blindT : 4 * slotReached,
        main: true,
      });
    } else {
      g.rect([sx, cellY, cellW, cellH], P.axis, 1.5, intro * (0.35 + 0.35 * slotReached), true);
    }

    // Mini coin-bias probability bar inside bottom of each vocab cell
    const barW = cellW - 22;
    const barH = 10;
    g.rect([sx + 11, cellY + cellH - 22, barW, barH], P.axis, 1.0, intro * 0.45);
    g.gradRect([sx + 11, cellY + cellH - 22, barW * coinBiases[i], barH], active ? P.gold : P.blue, P.cyan, {
      dir: 'x',
      st: 0,
      a: intro * (0.45 + 0.5 * slotReached),
      main: false,
    });

    safeText(g, `#${slot.idx}`, cx, cellY - 22, 20, 'number', {color: P.gloss, a: intro * 0.78});
    safeText(g, slot.word, cx, cellY + 42, 22, 'anchor', {
      color: active ? P.white : P.gloss,
      a: intro * (active ? 0.98 : 0.72),
      weight: active ? 700 : 400,
    });
    safeText(g, String(slot.bit), cx, cellY + 92, 34, 'number', {
      color: active ? P.gold : P.axis,
      a: intro * (0.35 + 0.65 * slotReached),
      weight: 700,
    });
  }

  safeText(g, 'Loop Over Vocabulary · 遍历整本词表 (j = 1 .. 50,000)', tapeX0 + tapeW * 0.5, cellY + cellH + 34, 22, 'gloss', {
    color: P.gloss,
    a: intro * 0.88,
  });

  // ---- LOWER TIER: Real Spam Email Strip (visible subtly from intro, spotlights 5x "buy" -> 1 at blindspot!) ----
  const stripA = intro * (0.42 + 0.58 * blindT);
  const lowA = intro * blindT;
  const stripX0 = 132;
  const tokW = 104;
  const tokGap = 12;
  const stripY = 602;
  const stripH = 74;

  safeText(g, 'Spam Email · 垃圾邮件原文', stripX0 + (7 * (tokW + tokGap)) * 0.5 - 10, stripY - 34, 22, 'anchor', {
    color: P.coral,
    a: stripA,
    weight: 700,
  });

  for (let i = 0; i < SPAM_FIVE_BUYS.length; i++) {
    const tk = SPAM_FIVE_BUYS[i];
    const tx = stripX0 + i * (tokW + tokGap);
    if (tk.isBuy) {
      g.gradRect([tx, stripY, tokW, stripH], P.coral, P.orange, {
        dir: 'y',
        line: P.gold,
        st: 1.8,
        a: stripA * (0.55 + 0.45 * fiveT),
        glow: 10 * fiveT,
        main: true,
      });
      safeText(g, tk.word, tx + tokW * 0.5, stripY + stripH * 0.5, 25, 'anchor', {
        color: P.white,
        a: stripA,
        weight: 700,
      });
    } else {
      g.rect([tx, stripY, tokW, stripH], P.axis, 1.3, stripA * 0.65, true);
      safeText(g, tk.word, tx + tokW * 0.5, stripY + stripH * 0.5, 22, 'anchor', {
        color: P.gloss,
        a: stripA * 0.85,
      });
    }
  }

  // Converging coral compression funnel (5 occurrences -> 1 flat bit)
  const fx0 = 964;
  const fx1 = 1142;
  const fyMid = stripY + stripH * 0.5;
  if (lowA > 0.01) {
    g.poly(
      [
        [fx0, stripY - 12],
        [fx1, fyMid - 14],
        [fx1, fyMid + 14],
        [fx0, stripY + stripH + 12],
      ],
      {fill: P.coral, fill2: P.orange, line: P.coral, st: 1.4, a: lowA * 0.36, fillAlpha: 0.72, main: true},
    );
    g.bezier([fx0, fyMid], [fx0 + 70, fyMid], [fx1 - 50, fyMid], [fx1 + 14, fyMid], P.coral, {
      st: 3.0,
      a: lowA,
      t: fiveT,
      arrow: true,
      glow: 8,
    });
  }

  // Right: Single binary bit x_{2087} = 1 (softly linked from intro, spotlights at blindspot)
  const resX = 1184;
  const resW = 590;
  g.gradRect([resX, stripY - 8, 128, stripH + 16], P.coral, P.magenta, {
    dir: 'y',
    line: P.white,
    st: 1.8,
    a: stripA * 0.9,
    glow: 8 * fiveT,
    main: true,
  });
  safeText(g, '1', resX + 64, fyMid, 42, 'number', {color: P.white, a: stripA, weight: 700});

  if (fiveT > 0.01) {
    g.tex(`5 \\times \\text{"buy"} \\;\\longrightarrow\\; \\textcolor{${P.coral}}{x_{2087} = 1}`,
      resX + 158,
      fyMid,
      32,
      'formula',
      {a: fiveT, align: 'left', write: fiveT},
    );
  } else {
    g.tex(`x_{2087} = 1`, resX + 158, fyMid, 30, 'formula', {
      color: P.gloss,
      a: intro * 0.72 * (1 - lowA),
      align: 'left',
    });
  }
  if (lowA * fiveT > 0.01) {
    safeText(g, 'Word Frequency Lost · 词频信息被压扁', resX + resW * 0.5, stripY + stripH + 44, 22, 'gloss', {
      color: P.coral,
      a: lowA * fiveT,
    });
  }

  // Bottom restrained bilingual anchors
  bilingualAnchor(g, 'Loop Over Vocabulary', '遍历词表', 490, 842, intro * 0.92, {
    size: 22,
    enColor: P.cyan,
    zhColor: P.gloss,
  });
  bilingualAnchor(g, 'Ignores Word Counts', '忽略词频', 1430, 842, lowA * 0.95, {
    size: 22,
    enColor: P.coral,
    zhColor: P.gloss,
  });
}

// ---------------------------------------------------------------------------
// Scene 56: l05_56_multinomial_event_model (2504f)
// Variable-length word index sequence (x_1=1, x_2=35000, ..., x_d) drawn from shared |V|-way multinomial
// ---------------------------------------------------------------------------
function s56_multinomial_event_model(g: Stage, b: Clock) {
  const intro = onAt(b, 0, 36);
  const seqT = on(b, 'seqModel', 44);
  const docLenW = on(b, 'docLen', 46);
  const exT = on(b, 'example', 48);
  const genT = on(b, 'genProcess', 54);
  const [eq1Out, eq2In] = phaseSwap(on(b, 'jointMult', 56));

  breatheCam(g, b, {ampScale: 0.0035, ampY: 1.6, periodSec: 16});

  // Top unified formula: sequence representation -> joint multinomial formula
  if (eq1Out > 0.01 && docLenW > 0) {
    g.tex(`x = (x_1, x_2, \\dots, x_{\\textcolor{${P.green}}{d}}), \\qquad x_j \\in \\{1, 2, \\dots, \\textcolor{${P.purple}}{|V|}\\}`,
      960,
      106,
      40,
      'formula',
      {a: eq1Out * clamp(docLenW * 1.4), write: docLenW, glow: 4},
    );
  }
  if (eq2In > 0.01) {
    const w2 = on(b, 'jointMult', 46, 32);
    g.tex(`p(x, y) = \\textcolor{${P.gold}}{p(y)} \\prod_{j=1}^{\\textcolor{${P.green}}{d}} \\textcolor{${P.purple}}{p(x_j \\mid y)}`,
      960,
      106,
      44,
      'formula',
      {a: eq2In, write: w2, glow: 8},
    );
  }

  // ---- UPPER-CENTER: Variable-Length Document Token Sequence (y = 215..445) ----
  const seqX0 = 156;
  const seqW = 1608;
  const nTok = MULT_EMAIL_TOKENS.length;
  const step = seqW / nTok;
  const boxW = step - 26;
  const boxY = 264;
  const boxH = 128;

  // Crisp vector brackets framing the variable-length vector x = (x_1, ..., x_d)
  drawBracket(g, seqX0 - 24, boxY - 12, boxY + boxH + 12, 'left', {
    color: P.green,
    st: 2.8,
    a: intro * seqT,
    hook: 18,
    glow: 6,
  });
  drawBracket(g, seqX0 + seqW - 2, boxY - 12, boxY + boxH + 12, 'right', {
    color: P.green,
    st: 2.8,
    a: intro * seqT,
    hook: 18,
    glow: 6,
  });

  const tokCenters: number[] = [];
  for (let i = 0; i < nTok; i++) {
    const tk = MULT_EMAIL_TOKENS[i];
    const tx = seqX0 + i * step;
    const cx = tx + boxW * 0.5;
    tokCenters.push(cx);
    const appear = onAt(b, 200 + i * 32, 38);
    const isExFocus = i === 0 || i === 1;
    const isRepeat = i === 3 || i === 4;

    g.gradRect([tx, boxY, boxW, boxH], tk.accent, P.blue, {
      dir: 'y',
      line: isExFocus ? P.gold : P.white,
      st: isExFocus ? 2.2 : 1.4,
      a: intro * appear * (0.72 + 0.25 * (isExFocus ? exT : 1)),
      glow: isExFocus ? 12 * exT : isRepeat ? 8 * genT : 0,
      main: true,
    });

    // Position formula above slot (x_1, x_2, ..., x_d)
    const posLatex = i === nTok - 1 ? 'x_d' : `x_${tk.pos}`;
    g.tex(posLatex, cx, boxY - 30, 26, 'formula', {color: P.green, a: intro * appear});

    // Real word inside block
    safeText(g, `"${tk.word}"`, cx, boxY + 42, 26, 'anchor', {
      color: P.white,
      a: intro * appear,
      weight: 700,
    });
    // Vocabulary integer ID inside block
    safeText(g, `= ${tk.vocabId.toLocaleString('en-US')}`, cx, boxY + 90, 24, 'number', {
      color: P.gold,
      a: intro * appear * (isExFocus ? 0.5 + 0.5 * exT : 0.9),
      weight: 700,
    });
  }

  // Highlight bracket ABOVE x_4 & x_5 (zero overlap with sampling arrows below!)
  const repX0 = tokCenters[3] - boxW * 0.44;
  const repX1 = tokCenters[4] + boxW * 0.44;
  if (exT > 0.01) {
    g.line([repX0, boxY - 54, repX1, boxY - 54], P.green, 2.4, exT * 0.95, false, false, false, 8);
    safeText(g, 'Repeated "buy" kept twice · 重复词频完整保留', (repX0 + repX1) * 0.5, boxY - 76, 21, 'anchor', {
      color: P.green,
      a: exT,
      weight: 700,
    });
  }

  // ---- LOWER-CENTER: Shared |V|-Way Multinomial Distribution Spectrum (y = 535..775) ----
  const specX0 = 260;
  const specW = 1400;
  const specBaseY = 768;
  const specMaxH = 142;
  const nBars = 32;
  const specStep = specW / nBars;

  // Baseline for full |V| = 50,000 multinomial distribution
  g.line([specX0 - 18, specBaseY, specX0 + specW + 18, specBaseY], P.purple, 2.2, intro * (0.4 + 0.6 * genT), false, true);

  for (let k = 0; k < nBars; k++) {
    const bx = specX0 + k * specStep + 3;
    const bw = specStep - 6;
    // Zipf-like visual spectrum across vocabulary 1..|V|
    const hFrac = 0.22 + 0.72 * Math.pow(Math.sin(((k + 1) * 1.37) % Math.PI), 2) * Math.exp(-k * 0.028);
    const bh = specMaxH * hFrac * (0.35 + 0.65 * genT);
    const isHighlight = k === 0 || k === 7 || k === 21;
    g.gradRect([bx, specBaseY - bh, bw, bh], isHighlight ? P.gold : P.purple, isHighlight ? P.orange : P.magenta, {
      dir: 'y',
      line: isHighlight ? P.white : P.purple,
      st: 1.0,
      a: intro * (0.35 + 0.6 * genT),
      glow: isHighlight ? 10 * genT : 0,
      main: true,
    });
  }

  // Label beneath spectrum
  texWithGloss(g, '共享全词表多项分布', 'p(x_j \\mid y), \\; |V| = 50,000', 960, 798, 22, {
    texSize: 24,
    glossColor: P.gloss,
    texColor: P.purple,
    a: intro * (0.5 + 0.5 * genT),
  });

  // Sampling bezier arcs rising from shared |V|-way multinomial into each token position
  if (genT > 0.01) {
    const srcAnchors = [specX0 + 18, specX0 + 21 * specStep, specX0 + 14 * specStep, specX0 + 7 * specStep, specX0 + 7 * specStep, specX0 + 25 * specStep];
    for (let i = 0; i < nTok; i++) {
      const sx = srcAnchors[i];
      const tx = tokCenters[i];
      const arcT = ease((genT * 1.35 - i * 0.06) / 0.85);
      g.bezier(
        [sx, specBaseY - specMaxH * 0.65],
        [sx, 515],
        [tx, 495],
        [tx, boxY + boxH + 8],
        MULT_EMAIL_TOKENS[i].accent,
        {st: 2.2, a: arcT * 0.76, t: arcT, arrow: true, glow: 6},
      );
    }
  }

  // Bottom bilingual anchors
  bilingualAnchor(g, 'Multinomial Event Model', '多项事件模型', 470, 845, intro * 0.92, {
    size: 22,
    enColor: P.purple,
    zhColor: P.gloss,
  });
  bilingualAnchor(g, 'Variable Length d', '按文档长度连乘', 1450, 845, intro * seqT, {
    size: 22,
    enColor: P.green,
    zhColor: P.gloss,
  });
}

// ---------------------------------------------------------------------------
// Scene 57: l05_57_multinomial_mle_and_laplace (2143f)
// SHOWCASE PNG #57: Multinomial MLE + Laplace (+1 / +|V|) & Bernoulli +2 vs Multinomial +|V|
// ---------------------------------------------------------------------------
function s57_multinomial_mle_and_laplace(g: Stage, b: Clock) {
  const intro = onAt(b, 0, 36);
  const paramW = on(b, 'params', 44);
  const [eq1Out, eq2In] = phaseSwap(on(b, 'focus', 56));
  const denomT = on(b, 'denom', 44);
  const numerT = on(b, 'numer', 44);
  const diffT = on(b, 'keyDiff', 52);

  breatheCam(g, b, {ampScale: 0.0035, ampY: 1.6, periodSec: 16});

  // ---- TOP HERO FORMULA ZONE (y = 85..325) ----
  if (eq1Out > 0.01 && paramW > 0) {
    g.tex(`\\phi_{k \\mid y=1} = p(x_j = k \\mid y = 1), \\qquad \\phi_{k \\mid y=0} = p(x_j = k \\mid y = 0)`,
      960,
      192,
      38,
      'formula',
      {a: eq1Out * clamp(paramW * 1.4), write: paramW, glow: 4},
    );
  }
  if (eq2In > 0.01) {
    const w2 = on(b, 'focus', 48, 32);
    g.tex(`\\phi_{k \\mid y=1} = \\frac{\\textcolor{${P.green}}{1} + \\sum_{i=1}^{m} \\sum_{j=1}^{d_i} \\mathbf{1}\\{x_j^{(i)} = k \\wedge y^{(i)} = 1\\}}{\\textcolor{${P.purple}}{|V|} + \\sum_{i=1}^{m} \\mathbf{1}\\{y^{(i)} = 1\\}\\, d_i}`,
      960,
      194,
      44,
      'formula',
      {a: eq2In, write: w2, glow: 5},
    );

    // Subtle luminous indicator tags for numerator (+1 + total hits) & denominator (+|V| + total length)
    if (numerT > 0.01) {
      safeText(g, 'All occurrences of word k across spam docs (+1) · 词频总计 + 1', 1055, 92, 21, 'anchor', {
        color: P.green,
        a: eq2In * numerT,
        weight: 700,
      });
    }
    if (denomT > 0.01) {
      safeText(g, 'Total words in all spam docs (+|V|) · 总词数之和 + 词表规模', 1055, 304, 21, 'anchor', {
        color: P.purple,
        a: eq2In * denomT,
        weight: 700,
      });
    }
  }

  // Delicate structural accent line under hero formula linking algebra to corpus & denominator panels
  g.line([210, 344, 1710, 344], P.axis, 1.4, intro * 0.45, false, true);
  if (eq2In > 0.01) {
    // Luminous curves routed cleanly outside left/right flanks of equation (ZERO overlap with phi or captions!)
    g.bezier([494, 200], [420, 246], [464, 326], [520, 378], P.green, {
      st: 2.2,
      a: eq2In * (0.35 + 0.6 * numerT),
      t: clamp(0.45 + 0.55 * numerT),
      arrow: true,
      glow: 6 * numerT,
      main: true,
    });
    g.bezier([1308, 226], [1420, 260], [1425, 326], [1390, 378], P.purple, {
      st: 2.2,
      a: eq2In * (0.35 + 0.6 * denomT),
      t: clamp(0.45 + 0.55 * denomT),
      arrow: true,
      glow: 6 * denomT,
      main: true,
    });
  }

  // ---- LOWER LEFT: Concrete Mini Spam Corpus Token Counting (x = 104..950, y = 415..780) ----
  const cX0 = 110;
  const cY0 = 438;
  const rowGap = 100;
  const tokW = 106;
  const tokH = 60;
  const tokGap = 12;

  safeText(g, 'Spam Corpus · 垃圾邮件语料词位计数 (k = "buy")', 520, 404, 23, 'anchor', {
    color: P.cyan,
    a: intro * 0.94,
    weight: 700,
  });

  for (let r = 0; r < MINI_SPAM_DOCS.length; r++) {
    const doc = MINI_SPAM_DOCS[r];
    const ry = cY0 + r * rowGap;
    g.tex(`d_${doc.idx} = ${doc.len}`, cX0 + 56, ry + tokH * 0.5, 25, 'formula', {
      color: P.gloss,
      a: intro * 0.92,
    });

    for (let c = 0; c < doc.tokens.length; c++) {
      const tk = doc.tokens[c];
      const tx = cX0 + 132 + c * (tokW + tokGap);
      const isHit = Boolean(tk.hit);
      if (isHit) {
        g.gradRect([tx, ry, tokW, tokH], P.green, P.cyan, {
          dir: 'x',
          line: P.gold,
          st: 2.0,
          a: intro * (0.65 + 0.35 * numerT),
          glow: 10 * numerT,
          main: true,
        });
      } else {
        g.gradRect([tx, ry, tokW, tokH], P.blue, P.purple, {
          dir: 'x',
          line: P.lightCyan,
          st: 1.2,
          a: intro * 0.42,
          main: true,
        });
      }
      safeText(g, tk.w, tx + tokW * 0.5, ry + tokH * 0.5, 22, 'anchor', {
        color: isHit ? P.white : P.gloss,
        a: intro * (isHit ? 1.0 : 0.88),
        weight: isHit ? 700 : 400,
      });
    }
  }

  // Live counting readout right below the 3 spam docs
  texWithGloss(g, '计数统计：', `\\frac{\\textcolor{${P.green}}{1} + 5}{\\textcolor{${P.purple}}{|V|} + (4 + 5 + 4)} = \\frac{6}{|V| + 13}`, 470, 774, 22, {
    texSize: 28,
    glossColor: P.gloss,
    texColor: P.white,
    a: intro * (0.45 + 0.55 * numerT),
  });

  // Vertical subtle divider
  g.line([974, 404, 974, 782], P.axis, 1.3, intro * 0.42, false, true);

  // ---- LOWER RIGHT: Smoothing Denominator Contrast: Bernoulli (+2) vs Multinomial (+|V|) ----
  const rX0 = 1036;
  const rBarMaxW = 640;
  const rAlpha = intro * (0.35 + 0.65 * diffT);

  safeText(g, 'Laplace Denominator · 平滑分母关键差异', rX0 + 360, 404, 23, 'anchor', {
    color: P.gold,
    a: rAlpha,
    weight: 700,
  });

  // Top bar: Bernoulli (+2, two outcomes {0, 1})
  const bY = 492;
  safeText(g, 'Bernoulli · 二值事件模型', rX0, bY - 28, 22, 'anchor', {
    color: P.cyan,
    a: rAlpha,
    align: 'left',
  });
  g.gradRect([rX0, bY, 92, 64], P.gold, P.orange, {
    dir: 'x',
    line: P.white,
    st: 1.6,
    a: rAlpha * 0.92,
    main: true,
  });
  g.tex('+2', rX0 + 114, bY + 32, 32, 'formula', {color: P.gold, a: rAlpha, align: 'left'});
  safeText(g, '2 outcomes: {0, 1}', rX0 + 188, bY + 32, 21, 'gloss', {
    color: P.gloss,
    a: rAlpha * 0.85,
    align: 'left',
  });

  // Bottom bar: Multinomial (+|V|, full vocabulary 50,000 outcomes!)
  const mY = 648;
  safeText(g, 'Multinomial · 多项事件模型', rX0, mY - 28, 22, 'anchor', {
    color: P.purple,
    a: rAlpha,
    align: 'left',
    weight: 700,
  });
  const multBarW = mix(140, rBarMaxW, diffT);
  g.gradRect([rX0, mY, multBarW, 68], P.purple, P.magenta, {
    dir: 'x',
    line: P.white,
    st: 1.8,
    a: rAlpha * 0.96,
    glow: 12 * diffT,
    main: true,
  });
  g.tex('+|V|', rX0 + multBarW + 18, mY + 34, 34, 'formula', {
    color: P.purple,
    a: rAlpha,
    align: 'left',
    glow: 8 * diffT,
  });
  safeText(g, '50,000 vocabulary words · 面对整本词表抽词', rX0, mY + 100, 21, 'gloss', {
    color: P.lightCyan,
    a: rAlpha * 0.92,
    align: 'left',
  });

  // Bottom bilingual anchors
  bilingualAnchor(g, 'Position-Invariant', '位置无关共享分布', 475, 845, intro * 0.92, {
    size: 22,
    enColor: P.cyan,
    zhColor: P.gloss,
  });
  bilingualAnchor(g, '+1 / +|V| Laplace', '词表级拉普拉斯平滑', 1435, 845, rAlpha, {
    size: 22,
    enColor: P.purple,
    zhColor: P.gloss,
  });
}

// ---------------------------------------------------------------------------
// Scene 58: l05_58_bernoulli_vs_multinomial_text (2000f)
// Ultra-clean borderless dual-track showdown (ZERO glass cards, fine golden spine & gradRect visuals)
// ---------------------------------------------------------------------------
function s58_bernoulli_vs_multinomial_text(g: Stage, b: Clock) {
  const intro = onAt(b, 0, 36);
  const bernT = on(b, 'bern', 44);
  const multT = on(b, 'mult', 44);
  const winT = on(b, 'winner', 52);
  const baseT = on(b, 'baseline', 48);

  breatheCam(g, b, {ampScale: 0.003, ampY: 1.4, periodSec: 17});

  // Spotlight dimming curve (smooth, never abrupt)
  const leftA = intro * mix(0.95, 0.56, winT * 0.65);
  const rightA = intro * mix(0.28, 1.0, clamp(multT * 1.1));

  // Central delicate golden vertical spine (x = 960)
  g.line([960, 108, 960, 742], P.gold, 1.8, intro * 0.52, false, true);

  // ---- COLUMN HEADINGS (y = 114, borderless with crisp accent rules) ----
  bilingualAnchor(g, 'Multivariate Bernoulli', '多元伯努利', 510, 112, leftA, {
    size: 30,
    enColor: P.cyan,
    zhColor: P.gloss,
    weight: 700,
  });
  g.line([130, 148, 890, 148], P.cyan, 2.2, leftA * 0.72, false, true);

  bilingualAnchor(g, 'Multinomial Event Model', '多项事件模型', 1410, 112, rightA, {
    size: 30,
    enColor: P.green,
    zhColor: P.gloss,
    weight: 700,
  });
  g.line([1030, 148, 1790, 148], P.green, 2.8, rightA * 0.92, false, true, false, 10 * winT);

  // ---- ROW 1 (y = 228): Feature Representation ----
  const r1Y = 232;
  // Left: binary vector strip
  g.tex(`x \\in \\{0, 1\\}^{|V|}`, 300, r1Y, 32, 'formula', {color: P.cyan, a: leftA});
  const bits = [1, 0, 0, 1, 0, 1, 0, 0];
  for (let i = 0; i < bits.length; i++) {
    const bx = 468 + i * 48;
    if (bits[i]) {
      g.gradRect([bx, r1Y - 22, 38, 44], P.cyan, P.blue, {dir: 'y', line: P.lightCyan, st: 1.2, a: leftA, main: true});
    } else {
      g.rect([bx, r1Y - 22, 38, 44], P.axis, 1.2, leftA * 0.6, true);
    }
    safeText(g, String(bits[i]), bx + 19, r1Y, 22, 'number', {color: bits[i] ? P.white : P.axis, a: leftA});
  }

  // Right: variable-length token ID sequence
  g.tex(`x \\in \\{1,\\dots,|V|\\}^{d_i}`, 1210, r1Y, 32, 'formula', {color: P.green, a: rightA});
  const ids = ['1', '35000', '2087', '2087'];
  for (let i = 0; i < ids.length; i++) {
    const bx = 1412 + i * 94;
    g.gradRect([bx, r1Y - 22, 84, 44], P.purple, P.green, {dir: 'x', line: P.white, st: 1.2, a: rightA * 0.92, main: true});
    safeText(g, ids[i], bx + 42, r1Y, 20, 'number', {color: P.white, a: rightA, weight: 700});
  }

  // ---- ROW 2 (y = 368): Repeated Word Weighting (5x "buy") ----
  const r2Y = 368;
  safeText(g, 'Presence Only · 只看有无', 310, r2Y, 24, 'anchor', {color: P.coral, a: leftA * (0.5 + 0.5 * bernT)});
  g.gradRect([505, r2Y - 18, 84, 36], P.coral, P.orange, {dir: 'x', line: P.white, st: 1.2, a: leftA * 0.85, main: true});
  safeText(g, '5× "buy" → 1', 715, r2Y, 23, 'number', {color: P.coral, a: leftA});

  safeText(g, 'Full Frequency · 保留词频', 1210, r2Y, 24, 'anchor', {color: P.green, a: rightA, weight: 700});
  for (let k = 0; k < 5; k++) {
    const h = 14 + k * 9;
    g.gradRect([1418 + k * 34, r2Y + 24 - h, 24, h], P.green, P.lightCyan, {
      dir: 'y',
      line: P.white,
      st: 1.0,
      a: rightA,
      glow: 6 * winT,
      main: true,
    });
  }
  safeText(g, '5× "buy" → ×5', 1694, r2Y, 23, 'number', {color: P.green, a: rightA, weight: 700});

  // ---- ROW 3 (y = 508): Joint Product Scope ----
  const r3Y = 508;
  g.tex(`p(y) \\prod_{j=1}^{\\textcolor{${P.cyan}}{|V|}} p(x_j \\mid y)`, 340, r3Y, 32, 'formula', {a: leftA});
  safeText(g, 'Full dictionary · 整本词表', 700, r3Y, 22, 'gloss', {color: P.gloss, a: leftA * 0.9});

  g.tex(`p(y) \\prod_{j=1}^{\\textcolor{${P.green}}{d_i}} p(x_j \\mid y)`, 1240, r3Y, 32, 'formula', {a: rightA});
  safeText(g, 'Document length · 实际词数', 1600, r3Y, 22, 'gloss', {color: P.lightCyan, a: rightA * 0.95});

  // ---- ROW 4 (y = 648): Laplace Smoothing Denominator ----
  const r4Y = 648;
  g.tex(`\\frac{1 + \\text{count}}{\\textcolor{${P.gold}}{2} + m_y}`, 310, r4Y, 32, 'formula', {a: leftA});
  g.gradRect([505, r4Y - 22, 74, 44], P.gold, P.orange, {dir: 'x', line: P.white, st: 1.3, a: leftA * 0.9, main: true});
  safeText(g, '+2 (binary)', 680, r4Y, 23, 'number', {color: P.gold, a: leftA});

  g.tex(`\\frac{1 + \\text{count}}{\\textcolor{${P.purple}}{|V|} + \\sum d_i}`, 1220, r4Y, 32, 'formula', {a: rightA});
  g.gradRect([1418, r4Y - 22, 240, 44], P.purple, P.green, {
    dir: 'x',
    line: P.white,
    st: 1.5,
    a: rightA * 0.95,
    glow: 8 * winT,
    main: true,
  });
  safeText(g, '+|V|', 1712, r4Y, 26, 'number', {color: P.purple, a: rightA, weight: 700});

  // Winner luminous emerald bracket under Right Track at `winner`
  if (winT > 0.01) {
    g.line([1030, 728, 1790, 728], P.green, 3.0, winT * 0.95, false, false, false, 12);
    bilingualAnchor(g, 'Higher Accuracy on Text', '真实文本分类更胜一筹', 1410, 760, winT, {
      size: 24,
      enColor: P.green,
      zhColor: P.white,
      weight: 700,
    });
  }

  // Closing golden takeaway line at `baseline` (y = 838)
  if (baseT > 0.01) {
    g.line([260, 804, 1660, 804], P.gold, 1.6, baseT * 0.65);
    bilingualAnchor(g, 'Fast Counting · Best First Text Baseline', '极速计数 · 文本分类首选黄金基线', 960, 838, baseT, {
      size: 24,
      enColor: P.gold,
      zhColor: P.gloss,
      weight: 700,
    });
  }
}

// ---------------------------------------------------------------------------
// Scene 59: l05_59_generative_vs_discriminative_panorama (2246f)
// Complete star-chart panorama: Discriminative Wing <-> Golden Bayes' Bridge <-> Generative Wing (GDA + NB)
// ---------------------------------------------------------------------------
function s59_generative_vs_discriminative_panorama(g: Stage, b: Clock) {
  const intro = onAt(b, 0, 38);
  const discT = on(b, 'discrim', 48);
  const discPropT = on(b, 'discrimProps', 42);
  const genT = on(b, 'focus', 48);
  const bridgeT = on(b, 'bayesBridge', 50);
  const gdaT = on(b, 'gdaBranch', 48);
  const nbT = on(b, 'nbBranch', 48);
  const effT = on(b, 'efficiency', 42);

  breatheCam(g, b, {ampScale: 0.0035, ampY: 1.5, periodSec: 17});

  // ---- LEFT WING: Discriminative Family (x = 120..740) ----
  const lA = intro * (0.25 + 0.75 * discT);
  bilingualAnchor(g, 'Discriminative', '判别式阵营', 420, 106, lA, {
    size: 30,
    enColor: P.coral,
    zhColor: P.gloss,
    weight: 700,
  });
  g.tex('p(y \\mid x)', 420, 168, 42, 'formula', {color: P.coral, a: lA, glow: 8 * discT});

  // Live miniature Discriminative Classifier Diagram (scatter + linear boundary + sigmoid curve)
  const dX0 = 180;
  const dY0 = 240;
  const dW = 480;
  const dH = 290;
  g.line([dX0, dY0 + dH, dX0 + dW, dY0 + dH], P.axis, 1.8, lA * 0.75, true, true);
  g.line([dX0, dY0 + dH, dX0, dY0], P.axis, 1.8, lA * 0.75, true, true);

  // Scattered positive (cyan) and negative (coral) samples cleanly split by golden boundary
  const dPos: readonly Point[] = [[265, 310], [315, 282], [358, 336], [240, 360], [392, 290], [295, 382]];
  const dNeg: readonly Point[] = [[478, 446], [532, 420], [568, 474], [446, 488], [600, 440], [516, 496]];
  for (const [px, py] of dPos) drawGlowDot(g, px, py, 7, P.cyan, {a: lA, glow: 7});
  for (const [px, py] of dNeg) drawGlowDot(g, px, py, 7, P.coral, {a: lA, glow: 7});

  // Direct golden linear decision boundary
  g.line([230, 498, 608, 268], P.gold, 3.2, lA, false, true, false, 10 * discT);

  // Miniature emerald Sigmoid curve tucked cleanly at right of scatter
  const sigPts: Point[] = [];
  for (let i = 0; i <= 32; i++) {
    const u = mix(-4.5, 4.5, i / 32);
    const sx = mix(220, 620, i / 32);
    const sy = mix(512, 262, 1 / (1 + Math.exp(-u)));
    sigPts.push([sx, sy]);
  }
  g.path(sigPts, P.green, 2.2, lA * 0.55, false, true);

  safeText(g, 'Logistic Regression · Softmax · Perceptron', 420, 586, 22, 'anchor', {
    color: P.white,
    a: lA,
    weight: 700,
  });
  bilingualAnchor(g, 'Weaker Assumptions · Robust', '弱假设 · 非高斯与大样本稳健', 420, 636, lA * (0.35 + 0.65 * discPropT), {
    size: 21,
    enColor: P.orange,
    zhColor: P.gloss,
  });

  // ---- CENTRAL GOLDEN BAYES' BRIDGE (x = 720..1200, y = 310..520) ----
  if (bridgeT > 0.01) {
    g.bezier([1165, 345], [1040, 290], [880, 290], [740, 345], P.gold, {
      st: 3.4,
      a: bridgeT * 0.95,
      t: bridgeT,
      arrow: true,
      glow: 12,
      main: true,
    });
    g.bezier([1165, 470], [1040, 520], [880, 520], [740, 470], P.gold, {
      st: 2.0,
      a: bridgeT * 0.52,
      t: bridgeT,
      dashed: true,
    });

    // Traveling golden photon along the bridge
    const ph = (b.frame * 0.01) % 1;
    const bx = mix(1150, 755, ph);
    const by = 345 - 42 * Math.sin(ph * Math.PI);
    drawGlowDot(g, bx, by, 6.5, P.gold, {a: bridgeT * Math.sin(ph * Math.PI), glow: 14});

    g.tex(`p(y \\mid x) = \\frac{\\textcolor{${P.cyan}}{p(x \\mid y)}\\,\\textcolor{${P.gold}}{p(y)}}{\\textcolor{${P.purple}}{p(x)}}`,
      960,
      406,
      30,
      'formula',
      {a: bridgeT, write: bridgeT, glow: 6},
    );
    bilingualAnchor(g, "Bayes' Bridge", '贝叶斯桥梁', 960, 470, bridgeT, {
      size: 21,
      enColor: P.gold,
      zhColor: P.gloss,
      weight: 700,
    });
  }

  // ---- RIGHT WING: Generative Family (x = 1180..1820) ----
  const rA = intro * (0.22 + 0.78 * genT);
  bilingualAnchor(g, 'Generative', '生成式阵营', 1500, 106, rA, {
    size: 30,
    enColor: P.cyan,
    zhColor: P.gloss,
    weight: 700,
  });
  g.tex('p(x \\mid y), \\; p(y)', 1500, 168, 40, 'formula', {color: P.cyan, a: rA, glow: 8 * genT});

  // Two smooth branching curves routed cleanly in the open inner channel (ZERO overlap with GDA text!)
  g.bezier([1435, 206], [1345, 224], [1285, 250], [1258, 286], P.cyan, {
    st: 2.2,
    a: rA * gdaT * 0.85,
    t: gdaT,
  });
  g.bezier([1408, 204], [1202, 232], [1198, 490], [1310, 548], P.purple, {
    st: 2.2,
    a: rA * nbT * 0.85,
    t: nbT,
  });

  // Upper-Right Sub-branch: Continuous GDA (dual concentric Gaussian ellipses + linear bisector)
  const gA = rA * (0.25 + 0.75 * gdaT);
  const drawEllipse = (cx: number, cy: number, rx: number, ry: number, rot: number, col: string, alpha: number) => {
    const pts: Point[] = [];
    for (let k = 0; k <= 36; k++) {
      const th = (k / 36) * Math.PI * 2;
      const lx = Math.cos(th) * rx;
      const ly = Math.sin(th) * ry;
      pts.push([cx + lx * Math.cos(rot) - ly * Math.sin(rot), cy + lx * Math.sin(rot) + ly * Math.cos(rot)]);
    }
    g.path(pts, col, 2.0, alpha, true);
  };
  drawEllipse(1286, 336, 56, 30, -0.45, P.cyan, gA * 0.9);
  drawEllipse(1286, 336, 30, 16, -0.45, P.lightCyan, gA * 0.7);
  drawEllipse(1396, 406, 56, 30, -0.45, P.coral, gA * 0.9);
  drawEllipse(1396, 406, 30, 16, -0.45, P.orange, gA * 0.7);
  g.line([1248, 434, 1432, 308], P.green, 2.6, gA, false, false, false, 8 * gdaT);

  bilingualAnchor(g, 'GDA (Continuous)', '高斯判别分析', 1620, 322, gA, {
    size: 22,
    enColor: P.cyan,
    zhColor: P.gloss,
    weight: 700,
  });
  g.tex('x \\mid y \\sim \\mathcal{N}(\\mu_y, \\Sigma)', 1620, 372, 26, 'formula', {color: P.lightCyan, a: gA});
  safeText(g, 'Shared Σ → Sigmoid Cliff', 1620, 418, 20, 'gloss', {color: P.green, a: gA * 0.9});

  // Lower-Right Sub-branch: Discrete Naive Bayes (star graph y -> x_1..x_4 + emerald Laplace floor)
  const nA = rA * (0.2 + 0.8 * nbT);
  const hubX = 1340;
  const hubY = 556;
  const leaves: readonly [number, number][] = [[1244, 650], [1308, 650], [1372, 650], [1436, 650]];
  for (const [lx, ly] of leaves) {
    g.line([hubX, hubY + 20, lx, ly - 18], P.purple, 2.0, nA * 0.85, true);
    drawRing(g, lx, ly, 16, P.purple, {st: 2.2, a: nA, glow: 4});
  }
  drawRing(g, hubX, hubY, 20, P.gold, {st: 2.6, a: nA, glow: 8, main: true});
  g.tex('y', hubX, hubY, 22, 'formula', {color: P.gold, a: nA});
  g.line([1226, 678, 1454, 678], P.green, 2.8, nA * 0.95, false, false, false, 8);

  bilingualAnchor(g, 'Naive Bayes (Text)', '朴素贝叶斯', 1626, 566, nA, {
    size: 22,
    enColor: P.purple,
    zhColor: P.gloss,
    weight: 700,
  });
  g.tex('p(x \\mid y) = \\prod_j p(x_j \\mid y)', 1626, 616, 25, 'formula', {color: P.purple, a: nA});
  safeText(g, '+1 / +|V| Laplace Smoothing', 1626, 662, 20, 'gloss', {color: P.green, a: nA * 0.9});

  // ---- BOTTOM UNIFYING TRADE-OFF SCALE (y = 770..845) ----
  const scaleA = intro * (0.68 + 0.32 * effT);
  g.line([210, 788, 1710, 788], P.gold, 2.0, scaleA * 0.72, false, true);
  drawGlowDot(g, 210, 788, 7, P.coral, {a: scaleA, glow: 8});
  drawGlowDot(g, 1710, 788, 7, P.cyan, {a: scaleA, glow: 8});
  bilingualAnchor(g, 'Weak Assumptions · Large-m Robustness', '弱假设鲁棒性', 475, 838, scaleA, {
    size: 21,
    enColor: P.coral,
    zhColor: P.gloss,
  });
  bilingualAnchor(g, 'Closed-Form Speed · Small-m Efficiency', '闭式极速与小样本高效', 1430, 838, scaleA, {
    size: 21,
    enColor: P.cyan,
    zhColor: P.gloss,
  });
}

// ---------------------------------------------------------------------------
// Scene 60: l05_60_closing_and_svm_preview (1637f + 90f hold)
// SHOWCASE PNG #60: 3D GDA Gaussians & Sigmoid recede -> Pure Golden Maximum Margin & SVM Geometry
// ---------------------------------------------------------------------------
function s60_closing_and_svm_preview(g: Stage, b: Clock) {
  const intro = onAt(b, 0, 40);
  const boundaryT = on(b, 'focus', 52);
  const marginT = on(b, 'margin', 60);
  const farewellT = on(b, 'farewell', 74); // 3D density mist fades cleanly away
  const svmT = on(b, 'svm', 56);
  const [ancOut, ancIn] = phaseSwap(on(b, 'farewell', 62));

  breatheCam(g, b, {ampScale: 0.003, ampY: 1.4, periodSec: 18});

  // ---- LAYER 1: Receding 3D Dual Gaussians + Sigmoid Cliff (fades out gracefully at `farewell`) ----
  const surfA = intro * (1 - farewellT);
  if (surfA > 0.015) {
    const yaw = -0.62 + 0.14 * ease(b.frame / 1200);
    const pitch = mix(0.46, 0.72, farewellT);
    const cam = makeCam3D({
      yaw,
      pitch,
      dist: mix(6.5, 7.6, farewellT),
      cx: 960,
      cy: 432,
      scale: 880,
      target: [0, 0, 0.38],
    });

    drawGrid3D(g, cam, {
      xRange: [-2.1, 2.1],
      yRange: [-2.1, 2.1],
      z: 0,
      stepX: 0.7,
      stepY: 0.7,
      color: P.blue,
      borderColor: P.cyan,
      a: 0.22 * surfA,
      borderAlpha: 0.55 * surfA,
      main: true,
    });

    drawSurfaces3D(g, cam, [
      {
        fn: (u, v) => gauss2D(u, v, 0.95, 0.88),
        uRange: [-2.0, 2.0],
        vRange: [-2.0, 2.0],
        opts: {
          nu: 16,
          nv: 16,
          color: P.cyan,
          color2: P.lightCyan,
          wireColor: P.cyan,
          wireSt: 0.55,
          a: 0.44 * surfA,
          yMaxScreen: 830,
          main: true,
        },
      },
      {
        fn: (u, v) => gauss2D(u, v, -0.95, -0.88),
        uRange: [-2.0, 2.0],
        vRange: [-2.0, 2.0],
        opts: {
          nu: 16,
          nv: 16,
          color: P.coral,
          color2: P.orange,
          wireColor: P.coral,
          wireSt: 0.55,
          a: 0.44 * surfA,
          yMaxScreen: 830,
          main: true,
        },
      },
      {
        fn: (u, v) => sigmoidCliff(u, v),
        uRange: [-1.85, 1.85],
        vRange: [-1.85, 1.85],
        opts: {
          nu: 14,
          nv: 14,
          color: P.green,
          wireColor: P.green,
          wireSt: 0.5,
          a: 0.24 * surfA,
          yMaxScreen: 830,
          main: false,
        },
      },
    ]);
  }

  // ---- LAYER 2: Iconic Maximum-Margin Linear Boundary & Support Vectors ----
  // Normalized coordinate box centered at (960, 442)
  const cx = 960;
  const cy = 442;
  const spanX = 560;
  const spanY = 310;
  const toScreen = (u: number, v: number): Point => [cx + u * spanX, cy - v * spanY];

  const geomA = intro * clamp(0.18 + 0.82 * boundaryT);

  // Delicate purple curved kernel contours emerging softly on outer wings at `svm`
  if (svmT > 0.01) {
    for (let ring = 0; ring < 3; ring++) {
      const rScale = 0.72 + ring * 0.16;
      const pts: Point[] = [];
      for (let s = 0; s <= 48; s++) {
        const th = mix(-Math.PI * 0.28, Math.PI * 0.42, s / 48);
        const ux = 0.28 + rScale * Math.cos(th) * 0.78;
        const vy = 0.22 + rScale * Math.sin(th) * 0.78;
        const [sx, sy] = toScreen(ux, vy);
        if (sx >= 90 && sx <= 1830 && sy >= 70 && sy <= 795) {
          pts.push([sx, sy]);
        }
      }
      if (pts.length >= 2) {
        g.path(pts, P.purple, 1.5, svmT * (0.28 - ring * 0.06), false, true);
      }
    }
  }

  // Soft emerald translucent margin street cleanly matching exact diagonal endpoints of margin lines
  if (marginT > 0.01) {
    const halfOff = 0.52 * marginT;
    const uTopA = Math.max(-0.42, halfOff - 0.94);
    const uTopB = Math.min(0.96, halfOff + 0.94);
    const uBotA = Math.max(-0.96, -halfOff - 0.94);
    const uBotB = Math.min(0.46, -halfOff + 0.94);
    const topA = toScreen(uTopA, halfOff - uTopA);
    const topB = toScreen(uTopB, halfOff - uTopB);
    const botA = toScreen(uBotA, -halfOff - uBotA);
    const botB = toScreen(uBotB, -halfOff - uBotB);

    g.poly([topA, topB, botB, botA], {
      fill: P.gold,
      fill2: P.green,
      a: 0.12 * marginT,
      fillAlpha: 1,
      main: true,
    });

    // Two crisp parallel dashed emerald margin hyperplanes gliding smoothly outward!
    g.line([topA[0], topA[1], topB[0], topB[1]], P.green, 2.8, marginT * 0.92, false, true, true, 8);
    g.line([botA[0], botA[1], botB[0], botB[1]], P.green, 2.8, marginT * 0.92, false, true, true, 8);
  }

  // Radiant central golden linear decision hyperplane (w^T x + b = 0)
  if (boundaryT > 0.01) {
    const pA = toScreen(-0.88, 0.88);
    const pB = toScreen(0.88, -0.88);
    const curA = lerpPt([cx, cy], pA, boundaryT);
    const curB = lerpPt([cx, cy], pB, boundaryT);
    g.line([curA[0], curA[1], curB[0], curB[1]], P.gold, 4.0, boundaryT, false, true, false, 14);
  }

  // Scattered class samples & ringed Support Vectors!
  for (const pt of SVM_POS_PTS) {
    const [sx, sy] = toScreen(pt.u, pt.v);
    drawGlowDot(g, sx, sy, pt.sv ? 9.5 : 7.5, P.cyan, {
      a: geomA * (pt.sv ? 1.0 : 0.78),
      glow: pt.sv ? 14 : 8,
      main: true,
    });
    if (pt.sv && marginT > 0.01) {
      drawRing(g, sx, sy, 18 * marginT, P.gold, {st: 2.8, a: marginT, glow: 12});
    }
  }
  for (const pt of SVM_NEG_PTS) {
    const [sx, sy] = toScreen(pt.u, pt.v);
    drawGlowDot(g, sx, sy, pt.sv ? 9.5 : 7.5, P.coral, {
      a: geomA * (pt.sv ? 1.0 : 0.78),
      glow: pt.sv ? 14 : 8,
      main: true,
    });
    if (pt.sv && marginT > 0.01) {
      drawRing(g, sx, sy, 18 * marginT, P.gold, {st: 2.8, a: marginT, glow: 12});
    }
  }

  // Perpendicular maximum-margin geometric gap arrow & unified LaTeX callouts
  if (marginT > 0.01) {
    const mCenter = toScreen(-0.22, 0.22);
    const mPos = toScreen(-0.22 + 0.26 * marginT, 0.22 + 0.26 * marginT);
    const mNeg = toScreen(-0.22 - 0.26 * marginT, 0.22 - 0.26 * marginT);
    g.line([mCenter[0], mCenter[1], mPos[0], mPos[1]], P.gold, 2.8, marginT, true, false, false, 10);
    g.line([mCenter[0], mCenter[1], mNeg[0], mNeg[1]], P.gold, 2.8, marginT, true, false, false, 10);

    // Top-left clean equation: Maximum Margin Hyperplane (generous clearance from margin lines)
    g.tex(`\\max_{w, b} \\; \\textcolor{${P.gold}}{\\gamma} \\qquad \\text{s.t. } y^{(i)}(w^T x^{(i)} + b) \\ge 1`,
      440,
      110,
      30,
      'formula',
      {a: marginT, write: on(b, 'margin', 44), glow: 5},
    );
  }

  // Top-right Kernel Trick equation & cleanly placed Support Vectors label (open right velvet!)
  if (svmT > 0.01) {
    g.tex(`K(x, z) = \\textcolor{${P.purple}}{\\phi(x)^T \\phi(z)}`,
      1470,
      110,
      32,
      'formula',
      {a: svmT, write: on(b, 'svm', 44), glow: 8},
    );
    bilingualAnchor(g, 'Support Vectors', '支持向量', 1605, 488, svmT * 0.94, {
      size: 23,
      enColor: P.gold,
      zhColor: P.gloss,
      weight: 700,
    });
  }

  // Bottom poetic anchors (strictly phaseSwap, ZERO "Next:" or "Act N" signpost!)
  if (ancOut > 0.01) {
    bilingualAnchor(g, 'Both Probabilistic Views', '生成与判别闭环', 960, 838, intro * ancOut, {
      size: 25,
      enColor: P.cyan,
      zhColor: P.gloss,
      weight: 700,
    });
  }
  if (ancIn > 0.01) {
    bilingualAnchor(g, 'Maximum Margin & Kernel Methods', '最大间隔与核方法', 960, 838, ancIn, {
      size: 26,
      enColor: P.gold,
      zhColor: P.white,
      weight: 700,
    });
  }
}

const scenes: Record<string, Draw> = {
  l05_51_zero_over_zero_collapse: s51_zero_over_zero_collapse,
  l05_52_laplace_smoothing_card: s52_laplace_smoothing_card,
  l05_53_laplace_properties_and_simplex: s53_laplace_properties_and_simplex,
  l05_54_neurips_rescued_walkthrough: s54_neurips_rescued_walkthrough,
  l05_55_bernoulli_event_model_review: s55_bernoulli_event_model_review,
  l05_56_multinomial_event_model: s56_multinomial_event_model,
  l05_57_multinomial_mle_and_laplace: s57_multinomial_mle_and_laplace,
  l05_58_bernoulli_vs_multinomial_text: s58_bernoulli_vs_multinomial_text,
  l05_59_generative_vs_discriminative_panorama: s59_generative_vs_discriminative_panorama,
  l05_60_closing_and_svm_preview: s60_closing_and_svm_preview,
};

export const paintAct6 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
