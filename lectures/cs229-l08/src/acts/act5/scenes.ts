// Stanford CS229 Spring 2026 · Lecture 8 (Deep Learning I) · Act 5 (Scenes s41-s50)
// Normalization Layers (LayerNorm / RMSNorm / BatchNorm / GroupNorm / Scale Invariance)
// & Convolutional Layers (Conv1D-S / Question #4 / Banded Toeplitz Q / Multi-Channel Conv1D & Conv2D)
// True 3Blue1Brown v4 Pure-English Gold Standard:
//   - Zero on-screen CJK characters; pure geometric choreography + MathJax LaTeX + sparse 1-3 word English labels
//   - Zero jitter locked 2D camera; all motion uses bounded ease() ramps so settled reading windows have maxDelta === 0
//   - No cotton-paper plates in Act 5; Question #4 (s08) leaves clean black clearance around (960, 843) for hold ring
import {makeCam3D, type Cam3D, type Vec3} from '../../cinema3d';
import {
  createAxes2D,
  crossfade,
  cueFrame,
  drawAxes2D,
  drawBracket,
  drawCurve2D,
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
  AFFINE_BETA,
  AFFINE_GAMMA,
  CONV1D_OUTPUT,
  CONV1D_SIGNAL,
  CONV1D_WEIGHTS,
  LN_CENTERED,
  LN_MEAN,
  LN_RAW_Z,
  LN_RMS,
  LN_RMS_Z,
  LN_STD,
  LN_STD_Z,
  SCALE_DEMO_LN,
  SCALE_DEMO_Z,
  denseWeightShade,
  explodingLog10,
  gaussianBell,
  normalizedLog10,
  vanishingLog10,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Local True 3B1B v4 Geometric & 3D Tensor Primitives (100% PALETTE compliant)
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
    st = 2.8,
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

/** Precision 3B1B rotary dial instrument for learnable parameters (gamma, beta). */
function drawRotaryDial(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  valueT: number,
  color: string,
  texSym: string,
  valReadout: string,
  {a = 1, glow = 10, main = true}: {a?: number; glow?: number; main?: boolean} = {},
): void {
  if (a <= 0.005) return;
  const u = clamp(valueT);
  const startAng = Math.PI * 0.78;
  const sweepMax = Math.PI * 1.44;
  const curAng = startAng + sweepMax * u;

  // Outer dial track
  drawArcPath(g, cx, cy, r, startAng, startAng + sweepMax, P.axis, {
    st: 4.5,
    a: a * 0.55,
    segs: 40,
    main,
  });
  // Active glowing arc
  drawArcPath(g, cx, cy, r, startAng, curAng, color, {
    st: 5.2,
    a: a * 0.96,
    segs: 40,
    glow,
    main,
  });
  // Subtle inner bezel
  drawRing(g, cx, cy, r * 0.76, color, {st: 1.4, a: a * 0.36, glow: 0});

  // Tick marks around rim
  for (let k = 0; k <= 8; k++) {
    const th = startAng + sweepMax * (k / 8);
    const x0 = cx + Math.cos(th) * (r + 5);
    const y0 = cy + Math.sin(th) * (r + 5);
    const x1 = cx + Math.cos(th) * (r + 12);
    const y1 = cy + Math.sin(th) * (r + 12);
    g.line([x0, y0, x1, y1], P.gloss, 1.5, a * 0.55, false, false);
  }

  // Pointer needle from center to rim
  const nx = cx + Math.cos(curAng) * (r * 0.68);
  const ny = cy + Math.sin(curAng) * (r * 0.68);
  g.line([cx, cy, nx, ny], color, 3.2, a * 0.96, false, false, false, glow * 0.7);
  drawGlowDot(g, nx, ny, 5.2, color, {a: a * 0.96, glow: glow * 0.8});
  g.dot(cx, cy, 4.5, P.white, a * 0.85, false, 0);

  // Symbol above center, numeric readout below dial
  g.tex(texSym, cx, cy - 12, 30, 'formula', {color, a: a * 0.96});
  safeText(g, valReadout, cx, cy + r + 26, 22, 'number', {
    color: P.white,
    a: a * 0.9,
    weight: 700,
  });
}

/** Painter-sorted 3D tensor box / voxel collector built on cinema3d.ts makeCam3D. */
type Face3D = {
  pts: Point[];
  depth: number;
  fill: string;
  line: string;
  st: number;
  a: number;
  fillAlpha: number;
  glow: number;
  main: boolean;
};

type VoxelSpec = {
  x0: number;
  y0: number;
  z0: number;
  x1: number;
  y1: number;
  z1: number;
  fill: string;
  line: string;
  st?: number;
  a: number;
  fillAlpha?: number;
  glow?: number;
  main?: boolean;
};

function collectBoxFaces3D(
  cam: Cam3D,
  toCamDir: Vec3,
  box: VoxelSpec,
  out: Face3D[],
): void {
  if (box.a <= 0.005) return;
  const {
    x0,
    y0,
    z0,
    x1,
    y1,
    z1,
    fill,
    line,
    st = 1.2,
    a,
    fillAlpha = 0.72,
    glow = 0,
    main = true,
  } = box;
  const corners: readonly Vec3[] = [
    [x0, y0, z0], // 0
    [x1, y0, z0], // 1
    [x1, y1, z0], // 2
    [x0, y1, z0], // 3
    [x0, y0, z1], // 4
    [x1, y0, z1], // 5
    [x1, y1, z1], // 6
    [x0, y1, z1], // 7
  ];
  const proj = corners.map((c) => cam.project(c));
  const faces: readonly {idx: readonly [number, number, number, number]; n: Vec3; shade: number}[] = [
    {idx: [4, 5, 6, 7], n: [0, 0, 1], shade: 1.0}, // top +Z
    {idx: [0, 3, 2, 1], n: [0, 0, -1], shade: 0.48}, // bottom -Z
    {idx: [0, 1, 5, 4], n: [0, -1, 0], shade: 0.78}, // front -Y
    {idx: [2, 3, 7, 6], n: [0, 1, 0], shade: 0.62}, // back +Y
    {idx: [1, 2, 6, 5], n: [1, 0, 0], shade: 0.68}, // right +X
    {idx: [3, 0, 4, 7], n: [-1, 0, 0], shade: 0.86}, // left -X
  ];
  for (const f of faces) {
    const facing = f.n[0] * toCamDir[0] + f.n[1] * toCamDir[1] + f.n[2] * toCamDir[2];
    if (facing <= 0.001) continue;
    const p0 = proj[f.idx[0]];
    const p1 = proj[f.idx[1]];
    const p2 = proj[f.idx[2]];
    const p3 = proj[f.idx[3]];
    if (!p0.visible || !p1.visible || !p2.visible || !p3.visible) continue;
    const depth = (p0.depth + p1.depth + p2.depth + p3.depth) * 0.25;
    out.push({
      pts: [
        [p0.x, p0.y],
        [p1.x, p1.y],
        [p2.x, p2.y],
        [p3.x, p3.y],
      ],
      depth,
      fill,
      line,
      st,
      a,
      fillAlpha: clamp(fillAlpha * f.shade),
      glow,
      main,
    });
  }
}

function flushFaces3D(g: Stage, faces: Face3D[]): void {
  faces.sort((u, v) => v.depth - u.depth);
  for (const f of faces) {
    g.poly(f.pts, {
      fill: f.fill,
      line: f.line,
      st: f.st,
      a: f.a,
      fillAlpha: f.fillAlpha,
      glow: f.glow,
      main: f.main,
    });
  }
}

function cameraLookDir(yaw: number, pitch: number): Vec3 {
  return [
    Math.sin(yaw) * Math.cos(pitch),
    -Math.cos(yaw) * Math.cos(pitch),
    Math.sin(pitch),
  ];
}

/** Crisp vertical bar chart of an activation vector around a zero baseline. */
function drawVectorBars(
  g: Stage,
  values: readonly number[],
  {
    x0,
    x1,
    yZero,
    pxPerUnit,
    color,
    negColor,
    a = 1,
    glow = 0,
    barWidthRatio = 0.62,
    main = true,
  }: {
    x0: number;
    x1: number;
    yZero: number;
    pxPerUnit: number;
    color: string;
    negColor?: string;
    a?: number;
    glow?: number;
    barWidthRatio?: number;
    main?: boolean;
  },
): void {
  if (a <= 0.005 || values.length === 0) return;
  const n = values.length;
  const step = (x1 - x0) / n;
  const bw = step * barWidthRatio;

  // Crisp zero axis
  g.line([x0 - 12, yZero, x1 + 12, yZero], P.gloss, 2.0, a * 0.72, false, main);

  for (let i = 0; i < n; i++) {
    const v = values[i];
    const cx = x0 + (i + 0.5) * step;
    const h = Math.abs(v) * pxPerUnit;
    if (h < 1.2) {
      g.dot(cx, yZero, 3.2, color, a * 0.85, false, 0);
      continue;
    }
    const topY = v >= 0 ? yZero - h : yZero;
    const col = v >= 0 ? color : (negColor ?? color);
    g.gradRect([cx - bw * 0.5, topY, bw, h], col, P.bg, {
      dir: 'y',
      line: col,
      st: 1.6,
      a: a * 0.88,
      glow: glow * 0.5,
      main,
    });
    drawGlowDot(g, cx, v >= 0 ? topY : topY + h, 4.0, col, {a: a * 0.94, glow});
  }
}

// ===========================================================================
// s01 · exploding_activations_problem (2936f)
// Exponential 10^20 explosion vs vanishing vs periodic LayerNorm ring anchors
// ===========================================================================
function explodingActivationsProblem(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tStack = on(b, 'stacked', 50);
  const tAmp = on(b, 'amplifies', 68);
  const tSnow = on(b, 'snowball', 110);
  const tOver = on(b, 'overflow', 54);
  const tVan = on(b, 'vanish', 92);
  const tFrag = on(b, 'fragile', 54);
  const tNorm = on(b, 'normSolve', 110);
  const tRescale = on(b, 'rescaling', 85);

  // Main logarithmic activation-norm coordinate stage (left-center)
  const ax = createAxes2D({
    x0: 165,
    y0: 745,
    x1: 1280,
    y1: 165,
    xRange: [0, 60],
    yRange: [-10, 22],
  });

  drawAxes2D(g, ax, {
    a: intro * 0.9,
    xTicks: [0, 10, 20, 30, 40, 50, 60],
    yTicks: [-10, 0, 10, 20],
    yFmt: () => '',
    gridAlpha: 0.14,
    axisColor: P.gloss,
    main: true,
  });

  // Crisp MathJax y-axis powers of 10 labels
  const yPowLabels: readonly [number, string][] = [
    [-10, '10^{-10}'],
    [0, '10^{0}'],
    [10, '10^{10}'],
    [20, '10^{20}'],
  ];
  for (const [yv, tex] of yPowLabels) {
    g.tex(tex, ax.x0 - 18, ax.py(yv), 22, 'number', {
      color: yv === 20 ? P.coral : yv === 0 ? P.gold : P.gloss,
      a: intro * 0.92,
      align: 'right',
    });
  }
  g.tex('\\log_{10}\\|z^{[\\ell]}\\|', ax.x0 + 10, ax.y1 - 36, 26, 'formula', {
    color: P.white,
    a: intro * 0.94,
    align: 'left',
  });
  safeText(g, 'Depth (Layers)', (ax.x0 + ax.x1) * 0.5, ax.y0 + 62, 23, 'anchor', {
    color: P.gloss,
    a: intro * 0.88,
  });

  // Overflow ceiling at 10^20 (y = 20)
  const yOver = ax.py(20);
  if (tAmp > 0.01) {
    const overA = Math.max(tAmp * 0.38, tOver * 0.94);
    g.line([ax.x0, yOver, ax.x1, yOver], P.coral, 2.2, overA, false, true, true, 8 * tOver);
    safeText(g, 'Overflow Ceiling', ax.x1 - 14, yOver - 26, 22, 'anchor', {
      color: P.coral,
      a: overA,
      align: 'right',
      weight: 700,
    });
  }

  // Controlled stability corridor around 10^0 (y in [-1.6, +1.6])
  const yCorrTop = ax.py(1.8);
  const yCorrBot = ax.py(-1.8);
  const corrA = Math.max(tFrag * 0.42, tNorm * 0.85);
  if (corrA > 0.01) {
    g.gradRect([ax.x0, yCorrTop, ax.x1 - ax.x0, yCorrBot - yCorrTop], P.gold, P.green, {
      dir: 'x',
      line: P.gold,
      st: 1.2,
      a: corrA * 0.22,
      main: false,
    });
    g.line([ax.x0, ax.py(0), ax.x1, ax.py(0)], P.gold, 1.5, corrA * 0.52, false, false, true);
  }

  // 1) Exploding trajectory (coral) — smooth bounded growth from tStack -> tSnow
  const expProg = clamp(0.18 * tStack + 0.24 * tAmp + 0.58 * tSnow);
  const expDim = mix(1.0, 0.34, tNorm);
  if (expProg > 0.01) {
    drawCurve2D(g, ax, (x) => Math.min(21.8, explodingLog10(x)), {
      color: P.coral,
      st: 4.0,
      a: expDim * 0.96,
      t: expProg,
      glow: 14 * expDim,
      xMin: 0,
      xMax: 58,
      main: true,
    });
    const curX = mix(0, 58, expProg);
    const curY = Math.min(21.8, explodingLog10(curX));
    drawGlowDot(g, ax.px(curX), ax.py(curY), 7.5, P.coral, {
      a: expDim * 0.96,
      glow: 16 * expDim,
    });
    if (tOver > 0.05) {
      drawRing(g, ax.px(54.8), yOver, 16, P.coral, {
        st: 2.8,
        a: tOver * expDim * 0.92,
        glow: 12 * expDim,
      });
      g.tex('10^{20}', ax.px(48.5), yOver + 30, 28, 'formula', {
        color: P.coral,
        a: tOver * Math.max(0.45, expDim),
      });
    }
  }

  // 2) Vanishing trajectory (blue/gloss) — collapses smoothly below 1
  const vanDim = mix(1.0, 0.32, tNorm);
  if (tVan > 0.01) {
    drawCurve2D(g, ax, vanishingLog10, {
      color: P.lightCyan,
      st: 3.4,
      a: tVan * vanDim * 0.9,
      t: tVan,
      glow: 10 * vanDim,
      dashed: false,
      xMin: 0,
      xMax: 60,
      main: true,
    });
    const vx = mix(0, 60, tVan);
    drawGlowDot(g, ax.px(vx), ax.py(vanishingLog10(vx)), 6.2, P.lightCyan, {
      a: tVan * vanDim * 0.92,
      glow: 10 * vanDim,
    });
    safeText(g, 'Vanishing', ax.px(50), ax.py(-7.6), 22, 'anchor', {
      color: P.lightCyan,
      a: tVan * Math.max(0.42, vanDim),
      weight: 700,
    });
  }

  // 3) LayerNorm stabilized trajectory + periodic golden ring anchors every 6 layers
  if (tNorm > 0.01) {
    drawCurve2D(g, ax, normalizedLog10, {
      steps: 180,
      color: P.cyan,
      st: 3.8,
      a: tNorm * 0.98,
      t: tNorm,
      glow: 12,
      xMin: 0,
      xMax: 60,
      main: true,
    });
    for (let layer = 6; layer <= 60; layer += 6) {
      const ringT = ease((tNorm - (layer / 60) * 0.72) / 0.24);
      if (ringT <= 0.01) continue;
      const rx = ax.px(layer);
      const ry = ax.py(0);
      drawRing(g, rx, ry, 10.5 * ringT, P.gold, {
        st: 2.6,
        a: ringT * 0.95,
        glow: 12,
      });
      g.dot(rx, ry, 3.8, P.white, ringT * 0.9, false, 0);
    }
    safeText(g, 'Controlled Scale', ax.px(45), ax.py(3.5), 24, 'anchor', {
      color: P.gold,
      a: tNorm * 0.96,
      weight: 700,
    });
  }

  // Right-side Companion Apparatus: Radial Vector Norm Sphere Projection (x = 1380..1830)
  const spCx = 1605;
  const spCy = 460;
  const spR = 112;
  const spA = Math.max(intro * 0.45, tStack * 0.85, tNorm);
  if (spA > 0.01) {
    // Subtle outer reference circle & glowing controlled unit sphere (smooth crossfade)
    drawRing(g, spCx, spCy, spR * 1.62, P.axis, {st: 1.4, a: spA * 0.34, glow: 0, main: true});
    const [rCyanA, rGoldA] = crossfade(tNorm);
    if (rCyanA > 0.01) {
      drawRing(g, spCx, spCy, spR, P.cyan, {st: 3.0, a: spA * 0.88 * rCyanA, glow: 4, main: true});
    }
    if (rGoldA > 0.01) {
      drawRing(g, spCx, spCy, spR, P.gold, {st: 3.0, a: spA * 0.92 * rGoldA, glow: 14, main: true});
    }
    g.dot(spCx, spCy, 4.5, P.white, spA * 0.85, false, 0);

    // Exploding vector shooting out radially -> pulled smoothly back onto unit sphere at tRescale
    const vecAng = -0.68;
    const rawLen = mix(spR * 1.05, spR * 1.78, clamp(tAmp * 0.5 + tSnow * 0.5));
    const finalLen = mix(rawLen, spR, tRescale);
    const vx = spCx + Math.cos(vecAng) * finalLen;
    const vy = spCy + Math.sin(vecAng) * finalLen;

    // Ghost exploded tip when rescaling activates
    if (tRescale > 0.02) {
      const gx = spCx + Math.cos(vecAng) * rawLen;
      const gy = spCy + Math.sin(vecAng) * rawLen;
      g.line([spCx, spCy, gx, gy], P.coral, 2.0, spA * 0.35, false, false, true);
      drawGlowDot(g, gx, gy, 5.0, P.coral, {a: spA * 0.42, glow: 4});
      // Pullback radial arrow
      g.line([gx, gy, vx, vy], P.gold, 2.8, tRescale * 0.92, true, false, false, 10);
    }

    // Dual-layer color crossfade on main vector arrow (coral -> gold)
    const [vOutA, vInA] = crossfade(tRescale);
    if (vOutA > 0.01) {
      g.line([spCx, spCy, vx, vy], P.coral, 3.6, spA * vOutA, true, false, false, 10);
      drawGlowDot(g, vx, vy, 6.2, P.coral, {a: spA * vOutA, glow: 10});
    }
    if (vInA > 0.01) {
      g.line([spCx, spCy, vx, vy], P.gold, 3.8, spA * vInA, true, false, false, 12);
      drawGlowDot(g, vx, vy, 6.8, P.gold, {a: spA * vInA, glow: 14});
    }

    safeText(g, 'Norm Rescaling', spCx, 224, 24, 'anchor', {
      color: P.white,
      a: spA * 0.9,
      weight: 700,
    });
    const [expLblA, ctrlLblA] = phaseSwap(tNorm);
    if (expLblA > 0.01) {
      g.tex('\\|z^{[\\ell]}\\| \\gg 1', spCx, 688, 25, 'formula', {
        color: P.coral,
        a: spA * 0.92 * expLblA,
      });
    }
    if (ctrlLblA > 0.01) {
      g.tex('\\|z\\| \\to \\text{Controlled}', spCx, 688, 25, 'formula', {
        color: P.gold,
        a: spA * 0.94 * ctrlLblA,
      });
    }
  }
}

// ===========================================================================
// s02 · layernorm_standardize_step (2494f)
// Raw m-dim vector z -> subtract empirical mean -> divide by sigma -> LN-S(z)
// ===========================================================================
function layernormStandardizeStep(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tVec = on(b, 'vecZ', 52);
  const tLns = on(b, 'lns', 48);
  const tMean = on(b, 'mean', 54);
  const tSigma = on(b, 'sigma', 54);
  const tSub = on(b, 'subtract', 68);
  const tDiv = on(b, 'divSigma', 68);
  const tSumSq = on(b, 'sumSq', 52);

  // Top unified MathJax equation (written smoothly at sigma cue, zero write-floor)
  if (tSigma > 0.01) {
    g.tex(`\\mathrm{LN\\text{-}S}(z)_i = \\frac{z_i - \\textcolor{${P.gold}}{\\hat{\\mu}}}{\\textcolor{${P.cyan}}{\\hat{\\sigma}}}, \\qquad \\textcolor{${P.cyan}}{\\hat{\\sigma}} = \\sqrt{\\frac{1}{m}\\sum_{i=1}^{m}(z_i - \\textcolor{${P.gold}}{\\hat{\\mu}})^2}`,
      960,
      118,
      33,
      'formula',
      {
        color: P.white,
        a: clamp(tSigma * 1.15),
        write: tSigma,
      },
    );
  } else if (tLns > 0.01) {
    // Clean initial compact equation before full formula writes? Wait: avoid in-place overlap!
    // Put preliminary vector tag strictly in left stage so top equation spot stays 100% pure black until tSigma.
  }

  // Stage 1 (Left, x = 115..560): Raw vector z in R^m
  const yZero = 568;
  const pxUnit = 58;
  const leftA = Math.max(intro * 0.72, tVec);
  // Subtle left vertical scale axis so vector coordinate space reads crisply
  g.line([114, yZero + 95, 114, yZero - 295], P.axis, 1.8, leftA * 0.65, true, true);
  drawVectorBars(g, LN_RAW_Z, {
    x0: 125,
    x1: 555,
    yZero,
    pxPerUnit: pxUnit,
    color: P.orange,
    negColor: P.coral,
    a: leftA,
    glow: 8,
    main: true,
  });
  g.tex('z \\in \\mathbb{R}^{m}', 340, 260, 28, 'formula', {
    color: P.orange,
    a: leftA * 0.95,
  });

  // Empirical mean dashed golden horizontal line across Left bars
  if (tMean > 0.01) {
    const yMu = yZero - LN_MEAN * pxUnit;
    g.line([112, yMu, 568, yMu], P.gold, 2.8, tMean * 0.96, false, true, true, 10);
    g.tex(`\\textcolor{${P.gold}}{\\hat{\\mu}} = \\frac{1}{m}\\sum_{i=1}^{m} z_i`, 340, 745, 25, 'formula', {
      color: P.gold,
      a: tMean * 0.95,
    });
    // Deviation ticks from mean to each bar tip
    const stepL = (555 - 125) / LN_RAW_Z.length;
    for (let i = 0; i < LN_RAW_Z.length; i++) {
      const bx = 125 + (i + 0.5) * stepL;
      const by = yZero - LN_RAW_Z[i] * pxUnit;
      g.line([bx, yMu, bx, by], P.gold, 1.8, tMean * 0.58, false, false, false, 4);
    }
  }

  // Flow arrow Left -> Center
  const f12 = Math.max(tMean * 0.4, tSub);
  if (f12 > 0.01) {
    g.bezier([575, 480], [620, 460], [645, 460], [685, 480], P.gold, {
      st: 2.8,
      a: f12 * 0.9,
      t: f12,
      arrow: true,
      glow: 10,
      main: true,
    });
    g.tex('-\\hat{\\mu}', 630, 425, 24, 'formula', {color: P.gold, a: f12 * 0.94});
  }

  // Stage 2 (Center, x = 705..1185): Live Elastic Centering + Rescaling Apparatus
  const centerVals = LN_RAW_Z.map((raw, i) => {
    const afterSub = mix(raw, LN_CENTERED[i], tSub);
    return mix(afterSub, LN_STD_Z[i], tDiv);
  });
  const centerA = Math.max(intro * 0.25, tMean * 0.55, tSub);
  if (centerA > 0.01) {
    // Unit-variance rails (+/- 1 sigma) appear as divSigma fires
    if (tDiv > 0.01) {
      const yPlus = yZero - 1.0 * pxUnit;
      const yMinus = yZero + 1.0 * pxUnit;
      g.line([695, yPlus, 1195, yPlus], P.cyan, 1.8, tDiv * 0.65, false, false, true);
      g.line([695, yMinus, 1195, yMinus], P.cyan, 1.8, tDiv * 0.65, false, false, true);
      g.tex('+1', 1205, yPlus, 20, 'number', {color: P.cyan, a: tDiv * 0.82, align: 'left'});
      g.tex('-1', 1205, yMinus, 20, 'number', {color: P.cyan, a: tDiv * 0.82, align: 'left'});
    }

    // Spread bracket showing empirical sigma shrinking smoothly to 1
    const curSigma = mix(LN_STD, 1.0, tDiv);
    const curMu = mix(LN_MEAN, 0, tSub);
    const yMuC = yZero - curMu * pxUnit;
    if (tSigma > 0.01) {
      g.line([700, yMuC, 1190, yMuC], P.gold, 1.8, tSigma * 0.58, false, false, true);
      const bx = 696;
      drawBracket(g, bx, yMuC - curSigma * pxUnit, yMuC + curSigma * pxUnit, 'left', {
        color: P.cyan,
        st: 2.4,
        a: tSigma * 0.88,
        hook: 10,
        glow: 8,
        main: false,
      });
    }

    // Dual-layer color crossfade: orange -> cyan as bars standardize
    const [oA, cA] = crossfade(tDiv);
    if (oA > 0.01) {
      drawVectorBars(g, centerVals, {
        x0: 715,
        x1: 1175,
        yZero,
        pxPerUnit: pxUnit,
        color: P.gold,
        negColor: P.orange,
        a: centerA * oA,
        glow: 6,
        main: true,
      });
    }
    if (cA > 0.01) {
      drawVectorBars(g, centerVals, {
        x0: 715,
        x1: 1175,
        yZero,
        pxPerUnit: pxUnit,
        color: P.cyan,
        negColor: P.lightCyan,
        a: centerA * cA,
        glow: 10,
        main: true,
      });
    }

    safeText(g, 'Center & Rescale', 945, 260, 24, 'anchor', {
      color: P.white,
      a: centerA * 0.9,
      weight: 700,
    });
    g.tex('\\hat{\\mu} \\to 0, \\quad \\hat{\\sigma} \\to 1', 945, 745, 25, 'formula', {
      color: P.cyan,
      a: Math.max(tSub * 0.5, tDiv) * 0.95,
    });
  }

  // Flow arrow Center -> Right
  const f23 = tDiv;
  if (f23 > 0.01) {
    g.bezier([1225, 480], [1262, 460], [1285, 460], [1325, 480], P.cyan, {
      st: 2.8,
      a: f23 * 0.92,
      t: f23,
      arrow: true,
      glow: 10,
      main: true,
    });
    g.tex('\\div\\,\\hat{\\sigma}', 1275, 425, 24, 'formula', {color: P.cyan, a: f23 * 0.94});
  }

  // Stage 3 (Right, x = 1350..1810): Standardized Vector LN-S(z) + Sum of Squares = m
  const rightA = Math.max(intro * 0.2, tDiv);
  if (rightA > 0.01) {
    drawVectorBars(g, LN_STD_Z, {
      x0: 1360,
      x1: 1800,
      yZero,
      pxPerUnit: pxUnit,
      color: P.green,
      negColor: P.cyan,
      a: rightA,
      glow: 10,
      main: true,
    });
    g.tex('\\mathrm{LN\\text{-}S}(z)', 1580, 260, 28, 'formula', {
      color: P.green,
      a: rightA * 0.96,
    });

    // Variance 1 / Sum of squares = m highlight (clean clearance below negative bars)
    const sqA = Math.max(tDiv * 0.45, tSumSq);
    g.rect([1365, 720, 430, 88], P.green, 2.0, sqA * 0.82, true, false, 8 * tSumSq);
    g.tex(`\\sum_{i=1}^{m} \\mathrm{LN\\text{-}S}(z)_i^2 = \\textcolor{${P.gold}}{m}`,
      1580,
      764,
      26,
      'formula',
      {
        color: P.white,
        a: sqA * 0.96,
      },
    );
    safeText(g, 'Variance 1 (divide by m)', 1580, 838, 21, 'gloss', {
      color: P.gloss,
      a: sqA * 0.88,
    });
  }
}

// ===========================================================================
// s03 · layernorm_learnable_affine (2803f)
// Standardized LN-S(z) + Learnable rotary knobs gamma, beta -> LN(z)
// + Bottom computational dependency arcs showing mu(z) & sigma(z) depend on z
// ===========================================================================
function layernormLearnableAffine(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tRigid = on(b, 'rigid', 50);
  const tParams = on(b, 'params', 56);
  const tEq = on(b, 'eqLn', 54);
  const tGd = on(b, 'gdTune', 120);
  const tParamDetail = on(b, 'paramDetail', 48);
  const tDep = on(b, 'dependZ', 78);

  // Top unified MathJax equation
  if (tEq > 0.01) {
    g.tex(`\\mathrm{LN}(z) = \\textcolor{${P.gold}}{\\beta} + \\textcolor{${P.orange}}{\\gamma} \\cdot \\mathrm{LN\\text{-}S}(z)`,
      960,
      112,
      38,
      'formula',
      {
        color: P.white,
        a: clamp(tEq * 1.15),
        write: tEq,
      },
    );
  }

  // Left Stage (x = 120..735, y = 215..640): Rigid standardized LN-S(z) distribution & bars
  const axL = createAxes2D({
    x0: 145,
    y0: 580,
    x1: 715,
    y1: 222,
    xRange: [-3.5, 3.5],
    yRange: [0, 1.25],
  });
  drawAxes2D(g, axL, {
    a: intro * 0.85,
    xTicks: [-2, -1, 0, 1, 2],
    gridAlpha: 0.1,
    axisColor: P.axis,
    main: true,
  });
  drawCurve2D(g, axL, (x) => gaussianBell(x, 0, 1.0), {
    color: P.cyan,
    st: 3.6,
    a: intro * 0.94,
    glow: 12,
    main: true,
  });
  // Rigid cage bars at -1 and +1 when rigid cue plays
  if (tRigid > 0.01) {
    const cageA = tRigid * mix(0.85, 0.35, tGd);
    g.line([axL.px(-1), axL.y0, axL.px(-1), axL.y1 + 20], P.coral, 2.0, cageA, false, false, true);
    g.line([axL.px(1), axL.y0, axL.px(1), axL.y1 + 20], P.coral, 2.0, cageA, false, false, true);
    g.tex('\\mu=0,\\ \\sigma=1', 430, 198, 25, 'formula', {
      color: P.cyan,
      a: intro * 0.92,
    });
  }
  // Sample points sitting on standardized curve
  for (const zv of LN_STD_Z) {
    const px = axL.px(clamp((zv + 3.5) / 7) * 7 - 3.5);
    const py = axL.py(gaussianBell(zv, 0, 1.0));
    drawGlowDot(g, px, py, 4.6, P.lightCyan, {a: intro * 0.88, glow: 6});
  }
  safeText(g, 'Standardized Input', 430, 642, 22, 'anchor', {
    color: P.cyan,
    a: intro * 0.9,
    weight: 700,
  });

  // Center Stage (x = 815..1105): Two Precision Learnable Rotary Knobs (gamma & beta)
  const curGamma = mix(1.0, AFFINE_GAMMA, tGd);
  const curBeta = mix(0.0, AFFINE_BETA, tGd);
  const dialA = Math.max(intro * 0.25, tParams);
  if (dialA > 0.01) {
    drawRotaryDial(
      g,
      960,
      292,
      54,
      mix(0.35, 0.78, tGd),
      P.orange,
      '\\gamma',
      curGamma.toFixed(2),
      {a: dialA, glow: 10, main: true},
    );
    drawRotaryDial(
      g,
      960,
      512,
      54,
      mix(0.5, 0.76, tGd),
      P.gold,
      '\\beta',
      '+' + curBeta.toFixed(2),
      {a: dialA, glow: 10, main: true},
    );
    // Connecting flow curves into dials and out to Right stage
    g.bezier([730, 395], [790, 330], [835, 302], [886, 292], P.orange, {
      st: 2.2,
      a: dialA * 0.72,
      t: dialA,
      arrow: true,
      glow: 6,
    });
    g.bezier([730, 415], [790, 478], [835, 505], [886, 512], P.gold, {
      st: 2.2,
      a: dialA * 0.72,
      t: dialA,
      arrow: true,
      glow: 6,
    });
    g.bezier([1034, 292], [1095, 310], [1135, 360], [1185, 395], P.orange, {
      st: 2.4,
      a: dialA * 0.85,
      t: dialA,
      arrow: true,
      glow: 8,
    });
    g.bezier([1034, 512], [1095, 495], [1135, 445], [1185, 415], P.gold, {
      st: 2.4,
      a: dialA * 0.85,
      t: dialA,
      arrow: true,
      glow: 8,
    });
  }

  // Right Stage (x = 1205..1800, y = 215..640): Affine Output LN(z) smoothly stretching & shifting
  const axR = createAxes2D({
    x0: 1215,
    y0: 580,
    x1: 1785,
    y1: 222,
    xRange: [-3.5, 3.5],
    yRange: [0, 1.25],
  });
  const rightA = Math.max(intro * 0.35, tParams);
  drawAxes2D(g, axR, {
    a: rightA * 0.88,
    xTicks: [-2, -1, 0, 1, 2],
    gridAlpha: 0.1,
    axisColor: P.axis,
    main: true,
  });
  // Ghost original bell for direct visual comparison
  drawCurve2D(g, axR, (x) => gaussianBell(x, 0, 1.0), {
    color: P.cyan,
    st: 2.0,
    a: rightA * 0.34,
    dashed: true,
    glow: 0,
    main: false,
  });
  // Live affine-shifted & scaled curve (bounded ease -> 0 shimmer!)
  drawCurve2D(g, axR, (x) => gaussianBell(x, curBeta, curGamma), {
    color: P.gold,
    st: 4.0,
    a: rightA * 0.96,
    glow: 14,
    main: true,
  });
  // Shifted mean vertical indicator
  g.line(
    [axR.px(curBeta), axR.y0, axR.px(curBeta), axR.py(1.0)],
    P.gold,
    2.2,
    rightA * 0.78,
    false,
    false,
    true,
  );
  for (const zv of LN_STD_Z) {
    const xv = Math.max(-3.4, Math.min(3.4, curBeta + curGamma * zv));
    const py = axR.py(gaussianBell(xv, curBeta, curGamma));
    drawGlowDot(g, axR.px(xv), py, 5.0, P.gold, {a: rightA * 0.92, glow: 8});
  }
  g.tex(`\\mu = \\textcolor{${P.gold}}{\\beta}, \\quad \\sigma = \\textcolor{${P.orange}}{\\gamma}`,
    1500,
    198,
    25,
    'formula',
    {color: P.white, a: rightA * 0.94},
  );
  const [affOutA, paramOutA] = phaseSwap(tParamDetail);
  if (affOutA > 0.01) {
    safeText(g, 'Affine Output', 1500, 642, 22, 'anchor', {
      color: P.gold,
      a: rightA * 0.94 * affOutA,
      weight: 700,
    });
  }
  if (paramOutA > 0.01) {
    safeText(g, 'Parameterized Module', 1500, 642, 22, 'anchor', {
      color: P.gold,
      a: rightA * 0.94 * paramOutA,
      weight: 700,
    });
  }

  // Bottom Computational Dependency Graph (y = 690..845): mu_hat(z) & sigma_hat(z) depend on z!
  if (tDep > 0.01) {
    const depA = tDep;
    const yGraph = 768;
    // Nodes: z -> mu(z) & sigma(z) -> LN(z)
    drawRing(g, 290, yGraph, 28, P.white, {st: 2.4, a: depA * 0.9, glow: 6, main: true});
    g.tex('z', 290, yGraph, 28, 'formula', {color: P.white, a: depA * 0.96});

    // Two cyan dependency arcs sweeping from z to mu(z) and sigma(z)
    g.bezier([322, yGraph - 8], [435, yGraph - 62], [555, yGraph - 62], [655, yGraph - 22], P.cyan, {
      st: 2.8,
      a: depA * 0.95,
      t: depA,
      arrow: true,
      glow: 10,
      main: true,
    });
    g.bezier([322, yGraph + 8], [435, yGraph + 62], [555, yGraph + 62], [655, yGraph + 22], P.lightCyan, {
      st: 2.8,
      a: depA * 0.95,
      t: depA,
      arrow: true,
      glow: 10,
      main: true,
    });

    g.rect([668, yGraph - 52, 238, 104], P.cyan, 2.0, depA * 0.86, true, false, 8);
    g.tex(`\\textcolor{${P.gold}}{\\hat{\\mu}(z)},\\ \\textcolor{${P.cyan}}{\\hat{\\sigma}(z)}`, 787, yGraph, 28, 'formula', {
      color: P.white,
      a: depA * 0.96,
    });

    g.bezier([912, yGraph], [985, yGraph], [1025, yGraph], [1095, yGraph], P.gold, {
      st: 2.6,
      a: depA * 0.9,
      t: depA,
      arrow: true,
      glow: 8,
    });

    // Differentiability warning formula on right side of bottom band
    g.rect([1112, yGraph - 48, 560, 96], P.coral, 2.0, depA * 0.82, true, false, 6);
    g.tex(`\\frac{\\partial \\hat{\\mu}}{\\partial z} \\neq 0, \\qquad \\frac{\\partial \\hat{\\sigma}}{\\partial z} \\neq 0`,
      1392,
      yGraph,
      28,
      'formula',
      {color: P.coral, a: depA * 0.96},
    );
    safeText(g, 'Not Constants in Backprop', 1392, 845, 20, 'gloss', {
      color: P.gloss,
      a: depA * 0.9,
    });
  }
}

// ===========================================================================
// s04 · rmsnorm_modern_llms (2563f)
// LayerNorm -> drop -mu & +beta -> RMSNorm(z) + 2D radial projection + LLaMA/Qwen
// ===========================================================================
function rmsnormModernLlms(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tLlm = on(b, 'llms', 52);
  const tRmsName = on(b, 'rmsnorm', 48);
  const tDrop = on(b, 'dropMean', 68);
  const tRmsEq = on(b, 'rmsEq', 56);
  const tScale = on(b, 'scaleOnly', 72);
  const tSave = on(b, 'saveCompute', 64);

  // Top Reference Row (y = 126): Full LayerNorm formula that dims & strikes out mean/shift at tDrop
  const lnRowA = mix(intro * 0.94, 0.44, tRmsEq);
  g.tex(`\\mathrm{LN}(z) = \\textcolor{${P.coral}}{\\beta +} \\,\\textcolor{${P.gold}}{\\gamma} \\cdot \\frac{z \\textcolor{${P.coral}}{- \\hat{\\mu}}}{\\sqrt{\\frac{1}{m}\\sum_{i=1}^{m}(z_i \\textcolor{${P.coral}}{- \\hat{\\mu}})^2}}`,
    780,
    132,
    31,
    'formula',
    {color: P.white, a: lnRowA},
  );
  // Crisp diagonal strike lines across beta+ and -mu when dropMean triggers
  if (tDrop > 0.01) {
    const sA = tDrop * mix(0.95, 0.55, tRmsEq);
    g.line([622, 146, 682, 114], P.coral, 3.2, sA, false, false, false, 8);
    g.line([874, 118, 926, 92], P.coral, 3.2, sA, false, false, false, 8);
    g.line([922, 174, 982, 146], P.coral, 3.2, sA, false, false, false, 8);
    safeText(g, 'No Mean Shift', 1355, 132, 23, 'anchor', {
      color: P.coral,
      a: tDrop * 0.92,
      align: 'left',
      weight: 700,
    });
  }

  // Hero Centered RMSNorm Equation (y = 285) — cleanly separated vertically (zero overlap!)
  if (tRmsEq > 0.01) {
    g.bezier([780, 190], [780, 210], [780, 215], [780, 232], P.gold, {
      st: 2.6,
      a: tRmsEq * 0.85,
      t: tRmsEq,
      arrow: true,
      glow: 8,
    });
    g.tex(`\\mathrm{RMSNorm}(z) = \\textcolor{${P.gold}}{\\gamma} \\cdot \\frac{z}{\\sqrt{\\frac{1}{m}\\sum_{i=1}^{m} z_i^2}}`,
      780,
      305,
      36,
      'formula',
      {
        color: P.white,
        a: clamp(tRmsEq * 1.15),
        write: tRmsEq,
      },
    );
  }

  // Right-Top Minimalist LLM Badges: LLaMA, Qwen & RMSNorm (2019)
  if (tLlm > 0.01) {
    g.rect([1360, 240, 200, 62], P.cyan, 2.0, tLlm * 0.88, true, false, 8);
    safeText(g, 'LLaMA', 1460, 271, 26, 'anchor', {color: P.cyan, a: tLlm * 0.96, weight: 700});

    g.rect([1590, 240, 200, 62], P.purple, 2.0, tLlm * 0.88, true, false, 8);
    safeText(g, 'Qwen', 1690, 271, 26, 'anchor', {color: P.purple, a: tLlm * 0.96, weight: 700});
  }
  if (tRmsName > 0.01) {
    safeText(g, 'RMSNorm (2019)', 1575, 340, 23, 'anchor', {
      color: P.gold,
      a: tRmsName * 0.94,
      weight: 700,
    });
    safeText(g, 'Zhang & Sennrich', 1575, 372, 20, 'source', {
      color: P.gloss,
      a: tRmsName * 0.82,
    });
  }

  // Bottom-Left Geometric Stage (x = 135..890, y = 435..835): Pure Radial Projection vs Shift
  const gCx = 465;
  const gCy = 665;
  const rmsR = 132;
  const geoA = Math.max(intro * 0.45, tDrop * 0.78, tRmsEq);
  if (geoA > 0.01) {
    // Coordinate axes
    g.line([180, gCy, 785, gCy], P.axis, 1.8, geoA * 0.65, true, true);
    g.line([gCx, 825, gCx, 465], P.axis, 1.8, geoA * 0.65, true, true);
    // RMS = 1 sphere
    drawRing(g, gCx, gCy, rmsR, P.cyan, {st: 2.8, a: geoA * 0.86, glow: 10, main: true});
    // Scaled gamma sphere when scaleOnly triggers
    if (tScale > 0.01) {
      drawRing(g, gCx, gCy, rmsR * 1.24, P.gold, {
        st: 2.6,
        a: tScale * 0.9,
        glow: 12,
        main: true,
      });
    }

    // Raw vector z pointing to (gCx + 245, gCy - 140)
    const zx = gCx + 230;
    const zy = gCy - 148;
    const zLen = Math.hypot(zx - gCx, zy - gCy);
    const ux = (zx - gCx) / zLen;
    const uy = (zy - gCy) / zLen;

    g.line([gCx, gCy, zx, zy], P.lightCyan, 3.0, geoA * 0.82, true, false, false, 6);
    drawGlowDot(g, zx, zy, 6.0, P.lightCyan, {a: geoA * 0.9, glow: 8});
    g.tex('z', zx + 20, zy - 8, 26, 'formula', {color: P.lightCyan, a: geoA * 0.94});

    // Pure radial projection ray onto RMS sphere, then scaled by gamma
    const curRadius = mix(rmsR, rmsR * 1.24, tScale);
    const px = gCx + ux * curRadius;
    const py = gCy + uy * curRadius;
    if (tRmsEq > 0.01) {
      g.line([zx, zy, px, py], P.gold, 2.6, tRmsEq * 0.9, true, false, true, 8);
      g.line([gCx, gCy, px, py], P.gold, 4.0, tRmsEq * 0.96, true, false, false, 12);
      drawGlowDot(g, px, py, 7.2, P.gold, {a: tRmsEq * 0.98, glow: 14});
    }

    // Vector RMS readout pill-free label
    safeText(g, 'Pure Radial Scaling', 465, 845, 22, 'anchor', {
      color: P.gold,
      a: Math.max(tRmsEq * 0.65, tScale) * 0.94,
      weight: 700,
    });
    g.tex(`\\mathrm{RMS}(z) = ${LN_RMS.toFixed(2)}`, 270, 505, 23, 'formula', {
      color: P.cyan,
      a: geoA * 0.88,
    });
  }

  // Bottom-Right Stage (x = 970..1810, y = 455..835): Lean Pipeline Comparison
  const pipeA = Math.max(tDrop * 0.5, tSave);
  if (pipeA > 0.01) {
    // Row 1 (Dimmed): LayerNorm 5-op chain
    const lnSteps = ['Mean', 'Subtract', 'Variance', 'Scale', 'Shift'];
    const bx0 = 980;
    const bw = 148;
    const gap = 18;
    const yLn = 505;
    safeText(g, 'LayerNorm', bx0, yLn - 34, 21, 'anchor', {
      color: P.gloss,
      a: pipeA * 0.72,
      align: 'left',
    });
    for (let i = 0; i < lnSteps.length; i++) {
      const x = bx0 + i * (bw + gap);
      const dropped = i === 0 || i === 1 || i === 4;
      const col = dropped ? P.coral : P.axis;
      const al = dropped ? pipeA * 0.35 : pipeA * 0.62;
      g.rect([x, yLn, bw, 56], col, 1.6, al, i === 0 || i === 4, dropped);
      safeText(g, lnSteps[i], x + bw * 0.5, yLn + 28, 20, 'gloss', {
        color: col,
        a: al + 0.15,
      });
    }

    // Row 2 (Radiant): RMSNorm 3-op lean chain
    const rmsSteps = ['Mean Square', 'Divide RMS', 'Scale'];
    const yRms = 670;
    const rw = 248;
    const rGap = 32;
    safeText(g, 'RMSNorm', bx0, yRms - 34, 23, 'anchor', {
      color: P.gold,
      a: pipeA * 0.96,
      align: 'left',
      weight: 700,
    });
    for (let i = 0; i < rmsSteps.length; i++) {
      const x = bx0 + i * (rw + rGap);
      const col = i === 2 ? P.gold : P.cyan;
      g.gradRect([x, yRms, rw, 66], col, P.bg, {
        dir: 'y',
        line: col,
        st: 2.2,
        a: pipeA * 0.88,
        glow: 8 * tSave,
        main: i === 0 || i === 2,
      });
      safeText(g, rmsSteps[i], x + rw * 0.5, yRms + 33, 22, 'anchor', {
        color: P.white,
        a: pipeA * 0.96,
        weight: 700,
      });
      if (i < 2) {
        g.line([x + rw + 4, yRms + 33, x + rw + rGap - 4, yRms + 33], P.gold, 2.2, pipeA * 0.85, true);
      }
    }

    // Mini RMS-normalized output bar strip preview below
    drawVectorBars(g, LN_RMS_Z, {
      x0: 1120,
      x1: 1660,
      yZero: 816,
      pxPerUnit: 24,
      color: P.gold,
      negColor: P.cyan,
      a: tSave * 0.82,
      glow: 6,
      main: false,
    });
  }
}

// ===========================================================================
// s05 · batchnorm_groupnorm_contrast (2599f)
// Three cinema3d.ts 3D activation tensor cubes (N x C x M): BN vs GN vs LN
// ===========================================================================
function batchnormGroupnormContrast(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tFam = on(b, 'family', 56);
  const tBn = on(b, 'bn', 66);
  const tGn = on(b, 'gn', 66);
  const tVis = on(b, 'visionRule', 52);
  const tLn = on(b, 'lnRule', 66);

  // Bounded gentle yaw settle early in scene, 100% locked before first & second stableFrames!
  const yaw = mix(-0.68, -0.58, tFam);
  const pitch = 0.44;
  const toCam = cameraLookDir(yaw, pitch);

  type CubeConfig = {
    cx: number;
    title: string;
    sub: string;
    domain: string;
    accent: string;
    activeT: number;
    emphasis: number;
    isHighlighted: (n: number, c: number, m: number) => boolean;
  };

  // Voxel grid: N (batch, x: 0..3), C (channel, y: 0..3), M (spatial/feature, z: 0..3)
  const cubes: readonly CubeConfig[] = [
    {
      cx: 355,
      title: 'BatchNorm',
      sub: 'Ioffe & Szegedy (2015)',
      domain: 'Vision',
      accent: P.cyan,
      activeT: tBn,
      emphasis: Math.max(tBn * 0.85, tVis),
      isHighlighted: (_n, c, _m) => c === 1, // Across all N & M for one channel C
    },
    {
      cx: 960,
      title: 'GroupNorm',
      sub: 'Wu & He (2018)',
      domain: 'Vision',
      accent: P.purple,
      activeT: tGn,
      emphasis: Math.max(tGn * 0.85, tVis),
      isHighlighted: (n, c, _m) => n === 0 && (c === 1 || c === 2), // Single N, channel group, all M
    },
    {
      cx: 1565,
      title: 'LayerNorm / RMSNorm',
      sub: 'Per-Token Features',
      domain: 'LLMs',
      accent: P.gold,
      activeT: Math.max(intro * 0.45, tLn),
      emphasis: tLn,
      isHighlighted: (n, _c, _m) => n === 0, // Single N, all C and all M
    },
  ];

  const N = 4;
  const C = 4;
  const M = 4;
  const cell = 0.62;
  const pad = 0.05;
  const half = (N * cell) * 0.5;

  for (let ci = 0; ci < cubes.length; ci++) {
    const cfg = cubes[ci];
    const baseA = Math.max(intro * 0.62, tFam * 0.86, cfg.activeT);
    const cam = makeCam3D({
      yaw,
      pitch,
      dist: 6.9,
      cx: cfg.cx,
      cy: 425,
      scale: 760,
      target: [0, 0, 0],
    });

    // Collect all 64 voxels into one painter-sorted face pass per cube
    const faces: Face3D[] = [];
    for (let ix = 0; ix < N; ix++) {
      for (let iy = 0; iy < C; iy++) {
        for (let iz = 0; iz < M; iz++) {
          const hit = cfg.isHighlighted(ix, iy, iz);
          const x0 = -half + ix * cell + pad;
          const x1 = -half + (ix + 1) * cell - pad;
          const y0 = -half + iy * cell + pad;
          const y1 = -half + (iy + 1) * cell - pad;
          const z0 = -half + iz * cell + pad;
          const z1 = -half + (iz + 1) * cell - pad;

          const hiA = hit ? mix(0.24, 0.94, cfg.activeT) : mix(0.24, 0.14, cfg.activeT);
          const fill = hit ? cfg.accent : P.axis;
          const line = hit ? P.white : P.gloss;
          collectBoxFaces3D(
            cam,
            toCam,
            {
              x0,
              y0,
              z0,
              x1,
              y1,
              z1,
              fill,
              line,
              st: hit ? 1.45 : 0.8,
              a: baseA * hiA,
              fillAlpha: hit ? 0.82 : 0.25,
              glow: hit ? 8 * cfg.activeT : 0,
              main: ix === 0 || ix === N - 1 || iz === 0 || iz === M - 1,
            },
            faces,
          );
        }
      }
    }
    flushFaces3D(g, faces);

    // Crisp 3D Axis labels (N, C, M) anchored cleanly outside cube perimeter
    const axOrigin = cam.project([-half - 0.14, -half - 0.14, -half - 0.14]);
    const axN = cam.project([half + 0.34, -half - 0.14, -half - 0.14]);
    const axC = cam.project([-half - 0.14, half + 0.34, -half - 0.14]);
    const axM = cam.project([-half - 0.14, -half - 0.14, half + 0.42]);
    if (axOrigin.visible && axN.visible && axC.visible && axM.visible) {
      g.line([axOrigin.x, axOrigin.y, axN.x, axN.y], P.gloss, 1.8, baseA * 0.72, true);
      g.line([axOrigin.x, axOrigin.y, axC.x, axC.y], P.gloss, 1.8, baseA * 0.72, true);
      g.line([axOrigin.x, axOrigin.y, axM.x, axM.y], P.gloss, 1.8, baseA * 0.72, true);
      g.tex('N', axN.x + 16, axN.y + 8, 22, 'formula', {color: P.gloss, a: baseA * 0.9});
      g.tex('C', axC.x - 18, axC.y + 8, 22, 'formula', {color: P.gloss, a: baseA * 0.9});
      g.tex('M', axM.x - 18, axM.y - 16, 22, 'formula', {color: P.gloss, a: baseA * 0.9});
    }

    // Top Title & Citation
    safeText(g, cfg.title, cfg.cx, 128, 28, 'anchor', {
      color: cfg.accent,
      a: baseA * 0.96,
      weight: 700,
    });
    safeText(g, cfg.sub, cfg.cx, 166, 20, 'source', {
      color: P.gloss,
      a: Math.max(intro * 0.35, cfg.activeT) * 0.85,
    });

    // Bottom Domain Tag (well above y = 890)
    const domA = Math.max(cfg.activeT * 0.6, cfg.emphasis);
    if (domA > 0.01) {
      g.rect([cfg.cx - 110, 748, 220, 48], cfg.accent, 2.0, domA * 0.82, false, false, 8 * cfg.emphasis);
      safeText(g, cfg.domain, cfg.cx, 772, 23, 'anchor', {
        color: P.white,
        a: domA * 0.96,
        weight: 700,
      });
    }
  }

  // Subtle bracket grouping Vision pipelines (BN + GN) at bottom when visionRule triggers
  if (tVis > 0.01) {
    g.line([250, 822, 1065, 822], P.cyan, 2.0, tVis * 0.75, false, false);
    safeText(g, 'Convolutional Vision Pipelines', 658, 848, 21, 'gloss', {
      color: P.lightCyan,
      a: tVis * 0.92,
    });
  }
  if (tLn > 0.01) {
    g.line([1400, 822, 1730, 822], P.gold, 2.0, tLn * 0.82, false, false);
    safeText(g, 'Variable-Length Sequences', 1565, 848, 21, 'gloss', {
      color: P.gold,
      a: tLn * 0.94,
    });
  }
}

// ===========================================================================
// s06 · scale_invariance_forward_and_grad (2683f)
// Left: alpha*z stretches 5x through LN funnel -> identical output!
// Right: Deep stack (r-1 scale-invariant + unnormalized W_last) + 1/alpha grad lever
// ===========================================================================
function scaleInvarianceForwardAndGrad(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tProp = on(b, 'prop', 52);
  const tMult = on(b, 'multAlpha', 88);
  const tCancel = on(b, 'cancels', 58);
  const tComp = on(b, 'compose', 56);
  const tLast = on(b, 'lastLayer', 64);
  const tGrad = on(b, 'gradCaveat', 76);

  // Top unified MathJax equation (writes smoothly at compose cue)
  if (tComp > 0.01) {
    g.tex(`\\mathrm{LN}\\!\\left(\\mathrm{MM}_{\\textcolor{${P.gold}}{\\alpha} W,\\,\\textcolor{${P.gold}}{\\alpha} b}(z)\\right) = \\mathrm{LN}\\!\\left(\\mathrm{MM}_{W,\\,b}(z)\\right) \\quad (\\alpha > 0)`,
      960,
      110,
      33,
      'formula',
      {
        color: P.white,
        a: clamp(tComp * 1.15),
        write: tComp,
      },
    );
  }

  // ---- LEFT ZONE (x = 95..950): Scale-Invariance Funnel ----
  const alphaVal = mix(1.0, 5.0, tMult);
  const yBase = 535;

  // Input scaled vector alpha * z (bars stretch dramatically by 5x!)
  const scaledVals = SCALE_DEMO_Z.map((v) => v * mix(1.0, 2.45, tMult));
  drawVectorBars(g, scaledVals, {
    x0: 115,
    x1: 355,
    yZero: yBase,
    pxPerUnit: 82,
    color: P.gold,
    negColor: P.orange,
    a: Math.max(intro * 0.85, tProp),
    glow: 10 * tMult,
    main: true,
  });
  // Magnifier readout above input
  g.tex(
    tMult > 0.05
      ? `\\textcolor{${P.gold}}{\\alpha} = ${alphaVal.toFixed(1)}\\times`
      : 'z',
    235,
    245,
    28,
    'formula',
    {color: P.gold, a: Math.max(intro * 0.8, tMult) * 0.96},
  );
  safeText(g, 'Scaled Input', 235, 765, 22, 'anchor', {
    color: P.gold,
    a: intro * 0.88,
    weight: 700,
  });

  // Central Geometric LN Funnel (trapezoid polygon + luminous cancellation equation)
  const fx0 = 405;
  const fx1 = 625;
  const funnelA = Math.max(intro * 0.72, tProp);
  g.poly(
    [
      [fx0, 320],
      [fx1, 415],
      [fx1, 615],
      [fx0, 710],
    ],
    {
      fill: P.cyan,
      line: P.cyan,
      st: 2.6,
      a: funnelA * 0.88,
      fillAlpha: 0.16,
      glow: 10 * tCancel,
      main: true,
    },
  );
  g.tex('\\mathrm{LN}', (fx0 + fx1) * 0.5, 470, 32, 'formula', {
    color: P.cyan,
    a: funnelA * 0.96,
  });
  if (tCancel > 0.01) {
    g.tex(`\\frac{\\textcolor{${P.gold}}{\\alpha}(z - \\hat{\\mu})}{\\textcolor{${P.gold}}{\\alpha}\\,\\hat{\\sigma}}`,
      (fx0 + fx1) * 0.5,
      555,
      26,
      'formula',
      {color: P.white, a: tCancel * 0.96},
    );
    // Clean diagonal cancellation slashes dead-center over the two golden alphas
    g.line([460, 548, 480, 526], P.coral, 2.6, tCancel * 0.94, false, false, false, 6);
    g.line([487, 588, 507, 566], P.coral, 2.6, tCancel * 0.94, false, false, false, 6);
  }
  g.line([362, yBase, fx0 - 6, yBase], P.gold, 2.6, funnelA * 0.85, true);
  g.line([fx1 + 6, yBase, 668, yBase], P.green, 2.6, funnelA * 0.9, true);

  // Output Vector LN(alpha * z) === LN(z) — 100% motionless & invariant!
  drawVectorBars(g, SCALE_DEMO_LN, {
    x0: 682,
    x1: 922,
    yZero: yBase,
    pxPerUnit: 78,
    color: P.green,
    negColor: P.cyan,
    a: Math.max(intro * 0.8, tCancel),
    glow: 12 * tCancel,
    main: true,
  });
  g.tex('\\mathrm{LN}(\\alpha z) = \\mathrm{LN}(z)', 802, 245, 25, 'formula', {
    color: P.green,
    a: Math.max(intro * 0.45, tCancel) * 0.96,
  });
  safeText(g, 'Identical Output', 802, 765, 22, 'anchor', {
    color: P.green,
    a: Math.max(intro * 0.45, tCancel) * 0.94,
    weight: 700,
  });

  // Subtle vertical divider
  g.line([975, 200, 975, 835], P.axis, 1.5, intro * 0.35, false, false, true);

  // ---- RIGHT ZONE (x = 1015..1845): Deep Stack + Unnormalized W_last + Gradient Caveat ----
  const stackA = Math.max(intro * 0.3, tComp * 0.65, tLast);
  if (stackA > 0.01) {
    safeText(g, 'Network Depth', 1425, 220, 24, 'anchor', {
      color: P.white,
      a: stackA * 0.92,
      weight: 700,
    });
    const layers = [
      {tex: 'W^{[1]} + \\mathrm{LN}', inv: true},
      {tex: 'W^{[2]} + \\mathrm{LN}', inv: true},
      {tex: 'W^{[r-1]} + \\mathrm{LN}', inv: true},
      {tex: 'W_{\\mathrm{last}}', inv: false},
    ];
    const lx0 = 1025;
    const lw = 182;
    const lGap = 24;
    const ly = 290;
    const lh = 92;
    for (let i = 0; i < layers.length; i++) {
      const x = lx0 + i * (lw + lGap);
      const col = layers[i].inv ? P.cyan : P.gold;
      const glow = layers[i].inv ? 8 * tComp : 14 * tLast;
      g.gradRect([x, ly, lw, lh], col, P.bg, {
        dir: 'y',
        line: col,
        st: layers[i].inv ? 2.0 : 2.8,
        a: stackA * (layers[i].inv ? 0.84 : Math.max(0.55, tLast)),
        glow,
        main: i === 0 || i === 3,
      });
      g.tex(layers[i].tex, x + lw * 0.5, ly + lh * 0.5, 22, 'formula', {
        color: P.white,
        a: stackA * 0.96,
      });
      if (i < layers.length - 1) {
        g.line([x + lw + 3, ly + lh * 0.5, x + lw + lGap - 3, ly + lh * 0.5], P.gloss, 2.0, stackA * 0.78, true);
      }
    }
    // Grouping labels underneath layers 1..r-1 vs W_last
    g.line([1030, 412, 1612, 412], P.cyan, 2.0, stackA * 0.8);
    safeText(g, 'Scale-Invariant', 1321, 442, 22, 'anchor', {
      color: P.cyan,
      a: stackA * 0.94,
      weight: 700,
    });
    g.line([1645, 412, 1825, 412], P.gold, 2.2, Math.max(stackA * 0.5, tLast) * 0.95);
    safeText(g, 'Unnormalized', 1735, 442, 21, 'anchor', {
      color: P.gold,
      a: Math.max(stackA * 0.5, tLast) * 0.96,
      weight: 700,
    });
  }

  // Lower-Right Gradient Caveat Apparatus (y = 520..835): Inverted Scale Bar (W * alpha => Grad * 1/alpha)
  if (tGrad > 0.01) {
    const gA = tGrad;
    g.rect([1025, 515, 800, 315], P.coral, 2.0, gA * 0.72, true, false, 6);
    safeText(g, 'Gradient Caveat', 1425, 550, 24, 'anchor', {
      color: P.coral,
      a: gA * 0.96,
      weight: 700,
    });

    // Two opposing horizontal meter bars: Weight Scale rises (x alpha), Gradient Norm drops (x 1/alpha)
    const barX = 1235;
    const barMaxW = 450;
    const wFrac = mix(0.28, 0.92, gA);
    const gradFrac = mix(0.88, 0.22, gA);

    safeText(g, 'Weights', 1205, 622, 22, 'anchor', {color: P.gold, a: gA * 0.92, align: 'right'});
    g.gradRect([barX, 602, barMaxW * wFrac, 38], P.gold, P.orange, {
      dir: 'x',
      line: P.gold,
      st: 1.6,
      a: gA * 0.92,
      glow: 8,
      main: false,
    });
    g.tex('\\times\\,\\alpha', barX + barMaxW * wFrac + 18, 621, 24, 'formula', {
      color: P.gold,
      a: gA * 0.96,
      align: 'left',
    });

    safeText(g, 'Gradients', 1205, 696, 22, 'anchor', {color: P.coral, a: gA * 0.92, align: 'right'});
    g.gradRect([barX, 676, barMaxW * gradFrac, 38], P.coral, P.magenta, {
      dir: 'x',
      line: P.coral,
      st: 1.6,
      a: gA * 0.92,
      glow: 8,
      main: false,
    });
    g.tex('\\times\\,\\frac{1}{\\alpha}', barX + barMaxW * gradFrac + 18, 695, 24, 'formula', {
      color: P.coral,
      a: gA * 0.96,
      align: 'left',
    });

    g.tex(`\\|\\nabla_{\\textcolor{${P.gold}}{\\alpha} W} J\\| = \\frac{1}{\\textcolor{${P.coral}}{\\alpha}}\\|\\nabla_{W} J\\|`,
      1425,
      782,
      27,
      'formula',
      {color: P.white, a: gA * 0.96},
    );
  }
}

// ===========================================================================
// s07 · conv1d_sliding_filter (2556f)
// Zero-padded 1D signal z_1..z_m + sliding golden k=2l+1 filter -> Conv1D-S(z)
// ===========================================================================
function conv1dSlidingFilter(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tConv = on(b, 'convIntro', 50);
  const tEq = on(b, 'conv1ds', 54);
  const tFilt = on(b, 'filterW', 54);
  const tPad = on(b, 'padZeros', 58);
  // Continuous floating-point slide across indices 0 -> 5, finishing cleanly at frame 2430 (0 shimmer in tail!)
  const tSlide = on(b, 'slide', 330);

  // Top unified MathJax equation
  if (tEq > 0.01) {
    g.tex(`\\mathrm{Conv1D\\text{-}S}(z)_i = \\sum_{j=1}^{2\\ell+1} \\textcolor{${P.gold}}{w_j}\\, \\textcolor{${P.cyan}}{z_{i-\\ell+(j-1)}}`,
      960,
      115,
      36,
      'formula',
      {
        color: P.white,
        a: clamp(tEq * 1.15),
        write: tEq,
      },
    );
  }

  // Geometry of 12 slots: [padL=0] [z1..z10 = 1..10] [padR=11]
  const m = CONV1D_SIGNAL.length; // 10
  const totalSlots = m + 2; // 12
  const cellW = 122;
  const cellH = 82;
  const xStart = 960 - (totalSlots * cellW) * 0.5; // 228
  const yIn = 278;
  const yOut = 640;

  // Floating-point center slot index: rests at slot 1 (i=0) until slide, glides smoothly to slot 6 (i=5)
  const activeIdxFloat = mix(0, 5, tSlide); // 0..5 (corresponding to output index i = 0..5, input slot 1..6)
  const activeSlotFloat = activeIdxFloat + 1;

  // Input Signal Strip (slots 1..10) + Zero Padding (slots 0 and 11)
  const stripA = Math.max(intro * 0.82, tConv);
  for (let slot = 0; slot < totalSlots; slot++) {
    const sx = xStart + slot * cellW;
    const isPad = slot === 0 || slot === totalSlots - 1;
    const cellA = isPad ? tPad * 0.85 : stripA;
    if (cellA <= 0.005) continue;

    // Proximity boost when inside the sliding 3-tap window
    const dist = Math.abs(slot - activeSlotFloat);
    const inWin = clamp(1 - Math.max(0, dist - 1.0) / 0.55) * tFilt;

    if (isPad) {
      g.rect([sx + 4, yIn, cellW - 8, cellH], P.axis, 2.0, cellA * 0.82, slot === 0 || slot === totalSlots - 1, true);
      g.tex('0', sx + cellW * 0.5, yIn + cellH * 0.5, 26, 'number', {
        color: P.gloss,
        a: cellA * 0.88,
      });
    } else {
      const sigIdx = slot - 1;
      const val = CONV1D_SIGNAL[sigIdx];
      g.gradRect([sx + 4, yIn, cellW - 8, cellH], P.cyan, P.bg, {
        dir: 'y',
        line: P.cyan,
        st: 1.6,
        a: cellA * mix(0.62, 0.94, inWin),
        glow: 0,
        main: sigIdx === 0 || sigIdx === m - 1,
      });
      if (inWin > 0.01) {
        g.rect([sx + 4, yIn, cellW - 8, cellH], P.gold, 2.6, cellA * inWin * 0.92, false, false, 8 * inWin);
      }
      // Mini internal signal bar + crisp index
      const barH = val * 34;
      g.gradRect([sx + 22, yIn + cellH - 12 - barH, cellW - 44, barH], P.lightCyan, P.blue, {
        dir: 'y',
        line: P.lightCyan,
        st: 1.0,
        a: cellA * 0.55,
        main: false,
      });
      g.tex(`z_{${sigIdx + 1}}`, sx + cellW * 0.5, yIn + 24, 22, 'formula', {
        color: P.white,
        a: cellA * 0.95,
      });
    }
  }

  // Zero Padding labels on both flanks
  if (tPad > 0.01) {
    safeText(g, 'Zero Pad', xStart + cellW * 0.5, yIn - 28, 20, 'gloss', {
      color: P.gloss,
      a: tPad * 0.88,
    });
    safeText(g, 'Zero Pad', xStart + (totalSlots - 0.5) * cellW, yIn - 28, 20, 'gloss', {
      color: P.gloss,
      a: tPad * 0.88,
    });
  }

  // Sliding Golden Filter Window (width k = 3 cells) — PURE floating-point X!
  if (tFilt > 0.01) {
    const winX = xStart + (activeSlotFloat - 1) * cellW;
    const winW = 3 * cellW;
    const winCx = winX + winW * 0.5;

    // Outer luminous golden filter bracket box
    g.rect([winX, yIn - 8, winW, cellH + 16], P.gold, 3.2, tFilt * 0.96, true, false, 14);

    // Filter weights badge strip right above the window
    const wColors = [P.cyan, P.gold, P.green];
    for (let j = 0; j < 3; j++) {
      const wx = winX + (j + 0.5) * cellW;
      g.tex(`w_{${j + 1}}`, wx, yIn - 36, 25, 'formula', {
        color: wColors[j],
        a: tFilt * 0.98,
      });
      // Luminous weighted-sum rays converging from the 3 taps to the Sigma node
      const sumX = winCx;
      const sumY = 505;
      g.bezier(
        [wx, yIn + cellH + 10],
        [wx, yIn + cellH + 78],
        [sumX, sumY - 62],
        [sumX, sumY - 32],
        wColors[j],
        {
          st: 2.6,
          a: tFilt * 0.88,
          t: tFilt,
          arrow: false,
          glow: 8,
          main: false,
        },
      );
      safeText(g, CONV1D_WEIGHTS[j].toFixed(2), wx + (j - 1) * 14, yIn + cellH + 38, 20, 'number', {
        color: wColors[j],
        a: tFilt * 0.78,
      });
    }

    // Glowing Sigma summation hub & downward arrow into active output cell
    const sumX = winCx;
    const sumY = 505;
    drawRing(g, sumX, sumY, 28, P.gold, {st: 2.8, a: tFilt * 0.96, glow: 12});
    g.tex('\\Sigma', sumX, sumY, 28, 'formula', {color: P.gold, a: tFilt * 0.98});
    g.line([sumX, sumY + 30, sumX, yOut - 10], P.gold, 3.0, tFilt * 0.96, true, true, false, 10);

    // Compact filter dimension specification on far right
    g.tex('w \\in \\mathbb{R}^{k},\\quad k = 2\\ell + 1 \\ll m', 1480, 505, 25, 'formula', {
      color: P.gold,
      a: tFilt * 0.94,
    });
    safeText(g, '1D Filter', 1480, 456, 22, 'anchor', {
      color: P.white,
      a: tFilt * 0.9,
      weight: 700,
    });
  }

  // Output Signal Strip Conv1D-S(z)_1 .. Conv1D-S(z)_10 (fills smoothly as filter glides across!)
  const outA = Math.max(intro * 0.35, tFilt * 0.78);
  for (let i = 0; i < m; i++) {
    const sx = xStart + (i + 1) * cellW;
    const filled = clamp((activeIdxFloat - i + 0.65) / 0.65) * tFilt;
    const isCurrent = clamp(1 - Math.abs(activeIdxFloat - i) / 0.65) * tFilt;
    const val = CONV1D_OUTPUT[i];
    g.rect([sx + 4, yOut, cellW - 8, cellH], P.axis, 1.4, outA * 0.36, i === 0 || i === m - 1);
    if (filled > 0.01) {
      g.gradRect([sx + 4, yOut, cellW - 8, cellH], P.green, P.bg, {
        dir: 'y',
        line: P.green,
        st: 1.8,
        a: outA * filled * 0.9,
        glow: 0,
        main: false,
      });
    }
    if (isCurrent > 0.01) {
      g.rect([sx + 4, yOut, cellW - 8, cellH], P.gold, 2.8, outA * isCurrent * 0.96, false, false, 10 * isCurrent);
    }
    if (filled > 0.05) {
      const barH = val * 34;
      g.gradRect([sx + 22, yOut + cellH - 12 - barH, cellW - 44, barH], P.green, P.cyan, {
        dir: 'y',
        line: P.green,
        st: 1.0,
        a: filled * 0.65,
        main: false,
      });
      safeText(g, val.toFixed(2), sx + cellW * 0.5, yOut + 26, 20, 'number', {
        color: P.white,
        a: filled * 0.92,
      });
    }
  }
  g.tex('\\mathrm{Conv1D\\text{-}S}(z)', 960, 774, 27, 'formula', {
    color: P.green,
    a: outA * 0.95,
  });
  safeText(g, 'Local Weighted Sum', 960, 822, 22, 'gloss', {
    color: P.gloss,
    a: Math.max(tFilt * 0.5, tSlide) * 0.9,
  });
}

// ===========================================================================
// s08 · conv_vs_dense_params_question (2582f + 180f hold, kind='question')
// Question #4: Dense m x m matrix (m^2 params, O(m^2)) vs Mystery Conv matrix
// CRITICAL: Keep y = 760..1080 pure black around (960, 843) for countdown ring!
// ===========================================================================
function convVsDenseParamsQuestion(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tComp = on(b, 'compare', 48);
  const tDense = on(b, 'denseM2', 64);
  const tM2 = on(b, 'mSquared', 52);
  const tBlow = on(b, 'blowup', 56);
  const tQ = on(b, 'question', 58);
  const tLin = on(b, 'linearM', 54);

  const n = 8;
  const cell = 48;
  const matW = n * cell; // 384
  const matH = n * cell; // 384
  const matY = 210;

  // ---- LEFT PANEL: Dense m x m Matrix MM (x = 240..624) ----
  const lx0 = 268;
  const lCx = lx0 + matW * 0.5; // 460
  const leftA = Math.max(intro * 0.85, tComp);

  safeText(g, 'Dense Matrix MM', lCx, 118, 28, 'anchor', {
    color: P.cyan,
    a: leftA * 0.96,
    weight: 700,
  });
  g.tex('m \\times m', lCx, 166, 25, 'formula', {
    color: P.gloss,
    a: leftA * 0.88,
  });

  // Matrix brackets
  drawBracket(g, lx0 - 16, matY - 8, matY + matH + 8, 'left', {
    color: P.white,
    st: 2.8,
    a: leftA * 0.92,
    hook: 16,
    main: true,
  });
  drawBracket(g, lx0 + matW + 16, matY - 8, matY + matH + 8, 'right', {
    color: P.white,
    st: 2.8,
    a: leftA * 0.92,
    hook: 16,
    main: true,
  });

  // Dense grid: every single cell carries an independent learnable weight!
  const denseGlow = tBlow * 0.7;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const shade = denseWeightShade(r, c);
      const cellReveal = ease((tDense * 1.4 - ((r + c) / (2 * n)) * 0.4) / 0.6);
      const cellA = leftA * mix(0.28, shade, cellReveal);
      const col = shade > 0.66 ? P.cyan : shade > 0.44 ? P.blue : P.lightCyan;
      g.gradRect(
        [lx0 + c * cell + 3, matY + r * cell + 3, cell - 6, cell - 6],
        col,
        P.bg,
        {
          dir: 'y',
          line: tBlow > 0.3 && (r + c) % 3 === 0 ? P.coral : col,
          st: 1.2,
          a: cellA,
          glow: 4 * denseGlow,
          main: (r === 0 && c === 0) || (r === n - 1 && c === n - 1),
        },
      );
    }
  }

  // Left complexity metrics (y = 650..715 — safely above y = 760!)
  const m2A = Math.max(leftA * 0.45, tM2);
  g.tex(`\\textcolor{${P.cyan}}{m^2}\\ \\text{Params} \\quad\\cdot\\quad \\textcolor{${P.coral}}{O(m^2)}\\ \\text{Ops}`,
    lCx,
    662,
    29,
    'formula',
    {color: P.white, a: m2A * 0.96},
  );
  if (tBlow > 0.01) {
    safeText(g, 'Quadratic Blowup', lCx, 718, 22, 'anchor', {
      color: P.coral,
      a: tBlow * 0.94,
      weight: 700,
    });
  }

  // ---- CENTER DIVIDER (strictly y = 195..615 so bottom center is 100% pure black!) ----
  g.line([960, 200, 960, 385], P.axis, 1.8, intro * 0.5, false, false, true);
  safeText(g, 'vs', 960, 415, 26, 'anchor', {color: P.gold, a: intro * 0.9, weight: 700});
  g.line([960, 445, 960, 615], P.axis, 1.8, intro * 0.5, false, false, true);

  // ---- RIGHT PANEL: Compact k-Tap Filter + Mystery m x m Matrix Outline (x = 1268..1652) ----
  const rx0 = 1268;
  const rCx = rx0 + matW * 0.5; // 1460
  const rightA = Math.max(intro * 0.72, tComp);

  safeText(g, '1D Convolution', rCx, 118, 28, 'anchor', {
    color: P.gold,
    a: rightA * 0.96,
    weight: 700,
  });

  // Compact floating k=3 golden filter bar above the mystery matrix
  const filtCellW = 64;
  const filtX0 = rCx - (3 * filtCellW) * 0.5;
  const filtY = 148;
  const wCols = [P.cyan, P.gold, P.green];
  for (let j = 0; j < 3; j++) {
    g.gradRect([filtX0 + j * filtCellW + 2, filtY, filtCellW - 4, 42], wCols[j], P.bg, {
      dir: 'y',
      line: wCols[j],
      st: 2.0,
      a: rightA * 0.94,
      glow: 8,
      main: false,
    });
    g.tex(`w_{${j + 1}}`, filtX0 + (j + 0.5) * filtCellW, filtY + 21, 21, 'formula', {
      color: P.white,
      a: rightA * 0.96,
    });
  }

  // Mystery m x m matrix outline waiting for Toeplitz reveal in s09
  drawBracket(g, rx0 - 16, matY - 8, matY + matH + 8, 'left', {
    color: P.gold,
    st: 2.8,
    a: rightA * 0.92,
    hook: 16,
    glow: 8 * tQ,
    main: true,
  });
  drawBracket(g, rx0 + matW + 16, matY - 8, matY + matH + 8, 'right', {
    color: P.gold,
    st: 2.8,
    a: rightA * 0.92,
    hook: 16,
    glow: 8 * tQ,
    main: true,
  });
  g.rect([rx0, matY, matW, matH], P.axis, 1.6, rightA * 0.45, true, true);

  // Subtle dashed diagonal hint lines inside mystery box
  if (tQ > 0.01) {
    g.line([rx0 + 18, matY + 18, rx0 + matW - 18, matY + matH - 18], P.gold, 1.8, tQ * 0.34, false, false, true);
    g.line([rx0 + 66, matY + 18, rx0 + matW - 18, matY + matH - 66], P.green, 1.4, tQ * 0.26, false, false, true);
    g.line([rx0 + 18, matY + 66, rx0 + matW - 66, matY + matH - 18], P.cyan, 1.4, tQ * 0.26, false, false, true);
  }

  // Radiant golden '?' inside mystery matrix
  const qA = Math.max(rightA * 0.5, tQ);
  drawRing(g, rCx, matY + matH * 0.5, 58, P.gold, {
    st: 2.8,
    a: qA * 0.85,
    glow: 14 * tQ,
  });
  g.tex('?', rCx, matY + matH * 0.5, 68, 'question', {
    color: P.gold,
    a: qA * 0.98,
  });

  // Right target complexity metrics (y = 650..715 — safely above y = 760!)
  const linA = Math.max(tQ * 0.55, tLin);
  if (linA > 0.01) {
    g.tex(`\\textcolor{${P.gold}}{?}\\ \\text{Params} \\quad\\cdot\\quad \\textcolor{${P.green}}{\\text{Linear in } m}`,
      rCx,
      662,
      29,
      'formula',
      {color: P.white, a: linA * 0.96},
    );
    safeText(g, 'Structured Matrix?', rCx, 718, 22, 'anchor', {
      color: P.gold,
      a: linA * 0.94,
      weight: 700,
    });
  }
  // Bottom band y = 755..890 left 100% pure black so story.ts mounts #FFD43B hold timer cleanly at (960, 843)!
}

// ===========================================================================
// s09 · toeplitz_matrix_sharing (2545f, reveal)
// Banded Toeplitz matrix Q (k diagonal bands sharing w_1..w_3) + Qz + Complexity Collapse
// ===========================================================================
function toeplitzMatrixSharing(g: Stage, b: Clock) {
  const intro = b.intro(0.45);
  const tRev = on(b, 'reveal', 56);
  const tToep = on(b, 'toeplitz', 54);
  const tZeros = on(b, 'zeros', 60);
  const tSweep = on(b, 'shiftRight', 130);
  const tSlash = on(b, 'slash', 88);
  const tShiftInv = on(b, 'shiftInv', 56);

  // Top unified MathJax equation
  if (tToep > 0.01) {
    g.tex(`\\mathrm{Conv1D\\text{-}S}(z) = \\textcolor{${P.gold}}{Q}z, \\qquad \\textcolor{${P.gold}}{Q_{i,j} = Q_{i-1,j-1}}`,
      960,
      110,
      36,
      'formula',
      {
        color: P.white,
        a: clamp(tToep * 1.15),
        write: tToep,
      },
    );
  }

  // ---- LEFT-CENTER HERO: 8x8 Banded Toeplitz Matrix Q * z = Qz ----
  const n = 8;
  const cell = 64;
  const qx0 = 155;
  const qy0 = 228;
  const qSize = n * cell; // 512

  const matA = Math.max(intro * 0.88, tRev);
  drawBracket(g, qx0 - 16, qy0 - 8, qy0 + qSize + 8, 'left', {
    color: P.white,
    st: 2.8,
    a: matA * 0.94,
    hook: 16,
    main: true,
  });
  drawBracket(g, qx0 + qSize + 16, qy0 - 8, qy0 + qSize + 8, 'right', {
    color: P.white,
    st: 2.8,
    a: matA * 0.94,
    hook: 16,
    main: true,
  });

  // Render 8x8 entries: band |c - r| <= 1 lights up vividly in (cyan w1, gold w2, green w3); off-band dims to 0
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const cx = qx0 + c * cell;
      const cy = qy0 + r * cell;
      const diff = c - r;
      const inBand = Math.abs(diff) <= 1;

      if (inBand) {
        const bandCol = diff === -1 ? P.cyan : diff === 0 ? P.gold : P.green;
        const wSpec = diff === -1 ? {latex: 'w_1'} : diff === 0 ? {latex: 'w_2'} : {latex: 'w_3'};
        const diagProg = ease((tRev * 1.35 - (r / n) * 0.35) / 0.65);
        const aCell = matA * mix(0.25, 0.94, diagProg);
        g.gradRect([cx + 3, cy + 3, cell - 6, cell - 6], bandCol, P.bg, {
          dir: 'y',
          line: bandCol,
          st: 2.2,
          a: aCell,
          glow: 10 * diagProg,
          main: (r === 0 && c === 0) || (r === n - 1 && c === n - 1),
        });
        g.tex(wSpec.latex, cx + cell * 0.5, cy + cell * 0.5, 22, 'formula', {
          color: P.white,
          a: aCell,
        });
      } else {
        const zeroA = matA * mix(0.32, 0.42, tZeros);
        g.rect([cx + 4, cy + 4, cell - 8, cell - 8], P.axis, 1.0, zeroA * 0.45, false);
        g.tex('0', cx + cell * 0.5, cy + cell * 0.5, 20, 'number', {
          color: P.axis,
          a: zeroA,
        });
      }
    }
  }

  // Three golden/colored diagonal laser verification beams sweeping along Q_{i,j} = Q_{i-1,j-1}
  if (tSweep > 0.01) {
    const diagSpecs: readonly {r0: number; c0: number; r1: number; c1: number; col: string}[] = [
      {r0: 1, c0: 0, r1: n - 1, c1: n - 2, col: P.cyan},
      {r0: 0, c0: 0, r1: n - 1, c1: n - 1, col: P.gold},
      {r0: 0, c0: 1, r1: n - 2, c1: n - 1, col: P.green},
    ];
    for (const d of diagSpecs) {
      const x0 = qx0 + (d.c0 + 0.5) * cell;
      const y0 = qy0 + (d.r0 + 0.5) * cell;
      const x1 = qx0 + (d.c1 + 0.5) * cell;
      const y1 = qy0 + (d.r1 + 0.5) * cell;
      const ex = mix(x0, x1, tSweep);
      const ey = mix(y0, y1, tSweep);
      g.line([x0, y0, ex, ey], d.col, 3.0, tSweep * 0.72, false, false, false, 12);
      drawGlowDot(g, ex, ey, 6.0, d.col, {a: tSweep * 0.92, glow: 12});
    }
  }

  g.tex('\\textcolor{' + P.gold + '}{Q}\\ (m \\times m)', qx0 + qSize * 0.5, qy0 + qSize + 44, 26, 'formula', {
    color: P.white,
    a: matA * 0.94,
  });

  // Column Vector z right next to Q (x = 735..805)
  const zx0 = 742;
  const zw = 64;
  drawBracket(g, zx0 - 10, qy0 - 8, qy0 + qSize + 8, 'left', {
    color: P.cyan,
    st: 2.4,
    a: matA * 0.88,
    hook: 12,
  });
  drawBracket(g, zx0 + zw + 10, qy0 - 8, qy0 + qSize + 8, 'right', {
    color: P.cyan,
    st: 2.4,
    a: matA * 0.88,
    hook: 12,
  });
  for (let r = 0; r < n; r++) {
    const cy = qy0 + r * cell;
    g.gradRect([zx0 + 4, cy + 4, zw - 8, cell - 8], P.cyan, P.bg, {
      dir: 'x',
      line: P.cyan,
      st: 1.5,
      a: matA * 0.72,
      main: false,
    });
    g.tex(`z_{${r + 1}}`, zx0 + zw * 0.5, cy + cell * 0.5, 20, 'formula', {
      color: P.white,
      a: matA * 0.94,
    });
  }
  g.tex('z', zx0 + zw * 0.5, qy0 + qSize + 44, 26, 'formula', {
    color: P.cyan,
    a: matA * 0.94,
  });

  // = Output vector Qz (x = 898..966)
  g.tex('=', 852, qy0 + qSize * 0.5, 32, 'formula', {color: P.white, a: matA * 0.88});
  const ox0 = 898;
  drawBracket(g, ox0 - 10, qy0 - 8, qy0 + qSize + 8, 'left', {
    color: P.green,
    st: 2.4,
    a: matA * 0.88,
    hook: 12,
  });
  drawBracket(g, ox0 + zw + 10, qy0 - 8, qy0 + qSize + 8, 'right', {
    color: P.green,
    st: 2.4,
    a: matA * 0.88,
    hook: 12,
  });
  for (let r = 0; r < n; r++) {
    const cy = qy0 + r * cell;
    g.gradRect([ox0 + 4, cy + 4, zw - 8, cell - 8], P.green, P.bg, {
      dir: 'x',
      line: P.green,
      st: 1.5,
      a: matA * 0.75,
      main: false,
    });
    g.tex(`y_{${r + 1}}`, ox0 + zw * 0.5, cy + cell * 0.5, 20, 'formula', {
      color: P.white,
      a: matA * 0.94,
    });
  }
  g.tex('Qz', ox0 + zw * 0.5, qy0 + qSize + 44, 26, 'formula', {
    color: P.green,
    a: matA * 0.94,
  });

  // ---- RIGHT PANEL (x = 1095..1825, y = 230..790): Complexity Collapse Bars ----
  const compA = Math.max(intro * 0.32, tToep * 0.55, tSlash);
  if (compA > 0.01) {
    const baseLine = 685;
    const tallH = 355;

    // 1) Parameters Comparison: Dense m^2 -> Toeplitz k
    const pCx = 1275;
    safeText(g, 'Parameters', pCx, 248, 25, 'anchor', {
      color: P.white,
      a: compA * 0.94,
      weight: 700,
    });
    // Dense m^2 bar (dims as collapse completes)
    g.gradRect([pCx - 115, baseLine - tallH, 86, tallH], P.coral, P.bg, {
      dir: 'y',
      line: P.coral,
      st: 1.8,
      a: compA * mix(0.88, 0.36, tSlash),
      main: true,
    });
    g.tex('m^2', pCx - 72, baseLine - tallH - 26, 25, 'formula', {
      color: P.coral,
      a: compA * mix(0.95, 0.55, tSlash),
    });

    // Collapsing Toeplitz k bar (shrinks smoothly from tallH down to compact 46px!)
    const kH = mix(tallH, 48, tSlash);
    g.gradRect([pCx + 28, baseLine - kH, 86, kH], P.gold, P.orange, {
      dir: 'y',
      line: P.gold,
      st: 2.4,
      a: compA * 0.96,
      glow: 12 * tSlash,
      main: true,
    });
    g.tex('k', pCx + 71, baseLine - kH - 26, 28, 'formula', {
      color: P.gold,
      a: compA * 0.98,
    });
    if (tSlash > 0.05) {
      g.bezier([pCx - 22, baseLine - tallH + 40], [pCx + 24, baseLine - tallH + 140], [pCx + 52, baseLine - 150], [pCx + 70, baseLine - kH - 54], P.gold, {
        st: 2.4,
        a: tSlash * 0.9,
        t: tSlash,
        arrow: true,
        glow: 8,
      });
    }

    // 2) Compute Comparison: Dense O(m^2) -> Toeplitz O(km)
    const oCx = 1655;
    safeText(g, 'Operations', oCx, 248, 25, 'anchor', {
      color: P.white,
      a: compA * 0.94,
      weight: 700,
    });
    g.gradRect([oCx - 115, baseLine - tallH, 86, tallH], P.coral, P.bg, {
      dir: 'y',
      line: P.coral,
      st: 1.8,
      a: compA * mix(0.88, 0.36, tSlash),
      main: true,
    });
    g.tex('O(m^2)', oCx - 72, baseLine - tallH - 26, 24, 'formula', {
      color: P.coral,
      a: compA * mix(0.95, 0.55, tSlash),
    });

    const kmH = mix(tallH, 108, tSlash);
    g.gradRect([oCx + 28, baseLine - kmH, 86, kmH], P.green, P.cyan, {
      dir: 'y',
      line: P.green,
      st: 2.4,
      a: compA * 0.96,
      glow: 12 * tSlash,
      main: true,
    });
    g.tex('O(km)', oCx + 71, baseLine - kmH - 26, 26, 'formula', {
      color: P.green,
      a: compA * 0.98,
    });
    if (tSlash > 0.05) {
      g.bezier([oCx - 22, baseLine - tallH + 40], [oCx + 24, baseLine - tallH + 115], [oCx + 52, baseLine - 190], [oCx + 70, baseLine - kmH - 54], P.green, {
        st: 2.4,
        a: tSlash * 0.9,
        t: tSlash,
        arrow: true,
        glow: 8,
      });
    }

    // Shared baseline & bottom shift-invariant readout
    g.line([1110, baseLine, 1815, baseLine], P.gloss, 2.0, compA * 0.72);
    safeText(g, 'Dense', pCx - 72, baseLine + 28, 20, 'gloss', {color: P.gloss, a: compA * 0.8});
    safeText(g, 'Toeplitz', pCx + 71, baseLine + 28, 20, 'anchor', {color: P.gold, a: compA * 0.95});
    safeText(g, 'Dense', oCx - 72, baseLine + 28, 20, 'gloss', {color: P.gloss, a: compA * 0.8});
    safeText(g, 'Toeplitz', oCx + 71, baseLine + 28, 20, 'anchor', {color: P.green, a: compA * 0.95});

    if (tShiftInv > 0.01) {
      g.rect([1165, 758, 590, 56], P.gold, 2.0, tShiftInv * 0.86, false, false, 8);
      safeText(g, 'Shift-Invariant Local Detector', 1460, 786, 23, 'anchor', {
        color: P.gold,
        a: tShiftInv * 0.96,
        weight: 700,
      });
    }
  }
}

// ===========================================================================
// s10 · multichannel_conv1d_and_conv2d (2716f)
// Left: Multi-channel Conv1D (C -> C', 3D tensor k x C x C')
// Right: cinema3d.ts 3D Conv2D image tensor scan (m x m x C -> m x m x C', 4D C x C' x k x k)
// ===========================================================================
function multichannelConv1dAndConv2d(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tMulti = on(b, 'multiCh', 52);
  const tEq1d = on(b, 'conv1dEq', 54);
  const tKcc = on(b, 'kCC', 56);
  const tConv2d = on(b, 'conv2d', 64);
  // Bounded smooth 2D kernel slide across spatial face (finishes cleanly ~550f before scene end -> 0 shimmer!)
  const tSlide2d = on(b, 'slide2d', 360);
  const t4d = on(b, 'tensor4d', 56);
  const tVit = on(b, 'vit', 56);

  // ---- LEFT ZONE (x = 75..920): Multi-Channel Conv1D ----
  const leftA = Math.max(intro * 0.84, tMulti);
  safeText(g, 'Multi-Channel Conv1D', 495, 86, 27, 'anchor', {
    color: P.cyan,
    a: leftA * 0.96,
    weight: 700,
  });

  if (tEq1d > 0.01) {
    g.tex(`\\mathrm{Conv1D}(z)_i = \\sum_{j=1}^{C} \\mathrm{Conv1D\\text{-}S}_{i,j}(z_j)`,
      495,
      152,
      27,
      'formula',
      {
        color: P.white,
        a: clamp(tEq1d * 1.15),
        write: tEq1d,
      },
    );
  }

  // C = 3 stacked input channel strips (x = 128..318, y = 265..565)
  const inChCols = [P.cyan, P.lightCyan, P.blue];
  const inYs = [295, 415, 535];
  for (let j = 0; j < 3; j++) {
    const y = inYs[j];
    g.gradRect([128, y - 24, 190, 48], inChCols[j], P.bg, {
      dir: 'x',
      line: inChCols[j],
      st: 2.0,
      a: leftA * 0.88,
      glow: 6,
      main: j === 0 || j === 2,
    });
    // Subtle signal divisions inside strip
    for (let s = 1; s < 5; s++) {
      g.line([128 + s * 38, y - 24, 128 + s * 38, y + 24], inChCols[j], 1.0, leftA * 0.35);
    }
    g.tex(`z_{${j + 1}}`, 98, y, 22, 'formula', {color: inChCols[j], a: leftA * 0.94});
  }
  g.tex('m \\times C', 223, 610, 24, 'formula', {color: P.cyan, a: leftA * 0.92});

  // Center 3D Kernel Tensor Bank (k x C x C') rendered as layered glowing golden filter cards (x = 395..580)
  const bankA = Math.max(leftA * 0.55, tKcc);
  const outYs = [255, 360, 465, 570];
  const outCols = [P.gold, P.green, P.purple, P.orange];
  for (let o = 0; o < 4; o++) {
    const offX = o * 14;
    const offY = (o - 1.5) * 18;
    const bx = 425 + offX;
    const by = 370 + offY;
    g.gradRect([bx, by, 108, 84], outCols[o], P.bg, {
      dir: 'y',
      line: outCols[o],
      st: 1.8,
      a: bankA * 0.78,
      glow: 6 * tKcc,
      main: false,
    });
  }
  g.tex('k \\times C \\times C\'', 495, 520, 23, 'formula', {
    color: P.gold,
    a: bankA * 0.96,
  });

  // C' = 4 output channel strips (x = 675..885) + summation curves
  for (let o = 0; o < 4; o++) {
    const oy = outYs[o];
    for (let j = 0; j < 3; j++) {
      const iy = inYs[j];
      g.bezier([310, iy], [375, iy], [405, 412], [432, 412], inChCols[j], {
        st: 1.4,
        a: leftA * 0.36,
        t: leftA,
      });
    }
    g.bezier([565, 412], [612, 412], [630, oy], [676, oy], outCols[o], {
      st: 2.0,
      a: bankA * 0.78,
      t: bankA,
      arrow: true,
      glow: 6,
    });
    g.gradRect([684, oy - 22, 196, 44], outCols[o], P.bg, {
      dir: 'x',
      line: outCols[o],
      st: 2.0,
      a: bankA * 0.88,
      glow: 6,
      main: o === 0 || o === 3,
    });
    for (let s = 1; s < 5; s++) {
      g.line([684 + s * 39.2, oy - 22, 684 + s * 39.2, oy + 22], outCols[o], 1.0, bankA * 0.35);
    }
  }
  g.tex('m \\times C\'', 782, 628, 24, 'formula', {color: P.green, a: bankA * 0.92});

  // Left Bottom Weight Ledger (kCC' vs m^2 CC')
  const kccA = Math.max(leftA * 0.4, tKcc);
  g.rect([120, 688, 750, 120], P.gold, 2.0, kccA * 0.78, true, false, 8 * tKcc);
  g.tex(`\\textcolor{${P.gold}}{k C C'} \\;\\ll\\; \\textcolor{${P.coral}}{m^2 C C'}`,
    495,
    735,
    31,
    'formula',
    {color: P.white, a: kccA * 0.96},
  );
  safeText(g, '3D Kernel Tensor', 495, 785, 21, 'gloss', {
    color: P.gloss,
    a: kccA * 0.88,
  });

  // Center Divider
  g.line([955, 86, 955, 825], P.axis, 1.5, intro * 0.42, false, false, true);

  // ---- RIGHT ZONE (x = 985..1855): cinema3d.ts 3D Conv2D Image Tensor Scan ----
  const rA = Math.max(intro * 0.36, tConv2d);
  safeText(g, '2D Image Convolution', 1420, 86, 27, 'anchor', {
    color: P.gold,
    a: rA * 0.96,
    weight: 700,
  });
  g.tex('\\mathrm{Conv2D}:\\ \\mathbb{R}^{m \\times m \\times C} \\to \\mathbb{R}^{m \\times m \\times C\'}',
    1420,
    152,
    26,
    'formula',
    {color: P.white, a: rA * 0.94},
  );

  if (rA > 0.01) {
    const yaw = -0.58;
    const pitch = 0.38;
    const toCam = cameraLookDir(yaw, pitch);

    // Input 3D Image Volume (5 x 5 spatial in X-Z plane, C = 3 depth in Y)
    const camIn = makeCam3D({
      yaw,
      pitch,
      dist: 7.7,
      cx: 1215,
      cy: 412,
      scale: 855,
      target: [0, 0, 0],
    });

    // Sliding 3x3 spatial filter center (u, v) in continuous float coordinates [0..2] x [0..2]
    // Moves cleanly in a 2-segment path across the top/mid rows and settles at (u=2, v=1) before tSlide2d === 1!
    const seg1 = ease(clamp(tSlide2d / 0.55));
    const seg2 = ease(clamp((tSlide2d - 0.55) / 0.45));
    const kxFloat = mix(0, 2, seg1);
    const kzFloat = mix(2, 1, seg2);

    const G = 5;
    const cell = 0.52;
    const half = (G * cell) * 0.5;
    const cDepth = 0.44;
    const halfY = (3 * cDepth) * 0.5;

    const inFaces: Face3D[] = [];
    const chPalette = [P.cyan, P.lightCyan, P.blue];
    const kernReveal = ease(clamp(tSlide2d / 0.16));
    for (let ix = 0; ix < G; ix++) {
      for (let iz = 0; iz < G; iz++) {
        for (let ic = 0; ic < 3; ic++) {
          const x0 = -half + ix * cell + 0.03;
          const x1 = -half + (ix + 1) * cell - 0.03;
          const y0 = -halfY + ic * cDepth + 0.04;
          const y1 = -halfY + (ic + 1) * cDepth - 0.04;
          const z0 = -half + iz * cell + 0.03;
          const z1 = -half + (iz + 1) * cell - 0.03;
          collectBoxFaces3D(
            camIn,
            toCam,
            {
              x0,
              y0,
              z0,
              x1,
              y1,
              z1,
              fill: chPalette[ic],
              line: chPalette[ic],
              st: 0.9,
              a: rA * 0.42,
              fillAlpha: 0.36,
              glow: 0,
              main: ix === 0 || ix === G - 1 || iz === 0 || iz === G - 1,
            },
            inFaces,
          );
        }
      }
    }
    flushFaces3D(g, inFaces);

    // Smooth continuous floating 3D golden k x k x C kernel block sliding across input surface!
    if (kernReveal > 0.005) {
      const kMinX = -half + kxFloat * cell;
      const kMaxX = -half + (kxFloat + 3) * cell;
      const kMinZ = -half + kzFloat * cell;
      const kMaxZ = -half + (kzFloat + 3) * cell;
      const kernFaces: Face3D[] = [];
      collectBoxFaces3D(
        camIn,
        toCam,
        {
          x0: kMinX - 0.02,
          y0: -halfY - 0.03,
          z0: kMinZ - 0.02,
          x1: kMaxX + 0.02,
          y1: halfY + 0.03,
          z1: kMaxZ + 0.02,
          fill: P.gold,
          line: P.gold,
          st: 2.4,
          a: rA * kernReveal * 0.94,
          fillAlpha: 0.28,
          glow: 10 * kernReveal,
          main: false,
        },
        kernFaces,
      );
      flushFaces3D(g, kernFaces);
    }

    // Output 3D Feature Map Volume (5 x 5 x C'=4) on far right
    const camOut = makeCam3D({
      yaw,
      pitch,
      dist: 7.8,
      cx: 1640,
      cy: 412,
      scale: 855,
      target: [0, 0, 0],
    });
    const outHalfY = (4 * 0.36) * 0.5;
    const outFaces: Face3D[] = [];
    const targetIx = 1 + kxFloat;
    const targetIz = 1 + kzFloat;
    for (let ix = 0; ix < G; ix++) {
      for (let iz = 0; iz < G; iz++) {
        for (let ic = 0; ic < 4; ic++) {
          const x0 = -half + ix * cell + 0.03;
          const x1 = -half + (ix + 1) * cell - 0.03;
          const y0 = -outHalfY + ic * 0.36 + 0.03;
          const y1 = -outHalfY + (ic + 1) * 0.36 - 0.03;
          const z0 = -half + iz * cell + 0.03;
          const z1 = -half + (iz + 1) * cell - 0.03;
          collectBoxFaces3D(
            camOut,
            toCam,
            {
              x0,
              y0,
              z0,
              x1,
              y1,
              z1,
              fill: outCols[ic],
              line: outCols[ic],
              st: 0.85,
              a: rA * 0.4,
              fillAlpha: 0.34,
              glow: 0,
              main: ix === 0 || ix === G - 1 || iz === 0 || iz === G - 1,
            },
            outFaces,
          );
        }
      }
    }
    flushFaces3D(g, outFaces);

    // Smooth continuous floating golden output column highlight (zero discrete voxel snap!)
    if (kernReveal > 0.005) {
      const ox0 = -half + targetIx * cell + 0.02;
      const ox1 = -half + (targetIx + 1) * cell - 0.02;
      const oz0 = -half + targetIz * cell + 0.02;
      const oz1 = -half + (targetIz + 1) * cell - 0.02;
      const activeOutFaces: Face3D[] = [];
      collectBoxFaces3D(
        camOut,
        toCam,
        {
          x0: ox0,
          y0: -outHalfY - 0.02,
          z0: oz0,
          x1: ox1,
          y1: outHalfY + 0.02,
          z1: oz1,
          fill: P.gold,
          line: P.white,
          st: 2.2,
          a: rA * kernReveal * 0.96,
          fillAlpha: 0.72,
          glow: 12 * kernReveal,
          main: false,
        },
        activeOutFaces,
      );
      flushFaces3D(g, activeOutFaces);
    }

    // Luminous golden receptive-field projection rays from 3x3xC input kernel to active output voxel!
    if (kernReveal > 0.005) {
      const kMinX = -half + kxFloat * cell;
      const kMaxX = -half + (kxFloat + 3) * cell;
      const kMinZ = -half + kzFloat * cell;
      const kMaxZ = -half + (kzFloat + 3) * cell;
      const kCorners: readonly Vec3[] = [
        [kMaxX, -halfY, kMaxZ],
        [kMaxX, -halfY, kMinZ],
        [kMinX, -halfY, kMaxZ],
        [kMinX, -halfY, kMinZ],
      ];
      const outPt = camOut.project([
        -half + (targetIx + 0.5) * cell,
        -outHalfY,
        -half + (targetIz + 0.5) * cell,
      ]);
      if (outPt.visible) {
        for (const kc of kCorners) {
          const p = camIn.project(kc);
          if (p.visible) {
            g.line([p.x, p.y, outPt.x, outPt.y], P.gold, 1.8, rA * kernReveal * 0.72, false, false, false, 8);
          }
        }
        drawGlowDot(g, outPt.x, outPt.y, 6.2, P.gold, {a: rA * kernReveal * 0.96, glow: 14});
      }
    }

    // Volume dimensions cleanly below each 3D cube
    g.tex('m \\times m \\times C', 1215, 642, 23, 'formula', {color: P.cyan, a: rA * 0.94});
    g.tex('m \\times m \\times C\'', 1640, 642, 23, 'formula', {color: P.green, a: rA * 0.94});
    g.tex('k \\times k \\times C', 1430, 224, 22, 'formula', {
      color: P.gold,
      a: Math.max(rA * 0.5, kernReveal) * 0.94,
    });

    // Bottom-Right 4D Kernel Tensor Readout + Vision Transformers bridge (smooth phaseSwap)
    const t4A = Math.max(rA * 0.45, t4d);
    g.rect([1025, 688, 760, 120], P.gold, 2.0, t4A * 0.82, true, false, 8 * t4d);
    g.tex(`\\textcolor{${P.gold}}{C C' k^2}\\ \\text{Weights} \\quad (C \\times C' \\times k \\times k)`,
      1405,
      735,
      27,
      'formula',
      {color: P.white, a: t4A * 0.96},
    );
    const [t4LblA, vitLblA] = phaseSwap(tVit);
    if (t4LblA > 0.01) {
      safeText(g, '4D Kernel Tensor', 1405, 785, 21, 'anchor', {
        color: P.gloss,
        a: t4A * 0.88 * t4LblA,
      });
    }
    if (vitLblA > 0.01) {
      safeText(g, 'CNNs to Vision Transformers', 1405, 785, 21, 'anchor', {
        color: P.purple,
        a: vitLblA * 0.96,
        weight: 700,
      });
    }
  }
}

// ---------------------------------------------------------------------------
// Scene registry & Act 5 entry point
// ---------------------------------------------------------------------------

const scenes: Record<string, Draw> = {
  exploding_activations_problem: explodingActivationsProblem,
  layernorm_standardize_step: layernormStandardizeStep,
  layernorm_learnable_affine: layernormLearnableAffine,
  rmsnorm_modern_llms: rmsnormModernLlms,
  batchnorm_groupnorm_contrast: batchnormGroupnormContrast,
  scale_invariance_forward_and_grad: scaleInvarianceForwardAndGrad,
  conv1d_sliding_filter: conv1dSlidingFilter,
  conv_vs_dense_params_question: convVsDenseParamsQuestion,
  toeplitz_matrix_sharing: toeplitzMatrixSharing,
  multichannel_conv1d_and_conv2d: multichannelConv1dAndConv2d,
};

export const paintAct5 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
