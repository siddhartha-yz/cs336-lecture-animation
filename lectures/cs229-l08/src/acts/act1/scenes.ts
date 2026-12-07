// Stanford CS229 Spring 2026 · Lecture 8 (Deep Learning I) · Act 1 (Scenes s01-s10)
// True 3Blue1Brown v4 Pure-English Gold Standard:
//   - Zero on-screen CJK characters; pure living mathematical geometry + MathJax LaTeX + sparse 1-3 word English labels
//   - Zero jitter locked 2D camera; all motion uses bounded ease() ramps so settled reading windows have 60-frame maxDelta === 0
//   - Museum-grade 300gsm archival cotton-paper + watercolor + fountain-pen derivation plate on s08_cross_entropy_nll_plate
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurface3D,
  drawSurfaces3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {
  createAxes2D,
  crossfade,
  cueFrame,
  drawAxes2D,
  drawBracket,
  drawCurve2D,
  drawGlowDot,
  drawProbe2D,
  drawRing,
  offAt,
  on,
  onAt,
  phaseSwap,
  safeText,
} from '../../kit';
import {PAPER_INK} from '../../paper-texture';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {measureTex} from '../../tex';
import {PALETTE as P} from '../../theme/palette';
import {
  INDEX_DEMO_LOGITS,
  MODEL_DIST_PTHETA,
  MULTICLASS_LOGITS,
  MULTICLASS_PROBS,
  ONEHOT_Y3,
  REGRESSION_SAMPLES,
  TRUE_DIST_PSTAR,
  gaussianPdf,
  linearPlaneZ,
  nonconvexLossGrad,
  nonconvexLossZ,
  nonlinearParamSurfaceZ,
  nonlinearTargetFn,
  perExampleLossWave,
  sigmoid,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Local True 3B1B v4 Geometric Primitives (100% PALETTE / PAPER_INK compliant)
// ---------------------------------------------------------------------------

function drawArcPath(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  ang0: number,
  ang1: number,
  color: string,
  {
    st = 2.6,
    a = 1,
    segs = 44,
    dashed = false,
    glow = 0,
    main = false,
  }: {
    st?: number;
    a?: number;
    segs?: number;
    dashed?: boolean;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005 || r <= 0.5 || Math.abs(ang1 - ang0) < 0.004) return;
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = mix(ang0, ang1, i / segs);
    pts.push([cx + Math.cos(th) * r, cy + Math.sin(th) * r]);
  }
  g.path(pts, color, st, a, main, dashed, glow);
}

/** Draw a clean minimalist neural network graph inside a target bounding region. */
function drawMiniNeuralGraph(
  g: Stage,
  cx: number,
  cy: number,
  w: number,
  h: number,
  {
    layers = [3, 4, 4, 2],
    a = 1,
    color = P.cyan,
    highlightColor = P.gold,
    reverseGrad = 0,
    residualSkip = 0,
    glow = 8,
    main = false,
  }: {
    layers?: readonly number[];
    a?: number;
    color?: string;
    highlightColor?: string;
    reverseGrad?: number;
    residualSkip?: number;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005) return;
  const cols: Point[][] = [];
  const nL = layers.length;
  for (let l = 0; l < nL; l++) {
    const u = nL === 1 ? 0.5 : l / (nL - 1);
    const x = cx - w * 0.5 + u * w;
    const cnt = layers[l];
    const col: Point[] = [];
    for (let k = 0; k < cnt; k++) {
      const v = cnt === 1 ? 0.5 : k / (cnt - 1);
      const y = cy - h * 0.5 + v * h;
      col.push([x, y]);
    }
    cols.push(col);
  }
  // Edges
  for (let l = 0; l < nL - 1; l++) {
    for (const p0 of cols[l]) {
      for (const p1 of cols[l + 1]) {
        g.line([p0[0], p0[1], p1[0], p1[1]], color, 1.35, a * 0.45, false, main);
      }
    }
  }
  // Optional residual skip arc (modern building blocks)
  if (residualSkip > 0.01 && nL >= 4) {
    const pStart = cols[1][0];
    const pEnd = cols[2][0];
    g.bezier(
      [pStart[0], pStart[1] - 10],
      [pStart[0] + w * 0.12, cy - h * 0.72],
      [pEnd[0] - w * 0.12, cy - h * 0.72],
      [pEnd[0], pEnd[1] - 10],
      highlightColor,
      {st: 2.4, a: a * residualSkip * 0.92, t: residualSkip, arrow: true, glow: 10, main},
    );
  }
  // Optional reverse-mode backprop flow along bottom
  if (reverseGrad > 0.01 && nL >= 2) {
    for (let l = nL - 1; l >= 1; l--) {
      const pFrom = cols[l][cols[l].length - 1];
      const pTo = cols[l - 1][cols[l - 1].length - 1];
      g.bezier(
        [pFrom[0], pFrom[1] + 10],
        [(pFrom[0] + pTo[0]) * 0.5, cy + h * 0.72],
        [(pFrom[0] + pTo[0]) * 0.5, cy + h * 0.72],
        [pTo[0], pTo[1] + 10],
        P.coral,
        {st: 2.4, a: a * reverseGrad * 0.92, t: reverseGrad, arrow: true, glow: 10, main},
      );
    }
  }
  // Nodes
  for (let l = 0; l < nL; l++) {
    const nCol = l === 0 ? P.lightCyan : l === nL - 1 ? highlightColor : color;
    for (const [nx, ny] of cols[l]) {
      drawGlowDot(g, nx, ny, 6.2, nCol, {a: a * 0.96, glow, main});
    }
  }
}

/** Draw a clean mini 2D waveform inside a rectangular board slot. */
function drawMiniBoardCurve(
  g: Stage,
  x0: number,
  y0: number,
  w: number,
  h: number,
  fn: (u: number) => number,
  color: string,
  a: number,
  st = 2.4,
  glow = 8,
): void {
  if (a <= 0.005) return;
  const pts: Point[] = [];
  const N = 36;
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    pts.push([x0 + u * w, y0 + h * (1 - clamp(fn(u)))]);
  }
  g.path(pts, color, st, a, false, false, glow);
}

// ===========================================================================
// s01 · deep_learning_roadmap (2986f)
// Six-board visual memory + three core pillars (Nonlinear -> Neural -> Backprop)
// ===========================================================================
function deepLearningRoadmap(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tDiff = on(b, 'diffusion', 44);
  const tLlm = on(b, 'llms', 44);
  const tSup = on(b, 'supervised', 48);
  const tLin = on(b, 'linearModel', 64);
  const tNonlin = on(b, 'nonlinear', 72);
  const tNeural = on(b, 'neural', 56);
  const tModern = on(b, 'modernBlocks', 56);
  const tBack = on(b, 'backprop', 60);
  const tBoards = on(b, 'boards', 68);

  // Subtle top future horizon beacons: Diffusion & LLMs (y = 112)
  if (tDiff > 0.01) {
    drawRing(g, 1340, 114, 22, P.purple, {st: 2.0, a: tDiff * 0.82, glow: 10});
    drawGlowDot(g, 1340, 114, 5.5, P.purple, {a: tDiff * 0.9, glow: 8});
    safeText(g, 'Diffusion', 1340, 70, 22, 'anchor', {color: P.purple, a: tDiff * 0.9});
    g.bezier([1048, 186], [1135, 148], [1235, 128], [1316, 118], P.purple, {
      st: 1.8,
      a: tDiff * 0.58,
      t: tDiff,
      dashed: true,
      arrow: true,
      glow: 6,
    });
  }
  if (tLlm > 0.01) {
    drawRing(g, 1650, 114, 22, P.lightCyan, {st: 2.0, a: tLlm * 0.82, glow: 10});
    drawGlowDot(g, 1650, 114, 5.5, P.lightCyan, {a: tLlm * 0.9, glow: 8});
    safeText(g, 'LLMs', 1650, 70, 22, 'anchor', {color: P.lightCyan, a: tLlm * 0.9});
    g.bezier([1048, 194], [1260, 164], [1480, 142], [1626, 118], P.lightCyan, {
      st: 1.8,
      a: tLlm * 0.58,
      t: tLlm,
      dashed: true,
      arrow: true,
      glow: 6,
    });
  }

  // Main Hero Stage: Three Luminous Pillars across y = 210..505
  // Pillar 1 (Left, cx = 360): Linear line smoothly bending into nonlinear wave
  const p1A = Math.max(intro * 0.88, tSup);
  const ax1 = createAxes2D({
    x0: 150,
    y0: 470,
    x1: 560,
    y1: 235,
    xRange: [-1, 1],
    yRange: [-1, 1],
  });
  drawAxes2D(g, ax1, {
    a: p1A * 0.78,
    gridAlpha: 0.1,
    axisColor: P.axis,
    main: true,
  });

  // Smooth morph from straight linear line to curved nonlinear wave (bounded ease!)
  const bendT = clamp(0.15 * intro + 0.25 * tLin + 0.60 * tNonlin);
  const [linColA, nonlinColA] = crossfade(tNonlin);
  const curveFn = (x: number) => mix(0.55 * x, 0.58 * Math.sin(2.55 * x) + 0.24 * Math.cos(1.6 * x), bendT);
  if (linColA > 0.01) {
    drawCurve2D(g, ax1, curveFn, {
      color: P.gold,
      st: 3.6,
      a: p1A * linColA,
      t: ease(clamp((b.frame + 12) / 56)),
      glow: 12,
      main: true,
    });
  }
  if (nonlinColA > 0.01) {
    drawCurve2D(g, ax1, curveFn, {
      color: P.cyan,
      st: 3.8,
      a: p1A * nonlinColA,
      t: 1,
      glow: 14,
      main: true,
    });
  }
  // Crisp sample dots along left curve
  const p1Samples: readonly number[] = [-0.78, -0.35, 0.12, 0.52, 0.84];
  for (const sx of p1Samples) {
    const sy = curveFn(sx) + (sx > 0 ? 0.1 : -0.09);
    drawGlowDot(g, ax1.px(sx), ax1.py(sy), 4.6, P.white, {a: p1A * 0.85, glow: 6});
  }
  safeText(g, 'Nonlinear Models', 355, 514, 25, 'anchor', {
    color: P.cyan,
    a: Math.max(intro * 0.72, tNonlin),
    weight: 700,
  });

  // Pillar 2 (Center, cx = 960): Deep Neural Architecture + Modern Residual Block
  const p2A = Math.max(intro * 0.34, tSup * 0.58, tNeural);
  drawMiniNeuralGraph(g, 960, 355, 360, 200, {
    layers: [3, 5, 5, 3],
    a: p2A,
    color: P.cyan,
    highlightColor: P.gold,
    residualSkip: tModern,
    glow: 10,
    main: true,
  });
  if (tSup > 0.05) {
    g.tex(`h_{\\textcolor{${P.gold}}{\\theta}}(x)`, 960, 184, 34, 'formula', {
      color: P.white,
      a: tSup * 0.94,
    });
  }
  safeText(g, 'Neural Networks', 960, 514, 25, 'anchor', {
    color: P.gold,
    a: Math.max(intro * 0.35, tNeural),
    weight: 700,
  });

  // Pillar 3 (Right, cx = 1565): Reverse-Mode Backpropagation Gradient Chain
  const p3A = Math.max(intro * 0.28, tSup * 0.42, tBack);
  drawMiniNeuralGraph(g, 1565, 355, 330, 185, {
    layers: [2, 3, 3, 1],
    a: p3A,
    color: P.lightCyan,
    highlightColor: P.coral,
    reverseGrad: tBack,
    glow: 10,
    main: true,
  });
  if (tBack > 0.05) {
    g.tex(`\\nabla_{\\theta} J(\\theta)`, 1565, 198, 32, 'formula', {
      color: P.coral,
      a: tBack * 0.95,
    });
  }
  safeText(g, 'Backpropagation', 1565, 514, 25, 'anchor', {
    color: P.coral,
    a: Math.max(intro * 0.32, tBack),
    weight: 700,
  });

  // Connecting luminous bezier light flows between Pillars 1 -> 2 -> 3
  const flow12 = Math.max(tSup * 0.5, tNeural);
  if (flow12 > 0.01) {
    g.bezier([585, 355], [655, 320], [705, 320], [762, 355], P.cyan, {
      st: 2.6,
      a: flow12 * 0.85,
      t: flow12,
      arrow: true,
      glow: 10,
      main: true,
    });
  }
  const flow23 = Math.max(tNeural * 0.35, tBack);
  if (flow23 > 0.01) {
    g.bezier([1162, 355], [1235, 320], [1300, 320], [1378, 355], P.gold, {
      st: 2.6,
      a: flow23 * 0.85,
      t: flow23,
      arrow: true,
      glow: 10,
      main: true,
    });
  }

  // Bottom Panoramic Gallery: 6 Connected Luminous Whiteboards (Tengyu Ma's 6-board memory!)
  const boardBaseA = Math.max(intro * 0.22, tBoards);
  const bx0 = 112;
  const bw = 262;
  const gap = 25;
  const by = 602;
  const bh = 186;
  const boardColors = [P.cyan, P.green, P.gold, P.lightCyan, P.purple, P.coral];

  for (let i = 0; i < 6; i++) {
    const stagger = onAt(b, cueFrame(b, 'boards') + i * 10, 42);
    const a = Math.max(intro * 0.22, stagger * 0.94);
    if (a <= 0.005) continue;
    const x = bx0 + i * (bw + gap);
    const col = boardColors[i];

    // Luminous thin glowing perimeter (zero gray wireframe placeholder!)
    g.gradRect([x, by, bw, bh], col, P.bg, {
      dir: 'y',
      line: col,
      st: 1.7,
      a: a * 0.14,
      glow: 0,
      main: i === 0 || i === 5,
    });
    g.rect([x, by, bw, bh], col, 1.8, a * 0.86, i === 0 || i === 5, false, 8 * stagger);
    safeText(g, String(i + 1), x + 20, by + 22, 20, 'number', {
      color: col,
      a: a * 0.92,
      align: 'left',
      weight: 700,
    });

    // Live miniature mathematical diagram on each of the 6 boards
    const ix = x + 32;
    const iy = by + 44;
    const iw = bw - 64;
    const ih = bh - 74;
    if (i === 0) {
      drawMiniBoardCurve(g, ix, iy, iw, ih, (u) => 0.2 + 0.6 * u, P.gold, a * 0.45, 1.6, 0);
      drawMiniBoardCurve(g, ix, iy, iw, ih, (u) => 0.5 + 0.32 * Math.sin(u * 5.2), P.cyan, a * 0.95, 2.4, 6);
    } else if (i === 1) {
      drawMiniBoardCurve(g, ix, iy, iw, ih, (u) => Math.exp(-Math.pow((u - 0.5) * 3.8, 2)) * 0.85 + 0.08, P.green, a * 0.95, 2.4, 6);
    } else if (i === 2) {
      drawMiniNeuralGraph(g, ix + iw * 0.5, iy + ih * 0.5, iw * 0.8, ih * 0.78, {
        layers: [2, 3, 1],
        a: a * 0.92,
        color: P.gold,
        highlightColor: P.cyan,
        glow: 4,
      });
    } else if (i === 3) {
      drawMiniNeuralGraph(g, ix + iw * 0.5, iy + ih * 0.5, iw * 0.88, ih * 0.8, {
        layers: [2, 3, 3, 2],
        a: a * 0.92,
        color: P.lightCyan,
        highlightColor: P.gold,
        glow: 4,
      });
    } else if (i === 4) {
      // Residual + norm block sketch
      g.line([ix, iy + ih * 0.5, ix + iw, iy + ih * 0.5], P.purple, 2.0, a * 0.85, true);
      g.rect([ix + iw * 0.28, iy + ih * 0.28, iw * 0.44, ih * 0.44], P.purple, 1.8, a * 0.9);
      g.bezier([ix + iw * 0.12, iy + ih * 0.5], [ix + iw * 0.3, iy], [ix + iw * 0.7, iy], [ix + iw * 0.88, iy + ih * 0.5], P.gold, {
        st: 2.0,
        a: a * 0.9,
        arrow: true,
      });
    } else {
      drawMiniBoardCurve(g, ix, iy, iw, ih, (u) => 0.75 * Math.pow(u - 0.55, 2) + 0.16 + 0.14 * Math.sin(u * 8), P.coral, a * 0.95, 2.4, 6);
      g.line([ix + iw * 0.82, iy + ih * 0.35, ix + iw * 0.56, iy + ih * 0.72], P.gold, 2.0, a * 0.9, true);
    }

    // Subtle visual-memory connecting arc across adjacent whiteboards
    if (i < 5) {
      g.line([x + bw + 3, by + bh * 0.5, x + bw + gap - 3, by + bh * 0.5], P.gloss, 1.6, a * 0.55);
    }
  }

  safeText(g, 'Six Connected Whiteboards', 960, 828, 22, 'anchor', {
    color: P.gloss,
    a: boardBaseA * 0.9,
  });
}

// ===========================================================================
// s02 · linear_vs_nonlinear_params (2656f)
// Dual 3D cinema3d.ts stages: Linear Plane in theta vs Genuine Nonlinear in theta
// ===========================================================================
function linearVsNonlinearParams(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tHyp = on(b, 'hypothesis', 48);
  const tParam = on(b, 'paramVec', 64);
  const tInner = on(b, 'innerProd', 52);
  const tNonlin = on(b, 'nonlinear', 64);
  const tPhi = on(b, 'fixedPhi', 56);
  const tGen = on(b, 'genuine', 88);

  // Top Hero Formula (y = 98): strictly mutually exclusive phaseSwap!
  const swapT = onAt(b, cueFrame(b, 'innerProd') - 24, 52);
  const [compactA, expandedA] = phaseSwap(swapT);
  if (compactA > 0.005 && tHyp > 0.005) {
    g.tex(`h_{\\textcolor{${P.gold}}{\\theta}}(x) = \\textcolor{${P.gold}}{\\theta}^{\\top} \\textcolor{${P.cyan}}{x}, \\quad x, \\theta \\in \\mathbb{R}^d`,
      960,
      98,
      38,
      'formula',
      {color: P.white, a: tHyp * compactA, write: tHyp},
    );
  }
  if (expandedA > 0.005) {
    g.tex(`h_{\\textcolor{${P.gold}}{\\theta}}(x) = \\textcolor{${P.gold}}{\\theta}_1 x_1 + \\textcolor{${P.gold}}{\\theta}_2 x_2 + \\dots + \\textcolor{${P.gold}}{\\theta}_d x_d`,
      960,
      98,
      38,
      'formula',
      {color: P.white, a: expandedA, write: 1, glow: 8 * tGen},
    );
  }

  // --- LEFT 3D STAGE (cx = 505, cy = 485): Tilted 2D Linear Plane z = theta1*x1 + theta2*x2 ---
  const tiltProg = ease(clamp((b.frame - cueFrame(b, 'paramVec')) / 190));
  const th1 = mix(0.24, 0.56, tiltProg);
  const th2 = mix(-0.18, 0.38, tiltProg);
  const yawL = mix(-0.68, -0.52, ease(clamp((b.frame - 120) / 360)));

  const camL = makeCam3D({
    yaw: yawL,
    pitch: 0.44,
    dist: 6.0,
    cx: 505,
    cy: 454,
    scale: 740,
    target: [0, 0, 0.1],
  });

  drawGrid3D(g, camL, {
    xRange: [-1.4, 1.4],
    yRange: [-1.4, 1.4],
    z: -1.1,
    stepX: 0.7,
    stepY: 0.7,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.25,
    borderAlpha: intro * 0.52,
    main: true,
  });
  drawAxes3D(g, camL, {
    xRange: [-1.4, 1.4],
    yRange: [-1.4, 1.4],
    zRange: [-1.1, 1.2],
    origin: [-1.4, -1.4, -1.1],
    ticks: 4,
    color: P.gloss,
    a: intro * 0.78,
    main: true,
  });

  drawSurface3D(
    g,
    camL,
    (u, v) => linearPlaneZ(u, v, th1, th2),
    [-1.25, 1.25],
    [-1.25, 1.25],
    {
      nu: 14,
      nv: 14,
      color: P.cyan,
      color2: P.blue,
      wireColor: P.lightCyan,
      wireSt: 0.75,
      a: intro * 0.68,
      yMaxScreen: 840,
      main: true,
    },
  );

  // Golden parameter vector theta rotating the plane smoothly
  if (tParam > 0.01) {
    const pOrig = camL.project([0, 0, 0]);
    const pTip = camL.project([th1 * 1.65, th2 * 1.65, 0.85]);
    if (pOrig.visible && pTip.visible) {
      g.line([pOrig.x, pOrig.y, pTip.x, pTip.y], P.gold, 3.8, tParam * 0.96, true, true, false, 14);
      drawGlowDot(g, pTip.x, pTip.y, 6, P.gold, {a: tParam, glow: 12});
      g.tex(`\\textcolor{${P.gold}}{\\theta}`, pTip.x + 26, pTip.y - 12, 30, 'formula', {a: tParam});
    }
  }

  g.tex(`\\text{Linear in } \\textcolor{${P.gold}}{\\theta}`, 505, 818, 28, 'anchor', {
    color: P.lightCyan,
    a: intro * 0.95,
  });

  // Subtle vertical separator
  g.line([960, 178, 960, 825], P.axis, 1.4, Math.max(intro * 0.35, tNonlin * 0.6), false, false, true);

  // --- RIGHT 3D STAGE (cx = 1415, cy = 495): Fixed Feature Map phi(x) -> Genuine Nonlinear-in-theta ---
  const rightA = Math.max(intro * 0.24, tNonlin);
  const morphToTrue = ease(clamp((b.frame - cueFrame(b, 'genuine')) / 110));
  const yawR = mix(-0.74, -0.56, ease(clamp((b.frame - cueFrame(b, 'nonlinear')) / 280)));

  const camR = makeCam3D({
    yaw: yawR,
    pitch: 0.44,
    dist: 6.0,
    cx: 1415,
    cy: 454,
    scale: 740,
    target: [0, 0, 0.1],
  });

  drawGrid3D(g, camR, {
    xRange: [-1.4, 1.4],
    yRange: [-1.4, 1.4],
    z: -1.1,
    stepX: 0.7,
    stepY: 0.7,
    color: P.purple,
    borderColor: P.gold,
    a: rightA * 0.24,
    borderAlpha: rightA * 0.5,
    main: true,
  });
  drawAxes3D(g, camR, {
    xRange: [-1.4, 1.4],
    yRange: [-1.4, 1.4],
    zRange: [-1.1, 1.2],
    origin: [-1.4, -1.4, -1.1],
    ticks: 4,
    color: P.gloss,
    a: rightA * 0.76,
    main: true,
  });

  // Smooth crossfade from purple/blue fixed-phi surface to glowing gold/coral true-nonlinear surface
  const [phiColA, genColA] = crossfade(morphToTrue);
  if (phiColA > 0.01) {
    drawSurface3D(
      g,
      camR,
      (u, v) => nonlinearParamSurfaceZ(u, v, morphToTrue),
      [-1.25, 1.25],
      [-1.25, 1.25],
      {
        nu: 16,
        nv: 16,
        color: P.purple,
        color2: P.blue,
        wireColor: P.lightCyan,
        wireSt: 0.7,
        a: rightA * 0.66 * phiColA,
        yMaxScreen: 840,
        main: true,
      },
    );
  }
  if (genColA > 0.01) {
    drawSurface3D(
      g,
      camR,
      (u, v) => nonlinearParamSurfaceZ(u, v, morphToTrue),
      [-1.25, 1.25],
      [-1.25, 1.25],
      {
        nu: 16,
        nv: 16,
        color: P.gold,
        color2: P.coral,
        wireColor: P.gold,
        wireSt: 0.75,
        a: rightA * 0.74 * genColA,
        yMaxScreen: 840,
        main: true,
      },
    );
  }

  // Right sub-formula phaseSwap: theta^T phi(x) (still linear in theta!) -> Nonlinear in theta
  const rightSwap = onAt(b, cueFrame(b, 'genuine') - 18, 48);
  const [phiTagA, genTagA] = phaseSwap(rightSwap);
  if (tPhi > 0.01 && phiTagA > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{\\theta}^{\\top}\\phi(x) \\;\\text{(linear in }\\theta\\text{)}`, 1415, 206, 26, 'formula', {
      color: P.purple,
      a: tPhi * phiTagA * 0.94,
    });
  }
  if (genTagA > 0.005) {
    g.tex(`h_{\\textcolor{${P.gold}}{\\theta}}(x) \\;\\text{nonlinear in } \\textcolor{${P.gold}}{\\theta}`, 1415, 206, 28, 'formula', {
      color: P.gold,
      a: genTagA * 0.96,
    });
  }

  g.tex(`\\text{Nonlinear in } \\textcolor{${P.gold}}{\\theta}`, 1415, 818, 28, 'anchor', {
    color: P.gold,
    a: rightA * 0.95,
  });
}

// ===========================================================================
// s03 · feature_substitution_trap (2594f)
// Left: theta_j * x_j^2 collapses via z_j = x_j^2 straight into a linear line!
// Right: theta_j^2 * x_j^2 locks nonlinear in theta and refuses to straighten!
// ===========================================================================
function featureSubstitutionTrap(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const wExpr = on(b, 'modelExpr', 48);
  const tNo = on(b, 'focus', 42);
  const tSub = on(b, 'subZ', 78);
  const tUnch = on(b, 'unchanged', 48);
  const tContrast = on(b, 'contrast', 52);
  const tCannot = on(b, 'cannotReduce', 44);

  // --- LEFT ZONE (x: 110..905): Reducible Feature Map ---
  if (wExpr > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{\\theta}_1 \\textcolor{${P.cyan}}{x_1^2} + \\textcolor{${P.gold}}{\\theta}_2 \\textcolor{${P.cyan}}{x_2^2} + \\dots + \\textcolor{${P.gold}}{\\theta}_d \\textcolor{${P.cyan}}{x_d^2}`,
      505,
      118,
      32,
      'formula',
      {color: P.white, a: clamp(wExpr * 2), write: wExpr},
    );
  }

  // Substitution zoomRibbon collapsing x_j^2 -> z_j
  if (tSub > 0.01) {
    g.zoomRibbon([320, 690, 152], [395, 615, 224], P.gold, {
      fill2: P.cyan,
      line: P.gold,
      st: 1.8,
      a: tSub * 0.92,
      fillAlpha: 0.24,
      t: tSub,
      glow: 8,
      main: true,
    });
    g.tex(`\\textcolor{${P.green}}{z_j} = \\textcolor{${P.cyan}}{x_j^2} \\;\\Longrightarrow\\; \\textcolor{${P.gold}}{\\theta}^{\\top}\\textcolor{${P.green}}{z}`,
      505,
      276,
      32,
      'formula',
      {color: P.white, a: tSub * 0.96, glow: 8 * tUnch},
    );
  }

  // Left 2D Plot: parabola y = theta1 * x1^2 smoothly straightens into line y = theta1 * z1!
  const axL = createAxes2D({
    x0: 155,
    y0: 735,
    x1: 855,
    y1: 375,
    xRange: [0, 2.2],
    yRange: [0, 5.0],
  });
  drawAxes2D(g, axL, {
    a: intro * 0.88,
    xTicks: [0, 1, 2],
    yTicks: [0, 2, 4],
    gridAlpha: 0.14,
    main: true,
  });

  // Axis variable label smoothly phaseSwaps x_1 -> z_1
  const [xLblA, zLblA] = phaseSwap(tSub);
  if (xLblA > 0.01) {
    g.tex(`x_1`, 895, 735, 25, 'formula', {color: P.cyan, a: intro * xLblA});
  }
  if (zLblA > 0.01) {
    g.tex(`z_1`, 895, 735, 25, 'formula', {color: P.green, a: zLblA});
  }

  // Straightening morph: t=0 -> parabola 0.95*u^2; t=1 -> exact straight line 0.95*2.2*u!
  const straighten = ease(clamp((b.frame - cueFrame(b, 'subZ')) / 160));
  const [parabColA, lineColA] = crossfade(straighten);
  const leftFn = (u: number) => mix(0.95 * u * u, 0.95 * 2.2 * u, straighten);
  if (parabColA > 0.01) {
    drawCurve2D(g, axL, leftFn, {
      color: P.cyan,
      st: 3.8,
      a: intro * parabColA,
      t: ease(clamp((b.frame - 20) / 70)),
      glow: 12,
      main: true,
    });
  }
  if (lineColA > 0.01) {
    drawCurve2D(g, axL, leftFn, {
      color: P.green,
      st: 4.0,
      a: intro * lineColA,
      t: 1,
      glow: 14,
      main: true,
    });
  }
  // Track 5 sample points gliding smoothly onto the straight line
  const sampleUs = [0.35, 0.8, 1.25, 1.65, 2.02];
  for (const u of sampleUs) {
    const sy = leftFn(u);
    drawGlowDot(g, axL.px(u), axL.py(sy), 5.6, P.gold, {a: intro * 0.92, glow: 8});
  }

  // Verdict badge (minimal clean text, zero pill box!)
  if (tNo > 0.01 && tUnch < 0.98) {
    const [noA, okA] = phaseSwap(tUnch);
    if (noA > 0.01) {
      safeText(g, 'Still Linear in Parameters', 505, 408, 24, 'anchor', {
        color: P.gold,
        a: tNo * noA * 0.95,
        weight: 700,
      });
    }
    if (okA > 0.01) {
      safeText(g, 'Linear Algorithms Unchanged', 505, 408, 24, 'anchor', {
        color: P.green,
        a: okA * 0.96,
        weight: 700,
      });
    }
  } else if (tUnch >= 0.98) {
    safeText(g, 'Linear Algorithms Unchanged', 505, 408, 24, 'anchor', {
      color: P.green,
      a: 0.96,
      weight: 700,
    });
  }

  g.tex(`\\textcolor{${P.green}}{z_j = x_j^2}`, 505, 822, 28, 'anchor', {
    color: P.green,
    a: Math.max(intro * 0.4, tSub),
  });

  // Subtle vertical divider
  g.line([960, 95, 960, 825], P.axis, 1.4, Math.max(intro * 0.35, tContrast * 0.65), false, false, true);

  // --- RIGHT ZONE (x: 1015..1815): Irreducible Parameter Nonlinearity ---
  const rightA = Math.max(intro * 0.16, tContrast);
  const wRight = on(b, 'contrast', 48);
  if (wRight > 0.005) {
    g.tex(`\\textcolor{${P.coral}}{\\theta_1^2} x_1^2 + \\textcolor{${P.coral}}{\\theta_2^2} x_2^2 + \\dots + \\textcolor{${P.coral}}{\\theta_d^2} x_d^2`,
      1415,
      118,
      32,
      'formula',
      {color: P.white, a: clamp(wRight * 2), write: wRight},
    );
  }

  // Attempted substitution locked by theta_j^2
  const lockT = onAt(b, cueFrame(b, 'contrast') + 120, 64);
  if (lockT > 0.01) {
    g.zoomRibbon([1240, 1590, 152], [1310, 1520, 224], P.coral, {
      fill2: P.orange,
      line: P.coral,
      st: 1.8,
      a: lockT * 0.85,
      fillAlpha: 0.22,
      t: lockT,
      glow: 8,
      main: true,
    });
    g.tex(`\\sum_{j=1}^{d} \\textcolor{${P.coral}}{\\theta_j^2} \\, z_j \\quad \\neq \\quad \\theta^{\\top} z`,
      1415,
      276,
      32,
      'formula',
      {color: P.white, a: lockT * 0.96, glow: 10 * tCannot},
    );
  }

  // Right 2D Plot: h_theta as a function of theta_1 stays locked parabolic (refuses to straighten!)
  const axR = createAxes2D({
    x0: 1065,
    y0: 735,
    x1: 1765,
    y1: 375,
    xRange: [-2.2, 2.2],
    yRange: [0, 5.0],
  });
  drawAxes2D(g, axR, {
    a: rightA * 0.88,
    xTicks: [-2, -1, 0, 1, 2],
    yTicks: [0, 2, 4],
    gridAlpha: 0.14,
    main: true,
  });
  g.tex(`\\textcolor{${P.coral}}{\\theta_1}`, 1806, 735, 25, 'formula', {a: rightA * 0.94});

  // Dashed failed linear fit
  if (lockT > 0.05) {
    drawCurve2D(g, axR, (th) => 1.6 + 0.85 * th, {
      color: P.axis,
      st: 2.2,
      a: lockT * 0.65,
      dashed: true,
      glow: 0,
      main: false,
    });
  }
  // Irreducible coral parabola h(theta_1) = theta_1^2 * z_1
  drawCurve2D(g, axR, (th) => 0.98 * th * th, {
    color: P.coral,
    st: 4.0,
    a: rightA * 0.96,
    t: ease(clamp((b.frame - cueFrame(b, 'contrast')) / 72)),
    glow: 14 * Math.max(0.5, tCannot),
    main: true,
  });
  // Glowing coral lock ring around the vertex
  if (tCannot > 0.01) {
    drawRing(g, axR.px(0), axR.py(0.15), 24, P.coral, {st: 2.6, a: tCannot * 0.9, glow: 12});
    drawGlowDot(g, axR.px(-1.45), axR.py(0.98 * 1.45 * 1.45), 5.6, P.coral, {a: tCannot, glow: 10});
    drawGlowDot(g, axR.px(1.45), axR.py(0.98 * 1.45 * 1.45), 5.6, P.coral, {a: tCannot, glow: 10});
  }

  safeText(g, 'Irreducible Nonlinearity', 1415, 822, 26, 'anchor', {
    color: P.coral,
    a: rightA * 0.96,
    weight: 700,
  });
}

// ===========================================================================
// s04 · dataset_index_conventions (2654f)
// Clean luminous sample matrix lattice: superscript (i) column vs subscript j row
// ===========================================================================
function datasetIndexConventions(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const wData = on(b, 'dataset', 50);
  const tFocus = on(b, 'focus', 48);
  const tSupI = on(b, 'supI', 54);
  const tSubJ = on(b, 'subJ', 54);
  const tDrop = on(b, 'dropSup', 56);

  // Top Hero Equation (y = 104): dataset + input dimension
  if (wData > 0.005) {
    g.tex(`\\Big\\{\\big(x^{\\textcolor{${P.cyan}}{(i)}},\\, y^{\\textcolor{${P.cyan}}{(i)}}\\big)\\Big\\}_{i=1}^{n}, \\qquad x^{\\textcolor{${P.cyan}}{(i)}} \\in \\mathbb{R}^d`,
      960,
      104,
      38,
      'formula',
      {color: P.white, a: clamp(wData * 2), write: wData},
    );
  } else {
    g.tex(`h_\\theta(x)`, 960, 104, 38, 'formula', {
      color: P.lightCyan,
      a: intro * offAt(b, cueFrame(b, 'dataset') - 26, 24),
    });
  }

  // Luminous Matrix Lattice (n = 8 sample columns x d = 5 coordinates, ZERO gray table boxes!)
  const nCols = 8;
  const nRows = 5;
  const colFocus = 3; // 0-indexed => i = 4
  const rowFocus = 2; // 0-indexed => j = 3

  const gridX0 = 310;
  const gridDx = 122;
  const gridY0 = 268;
  const gridDy = 74;
  const matRight = gridX0 + (nCols - 1) * gridDx;
  const matBottom = gridY0 + (nRows - 1) * gridDy;

  // Crisp mathematical brackets framing the input vectors
  drawBracket(g, gridX0 - 46, gridY0 - 32, matBottom + 32, 'left', {
    color: P.gloss,
    st: 2.6,
    a: intro * 0.85,
    hook: 18,
    main: true,
  });
  drawBracket(g, matRight + 46, gridY0 - 32, matBottom + 32, 'right', {
    color: P.gloss,
    st: 2.6,
    a: intro * 0.85,
    hook: 18,
    main: true,
  });

  // Left vertical dimension scale d (R^d)
  if (tFocus > 0.01) {
    g.line([212, gridY0 - 16, 212, matBottom + 16], P.lightCyan, 2.0, tFocus * 0.78, false, true);
    g.line([204, gridY0 - 16, 220, gridY0 - 16], P.lightCyan, 2.0, tFocus * 0.78);
    g.line([204, matBottom + 16, 220, matBottom + 16], P.lightCyan, 2.0, tFocus * 0.78);
    g.tex(`\\mathbb{R}^d`, 158, (gridY0 + matBottom) * 0.5, 32, 'formula', {
      color: P.lightCyan,
      a: tFocus * 0.96,
    });
  }

  // Luminous cyan column beam for example (i)
  const focusCx = gridX0 + colFocus * gridDx;
  const focusRy = gridY0 + rowFocus * gridDy;
  if (tSupI > 0.01) {
    g.gradRect([focusCx - 38, gridY0 - 34, 76, matBottom - gridY0 + 196], P.cyan, P.blue, {
      dir: 'y',
      line: P.cyan,
      st: 1.8,
      a: tSupI * 0.24,
      glow: 10,
      main: true,
    });
    g.rect([focusCx - 38, gridY0 - 34, 76, matBottom - gridY0 + 196], P.cyan, 2.0, tSupI * 0.82, true, false, 10);
  }

  // Luminous golden row pulse beam for coordinate j
  if (tSubJ > 0.01) {
    g.gradRect([gridX0 - 32, focusRy - 24, matRight - gridX0 + 64, 48], P.gold, P.orange, {
      dir: 'x',
      line: P.gold,
      st: 1.6,
      a: tSubJ * 0.20,
      glow: 8,
      main: true,
    });
    g.rect([gridX0 - 32, focusRy - 24, matRight - gridX0 + 64, 48], P.gold, 1.8, tSubJ * 0.78, false, false, 8);
  }

  // Render n = 8 sample columns & paired y^(i) targets below
  for (let c = 0; c < nCols; c++) {
    const cx = gridX0 + c * gridDx;
    const isCol = c === colFocus;
    const colFade = onAt(b, 20 + c * 16, 36);
    const dimFactor = isCol ? 1 : mix(1, 0.45, Math.max(tSupI, tSubJ));

    // Subtle vertical vector axis
    g.line([cx, gridY0 - 10, cx, matBottom + 10], P.axis, 1.2, colFade * 0.35 * dimFactor);

    // Top column index label
    if (c === 0) g.tex(`x^{(1)}`, cx, gridY0 - 62, 22, 'formula', {color: P.gloss, a: colFade * dimFactor});
    else if (c === 1) g.tex(`x^{(2)}`, cx, gridY0 - 62, 22, 'formula', {color: P.gloss, a: colFade * dimFactor});
    else if (isCol) {
      g.tex(`x^{\\textcolor{${P.cyan}}{(i)}}`, cx, gridY0 - 62, 26, 'formula', {
        color: P.white,
        a: colFade * mix(0.75, 1.0, tSupI),
      });
    } else if (c === nCols - 1) {
      g.tex(`x^{(n)}`, cx, gridY0 - 62, 22, 'formula', {color: P.gloss, a: colFade * dimFactor});
    }

    // Coordinate dots
    for (let r = 0; r < nRows; r++) {
      const ry = gridY0 + r * gridDy;
      const isRow = r === rowFocus;
      const isHit = isCol && isRow;
      if (isHit && tSubJ > 0.01) {
        drawRing(g, cx, ry, 16, P.gold, {st: 2.6, a: tSubJ * 0.96, glow: 12});
        drawGlowDot(g, cx, ry, 8.2, P.white, {a: colFade, glow: 14, main: true});
      } else {
        const [baseA, hiA] = crossfade(isCol ? tSupI : isRow ? tSubJ : 0);
        const hiCol = isCol ? P.cyan : P.gold;
        if (baseA > 0.01) {
          drawGlowDot(g, cx, ry, 5.4, P.lightCyan, {a: colFade * dimFactor * baseA * 0.82, glow: 4});
        }
        if (hiA > 0.01) {
          drawGlowDot(g, cx, ry, 6.8, hiCol, {a: colFade * hiA * 0.96, glow: 10});
        }
      }
    }

    // Paired label target y^(i) floating below each input vector
    const yNodeY = matBottom + 94;
    g.line([cx, matBottom + 42, cx, yNodeY - 18], P.axis, 1.4, colFade * 0.45 * dimFactor, true, false, true);
    drawGlowDot(g, cx, yNodeY, isCol ? 7.6 : 6.0, isCol ? P.cyan : P.green, {
      a: colFade * mix(0.75, 1.0, isCol ? tSupI : 0) * dimFactor,
      glow: isCol ? 12 : 6,
      main: isCol,
    });
    if (isCol) {
      g.tex(`y^{\\textcolor{${P.cyan}}{(i)}}`, cx, yNodeY + 34, 24, 'formula', {
        color: P.white,
        a: colFade * Math.max(0.65, tSupI),
      });
    } else if (c === 0) {
      g.tex(`y^{(1)}`, cx, yNodeY + 34, 21, 'formula', {color: P.gloss, a: colFade * dimFactor * 0.85});
    } else if (c === nCols - 1) {
      g.tex(`y^{(n)}`, cx, yNodeY + 34, 21, 'formula', {color: P.gloss, a: colFade * dimFactor * 0.85});
    }
  }

  // Right Callout Stage (x: 1330..1820): Callouts for (i), j, and Generic (x, y)
  if (tSupI > 0.01) {
    g.bezier([focusCx + 36, gridY0 - 20], [1110, 210], [1265, 224], [1395, 274], P.cyan, {
      st: 2.4,
      a: tSupI * 0.88,
      t: tSupI,
      arrow: true,
      glow: 8,
    });
    g.tex(`x^{\\textcolor{${P.cyan}}{(i)}}`, 1565, 266, 40, 'formula', {color: P.white, a: tSupI});
    safeText(g, 'Example Index', 1565, 326, 24, 'anchor', {color: P.cyan, a: tSupI * 0.96, weight: 700});
  }

  if (tSubJ > 0.01) {
    g.bezier([matRight + 52, focusRy], [1285, focusRy + 18], [1345, 450], [1420, 456], P.gold, {
      st: 2.4,
      a: tSubJ * 0.9,
      t: tSubJ,
      arrow: true,
      glow: 8,
    });
    g.tex(`x_{\\textcolor{${P.gold}}{j}}^{\\textcolor{${P.cyan}}{(i)}}`, 1565, 456, 40, 'formula', {
      color: P.white,
      a: tSubJ,
    });
    safeText(g, 'Coordinate Index', 1565, 518, 24, 'anchor', {color: P.gold, a: tSubJ * 0.96, weight: 700});
  }

  // Bottom-right generic simplification: (x^(i), y^(i)) -> (x, y) via strict phaseSwap
  if (tDrop > 0.01) {
    const [fullPairA, simplePairA] = phaseSwap(tDrop);
    if (fullPairA > 0.01) {
      g.tex(`(x^{(i)},\\, y^{(i)})`, 1565, 675, 36, 'formula', {color: P.gloss, a: fullPairA});
    }
    if (simplePairA > 0.01) {
      g.tex(`(\\textcolor{${P.cyan}}{x},\\, \\textcolor{${P.green}}{y})`, 1565, 675, 40, 'formula', {
        color: P.white,
        a: simplePairA,
        glow: 10,
      });
      safeText(g, 'Generic Pair', 1565, 738, 23, 'anchor', {color: P.lightCyan, a: simplePairA * 0.92});
    }
  }
}

// ===========================================================================
// s05 · nonlinear_mse_and_gaussian (2608f)
// Left: Nonlinear curve + squared-error residual squares
// Right: Vertical Gaussian N(h_theta(x), sigma^2) bell density -> NLL bridge
// ===========================================================================
function nonlinearMseAndGaussian(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const wSq = on(b, 'sqErr', 52);
  const tAvg = on(b, 'avgCost', 48);
  const tMle = on(b, 'mle', 54);
  const tGauss = on(b, 'gaussian', 62);
  const tNll = on(b, 'nll', 54);

  // Top Hero Formulas (left & right clean non-overlapping slots at y = 96)
  if (wSq > 0.005) {
    g.tex(`J^{(i)}(\\theta) = \\frac{1}{2}\\big(\\textcolor{${P.cyan}}{h_\\theta(x^{(i)})} - \\textcolor{${P.white}}{y^{(i)}}\\big)^2`,
      540,
      96,
      34,
      'formula',
      {color: P.white, a: clamp(wSq * 2), write: wSq},
    );
  }
  if (tAvg > 0.005) {
    g.tex(`J(\\theta) = \\frac{1}{n}\\sum_{i=1}^{n} J^{(i)}(\\theta)`,
      1425,
      96,
      34,
      'formula',
      {color: P.gold, a: clamp(tAvg * 2), write: tAvg},
    );
  }

  // --- LEFT 2D STAGE (x: 112..910, y: 205..770): Nonlinear Curve & Geometric Residual Squares ---
  const axL = createAxes2D({
    x0: 148,
    y0: 745,
    x1: 885,
    y1: 225,
    xRange: [-2.0, 2.0],
    yRange: [0.0, 1.15],
  });
  drawAxes2D(g, axL, {
    a: intro * 0.88,
    xTicks: [-2, -1, 0, 1, 2],
    yTicks: [0, 0.5, 1.0],
    gridAlpha: 0.14,
    main: true,
  });
  g.tex(`x`, 922, 745, 24, 'formula', {color: P.gloss, a: intro * 0.9});
  g.tex(`y`, 148, 192, 24, 'formula', {color: P.gloss, a: intro * 0.9});

  // Smooth nonlinear hypothesis curve h_theta(x)
  drawCurve2D(g, axL, nonlinearTargetFn, {
    color: P.cyan,
    st: 3.8,
    a: intro * 0.96,
    t: ease(clamp((b.frame - 15) / 88)),
    glow: 12,
    main: true,
  });

  // Residual vertical segments & amber/gold squared-error areas!
  const focalIdx = 5; // (0.54, 0.90)
  for (let i = 0; i < REGRESSION_SAMPLES.length; i++) {
    const [sx, sy] = REGRESSION_SAMPLES[i];
    const predY = nonlinearTargetFn(sx);
    const px = axL.px(sx);
    const pyObs = axL.py(sy);
    const pyPred = axL.py(predY);
    const isFocal = i === focalIdx;

    const ptA = onAt(b, 48 + i * 18, 34);
    if (wSq > 0.01) {
      const side = Math.abs(pyObs - pyPred);
      const topY = Math.min(pyObs, pyPred);
      const sqW = side * wSq;
      const col = isFocal ? P.gold : P.orange;
      const fillA = isFocal ? 0.34 : 0.16;
      g.gradRect([px, topY, sqW, side], col, P.bg, {
        dir: 'x',
        line: col,
        st: isFocal ? 2.2 : 1.3,
        a: wSq * (isFocal ? 0.95 : 0.72) * fillA * 2.4,
        glow: isFocal ? 10 * Math.max(0.4, tNll) : 0,
        main: isFocal,
      });
      g.rect([px, topY, sqW, side], col, isFocal ? 2.2 : 1.3, wSq * (isFocal ? 0.95 : 0.65), isFocal, false, isFocal ? 8 : 0);
      g.line([px, pyPred, px, pyObs], col, isFocal ? 2.8 : 1.8, wSq * 0.92, false, false, false, isFocal ? 8 : 0);
    }
    drawGlowDot(g, px, pyObs, isFocal ? 6.8 : 5.2, isFocal ? P.gold : P.white, {
      a: ptA * 0.96,
      glow: isFocal ? 12 : 6,
      main: isFocal,
    });
    drawGlowDot(g, px, pyPred, 4.2, P.cyan, {a: ptA * 0.85, glow: 6});
  }

  safeText(g, 'Squared Error', 516, 822, 26, 'anchor', {
    color: P.gold,
    a: Math.max(intro * 0.65, wSq),
    weight: 700,
  });

  // Subtle vertical divider
  g.line([962, 185, 962, 825], P.axis, 1.4, Math.max(intro * 0.3, tMle * 0.62), false, false, true);

  // --- RIGHT 2D PROBABILISTIC STAGE (x: 1020..1825, y: 205..770): Vertical Gaussian Bell ---
  const rightA = Math.max(intro * 0.18, tMle);
  const axR = createAxes2D({
    x0: 1055,
    y0: 745,
    x1: 1800,
    y1: 245,
    xRange: [-0.4, 1.6],
    yRange: [0.0, 1.15],
  });
  drawAxes2D(g, axR, {
    a: rightA * 0.84,
    xTicks: [0, 0.5, 1.0, 1.5],
    yTicks: [0, 0.5, 1.0],
    gridAlpha: 0.12,
    main: true,
  });
  g.tex(`x`, 1836, 745, 24, 'formula', {color: P.gloss, a: rightA * 0.9});

  // Same nonlinear curve zoomed around focal x = 0.54
  drawCurve2D(g, axR, nonlinearTargetFn, {
    color: P.cyan,
    st: 3.6,
    a: rightA * 0.92,
    t: ease(clamp((b.frame - cueFrame(b, 'mle')) / 68)),
    glow: 10,
    main: true,
  });

  const fx = REGRESSION_SAMPLES[focalIdx][0]; // 0.54
  const fyObs = REGRESSION_SAMPLES[focalIdx][1]; // 0.90
  const fyMu = nonlinearTargetFn(fx);
  const fPx = axR.px(fx);
  const fPyMu = axR.py(fyMu);
  const fPyObs = axR.py(fyObs);

  // Vertical Gaussian bell curve N(h_theta(x), sigma^2) extending rightward along x from fPx
  if (tGauss > 0.01) {
    const sigma = 0.145;
    const bellScale = 108 * tGauss;
    const bellPts: Point[] = [];
    const fillPts: Point[] = [[fPx, axR.py(clamp(fyMu - 3.0 * sigma))]];
    const N = 64;
    for (let i = 0; i <= N; i++) {
      const yv = mix(fyMu - 3.0 * sigma, fyMu + 3.0 * sigma, i / N);
      const sy = axR.py(yv);
      if (sy < axR.y1 + 4 || sy > axR.y0 - 4) continue;
      const dx = gaussianPdf(yv, fyMu, sigma) * bellScale;
      bellPts.push([fPx + dx, sy]);
      fillPts.push([fPx + dx, sy]);
    }
    if (fillPts.length >= 3) {
      fillPts.push([fPx, fillPts[fillPts.length - 1][1]]);
      g.poly(fillPts, {
        fill: P.green,
        fill2: P.cyan,
        a: tGauss * 0.85,
        fillAlpha: 0.24,
        main: true,
      });
    }
    if (bellPts.length >= 2) {
      g.path(bellPts, P.green, 3.4, tGauss * 0.96, true, false, 12);
    }

    // Vertical baseline through x and horizontal mean dashed line
    g.line([fPx, axR.y0, fPx, axR.y1 + 26], P.green, 1.6, tGauss * 0.55, false, false, true);
    const dxMu = gaussianPdf(fyMu, fyMu, sigma) * bellScale;
    g.line([fPx, fPyMu, fPx + dxMu, fPyMu], P.lightCyan, 1.8, tGauss * 0.8, false, false, true);

    // Observed point y in the Gaussian tail & density drop line
    const dxObs = gaussianPdf(fyObs, fyMu, sigma) * bellScale;
    g.line([fPx, fPyObs, fPx + dxObs, fPyObs], P.gold, 2.6, tGauss * 0.94, false, false, false, 8);
    drawGlowDot(g, fPx, fPyMu, 5.5, P.cyan, {a: tGauss, glow: 8});
    drawGlowDot(g, fPx, fPyObs, 6.8, P.gold, {a: tGauss, glow: 12});
    drawGlowDot(g, fPx + dxObs, fPyObs, 5.2, P.green, {a: tGauss, glow: 10});

    g.tex(`\\mathcal{N}\\big(h_\\theta(x),\\, \\sigma^2\\big)`, 1585, 316, 26, 'formula', {
      color: P.green,
      a: tGauss * 0.95,
    });
  }

  // NLL equivalence formula & luminous golden connecting bridge to left squared-error square
  if (tNll > 0.01) {
    g.tex(`-\\log p(y \\mid x; \\theta) \\propto \\frac{1}{2\\sigma^2}\\big(h_\\theta(x) - y\\big)^2`,
      1430,
      192,
      25,
      'formula',
      {color: P.gold, a: tNll * 0.96, glow: 8},
    );
    const leftFocalX = axL.px(fx) + Math.abs(axL.py(fyObs) - axL.py(fyMu));
    const leftFocalY = (axL.py(fyObs) + axL.py(fyMu)) * 0.5;
    g.bezier(
      [fPx - 14, (fPyObs + fPyMu) * 0.5],
      [1110, 290],
      [880, 290],
      [leftFocalX + 12, leftFocalY],
      P.gold,
      {st: 2.6, a: tNll * 0.9, t: tNll, arrow: true, glow: 12, main: true},
    );
  }

  safeText(g, 'Gaussian NLL', 1428, 822, 26, 'anchor', {
    color: P.green,
    a: rightA * 0.95,
    weight: 700,
  });
}

// ===========================================================================
// s06 · binary_logits_to_probs (2659f)
// Horizontal pipeline: Unconstrained Real Logit -> Sigmoid Curve -> [0,1] Bar
// ===========================================================================
function binaryLogitsToProbs(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tLogit = on(b, 'logit', 48);
  const tSig = on(b, 'sigmoid', 56);
  const tValid = on(b, 'validProb', 50);
  const tNll = on(b, 'nll', 52);

  // Top Hero Equation (y = 96): strict phaseSwap from raw logit domain -> full sigmoid link!
  const swapSig = onAt(b, cueFrame(b, 'sigmoid') - 24, 52);
  const [logitEqA, sigEqA] = phaseSwap(swapSig);
  if (logitEqA > 0.005 && tLogit > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{\\bar{h}_\\theta(x)} \\in (-\\infty, +\\infty) \\quad \\text{(raw scalar logit)}`,
      960,
      96,
      36,
      'formula',
      {color: P.white, a: tLogit * logitEqA, write: tLogit},
    );
  }
  if (sigEqA > 0.005) {
    g.tex(`h_\\theta(x) = g\\big(\\textcolor{${P.gold}}{\\bar{h}_\\theta(x)}\\big) = \\frac{1}{1 + \\exp\\big(-\\textcolor{${P.gold}}{\\bar{h}_\\theta(x)}\\big)}`,
      960,
      96,
      36,
      'formula',
      {color: P.white, a: sigEqA, write: 1, glow: 6 * tValid},
    );
  }

  // Bounded smooth logit traversal: sweeps from -2.2 -> +1.65 -> settles cleanly at +1.35 (g = 0.794)!
  const sweep1 = ease(clamp((b.frame - 240) / 520));
  const sweep2 = ease(clamp((b.frame - cueFrame(b, 'sigmoid')) / 320));
  const zVal = mix(mix(-2.1, 1.65, sweep1), 1.35, sweep2);
  const pVal = sigmoid(zVal);

  // --- LEFT ZONE (x: 110..450): Vertical Unconstrained Real Number Line (-inf, +inf) ---
  const railX = 278;
  const railTop = 230;
  const railBot = 740;
  const zToRailY = (z: number) => mix(railBot, railTop, (z + 4.5) / 9.0);

  g.line([railX, railBot + 16, railX, railTop - 20], P.gloss, 2.6, intro * 0.9, true, true);
  g.line([railX, railTop, railX, railBot + 20], P.gloss, 2.6, intro * 0.9, true, false);
  const zTicks = [-4, -2, 0, 2, 4];
  for (const zt of zTicks) {
    const ty = zToRailY(zt);
    g.line([railX - 10, ty, railX + 10, ty], P.axis, 1.8, intro * 0.85);
    safeText(g, zt > 0 ? `+${zt}` : String(zt), railX - 24, ty, 20, 'number', {
      color: P.gloss,
      a: intro * 0.88,
      align: 'right',
    });
  }
  g.tex(`+\\infty`, railX + 26, railTop - 10, 22, 'formula', {color: P.gloss, a: intro * 0.82, align: 'left'});
  g.tex(`-\\infty`, railX + 26, railBot + 12, 22, 'formula', {color: P.gloss, a: intro * 0.82, align: 'left'});

  // Active golden logit marker on real number line
  const logitY = zToRailY(zVal);
  drawRing(g, railX, logitY, 15, P.gold, {st: 2.6, a: intro * 0.94, glow: 12});
  drawGlowDot(g, railX, logitY, 7.2, P.gold, {a: intro, glow: 14, main: true});
  g.tex(`\\textcolor{${P.gold}}{\\bar{h}_\\theta(x)}`, railX + 34, logitY - 22, 24, 'formula', {
    a: Math.max(intro * 0.72, tLogit),
    align: 'left',
  });
  safeText(g, zVal >= 0 ? `+${zVal.toFixed(2)}` : zVal.toFixed(2), railX + 34, logitY + 14, 22, 'number', {
    color: P.gold,
    a: intro * 0.94,
    align: 'left',
    weight: 700,
  });

  safeText(g, 'Logit', railX, 822, 26, 'anchor', {color: P.gold, a: intro * 0.95, weight: 700});

  // --- CENTER ZONE (x: 560..1340): Smooth Cyan Sigmoid Transfer Curve g(z) ---
  const axS = createAxes2D({
    x0: 590,
    y0: 682,
    x1: 1320,
    y1: 230,
    xRange: [-5.0, 5.0],
    yRange: [0.0, 1.05],
  });
  drawAxes2D(g, axS, {
    a: intro * 0.86,
    xTicks: [-4, -2, 0, 2, 4],
    yTicks: [0, 0.5, 1.0],
    gridAlpha: 0.14,
    main: true,
  });

  // Asymptote y = 1.0 and midpoint (0, 0.5)
  const yOne = axS.py(1.0);
  const yHalf = axS.py(0.5);
  g.line([axS.x0, yOne, axS.x1, yOne], P.green, 1.6, intro * 0.55, false, false, true);
  g.line([axS.px(0), axS.y0, axS.px(0), axS.y1], P.axis, 1.4, intro * 0.5, false, false, true);

  const sigDrawT = ease(clamp((b.frame - 30) / 84));
  drawCurve2D(g, axS, sigmoid, {
    color: P.cyan,
    st: 4.0,
    a: intro * 0.96,
    t: sigDrawT,
    glow: 14,
    main: true,
  });
  drawGlowDot(g, axS.px(0), yHalf, 5.2, P.lightCyan, {a: intro * sigDrawT, glow: 8});

  // Golden live probe on sigmoid curve at (zVal, pVal)
  const sigPtX = axS.px(zVal);
  const sigPtY = axS.py(pVal);
  drawProbe2D(g, axS, zVal, pVal, {
    a: Math.max(intro * 0.45, tSig),
    vProgress: Math.max(intro * 0.45, tSig),
    hProgress: tSig,
    color: P.gold,
    glow: 12,
  });

  // Connecting luminous flow beam from left logit rail -> sigmoid x-coordinate
  if (tLogit > 0.01) {
    g.bezier([railX + 18, logitY], [450, logitY], [510, sigPtY], [sigPtX - 16, sigPtY], P.gold, {
      st: 2.2,
      a: tLogit * 0.72,
      t: tLogit,
      dashed: true,
      arrow: true,
      glow: 8,
    });
  }

  // Compact NLL equation cleanly nested below x-axis with zero probe-line crossings!
  if (tNll > 0.01) {
    g.tex(`J(\\theta) = -y\\log h_\\theta(x) - (1-y)\\log\\big(1 - h_\\theta(x)\\big)`,
      955,
      766,
      24,
      'formula',
      {color: P.lightCyan, a: tNll * 0.95, glow: 6},
    );
  }

  safeText(g, 'Sigmoid Curve', 955, 828, 26, 'anchor', {
    color: P.cyan,
    a: Math.max(intro * 0.65, tSig),
    weight: 700,
  });

  // --- RIGHT ZONE (x: 1480..1780): Complementary [0, 1] Probability Bar ---
  const barA = Math.max(intro * 0.45, tSig * 0.85, tValid);
  const bx = 1545;
  const bw = 132;
  const barTop = axS.py(1.0);
  const barBot = axS.py(0.0);
  const barH = barBot - barTop;
  const splitY = mix(barBot, barTop, pVal);

  // Horizontal projection beam from sigmoid point -> probability bar split line
  if (tSig > 0.01) {
    g.bezier([sigPtX + 16, sigPtY], [1415, sigPtY], [1470, splitY], [bx - 12, splitY], P.green, {
      st: 2.4,
      a: tSig * 0.82,
      t: tSig,
      arrow: true,
      glow: 8,
      main: true,
    });
  }

  // Complementary green P(y=1) (bottom) and coral P(y=0) (top)
  const hPos = Math.max(2, barBot - splitY);
  const hNeg = Math.max(2, splitY - barTop);
  g.gradRect([bx, splitY, bw, hPos], P.green, P.cyan, {
    dir: 'y',
    line: P.green,
    st: 2.0,
    a: barA * 0.9,
    glow: 10 * tValid,
    main: true,
  });
  g.gradRect([bx, barTop, bw, hNeg], P.coral, P.orange, {
    dir: 'y',
    line: P.coral,
    st: 1.8,
    a: barA * 0.72,
    glow: 0,
    main: true,
  });
  g.rect([bx, barTop, bw, barH], P.white, 2.0, barA * 0.88, true);

  // Clean readouts next to probability segments
  safeText(g, '1.0', bx - 16, barTop, 20, 'number', {color: P.gloss, a: barA * 0.85, align: 'right'});
  safeText(g, '0.0', bx - 16, barBot, 20, 'number', {color: P.gloss, a: barA * 0.85, align: 'right'});

  g.tex(`\\textcolor{${P.green}}{P(y=1)}`, bx + bw + 20, (splitY + barBot) * 0.5 - 16, 22, 'formula', {
    a: barA * 0.96,
    align: 'left',
  });
  safeText(g, pVal.toFixed(2), bx + bw + 20, (splitY + barBot) * 0.5 + 18, 24, 'number', {
    color: P.green,
    a: barA * 0.96,
    align: 'left',
    weight: 700,
  });

  g.tex(`\\textcolor{${P.coral}}{P(y=0)}`, bx + bw + 20, (barTop + splitY) * 0.5 - 16, 22, 'formula', {
    a: barA * 0.9,
    align: 'left',
  });
  safeText(g, (1 - pVal).toFixed(2), bx + bw + 20, (barTop + splitY) * 0.5 + 18, 24, 'number', {
    color: P.coral,
    a: barA * 0.9,
    align: 'left',
    weight: 700,
  });

  safeText(g, 'Sigmoid Probability', bx + bw * 0.5, 822, 26, 'anchor', {
    color: P.green,
    a: barA * 0.95,
    weight: 700,
  });
}

// ===========================================================================
// s07 · multiclass_logits_softmax (2429f)
// Signed k=5 logits in R^k -> exp/norm ribbon -> Positive probs -> 3D Simplex
// ===========================================================================
function multiclassLogitsSoftmax(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tLogit = on(b, 'logitVec', 48);
  const tConv = on(b, 'convert', 60);
  const tSoft = on(b, 'softmax', 54);
  const wProb = on(b, 'probFormula', 52);

  // Top Hero Equation (y = 100): strict phaseSwap from R^k logit vector -> Softmax formula!
  const swapProb = onAt(b, cueFrame(b, 'probFormula') - 24, 52);
  const [vecEqA, softEqA] = phaseSwap(swapProb);
  if (vecEqA > 0.005 && tLogit > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{\\bar{h}_\\theta(x)} \\in \\mathbb{R}^k \\quad (k = 5 \\text{ class logits})`,
      960,
      100,
      36,
      'formula',
      {color: P.white, a: tLogit * vecEqA, write: tLogit},
    );
  }
  if (softEqA > 0.005 && wProb > 0.005) {
    g.tex(`P(y = j \\mid x; \\theta) = \\frac{\\exp\\big(\\textcolor{${P.gold}}{\\bar{h}_\\theta(x)_j}\\big)}{\\sum_{s=1}^{k} \\exp\\big(\\textcolor{${P.gold}}{\\bar{h}_\\theta(x)_s}\\big)}`,
      960,
      100,
      38,
      'formula',
      {color: P.white, a: softEqA, write: wProb, glow: 6},
    );
  }

  // --- STAGE 1 (Left, x: 105..575): Signed k = 5 Real Logit Bars ---
  const zeroY = 530;
  const barScale = 96;
  const barW = 62;
  const barGap = 24;
  const startX = 128;

  // Horizontal zero axis
  g.line([startX - 24, zeroY, startX + 5 * (barW + barGap) - 6, zeroY], P.gloss, 2.2, intro * 0.9, true, true);
  safeText(g, '0', startX - 38, zeroY, 20, 'number', {color: P.gloss, a: intro * 0.85, align: 'right'});

  for (let j = 0; j < MULTICLASS_LOGITS.length; j++) {
    const val = MULTICLASS_LOGITS[j];
    const barEnter = onAt(b, 40 + j * 22, 42);
    const h = Math.abs(val) * barScale * barEnter;
    const x = startX + j * (barW + barGap);
    const isPos = val >= 0;
    const y = isPos ? zeroY - h : zeroY;
    const col1 = isPos ? P.gold : P.coral;
    const col2 = isPos ? P.orange : P.purple;

    g.gradRect([x, y, barW, Math.max(2, h)], col1, col2, {
      dir: 'y',
      line: col1,
      st: 1.8,
      a: barEnter * 0.9,
      glow: j === 0 ? 10 : 0,
      main: true,
    });
    // Value readout cleanly above positive bars or below negative bars
    const lblY = isPos ? y - 22 : y + h + 22;
    safeText(g, val > 0 ? `+${val.toFixed(1)}` : val.toFixed(1), x + barW * 0.5, lblY, 20, 'number', {
      color: col1,
      a: barEnter * 0.95,
      weight: 700,
    });
    // Class index cleanly tucked at y = 735
    safeText(g, String(j + 1), x + barW * 0.5, 735, 20, 'number', {
      color: P.gloss,
      a: intro * 0.78,
    });
  }
  g.tex(`\\text{Logits } \\textcolor{${P.gold}}{\\mathbb{R}^k}`, 340, 822, 26, 'anchor', {
    color: P.gold,
    a: intro * 0.95,
  });

  // --- STAGE 2 (Center Bridge, x: 585..820): Exp & Normalization Ribbon ---
  const bridgeA = Math.max(intro * 0.25, tConv);
  if (bridgeA > 0.01) {
    g.zoomRibbon([572, 622, 340], [826, 868, 390], P.gold, {
      fill2: P.cyan,
      line: P.cyan,
      st: 1.6,
      a: bridgeA * 0.65,
      fillAlpha: 0.22,
      t: bridgeA,
      glow: 8,
    });
    g.zoomRibbon([572, 622, 640], [826, 868, 680], P.coral, {
      fill2: P.green,
      line: P.green,
      st: 1.6,
      a: bridgeA * 0.65,
      fillAlpha: 0.22,
      t: bridgeA,
      glow: 8,
    });
    g.tex(`\\exp(\\cdot)`, 712, 466, 26, 'formula', {color: P.gold, a: bridgeA * 0.95});
    g.tex(`\\div \\sum e^{\\bar{h}_s}`, 712, 540, 24, 'formula', {color: P.lightCyan, a: Math.max(bridgeA * 0.5, tSoft) * 0.95});
  }

  // --- STAGE 3 (Right-Center, x: 865..1310): Strictly Positive Probability Bars (sum = 1.0) ---
  const probA = Math.max(intro * 0.24, tConv * 0.7, tSoft);
  const pBaseY = 695;
  const pScale = 440;
  const pBarW = 58;
  const pGap = 22;
  const pStartX = 880;

  g.line([pStartX - 18, pBaseY, pStartX + 5 * (pBarW + pGap) - 4, pBaseY], P.gloss, 2.2, probA * 0.9, true, true);
  for (let j = 0; j < MULTICLASS_PROBS.length; j++) {
    const pv = MULTICLASS_PROBS[j];
    const h = Math.max(6, pv * pScale * probA);
    const x = pStartX + j * (pBarW + pGap);
    const y = pBaseY - h;
    g.gradRect([x, y, pBarW, h], P.green, P.cyan, {
      dir: 'y',
      line: P.lightCyan,
      st: 1.8,
      a: probA * 0.92,
      glow: j === 0 ? 12 : 4,
      main: true,
    });
    safeText(g, pv.toFixed(2), x + pBarW * 0.5, y - 22, 20, 'number', {
      color: P.lightCyan,
      a: probA * 0.96,
      weight: 700,
    });
    safeText(g, String(j + 1), x + pBarW * 0.5, 735, 20, 'number', {
      color: P.gloss,
      a: probA * 0.82,
    });
  }
  if (tSoft > 0.05) {
    g.tex(`\\sum_{j=1}^{5} P_j = 1.00`, 1090, 294, 26, 'formula', {
      color: P.green,
      a: tSoft * 0.96,
      glow: 8,
    });
  }

  // --- STAGE 4 (Far-Right, x: 1365..1835): cinema3d.ts 3D Probability Simplex Delta^2 ---
  const simpA = Math.max(intro * 0.22, tSoft);
  const camS = makeCam3D({
    yaw: mix(-0.88, -0.72, ease(clamp((b.frame - cueFrame(b, 'convert')) / 360))),
    pitch: 0.42,
    dist: 4.5,
    cx: 1605,
    cy: 525,
    scale: 880,
    target: [0.32, 0.32, 0.26],
  });

  drawAxes3D(g, camS, {
    xRange: [0, 1.25],
    yRange: [0, 1.25],
    zRange: [0, 1.25],
    origin: [0, 0, 0],
    ticks: 3,
    color: P.gloss,
    a: simpA * 0.85,
    main: true,
  });

  // Probability simplex triangle vertices e1=(1,0,0), e2=(0,1,0), e3=(0,0,1)
  const v1 = camS.project([1, 0, 0]);
  const v2 = camS.project([0, 1, 0]);
  const v3 = camS.project([0, 0, 1]);
  if (v1.visible && v2.visible && v3.visible) {
    g.poly(
      [
        [v1.x, v1.y],
        [v2.x, v2.y],
        [v3.x, v3.y],
      ],
      {
        fill: P.cyan,
        fill2: P.green,
        line: P.lightCyan,
        st: 2.4,
        a: simpA * 0.92,
        fillAlpha: 0.28,
        glow: 10,
        main: true,
      },
    );
    // Vertex labels
    g.tex(`e_1`, v1.x + 18, v1.y + 16, 22, 'formula', {color: P.lightCyan, a: simpA * 0.9});
    g.tex(`e_2`, v2.x - 18, v2.y + 18, 22, 'formula', {color: P.lightCyan, a: simpA * 0.9});
    g.tex(`e_3`, v3.x + 22, v3.y - 16, 22, 'formula', {color: P.lightCyan, a: simpA * 0.9, align: 'left'});

    // Projected softmax point landing squarely on the simplex face!
    const pTrip: Vec3 = [0.64, 0.21, 0.15];
    const pProj = camS.project(pTrip);
    const pOrigin = camS.project([0, 0, 0]);
    if (pProj.visible && pOrigin.visible) {
      g.line([pOrigin.x, pOrigin.y, pProj.x, pProj.y], P.gold, 2.4, simpA * 0.85, true, false, true, 8);
      drawRing(g, pProj.x, pProj.y, 14, P.gold, {st: 2.4, a: simpA * 0.94, glow: 10});
      drawGlowDot(g, pProj.x, pProj.y, 6.8, P.gold, {a: simpA, glow: 14, main: true});
    }
  }

  safeText(g, 'Softmax Simplex', 1605, 822, 26, 'anchor', {
    color: P.lightCyan,
    a: simpA * 0.95,
    weight: 700,
  });
}

// ===========================================================================
// s08 · cross_entropy_nll_plate (2940f)
// 300gsm ARCHIVAL COTTON-PAPER DERIVATION PLATE #1 (100% Pure English, PAPER_INK)
// ===========================================================================
function crossEntropyNllPlate(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tUni = on(b, 'unified', 48);
  const tRow2 = onAt(b, cueFrame(b, 'unified') + 48, 48);
  const tMulti = on(b, 'multiClass', 52);
  const wHero = on(b, 'focus', 52);
  const tTorch = on(b, 'pytorch', 48);
  const tExp = on(b, 'expFamily', 52);

  // Tactile physical cotton sheet settle over first 48f, then 100% locked identity (maxDelta === 0!)
  const settle = ease(clamp(b.frame / 48));
  if (settle < 0.9999) {
    g.camera(mix(1.014, 1.0, settle), 0, mix(-8, 0, settle), [960, 468]);
  }

  // 300gsm Arches archival cotton rag sheet (x: 130..1790, y: 88..848, strictly y <= 875!)
  const px = 130;
  const py = 88;
  const pw = 1660;
  const ph = 760;
  g.paper([px, py, pw, ph], intro, 22908);

  const ink = PAPER_INK.carbon;
  const sepia = PAPER_INK.sepia;
  const ruleInk = PAPER_INK.faintRule;
  const colReg = PAPER_INK.prussian;
  const colBin = PAPER_INK.emerald;
  const colCe = PAPER_INK.ochre;
  const colPt = PAPER_INK.vermilion;

  // --- Archival Masthead & Hand-Ruled Double Booktabs Rule ---
  safeText(g, 'Unified Negative Log-Likelihood', 960, 134, 30, 'anchor', {
    color: ink,
    a: intro * 0.96,
    weight: 700,
  });
  g.booktabsRule(206, 1714, 168, ruleInk, {
    a: intro * 0.86,
    t: ease(clamp(b.frame / 48)),
    double: true,
    seed: 801,
  });

  // --- ROW 1 (y = 236): Regression · Gaussian MSE (Eq. 7.1) ---
  const r1A = Math.max(intro * 0.72, tUni);
  const r1Y = 236;
  g.watercolor([214, r1Y - 28, 7, 56], colReg, {a: r1A * 0.92, t: r1A, style: 'bar', seed: 809, pooling: 0.85});
  safeText(g, 'Regression · MSE', 240, r1Y - 12, 23, 'anchor', {
    color: colReg,
    a: r1A * 0.96,
    align: 'left',
    weight: 700,
  });
  safeText(g, 'Eq. 7.1 · Gaussian Noise', 240, r1Y + 18, 19, 'source', {
    color: sepia,
    a: r1A * 0.88,
    align: 'left',
  });
  g.tex(`J^{(i)}(\\theta) = \\frac{1}{2}\\big(\\textcolor{${colReg}}{h_\\theta(x^{(i)})} - y^{(i)}\\big)^2`,
    635,
    r1Y,
    30,
    'formula',
    {color: ink, a: r1A * 0.96, align: 'left', ink: 'fountain'},
  );
  g.booktabsRule(206, 1714, 300, ruleInk, {
    a: intro * 0.52,
    t: ease(clamp((b.frame - 18) / 52)),
    double: false,
    seed: 811,
  });

  // --- ROW 2 (y = 368): Binary Classification · Logistic NLL (Eq. 7.4) ---
  const r2A = Math.max(intro * 0.56, tRow2);
  const r2Y = 368;
  g.watercolor([214, r2Y - 28, 7, 56], colBin, {a: r2A * 0.92, t: r2A, style: 'bar', seed: 821, pooling: 0.85});
  safeText(g, 'Binary · Logistic NLL', 240, r2Y - 12, 23, 'anchor', {
    color: colBin,
    a: r2A * 0.96,
    align: 'left',
    weight: 700,
  });
  safeText(g, 'Eq. 7.4 · Bernoulli', 240, r2Y + 18, 19, 'source', {
    color: sepia,
    a: r2A * 0.88,
    align: 'left',
  });
  g.tex(`J^{(i)}(\\theta) = -y^{(i)}\\log \\textcolor{${colBin}}{h_\\theta(x^{(i)})} - (1-y^{(i)})\\log\\big(1 - \\textcolor{${colBin}}{h_\\theta(x^{(i)})}\\big)`,
    635,
    r2Y,
    27,
    'formula',
    {color: ink, a: r2A * 0.96, align: 'left', ink: 'fountain'},
  );
  g.booktabsRule(206, 1714, 434, ruleInk, {
    a: intro * 0.58,
    t: ease(clamp((b.frame - 28) / 52)),
    double: false,
    seed: 823,
  });

  // --- ROW 3 HERO BAND (y = 538): Multi-Class Cross-Entropy (Eqs. 7.6-7.7) ---
  const r3A = Math.max(intro * 0.34, tMulti);
  const r3Y = 532;
  g.watercolor([214, r3Y - 46, 7, 92], colCe, {a: r3A * 0.95, t: r3A, style: 'bar', seed: 827, pooling: 0.9});
  safeText(g, 'Multi-Class · Cross-Entropy', 240, r3Y - 16, 23, 'anchor', {
    color: colCe,
    a: r3A * 0.96,
    align: 'left',
    weight: 700,
  });
  safeText(g, 'Eqs. 7.6-7.7 · Softmax', 240, r3Y + 16, 19, 'source', {
    color: sepia,
    a: r3A * 0.88,
    align: 'left',
  });

  // Warm translucent ochre/gold watercolor highlighter wash tightly hugging the measured hero equation
  const heroCeTex = `J^{(i)}(\\theta) = -\\log\\frac{\\exp\\big(\\textcolor{${colCe}}{\\bar{h}_\\theta(x^{(i)})_{y^{(i)}}}\\big)}{\\sum_{s=1}^{k} \\exp\\big(\\bar{h}_\\theta(x^{(i)})_s\\big)} = \\ell_{\\mathrm{ce}}\\big(\\bar{h}_\\theta(x^{(i)}),\\, y^{(i)}\\big)`;
  const heroCeM = measureTex(heroCeTex, 29);
  if (wHero > 0.45) {
    const washP = ease((wHero - 0.45) / 0.55);
    g.watercolor([615, r3Y - 56, heroCeM.width + 46, 114], PAPER_INK.goldWash, {
      a: 0.34,
      t: washP,
      style: 'wash',
      seed: 829,
      pooling: 0.85,
    });
  }
  if (wHero > 0.005) {
    g.tex(heroCeTex,
      635,
      r3Y,
      29,
      'formula',
      {color: ink, a: clamp(wHero * 2.2), align: 'left', write: wHero, ink: 'fountain'},
    );
  }

  // Vermilion PyTorch CrossEntropyLoss marginal fountain-pen callout anchored right beneath \ell_ce!
  if (tTorch > 0.01) {
    const ceAnchorX = 635 + heroCeM.width - 78;
    g.inkBezier([ceAnchorX, 574], [ceAnchorX - 18, 610], [ceAnchorX - 46, 622], [1165, 630], colPt, {
      st: 2.2,
      a: tTorch * 0.9,
      t: tTorch,
      arrow: true,
      seed: 839,
      wobble: 0.75,
      wetTip: true,
    });
    g.watercolor([685, 610, 466, 40], PAPER_INK.vermilionWash, {
      a: tTorch * 0.22,
      t: tTorch,
      style: 'wash',
      seed: 853,
      pooling: 0.7,
    });
    safeText(g, 'PyTorch: CrossEntropyLoss(logits, y)', 918, 630, 20, 'anchor', {
      color: colPt,
      a: tTorch * 0.96,
      font: 'mono',
      weight: 700,
    });
  }

  // Bottom booktabs rule separating Exponential Family unification footer
  g.booktabsRule(206, 1714, 678, ruleInk, {
    a: intro * 0.72,
    t: ease(clamp((b.frame - 36) / 52)),
    double: false,
    seed: 857,
  });

  // --- BOTTOM FOOTER (y = 738): Exponential Family Unification eta = h_bar_theta(x) ---
  const expA = Math.max(intro * 0.24, tExp);
  if (expA > 0.01) {
    const expTex = `\\text{Exponential Family:} \\qquad \\textcolor{${colReg}}{\\eta} = \\textcolor{${colReg}}{\\bar{h}_\\theta(x)}`;
    const expM = measureTex(expTex, 29);
    g.watercolor([960 - expM.width * 0.5 - 24, 710, expM.width + 48, 56], PAPER_INK.prussianWash, {
      a: expA * 0.26,
      t: expA,
      style: 'wash',
      seed: 859,
      pooling: 0.8,
    });
    g.tex(expTex, 960, 738, 29, 'formula', {
      color: ink,
      a: expA * 0.96,
      ink: 'fountain',
    });
  }

  // Archival Bottom-Right Scholarly Citation (y = 816, strictly <= 848)
  safeText(g, 'Ma & Ng, CS229 Notes, Ch. 7.1, pp. 81-82', 1714, 816, 18, 'source', {
    color: sepia,
    a: intro * 0.88,
    align: 'right',
  });
}

// ===========================================================================
// s09 · why_called_cross_entropy (2678f)
// Left: Information-theoretic Cross-Entropy H(P*, P_theta) paired bars + coupling arcs
// Right: Integer index y = 3 vs One-Hot [0, 0, 1, 0, 0] inner product equivalence
// ===========================================================================
function whyCalledCrossEntropy(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const wExp = on(b, 'expectation', 52);
  const tFocus = on(b, 'focus', 52);
  const tSec = on(b, 'secondQ', 50);
  const tDisc = on(b, 'discrete', 52);
  const tOneHot = on(b, 'oneHot', 56);

  // --- LEFT HALF (x: 96..920): Cross-Entropy Between True P* and Model P_theta ---
  if (wExp > 0.005) {
    g.tex(`H(\\textcolor{${P.green}}{P^*},\\, \\textcolor{${P.cyan}}{P_\\theta}) = -\\sum_{y=1}^{k} \\textcolor{${P.green}}{P^*(y)} \\log \\textcolor{${P.cyan}}{P_\\theta(y)}`,
      512,
      118,
      32,
      'formula',
      {color: P.white, a: clamp(wExp * 2), write: wExp, glow: 6 * tFocus},
    );
  } else {
    g.tex(`\\ell_{\\mathrm{ce}}\\big(\\bar{h}_\\theta(x),\\, y\\big)`, 512, 118, 32, 'formula', {
      color: P.lightCyan,
      a: intro * offAt(b, cueFrame(b, 'expectation') - 26, 24),
    });
  }

  // Legend (clean minimal math symbols, zero legend box!)
  g.dot(230, 206, 7, P.green, intro * 0.95, false, 8);
  g.tex(`\\textcolor{${P.green}}{P^*(y)} \\;\\text{(true)}`, 250, 206, 22, 'formula', {
    color: P.gloss,
    a: intro * 0.92,
    align: 'left',
  });
  g.dot(555, 206, 7, P.cyan, intro * 0.95, false, 8);
  g.tex(`\\textcolor{${P.cyan}}{P_\\theta(y)} \\;\\text{(model)}`, 575, 206, 22, 'formula', {
    color: P.gloss,
    a: intro * 0.92,
    align: 'left',
  });

  // Paired grouped bars for y = 1..5
  const baseY = 720;
  const barScale = 640;
  const grpX0 = 172;
  const grpStep = 148;
  const bw = 44;

  g.line([126, baseY, 892, baseY], P.gloss, 2.2, intro * 0.9, true, true);
  for (let i = 0; i < 5; i++) {
    const pStar = TRUE_DIST_PSTAR[i];
    const pMod = MODEL_DIST_PTHETA[i];
    const gx = grpX0 + i * grpStep;
    const enter = onAt(b, 30 + i * 20, 44);

    const hS = Math.max(8, pStar * barScale * enter);
    const hM = Math.max(8, pMod * barScale * enter);
    const yS = baseY - hS;
    const yM = baseY - hM;

    g.gradRect([gx, yS, bw, hS], P.green, P.cyan, {
      dir: 'y',
      line: P.green,
      st: 1.8,
      a: enter * 0.92,
      glow: i === 2 ? 12 : 4,
      main: true,
    });
    g.gradRect([gx + bw + 8, yM, bw, hM], P.cyan, P.blue, {
      dir: 'y',
      line: P.lightCyan,
      st: 1.8,
      a: enter * 0.9,
      glow: i === 2 ? 10 : 4,
      main: true,
    });

    safeText(g, `y=${i + 1}`, gx + bw + 4, 754, 20, 'number', {
      color: i === 2 ? P.gold : P.gloss,
      a: intro * 0.88,
      weight: i === 2 ? 700 : 400,
    });

    // Golden coupling arc aligning bar tops P*(y) <-> P_theta(y) when information-theoretic cross-entropy hits!
    if (tFocus > 0.01) {
      const topCx1 = gx + bw * 0.5;
      const topCx2 = gx + bw + 8 + bw * 0.5;
      const archY = Math.min(yS, yM) - 34;
      g.bezier([topCx1, yS - 6], [topCx1, archY], [topCx2, archY], [topCx2, yM - 6], P.gold, {
        st: 2.2,
        a: tFocus * (i === 2 ? 0.96 : 0.72),
        t: tFocus,
        glow: i === 2 ? 10 : 4,
      });
    }
  }

  safeText(g, 'Cross-Entropy', 512, 822, 26, 'anchor', {
    color: P.green,
    a: intro * 0.95,
    weight: 700,
  });

  // Vertical divider
  g.line([960, 96, 960, 825], P.axis, 1.4, Math.max(intro * 0.35, tSec * 0.65), false, false, true);

  // --- RIGHT HALF (x: 1005..1835): Integer Index y = 3 vs One-Hot Inner Product ---
  const rightA = Math.max(intro * 0.18, tSec);
  const vecX0 = 1130;
  const cellW = 116;
  const cellH = 66;
  const hitIdx = 2; // 0-based => class y = 3 (value +2.7)

  // UPPER LANE (y = 320): Discrete Integer Index y = 3 directly indexing h_bar_theta(x)_y
  const lane1Y = 320;
  g.tex(`\\bar{h}_\\theta(x)`, 1052, lane1Y, 26, 'formula', {color: P.lightCyan, a: rightA * 0.92});
  drawBracket(g, vecX0 - 16, lane1Y - cellH * 0.5 - 6, lane1Y + cellH * 0.5 + 6, 'left', {
    color: P.gloss,
    st: 2.4,
    a: rightA * 0.88,
    hook: 12,
    main: true,
  });
  drawBracket(g, vecX0 + 5 * cellW + 16, lane1Y - cellH * 0.5 - 6, lane1Y + cellH * 0.5 + 6, 'right', {
    color: P.gloss,
    st: 2.4,
    a: rightA * 0.88,
    hook: 12,
    main: true,
  });

  for (let i = 0; i < 5; i++) {
    const cx = vecX0 + i * cellW;
    const isHit = i === hitIdx;
    const [dimA, hiA] = crossfade(isHit ? tDisc : 0);
    if (dimA > 0.01) {
      g.rect([cx + 4, lane1Y - cellH * 0.5, cellW - 8, cellH], P.blue, 1.6, rightA * dimA * 0.68);
    }
    if (hiA > 0.01) {
      g.gradRect([cx + 4, lane1Y - cellH * 0.5, cellW - 8, cellH], P.gold, P.orange, {
        dir: 'y',
        line: P.gold,
        st: 2.4,
        a: rightA * hiA * 0.34,
        glow: 12,
        main: true,
      });
      g.rect([cx + 4, lane1Y - cellH * 0.5, cellW - 8, cellH], P.gold, 2.6, rightA * hiA * 0.96, true, false, 12);
    }
    const v = INDEX_DEMO_LOGITS[i];
    safeText(g, v > 0 ? `+${v.toFixed(1)}` : v.toFixed(1), cx + cellW * 0.5, lane1Y, 23, 'number', {
      color: isHit ? P.white : P.gloss,
      a: rightA * (isHit ? 1.0 : 0.78),
      weight: isHit ? 700 : 400,
    });
    safeText(g, String(i + 1), cx + cellW * 0.5, lane1Y + 52, 20, 'number', {
      color: isHit ? P.gold : P.axis,
      a: rightA * 0.85,
    });
  }

  // Golden direct index pointer striking cell #3
  if (tDisc > 0.01) {
    const hitCx = vecX0 + hitIdx * cellW + cellW * 0.5;
    g.tex(`\\textcolor{${P.gold}}{y = 3} \\;\\text{(integer index)}`, hitCx, 182, 26, 'formula', {
      color: P.white,
      a: tDisc * 0.96,
    });
    g.line([hitCx, 212, hitCx, lane1Y - cellH * 0.5 - 12], P.gold, 3.0, tDisc * 0.95, true, true, false, 10);
  }

  // LOWER LANE (y = 582): One-Hot Vector [0, 0, 1, 0, 0] Inner Product with Logits
  const lane2Y = 582;
  const ohA = Math.max(rightA * 0.25, tOneHot);
  if (ohA > 0.01) {
    g.tex(`e_y`, 1052, lane2Y, 26, 'formula', {color: P.green, a: ohA * 0.94});
    drawBracket(g, vecX0 - 16, lane2Y - cellH * 0.5 - 6, lane2Y + cellH * 0.5 + 6, 'left', {
      color: P.green,
      st: 2.4,
      a: ohA * 0.88,
      hook: 12,
      main: true,
    });
    drawBracket(g, vecX0 + 5 * cellW + 16, lane2Y - cellH * 0.5 - 6, lane2Y + cellH * 0.5 + 6, 'right', {
      color: P.green,
      st: 2.4,
      a: ohA * 0.88,
      hook: 12,
      main: true,
    });
    for (let i = 0; i < 5; i++) {
      const cx = vecX0 + i * cellW;
      const isOne = ONEHOT_Y3[i] === 1;
      if (isOne) {
        g.gradRect([cx + 4, lane2Y - cellH * 0.5, cellW - 8, cellH], P.green, P.cyan, {
          dir: 'y',
          line: P.green,
          st: 2.4,
          a: ohA * 0.34,
          glow: 12,
          main: true,
        });
        g.rect([cx + 4, lane2Y - cellH * 0.5, cellW - 8, cellH], P.green, 2.6, ohA * 0.96, true, false, 12);
      } else {
        g.rect([cx + 4, lane2Y - cellH * 0.5, cellW - 8, cellH], P.axis, 1.4, ohA * 0.52);
      }
      safeText(g, String(ONEHOT_Y3[i]), cx + cellW * 0.5, lane2Y, 24, 'number', {
        color: isOne ? P.white : P.axis,
        a: ohA * (isOne ? 1.0 : 0.72),
        weight: isOne ? 700 : 400,
      });
    }

    // Inner product equivalence formula below lower lane
    g.tex(`\\textcolor{${P.green}}{e_y}^{\\top} \\bar{h}_\\theta(x) = \\textcolor{${P.gold}}{\\bar{h}_\\theta(x)_3} = +2.7`,
      1420,
      700,
      28,
      'formula',
      {color: P.white, a: tOneHot * 0.96, glow: 8},
    );

    // Golden equivalence connector tying cell #3 in upper lane to cell #3 in lower lane
    const hitCx = vecX0 + hitIdx * cellW + cellW * 0.5;
    g.bezier([hitCx + 62, lane1Y + 20], [hitCx + 142, 452], [hitCx + 142, 452], [hitCx + 62, lane2Y - 20], P.gold, {
      st: 2.4,
      a: tOneHot * 0.9,
      t: tOneHot,
      arrow: true,
      glow: 10,
    });
  }

  safeText(g, 'Index vs One-Hot', 1420, 822, 26, 'anchor', {
    color: P.gold,
    a: rightA * 0.95,
    weight: 700,
  });
}

// ===========================================================================
// s10 · average_loss_nonconvex_bridge (2681f)
// Per-example waveforms -> empirical average -> cinema3d.ts 3D Non-Convex Surface
// -> Inverted coral Newton parabola failure -> First-order gradient descent arrows
// ===========================================================================
function averageLossNonconvexBridge(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const wAvg = on(b, 'avgLoss', 50);
  const tFocus = on(b, 'focus', 52);
  const tNonc = on(b, 'nonconvex', 58);
  const tNewt = on(b, 'newton', 60);
  const tFirst = on(b, 'firstOrder', 60);

  // Top Hero Equation (y = 96): Empirical Average Loss
  if (wAvg > 0.005) {
    g.tex(`J(\\theta) = \\frac{1}{n} \\sum_{i=1}^{n} \\textcolor{${P.cyan}}{J^{(i)}(\\theta)}`,
      960,
      96,
      38,
      'formula',
      {color: P.white, a: clamp(wAvg * 2), write: wAvg, glow: 6 * tNonc},
    );
  }

  // --- LEFT INFLOW (x: 96..525, y: 215..745): n Miniature Per-Example Loss Waveforms ---
  const waveColors = [P.cyan, P.lightCyan, P.blue, P.purple, P.green];
  const waveX = 112;
  const waveW = 280;
  const waveH = 72;
  const waveGap = 32;
  const waveY0 = 228;

  for (let i = 0; i < 5; i++) {
    const wy = waveY0 + i * (waveH + waveGap);
    const enter = onAt(b, 20 + i * 24, 42);
    const col = waveColors[i];

    // Subtle baseline + glowing waveform
    g.line([waveX, wy + waveH, waveX + waveW, wy + waveH], P.axis, 1.2, enter * 0.45);
    drawMiniBoardCurve(g, waveX, wy, waveW, waveH, (u) => perExampleLossWave(i, u * 2.8), col, enter * 0.94, 2.6, 8);
    g.tex(`J^{(${i + 1})}`, waveX + waveW + 28, wy + waveH * 0.5, 21, 'formula', {
      color: col,
      a: enter * 0.88,
      align: 'left',
    });

    // Luminous inflow bezier streams terminating cleanly at the left rim of the averaging badge
    if (wAvg > 0.01) {
      g.bezier(
        [waveX + waveW + 64, wy + waveH * 0.5],
        [515, wy + waveH * 0.5],
        [538, 485],
        [572, 485],
        col,
        {st: 2.0, a: wAvg * 0.72, t: wAvg, arrow: false, glow: 6, main: i === 0 || i === 4},
      );
    }
  }

  // Central averaging operator badge at confluence (x = 610, y = 485) + clean outgoing golden arrow
  if (wAvg > 0.05) {
    drawRing(g, 610, 485, 36, P.gold, {st: 2.2, a: wAvg * 0.92, glow: 10});
    g.tex(`\\frac{1}{n}\\sum`, 610, 485, 22, 'formula', {color: P.gold, a: wAvg * 0.96});
    g.line([650, 485, 738, 485], P.gold, 2.8, wAvg * 0.92, true, true, false, 10);
  }

  safeText(g, 'Empirical Loss', 265, 822, 26, 'anchor', {
    color: P.cyan,
    a: intro * 0.95,
    weight: 700,
  });

  // --- RIGHT HERO STAGE (x: 690..1830, y: 185..790): 3D Non-Convex Loss Terrain ---
  const surfA = Math.max(intro * 0.3, wAvg * 0.75, tFocus);
  // Bounded smooth camera orbit that finishes well before nonconvex / settled window (maxDelta === 0!)
  const orbitT = ease(clamp((b.frame - cueFrame(b, 'focus')) / 480));
  const cam3 = makeCam3D({
    yaw: mix(-0.74, -0.44, orbitT),
    pitch: mix(0.46, 0.42, orbitT),
    dist: 6.3,
    cx: 1275,
    cy: 452,
    scale: 820,
    target: [0, 0, 0.72],
  });

  drawGrid3D(g, cam3, {
    xRange: [-1.85, 1.85],
    yRange: [-1.85, 1.85],
    z: 0.0,
    stepX: 0.616,
    stepY: 0.616,
    color: P.blue,
    borderColor: P.cyan,
    a: surfA * 0.24,
    borderAlpha: surfA * 0.5,
    main: true,
  });
  drawAxes3D(g, cam3, {
    xRange: [-1.85, 1.85],
    yRange: [-1.85, 1.85],
    zRange: [0.0, 2.3],
    origin: [-1.85, -1.85, 0.0],
    ticks: 4,
    color: P.gloss,
    a: surfA * 0.74,
    main: true,
  });

  // Phase-swapped Newton inverted coral quadratic bowl over the saddle ridge (fades out cleanly before firstOrder!)
  const newtonSwap = onAt(b, cueFrame(b, 'firstOrder') - 38, 52);
  const [newtOutA, gradInA] = phaseSwap(newtonSwap);
  const showNewtonA = tNewt * newtOutA;

  // Flip curvature from positive bowl to inverted saddle cap during Newton beat
  const flipP = ease(clamp((b.frame - cueFrame(b, 'newton') - 40) / 96));
  const newtonBowlZ = (u: number, v: number) => {
    const z0 = nonconvexLossZ(0, 0) + 0.16;
    const curv = mix(0.45, -0.58, flipP);
    return z0 + curv * (u * u + v * v) + 0.28 * (u * u - v * v);
  };

  if (showNewtonA > 0.02) {
    drawSurfaces3D(g, cam3, [
      {
        fn: nonconvexLossZ,
        uRange: [-1.75, 1.75],
        vRange: [-1.75, 1.75],
        opts: {
          nu: 18,
          nv: 18,
          color: P.cyan,
          color2: P.blue,
          wireColor: P.lightCyan,
          wireSt: 0.65,
          a: surfA * 0.72,
          zClip: [0.02, 2.4],
          yMaxScreen: 855,
          main: true,
        },
      },
      {
        fn: newtonBowlZ,
        uRange: [-0.88, 0.88],
        vRange: [-0.88, 0.88],
        opts: {
          nu: 10,
          nv: 10,
          color: P.coral,
          color2: P.orange,
          wireColor: P.coral,
          wireSt: 0.9,
          a: showNewtonA * 0.62,
          zClip: [0.1, 2.4],
          yMaxScreen: 855,
          main: false,
        },
      },
    ]);
  } else {
    drawSurface3D(g, cam3, nonconvexLossZ, [-1.75, 1.75], [-1.75, 1.75], {
      nu: 18,
      nv: 18,
      color: P.cyan,
      color2: P.blue,
      wireColor: P.lightCyan,
      wireSt: 0.65,
      a: surfA * 0.76,
      zClip: [0.02, 2.4],
      yMaxScreen: 855,
      main: true,
    });
  }

  // Highlight saddle ridge and twin local minima when "non-convex" is spoken
  if (tNonc > 0.01) {
    const saddleP = cam3.project([0, 0, nonconvexLossZ(0, 0) + 0.05]);
    const min1P = cam3.project([1.15, 0.85, nonconvexLossZ(1.15, 0.85) + 0.05]);
    const min2P = cam3.project([-1.05, -0.72, nonconvexLossZ(-1.05, -0.72) + 0.05]);

    if (saddleP.visible) {
      drawRing(g, saddleP.x, saddleP.y, 14, P.coral, {st: 2.4, a: tNonc * 0.92, glow: 10});
      drawGlowDot(g, saddleP.x, saddleP.y, 5.5, P.coral, {a: tNonc, glow: 12});
    }
    if (min1P.visible) {
      drawGlowDot(g, min1P.x, min1P.y, 6.2, P.green, {a: tNonc * 0.94, glow: 12});
    }
    if (min2P.visible) {
      drawGlowDot(g, min2P.x, min2P.y, 6.2, P.gold, {a: tNonc * 0.94, glow: 12});
    }
  }

  // Newton failure callout (mutually exclusive with First-Order Gradient callout via phaseSwap!)
  if (showNewtonA > 0.02) {
    safeText(g, 'Newton Quadratic Fails at Saddle', 1525, 224, 23, 'anchor', {
      color: P.coral,
      a: showNewtonA * 0.96,
      weight: 700,
    });
  }

  // First-order local negative gradient vectors descending cleanly into a valley!
  const gradA = tFirst * gradInA;
  if (gradA > 0.01) {
    // 3D descent trajectory curve from saddle neighborhood into valley (-1.05, -0.72)
    const trajPts: Vec3[] = [];
    let tu = -0.18;
    let tv = -0.12;
    for (let s = 0; s <= 18; s++) {
      trajPts.push([tu, tv, nonconvexLossZ(tu, tv) + 0.06]);
      const [gu, gv] = nonconvexLossGrad(tu, tv);
      tu -= 0.14 * gu;
      tv -= 0.14 * gv;
    }
    const visCount = Math.max(2, Math.round(mix(2, trajPts.length, gradA)));
    drawCurve3D(g, cam3, trajPts.slice(0, visCount), P.gold, {
      st: 3.4,
      a: gradA * 0.95,
      glow: 12,
      main: true,
    });

    // Local negative gradient arrows anchored along the slope
    const arrowAnchors: readonly [number, number][] = [
      [-0.22, -0.18],
      [-0.55, -0.36],
      [0.42, 0.34],
      [0.78, 0.56],
    ];
    for (const [au, av] of arrowAnchors) {
      const [gu, gv] = nonconvexLossGrad(au, av);
      const norm = Math.hypot(gu, gv) || 1;
      const step = 0.36 * gradA;
      const u1 = au - (gu / norm) * step;
      const v1 = av - (gv / norm) * step;
      const p0 = cam3.project([au, av, nonconvexLossZ(au, av) + 0.07]);
      const p1 = cam3.project([u1, v1, nonconvexLossZ(u1, v1) + 0.07]);
      if (p0.visible && p1.visible) {
        g.line([p0.x, p0.y, p1.x, p1.y], P.gold, 3.2, gradA * 0.96, true, true, false, 10);
        drawGlowDot(g, p0.x, p0.y, 4.4, P.lightCyan, {a: gradA, glow: 8});
      }
    }

    g.tex(`-\\nabla J(\\theta)`, 1555, 224, 30, 'formula', {
      color: P.gold,
      a: gradA * 0.96,
      glow: 10,
    });
  }

  safeText(g, 'Non-Convex Surface', 1275, 822, 26, 'anchor', {
    color: P.gold,
    a: surfA * 0.95,
    weight: 700,
  });
}

// ---------------------------------------------------------------------------
// Act 1 Scene Registry & Export
// ---------------------------------------------------------------------------

const scenes: Record<string, Draw> = {
  deep_learning_roadmap: deepLearningRoadmap,
  linear_vs_nonlinear_params: linearVsNonlinearParams,
  feature_substitution_trap: featureSubstitutionTrap,
  dataset_index_conventions: datasetIndexConventions,
  nonlinear_mse_and_gaussian: nonlinearMseAndGaussian,
  binary_logits_to_probs: binaryLogitsToProbs,
  multiclass_logits_softmax: multiclassLogitsSoftmax,
  cross_entropy_nll_plate: crossEntropyNllPlate,
  why_called_cross_entropy: whyCalledCrossEntropy,
  average_loss_nonconvex_bridge: averageLossNonconvexBridge,
};

export const paintAct1 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
