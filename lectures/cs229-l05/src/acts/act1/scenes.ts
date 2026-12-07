// Stanford CS229 Lecture 5 · Act 1 (Scenes 01–10): Discriminative vs Generative & Bayes' Rule.
// 100% VISUAL_CONSTITUTION_v3 compliant Refined 3B1B Cinema v3.
import {
  drawAxes3D,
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
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawBracket,
  drawCross,
  drawCurve2D,
  drawGlowDot,
  drawRing,
  on,
  phaseSwap,
  safeText,
} from '../../kit';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {measureTex} from '../../tex';
import {PALETTE as P} from '../../theme/palette';
import {
  BENIGN_PTS,
  BEN_MEAN,
  DENOM_DEMO,
  DOG_SAMPLES,
  ELEPHANT_SAMPLES,
  EMAIL_TOKENS,
  MALIGNANT_PTS,
  MAL_MEAN,
  MINI_LIN_PTS,
  MINI_PERC_NEG,
  MINI_PERC_POS,
  TEST_TUMOR,
  dogContour,
  elephantContour,
  ellipsePoints,
  gauss1D,
  gauss2D,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// ============================================================================
// Scene 01: Generative Learning Algorithms Opening (Discriminative vs Generative)
// ============================================================================
function s01GenerativeOpening(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.004, ampY: 2.0, periodSec: 16});

  const intro = b.intro(0.6);
  const tDisc = on(b, 'discrim', 48);
  const tBucket = on(b, 'bucket', 44);
  const tFocus = on(b, 'focus', 48);
  const tGen = on(b, 'gen', 52);
  const tGda = on(b, 'gda', 42);
  const tNb = on(b, 'nb', 42);
  const tBal = on(b, 'balance', 48);

  // Subtle ambient dimming when spotlighting GDA or Naive Bayes
  const gdaPulse = tGda * (1 - 0.35 * tNb * (1 - tBal));
  const nbPulse = tNb;

  // --- Center golden watershed meridian ---
  const splitH = mix(0, 320, tFocus);
  const merA = intro * mix(0.35, 0.92, tFocus);
  g.line([960, 445 - Math.max(40, splitH), 960, 445 + Math.max(40, splitH)], P.gold, 2.2, merA, false, true, false, 10 * tFocus);
  drawGlowDot(g, 960, 445, mix(5, 8.5, tFocus), P.gold, {a: intro, glow: 14, main: true});

  // Twin luminous bezier filaments radiating left (Discriminative) & right (Generative)
  if (tDisc > 0) {
    g.bezier([960, 445], [875, 445], [835, 434], [768, 434], P.green, {
      st: 2.4, a: tDisc * 0.72, t: tDisc, glow: 8, main: false,
    });
  }
  if (tGen > 0) {
    g.bezier([960, 445], [1055, 445], [1105, 298], [1168, 298], P.cyan, {
      st: 2.4, a: tGen * 0.85, t: tGen, glow: 10, main: false,
    });
    g.bezier([960, 445], [1055, 445], [1120, 590], [1208, 590], P.gold, {
      st: 2.4, a: tGen * 0.85, t: tGen, glow: 10, main: false,
    });
  }

  // --- LEFT STAGE: Discriminative Family (Linear, Logistic, Perceptron/GLM) ---
  const leftDim = mix(1, 0.62, tGen * (1 - tBal));
  const leftA = tDisc * leftDim;
  if (leftA > 0.005) {
    bilingualAnchor(g, 'Discriminative', '判别式', 450, 108, leftA, {
      size: 28, enColor: P.green, zhColor: P.gloss,
    });

    // Miniature 1: Linear Regression (y = 170..310)
    const axLin = createAxes2D({x0: 210, y0: 300, x1: 590, y1: 185, xRange: [0, 1], yRange: [0, 1]});
    drawAxes2D(g, axLin, {a: leftA * 0.75, gridAlpha: 0, main: true});
    for (const [mx, my] of MINI_LIN_PTS) {
      drawGlowDot(g, axLin.px(mx), axLin.py(my), 4.8, P.blue, {a: leftA, glow: 6});
    }
    drawCurve2D(g, axLin, x => 0.14 + 0.76 * x, {
      color: P.lightCyan, st: 2.8, a: leftA, t: tDisc, glow: 8, steps: 24, main: true,
    });
    safeText(g, 'Linear', 630, 244, 22, 'anchor', {color: P.gloss, a: leftA * 0.9, align: 'left'});

    // Miniature 2: Logistic Regression Sigmoid (y = 360..495)
    const axLog = createAxes2D({x0: 210, y0: 492, x1: 590, y1: 372, xRange: [-5, 5], yRange: [0, 1]});
    drawAxes2D(g, axLog, {a: leftA * 0.75, gridAlpha: 0, main: true});
    g.line([axLog.x0, axLog.py(0.5), axLog.x1, axLog.py(0.5)], P.axis, 1.2, leftA * 0.55, false, false, true);
    drawCurve2D(g, axLog, x => 1 / (1 + Math.exp(-1.15 * x)), {
      color: P.green, st: 3.2, a: leftA, t: ease((tDisc - 0.15) / 0.85), glow: 10, steps: 64, main: true,
    });
    safeText(g, 'Logistic', 630, 434, 22, 'anchor', {color: P.green, a: leftA, align: 'left'});

    // Miniature 3: Perceptron / GLM Boundary (y = 550..685)
    const axPerc = createAxes2D({x0: 210, y0: 684, x1: 590, y1: 560, xRange: [0, 1], yRange: [0, 1]});
    drawAxes2D(g, axPerc, {a: leftA * 0.75, gridAlpha: 0, main: true});
    for (const [px, py] of MINI_PERC_POS) {
      drawCross(g, axPerc.px(px), axPerc.py(py), 6.2, P.cyan, {st: 2.4, a: leftA, glow: 5});
    }
    for (const [nx, ny] of MINI_PERC_NEG) {
      drawRing(g, axPerc.px(nx), axPerc.py(ny), 6.0, P.coral, {st: 2.4, a: leftA, glow: 5});
    }
    g.line([axPerc.px(0.18), axPerc.py(0.88), axPerc.px(0.84), axPerc.py(0.14)], P.gold, 2.8, leftA, false, true, false, 8);
    safeText(g, 'Perceptron · GLM', 630, 622, 22, 'anchor', {color: P.gloss, a: leftA * 0.9, align: 'left'});

    // Unified discriminative bracket & p(y|x)
    if (tBucket > 0) {
      drawBracket(g, 168, 178, 692, 'left', {color: P.green, st: 2.4, a: tBucket * leftDim * 0.85, hook: 18, glow: 6, main: false});
      g.tex(`\\textcolor{${P.green}}{p(y \\mid x)}`, 450, 756, 38, 'formula', {
        color: P.white, a: leftA, write: tBucket, glow: 8,
      });
    }
  }

  // --- RIGHT STAGE: Generative World (3D Twin Gaussian GDA + Email Token Matrix Naive Bayes) ---
  if (tGen > 0) {
    bilingualAnchor(g, 'Generative', '生成式', 1470, 108, tGen, {
      size: 28, enColor: P.cyan, zhColor: P.gloss,
    });

    // Upper-Right: Miniature 3D Twin-Peak Gaussian Surface (GDA)
    const gdaA = tGen * mix(0.72, 1.0, gdaPulse);
    const orbitYaw = -0.66 + 0.16 * Math.sin(b.frame / 210);
    const cam = makeCam3D({
      yaw: orbitYaw,
      pitch: 0.48,
      dist: 6.4,
      cx: 1470,
      cy: 266,
      scale: 468,
      target: [0, 0, 0.38],
    });
    drawGrid3D(g, cam, {
      xRange: [-2.2, 2.2], yRange: [-1.6, 1.6], z: 0,
      stepX: 0.733, stepY: 0.533, color: P.blue, borderColor: P.cyan,
      a: gdaA * 0.28, borderAlpha: gdaA * 0.65, st: 1.0, main: true,
    });
    const hGrow = ease(tGen);
    drawSurfaces3D(g, cam, [
      {
        fn: (u, v) => hGrow * 1.48 * gauss2D(u, v, 0.85, 0.22, 0.62, 0.56, 0.25),
        uRange: [-0.5, 2.1],
        vRange: [-1.45, 1.45],
        opts: {
          nu: 16, nv: 16, color: P.cyan, color2: P.blue, wireColor: P.lightCyan,
          wireSt: 0.55, a: gdaA * 0.86, yMaxScreen: 438, main: true,
        },
      },
      {
        fn: (u, v) => hGrow * 1.28 * gauss2D(u, v, -0.88, -0.20, 0.62, 0.56, 0.25),
        uRange: [-2.1, 0.5],
        vRange: [-1.45, 1.45],
        opts: {
          nu: 16, nv: 16, color: P.coral, color2: P.orange, wireColor: P.pink,
          wireSt: 0.55, a: gdaA * 0.84, yMaxScreen: 438, main: true,
        },
      },
    ]);
    texWithGloss(g, 'GDA · 高斯判别分析', `x \\mid y \\sim \\mathcal{N}(\\mu_y,\\Sigma)`, 1470, 476, 23, {
      texSize: 24, glossColor: P.cyan, texColor: P.lightCyan, a: gdaA, gap: 16,
    });

    // Lower-Right: Miniature Email Word-Token Matrix (Naive Bayes)
    const nbA = tGen * mix(0.68, 1.0, nbPulse);
    const cellX0 = 1236;
    const cellW = 86;
    const cellGap = 10;
    const cellY = 562;
    const cellH = 56;
    for (let i = 0; i < EMAIL_TOKENS.length; i++) {
      const tok = EMAIL_TOKENS[i];
      const cx = cellX0 + i * (cellW + cellGap);
      if (tok.bit === 1) {
        g.gradRect([cx, cellY, cellW, cellH], P.gold, P.orange, {
          dir: 'y', line: P.gold, st: 1.8, a: nbA * 0.88, glow: 8 * nbPulse, main: true,
        });
        g.text('1', cx + cellW * 0.5, cellY + cellH * 0.5, 26, 'number', {
          color: P.bg, a: nbA, weight: 700,
        });
      } else {
        g.rect([cx, cellY, cellW, cellH], P.purple, 1.6, nbA * 0.72, true);
        g.text('0', cx + cellW * 0.5, cellY + cellH * 0.5, 26, 'number', {
          color: P.gloss, a: nbA * 0.85,
        });
      }
      g.text(tok.word, cx + cellW * 0.5, cellY + cellH + 24, 20, 'sample', {
        color: tok.bit === 1 ? P.gold : P.gloss, a: nbA * 0.92, font: 'mono',
      });
    }
    texWithGloss(g, 'Naive Bayes · 朴素贝叶斯', `p(x \\mid y) = \\prod_j p(x_j \\mid y)`, 1470, 686, 23, {
      texSize: 23, glossColor: P.gold, texColor: P.lightCyan, a: nbA, gap: 14,
    });

    // Generative core signature
    g.tex(`\\textcolor{${P.cyan}}{p(x \\mid y)}\\,\\textcolor{${P.gold}}{p(y)}`, 1470, 756, 38, 'formula', {
      color: P.white, a: tGen, write: tGen, glow: 8,
    });
  }

  // --- Bottom Golden Balance Beam linking both paradigms ---
  if (tBal > 0) {
    const tilt = 6 * Math.sin(b.frame / 48) * tBal;
    const lx = mix(960, 450, tBal);
    const rx = mix(960, 1470, tBal);
    g.line([lx, 824 - tilt, rx, 824 + tilt], P.gold, 2.4, tBal * 0.85, false, true, false, 10);
    g.poly([[960, 824], [946, 850], [974, 850]], {
      fill: P.gold, line: P.gold, st: 1.5, a: tBal * 0.9, fillAlpha: 0.75, glow: 8, main: true,
    });
  }
}

// ============================================================================
// Scene 02: Discriminative Boundary Search (Malignant vs Benign Tumors)
// ============================================================================
function s02DiscriminativeBoundarySearch(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.8, periodSec: 16});

  const intro = b.intro(0.5);
  const tMal = on(b, 'malignant', 42);
  const tBen = on(b, 'benign', 42);
  const tFocus = on(b, 'focus', 44);
  const tInit = on(b, 'initLine', 42);
  const tGd = on(b, 'gdStart', 198); // smooth continuous multi-step gradient descent 1266..1464
  const tConv = on(b, 'converged', 48);

  // Main 2D clinical plane
  const ax = createAxes2D({
    x0: 190, y0: 748, x1: 1210, y1: 148,
    xRange: [0, 10], yRange: [0, 8],
  });
  drawAxes2D(g, ax, {
    a: intro,
    xTicks: [0, 2, 4, 6, 8, 10],
    yTicks: [0, 2, 4, 6, 8],
    gridAlpha: 0.14,
    main: true,
  });

  // Axis labels (strictly within y <= 868)
  bilingualAnchor(g, 'Tumor Size', '肿瘤大小', (ax.x0 + ax.x1) * 0.5, 820, intro * 0.95, {
    size: 24, enColor: P.white, zhColor: P.gloss,
  });
  safeText(g, 'Cell Adhesion · 细胞粘附度', ax.x0 + 18, 108, 23, 'anchor', {
    color: P.gloss, a: intro * 0.95, align: 'left',
  });

  // Compute live decision boundary: w1 * x + w2 * y + c = 0
  // Initial skewed line (tGd = 0): passes through (5.0, 4.1) with slope +0.32 (cuts through both clouds!)
  // Final converged line (tGd = 1): passes through (4.95, 4.15) with slope -0.88 (cleanly separates!)
  // Add gentle decaying GD oscillation for authentic gradient-step feel (100% smooth floating point)
  const osc = Math.sin(tGd * Math.PI * 3.5) * 0.08 * (1 - tGd) * tGd;
  const slope = mix(0.36, -0.88, tGd) + osc;
  const pivotX = mix(4.65, 4.98, tGd);
  const pivotY = mix(4.40, 4.12, tGd) - 0.18 * Math.sin(tGd * Math.PI * 2) * (1 - tGd);
  const lineY = (x: number) => pivotY + slope * (x - pivotX);

  // Subtle translucent half-space wash fading in smoothly on convergence
  if (tConv > 0) {
    // Upper-right (Malignant y=1) polygon clipped to plot box
    const xTop = pivotX + (8 - pivotY) / slope;
    const xBot = pivotX + (0 - pivotY) / slope;
    const txC = Math.max(0, Math.min(10, xTop));
    const bxC = Math.max(0, Math.min(10, xBot));
    g.poly(
      [
        [ax.px(txC), ax.py(8)],
        [ax.px(10), ax.py(8)],
        [ax.px(10), ax.py(0)],
        [ax.px(bxC), ax.py(0)],
      ],
      {fill: P.cyan, a: tConv, fillAlpha: 0.075, main: false},
    );
    g.poly(
      [
        [ax.px(0), ax.py(8)],
        [ax.px(txC), ax.py(8)],
        [ax.px(bxC), ax.py(0)],
        [ax.px(0), ax.py(0)],
      ],
      {fill: P.coral, a: tConv, fillAlpha: 0.075, main: false},
    );
  }

  // Plot Malignant samples (Cyan crosses ×)
  if (tMal > 0) {
    for (let i = 0; i < MALIGNANT_PTS.length; i++) {
      const [px, py] = MALIGNANT_PTS[i];
      const pa = ease((tMal - i * 0.045) / 0.55);
      const sx = ax.px(px);
      const sy = ax.py(py);
      drawCross(g, sx, sy, 10.5, P.cyan, {st: 3.4, a: pa, glow: 10, main: true});
      // Soft warning halo if currently on wrong side of skewed line (smoothly fades with margin!)
      if (tInit > 0) {
        const margin = py - lineY(px);
        const wrong = clamp((-margin) / 0.8);
        if (wrong > 0.01) {
          drawRing(g, sx, sy, 18, P.gold, {st: 1.8, a: tInit * wrong * 0.68, glow: 6});
        }
      }
    }
  }

  // Plot Benign samples (Coral hollow rings ○)
  if (tBen > 0) {
    for (let i = 0; i < BENIGN_PTS.length; i++) {
      const [px, py] = BENIGN_PTS[i];
      const pa = ease((tBen - i * 0.045) / 0.55);
      const sx = ax.px(px);
      const sy = ax.py(py);
      drawRing(g, sx, sy, 10.0, P.coral, {st: 3.2, a: pa, glow: 10, main: true});
      if (tInit > 0) {
        const margin = lineY(px) - py;
        const wrong = clamp((-margin) / 0.8);
        if (wrong > 0.01) {
          drawRing(g, sx, sy, 18, P.gold, {st: 1.8, a: tInit * wrong * 0.68, glow: 6});
        }
      }
    }
  }

  // Decision boundary line clipped cleanly to [0..10] x [0..8]
  if (tInit > 0) {
    const pts: Point[] = [];
    for (let i = 0; i <= 80; i++) {
      const xv = mix(0.2, 9.8, i / 80);
      const yv = lineY(xv);
      if (yv >= 0.15 && yv <= 7.85) {
        pts.push([ax.px(xv), ax.py(yv)]);
      }
    }
    if (pts.length >= 2) {
      const [aGold, aGreen] = crossfade(tConv);
      g.path(pts, P.gold, 3.8, tInit * (aGold + 0.35 * aGreen), true, false, 14);
      if (aGreen > 0.01) {
        g.path(pts, P.green, 4.0, tInit * aGreen, true, false, 16);
      }

      // Gradient descent normal force arrows pulsing along the boundary during GD
      const gdActive = Math.sin(clamp(tGd) * Math.PI);
      if (gdActive > 0.02) {
        const mid = pts[Math.floor(pts.length * 0.5)];
        const ddx = pts[pts.length - 1][0] - pts[0][0];
        const ddy = pts[pts.length - 1][1] - pts[0][1];
        const len = Math.hypot(ddx, ddy) || 1;
        // Normal pointing clockwise (rotating skewed positive slope toward negative slope)
        const nx = -ddy / len;
        const ny = ddx / len;
        const q1 = pts[Math.floor(pts.length * 0.25)];
        const q3 = pts[Math.floor(pts.length * 0.75)];
        const arrowLen = 44 * gdActive;
        g.line([q1[0], q1[1], q1[0] - nx * arrowLen, q1[1] - ny * arrowLen], P.gold, 2.4, gdActive * 0.85, true, false, false, 8);
        g.line([q3[0], q3[1], q3[0] + nx * arrowLen, q3[1] + ny * arrowLen], P.gold, 2.4, gdActive * 0.85, true, false, false, 8);
        drawGlowDot(g, mid[0], mid[1], 6, P.gold, {a: gdActive * 0.9, glow: 10});
      }
    }
  }

  // --- RIGHT COLUMN: Borderless Semantic Legend & Discriminative Equation ---
  const rx = 1555;
  // Legend row 1: Malignant
  if (tMal > 0) {
    drawCross(g, 1345, 224, 9.5, P.cyan, {st: 3.2, a: tMal, glow: 8, main: true});
    texWithGloss(g, '恶性肿瘤 · Malignant', `y = 1`, 1378, 224, 24, {
      texSize: 25, align: 'left', glossColor: P.cyan, texColor: P.white, a: tMal, gap: 14,
    });
  }
  // Legend row 2: Benign
  if (tBen > 0) {
    drawRing(g, 1345, 294, 9.5, P.coral, {st: 3.0, a: tBen, glow: 8, main: true});
    texWithGloss(g, '良性肿瘤 · Benign', `y = 0`, 1378, 294, 24, {
      texSize: 25, align: 'left', glossColor: P.coral, texColor: P.white, a: tBen, gap: 14,
    });
  }

  // Discriminative Goal Formula
  if (tFocus > 0) {
    g.line([1320, 366, 1790, 366], P.axis, 1.2, tFocus * 0.45);
    bilingualAnchor(g, 'Decision Boundary', '决策边界', rx, 422, tFocus, {
      size: 25, enColor: P.gold, zhColor: P.gloss,
    });
    g.tex(`\\textcolor{${P.gold}}{\\theta^T x} = 0`, rx, 502, 46, 'formula', {
      color: P.white, a: tFocus, write: tFocus, glow: 10,
    });
    g.tex(`\\textcolor{${P.green}}{h_\\theta(x)} = g(\\theta^T x) = 0.5`, rx, 585, 33, 'formula', {
      color: P.gloss, a: tFocus * 0.92, write: tFocus,
    });
  }

  // Gradient Descent status (strict phaseSwap between searching & converged)
  if (tInit > 0) {
    const [aSearch, aDone] = phaseSwap(tConv);
    if (aSearch > 0.01) {
      g.tex(`\\theta \\leftarrow \\theta + \\alpha\\,(y - h_\\theta(x))\\,x`, rx, 700, 27, 'formula', {
        color: P.gold, a: tInit * aSearch * 0.92,
      });
    }
    if (aDone > 0.01) {
      bilingualAnchor(g, 'Direct Separation', '直接寻找分界线', rx, 700, aDone, {
        size: 24, enColor: P.green, zhColor: P.gloss,
      });
    }
  }
}

// ============================================================================
// Scene 03: Generative Two Analogies (Elephants vs Dogs + Clinical Tumors)
// ============================================================================
function s03GenerativeTwoAnalogies(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.8, periodSec: 16});

  const intro = b.intro(0.5);
  const tDissolve = on(b, 'dissolveLine', 54);
  const tEleph = on(b, 'elephants', 52);
  const tDog = on(b, 'focus', 52);
  const tMalEll = on(b, 'tumorsMal', 54);
  const tBenEll = on(b, 'tumorsBen', 54);
  const tTest = on(b, 'testPoint', 44);
  const tMatch = on(b, 'match', 48);

  // Subtle vertical stage divider separating Textbook Analogy (left) & Classroom Plane (right)
  g.line([815, 110, 815, 810], P.axis, 1.2, intro * 0.28);

  // =========================================================================
  // LEFT STAGE: Textbook Analogy — Elephants (y=1) & Dogs (y=0) (Ma & Ng p.35)
  // =========================================================================
  // --- Top-Left: Elephant Class Model (P.cyan) ---
  if (tEleph > 0) {
    const elCx = 250;
    const elCy = 268;
    const el = elephantContour(elCx, elCy, 110 * mix(0.92, 1.0, tEleph));
    g.poly(el.body, {fill: P.cyan, line: P.cyan, st: 2.8, a: tEleph, fillAlpha: 0.12, glow: 10, main: true});
    g.path(el.ear, P.lightCyan, 2.2, tEleph * 0.9, false, false, 4);
    g.dot(el.eye[0], el.eye[1], 3.8, P.white, tEleph, false, 4);

    // Elephant feature cloud & concentric generative contour rings
    const distCx = 585;
    const distCy = 268;
    for (const [k, rScale] of [[2.2, 1.0], [1.5, 0.68], [0.85, 0.38]] as const) {
      const ePts = ellipsePoints(distCx, distCy, 138 * rScale * tEleph, 86 * rScale * tEleph, -0.22);
      g.poly(ePts, {
        fill: P.cyan, line: P.cyan, st: k === 1.5 ? 2.4 : 1.6,
        a: tEleph * (k === 1.5 ? 0.92 : 0.55), fillAlpha: 0.06, glow: k === 1.5 ? 8 : 0, main: true,
      });
    }
    for (const [sx, sy] of ELEPHANT_SAMPLES) {
      drawCross(g, distCx + sx * 130, distCy + sy * 82, 5.8, P.cyan, {st: 2.2, a: tEleph * 0.9, glow: 4});
    }

    bilingualAnchor(g, 'Elephants', '大象模型', 250, 396, tEleph, {
      size: 24, enColor: P.cyan, zhColor: P.gloss,
    });
    g.tex(`\\textcolor{${P.cyan}}{p(x \\mid y = 1)}`, 585, 396, 32, 'formula', {
      color: P.white, a: tEleph, write: tEleph, glow: 8,
    });
  }

  // --- Bottom-Left: Dog Class Model (P.coral) ---
  if (tDog > 0) {
    const dgCx = 250;
    const dgCy = 620;
    const dg = dogContour(dgCx, dgCy, 108 * mix(0.92, 1.0, tDog));
    g.poly(dg.body, {fill: P.coral, line: P.coral, st: 2.8, a: tDog, fillAlpha: 0.12, glow: 10, main: true});
    g.path(dg.ear, P.pink, 2.2, tDog * 0.9, false, false, 4);
    g.dot(dg.eye[0], dg.eye[1], 3.8, P.white, tDog, false, 4);

    // Dog feature cloud & concentric generative contour rings
    const distCx = 585;
    const distCy = 620;
    for (const [k, rScale] of [[2.2, 1.0], [1.5, 0.68], [0.85, 0.38]] as const) {
      const dPts = ellipsePoints(distCx, distCy, 134 * rScale * tDog, 84 * rScale * tDog, 0.28);
      g.poly(dPts, {
        fill: P.coral, line: P.coral, st: k === 1.5 ? 2.4 : 1.6,
        a: tDog * (k === 1.5 ? 0.92 : 0.55), fillAlpha: 0.06, glow: k === 1.5 ? 8 : 0, main: true,
      });
    }
    for (const [sx, sy] of DOG_SAMPLES) {
      drawRing(g, distCx + sx * 126, distCy + sy * 80, 5.6, P.coral, {st: 2.2, a: tDog * 0.9, glow: 4});
    }

    bilingualAnchor(g, 'Dogs', '狗模型', 250, 748, tDog, {
      size: 24, enColor: P.coral, zhColor: P.gloss,
    });
    g.tex(`\\textcolor{${P.coral}}{p(x \\mid y = 0)}`, 585, 748, 32, 'formula', {
      color: P.white, a: tDog, write: tDog, glow: 8,
    });
  }

  // =========================================================================
  // RIGHT STAGE: Classroom Clinical Plane (Tumors: Independent Ellipses + Match)
  // =========================================================================
  const ax = createAxes2D({
    x0: 915, y0: 750, x1: 1805, y1: 148,
    xRange: [0, 10], yRange: [0, 8],
  });
  drawAxes2D(g, ax, {
    a: intro,
    xTicks: [0, 2, 4, 6, 8, 10],
    yTicks: [0, 2, 4, 6, 8],
    gridAlpha: 0.12,
    main: true,
  });
  bilingualAnchor(g, 'Tumor Size', '肿瘤大小', (ax.x0 + ax.x1) * 0.5, 822, intro * 0.92, {
    size: 23, enColor: P.white, zhColor: P.gloss,
  });
  safeText(g, 'Model Each Class · 逐类建模', ax.x0 + 16, 106, 23, 'anchor', {
    color: P.gold, a: intro * 0.95, align: 'left',
  });

  // Ghost of old discriminative separator dissolving smoothly away
  const oldLineA = intro * (1 - tDissolve) * 0.72;
  if (oldLineA > 0.01) {
    g.line([ax.px(0.6), ax.py(7.9), ax.px(9.6), ax.py(0.1)], P.gold, 2.6, oldLineA, false, false, true);
  }

  // Malignant ellipses (Cyan) around MAL_MEAN
  const malCx = ax.px(MAL_MEAN[0]);
  const malCy = ax.py(MAL_MEAN[1]);
  if (tMalEll > 0) {
    const boost = mix(1, 1.25, tMatch);
    for (const [idx, s] of [1.0, 0.67, 0.36].entries()) {
      const pts = ellipsePoints(malCx, malCy, 195 * s * tMalEll, 132 * s * tMalEll, -0.34);
      g.poly(pts, {
        fill: P.cyan, line: P.cyan, st: idx === 0 ? 2.6 : 1.8,
        a: tMalEll * (idx === 0 ? 0.95 : 0.62), fillAlpha: 0.065 * boost,
        glow: idx === 0 ? 10 * boost : 0, main: true,
      });
    }
    drawGlowDot(g, malCx, malCy, 6.0, P.cyan, {a: tMalEll, glow: 10});
    g.tex(`\\textcolor{${P.cyan}}{\\mu_1}`, malCx + 24, malCy - 24, 28, 'formula', {
      color: P.cyan, a: tMalEll, align: 'left',
    });
  }

  // Benign ellipses (Coral) around BEN_MEAN
  const benCx = ax.px(BEN_MEAN[0]);
  const benCy = ax.py(BEN_MEAN[1]);
  if (tBenEll > 0) {
    const dim = mix(1, 0.52, tMatch);
    for (const [idx, s] of [1.0, 0.67, 0.36].entries()) {
      const pts = ellipsePoints(benCx, benCy, 188 * s * tBenEll, 128 * s * tBenEll, -0.34);
      g.poly(pts, {
        fill: P.coral, line: P.coral, st: idx === 0 ? 2.6 : 1.8,
        a: tBenEll * dim * (idx === 0 ? 0.95 : 0.62), fillAlpha: 0.06,
        glow: idx === 0 ? 8 * dim : 0, main: true,
      });
    }
    drawGlowDot(g, benCx, benCy, 6.0, P.coral, {a: tBenEll * dim, glow: 8});
    g.tex(`\\textcolor{${P.coral}}{\\mu_0}`, benCx - 26, benCy + 28, 28, 'formula', {
      color: P.coral, a: tBenEll * dim, align: 'right',
    });
  }

  // Clinical scatter points
  for (const [px, py] of MALIGNANT_PTS) {
    drawCross(g, ax.px(px), ax.py(py), 8.2, P.cyan, {st: 2.8, a: intro * 0.92, glow: 6, main: true});
  }
  for (const [px, py] of BENIGN_PTS) {
    drawRing(g, ax.px(px), ax.py(py), 8.0, P.coral, {st: 2.6, a: intro * mix(0.92, 0.55, tMatch), glow: 6, main: true});
  }

  // New golden test patient & dual comparison beams
  if (tTest > 0) {
    const tx = ax.px(TEST_TUMOR[0]);
    const ty = ax.py(TEST_TUMOR[1]);
    const dropY = mix(ty - 64, ty, tTest);

    if (tMatch > 0) {
      // Bright winning beam to Malignant model
      g.bezier([tx, ty], [mix(tx, malCx, 0.45), ty - 38], [mix(tx, malCx, 0.65), malCy + 22], [malCx, malCy], P.cyan, {
        st: 3.4, a: tMatch, t: tMatch, arrow: true, glow: 14, main: false,
      });
      // Dimmer losing beam to Benign model
      g.bezier([tx, ty], [mix(tx, benCx, 0.4), ty + 46], [mix(tx, benCx, 0.65), benCy - 20], [benCx, benCy], P.coral, {
        st: 2.2, a: tMatch * 0.45, t: tMatch, arrow: true, dashed: true, main: false,
      });
      // Match readout cleanly placed in upper-left open pocket of clinical plot
      g.tex(`\\textcolor{${P.cyan}}{p(x_{\\text{new}} \\mid y=1)} \\;>\\; \\textcolor{${P.coral}}{p(x_{\\text{new}} \\mid y=0)}`, 1192, 200, 26, 'formula', {
        color: P.white, a: tMatch, glow: 6,
      });
    }

    drawRing(g, tx, dropY, 16 * mix(1.4, 1.0, tTest), P.gold, {st: 2.6, a: tTest, glow: 12});
    drawGlowDot(g, tx, dropY, 7.5, P.gold, {a: tTest, glow: 14, main: true});
    g.tex(`\\textcolor{${P.gold}}{x_{\\text{new}}}`, tx - 22, dropY - 26, 26, 'formula', {
      color: P.gold, a: tTest, align: 'right', glow: 6,
    });
  }
}

// ============================================================================
// Scene 04: Formalizing p(x|y) and Class Prior p(y)
// ============================================================================
function s04FormalizingPxyAndPrior(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.8, periodSec: 16});

  const intro = b.intro(0.5);
  const tDisc = on(b, 'discrim', 48);
  const tMap = on(b, 'directMap', 48);
  const tSplit = on(b, 'focus', 44);
  const tCond = on(b, 'condDist', 48);
  const tPrior = on(b, 'prior', 48);

  // Subtle central vertical paradigm-shift line
  g.line([920, 118, 920, 816], P.gold, 1.8, intro * mix(0.25, 0.72, tSplit), false, true, false, 8 * tSplit);

  // --- LEFT SIDE: Discriminative Formalization ---
  const leftDim = mix(1.0, 0.56, tCond);
  if (tDisc > 0) {
    bilingualAnchor(g, 'Discriminative', '判别式学习', 480, 126, tDisc * leftDim, {
      size: 28, enColor: P.green, zhColor: P.gloss,
    });
    g.tex(`\\textcolor{${P.green}}{p(y \\mid x)}`, 480, 262, 60, 'formula', {
      color: P.white, a: tDisc * leftDim, write: tDisc, glow: 12 * leftDim,
    });
    safeText(g, 'Direct Conditional Probability · 直接学习条件概率', 480, 344, 22, 'gloss', {
      color: P.gloss, a: tDisc * leftDim * 0.9,
    });
  }

  // Direct mapping x -> y diagram (Perceptron / SVM)
  if (tMap > 0) {
    const mapA = tMap * leftDim;
    g.line([190, 412, 770, 412], P.axis, 1.0, mapA * 0.35);

    // Input feature space ellipse on left
    const inPts = ellipsePoints(260, 560, 96, 108, 0);
    g.poly(inPts, {fill: P.blue, line: P.cyan, st: 2.2, a: mapA * 0.88, fillAlpha: 0.10, main: true});
    g.tex(`\\mathcal{X}`, 260, 496, 30, 'formula', {color: P.cyan, a: mapA});
    for (const [dx, dy] of [[-28, 12], [18, -6], [-10, 46], [30, 38]] as const) {
      drawGlowDot(g, 260 + dx, 562 + dy, 5.2, P.cyan, {a: mapA, glow: 5});
    }

    // Output label nodes on right
    const y1Pos: Point = [700, 505];
    const y0Pos: Point = [700, 620];
    drawRing(g, y1Pos[0], y1Pos[1], 32, P.cyan, {st: 2.4, a: mapA, glow: 6, main: true});
    g.tex(`1`, y1Pos[0], y1Pos[1], 30, 'formula', {color: P.cyan, a: mapA});
    drawRing(g, y0Pos[0], y0Pos[1], 32, P.coral, {st: 2.4, a: mapA, glow: 6, main: true});
    g.tex(`0`, y0Pos[0], y0Pos[1], 30, 'formula', {color: P.coral, a: mapA});

    // Direct mapping bezier arrows
    g.bezier([364, 535], [470, 505], [560, 505], [650, 505], P.green, {
      st: 3.0, a: mapA, t: tMap, arrow: true, glow: 10, main: true,
    });
    g.bezier([364, 588], [470, 620], [560, 620], [650, 620], P.green, {
      st: 3.0, a: mapA, t: tMap, arrow: true, glow: 10, main: true,
    });

    g.tex(`h:\\; \\textcolor{${P.cyan}}{x} \\;\\longmapsto\\; \\textcolor{${P.green}}{y} \\in \\{0, 1\\}`, 480, 738, 34, 'formula', {
      color: P.white, a: mapA, write: tMap,
    });
    safeText(g, 'Perceptron · SVM · 直接映射函数', 480, 800, 22, 'gloss', {
      color: P.gloss, a: mapA * 0.88,
    });
  }

  // --- RIGHT SIDE: Generative Formalization (Two Core Pieces) ---
  if (tSplit > 0) {
    bilingualAnchor(g, 'Generative', '生成式学习', 1400, 126, tSplit, {
      size: 28, enColor: P.cyan, zhColor: P.gloss,
    });
  }

  // Piece 1: Class-Conditional Distribution p(x | y)
  if (tCond > 0) {
    g.tex(`\\textcolor{${P.cyan}}{p(x \\mid y)}`, 1155, 276, 54, 'formula', {
      color: P.white, a: tCond, write: tCond, glow: 12,
    });
    bilingualAnchor(g, 'Class-Conditional', '类条件分布', 1155, 362, tCond, {
      size: 23, enColor: P.lightCyan, zhColor: P.gloss,
    });

    // Twin 1D bell curves showing p(x | y=0) and p(x | y=1)
    const axC = createAxes2D({x0: 1385, y0: 404, x1: 1815, y1: 210, xRange: [-4, 4], yRange: [0, 1.15]});
    drawAxes2D(g, axC, {a: tCond * 0.82, gridAlpha: 0, main: true});
    drawCurve2D(g, axC, x => 0.92 * gauss1D(x, -1.25, 0.95), {
      color: P.coral, st: 3.2, a: tCond, t: tCond, glow: 10, main: true,
    });
    drawCurve2D(g, axC, x => 0.98 * gauss1D(x, 1.35, 0.88), {
      color: P.cyan, st: 3.2, a: tCond, t: tCond, glow: 10, main: true,
    });
    g.tex(`\\textcolor{${P.coral}}{y=0}`, axC.px(-1.35), 218, 22, 'formula', {color: P.coral, a: tCond});
    g.tex(`\\textcolor{${P.cyan}}{y=1}`, axC.px(1.45), 208, 22, 'formula', {color: P.cyan, a: tCond});
    g.tex(`x`, axC.x1 + 26, axC.y0, 22, 'formula', {color: P.gloss, a: tCond});
  }

  // Piece 2: Class Prior p(y)
  if (tPrior > 0) {
    g.line([1000, 480, 1815, 480], P.axis, 1.0, tPrior * 0.35);

    g.tex(`\\textcolor{${P.gold}}{p(y)}`, 1155, 608, 54, 'formula', {
      color: P.white, a: tPrior, write: tPrior, glow: 12,
    });
    bilingualAnchor(g, 'Class Prior', '类先验概率', 1155, 694, tPrior, {
      size: 23, enColor: P.gold, zhColor: P.gloss,
    });

    // Split prior proportion bar (pre-exam base rate)
    const barX = 1390;
    const barY = 588;
    const barW = 420;
    const barH = 54;
    const w1 = barW * 0.32 * tPrior;
    const w0 = barW * 0.68 * tPrior;
    g.gradRect([barX, barY, w1, barH], P.cyan, P.blue, {
      dir: 'x', line: P.white, st: 1.5, a: tPrior, glow: 8, main: true,
    });
    g.gradRect([barX + w1 + 6, barY, Math.max(0, w0 - 6), barH], P.coral, P.orange, {
      dir: 'x', line: P.white, st: 1.5, a: tPrior, glow: 6, main: true,
    });
    g.tex(`\\textcolor{${P.cyan}}{p(y=1)}`, barX + w1 * 0.5, barY - 26, 22, 'formula', {
      color: P.cyan, a: tPrior,
    });
    g.tex(`\\textcolor{${P.coral}}{p(y=0)}`, barX + w1 + 6 + (w0 - 6) * 0.5, barY - 26, 22, 'formula', {
      color: P.coral, a: tPrior,
    });
    safeText(g, 'Pre-Exam Base Rate · 未体检前的基础概率', barX + barW * 0.5, 694, 21, 'gloss', {
      color: P.gloss, a: tPrior * 0.92,
    });
  }
}

// ============================================================================
// Scene 05: Bayes' Rule Framework — Scholarly Warm Paper Card #1 (#F2F1EC)
// ============================================================================
function s05BayesRuleFramework(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const tPaper = on(b, 'paperIn', 42);
  const tBayes = on(b, 'bayes', 54);
  const tFocus = on(b, 'focus', 44);
  const tTotal = on(b, 'totalProb', 54);
  const tBlocks = on(b, 'blocks', 48);

  const paperA = Math.max(intro * 0.4, tPaper);
  // Scholarly warm paper sheet (84% width, 84.3% height, ends at y=838, well above y=890)
  const px = 154;
  const py = 88;
  const pw = 1612;
  const ph = 750;
  g.paper([px, py, pw, ph], paperA);

  // Centered scholarly heading inside paper (high-contrast dark ink on #F2F1EC)
  bilingualAnchor(g, "Bayes' Rule", '贝叶斯定理 · 后验推断', 960, 142, paperA, {
    size: 27, enColor: P.bg, zhColor: P.axis, weight: 700,
  });
  g.line([256, 176, 1664, 176], P.axis, 1.2, paperA * 0.42, false, true);

  // --- Equation 1: Posterior Bayes' Rule (crisp black ink #000000 on warm paper) ---
  const eq1Tex = `p(y=1 \\mid x) \\;=\\; \\dfrac{p(x \\mid y=1)\\;\\;p(y=1)}{p(x)}`;
  const eq1Size = 52;
  const eq1Y = 296;
  if (tBayes > 0) {
    g.tex(eq1Tex, 960, eq1Y, eq1Size, 'formula', {
      color: P.bg, a: tBayes, write: tBayes,
    });
  }

  // Exact measured building-block frames on Equation 1 numerator terms (zero character grazing)
  const eq1M = measureTex(eq1Tex, eq1Size);
  const eq1Right = 960 + eq1M.width * 0.5;
  const wNumTotal = measureTex(`p(x \\mid y=1)\\;\\;p(y=1)`, eq1Size).width;
  const wNumCond = measureTex(`p(x \\mid y=1)`, eq1Size).width;
  const wNumPrior = measureTex(`p(y=1)`, eq1Size).width;
  const numLeft = eq1Right - wNumTotal - 8;
  const frameA = Math.max(tFocus * 0.55, tBlocks);
  if (frameA > 0.01 && tBayes >= 0.99) {
    // Blue thin frame around p(x|y=1) in numerator
    g.rect([numLeft - 8, eq1Y - 82, wNumCond + 16, 74], P.blue, 2.4, frameA, false);
    // Orange thin frame around p(y=1) in numerator (high contrast on #F2F1EC!)
    g.rect([numLeft + wNumTotal - wNumPrior - 8, eq1Y - 82, wNumPrior + 16, 74], P.orange, 2.4, frameA, false);
  }

  // --- Equation 2: Total Probability Expansion of p(x) ---
  const eq2Tex = `p(x) \\;=\\; p(x \\mid y=1)\\;p(y=1) \\;+\\; p(x \\mid y=0)\\;p(y=0)`;
  const eq2Size = 40;
  const eq2Y = 532;
  const eq2M = measureTex(eq2Tex, eq2Size);
  const left2 = 960 - eq2M.width * 0.5;

  // Connector arrow from denominator p(x) cleanly to left p(x) of Equation 2
  if (tTotal > 0) {
    const denomX = numLeft + wNumTotal * 0.5;
    const targetPxX = left2 + measureTex(`p(x)`, eq2Size).width * 0.5;
    g.bezier([denomX, eq1Y + 74], [denomX, eq1Y + 118], [targetPxX, 438], [targetPxX, eq2Y - 46], P.purple, {
      st: 2.2, a: tTotal * 0.88, t: tTotal, arrow: true, dashed: true,
    });
    safeText(g, 'Total Probability · 全概率展开', 1320, 436, 22, 'anchor', {
      color: P.axis, a: tTotal * 0.92,
    });
  }

  if (tTotal > 0) {
    g.tex(eq2Tex, 960, eq2Y, eq2Size, 'formula', {
      color: P.bg, a: tTotal, write: tTotal,
    });
  }

  // Pixel-exact underlines under the 4 building blocks in Equation 2 using cumulative measureTex spans
  if (tBlocks > 0) {
    const uY = eq2Y + 42;
    const xEndC1 = left2 + measureTex(`p(x) \\;=\\; p(x \\mid y=1)`, eq2Size).width;
    const wC1 = measureTex(`p(x \\mid y=1)`, eq2Size).width;
    const xEndP1 = left2 + measureTex(`p(x) \\;=\\; p(x \\mid y=1)\\;p(y=1)`, eq2Size).width;
    const wP1 = measureTex(`p(y=1)`, eq2Size).width;
    const xEndC0 = left2 + measureTex(`p(x) \\;=\\; p(x \\mid y=1)\\;p(y=1) \\;+\\; p(x \\mid y=0)`, eq2Size).width;
    const wC0 = measureTex(`p(x \\mid y=0)`, eq2Size).width;
    const xEndP0 = left2 + eq2M.width;
    const wP0 = measureTex(`p(y=0)`, eq2Size).width;

    g.line([xEndC1 - wC1, uY, xEndC1, uY], P.blue, 3.2, tBlocks, false, false);
    g.line([xEndP1 - wP1, uY, xEndP1, uY], P.orange, 3.2, tBlocks, false, false);
    g.line([xEndC0 - wC0, uY, xEndC0, uY], P.blue, 3.2, tBlocks, false, false);
    g.line([xEndP0 - wP0, uY, xEndP0, uY], P.orange, 3.2, tBlocks, false, false);

    // Bottom scholarly building-blocks legend (sharp 0px-radius boxes, black ink)
    g.rect([306, 636, 580, 90], P.blue, 2.2, tBlocks, true);
    texWithGloss(g, '已学得类条件分布', `p(x \\mid y)`, 596, 681, 25, {
      texSize: 29, glossColor: P.bg, texColor: P.bg, a: tBlocks, gap: 18,
    });

    g.rect([1034, 636, 580, 90], P.orange, 2.2, tBlocks, true);
    texWithGloss(g, '已学得类先验概率', `p(y)`, 1324, 681, 25, {
      texSize: 29, glossColor: P.bg, texColor: P.bg, a: tBlocks, gap: 18,
    });
  }

  // Bottom-right scholarly source citation
  g.text('Ma & Ng, CS229 Notes Ch. 4, pp. 35–36', px + pw - 42, py + ph - 30, 20, 'source', {
    color: P.axis, a: paperA * 0.92, align: 'right',
  });
}

// ============================================================================
// Scene 06: Joint vs Conditional Likelihood (Training Objective Split)
// ============================================================================
function s06JointVsConditionalLikelihood(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.8, periodSec: 16});

  const intro = b.intro(0.5);
  const tCondLbl = on(b, 'condLabel', 42);
  const tCondEq = on(b, 'condFormula', 52);
  const tFocus = on(b, 'focus', 42);
  const tGenLbl = on(b, 'genLabel', 42);
  const tJointEq = on(b, 'jointFormula', 52);
  const tProd = on(b, 'productRule', 52);

  // Subtle top dimming once we focus deeply on generative joint likelihood
  const topDim = mix(1.0, 0.62, tJointEq);

  // --- UPPER BAND: Discriminative Conditional Likelihood ---
  const upA = Math.max(intro * 0.35, tCondLbl) * topDim;
  g.gradRect([136, 128, 7, 256], P.green, P.blue, {
    dir: 'y', line: P.green, st: 0.5, a: upA, glow: 8 * topDim, main: true,
  });
  bilingualAnchor(g, 'Conditional Likelihood', '条件似然 · 判别式目标', 176, 152, upA, {
    size: 26, enColor: P.green, zhColor: P.gloss, align: 'left',
  });
  safeText(g, 'Logistic · Linear · GLM', 1776, 152, 22, 'anchor', {
    color: P.gloss, a: upA * 0.85, align: 'right',
  });

  if (tCondEq > 0) {
    g.tex(
      `\\max_{\\theta}\\;\\prod_{i=1}^{m}\\;\\textcolor{${P.green}}{p\\!\\left(y^{(i)} \\mid x^{(i)};\\,\\theta\\right)}`,
      790, 286, 48, 'formula',
      {color: P.white, a: tCondEq * topDim, write: tCondEq, glow: 10 * tFocus * topDim},
    );
  }

  // Right miniature directed arrow diagram for conditional p(y|x): x is given -> predict y
  const miniUpA = tCondEq * topDim;
  if (miniUpA > 0.01) {
    drawRing(g, 1445, 286, 34, P.axis, {st: 2.2, a: miniUpA * 0.9, main: true});
    g.tex(`x^{(i)}`, 1445, 286, 26, 'formula', {color: P.gloss, a: miniUpA});
    g.line([1490, 286, 1618, 286], P.green, 3.0, miniUpA, true, true, false, 8);
    drawRing(g, 1665, 286, 34, P.green, {st: 2.8, a: miniUpA, glow: 8, main: true});
    g.tex(`y^{(i)}`, 1665, 286, 26, 'formula', {color: P.green, a: miniUpA});
    safeText(g, 'Given x, model y only', 1555, 356, 20, 'gloss', {color: P.gloss, a: miniUpA * 0.85});
  }

  // Center luminous separator
  g.line([136, 424, 1784, 424], P.axis, 1.2, intro * 0.35, false, true);
  drawGlowDot(g, 960, 424, 4.5, P.gold, {a: intro * 0.7, glow: 6});

  // --- LOWER BAND: Generative Joint Likelihood ---
  if (tGenLbl > 0) {
    g.gradRect([136, 468, 7, 346], P.purple, P.cyan, {
      dir: 'y', line: P.purple, st: 0.5, a: tGenLbl, glow: 10, main: true,
    });
    bilingualAnchor(g, 'Joint Likelihood', '联合似然 · 生成式目标', 176, 494, tGenLbl, {
      size: 26, enColor: P.purple, zhColor: P.gloss, align: 'left',
    });
    safeText(g, 'GDA · Naive Bayes', 1776, 494, 22, 'anchor', {
      color: P.cyan, a: tGenLbl * 0.92, align: 'right',
    });
  }

  // Row 1: Joint likelihood product p(x^(i), y^(i))
  if (tJointEq > 0) {
    g.tex(
      `\\max\\;\\prod_{i=1}^{m}\\;\\textcolor{${P.purple}}{p\\!\\left(x^{(i)},\\,y^{(i)}\\right)}`,
      680, 608, 46, 'formula',
      {color: P.white, a: tJointEq, write: tJointEq, glow: 10},
    );
  }

  // Row 2: Product Rule Factorization = \prod p(x^(i)|y^(i)) p(y^(i))
  if (tProd > 0) {
    g.tex(
      `=\\;\\prod_{i=1}^{m}\\;\\textcolor{${P.cyan}}{p\\!\\left(x^{(i)} \\mid y^{(i)}\\right)}\\,\\textcolor{${P.gold}}{p\\!\\left(y^{(i)}\\right)}`,
      750, 744, 44, 'formula',
      {color: P.white, a: tProd, write: tProd, glow: 10},
    );
    // Graceful golden bezier curve annotating the Product Rule expansion
    g.bezier([418, 622], [358, 646], [358, 718], [418, 738], P.gold, {
      st: 2.2, a: tProd * 0.85, t: tProd, arrow: true, glow: 6,
    });
    safeText(g, '乘法法则', 292, 682, 22, 'anchor', {color: P.gold, a: tProd * 0.92});
  }

  // Right miniature generative graph diagram: y generates x -> models BOTH (x, y)
  if (tJointEq > 0) {
    const gyY = 588;
    const gxY = 736;
    const gxX = 1555;
    drawRing(g, gxX, gyY, 34, P.gold, {st: 2.8, a: tJointEq, glow: 10, main: true});
    g.tex(`y^{(i)}`, gxX, gyY, 26, 'formula', {color: P.gold, a: tJointEq});
    g.line([gxX, gyY + 42, gxX, gxY - 44], P.cyan, 3.0, tJointEq, true, true, false, 10);
    drawRing(g, gxX, gxY, 34, P.cyan, {st: 2.8, a: tJointEq, glow: 10, main: true});
    g.tex(`x^{(i)}`, gxX, gxY, 26, 'formula', {color: P.cyan, a: tJointEq});

    // Subtle generative bracket linking both nodes
    drawBracket(g, 1620, gyY - 26, gxY + 26, 'right', {color: P.purple, st: 2.2, a: tJointEq * 0.85, hook: 14});
    safeText(g, 'Joint (x, y)', 1712, (gyY + gxY) * 0.5 - 14, 22, 'anchor', {color: P.purple, a: tJointEq});
    safeText(g, '联合生成过程', 1712, (gyY + gxY) * 0.5 + 18, 21, 'gloss', {color: P.gloss, a: tJointEq * 0.9});
  }
}

// ============================================================================
// Scene 07: min vs argmin Notation on f(z) = (z - 5)^2
// ============================================================================
function s07ArgminArgmaxNotation(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.8, periodSec: 16});

  const intro = b.intro(0.5);
  const tPara = on(b, 'parabola', 54);
  const tSweep = on(b, 'sweep', 220); // smooth roll from z=1.2 -> z=8.6 -> settles at z=5
  const tMin = on(b, 'minVal', 44);
  const tMinEq = on(b, 'focus', 48);
  const tArgmin = on(b, 'argminVal', 44);
  const tArgminEq = on(b, 'argminFormula', 48);
  const tArgmax = on(b, 'argmaxNote', 48);

  // Left 2D Plot: yRange [-4, 24] so y=0 sits clearly above bottom axis for crisp dashed projections!
  const ax = createAxes2D({
    x0: 155, y0: 745, x1: 965, y1: 145,
    xRange: [0, 10], yRange: [-4, 24],
  });
  drawAxes2D(g, ax, {
    a: intro,
    xTicks: [0, 2, 5, 8, 10],
    yTicks: [0, 5, 10, 15, 20],
    gridAlpha: 0.13,
    main: true,
  });

  // Explicit subtle y = 0 zero-reference line
  g.line([ax.x0, ax.py(0), ax.x1, ax.py(0)], P.axis, 1.2, intro * 0.45, false, false, true);
  g.tex(`z`, ax.x1 + 36, ax.y0, 26, 'formula', {color: P.white, a: intro});
  g.tex(`f(z)`, ax.x0, ax.y1 - 36, 26, 'formula', {color: P.gold, a: intro});

  // Golden parabola f(z) = (z - 5)^2
  const fz = (z: number) => (z - 5) * (z - 5);
  if (tPara > 0) {
    drawCurve2D(g, ax, fz, {
      xMin: 0.25, xMax: 9.75, color: P.gold, st: 3.8, a: tPara, t: tPara, glow: 12, steps: 110, main: true,
    });
    g.tex(`\\textcolor{${P.gold}}{f(z) = (z - 5)^2}`, ax.px(7.6), ax.py(21.2), 30, 'formula', {
      color: P.gold, a: tPara, glow: 6,
    });
  }

  // Rolling probe bead smoothly sweeping across parabola and settling at vertex (5, 0)
  if (tSweep > 0) {
    // Damped cosine oscillation around z=5 settling smoothly to exact 5.0
    const zCur = 5 + 3.6 * Math.cos(tSweep * Math.PI * 1.5) * Math.pow(1 - tSweep, 1.8);
    const yCur = fz(zCur);
    drawGlowDot(g, ax.px(zCur), ax.py(yCur), 9.0, P.gold, {a: tSweep, glow: 14, main: true});
  }

  const vx = ax.px(5);
  const vy = ax.py(0);

  // Horizontal green dashed projection to y-axis (min = 0)
  if (tMin > 0) {
    const hEndX = mix(vx, ax.x0, tMin);
    g.line([vx, vy, hEndX, vy], P.green, 3.0, tMin, false, true, true, 10);
    drawGlowDot(g, ax.x0, vy, 7.5, P.green, {a: tMin, glow: 12});
    drawRing(g, vx, vy, 15, P.green, {st: 2.6, a: tMin * mix(1, 0.4, tArgmin), glow: 10});
    safeText(g, 'height = 0', ax.px(2.4), vy - 26, 22, 'anchor', {color: P.green, a: tMin});
  }

  // Vertical cyan dashed projection to z-axis (argmin = 5)
  if (tArgmin > 0) {
    const vEndY = mix(vy, ax.y0, tArgmin);
    g.line([vx, vy, vx, vEndY], P.cyan, 3.0, tArgmin, true, true, true, 10);
    drawGlowDot(g, vx, ax.y0, 7.5, P.cyan, {a: tArgmin, glow: 12});
    drawRing(g, vx, vy, 15, P.cyan, {st: 2.6, a: tArgmin, glow: 10});
    safeText(g, 'z = 5', vx + 54, mix(vy, ax.y0, 0.5), 22, 'anchor', {color: P.cyan, a: tArgmin});
  }

  // --- RIGHT STAGE: Clean Symbolic Comparison ---
  const rx = 1445;

  if (tMinEq > 0) {
    bilingualAnchor(g, 'Minimum Value', '极值高度', rx, 206, tMinEq, {
      size: 25, enColor: P.green, zhColor: P.gloss,
    });
    g.tex(`\\min_{z}\\;(z - 5)^2 \\;=\\; \\textcolor{${P.green}}{0}`, rx, 286, 46, 'formula', {
      color: P.white, a: tMinEq, write: tMinEq, glow: 10,
    });
    g.line([1130, 352, 1760, 352], P.green, 1.4, tMinEq * 0.35, false, true);
  }

  if (tArgminEq > 0) {
    bilingualAnchor(g, 'Minimizer Location', '极值位置', rx, 424, tArgminEq, {
      size: 25, enColor: P.cyan, zhColor: P.gloss,
    });
    g.tex(`\\arg\\min_{z}\\;(z - 5)^2 \\;=\\; \\textcolor{${P.cyan}}{5}`, rx, 504, 46, 'formula', {
      color: P.white, a: tArgminEq, write: tArgminEq, glow: 10,
    });
    g.line([1130, 574, 1760, 574], P.cyan, 1.4, tArgminEq * 0.35, false, true);
  }

  if (tArgmax > 0) {
    bilingualAnchor(g, 'Class Decision', '取最大概率的类别标签', rx, 654, tArgmax, {
      size: 24, enColor: P.gold, zhColor: P.gloss,
    });
    g.tex(`\\arg\\max_{y}\\;p(y \\mid x) \\;\\in\\; \\textcolor{${P.gold}}{\\{0,\\,1\\}}`, rx, 738, 42, 'formula', {
      color: P.white, a: tArgmax, write: tArgmax, glow: 10,
    });
  }
}

// ============================================================================
// Scene 08: Dropping Denominator p(x) in argmax Prediction
// ============================================================================
function s08DroppingDenominatorPx(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.8, periodSec: 16});

  const intro = b.intro(0.5);
  const tEq1 = on(b, 'eq1', 44);
  const tEq2Swap = on(b, 'eq2', 48);
  const tFocus = on(b, 'focus', 44);
  const tBars = on(b, 'barsIn', 44);
  const tScale = on(b, 'scaleAnim', 64);
  const tDropSwap = on(b, 'dropPx', 50);
  const tCalib = on(b, 'calibrate', 44);

  // --- TOP EQUATION STAGE (Strictly mutually exclusive phaseSwap — ZERO overlap!) ---
  const [a1Out, a2In] = phaseSwap(tEq2Swap);
  const [a2Out, a3In] = phaseSwap(tDropSwap);

  const eqY = 178;
  // Phase 1: argmax_y p(y|x)
  const ph1A = tEq1 * a1Out;
  if (ph1A > 0.01) {
    g.tex(`\\arg\\max_{y}\\;\\textcolor{${P.green}}{p(y \\mid x)}`, 960, eqY, 50, 'formula', {
      color: P.white, a: ph1A, write: tEq1, glow: 10,
    });
  }
  // Phase 2: argmax_y p(y|x) = argmax_y [p(x|y)p(y) / p(x)]
  const ph2A = a2In * a2Out;
  if (ph2A > 0.01) {
    g.tex(
      `\\arg\\max_{y}\\;\\textcolor{${P.green}}{p(y \\mid x)} \\;=\\; \\arg\\max_{y}\\;\\dfrac{\\textcolor{${P.cyan}}{p(x \\mid y)}\\,\\textcolor{${P.gold}}{p(y)}}{\\textcolor{${P.purple}}{p(x)}}`,
      960, eqY, 46, 'formula',
      {color: P.white, a: ph2A, glow: 8},
    );
  }
  // Phase 3: Full 3-term equivalence dropping p(x)
  if (a3In > 0.01) {
    g.tex(
      `\\arg\\max_{y}\\;\\textcolor{${P.green}}{p(y \\mid x)} \\;=\\; \\arg\\max_{y}\\;\\dfrac{\\textcolor{${P.cyan}}{p(x \\mid y)}\\,\\textcolor{${P.gold}}{p(y)}}{\\textcolor{${P.purple}}{p(x)}} \\;=\\; \\arg\\max_{y}\\;\\textcolor{${P.cyan}}{p(x \\mid y)}\\,\\textcolor{${P.gold}}{p(y)}`,
      960, eqY, 40, 'formula',
      {color: P.white, a: a3In, glow: 10},
    );
  }

  // Callout under p(x): Positive constant independent of y
  if (tFocus > 0) {
    const pxNoteA = tFocus * mix(1.0, 0.72, a3In);
    bilingualAnchor(g, 'Positive Constant p(x) > 0', '与 y 无关的正缩放常数', 960, 296, pxNoteA, {
      size: 23, enColor: P.purple, zhColor: P.gloss,
    });
  }

  // --- LOWER VISUAL PROOF: Proportional Scaling Preserves Winner Order ---
  const baseY = 766;
  const maxBarH = 370; // represents 1.00 (top ceiling y = 396 -> height 41.6%)
  const ceilY = baseY - maxBarH;
  const barW = 136;

  // Baseline & 1.00 reference ceiling for both bar groups
  const stageBarA = Math.max(intro * 0.25, tBars);
  // Left group: Unnormalized Joint Numerator p(x|y)p(y)
  const lx1 = 290;
  const lx0 = 510;
  g.line([210, baseY, 726, baseY], P.gloss, 2.2, stageBarA, false, true);
  g.line([210, ceilY, 726, ceilY], P.axis, 1.2, stageBarA * 0.45, false, true, true);
  g.line([210, baseY - maxBarH * 0.5, 726, baseY - maxBarH * 0.5], P.axis, 1.0, stageBarA * 0.28, false, false, true);
  g.text('1.0', 194, ceilY, 20, 'number', {color: P.gloss, a: stageBarA * 0.78, align: 'right'});
  g.text('0.5', 194, baseY - maxBarH * 0.5, 20, 'number', {color: P.gloss, a: stageBarA * 0.65, align: 'right'});
  g.text('0.0', 194, baseY, 20, 'number', {color: P.gloss, a: stageBarA * 0.78, align: 'right'});

  if (tBars > 0) {
    const hPos1 = DENOM_DEMO.numPos * maxBarH * tBars;
    const hNeg1 = DENOM_DEMO.numNeg * maxBarH * tBars;
    g.gradRect([lx1, baseY - hPos1, barW, hPos1], P.cyan, P.blue, {
      dir: 'y', line: P.white, st: 1.6, a: tBars, glow: 10, main: true,
    });
    g.gradRect([lx0, baseY - hNeg1, barW, hNeg1], P.coral, P.orange, {
      dir: 'y', line: P.white, st: 1.6, a: tBars * 0.85, glow: 6, main: true,
    });

    // Value labels above bars & class labels below baseline
    g.text('0.28', lx1 + barW * 0.5, baseY - hPos1 - 24, 26, 'number', {color: P.cyan, a: tBars, weight: 700});
    g.text('0.12', lx0 + barW * 0.5, baseY - hNeg1 - 24, 26, 'number', {color: P.coral, a: tBars});
    g.tex(`y = 1`, lx1 + barW * 0.5, baseY + 34, 26, 'formula', {color: P.cyan, a: tBars});
    g.tex(`y = 0`, lx0 + barW * 0.5, baseY + 34, 26, 'formula', {color: P.coral, a: tBars});
    g.tex(`\\textcolor{${P.cyan}}{p(x \\mid y)}\\,\\textcolor{${P.gold}}{p(y)}`, 468, 356, 30, 'formula', {
      color: P.white, a: tBars,
    });
    // Winner crown dot over y=1
    drawGlowDot(g, lx1 + barW * 0.5, baseY - hPos1 - 56, 6.5, P.gold, {a: tBars, glow: 12});
  }

  // Center division operator arrow (÷ p(x) = 0.40)
  if (tScale > 0) {
    g.bezier([776, 586], [880, 560], [1040, 560], [1144, 586], P.purple, {
      st: 3.4, a: tScale, t: tScale, arrow: true, glow: 12, main: true,
    });
    g.tex(`\\div\\;\\textcolor{${P.purple}}{p(x) = 0.40}`, 960, 520, 28, 'formula', {
      color: P.purple, a: tScale, glow: 8,
    });
    bilingualAnchor(g, 'Order Preserved', '大小次序不变', 960, 640, tScale, {
      size: 22, enColor: P.gold, zhColor: P.gloss,
    });
  }

  // Right group: Normalized Posteriors p(y|x)
  const rx1 = 1274;
  const rx0 = 1494;
  g.line([1194, baseY, 1710, baseY], P.gloss, 2.2, stageBarA, false, true);
  g.line([1194, ceilY, 1710, ceilY], P.axis, 1.2, stageBarA * 0.45, false, true, true);
  g.line([1194, baseY - maxBarH * 0.5, 1710, baseY - maxBarH * 0.5], P.axis, 1.0, stageBarA * 0.28, false, false, true);
  g.text('1.0', 1728, ceilY, 20, 'number', {color: P.gloss, a: stageBarA * 0.78, align: 'left'});
  g.text('0.5', 1728, baseY - maxBarH * 0.5, 20, 'number', {color: P.gloss, a: stageBarA * 0.65, align: 'left'});
  g.text('0.0', 1728, baseY, 20, 'number', {color: P.gloss, a: stageBarA * 0.78, align: 'left'});

  if (tScale > 0) {
    const vPos2 = mix(DENOM_DEMO.numPos, DENOM_DEMO.postPos, tScale);
    const vNeg2 = mix(DENOM_DEMO.numNeg, DENOM_DEMO.postNeg, tScale);
    const hPos2 = vPos2 * maxBarH;
    const hNeg2 = vNeg2 * maxBarH;

    g.gradRect([rx1, baseY - hPos2, barW, hPos2], P.green, P.cyan, {
      dir: 'y', line: P.white, st: 1.6, a: tScale, glow: 12, main: true,
    });
    g.gradRect([rx0, baseY - hNeg2, barW, hNeg2], P.coral, P.purple, {
      dir: 'y', line: P.white, st: 1.6, a: tScale * 0.85, glow: 6, main: true,
    });

    g.text(vPos2.toFixed(2), rx1 + barW * 0.5, baseY - hPos2 - 24, 26, 'number', {color: P.green, a: tScale, weight: 700});
    g.text(vNeg2.toFixed(2), rx0 + barW * 0.5, baseY - hNeg2 - 24, 26, 'number', {color: P.coral, a: tScale});
    g.tex(`y = 1`, rx1 + barW * 0.5, baseY + 34, 26, 'formula', {color: P.green, a: tScale});
    g.tex(`y = 0`, rx0 + barW * 0.5, baseY + 34, 26, 'formula', {color: P.coral, a: tScale});
    g.tex(`\\textcolor{${P.green}}{p(y \\mid x)}`, 1452, 356, 30, 'formula', {
      color: P.green, a: tScale,
    });
    drawGlowDot(g, rx1 + barW * 0.5, baseY - hPos2 - 56, 6.5, P.gold, {a: tScale, glow: 12});
  }

  // Calibration note when exact probabilities are needed
  if (tCalib > 0) {
    texWithGloss(g, '校准概率须归一化', `0.70 + 0.30 = 1.00`, 1452, 844, 22, {
      texSize: 23, glossColor: P.gloss, texColor: P.green, a: tCalib, gap: 14,
    });
    safeText(g, '仅判类可省分母', 468, 844, 22, 'anchor', {
      color: P.gold, a: tCalib * 0.92,
    });
  }
}

// ============================================================================
// Scene 09: Continuous (GDA) vs Discrete (Naive Bayes) Roadmap
// ============================================================================
function s09ContinuousVsDiscreteRoadmap(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.8, periodSec: 16});

  const intro = b.intro(0.5);
  const tRoot = on(b, 'root', 44);
  const tSplit = on(b, 'split', 52);
  const tCont = on(b, 'focus', 48);
  const tDisc = on(b, 'discrete', 48);
  const tNb = on(b, 'nb', 42);

  // --- TOP UNIFIED BAYES HUB ---
  const hubA = Math.max(intro * 0.6, tRoot);
  g.tex(`\\textcolor{${P.cyan}}{p(x \\mid y)}\\,\\textcolor{${P.gold}}{p(y)}`, 960, 118, 46, 'formula', {
    color: P.white, a: hubA, write: tRoot, glow: 10,
  });

  // Symmetrical luminous zoomRibbons flowing into Continuous (left) & Discrete (right)
  if (tSplit > 0) {
    g.zoomRibbon([840, 948, 168], [210, 770, 300], P.cyan, {
      fill2: P.blue, line: P.cyan, st: 2.0, a: tSplit, fillAlpha: 0.22, t: tSplit, glow: 8, main: true,
    });
    g.zoomRibbon([972, 1080, 168], [1150, 1710, 300], P.gold, {
      fill2: P.orange, line: P.gold, st: 2.0, a: tSplit, fillAlpha: 0.22, t: tSplit, glow: 8, main: true,
    });
  }

  // --- LEFT BRANCH: Continuous Features -> GDA ---
  const leftA = Math.max(tSplit * 0.55, tCont);
  if (leftA > 0.01) {
    bilingualAnchor(g, 'Continuous Features', '连续实值特征', 490, 344, leftA, {
      size: 27, enColor: P.cyan, zhColor: P.gloss,
    });
    g.tex(`x \\in \\textcolor{${P.cyan}}{\\mathbb{R}^n}`, 490, 408, 38, 'formula', {
      color: P.white, a: leftA, glow: 8,
    });

    // Analog continuous measurement sliders (smooth floating-point glide, zero snap)
    const glide1 = 0.56 + 0.16 * Math.sin(b.frame / 72);
    const glide2 = 0.64 + 0.14 * Math.cos(b.frame / 64);
    const slX0 = 156;
    const slX1 = 446;

    // Slider 1: Tumor Size
    safeText(g, 'Tumor Size · 肿瘤大小', slX0, 492, 21, 'anchor', {color: P.gloss, a: leftA, align: 'left'});
    g.line([slX0, 526, slX1, 526], P.axis, 3.0, leftA * 0.85, false, true);
    const p1 = mix(slX0, slX1, glide1);
    g.line([slX0, 526, p1, 526], P.cyan, 4.0, leftA, false, false, false, 8);
    drawGlowDot(g, p1, 526, 8.5, P.cyan, {a: leftA, glow: 12});
    g.text((glide1 * 8.4).toFixed(1), slX1 + 26, 526, 22, 'number', {color: P.cyan, a: leftA, align: 'left'});

    // Slider 2: Cell Adhesion
    safeText(g, 'Cell Adhesion · 细胞粘附度', slX0, 592, 21, 'anchor', {color: P.gloss, a: leftA, align: 'left'});
    g.line([slX0, 626, slX1, 626], P.axis, 3.0, leftA * 0.85, false, true);
    const p2 = mix(slX0, slX1, glide2);
    g.line([slX0, 626, p2, 626], P.lightCyan, 4.0, leftA, false, false, false, 8);
    drawGlowDot(g, p2, 626, 8.5, P.lightCyan, {a: leftA, glow: 12});
    g.text((glide2 * 9.5).toFixed(1), slX1 + 26, 626, 22, 'number', {color: P.lightCyan, a: leftA, align: 'left'});

    // Concentric smooth Gaussian contour medallion beside sliders
    const gx = 684;
    const gy = 562;
    for (const [idx, s] of [1.0, 0.68, 0.38].entries()) {
      const pts = ellipsePoints(gx, gy, 118 * s, 82 * s, -0.32);
      g.poly(pts, {
        fill: P.cyan, line: P.cyan, st: idx === 0 ? 2.4 : 1.6,
        a: leftA * (idx === 0 ? 0.92 : 0.6), fillAlpha: 0.08, glow: idx === 0 ? 8 : 0, main: true,
      });
    }
    drawGlowDot(g, gx, gy, 5.5, P.white, {a: leftA, glow: 8});

    // Bottom GDA destination
    bilingualAnchor(g, 'GDA', '高斯判别分析', 490, 744, tCont, {
      size: 32, enColor: P.cyan, zhColor: P.white, weight: 700,
    });
    g.tex(`x \\mid y \\sim \\mathcal{N}(\\mu_y,\\,\\Sigma)`, 490, 812, 30, 'formula', {
      color: P.lightCyan, a: tCont, write: tCont,
    });
  }

  // --- RIGHT BRANCH: Discrete Features -> Naive Bayes ---
  const rightA = Math.max(tSplit * 0.45, tDisc);
  if (rightA > 0.01) {
    bilingualAnchor(g, 'Discrete Features', '离散词元特征', 1430, 344, rightA, {
      size: 27, enColor: P.gold, zhColor: P.gloss,
    });
    g.tex(`x \\in \\textcolor{${P.gold}}{\\{0,\\,1\\}^n}`, 1430, 408, 38, 'formula', {
      color: P.white, a: rightA, glow: 8,
    });

    // Discrete email token toggle row (real words)
    const tx0 = 1130;
    const tw = 108;
    const tGap = 14;
    const ty = 486;
    const th = 58;
    for (let i = 0; i < EMAIL_TOKENS.length; i++) {
      const tok = EMAIL_TOKENS[i];
      const cx = tx0 + i * (tw + tGap);
      if (tok.bit === 1) {
        g.gradRect([cx, ty, tw, th], P.gold, P.orange, {
          dir: 'y', line: P.gold, st: 1.8, a: rightA * 0.92, glow: 8, main: true,
        });
        g.text('1', cx + tw * 0.5, ty + th * 0.5, 27, 'number', {color: P.bg, a: rightA, weight: 700});
      } else {
        g.rect([cx, ty, tw, th], P.purple, 1.8, rightA * 0.78, true);
        g.text('0', cx + tw * 0.5, ty + th * 0.5, 27, 'number', {color: P.gloss, a: rightA * 0.88});
      }
      g.text(tok.word, cx + tw * 0.5, ty + th + 26, 20, 'sample', {
        color: tok.bit === 1 ? P.gold : P.gloss, a: rightA * 0.94, font: 'mono',
      });
    }

    // Three real NLP domains from the lecture
    const domains = ['Spam · 垃圾邮件', 'Twitter · 情感分析', 'E-Commerce · 商品归类'];
    for (let i = 0; i < domains.length; i++) {
      const dx = 1190 + i * 240;
      safeText(g, domains[i], dx, 636, 20, 'gloss', {color: P.gloss, a: tDisc * 0.92});
    }

    // Bottom Naive Bayes destination
    bilingualAnchor(g, 'Naive Bayes', '朴素贝叶斯', 1430, 744, Math.max(tDisc * 0.6, tNb), {
      size: 32, enColor: P.gold, zhColor: P.white, weight: 700,
    });
    g.tex(`p(x \\mid y) = \\prod_{j=1}^{n} p(x_j \\mid y)`, 1430, 812, 30, 'formula', {
      color: P.gold, a: tNb, write: tNb,
    });
  }
}

// ============================================================================
// Scene 10: Dropping Intercept x_0 = 1 & Multivariate Gaussian 3D Preview
// ============================================================================
function s10DroppingInterceptX0(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.8, periodSec: 16});

  const intro = b.intro(0.5);
  const tOld = on(b, 'oldVec', 44);
  const tFocus = on(b, 'focus', 42);
  const tDrop = on(b, 'dropX0', 54);
  const tGauss = on(b, 'gaussian3d', 60);
  const tEq = on(b, 'gdaEq', 48);

  // --- LEFT STAGE: Feature Vector Contraction (Drop x_0 = 1) ---
  const vecA = Math.max(intro * 0.65, tOld);
  // Subtle anchor above vector
  const [aOldLbl, aNewLbl] = phaseSwap(tDrop);
  if (aOldLbl > 0.01) {
    bilingualAnchor(g, 'Augmented Vector', '增广特征向量', 415, 134, vecA * aOldLbl, {
      size: 26, enColor: P.gloss, zhColor: P.gloss,
    });
  }
  if (aNewLbl > 0.01) {
    bilingualAnchor(g, 'Drop Intercept', '省略截距项', 415, 134, aNewLbl, {
      size: 26, enColor: P.cyan, zhColor: P.gloss,
    });
  }

  // Smoothly contracting column brackets around x = 415
  const yTop = mix(206, 306, tDrop);
  const yBot = 674;
  drawBracket(g, 300, yTop, yBot, 'left', {color: P.white, st: 3.0, a: vecA, hook: 22, glow: 6, main: true});
  drawBracket(g, 530, yTop, yBot, 'right', {color: P.white, st: 3.0, a: vecA, hook: 22, glow: 6, main: true});

  // Left-side `x =` smoothly tracks vertical midpoint of brackets
  const yMid = (yTop + yBot) * 0.5;
  g.tex(`\\textcolor{${P.cyan}}{x} =`, 246, yMid, 44, 'formula', {
    color: P.white, a: vecA, align: 'right',
  });

  // Top redundant entry x_0 = 1 highlights then floats gently upward and vanishes
  const x0A = vecA * (1 - tDrop);
  if (x0A > 0.01) {
    const floatY = 258 - 34 * tDrop;
    if (tFocus > 0) {
      g.gradRect([328, floatY - 30, 174, 60], P.coral, P.orange, {
        dir: 'x', line: P.coral, st: 1.6, a: tFocus * (1 - tDrop) * 0.34, glow: 8, main: false,
      });
    }
    const [aWhite, aCoral] = crossfade(tFocus);
    g.tex(`x_0 = 1`, 415, floatY, 36, 'formula', {color: P.gloss, a: x0A * aWhite});
    g.tex(`x_0 = 1`, 415, floatY, 36, 'formula', {color: P.coral, a: x0A * aCoral, glow: 8});
    if (tFocus > 0.05) {
      safeText(g, 'Intercept · 截距分量', 562, floatY, 21, 'anchor', {
        color: P.coral, a: tFocus * (1 - tDrop) * 0.92, align: 'left',
      });
    }
  }

  // Remaining feature components x_1, x_2, ..., x_n (always crisp inside brackets)
  g.tex(`x_1`, 415, 362, 38, 'formula', {color: P.cyan, a: vecA});
  g.tex(`x_2`, 415, 446, 38, 'formula', {color: P.cyan, a: vecA});
  g.tex(`\\vdots`, 415, 532, 38, 'formula', {color: P.gloss, a: vecA});
  g.tex(`x_n`, 415, 620, 38, 'formula', {color: P.cyan, a: vecA});

  // Dimension readout below brackets (strict phaseSwap: R^{n+1} -> R^n)
  if (aOldLbl > 0.01) {
    g.tex(`x \\in \\mathbb{R}^{n+1}`, 415, 756, 38, 'formula', {
      color: P.gloss, a: vecA * aOldLbl,
    });
  }
  if (aNewLbl > 0.01) {
    g.tex(`\\textcolor{${P.cyan}}{x} \\in \\textcolor{${P.cyan}}{\\mathbb{R}^{n}}`, 415, 756, 40, 'formula', {
      color: P.white, a: aNewLbl, glow: 10,
    });
  }

  // --- CENTER FLOW ARROW TO 3D MULTIVARIATE GAUSSIAN ---
  if (tGauss > 0) {
    g.bezier([585, 490], [685, 470], [765, 470], [855, 490], P.cyan, {
      st: 3.2, a: tGauss * 0.9, t: tGauss, arrow: true, glow: 12, main: true,
    });
  }

  // --- RIGHT STAGE: 3D Multivariate Gaussian Preview (cinema3d.ts) ---
  if (tGauss > 0) {
    const yaw = -0.60 + 0.18 * Math.sin(b.frame / 220);
    const cam = makeCam3D({
      yaw,
      pitch: 0.46,
      dist: 5.8,
      cx: 1368,
      cy: 432,
      scale: 690,
      target: [0, 0, 0.48],
    });

    // Base coordinate grid & 3D axes
    drawGrid3D(g, cam, {
      xRange: [-2.15, 2.15], yRange: [-2.15, 2.15], z: 0,
      stepX: 0.716, stepY: 0.716, color: P.blue, borderColor: P.cyan,
      a: tGauss * 0.30, borderAlpha: tGauss * 0.72, st: 1.1, main: true,
    });
    drawAxes3D(g, cam, {
      xRange: [-2.15, 2.15], yRange: [-2.15, 2.15], zRange: [0, 2.1],
      origin: [-2.15, -2.15, 0], ticks: 4, color: P.gloss, a: tGauss * 0.68, st: 1.8, main: true,
    });

    // Translucent painter-sorted 3D Gaussian bell surface rising cleanly from z=0
    const peakH = 1.88 * tGauss;
    const bellFn = (u: number, v: number) => peakH * gauss2D(u, v, 0, 0, 0.88, 0.78, 0.32);
    drawSurface3D(
      g,
      cam,
      bellFn,
      [-2.1, 2.1],
      [-2.1, 2.1],
      {
        nu: 24,
        nv: 24,
        color: P.cyan,
        color2: P.blue,
        wireColor: P.lightCyan,
        wireSt: 0.65,
        a: tGauss * 0.88,
        yMaxScreen: 790,
        main: true,
      },
    );

    // Glowing golden iso-density contour rings wrapping directly around the 3D Gaussian surface!
    for (const [r, alpha] of [[0.82, 0.94], [1.45, 0.70]] as const) {
      const ring3: Vec3[] = [];
      for (let i = 0; i <= 64; i++) {
        const th = (i / 64) * Math.PI * 2;
        const ux = r * (0.88 * Math.cos(th));
        const vy = r * (0.78 * (0.32 * Math.cos(th) + Math.sqrt(1 - 0.32 * 0.32) * Math.sin(th)));
        ring3.push([ux, vy, bellFn(ux, vy) + 0.025]);
      }
      drawCurve3D(g, cam, ring3, P.gold, {st: 2.4, a: tGauss * alpha, glow: 8});
    }

    // Glowing peak dot at (0, 0, peakH)
    const peakPr = cam.project([0, 0, peakH]);
    if (peakPr.visible) {
      drawGlowDot(g, peakPr.x, peakPr.y, 7.0, P.gold, {a: tGauss, glow: 14});
    }

    // Bottom bilingual anchor cleanly below the 3D stage with generous breathing room
    bilingualAnchor(g, 'Multivariate Gaussian', '多元高斯分布', 1368, 838, tGauss, {
      size: 25, enColor: P.cyan, zhColor: P.gloss,
    });
  }

  // Core GDA Gaussian assumption equation above the 3D hill
  if (tEq > 0) {
    g.tex(
      `\\textcolor{${P.cyan}}{x} \\mid y \\;\\sim\\; \\mathcal{N}\\!\\left(\\textcolor{${P.gold}}{\\mu_y},\\;\\textcolor{${P.purple}}{\\Sigma}\\right)`,
      1368, 148, 44, 'formula',
      {color: P.white, a: tEq, write: tEq, glow: 12},
    );
  }
}

const scenes: Record<string, Draw> = {
  l05_01_generative_opening: s01GenerativeOpening,
  l05_02_discriminative_boundary_search: s02DiscriminativeBoundarySearch,
  l05_03_generative_two_analogies: s03GenerativeTwoAnalogies,
  l05_04_formalizing_pxy_and_prior: s04FormalizingPxyAndPrior,
  l05_05_bayes_rule_framework: s05BayesRuleFramework,
  l05_06_joint_vs_conditional_likelihood: s06JointVsConditionalLikelihood,
  l05_07_argmin_argmax_notation: s07ArgminArgmaxNotation,
  l05_08_dropping_denominator_px: s08DroppingDenominatorPx,
  l05_09_continuous_vs_discrete_roadmap: s09ContinuousVsDiscreteRoadmap,
  l05_10_dropping_intercept_x0: s10DroppingInterceptX0,
};

export const paintAct1 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
